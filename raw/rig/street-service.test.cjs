'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=k=>fs.readFileSync(__dirname+'/../../js/'+k+'.js','utf8');
function setup(){
 const c=vm.createContext({atob,Coachwork:{shapes:new Map()},dim:()=>({L:12,fl:.5}),
   Game:{mode:'street',P:{x:0,y:0,z:0}},Hail:{a:[]},SIGNALS:[[0,10]],U:{time:{value:21}},terr:()=>0,UI:{toast(){}}});
 vm.runInContext(src('street-service'),c);
 return s=>vm.runInContext(s,c);
}
test('a car holds behind the occupied bus body and clears once the bus moves',()=>{
 const run=setup();
 run('const root={position:{x:0,y:.5,z:0},rotation:{y:0}}, T={line:{kind:"bus"},car:{root}}; Hail.a.push({T})');
 assert(run('streetBusAt(0,6.8,0,1)'));
 assert(!run('streetBusAt(0,6.8,5,1)'));
 assert(!run('streetBusAt(4,0,0,1)'));
 run('root.position.z=30');
 assert(!run('streetBusAt(0,6.8,0,1)'));
 run("Game.mode='train';Game.T=T;Hail.a=[]");
 assert(run('streetBusAt(0,30,0,1)'));
 run("Game.mode='street';Game.veh={T,h:Math.PI/2}");
 assert(run('streetBusAt(5,0,0,1)'));
});
test('signals change by approach and only penalize a crossing once per stop',()=>{
 const run=setup();
 assert.equal(run('StreetLights.ahead(0,0,0,0,2)'),8);
 assert.equal(run('StreetLights.ahead(0,0,0,Math.PI/2,2)'),Infinity);
 assert(run('const v={h:Math.PI,v:4,L:6};StreetLights.driver(v,{x:0,y:0,z:3.9});StreetLights.driver(v,{x:0,y:0,z:4.1});v.red'));
 assert.equal(run('driverFare({},4,true,()=>0).cents'),30);
 assert.equal(run('driverFare({},4,false,()=>0).cents'),40);
 assert.equal(run('driverFare({},4,false,()=>.99).cents'),0);
 assert.equal(run('U.time.value=1;StreetLights.ahead(0,0,0,0,2)'),Infinity);
});
test('a signal pole that would stand in a building steps back to the curb',()=>{
 const c=vm.createContext({atob,Coachwork:{shapes:new Map()},SIGNALS:[],walls:[],
   solidAt(x,z,r){return this.walls.find(w=>x+r>w.x0&&x-r<w.x1&&z+r>w.z0&&z-r<w.z1)||null;},
   roadAt:(x,z)=>({r:{w:4.5,pos:s=>({x:0,z:s})},s:z,d:Math.abs(x)})});
 vm.runInContext(src('street-service'),c);vm.runInContext('solidAt=solidAt.bind(globalThis)',c);
 const at=(x,z)=>vm.runInContext(`JSON.stringify(StreetLights.curb(${x},${z}))`,c);
 assert.equal(at(9,20),'{"x":9,"z":20}');
 c.walls=[{tag:'lot',x0:7,x1:15,z0:10,z1:30}];
 assert.equal(at(9,20),'{"x":4.9,"z":20}');
 assert.equal(at(-9,20),'{"x":-9,"z":20}');
 c.walls.push({tag:'prop',x0:4.8,x1:5,z0:19,z1:21});
 assert.equal(at(9,20),'null');
 c.walls=[{tag:'prop',x0:8.9,x1:9.1,z0:19,z1:21}];
 assert.equal(at(9,20),'{"x":9,"z":20}');
});
test('a walking pair shares its heading and speed while leaving room on the sidewalk',()=>{
  const code=src('life'),ctx=vm.createContext({Peds:{a:[{v:3}]},Math:Object.create(Math),
    walkRoad:()=>null,walkerBlocked:()=>false,solidAt:()=>false,cutAt:()=>false,isWater:()=>false});
  vm.runInContext('Math.random=()=>0;'+code.slice(code.indexOf('function walkingPartner'),code.indexOf('function updatePeds')),ctx);
  assert(vm.runInContext('const p={v:1,r:{len:80,w:4,pos:(x,z)=>({x,z})},o:.9,sd:1,s:30,d:-1,sp:1.4}; walkingPartner(p)',ctx));
  const f=ctx.Peds.a[0];
  assert.equal(f.sp,1.4);assert.equal(f.d,-1);assert(Math.abs(f.z-5.68)<.001);
  f.r=null;ctx.solidAt=()=>true;
  assert.equal(vm.runInContext('walkingPartner(p)',ctx),false);
});
