const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),THREE=require('../../lib/three.min.js');
const ctx=vm.createContext({THREE,console,assert});
const load=f=>vm.runInContext(fs.readFileSync(__dirname+'/../../js/'+f,'utf8'),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx);
load('drive-physics.js');
run(`
const T3=THREE,V3=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z);
function rollStep(s,input,seconds,mu=1){for(let i=0;i<Math.round(seconds*75);i++)RoadDrive.step(s,input,mu,0,1/75);return s;}
const p=RoadDrive.config({},'bmw_m3_f80'),s=RoadDrive.state(p,0,16);
rollStep(s,{gas:1,brake:0,steer:1,hand:true},1);
assert(s.drift>.35&&Math.abs(s.slipAngle)>.2&&Math.abs(s.slipAngle)<1.25,'sustained drift');
rollStep(s,{gas:1,brake:0,steer:-1,hand:false},.5);
assert(Number.isFinite(s.yaw));rollStep(s,{gas:0,brake:0,steer:0,hand:false},2);
assert(s.drift<.1&&Math.abs(s.slipAngle)<.15,'grip recovery');
const donut=RoadDrive.state(p);rollStep(donut,{gas:1,brake:1,steer:1,hand:true},4);
assert(donut.donut&&Math.abs(donut.h)>4&&donut.wheelRear>Math.abs(donut.forward),'donut rotation and driven wheelspin');
const fwd=RoadDrive.state(RoadDrive.config({k:'sedan',acc:8,max:25},'commuter'));rollStep(fwd,{gas:1,brake:1,steer:1,hand:true},4);
assert(!fwd.donut,'front-drive cannot rear-power donut');
const coast=RoadDrive.state(p,0,16);rollStep(coast,{gas:0,brake:0,steer:0,hand:false},1);assert(Math.abs(coast.slipAngle)<.001);
const SAVE0_EXTRA={},Game={mode:'street',P:{x:0,y:0,z:0},save:{},street(){},step(){},earn(){},store(){}};
const Contact={runners:new Set()};
const W={city:new T3.Group()},UI={toast(){},open:false},Miss={},Combat={},Jobs={},Home={},Net={id:0},Cars={a:[]};
const document={body:{appendChild(){}},createElement(){return {style:{},textContent:''}}};
const MOTORS={bmw_m3_f80:{k:'bmw_m3_f80',cols:['#fff']}},CGEO={bmw_m3_f80:[{}]};
const RealFleet={D:{},driving(){return new T3.Group()}},FX8={emit(){}},Snd={ctx:null};
const MAT={soft:new T3.MeshStandardMaterial(),vc:new T3.MeshStandardMaterial()};
const ROADS=[
 {i:1,n:'A',c:2,w:6,len:80,pos:s=>V3(60,0,s),ang:()=>0,lifted:()=>false},
 {i:2,n:'B',c:2,w:6,len:80,pos:s=>V3(60+s-40,0,0),ang:()=>Math.PI/2,lifted:()=>false}
];
function roadAt(x,z,max,skip){let d1=Math.abs(x-60),d2=Math.abs(z);return skip===1||d2<d1&&skip!==2?{r:ROADS[1],d:d2,s:40+x-60}:{r:ROADS[0],d:d1,s:z};}
function hoodAt(){return {n:'Test district'}} function groundY(){return 0} function cutAt(){return null}
function isWater(){return false} function solidAt(){return false}
function whois(){return {h:1}}function personParts(w,lod){return [{lod}]}
function fuse(parts){const g=new T3.BoxGeometry(.4,1.7,.3);g.userData.lod=parts[0].lod;return g;}function posed(){}
class GB{box(){} mesh(){return new T3.Group()}}
function motorMesh(){return new T3.Group()}function disposeTree(o){o.removeFromParent();o.traverse(m=>m.geometry?.dispose());}
function cityPins(){return []}const Dev={on:1};function esc(s){return s.replaceAll('&','&amp;')}const DevUI={sky(){return ''},step(){},h(s){return s},seg(a){return a.join('')},b(s){return s}};
`);
load('takeovers.js');
run(`
const c=Takeovers.newCombo();let points=0;for(let i=0;i<75;i++)points+=Takeovers.score(c,donut,1/75);
assert(points>30&&c.streak>.9,'donut points');Takeovers.score(c,donut,.1,true);assert.equal(c.streak,0,'collision breaks combo');
const air={...donut,grounded:false};assert.equal(Takeovers.score(c,air,.1),0,'airborne cannot farm score');
const burn=Takeovers.newCombo(),b={...donut,donut:false,burnout:true,forward:0,lateral:0,wspin:1};
for(let i=0;i<600;i++)Takeovers.score(burn,b,1/75);assert(burn.points<200,'stationary burnout cap');
const venues=Takeovers.candidates(Game.P);assert(venues.length>0,'crossroad candidate');
assert.equal(Takeovers.venueReady(venues[0]).people.length,56);
Dev.on=0;assert(!Takeovers.start(true),'manual spawn requires dev mode');assert.equal(Takeovers.devStatus(),'');assert(!DevUI.sky().includes('Start takeover'));
Dev.on=1;assert(DevUI.sky().includes('Start takeover at nearest intersection'));
Game.P.x=60;Game.P.z=0;
assert(Takeovers.start(true));const e=Takeovers.active;
assert.equal(e.x,60);assert.equal(e.z,0);assert.equal(e.intersection,'A & B');
assert(Takeovers.devStatus().includes('A & B'));assert(DevUI.sky().includes('A &amp; B'));
Dev.on=0;assert.equal(Takeovers.devStatus(),'');assert(!DevUI.sky().includes('A &amp; B'));Dev.on=1;
assert(!Takeovers.start(true),'cannot replace ongoing event');Game.P.x=e.x+8;Game.P.z=e.z;Takeovers.update(.05);
assert(e.active);assert.equal(e.crowd.reduce((n,b)=>n+b.people.length,0),56);assert.equal(e.cars.length,2);assert.equal(Contact.runners.size,2);assert.equal(cityPins().length,1);
// Approach and leave the crowd. Every spectator should be in just one visible batch.
for(const dx of [8,24,50,0]){
  Game.P.x=e.x+dx;Takeovers.update(.05);
  assert(e.cars.every(c=>c.m.visible),'approaching never hides either car');
  const counts=[0,0];
  for(const m of e.root.children)if(m.isInstancedMesh&&m.visible)counts[m.geometry.userData.lod]+=m.count;
  assert.equal(counts[0]+counts[1],56);
  if(dx===24)assert(counts[0]>0&&counts[1]>0,'mixed crowd detail');
  else assert.equal(counts[dx<24?0:1],56,'nearby spectators have detailed faces');
}
const approaching={r:ROADS[0],f:1,x:e.x,z:e.z-20,a:0},departing={...approaching,a:Math.PI};
assert(Takeovers.trafficLimit(approaching,12)<12);assert.equal(Takeovers.trafficLimit(departing,12),12);
Game.veh={type:'car',rd:donut,v:3};Game.P.x=e.x;Game.P.z=e.z;for(let i=0;i<75;i++)Takeovers.update(1/75);assert(e.total>0&&e.joined);
Takeovers.stop('ended',false);assert.equal(W.city.children.length,0);assert.equal(Contact.runners.size,0);assert.equal(cityPins().length,0);assert(!Takeovers.active);
assert(Takeovers.start(true),'manual start can reuse the nearest intersection');Takeovers.stop('ended',false);
Game.P.x=1000;assert(!Takeovers.start(true),'no nearby venue');assert(Takeovers.devStatus().includes('No eligible intersection'));
Net.id=1;assert(!Takeovers.start(true),'solo scheduling only');
console.log('PASS: drift recovery, RWD donuts, FWD behavior, stunt scoring, 56 spectators, two cars, map pin, traffic yield, event cleanup');
`);
