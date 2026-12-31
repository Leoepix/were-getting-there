'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=n=>fs.readFileSync(require.resolve('../../js/'+n+'.js'),'utf8');
function setup(){
  const s=src('on-foot'),c=vm.createContext({console,Math,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),
    damp:(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),dim:()=>({L:12}),groundY:()=>0,isWater:()=>false,drawStreetPed(){},inView:()=>true,Game:{}});
  // A pavement along +z at x 6, a roadway 5 units to each side of x 0.
  vm.runInContext(`let solid=[],cars=[];const hit=(L,x,z,pad)=>L.some(b=>Math.abs(x-b.x)<b.w+pad&&Math.abs(z-b.z)<b.d+pad);
    const solidAt=(x,z,p=0)=>hit(solid,x,z,p)?{}:null,walkerBlocked=(x,z)=>hit(cars,x,z,.36),road={i:1,len:100,w:5,c:4,pos:(s,o=0)=>({x:o,z:s}),ang:()=>0};
    const walkRoad=(x,z)=>({r:road,s:z,d:Math.abs(x)}),walkTarget=p=>road.pos(p.s,p.sd*(road.w+p.o)),LocalRouting={nearest:()=>null};
    const Around={buses:[],cars:[],visit(x,z,r,f){return this.cars.some(f)}};
    const ped=o=>({r:road,s:20,d:1,sd:1,o:1,x:6,y:0,z:20,a:0,go:0,spawnId:1,...o});`+s.slice(s.indexOf('const Foot'),s.indexOf('\n};')+3),c);
  return q=>vm.runInContext(q,c);
}
test('a walker gets round a station entrance without stepping on the road',()=>{
  const run=setup();run('solid=[{x:6.6,z:24,w:1.1,d:3},{x:9,z:24,w:.5,d:9}];const p=ped({x:6,z:20.4,s:20.4});Foot.round(p)');
  // Room for one between the wall and the kerb.
  assert(run('!!p.via'),'found a way');
  run('let worst=9,t=0;while(p.via&&t<30){Foot.follow(p,.05,1.3);worst=Math.min(worst,p.x);t+=.05;if(solidAt(p.x,p.z,.2))throw Error("through it")}');
  assert(run('p.z')>27,'past it, at '+run('p.z'));assert(run('worst')>4.8,'not out on the road');assert(Math.abs(run('p.s-p.z'))<1,'and their place on the street came along');
});
test('nobody walks out into the road round a blocked pavement: they turn back',()=>{
  const run=setup();run('solid=[{x:8,z:24,w:3.4,d:2}];const p=ped();Foot.round(p)');
  const via=run('p.via&&p.via.some(q=>q.x<4.6)');assert(!via);if(!run('p.via'))assert.equal(run('p.d'),-1);
});
test('somebody already crossing goes round the end of a car that stands in their way',()=>{
  const run=setup();run('cars=[{x:0,z:22,w:2.2,d:.9}];const p=ped({x:.5,z:20.6,s:20.6,o:-4.5,xg:1,go:4});Foot.round(p)');
  assert(run('!!p.via'));run('let t=0;while(p.via&&t<20){Foot.follow(p,.05,1.4);t+=.05;if(walkerBlocked(p.x,p.z))throw Error("through it")}');assert(run('p.z')>23);
});
test('they wait for what goes by in front of them, and never stop in its way',()=>{
  const run=setup();const car="{x:-8,y:0,z:21.5,a:Math.PI/2,v:7,f:1,L6:0}";
  run(`Around.cars=[${car}];const p=ped({x:0,z:19.6,xg:1})`);assert.equal(run('Foot.hold(p,.1)'),true);
  run('p.z=21.5');assert.equal(run('Foot.hold(p,.1)'),false,'in front of it already: keep going');
  run('p.z=19.6;Around.cars[0].v=0');assert.equal(run('Foot.hold(p,.1)'),false,'it stands');
  run('Around.cars[0].v=7;Around.cars[0].x=8');assert.equal(run('Foot.hold(p,.1)'),false,'it has passed');
  run('Around.cars[0].x=-8;p.xg=0');assert.equal(run('Foot.hold(p,.1)'),false,'on the pavement it does not matter');
});
test('nobody steps off the kerb while a car stands across the way over',()=>{
  const run=setup();run('const p=ped({x:-6,z:20}),c={x:0,z:20,len:12};');assert.equal(run('Foot.shut(p,c)'),false);
  run('cars=[{x:1,z:20,w:2,d:1}]');assert.equal(run('Foot.shut(p,c)'),true);run('cars=[{x:1,z:26,w:2,d:1}]');assert.equal(run('Foot.shut(p,c)'),false);
});
