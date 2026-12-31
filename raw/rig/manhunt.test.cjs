'use strict';
// How a chase begins and grows (js/manhunt.js): calls to 911, the way to four and five stars, SWAT, what is in the air.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/manhunt.js'),'utf8');
function setup(){
  const c=vm.createContext({console,Math,Set,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>(a+b)/2,damp:(a,b)=>b,lerp:(a,b,t)=>a+(b-a)*t,angDiff:(a,b)=>b-a,TAU:Math.PI*2});
  vm.runInContext(`const V3=(x,y,z)=>({x,y,z}),U={time:{value:0},night:{value:0}},UI={open:0,toast(){}},Game={mode:'street',P:{x:0,y:0,z:0,kx:0,kz:0},step(){}},sb=()=>({cops:1}),outside=()=>true,Combat={},Miss={},Peds={a:[]},Posse={cars:[],men:[]},DevUI={sky:()=>''},
    Heat={n:0,t:0,cops:[],met:0,el:()=>({style:{},querySelector:()=>null}),see:()=>true,add(k){this.n=Math.min(5,this.n+k);this.t=0},wipe(){this.n=0},draw(){},update(){},spawn(P,t,L=this.cops){L.push({x:0,y:0,z:0,m:{}})},mesh:()=>({})},
    said=[],Law={a:[],crime(n,why){said.push(why);if(n)Heat.add(n,why)},killed(){Heat.add(1,'x')},hurt(o,d){o.hp-=d},out(){},fire(){}},Dispatch={last:{x:0,z:0},distance:(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),observe(){},senses:()=>true,shout(){}},
    Heavy={ok:()=>true},Chopper={a:[],spawn(){},fly(){},shoot(){},rm(){},update(){}},Tank={spawn:()=>true,rm(){}},Hit={car(h,d){h.q.hp-=d*(h.part==='body'?.55:.25)}};`+s+';Swat.mesh=()=>({position:{set(){}}});var W={city:{add(){}}},disposeTree=()=>{}',c);
  return q=>vm.runInContext(q,c);
}
test('without a witness nobody comes; with one it takes a call',()=>{
  const r=setup();r("Law.crime(1,'Shots fired')");assert.equal(r('Heat.n'),0);assert.equal(r('Tip.c'),null);
  r("Peds.a=[{r:1,x:5,z:0,y:0}];Law.crime(2,'Shots fired');Tip.tick(1)");assert.equal(r('Heat.n'),0);r('Tip.tick(6)');assert.equal(r('Heat.n'),2);
});
test('no call once the witness is down',()=>{ const r=setup();r("Peds.a=[{r:1,x:5,z:0,y:0}];Law.crime(1,'Shots fired');Peds.a[0].rag=1;Tip.tick(9)");assert.equal(r('Heat.n'),0); });
test('police who are there need no call',()=>{ const r=setup();r("Heat.cops=[{x:9,z:0}];Law.crime(1,'Shots fired')");assert.equal(r('Heat.n'),1); });
test('crimes alone stop at three stars, officers down open four and five',()=>{
  const r=setup();r("for(let i=0;i<9;i++)Heat.add(1,'x')");assert.equal(r('Heat.n'),3);r('for(let i=0;i<4;i++)Law.killed()');assert.equal(r('Heat.n'),3);r('Law.killed()');assert.equal(r('Heat.n'),4);
  r('for(let i=0;i<8;i++)Law.killed()');assert.equal(r('Heat.n'),4);r('Law.killed()');assert.equal(r('Heat.n'),5);r('Heat.wipe()');assert.equal(r('HeatClimb.down'),0);
});
test('a long fight in their sight also gets there, with officers down',()=>{ const r=setup();r("Heat.add(3,'x');for(let i=0;i<200;i++)HeatClimb.tick(1)");assert.equal(r('Heat.n'),3);r('HeatClimb.down=2;HeatClimb.tick(1)');assert.equal(r('Heat.n'),4); });
test('the air and the tank take their time',()=>{
  const r=setup();r('Heat.n=4;HeatClimb.at=5');assert.equal(r('Chopper.want()'),0);r('HeatClimb.at=41');assert.equal(r('Chopper.want()'),1);r('Heat.n=5;HeatClimb.at=5');assert.equal(r('Chopper.want()'),1);assert.equal(r('Tank.spawn({})'),false);r('HeatClimb.at=95');assert.equal(r('Chopper.want()'),2);assert.equal(r('Tank.spawn({})'),true);
});
test('trucks come from four stars, not before',()=>{ const r=setup();r('Heat.n=3;Heat.spawn({})');assert.equal(r('!!Heat.cops[0].swat'),false);r('Heat.n=4;Heat.spawn({})');assert.equal(r('Heat.cops[1].swat'),1);assert.equal(r('Heat.cops[1].hp'),620); });
test('a truck and its crew take many more hits; explosives get through',()=>{
  const r=setup();const n=q=>r(`{const c={hp:${q?'Swat.HP,swat:1':'100'}};let n=0;while(c.hp>0){Hit.car({q:c,part:'body'},25);n++}globalThis.N=n}N`);assert(n(1)>8*n(0),n(1)+' '+n(0));
  assert.equal(r("Swat.man({},'chest',100)"),42);assert.equal(r("Swat.man({},'chest',100,true)"),90);assert.equal(r("{const o={};Swat.man(o,'head',200)}"),60);
});
test('their rifles fire quicker than an officer’s',()=>{ const r=setup();r('const o={x:0,y:0,z:0,a:0,cd:0};let k=0,t=0;for(;t<10;t+=.02){o.cd-=.02;if(o.cd<=0){Swat.fire(o,10,{});k++}}');assert(r('k')>30,'rounds '+r('k')); });
