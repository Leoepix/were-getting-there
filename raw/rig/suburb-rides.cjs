/* Boards a train past the city line, rides to the next stop and steps off.
     node raw/rig/suburb-rides.cjs M1/0/Bryn PAO-LAN/0/Wayne ...   (line/run/start of the stop's name). PORT defaults to 8172. */
const {chromium}=require('playwright');
(async()=>{
 const views=process.argv.slice(2),url='http://127.0.0.1:'+(process.env.PORT||8172)+'/';
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});
  p.on('pageerror',e=>console.error('PAGE',e.stack));p.on('console',e=>{if(e.type()==='error')console.error('LOG',e.text().slice(0,300))});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  const t0=Date.now();await p.goto(url+'');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});console.log('loaded in',Date.now()-t0);
  for(const v of views){console.log(v,await p.evaluate(async v=>{
   const [svc,run,stop]=v.split('/'),q=Trains.plans.find(q=>q.id===svc),i=q.stops.findIndex(s=>s.run===+run&&s.name.startsWith(stop)&&s.id>=0),st=q.stops[i],P=Game.P;let nx=q.stops[i+1];
   const pt=(s,d,w)=>{const o={r:s.run,s:s.s},c=Trains.pose(q,o,0),co=Math.cos(c.yaw),si=Math.sin(c.yaw),u=q.spec.doors[0];return {x:c.x+w*co+u*si,z:c.z-w*si+u*co,y:c.y}};
   const m=RailPlan.at(q.runs[+run],st.s);await Rebuild.start(0,['t',m[0],m[2],0,0,m[1]+1]);Stations.stream({x:m[0],z:m[2]},true);
   const e=pt(st,0,(st.side||1)*(q.spec.W/2+.9)),f=Stations.floor(e.x,e.z,e.y,1.45);if(!f)return 'no floor by the door';
   P.x=e.x;P.z=e.z;P.y=f.y;Stations.on=f.st;
   const go=t=>{const now=((Trains.clock-q.phase-t)%q.step+q.step)%q.step;Trains.advance(q.step-now)};
   go(st.t+Math.min(6,st.dt/2));Trains.update(.01,P);const e2=pt(st,0,0);let k=0;for(;k<30&&!Trains.ride;k++){const l=Math.hypot(e2.x-P.x,e2.z-P.z);Rebuild.move((e2.x-P.x)/l*.1,(e2.z-P.z)/l*.1)}
   if(!Trains.ride)return 'not aboard, floor '+f.y.toFixed(2)+' car '+e.y.toFixed(2);
   let t=0,far=0;const a0=[P.x,P.z];let minGround=9,maxStep=0,py=P.y,px=P.x,pz=P.z;while(t<900){Trains.advance(.2);Trains.update(.05,P);t+=.25;if(!Trains.ride)return 'fell off after '+t+' s';const l=Math.hypot(P.x-px,P.z-pz);maxStep=Math.max(maxStep,Math.abs(P.y-py)-l*.07);px=P.x;pz=P.z;py=P.y;const o=Trains.ride.o;if(t>40&&o.stop&&o.stop!==st&&o.stop.id>=0&&o.open>.9)break;if((t*4|0)%40===0)await Geography.near(P.x,P.z)}
   const o=Trains.ride?.o;if(!o?.stop)return 'no next stop';const w=Trains.ride.q;await Geography.near(P.x,P.z);Stations.stream(P,true);const c=Trains.ride.pose,co=Math.cos(c.yaw),si=Math.sin(c.yaw),sd=(o.stop.side||1);
   const ride=Trains.ride;for(const [du,dw] of[[1,0],[0,1]])for(let n=0;n<160&&Trains.ride;n++){Trains.advance(-.0);if(du){const d=q.spec.doors[0]*(ride.i===q.cars-1&&q.cars>1?-1:1)-ride.u;if(Math.abs(d)<.06)break;const s=Math.sign(d)*.05;Rebuild.move(si*s,co*s)}else Rebuild.move(co*sd*.05,-si*sd*.05)}
   return 'rode '+Math.hypot(P.x-a0[0],P.z-a0[1]).toFixed(0)+' m to '+o.stop.name+' in '+t.toFixed(0)+' s, jolt '+maxStep.toFixed(2)+', '+(Trains.ride?'STILL ABOARD':'on platform '+(Stations.on?.n||'(land)'))
  },v))
  }
 }finally{await b.close()}
})()
