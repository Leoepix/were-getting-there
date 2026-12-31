'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=name=>fs.readFileSync(__dirname+'/../../js/'+name+'.js','utf8');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
function setup(extra={}){
  const c=vm.createContext({Live:{on:false},clamp,...extra});
  vm.runInContext(src('flow-data')+'\n'+src('flow'),c);
  return expr=>vm.runInContext(expr,c);
}
test('low density keeps baseline, observed walking and vehicle peaks increase independent budgets',()=>{
  const run=setup();
  assert.equal(run('Flow.density({x:-5100,z:4400}).walk'),0);
  assert.equal(run('Flow.density({x:-5100,z:4400}).drive'),0);
  assert(run('Flow.density({x:0,z:0}).walk')>.8);
  assert(run('FLOW_DATA.cars.some(([x,z])=>Flow.density({x:x*100,z:z*100}).drive>.8)'));
});
test('bus riders follow stop order, time of day, and transfer only once per stop',()=>{
  const run=setup({W:{day:8/24},rnd:(a,b)=>(a+b)/2,fillRiders:(t,n,k)=>{t.calls++;t.riders.length=n;t.kept=k;}});
  run(`FLOW_DATA.rides.test=[[60,0,0,80],[40,20,40,20],[0,80,60,0]];
    const line={kind:'bus',id:'test',st:[{i:0},{i:1},{i:2}]};
    const make=dir=>({line,dir,riders:[],calls:0}), bus=make(1);
    Flow.exchange(bus,line.st[0]);Flow.exchange(bus,line.st[0]);`);
  assert.equal(run('bus.calls'),1);
  const peak=run('bus.riders.length');
  run('Flow.exchange(bus,line.st[1])');
  assert(run('bus.kept')<peak);
  assert(run('bus.riders.length')>peak);
  run('Flow.exchange(bus,line.st[2])');
  assert.equal(run('bus.riders.length'),0);
  assert.equal(run('Flow.profile(line,-1).stops[2].after'),60);
  run('W.day=.1; const night=make(1);Flow.exchange(night,line.st[0])');
  assert(run('night.riders.length')<peak);
});
test('walkers bypass a blocked sidewalk lane before using the street edge',()=>{
  const run=setup({solidAt:(x,z)=>z>5,road:{len:100,w:4,pos:(s,z)=>({x:s,z})}});
  assert.equal(run('walkTarget({r:road,sd:1,o:1.5,s:44}).z'),4.5);
});
test('resampled passenger lists do not double-book seats',()=>{
  const c=vm.createContext({Live:{on:false},dim:()=>({L:12.5,doors:[-5.45,.9]}),person:()=>({position:{set(x,y,z){this.z=z}},rotation:{}}),pick:()=>'',rnd:()=>0,LINESAY:{},SAY:[],shuffle:a=>a.slice().reverse(),disposeTree:()=>{}});
  const train=src('train');
  vm.runInContext(train.slice(train.indexOf('function fillRiders'),train.indexOf('/* the shaped end'))+`
    const t={line:{},riders:[],car:{parts:{},root:{add(){}}}};
    fillRiders(t,10);const old=t.riders.slice();fillRiders(t,12,6);`,c);
  assert.equal(vm.runInContext('t.riders.filter(q=>old.includes(q)).length',c),6);
  assert.equal(vm.runInContext("new Set(t.riders.map(q=>q.slot+':'+q.m.position.z)).size",c),12);
});
test('advance demand predicts the same passengers at boarding and is paid only once',()=>{
  const run=setup({W:{day:.35},rnd:(a,b)=>(a+b)/2,
    fillRiders(t,n){t.calls++;t.riders.length=n;}});
  run(`FLOW_DATA.rides.q=[[100,0,0,100],[20,20,20,20],[0,100,100,0]];
    const line={kind:'bus',id:'q',st:[{i:0},{i:1},{i:2}]},T={line,dir:1,calls:0,riders:[]};
    const stop=line.st[0],plan=Flow.plan(T,stop);`);
  assert.equal(run('T.calls'),0);
  assert(run('Flow.plan(T,stop)===plan && plan.target>0'));
  run('Flow.exchange(T,stop);Flow.exchange(T,stop)');
  assert.equal(run('T.calls'),1);
  assert.equal(run('T.turnover.on'),run('plan.target'));
  run('Flow.exchange(T,line.st[2])');
  assert.equal(run('T.riders.length'),0);
  assert.equal(run('T.turnover.off'),run('plan.target'));
  run('T.dir=-1;Flow.exchange(T,line.st[2])');
  assert(run('T.turnover.on>0'));
});
