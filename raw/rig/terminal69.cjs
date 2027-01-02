/* Walk to the Frankford train at 69th Street. Run against play.py in a
   disposable Chromium profile: node raw/rig/terminal69.cjs [port] */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base='http://127.0.0.1:'+(process.argv[2]||8172)+'/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CH,args:['--enable-unsafe-swiftshader']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:800,height:460}});
  p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{
   if(m.type()==='error'&&!/Failed to load/.test(m.text()))errors.push(m.text());
   if(m.type()==='log'&&m.text().startsWith('69th'))console.log(m.text())
  });
  await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>window.hold&&String(f).includes('GunPerks.clock')?0:raf(f)});
  await p.goto(base+'?start=69th');
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&BusStops.ready,null,{timeout:120000});
  await p.evaluate(()=>{window.hold=true});
  await p.evaluate(async()=>{
   const P=Game.P,T=Terminal69,A=T.world,L=()=>T.local(P.x,P.z),st=Metro.stations[0],here=()=>[...L(),P.y].map(x=>x.toFixed(2)).join(', ');
   const check=(v,why)=>{if(!v)throw Error(why+' at '+here()+' / '+Miss.on?.txt)};
   const start=async({x,z})=>{await Rebuild.start(-1,['terminal',x,z,0,0]);Hero.begin();Hero.end()};
   function walk(q,dt=1/60,redirect){
    let d=1e4,stuck=0;
    for(let i=0;i<3200;i++){
     const dx=q.x-P.x,dz=q.z-P.z,r=Math.hypot(dx,dz);
     if(r<.14)return;
     if(d-r<.003)stuck++;else stuck=0;d=r;
     check(stuck<35,'blocked going to '+T.local(q.x,q.z));
     const y=P.y;P.yaw=Math.atan2(-dx,-dz);Hero.begin();Hero.walk(dt,1,0,false);Hero.end();
     check(Math.abs(y-P.y)<.45,'height jump');
     if(Learn9.on)Miss.update(dt);
     if(redirect&&redirect()?.txt!==q.txt)return
    }
    check(false,'long walk')
   }
   const via=(...path)=>{for(const v of path)walk(A(...v))};
   check(st.terminal,'missing station');
   const models=[...Rebuild.tiles.values()].flatMap(t=>t.specials||[]).filter(s=>s.name==='terminal69');
   check(models.length===1,'missing or duplicated terminal');
   const hall=[[21,-23],[22,-34],[27.5,-55],[29,-65.75],[13,-65.75]];
   await start(A(21,1));
   via([21,-6],...hall);check(Metro.on,'no platform');
   via(...hall.slice().reverse(),[21,1]);check(!Metro.on,'cannot exit');
   console.log('69th Market Street round trip');
   for(const [name,pos,path] of [
    ['West',BusStops.get(7489),[[-23,-30],[-10,-30],[-6,-39],[9,-42],[20,-42]]],
    ['South',BusStops.get(7496),[[46,-30],[34,-30],[25,-30]]],
    ['North',A(27,-93),[[27,-79]]],
    ['Bridge',A(41,22.5),[[28,22.5],[28,-16],[27.6,-24],[24,-32]]]
   ]){
    await start(pos);via(...path,...(name==='North'?[]:[[27.5,-56]]),[29,-65.75],[13,-65.75]);
    check(Metro.on,name+' link');console.log('69th '+name+' ok')
   }
   const lyle=FriendQuests.lyle;
   for(const id of [7489,7496]){
    await start(BusStops.get(id));lyle.go();
    for(let i=0;i<15&&!lyle.goal()?.platform;i++){
     const q=lyle.goal();check(q?.txt,'no transfer from stop '+id);walk(q,1/60,lyle.goal)
    }
    check(lyle.goal()?.platform,'Lyle missed the platform');walk(lyle.goal());
    console.log('69th transfer from '+id);Mates.drop('lyle')
   }
   // Check even the end cars, where the tracks spread away from the island.
   // Approach slowly so a big single frame cannot jump the gap.
   const waitForTrain=dir=>{
    for(let i=0;i<2500;i++){
     Metro.update(.2,P);
     const train=Metro.trains.find(t=>t.st===st&&t.dir===dir&&t.open>.95);
     if(train)return train
    }
    check(false,'no train')
   };
   const approach=async(train,i,d)=>{
    const o=train.cars[i],x=o.x+d*Math.sin(o.yaw),z=o.z+d*Math.cos(o.yaw);
    const {s}=Metro.locate(x,z),p=Metro.at(s,-st.edge+.8,1.17);
    await Rebuild.start(0,['door',p[0],p[2],0,0,p[1]]);
    for(let j=0;j<100&&!Metro.ride;j++)Rebuild.move((x-P.x)*.03,(z-P.z)*.03);
    check(Metro.on,'not on island')
   };
   const arrival=waitForTrain(-1);
   await approach(arrival,3,-2);check(!Metro.ride,'boarded an unloading train');
   const departure=waitForTrain(1);
   for(let i=0;i<departure.cars.length;i++)for(const door of [-2,6.2]){
    await approach(departure,i,i===5?-door:door);
    check(Metro.ride?.i===i,'missed door '+door+' on car '+i)
   }
   console.log('69th all twelve doors');
   await Quests.go('tower');
   const tower=Quests.by.tower;
   for(let i=0;i<500&&!tower.spot;i++)Quests.settle(tower);
   check(tower.spot,'missing tower stand');await Quests.go('tower');
   await Learn9.begin(3);Game.save.stamps.tower=1;Miss.update(.05);
   check(Learn9.step===4,'missing walking lesson');
   console.log('69th Tower '+here());
   for(let i=0;i<15&&Learn9.step===4;i++){
    const q=Quests.errand;console.log('69th '+q?.n+' from '+here());check(q,'missing direction');walk({...q,txt:Miss.on.txt},1/60,()=>Miss.on)
   }
   check(Learn9.step===5&&Metro.on,'missing boarding lesson');
   walk(Quests.errand);check(!Metro.ride,'boarded without a train');
   const train=waitForTrain(1);
   const o=train.cars[3];
   walk({x:o.x-2*Math.sin(o.yaw),z:o.z-2*Math.cos(o.yaw)});
   check(Metro.ride?.dir===1&&Learn9.step===9&&!Miss.on&&!Quests.errand,'lesson did not finish');
   let city;
   for(let i=0;i<2400&&Metro.ride&&!city;i++){
    Metro.update(.5,P);city=Metro.trains.find(t=>t.k===train.k&&t.st?.name.startsWith('15th')&&t.open>.95)
   }
   check(city,'missed 15th Street');
   const a=Metro.ride.pose;
   walk({x:a.x-2*Math.sin(a.yaw)+city.sx*2.5*Math.cos(a.yaw),z:a.z-2*Math.cos(a.yaw)-city.sx*2.5*Math.sin(a.yaw)});
   check(!Metro.ride&&Metro.on,'could not get off at 15th Street');
   console.log('69th boarded and rode to 15th Street')
  });
  assert.deepEqual(errors,[])
 }catch(e){console.error(errors.slice(0,3));throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
