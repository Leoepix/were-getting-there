'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/crossings.js'),'utf8');
function setup(){
  const c=vm.createContext({clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),U:{time:{value:0}},dim:()=>({L:18,fl:1}),RightOfWay:{brake:d=>Math.sqrt(Math.max(0,9*d))}});
  vm.runInContext(`var Game={svc:[]},Plus={amb:[]};const Around={cars:[],visit(x,z,r,f){return this.cars.some(o=>Math.hypot(o.x-x,o.z-z)<r+1&&f(o))}};`+s.slice(s.indexOf('const Gates'),s.indexOf('\n{\n'))+`
    // Two tracks along +x (offset 2.2), a street along +z, eight wide.
    const l={id:'WAR',len:3000,off:()=>2.2},r={w:4};
    const at=(s,x)=>({l,s,x,y:0,z:0,a:Math.PI/2,r,u:0,ra:0,off:2.2});
    const [C]=Gates.group([at(1000,-1),at(1001,0),at(1002,1)]);Gates.near=[C];
    const train=(s,o)=>({line:l,dir:1,s,v:16,cars:[1,2,3],...o});
    const car=(z,o)=>({x:2,y:0,z,a:0,v:8,L6:0,f:1,...o});
    const drive=(c,t)=>{for(let i=0;i<t*50;i++){const go=Gates.car(c,8,c.a,.02);c.v=go<c.v?Math.max(go,c.v-9*.02):Math.min(go,c.v+3*.02);c.z+=c.v*Math.cos(c.a)*.02}return c}`,c);
  return q=>vm.runInContext(q,c);
}
test('samples of one place make one crossing, as wide as its tracks and its street',()=>{
  const run=setup();
  assert.equal(run('Gates.group([at(1000,-1),at(1001,0),at(1002,1),at(1200,199)]).length'),2);
  assert.equal(run('C.lines[0].s'),1001);
  assert(Math.abs(run('C.hn')-3.8)<.01);assert(Math.abs(run('C.ht')-5)<.01);
});
test('the lamps start before a train arrives and stay on until its last car is over',()=>{
  const run=setup();
  const eta=q=>run(`Gates.trains.set(1,Object.assign(${q},{key:1}));Gates.eta(C)`);
  assert(eta('train(700)')>run('Gates.WARN'));
  const e=eta('train(860)');assert(e>7&&e<9,e);
  assert.equal(eta('train(1001)'),0);
  assert.equal(eta('train(1040)'),0,'the last car is still on the street');
  assert.equal(eta('train(1100)'),Infinity);
  assert.equal(eta('train(1100,{dir:-1,s:1100})')<6,true,'from the other side too');
  run('Gates.trains.clear();Game.svc=[{T:train(950,{v:0})}]');assert.equal(run('Gates.eta(C)'),Infinity,'it stands at a station');
  run('Game.svc[0].T.s=975');assert.equal(run('Gates.eta(C)'),0,'but not right in front of the street');
});
test('drivers stop at the line, before the arm, and go on when it opens',()=>{
  const run=setup();
  run('C.on=true;C.t=5;const c=drive(car(-40),12)');
  const nose=run('c.z+2.3');assert(nose<-run('C.hn')-2.7&&nose>-run('C.hn')-4,nose);
  run('C.on=false;drive(c,12)');assert(run('c.z')>10);
  run('C.on=true;const d=drive(car(40,{a:Math.PI,x:-2}),12)');assert(run('d.z-2.3')>run('C.hn')+2.7);
  run('const e=drive(car(0,{v:1}),6)');assert(run('e.z')>10,'whoever is on the track drives off it');
  run('const f=drive(car(-40,{x:30}),12)');assert(run('f.z')>10,'the next street is open');
});
test('careful drivers keep the track clear behind a queue, a rash one does not',()=>{
  const run=setup();
  run('Around.cars=[car(10,{v:0})];Gates.RASH=0;const c=car(-9.3,{v:1})');
  assert(run('Gates.hold(c,c.x,0,c.z,0,2.3,.02)')<1);
  run('Gates.RASH=1;const d=car(-9.3,{v:1})');assert.equal(run('Gates.hold(d,d.x,0,d.z,0,2.3,.02)'),Infinity);
  run('Around.cars=[]');assert.equal(run('Gates.hold(c,c.x,0,c.z,0,2.3,.02)'),Infinity,'room again');
});
test('the timetable depends on the clock alone and moves each train at its speed',()=>{
  const run=setup();
  run('const a=Gates.timetable(l,1,5000),b=Gates.timetable(l,1,5002),m=Gates.timetable(l,-1,5000),n=Gates.timetable(l,-1,5002)');
  assert(run('a.length')>0);
  assert.equal(run('a.every(e=>{const q=b.find(f=>f.key===e.key);return !q||Math.abs(q.s-e.s-32)<.01})'),true);
  assert.equal(run('m.every(e=>{const q=n.find(f=>f.key===e.key);return !q||Math.abs(q.s-e.s+32)<.01})'),true);
  assert.equal(run('a.some(e=>b.some(f=>f.key===e.key))'),true);
});
test('people on foot wait at the track and only when they head for it',()=>{
  const run=setup();run('C.on=true');
  assert.equal(run('Gates.foot({x:6,y:0,z:-4.5,a:0})'),true);
  assert.equal(run('Gates.foot({x:6,y:0,z:-4.5,a:Math.PI})'),false);
  assert.equal(run('Gates.foot({x:6,y:0,z:0,a:0})'),false,'already on it: keep going');
  run('C.on=false');assert.equal(run('Gates.foot({x:6,y:0,z:-4.5,a:0})'),false);
});
