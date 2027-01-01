/* grit.js: the Toughness skill. Everything that hurts on foot passes through here
   (Hero.moves.hurt), after the lid in the other hand has had its say (melee.js). */
'use strict';
const Grit=(()=>{
 const has=(b,n)=>Skills.has('to',b,n),M=Hero.moves,P=Game.P,now=()=>U.time.value,PARRY=.24,STUBBORN=240;
 let wind=false,last=-999,mob=false,look=0;
 const less=()=>(1-.003*(Skills.level('to')-10))*(1-.06*(Skills.perks('to')[0]||0))*(1-.05*Skills.retired('to'))*(mob?.6:1);
 /* Close by means a fist, a cone or a clamp; further off it was a shot. */
 const who=()=>Goons.foes(30).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z));
 M.hurt=(n,fall)=>{
  if(!fall&&Melee.blocking()){
   if(Melee.since<PARRY*(has(2,2)?2:1)){const L=who(),near=L[0]&&Math.hypot(L[0].x-P.x,L[0].z-P.z)<3.6;Melee.parry(near?L[0]:L.find(q=>q.up));Skills.gain('to',5);return 0}
   const w=Skills.has('bl',2,2);Moves.spend(n*(w?.5:1));Snd.play('bat');Skills.gain('to',n*.25);n*=w?.05:.22
  }
  const S=Game.save,max=Hero.stat('health');if(!fall)Skills.gain('to',Math.min(n,30)*.4);n*=less();
  if(!fall&&Skills.change(4))Melee.hit(n);
  if(S.hp-n<=0&&has(1,3)&&now()-last>STUBBORN){last=now();S.hp=Math.max(S.hp,1.5);UI.toast('TOO STUBBORN','Not today. Ready again in four minutes.',2.6);Snd.play('roar');n=S.hp-1}
  if(S.hp-n<max*.25&&has(1,2)&&!wind&&Skills.fighting()){wind=true;const up=max*.25;setTimeout(()=>{if(!Hero.down){Hero.heal(Math.min(max,S.hp+up));Moves.fill();UI.toast('SECOND WIND','',1.6);Snd.play('good')}},260)}
  return n
 };
 /* Everybody gets their breath back to half. Walk It Off brings the rest. */
 M.rest=()=>has(1,1)?1:.5;
 const dmg=Guns.hook.damage;Guns.hook.damage=e=>{dmg?.(e);if(mob)e.dmg*=1.4};
 /* Brain Freeze */
 function ate(f){
  if(!has(2,3)||!/water ice|gelat/i.test(f.n))return;let n=0;for(const q of Goons.foes(8)){q.chill=3;n++;FX8.emit(8,V3(q.x,q.y+1.4,q.z),{c:'#bfe8ff',sp:2,life:.8,s:.07,g:2})}
  Snd.play('ice');if(n)UI.toast('BRAIN FREEZE','Everyone near you slows down.',1.6)
 }
 function update(dt){
  if((look-=dt)>0)return;look=.25;if(!Skills.fighting()){wind=false}
  const on=has(3)&&!Hero.down&&Goons.foes(12).length>2;if(on&&!mob){UI.toast('NO ONE LIKES US','We don’t care.',1.6);Snd.play('crowd')}mob=on
 }
 return {update,ate,less,get mob(){return mob}}
})();
