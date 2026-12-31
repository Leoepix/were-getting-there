'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
  const s=fs.readFileSync(require.resolve('../../js/fed-up.js'),'utf8'),c=vm.createContext({console,Math,lerp:(a,b,t)=>a+(b-a)*t});
  vm.runInContext(`const Game={mode:'street',P:{x:0,y:0,z:5},veh:null},Sand={dead:0},Under=()=>null,U={time:{value:1}},UI={toast(){said++}},BusForce={sound(){honks++}},Around={crossing:[]};
    let said=0,honks=0,hit=null,Net={id:0};const car=o=>({x:0,y:0,z:0,a:0,v:0,f:1,L6:0,...o});`+s.slice(s.indexOf('const FedUp')),c);
  vm.runInContext('FedUp.hit=(b,h,v)=>{hit={h,v}};const go=(c,n)=>{let t=0;for(;t<n&&!hit;t+=.1){const w=FedUp.car(c,0,.1);if(w)c.z+=c.v*.1}return t}',c);
  return q=>vm.runInContext(q,c);
}
test('a driver honks, warns, and after 30 seconds drives into whoever stands in front',()=>{
  const run=setup();run('const c=car({});go(c,21)');assert.equal(run('said'),0);run('go(c,8)');assert.equal(run('said'),1);assert(run('honks')>1);assert.equal(run('hit'),null);
  run('go(c,4)');assert.equal(run('hit&&hit.h.me'),1);assert(run('hit.v')>3,'moving when it hits');
});
test('stepping aside in time calms the driver down',()=>{
  const run=setup();run('const c=car({});go(c,28);Game.P.x=4;go(c,60);Game.P.x=0;go(c,25)');assert.equal(run('hit'),null);
});
test('leaving the road as the car starts means it misses',()=>{
  const run=setup();run('const c=car({});while(!(c.rage>0))FedUp.car(c,0,.1);Game.P.x=4;go(c,5)');assert.equal(run('hit'),null);assert.equal(run('c.rage'),0);
});
test('people on the road and the player’s own car count too, a red light does not, and in a room it is the same',()=>{
  let run=setup();run('Game.P.z=90;Around.crossing=[{r:1,x:0,y:0,z:5}];go(car({}),35)');assert(run('!!hit.h.p'));
  run=setup();run('Game.veh={h:Math.PI/2,L:2.1};go(car({}),35)');assert(run('!!hit.h.v'));
  run=setup();run('go(car({atRed:true}),60)');assert.equal(run('hit'),null);
  run=setup();run('Net.id=2;go(car({}),35)');assert(run('!!hit.h.me'));
});
