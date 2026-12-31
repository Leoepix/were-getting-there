const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const read=n=>fs.readFileSync(require.resolve('../../js/'+n+'.js'),'utf8');
function load(difference=0,extras={}) {
  const ctx=vm.createContext({geoXZ:require('../../js/scale.js').project,CityScale:require('../../js/scale.js'),Live:{on:false},...extras,V3:()=>({}),location:{search:''},ROADS:[],Knit:{near(){}},
    TILE:128,tkey:(x,z)=>x*4096+z,fkey:(x,z)=>Math.floor(x/32)*8192+Math.floor(z/32),
    clamp:(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),terr:()=>0,oneWay:r=>r.dir==='FT'?1:0,
    JUNCTIONS:{keys:[],local:3,links:[[0,20,1,20],[0,40,2,0]]},
    DISTRICTS:{tiles:{},dress:{},remove:[],roads:[
      ['A','local','FT',[[0,0],[0,40]],2],
      ['B','small','',[[-20,20],[80,20]],2],
      ['C','walk','',[[0,40],[100,40]],1]]}});
  const gps=vm.runInContext(read('city').split('const RS =')[0]+'const _rv=V3();'+read('district')+read('street-gps')+';({roads:District.roads,addLinks:a=>JUNCTIONS.links.push(...a),...StreetGPS})',ctx);
  gps.roads[1].hs=()=>difference;
  return gps;
}
test('GPS turns at interior intersections and chooses the correct side of the street',()=>{
  const g=load(),a={x:0,z:3},b={x:65,z:20};
  const r=g.plan(a,b,true);
  assert.equal(r.length,82);assert.equal(r.turn.action,'Turn left onto');
  assert.equal(r.turn.d,17);assert.equal(r.walk,0);
  assert.equal(g.plan(b,a,false).length,82);
  assert.equal(g.plan(b,a,true)?.walk,17);
});
test('pedestrian shortcuts are unavailable to cars and separate decks stay separate',()=>{
  const g=load(),p={x:0,z:4},q={x:60,z:40};
  assert.equal(g.plan(p,q,false).length,96);
  assert.equal(g.plan(p,q,true),null);
  assert.equal(load(4).plan(p,{x:75,z:20},false),null);
});
test('HUD planning yields, cancels stale destinations and returns the same route as the synchronous rig',()=>{
  const timers=[];
  let time=0;
  const g=load(0,{performance:{now:()=>time+=3},setTimeout:f=>timers.push(f)});
  const start={x:0,z:3},first={x:65,z:20},second={x:43,z:20};
  // Force enough work to require multiple slices in the tiny test map.
  const cuts=Array.from({length:500},(_,i)=>[0,20,1,20]);
  g.addLinks(cuts);
  assert.equal(g.update(start,first,true),null);
  assert.ok(timers.length);
  g.update(start,second,true);
  while(timers.length)timers.shift()();
  assert.equal(g.update(start,second,true).length,g.plan(start,second,true).length);
  assert.equal(g.update(start,null,true),null);
});
test('baked junction indexes are valid and each new street has finite coordinates',()=>{
  const {data,j}=vm.runInNewContext(read('district-data')+read('district-junctions')+';({data:DISTRICTS,j:JUNCTIONS})');
  assert.equal(j.local,data.roads.length);
  for(const [i,a,k,b] of j.links)assert.ok(i>=0&&i<k&&k<j.local+j.keys.length&&Number.isFinite(a+b));
  assert.ok(j.links.length>10000);
});
