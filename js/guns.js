/* guns.js: the original game's guns on the 1:1 map. The guns themselves, their
   numbers, sounds, recoil and first person hands are arms.js, the wheel is
   loadout.js, bodies are impact.js and gravity.js. What lived in the old city
   is replaced here: what a bullet meets, what a rocket does, and who is there
   to hit (three Tow Crew stand-ins, until enemies are back).

   Later systems: Guns.on('shot'|'hit'|'down', f) reports what happened,
   Guns.bonus('reload', .8, 'handgun') scales a number for one kind of gun, and
   anything with a person's shape can be shot once it is in Guns.marks. */
'use strict';
const Guns=(()=>{
 const P=Game.P,KEEP=CityScale.save+'-guns',marks=[],flying=[],calls={},tell=(k,v)=>{for(const f of calls[k]||[])f(v)};
 const KIND={handgun:['pistol','revolver','eoka','flare'],shotgun:['shotgun','twin'],smg:['smg','mp5','custom','thompson','nailer'],rifle:['rifle','ak47','m4','sar','lr300','barrett'],bow:['bow','longbow'],heavy:['rocket','flamer']};
 const kind=w=>Object.keys(KIND).find(k=>KIND[k].includes(w)),BASE=JSON.parse(JSON.stringify(GUN));
 let ready=false,said=()=>{},third,flash,held='',last=1,left=false,hit=false,right=false,mark,muzzle=V3(),cells=new Map(),airborne=false,flame=null;const streaks=[];
 const equipped=()=>{const w=Game.arms()[Game.wpn];return GUN[w]?w:null};
 /* ---- what is out there ---- */
 // The old city's ground is gone. Bodies, blood and blast marks ask here instead.
 function floorAt(x,z,y=P.y+1){
  const k=Math.round(x*2)+','+Math.round(z*2)+','+Math.round(y/2.5);let h=cells.get(k);
  if(h===undefined){if(cells.size>6000)cells.clear();h=Rebuild.footing(x,z,y,3)?.y??Rebuild.sample(x,z)??Hero.floor;if(h>y+1.5)h=Hero.floor;cells.set(k,h)}
  return h
 }
 const grounded=f=>{const g=groundY;groundY=floorAt;try{return f()}finally{groundY=g}};
 /* The nearest wall on a line: every solid has a box and a height range. */
 function wall(o,d,max){
  let best=max,seen=new Set();const L=Math.hypot(d.x,d.z);
  for(let u=0,n=0;n<600;n++,u+=CC/4/Math.max(L,.02)){
   if(u>best+CC)break;
   for(let a=-1;a<2;a+=2)for(let b=-1;b<2;b+=2){
    const key=ckey(Math.floor((o.x+d.x*u+a*CC/4)/CC),Math.floor((o.z+d.z*u+b*CC/4)/CC));if(seen.has(key))continue;seen.add(key);
    for(const q of COL.get(key)||[]){
     const x=o.x-q.x,z=o.z-q.z;let lo=0,hi=best;
     for(const [p,v,h] of[[x*q.c-z*q.s,d.x*q.c-d.z*q.s,q.w],[x*q.s+z*q.c,d.x*q.s+d.z*q.c,q.d],[o.y-(q.y0+q.y1)/2,d.y,(q.y1-q.y0)/2]]){
      if(Math.abs(v)<1e-7){if(Math.abs(p)>h)hi=-1;continue}
      const s=(-h-p)/v,t=(h-p)/v;lo=Math.max(lo,Math.min(s,t));hi=Math.min(hi,Math.max(s,t))
     }
     if(lo<hi&&lo>.02&&lo<best)best=lo
    }
   }
   if(L<.02)break
  }
  return best
 }
 /* The ground, a deck underfoot or a hill ahead. Not when the street is overhead. */
 function earth(o,d,max){
  if(airborne)return max; // rockets look for every floor themselves, see floorHit
  if(Hero.inside()){const t=d.y<-.001?(Hero.floor-o.y)/d.y:max;return t>0?Math.min(t,max):max}
  const top=Rebuild.sample(P.x,P.z),under=top!==null&&top>Hero.floor+2,deck=top===null||top<Hero.floor-1;
  let far=max;if(under||deck){const t=d.y<-.001?(Hero.floor-o.y)/d.y:max;if(t>0&&t<max&&(under||Rebuild.footing(o.x+d.x*t,o.z+d.z*t,Hero.floor,1)?.y>Hero.floor-.6))far=t}
  if(under)return far;
  for(let was=0,u=0;u<far;was=u){
   u=Math.min(far,u+(u?u<40?1:3:.5));
   const h=y=>{const g=Rebuild.sample(o.x+d.x*y,o.z+d.z*y);return g===null?1:o.y+d.y*y-g};
   if(h(u)>0)continue;let a=was,b=u;for(let i=0;i<6;i++){const m=(a+b)/2;h(m)>0?a=m:b=m}return b
  }
  return far
 }
 /* In a station the walls, tracks and roof are only drawn, so look along the flight for
    them, 15 m at a time. A platform's edge is no wall: past it are the tracks. */
 const looker=new T3.Raycaster();
 function shell(r,d,L){
  if(!(r.clear>L)){looker.camera=W.cam;looker.set(r.p,d);looker.far=L+15;const h=looker.intersectObjects([Stations.root,Metro.root,Rails.root].filter(Boolean)).find(q=>q.object.visible);if(h&&h.distance<=L)return h.distance;r.clear=h?h.distance:L+15}
  r.clear-=L;return null
 }
 /* What a slow, falling thing lands on: streets, the road below an underpass, bridges,
    platforms, decks, wherever the player is. r.p is where it is, r.over which of the
    two ground levels it is still above. Bullets are too many for this. */
 function floorHit(r,d,L){
  if(Hero.inside()&&!Hero.riding()){const t=shell(r,d,L);if(t!==null)return t}
  const n=Math.max(1,Math.ceil(L/.3)),level=(x,z,l)=>l?Rebuild.sample(x,z,1):Rebuild.sample(x,z)??Rebuild.surface(x,z);
  r.over??=[0,1].map(l=>{const g=level(r.p.x,r.p.z,l);return g===null||r.p.y>=g-.05});
  for(let i=1,y=r.p.y;i<=n;i++){
   const u=L*i/n,q=at(r.p,d,u),g=[0,1].map(l=>level(q.x,q.z,l));
   for(const l of[0,1]){
    if(g[l]===null)continue;if(q.y>=g[l]){r.over[l]=true;continue}
    // In under a street: its road below is the ground now.
    if(!l&&g[1]!==null&&q.y>=g[1]&&g[0]-q.y>1.2)r.over[0]=false;
    if(r.over[l])return u
   }
   const decks=[Rebuild.deckAt(q.x,q.z,q.y),Stations.floor(q.x,q.z,q.y)?.y],m=Metro.locate(q.x,q.z);if(m)decks.push(Metro.floor(m.s,m.v,q.y)?.f);
   if(decks.some(h=>h!=null&&q.y<=h&&y>=h-.02))return u;
   y=q.y
  }
  return null
 }
 /* One line through the world: how far, and whoever it met. */
 function trace(o,d,max){
  let t=earth(o,d,max),what=t<max?'ground':null;const riding=Hero.riding();
  if(riding){for(let u=.2;u<t;u+=.2)if(!Hero.free(o.x+d.x*u,o.y,o.z+d.z*u)){t=u;what='wall';break}}
  else{const w=wall(o,d,t);if(w<t){t=w;what='wall'}}
  let who=null;for(const q of marks)if(q.up)who=Hit.one(o,d,who?who.t:t,{kind:'mark',q,x:q.x,y:q.y,z:q.z,s:1},who);
  return who?{t:who.t,what:'mark',q:who.q,part:who.part,m:who.m}:{t,what}
 }
 const at=(o,d,t)=>V3(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t);
 function puff(p,d,what){
  FX8.emit(5,p,{c:'#ffd27a',sp:3,life:.25,s:.035,g:9});
  FX8.emit(4,p.clone().addScaledVector(d,-.08),{k:1,c:what==='ground'?'#a59a82':'#c8bda6',sp:.8,life:.7,s:.14,g:-.2})
 }
 /* ---- shooting: arms.js pulls the trigger, these are its bullets ---- */
 function hurt(q,dmg,part,d,f,w){
  if(!q.up)return;dmg*=part==='head'?4:part==='chest'?1:/Arm/.test(part)?.75:.6;q.hp-=dmg;q.jolt=1;
  Game.popW(V3(q.x,q.y+1.95,q.z),part==='head'?'Head! '+Math.round(dmg):String(Math.round(dmg)),part==='head'?'#ffd23f':'#fff');
  Snd.play('hit');Impact.hit(q.x,q.y,q.z,part,dmg,d);tell('hit',{gun:w,kind:kind(w),part,damage:dmg,target:q});
  if(q.hp>0)return;
  q.up=false;q.wait=6;q.m.visible=false;grounded(()=>q.body=Folk.body(q.w,'mark'+q.i,q.x,q.y,q.z,q.a,d,f,{up:f*.3,cut:Impact.cut(part,dmg,d,q.a)}));
  tell('down',{gun:w,kind:kind(w),part,target:q,distance:Math.hypot(q.x-P.x,q.z-P.z)})
 }
 function flag(k){mark.className=k;mark.style.transition='none';mark.style.opacity=1;mark.style.transform=`scale(${k?1.25:1})`;void mark.offsetWidth;mark.style.transition='opacity .22s .06s,transform .12s';mark.style.opacity=0;mark.style.transform='scale(.85)'}
 let cue=null,fell=false;
 Arms.ray=function(o,d,G,pw,i){
  const w=equipped(),h=trace(o,d,G.r),end=at(o,d,h.t);if(i===0){cue=null;fell=false}
  if(h.q){
   hurt(h.q,G.d*pw,h.part,d,3+G.d*(G.n2?2:1)*.05,w);if(!h.q.up)fell=true;
   if(G!==GUN.flamer)cue=h.part==='head'?'headshot':cue||'hitmarker';else flag('')
  }else if(h.what&&i<5&&G!==GUN.flamer&&!Hero.riding())puff(end,d,h.what);
  if(i===(G.n2||1)-1&&cue){Snd.sample(cue,.7);flag(fell?'down':cue==='headshot'?'head':'')}
  if(G===GUN.flamer){if(i===0)flame={end,t:G.rate+.07};if(h.what&&!Hero.riding()&&Math.random()<.4)Flames.light(end);return}
  streak(null,end,w,h.what==='ground'||h.what==='wall')
 };
 /* A bullet on its way, seen from the muzzle. What it hits was decided from the eyes.
    Drawn in show(), once the gun is where this frame puts it. */
 function streak(from,end,w,stick){streaks.push({from,end,w,stick})}
 function fly1(s,dt){
  s.u+=dt*320;const L=s.L,a=Math.min(s.u,L),b=Math.max(0,s.u-9);if(b>=L){s.m.removeFromParent();return false}
  s.m.position.copy(s.from).addScaledVector(s.d,b);s.m.scale.set(s.k,s.k,Math.max(.05,a-b));return true
 }
 const inAir=[];
 function bullets(dt){
  for(let i=inAir.length;i--;)if(!fly1(inAir[i],dt))inAir.splice(i,1);
  for(const {from,end,w,stick} of streaks.splice(0)){
   const a=from||barrel(),v=end.clone().sub(a),L=v.length();if(Bows.has(w)){Bows.loose(w,a,end,stick);continue}if(L<.5)continue;
   const m=new T3.Mesh(tracerGeo,MAT.vc),s={m,from:a,d:v.divideScalar(L),L,u:3,k:L>25?1.8:1.2};m.frustumCulled=false;W.scene.add(m);m.position.copy(a);m.lookAt(a.clone().sub(s.d));inAir.push(s);fly1(s,0)
  }
 }
 /* The end of the barrel in the world, in either view. */
 function barrel(){
  const w=equipped(),cam=W.cam;if(!Hero.first||!w)return muzzle.clone();
  // Behind a scope the gun is out of the picture, below the middle.
  if(Arms.sc){cam.updateMatrixWorld();return cam.localToWorld(V3(0,-.12,-.7))}
  const h=Game.hands[w];h.updateWorldMatrix(true,false);return h.localToWorld(V3(0,w==='rocket'?.06:.045,MUZZLE[w]))
 }
 /* Rockets and flares start at the muzzle too, toward what the eyes aim at. */
 function launch(o,d,range){
  const p=barrel(),v=p.clone().sub(o),L=v.length();if(L>2.5||L>.01&&trace(o,v.divideScalar(L),L).what)return{p:o.clone(),d};
  const v2=at(o,d,Math.max(1.5,trace(o,d,range).t)).sub(p);return v2.dot(d)>.3?{p,d:v2.normalize()}:{p:o.clone(),d}
 }
 Arms.flare=function(o,d,pw){
  const g=new GB();g.sph(0,0,0,.09,'#ff5a3a',{glow:6});g.sph(0,0,.12,.06,'#ffd23f',{glow:6});const m=g.mesh(MAT.vc,false);W.scene.add(m);({p:o,d}=launch(o,d,60));
  flying.push({m,p:o.clone(),v:d.clone().multiplyScalar(30).add(V3(0,1,0)),t:0,g:5.5/13,R:GUN.flare.boom,dmg:GUN.flare.d*pw,w:'flare'})
 };
 Boom.launch=function(o,d,pw){
  ({p:o,d}=launch(o,d,200));const sound=Snd.rocketSound(),g=new GB();g.add('cyl24',0,0,.1,.03,.5,.03,'#6a6f5a',{rx:Math.PI/2});g.cone(0,0,-.14,.062,.26,'#4c5638',{rx:-Math.PI/2});for(const a of[0,1.57])g.box(0,0,.32,a?.02:.22,a?.22:.02,.1,'#33383a');g.sph(0,0,.4,.07,'#ffb347',{glow:8});
  const m=g.mesh();W.scene.add(m);if(!sound.flight)Snd.nz(1.2,700,{v:.5,to:2600});FX8.emit(16,o.clone().addScaledVector(d,-1.2),{k:1,c:'#cfcac2',sp:2.5,life:1.4,s:.5,g:0});
  flying.push({m,sound,p:o.clone(),v:d.clone().multiplyScalar(26),t:0,g:.12,motor:1,R:GUN.rocket.boom,dmg:GUN.rocket.d*pw,w:'rocket'})
 };
 function fly(r,dt){
  r.t+=dt;if(r.motor)r.v.setLength(Math.min(78,r.v.length()+70*dt));r.v.y-=Phys.g*r.g*dt;
  const L=r.v.length()*dt,d=r.v.clone().normalize(),h=(airborne=true,trace(r.p,d,L));airborne=false;const g=floorHit(r,d,h.t);if(g!==null){h.t=g;h.what='ground'}const end=h.what||r.t>6;r.p.addScaledVector(d,Math.max(0,h.t-(h.what?.15:0)));
  r.m.position.copy(r.p);r.m.lookAt(r.p.clone().sub(d));const tail=r.p.clone().addScaledVector(d,-.5);
  if(r.motor)FX8.emit(2,tail,{k:1,c:'#d8d2c8',sp:.5,life:1.6,s:.34,g:-.3});FX8.emit(2,tail,{c:'#ffb04a',sp:1.5,life:.2,s:.12,g:0});
  if(end){disposeTree(r.m);r.dead=1;blast(r)}
 }
 function blast({p,R,dmg,w,sound}){
  const far=Math.hypot(P.x-p.x,P.y+.9-p.y,P.z-p.z),k=(x,y,z)=>clamp(1.15-Math.hypot(x-p.x,(y-p.y)*.7,z-p.z)/R),dir=(x,z)=>{const l=Math.hypot(x-p.x,z-p.z)||1;return V3((x-p.x)/l,.7,(z-p.z)/l)};
  const sampled=Snd.endRocket(sound,true,far);if(!sampled){Snd.play(w==='rocket'?'boom':'pop');if(w==='rocket')Snd.nz(.9,260,{v:.6*(1-Math.min(1,far/160)),to:40,type:'lowpass'})}
  if(w==='rocket'){grounded(()=>{Boom.show(p.x,p.y,p.z,R);const g=floorAt(p.x,p.z,p.y+1);if(p.y-g<R*.5&&!Hero.riding())Boom.mark(p.x,g,p.z,R*1.1)});Game.shake(clamp(1.1-far/45,.05,.9))}
  else{FX8.emit(46,p,{c:'#ffcf2a',sp:7,life:.7,s:.12,g:9});Game.shake(.12)}
  let any=0,down=0;for(const q of marks){const f=q.up?k(q.x,q.y+1,q.z):0;if(f>0){any=1;hurt(q,dmg*f,'chest',dir(q.x,q.z),8*f,w);if(!q.up)down=1}}
  if(any)flag(down?'down':'');
  Phys.blast(p.x,p.y,p.z,R,w==='rocket'?9:5);
  const f=k(P.x,P.y+.9,P.z);if(f>0){const d=dir(P.x,P.z);P.kx+=d.x*14*f;P.kz+=d.z*14*f;Hero.hurt(dmg*f*.42)}
 }
 /* ---- practice targets ---- */
 function target(i,x,y,z){
  const w={...whois({seed:911+i*37,plain:1,body:i%2?'f':'m'}),shirt:'#d9701a',pants:'#2b2e35',shoe:'#3a2a1c',acc:'#f2c21e',x:[],long:true,shorts:false,top:'beanie',h:1};
  const m=kitPerson({...w,seed:911+i*37}),a=Math.atan2(P.x-x,P.z-z);m.position.set(x,y,z);m.rotation.y=a;m.name='Practice target';W.scene.add(m);
  return {i,w,m,x,y,z,a,hp:60,up:true,jolt:0}
 }
 function clear(){for(const q of marks.splice(0)){disposeTree(q.m);if(q.body&&Phys.a.includes(q.body))Phys.gone(q.body)}}
 function targets(){
  if(marks.length){clear();said();return 0}
  if(Hero.riding()){UI.toast('Not on the train','Get off first, then set up targets.',2.4);return 0}
  let n=0;
  for(const [far,turn] of[[8,.18],[13,-.16],[20,.05]])for(let k=0;k<30&&marks.length<=n;k++){
   const a=P.yaw+turn+(k%2?1:-1)*Math.ceil(k/2)*.12,r=far*(k<14?1:.6),x=P.x-Math.sin(a)*r,z=P.z-Math.cos(a)*r,f=Rebuild.footing(x,z,P.y+1,3);
   if(!f||Math.abs(f.y-P.y)>3)continue;const q={x,z,y:f.y+.5};collide(q,.45);if(Math.hypot(q.x-x,q.z-z)>.01)continue;
   if(marks.some(m=>Math.hypot(m.x-x,m.z-z)<1.6))continue;
   const o=V3(P.x,P.y+1.5,P.z),d=V3(x,f.y+1.2,z).sub(o),L=d.length();if(wall(o,d.normalize(),L)<L)continue;
   marks.push(target(marks.length,x,f.y,z));n=marks.length;break
  }
  UI.toast(marks.length?'Practice targets':'No room for targets here',marks.length?'Tow Crew stand-ins. They get back up. J clears them.':'Try a wider street.',2.6);
  if(marks.length&&!equipped())equip(GUNS[last-1]||'pistol');said();return marks.length
 }
 function stand(dt){
  for(const q of marks){
   if(!q.up){if((q.wait-=dt)<=0){if(q.body&&Phys.a.includes(q.body))Phys.gone(q.body);q.body=null;q.up=true;q.hp=60;q.jolt=0;q.m.visible=true;FX8.emit(10,V3(q.x,q.y+.9,q.z),{k:1,c:'#d8d2c8',sp:1,life:.8,s:.5,g:-.3})}continue}
   q.jolt=Math.max(0,q.jolt-dt*5);q.m.rotation.x=-.16*q.jolt;q.m.position.y=q.y+Math.sin(U.time.value*1.8+q.i)*.004;
   if(Math.hypot(q.x-P.x,q.z-P.z)>150){clear();said();break}
  }
 }
 /* ---- the gun in your hands ---- */
 function equip(w){
  const i=Game.arms().indexOf(w);if(i<0)return false;if(Game.wpn>0)last=Game.wpn;Game.wpn=i;if(i)last=i;Game.wd=i?2:0;UI.weapons();save();said();return true
 }
 function give(w){const had=Game.save.items[w];Game.save.items[w]=1;Game.save.mag[w]=had?Game.save.mag[w]:GUN[w].mag;Game.save.ammo[w]=GUN[w].cap}
 const save=()=>{try{localStorage.setItem(KEEP,JSON.stringify({gun:equipped()}))}catch(e){}};
 const holster=()=>equip(equipped()?'hands':Game.arms()[last]);
 // Third person. aim: 0 held low, 1 up at the target. Both hands on long guns.
 function brace(q){const w=equipped();if(GUN[w].two){q.cross=.3;q.sh[0]=-1.2-P.pitch;q.el[0]=-.34}else{q.cross=.36;q.sh[0]=-1.33-P.pitch;q.el[0]=-.12}
  const r=Arms.rl>0&&Arms.rw===w?Math.sin(clamp(Arms.rl/GUN[w].rl)*Math.PI):0;if(r){q.sh[1]+=r*.75;q.el[1]-=r*.7;q.sh[0]+=r*(.75+Math.sin(Arms.rl*9)*.12);q.el[0]-=r*.9}q.sh[1]-=Arms.kk*GUN[w].kick*3}
 function carry(q){const w=equipped();if(!w||P.y-Hero.floor>.12)return false;q.sh[1]=q.sh[1]*.16-.08;q.el[1]=-1.22;if(GUN[w].two){q.cross=.2;q.sh[0]=-.5;q.el[0]=-1.02}const k=GunSounds.pull();q.sh[1]-=k*.45;q.sh[0]-=k*.25;q.el[0]-=k*.35;return true}
 function inHand(w){
  if(!third){third=new T3.Group();third.matrixAutoUpdate=false;flash=new T3.Mesh(flashGeo,MAT.vc);flash.scale.setScalar(1.6);third.add(flash);third.guns={}}
  if(third.parent!==Me.m)Me.m.add(third);
  for(const k in third.guns)third.guns[k].visible=k===w;
  if(!third.guns[w]){let m;if(Bows.has(w))m=Bows.make(w);else{const g=new GB();GUNM[w](g);m=g.mesh(MAT.vc);m.frustumCulled=false}third.add(third.guns[w]=m)}
  if(Bows.has(w))Bows.set(third.guns[w],Bows.state(w));
  // The same bends as Me.pose, on the right arm: the barrel lies along the forearm.
  const q=Me.q,turn=(y,a)=>new T3.Matrix4().makeTranslation(0,y,0).multiply(new T3.Matrix4().makeRotationX(a)).multiply(new T3.Matrix4().makeTranslation(0,-y,0));
  const out=q.out?q.out[1]:0,M=new T3.Matrix4().makeTranslation(-.2,JOINT.sh,0).multiply(new T3.Matrix4().makeRotationZ(-out)).multiply(new T3.Matrix4().makeTranslation(.2,-JOINT.sh,0));
  third.matrix.copy(M.multiply(turn(JOINT.sh,q.sh[1])).multiply(turn(JOINT.el,q.el[1])).multiply(new T3.Matrix4().makeBasis(V3(-1,0,0),V3(0,0,1),V3(0,1,0)).setPosition(-.235,.8,.03)));
  flash.position.set(0,.045,MUZZLE[w]);flash.visible=Arms.fl>0;third.updateWorldMatrix(true,false);muzzle.copy(flash.position).applyMatrix4(third.matrixWorld)
 }
 const busy=()=>Inp.free||UI.open||Hero.down||document.querySelector('dialog[open]');
 function update(dt,foot){
  if(!ready)return;
  grounded(()=>{Phys.tick(dt);Impact.tick(dt)});
  for(const r of flying)fly(r,dt);for(let i=flying.length;i--;)if(flying[i].dead)flying.splice(i,1);
  const r=Boom.r;Boom.r=[];boom(dt);Boom.r=r;stand(dt);
  const w=equipped(),on=!!w&&foot&&!busy();
  if(!on)left=hit=false;Inp.rdown=on&&right;Game.cd-=dt;Game.wd=Math.max(0,(Game.wd||0)-dt);
  Arms.update(dt,P);
  if(!w){Game.ads=0;hit=false;return}
  // Reserves never run dry until shops and pickups are back. Magazines do.
  Game.save.ammo[w]=Math.max(Game.save.ammo[w]||0,GUN[w].cap);
  // Aim at what the crosshair covers, from the player's eyes in either view.
  const cam=W.cam,dir0=V3(0,0,-1).applyEuler(cam.rotation),o=V3(P.x,P.y+CityScale.eye,P.z);
  const from=Hero.first?cam.position.clone():at(cam.position,dir0,Hero.back+.4);let d=null;
  const dir=()=>{if(!d)d=at(from,dir0,Math.max(2.5,trace(from,dir0,GUN[w].r).t)).sub(o).normalize();return d.clone()};
  const shots=Game.save.mag[w];Arms.use(Game,w,on,hit,left&&on,1,dir,()=>o.clone(),dt);hit=false;
  if(Game.save.mag[w]<shots)tell('shot',{gun:w,kind:kind(w)});
 }
 /* The explosion pictures from sandbox.js, without its cars and police. */
 function boom(dt){
  for(const e of[...Boom.a]){e.t+=dt;const u=clamp(e.t/.55),s=e.R*.62*(1-Math.pow(1-u,3));e.f.scale.setScalar(Math.max(.01,s));e.f.material.opacity=1-u*u;e.f.material.color.setRGB(2.6*(1-u*.75),1.05*(1-u*.85),.22*(1-u));e.f.rotation.y+=dt*2;e.c.scale.setScalar(Math.max(.01,s*.7*(1-u)));e.c.material.opacity=1-u;const q=clamp(e.t/.4);e.ring.scale.setScalar(.1+e.R*1.25*q);e.ring.material.opacity=(1-q)*.7;if(e.t>.6){for(const m of[e.f,e.c,e.ring])disposeTree(m);Boom.a.splice(Boom.a.indexOf(e),1)}}
 }
 const sights={};
 function sight(w){
  if(w in sights)return sights[w];let top=w==='m4'?.125:0;
  if(!top&&!['rifle','barrett','rocket','flamer','bow','longbow'].includes(w)){const g=new GB();GUNM[w](g);for(let i=1;i<g.p.length;i+=3)top=Math.max(top,g.p[i])}
  return sights[w]=top
 }
 /* After the camera has moved: the hands in first person, the gun on the body in third. */
 function show(dt){
  if(!ready)return;const w=equipped(),seen=Me.G?.visible&&!Hero.first;
  $('guns').classList.toggle('out',!!w&&!Rebuild.flight&&Rebuild.mode()==='on foot');
  Game.hand.visible=!!w&&Hero.first;for(const k in Game.hands)Game.hands[k].visible=k===w;
  if(w&&Hero.first){
   Arms.hold(Game.hand,w,dt);
   // Raise or lower the gun until the crosshair rests on its sights.
   const H=Game.hand,a=Arms.ax,y=sight(w);if(y&&!Arms.sc)H.position.y+=a*a*(-y*H.scale.y-.003-H.position.y)*(Arms.rl>0?0:1)
  }
  else if(Arms.sc){Arms.sc=false;$('scope').style.display='none';$('cross').style.visibility=''}
  if(w&&seen)inHand(w);else if(third)third.visible=false;if(third&&w&&seen)third.visible=true
  const pull=GunSounds.pull();
  if(pull&&w&&Hero.first){const H=Game.hand;H.position.z+=pull*.055;H.position.y+=pull*.03*(1-Arms.ax);H.rotation.x+=pull*.16;H.rotation.z+=pull*.38}
  if(Bows.has(w)&&Hero.first){
   // Up where the stringing can be seen, instead of the dip that hides a magazine change.
   const H=Game.hand,k=Arms.rl>0&&Arms.rw===w?Math.sin(clamp(Arms.rl/GUN[w].rl)*Math.PI):0;H.position.y+=k*.1;H.rotation.x+=k*.55;H.rotation.z-=k*.3;Bows.set(Game.hands[w].rig,Bows.state(w))
  }
  bullets(dt);Bows.tick(dt);
  if(flame&&(flame.t-=dt)>0&&w==='flamer'){const a=barrel(),v=flame.end.clone().sub(a),L=v.length();Flames.stream(a,v.divideScalar(L||1),L,dt)}else flame=null;
  Flames.tick(dt)
 }
 async function init(){
  Game.save={...SAVE0(),...Game.save};for(const w of GUNS)give(w);
  Game.arms=()=>['hands',...Arms.mine()];Loadout.names.hands='Empty hands';Loadout.paths.hands='M13 27V13Q13 10 15 10T17 13V5Q17 3 19 3T21 5V12V4Q21 2 23 2T25 4V13V7Q25 5 27 5T29 7V19Q29 27 21 27Z';
  await unpackKit(MESHDYard);const old=W.cam.children.length;Game.buildHand();for(const o of W.cam.children.slice(old))o.visible=false;Game.hand.visible=false;Bows.hands();
  const box=document.createElement('div');box.id='guns';mark=document.createElement('div');mark.id='hitmark';mark.innerHTML='<i></i><i></i><i></i><i></i>';box.append($('scope'),$('cross'),mark,$('loadout'));document.body.append(box);
  let was;try{was=JSON.parse(localStorage.getItem(KEEP))?.gun}catch(e){}
  Game.wpn=Math.max(0,Game.arms().indexOf(was));if(Game.wpn)last=Game.wpn
 }
 function start(cv,m,controls){
  said=controls;Game.playing=()=>true;Inp.lock=()=>{if(m.want)m.grab()};Game.unlock=()=>document.exitPointerLock?.();ready=true;UI.weapons();
  const onFoot=()=>Rebuild.mode()==='on foot';
  cv.addEventListener('mousedown',e=>{if(!m.locked())return;if(e.button===2)right=true;if(e.button===0&&onFoot()){left=hit=true}});
  addEventListener('mouseup',e=>{if(e.button===2)right=false;if(e.button===0)left=false});addEventListener('blur',()=>{left=right=hit=false});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  let spun=0;cv.addEventListener('wheel',e=>{if(!m.locked()||!onFoot()||!equipped())return;e.preventDefault();const t=performance.now();if(t-spun<110||!e.deltaY)return;spun=t;const a=Game.arms(),n=a.length-1;equip(a[1+(Game.wpn-1+Math.sign(e.deltaY)+n)%n]);Snd.play('ui')},{passive:false});
  // R belongs to the gun while one is out. B reports an issue either way.
  addEventListener('keydown',e=>{if(e.code!=='KeyR'||e.metaKey||e.ctrlKey||!equipped()||!onFoot()||document.querySelector('dialog[open],#wheel'))return;e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)Arms.reload(equipped())},true);
  addEventListener('keydown',e=>{
   if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open]')||!onFoot())return;
   if(e.code==='KeyZ'){dispatchEvent(new Event('blur'));Loadout.open()}
   if(e.code==='KeyH')holster();if(e.code==='KeyJ')targets()
  });
  // Picking on the wheel changes the gun without going through equip.
  const f=UI.weapons;UI.weapons=function(){f.apply(this,arguments);const w=equipped();if(w!==held){held=w;if(Game.wpn)last=Game.wpn;save();said()}};
  const b=document.createElement('button');b.textContent='Targets · J';b.onclick=()=>{b.blur();targets()};document.querySelector('#navigator section')?.append(b);controls()
 }
 const hint=()=>!ready?'':equipped()?' · Click shoot · Right click aim · R reload · Z or scroll changes gun · H puts it away · B report':' · Z guns';
 /* what: 'damage', 'reload', 'spread', 'recoil', 'magazine'; k multiplies the original number. */
 const FIELD={damage:'d',reload:'rl',spread:'sp',recoil:'kick',magazine:'mag',rate:'rate'},bonuses={};
 function bonus(what,k,only='all'){
  (bonuses[what]??={})[only]=k;for(const w of GUNS){const f=FIELD[what];let v=BASE[w][f]*(bonuses[what].all||1)*(bonuses[what][kind(w)]||1);GUN[w][f]=what==='magazine'?Math.round(v):v}
 }
 return {init,start,update,show,hint,brace,carry,equip,give,holster,targets,clear,trace,bonus,kind,marks,barrel,flying,on(k,f){(calls[k]??=[]).push(f)},get gun(){return equipped()},press(k,v=true){if(k==='aim')right=v;else{left=v;hit=v}}}
})();
