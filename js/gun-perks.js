/* gun-perks.js: what the perks of the five gun skills do. guns.js calls the
   functions in Guns.hook at the right moment; the plain numbers (magazines,
   reload times, range) are set once in apply() whenever a perk changes. */
'use strict';
const GunPerks=(()=>{
 const P=Game.P,SKILL={handgun:'hg',rifle:'ri',smg:'sm',heavy:'he',shotgun:'sh',knife:'kn',blunt:'bl',thrown:'th',bow:'th'},skill=w=>SKILL[Guns.kind(w)],has=Skills.has,H=Guns.hook;
 const FULL=['rifle','ak47','m4','lr300','hmlmg'],PUMP=Guns.BASE.shotgun;
 let quick=false,double=null,next=null,held=0,streak=0,run=0,rush=false,still=0,hard=0,both=false,barrel=0,breath=2,holding=false,shift=false,winded=false,time=1,slowed=0,real=0,virtual=0,lastShot=-9,t=0,box,chips,air;
 const mag=()=>Game.save.mag;
 function apply(){
  const b=Guns.bonus,p=(k,b,n,v)=>has(k,b,n)?v:1;
  b('reload',p('hg',2,2,.65),'handgun');b('magazine',p('sm',1,2,1.4),'smg');b('magazine',p('he',1,3,2),['rocket']);
  for(const w of FULL)b('recoil',p('ri',2,1,.65),[w]);
  b('spread',p('sh',2,2,.7),'shotgun');b('range',p('sh',2,2,1.3),'shotgun');b('range',p('he',2,3,1.5),['flamer']);
  b('reserve',1+.1*Skills.picked('pockets'));
  // Fan the Hammer: held down, six rounds in .75 s.
  const fan=has('hg',2,3);GUN.revolver.auto=fan?1:0;b('rate',fan?.15/Guns.BASE.revolver.rate:1,['revolver']);
  // Slugs: one bullet with most of the shell's weight.
  const slug=has('sh',2,3)&&Skills.slug,G=GUN.shotgun;G.d=slug?74:PUMP.d;G.n2=slug?undefined:PUMP.n2;if(slug){G.sp=.007;G.r=70}
  Hero.bonus.health=1+(Skills.picked('health')*5+(Game.save.items.calm?25:0)+(Game.save.items.woodsband?15:0)+(s8().lt.includes('rush')?40:0)+Object.keys(s8().banks||{}).length*6+(Game.save.nightRewards?.laundry?20:0)+(typeof Finds==='undefined'?0:Finds.worth('hp')))/Hero.BASE.health;
  if(Game.save.hp>Hero.stat('health'))Game.save.hp=Hero.stat('health');
  if(document.querySelector('#hero-health'))UI.health(Game.save.hp,Hero.stat('health'));
  if(!has('sm',3))rush=false;if(!has('hg',3)&&double==='hg')double=null;if(!has('ri',3)&&double==='ri')double=null;
  UI.weapons()
 }
 Skills.on('change',apply);
 /* ---- XP from the guns ---- */
 Guns.on('hit',e=>{const k=SKILL[e.kind];if(k)Skills.hit(e.target,k,e.took);if(!e.target.drill)Skills.fought()});
 Guns.on('down',e=>{
  const k=SKILL[e.kind],w=e.gun,G=GUN[w];Skills.down(e.target,{skill:k,part:e.part,distance:e.distance});
  if(k==='hg'&&e.part==='head'&&has('hg',3)){mag()[w]=G.mag;next='hg'}
  if(k==='ri'&&e.distance>40&&has('ri',3))next='ri';
  if(k==='sh'&&e.distance<=5&&has('sh',3)){mag()[w]=Math.min(G.mag,mag()[w]+2);hard=4;Hero.bonus.hurt=.6}
  UI.weapons()
 });
 /* ---- before the trigger ---- */
 H.drawn=w=>{
  held=streak=run=0;rush=false;double=next=null;
  if(w&&skill(w)==='hg'&&has('hg',2,1)){Game.cd=0;quick=true}else quick=false
 };
 H.before=(w,{click,held:down,on,dt})=>{
  const k=skill(w),G=GUN[w],moving=Math.hypot(P.kx,P.kz)>.4||Hero.lift>.05;
  still=moving?0:still+dt;held=down?held+dt:0;if(!down&&!click)streak=0;
  Hero.quick=k==='hg'&&has('hg',1,1)?1.3:1;
  if(k==='sm'){
   // Longer on the trigger: tighter. More hits: faster.
   const base=Guns.BASE[w];G.sp=base.sp*(has('sm',1,1)?lerp(1,.35,clamp(held/1.5)):1);G.rate=base.rate/(1+(has('sm',1,3)?.02*Math.min(20,streak):0));
   if(rush&&mag()[w]<2)mag()[w]=2
  }
  if(k==='hg'){const base=Guns.BASE[w];G.sp=base.sp*(quick?(G.n2?.4:0):w==='revolver'&&has('hg',2,3)&&t-lastShot<.3?5:1)}
  // Shell Game: the shells that are in are in.
  if(k==='sh'&&click&&Arms.rl>0&&Arms.rw===w&&has('sh',2,1)){
   const S=Game.save,n=Math.min(Math.floor((1-Arms.rl/G.rl)*(G.mag-S.mag[w])),S.ammo[w]||0);
   if(S.mag[w]+n>0){S.mag[w]+=n;S.ammo[w]-=n;Arms.rl=0;Game.cd=0;UI.weapons()}
  }
  both=w==='twin'&&has('sh',1,3)&&mag()[w]===2&&!Game.ads;barrel=0
 };
 H.again=w=>w==='twin'&&both&&barrel===1;
 H.sprints=(w,loading)=>{const k=skill(w);return loading?k==='hg'&&has('hg',2,2)||k==='sh'&&has('sh',2,1):k==='sm'&&has('sm',2,1)};
 H.silent=w=>double==='ri'&&skill(w)==='ri';
 /* ---- what a hit does ---- */
 H.damage=e=>{
  const {q,gun:w,part,distance:d}=e,k=SKILL[e.kind];if(!k)return;let m=Skills.power(k)*(Game.save.items.busted?1.25:1); // what beating Rita brings (street-work.js)
  if(!e.burn){
   if(k==='hg'){
    if(part==='head'&&has('hg',1,1))m*=1.25;
    if(has('hg',1,3)&&GUN[w].mag>1&&!mag()[w])m*=3;
    if(has('hg',1,2)){if(/Leg/.test(part)&&q.run)later(q,()=>Guns.knock(q,2.5,e.d,2));if(/Arm/.test(part))Guns.disarm(q)}
   }
   if(k==='ri'){if(has('ri',1,2))m*=1+.4*clamp((d-20)/40);if(has('ri',2,3)&&still>=2)m*=1.25}
   if(k==='sh'){
    if(d<=4&&has('sh',1,1))m*=1.4;
    if(both){e.up=7;e.f*=1.6}
    if(d<=5&&(has('sh',1,2)||both))later(q,()=>Guns.knock(q,2.4,e.d,both?8:5,both?7:1.4))
   }
   if(double===k)m*=2;
   if(w==='flamer'){Guns.ignite(q,w,has('he',2,1)?5:2);if(has('he',2,3))Guns.shove(q,e.d.x*.07,e.d.z*.07)}
   if(k==='sm'&&Skills.change(2)&&mag()[w]<5)Guns.ignite(q,w,has('he',2,1)?5:2)
  }
  e.dmg*=m
 };
 /* Knockdowns wait for the last pellet, or the rest of the shot would miss. */
 let pend=new Map(),hits=new Set();const later=(q,f)=>pend.set(q,f);
 H.after=(w,shot)=>{
  for(const q of shot.hits)hits.add(q);if(both&&!barrel++)return;
  for(const [q,f] of pend)if(q.up)f();pend.clear();
  const k=skill(w),n=hits.size;hits.clear();quick=false;lastShot=t;
  if(k==='ri'&&double==='ri'&&n&&has('ri',3))next='ri';
  double=next;next=null;
  if(k==='sm'){
   if(n){streak++;run+=GUN[w].rate}else{run=0;rush=false}
   if(!rush&&run>=3&&has('sm',3)){rush=true;Snd.play('good')}
   if(rush){mag()[w]=Math.min(GUN[w].mag,mag()[w]+1);UI.weapons()}
  }
  if(k==='sh'&&n>=3&&has('sh',3)){mag()[w]=GUN[w].mag;UI.weapons()}
 };
 H.pierce=w=>skill(w)==='ri'&&has('ri',1,3);
 /* Heads Down: whoever a rifle bullet just missed ducks. */
 H.passed=(w,o,d,far)=>{
  if(skill(w)!=='ri'||!has('ri',2,2))return;
  for(const q of Guns.everyone()){if(!q.up)continue;const x=q.x-o.x,y=q.y+1.3-o.y,z=q.z-o.z,u=x*d.x+y*d.y+z*d.z;if(u<1||u>far+1)continue;if(Math.hypot(x-d.x*u,y-d.y*u,z-d.z*u)<1.3&&q.jolt<.9)q.duck=1.6}
 };
 H.bounce=(w,p)=>{
  if(skill(w)!=='sm'||!has('sm',2,3))return null;let best=null,far=20;
  for(const q of Guns.everyone()){if(!q.up||!q.level)continue;const v=V3(q.x-p.x,q.y+1.2-p.y,q.z-p.z),l=v.length();if(l>=far||l<.3)continue;v.divideScalar(l);if(Guns.wall(p,v,l)<l)continue;best=v;far=l}
  if(!best)return null;best.x+=rnd(-.025,.025);best.y+=rnd(-.025,.025);best.z+=rnd(-.025,.025);return best.normalize()
 };
 /* ---- blasts and fire ---- */
 H.reach=()=>has('he',1,1)?1.25:1;
 H.own=()=>has('he',1,2)?.4:1;
 H.blast=({p,R,dmg,w,child})=>{
  if(w==='flare'&&has('he',2,2))for(const q of Guns.everyone())if(Math.hypot(q.x-p.x,q.z-p.z)<12&&Math.abs(q.y-p.y)<8){q.blind=4;q.seen=10}
  if(child||!has('he',3))return;const a=rnd(0,6.28);
  for(let i=0;i<4;i++){const x=p.x+Math.cos(a+i*1.571)*R*.6,z=p.z+Math.sin(a+i*1.571)*R*.6;Guns.after(.16+i*.09,()=>Guns.blast({p:V3(x,p.y,z),R:R*.45,dmg:dmg*.4,w,child:1}))}
 };
 // It passes on the time it has left, so two people can't keep each other alight.
 H.burning=q=>{if(has('he',2,1))for(const o of Guns.everyone())if(o!==q&&o.up&&!o.burn&&Math.hypot(o.x-q.x,o.z-q.z)<1.4)Guns.ignite(o,q.burn.w,q.burn.t)};
 Hero.on('dash',()=>{
  const w=Guns.gun;if(!w||skill(w)!=='sm'||!has('sm',2,2))return;
  const S=Game.save,n=Math.min(Math.ceil(GUN[w].mag/2),GUN[w].mag-S.mag[w],S.ammo[w]||0);if(n<1)return;S.mag[w]+=n;S.ammo[w]-=n;if(S.mag[w]>=GUN[w].mag)Arms.rl=0;Snd.nz(.05,1600,{v:.25});UI.weapons()
 });
 const noise=Arms.noise;Arms.noise=function(w){if(H.silent(w)){Snd.nz(.07,1100,{v:.09,to:300,type:'lowpass'});return}noise.call(this,w)};
 /* ---- Deep Breath: the frame clock runs slower while it is held ---- */
 addEventListener('keydown',e=>{if(e.code==='ShiftLeft'||e.code==='ShiftRight')shift=true});
 addEventListener('keyup',e=>{if(e.code==='ShiftLeft'||e.code==='ShiftRight')shift=false});addEventListener('blur',()=>{shift=false});
 function clock(ms){
  const dt=real?clamp((ms-real)/1000,0,.05):0;if(!real)virtual=ms;real=ms;
  const w=Guns.gun;holding=shift&&!winded&&!!w&&skill(w)==='ri'&&!!Game.ads&&has('ri',1,1);
  breath=holding?Math.max(0,breath-dt):Math.min(2,breath+dt/3);if(!breath)winded=true;if(breath>=1)winded=false;
  slowed=Math.max(0,slowed-dt);time=damp(time,holding||slowed?.35:1,12,dt);virtual+=dt*1000*time;t+=dt;tick(dt);return virtual
 }
 /* ---- what is going on right now ---- */
 function tick(dt){
  Skills.update();
  if(hard>0&&(hard-=dt)<=0){hard=0;Hero.bonus.hurt=1}
  if(!box)return;const w=Guns.gun,k=w&&skill(w),a=[];
  if(double&&double===k)a.push('Next shot ×2');if(rush)a.push('Free ammo');if(hard)a.push('Hardened');
  if(k==='ri'&&has('ri',2,3)&&still>=2)a.push('Overwatch');if(w==='shotgun'&&has('sh',2,3))a.push(Skills.slug?'Slugs · N':'Buckshot · N');
  if(k==='sm'&&has('sm',1,3)&&streak>2)a.push(`Fire rate +${2*Math.min(20,streak)}%`);
  const s=a.join('|');if(chips.dataset.s!==s){chips.dataset.s=s;chips.replaceChildren(...a.map(v=>{const b=document.createElement('b');b.textContent=v;return b}))}
  const show=k==='ri'&&!!Game.ads&&has('ri',1,1)&&(breath<2||holding);air.style.opacity=show?1:0;if(show){air.firstChild.style.width=breath*50+'%';air.classList.toggle('out',winded)}
 }
 function init(){
  box=document.createElement('div');box.id='perks-now';chips=document.createElement('div');air=document.createElement('div');air.id='breath';air.innerHTML='<i></i>';box.append(chips);$('guns').append(box,air);
  addEventListener('keydown',e=>{
   if(e.code!=='KeyN'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel')||Guns.gun!=='shotgun'||!has('sh',2,3))return;
   Skills.slug=!Skills.slug;Snd.nz(.05,1500,{v:.25});Snd.nz(.05,900,{v:.25,del:.12})
  });
  apply()
 }
 return {init,apply,clock,get state(){return{double,rush,hard,still,streak,run,breath,holding,time,both}},slow(t){slowed=Math.max(slowed,t)}}
})();
