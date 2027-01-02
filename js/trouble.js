/* trouble.js: things that go wrong on the street without the player's doing.
   From the original game's street-drama.js, shootings.js, owners.js,
   pickpocket.js and posse.js, with their odds, numbers and words.

   Now and then somebody in the crowd pulls a knife on somebody else, or, more
   rarely, a gun: one, or a spree. People run. Come close and you are next. Any
   hit ends it, and hitting them is no crime. The police who come for them are a
   posse of their own: they chase, cuff and walk them to the car, or shoot when it
   has gone far, and none of it is heat for you until you attack one of them.
   A few people carry a gun of their own and shoot back, at you too.
   And there are pickpockets, who go for you if you have $10 on you, and for
   other people's wallets if you don't. Both can be got back.

   Everybody here is one of the crowd (crowd.js): p.held means their feet are
   ours, p.keep that Crowd must not take them away, p.code how the arm is held.
   The officers and patrol cars move with police.js (Police.kit). */
'use strict';
const Trouble=(()=>{
 const P=Game.P,L=[],men=[],cars=[],armed=[],down=[],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),K=Police.kit;
 const EVERY=150,KNIFE=.3,TURN=.4,CUTMAN=38,EXCUSE=12,SPREE=.3,MOST=100,YOU=7,GUNS_=.03,MORE=.3,GUNMOST=4,REACH=13,AIM=.6,GUNYOU=15,WAIT=.7,SHOOT=10,now=()=>U.time.value;
 let ready=false,on=true,since=-99,told=0,heard=0,lastFoe=-999,siren=0,note=0,safe=0;
 const driving=()=>typeof Driver!=='undefined'&&Driver.on||null,pace=()=>{const v=driving();return v?Math.abs(v.v):Math.hypot(P.kx,P.kz)};
 const here=p=>Crowd.a.includes(p),where=p=>p.flat&&p.body?.P?.[0]||p,ear=(p,r)=>dist(p,P)<r;
 /* The dice of the original: thrown every so many seconds, and then it happens at some moment before the next throw. */
 const dice=(every,chance,start)=>{let t=0,at=null;return dt=>{if(t<=0){t=every;at=Math.random()<chance?every*Math.random():null}t-=dt;if(at!==null&&t<=at&&start())at=null}};
 /* Nothing solid between two people. */
 function sight(a,b,low=1.4){const o=V3(a.x,a.y+low,a.z),d=V3(b.x-a.x,b.y+1.15-a.y-low,b.z-a.z),l=d.length();return l<.8||Guns.wall(o,d.divideScalar(l),l)>l-.4}
 /* ---- borrowing people from the crowd ---- */
 const free=p=>p.civ&&!p.cop&&p.up&&!p.held&&!p.keep&&p.way&&p.f0>.5&&p.hp>0&&p.mode!=='sit';
 function claim(p){if(p.pal){p.pal.pal=null;p.pal=null}if(p.mode==='sit')p.y+=.05;Object.assign(p,{mode:'walk',on:null,l:null,talk:0,hold:0,pause:0,fear:0,held:true,keep:1})}
 /* Back to the nearest sidewalk: it may be a different one by now. */
 function rejoin(p){
  let l=1e9;for(const r of Walkways.near(p.x,p.z,50))for(const w of r.sides||[])for(const q of w.q){const m=(q.lo+q.hi)/2,d=Math.hypot(q.x+q.nx*m-p.x,q.z+q.nz*m-p.z);if(d<l&&Math.abs(q.y-p.y)<2){l=d;p.way=w;p.s=q.s}}
  p.mode='walk';p.l=null;p.held=false
 }
 function let_(p){if(!here(p))return;p.code=undefined;p.keep=0;p.prey=null;p.level=0;if(p.held)rejoin(p)}
 /* A tick towards q at speed sp, stopping short of it. How far it still is. */
 function go(p,q,sp,dt,stop=.95){
  const d=dist(p,q),b=p.legs??={turn:0,side:Math.random()<.5?1:-1,v:0};b.x=p.x;b.y=p.y;b.z=p.z;const r=K.walk(b,q,d>stop?Math.min(sp,(d-stop+.1)/Math.max(dt,.001)):0,dt);
  p.x=b.x;p.y=b.y;p.z=b.z;p.gv=b.v/1.45;p.a+=clamp(angDiff(p.a,d>stop?r.a:Math.atan2(q.x-p.x,q.z-p.z)),-7*dt,7*dt);return dist(p,q)
 }
 /* Stand, turn and aim. True once they are on target. */
 function face(p,q,dt){p.gv=damp(p.gv,0,10,dt);const a=angDiff(p.a,Math.atan2(q.x-p.x,q.z-p.z));p.a+=clamp(a,-7*dt,7*dt);return Math.abs(a)<.15}
 /* On the run they go along the sidewalks like the rest of the crowd, away from q. */
 function bolt(p,q,run){p.code=undefined;rejoin(p);p.keep=1;p.run=run;scared(p,q);dodge(p,q)}
 function scared(p,q){p.fear||={x:0,z:0,gun:0,far:60};p.fear.x=q.x;p.fear.z=q.z;p.ft=9;p.hush=9}
 function dodge(p,q){if(p.mode!=='walk'||!p.way)return;const t=Walkways.spot(p.way,p.s,p.f,{});if((Math.sin(t.a)*(q.x-p.x)+Math.cos(t.a)*(q.z-p.z))*p.d>0)p.d*=-1}
 /* ---- what they hold ---- */
 function knifeMesh(){const g=new GB();g.box(0,0,-.05,.026,.034,.11,'#20242a');g.box(0,0,.015,.06,.02,.014,'#8d979f');g.box(0,.003,.11,.006,.03,.18,'#dfe6ea',{glow:.15});g.box(0,-.004,.205,.005,.016,.03,'#dfe6ea');return show(g)}
 function gunMesh(){const g=new GB();GUNM.sidearm(g);return show(g)}
 const show=g=>{const m=g.mesh(MAT.vc,false);m.name='Trouble';W.scene.add(m);return m};
 /* It follows the hand: the same joints as in kit.js, shoulder, elbow, and .31 on to the palm. */
 function poseKnife(e){
  const p=e.a,u=e.face?reach(e):0,s=Math.sin(p.a),c=Math.cos(p.a),k=p.sc,A=.2+.8*u,B=A+1.35-1.05*u,h=JOINT.sh-JOINT.el,l=!e.face&&running(p.code??0)?LEAN:0,
   f0=h*Math.sin(A)+.31*Math.sin(B),y0=JOINT.sh-JOINT.hip-h*Math.cos(A)-.31*Math.cos(B),f=(y0*Math.sin(l)+f0*Math.cos(l))*k,r=-.2*k;
  e.m.position.set(p.x+s*f+c*r,p.y+.02+(JOINT.hip+y0*Math.cos(l)-f0*Math.sin(l))*k,p.z+c*f-s*r);e.m.rotation.set(-.1,p.a,0,'YXZ')
 }
 function poseGun(p,m,aim){
  const k=p.sc,el=aim?.16:1.22,sh=aim?1.36:.08,turn=(y,z,y0,a)=>[y0+(y-y0)*Math.cos(a)+z*Math.sin(a),-(y-y0)*Math.sin(a)+z*Math.cos(a)],l=!aim&&running(p.code??0)?LEAN:0;
  const [y1,z1]=turn(.8,.03,JOINT.el,el),[y2,z2]=turn(y1,z1,JOINT.sh,sh),[y,z]=turn(y2,z2,JOINT.hip,-l),s=Math.sin(p.a),c=Math.cos(p.a),f=z*k,r=-.235*k;
  m.position.set(p.x+s*f+c*r,p.y+.02+y*k,p.z+c*f-s*r);m.rotation.set(el+sh-l-Math.PI/2,p.a+Math.PI,0,'YXZ');m.scale.setScalar(k)
 }
 /* ---- one round from somebody's hand ---- */
 function aimed(p,q,miss){const o=V3(p.x+Math.sin(p.a)*.6,p.y+1.38,p.z+Math.cos(p.a)*.6),D=V3(q.x,q.y+1.15,q.z).sub(o).normalize();if(miss){D.x+=rnd(-.09,.09);D.z+=rnd(-.09,.09)}return {o,D}}
 function bang(o,D,d){const w=Guns.wall(o,D,d);Guns.streak(o,o.clone().addScaledVector(D,w),'pistol',w<d);FX8.emit(3,o,{c:'#ffe08a',sp:1.5,life:.08,s:.09,g:0});if(Math.hypot(o.x-P.x,o.z-P.z)<110)Arms.noise('pistol')}
 /* At the player. They are no marksmen: it can miss, hit a wall, your car or you. */
 function fire(p,why){
  const v=driving(),d=dist(p,P),{o}=aimed(p,P),D=V3(P.x-o.x,P.y+(v?.85:1.15)-o.y,P.z-o.z).normalize(),s=.06+d*.0012+pace()*.003;D.x+=rnd(-s,s);D.y+=rnd(-s,s)*.7;D.z+=rnd(-s,s);D.normalize();
  const wall=Guns.wall(o,D,60);let h=null;if(v){if(Math.abs((P.x-o.x)*D.z-(P.z-o.z)*D.x)<1.1&&wall>d-3)h={t:d,car:1}}else h=Hit.one(o,D,wall,{kind:'me',q:{a:P.yaw+Math.PI},x:P.x,y:P.y,z:P.z,s:Hero.size},null);
  bang(o,D,h?h.t:Math.min(60,d+14));if(!h||safe>0)return;safe=.2;if(h.car){CarCrash.harm(v,8);if(Math.random()<.35)harm(9,why);return}harm(14*(h.part==='head'?2:/Leg|legs/.test(h.part)?.7:1),why)
 }
 function harm(n,why){if(Hero.down)return;Hero.hurt(n);if(Hero.down)UI.toast(why,'',4)}
 /* ---- the one with the knife, or the gun ----
    L holds them all: a the attacker, v whoever is next, left how many more there will be, n how many there were, phase
    'hunt' after a victim, 'you' after the player, 'run' getting away, 'held' by the police. */
 const of=p=>L.find(e=>e.a===p),spree=(lo=1,hi=MOST)=>lo+Math.floor(Math.random()*(hi-lo+1));
 function begin(a,v,left,o={}){
  claim(a);a.foul=1;a.level=Skills.me();const e={a,v,left,mug:!!o.mug,big:left>10||!!o.high,high:!!o.high,gun:!!o.gun,n:0,vt:0,tries:0,cuts:0,calm:0,rt:0,jab:o.gun?.9:.35,phase:'hunt',m:o.gun?gunMesh():knifeMesh()};L.push(e);Snd.play('swish');return e
 }
 /* Two people on the same sidewalk, near enough to notice and not in your face. */
 function start(left,o){
  const A=Crowd.a.filter(p=>free(p)&&!p.fear&&p.mode!=='cross'&&dist(p,P)>9&&dist(p,P)<40);let best=null,least=1e9;
  for(const a of A)for(const b of A){if(a===b)continue;const d=dist(a,b);if(d<1.2||d>14||Math.abs(a.y-b.y)>1)continue;const s=Math.abs(d-5)+dist(b,P)*.3+(inView(b.x,b.z)?0:12);if(s<least&&open(a,b,d)){least=s;best=[a,b]}}
  return best?begin(best[0],best[1],left,o):null
 }
 function open(a,b,d){for(let u=.6;u<d;u+=.6)if(Walkways.road(a.x+(b.x-a.x)*u/d,a.z+(b.z-a.z)*u/d))return false;return sight(a,b)}
 /* From dev mode: whoever is about will do. */
 function force(left,o){
  const near=p=>dist(p,P)+(inView(p.x,p.z)?0:25),A=Crowd.a.filter(p=>free(p)&&dist(p,P)>4&&dist(p,P)<70&&Math.abs(p.y-P.y)<6).sort((a,b)=>near(a)-near(b)),a=A.slice(0,12).find(p=>next(p))||A[0];
  return a?begin(a,next(a),left,o):null
 }
 /* The nearest one they can get to. Officers on their round are left alone. */
 function next(p,least=28,anywhere,skip){
  const c=[];for(const q of Crowd.a){if(q===p||q===skip||!q.up||q.cop||q.keep&&!q.own?.foe||q.prey||Math.abs(q.y-p.y)>1.2)continue;const d=dist(p,q);if(d<least)c.push([d,q])}
  c.sort((a,b)=>a[0]-b[0]);if(anywhere)return c[0]?.[1]||null;for(let i=0;i<Math.min(6,c.length);i++)if(sight(p,c[i][1]))return c[i][1];return null
 }
 /* Whoever stands between them and you, nearest first. */
 function between(p,skip){
  const dx=P.x-p.x,dz=P.z-p.z,D=Math.hypot(dx,dz)||1;let best=null,least=Math.min(D,9);
  for(const q of Crowd.a){if(q===p||q===skip||!q.up||q.cop||q.keep||Math.abs(q.y-p.y)>1.2)continue;const x=q.x-p.x,z=q.z-p.z,u=(x*dx+z*dz)/D;if(u<-.6||u>least||Math.abs(x*dz-z*dx)/D>2.4||!sight(p,q))continue;least=u;best=q}return best
 }
 /* Is whoever they picked still there? Somebody with an attack of their own is nobody's victim. */
 const same=e=>!!e.v&&here(e.v)&&e.v.up&&!of(e.v)&&(!e.v.prey||e.v.prey===e);
 /* You are only next if nobody else is closer. */
 const closer=(e,by=0)=>!!next(e.a,dist(e.a,P)-by,false,e.skip);
 function sees(e){
  const p=e.a;return e.n>0&&!(e.calm>0)&&!Hero.down&&!Hero.inside()&&!Rebuild.flight&&(e.gun||!driving())&&dist(p,P)<(e.gun?GUNYOU:e.big?16:YOU)&&Math.abs(P.y-p.y)<(e.gun?3:1.6)&&near(p)>14&&sight(p,P)&&!closer(e)
 }
 function act(e,dt){
  const p=e.a;e.face=false;if(e.phase==='held')return held(e,dt);if(!p.up){e.aim=false;return}if(e.phase==='run'){if(!(e.gun?fight(e,dt):turnOn(e,dt))&&!p.held&&p.code!==undefined)p.code=undefined;away(e,dt);return}
  e.calm-=dt;if(e.phase!=='you'&&(e.st=(e.st||0)-dt)<0&&(e.st=.15,sees(e))){e.phase='you';e.yt=0;e.jab=e.gun?1:.5;e.blind=0;release(e);UI.toast('They saw you','Run, or put them down.',2.6);Snd.play('alarm')}
  if(e.phase==='you')you(e,dt);else hunt(e,dt)
 }
 function hunt(e,dt){
  const p=e.a;if(e.n&&!e.big&&near(p)<20)return flee(e);
  if(!same(e)||(e.vt+=dt)>(e.big?9:14)){
   if(same(e))e.skip=e.v;release(e);let v=e.tries++>(e.big?40:3)?null:next(p,e.big?50:28,false,e.skip);
   // set on many: nobody in sight only means round the next corner
   if(!v&&e.big){if((e.look=(e.look||0)-dt)<0){e.look=.5;v=next(p,130,true,e.skip)}else e.tries--;if(!v&&(e.idle=(e.idle||0)+dt)<25){p.gv=damp(p.gv,0,10,dt);return}}
   if(!v)return flee(e);choose(e,v)
  }
  strike(e,dt)
 }
 /* skip is somebody they could not get at. */
 function choose(e,v){release(e);e.v=v;e.vt=e.cuts=e.idle=0;e.held=0;e.jab=e.gun?.5:.35}
 function strike(e,dt){
  const p=e.a,v=e.v;if(e.gun)return shoot(e,dt);const d=go(p,v,e.n||e.phase==='you'?e.big?7.2:6.1:2.7,dt); // faster than people run
  if(d>1.05){e.jab=.35;return}
  // Face to face: the other one stops, and it goes quickly.
  e.face=true;if(!e.held){e.held=1;if(!v.own)claim(v);v.prey=e}v.gv=damp(v.gv,0,10,dt);v.a+=clamp(angDiff(v.a,Math.atan2(p.x-v.x,p.z-v.z)),-6*dt,6*dt);
  if((e.jab-=dt)<=0){e.jab=e.big?.26:.42;cut(e,(v.x-p.x)/(d||1),(v.z-p.z)/(d||1))}
 }
 /* 0 the arm drawn back, 1 stretched out. */
 const reach=e=>clamp(1-Math.abs(e.jab-.06)/.16);
 function cut(e,x,z){
  const v=e.v,D=V3(x,.25,z),last=++e.cuts>=(e.big?2:3);if(ear(v,45)){if(!e.gun)Snd.play('swish');Snd.play('hit')}
  if(!last){Impact.hit(v.x,v.y,v.z,'chest',60,D);return}
  e.n++;e.left--;e.tries=0;e.v=null;e.held=0;v.hp=1;Crowd.strike(v,130,D,3,false);Crowd.alarm(v.x,v.z,e.gun?45:23,e.gun);call(e);if(e.left<1)flee(e)
 }
 function release(e){const v=e.v;if(e.held&&same(e)){v.prey=null;if(!v.own){let_(v);Crowd.scare(v,{x:e.a.x,z:e.a.z,gun:e.gun,far:60})}}e.v=null;e.held=0}
 /* Faster than you walk, slower than you run. */
 function you(e,dt){
  const p=e.a;if(!e.gun&&!e.mug){
   // and nobody on the way to you is spared
   if(!same(e)||(e.vt+=dt)>5){if(same(e))e.skip=e.v;if(e.v)release(e);if((e.bt=(e.bt||0)-dt)<0){e.bt=.2;const q=between(p,e.skip);if(q)choose(e,q)}}
   if(e.v)return strike(e,dt)
  }
  const d=e.gun?dist(p,P):go(p,P,5.6,dt,1.05);e.yt+=dt;const other=e.left>0&&(e.nt=(e.nt||0)-dt)<0&&(e.nt=.4,closer(e,1.5));let over=other||near(p)<14||Hero.down||Hero.inside();
  if(e.gun){const see=d<30&&sight(p,P);e.blind=see?0:e.blind+dt;e.aim=see;over||=e.yt>7||e.blind>1.5;if(!over){if(face(p,P,dt)&&(e.jab-=dt)<=0&&see){e.jab=rnd(.8,1.3);fire(p,'Somebody shot you');loud(e)}return}}
  else over||=e.yt>11||d>20||!!driving();
  if(over){e.aim=false;e.calm=other?1.5:e.gun?15:12;e.phase='hunt';e.v=null;if(e.left<1)flee(e);return}
  if(d>1.25){e.jab=Math.max(e.jab,.22);return}e.face=true;if((e.jab-=dt)<=0){e.jab=.62;Snd.play('swish');harm(e.mug?10:15,'Somebody with a knife got you');if(e.mug){e.n=1;UI.toast('They stabbed you','And now they run.',3);call(e);flee(e)}}
 }
 /* ---- with a gun: they keep their distance, aim, and may miss ---- */
 function shoot(e,dt){
  const p=e.a,v=e.v,d=dist(p,v);if((e.lt=(e.lt||0)-dt)<0){e.lt=.15;e.los=sight(p,v)}
  if(d>REACH||!e.los){e.aim=false;e.jab=Math.max(e.jab,.5);go(p,v,e.n?5.4:2.7,dt);return}
  // whoever is closest now, not whoever was when they picked
  if((e.nt=(e.nt||0)-dt)<0){e.nt=.6;const q=next(p,d-2,false,e.skip);if(q&&q!==v){choose(e,q);return}}
  e.aim=true;const on=face(p,v,dt);if((e.jab-=dt)>0||!on)return;
  e.jab=rnd(.5,.9);const hit=Math.random()<AIM,{o,D}=aimed(p,v,!hit);bang(o,D,hit?d:d+12);loud(e);if(hit&&e.phase!=='run'){e.cuts=9;cut(e,D.x,D.z);if(e.phase==='run')e.aim=false}
 }
 /* The first shot anybody hears is what makes them run. */
 function loud(e){const p=e.a;if(!e.loud)stand(e);Crowd.alarm(p.x,p.z,45,1);if(!e.loud){e.loud=1;call(e);if(ear(p,110))UI.toast('Shots fired','Get out of sight.',3.4)}}
 /* On the run they stop now and then, turn round and fire at the officer behind them. True: standing there. */
 function fight(e,dt){
  const p=e.a,stop=()=>{if(p.held){rejoin(p);p.keep=1}e.aim=false;return false};if(!men.includes(e.cop))e.cop=null;if((e.back=(e.back??1)-dt)>0)return stop();
  if(!(e.rounds>0)){let b=null,l=26;for(const o of men){const d=dist(o,p);if(o.up&&d<l&&d>3&&Math.abs(o.y-p.y)<3&&sight(p,o)){l=d-(o===e.cop?5:0);b=o}}if(!b){e.back=.5;return stop()}e.cop=b;e.rounds=Math.random()<.5?3:2;e.jab=.28;e.stood=0}
  const o=e.cop;if(!o||(e.stood+=dt)>2.2){e.rounds=0;e.back=rnd(1,2);return stop()}
  p.held=true;e.aim=true;const d=dist(o,p);if(face(p,o,dt)&&(e.jab-=dt)<=0){e.jab=rnd(.35,.6);e.rounds--;const hit=Math.random()<clamp(.62-d/60,.2,.55),s=aimed(p,o,!hit);bang(s.o,s.D,hit?d:d+12);if(hit)struckMan(o,rnd(18,30),s.D,e);if(!(e.rounds>0))e.back=rnd(1.3,2.4)}return true
 }
 /* An officer right behind somebody with a knife: TURN of them don't keep running, but turn round and use it. That goes for one officer and a few cuts,
    then they run on. From then on the police shoot (e.fought). True: busy with it. */
 function turnOn(e,dt){
  const p=e.a,stop=()=>{e.cop=null;e.stood=0;if(p.held){rejoin(p);p.keep=1}return false};if(e.mug||e.fought>3)return false;
  let o=e.cop;if(o&&!men.includes(o))return stop();
  if(!o){if((e.back=(e.back||0)-dt)>0)return false;e.back=.2;let l=3.4;for(const q of men){const d=dist(q,p);if(q.up&&d<l&&Math.abs(q.y-p.y)<1.5){l=d;o=q}}if(!o||e.dare===false)return false;
   e.dare??=Math.random()<TURN;if(!e.dare)return false;e.cop=o;e.stood=0;e.jab=.45}
  if((e.stood+=dt)>3.5){e.dare=false;return stop()}
  p.held=true;e.face=true;if(go(p,o,5.6,dt,1.05)>1.35){e.jab=Math.max(e.jab,.25);return true}
  if((e.jab-=dt)<=0){e.jab=.55;e.fought=(e.fought||0)+1;if(ear(p,45)){Snd.play('swish');Snd.play('hit')}if(e.fought===1&&ear(p,110)){shout('Officer stabbed! Open fire!')}struckMan(o,CUTMAN,V3((o.x-p.x),.25,(o.z-p.z)).normalize(),e);if(!men.includes(o)||e.fought>3){e.dare=false;return stop()}}return true
 }
 /* ---- getting away ---- */
 function flee(e){const p=e.a,q=close(p)||P;release(e);e.phase='run';e.left=0;e.aim=false;e.turn=0;if(p.up)bolt(p,q,rnd(4.9,6.4))}
 function away(e,dt){
  const p=e.a,q=close(p),d=q?dist(q,p):1e9;e.rt+=dt;p.keep=1;if(!p.held)scared(p,q||P);if((e.turn-=dt)<0&&d<18){e.turn=4;dodge(p,q)}
  // With two officers or more on them there is no getting away: they tire, and nobody loses sight of them.
  if(men.filter(o=>o.e===e&&dist(o,p)<60).length>1){e.lost=0;e.rt=Math.min(e.rt,60);p.run=Math.min(p.run,3.9);return}
  e.lost=d>45?(e.lost||0)+dt:0;if(!(e.wait>0)&&(e.lost>(cars.length?9:25)||e.rt>90)){if(e.n&&ear(p,100))UI.toast('They got away',e.n>1?`${e.n} people down, and nobody in cuffs.`:'The police lost them.',3.4);end(e)}
 }
 function end(e){
  const i=L.indexOf(e);if(i<0)return;release(e);L.splice(i,1);e.over=1;disposeTree(e.m);const p=e.a;if(!here(p))return;let_(p);if(!inView(p.x,p.z)||!ear(p,60))Crowd.drop(p)
 }
 function tend(e){
  const p=e.a;if(!here(p)||dist(p,P)>230){end(e);return}p.code=p.up&&e.phase!=='held'?e.gun?gait(p.gv,e.aim?4:3):e.face?20+reach(e):gait(p.gv,1):undefined;
  e.m.visible=p.up&&e.phase!=='held'&&dist(p,EYE.p)<130;if(e.m.visible)e.gun?poseGun(p,e.m,e.aim):poseKnife(e)
 }
 /* Somebody is attacking or robbing people right here, or was a moment ago: shooting then is no crime. */
 function live(r=90){if(L.some(e=>(e.phase!=='held'||e.ht<6)&&dist(where(e.a),P)<r)||thief&&(thief.me||thief.took)&&dist(where(thief.a),P)<r)since=now();return now()-since<EXCUSE}
 /* A shot that was meant for them: one that hits somebody standing by, or an officer, is forgiven three times per attack. */
 function stray(p){const e=L.find(e=>e.phase!=='held'&&dist(where(e.a),p)<14)||(thief&&dist(where(thief.a),p)<14?thief:null);return !!e&&live()&&(e.stray=(e.stray||0)+1)<4}
 /* You got to them. */
 function stopped(e,dead){
  if(e.told>=(dead?2:1))return;e.told=dead?2:1;const saved=e.held&&e.v||e.left>0;if(dead||saved)UI.toast(saved?'You stopped it':'You got them',e.n?'Nobody else gets hurt today.':'They get to go home tonight.',3);
  if(!e.paid){e.paid=1;Ride.thanks()}
 }
 /* Crowd asks before it tells the police about a shot or somebody hurt. True: nobody holds this against the player. */
 function excuse(k,p,...v){
  if(k==='shot')return live();if(k!=='hurt'&&k!=='down')return false;const car=v[0]?.car;
  const e=of(p);if(e){since=now();if(e.phase==='held'){if(k==='down')end(e);else{claim(p)}return true}stopped(e,k==='down');if(k==='down')end(e);else{e.calm=12;flee(e)}return true}
  if(thief&&thief.a===p){since=now();robbed(k==='down');return true}
  // got away, or let go by now: still one of them
  if(p.foul){since=now();return true}return !car&&stray(p)
 }
 /* ---- people with a gun of their own ----
    How many adults own one by kind of place: 20% in cities, 30% in suburbs (Pew Research Center, June 2023, see SOURCES.md). EDGE, the parts of the city
    with yards, is our own guess. CARRY is a game rule: where p percent own one, each owner has half of p percent to have it on them. */
 const OWN={city:.2,edge:.25,sub:.3},CARRY=.5,SEE=18,HEAR=30,FAR=34,MAG=7,EDGE=new Set(['Mayfair','Tacony','Oxford Circle','Rhawnhurst','Lawncrest','Eastwick','Roxborough','East Falls','Mount Airy','Chestnut Hill','Overbrook Farms']),
  SUB=new Set(['Upper Darby','Darby','Drexel Hill','Lansdowne','Media','Springfield','Swarthmore','Havertown','Broomall','Newtown Square','Ardmore','Narberth','Bryn Mawr','Villanova','Wayne','Bala Cynwyd','Gulph Mills','King of Prussia','Conshohocken','Norristown','Bridgeport','Pennsauken','Collingswood','Haddonfield','Cherry Hill','Lindenwold']);
 const rate=n=>SUB.has(n)?OWN.sub:EDGE.has(n)?OWN.edge:OWN.city;
 /* Decided once for everybody, the first time it matters. */
 function has(p){if(p.carries===undefined){const r=rate(hoodAt(p.x,p.z).n);p.carries=Math.random()<r&&Math.random()<r*CARRY}return p.carries||api.all}
 const able=p=>p.civ&&!p.cop&&p.up&&!p.held&&!p.keep&&p.hp>0&&p.f0>.5;
 /* You attacked somebody: whoever has a gun and saw or heard it draws. */
 function look(gun){if(!on||Hero.inside()||Hero.down)return;for(const p of [...Crowd.a])if(able(p)&&dist(p,P)<(gun?HEAR:SEE)&&Math.abs(p.y-P.y)<6&&has(p)&&sight(p,P))draw(p)}
 /* Somebody else starts shooting: they shoot at that one, and the police leave them be. Every further shooter lately adds to the chance. */
 function stand(foe){
  const q=foe.a;heard=Math.min(8,(now()-lastFoe<240?heard:0)+1);lastFoe=now();
  for(const p of [...Crowd.a])if(p!==q&&able(p)&&dist(p,q)<HEAR&&Math.abs(p.y-q.y)<6){const r=rate(hoodAt(p.x,p.z).n);if((api.all?Math.random()<.5:has(p)||Math.random()<r*CARRY*r*(heard-1))&&sight(p,q))draw(p,foe)}
 }
 function draw(p,foe=null){claim(p);const o=p.own={p,foe,t:0,cd:rnd(1,1.6),n:MAG,lost:0,aim:false,m:gunMesh()};armed.push(o);if(!foe&&!told){told=1;UI.toast('Somebody has a gun','They’re shooting back. Get out of sight.',3)}}
 function owner(o,dt){
  const p=o.p;if(!here(p)){lower(o);return}if(!p.up){lower(o);if(o.t>0&&!o.foe)down.push({p,t:0});return}
  if(o.foe&&(!L.includes(o.foe)||o.foe.phase==='held'||!o.foe.a.up)){lower(o);return}const q=o.foe?o.foe.a:P,d=dist(p,q);o.t+=dt;o.cd-=dt;
  if((o.lt=(o.lt||0)-dt)<0){o.lt=.15;o.see=d<FAR&&Math.abs(q.y-p.y)<6&&sight(p,q)}o.lost=o.see?0:o.lost+dt;
  // out of sight, or out of rounds: they get away too
  if(o.lost>4||o.n<=0&&o.cd<=0||!o.foe&&(Hero.down||Hero.inside())){lower(o);return}
  let ok=false;if(o.see&&!p.prey)ok=face(p,q,dt);else p.gv=damp(p.gv,0,10,dt);o.aim=o.see&&o.t>.5;
  if(o.aim&&ok&&o.n>0&&o.cd<=0){o.cd=rnd(.8,1.4);o.n--;if(o.foe){const hit=Math.random()<clamp(.5-d/90,.15,.45),s=aimed(p,q,!hit);bang(s.o,s.D,hit?d:d+12);if(hit)struck(o.foe,s.D)}else fire(p,'Somebody shot back')}
  p.code=gait(p.gv,o.aim?4:3);o.m.visible=dist(p,EYE.p)<130;poseGun(p,o.m,o.aim)
 }
 /* Put away: off they go, away from you. */
 function lower(o,still){const i=armed.indexOf(o);if(i>=0)armed.splice(i,1);disposeTree(o.m);const p=o.p;p.own=null;if(!here(p))return;let_(p);if(still||!p.up)return;if(!o.foe){p.carries=false;Crowd.scare(p,{x:P.x,z:P.z,gun:1,far:130})}}
 /* A round that hit the attacker. Three put them on the ground, six somebody with a gun, who keeps moving. */
 function struck(e,D){
  const p=e.a;if(!p.up||!here(p))return;Impact.hit(p.x,p.y,p.z,'legs',50,D);if((e.shot=(e.shot||0)+1)<(e.high?14:e.gun?6:3))return;
  flee(e);e.big=false;e.shot=0;p.run=3;Guns.knock(p,4,D,4,1.2)
 }
 /* ---- the police who are after them ---- */
 /* Somebody rang: one car, two for a spree, more when it goes on and on. The next one comes in e.wait seconds. */
 function call(e){
  if(!Police.on)return;if(!e.want)e.wait=(e.high?60:e.big?rnd(12,18):rnd(2.5,5))*WAIT;e.want=Math.max(e.want||0,e.n>25?4:e.n>10?3:e.n>1||e.left>1?2:1);
  // An officer on their round who sees it doesn't wait for a car.
  if(!e.high)for(const p of [...Crowd.a])if(p.cop&&p.up&&dist(p,e.a)<40&&sight(p,e.a)){Crowd.drop(p);man(p.x,p.y,p.z,p.a,{beat:1,e})}
 }
 const shout=s=>{UI.toast('Police',s,2);Snd.say(s,{rate:1.12,pitch:.86,cut:false})};
 function man(x,y,z,a,o){const q=K.officer(x,y,z,a,o);Police.men.splice(Police.men.indexOf(q),1);men.push(q);return q}
 /* The nearest officer or police car on the job. */
 function close(q){let b=null,l=1e9;for(const o of[...men,...cars]){if(o.bye||o.dead||o.men)continue;const d=dist(o,q);if(d<l){l=d;b=o}}return b}
 const near=q=>{const o=close(q);return o?dist(o,q):1e9};
 /* Which attack a car or an officer is on: their own, or the nearest other one still going. */
 function job(o){
  const mine=L.includes(o.e)?o.e:null;if(mine&&(mine.phase!=='held'||mine.by===o))return mine;let b=null,l=o.cop?70:400;
  for(const e of L){const d=dist(where(e.a),o);if(e.phase!=='held'&&e.want&&d<l){l=d;b=e}}if(b){o.ft=0;return o.e=b}return o.e=mine
 }
 /* A patrol car somewhere on the streets around, out of sight. */
 function send(e){
  const q=where(e.a),N=Walkways.net(q.x,q.z);if(!N.p.length)return false;
  for(let i=0;i<30;i++){
   const p=N.p[Math.random()*N.p.length|0],d=dist(p,P),l=dist(p,q);if(l<85||l>230||d<85||inView(p.x,p.z,6)&&d<170||[...cars,...Police.cars].some(c=>dist(c,p)<12))continue;
   const way=Walkways.route(p,q,q);if(!way||way.length<4||way.length>70)continue;const s=way[0],t=way[2],y=Rebuild.surface(s.x,s.z);if(!Number.isFinite(y)||!Rebuild.ground(s.x,s.z,y,0)||collide({x:s.x,y:y+.6,z:s.z},1))continue;
   const m=Patrol.mesh();m.name='Patrol car';m.traverse(o=>{if(o.isMesh)o.castShadow=true});W.scene.add(m);cars.push({m,x:s.x,z:s.z,y,a:Math.atan2(t.x-s.x,t.z-s.z),v:6,st:0,stk:0,rev:0,way,i:0,at:{x:q.x,z:q.z},rt:4,look:0,los:false,e});return true
  }
  return false
 }
 function scrap(c){K.solid(c,false);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);disposeTree(c.m)}
 function lose(o){const i=men.indexOf(o);if(i>=0)men.splice(i,1);disposeTree(o.m)}
 function posse(dt){
  for(const e of L)if(e.want&&e.phase!=='held'&&(e.wait-=dt)<=0){e.wait=1;const q=where(e.a);
   // a crew that was left far behind on foot no longer counts
   if(cars.filter(c=>!c.bye&&!c.dead&&c.e===e&&(!c.men||men.some(o=>o.car===c&&dist(o,q)<55))).length<e.want&&send(e))e.wait=5*WAIT}
  let loud=1e9;for(const c of[...cars])loud=Math.min(loud,drive(c,dt));
  if(loud<110&&!Police.n&&(siren-=dt)<0){siren=.42;Snd.tone(note=note===640?860:640,.4,{v:.07*(1-loud/110),type:'triangle'})}
  for(const o of[...men])if(men.includes(o))foot(o,dt)
 }
 /* One car. Returns how far its siren is from the player. */
 function drive(c,dt){
  const d=dist(c,P),crew=men.some(o=>o.car===c),e=job(c),q=e&&where(e.a),more=e&&e.phase!=='held',v=driving();c.rt-=dt;c.bt=(c.bt||0)-dt;
  // its crew is dead: it stays where they left it
  if(c.men&&!crew&&c.lost>1){c.dead=1;c.ft=(c.ft||0)+dt;if(d>170||c.ft>20&&d>40&&!inView(c.x,c.z))scrap(c);else K.show(c);return 1e9}
  // everybody is back in: on to whoever is still at it, or home
  if(c.men&&!crew){c.men=0;c.halt=false;c.stk=0;c.way=null;K.solid(c,false);if(!more)c.bye=1}else if(!c.bye&&!c.men&&!more)c.bye=1;
  if(c.men){K.show(c);return 1e9}
  if(c.bye&&more){c.bye=c.ft=0;c.go=c.way=null}
  if(c.bye){
   c.halt=false;c.ft=(c.ft||0)+dt;if(!c.go||dist(c,c.go)<20){const N=Walkways.net(P.x,P.z);let b=null;for(let i=0;i<14;i++){const p=N.p[Math.random()*N.p.length|0];if(p&&(!b||dist(p,P)>dist(b,P)))b=p}c.go=b;c.way=null}
   if(!c.go||d>235||d>110&&!inView(c.x,c.z)||c.ft>60&&d>40&&!inView(c.x,c.z)){scrap(c);return 1e9}K.roll(c,K.ahead(c,c.go,20)||c.go,brake(c,11),dt);if(v)K.bump(c,v,dt);K.show(c);return 1e9
  }
  const far=dist(c,q),to=far<18?q:K.ahead(c,q)||q;if(far<13||c.stk>2&&far<45||c.left<7&&far<45)c.halt=true;else if(c.stk>5){c.bye=1;return 1e9}
  K.roll(c,to,c.halt?0:brake(c,Math.min(14,Math.max(4,(far-6)*1.4))),dt);if(v)K.bump(c,v,dt);
  if(c.halt&&Math.abs(c.v)<1.2){c.v=0;c.men=1;K.solid(c,true);for(const s of[-1,1]){const k={x:c.x+Math.cos(c.a)*s*1.75,z:c.z-Math.sin(c.a)*s*1.75,y:c.y+.6};collide(k,.35);man(k.x,Rebuild.ground(k.x,k.z,c.y,0)?.h??c.y,k.z,c.a,{car:c,side:s,e:c.e})}if(d<45)shout('Police! Stop running!')}
  K.show(c);return d
 }
 /* Not into people, nor into the car in front. */
 function brake(c,go){
  const s=Math.sin(c.a),k=Math.cos(c.a),see=(o,w,gap)=>{const x=o.x-c.x,z=o.z-c.z,al=x*s+z*k;if(al>0&&al<16&&Math.abs(x*k-z*s)<w&&Math.abs(o.y-c.y)<2)go=Math.min(go,Math.max(0,(al-gap)*1.5))};
  for(const p of Crowd.a)if(p.up)see(p,1.3,4);for(const o of cars)if(o!==c)see(o,2.2,6.5);for(const o of Police.cars)see(o,2.2,6.5);return go
 }
 /* One officer. */
 function foot(o,dt){
  const e=job(o),home=o.car&&cars.includes(o.car)&&!o.car.dead?o.car:null;o.jolt=Math.max(0,o.jolt-dt*5);let aim=0;
  const walk=(q,sp,stop=0)=>{const d=dist(o,q),r=K.walk(o,q,d>stop?sp:0,dt);o.a+=angDiff(o.a,d>stop&&o.v>.2?r.a:Math.atan2(q.x-o.x,q.z-o.z))*Math.min(1,dt*9);return d};
  // Without a car of their own they just walk on with them.
  const leave=sp=>{const g=home?K.door(o,home):o.path||(o.path={x:o.x+Math.sin(o.a)*60,z:o.z+Math.cos(o.a)*60});return walk(g,sp)};
  if(e&&e.phase==='held'){
   if(e.by!==o)walk(e.a,e.ht<2.2?3.4:2.2,2.4);
   else if(e.ht>2.2){const d=leave(2.2);if(home?d<.9||e.ht>30:e.ht>12&&!inView(o.x,o.z)||e.ht>40||d<1){const p=e.a;end(e);if(here(p))Crowd.drop(p);lose(o);return}}else walk(e.a,0)
  }else if(e){
   const p=e.a,q=where(p),d=dist(o,q);o.ft=0;
   // Whoever has hurt that many, or has a gun, gets no more warnings: they stop, aim and fire until they are on the ground. Then it is cuffs like for anybody else.
   if((e.n>SHOOT||e.gun||e.fought)&&p.up&&d<24&&d>1.5&&Math.abs(q.y-o.y)<3&&sight(o,p)){
    aim=1;o.cd-=dt;if(!e.told2){e.told2=1;shout(`Drop the ${e.gun?'gun':'knife'}! Drop it!`)}walk(p,0);
    if(o.cd<=0&&Math.abs(angDiff(o.a,Math.atan2(p.x-o.x,p.z-o.z)))<.15){
     o.cd=rnd(.6,1.1);const hit=Math.random()<clamp(1-d/36,.3,.8)*(e.gun&&p.gv>1?.6:1),s=aimed(o,p,!hit);bang(s.o,s.D,hit?d:d+12);
     // That is the end of picking people: they run, and shoot back.
     if(e.gun){e.cop=o;if(e.phase!=='run'){flee(e);e.back=.5}}if(hit)struck(e,s.D)}
   }else if(walk(q,6.5,1)<1.5&&Math.abs(q.y-o.y)<1.6&&!(e.high&&e.left>0&&p.up)&&!(e.cop&&!e.gun&&p.up&&(e.cop===o||!e.fought)))arrest(e,o)
  }else{
   o.ft=(o.ft||0)+dt;const d=leave(home?dist(o,home)>20?4.6:2.8:1.6);if(home&&d<.9||dist(o,P)>100||o.ft>(home?45:12)&&!inView(o.x,o.z)||o.ft>60){lose(o);return}
  }
  o.m.position.set(o.x,o.y+.02,o.z);o.m.rotation.set(-.14*o.jolt,o.a,0);o.m.userData.walk(clamp(o.v/3.2,0,1.6),aim?4:3)
 }
 /* One that hit an officer. Enough of them and the officer is dead. */
 function struckMan(o,dmg,D,e){
  if(!men.includes(o))return;Impact.hit(o.x,o.y,o.z,'chest',dmg,D);o.hp-=dmg;o.jolt=1;o.cd=Math.max(o.cd,.3);if(ear(o,60))Snd.play('hit');if(o.hp>0)return;
  Guns.knock(o,9,D,4,1.2);if(o.car)o.car.lost=(o.car.lost||0)+1;lose(o);e.want=(e.want||1)+1;e.wait=Math.min(e.wait,3*WAIT);if(ear(o,110)){shout('Officer down! Officer down!');UI.toast('Officer down','More police are on the way.',2.6)}
 }
 function arrest(e,o){
  const p=e.a;if(p.flat){const b=p.body;if(b?.P){const f=Rebuild.footing(b.P[0].x,b.P[0].z,p.y+1,2);if(f){p.x=b.P[0].x;p.z=b.P[0].z;p.y=f.y}}if(b&&Phys.a.includes(b))Phys.gone(b);Object.assign(p,{body:null,flat:false,up:true,gv:0});p.m.visible=true}
  release(e);claim(p);e.phase='held';p.level=0;e.by=o;e.ht=0;e.aim=false;
  if(ear(p,70)){Snd.play('good');UI.toast('Arrested',e.n>1?`The police have them, after ${e.n} people.`:`The police have the one with the ${e.gun?'gun':'knife'}.`,3.4)}
 }
 /* In cuffs: stands there for a moment, then goes along to the car. */
 function held(e,dt){
  const p=e.a,o=e.by;e.ht+=dt;if(!men.includes(o)){end(e);if(here(p))Crowd.scare(p,{x:P.x,z:P.z,gun:1,far:130});return}
  const s=Math.sin(o.a),c=Math.cos(o.a),x=o.x+c*.55+s*.25,z=o.z-s*.55+c*.25,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),mv=e.ht>2.2?Math.min(d,3.2*dt):0;
  if(d>.02){p.x+=dx/d*mv;p.z+=dz/d*mv}p.y=Rebuild.ground(p.x,p.z,p.y,0)?.h??p.y;p.gv=damp(p.gv,mv/Math.max(dt,.001)/1.45,8,dt);p.a+=clamp(angDiff(p.a,o.a),-5*dt,5*dt)
 }
 /* The player attacked one of them: they are all Police's now. */
 function turn(){
  Police.men.push(...men.splice(0));Police.cars.push(...cars.splice(0));for(const c of Police.cars){c.bye=0;c.ft=0}for(const e of L)e.want=0;Police.crime(Math.max(0,2-Police.n),'Assaulting an officer',true)
 }
 function wipe(){for(const o of[...men])lose(o);for(const c of[...cars])scrap(c)}
 /* ---- pickpockets ----
    They come up from behind somebody with a black backpack, take a wallet and run, then walk on as if nothing had happened.
    An orange arrow hangs over them for a minute: catch them (E, or any hit). */
 const FAST=.975,COME=1.3/.75,LEFT=60;let thief=null,bag=null,box,ask,shown='';
 function packMesh(){
  const G=new T3.Group(),b=new GB();b.box(0,0,0,.32,.44,.17,'#0b0b0d');b.box(0,-.08,-.1,.24,.2,.06,'#141417');b.box(0,.23,.01,.26,.04,.13,'#17171a');for(const s of[-1,1])b.box(s*.12,.06,.22,.045,.4,.03,'#0b0b0d');b.box(0,.235,-.05,.08,.03,.02,'#2a2a30');
  const pack=b.mesh(MAT.vc,false),arrow=new T3.Group(),k=new T3.MeshBasicMaterial({color:'#ff8a1c',depthTest:false,transparent:true,fog:false,toneMapped:false}),tip=new T3.Mesh(new T3.ConeGeometry(.3,.5,4),k),bar=new T3.Mesh(new T3.BoxGeometry(.2,.5,.2),k);
  k.userData.own=true;tip.rotation.x=Math.PI;bar.position.y=.48;arrow.add(tip,bar);arrow.traverse(o=>{o.renderOrder=900;o.frustumCulled=false});arrow.visible=false;G.add(pack,arrow);G.userData={pack,arrow};W.scene.add(G);return G
 }
 function lift(far=22){
  if(thief||bag)return false;
  // You, if it is worth their while and you are on foot. From behind, as long as somebody is there.
  if(Ride.cash>=10&&!Game.save.items.valerie&&!driving()&&!Hero.down&&!Rebuild.flight){
   let a=null,l=1e9;for(const p of Crowd.a){if(!free(p)||p.fear||p.mode==='cross'||p.w.x.includes('pack')||Math.abs(p.y-P.y)>2)continue;const d=dist(p,P),r=d+(inView(p.x,p.z)?25:0);if(d>5&&d<far+8&&r<l&&sight(p,P)){l=r;a=p}}
   if(a){claim(a);a.foul=1;thief={a,v:P,me:true,phase:'near',t:0,left:LEFT,took:0,m:packMesh()};return true}
  }
  let best=null,l=1e9;const A=Crowd.a.filter(p=>free(p)&&!p.fear&&p.mode!=='cross'&&Math.abs(p.y-P.y)<2&&dist(p,P)<far+8);
  for(const v of A)for(const a of A){if(a===v||a.pal===v||a.w.x.includes('pack'))continue;const d=dist(a,v),r=d+dist(v,P)+(inView(v.x,v.z)?0:10);if(d>3&&d<far&&r<l&&sight(a,v)){l=r;best=[a,v]}}
  if(!best)return false;claim(best[0]);best[0].foul=1;thief={a:best[0],v:best[1],phase:'near',t:0,left:LEFT,took:0,m:packMesh()};return true
 }
 function rob(e,dt){
  const p=e.a;e.t+=dt;if(!here(p)){off(e.took?'gone':'');return}const q=where(p),d=dist(q,P);
  if(e.phase==='near'){
   const v=e.v;if(e.t>45||d>70||(e.me?driving()||Hero.down||Hero.inside()||Rebuild.flight:!here(v)||!v.up||v.fear||v.held)||L.length||Police.n){off('');return}
   if(go(p,v,COME*1.9+Math.min(2.4,e.me?pace():v.gv*1.45),dt,.7)<1&&Math.abs(v.y-p.y)<1.3){e.took=e.me?Ride.lift():1;e.phase='run';e.t=0;e.m.userData.arrow.visible=true;if(!e.me){v.pause=5;Crowd.talk(v,'Yo! My wallet!')}Snd.play('swish');Snd.play('bad');UI.toast('Pickpocket!',(e.me?`Somebody took ${$n(e.took)} from you. `:'They took somebody’s wallet. ')+'Black backpack, orange arrow. You have a minute.',5);bolt(p,P,rnd(4.6,5.4)*FAST)}
  }else if(e.phase==='flee'){scared(p,P);if(d>90||e.t>20){off('');return}}
  else{
   if((e.left-=dt)<=0){off('gone');return}
   // a few seconds at a run, then they hope nobody notices; close behind them they run again
   if(e.phase==='run'){if(p.up)scared(p,P);if(e.t>7&&d>9){e.phase='walk';e.t=0;p.fear=0;p.sp=1.3*FAST}}
   else if(p.fear)p.fear=0;else if(e.t>6&&d<5&&!driving()&&pace()>4.5){e.phase='run';e.t=4;p.run=rnd(4.4,5)*FAST;scared(p,P);dodge(p,P)}
  }
  const {pack,arrow}=e.m.userData;pack.visible=p.up&&e.phase!=='flee';arrow.visible=e.phase!=='flee'&&e.phase!=='near';
  if(pack.visible){const k=p.sc,l=running(gait(p.gv))?LEAN:0,s=Math.sin(p.a),c=Math.cos(p.a),h=1.22-JOINT.hip,b=-.2,f=(h*Math.sin(l)+b*Math.cos(l))*k;pack.position.set(p.x+s*f,p.y+.02+(JOINT.hip+h*Math.cos(l)-b*Math.sin(l))*k,p.z+c*f);pack.rotation.set(l,p.a,0,'YXZ');pack.scale.setScalar(k)}
  point(arrow,q,2.15*p.sc,d)
 }
 function point(a,q,up,d){const z=clamp(d/16,1,5);a.position.set(q.x,q.y+up+.3*z+Math.sin(now()*5)*.09*z,q.z);a.rotation.y=now()*2;a.scale.setScalar(z)}
 function off(why){const e=thief;if(!e)return;thief=null;disposeTree(e.m);if(here(e.a)){const p=e.a;let_(p);if(p.up&&e.phase!=='near')Crowd.scare(p,{x:P.x,z:P.z,far:60})}if(why)UI.toast('They got away',e.me?`Your ${$n(e.took)} is gone. Watch your pockets.`:'Somebody’s wallet is gone. Watch your pockets.',3.4)}
 /* Hurt them and they drop the bag, with the wallet in it, and run. */
 function robbed(dead){
  const e=thief,p=e.a;if(e.took){const m=packMesh(),y=Rebuild.ground(p.x,p.z,p.y,0)?.h??p.y,{pack,arrow}=m.userData;pack.position.set(p.x,y+.12,p.z);pack.rotation.set(-Math.PI/2,rnd(0,6),0);arrow.visible=true;bag={m,x:p.x,y,z:p.z,left:120,me:e.me,n:e.took};e.took=0;Snd.play('coin');UI.toast('They dropped the bag',e.me?'Your money is in it. Go pick it up.':'The wallet is in it. Go pick it up.',4)}
  if(dead)off('');else{e.phase='flee';e.t=0;if(p.up)bolt(p,P,rnd(4.6,5.4)*FAST)}
 }
 function lie(dt){point(bag.m.userData.arrow,bag,1,dist(bag,P));if((bag.left-=dt)<=0){unbag();UI.toast('The bag is gone','Somebody else took it.',3.4)}}
 function unbag(){if(bag)disposeTree(bag.m);bag=null}
 /* What E would do right now. */
 const hand=()=>{if(driving()||Hero.down||Hero.inside()||Rebuild.flight)return null;if(bag&&dist(bag,P)<2.4){const b=bag;return ['Pick up the bag',()=>{unbag();back(b.me?b.n:0)}]}const e=thief;return e?.took&&dist(where(e.a),P)<2.6?['Grab the pickpocket',()=>{const n=e.me?e.took:0;off('');back(n)}]:null};
 /* Your own money, or somebody's wallet and a little something for bringing it. */
 const back=n=>{if(n){Ride.earn(n,'',true);UI.toast('You got it back',$n(n)+' is yours again.',3.4)}else Ride.thanks('For bringing back the wallet')};
 function board(){
  const h=hand(),e=thief,t=e?.took?`<b>Pickpocket</b> 0:${String(Math.min(59,Math.ceil(e.left))).padStart(2,'0')}<br>Black backpack, ${Math.round(dist(where(e.a),P))} m away`:'',k=t+'|'+(h?h[0]:'');if(k===shown)return;shown=k;
  box.innerHTML=t;box.style.display=t?'block':'none';Hud.ask(ask,h?'E  ·  '+h[0]:'')
 }
 /* ---- every frame ---- */
 const roll=[dice(EVERY,KNIFE,()=>start(Math.random()<SPREE?spree():1)),dice(EVERY,GUNS_,()=>start(many(),{gun:1})),dice(120,.35,()=>lift())],many=()=>Math.random()<MORE?2+Math.floor(Math.random()*(GUNMOST-1)):1;
 function init(){
  ready=true;box=Hud.line('high');box.id='thief';ask=Hud.line('high');
  {const f=Crowd.excuse;Crowd.excuse=(k,...v)=>f?.(k,...v)||excuse(k,...v)} // others may have asked first (friend-kit.js, depths.js)
  Guns.people.push(()=>men);Guns.on('hit',e=>{if(men.includes(e.target)&&!stray(e.target))turn()});
  Crowd.on('shot',()=>look(1));
  for(const k of['hurt','down'])Crowd.on(k,(p,e)=>{if(p.own?.foe)p.own.foe=null;look(!e?.car);if(k==='hurt'&&e?.car&&p.civ&&!p.cop&&has(p)&&!down.some(o=>o.p===p))down.push({p,t:0})});
  Walkways.traffic.push(add=>{for(const c of cars)add(c.x,c.z,Math.sin(c.a)*c.v,Math.cos(c.a)*c.v)});
  // E belongs to the thief while one is within reach, before it opens a car door.
  addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.repeat||e.metaKey||e.ctrlKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;const h=hand();if(!h)return;e.stopImmediatePropagation();e.preventDefault();h[1]()},true)
 }
 function update(dt,active){
  if(!ready)init();safe-=dt;if(dt<=0)return;
  if(on&&active&&!L.length&&!cars.length&&!thief&&!bag&&!Police.n&&!Hero.inside()&&!Hero.down)for(const f of roll){f(dt);if(L.length||thief)break}
  if(Hero.inside()&&(L.length||men.length||cars.length))clear();
  for(const e of[...L]){if(!here(e.a)){end(e);continue}act(e,dt);if(L.includes(e))tend(e)}
  for(const o of[...armed])owner(o,dt);
  // knocked over by you, and back on their feet
  for(let i=down.length;i--;){const o=down[i],p=o.p;if((o.t+=dt)>12||!here(p))down.splice(i,1);else if(p.up){down.splice(i,1);if(able(p)&&dist(p,P)<HEAR&&!Hero.down)draw(p)}}
  if(!armed.length&&!Police.n)told=0;
  if(men.length||cars.length||L.some(e=>e.want))posse(dt);if(thief)rob(thief,dt);if(bag)lie(dt);board()
 }
 function clear(){for(const e of[...L])end(e);for(const o of[...armed])lower(o,true);down.length=0;wipe();off('');unbag();since=-99}
 const ok=(r,t,s)=>{if(ready)UI.toast(r?t:'Nobody close enough',r?s:'Try a busier street.',2);return !!r};
 const api={/* one shot at the player from somebody at x, y, z who faces a */fire,/* somebody who only wants you, once (moments.js) */mug(p){if(!free(p)&&!p.held)return null;const e=begin(p,null,0,{mug:1});e.phase='you';e.yt=0;e.blind=0;e.jab=.5;return e},foul:p=>!!p.foul,claim,release:let_,go,face,sight,isFree:free,update,clear,hand,L,men,cars,scrap,armed,all:false,live,
  /* For dev mode. spree: true for 1 to 100 people, 'high' for 50 to 100 and nothing makes them run before. api.all: everybody carries. */
  knife(s){const n=s==='high'?spree(50):s?spree():1;return ok(force(n,{high:s==='high'}),s?'Knife spree':'Somebody pulls a knife',n>1?n+' people.':'')},
  shooter(){return ok(force(many(),{gun:1}),'Somebody starts shooting','')},
  pickpocket(){if(thief||bag){UI.toast('One is at it already','',2);return false}return ok(lift(60),'A pickpocket is about','')},
  get thief(){return thief},get bag(){return bag},get on(){return on},set on(v){on=!!v;if(!on)clear()}};
 return api
})();
