'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const src=fs.readFileSync(require('node:path').join(__dirname,'../../js/opening9.js'),'utf8');
test('Gridlock reveal is followed by three music-led shots before the Dolores briefing',()=>{
 const block=src.slice(src.indexOf('const mid9'),src.indexOf('/* ---------------- the first mission'));
 const ctx=vm.createContext({V3:(x,y,z)=>({x,y,z,lerp(b,t){return {x:x+(b.x-x)*t,y:y+(b.y-y)*t,z:z+(b.z-z)*t};}}),geoXZ:()=>[0,0],terr:()=>0,W:{},Bed9:{back(){ctx.resumed=true;}}});
 const {SHOTS9,CUT9}=vm.runInContext(block+'\n({SHOTS9,CUT9})',ctx);
 assert.equal(SHOTS9.length,11);const montage=SHOTS9.slice(CUT9+1,-1);assert.equal(montage.length,3);
 for(const shot of montage){assert.equal(shot.say.length,0);assert.equal(shot.d,5.5);shot.in();const [cam]=shot.cam(.5);assert(cam.y>40);}
 assert(ctx.resumed);assert(SHOTS9.at(-1).say.some(s=>s[0]==='dolores'));
});
test('existing soundtrack opens up after the reveal and fades during briefing',()=>{
 let now=0;const ctx=vm.createContext({performance:{now:()=>now},clamp:x=>Math.max(0,Math.min(1,x)),Voice:{busy:false},Snd:{},document:{addEventListener(){}}});
 const block=src.slice(src.indexOf('const Bed9 ='),src.indexOf('/* things only the film needs */'));
 const bed=vm.runInContext(block+'\nBed9',ctx);
 let gain,hz;bed.n={};bed.a={play(){}};bed.set=(v,f)=>{gain=v;hz=f;};bed.back();bed.update();assert.equal(hz,480);now=4000;bed.update();assert.equal(Math.round(hz),18000);assert.equal(gain,1);bed.fade(6);now=7000;bed.update();assert(gain<.25&&gain>0);now=10000;bed.update();assert.equal(gain,0);
});
