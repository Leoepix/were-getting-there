// The real launch film controller, using a controllable media element and DOM.
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup({blockSound=false,blockAll=false,hosted=false,fetchStatus=200}={}){
 const elements=[],listeners={},docListeners={},timers=new Map(),radio=[],audio=[],requests=[],blobs=[],revoked=[];
 let id=0;
 const elem=tag=>{
  const n={tag,children:[],handlers:{},paused:true,volume:1,muted:false,currentTime:0,hidden:false,attempts:0,open:false,
   setAttribute(){},append(...children){this.children.push(...children)},addEventListener(k,f){this.handlers[k]=f},
   focus(){},showModal(){this.open=true},close(){this.open=false;this.handlers.close?.()},remove(){this.removed=true},
   pause(){this.paused=true},removeAttribute(k){delete this[k]},load(){this.loaded=true},
   play(){this.attempts++;if(blockAll||blockSound&&!this.muted)return Promise.reject(Object.assign(new Error('Autoplay'),{name:'NotAllowedError'}));this.paused=false;this.handlers.playing?.();return Promise.resolve()}};
  elements.push(n);return n
 };
 const document={hidden:false,body:elem('body'),createElement:elem,addEventListener(k,f){docListeners[k]=f}};
 const env={document,AbortController,Blob,URL:{createObjectURL(b){blobs.push(b);return 'blob:launch-intro'},revokeObjectURL(u){revoked.push(u)}},
  fetch:async(url)=>{requests.push(url);return {ok:fetchStatus===200,status:fetchStatus,arrayBuffer:async()=>new Uint8Array([0,0,0,24,102,116,121,112]).buffer}},
  console:{warn(){}},Hud:{soundVolume:.6},Snd:{ctx:{suspend(){audio.push('suspend')}}},CarRadio:{pauseMenu(x){radio.push(x)}},Tunes:{mix(){}},Event:class{},dispatchEvent(){},
  addEventListener(k,f){listeners[k]=f},setTimeout(f){timers.set(++id,f);return id},clearTimeout(k){timers.delete(k)}};
 if(hosted)env.HubShell={};
 const ctx=vm.createContext(env);
 const intro=vm.runInContext(fs.readFileSync(path.join(__dirname,'../../js/launch-intro.js'),'utf8')+'\nLaunchIntro',ctx);
 const find=tag=>elements.find(e=>e.tag===tag),key=(code,repeat=false)=>({code,repeat,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true}});
 const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
 return {intro,find,key,flush,listeners,document,docListeners,timers,radio,audio,requests,blobs,revoked};
}
test('launch video starts early, finishes before the title, and plays only once per page',async()=>{
 const {intro,find,flush,radio,audio,timers}=setup();let opened=0;
 intro.play();assert.equal(intro.on,true);const v=find('video'),d=find('dialog');
 assert.equal(v.src,'video/intro.mp4');assert.equal(v.playsInline,true);assert.equal(v.volume,.6);assert.equal(v.paused,false);
 assert.deepEqual(radio,[true]);assert.deepEqual(audio,['suspend']);assert.ok(d.open);
 intro.play(()=>opened++);assert.equal(opened,0);
 v.handlers.ended();assert.equal(opened,1);assert.equal(intro.on,false);assert.equal(v.paused,true);assert.equal(v.src,undefined);assert.equal(d.removed,true);assert.equal(timers.size,0);
 v.handlers.error();assert.equal(opened,1,'late media events cannot open the title twice');
 intro.play(()=>opened++);assert.equal(opened,2);assert.equal(v.attempts,1);
 await flush();
});
test('Space skips and its repeats and release do not activate the title',()=>{
 const {intro,key,listeners,find}=setup();let opened=0;
 intro.play(()=>opened++);const first=key('Space');listeners.keydown(first);assert.equal(opened,1);assert.ok(first.prevented&&first.stopped);assert.equal(find('video').paused,true);
 const repeat=key('Space',true);listeners.keydown(repeat);assert.ok(repeat.prevented&&repeat.stopped);
 const up=key('Space');listeners.keyup(up);assert.ok(up.prevented&&up.stopped);
 const next=key('Space');listeners.keydown(next);assert.equal(next.prevented,undefined);assert.equal(opened,1);
});
test('muted autoplay fallback, explicit sound retry, and visibility recovery',async()=>{
 const {intro,find,flush,timers,document,docListeners}=setup({blockSound:true});intro.play();await flush();
 const v=find('video'),sound=find('div').children[1];assert.equal(v.muted,true);assert.equal(v.attempts,2);assert.equal(v.paused,false);assert.equal(sound.hidden,false);assert.equal(timers.size,0);
 document.hidden=true;docListeners.visibilitychange();assert.equal(v.paused,true);assert.equal(timers.size,0);
 document.hidden=false;docListeners.visibilitychange();await flush();assert.equal(v.paused,false);assert.equal(v.muted,true);
 sound.onclick();await flush();assert.ok(v.attempts>=5);assert.equal(v.paused,false);assert.equal(intro.on,true)
});
test('hosted launch reads the MP4 from the served binary route and releases the Blob on skip',async()=>{
 const {intro,find,flush,requests,blobs,revoked}=setup({hosted:true});let opened=0;
 intro.play(()=>opened++);await flush();
 const v=find('video');assert.deepEqual(requests,['map/launch-intro-06611b5b.bin']);
 assert.equal(v.src,'blob:launch-intro');assert.equal(blobs[0].type,'video/mp4');assert.equal(v.paused,false);
 find('div').children[2].onclick();assert.equal(opened,1);assert.deepEqual(revoked,['blob:launch-intro'])
});
test('blocked playback can be skipped and a direct-media error retries the hosted binary',async()=>{
 const {intro,find,flush,timers}=setup({blockAll:true});let opened=0;intro.play(()=>opened++);await flush();
 const buttons=find('div').children;assert.equal(buttons[1].textContent,'Play intro');assert.equal(timers.size,0);buttons[2].onclick();assert.equal(opened,1);
 const missing=setup();missing.intro.play(()=>opened++);missing.find('video').handlers.error();await missing.flush();
 assert.equal(missing.find('video').src,'blob:launch-intro');assert.equal(missing.intro.on,true);assert.equal(opened,1);
 const stuck=setup();stuck.intro.play(()=>opened++);stuck.find('video').handlers.waiting();for(const f of [...stuck.timers.values()])f();await stuck.flush();
 assert.equal(stuck.find('video').src,'blob:launch-intro');assert.equal(stuck.intro.on,true)
});
test('a hosted 404 leaves the intro visible with retry and skip instead of silently opening title',async()=>{
 const {intro,find,flush,requests}=setup({hosted:true,fetchStatus:404});let opened=0;intro.play(()=>opened++);await flush();
 const [message,retry,skip]=find('div').children;
 assert.match(message.textContent,/Could not load/);assert.equal(retry.textContent,'Retry');assert.equal(retry.hidden,false);assert.equal(intro.on,true);assert.equal(opened,0);
 retry.onclick();await flush();assert.equal(requests.length,2);assert.equal(opened,0);
 skip.onclick();assert.equal(opened,1)
});
