/* Bank heists, Tow Crew lots and traffic jams on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/heists.cjs [PORT] [fronts,loud,quiet,lost,lots,jams] [PICTURE FOLDER]
   Parts don't depend on each other, so several can run at once. */
const {chromium}=require('playwright'),[,,port=8172,what='fronts,loud,quiet,lost,lots,jams',shots='']=process.argv;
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
   window.prompts=()=>{const l=[];HeistCity.prompts((x,y,z,r,t,f)=>l.push({x,z,r,t,f,d:Math.hypot(x-Game.P.x,z-Game.P.z)}));return l};
   window.put=(x,z,yaw=0)=>Object.assign(Game.P,{x:VX+x,y:VY,z,yaw,kx:0,kz:0});
   // Walk up to the thing with this label and press the real key.
   window.press=t=>{const q=prompts().find(q=>q.t.startsWith(t));if(!q)return false;Object.assign(Game.P,{x:q.x,z:q.z+.6});tick(6);E();tick(2);return true};
   window.wipe=()=>{for(let i=0;i<40&&Combat.on;i++){for(const g of FriendKit.goons())g.struck({dmg:1e5,part:'body'});tick(12)}return !Combat.on}});
  const pic=async n=>{if(!shots)return;await p.evaluate(()=>{window.renderFrame=draws;tick(3);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})};
  const step=async(n,f,a)=>{at=n;const k=errors.length;try{const o=await p.evaluate(f,a);console.log(n,JSON.stringify(o));if(o?.bad||errors.length>k){bad++;console.log('BAD',n,errors.slice(k).join('\n'))}return o}catch(e){bad++;console.log('BAD',n,String(e.message).slice(0,700))}};
  const has=w=>what.split(',').includes(w);
  if(has('fronts')){
   await step('closed',async()=>{const q=Quests.by['bank-center'];q.run();return{bad:document.querySelector('dialog[open]')||q.hint()!=='Opens at level 7',hint:q.hint()}});
   for(const id of['center','south','kenz','hill','yard']){await step(id,async id=>{const q=Quests.by['bank-'+id];await Quests.go(q.id);for(let i=0;i<60&&!q.g;i++){tick(4);await rest(20)}if(!q.g)return{bad:1};await Quests.go(q.id);
     tick(8);const near=Quests.near===q,s=q.spot;let l=null;for(const r of[17,13,10,8]){const p=L2W({x:s.x,z:s.z,ry:s.a},4,r);l=Rebuild.land(p.x,s.y+1,p.z);if(l&&Math.hypot(l.x-p.x,l.z-p.z)<1.5)break}if(l)Object.assign(Game.P,{x:l.x,y:l.y,z:l.z});Game.P.yaw=s.a+.2;Game.P.pitch=.18;tick(4);return{bad:!near,near,y:s.y}},id);await pic('front-'+id)}
  }
  const enter=(id,m)=>step(m+' in',async([id,m])=>{Game.save.levels.xp=1e5;tick(2);W.day=m==='quiet'?.9:.5;await Quests.go('bank-'+id);for(let i=0;i<60&&!Quests.by['bank-'+id].g;i++){tick(4);await rest(20)}await Quests.go('bank-'+id);tick(8);E();tick(1);const c=document.querySelector('dialog[open]')?.innerText.slice(0,60);document.querySelectorAll('dialog[open] .row button')[m==='loud'?0:1].click();await rest(30);tick(5);return{bad:!Vault.on||!c,c,y:Game.P.y}},[id,m]);
  const walls=()=>step('walls',()=>{const o=[];for(const [x,z,yaw] of[[0,-2.4,Math.PI],[0,-2.4,Math.PI/2],[0,-2.4,-Math.PI/2],[0,-22,0]]){put(x,z,yaw);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));tick(200);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));o.push([+(Game.P.x-VX).toFixed(1),+Game.P.z.toFixed(1)])}return{o,bad:o.some(([x,z])=>Math.abs(x)>14||z>0||z<-26)}});
  if(has('loud')){
   await enter('center','loud');await p.waitForTimeout(50);await step('look',()=>{put(0,-1.5,0);tick(20)});await pic('loud');
   await step('guards',()=>({bad:!wipe()}));await walls();
   await step('drill',()=>{const a=press('Set the drill');let kicks=0,waves=0;for(let i=0;i<400&&!Vault.opened;i++){tick(6);if(Combat.on){waves++;wipe()}if(Vault.drill?.jam&&press('Kick the drill'))kicks++}return{bad:!a||!Vault.opened||kicks!==3,kicks,waves,clock:Vault.clock}});
   await step('bag',()=>{put(0,-27.8,0);tick(40);return{}});await pic('vault');
   await step('fill',()=>{let n=0;while(press('Bag it')&&n++<12);press('Open box');return{bad:Vault.bags!==9,bags:Vault.bags,worth:Vault.worth(),said:said.slice(-2)}});
   await step('out',async()=>{wipe();const c=Game.save.cash;press('Out the front');for(let i=0;i<80&&Vault.on;i++)await rest(30);for(let i=0;i<60&&!Police.n;i++){await rest(30);tick(2)}const heat=Police.n,bag=s8().bag,q=Quests.by['bank-center'],d=Math.hypot(Game.P.x-q.x,Game.P.z-q.z);tick(150);const early=Game.save.cash-c;Police.clear();tick(20);
     return{bad:heat!==4||!bag||early||Game.save.cash-c!==bag||d>12||!s8().banks.center,heat,bag,d,paid:Game.save.cash-c,health:Hero.stat('health'),hid:W.scene.children.filter(c=>!c.visible).length,hint:q.hint()}});
   await step('saved',()=>{Ride.store();const s=JSON.parse(localStorage.getItem(Ride.key)).save.s8,c=HeistCity.check(s);return{bad:c.banks.center!==1||c.bag!==0||!Number.isFinite(c.bankT.center),c}})
  }
  if(has('quiet')){
   await enter('kenz','quiet');await step('look',()=>{put(-9,-1.5,.25);tick(3);return{sus:Vault.sus}});await pic('quiet');
   await step('hoagie',()=>{Vault.sus=0;const g=Vault.men[0];Object.assign(Game.P,{x:g.x-Math.sin(g.a)*1.3,z:g.z-Math.cos(g.a)*1.3});FriendKit.update(.2);E();return{bad:!g.out,near:prompts().map(q=>q.t)}});
   await step('seen',()=>{const a=Vault.sus;const m=Vault.men[1];Vault.sus=0;Object.assign(Game.P,{x:m.x+Math.sin(m.a)*2,z:m.z+Math.cos(m.a)*2});tick(6);const s=Vault.sus;Vault.sus=0;return{bad:!(s>0),s,a}});
   await step('dial',()=>{put(0,-24.3);for(const g of Vault.men)g.out=1;for(const c of Vault.cams)c.r=0;tick(6);E();tick(1);for(let i=0;i<900&&Vault.dial;i++){const d=Vault.dial;if(Math.abs(angDiff(d.a,d.c))<d.w*.6)E();else tick(1)}return{bad:!Vault.opened||Vault.loud,open:Vault.opened,clock:Vault.clock}});
   await step('shot',()=>{Guns.equip?.('pistol');put(0,-10,0);tick(5);Guns.press('fire');tick(4);Guns.press('fire',false);tick(3);return{loud:Vault.loud,combat:Combat.on,bad:!Vault.loud}});
   await step('dev leaves',async()=>{await Quests.go('bank-hill');tick(5);return{bad:Vault.on||Depths.on||!W.city.visible||Combat.on}})
  }
  if(has('lost')){
   await enter('south','loud');
   await step('knocked out',async()=>{Hero.god=0;Hero.hurt(1e5);for(let i=0;i<80&&Vault.on;i++)await rest(30);await rest(300);tick(3);const c=document.querySelector('dialog[open]')?.innerText.slice(0,40);document.querySelector('dialog[open] button')?.click();tick(5);return{bad:Vault.on||!c||Hero.down,c,cool:Vault.cool('south'),hp:Game.save.hp,god:Hero.god}});
   await step('bag lost',async()=>{s8().bag=500;s8().bagK='south';Police.set(3);tick(10);const keep=s8().bag;Hero.god=0;Hero.hurt(1e5);tick(3);const o={keep,bag:s8().bag};for(let i=0;i<80&&Hero.down;i++)await rest(50);return{bad:keep!==500||o.bag!==0,...o}})
  }
  if(has('lots'))for(let i=0;i<13;i++){
   const o=await step('lot '+i,async i=>{const l=StreetWork.lots[i];l.armed=false;Hero.god=1;await Quests.go('tow-'+i);for(let k=0;k<60&&!l.G;k++){tick(6);await rest(20)}if(!l.G)return{bad:1};let q=null;for(const [x,z] of[[3,9],[0,7],[-3,6],[0,4]]){const p=L2W(l,x,z);q=Rebuild.land(p.x,l.y+1,p.z);if(q&&Math.hypot(q.x-p.x,q.z-p.z)<1.5)break}Object.assign(Game.P,{x:q.x,y:q.y,z:q.z,yaw:l.ry+.15,pitch:-.03});l.armed=false;tick(4);const g=[];for(const u of[-6,0,6])for(const v of[0,-9]){const p=L2W(l,u,v);g.push(l.y-Rebuild.surface(p.x,p.z))}return{n:l.n,lip:+Math.max(...g).toFixed(2),off:+Math.hypot(q.x-l.x,q.z-l.z).toFixed(1)}},i);if(!o)continue;await pic('lot-'+i);
   if([0,1,12].includes(i))await step('raid '+i,async i=>{const l=StreetWork.lots[i];l.armed=true;tick(14);const f=Combat.on,n=Combat.list.length,boss=Combat.boss?.k;wipe();tick(30);const p=Arms.items.find(q=>q.k===l.prize);if(p){Object.assign(Game.P,{x:p.x,z:p.z});tick(10)}return{bad:!f||Combat.on||Game.save.stash[i]===undefined||!Game.save.items[l.prize]||i===12&&!Game.save.items.busted,n,boss,has:Game.save.items[l.prize],said:said.slice(-3)}},i)
  }
  if(has('jams'))for(let i=0;i<10;i++){
   const o=await step('jam '+i,async i=>{const j=StreetWork.jams[i];j.armed=false;Hero.god=1;await Rebuild.go({n:'j',x:j.x+16,z:j.z+12,street:1});j.armed=false;for(let k=0;k<60&&!j.G;k++){tick(6);await rest(20)}if(!j.G)return{bad:1};const P=Game.P;P.yaw=Math.atan2(P.x-j.x,P.z-j.z);P.pitch=-.05;j.armed=false;tick(3);return{n:j.n,cars:j.cars.length,bad:j.cars.length<5,d:Math.hypot(P.x-j.x,P.z-j.z)}},i);if(!o)continue;await pic('jam-'+i);
   if(i===6)await step('bust',async()=>{const j=StreetWork.jams[6];j.armed=true;const q=Rebuild.land(j.x+9,j.y+1,j.z+9);Object.assign(Game.P,{x:q.x,y:q.y,z:q.z});tick(16);const f=Combat.on,n=Combat.list.length;wipe();tick(60);const moved=j.cars?.map(m=>+Math.hypot(m.position.x-j.x,m.position.z-j.z).toFixed(0));tick(260);return{bad:!f||Game.save.jams[6]===undefined||!!j.G||Traffic.shut.length,f,n,moved,shut:Traffic.shut.length}})
  }
 }finally{await b.close()}
 for(const e of errors)console.log('ERROR',e);process.exit(bad||errors.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
