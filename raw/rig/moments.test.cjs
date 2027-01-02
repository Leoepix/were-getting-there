'use strict';
// Small things on the sidewalk: how often they happen.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/moments.js'),'utf8'),c=vm.createContext({});
vm.runInContext(s.slice(s.indexOf('const Dice'),s.indexOf('const Moments')),c);const run=q=>vm.runInContext(q,c);
const per=(dice,windows)=>run(`(()=>{const d=${dice};let n=0;for(let t=0;t<${windows}*d.EVERY;t+=1)if(d.tick(1)){n++;d.due=false}return n/${windows}})()`);
test('at most once in a window, as often as its chance says',()=>{
  assert.equal(per('Dice(300,1)',50),1);assert.equal(per('Dice(300,0)',50),0);const p=per('Dice(300,.03)',20000);assert(p>.024&&p<.036,'3% came out as '+p);
});
test('it waits for its moment until it is used',()=>{run('var d=Dice(10,1);for(let i=0;i<10;i++)d.tick(1)');assert.equal(run('d.due'),true);run('d.tick(1)');assert.equal(run('d.due'),true)});
test('the numbers that were asked for',()=>{
  assert.match(s,/const Smoke = \{\s*dice: Dice\(300, \.03\), KNIFE: \.2,/);assert.match(s,/const Poop = \{\s*dice: Dice\(600, \.03\), BLUR: 30, SLOW: \.7,/);assert.match(s,/CHANCE: \.01/);
});
