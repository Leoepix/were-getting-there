'use strict';
// Somebody starts shooting: how often, at whom, and when it stops.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/shootings.js'),'utf8');
function setup(){
  const dice=[],c=vm.createContext({console,dice,Math:Object.create(Math,{random:{value:()=>dice.length?dice.shift():.5}}),clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>(a+b)/2,damp:(a,b)=>b,angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))});
  vm.runInContext(`let wall=false,shots=0,mine=0,police=1e9;class V{constructor(x,y,z){this.x=x;this.y=y;this.z=z}sub(o){this.x-=o.x;this.y-=o.y;this.z-=o.z;return this}normalize(){return this}}const V3=(x,y,z)=>new V(x,y,z);
    const Net={},Under=()=>null,Miss={},Combat={},Talk={},Sand={dead:0},Game={P:{x:90,y:0,z:0}},UI={toast(){}},Arms={noise(){}},Law={tracer(){shots++}},Heat={see:()=>!wall},Posse={cars:[],near:()=>police,call(){}},drawStreetPed=()=>{},Owners={fire(){mine++},stand(){}},Aboard={on:()=>riding},EYE={p:{x:0,y:0,z:0}};let riding=false,other=null,copHit=0;Posse.men=[];Posse.hit=(o,d)=>{copHit++;o.hp-=d;if(o.hp<=0)Posse.men=Posse.men.filter(q=>q!==o)};
    const Knife={L:[],next:()=>other,closer:()=>!!other,pick(e,v){e.v=v},alarm(){},close(p,v,sp,dt){p.z+=Math.sign(v.z-p.z)*sp*dt},flee(e){e.phase='run'},cut(e){e.n++;e.left--;e.v=null;if(e.left<1)this.flee(e)}};`+s.slice(s.indexOf('const Shooting'),s.indexOf('\n{\n')),c);
  return q=>vm.runInContext(q,c);
}
test('three in a hundred five-minute windows',()=>{
  const run=setup();run('let n=0;Shooting.start=()=>{n++;return true};for(let w=0;w<1000;w++){dice.push((w%100)/100+.001);if(w%100<3)dice.push(.4);for(let t=0;t<300;t++)Shooting.update(1,{})}');
  assert.equal(run('n'),30);
  run("n=0");for(const [a,b] of [['Miss.on=1','Miss.on=0'],['Knife.L.push(1)','Knife.L.pop()'],['Posse.cars.push(1)','Posse.cars.pop()'],['Net.guest=true','Net.guest=false']]){run(a+';for(let t=0;t<900;t++){dice.length=0;dice.push(0);Shooting.update(1,{})}');assert.equal(run('n'),0,a);run(b);}
});
test('one, or two to four',()=>{
  const run=setup();run('let one=0,lo=99,hi=0;for(let i=0;i<100;i++)for(let k=0;k<100;k++){dice.length=0;dice.push(i/100,k/100);const n=Shooting.plan();if(n===1)one++;else{lo=Math.min(lo,n);hi=Math.max(hi,n)}}');
  assert.equal(run('one'),7000);assert.equal(run('lo'),2);assert.equal(run('hi'),4);
});
test('they come close enough, aim first, can miss, and never fire through a wall',()=>{
  const run=setup();run("const e={a:{x:0,y:0,z:0,a:0},v:{x:0,y:0,z:30},n:0,left:1,jab:.9,phase:'hunt'},go=n=>{for(let t=0;t<n&&e.phase==='hunt'&&e.v;t+=.05)Shooting.strike(e,.05)};go(3)");
  assert.equal(run('shots'),0);assert.equal(run('e.aim'),false);run('wall=true;e.v.z=10;go(1)');assert.equal(run('shots'),0,'a wall between');
  run('wall=false;e.v.z=e.a.z+8;dice.push(.9,.9,.1);go(6)');assert.equal(run('shots'),3);assert.equal(run('e.n'),1);assert.equal(run('e.phase'),'run');
});
test('you only once somebody is down, for a few seconds, while in sight',()=>{
  const run=setup();run("const e={a:{x:0,y:0,z:0,a:0},n:0,left:0,calm:0,phase:'you',yt:0},P={x:0,y:0,z:9}");assert.equal(run('Shooting.sees(e,P)'),false);run('e.n=1');assert.equal(run('Shooting.sees(e,P)'),true);
  run("for(let t=0;t<20&&e.phase==='you';t+=.05)Shooting.you(e,P,.05)");assert(run('mine')>=4&&run('mine')<=7,'rounds '+run('mine'));assert.equal(run('e.phase'),'run');
  run("mine=0;wall=true;e.phase='you';e.yt=0;for(let t=0;t<20&&e.phase==='you';t+=.05)Shooting.you(e,P,.05)");assert.equal(run('mine'),0);assert.equal(run('e.phase'),'run');
});
test('somebody closer comes before you, and before whoever they had picked',()=>{
  const run=setup();run("const e={a:{x:0,y:0,z:0,a:0},n:1,left:2,calm:0,phase:'hunt',yt:0},P={x:0,y:0,z:9}");assert.equal(run('Shooting.sees(e,P)'),true);
  run('other={x:3,y:0,z:0}');assert.equal(run('Shooting.sees(e,P)'),false);
  run('e.v={x:0,y:0,z:12};Shooting.strike(e,.05)');assert.equal(run('e.v===other'),true);
  run('other=null;riding=true');assert.equal(run('Shooting.sees(e,P)'),false,'not while you ride a bus');
});
test('shot at by an officer they run, turn round and shoot back until the officer is down',()=>{
  const run=setup();run("const e={a:{x:0,y:0,z:0,a:0},n:1,left:3,phase:'hunt'},o={x:0,y:0,z:12,hp:90};Posse.men=[o];Shooting.shotAt(e,o)");
  assert.equal(run('e.phase'),'run');assert.equal(run('e.cop===o'),true);
  run('let stood=0,ran=0;Math.random();for(let t=0;t<40&&Posse.men.length;t+=.05){dice.length=0;dice.push(.4,.1);Shooting.fight(e,.05)?stood++:ran++}');
  assert(run('copHit')>=3);assert.equal(run('Posse.men.length'),0,'enough rounds kill');assert(run('ran')>5,'they run in between');
  run('copHit=0;for(let t=0;t<9;t+=.05)Shooting.fight(e,.05)');assert.equal(run('copHit'),0,'nobody left to shoot at');
});
