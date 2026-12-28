const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../../lib/three.min.js');
const src=name=>fs.readFileSync(path.join(__dirname,'../../js',name+'.js'),'utf8');
const Game={buildHand(){this.hand=new THREE.Group();this.hands={};},arms(){return ['pretzel'];},save:{items:{}}};
const Loadout={names:{},paths:{}},ITEMS={},STORES=[{id:'hardware',sell:[]}],INTER=[];
const context=vm.createContext({THREE,Game,Loadout,ITEMS,STORES,INTER});
vm.runInContext(src('util'),context);const K=vm.runInContext(src('knife-anim')+'\nKnifeAnim',context);
test('both physical models have finite mesh geometry and independent articulated parts',()=>{
 Game.buildHand();
 for(const w of Object.keys(K.data)){
   const root=Game.hands[w];let meshes=0;
   root.traverse(o=>{if(!o.isMesh)return;meshes++;for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));});
   assert.ok(meshes>=3);const b=new THREE.Box3().setFromObject(root);assert.ok(b.max.y-b.min.y<1);
 }
 assert.equal(Game.hands.butterfly.userData.hinges.length,2);
 assert.notEqual(Game.hands.butterfly.userData.hinges[0],Game.hands.butterfly.userData.hinges[1]);
 assert.equal(Game.hands.karambit.userData.hinges.length,0);
});
test('both weapon purchases integrate with existing inventory, icons and counter',()=>{
 assert.equal(Game.arms().length,1);Game.save.items.butterfly=1;Game.save.items.karambit=1;
 assert.deepEqual(Array.from(Game.arms()),['pretzel','karambit','butterfly']);
 assert.ok(Loadout.paths.karambit&&Loadout.paths.butterfly);assert.ok(ITEMS.karambit[1]>0);
 assert.equal(STORES[0].sell.length,0);assert.equal(INTER.length,1);
});
test('draw and inspect settle to idle; inspection moves the separate butterfly hinges',()=>{
 for(const w of Object.keys(K.data)){
  const s=K.state(w);K.advance(s,K.data[w].draw+.01);assert.equal(s.kind,'idle');
  K.advance(s,0,{inspect:true});assert.equal(s.kind,'inspect');
  const p=K.advance(s,K.data[w].inspect*.4).pose;assert.ok(p.every(Number.isFinite));
  if(w==='butterfly'){assert.notEqual(p[6],p[7]);assert.ok(Math.abs(p[6])+Math.abs(p[7])>1);}
  K.advance(s,K.data[w].inspect);assert.equal(s.kind,'idle');
 }
});
test('attack interrupts inspect, triggers one combat hit, and returns to idle',()=>{
 for(const w of Object.keys(K.data)){
  const s=K.state(w);K.advance(s,2);K.advance(s,0,{inspect:true});
  K.advance(s,.01,{attack:true});assert.equal(s.kind,'slash');
  let hits=0;for(let i=0;i<60;i++)if(K.advance(s,1/60,{canHit:true}).hit)hits++;
  assert.equal(hits,1);assert.equal(s.kind,'idle');
  K.advance(s,0,{attack:true});assert.equal(K.advance(s,.4,{canHit:false}).hit,false);
 }
});
