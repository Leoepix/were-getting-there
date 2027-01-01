/* The Pulse arcade, Market Shift and McGillin's quizzo, with "python3 play.py PORT" running:
     node raw/rig/side-games.cjs [PORT] games|places [PICTURE FOLDER]
   games:  simple players that only use the keys. Market Shift and the quizzo in
           full, and every cabinet, song and mode through its chart with a made-up
           clock, so nothing here says how the music sounds.
   places: goes to each stand, starts it with a press of E, pauses, leaves, wins,
           and checks stars, cash, the daily quizzo, the clean sweep and a reload. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,what='games',shots='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];let at='boot',bad=0;
 const ok=(c,t)=>{if(c)console.log('ok  '+t);else{bad++;console.log('BAD '+t)}};
 try{
  const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(at+': '+m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  const E=(f,a)=>p.evaluate(f,a),pic=async n=>{if(shots){await E(()=>{window.renderFrame=draws;tick(2);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})}};
  const ready=async()=>{await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
   await E(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};window.rest=ms=>new Promise(f=>setTimeout(f,ms));Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false})};
  await ready();
  if(what==='games'){
   at='market shift';
   const ms=await E(()=>{const out=[];for(let r=0;r<4;r++){let end;SideGames.play('marketshift');document.querySelector('#mgo').click();let n=0,act=0;
     while(Mini.cur&&n++<6000){const S=Mini.S;if(Mini.count<=0&&!S.over&&S.t-act>.3){const T=k=>{Inp.t.add(k);act=S.t},o=MarketShift.find(S),sel=f=>{const i=S.orders.findIndex(f);if(i<0)return false;if(S.orders[i]===o)return true;T(String(i+1));return false};
       if(S.orders.some(o=>o.stage==='cooked')){if(sel(o=>o.stage==='cooked'))T(' ')}
       else if(S.orders.some(o=>o.stage==='ready')&&S.burners.includes(null)){if(sel(o=>o.stage==='ready'))T(S.burners[0]===null?'a':'s')}
       else if(S.prep===null&&S.orders.some(o=>o.stage==='new')){if(sel(o=>o.stage==='new'))T('q')}}
      window.last=S.score;Mini.update(1/30);Inp.flush()}
     out.push(last);document.querySelector('#mok').click()}return{out,stars:SideGames.stars('marketshift'),on:MiniHost.on}});
   ok(ms.out.every(n=>n>=4)&&!ms.on,'Market Shift played to the end: '+ms.out.join(' ')+' orders, '+ms.stars+' stars');
   at='quizzo';
   const qz=await E(()=>{const out=[];for(const right of[5,4,3,2]){const c=Ride.cash;Game.save.side.day=-1;SideGames.play('alequiz');document.querySelector('#mgo').click();let n=0;while(Mini.cur&&n++<3000){const S=Mini.S;if(Mini.count<=0&&!S.over&&S.p<0){const q=S.q[S.i],g=q.o.findIndex(o=>o[1]);Inp.t.add(String((S.i<right?g:(g+1)%3)+1))}Mini.update(1/30);Inp.flush()}const t=document.querySelector('#card').innerText;document.querySelector('#mok').click();out.push([right,Ride.cash-c,/Quizteama/.test(t)])}return{out,stars:SideGames.stars('alequiz')}});
   assert.deepEqual(qz,{out:[[5,100,true],[4,50,true],[3,25,true],[2,0,false]],stars:3});ok(1,'quizzo pays 100, 50, 25 and nothing');
   at='cabinets';
   for(const id of['pulseEl','pulseBridge','pulseRiver'])for(const mode of['keys','drum','catch','orbit']){at=id+' '+mode;
    const r=await E(([id,mode])=>{const out=[],real=Beat.tickClock,play=Beat.play;let time=0;const sync=S=>{S.pNow=S.pBase=performance.now();S.pos=S.base=time};Beat.tickClock=sync;Beat.play=()=>{};
     try{for(let s=0;s<2;s++){SideGames.play(id);const pick=(k,v)=>document.querySelector(`#msetup [data-${k}="${v}"]`).click();pick('mode',mode);const L=[...document.querySelectorAll('#msetup [data-s]')].map(b=>b.dataset.s);pick('s',L[s]);pick('d',1);document.querySelector('#mgo').click();Mini.count=0;const S=Mini.S;
       for(time=-1;time<S.end+.7&&Mini.cur;time+=.05){sync(S);Mini.D.update(S,.05,{auto:true,key:()=>false,tap:()=>false})}
       const res=[L[s],S.pulseId,S.n.length,S.score,!!S.over];Mini.finish();document.querySelector('#mok').click();out.push(res)}}finally{Beat.tickClock=real;Beat.play=play}return{out,stars:SideGames.stars(id),on:MiniHost.on,mode:Game.mode}},[id,mode]);
    ok(r.out.every(o=>o[1]===mode&&o[2]>30&&o[3]>=96&&o[4])&&r.stars===3&&!r.on&&r.mode==='street',at+' '+JSON.stringify(r.out))}
   at='real keys';// Last train in Four Keys, started and played in real time with key presses for some seconds.
   await E(()=>{window.held=false;requestAnimationFrame(frame);SideGames.play('pulseEl');document.querySelector('#msetup [data-mode=keys]').click();document.querySelector('#msetup [data-d="0"]').click()});await p.click('#mgo');
   const hit=await E(()=>new Promise(f=>{const S=Mini.S,k=Beat.cfg().keys,t0=performance.now();const go=()=>{if(Mini.cur&&S.pos!==undefined)for(const n of S.n){if(!n.j&&!n.sent&&n.t-S.pos<.02&&n.t-S.pos>-.1){n.sent=1;dispatchEvent(new KeyboardEvent('keydown',{key:k[n.l],bubbles:true}));setTimeout(()=>dispatchEvent(new KeyboardEvent('keyup',{key:k[n.l],bubbles:true})),Math.max(40,n.e?(n.e-n.t)*1000:40))}}if(performance.now()-t0>14000)f([S.cnt,S.score]);else setTimeout(go,8)};go()}));
   ok(hit[0].slice(0,4).reduce((a,b)=>a+b)>=5,'keys count in real time: '+JSON.stringify(hit));await pic('pulse-keys').catch(()=>{});
  }
  if(what==='places')for(const [id,game] of[['pulse','pulseBridge'],['marketshift','marketshift'],['alequiz','alequiz']]){
   at=id;const o=await E(async id=>{const q=Quests.by[id],t=Date.now();let ok=false;while(!q.g&&Date.now()-t<60000){if(!ok&&!Rebuild.loading)ok=await Quests.go(id);if(Hud.paused)document.getElementById('pause').close();tick(4);await rest(15)}if(!q.g)return{seen:false};
    const s=q.spot;window.back=(r,t,u=0)=>{const P=Game.P,x=s.x+Math.sin(s.a+t)*r+Math.cos(s.a)*u,z=s.z+Math.cos(s.a+t)*r-Math.sin(s.a)*u,o=Rebuild.land(x,s.y+1,z);if(o){P.x=o.x;P.z=o.z;P.y=o.y;Rebuild.level=o.level}P.yaw=Math.atan2(P.x-s.x-Math.cos(s.a)*u,P.z-s.z+Math.sin(s.a)*u);P.pitch=0};back(1.6,0);for(let i=0;i<40;i++){tick(2);await rest(15)}
    const acts=[];if(id==='pulse')for(const u of[-1.34,0,1.34]){back(1.5,0,u);tick(8);acts.push(document.querySelector('#act').textContent)}back(1.6,0);tick(8);
    return{seen:true,near:Quests.near?.id,street:Rebuild.nearestStreet(s.x,s.z)[0],off:Math.round(Math.hypot(s.x-q.x,s.z-q.z)),road:Walkways.road(s.x,s.z),acts,at:[s.x,s.z].map(Math.round)}},id);
   ok(o.seen&&o.near===id&&!o.road,'stands on the sidewalk '+JSON.stringify(o));
   if(shots)for(const [n,r,t] of[['a',4.2,.25],['b',8,-.5]]){await E(([r,t])=>{back(r,t);tick(6)},[r,t]);await pic(id+'-'+n)}
   await E(()=>{back(1.6,0);tick(8);const P=Game.P;window.here=[P.x,P.y,P.z];window.c0=Ride.cash});
   const start=async()=>{for(let k=0;k<3&&!await E(()=>!!document.querySelector('#card #mgo'));k++){await p.keyboard.press('e');await E(async()=>{await rest(60);tick(4)})}await p.waitForSelector('#card #mgo',{timeout:4000})};
   await start();await pic(id+'-card');await p.click('#mgo');await E(()=>tick(110));await pic(id+'-game');
   await p.keyboard.press('Escape');ok(await p.locator('#card #ql').count()===1,id+' pauses on Escape');await p.click('#ql');
   ok(await E(g=>{tick(4);const P=Game.P;return!MiniHost.on&&!SideGames.stars(g)&&Ride.cash===c0&&Math.hypot(P.x-here[0],P.y-here[1],P.z-here[2])<.05},game),id+' can be left, nothing paid');
   await start();await p.click('#mgo');const r=await E(async g=>{tick(90);const was=Mini.id;Mini.S.score=g==='alequiz'?5:100;Mini.finish();const t=document.querySelector('#card').innerText;document.querySelector('#mok').click();await rest(20);tick(4);const P=Game.P;return{was,stars:SideGames.stars(g),paid:Ride.cash-c0,back:Math.hypot(P.x-here[0],P.y-here[1],P.z-here[2])<.05,on:MiniHost.on,cam:W.cam.parent===W.scene}},game);
   ok(r.was===game&&r.stars===3&&r.paid===(id==='alequiz'?100:12)&&r.back&&!r.on&&r.cam,id+' won '+JSON.stringify(r));
   if(id==='alequiz'){const again=await E(async()=>{const c=Ride.cash;SideGames.play('alequiz');document.querySelector('#mgo').click();tick(90);Mini.S.score=5;Mini.finish();const t=document.querySelector('#card').innerText;document.querySelector('#mok').click();return[Ride.cash-c,/paid round/.test(t)]});assert.deepEqual(again,[0,true]);ok(1,'a second quizzo the same day pays nothing')}
  }
  if(what==='places'){
   at='sweep';const s=await E(()=>{const c=Ride.cash;SideGames.win('pulseEl',1);SideGames.win('pulseRiver',1);const a=Ride.cash-c;SideGames.win('pulseRiver',3);Ride.store();return[a,Ride.cash-c,Quests.done(Quests.by.pulse),SideGames.sum()]});assert.deepEqual(s,[175,175,false,13]);ok(1,'clean sweep pays once');
   await E(async()=>{tick(4);await rest(60);window.dlg=[...document.querySelectorAll('dialog[open]')].map(d=>d.id+':'+d.innerText.slice(0,80));for(const d of document.querySelectorAll('dialog[open]'))d.close();Bag.open('quests');document.querySelector('#inventory [data-k=game]').click()});console.log('open before the list:',await E(()=>dlg));const t=await p.locator('#inventory').innerText();ok(/Pulse Rhythm Arcade/.test(t)&&/Reading Terminal kitchen/.test(t)&&/McGillin/.test(t),'in the quest list');await E(()=>document.querySelector('#inventory').close());
   at='reload';await ready();assert.deepEqual(await E(()=>[SideGames.sum(),Game.save.side.sweep,SideGames.stars('alequiz')]),[13,true,3]);ok(1,'kept after a reload');
   at='bad save';await E(()=>{const k=CityScale.save+'-ride',r=JSON.parse(localStorage[k]);r.save.side={stars:{pulseEl:99,x:2,alequiz:-1},day:'x',sweep:1};window.addEventListener('pagehide',()=>{localStorage[k]=JSON.stringify(r)})});await ready();assert.deepEqual(await E(()=>Game.save.side),{stars:{pulseEl:3},day:-1,sweep:false});ok(1,'a damaged save is repaired')
  }
 }catch(e){bad++;console.log('BAD',at,String(e.stack).slice(0,900))}finally{await b.close()}
 for(const e of new Set(errors))console.log('ERROR',e);process.exit(bad||errors.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
