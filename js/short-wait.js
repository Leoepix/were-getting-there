/* Nobody waits long for a train or trolley. Where trains are follows from a clock (js/trains.js, js/metro.js),
   so a wait is cut by putting that clock on, for all of them at once: they still never meet on one track.
   It is only done when the picture stays the same, that is when no train the player can see moves, comes or goes.
   The next one then comes in from down the line, out of sight. Buses are brought one at a time, see bring() in
   js/buses.js. /?waits keeps the real waiting times. */
'use strict';
const ShortWait=(()=>{
 const P=Game.P,on=!new URLSearchParams(location.search).has('waits'),STAY=10; // seconds a train stands at most with the player on board
 // How long before its stop the next train is put on the line, the first of these at which nothing shows.
 const LEAD=[14,17,20,24,28,33,39,46,54];
 let next=0,here=0,was='';const eye=V3(),dir=V3();
 /** Could the player not see something as tall as a bus there? */
 function hidden(x,y,z,far=520){
  const d=Math.hypot(x-EYE.p.x,z-EYE.p.z);if(d<45)return false;if(d>far||!inView(x,z,10))return true;
  eye.copy(EYE.p);dir.set(x,y+2.4,z).sub(eye);const L=dir.length();dir.divideScalar(L);return Guns.wall(eye,dir,L)<L-7
 }
 const shows=(v,under)=>{
  if(under&&(!v.dark||Math.abs(v.y-P.y)>4))return false;
  return v.at.some(([x,z])=>{const d=Math.hypot(x-P.x,z-P.z);return d<60||(under?d<200&&inView(x,z,10):!hidden(x,v.y,z))})
 };
 const same=(a,b)=>Math.hypot(a.at[1][0]-b.at[1][0],a.at[1][1]-b.at[1][1])<.3&&Math.abs(a.open-b.open)<.05;
 function still(S,t,under){
  const A=S.scene(0),B=S.scene(t),a=new Map(A.map(v=>[v.id,v])),b=new Map(B.map(v=>[v.id,v]));
  for(const v of A)if(shows(v,under)){const w=b.get(v.id);if(!w||!same(v,w))return false}
  for(const v of B)if(shows(v,under)){const w=a.get(v.id);if(!w||!same(v,w))return false}
  return true
 }
 /* The next train here: [whose clock, where, seconds until it stands here, under the street] */
 function awaited(){
  if(Metro.on){const d=Metro.due(),q=Metro.locate(P.x,P.z);return d===null||!q?null:[Metro,'L',d,!Metro.kind(q.s)]}
  if(Stations.on){if(Stations.on.extra)return null;let d=Infinity;for(const q of Trains.plans)for(const s of q.stops)if(s.id===Stations.on.id&&!s.final)d=Math.min(d,Trains.eta(q,s));return [Trains,Stations.on.id,d,Trains.under]}
  // a trolley stop at the curb: the same street, the same way
  const s=BusStops.ready&&BusStops.at(P);if(!s||!(s.f&16))return null;let d=Infinity;
  for(const q of Trains.plans)if(q.mode==='T'||q.mode==='G'){if(!s.routes.includes(q.id))continue;let best=null,m=45;
   for(const o of q.stops){if(o.id>=0||o.final)continue;const a=RailPlan.at(q.runs[o.run],o.s),b=RailPlan.at(q.runs[o.run],o.s+3),e=Math.hypot(a[0]-s.x,a[2]-s.z);if(e<m&&(b[0]-a[0])*s.hx+(b[2]-a[2])*s.hz>1.5){m=e;best=o}}
   if(best)d=Math.min(d,Trains.eta(q,best))}
  return [Trains,'s'+s.id,d,false]
 }
 function tick(dt,flying){
  if(!on||flying||(next-=dt)>0)return;const gap=.4-next;next=.4;if(Operator.on||Operator.swift||typeof Bosses!=='undefined'&&Bosses.on||typeof Driver!=='undefined'&&Driver.on||Hero.down){was='';return}
  eyeSync();const S=Trains.ride?Trains:Metro.ride?Metro:null;
  if(S){ // on board: no long stay at a stop or at the end of the line
   was='';const r=S.rest();if(!r)return;if(r.stop?r.since>=STAY&&r.left>5:r.left>2)S.hurry(r.left-(r.stop?4.5:1));return
  }
  if(Buses.ride){was='';return}
  const a=awaited();if(!a||!isFinite(a[2])){was='';return}
  if(a[1]!==was){was=a[1];here=0}here+=gap;if(here<1.5||a[2]<=LEAD[0]+4)return;
  for(const l of LEAD){if(a[2]-l<4)return;if(still(a[0],a[2]-l,a[3])){a[0].hurry(a[2]-l);return}}
 }
 return {tick,hidden,still,awaited,get on(){return on}}
})();
