'use strict';
// Helicopters and the tank: how many, when, and what they can see.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/heavy.js'),'utf8');
function setup(){
  const c=vm.createContext({console,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>a+(b-a)*Math.random(),damp:(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),TAU:Math.PI*2});
  vm.runInContext(`class V{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}clone(){return new V(this.x,this.y,this.z)}}const V3=(x,y,z)=>new V(x,y,z);
    // one house, 14 high, between z 5 and 9
    const terr=()=>0,groundY=()=>0,solidAt=(x,z,p=0)=>z>5-p&&z<9+p&&Math.abs(x)<6+p?{tag:'lot'}:null,Wreck={top:()=>14},roadAt=()=>null;
    const Net={},Under=()=>null,Combat={},Final={},Talk={},UI={toast(){}},Sand={dead:0},sb=()=>({cops:1}),Heat={n:0},Game={mode:'street',P:{x:0,y:0,z:0}},U={time:{value:0}},Snd={nz(){},tone(){}},Phys={g:13},FX8={emit(){}},shots=[],Law={fire:(o,g)=>shots.push(g)};`+s.slice(s.indexOf('const Heavy'),s.lastIndexOf('\n{\n')),c);
  return q=>vm.runInContext(q,c);
}
test('none below four stars, two at four, then one more every forty seconds up to six',()=>{
  const run=setup();run('Heat.n=3');assert.equal(run('Chopper.want()'),0);run('Heat.n=4');assert.equal(run('Chopper.want()'),2);run('Chopper.age=81');assert.equal(run('Chopper.want()'),4);run('Chopper.age=9999');assert.equal(run('Chopper.want()'),6);
  run('Net.id=1');assert.equal(run('Chopper.want()'),0,'solo play only');run('Net.id=0;Combat.on=1');assert.equal(run('Chopper.want()'),0);
});
test('they look over a roof from high up, not through the house',()=>{
  const run=setup();assert.equal(run('Heavy.clear({x:0,y:9,z:20},{x:0,y:1.2,z:0})'),false);assert.equal(run('Heavy.clear({x:0,y:60,z:12},{x:0,y:1.2,z:0})'),true);assert.equal(run('Heavy.clear({x:20,y:9,z:0},{x:0,y:1.2,z:0})'),true);
});
test('where they hover there is room and a clear line',()=>{
  const run=setup();for(let i=0;i<40;i++){run('var h={x:0,y:50,z:60,i:0},g=Chopper.spot(h)');assert(run('g.y>Heavy.roof(g.x,g.z,3)+4'));assert(run('Heavy.clear({x:g.x,y:g.y+1,z:g.z},Heavy.eye())'));assert(run('g.y')<30,'low');}
});
test('three rifles fire from one door, one marksman from the other',()=>{
  const run=setup();run('const crew=[0,1,2,3].map(i=>({i,far:i===3,s:i===3?1:-1,hp:80,cd:0,m:{rotation:{}}}));Chopper.beam=()=>{};const h={x:20,y:9,z:0,a:0,crew}');
  /* nose to +z and you to the west: local -x faces you */ run('for(let i=0;i<200;i++)Chopper.shoot(h,.05,Game.P)');assert(run('shots.length')>10);assert.equal(run("shots.every(g=>g==='m4')"),true);
  run('shots.length=0;h.a=Math.PI;for(let i=0;i<200;i++)Chopper.shoot(h,.05,Game.P)');assert.equal(run("shots.length>0&&shots.every(g=>g==='barrett')"),true);assert(run('shots.length')<=3,'one round at a time');
});
test('the tank only fires in sight, after it has aimed, and then loads',()=>{
  const run=setup();run('let n=0;Tank.fire=()=>{n++};const e={x:0,y:0,z:40,a:Math.PI,ta:Math.PI,load:0};const go=t=>{for(let i=0;i<t*20;i++)Tank.gun(e,.05)};go(5)');assert.equal(run('n'),0,'a house between');
  run('e.x=40;e.z=0;e.a=e.ta=0;e.los=0;go(1)');assert.equal(run('n'),0,'still turning');run('go(8)');assert(run('n')>=1&&run('n')<=2,'shells '+run('n'));
});
test('the tank stops short of you, and comes on when it loses sight',()=>{
  const run=setup();run('var deckAt=()=>0,isWater=()=>false,pushBox=()=>false,Dispatch={},Force={quietly(){}};Wreck.near=()=>[];Heat.route=()=>({x:0,z:0});const e={x:60,y:0,z:0,a:-Math.PI/2,ta:0,v:0,los:true};for(let i=0;i<900;i++)Tank.drive(e,1/30,Game.P)');
  assert(run('e.x')>7&&run('e.x')<15,'stands at '+run('e.x'));run('e.los=false;for(let i=0;i<30;i++)Tank.drive(e,1/30,Game.P)');assert(run('e.v')>2,'rolls again');
});
test('a police car set alight by the police blows up quietly, one of yours does not',()=>{
  const b=fs.readFileSync(require.resolve('../../js/sandbox.js'),'utf8');assert.match(b,/if \(c\.remoteFuse\)[^;]*Force\.quietly\(go\); else \{ go\(\); Law\.killed\(\); \}/);
});
