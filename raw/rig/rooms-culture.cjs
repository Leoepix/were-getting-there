/* The museums, libraries, bookshops and the school library, with "python3 play.py PORT" running:
     node raw/rig/rooms-culture.cjs [PORT] [art,frank,parkwaylibrary,fishtownlibrary,headhousebooks,westphillybooks,friendscentral] [PICTURE FOLDER]
   For each: in from the sidewalk with E, every floor walked by flood fill (can each E be reached, can you
   get out of the building), the task done with E, paid once, out by the door, and the save read back.
   Places don't depend on each other, so several can run at once. */
const {chromium}=require('playwright'),[,,port=8172,what='art,frank,parkwaylibrary,fishtownlibrary,headhousebooks,westphillybooks,friendscentral',shots='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];let bad=0;
 try{
  const p=await b.newPage({viewport:{width:800,height:450}});p.on('pageerror',e=>errors.push(e.stack.split('\n').slice(0,4).join(' | ')));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
  await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){if(Hud.paused)document.getElementById('pause').close();add+=33;frame(performance.now())}};
   Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;window.rest=ms=>new Promise(f=>setTimeout(f,ms));const P=Game.P;
   window.E=()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true}));
   window.until=async(f,n=200)=>{for(let i=0;i<n;i++){if(f())return true;tick(2);await rest(25)}return false};
   window.btn=w=>{const c=document.querySelector('#card');const b=c&&[...c.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(w));if(b)b.click();return !!b};
   // Everywhere you can walk to from the door, half a step at a time.
   window.flood=()=>{const st=.25,y0=P.y,seen=new Map(),Q=[[P.x,P.z,P.y]],key=(x,z,y)=>Math.round(x/st)+','+Math.round(z/st)+','+Math.round(y*1.5);seen.set(key(...Q[0]),Q[0]);
    while(Q.length){const [x,z,y]=Q.pop();P.y=y;/* Inn.live asks the height of the player, not of q */for(const [a,c] of[[st,0],[-st,0],[0,st],[0,-st]]){const X=x+a,Z=z+c,q={x:X,z:Z,y:y+.5};collide(q,.32);if(Math.hypot(q.x-X,q.z-Z)>.03)continue;const Y=Inn.floor(X,Z,y);if(Math.abs(Y-y)>.62)continue;const k=key(X,Z,Y);if(!seen.has(k)){seen.set(k,[X,Z,Y]);if(seen.size>90000){Q.length=0;break}Q.push([X,Z,Y])}}}P.y=y0;return[...seen.values()]};
   window.reach=(u,F)=>{let b=null,l=1e9;for(const f of F){const d=Math.hypot(f[0]-u.x,f[1]-u.z);if(d<l&&Math.abs(f[2]-IY-(u.y||0))<1){l=d;b=f}}return[l,b]};
   // Walk up to something and press E on it.
   window.press=async(t,F)=>{const u=Inn.th.find(u=>!u.off?.()&&(typeof u.t==='function'?u.t():u.t).startsWith(t));if(!u)return'no '+t;const [l,f]=reach(u,F);if(l>u.r)return'out of reach '+t;Object.assign(P,{x:f[0],z:f[1],y:f[2],vy:0,yaw:Math.atan2(f[0]-u.x,f[1]-u.z)});tick(8);E();tick(2);await rest(10);return null}
  });
  for(const id of what.split(',')){
   const k=errors.length,o=await p.evaluate(async id=>{
    const P=Game.P,q=Quests.by['in-'+id],o={id};await Quests.go('in-'+id);if(!await until(()=>q.g))return{...o,bad:'no sign on the street'};await Quests.go('in-'+id);tick(6);
    o.off=Math.round(Math.hypot(q.spot.x-q.x,q.spot.z-q.z));o.at=[Math.round(q.spot.x),Math.round(q.spot.z)];E();if(!await until(()=>Inn.on&&!UI.fading))return{...o,bad:'E on the street does nothing'};tick(5);
    const F=flood();o.cells=F.length;o.out=F.filter(([x,z])=>!Inn.fl.some(f=>x-IX>=f.x0-.1&&x-IX<=f.x1+.1&&z>=f.z0-.1&&z<=f.z1+.1)).slice(0,3).map(f=>[+(f[0]-IX).toFixed(1),+f[1].toFixed(1),+(f[2]-IY).toFixed(1)]);
    o.uses=Inn.th.length;o.lost=Inn.th.filter(u=>reach(u,F)[0]>u.r).map(u=>[u.t,+(u.x-IX).toFixed(1),+u.z.toFixed(1),u.y]);o.levels=[...new Set(F.map(f=>Math.round(f[2]-IY)))].sort((a,b)=>a-b);window.F=F;return o
   },id);if(shots){await p.evaluate(()=>{window.renderFrame=draws;tick(3);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${id}.png`})}
   if(!o.bad)Object.assign(o,await p.evaluate(async id=>{
    const P=Game.P,S=Game.save,c=S.cash,log=[],run=async t=>{const e=await press(t,F);if(e)log.push(e);return !e};
    if(id==='art')for(let i=0;i<3;i++)await run('Straighten');
    else if(id==='frank')for(const [x,z] of[[3.3,-48.9],[3.3,-54.6],[0,-60.8],[-3.3,-54.6],[-3.3,-48.9]]){const [l,f]=reach({x:IX+x,z,y:0},F);if(l>1.2)log.push('chamber shut '+x+','+z);Object.assign(P,{x:f[0],z:f[1],y:f[2]});tick(3)}
    else if(id==='friendscentral')for(let i=0;i<5;i++){await run('Take the next');const t=/“(.+)”/.exec(Inn.task)?.[1];const wrong=Inn.task;if(!i){await run('Shelve it in');}const names=['History','Art','Transit','Science','Cooking'];for(const n of names){if(!/“/.test(Inn.task||''))break;await run('Shelve it in '+n)}if(!t)log.push('no title '+wrong)}
    else{await run('Read the Friends');const ids=Indoors.by[id].ids;for(const b of ids){const e=document.querySelector(`#card [data-book="${b}"]`);if(!e){log.push('no book '+b);continue}e.click();btn('Next');btn('Finish')}btn('Close');await until(()=>s85().inn[id].sig,20)}
    tick(4);const o={log,sig:s85().inn[id].sig,paid:S.cash-c};
    for(const u of[...Inn.th].filter(u=>!u.out&&!u.off?.())){const [l,f]=reach(u,F);if(l>u.r)continue;Object.assign(P,{x:f[0],z:f[1],y:f[2]});try{u.f()}catch(e){log.push(u.t+': '+e.message)}tick(2);UI.card(null);tick(1)}
    Object.assign(P,{x:IX,z:-1.3,y:IY,yaw:Math.PI});UI.say('','');tick(8);E();if(!await until(()=>!Inn.on&&!UI.fading))return{...o,bad:'the door doesn’t let you out'};tick(4);const q=Quests.by['in-'+id];o.back=Math.round(Math.hypot(P.x-q.spot.x,P.z-q.spot.z));
    Ride.store();const r=JSON.parse(localStorage.getItem(Ride.KEEP||Ride.key)).save;o.saved=r.s85?.inn?.[id]?.sig;o.bad=log.length||!o.sig||!o.saved||o.back>8||0;return o
   },id));
   if(o.bad||o.lost?.length||o.out?.length||errors.length>k){bad++;console.log('BAD',errors.slice(k).join('\n'))}console.log(JSON.stringify(o))
  }
 }catch(e){bad++;console.log('BAD',e.message)}finally{await b.close()}
 console.log(bad?bad+' bad':'all good');process.exit(bad?1:0)
})();
