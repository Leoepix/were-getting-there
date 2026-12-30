// A release is a verified snapshot of the browser files, never an in-place
// checkout. The running server, local audio and developer files stay untouched.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const repo = 'Leoepix/were-getting-there';
const api = 'https://api.github.com/repos/' + repo;
const sha = /^[a-f0-9]{40}$/;
const web = /^(?:index\.html|models\.html|manifest\.webmanifest|(?:js|lib|css|img)\/[\w-][\w.-]*\.(?:js|css|png|jpg))$/;
const blob = b => createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');

module.exports = function releases(root, request = fetch) {
  const folder = path.join(root, 'runtime', 'releases');
  const pointer = path.join(folder,'current.json');
  const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:5000,stdio:['ignore','pipe','ignore']}).trim();
  function base() {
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
  let active = root, version = sha.test(original) ? original : null;
  try {
    const saved = JSON.parse(fs.readFileSync(pointer,'utf8'));
    if (original && saved.base === original && sha.test(saved.version) && /^[a-f0-9-]{36}$/.test(saved.dir)) {
      const dir = path.join(folder,saved.dir);
      if (fs.existsSync(path.join(dir,'index.html'))) { active=dir; version=saved.version; }
    }
  } catch { /* First start uses the bundled game. */ }

  async function get(url) {
    const r = await request(url,{redirect:'error',signal:AbortSignal.timeout(30000),headers:{'User-Agent':'WGT-game-updater'}});
    if (!r.ok) throw Error('GitHub unavailable');
    return r;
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
  let pending, checking, installing=false, last=0;
  async function check() {
    const next = (await (await get(api+'/commits/main')).json()).sha;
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
    last=Date.now();
    return {available:pending};
  }
  async function install(next) {
    if (base()!==original) throw Error('Local files changed');
    const list = await files(next);
    if (!list.some(e=>e.path==='js/updates.js')) throw Error('Missing updater');
    const dir = randomUUID(), stage = path.join(folder,dir);
    await fs.promises.mkdir(stage,{recursive:true});
    const temp = stage+'.json';
    try {
      for (const e of list) {
        let b = await existing(e);
        if (!b) {
          b = Buffer.from(await (await get('https://raw.githubusercontent.com/'+repo+'/'+next+'/'+e.path)).arrayBuffer());
          if (blob(b)!==e.sha) throw Error('File verification failed');
        }
        const dest = path.join(stage,e.path);
        await fs.promises.mkdir(path.dirname(dest),{recursive:true});
        await fs.promises.writeFile(dest,b);
      }
      if (base()!==original) throw Error('Local files changed');
      await fs.promises.writeFile(temp,JSON.stringify({base:original,version:next,dir}));
      await fs.promises.rename(temp,pointer);
      const old = active;
      active=stage; version=next; pending=null;
      if (old!==root) fs.promises.rm(old,{recursive:true,force:true}).catch(()=>{});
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
      if (q.method==='GET') {
        if (Date.now()-last<15000) return send(200,{available:pending});
        checking ||= check().finally(()=>{checking=null;});
        try { return send(200,await checking); }
        catch { return send(503,{error:'Could not reach GitHub. Try again later.'}); }
      }
      if (q.method!=='POST' || checking || !pending || q.headers['x-version']!==pending) return send(409,{error:'Check for updates again.'});
      installing=true;
      try { await install(pending); send(200,{installed:version}); }
      catch { send(503,{error:'Update failed. Your current build is still available.'}); }
      finally { installing=false; }
    }
  };
};
