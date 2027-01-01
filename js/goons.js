/* goons.js: what each kind of goon can do on the 1:1 map, which of them come at
   which level, and the crews that hang about on corners. events.js walks them,
   lets them swing and throw, and runs the fights.

   Delay Phantom     appears somewhere else, and its orbs slow you down
   Repo Man          throws a tow hook: jump the line or dodge it
   Red Light Camera  aims, then flashes. Standing still is no violation
   Riot Plate        the plate stops most of it. Get behind, or break it
   Tow Crew          pistols, pumps and rifles. The red line means they are aiming

   A crew on a corner hasn't seen you yet (e.unaware). sneak.js decides when they
   do. They guard a lockbox, which can be taken without waking anybody. */
'use strict';
const Goons=(()=>{
 const P=Game.P,K=Police.kit,EV=Events,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),now=()=>U.time.value,level=()=>Skills.me();
 const HAND={crewp:.18,crews:.22,crewr:.16},flat=V3();
 /* Who may come. The first game counted stamps, here it is the XP level. */
 function pool(train){
  const n=level(),a=['cone','boot','pigeon','ticket',n>6?'fan':'cone'],hard=n>12||s8().act>=2;
  if(!train)a.push(n>10?'honker':'boot');if(n>10)a.push('ghost');
  if(Arms.mine().length&&n>=5){a.push('crewb');if(!train)a.push('crewp',n>8?'crews':'crewp');if(!train&&n>14)a.push('crewr')}
  if(hard)a.push(...train?['plate']:['hook','drone']);if(n>14||s8().act>=3)a.push('plate');return a
 }
 /* ---- lines: where a hook or a gun points ---- */
 const lines=[],unit=new T3.BoxGeometry(1,1,1).translate(0,0,.5);let used=0;
 function line(a,b,c,w=.02){
  let m=lines[used];if(!m){m=new T3.Mesh(unit,new T3.MeshBasicMaterial({transparent:true,opacity:.75,toneMapped:false}));m.frustumCulled=false;m.name='Aim';W.scene.add(m);lines.push(m)}used++;
  m.visible=true;m.material.color.set(c);m.position.copy(a);m.lookAt(b);m.scale.set(w,w,a.distanceTo(b))
 }
 const from=(e,y=1.38)=>V3(e.x+Math.sin(e.a)*.7,e.y+y+(e.D.fly||0)*.75,e.z+Math.cos(e.a)*.7),me=(y=1.1)=>V3(P.x,P.y+y*Hero.size,P.z);
 function clear(a,b){const d=b.clone().sub(a),l=d.length();return l<.6||Guns.wall(a,d.divideScalar(l),l)>l-.5}
 const sees=(e,every=.15)=>{if((e.lk=(e.lk||0)-(e.dt||.016))<0){e.lk=every;e.los=clear(from(e),me())}return e.los};
 const turn=(e,dt,k=8)=>{e.a+=angDiff(e.a,Math.atan2(P.x-e.x,P.z-e.z))*Math.min(1,dt*k)};
 const still=(e,dt)=>{e.v=damp(e.v,0,9,dt)};
 function go(e,q,sp,dt,face){const r=K.walk(e,q,sp,dt);if(face)turn(e,dt);else e.a+=angDiff(e.a,r.a)*Math.min(1,dt*8)}
 /* Keep about `want` metres away, sidling. */
 function hold(e,want,dt,d){
  const sp=Math.min(e.D.spd*1.9,6);if(d>want+1||!sees(e))go(e,P,sp,dt);
  else if(d<want-2.5)go(e,{x:e.x*2-P.x,z:e.z*2-P.z,near:1},sp*.7,dt,1);
  else{const a=Math.atan2(e.x-P.x,e.z-P.z)+e.side*.5;go(e,{x:P.x+Math.sin(a)*want,z:P.z+Math.cos(a)*want,near:1},sp*.35,dt,1)}
 }
 const hurtBy=(n,v,car=6)=>{const was=Game.save.hp;if(v)CarCrash.harm(v,car);else Hero.hurt(n*Skills.foe(level()).damage);return Game.save.hp<was};
 /* ---- what they do. True: that was this goon's turn. ---- */
 const ACT={
  ghost(e,dt,d){
   e.tp=(e.tp??rnd(2,4))-dt;if(e.tp>0)return false;e.tp=rnd(3,5.5);const puff=()=>FX8.emit(18,V3(e.x,e.y+1,e.z),{c:'#b48aff',sp:3,life:.6,s:.08,g:0});
   if(e.car){puff();e.u=clamp(e.u+(Math.random()<.5?-1:1)*3,-6,6);puff();return false}
   for(let i=0;i<8;i++){const a=rnd(0,TAU),q=rnd(2.4,4.6),x=P.x+Math.sin(a)*q,z=P.z+Math.cos(a)*q,g=Rebuild.ground(x,z,P.y+.1,0);if(!g||Math.abs(g.h-P.y)>1||collide({x,y:g.h+.6,z},.45))continue;puff();e.x=x;e.z=z;e.y=g.h;e.cd=.5;e.shot=rnd(.6,1.2);puff();Snd.play('zap');break}
   return false
  },
  hook(e,dt,d,v){
   if(e.wind>0){
    turn(e,dt,2.5);still(e,dt);const a=from(e,1.05),b=a.clone().add(V3(Math.sin(e.a)*12,0,Math.cos(e.a)*12));line(a,b,'#ffb020',.05);
    if((e.wind-=dt)>0)return true;
    Snd.play('zap');e.hk=rnd(4,6);e.out={t:.28,b};const x=P.x-e.x,z=P.z-e.z,al=x*Math.sin(e.a)+z*Math.cos(e.a),la=Math.abs(x*Math.cos(e.a)-z*Math.sin(e.a));
    if(al>0&&al<12&&la<(v?1.4:.6)&&Math.abs(P.y-Hero.floor)<.7&&!Hero.dashing&&clear(a,me(.9))&&hurtBy(7,v,10)){if(!v)Hero.lunge(-x,-z,Math.min(17,al*4),.26);UI.toast('HOOKED','He tows you in. Jump the line or dodge it.',1.6)}
    return true
   }
   if(e.out&&(e.out.t-=dt)>0)line(from(e,1.05),e.out.b,'#c8ccd0',.06);
   e.hk=(e.hk??rnd(1.5,3))-dt;if(e.hk<0&&d>3&&d<11&&sees(e)){e.wind=.75;Snd.play('alarm');return true}return false
  },
  drone(e,dt,d,v){
   const a=from(e,.5);if(e.wind>0){
    turn(e,dt,6);still(e,dt);line(a,me(1),'#ff2a1a',.03);if((e.wind-=dt)>0)return true;
    e.hk=rnd(2.2,3.6);Snd.play('shutter');FX8.emit(14,a,{c:'#ffffff',sp:3,life:.25,s:.2,g:0});
    if(!sees(e,-1))return true;const pace=v?Math.abs(v.v):Math.hypot(P.kx,P.kz);if(pace<.7){Game.popW(V3(P.x,P.y+2,P.z),'No violation','#9be08a');return true}
    if(hurtBy(e.D.dmg,v,5)){const c=Math.min(5,Ride.cash);if(c>0)Ride.pay(c);UI.toast('Ran a red light'+(c?': −$'+c:''),'It only counts if you move. Stand still when it aims.',1.8)}return true
   }
   e.hk=(e.hk??rnd(1,2))-dt;if(e.hk<0&&d<15&&sees(e)){e.wind=.95;Snd.tone(980,.1,{v:.1});return true}hold(e,6.5,dt,d);return true
  },
  plate(e,dt,d,v){
   if(e.rush>0){e.rush-=dt;const q={x:e.x+Math.sin(e.a)*8,z:e.z+Math.cos(e.a)*8,near:1};go(e,q,7.2,dt);if(d<1.5&&!e.bump){e.bump=1;if(hurtBy(e.D.dmg,v,12)&&!v){const l=d||1;P.kx+=(P.x-e.x)/l*9;P.kz+=(P.z-e.z)/l*9;Game.shake(.4)}}return true}
   if(e.wind>0){turn(e,dt,5);still(e,dt);if((e.wind-=dt)<=0){e.rush=.95;e.bump=0;Snd.play('roar')}return true}
   e.hk=(e.hk??rnd(2,4))-dt;if(e.hk<0&&d>3.5&&d<11&&sees(e)){e.hk=rnd(5,8);e.wind=.6;Snd.play('alarm');return true}return false
  }
 };
 /* Anybody with a gun. */
 function shooter(e,dt,d,v){
  const D=e.D,[n,gap,pel=1,sp=.035]=D.shots;
  if(e.burst>0){turn(e,dt,4);still(e,dt);if((e.bt-=dt)<=0){e.bt=gap;e.burst--;for(let i=0;i<pel;i++)shot(e,sp,v,!i);if(!e.burst)e.cdg=rnd(...D.gcd)}return true}
  if(e.wind>0){turn(e,dt,5);still(e,dt);const a=from(e);line(a,me(),'#ff2a1a',.018);if((e.wind-=dt)<=0){if(sees(e,-1)){e.burst=n;e.bt=0}else e.cdg=.4}return true}
  e.cdg=(e.cdg??rnd(.6,1.6))-dt;if(e.cdg<0&&d<Math.min(34,D.want*2.6)&&sees(e)){e.wind=D.aim;return true}
  if(d<1.3)return false;hold(e,D.want,dt,d);return true
 }
 let safe=0;
 function shot(e,sp,v,loud){
  const o=from(e),pace=v?Math.abs(v.v):Math.hypot(P.kx,P.kz),k=sp+pace*.005,d=me(v?.85:1.15).sub(o).normalize();d.x+=rnd(-k,k);d.y+=rnd(-k,k)*.5;d.z+=rnd(-k,k);d.normalize();
  const wall=Guns.wall(o,d,60);let h=null;if(v){const l=dist(e,P);if(Math.abs((P.x-o.x)*d.z-(P.z-o.z)*d.x)<1.1&&wall>l-3)h={t:l}}else h=Hit.one(o,d,wall,{kind:'me',q:{a:P.yaw+Math.PI},x:P.x,y:P.y,z:P.z,s:Hero.size},null);
  Guns.streak(o,o.clone().addScaledVector(d,h?h.t:Math.min(wall,50)),e.D.gun,!h&&wall<50);FX8.emit(3,o,{c:'#ffe08a',sp:1.5,life:.08,s:.09,g:0});if(loud){Arms.noise(e.D.gun);Crowd.alarm(e.x,e.z,40,1)}
  if(!h||e.D.shots[2]===undefined&&now()<safe)return;safe=now()+.12;hurtBy(e.D.dmg*.8*(h.part==='head'?1.5:/Leg/.test(h.part||'')?.7:1)/(e.D.shots[2]?2:1),v,6)
 }
 /* Called by events.js when a goon has no swing under way. */
 function act(e,dt,d,v){
  e.dt=dt;
  if(e.air!==undefined){e.up_=(e.up_||0)+e.air*dt;e.air-=Phys.g*dt;if(e.up_<=0){e.up_=0;delete e.air}}
  if(Math.abs(e.kvx||0)+Math.abs(e.kvz||0)>.2){const n={x:e.x+e.kvx*dt,z:e.z+e.kvz*dt,y:e.y+.6};collide(n,.35);const g=Rebuild.ground(n.x,n.z,e.y,0);if(g&&Math.abs(g.h-e.y)<.8){e.x=n.x;e.z=n.z;e.y=g.h}const k=Math.exp(-4*dt);e.kvx*=k;e.kvz*=k}
  if(e.stun>0){e.stun-=dt;e.wind=e.burst=e.rush=0;still(e,dt);return true}
  if(Hero.down)return false;
  if(Police.hook.veil?.()){e.wind=e.burst=0;still(e,dt);e.a+=Math.sin(now()*2+e.seed)*dt*2;return true}
  const f=ACT[e.k]||(e.D.gun&&!e.car?shooter:null);return f&&(!e.car||e.k==='ghost')?f(e,dt,d,v):false
 }
 /* How much of a hit gets through. */
 function guard(e,h,n){
  if(e.k!=='plate'||e.cracked||e.stun>0||e.wind>0||h.burn)return n;
  const f=Math.cos(Math.atan2(P.x-e.x,P.z-e.z)-e.a);if(f<.55)return n;
  if(!(e.tk>now())){e.tk=now()+1;Game.popW(V3(e.x,e.y+2.3,e.z),'BLOCKED','#ffcf3a');Snd.play('bat');if(!Goons.told){Goons.told=1;UI.toast('The plate stops it','Get behind him, or hit him while he winds up.',3.4)}}return n*.22
 }
 /* Something thrown got the player. */
 function landed(s){
  if(s.k==='ghost'){Game.slow=2.2;Quests.wear();UI.toast('DELAYED!','You’re moving in slow motion.',1.4)}
  if(s.k==='ticket'){const c=Math.min(4,Ride.cash);if(c>0){Ride.pay(c);UI.toast(`Ticketed! −$${c}`,'Block the paper or smack it down.',1.3)}}
 }
 /* Is something about to hit the player? For dodges. */
 const threat=()=>EV.goons.some(e=>e.up&&(e.hit>0&&dist(e,P)<3||e.wind>0&&e.wind<.5||e.rush>0||e.burst>0))||EV.flying.some(s=>!s.back&&Math.hypot(s.m.position.x-P.x,s.m.position.z-P.z)<5)||Combat.on&&Combat.list.some(e=>!e.dead&&(e.st==='wind'||e.st==='charge')&&Math.hypot(e.m.position.x-P.x,e.m.position.z-P.z)<9)||Trouble.L.some(e=>e.phase==='you'&&dist(e.a,P)<3);
 /* Everybody who is after the player right now, within r metres. */
 const foes=(r=14)=>[...EV.goons.filter(e=>e.up),...FriendKit.goons(),...Police.men.filter(o=>o.up&&o.los&&!o.bye),...Trouble.L.filter(e=>e.phase==='you'&&e.a.up).map(e=>e.a)].filter(q=>dist(q,P)<r);

 /* ==== crews on corners ==== */
 const Crews=(()=>{
  const L=[];let t=rnd(50,90),busy=false;
  const all=()=>L.flatMap(c=>c.a);
  /* known: somebody told the player about it, so it is on the map, with more in the box. */
  function spawn(o={}){
   if(busy)return;busy=true;
   EV.seek({lo:o.near?18:55,hi:o.near?60:150,near:o.near,w:1.1,room:.6},q=>{
    busy=false;if(!q){if(o.near)UI.toast('No room for them here','Try another street.',2);return}
    const n=level(),tow=Arms.mine().length&&n>=5&&Math.random()<.45,who=o.list||(tow?['crewb','crewp',n>8?'crews':'crewb']:Array.from({length:n>8?3:2},()=>pick(pool().filter(k=>!/^crew/.test(k))))),c={x:q.x,y:q.y,z:q.z,a:[],q,known:!!o.known,st:q.st,tow};
    const g=new GB();g.bx(0,0,0,.5,.34,.34,'#3a4650');g.box(0,.34,0,.52,.04,.36,'#ffb020');g.box(0,.2,.18,.1,.1,.02,'#d8dce0');c.m=g.mesh();c.m.name='Lockbox';c.m.position.set(q.x,q.y+.02,q.z);c.m.rotation.y=q.out;W.scene.add(c.m);
    who.forEach((k,i)=>{const a=rnd(0,TAU),l=(i%2?1:-1)*(1.15+(i>>1)*1.2),x=q.x+Math.sin(q.a)*l,z=q.z+Math.cos(q.a)*l,y=Rebuild.ground(x,z,q.y,0)?.h??q.y;if(collide({x,y:y+.6,z},.3))return;const e=EV.goon(k,x,y,z,{apart:1,unaware:1,aw:0,crew:c});e.a=e.home=a+Math.PI/2+rnd(-.5,.5);e.bar.visible=false;c.a.push(e)});
    if(!c.a.length){disposeTree(c.m);return}L.push(c);if(o.near)UI.toast('A crew on the corner','They haven’t seen you.',2.4);o.then?.(c)
   })
  }
  const drop=c=>{const i=L.indexOf(c);if(i>=0)L.splice(i,1);for(const e of c.a)disposeTree(e.m);if(c.m)disposeTree(c.m)};
  /* They know. From here on it is a fight like any other. */
  function alert(c,why){
   if(c.hot)return;c.hot=1;const A=c.a.splice(0);if(!A.some(e=>e.up)){EV.goons.push(...A);return}
   for(const e of A){if(e.up){e.unaware=0;e.aw=1}EV.goons.push(e)}Snd.play('alarm');const e=A.find(e=>e.up);Game.popW(V3(e.x,e.y+e.D.h+.5,e.z),'!','#ff5a3a');
   UI.toast(why||'They saw you',c.tow?'The Tow Crew doesn’t like visitors.':'So much for quiet.',2.2);
   if(!EV.fight)EV.start([],{max:9,win(){Ride.earn(4+(level()/4|0),'Corner’s clear');Snd.play('crowd')}})
  }
  function take(c){
   const quiet=c.a.some(e=>e.up),n=Math.round((12+level()*2)*(c.known?2:1));disposeTree(c.m);c.m=null;Ride.earn(n,'',true);Snd.play('coin');
   if(quiet)Skills.gain('sn',20+level());UI.toast('Lockbox: $'+n,quiet?'Right from under their noses.':'They won’t be needing it.',3)
  }
  const box=()=>L.find(c=>c.m&&dist(c,P)<1.7&&Math.abs(c.y-P.y)<1.5);
  function idle(e,dt){
   const T=now(),Q=e.Q;e.a+=angDiff(e.a,e.aw>.3?Math.atan2(P.x-e.x,P.z-e.z):e.home+Math.sin(T*.35+e.seed)*.9)*Math.min(1,dt*(e.aw>.3?2.5:1.2));
   Q.walk?.(0,0);(Q.arms||[]).forEach((l,i)=>l.rotation.x=Math.sin(T*1.4+e.seed+i)*.12);(Q.wings||[]).forEach((l,i)=>l.rotation.z=Math.sin(T*17+e.seed)*.8*(i?-1:1));
   e.m.position.set(e.x,e.y+.02+(e.D.fly?e.D.fly*.75+Math.sin(T*3+e.seed)*.1:0),e.z);e.m.rotation.set(0,e.a,0)
  }
  function update(dt){
   if(EV.may('crews')&&!Dev.fly&&(t-=dt)<0){t=rnd(70,140);if(L.length<2&&EV.calm()&&Rebuild.mode()!=='freecam')spawn()}
   for(const c of[...L]){
    if(dist(c,P)>230||Rebuild.flight&&dist(c,P)>160){drop(c);continue}
    const live=Rebuild.mode()==='on foot'||Driver.on;
    for(const e of[...c.a]){
     if(!e.up){EV.brain(e,dt,null);if(!e.m.parent)c.a.splice(c.a.indexOf(e),1);continue}
     if(e.burn||e.bleed){alert(c);break}
     idle(e,dt);if(!live||Hero.down)continue;Sneak.notice(e,dt);if(e.aw>=1){alert(c);break}
    }
    if(!c.a.length&&!c.hot&&!c.won){c.won=1;if(!c.hot){Ride.earn(4+(level()/4|0),'Corner’s clear');Skills.award(10)}}
    if(!c.a.length&&!c.m)L.splice(L.indexOf(c),1)
   }
  }
  /* Somebody was hit. A quiet kill only makes the others look round. */
  function heard(e,down,quiet){const c=e.crew;if(!c||c.hot)return;if(!down||!quiet)alert(c,down?'That was loud':'They felt that');else for(const o of c.a)if(o!==e&&o.up)o.aw=Math.min(.85,(o.aw||0)+(Math.cos(Math.atan2(e.x-o.x,e.z-o.z)-o.a)>.3?.8:.25))}
  const noise=r=>{for(const c of[...L])if(!c.hot&&c.a.length&&dist(c,P)<r)alert(c,'They heard the shot')};
  EV.parts.push({k:'crews',update,off(k){if(k==='crews')for(const c of[...L])if(!c.hot)drop(c)},clear(){busy=false;for(const c of[...L])drop(c)},
   hand(){const c=box();return c?['Take the lockbox',()=>take(c)]:null},
   pins:()=>L.filter(c=>c.known&&(c.a.length||c.m)).map(c=>({name:'A crew and a lockbox',lines:['On '+c.st+', or so the story goes'],x:c.x,z:c.z}))});
  return {L,all,spawn,alert,heard,noise,drop}
 })();
 /* How far a shot carries. A suppressor leaves a click that somebody close by still hears, until Muffler. */
 const loud=w=>!Guns.hook.silent?.(w)?55:GunParts.has(w,'quiet')&&!(Skills.has('sn',2,3)&&/handgun|smg/.test(Guns.kind(w)))?14:0;
 function init(){
  Guns.people.push(Crews.all);const f=Crowd.excuse;Crowd.excuse=(k,...v)=>f?.(k,...v)||k==='shot'&&Crews.L.some(c=>dist(c,P)<60);
  Guns.on('shot',e=>{const r=loud(e.gun);if(r)Crews.noise(r)});
  if(typeof DevUI!=='undefined')DevUI.add('you',function(){const N={cone:'Cone-Head',boot:'Boot Crab',pigeon:'Pigeon',honker:'Road Rager',ghost:'Phantom',ticket:'Ticket Bandit',fan:'Fan',hook:'Repo Man',drone:'Red Light Camera',plate:'Riot Plate',crewp:'Tow pistol',crewb:'Hook Man',crews:'Tow pump',crewr:'Tow rifle'};
   return this.h('Goons','one of them, right here')+this.seg(Object.keys(N).map(k=>this.b(N[k],()=>{this.close();EV.start([k],{max:4})})))+this.seg([this.b('Ambush',()=>{this.close();EV.Ambush.street()}),this.b('A crew on a corner',()=>{this.close();Crews.spawn({near:1})})])})
 }
 /* Lines are laid afresh each frame by whoever points at something. */
 function update(){for(let i=used;i<lines.length;i++)lines[i].visible=false;used=0}
 return {loud,pool,act,guard,landed,threat,foes,Crews,clear,init,update,told:0}
})();
