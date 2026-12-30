// A release is a verified snapshot of the browser files, never an in-place
// checkout. The running server, local audio and developer files stay untouched.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const repo = 'Leoepix/were-getting-there';
const api = 'https://api.github.com/repos/' + repo;
const sha = /^[a-f0-9]{40}$/;
const web = /^(?:index\.html|models\.html|manifest\.webmanifest|(?:js|lib|css|img|audio\/sfx)\/(?:[\w-]+\/)*[\w-][\w.-]*\.(?:js|css|png|jpg|webp|json|wasm|wav))$/;
const blob = b => createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');

// GitHub CLI owns its login. Only fixed read endpoints run here, never shell
// commands, browser credentials, client-provided paths or arbitrary URLs.
const run = require('node:util').promisify(require('node:child_process').execFile);
const loginHint = 'For private updates, install GitHub CLI, run gh auth login for github.com with an account that can read this repository, then retry.';
class AccessError extends Error {}
async function githubRead(endpoint, raw) {
  const args = ['api','--hostname','github.com','--method','GET'];
  if (raw) args.push('-H','Accept: application/vnd.github.raw+json');
  args.push('repos/'+repo+endpoint);
  const binaries = process.platform==='darwin' ? ['gh','/opt/homebrew/bin/gh','/usr/local/bin/gh'] : ['gh'];
  for (const binary of binaries) {
    try {
      const {stdout}=await run(binary,args,{encoding:'buffer',maxBuffer:64*1024*1024,
        windowsHide:true,timeout:30000,env:{...process.env,GH_PROMPT_DISABLED:'1',GH_NO_UPDATE_NOTIFIER:'1'}});
      return new Response(stdout);
    } catch (err) {
      if (err.code!=='ENOENT') throw err;
    }
  }
  throw Error('GitHub CLI unavailable');
}

module.exports = function releases(root, request = fetch, signedRead = githubRead) {
  const folder = path.join(process.env.WGT_DATA || root, 'runtime', 'releases');
  const pointer = path.join(folder,'current.json');
  const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:5000,stdio:['ignore','pipe','ignore']}).trim();
  function base() {
    if (sha.test(process.env.WGT_BUILD || '')) return process.env.WGT_BUILD;
    if (fs.existsSync(path.join(root,'.git'))) {
      try {
        if (git('branch','--show-current') !== 'main' || git('status','--porcelain','--','index.html','models.html','manifest.webmanifest','js','css','lib','img')) return null;
        return git('rev-parse','HEAD');
      } catch { return null; }
    }
    // ZIP installs have no Git metadata. Invalidate the overlay if replaced.
    const hash = createHash('sha256');
    for (const f of ['index.html','models.html','manifest.webmanifest',...['js','css','lib','img'].flatMap(d =>
      fs.readdirSync(path.join(root,d)).sort().map(n=>d+'/'+n).filter(n=>web.test(n)))]) {
      const info = fs.statSync(path.join(root,f));
      hash.update(JSON.stringify([f,info.size,info.mtimeMs]));
    }
    return hash.digest('hex');
  }
  // A damaged installation must not prevent the local server from starting.
  let original;
  try { original=base(); } catch { original=null; }
  let previous, title, active = root, version = sha.test(original) ? original : null;
  try {
    const saved = JSON.parse(fs.readFileSync(pointer,'utf8'));
    if (original && saved.base === original && sha.test(saved.version) && /^[a-f0-9-]{36}$/.test(saved.dir)) {
      const dir = path.join(folder,saved.dir);
      if (saved.previous && (saved.previous.dir===null || /^[a-f0-9-]{36}$/.test(saved.previous.dir) && sha.test(saved.previous.version))) previous=saved.previous;
      if (fs.existsSync(path.join(dir,'index.html'))) { active=dir; version=saved.version; }
    }
  } catch { /* First start uses the bundled game. */ }

  let privateAccess=false;
  async function get(url, blobId) {
    const authenticated=async()=>{
      try { return await signedRead(blobId ? '/git/blobs/'+blobId : url.slice(api.length),!!blobId); }
      catch { throw new AccessError(); }
    };
    if (privateAccess) return authenticated();
    for(let attempt=0;attempt<3;attempt++){
      try {
        const r=await request(url,{redirect:'error',signal:AbortSignal.timeout(30000),headers:{'User-Agent':'WGT-game-updater'}});
        if(r.ok)return r;
        if([401,403,404].includes(r.status)){
          privateAccess=true;
          return authenticated();
        }
        if(r.status<500)break;
      }catch(e){if(attempt===2)throw e;}
      await new Promise(done=>setTimeout(done,500*(attempt+1)));
    }
    throw Error('GitHub unavailable');
  }
  async function files(commit) {
    const data = await (await get(api+'/git/trees/'+commit+'?recursive=1')).json();
    if (data.truncated || !Array.isArray(data.tree)) throw Error('Incomplete tree');
    const list = data.tree.filter(e=>web.test(e.path));
    for (const f of ['index.html','js/game.js','css/game.css']) {
      if (!list.some(e=>e.path===f)) throw Error('Incomplete build');
    }
    if (list.some(e=>e.type!=='blob' || !/^100(644|755)$/.test(e.mode) || !sha.test(e.sha))) throw Error('Invalid build');
    return list;
  }
  async function existing(e) {
    try {
      const b = await fs.promises.readFile(path.join(active,e.path));
      if (blob(b)===e.sha) return b;
      if (!/\.(jpg|png)$/.test(e.path) && blob(Buffer.from(b.toString().replace(/\r\n/g,'\n')))===e.sha) return b;
    } catch { /* added file */ }
    return null;
  }
  function summary() {
    return {available:pending,...(pending && title ? {title} : {}),...(previous ? {rollback:previous.version || 'bundled'} : {})};
  }
  async function rollback() {
    if(!previous) throw Error('No previous revision');
    const old=active;
    const target=previous.dir ? path.join(folder,previous.dir) : root;
    if (!fs.existsSync(path.join(target,'index.html'))) throw Error('Missing snapshot');
    if (target===root) await fs.promises.unlink(pointer);
    else {
      const temp=path.join(folder,randomUUID()+'.json');
      await fs.promises.writeFile(temp,JSON.stringify({base:original,...previous}));
      await fs.promises.rename(temp,pointer);
    }
    active=target; version=previous.version; previous=null; pending=null; last=0;
    if(old!==root) await fs.promises.rm(old,{recursive:true,force:true}).catch(()=>{});
  }
  // Never accept an arbitrary URL, branch or client-provided revision.
  // Keep a short-lived allowlist of builds from this repository's main history.
  let history=[],historyAt=0;
  const subject=commit=>{
    const lines=(commit.commit?.message||'').split('\n').filter(Boolean);
    return (/^Merge pull request /.test(lines[0]) ? lines[1] : lines[0])?.slice(0,140);
  };
  async function versions(){
    if(!historyAt || Date.now()-historyAt>300000){
      const commits=await (await get(api+'/commits?sha=main&per_page=50')).json();
      if(!Array.isArray(commits))throw Error('Invalid history');
      history=commits.filter(c=>sha.test(c.sha)).map(c=>({
        sha:c.sha,title:subject(c)||c.sha.slice(0,7),date:c.commit?.committer?.date?.slice(0,10)||''
      }));
      historyAt=Date.now();
    }
    return history.filter(c=>c.sha!==version && c.sha!==pending);
  }
  let pending, checking, installing=false, last=0;
  async function check() {
    const commit = await (await get(api+'/commits/main')).json();
    const next = commit.sha;
    if (!sha.test(next)) throw Error('Invalid revision');
    if (!version) {
      // Establish the first baseline without treating an up-to-date ZIP as old.
      const list = await files(next);
      // Never replace a preview ZIP with a build predating the updater.
      if (!list.some(e=>e.path==='js/updates.js')) return {available:null};
      let same = true;
      for (const e of list) if (!await existing(e)) { same=false; break; }
      if (same) version=next;
    }
    pending = version===next ? null : next;
    title=subject(commit);
    if(pending && commit.commit && !/^Merge pull request /.test(commit.commit.message)){
      try {
        const prs=await (await get(api+'/commits/'+next+'/pulls')).json();
        title=prs.find(p=>p.merged_at && p.base.ref==='main')?.title?.slice(0,140)||title;
      } catch { /* The commit subject still identifies this build. */ }
    }
    last=Date.now();
    return summary();
  }
  async function install(next) {
    if (base()!==original) throw Error('Local files changed');
    const list = await files(next);
    if (!list.some(e=>e.path==='js/updates.js')) throw Error('Missing updater');
    const dir = randomUUID(), stage = path.join(folder,dir);
    await fs.promises.mkdir(stage,{recursive:true});
    const temp = stage+'.json';
    try {
      // Bounded batches. Finish all writers before deleting a failed stage.
      for (let i=0;i<list.length;i+=6) {
        const batch=await Promise.allSettled(list.slice(i,i+6).map(async e=>{
          let b = await existing(e);
          if (!b) {
            b = Buffer.from(await (await get('https://raw.githubusercontent.com/'+repo+'/'+next+'/'+e.path,e.sha)).arrayBuffer());
            if (blob(b)!==e.sha) throw Error('File verification failed');
          }
          const dest = path.join(stage,e.path);
          await fs.promises.mkdir(path.dirname(dest),{recursive:true});
          await fs.promises.writeFile(dest,b);
        }));
        const failed=batch.find(q=>q.status==='rejected');
        if(failed) throw failed.reason;
      }
      if (base()!==original) throw Error('Local files changed');
      const prior={dir:active===root?null:path.basename(active),version};
      await fs.promises.writeFile(temp,JSON.stringify({base:original,version:next,dir,previous:prior}));
      await fs.promises.rename(temp,pointer);
      const old = previous?.dir; previous=prior;
      active=stage; version=next; pending=null;
      if (old && old!==prior.dir) fs.promises.rm(path.join(folder,old),{recursive:true,force:true}).catch(()=>{});
    } catch (e) {
      await fs.promises.rm(stage,{recursive:true,force:true});
      await fs.promises.rm(temp,{force:true});
      throw e;
    }
  }
  return {
    get tag() { return version; },
    file: u => path.join(web.test(u.slice(1)) ? active : root,u),
    async handle(q,s) {
      const send=(code,data)=>{s.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});s.end(JSON.stringify(data));};
      if (q.headers['x-wgt']!=='update') return send(403,{});
      if (!original) return send(409,{error:'Use a clean main checkout or a game ZIP to update.'});
      if (installing) return send(409,{error:'An update is already running.'});
      if (q.method==='POST' && q.headers['x-version']==='rollback' && !checking && previous) {
        installing=true;
        try { await rollback(); send(200,{installed:'rollback'}); }
        catch { send(503,{error:'Could not restore the previous version.'}); }
        finally { installing=false; }
        return;
      }
      if(q.method==='GET' && q.headers['x-history']==='main'){
        try { return send(200,{versions:await versions()}); }
        catch { return send(503,{error:'Could not load build history from GitHub.'}); }
      }
      if (q.method==='GET') {
        if (Date.now()-last<15000) return send(200,summary());
        checking ||= check().finally(()=>{checking=null;});
        try { return send(200,await checking); }
        catch (err) {
          const message=err instanceof AccessError ? loginHint : 'Could not reach GitHub. Try again later.';
          return previous ? send(200,{rollback:previous.version||'bundled',offline:true,message}) : send(503,{error:message});
        }
      }
      const requested=q.headers['x-version'];
      const listed=Date.now()-historyAt<=300000 && history.some(c=>c.sha===requested);
      if (q.method!=='POST' || checking || !sha.test(requested||'') || requested===version || (requested!==pending && !listed)) return send(409,{error:'Check for updates again.'});
      installing=true;
      try { await install(requested); send(200,{installed:version}); }
      catch { send(503,{error:'Update failed. Your current build is still available.'}); }
      finally { installing=false; }
    }
  };
};
