'use strict';
// Who owns a gun, who has it with them, and what they do with it.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=n=>fs.readFileSync(require.resolve('../../js/'+n+'.js'),'utf8'),s=read('owners');
function setup(){
  let seed=1;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const c=vm.createContext({console,Math:Object.create(Math,{random:{value:rand}}),clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>a+(b-a)*rand(),damp:(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))});
  vm.runInContext(`let hood='Center City',wall=false,shots=0,scared=0;const Net={},Under=()=>null,outside=()=>true,Combat={},Final={},Sand={dead:0},Talk={},Miss={},hoodAt=()=>({n:hood}),Game={P:{x:0,y:0,z:0},save:{}},Heat={see:()=>!wall},
    UI={toast(){}},W={city:{add(){}}},MAT={},GB=class{mesh(){return{}}},GUNM={pistol(){}},gait=(g,h=0)=>h*10+g,disposeTree(){},drawStreetPed(){},Peds={a:[]},Panic={me:null,scare(p){scared++;p.flee=9}};
    let id=0;const ped=(x,z,o)=>({r:{},spawnId:++id,x,y:0,z,a:0,f:1,...o});`.replace('disposeTree(){}','disposeTree=()=>{}').replace('drawStreetPed(){}','drawStreetPed=()=>{}')+s.slice(s.indexOf('const Owners'),s.indexOf('\n{\n'))+`;Owners.fire=()=>{shots++};`,c);
  return q=>vm.runInContext(q,c);
}
test('every zone name in the lists is on the map',()=>{
  const run=setup(),city=read('city')+read('pitts');for(const k of ['edge','suburb','country'])for(const n of run(`[...Owners.${k}]`))assert(city.includes(`'${n}'`),n);
});
test('as many own a gun as the zone says, and half of that share of them has it along',()=>{
  const run=setup();
  for(const [n,own] of [['Fishtown',.2],['Mayfair',.25],['Media',.3],['Lancaster County',.47]]){
    run(`hood='${n}';var o=0,g=0;for(let i=0;i<60000;i++){const p=ped(0,0);if(Owners.has(p))g++;if(p.owner)o++}`);
    assert(Math.abs(run('o')/60000-own)<.01,n+' '+run('o')/60000);assert(Math.abs(run('g/o')-own/2)<.01,n+' carry '+run('g/o'));
  }
});
test('it is decided once, and again for the next one who gets that place',()=>{
  const run=setup();run('const p=ped(0,0);Owners.has(p);p.gun=true');for(let i=0;i<50;i++)assert.equal(run('Owners.has(p)'),true);
  run('p.spawnId=++id;let n=0;for(let i=0;i<200;i++){p.spawnId=++id;if(Owners.has(p))n++}');assert(run('n')<30);
});
test('only who sees it draws, takes a moment, shoots a few times and leaves',()=>{
  const run=setup();run('Owners.ALL=1;Peds.a=[ped(0,10),ped(0,25),ped(0,50)];Owners.look(false)');assert.equal(run('Owners.L.length'),1);
  run('Owners.look(true)');assert.equal(run('Owners.L.length'),2,'a shot is heard further');
  run('Peds.a.pop();Peds.a.pop();Owners.end(Owners.L[1],true);const e=Owners.L[0],go=n=>{for(let t=0;t<n&&Peds.a[0].act;t+=.05)Peds.a[0].act(Peds.a[0],.05)};go(.9)');assert.equal(run('shots'),0,'time to react');
  run('go(20)');assert.equal(run('shots'),7);assert.equal(run('Owners.L.length'),0);assert.equal(run('scared'),1);
});
test('out of sight they stop, and in a room only whoever runs the street has them',()=>{
  const run=setup();run('Owners.ALL=1;Peds.a=[ped(0,10)];Owners.look(true);wall=true;const p=Peds.a[0];for(let t=0;t<6&&p.act;t+=.05)p.act(p,.05)');
  assert.equal(run('shots'),0);assert.equal(run('Owners.L.length'),0);run('wall=false;Net.guest=true;Peds.a=[ped(0,9)];Owners.look(true)');assert.equal(run('Owners.L.length'),0);
});
test('those with a gun shoot at the one attacking, the more shooters the more of them',()=>{
  const run=setup();run('let aided=0;Owners.aid=()=>{aided++};var U={time:{value:0}},Knife={L:[]};const foe=()=>{const e={a:ped(0,0),phase:"hunt"};Knife.L=[e];return e}');
  run('Owners.ALL=1;Peds.a=[ped(0,10),ped(0,12),ped(5,10),ped(5,12)];const f=foe();Owners.stand(f)');assert(run('Owners.L.length')>0);
  run('for(let t=0;t<6;t+=.05)for(const e of [...Owners.L])e.p.act(e.p,.05)');assert(run('aided')>0);assert.equal(run('shots'),0,'never at you');
  run('f.phase="held";for(const e of [...Owners.L])e.p.act(e.p,.05)');assert.equal(run('Owners.L.length'),0,'done once the police have them');
  run('Owners.ALL=0;Owners.heard=0;const got=[];for(let k=0;k<4;k++){let n=0;for(let r=0;r<400;r++){Owners.L.length=0;Owners.heard=k;Peds.a=Array.from({length:20},()=>ped(0,10));Owners.stand(foe());n+=Owners.L.length}got.push(n)}');
  const g=run('got.join()').split(',').map(Number);assert(g[1]>g[0]*1.5&&g[3]>g[1],'grows: '+g);
});
