'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const scale=require('../../js/scale.js');
test('one kilometre projects to 500 game units on both axes',()=>{
  assert.equal(scale.km,500);
  const lat=39.9524,lon=-75.1636;
  const [x,z]=scale.project(lat+1000/110990,lon+1000/(111320*Math.cos(lat*Math.PI/180)));
  assert.ok(Math.abs(x-500)<1e-6 && Math.abs(z+500)<1e-6);
  const [a,b]=scale.inverse(x,z);
  assert.ok(Math.abs(a-lat-1000/110990)<1e-9 && b>lon);
});
test('legacy street save, map pin, custom rail and placed props scale once',()=>{
  const s={pos:[300,-300,.25],wp:{x:3,z:6},stats:{dist:300},sb:{put:[['cone',6,9,1]]},
    plus:{r:[{p:[[30,60,1]]}]},cash:9,loc:['L',4]};
  scale.migrate(s);
  const copy=JSON.stringify(s);
  scale.migrate(s);
  assert.equal(JSON.stringify(s),copy);
  assert.deepEqual(s.pos,[500,-500,.25]);
  assert.deepEqual(s.wp,{x:5,z:10});
  assert.deepEqual(s.plus.r[0].p,[[50,100,1]]);
  assert.deepEqual(s.sb.put,[['cone',10,15,1]]);
  assert.deepEqual(s.loc,['L',4]);
  assert.equal(s.stats.dist,500);
  assert.equal(s.cash,9);
});
