/* Lays the five street races on the lanes of map/traffic.bin and prints LANES for js/city-jobs.js.
     node raw/rig/races.cjs [PORT]      with "python3 play.py PORT" running
   Run it again when map/traffic.bin or map/traffic-outer.bin was made again. */
const {chromium}=require('playwright'),port=process.argv[2]||8172;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await (await b.newContext({viewport:{width:640,height:360}})).newPage();p.on('pageerror',e=>console.error(e.stack));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.goto(`http://127.0.0.1:${port}/?maponly&noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&CityTraffic.ready&&OuterMap.ready,null,{timeout:240000});
  console.log(await p.evaluate(()=>{
   const RE={kelly:/KELLY/i,col:/COLUMBUS|DELAWARE/i,broad:/BROAD/i,lanc:/LANCASTER/i,blvd:/ROOSEVELT/i},W={kelly:18,col:26,broad:24,lanc:18,blvd:48},V={kelly:1,col:.85,broad:.75,lanc:.8,blvd:.9};
   const names=new Map(Geography.graph.street.map(s=>[s[0],s[1]])),o={},out=[];
   for(const R of RACES){
    const raw=R.pts.map(q=>CityScale.project(...q)),G=[],note=[];
    raw.forEach(([x,z],i)=>{
     const [ax,az]=raw[Math.max(0,i-1)],[bx,bz]=raw[Math.min(raw.length-1,i+1)],l=Math.hypot(bx-ax,bz-az);let best=null,d0=1e9;
     for(const k of CityTraffic.near(x,z,320)){const e=CityTraffic.edge(k);if(e.f===1||e.f===2)continue;let n;for(let s=0;s<=e.L;s+=10){CityTraffic.at(e.lanes[0],s,o);const d=Math.hypot(o.x-x,o.z-z);if(d>=d0||(o.dx*(bx-ax)+o.dz*(bz-az))/l<.35)continue;n??=names.get(e.id>>1)||Rebuild.nearestStreet(o.x,o.z)[0];if(!RE[R.id].test(n))break;d0=d;best={x:o.x,z:o.z,a:o.a,e,s,n}}}
     note.push(best?best.n+' '+d0.toFixed(0):'NONE');G.push(best)
    });
    if(G.some(g=>!g)){out.push('// '+R.id+' '+note.join(', '));continue}
    let len=0;const legs=[];for(let i=1;i<G.length;i++){const s=Math.hypot(G[i].x-G[i-1].x,G[i].z-G[i-1].z),m=CityJobs.road(G[i-1].x,G[i-1].z,G[i].e,G[i].s,s*2+1500);legs.push(m===null?'none':(m/s).toFixed(2));len+=m??s*1.1}
    out.push(`  ${R.id}:{len:${Math.round(len)},w:${W[R.id]},v:${V[R.id]},a:${G[0].a.toFixed(2)},p:${JSON.stringify(G.map(g=>[Math.round(g.x),Math.round(g.z)]))}}, // ${note.join(', ')} | road against straight: ${legs.join(' ')}`)
   }
   return out.join('\n')
  }))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
