/* Dev mode, with "python3 play.py PORT --reports FOLDER" running and FOLDER empty:
     node raw/rig/dev-mode.cjs FOLDER [PORT] [PART]
   Real keys and clicks. PART runs one of panel, go, trains, world, guns, reports. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const [,,folder,port=8172,only]=process.argv,site=`http://127.0.0.1:${port}/`,out=process.env.SHOTS;
const btn=(p,name)=>p.locator('#devp').getByRole('button',{name,exact:true});
const idle=p=>p.waitForFunction(()=>!Rebuild.loading,null,{timeout:90000});
const me=p=>p.evaluate(()=>[Game.P.x,Game.P.y,Game.P.z]),shot=(p,n)=>out&&p.screenshot({path:path.join(out,n+'.png')});
const tab=(p,n)=>p.locator('#devp nav button').filter({hasText:n}).click();
const parts={
 async panel(p){
  assert.equal(await p.evaluate(()=>Dev.on),0);
  const start=await me(p);
  await p.keyboard.press('t');assert.equal(await p.evaluate(()=>!!document.querySelector('#devp')),false,'T does nothing with dev mode off');
  await p.keyboard.press('Backquote');assert(await p.locator('#dev').isVisible());
  await p.keyboard.press('t');assert(await p.locator('#devp').isVisible());await p.waitForFunction(()=>!document.pointerLockElement);await shot(p,'panel');
  // Typing in a box neither walks nor flies, walking still works beside the panel.
  await p.locator('#dev-search').fill('');await p.locator('#dev-search').pressSequentially('wwwfffrain',{delay:20});await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>!!Rebuild.flight),false);assert.deepEqual((await me(p)).map(Math.round),start.map(Math.round));
  await p.locator('#dev-search').fill('rain');assert(await btn(p,'Rain').isVisible());assert.equal(await btn(p,'Snow').isVisible(),false);
  await btn(p,'Rain').click();assert.equal(await p.evaluate(()=>W.weather),'rain');
  await p.locator('#dev-search').fill('');await p.locator('#dev-search').blur();
  await p.keyboard.down('w');await p.waitForFunction(([x,,z])=>Math.hypot(Game.P.x-x,Game.P.z-z)>1,start);await p.keyboard.up('w');
  for(const [t,n] of [['You','you'],['Trains','trains'],['World','world'],['Reports','reports-tab']]){await tab(p,t);await shot(p,n)}
  await tab(p,'You');await btn(p,'Fast feet').click();await btn(p,'High jump').click();await btn(p,'Red flannel').click();
  assert.deepEqual(await p.evaluate(()=>[Hero.stat('walk'),Hero.stat('platform'),Game.save.look]),[15,13.200000000000001,2]);
  await p.evaluate(()=>Hero.hurt(50));assert.equal(await p.evaluate(()=>Game.save.hp),100,'no damage');
  await btn(p,'Lose 25').click();assert.equal(await p.evaluate(()=>Game.save.hp),75);await btn(p,'Full health').click();assert.equal(await p.evaluate(()=>Game.save.hp),100);
  await p.keyboard.press('Escape');assert.equal(await p.locator('#devp').isVisible(),false);
  await p.keyboard.press('i');assert.match(await p.locator('#devt').innerText(),/tile -?\d+/);await shot(p,'details');
  await p.keyboard.press('u');assert.equal(await p.locator('#dev').isVisible(),false);await p.keyboard.press('u');assert(await p.locator('#dev').isVisible());
  await p.keyboard.press('t');await tab(p,'World');await btn(p,'Hide everything, for pictures').click();assert.equal(await p.locator('#where').isVisible(),false);await p.keyboard.press('u');assert(await p.locator('#where').isVisible());
  // Leaving puts it all back; with "Keep them" it stays.
  await p.keyboard.press('Backquote');
  assert.deepEqual(await p.evaluate(()=>[Dev.on,W.weather,Game.save.look,Hero.stat('walk'),Hero.god,Inp.free,Game.noSave||0,W.day]),[0,'clear',0,5,0,0,0,.48]);
  await p.keyboard.press('Backquote');await p.keyboard.press('t');await tab(p,'World');await btn(p,'Snow').click();await btn(p,'Keep them').click();await p.keyboard.press('Backquote');assert.equal(await p.evaluate(()=>W.weather),'snow')
 },
 async go(p){
  await p.keyboard.press('Backquote');await p.keyboard.press('t');
  const n=await p.evaluate(()=>{const o={};for(const q of DevUI.places())o[q.c]=(o[q.c]||0)+1;return o});console.log(n);
  for(const c of ['Spots','Homes','Landmarks','Neighborhoods','Stations','Trolley stops','Streets','Parks','Work'])assert(n[c]>3,c);
  const from=await me(p);
  await btn(p,'Save this spot').click();assert.equal(await p.evaluate(()=>Dev.data.pins.length),1);
  await p.locator('#dq').fill('39.9489, -75.1500');await p.locator('#dvl button').first().click();await idle(p);
  let a=await me(p);assert(Math.hypot(a[0]-1160,a[2]-390)<80,'coordinates '+a);
  await btn(p,'Go back').click();await idle(p);a=await me(p);assert(Math.hypot(a[0]-from[0],a[2]-from[2])<1.5,'back '+a);
  // A sample of every kind of place: standing on something, outside the buildings.
  const bad=await p.evaluate(async()=>{
   const seen={},bad=[];
   for(const q of DevUI.places()){const k=seen[q.c]??=[];k.push(q)}
   for(const [c,l] of Object.entries(seen))for(const q of [l[0],l[Math.floor(l.length*.37)],l.at(-1)]){
    try{if(!await DevUI.jump(q)){bad.push([c,q.n,'refused']);continue}}catch(e){bad.push([c,q.n,e.message]);continue}
    const P=Game.P,f=Rebuild.footing(P.x,P.z,P.y+.3,2),d=Math.hypot(P.x-q.x,P.z-q.z);
    if(!f||Math.abs(f.y-P.y)>.6)bad.push([c,q.n,'floor',P.y,f&&f.y]);if(d>(q.street?700:90))bad.push([c,q.n,'far',Math.round(d)])
   }return bad});
  console.log('Places',bad);assert.deepEqual(bad,[]);
  await p.locator('#dq').fill('46th St');await btn(p,'Platform').first().click();await idle(p);await p.waitForTimeout(500);
  const f=await p.evaluate(()=>[Game.P.y-Rebuild.surface(Game.P.x,Game.P.z),!!Metro.on]);assert(f[0]>4,'El platform '+f);await shot(p,'platform');
  // Flying: jumps keep flying, the wheel sets the speed.
  await p.keyboard.press('Escape');await p.keyboard.press('f');await p.waitForFunction(()=>Rebuild.flight);
  await p.mouse.move(500,300);await p.mouse.wheel(0,-400);await p.waitForTimeout(100);assert(await p.evaluate(()=>Dev.sp)>25);
  await p.keyboard.press('t');await p.locator('#dq').fill('Walt Whitman Bridge');await p.locator('#dvl button').first().click();await idle(p);
  assert(await p.evaluate(()=>!!Rebuild.flight&&Rebuild.flight.y>25));await p.waitForTimeout(1500);await shot(p,'flying')
 },
 async trains(p){
  await p.keyboard.press('Backquote');await p.keyboard.press('t');await tab(p,'Trains');
  for(const id of ['El','B1','T1','PAO-LAN','D1']){
   await p.locator('#devp .m').filter({hasText:id}).getByRole('button').first().click();await idle(p);await p.waitForTimeout(700);
   const a=await p.evaluate(()=>({id:Trains.ride?.q.id||(Metro.ride?'El':null),p:[Game.P.x,Game.P.z]}));assert.equal(a.id,id);
   await p.waitForTimeout(1500);const b=await me(p);assert(Math.hypot(b[0]-a.p[0],b[2]-a.p[1])>1,id+' moves');
   if(id==='El'||id==='D1')await shot(p,'ride-'+id);
   await btn(p,'Skip to the next stop').click();await p.waitForTimeout(900);
   assert(await p.evaluate(()=>{const r=Trains.ride;if(r)return !!r.o.stop;const m=Metro.trains.find(q=>q.k===Metro.ride.k);return m.stop!==undefined}),id+' stands at a stop')
  }
  // From a platform: the next train is there within seconds.
  await p.evaluate(()=>DevUI.platform(CityMap.stations.find(s=>s.name.startsWith('46th'))));await p.waitForTimeout(400);
  const due=await p.evaluate(()=>Dev.due());if(due>4){await btn(p,'Skip to the next train').click();await p.waitForFunction(()=>Dev.due()<=0,null,{timeout:15000})}
 },
 async world(p){
  await p.keyboard.press('Backquote');await p.keyboard.press('t');await tab(p,'World');
  await btn(p,'Midnight').click();await btn(p,'Rain').click();await p.waitForTimeout(3500);await shot(p,'night-rain');
  await btn(p,'Noon').click();await btn(p,'Clear').click();
  for(const n of ['Street outlines','Walls that stop you'])await btn(p,n).click();
  const l=await p.evaluate(()=>[Dev.ov,Dev.bx].map(o=>o.m.geometry.attributes.position.count));assert(l.every(v=>v>50),String(l));await p.waitForTimeout(2500);await shot(p,'lines');
  await btn(p,'Trees up close').click();assert.equal(await p.evaluate(()=>W.scene.children.find(c=>c.name==='Plants').visible),false);
  // Speeds: walking at half and double, ten times the clock without a faster walk.
  const walk=async n=>{await btn(p,n).first().click();return p.evaluate(()=>new Promise(done=>{const P=Game.P,c=Trains.clock;let real=0;const f=updateWorld;updateWorld=function(dt){real+=dt/Dev.rate;f(dt);if(real>1){updateWorld=f;done((Trains.clock-c)/real)}}}))};
  for(const [n,r] of [['Half',.5],['Normal',1],['Double',2],['Trains and sky ×10',10]]){const v=await walk(n);assert(Math.abs(v/r-1)<.15,n+' '+v)}
  await btn(p,'Leave dev mode, stay here').click();
  assert.equal(await p.evaluate(()=>W.scene.children.some(c=>c.name==='Dev lines')||!W.scene.children.find(c=>c.name==='Plants').visible),false)
 },
 async guns(p){
  await p.evaluate(()=>Guns.give('shotgun'));await p.keyboard.press('Backquote');await p.keyboard.press('t');await tab(p,'You');
  await btn(p,'Boulevard Buzzer').click();assert.equal(await p.evaluate(()=>Guns.gun),'smg','dev mode hands out guns the player lacks');
  await btn(p,'Kensington Pump').click();assert.equal(await p.evaluate(()=>Guns.gun),'shotgun');
  await btn(p,'Practice targets').click();assert(await p.evaluate(()=>Guns.marks.length)>0);await shot(p,'guns');
  // A click on the city with the panel open looks around, it doesn't shoot.
  const mag=()=>p.evaluate(()=>Game.save.mag.shotgun),full=await mag();await p.mouse.click(200,200);await p.waitForTimeout(400);assert.equal(await mag(),full);
  const fire=()=>p.evaluate(async()=>{let n=0;const f=Arms.use;Arms.use=function(g,w){const a=Game.save.mag[w];f.apply(this,arguments);if(Game.save.mag[w]<a)n++};Guns.press('fire');await new Promise(r=>setTimeout(r,250));Guns.press('fire',false);await new Promise(r=>setTimeout(r,900));Arms.use=f;return n});
  await p.keyboard.press('Escape');assert.equal(await fire(),1);assert.equal(await mag(),full-1);
  await p.keyboard.press('t');await btn(p,'Never reload').click();await p.keyboard.press('Escape');assert.equal(await fire(),1);assert.equal(await mag(),full);
  await p.keyboard.press('Backquote');assert.equal(await p.evaluate(()=>Dev.on),0);assert.equal(await fire(),1);assert.equal(await mag(),full-1);
  assert.equal(await p.evaluate(()=>!!Game.save.items.smg),false,'and takes them back')
 },
 async reports(p){
  await p.keyboard.press('Backquote');await p.keyboard.press('b');await p.waitForSelector('#report[open]');
  await p.keyboard.type('test `t` <b>u');await p.keyboard.press('Enter');await p.waitForFunction(()=>!document.querySelector('#report').open);
  assert(await p.evaluate(()=>Dev.on&&!Dev.hid&&!DevUI.on),'keys in the note stay in the note');
  const cam=JSON.parse(fs.readFileSync(path.join(folder,'001.json'))).camera.position.split(', ').map(Number);
  await p.keyboard.press('t');await btn(p,'Stations').click();await p.locator('#dvl button').first().click();await idle(p);
  await tab(p,'Reports');await p.locator('#devp').getByText('001 test `t` <b>u').waitFor();
  await btn(p,'Picture').click();await p.waitForFunction(()=>document.querySelector('#devp img')?.naturalWidth>100);await shot(p,'reports');
  await btn(p,'Go').click();await idle(p);await p.waitForTimeout(300);{const now=await p.evaluate(()=>W.cam.position.toArray());assert(now.every((v,i)=>Math.abs(v-cam[i])<.05),now+' was '+cam)}
  const get=(u,h)=>fetch(site+u,{headers:h}).then(r=>r.status);
  assert.deepEqual(await Promise.all([get('reports',{'Sec-Fetch-Site':'cross-site'}),get('reports/001.jpg',{}),get('reports/../play.py',{}),get('reports/999.jpg',{})]),[403,200,200,404])
 }
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});let bad=0;
 try{await Promise.all(Object.keys(parts).filter(k=>!only||only.split(',').includes(k)).map(async k=>{
  const c=await b.newContext({viewport:{width:out?1280:640,height:out?760:420}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.stack));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  try{await p.goto(site+"?nofilm");await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:150000});await p.waitForTimeout(500);
   // Drawing is slow without a graphics card, and only the reports and pictures need it.
   if(!out&&k!=='reports')await p.evaluate(()=>{renderFrame=()=>{}});
   const t=Date.now();await parts[k](p);assert.deepEqual(errors,[]);console.log(k,'passed',Math.round((Date.now()-t)/1000)+' s')}
  catch(e){bad=1;console.error(k,'FAILED',e.message.slice(0,900),(e.stack||'').match(/dev-mode\.cjs:\d+/)?.[0],errors.slice(0,2));if(out)await p.screenshot({path:path.join(out,'fail-'+k+'.png')}).catch(()=>{})}
  await c.close()
 }))}finally{await b.close()}
 if(bad)process.exit(1);console.log('Dev mode passed')
})();
