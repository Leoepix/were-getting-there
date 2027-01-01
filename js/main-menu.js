/* main-menu.js: the menu before the game starts, the loading screen in front of
   it and the icons it shares with the Esc menu. Looks: css/main-menu.css.
   MainMenu.boot(go) opens it once the city has loaded, go() starts the game.
   It opens when the address is bare or has only the options in OPEN, so a link
   to a place, and the scripts in raw/rig, go straight to the street.
   Behind it is the city itself, drawn a few times a second and blurred. */
'use strict';
const MainMenu=(()=>{
 const P=Game.P,OPEN=['menu','trains','nosuburbs'],AGAIN='phl-new-game',DUSK=.76,EVERY=70;
 const d=document.createElement('dialog');d.id='title';d.setAttribute('aria-label','Main menu');
 const q=s=>d.querySelector(s);
 /* One line each, on a 24 by 24 sheet. */
 const ICON={
  play:'M7 4.5v15l12-7.5z',plus:'M12 5v14M5 12h14',map:'M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5zM9 4v13.5M15 6.5V20',
  sliders:'M5 4v6M5 14v6M12 4v3M12 11v9M19 4v9M19 17v3M3 12h4M10 9h4M17 15h4',keys:'M3 6.5h18v11H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8',
  info:'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 7.6h.01',phone:'M7.5 3h9v18h-9zM11 18h2',star:'M12 3.8l2.5 5.3 5.7.7-4.2 4 1.1 5.8L12 16.7l-5.1 2.9L8 13.8l-4.2-4 5.7-.7z',
  bag:'M5 8h14l1 12H4zM8.5 8V7a3.5 3.5 0 017 0v1',flag:'M6 21V4h12l-2.5 4L18 12H6',disk:'M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6',shirt:'M8 4l-5 3.5L5 11l2-1v10h10V10l2 1 2-3.5L16 4c-1 2.4-7 2.4-8 0z',
  run:'M4 7h9M2 12h9M4 17h9M14 6l6 6-6 6',camera:'M4 7h4l1.5-2.5h5L16 7h4v12H4zM12 16a3.3 3.3 0 100-6.6 3.3 3.3 0 000 6.6z',target:'M12 20a8 8 0 100-16 8 8 0 000 16zM12 2v5M12 17v5M2 12h5M17 12h5',
  note:'M4 4h16v12h-9l-5 4v-4H4zM12 7.5v3.5M12 13.4h.01',bolt:'M13 3L5 13.5h6L10 21l8-10.5h-6z',home:'M4 11l8-7 8 7M6 9.5V20h12V9.5',dot:'M12 15a3 3 0 100-6 3 3 0 000 6z'};
 const OF={Resume:'play','City map':'map',Phone:'phone',Skills:'star',Inventory:'bag',Quests:'flag','Saved game':'disk',Outfit:'shirt','Always sprint':'run',Freecam:'camera','Practice targets':'target','Report a problem':'note',Attachments:'sliders','Random events':'bolt','Neighborhood stars':'star','Stamp boost':'bolt','Main menu':'home'};
 const draw=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]||ICON.dot}"/></svg>`,icon=name=>draw(OF[name]);
 const logo='<div class="logo" role="img" aria-label="We’re Getting There"><span>We’re</span><span>Getting</span><span>There</span></div>';
 const hints=more=>`<footer class="m-hints">${more}</footer>`;
 let on=false,go=null,first=true,row='',day=0,late=0,sea=null,eye=null,bye=0;
 const saved=()=>Ride.when>0||!first;
 const rows=()=>[saved()&&['continue','Continue','play'],['new','New game','plus'],saved()&&['map','Map','map'],['settings','Settings','sliders'],['controls','Controls','keys'],['credits','Credits','info']].filter(Boolean);
 const since=t=>{const a=new Date(t),b=new Date(),h=a.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});return 'Saved '+(a.toDateString()===b.toDateString()?'today at '+h:a.toLocaleDateString([],{month:'long',day:'numeric'})+' at '+h)};
 const played=s=>{const m=Math.floor(s/60);return m<1?'Just started':(m>59?Math.floor(m/60)+' h ':'')+m%60+' min played'};
 const facts=a=>`<ul>${a.filter(Boolean).map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`;
 /* What stands on the right for each row. */
 const PANEL={
  continue(){
   const s=Game.save,at=Hud.place(),n=Object.keys(s.stamps||{}).length;
   return `<h2>${esc(at.street||at.hood||'Philadelphia')}</h2>`+facts([at.street&&at.hood,'Level '+Skills.me(),`${n} of ${HUBS.length} stamps`,$n(Ride.cash),played(s.stats.time||0),Ride.when&&since(Ride.when)])
  },
  new(){
   return saved()?'<h2>Start over?</h2><p>This erases your saved game: cash, stamps, skills and quests. Your outfit and settings stay.</p><div class="acts"><button type="button" data-do="keep">Keep my game</button><button type="button" data-do="wipe">Erase it and start over</button></div>'
    :'<h2>New game</h2><p>It starts at 69th Street, in front of the Tower Theater.</p>'
  },
  map:()=>'<h2>Map</h2><p>Pick a street or a station to start from there.</p>',
  settings:()=>'<h2>Settings</h2><div class="sets"></div>',
  controls:()=>`<h2>Controls</h2><div class="keys">${Hud.keys()}</div>`,
  credits:()=>`<h2>Credits</h2><div class="fine">${$('fine').innerHTML.split(/(?<=\.) (?=Musicians|Streets|Terrain)/).map(t=>`<p>${t}</p>`).join('')}</div>`
 };
 const hold=()=>q('.side'),left=()=>[...q('nav').children],inside=()=>hold().contains(document.activeElement);
 function pick(k){
  if(k===row)return;row=k;
  for(const b of left())b.setAttribute('aria-current',String(b.dataset.row===k));
  const s=hold();s.className='side '+k;s.innerHTML=PANEL[k]();s.querySelector('.sets')?.replaceWith(Hud.settings());s.scrollTop=0;
  s.classList.remove('in');void s.offsetWidth;s.classList.add('in')
 }
 function enter(k){
  pick(k);Snd.play('sel');
  if(k==='continue'||k==='new'&&!saved())return begin();
  if(k==='map')return map();
  into()
 }
 const into=()=>(hold().querySelector('button,input')||hold()).focus();
 function back(){if(!inside())return false;left().find(b=>b.dataset.row===row)?.focus();return true}
 const tell=()=>q('[data-do=back]').disabled=!inside();
 /* Somewhere picked on the map: that is where the game starts. */
 function map(){
  const m=$('phl-atlas'),was=[P.x,P.z].join();
  m.addEventListener('close',()=>{if(!on)return;if([P.x,P.z].join()!==was)begin();else left().find(b=>b.dataset.row==='map')?.focus()},{once:true});
  Hud.press('City map')
 }
 function wipe(){try{sessionStorage.setItem(AGAIN,'1')}catch(e){}Ride.fresh()}
 /* ---- the city behind it ---- */
 function frame(now){
  if(now-late<EVERY)return;const dt=Math.min(.2,(now-late)/1000);late=now;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,c=W.cam;eye.t+=still?0:dt;
  c.position.copy(eye.at);c.rotation.set(eye.pitch,eye.yaw+Math.sin(eye.t*.05)*1.2,0,'YXZ');
  updateWorld(dt);updateShadow(c.position);renderFrame();
  // Straight after drawing, while the picture is still there to copy.
  sea.drawImage(W.r.domElement,0,0,sea.canvas.width,sea.canvas.height)
 }
 function play(){
  if(!on)return;Snd.init();clearInterval(Snd.timer);Hud.volume();Hud.syncMenuMusic()
 }
 function open(then){
  if(on)return;clearTimeout(bye);d.close();go=then||null;if(!then)Ride.store();on=true;document.exitPointerLock?.();
  const c=W.cam.getWorldPosition(new THREE.Vector3());
  // From above the street when the game has just loaded, else from where the player looks.
  eye=then?{at:c.set(P.x,P.y+9,P.z),yaw:P.yaw,pitch:-.12,t:0}:{at:c,yaw:(Rebuild.flight||P).yaw,pitch:-.05,t:0};
  day=W.day;if(then)W.day=DUSK;late=0;row='';
  q('nav').innerHTML=rows().map(([k,n,i])=>`<button type="button" data-row="${k}">${draw(i)}<span>${n}</span></button>`).join('');
  d.classList.remove('off');d.showModal();const b=left()[0];pick(b.dataset.row);b.focus({preventScroll:true});tell();CarRadio.pauseMenu(true);Tunes.mix();Hud.syncMenuMusic();
  setTimeout(()=>on&&dispatchEvent(new Event('blur')),60)
 }
 function begin(){
  if(!on)return;on=false;Hud.syncMenuMusic();CarRadio.pauseMenu(false);
  Snd.init();clearInterval(Snd.timer);Snd.play('chime');first=false;if(go)W.day=day;const f=go;go=null;dispatchEvent(new Event('focus'));
  d.classList.add('off');bye=setTimeout(()=>d.close(),450);f?.()
 }
 function wantsMenu(){
  let again=false;try{again=sessionStorage.getItem(AGAIN)==='1'}catch(e){}
  const a=new URLSearchParams(location.search),bare=[...a.keys()].every(k=>OPEN.includes(k));
  return !again&&bare&&(!navigator.webdriver||a.has('menu'))
 }
 // Start the launch film while the map loads, but only for normal launches.
 function prepare(){if(wantsMenu())LaunchIntro.play()}
 function boot(f){
  const show=wantsMenu();try{sessionStorage.removeItem(AGAIN)}catch(e){}
  if(!show){first=false;return f()}
  LaunchIntro.play(()=>open(f))
 }
 /* ---- once, as the page loads ---- */
 d.innerHTML=`<canvas width="256" height="144" aria-hidden="true"></canvas><div class="col">${logo}<nav></nav></div><section class="side" tabindex="-1"></section>${hints('<button type="button" data-do="select">Select <kbd>Enter</kbd></button><button type="button" data-do="back">Back <kbd>Esc</kbd></button>')}`;
 document.body.append(d);sea=q('canvas').getContext('2d');$('menu').querySelector('.title').insertAdjacentHTML('afterbegin',logo);
 d.addEventListener('cancel',e=>{e.preventDefault();back()});
 d.addEventListener('focusin',e=>{const k=e.target.dataset.row;if(k)pick(k);tell()});
 d.addEventListener('pointerdown',play);
 d.addEventListener('click',e=>{
  play();const b=e.target.closest('button');if(!b||!on)return;if(b.dataset.row)return enter(b.dataset.row);
  const k=b.dataset.do;if(k==='select')enter(row);if(k==='back'||k==='keep')back();if(k==='wipe')wipe()
 });
 d.addEventListener('keydown',e=>{
  // The game's own keys wait until it has started.
  e.stopPropagation();play();const l=inside()?[...hold().querySelectorAll('.acts button')]:left(),i=l.indexOf(document.activeElement),s={ArrowDown:1,ArrowUp:-1}[e.code];
  if(s&&i>=0){e.preventDefault();l[(i+s+l.length)%l.length].focus()}
  else if(s&&hold().classList.contains('controls')){e.preventDefault();hold().scrollBy(0,s*60)}
  else if(e.code==='ArrowRight'&&!inside()){e.preventDefault();into()}
  else if(e.code==='ArrowLeft'&&inside()&&e.target.type!=='range'){e.preventDefault();back()}
 });
 return {prepare,boot,open,frame,icon,logo,hints,get on(){return on}}
})();
