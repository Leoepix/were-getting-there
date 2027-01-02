/* phone-city.js: the first game's phone (handset.js) on the 1:1 map. Its screens
   are the originals: handset.js, portable.js, streetapps.js, soundstage.js,
   cornhub.js, jawnsnapper.js and bjl.js. They ask the old city where things are,
   so what they need to know about this one is here:

   PhoneCity.open() / close()       Y. The phone is a dialog, so the game's keys rest while it is up
   PhoneCity.card(html)             UI.card, inside that dialog
   PhoneCity.food() / hub(id)       places with food, and one place, from quests.js
   PhoneCity.guide({n,x,z,key})     your own pin: a beam, #goal and both maps. unpin(key) takes it away
   PhoneCity.host(key,at,make)      somebody who stands near a place while you are close
   Tips                             evidence for the tip line
   Snapshot                         the camera and what it recognises
   A new app is a line in handset.js. Saved things go into Ride.FIELDS below. */
'use strict';
const PhoneCity=(()=>{
 const P=Game.P,S=()=>Game.save,dist=q=>Math.hypot(q.x-P.x,q.z-P.z),obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),int=(v,a,b)=>Number.isFinite(v)?Math.round(clamp(v,a,b)):a;
 /* ---- what is kept ---- */
 const own=v=>obj(v)?v:null,text=(v,n)=>typeof v==='string'?v.slice(0,n):'',picture=v=>typeof v==='string'&&/^data:image\/jpeg;base64,[\w+/=]+$/.test(v);
 Object.assign(Ride.FIELDS,{
  // These three check themselves when their app reads them.
  corn:own,snap:own,bjl:own,
  printAllocation:v=>int(v,0,1e7),
  photos:v=>obj(v)?Object.fromEntries(Object.entries(v).filter(([k,p])=>SIGHT[k]&&picture(p))):{},
  wp:v=>obj(v)&&Number.isFinite(v.x)&&Number.isFinite(v.z)?{x:v.x,z:v.z,n:text(v.n,80)||'Your pin',key:text(v.key,20)}:null,
  tips:v=>({ev:(Array.isArray(v?.ev)?v.ev:[]).filter(e=>obj(e)&&typeof e.n==='string'&&[1,2,3].includes(e.q)).slice(-12).map(e=>({n:text(e.n,60),w:text(e.w,120),q:e.q,pay:int(e.pay,0,200)})),sent:int(v?.sent,0,1e6),paid:int(v?.paid,0,1e9),grudge:int(v?.grudge,0,9)}),
  aliases:v=>({cards:(Array.isArray(v?.cards)?v.cards:[]).filter(a=>obj(a)&&/^[\p{L}\p{N} _.'-]{1,16}$/u.test(a.name)&&/^WGT-\w{1,9}$/.test(a.id)&&LOOKS[a.look]).map(a=>({id:a.id,name:a.name,look:a.look})),active:text(v?.active,16),look:LOOKS[v?.look]?v.look:0,serial:int(v?.serial,0,1e6)}),
  beats:v=>(Array.isArray(v)?v:[]).filter(t=>obj(t)&&typeof t.name==='string'&&Array.isArray(t.steps)&&t.steps.length===6).slice(0,40).map(t=>({name:t.name.slice(0,30),bpm:int(t.bpm,60,180),steps:t.steps.map(n=>int(n,0,65535))}))
 });
 /* What the camera knows: name, a tip for the album, latitude, longitude, height in metres, how far and how near it counts,
    how wide it is, a fact, and for a sight with more than one place those places in metres instead. The first game's sights that stand on this map, and landmarks that are modelled here. */
 const SIGHT={
  penn:['City Hall & William Penn','Broad and Market',39.9524,-75.1636,120,900,60,115,'The tallest habitable building on Earth from 1894 to 1908.'],
  independence:['Independence Hall','Chestnut between 5th and 6th',39.9489,-75.15,28,320,18,40,'The Declaration of Independence and the Constitution were both signed here.'],
  christ:['Christ Church','2nd Street above Market',39.9509,-75.1438,45,380,18,30,'Benjamin Franklin had a pew here.'],
  liberty:['One Liberty Place','17th and Market',39.9529,-75.168,230,900,90,45,'In 1987 it became the first building to rise above William Penn’s hat.'],
  comcast:['Comcast Technology Center','18th and Arch',39.9548,-75.1704,270,900,90,50,'At 1,121 feet, the tallest building in Pennsylvania.'],
  psfs:['The PSFS Sign','12th and Market',39.9515,-75.1603,145,800,50,40,'America’s first International Style skyscraper, 1932. The red neon still glows.'],
  museum:['The Art Museum','Top of the Parkway',39.9656,-75.181,20,650,40,95,'A Greek temple on a hill, best known for its stairs.'],
  bfb:['Benjamin Franklin Bridge','Race Street Pier, or the El by Spring Garden',39.9531,-75.1345,70,900,60,260,'The longest suspension bridge in the world when it opened in 1926.'],
  river:['The Delaware River','Penn’s Landing',39.9465,-75.1375,0,600,20,200,'Washington crossed it about thirty miles upstream. No PATCO back then.'],
  i95:['Everybody Stuck on I‑95','The El at Spring Garden',39.9605,-75.1403,10,350,15,120,'The El runs down the median here so you can wave.'],
  walt:['Walt Whitman Bridge','The river in South Philly',39.9055,-75.1295,55,900,60,350,'Named for the poet, who loved riding the Camden ferries.'],
  linc:['Lincoln Financial Field','11th and Pattison',39.9008,-75.1675,30,700,90,160,'The Eagles have played here since 2003.'],
  cbp:['Citizens Bank Park','Citizens Bank Way',39.9061,-75.1665,30,700,90,150,'A giant Liberty Bell lights up here after every Phillies home run.'],
  viaduct:['Schuylkill from the Bridgeport Viaduct','The M, just before Norristown',40.1085,-75.344,5,400,10,200,'A steel trestle over half a mile long, carrying little one- and two-car trains.'],
  love:['Love Letter Murals','The El, between 63rd and 51st',39.9615,-75.235,5,190,6,14,'Steve Powers’ fifty rooftop murals make one long love letter, written to be read from the train.',()=>SightsCity.WALLS.map(w=>[w[0],w[1]])],
  sky:['The Center City Skyline','From across a river, or any track with a view',39.9527,-75.1685,170,3800,700,800,'For most of a century, nothing was allowed to stand taller than William Penn’s hat.'],
  ship:['Battleship New Jersey','PATCO, or the Camden waterfront',39.9395,-75.1331,16,800,40,145,'Launched from the Philadelphia Navy Yard in 1942.',()=>[SightsCity.SHIP]],
  aqua:['Camden Waterfront','Wiggins Park, or from Penn’s Landing',39.9446,-75.1311,16,800,20,80,'The glass dome is the aquarium. There are sharks in there. And hippos.',()=>[[2766,712]]],
  balloon:['The Zoo Balloon','34th and Girard',39.9717,-75.1955,58,800,25,14,'It floats over the oldest zoo in the United States.',()=>[SightsCity.ZOO]],
  boat:['Boathouse Row','Kelly Drive, or from across the Schuylkill',39.9699,-75.1878,7,480,15,110,'Victorian rowing clubs, outlined in lights every night.'],
  esp:['Eastern State’s Walls','Fairmount Avenue at 22nd',39.9683,-75.1727,9,320,60,125,'Thirty-foot walls built to look like a haunted castle. On purpose.'],
  leaves:['Main Line in Autumn','The M, at Roberts Road',40.0221,-75.3303,8,150,8,70,'The “Main Line” is the old Pennsylvania Railroad main line. The trees came with it.',()=>[SightsCity.GROVE]]
 };
 /* ---- the dialog the phone lives in ---- */
 let box,home,showing=false,wait=0,last=null,pulse=null;
 const typing=()=>/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')&&document.activeElement.type!=='range';
 const free=()=>!!box&&!Hero.down&&!UI.fading&&!Hud.paused&&!Rebuild.loading&&!Depths.on&&!Film.on&&!document.querySelector('dialog[open],#wheel')&&!Snapshot.on;
 function hold(){
  if(showing)return true;if(!free())return false;
  dispatchEvent(new Event('blur'));showing=true;home=$('card').parentNode;box.append($('card'));box.show();return true
 }
 const base=UI.card;
 UI.card=function(html,wide,switching){
  base.call(this,html,wide,switching);if(showing&&!html&&!switching)shut()
 };
 function shut(){showing=false;home.append($('card'));if(box.open)box.close()}
 const card=(html,wide)=>{if(!html){UI.card(null);return true}if(!hold())return false;UI.card(html,wide);return true};
 function open(){if(!hold())return false;Snd.play('ui');Handset.open();return true}
 const close=()=>{if(showing){Soundstage.leave();UI.card(null)}};
 /* Close, then do something that opens a screen of its own. */
 const after=f=>()=>{close();setTimeout(f)};
 const press=re=>[...document.querySelectorAll('#navigator section button')].find(b=>re.test(b.textContent))?.click();
 /* ---- places ---- */
 const spot=q=>q.spot||q,hub=id=>{const q=Quests.by[id];return q&&{id,n:q.n,area:q.area,q,x:spot(q).x,z:spot(q).z}};
 const food=()=>Quests.open().filter(q=>q.food?.length&&!q.away?.()).map(q=>({id:q.id,n:q.n,area:q.area,food:q.food,x:spot(q).x,z:spot(q).z}));
 const far=m=>m<1000?Math.max(10,Math.round(m/10)*10)+' m':(m/1000).toFixed(1)+' km';
 /* ---- your own pin ---- */
 Quests.KIND.pin=['Your pin','#ff6fae'];
 function pin(){const w=S().wp;if(w)Quests.by.pin={id:'pin',kind:'pin',n:w.n,x:w.x,z:w.z,over:()=>false};else delete Quests.by.pin;return w}
 function guide({n,x,z,key=''}){
  if(Miss.on){UI.toast('Finish what you’re doing first',Miss.on.n,2.4);return false}
  S().wp={x,z,n,key};pin();S().track='pin';Snd.play('sel');Ride.store();CityMap.ask();UI.toast(n,'It’s on your map.',2.6);return true
 }
 function unpin(key){const w=S().wp;if(!w||key!==undefined&&w.key!==key)return;S().wp=null;if(S().track==='pin')S().track=null;pin();CityMap.ask()}
 function follow(id){if(S().track!==id)Quests.track(id)}
 /* Is a saved dating life one that this version can read? */
 const fits=d=>obj(d.p)&&Object.values(d.p).every(q=>obj(q)&&Number.isFinite(q.love)&&Array.isArray(q.asked))&&Array.isArray(d.kids)&&d.kids.every(k=>obj(k)&&typeof k.n==='string'&&Number.isFinite(k.born))&&(!d.date||!!JAWNS[d.date.id]&&!!d.p[d.date.id]&&!!(d.date.wed?JWED:JSPOT)[d.date.k])&&(!d.due||!!JAWNS[d.due.by]);
 /* ---- people who stand at a place ---- */
 const crowd=new Map();
 function host(key,at,make){leave(key);crowd.set(key,{at,make,a:null})}
 function leave(key){const h=crowd.get(key);if(!h)return;for(const k of h.a||[])Cast.rm(k);crowd.delete(key)}
 const clear=(x,y,z)=>{const g=Rebuild.ground(x,z,y+.3,0);return !!g&&Math.abs(g.h-y)<.35&&!collide({x,y:y+.6,z},.45)&&!Rebuild.indoors(x,z,y)&&!Cast.a.some(A=>Math.hypot(A.x-x,A.z-z)<.8)};
 /* A free place on the sidewalk beside spot o: to its left or right, out of the way of its counter. */
 function beside(o,from=2){
  const c=Math.cos(o.a),s=Math.sin(o.a);for(const u of[from,-from,from+.9,-from-.9,from+1.8,-from-1.8])for(const v of[.2,-.3]){const x=o.x+c*u+s*v,z=o.z-s*u+c*v;if(clear(x,o.y,z))return {x,y:o.y,z,a:o.a}}
  return null
 }
 function people(){
  for(const [k,h] of crowd){
   const q=typeof h.at==='function'?h.at():h.at;if(!q)continue;const d=dist(spot(q));
   if(!h.a&&d<140){
    // Somewhere of its own has to be found first. A place of quests.js finds its own.
    if(!q.spot){if(Quests.by[q.id]===q||q.late>40||!Quests.settle(q))continue}
    h.a=h.make(q.spot)||[]
   }else if(h.a&&d>210){for(const a of h.a)Cast.rm(a);h.a=null}
  }
 }
 /* ---- pulse boxes: the three amber lights on a place with a game (streetapps.js) ---- */
 function boxes(){
  for(const q of Quests.list){
   if(!q.food||!q.game)continue;let b=StreetApps.boxes.get(q.id);
   if(!q.g){if(b)b.flash=null;continue}
   if(!b)StreetApps.boxes.set(q.id,b={id:q.id,name:q.n,until:0});Object.assign(b,q.spot&&{x:q.spot.x,y:q.spot.y,z:q.spot.z});
   if(b.flash)continue;const G=StreetApps.light();G.position.set(.95,1.75,.4);G.scale.setScalar(.6);q.g.add(G);b.flash=G.children[1]
  }
 }
 /* ---- wiring ---- */
 function key(e){
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(showing){
   if(e.code==='Escape'||e.code==='KeyY'&&!typing()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)close()}
   else if(/^Arrow(Left|Right)$/.test(e.code)&&!typing()&&BJL.key(e.code==='ArrowLeft'?-1:1))e.preventDefault();
   return
  }
  // K and Esc put the stereo's panel away again.
  if(document.getElementById('cr-menu')){if(e.code==='KeyK'||e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)UI.card(null)}return}
  if(e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel')||Inp.free)return;
  // K is the skill map on foot, the stereo in a car that has one.
  if(e.code==='KeyK'&&Driver.on&&CarRadio.active){e.preventDefault();e.stopImmediatePropagation();CarRadio.openMenu();return}
  if(e.code==='KeyY'){if(Snapshot.on)Snapshot.stop();if(open()){e.preventDefault();e.stopImmediatePropagation()}return}
  // The keys of the car's stereo, or of the player in your pocket.
  const k={KeyJ:'j',Comma:',',Period:'.',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']'}[e.code];if(!k)return;
  if(Driver.on){if(CarRadio.active){CarRadio.commands[k]();const c=CarRadio;if(k!=='-'&&k!=='=')UI.toast(c.playing?c.current?.title||'Radio':'Radio off',c.playing?'Car radio':'',1.6)}}
  else if(Portable.equipped)Portable.key(k)
 }
 function init(){
  box=document.createElement('dialog');box.id='phone';box.setAttribute('aria-label','Phone');document.body.append(box);
  box.addEventListener('close',()=>{if(showing&&!box.open)UI.card(null)});
  addEventListener('keydown',key,true);
  const b=document.createElement('button');b.textContent='Phone · Y';b.onclick=()=>{b.blur();setTimeout(open)};document.querySelector('#navigator section').append(b);
  Game.mapPos=()=>({x:P.x,z:P.z});Game.reguide=()=>pin();pin();
  const pins=Quests.pins;Quests.pins=()=>{const w=pin(),l=pins();if(w)l.push({quest:'pin',name:w.n,lines:['Your pin'],x:w.x,z:w.z,color:Quests.KIND.pin[1],me:S().track==='pin'});return l};
  const mini=Quests.mini;Quests.mini=(g,x,z,k,c)=>{mini(g,x,z,k,c);const w=S().wp;if(!w)return;let u=(w.x-x)*k,v=(w.z-z)*k;const d=Math.hypot(u,v);if(d>c-16){if(S().track!=='pin')return;u*=(c-16)/d;v*=(c-16)/d}Quests.pin(g,c+u,c+v,12,Quests.KIND.pin[1])};
  // The stereo stays off until somebody turns it on. After that it remembers.
  let kept=true;try{kept=!!localStorage.getItem('wgt-car-radio-v1')}catch(e){}if(!kept&&CarRadio.settings.power)CarRadio.power();
  Snapshot.init();Cornhub.init();Snapper.init();BJL.init()
 }
 /* What the stereo plays and its keys, above the dials. From the driver's seat the dashboard shows it. */
 let deck;
 function stereo(){
  const d=document.getElementById('dials');if(!d)return;
  if(!deck){deck=document.createElement('div');deck.id='stereo';deck.innerHTML='<b></b><span></span><p></p>';d.append(deck)}
  const on=!!CarRadio.active&&Game.save.chase;deck.hidden=!on;if(!on)return;
  const s=CarRadio.settings,st=CarRadio.stations.find(q=>q.id===s.station)||CarRadio.stations[0],play=CarRadio.playing,now=[play,st.id,CarRadio.current?.title,s.volume].join('|');
  if(now===deck.now)return;deck.now=now;
  const [b,t,k]=deck.children,caps=(q,w)=>q.map(c=>`<kbd>${c}</kbd>`).join('')+w;
  b.textContent=play?CarRadio.current?.title||st.name:'Radio off';
  t.textContent=play?`${st.fm} ${st.name} · volume ${Math.round(s.volume*100)}%`:'';t.hidden=!play;
  k.innerHTML=(play?[caps(['J'],'Off'),caps([',','.'],'Song'),caps(['[',']'],'Station'),caps(['−','='],'Volume'),caps(['K'],'All')]:[caps(['J'],'Turn on'),caps(['K'],'All controls')]).map(q=>`<i>${q}</i>`).join('')
 }
 function update(dt){
  if(!box)return;
  if(Driver.on!==last){if(last)CarRadio.exit();last=Driver.on;if(last)CarRadio.enter(last)}
  CarRadio.tick(dt);stereo();if(Snapshot.on)Snapshot.update();
  if(Snd.beatSession){if(!pulse)pulse=setInterval(()=>{if(Snd.beatSession)Snd.seq();else{clearInterval(pulse);pulse=null}},40)}
  if(!(dt>0))return;BJL.tick(dt);
  if((wait-=dt)>0)return;wait=.4;people();boxes();
  const w=S().wp;if(w&&!w.key&&dist(w)<9)unpin()
 }
 return {init,update,open,close,after,press,card,hold,food,hub,far,dist,guide,unpin,follow,host,leave,beside,free,fits,SIGHT,get on(){return showing}}
})();

/* ==== the tip line: pictures first, money when you send them ==== */
const Tips={
 get s(){return Game.save.tips??=Ride.FIELDS.tips()},
 add(n,pay,q,w){const e={n,pay:Math.round(pay),q,w};this.s.ev.push(e);if(this.s.ev.length>12)this.s.ev.shift();Ride.store();return e},
 worth:e=>Math.round(e.pay*[0,.6,1,1.6][e.q]||0),
 send(){
  const T=this.s,n=T.ev.length;if(!n)return 0;const sum=T.ev.reduce((a,e)=>a+this.worth(e),0);T.ev=[];T.sent+=n;T.paid+=sum;T.grudge+=n;
  Ride.earn(sum,n>1?n+' anonymous tips':'Anonymous tip');Skills.award(15*n);Snd.play('win');if(T.grudge>=4){T.grudge=0;Events.Scenes.wonder()}Ride.store();return sum
 },
 open(back){
  const T=this.s,sum=T.ev.reduce((a,e)=>a+this.worth(e),0),star=q=>'★'.repeat(q)+'☆'.repeat(3-q);
  UI.card(`<article id="handset" class="social list"><header><button id="apps-back">Apps</button><b>Tip line</b><button id="apps-close">Close</button></header>
   <p class="lead">Anonymous. Mostly.</p><p>See a crime? Open Camera, get them in the frame and click. A clear, close picture pays more. Then send it from here.</p>
   ${T.ev.map(e=>`<div class="row1"><span><b>${esc(e.n)}</b><small>${esc(e.w)} · ${star(e.q)}</small></span><em>${$n(this.worth(e))}</em></div>`).join('')||'<p class="dim">No evidence on this phone yet.</p>'}
   ${T.ev.length?`<button class="big send" id="tip-send">Send ${T.ev.length===1?'it':'them'}: ${$n(sum)}</button>`:''}
   <p class="dim">${T.sent} tip${T.sent===1?'':'s'} sent · ${$n(T.paid)} paid. Tell on enough people and they start to wonder who’s talking.</p></article>`);
  $('apps-back').onclick=back;$('apps-close').onclick=()=>UI.card(null);if($('tip-send'))$('tip-send').onclick=()=>{this.send();this.open(back)}
 }
};

/* ==== the camera ==== */
const Snapshot=(()=>{
 const P=Game.P,AT={},W_=480,H_=320;let on=false,chase=null,vf,label,busy=0,told='',seen=0;
 function init(){
  for(const k in PhoneCity.SIGHT){const s=PhoneCity.SIGHT[k],l=s[9]?.()||[CityScale.project(s[2],s[3])];l.forEach(([x,z],i)=>AT[k+(i||'')]={k,n:s[0],x,z,h:s[4],far:s[5],near:s[6],r:s[7]})}
  vf=$('vf');label=$('vft');vf.querySelector('em').innerHTML='Click to take a picture · Esc to put it away';
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Take a picture');b.onclick=e=>{e.stopPropagation();take()};vf.append(b);
  // Ahead of the guns: a click takes a picture instead of a shot.
  addEventListener('mousedown',e=>{if(!on||!document.pointerLockElement)return;e.stopImmediatePropagation();e.preventDefault();if(e.button===2)stop();else if(!e.button)take()},true);
  addEventListener('pointerlockchange',()=>{if(on&&seen&&!document.pointerLockElement){Hud.hold();stop()}seen=!!document.pointerLockElement},true);
  addEventListener('keydown',e=>{if(!on||e.repeat||document.querySelector('dialog[open]'))return;if(e.code==='Escape'){stop();Hud.hold()}else if(e.code==='Enter')take();else return;e.preventDefault();e.stopImmediatePropagation()},true)
 }
 const able=()=>!Driver.on&&!Operator.on&&!Rebuild.flight&&Rebuild.mode()==='on foot'&&!Hero.down;
 function start(){
  if(on||!able()){UI.toast('Not right now','Put your feet on the ground first.',2.2);return false}
  on=true;chase=Game.save.chase;Game.save.chase=false;if(Guns.gun)Guns.holster();document.body.classList.add('camera');vf.style.display='block';told='~';seen=!!document.pointerLockElement;Rebuild.grab();return true
 }
 function stop(){if(!on)return;on=false;Game.save.chase=chase;document.body.classList.remove('camera');vf.style.display='none'}
 /* Where a point is in the picture, or null behind the camera. */
 const v=new T3.Vector3(),eye=new T3.Vector3();
 function frame(x,y,z,a=.55,b=.7){v.set(x,y,z).project(W.cam);return v.z<1&&Math.abs(v.x)<a&&Math.abs(v.y)<b?Math.hypot(v.x,v.y):null}
 function sights(){
  W.cam.updateMatrixWorld();W.cam.getWorldPosition(eye);const out=[];if(Stations.on?.u)return out;
  for(const k in AT){
   const s=AT[k],d=Math.hypot(s.x-eye.x,s.z-eye.z);if(d>s.far||d<s.near)continue;const g=Rebuild.surface(s.x,s.z),y=Number.isFinite(g)?g:0;let best=null;
   for(const u of s.h>20?[1,.7,.4]:[1]){
    const Y=y+s.h*u,m=frame(s.x,Y,s.z);if(m===null||best&&m>=best.m)continue;const q=V3(s.x-eye.x,Y-eye.y,s.z-eye.z),l=q.length();
    // Something in the way, unless it is the thing itself.
    if(Guns.wall(eye,q.divideScalar(l),l)>=l-s.r)best={s,m}
   }
   if(best)out.push(best)
  }
  return out.sort((a,b)=>!!Game.save.photos[a.s.k]-!!Game.save.photos[b.s.k]||a.m-b.m)
 }
 /* Somebody doing something they shouldn't, and how much of the picture they fill: 1 to 3 stars. */
 function crime(){
  const E=typeof Events!=='undefined'&&Events.Scenes.look(46);if(!E)return null;const A=E.A;W.cam.updateMatrixWorld();if(frame(A.x,A.y+1.1,A.z,.62,.7)===null)return null;
  W.cam.getWorldPosition(eye);const f=1.8/(2*Math.hypot(A.x-eye.x,A.y+1-eye.y,A.z-eye.z)*Math.tan(W.cam.fov*Math.PI/360));return {E,q:f>.5?3:f>.22?2:1}
 }
 function update(){
  if(!able()){stop();return}
  const now=performance.now();if(now<busy)return;busy=now+180;const m=wanted(),c=m?null:crime(),s=m||c?null:sights()[0];
  const t=m?m.n:c?Events.Scenes.name(c.E)+' '+'★'.repeat(c.q)+'☆'.repeat(3-c.q):s?(Game.save.photos[s.s.k]?'✓ ':'')+s.s.n:'';if(t!==told){told=t;label.textContent=t;vf.classList.toggle('lock',!!t)}
 }
 function shoot(){
  renderFrame();const gl=W.r.domElement,c=document.createElement('canvas');c.width=W_;c.height=H_;let w=gl.width,h=w*H_/W_;if(h>gl.height){h=gl.height;w=h*W_/H_}
  c.getContext('2d').drawImage(gl,(gl.width-w)/2,(gl.height-h)/2,w,h,0,0,W_,H_);return c.toDataURL('image/jpeg',.74)
 }
 /* What a story wants a picture of (star-missions.js): {n, at() gives [x,y,z] or null, far, shot() gives the caption}. */
 const more=[],wanted=()=>{W.cam.updateMatrixWorld();W.cam.getWorldPosition(eye);return more.find(m=>{const p=m.at();return p&&Math.hypot(p[0]-eye.x,p[2]-eye.z)<m.far&&frame(...p,.7,.9)!==null})};
 let next=0;
 function take(){
  if(!on||performance.now()<next)return null;next=performance.now()+700;
  const m=wanted(),c=m?null:crime(),s=m||c?null:sights()[0]?.s,src=shoot(),S=Game.save,fact=s&&PhoneCity.SIGHT[s.k][8];Events.Scenes.flash();
  const cap=m?m.shot():c?Events.Scenes.photo(c.E,c.q):s?s.n:pick(['Nice light.','Moody.','Art.','That’s Philly.']);
  const p=$('pola');p.innerHTML='<img alt=""><b></b>';p.querySelector('img').src=src;p.querySelector('b').textContent=cap;p.className='';void p.offsetWidth;p.className='go';
  if(s&&!S.photos[s.k]){S.photos[s.k]=src;Ride.earn(8,'Photo: '+s.n);Skills.award(20);setTimeout(()=>UI.say('Did you know?',fact),500);UI.sayT=7;if(Object.keys(S.photos).length===Object.keys(PhoneCity.SIGHT).length)UI.toast('Every sight photographed!','You really looked around.',6)}
  Snapper.shot(src,cap,hoodAt(P.x,P.z)?.n||'Philadelphia',s?.k);Ride.store();return {src,cap,sight:s?.k}
 }
 return {init,start,stop,update,take,sights,crime,more,get on(){return on}}
})();
