const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const h=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../js/bunny-hop.js'),'utf8')+'\nBunnyHop');
const cmd={dt:1/60,grounded:true,eligible:true,tap:true,vx:0,vz:-8,speed:8};
test('four separate clean jumps unlock momentum, capped at 175% of normal speed',()=>{
  const s=h.fresh(), p={kx:0,kz:-8};
  for(let i=1;i<=14;i++){
    const r=h.update(s,p,cmd);
    assert.equal(r.jump,true);
    if(i<4)assert.equal(r.x,null);else {assert.ok(Math.hypot(r.x,r.z)>8);assert.ok(Math.hypot(r.x,r.z)<=14+1e-9);p.kx=r.x;p.kz=r.z;}
    for(let j=0;j<35;j++)h.update(s,p,{...cmd,grounded:false,tap:false});
  }
});
test('buffer accepts a tap just before landing and waiting resets chain',()=>{
  const s=h.fresh(),p={kx:8,kz:0};s.chain=3;s.air=true;
  h.update(s,p,{...cmd,grounded:false});
  assert.equal(h.update(s,p,{...cmd,tap:false}).jump,true);assert.equal(s.chain,4);
  for(let j=0;j<20;j++)h.update(s,p,{...cmd,tap:false});
  assert.equal(s.chain,0);
});
test('ordinary jump outside eligible contexts, no stored speed',()=>{
  const s=h.fresh();s.chain=7;
  const r=h.update(s,{kx:10,kz:0},{...cmd,eligible:false});
  assert.equal(r.x,null);assert.equal(r.jump,true);assert.equal(s.chain,0);
});
test('wall collision removes stored chain and normal speed',()=>{
 const G={P:{x:1,z:1,kx:10,kz:0},hop:{chain:5}};
 h.collide(G,1,1,1/60,true);assert.equal(G.hop.chain,0);assert.equal(G.P.kx,0);
});
