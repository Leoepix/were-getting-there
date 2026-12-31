/* Checks the bike stations. Serve the repo, then: node raw/rig/bike-share.cjs [port] [part]
   Parts: built (goes to every station and builds its tile; 45 minutes for all; a number n does every nth), all (settles every station and looks for docks in a road, a wall, a tree, a railway or a bus stop), cost (drawing with and without at one corner). */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),port=process.argv[2]||8172,only=process.argv[3];
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}),errors=[];
 async function open(q=''){const p=await b.newPage({viewport:{width:900,height:540}});p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${port}/?start=18th${q}`,{timeout:90000});await p.waitForFunction(()=>typeof Rebuild!=='undefined'&&typeof BikeShare!=='undefined'&&Game.mode==='street'&&!Rebuild.loading&&StreetPlace.nodes&&BusStops.ready,null,{timeout:120000});return p}
 const parts={
  async all(){
   const p=await open();await p.evaluate(()=>{BikeShare.ready;window.requestAnimationFrame=()=>0});
   const list=await p.evaluate(()=>BikeShare.ready.then(()=>BikeShare.list.map(s=>s.id))),out=[];
   for(let n=0;n<list.length;n+=12)out.push(...await p.evaluate(async([a,z])=>{
    const o=[];for(const s of BikeShare.list.slice(a,z)){
     if(s.demo){o.push({name:s.name,demo:1});continue}
     const [x,z]=s.at,i=Math.floor(x/128),j=Math.floor(z/128);await Geography.near(x,z);for(let t=0;t<200&&!StreetPlace.ready(i,j);t++)await new Promise(r=>setTimeout(r,40));
     const t0=performance.now(),r=BikeShare.row(s),ms=performance.now()-t0,q={name:s.name,at:[Math.round(x),Math.round(z)],docks:s.docks,ms:Math.round(ms)};o.push(q);if(!r){q.dropped=1;continue}
     Object.assign(q,{placed:r.docks.length,moved:+r.moved.toFixed(1),road:r.road,gaps:r.gaps,tight:r.tight,recorded:r.from});
     const R=StreetPlace.roadside(i,j),trunk=SuburbTrees.list(i,j),c=Math.cos(r.ry),m=Math.sin(r.ry),bad={};const stop=(X,Z)=>typeof BusStops!=='undefined'&&BusStops.near(X,Z,6).some(q=>q.settled&&[[0,q.x,q.z,q.ry,.5,.4],...q.extra].some(([,x,z,ry,hw,hd])=>{const a=X-x,b=Z-z,c=Math.cos(ry),n=Math.sin(ry);return Math.abs(a*c-b*n)<hw&&Math.abs(a*n+b*c)<hd}));
     for(const a of [...r.docks,r.end])for(const u of [-.25,.25])for(const w of [-.85,0,.75]){const X=r.x+c*(a+u)+m*w,Z=r.z-m*(a+u)+c*w,k=R.kerb(X,Z);
      if(!r.road&&k&&k.d<0)bad.inRoad=1;if(r.road&&k&&k.d>.05)bad.offRoad=1;if(R.taken(X,Z,.1))bad.wall=1;if(trunk.some(t=>Math.hypot(t[1]-X,t[2]-Z)<.55))bad.tree=1;if(stop(X,Z))bad.stop=1;if(Rebuild.surface(X,Z)==null)bad.air=1}
     if(Object.keys(bad).length)q.bad=bad
    }return o},[n,n+12]));
   const S=out.filter(q=>q.placed),sum=f=>out.filter(f).length;
   console.log({stations:out.length,drawnByHand:sum(q=>q.demo),placed:S.length,dropped:sum(q=>q.dropped),sidewalk:sum(q=>q.placed&&!q.road),parkingLane:sum(q=>q.road),recordedInRoad:sum(q=>q.recorded==='road'),moved6:sum(q=>q.moved>6),moved15:sum(q=>q.moved>15),gaps:sum(q=>q.gaps),shorter:sum(q=>q.placed<q.docks),narrow:sum(q=>q.tight),bad:sum(q=>q.bad),median:S.map(q=>q.moved).sort((a,b)=>a-b)[S.length>>1],slowest:Math.max(...S.map(q=>q.ms)),middle:S.map(q=>q.ms).sort((a,b)=>a-b)[S.length>>1]});
   for(const q of out)if(q.dropped||q.bad||q.moved>10||q.placed<q.docks)console.log(JSON.stringify(q));
   assert.equal(sum(q=>q.bad),0);assert(sum(q=>q.dropped)<8);await p.close()
  },
  /* every station once more with its tile really built: what the plan does not show (hedges, walls, stairs) */
  async built(){
   const p=await open();const n=await p.evaluate(()=>BikeShare.ready.then(()=>BikeShare.list.length)),out=[],step=+process.argv[4]||1;await p.setViewportSize({width:320,height:200});
   for(let i=+process.argv[5]||0;i<n;i+=step)out.push(...await p.evaluate(async([a,z])=>{const o=[];for(const s of BikeShare.list.slice(a,z)){if(s.demo)continue;
    await Rebuild.eye([s.at[0]+6,40,s.at[1]+6],[s.at[0],5,s.at[1]]);const t=performance.now(),b=BikeShare.stats.blocked;
    while(!BikeShare.rows.has(s)&&performance.now()-t<25000)await new Promise(r=>setTimeout(r,100));
    const r=BikeShare.rows.get(s);o.push({name:s.name,placed:r?.docks.length||0,of:s.docks,again:!!s.solid,moved:r&&+Math.hypot(r.x-s.at[0],r.z-s.at[1]).toFixed(1)})}return o},[i,i+1]));
   console.log({stations:out.length,lookedAgain:out.filter(q=>q.again).length,missing:out.filter(q=>!q.placed).length,fewer:out.filter(q=>q.placed<q.of).length,moved6:out.filter(q=>q.moved>6).length,moved15:out.filter(q=>q.moved>15).length});
   for(const q of out)if(q.again||q.placed<q.of)console.log(JSON.stringify(q));assert(out.filter(q=>!q.placed).length<8);await p.close()
  },
  async cost(){
   for(const q of ['&nobikes','']){
    const p=await open(q);console.log(q||'with',await p.evaluate(async()=>{
     const x=-528,z=665;await Rebuild.eye([x+9,16,z+9],[x,10,z]);await new Promise(r=>setTimeout(r,9000));
     const GL=$('gl').getContext('webgl2');let calls=0,tris=0;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=GL[k].bind(GL);GL[k]=(...a)=>{calls++;tris+=(k.startsWith('drawE')?a[1]:a[2])/3*(k.endsWith('Instanced')?a.at(-1):1);return f(...a)}}
     const next=()=>new Promise(requestAnimationFrame);await next();calls=tris=0;for(let i=0;i<16;i++)await next();
     let t=performance.now();for(let i=0;i<2000;i++)BikeShare.update();const idle=(performance.now()-t)/2000;t=performance.now();for(let i=0;i<20;i++){BikeShare.refresh();BikeShare.update()}
     return {calls:Math.round(calls/16),tris:Math.round(tris/16),idleMs:+idle.toFixed(4),refillMs:+((performance.now()-t)/20).toFixed(2),near:{...BikeShare.stats}}}));await p.close()}
  }
 };
 for(const k in parts)if(!only||only===k)await parts[k]();
 assert.deepEqual(errors,[]);console.log('passed',only||'all');await b.close()
})().catch(e=>{console.error(e);process.exit(1)});
