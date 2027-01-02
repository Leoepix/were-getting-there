/* hud.js: what is on screen in the 1:1 build, and the menu behind Esc. How it
   all looks is css/hud.css.
   Hud.board(id,{tag,tone,title,sub,rows}) shows a station's or a bus's board,
   Hud.ask(el,'E  ·  Drive') fills one of the lines about a key, and any button
   put into #navigator section ends up in the menu ("Skills · K" becomes a name
   and a key). While the menu is open the game stands still (Hud.paused). */
'use strict';
const Hud=(()=>{
 const P=Game.P,KEEP='phl-hud',set={size:1,hints:true,volume:1,city:.7};
 try{Object.assign(set,JSON.parse(localStorage.getItem(KEEP)))}catch(e){}
 const store=()=>{try{localStorage.setItem(KEEP,JSON.stringify(set))}catch(e){}};
 const make=(tag,id,html='')=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;document.body.append(e);return e};
 const caps=k=>k.split(' ').map(v=>/^(or|to)$/.test(v)?v:`<kbd>${esc(v)}</kbd>`).join(' ');
 /* Every key, by what you are doing. The number says how many of a group show up on
    screen the first times you do it. */
 const SLOTS=[['1','Handguns'],['2','Shotguns'],['3','Submachine guns'],['4','Rifles'],['5','Bows'],['6','Heavy weapons'],['7','Knives'],['8','Bat and hoagie'],['9','Pretzels and other things to throw']];
 const KEYS={
  foot:['On foot',[['Shift','Sprint'],['1 to 9','Weapons'],['G','Map'],['Esc','Menu'],['Z','Weapon wheel'],['W A S D','Walk'],['Space','Jump'],['X','Dodge'],['Q','Crouch'],['E','Use or get in'],['Tab','Inventory'],['L','Quests'],['C','Call a car'],['Y','Phone'],['V','First or third person']],4],
  gun:['Weapons',[['Click','Shoot'],['Right-click','Aim'],['R','Reload'],['1 to 9','Switch, again for the next of its kind'],['0','Empty hands'],['H','Put away'],['Z','Weapon wheel'],['P','Attachments'],['Scroll','Next one'],...SLOTS],4],
  hand:['Close and thrown weapons',[['Click','Hit or throw'],['Right-click','Block, or parry'],['Q','Crouch'],['1 to 9','Switch weapons'],['0','Empty hands'],['H','Put away'],['Z','Weapon wheel'],['N','Throw the knife, with the perk'],['R','Show off the knife'],['Scroll','Next one']],4],
  car:['Driving',[['Space','Handbrake'],['Shift','Boost'],['V','Camera'],['E','Get out'],['W A S D','Drive'],['H','Horn'],['J','Radio on or off'],[', .','Song back or next'],['[ ]','Station'],['- =','Radio volume'],['K','Radio panel']],4],
  bike:['On a motorcycle',[['Space','Hold for a wheelie, tap to balance'],['S','Brake, front wheel down'],['Shift','Boost'],['E','Get off'],['W A S D','Ride'],['V','Camera'],['H','Horn']],4],
  ride:['On board',[['F','Hold for super speed'],['E','Drive, from the front'],['V','First or third person']],2],
  cab:['Driving a train or bus',[['W','Power'],['S','Brake'],['F','Hold for super speed'],['E','Hand back the controls'],['H','Horn']],4],
  fly:['Flying, in dev mode',[['E','Up'],['Q','Down'],['Shift','Faster'],['F','Land here'],['W A S D','Fly']],4],
  any:['Any time',[['G','City map'],['Y','Phone'],['K','Skills, on foot'],['B','Report a problem'],['F2','Dev mode'],['Esc','This menu']],0]
 };
 let menu,where,keys,look,nav,opened=0,held=-1e3,paused=false,told={},shown='',hide=0,late=0,wasAt='';
 /* One player for the title and Esc menus, outside the game's audio context.
    Keep its position between visits and load it only when a menu opens. */
 let menuMusic;
 function syncMenuMusic(){
  if(document.hidden||!(MainMenu.on||paused&&menu?.open)){stopMenuMusic();return}
  if(!menuMusic){menuMusic=new Audio('audio/pause/menu.mp3');menuMusic.preload='none';menuMusic.loop=true}
  menuMusic.volume=.8*set.volume;
  if(menuMusic.paused)menuMusic.play()?.catch(()=>{}); // a later gesture can retry autoplay
 }
 function stopMenuMusic(){menuMusic?.pause()}
 /* ---- the menu ---- */
 const ORDER=['Resume','Open city map','Phone','Skills','Inventory','Bag','Quests','Saved game','Outfit','Clouds','Sprint','Report','Main menu'],NAME={'Open city map':'City map',Sprint:'Always sprint',Report:'Report a problem'},LESS=7;
 const STAY=/^(Always sprint|Outfit|Clouds)/;
 function tidy(){
  const box=nav.querySelector('section');box.querySelector('hr')?.remove();
  for(const b of box.querySelectorAll('button')){
   if(!b.dataset.raw||b.textContent!==b.dataset.seen){b.dataset.raw=b.textContent;const [raw,...rest]=b.textContent.split(/\s*·\s*/),n=ORDER.indexOf(raw);
    b.dataset.at=n<0?5.5:n;b.dataset.name=NAME[raw]||raw;b.rest=rest}
   const key=b.rest.filter(v=>/^([A-Z]|Tab|Esc|F\d)$/.test(v)),count=b.rest.filter(v=>/^\d+$/.test(v)),say=b.rest.filter(v=>!key.includes(v)&&!count.includes(v));
   if(b.dataset.name==='Always sprint')say.push(b.getAttribute('aria-pressed')==='true'?'On':'Off');
   b.innerHTML=`${MainMenu.icon(b.dataset.name)}<span>${esc(b.dataset.name)}</span>${count.map(v=>`<u>${v}</u>`).join('')}${say.map(v=>`<em>${esc(v)}</em>`).join('')}${key.map(v=>`<kbd>${v}</kbd>`).join('')}`;
   b.dataset.seen=b.textContent;b.classList.toggle('less',b.dataset.at>LESS)
  }
  const all=[...box.querySelectorAll('button')].sort((a,b)=>a.dataset.at-b.dataset.at),at=document.activeElement;box.append(...all);
  all.find(b=>b.dataset.at>LESS)?.before(document.createElement('hr'));if(box.contains(at))at.focus({preventScroll:true})
 }
 function place(){
  const s=Dev.near(P.x,P.z),st=Stations.on&&!Stations.on.extra?Stations.on.n:'';
  return {street:st||(s.r&&s.r.d<45&&!/^unnamed/.test(s.r.n)?s.r.n:''),hood:s.h||''}
 }
 function open(){
  if(!menu||menu.open||document.querySelector('dialog[open],#wheel')||typeof Snapshot!=='undefined'&&Snapshot.on||Inp.free||UI.open||['card','talk'].some(k=>$(k).style.display!=='none')||performance.now()-held<300)return;
  // Lets go of every key and quiets the engine.
  dispatchEvent(new Event('blur'));Snd.ctx?.suspend?.();const at=place();
  menu.querySelector('h2').textContent=at.street||at.hood||'Philadelphia';menu.querySelector('h2+p').textContent=[at.street&&at.hood,DevUI.clock()].filter(Boolean).join(', ');
  paused=true;document.exitPointerLock?.();document.body.classList.add('paused');menu.showModal();tidy();menu.scrollTop=0;nav.querySelector('button').focus({preventScroll:true});opened=performance.now();CarRadio.pauseMenu(true);Tunes.mix();syncMenuMusic();return true
 }
 function shut(){paused=false;syncMenuMusic();CarRadio.pauseMenu(MainMenu.on);document.body.classList.remove('paused');Snd.ctx?.resume?.();dispatchEvent(new Event('focus'))}
 function volume(){if(Snd.master)Snd.master.gain.value=.8*set.volume;Driver.loud(set.volume);if(menuMusic)menuMusic.volume=.8*set.volume}
 /* The settings, for this menu and the main menu (main-menu.js). */
 const size=()=>document.documentElement.style.setProperty('--hud',set.size);size();
 function settings(){
  const e=document.createElement('div');e.className='sets';
  e.innerHTML=`<label>Volume<input type="range" min="0" max="1" step=".05" value="${set.volume}"></label><label>City sounds<input type="range" data-city min="0" max="1" step=".05" value="${set.city}"></label><div>Size of the display<span class="u-seg">${[['Small',.85],['Medium',1],['Large',1.2]].map(([n,v])=>`<button type="button" data-size="${v}" aria-pressed="${v===set.size}">${n}</button>`).join('')}</span></div><label>Show keys on screen<input class="u-tick" type="checkbox" ${set.hints?'checked':''}></label>`;
  e.onclick=v=>{const b=v.target.closest('button');if(!b)return;set.size=+b.dataset.size;size();store();for(const o of e.querySelectorAll('button'))o.setAttribute('aria-pressed',String(o===b))};
  e.querySelector('[type=range]').oninput=v=>{set.volume=+v.target.value;volume();store()};
  e.querySelector('[data-city]').oninput=v=>{set.city=+v.target.value;store()};
  e.querySelector('.u-tick').onchange=v=>{set.hints=v.target.checked;told={};store()};return e
 }
 const TOUCH=[['Left thumb','Walk, or steer: up is gas, down is the brake. Push it all the way to sprint'],['Right thumb','Look around'],['White button','What you can do right here'],['Big button','Your weapon: slide on it to aim. Boost in a car, super speed on board'],['Aim, Reload','With a gun in your hand'],['Dodge','Once somebody is after you'],['Menu','Map, phone, weapons, bag, skills and this page']];
 const list=()=>typeof Thumbs!=="undefined"&&Thumbs.on?`<section><h3>Touch</h3><dl>${TOUCH.map(([q,s])=>`<dt>${esc(q)}</dt><dd>${esc(s)}</dd>`).join('')}</dl></section>`:Object.keys(KEYS).map(k=>`<section><h3>${KEYS[k][0]}</h3><dl>${KEYS[k][1].filter(([q])=>k==='any'||!(k==='foot'&&/^(G|Esc)$/.test(q))).map(([q,s])=>`<dt>${caps(q)}</dt><dd>${esc(s)}</dd>`).join('')}</dl></section>`).join('');
 const press=name=>[...nav.querySelectorAll('button')].find(b=>{tidy();return b.dataset.name===name})?.click();
 function init(panel){
  nav=panel;menu=make('dialog','pause',`<div>${MainMenu.logo}<h2></h2><p></p></div><div class="more"><h3>Settings</h3><div class="sets"></div><div class="keys"></div></div>${MainMenu.hints('<button type="button">Back <kbd>Esc</kbd></button>')}`);menu.querySelector('footer button').onclick=()=>menu.close();menu.setAttribute('aria-label','Menu');
  menu.firstElementChild.append(nav);
  const back=document.createElement('button');back.textContent='Resume';nav.querySelector('section').prepend(back);
  const title=document.createElement('button');title.textContent='Main menu';title.onclick=()=>MainMenu.open();nav.querySelector('section').append(title);
  menu.querySelector('.keys').innerHTML=list();
  menu.querySelector('.sets').replaceWith(settings());
  // The other screens only open once this one is closed.
  nav.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(STAY.test(b.dataset.name))return setTimeout(tidy);menu.close()},true);
  // The Esc that let go of the mouse must not close the menu again.
  menu.addEventListener('cancel',e=>{if(performance.now()-opened<250)e.preventDefault()});
  menu.addEventListener('close',shut);
  // Escape is not a media activation gesture on every browser.
  menu.addEventListener('pointerdown',syncMenuMusic);
  menu.addEventListener('keydown',syncMenuMusic);
  document.addEventListener('visibilitychange',syncMenuMusic);
  addEventListener('pagehide',stopMenuMusic);
  menu.addEventListener('keydown',e=>{const d=e.code==='ArrowDown'?1:e.code==='ArrowUp'?-1:0,l=[...nav.querySelectorAll('button')],i=l.indexOf(document.activeElement);if(d&&i>=0){e.preventDefault();l[(i+d+l.length)%l.length].focus()}});
  addEventListener('keydown',e=>{if(e.code==='Escape'&&!e.repeat&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&open())e.preventDefault()},true);
  where=make('div','where','<b></b><span></span>');where.setAttribute('aria-live','off');
  look=make('div','look','<span></span><button type="button"><kbd>Esc</kbd>Menu</button>');look.querySelector('button').onclick=open;
  keys=make('div','keys')
 }
 /* ---- while playing ---- */
 const mode=()=>{const m=Rebuild.mode();return m==='freecam'?'fly':m==='aerial view'?'':m==='driving a train'?'cab':m==='driving'?Stunts.two(Driver.on)?'bike':'car':Hero.riding()?'ride':Guns.gun?'gun':Game.wpn>0?'hand':'foot'};
 const text=(e,v)=>{if(e.textContent!==v)e.textContent=v};
 /** Called every frame; most of it only looks a few times a second. */
 function tick(){
  // Not the frame's clock: a perk slows that one down.
  const now=performance.now();if(now<late)return;late=now+200;volume();
  const m=mode(),B=document.body.classList;B.toggle('driving',m==='car'||m==='bike');B.toggle('at-cab',m==='cab');
  if(m!==shown){
   shown=m;keys.classList.remove('on');hide=0;const k=KEYS[m];
   if(set.hints&&k&&(told[m]=(told[m]||0)+1)<4){keys.innerHTML=k[1].slice(0,k[2]).map(([q,s])=>`<span>${caps(q)}${esc(s)}</span>`).join('');keys.classList.add('on');hide=now+9000}
  }
  if(hide&&now>hide){hide=0;keys.classList.remove('on')}
  const free=!document.pointerLockElement&&!Inp.free&&!document.querySelector('dialog[open],#wheel');look.classList.toggle('on',free);
  const hp=$('hp');hp.classList.toggle('full',hp.getAttribute('aria-valuemax')-hp.getAttribute('aria-valuenow')<.5);
  const v=Rebuild.flight||P,at=[v.x.toFixed(0),v.z.toFixed(0),Stations.on&&Stations.on.n,m].join();
  if(at!==wasAt){wasAt=at;const s=Rebuild.flight?Dev.near(v.x,v.z):null,q=s?{street:s.r?.n||'',hood:s.h||''}:place();text(where.querySelector(':scope>b'),Hero.riding()?q.hood:q.street||q.hood);text(where.querySelector('span:not(#cash)'),q.street&&!Hero.riding()?q.hood:'')}
  // Cash and the goal come from js/ride.js, which has no place of its own for them.
  const own=$('ride');if(own)for(const id of['cash','goal','act']){const e=$(id);if(e&&own.contains(e))id==='cash'?where.prepend(e):document.body.append(e)}
 }
 /* ---- parts other files fill ---- */
 const tag=(t,c)=>t?`<i class="tag" style="--c:${c||'#59616b'}${/^#(e0b400|f5c800|63c23c)$/i.test(c)?';--on:#1b1c1e':''}">${esc(t)}</i>`:'';
 function board(id,d){
  let e=$(id);if(!e){if(!d)return;e=make('div',id);e.className='board'}
  const html=d?`<header>${tag(d.tag,d.tone)}<b>${esc(d.title)}</b></header>${d.sub?`<p>${esc(d.sub)}</p>`:''}${d.rows?.length?`<ol>${d.rows.map(r=>`<li class="${r.say==='boarding'?'now':''}">${tag(r.tag,r.tone)}<span>${esc(r.to)}</span><em>${esc(r.say)}</em></li>`).join('')}</ol>`:''}`:'';
  if(e.was!==html){e.was=html;e.innerHTML=html}e.style.display=d?'':'none'
 }
 function ask(e,t){
  if(e.was===t)return;e.was=t;let plain=true;
  e.innerHTML=Thumbs.words(t).split(/\s{4,}/).map(s=>{const m=/^(\S{1,5})\s+·\s+(.+)$/.exec(s);if(m)plain=false;return m?`<span><kbd>${esc(m[1])}</kbd>${esc(m[2])}</span>`:`<span>${esc(s)}</span>`}).join('');
  e.classList.toggle('plain',plain);e.style.display=t?'block':'none'
 }
 const line=more=>{const e=document.createElement('div');e.className='ask '+(more||'');e.style.display='none';document.body.append(e);return e};
 Loadout.hud=function(){
  const w=Game.arms()[Game.wpn],e=$('loadout');if(!w)return e.replaceChildren();
  const g=GUN[w],n=g&&Game.save.mag[w]||0,left=g&&Game.save.ammo[w]||0,wait=g&&Arms.rl>0&&Arms.rw===w;
  e.classList.toggle('empty',!!g&&!n&&!left);e.classList.toggle('low',!!g&&!wait&&n<=g.mag*.25);
  e.innerHTML=`<div><span>${esc(this.name(w))}</span>${wait?'<strong>Reloading</strong>':g?`<strong>${n}<small>${left}</small></strong>`:this.ammo(w)?`<strong>${this.ammo(w)}</strong>`:''}</div>${this.icon(w)}`
 };
 return {init,open,settings,keys:list,press,place,volume,syncMenuMusic,/** The mouse was let go for something else than the menu. */hold(){held=performance.now()},tick,board,ask,line,get soundVolume(){return .8*set.volume},/** How loud js/city-sound.js may be, 0 to 1. */get city(){return set.city},get paused(){return paused||MainMenu.on||(typeof LaunchIntro!=='undefined'&&LaunchIntro.on)},hint(t){text(look.firstChild,t)},load(k,t){$('bar').style.width=k*100+'%';if(t)$('lmsg').textContent=t}}
})();
