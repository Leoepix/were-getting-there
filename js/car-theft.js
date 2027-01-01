/* car-theft.js: breaking into a parked car on the 1:1 map. The three games are the first game's
   (Steal in cars.js): stop the needle to pop the lock, touch the right wire, and hold E to crank
   the starter and let go in the green. A slip sets off the alarm, and what is heard or seen brings
   the police. The very first car is easy and quiet. Cars you own or left somewhere just open, and
   so does a car that has stopped in traffic (traffic.js).

   Parked cars come from CarModels (garages, the mall lots). See docs/crime-work.md. */
'use strict';
const CarTheft=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,XP={first:40,again:10},REACH=1.8,WRONG=4;let held=false;
 const needs=q=>!!q?.o&&!MOTORS[Driver.idOf(q.o.k)].pedal;
 const there=q=>q.list.includes(q.o);
 Object.assign(Steal,{
  el(){let e=$('wire');if(!e){e=document.createElement('div');e.id='wire';e.innerHTML='<b></b><div><u></u><i></i></div><span></span>'}if(e.parentNode!==document.body)document.body.append(e);return e},
  held:()=>held,
  seen(r){return Crowd.a.filter(p=>p.up&&Math.hypot(p.x-P.x,p.z-P.z)<r).length+Traffic.a.filter(c=>Math.hypot(c.x-P.x,c.z-P.z)<r*.8).length*.4},
  alarm(x,z){this.al={x,z,t:11};UI.toast('Alarm!','',1.4);if(this.seen(38)>=1)Police.crime(1,'A car alarm',null,60);else if(Math.random()<.5)Police.crime(1,'A car alarm',null,200)}
 });
 function start(q){
  if(Miss.busy()||Steal.w||!there(q))return;const o=q.o,id=Driver.idOf(o.k),M=MOTORS[id],nice=M.t==='l',easy=Steal.first();
  Steal.begin({title:`Stealing a ${M.n}`,seq:['lock','wire','crank'],n:nice?2:1,nw:nice?3:2,g:easy?.3:nice?.16:.22,sp:nice?1:easy?.6:.75,wt:easy?.75:nice?.48:.6,q,
   bad(w){if(easy)return;if(!w.al){w.al=1;Steal.alarm(o.x,o.z)}if(w.miss>=WRONG){UI.toast('You flooded it','Start over, or pick another one.',3);return false}},
   done(){
    if(!there(q)||Driver.on)return;const v=Driver.board(q);if(!v)return;const first=Steal.first();v.hot=1;v.hp=nice?100:rnd(62,100);S().stats.stole=(S().stats.stole||0)+1;Snd.play('open');Skills.award(first?XP.first:XP.again);
    UI.toast(`${M.n}. Hot.`,easy?'W gas, S brake, A and D steer, E to get out. A body shop can make it really yours.':'You can’t garage it as it is. A body shop can respray it, buy it, or paper it.',4.5);Ride.store();
    if(easy)return;if(nice)Police.crime(1,'That one was tracked',null,200);else if(Steal.seen(20)>=1.5)Police.crime(1,'Car theft',null,30)
   }})
 }
 const typing=e=>e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
 // E belongs to the lock while you are at it. It listens before every other E.
 addEventListener('keydown',e=>{if(e.code!=='KeyE'||!Steal.w||typing(e)||K.open()||Trouble.hand())return;e.stopImmediatePropagation();e.preventDefault();if(!e.repeat){held=true;Steal.hit()}},true);
 addEventListener('keyup',e=>{if(e.code==='KeyE')held=false},true);addEventListener('blur',()=>held=false);
 {const key=Driver.key;Driver.key=function(code){
  if(code==='KeyE'&&!Driver.on&&!Hero.down&&!Hero.riding()){const q=Driver.closest();if(needs(q))return start(q)}
  return key.call(this,code)}}
 function update(dt){
  const w=Steal.w;
  if(w&&(Driver.on||Combat.on||Hero.down||Rebuild.flight||!there(w.q)||Math.hypot(P.x-w.x,P.z-w.z)>REACH))Steal.stop();else if(w&&!K.open()&&dt>0)Steal.tick(dt);
  const A=Steal.al;if(A&&dt>0){A.t-=dt;A.b=(A.b||0)-dt;if(A.b<0){A.b=.55;const d=Math.hypot(A.x-P.x,A.z-P.z);if(d<80)Snd.tone(A.f=A.f===740?590:740,.3,{v:.13*(1-d/80),type:'square'})}if(A.t<0)Steal.al=null}
 }
 function init(){
  DevUI.add('you',function(){return this.h('Car theft',`${S().stats.stole||0} stolen`)+this.seg([this.b('Next one is the first',()=>{S().stats.stole=S().stats.jack=0}),this.b('Next one is hard',()=>{S().stats.stole=Math.max(1,S().stats.stole||0)})])})
 }
 return{init,update,start,needs}
})();
SideStories.parts.push(CarTheft);
