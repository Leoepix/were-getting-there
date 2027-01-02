/* Inside PHL and the King of Prussia mall, with "python3 play.py PORT" running:
     node raw/rig/travel-rooms.cjs [PORT] [phla,phlb,phlcd,phlef,kop] [PICTURE FOLDER]
   For each: the door outside is on open ground and E opens it, everything in the room can be
   reached on foot, every button works, the task pays once, walkers keep out of the furniture,
   the escalators carry you, and every way out lands at its own door. Two at a time is quickest:
   run one process for phla,phlb,phlcd,phlef and one for kop. */
const {chromium}=require('playwright'),[,,port=8172,what='phla,phlb,phlcd,phlef,kop',shots='']=process.argv;
const VIEWS={phla:[[0,-3,0,0],[-13,-21,0,.9],[10,-31,5.2,.7]],phlb:[[0,-3,0,0],[-26,-25,0,-2.4]],phlcd:[[-4.5,-30,0,.5],[3,-30,0,-.6]],phlef:[[0,-3,0,0],[-26,-18,0,-1.2],[10,-29,0,.3]],kop:[[0,-3,0,0],[-6.6,-36,0,1.3],[7,-60,5.4,.2],[7,-96,5.4,.35]]};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];let at='boot',bad=0;
 try{
  const p=await b.newPage({viewport:{width:960,height:540},deviceScaleFactor:shots?2:1});p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(at+': '+m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&Traffic.ready,null,{timeout:180000});
  await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};
   Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false;UI.fade=f=>Promise.resolve(f?.());window.rest=ms=>new Promise(f=>setTimeout(f,ms));
   window.key=c=>{for(const t of['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{code:c,key:c.slice(3).toLowerCase(),bubbles:true}))};
   window.visit=async id=>{for(let k=0;k<2;k++){await Quests.go(id);for(let i=0;i<120&&!Quests.by[id].g;i++){tick(4);await rest(20)}}return !!Quests.by[id].spot};
   window.until=async f=>{for(let i=0;i<150&&!f();i++){tick(1);await rest(20)}return !!f()};
   window.put=(x,z,y=0,yaw=0)=>{Object.assign(Game.P,{x:IX+x,z,y:IY+y,yaw,pitch:0,vy:0,kx:0,kz:0})};
   /* every place a person can walk to from the door */
   window.flood=()=>{
    const s=.3,P=Game.P,d=Indoors.on.d,seen=new Map(),q=[],k=(i,j,y)=>i+','+j+','+Math.round(y*2),keep=[P.x,P.y,P.z],add=(i,j,y)=>{const n=k(i,j,y);if(!seen.has(n)){seen.set(n,[i*s,j*s,y]);q.push([i,j,y])}};
    add(Math.round(d.start[0]/s),Math.round(d.start[1]/s),0);const boxes=Inn.box;Inn.box=boxes.filter(o=>!o.walker);
    for(let n=0;n<q.length;n++){const [i,j,y]=q[n];for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){const x=(i+a)*s,z=(j+b)*s,f=Inn.floor(IX+x,z,IY+y+.5)-IY;if(!(Math.abs(f-y)<=.62))continue;P.y=IY+f;const t={x:IX+x,z,y:IY+f+.5};if(Inn.collide(t,.3)&&Math.hypot(t.x-IX-x,t.z-z)>.02)continue;add(i+a,j+b,f)}}
    Inn.box=boxes;[P.x,P.y,P.z]=keep;return[...seen.values()]}
  });
  const pic=async n=>{if(!shots)return;await p.evaluate(()=>{window.renderFrame=draws;tick(4);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})};
  const step=async(n,f,a)=>{at=n;const k=errors.length;try{const o=await p.evaluate(f,a);console.log(n,JSON.stringify(o));if(o?.bad||errors.length>k){bad++;console.log('BAD',n,errors.slice(k).join('\n'))}return o}catch(e){bad++;console.log('BAD',n,String(e.message).slice(0,500))}};
  for(const id of what.split(',')){
   await step(id+' door, by E',async id=>{
    await visit('in-'+id);const q=Quests.by['in-'+id],o=q.spot;if(!o)return{bad:'no spot',P:Game.P.x+','+Game.P.z};
    Object.assign(Game.P,{x:o.x+Math.sin(o.a)*1.5,z:o.z+Math.cos(o.a)*1.5,y:o.y,yaw:o.a});tick(6);const blocked=!!collide({x:Game.P.x,y:o.y+.6,z:Game.P.z},.3),gap=Math.abs(Game.P.y-o.y);key('KeyE');const inn=await until(()=>Indoors.on&&SideRoom.on&&Inn.G);tick(3);
    return{bad:blocked||!inn||gap>.6,blocked,inn,gap:+gap.toFixed(2),cash:Game.save.cash,visits:s85().inn[id]?.n}},id);
   if(shots)await pic('door-'+id);
   await step(id+' on foot',()=>{const L=flood(),far=[];for(const t of Inn.th){const x=t.x-IX,y=t.y||0;if(!L.some(c=>Math.abs(c[2]-y)<.7&&Math.hypot(c[0]-x,c[1]-t.z)<t.r))far.push([typeof t.t==='function'?t.t():t.t,+x.toFixed(1),+t.z.toFixed(1),y])}
    const w=[];for(const o of Inn.box)if(o.walker)w.push(o);let hits=0,n=0;const where=new Set();for(let i=0;i<1500;i++){for(const f of Inn.tick)f(.06);if(i%5)continue;for(const o of w){n++;const y=(o.y0??0)+.3;for(const c of Inn.box){if(c.walker||c===o||(c.y0??-1)>y+1.2||(c.y1??3)<y+.1)continue;const dx=o.x-c.x,dz=o.z-c.z;if(Math.abs(dx*c.c-dz*c.s)<c.w&&Math.abs(dx*c.s+dz*c.c)<c.d){hits++;where.add([(o.x-IX).toFixed(0),o.z.toFixed(0),y.toFixed(1)].join());break}}}}
    return{bad:far.length||hits,cells:L.length,far,uses:Inn.th.length,walkers:w.length,hits,where:[...where].slice(0,8)}});
   await step(id+' buttons',async id=>{
    const q=s85().inn[id],said=[];Game.save.cash=5000;q.sig=0;const T=UI.toast;UI.toast=function(a,b){said.push(a);return T.apply(this,arguments)};let n=0;const dead=[];
    for(const t of Inn.th.slice()){if(t.out)continue;const name=typeof t.t==='function'?t.t():t.t,k=said.length;put(t.x-IX,t.z,t.y||0);UI.card(null);const say0=document.getElementById('say')?.innerText||'';t.f();const c=document.getElementById('card'),open=!!c&&c.innerText.length>0&&c.offsetWidth>0||said.length>k||(document.getElementById('say')?.innerText||'')!==say0;if(!open)dead.push(name);
     const buy=c?.querySelector('[data-i]');if(buy&&!/Furniture/.test(name)){buy.click();await rest(0)}n++;
     if(/video games/i.test(name)){await rest(50);const on=!!MiniHost.on;if(!on)dead.push('no minigame');tick(2);for(const b of document.querySelectorAll('#card button'))if(/leave|back|not now|no thanks/i.test(b.innerText)){b.click();break}if(Mini.cur)Mini.stop();await rest(50)}
     document.getElementById('mx')?.click();UI.card(null);tick(1)}
    await rest(1500);UI.toast=T;const a=Game.save.cash,sig=q.sig;return{bad:!sig||!Indoors.on||dead.length,n,dead,sig,cash:a,on:!!Indoors.on,talk:said.length}},id);
   await step(id+' task pays once',async id=>{const q=s85().inn[id],before=Game.save.cash;let t=Inn.th.find(t=>/transit board/.test(t.t));const go=async()=>{if(t){t.f();document.getElementById('mx').click()}else{const c=Inn.th.find(t=>/Pizza/.test(t.t));c.f();document.querySelector('#card [data-i]').click();UI.card(null);await rest(1400)}};q.sig=0;await go();const a=Game.save.cash;await go();const c=Game.save.cash,price=t?0:5;Ride.store();const k=JSON.parse(localStorage.getItem(Ride.key)).save;
    return{bad:a-before+price<60||c-a+price!==0||!k.s85?.inn?.[id]?.sig,paid:a-before+price,again:c-a+price,board:t?TravelRooms.LIST[id].n:undefined}},id);
   await step(id+' escalators',async()=>{const o=[];const seen=new Set();for(const e of Inn.esc.slice()){const up=e.v*(e.z1-e.z0)>0,s=up?e.z0:e.z1,t=up?e.z1:e.z0,d=Math.sign(t-s),key=e.x+','+e.z0;if(seen.has(key))continue;seen.add(key);const fl=Inn.fl.find(f=>f.y1!==undefined&&IX+0===IX&&e.x>f.x0&&e.x<f.x1&&(e.z0+e.z1)/2>f.z0&&(e.z0+e.z1)/2<f.z1),z=s+d*.4;
     const y=fl?lerp(fl.y,fl.y1,clamp((z-fl.z0)/(fl.z1-fl.z0))):0;put(e.x,z,y);tick(Math.ceil(Math.abs(t-s)/1.05/.033)+30);o.push([e.x,+(Game.P.z).toFixed(1),+(Game.P.y-IY).toFixed(1),Math.abs(Game.P.z-t)<2.5])}return{bad:o.some(q=>!q[3]),o}});
   for(const [i,v] of VIEWS[id].entries())if(shots){await p.evaluate(v=>{put(...v);Game.P.yaw=v[3];UI.toast=()=>{};document.body.classList.add('pic')},v);await pic(id+i)}
   const outs=await p.evaluate(()=>Inn.th.filter(t=>t.out).map(t=>t.t));
   for(let i=0;i<outs.length;i++)await step(id+' out: '+outs[i]+' '+i,async([id,i])=>{
    if(!Indoors.on){await Indoors.begin(id);tick(3)}const t=Inn.th.filter(t=>t.out)[i];if(!t)return{bad:'no exit'};const train=/platform/.test(t.t);put(t.x-IX,t.z,t.y||0);t.f();const gone=await until(()=>!SideRoom.on&&!Indoors.on);for(let k=0;k<60;k++){tick(2);await rest(20)}
    const P=Game.P;let d;if(train){const s=TravelRooms.station({phla:'A',phlb:'B',phlcd:'C & D',phlef:'E & F'}[id]);d=Math.hypot(P.x-s.c[0],P.z-s.c[1])}else{const n=Inn.exits?.[i]??i,s=Quests.by['in-'+id+(i?'-'+i:'')].spot;d=s?Math.hypot(P.x-s.x,P.z-s.z):-1}
    return{bad:!gone||d<0||d>(train?90:6)||Inn.on,d:+d.toFixed(1),y:+P.y.toFixed(1),city:W.city.visible}},[id,i]);
  }
 }catch(e){bad++;console.log('BAD',at,e.message.slice(0,400))}finally{await b.close()}
 console.log(bad||errors.length?`${bad} bad, ${errors.length} errors\n`+errors.slice(0,6).join('\n'):'all good');process.exit(bad||errors.length?1:0)
})();
