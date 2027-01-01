/* SEPTA+ on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/plus-city.cjs [PORT] [bus,tram,rail,metro,sky,bullet,save,real] [PICTURE FOLDER]
   Each kind: laid, a vehicle met at its second stop, boarded through a door and left again.
   save: the offer, the saved game and the land survey after a reload. real: SEPTA's own lines still run.
   Parts don't depend on each other, so several can run at once. */
const {chromium}=require('playwright'),[,,port=8172,what='bus,tram,rail,metro,sky,bullet,save,real',shots='']=process.argv;
const PTS=['bus','tram','rail','metro','sky','bullet'];
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']});let bad=0;
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>{bad++;console.log('ERROR',e.stack.slice(0,500))});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  const up=async()=>{await p.goto(`http://127.0.0.1:${port}/?noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&Traffic.ready,null,{timeout:120000});
   await p.evaluate(()=>{window.rest=ms=>new Promise(f=>setTimeout(f,ms));Hero.god=1;Events.S().rate=0;Trouble.on=false;window.draws=renderFrame;window.renderFrame=()=>{};
    window.meet=async(id,stop)=>{for(let i=0;i<1400;i++){const v=Trains.now.find(v=>v.q.id===id&&v.o.stop?.id===stop&&v.o.open>.9&&v.o.left>4);if(v)return v;Trains.advance(.5);if(i%4===0)await rest(0)}return null}})};
  const pic=async n=>{if(!shots)return;await p.evaluate(async()=>{window.renderFrame=draws;await rest(700)});await p.screenshot({path:`${shots}/${n}.png`});await p.evaluate(()=>{window.renderFrame=()=>{}})};
  const step=async(n,f,a)=>{try{const o=await p.evaluate(f,a);console.log(o?.bad?'BAD':'ok',n,JSON.stringify(o));if(o?.bad)bad++}catch(e){bad++;console.log('BAD',n,e.message.slice(0,500))}};
  await up();
  for(const t of what.split(',')){
   if(PTS.includes(t)){
    await step(t,async([t,id])=>{
     Game.noSave=1;await PlusCity.sample(t);const l=PlusCity.lines.get(id);if(!l)return{bad:1};const faults=PlusCity.calc(l.r).bad.map(b=>b.t),s=l.st[1];await PlusCity.go(id,1);for(let i=0;i<40&&!s.house;i++)await rest(100);await rest(1200);
     const v=await meet(id,s.id);if(!v)return{bad:'no vehicle',faults};const c=v.cars[0],a=Math.cos(c.yaw),b=Math.sin(c.yaw),P=Game.P,doors=[];
     for(const u of l.q.spec.doors){for(let w=3;w>.8&&!Trains.ride;w-=.06){P.x=c.x+w*a+u*b;P.z=c.z-w*b+u*a;P.y=c.y-(l.street?.2:0);Stations.on=false;Trains.move(-.06*a,.06*b)}const on=!!Trains.ride;for(let i=0;i<10;i++)Trains.move(-.06*a,.06*b);for(let i=0;i<70&&Trains.ride;i++)Trains.move(.06*a,-.06*b);doors.push(on&&!Trains.ride);if(Trains.ride)Trains.reset()}
     await PlusCity.go(id,1);await rest(300);await meet(id,s.id);return{bad:faults.length||!s.house||doors.some(d=>!d),faults,doors,house:!!s.house,km:+(l.L/1000).toFixed(1),riders:PlusCity.riders(l.r,l),cost:PlusCity.cost(l.r,l)}
    },[t,'S'+(91+PTS.indexOf(t))]);await pic(t)
   }
   if(t==='real')await step('real',async()=>{const o={};for(const art of['B','T','R','P','G']){const q=Trains.plans.find(q=>q.art===art);if(!q)continue;const r=Trains.pick(q.id);o[q.id]=!!r&&await Rebuild.aboard(r,()=>Trains.aboard(q.id,r.k));await rest(200);o[q.id]&&=!!Trains.ride}return{bad:Object.values(o).some(v=>!v),...o}});
   if(t==='save'){
    await step('offer',async()=>{Game.save.done=true;s8().end=2;for(let i=0;i<120&&!document.querySelector('dialog#friend[open]');i++)await rest(100);const c=document.querySelector('dialog#friend[open]');const t=c?.innerText.slice(0,40);c?.querySelector('.row button')?.click();await rest(700);const open=document.querySelector('#phl-atlas.plus[open]');const s=Game.save.plus;s.free=1;s.r=[{id:'S1',t:'sky',c:'#3fb950',p:[[-2300,2000,1,'A'],[-900,2350,1,'B'],[500,2350,1,'C']],n:'S1 Skytrain'},{id:'S2',t:'bus',c:'#ff8a1f',p:[[-298,298,1,'D'],[900,500,1,'E']],n:'S2 Bus'}];document.querySelector('#phl-atlas').close();const ok=Ride.store();return{bad:!t||!open||!ok,t,ok}});
    await up();await step('after a reload',async()=>{for(let i=0;i<80&&PlusCity.lines.size<2;i++)await rest(100);return{bad:PlusCity.lines.size!==2||!Game.save.plus.seen,lines:[...PlusCity.lines.keys()],done:s8().end}})
   }
  }
 }finally{await b.close()}
 process.exit(bad?1:0)
})();

