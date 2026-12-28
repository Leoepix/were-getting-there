'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'../../js/food.js'),'utf8');const K=vm.runInNewContext(src.slice(src.indexOf('const MarketShift'),src.indexOf('MGS.marketshift'))+'\nMarketShift');
test('prep, separate burners and cooked serve increment score exactly once',()=>{
 const s={};K.create(s,()=>0);assert(!K.action(s,' '));assert(K.action(s,'q'));assert(!K.action(s,'a'));K.tick(s,2.3);assert(K.action(s,'a'));assert(K.action(s,'2'));assert(K.action(s,'q'));K.tick(s,2.3);assert(!K.action(s,'a'));assert(K.action(s,'s'));K.tick(s,2.4);assert(K.action(s,'1'));assert(K.action(s,' '));assert.equal(s.score,1);assert(!K.action(s,' '));assert.equal(s.score,1);
});
test('unserved food burns and expires; lost tickets release all stations',()=>{
 const s={};K.create(s,()=>0);assert(K.action(s,'q'));K.tick(s,2.4);K.action(s,'a');K.tick(s,4.7);K.tick(s,4.8);assert.equal(s.burned,1);assert.equal(s.burners[0],null);assert.equal(s.score,0);K.tick(s,30);assert(s.missed>1);assert.equal(s.prep,null);
});
