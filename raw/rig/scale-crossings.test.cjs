const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {scan}=require('./scale-crossings.cjs');
function exercise(y,under=false) {
  const line={id:'T',pos:()=>({x:0,z:0}),tan:()=>({x:1,z:0}),y:()=>0};
  const road={i:7,n:'Test Rd',w:1,kd:()=>0};
  return vm.runInNewContext('('+scan+')()',{
    STOPS:[{line,i:0,name:'A',s:0,under}],PLAT:{h:1,w:2},platEnds:()=>[12,9],
    ROADS:[road],Knit:{near:(skip,x,z,w,fn)=>fn(road,Math.abs(x),0)},surfY:()=>y,
  });
}
test('platform clearance detects road through slab, underpass and roof',()=>{
  assert.equal(exercise(.8).counts.surface,1);
  assert.equal(exercise(-2).counts.vehicle,1);
  assert.equal(exercise(4).counts.headroom,1);
  assert.equal(exercise(4,true).issues.length,0);
  assert.equal(exercise(-4).issues.length,0);
});
