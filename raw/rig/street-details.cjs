/* Checks the street details all over the city. Serve the repo, then: node raw/rig/street-details.cjs [port] [part]
   Parts: city, or a third of it as city0, city1, city2 (places every page listed below and looks for things in a road, a wall or a railway, junctions without
   signals or names), move (shifts the roads by 7 m and checks that everything follows), cost (drawing with and without). */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),port=process.argv[2]||8172,only=process.argv[3]?.replace(/\d/,''),half=/\d/.test(process.argv[3])?+process.argv[3].match(/\d/)[0]:undefined;
const SPOTS=[[-600,230],[380,2146],[354,-2117],[9297,-10239],[-949,-9259],[4287,-4897],[-3369,71],[8324,-10964],[-7200,2300],[2600,-2500],[13800,-15500],[-3700,-13600]];
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}),errors=[];
 async function open(q=''){const p=await b.newPage({viewport:{width:900,height:540}});p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${port}/?start=18th${q}`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&Game.P.x<-580,null,{timeout:60000});return p}
 /* everything wrong with the things of one page of tiles */
 const look=async([X,Z,shift])=>{
  while(!StreetPlace.nodes)await new Promise(r=>setTimeout(r,100));
  await Geography.near(X,Z);const u=Math.floor(X/1024)*8,v=Math.floor(Z/1024)*8,n={tiles:0,items:0,inRoad:[],inWall:[],far:0,heads:0,signals:0,dark:[],names:0,nameless:[],recorded:0,poles:0,ms:0},T=Survey.data.tiles;
  if(shift){
   const [dx,dz]=shift,move=p=>p.map(([a,b])=>[a+dx,b+dz]);
   for(const k in T){const t=T[k];t.pave=(t.pave||[]).map(q=>q.map(move));t.s=t.s.map(r=>[r[0],move(r[1]),...r.slice(2)])}
   for(const r of Geography.graph.street)r[6]=move(r[6]);StreetPlace.index()
  }
  const own=new Set(['sign','head','headplate','arm','mastarm','ped','button','wire','woodarm','can']);
  for(let i=u;i<u+8;i++)for(let j=v;j<v+8;j++){
   if(!T[tkey(i,j)])continue;while(!StreetPlace.ready(i,j))await new Promise(r=>setTimeout(r,30));
   const t0=performance.now(),items=StreetPlace.place(i,j);n.ms=Math.max(n.ms,performance.now()-t0);const R=StreetPlace.roadside(i,j);n.tiles++;n.items+=items.length;n.recorded+=StreetPlace.recorded(i,j).length;
   for(const [k,x,z] of items)if(!own.has(k)){n.poles++;const q=R.kerb(x,z);if(q&&q.d<.15)n.inRoad.push([k,+x.toFixed(1),+z.toFixed(1),+q.d.toFixed(2)]);if(R.taken(x,z,.05))n.inWall.push([k,+x.toFixed(1),+z.toFixed(1)]);if(k!=='alley'&&!(q&&q.d<1.8))n.far++}
   for(const o of StreetPlace.nodes.values())if(Math.floor(o.x/128)===i&&Math.floor(o.z/128)===j&&o.legs.length>2){
    const by=(k,r)=>items.filter(q=>k(q)&&Math.hypot(q[1]-o.x,q[2]-o.z)<r),names=new Set(o.legs.map(l=>l.name));
    if(o.type==='signal'){n.signals++;const h=by(q=>q[0].startsWith('head'),45);n.heads+=h.length;if(o.legs.some(l=>l.in&&!h.some(q=>Math.sin(q[3])*l.x+Math.cos(q[3])*l.z>.85)))n.dark.push([...names].join(' / '))}
    if(names.size>1){n.names++;if([...names].slice(0,3).some(m=>!by(q=>q[4].t?.startsWith('name|'+m+'|'),45).length))n.nameless.push([...names].join(' / '))}
   }
  }
  return n
 };
 const parts={
  async city(){
   const p=await open('&nostreet');await p.evaluate(()=>StreetPlace.load());let bad=0,all={tiles:0,items:0,poles:0,recorded:0,signals:0,names:0,heads:0},dark=0,nameless=0,ms=0;
   for(const s of half===undefined?SPOTS:SPOTS.filter((_,i)=>i%3===half)){const n=await p.evaluate(look,s);for(const k in all)all[k]+=n[k];ms=Math.max(ms,n.ms);dark+=n.dark.length;nameless+=n.nameless.length;bad+=n.inRoad.length+n.inWall.length;console.log(s.join(),n.items,'things; in a road',n.inRoad.length,n.inRoad.slice(0,4).join(' '),'; in a wall or on tracks',n.inWall.length,n.inWall.slice(0,4).join(' '),'; signals',n.signals,'missing a side',n.dark.length,n.dark.slice(0,4).join(', '),'; names',n.names,'missing',n.nameless.length,n.nameless.slice(0,3).join(', '))}
   console.log(all,'slowest tile',Math.round(ms),'ms');assert.equal(bad,0);assert(dark<=all.signals*.03,'signals missing a side: '+dark);assert(nameless<=all.names*.03,'junctions without their names: '+nameless);
   const clash=await p.evaluate(()=>{let n=0;for(let t=0;t<120;t+=.25){const [a,b]=[{g:0},{g:1}].map(o=>[StreetDetails.light(o,t),StreetDetails.walk(o,t)]);if(a[0]!=='red'&&b[0]!=='red'||a[1]&&b[0]!=='red'||b[1]&&a[0]!=='red')n++}return n});assert.equal(clash,0)
  },
  async move(){
   const p=await open('&nostreet');await p.evaluate(()=>StreetPlace.load());
   const a=await p.evaluate(look,SPOTS[1]),c=await p.evaluate(look,[...SPOTS[1],[6,-4]]);
   for(const [k,n] of [['before',a],['roads moved 7 m',c]])console.log(k,{poles:n.poles,inRoad:n.inRoad.length,inWall:n.inWall.length,awayFromKerb:n.far,signals:n.signals,missing:n.dark.length,nameless:n.nameless.length});
   assert.equal(c.inRoad.length+c.inWall.length+c.far,0);assert(c.poles>a.poles*.6)
  },
  async cost(){
   const R=[];for(const q of ['&nostreet','']){const p=await open(q);if(!q)await p.waitForFunction(()=>StreetDetails.cells.size>20,null,{timeout:40000});await p.waitForTimeout(4000);
    R.push(await p.evaluate(async()=>{
     const GL=$('gl').getContext('webgl2');let calls=0,tris=0;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=GL[k].bind(GL);GL[k]=(...a)=>{calls++;tris+=(k.startsWith('drawE')?a[1]:a[2])/3*(k==='drawElementsInstanced'?a[4]:k==='drawArraysInstanced'?a[3]:1);return f(...a)}}
     const next=()=>new Promise(requestAnimationFrame);await next();calls=tris=0;const t=performance.now();for(let i=0;i<24;i++)await next();
     const solid=[...StreetDetails.cells.values()].flatMap(c=>c.items).filter(i=>i[0]==='post13'||i[0]==='post').sort((a,b)=>Math.hypot(a[1]-Game.P.x,a[2]-Game.P.z)-Math.hypot(b[1]-Game.P.x,b[2]-Game.P.z))[0];
     let fill=0;if(solid){const s=performance.now();for(let i=0;i<5;i++){StreetDetails.refresh();StreetDetails.update()}fill=(performance.now()-s)/5}
     return {calls:Math.round(calls/24),tris:Math.round(tris/24),ms:Math.round((performance.now()-t)/24),refill:+fill.toFixed(1),solid:solid?!!collide({x:solid[1],y:solid[5]+.5,z:solid[2]},.3):null}}));await p.close()}
   console.log('without',R[0],'with',R[1]);assert(R[1].solid)
  }
 };
 for(const k in parts)if(!only||only===k)await parts[k]();
 assert.deepEqual(errors,[]);console.log('passed',only||'all');await b.close()
})().catch(e=>{console.error(e);process.exit(1)});
