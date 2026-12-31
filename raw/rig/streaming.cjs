/* Does the map keep up with a fast car? Moves the free camera along a route at
   speed, in real time, through the game's own frame, and measures.
     node raw/rig/streaming.cjs [PORT] [broad|i95|west|all] [metres a second] [seconds]
   frame   ms of map work and game in a frame (nothing is drawn: a cloud browser has no graphics card)
   ground  metres to the nearest ground still missing ahead; the fog hides what is past about 450
   homes   metres to the nearest tile whose houses are still to come
   Fails when a frame's work often takes too long, or the ground runs out. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,which='all',speed=95,seconds=22]=process.argv;
const ROUTES={broad:[[-6,2812],[-143,-215],[1054,-6314]],i95:[[-300,5200],[1700,3900],[1950,-501],[2400,-1700],[4300,-3000],[7000,-5000]],west:[[-1529,-917],[-3000,-6500],[-5215,-7893],[-6797,-9207],[-11962,-13748]]};
const drive=async([W,speed,seconds])=>{
 const at=s=>{for(let i=1;i<W.length;i++){const [a,b]=W[i-1],[c,d]=W[i],L=Math.hypot(c-a,d-b);if(s<=L)return [a+(c-a)*s/L,b+(d-b)*s/L,Math.atan2(a-c,b-d)];s-=L}return null};
 const v=Rebuild.flight,ms=[],ground=[],homes=[],T=128,R=6;let d=0,last=performance.now(),holes=0;const t0=last;
 while(performance.now()-t0<seconds*1000){
  const now=performance.now();d+=speed*(now-last)/1000;last=now;const q=at(d);if(!q)break;
  [v.x,v.z,v.yaw]=q;v.y=(Rebuild.surface(v.x,v.z)||0)+12;
  const s=performance.now();window.step(s);ms.push(performance.now()-s);
  const i0=Math.floor(v.x/T),j0=Math.floor(v.z/T),X=-Math.sin(v.yaw),Z=-Math.cos(v.yaw);let g=999,h=999;
  for(let i=i0-R;i<=i0+R;i++)for(let j=j0-R;j<=j0+R;j++){
   const a=i*T+64-v.x,b=j*T+64-v.z,l=Math.hypot(a,b);if(l>90&&(a*X+b*Z)/l<.55)continue;
   const D=Survey.data.tiles[tkey(i,j)],t=Rebuild.tiles.get(tkey(i,j)),e=Math.max(0,l-64);
   if(!D){if(Geography.available.has((i>>3)+'_'+(j>>3)))g=Math.min(g,e)}else if(!t)g=Math.min(g,e);else if(t.pending)h=Math.min(h,e)
  }
  if(!Rebuild.tiles.has(tkey(i0,j0))&&Survey.data.tiles[tkey(i0,j0)])holes++;
  ground.push(g);homes.push(h);await new Promise(r=>setTimeout(r,Math.max(0,16.6-(performance.now()-now))))
 }
 const p=(l,f)=>Math.round(l.slice().sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*f))]*10)/10;
 return {metres:Math.round(d),frames:ms.length,frame:{median:p(ms,.5),p99:p(ms,.99),worst:p(ms,1),over33:ms.filter(m=>m>33).length},ground:{least:p(ground,0),median:p(ground,.5)},homes:{least:p(homes,0)},holes}
};
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  // One after the other: side by side they would slow each other down.
  for(const name of which==='all'?Object.keys(ROUTES):[which]){
   const W=ROUTES[name],p=await b.newPage({viewport:{width:320,height:200}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route(u=>!u.href.startsWith('http://127.0.0.1:'),r=>r.fulfill({body:''}));
   await p.goto(`http://127.0.0.1:${port}/?cam=${W[0][0]},25,${W[0][1]},0,-.1`);
   await p.waitForFunction(()=>typeof Rebuild!=='undefined'&&Rebuild.mode()==='freecam',null,{timeout:90000});
   await p.evaluate(()=>{renderFrame=()=>{};updateShadow=()=>{};window.requestAnimationFrame=f=>{window.step=f;return 1}});await p.waitForFunction(()=>window.step);
   const r=await p.evaluate(drive,[W,+speed,+seconds]);console.log(name,JSON.stringify(r));await p.close();
   assert.deepEqual(errors,[]);assert.equal(r.holes,0,'no ground under the car');
   assert(r.ground.least>380,'ground missing '+r.ground.least+' m ahead');assert(r.frame.p99<33,'frames too long')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)});
