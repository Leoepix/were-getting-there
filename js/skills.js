/* skills.js: XP, levels and perk points, from the approved skill tree design.
   Skills rise by use from 10 to 100, each skill level feeds the character level
   (js/levels.js, the same curve as the first game), and every character level
   gives one perk point and one pick. What the perks do is gun-perks.js, the
   screen is skill-map.js.

   Only the five gun skills are open. To open another: give it `on`, call
   Skills.gain(id, xp) where it is practised and read its perks with Skills.has. */
'use strict';
const Skills=(()=>{
 const LIVE=Live.want,KEEP=CityScale.save+'-skills',KEY=LIVE?'I':'K',SLUG=LIVE?'U':'N',LOW=10,TOP=100,SAVE='skills';
 /* id, name, colour, text on it, what raises it, what it does by itself, first perk, two directions, the end of the line */
 const S=[
 ['hg','Handguns','#0a7fc2','#fff','Hits and kills with the Broad Street 9, Revolver and Eoka','+0.5% handgun damage per level',['Steady Hands','+15% handgun damage per rank.'],
  ['Aim',['Dead Eye','Aim 30% faster. Headshots do 25% more.'],['Called Shot','A leg shot drops a runner. An arm shot knocks the weapon loose.'],['Last Round','The last bullet in the magazine does triple damage.']],
  ['Speed',['Quick Draw','Swap to a handgun instantly. The first shot goes exactly where you point.'],['Speedloader','Reload 35% faster, also while sprinting.'],['Fan the Hammer','Hold fire with the Revolver to empty it in under a second.']],
  ['Broad Street Bully','A headshot kill refills the magazine and the next shot does double. Keep the chain going and it never runs dry.']],
 ['kn','Knives','#d0183a','#fff','Cuts and kills with the Karambit and Butterfly knife','+0.5% knife damage per level',['Sharp Edge','+15% knife damage per rank.'],
  ['Bleed',['Bleeder','Every cut bleeds for 3 seconds.'],['Deep Cut','The third hit in a combo does double to anyone bleeding.'],['Pick-Me-Up','Killing a bleeding enemy gives back 10 health.']],
  ['Flow',['Quick Hands','Swing and draw 20% faster.'],['Sidewalk Toss','Throw the knife, then walk over it to get it back.'],['Deflect','Block at the right moment to send a bullet back.']],
  ['Last Stop','Enemies under a quarter health can be finished in one move. It refills stamina and carries you to the next one.']],
 ['sn','Sneak','#5a4fa3','#fff','Passing enemies unseen, attacks they never saw coming, losing the police','0.4% harder to notice per level',['Soft Shoes','20%, 30%, then 40% harder to hear.'],
  ['Strike',['Blindside','Unseen attacks do double with guns and four times with knives.'],['Lights Out','Silent takedown from behind.'],['Vanish','Two seconds out of sight and enemies forget you. Police heat drops one star.']],
  ['Hide',['Part of the Crowd','Stand in a crowd or sit at a bus stop and nobody picks you out.'],['Tiptoe Sprint','Sprinting makes no more noise than walking.'],['Muffler','Handguns and SMGs can take a suppressor.']],
  ['Ghost Train','An unseen kill makes you invisible for 4 seconds. Another kill in that time starts it again.']],
 ['ri','Rifles','#17784d','#fff','Hits and kills with the Carbine, AK, M4A4, SAR, LR-300 and Barrett','+0.5% rifle damage per level',['Sight Picture','+15% rifle damage per rank.'],
  ['Distance',['Deep Breath','Hold Shift while aiming a rifle: time slows for up to 2 seconds, then you need to catch your breath.'],['Long Block','Beyond 20 meters, damage climbs with distance, up to +40%.'],['Through and Through','Bullets go through one enemy into the next.']],
  ['Assault',['Tame the Kick','35% less recoil on full auto.'],['Heads Down','Near misses make enemies duck and aim worse.'],['Overwatch','Stand still for 2 seconds for +25% damage until you move.']],
  ['One-Seat Ride','A kill beyond 40 meters makes the next shot silent and twice as strong. Chains as long as you keep hitting.']],
 ['sm','SMGs','#e2570a','#fff','Hits and kills with the Buzzer, MP5, Custom SMG, Thompson and Nailgun','+0.5% SMG damage per level',['Loose Trigger','+15% SMG damage per rank.'],
  ['Hold it down',['Warm Up','The longer you hold the trigger, the tighter it shoots.'],['Extra Pockets','Magazines hold 40% more.'],['Express Service','Each hit adds 2% fire rate, up to 40%, until you stop.']],
  ['Keep moving',['Run and Gun','Shoot while sprinting.'],['Reload Roll','Dashing reloads half the magazine.'],['Off the Wall','Bullets bounce once toward the nearest enemy.']],
  ['Boulevard Rush','Hit for 3 seconds without a miss and ammo stops counting down until you miss.']],
 ['he','Heavy','#9c2f1c','#fff','Hits and kills with the Rocket Launcher, Flare Gun and Flamethrower','+0.5% blast and fire damage per level',['Big Boom','+15% blast and fire damage per rank.'],
  ['Blast',['Wide Load','Explosions reach 25% further.'],['Blast Shield','Your own blasts and fire hurt you 60% less.'],['Double Header','The Rocket Launcher holds two.']],
  ['Fire',['Slow Burn','Fires last 3 seconds longer and spread to anyone touching.'],['Smoke Signal','Flares blind everyone nearby for 4 seconds and mark them through walls.'],['Full Pressure','Flames reach half again as far and push enemies back.']],
  ['Fourth of July','Every explosion throws off four smaller ones.']],
 ['sh','Shotguns','#76502d','#fff','Hits and kills with the Kensington Pump and Double Barrel','+0.5% shotgun damage per level',['Heavy Load','+15% shotgun damage per rank.'],
  ['Up close',['Point Blank','+40% damage within 4 meters.'],['Off the Stoop','A hit within 5 meters knocks them flat.'],['Both Barrels','Fire the Double Barrel all at once. They leave the ground. Aim first to fire one barrel at a time.']],
  ['Control',['Shell Game','Load while sprinting, and fire at any point during a reload.'],['Tight Choke','30% tighter spread and 30% more range.'],['Slugs','Press '+SLUG+' to switch the Pump to one heavy bullet.']],
  ['Block Party','A kill within 5 meters puts two shells back and hardens you for 4 seconds. Hit three at once and the gun is full.']],
 ['mo','Movement','#007f86','#fff','Sprinting, jumping and climbing over new ground, dodging attacks','+0.1% speed and +0.5 stamina per level',['Fresh Legs','+5% speed per rank. The old Zep perk, spread out.'],
  ['Dodge',['Stutter Step','Dash twice before it needs to recharge.'],['Slide','Crouch while sprinting to slide under fire. You can shoot.'],['Air Dash','Dash in midair.']],
  ['Climb',['Stair Runner','Stairs and hills cost no stamina.'],['Tuck and Roll','Falls hurt half as much and you keep your speed.'],['Fire Escape','Pull yourself up onto anything 2.5 meters high.']],
  ['Top of the Steps','With full stamina, sprint 40% faster and shoulder people out of the way.']],
 ['to','Toughness','#365683','#fff','Taking hits and living, blocking, parrying','+0.3% less damage taken per level',['Thick Skin','6% less damage taken per rank.'],
  ['Refuse to fall',['Walk It Off','Health slowly comes back after 6 seconds without a hit.'],['Second Wind','Under a quarter health, get a quarter back. Once a fight.'],['Too Stubborn','A killing blow leaves you at 1 health instead. Once every 4 minutes.']],
  ['Eat and block',['Comfort Food','Food heals 30% more and its effects last twice as long.'],['Get That Outta Here','Twice as long to time a parry.'],['Brain Freeze','Eating water ice slows everyone near you for 3 seconds.']],
  ['No One Likes Us','With three or more enemies on you: 40% less damage taken, 40% more given.']],
 ['bl','Blunt','#f0c000','#15171c','Hits and kills with the Slugger, the Hoagie and whatever else is heavy','+0.5% blunt damage per level',['Swing Through','+15% blunt damage per rank.'],
  ['Hit harder',['Home Run','Hold the third swing to send them flying.'],['Bell Ringer','Head hits stun for 1.5 seconds.'],['Cracked Bell','Break armor. Everyone does 30% more to that enemy.']],
  ['Hit back',['Line Drive','Things you bat back at enemies do double damage.'],['Good Wood','Blocking stops 95% and costs half the stamina.'],['Counter Swing','After a parry, the next swing is instant and full power.']],
  ['Grand Slam','Hit four enemies in one combo and the last swing knocks everyone nearby down.']],
 ['th','Throwing','#c9417f','#fff','Hits with pretzels, lawn chairs, Whiz, the Cannon, Crossbow and Hunting Bow','+0.5% thrown and bow damage per level',['Extra Salt','+15% damage per rank, and 5% chance per rank to hit twice.'],
  ['Food fight',['Extra Mustard','Pretzels splash everyone close by.'],['Twist Faster','Throw 25% faster.'],['Whiz Freeze','Enough Whiz sets hard and holds them in place.']],
  ['Good arm',['Read the Arc','See where a throw or arrow will land.'],['Quiet Arrow','Bows make no noise and half the arrows can be picked up.'],['Folding Chair','Lawn chairs bounce to a second enemy and come back twice as fast.']],
  ['Snowballs at Santa','Every fifth throw does triple, stuns the whole crowd and fills the boo meter.']],
 ['hu','Hustle','#84368f','#fff','Jobs, deals, finding new shops, talking your way through','+0.3% cash from everything per level',['Know a Guy','+10% cash from jobs and prizes per rank.'],
  ['Business',['The Regular','15% off in any shop you have visited three times.'],['By the Case','Ammo costs half.'],['Side Door','Sell what you find to any shop, not only dealers.']],
  ['Street smarts',['Corner Rumors','Shop owners mark hidden quests and places on your map.'],['Light Fingers','Pick pockets from behind.'],['Smooth Talker','Talk one heat star away, once a day.']],
  ['Own the Block','Buy into shops. They pay you every day and their street looks out for you.']]
 ].map(([id,name,color,ink,learn,auto,base,a,b,end])=>({id,name,color,ink,learn,auto,base,a,b,end,on:false,later:({kn:'enemies',bl:'enemies',th:'enemies',to:'enemies',mo:'the stamina bar',sn:'crouching and enemy sight',hu:'shops and quests'})[id]}));
 const by=Object.fromEntries(S.map(s=>[s.id,s]));for(const id of['hg','ri','sm','he','sh'])by[id].on=true;
 /* Transfers join two neighbours on the map: the two skills, a name and what it does. */
 const T=[['hg','kn','Close Quarters','Keep a handgun in one hand and a knife in the other. Shooting doesn’t break a knife combo.'],['sn','ri','Rooftop Pigeon','The first rifle shot on somebody who hasn’t seen you does triple.'],['sm','he','Fireworks Stand','The last five bullets in every SMG magazine set things on fire.'],['sh','mo','Slide and Pump','Shotgun shots during a slide or dash always knock down.'],['to','bl','Fourth and Long','Taking a hit charges your next swing. The harder the hit, the harder the swing.'],['th','hu','Ballpark Vendor','Any food you buy comes with free pretzels to throw.']];
 /* How slow it goes: PACE stretches every skill level. Practice targets pay a quarter, and only up to DRILL. */
 const PACE=2,DRILL=20,PRACTICE=.25;
 const RANK=[10,30,60],STOP=[20,40,70],PICKS={health:'+5 health',stamina:'+5 stamina',pockets:'Bigger pockets'};
 const fresh=()=>({lv:{},x:{},r:{},p:{},t:[],picks:{health:0,stamina:0,pockets:0},gift:0,slug:0});
 SAVE0_EXTRA[SAVE]=fresh();Game.save[SAVE]=fresh();
 let seen=null,late=0,owed=false,hurtAt=-1e9,calls={};const bored={};
 // In the full game (js/live.js) health is the game's own, and so is the save.
 const top=()=>LIVE?Game.maxHp():Hero.stat('health');
 const now=()=>performance.now()/1000,tell=(k,v)=>{for(const f of calls[k]||[])f(v)};
 const s=()=>Game.save[SAVE],level=k=>s().lv[k]||LOW,perks=k=>s().p[k]||(s().p[k]=[0,0,0,0]);
 const whole=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
 /* A save from anywhere: keep what makes sense, drop the rest. */
 function clean(o){
  const q=fresh();if(!o||typeof o!=='object')return q;
  for(const {id} of S){
   q.lv[id]=whole(o.lv?.[id],LOW,TOP,LOW);const x=o.x?.[id];q.x[id]=q.lv[id]<TOP&&x>=0&&x<cost(q.lv[id])?x:0;q.r[id]=whole(o.r?.[id],0,999,0);
   const p=o.p?.[id];q.p[id]=Array.isArray(p)?[0,1,2,3].map(i=>whole(p[i],0,i===3?1:3,0)):[0,0,0,0]
  }
  for(const k in PICKS)q.picks[k]=whole(o.picks?.[k],0,999,0);
  q.t=Array.isArray(o.t)?[...new Set(o.t)].filter(i=>T[i]):[];q.gift=whole(o.gift,0,999,0);q.slug=o.slug?1:0;return q
 }
 /* ---- numbers ---- */
 const cost=n=>PACE*(8+1.1*n+.03*n*n);
 const me=()=>Levels.progress().level;
 const spent=()=>S.reduce((n,{id})=>n+perks(id).reduce((a,b)=>a+b,0),0)+s().t.length;
 const points=()=>me()-1+s().gift-spent();
 const picks=()=>me()-1-Object.values(s().picks).reduce((a,b)=>a+b,0);
 /* branch 0 the ranks, 1 and 2 the directions, 3 the end of the line */
 const has=(k,b,n=1)=>(s().p[k]?.[b]||0)>=n;
 const change=t=>s().t.includes(t);
 const power=k=>(1+.005*(level(k)-LOW))*(1+.15*(s().p[k]?.[0]||0))*(1+.05*(s().r[k]||0));
 const foe=l=>({hp:1+.05*(l-1),damage:1+.03*(l-1)});
 /* Why a perk can't be bought yet, or '' if it can. */
 function lock(k,b,n){
  if(k==='t'){
   const [a,c]=T[n];for(const q of[a,c])if(!by[q].on)return'Not open yet';
   for(const q of[a,c])if(level(q)<50)return'Needs '+by[q].name+' 50';
   for(const q of[a,c])if(!perks(q)[0])return'Needs '+by[q].base[0];
   return points()>0?'':'No points'
  }
  if(!by[k].on)return'Not open yet';
  const p=perks(k),need=b===3?TOP:(b?STOP:RANK)[n-1];
  if(p[b]>=n)return'';
  if(level(k)<need)return'Needs '+need;
  if(b&&!p[0])return'Needs '+by[k].base[0];
  if(b===3&&p[1]<3&&p[2]<3)return'Finish a direction';
  if(p[b]<n-1)return b?'Buy the one before':'Needs rank '+(n-1);
  return points()>0?'':'No points'
 }
 /* ---- changes ---- */
 function changed(){tell('change');later()}
 function later(){if(!late)late=setTimeout(store,600)}
 function store(){
  clearTimeout(late);late=0;if(LIVE){Game.store();return}if(Game.noSave){owed=true;return}owed=false;
  try{localStorage.setItem(KEEP,JSON.stringify({skills:s(),xp:Game.save.levels.xp}))}catch(e){}
 }
 function buy(k,b,n){
  if(lock(k,b,n))return false;
  if(k==='t'){if(!change(n))s().t.push(n)}else{const p=perks(k);if(p[b]>=n)return false;p[b]=n}
  Snd.play('coin');changed();return true
 }
 const fighting=()=>now()-hurtAt<8;
 /* Give a perk back, and whatever stood on it. */
 function refund(k,b,n){
  if(fighting())return false;
  if(k==='t')s().t=s().t.filter(i=>i!==n);
  else{const p=perks(k);if(p[b]<n)return false;p[b]=n-1;if(!p[0])p[1]=p[2]=p[3]=0;if(p[1]<3&&p[2]<3)p[3]=0}
  s().t=s().t.filter(i=>perks(T[i][0])[0]&&perks(T[i][1])[0]);
  Snd.play('ui');changed();return true
 }
 function clear(k,force){if(fighting()&&!force)return false;for(const {id} of S)if(!k||id===k)s().p[id]=[0,0,0,0];s().t=k?s().t.filter(i=>!T[i].slice(0,2).includes(k)):[];changed();return true}
 function pick(k){if(picks()<1||!(k in PICKS)||k==='stamina')return false;s().picks[k]++;Snd.play('coin');changed();if(k==='health'){Game.save.hp=Math.min(top(),Game.save.hp+5);UI.health(Game.save.hp,top())}return true}
 /* At 100 the number can be retired: back to 10, points back, 5% more for good. */
 function retire(k){
  if(level(k)<TOP||fighting())return false;
  clear(k);s().r[k]=(s().r[k]||0)+1;s().lv[k]=LOW;s().x[k]=0;Snd.play('win');UI.toast('Number retired',by[k].name+' starts again at 10, with 5% more damage for good.',4);changed();return true
 }
 /* ---- XP ---- */
 function gain(k,xp){
  if(!by[k]?.on||!(xp>0)||level(k)>=TOP)return;
  const was=me(),from=level(k);let n=from,x=(s().x[k]||0)+xp;
  while(n<TOP&&x>=cost(n)-1e-9){x-=cost(n);n++;Game.save.levels.xp+=n}
  s().lv[k]=n;s().x[k]=n<TOP?Math.max(0,x):0;later();
  tell('gain',{skill:k,xp,level:n,up:n-from});
  if(n>from){tell('change');Snd.play('good');grown(k,from,n)}
  if(me()>was)up(was)
 }
 function grown(k,a,b){
  const opened=[...RANK,...STOP,TOP].filter(v=>v>a&&v<=b);
  if(opened.length)UI.toast(by[k].name+' '+b,'A new perk is within reach. '+KEY+' opens the skill map.',3.2)
 }
 function up(was){
  const l=me(),n=points();Snd.play('win');
  UI.toast('Level '+l,(n>0?n+(n>1?' perk points':' perk point')+' to spend. ':'')+KEY+' opens the skill map.',4);tell('level',l)
 }
 /* What somebody is worth, before how it was done. Set q.level on whoever pays;
    q.worth is for a crew already beaten (.5, then 0). Without a level: nothing.
    Police, on foot or in a helicopter or tank, only bring heat. */
 const pays=q=>q.level>0&&!q.cop&&!q.heavy;
 function worth(q){return pays(q)?(q.drill?PRACTICE:1)*(10+q.level)*(q.level<=me()-10?.1:1)*(q.worth??1):0}
 const best=(k,d)=>k==='ri'&&d>=20||k==='sh'&&d<=5;
 function style(q,{skill,part,distance}){
  const a=[];let m=1;
  if(q.unaware){m*=1.5;a.push('unseen')}
  if(part==='head'){m*=1.25;a.push('headshot')}
  if(best(skill,distance)){m*=1.25;a.push(skill==='ri'?'long shot':'point blank')}
  const up=clamp(q.level-me(),0,5);if(up)m*=1+.1*up;
  return{m:Math.min(2.5,m),why:a}
 }
 /* Every hit pays its share of the enemy at once; the last one pays the style on top. */
 function hit(q,skill,damage){
  if(!by[skill]?.on||!pays(q))return;
  if(q.drill&&level(skill)>=DRILL){
   if(!bored[skill]){bored[skill]=1;UI.toast('Practice is over',by[skill].name+' '+DRILL+' is all these targets can teach. The rest comes from real fights.',4)}
   return
  }
  const w=worth(q)*damage/q.max;(q.paid??={})[skill]=(q.paid[skill]||0)+w;gain(skill,w)
 }
 function down(q,how){
  if(!pays(q)||!q.paid)return null;const {m,why}=style(q,how),out=[];
  for(const k in q.paid){const all=q.paid[k]*m;gain(k,all-q.paid[k]);if(all>.5)out.push([k,all])}
  q.paid=null;tell('kill',{out,why});return out
 }
 function init(){
  let o;try{o=JSON.parse(localStorage.getItem(KEEP))}catch(e){}
  Game.save[SAVE]=clean(o?.skills);Game.save.levels={xp:Number.isSafeInteger(o?.xp)&&o.xp>=0?o.xp:0,best:{}};seen=s();
  addEventListener('pagehide',()=>{if(late)store()});
  Hero.on('hurt',()=>{hurtAt=now()});tell('change')
 }
 /* Dev mode puts an older Game.save back: read it again. Or it kept the changes: save them now. */
 function update(){if(owed&&!Game.noSave)store();if(Game.save[SAVE]!==seen){Game.save[SAVE]=clean(Game.save[SAVE]);seen=s();tell('change')}}
 /* For testing and dev mode. */
 function set(k,n){if(by[k]?.on){s().lv[k]=clamp(Math.round(n),LOW,TOP);s().x[k]=0;changed()}}
 function gift(n){s().gift=Math.max(0,s().gift+n);changed()}
 return {KEY,SLUG,top,S,T,by,DRILL,RANK,STOP,TOP,PICKS,init,update,store,level,cost,part:k=>level(k)>=TOP?1:(s().x[k]||0)/cost(level(k)),retired:k=>s().r[k]||0,me,points,picks,spent,picked:k=>s().picks[k],perks,has,change,power,foe,lock,buy,refund,clear,pick,retire,fighting,fought(){hurtAt=now()},gain,
  /* Character XP for something other than a skill: a stamp, a quest. */
  award(xp){if(!(xp>0))return;const was=me();Game.save.levels.xp+=Math.round(xp);changed();if(me()>was)up(was)},hit,down,set,gift,
  get slug(){return !!s().slug},set slug(v){s().slug=v?1:0;changed()},on(k,f){(calls[k]??=[]).push(f)}}
})();
