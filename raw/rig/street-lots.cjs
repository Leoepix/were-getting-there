/* Finds where heists, tow lots and traffic jams fit on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/street-lots.cjs [PORT] [banks|tow|jams] [ID,ID] [loose]
   banks: a real building near the address that the bank hall (28.8 x 41.4 m) fits into, with 15 m of straight front (SITES in js/heist-city.js)
   tow:   an empty, level 13 x 10 m of parking lot or yard (TOW in js/street-work.js)
   jams:  a real crossing with room for a dozen cars and no trolley tracks (JAM in js/street-work.js)
   loose: further away and less picky.
   Prints x, z, the way the front faces and how good it is. Look at the spot before you keep it. */
const {chromium}=require('playwright'),[,,port=8172,what='banks',ids='',loose='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:640,height:360}}),url=`http://127.0.0.1:${port}/`;p.on('pageerror',e=>console.log('!!',e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>String(f).includes('GunPerks.clock')?0:raf(f)});
  await p.goto(url+'?noparks');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
  const list=await p.evaluate(w=>w==='banks'?Object.keys(BANKS):(w==='tow'?LOTS:JAMS).map(l=>l.id),what);
  for(const id of list){
   if(ids&&!ids.split(',').includes(String(id)))continue;
   const o=await p.evaluate(async([what,id,loose])=>{
    const inside=(r,x,z)=>{let h=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))h=!h}return h};
    const D=what==='banks'?BANKS[id]:(what==='tow'?LOTS:JAMS)[id],[X,Z]=CityScale.project(...D.ll),R=what==='jams'?loose?900:300:loose?1500:900,L=[],top=[];
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)await Geography.near(X+i*R*.9,Z+j*R*.9);
    const keep=q=>{top.push(q);top.sort((a,b)=>a.c-b.c);if(top.length>3)top.pop()};
    if(what==='jams'){
     await Rebuild.go({n:'j',x:X,z:Z,street:1});
     for(const n of StreetPlace.nodes.values()){const d=Math.hypot(n.x-X,n.z-Z);if(d>R||n.legs.length<4||new Set(n.legs.map(l=>l.name)).size<2)continue;const v=Meets.venue(n);if(!v)continue;
      let a=0,w=0;for(let k=0;k<24;k++){const t=k*Math.PI/24;let m=0;for(const s of[-1,1])for(let r=2;r<30;r+=2)if(Walkways.road(n.x+Math.sin(t)*r*s,n.z+Math.cos(t)*r*s))m++;else break;if(m>w){w=m;a=t}}
      keep({c:+(d/60-v.R/4).toFixed(2),x:+n.x.toFixed(1),z:+n.z.toFixed(1),a:+a.toFixed(3),R:v.R,far:Math.round(d),at:[...new Set(n.legs.map(l=>l.name))].join(' & ')})}
     return top
    }
    for(let i=Math.floor((X-R)/128);i<=Math.floor((X+R)/128);i++)for(let j=Math.floor((Z-R)/128);j<=Math.floor((Z+R)/128);j++)for(const q of Survey.data.tiles[tkey(i,j)]?.b||[])L.push(q);
    const box=L.map(q=>{const r=q[1][0],a=r.map(p=>p[0]),b=r.map(p=>p[1]);return[Math.min(...a),Math.min(...b),Math.max(...a),Math.max(...b)]});
    const other=(x,z,me,near)=>{for(const k of near||L.keys()){const e=box[k];if(k!==me&&x>e[0]&&x<e[2]&&z>e[1]&&z<e[3]&&inside(L[k][1][0],x,z))return true}return false};
    const at=(x,z,a,u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)];
    if(what==='banks'){
     const w=28.8,d=41.4;
     for(const k of L.keys()){
      const [h,rings,sides]=L[k],r=rings[0],e=box[k],f=L[k][3],use=Survey.data.uses[f]?.[0]||'unknown';
      if(h<(loose?4.5:6.6)||h>60||(e[2]-e[0])*(e[3]-e[1])<900||!loose&&ShopNames.has(f)||/house|church|school|hospital|culture|civic/.test(use))continue;
      const near=[...L.keys()].filter(j=>box[j][0]<e[2]+12&&box[j][2]>e[0]-12&&box[j][1]<e[3]+12&&box[j][3]>e[1]-12);
      for(let i=0;i<r.length;i++){
       const p=r[i],q=r[(i+1)%r.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<15.4)continue;
       for(const u0 of[.5,.3,.7]){if(l*Math.min(u0,1-u0)<7.7)continue;const mx=p[0]+(q[0]-p[0])*u0,mz=p[1]+(q[1]-p[1])*u0;let a=Math.atan2(q[1]-p[1],-(q[0]-p[0]));if(inside(r,...at(mx,mz,a,0,.5)))a+=Math.PI;
        const dist=Math.hypot(mx-X,mz-Z);if(dist>R)continue;let out=0,bad=0;
        for(let u=0;u<=8;u++)for(let v=0;v<=10;v++)if(!inside(r,...at(mx,mz,a,(u/8-.5)*w,-.2-v/10*d)))out++;if(out>(loose?34:22))continue;
        for(const v of[1,2.5,5])for(const u of[-7,-3,0,3,7])if(other(...at(mx,mz,a,u,v),-1,near))bad++;
        const s=Rebuild.nearestStreet(...at(mx,mz,a,0,6)),sd=s?Math.hypot(s[1]-mx,s[2]-mz):99,face=s?Math.cos(Math.atan2(s[1]-mx,s[2]-mz)-a):-1,walk=GroundCover.at(...at(mx,mz,a,0,2));let lo=1e9,hi=-1e9;for(const u of[-7.2,0,7.2]){const y=Rebuild.surface(...at(mx,mz,a,u,1));lo=Math.min(lo,y);hi=Math.max(hi,y)}
        if(face<.6||sd>32)continue;keep({c:+(dist/90+out/99*6+bad+Math.max(0,sd-12)/8+(hi-lo)*2+(walk==='walk'?0:1)).toFixed(2),x:+mx.toFixed(2),z:+mz.toFixed(2),a:+a.toFixed(4),far:Math.round(dist),out,bad,slope:+(hi-lo).toFixed(2),h:+h.toFixed(1),street:s[0],to:Math.round(sd),walk,use})
       }}}
     return top
    }
    const ok=/^(lot|stall|yard|apron|town|lawn|rough|earth|drive)$/;
    for(let gx=-R;gx<=R;gx+=8)for(let gz=-R;gz<=R;gz+=8){
     const x=X+gx,z=Z+gz,dist=Math.hypot(gx,gz);if(dist>R||top[2]&&dist/60>top[2].c)continue;if(!/^(lot|stall|yard)$/.test(GroundCover.at(x,z)||''))continue;
     const n=Rebuild.nearestStreet(x,z);if(!n)continue;const l=Math.hypot(n[1]-x,n[2]-z);if(l>35||l<6)continue;const a=Math.atan2(n[1]-x,n[2]-z);let bad=0,lo=1e9,hi=-1e9;
     for(let u=-1;u<=1.01;u+=.25)for(let v=0;v<=1.01;v+=.25){const t=at(x,z,a,u*7.5,3-v*14),c=GroundCover.at(...t);if(!ok.test(c||''))bad++;else if(!/lot|stall|yard/.test(c))bad+=.3;if(other(...t,-1))bad+=5;const s=Rebuild.surface(...t);lo=Math.min(lo,s);hi=Math.max(hi,s)}
     if(top.some(t=>Math.hypot(t.x-x,t.z-z)<40&&t.c<dist/60+bad*.8))continue;
     keep({c:+(dist/60+bad*.8+(hi-lo)*6+l/30).toFixed(2),x:+x.toFixed(1),z:+z.toFixed(1),a:+a.toFixed(3),far:Math.round(dist),bad:+bad.toFixed(1),slope:+(hi-lo).toFixed(2),street:n[0],to:Math.round(l)})}
    return top},[what,id,loose]).catch(e=>String(e.message).slice(0,300));
   console.log(id);for(const q of[].concat(o))console.log('  ',JSON.stringify(q))
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
