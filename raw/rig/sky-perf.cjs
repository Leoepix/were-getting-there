/* What the sky costs, with "python3 play.py PORT" running:   node raw/rig/sky-perf.cjs [PORT]
   Milliseconds a whole drawn frame takes at four views, and what one frame's share of the clouds takes at each
   setting. In software rendering only the comparison means something. */
const {chromium}=require('playwright'),port=process.argv[2]||8172;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}),p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERROR',e.stack));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.goto(`http://127.0.0.1:${port}/?start=south&notraffic`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:100000});
 console.log(port,JSON.stringify(await p.evaluate(async()=>{
  window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));const gl=W.r.getContext(),px=new Uint8Array(4),sync=()=>{W.r.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
  const time=(f,n)=>{f();sync();const a=[];for(let i=0;i<n;i++){const t=performance.now();f();sync();a.push(performance.now()-t)}return +a.sort((x,y)=>x-y)[n>>1].toFixed(1)},o={};
  W.dayRate=0;if(typeof Skyline!=='undefined')for(let i=0;i<100&&!Skyline.ready;i++){updateSky(.01);await new Promise(r=>setTimeout(r,100))}
  for(const [n,d,e,l] of [['street',.5,[-6,4,2812],[-20,5,2700]],['bridge at sunset',.785,[1900,46,-193],[1800,50,-205]],['only sky',.5,[150,60,-560],[140,70,-550]],['night from above',.95,[300,170,2400],[310,165,2300]]]){
   W.day=d;await Rebuild.eye(e,l);const F=Rebuild.flight;W.cam.position.set(F.x,F.y,F.z);W.cam.rotation.set(F.pitch,F.yaw,0,'YXZ');if(typeof Sky!=='undefined'){const C=Sky.Clouds,d=C.draw;C.draw=()=>{};updateWorld(.03);C.draw=d;C.fresh=false;C.P=[F.x,F.z];C.at=27}for(let i=0;i<3;i++)updateWorld(.03);
   o[n]=time(()=>{updateWorld(.016);updateShadow(W.cam.position);renderFrame()},9)
  }
  if(typeof Sky!=='undefined')for(const k in Sky.LOOK){Sky.look(k);Sky.Clouds.P=[0,0];o['clouds '+k]=time(()=>{Sky.Clouds.at=27;Sky.Clouds.draw(W.r,1)},5)}
  return o})));
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)});
