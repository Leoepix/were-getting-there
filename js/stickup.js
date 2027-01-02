/* stickup.js: robbing the shops you can walk into (stores.js) on the 1:1 map.

   Draw a gun, aim at the clerk, and they put their hands up and fill a bag. Keep the gun on
   them: look away and they duck, and some have a gun of their own. The longer you stay the
   more you get, and the likelier somebody presses the button. Whoever is left calls the
   police when you go. The money is yours once nobody looks for you. Knocked out or
   arrested, it goes back.

   With the clerk down, E at the counter empties the register. Banks have a place of their
   own (heist-city.js), and the clinics, the cookie bakery and the studio are left alone.
   People in a shop can be hit from here on: they are entries in Guns.people with civ set, so
   crowd.js and police.js treat them like anybody on the street.

   Saved in Game.save.rob: bag, n (shops robbed), take (dollars so far) and
   done {shop: [when, what was left]}. See docs/robberies.md. */
'use strict';
const Stickup=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,clock=()=>S().stats.time||0;
 const AGAIN=900,XP={first:20,again:5},NOT='HJSk',HOLD=.6,GRACE=1.6,KEEP=80; // seconds until a shop has money again; seconds of aiming; seconds you may look away; shops remembered
 /* what is in the register, in dollars */
 const PAY={j:[350,700],g:[300,600],e:[180,350],a:[150,320],q:[140,260],p:[120,260],b:[110,240],D:[120,260],A:[110,230],r:[90,200],s:[90,190],d:[70,150],h:[80,170],u:[80,170],x:[60,140],t:[50,110],c:[50,110],y:[50,110]},SOME=[40,90];
 /* how many clerks in a hundred have a gun under the counter */
 const ARMED={g:100,j:35,q:30,b:25,d:20,u:15,x:12},FEW=5;
 const UP=['Okay! Okay! Take it!','It’s mostly singles, I swear!','Don’t shoot, I got the early shift tomorrow!','You serious? Over a Tuesday register?','Alright, alright. Hands are up. See ’em?'],
  FILL=['There’s coupons in here. You want the coupons?','The drawer sticks. Everybody knows it sticks.','My manager’s gonna make me fill out a form.','You want a bag for the bag?'],
  GUN_=['Not today, pal.','Third time this year. I bought my own.','Wrong store, hon.'],SLIP='You looked away';
 const num=(v,a,b)=>Number.isFinite(v)?clamp(Math.round(v),a,b):0;
 Ride.FIELDS.rob=v=>({bag:num(v?.bag,0,1e5),n:num(v?.n,0,1e6),take:num(v?.take,0,1e9),done:Object.fromEntries(Object.entries(v?.done&&typeof v.done==='object'?v.done:{}).filter(([,a])=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)).slice(-KEEP))});
 let J=null,room=null,targets=[],aimed=0,hold=0,line,told='',force=null;
 const key=U=>`${U.name}|${Math.round(U.x)}|${Math.round(U.z)}`,can=U=>!!U&&!NOT.includes(U.k)&&!!U.clerk;
 const clerk=()=>targets.find(q=>q.f===room?.clerk),left=U=>{const d=S().rob.done[key(U)];return d&&clock()>=d[0]&&clock()-d[0]<AGAIN?d[1]:null};
 const busy=()=>Miss.on||K.fight||Events.fight||Bosses.on||Combat.on||Hero.down||UI.fading||K.open();
 /* ---- the people in the shop, as what can be hit ---- */
 function enter(U){
  targets=(U.folk||[]).filter(f=>f.m.userData.who&&!f.gone).map(f=>{const w=whois(f.m.userData.who),[x,z]=U.at(f.x,f.v);
   return {civ:1,i:'shop'+Math.round(x*9)+'-'+Math.round(z*9),f,w,m:{get visible(){return f.m.visible},set visible(v){f.m.visible=v},position:V3(),rotation:new T3.Euler(),scale:V3(1,1,1)},x,z,y:f.y,a:0,sc:w.h,head:1.8,up:true,flat:false,hp:f===U.clerk?80:60,max:f===U.clerk?80:60,jolt:0,wait:0,level:Skills.me()}});
  room=U
 }
 function people(dt){
  const U=room,turn=U.G.rotation.y;
  for(const q of [...targets]){
   const f=q.f;if(q.burn)Guns.burning(q,dt);
   if(q.hp<=0){
    f.gone=1;targets.splice(targets.indexOf(q),1);
    // nobody bumps into where they stood
    const i=(U.solid||[]).findIndex(o=>o.tag==='prop'&&Math.abs(o.w-.22)<.01&&Math.hypot(o.x-q.x,o.z-q.z)<.1);if(i>=0)rmCol(U.solid.splice(i,1)[0]);
    continue
   }
   if(q.flat&&(q.wait-=dt)<=0){if(q.body&&Phys.a.includes(q.body))Phys.gone(q.body);q.body=null;q.flat=false;q.up=true;f.m.visible=true}
   [q.x,q.z]=U.at(f.x,f.v);q.y=f.m.position.y;q.a=f.m.rotation.y+turn
  }
 }
 /* Another pose for somebody who stands: kitPerson bends the arms when it makes them. */
 function pose(f,p){
  if(f.pose===p)return;f.pose=p;const m=kitPerson({...f.m.userData.who,pose:p});f.m.geometry.dispose();f.m.geometry=m.geometry;
  if(p==='aim'){const g=new GB();GUNM.sidearm(g);const h=g.mesh(MAT.vc,false),t=(y,z,y0,a)=>[y0+(y-y0)*Math.cos(a)+z*Math.sin(a),-(y-y0)*Math.sin(a)+z*Math.cos(a)],[y,z]=t(...t(.8,.03,JOINT.el,.16),JOINT.sh,1.36);h.position.set(-.235,y,z);h.rotation.set(1.52-Math.PI/2,Math.PI,0,'YXZ');h.name='Clerk’s gun';f.m.add(f.gun=h)}
  else if(f.gun){disposeTree(f.gun);f.gun=null}
 }
 /* ---- the robbery ---- */
 const facing=q=>{const x=q.x-P.x,z=q.z-P.z,d=Math.hypot(x,z)||1;return {d,c:(-Math.sin(P.yaw)*x-Math.cos(P.yaw)*z)/d}};
 /* The crosshair is on them: in third person the camera looks over a shoulder, so this goes by the camera. */
 function onThem(q){
  const o=W.cam.position,d=V3(0,0,-1).applyEuler(W.cam.rotation),x=q.x-o.x,z=q.z-o.z,l=Math.hypot(d.x,d.z)||1,along=(x*d.x+z*d.z)/l,high=o.y+d.y/l*along-q.y;
  return q.up&&along>0&&facing(q).d<8&&Math.abs(x*d.z-z*d.x)/l<.5&&high>.2&&high<2.3&&Trouble.sight(P,q)
 }
 function start(st){
  const U=room,l=left(U),[a,b]=PAY[U.k]||SOME,armed=force??Math.random()*100<(ARMED[U.k]??FEW);force=null;
  J={U,st,got:0,left:l??Math.round(rnd(a,b)),t:0,away:0,out:0,rang:0,button:rnd(4,16),gun:armed&&st==='hold'?rnd(1.5,5):1e9,cd:0,said:rnd(4,7)};J.rate=Math.max(J.left,20)/(st==='hold'?11:7);
  if(st==='hold'){U.held=1;pose(U.clerk,'hands');Snd.play('ui');UI.say('Clerk',pick(UP));(S().shops||={})[U.name]=0;if(J.left<1)UI.toast('The register’s empty','Somebody robbed it already. You.',3)}
 }
 const note=()=>{const d=S().rob.done,k=key(J.U);delete d[k];d[k]=[Math.round(clock()),Math.round(J.left)];for(const o of Object.keys(d).slice(0,-KEEP))delete d[o]};
 /* Somebody in there calls it in. Once a robbery. */
 function ring(why){if(J.rang)return;J.rang=1;const rich='jg'.includes(J.U.k);Police.crime(Police.n?1:rich?3:2,why||'Armed robbery',null,200)}
 function take(dt,k=1){
  const n=Math.min(J.left,J.rate*k*dt);if(!(n>0))return;J.left-=n;J.got+=n;const d=Math.floor(J.got);if(Math.floor(d/20)>(J.coin||0)){J.coin=Math.floor(d/20);Snd.play('coin')}
  if(J.left<.01){J.left=0;UI.toast('That’s all of it','Go.',2)}
 }
 function draws(){J.st='fight';J.cd=1;J.U.held=1;pose(J.U.clerk,'aim');Snd.play('bad');UI.say('Clerk',pick(GUN_));UI.toast('They have a gun','',1.8)}
 /* They stop handing it over and get down behind the counter. */
 function ducks(){const U=J.U;U.held=0;U.fear=18;pose(U.clerk,'stand');J.st='over';ring()}
 function finish(){
  const j=J,U=j.U,q=S().rob,n=Math.round(j.got);if(targets.some(q=>q.hp>0))ring();note();J=null;U.held=0;if(U.clerk&&!U.clerk.gone&&U.G)pose(U.clerk,'stand');U.fear=Math.max(U.fear||0,12);hold=4;
  if(n>0){j.first=!(q.n>0);q.n++;q.bag+=n;UI.toast(`${$n(q.bag)} in the bag`,'Lose the police and it’s yours.',5)}Ride.store()
 }
 function rob(dt){
  const U=J.U,q=clerk(),here=Stores.inside===U;J.t+=dt;
  if(!here){if((J.out+=dt)>.4||!Stores.live.has(U)){if(J.st==='fight'&&q?.up&&Stores.live.has(U)&&Math.hypot(q.x-P.x,q.z-P.z)<14)shoot(q,dt);else return finish()}return}
  J.out=0;
  if(J.st!=='grab'&&!(q?.hp>0)){J.st='over';U.held=0;return}
  if(J.st!=='grab'&&!q.up)return; // knocked down
  if(J.st==='fight')return shoot(q,dt);
  if(J.st==='grab'){const [x,v]=U.to(P.x,P.z);if(Math.hypot(x-J.x,v-J.v)>1.1||J.left<=0){J.st='over';return}take(dt);return}
  if(J.st!=='hold')return;
  const {d,c}=facing(q),on=!!Guns.gun&&c>.75&&d<9;J.away=on?0:J.away+dt;U.fear=2;
  if(J.t>J.gun)return draws();
  if(J.away>GRACE){if(J.gun<1e8)return draws();UI.toast(SLIP,'The clerk’s behind the counter and on the phone.',3);return ducks()}
  if(on)take(dt);if(J.t>J.button)ring('Silent alarm');
  if((J.said-=dt)<0&&J.left>0){J.said=rnd(5,8);UI.say('Clerk',pick(FILL))}
 }
 function shoot(q,dt){if(Hero.down||(J.cd-=dt)>0)return;if(!Trouble.sight(q,P)){J.cd=.3;return}const a=Math.atan2(P.x-q.x,P.z-q.z);if(Math.abs(angDiff(q.a,a))>.3){J.cd=.1;return}J.cd=rnd(1,1.7);q.a=a;ring('Shots fired in a store');Trouble.fire(q,'The clerk shot you')}
 /* With nobody left at the counter. */
 function grab(){const U=room,[x,v]=U.to(P.x,P.z);if(!J)start('grab');else J.st='grab';Object.assign(J,{x,v,rate:Math.max(J.left,20)/7})}
 const mine=U=>!!S().blocks?.[U.name];
 const empty=U=>J?.U===U?J.left<1:(left(U)??1)<1;
 const gone=U=>!!U.clerk?.gone;
 /* what E at the counter says and does in place of the shop's own (store-kinds.js) */
 StoreKinds.hook.word=U=>{
  if(!can(U))return '';if(gone(U))return empty(U)?'The register is empty':J?.st==='grab'?'Stay close':'Empty the register';
  return J?.U===U&&J.st!=='over'?'Hurry them up':U.fear>0?'':left(U)!==null?'The clerk remembers you':''};
 StoreKinds.hook.counter=U=>{
  if(!can(U))return false;
  if(gone(U)){if(U===room&&!empty(U)&&J?.st!=='grab'&&!busy())grab();return true}
  if(J?.U===U&&J.st!=='over'){UI.say('Clerk','I’m going as fast as I can!');return true}
  if(U.fear>0||left(U)===null)return false;
  Snd.play('bad');UI.say('Clerk',pick(['You got some nerve. Get out.','I know that face. Out.','We’re closed. To you.']));return true};
 /* ---- the bag ---- */
 function lost(){const q=S().rob;if(J){note();J.U.held=0;J=null}if(!(q.bag>0))return;q.bag=0;UI.toast('The bag’s gone','Everything in it went back to the store.',4);Ride.store()}
 function payout(dt){
  const q=S().rob;if(!(q.bag>0)||J)return;if(hold>0){hold-=dt;return}
  if(Police.n||Police.status.state!=='none'||Stores.inside||Hero.down||UI.fading||Miss.on)return;
  const n=q.bag;q.bag=0;const first=!(q.take>0);q.take+=n;Ride.earn(n,'Clean getaway');Skills.award(first?XP.first:XP.again);Ride.store()
 }
 function say(){
  let s='';const U=Stores.inside,q=S().rob;
  if(K.open()||Hero.down);else if(J&&U===J.U){const n=$n(Math.floor(J.got));s=J.st==='hold'?J.left>0?`${n} so far. Keep the gun on them`:`${n}. The register’s empty, get out`:J.st==='grab'?`${n} so far. Stay at the register`:J.st==='fight'?'The clerk is shooting. Get out or shoot back':J.got>=1?`${n}. Get out of here`:''}
  else if(q.bag>0&&(Police.n||Police.status.state==='call'))s=`${$n(q.bag)} in the bag. Lose the police and it’s yours`;
  else if(U&&U===room&&can(U)&&Guns.gun&&!gone(U)&&!(U.fear>0)&&left(U)===null&&!busy()){const c=clerk();if(c?.up&&facing(c).d<6&&!mine(U))s='Aim at the clerk to rob the store'}
  if(s!==told){told=s;Hud.ask(line,s)}
 }
 function update(dt){
  if(!(dt>0))return;const U=Stores.inside;
  if(!J){if(room&&room!==U){room=null;targets=[];aimed=0}if(U&&U!==room&&can(U)&&U.G)enter(U)}
  if(room&&!Stores.live.has(room)){if(J)finish();room=null;targets=[]}
  if(room)people(dt);
  if(J)rob(dt);
  else if(room){
   const q=clerk();aimed=q&&Guns.gun&&Inp.rdown&&!busy()&&!(room.fear>0)&&onThem(q)?aimed+dt:0;
   if(aimed>HOLD){aimed=0;if(mine(room)){UI.toast('It’s partly yours','You’d be robbing yourself.',2.4);aimed=-3}else start('hold')}
  }
  payout(dt);say()
 }
 function init(){
  S().rob=Ride.FIELDS.rob(S().rob);line=Hud.line('top');Guns.people.push(()=>targets);Hero.on('ko',lost);
  DevUI.add('you',function(){
   const go=(k,a)=>()=>{this.close();if(J)finish();S().rob.done={};Stores.go(k).then(n=>{force=a;if(!n)UI.toast('None close by','',2)})};
   return this.h('Store robberies',`${S().rob.n} robbed, ${$n(S().rob.take)} taken`)+this.seg([this.b('A deli',go('d',false)),this.b('A deli, armed clerk',go('d',true)),this.b('A jeweler',go('j',false)),this.b('Shops forget you',()=>{S().rob.done={}})])
  })
 }
 return {init,update,lost,AGAIN,PAY,ARMED,get job(){return J},get targets(){return targets},set force(v){force=v}}
})();
SideStories.parts.push(Stickup);
