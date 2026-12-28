const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=require('path');
const THREE=require('../../lib/three.min.js');
const src=name=>fs.readFileSync(path.join(__dirname,'../../js',name),'utf8');
const context=vm.createContext({THREE,console,assert});
const stub=`
const MOTORS={stoga:{n:'SUV'}}, K2M={}, DEALERS=[{id:'mainline',stock:['kelpius','rose','wiss','gt','stoga']}];
let cockpit=()=>null; const Drive={update(){}},Game={veh:null},Inp={k:new Set()};
`;
const test=`
F80.install();
assert.equal(MOTORS.bmw_m3_f80.k,F80.id);
assert.equal(DEALERS[0].stock.length,5);
assert.equal(K2M[F80.id],F80.id);
for(const [i,g] of CGEO[F80.id].entries()){
  const m=KIT.m['car_'+F80.id+(i?'1':'')];
  assert.equal(m.p.length,m.n.length);assert.equal(m.nv,m.s.length);
  assert(m.p.every(Number.isFinite));assert(m.n.every(Number.isFinite));
  assert(m.i.every(x=>x<m.nv));assert(m.s.every(x=>x<13));
  g.computeBoundingBox();let b=g.boundingBox;assert(b.min.z<-2.3&&b.max.z>2.3);
  assert(b.min.y>=-.02&&b.max.y<1.55);assert(b.max.x<1.2);
  let size=b.getSize(V3());console.log('LOD',i,'vertices',m.nv,'triangles',m.i.length/3,'dimensions',size.toArray().map(x=>x.toFixed(2)));
  assert(g.getAttribute('glow'));assert(g.getAttribute('color'));
}
assert(CGEO[F80.id][1].index.count<CGEO[F80.id][0].index.count);
const cabin=cockpit('car','#c8ccd0',MOTORS[F80.id]);
assert(cabin.isGroup);assert(cabin.userData.f80);
Game.veh={c:cabin,st:.5,v:18,K:MOTORS[F80.id]};
Drive.update(.016);assert(cabin.userData.f80.wheel.rotation.z<0);
assert(cabin.userData.f80.needles.every(n=>Number.isFinite(n.rotation.z)));
console.log('Cockpit + steering + needles + registry PASS');
`;
vm.runInContext(['util.js','kit.js'].map(x=>src(x)).join('\n')+stub+src('m3.js')+test,context);
