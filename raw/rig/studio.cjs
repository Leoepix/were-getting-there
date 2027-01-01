/* The recording studio (js/studio-city.js), with "python3 play.py PORT" running:
     node raw/rig/studio.cjs [PORT] [PICTURE FOLDER]
   Walks in with real keys, makes and saves a beat, leaves the desk with it playing, comes back to it, walks out, and looks at the phone's app. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const [,,port=8172,dir]=process.argv;
(async()=>{
 const url=`http://127.0.0.1:${port}/`,b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:960,height:600},deviceScaleFactor:dir?2:1});p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.stack));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(url+'?noparks');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:60000});
  await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let t=performance.now();window.tick=n=>{t=Math.max(t,performance.now());for(let i=0;i<n;i++)frame(t+=1000/30)};
   window.key=(k,c)=>dispatchEvent(new KeyboardEvent(k,{code:c}));window.hold=(c,n)=>{key('keydown',c);tick(n);key('keyup',c);tick(3)};
   window.press=c=>{key('keydown',c);key('keyup',c);tick(2)};Hero.god=1;Crowd.amount=0;Traffic.amount=0;W.day=.5;tick(5)});
  await p.waitForFunction(()=>Stores.ready||(tick(1),false),null,{timeout:20000});
  const shot=async(n,x,v,yaw,pitch)=>{if(!dir)return;fs.mkdirSync(dir,{recursive:true});
   if(n)await p.evaluate(([x,v,yaw,pitch])=>{if(x===undefined)return;const U=StudioCity.at(),[X,Z]=U.at(x,v),c=Hero.camera,at=Game.P.y;Hero.camera=()=>{W.cam.position.set(X,U.F+1.65,Z);W.cam.fov=75;W.cam.updateProjectionMatrix();W.cam.rotation.set(pitch,Math.atan2(U.n[0],U.n[1])+yaw,0,'YXZ')};tick(2);window.renderFrame=draws;tick(1);window.renderFrame=()=>{};Hero.camera=c},[x,v,yaw,pitch]);
   await p.screenshot({path:`${dir}/${n}.png`})};
  assert.ok(await p.evaluate(async()=>{const ok=await StudioCity.visit();tick(60);return ok&&StudioCity.at().on}),'the room is there');
  await shot('street',1.5,-7,.1,.08);
  let o=await p.evaluate(()=>{hold('KeyW',75);const r=[StudioCity.inside(),Stores.near?.u.say(StudioCity.room)];press('KeyE');return r});console.log(o);assert.deepEqual(o,[true,'Make a beat']);
  await p.fill('#beat-name','Girard Bounce');for(const [r,c] of [[0,0],[0,6],[0,10],[1,4],[1,12],[2,2],[2,6],[2,10],[2,14],[4,0],[5,7]])await p.evaluate(([r,c])=>document.querySelectorAll('#beat-grid button')[r*16+c].click(),[r,c]);
  await p.click('#beat-save');await p.click('#beat-play');await p.waitForTimeout(500);await shot('desk');
  o=await p.evaluate(()=>{press('Escape');return [PhoneCity.on,!!Snd.beatSession]});console.log('closed',o);assert.deepEqual(o,[false,true]);
  let top=0;for(let i=0;i<12;i++){await p.waitForTimeout(50);top=Math.max(top,await p.evaluate(()=>{tick(1);return Math.max(...StudioCity.room.G.children.map(c=>c.isMesh&&c.scale.y<.5?c.scale.y:0))}))}console.log('meters',top);assert.ok(top>.05);
  await shot('room',.3,1,.25,-.08);await shot('live',-2,7.9,.5,-.05);
  o=await p.evaluate(()=>{press('KeyE');const r=[PhoneCity.on,$('beat-name').value,$('beat-play').textContent,!!$('beat-route')];press('Escape');return r});console.log('back',o);assert.deepEqual(o,[true,'Girard Bounce','Stop',false]);
  o=await p.evaluate(()=>{Game.P.yaw+=Math.PI;hold('KeyW',90);Ride.store();return [StudioCity.inside(),!!Snd.beatSession,JSON.parse(localStorage[Ride.key]).save.beats[0].steps]});console.log('out',o);assert.deepEqual(o,[false,false,[1089,4112,17476,0,1,128]]);
  await p.evaluate(()=>{press('KeyY');Soundstage.desk();tick(1)});await shot('phone');await p.click('#beat-route');
  o=await p.evaluate(()=>{tick(2);return [Game.save.track,PhoneCity.on]});console.log('phone',o);assert.deepEqual(o,['studio',false]);
  assert.deepEqual(errors,[]);console.log('ok')
 }finally{if(errors.length)console.log(errors.slice(0,3).join('\n'));await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
