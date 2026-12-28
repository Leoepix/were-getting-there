const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),THREE=require('../../lib/three.min.js');
const src=f=>fs.readFileSync(__dirname+'/../../js/'+f,'utf8'),ctx=vm.createContext({THREE,assert,console});
const run=s=>vm.runInContext(s,ctx);
run(src('util.js'));
const kit=src('kit.js');
run(kit.slice(kit.indexOf('function fuse('),kit.indexOf('/* ---------------- people')));
run(kit.split('\n').find(l=>l.startsWith('const carCol = ')));
run(kit.split('\n').find(l=>l.startsWith('function paintMat')));
run(`
const KIT={m:{}},CGEO={},MOTORS={},K2M={},DEALERS=['blvd','pike','snyder','atelier','mainline'].map(id=>({id,stock:[]}));
const W={city:new T3.Group(),cam:new T3.PerspectiveCamera(),day:.5};
const Game={veh:null,P:{x:0,y:0,z:0},save:{},mode:'street'},Cut={two:v=>v.type==='bike'},Snd={play(){}};
const SHARES=[],CARKEEP=[];
let district='north';const hoodAt=()=>({k:district});
function roadAt(x,z){return {s:30,sd:1,r:{c:2,w:5,len:100,pos:(s,o)=>({x:x+o,z}),ang:()=>0}}}
function groundY(){return 0;}
function geoXZ(a,b){return [a*10000,b*10000]}
function buildKit(){MAT.car=paintMat({roughness:.32});}
function cockpit(){return new T3.Group()}
function initPlaces(){}
const Drive={on(t,x,z,h,o){const M=MOTORS[o.mot],m=new T3.InstancedMesh(CGEO[o.mot][0],MAT.car,1),c=cockpit(t,o.col,M);W.city.add(m);W.cam.add(c);Game.veh={mot:o.mot,m,c,K:M,type:M.ride?'bike':'car',col:o.col,st:0,v:3,d:1};},update(){}};
`);
run(src('real-fleet.js'));run(src('drive-physics.js'));
run(`
buildKit();
assert.equal(Object.keys(RealFleet.D).length,11);
for(const [id,d] of Object.entries(RealFleet.D)){
  const k=MOTORS[id],a=RealFleet.detail(id),b=RealFleet.detail(id,1);
  for(const f of [a.full,b.full]){
    assert(f.p.every(Number.isFinite),id+' float');assert(f.n.every(Number.isFinite),id+' normal');assert(f.i.every(i=>i<f.nv),id+' indices');assert.equal(f.nv*3,f.p.length);assert.equal(f.nv,f.s.length);
  }
  assert(CGEO[id][0]&&CGEO[id][1]);
  Drive.on('car',0,0,0,{mot:id,col:d.cols[0]});
  assert.equal(Game.veh.m.userData.roadWheels.length,d.kind==='horse'?0:d.kind==='dirt'?2:d.kind==='trike'?3:4);
  if(['altima18','charger20','challenger20','trackhawk','corvette_c8'].includes(id)){
    const c=Game.veh.c;assert(c.userData.fleetWheel,id+' steering wheel');assert.equal(c.userData.needles.length,2);
    assert(c.userData.radioAnchor.every(Number.isFinite),id+' radio anchor');
    assert(a.body.s.includes(1)&&a.body.s.includes(2)&&a.body.s.includes(6),id+' glass/lights');
    assert(a.full.nv>b.full.nv,id+' reduced LOD');
    for(const q of a.wheels)assert(Math.abs(q.x)<d.w&&Math.abs(q.z)===d.axle,id+' wheel positions');
  }
  if(d.kind==='horse'){assert.equal(Game.veh.m.userData.legs.length,4);assert(!Cut.two(Game.veh));}
  if(k.road){const p=RoadDrive.config(k,id);assert.equal(p.drive,d.drive);const s=RoadDrive.state(p);for(let i=0;i<150;i++)RoadDrive.step(s,{gas:1,brake:0,steer:0,hand:false},1,0,1/75);assert(Number.isFinite(s.forward)&&s.forward>1,id+' acceleration');}
  Drive.update(.016);disposeTree(Game.veh.m);disposeTree(Game.veh.c);
  console.log(id,a.full.nv,b.full.nv);
}
for(const d of DEALERS.filter(d=>d.id!=='mainline'))assert.equal(d.stock.length,5);
initPlaces();assert.equal(SHARES.length,4);assert(SHARES.every(s=>s.mot==='horse'&&s.paid===1));assert.equal(CARKEEP.length,4);
console.log('All vehicle geometry, LODs, wheel/leg rigs, dealer stock, road profiles and horse spawning PASS');
`);
const burb=src('burb.js');run(burb.slice(burb.indexOf('const TRAF =')));
const life=src('life.js');run(life.slice(life.indexOf('const parkKind ='),life.indexOf('/* which tree stands here')));
run(`assert(trafOK('altima18',0,0,{c:0}));assert(!trafOK('corvette_c8',0,0,{c:2}));assert(trafOK('yz450',0,0,{c:2}));assert(!trafOK('yz450',0,0,{c:0}));district='cc';assert(trafOK('corvette_c8',0,0,{c:2}));assert(!trafOK('yz450',0,0,{c:2}));console.log('Traffic neighborhood rules PASS');`);
