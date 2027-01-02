'use strict';
// How many bikes a street has: its own count, or the usual number for such a street as far as the counts nearby agree.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=f=>fs.readFileSync(require.resolve('../../js/'+f),'utf8');
function setup(at=null){
  const c=vm.createContext({console,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v))});vm.runInContext(src('bike-data.js')+src('bike-flow.js'),c);
  const run=q=>vm.runInContext(q,c);if(at)run('BIKES.at='+JSON.stringify(at));return run;
}
const flat='(a,b)=>[a,b]';
test('the counts are whole: places in the region, no negative numbers, a full day of hours',()=>{
  const run=setup();assert(run('BIKES.at.length')>1000);assert(run('BIKES.at.every(([a,b,v,k])=>a>39&&a<41&&b>-76.5&&b<-74&&v>=0&&k>=0&&k<=5)'));
  assert.equal(run('BIKES.hours.length'),24);assert(Math.abs(run('BIKES.hours.reduce((a,b)=>a+b)')-100)<1);assert.equal(run('BIKES.middle.length'),6);
});
test('a street with its own count gets it, also on a map at another scale',()=>{
  const run=setup([[0,0,500,2]]);run(`BikeFlow.init(${flat})`);assert.equal(run('BikeFlow.at(20,0,2)'),500);assert.notEqual(run('BikeFlow.at(20,0,0)'),500,'a count on a lane is not one for a street without');
  run('BikeFlow.init((a,b)=>[a*.3,b*.3],.3)');assert.equal(run('BikeFlow.at(20*.3,0,2)'),500);assert.notEqual(run('BikeFlow.at(200*.3,0,2)'),500);
});
test('busy counts nearby mean more bikes, quiet ones fewer, and far from any count there are few',()=>{
  const run=setup();const near=v=>{run(`BIKES.at=[[300,0,${v},2],[0,300,${v},2]];BikeFlow.init(${flat})`);return run('BikeFlow.at(0,0,2)')};
  assert(near(900)>run('BIKES.middle[2]'));assert(near(5)<run('BIKES.middle[2]'));assert(run('BikeFlow.at(9000,9000,2)')<run('BIKES.middle[2]'));
});
test('most at five in the afternoon, hardly any at three at night',()=>{
  const run=setup();assert(run('BikeFlow.hour(17.5/24)')>.09);assert(run('BikeFlow.hour(3.5/24)')<.005);
  // 1600 a day, a tenth of them in this hour, at 16 km/h: ten on every kilometer.
  run('BikeFlow.scale=1;BikeFlow.hour=()=>.1');assert(Math.abs(run('BikeFlow.on(1600,1000,.5)')-10)<1e-9);run('BikeFlow.scale=.3');assert(Math.abs(run('BikeFlow.on(1600,300,.5)')-10)<1e-9);
});
