'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), crypto=require('node:crypto');
const releases=require('../../server/updates.js');

function fixture(t) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'ride-update-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const local=['index.html','models.html','manifest.webmanifest','js/game.js','js/updates.js','css/game.css','img/icon.png','lib/three.min.js'];
  const remote=Object.fromEntries(local.map(name=>[name,'old']));
  for (const f of local) {
    fs.mkdirSync(path.dirname(path.join(root,f)),{recursive:true});
    fs.writeFileSync(path.join(root,f),'old');
  }
  const rev='a'.repeat(40), downloaded=[];
  let corrupt=false;
  const mock=async url=>{
    if(url.endsWith('/commits?sha=main&per_page=50'))return Response.json([
      {sha:'c'.repeat(40),commit:{message:'Merge pull request #17 from branch\n\nBus stops'}}
    ]);
    if (url.endsWith('/commits/main')) return Response.json({sha:rev});
    if (url.endsWith('?recursive=1')) {
      const tree=Object.entries(remote).map(([file,b])=>({path:file,type:'blob',mode:'100644',
        sha:crypto.createHash('sha1').update('blob '+b.length+'\0'+b).digest('hex')}));
      return Response.json({tree});
    }
    assert(url.startsWith('https://raw.githubusercontent.com/Leoepix/were-getting-there/'+rev+'/'));
    const key=url.split(rev+'/')[1];
    downloaded.push(key);
    return new Response(corrupt?'bad':remote[key]);
  };
  const open=()=>releases(root,mock), server=open();
  async function call(method='GET',version=rev,client=server) {
    let status, data;
    await client.handle({method,headers:{'x-wgt':'update','x-version':version}},
      {writeHead(n){status=n;},end(body){data=JSON.parse(body);}});
    return {status,...data};
  }
  return {call,open,root,server,remote,rev,downloaded,corrupt:()=>{corrupt=true;}};
}
test('a matching ZIP needs no update or asset downloads',async t=>{
  const f=fixture(t);
  assert.deepEqual(await f.call(),{status:200,available:null});
  assert.deepEqual(f.downloaded,[]);
});
test('only a confirmed release activates, reusing local files and surviving restart',async t=>{
  const f=fixture(t);
  f.remote['js/game.js']='new';
  f.remote['server/server.js']='ignore'; f.remote['../escape.js']='ignore';
  assert.equal((await f.call('POST')).status,409);
  assert.equal((await f.call()).available,f.rev);
  assert.equal((await f.call('POST','b'.repeat(40))).status,409);
  assert.equal((await f.call('POST')).installed,f.rev);
  assert.deepEqual(f.downloaded,['js/game.js']);
  for (const game of [f.server,f.open()]) {
    assert.equal(fs.readFileSync(game.file('/js/game.js'),'utf8'),'new');
    assert.equal(fs.readFileSync(game.file('/index.html'),'utf8'),'old');
    assert.equal(game.file('/audio/voice/test.mp3'),path.join(f.root,'audio/voice/test.mp3'));
  }
  assert.equal(fs.readFileSync(path.join(f.root,'js/game.js'),'utf8'),'old');
});
test('a failed verification or a local edit leaves the bundled game active',async t=>{
  const f=fixture(t);
  f.remote['css/game.css']='new';
  await f.call();
  f.corrupt();
  assert.equal((await f.call('POST')).status,503);
  assert.equal(f.open().file('/css/game.css'),path.join(f.root,'css/game.css'));
  fs.writeFileSync(path.join(f.root,'index.html'),'my work');
  assert.equal((await f.call('POST')).status,503);
  assert.equal(f.downloaded.length,1);
});

function ride({full=false,title=false,host='localhost'}={}) {
  const delays=[], classes=new Set(); let timers=0;
  const vm=require('node:vm');
  const controls={}, events={}, session=new Map();
  let stored=null, posts=0, reloads=0;
  const $=id=>controls[id] ||= {style:{display:'none'},focus(){},showModal(){this.open=true;},close(){this.open=false;}};
  const Game={mode:title?'title':'train',hold:false,space:{},save:{v:1,bosses:['L'],cash:32,loc:['B',2]},
    store(){if(!full) stored=this.lastStoredRide=JSON.stringify(this.save);}};
  const context=vm.createContext({$,Game,Dev:{on:false},UI:{},Inp:{unlock(){},k:new Set(),flush(){},stick:{},mini:{}},
    document:{addEventListener(){},body:{classList:classes}},addEventListener:(key,fn)=>events[key]=fn,setInterval(){timers++;},setTimeout(fn,ms){delays.push({fn,ms})},
    localStorage:{getItem:()=>stored},sessionStorage:{setItem:(k,v)=>session.set(k,v),getItem:k=>session.get(k),removeItem:k=>session.delete(k)},
    location:{hostname:host,reload:()=>reloads++},fetch:async(url,opts)=>{
      const post=opts.method==='POST';if(post)posts++;
      return {ok:true,status:200,json:async()=>post?{installed:opts.headers['X-Version']}:{available:'a'.repeat(40)}};
    }});
  const updater=vm.runInContext(fs.readFileSync(path.join(__dirname,'../../js/updates.js'),'utf8')+'\nRideUpdates',context);
  updater.start();
  return {delays,Game,$,updater,session,classes,timers:()=>timers,stats:()=>({stored,posts,reloads})};
}
test('automatic offers hold the game, Later resumes it and skips only the offered revision',async()=>{
  const r=ride();
  await r.updater.check();
  assert(r.Game.hold && r.$('release').open);
  r.$('release-later').onclick();
  assert(!r.Game.hold);
  await r.updater.check();
  assert(!r.$('release').open);
  await r.updater.check(true);
  await r.$('release-install').onclick();
  const {posts,reloads,stored}=r.stats();
  assert.equal(posts,1);assert.equal(reloads,1);
  assert.deepEqual(JSON.parse(stored),r.Game.save);
  assert(r.session.has('wgt-update'));
});
test('a failed checkpoint blocks installation and reload',async()=>{
  const r=ride({full:true});
  await r.updater.check();
  await r.$('release-install').onclick();
  assert.deepEqual(r.stats(),{stored:null,posts:0,reloads:0});
  r.$('release-later').onclick();
  assert(!r.Game.hold);
});
test('the manual title check installs without overwriting an existing ride',async()=>{
  const r=ride({title:true});
  await r.updater.check(true);
  assert.deepEqual(r.stats(),{stored:null,posts:1,reloads:1});
  assert.equal(r.session.size,0);
});
test('a hosted copy hides the update button and never checks',()=>{
  const r=ride({host:'play.example.com'});
  assert(r.classes.has('no-updates'));assert.equal(r.timers(),0);
  const local=ride();
  assert(!local.classes.has('no-updates'));assert.equal(local.timers(),1);
});
test('restore works after a restart and switches back to the original files',async t=>{
  const f=fixture(t);
  f.remote['js/game.js']='updated';
  await f.call();
  assert.equal((await f.call('POST')).installed,f.rev);
  const restarted=f.open();
  assert.equal((await f.call('GET',f.rev,restarted)).rollback,'bundled');
  assert.equal((await f.call('POST','rollback',restarted)).installed,'rollback');
  assert.equal(fs.readFileSync(f.open().file('/js/game.js'),'utf8'),'old');
  assert.equal((await f.call('POST','rollback',restarted)).status,409);
});
test('automatic offers expire after five seconds and leave a manual check',async()=>{
  const r=ride();
  await r.updater.check();
  assert.equal(r.delays.at(-1).ms,5000);
  r.delays.at(-1).fn();
  assert.equal(r.Game.hold,false);
  assert.equal(r.$('release').open,false);
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8'),/id="update-reminder"/);
  await r.updater.check(true);
  assert.equal(r.$('release').open,true);
  assert.equal(r.stats().posts,0);
});
test('history accepts only a revision listed by main and retains rollback after installation', async t=>{
  const f=fixture(t);
  const server=f.open();
  const read=async()=>{
    let result;
    await server.handle({method:'GET',headers:{'x-wgt':'update','x-history':'main'}},
      {writeHead(){},end(body){result=JSON.parse(body)}});
    return result;
  };
  const old='c'.repeat(40);
  assert.equal((await f.call('POST',old,server)).status,409);
  const list=await read();
  assert.equal(list.versions[0].title,'Bus stops');
  assert.equal((await f.call('POST','d'.repeat(40),server)).status,409);
  assert.equal((await f.call('POST',old,server)).installed,old);
  assert.equal((await f.call('POST','rollback',server)).installed,'rollback');
});

test('private updates use the signed-in CLI for metadata and verified blobs after an anonymous 404',async t=>{
  const f=fixture(t), endpoints=[];
  const bytes=Buffer.from([0,128,255,10]);
  const id=crypto.createHash('sha1').update('blob 4\0').update(bytes).digest('hex');
  let anonymous=0;
  const server=releases(f.root,async()=>{anonymous++;return new Response(null,{status:404});},async(endpoint,raw)=>{
    endpoints.push(endpoint);
    if(endpoint==='/commits/main')return Response.json({sha:f.rev});
    if(endpoint==='/git/trees/'+f.rev+'?recursive=1')return Response.json({
      tree:['index.html','js/game.js','js/updates.js','css/game.css'].map(path=>({path,type:'blob',mode:'100644',sha:id}))
    });
    assert.equal(endpoint,'/git/blobs/'+id);
    assert(raw);
    return new Response(bytes);
  });
  assert.equal((await f.call('GET',f.rev,server)).available,f.rev);
  assert(!endpoints.some(s=>s.startsWith('/git/blobs/')));
  assert.equal((await f.call('POST',f.rev,server)).installed,f.rev);
  assert.equal(anonymous,1);
  assert.deepEqual(fs.readFileSync(server.file('/js/game.js')),bytes);
});

test('a missing CLI gives sign-in guidance and keeps local files unchanged',async t=>{
  const f=fixture(t);
  const server=releases(f.root,async()=>new Response(null,{status:404}),async()=>{throw Error('private diagnostic');});
  const result=await f.call('GET',f.rev,server);
  assert.equal(result.status,503);
  assert.match(result.error,/gh auth login/);
  assert.doesNotMatch(result.error,/private diagnostic/);
  assert.equal(server.file('/index.html'),path.join(f.root,'index.html'));
});
