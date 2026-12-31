'use strict';
// Riding a bus: the street outside goes on around the place where the bus is.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/aboard.js'),'utf8').replace("'use strict';",'');
function setup(){
  const c=vm.createContext({console:{error(){}},clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});
  vm.runInContext(`const seen=[],spy=n=>({[n==='begin'?'begin':'x'](){}}),note=n=>()=>seen.push([n,Game.P.x]);const Net={},W={ug:0},UI={},Combat={},Final={},EYE={p:{x:500,y:3,z:-200}},groundY=()=>1;
    const local={x:.4,y:0,z:2},line={street:1,len:900,y:()=>1},Game={mode:'train',P:local,T:{line,s:10},step(){}};
    const Chase={begin(){}},Phys={tick:note('phys')},Impact={tick:note('impact')},Boom={tick:note('boom')},Panic={update:note('panic')},Owners={tick:note('owners')},Posse={update:note('posse'),wipe(){}},Shooting={update:note('shooting')},
      Knife={update:note('knife'),clear(){},force(P){return P.x}};let updatePeds=()=>Game.P.x;`+s,c);
  return q=>vm.runInContext(q,c);
}
test('bodies, attacks and police go on around the bus',()=>{
  const run=setup();run('Game.step(1/30)');for(const n of ['phys','impact','boom','panic','owners','knife','posse','shooting'])assert.equal(run(`seen.find(q=>q[0]==='${n}')?.[1]`),500,n);
  assert.equal(run('Game.P===local'),true,'you are still in your seat');assert.equal(run('Knife.force(Game.P)'),500);assert.equal(run('updatePeds()'),500);
});
test('not in a tunnel, on a train, or on foot, and the seat survives an error',()=>{
  const run=setup();for(const [a,b] of [['W.ug=1','W.ug=0'],['line.street=0','line.street=1'],["Game.mode='street'","Game.mode='train'"],['UI.open=1','UI.open=0']]){run(a+';seen.length=0;Game.step(1/30)');assert.equal(run('seen.length'),0,a);run(b);}
  run("Posse.update=()=>{throw Error('x')};Game.step(1/30)");assert.equal(run('Game.P===local&&Aboard.P===null'),true);
});
