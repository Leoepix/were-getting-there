/* hero.js: the original game's player on the 1:1 map. The body and outfits come
   from player.js and kit.js, the chained hops from bunny-hop.js, gravity and
   the numbers in BASE from the original Game.move. Rebuild.move, Metro, Stations
   and Trains still decide what can be stood on.

   Between frames Game.P.y is where the feet are. While Rebuild runs its step it
   is the floor below them, and `lift` is how far above that floor they are.
   `perch` is the top of a stoop, crate or other low solid under them, if any.
   Solids with walk:1 are steps and porch floors (js/model-stream.js): walking is
   enough to get up on them, other solids need a jump.
   Later systems (skills, perks) raise a number through Hero.bonus and react to
   Hero.on('hop'|'dash'|'land'|'hurt'|'ko', f). Stamina, crouching, sliding and
   climbing are js/moves.js, which steps in through Hero.moves. */
'use strict';
const Hero=(()=>{
 const P=Game.P,KEEP=CityScale.save+'-player',R=.32,STEP=.42,MAXHP=100;
 const BASE={walk:5,platform:4.4,car:3.1,sprint:1.6,jump:4.7,hop:2,dash:11,dashEvery:.85,health:MAXHP};
 const moves={},bonus={},boost={},stat=k=>BASE[k]*(bonus[k]||1)*(boost[k]||1),calls={},tell=(k,...v)=>{for(const f of calls[k]||[])f(...v)};
 let lift=0,vy=0,perch=0,floor=0,shown=[NaN,0,0],spot=null,hop=BunnyHop.fresh(),tap=false,dash=0,dashCd=0,dashDir=[0,0],climb=null,duck=0,calm=0,back=0,own=false,stood=true,fov=72,down=false,ring,flash=0;
 const riding=()=>Trains.ride||Metro.ride||Buses.ride,inside=()=>!!(riding()||Metro.on||Stations.on);
 const save=()=>{try{localStorage.setItem(KEEP,JSON.stringify({chase:Game.save.chase,look:Game.save.look}))}catch(e){}};
 async function init(){
  Game.save={...SAVE0(),...Game.save};
  try{const s=JSON.parse(localStorage.getItem(KEEP))||{};Game.save.chase=s.chase!==false;Game.save.look=LOOKS[s.look]?s.look:0}catch(e){Game.save.chase=true;Game.save.look=0}
  Game.save.hp=stat('health');
  await unpackKit(MESHD,k=>/^(body|hair|x)_/.test(k));
  MAT.soft??=makeVC({side:T3.FrontSide,roughness:.86});
  Me.build();Me.G.name='Player';
  $('flash').style.background='#c8281e';ring=$('hp');const box=document.createElement('div');box.id='hero-health';box.append(ring);document.body.append(box);UI.health(Game.save.hp,stat('health'));
  // The original sounds, without its music: that belongs to the ported game.
  const wake=()=>{Snd.init();clearInterval(Snd.timer)};for(const e of['pointerdown','keydown'])addEventListener(e,wake)
 }
 /* Somebody else moved the player (map, freecam, a start): stand there. */
 function begin(){
  if(P.x!==shown[0]||P.y!==shown[1]||P.z!==shown[2]){lift=vy=dash=perch=0;climb=null;stood=true;spot=null;P.kx=P.kz=0;hop=BunnyHop.fresh();Me.yaw=P.yaw+Math.PI}
  else P.y=floor
 }
 function end(){floor=P.y;P.y+=lift;shown=[P.x,P.y,P.z]}
 const over=(x,z,y)=>{const f=Rebuild.footing(x,z,y,1);return f&&!f.metro&&!f.station?f:null};
 // Solids are tested this far above the feet: over a kerb when walking, close to the shoes in a jump.
 const shin=()=>Math.max(.15,.5-Math.max(0,lift-perch));
 /* How far above the floor the top of a solid holds the player up here. */
 function ledge(){
  let top=0;const up=Math.max(lift,stood?perch:0),y=P.y+up;
  for(const o of COL.get(ckey(Math.floor(P.x/CC),Math.floor(P.z/CC)))||[]){
   if(!up&&!o.walk||o.y1>y+(stood?STEP:shin())||o.y1<=P.y+top||Math.min(o.w,o.d)<.2)continue;
   const dx=P.x-o.x,dz=P.z-o.z;if(Math.abs(dx*o.c-dz*o.s)<o.w+.1&&Math.abs(dx*o.s+dz*o.c)<o.d+.1)top=o.y1-P.y
  }
  return top
 }
 /* One small step through the air. The feet keep their height, the floor changes. */
 function glide(dx,dz){
  const y=P.y+lift,q={x:P.x+dx,z:P.z+dz,y:Math.max(y,stood?P.y+perch:0)+shin()};collide(q,R);
  // Pushed out of the far side of something is not a step.
  if(Math.hypot(q.x-P.x-dx,q.z-P.z-dz)>R+.15)return false;
  const f=Rebuild.footing(q.x,q.z,y,1);
  if(!f){const ok=Rebuild.move(dx,dz);if(ok)spot=null;return ok}
  if(f.y>y+.3)return false;
  P.x=q.x;P.z=q.z;P.y=f.y;lift=y-f.y;spot=f;return true
 }
 /* Rebuild.move refused. Step over a crack in the ground, or off an edge. */
 function edge(dx,dz){
  const l=Math.hypot(dx,dz);if(!l)return false;
  for(const d of[.35,.7,1]){
   const q={x:P.x+dx/l*d,z:P.z+dz/l*d,y:P.y+.5},x=q.x,z=q.z;collide(q,R);if(Math.hypot(q.x-x,q.z-z)>.02)return false;
   const f=over(q.x,q.z,P.y);if(!f)return false;
   if(Math.abs(f.y-P.y)<=STEP){Object.assign(P,{x:f.x,y:f.y,z:f.z});Rebuild.settle(f);return true}
   if(f.y>P.y)return false
  }
  return glide(dx,dz)
 }
 function stride(dx,dz){
  if((lift>0||vy>0||stood&&perch>0)&&!inside())return glide(dx,dz)||glide(dx,0)||glide(0,dz);
  if(Rebuild.move(dx,dz))return true;
  if(!inside()&&edge(dx,dz))return true;
  // Slide along whatever stopped us, unless that is only the smaller part of the way.
  const [a,b]=Math.abs(dx)>Math.abs(dz)?[[dx,0],[0,dz]]:[[0,dz],[dx,0]];
  return Rebuild.move(...a)||Rebuild.move(...b)
 }
 function land(){
  const v=vy;lift=perch;vy=0;if(spot&&!perch){Rebuild.settle(spot);spot=null}
  if(v<-3)Snd.play('step');
  if(v<-13.5){hurt((-v-13.5)*9*(moves.fall?.()??1),1);Game.sh=.5}
  tell('land',-v)
 }
 function walk(dt,f,r,run){
  if(down)f=r=0;
  if(run&&Guns.steady())run=0;
  const up=moves.step?.(dt,{run:!!run&&!!(f||r),ground:stood,f,r});if(up&&!up.run)run=0;duck=damp(duck,up?.low||0,14,dt);
  const l=Math.max(1,Math.hypot(f,r)),on=riding(),wait=inside(),base=stat(on?'car':wait?'platform':'walk'),sp=base*(run?stat('sprint'):1)*(up?.pace??1);
  const s=Math.sin(P.yaw),c=Math.cos(P.yaw),vx=(c*r-s*f)/l*sp,vz=(-s*r-c*f)/l*sp;
  const ground=stood||lift<=perch+.03&&vy<=0,h=BunnyHop.update(hop,P,{dt,grounded:ground,eligible:!wait&&dash<=0&&!down,tap:tap&&!down&&!climb,vx,vz,speed:sp}),air=tap&&!down;tap=false;if(air&&!climb&&!wait)rise();
  if(h.x!==null){P.kx=h.x;P.kz=h.z}else{P.kx=damp(P.kx,vx,13,dt);P.kz=damp(P.kz,vz,13,dt)}
  dash=Math.max(0,dash-dt);dashCd=Math.max(0,dashCd-dt);if(dash>0)[P.kx,P.kz]=dashDir;if(climb)P.kx=P.kz=0;
  const x=P.x,z=P.z,dx=P.kx*dt,dz=P.kz*dt,d=Math.hypot(dx,dz);
  if(d>1e-4){
   const n=Math.ceil(d/.3);for(let i=0;i<n;i++){if(!stride(dx/n,dz/n))break;if(stood&&!inside())perch=ledge()}
   // Speed lost to a wall is gone. A moving train carries the player as well, so not there.
   if(!on&&!riding()){const u=(P.x-x)/dt,v=(P.z-z)/dt;if(Math.hypot(u-P.kx,v-P.kz)>1.2){P.kx=u;P.kz=v;hop.chain=0;const k=Math.hypot(u,v);if(k>stat('dash')*1.2){P.kx*=stat('dash')/k;P.kz*=stat('dash')/k}}}
  }
  // Lower ceilings on trains and in stations.
  if(climb)haul(dt);else if(h.jump&&ground){vy=on?stat('hop'):wait?3.6:stat('jump');Snd.play('jump');tell('hop',hop.chain)}
  stood=ground&&vy<=0;perch=inside()?0:ledge();
  // On foot, up and down steps: the feet follow quickly instead of jumping or falling.
  if(stood&&Math.abs(lift-perch)<=STEP){
   const k=Math.max(3,Math.hypot(P.kx,P.kz))*dt;lift=lift<perch?Math.min(perch,lift+k):Math.max(perch,lift-k);
   if(!lift&&spot){Rebuild.settle(spot);spot=null}
  }else if(climb)stood=false;else if(stood=false,lift>perch||vy>0){vy=Math.max(-60,vy-Phys.g*dt);lift+=vy*dt;if(lift<=perch&&vy<=0)land()}else lift=perch;
  const v=Math.hypot(P.kx,P.kz);
  if(v>.6&&(stood||lift<=perch+.01)){P.bob+=dt*v*2.1;const n=Math.floor(P.bob/Math.PI);if(n!==P.sn){P.sn=n;Snd.play('step')}}
  // Food does the healing. Rest alone only goes so far, until Walk It Off (street-skills.js).
  const most=stat('health')*(moves.rest?.()??1);if((calm+=dt)>6&&!down&&!Hero.sick&&Game.save.hp<most){Game.save.hp=Math.min(most,Game.save.hp+5*dt);UI.health(Game.save.hp,stat('health'))}
  fov=damp(fov,Game.ads||72+(run&&v>2?3:0),Game.ads?18*(Hero.quick||1)*(Guns.hook.aim?.(Guns.gun)||1):12,dt);flash=Math.max(0,flash-dt*1.6);$('flash').style.opacity=flash*.55
 }
 /* Fire Escape: is there a top to pull up onto, straight ahead and no more than `most` above the feet? */
 function rise(){
  const most=moves.climb?.()||0;if(!most)return;const y=P.y+lift,s=-Math.sin(P.yaw),c=-Math.cos(P.yaw);let best=null;
  for(const d of[.45,.7,.95]){const x=P.x+s*d,z=P.z+c*d;
   for(const o of COL.get(ckey(Math.floor(x/CC),Math.floor(z/CC)))||[]){const h=o.y1-y;if(h<.5||h>most||o.y0>y+1||Math.min(o.w,o.d)<.04)continue;const u=x-o.x,v=z-o.z;if(Math.abs(u*o.c-v*o.s)>o.w+.05||Math.abs(u*o.s+v*o.c)>o.d+.05)continue;if(!best||o.y1>best.top)best={top:o.y1,s,c,x,z}}
   if(best)break}
  if(!best||collide({x:best.x+s*.15,z:best.z+c*.15,y:best.top+.9},.2))return;
  climb={...best,t:0};dash=0;stood=false;vy=0;Snd.play('swish');tell('climb')
 }
 function haul(dt){
  const q=climb,top=q.top-P.y;q.t+=dt;vy=0;if(lift<top+.04)lift=Math.min(top+.05,lift+5*dt);
  else{const l=3.4*dt;q.go=(q.go||0)+l;if(!glide(q.s*l,q.c*l)||q.go>.75){climb=null;return}}
  if(q.t>1.6)climb=null
 }
 /* A push in one direction that the keys don't change: a slide, or the run to the next enemy. */
 function lunge(x,z,v,t){const l=Math.hypot(x,z)||1;dashDir=[x/l*v,z/l*v];dash=t}
 function dodge(f,r){
  if(down||climb)return;if(!f&&!r)f=-1;
  const say=moves.dash?.({air:lift>perch+.15,wait:dashCd});if(say===false||say===undefined&&dashCd>0)return;if(say?.hold)vy=Math.max(vy,1.6);
  const l=Math.hypot(f,r),s=Math.sin(P.yaw),c=Math.cos(P.yaw),v=stat('dash')/l;
  dashDir=[(c*r-s*f)*v,(-s*r-c*f)*v];dash=.22;if(!say?.free)dashCd=stat('dashEvery');Snd.play('swish');tell('dash')
 }
 /* fall: nobody did it. */
 function hurt(n,fall){
  n*=(bonus.hurt||1)*(bonus.wear||1); // wear is the jacket, perks: less than 1 is tougher
  if(down||Hero.god)return;if(moves.hurt&&!((n=moves.hurt(n,!!fall))>0))return;Game.save.hp=Math.max(0,Game.save.hp-n);calm=0;flash=1;Snd.play('hurt');UI.health(Game.save.hp,stat('health'));tell('hurt',n,fall);
  if(Game.save.hp>0)return;
  if(Hero.rescue?.()){Game.save.hp=stat('health')*.5;UI.health(Game.save.hp,stat('health'));return}
  down=true;Snd.play('lose');tell('ko');
  UI.fade(async()=>{const s=Rebuild.nearestStreet(P.x,P.z);try{if(s)await Rebuild.start(0,[s[0],s[1],s[2],0,P.yaw])}finally{Game.save.hp=stat('health')*.7;UI.health(Game.save.hp,stat('health'));down=false}},'You ran out of Health',.6)
 }
 const eye=()=>CityScale.eye-duck*.7;
 /* May the camera be here? y is its height. */
 function free(x,y,z){
  const t=Trains.ride,m=Metro.ride;if(Buses.ride)return Buses.inside(x,z);
  if(t||m){const o=(t||m).pose,c=Math.cos(o.yaw),s=Math.sin(o.yaw),a=x-o.x,b=z-o.z;return Math.abs(a*c-b*s)<(t?t.q.spec.W/2-.2:1.3)&&Math.abs(a*s+b*c)<(t?t.q.spec.L/2:9)-.6}
  if(Metro.on){const q=Metro.locate(x,z);return !!(q&&Metro.floor(q.s,q.v,floor,1.6))}
  if(Stations.on)return !!Stations.floor(x,z,floor,1.6)||!Stations.on.u;
  return !collide({x,y,z},.2)
 }
 function camera(dt){
  const cam=W.cam,first=!Me.update(dt)||down&&!lift,sh=Game.sh=Math.max(0,Game.sh-dt*1.6),j=sh*sh*.1;own=first;
  cam.fov=fov;cam.updateProjectionMatrix();
  cam.rotation.set(P.pitch+rnd(-j,j),P.yaw+rnd(-j,j),0,'YXZ');
  if(first){back=0;cam.position.set(P.x,P.y+eye()+Math.sin(P.bob)*.03,P.z);return}
  const on=riding(),wait=inside(),want=on?1.75:wait?2.9:3.3,side=on?.28:.5,pt=clamp(P.pitch,-1.15,.75),cp=Math.cos(pt),s=Math.sin(P.yaw),c=Math.cos(P.yaw);
  const at=d=>{const u=Math.min(1,d/1.2)*side;let y=P.y+1.78-duck*.62-Math.sin(pt)*d+.18*Math.min(1,d);y=Math.max(y,floor+.28);if(on)y=Math.min(y,P.y+2.02);else if(wait)y=Math.min(y,floor+2.3);return[P.x+s*cp*d+c*u,y,P.z+c*cp*d-s*u]};
  let k=0;for(let d=.3;d<=want+.01;d+=.3){if(!free(...at(d)))break;k=d}
  back=k<back?k:damp(back,k,7,dt);const p=at(Math.max(.02,back));
  // On a slope the ground behind may be higher than the ground underfoot.
  if(!wait){const g=Rebuild.sample(p[0],p[2]);if(g!==null&&g-floor<2.5&&floor-g<2.5)p[1]=Math.max(p[1],g+.28)}
  cam.position.set(...p);Me.G.visible=back>.7
 }
 /* Freecam looks at the player from outside, the aerial view from above. */
 function away(dt){own=false;if(!Me.G)return;const c=Game.save.chase;Game.save.chase=true;Me.update(dt);Game.save.chase=c;back=0;if(W.cam.fov!==72){W.cam.fov=fov=72;W.cam.updateProjectionMatrix()}}
 // boost and god belong to dev mode, bonus to perks.
 return {BASE,moves,bonus,boost,lunge,god:0,/* set while an illness wears you down (sick-city.js) */sick:false,stat,init,begin,end,walk,dodge,hurt,camera,away,free,inside,riding,
  jump(){tap=true},on(k,f){(calls[k]??=[]).push(f)},
  view(){Game.save.chase=!Game.save.chase;save();return Game.save.chase},
  heal(n=stat('health')){Game.save.hp=clamp(n,1,stat('health'));UI.health(Game.save.hp,stat('health'))},
  dress(i=(Game.save.look+1)%LOOKS.length){Game.save.look=i;save();Me.build();Me.G.name='Player';return LOOKS[i].n},
  /* 0 upright, 1 crouched; how tall that makes them for a bullet; height of the eyes */get duck(){return duck},get size(){return 1-duck*.34},get eye(){return eye()},get dashing(){return dash>0},get wait(){return dashCd},get climbing(){return !!climb},get grounded(){return stood||lift<=perch+.03},get first(){return own},get back(){return back},get down(){return down},get lift(){return lift},get floor(){return floor+perch},get hop(){return hop}}
})();
