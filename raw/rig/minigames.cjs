/* The thirty stamp minigames, with "python3 play.py PORT" running:
     node raw/rig/minigames.cjs [PORT] [PICTURE FOLDER] [IDS,WITH,COMMAS]
   Starts each from its spot, plays a few seconds with random keys and mouse,
   finishes it, and checks that the player is back where they stood. One is won
   by hand, its boost given to a skill and kept through a reload. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,shots='',ids='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];let at='boot',bad=0;
 try{
  const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(at+': '+m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  const ready=async()=>{await p.goto(`http://127.0.0.1:${port}/?maponly&noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
   await p.evaluate(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};window.clock=performance.now();const real=performance.now.bind(performance);let add=0;performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};Hero.god=1;tick(5)});await p.waitForTimeout(200)};
  const E=(f,a)=>p.evaluate(f,a);await ready();
  const list=await E(()=>Quests.list.filter(q=>q.game).map(q=>[q.id,q.game]));assert.equal(list.length,30);
  for(const [id,game] of list){
   if(ids&&!ids.split(',').includes(id))continue;at=id+'/'+game;const n=errors.length;let o;
   try{
    await E(id=>{const P=Game.P;window.here=[P.x,P.y,P.z,P.yaw,P.pitch,W.scene.children.filter(o=>o.visible&&o.name!=='People').length];Stamps.play(Quests.by[id])},id);
    await p.waitForSelector('#card #mgo',{timeout:4000});assert.ok(await E(()=>MiniHost.on&&document.body.classList.contains('minigame')));
    if(shots&&id==='chinatown')await p.screenshot({path:shots+'/card.png'});
    await p.click('#mgo');
    o=await E(()=>{tick(20);const K=['w','a','s','d',' ','e','arrowleft','arrowright','arrowup','arrowdown'],M=Inp.mini;for(let i=0;i<150&&Game.mode==='mini'&&!UI.open;i++){const k=K[Math.random()*K.length|0];Inp.t.add(k);Inp.k.add(k);if(i%4===3)Inp.k.clear();M.x=Math.random()*1280;M.y=Math.random()*720;M.moved=true;M.down=i%3>0;M.hit=i%3===1;Inp.hit=M.hit;Inp.dx+=Math.random()*20-10;tick(1)}return {mode:Game.mode,open:UI.open,three:!!Mini.cur?.three}});
    if(shots){await E(()=>{window.renderFrame=draws;if(Game.mode==='mini'&&!UI.open)tick(2);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${id}.png`})}
    // a game that is still going is left by Escape, then through its card
    await E(()=>{if(Game.mode==='mini'&&!UI.open){Mini.quit()}});
    await p.waitForSelector('#card button',{timeout:3000});
    o.card=(await E(()=>document.querySelector('#card').innerText)).replace(/\s+/g,' ').slice(0,90);
    await E(()=>{[...document.querySelectorAll('#card button')].at(-1).click()});await p.waitForTimeout(80);
    await E(()=>{if(MiniHost.on){const b=[...document.querySelectorAll('#card button')].at(-1);b?.click()}});await p.waitForTimeout(80);
    await E(()=>tick(3));const back=await E(()=>({on:MiniHost.on,mode:Game.mode,at:[Game.P.x,Game.P.y,Game.P.z,Game.P.yaw,Game.P.pitch,W.scene.children.filter(o=>o.visible&&o.name!=='People').length],here,html:document.querySelector('#card').innerText.slice(0,80),cam:W.cam.parent===W.scene}));
    o.back=!back.on&&back.mode==='street'&&back.cam&&back.at.every((v,i)=>i===5?v>back.here[i]-3:Math.abs(v-back.here[i])<.01);if(!o.back)o.now=back
    await E(()=>tick(2));
   }catch(e){o={failed:String(e).slice(0,200)};await E(()=>{UI.card(null);MiniHost.leave()})}
   const ok=o.back&&errors.length===n;if(!ok)bad++;console.log(ok?'ok ':'BAD',at,JSON.stringify(o))
  }
  if(!ids||ids==='reward'){
   at='by hand';
   // E at the stand, a real key and a real click in the game, a win, and the stamp card
   await E(()=>{Game.save.stamps={};Game.save.boost=0;Rebuild.go({n:'x',x:Game.P.x,y:Game.P.y,z:Game.P.z});Stamps.play(Quests.by.chinatown)});await p.click('#mgo');await E(()=>{window.renderFrame=()=>{};tick(100);window.got=[];const u=Mini.D.update;Mini.D.update=function(S,dt,I){if(I.hit)got.push('hit',Math.round(I.x),Math.round(I.y));if(I.tap('x'))got.push('x');u.call(this,S,dt,I);Mini.D.update=u}});
   await p.keyboard.down('x');await p.mouse.click(320,180);await E(()=>tick(1));await p.keyboard.up('x');assert.deepEqual(await E(()=>got),['hit',320,180,'x']);
   await p.keyboard.press('Escape');await p.waitForSelector('#card #qk');assert.ok(!await E(()=>Hud.paused));await p.waitForTimeout(350);await p.keyboard.press('Escape');assert.ok(await E(()=>!UI.open&&Game.mode==='mini'));
   await E(()=>{Mini.S.score=99;Mini.finish()});if(shots){await p.waitForTimeout(500);await p.screenshot({path:shots+'/won.png'})}
   await E(()=>{[...document.querySelectorAll('#card button')].find(b=>b.id==='mok'||/stamp|take|done|nice|continue/i.test(b.textContent)).click()});await p.waitForSelector('#card [data-k]',{timeout:4000});
   assert.deepEqual(await E(()=>[Game.save.stamps.chinatown,Game.save.boost,Game.save.best.dumpling]),[3,300,99]);await p.click('#card #mx');assert.ok(await E(()=>!MiniHost.on&&!document.querySelector('dialog[open]')));console.log('ok  by hand');
   at='reward';
   await E(()=>{Game.save.stamps={};Game.save.boost=0;window.lv=Skills.S.filter(s=>s.on)[0].id;window.was=Skills.level(lv)+Skills.part(lv);Stamps.win(Quests.by.chinatown,2)});
   if(shots){await p.waitForTimeout(700);await p.screenshot({path:shots+'/pick.png'})};
   assert.deepEqual(await E(()=>[Game.save.stamps.chinatown,Game.save.boost]),[2,200]);await p.click('#card #mx');assert.equal(await E(()=>MiniHost.on),false);
   await E(()=>Stamps.choose());await p.click('#card [data-k]');assert.ok(await E(()=>!Game.save.boost&&Skills.level(lv)+Skills.part(lv)>was&&!MiniHost.on));
   await E(()=>{Stamps.win(Quests.by.chinatown,3)});assert.equal(await E(()=>Game.save.boost),100);await p.click('#card #mx');await E(()=>Ride.store());
   await ready();assert.deepEqual(await E(()=>[Game.save.stamps.chinatown,Game.save.boost]),[3,100]);console.log('ok  reward')
  }
 }finally{if(errors.length)console.log([...new Set(errors)].slice(0,12).join('\n'));await b.close()}
 if(bad||errors.length)process.exit(1);console.log('ok')
})().catch(e=>{console.error(e);process.exit(1)});
