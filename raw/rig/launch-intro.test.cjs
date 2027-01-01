// The real launch film controller, using a controllable media element and DOM.
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup({blockSound=false,blockAll=false}={}){
 const elements=[],listeners={},docListeners={},timers=new Map(),radio=[],audio=[];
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
 const env={document,Hud:{soundVolume:.6},Snd:{ctx:{suspend(){audio.push('suspend')}}},CarRadio:{pauseMenu(x){radio.push(x)}},Tunes:{mix(){}},Event:class{},dispatchEvent(){},
  addEventListener(k,f){listeners[k]=f},setTimeout(f){timers.set(++id,f);return id},clearTimeout(k){timers.delete(k)}};
 const ctx=vm.createContext(env);
 const intro=vm.runInContext(fs.readFileSync(path.join(__dirname,'../../js/launch-intro.js'),'utf8')+'\nLaunchIntro',ctx);
 const find=tag=>elements.find(e=>e.tag===tag),key=(code,repeat=false)=>({code,repeat,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true}});
 const flush=async()=>{for(let i=0;i<5;i++)await Promise.resolve()};
 return {intro,find,key,flush,listeners,document,docListeners,timers,radio,audio};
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
 const v=find('video'),sound=find('div').children[0];assert.equal(v.muted,true);assert.equal(v.attempts,2);assert.equal(v.paused,false);assert.equal(sound.hidden,false);assert.equal(timers.size,0);
 document.hidden=true;docListeners.visibilitychange();assert.equal(v.paused,true);assert.equal(timers.size,0);
 document.hidden=false;docListeners.visibilitychange();await flush();assert.equal(v.paused,false);assert.equal(v.muted,true);
 sound.onclick();await flush();assert.ok(v.attempts>=5);assert.equal(v.paused,false);assert.equal(intro.on,true)
});
test('blocked playback can be skipped and missing/stalled media never traps launch',async()=>{
 const {intro,find,flush,timers}=setup({blockAll:true});let opened=0;intro.play(()=>opened++);await flush();
 const buttons=find('div').children;assert.equal(buttons[0].textContent,'Play intro');assert.equal(timers.size,0);buttons[1].onclick();assert.equal(opened,1);
 const missing=setup();missing.intro.play(()=>opened++);missing.find('video').handlers.error();assert.equal(opened,2);
 const stuck=setup();stuck.intro.play(()=>opened++);stuck.find('video').handlers.waiting();for(const f of [...stuck.timers.values()])f();assert.equal(opened,3);assert.equal(stuck.intro.on,false)
});
