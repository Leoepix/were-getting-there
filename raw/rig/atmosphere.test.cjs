'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync(path.join(__dirname,'../../js',name+'.js'),'utf8');
function setup(){
  const events=[],nodes=[],handlers={};
  const p=()=>({value:0,setValueAtTime(v){assert(Number.isFinite(v));this.value=v;},setTargetAtTime(v){assert(Number.isFinite(v));this.value=v;},linearRampToValueAtTime(v){assert(Number.isFinite(v));this.value=v;},exponentialRampToValueAtTime(v){assert(v>0);this.value=v;}});
  function node(){const n={gain:p(),frequency:p(),Q:p(),pan:p(),connect(q){this.output=q;},disconnect(){this.output=null;},start(at,offset){events.push({at,offset,node:this});},stop(){this.stopped=true;}};nodes.push(n);return n;}
  const audio={currentTime:0,sampleRate:1000,state:'running',createGain:node,createBiquadFilter:node,createStereoPanner:node,createBufferSource:node,createOscillator:node,createBuffer(c,l,r){const data=new Float32Array(l);return {duration:l/r,getChannelData:()=>data};}};
  const ctx=vm.createContext({console,setTimeout(){},setInterval(){},document:{hidden:false,addEventListener(n,f){handlers[n]=f;}},hash2:()=>.8,UI:{},W:{weather:'clear',day:.5,ug:0,city:{visible:true}},Game:{mode:'street',P:{x:0,z:0,y:0,yaw:0},save:{},step(){},begin(){},juke(){snd.style='G';}},SAVE0_EXTRA:{},Cars:{a:[]},Peds:{a:[]},Hail:{a:[]},CarRadio:{playing:false},PartyEvents:{audibility:0},Portable:{playing:false},hoodAt:()=>({k:'cc'}),isPark:()=>false});
  vm.runInContext(src('audio'),ctx);
  const snd=vm.runInContext('Snd',ctx);ctx.snd=snd;snd.ctx=audio;snd.sfx=node();snd.mus=node();snd.noise=audio.createBuffer(1,2000,1000);snd.next=.1;snd.step=0;
  vm.runInContext(src('atmosphere'),ctx);
  const A=vm.runInContext('Atmosphere',ctx);
  function step(seconds){for(let t=0;t<seconds;t+=.05){audio.currentTime+=.05;ctx.Game.step(.05);snd.seq();}}
  return {A,snd,audio,ctx,events,nodes,handlers,step};
}
test('intermittent soundtrack spends most time quiet and does not repeat adjacent cues',()=>{
  const {A}=setup(),d=A.director(()=>.5),s={weather:'clear',hood:'cc',night:0};
  let playing=0,last,lastPhase='quiet',changes=0;
  for(let t=0;t<1800;t++){
    d.tick(1,s,'intermittent');
    const state=d.state;
    if(state.phase==='music'){playing++;if(lastPhase!=='music'){assert.notEqual(state.key,last);last=state.key;changes++;}}
    lastPhase=state.phase;
  }
  assert(playing>350&&playing<750);assert(changes>=5);
  const initial=d.state.left;d.tick(60,s,'intermittent',true);assert.equal(d.state.left,initial);
  d.rest();d.tick(0,s,'continuous');assert.equal(d.state.phase,'music');
  d.tick(1,s,'off');assert.equal(d.state.phase,'quiet');
  d.play(s,'G');d.tick(1,s,'off');assert.equal(d.state.key,'G');assert(d.state.forced);
});
test('weather, activity, enclosure, and day/night change the environmental mix',()=>{
  const {A}=setup(),s={outdoor:true,cabin:false,underground:0,weather:'clear',hood:'cc',density:1,people:1,night:0,wind:.5};
  const a=A.levels(s),r=A.levels({...s,weather:'rain'}),b=A.levels({...s,cabin:true}),u=A.levels({...s,underground:1,outdoor:false,indoor:true}),n=A.levels({...s,night:1,park:true,hood:'sub'});
  assert(a.wind>0&&a.road>0&&a.crowd>0&&a.bird>0);
  assert.equal(a.rain,0);assert(r.rain>0&&r.drops>0);assert.equal(r.bird,0);
  assert(b.road<a.road&&b.wind<a.wind&&b.crowd<a.crowd);
  assert.equal(u.road,0);assert.equal(u.wind,0);assert(u.room>0);
  assert(n.night>0&&n.bird===0);
  assert(A.levels({...s,people:0}).crowd<a.crowd);
  assert(A.levels({...s,density:0}).road<a.road);
});
test('directional attenuation reacts to listener rotation and height',()=>{
  const {A}=setup(),o={x:10,y:0,z:0};
  assert(A.spatial({x:0,y:0,z:0,yaw:0},o,30).pan>0);
  assert(A.spatial({x:0,y:0,z:0,yaw:Math.PI},o,30).pan<0);
  assert.equal(A.spatial({x:0,y:0,z:0},o,5).gain,0);
  assert(A.spatial({x:0,y:20,z:0},o,30).gain<A.spatial({x:0,y:0,z:0},o,30).gain);
});
test('live graph remains bounded, respects settings and does not touch radio or shared music gain',()=>{
  const {A,snd,ctx,events,handlers,step}=setup();
  step(.3);const graph=A.graph,master=graph.master,bg=graph.bg;
  assert.equal(master.output,snd.sfx);assert.equal(bg.output,snd.mus);assert.equal(graph.sources.length,9);
  assert.equal(bg.gain.value,0);assert.equal(ctx.Game.save.exploreMusic,'intermittent');
  assert.equal(graph.layers.rain.gain.gain.value,0);
  ctx.W.weather='rain';ctx.Cars.a=[{r:true,f:1,x:3,y:0,z:0,v:10}];step(.4);
  assert(graph.layers.rain.gain.gain.value>0);assert(graph.cars[0].gain.gain.value>0);assert(graph.cars[0].pan.pan.value>0);
  ctx.Game.save.ambienceVol=0;step(.3);assert.equal(master.gain.value,0);
  ctx.Game.save.ambienceVol=.8;ctx.W.weather='clear';step(.3);
  A.request('riverDawn');const count=events.length;step(.6);
  assert(events.length>count);assert.equal(bg.gain.value,1);assert.equal(snd.mus.gain.value,0);
  ctx.CarRadio.playing=true;step(.3);assert.equal(bg.gain.value,0);assert(master.gain.value>0);
  ctx.CarRadio.playing=false;ctx.Portable.playing=true;step(.3);assert.equal(bg.gain.value,0);
  ctx.Portable.playing=false;ctx.PartyEvents.audibility=.5;step(.3);assert.equal(bg.gain.value,0);
  ctx.PartyEvents.audibility=0;step(.3);assert.equal(bg.gain.value,1);
  ctx.UI.open='pause';step(.3);assert.equal(bg.gain.value,0);assert.equal(master.gain.value,0);
  ctx.UI.open=null;step(.3);assert.equal(bg.gain.value,1);
  ctx.document.hidden=true;handlers.visibilitychange();assert.equal(master.gain.value,0);assert.equal(bg.gain.value,0);
  ctx.document.hidden=false;ctx.Game.save.exploreMusic='off';A.rest();step(.3);assert.equal(bg.gain.value,0);
  assert.equal(A.graph,graph);assert.equal(graph.sources.length,9);
});
test('scripted score owns the music scheduler and explicit juke still plays',()=>{
  const {A,snd,ctx,events,step}=setup();step(.3);A.request('riverDawn');step(.3);
  let calls=0;snd.score={tick(){calls++;}};const before=events.length;step(.5);
  assert(calls>0);assert.equal(A.graph.bg.gain.value,0);assert.equal(events.length,before);
  snd.score=null;ctx.Game.juke();assert.equal(A.state.key,'G');step(.25);
  assert.equal(A.graph.bg.gain.value,1);
});
test('downtown has an audible bed without nearby actors, suburbs fade and rails are localized',()=>{
  const {A,ctx,step}=setup(),base={outdoor:true,weather:'clear',night:0,wind:.5,density:0,people:0};
  const city=A.levels({...base,hood:'cc'}),sub=A.levels({...base,hood:'sub'});
  assert(city.road>sub.road*5);assert(city.crowd>sub.crowd*10);
  assert(A.levels({...base,hood:'cc',rail:1}).rail>0);
  assert.equal(A.levels({...base,hood:'cc',rail:0}).rail,0);
  step(.3);const initial=A.graph.layers.road.gain.gain.value;
  ctx.hoodAt=()=>({k:'sub'});step(8);
  assert(A.graph.layers.road.gain.gain.value<initial*.4);
});
test('all three shipped ambience assets exist',()=>{
  for(const f of ['traffic-bed','sidewalk-walla','rail-pass'])
    assert(fs.statSync(path.join(__dirname,'../../audio/ambience',f+'.mp3')).size>10000);
});
