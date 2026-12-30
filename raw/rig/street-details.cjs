/* Checks the street furniture demo at 18th and Walnut. Serve the repo on 8172, then: node raw/rig/street-details.cjs [port]
   Loads the corner with and without it, compares drawing cost, tests that a signal post is
   solid, that everything stands on ground, and that crossing streets never have green, amber or a walk sign together. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),port=process.argv[2]||8172;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 async function open(q){
  const p=await b.newPage({viewport:{width:900,height:540}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/?start=18th${q}`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&Game.P.x<-580&&Game.P.x>-600,null,{timeout:60000});
  await p.waitForTimeout(5000);
  const cost=await p.evaluate(async()=>{
   const R=T3.WebGLRenderer.prototype,GL=$('gl').getContext('webgl2')||$('gl').getContext('webgl');let calls=0,tris=0;
   for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=GL[k].bind(GL);GL[k]=(...a)=>{calls++;tris+=(k.startsWith('drawE')?a[1]:a[2])/3*(k==='drawElementsInstanced'?a[4]:k==='drawArraysInstanced'?a[3]:1);return f(...a)}}
   const next=()=>new Promise(requestAnimationFrame);await next();calls=tris=0;const t=performance.now();for(let i=0;i<24;i++)await next();
   return {calls:Math.round(calls/24),tris:Math.round(tris/24),ms:Math.round((performance.now()-t)/24)}
  });
  return {p,cost,errors}
 }
 const off=await open('&nostreet');await off.p.close();const on=await open('');
 console.log('without',off.cost,'with',on.cost,await on.p.evaluate(()=>StreetDetails.stats));
 const seen=await on.p.evaluate(()=>{
  const items=[...StreetDetails.pages.values()].flat(),post=items.find(i=>i[0]==='post13'),solid=!!collide({x:post[1],y:Rebuild.surface(post[1],post[2])+.5,z:post[2]},.3);
  const float=items.filter(i=>!Number.isFinite(Rebuild.surface(i[1],i[2]))).length;let clash=0;for(let t=0;t<120;t+=.25){const [a,b]=[{g:0},{g:1}].map(o=>[StreetDetails.light(o,t),StreetDetails.walk(o,t)]);if(a[0]!=='red'&&b[0]!=='red'||a[1]&&b[0]!=='red'||b[1]&&a[0]!=='red')clash++}
  return {solid,float,clash,n:items.length}
 });
 console.log(seen);assert(seen.solid);assert.equal(seen.float,0);assert.equal(seen.clash,0);assert.deepEqual(on.errors,[]);assert.deepEqual(off.errors,[]);
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)});
