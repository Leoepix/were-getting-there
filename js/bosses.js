/* bosses.js: the first game's eleven key holders on the 1:1 map. How they look,
   move and hit is still combat.js (the five of the lines) and bosses8.js (the
   six of the street); the words are story8.js. This file says when each one
   opens, where they wait and what beating them brings. See docs/bosses.md.

   LEVEL   the XP level that opens each boss. The only place that says so
   HP      how much each can take
   grid    Gridlock himself, on the elevated ends of the El, once Depths.ready()
   A line's boss turns up on any train of that line once the doors have closed.
   The boss keeps the train running past its stops until one of you is down.
   A street boss stands under a beam: walk in and press E.
   Keys: Game.save.bosses (L B G P M) and Game.save.s8.lt, as in the first game. */
'use strict';
const Bosses=(()=>{
 const LEVEL={L:3,B:5,expired:6,G:8,pete:9,P:11,rotary:12,M:14,detour:15,toll:17,rush:20};
 const HP={L:2400,B:2900,expired:3300,G:3700,pete:4100,P:4500,rotary:4700,M:5200,detour:5200,toll:5400,rush:7000};
 const LINES={L:'the Market-Frankford Line',B:'the Broad Street Line',G:'the Girard Avenue trolley',P:'PATCO',M:'the Norristown High Speed Line'};
 // Where the six wait: middle and direction of the fight on the 1:1 map, and half the street's width.
 const AT={expired:[-704.7,244.2,1.402,5],pete:[1621.4,-9618.9,-.18,9],rotary:[-631.5,-644.8,0,6],detour:[-5190.5,-8181.1,-.5,5],toll:[1303.3,-160.4,-.16,7],rush:[-870.4,5211.5,3.05,9]};
 const P=Game.P,K=FriendKit,S=()=>Game.save,street=id=>id!=='grid'&&!LINES[id],xp=id=>300+LEVEL[id]*20;
 const beaten=id=>street(id)?s8().lt.includes(id):S().bosses.includes(id),met=id=>beaten(id)||s8().met.includes(id);
 const def=id=>id==='grid'?{name:'Gridlock'}:EN[BOSSKEY[LBOSS[id]||id]],keys=()=>S().bosses.length+s8().lt.length;
 let on=null,level=0,music=0,again=false,pause=0;const lost={},lairs={};
 const open=id=>again===id||Skills.me()>=LEVEL[id]&&!beaten(id);
 /* ---- saved ---- */
 const some=(v,ok)=>Array.isArray(v)?[...new Set(v)].filter(k=>ok.includes(k)):[];
 const whole=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
 Ride.FIELDS.bosses=v=>some(v,Object.keys(LINES));
 Ride.FIELDS.s8=v=>({...JSON.parse(JSON.stringify(SAVE0_EXTRA.s8)),lt:some(v?.lt,Object.keys(LTS)),met:some(v?.met,Object.keys(LEVEL)),
  act:whole(v?.act,1,4,1),heard:some(v?.heard,Story.BEATS.map(b=>b.id)),shell:v?.shell?1:0,lv:whole(v?.lv,0,6,0),top:whole(v?.top,0,6,0),tapes:some(v?.tapes,[0,1,2,3,4,5,6]),freed:v?.freed?1:0,end:whole(v?.end,0,2,0),
  ...HeistCity.check(v)});
 /* ---- both kinds of fight ---- */
 function tune(v){
  clearInterval(music);music=0;if(!Snd.ctx)return;if(!v){Snd.combat=false;return}
  Snd.next=Snd.ctx.currentTime+.1;music=setInterval(()=>{if(!document.hidden&&!Hud.paused)Snd.seq()},40)
 }
 function ready(id){
  document.body.classList.add('bossfight');
  const b=Combat.boss,n=Math.min(4,lost[id]||0);b.max=HP[id];b.hp=HP[id]*(1-.1*n);
  if(n)Game.pop(b.m,3.4,'STILL CRACKED','#ffd23f');tune(1)
 }
 /* What a win or a loss ends in both cases. */
 function over(id,won){
  const f=on;on=null;tune(0);document.body.classList.remove('bossfight');Game.inv=0;Game.slow=0;Hero.bonus.hop=1;UI.say();Haz.clear();if(f.shut){const i=Traffic.shut.indexOf(f.shut);if(i>=0)Traffic.shut.splice(i,1)}
  if(f.wheel?.valid)f.wheel.release();if(f.G)f.G.removeFromParent();pause=20;
  if(!won){lost[id]=(lost[id]||0)+1;UI.toast(def(id).name+' is still there','What you broke stays broken. Eat something and go again.',5);return}
  if(again===id)again=false;delete lost[id];
 }
 const count=n=>`${n} of 11 keys.`;
 function wonLine(id){
  over(id,true);const first=!beaten(id);if(first)S().bosses.push(id);prize(id,first,100);const n=S().bosses.length;
  K.card(`<h2>${esc(def(id).name)} is off the rails</h2><p>${LINES[id].replace(/^t/,'T')} runs clear.</p><p class="perk">You pick up a key.</p><p class="dim">${n} of 5 line bosses beaten. ${count(keys())}${first?` +${xp(id)} XP.`:''}</p>`,[['Ride on']])
 }
 function wonStreet(id){
  over(id,true);const first=!beaten(id),q=LTWIN[id];if(first)s8().lt.push(id);prize(id,first,180+s8().lt.length*60);drop(id);FX8.boom(V3(P.x,P.y+1.5,P.z),2);
  K.card(`<h2>${esc(def(id).name)} is finished</h2><p>You pick up ${q.key}.</p><p class="perk"><b>${esc(q.perk)}</b><br>${esc(TXT[id]||q.txt)}</p><p class="dim">${count(keys())}${first?` +${xp(id)} XP.`:''}</p>`,[['Take it',()=>Radio.play(q.r)]])
 }
 function prize(id,first,cash){Game.heal(200,true);Snd.play('win');if(first){Ride.earn(cash,'',true);Skills.award(xp(id));GunPerks.apply()}Ride.store()}
 // Two of the perks work a little differently here.
 const TXT={detour:'Your map says what is going on around you before you get there.',expired:'Nobody can ticket you again. Paper attacks take no cash.'};
 /* ---- the five, on their trains ---- */
 /* Gridlock needs the open sky, so his fight stays on one of the elevated ends of the El: metres left before the tunnel. */
 const stop_=n=>Metro.stations.find(s=>s.name.startsWith(n)).s;
 function sky(o){
  const a=stop_('46th'),b=stop_('Spring Garden'),up=Math.sign(b-a),s=o.s;
  if((s-a)*up>40&&(b-s)*up>40)return 0; // under Market Street
  return (s-a)*up<=40?o.dir===up?Math.max(0,(a-s)*up):Infinity:o.dir===-up?Math.max(0,(s-b)*up):Infinity
 }
 const room=(id,w)=>id==='grid'?Math.min(left(w),sky(w.o)):left(w);
 const car=()=>Trains.ride||Metro.ride,vehicle=()=>Trains.ride?Trains:Metro;
 const lineOf=r=>r===Metro.ride?'L':r.q.id==='PATCO'?'P':{B:'B',G:'G',N:'M'}[r.q.art];
 const motion=r=>r===Metro.ride?Metro.states().find(q=>q.k===r.k):r.o;
 /* Metres to the end of the line, Infinity on a loop. */
 function left(w){
  let q=w.first(),d=-1;if(!q)return 0;
  for(let i=0;i<200;i++){const m=w.away(q);if(m<d)return Infinity;d=m;const n=w.after(q);if(!n)return d;q=n}
  return Infinity
 }
 function boards(id,r){
  if(Operator.on)Operator.leave();if(Operator.speed>1){Operator.press();Operator.lift()}
  const w=vehicle().wheel(true);if(!w)return;
  if(room(id,w)<450){w.release();pause=25;return} // not enough track left for a fight
  const L=r===Metro.ride?7.9:r.q.spec.L/2,W=r===Metro.ride?1.12:r.q.spec.W/2-.36;w.halt(null);w.o.open=0;
  on={id,wheel:w,t:1.6,r,i:r.i,L,W};if(id!=='grid'&&!s8().met.includes(id))s8().met.push(id);
  Snd.play('alarm');Snd.say('Attention passengers. There is a problem.',{pitch:.6,rate:.85});UI.toast('Attention passengers','There is a problem.',2.4)
 }
 /* The boss's hand on the throttle: past every stop, slow, and never quite to the last one. */
 function drive(dt){
  const w=on.wheel,o=w.o,n=Math.ceil(dt/.05);o.open=0;w.halt(null);
  for(let i=0;i<n;i++){
   const h=dt/n,b=w.brk,far=o.v*o.v/(2*b)+40;let v=Math.min(15,Math.sqrt(2*b*Math.max(0,room(on.id,w)-42)),Math.sqrt(2*b*Math.max(0,w.ahead(far+40))));
   for(let m=0;m<far;m+=8)v=Math.min(v,Math.sqrt(w.limit(m)**2+2*b*m));
   o.v=o.v>v?Math.max(v,o.v-3*h):Math.min(v,o.v+w.acc*h*.7);w.move(o.v*h)
  }
 }
 const same=()=>{const r=car();return r&&on.wheel.valid&&r.i===on.i&&!Hero.down&&!Rebuild.flight?r:null};
 function follow(r){const o=r.pose;on.G.position.set(o.x,o.y,o.z);on.G.rotation.set(o.pitch||0,o.yaw,0,'YXZ');on.G.updateMatrixWorld(true)}
 function fightCar(){
  const {id,L,W}=on,r=car();on.G=new T3.Group();on.G.name='Boss car';W_().add(on.G);follow(r);
  if(id==='grid'){document.body.classList.add('bossfight');Hero.bonus.hop=1.95;tune(1);Depths.king(on.G,()=>{const r=same();return r&&{x:r.w,y:Hero.lift*2.3,z:r.u}});return}
  // In a car the ceiling is low: a jump counts for more than it looks, or nobody could clear a charge.
  const me=()=>{const r=same();return r&&{x:r.w,y:Hero.lift*2.3,z:r.u}};Hero.bonus.hop=1.95;
  const cab=r.i===0?2.1:.6,z0=-L+cab,z1=L-.7,side=r.u>(z0+z1)/2?z0:z1;
  K.carFight(on.G,{x0:-W+.25,x1:W-.25,z0,z1,spawn:()=>V3(0,0,side)},{boss:LBOSS[id],max:3,onWin:()=>wonLine(id),onLose:()=>over(id,false)},me);
  ready(id);P.yaw=r.pose.yaw+(side===z0?0:Math.PI);UI.toast('Jump over the charge','Space, just before it reaches you. There is no way around in here.',5)
 }
 const W_=()=>W.scene;
 /* ---- the six, on their corners ---- */
 function dress(id){
  const [x,z,a,w]=AT[id],y=K.ground(x,z);if(y===null)return;const L=Object.assign(LTS[id],{x,z,a,r:{w}});
  K.world(()=>{const o=groundY;groundY=(x,z,c)=>K.ground(x,z,y)??y;try{const G=Lair.dress(id,L);G.name='Lair';G.userData.y=y;W.scene.add(G);lairs[id]=G}finally{groundY=o}})
 }
 function drop(id){if(lairs[id]){disposeTree(lairs[id]);delete lairs[id]}}
 function corner(dt){
  for(const id in AT){
   const [x,z]=AT[id],d=Math.hypot(x-P.x,z-P.z),show=open(id)&&d<420&&on?.id!==id,G=lairs[id],L=LTS[id];
   if(show&&!G){if(K.loaded(x,z))dress(id);continue}if(!show||!K.loaded(x,z)){if(G&&(!show||d>420))drop(id);continue}
   G.userData.tick(dt);if(d<60&&!L.told&&!on){L.told=1;UI.toast('Something’s here',L.tease,4);Snd.play('alarm')}
   if(d<70&&Math.random()<dt*7)FX8.emit(1,V3(x+rnd(-6,6),G.userData.y+rnd(.2,2),z+rnd(-6,6)),{c:L.col,sp:.5,life:1.6,s:.06,up:1.2,k:3})
  }
 }
 function step(id){
  if(on||K.fight||Miss.busy()||Events.fight)return;const D=def(id),[x,z]=AT[id],y=K.ground(x,z);if(!s8().met.includes(id))s8().met.push(id);drop(id);
  on={id,t:1.7,x,z,y,shut:{x,y,z,r:21}};Traffic.shut.push(on.shut);Game.shake(.7);Snd.play('roar');Story.title('',D.name,D.sub)
 }
 function fightStreet(){
  const {id,x,z,y}=on;
  const at=()=>{for(let k=0;k<30;k++){const a=Math.random()*TAU,d=rnd(6,10),u=x+Math.cos(a)*d,v=z+Math.sin(a)*d,h=K.ground(u,v,y);if(h===null||Math.abs(h-y)>1.5||Math.hypot(u-P.x,v-P.z)<4||collide({x:u,y:h+.6,z:v},1.1)||Rebuild.indoors(u,v,h))continue;return V3(u,h,v)}return V3(x,y,z)};
  Game.streetFight([],{boss:id,x,z,R:17,at,max:3,fix:1,onWin:()=>wonStreet(id),onLose:()=>over(id,false)});ready(id)
 }
 /* ---- E ---- */
 function prompts(add){
  if(!on){if(K.onStreet())for(const id in lairs)add(AT[id][0],lairs[id].userData.y,AT[id][1],5,'Step into it',()=>step(id));return}
  const e=Combat.boss;if(!Combat.on||!e||e.k!=='toll'||e.dead||e.paid>0)return;const p=e.m.position,c=20+(e.payN||0)*15;
  add(p.x,p.y,p.z,4.2,`Pay the toll ($${c})`,()=>{if(!Ride.pay(c))return;e.payN=(e.payN||0)+1;e.paid=6;e.stun=1.2;UI.toast('THANK YOU. DRIVE SAFELY.','The gate goes up for six seconds. Hit him with everything.',2.6)})
 }
 /* ---- the list behind B and both maps ---- */
 let stops=null,when=0;const nearest={};
 function stations(id){
  stops??={};if(stops[id])return stops[id];let l;
  if(id==='L')l=Metro.stations.map(s=>{const a=Metro.at(s.s,0);return{n:s.name,x:a[0],y:a[1],z:a[2]}});
  else l=Trains.plans.filter(q=>lineOf({q})===id).flatMap(q=>q.stops.map(s=>{const a=RailPlan.at(q.runs[s.run],s.s);return{n:Trains.name(s),x:a[0],y:a[1],z:a[2]}}));
  if(l.length)stops[id]=l;return l
 }
 function stop(id){
  if(performance.now()-when>1000){for(const k in nearest)delete nearest[k];when=performance.now()}
  return nearest[id]??=stations(id).reduce((a,b)=>!a||Math.hypot(b.x-P.x,b.z-P.z)<Math.hypot(a.x-P.x,a.z-P.z)?b:a,null)||{n:'',x:0,z:0}
 }
 const hint=id=>beaten(id)?'Beaten. You have the key.':!open(id)?`Opens at level ${LEVEL[id]}`:street(id)?'Step into the light':'Ride the line and wait';
 function places(){
  for(const id in LEVEL){
   const [x,z]=AT[id]||[0,0],q=Quests.add({id:'boss-'+id,kind:'boss',area:street(id)?'Street':LINES[id].replace(/^the /,''),x,z,say:'',away:()=>true,over:()=>beaten(id),hint:()=>hint(id),ok:true});
   Object.defineProperty(q,'n',{get:()=>met(id)?def(id).name:street(id)?LTS[id].hint:'Trouble on '+LINES[id]});
   if(!street(id)){q.goal=()=>stop(id);Object.defineProperties(q,{x:{get:()=>stop(id).x},z:{get:()=>stop(id).z}})}
  }
 }
 /* ---- wiring ---- */
 function init(){
  if(typeof Quests==='undefined')return;places();K.uses.push(prompts);
  // #hud is the first game's and stays hidden here.
  document.body.append($('boss'));
  // For half a second after a blow, and while dodging, nothing else lands: some of them touch you every frame.
  const hurt=Game.hurt;Game.hurt=function(d,env){if(on){if(Game.inv>0)return;Game.inv=.55;Game.shake(.25);d*=(1+.02*((LEVEL[on.id]||20)-1))*(on.wheel?.7:1)}hurt.call(this,d,env)};
  Hero.on('dash',()=>{if(on)Game.inv=Math.max(Game.inv||0,.36)});
  // Slowed by an attack, and the round key's quicker dodge.
  Quests.WEAR.boss=()=>{const s=Game.slow>0?.5:1;Hero.bonus.car=s;if(s<1){Hero.bonus.walk*=s;Hero.bonus.platform*=s}Hero.bonus.dashEvery=s8().lt.includes('rotary')?.56:1};
  level=Skills.me();GunPerks.apply();
  DevUI.add('you',function(){
   const go=id=>{this.close();again=id;street(id)?Rebuild.go({n:LTS[id].hint,x:AT[id][0]+Math.sin(AT[id][2])*12,z:AT[id][1]+Math.cos(AT[id][2])*12,a:AT[id][2]}):ride(id)};
   return this.h('Bosses',keys()+' of 11 keys. A button takes you there, at any level')+this.seg(Object.keys(LEVEL).map(id=>this.b(esc(def(id).name),()=>go(id),beaten(id))))+this.seg([this.b('Win this fight',()=>{if(Combat.boss&&!Combat.boss.dead)K.world(()=>Combat.kill(Combat.boss))}),this.b('Forget the keys',()=>{S().bosses=[];s8().lt=[];s8().met=[];again=false;GunPerks.apply()})])
  })
 }
 /* Straight onto a train of that line. */
 function ride(id){
  if(Driver.on)Driver.leave();pause=0;if(id==='L'){const p=Metro.states().find(p=>p.stop===undefined&&p.v>5);return!!p&&Metro.aboard(p.k)}
  for(const q of Trains.plans.filter(q=>lineOf({q})===id)){const k=Trains.pick(q.id);if(k!==undefined&&k!==null&&Trains.aboard(q.id,typeof k==='object'?k.k:k))return true}return false
 }
 let since=0;
 function update(dt){
  if(!(dt>0))return;const talk=K.open();
  if(!talk){Game.inv=Math.max(0,(Game.inv||0)-dt);Game.slow=Math.max(0,(Game.slow||0)-dt);K.world(()=>Bits.update(dt))}
  Radio.update(dt);corner(dt);if(pause>0)pause-=dt;
  const n=Skills.me(),below=typeof Depths!=='undefined'&&Depths.on;if(n>level&&!below){for(const id in LEVEL)if(LEVEL[id]>level&&LEVEL[id]<=n&&!beaten(id))UI.toast(street(id)?LTS[id].hint:'Trouble on '+LINES[id],street(id)?'There is a new mark on your map.':'Somebody is waiting on those trains.',6)}if(!below)level=n;
  if(!on){
   const r=car(),id=r&&(r===Metro.ride&&Depths.ready()?'grid':lineOf(r));if(!r||Rebuild.flight||pause>0||!id||id!=='grid'&&!open(id)||K.fight||Miss.busy()||talk||Events.fight||Hero.down){since=0;return}
   const m=motion(r);since=m&&!(m.open>.02)&&m.v>3?since+dt:0;if(since>1.6){since=0;boards(id,r)}return
  }
  if(on.wheel){
   if(!same()){if(on.id==='grid'){Depths.gone();if(K.fight)K.lose();over('grid',false)}else if(K.fight)K.lose();else over(on.id,false);return}
   if(!talk)drive(dt);if(on.G)follow(car())
  }else if(on.t>0&&(Hero.down||Hero.inside()||Math.hypot(on.x-P.x,on.z-P.z)>40)){over(on.id,false);return}
  if(on.t>0&&!talk&&(on.t-=dt)<=0)on.wheel?fightCar():fightStreet()
 }
 return {LEVEL,HP,AT,over,init,update,open,beaten,met,step,ride,keys,stop,get on(){return on},set again(v){again=v}}
})();
