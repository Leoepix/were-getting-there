/* The thirteen neighborhood minigames, with "python3 play.py PORT" running:
     node raw/rig/hood-games.cjs [PORT] [PICTURE FOLDER] [IDS,WITH,COMMAS]
   Goes to each, looks at it from the street, starts it with a press of E, plays
   a few seconds with random keys, wins it by setting the score, and checks the
   stars and that the player is back where they stood. "prizes" is the ladder. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,shots='',only='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];let at='boot',bad=0;
 try{
  const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(at+': '+m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  const E=(f,a)=>p.evaluate(f,a),ready=async()=>{await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
   await E(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};window.rest=ms=>new Promise(f=>setTimeout(f,ms));Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false;
    window.pic=()=>{window.renderFrame=draws;tick(2);window.renderFrame=()=>{}}})};
  await ready();const ids=await E(()=>VENUES.map(v=>v.id));assert.equal(ids.length,14);
  for(const id of ids){
   if(only&&!only.split(',').includes(id))continue;at=id;const n=errors.length;let o={};
   try{
    o=await E(async id=>{let ok=false;const q=Quests.by[id],t=Date.now();while(!q.g&&Date.now()-t<40000){if(!ok&&!Rebuild.loading)ok=await Quests.go(id);if(Hud.paused)document.getElementById('pause').close();tick(4);await rest(25)}if(!q.g)return{ok,seen:false};
     const s=q.spot,P=Game.P,f=(r,t=0)=>[s.x+Math.sin(s.a+t)*r,s.z+Math.cos(s.a+t)*r];window.back=(r,t)=>{const [x,z]=f(r,t),o=Rebuild.land(x,s.y+1,z);if(o){P.x=o.x;P.z=o.z;P.y=o.y;Rebuild.level=o.level}P.yaw=Math.atan2(P.x-s.x,P.z-s.z);P.pitch=0};back(2.2);tick(8);for(let i=0;i<20;i++){tick(1);await rest(25)}
     return{ok,seen:true,near:Quests.near?.id,street:Rebuild.nearestStreet(s.x,s.z)[0],off:Math.round(Math.hypot(s.x-q.x,s.z-q.z))}},id);
    assert.ok(o.seen&&o.near===id,'not on the street '+JSON.stringify(o));
    if(shots){await E(()=>{back(7,.35);tick(6);pic()});await p.screenshot({path:`${shots}/${id}.png`});await E(()=>{back(2.2);tick(8)})}
    await E(()=>{const P=Game.P;window.here=[P.x,P.y,P.z,P.yaw]});await p.keyboard.press('e');await p.waitForSelector('#card #mgo',{timeout:4000});await p.click('#mgo');
    await E(()=>{tick(85);const K=['w','a','s','d',' ','e','q','arrowleft','arrowright'],M=Inp.mini;for(let i=0;i<150&&Game.mode==='mini'&&!UI.open;i++){const k=K[Math.random()*K.length|0];Inp.t.add(k);Inp.k.add(k);if(i%4===3)Inp.k.clear();M.x=Math.random()*1280;M.y=Math.random()*720;M.moved=true;M.down=i%3>0;M.hit=i%3===1;Inp.hit=M.hit;Inp.dx+=Math.random()*20-10;tick(1)}});
    if(shots){await E(()=>{if(Game.mode==='mini'&&!UI.open)pic()});await p.screenshot({path:`${shots}/${id}-game.png`})}
    const r=await E(async()=>{const c=Ride.cash;if(Game.mode==='mini'&&!UI.open){Mini.S.score=1e6;if(Mini.id==='lastload')Mini.S.won=true;Mini.finish()}else{/* it ended by itself */const a=document.querySelector('#card #mre');a?.click();await rest(30);if(Game.mode==='mini'&&!UI.open){Mini.S.score=1e6;Mini.finish()}}
     await rest(60);const t=document.querySelector('#card').innerText.replace(/\s+/g,' ').slice(0,160);document.querySelector('#card #mok').click();await rest(60);document.querySelector('#friend[open] .row button')?.click();tick(3);const P=Game.P;return{t,paid:Ride.cash-c,on:MiniHost.on,mode:Game.mode,back:Math.hypot(P.x-here[0],P.y-here[1],P.z-here[2])<.05,cam:W.cam.parent===W.scene,mini:!!W.miniScene,sum:HoodGames.sum()}});
    Object.assign(o,r,{stars:await E(id=>HoodGames.stars(id),id)});assert.ok(o.stars===3&&o.paid>0&&!o.on&&o.mode==='street'&&o.back&&o.cam&&!o.mini,JSON.stringify(o));
    assert.equal(errors.length,n,errors.slice(n).join('\n'));console.log('ok ',id,JSON.stringify(o))
   }catch(e){bad++;console.log('BAD',id,String(e.message).slice(0,900));await E(()=>{UI.card(null);if(MiniHost.on)MiniHost.leave();document.querySelector('#friend[open]')?.close()}).catch(()=>{})}
  }
  if(!only||only.includes('prizes')){
   at='prizes';await E(()=>{Game.save.hood={stars:{},prizes:[]};window.c0=Ride.cash;window.hp=Hero.stat('health');for(const v of VENUES){HoodGames.win(v.id,1);HoodGames.win(v.id,3);document.querySelector('#friend[open] .row button')?.click()}HoodGames.prizes()});
   if(shots){await p.waitForTimeout(300);await p.screenshot({path:shots+'/prizes.png'})}
   const r=await E(()=>({sum:HoodGames.sum(),prizes:Game.save.hood.prizes,paid:Ride.cash-c0,b:[...document.querySelectorAll('#friend .row button')].map(b=>b.textContent)}));assert.deepEqual(r,{sum:42,prizes:[4,9,15,21,28,36],paid:950,b:['Close','Bring the Piccolo','Bring the Cruiser','Bring the Spider','Play pinball']});
   const car=await E(async()=>{for(let i=0;i<400&&(Rebuild.loading||!FriendKit.onStreet()||!CarModels.ready);i++){tick(1);await rest(30)}document.querySelectorAll('#friend .row button')[3].click();tick(4);const v=Driver.cars.at(-1);return[v?.id,v?.col0]});assert.deepEqual(car,['roadster','#e8b020']);
   await E(()=>{HoodGames.prizes();[...document.querySelectorAll('#friend .row button')].at(-1).click()});await p.waitForSelector('#card #mgo',{timeout:3000});await p.click('#card #mno');
   await E(()=>{NightRewards.laundry(3);GunPerks.apply()});assert.equal(await E(()=>Hero.stat('health')-hp),20);await E(()=>Ride.store());await ready();
   assert.deepEqual(await E(()=>[HoodGames.sum(),Game.save.hood.prizes.length,Game.save.nightRewards.laundry,Hero.stat('health')>=120]),[42,6,true,true]);console.log('ok  prizes')
  }
 }catch(e){bad++;console.log('BAD',at,e.message)}finally{await b.close()}
 for(const e of new Set(errors))console.log('ERROR',e);process.exit(bad||errors.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
