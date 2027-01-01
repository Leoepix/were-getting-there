/* Musician missions and side stories on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/side-stories.cjs [PORT] [dream,rooms,wheels,storage,rave,spa,river] [PICTURE FOLDER]
   Parts don't depend on each other, so several can run at once. */
const {chromium}=require('playwright'),[,,port=8172,what='dream,rooms,wheels,storage,rave,spa,river',shots='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];let bad=0,at='boot';
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&Traffic.ready,null,{timeout:180000});
  await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){if(Hud.paused)document.getElementById('pause').close();add+=33;frame(performance.now())}};
   Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;UI.fade=f=>Promise.resolve(f?.());window.rest=ms=>new Promise(f=>setTimeout(f,ms));window.said=[];const t=UI.toast;UI.toast=function(a,b,c){said.push(a+' / '+b);return t.call(this,a,b,c)};
   window.E=()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true}));
   // The open card, and its buttons by the start of their words.
   window.top_=()=>document.querySelector('dialog[open]:not(#mini-host)')||(document.querySelector('#mini-host')?.open?document.querySelector('#card'):null);window.card=()=>{const d=top_();return d?d.innerText.replace(/\s+/g,' ').slice(0,90):null};
   window.click=w=>{const d=top_();const b=d&&[...d.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(w));if(!b)return false;b.click();return true};
   // Read a conversation through: pick the first answer each time, or the one named.
   window.hear=async(w,n=30)=>{for(let i=0;i<n;i++){await rest(8);tick(1);const d=top_();if(!d)return true;if(w&&click(w))continue;const b=d.querySelectorAll('button');if(!b.length)return false;b[0].click()}return !card()};
   window.cash=()=>Game.save.cash;window.wipe=()=>{for(let i=0;i<60&&Combat.on;i++){for(const g of FriendKit.goons())g.struck({dmg:1e5,part:'body'});tick(12)}return !Combat.on};
   // Stand at a quest's spot with the map there loaded.
   window.visit=async id=>{const q=Quests.by[id];await Quests.go(id);for(let i=0;i<80&&!q.g;i++){tick(4);await rest(20)}await Quests.go(id);tick(6);return !!q.g};
   window.fly=async o=>{for(let i=0;i<40;i++){if(await Rebuild.go(o))return true;tick(1);await rest(30)}return false};
   // Put the player, or the car they are in, on the goal.
   window.calm=async n=>{for(let i=0;i<n;i++){tick(1);for(let k=0;k<200&&Rebuild.loading;k++)await rest(20)}};
   window.hop=async()=>{const m=Marks.a.find(m=>m.tag==='miss');if(!m)return false;const v=Driver.on,to={x:m.x,z:m.z};for(let k=0;k<200&&Rebuild.loading;k++)await rest(20);await fly({n:'hop',...to,street:v?1:0});const y=FriendKit.ground(to.x,to.z)??Game.P.y;if(v){if(Driver.on!==v){Driver.cars.includes(v)||Driver.cars.push(v);Driver.enter(v)}Object.assign(v,to);if(v.rd)Object.assign(v.rd,{vx:0,vz:0})}Object.assign(Game.P,{...to,y});for(let i=0;i<30&&Marks.a.includes(m);i++){if(m.y!==null){if(v)Object.assign(v,{x:m.x,z:m.z});Object.assign(Game.P,{x:m.x,z:m.z,y:m.y})}await calm(3)}return true};
   // The stage shows are tested in minigames.cjs; here they are simply won.
   const run=Mini.run;window.runs=[];window.winShows=()=>{Mini.run=(id,n,f)=>{runs.push(id);f(3)}};window.realShows=()=>{Mini.run=run}});
  const pic=async n=>{if(!shots)return;await p.evaluate(()=>{window.renderFrame=draws;tick(3);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})};
  const step=async(n,f,a)=>{at=n;const k=errors.length;try{const o=await p.evaluate(f,a);console.log(n,JSON.stringify(o));if(o?.bad||errors.length>k){bad++;console.log('BAD',n,errors.slice(k).join('\n'))}return o}catch(e){bad++;console.log('BAD',n,String(e.message).slice(0,700))}};
  const has=w=>what.split(',').includes(w);
  if(has('dream')){
   await step('meek',async()=>{const g=await visit('meek');winShows();E();tick(1);const c=card();click('Talk');await hear();tick(4);return{bad:!g||!c||!Miss.on||!Driver.on,c,txt:Miss.on?.txt,car:Driver.on?.K?.n}});await pic('dream-1');
   await step('five corners',async()=>{const l=[];for(let i=0;i<5;i++){const m=Marks.a.find(m=>m.tag==='miss');l.push([Math.round(m?.x),Math.round(m?.z)]);await hop();tick(3)}return{bad:!StarMissions.meek.truck,l,n:Miss.on?.n,on:!!Driver.on}});
   await step('the truck',()=>{const v=Driver.on;let n=0;const a=[];while(StarMissions.meek.truck&&n++<1500){const t=StarMissions.meek.truck();if(n%20===1){const y=FriendKit.ground(t.x,t.z,Game.P.y);a.push(y===null)}if(n===200)break;Object.assign(v,{x:t.x+8,z:t.z+1});tick(1)}return{bad:!StarMissions.meek.truck,lost:a.filter(x=>x).length,n,txt:Miss.on?.txt}});await pic('dream-2');
   await step('caught',()=>{const v=Driver.on;let n=0;while(StarMissions.meek.truck&&n++<1500){const t=StarMissions.meek.truck();Object.assign(v,{x:t.x+8,z:t.z+1});tick(1)}return{bad:StarMissions.st('meek')!==1||!/doors/.test(Miss.on?.n),n,st:StarMissions.st('meek'),on:Miss.on?.n}});
   await step('the hill',async()=>{const c=Game.save.cash;await hop();tick(4);await hear();tick(2);return{bad:StarMissions.st('meek')!==9||Game.save.cash-c!==1200||Miss.on||!runs.includes('dream'),runs,paid:Game.save.cash-c,pack:Game.save.items.pack,card:card()}});
   await step('after',()=>{click('Ride on');const v=Driver.spawn('bandit',{x:Game.P.x+3,z:Game.P.z,yaw:0});if(v)Driver.enter(v);tick(5);const n=StarMissions.pack.length;if(Driver.on)Driver.leave();tick(3);return{bad:v&&n!==2||StarMissions.pack.length,n}})
  }
  if(has('rooms')){
   await step('uzi',async()=>{const g=await visit('uzi');winShows();tick(6);const q=Quests.by.uzi;Game.P.yaw=q.spot.a;return{bad:!g,near:Quests.near?.id,y:q.spot.y}});await pic('rooms-1');
   await step('hunt',async()=>{E();tick(1);const c=card();click('Go in');await hear();tick(3);const got=[];for(let i=0;i<4&&Miss.on;i++){const b=Marks.a.filter(m=>m.tag==='miss')[0];await fly({n:'s',x:b.x,z:b.z});const y=FriendKit.ground(b.x,b.z);Object.assign(Game.P,{x:b.x,z:b.z});tick(1);if(Quests.near)0;const n=Game.save.ms.snd.length;for(let i=0;i<30&&b.y===null;i++)await calm(3);Object.assign(Game.P,{x:b.x,z:b.z});for(let k=0;k<400&&Game.save.ms.snd.length===n;k++)tick(1);got.push([b.i,y===null?'no ground':+y.toFixed(1),Game.save.ms.snd.length])}return{bad:StarMissions.st('uzi')!==1,c,got}});
   await step('beat',async()=>{await visit('uzi');E();tick(1);await hear(null,1);await rest(30);const c=card();return{bad:!c,c}});await pic('rooms-2');
   await step('beat made',async()=>{const q=s=>document.querySelector(`#card [data-c="${s}"]`);click('That');const early=StarMissions.st('uzi');for(const c of['0,0','0,3','1,6','1,7','2,0','2,9','3,13'])q(c).click();click('That');await rest(20);const c=card();await hear('One minute');return{bad:early!==1||StarMissions.st('uzi')!==2||!Game.save.ms.beat,c,beat:Game.save.ms.beat}});
   await step('drive',async()=>{await visit('uzi');E();tick(1);await hear('Keys');tick(30);const t=Miss.on?.txt,on=!!Driver.on;const c=Game.save.cash;await hop();tick(4);await hear();return{bad:StarMissions.st('uzi')!==9||Game.save.cash-c!==1500,t,on,card:card(),said:said.slice(-3)}});
   await step('underglow',()=>{click('One more');const v=Motor.give('comet','#223344');const c=Driver.spawn('comet',{x:Game.P.x+4,z:Game.P.z,yaw:0});if(!c)return{bad:1};c.gid=v.id;Driver.enter(c);tick(3);const g=W.scene.getObjectByName('Underglow');const o={bad:!g?.visible,a:Game.save.under,b:StarMissions.recolor()};return o});await pic('rooms-3')
  }
  if(has('wheels')){
   await step('marcus',async()=>{const g=await visit('juice');E();tick(1);const c=card();click('Talk');await hear();tick(3);return{bad:!g||!Miss.on,c,txt:Miss.on?.txt}});await pic('wheels-1');
   await step('bags',async()=>{const l=[];for(let i=0;i<2;i++){await hop();tick(3);l.push(Miss.on?.txt)}return{bad:!/jet/i.test(Miss.on?.txt||''),l}});
   await step('the jet',async()=>{const m=Marks.a.find(m=>m.tag==='miss');const q=Rebuild.land(m.x+6,Game.P.y+3,m.z+9)||m;await fly({n:'j',x:q.x,z:q.z});Game.P.yaw=Math.atan2(Game.P.x-m.x,Game.P.z-m.z);tick(5);return{y:Game.P.y,jet:!!W.scene.getObjectByName('Story')}});await pic('wheels-2');
   await step('talk',async()=>{await hop();tick(3);const right=JUICE.R.map(r=>r.slice(1).find(a=>a[1])[0]);const seen=[];for(let i=0;i<40&&card();i++){await rest(8);tick(1);const c=card();if(!right.some(t=>click(t))){const b=document.querySelector('dialog[open] button');b?.click()}seen.push(c?.slice(0,30))}tick(3);return{bad:!/Walk him/.test(Miss.on?.txt||''),txt:Miss.on?.txt,n:seen.length}});
   await step('walk',async()=>{const m=Marks.a.find(m=>m.tag==='miss'),P=Game.P;let n=0;while(Miss.on&&n++<3000){const d=Math.hypot(m.x-P.x,m.z-P.z);if(d<1)break;P.x+=(m.x-P.x)/d*.14;P.z+=(m.z-P.z)/d*.14;P.y=FriendKit.ground(P.x,P.z,P.y)??P.y;tick(1)}await rest(20);const c=card();return{bad:StarMissions.st('juice')!==9||!Game.save.items.nine,n,c,said:said.slice(-2)}});
   await step('pendant',()=>{click('Go get');tick(5);Hero.god=0;Hero.hurt(1e5);tick(3);const a=Hero.down,hp=Game.save.hp;Hero.god=1;return{bad:a||!(hp>0),hp}})
  }
  if(has('storage')){
   await step('ally',async()=>{const g=await visit('lotti');E();tick(1);const c=card();click('Hear');await hear('Let’s',8);return{bad:!g||StarMissions.st('lotti')!==1,c}});
   await step('front',async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());UI.card(null);const g=await visit('storage');const q=Quests.by.storage,s=q.spot;const p=L2W({x:s.x,z:s.z,ry:s.a},3,13);const l=Rebuild.land(p.x,s.y+1,p.z)||p;Object.assign(Game.P,{x:l.x,z:l.z,y:l.y??s.y,yaw:s.a,pitch:.12});tick(3);return{bad:!g,y:s.y,d:Math.hypot(l.x-p.x,l.z-p.z)}});await pic('storage-1');
   await step('photo',()=>{const w=Snapshot.more.find(m=>m.n==='The warehouse'),a=w.at();w.shot();return{bad:!a||!(Game.save.ms.bits&1),a}});
   await step('van',async()=>{StarMissions.job.van();tick(2);await hop();tick(3);const on=!!Driver.on;await hop();tick(3);return{bad:!on||!(Game.save.ms.bits&2),on,bits:Game.save.ms.bits,said:said.slice(-2)}});
   await step('alarm',async()=>{StarMissions.job.alarm();tick(2);await hop();tick(4);const f=Combat.on;const w=wipe();tick(20);return{bad:!f||StarMissions.st('lotti')!==2,f,w,bits:Game.save.ms.bits}});
   await step('raid in',async()=>{await visit('storage');E();await rest(40);tick(4);return{bad:!SideRoom.on,y:Game.P.y,goal:document.querySelector('#goal')?.innerText}});await pic('storage-2');
   await step('boxes',()=>{let n=0,waves=0;for(let k=0;k<12&&n<4;k++){for(let i=0;i<60&&!Combat.on;i++)tick(2);if(Combat.on){waves++;if(!wipe())return{bad:1,k}}const t=Inn.th.find(t=>!t.off?.()&&/^Take/.test(typeof t.t==='function'?t.t():t.t));if(!t)break;Object.assign(Game.P,{x:t.x,z:t.z});tick(3);E();tick(3);n=4-Inn.th.filter(t=>!t.off?.()&&/^Take/.test(t.t)).length}return{bad:n!==4||waves!==3,n,waves}});
   await step('out',async()=>{wipe();const t=Inn.th.find(t=>t.out);Object.assign(Game.P,{x:t.x,z:t.z-.3});tick(3);E();for(let i=0;i<80&&!Miss.on;i++){await rest(20);tick(1)}tick(3);return{bad:SideRoom.on||!Miss.on||!Driver.on||!W.city.visible,st:StarMissions.st('lotti'),on:Miss.on?.n,car:Driver.on?.K?.n,hid:W.scene.children.filter(c=>!c.visible).length}});
   await step('home',async()=>{for(let i=0;i<100;i++)tick(1);const heat=Police.n,c=Game.save.cash;await hop();tick(4);return{bad:StarMissions.st('lotti')!==9||Game.save.cash-c!==1800,heat,paid:Game.save.cash-c,card:card()}});
   await step('saved',()=>{Ride.store();const s=JSON.parse(localStorage.getItem(Ride.key)).save;return{bad:s.ms.lotti!==9,ms:Ride.FIELDS.ms(s.ms)}})
  }
  if(has('rave')){
   await step('woods',async()=>{const g=await visit('rave');const q=Quests.by.rave,s=q.spot,p=L2W({x:s.x,z:s.z,ry:s.a},1.5,7.5),l=Rebuild.land(p.x,s.y+1,p.z)||p;Object.assign(Game.P,{x:l.x,z:l.z,y:l.y??s.y,yaw:s.a+.1,pitch:0});tick(6);return{bad:!g,y:s.y}});await pic('rave-1');
   await step('mic',async()=>{await visit('rave');E();tick(1);const c=card();await hear('Step',1);await rest(10);const d=card();click('Take');await rest(40);tick(4);return{bad:!DeadAir.on||!Combat.boss,c,d,y:Game.P.y,hp:Combat.boss?.hp}});await step('scare',()=>{tick(60);return{x:Game.P.x,z:Game.P.z}});await pic('rave-2');
   // Play a set: do what the goal line says.
   await p.evaluate(()=>{window.play=i=>{const F=GuestFight,P=Game.P,seen=new Set(),go=(x,z)=>Object.assign(P,{x,z,y:-40});let n=0;for(;n<2500&&F.on&&F.index===i&&Combat.on&&!card();n+=4){Hero.god=1;seen.add(F.shield);const c=F.pads.find(q=>q.state==='charged');if(F.shield==='rescue'){go(0,-12);tick(8);E()}else if(c){go(c.x,c.z+.3);tick(8);E()}else if(F.shield==='scream'){const t=F.pads.find(q=>q.state==='target');if(F.lock)go(0,0);else if(t)go(t.x,t.z)}else if(F.shield==='mix'){go(0,0);for(const g of FriendKit.goons())g.struck({dmg:120,part:'body'})}else{go(0,4);for(const g of FriendKit.goons())g.struck({dmg:160,part:'body'})}tick(4)}return{n,seen:[...seen],on:F.on,card:card()}}});
   await step('leor',async()=>{const o=play(0);await rest(20);tick(2);return{...o,bad:!Game.save.guest.checkpoint||!card(),card:card()}});await pic('rave-3');
   await step('lost',async()=>{await hear('Take on CJ',4);tick(5);const i=GuestFight.index;Hero.god=0;Hero.hurt(1e5);tick(2);const c=card();click('Retry');tick(4);return{bad:i!==1||!/Signal/.test(c)||!Combat.on||Hero.down,i,c,hp:Game.save.hp}});
   await step('cj',async()=>{const c=Game.save.cash;const o=play(1);for(let i=0;i<60&&DeadAir.on;i++)await rest(30);await rest(60);tick(2);const d=card();await hear('The crowd');return{...o,bad:DeadAir.on||!W.city.visible||Game.save.guest.reward!=='crowd'||Game.save.cash-c<2000,paid:Game.save.cash-c,d,guest:Game.save.guest}});
   await step('crowd',()=>{Game.save.hp=40;Game.streetFight(['crewb'],{max:1});tick(20);wipe();tick(5);const hp=Game.save.hp;Game.save.guest.reward='ice';return{bad:hp<49||Bag.room()!==12,hp,room:Bag.room()}})
  }
  if(has('spa')){
   await step('front',async()=>{const g=await visit('spa'),s=Quests.by.spa.spot,p=L2W({x:s.x,z:s.z,ry:s.a},2,10),l=Rebuild.land(p.x,s.y+1,p.z)||p;Object.assign(Game.P,{x:l.x,z:l.z,y:l.y??s.y,yaw:s.a+.1,pitch:.1});tick(4);return{bad:!g,y:s.y}});await pic('spa-1');
   await step('in',async()=>{await visit('spa');const c=Quests.near?.id;E();for(let i=0;i<150&&!SpaCity.on;i++){await rest(50);tick(1)}tick(10);Object.assign(Game.P,{x:0,z:-3.2,yaw:0});tick(5);return{bad:!SpaCity.on||!Spa.v,c,items:Spa.items.length,goal:document.querySelector('#depth-goal')?.innerText,task:Inn.task}});await pic('spa-2');
   await step('he wakes',()=>{Object.assign(Game.P,{x:0,z:-13});tick(8);const a=Spa.v.st;tick(90);return{bad:a!=='intro',a,b:Spa.v.st,v:[Spa.v.x,Spa.v.z]}});
   await step('face',()=>{const v=Spa.v;Object.assign(v,{x:0,z:-14,st:'stun',t:9});Object.assign(Game.P,{x:0,z:-10.6,yaw:0,pitch:0});tick(12);return{}});await pic('spa-3');
   await step('locker',()=>{const t=Inn.th.find(t=>typeof t.t==='function'&&/locker/.test(t.t()));Object.assign(Game.P,{x:t.x,z:t.z});tick(8);E();tick(3);const h=!!Spa.hide;E();tick(2);return{bad:!h||!!Spa.hide}});
   await step('two needles',async()=>{const c=Game.save.cash=100;const P=Game.P;let n=0;while(SpaCity.on&&n++<900){if(Spa.v&&Spa.v.st!=='lunge'&&Spa.v.st!=='gloat'){Object.assign(P,{x:0,z:-14});Object.assign(Spa.v,{x:0,z:-15.3});if(!['chase','miss'].includes(Spa.v.st))Spa.v.st='chase'}tick(1);if(Game.down)await rest(10)}await rest(200);tick(2);const d=card();click('Get up');return{bad:SpaCity.on||!/injections/.test(d),n,d,cash:Game.save.cash,hp:Game.save.hp,down:Game.down}});
   await step('reta',async()=>{await visit('spa');SpaCity.enter(0);for(let i=0;i<100&&!SpaCity.on;i++)await rest(30);tick(4);const P=Game.P;for(const q of Spa.items){Object.assign(P,{x:q.x,z:q.z});tick(6);if(!q.got)E();tick(1)}const have=Spa.have+Spa.used;for(let i=0;i<400&&!Spa.won;i++){const v=Spa.v;Object.assign(P,{x:0,z:-12});Object.assign(v,{x:0,z:-17});if(v.st==='wait')Spa.wake();if(Spa.can()){tick(6);E()}tick(5)}return{bad:have!==6||!Spa.won,have,used:Spa.used,won:Spa.won,best:Game.save.spa.best}});
   await step('shukun',async()=>{for(let i=0;i<50;i++)tick(2);Object.assign(Game.P,{x:-8.4,z:-35.9,yaw:0});tick(8);return{bad:!Spa.sk?.userData.p}});await pic('spa-4');
   await step('free',async()=>{const c=Game.save.cash;Object.assign(Game.P,{x:7.2,z:-40.2});tick(8);E();const pass=Game.save.items.steakpass;Object.assign(Game.P,{x:-8.4,z:-35.9});tick(8);E();await hear();for(let i=0;i<80&&SpaCity.on;i++)await rest(30);await rest(100);tick(6);return{bad:!pass||!Game.save.spa.free||SpaCity.on||Game.save.cash-c!==300||!Cast.get('shukun'),pass,paid:Game.save.cash-c,chase:Game.save.chase}});
   await step('outside',async()=>{await visit('spa');const A=Cast.get('shukun'),p=L2W({x:A.x,z:A.z,ry:A.ry},-.6,3);Object.assign(Game.P,{x:p.x,z:p.z,yaw:A.ry});tick(40);const q=Quests.by.steaks||Quests.list.find(q=>q.food?.some(f=>/heesesteak/.test(f[0])));Bag.stand(q);const t=[...document.querySelectorAll('#inventory button')].map(b=>b.textContent).filter(t=>/free/.test(t));document.querySelector('#inventory').close();return{bad:!A.m||!t.length,t}});await pic('spa-5')
  }
  if(has('river')){
   await p.evaluate(()=>{window.S=()=>Mini.S;
    window.sail=async()=>{for(let i=0;i<200&&!Mini.cur;i++){await rest(50);tick(1)}if(!Mini.cur)return false;tick(90);for(let i=0;i<3;i++){E();tick(130)}for(let i=0;i<400&&!S().wave;i++)tick(2);return S().wave===1};
    window.home=async()=>{for(let i=0;i<2500&&Mini.cur;i++){tick(1);if(S()?.coming&&!S().there)await rest(20)}for(let i=0;i<300&&RiverQuest.busy;i++)await rest(30);tick(5);return !Mini.cur&&!MiniHost.on}});
   await step('radio',async()=>{const g=await visit('river'),s=Quests.by.river.spot,p=L2W({x:s.x,z:s.z,ry:s.a},.6,4);Object.assign(Game.P,{x:p.x,z:p.z,yaw:s.a+.1});tick(5);return{bad:!g,s}});await pic('river-1');
   await step('chant',async()=>{await visit('river');E();tick(1);const c=card();click('Send');tick(1);return{bad:RiverQuest.state().phase!=='alert',c,d:card()}});
   await step('wave 1',async()=>{click('Take');const ok=await sail();tick(40);return{bad:!ok,e:S()?.enemies.map(e=>[e.name,e.hp]),ground:S()?.shore.root.position.y}});await pic('river-2');
   await step('guns',()=>{const E0=S().enemies.reduce((a,e)=>a+e.hp,0);Inp.down=Inp.mini.down=true;for(let i=0;i<400;i++){Inp.mini.down=true;tick(1)}Inp.down=Inp.mini.down=false;return{bad:!(S().enemies.reduce((a,e)=>a+e.hp,0)<E0),E0,now:S().enemies.map(e=>e.hp),ship:S().ship.hp}});
   await step('jet',()=>{S().action='3';tick(60);return{seat:S().seat,bad:S().seat!==2}});await pic('river-3');
   await step('shore gun',()=>{S().action='2';tick(60);return{seat:S().seat,bad:S().seat!==1}});await pic('river-4');
   await step('won',async()=>{const c=Game.save.cash;let w=[];for(let i=0;i<900&&!S().over;i++){if(!w.includes(S().wave))w.push(S().wave);S().ship.hp=100;for(const e of S().enemies)e.hp=0;tick(2)}const over=S().over;const ok=await home();return{bad:!ok||!w.includes(3)||RiverQuest.state().phase!=='won'||Game.save.cash-c!==300||!W.city.visible,w,over,paid:Game.save.cash-c,card:card()}});
   await step('lost',async()=>{click('Back');RiverQuest.state().phase='alert';RiverQuest.begin();const ok=await sail();for(let i=0;i<3000&&!S().over;i++){S().ship.hp=Math.min(S().ship.hp,1);S().repair=false;tick(1)}const o=S().over;for(let i=0;i<400&&Mini.cur&&!S().there;i++){tick(1);if(S().coming)await rest(20)}for(let i=0;i<60;i++)tick(1);return{bad:!ok||RiverQuest.state().phase!=='lost'||!S()?.impact,o,standing:Stadiums.ruins.size}});await pic('river-5');
   await step('after',async()=>{for(let i=0;i<1000&&Mini.cur&&S().over>2;i++)tick(1);return{over:S()?.over}});await pic('river-6');
   await step('ruins',async()=>{const ok=await home(),c=card();click('Back');const l=RiverQuest.spot();await fly({n:'f',x:-243,z:5190});for(let i=0;i<60;i++){tick(2);await rest(10)}const q={x:-243,z:5165};const L=Rebuild.land(q.x+5,8,q.z+30)||q;Object.assign(Game.P,{x:L.x,z:L.z,y:L.y,yaw:Math.atan2(L.x-q.x,L.z-q.z),pitch:.25});tick(4);return{bad:!ok||Stadiums.ruins.size!==3||!RiverQuest.ruined,c,y:L.y,use:document.querySelector('#prompt')?.innerText,seat:Stadiums.floor(-329,5727,8)}});await pic('river-7');
   await step('saved',async()=>{Ride.store();const s=JSON.parse(localStorage.getItem(Ride.key)).save;RiverQuest.state().phase='quiet';tick(3);for(let i=0;i<60;i++){tick(2);await rest(10)}return{bad:s.river.phase!=='lost'||Stadiums.ruins.size||RiverQuest.ruined||Stadiums.floor(-329,5727,8)===null,f:Stadiums.floor(-329,5727,8)}})
  }
 }finally{await b.close()}
 for(const e of errors)console.log('ERROR',e);process.exit(bad||errors.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
