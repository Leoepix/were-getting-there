'use strict';
// Somebody takes some of your cash, and you have a minute to get it back.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/pickpocket.js'),'utf8');
function setup(){
  const c=vm.createContext({console,Math:Object.create(Math,{random:{value:()=>dice.length?dice.shift():.5}}),clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>(a+b)/2});const dice=c.dice=[];
  vm.runInContext(`var said=[],stored=0;const Net={},Under=()=>null,Miss={},Combat={},Talk={},Heat={n:0},UI={hud(){},toast(t){said.push(t)}},Snd={play(){}},Game={P:{x:0,y:0,z:0},veh:null,save:{cash:200},store(){stored++}},W={city:{add(){}}},$n=n=>'$'+n,
    inView=()=>false,disposeTree=()=>{},drawStreetPed=()=>{},LocalRouting={nearest:()=>null},Peds={a:[]},Knife={L:[],dodge(){},close(p,q,sp,dt){const d=p.x-q.x;p.x-=Math.min(d-.8,sp*dt);return p.x-q.x}};
    const ped=(x,o)=>({r:{},spawnId:x,x,y:0,z:0,f:1,flee:0,...o});`+s.slice(s.indexOf('const Thief'),s.indexOf('\n{\n'))+`
    Thief.mesh=()=>({userData:{arrow:{}}});Thief.pose=Thief.draw=()=>{};
    const go=(sec,till=()=>false)=>{let t=0;for(;t<sec&&!till();t+=.05){for(const p of Peds.a)p.act?.(p,.05);Thief.tick(Thief.e||{a:{}},.05,Game.P)}return t};`,c);
  return q=>vm.runInContext(q,c);
}
test('between 1 and 20 percent, a dollar at least, never more than there is',()=>{
  const run=setup();run('let lo=1e9,hi=0;for(let i=0;i<=1000;i++){dice.push(i/1000);const n=Thief.share(1000);lo=Math.min(lo,n);hi=Math.max(hi,n)}');
  assert.equal(run('lo'),10);assert.equal(run('hi'),200);assert.equal(run('dice.push(0),Thief.share(10)'),1);
});
test('they come up to you, take it, and a hit or a grab gives all of it back',()=>{
  const run=setup();run('Peds.a=[ped(12),ped(40)]');assert.equal(run('Thief.start(Game.P)'),true);assert.equal(run('Thief.caught(Thief.e)'),false,'nothing taken yet');
  run("go(20,()=>Thief.e.phase!=='near')");assert.equal(run('Thief.e.phase'),'run');const left=run('Game.save.cash');assert(left>=160&&left<200,'left '+left);
  assert.equal(run('Thief.e.m.userData.arrow.visible'),true);assert.equal(run('Thief.caught(Thief.e)'),true);assert.equal(run('Game.save.cash'),200);assert.equal(run('Thief.e'),null);
});
test('after a minute it is gone, and so is somebody who left the street',()=>{
  for(const early of [0,1]){
    const run=setup();run("Peds.a=[ped(12)];Thief.start(Game.P);go(20,()=>Thief.e.phase!=='near');Peds.a[0].x=30");const left=run('Game.save.cash');
    if(early)run('go(5);Peds.a[0].r=null;go(.1)');else{run('go(58)');assert(run('Thief.e'));run('go(3)');}
    assert.equal(run('Thief.e'),null);assert.equal(run('Game.save.cash'),left);assert(run("said.includes('They got away')"));
  }
});
test('nobody bothers you in a car, on a mission, with the police about or without cash',()=>{
  const run=setup();assert(!run('Thief.quiet()'));
  for(const [a,b] of [['Game.veh={}','Game.veh=null'],['Miss.on=1','Miss.on=0'],['Heat.n=1','Heat.n=0'],['Game.save.cash=5','Game.save.cash=200'],['Knife.L.push(1)','Knife.L.pop()'],['Net.guest=true','Net.guest=false']]){run(a);assert(run('Thief.quiet()'),a);run(b);}
});
