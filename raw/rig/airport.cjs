/* The airport's public side, by real moves: from each platform of the four
   stations to the nearest terminal door on both sides of the line, under a
   pedestrian bridge and into a garage. Then: does the airport leave the trains
   room? Serve the repository on 8172 first. A walk that fails is tried again
   with ?noairport, so an old obstacle is told from a new one. */
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});let bad=0;const t0=Date.now();
 const say=(ok,...a)=>{if(!ok)bad++;console.log(ok?'ok ':'BAD',...a)};
 const open=async q=>{
  const p=await b.newPage({viewport:{width:160,height:100}});p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
  await p.goto('http://127.0.0.1:8172/'+q);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street',null,{timeout:90000});
  await p.evaluate(()=>{
   window.requestAnimationFrame=()=>0;
   window.settle=async(x,z)=>{const f={x,y:8,z};await Rebuild.eye([x,30,z],[x+1,1,z]);for(let k=0;k<200;k++)Rebuild.streamTest(f);for(let k=0;k<600;k++)Models.update(Rebuild.tiles,f,true);Stations.stream(f,true);Rails.stream(f,true);if(Airport.ready)Airport.stream(f,true)};
   /* best-first search over half-metre steps; every step is a real move */
   window.walk=(from,to,near=1.6,max=60000)=>{
    const S=.5,P=Game.P,key=(x,z,y)=>Math.round(x/S)+','+Math.round(z/S)+','+Math.round(y/1.2),far=(x,z)=>Math.hypot(x-to[0],z-to[1]);
    const seen=new Set([key(...from)]),B=[];let lo=1e9,n=0,best=1e9,at=from;const push=c=>{const d=Math.floor(far(c[0],c[1])*2+c[3]*.7);(B[d]??=[]).push(c);if(d<lo)lo=d};push([from[0],from[1],from[2],0,from[3]||null]);
    while(n<max){while(lo<B.length&&!B[lo]?.length)lo++;if(lo>=B.length)break;const [x,z,y,g,st]=B[lo].pop();n++;const d=far(x,z);if(d<best){best=d;at=[x,z,y]}if(d<near)return {ok:true,steps:g,n,at};
     for(let a=0;a<8;a++){const dx=[S,-S,0,0,S,S,-S,-S][a],dz=[0,0,S,-S,S,-S,S,-S][a];if(seen.has(key(x+dx,z+dz,y)))continue;
      P.x=x;P.z=z;P.y=y;Stations.on=st;let ok=true;for(let h=0;h<2&&ok;h++)ok=Rebuild.move(dx/2,dz/2)!==false;if(Math.hypot(P.x-x-dx,P.z-z-dz)>.1)continue;
      const k=key(P.x,P.z,P.y);if(!seen.has(k)){seen.add(k);push([P.x,P.z,P.y,g+1,Stations.on])}}}
    return {ok:false,n,best:+best.toFixed(1),at:at.slice(0,3).map(v=>+v.toFixed(1))}};
   window.stops=()=>Stations.list.filter(s=>/^Airport/.test(s.n)&&s.P.length).flatMap(s=>s.P.map((p,k)=>{const c=p.c[p.c.length>>1];return {n:s.n,k,x:c[0],z:c[1],y:c[2]+p.up,i:Stations.list.indexOf(s)}}))
  });return p};
 const trip=([s,to])=>(async()=>{await settle(s.x,s.z);const f=Stations.floor(s.x,s.z,s.y,1);if(!f)return {ok:false,why:'no floor'};return walk([s.x,s.z,f.y,Stations.list[s.i]],to)})();
 try{
  const p=await open('');say(await p.evaluate(()=>Airport.ready),'airport loaded');
  const list=await p.evaluate(async()=>{const L=stops();for(const s of L){await settle(s.x,s.z);s.to=['departures','arrivals'].map(side=>Airport.doors.filter(d=>d[2]===side).sort((a,b)=>Math.hypot(a[0]-s.x,a[1]-s.z)-Math.hypot(b[0]-s.x,b[1]-s.z))[0])}return L});
  const left=await p.evaluate(()=>{let plain=0,all=0;for(const D of Object.values(Survey.data.tiles))for(const b of D.b||[]){if(b[3]===9030&&D.phl)plain++;if(/^phl/.test(b[3]))all++}return [plain,all]});
  say(!left[0]&&left[1]>50,'plain terminal blocks left',left[0],'· airport buildings',left[1]);
  let old;
  for(const s of list)for(const to of s.to){
   if(!to){say(false,s.n,'platform',s.k,'no door found');continue}
   const r=await p.evaluate(trip,[s,to]),name=`${s.n}, platform ${s.k} to ${to[2]} ${to[3]} (${to.slice(0,2).map(Math.round)})`;
   if(r.ok){say(true,name,Math.round(r.steps/2)+' m');continue}
   old??=await open('?noairport');const o=await old.evaluate(trip,[s,to]);if(!o.ok&&r.n>50)console.log('old',name,'not walked, and not without the airport either',JSON.stringify(r),JSON.stringify(o));else say(false,name,'stuck',JSON.stringify(r),o.ok?'but free without the airport':'never moved')
  }
  if(old)await old.close();
  // Under a bridge along the road, and into a garage
  const under=await p.evaluate(async()=>{const s=Airport.data.b.find(q=>q.s==='bridge'&&q.y&&Math.hypot(q.x+7189,q.z-8530)<12);await settle(s.x,s.z);const a=[-7214,8539],c=[-7166,8526];return walk([...a,Rebuild.surface(...a)],c)});
  say(under.ok,'under the A-East link',JSON.stringify(under));
  const garage=await p.evaluate(async()=>{let out=null;for(const s of Airport.data.b.filter(q=>q.s==='garage')){const R=s.r[0];for(let i=0;i<R.length;i++){const u=R[i],v=R[(i+1)%R.length],l=Math.hypot(v[0]-u[0],v[1]-u[1]);if(l<25)continue;const n=[(v[1]-u[1])/l*s.turn,-(v[0]-u[0])/l*s.turn],m=[(u[0]+v[0])/2,(u[1]+v[1])/2],a=[m[0]+n[0]*4,m[1]+n[1]*4],c=[m[0]-n[0]*10,m[1]-n[1]*10];await settle(...m);const r=walk([...a,Rebuild.surface(...a)],c,1.6,4000);out={garage:s.n,...r};if(r.ok)return out}}return out});
  say(garage.ok,'into a garage',JSON.stringify(garage));
  // Room for trains: the space a car fills, .2 m wider, and up to 3.8 m over the floor for what is on its roof
  const rail=await p.evaluate(async()=>{
   const C=new Map(),seen=new Set(),out=[],T=T3,ray=new T.Raycaster();let n=0;
   for(const q of Trains.plans)for(let r=0;r<q.runs.length;r++)for(let s=20;s<q.runs[r].L-20;s+=6){const c=Trains.pose(q,{r,s},0);if(c.x<-7700||c.x>-6200||c.z<7900||c.z>8750)continue;const k=[c.x,c.y,c.z].map(v=>Math.round(v/4)).join();if(seen.has(k))continue;seen.add(k);const j=Math.floor(c.x/200)+','+Math.floor(c.z/200);(C.get(j)||C.set(j,[]).get(j)).push([c,q.spec.W/2+.2])}
   for(const L of C.values()){
    const m=L[L.length>>1][0];await settle(m.x,m.z);W.scene.updateMatrixWorld();const list=[];W.scene.traverseVisible(o=>{if(o.isMesh&&/^(phl|Airport|Aircraft)/.test(o.name+'')||o.isMesh&&/^Airport/.test(o.parent?.name||''))list.push(o)});if(!list.length)out.push('nothing drawn');
    // faces are one-sided, so look along each line from both ends
    const hit=(a,d,f)=>{for(const [A,D] of[[a,d],[a.clone().addScaledVector(d,f),d.clone().negate()]]){ray.set(A,D);ray.near=0;ray.far=f;ray.camera=W.cam;const h=ray.intersectObjects(list,false)[0];if(h)return h}};
    for(const [c,w] of L){n++;const co=Math.cos(c.yaw),si=Math.sin(c.yaw);let h;
     for(const u of[-w,0,w])h??=hit(new T.Vector3(c.x+u*co,c.y+.25,c.z-u*si),new T.Vector3(0,1,0),3.55);
     for(const u of[-w,0,w])for(const y of[.4,2,3.7])h??=hit(new T.Vector3(c.x+u*co+si*3,c.y+y,c.z-u*si+co*3),new T.Vector3(-si,0,-co),6);
     for(const y of[.4,2,3.7])h??=hit(new T.Vector3(c.x-w*co,c.y+y,c.z+w*si),new T.Vector3(co,0,-si),2*w);
     if(h)out.push([c.x,c.y,c.z,h.point.y-c.y].map(v=>+v.toFixed(1)).join(' ')+' '+h.object.name)}}
   return {n,out}});
  say(!rail.out.length&&rail.n>100,'looked at',rail.n,'places on the tracks,',rail.out.length,'too close',rail.out.join('; '));
  say(!p.errors.length,'page errors',p.errors.length,p.errors.join('; '));
  console.log(bad?bad+' failed':'Airport passed',Math.round((Date.now()-t0)/1000)+' s');if(bad)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
