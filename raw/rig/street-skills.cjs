/* The seven skills beside the guns, and the goons, with "python3 play.py PORT" running:
     node raw/rig/street-skills.cjs [PORT] [PICTURE FOLDER]     PICTURES=1: only those
   Each block plays one thing with the real keys' functions and checks what came of it. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,shots='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];
 try{
  const p=await b.newPage({viewport:shots?{width:1280,height:720}:{width:960,height:540}});p.on('pageerror',e=>errors.push(e.stack.split('\n').slice(0,4).join(' | ')));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks&start=clarion`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&Traffic.ready,null,{timeout:180000});
  await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance),P=Game.P;performance.now=()=>real()+add;
   window.tick=n=>{for(let i=0;i<n;i++){if(Hud.paused)document.getElementById('pause').close();add+=1000/30;frame(performance.now())}};
   Hero.god=0;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Game.noSave=1;
   window.key=(c,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:c,bubbles:true}));
   window.tap=(k='fire',n=1)=>{Guns.press(k);tick(n);Guns.press(k,false)};
   const home=[P.x,P.y,P.z,P.yaw];window.comeBack=()=>{[P.x,P.y,P.z,P.yaw]=home;P.pitch=-.05;P.kx=P.kz=0;tick(2)};
   window.stop=()=>{comeBack();FriendKit.lose();Events.clear();Police.clear();key('KeyW',false);key('KeyS',false);key('ShiftLeft',false);Moves.stand();Moves.fill();Game.save.hp=Hero.stat('health');Guns.press('aim',false);Guns.press('fire',false);Sneak.veil=0;tick(3)};
   window.learn=(...l)=>{Skills.clear('',1);for(const s of Skills.S)Skills.set(s.id,100);while(Skills.points()<90)Skills.gift(20);for(const a of l)if(!Skills.buy(...a))throw Error('could not buy '+a+': '+Skills.lock(...a))};
   window.face=(q,n=8)=>{for(let j=0;j<n;j++){const c=W.cam.position;P.yaw=Math.atan2(-(q.x-c.x),-(q.z-c.z));P.pitch=Math.atan2(q.y+.75*(q.sc||1)-c.y,Math.hypot(q.x-c.x,q.z-c.z));tick(1)}};
   /* One goon, far metres ahead, that stays there unless told otherwise. */
   window.one=(k,far=1.4,o={})=>{const a=P.yaw;const x=P.x-Math.sin(a)*far,z=P.z-Math.cos(a)*far,g=Rebuild.ground(x,z,P.y+.1,0),e=Events.goon(k,x,g?.h??P.y,z,o);if(!Events.fight)Events.start([],{max:3});e.hp=e.max=1e4;return e}
  });
  const run=async(name,f)=>{const o=await p.evaluate(f);console.log(name,JSON.stringify(o));assert.deepEqual(errors,[],name);return o};
  let o;if(!process.env.PICTURES){
  o=await run('moves',()=>{
   stop();learn();const P=Game.P,r={max:Moves.max()};key('ShiftLeft');key('KeyW');tick(45);r.run=Math.hypot(P.kx,P.kz);r.left=Moves.stamina;key('ShiftLeft',false);key('KeyW',false);tick(90);r.back=Moves.stamina;
   key('KeyQ');tick(12);r.low=Hero.size;key('KeyW');tick(20);r.creep=Math.hypot(P.kx,P.kz);key('KeyW',false);key('KeyQ');tick(20);r.up=Hero.size;
   const s=Moves.stamina;Hero.dodge(1,0);tick(2);r.dash=s-Moves.stamina;Moves.spend(999);tick(1);key('KeyW');key('ShiftLeft');tick(10);r.out=Moves.running;
   stop();learn(['mo',0,1],['mo',1,1],['mo',1,2]);key('KeyW');key('ShiftLeft');tick(20);key('KeyQ');tick(4);r.slide=Moves.sliding;tick(40);r.after=Moves.crouched;stop();return r});
  assert.ok(o.left<o.max&&o.back>o.max-2&&o.low<.75&&o.up>.95&&o.creep<o.run*.45&&o.dash>8&&!o.out&&o.slide);
  o=await run('hits',()=>{
   const r={};Object.assign(Game.save.items,{karambit:1,butterfly:1,bat:1,chair:1,whizgun:1,cannon:1});
   for(const w of['karambit','butterfly','hoagie','bat','pretzel','chair','whiz','cannon']){stop();learn();const e=one('cone',/pretzel|chair|whiz|cannon/.test(w)?5:1.5);e.stun=99;if(!Guns.equip(w))throw Error('no '+w);tick(12);face(e);const x=Skills.part(Guns.kind(w)==='knife'?'kn':'bl');Guns.press('fire');for(let i=0;i<30;i++){e.stun=99;if(w==='chair'&&i%15===1)Guns.press('fire');tick(1)}Guns.press('fire',false);tick(20);r[w]=Math.round(1e4-e.hp)}stop();return r});
  for(const w in o)assert.ok(o[w]>0,w+' hits');
  o=await run('perks',()=>{
   const r={};stop();learn(['kn',0,1],['kn',1,1]);let e=one('cone',1.5);e.stun=99;Guns.equip('karambit');tick(12);face(e);tap('fire',1);tick(14);r.bleed=!!e.bleed;
   stop();learn(['bl',0,1],['bl',1,1],['bl',1,2],['bl',1,3]);e=one('plate',1.5);e.stun=1;Guns.equip('bat');tick(8);face(e,4);tap('fire',1);tick(8);r.cracked=e.cracked>0;
   stop();learn();e=one('plate',6);e.a=Math.atan2(Game.P.x-e.x,Game.P.z-e.z);e.hk=99;Guns.equip('pistol');tick(5);r.front=Goons.guard(e,{},100);e.a+=Math.PI;r.behind=Goons.guard(e,{},100);
   stop();learn();Guns.equip('bat');tick(8);e=one('cone',1.3);Guns.press('aim');tick(2);r.block=Melee.blocking();let hp=Game.save.hp;Hero.hurt(20);r.parry=hp-Game.save.hp;r.stun=e.stun>0;tick(20);hp=Game.save.hp;e.hp=0;Hero.hurt(20);r.held=+(hp-Game.save.hp).toFixed(1);
   stop();learn(['to',0,1],['to',1,1],['to',1,2],['to',1,3]);Game.save.hp=5;Hero.hurt(50);r.stubborn=Game.save.hp;r.down=Hero.down;stop();
   learn();Game.save.hp=10;tick(30*60);r.half=Game.save.hp/Hero.stat('health');learn(['to',0,1],['to',1,1]);tick(30*40);r.full=Game.save.hp/Hero.stat('health');stop();return r});
  assert.ok(o.bleed&&o.cracked&&o.front<30&&o.behind===100&&o.block&&o.parry===0&&o.stun&&o.held<6&&o.held>0&&o.stubborn>=1&&!o.down&&o.half<.55&&o.full>.9);
  o=await run('sneak',()=>new Promise(async done=>{
   const r={};stop();learn(['sn',0,1],['sn',1,1],['sn',1,2]);Hero.god=1;Goons.Crews.spawn({near:1,list:['cone','ticket']});for(let i=0;i<60&&!Goons.Crews.L.length;i++){tick(2);await new Promise(f=>setTimeout(f,40))}
   const c=Goons.Crews.L[0];if(!c)return done({none:1});const P=Game.P,e=c.a[0];for(const q of c.a)q.aw=0;
   key('KeyQ');e.home=e.a;const put=d=>{P.x=e.x-Math.sin(e.a)*d;P.z=e.z-Math.cos(e.a)*d;P.y=Hero.floor=e.y};put(1.2);tick(2);put(1.2);tick(1);r.prompt=FriendKit.uses.length>0;r.calm=!c.hot;const n=c.a.length;
   Guns.hurt(e,20,'chest',V3(0,0,1),1,'karambit',{melee:1});r.took=Math.round(e.max-e.hp);tick(1);r.quiet=!c.hot;const e2=c.a.find(q=>q.up);if(e2)Guns.hurt(e2,2,'chest',V3(0,0,1),1,'pistol');tick(2);r.hot=!!c.hot;r.joined=Events.goons.length;stop();Hero.god=0;done(r)}));
  assert.ok(!o.none&&o.calm&&o.took>75&&o.quiet&&o.hot&&o.joined);
  o=await run('hustle',()=>{const r={};stop();learn(['hu',0,1],['hu',0,2],['hu',0,3]);const c=Ride.cash;Ride.earn(100,'');r.got=Ride.cash-c;Ride.earn(100,'',true,1);r.flat=Ride.cash-c-r.got;return r});
  assert.ok(o.got>150&&o.flat===100);
  o=await run('goons',()=>{
   const r={};for(const k of['cone','boot','pigeon','ticket','fan','honker','ghost','hook','drone','plate','crewp','crewb','crews','crewr']){stop();learn();Guns.equip('hands');const e=one(k,7);let lost=0,slow=0;if(k==='drone')key('KeyS');for(let i=0;i<330;i++){const h=Game.save.hp;tick(1);lost+=Math.max(0,h-Game.save.hp);slow=Math.max(slow,Game.slow||0);if(Game.save.hp<50)Game.save.hp=100}r[k]=Math.round(lost)}
   stop();Skills.set('hg',100);r.pool=Goons.pool().join(' ');return r});
  for(const k in o)if(k!=='pool')assert.ok(o[k]>0,k+' hurts');
  }
  if(shots){
   const snap=async(n,f)=>{await p.evaluate(f);await p.evaluate(()=>{window.renderFrame=draws;tick(2);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`});assert.deepEqual(errors,[],n)};
   await p.evaluate(()=>{Hero.god=1;Game.save.chase=true;for(const k of['bat','karambit','butterfly','chair','whizgun','cannon'])Game.save.items[k]=1;W.day=.5});
   await snap('crouch',()=>{stop();Guns.equip('bat');key('KeyQ');tick(25)});
   await snap('block',()=>{stop();Guns.equip('bat');const e=one('crewb',3);e.cd=9;Guns.press('aim');tick(10)});
   await snap('goons',()=>{stop();Guns.equip('pistol');const P=Game.P,a=P.yaw;for(const [k,d,s] of[['plate',6,-2.2],['ghost',7,-.8],['drone',6.5,.6],['hook',7,1.9],['crewr',9,3]]){const e=one(k,d);e.x+=Math.cos(a)*s;e.z-=Math.sin(a)*s;e.stun=.3}P.pitch=-.05;tick(20)});
   await snap('knife-first',()=>{stop();Game.save.chase=false;Guns.equip('karambit');tick(30)});
   await p.evaluate(()=>{stop();Game.save.chase=true;Hero.god=1;learn();Goons.Crews.spawn({near:1,list:['crewb','ghost','boot']})});for(let i=0;i<40&&!await p.evaluate(()=>(tick(2),Goons.Crews.L.length));i++)await p.waitForTimeout(50);
   await snap('crew',()=>{const c=Goons.Crews.L[0],P=Game.P,a=c.q.a;P.x=c.x-Math.sin(a)*9;P.z=c.z-Math.cos(a)*9;P.y=Hero.floor=c.y;P.yaw=Math.atan2(-(c.x-P.x),-(c.z-P.z))+.12;P.pitch=-.08;Hero.god=0;Moves.spend(70);key('KeyQ');tick(14);for(const e of c.a)e.aw=.5});
   await snap('wheel',()=>{stop();for(const w of GUNS)Guns.give(w);Loadout.open();tick(2)});await p.evaluate(()=>UI.card(null));
   await p.evaluate(()=>{learn(['to',0,1]);key('KeyK')});await p.waitForTimeout(400);await p.screenshot({path:`${shots}/skills.png`})
  }
  console.log('ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
