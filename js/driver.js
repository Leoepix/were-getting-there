/* Driving in the 1:1 city: getting in and out of any car, the road under it, what it hits, the cameras, the dials and the sound.
   How a car accelerates, turns and slides is js/drive-physics.js, brought over from the original game; its real top speeds are js/car-specs.js.
   Driver.spawn(kind,{x,z,yaw}) puts a car anywhere, which is what a dev menu needs. See docs/cars.md. */
'use strict';
const Driver=(()=>{
 const T=T3,P=Game.P,MPH=CityScale.mph,REACH=3.4,KEEP=8,cars=[];
 const limit=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
 MOTORS.patrol??={n:'Patrol car',s:'Patrol',k:'patrol',t:'n',acc:12,max:33,brk:20,turn:1.55,r:1.05,eye:1.42,L:2.5,cols:['#e9ecef'],hidden:1};
 let on=null,last='commuter',fov=72,root,near=null,look=0,still=0,turn=0,seenYaw=0,camYaw=0,camLow=0;
 const idOf=k=>MOTORS[k]?k:Object.keys(MOTORS).find(id=>MOTORS[id].k===k&&!MOTORS[id].animal);
 /* half length, half width and height of the drawn car */
 const size=CarCrash.size,solid=CarCrash.solid;
 function body(id,col){
  const M=MOTORS[id];if(M.k==='patrol')return Patrol.mesh();
  if(M.k===F80.id)return F80.drivingMesh(col);
  if(RealFleet.D[M.k]){const m=RealFleet.driving(M.k,col),trim=Coachwork.shapes.get(M.k)?.trim;if(trim)m.add(new T.Mesh(trim,MAT.car));return m}
  const m=motorMesh(id,col);if(!M.ride)RealFleet.rigKitCar(m,M.k);return m
 }
 const under=(v,x,z,y)=>Rebuild.ground(x,z,y,v.level);
 function pose(v){const s=v.rd;v.m.position.set(v.x,v.h0+v.lift+.04+s.heave,v.z);v.m.rotation.set(s.pitch,v.h,s.roll-(v.K.ride&&!v.K.offroad&&v.K.L<1.2?v.lean||0:0),'YXZ');Stunts.tilt(v)}
 /** Put a car somewhere: kind or MOTORS id, {x,z,yaw,y,col,level}. Returns the car, or null where nothing holds it up. */
 function spawn(kind,{x,z,yaw=0,y,col,level=0}={}){
  const id=idOf(kind),K=MOTORS[id];if(!K||!CarModels.ready)return null;
  const g=Rebuild.ground(x,z,y??Rebuild.surface(x,z),level);if(!g)return null;
  const v={id,K,name:K.n,col0:col||K.cols[0],type:'car',x,z,h:yaw,v:0,h0:g.h,lift:0,ball:g.h,rise:0,level:g.level,nos:1,d:0,L:K.L,mot:id,hp:100};
  v.rd=RoadDrive.state(CarSpecs.profile(id,K),yaw,0,g.h);v.m=body(id,v.col0);
  if(!root||!root.parent){root=new T.Group();root.name='Cars to drive';W.scene.add(root)}
  root.add(v.m);settle(v,.6);pose(v);solid(v,true);cars.push(v);
  // Only so many stay where they were left: the one furthest away goes first.
  while(cars.length>KEEP){const o=cars.filter(c=>c!==on&&c!==v).sort((a,b)=>Math.hypot(b.x-P.x,b.z-P.z)-Math.hypot(a.x-P.x,a.z-P.z))[0];if(!o)break;remove(o)}
  return v
 }
 function remove(v){if(v===on)leave();RideAlong.gone(v);solid(v,false);disposeTree(v.m);const i=cars.indexOf(v);if(i>=0)cars.splice(i,1)}
 /* lets the suspension find the slope a car is put down on */
 function settle(v,time){const keep=[P.x,P.z];P.x=v.x;P.z=v.z;v.rd.y=v.h0;for(let t=0;t<time;t+=.05)RoadDrive.suspension(v,v.rd,.05,(x,z)=>under(v,x,z,v.h0)?.h??v.h0);[P.x,P.z]=keep}
 function enter(v){
  if(on)leave();if(!v)return null;
  Metro.reset();Stations.reset();Trains.reset();Buses.reset();solid(v,false);on=v;last=v.id;
  P.x=v.x;P.z=v.z;P.y=v.h0;P.yaw=v.h;P.pitch=-.05;Rebuild.level=v.level;
  look=turn=0;seenYaw=P.yaw;camYaw=v.h;v.v=0;v.rd.h=v.h;v.rd.vx=v.rd.vz=0;
  v.c=cockpit(v.K.ride?'bike':'car',v.col0,v.K);VehicleRealism.outside(v);W.cam.add(v.c);
  if(v.K.ride&&!v.rider){v.rider=rider(v);if(v.rider)v.m.add(v.rider)}
  if(v.rider)v.rider.visible=true;
  sound(true);show(true);Rebuild.controls();RideAlong.enter(v);return v
 }
 function rider(v){
  if(v.K.L>1.7)return null;
  try{const m=kitPerson({...LOOKS[Game.save.look],seed:41,pose:'sit',plain:1});m.rotation.y=Math.PI;m.position.set(0,v.K.k==='cart'?.42:.28,v.K.k==='cart'?.2:.35);return m}catch(e){return null}
 }
 /* Out of the car, on whichever side has room. */
 function leave(step=true){
  const v=on;if(!v)return true;
  if(step){
   const s=size(v.K),c=Math.cos(v.h),n=Math.sin(v.h);solid(v,true);let spot=null;
   for(const [a,b] of [[-s.w-.5,-.2],[s.w+.5,-.2],[-s.w-.5,1.4],[s.w+.5,1.4],[0,s.L+.6],[0,-s.L-.6],[-s.w-1.3,0],[s.w+1.3,0]]){
    const x=v.x+c*a+n*b,z=v.z-n*a+c*b,g=under(v,x,z,v.h0);
    if(g&&Math.abs(g.h-v.h0)<.7&&!collide({x,z,y:g.h+.5},.32)){spot={x,y:g.h,z,level:g.level};break}
   }
   spot||=Rebuild.land(v.x,v.h0+.3,v.z);
   if(!spot){solid(v,false);return false}
   P.x=spot.x;P.y=spot.y;P.z=spot.z;Rebuild.level=spot.level
  }else solid(v,true);
  RideAlong.leave(v,step);Stunts.stop();on=null;v.v=0;v.rd=RoadDrive.state(v.rd.p,v.h,0,v.h0);v.lift=0;v.lean=0;settle(v,.6);pose(v);v.m.visible=true;if(v.rider)v.rider.visible=false;
  if(v.c){W.cam.remove(v.c);disposeTree(v.c);v.c=null}
  P.yaw=v.h;P.pitch=-.05;fov=72;sound(false);show(false);Rebuild.controls();return true
 }
 /* ---------- the world a car meets ---------- */
 const GRIP={lawn:.62,rough:.55,garden:.55,wood:.5,soil:.5,earth:.55,infield:.6,marsh:.35,sand:.42,turf:.65,green:.65,ballast:.5,town:.75,none:.7};
 function grip(v){
  if(v.deck)return 1;const c=GroundCover.at(v.x,v.z),k=GRIP[c]??1;
  return (v.K.offroad?Math.min(1,k*1.4):k)*(W.weather==='snow'?.44:W.weather==='rain'?.75:1)
 }
 const loaded=(x,z)=>Rebuild.tiles.has(tkey(Math.floor(x/128),Math.floor(z/128)));
 /* One short piece of the way. Walls, poles and other cars are js/car-crash.js; the ground is looked at here. */
 function advance(v,s,dt){
  const ox=v.x,oz=v.z,x=ox+s.vx*dt,z=oz+s.vz*dt;
  if(!loaded(x,z)){
   // Land that is still loading: wait for it, at speed. Where the map ends it is a wall.
   const i=Math.floor(x/1024),j=Math.floor(z/1024),id=i+'_'+j;
   if(Geography.available.has(id)||Suburbs.has(id)){v.wait=true;return}
   s.vx=s.vz=0;v.edge=2;return
  }
  const y=v.h0,force=CarCrash.move(v,s,dt);if(force)bump(v,force);
  const fx=-Math.sin(s.h),fz=-Math.cos(s.h),way=s.vx*fx+s.vz*fz<0?-1:1,nose=(size(v.K).L-.35)*way,rise=limit(s.grade||0,-.3,.3);
  let g=under(v,v.x,v.z,y);
  const bar=(g,h,most)=>!g||g.h-h>most&&v.lift<g.h-h,front=(x,z)=>under(v,x+fx*nose,z+fz*nose,y+rise*nose);
  const flat=bar(g,y,g?.deck?.46:.42),tip=!flat&&v.lift<.3&&bar(front(v.x,v.z),y+rise*nose,.95)&&!bar(front(ox,oz),y+rise*nose,.95);
  if(flat||tip){
   // Water, a ledge or a hole, under the middle or the end that goes first: slide along its edge.
   const a=tip?fx*nose:0,b=tip?fz*nose:0,h=tip?y+rise*nose:y,n=CarCrash.shore(ox+a,oz+b,(x,z)=>!bar(under(v,x,z,h),h,.7));
   const ok=(x,z)=>!bar(under(v,x,z,y),y,.42)&&(!tip||!bar(front(x,z),h,.95));let to=[ox,oz];
   if(n){
    const into=s.vx*n[0]+s.vz*n[1];if(into<0){s.vx-=into*n[0]*1.1;s.vz-=into*n[1]*1.1;const rub=1-limit(-into*.03,0,.35);s.vx*=rub;s.vz*=rub;s.yaw*=.8;bump(v,-into)}
    const q=[ox+s.vx*dt,oz+s.vz*dt];if(ok(...q))to=q
   }else{const V=Math.hypot(s.vx,s.vz);s.vx*=.2;s.vz*=.2;bump(v,V*.8)}
   [v.x,v.z]=to;g=under(v,v.x,v.z,y)||{h:y,level:v.level,deck:v.deck}
  }
  v.level=g.level;v.deck=g.deck;
  const go=(v.x-ox)*fx+(v.z-oz)*fz;RoadDrive.rollWheels(v,s,go,(v.z-oz)*fx-(v.x-ox)*fz,dt);v.d+=go;
  fall(v,s,g.h,dt)
 }
 /* h0 is what holds the car up, lift how far above it the car is: a kerb smoothed out, or a jump.
    "ball" is where the car would be if nothing held it. When the road drops away from that, it flies. */
 function fall(v,s,h,dt){
  const G=9.81*Phys.k,step=h-v.h0,far=Math.hypot(s.vx,s.vz)*dt;
  if(s.grounded){
   if(Math.abs(step)>.035+far*.3)v.lift-=step;
   v.lift=ease(v.lift,0,13,dt);
   v.rise=ease(v.rise,limit(step/dt,-14,14),7,dt);v.ball+=v.ballV*dt||0;v.ballV=(v.ballV||0)-G*dt;
   if(v.ball<=h+.01){v.ball=h;v.ballV=v.rise}
   else if(v.ball-h>.3){s.grounded=false;s.airTime=0;s.vy=v.ballV;v.lift=v.ball-h}
  }else{
   s.airTime+=dt;s.vy-=G*dt;v.lift+=s.vy*dt-step;
   if(v.lift<=0){s.landing=-s.vy;s.grounded=true;v.lift=0;v.ball=h;v.ballV=v.rise=0;s.vy=0;s.heave=limit(-s.landing*.018,-.18,0);s.airTime=0;if(s.landing>4)bump(v,s.landing*.7)}
  }
  v.h0=h
 }
 function bump(v,force){if(force<1.6)return;if(v.contact)v.struck=true;if(v.bumped>0)return;v.bumped=.3;v.shake=limit(force*.02,.03,.3);v.hits=(v.hits||0)+1;v.hardest=Math.max(v.hardest||0,force);thump(limit(force/14,.15,1));CarCrash.feel(v,force)}
 /* ---------- every frame at the wheel ---------- */
 function update(dt,keys){
  const v=on,s=v.rd,k=c=>keys.has(c);if(!(dt>0))return;
  const {x:tx,y:ty}=Thumbs.axis,wait=v.hold>0,gas=wait?0:k('KeyW')?1:ty<-.15?-ty:0,brake=wait?0:k('KeyS')?1:ty>.25?ty:0,steer=(k('KeyA')?1:0)-(k('KeyD')?1:0)-tx,hand=wait||k('Space')&&!Stunts.lift(v,true),want=(k('ShiftLeft')||k('ShiftRight'))&&gas&&!brake&&s.grounded;
  const boost=want&&v.nos>0&&!v.spent;v.nos=Driver.endless?1:limit(v.nos+(boost?-dt/4:dt/9),0,1);if(v.nos<=0)v.spent=true;else if(v.nos>.25)v.spent=false;
  v.boosting=boost;v.bumped=Math.max(0,(v.bumped||0)-dt);v.edge=Math.max(0,(v.edge||0)-dt);v.wait=false;v.mu=grip(v);
  // Never more than half a metre between two looks at what is ahead.
  const n=Math.max(1,Math.ceil(dt*75),Math.ceil(Math.hypot(s.vx,s.vz)*dt/.5)),d=dt/n;
  for(let i=0;i<n&&!v.wait;i++){RoadDrive.step(s,{gas,brake,steer,hand,boost},v.mu,s.grade,d,CarCrash.health(v));advance(v,s,d)}
  P.x=v.x;P.z=v.z;P.y=v.h0;Rebuild.level=v.level;s.y=v.h0;
  CarCrash.trail(v,dt);
  if(!v.wait)RoadDrive.suspension(v,s,dt,(x,z)=>under(v,x,z,v.h0)?.h??v.h0);
  v.lean=ease(v.lean||0,limit(s.ay*.09,-.6,.6),7,dt);
  // Looking around turns with the car, and drifts back to the road once the mouse rests.
  const moved=P.yaw-seenYaw;look=limit(look+moved,-Math.PI,Math.PI);still=Math.abs(moved)>1e-5?0:still+dt;
  if(still>1.2&&Math.abs(s.forward)>3)look=ease(look,0,2.2,dt);
  v.h=s.h;v.v=s.vx*-Math.sin(s.h)+s.vz*-Math.cos(s.h);v.st=s.steer;v.rpm=s.rpm;v.gear=s.gear;Stunts.update(v,dt,keys);
  seenYaw=P.yaw=v.h+look;pose(v);VehicleRealism.update(v);
  const f80=v.c?.userData.f80;if(f80){f80.wheel.rotation.z=-v.st*.98;f80.needles[0].rotation.z=-2.35+limit(Math.abs(v.v)/s.p.max,0,1)*4.7;f80.needles[1].rotation.z=-2.35+limit(s.rpm/s.p.red,0,1)*4.7}
  dials(v,dt);hum(v,k('KeyH'))
 }
 /* a car park has less headroom than the street */
 function roofed(v){if(typeof ParkingDecks==='undefined')return false;for(const D of ParkingDecks.live.values()){const [a,b,c,d]=D.box;if(v.x>a&&v.x<c&&v.z>b&&v.z<d&&v.h0<D.roof-1)return true}return false}
 function camera(cam,dt){
  const v=on,s=v.rd,fast=limit(Math.abs(v.v)/60,0,1),y0=v.h0+v.lift;v.shake=Math.max(0,(v.shake||0)-dt*.6);const j=v.shake*v.shake*1.5,wob=()=>(Math.random()*2-1)*j;
  const chase=Game.save.chase;if(Me.G)Me.G.visible=false;v.m.visible=chase;if(v.c)v.c.visible=!chase;
  if(chase){
   camYaw+=Math.atan2(Math.sin(P.yaw-camYaw),Math.cos(P.yaw-camYaw))*-Math.expm1(-(still<.2?30:6.5)*dt);
   camLow=ease(camLow,roofed(v)?1:0,5,dt);
   const big=Math.max(0,v.K.L-2.4),D=(6.4+big*2.5+fast*1.2)*(1-camLow*.25),H=lerp(2.35+big*1.4,1.75,camLow)-P.pitch*3.2,sx=Math.sin(camYaw),cz=Math.cos(camYaw),head=y0+1.15+big*.5;
   // Stop short of whatever is behind the car.
   let k=1.2;for(;k<D;k+=.5){const x=v.x+sx*k,z=v.z+cz*k;if(collide({x,z,y:lerp(head,y0+H,k/D)},.22)){k-=.5;break}}
   k=Math.min(k,D);v.back=k<(v.back??D)?k:ease(v.back??D,k,4,dt);
   const x=v.x+sx*v.back,z=v.z+cz*v.back,floor=Rebuild.ground(x,z,v.h0,v.level)?.h??Rebuild.surface(x,z);
   cam.position.set(x+wob(),Math.max(lerp(head,y0+H,v.back/D),(Math.abs(floor-v.h0)<8?floor:v.h0-9)+.45)+wob(),z+wob());
   cam.lookAt(v.x-sx*3,y0+1.1+big*.4+Math.max(-1,P.pitch*2.5),v.z-cz*3)
  }else{
   const up=v===on?Stunts.up:0,K=v.K,seat=K.ride||K.offroad?0:.38,c=Math.cos(v.h),n=Math.sin(v.h);
   cam.position.set(v.x-c*seat+n*.1,y0+K.eye+s.heave+Math.sin(up)*.22,v.z+n*seat+c*.1);
   cam.rotation.set(P.pitch+s.pitch+up*.42+wob()*.2,P.yaw+wob()*.2,s.roll,'YXZ');v.c?.rotation.set(-P.pitch+up*.34,-look,0)
  }
  fov=ease(fov,72+fast*(chase?12:8)+(v.boosting?5:0),4,dt);cam.fov=fov;cam.updateProjectionMatrix()
 }
 /* ---------- getting one ---------- */
 function closest(){
  let best=null,reach=REACH;
  for(const v of cars){if(v.flat)continue;const s=size(v.K),c=Math.cos(v.h),n=Math.sin(v.h),dx=P.x-v.x,dz=P.z-v.z,a=Math.abs(dx*c-dz*n)-s.w,b=Math.abs(dx*n+dz*c)-s.L,d=Math.hypot(Math.max(0,a),Math.max(0,b));if(d<Math.min(reach,1.8)&&Math.abs(v.h0-P.y)<1.6){reach=d;best={v}}}
  if(best)return best;const c=typeof Traffic!=='undefined'&&Traffic.nearest(P.x,P.y,P.z,1.8);if(c)return {t:c};const q=CarModels.nearest(P.x,P.y,P.z,REACH);return q&&idOf(q.o.k)?q:null
 }
 function board(q){
  if(q.v)return enter(q.v);if(q.t){const v=enter(Traffic.take(q.t));if(v)v.hot=1;return v}
  const {o}=q;CarModels.take(q);const v=enter(spawn(o.k,{x:o.x,z:o.z,y:o.y,yaw:o.a,col:o.c,level:Rebuild.level}));if(v)v.hot=1;return v
 }
 /* Room for this kind of car here, nose along h, on ground that is nearly level? Its height, or null. */
 function fits(id,x,z,h,y){
  if(!loaded(x,z))return null;const S=size(MOTORS[id]),c=Math.cos(h),n=Math.sin(h),g=Rebuild.ground(x,z,y??Rebuild.surface(x,z),y===undefined?0:Rebuild.level);if(!g||y!==undefined&&Math.abs(g.h-y)>1.2)return null;
  for(const b of [-S.L,-S.L/2,0,S.L/2,S.L]){const u=x+n*b,w=z+c*b,q=Rebuild.ground(u,w,g.h,g.level);if(!q||Math.abs(q.h-g.h)>.9||collide({x:u,z:w,y:q.h+.5},S.w+.1))return null}
  const dx=P.x-x,dz=P.z-z;return !on&&Math.abs(dx*c-dz*n)<S.w+.5&&Math.abs(dx*n+dz*c)<S.L+.5?null:g
 }
 /** Brings a car to the closest street: the one last driven, unless another kind is named. */
 function call(kind=last,col){
  const at=Rebuild.nearestStreet(P.x,P.z);if(!at||Math.hypot(at[1]-P.x,at[2]-P.z)>160){say('No street near enough to bring a car to');return null}
  const [name,x,z,yaw=0]=at,id=idOf(kind);
  for(const along of [0,7,-7,14,-14,22,-22,32,-32,45,-45])for(const flip of [0,Math.PI])for(const side of [1.9,0]){
   const h=yaw+flip,c=Math.cos(h),n=Math.sin(h),X=x+c*side-n*along,Z=z-n*side-c*along,g=fits(id,X,Z,h);if(!g)continue;
   const old=cars.find(v=>v.id===id&&v!==on&&!v.gid);if(old&&kind===last)remove(old);
   const v=spawn(id,{x:X,z:Z,yaw:h,y:g.h,level:g.level,col:col||old?.col0});if(v)say(v.name+' is waiting on '+title(name));return v
  }
  say('No room for a car on '+title(name));return null
 }
 /** A car right in front of the player, in line with the street they stand in. Where there is no room, on the closest street. */
 function place(kind,col){
  const id=idOf(kind),at=Rebuild.nearestStreet(P.x,P.z),S=size(MOTORS[id]);let h=P.yaw;
  if(at&&Math.hypot(at[1]-P.x,at[2]-P.z)<11){h=at[3]||0;if(Math.cos(h-P.yaw)<0)h+=Math.PI}
  for(const r of [S.L+2.2,S.L+3.5,S.L+5,S.L+7,S.L+10])for(const turn of [0,.25,-.25,.5,-.5,.9,-.9])for(const yaw of [h,h+Math.PI/2]){
   const x=P.x-Math.sin(P.yaw+turn)*r,z=P.z-Math.cos(P.yaw+turn)*r,g=fits(id,x,z,yaw,P.y);if(g)return spawn(id,{x,z,yaw,y:g.h,level:g.level,col})
  }
  return call(id,col)
 }
 /** Another car, or other paint, under the driver without stopping. */
 function swap(kind,col){
  const v=on;if(!v)return null;const {x,z,h,h0,level}=v,s=v.rd,[a,b]=[s.vx,s.vz],look0=look;
  leave(false);remove(v);const w=spawn(kind,{x,z,yaw:h,y:h0,level,col});if(!w)return null;enter(w);
  const k=Math.min(1,w.rd.p.max/Math.max(1,Math.hypot(a,b)));Object.assign(w.rd,{vx:a*k,vz:b*k,forward:Math.hypot(a,b)*k});w.rd.gear=1;P.yaw+=look0;return w
 }
 const title=s=>String(s).toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/\b(\d+)(St|Nd|Rd|Th)\b/g,(m,a,b)=>a+b.toLowerCase());
 function key(code){
  if(Hero.down||Hero.riding())return;
  if(code==='KeyE'){
   if(on){if(Math.abs(on.v)>4)say('Slow down before you get out');else if(!leave())say('No room to get out here')}
   else{const q=closest();if(q)board(q)}
  }else if(code==='KeyC'&&!on)(Driver.summon||call)();
  else if(code==='KeyV'&&on)Hero.view()
 }
 /* ---------- on screen ---------- */
 let panel,note,noteT=0,ask;
 function ui(){
  if(panel)return;const box=(css)=>{const e=document.createElement('div');e.style.cssText='position:fixed;z-index:1000;color:#fff;font:14px/1.3 system-ui;pointer-events:none;'+css;document.body.append(e);return e};
  panel=box('right:22px;bottom:210px;background:#10252bdd;border-radius:12px;padding:12px 18px 14px;min-width:150px;text-align:right;display:none');panel.id='dials';
  panel.innerHTML='<div style="font:700 44px/1 system-ui;font-variant-numeric:tabular-nums"><span>0</span><small style="font:600 13px system-ui;margin-left:6px;color:#c6dadb">mph</small></div><div style="display:flex;gap:10px;align-items:center;margin-top:8px"><b style="font-size:16px;color:#ffcf79;width:14px">1</b><div style="flex:1;height:6px;background:#ffffff26;border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:0;background:#d4e3e1"></i></div></div><div style="height:3px;background:#ffffff1c;border-radius:2px;margin-top:7px;overflow:hidden"><i style="display:block;height:100%;width:100%;background:#5ec8ff"></i></div>';
  ask=Hud.line()
 }
 const show=yes=>{ui();panel.style.display=yes?'block':'none'};
 const say=text=>{note=text;noteT=3.2};
 function dials(v){
  const [big,mid,low]=panel.children,mph=Math.round(Math.abs(v.v)*MPH);
  big.firstChild.textContent=mph;mid.firstChild.textContent=v.gear<0?'R':mph<1&&!v.rd.gas?'N':v.gear;
  const rev=limit(v.rpm/v.rd.p.red,0,1),bar=mid.lastChild.firstChild;bar.style.width=rev*100+'%';bar.style.background=rev>.9?'#ff7a59':'#d4e3e1';low.firstChild.style.width=v.nos*100+'%'
 }
 let wait=0;
 function prompt(dt,free){
  CarCrash.tick(dt,(v,rest)=>{if(rest)settle(v,.3);pose(v)});
  ui();noteT-=dt;wait-=dt;
  if(wait<=0){wait=.15;near=!on&&free&&!Hero.inside()?closest():null;for(const v of cars)if(v!==on)v.m.visible=Math.hypot(v.x-W.cam.position.x,v.z-W.cam.position.z)<420}
  let t=noteT>0?note:Steal.w||typeof Events!=='undefined'&&Events.asking?'':near?near.t?'E  ·  Take the '+near.t.q.M.n:'E  ·  '+(CarTheft.needs(near)?'Break into the ':'Drive the ')+(near.v?near.v.name:MOTORS[idOf(near.o.k)].n):on?.edge>0?'The map ends here':'';
  Hud.ask(ask,t)
 }
 /* ---------- sound: an engine, the wind, the horn and a bang. Its own small mixer, because the original one starts the music too. ---------- */
 let A=null;const quiet=new URLSearchParams(location.search).has('nosound');
 function mixer(){
  if(A||quiet)return A;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  const c=new C(),out=c.createGain(),low=c.createBiquadFilter(),g=c.createGain(),buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  out.gain.value=0;const top=c.createGain();out.connect(top);top.connect(c.destination);low.type='lowpass';low.connect(g);g.connect(out);
  const osc=[['sawtooth',.5],['triangle',.8],['square',.16]].map(([t,k])=>{const o=c.createOscillator(),q=c.createGain();o.type=t;q.gain.value=k;o.connect(q);q.connect(low);o.start();return o});
  const n=c.createBufferSource(),wf=c.createBiquadFilter(),wg=c.createGain();n.buffer=buf;n.loop=true;wf.type='bandpass';wf.Q.value=.5;wg.gain.value=0;n.connect(wf);wf.connect(wg);wg.connect(out);n.start();
  const horn=c.createGain();horn.gain.value=0;horn.connect(out);for(const f of [392,494]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(horn);o.start()}
  return A={c,top,out,low,g,osc,wf,wg,horn,buf}
 }
 function sound(yes){const a=yes?mixer():A;if(!a)return;if(yes)a.c.resume?.();a.out.gain.setTargetAtTime(yes?1:0,a.c.currentTime,.12);if(!yes)setTimeout(()=>{if(!on)a.c.suspend?.()},700)}
 function hum(v,horn){
  const a=A;if(!a)return;const t=a.c.currentTime,s=v.rd,set=(p,x)=>p.setTargetAtTime(x,t,.05),truck=s.p.mass>2300,f=s.rpm/60*(truck?3:v.K.ride?1:2),spd=Math.abs(v.v);
  a.osc.forEach((o,i)=>set(o.frequency,f*[1,.5,2.01][i]));set(a.low.frequency,220+s.rpm/s.p.red*(700+s.gas*1500));set(a.g.gain,v.K.pedal?0:.035+s.gas*.05);
  const slide=s.grounded&&(s.slip>.3||s.wspin>.45||s.drift>.3)&&spd>2;set(a.wf.frequency,slide?1900:300+spd*14);a.wf.Q.value=slide?3:.5;set(a.wg.gain,slide?.09:limit(spd/75,0,1)**1.5*.13);set(a.horn.gain,horn?.045:0)
 }
 function thump(k){const a=A;if(!a)return;const t=a.c.currentTime,n=a.c.createBufferSource(),f=a.c.createBiquadFilter(),g=a.c.createGain();n.buffer=a.buf;f.type='lowpass';f.frequency.value=260+k*900;g.gain.setValueAtTime(.35*k,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);n.connect(f);f.connect(g);g.connect(a.out);n.start(t,Math.random(),.4)}
 addEventListener('blur',()=>{if(A)A.out.gain.setTargetAtTime(0,A.c.currentTime,.1)});addEventListener('focus',()=>{if(A&&on)A.out.gain.setTargetAtTime(1,A.c.currentTime,.1)});
 return {loud(k){if(A)A.top.gain.value=k},spawn,remove,enter,leave,call,place,swap,idOf,endless:false,update,camera,key,prompt,closest,board,cars,get on(){return on},
  get last(){return last},set last(k){if(MOTORS[k])last=k},kinds:()=>Object.keys(MOTORS).filter(id=>!MOTORS[id].animal).map(id=>[id,MOTORS[id].n]),
  help:'WASD drive · Space handbrake · Shift boost · V camera · H horn · E get out'}
})();
