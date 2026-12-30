'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
  const c=vm.createContext({});
  vm.runInContext(`let now=1000,stored=0,paused=0,resumed=0,reloads=0,panel=null,env=0;const console={error(){}},performance={now:()=>now},location={reload(){reloads++}};
    const document={hidden:false,pointerLockElement:null,body:{append(e){panel=e}},createElement:()=>({setAttribute(){},remove(){panel=null}})},go={};const $=k=>k==='wake'?panel:go;
    const Game={mode:'street',store(){stored++},playing:()=>true},UI={pause(){paused++}},Inp={k:new Set(['w']),flush(){},unlock(){},cv:{}},W={r:{},sunL:{shadow:{}}},T3={PMREMGenerator:class{}},Gfx={pm:{},env(){env++}},resize=()=>{};
    const Snd={ctx:{state:'suspended',resume(){resumed++}}};`+fs.readFileSync(require.resolve('../../js/wake.js'),'utf8'),c);
  return q=>vm.runInContext(q,c);
}
test('losing the graphics saves and pauses, and nothing is drawn until they return',()=>{
  const run=setup();run('let kept=0;Wake.gone({preventDefault(){kept++}})');assert.equal(run('kept'),1);assert.equal(run('stored+paused'),2);assert.equal(run('Wake.frame(1016,1000)'),false);
  run('Wake.back()');assert.equal(run('Wake.frame(1032,1016)'),true);assert.equal(run('env'),1);assert.equal(run('W.shNow'),1);
});
test('when they stay away it offers a reload, but not while nobody is looking',()=>{
  const run=setup();run('Wake.gone();document.hidden=true;Wake.frame(90000,89990);document.hidden=false;Wake.frame(91000,90990)');assert.equal(run('panel'),null);
  run('Wake.frame(97000,96990)');assert(run('!!panel'));run('go.onclick()');assert.equal(run('reloads'),1);run('Wake.back()');assert.equal(run('panel'),null);
});
test('after a long gap keys are let go and the sound comes back',()=>{
  const run=setup();run('Wake.frame(1050,1000)');assert.equal(run('resumed'),0);run('Wake.frame(9e6,1050)');assert.equal(run('resumed'),1);assert.equal(run('Inp.k.size'),0);
});
test('one error does not stop the game, three seconds of them offer a way out',()=>{
  const run=setup();run('const bad=()=>{throw Error("x")};Wake.run(bad);Wake.run(()=>{})');assert.equal(run('Wake.bad'),0);run('for(let i=0;i<180;i++)Wake.run(bad)');assert(run('!!panel'));
});
