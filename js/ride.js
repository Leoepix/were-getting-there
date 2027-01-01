/* ride.js: the saved game and the money on the 1:1 map.

   One record in localStorage (wgt-rebuild-ride) holds cash, health, what is in
   the bag, magazines, stamps, quests, the time, the weather and where you
   stand. Skills and XP keep their own record (skills.js), so do the outfit and
   the camera (hero.js). It is written every few seconds while something
   changed, on leaving the page, and at once by Ride.store().

   Game.save stays the one place where everything lives, and Game.earn,
   Game.store and UI.hud work as in the first game, so ported code needs no
   change. Money leaves through Ride.pay. A new field goes into FIELDS with the
   check it has to pass; a record from anywhere loses only what fails it. */
'use strict';
const Ride=(()=>{
 const P=Game.P,KEEP=CityScale.save+'-ride',EVERY=5,START=15,LOST=.15;
 const num=(a,b,d)=>v=>Number.isFinite(v)?clamp(v,a,b):d,int=(a,b,d)=>v=>Number.isFinite(v)?Math.round(clamp(v,a,b)):d;
 const counts=(a,b)=>v=>{const o={};if(v&&typeof v==='object'&&!Array.isArray(v))for(const k of Object.keys(v))if(Number.isFinite(v[k])&&v[k]>=a)o[k]=Math.min(b,Math.round(v[k]));return o};
 const some=n=>v=>Array.isArray(v)?[...new Set(v)].filter(i=>Number.isInteger(i)&&i>=0&&i<n):[];
 const beat=v=>{
  const d=JSON.parse(JSON.stringify(SAVE0_EXTRA.beat));if(!v||typeof v!=='object')return d;
  if(Array.isArray(v.keys)&&v.keys.length===4&&new Set(v.keys).size===4&&v.keys.every(k=>typeof k==='string'&&k.length<12))d.keys=v.keys;
  d.speed=num(2,12,6)(v.speed);d.off=num(-150,150,0)(v.off);d.tick=v.tick?1:0;d.diff=int(0,2,1)(v.diff);
  for(const k in v.song||{})if(SONGS[v.song[k]])d.song[k]=v.song[k];for(const k in v.best||{})if(Number.isFinite(v.best[k]))d.best[k]=clamp(v.best[k],0,100);
  if(typeof v.pulseMode==='string')d.pulseMode=v.pulseMode;return d
 };
 const FIELDS={cash:num(0,1e9,START),hp:num(1,1e4,100),bag:counts(1,99),items:counts(1,1),stamps:counts(1,3),q:counts(0,99),met:counts(1,1),track:v=>typeof v==='string'?v:null,
  stats:v=>({...SAVE0().stats,...counts(0,1e12)(v)}),mag:counts(0,999),
  // Minigames: best scores, the rhythm games' settings, and stamp XP that has no path yet (stamps.js).
  best:counts(0,1e9),beat,boost:int(0,1e6,0),
  // the friends' stories (friend-quests.js)
  // guns bought or given. A game saved before the gun shops opened has no list and keeps them all.
  // what is screwed onto them (gun-parts.js)
  gunparts:v=>GunParts.clean(v),
  guns:v=>Array.isArray(v)?v.filter(w=>GUN[w]):null,
  modes:counts(1,1),parts:some(3),bryce:some(3),dox:int(0,3,0),treyN:int(0,3,0),friends:int(0,99,0),gabeChoice:v=>v==='stay'||v==='leave'?v:null};
 let old=null,was='',t=0,said=false,shown='',safe=null,when=0,warned=false,box;
 const S=()=>Game.save,on=()=>Rebuild.mode()==='on foot'&&!Rebuild.loading&&!(typeof Depths!=='undefined'&&Depths.on);
 function read(){
  let raw;try{raw=localStorage.getItem(KEEP)}catch(e){return null}
  if(!raw)return null;
  try{const r=JSON.parse(raw);if(r?.v!==1||!r.save||typeof r.save!=='object')throw 0;return r}
  catch(e){
   // Set it aside, so that the next save doesn't wipe the only copy.
   try{localStorage.setItem(KEEP+'-unreadable',raw)}catch(e){}
   warned=true;return null
  }
 }
 function init(){
  old=read();const s=S(),r=old?.save||{};
  for(const k in FIELDS){if(k==='items'||k==='mag')continue;s[k]=FIELDS[k](r[k])}
  // guns.js hands out every gun. A new game keeps one pistol, the rest hang in the gun shops (store-kinds.js).
  Guns.keep(r.guns===undefined&&old?null:s.guns||['pistol']);
  Object.assign(s.items,FIELDS.items(r.items));
  GunParts.fit();const m=FIELDS.mag(r.mag);for(const w in m)if(GUN[w]&&w in s.mag)s.mag[w]=Math.min(m[w],GUN[w].mag);
  s.hp=Math.min(s.hp,Hero.stat('health'));UI.health(s.hp,Hero.stat('health'));
  if(old){when=old.at||0;if(Number.isFinite(old.day))W.day=((old.day%1)+1)%1;if(['clear','rain','snow'].includes(old.weather))W.weather=old.weather}
  Game.store=store;Game.earn=earn;UI.hud=()=>{UI.health(S().hp,Hero.stat('health'));draw()};
  // Until the rest of the original display is back, its cash and objective lines stand on their own.
  box=document.createElement('div');box.id='ride';box.append($('cash'),$('goal'));document.body.append(box);
  Hero.on('ko',()=>{const n=Math.floor(S().cash*LOST);if(n>0&&!Game.noSave){S().cash-=n;setTimeout(()=>UI.toast('You lost '+$n(n),'It must have fallen out of your pocket.',4),1600)}});
  addEventListener('pagehide',store);document.addEventListener('visibilitychange',()=>{if(document.hidden)store()});draw()
 }
 /* Back to where they stood. False: there is no such place, start as always. */
 async function resume(){
  const p=old?.pos;if(!Array.isArray(p)||p.length!==4||!p.every(Number.isFinite))return false;
  // Rebuild.go checks the spot against the map as it is now, and falls back to the nearest street.
  try{return !!await Rebuild.go({x:p[0],y:p[1],z:p[2],a:p[3]})}catch(e){console.error(e);return false}
 }
 function record(){
  const s=S(),save={};for(const k in FIELDS)save[k]=s[k];
  save.guns=GUNS.filter(w=>s.items[w]);
  save.items=Object.fromEntries(Object.entries(s.items).filter(([k,v])=>v&&!GUN[k]));
  return {v:1,save,pos:safe,day:W.day,weather:W.weather}
 }
 /* Dev mode sets noSave: what is tried out there stays out of the saved game. */
 function store(){
  if(Game.noSave||Game.mode!=='street'||MainMenu.on)return false;t=0;const r=record(),k=JSON.stringify(r);if(k===was)return true;
  try{localStorage.setItem(KEEP,JSON.stringify({...r,at:Date.now()}));was=k;when=Date.now();said=false;return true}
  catch(e){if(!said){said=true;UI.toast('Your game can’t be saved','The browser gives this page no storage. Private windows often don’t.',6)}return false}
 }
 /* Everything back to the start: cash, bag, stamps, skills and XP. The outfit and dev mode's notes stay. */
 function fresh(){
  Game.noSave=1;for(const k of[KEEP,CityScale.save+'-skills'])try{localStorage.removeItem(k)}catch(e){}
  location.href=location.pathname
 }
 /* ---- money ---- */
 const cash=()=>Math.floor(S().cash);
 /* flat: money that only changes its shape, like a car sold. Everything else goes through the Hustle skill (hustle.js). */
 function earn(n,why,quiet,flat){n=Math.round(flat?n:Hustle.earned(n));if(!(n>0))return;S().cash+=n;Snd.play('coin');if(!quiet)UI.toast('+'+$n(n),why||'',2.2);draw()}
 /* False, and a word about it, when there isn't enough. */
 /* item: what it is, for things a debit card pays too (banking.js): food, clothes, guns. Cars and homes want cash. */
 function pay(n,item){
  if(!(n>=0))return false;
  if(item&&Bank.debit()){n=Math.ceil(n);if(Bank.pay(n,item)){Hustle.spent(n);Snd.play('coin');return true}Snd.play('bad');UI.toast('The card says no','You need '+$n(n)+' in checking. An ATM takes cash.',2.8);return false}
  if(cash()<n){Snd.play('bad');UI.toast('You need '+$n(n),'You have '+$n(cash())+'.',2.4);return false}
  S().cash-=n;if(item)Hustle.spent(n);Snd.play('coin');draw();return true
 }
 /* Somebody else's hand in your pocket. How much they got: 1 to 20 percent, as in the first game. */
 function lift(){const n=Math.min(cash(),Math.max(1,Math.round(cash()*(.01+Math.random()*.19))));S().cash-=n;draw();return n}
 const thanks=why=>earn(5+Math.floor(Math.random()*11),why||'For stopping them');
 function draw(){const v=$n(cash());if(v!==shown){shown=v;$('cash').textContent=v}}
 /* Every frame. Only solid ground outdoors is worth coming back to: trains move on, stations are entered from the street. */
 function update(dt){
  if(!(dt>0))return;draw();if(warned){warned=false;UI.toast('The saved game couldn’t be read','You start fresh. The old one was kept aside.',6)}
  const v=typeof Driver!=='undefined'&&Driver.on;
  if(!Dev.on){
   S().stats.time+=dt;
   if(on()&&!Home.in&&!(typeof Stores!=='undefined'&&Stores.inside)&&!Hero.inside()&&!Hero.down&&Hero.lift<.05)safe=[+P.x.toFixed(2),+Hero.floor.toFixed(2),+P.z.toFixed(2),+P.yaw.toFixed(3)];
   else if(v&&!Rebuild.flight)safe=[+v.x.toFixed(2),+v.h0.toFixed(2),+v.z.toFixed(2),+(v.h||0).toFixed(3)]
  }
  if((t+=dt)>EVERY)store()
 }
 return {init,resume,store,fresh,update,earn,pay,lift,thanks,FIELDS,get cash(){return cash()},get when(){return when},get key(){return KEEP}}
})();
