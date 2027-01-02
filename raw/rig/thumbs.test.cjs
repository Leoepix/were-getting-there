'use strict';
// Which buttons a touch screen shows, and under which words.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/thumbs.js'),'utf8'),c=vm.createContext({});vm.runInContext(s.slice(s.indexOf('const Thumbs'),s.indexOf('\nThumbs.init();')),c);
const plan=o=>JSON.parse(vm.runInContext(`JSON.stringify(Thumbs.plan(${JSON.stringify({on:1,weapon:'Pretzel',...o})}))`,c)),ids=o=>Object.keys(plan(o)).sort().join();
test('nothing behind a menu, two buttons on a walk',()=>{assert.equal(ids({on:0}),'');assert.equal(ids({}),'b-a,b-j')});
test('the wide button says what you can do here, and is gone when there is nothing',()=>{assert.equal(plan({prompt:'Board the train'})['b-e'],'Board the train');assert(!('b-e' in plan({})))});
test('Aim and Swap with a gun, Block and Dodge in a fight, Ice only when it helps',()=>{
  assert.equal(ids({gun:1}),'b-a,b-d,b-j,b-w');assert.equal(plan({fight:1})['b-d'],'Block');assert(plan({fight:1})['b-x']);assert(!plan({hurt:1,ice:0})['b-q']);assert(!plan({ice:2})['b-q']);assert.equal(plan({hurt:1,ice:2})['b-q'],'Ice 2');assert(!plan({boo:1})['b-b']);assert(plan({boo:1,fight:1})['b-b']);
});
test('in a car the corner is the boost, in a cab only the speed is left',()=>{assert.equal(ids({car:'motor',prompt:'Park it'}),'b-e,b-j,b-x');assert.equal(plan({car:'motor'})['b-x'],'Boost');assert.equal(ids({cab:1}),'b-f')});
