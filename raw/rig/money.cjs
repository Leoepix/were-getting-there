/* The bank, the dealers, the body shops and the homes on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/money.cjs [PORT] [bank,cars,homes or home ids] [PICTURE FOLDER] */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,what='bank,cars,ken',shots='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];let at='boot',bad=0;
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(at+': '+m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&Traffic.ready,null,{timeout:180000});
  await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){if(Hud.paused)document.getElementById('pause').close();add+=33;frame(performance.now())}};
   Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false;UI.fade=(f)=>Promise.resolve(f?.());window.rest=ms=>new Promise(f=>setTimeout(f,ms));window.said=[];const t=UI.toast;UI.toast=function(a,b,c){said.push(a+' / '+b);return t.call(this,a,b,c)};
   window.visit=async id=>{await Quests.go(id);for(let i=0;i<80&&!Quests.by[id].g;i++){tick(5);await rest(20)}return !!Quests.by[id].g};
   window.card=()=>document.getElementById('card').innerText.slice(0,160)});
  const pic=async n=>{if(!shots)return;await p.evaluate(()=>{window.renderFrame=draws;tick(3);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})};
  const step=async(n,f,a)=>{at=n;const k=errors.length;try{const o=await p.evaluate(f,a);console.log(n,JSON.stringify(o));if(o?.bad||errors.length>k){bad++;console.log('BAD',n,errors.slice(k).join('\n'))}return o}catch(e){bad++;console.log('BAD',n,String(e.message).slice(0,700))}};
  const list=what.split(',').flatMap(w=>w==='homes'?['*']:[w]);
  if(list.includes('bank')){
   const ids=await p.evaluate(()=>Quests.list.filter(q=>q.kind==='bank').map(q=>q.id));
   for(const id of ids.slice(0,shots?7:2)){await step(id,async id=>{const g=await visit(id),q=Quests.by[id];Game.save.cash=900;q.run();tick(2);const c=card();UI.card(null);tick(2);const s=q.spot;if(s){Game.P.yaw=s.a}return{g,bad:!g||!c,c,open:!!document.querySelector('dialog[open]')}},id);await pic(id)}
   await step('deposit',()=>{Game.save.cash=900;Bank.open();const t=[...document.querySelectorAll('#card button')].map(b=>b.innerText.trim()).join('|');UI.card(null);return{t,near:!!BankCity.near?.()}})
  }
  if(list.includes('cars')){
   const ids=await p.evaluate(()=>[...DEALERS,...BODYSHOPS].map(d=>d.id));
   for(const id of ids){const o=await step(id,async id=>{const g=await visit(id),q=Quests.by[id];if(!g)return{bad:1,late:q.late};const s=q.spot;let p=L2W({x:s.x,z:s.z,ry:s.a},-3,7.5),y=Rebuild.surface(p.x,p.z),l=Rebuild.land(p.x,y+1,p.z);if(l)Object.assign(Game.P,{x:l.x,y:l.y,z:l.z});Game.P.yaw=s.a+.15;Game.P.pitch=0;tick(4);return{at:[s.x,s.y,s.z],off:l&&Math.hypot(l.x-s.x,l.z-s.z)}},id);if(o)await pic('car-'+id)}
   await step('buy',async()=>{await visit('blvd');const D=DEALERS[0];Game.save.cash=1e5;MotorCity.deal(D,D.stock[0],0);document.getElementById('db').click();tick(5);const v=Driver.cars.find(v=>v.gid);await rest(50);return{bad:!v||Game.save.garage.length!==1,cash:Game.save.cash,garage:Game.save.garage,said:said.slice(-2)}});
   await step('drive',async()=>{const v=Driver.cars.find(v=>v.gid);Driver.enter(v);v.hp=40;tick(5);const g={...Game.save.garage[0]};const q=Quests.by.blvd;
    await visit('blvd');const D=BODYSHOPS[0];MotorCity.bay(D);const c=card();document.getElementById('b2')?.click();tick(3);const fixed=Game.save.garage[0].hp;return{c,g,on:!!Driver.on,fixed}});
   await step('respray',async()=>{const w=MotorCity.bring(Game.save.garage[0]);if(Driver.on!==w)Driver.enter(w);Game.save.cash=5000;MotorCity.bay(BODYSHOPS[0]);const b=document.querySelectorAll('#card [data-c]');b[b.length-1].click();document.getElementById('b1').click();tick(5);const v=Driver.on;return{bad:!v||v.gid!==Game.save.garage[0].id||v.col0!==Game.save.garage[0].col,v:v&&[v.gid,v.col0],g:Game.save.garage[0]}});
   await step('papers',async()=>{const v=Driver.on;if(v)v.gid=undefined,v.hot=1;MotorCity.bay(BODYSHOPS[0]);const c=card();document.getElementById('b3').click();tick(3);const n=Game.save.garage.length;Driver.leave();tick(3);MotorCity.pick();const pc=card();UI.card(null);const L=Game.save.garage.length;Game.save.cash=0;MotorCity.sell(BODYSHOPS[0]);document.querySelector('#card [data-i]').click();document.querySelector('#card [data-i]').click();tick(2);return{bad:n!==2||Game.save.garage.length!==L-1||!(Game.save.cash>0),c,pc,cash:Game.save.cash}});
   await step('test drive',async()=>{const n=Driver.cars.length,D=DEALERS[3];await visit(D.id);MotorCity.test(D,D.stock[0],MOTORS[D.stock[0]].cols[0]);await rest(50);tick(5);const on=Driver.on?.test,m=Miss.on?.n;if(Miss.on)Miss.on.t=.01;tick(3);for(let i=0;i<60&&(Driver.on||Rebuild.loading);i++){await rest(60);tick(2)}return{bad:!on||!m||!!Driver.on,m,t:Miss.on?.t,ui:UI.open,on:Driver.on?.id,street:FriendKit.onStreet(),hud:Hud.paused,cars:[n,Driver.cars.length],said:said.slice(-1)}});
   await step('save',()=>{Ride.store();const k=JSON.parse(localStorage.getItem(Ride.key));return{garage:k.save.garage,mycar:k.save.mycar,bank:!!k.save.bank,homes:k.save.homes}})
  }
  if(list.includes('walk')){
   await step('walk',async()=>{await visit('home-south');const H=HOMES.south,sum=()=>{let n=0;W.city.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m.name==='Homes close'&&m.geometry.index){const I=m.geometry.index.array;for(let i=0;i<I.length;i+=3)if(I[i]===I[i+1]&&I[i]===I[i+2])n++}});return n};
    tick(20);const n0=sum();Game.save.homes=['south'];await HomeCity.enter(H);tick(3);const n1=sum(),a={x:Game.P.x,z:Game.P.z};dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));tick(240);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));const d=Math.hypot(Game.P.x-a.x,Game.P.z-a.z),y=Game.P.y-H.Y;
    Home.decorate(H);const c=card();document.querySelectorAll('#card [data-k="w"]')[3].click();document.querySelector('#card [data-t="arcade"]').click();UI.card(null);Game.save.cash=700;Home.decorate(H);document.querySelector('#card [data-t="arcade"]').click();UI.card(null);tick(5);
    Home.leave();for(let i=0;i<30&&Home.in;i++)await rest(30);tick(5);const n2=sum();Ride.store();const k=JSON.parse(localStorage.getItem(Ride.key)).save;return{bad:!(n1>n0)||n2>n0||d<2||d>14||Math.abs(y)>.05,cut:[n0,n1,n2],d,y,homes:k.homes,fx:k.six.fx,deco:k.six.deco}});
   await step('bay',async()=>{await visit('kenz');const q=Quests.by.kenz;Game.save.garage=[];const s=q.spot,p=L2W({x:s.x,z:s.z,ry:s.a},-2.6,3),v=Driver.spawn('altima18',{x:p.x,z:p.z,y:Rebuild.surface(p.x,p.z),yaw:s.a,col:'#b8bdc0'});Driver.enter(v);v.hp=50;tick(12);const t=document.body.innerText.match(/E\s+.{0,3}\s*Kensington Color[^\n]*/)?.[0]||[...document.querySelectorAll('div')].map(e=>e.textContent).find(x=>/paint, repairs/.test(x)&&x.length<90);document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true}));const c=card();UI.card(null);return{bad:!/Respray/.test(c),t,c,on:!!Driver.on,said:said.slice(-2),paused:Hud.paused,dl:[...document.querySelectorAll('dialog[open],#wheel')].map(e=>e.id),down:Hero.down}});
   await step('exchange',async()=>{const q=Quests.list.find(q=>/exchange/i.test(q.id)&&!/^atm/.test(q.id));if(!q)return{ids:Quests.list.filter(q=>q.kind==='bank').map(q=>q.id)};const g=await visit(q.id),s=q.spot,p=L2W({x:s.x,z:s.z,ry:s.a},0,6);Object.assign(Game.P,{x:p.x,z:p.z,yaw:s.a,pitch:0});tick(4);return{g,id:q.id}});await pic('exchange')
  }
  const homes=list.includes('*')?await p.evaluate(()=>Object.keys(HomeCity.SITES)):list.filter(w=>!/^(bank|cars|walk)$/.test(w));
  for(const id of homes){
   const o=await step(id,async id=>{
    const g=await visit('home-'+id),H=HOMES[id],q=Quests.by['home-'+id];if(!g&&!H.guest)return{bad:1,spot:q.spot};if(H.guest){await Quests.go(q.id);const o=Home.own;Home.own=k=>k===id||o(k)}
    let l=null;for(const r of[11,9,7,5]){const p=Home.W(H,H.w*.2,r),y=Rebuild.surface(p.x,p.z);l=Rebuild.land(p.x,y+1,p.z);if(l&&Math.hypot(l.x-p.x,l.z-p.z)<2)break}if(l)Object.assign(Game.P,{x:l.x,y:l.y,z:l.z});Game.P.yaw=H.at[2];Game.P.pitch=.1;tick(5);window.H=H;return{g,d:Math.hypot(Game.P.x-q.x,Game.P.z-q.z)}},id);if(!o)continue;await pic(id+'-0');
   await step(id+' in',async()=>{
    Game.save.cash=1e5;if(!H.guest){Home.card(H);document.getElementById('hb').click();document.getElementById('buy-home').click();for(let i=0;i<60&&!Home.in;i++)await rest(100)}else await HomeCity.enter(H);tick(6);await rest(50);
    // walk about: every use has to be reachable
    const M=new Set(),st=.25,seen=[],P0={...Game.P},uses=[];HomeCity.uses((x,y,z,r,t)=>uses.push([x,z,r,t]));const C=HomeCity.cols;
    const free=(x,z)=>{const q={x,z,y:H.Y+.5};const g=COL.get;COL.get=k=>C.get(k);collide(q,.3);delete COL.get;return Math.hypot(q.x-x,q.z-z)<.02};
    const Q=[[0,0]];M.add('0,0');while(Q.length&&M.size<20000){const [i,j]=Q.pop(),x=P0.x+i*st,z=P0.z+j*st;seen.push([x,z]);for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+a)+','+(j+b);if(M.has(k))continue;M.add(k);if(free(x+a*st,z+b*st))Q.push([i+a,j+b])}}
    const miss=uses.filter(u=>!seen.some(s=>Math.hypot(s[0]-u[0],s[1]-u[1])<u[2])).map(u=>u[3]);
    return{in:Home.in?.id,bad:!Home.in||miss.length,miss,uses:uses.length,cells:seen.length,missing:H.layoutMissing,cash:Game.save.cash,y:Game.P.y-H.Y}});
   if(shots){await p.evaluate(()=>{const h=H;const q=Home.W(h,-h.w*.28,-h.d+1.2);Object.assign(Game.P,{x:q.x,z:q.z,yaw:h.at[2]+Math.PI+.35,pitch:-.08});tick(8)});await pic(id+'-1');await p.evaluate(()=>{const h=H;const q=Home.W(h,h.door,-1.2);Object.assign(Game.P,{x:q.x,z:q.z,yaw:h.at[2]+(h.door>0?.4:-.4),pitch:-.1});tick(8)});await pic(id+'-2')}
   await step(id+' out',async()=>{Home.leave();for(let i=0;i<40&&(Home.in||Rebuild.loading);i++)await rest(50);await rest(60);tick(5);const q=Quests.by['home-'+H.id];return{bad:!!Home.in||Math.hypot(Game.P.x-q.x,Game.P.z-q.z)>40,d:Math.hypot(Game.P.x-q.x,Game.P.z-q.z),y:Game.P.y-(H.Y-H.fy)}})
  }
 }finally{await b.close()}
 for(const e of errors)console.log('ERROR',e);process.exit(bad||errors.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
