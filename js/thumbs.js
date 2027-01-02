/* thumbs.js, last before boot: playing on a touch screen.
   Left thumb: a stick, wherever it lands. Pushed to the edge it sprints. In a
   car it is gas, brake and steering, in a cab power and brake.
   Right thumb: drag anywhere to look.
   Buttons: only what helps right now.
   - The white ones are the lines about a key that Hud.ask() shows ("E · Take
     the car"). A new line gets its button without more code.
   - The big one is the weapon in your hand, with its ammo. Slide on it to aim.
     In a car it is the boost, on board super speed.
   - Aim and Reload with a gun, Dodge in trouble, Jump, Brake in a car.
   - Everything else is behind Menu.
   Buttons press the same keys a keyboard would, so the other files don't know
   about any of this. Thumbs.plan() is the one place that decides what shows. */
'use strict';
const Thumbs=(()=>{
 const on=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&/Android|iPhone|iPad|Mobile/.test(navigator.userAgent);
 const axis={x:0,y:0},down=new Map(),seen={};let pad,box,knob,tray,asks,late=0,live=false,said='';
 const CODE={Space:'Space',Shift:'ShiftLeft',Tab:'Tab',Esc:'Escape'};
 const code=k=>CODE[k]||(/^\d$/.test(k)?'Digit'+k:'Key'+k.toUpperCase());
 /* ---- what shows. s is the state, the answer maps a button to [words, key]. ---- */
 function plan(s){
  const o={};if(!s.on)return o;
  if(s.mode==='film'){o.main=['Skip','Space'];return o}
  if(s.mode==='mini'){o.main=['Go','Space'];o.jump=['Use','E'];return o}
  if(s.mode==='fly'){o.main=['Land','F'];o.jump=['Up','E'];o.dodge=['Down','Q'];return o}
  if(s.mode==='cab'){o.main=['Faster','F'];o.jump=['Horn','H'];o.dodge=['Hand back','E'];return o}
  if(s.mode==='ride'){o.main=['Faster','F'];if(s.bus)o.jump=['Ring the bell','E'];return o}
  if(s.mode==='car'||s.mode==='bike'){o.main=['Boost','Shift'];o.jump=s.mode==='bike'?['Wheelie','Space']:['Brake','Space'];if(s.slow)o.dodge=['Get out','E'];return o}
  if(!s.mode)return o;
  o.main=[s.weapon,'fire'];if(s.gun){o.aim=['Aim','aim'];if(s.low)o.load=['Reload','R']}else if(s.mode==='hand'&&s.danger)o.aim=['Block','aim'];
  o.jump=['Jump','Space'];if(s.danger)o.dodge=['Dodge','X'];return o
 }
 const MODE={'on foot':'foot',driving:'car','driving a train':'cab',freecam:'fly'};
 function state(){
  // Minigames have their own stick and look (mini-host.js); a tap on the right is the click.
  if(Game.mode==='mini')return {on:MiniHost.on&&!UI.open&&!!Mini.cur&&!!Mini.D?.lock&&!Mini.cur.touch,mode:'mini'};
  const w=Game.arms()[Game.wpn],g=GUN[w],v=Driver.on;let m=MODE[Rebuild.mode()]||'';
  if(m==='car'&&Stunts.two(v))m='bike';if(m==='foot')m=Hero.riding()?'ride':g?'gun':w&&w!=='hands'?'hand':'foot';
  return {on:!Hud.paused&&!Rebuild.loading&&!UI.open&&!Inp.free&&Game.mode==='street'&&!Hero.down&&!document.querySelector('dialog[open],#wheel'),mode:Film.on?'film':m,weapon:w&&w!=='hands'?Loadout.name(w):'Hit',gun:!!g,
   low:!!g&&!(Arms.rl>0)&&(Game.save.ammo[w]||0)>0&&(Game.save.mag[w]||0)<=g.mag*.4,slow:!!v&&Math.abs(v.v||0)<6,bus:!!Buses.ride,danger:Police.n>0||Moves.crouched||Trouble.L.some(e=>e.phase!=='held'&&Math.hypot(e.a.x-Game.P.x,e.a.z-Game.P.z)<40)}
 }
 /* ---- pressing ---- */
 function press(k,v){
  if(k==='fire'||k==='aim')return Guns.press(k,v);
  const c=code(k),key=c.startsWith('Key')?k.toLowerCase():c==='Space'?' ':c==='ShiftLeft'?'Shift':k;
  document.body.dispatchEvent(new KeyboardEvent(v?'keydown':'keyup',{code:c,key,bubbles:true,cancelable:true}))
 }
 /* A tap is often shorter than a frame: the key stays down for two. */
 function hold(b,k){const h={k,at:performance.now()};down.set(b,h);press(k,true)}
 function free(b){const h=down.get(b);if(!h)return;down.delete(b);const t=90-(performance.now()-h.at),f=()=>{if(![...down.values()].some(q=>q.k===h.k))press(h.k,false)};t>0?setTimeout(f,t):f()}
 function button(id,parent){
  const b=document.createElement('button');b.type='button';if(id)b.id='t-'+id;b.hidden=true;parent.append(b);let at=null;
  b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();const t=e.changedTouches[0];at={id:t.identifier,x:t.clientX,y:t.clientY};
   if(b.dataset.key==='aim'&&Guns.gun){const v=!b.classList.contains('on');b.classList.toggle('on',v);press('aim',v);return}
   b.classList.add('held');hold(b,b.dataset.key)});
  b.addEventListener('touchmove',e=>{e.preventDefault();e.stopPropagation();for(const t of e.changedTouches)if(at&&t.identifier===at.id){if(id==='main')look(t.clientX-at.x,t.clientY-at.y);at.x=t.clientX;at.y=t.clientY}});
  for(const n of['touchend','touchcancel'])b.addEventListener(n,e=>{e.preventDefault();e.stopPropagation();at=null;b.classList.remove('held');free(b)});
  return b
 }
 const look=(x,y)=>Rebuild.turn(x,y);
 /* ---- the stick ---- */
 const WALK=['KeyW','KeyS','KeyA','KeyD'],walk=new Set();
 function stick(x,y){
  axis.x=x;axis.y=y;
  // The cab, flying and everything that only knows keys.
  const m=Rebuild.mode(),want=m==='driving a train'||m==='freecam'?[y<-.35,y>.35,x<-.35,x>.35]:[];
  WALK.forEach((c,i)=>{const v=!!want[i];if(v!==walk.has(c)){v?walk.add(c):walk.delete(c);press(c[3],v)}})
 }
 function touches(){
  let L=null,R=null;const R0=54;
  pad.addEventListener('touchstart',e=>{e.preventDefault();if(!tray.hidden)return menu(false);Snd.init?.();
   for(const t of e.changedTouches){
    if(!L&&t.clientX<innerWidth*.42){L={id:t.identifier,x:t.clientX,y:t.clientY};box.style.cssText=`display:block;left:${L.x}px;top:${L.y}px`}
    else if(!R)R={id:t.identifier,x:t.clientX,y:t.clientY}
   }});
  pad.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){
   if(L&&t.identifier===L.id){const x=t.clientX-L.x,y=t.clientY-L.y,k=Math.min(1,R0/(Math.hypot(x,y)||1));stick(x*k/R0,y*k/R0);knob.style.transform=`translate(${x*k}px,${y*k}px)`}
   else if(R&&t.identifier===R.id){look(t.clientX-R.x,t.clientY-R.y);R.x=t.clientX;R.y=t.clientY}}});
  const off=e=>{for(const t of e.changedTouches){if(L&&t.identifier===L.id){L=null;stick(0,0);box.style.display='none';knob.style.transform=''}if(R&&t.identifier===R.id)R=null}};
  pad.addEventListener('touchend',off);pad.addEventListener('touchcancel',off);
  return ()=>{L=R=null;stick(0,0);box.style.display='none'}
 }
 /* ---- the page behind Menu ---- */
 function list(){
  const k=c=>()=>{press(c,true);setTimeout(()=>press(c,false),90)},car=!!Driver.on,a=[['Pause',()=>Hud.open()],['Map',k('G')],['Phone',k('Y')],['Skills',k('K')],['Bag',k('Tab')]];
  if(car)a.push(['Horn',k('H')]);else if(!Hero.riding())a.push(['Weapons',k('Z')],['Call a car',k('C')],[Moves.crouched?'Stand up':'Crouch',k('Q')]);
  a.push(['Camera',k('V')]);if(car)a.push(['Radio',()=>CarRadio.openMenu()]);return a
 }
 function menu(v=tray.hidden){
  tray.hidden=!v;if(!v)return;tray.replaceChildren();
  for(const [n,f] of list()){const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>{menu(false);f()};tray.append(b)}
 }
 /* ---- drawing ---- */
 let drop;
 function put(b,id,t,k){
  const was=seen[id],now=t?t+k:'';if(was===now)return;seen[id]=now;
  if(!t||b.dataset.key!==k){b.classList.remove('held');free(b);if(b.classList.contains('on')){b.classList.remove('on');press('aim',false)}}
  b.hidden=!t;if(!t)return;b.dataset.key=k;b.textContent=t
 }
 /** Called every frame, looks ten times a second. */
 function tick(){
  const now=performance.now();if(!on||!pad||now<late)return;late=now+100;
  const s=state(),o=plan(s),B=document.body.classList;
  if(s.on!==live){live=s.on;B.toggle('thumbs-on',live);if(!live){drop();menu(false);for(const b of [...down.keys()])free(b)}}
  B.toggle('thumbs-mini',s.mode==='mini');
  // The lines about a key. One key, one button: the first line that asks for it is the one that answers, and it goes before ours.
  const ask=[],used=new Set;
  if(live)for(const e of document.querySelectorAll('.ask,#act')){if(e.style.display==='none')continue;for(const q of e.querySelectorAll('kbd')){const k=q.textContent.trim();if(!k||used.has(k)||o.main?.[1]===k)continue;used.add(k);ask.push([k,q.parentNode.textContent.slice(q.textContent.length).trim()])}}
  for(const id in o)if(used.has(o[id][1]))delete o[id];
  while(asks.children.length<ask.length)button('',asks);
  [...asks.children].forEach((b,i)=>put(b,'ask'+i,ask[i]?.[1],ask[i]?.[0]));
  for(const id of['main','jump','dodge','aim','load'])put($('t-'+id),id,o[id]?.[0],o[id]?.[1]);
  // The weapon: its picture and what is in it.
  const w=Game.arms()[Game.wpn],arm=o.main?.[1]==='fire'?Loadout.icon(w)+`<small>${GUN[w]?Arms.rl>0&&Arms.rw===w?'…':Game.save.mag[w]||0:Loadout.ammo(w)||o.main[0]}</small>`:'';
  if(arm!==said){said=arm;if(arm)$('t-main').innerHTML=arm;else if(o.main)$('t-main').textContent=o.main[0]}
  if(o.main&&$('t-main').getAttribute('aria-label')!==o.main[0])$('t-main').setAttribute('aria-label',o.main[0]);
 }
 /* Hints that name a key, in the words of the buttons. */
 const WORDS=[[/\bW A S D moves you, the mouse looks around\b/g,'Your left thumb moves you, the right one looks around'],[/\bZ takes out a gun\b/g,'Weapons are in the menu, take a gun'],[/\bG opens the map\. Press Esc for everything else\./g,'Menu has the map and everything else.'],[/\bK opens the skill map\b/g,'Skills are in the menu'],[/\bZ opens the weapon wheel\b/g,'Weapons are in the menu'],[/\bQ stands up again\b/g,'Stand up is in the menu'],
  [/\bPress C\b/g,'Tap Menu, then Call a car,'],[/\band C again\b/g,'and do it again'],[/\bthen C again\b/g,'then do it again'],[/\bPress E\b/g,'Tap the white button'],[/\bpress E\b/g,'tap the white button'],[/\bE gets out and in, V changes the view, Shift is the boost\b/g,'Get out and Boost are on the right'],
  [/\bE rings for\b/g,'Ring the bell for'],[/\bHold F\b/g,'Hold Faster'],[/\bF speeds up\b/g,'Faster speeds up'],[/\bE gets in\b/g,'The white button gets in']];
 const words=t=>on&&typeof t==='string'?WORDS.reduce((s,[a,b])=>s.replace(a,b),t):t;
 function init(){
  if(!on)return;
  const toast=UI.toast;UI.toast=function(a,b,...r){return toast.call(this,a,words(b),...r)};
  Inp.touch=true;document.body.classList.add('touch','thumbs');
  pad=document.createElement('div');pad.id='thumbs';box=document.createElement('div');box.id='t-stick';knob=document.createElement('i');box.append(knob);
  asks=document.createElement('div');asks.id='t-asks';tray=document.createElement('div');tray.id='t-tray';tray.hidden=true;
  const bar=document.createElement('div');bar.id='t-pad';for(const id of['main','jump','dodge','aim','load'])button(id,bar);bar.append(asks);
  const more=document.createElement('button');more.type='button';more.id='t-more';more.textContent='Menu';more.onclick=()=>menu();
  document.body.append(pad,box,bar,more,tray);drop=touches()
 }
 return {init,tick,plan,axis,words,/** Pushed all the way: sprint. */get run(){return Math.hypot(axis.x,axis.y)>.93},get on(){return on},press}
})();
Thumbs.init();
