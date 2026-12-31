// node --test raw/rig/room-world.test.cjs   what the server lets through of shared street events
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
function setup(){
  let now=1e6;const street=require('../../server/room.js')((w,m)=>w.push(m),(R,m,f)=>{for(const q of R.values())if(!f||f(q))q.w.push(m);},{now:()=>now});
  const room=new Map(),add=(id,x)=>{const q={id,name:'P'+id,room,w:[],p:[x,0,0,0,0]};room.set(id,q);street.join(q,{world:1});return q;};
  const pose=(q,x,units=[])=>{q.p=[x,0,0,0,0];street.pose(q,{open:true,ambient:true,look:0,units});};
  const say=(q,k,a,id)=>street.event(q,{t:'world',k,a,id}),got=(q,k)=>q.w.filter(m=>m.t==='world'&&m.k===k),tick=(ms=100)=>{now+=ms;};
  return {room,street,add,pose,say,got,tick,frame:()=>street.frame(room)};
}
function group(){const s=setup(),a=s.add(1,0),b=s.add(2,20),c=s.add(3,600);s.pose(a,0);s.pose(b,20);s.pose(c,600);s.frame();return {...s,a,b,c};}
test('shots, storms and gatherings reach those near, and only well-formed ones',()=>{
  const {a,b,c,say,got}=group();say(a,'fx',[[0,1,1,1,0,0,1,20]]);assert.equal(got(b,'fx').length,1);assert.equal(got(c,'fx').length,0);assert.equal(got(a,'fx').length,0);
  for(const bad of [[],[[0,1,1,1,0,0,1]],[[9,1,1,1,0,0,1,20]],[[0,900,1,1,0,0,1,20]],[[0,1,1,1,0,0,1,null]],'x',null,Array(13).fill([0,1,1,1,0,0,1,20])])say(a,'fx',bad);assert.equal(got(b,'fx').length,1);
  say(a,'storm',[0,5,5,1,-6]);say(a,'storm',[7,5,5,1,-6]);say(b,'party',[1,30,4,100,0,0]);say(a,'takeover',[30,4,5,100,3,0,1,2]);
  assert.equal(got(b,'storm').length,1);assert.equal(got(a,'party').length,1);assert.equal(got(b,'takeover').length,1);assert.equal(got(c,'takeover').length,1);
});
test('only whoever runs the street robs and pays, only those who follow report to them',()=>{
  const {a,b,c,say,got}=group();assert.equal(a.leader,1);assert.equal(b.leader,1);assert.equal(c.leader,3);
  say(a,'rob',[3,9],2);say(b,'rob',[3,9],1);say(a,'rob',[3,9],3);assert.equal(got(b,'rob').length,1);assert.equal(got(a,'rob').length,0);assert.equal(got(c,'rob').length,0);
  say(b,'raise',[1],1);say(a,'raise',[1],2);assert.equal(got(a,'raise').length,1);assert.equal(got(b,'raise').length,0);
  say(a,'pay',[15],2);say(a,'pay',[4000],2);assert.deepEqual(got(b,'pay').map(m=>m.a),[[15]]);
  say(b,'constructor',[],1);say(b,'harm',[50,1,0,0],1);say(b,'harm',[1e9,1,0,0],1);assert.equal(got(a,'harm').length,1);assert.equal(got(a,'harm')[0].id,2);
});
test('nobody can flood the others',()=>{const {a,b,say,got,tick}=group();for(let i=0;i<200;i++)say(a,'harm',[1,1,0,0],2);assert.ok(got(b,'harm').length<=24);tick(1000);say(a,'harm',[1,1,0,0],2);assert.ok(got(b,'harm').length<=25);});
test('helicopters, tanks and buses travel with the police, forty at most',()=>{
  const {a,b,pose,frame}=group(),units=n=>Array.from({length:n},(_,i)=>[i+1,i%6,i,0,0,0,0,5]);b.w.length=0;pose(a,0,units(40));frame();assert.equal(b.w.find(m=>m.t==='s').units[0][1].length,40);
  b.w.length=0;pose(a,0,units(41));frame();assert.equal(b.w.find(m=>m.t==='s').units,undefined);assert.ok(JSON.stringify(units(40).map(r=>r.map(v=>-6789.12))).length<3400);
});
test('everybody hears the same clock, and a group holds a little beyond where it forms',()=>{
  const {a,b,pose,frame,tick}=group();assert.equal(a.w.at(-1).now,b.w.at(-1).now);tick();pose(b,92);frame();assert.equal(b.leader,1);tick();pose(b,104);frame();assert.equal(b.leader,2);tick();pose(b,92);frame();assert.equal(b.leader,2);
});
test('buildings of the 1:1 city add up like the rest of the damage',()=>{const {a,b,street}=group();street.event(a,{t:'district',a:[['home',500,500,300]]});street.event(b,{t:'district',a:[['home',500,500,200],['house',1,1,5]]});assert.deepEqual(b.w.filter(m=>m.t==='district').at(-1).a,[['home',500,500,500]]);});
