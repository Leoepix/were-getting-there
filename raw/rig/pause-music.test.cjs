// Exercise the real 1:1 HUD pause lifecycle with a small DOM/media double.
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
test('pause music is lazy, loops, follows volume and stops on dialog close or hide',()=>{
 const audio=[],events={},nodes={},docEvents={},radio=[];
 const node=()=>({style:{display:'none'},dataset:{},open:false,handlers:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(){},prepend(){},replaceWith(){},remove(){},focus(){},contains(){return false},
  querySelector(s){return (this.queries??={})[s]??=node()},querySelectorAll(){return []},
  addEventListener(k,f){this.handlers[k]=f},showModal(){this.open=true},close(){this.open=false;this.handlers.close?.()}});
 const document={body:node(),documentElement:{style:{setProperty(){}}},hidden:false,createElement(){const e=node();e.firstElementChild=node();return e},querySelector(){return null},addEventListener(k,f){docEvents[k]=f}};
 const $=id=>nodes[id]??=node(),Snd={master:{gain:{value:.8}},ctx:{suspend(){this.state='suspended'},resume(){this.state='running'}}};
 class Audio {constructor(src){this.src=src;this.paused=true;this.currentTime=0;audio.push(this)}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
 const env={Game:{P:{}},Loadout:{},localStorage:{getItem:()=>null,setItem(){}},document,Audio,$,esc:s=>s,performance:{now:()=>2000},MainMenu:{on:false,logo:'',hints:s=>s},Dev:{near:()=>({h:'Philadelphia'})},Stations:{},DevUI:{clock:()=>''},UI:{},Inp:{},Snd,Driver:{loud(){}},CarRadio:{pauseMenu:on=>radio.push(on)},Tunes:{mix(){}},Event:class{},dispatchEvent(){},addEventListener(k,f){events[k]=f}};
 const ctx=vm.createContext(env),Hud=vm.runInContext(fs.readFileSync(path.join(__dirname,'../../js/hud.js'),'utf8')+'\nHud',ctx);
 // Retain the creation of the actual pause dialog.
 const create=document.createElement;let menu;
 document.createElement=tag=>{const n=create();if(tag==='dialog')menu=n;return n};
 Hud.init(node());
 assert.equal(audio.length,0);
 assert.equal(Hud.open(),true);assert.equal(audio.length,1);
 const a=audio[0];assert.equal(a.src,'audio/pause/menu.mp3');assert.equal(a.loop,true);assert.equal(a.paused,false);assert.equal(Snd.ctx.state,'suspended');assert.deepEqual(radio,[true]);
 const s=Hud.settings().querySelector('[type=range]');s.oninput({target:{value:0}});assert.equal(a.volume,0);s.oninput({target:{value:.5}});assert.equal(a.volume,.4);
 a.currentTime=12;menu.close();assert.equal(a.paused,true);assert.equal(Hud.paused,false);assert.equal(Snd.ctx.state,'running');assert.deepEqual(radio,[true,false]);
 Hud.open();assert.equal(audio.length,1);assert.equal(a.currentTime,12);assert.equal(a.paused,false);
 document.hidden=true;docEvents.visibilitychange();assert.equal(a.paused,true);
 document.hidden=false;docEvents.visibilitychange();assert.equal(a.paused,false);
 events.pagehide();assert.equal(a.paused,true);
 menu.close();docEvents.visibilitychange();assert.equal(a.paused,true);
});
