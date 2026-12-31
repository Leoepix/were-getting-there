/* Saves, cash, inventory and quest markers, with "python3 play.py PORT" running:
     node raw/rig/ride.cjs [PORT] [PICTURE.png]
   Two pages at once: buy, eat, stamp and follow in one; lose money, get it back
   and reload in the other.
   Nothing is drawn unless a picture is asked for. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,shot]=process.argv;
const run=async(b,part)=>{
 const errors=[];
 try{
  const c=await b.newContext({viewport:{width:1280,height:800}}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.stack));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  const ready=async()=>{await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
   await p.evaluate(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let t=performance.now();window.tick=n=>{t=Math.max(t,performance.now());for(let i=0;i<n;i++)frame(t+=1000/30)};Hero.god=1;tick(5)});await p.waitForTimeout(200)};
  const E=(f,a)=>p.evaluate(f,a),t0=Date.now(),step=async(n,o)=>console.log(Math.round((Date.now()-t0)/1000)+' s',n,JSON.stringify(o));
  await p.goto(`http://127.0.0.1:${port}/?maponly&noparks`);await ready();
  let o;if(part===1){
  o=await E(()=>({cash:Ride.cash,list:Quests.list.length,open:Quests.open().length,shut:Quests.list.filter(q=>!q.ok).map(q=>q.id)}));await step('new',o);
  assert.equal(o.cash,15);assert.ok(o.list>=30+Object.keys(await E(()=>FRIENDS)).length+2); // friends, jobs, bosses and gun shops add theirs
  // to a food cart
  o=await E(async()=>{const q=Quests.by.clark||Quests.list.find(q=>q.kind==='food'&&q.ok);Quests.track(q.id);await Quests.go(q.id);let i=0;for(;i<150&&!q.g;i++){tick(7);await new Promise(r=>setTimeout(r,20))}
   if(!q.g)throw Error("no stand: "+JSON.stringify([q.id,q.x,q.z,q.late,Game.P.x,Game.P.z,Rebuild.tiles.has(tkey(Math.floor(q.x/128),Math.floor(q.z/128))),Walkways.near(q.x,q.z,150).map(r=>[!!r.foot,r.sides?.length])]));
   const s=q.spot;await Rebuild.go({n:'x',x:s.x+Math.sin(s.a)*1.7,y:s.y,z:s.z+Math.cos(s.a)*1.7,a:s.a});tick(20);return {id:q.id,sig:q.sig,off:Math.hypot(s.x-q.x,s.z-q.z),near:Quests.near?.id,act:document.querySelector('#act').textContent,goal:document.querySelector('#goal').textContent}});await step('cart',o);
  assert.equal(o.near,o.id);const {id,sig}=o;
  if(shot){await E(()=>{P=Game.P;window.renderFrame=draws;tick(3)});await p.screenshot({path:shot})}
  await E(()=>{Game.save.cash=60;Game.save.hp=50});await p.keyboard.press('KeyE');
  await p.click(`#inventory button[data-do=buyeat][data-k="${sig}"]`);
  // the stamp's boost is put off for later, and the counter opened again
  await p.click('#card #mx');assert.equal(await E(()=>Game.save.boost),100);await E(()=>tick(20));await p.keyboard.press('KeyE');await p.waitForTimeout(200);await E(()=>tick(2)); // a frame lets go of the mouse
 await p.click('#inventory button[data-do=buy]:not(:disabled)');
  if(shot)await p.screenshot({path:shot.replace('.png','-stand.png')});
  await p.keyboard.press('Escape');o=await E(()=>({cash:Ride.cash,hp:Game.save.hp,bag:Game.save.bag,st:Game.save.stamps,xp:Game.save.levels.xp,track:Game.save.track}));await step('bought',o);
  assert.ok(o.cash<60&&o.hp>50&&o.st[id]&&o.xp>=100&&!o.track&&Object.keys(o.bag).length);
  await E(()=>{Game.save.hp=50});await p.keyboard.press('Tab');await E(()=>tick(2));await p.waitForTimeout(150);assert.ok(await E(()=>Bag.on));if(shot)await p.screenshot({path:shot.replace('.png','-bag.png')});
  await p.click('#inventory button[data-do=eat]');assert.deepEqual(await E(()=>[Game.save.hp,Object.keys(Game.save.bag).length]),[100,0]);
  await p.click('#inventory [data-tab=quests]');await p.click('#inventory button[data-do=track]');if(shot)await p.screenshot({path:shot.replace('.png','-quests.png')});await p.keyboard.press('KeyL');assert.ok(!await E(()=>Bag.on));
  o=await E(()=>{tick(10);return {track:Game.save.track,goal:document.querySelector('#goal').textContent,beam:!!W.scene.children.find(m=>m.name==='Quest beam')?.visible,pins:Quests.pins().filter(q=>q.me).length}});await step('follow',o);assert.ok(o.track&&o.goal&&o.beam&&o.pins===1);
  // every friend has words, and saying them changes nothing
  o=await E(()=>{const k=JSON.stringify(Game.save),w=Quests.list.filter(q=>q.kind==='friend').map(q=>[q.id,Quests.words(q)[0]]);return {same:k===JSON.stringify(Game.save),none:w.filter(x=>!x[1]).map(x=>x[0]),mute:Quests.list.filter(q=>q.kind==='friend'&&!QUEST[q.id]).map(q=>q.id)}});await step('friends',o);assert.ok(o.same&&!o.none.length);
  }else{
  // a pickpocket takes some and E gets it back; a knockout costs 15 percent
  o=await E(async()=>{Game.save.cash=200;Crowd.amount=1;tick(300);for(let i=0;i<8&&!Trouble.thief;i++){Trouble.pickpocket();tick(60)}const r={thief:!!Trouble.thief,me:Trouble.thief?.me};for(let i=0;i<60&&Trouble.thief&&!Trouble.thief.took;i++)tick(30);r.left=Ride.cash;
   const t=Trouble.thief;if(t?.took){t.a.x=Game.P.x+1;t.a.z=Game.P.z;t.a.y=Game.P.y;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));r.back=Ride.cash}Trouble.clear();return r});await step('thief',o);
  if(o.back!==undefined){assert.ok(o.left<200);assert.equal(o.back,200)}
  o=await E(()=>{Game.save.cash=200;Object.assign(Game.save.bag,{'Halal platter, extra white sauce':2});Game.save.stamps.trucks=3;Hero.god=0;Hero.hurt(1e4);const r=Ride.cash;for(let i=0;i<30&&Hero.down;i++)tick(30);Hero.god=1;tick(30);return {ko:r,at:[Game.P.x,Game.P.z]}});await step('ko',o);assert.equal(o.ko,170);
  // dev mode's money stays out of it, and a reload brings everything back
  o=await E(()=>{Ride.store();const k=localStorage[Ride.key],n=Game.noSave;Game.noSave=1;Game.save.cash=9e5;Ride.store();const same=localStorage[Ride.key]===k;Game.save.cash=170;Game.noSave=n;return {same,pos:JSON.parse(k).pos}});assert.ok(o.same);const pos=o.pos;
  await p.goto(`http://127.0.0.1:${port}/?maponly&noparks`);await ready();
  o=await E(()=>({cash:Ride.cash,bag:Game.save.bag,st:Game.save.stamps,x:Game.P.x,z:Game.P.z}));await step('again',{...o,pos});assert.equal(o.cash,170);assert.ok(o.st.trucks&&o.bag['Halal platter, extra white sauce']===2&&Math.hypot(o.x-pos[0],o.z-pos[2])<3);
  // a broken record doesn't stop the game, and starting over clears it
  await E(()=>{Game.noSave=1;localStorage[Ride.key]='{broken'});await p.goto(`http://127.0.0.1:${port}/?maponly&noparks`);await ready();assert.equal(await E(()=>Ride.cash),15);assert.ok(await E(()=>localStorage[Ride.key+'-unreadable']));
  }
  assert.deepEqual(errors,[]);await c.close()
 }finally{if(errors.length)console.log(errors.slice(0,4).join('\n'))}
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{await Promise.all([run(b,1),run(b,2)]);console.log('ok')}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
