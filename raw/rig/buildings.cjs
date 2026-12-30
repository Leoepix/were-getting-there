/* Walks the building trial: archways open, walls solid, counts intact, cost.
   Serve the repository on 8172 first. CHROME overrides the browser path. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:480,height:300}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(/shader|THREE/i.test(e.text())&&e.type()==='error')errors.push(e.text().slice(0,300))});
  await p.route(/fonts\.g/,r=>r.abort());await p.goto('http://127.0.0.1:8172/'+(process.argv[2]||''));
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street',null,{timeout:40000});
  const r=await p.evaluate(async()=>{
   window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,100));
   const A=.1755,w=(u,d)=>[1+u*Math.cos(A)-d*Math.sin(A),-3+u*Math.sin(A)+d*Math.cos(A)];
   const go=async(a,z)=>{await Rebuild.start(0,['t',...a,0,0]);const n=Math.ceil(Math.hypot(z[0]-a[0],z[1]-a[1])/.1);for(let i=0;i<n;i++)Rebuild.move((z[0]-a[0])/n,(z[1]-a[1])/n);return +Math.hypot(z[0]-Game.P.x,z[1]-Game.P.z).toFixed(2)};
   const out={};
   out.north=await go(w(1,-92),w(1,-6));out.south=await go(w(2.7,90),w(2.7,25));out.west=await go(w(-85,2.2),w(-20,2.2));out.east=await go(w(85,1.45),w(20,1.45));
   out.wall=await go(w(-40,-90),w(-40,-30));out.liberty=await go([-320,-62],[-385,-10]);
   out.starts={};
   for(const [n,i] of [['clarion',18],['hazel',19],['cityhall',20],['museum',22],['comcast',23],['independence',28],['rittenhouse',32],['fishtown',34],['cobbs',36],['northeast',37]]){
    await Rebuild.start(i);for(let k=0;k<900;k++)if(typeof Models!=='undefined')Models.update(Rebuild.tiles,Game.P);let drawn=0,data=0,tri=0;
    for(const t of Rebuild.tiles.values()){drawn+=t.surveyCount||0;data+=Survey.at(t.i*128+1,t.j*128+1)?.b.length||0}
    W.city.traverse(o=>{if(o.isMesh&&o.visible&&o.material===Mason.material())tri+=Math.min(o.geometry.index.count,o.geometry.drawRange.count)/3});
    const P=Game.P,x=P.x,z=P.z,s=[-Math.sin(P.yaw),-Math.cos(P.yaw)];for(let k=0;k<200;k++)Rebuild.move(s[0]*.1,s[1]*.1);
    const px=new Uint8Array(4),gl=W.r.getContext(),time=()=>{const t=performance.now();for(let k=0;k<3;k++){updateShadow(W.cam.position);renderFrame();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}return (performance.now()-t)/3|0};
    W.cam.position.set(x,P.y+1.7,z);W.cam.rotation.set(0,P.yaw,0,'YXZ');renderFrame();
    out.starts[n]={drawn,data,modelTriangles:tri,walked:+Math.hypot(P.x-x,P.z-z).toFixed(1),softwareFrameMs:time(),slowestBuildMs:+Models.stats.worst.toFixed(1)}
   }
   return out});
  console.log(JSON.stringify(r,null,1),errors);
  if(process.argv[2])return; /* ?oldmodels: timing only */
  for(const k of ['north','south','west','east'])assert(r[k]<.5,k+' archway blocked: '+r[k]);
  assert(r.wall>29&&r.liberty>20,'walls must hold');
  for(const [n,s] of Object.entries(r.starts))assert(s.walked>4&&s.drawn===s.data,n+' walk or count');
  assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
