/* Does anything drawn stand in the way of a train? Looks along every track the
   services use, a stretch at a time, with rays through the space a car fills.
   Serve the repository on 8172 first. PART=0/4 checks a quarter, EAST=4200 only
   what lies east of that x (PATCO in New Jersey). */
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:160,height:100}});p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
  await p.goto('http://127.0.0.1:8172/');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});
  const [part,of]=(process.env.PART||'0/1').split('/').map(Number);
  const n=await p.evaluate(east=>{
   // Unique places along all plans, 8 m apart, in blocks of 256 m.
   const cells=new Map(),seen=new Set();
   // A train turning back stops half a metre short of the end of its track.
   for(const q of Trains.plans){const e=(q.cars-1)/2*q.pitch,stop=q.pitch/2+.5-e;for(let r=0;r<q.runs.length;r++){const L=q.runs[r].L,near=q.sv.ends[q.two&&!r?1:0],far=q.sv.ends[q.two&&r?1:0],lo=near==='turn'?stop:20,hi=far==='turn'?L-stop-2*e:L-20;for(let s=20-8*Math.floor((20-lo)/8);s<hi;s+=8){const c=Trains.pose(q,{r,s},0),k=[c.x,c.y,c.z].map(v=>Math.round(v/5)).join();if(seen.has(k))continue;seen.add(k);const j=Math.floor(c.x/256)+','+Math.floor(c.z/256);if(!cells.has(j))cells.set(j,[]);cells.get(j).push({x:c.x,y:c.y,z:c.z,q,o:{r,s},id:q.id,w:q.spec.W/2,h:2.55})}}}
   window.__cells=[...cells.values()].filter(c=>c[0].x>east);return __cells.length},+(process.env.EAST||-1e9));
  let hits=0,pts=0;
  for(let i=part;i<n;i+=of){
   const r=await p.evaluate(async i=>{
    const C=__cells[i],m=C[C.length>>1];await Rebuild.eye([m.x,m.y+30,m.z],[m.x+1,m.y,m.z+1]);Stations.stream(m,true);Rails.stream?.(m,true);
    // Where the car stands now that street and bridges are drawn: trolleys ride on the street.
    for(const c of C)Object.assign(c,Trains.pose(c.q,c.o,0));
    const T=T3,ray=new T.Raycaster(),list=[],out=[];
    W.scene.updateMatrixWorld();W.scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry.attributes.position||o.material?.depthWrite===false)return;for(let q=o;q;q=q.parent)if(/^(Railway|Trains?|Train car|Sky)/.test(q.name||''))return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();list.push(o)});
    for(const c of C){
     const co=Math.cos(c.yaw),si=Math.sin(c.yaw);let bad=null;
     for(const u of[-c.w+.1,0,c.w-.1]){
      const a=new T.Vector3(c.x+u*co,c.y+.25,c.z-u*si);ray.set(a,new T.Vector3(0,1,0));ray.near=0;ray.far=c.h-.25;ray.camera=W.cam;
      const h=ray.intersectObjects(list,false)[0];if(h){bad=[+(h.distance+.25).toFixed(2),h.object.name||h.object.parent?.name||h.object.material?.name||'#'+(h.object.material?.color?.getHexString?.()??''),u>0?'right':u<0?'left':'middle'];break}
     }
     if(!bad)for(const [u,y] of[[-c.w+.12,.4],[c.w-.12,.4],[0,1.9]]){
      const a=new T.Vector3(c.x+u*co+si*4,c.y+y,c.z-u*si+co*4);ray.set(a,new T.Vector3(-si,0,-co));ray.near=0;ray.far=8;const h=ray.intersectObjects(list,false)[0];
      if(h){bad=['across',h.object.name||h.object.parent?.name||h.object.material?.name||'#'+(h.object.material?.color?.getHexString?.()??''),y];break}
     }
     if(bad)out.push([c.id,Math.round(c.x),+c.y.toFixed(1),Math.round(c.z),...bad])
    }
    return {n:C.length,out}
   },i);
   pts+=r.n;hits+=r.out.length;for(const o of r.out)console.log(o.join(' '))
  }
  console.log('looked at',pts,'places,',hits,'blocked')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
