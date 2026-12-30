/* Where the roads past the city line meet the city's (raw/rig/crossings.json, from raw/rebuild/suburb/net.py).
     node raw/rig/crossings.cjs [all]      streets and highways, or service roads too
   At each place: the tallest step in the walking surface over 24 m along the road, and a walk over the line both ways. */
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const every=process.argv[2]==='all',url='http://127.0.0.1:'+(process.env.PORT||8172)+'/',seen=[];
 let list=JSON.parse(fs.readFileSync(__dirname+'/crossings.json')).filter(m=>every||m[5]!=='service');
 list=list.filter(m=>!seen.some(s=>Math.hypot(s[0]-m[0],s[1]-m[1])<3)&&seen.push(m)).sort((a,b)=>Math.floor(a[0]/600)-Math.floor(b[0]/600)||a[1]-b[1]);
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:200,height:120}});p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.goto(url);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});
  await p.evaluate(()=>{window.requestAnimationFrame=()=>0});   // no drawing
  const out=[];
  for(let n=0;n<list.length;n+=12)out.push(...await p.evaluate(async list=>{
   const R=[];
   for(const m of list){
    const [x,z,u,v]=m;await Geography.near(x,z);const f={x,y:0,z};for(let i=0;i<14;i++)Rebuild.streamTest(f);
    const at=(s,y)=>{const X=x+u*s,Z=z+v*s,g=Rebuild.surface(X,Z);let best=null;for(const h of [y??g,g,g+1,g+3,g+6,g+9]){const d=HighwayPhase.floor(X,Z,h);if(d!=null&&(best==null||(y==null?d>best:Math.abs(d-y)<Math.abs(best-y))))best=d}return best!=null&&(y==null||Math.abs(best-y)<Math.abs(g-y)+.5)?best:g};
    let y=at(-12),step=0,where=0;for(let s=-11.5;s<=12;s+=.5){const h=at(s,y);if(Math.abs(h-y)>step){step=Math.abs(h-y);where=s}y=h}
    const P=Game.P,walk=w=>{const s0=-10*w;Object.assign(P,{x:x+u*s0,z:z+v*s0});P.y=at(s0);let go=0;for(let i=0;i<130&&go<20;i++){const a=[P.x,P.z];Rebuild.move(u*w*.2,v*w*.2);const d=Math.hypot(P.x-a[0],P.z-a[1]);go+=(P.x-a[0])*u*w+(P.z-a[1])*v*w;if(d<.01)break}return +go.toFixed(1)};
    R.push([m[4]||m[5],m[5],x,z,+step.toFixed(2),where,walk(1),walk(-1),m[6]])
   }
   return R
  },list.slice(n,n+12)));
  const steps=out.map(r=>r[4]).sort((a,b)=>a-b),q=f=>steps[Math.floor((steps.length-1)*f)];
  console.log(out.length,'places. Step: median',q(.5),'90%',q(.9),'worst',q(1),'over 0.3 m:',steps.filter(s=>s>.3).length,'| walked both ways',out.filter(r=>r[6]>=19&&r[7]>=19).length);
  const wide=out.map(r=>r[8]).sort((a,b)=>a-b);console.log('Sideways offset: median',wide[wide.length>>1],'90%',wide[wide.length*.9|0],'worst',wide.at(-1));
  for(const r of out.filter(r=>r[4]>.3||r[6]<19||r[7]<19).sort((a,b)=>b[4]-a[4]))console.log(r.join(' | '))
 }finally{await b.close()}
})()
