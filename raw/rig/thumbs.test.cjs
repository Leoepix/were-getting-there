'use strict';
// Which buttons a touch screen shows, and under which words.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c=vm.createContext({matchMedia:()=>({matches:true}),navigator:{userAgent:''},innerWidth:800,performance,setTimeout});
const s=fs.readFileSync(require.resolve('../../js/thumbs.js'),'utf8').replace(/Thumbs\.init\(\);\s*$/,'');vm.runInContext(s,c);
const plan=o=>JSON.parse(vm.runInContext(`JSON.stringify(Thumbs.plan(${JSON.stringify({on:true,...o})}))`,c)),names=o=>Object.values(plan(o)).map(v=>v[0]);
test('nothing behind a menu, two buttons on a walk',()=>{assert.deepEqual(names({on:false,mode:'foot',weapon:'Hit'}),[]);assert.deepEqual(names({mode:'foot',weapon:'Hit'}),['Hit','Jump'])});
test('a gun brings Aim, and Reload once it runs low',()=>{assert.deepEqual(names({mode:'gun',gun:1,weapon:'Pistol'}),['Pistol','Aim','Jump']);assert(names({mode:'gun',gun:1,low:1,weapon:'Pistol'}).includes('Reload'))});
test('Dodge only in trouble',()=>{assert(names({mode:'foot',weapon:'Hit',danger:1}).includes('Dodge'));assert(!names({mode:'foot',weapon:'Hit'}).includes('Dodge'))});
test('the same corner is the boost in a car and super speed on board',()=>{
  assert.deepEqual(plan({mode:'car'}).main,['Boost','Shift']);assert.deepEqual(plan({mode:'ride'}).main,['Faster','F']);assert(!plan({mode:'car'}).dodge,'no getting out at full speed');assert.deepEqual(plan({mode:'car',slow:1}).dodge,['Get out','E']);assert.deepEqual(plan({mode:'cab'}).dodge,['Hand back','E']);
});
test('hints name the buttons',()=>{
  const w=t=>vm.runInContext(`Thumbs.words(${JSON.stringify(t)})`,c);
  assert.equal(w('Hold F for super speed.'),'Hold Faster for super speed.');assert.equal(w('Stop and press E to roll them out.'),'Stop and tap the white button to roll them out.');assert.equal(w('E  ·  Drive this bus'),'E  ·  Drive this bus','a line that becomes a button keeps its key');
});
