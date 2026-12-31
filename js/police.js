/* police.js: the police of the original game (cars.js, law.js, dispatch.js,
   posse.js, pursuit.js) on the 1:1 map.

   Hurt somebody, shoot where people hear it or run somebody over and there is
   heat, one to five dots. Patrol cars come along the streets, two officers get
   out of each and look for the player where they were last reported. They only
   know what they see: a wall in between hides you, and out of sight for long
   enough they give up. They warn first, then use a taser, then warn once more,
   and only from two dots on do they shoot. Stand still beside one and you are
   taken away. Afterwards they walk back to their car and drive off.

   Some of the people on the street are officers on their round (crowd.js). They
   join in when they see it. Officers have a level, so they are worth skill XP. */
'use strict';
const Police=(()=>{
 const P=Game.P,men=[],cars=[],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 let ready=false,on=true,n=0,t=0,ct=0,box=0,met=false,age=0,send=0,last={x:0,z:0},stage=0,contact=0,attempt=0,nextShot=0,zap=null,siren=0,note=0,el,was='',busy=false,safe=0,slow=0,think=0,extra=0,budget=0;
 const driving=()=>typeof Driver!=='undefined'&&Driver.on||null;
 const pace=()=>{const v=driving();return v?Math.abs(v.v):Math.hypot(P.kx,P.kz)};
 function init(){
  ready=true;el=document.createElement('div');el.id='heat';el.style.cssText='position:fixed;z-index:30;color:#fff;top:22px;right:22px;pointer-events:none';document.body.append(el);
  Guns.people.push(()=>men);
  Guns.on('hit',e=>{const o=e.target;if(!men.includes(o))return;o.cd=Math.max(o.cd,.35);if(o.hp>0)crime(n<2?2-n:0,'Assaulting an officer')});
  Guns.on('down',e=>{const o=e.target;if(men.includes(o)){lose(o);killed()}});
  Crowd.on('shot',()=>{if(!n&&Crowd.a.some(p=>dist(p,P)<45))crime(1,'Shots fired')});
  Crowd.on('hurt',(p,e)=>p.cop?crime(n<2?2-n:0,'Assaulting an officer',p):crime(n?0:1,e?.car?'Hit and run':'Assault'));
  Crowd.on('down',(p,e)=>p.cop?killed():crime(n<3?1:0,e?.car?'Somebody’s been run over':'Somebody’s down. Witnesses called it in'));
  Crowd.on('cop',p=>{if(n)join(p)});
  Hero.on('ko',()=>clear())
 }
 /* ---- heat ---- */
 function crime(k,why,who){
  if(!on||busy||!k||ct>0&&n>=2)return;ct=1.2;const had=n;n=Math.min(5,n+k);t=0;last={x:P.x,z:P.z};
  if(!had){report();send=1.8;age=0;met=false;Snd.play('alarm');UI.toast('Heat',why+'. Get out of sight.',4)}else if(n>had)UI.toast('Heat '+'●'.repeat(n),why,2.4);
  if(who)join(who);for(const p of [...Crowd.a])if(p.cop&&p.up&&dist(p,P)<60&&sight(p,60))join(p);draw()
 }
 const killed=()=>{ct=0;crime(n<3?3-n:n<5?1:0,'Officer down')};
 function report(){contact=attempt=stage=0;nextShot=0;zap=null}
 function calm(a,b){
  const had=n;n=0;t=0;box=0;report();for(const c of cars)c.bye=1;for(const o of men){o.los=false;o.bye=o.bye||0}
  if(had&&a){UI.toast(a,b||'',3.4);Snd.play('good')}draw()
 }
 function clear(){calm();for(const o of [...men])lose(o,true);for(const c of [...cars])scrap(c)}
 const need=()=>12+n*3;
 function draw(){
  if(!el)return;const s=n?`<b>HEAT</b> ${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5-n)}<span>${box>0?'Being detained':t>.4?'Out of sight… '+Math.max(0,Math.ceil(need()-t)):met?'They see you':'They’re on the way'}</span>`:'';
  if(s!==was){was=s;el.innerHTML=s;el.style.display=s?'block':'none'}
 }
 /* ---- officers ---- */
 function mesh(gun,seed){
  const v=gun!=='pistol',w={...Crowd.badge(whois({seed,plain:1,body:seed%5<2?'f':'m'}),seed%7),shirt:v?'#20262e':'#27477f',long:v,top:'crop'};
  const m=kitFriend({h:1,w,right:1,look:q=>{q.dome(0,1.735,0,.166,'#141b2b');q.box(0,1.745,.17,.22,.02,.13,'#0c111c');q.box(0,1.79,.155,.05,.05,.02,'#ffd34d');q.box(.09,1.36,.17,.05,.06,.02,'#ffd34d');q.box(0,.95,0,.4,.07,.28,'#0e1116');if(v)q.box(0,1.24,0,.46,.42,.36,'#12161c')},
   hand:q=>{q.base=new T3.Matrix4().makeBasis(V3(-1,0,0),V3(0,0,1),V3(0,1,0)).setPosition(-.235,.8,.03);GUNM[gun](q);q.base=null}});
  m.name='Officer';m.receiveShadow=true;W.scene.add(m);return {m,w}
 }
 function officer(x,y,z,a,o={}){
  const gun=n>=4?'m4':'pistol',seed=Math.random()*1e5|0,{m,w}=mesh(gun,seed),level=Skills.me(),hp=(gun==='m4'?150:90)*Skills.foe(level).hp;
  const q={i:'c'+seed,cop:1,m,w,gunk:gun,level,hp,max:hp,head:1.8,sc:1,up:true,flat:false,jolt:0,burn:null,x,y,z,a,cd:rnd(.7,1.6),side:Math.random()<.5?1:-1,v:0,turn:0,los:false,car:null,look:0,...o};men.push(q);return q
 }
 /* An officer on their round has seen it. */
 function join(p){if(!Crowd.a.includes(p)||men.length>18)return;Crowd.drop(p);officer(p.x,p.y,p.z,p.a,{beat:1})}
 function lose(o,all){
  const i=men.indexOf(o);if(i>=0)men.splice(i,1);disposeTree(o.m);if(o.car&&!all&&o.hp<=0)o.car.lost=(o.car.lost||0)+1;if(o.body&&(all||o.flat)&&Phys.a.includes(o.body))Phys.gone(o.body)
 }
 /* Out of both front doors. */
 function out(c){
  c.men=1;solid(c,true);for(const s of[-1,1]){const x=c.x+Math.cos(c.a)*s*1.75,z=c.z-Math.sin(c.a)*s*1.75,q={x,z,y:c.y+.6};collide(q,.35);const g=Rebuild.ground(q.x,q.z,c.y,0);officer(q.x,g?.h??c.y,q.z,c.a,{car:c,side:s})}
 }
 const eyes=V3(),to=V3();
 /* Is there nothing solid between this one and the player? */
 function sight(o,range,low=1.6){
  const d=dist(o,P);if(d>range||Math.abs(P.y-o.y)>9||Hero.inside())return false;eyes.set(o.x,o.y+low,o.z);to.set(P.x,P.y+1.25,P.z).sub(eyes);const L=to.length();if(L<.8)return true;to.divideScalar(L);
  if(Guns.wall(eyes,to,L)<L-.9)return false;
  for(let u=6;u<L-2;u+=6){const g=Rebuild.sample(eyes.x+to.x*u,eyes.z+to.z*u);if(g!==null&&g>eyes.y+to.y*u+.2&&g<P.y+1.6)return false}return true
 }
 const facing=(o,half)=>Math.abs(angDiff(o.a,Math.atan2(P.x-o.x,P.z-o.z)))<=half;
 function observe(dt){
  let seen=false;for(const o of [...men,...cars]){
   const foot=!!o.cop;if(foot?!o.up||o.bye:o.bye||o.men){o.los=false;continue}
   if((o.look-=dt)<0){o.look=.12+Math.random()*.05;o.los=facing(o,o.los?1.5:foot?.95:.75)&&sight(o,(foot?48:65)*(ct>-20&&stage>3?1.3:1))||foot&&dist(o,P)<2.5&&sight(o,3)}if(o.los)seen=true
  }
  if(typeof Heavy!=='undefined'&&Heavy.sees())seen=true; // the helicopter and the tank tell everybody
  if(seen)last={x:P.x,z:P.z};return seen
 }
 /* ---- on foot ---- */
 function free(a,b,y){
  const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<.5)return true;const d=V3(dx/L,0,dz/L);
  for(const s of[-.32,.32])if(Guns.wall(V3(a.x-d.z*s,y+.7,a.z+d.x*s),d,L)<L-.3)return false;return true
 }
 /* The next point on the way to q: straight there, or along the streets. */
 function toward(o,q){
  const now=U.time.value;let w=o.nav;
  if((!w||now>w.t||Math.hypot(w.x-q.x,w.z-q.z)>Math.max(2,dist(o,q)*.2))&&budget>0){
   budget--;w=o.nav={x:q.x,z:q.z,t:now+.6+Math.random()*.3,p:null};
   if(!free(o,q,o.y)){const L=Walkways.route(o,q,q);if(L?.length){let i=Math.min(5,L.length-1);while(i>0&&!free(o,L[i],o.y))i--;w.p=L[i];if(Math.hypot(w.p.x-o.x,w.p.z-o.z)<1.2)w.p=L[Math.min(i+1,L.length-1)]}}
  }
  return w?.p&&Math.hypot(w.p.x-o.x,w.p.z-o.z)>1?w.p:q
 }
 function walk(o,q,sp,dt){
  const d=Math.hypot(q.x-o.x,q.z-o.z);if(d<.25)sp=0;const g=sp>0?toward(o,q):q,l=Math.hypot(g.x-o.x,g.z-o.z)||1,b=o.turn>0?1.2*o.side:0;o.turn-=dt;
  const ux=((g.x-o.x)*Math.cos(b)-(g.z-o.z)*Math.sin(b))/l,uz=((g.x-o.x)*Math.sin(b)+(g.z-o.z)*Math.cos(b))/l,mv=Math.min(sp*dt,l),n1={x:o.x+ux*mv,z:o.z+uz*mv,y:o.y+.6};
  for(const e of men)if(e!==o&&e.up){const x=n1.x-e.x,z=n1.z-e.z,k=Math.hypot(x,z);if(k<.9&&k>.01){n1.x+=x/k*(.9-k)*.5;n1.z+=z/k*(.9-k)*.5}}
  {const x=n1.x-P.x,z=n1.z-P.z,k=Math.hypot(x,z);if(k<.7&&k>.01&&!driving()){n1.x+=x/k*(.7-k);n1.z+=z/k*(.7-k)}}
  collide(n1,.34);const f=Rebuild.ground(n1.x,n1.z,o.y,0);
  if(f&&f.h-o.y<.55){const v=Math.hypot(n1.x-o.x,n1.z-o.z)/Math.max(dt,.001);if(sp>0&&v<sp*.4&&!(o.turn>0)){o.turn=.7;if(Math.random()<.4)o.side*=-1}o.x=n1.x;o.z=n1.z;o.y=f.h<o.y-.4?Math.max(f.h,o.y-6*dt):damp(o.y,f.h,14,dt);o.v=damp(o.v,v,8,dt)}else{o.turn=.8;o.side*=-1;o.v=damp(o.v,0,8,dt)}
  return {d,a:Math.atan2(ux,uz)}
 }
 const door=(o,c)=>{const s=o.side||1;return {x:c.x+Math.cos(c.a)*s*1.7+Math.sin(c.a)*.4,z:c.z-Math.sin(c.a)*s*1.7+Math.cos(c.a)*.4}};
 function man(o,dt){
  o.jolt=Math.max(0,o.jolt-dt*5);if(o.burn)Guns.burning(o,dt);if(!men.includes(o))return;
  if(!o.up){
   if(o.flat&&(o.wait-=dt)<=0){const b=o.body?.P?.[0],f=b&&Rebuild.footing(b.x,b.z,o.y+1,2);if(f){o.x=b.x;o.z=b.z;o.y=f.y}if(o.body&&Phys.a.includes(o.body))Phys.gone(o.body);o.body=null;o.flat=false;o.up=true;o.m.visible=true}return
  }
  const v=driving(),d=dist(o,P),home=o.car&&cars.includes(o.car)?o.car:null;let q=last,sp=Math.hypot(last.x-o.x,last.z-o.z)>25?5.2:3,face=null,aim=0;
  // Over, or the player drove off: back into the car.
  const leave=!n||o.off||home&&v&&pace()>7&&d>38&&!o.los;
  if(leave){
   if(!n)o.bye=(o.bye||0)+dt;else o.off=home&&(v||d>70);
   if(home){q=door(o,home);sp=dist(o,home)>18||n?5:2.6;if(dist(o,q)<.9||o.bye>45){lose(o,true);return}}
   else{const c=o.path||(o.path={x:o.x+Math.sin(o.a)*40,z:o.z+Math.cos(o.a)*40});q=c;sp=1.4;if(d>150||o.bye>12&&!inView(o.x,o.z)||o.bye>60){lose(o,true);return}}
  }else if(o.los){const stop=v?3.2:pace()<.65?1.5:stage>=4&&n>=2?8:5;sp=d>stop?(contact>2.5?5.4:4):0;face=Math.atan2(P.x-o.x,P.z-o.z);aim=armed()?1:0}
  else if(!met&&!o.beat&&o.car)sp=4;
  if(d>230){lose(o,true);return}
  if(!leave&&!o.los&&dist(o,last)<2.5){sp=0;face=o.a+dt*1.4}
  const r=walk(o,q,sp,dt);o.a+=angDiff(o.a,face??(o.v>.2?r.a:o.a))*Math.min(1,dt*9);
  o.m.position.set(o.x,o.y+.02,o.z);o.m.rotation.set(-.14*o.jolt,o.a,0);o.m.userData.walk(clamp(o.v/3.2,0,1.6),n&&!leave?3+(o.gunk==='m4'?2:0)+aim:3);
  o.cd-=dt;if(leave||!aim||!o.los||d>45||o.cd>0||nextShot>0||!facing(o,.3)||!sight(o,60,1.4))return;
  fire(o,d);o.cd=rnd(1.5,2.3);nextShot=n>=4?.45:.85
 }
 /* One bullet. It can miss. */
 function fire(o,d){
  const v=driving(),from=V3(o.x+Math.sin(o.a)*.6,o.y+1.36,o.z+Math.cos(o.a)*.6),e=.03+d*.0012+pace()*.003,D=V3(P.x,P.y+(v?.9:1.15),P.z).sub(from).normalize();D.x+=rnd(-e,e);D.y+=rnd(-e,e)*.7;D.z+=rnd(-e,e);D.normalize();
  const wall=Guns.wall(from,D,90);let h=null;
  if(v){const p=Math.abs((P.x-from.x)*D.z-(P.z-from.z)*D.x);if(p<1.1)h={t:d,part:'car'}}else h=Hit.one(from,D,wall,{kind:'me',q:{a:P.yaw+Math.PI},x:P.x,y:P.y,z:P.z,s:1},null);
  const end=from.clone().addScaledVector(D,h?h.t:Math.min(wall,70));Guns.streak(from,end,o.gunk,!h&&wall<70);FX8.emit(3,from,{c:'#ffe08a',sp:1.5,life:.08,s:.09,g:0});if(d<90)Arms.noise(o.gunk);
  Crowd.alarm(o.x,o.z,30,1);if(!h||safe>0)return;
  const dmg=(o.gunk==='m4'?15:18)*Skills.foe(o.level).damage;safe=.2;
  if(v){CarCrash.harm(v,9);if(Math.random()<.35)Hero.hurt(dmg*.6);return}
  Hero.hurt(Math.min(60,dmg*(h.part==='head'?2.2:h.part==='chest'?1:.7)));P.kx+=D.x*1.5;P.kz+=D.z*1.5
 }
 const shout=s=>{UI.toast('Police',s,2);Snd.say(s,{rate:1.12,pitch:.86,cut:false})};
 const armed=()=>n>=2&&stage===5&&contact-attempt>=(n>=4?1:3);
 /* Everybody shares one clock, so nobody skips the warnings. */
 function escalate(dt){
  const L=men.filter(o=>o.up&&o.los&&!o.bye).sort((a,b)=>dist(a,P)-dist(b,P)),f=L[0],v=driving();nextShot-=dt;
  if(!f){zap=null;if(t>4&&stage){report()}return}
  contact+=dt;
  if(!stage){stage=1;shout(v?'Pull over!':'Police! Stop right there!')}
  // An officer is down, or it has gone far already: no more talking.
  if(n>=4&&stage<5&&contact>1){stage=5;attempt=contact;shout('Drop it! Drop it now!')}
  if(stage===1&&contact>=3){stage=2;shout(v?'Stop the vehicle!':'Stop resisting! Hands up!')}
  if(stage===2&&contact>=6){if(v)stage=4,attempt=contact;else if(dist(f,P)<=10){stage=3;shout('Taser! Taser!')}else if(contact>=10)stage=4,attempt=contact}
  if(stage===3&&!v&&dist(f,P)<=11){
   zap||={o:f,x:P.x,z:P.z,t:.95};
   if(!L.includes(zap.o))zap=null;else if((zap.t-=dt)<=0){
    const z=zap;stage=4;attempt=contact;zap=null;Guns.streak(V3(z.o.x,z.o.y+1.3,z.o.z),V3(z.x,P.y+1,z.z),'pistol');Snd.tone(145,.22,{type:'sawtooth',v:.09});
    if(Math.hypot(z.x-P.x,z.z-P.z)<1.6&&!Hero.god){if(!(slow>0)){Hero.boost.walk=(Hero.boost.walk||1)*.4}slow=1.65;Game.shake(.35);UI.toast('Tased','Your legs won’t listen for a moment.',1.6)}
   }
  }else zap=null;
  if(stage===4&&n>=2&&contact-attempt>=3){stage=5;attempt=contact;shout('Last warning! Stop now!')}
 }
 /* ---- patrol cars ---- */
 function solid(c,yes){for(const o of c.cols||[])rmCol(o);c.cols=null;if(!yes)return;const put=(w,d,off,h)=>{const o=addCol(c.x+Math.sin(c.a)*off,c.z+Math.cos(c.a)*off,w,d,c.a,'car');o.y0=c.y-.3;o.y1=c.y+h;o.patrol=c;return o};c.cols=[put(1,2.35,0,1.05),put(.85,1.45,-.35,1.72)]}
 function scrap(c){solid(c,false);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);W.scene.remove(c.m)}
 function spawn(){
  const L=Walkways.net(last.x,last.z);if(!L.p.length)return false;
  for(let i=0;i<40;i++){
   const p=L.p[Math.random()*L.p.length|0],d=dist(p,P),e=dist(p,last);if(e<85||e>230||d<85||inView(p.x,p.z,6)&&d<170||cars.some(c=>dist(c,p)<12))continue;
   const way=Walkways.route(p,last,last);if(!way||way.length<4||way.length>70)continue;const s=way[0],q=way[2],y=Rebuild.surface(s.x,s.z);if(!Number.isFinite(y)||!Rebuild.ground(s.x,s.z,y,0)||collide({x:s.x,y:y+.6,z:s.z},1))continue;
   const m=Patrol.mesh(),a=Math.atan2(q.x-s.x,q.z-s.z);m.name='Patrol car';m.traverse(o=>{if(o.isMesh)o.castShadow=true});W.scene.add(m);cars.push({m,x:s.x,z:s.z,y,a,v:6,st:0,stk:0,rev:0,way,i:0,at:{...last},rt:4,look:0,los:false});return true
  }
  return false
 }
 /* The point ahead on its way, or null at the end of it. */
 function ahead(c,goal,every=2.5){
  if((c.rt-=0)<0||!c.way||Math.hypot(c.at.x-goal.x,c.at.z-goal.z)>Math.max(12,dist(c,goal)*.25)){if(budget>0){budget--;c.way=Walkways.route(c,goal,goal);c.i=0;c.rt=every+Math.random();c.at={x:goal.x,z:goal.z}}}
  const L=c.way;if(!L?.length)return null;let m=1e9,i=c.i;for(let k=c.i;k<Math.min(L.length,c.i+10);k++){const d=Math.hypot(L[k].x-c.x,L[k].z-c.z);if(d<m){m=d;i=k}}c.i=i;
  const look=6+Math.abs(c.v)*.4;let k=i;while(k+1<L.length&&Math.hypot(L[k].x-c.x,L[k].z-c.z)<look)k++;c.left=0;for(let j=k;j+1<L.length;j++)c.left+=Math.hypot(L[j+1].x-L[j].x,L[j+1].z-L[j].z);c.left+=Math.hypot(L[k].x-c.x,L[k].z-c.z);return L[k]
 }
 function roll(c,q,go,dt){
  const e=angDiff(c.a,Math.atan2(q.x-c.x,q.z-c.z));go*=Math.max(.24,Math.cos(clamp(e,-1.4,1.4)));if(c.rev>0){c.rev-=dt;go=-5}
  c.v=damp(c.v,go,go<c.v?3.4:1.1,dt);c.a+=clamp(e*(c.rev>0?-1:1),-1,1)*2.4*clamp(c.v/7,-1,1)*dt;
  const ox=c.x,oz=c.z;c.x+=Math.sin(c.a)*c.v*dt;c.z+=Math.cos(c.a)*c.v*dt;let hit=false;
  for(const s of[1.4,-1.4]){const b={x:c.x+Math.sin(c.a)*s,z:c.z+Math.cos(c.a)*s,y:c.y+.6},x=b.x,z=b.z;if(collide(b,.95)){c.x+=b.x-x;c.z+=b.z-z;hit=true}}
  const f=Rebuild.ground(c.x+Math.sin(c.a)*1.4,c.z+Math.cos(c.a)*1.4,c.y,0),b=Rebuild.ground(c.x-Math.sin(c.a)*1.4,c.z-Math.cos(c.a)*1.4,c.y,0);
  if(!f||!b||Math.abs(f.h-c.y)>2||Math.abs(b.h-c.y)>2){c.x=ox;c.z=oz;hit=true}else{c.y=damp(c.y,(f.h+b.h)/2,12,dt);c.tilt=damp(c.tilt||0,Math.atan2(f.h-b.h,2.8),8,dt)}
  const mv=Math.hypot(c.x-ox,c.z-oz)/Math.max(dt,.001);if(hit&&mv<Math.abs(c.v)*.5)c.v*=1-3*dt;
  c.st=Math.abs(go)>2&&mv<1?c.st+dt:0;if(c.st>1.2){c.st=0;c.rev=1.1;c.stk++;c.rt=-1;if(c.stk>3&&!c.bye&&dist(c,last)<120){c.halt=true}}
 }
 function show(c){
  c.m.position.set(c.x,c.y+.03,c.z);c.m.rotation.set(c.tilt||0,c.a+Math.PI,0,'YXZ');const k=U.time.value*5%1<.5,L=c.m.userData.L,lit=!c.bye;L[0].visible=lit&&k;L[1].visible=lit&&!k;c.m.visible=Math.hypot(c.x-W.cam.position.x,c.z-W.cam.position.z)<420
 }
 function bump(c,v,dt){
  const S=CarCrash.size(v.K),sn=Math.sin(v.h),cs=Math.cos(v.h),x=c.x-v.x,z=c.z-v.z;if(Math.abs(x)>7||Math.abs(z)>7||Math.abs(c.y-v.h0)>2)return;
  const lat=x*cs-z*sn,al=x*sn+z*cs,w=S.w+1.05+Math.abs(Math.sin(c.a-v.h))*1.2-Math.abs(lat),l=S.L+2.3-Math.abs(Math.sin(c.a-v.h))*1.2-Math.abs(al);if(w<=0||l<=0)return;
  const side=w<l,k=(Math.sign(side?lat:al)||1),nx=side?cs*k:sn*k,nz=side?-sn*k:cs*k,p=Math.min(side?w:l,.6);c.x+=nx*p;c.z+=nz*p;
  const rel=(Math.sin(c.a)*c.v-(v.rd?.vx||0))*nx+(Math.cos(c.a)*c.v-(v.rd?.vz||0))*nz;if(rel<-1.2){if(v.rd){v.rd.vx+=nx*rel*.45;v.rd.vz+=nz*rel*.45}c.v*=.5;if(!(c.bt>0)){c.bt=1;Snd.play('hit');Game.shake(Math.min(.5,-rel*.04));CarCrash.harm(v,-rel)}}
 }
 function drive(c,dt){
  const d=dist(c,P),v=driving(),crew=men.some(o=>o.car===c);c.bt=(c.bt||0)-dt;c.rt-=dt;
  if(c.men&&!crew){if((c.lost||0)>=2){c.dead=1;if(d>200||(c.ft=(c.ft||0)+dt)>30&&!inView(c.x,c.z)){scrap(c);return}show(c);return}c.men=0;c.halt=false;c.stk=0;solid(c,false);if(!n)c.bye=1}
  if(c.men||c.dead){show(c);return}
  if(c.bye){
   if(c.halt){c.halt=false;c.stk=0}
   // off along the streets, until nobody could see them any more
   if(!c.go||dist(c,c.go)<20){const L=Walkways.net(P.x,P.z);let b=null;for(let i=0;i<14;i++){const p=L.p[Math.random()*L.p.length|0];if(p&&(!b||dist(p,P)>dist(b,P)))b=p}c.go=b;c.way=null}
   c.ft=(c.ft||0)+dt;if(d>260||d>110&&!inView(c.x,c.z)||c.ft>90&&!inView(c.x,c.z)||!c.go){scrap(c);return}
   roll(c,ahead(c,c.go,20)||c.go,10,dt);for(const o of cars)if(o!==c)apart(c,o);show(c);return
  }
  if(d>420){scrap(c);return}
  const far=dist(c,last),chase=v&&pace()>5,direct=c.los&&far<32;let q=direct?last:ahead(c,last)||last,go=chase?Math.min(40,pace()+6):15+n;
  if(!direct&&c.left!==undefined&&!chase)go=Math.min(go,Math.max(0,(c.left-3)*1.1));if(!chase)go=Math.min(go,Math.max(0,(far-(c.los?13:5))*1.1));else if(far<9)go=Math.min(go,pace());
  for(const o of cars)if(o!==c&&!o.bye){const x=o.x-c.x,z=o.z-c.z,al=x*Math.sin(c.a)+z*Math.cos(c.a);if(al>0&&al<26&&Math.abs(x*Math.cos(c.a)-z*Math.sin(c.a))<2.2){go=Math.min(go,Math.max(0,(al-6.5)*1.4));if((o.men||o.dead)&&al<9&&far<70)c.halt=true}}
  if(c.halt)go=0;
  // People in front of it
  if(go>3)for(const p of [...Crowd.a])if(p.up){const x=p.x-c.x,z=p.z-c.z,al=x*Math.sin(c.a)+z*Math.cos(c.a),la=Math.abs(x*Math.cos(c.a)-z*Math.sin(c.a));if(la<1.3&&al>0&&al<14&&Math.abs(p.y-c.y)<2)go=Math.min(go,Math.max(0,(al-4)*1.5))}
  roll(c,q,go,dt);for(const o of cars)if(o!==c)apart(c,o);if(v)bump(c,v,dt);
  if(!chase&&Math.abs(c.v)<2.5&&(far<30||c.halt||c.left<7&&far<140)&&!(v&&pace()>4))out(c);show(c)
 }
 function apart(c,o){if(c.men)return;const x=c.x-o.x,z=c.z-o.z,k=Math.hypot(x,z);if(k<3.2&&k>.01){c.x+=x/k*(3.2-k)*.4;c.z+=z/k*(3.2-k)*.4}}
 /* ---- taken away ---- */
 function bust(){
  busy=true;const car=driving();Snd.play('lose');n=0;box=0;draw();
  UI.fade(async()=>{try{clear();const s=Rebuild.nearestStreet(P.x+rnd(-260,260),P.z+rnd(-260,260));if(car)Driver.leave(false);if(s)await Rebuild.start(0,[s[0],s[1],s[2],0,P.yaw]);UI.toast('Let go with a warning',pick(['The desk sergeant gave you a transit map and a long look.','You spent an hour under a poster about responsible parking.','You explained yourself. It took a while.']),5)}finally{busy=false}},car?'Pulled over':'Under arrest',.8)
 }
 /* ---- every frame ---- */
 function update(dt,active){
  if(!ready)init();budget=2;ct-=dt;safe-=dt;if(slow>0&&(slow-=dt)<=0){const w=Hero.boost.walk/.4;Math.abs(w-1)<.01?delete Hero.boost.walk:Hero.boost.walk=w}
  if(!active||busy)return;
  if(!n&&!men.length&&!cars.length)return;
  if(n){
   age+=dt;send-=dt;const seen=observe(dt),want=Math.min(8,n+(n>=4?Math.floor((extra+=dt)/20):extra=0));
   if(send<=0&&(!met||seen)&&cars.filter(c=>!c.bye&&!c.dead).length<want)send=spawn()?3.2:1;
   if(seen){t=0;met=true}else if(met||age>20)t+=dt*(Hero.inside()?2.2:1);
   if(t>=need()){calm('You lost them',Hero.inside()?'They don’t take the train.':'Out of sight. Radio quiet.')}
   else{escalate(dt);const held=pace()<(driving()?1.2:.65)&&men.some(o=>o.up&&!o.bye&&o.los&&dist(o,P)<(driving()?4.2:2.2));box=held?box+dt:0;if(box>3){bust();return}
    let near=1e9;for(const c of cars)if(!c.bye&&!c.men)near=Math.min(near,dist(c,P));if((siren-=dt)<0&&near<170){siren=.42;note=note===640?860:640;Snd.tone(note,.4,{v:.07*(1-near/170),type:'triangle'})}}
   draw()
  }
  for(const c of [...cars])if(cars.includes(c))drive(c,dt);for(const o of [...men])if(men.includes(o))man(o,dt)
 }
 Walkways.traffic.push(add=>{for(const c of cars)add(c.x,c.z,Math.sin(c.a)*c.v,Math.cos(c.a)*c.v)});
 return {men,cars,crime,clear,calm,update,spawn:()=>spawn(),get n(){return n},get stage(){return stage},get on(){return on},set on(v){on=v;if(!v)clear()},set(k){if(k>n){ct=0;crime(k-n,'Dev mode')}else if(!k)clear();else{n=k;draw()}}}
})();
