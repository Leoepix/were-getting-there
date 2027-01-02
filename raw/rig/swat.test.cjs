'use strict';
// SWAT: a van from four dots on, and plates that stop a quarter of every bullet.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c=vm.createContext({Math:Object.create(Math,{random:{value:()=>c.roll}}),roll:0});vm.runInContext(fs.readFileSync(require.resolve('../../js/swat.js'),'utf8'),c);
const run=q=>vm.runInContext(q,c);
test('no van below four dots, the first car is one, then every second, four at most',()=>{
  assert.equal(run('Swat.next(3,[])'),false);assert.equal(run('Swat.next(4,[])'),true);
  c.roll=.6;assert.equal(run('Swat.next(5,[{swat:1}])'),false);c.roll=.4;assert.equal(run('Swat.next(5,[{swat:1}])'),true);
  assert.equal(run('Swat.next(5,[{swat:1},{swat:1},{swat:1},{swat:1}])'),false);assert.equal(run('Swat.next(4,[{swat:1,bye:1},{swat:1,dead:1}])'),true,'one that left or burned does not count');
});
test('three quarters of a bullet get through, all of an explosion, and plain officers get no plates',()=>{
  assert.equal(run('Swat.hit({swat:1},40,{gun:"ak47"})'),30);assert.equal(run('Swat.hit({swat:1},40,{gun:"rpg",blast:1})'),40);assert.equal(run('Swat.hit({swat:1},40)'),40);assert.equal(run('Swat.hit({},40,{gun:"ak47"})'),40);
});
