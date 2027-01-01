/* How long the player waits: node raw/rig/short-wait.cjs [port] [bus,train,ride]   ("python3 play.py PORT" running)
   bus: seconds until the first three buses open their doors at some stops, and that each was put on the road out of sight.
   train: the same on platforms of every kind, and that no train in view jumps. ride: how long trains stand with the player in them. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),port=process.argv[2]||8172,only=(process.argv[3]||'bus,train,ride').split(',');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const part=async name=>{
  const errors=[],p=await b.newPage({viewport:{width:900,height:560}});p.on('pageerror',e=>errors.push(e.stack));
  await p.goto(`http://127.0.0.1:${port}/?start=18th`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&Buses.ready&&BusStops.ready&&Trains.plans.length&&!Rebuild.loading,null,{timeout:110000});
  const r=await p.evaluate(async name=>{
   W.dayRate=0;W.day=.5;window.renderFrame=()=>{};Hero.god=1;const P=Game.P,wait=ms=>new Promise(r=>setTimeout(r,ms)),till=async(f,s=25)=>{for(let t=0;t<s*10;t++){const v=f();if(v)return v;await wait(100)}return null},bad=[],out=[];
   const raf=window.requestAnimationFrame;window.held=false;const own=window.requestAnimationFrame=f=>window.held&&String(f).includes('GunPerks.clock')?(window.kept=f,0):raf.call(window,f);
   const hold=async on=>{if(on){window.held=true;await wait(300)}else if(window.held){window.held=false;if(window.kept){const f=window.kept;window.kept=null;raf.call(window,f)}}};
   // Only what moves, faster than the page draws
   const look=()=>{Hero.camera?.(.05);W.cam.updateMatrixWorld?.()};
   const run=(s,f)=>{for(let t=0;t<s;t+=.05){StreetDetails.shift=(StreetDetails.shift||0)+.05;ShortWait.tick(.05,false);Metro.update(.05,P);Trains.update(.05,P);Buses.update(.05,P);Traffic.update(.05,P);if(name==='bus')Crowd.update(.05,P);if(f(t))return Math.round(t)}return null};
   if(name==='bus'){
    const start=Buses.live.length;const first=new Map();
    for(const [n,x,z] of[['Center City',-590,250],['South Philly',300,2300],['Germantown',-2300,-8600],['West',-5200,500]]){
     await hold(false);const all=BusStops.near(x,z,700).filter(s=>s.calls.some(c=>!c.ends)&&!(s.f&16));let s=null;for(const q of all.slice(0,6)){await Rebuild.go({x:q.fx,z:q.fz});await till(()=>q.settled&&q.y!==undefined,6);if(q.settled&&q.y!==undefined){s=q;break}}if(!s){bad.push(n+' no stop');continue}
     Object.assign(P,{x:s.wait.x,z:s.wait.z});P.y=Rebuild.ground(P.x,P.z,P.y+.5,0)?.h??P.y;
     for(const turn of[0,Math.PI]){P.yaw=Math.atan2(s.hx,s.hz)+turn;await wait(700);await hold(true);look();Buses.reset();first.clear();const plan=Buses.arrivals(s.id).slice(0,3).map(a=>Math.round(a.d)),got=[],seen=new Set();let new0=true;
      run(150,t=>{for(const b of Buses.live){if(!first.has(b.id)){first.set(b.id,1);const d=Math.hypot(b.p.x-P.x,b.p.z-P.z);if(b.rush!==undefined&&t>0){if(d<65||d<300&&!ShortWait.hidden(b.p.x,b.p.y,b.p.z))bad.push([n,'seen',b.R.id,Math.round(d)]);got.push('+'+b.R.id+'@'+Math.round(d))}}if(b.stop?.id===s.id&&b.open>.9&&!seen.has(b.id)){seen.add(b.id);got.push(b.R.id+' at '+Math.round(t)+' s')}}return seen.size>2});
      out.push([n,s.name,turn?'facing it':'back to it','by timetable '+plan.join('/'),got.join(', ')]);if(!seen.size)bad.push([n,'none',Buses.live.map(b=>[b.R.id,b.rush,Math.round(b.v*10)/10,b.by,Math.round(b.block)])]);await hold(false)}
    }
   }else{
    const spots=name==='train'?[['El'],['Olney'],['Suburban'],['Jenkintown'],['Fern Rock'],['trolley']]:[['El'],['Olney'],['Suburban']];
    for(const [n] of spots){
     await hold(false);
     if(n==='trolley'){const s=BusStops.list.filter(s=>s.f&16&&s.routes.includes('T1'))[20];await Rebuild.go({x:s.fx,z:s.fz});await till(()=>s.settled&&s.y!==undefined);Object.assign(P,{x:s.wait.x,z:s.wait.z})}
     else{const s=n==='El'?CityMap.stations.find(s=>s.el===4):CityMap.stations.find(s=>s.el===undefined&&s.name.includes(n));await Rebuild.start(-1,CityMap.platform(s))}
     await till(()=>!Rebuild.loading);await wait(1200);await hold(true);if(n!=='trolley'&&!Metro.move(.05,.05))Stations.move(.05,.05);look();const a=ShortWait.awaited();if(!a){bad.push([n,'not on a platform',!!Metro.on,!!Stations.on]);continue}
     let jumps=0,last=new Map(),c0=Trains.skipped;const S=a[0],open=()=>S===Metro?Metro.trains.some(p=>p.open>.9&&Math.hypot(p.cars[2].x-P.x,p.cars[2].z-P.z)<110):Trains.now.some(p=>p.o.open>.9&&p.cars.some(c=>Math.hypot(c.x-P.x,c.z-P.z)<40&&Math.abs(c.y-P.y)<3));
     const waits=[];let shut=true,t0=0;run(name==='train'?240:120,t=>{for(const v of S.scene(0)){const w=last.get(v.id),d=Math.hypot(v.at[1][0]-P.x,v.at[1][1]-P.z);if(w&&Math.hypot(v.at[1][0]-w[0],v.at[1][1]-w[1])>4&&d<120&&Math.abs(v.y-P.y)<4)jumps++;last.set(v.id,v.at[1])}const o=open();if(o&&shut){waits.push(Math.round(t))}shut=!o;return name==='ride'?o:waits.length>3});
     if(name==='train'){out.push([n,'next due in',Math.round(a[2]),'doors open at',waits.join('/'),'jumps near',jumps]);if(!waits.length||waits[0]>75)bad.push([n,waits])}
     else{const p=S===Metro?Metro.trains.find(p=>p.open>.9):Trains.now.find(p=>p.o.open>.9);if(!p||!(S===Metro?S.aboard(p.k):S.aboard(p.q.id,p.k))){bad.push([n,'no train']);continue}
      const stays=[];let since=null;const at=()=>S===Metro?S.trains.find(q=>q.k===S.ride?.k)?.v:S.ride?.o.v;run(420,t=>{if(!S.ride)return true;const v=at();if(v<.02){since??=t}else if(since!==null){stays.push(Math.round(t-since));since=null}return stays.length>4});out.push([n,'stood for',stays.join('/'),!!S.ride]);if(stays.some(s=>s>22))bad.push([n,stays])}
     S.reset()
    }
   }
   return {out,bad}},name);
  for(const o of r.out)console.log(name,...o);if(errors.length)console.log([...new Set(errors)].slice(0,3).join('\n'));await p.close();return [...r.bad,...errors]};
 const bad=(await Promise.all(only.map(part))).flat();await b.close();console.log(bad.length?JSON.stringify(bad):'ok');assert(!bad.length)
})().catch(e=>{console.error(e.message);process.exit(1)});
