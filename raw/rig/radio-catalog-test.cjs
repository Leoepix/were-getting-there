const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),THREE=require('../../lib/three.min.js');
const db=new Map(),saved=new Map();
class FakeAudio extends EventTarget {
 constructor(){super();this.paused=true;this.ended=false;this.currentTime=0;this.duration=200;this.volume=1;this.src='';}
 play(){this.paused=false;this.dispatchEvent(new Event('playing'));return Promise.resolve();}
 pause(){if(!this.paused){this.paused=true;this.dispatchEvent(new Event('pause'));}}
 getAttribute(k){return this[k];} removeAttribute(k){this[k]='';} load(){}
}
const fakeCanvas={getContext(){return {fillRect(){},fillText(){},measureText(t){return {width:t.length*15}},save(){},beginPath(){},rect(){},clip(){},restore(){}}}};
const idb={open(){let req={result:{objectStoreNames:{contains:()=>true},transaction(store,mode){const tx={objectStore(){return {getAll(){let g={result:[...db.values()]};queueMicrotask(()=>g.onsuccess());return g},put(t){db.set(t.id,t)}}}};if(mode==='readwrite')queueMicrotask(()=>tx.oncomplete());return tx}}};queueMicrotask(()=>req.onsuccess());return req}};
const context=()=>vm.createContext({THREE,console,assert,Audio:FakeAudio,Blob,URL,queueMicrotask,localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},window:{indexedDB:idb,addEventListener(){}},indexedDB:idb,addEventListener(){},document:{getElementById(){return null},createElement(){return {...fakeCanvas}}}});
const src=f=>fs.readFileSync(__dirname+'/../../js/'+f,'utf8');
const stub=`
const W={cam:new T3.PerspectiveCamera(70,1.6,.01,100)};
const Game={mode:'street',save:{chase:false},veh:null,step(){},onKey(){}};
const Inp={cv:{getBoundingClientRect(){return {left:0,top:0,width:800,height:500}}},locked:false};
const UI={open:null,card(){},toast(){}};
const Drive={on(type,mot){const c=new T3.Group();W.cam.add(c);Game.veh={type,mot,c};},off(){disposeTree(Game.veh.c);Game.veh=null;}};
let gain=1;const Snd={ctx:{currentTime:0},mus:{gain:{setTargetAtTime(v){gain=v}}},musicVol:.5,setVol(){}};
const Radio={cur:null};
`;
const run=(ctx,s)=>vm.runInContext(s,ctx);
async function init(){const ctx=context();run(ctx,src('util.js'));run(ctx,stub);run(ctx,src('radio-catalog.js'));run(ctx,src('car-radio.js'));await run(ctx,'CarRadio.ready');return ctx;}
(async()=>{
 const c=await init();
 const catalog=run(c,'RADIO_CATALOG.map(t=>({...t}))');
 assert(catalog.length>=14);
 for(const t of catalog){assert(fs.existsSync(__dirname+'/../../'+t.url),t.url);assert.equal(fs.statSync(__dirname+'/../../'+t.url).size,t.sourceBytes,t.url);}
 run(c,`assert.equal(CarRadio.tracks.length,RADIO_CATALOG.length);assert.equal(CarRadio.current.bundled,true);assert.equal(CarRadio.playing,false);assert(CarRadio.audio.src.startsWith('audio/radio/'));Drive.on('car','bmw_m3_f80');assert.equal(CarRadio.playing,true);assert.equal(gain,0);CarRadio.tune('routes');assert.equal(CarRadio.current.station,'routes');let previous=CarRadio.current;CarRadio.skip(1);assert.notEqual(CarRadio.current.id,previous.id);CarRadio.setVolume(.3);assert.equal(CarRadio.audio.volume,.3);CarRadio.tune('night');assert.equal(CarRadio.current.station,'night');CarRadio.toggle();assert.equal(CarRadio.playing,false);CarRadio.toggle();assert.equal(CarRadio.playing,true);Drive.off();assert.equal(CarRadio.audio.paused,true);`);
 await run(c,`(async()=>{const t=CarRadio.tracks.find(t=>t.bundled);await CarRadio.assign(t,'night');assert.equal(CarRadio.settings.stationOverrides[t.id],'night');const f=Object.assign(new Blob(['custom'],{type:'audio/mpeg'}),{name:'custom.mp3',lastModified:1});assert.equal(await CarRadio.importFiles([f]),1);assert.equal(CarRadio.tracks.length,RADIO_CATALOG.length+1);CarRadio.tune('all');const custom=CarRadio.tracks.find(t=>t.title==='custom');assert(!custom.bundled);})()`);
 const c2=await init();
 run(c2,`assert.equal(CarRadio.tracks.length,RADIO_CATALOG.length+1);assert.equal(CarRadio.settings.volume,.3);assert.equal(CarRadio.tracks.find(t=>t.bundled).station,'night');`);
 // Simulate an older browser that had already imported one of the bundled files.
 const first=catalog[0],legacyId=first.sourceName+'|'+first.sourceBytes+'|123';
 db.set(legacyId,{id:legacyId,title:first.title,station:'routes',blob:new Blob(['legacy'])});
 saved.set('wgt-car-radio-v1',JSON.stringify({track:legacyId,time:34,station:'all'}));
 const c3=await init();
 run(c3,`assert.equal(CarRadio.tracks.length,RADIO_CATALOG.length+1);assert.equal(CarRadio.current.id,'${first.id}');assert.equal(CarRadio.settings.time,34);assert(CarRadio.current.bundled);`);
 console.log('PASS: '+catalog.length+' bundled tracks, file sizes, automatic playback, station/skip/volume, saved overrides, local imports and old-library deduplication');
})().catch(e=>{console.error(e);process.exit(1)});
