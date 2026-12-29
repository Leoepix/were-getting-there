'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'../../js/city.js'),'utf8');
function setup(blocked=()=>false,park=()=>true){
 class RNG{constructor(s){this.s=s|0;}f(){this.s=(Math.imul(this.s,1664525)+1013904223)|0;return (this.s>>>0)/4294967296;}r(a,b){return a+(b-a)*this.f();}i(a,b){return Math.floor(this.r(a,b+1));}}
 const c=vm.createContext({RNG,TILE:128,lerp:(a,b,t)=>a+(b-a)*t,clamp:(x)=>Math.max(0,Math.min(1,x)),LandUse:{treePark:park,forest:park},isWater:()=>false,keepNear:()=>false,overCut:()=>false,inTheWay:blocked,Route:{hit:()=>false},solidAt:()=>false,terr:()=>0});
 const forest=vm.runInContext(src.slice(src.indexOf('function forestPatch'),src.indexOf('function planTile'))+'\nforestPatch',c);return forest;
}
test('seeded park fills with bounded trees and a continuous unobstructed loop',()=>{
 const f=setup(),a={i:0,j:0,trees:[]},b={i:0,j:0,trees:[]};f(a);f(b);
 assert.equal(JSON.stringify(a),JSON.stringify(b));assert(a.trees.length>45&&a.trees.length<=100);assert.equal(a.paths.length,1);assert.equal(a.paths[0].length,24);
 for(const t of a.trees)assert(a.paths[0].every(p=>Math.hypot(t[0]-p.x,t[1]-p.z)>3));
});
test('exclude unsafe roads and non-park land',()=>{
 const f=setup((x,z,pad)=>Math.abs(x-64)<8+pad),a={i:0,j:0,trees:[]};f(a);
 assert(a.trees.every(t=>Math.abs(t[0]-64)>8));for(const path of a.paths)assert(path.every(p=>Math.abs(p.x-64)>8));
 const b={i:0,j:0,trees:[]};setup(()=>false,()=>false)(b);assert.equal(b.trees.length,0);assert.equal(b.paths.length,0);
});
