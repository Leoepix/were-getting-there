/* melee.js: everything in the hand that isn't a gun, on the 1:1 map. Knives, the
   hoagie, the Slugger, pretzels, lawn chairs, the Whiz Blaster and the Cannon,
   with the first game's numbers (play.js, combat.js, knife-anim.js), and the perks
   of Knives, Blunt and Throwing.

   Click hits or throws, right click holds up the manhole lid. Blocking just
   before a blow lands is a parry. N throws the knife, or slashes with it while a
   handgun is out. guns.js calls in through Guns.hook.bare and bareshow, and every
   hit goes through Guns.hurt, so XP, goons, police and the crowd work as for guns. */
'use strict';
const Melee=(()=>{
 const P=Game.P,H=Guns.hook,has=Skills.has,now=()=>U.time.value,I=()=>Game.save.items,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 /* rate s, reach m, damage of the three hits of a combo */
 const W_={hoagie:{rate:.4,R:2.2,d:[24,24,44]},bat:{rate:.46,R:2.6,d:[34,34,62]},pretzel:{rate:.32},whiz:{rate:.07},chair:{rate:2.6},cannon:{rate:.5}};
 for(const k in KnifeAnim.data){const D=KnifeAnim.data[k];W_[k]={rate:D.rate,R:D.range+.35,d:D.damage,knife:1}}
 const blunt=w=>w==='bat'||w==='hoagie',knife=w=>!!W_[w]?.knife;
 let cur='',cd=0,len=1,combo=0,comboT=0,side=1,chg=0,wind=null,anim=null,blkT=-9,blkAt=-9,stamp=-9,lid=0,charge=0,counter=0,nth=0,lost=null,hot=0,told=0,third={},combos=new Set(),pend=[];
 const shots=[];Ride.FIELDS.whiz=v=>Number.isFinite(v)?clamp(v,0,100):100;
 H.more=()=>{const i=I(),a=Object.keys(KnifeAnim.data).filter(k=>i[k]&&lost?.w!==k);a.push('hoagie');if(i.bat)a.push('bat');a.push('pretzel');if(i.whizgun)a.push('whiz');if(i.chair)a.push('chair');if(i.cannon)a.push('cannon');return a};
 /* ---- what stands in the way ---- */
 const alive=()=>Guns.everyone().filter(q=>q.up);
 const stun=(q,t)=>{if(q.toss)q.toss(t,V3(0,0,1),0,0);else{q.blind=Math.max(q.blind||0,t);q.cd=Math.max(q.cd||0,t);q.jolt=1;for(const e of Trouble.L)if(e.a===q)e.jab=Math.max(e.jab,t)}};
 const civil=q=>q.civ&&!Trouble.L.some(e=>e.a===q)&&Trouble.thief?.a!==q;
 const boss=q=>!!(q.goon?.boss||q.heavy||q.goon&&q.goon!==1&&q.goon.D?.boss);
 /* ---- a swing ---- */
 function swing(w,n,o={}){
  const D=W_[w],{o:eye,d}=Guns.aim(4),fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),k=D.knife?'kn':'bl',L=[];
  for(const q of alive()){
   const dx=q.x-P.x,dz=q.z-P.z,l=Math.hypot(dx,dz),c=(dx*fx+dz*fz)/(l||1);if(l>D.R+.35*(q.sc||1)||Math.abs(q.y-P.y)>1.8||c<.45&&l>.5)continue;
   const to=V3(dx,q.y+1.1-eye.y,dz),m=to.length();if(Guns.wall(eye,to.divideScalar(m||1),m)<m-.5)continue;L.push({q,l,c,dx,dz})
  }
  // Bystanders only get hit when nobody else is there and the swing is meant for them.
  let A=L.filter(e=>!civil(e.q));if(!A.length)A=L.filter(e=>e.c>.86).sort((a,b)=>a.l-b.l).slice(0,1);
  if(D.knife)A=A.sort((a,b)=>b.c/(.6+b.l)-a.c/(.6+a.l)).slice(0,1);
  const any=back(w),base=D.d[n]*(1+charge)*(o.power||1);if(!A.length){if(any)Game.shake(.12);return}
  const slam=!D.knife&&n===2&&has('bl',3);if(!D.knife)for(const e of A)combos.add(e.q);const grand=slam&&combos.size>=4;
  for(const {q,l,dx,dz} of A){
   const s=(q.duck>0?.72:1)*(q.sc||1),h=Hit.one(eye,d,D.R+1,{kind:'mark',q,x:q.x,y:q.y,z:q.z,s},null),part=h?.part==='head'?'head':'chest',dir=V3(dx/(l||1),.2,dz/(l||1)),low=q.hp<(q.max||60)*.25&&!boss(q);
   let dmg=base;if(D.knife){if(n===2&&q.bleed&&has('kn',1,2))dmg*=2;if(low&&has('kn',3))dmg=q.hp*40}
   const was=q.hp;if(D.knife&&has('kn',1,1)&&!civil(q))q.bleed={t:3,tick:.5,w};
   if(!D.knife&&has('bl',1,3)){if(!q.cracked){Game.popW(V3(q.x,q.y+2.2,q.z),'CRACKED','#ffcf3a');if(q.k==='plate')Snd.play('bell')}q.cracked=now()+8}
   Guns.hurt(q,dmg,part,dir,n===2?5:2,w,{melee:1,up:n===2?1.6:.8});
   if(q.up&&!boss(q)){
    if(o.fly||grand)Guns.knock(q,2.6,dir,o.fly?11:7,o.fly?5:2.5);else if(part==='head'&&!D.knife&&has('bl',1,2))stun(q,1.5);
    else if(q.toss)q.toss(n===2?.7:.12,dir,n===2?5:1.6,0)
   }
   if(D.knife&&low&&has('kn',3)&&was>0&&q.hp<=0){Moves.fill();const t=Goons.foes(8).filter(e=>e!==q&&e.hp>0).sort((a,b)=>dist(a,P)-dist(b,P))[0];if(t){const x=t.x-P.x,z=t.z-P.z,m=Math.hypot(x,z);if(m>1.4)Hero.lunge(x,z,Math.min(16,(m-1)/.24),.24);cd=.12}}
  }
  if(grand){combos.clear();for(const q of Goons.foes(7))if(!boss(q))Guns.knock(q,2.6,V3(q.x-P.x,.2,q.z-P.z).normalize(),7,2.5);Snd.play('crowd');Game.shake(.7);Game.popW(V3(P.x,P.y+2.3,P.z),'GRAND SLAM','#ffcf3a')}
  charge=0;if(!told&&k){told=1}Game.shake(n===2?.28:.12);Snd.play(w==='bat'?'bat':'hit')
 }
 /* Things on their way here: the bat sends them back, the rest swats them down. */
 function back(w){
  if(knife(w))return 0;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),k=has('bl',2,1)?2:1;let any=0;
  const near=q=>{const x=q.x-P.x,z=q.z-P.z,l=Math.hypot(x,z);return l<2.9&&(x*fx+z*fz)/(l||1)>.2};
  for(const s of Events.flying)if(!s.back&&near(s.m.position)){any=1;if(w==='bat'){s.v.multiplyScalar(-1.9);s.back=55*k*Skills.power('bl');s.t=0}else s.t=9}
  if(Combat.on&&Combat.parent===W.scene)for(const f of Combat.foe)if(!f.mine&&near(f.m.position)){any=1;if(w==='bat'){f.v.multiplyScalar(-1.9);f.mine=1;f.back=55*k*Skills.power('bl')}else f.dead=1}
  if(any&&w==='bat'){Snd.play('bat');UI.toast('GONE!','Right back at ’em.',.9);Skills.gain('bl',2)}return any
 }
 /* ---- what flies ---- */
 const G_={};
 function mesh(k){
  if(k==='pretzel'||k==='cannon')return new T3.Mesh(pretzelGeo,MAT.vc);if(k==='chair')return new T3.Mesh(chairGeo,MAT.vc);
  if(k==='whiz'){G_.whiz??=(()=>{const q=new GB();q.sph(0,0,0,.075,'#ffb02a',{glow:.7});const r=q.geo();r.userData.shared=true;return r})();return new T3.Mesh(G_.whiz,MAT.vc)}
  const m=model(k);const g=new T3.Group();g.add(m);return g
 }
 const SPEC={pretzel:{v:17,up:.9,d:20},whiz:{v:13,up:.7,d:3.6},chair:{v:15,up:1.6,d:48,stun:1.7,big:.3},cannon:{v:22,up:0,d:26,big:.2}};
 const start=()=>{const {o,d}=Guns.aim(45),c=Math.cos(P.yaw),s=Math.sin(P.yaw);return{o:o.clone().addScaledVector(d,.35).add(V3(c*.14,-.12,-s*.14)),d}};
 const speed=(w,d,c=0)=>{const q=SPEC[w]||{v:20,up:.6};return d.clone().multiplyScalar(q.v+c*16).add(V3(0,q.up,0))};
 function hurl(w,o={}){
  const {o:p,d}=start(),q=SPEC[w],c=o.c||0;let dmg=q.d+c*62;const m=mesh(w),s={w,m,p,v:speed(w,d,c),t:0,dmg,big:q.big||0,stun:q.stun,seen:new Set()};
  if(w==='whiz'){s.v.add(V3(rnd(-.7,.7),rnd(-.5,.5),rnd(-.7,.7)));s.t=1.7}if(w==='cannon'){m.scale.setScalar(2+c);s.boom=1.4+c*1.8}if(w==='pretzel')m.scale.setScalar(1.25);
  if(w==='pretzel'&&hot>0){hot--;s.dmg*=1.5;s.hot=1}if(w==='pretzel'&&has('th',1,1))s.boom=1.9;
  if(w!=='whiz'&&has('th',3)&&++nth%5===0){s.dmg*=3;s.santa=1;m.scale.multiplyScalar(1.5)}
  m.position.copy(p);W.scene.add(m);shots.push(s);Me.atk=1;if(w==='whiz'){if(Math.random()<.5)Snd.nz(.05,700,{v:.09})}else Snd.play(w==='cannon'?'boom':'throw')
 }
 function toss(w){ // Sidewalk Toss
  const {o:p,d}=start(),m=mesh(w);m.position.copy(p);W.scene.add(m);shots.push({w,m,p,v:speed(w,d),t:0,dmg:W_[w].d[2]*1.6,big:.05,knife:1,seen:new Set()});
  lost={w,m,t:0,fly:1};Me.atk=1;Snd.play('swish');Guns.equip('hands')
 }
 const fwd=new T3.Vector3();
 function fly(s,dt){
  s.t+=dt;s.v.y-=5.5*Phys.k*dt;const L=s.v.length()*dt;fwd.copy(s.v).normalize();const h=Guns.trace(s.p,fwd,L,s.seen);let q=h.q,part=h.part;
  // A thrown thing is thicker than a bullet.
  if(!q){let l=9;for(const e of Guns.everyone()){if(!e.up||s.seen.has(e))continue;const d=Math.hypot(e.x-s.p.x,e.z-s.p.z),k=e.sc||1;if(d<.4*k+.14+s.big&&s.p.y>e.y-.2&&s.p.y<e.y+1.95*k&&d<l){l=d;q=e;part=s.p.y>e.y+1.5*k?'head':'chest'}}}
  s.p.addScaledVector(fwd,Math.max(0,q||!h.what?Math.min(h.t,L):h.t-.06));s.m.position.copy(s.p);
  if(s.knife){s.m.rotation.y=P.yaw;s.m.rotation.x-=dt*16}else{s.m.rotation.x+=dt*14;s.m.rotation.z+=dt*6}
  if(!q&&s.w!=='whiz')for(const f of Events.flying)if(!f.back&&f.m.position.distanceTo(s.p)<.45+s.big){f.t=9;FX8.emit(8,s.p,{c:'#ffd23f',sp:3,life:.4,s:.06,g:6});return true}
  if(q)return land(s,q,part);if(h.what||s.t>3.2){if(s.boom&&h.what&&s.w==='cannon')burst(s,null);if(s.knife)rest(s);return true}return false
 }
 function burst(s,skip){FX8.emit(s.w==='cannon'?40:12,s.p.clone(),{c:'#ffcf2a',sp:s.w==='cannon'?7:3,life:.5,s:.07,g:8});if(s.w==='cannon')Snd.play('pop');for(const e of alive())if(e!==skip&&Math.hypot(e.x-s.p.x,e.y+1-s.p.y,e.z-s.p.z)<s.boom&&!(civil(e)&&s.w==='pretzel'))Guns.hurt(e,s.dmg*(s.w==='cannon'?.7:.5),'chest',V3(e.x-s.p.x,.2,e.z-s.p.z).normalize(),3,s.w,{melee:1})}
 function land(s,q,part){
  const d=s.v.clone().normalize(),twice=s.w!=='whiz'&&Math.random()<.05*(Skills.perks('th')[0]||0);
  Guns.hurt(q,s.dmg,part,d,s.w==='whiz'?.5:4,s.w,{melee:1,burn:s.w==='whiz'});if(twice&&q.hp>0){Game.popW(V3(q.x,q.y+2.3,q.z),'TWICE','#ffcf3a');Guns.hurt(q,s.dmg,'chest',d,3,s.w,{melee:1})}
  if(s.boom)burst(s,q);if(s.stun&&q.up&&!boss(q))stun(q,s.stun);
  if(s.w==='whiz'&&q.up){q.chill=Math.max(q.chill||0,2.6);if(has('th',1,3)&&!boss(q)&&(q.goo=(q.goo||0)+1)>=14){q.goo=0;stun(q,3);Game.popW(V3(q.x,q.y+2.2,q.z),'STUCK','#ffb02a');Snd.play('ice')}}
  if(s.santa){for(const e of Goons.foes(40))if(Math.hypot(e.x-q.x,e.z-q.z)<9&&!boss(e))stun(e,2.2);Snd.play('crowd');UI.toast('SNOWBALLS!','The whole section is on its feet.',1.4)}
  if(s.w==='chair'&&!s.twice&&has('th',2,3)){s.twice=1;s.seen.add(q);const n=alive().filter(e=>!s.seen.has(e)&&!civil(e)&&dist(e,s.p)<12).sort((a,b)=>dist(a,s.p)-dist(b,s.p))[0];if(n){s.v.set(n.x-s.p.x,n.y+1.6-s.p.y,n.z-s.p.z).setLength(14);s.v.y+=1;s.t=0;return false}}
  if(s.knife)rest(s);return true
 }
 /* The knife lies there until somebody walks over it. */
 function rest(s){
  const g=Rebuild.footing(s.p.x,s.p.z,s.p.y+.6,3)?.y??P.y;if(!lost)return;const m=mesh(s.w);m.position.set(s.p.x,g+.06,s.p.z);m.rotation.set(0,rnd(0,6),Math.PI/2);m.scale.setScalar(1.4);W.scene.add(m);Object.assign(lost,{m,x:s.p.x,z:s.p.z,y:g,fly:0,t:0})
 }
 function found(dt){
  const l=lost;if(!l)return;l.t+=dt;if(l.fly){if(l.t>5)l.fly=0;return}const d=l.x===undefined?0:dist(l,P);
  if(d<1.3&&Math.abs((l.y??P.y)-P.y)<2||d>70||l.t>60||Driver.on){if(l.x!==undefined)disposeTree(l.m);lost=null;Snd.play('coin');UI.toast(Loadout.name(l.w),d<2?'Got it back.':'It found its way home.',1.6);if(!Game.wpn&&d<2)Guns.equip(l.w);UI.weapons()}
 }
 /* ---- every frame something that isn't a gun is out ---- */
 H.bare=(w,{on,click,held,right,dt})=>{
  stamp=now();if(w!==cur){cur=w;wind=null;chg=0;cd=has('kn',2,1)&&knife(w)?.05:.18;len=1;anim=knife(w)?KnifeAnim.state(w):null;if(w!=='hands')Snd.play('swish')}
  const bl=on&&right&&Moves.stamina>0;if(bl&&!Game.blk){blkT=now();Snd.nz(.05,500,{v:.12})}Game.blk=bl;if(bl)Game.wd=1.2;
  const D=W_[w],go=on&&!bl&&(click||held);if(!D)return;
  if(D.knife){
   const r=KnifeAnim.advance(anim,dt*(has('kn',2,1)?1.25:1),{attack:go&&(cd<=0||counter>0),inspect:look&&on,canHit:true});look=false;anim.pose=r.pose;
   if(anim.kind==='slash'&&anim.t===0){cd=.1;Me.atk=1;Game.wd=2;Snd.nz(.1,900,{v:.12,to:1800})}if(r.hit)hitNow(w,1);return
  }
  if(blunt(w)){
   const n=comboT>0?(combo+1)%3:0;
   if(wind!==null){wind+=dt;if(!held||wind>1.1||!on||bl){const f=wind>.35;wind=null;if(on&&!bl){beat(w,2,f)}}return}
   if(go&&(cd<=0||counter>0)){if(n===2&&has('bl',1,1)&&held&&!click){wind=0;return}beat(w,counter>0?2:n)}return
  }
  if(w==='cannon'){if(on&&held&&!bl&&cd<=0){chg=Math.min(1,chg+dt*1.15);if(Math.random()<dt*14)Snd.tone(200+chg*500,.05,{v:.05})}else if(chg>0){hurl(w,{c:chg});cd=len=D.rate;Game.shake(.2+chg*.25);chg=0}return}
  if(!go||cd>0)return;
  if(w==='whiz'){if(!(Game.save.whiz>0)){if(click)UI.toast('Out of Whiz','Any cheesesteak refills it.',1.6);return}Game.save.whiz=Math.max(0,Game.save.whiz-1.6);UI.weapons()}
  if(w==='chair'&&!click)return;
  cd=len=D.rate*(has('th',1,2)?.75:1)*(w==='chair'&&has('th',2,3)?.5:1);Game.wd=2;hurl(w)
 };
 const hitNow=(w,c)=>{combo=counter>0?2:comboT>0?(combo+1)%3:0;if(!combo)combos.clear();counter=0;comboT=1.1;swing(w,combo)};
 function beat(w,n,fly){
  cd=len=W_[w].rate;combo=n;if(!n)combos.clear();side=-side;comboT=1.1;counter=0;Me.atk=1;Game.wd=2;Snd.nz(.14,700,{v:.22,to:1600});pend.push({t:.09,w,n,o:fly?{fly:1,power:1.5}:{}})
 }
 let look=false;
 const drawn=H.drawn;H.drawn=w=>{drawn?.(w);if(w){Game.blk=false;cur='';wind=null;chg=0}};
 /* N: the knife leaves the hand, or helps out beside a handgun. */
 function second(){
  const w=Game.arms()[Game.wpn];
  if(knife(w)){if(has('kn',2,2)&&!lost)toss(w);else if(!has('kn',2,2))return false;return true}
  if(Guns.kind(w)==='handgun'&&Skills.change(0)){const k=Object.keys(KnifeAnim.data).find(k=>I()[k]&&lost?.w!==k);if(k&&cd<=0){cd=W_[k].rate;Snd.nz(.1,900,{v:.16,to:1800});slash=.25;hitNow(k)}return true}return false
 }
 let slash=0;
 /* ---- what it looks like ---- */
 GUNM.whiz=g=>{g.cyl(0,-.06,0,.06,.17,'#ffb02a');g.rod(V3(0,.02,0),V3(0,.03,-.36),.026,'#c8ccd0');g.cone(0,.03,-.4,.03,.05,'#e0243a',{rx:-Math.PI/2})};
 GUNM.karambit=g=>{g.rod(V3(0,0,.07),V3(0,0,-.05),.018,'#314957');g.add('torus',0,0,.1,.028,.028,.4,'#919da7',{ry:Math.PI/2});g.box(0,.012,-.1,.008,.035,.1,'#c9d4db',{glow:.1});g.box(0,-.012,-.17,.008,.03,.08,'#c9d4db',{rx:-.7,glow:.1})};
 GUNM.butterfly=g=>{g.rod(V3(0,0,.08),V3(0,0,-.06),.017,'#202932');g.box(0,0,-.15,.007,.028,.2,'#c9d4db',{glow:.1})};
 function model(w){
  if(w==='chair'){const m=new T3.Mesh(chairGeo,MAT.vc),g=new T3.Group();m.scale.setScalar(.9);m.rotation.x=-1.2;m.position.set(0,-.1,-.25);g.add(m);return g}
  const g=new GB();GUNM[w](g);
  const m=g.mesh(MAT.vc);m.frustumCulled=false;return m
 }
 /* Third person: the arm that swings, throws or holds the lid. */
 const carry=Guns.carry;Guns.carry=q=>{
  const w=Game.arms()[Game.wpn];if(!W_[w])return carry(q);const k=Me.atk>0?Math.sin(Math.min(1,(1-Me.atk)*1.25)*Math.PI):0;
  if(w==='cannon'){q.cross=.2;q.sh[1]=-.35-P.pitch*.8-chg*.6;q.el[1]=-1-chg*.1;return true}
  if(Me.atk>0){q.sh[1]=-.5-k*1.7;q.el[1]=-1.3+k*1.1;q.out[1]=.15+k*.3}else{q.sh[1]=q.sh[1]*.4-.2;q.el[1]=-1.1}return true
 };
 H.model=w=>{const m=model(w);m.traverse?.(o=>o.frustumCulled=false);return m};
 let lidMesh=null,lidThird=null;
 function cover(seen){
  if(!Game.lid)return;const on=Game.blk&&now()-stamp<.2,L=Game.lid;lid=damp(lid,on?1:0,18,.016);L.visible=on&&Hero.first;L.position.set(lerp(-.42,-.1,lid),lerp(-.3,-.2,lid),-.5);
  if(on&&seen){if(!lidThird){lidThird=L.clone();lidThird.scale.setScalar(1.15);W.scene.add(lidThird)}lidThird.visible=true;const a=Me.yaw;lidThird.position.set(P.x+Math.sin(a)*.52,P.y+1.2*Hero.size,P.z+Math.cos(a)*.52);lidThird.rotation.set(0,a,0)}else if(lidThird)lidThird.visible=false
 }
 H.bareshow=(w,dt,seen)=>{
  const G=Game,H_=G.hand,first=Hero.first&&w!=='hands';if(seen&&w!=='hands'){const t=Guns.inHand(w);if(t)t.visible=true}
  H_.visible=first&&!G.blk;if(!first)return;for(const k in G.hands)G.hands[k].visible=k===w;
  const bob=Math.sin(P.bob)*.008,k=clamp(1-cd/Math.max(len,.01));
  if(anim){const [x,y,z,rx,ry,rz,a,b]=anim.pose||KnifeAnim.sample(w,'idle',0);H_.position.set(.32+x,-.28+y+bob,-.48+z);H_.rotation.set(rx,ry,rz);const h=G.hands[w].userData.hinges||[];if(h.length){h[0].rotation.z=a;h[1].rotation.z=b}}
  else if(blunt(w)){const s=wind!==null?-.35-Math.min(.3,wind*.4):k<1?Math.sin(Math.min(1,k*1.5)*Math.PI):0;H_.position.set(.34-s*.3*(side>0?1:.6),-.27+s*.1+bob,-.5-s*.22);H_.rotation.set(-s*1.1,s*.9*side,s*1.2*side)}
  else if(w==='pretzel'){const s=k<1?Math.sin(k*Math.PI):0;H_.position.set(.34-s*.14,-.27+s*.12+bob,-.5-s*.16);H_.rotation.set(0,0,0);if(G.handP)G.handP.visible=k>.7}
  else{const r=w==='chair'&&k<.25?1-k*4:0;H_.position.set(.34,-.27-(w==='chair'&&k<1?.5*(1-k):0)+bob,-.5+(w==='whiz'&&cd>0?rnd(-.01,.01):0)+chg*.08-r*.2);H_.rotation.set(0,0,0)}
 };
 /* Read the Arc: dots along the way and a ring where it ends. */
 let dots=null,ring=null;
 function arc(){
  const w=Game.arms()[Game.wpn],mine=!!SPEC[w]&&w!=='whiz',bow=Bows.has(w),on=(mine||bow)&&has('th',2,1)&&now()-(mine?stamp:now())<.2&&Rebuild.mode()==='on foot'&&!Game.blk;
  if(!on){if(dots)dots.visible=ring.visible=false;return}
  if(!dots){dots=new T3.InstancedMesh(new T3.SphereGeometry(.035,6,5),new T3.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.8,toneMapped:false}),40);dots.frustumCulled=false;ring=new T3.Mesh(new T3.TorusGeometry(.22,.025,6,24),new T3.MeshBasicMaterial({color:'#ffd23f',toneMapped:false,depthTest:false,transparent:true}));ring.renderOrder=40;W.scene.add(dots,ring)}
  const {o,d}=mine?start():Guns.aim(GUN[w]?.r||60);let p=o.clone(),n=0;const M=new T3.Matrix4();
  if(bow){const h=Guns.trace(o,d,GUN[w].r);p.addScaledVector(d,h.t);dots.count=0;ring.visible=!!h.what}
  else{const v=speed(w,d,w==='cannon'?Math.max(chg,.1):0);let end=false;for(let i=0;i<40&&!end;i++){v.y-=5.5*Phys.k*.05;const L=v.length()*.05,u=v.clone().normalize(),h=Guns.trace(p,u,L);p=p.clone().addScaledVector(u,h.t);end=!!h.what;if(i>1)dots.setMatrixAt(n++,M.makeTranslation(p.x,p.y,p.z))}dots.count=n;dots.instanceMatrix.needsUpdate=true;ring.visible=end}
  dots.visible=!!n;ring.position.copy(p);ring.lookAt(W.cam.position)
 }
 /* ---- perks that touch every weapon ---- */
 const dmg=H.damage;H.damage=e=>{
  dmg?.(e);const q=e.q,w=e.gun;if(q.cracked>now())e.dmg*=1.3;
  if(Bows.has(w)&&!e.burn&&Math.random()<.05*(Skills.perks('th')[0]||0))e.dmg*=2;
  if(Guns.kind(w)==='shotgun'&&!e.burn&&Skills.change(3)&&(Moves.sliding||Hero.dashing))Guns.after(.02,()=>{if(q.up)Guns.knock(q,2.4,e.d,6,1.6)})
 };
 const silent=H.silent;H.silent=w=>!!silent?.(w)||Bows.has(w)&&has('th',2,2);
 const after=H.after;H.after=(w,shot)=>{after?.(w,shot);if(Bows.has(w)&&shot.hits.size&&has('th',2,2)&&Math.random()<.5){Game.save.mag[w]=GUN[w].mag;Arms.rl=0;UI.weapons()}};
 Guns.on('down',e=>{const q=e.target;if(Guns.kind(e.gun)==='knife'&&q.bleed&&has('kn',1,3)){Hero.heal(Game.save.hp+10);Game.popW(V3(P.x,P.y+2,P.z),'+10','#9be08a')}q.bleed=null});
 /* ---- blocking, asked by grit.js ---- */
 const blocking=()=>Game.blk&&now()-stamp<.2;
 function parry(from){
  counter=has('bl',2,3)?2.5:0;cd=counter?0:cd;blkT=-9;Snd.play('bat');Game.shake(.2);Game.popW(V3(P.x-Math.sin(P.yaw)*1.2,P.y+1.8,P.z-Math.cos(P.yaw)*1.2),'PARRY!','#ffd23f');
  for(const q of Goons.foes(3.6))if(!boss(q))stun(q,1.6);
  if(from&&knife(cur)&&has('kn',2,3)&&dist(from,P)>3.6){const a=V3(P.x,P.y+1.3,P.z),b=V3(from.x,from.y+1.2,from.z);Guns.streak(a,b,'pistol');Guns.hurt(from,45,'chest',b.sub(a).normalize(),4,cur,{melee:1})}
 }
 function update(dt){
  cd=Math.max(0,cd-dt);comboT-=dt;counter=Math.max(0,counter-dt);slash-=dt;if(now()-stamp>.3&&Game.blk)Game.blk=false;
  for(let i=pend.length;i--;)if((pend[i].t-=dt)<=0){const p=pend.splice(i,1)[0];swing(p.w,p.n,p.o)}
  for(let i=shots.length;i--;)if(fly(shots[i],dt)){disposeTree(shots[i].m);shots.splice(i,1)}
  for(const q of Guns.everyone()){const b=q.bleed;if(!b)continue;b.t-=dt;if((b.tick-=dt)<=0){b.tick+=.5;Guns.hurt(q,4,'chest',V3(0,.1,0),.5,b.w,{burn:1});FX8.emit(4,V3(q.x,q.y+1,q.z),{c:'#a81220',sp:1,life:.5,s:.05,g:8})}if(b.t<=0||!(q.hp>0))q.bleed=null}
  found(dt)
 }
 function show(){const seen=Me.G?.visible&&!Hero.first;cover(seen);arc()}
 function init(){
  DevUI.add('you',function(){return this.h('Close and thrown weapons','')+this.seg([this.b('Give me all of them',()=>{for(const k of['karambit','butterfly','bat','whizgun','chair','cannon'])I()[k]=1;Game.save.whiz=100;UI.weapons()})])});
  addEventListener('keydown',e=>{
   if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel')||Rebuild.mode()!=='on foot')return;
   if(e.code==='KeyN'&&second())e.stopImmediatePropagation();
   if(e.code==='KeyR'&&knife(Game.arms()[Game.wpn])){look=true;e.stopImmediatePropagation();e.preventDefault()}
  },true)
 }
 /* What shops sell: by the letter of their kind in store-kinds.js. */
 const GOODS={karambit:['Karambit',45,'A hooked blade. Fast, close, and good for what the Knives skill does.'],butterfly:['Butterfly knife',65,'Faster still. R shows it off.'],chair:['Lawn chair',25,'Thrown, it stuns whoever it hits. It always comes back.'],whizgun:['Whiz Blaster',90,'Sprays cheese. Any cheesesteak refills it.']},SOLD={j:['karambit','butterfly'],g:['karambit','butterfly'],h:['butterfly','chair','whizgun'],A:['chair'],D:['chair']};
 const goods=k=>(SOLD[k]||[]).map(i=>({n:GOODS[i][0],p:GOODS[i][1],t:GOODS[i][2],has:()=>!!I()[i],f(){I()[i]=1;UI.weapons();UI.toast(GOODS[i][0],'Yours. Z opens the weapon wheel.',3)}}));
 return {W:W_,GOODS,goods,init,update,show,blocking,parry,stun,boss,civil,knife,shots,get since(){return now()-blkT},get combo(){return combo},get counter(){return counter},get lost(){return lost},hit(n){charge=Math.min(1.5,charge+n/25)},get charge(){return charge},bake(n){hot=Math.min(24,hot+n)},get hot(){return hot}}
})();
