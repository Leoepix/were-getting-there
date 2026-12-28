/* Run: node raw/rig/party-events-test.cjs */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),THREE=require('../../lib/three.min.js');
const ctx=vm.createContext({THREE,console,assert});
const run=s=>vm.runInContext(s,ctx);
run(String.raw`
const T3=THREE,TILE=128,Game={mode:'street',P:{x:0,y:0,z:-6},step(){}},Dev={on:1};
const INN={},INTER=[],Inn={on:false,k:null,enter(k){this.on=true;this.k=k;},leave(cb){this.on=false;this.k=null;cb?.();}};
const W={city:new T3.Group(),day:.85},Home={},Miss={},Combat={},Jobs={},Net={id:0};
const UI={open:false,toast(){}},MAT={soft:new T3.MeshStandardMaterial()},Takeovers={active:null};
const DevUI={on:1,sky(){return ''},step(){},h(t){return t},b(t){return t},seg(a){return a.join('')}};
const document={hidden:false,querySelectorAll(){return []},addEventListener(){}};
function addEventListener(){} function esc(s){return s.replaceAll('&','&amp;')}
const URL={createObjectURL(f){return 'blob:'+f.name}};
let audioInstance=null;
class Audio {
  constructor(){audioInstance=this;this.paused=true;this.listeners={};this.volume=1;this.src='';}
  addEventListener(k,f){this.listeners[k]=f;} play(){this.paused=false;this.listeners.playing?.();return Promise.resolve();}
  pause(){this.paused=true;} removeAttribute(){this.src='';}load(){} emit(k){this.listeners[k]?.();}
}
function param(){return {value:0,setTargetAtTime(v){this.value=v;}}}
let lastGain,lastFilter,lastPan;
const Snd={musicVol:1,master:{},ctx:{
  currentTime:0,createBiquadFilter(){return lastFilter={frequency:param(),connect(){}}},
  createGain(){return lastGain={gain:param(),connect(){}}},
  createStereoPanner(){return lastPan={pan:param(),connect(){}}},
  createMediaElementSource(){return {connect(){}}}
}};
const ROADS=[{n:'Mock Street',c:2,lifted:()=>false,w:3}];
const house={x:40,z:-12,y:0,k:'row',shop:-1,w:6,d:10,h:9,ry:0,r:0,s:40};
const near={...house,x:18},warehouse={...house,x:80,z:-14,k:'big',st:2,w:22,h:12};
const g0=new T3.Group();W.city.add(g0);
const tile={i:0,j:-1,g0,lots:[house,near,warehouse]},Tiles=new Map([[0,tile]]);
function roadAt(x,z){return {d:Math.abs(z),r:ROADS[0]}} function hoodAt(){return {n:'Test district'}}
function solidAt(){return false}function groundY(){return 0}function isWater(){return false}function cutAt(){return false}
function whois(){return {h:1}}function personParts(){return []}function fuse(){return new T3.BoxGeometry(.4,1.7,.3)}function posed(){}
function cityPins(){return []}function disposeTree(o){o.removeFromParent();o.traverse(m=>{m.geometry?.dispose();if(m.material?.userData.own)m.material.dispose()});}
const PARTY_CATALOG=[{title:'Test track A',kind:'house',url:'audio/parties/mock-a.mp3'},{title:'Test track B',kind:'house',url:'audio/parties/mock-b.mp3'},{title:'Test rave',kind:'rave',url:'audio/parties/mock-rave.mp3',parts:['audio/parties/mock-rave.mp3','audio/parties/mock-rave-next.mp3']}];
`);
vm.runInContext(fs.readFileSync(__dirname+'/../../js/party-events.js','utf8'),ctx);
run(String.raw`
const p={x:0,y:0,z:0,yaw:0},e={x:0,y:0,z:0,kind:'house'};
const close=PartyEvents.spatial(p,e),middle=PartyEvents.spatial({...p,z:-40},e),far=PartyEvents.spatial({...p,z:-90},e);
assert(close.gain>middle.gain&&middle.gain>far.gain&&far.gain===0,'distance falloff');
assert(close.cutoff>middle.cutoff,'distant bass muffling');
assert(PartyEvents.spatial(p,e,true).gain<close.gain,'car cabin muffling');
assert(PartyEvents.spatial(p,{...e,x:20}).pan>0,'right directional audio');
assert(PartyEvents.spatial({...p,yaw:Math.PI},{...e,x:20}).pan<0,'listener yaw');
Dev.on=0;assert(!PartyEvents.start('house',true));assert.equal(PartyEvents.status(),'');
Dev.on=1;assert(PartyEvents.start('house',true));assert.equal(PartyEvents.active.lot,near);
assert(PartyEvents.active.people.length>=5&&PartyEvents.active.people.length<=12);
assert.equal(cityPins().length,0,'encounter undiscovered until close');
PartyEvents.tick(.1);assert.equal(cityPins().length,1);assert(lastGain.gain.value>0);
assert(PartyEvents.audibility>0);
const src=audioInstance.src;audioInstance.emit('ended');assert.notEqual(audioInstance.src,src,'next track');
Game.P.x=-35;PartyEvents.tick(.1);const distantGain=lastGain.gain.value;
Game.P.x=18;PartyEvents.tick(.1);assert(lastGain.gain.value>distantGain,'approach gets louder');
Snd.musicVol=0;PartyEvents.tick(.1);assert.equal(PartyEvents.audibility,0);assert(audioInstance.paused);
Snd.musicVol=1;PartyEvents.tick(.1);assert(!audioInstance.paused);
document.hidden=true;PartyEvents.tick(.1);assert(audioInstance.paused);document.hidden=false;
assert(!PartyEvents.start('rave',true),'one event at a time');
const entry=PartyEvents.active.entry;assert(entry,'safe exterior entry');
Game.P.x=entry.x;Game.P.z=entry.z;assert(PartyEvents.enter());assert(Inn.on);assert.equal(Object.keys(INN).length,0,'temporary indoor room is not a permanent landmark');
const before=audioInstance.src, remaining=PartyEvents.active.left;
Game.P.x=19000;Game.P.z=-10;PartyEvents.tick(.1);assert(PartyEvents.active);assert.equal(PartyEvents.active.left,remaining);assert.equal(audioInstance.src,before);assert.equal(lastFilter.frequency.value,16000);assert(PartyEvents.audibility>.9);
let exits=0,ticks=[];const g=new Proxy({},{get:()=>()=>{}});const B=new Proxy({g,I:{tick:ticks},npc(){return {position:{y:0},rotation:{y:0}}},exit(){exits++;}},{get:(o,k)=>o[k]||(()=>{})});
INN.partyEncounter.build(B);assert.equal(exits,1);assert(ticks.length>=8);ticks.forEach(f=>f(.1));
Inn.on=false;Inn.k=null;Game.P.x=entry.x;Game.P.z=entry.z;PartyEvents.tick(.1);assert(PartyEvents.active,'exit returns to the outdoor encounter');assert(lastFilter.frequency.value<16000);

PartyEvents.stop();assert.equal(W.city.children.length,1);assert.equal(cityPins().length,0);assert.equal(audioInstance.src,'');
Game.P.x=60;assert(PartyEvents.start('rave',true));assert(PartyEvents.active.people.length>=12);
assert(audioInstance.src.includes('mock-rave'));const raveSrc=audioInstance.src;audioInstance.emit('ended');assert.notEqual(audioInstance.src,raveSrc,'ordered long mix section advancement');PartyEvents.tick(.1);assert(!audioInstance.paused);
Net.id=1;PartyEvents.tick(.1);assert(!PartyEvents.active&&audioInstance.paused);assert(!PartyEvents.start('rave',true));Net.id=0;
assert.equal(PartyEvents.addFiles([{name:'example.mp3',size:10,type:'audio/mpeg'}],'rave'),1);
assert.equal(PartyEvents.addFiles([{name:'example.mp3',size:10,type:'audio/mpeg'}],'rave'),0);
assert(PartyEvents.status().includes('Rave tracks: 2'));
Game.P.x=60;assert(PartyEvents.start('rave',true));g0.removeFromParent();PartyEvents.tick(.1);assert(!PartyEvents.active,'cleanup streamed venue');
console.log('PASS: nearest valid lots, separate playlists, falloff, directional panning, cabin filtering, soundtrack ducking signal, discovery pin, pause/mute, cleanup, local import, solo guard');
`);
