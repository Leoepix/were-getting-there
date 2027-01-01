/* Chinatown (js/chinatown.js), with "python3 play.py PORT" running:
     node raw/rig/chinatown.cjs [PORT] [PICTURE FOLDER]
   The gate stands, its bases are solid and a bus fits under it, lanterns and
   Chinese boards are up, the quest stands nearby, and all of it goes and comes
   back with the tiles. Without a folder nothing is drawn. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,dir]=process.argv;
/* x, z, yaw, pitch, height of the eye, time of day */
const VIEWS={gate:[622.3,-121,-.16,.2,1.7,.5],'gate-close':[625.5,-130,-.15,.4,1.7,.5],'gate-north':[630.5,-168,2.98,.16,1.7,.5],'tenth-street':[629,-164,-.17,.13,1.7,.5],'cultural-center':[634,-203,-1.4,.27,1.7,.4],'race-street':[650,-333,1.41,.14,2,.5],'race-east':[664,-331,-1.73,.14,2,.5],plaza:[667,-493,-.95,0,1.7,.5],'gate-night':[624.5,-126.5,-.16,.3,1.7,.86],firehouse:[668,-219,-.2,.1,1.7,.5],'tenth-night':[636.5,-213,2.98,.13,1.7,.86]};
(async()=>{
 const url=`http://127.0.0.1:${port}/`,b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:1200,height:675},deviceScaleFactor:dir?1.6:1});p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(url+'?start=chinatown');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:90000});
  await p.evaluate(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let t=performance.now();window.tick=n=>{t=Math.max(t,performance.now());for(let i=0;i<n;i++)frame(t+=1000/30)};Hero.god=1;Crowd.amount=.3;Traffic.amount=0; // a passing car would count as something under the gate
   window.settle=async()=>{for(let n=0;n<500;n++){tick(1);await new Promise(r=>setTimeout(r,15));const a=Rebuild.tiles.get(tkey(4,-2)),b=Rebuild.tiles.get(tkey(5,-3));if(a?.hanWires&&a.hanMesh&&b?.hanWires&&b.hanMesh&&n>40)return true}return false}});
  const look=()=>p.evaluate(async()=>{
   const ok=await settle(),G=Chinatown.GATE,t=Rebuild.tiles.get(tkey(4,-2)),q=(s,h,r)=>collide({x:G.x+G.u[0]*s,z:G.z+G.u[1]*s,y:Rebuild.surface(G.x,G.z)+h},r),names=[];for(const v of Rebuild.tiles.values())v.group.traverse(m=>{if(/^Chin/.test(m.name))names.push(m.name)});
   const Q=Quests.by.chinatown;return {ok,base:[q(-4.83,.6,.3),q(4.83,.6,.3)],road:[-2.4,0,2.4].map(s=>q(s,.6,1.3)),bus:q(0,4,1.3),beam:q(0,6,.3),walk:[q(-6.2,.6,.35),q(6.5,.6,.35)],house:t.colO.some(o=>o.fid===5367),names:names.sort(),boards:t.shops.filter(s=>s.han).length,quest:Q.spot&&Math.round(Math.hypot(Q.spot.x-G.x,Q.spot.z-G.z))}});
  const a=await look();console.log(JSON.stringify(a));
  assert(a.ok,'built');assert.deepEqual(a.base,[true,true],'bases are solid');assert(!a.road.some(Boolean)&&!a.bus&&a.beam,'the road under it is clear');assert(!a.walk.some(Boolean),'sidewalks are open');assert(!a.house,'no house in the street');
  for(const n of ['Chinatown','Chinatown paintings','Chinatown lanterns','Chinese signs'])assert(a.names.includes(n),n);assert(a.boards>5&&a.quest<40,'boards and quest');
  if(dir){await p.evaluate(()=>{Traffic.amount=.3;document.querySelectorAll('body *').forEach(e=>{if(!e.querySelector('canvas')&&e!==W.renderer?.domElement&&e.tagName!=='CANVAS')e.style.visibility='hidden'});document.querySelectorAll('canvas').forEach(c=>{if(c.width<1000)c.style.visibility='hidden'})});
   for(const [n,v] of Object.entries(VIEWS)){await p.evaluate(async([x,z,yaw,pitch,h,day])=>{Game.P.x=x+Math.sin(yaw)*8;Game.P.z=z+Math.cos(yaw)*8;Game.P.y=Rebuild.surface(Game.P.x,Game.P.z);Hero.camera=()=>{W.cam.position.set(x,Rebuild.surface(x,z)+h,z);W.cam.fov=66;W.cam.updateProjectionMatrix();W.cam.rotation.set(pitch,yaw,0,'YXZ')};W.day=day;for(let i=0;i<40;i++){tick(1);await new Promise(r=>setTimeout(r,20))}window.renderFrame=draws;tick(2);window.renderFrame=()=>{}},v);await p.screenshot({path:`${dir}/${n}.png`})}
  }else{ /* gone when far away, and the same again on return */
   await p.evaluate(async()=>{await Rebuild.go({n:'x',x:-6.3,z:2812,street:1});for(let i=0;i<20;i++){tick(1);await new Promise(r=>setTimeout(r,15))}});assert(await p.evaluate(()=>!Rebuild.tiles.has(tkey(4,-2))),'left behind');
   await p.evaluate(()=>Rebuild.go({n:'x',x:622.3,z:-122,street:1}));const c=await look();assert.deepEqual([c.base,c.road,c.boards],[a.base,a.road,a.boards]);assert.equal(c.names.filter(n=>n==='Chinatown paintings').length,1)
  }
  assert.deepEqual(errors,[]);console.log('Chinatown is fine')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
