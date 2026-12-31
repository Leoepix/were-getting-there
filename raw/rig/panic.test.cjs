'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=n=>fs.readFileSync(require.resolve('../../js/'+n+'.js'),'utf8');
function setup(){
  const s=src('panic'),c=vm.createContext({console,Math,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>(a+b)/2,Under:()=>null,outside:()=>true});
  vm.runInContext(`const Game={P:{x:0,y:0,z:0}},Peds={a:[]},Knife={e:null},road={len:999,ang:()=>0};
    const ped=(z,o)=>({r:road,s:z+500,d:-1,x:0,y:0,z,...o});`+s.slice(s.indexOf('const Panic'),s.indexOf('\n};')+3),c);
  return q=>vm.runInContext(q,c);
}
test('those close to an attack run away from it, with a gun three times as far off',()=>{
  const run=setup();run('Peds.a=[ped(17),ped(30),ped(60),ped(8,{trip:{T:1}})];Panic.raise(false)');
  assert.equal(run('JSON.stringify(Peds.a.map(p=>!!p.fear))'),'[true,false,false,false]');assert.equal(run('Peds.a[0].d'),1,'turned round');
  run('Panic.raise(true)');assert.equal(run('JSON.stringify(Peds.a.map(p=>!!p.fear))'),'[true,true,false,false]');
  assert.equal(run('Panic.stop({me:1,gun:1})/Panic.stop({me:1,gun:0})'),3);assert.equal(run('Panic.see({gun:1})/Panic.see({gun:0})'),3);
});
test('whoever stands beside a runner runs too, but only while it is going on',()=>{
  const run=setup();run('Peds.a=[ped(14),ped(19.5),ped(50)];Panic.raise(false);Panic.spread()');
  assert.equal(run('JSON.stringify(Peds.a.map(p=>!!p.fear))'),'[true,true,false]');
  run('Peds.a.push(ped(17));for(let i=0;i<400;i++)Panic.update(.05);Peds.a.push(ped(13));Panic.t=0;Panic.update(.05)');
  assert.equal(run('Panic.me'),null);assert.equal(run('!!Peds.a[4].fear'),false,'long over');
});
test('they stop once they are far enough from the player, but never for the one with the knife',()=>{
  const run=setup();run('Peds.a=[ped(10)];Panic.raise(false);const p=Peds.a[0];p.z=55;Panic.run(p,.1)');assert.equal(run('p.flee>0'),true);
  run('p.z=60;Panic.run(p,.1)');assert.equal(run('p.flee||p.fear||0'),0);
  run('const k={x:0,z:0};Panic.scare(p,{p:k});p.z=300;Panic.run(p,.1)');assert.equal(run('p.flee>0'),true);
});
test('the running stride is never the code for sitting, whatever they hold',()=>{
  const s=src('kit'),c=vm.createContext({Math,TAU:Math.PI*2,U:{time:{value:9}},clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v))});
  vm.runInContext(s.slice(s.indexOf('const BEAT'),s.indexOf('/* how far the upper body')),c);const run=q=>vm.runInContext(q,c);
  for(const g of [0,1,1.9,2.4,3.4,5,9])for(const h of [0,1,3,5]){const v=run(`gait(${g},${h})`);assert(v>=h*10&&v<h*10+4.95,g+' '+h+' '+v);assert.equal(run(`running(${v})`),g>2);}
  // Starting to run doesn't make the legs jump.
  const at=(ph,b)=>((run('U.time.value')*b+ph)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);assert(Math.abs(at(1.2,run('BEAT.walk'))-at(run('runPhase(1.2,true)'),run('BEAT.run')))<1e-6);
});
