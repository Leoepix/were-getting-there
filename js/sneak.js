/* sneak.js: who has noticed the player, and the Sneak skill.

   Crews on corners (goons.js) have a meter each, e.aw from 0 to 1. It fills while
   they can see the player, faster up close, and with every step they can hear.
   Crouching makes both a lot shorter. At 1 they shout and the fight is on.
   Muggers looking at somebody else and officers who aren't after you count as
   unaware too, so an attack on them is an unseen one. */
'use strict';
const Sneak=(()=>{
 const P=Game.P,has=(b,n)=>Skills.has('sn',b,n),now=()=>U.time.value,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 let veil=0,lost=0,eased=-99,crowd=false,look=0,mark,peek=0,seenBy=0;const past=new WeakMap();
 const night=()=>W.day<.23||W.day>.8;
 const auto=()=>(1-.004*(Skills.level('sn')-10))*(1-.05*Skills.retired('sn'));
 const armed=()=>Game.wpn>0;
 /* From how far they can make the player out, and from how far they hear a step. */
 function sight(){return 19*(Moves.crouched?.42:Moves.running?1.25:1)*(night()?.65:1)*(W.weather!=='clear'?.85:1)*auto()*(crowd?.3:1)}
 function sound(){
  const v=Math.hypot(P.kx,P.kz);if(v<.5)return 0;const r=Moves.crouched?1.6:Moves.running&&!has(2,2)?12:5.5;return r*[1,.8,.7,.6][Skills.perks('sn')[0]||0]*auto()
 }
 const eyes=V3(),to=V3();
 function sees(e){
  if(veil>0)return 0;const d=dist(e,P),R=sight();if(d>R||Math.abs(e.y-P.y)>5)return 0;
  const c=Math.cos(Math.atan2(P.x-e.x,P.z-e.z)-e.a);if(c<.2&&d>1.1)return 0;
  eyes.set(e.x,e.y+1.45,e.z);to.set(P.x,P.y+1.2*Hero.size,P.z).sub(eyes);const l=to.length();if(l>.6&&Guns.wall(eyes,to.divideScalar(l),l)<l-.5)return 0;return 1-d/R*.85
 }
 function notice(e,dt){
  if((e.sl=(e.sl||0)-dt)<0){e.sl=.12;e.sv=sees(e);e.sh=dist(e,P)<sound()}
  const up=e.sv*2.1+(e.sh?.55:0);e.aw=clamp((e.aw||0)+(up||-.22)*dt);if(up)seenBy=now();
  if(e.aw>.35&&!(e.ask>now())){e.ask=now()+6;Game.popW(V3(e.x,e.y+e.D.h+.45,e.z),'?','#ffd23f')}
 }
 /* Would this be an attack out of nowhere? */
 const unseen=q=>!!(q.unaware===1&&q.crew||Trouble.L.some(e=>e.a===q&&e.phase==='hunt')||q.cop&&!Police.n&&!q.los);
 const QUIET=w=>{const k=Guns.kind(w);return !k||k==='knife'||k==='blunt'||k==='thrown'||!Goons.loud(w)};
 const dmg=Guns.hook.damage;Guns.hook.damage=e=>{
  dmg?.(e);const q=e.q;if(e.burn&&!q.crew)return;const u=unseen(q);if(!q.crew)q.unaware=u?1:0;if(!u||e.blast)return;
  if(has(1,1))e.dmg*=e.kind==='knife'?4:2;if(e.kind==='rifle'&&Skills.change(1))e.dmg*=3
 };
 function killed(q,quiet){
  Skills.gain('sn',quiet?16+Skills.me():6);if(has(3)){const again=veil>0;veil=4;UI.toast('GHOST TRAIN',again?'Again.':'Nobody can see you for 4 seconds.',1.4);Snd.tone(220,.5,{v:.1,to:880})}
 }
 Guns.on('hit',e=>{const q=e.target;if(q.crew&&q.hp>0)Goons.Crews.heard(q,false,false)});
 Guns.on('down',e=>{const q=e.target;if(q.unaware)killed(q,QUIET(e.gun));if(q.crew)Goons.Crews.heard(q,true,QUIET(e.gun))});
 /* Lights Out: from behind, without a sound. */
 function behind(q){const d=dist(q,P);return d<1.7&&Math.abs(q.y-P.y)<1.4&&Math.cos(Math.atan2(P.x-q.x,P.z-q.z)-q.a)<-.1}
 function lights(q){Me.atk=1;Guns.hurt(q,(q.max||100)*60,'chest',V3(-Math.sin(P.yaw),.1,-Math.cos(P.yaw)),1,'hands',{melee:1});Snd.nz(.18,300,{v:.14,to:120})}
 Police.hook.veil=()=>veil>0;
 Police.hook.lost=n=>Skills.gain('sn',14*Math.max(1,n||1));
 function forget(dt){
  // Vanish: nobody has laid eyes on the player for two seconds.
  const L=Events.goons.filter(e=>e.up),cops=Police.n>0&&Police.men.some(o=>o.up&&!o.bye);if(!has(1,3)||!L.length&&!cops||Hero.down||Driver.on||Trains.ride||Metro.ride){lost=0;return}
  if((look-=dt)>0)return;look=.2;
  const spotted=Police.men.some(o=>o.up&&o.los)||L.some(e=>{const a=V3(e.x,e.y+1.4,e.z),b=V3(P.x,P.y+1.1*Hero.size,P.z).sub(a),l=b.length();return veil<=0&&l<40&&(l<2||Guns.wall(a,b.divideScalar(l),l)>l-.5)});
  lost=spotted?0:lost+.2;if(lost<2)return;lost=0;
  if(L.length){Events.forget();Skills.gain('sn',12);UI.toast('VANISHED','They gave up looking.',2)}
  if(cops&&now()-eased>20){eased=now();Police.ease('VANISHED','One star less.')}
 }
 function update(dt){
  veil=Math.max(0,veil-dt);
  if((peek-=dt)<0){
   peek=.4;let n=0;if(has(2,1)&&!armed()&&!Moves.running)for(const p of Crowd.a)if(p.up&&!p.cop&&dist(p,P)<4.5&&Math.abs(p.y-P.y)<2)n++;crowd=n>2;
   // Walking right past a crew is practice.
   for(const c of Goons.Crews.L){const d=dist(c,P),s=past.get(c)||{};if(d<13&&!c.hot&&c.a.length)s.in=1;else if(d>26&&s.in&&!s.paid&&!c.hot&&c.a.length){s.paid=1;Skills.gain('sn',10+Skills.me()/2);UI.toast('Slipped past','They never knew.',1.8)}past.set(c,s)}
  }
  forget(dt);draw()
 }
 /* The eye over their heads: how close they are to noticing. */
 function draw(){
  const L=Goons.Crews.all().filter(e=>e.up&&e.aw>.02&&dist(e,P)<45);
  if(!mark){const g=new T3.PlaneGeometry(.5,.09);mark=new T3.InstancedMesh(g,new T3.MeshBasicMaterial({color:'#ffffff',toneMapped:false,depthTest:false,transparent:true}),12);mark.renderOrder=41;mark.frustumCulled=false;mark.setColorAt(0,new T3.Color());W.scene.add(mark)}
  let n=0;const M=new T3.Matrix4(),s=V3(),c=new T3.Color();for(const e of L.slice(0,12)){M.compose(V3(e.x,e.y+e.D.h+.4+(e.D.fly||0)*.75,e.z),W.cam.quaternion,s.set(Math.max(.05,e.aw),1,1));mark.setMatrixAt(n,M);mark.setColorAt(n++,c.set(e.aw>.6?'#ff5a3a':'#ffd23f'))}
  mark.count=n;mark.visible=!!n;if(n){mark.instanceMatrix.needsUpdate=true;mark.instanceColor.needsUpdate=true}
 }
 const word=()=>veil>0?'Invisible':!Moves.crouched&&!crowd?'':now()-seenBy<.5?'Noticed':crowd?'In the crowd':Goons.Crews.L.some(c=>!c.hot&&c.a.length&&dist(c,P)<30)?'Hidden':'';
 function init(){
  FriendKit.uses.push(add=>{
   if(!has(1,2)||Moves.sliding)return;for(const q of[...Goons.Crews.all(),...Trouble.L.filter(e=>e.phase==='hunt').map(e=>e.a)])if(q.up&&behind(q))add(q.x,q.y,q.z,2,'Lights out',()=>{if(q.up&&behind(q))lights(q)})
  })
 }
 return {init,update,notice,word,unseen,sight,sound,night,get veil(){return veil},set veil(v){veil=v}}
})();
