'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c=vm.createContext({});vm.runInContext(fs.readFileSync(require.resolve('../../js/hours.js'),'utf8').replace("'use strict';",'')+';globalThis.H=Hours',c);const H=c.H;
test('each list is a whole day',()=>{for(const L of [H.WALK.centre,H.WALK.rest,H.STREET,H.HIGHWAY]){assert.equal(L.length,24);assert(Math.abs(L.reduce((a,b)=>a+b)-100)<.1);}});
test('busiest around five, nearly empty at three in the morning, never negative or over 1',()=>{
  for(let i=0;i<=480;i++)for(const v of [H.walk(i/480,'cc'),H.walk(i/480,'ne'),H.drive(i/480),H.drive(i/480,true)])assert(v>0&&v<=1);
  assert(H.walk(17.5/24,'cc')>.99);assert(H.walk(3.5/24,'cc')<.04);assert(H.walk(12.5/24,'cc')>.9,'lunch');assert(H.drive(8.5/24)>.85,'morning rush');assert(H.drive(3/24)<.08);assert(H.drive(3/24,true)>H.drive(3/24),'expressways are never as quiet');
  assert(Math.abs(H.walk(0,'cc')-H.walk(1,'cc'))<1e-9,'midnight joins up');
});
