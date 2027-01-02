/* heavy-rebuild.js: what comes at four and five dots, from the original game's
   heavy.js, on the 1:1 map.

   Four dots: a police helicopter, two at five dots. It flies a circle high over
   the place the police are looking at, above every roof on that circle, and
   follows the player with a searchlight. Whoever is in the light with nothing
   overhead is seen. The light is slower than a fast car, buildings get in the
   way as it goes round, and bridges, the El and stations hide you. After
   75 seconds it has to refuel, and the next one takes a while. At five
   dots a marksman in the door shows a red line for a second and a half before
   he fires. Five dots also bring a tank, which shells whatever is in the way
   and drives over cars. Both go when the heat does.

   Buildings have their real height here, read from the survey's outlines.

   Rockets also work on patrol cars, on cars left standing and on the one you
   drive: they burn, then they go up and take their neighbours along.

   To Guns all of these are targets with parts (hb) instead of a person's shape.
   What it does to them is struck(), called from hurt() in guns.js.
   Dev mode: Heavy.call('heli'), Heavy.call('tank'), Heavy.clear(). */
'use strict';
const Heavy=(()=>{
 const P=Game.P,MOST=2,HP=320,HIGH=105,RING=130,SEE=230,SPEED=32,BEAM=15,TRACK=12,STAY=75,REST=45,THP=1400,TSPEED=6.5,LOAD=4.5,NEAR=14,SHELL=42,HW=1.75,HL=3.4;
 const helis=[],shells=[],last={x:0,z:0},at0={x:0,z:0};let ready=false,tank=null,age=0,next=0,tankIn=0,safe=0,thud=0,rumble=0;
 const away=(x,z)=>Math.hypot(x-P.x,z-P.z),driving=()=>typeof Driver!=='undefined'&&Driver.on||null;
 const ok=()=>Police.n>0&&!Hero.inside(),shout=s=>{UI.toast('Police',s,2);Snd.say(s,{rate:1.12,pitch:.86,cut:false})};
 const eye=()=>({x:P.x,y:P.y+(driving()?.9:1.2),z:P.z});
 const smoke=(x,y,z,n=1)=>FX8.emit(n,V3(x,y,z),{k:1,c:'#3c3834',sp:.8,life:2.2,s:.8,g:-1.2});
 /* ---- how high things are ---- */
 /* Outlines of the buildings in 8 m squares, read tile by tile when a helicopter first comes near.
    Forgotten once everything is over, because tiles come and go. */
 const cells=new Map(),lids=new Map(),sure=new Set();let read=new WeakSet();
 const forget=()=>{cells.clear();lids.clear();sure.clear();read=new WeakSet()};
 function survey(x,z){
  const i=Math.floor(x/128),j=Math.floor(z/128),k=tkey(i,j);if(sure.has(k))return;let all=true;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const t=Survey.data.tiles[tkey(i+a,j+b)];if(!t){all=false;continue}if(read.has(t))continue;read.add(t);
   for(const [h,rings] of t.b||[]){
    const r=rings[0];let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9,y=-1e9;
    r.forEach((p,n)=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);if(!(n%Math.ceil(r.length/4)))y=Math.max(y,Rebuild.surface(p[0],p[1]))});
    const o={r,top:y+h};for(let u=Math.floor(x0/8);u<=Math.floor(x1/8);u++)for(let v=Math.floor(z0/8);v<=Math.floor(z1/8);v++){const c=u*65536+v;cells.get(c)?.push(o)||cells.set(c,[o])}
   }
  }
  if(all)sure.add(k)
 }
 /* Inside this outline, or no more than m away from it? */
 function within(r,x,z,m){
  let hit=false;for(let n=0,k=r.length-1;n<r.length;k=n++){
   const [u,v]=r[n],[c,d]=r[k];if((v>z)!==(d>z)&&x<u+(c-u)*(z-v)/(d-v))hit=!hit;
   if(m>0){const a=c-u,b=d-v,t=clamp(((x-u)*a+(z-v)*b)/(a*a+b*b||1));if(Math.hypot(u+a*t-x,v+b*t-z)<m)return true}
  }
  return hit
 }
 /* A bridge, an El track or a highway over this spot: its height, or a very low number. */
 function lid(x,z){
  const i=Math.floor(x/3),j=Math.floor(z/3),k=i*65536+j;let h=lids.get(k);
  if(h===undefined){
   const u=i*3+1.5,v=j*3+1.5,g=Rebuild.surface(u,v),q=Metro.locate(u,v),f=Rebuild.footing(u,v,g+30,0);h=Math.max(f?.y??g,q&&Math.abs(q.v)<Metro.half(q.s)+.3?Metro.rail(q.s):g);
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const [p,e,w] of Survey.data.tiles[tkey(Math.floor(u/128)+a,Math.floor(v/128)+b)]?.transit?.way||[]){
    const X=e[0]-p[0],Z=e[2]-p[2],t=clamp(((u-p[0])*X+(v-p[2])*Z)/(X*X+Z*Z||1));if(Math.hypot(p[0]+X*t-u,p[2]+Z*t-v)<w/2)h=Math.max(h,p[1]+(e[1]-p[1])*t)
   }
   if(h<g+2.5)h=-1e9;lids.set(k,h)
  }
  return h
 }
 /* How high something solid reaches here, r around it: roofs, bridges, the ground. */
 function roof(x,z,r=0){
  survey(x,z);let h=Math.max(Rebuild.surface(x,z),lid(x,z));
  for(let u=Math.floor((x-r)/8);u<=Math.floor((x+r)/8);u++)for(let v=Math.floor((z-r)/8);v<=Math.floor((z+r)/8);v++)for(const o of cells.get(u*65536+v)||[])if(o.top>h&&within(o.r,x,z,r))h=o.top;
  // Models that stand higher than their outline says: spires, domes, masts.
  for(let u=Math.floor((x-r)/CC);u<=Math.floor((x+r)/CC);u++)for(let v=Math.floor((z-r)/CC);v<=Math.floor((z+r)/CC);v++)for(const o of COL.get(ckey(u,v))||[])
   if(o.y1>h&&o.y1<1e8&&!o.heavy&&Math.abs((x-o.x)*o.c-(z-o.z)*o.s)<o.w+r&&Math.abs((x-o.x)*o.s+(z-o.z)*o.c)<o.d+r)h=o.y1;
  return h
 }
 /* No wall on this line. Cars and poles hide nobody. */
 function past(o,d,L){
  for(let n=0;n<6;n++){
   const t=Guns.wall(o,d,L);if(t>=L)return true;L-=t+.05;o.addScaledVector(d,t+.05);
   for(const q of COL.get(ckey(Math.floor(o.x/CC),Math.floor(o.z/CC)))||[])if(o.y>q.y0-.1&&o.y<q.y1+.1&&!q.heavy&&q.tag!=='car'&&q.tag!=='parked'&&Math.max(q.w,q.d)>=.6&&Math.abs((o.x-q.x)*q.c-(o.z-q.z)*q.s)<q.w+.05&&Math.abs((o.x-q.x)*q.s+(o.z-q.z)*q.c)<q.d+.05)return false
  }
  return false
 }
 /* A clear line from a to b: no wall, and nothing overhead that it would have to come through. */
 function clear(a,b){
  const d=V3(b.x-a.x,b.y-a.y,b.z-a.z),L=d.length();if(L<1)return true;d.divideScalar(L);if(!past(V3(a.x,a.y,a.z),d,L-.9))return false;
  let g0=null,l0=null;for(let n=Math.ceil(L/2),i=0;i<=n;i++){
   const u=L*i/n,x=a.x+d.x*u,y=a.y+d.y*u,z=a.z+d.z*u,s=Rebuild.sample(x,z),g=s===null?null:y>s-.05,h=lid(x,z),l=h<-1e8?null:y>h-.2;
   if(g0===true&&g===false||l0===true&&l===false)return false;g0=g;l0=l
  }
  return true
 }
 /* ---- being shot at ---- */
 const one=Hit.one;Hit.one=function(o,d,max,T,best){
  const q=T.kind==='mark'&&T.q;if(!q||!q.heavy)return one.apply(this,arguments);
  const b=one.call(this,o,d,max,{kind:'mark',q,x:q.x,y:q.y,z:q.z,a:q.a,p:q.hb},best);if(b!==best)q.at=V3(o.x+d.x*b.t,o.y+d.y*b.t,o.z+d.z*b.t);return b
 };
 /* What Guns sees of a vehicle. A stand-in, so perks that push or burn people leave the real one alone. */
 function target(q,hb,struck,full){
  const t=q.tgt??={heavy:1,boss:1,level:Skills.me(),jolt:0,max:full,m:{visible:true,position:V3(),rotation:new T3.Euler(),scale:V3(1,1,1)},struck(e){if(t.at&&!e.blast){FX8.emit(5,t.at,{c:'#ffd27a',sp:3,life:.3,s:.04,g:9});Snd.play('hit')}struck(q,e);t.hp=q.hp;t.up=q.hp>0}};
  t.x=q.x;t.y=q.y;t.z=q.z;t.a=q.a;t.hb=hb;t.hp=q.hp;t.up=q.hp>0&&!(q.fuse>0);return t
 }
 // A little larger than the solid that stands round a parked one, or bullets would only ever meet that.
 const CAR=[['body',0,.56,0,1.03,.55,2.4,1],['cabin',0,1.42,-.35,.9,.34,1.5,.6],...[-1,1].flatMap(s=>[-1,1].map(e=>['wheel',s*.95,.36,e*1.45,.14,.36,.38,.5]))];
 const HULL=[['hull',0,1,0,1.85,.8,3.5,1],['turret',0,1.9,0,1.15,.55,1.7,1]];
 function targets(){
  const L=[];for(const h of helis)if(h.st!=='down')L.push(target(h,h.hb,heliHit,HP));
  if(tank)L.push(target(tank,HULL,(e,q)=>{e.hp-=q.blast?q.dmg:q.dmg*(GUN[q.gun]?.av||1)*.04},THP));
  for(const c of Police.cars)if(!(c.fuse>0)){c.hp??=100;L.push(target(c,CAR,carHit,100))}
  return L
 }
 /* Patrol cars: the cabin hits the driver, wheels slow it down, the body burns in the end. */
 function carHit(c,e){
  if(e.blast){singe(c,e.dmg);Police.crime(Math.max(0,2-Police.n),'You shot at the police',true);return}
  const dmg=e.dmg*(GUN[e.gun]?.av||1);
  if(e.part==='cabin'&&!c.men&&!c.dead){c.drv=(c.drv??60)-dmg;if(c.drv<=0){stopped(c);fallen()}}
  if(e.part==='wheel')c.flat=Math.min(3,(c.flat||0)+1);
  c.hp-=dmg*(e.part==='body'?.55:.25);if(c.hp<=0&&!c.fuse)c.fuse=.9;Police.crime(Math.max(0,2-Police.n),'You shot at the police',true)
 }
 /* Nobody left to drive it. police.js clears away a car whose crew is lost. */
 function stopped(c){
  c.dead=1;c.men=1;c.lost=2;c.v=0;const put=(w,d,off,h)=>{const o=addCol(c.x+Math.sin(c.a)*off,c.z+Math.cos(c.a)*off,w,d,c.a,'car');o.y0=c.y-.3;o.y1=c.y+h;o.patrol=c;return o};
  if(!c.cols)c.cols=[put(1,2.35,0,1.05),put(.85,1.45,-.35,1.72)]
 }
 const fallen=()=>Police.crime(Police.n<3?3-Police.n:Police.n<5?1:0,'Officer down',true);
 function singe(c,dmg){c.hp=(c.hp??100)-dmg;if(c.hp<=0&&!(c.fuse>0))c.fuse=rnd(.12,.5)}
 function unlist(c){for(const o of c.cols||[])rmCol(o);c.cols=null;const i=Police.cars.indexOf(c);if(i>=0)Police.cars.splice(i,1);c.m.removeFromParent()}
 /* ---- explosions that are not the player's own shot ---- */
 const wreck=(M,x,y,z,a,v)=>Guns.grounded(()=>Impact.wreck(KIT.m[(M.ride?'ride_':'car_')+M.k]&&Coachwork.shapes.get(M.k)?M:MOTORS.commuter,x,y,z,a,v));
 const bits=(x,y,z,n,c,a,b)=>{for(let i=0;i<n;i++){const s=rnd(a,b),g=new GB();g.box(0,0,0,s,s*rnd(.2,.6),s*rnd(.5,1),pick(c));Guns.grounded(()=>Phys.piece(g.mesh(MAT.vc),x,y,z,{vx:rnd(-7,7),vy:rnd(4,10),vz:rnd(-7,7),wx:rnd(-8,8),wy:rnd(-8,8),r:s/2,h:.05,w:1,life:14}))}};
 /* No heat and no XP for whom it hits, which is why it is not Guns.blast. own: who doesn't feel it. */
 function boom(x,y,z,R,dmg,own){
  const far=Math.hypot(P.x-x,P.y+.9-y,P.z-z),k=(X,Y,Z)=>clamp(1.15-Math.hypot(X-x,(Y-y)*.7,Z-z)/R),dir=(X,Z)=>{const l=Math.hypot(X-x,Z-z)||1;return V3((X-x)/l,.7,(Z-z)/l)};
  Guns.grounded(()=>{Boom.show(x,y,z,R);const g=groundY(x,z,y+1);if(y-g<R*.5)Boom.mark(x,g,z,R*1.1)});
  if(far<160){Snd.play('boom');Snd.nz(.9,260,{v:.6*(1-far/160),to:40,type:'lowpass'});Game.shake(clamp(1.1-far/45,.05,.9))}
  for(const p of [...Crowd.a]){const f=p.up?k(p.x,p.y+1,p.z):0;if(f>0)Crowd.strike(p,dmg*f,dir(p.x,p.z),5+11*f,false)}Crowd.alarm(x,z,45,1);
  for(const o of [...Police.men]){const f=o.up?k(o.x,o.y+1,o.z):0;if(f>0)floor(o,dmg*f,dir(o.x,o.z),5+11*f)}
  for(const t of targets())if(t!==own?.tgt){const f=k(t.x,t.y+.7,t.z);if(f>0)t.struck({dmg:dmg*f,part:'body',blast:true,quiet:1})}
  scorch({x,y,z},R,dmg);Phys.blast(x,y,z,R,15);
  const f=k(P.x,P.y+.9,P.z);if(f<=0||Operator.swift)return;const v=driving(),d=dir(P.x,P.z);
  if(v){singeMine(v,dmg*f*.45);v.rd.vx+=d.x*7*f;v.rd.vz+=d.z*7*f}else{P.kx+=d.x*14*f;P.kz+=d.z*14*f}Hero.hurt(dmg*f*(v?.2:.42))
 }
 /* An officer caught in it. */
 function floor(o,dmg,d,f){
  o.hp-=dmg;Impact.hit(o.x,o.y,o.z,'chest',dmg,d);Guns.knock(o,3.2,d,clamp(f,3,13),clamp(f*.3,1,4));if(o.hp>0)return;
  const i=Police.men.indexOf(o);if(i>=0)Police.men.splice(i,1);disposeTree(o.m);if(o.car)o.car.lost=(o.car.lost||0)+1
 }
 /* Cars that are nobody's: the ones left standing, and those parked at the kerb. */
 function scorch(p,R,dmg){
  const k=(x,y,z)=>clamp(1.15-Math.hypot(x-p.x,(y-p.y)*.7,z-p.z)/R);
  for(const v of Driver.cars)if(v!==driving()){const f=k(v.x,v.h0+.7,v.z);if(f>0)singe(v,dmg*f)}
  for(let n=0;n<3;n++){const q=CarModels.nearest(p.x,p.y-.6,p.z,R*.6);if(!q||dmg*k(q.o.x,q.o.y+.7,q.o.z)<100)break;const o=q.o;CarModels.take(q);const M=MOTORS[Driver.idOf(o.k)];burning.push({x:o.x,y:o.y,z:o.z,a:o.a+Math.PI,M,t:rnd(.05,.4)})}
 }
 const burning=[];
 function singeMine(v,dmg){v.hp=(v.hp??100)-dmg;if(v.hp<=0&&!(v.fuse>0)&&!Hero.god){v.fuse=2.4;UI.toast('It’s going to blow','Get out!',2);Snd.play('alarm')}v.hp=Math.max(0,v.hp)}
 /* Everything with a fuse, once a frame. */
 function fires(dt){
  for(const c of [...Police.cars]){
   if(c.flat&&!c.dead&&!c.bye)c.v=Math.min(c.v,13-c.flat*3);if(c.hp<45&&Math.random()<dt*6)FX8.emit(1,V3(c.x+Math.sin(c.a)*1.6,c.y+1,c.z+Math.cos(c.a)*1.6),{k:1,c:'#4a4642',sp:.4,life:1.6,s:.5,g:-1.2});
   if(c.fuse>0&&(c.fuse-=dt)<=0){const crew=!c.men;unlist(c);wreck(MOTORS.commuter,c.x,c.y,c.z,c.a,c.v);boom(c.x,c.y+.6,c.z,5.6,120);if(crew&&Police.n)fallen()}
  }
  for(const v of [...Driver.cars])if(v.fuse>0){
   FX8.emit(2,V3(v.x,v.h0+1.1,v.z),{c:'#ff9a3a',sp:1,life:.5,s:.3,g:-3});if((v.fuse-=dt)>0)continue;
   const mine=v===driving(),{x,z,h,K}=v,y=v.h0;if(mine)Driver.leave()||Driver.leave(false);Driver.remove(v);wreck(K,x,y,z,h+Math.PI,-v.v||0);boom(x,y+.6,z,5.6,120);if(mine)Hero.hurt(999)
  }
  for(let i=burning.length;i--;){const o=burning[i];if((o.t-=dt)>0)continue;burning.splice(i,1);wreck(o.M||MOTORS.commuter,o.x,o.y,o.z,o.a,0);boom(o.x,o.y+.6,o.z,5.6,120)}
 }
 /* One real bullet at the player. It can miss, or hit a wall or the car around them. */
 function bullet(from,gun,spread,dmg){
  const v=driving(),e=spread+(v?Math.abs(v.v):Math.hypot(P.kx,P.kz))*.0022,d=V3(P.x-from.x,P.y+(v?.85:1.15)-from.y,P.z-from.z).normalize();d.x+=rnd(-e,e);d.y+=rnd(-e,e)*.7;d.z+=rnd(-e,e);d.normalize();
  const wall=Guns.wall(from,d,230),h=me(from,d,wall),end=from.clone().addScaledVector(d,h?h.t:Math.min(wall,225));Guns.streak(from,end,gun,!h&&wall<225);FX8.emit(3,from,{c:'#ffe08a',sp:1.5,life:.08,s:.09,g:0});Arms.noise(gun);Crowd.alarm(P.x,P.z,20,1);
  if(!h||safe>0)return;dmg*=Skills.foe(Skills.me()).damage;safe=.2;
  if(v){singeMine(v,dmg*.5);if(h.part==='cabin')Hero.hurt(dmg*.75);return}
  Hero.hurt(Math.min(75,dmg)*(h.part==='head'?dmg>30?1.7:2.5:/Leg/.test(h.part)?.7:1))
 }
 function me(o,d,max){
  const v=driving();if(!v)return Hit.one(o,d,max,{kind:'me',q:{a:P.yaw+Math.PI},x:P.x,y:P.y,z:P.z,s:Hero.size},null);
  const S=CarCrash.size(v.K);return Hit.one(o,d,max,{kind:'mine',q:v,x:v.x,y:v.h0,z:v.z,a:v.h+Math.PI,p:Hit.carParts(S.w,S.L*.95)},null)
 }
 /* ---- helicopters ---- */
 function crewman(gun){
  const seed=Math.random()*1e5|0,w={...Crowd.badge(whois({seed,plain:1,body:seed%5<2?'f':'m'}),seed%7),shirt:'#20262e',long:true,top:'crop'};
  const m=kitFriend({h:1,w,right:1,look:q=>{q.dome(0,1.735,0,.166,'#141b2b');q.box(0,1.745,.17,.22,.02,.13,'#0c111c');q.box(0,1.24,0,.46,.42,.36,'#12161c');q.box(0,.95,0,.4,.07,.28,'#0e1116')},
   hand:q=>{q.base=new T3.Matrix4().makeBasis(V3(-1,0,0),V3(0,0,1),V3(0,1,0)).setPosition(-.235,.8,.03);GUNM[gun==='pistol'?'sidearm':gun](q);q.base=null}});return {m,w}
 }
 /* Nose towards +z. The rifles are on its right hand (local -x), the marksman on the other side. */
 function heliMesh(){
  const G=new T3.Group(),g=new GB(),n='#14213c',w='#e8ecf2',d='#15181d',gl='#5f7f96';
  g.box(0,.95,.1,1.9,1.5,3.2,n);g.sph(0,.95,1.75,.98,n,{sz:1.1});g.sph(0,1.12,1.95,.86,gl,{sz:1.05});g.box(0,1.76,-.1,1.5,.28,2.6,w);g.box(0,.42,.1,1.94,.14,3.24,w);
  g.rod(V3(0,1.2,-1.4),V3(0,1.55,-5.4),.24,n);g.box(0,2.05,-5.5,.12,1.3,.7,w);g.box(0,1.5,-5.1,1.7,.08,.5,w);g.cyl(0,1.85,0,.13,.55,d);
  for(const s of[-1,1]){g.box(s*.955,1,-.1,.03,1.15,2.7,d);g.rod(V3(s*1.1,-.25,-1.5),V3(s*1.1,-.25,1.8),.06,d);for(const z of[-.8,1])g.rod(V3(s*.8,.3,z),V3(s*1.1,-.25,z),.045,d);g.box(s*1.1,.24,-.1,.5,.07,2.7,d)}
  const L=[['#ff3040',-.5],['#3a7bff',.5]].map(([c,x])=>{const q=new GB();q.box(x,.1,.6,.3,.1,.2,c,{glow:5});return q.mesh(MAT.vc,false)});
  const r=new GB();for(const a of[0,1])r.box(0,0,0,a?.26:9.4,.03,a?9.4:.26,'#1b1e23');const R=r.mesh(MAT.vc,false);R.position.y=2.42;
  const q=new GB();q.box(0,0,0,.04,1.7,.14,'#1b1e23');q.box(0,0,0,.04,.14,1.7,'#1b1e23');const T=q.mesh(MAT.vc,false);T.position.set(.2,2.05,-5.55);
  G.add(g.mesh(),R,T,...L);G.userData={R,T,L};G.name='Police helicopter';return G
 }
 const seat=i=>[i===3?1:-1,i===3?.1:.95-i*.95];
 function parts(h){return [['cabin',0,.95,.5,.95,.8,2.2,1],['tail',0,1.4,-3.6,.25,.4,1.9,.8],...h.crew.filter(c=>c.hp>0).map(c=>['crew'+c.i,c.s*1.1,1.15,seat(c.i)[1],.3,.85,.3,1])]}
 /* In from 260 m, already at its height, where the fog and the roofs hide it. */
 function heli(){
  let a=rnd(0,TAU);for(let i=0;i<8&&inView(last.x+Math.sin(a)*260,last.z+Math.cos(a)*260,10);i++)a=rnd(0,TAU);
  const m=heliMesh(),h={m,x:last.x+Math.sin(a)*260,z:last.z+Math.cos(a)*260,a:a+Math.PI,v:SPEED,hp:HP*Skills.foe(Skills.me()).hp,i:helis.some(o=>o.i===0)?1:0,st:'in',t:0,crew:[],cx:last.x,cz:last.z,lx:last.x+rnd(-20,20),lz:last.z+rnd(-20,20),aw:0};
  h.y=Math.max(roof(h.x,h.z,5)+25,Rebuild.surface(last.x,last.z)+HIGH);
  for(const i of[0,3]){const far=i===3,o=crewman(far?'barrett':'m4'),[s,z]=seat(i);o.m.position.set(s*1.06,.28,z);o.m.rotation.y=s*Math.PI/2;o.m.userData.walk(0,6);m.add(o.m);h.crew.push({...o,s,far,hp:80,cd:rnd(2,4),i})}
  h.hb=parts(h);h.lamp=lamp();W.scene.add(m);helis.push(h);place(h);if(helis.length===1){shout('Air support is on the way.');UI.toast('Helicopter','Stay out of its light. A roof, a bridge or the El over your head hides you.',4.5)}return h
 }
 const place=h=>{h.m.position.set(h.x,h.y,h.z);h.m.rotation.set(h.pitch||0,h.a,h.roll||0,'YXZ')};
 /* The circle: the narrowest rise over the roofs on it, looked up a few places a frame. */
 function plan(h){
  if(!h.job&&(!h.ring||Math.hypot(h.ring.x-h.cx,h.ring.z-h.cz)>30))h.job={x:h.cx,z:h.cz,k:0,top:[0,0,0]};const j=h.job;if(!j)return;
  const R=[RING,RING*.72,RING*1.25],N=16;for(let i=0;i<3;i++,j.k++){const u=j.k%N/N*TAU,r=j.k/N|0;j.top[r]=Math.max(j.top[r],roof(j.x+Math.sin(u)*R[r],j.z+Math.cos(u)*R[r],7))}
  if(j.k<N*3)return;const base=Rebuild.surface(j.x,j.z)+HIGH+h.i*24,y=j.top.map(t=>Math.max(base,t+25)),b=y[0]<=Math.min(y[1],y[2])+12?0:y[1]<=y[2]?1:2;h.ring={x:j.x,z:j.z,R:R[b],y:y[b]};h.job=null
 }
 function fly(h,dt){
  h.t+=dt;h.gone=h.gone||h.t>STAY;
  // The middle of the circle drifts after the place they are looking at.
  const mx=last.x-h.cx,mz=last.z-h.cz,md=Math.hypot(mx,mz),mv=Math.min(md,(md>60?24:7)*dt);if(md>8){h.cx+=mx/md*mv;h.cz+=mz/md*mv}plan(h);
  const R=h.ring?.R||RING,rx=h.x-h.cx,rz=h.z-h.cz,d=Math.hypot(rx,rz)||1,k=clamp((R-d)/45,-1,1),tx=rz/d,tz=-rx/d,f=Math.sqrt(1-k*k),ux=tx*f+rx/d*k,uz=tz*f+rz/d*k,go=Math.atan2(ux,uz);
  h.a+=clamp(angDiff(h.a,go),-1.1*dt,1.1*dt);h.v=damp(h.v,md>60?SPEED+9:SPEED,1,dt);
  // Never into something the circle's plan didn't know about.
  if((h.rt=(h.rt||0)-dt)<0){h.rt=.15;h.need=h.ring?.y||h.y;const s=Math.sin(h.a),c=Math.cos(h.a);for(let u=0;u<90;u+=15)h.need=Math.max(h.need,roof(h.x+s*u,h.z+c*u,5)+18)}
  h.y+=clamp((h.need-h.y)*.8,-9,30)*dt;h.x+=Math.sin(h.a)*h.v*dt;h.z+=Math.cos(h.a)*h.v*dt;h.roll=damp(h.roll||0,-.24*f,1.5,dt);h.pitch=damp(h.pitch||0,.09,1.5,dt)
 }
 /* The searchlight. What it lights is done by W.spot, a real light that is always in the scene, so
    people, cars and walls in it light up too. There is one, for the helicopter whose light is nearest.
    The beam is haze in the air: soft at its edge, bright at the lamp, gone before the ground. */
 const HAZE={vertexShader:'varying vec3 n,e;varying float k;void main(){k=-position.y;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;n=mat3(modelViewMatrix)*vec3(normal.x,0.,normal.z);gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec3 n,e;varying float k;uniform float a;void main(){float l=length(e),f=abs(dot(normalize(n),e/l));gl_FragColor=vec4(vec3(.86,.93,1.),a*f*f*mix(1.,.2,sqrt(k))*smoothstep(1.,.72,k)*smoothstep(4.,30.,l));}'};
 function lamp(){
  const own=m=>{m.userData.own=true;return m},base={transparent:true,depthWrite:false,blending:T3.AdditiveBlending};
  const beam=new T3.Mesh(new T3.CylinderGeometry(.035,1,1,40,1,true).translate(0,-.5,0),own(new T3.ShaderMaterial({...HAZE,...base,uniforms:{a:{value:0}}})));
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.1,'rgba(240,247,255,.75)');q.addColorStop(.24,'rgba(220,234,255,.16)');q.addColorStop(1,'rgba(200,220,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);
  const flare=new T3.Sprite(own(new T3.SpriteMaterial({map:new T3.CanvasTexture(c),fog:false,...base})));
  for(const m of[beam,flare]){m.frustumCulled=false;m.name='Searchlight';W.scene.add(m)}return {beam,flare}
 }
 /* On whatever the light meets first on its way down: a roof, a bridge, the ground. */
 function meets(h){const X=h.lx-h.x,Z=h.lz-h.z,Y=h.ly-h.y,n=Math.ceil(Math.hypot(X,Z)/4);for(let i=3;i<n;i++){const u=i/n;if(roof(h.x+X*u,h.z+Z*u)>h.y+Y*u+.5)return u}return 1}
 function shine(h,dt){
  // On to the player while it sees them, else in loops over the place where they were.
  let x=P.x,z=P.z,v=TRACK;if(!h.los){const u=h.t*.55+h.i*3,r=8+(h.t*2.3)%38;x=last.x+Math.sin(u)*r;z=last.z+Math.cos(u*1.3)*r;v=13}
  const dx=x-h.lx,dz=z-h.lz,d=Math.hypot(dx,dz);if(d>120){h.lx=x-dx/d*60;h.lz=z-dz/d*60}else{const m=Math.min(d,v*dt);if(d>.01){h.lx+=dx/d*m;h.lz+=dz/d*m}}
  const y=Math.max(Rebuild.surface(h.lx,h.lz)||0,lid(h.lx,h.lz)),L=h.lamp,n=U.night.value;h.ly=damp(h.ly??y,y,8,dt);if((h.mt=(h.mt||0)-dt)<0){h.mt=.1;h.cut=meets(h)}
  const o=V3(h.x+Math.sin(h.a)*1.9,h.y+.15,h.z+Math.cos(h.a)*1.9),e=V3(h.lx,h.ly,h.lz).sub(o),l=e.length(),far=l*h.cut;e.divideScalar(l);h.o=o;h.far=far;h.full=l;
  L.beam.position.copy(o);L.beam.scale.set(BEAM*h.cut,far,BEAM*h.cut);L.beam.quaternion.setFromUnitVectors(V3(0,-1,0),e);L.beam.material.uniforms.a.value=lerp(.15,2.6,n);
  const c=W.cam.position,at=c.clone().sub(o).normalize().dot(e);L.flare.position.copy(c).sub(o).setLength(5).add(o);L.flare.scale.setScalar(lerp(5,9,n)*(.55+1.6*Math.pow(Math.max(0,at),6)));L.flare.material.opacity=lerp(.45,.9,n)
 }
 /* The real light goes to the one that shines nearest to the player, or out. */
 function light(){
  let b=null,m=1e9;for(const h of helis)if(h.lamp&&h.o){const d=away(h.lx,h.lz);if(d<m){m=d;b=h}}const S=W.spot;if(!b){if(S.userData.heli){S.intensity=0;S.userData.heli=0}return}
  S.userData.heli=1;S.color.set('#e6f0ff');S.decay=0;S.penumbra=.45;S.distance=b.far*1.35;S.angle=Math.atan(BEAM/b.full);S.intensity=lerp(9,7,U.night.value);S.position.copy(b.o);S.target.position.set(b.lx,b.ly,b.lz);S.target.updateMatrixWorld()
 }
 function dark(h){for(const m of[h.lamp?.beam,h.lamp?.flare])if(m){W.scene.remove(m);if(!m.isSprite)m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}h.lamp=null}
 /* Where a crew member's muzzle is. */
 function muzzle(h,c){const lx=c.s*1.6,lz=seat(c.i)[1],s=Math.sin(h.a),k=Math.cos(h.a);return V3(h.x+lx*k+lz*s,h.y+1.62,h.z-lx*s+lz*k)}
 /* Is a building between the helicopter and the player? Their outlines are known farther out than their walls. */
 function open(h,E){const L=Math.hypot(h.x-E.x,h.z-E.z),n=Math.ceil(L/4);for(let i=1;i<n;i++){const u=i/n,y=E.y+(h.y-E.y)*u;if(roof(E.x+(h.x-E.x)*u,E.z+(h.z-E.z)*u)>y+.3)return false}return true}
 function shoot(h,dt){
  const E=eye(),d=Math.hypot(E.x-h.x,E.y-h.y,E.z-h.z);
  if((h.lt=(h.lt||0)-dt)<0){
   h.lt=.2;const lit=Math.hypot(P.x-h.lx,P.z-h.lz)<BEAM,raw=lit&&!Hero.inside()&&d<SEE&&open(h,E)&&clear({x:h.x,y:h.y+.6,z:h.z},E);
   // A second in the light before they are sure, half a second in the dark before they have lost you.
   h.aw=clamp(h.aw+(raw?.2:-.4));h.los=h.los?h.aw>0:h.aw>=1;h.raw=raw
  }
  h.seen=h.los&&h.raw?(h.seen||0)+dt:0;
  for(const c of h.crew){
   if(c.hp<=0||!c.far)continue;c.cd-=dt;const o=muzzle(h,c),turn=angDiff(h.a+c.s*Math.PI/2,Math.atan2(E.x-o.x,E.z-o.z)),on=Police.n>=5&&h.seen>1&&!Hero.down&&Math.abs(turn)<.8;c.m.rotation.y=c.s*Math.PI/2+(h.los?clamp(turn,-.8,.8):0);
   if(!on||c.cd>0){if(!on)c.aim=0;beam(c);continue}c.aim=(c.aim||0)+dt;beam(c,o,E);if(c.aim<1.5)continue;
   c.aim=0;c.cd=rnd(5,7.5);beam(c);bullet(o,'barrett',.009,36)
  }
 }
 function beam(c,o,E){
  if(!o){if(c.l)c.l.visible=false;return}
  if(!c.l){c.l=new T3.Mesh(new T3.CylinderGeometry(.03,.02,1,5).rotateX(Math.PI/2),new T3.MeshBasicMaterial({color:'#ff2030',transparent:true,opacity:.75,depthWrite:false,toneMapped:false}));c.l.material.userData.own=true;c.l.frustumCulled=false;W.scene.add(c.l)}
  const e=V3(E.x,E.y,E.z);c.l.visible=true;c.l.position.copy(o).lerp(e,.5);c.l.lookAt(e);c.l.scale.z=o.distanceTo(e)
 }
 function heliHit(h,e){
  if(!e.part.startsWith('crew')){h.hp-=e.blast?e.dmg:e.dmg*(GUN[e.gun]?.av||1)*(e.part==='tail'?.8:1)*.6;return}
  const c=h.crew.find(c=>c.i===+e.part.slice(4));if(!c||c.hp<=0)return;c.hp-=e.dmg;const o=muzzle(h,c);Impact.hit(o.x,o.y-1.4,o.z,'chest',e.dmg,e.d);if(c.hp>0)return;
  beam(c);c.m.visible=false;h.hb=parts(h);Guns.grounded(()=>Folk.body(c.w,'c'+Math.random(),o.x,o.y-1.4,o.z,h.a+c.s*Math.PI/2,e.d,4,{up:1}))
 }
 /* Shot down: it spins, trails smoke and goes off where it lands. */
 function fall(h,dt){
  h.vy=(h.vy||0)-Phys.g*.55*dt;h.y+=h.vy*dt;h.a+=(3+h.t*.4)*dt;h.t+=dt;
  const d=V3(Math.sin(h.ha),0,Math.cos(h.ha));if(Guns.wall(V3(h.x,h.y+1,h.z),d,2.5)<2.5)h.v=0;h.x+=d.x*h.v*dt;h.z+=d.z*h.v*dt;h.roll=damp(h.roll||0,.5,1,dt);
  if(Math.random()<dt*30)smoke(h.x,h.y+1.6,h.z,2);if(h.y>roof(h.x,h.z)+.6)return true;
  const {x,y,z}=h;drop(h);boom(x,y+.6,z,7.5,150);bits(x,y+1,z,14,['#14213c','#e8ecf2','#15181d'],.3,.7);return false
 }
 function drop(h){dark(h);for(const c of h.crew)if(c.l)disposeTree(c.l);disposeTree(h.m);const i=helis.indexOf(h);if(i>=0)helis.splice(i,1)}
 function air(dt){
  const n=Police.n>=4&&!Hero.down?Math.min(MOST,Police.n-3):0;
  if(n){age+=dt;if(age>4&&(next-=dt)<=0&&helis.filter(h=>h.st==='in').length<n){heli();next=8}}else{age=0;next=0}
  let near=1e9;for(const h of [...helis]){
   if(h.hp<=0&&h.st!=='down'){h.st='down';h.los=false;h.t=0;h.ha=h.a;next=REST;dark(h);for(const c of h.crew)beam(c);UI.toast('Helicopter down','Watch where it lands.',2.2)}
   if(h.st==='down'){if(!fall(h,dt))continue}
   else if(!n||h.gone){ // over, or out of fuel: up and away, still not through anything
    if(h.st!=='out'){h.st='out';dark(h);if(n){next=REST;UI.toast('Helicopter','It’s low on fuel. Move while it’s gone.',3)}}h.los=false;h.go??=Math.atan2(h.x-P.x,h.z-P.z);h.a+=clamp(angDiff(h.a,h.go),-1.1*dt,1.1*dt);h.v=damp(h.v,SPEED+10,.6,dt);h.y+=(roof(h.x+Math.sin(h.a)*45,h.z+Math.cos(h.a)*45,5)+20>h.y?26:5)*dt;h.x+=Math.sin(h.a)*h.v*dt;h.z+=Math.cos(h.a)*h.v*dt;h.roll=damp(h.roll||0,0,1.5,dt);for(const c of h.crew)beam(c);if(away(h.x,h.z)>380){drop(h);continue}
   }else{fly(h,dt);shine(h,dt);shoot(h,dt);if(h.hp<HP*.45&&Math.random()<dt*9)smoke(h.x,h.y+1.8,h.z)}
   const D=h.m.userData,b=U.time.value*4%1<.5;D.R.rotation.y+=dt*24;D.T.rotation.x+=dt*30;D.L[0].visible=b;D.L[1].visible=!b;place(h);near=Math.min(near,Math.hypot(h.x-P.x,h.y-P.y,h.z-P.z))
  }
  light();
  if(near<300&&(thud-=dt)<0){thud=.105;Snd.nz(.09,105,{v:.17*(1-near/300),type:'lowpass',to:60})}
 }
 /* ---- the tank ---- */
 function tankMesh(){
  const G=new T3.Group(),g=new GB(),o='#55603f',k='#22251f',d='#3b442c';
  g.box(0,1.02,0,2.7,.62,6.3,o);g.box(0,1.2,2.6,2.6,.5,1.5,o,{rx:.3});g.box(0,1.35,-2.5,2.5,.22,1.4,d);for(const s of[-1,1]){g.box(s*1.45,.55,0,.62,.95,6.5,k);g.box(s*1.45,1.1,0,.74,.1,6.7,d);for(let i=0;i<6;i++)g.add('cyl24',s*1.77,.46,-2.5+i,.42,.08,.42,'#4a5138',{rz:Math.PI/2});g.box(s*.95,1.2,3.12,.22,.16,.08,'#fff2c0',{glow:3})}
  const T=new T3.Group(),q=new GB();q.box(0,.38,-.2,2.15,.72,2.7,o);q.box(0,.36,1.2,1.6,.55,.6,o,{rx:.25});q.add('cyl24',.5,.85,-.4,.42,.22,.42,d);q.rod(V3(0,.42,1.3),V3(0,.42,5),.12,d);q.box(0,.42,5,.34,.34,.5,k);q.rod(V3(-.8,.7,-1.2),V3(-.8,2.6,-1.4),.02,k);T.add(q.mesh());T.position.y=1.4;
  G.add(g.mesh(),T);G.userData={T};G.name='Tank';return G
 }
 /* On a street out of sight, with a way from there to you. */
 function roll(near=85){
  const L=Walkways.net(last.x,last.z);for(let i=0;i<30&&L.p.length;i++){
   const p=L.p[Math.random()*L.p.length|0],d=away(p.x,p.z);if(d<near||d>210||inView(p.x,p.z,6)&&d<150||Police.cars.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<14))continue;
   const way=Walkways.route(p,last,last);if(!way||way.length<4||way.length>60)continue;const s=way[0],q=way[2],y=Rebuild.surface(s.x,s.z);if(!Rebuild.ground(s.x,s.z,y,0)||collide({x:s.x,y:y+.6,z:s.z},1.7))continue;
   const m=tankMesh(),a=Math.atan2(q.x-s.x,q.z-s.z);W.scene.add(m);tank={m,x:s.x,y,z:s.z,a,ta:a,v:0,hp:THP*Skills.foe(Skills.me()).hp,load:2,way,i:0,at:{...last},rt:2};stand(tank);
   shout('They sent a tank. Everybody clear the street!');UI.toast('Tank','Its shells blow up everything. Rockets and grenades hurt it, bullets hardly do.',5);return true
  }
  return false
 }
 /* Its own solid moves with it, so people walk round it and cars run into it. */
 function stand(e,yes=true){
  if(yes&&e.col&&Math.hypot(e.x-e.col.x,e.z-e.col.z)<.04&&Math.abs(e.a-e.ca)<.01)return;if(e.col)rmCol(e.col);e.col=null;if(!yes)return;
  e.ca=e.a;e.col=addCol(e.x,e.z,1.7,3.3,e.a,'tank');e.col.y0=e.y-.3;e.col.y1=e.y+1.75;e.col.heavy=e
 }
 const under=(e,p,w,l)=>{const x=p.x-e.x,z=p.z-e.z,s=Math.sin(e.a),c=Math.cos(e.a);return Math.abs(x*c-z*s)<w&&Math.abs(x*s+z*c)<l&&Math.abs((p.y??p.h0)-e.y)<2};
 /* A car under the tracks is flat, and doesn't go up like one that is hit. */
 function flat(e,M,x,y,z,a){const b=wreck(M||MOTORS.commuter,x,y,z,a,0);if(b?.m){b.m.scale.y=.42;b.vy=1}e.lift=.7;if(away(x,z)<90){Snd.play('hit');Snd.nz(.5,500,{v:.3,to:90})}FX8.emit(10,V3(x,y+.6,z),{c:'#ffd27a',sp:4,life:.5,s:.05,g:9})}
 function crush(e,near,dt){
  const v=Math.abs(e.v),mine=driving();if(v<.4)return;
  for(const c of [...Police.cars])if(under(e,c,HW+.7,HL+1)){unlist(c);flat(e,MOTORS.commuter,c.x,c.y,c.z,c.a)}
  for(const c of [...Driver.cars])if(c!==mine&&under(e,c,HW+.7,HL+1)){Driver.remove(c);flat(e,c.K,c.x,c.h0,c.z,c.h+Math.PI)}
  for(const o of near)if((o.tag==='car'||o.tag==='parked')&&!o.car&&!o.patrol&&under(e,{x:o.x,y:o.y0+.3,z:o.z},HW+.6,HL+1)){const q=CarModels.nearest(o.x,o.y0+.3,o.z,.6);if(q){CarModels.take(q);rmCol(o);flat(e,MOTORS[Driver.idOf(q.o.k)],q.o.x,q.o.y,q.o.z,q.o.a+Math.PI)}}
  const D=V3(Math.sin(e.a)*Math.sign(e.v),.4,Math.cos(e.a)*Math.sign(e.v)),w=HW+.3,l=HL+.3,s=Math.max(v,8);
  for(const p of [...Crowd.a])if(p.up&&under(e,p,w,l))Crowd.strike(p,s*7,D,s,false);for(const o of [...Police.men])if(o.up&&under(e,o,w,l))floor(o,20,D,5);
  if(mine){if(under(e,mine,HW+.9,HL+1.8))singeMine(mine,260*dt)}
  else if(!(e.bit>0)&&under(e,P,w,l)&&Hero.lift<1){e.bit=.7;Hero.hurt(clamp((s-2)*4.5,6,60));P.kx+=D.x*s*.9;P.kz+=D.z*s*.9;Snd.play('hit');Game.shake(.5)}
 }
 function drive(e,dt){
  const d=away(e.x,e.z);e.bit=(e.bit||0)-dt;
  if((e.rt-=dt)<0){e.rt=.6;if(!e.way||Math.hypot(e.at.x-last.x,e.at.z-last.z)>Math.max(8,d*.2)){e.way=Walkways.route(e,last,last);e.i=0;e.at={...last}}}
  let q=last;if(!(d<26&&e.los)&&e.way?.length){const L=e.way;let m=1e9,i=e.i;for(let k=e.i;k<Math.min(L.length,e.i+8);k++){const u=Math.hypot(L[k].x-e.x,L[k].z-e.z);if(u<m){m=u;i=k}}e.i=i;while(i+1<L.length&&Math.hypot(L[i].x-e.x,L[i].z-e.z)<8)i++;q=L[i]}
  const off=angDiff(e.a,Math.atan2(q.x-e.x,q.z-e.z));let go=TSPEED*clamp(1.15-Math.abs(off)*.9);
  // Close enough to shoot: it stands, and leaves room to run.
  e.hold=e.los&&d<(e.hold?NEAR+6:NEAR);if(e.hold||Math.hypot(q.x-e.x,q.z-e.z)<3)go=0;if(e.back>0){e.back-=dt;go=-3}
  e.v=damp(e.v,go,1.4,dt);if(!e.hold)e.a+=clamp(off,-1,1)*.95*dt*(e.back>0?.4:1);
  const ox=e.x,oz=e.z,oy=e.y;e.x+=Math.sin(e.a)*e.v*dt;e.z+=Math.cos(e.a)*e.v*dt;
  const near=new Set();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of COL.get(ckey(Math.floor(e.x/CC)+i,Math.floor(e.z/CC)+j))||[])if(o!==e.col&&o.y1>e.y+.6&&o.y0<e.y+2)near.add(o);
  crush(e,near,dt);
  // Poles, hydrants and thin trunks don't stop it. Walls do.
  for(const u of[1.9,-1.9]){const c={x:e.x+Math.sin(e.a)*u,z:e.z+Math.cos(e.a)*u},x=c.x,z=c.z;for(const o of near)if(o.tag!=='car'&&o.tag!=='parked'&&Math.max(o.w,o.d)>=.6)pushBox(c,1.6,o);e.x+=c.x-x;e.z+=c.z-z}
  const s=Math.sin(e.a)*2.4,c=Math.cos(e.a)*2.4,f=Rebuild.ground(e.x+s,e.z+c,e.y,0),b=Rebuild.ground(e.x-s,e.z-c,e.y,0);
  if(!f||!b||Math.abs(f.h-e.y)>2.4||Math.abs(b.h-e.y)>2.4){e.x=ox;e.z=oz;e.y=oy}
  else{e.lift=Math.max(0,(e.lift||0)-dt*.9);e.bump=damp(e.bump||0,Math.min(.5,e.lift),7,dt);e.y=damp(e.y,(f.h+b.h)/2,9,dt);e.pitch=damp(e.pitch||0,Math.atan2(b.h-f.h,4.8)-(e.lift>.35?.09:0),6,dt)}
  e.stk=Math.hypot(e.x-ox,e.z-oz)<Math.abs(e.v)*dt*.3&&Math.abs(go)>1?(e.stk||0)+dt:0;if(e.stk>1.4){e.stk=0;e.back=1.8;e.a+=rnd(-.3,.3);e.way=null}stand(e)
 }
 function gun(e,dt){
  const E=eye(),d=away(e.x,e.z);if((e.lt=(e.lt||0)-dt)<0){e.lt=.2;e.los=!Hero.inside()&&d<95&&clear({x:e.x,y:e.y+2,z:e.z},E)}
  e.load-=dt;const off=angDiff(e.ta,e.los?Math.atan2(E.x-e.x,E.z-e.z):e.a);e.ta+=clamp(off,-1.1*dt,1.1*dt);if(!e.los||e.load>0||Math.abs(off)>.05||Hero.down){e.set=0;return}
  // It stops moving the gun for half a second first: that is the moment to jump.
  if(!e.set)Snd.tone(320,.4,{type:'square',v:.06});if((e.set+=dt)<.55)return;e.set=0;e.load=LOAD;
  const p=V3(e.x+Math.sin(e.ta)*5.4,e.y+1.85,e.z+Math.cos(e.ta)*5.4),D=V3(E.x+rnd(-.8,.8),E.y-.5,E.z+rnd(-.8,.8)).sub(p).normalize(),g=new GB();g.sph(0,0,0,.14,'#ffb347',{glow:8,sz:2.4});const m=g.mesh(MAT.vc,false);m.frustumCulled=false;m.position.copy(p);m.lookAt(p.clone().add(D));W.scene.add(m);shells.push({m,p,d:D,t:0});
  Snd.play('boom');Game.shake(clamp(.6-d/120,.05,.5));FX8.emit(24,p.clone(),{k:1,c:'#cfcac2',sp:3,life:1.2,s:.6,g:0});e.v-=1.5
 }
 /* It goes off on the first thing it meets: a wall, a car, the ground or you. */
 function shell(s,dt){
  s.t+=dt;const h=Guns.trace(s.p,s.d,SHELL*dt,new Set([tank?.tgt])),m=me(s.p,s.d,h.t);s.p.addScaledVector(s.d,m?m.t:h.t);s.m.position.copy(s.p);if(!m&&!h.what&&s.t<4)return true;
  disposeTree(s.m);s.p.addScaledVector(s.d,-.15);boom(s.p.x,s.p.y,s.p.z,6.5,125,tank);return false
 }
 function noTank(){if(tank){stand(tank,false);disposeTree(tank.m);tank=null}}
 function ground(dt){
  const on=Police.n>=5&&ok();for(let i=shells.length;i--;)if(!shell(shells[i],dt))shells.splice(i,1);tankIn-=dt;const e=tank;
  if(!e){if(on&&tankIn<=0)tankIn=roll()?0:1.5;return}
  if(e.hp<=0){const {x,y,z}=e;noTank();tankIn=45;boom(x,y+1,z,8,160);bits(x,y+1,z,18,['#55603f','#22251f','#3b442c'],.4,.9);UI.toast('Tank destroyed','They have more than one.',3);return}
  const d=away(e.x,e.z);if(d>260||!on&&d>60&&!inView(e.x,e.z)){noTank();tankIn=4;return}
  if(on){drive(e,dt);gun(e,dt)}else{e.v=0;e.los=false}if(e.hp<THP*.4&&Math.random()<dt*8)smoke(e.x,e.y+2.2,e.z);
  e.m.position.set(e.x,e.y+.03+(e.bump||0),e.z);e.m.rotation.set(e.pitch||0,e.a,0,'YXZ');e.m.userData.T.rotation.y=e.ta-e.a;
  if(d<90&&(rumble-=dt)<0){rumble=.16;Snd.nz(.17,85,{v:.2*(1-d/90)*(.5+Math.abs(e.v)/9),type:'lowpass',to:50})}
 }
 /* ---- every frame ---- */
 function init(){
  ready=true;Guns.people.push(targets);Hero.on('ko',()=>wipe());at0.x=P.x;at0.z=P.z;
  // The player's own rockets: Guns has seen to people and police, this is the rest.
  const f=Guns.hook.blast;Guns.hook.blast=e=>{f?.(e);if(e.w!=='rocket')return;scorch(e.p,e.R,e.dmg);if(!e.child&&!Hero.inside()&&!FriendKit.combat())Police.crime(Police.n<4?1:0,'Explosion reported',null,250)};
  Walkways.traffic.push(add=>{if(tank)add(tank.x,tank.z,Math.sin(tank.a)*tank.v,Math.cos(tank.a)*tank.v)})
 }
 function wipe(){for(const h of [...helis])drop(h);light();noTank();for(const s of shells.splice(0))disposeTree(s.m);burning.length=0;age=next=tankIn=0;forget()}
 const sees=()=>helis.some(h=>h.los)||!!tank?.los;
 function update(dt,active){
  if(!ready)init();if(Math.hypot(P.x-at0.x,P.z-at0.z)>300)wipe();at0.x=P.x;at0.z=P.z;if(!active||!(dt>0))return;safe-=dt;
  const n=Police.n;last.x=Police.at.x;last.z=Police.at.z;
  fires(dt);if(n>=4||helis.length)air(dt);if(n>=5||tank||shells.length)ground(dt);if(n<4&&!helis.length&&!tank&&cells.size)forget()
 }
 /* For dev mode: raises the heat to what the unit takes, and brings one at once. */
 function call(kind){
  if(!ready)init();const need={heli:4,tank:5}[kind];if(!need||!Police.on||Hero.inside())return false;if(Police.n<need)Police.set(need);if(Police.n<need)return false;last.x=Police.at.x;last.z=Police.at.z;
  if(kind==='heli')return helis.length<MOST&&!!heli();if(tank)return true;return roll(60)
 }
 return {update,call,boom,wreck,clear:wipe,sees,roof,helis,shells,kinds:{heli:'Helicopter',tank:'Tank'},get tank(){return tank}}
})();
