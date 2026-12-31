/* Super speed blows up what blocks the way: node raw/rig/clear-way.cjs [port] [folder for a picture] [bus,trolley,el]
   A bus, a trolley and the El, each with cars put on its route, the bus and El also with one of their own kind. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),port=process.argv[2]||8172,out=process.argv[3],only=process.argv[4]?.split(',')||['bus','trolley','el'];
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:960,height:600}});p.on('pageerror',e=>errors.push(e.stack));
  await p.goto(`http://127.0.0.1:${port}/?maponly&nosound&start=18th`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&Buses.ready&&BusStops.ready&&CityTraffic.ready&&!Rebuild.loading,null,{timeout:120000});
  await p.evaluate(()=>{W.dayRate=0;W.day=.5;window.draw=renderFrame;renderFrame=()=>{};window.wait=ms=>new Promise(r=>setTimeout(r,ms));
   window.till=async(f,s=40)=>{for(let t=0;t<s*20;t++){const v=f();if(v)return v;await wait(50)}return null};
   const F=t=>dispatchEvent(new KeyboardEvent(t,{code:'KeyF'}));window.fast=async on=>{if(Operator.swift===on)return;F('keydown');await wait(60);F('keyup');await till(()=>Operator.swift===on,20)};
   window.put=(on,m)=>{const q=on.way().at(m),r=on.way().at(m+1.5);return q&&Driver.spawn('commuter',{x:q[0],z:q[2],y:q[1]+.3,yaw:Math.atan2(q[0]-r[0],q[2]-r[2])+1.2})}});
  for(const kind of only){
   const r=await p.evaluate(async kind=>{
    const P=Game.P,on={bus:Buses,trolley:Trains,el:Metro}[kind],r={kind};let ok;
    if(kind==='bus'){const q=Buses.pick('21');ok=await Rebuild.aboard(q,()=>Buses.aboard(q))}
    else if(kind==='trolley'){const id=Trains.plans.find(q=>q.id==='G1'||q.mode==='G')?.id||'T1',q=Trains.pick(id);r.id=id;ok=q&&await Rebuild.aboard(q,()=>Trains.aboard(id,q.k))}
    else{const q=Metro.pick();ok=await Rebuild.aboard(q,()=>Metro.aboard(q.k))}
    if(!ok)return {...r,fail:'not aboard'};await till(()=>!Rebuild.loading);
    // Without super speed nothing blows up.
    await till(()=>on.way()?.v>3);const n0=ClearWay.count,hp=Game.save.hp;await wait(1500);r.slow=ClearWay.count-n0;await fast(true);r.swift=Operator.swift;await till(()=>on.way()?.v>4);
    if(kind!=='el'){const c=put(on,38);r.car=!!c;const n=ClearWay.count;r.gone=!!await till(()=>!Driver.cars.includes(c),25);r.count=ClearWay.count-n;r.wreck=Phys.a.some(q=>q.wreck)}
    if(kind==='bus'){ // one out of the traffic, right in front; one in the next lane is spared
     const c=await till(()=>CityTraffic.a.length>1&&Buses.way()?.v>4&&CityTraffic.a[0]),d=CityTraffic.a.find(o=>o!==c),w=Buses.way(),q=w.at(12),t=w.at(13),ux=t[0]-q[0],uz=t[2]-q[2],a=Math.atan2(ux,uz),n=Phys.a.filter(q=>q.wreck).length;
     Object.assign(c,{x:q[0],y:q[1],z:q[2],a,v:0});Object.assign(d,{x:q[0]+uz*3,y:q[1],z:q[2]-ux*3,a:a+Math.PI,v:5});ClearWay.tick(3.6);r.traffic=!CityTraffic.a.includes(c)&&Phys.a.filter(q=>q.wreck).length>n;r.spared=CityTraffic.a.includes(d)}
    if(kind==='bus'){ // the next bus on the same route, right in front
     const me=Buses.ride.b,k=(me.k+1)%me.R.N,twin=Buses.live.filter(b=>b.R===me.R&&b.k===k);r.twin=twin.length;twin.forEach(Buses.end);const o=Buses.start(me.R,k,me.s+45);o.v=0;o.stop=me.R.stops[0];o.stay=1e3;r.other=!!await till(()=>!Buses.live.includes(o),25);await wait(2500);r.back=Buses.live.some(b=>b.R===o.R&&b.k===o.k)}
    if(kind==='el'){const w=on.way(),a=w.at(0),z=w.at(20),y=Metro.trains.find(p=>p.k===Metro.ride.k).cars[0];r.nose=+Math.hypot(a[0]-y.x,a[2]-y.z).toFixed(1);r.step=+Math.hypot(a[0]-z[0],a[2]-z[2]).toFixed(1);
     const q=w.at(26),t={k:-5,v:0,cars:[{x:q[0],y:q[1]+1.2,z:q[2],yaw:Metro.ride.pose.yaw}]};const f=Metro.update;Metro.trains.push(t);ClearWay.tick(3.6);r.other=!Metro.trains.includes(t)}
    r.hurt=hp-Game.save.hp;r.police=Police.n;r.aboard=!!on.ride;return r},kind);
   console.log(JSON.stringify(r));
   if(out&&kind==='bus'){await p.evaluate(async()=>{Game.P.pitch=-.05;if(Buses.ride){Game.P.yaw=Buses.ride.b.p.yaw}const c=put(Buses,38);await till(()=>!Driver.cars.includes(c),25);await wait(120);renderFrame=draw});await p.waitForTimeout(900);await p.screenshot({path:out+'/super-speed-bus.png'});await p.evaluate(()=>{renderFrame=()=>{}})}
   if(errors.length)console.log(errors.slice(0,3).join('\n'));
   assert(r.aboard&&r.swift&&!r.slow&&!r.hurt&&!r.police);if(kind!=='el')assert(r.gone&&r.wreck);if(kind==='bus')assert(r.traffic&&r.spared&&!r.back);if(kind!=='trolley')assert(r.other);await p.evaluate(()=>fast(false))
  }
  assert(!errors.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
