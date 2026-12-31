'use strict';
// Police cars as real vehicles: who they hit, what a crash does, and when the crew gets out.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/force.js'),'utf8');
function setup(){
  const c=vm.createContext({console,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>(a+b)/2,V3:(x,y,z)=>({x,y,z})});
  vm.runInContext(`const falls=[],outs=[];let hurt=0;const Net={},Under=()=>null,Peds={a:[]},EYE={p:{x:0,z:0}},Snd={play(){}},FX8={emit(){}},Impact={hit(){}},Knife={of:p=>p.bad},Folk={fall(p,D,f,dead){falls.push(dead);p.r=null}},Sand={},U={time:{value:0}},Gates={mute:0,pushed:[]},Hit={cars:()=>[]},Dispatch={shout(){}},
    Heat={n:3,cops:[]},Posse={cars:[]},Law={out:(c,n)=>outs.push(n)},RightOfWay={brake:g=>Math.sqrt(8*Math.max(0,g))},Game={mode:'street',P:{x:500,y:0,z:0,kx:0,kz:0},inv:0,hurt(d){hurt+=d},shake(){}};
    const cop=(z,o)=>({x:0,y:0,z,a:0,v:10,m:{},...o}),car=(x,z,o)=>({r:{},x,y:0,z,a:0,v:0,f:1,L6:0,...o});`+s.slice(s.indexOf('const Force'),s.indexOf('\n{\n')),c);
  return q=>vm.runInContext(q,c);
}
test('one car per star, and from four stars on more and more',()=>{
  const run=setup();assert.equal(run('Force.units(2,1)'),2);assert.equal(run('Force.units(4,0)'),4);run('for(let i=0;i<60;i++)Force.units(4,1)');assert.equal(run('Force.units(4,0)'),7);run('for(let i=0;i<999;i++)Force.units(5,1)');assert.equal(run('Force.units(5,0)'),12);assert.equal(run('Force.units(3,1)'),3);assert.equal(run('Force.units(4,0)'),4,'starts over');
});
test('a fast one runs people over, a slow one does not, and the one they want only goes down',()=>{
  const run=setup();run('const c=cop(0);Peds.a=[{r:1,x:.5,y:0,z:2},{r:1,x:3,y:0,z:2},{r:1,x:0,y:0,z:1,bad:1}];Force.run(cop(0,{v:2}))');assert.equal(run('falls.length'),0);run('Force.run(c)');assert.equal(run('falls.join()'),'1,0');
  run('Game.P.x=0;Force.run(cop(0))');assert(run('hurt')>20);run('hurt=0;Game.inv=0;Game.veh={};Force.run(cop(0))');assert.equal(run('hurt'),0,'not inside a car');
});
test('police car and traffic car never end up inside each other, and a hard crash costs something',()=>{
  const run=setup();run('const c=cop(0,{v:14}),o=car(0,5);let v=0;for(let i=0;i<60;i++){c.z+=c.v/30;v=Math.max(v,Force.crash(c,o))}');assert(run('v')>10);assert(run('o.z-c.z')>4,'apart '+run('o.z-c.z'));assert(run('o.rest')>1);assert(run('o.hp')<100&&run('c.hp')<100);assert(run('c.v')<8);
  assert.equal(run('Force.crash(cop(0),car(4,0))'),0,'side by side');
});
test('drivers stop for a police car standing in the road, all but the blind ones',()=>{
  const run=setup();run('Heat.cops=[cop(12,{v:0})]');assert(run('Force.brake(car(0,0,{blind:false}),9,0)')<8);assert.equal(run('Force.brake(car(0,0,{blind:true}),9,0)'),9);assert.equal(run('Force.brake(car(5,0,{blind:false}),9,0)'),9,'another lane');
});
test('stuck for ten to thirty seconds, then the crew walks',()=>{
  const run=setup();run('const c=cop(40);Heat.cops=[c];let t=0;for(;t<60&&!Force.jam(c,9,.1,40);t+=.1);');assert(run('t')>=10&&run('t')<=30.2,'after '+run('t'));run('Force.walk(c)');assert.equal(run('c.men'),1);assert.equal(run('outs.join()'),'3');
  run('const d=cop(0);let any=false;for(let i=0;i<600;i++){d.z+=.5;any=Force.jam(d,9,.1,40)||any}');assert.equal(run('any'),false,'not while it gets on');
  run('const p=cop(0);Posse.cars=[p];Force.walk(p)');assert.equal(run('p.halt'),1,'the same for police after somebody else');
});
test('nothing done quietly is your crime',()=>{
  const run=setup();run('const k=cop(0,{fuse:1}),o=car(3,3,{fuse:1});Hit.cars=()=>[{kind:"cruiser",q:k,x:0,z:0},{kind:"car",q:o,x:3,z:3}];let was=0;Force.quietly(()=>{was=Gates.mute})');assert.equal(run('was'),1);assert.equal(run('Gates.mute'),0);assert.equal(run('k.remoteFuse'),1);assert.equal(run('Gates.pushed.length'),1);
});
