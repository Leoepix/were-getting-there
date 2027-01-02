/* events.js: random events in the 1:1 city, brought over from the original game
   with their words, odds and rewards. Parties and car meets are in
   events-party.js, disasters in disasters-city.js, knives, shooters and
   pickpockets in trouble.js. See docs/events.md.

   LEVEL below is the only place that says from which XP level each one starts.

   At any time there is at most one neighbour in trouble, one street scene, one
   fight and one mission (something with a clock), and up to five orange marks.
   People in a scene are Crowd's own (held, keep), goons are listed in
   Guns.people, so every weapon works on them. */
'use strict';
const Events=(()=>{
 const P=Game.P,K=Police.kit,LEVEL={neighbors:1,scenes:1,traffic:1,parties:1,meets:1,marks:2,disasters:2,ambush:3,trains:3,leak:5,meter:5,chrome:10,crews:4};
 const NAMES={neighbors:'Neighbors in trouble',scenes:'Crimes to photograph',marks:'Orange marks',parties:'Parties and raves',meets:'Car meets',ambush:'Goon ambushes',trains:'Fights on trains',crews:'Crews on corners',traffic:'Fed-up drivers and daredevils',disasters:'Natural disasters'};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),now=()=>U.time.value,mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const driving=()=>typeof Driver!=='undefined'&&Driver.on||null,pace=()=>{const v=driving();return v?Math.abs(v.v):Math.hypot(P.kx||0,P.kz||0)};
 const mend=n=>Hero.heal(Game.save.hp+n);
 const parts=[];let ready=false,bar,ask,shown='',said='';
 /* ---- what is switched on, and what is saved ---- */
 const FRESH=()=>({off:{},rate:'occasional',survived:{},n:0,stood:0,tips:0,best:0});
 const flags=v=>{const o={};if(v&&typeof v==='object')for(const k in NAMES)if(v[k])o[k]=1;return o},count=(v,m=1e9)=>Number.isFinite(v)?clamp(Math.round(v),0,m):0;
 Ride.FIELDS.events=v=>{const o=FRESH();if(!v||typeof v!=='object')return o;o.off=flags(v.off);if(['off','occasional','frequent'].includes(v.rate))o.rate=v.rate;for(const k in v.survived||{})if(count(v.survived[k]))o.survived[k]=count(v.survived[k]);for(const k of['n','stood','tips','best'])o[k]=count(v[k]);return o};
 const S=()=>Game.save.events??=FRESH(),level=()=>Skills.me(),may=k=>!S().off[k]&&level()>=(LEVEL[k]||1);
 function toggle(k){const o=S().off;if(o[k])delete o[k];else{o[k]=1;for(const p of parts)p.off?.(k)}Ride.store()}
 /* A quest, job, race, boss or heist is on. */
 const busy=()=>typeof FriendQuests!=='undefined'&&(FriendQuests.busy()||Bosses.on||Depths.on)||Combat.on||Story.frozen();
 /* Nothing else going on: the moment for something new. */
 const calm=()=>!fight&&!mission&&!busy()&&!Police.n&&!Trouble.L.length&&!Trouble.thief&&!Hero.down&&!Hero.inside()&&!Rebuild.flight&&!(typeof Disasters!=='undefined'&&Disasters.current);
 /* ---- somewhere on a sidewalk ----
    seek({lo,hi},f) looks for a clear place lo to hi metres away, a few milliseconds a frame, and calls f with it, or with null. */
 const looks=[];let seeking=null;
 const loaded=(x,z)=>Rebuild.tiles.has(tkey(Math.floor(x/128),Math.floor(z/128)));
 function seek(o,f){
  const near=Walkways.near(P.x,P.z,o.hi).filter(r=>!r.foot&&r.name&&r.len>(o.len||34)&&(!o.kerb||r.kerb<=o.kerb));looks.push({o,f,L:o.near?near.sort((a,b)=>mid(a)-mid(b)):mix(near),n:0,late:0})
 }
 const mid=r=>{const q=Walkways.on(r,r.len/2);return Math.hypot(q[0]-P.x,q[1]-P.z)};
 function place(o,w){
  const e=Math.min(o.end||3,(w.s1-w.s0)/2-1),s=rnd(w.s0+e,w.s1-e),q=Walkways.spot(w,s,o.f??.8,{});if(o.w&&q.w<o.w&&!verge(w,s,q,o.w))return null;const d=dist(q,P);
  if(d<o.lo||d>o.hi||!loaded(q.x,q.z)||d<45&&!o.near&&inView(q.x,q.z,1)||o.ok&&!o.ok(q))return null;
  const at={x:q.x,y:q.y,z:q.z};if(o.middle){const m=Walkways.on(w.r,s);at.x=m[0];at.z=m[1];at.y=Rebuild.ground(at.x,at.z,q.y,0)?.h;if(at.y===undefined||Math.abs(at.y-q.y)>.8)return null}
  else if(Walkways.road(q.x,q.z))return null;
  if(collide({x:at.x,y:at.y+.6,z:at.z},o.room||.7)||Quests.list.some(k=>k.spot&&dist(k.spot,at)<9))return null;
  return Object.assign(at,{w,s,r:w.r,a:q.a,nx:q.nx,nz:q.nz,W:q.w,out:Math.atan2(-q.nx,-q.nz),st:street(w.r.name),hood:hoodAt(at.x,at.z).n||'Philadelphia'})
 }
 /* A sidewalk too narrow for a scene, as in most suburbs: half of it goes on the grass beside it, where that is open and level. */
 function verge(w,s,q,W){
  const e=Walkways.spot(w,s,0,{});for(const u of[W,W/2]){const x=e.x+e.nx*u,z=e.z+e.nz*u,g=Rebuild.ground(x,z,q.y,0);if(!g||Math.abs(g.h-q.y)>.35||Walkways.road(x,z)||Rebuild.indoors(x,z,g.h)||collide({x,y:g.h+.6,z},.3))return false;q.x=x;q.z=z;q.y=g.h}
  q.w=W;return true
 }
 /* On the roadway m metres from the kerb beside q. Measured here, because r.kerb can be the other side's. */
 function curb(q,m){for(let d=.25;d<9;d+=.25)if(Walkways.road(q.x-q.nx*d,q.z-q.nz*d)){d+=m;const x=q.x-q.nx*d,z=q.z-q.nz*d;return Walkways.road(x,z)?{x,z,y:Rebuild.ground(x,z,q.y,0)?.h}:null}return null}
 const street=n=>/[a-z]/.test(n)?n:n.toLowerCase().replace(/(^|[\s-])\w/g,c=>c.toUpperCase());
 function search(){
  const j=looks[0];if(!j)return;const t=performance.now();
  while(performance.now()-t<3){
   const r=j.L[j.n];if(!r||j.n>90){looks.shift();j.f(null);return}
   if(!Walkways.build(r,2)){if(++j.late>120){j.n++;j.late=0}continue}j.n++;j.late=0;
   for(let i=0;i<4;i++){const w=pick(r.sides.filter(w=>w.s1-w.s0>8));if(!w)break;const q=place(j.o,w);if(q){looks.shift();j.f(q);return}}
  }
 }
 /* ---- people who belong to a scene ---- */
 function folk(x,y,z,a,o={}){const p=Crowd.person(o.v??Math.floor(Math.random()*Crowd.LOOK),x,y,z,{held:1,keep:1,mode:'stand',f0:1,a,home:a,ev:1,...o});path(p);return p}
 /* The sidewalk they stand on or by: whoever is knocked down or scared needs one to go on along. How far off it is. */
 function path(p){let l=1e9;for(const r of Walkways.near(p.x,p.z,40))for(const w of r.sides||[]){const s=Walkways.where(w,p.x,p.z),q=Walkways.spot(w,s,.5,{}),d=dist(q,p);if(d<l&&Math.abs(q.y-p.y)<2){l=d;p.way=w;p.s=s}}return l}
 const here=p=>Crowd.a.includes(p);
 /* Somebody with clothes of their own. Their mesh is ours to move. */
 function actor(x,y,z,a,o={}){
  const w={...whois({plain:1,...o}),...(o.w||{})},m=kitFriend({h:w.h||1,w,look:o.look,hand:o.hand});m.name='Event';W.scene.add(m);const p=folk(x,y,z,a,{w,mesh:m,gv:0});p.sc=w.h||1;stand(p);return p
 }
 function stand(p){const m=p.mesh;if(!m)return;m.visible=p.up;m.position.set(p.x,p.y+.02+(p.lie?.16:p.low||0),p.z);m.rotation.set(p.lie?-Math.PI/2:0,p.a,0,'YXZ'); // lie: on their back, head away from where they face
  m.userData.walk(clamp((p.v||0)/3.2,0,1.6),p.arm||0)}
 function go(p,q,sp,dt,stop=.3){const d=dist(p,q);p.turn??=0;p.side??=1;p.v??=0;const r=K.walk(p,q,d>stop?sp:0,dt);if(d>stop)p.a+=angDiff(p.a,r.a)*Math.min(1,dt*8);return d}
 const face=(p,q,dt)=>{p.a+=angDiff(p.a,Math.atan2(q.x-p.x,q.z-p.z))*Math.min(1,dt*5);p.v=damp(p.v||0,0,8,dt)};
 const shout=(p,t,c='#fff')=>{if(p&&here(p))Crowd.talk(p,t,c)};
 /* They go on with their day, or run. */
 function release(p,from){
  if(!here(p))return;if(p.mesh){const {x,y,z,a}=p;disposeTree(p.mesh);Crowd.drop(p);p=folk(x,y,z,a)}
  if(path(p)>25){Crowd.drop(p);return}p.ev=p.keep=0;p.held=false;p.code=undefined;p.mode='walk';p.l=null;p.gv=0;if(from)Crowd.scare(p,from)
 }
 function gone(p){if(p.mesh){disposeTree(p.mesh);p.mesh=null}if(here(p))Crowd.drop(p)}
 /* A crowd having a good time where they stand. k is how lively, beat the song's pace. */
 function dance(L,k=1,beat=6){const t=now();for(let i=0;i<L.length;i++){const p=L[i];if(!p.up)continue;p.y=p.y0+Math.abs(Math.sin(t*beat*.5+i*1.7))*.1*k;p.a=p.home+Math.sin(t*1.3+i)*.3*k;p.code=i%4===0?60+.35*k:i%4===1?90+.45*k:i%4===2?.5*k:90+.15*k}}
 function rows(L){for(const p of L)p.y0=p.y;return L}
 /* ---- goons ---- */
 let fight=null,since=-99,serial=0;const goons=[],flying=[],SPEED=1.9,TOP=1.35;
 EN.suspect??={...EN.fan,name:'Angry Suspect',hp:46,spd:2.3,dmg:8,cash:6,h:1.85,mk(o){const m=kitFriend({h:1,w:{...whois({plain:1,body:'m',seed:serial*31}),shirt:'#2b2f38',pants:'#22252c',long:true,top:'beanie',x:['hood']}});o.body=m;o.walk=m.userData.walk;return [m]}};
 function goon(k,x,y,z,o={}){
  const D=EN[k],Q={},m=new T3.Group();m.name='Goon';for(const p of D.mk(Q))m.add(p);m.position.set(x,y,z);W.scene.add(m);const f=Skills.foe(level());
  const e={goon:1,boss:1,k,D,Q,m,x,y,z,a:Math.atan2(P.x-x,P.z-z),i:'g'+ ++serial,hp:D.hp*f.hp,max:D.hp*f.hp,up:true,level:level(),sc:Math.max(.75,D.h/1.82),hull:Guns.hull(k),get hy(){return m.position.y},jolt:0,v:0,turn:0,side:Math.random()<.5?1:-1,t:0,hit:0,cd:rnd(.4,1.2),shot:rnd(1,3),seed:rnd(0,9),...o,
   /* Off their feet: pushed, thrown up a little, and no use for t seconds. */
   toss(t,d,f,up){if(e.hp<=0)return;const l=Math.hypot(d.x,d.z)||1;e.stun=Math.max(e.stun||0,t);e.hit=0;if(e.car)return;e.kvx=d.x/l*f*1.4;e.kvz=d.z/l*f*1.4;if(up>0)e.air=up*1.3},
   struck(h){let n=h.dmg*(h.part==='head'?2:/Arm|Leg/.test(h.part)?.7:1);if(e.hp<=0)return;n=Goons.guard(e,h,n);e.hp-=n;e.jolt=1;h.dmg=n;since=now();if(!h.burn){Snd.play('hit');FX8.emit(6,V3(e.x,e.y+D.h*.6,e.z),{c:'#ffd27a',sp:3,life:.3,s:.05,g:9})}Game.popW(V3(e.x,e.y+D.h+.2,e.z),String(Math.round(n)),h.part==='head'?'#ffd23f':'#fff');
    if(e.hp<=0){e.up=false;e.t=0;e.kx=h.d?.x||0;e.kz=h.d?.z||0;Snd.play('pop');FX8.emit(16,V3(e.x,e.y+D.h*.5,e.z),{c:'#c9ced4',sp:4,life:.7,s:.08,g:9});Ride.earn(D.cash*(s8().lt.includes('toll')?1.5:1),'',true);Skills.award(3)}else if(e.hp<e.max*.5&&!e.cd)e.cd=.4}};
  const b=new GB(),c=new GB();b.box(0,0,0,.62,.075,.02,'#160c0c');c.box(.29,0,.012,.58,.05,.02,'#ff5a3a',{glow:1.5});e.bar=new T3.Group();e.fill=c.mesh(MAT.vc,false);e.fill.position.x=-.29;e.bar.add(b.mesh(MAT.vc,false),e.fill);e.bar.position.y=D.h+.28+(D.fly||0)*.2;m.add(e.bar);
  if(!o.apart)goons.push(e);FX8.emit(10,V3(x,y+.8,z),{c:'#9aa0a8',sp:3,life:.5,s:.07,g:3});Snd.play(k==='pigeon'?'coo':k==='honker'?'honk':'pop');return e
 }
 /* list: who comes, o.max at once, o.at where, o.win and o.lose. ride: in this car, see boarded() */
 function start(list,o={}){
  if(fight)return false;fight={queue:list.slice(),max:3,t:.2,n:list.length,x:P.x,z:P.z,far:0,...o};since=now();if(!o.ride)Crowd.alarm(P.x,P.z,18);return true
 }
 function enter(f){
  if(f.ride){const r=f.ride(),L=half(r)-.8,u=(r.u>0?-1:1)*L;const e=goon(f.queue.shift(),P.x,P.y,P.z,{car:1,w:rnd(-.25,.25),u,i0:r.i});stick(e,r);return}
  for(let n=0;n<24;n++){
   const c=f.at&&n<8?f.at:P,a=Math.random()*TAU,d=f.at&&n<8?rnd(.5,3):rnd(7,13),x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d,g=Rebuild.ground(x,z,(c.y??P.y)+.1,0);
   if(!g||Math.abs(g.h-P.y)>2||collide({x,y:g.h+.6,z},.5)||Walkways.road&&Rebuild.indoors(x,z,g.h))continue;goon(f.queue.shift(),x,g.h,z);return
  }
  if((f.miss=(f.miss||0)+1)>20)end(false)
 }
 function end(won){const f=fight;if(!f)return;fight=null;for(const e of[...goons])if(e.up)away(e);if(won)f.win?.();else f.lose?.()}
 function away(e){const i=goons.indexOf(e);if(i>=0)goons.splice(i,1);disposeTree(e.m)}
 /* They lost sight of the player and go home (sneak.js). */
 function forget(){for(const e of[...goons])away(e);for(const s of flying)s.m.removeFromParent();flying.length=0;end(false)}
 const half=r=>r===Metro.ride?8:r.q.spec.L/2;
 const riding=()=>Trains.ride||Metro.ride||null;
 /* In a train they live in the car's own measure, like the player does. */
 function stick(e,r){const o=r.pose,c=Math.cos(o.yaw),s=Math.sin(o.yaw);e.x=o.x+e.w*c+e.u*s;e.z=o.z-e.w*s+e.u*c;e.y=P.y+Math.sin(o.pitch||0)*(r.u-e.u);e.yaw0=o.yaw}
 function battle(dt){
  for(let i=flying.length;i--;){const s=flying[i];s.t+=dt;s.m.position.addScaledVector(s.v,dt);s.m.rotation.y+=dt*6;const p=s.m.position,v=driving();if(Math.hypot(p.x-P.x,p.z-P.z)<(v?1.3:.55)&&p.y>P.y&&p.y<P.y+2){if(s.back);else if(v){CarCrash.harm(v,6);s.t=9}else{const was=Game.save.hp;Hero.hurt(s.n);if(Game.save.hp<was)Goons.landed(s);s.t=9}}if(s.back)for(const e of goons)if(e.up&&Math.hypot(e.x-p.x,e.z-p.z)<.9&&s.t<9){e.struck({dmg:s.back,part:'chest',d:s.v.clone().normalize()});s.t=9}if(s.t>3.2){s.m.removeFromParent();flying.splice(i,1)}}
  const f=fight;if(f){
   const alive=goons.filter(e=>e.up),r=f.ride?.();if(f.ride&&!r){end(false);return}
   if(f.queue.length&&alive.length<f.max&&(f.t-=dt)<=0){f.t=rnd(.5,1.1);enter(f)}
   if(!f.queue.length&&!goons.some(e=>e.up)){end(true);return}
   if(!f.ride){f.far=alive.length&&alive.every(e=>dist(e,P)>42)?f.far+dt:0;if(f.far>1.5||Hero.inside()||Hero.down){const down=Hero.down;end(false);if(!down)UI.toast('You lost ’em','They can’t run for beans.',2);return}}else if(Hero.down){end(false);return}
  }
  const v=driving();for(const e of[...goons])brain(e,dt,v)
 }
 function brain(e,dt,v){
  const {D,Q,m}=e,T=now();e.t+=dt;e.jolt=Math.max(0,e.jolt-dt*5);
  if(!e.up){m.position.x+=e.kx*dt*4;m.position.z+=e.kz*dt*4;m.position.y=e.y+Math.sin(Math.min(1,e.t/.5)*Math.PI)*.5;m.rotation.x-=dt*4;m.scale.setScalar(Math.max(.01,1-e.t/.6));e.bar.visible=false;if(e.t>.6)away(e);return}
  if(e.burn)Guns.burning(e,dt);if(!e.up)return;if(e.chill>0){e.chill-=dt;dt*=.35}
  const d=dist(e,P),r=e.car&&riding(),reach=1.35;let moving=false;
  if(e.hit>0){ // the swing, once started, lands or misses
   if((e.hit-=dt)<=0){e.cd=rnd(.7,1.3);if(d<reach+.6&&Math.abs(P.y-e.y)<1.7){const n=D.dmg*Skills.foe(level()).damage;if(v)CarCrash.harm(v,8);else Hero.hurt(n);if(e.k==='pigeon'&&Ride.cash>2&&Math.random()<.5){Ride.pay(2);Game.popW(V3(e.x,e.y+2,e.z),'−$2','#ff9a8a')}}}
  }else if(Goons.act(e,dt,d,v))moving=e.v>.3;else if(!Hero.down){
   e.cd=Math.max(0,e.cd-dt);
   if(d<reach){e.v=damp(e.v,0,10,dt);if(!e.cd){e.hit=.42;Snd.play('swish')}}
   else if(D.ranged&&d>4&&d<16&&(e.shot-=dt)<0&&!e.car){e.shot=rnd(2,3.6);const g=new T3.Mesh(e.k==='honker'?hornGeo:e.k==='ghost'?orbGeo:paperGeo,MAT.vc);g.position.set(e.x+Math.sin(e.a)*.6,e.y+D.h*.65,e.z+Math.cos(e.a)*.6);W.scene.add(g);flying.push({m:g,t:0,k:e.k,n:D.dmg*.8,v:V3(P.x-g.position.x,P.y+1.1-g.position.y,P.z-g.position.z).setLength(9)});Snd.play(e.k==='honker'?'honk':'throw')}
   else if(!e.car){const q=K.walk(e,P,Math.min(D.spd*SPEED,6),dt);e.a+=angDiff(e.a,q.a)*Math.min(1,dt*8);moving=true;for(const o of goons)if(o!==e&&o.up){const x=e.x-o.x,z=e.z-o.z,l=Math.hypot(x,z);if(l<.95&&l>.01){e.x+=x/l*(.95-l)*.4;e.z+=z/l*(.95-l)*.4}}}
  }
  if(e.car){if(r){if(e.i0!==r.i){e.u=(e.i0<r.i?-1:1)*(half(r)-.5)*(e.i0<r.i?1:1);e.i0=r.i}if(d>=reach&&!(e.hit>0)){const s=Math.min(D.spd*1.4,3.2)*dt;e.u+=clamp(r.u-e.u,-s,s);e.w+=clamp(clamp(r.w,-.35,.35)-e.w,-s,s);moving=true;e.v=2.4}stick(e,r)}}
  if(d<reach+.5)e.a+=angDiff(e.a,Math.atan2(P.x-e.x,P.z-e.z))*Math.min(1,dt*9);else if(e.car)e.a+=angDiff(e.a,Math.atan2(P.x-e.x,P.z-e.z))*Math.min(1,dt*6);
  if(v&&Math.abs(v.v)>3.5&&Math.abs(v.h0-e.y)<2){const s=CarCrash.size(v.K),n=Math.sin(v.h),c=Math.cos(v.h),x=e.x-v.x,z=e.z-v.z;if(Math.abs(x*c-z*n)<s.w+.4&&Math.abs(x*n+z*c)<s.L+.4&&!(e.ran>T)){e.ran=T+.6;e.struck({dmg:Math.abs(v.v)*7,part:'chest',d:V3(-n*Math.sign(v.v),0,-c*Math.sign(v.v))})}}
  // how they move
  const step=Math.sin(T*(6+D.spd*2.4)+e.seed)*(moving?1:.1);if(Q.walk)Q.walk(clamp(e.v/3.2,0,1.5),e.hit>0?4:0);(Q.legs||[]).forEach((l,i)=>l.rotation.x=step*.7*(i%2?1:-1));(Q.arms||[]).forEach((l,i)=>l.rotation.x=e.hit>0?-1.5+e.hit*3:step*.4*(i%2?-1:1));(Q.wings||[]).forEach((l,i)=>l.rotation.z=Math.sin(T*17+e.seed)*.8*(i?-1:1));
  const lunge=e.hit>0?Math.sin(clamp(1-e.hit/.42)*Math.PI)*.35:0;m.position.set(e.x+Math.sin(e.a)*lunge,e.y+.02+(e.up_||0)+(D.fly?D.fly*.75+Math.sin(T*3+e.seed)*.12:Math.abs(step)*.05*(moving?1:0)),e.z+Math.cos(e.a)*lunge);m.rotation.set(-.18*e.jolt-(e.stun>0?.5*Math.min(1,e.up_||0):0),e.a,e.stun>0?Math.sin(T*20)*.14:0);
  e.fill.scale.x=Math.max(.01,e.hp/e.max);e.bar.visible=e.hp<e.max;e.bar.rotation.y=Math.atan2(EYE.p.x-e.x,EYE.p.z-e.z)-e.a
 }
 /* ---- something with a clock ----
    mission={n,txt,t,upd(dt),off(won),late}. upd returns true when it is done. x and z give it a pin. */
 let mission=null,beam=null;
 function begin(o){if(mission)return false;mission={t:60,...o};return true}
 function finish(won){const m=mission;if(!m)return;mission=null;m.off?.(won);if(!won&&m.late&&!m.quiet)UI.toast(m.n,m.late,3.4)}
 function run(dt){
  const m=mission;if(!m)return;m.t-=dt;if(m.upd?.(dt)){finish(true);return}if(mission!==m)return;
  if(m.t<=0||Hero.down||Rebuild.flight){finish(false)}
 }
 const clock=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
 function board(){
  let h='',d=null;const m=mission;
  if(m){const w=m.x===undefined?'':dist(m,P)<1000?Math.round(dist(m,P)/5)*5+' m':(dist(m,P)/1000).toFixed(1)+' km';d={tag:clock(m.t),tone:'#d9691a',title:m.n,sub:[m.txt,w].filter(Boolean).join('  ·  ')}}
  else for(const p of parts)if(d=p.board?.())break;
  const k=JSON.stringify(d);if(k!==shown){shown=k;Hud.board('event',d)}
  const t=hand();h=t?'E  ·  '+t[0]:'';if(h!==said){said=h;Hud.ask(ask,h)}
  if(m&&m.x!==undefined){if(!beam){const q=new T3.MeshBasicMaterial({color:'#ff8a1a',transparent:true,opacity:.4,depthWrite:false,fog:false,toneMapped:false});q.userData.own=true;beam=new T3.Mesh(new T3.CylinderGeometry(1,1,1,8,1,true),q);beam.name='Event beam';beam.frustumCulled=false;W.scene.add(beam)}const l=dist(m,P),w=clamp(l/160,.12,2.2);beam.visible=true;beam.position.set(m.x,(m.y??P.y)+90,m.z);beam.scale.set(w,180,w)}else if(beam)beam.visible=false;
  // the timing bar for lug nuts
  if(nuts){bar.style.display='block';bar.style.setProperty('--at',nuts.p*100+'%');bar.style.setProperty('--lo',(nuts.c-nuts.g/2)*100+'%');bar.style.setProperty('--w',nuts.g*100+'%')}else if(bar.style.display!=='none')bar.style.display='none'
 }
 const XP=15;
 function reward(n,t,s){S().n++;Game.save.stats.ev=(Game.save.stats.ev||0)+1;Ride.earn(n,'',true);Skills.award(XP);Snd.play('good');UI.toast(`${t}: +$${n}`,s,4.5);Ride.store()}
 const raise=n=>Math.round(n*(1+level()*.06));

 /* ==== neighbours in trouble: one at a time, every few minutes ==== */
 const Neighbors=(()=>{
  let on=null,t=48;
  const band=['#e8b020','#c8302a','#2f6fd0','#7a2ad0','#3aa06a'];
  const KIND={
   turkey:{n:'Loose turkey',txt:'Wild turkey on the loose. Somebody grab it.',act:'Grab the turkey',r:1.7,
    make(E){const g=new GB();g.sph(0,.42,0,.3,'#5a3a22',{sy:.9});for(let i=0;i<9;i++){const a=(i-4)*.3;g.box(Math.sin(a)*.34,.5+Math.cos(a)*.34,-.26,.12,.46,.03,i%2?'#8a4a22':'#c88a3a',{rz:-a})}g.cyl(0,.55,.24,.05,.34,'#8a5a4a');g.sph(0,.92,.27,.08,'#a86a5a');g.box(0,.86,.36,.04,.16,.04,'#c8202a');g.box(0,.92,.36,.04,.03,.1,'#e8b030');for(const s of[-1,1])g.cyl(s*.1,0,.02,.02,.2,'#c89030');E.m.add(g.mesh())},
    tick(E,dt){const dx=E.x-P.x,dz=E.z-P.z,d=Math.hypot(dx,dz);E.w=(E.w||0)-dt;let sp=1.1;if(d<7){E.a=Math.atan2(dx,dz)+Math.sin(E.t*5)*.7;sp=5.6-Math.min(2.2,E.t*.03)}else if(E.w<0){E.w=rnd(1,3);E.a=rnd(0,TAU)}
     const q={x:E.x+Math.sin(E.a)*sp*dt,z:E.z+Math.cos(E.a)*sp*dt,y:E.y+.4},x=q.x,z=q.z;collide(q,.3);if(Math.hypot(q.x-x,q.z-z)>.01)E.a+=1.7;const g=Rebuild.ground(q.x,q.z,E.y+.1,0);if(g&&Math.abs(g.h-E.y)<.6){E.x=q.x;E.z=q.z;E.y=g.h}else E.a+=2;
     E.m.position.set(E.x,E.y+Math.abs(Math.sin(E.t*14))*.05,E.z);E.m.rotation.y=E.a;if(Math.random()<dt*.5&&d<30)Snd.tone(420,.22,{v:.12,to:240,type:'sawtooth'})},
    done(){UI.say('The turkey','Gobble.');return ['You got the turkey','He’s going to a sanctuary in Bucks County. He looks smug about it.',55]}},
   flat:{n:'Flat tire',txt:'Somebody has a flat. You have arms.',act:'Help with the tire',r:3.4,car:1,
    make(E){E.p=folk(E.x,E.y,E.z,E.q.out,{code:90.1})},go(E){nuts={p:0,d:1,c:.5,g:.24,n:0,miss:0}},
    done:()=>['Back on the road','“You’re a saint. Here. Take it. Take the hoagie too.”',70]},
   hoagie:{n:'Free hoagies',txt:'Someone is handing out hoagies. This is not a drill.',act:'Take a hoagie',r:2.6,w:1.8,
    make(E){const g=new GB();g.box(0,.8,0,2.6,.08,.9,'#f2efe6');for(const s of[-1,1])g.bx(s*1.1,0,0,.06,.8,.7,'#8a9298');for(let i=0;i<9;i++)g.box(-1+(i%5)*.5,.9+(i>4?.13:0),(i%2)*.3-.15,.42,.12,.16,'#d99a4e');g.cyl(-1.4,0,0,.05,2.5,'#8a9298');g.cyl(1.4,0,0,.05,2.5,'#8a9298');g.gable(0,2.4,0,3.4,.8,2,'#c8302a');E.m.add(g.mesh());neon(E.m,'HOAGIE DAY',0,2.2,.95,2.4,.5,'#ffd23f',{glow:.8});const q=at(E,0,-.9);E.p=actor(q.x,E.y,q.z,E.q.out,{seed:404,w:{shirt:'#c8302a',top:'capb'}});E.box=[1.4,.45]},
    done(){mend(200);Game.buff.speed=Math.max(Game.buff.speed||0,120);Snd.play('eat');return ['Free hoagie','Full Health, and two minutes of extra speed.',12]}},
   band:{n:'String band practice',txt:'A string band is practicing on the sidewalk. In sequins. In December.',act:'Do the strut',r:3,w:1.6,
    make(E){E.L=[];const g=new GB();for(let i=0;i<5;i++){const u=(i-2)*.95,v=(i%2)*.6,q=at(E,u,v);E.L.push(actor(q.x,E.y,q.z,E.q.out,{seed:700+i,w:{shirt:band[i],pants:'#f2efe6',long:true}}));g.add('cyl',u,1.02,v+.3,.2,.08,.2,'#f0ece2',{rx:Math.PI/2});g.box(u+.3,1.14,v+.3,.5,.05,.04,'#7a4a2a',{rz:.4})}E.m.add(g.mesh())},
    tick(E,dt){E.b=(E.b||0)-dt;const d=dist(E,P);E.L.forEach((p,i)=>{p.arm=9;p.low=Math.abs(Math.sin(now()*5+i))*.05;stand(p)});if(E.b<0&&d<45){E.b=.2;E.i=(E.i||0)+1;const N=[392,494,587,494,440,523,659,523];Snd.tone(N[E.i%8]*(E.i%16>7?.75:1),.16,{v:.09*(1-d/45),type:'triangle'})}},
    done(){mend(75);return ['You strutted','They gave you a feather. It is a big feather. Health up.',25]}},
   cart:{n:'Runaway stroller',txt:'Runaway stroller. It’s full of groceries. It’s fine. It’s not fine.',act:'Grab the stroller',r:2,
    make(E){const g=new GB();g.bx(0,.35,0,.5,.4,.8,'#2f6fd0');g.dome(0,.75,-.2,.28,'#2f6fd0');g.box(0,1,-.55,.5,.04,.04,'#22252a');for(const x of[-.22,.22])for(const z of[-.3,.3])g.add('cyl',x,.14,z,.14,.05,.14,'#22252a',{rz:Math.PI/2});for(let i=0;i<5;i++)g.sph(-.12+(i%3)*.12,.82,.1+(i>2?.14:0),.08,['#c8302a','#e8a02a','#5a9a3a'][i%3]);E.m.add(g.mesh());E.s=E.q.s;E.d=1},
    tick(E,dt){const w=E.q.w;E.s+=E.d*4.4*dt;if(E.s>w.s1-1||E.s<w.s0+1){E.s=clamp(E.s,w.s0+1,w.s1-1);E.d*=-1}const q=Walkways.spot(w,E.s,.5,{});E.x=q.x;E.y=q.y;E.z=q.z;E.m.position.set(q.x,q.y+.02,q.z);E.m.rotation.y=q.a+(E.d<0?Math.PI:0)},
    done:()=>['Got it!','“My EGGS! You saved my EGGS! You saved like six of my eggs!”',45]}
  };
  /* u to the side, v towards the street, from the middle of the scene */
  const at=(E,u,v)=>{const a=E.q.out;return {x:E.x+Math.cos(a)*u+Math.sin(a)*v,z:E.z-Math.sin(a)*u+Math.cos(a)*v}};
  function spawn(k,near){
   if(on)stop();k??=pick(Object.keys(KIND));const D=KIND[k];
   seek({lo:near?10:34,hi:near?70:80,near,w:D.w||0,f:D.car?.1:.75,room:D.w?1.2:.5,end:D.car?9:3},q=>{
    if(!q||on){if(near&&!q)UI.toast('No room for it here','Try another street.',2);return}
    const E={k,D,q,x:q.x,y:q.y,z:q.z,a:q.out,t:0,m:new T3.Group()};
    if(D.car){ // beside the kerb, on the road side
     const {x,y,z}=curb(q,1.15)||{};if(y===undefined||collide({x,y:y+.6,z},1.5)){if((spawn.n=(spawn.n||0)+1)%12)spawn(k,near);return}
     E.car=Driver.spawn('minivan',{x,z,y,yaw:q.a+(q.r.sides.indexOf(q.w)?Math.PI:0),col:'#7d8f9a'});if(E.car)E.car.flat=1 // not to be driven
    }
    E.m.name='Event';E.m.position.set(q.x,q.y+.02,q.z);E.m.rotation.y=q.out;W.scene.add(E.m);on=E;D.make(E);if(E.box){E.col=addCol(q.x,q.z,...E.box,q.out,'prop');E.col.y0=q.y-1;E.col.y1=q.y+.9}
    UI.toast(D.n,D.txt+' Follow the ! on your map.',4.5)
   })
  }
  function stop(){const E=on;if(!E)return;on=null;nuts=null;disposeTree(E.m);if(E.col)rmCol(E.col);for(const p of[E.p,...(E.L||[])])if(p)release(p);if(E.car)E.car.flat=0;if(E.car&&E.car!==driving()&&Driver.cars.includes(E.car))E.car.left=20,old.push(E.car);t=rnd(90,150)}
  const old=[];
  function win(){const E=on;if(!E)return;const [a,b,c]=E.D.done();stop();reward(c,a,b)}
  return {k:'neighbors',KIND,spawn,stop,win,get on(){return on},off(k){if(k==='neighbors')stop()},
   update(dt){
    for(let i=old.length;i--;){const c=old[i];if(c===driving()||!Driver.cars.includes(c))old.splice(i,1);else if((c.left-=dt)<0&&!inView(c.x,c.z,3)){Driver.remove(c);old.splice(i,1)}}
    const E=on;if(E){E.t+=dt;if([E.p,...(E.L||[])].some(p=>p&&(!here(p)||p.hp<p.max||p.flat))){stop();return} // somebody got hurt
     E.D.tick?.(E,dt);const d=dist(E,P);if(d>230||E.t>150&&d>30)stop();return}
    if(!may('neighbors')||!calm())return;if((t-=dt)<0){t=40;spawn()}
   },
   hand(){const E=on;if(!E||driving())return null;if(nuts)return ['Tighten ('+(nuts.n+1)+' of 4)',()=>tighten()];const q=E.car||E;return dist(q,P)<E.D.r&&Math.abs(P.y-E.y)<2?[E.D.act,()=>E.D.go?E.D.go(E):win()]:null},
   pins:()=>on?[{name:on.D.n,lines:[on.D.txt],x:on.x,z:on.z}]:[],clear(){stop()}}
 })();
 /* the lug nuts: press E while the needle is in the green */
 let nuts=null;
 function tighten(){
  const w=nuts;if(Math.abs(w.p-w.c)<w.g/2+.02){Snd.play('good');if(++w.n>=4){nuts=null;Neighbors.win();return}w.c=rnd(.2,.8);w.g*=.88}
  else{Snd.play('bad');if(++w.miss>=4){nuts=null;Neighbors.stop();UI.toast('The wrench slipped','They’ll call somebody. You did your best. You did not do your best.',3)}}
 }

 /* ==== orange marks: up to five at once, somewhere around you ==== */
 const Marks=(()=>{
  const a=[];let t=25;
  const KIND={
   shake:{n:'Shakedown',h:'Raised voices.',d:'Cone Heads are charging people to cross the street.',act:'Step in',go:e=>brawl(e,['cone','boot','cone','ticket','cone'],26,'The whole corner chipped in')},
   chrome:{need:'chrome',n:'Chrome convoy',h:'Something shiny, and a lot of boots.',d:'His best people, all in one place.',act:'Take them all on',go:e=>brawl(e,['plate','hook','plate','drone','hook','drone'],95,'Scrap value')},
   party:{n:'Block party',h:'You can hear a speaker from here.',d:'Somebody’s uncle is on the grill and he won’t take no.',act:'Get a plate',street:1,go:e=>{mend(400);Game.buff.speed=Math.max(Game.buff.speed||0,90);Snd.play('crowd');Snd.play('eat');e.fed=1;e.life=Math.max(e.life,90);done(e,4,pick(['A plate, a second plate, and a plate for later','He asked if you’ve eaten. You said yes. He made you a plate.','You did the slide. You did it well.']),true)}},
   minutes:{need:'leak',n:'A minute leak',h:'The streetlights are humming.',d:'Stolen minutes, coming up through a grate. Grab them before they sink.',act:'Catch the minutes',go:e=>leak(e)},
   rush:{n:'Hot delivery',h:'Somebody’s waving a paper bag.',d:'A tray of roast pork, a birthday, and eleven blocks.',act:'Take the bag',go:e=>deliver(e)},
   show:{n:'Corner crowd',h:'Kids on the corner, phones out.',d:'They want a show. Four seconds of drift, donut or burnout. Any car.',act:'Show them something',go:e=>show(e)},
   meter:{need:'meter',n:'Runaway meter',h:'Coins, rattling, very fast.',d:'It grew legs and it’s full of quarters.',act:'Grab it',go:e=>chase(e)}
  };
  function spawn(k,near){
   const L=Object.keys(KIND).filter(q=>!a.some(e=>e.k===q)&&(!KIND[q].need||level()>=LEVEL[KIND[q].need]));k??=pick(L);if(!k)return;if(a.some(e=>e.k===k))rm(a.find(e=>e.k===k));const D=KIND[k];
   seek({lo:near?12:70,hi:near?90:300,near,len:D.street?46:40,kerb:D.street?6.2:0,middle:D.street,w:D.street?0:1.3,room:D.street?1.1:.8,ok:q=>!a.some(e=>dist(e,q)<(near?24:90))},q=>{
    if(!q){if(near)UI.toast('No room for it here','Try another street.',2);return}
    a.push({k,D,q,x:q.x,y:q.y,z:q.z,life:rnd(260,420),L:[]});if(near)UI.toast(D.n,'Follow the orange ! on your map.',3)
   })
  }
  const at=(e,u,v)=>{const o=e.q.out;return {x:e.x+Math.cos(o)*u+Math.sin(o)*v,z:e.z-Math.sin(o)*u+Math.cos(o)*v}};
  function person(e,u,v,o){const q=at(e,u,v),g=Rebuild.ground(q.x,q.z,e.y+.1,0);if(!g||Math.abs(g.h-e.y)>.7||collide({x:q.x,y:g.h+.6,z:q.z},.3))return null;const p=folk(q.x,g.h,q.z,0,o);p.a=p.home=Math.atan2(e.x-p.x,e.z-p.z);p.y0=p.y;e.L.push(p);return p}
  function mesh(e){
   const G=e.m=new T3.Group(),g=new GB();G.name='Event';G.position.set(e.x,e.y+.02,e.z);G.rotation.y=e.q.out;W.scene.add(G);
   if(e.k==='party')Block.build(e,G,g,person);
   else if(e.k==='show')for(let i=0;i<8;i++)person(e,(i%4-1.5)*.95,-.3+(i>3?.8:0),{code:[70,90.1,60.1,0][i%4]});
   else if(e.k==='rush'){const p=person(e,0,0,{code:90.1});if(p)p.a=p.home=e.q.out;g.bx(.32,.72,.2,.24,.34,.16,'#b98d5a')}
   else if(e.k==='minutes'){g.box(0,.04,0,1.8,.06,1.8,'#3a3f45');for(let i=0;i<6;i++)g.box(-.75+i*.3,.08,0,.08,.04,1.6,'#c8a0ff',{glow:2.4})}
   else if(e.k==='meter')G.add(e.b=meter());
   else{e.F=[];for(let i=0;i<3;i++){const m=new T3.Group();for(const q of EN[e.k==='chrome'?'plate':'cone'].mk({}))m.add(q);m.position.set(-1.4+i*1.4,0,i===1?-.5:.2);G.add(m);e.F.push(m)}if(e.k==='shake')for(const u of[-.6,.7])person(e,u,1.4,{code:90.1})}
   if(g.p.length)G.add(g.mesh());const b=new GB();b.add('cone4',0,3.7,0,.3,-.6,.3,'#ff8a1a',{glow:3});e.tip=b.mesh(MAT.vc,false);G.add(e.tip)
  }
  function hide(e,scared){if(e.k==='party')Block.stop(e);if(e.m){disposeTree(e.m);e.m=null}for(const p of e.L)scared?release(p,{x:e.x,z:e.z,gun:0,far:50}):dist(p,P)<90?release(p):gone(p);e.L=[]}
  function rm(e,scared){hide(e,scared);const i=a.indexOf(e);if(i>=0)a.splice(i,1)}
  function done(e,n,why,stay){e.on=0;t=Math.max(t,20);if(!stay)rm(e);reward(raise(n),e.D.n,why)}
  const fail=e=>{e.on=0;rm(e)};
  function brawl(e,list,pay,why){e.on=1;const p={x:e.x,y:e.y,z:e.z};hide(e,true);start(list,{at:p,win:()=>done(e,pay,why),lose:()=>fail(e)})}
  /* Nothing to climb or walk round on the straight way from the grate: no minutes behind a fence. */
  const open=(e,x,z)=>{const l=Math.hypot(x-e.x,z-e.z);for(let d=1,y=e.y;d<l;d+=.8){const u=e.x+(x-e.x)*d/l,v=e.z+(z-e.z)*d/l,g=Rebuild.ground(u,v,y+.1,0);if(!g||Math.abs(g.h-y)>.5||collide({x:u,y:g.h+.6,z:v},.3))return false;y=g.h}return true};
  function leak(e){
   const O=[],N=12;let got=0;e.on=1;
   for(let i=0;i<N;i++)for(let k=0;k<40;k++){const b=i/N*TAU+rnd(-.2,.2),d=rnd(4,19),x=e.x+Math.cos(b)*d,z=e.z+Math.sin(b)*d,h=Rebuild.ground(x,z,e.y+.1,0);if(!h||Math.abs(h.h-e.y)>1.5||collide({x,y:h.h+.6,z},.6)||Rebuild.indoors(x,z,h.h)||!open(e,x,z))continue;
    const g=new GB();g.add('cyl24',0,0,0,.3,.07,.3,'#f4f1e8',{rx:Math.PI/2,glow:1.4});g.add('torusT',0,0,0,.34,.34,.5,'#c8a0ff',{glow:3});g.box(0,.08,.05,.04,.18,.02,'#14161a');g.box(.06,0,.05,.13,.04,.02,'#14161a');const m=g.mesh();m.position.set(x,h.h+.9,z);W.scene.add(m);O.push({m,y:h.h,i});break}
   const all=O.length;if(!all)return done(e,5,'They sank before you got there');
   begin({n:e.D.n,t:34,late:'They sank back down.',txt:`0 of ${all} minutes`,off:w=>{for(const o of O)if(!o.x)disposeTree(o.m);w?done(e,34,all===12?'Twelve minutes, returned to their owners':'Every minute, returned to its owner'):fail(e)},
    upd(dt){for(const o of O){if(o.x)continue;const p=o.m.position;p.y=o.y+.9+Math.sin(now()*3+o.i)*.25;o.m.rotation.y+=dt*3;if(Math.hypot(p.x-P.x,p.z-P.z)<1.7){o.x=1;Snd.tone(400+ ++got*60,.1,{v:.13});FX8.emit(8,p.clone(),{c:'#c8a0ff',sp:3,life:.6,s:.06,g:0,k:3});disposeTree(o.m)}}mission.txt=`${got} of ${all} minutes`;return got>=all}})
  }
  /* To a corner some blocks away. */
  function deliver(e){
   const N=[...StreetPlace.nodes.values()].filter(n=>{const d=Math.hypot(n.x-e.x,n.z-e.z);return n.legs.length>2&&d>380&&d<700&&new Set(n.legs.map(l=>l.name)).size>1}),n=pick(N);if(!n)return done(e,5,'Never mind, they ate it');
   const s=[...new Set(n.legs.map(l=>street(l.name)))].slice(0,2).join(' and '),d=Math.hypot(n.x-e.x,n.z-e.z);e.on=1;
   begin({n:e.D.n,txt:'Roast pork to '+s,x:n.x,z:n.z,y:Rebuild.surface(n.x,n.z),t:Math.round(d/6.5+30),late:'It’s cold. They’re singing anyway.',upd:()=>Math.hypot(P.x-n.x,P.z-n.z)<11,off:w=>w?done(e,30,'They saved you a slice'):fail(e)})
  }
  function show(e){
   let best=0;e.on=1;
   if(!driving()){const q=e.q,o=Walkways.on(q.r,q.s),n=q.r.kerb*.45,x=o[0]+q.nx*n,z=o[1]+q.nz*n,v=Driver.spawn('muscle',{x,z,y:q.y,yaw:q.a,col:'#ff8a1a'});if(v){Driver.enter(v);UI.toast('“Use mine!”','Somebody’s cousin throws you the keys. W and S together, or Space in a turn.',4)}}
   begin({n:e.D.n,txt:'Drift, donut or burnout',t:95,late:'They went in for dinner.',off:w=>{if(w)Snd.play('crowd');w?done(e,40,'They passed a hat around'):fail(e)},
    upd(dt){const v=driving(),s=v?.rd;if(s&&(s.donut||s.burnout&&s.wspin>.5||s.drift>.2&&Math.hypot(s.forward,s.lateral)>4))best+=dt;mission.txt=v?`${best.toFixed(1)} of 4 seconds`:'Get back in a car';if(e.L.length)dance(e.L,best>1?1.4:.5);return best>=4}})
  }
  function meter(){const g=new GB();g.cyl(0,.35,0,.07,.8,'#5a636c');g.bx(0,1.1,0,.5,.6,.34,'#5a636c');g.add('dome',0,1.7,0,.25,.26,.17,'#5a636c');g.box(0,1.5,.18,.34,.24,.03,'#ff2a2a',{glow:2});for(const s of[-1,1]){g.rod(V3(s*.06,.4,0),V3(s*.2,0,.1),.04,'#22262b');g.sph(s*.1,1.52,.21,.05,'#fff',{glow:3})}return g.mesh()}
  function chase(e){
   const R={x:e.x,y:e.y,z:e.z,a:0,v:0,turn:0,side:1},m=meter();let hp=3,cd=1,goal=null;W.scene.add(m);e.on=1;hide(e);
   begin({n:e.D.n,t:60,x:R.x,z:R.z,late:'It got away. You can hear it laughing in quarters.',txt:'',off:w=>{disposeTree(m);w?done(e,38,'Eleven pounds of quarters'):fail(e)},
    upd(dt){
     cd-=dt;const d=dist(R,P);if(!goal||dist(R,goal)<2||(goal.t-=dt)<0){let b=null;for(const r of Walkways.near(R.x,R.z,60))for(const w of r.sides||[])for(const q of[Walkways.spot(w,w.s0,.5,{}),Walkways.spot(w,w.s1,.5,{})]){const l=dist(q,R),k=dist(q,P)-l*.4+rnd(0,18);if(l>8&&l<60&&(!b||k>b.k))b={x:q.x,z:q.z,k}}goal=b?{...b,t:7}:{x:R.x+rnd(-20,20),z:R.z+rnd(-20,20),t:3}}
     const r=K.walk(R,goal,cd>0?0:5.6+(3-hp)*.5,dt);R.a+=angDiff(R.a,r.a)*Math.min(1,dt*8);m.position.set(R.x,R.y+Math.abs(Math.sin(now()*14))*.16,R.z);m.rotation.y=R.a;mission.x=R.x;mission.z=R.z;mission.y=R.y;mission.txt=`Caught ${3-hp} of 3`;
     if(d<2&&cd<=0&&Math.abs(P.y-R.y)<2){hp--;cd=1.5;Game.shake(.2);FX8.emit(18,V3(R.x,R.y+1.2,R.z),{c:'#ffd34d',sp:5,life:.8,s:.07,g:9});Ride.earn(6,'Loose quarters');if(!hp)return true}
    }})
  }
  return {k:'marks',KIND,a,spawn,off(k){if(k==='marks')for(const e of[...a])if(!e.on)rm(e)},
   update(dt){
    if((t-=dt)<0){t=14;if(a.length<5&&may('marks')&&!looks.length)spawn()}
    const T=now();for(const e of[...a]){
     const d=dist(e,P);if(!e.on){e.life-=dt;if(e.life<0&&d>70||d>900){rm(e);continue}}
     if(!e.m&&!e.on&&d<120&&loaded(e.x,e.z))mesh(e);else if(e.m&&d>150&&!e.on)hide(e);
     if(!e.near&&d<45){e.near=1;UI.toast(e.D.n,e.D.d,4);Snd.play('chime')}
     if(!e.m)continue;e.tip.visible=!e.fed;e.tip.rotation.y=T*2;e.tip.position.y=Math.sin(T*3)*.15;
     if(e.b){e.b.position.y=Math.abs(Math.sin(T*9))*.16;e.b.rotation.y=Math.sin(T*3)*.8}
     if(e.k==='party')Block.tick(e,dt,d);else if(e.k==='show'&&!e.on)dance(e.L,.5,5);
     if(e.F)e.F.forEach((m,i)=>m.rotation.y=Math.sin(T*2+i)*.3);
     if(e.k==='minutes'&&Math.random()<.4)FX8.emit(1,V3(e.x+rnd(-.7,.7),e.y+.1,e.z+rnd(-.7,.7)),{c:'#c8a0ff',v:V3(0,1.6,0),sp:.3,life:1.8,s:.09,g:-.3,k:3});
     if(e.L.some(p=>p.hp<p.max||!here(p))&&!e.on)rm(e,true)
    }
   },
   hand(){if(fight||mission||busy())return null;for(const e of a)if(e.m&&!e.on&&!e.fed&&dist(e,P)<(driving()?e.k==='show'?9:0:e.k==='party'?4.5:3.4)&&Math.abs(e.y-P.y)<2)return [e.D.act,()=>e.D.go(e)];return null},
   pins:()=>a.map(e=>({name:e.near||s8().lt.includes('detour')?e.D.n:'Something’s going on',lines:[e.near||s8().lt.includes('detour')?e.D.d:e.D.h+' It won’t last.'],x:e.x,z:e.z})),clear(){for(const e of[...a])rm(e)}}
 })();

 /* ==== crimes to photograph, and people being harassed ==== */
 const Scenes=(()=>{
  const CRIMES={
   tag:{n:'Vandal',pay:35,t:'Somebody’s spraying over a mural.',say:'It’s ART. You wouldn’t get it.'},
   porch:{n:'Porch pirate',pay:45,t:'That’s a lot of packages for one person.',say:'These are mine! All nine addresses!'},
   smash:{n:'Car break-in',pay:60,t:'Glass breaking, and no alarm.',say:'I locked my keys in it! In all of them!',car:'commuter'},
   cat:{n:'Catalytic converter thief',pay:80,t:'A saw, running, under a parked car.',say:'I’m a mechanic. A night mechanic. In the day.',car:'pip'},
   tires:{n:'Tire dumper',pay:70,t:'Somebody’s rolling tires out onto the sidewalk.',say:'They fell off. All of ’em. Neatly.'}
  },HATE=[
   {v:{seed:41,body:'f',w:{top:'hijab',long:true}},l:['Go back where you came from!','You don’t belong on this block!'],a:'I came from Seventh Street.'},
   {v:{seed:88,body:'m',w:{shirt:'#e86aa8',top:'crop'}},l:['Not in MY neighborhood!','Nobody wants your kind here!'],a:'I’ve lived here longer than you have.'},
   {v:{seed:133,body:'f',w:{shirt:'#7ac8f0',acc:'#f5a8c8',top:'long'}},l:['We don’t want you people here!','Look at you! Look at you!'],a:'I’m just trying to get to work.'},
   {v:{seed:176,body:'m',skin:'#6a4029',w:{top:'braids'}},l:['I’m calling somebody about you!','What are you even doing here?'],a:'Waiting for the bus. Like everybody.'},
   {v:{seed:219,body:'h',w:{shirt:'#2f8f5a',x:['pack']}},l:['Speak English!','This is America!'],a:'I speak three languages. You’re struggling with one.'}
  ],PRIDE=['#e8303a','#f58a1f','#f7d02c','#2fa35a','#2f6fd0','#7a3fb0'];
  let on=null,t=23,last='',told=0,fuse=0,white=null;
  const at=(E,u,v)=>{const a=E.q.out;return {x:E.x+Math.cos(a)*u+Math.sin(a)*v,z:E.z-Math.sin(a)*u+Math.cos(a)*v}};
  function person(E,u,v,a,o){const q=at(E,u,v),p=actor(q.x,Rebuild.ground(q.x,q.z,E.y+.1,0)?.h??E.y,q.z,a,o);E.L.push(p);return p}
  function spawn(kind,k,near){
   if(on)end();kind??=Math.random()<.72?'crime':'hate';if(kind==='crime')k??=pick(Object.keys(CRIMES).filter(k=>k!==last));
   const car=CRIMES[k]?.car,go=n=>seek({lo:near?9:30,hi:near?60:70,near,w:1.2,f:car?.2:.6,room:.6,end:car?9:3},q=>{
    if(!q||on){if(near&&!q)UI.toast('No room for it here','Try another street.',2);return}
    let v=null,by=null;if(car){const {x,y,z}=curb(q,1.1)||{};
     // a car of somebody's: one that already stands there will do
     v=y===undefined||collide({x,y:y+.6,z},1.4)?null:Driver.spawn(car,{x,z,y,yaw:q.a});
     // right beside it on the sidewalk side, or with the legs sticking out from under it
     if(v){const m=CarCrash.size(v.K).w+(k==='cat'?1.3:.5);by={x:x+q.nx*m,z:z+q.nz*m};by.y=Rebuild.ground(by.x,by.z,q.y+.1,0)?.h;if(by.y===undefined||collide({x:by.x,y:by.y+.6,z:by.z},.25)){Driver.remove(v);v=null}}
     if(!v){if(n<16)return go(n+1);if(near)UI.toast('No room for it here','Try another street.',2);return}}
    const E=on={kind,k,q,x:q.x,y:q.y,z:q.z,...by,t:0,life:150,L:[],G:null,v,st:q.st};kind==='crime'?crime(E):hate(E);
    if(near||told<now()){told=now()+240;UI.toast(kind==='crime'?E.D.t:'Somebody’s getting yelled at',kind==='crime'?'Look around. Get close enough for a picture.':'Look around. You could step in.',4)}
   });go(0)
  }
  function crime(E){
   const D=E.D=CRIMES[E.k],o=E.q.out,g=new GB(),k=E.k;last=k;
   const back=k==='tag'||k==='cat'?o+Math.PI:k==='porch'||k==='tires'?E.q.a:o;
   E.A=person(E,0,0,back,{body:pick(['m','m','f']),seed:Math.random()*999|0,w:{shirt:pick(['#23262e','#3a2f2a','#2c3a30','#5a2430']),pants:'#1f2229',long:true,x:['hood'],top:'beanie'},hand:h=>{if(k==='tag'){h.cyl(.27,.82,.09,.035,.17,'#e8303a');h.cyl(.27,.99,.09,.018,.03,'#f4f1ea')}else if(k==='smash')h.rod(V3(.27,.84,.09),V3(.3,.9,.62),.03,'#8a8f96');else if(k==='cat'){h.box(.27,.84,.14,.08,.16,.3,'#e8901a');h.box(.27,.84,.42,.012,.09,.34,'#c9ced4')}}});
   E.A.home=back;
   if(k==='tag'){g.bx(0,0,-.95,3.2,2.5,.16,'#c98a6a');['#2f8f8a','#f0b23a','#d94f5a','#3f5fae'].forEach((q,i)=>g.box(-1.1+i*.72,1.3+(i%2)*.4,-.86,.7,.7,.02,q,{rz:.78}));g.box(.2,1.2,-.84,1.9,.12,.04,'#16181d',{rz:.24});g.box(.1,1.45,-.84,1.5,.12,.04,'#16181d',{rz:-.3})}
   if(k==='porch')[[.95,0,.62],[1.5,0,.5],[1.05,.62,.48],[1.9,.02,.4],[1.5,.5,.36]].forEach(([x,y,s],i)=>{g.bx(x,y,(i%3-1)*.3,s,s,s,'#b98d5a');g.box(x,y+s+.004,(i%3-1)*.3,.08,.01,s,'#e6d9b8')});
   if(k==='tires')for(let i=0;i<7;i++)g.add('torus',1.1+(i/4|0)*.85,.14+(i%4)*.24,0,.36,.36,1.1,'#1b1c1f',{rx:Math.PI/2});
   E.G=new T3.Group();E.G.name='Event';if(g.p.length)E.G.add(g.mesh());E.G.position.set(E.x,E.y+.02,E.z);E.G.rotation.y=o;W.scene.add(E.G)
  }
  function hate(E){
   const D=E.D=HATE[E.k??Math.floor(Math.random()*HATE.length)]||HATE[0],a=E.q.out;E.V=person(E,.85,0,a-Math.PI/2,D.v);E.A=person(E,-.85,0,a+Math.PI/2,{seed:900+Math.floor(Math.random()*90),body:pick(['m','m','f']),w:{shirt:pick(['#6a6f58','#7a4a3a','#4f5a70']),pants:'#4a4636',long:true}});
   if(Math.random()<.55||S().stood>=3)E.B=person(E,5.4,0,a-Math.PI/2,{seed:300+Math.floor(Math.random()*90),w:{shirt:'#f4f1ea',long:false,x:[]},look:g=>PRIDE.forEach((c,i)=>g.box(0,1.33-i*.032,.128,.2,.032,.008,c))})
  }
  function flash(){if(!white){white=document.createElement('div');white.id='snap';document.body.append(white)}white.classList.remove('on');void white.offsetWidth;white.classList.add('on');Snd.play('shutter')}
  const sees=(E,r)=>{const A=E.A;if(!A||!here(A)||!A.up||dist(A,P)>r||Math.abs(A.y-P.y)>4||!inView(A.x,A.z))return false;const o=V3(P.x,P.y+1.6,P.z);
   return (A.lie?[.3]:[1.2,1.65]).some(h=>{const d=V3(A.x-P.x,A.y+h-P.y-1.6,A.z-P.z),l=d.length();return l<1||Guns.wall(o,d.divideScalar(l),l)>l-(A.lie?.4:1.2)})};
  const name=E=>E.kind==='crime'?E.D.n:'Harassment';
  /* A picture is evidence for the tip line on your phone (Tips in phone-city.js). Closer pays more, and a better one of the same replaces it. */
  function snap(E,q){
   const d=dist(E.A,P),old=E.ev;q??=d<6?3:d<11?2:1;if(old){if(q>old.q&&Tips.s.ev.includes(old)){old.q=q;Ride.store()}return name(E)}
   E.shot=1;S().tips++;E.ev=Tips.add(name(E),E.kind==='crime'?E.D.pay:65,q,E.st);UI.toast('Evidence saved: '+name(E),`Worth ${$n(Tips.worth(E.ev))}. Send it from the tip line on your phone (Y). ${'★'.repeat(q)}${'☆'.repeat(3-q)}`,4.5);
   if(E.kind==='crime'){if(d<13&&Math.random()<.55)E.made=.9;else E.bye=rnd(4,8)}return name(E)
  }
  function brawl(E,win){const {x,y,z}=E.A;gone(E.A);E.A=null;start(['suspect'],{at:{x,y,z},max:1,win,lose:()=>end()})}
  /* Being there is most of it. */
  function stand_(E){
   shout(E.V,E.D.a);const n=S().stood;
   if(E.B||n>=3)return settle(E,'Three people cross the street and just stand there with you. That’s all it takes.');
   const k=Math.random();if(k<.35)return settle(E,'You talk about the weather, loudly and pleasantly. With nobody to yell at, he runs down like a toy.');
   if(k<.7)return settle(E,'He looks at you. He looks at the whole block looking at him. He goes.');
   UI.say('Bigot','Oh, you want some too?');E.fight=1;brawl(E,()=>settle(E,'He picked the wrong corner.'))
  }
  function settle(E,t){if(E.done||on!==E)return;E.done=1;E.t=0;E.life=14;S().stood++;mend(20);Skills.award(XP*2);Snd.play('crowd');UI.toast('You stood with them',t,5);E.thanks=1.3;Ride.store()}
  function end(){const E=on;if(!E)return;on=null;for(const p of E.L)if(here(p)&&p.up&&!p.flat)dist(p,P)<80&&p!==E.A?release(p):gone(p);else if(p.mesh)gone(p);if(E.G)disposeTree(E.G);if(E.v&&E.v!==driving()&&Driver.cars.includes(E.v)&&dist(E.v,P)>25)Driver.remove(E.v)}
  return {k:'scenes',CRIMES,HATE,spawn,end,flash,name,photo:snap,/* the scene, when the one to blame is in plain sight within r */look:r=>on&&!on.gone&&!on.done&&sees(on,r)?on:null,/* too many tips were sent */wonder(){fuse=rnd(25,55)},get on(){return on},off(k){if(k==='scenes')end()},
   /* somebody of ours was hit: true, and it is no crime, when it is the one doing wrong */
   struck(p){const E=on;if(!E||p!==E.A)return false;if(!E.shot&&!E.paid){E.paid=1;Ride.thanks()}if(E.kind==='hate')settle(E,'He won’t be back on this block.');else E.bye??=0;return true},
   update(dt){
    if(fuse>0&&calm()&&!driving()&&(fuse-=dt)<=0){fuse=0;UI.toast('“You the one with the camera?”','Somebody figured out who’s been talking.',3.4);Snd.play('alarm');start(['suspect','suspect','suspect'],{win:()=>{Ride.earn(20,'Nobody saw anything');Snd.play('crowd')}})}
    const E=on;if(!E){if(!may('scenes')||!calm())return;if((t-=dt)>0)return;t=rnd(38,75);spawn();return}
    E.t+=dt;const d=dist(P,E),A=E.A;if(d>150||E.t>E.life&&d>30||E.t>E.life*2||E.gone&&E.t>9){end();return}
    for(const p of E.L)if(p.mesh&&here(p)&&p!==A)p.v=damp(p.v||0,0,8,dt);
    if(E.kind==='crime'){
     if(!A)return;if(!here(A)||!A.up){if(!here(A)&&A.mesh)gone(A);stand(A);if(!here(A)){E.gone=1;return}return}
     if(E.made>0&&(E.made-=dt)<=0){UI.say(E.D.n,E.D.say);if(Math.random()<.5&&calm()&&!driving()){UI.toast('They saw the flash','And they are not running away.',2.6);Snd.play('alarm');E.gone=1;E.t=0;brawl(E,()=>Ride.earn(10,'Dropped it on the way down'));return}E.bye=0}
     if(E.bye!==undefined){if((E.bye-=dt)>0){A.a=A.home+Math.sin(now()*2.3)*.22;stand(A);return}if(!E.gone){E.gone=1;E.t=0;const l=dist(A,P)||1;E.run={x:A.x+(A.x-P.x)/l*70,z:A.z+(A.z-P.z)/l*70};if(E.shot&&!(E.made<=0))UI.toast('A patrol car’s two blocks out',`The ${E.D.n.toLowerCase()} just heard it too.`,3.4)}A.lie=0;go(A,E.run,5.2,dt);stand(A);return}
     A.a=A.home+Math.sin(now()*2.3)*.22;A.lie=E.k==='cat'?1:0;A.arm=E.k==='tag'?4:0;stand(A);
     if((E.fx=(E.fx||0)-dt)<0&&d<40){E.fx=rnd(.5,1.3);if(E.k==='cat'){Snd.nz(.35,2600,{v:.05,to:1900});FX8.emit(4,V3(A.x,A.y+.5,A.z),{c:'#ffc46a',sp:4,life:.4,s:.05,g:9})}if(E.k==='tag')Snd.nz(.3,4200,{v:.03});if(E.k==='smash')Snd.nz(.12,3400,{v:.06})}return
    }
    if(E.thanks>0&&(E.thanks-=dt)<=0)shout(E.V,'Thank you. For real.','#9affc8');
    if(E.fight&&fight)return;
    if(E.done){if(A&&here(A)&&A.up){E.off??={x:A.x+Math.sin(E.q.a+Math.PI)*60,z:A.z+Math.cos(E.q.a+Math.PI)*60};go(A,E.off,2.7,dt)}if(here(E.V))face(E.V,P,dt)}
    else{if(!A||!here(A)||!here(E.V)){end();return}face(A,E.V,dt);A.arm=9;face(E.V,d<4?P:A,dt);if((E.fx=(E.fx||0)-dt)<0&&d<24){E.fx=rnd(2.6,4);shout(A,pick(E.D.l),'#ff9a8a')}}
    if(E.B&&here(E.B)){if(E.done||d<8)go(E.B,at(E,1.1,1.2),1.7,dt,.35);else E.B.v=0;if(d<8&&!E.bs){E.bs=1;shout(E.B,'I’m with you. Both of you.','#9affc8')}}
    for(const p of E.L)if(here(p)&&p.mesh)stand(p)
   },
   hand(){const E=on;if(!E||driving()||fight)return null;if(E.kind==='hate'){if(!E.done&&dist(E.V,P)<3.2)return ['Stand with them',()=>stand_(E)];return !E.done&&!E.shot&&dist(E,P)<18&&sees(E,18)?['Take a picture',()=>{flash();snap(E)}]:null}
    return !E.shot&&!E.gone&&E.bye===undefined&&sees(E,18)?['Take a picture',()=>{flash();snap(E)}]:null},
   pins:()=>[],clear(){end();fuse=0}}
 })();

 /* ==== goons who come for you: on the street, and on the train ==== */
 const Ambush=(()=>{
  let t=rnd(45,75),since2=0,open=null,pend=null,line=null;
  function street_(){
   const n=level(),pool=Goons.pool();UI.toast('AMBUSH!','Goons found you on '+street(Rebuild.nearestStreet(P.x,P.z)?.[0]||'the street')+'.',2.6);Snd.play('alarm');
   return start(Array.from({length:Math.min(6,2+(n/7|0))},()=>pick(pool)),{max:4,win(){Ride.earn(3+(n/6|0),'Block’s clear');mend(10);Snd.play('crowd')}})
  }
  const doors=()=>{const r=riding();if(!r)return null;if(r===Trains.ride)return r.o.open;return Metro.states().find(q=>q.k===r.k)?.open??0};
  function train(){
   if(fight||!riding())return false;const n=level();UI.toast('They got on too','Goons, coming down the car.',2.4);Snd.play('alarm');
   return start(Array.from({length:Math.min(5,2+(n/8|0))},()=>pick(Goons.pool(1))),{max:2,ride:riding,win(){Ride.earn(5+(n/5|0),'The whole car chipped in');mend(10);Snd.play('crowd')}})
  }
  return {k:'ambush',street:street_,train,off(k){if(k==='ambush'||k==='trains')end(false)},
   update(dt){
    // from one stop to the next is a leg. After two quiet ones they may board.
    const o=doors();if(o===null){open=null;pend=null}
    else{if(open!==null&&open>.4&&o<=.4){since2++;const p=since2<2?0:.3+.12*(since2-2);if(may('trains')&&!fight&&Math.random()<p)pend=rnd(1.2,2.6)}open=o;if(pend!==null&&(pend-=dt)<0){pend=null;since2=0;train()}}
    if(!may('ambush')||!calm()||driving()||Rebuild.mode()!=='on foot'||Quests.near)return;if((t-=dt)<0){t=rnd(55,100);street_()}
   },hand:()=>null,pins:()=>[],clear(){end(false);pend=null}}
 })();

 /* ==== traffic gone wrong: the daredevil, and the driver who has had enough ==== */
 const Fuss=(()=>{
  const WAIT=30,BUS=60,NEAR=6.5;let CHANCE=.01,told=0;
  /* One in a hundred who wait at a kerb walks anyway, and drivers don't see them. */
  function wrap(){
   const f=Walkways.go;Walkways.go=function(x,z,a,len,pace){
    if(f.apply(this,arguments))return true;if(!may('traffic'))return false;const p=Crowd.a.find(p=>p.x===x&&p.z===z&&p.mode==='cross');if(!p||!p.l?.cross||p.pal)return false;
    if(p.leg!==p.l){p.leg=p.l;p.brave=Math.random()<CHANCE;p.dare=0}if(!p.brave||p.wt<1.2)return false;p.dare=1;return true
   }
  }
  /* How far beyond the bumper, or null when it isn't in front. */
  function gap(b,o,w){const dx=o.x-b.x,dz=o.z-b.z,u=dx*b.fx+dz*b.fz-b.L;return u>-1.2&&u<NEAR&&Math.abs(dx*b.fz-dz*b.fx)<w&&Math.abs((o.h0??o.y)-b.y)<2.2?u:null}
  function me(b,w){const v=driving();if(!v)return Hero.inside()||Hero.down||Rebuild.flight?null:gap(b,P,w);const s=CarCrash.size(v.K),r=Math.abs(Math.cos(v.h)*b.fz+Math.sin(v.h)*b.fx),L=lerp(s.w,s.L,r);return gap({...b,L:b.L+L},v,.9+lerp(s.L,s.w,r))}
  function patience(o,u,held,dt,wait){
   const warn=wait-8;if(o.rage>0){o.rage-=dt;if(u===null&&o.rage<2.4)o.rage=0;return}if(u===null||!held){o.fed=Math.max(0,(o.fed||0)-dt*.5);return}
   const was=o.fed||0;o.fed=was+dt;if(was<warn&&o.fed>=warn||o.fed>warn&&Math.floor(o.fed/2.5)!==Math.floor(was/2.5))Snd.play('honk');
   if(was<warn&&o.fed>=warn&&now()>told){told=now()+20;UI.toast('They’re done waiting','Get out of the road!',4)}if(o.fed>=wait){o.fed=0;o.rage=3}
  }
  function hit(b,v){
   const {x,y,z}=P;Guns.grounded(()=>{Boom.show(x,y+.7,z,3.4);Boom.mark(x,groundY(x,z,y+1),z,3)});Snd.play('boom');Snd.play('hit');Game.shake(.7);const c=driving();
   if(c){c.rd.vx+=b.fx*9;c.rd.vz+=b.fz*9;CarCrash.harm(c,40);Hero.hurt(35)}else{P.kx+=b.fx*18;P.kz+=b.fz*18;Hero.hurt(999);if(Hero.down)UI.toast('You held up traffic for too long','',4)}Crowd.alarm(x,z,40)
  }
  return {k:'traffic',FedUp:{WAIT,BUS},get chance(){return CHANCE},set chance(v){CHANCE=v},wrap,off(){},hand:()=>null,pins:()=>[],
   update(dt){
    for(const p of Crowd.a)if(p.dare&&p.mode!=='cross')p.dare=0;
    const ok=may('traffic');
    if(typeof Traffic!=='undefined')for(const c of Traffic.a){
     if(!(c.fed>0||c.rage>0)&&(!c.box||c.v>.6))continue;if(!ok){c.fed=c.rage=0;continue}const b={x:c.x,y:c.y,z:c.z,fx:Math.sin(c.a),fz:Math.cos(c.a),L:c.L},u=me(b,1.7);patience(c,u,c.v<1.7&&!c.hold,dt,WAIT);
     if(c.rage>0&&u!==null&&u<.95&&(c.v>3||c.rage<1.5)){c.rage=0;hit(b,c.v);c.v*=.4}
    }
    for(const b of Buses.live){if(Buses.ride?.b===b||!b.near&&!(b.fed>0))continue;if(!ok){b.fed=b.rage=0;continue}const q={x:b.p.x,y:b.p.y,z:b.p.z,fx:-Math.sin(b.p.yaw),fz:-Math.cos(b.p.yaw),L:b.spec.front},u=me(q,1.6);patience(b,u,b.v<.5&&!b.stop&&b.block>0,dt,BUS);if(b.rage>0&&u!==null&&u<1.05&&(b.v>3||b.rage<1.5)){b.rage=0;hit(q,b.v);b.v*=.3}}
   },clear(){for(const c of Traffic.a)c.fed=c.rage=0;for(const b of Buses.live)b.fed=b.rage=0}}
 })();
 parts.push(Neighbors,Marks,Scenes,Ambush,Fuss);

 /* ==== all together ==== */
 function hand(){
  if(Hero.down||Hero.inside()||Rebuild.flight||Trouble.hand())return null;for(const p of parts){const h=p.hand?.();if(h)return h}return null
 }
 function excuse(k,p){
  if(k==='shot')return !!fight||goons.length>0||now()-since<6;if(k!=='hurt'&&k!=='down')return false;return !!p&&Scenes.struck(p)
 }
 function init(){
  ready=true;ask=Hud.line('high');ask.id='event-ask';bar=document.createElement('div');bar.id='nuts';bar.style.display='none';bar.innerHTML='<i></i><b></b>';document.body.append(bar);
  Guns.people.push(()=>goons);Fuss.wrap();const f=Crowd.excuse;Crowd.excuse=(k,...v)=>f?.(k,...v)||excuse(k,...v);
  const pins=Quests.pins;Quests.pins=()=>[...pins(),...marks().map(q=>({color:'#ff8a1a',done:false,me:false,stop:true,...q}))];
  const mini=Quests.mini;Quests.mini=(g,x,z,k,c)=>{for(const p of parts)p.draw?.(g,x,z,k,c);mini(g,x,z,k,c);for(const q of marks()){let u=(q.x-x)*k,v=(q.z-z)*k;const d=Math.hypot(u,v);if(d>c-18){u*=(c-18)/d;v*=(c-18)/d}dot(g,c+u,c+v,q.color||'#ff8a1a',q.b||'!')}};
  const b=document.createElement('button');b.textContent='Random events';b.onclick=()=>open();document.querySelector('#navigator section')?.append(b)
 }
 const marks=()=>[...parts.flatMap(p=>p.pins?.()||[]),...(mission?.x===undefined?[]:[{name:mission.n,lines:[mission.txt],x:mission.x,z:mission.z}])];
 function dot(g,u,v,c,t){g.save();g.fillStyle=c;g.strokeStyle='#0a2635';g.lineWidth=4;g.beginPath();g.arc(u,v,13,0,TAU);g.stroke();g.fill();g.fillStyle='#1b1c1e';g.font='800 20px "Barlow UI",system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(t,u,v+1);g.restore()}
 // E belongs to an event while one is within reach, ahead of car doors and food stands.
 addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!ready||Hud.paused||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel'))return;const h=hand();if(!h)return;e.stopImmediatePropagation();e.preventDefault();h[1]()},true);
 let was=null;
 function update(dt,live){
  if(!ready)init();if(dt<=0)return;
  if(was&&dist(was,P)>120)travel();was={x:P.x,z:P.z};
  if(!live){board();return}
  search();if(nuts){const w=nuts;w.p+=w.d*dt*.8;if(w.p>1){w.p=1;w.d=-1}if(w.p<0){w.p=0;w.d=1}const E=Neighbors.on;if(!E||dist(E,P)>6)nuts=null}
  battle(dt);run(dt);for(const p of parts)p.update(dt);board()
 }
 /* Somewhere else all of a sudden. Marks far away go by themselves. */
 function travel(){looks.length=0;for(const p of parts)p.travel?.();if(!fight?.ride)end(false);if(mission){mission.quiet=1;finish(false)}Neighbors.stop();Scenes.end()}
 function clear(){looks.length=0;end(false);for(const e of[...goons])away(e);for(const s of flying)s.m.removeFromParent();flying.length=0;if(mission){mission.quiet=1;finish(false)}for(const p of parts)p.clear?.()}
 /* ---- the page behind Esc: what may happen, and disasters by hand ---- */
 let page=null;
 function open(){
  if(!page){page=document.createElement('dialog');page.id='events';page.setAttribute('aria-label','Random events');document.body.append(page);page.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.off)toggle(b.dataset.off);else if(b.dataset.rate)Disasters.rate(b.dataset.rate);else if(b.dataset.start){const why=Disasters.blocked();if(why){draw(why);return}page.close();document.querySelector('#pause')?.close?.();setTimeout(()=>Disasters.start(b.dataset.start),60);return}else if(b.dataset.stop)Disasters.stop();else{page.close();return}draw()})}
  draw();if(!page.open)page.showModal()
 }
 function draw(why=''){
  const D=typeof Disasters==='undefined'?null:Disasters;
  page.innerHTML=`<header><h2>Random events</h2><button aria-label="Close">Close</button></header><p>Switch off what you don’t want to happen by itself.</p><div class="kinds">${Object.entries(NAMES).map(([k,n])=>`<button data-off="${k}" aria-pressed="${!S().off[k]}"><span>${n}</span><em>${S().off[k]?'Off':level()<LEVEL[k]?'From level '+LEVEL[k]:'On'}</em></button>`).join('')}</div>`
   +(D?`<h3>Natural disasters</h3><div class="rate">${[['off','Off'],['occasional','Every 4 to 7 minutes'],['frequent','Every 30 to 60 seconds']].map(([k,n])=>`<button data-rate="${k}" aria-pressed="${S().rate===k}">${n}</button>`).join('')}</div><p aria-live="polite">${why||'Or start one now. You get a 6 second warning, and $30 the first time you live through each.'}</p><div class="disasters">${D.current?'<button data-stop="1">End the '+D.current.def.name.toLowerCase()+'</button>':Object.entries(D.types).map(([k,d])=>`<button data-start="${k}" style="--accent:${d.color}">${D.icon(k)}<b>${d.name}${S().survived[k]?' ✓':''}</b><small>${d.hint}</small></button>`).join('')}</div>`:'')
 }
 return {LEVEL,NAMES,S,may,calm,forget,update,clear,open,toggle,seek,place,folk,actor,stand,go,face,release,gone,here,dance,rows,start,goon,goons,begin,finish,reward,raise,mend,shout,excuse,parts,brain,flying,Neighbors,Marks,Scenes,Ambush,Fuss,street,loaded,dist,driving,pace,get fight(){return fight},get mission(){return mission},hand,/* E is an event's just now: nobody else shows a line about it */get asking(){return said}}
})();
