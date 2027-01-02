'use strict';
// SWAT: a van from four stars on, and plates that stop a quarter of every bullet.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/swat.js'),'utf8'),c=vm.createContext({Math:Object.create(Math,{random:{value:()=>c.roll}}),roll:0});
vm.runInContext('const Net={id:0},Heat={n:4,cops:[]};'+s.slice(s.indexOf('const Swat'),s.indexOf('\n{\n')),c);const run=q=>vm.runInContext(q,c);
test('no van below four stars or in a room, the first car is one, then every second, four at most',()=>{
  assert.equal(run('Swat.next()'),true);run('Heat.n=3');assert.equal(run('Swat.next()'),false);run('Heat.n=5;Net.id=1');assert.equal(run('Swat.next()'),false);run('Net.id=0;Heat.cops=[{swat:1}]');
  c.roll=.6;assert.equal(run('Swat.next()'),false);c.roll=.4;assert.equal(run('Swat.next()'),true);run('Heat.cops=[1,2,3,4].map(()=>({swat:1}))');assert.equal(run('Swat.next()'),false);
  run('Heat.cops=[{swat:1,bye:1},{swat:1,dead:1}]');assert.equal(run('Swat.next()'),true,'one that left or burned does not count');
});
test('three quarters of a bullet get through the plates',()=>{assert.equal(run('Swat.bullet({swat:1},40)'),30);assert.equal(run('Swat.bullet({},40)'),40)});
