/* hustle.js: the Hustle skill: more cash from everything, shops that know you,
   and pockets that don't belong to you.

   Ride.earn asks earned(), every shop price asks price() and part(), and the
   counter of a shop (store-kinds.js) gets its extra rows from counter().
   Saved with the rest (Ride.FIELDS): shops {name: visits}, blocks {name: [x, z, day
   last paid]}, smooth, the day an officer was last talked round.

   A file with something hidden in the city can have shop owners talk about it:
   Hustle.rumors.push(() => ({n: 'what it is', x, z}) or null when all is found). */
'use strict';
const Hustle=(()=>{
 const P=Game.P,has=(b,n)=>Skills.has('hu',b,n),now=()=>U.time.value,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),DAY=700,S=()=>Game.save,today=()=>Math.floor((S().stats.time||0)/DAY);
 const F=Ride.FIELDS,obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 F.shops=v=>Object.fromEntries(Object.entries(obj(v)).filter(([,n])=>Number.isFinite(n)&&n>0).slice(-400).map(([k,n])=>[k,Math.min(99,Math.round(n))]));
 F.blocks=v=>Object.fromEntries(Object.entries(obj(v)).filter(([,a])=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)));
 F.smooth=v=>Number.isInteger(v)?v:-1;F.told=v=>Number.isInteger(v)?v:-1;
 const REGULAR=3,OFF=.85,PAY=60,tips=[],rumors=[];let was=null,left={},t=0;
 const rate=()=>(1+.003*(Skills.level('hu')-10)+.1*(Skills.perks('hu')[0]||0))*(1+.05*Skills.retired('hu'));
 function earned(n){if(!(n>0))return n;if(n>=3)Skills.gain('hu',Math.min(18,n*.12));return n*rate()}
 const spent=n=>Skills.gain('hu',Math.min(6,n*.05));
 const here=()=>Stores.inside?.name,regular=n=>has(1,1)&&(S().shops?.[n]||0)>=REGULAR;
 /* To the half dollar, like the menus. */
 const price=n=>regular(here())?Math.max(.5,Math.round(n*OFF*2)/2):n;
 const part=n=>price(has(1,2)?Math.round(n/2):n);
 /* Ballpark Vendor: food comes with pretzels that are still hot. */
 const fed=()=>{if(!Skills.change(5))return;Melee.bake(12);if(!fed.said){fed.said=1;UI.toast('And twelve hot pretzels','They hit half again as hard while they’re warm.',3)}};
 /* ---- at the counter ---- */
 const worth=w=>Math.max(5,Math.round(StoreKinds.list(w)*.4));
 const cost=()=>600+400*Object.keys(S().blocks||{}).length;
 function counter(Q,at,deals){
  const pawn=Q.k==='j',name=Q.name;
  const more=()=>{
   const a=[],s=S(),b=s.blocks??={};
   if(has(3)&&Q.k!=='k')a.push({n:b[name]?'Your share of '+name:'Buy into '+name,p:b[name]?0:cost(),t:b[name]?`Pays you about ${$n(PAY)} a day. Nobody on this block calls the police on you.`:`A share of the business: about ${$n(PAY)} every day, and the street looks out for you.`,has:()=>!!b[name],f(){b[name]=[Math.round(P.x),Math.round(P.z),today()];UI.toast('Your name is on the lease',name,3)}});
   if(pawn||has(1,3)){
    for(const w of Arms.mine())if(w!=='pistol')a.push({n:'Sell the '+Loadout.name(w),p:0,go:'Sell · '+$n(worth(w)),t:'Gone from the weapon wheel, with what it had loaded',f:()=>sell(w,worth(w))});
    for(const k in Melee.GOODS)if(s.items[k])a.push({n:'Sell the '+Melee.GOODS[k][0],p:0,go:'Sell · '+$n(worth2(k)),t:'',f:()=>sell(k,worth2(k))})
   }
   return a
  };
  if(more().length||deals.length)Object.defineProperty(at,'deals',{get:()=>[...deals,...more()],enumerable:true});
  if(has(2,1)&&S().told!==today())tell(name)
 }
 const worth2=k=>Math.round(Melee.GOODS[k][1]*.4);
 function sell(k,n){const w=Game.arms()[Game.wpn];delete S().items[k];if(w===k)Guns.equip('hands');else Game.wpn=Math.max(0,Game.arms().indexOf(w));Ride.earn(n,'Sold',false,1);UI.weapons()}
 /* Corner Rumors, one a day. */
 function tell(name){
  S().told=today();const L=rumors.map(f=>f()).filter(Boolean);
  if(L.length&&Math.random()<.6){const r=pick(L);tips.push({name:r.n,lines:['Heard at '+name],x:r.x,z:r.z});UI.toast('“You didn’t hear it from me…”',r.n+' is on your map.',4);return}
  Goons.Crews.spawn({known:1,then(c){UI.toast('“You didn’t hear it from me…”','A crew on '+c.st+' sits on a full lockbox. It’s on your map.',4.5)}})
 }
 /* ---- in the street ---- */
 const back=p=>{const d=dist(p,P);return d<1.5&&Math.abs(p.y-P.y)<1.2&&Math.cos(Math.atan2(P.x-p.x,P.z-p.z)-p.a)<-.15};
 function lift(p){
  p.picked=1;Me.atk=.5;const miss=(Moves.crouched?.12:.26)*(1-.005*(Skills.level('sn')-10));
  if(Math.random()<miss){Crowd.talk(p,pick(['Yo! Get your hand outta there!','Thief! THIEF!','You serious right now?']),'#ff9a8a');Crowd.alarm(p.x,p.z,14,1);Police.crime(1,'Pickpocket',p);Snd.play('bad');return}
  const n=Math.round((rnd(3,16)+Skills.level('hu')*.1)*(typeof TopHat!=='undefined'&&TopHat.has(p)?TopHat.TIMES:1));Ride.earn(n,'Light fingers');Skills.gain('hu',6);Skills.gain('sn',3)
 }
 function smooth(){S().smooth=today();Skills.gain('hu',20);Police.ease('“…Alright. Get outta here.”','One star less. That works once a day.');Ride.store()}
 const own=()=>Object.values(S().blocks||{}).some(([x,z])=>Math.hypot(P.x-x,P.z-z)<120);
 function init(){
  rumors.push(()=>Finds.rumor());
  Police.hook.quiet=()=>has(3)&&own();
  FriendKit.uses.push(add=>{
   if(has(2,2)&&!Police.n&&!FriendKit.combat())for(const p of Crowd.a)if(p.up&&p.civ&&!p.cop&&!p.own&&!p.pal&&!p.picked&&!p.flat&&back(p)){add(p.x,p.y,p.z,1.6,'Pick their pocket',()=>lift(p));break}
   if(has(2,3)&&Police.n&&S().smooth!==today()&&!Guns.gun){const o=Police.men.find(o=>o.up&&!o.bye&&dist(o,P)<5);if(o)add(o.x,o.y,o.z,5,'Talk your way out of it',smooth)}
  });
  Events.parts.push({k:'rumors',update(){},hand:()=>null,pins:()=>tips.map(q=>({...q})),clear(){tips.length=0}})
 }
 function update(dt){
  for(let i=tips.length;i--;)if(dist(tips[i],P)<12)tips.splice(i,1);
  const u=Stores.inside;if(u!==was){was=u;const n=u?.name;if(n&&!(left[n]>now())){const s=S().shops??={};left[n]=now()+90;s[n]=(s[n]||0)+1;if(s[n]===1)Skills.gain('hu',8);else if(s[n]===REGULAR&&has(1,1))UI.toast('The usual?','You’re a regular at '+n+': 15% off.',3)}}
  if((t-=dt)>0)return;t=5;let sum=0,d=today();for(const [n,b] of Object.entries(S().blocks||{}))if(b[2]<d){sum+=PAY*Math.min(3,d-b[2]);b[2]=d}
  if(sum)Ride.earn(sum,'Your shops paid out')
 }
 return {init,update,earned,spent,price,part,fed,counter,regular,rate,rumors,tips}
})();
