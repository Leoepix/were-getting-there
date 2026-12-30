'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=n=>fs.readFileSync(require.resolve('../../js/'+n+'.js'),'utf8');
function setup(){
  const s=src('bus-force'),c=vm.createContext({Math,Infinity,console,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),
    rnd:(a,b)=>a+Math.random()*(b-a),dim:()=>({L:12.5,fl:.7}),U:{time:{value:0}},V3:(x,y,z)=>({x,y,z})});
  vm.runInContext(`let red=false;const StreetLights={room:()=>Infinity,state:()=>red?2:0},RightOfWay={brake:g=>Math.sqrt(8*g)},hits=[];
    const Around={crossing:[],visit(){}},Impact={hit(){}},Folk={fall(p,d,f,dead,cut,remote){hits.push([p.n,dead,remote])}};`+s.slice(s.indexOf('const BusForce'),s.indexOf('\n};')+3)+`
    BusForce.sound=()=>{};
    // Heading 0 is +z. A mesh faces -z, so its rotation is the heading plus half a turn.
    const bus=(x,z,a)=>({line:{},v:0,dir:1,car:{root:{position:{x,y:.7,z},rotation:{y:a-Math.PI}}}});
    const car=(x,z,a,o)=>({r:{},x,y:0,z,a,v:0,L6:0,...o});`,c);
  return q=>vm.runInContext(q,c);
}
test('the laser ticker runs to 30 seconds, and neither a metre forward nor another car sets it back',()=>{
  const run=setup();
  run('const T=bus(0,0,0),A=car(0,10,0),B=car(0,11,0);T.by={car:A};let shot=null,t=0;BusForce.fire=(T,c)=>{shot=shot||{t,c}};const wait=n=>{for(const e=t+n;t<e&&!shot;t+=.1)BusForce.patience(T,.1)}');
  run('wait(14);T.car.root.position.z+=2;A.z+=2;wait(8);T.by.car=B;wait(20)');
  assert(run('shot.t')>=29&&run('shot.t')<=32,'fired at '+run('shot.t'));assert.equal(run('shot.c===B'),true,'at whoever is in the way by then');
  run('shot=null;t=0;wait(29)');assert.equal(run('shot'),null,'then it starts again');run('wait(3)');assert(run('shot'));
  run('red=true;shot=null;t=0;const Q=bus(0,0,0);Q.by={car:car(0,10,0,{atRed:true})};for(;t<400;t+=.1)BusForce.patience(Q,.1)');
  assert.equal(run('shot'),null,'a queue at its own red light is left alone');
  run('red=false;const C=bus(0,0,0);C.by={car:car(0,10,0)};for(t=0;t<400;t+=.5){C.car.root.position.z+=1;C.by.car.z+=1;BusForce.patience(C,.5)}');
  assert.equal(run('shot'),null,'rolling along is not stuck');
});
test('drivers stop short of the room a turning bus needs, but not the ones ahead of it',()=>{
  const run=setup();
  // It comes from the south and turns right at the origin, across a car waiting on the side street.
  run(`const T=bus(0,-12,0);T.sweeps=[];for(let z=-12;z<0;z+=2)T.sweeps.push({x:0,y:0,z,a:0});for(let x=0;x<14;x+=2)T.sweeps.push({x,y:0,z:0,a:Math.PI/2});BusForce.turning=[T];`);
  assert(run('BusForce.give(car(8,8,Math.PI,{v:4}),6,Math.PI)')<6,'brakes on its way in');
  assert.equal(run('BusForce.give(car(8,30,Math.PI,{v:4}),6,Math.PI)'),6,'far off');
  run('const c=car(8,3,Math.PI,{atRed:true});BusForce.give(c,0,Math.PI)');assert(run('c.back')>0,'already in the way: backs up');
  assert.equal(run('BusForce.give(car(0,-3,0,{v:4}),6,0)'),6,'same queue as the bus');
});
test('a car in the way of a stuck bus rolls out whichever way is shorter and open',()=>{
  const run=setup();
  run(`let shut=0;globalThis.trafficBodyBlocked=(c,x,z)=>shut&&Math.sign(x-c.x)===shut?{car:1}:null;
    const T=bus(0,0,0);Object.assign(T,{s:0,line:{len:99,off:()=>0,pos:s=>({x:0,z:s}),tan:()=>({x:0,z:1}),y:()=>0}});
    const go=(c)=>{T.by={car:c};T.wait=T.ask=0;for(let t=0;t<2;t+=.1)BusForce.makeWay(T,.1);return c.push>0?1:c.back>0?-1:0};
    const across=(x,o)=>car(x,9,Math.PI/2,{box:{},...o});`);
  assert.equal(run('go(across(1.5))'),1,'mostly past: goes on');
  assert.equal(run('go(across(-1.5))'),-1,'only its nose is in: backs up');
  assert.equal(run('shut=1;go(across(1.5))'),-1,'something ahead of it: backs up');
  assert.equal(run('shut=0;go(across(1.5,{atRed:true}))'),-1,'never forward over a red light');
  run('const Q=car(0,10,0);go(Q)');assert.equal(run('!!(Q.push||Q.back)'),false);assert(run('Q.urge>0'),'the queue ahead moves up');
  assert.equal(run('T.wait=0;T.by.car=across(1.5);BusForce.makeWay(T,.1);T.by.car.push||0'),0,'not the moment it stops');
});
test('a moving bus hits whoever is in front of it on the road, and nobody beside it or when it stands',()=>{
  const run=setup();
  run(`Around.crossing=[{n:'front',r:1,x:0,y:0,z:6},{n:'side',r:1,x:2.4,y:0,z:0},{n:'peer',r:1,x:0,y:0,z:5,remote:1}];const T=bus(0,0,0);BusForce.run(T,0)`);
  assert.equal(run('hits.length'),0);
  run('BusForce.run(T,8)');assert.equal(run('JSON.stringify(hits)'),'[["front",1,true]]');
});
test('a scream is only written over people close by',()=>{
  const run=setup();
  assert.equal(run('BusForce.heard(5)'),1);assert(run('BusForce.heard(22)')<1);
  for(const d of [26,60,1000])assert.equal(run('BusForce.heard('+d+')'),0);
});
