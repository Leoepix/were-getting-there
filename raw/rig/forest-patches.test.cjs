'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'../../js/city.js'),'utf8');
function setup(blocked=()=>false,park=()=>true){
 class RNG{constructor(s){this.s=s|0;}f(){this.s=(Math.imul(this.s,1664525)+1013904223)|0;return (this.s>>>0)/4294967296;}r(a,b){return a+(b-a)*this.f();}i(a,b){return Math.floor(this.r(a,b+1));}}
 const c=vm.createContext({Greenways:{clear(){}},RNG,TILE:128,lerp:(a,b,t)=>a+(b-a)*t,clamp:(x)=>Math.max(0,Math.min(1,x)),LandUse:{treePark:park,forest:park},isWater:()=>false,keepNear:()=>false,overCut:()=>false,inTheWay:blocked,Route:{hit:()=>false},solidAt:()=>false,terr:()=>0});
 const forest=vm.runInContext(src.slice(src.indexOf('function forestPatch'),src.indexOf('function planTile'))+'\nforestPatch',c);return forest;
}
test('seeded park fills with bounded trees within the tile',()=>{
 const f=setup(),a={i:0,j:0,trees:[]},b={i:0,j:0,trees:[]};f(a);f(b);
 assert.equal(JSON.stringify(a),JSON.stringify(b));assert(a.trees.length>45&&a.trees.length<=100);});
test('exclude unsafe roads and non-park land',()=>{
 const f=setup((x,z,pad)=>Math.abs(x-64)<8+pad),a={i:0,j:0,trees:[]};f(a);
 assert(a.trees.every(t=>Math.abs(t[0]-64)>8));
 const b={i:0,j:0,trees:[]};setup(()=>false,()=>false)(b);assert.equal(b.trees.length,0);
});

test('trail clearance reaches across tile boundaries without clearing distant trees',()=>{
  const context=vm.createContext({tkey:(i,j)=>i*4096+j});
  const code=fs.readFileSync(require('node:path').join(__dirname,'../../js/greenways.js'),'utf8');
  const paths=vm.runInContext(code+'\nGreenways',context);
  paths.tiles.set(4096,[{x:129,z:65,width:1.65}]);
  const tile={i:0,j:0,trees:[[127,65],[118,65]]};
  paths.clear(tile);
  assert.deepEqual(Array.from(tile.trees),[[118,65]]);
});

test('contraflow follows the street direction even when its game road runs backwards',()=>{
  const r={c:3,ang:()=>Math.PI};
  const context=vm.createContext({ROADS:[r],parkTrails:[],roadAt:()=>({r,s:5}),
    bikeNetwork:[['47TH','On-Street Separated Bike Lane','one-way, one side','Left','Contra',[[0,0],[0,3]]]]});
  const code=fs.readFileSync(require('node:path').join(__dirname,'../../js/greenways.js'),'utf8');
  const paths=vm.runInContext(code+'\nGreenways',context);
  paths.init();
  assert.equal(paths.lane(r,5,1).heading,1);
  assert.equal(paths.lane(r,5,1).contra,true);
  assert.equal(paths.lane(r,5,-1),undefined);
});

test('crossing collision ends at the visible planks on both sides of a bend',()=>{
  const context=vm.createContext({tkey:()=>0});
  const code=fs.readFileSync(require('node:path').join(__dirname,'../../js/greenways.js'),'utf8');
  const paths=vm.runInContext(code+'\nGreenways',context);
  paths.crossings.set(0,[{a:{x:0,z:0},b:{x:2,z:0},c:{x:0,z:2},d:{x:3,z:3},deck:4}]);
  assert.equal(paths.deckY(1,1),4);
  assert.equal(paths.deckY(2.5,2.5),4);
  assert.equal(paths.deckY(1,-1),-1000);
  assert.equal(paths.deckY(.1,2.4),-1000);
});
