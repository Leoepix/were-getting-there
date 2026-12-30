'use strict';
// Junctions, signals, crossings, the timetable and the walking beat, on a small made-up crossroads.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=f=>fs.readFileSync(__dirname+'/../../js/'+f+'.js','utf8');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function crossroads(light=true){
  const V3=(x=0,y=0,z=0)=>({x,y,z});
  // road 0 runs along z, road 1 along x; they cross at the origin
  const road=(i,c,w,along)=>({i,c,w,len:200,pos:(s,o=0)=>along?V3(s-100,0,o):V3(o,0,s-100),ang:()=>along?Math.PI/2:0,hs:()=>0,kd:()=>0});
  const R=[road(0,2,4,false),road(1,4,4,true)];
  const near=(skip,x,z,r,f)=>{for(const q of R){if(q.i===skip)continue;const d=Math.abs(q.i?z:x);if(d<=r)f(q,d,(q.i?x:z)+100,q.ang());}};
  const c=vm.createContext({clamp,Math,V3,Map,Set,Coachwork:{shapes:new Map()},dim:()=>({L:12,fl:.5,doors:[-5,1]}),Net:{},
    Game:{mode:'street',P:V3(900,0,900)},Hail:{a:[]},Cars:{a:[]},Peds:{a:[]},SIGNALS:light?[[2,2],[-2,-2]]:[],U:{time:{value:0}},
    terr:()=>0,UI:{toast(){}},Knit:{near},District:{neighbors(){}},roadAt:()=>null,oneWay:()=>0,onRoadway:()=>false,ROADS:R});
  vm.runInContext(src('street-service')+src('right-of-way')+';globalThis.J=StreetLights.at(0,0,9);',c);
  const run=s=>vm.runInContext(s,c);
  // d>0 drives towards +z on road 0 or +x on road 1
  const car=(i,r,s,v=8)=>{const q=R[r],p=q.pos(s);const o={i,r:q,s,d:1,x:p.x,y:0,z:p.z,a:q.ang(),v,f:1,L6:0};c.Cars.a.push(o);return o;};
  const step=(o,dt=1/30)=>{run('Around.build()');c.go=o;const go=run('RightOfWay.speed(go,8,go.a,'+dt+')');o.v=go<o.v?Math.max(go,o.v-13*dt):Math.min(go,o.v+4*dt);o.s+=o.v*dt;const p=o.r.pos(o.s);o.x=p.x;o.z=p.z;};
  return {run,car,step,c};
}
test('one light per junction: the two streets are never green together, and both get a turn',()=>{
  const {run}=crossroads();
  assert.equal(run('StreetLights.at(0,0,9).spread>0'),true);
  let a=0,b=0,both=0,dark=0;
  for(let t=0;t<30;t+=.1){const x=run(`StreetLights.state(0,${t},J)`),y=run(`StreetLights.state(Math.PI/2,${t},J)`);if(!x)a++;if(!y)b++;if(x<2&&y<2)both++;if(x===2&&y===2)dark++;}
  assert(a>100&&b>100);assert.equal(both,0);assert(dark>0,'a moment of red for all between phases');
});
test('a car stops before the line on red, and goes on through when it is caught in the box',()=>{
  const k=crossroads();
  k.c.U.time.value=16;                       // red along z
  const w=k.car(1,0,60);
  for(let i=0;i<240;i++)k.step(w);
  assert(w.v<.05,'stopped');assert(w.line>=-.1&&w.line<1,'at the line: '+w.line);
  const box=k.car(2,0,99,3);
  for(let i=0;i<90;i++)k.step(box);
  assert(box.s>112,'left the crossing on red: '+box.s);
});
test('a car does not drive into a junction it cannot leave',()=>{
  const k=crossroads();
  k.c.U.time.value=1;                        // green along z
  const jam=k.car(1,0,111,0),w=k.car(2,0,70);
  for(let i=0;i<150;i++){k.step(w);jam.v=0;}
  assert(w.s<93,'waited behind the line: '+w.s);assert(w.v<.05);
});
test('without a light the lesser street gives way',()=>{
  const k=crossroads(false);
  const main=k.car(1,0,76),side=k.car(2,1,84);
  let met=false;
  for(let i=0;i<330;i++){k.c.U.time.value+=1/30;k.step(main);k.step(side);if(main.s>112&&side.s<93)met=true;}
  assert(met,'the main street went first');assert(side.s>112,'and then the other');
});
test('people cross when the traffic they cross has a red light, with time to reach the far side',()=>{
  const {run,car}=crossroads();
  const may=t=>{run('U.time.value='+t+';Around.build()');return run('RightOfWay.walk(0,6,0,0,4,0)');};
  assert.equal(may(1),false,'green for cars');assert.equal(may(13),false,'amber');
  assert.equal(may(17),true,'red, plenty of time');assert.equal(may(28),false,'red, but nearly over');
  car(1,0,104,8);
  assert.equal(may(17),false,'a car is still clearing the crossing');
});
test('buses keep the real gap at a quarter of the time, but dev mode keeps the old service',()=>{
  const s=src('play'),i=s.indexOf('const Schedule = {'),c=vm.createContext({clamp,Math,W:{day:12.5/24},TIMETABLE:{a:'c'.repeat(24),b:'0'.repeat(24)}});
  vm.runInContext(s.slice(i,s.indexOf('\n};',i)+3),c);const run=q=>vm.runInContext(q,c);
  assert.equal(run("Schedule.gap({id:'a'})"),150);   // 12 an hour both ways: every 10 minutes
  assert.equal(run("Schedule.gap({id:'b'})"),360);   // no service this hour: six minutes at most
  run("globalThis.st={line:{id:'a'},s:50,i:3}");
  const first=run('Schedule.due(st,1)');run('Schedule.clock+=20');
  assert(Math.abs(((first-run('Schedule.due(st,1)'))+150)%150-20)<1e-6);
  assert.equal(run('Schedule.on()'),true);run('globalThis.Dev={on:1}');assert.equal(run('Schedule.on()'),false);
});
test('the walking beat does not depend on the length of the stride',()=>{
  const shader=src('kit').match(/t=uT\*[^,]+/)[0];
  assert.doesNotMatch(shader,/aPh\.y/);
});
test('the density setting: High is the default and the measure, and unknown or old saves get it',()=>{
  const s=src('life'),i=s.indexOf('const DENSITY = '),j=s.indexOf('  inBox(',i);
  const c=vm.createContext({Game:{},Gfx:{lv:'high'}});vm.runInContext(s.slice(i,j)+'};',c);
  const at=(d,lv='high')=>{c.Game.save={density:d};c.Gfx.lv=lv;return vm.runInContext('Traffic.scale()',c);};
  assert.match(src('more8'),/density: 'high'/);
  assert.deepEqual(['vlow','low','med','high','vhigh','mega'].map(d=>at(d)),[.25,.5,.75,1,1.5,1.5]);
  assert.equal(at(undefined),1);assert.equal(at('high','low'),.6);
});
test('Mega adds the most people, in proportion, where it is quiet',()=>{
  const s=src('life'),i=s.indexOf('const DENSITY = '),j=s.indexOf('  inBox(',i),c=vm.createContext({Game:{},Gfx:{lv:'high'},Math});
  vm.runInContext(s.slice(i,j)+'};',c);const mega=n=>vm.runInContext('Traffic.mega('+n+')',c);
  assert.equal(Math.round(mega(10)),25);assert(Math.abs(mega(300)-550)<2);assert.equal(mega(0),0);
  for(let n=2;n<400;n++)assert(mega(n)>n*1.5&&mega(n)/n<mega(n-1)/(n-1),'more than Very high, and less so the busier it is');
});
test('a car takes a corner on one smooth curve that ends in its new lane',()=>{
  const road=(i,len,at,ang)=>({i,len,w:5,c:4,pos:(s,o=0)=>{const p=at(s);return{x:p[0]+Math.cos(ang)*o,z:p[1]-Math.sin(ang)*o};},ang:()=>ang});
  const c=vm.createContext({clamp,lerp:(a,b,t)=>a+(b-a)*t,Math,TAU:Math.PI*2,angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),laneOf:()=>-1.6,oneWay:()=>0,shutEnd:()=>0,carPace:()=>8,RightOfWay:{plan:c=>c.plan,turned(c){const p=c.plan;c.r=p.r;c.s=p.s;c.d=p.d;c.plan=null;return true;}}});
  vm.runInContext(src('corner')+';globalThis.Corner=Corner',c);const K=c.Corner;
  for(const d of [1,-1]){
    const A=road(1,60,s=>[0,s-60],0),B=road(2,120,s=>[s-60,0],Math.PI/2);
    const car={r:A,s:30,d:1,i:0,v:6,a:0,x:A.pos(30,-1.6).x,z:-30,plan:{go:1,from:A,way:1,r:B,s:60,d}};
    let turnMax=0,slide=0,bent=0;
    for(let i=0;i<400&&!(car.r===B&&!car.bend&&bent);i++){
      K.tick(car);car.v=Math.min(6,K.speed(car,6));const o={x:car.x,z:car.z,a:car.a};
      if(car.bend){bent=1;const p=K.move(car,1/30);car.x=p.x;car.z=p.z;car.a=p.a;}else{car.s+=car.d*car.v/30;const p=K.follow(car.r,car.s,car.d*-1.6,car.d);K.ease(car,p,1/30);}
      turnMax=Math.max(turnMax,Math.abs(c.angDiff(o.a,car.a)));slide=Math.max(slide,Math.abs(c.angDiff(Math.atan2(car.x-o.x,car.z-o.z),car.a)));
      assert(Math.hypot(car.x-o.x,car.z-o.z)<.25,'no jump');
    }
    assert(bent&&car.r===B,'it turned');assert(turnMax<1.6/30*1.6,'turned gently: '+turnMax*30);assert(slide<.15,'nose first: '+slide);
    const w=K.lane(B,car.s,d,0);assert(Math.hypot(w.x-car.x,w.z-car.z)<.3,'in its lane');assert(Math.abs(c.angDiff(w.a,car.a))<.1);
  }
});
test('a car in reverse moves back even when its body trails its place on the road',()=>{
  const c=vm.createContext({clamp,Math});vm.runInContext(src('corner')+';globalThis.Corner=Corner',c);
  for(const lag of [0,.5,-.5]){const q={x:0,z:0,a:0,v:-2};c.Corner.ease(q,{x:0,z:lag,a:0},1/30);assert(q.z<-.05,'lag '+lag+': '+q.z);}
});
test('every person a room uses has a number the server accepts',()=>{
  const limit=+src('../server/room').match(/cars \? 40 : (\d+)/)[1],v=+src('life').match(/const Peds = \{ v: (\d+)/)[1];
  const slot=vm.runInNewContext('({'+src('room-crowd').match(/slot\(p\) \{[^}]*\}/)[0]+'}).slot',{Peds:{k:+src('life').match(/v: \d+, k: (\d+)/)[1]}});
  const all=new Set();for(let a=0;a<v;a++)for(let k=0;k<12;k++)all.add(slot({v:a,k}));
  assert.equal(all.size,v*12);assert(Math.max(...all)<limit);
});
test('a driver starts to slow on yellow and is standing before the line when it turns red',()=>{
  const k=crossroads();
  const s=k.car(1,0,70,8);
  s.line=99;
  k.c.U.time.value=10.9;                     // the last moment of green
  const v=[];
  for(let i=0;i<150;i++){k.c.U.time.value+=1/30;k.step(s);v.push(s.v);}
  assert.equal(k.run('StreetLights.state(0,11.5,J)'),1);
  assert(v[35]<7.8&&v[60]<v[35],'slowing while it is yellow');
  assert(v.at(-1)<.05&&s.line>=-.1,'standing at the line: '+s.line);
});
test('two crossings with no room between them share one light, and distant ones do not',()=>{
  const k=crossroads();
  k.run('SIGNALS.length=0;SIGNALS.push([0,0],[12,0],[90,0]);StreetLights.grid.clear();StreetLights.load()');
  assert.equal(k.run('StreetLights.at(0,0,6)===StreetLights.at(12,0,6)'),true);
  assert.equal(k.run('StreetLights.at(0,0,6)===StreetLights.at(90,0,6)'),false);
  assert(k.run('StreetLights.heads(StreetLights.at(0,0,6)).length')<=4);
});
