/* stunts.js: wheelies and close passes on the 1:1 map. The ranks, words, records and the
   feel of the wheelie are the first game's (Cut in moto8.js, which needs the old map).

   On a motorcycle, scooter, dirt bike or quad, hold Space at speed and the front wheel comes
   up. Near the balance point it stays there if you tap; hold on and you go over, S brings it
   down. Passing traffic with less than 1.35 m to spare counts as well. Both feed one score,
   which turns into cash once 3.4 seconds go by without either. Hit something and it's gone.

   Only cars with a driver count: traffic, police, buses and trolleys. Parked ones never do.
   Driver calls lift() before the physics, update() after it, and tilt() when it draws.
   Saved in Game.save.stunts {n: passes, wheel: longest, best: best run, got: [records]}.
   See docs/stunts.md. */
'use strict';
const Stunts=(()=>{
 const P=Game.P,S=()=>Game.save.stunts,LAST=3.4,CLOSE=1.35,FAST=9.5,MOST=300,AGAIN=20,BALANCE=.98,OVER=1.36,XP=[15,25,50,15,25,50,25,50];
 const GO=Cut.GO,RANK=Cut.RANK,near=new Map();
 const whole=(b)=>v=>Number.isFinite(v)?Math.round(clamp(v,0,b)):0,N=whole(1e9);
 Ride.FIELDS.stunts=v=>({n:N(v?.n),best:N(v?.best),wheel:Number.isFinite(v?.wheel)?clamp(v.wheel,0,9999):0,got:Array.isArray(v?.got)?[...new Set(v.got)].filter(i=>Number.isInteger(i)&&i>=0&&i<GO.length):[]});
 let n=0,pts=0,left=0,why='',big=0,w=0,wv=0,up=0,part=0,on=null,t=0,lastT=-9,lastS=0,el=null,told=false;
 const two=v=>!!v&&(v.K.ride&&v.K.k!=='cart'||/^(atv|dirt)$/.test(RealFleet.D[v.K.k]?.kind||''));
 const rank=()=>RANK[Math.min(RANK.length-1,n)];
 /* What really arrives: the Hustle skill adds to it. */
 const pay=n=>{const was=Game.save.cash;Ride.earn(n,'',true);return Math.round(Game.save.cash-was)};
 function zero(){n=pts=left=part=0;near.clear()}
 function add(p,name,k=1){n+=k;left=LAST;why=name;big=.25;pts+=Math.round(p*(1+(Math.min(12,n)-1)*.5));Snd.tone(330*1.0595**Math.min(24,n*2),.09,{v:.12,type:'triangle'})}
 function drop(title){if(pts>60){UI.toast(title,`${pts.toLocaleString()} points, gone. Ride away clean to bank them.`,2.6);Snd.play('bad')}zero()}
 function bank(){
  const v=pts,q=S();zero();if(v<=40)return;const best=v>q.best,cash=pay(Math.min(MOST,Math.round(v/14)));if(best)q.best=v;
  UI.toast(best&&v>300?'New best run':RANK[1],`${v.toLocaleString()} points. ${$n(cash)} from people filming at the light.`,2.8);Snd.play(v>900?'crowd':'good');records()
 }
 function records(){
  const q=S();GO.forEach(([k,need,cash,title,text],i)=>{if(q.got.includes(i)||q[k]<need)return;q.got.push(i);const got=pay(cash);Skills.award(XP[i]);UI.toast(`${title}: +${$n(got)}`,text,4.5);Snd.play('stamp');Ride.store()})
 }
 /* ---- close passes ---- */
 /* Everything with a driver near enough to matter: o, x, y, z, a (the way it points, +z first), half width and length, speed. */
 function each(f){
  for(const c of Traffic.a)if(!c.dead)f(c,c.x,c.y,c.z,c.a,c.W,c.L,c.v);
  for(const c of Police.cars)if(!c.men&&!c.dead)f(c,c.x,c.y,c.z,c.a,1,2.5,Math.abs(c.v));
  for(const b of Buses.live){const q=b.spec,m=(q.back-q.front)/2;f(b,b.p.x+Math.sin(b.p.yaw)*m,b.p.y,b.p.z+Math.cos(b.p.yaw)*m,b.p.yaw+Math.PI,q.W/2,(q.front+q.back)/2,b.v)}
  for(const r of Trains.now)if(r.q.mode==='T'||r.q.mode==='G')for(const c of r.cars)f(c,c.x,c.y,c.z,c.yaw+Math.PI,r.q.spec.W/2,r.q.spec.L/2,r.o.v||0)
 }
 function passes(v,sp){
  const half=CarCrash.size(v.K),bw=Math.min(.45,half.w),bl=half.L*.8;
  each((o,x,y,z,a,hw,hl,ov)=>{
   const dx=v.x-x,dz=v.z-z;let e=near.get(o);if(dx*dx+dz*dz>(hl+7)**2||Math.abs(y-v.h0)>2.2){if(e&&!e.done)near.delete(o);return}
   const s=Math.sin(a),c=Math.cos(a),al=dx*s+dz*c,lat=dx*c-dz*s,d=Math.hypot(Math.max(0,Math.abs(lat)-hw-bw),Math.max(0,Math.abs(al)-hl-bl));
   if(!e){if(d<CLOSE&&sp>FAST)near.set(o,{m:d,al,lat,side:Math.sign(lat),go:0,done:0});return}
   if(e.done)return;
   // Riding behind somebody is not a pass: you have to get from one end, or side, to the other.
   e.go=Math.max(e.go,Math.abs(al-e.al),Math.abs(lat-e.lat));if(d<e.m){e.m=d;e.side=Math.sign(lat)}
   if(d<e.m+.55||d<CLOSE*.8)return;if(e.go<2.5||sp<FAST){near.delete(o);return}
   e.done=t;hit(e.m,sp,Math.cos(v.h+Math.PI-a)<-.4&&ov>2,e.side,ov<1)
  });
  for(const [o,e] of near)if(e.done&&t-e.done>AGAIN)near.delete(o)
 }
 function hit(d,sp,head,side,still){
  const split=t-lastT<.55&&side!==lastS,tight=d<.4;lastT=t;lastS=side;S().n++;
  // Cars waiting at a light are worth half.
  add((20+(CLOSE-d)*40)*Math.min(2.2,sp/14)*(head?2:1)*(split?2.2:1)*(w>.3?1.6:1)*(still?.5:1),split?'Split the lane':head?'Against traffic':tight?'Paint thickness':'Near miss',split?2:1);
  Snd.nz(.22,1500,{v:.16,to:320});if((tight||split)&&Math.random()<.5)Snd.play('honk');records()
 }
 /* ---- the wheelie ---- */
 /* True while Space lifts the front wheel, so that it isn't the handbrake. */
 const lift=(v,hand)=>two(v)&&(w>0||hand&&v.v>3.2&&v.rd.grounded);
 function wheel(v,hold,down,sp,dt){
  if(!(hold&&sp>3.2&&v.rd.grounded||w>0))return;
  // Past the balance point its own weight pulls it over.
  wv+=((hold&&sp>2.4?6.4:-2.2)-(down?5:0)+(w-BALANCE)*5.2)*dt;wv*=Math.exp(-2.1*dt);w+=wv*dt;
  if(w<=0){if(up>.8){Snd.play('step');v.shake=.15}w=wv=up=0;return}
  if(w>OVER){over(v);return}
  if(w<.3||!v.rd.grounded)return;
  up+=dt;left=Math.max(left,2.2);if(!n)n=1;part+=(26+w*34)*dt*clamp(sp/12,.4,1.6)*(1+Math.min(11,n-1)*.2);pts+=part|0;part%=1;why=`Wheelie ${up.toFixed(1)}s`;
  const q=S();if(up>q.wheel){q.wheel=+up.toFixed(1);records()}
  if(Math.random()<dt*14)FX8.emit(1,V3(v.x+Math.sin(v.h)*.7,v.h0+.15,v.z+Math.cos(v.h)*.7),{k:1,c:'#b0aca4',sp:.5,life:.7,s:.25,g:-.2})
 }
 /* Too far: the run and most of the speed are gone. The rider stays on. */
 function over(v){w=wv=up=0;if(pts>60)drop('Looped it');else{zero();UI.toast('Looped it','Let go of Space before it comes all the way over.',2.6)}v.rd.vx*=.2;v.rd.vz*=.2;v.shake=.3;Snd.play('hit');FX8.emit(18,V3(v.x,v.h0+.2,v.z),{c:'#ffc46a',sp:5,life:.6,s:.05,g:9})}
 /* Turns the drawn bike about its rear axle. */
 function tilt(v){
  if(v!==on||!(w>0))return;const D=RealFleet.D[v.K.k],r=D?.axle||.62,R=D?.radius||.31,s=Math.sin(w),c=Math.cos(w),back=r*(1-c)-R*s;
  v.m.rotation.x+=w;v.m.position.y+=R*(1-c)+r*s;v.m.position.x+=Math.sin(v.h)*back;v.m.position.z+=Math.cos(v.h)*back
 }
 /* ---- every frame on the bike ---- */
 function update(v,dt,keys){
  t+=dt;if(v!==on){stop();on=v;if(two(v)&&!told){told=true;UI.toast('Cutting up','Pass moving cars close for points. Hold Space for a wheelie, tap it to balance, S brings it down.',6)}}
  if(!two(v)){v.struck=false;return}const sp=Math.abs(v.v);
  if(v.struck){v.struck=false;w=wv=up=0;drop('Clipped it')}
  passes(v,sp);wheel(v,keys.has('Space'),keys.has('KeyS'),v.v,dt);
  if(n&&w<.3&&(left-=dt)<=0)bank();draw(dt)
 }
 /* Off the bike. What was earned until then is kept, unless you were knocked out. */
 function stop(){if(Hero.down)zero();else bank();w=wv=up=0;on=null;draw(0)}
 function draw(dt){
  if(!el){if(!n)return;el=document.createElement('div');el.id='stunts';el.innerHTML='<b></b><em></em><span></span><i></i>';document.body.append(el)}
  el.style.display=n?'':'none';if(!n)return;big=Math.max(0,big-dt);const c=el.children,set=(e,s)=>{if(e.textContent!==s)e.textContent=s};
  set(c[0],pts.toLocaleString());set(c[1],n>1?`×${n} ${rank()}`:'');set(c[2],why);c[3].style.width=clamp(left/LAST)*100+'%';el.style.transform=`translateX(-50%) scale(${1+big*.6})`
 }
 return {two,lift,update,tilt,stop,get up(){return w},get run(){return {n,pts,left,why,up,w,wv}},near,BALANCE}
})();
