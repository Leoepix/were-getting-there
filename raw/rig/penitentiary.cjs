/* Walks Eastern State Penitentiary: in through the gate, to the hub, out of the end of
   each open cellblock, and into the wall from outside, which must hold.
   node raw/rig/penitentiary.cjs [PORT] with `python3 play.py PORT` running. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:320,height:200}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route(/fonts\.g/,r=>r.abort());await p.goto(`http://127.0.0.1:${process.argv[2]||8172}/?stadium=easternstate`);
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&!Rebuild.loading,null,{timeout:60000});
  const r=await p.evaluate(async()=>{
   window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,200));
   for(let k=0;k<4000;k++)Models.update(Rebuild.tiles,Game.P);
   const P=Game.P,H=[-773,-1769],out={},walk=(a,path)=>{P.x=a[0];P.z=a[1];P.y=a[2]??Rebuild.surface(...a);let low=1e9,high=-1e9;
    for(const z of path){const n=Math.ceil(Math.hypot(z[0]-P.x,z[1]-P.z)/.1),dx=(z[0]-P.x)/n,dz=(z[1]-P.z)/n;for(let i=0;i<n;i++){Rebuild.move(dx,dz);low=Math.min(low,P.y);high=Math.max(high,P.y)}}
    const z=path.at(-1);return {left:+Math.hypot(z[0]-P.x,z[1]-P.z).toFixed(2),at:[P.x,P.y,P.z].map(v=>+v.toFixed(1)),low:+low.toFixed(1),high:+high.toFixed(1)}};
   out.gate=walk([-775.4,-1662],[[-775.1,-1688],[-774.4,-1702],[-773,-1767]]);
   for(const [n,x,z] of [[1,-691.5,-1683],[2,-684.5,-1768.3],[3,-687,-1852.5],[4,-771.2,-1859],[5,-849,-1851],[6,-862,-1770],[7,-854,-1691]]){const l=Math.hypot(x-H[0],z-H[1]),k=(l+1.6)/l;out['block'+n]=walk([...H,29.62],[[H[0]+(x-H[0])*k,H[1]+(z-H[1])*k]])}
   out.wallWest=walk([-880,-1800],[[-860,-1800]]);out.wallNorth=walk([-740,-1880],[[-740,-1855]]);out.front=walk([-760,-1660],[[-760,-1690]]);
   return out});
  for(const [k,v] of Object.entries(r))console.log(k,JSON.stringify(v));
  for(const [k,v] of Object.entries(r))/wall|front/.test(k)?assert(v.left>10,k+' let the player through'):assert(v.left<1,k+' is blocked');
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
