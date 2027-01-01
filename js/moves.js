/* moves.js: stamina, crouching, and the perks of the Movement skill, on the
   legs of hero.js (Hero.moves). Q crouches and stands up again.

   Sprinting, jumping, dodging and blocking take stamina, which comes back after
   a moment's rest. Out of breath there is no sprint until a fifth is back.
   Away from a fight sprinting costs little, so crossing town on foot still works. */
'use strict';
const Moves=(()=>{
 const P=Game.P,M=Hero.moves,has=(b,n)=>Skills.has('mo',b,n),REST=.8,BACK=24,JUMP=5,DASH=14,CLIMB=10;
 let st=100,wait=0,out=false,crouch=false,slide=0,spare=false,air=false,burst=false,was=false,floor=0,bar,note,shown='',tip=0;
 const max=()=>100+.5*(Skills.level('mo')-10)+5*Skills.picked('stamina'),now=()=>U.time.value;
 const fight=()=>Skills.fighting();
 /* False: not enough breath for it. */
 function spend(n,must){if(Hero.god)return true;if(must&&st<n)return false;st=Math.max(0,st-n);wait=REST;if(!st)out=true;return true}
 function fill(n=max()){st=Math.min(max(),st+n);if(st>max()*.2)out=false}
 const stand=()=>{crouch=false};
 function press(){
  if(Hero.down||Hero.climbing)return;
  if(!crouch&&was&&has(1,2)&&Hero.grounded&&spend(8,true)){const v=Math.hypot(P.kx,P.kz)||1;slide=.75;Hero.lunge(P.kx,P.kz,Math.max(9.5,v*1.25),.75);Snd.play('swish');return}
  crouch=!crouch;if(crouch&&tip<1){tip=1;UI.toast('Crouching','Quieter and harder to see. Q stands up again.',2.6)}
 }
 /* Every step on foot, before the legs move. */
 M.step=(dt,{run,ground})=>{
  const up=(Hero.floor-floor)/Math.max(dt,.001);floor=Hero.floor;const climbs=ground&&up>.5&&up<12;
  if(slide>0&&(slide-=dt)<=0){slide=0;crouch=!run}
  if(ground)air=false;
  const go=run&&!out&&!crouch&&!slide;
  if(go&&!was)burst=has(3,1)&&st>=max()-1;if(!go||st<max()*.5)burst=false;was=go;
  if(go){const free=climbs&&has(2,1);if(!free)spend((climbs?10:fight()?7:3.5)*dt);ground_(.5)}
  else if((wait-=dt)<=0){fill(BACK*dt*(crouch||Math.hypot(P.kx,P.kz)<.4?1.3:1))}
  if(burst)shoulder();
  return {run:go,low:slide?1.15:crouch?1:0,pace:(slide?1:crouch?.52:1)*(burst?1.4:1)*(Game.blk?.6:1)}
 };
 M.climb=()=>has(2,3)&&(st>=CLIMB||Hero.god)?2.5:0;
 M.fall=()=>{if(!has(2,2))return 1;if(Math.hypot(P.kx,P.kz)>2){Hero.lunge(P.kx,P.kz,Math.max(6,Math.hypot(P.kx,P.kz)),.35);slide=.35}return .5};
 M.dash=({air:up,wait:cd})=>{
  if(up&&has(1,3)&&!air){if(!spend(DASH*.6,true))return false;air=true;stand();threat();return {free:1,hold:1}}
  if(cd>0){if(!(spare&&has(1,1)&&spend(DASH,true)))return;spare=false;threat();return {}}
  if(!spend(DASH,true)){Snd.play('ui');return false}spare=true;threat()
 };
 /* ---- XP: ground that hasn't been run over yet, climbs, and dodging what was about to hit ---- */
 const seen=new Set();let dodged=-9;
 function ground_(xp){const k=Math.round(P.x/10)+','+Math.round(P.z/10);if(seen.has(k))return;if(seen.size>6e4)seen.clear();seen.add(k);Skills.gain('mo',xp)}
 function threat(){if(now()-dodged<1.5||!Goons.threat())return;dodged=now();Skills.gain('mo',5);Snd.tone(760,.12,{v:.08,to:420})}
 Hero.on('hop',()=>{spend(JUMP);stand();ground_(.6)});
 Hero.on('climb',()=>{spend(CLIMB);stand();Skills.gain('mo',1.5)});
 Hero.on('ko',()=>{stand();slide=0;fill()});
 /* Top of the Steps: people in the way are pushed aside, not hurt. */
 function shoulder(){
  const v=Math.hypot(P.kx,P.kz);if(v<5)return;
  for(const q of[...Crowd.a])if(q.up&&!q.held&&!(q.bump>now())&&Math.hypot(q.x-P.x,q.z-P.z)<1.1&&Math.abs(q.y-P.y)<1.2){q.bump=now()+4;Guns.knock(q,1.6,V3(P.kx/v,.1,P.kz/v),3,1);Snd.play('hit')}
  for(const q of Events.goons)if(q.up&&!(q.bump>now())&&Math.hypot(q.x-P.x,q.z-P.z)<1.3){q.bump=now()+2;q.toss(.9,V3(P.kx,0,P.kz),5,1.5)}
 }
 function init(){
  Quests.WEAR.moves=()=>{const k=(1+.05*(Skills.perks('mo')[0]||0))*(1+.05*Skills.retired('mo'))*(1+.001*(Skills.level('mo')-10));Hero.bonus.walk*=k;Hero.bonus.platform*=k};
  Skills.on('change',()=>Quests.wear());Quests.wear();st=max();
  bar=document.createElement('div');bar.id='stamina';bar.innerHTML='<i></i>';note=document.createElement('div');note.id='stance';document.querySelector('#hero-health').append(bar,note);
  addEventListener('keydown',e=>{
   if(e.code!=='KeyQ'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel')||Rebuild.mode()!=='on foot')return;press()
  })
 }
 function update(){
  if(!bar)return;if(Driver.on||Rebuild.flight){stand();slide=0}
  const k=st/max();bar.style.opacity=k<.995?1:0;bar.firstChild.style.width=(k*100).toFixed(1)+'%';bar.classList.toggle('out',out);
  const s=Sneak.word()||(crouch?'Crouching':'');if(s!==shown){shown=s;note.textContent=s}
 }
 return {init,update,spend,fill,press,max,stand,get stamina(){return st},get crouched(){return crouch||slide>0},get sliding(){return slide>0},get running(){return was},get burst(){return burst}}
})();
