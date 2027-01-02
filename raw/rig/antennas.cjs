/* The masts over Manayunk stay in sight all the way, with "python3 play.py PORT" running:
   node raw/rig/antennas.cjs [FOLDER for pictures] [PORT]
   Walks the camera up to every mast and away again: at each step exactly one drawing of it must show. */
const {chromium}=require('playwright');
const [,,out='',port=8172]=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}),p=await b.newPage({viewport:{width:1100,height:700}});let bad=0;
 p.on('pageerror',e=>{bad++;console.log('ERROR',e.stack)});p.on('console',m=>{if(/THREE|shader/i.test(m.text()))console.log(m.text().slice(0,900))});
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{window.frame=f;return window.held?0:raf(f)}});
 await p.goto(`http://127.0.0.1:${port}/?start=south`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report')&&Skyline.ready,null,{timeout:200000});
 await p.evaluate(()=>{window.held=true;window.real=window.renderFrame;window.renderFrame=()=>{};const now=performance.now.bind(performance);let t=now();window.tick=n=>{for(let i=0;i<n;i++)frame(t+=1000/30)};document.body.classList.add('film');const s=document.createElement('style');s.textContent='body>*:not(#gl):not(canvas){visibility:hidden!important}';document.head.append(s)});
 const r=await p.evaluate(()=>{
  const F=AntennaFarm,far=Skyline.G.getObjectByName('Far towers'),lost=[];let steps=0,near=0,worst=0;
  const U=far.material.uniforms.up.value;
  F.list.forEach((m,i)=>{const walk=[];for(let d=900;d>5;d-=15)walk.push(d);for(const d of walk.concat(walk.slice().reverse())){
   const t=performance.now();F.update({x:m.x+d,z:m.z});worst=Math.max(worst,performance.now()-t);steps++;const s=F.sites[i],close=!!(s.mesh&&s.mesh.visible&&s.mesh.parent===W.city),distant=!(U[i]>.5);near+=close;if(close===distant||d<60&&!close)lost.push([m.name,d,close,distant])}});
  const sizes=F.sites.map(s=>s.mesh?s.mesh.geometry.index.count/3:0);
  return {steps,near,lost:lost.length,first:lost.slice(0,5),worst:Math.round(worst*10)/10,sizes}});
 console.log(JSON.stringify(r));if(r.lost)bad++;
 if(out)for(const [name,e,l,day] of [
  ['far',[-5700,150,-9300],[-6420,230,-9930],.48],['farm-from-manayunk',[-6990,40,-9600],[-6600,230,-10000],.48],['before-swap',[-6712.2+470,95,-10017.4],[-6712.2,230,-10017.4],.48],['after-swap',[-6712.2+440,95,-10017.4],[-6712.2,230,-10017.4],.48],
  ['foot',[-6735,77,-9990],[-6706,105,-10030],.48],['ridge',[-6520,128,-11900],[-6600,175,-11830],.48],['wcau-top',[-6140,400,-9880],[-6189,424,-9911],.48],['night',[-6990,40,-9600],[-6600,230,-10000],.95]]){
  await p.evaluate(async([e,l,day])=>{W.day=day;W.dayRate=0;W.weather='clear';W.wetT=0;window.renderFrame=()=>{};await Rebuild.eye(e,l);const f=Rebuild.flight,d=[l[0]-e[0],l[1]-e[1],l[2]-e[2]];f.x=e[0];f.y=e[1];f.z=e[2];f.yaw=Math.atan2(-d[0],-d[2]);f.pitch=Math.atan2(d[1],Math.hypot(d[0],d[2]));for(let i=0;i<50;i++){tick(1);await new Promise(r=>setTimeout(r,6))}window.renderFrame=real;if(window.Sky?.settle)Sky.settle();tick(2)},[e,l,day]);
  await p.screenshot({path:`${out}/${name}.png`})}
 await b.close();console.log(bad?'FAILED':'ok');process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
