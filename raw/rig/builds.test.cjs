'use strict';
// Heavier builds: the real models, filled out, still have sound normals and joints where they were. The neighbors are in twentyone.cjs.
const test=require('node:test'),assert=require('node:assert/strict');
const setup=require('./road-fixture.cjs');
const half=(m,lo,hi,limb,c=0)=>{let r=0;for(let i=0;i<m.nv;i++)if(m.p[i*3+1]>=lo&&m.p[i*3+1]<hi&&Math.round(Math.abs(m.l?m.l[i*3]:0))===limb)r=Math.max(r,c?m.p[i*3+c]:Math.abs(m.p[i*3]));return r};

test('a build widens the body, keeps heights and leaves no broken normals',async()=>{
  const {KIT,Build}=await setup();
  for(const b of ['m','f','h'])for(const lod of ['','1'])for(const pear of [0,1]){
    const m=KIT.m['body_'+b+lod],o=Build.shape(m,{b,girth:1,pear});
    assert.equal(Build.shape(m,{b,girth:0}),m,'slim is the model itself');assert.equal(Build.shape(m,{b,girth:1,pear}),o,'kept');
    if(!lod){assert(half(o,1,1.2,0)>half(m,1,1.2,0)*1.3);assert(half(o,1,1.2,0,2)>half(m,1,1.2,0,2)*1.2);}
    const used=new Set(o.i);let bad=0,turned=0;
    for(let i=0;i<m.nv;i++){assert.equal(o.p[i*3+1],m.p[i*3+1]);assert(Number.isFinite(o.p[i*3])&&Number.isFinite(o.p[i*3+2]));if(!used.has(i)||!Math.hypot(m.n[i*3],m.n[i*3+1],m.n[i*3+2]))continue;
      if(Math.abs(Math.hypot(o.n[i*3],o.n[i*3+1],o.n[i*3+2])-1)>.01)bad++;if(o.n[i*3]*m.n[i*3]+o.n[i*3+1]*m.n[i*3+1]+o.n[i*3+2]*m.n[i*3+2]<0)turned++;}
    assert.equal(bad,0,b+lod);assert(turned<m.nv*.002,b+lod+' normals flipped '+turned);
  }
});
test('hands clear the hips, and what is held goes out as far as the hand',async()=>{
  const {KIT,Build}=await setup(),m=KIT.m.body_m,o=Build.shape(m,{b:'m',girth:1,pear:0});let d=0,n=0;
  for(let i=0;i<m.nv;i++)if(m.l[i*3]>1.5&&m.p[i*3+1]<.85){d+=o.p[i*3]-m.p[i*3];n++;}
  assert(Math.abs(d/n-Build.hand({girth:1}))<.012,'moved '+d/n);
});
test('whois: the same person as before plus a build, in believable shares, and told builds are kept',async()=>{
  const {whois}=await setup();let slim=0,heavy=0;const N=2000;for(let s=1;s<=N;s++){const w=whois({seed:s});assert(w.girth>=0&&w.girth<=1);if(!w.girth)slim++;if(w.girth>=.4)heavy++;}
  assert(slim/N>.36&&slim/N<.48,'slim '+slim/N);assert(heavy/N>.32&&heavy/N<.44,'heavy '+heavy/N);
  assert.deepEqual(whois({seed:77}),whois({seed:77}));assert.equal(whois({seed:77,girth:.5}).girth,.5);assert.equal(whois({seed:5,girth:0}).girth,0);
});
test('the pride pin is drawn close up and never reaches the model table',async()=>{
  const {personParts,whois}=await setup(),w={...whois({seed:4,girth:0}),x:['pin','glasses']};
  assert.equal(personParts(w,0).length,personParts({...w,x:['glasses']},0).length+1);assert(personParts(w,1).every(q=>q.m));assert.deepEqual(Array.from(w.x),['pin','glasses']);
});
