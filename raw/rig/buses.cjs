/* Buses: node raw/rig/buses.cjs [port] [part,part] [folder for pictures]
   data: every route has a run, stops in order and a bus at some hour. street: a few minutes at a busy corner: buses come, stop
   for the player, keep off each other. ride: board through the door, ride to the next stop, get off. look: pictures. cost: frame. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),port=process.argv[2]||8172,only=process.argv[3]?.split(','),out=process.argv[4]||'/tmp';
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}),errors=[];
 const p=await b.newPage({viewport:{width:900,height:560},deviceScaleFactor:+process.env.DPR||1});p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>/Buses|Bus stops/.test(m.text())&&errors.push(m.text()));
 await p.goto(`http://127.0.0.1:${port}/?start=18th`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&Buses.ready&&BusStops.ready,null,{timeout:90000});
 await p.waitForFunction(()=>!Rebuild.loading);await p.addStyleTag({content:'body>*:not(#gl):not(:has(#gl)):not(#bus-board){visibility:hidden!important}'});
 await p.evaluate(()=>{W.dayRate=0;W.day=.5;const f=W.r.render;window.draw=on=>W.r.render=on?f:()=>{};draw(0);
  window.wait=ms=>new Promise(r=>setTimeout(r,ms));window.till=async(f,s=30)=>{for(let t=0;t<s*10;t++){const v=f();if(v)return v;await wait(100)}return null};
  // The buses and cars alone, faster than the page draws
  window.run=(s,f)=>{for(let t=0;t<s;t+=.05){StreetDetails.shift=(StreetDetails.shift||0)+.05;Trains.advance(.05);Buses.update(.05,Game.P);Traffic.update(.05,Game.P);if(f&&f())return t}return null}});
 const shot=async n=>{await p.evaluate(()=>draw(1));await p.waitForTimeout(1500);await p.screenshot({path:`${out}/bus-${n}.png`});await p.evaluate(()=>draw(0))};
 const parts={
  async data(){const r=await p.evaluate(()=>{const t0=performance.now(),bad=[];let km=0,n=0,buses=0;for(const R of Buses.runs){Buses.build(R);km+=R.L/1000;n+=R.stops.length;buses+=R.need[12];if(!R.stops.length||!Math.max(...R.need)||!(R.time>0)||[...R.T].some(v=>!isFinite(v)))bad.push([R.id,R.n,Math.round(R.L),R.stops.length])}return {runs:Buses.runs.length,km:Math.round(km),stops:n,noon:buses,ms:Math.round(performance.now()-t0),bad}});console.log(JSON.stringify(r));assert(r.bad.length<6)},
  async street(){const r=await p.evaluate(async()=>{
   const s=BusStops.near(-590,250,400).filter(s=>s.calls.length&&!s.calls.every(c=>c.ends)).sort((a,b)=>b.calls.length-a.calls.length)[0];await Rebuild.go({x:s.fx,z:s.fz});await till(()=>s.settled);const P=Game.P;Object.assign(P,{x:s.wait.x,z:s.wait.z});await wait(1500);P.y=Rebuild.ground(P.x,P.z,P.y+.5,0)?.h??P.y;
   const seen=new Set(),n={stop:s.name,arrivals:Buses.arrivals(s.id).map(a=>a.label+' '+a.to+' '+a.say),called:0,hits:0,maxBlock:0,ms:0,most:0,jumps:0,stuck:[]};let last=null;const t0=performance.now(),at=new Map();
   run(420,()=>{n.most=Math.max(n.most,Buses.live.length);for(const b of Buses.live){n.maxBlock=Math.max(n.maxBlock,b.block);if(b.stop?.id===s.id&&b.open>.9&&!seen.has(b.id)){seen.add(b.id);n.called++}const y=at.get(b.id);if(y&&y[2]===b.s-0?false:y&&Math.abs(b.p.y-y[0])>.12+Math.hypot(b.p.x-y[1],b.p.z-y[2])*.2)n.jumps++;at.set(b.id,[b.p.y,b.p.x,b.p.z]);
     for(const o of Buses.live)if(o.id>b.id&&Math.hypot(o.p.x-b.p.x,o.p.z-b.p.z)<2.2)n.hits++}});
   n.ms=+((performance.now()-t0)/8400).toFixed(3);n.stuck=Buses.live.filter(b=>b.block>20).map(b=>[b.R.id,Math.round(b.p.x),Math.round(b.p.z)]);n.live=Buses.live.length;return n});console.log(JSON.stringify(r));assert(r.called>0)},
  async ride(){const r=await p.evaluate(async()=>{
   const P=Game.P;await till(()=>BusStops.near(P.x,P.z,300).some(s=>s.settled));const s=BusStops.near(P.x,P.z,300).filter(s=>s.calls.some(c=>!c.ends)&&s.settled).map(s=>[s,Buses.arrivals(s.id)[0]?.d??1e9]).sort((a,b)=>a[1]-b[1])[0][0];Object.assign(P,{x:s.wait.x,z:s.wait.z,y:s.y});let b;
   run(700,()=>b=Buses.live.find(b=>b.stop?.id===s.id&&b.open>.9));if(!b)return 'no bus';const d=b.spec.doors[0],c=Math.cos(b.p.yaw),k=Math.sin(b.p.yaw),x=b.spec.W/2+1,gap=Math.hypot(b.p.x+x*c+d.z*k-s.x,b.p.z-x*k+d.z*c-s.z);
   P.x=b.p.x+x*c+d.z*k;P.z=b.p.z-x*k+d.z*c;let n=0;while(!Buses.ride&&n++<40){if(!Buses.move(-c*.05,k*.05)){P.x-=c*.05;P.z+=k*.05}}if(!Buses.ride)return 'not aboard';const y0=P.y-b.p.y;for(let i=0;i<24;i++)Buses.move(-c*.05,k*.05);for(let i=0;i<60;i++)Buses.move(k*.05,c*.05);
   const inside={y0,x:Buses.ride.x,z:Buses.ride.z,y:P.y-b.p.y};const from=b.next;const left=run(200,()=>!b.stop);Buses.key('KeyE');const asked=b.ask,t=run(300,()=>b.stop&&b.open>.9);const m=b.stop;
   for(let i=0;i<200&&Buses.ride&&Buses.ride.z>d.z;i++)Buses.move(-Math.sin(b.p.yaw)*.05,-Math.cos(b.p.yaw)*.05);for(let i=0;i<60&&Buses.ride;i++)Buses.move(Math.cos(b.p.yaw)*.05,-Math.sin(b.p.yaw)*.05);
   return {route:b.R.id,gap,inside,asked,left,t,stop:m&&BusStops.get(m.id).name,off:!Buses.ride,ground:P.y-Rebuild.surface(P.x,P.z)}});console.log(JSON.stringify(r));assert(r.off&&r.asked)},
  async look(){for(const [n,x,z,kind] of (process.env.AT?JSON.parse(process.env.AT):[['center',-590,250],['trackless',7320,-7880],['south',300,2300]])){const r=await p.evaluate(async([x,z,kind,ms])=>{
    await Rebuild.go({x,z});const q=kind&&Buses.pick(kind);if(q)await Rebuild.go({x:q.x,z:q.z});await till(()=>!Rebuild.loading);await wait(2500);let b=null;const P=Game.P;run(600,()=>b=Buses.live.find(b=>(!kind||b.R.id===kind)&&b.stop&&b.open>.9&&Math.hypot(b.p.x-P.x,b.p.z-P.z)<260));if(!b)return JSON.stringify([P.x,P.z,Buses.live.map(b=>[b.R.id,b.v,b.by])]);window.keep=b;const f=[Math.sin(b.p.yaw),Math.cos(b.p.yaw)],r=[f[1],-f[0]];b.stay=1e3;
    const u=+(kind?-1:1),e=[b.p.x+r[0]*8*u-f[0]*17,b.p.y+3.2,b.p.z+r[1]*8*u-f[1]*17];await Rebuild.eye(e,[b.p.x-f[0]*(kind?-2:2),b.p.y+1.6,b.p.z-f[1]*(kind?-2:2)]);await wait(ms);return [b.R.id,b.dir,b.riders?.length,b.p.y-(Rebuild.surface(b.p.x,b.p.z)??0)]},[x,z,kind,+process.env.WAIT||1500]);console.log(n,JSON.stringify(r));if(r.length<9)await shot(n)}},
 };
 parts.inside=async()=>{const r=await p.evaluate(async id=>{const q=Buses.pick(id);if(!q)return null;await Rebuild.aboard(q,()=>Buses.aboard(q));await till(()=>Rebuild.tiles.size>8);await wait(2500);run(20);Game.P.pitch=-.05;return [Buses.ride?.b.p,Buses.ride?.b.riders?.length]},process.env.ROUTE||'21');console.log(JSON.stringify(r));await shot('inside');await p.evaluate(()=>{Game.P.yaw+=Math.PI});await shot('back')};
 // At the wheel: hold W, brake for the stop, doors, hand back. Then dev mode's skip.
 parts.wheel=async()=>{const r=await p.evaluate(async()=>{const P=Game.P,q=Buses.pick('21');await Rebuild.aboard(q,()=>Buses.aboard(q));await till(()=>!Rebuild.loading);const b=Buses.live.find(b=>b.R===q.R&&b.k===q.k);const go=(s,f)=>run(s,f);run(5);for(let i=0;i<120;i++)Buses.move(-Math.sin(b.p.yaw)*.05,-Math.cos(b.p.yaw)*.05);const front=Buses.front;
   Operator.take();const wh=Buses.own;if(!wh)Buses.wheel();const s0=b.s,top={v:0};const K=n=>new Set(n?[n]:[]);let stops=0,ph='';
   for(let t=0;t<150&&Operator.on;t+=.05){StreetDetails.shift+=.05;const h=Operator.on,nx=Operator.next,d=nx?h.away(nx):99,v=b.v;Operator.update(.05,K(Operator.phase==='run'?(d<v*v/3.2+.8?'KeyS':v<9?'KeyW':''):''));Trains.advance(.05);Buses.update(.05,P);top.v=Math.max(top.v,b.v);if(ph!=='dwell'&&Operator.phase==='dwell')stops++;ph=Operator.phase}
   const on=!!Operator.on,m=b.s-s0;Operator.leave('');const after=run(60,()=>b.v>3);const stop=b.R.stops[b.next];Dev.due&&Buses.skip(Buses.due());const t=run(20,()=>b.stop&&b.open>.9);
   return {front,on,metres:Math.round(m),top:+top.v.toFixed(1),stops,drivesOn:after,ride:!!Buses.ride,skipTo:b.stop?.id===stop?.id,t}});console.log(JSON.stringify(r));assert(r.stops>0&&r.drivesOn!==null&&r.ride)};
 for(const k of only||Object.keys(parts))await parts[k]();
 console.log(errors.length?[...new Set(errors)].slice(0,5).join('\n'):'no errors');await b.close();assert(!errors.length)
})().catch(e=>{console.error(e);process.exit(1)});
