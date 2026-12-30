/* Checks past the city line.   node raw/rig/suburb-check.cjs decks|walk|time [count]
   decks  room between every sampled bridge and the road or ground below it, and ribbons under the ground
   walk   walks along random suburban streets, 150 m each, and says where it stops
   time   how long pages and tiles take, past the line and in the city */
const {chromium}=require('playwright');
(async()=>{
 const what=process.argv[2]||'walk',count=+process.argv[3]||100,url='http://127.0.0.1:'+(process.env.PORT||8172)+'/';
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:200,height:120}});p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.goto(url);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});
  await p.evaluate(()=>{window.requestAnimationFrame=()=>0;let s=7;window.dice=()=>(s=(s*16807)%2147483647)/2147483647});
  if(what==='time'){
   const r=await p.evaluate(async()=>{
    const out={},city=[[0,0],[2500,-4000],[-3000,3000],[6000,-9000]],land=[[-9500,-1500],[-15000,-5000],[-17000,-20000],[-13000,6000]],q=a=>{a.sort((x,y)=>x-y);return a.length+' median '+a[a.length>>1]?.toFixed(0)+' 90% '+a[Math.floor(a.length*.9)]?.toFixed(0)+' worst '+a.at(-1)?.toFixed(0)};
    for(const [name,places] of [['city',city],['suburbs',land]]){
     const block=[],tile=[];
     for(const [x,z] of places){
      // longest time the page is held while nine pages arrive
      let last=performance.now(),on=true;const c=new MessageChannel();c.port1.onmessage=()=>{const t=performance.now();block.push(t-last);last=t;if(on)c.port2.postMessage(0)};c.port2.postMessage(0);
      await Geography.near(x,z);on=false;
      for(let i=0;i<40;i++){const t=performance.now();Rebuild.streamTest({x,y:0,z});tile.push(performance.now()-t)}
     }
     // and while someone crosses from page to page
     const step=[];
     for(const [x,z] of places)for(let n=1;n<4;n++){
      let last=performance.now(),on=true,top=0;const c=new MessageChannel();c.port1.onmessage=()=>{const t=performance.now();top=Math.max(top,t-last);last=t;if(on)c.port2.postMessage(0)};c.port2.postMessage(0);
      await Geography.near(x+(name==='city'?1:-1)*1024*n*.6,z);on=false;await new Promise(r=>setTimeout(r,5));step.push(top)
     }
     out[name]={held:q(block.filter(t=>t>4)),crossing:q(step),tile:q(tile)}
    }
    return out
   });console.log(JSON.stringify(r,null,1))
  }else{
   const r=await p.evaluate(async([what,count])=>{
    const pages=Suburbs.index.pages,P=Game.P,out=[];
    while(out.length<count){
     const [u,v]=pages[Math.floor(dice()*pages.length)],x=u*1024+512,z=v*1024+512;await Geography.near(x,z);const g=Suburbs.resident.get(u+'_'+v);if(!g)continue;
     if(what==='walk'){
      const S=[];for(const t of Object.values(g.tiles))for(const s of t.s)if(s[0]<5&&s[1].length>1)S.push(s[1]);if(!S.length)continue;
      // follow the street, taking the next piece at its end
      let p=S[Math.floor(dice()*S.length)].slice(),go=0,stop='',k=1;const f={x:p[0][0],y:0,z:p[0][1]};for(let i=0;i<14;i++)Rebuild.streamTest(f);
      const h0=HighwayPhase.floor(p[0][0],p[0][1],Rebuild.surface(p[0][0],p[0][1]));Object.assign(P,{x:p[0][0],z:p[0][1]});P.y=h0??Rebuild.surface(P.x,P.z);
      while(go<150&&k<p.length){
       const [tx,tz]=p[k],d=Math.hypot(tx-P.x,tz-P.z);if(d<.4){k++;continue}
       const a=[P.x,P.z],s=Math.min(.3,d);Rebuild.move((tx-P.x)/d*s,(tz-P.z)/d*s);const m=Math.hypot(P.x-a[0],P.z-a[1]);go+=m;
       if(m<.02){const X=P.x+(tx-a[0])/d*.5,Z=P.z+(tz-a[1])/d*.5;stop='at '+P.x.toFixed(0)+','+P.z.toFixed(0)+' y '+P.y.toFixed(2)+' ahead '+Rebuild.surface(X,Z).toFixed(2)+' deck '+[-2,0,2,5].map(o=>HighwayPhase.floor(X,Z,P.y+o)?.toFixed(2)).join('/');break}
       if(Math.hypot(P.x-f.x,P.z-f.z)>60){f.x=P.x;f.z=P.z;for(let i=0;i<6;i++)Rebuild.streamTest(f)}
      }
      out.push([Math.round(go),stop])
     }else{
      const W=[];for(const t of Object.values(g.tiles))for(const w of t.transit.way)W.push(w);if(!W.length)continue;
      for(let n=0;n<8;n++){
       const w=W[Math.floor(dice()*W.length)],X=(w[0][0]+w[1][0])/2,Z=(w[0][2]+w[1][2])/2,y=(w[0][1]+w[1][1])/2,L=Math.hypot(w[1][0]-w[0][0],w[1][2]-w[0][2])||1,ox=-(w[1][2]-w[0][2])/L,oz=(w[1][0]-w[0][0])/L;
       let gap=1e9;for(const o of [-.5,0,.5])gap=Math.min(gap,y-Rebuild.surface(X+ox*w[2]*o,Z+oz*w[2]*o));out.push([+gap.toFixed(2),(w[7]||'deck')+' '+w[5]+' '+X.toFixed(0)+','+Z.toFixed(0)])
      }
     }
    }
    return out
   },[what,count]);
   if(what==='walk'){const bad=r.filter(a=>a[1]);console.log(r.length,'streets walked;',bad.length,'stops');for(const a of bad)console.log(a.join(' m '))}
   else{const bad=r.filter(a=>a[0]<-.05).sort((a,b)=>a[0]-b[0]);console.log(r.length,'ribbons;',bad.length,'under the ground');for(const a of bad.slice(0,25))console.log(a.join('  '))}
  }
 }finally{await b.close()}
})()
