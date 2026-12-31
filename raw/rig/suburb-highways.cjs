/* Walks the highways and ramps past the city line with the game's own movement.
     node raw/rig/suburb-highways.cjs [walks] [seed]     PORT defaults to 8172
   Each walk starts on a random ribbon and follows it for 250 m, over every
   joint and fork, in the middle of the road. It says where a walk stops and
   where the floor jumps by more than 25 cm in one 30 cm step. */
const {chromium}=require('playwright');
(async()=>{
 const count=+process.argv[2]||60,seed=+process.argv[3]||7,url='http://127.0.0.1:'+(process.env.PORT||8172)+'/';
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:200,height:120}});p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.goto(url);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});
  const r=await p.evaluate(async([count,seed])=>{
   window.requestAnimationFrame=()=>0;let s=seed;const dice=()=>(s=(s*16807)%2147483647)/2147483647,pages=Suburbs.index.pages,P=Game.P,out=[];let metres=0,tries=0;
   const key=q=>q[0].toFixed(2)+','+q[2].toFixed(2),mid=(e,y)=>[(e[0]+e[2])/2,y,(e[1]+e[3])/2];
   while(out.length<count&&tries++<count*30){
    const [u,v]=pages[Math.floor(dice()*pages.length)];if(!HighwayLand.has.has(u+'_'+v))continue;await Geography.near(u*1024+512,v*1024+512);
    const W=[],from=new Map();for(const id in Survey.data.tiles)for(const w of Survey.data.tiles[id].transit?.way||[])if(w.past){W.push(w);const k=key(w[0]);if(!from.has(k))from.set(k,[]);from.get(k).push(w)}
    const g=Suburbs.resident.get(u+'_'+v),mine=g?Object.values(g.tiles).flatMap(t=>t.transit.way.filter(w=>w.past)):[];if(!mine.length)continue;
    let w=mine[Math.floor(dice()*mine.length)],go=0,note='',top=0;const a=mid(w[8][0],w[0][1]),f={x:a[0],y:a[1],z:a[2]};for(let i=0;i<14;i++)Rebuild.streamTest(f);
    Object.assign(P,{x:a[0],z:a[2],y:a[1]+.075});
    while(w&&go<250&&!note){
     const [X,Y,Z]=mid(w[8][1],w[1][1]);let n=0;
     while(!note&&n++<400){
      const d=Math.hypot(X-P.x,Z-P.z);if(d<.31)break;const x=P.x,y=P.y,z=P.z,k=Math.min(.3,d);Rebuild.move((X-x)/d*k,(Z-z)/d*k);const m=Math.hypot(P.x-x,P.z-z),j=Math.abs(P.y-y);go+=m;top=Math.max(top,j);
      if(m<.02)note='stops';else if(j>.25)note='jumps '+j.toFixed(2);
      if(note)note+=' at '+P.x.toFixed(0)+','+P.z.toFixed(0)+' y '+P.y.toFixed(2)+' road '+w[1][1].toFixed(2)+' '+w[5]+' '+(w[7]||'deck');
      if(Math.hypot(P.x-f.x,P.z-f.z)>60){f.x=P.x;f.z=P.z;for(let i=0;i<5;i++)Rebuild.streamTest(f)}
     }
     const next=from.get(key(w[1]));w=next&&next[Math.floor(dice()*next.length)]
    }
    metres+=go;out.push([Math.round(go),+top.toFixed(3),note])
   }
   return {metres:Math.round(metres),out}
  },[count,seed]);
  const bad=r.out.filter(a=>a[2]);console.log(r.out.length,'walks,',r.metres,'m,',bad.length,'stops or jumps; largest step elsewhere',Math.max(...r.out.filter(a=>!a[2]).map(a=>a[1])));for(const a of bad)console.log(a[0]+' m',a[2])
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
