'use strict';
// Every kind of vehicle is solid to every other kind: the shapes, who gives way, and what a trolley does about something on its track.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=f=>fs.readFileSync(require.resolve('../../'+f),'utf8'),s=read('js/bumpers.js');
function setup(){
  const c=vm.createContext({console,Math,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>(a+b)/2,V3:(x,y,z)=>({x,y,z}),dim:()=>({L:12,fl:.8})});
  vm.runInContext(`let solid=()=>false,lag=0;const U={time:{value:0}},EYE={p:{x:0,z:0}},Snd={play(){}},FX8={emit(){}},Motor={crash(){}},Under=()=>null,Net={},TA=Math.PI*2,Live={on:true},
    solidAt=(x,z)=>solid(x,z),collide=()=>false,drawTrafficCar=()=>{},Wreck={near:()=>[]},Cars={a:[]},Hail={a:[]},Phys={a:[],wake(){}},Heat={cops:[]},Posse={cars:[]},Force={cars:()=>[...Heat.cops,...Posse.cars],quietly:f=>f()},Tank={e:null},
    Contact={runners:new Set(),profile:()=>({w:.95,L:2.3}),peers:null},RightOfWay={brake:g=>Math.sqrt(8*Math.max(0,g))},Around={visit:(x,z,r,f)=>Cars.a.some(q=>f(q))},Game={mode:'street',P:{x:900,y:0,z:0},shake(){}},
    RailPlan={at:(r,s)=>[0,0,s]},Trains={now:[],clock:0,lag:()=>lag,delay:(p,d)=>lag=Math.max(0,lag+d)};
    const at=(x,z,a=0)=>({position:{x,y:0,z,set(){}},rotation:{x:0,y:a,z:0},parent:1}),cop=(x,z,o)=>({x,y:0,z,a:0,v:0,m:at(x,z),...o}),car=(x,z,o)=>({r:{},x,y:0,z,a:0,v:0,f:1,k:'sedan',...o}),
    tram=(s,v=8)=>({k:0,q:{id:'T1',mode:'T',half:7,runs:[{L:900}],spec:{L:14,W:2.6,floor:0}},o:{r:0,s,v},cars:[{x:0,y:0,z:s,yaw:Math.PI}]});`
    +s.slice(s.indexOf('const Bump'),s.indexOf('\n{\n')),c);
  return q=>vm.runInContext(q,c);
}
test('both pages load it after the last kind of police vehicle',()=>{
  for(const f of ['index.html','classic.html']){const h=read(f);assert(h.indexOf('js/bumpers.js')>h.indexOf('js/manhunt.js'),f);}
});
test('every kind is in the list others look at',()=>{
  const run=setup();run('Tank.e=cop(0,0);Contact.runners.add({m:at(5,0),vehicle:"wiss"});Trains.now=[tram(0)];Game.veh={type:"car",L:2.2,h:0,v:0};Contact.peers=f=>f({v:1},9,0,0,0,"swat",0,0,1.25,3);Bump.scan()');
  assert.deepEqual([...run('Bump.L.map(o=>o.kind).sort()')],['mine','peer','rail','runner','tank']);
  run('Hail.a=[{T:{line:{},v:3,car:{root:at(0,0)},cars:[{root:at(0,0)}]}}]');assert.equal(run('Bump.buses().length'),1);
});
test('two boxes: nothing when apart, the shortest way out when not',()=>{
  const run=setup();run('const A=Bump.box("cop",{},0,0,0,0,1,2.4),B=(x,z,a=0,y=0)=>Bump.box("bus",{},x,y,z,a,1.4,6)');
  assert.equal(run('Bump.deep(A,B(2.5,0))'),null);assert.equal(run('Bump.deep(A,B(1,0,0,5))'),null,'on a bridge above');
  assert(Math.abs(run('Bump.deep(A,B(2,0)).d')-.4)<1e-6);assert(run('Bump.deep(A,B(2,0)).x')<0);assert(Math.abs(run('Bump.deep(A,B(0,3,Math.PI/2)).d')-.8)<1e-6,'across the road');
});
test('a police car ends up outside a bus, a tank, a mission car, a trolley and its colleague',()=>{
  for(const [put,why] of [['Bump.B=[Bump.box("bus",{},0,0,5,0,1.36,6)]','bus'],['Tank.e=cop(0,4);Bump.scan()','tank'],['Contact.runners.add({m:at(0,3),vehicle:"wiss"});Bump.scan()','mission car'],['Trains.now=[tram(6)];Bump.scan()','trolley'],['Heat.cops.push(cop(0,3,{men:1}))','police'],['Heat.cops.push(cop(.4,4,{men:1,swat:1}))','SWAT truck']]){
    const run=setup();run('const c=cop(0,0,{v:6});Heat.cops=[c];'+put+';for(let i=0;i<40;i++)Bump.settle(c,1/30)');
    assert.equal(run('[...Bump.B,...Bump.L,...Force.cars().filter(o=>o!==c).map(o=>Bump.cop(o))].filter(o=>Bump.deep(Bump.cop(c),o)?.d>.05).length'),0,why);
  }
});
test('a pushed car does not end up in a wall or in the next car',()=>{
  const run=setup();run('const o=car(0,0),A=Bump.box("rail",{},0,0,-9,0,1.3,7,3)');run('for(let i=0;i<20;i++)Bump.aside(o,A)');assert.equal(run('Bump.deep(Bump.box("car",o,o.x,0,o.z,0,.95,2.3),A)'),null);
  run('Cars.a=[car(0,0),car(0,4.7)];const n=Cars.a[1];const p=Cars.a[0];A.z=-8.8;for(let i=0;i<20;i++)Bump.aside(p,A)');assert(run('n.z-p.z')>4.45,'still behind it');
  run('Cars.a=[];solid=()=>true;const q=car(0,0)');assert.equal(run('Bump.aside(q,A)'),false);assert.equal(run('q.z'),0);
});
test('wrecks are loose: shoved, not driven through',()=>{
  const run=setup();run('const b={x:0,y:0,z:7,ry:0,wreck:"sedan",width:.95,length:2.2,m:{...at(0,7),scale:{y:1}}};Phys.a=[b];const T={line:{},v:5,car:{root:at(0,0)}};T.cars=[T.car];Hail.a=[{T}];Bump.tick(1/30)');
  run('for(let i=0;i<60;i++)Bump.tick(1/30)');assert(run('b.z')>8);assert.equal(run('Bump.deep(Bump.buses()[0],Bump.wreck(b))'),null);
});
test('a trolley stops for a car on its track, waits, then pushes; it makes up the time',()=>{
  const run=setup();run('const T=tram(0),c=car(0,30,{a:Math.PI/2});Cars.a=[c];Trains.now=[T];let u=0;const step=(n)=>{for(let i=0;i<n;i++){Trains.clock+=1/30;T.o.s=8*(Trains.clock-lag);T.cars[0].z=T.o.s;Bump.scan();Bump.trams(1/30)}};step(150)');
  assert(run('T.o.s+7')<29,'stops short of it');assert(run('lag')>1);const z=run('T.o.s');run('step(60)');assert(Math.abs(run('T.o.s')-z)<.4,'and stays there');
  run('step(300)');assert(run('Bump.pace.get("T1:0").push>0||T.o.s>'+(z+1)),'after eight seconds it pushes');
  run('Cars.a=[];step(200);u=lag;step(200)');assert(run('lag')<run('u'),'catching up');
  run('Net.id=1;Cars.a=[c];c.z=T.o.s+20;u=lag;step(90)');assert.equal(run('lag'),run('u'),'in a room it keeps to the clock');
});
test('it waits for a bus or a tank as long as it takes',()=>{
  const run=setup();run('const T=tram(0);Tank.e=cop(0,30);Trains.now=[T];for(let i=0;i<1800;i++){Trains.clock+=1/30;T.o.s=8*(Trains.clock-lag);T.cars[0].z=T.o.s;Bump.scan();Bump.trams(1/30)}');assert(run('T.o.s+7')<28);
});
test('drivers do not pull out in front of a trolley, and follow one',()=>{
  const run=setup();run('Trains.now=[tram(0)];Bump.scan()');assert.equal(run('Bump.brake(car(-7,12,{a:Math.PI/2}),9,Math.PI/2)<5'),true,'it is coming');assert.equal(run('Bump.brake(car(-7,-12),9,Math.PI/2)'),9,'it has gone by');
  assert(run('Bump.brake(car(0,-12),12,0)')<=8.01,'behind it, no faster than it');assert.equal(run('Bump.brake(car(3.4,20,{a:Math.PI}),9,Math.PI)'),9,'the other lane goes on');
});
test('a mission car moves over for what stands in its lane',()=>{
  const run=setup();run('const R={x:0,y:0,z:0,a:0,off:0,v:8,vehicle:"wiss",m:at(0,0)};Contact.runners.add(R);Bump.B=[Bump.box("bus",{},0,0,16,0,1.36,6)];let v=9;for(let i=0;i<40;i++){v=Bump.steer(R,1/30,9);R.x=-R.off}');assert(Math.abs(run('R.off'))>2);
  run('solid=()=>true;R.x=R.off=R.lane=0;for(let i=0;i<9;i++)v=Bump.steer(R,1/30,9)');assert(run('v')<8,'no room: it brakes');
});
