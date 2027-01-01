/* Pictures of the sky, with "python3 play.py PORT" running:
   node raw/rig/sky.cjs FOLDER [PORT] [VIEW@DAY[@WEATHER] ...]
   A view is a name below or x,y,z,yaw,pitch. DAY is 0 to 1. Prints page errors and how long the clouds take. */
const {chromium}=require('playwright');
const [,,out='/tmp',port=8172,...want]=process.argv,Q=process.env.Q||'';
const VIEWS={
 south:[-6.3,9,2812,-.16,.12],bridge:[1900,46,-193.5,1.45,.1],high:[300,170,2400,-.1,.02],artmuseum:[-1850,26,-1480,-.95,.12],river:[2350,6,900,1.1,.14],
 north:[1054,14,-6314,3.0,.1],schuylkill:[-3300,60,-1800,-1.15,.05],walnut:[-2300,16,-150,-1.4,.16],up:[150,40,-560,1.2,.75],west:[-1100,30,-120,1.5,.22]
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const p=await b.newPage({viewport:{width:+(process.env.W||1280),height:+(process.env.H||720)}});let bad=0;
 p.on('pageerror',e=>{bad++;console.log('ERROR',e.stack)});p.on('console',m=>{if(/error|THREE|shader/i.test(m.text())&&!/Failed to load/.test(m.text())){console.log(m.type(),m.text().slice(0,1500))}});
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{window.frame=f;return window.held?0:raf(f)}});
 await p.goto(`http://127.0.0.1:${port}/?start=south${Q}`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:200000});
 await p.waitForFunction(()=>typeof Skyline==='undefined'||Skyline.ready,null,{timeout:60000});await p.evaluate(()=>{window.held=true;window.real=window.renderFrame;const now=performance.now.bind(performance);let t=now();performance.now=()=>t;window.tick=n=>{for(let i=0;i<n;i++)frame(t+=1000/30)};document.body.classList.add('film');const s=document.createElement('style');s.textContent='body>*:not(#gl):not(canvas){visibility:hidden!important}';document.head.append(s)});
 let last='';
 for(const w of want.length?want:['south@.48','south@.77','bridge@.79','high@.77','high@.95']){
  const [v,d,wx='clear']=w.split('@'),c=VIEWS[v]||v.split(',').map(Number);
  const t0=Date.now();
  await p.evaluate(async([c,d,wx,move])=>{
   W.day=+d;W.dayRate=0;W.weather=wx;W.wetT=wx==='clear'?0:1;window.renderFrame=()=>{};
   if(move)await Rebuild.eye(c.slice(0,3),[c[0]-Math.sin(c[3])*9,c[1],c[2]-Math.cos(c[3])*9]);
   Rebuild.flight.yaw=c[3];Rebuild.flight.pitch=c[4];
   for(let i=0;i<(move?60:4);i++){tick(1);await new Promise(r=>setTimeout(r,8))}
   window.renderFrame=real;if(window.Sky?.settle)Sky.settle();tick(3)
  },[c,d,wx,last!==v]);last=v;
  const f=`${out}/${w.replace(/[^\w.@-]/g,'_')}.png`;await p.screenshot({path:f});console.log(f,Date.now()-t0+' ms',JSON.stringify(await p.evaluate(()=>({tri:W.r.info.render.triangles,sky:window.Sky?.report?.()}))))
 }
 await b.close();process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
