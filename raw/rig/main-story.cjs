/* The end of the main story (js/depths.js, js/story-film.js), walked through once:
   python3 play.py 8172 &  node raw/rig/main-story.cjs [port] [folder for pictures] */
const {chromium}=require('playwright'),assert=require('assert'),port=process.argv[2]||8172,out=process.argv[3],only=process.argv[4];
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:900,height:560}});p.on('pageerror',e=>errors.push(e.stack.slice(0,500)));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(m.text().slice(0,400)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?maponly&noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
  await p.evaluate(()=>{window.held=true;window.draw=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};tick(3);Hero.god=1});
  const E=(f,a)=>p.evaluate(f,a),step=async(f,n=60)=>{for(let i=0;i<n;i++){if(await E(f))return true;await E(()=>{document.querySelector('#pause')?.close?.();tick(6)});await p.waitForTimeout(40)}return false};
  const shot=async n=>{if(!out)return;await E(()=>{window.renderFrame=draw;tick(3);window.renderFrame=()=>{}});await p.screenshot({path:`${out}/${n}.png`})};
  const part=async(n,f)=>{if(only&&!only.split(',').includes(n))return;await f();console.log(n,'ok')};
  const talk=async()=>{for(let i=0;i<12;i++)if(!await E(()=>{const q=document.querySelector('#friend[open] .row button');q?.click();return!!q}))break};
  // Not before the keys and the friends.
  await part('locked',async()=>{assert.deepEqual(await E(()=>[Depths.ready(),Quests.by.gridlock.hint()]),[false,'Needs all eleven keys, you have 0'])});
  await part('el',async()=>{
   await E(()=>{Game.save.bosses=['L','B','G','P','M'];s8().lt=Object.keys(LTS);for(const k in FRIENDS)Game.save.q[k]=99});assert(await E(()=>Depths.ready()));
   await E(()=>Depths.ride());assert(await step(()=>Final.on,120),'he never came');await step(()=>Math.abs(Final.m.position.x)<9,40);await E(()=>{tick(60);const e=Final.eye[0].m.getWorldPosition(V3()),P=Game.P;P.yaw=Math.atan2(P.x-e.x,P.z-e.z);P.pitch=0});await shot('el');
   for(let i=0;i<3;i++){await E(()=>{const q=Guns.everyone().filter(q=>q.level===20)[0];q?.struck({dmg:1e4});tick(20)})}
   assert(await step(()=>s8().shell===1&&!Bosses.on&&!UI.fading,120),'no standstill');assert(await step(()=>s8().act===4,90),'act four');
   const s=await E(()=>{tick(30);const a=CityTraffic.a.map(c=>c.x+c.z);tick(40);return{still:CityTraffic.a.slice(0,a.length).every((c,i)=>Math.abs(c.x+c.z-a[i])<.01),n:a.length,crowd:Crowd.a.length,near:Quests.near?.id,at:[Game.P.x|0,Game.P.z|0]}});console.log(s);await shot('standstill')
  });
  await part('floors',async()=>{
   await E(()=>{s8().shell=1;Radio.stop();Depths.begin(0)});
   for(let k=0;k<7;k++){
    await E(k=>{Dungeon.go(k);tick(4)},k);await shot('floor'+(k+1));
    const w=await E(k=>{const P=Game.P,a=[P.x,P.z],y=P.y;keys(1);tick(45);keys(0);function keys(v){dispatchEvent(new KeyboardEvent(v?'keydown':'keyup',{code:'KeyW',bubbles:true}))}return{moved:Math.hypot(P.x-a[0],P.z-a[1]).toFixed(1),y:(P.y-Dungeon.y(k)).toFixed(2),cols:COL.size,combat:Combat.on,n:Combat.list.length,goal:document.querySelector('#depth-goal').textContent,err:0}},k);console.log(k+1,w);
    assert(w.moved>1.5,'stuck on floor '+(k+1));await E(()=>{if(Combat.on)Combat.end(true)})
   }
   // The first floor for real: three rooms of valets, the lever of the machine, and the gate is up. A reload keeps the floor.
   await E(()=>{Radio.stop();Dungeon.go(0);Dungeon.state=Dungeon.fresh();s8().lv=0;Hero.god=1;tick(4)});
   for(const [i,j] of [[13,16.5],[13,4],[3,4]]){
    await E(([i,j])=>{Object.assign(Game.P,{x:dcx(i),z:dcz(j)});tick(20)},[i,j]);const c=await E(()=>[Combat.on,Combat.list.length]);assert(c[0],'nobody in room '+i);await E(()=>tick(90));
    if(i===13&&j===4)await shot('valets');for(let n=0;n<40&&await E(()=>Combat.on);n++)await E(()=>{for(const q of FriendKit.goons())q.struck({dmg:1e4,part:'body'});tick(20)})}
   assert(await E(()=>Dungeon.done(0)),'gate still shut');
   const s=await E(()=>{s8().lv=3;s8().tapes=[0,2];Ride.store();const r=JSON.parse(localStorage.getItem(Ride.key));return[Ride.FIELDS.s8(r.save.s8),r.pos]});console.log(s[0].lv,s[0].tapes,s[0].shell,s[1]);assert(s[0].lv===3&&s[0].shell===1&&s[1][1]>-5);
   // The gate, the ramp, and a fall back to the top of the floor.
   const r=await E(()=>{Dungeon.go(1);Dungeon.unlock=1;Dungeon.state.sw={'1:0':1,'1:1':1,'1:2':1};tick(4);const P=Game.P;Dungeon.zones=[];const z=Dungeon.zone;Dungeon.zone=()=>{};Object.assign(P,{x:dcx(25.5),z:dcz(7),yaw:Math.PI});tick(2);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));tick(420);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));Dungeon.zone=z;return{k:Dungeon.k,y:P.y}});console.log('ramp',r);assert.equal(r.k,2);
   const w=await E(()=>{const P=Game.P;Dungeon.go(0);tick(2);const o=V3(P.x,P.y+1.5,P.z);return Guns.wall(o,V3(1,0,0),60)});assert(w<40,'bullets fly through rock');
   await E(()=>{Hero.god=0;Hero.hurt(1e4);tick(3)});await p.waitForTimeout(1200);const ko=await E(()=>{tick(3);return{on:Depths.on,hp:Game.save.hp,card:document.querySelector('#friend').textContent.slice(0,30)}});console.log('fall',ko);assert(ko.on&&ko.hp>50);await talk();await p.waitForTimeout(700);await E(()=>{Hero.god=1});
   await E(()=>Depths.leave());assert(await step(()=>!Depths.on&&!Rebuild.loading&&!UI.fading));console.log('up',await E(()=>[Game.P.x|0,Game.P.y|0,Game.P.z|0,W.ug,COL.size]))
  });
  await part('last',async()=>{
   await E(()=>{s8().shell=1;Radio.stop();Depths.begin(6);tick(4);Object.assign(Game.P,{x:12,z:0});tick(8);Dungeon.meet()});await talk();
   for(let n=0;n<3;n++){
    assert(await step(()=>Combat.boss&&!Combat.boss.dead&&Combat.boss.st!=='in',300),'fight '+n);await E(()=>{Game.P.yaw=Math.atan2(Game.P.x-Combat.boss.m.position.x,Game.P.z-Combat.boss.m.position.z);tick(40)});await shot('grid'+(n+1));
    console.log(await E(()=>[Combat.boss.k,Combat.boss.hp,Combat.list.length]));
    if(n===2){for(let i=0;i<3;i++){await E(()=>{const e=Combat.boss;FriendKit.goons().find(q=>q.goon===e).struck({dmg:1e5,part:'body'});e.m.position.z=0;tick(5);FriendKit.world(()=>Dungeon.train());for(let j=0;j<120&&e.gate;j++){e.m.position.z=0;tick(1);if(j===56&&window.pic)window.pic()}})}}
    else if(n===1)await E(()=>{for(let i=0;i<8&&Combat.boss&&!Combat.boss.dead;i++){for(const e of [...Combat.list])if(e.k==='pylon')FriendKit.goons().find(q=>q.goon===e)?.struck({dmg:1e5,part:'body'});tick(10);const e=Combat.boss;if(e&&e.open>0)FriendKit.goons().find(q=>q.goon===e)?.struck({dmg:1e5,part:'body'})}});
    else await E(()=>{const e=Combat.boss;FriendKit.goons().find(q=>q.goon===e).struck({dmg:1e5,part:'body'})});
    await step(()=>!Combat.on,60)
   }
   assert(await step(()=>Dungeon.bossDead));await E(()=>{Object.assign(Game.P,{x:Dungeon.old.position.x+2,z:Dungeon.old.position.z});tick(60)});await shot('barnaby');await talk();await talk();
   assert(await step(()=>Film.on&&!Film.on.wait,200),'no parade');console.log(await E(()=>({end:s8().end,on:Depths.on})));await E(()=>tick(200));await shot('parade');await E(()=>tick(320));assert(await step(()=>document.querySelector('#friend[open]')));await talk();
   assert(await step(()=>!Film.on&&!Rebuild.flight&&!Rebuild.loading,150));console.log('after',await E(()=>[Game.P.x|0,Game.P.z|0,Story.frozen(),Game.save.done]))
  });
  await part('film',async()=>{
   await E(()=>Film.opening());for(let i=0;i<11;i++){assert(await step(i=>Film.on&&!Film.on.wait,300),'shot '+i);const at=await E(()=>Film.on.i);await E(()=>{const o=Film.on;while(o.t<o.d*(o.i===6?.85:.55))tick(1)});await p.waitForTimeout(400);await shot('film'+(at+1));await E(()=>{const i=Film.on.i;for(let n=0;n<600&&Film.on&&Film.on.i===i&&!Film.on.out&&!Film.on.wait;n++)tick(1)})}
   assert(await step(()=>Learn9.on&&!Film.on,200),'no lesson');await E(()=>tick(20));await shot('lesson1');
   const L=async()=>console.log(await E(()=>[Learn9.step,Miss.on?.txt]));await L();
   await E(()=>{const s=Learn9.spot();Object.assign(Game.P,{x:s.x+1,z:s.z});tick(20)});await L();await shot('lesson2');
   await E(()=>{const q=Guns.everyone().find(q=>q.sc===1.5&&q.level===1);q.struck({dmg:1});tick(40)});await L();assert(await E(()=>Combat.on));
   await E(()=>{for(const q of FriendKit.goons())q.struck({dmg:1e4,part:'body'});tick(60)});for(let i=0;i<4&&await E(()=>Combat.on);i++)await E(()=>{for(const q of FriendKit.goons())q.struck({dmg:1e4,part:'body'});tick(40)});await L();
   await E(()=>{Game.save.stamps.tower=1;tick(5)});await L();assert.equal(await E(()=>Learn9.step),4)
  });
  assert.deepEqual(errors,[]);console.log('all ok')
 }catch(e){console.log('page errors',errors.slice(0,6));throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
