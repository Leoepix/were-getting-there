/* Places to go inside on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/indoors.cjs [PORT] [place,place or all] [PICTURE FOLDER]
   For each: every door is on a free sidewalk, E goes in, every use can be reached on foot, the way
   out works and faces the street. The five downtown places also have their task played, and the
   tower deck is walked round. */
const {chromium}=require('playwright'),[,,port=8172,what='cityhall,market,station,wana,indy',shots='']=process.argv;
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
   window.visit=async id=>{const q=Quests.by[id];await Quests.go(id);for(let i=0;i<120&&!q.g;i++){tick(4);await rest(20)}await Quests.go(id);tick(6);return !!q.g};
   window.stand=t=>{Object.assign(Game.P,{x:t.x,z:t.z,y:IY+(t.y||0)});tick(2)};window.say=t=>typeof t.t==='function'?t.t():t.t;window.use=w=>Inn.th.find(t=>!t.off?.()&&say(t).startsWith(w));
   // Walk everywhere a person can walk from the door, in quarter-metre steps, with the game's own collision and floors.
   window.flood=(x,z,y)=>{const S=.25,seen=new Map(),st=[[Math.round(x/S),Math.round(z/S),y]],key=(i,j,y)=>i+','+j+','+Math.round(y/1.2);seen.set(key(...st[0]),1);const P=Game.P,keep=P.y;let n=0;while(st.length&&n++<400000){const [i,j,h]=st.pop();P.y=h;for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){const q={x:(i+a)*S,z:(j+b)*S,y:h+.5},X=q.x,Z=q.z;let blocked=false;for(const o of Inn.box){if(o.walker)continue;if(Inn.live(o)&&pushBox(q,.28,o)&&Math.hypot(q.x-X,q.z-Z)>.06){blocked=true;break}}if(blocked)continue;if(!Inn.fl.some(f=>X-IX>=f.x0&&X-IX<=f.x1&&Z>=f.z0&&Z<=f.z1))continue;const f=Inn.floor(X,Z,h);if(Math.abs(f-h)>.45)continue;const k=key(i+a,j+b,f);if(seen.has(k))continue;seen.set(k,[X,Z,f]);st.push([i+a,j+b,f])}}P.y=keep;return[...seen.values()].filter(Array.isArray)}
  });
  const pic=async n=>{if(!shots)return;await p.evaluate(()=>{window.renderFrame=draws;tick(3);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})};
  const step=async(n,f,a)=>{at=n;const k=errors.length;try{const o=await p.evaluate(f,a);console.log(o?.bad||errors.length>k?'BAD':'ok',n,JSON.stringify(o));if(o?.bad||errors.length>k){bad++;console.log(errors.slice(k).join('\n'))}return o}catch(e){bad++;console.log('BAD',n,String(e.message).slice(0,700))}};
  const ids=what==='all'?await p.evaluate(()=>Indoors.list.map(d=>d.id)):what.split(',');
  const task={
   station:()=>{if(s85().inn.station.sig)return;stand(use('Information'));E();tick(1);for(let i=0;i<3;i++){stand(use('Pick up'));E();tick(1)}stand(use('Hand over'));E();tick(1)},
   market:()=>{const pig=use('Feed');stand(pig);E();tick(1);const early=Game.save.cash;stand(use('Cheesesteaks'));E();tick(1);document.querySelector('#card [data-i="0"]')?.click();tick(2);for(let i=0;i<3;i++){stand(use('Feed'));E();tick(1)}return{early}},
   wana:async()=>{stand(use('Play the organ'));E();await rest(3000);tick(2)},
   indy:()=>{stand(use('Sign the sheet'));E();tick(1);document.querySelector('#card [data-i="1"]')?.click();tick(2)}
  };
  for(const id of ids){
   const doors=await p.evaluate(id=>Indoors.by[id].doors?.length||0,id);
   for(let n=0;n<=doors;n++){
    await step(`${id} door ${n}`,async([id,n])=>{const k='in-'+id+(n?'-'+n:''),g=await visit(k),q=Quests.by[k];if(!g)return{bad:1,why:'no spot'};const d=Math.hypot(q.spot.x-q.x,q.spot.z-q.z);E();for(let i=0;i<400&&!SideRoom.on;i++){await rest(20);tick(1)}tick(4);return{bad:!SideRoom.on||Indoors.on?.id!==id,from:+d.toFixed(1),at:[Game.P.x-IX,Game.P.z].map(v=>+v.toFixed(1)),near:document.querySelector('#act')?.innerText}},[id,n]);
    if(!n){
     await step(id+' on foot',()=>{const P=Game.P,pts=flood(P.x,P.z,P.y),miss=Inn.th.filter(t=>!t.off?.()&&!pts.some(([x,z,y])=>Math.hypot(x-t.x,z-t.z)<t.r-.1&&Math.abs(y-IY-(t.y||0))<1)).map(t=>[say(t),+(t.x-IX).toFixed(1),+t.z.toFixed(1)]);return{bad:miss.length>0,m2:Math.round(pts.length/16),uses:Inn.th.length,miss}});
     if(task[id])await step(id+' task',async([id,src])=>{const c=Game.save.cash,s0=JSON.stringify(s85().inn[id]),x=await(0,eval)('('+src+')')();const a=s85().inn[id].sig,c1=Game.save.cash;await(0,eval)('('+src+')')();return{bad:!a,s0,paid:c1-c,again:Game.save.cash-c1,said:said.slice(-2)}},[id,task[id].toString()]);
     await pic(id)
    }
    if(id==='market'&&!n)await step('kitchen shift',async()=>{await rest(200);tick(80);document.querySelectorAll('dialog[open]').forEach(d=>d.close());stand(use('Work a kitchen'));E();for(let i=0;i<100&&!MiniHost.on;i++){await rest(30);tick(1)}const on=MiniHost.on,z=Game.P.z;await rest(200);MiniHost.leave();for(let i=0;i<60&&MiniHost.on;i++){await rest(30);tick(1)}tick(60);return{bad:!on||!!MiniHost.on||!SideRoom.on||Math.abs(Game.P.z-z)>.5,hush:SideRoom.on?.hush}});
    await step(`${id} out ${n}`,async([id,n])=>{const L=Inn.th.filter(t=>t.out);stand(L[Math.min(n,L.length-1)]);E();for(let i=0;i<200&&SideRoom.on;i++){await rest(20);tick(1)}await rest(60);tick(4);const P=Game.P,q=Quests.by['in-'+id+(n?'-'+n:'')],d=Math.hypot(P.x-q.spot.x,P.z-q.spot.z),f=(-Math.sin(P.yaw)*(P.x-q.spot.x)-Math.cos(P.yaw)*(P.z-q.spot.z))/d;return{bad:!!SideRoom.on||!W.city.visible||d>6||f<.5,d:+d.toFixed(1),f:+f.toFixed(2)}},[id,n])
   }
  }
  if(ids.includes('cityhall')){
   await step('tower up',async()=>{await visit('in-cityhall');E();for(let i=0;i<400&&!SideRoom.on;i++){await rest(20);tick(1)}tick(3);const c=Game.save.cash;stand(use('Take the elevator'));E();for(let i=0;i<300&&!Downtown.Deck.on;i++){await rest(20);tick(1)}tick(3);const t=Downtown.Deck.on;return{bad:!t||!s85().inn.cityhall.sig,t,paid:Game.save.cash-c,y:Game.P.y,act:document.querySelector('#act')?.innerText}});await pic('deck');
   await step('round the deck',()=>{const t=Downtown.Deck.on,P=Game.P,seen=new Set();let a0=0;for(let i=0;i<900;i++){const a=Math.atan2(P.x-t.x,P.z-t.z);P.yaw=a-Math.PI/2;Hero.walk(.033,1,0,false);seen.add(Math.round((a+Math.PI)/(Math.PI/4)));a0=Math.max(a0,Math.hypot(P.x-t.x,P.z-t.z))}tick(2);return{bad:seen.size<8||P.y!==t.y,eighths:seen.size,out:a0}});
   if(shots)for(const [n,a] of[['deck-south',Math.PI],['deck-west',Math.PI/2]]){await p.evaluate(a=>{const t=Downtown.Deck.on;Object.assign(Game.P,{x:t.x-Math.sin(a)*3.9,z:t.z-Math.cos(a)*3.9,yaw:a,pitch:-.2});tick(3)},a);await pic(n)}
   await step('tower down',async()=>{const t=Downtown.Deck.on;Object.assign(Game.P,{x:t.x,z:t.z+3});tick(2);const w=document.querySelector('#act')?.innerText;E();for(let i=0;i<100&&Downtown.Deck.on;i++){await rest(20);tick(1)}await rest(50);tick(3);return{bad:!!Downtown.Deck.on||Game.P.y>60,w,y:Game.P.y}})
  }
  await step('saved',()=>{Ride.store();const s=JSON.parse(localStorage.getItem(Ride.key)).save.s85,v=Ride.FIELDS.s85(s);return{bad:JSON.stringify(v.inn)!==JSON.stringify(s.inn),inn:v.inn,junk:Ride.FIELDS.s85({inn:{a:3,b:{sig:'x'}},read:5})}})
 }finally{await b.close()}
 console.log(bad?bad+' BAD':'all good');process.exit(bad?1:0)
})()
