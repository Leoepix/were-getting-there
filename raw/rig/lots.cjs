/* Finds room for the first game's places on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/lots.cjs [PORT] [homes|cars] [ID,ID]
   cars:  an empty, level stretch of parking lot for every dealer and body shop (LOTS in js/motor-city.js)
   homes: a real building near every home's address that its floor plan fits into (SITES in js/home-city.js)
   Prints x, z and the way the front faces. Look at the spot before you keep it. */
const {chromium}=require('playwright'),[,,port=8172,what='homes',ids='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:640,height:360}}),url=`http://127.0.0.1:${port}/`;p.on('pageerror',e=>console.log('!!',e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>String(f).includes('GunPerks.clock')?0:raf(f)});
  await p.goto(url+'?noparks');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
  const list=await p.evaluate(what=>what==='homes'?Object.keys(HOMES):[...DEALERS,...BODYSHOPS].map(d=>d.id),what);
  for(const id of list){
   if(ids&&!ids.split(',').includes(id))continue;
   const o=await p.evaluate(async([what,id])=>{
    const inside=(r,x,z)=>{let h=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))h=!h}return h};
    if(id==='charlie')HOMES.charlie.ll=[40.0541,-75.3247];const D=what==='homes'?HOMES[id]:[...DEALERS,...BODYSHOPS].find(d=>d.id===id),[X,Z]=CityScale.project(...D.ll),R=what==='homes'?(D.estate?1100:700):900,L=[];
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)await Geography.near(X+i*R*.9,Z+j*R*.9);
    for(let i=Math.floor((X-R)/128);i<=Math.floor((X+R)/128);i++)for(let j=Math.floor((Z-R)/128);j<=Math.floor((Z+R)/128);j++)for(const q of Survey.data.tiles[tkey(i,j)]?.b||[])L.push(q);
    const box=L.map(q=>{const r=q[1][0],a=r.map(p=>p[0]),b=r.map(p=>p[1]);return[Math.min(...a),Math.min(...b),Math.max(...a),Math.max(...b)]});
    let near=null;const other=(x,z,me)=>{for(const k of near||L.keys()){const e=box[k];if(k!==me&&x>e[0]&&x<e[2]&&z>e[1]&&z<e[3]&&L[k][1].reduce((h,r)=>h!==inside(r,x,z),false))return true}return false};
    const at=(x,z,a,u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)];let best=null;
    if(what==='homes'){
     const {w,d}=D,need=D.fy+D.h+.3,shop=k=>{const f=L[k][3],u=Survey.data.uses[f];if(id==='ken')return false;if(ShopNames.has(f))return true;return typeof f==='string'?(D.tower?/civic|church|school|culture|hospital/.test(u?.[0]):u?.[1]?.[0]!=='~'):id==='chest'?u?.[0]!=='house':!/house|unknown|mixed|apartment/.test(u?.[0]||'unknown')}; // a family home isn't a pharmacy
     const far=k=>Math.hypot((box[k][0]+box[k][2])/2-X,(box[k][1]+box[k][3])/2-Z),t0=performance.now();
     for(const k of [...L.keys()].sort((a,b)=>far(a)-far(b))){
      if(shop(k))continue;const [h,rings,sides]=L[k],r=rings[0],e=box[k];if(best&&(far(k)-60)/60>best.c||performance.now()-t0>25000)break;if(h<need||h>need+(D.tower&&D.fy>20?140:D.fy>5?25:11)||Math.hypot((e[0]+e[2])/2-X,(e[1]+e[3])/2-Z)>R)continue;
      near=[...L.keys()].filter(j=>box[j][0]<e[2]+9&&box[j][2]>e[0]-9&&box[j][1]<e[3]+9&&box[j][3]>e[1]-9);
      for(let i=0;i<r.length;i++){
       const p=r[i],q=r[(i+1)%r.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(!sides?.[i]||l<w*.55)continue;
       for(const f of[.5,.35,.65]){const mx=p[0]+(q[0]-p[0])*f,mz=p[1]+(q[1]-p[1])*f;let a=Math.atan2(q[1]-p[1],-(q[0]-p[0]));{const t=at(mx,mz,a,0,.5);if(inside(r,...t))a+=Math.PI}
        const dist=Math.hypot(mx-X,mz-Z);if(best&&dist/60>=best.c)continue;let out=0,n=0,bad=0,lo=1e9,hi=-1e9;
        for(let u=0;u<=6;u++)for(let v=0;v<=6;v++){const [x,z]=at(mx,mz,a,(u/6-.5)*(w-.3),-.15-v/6*(d-.3));if(!inside(r,x,z))out++}if(best&&dist/60+out/49*(D.estate||id==='chest'?7:14)>=best.c)continue;out=0;
        for(let u=0;u<=6;u++)for(let v=0;v<=6;v++){const [x,z]=at(mx,mz,a,(u/6-.5)*(w-.3),-.15-v/6*(d-.3));n++;if(!inside(r,x,z))out++;if(other(x,z,k))bad++;const s=Rebuild.surface(x,z);if(Number.isFinite(s)){lo=Math.min(lo,s);hi=Math.max(hi,s)}}
        // clear in front: a step out of the door, and what you look at
        for(const v of[1,3,6])for(const u of[-w/3,w/3]){const t=at(mx,mz,a,u,v);if(other(...t,-1))bad+=2}
        const area=(e[2]-e[0])*(e[3]-e[1]),c=dist/60+out/n*(D.estate||id==='chest'?7:14)+bad*1.5+Math.max(0,hi-lo-1)*2+Math.max(0,area/(w*d)-3)*.3*(D.tower?0:1);
        if(!best||c<best.c)best={c:+c.toFixed(2),x:+mx.toFixed(2),z:+mz.toFixed(2),a:+a.toFixed(4),far:Math.round(dist),out:+(out/n).toFixed(2),bad,slope:+(hi-lo).toFixed(2),h:+h.toFixed(1),street:Rebuild.nearestStreet(mx,mz)?.[0],fid:L[k][3],use:Survey.data.uses[L[k][3]]}
       }}}
    }else{
     const [w,d]=what&&DEALERS.includes(D)?[31,15]:[13,11],ok=/^(lot|stall|yard|apron|town|lawn|rough|earth|drive)$/;
     for(let gx=-R;gx<=R;gx+=8)for(let gz=-R;gz<=R;gz+=8){
      const x=X+gx,z=Z+gz,dist=Math.hypot(gx,gz);if(dist>R||best&&dist/60>best.c)continue;const g=GroundCover.at(x,z);if(!/^(lot|stall|yard)$/.test(g||''))continue;
      const n=Rebuild.nearestStreet(x,z);if(!n)continue;const l=Math.hypot(n[1]-x,n[2]-z);if(l>45||l<5)continue;
      for(const a of[Math.atan2(n[1]-x,n[2]-z)]){let bad=0,lo=1e9,hi=-1e9;
       for(let u=-1;u<=1.01;u+=.2)for(let v=0;v<=1.01;v+=.25){const t=at(x,z,a,u*(w/2+1),1-v*(d+2)),c=GroundCover.at(...t);if(!ok.test(c||''))bad++;else if(!/lot|stall|yard/.test(c))bad+=.25;if(other(...t,-1))bad+=5;const s=Rebuild.surface(...t);lo=Math.min(lo,s);hi=Math.max(hi,s)}
       const c=dist/60+bad*.8+(hi-lo)*9+l/30;if(!best||c<best.c)best={c:+c.toFixed(2),x:+x.toFixed(1),z:+z.toFixed(1),a:+a.toFixed(3),far:Math.round(dist),bad,slope:+(hi-lo).toFixed(2),street:n[0],to:Math.round(l)}}
     }
    }
    return best},[what,id]);
   console.log(id,JSON.stringify(o))
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
