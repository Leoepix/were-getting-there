/* What a car hits in the 1:1 city, and what that does to it. Used by js/driver.js.
   The body is one box with the size of the drawn car, moved in a straight line up to the very first thing in its way,
   so nothing is too thin or too fast to be missed. The things are the same solids that stop the player on foot (COL in city.js):
   buildings, walls, bridge sides, poles, trunks, parked cars. A blow pushes and turns the car depending on where it lands,
   and a car that stands loose (Driver.cars, or a parked one from CarModels) is shoved away.
   Everything is in metres, kilograms and seconds. See "Crashes" in docs/cars.md. */
'use strict';
const CarCrash=(()=>{
 const SKIN=.012,KERB=.36,CLIP=.34,SLIDE=6.2,LOOSE=3,limit=(v,a,b)=>Math.max(a,Math.min(b,v));
 const moving=new Set(),half=new WeakMap();let stamp=0;
 /* ---------- boxes ---------- */
 // A solid is x, z, half sizes w and d, and c, s: its sides run along (c,-s) and (s,c).
 const reach=(o,x,z)=>Math.abs(o.c*x-o.s*z)*o.w+Math.abs(o.s*x+o.c*z)*o.d;
 /* When box A, moving by (dx,dz), first touches B: {t, nx, nz} with the normal away from B. Overlapping already: t -1 and how deep. */
 function meet(A,B,dx,dz){
  const X=A.x-B.x,Z=A.z-B.z;let enter=-1e9,leave=1e9,ex=0,ez=0,deep=1e9,mx=0,mz=0,apart=false;
  for(let i=0;i<4;i++){
   const o=i<2?A:B,x=i&1?o.s:o.c,z=i&1?o.c:-o.s,gap=X*x+Z*z,r=reach(A,x,z)+reach(B,x,z),v=dx*x+dz*z,over=r-Math.abs(gap),side=gap<0?-1:1;
   if(over<deep){deep=over;mx=x*side;mz=z*side}
   if(over<=0)apart=true;
   if(Math.abs(v)<1e-9){if(over<=0)return null;continue}
   const a=(-Math.sign(v)*r-gap)/v,b=(Math.sign(v)*r-gap)/v;
   if(a>enter){enter=a;ex=-Math.sign(v)*x;ez=-Math.sign(v)*z}
   if(b<leave)leave=b
  }
  if(!apart)return {t:-1,deep,nx:mx,nz:mz};
  return enter<=leave&&enter>=0&&enter<=1?{t:enter,nx:ex,nz:ez}:null
 }
 /* The stretch of a box's outline that faces (nx,nz), measured along the line across it. */
 function facing(o,nx,nz){
  let top=-1e9;const p=[];
  for(const a of[-1,1])for(const b of[-1,1]){const x=o.x+o.c*o.w*a+o.s*o.d*b,z=o.z-o.s*o.w*a+o.c*o.d*b,h=x*nx+z*nz;p.push([h,z*nx-x*nz]);top=Math.max(top,h)}
  const l=p.filter(q=>q[0]>top-.05).map(q=>q[1]);return [Math.min(...l),Math.max(...l),top]
 }
 /* Where two touching boxes touch: the middle of the edge they share. */
 function touch(A,B,nx,nz){
  const [a,b,h]=facing(A,-nx,-nz),[c,d]=facing(B,nx,nz),lo=Math.max(-b,c),hi=Math.min(-a,d),m=lo<=hi?(lo+hi)/2:limit((c+d)/2,-b,-a);
  return [-h*nx-m*nz,-h*nz+m*nx]
 }
 /* ---------- what is out there ---------- */
 /* Homes that are still being built have no walls yet, only outlines. */
 function outline(t){
  if(half.has(t))return half.get(t);const l=[];half.set(t,l);
  for(const b of t.pending.list)for(const r of b.rings)r.forEach((p,i)=>{const q=r[(i+1)%r.length],n=Math.hypot(q[0]-p[0],q[1]-p[1]);if(n>.05)l.push({x:(p[0]+q[0])/2,z:(p[1]+q[1])/2,w:n/2,d:.065,c:(q[0]-p[0])/n,s:-(q[1]-p[1])/n,y0:b.base-1,y1:b.top,tag:'tower'})});
  return l
 }
 function around(b,far,skip){
  const l=[],R=Math.hypot(b.w,b.d)+far+.1,x0=b.x-R,x1=b.x+R,z0=b.z-R,z1=b.z+R;stamp++;
  const add=o=>{
   if(o.seen===stamp)return;o.seen=stamp;if(o.cabin||o.car&&o.car===b.car||skip?.has(o))return;
   // Its height is compared with the car's where it stands: a car on a hill has its nose up.
   const u=limit(-(o.x-b.x)*b.s-(o.z-b.z)*b.c,-b.d,b.d),y=b.y+b.grade*u;
   if(o.y1>y+KERB&&o.y0<y+b.H-.05)l.push(o)
  };
  for(let i=Math.floor(x0/CC);i<=Math.floor(x1/CC);i++)for(let j=Math.floor(z0/CC);j<=Math.floor(z1/CC);j++)for(const o of COL.get(ckey(i,j))||[])add(o);
  if(typeof Rebuild!=='undefined')for(let i=Math.floor(x0/128);i<=Math.floor(x1/128);i++)for(let j=Math.floor(z0/128);j<=Math.floor(z1/128);j++){const t=Rebuild.tiles.get(tkey(i,j));if(t?.pending)for(const o of outline(t))if(Math.abs(o.x-b.x)<R+o.w&&Math.abs(o.z-b.z)<R+o.w)add(o)}
  // The car being driven has no solid of its own.
  const on=typeof Driver!=='undefined'&&Driver.on;if(on&&on!==b.car&&Math.hypot(on.x-b.x,on.z-b.z)<R+4)add(box(on));
  return l
 }
 /* ---------- cars ---------- */
 const size=M=>M.k==='patrol'?{L:2.5,w:1.05,H:1.8}:Coachwork.shapes.get(M.k)||{L:M.L,w:.5,H:1.3};
 /* Without the last centimetres of the mirrors. */
 function box(v){
  const S=size(v.K),m=v.rd.p.mass;
  return {car:v,x:v.x,z:v.z,w:S.w-.05,d:S.L-.02,c:Math.cos(v.rd.h),s:Math.sin(v.rd.h),y:v.h0+v.lift,H:S.H,y0:v.h0+v.lift-.2,y1:v.h0+v.lift+S.H,grade:v.rd.grade||0,m,I:m*(S.w*S.w+S.L*S.L)/3}
 }
 const aim=(b,h)=>{b.c=Math.cos(h);b.s=Math.sin(h)};
 /* The solids of a standing car: the body up to the hood, and the cabin on top of it. Both can be stood on. */
 function solid(v,yes){
  for(const o of v.cols||[])rmCol(o);v.cols=v.col=null;if(!yes)return;
  const S=size(v.K),y=v.h0;let hood=S.H,a=0,b=0;
  if(S.top&&S.H<2.3){
   const at=[];for(let i=0;i<=40;i++)at.push([S.L*.9*(i/20-1),S.top(S.L*.9*(i/20-1))]);
   const low=Math.min(at[3][1],at[37][1]),up=at.filter(p=>p[1]>low+.28);
   if(up.length>4&&up.length<40){const flat=at.filter(p=>p[1]<=low+.28);hood=flat.reduce((n,p)=>n+p[1],0)/flat.length;a=up[0][0];b=up[up.length-1][0]}
  }
  const put=(off,w,d,h,cabin)=>{const o=addCol(v.x+Math.sin(v.h)*off,v.z+Math.cos(v.h)*off,w,d,v.h,'car');o.y0=y-.3;o.y1=y+h;o.car=v;o.cabin=cabin;v.cols.push(o)};
  v.cols=[];put(0,S.w,S.L,hood,false);if(b>a)put((a+b)/2,S.w*.86,(b-a)/2,S.H,true);v.col=v.cols[0]
 }
 /* A parked car out of CarModels becomes a real one once something hits it hard enough. */
 function loosen(o,b,speed){
  if(o.car)return o.car;if(o.traffic)return speed>1.5?CityTraffic.loosen(o.traffic):null;if(speed<LOOSE||o.tag!=='car'&&o.tag!=='parked'||typeof CarModels==='undefined'||!CarModels.nearest)return null;
  const q=CarModels.nearest(o.x,o.y0+.3,o.z,.6),id=q&&Driver.idOf(q.o.k);if(!id)return null;
  const p=q.o;CarModels.take(q);rmCol(o);return Driver.spawn(id,{x:p.x,z:p.z,y:p.y,yaw:p.a,col:p.c,level:b.car.level})
 }
 /* ---------- a blow ---------- */
 /* n points at A. Gives both their new speed and turn, and returns how fast they met. */
 function blow(A,a,B,b,o,nx,nz){
  const [px,pz]=touch(A,o,nx,nz),rx=px-A.x,rz=pz-A.z,k=rz*nx-rx*nz,qx=B?px-B.x:0,qz=B?pz-B.z:0,l=B?qz*nx-qx*nz:0;
  const vx=()=>a.vx+a.yaw*rz-(B?b.vx+b.yaw*qz:0),vz=()=>a.vz-a.yaw*rx-(B?b.vz-b.yaw*qx:0);
  const into=vx()*nx+vz()*nz;if(into>=-1e-6)return 0;
  const push=(j,x,z)=>{const t=rz*x-rx*z,u=qz*x-qx*z;a.vx+=j*x/A.m;a.vz+=j*z/A.m;a.yaw+=j*t/A.I;if(B){b.vx-=j*x/B.m;b.vz-=j*z/B.m;b.yaw-=j*u/B.I}};
  // Sheet metal takes most of a hard blow, a gentle one bounces a little.
  const e=limit(.3+into*.02,.06,.25),j=-(1+e)*into/(1/A.m+k*k/A.I+(B?1/B.m+l*l/B.I:0));push(j,nx,nz);
  // Along the wall it scrapes.
  const tx=-nz,tz=nx,slip=vx()*tx+vz()*tz,g=rz*tx-rx*tz,h=B?qz*tx-qx*tz:0;push(limit(-slip/(1/A.m+g*g/A.I+(B?1/B.m+h*h/B.I:0)),-.28*j,.28*j),tx,tz);
  a.yaw=limit(a.yaw,-5,5);if(B)b.yaw=limit(b.yaw,-5,5);
  A.hit=[px,pz,nx,nz];return -into
 }
 /* The way out of a thin wall is across it, not along it to where the piece ends. */
 function flank(b,o){
  if(Math.min(o.w,o.d)>.3||Math.max(o.w,o.d)<.8)return null;const [x,z]=o.w<o.d?[o.c,-o.s]:[o.s,o.c],off=(b.x-o.x)*x+(b.z-o.z)*z,deep=reach(b,x,z)+Math.min(o.w,o.d)-Math.abs(off);
  return deep>0&&deep<CLIP?{deep,nx:off<0?-x:x,nz:off<0?-z:z}:null
 }
 /* Moves a car by its speed for dt. s holds vx, vz, yaw and h. Returns how hard it hit, 0 for nothing. */
 function move(v,s,dt){
  const b=box(v),skip=v.inside;aim(b,s.h);let worst=0,left=dt,near=around(b,Math.hypot(s.vx,s.vz)*dt+.6,skip);
  const strike=(o,nx,nz)=>{
   const speed=-(s.vx*nx+s.vz*nz),car=loosen(o,b,speed);if(car&&car!==o.car){near=near.filter(q=>q!==o);for(const q of car.cols||[])if(!q.cabin)near.push(q);o=car.cols?.[0]||o}
   const B=car?box(car):null,force=blow(b,s,B,B&&car.rd,o,nx,nz);
   if(car&&force){const f=Math.hypot(car.rd.vx,car.rd.vz)+Math.abs(car.rd.yaw);if(f>.15)moving.add(car);if(force>1.6&&car!==Driver.on)harm(car,force)}
   if(force>worst){worst=force;v.contact={at:b.hit,o,scrape:Math.abs(s.vx*nz-s.vz*nx)}}
  };
  // Turning may have swung a corner into something: back out of it.
  let stuck=false;
  for(let n=0;n<6;n++){
   let far=null,what;for(const o of near){const m=meet(b,o,0,0);if(m?.deep>0&&(!far||m.deep>far.deep)){far=m;what=o}}
   if(!far){stuck=false;break}stuck=true;far=flank(b,what)||far;
   b.x+=far.nx*(far.deep+SKIN);b.z+=far.nz*(far.deep+SKIN);strike(what,far.nx,far.nz)
  }
  if(stuck&&v.safe){
   // No room to turn here. Keep the way it stood; if even that is taken, let go of whatever it stands in.
   [b.x,b.z,s.h]=v.safe;aim(b,s.h);s.yaw=0;s.vx*=.7;s.vz*=.7;left=0;
   for(const o of near){const m=meet(b,o,0,0);if(m&&m.deep>.02)(v.inside??=new Set()).add(o)}
  }
  // A car that turns away from a wall still leans on it: the way left over goes along what it touched.
  const lean=[];
  for(let n=0;n<6&&left>1e-6;n++){
   let dx=s.vx*left,dz=s.vz*left;for(const [x,z] of lean){const i=dx*x+dz*z;if(i<0){dx-=i*x;dz-=i*z}}if(lean.some(([x,z])=>dx*x+dz*z<-1e-9))break;
   if(dx*dx+dz*dz<1e-10)break;
   let first=null,what;for(const o of near){const m=meet(b,o,dx,dz);if(m&&m.t>=0&&(!first||m.t<first.t)){first=m;what=o}}
   if(!first){b.x+=dx;b.z+=dz;break}
   const {nx,nz}=first,t=Math.max(0,first.t-SKIN/Math.max(1e-6,-(dx*nx+dz*nz)));b.x+=dx*t;b.z+=dz*t;left*=1-t;
   // Only a corner caught it: it slips past, as bumpers do. Joints between two pieces of wall are the same thing.
   if(!what.car){
    let over=1e9,X=0,Z=0;
    for(const [x,z] of[[-nz,nx],[what.c,-what.s],[what.s,what.c]]){
     if(Math.abs(x*nx+z*nz)>.7||Math.abs(dx*x+dz*z)>.5*Math.hypot(dx,dz))continue;const off=(b.x-what.x)*x+(b.z-what.z)*z,o=reach(b,x,z)+reach(what,x,z)-Math.abs(off);
     if(o<over){over=o;X=off<0?-x:x;Z=off<0?-z:z}
    }
    if(over<CLIP){
     const x=b.x,z=b.z;b.x+=X*(over+SKIN);b.z+=Z*(over+SKIN);
     if(!near.some(o=>o!==what&&meet(b,o,0,0)?.deep>0)){const c=s.vx*X+s.vz*Z;if(c<0){s.vx-=X*c;s.vz-=Z*c}continue}
     b.x=x;b.z=z
    }
   }
   strike(what,nx,nz);lean.push([nx,nz])
  }
  v.x=b.x;v.z=b.z;
  if(!stuck)v.safe=[b.x,b.z,s.h];
  if(skip?.size){const c=around(b,.5);for(const o of skip)if(!c.includes(o)||!(meet(b,o,0,0)?.deep>0))skip.delete(o)}
  return worst
 }
 /* A spot the ground under refuses (water, a ledge without a wall): which way is out? Looks round the car. */
 function shore(x,z,ok){
  let a=0,b=0;for(let i=0;i<12;i++){const c=Math.cos(i*Math.PI/6),d=Math.sin(i*Math.PI/6);if(!ok(x+c*1.2,z+d*1.2)){a-=c;b-=d}}
  const l=Math.hypot(a,b);return l>.3?[a/l,b/l]:null
 }
 /* ---------- cars that were hit ---------- */
 function roll(v,dt){
  const s=v.rd,V=Math.hypot(s.vx,s.vz);
  if(V<.12&&Math.abs(s.yaw)<.08){s.vx=s.vz=s.yaw=0;return false}
  const k=Math.max(0,1-SLIDE*dt/Math.max(V,1e-6));s.vx*=k;s.vz*=k;s.yaw*=Math.exp(-2.4*dt);s.yaw-=Math.sign(s.yaw)*Math.min(Math.abs(s.yaw),1.1*dt);s.h+=s.yaw*dt;
  const x=v.x,z=v.z,h=v.h;const force=move(v,s,dt);if(force>1.6)harm(v,force);
  const g=Rebuild.ground(v.x,v.z,v.h0,v.level);
  if(!g||g.h-v.h0>.5){v.x=x;v.z=z;s.h=h;s.vx=s.vz=s.yaw=0;return false}
  v.h=s.h;v.level=g.level;v.lift+=v.h0-g.h;v.h0=g.h;
  if(v.lift>.02){v.sink=(v.sink||0)-Phys.g*dt;v.lift=Math.max(0,v.lift+v.sink*dt)}else{v.lift=0;v.sink=0}
  return true
 }
 let done=0;
 function shove(dt){for(const v of moving){if(v===Driver.on||!Driver.cars.includes(v)){moving.delete(v);continue}if(!roll(v,dt)&&!v.lift)moving.delete(v),v.resting=true;v.stirred=true}}
 /* Every frame, driving or not. spent: move() has already taken care of this frame. */
 function tick(dt,draw){
  // The particles of gfx8.js were never started in this build, which left gun smoke invisible as well.
  if(!FX8.o&&W.scene&&W.r)FX8.init();if(FX8.o){FX8.o.material.uniforms.h.value=W.r.domElement.height;FX8.flush()}
  if(done)done=0;else for(let n=Math.ceil(dt*60),i=0;i<n;i++)shove(dt/n);
  for(const v of Driver.cars)if(v.stirred){v.stirred=false;if(v!==Driver.on){solid(v,true);draw(v,v.resting)}v.resting=false}
 }
 /* ---------- what it does ---------- */
 const tough=v=>v.K.tough||1;
 /* 30 mph into a wall costs a fifth of the car, 60 mph half of it, 110 all. */
 function harm(v,force){const was=v.hp??=100;v.hp=Math.max(0,was-Math.max(0,force-4)*2.2/tough(v));return was}
 const health=v=>(v.hp??100)<=0?.17:v.hp<30?.63:1;
 /* The car being driven hit something at force m/s. */
 function feel(v,force){
  const was=harm(v,force),c=v.contact?.at;
  if(was>0&&v.hp<=0)UI.toast('She’s cooked','It barely moves. Get out and call another with C.',4);else if(was>=30&&v.hp<30)UI.toast('That didn’t sound good','It’s limping.',3);
  if(c)FX8.emit(limit(force*2.2,5,46)|0,V3(c[0],v.h0+v.lift+.75,c[1]),{c:'#ffc46a',up:1,sp:limit(force*.5,2,9),life:.7,s:.07,g:9});
  if(force>9&&c)FX8.emit(limit(force*.4,3,12)|0,V3(c[0],v.h0+v.lift+.5,c[1]),{k:1,c:'#8f8a84',sp:1.4,life:1.5,s:.5,g:-.4});
  if(force>22)Hero.hurt(Math.min(45,(force-20)*1.4))
 }
 /* Sparks while the side drags along a wall, smoke from a wreck. */
 function trail(v,dt){
  const c=v.contact;v.spark=(v.spark||0)-dt;
  if(c&&c.scrape>5&&v.spark<=0){v.spark=.05;FX8.emit(2,V3(c.at[0],v.h0+v.lift+.5,c.at[1]),{c:'#ffb350',sp:2.4,life:.35,s:.035,g:8})}v.contact=null;
  v.fume=(v.fume||0)-dt;
  if((v.hp??100)<30&&v.fume<=0){v.fume=.16;const L=size(v.K).L*.75;FX8.emit(1,V3(v.x-Math.sin(v.h)*L,v.h0+v.lift+.95,v.z-Math.cos(v.h)*L),{k:1,c:v.hp<=0?'#2c2b2b':'#8a8886',sp:.4,life:2,s:.42,g:-.6})}
  tyres(v,dt)
 }
 /* Smoke off the tyres that spin or slide: a burnout (W and S together), donuts, drifts, a locked handbrake. Dust where the ground is loose. */
 function tyres(v,dt){
  const s=v.rd,spd=Math.hypot(s.vx,s.vz),spin=s.burnout||s.donut?1:s.wspin>.45&&s.gas>.4?limit(s.wspin,0,1)*.6:0,skid=spd>3?Math.max(s.drift>.28?s.drift:0,s.lockRear&&spd>4?.6:0,s.slip>.4?limit(s.slip,0,1)*.7:0):0,k=s.grounded&&v.lift<.12?Math.max(spin,skid):0;
  // A burnout thickens over its first second.
  v.heat=limit((v.heat||0)+(k>.05?dt*1.1:-dt*1.6),0,1);v.puff=Math.min(v.puff||0,.05)-dt;if(k<=.05||v.puff>0)return;v.puff=.045;
  const loose=!v.deck&&SOFT.has(GroundCover.at(v.x,v.z)),wet=W.weather==='rain'||W.weather==='snow',S=size(v.K),bike=v.K.ride&&S.w<.6,fx=-Math.sin(s.h),fz=-Math.cos(s.h),front=spin>=skid&&s.p.drive==='FWD',ends=spin>=skid&&s.p.drive==='AWD'?[1,-1]:[front?1:-1];
  const c=loose?'#a08a6c':wet?'#c3cad0':'#f0eeea',size0=(.45+.5*v.heat)*(.6+.4*k)*(wet?.7:1);
  for(const e of ends)for(const w of bike?[0]:[-1,1]){
   const x=v.x+fx*S.L*.6*e-fz*S.w*.8*w,z=v.z+fz*S.L*.6*e+fx*S.w*.8*w;
   FX8.emit(k>.5?3:1,V3(x,v.h0+v.lift+.14,z),{k:1,c,sp:.9,life:1.4+1.9*v.heat*k,s:size0,g:-.35,r:.16,v:V3(s.vx*.25-fx*(1.6*spin),.35,s.vz*.25-fz*(1.6*spin))})
  }
 }
 const SOFT=new Set(['lawn','rough','garden','wood','soil','earth','infield','marsh','sand','green','ballast','none']);
 return {move:(v,s,dt)=>{done=1;if(moving.size)shove(dt);return move(v,s,dt)},shore,solid,size,box,meet,touch,blow,tick,feel,trail,health,harm,moving,around}
})();
if(typeof module!=='undefined')module.exports=CarCrash;
