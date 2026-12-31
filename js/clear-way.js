/* clear-way.js: at super speed, whatever vehicle blocks the way of the bus, trolley or train you are on blows up.
   Buses.way, Trains.way and Metro.way give the place m metres ahead of the nose, along the route itself, so the
   other side of the street and the next track are left alone. Riding or driving makes no difference. Nobody
   blames the player: no heat and no XP. Whoever is on board feels only the shake (HeavyMap.boom).
   While Operator.swift is on, the bus and the driven train don't brake for vehicles: this file sees to them.
   People, signals and stops still hold a bus up. See docs/driving-trains.md. */
'use strict';
const ClearWay=(()=>{
 const HALF=1.35,STEP=1.2,TALL=2.6,MOST=2; // half of what the player rides in, plus a hand's width
 let count=0;
 /* Everything on wheels or rails that is near: middle, heading, half length and width, speed over the ground, and what ends it. */
 function around(x,z,far){
  const l=[],add=(X,Z,y,a,L,w,v,end)=>{if(Math.abs(X-x)<far+L&&Math.abs(Z-z)<far+L)l.push({x:X,z:Z,y,s:Math.sin(a),c:Math.cos(a),L,w,v,end})};
  if(Live.on){Live.rules.traffic(x,z,far,add);return l}
  for(const o of CityTraffic.a)add(o.x,o.z,o.y,o.a,o.L,o.W,o.v,e=>{CityTraffic.remove(o);car(o.q.M,o,e)});
  for(const o of Driver.cars)if(!(o.fuse>0)){const S=CarCrash.size(o.K);add(o.x,o.z,o.h0,o.h,S.L,S.w,0,e=>{Driver.remove(o);car(o.K,{x:o.x,y:o.h0,z:o.z,a:o.h+Math.PI,v:0},e)})}
  // Patrol cars have a fuse and a crew (js/heavy-rebuild.js): light it.
  for(const o of Police.cars)if(!(o.fuse>0))add(o.x,o.z,o.y,o.a,2.4,1,o.v||0,()=>{o.fuse=.001});
  for(const o of Trouble.cars)add(o.x,o.z,o.y,o.a,2.4,1,o.v||0,e=>{Trouble.scrap(o);car(MOTORS.commuter,o,e)});
  const tank=HeavyMap.tank;if(tank&&tank.hp>0)add(tank.x,tank.z,tank.y,tank.a,3.5,1.85,tank.v||0,()=>{tank.hp=0});
  const mine=Buses.ride?.b,train=Trains.ride,el=Metro.ride;
  for(const b of Buses.live)if(b!==mine){
   const q=b.spec,o=b.p,m=(q.back-q.front)/2,L=(q.back+q.front)/2,end=e=>{Buses.remove(b);hulk(o.x+Math.sin(o.yaw)*m,o.y,o.z+Math.cos(o.yaw)*m,o.yaw,L,q.W/2,q.H,'#7d8790',e)};
   add(o.x+Math.sin(o.yaw)*m,o.z+Math.cos(o.yaw)*m,o.y,o.yaw,L,q.W/2,-b.v,end);
   if(q.tail){const a=o.yaw+(b.bent||0),X=o.x+Math.sin(o.yaw)*q.joint+Math.sin(a)*q.tail.L/2,Z=o.z+Math.cos(o.yaw)*q.joint+Math.cos(a)*q.tail.L/2;add(X,Z,o.y,a,q.tail.L/2,q.W/2,-b.v,end)}
  }
  const rail=(p,L,W,H,off)=>{for(const c of p.cars)add(c.x,c.z,c.y,c.yaw,L/2,W/2,-((p.o||p).v||0),e=>{off();p.cars.filter(q=>Math.hypot(q.x-x,q.z-z)<far+40).slice(0,4).forEach(q=>hulk(q.x,q.y,q.z,q.yaw,L/2,W/2,H,'#8b9094',e))})};
  for(const p of Trains.now)if(!(train&&p.q===train.q&&p.k===train.k))rail(p,p.q.spec.L,p.q.spec.W,2.6,()=>Trains.remove(p));
  for(const p of Metro.trains)if(p.k!==el?.k)rail(p,16.6,2.7,2.6,()=>Metro.remove(p));
  return l
 }
 /* Off to one side, so that the way is clear when you get there. */
 function toss(b,e){if(!b)return;const k=(Math.random()<.5?-1:1)*rnd(6,10)/Math.sqrt(Math.max(1,(b.w||9)/9));b.vx+=e.dz*k+e.dx*4;b.vz+=-e.dx*k+e.dz*4;b.life=Math.min(b.life,25)}
 function car(M,o,e){const b=HeavyMap.wreck(M,o.x,o.y,o.z,o.a,o.v||0);HeavyMap.boom(o.x,o.y+.6,o.z,5.6,120);toss(b,e)}
 /* What is left of a bus or a train car: a burnt shell. */
 function hulk(x,y,z,a,L,W,H,col,e){
  const g=new GB(),n=Math.round(L/1.1);g.box(0,H*.24,0,W*1.9,H*.42,L*1.96,'#2b2725');g.box(0,H*.5,0,W*1.94,.12,L*1.9,col);g.box(0,H*.93,0,W*1.8,.16,L*1.9,'#1d1a19',{rz:.05});
  for(const s of[-1,1])for(let i=0;i<=n;i++)g.box(s*W*.92,H*.7,(i/n*2-1)*L*.93,.1,H*.44,.14,'#211e1c',{rz:rnd(-.12,.12)});
  const b=Guns.grounded(()=>Phys.piece(g.mesh(MAT.vc),x,y+.4,z,{ry:a,vy:rnd(5,8),wx:rnd(-.6,.6),wz:rnd(-1.6,1.6),wy:rnd(-1,1),r:W,h:0,w:20,up:H*.7,side:Math.PI,bounce:.15,fric:3,life:25,
   tick(b,dt,d){b.sm=(b.sm||0)-dt;if(b.sm>0||b.t>20||d>120)return;b.sm=.12;const p=V3(b.x+rnd(-1,1),b.y+H*.8,b.z+rnd(-1,1));FX8.emit(2,p,{k:1,c:'#232122',sp:.5,life:3,s:.8,g:-.6});if(b.t<9)FX8.emit(3,p,{c:'#ff7628',sp:1,life:.5,s:.4,g:-3})}}));
  for(const m of[-L*.5,L*.5])HeavyMap.boom(x+Math.sin(a)*m,y+.9,z+Math.cos(a)*m,5.6,120);toss(b,e)
 }
 /** Every frame, before the buses and trains move. rate: how many times faster than usual they run. */
 function tick(rate){
  if(!Operator.swift)return;const on=Trains.ride?Trains:Metro.ride?Metro:Buses.ride?Buses:null,w=on?.way();if(!w)return;
  const V=w.v*rate;if(V<2)return;const reach=5+Math.min(27,V*.55),a=w.at(0),b=w.at(1.5);if(!a||!b)return;
  const l=around(a[0],a[2],reach+4);if(!l.length)return;const hit=[];
  for(let m=0;m<=reach&&hit.length<MOST;m+=STEP){
   const p=w.at(m),q=w.at(m+1.5);if(!p||!q)break;const d=Math.hypot(q[0]-p[0],q[2]-p[2])||1,dx=(q[0]-p[0])/d,dz=(q[2]-p[2])/d;
   for(const o of l){
    if(o.hit||Math.abs(o.y-p[1])>TALL)continue;const x=p[0]-o.x,z=p[2]-o.z,al=Math.abs(x*o.s+z*o.c)-o.L,lat=Math.abs(x*o.c-z*o.s)-o.w;
    // One that pulls away faster than you come blocks nobody.
    if(Math.hypot(Math.max(0,al),Math.max(0,lat))>HALF||(o.s*dx+o.c*dz)*o.v>=V)continue;o.hit={dx,dz};hit.push(o);if(hit.length>=MOST)break
   }
  }
  const done=new Set();for(const o of hit)if(!done.has(o.end)){done.add(o.end);count++;o.end(o.hit)}
 }
 return {tick,get count(){return count}}
})();
