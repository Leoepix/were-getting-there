/* The rules around the eleven bosses (js/bosses.js), in one page:
   python3 play.py 8172 &  node raw/rig/bosses.cjs [port] */
const {chromium}=require('playwright'),assert=require('assert'),port=process.argv[2]||8172;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:900,height:560}});p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?maponly&noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
  await p.evaluate(()=>{window.held=true;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};tick(3)});
  const E=(f,a)=>p.evaluate(f,a),step=async(f,n=40)=>{for(let i=0;i<n;i++){if(await E(f))return true;await E(()=>tick(8));await p.waitForTimeout(30)}return false};
  // Too low a level: nobody shows up.
  const low=await E(()=>{Bosses.ride('L');tick(120);return {on:!!Bosses.on,hint:Quests.by['boss-L'].hint(),n:Quests.by['boss-rush'].n,goal:Quests.by['boss-L'].goal().n,all:Quests.open().filter(q=>q.kind==='boss'&&!['under','gridlock'].includes(q.id)).length}});
  assert(!low.on);assert.equal(low.hint,'Opens at level 3');assert.equal(low.all,11);console.log('locked',low);
  // Level 3 on the El: a fight, a jump that clears a charge, and a knock-out that ends it.
  await E(()=>{Game.save.levels.xp=100+125;tick(20);Bosses.ride('L')});assert(await step(()=>Combat.on),'no fight on the El');
  const jump=await E(()=>{Hero.god=1;let top=0,air=0;dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}));for(let i=0;i<30;i++){tick(1);top=Math.max(top,Hero.lift);if(Hero.lift*2.3>.55)air++}dispatchEvent(new KeyboardEvent('keyup',{code:'Space',bubbles:true}));Hero.god=0;return {top,air:air*.033}});
  console.log('jump',jump);assert(jump.air>.22);
  const ko=await E(()=>{Hero.hurt(1e4);tick(10);return {on:!!Bosses.on,combat:Combat.on,keys:Bosses.keys(),shown:document.querySelector('#boss').style.display,cls:document.body.classList.contains('bossfight')}});
  console.log('knocked out',ko);assert(!ko.on&&!ko.combat&&!ko.keys&&!ko.cls);
  await p.waitForTimeout(2500);await E(()=>tick(60));
  // The Toll takes money, and the keys survive the save.
  await E(async()=>{Hero.god=1;Bosses.again='toll';const [x,z,a]=Bosses.AT.toll;await Rebuild.go({n:'t',x:x+2,z,a})});await step(()=>W.scene.children.some(c=>c.name==='Lair'));
  await E(()=>{Bosses.step('toll');tick(70)});
  const toll=await E(()=>{Ride.earn(100,'',true);const m=Game.save.cash;for(let i=0;i<20&&!(Combat.boss.paid>0);i++){const q=Combat.boss.m.position;Game.P.x=q.x+1.5;Game.P.z=q.z;tick(6);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true}))}return {spent:m-Game.save.cash,paid:Combat.boss.paid}});
  console.log('toll',toll);assert.equal(toll.spent,20);
  const saved=await E(()=>{FriendKit.goons().find(q=>q.goon.boss).struck({dmg:1e5,part:'body'});tick(40);document.querySelector('#friend button').click();Game.save.bosses=['L','nobody'];Ride.store();const s=JSON.parse(localStorage.getItem(Ride.key)).save;return {b:Ride.FIELDS.bosses(s.bosses),s8:Ride.FIELDS.s8(s.s8).lt,old:Ride.FIELDS.s8(undefined).lt}});
  console.log('saved',saved);assert.deepEqual(saved,{b:['L'],s8:['toll'],old:[]});
  // Walking off ends a street fight; the next try is a tenth easier.
  await E(()=>document.querySelector('#pause')?.close());await p.waitForTimeout(200); // no mouse to catch in here, so the menu opened
  const off=await E(async()=>{Bosses.again='toll';tick(30);Bosses.step('toll');tick(70);Game.P.x+=70;tick(5);const gone=!Bosses.on&&!Combat.on&&!CityTraffic.shut.length;Game.P.x-=70;tick(30);Bosses.step('toll');tick(70);return {gone,left:Combat.boss&&Combat.boss.hp/Combat.boss.max}});
  console.log('walked off',off);assert(off.gone);assert(Math.abs(off.left-.9)<.001);
  assert.deepEqual(errors,[]);console.log('ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
