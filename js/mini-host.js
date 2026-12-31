/* mini-host.js: the first game's minigames on the 1:1 map.

   Mini.run(id, name, done) works as it always did: the card with the rules, the
   game, the result, then done(stars), or done(null) when the player left. All of
   it (js/mini.js, mini3d.js, beat.js, games6.js, games7.js) is unchanged. This
   file is what stands round it: while MiniHost.on, the city stands still and
   doesn't hear a key, the mouse and keyboard belong to the game, and a 3D game
   gets the scene to itself. When done is called the player is back on the
   street, exactly where they stood.

   The empty <dialog id="mini-host" open> is how every other file already knows
   that something is open. rebuild.js asks MiniHost.frame() first each frame. */
'use strict';
const MiniHost=(()=>{
 let on=false,auto=false,was=null,hidden=null,last=0,drawn=0,box=null,music=0,keep=null;
 const mini=()=>Game.mode==='mini'&&!!Mini.cur,playing=()=>mini()&&!UI.open;
 /* ---- input ---- */
 const M=Inp.mini??={x:640,y:360,down:false,hit:false,rhit:false,moved:false,dx:0,dy:0,key:k=>Inp.k.has(k),tap:k=>Inp.t.has(k)};
 Inp.cv??=$('gl');
 function spot(e){const w=innerWidth,h=innerHeight,k=Math.min(w/VW,h/VH);M.x=(e.clientX-(w-VW*k)/2)/k;M.y=(e.clientY-(h-VH*k)/2)/k}
 const free=()=>{Inp.k.clear();Inp.flush();Inp.down=M.down=Inp.rdown=false;Inp.stick.x=Inp.stick.y=0;stick=null;$('stick').style.display='none'};
 const button=e=>!!e.target.closest?.('button,#card,input');
 let stick=null,look=null;
 function lock(){if(Inp.touch||Inp.locked||!mini()||!Mini.wantsLock())return;try{Inp.cv.requestPointerLock()?.catch?.(()=>{})}catch(e){}}
 function listen(){
  const at=(t,f,o)=>addEventListener(t,e=>{if(on)f(e)},o);
  at('keydown',e=>{
   if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&e.target.type!=='range')return;
   if(e.code==='Escape'){e.preventDefault();if(e.repeat)return;if(playing())Mini.quit();else if(performance.now()-held>300)document.querySelector('#card #qk,#card #mno')?.click();return}
   if(!playing()||e.metaKey||e.ctrlKey&&e.key!=='Control')return;
   const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright','tab'].includes(k))e.preventDefault();
   if(!e.repeat){Inp.t.add(k);Inp.k.add(k)}
  });
  at('keyup',e=>{const k=e.key.toLowerCase();Inp.k.delete(k)});
  at('mousemove',e=>{if(Inp.touch)return;if(!Inp.locked)spot(e);M.moved=true;if(Inp.locked){const c=n=>clamp(n||0,-160,160);Inp.dx+=c(e.movementX);Inp.dy+=c(e.movementY)}});
  at('mousedown',e=>{if(Inp.touch||!playing()||button(e))return;if(e.button===2){M.rhit=Inp.rhit=Inp.rdown=true;return}spot(e);lock();Inp.down=M.down=Inp.hit=M.hit=true});
  at('mouseup',e=>{if(e.button===2)Inp.rdown=false;else Inp.down=M.down=false});
  at('contextmenu',e=>e.preventDefault());
  at('wheel',e=>{if(playing())Inp.wheel+=Math.sign(e.deltaY)},{passive:true});
  // One finger is the mouse. In a game that looks around, the left thumb steers and the right one looks.
  at('touchstart',e=>{Inp.touch=true;if(!playing()||Mini.cur.pulse)return;for(const t of e.changedTouches){if(button(t))continue;
   if(Mini.cur.touch){spot(t);Mini.cur.touch(Mini.S,t.identifier,M.x,M.y,1)}else if(!Mini.D.lock){spot(t);M.down=M.hit=Inp.down=true}
   else if(t.clientX<innerWidth*.4){stick={id:t.identifier,x:t.clientX,y:t.clientY};$('stick').style.cssText=`display:block;z-index:6;left:${t.clientX}px;top:${t.clientY}px`}
   else look={id:t.identifier,x:t.clientX,y:t.clientY,m:0}}},{passive:true});
  at('touchmove',e=>{if(!playing())return;for(const t of e.changedTouches){
   if(!Mini.D.lock){spot(t);M.moved=true}
   else if(stick?.id===t.identifier){const x=t.clientX-stick.x,y=t.clientY-stick.y,k=Math.min(1,50/(Math.hypot(x,y)||1));Inp.stick.x=x*k/50;Inp.stick.y=y*k/50;$('knob').style.transform=`translate(${x*k}px,${y*k}px)`}
   else if(look?.id===t.identifier){const x=t.clientX-look.x,y=t.clientY-look.y;Inp.dx+=x*2.4;Inp.dy+=y*2;look.m+=Math.abs(x)+Math.abs(y);look.x=t.clientX;look.y=t.clientY}}},{passive:true});
  const up=e=>{for(const t of e.changedTouches){if(mini()&&!Mini.cur.pulse)Mini.cur.touch?.(Mini.S,t.identifier,0,0,0);Inp.down=M.down=false;if(stick?.id===t.identifier){stick=null;Inp.stick.x=Inp.stick.y=0;$('stick').style.display='none'}if(look?.id===t.identifier){if(look.m<12)M.hit=Inp.hit=true;look=null}}};
  at('touchend',up);at('touchcancel',up);
  const away=()=>{if(!on)return;const p=playing();free();if(p)Mini.quit()};
  addEventListener('blur',away);document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
  // The city's own listener would open its menu when the mouse comes loose.
  document.addEventListener('pointerlockchange',e=>{
   if(!on)return;e.stopImmediatePropagation();const had=Inp.locked;Inp.locked=document.pointerLockElement===Inp.cv;
   // The street may have asked for the mouse just before a card came up.
   if(document.pointerLockElement&&!(playing()&&Mini.wantsLock())){document.exitPointerLock();return}
   if(had&&!Inp.locked&&playing()&&Mini.wantsLock()){held=performance.now();Mini.quit()}
  },true)
 }
 let held=-1e3;
 /* ---- in and out ---- */
 function enter(){
  // Every key and the trigger are let go of first.
  dispatchEvent(new Event('blur'));Hud.hold();on=true;auto=false;held=performance.now();last=0;drawn=0;
  if(!box){box=document.createElement('dialog');box.id='mini-host';document.body.append(box)}box.setAttribute('open','');
  was={lock:Inp.lock,play:Game.playing,unlock:Game.unlock,hand:Game.hand.visible,pl:W.pl.map(l=>[l.intensity,...l.position.toArray()]),spot:[W.spot.intensity,...W.spot.position.toArray()],day:W.day,weather:W.weather,ug:W.ug,rain:W.noRain};
  Inp.lock=lock;Game.playing=()=>false;Game.unlock=()=>{if(document.pointerLockElement)document.exitPointerLock();Inp.locked=false};
  Inp.locked=!!document.pointerLockElement;Game.unlock();document.body.classList.add('minigame');size()
 }
 function leave(){
  if(!on)return;tune(0);bare(false);free();on=false;box.removeAttribute('open');document.body.classList.remove('minigame');
  Inp.lock=was.lock;Game.playing=was.play;Game.unlock=was.unlock;Game.hand.visible=was.hand;Inp.locked=false;Inp.free=0;
  W.pl.forEach((l,i)=>{l.intensity=was.pl[i][0];l.position.set(...was.pl[i].slice(1))});W.spot.intensity=was.spot[0];W.spot.position.set(...was.spot.slice(1));
  Object.assign(W,{day:was.day,weather:was.weather,ug:was.ug,noRain:was.rain,forceUG:undefined});
  const c=W.cam;c.removeFromParent();W.scene.add(c);c.fov=72;c.rotation.z=0;c.updateProjectionMatrix();c.updateMatrixWorld();
  Game.mode='street';$('mini').style.display=$('hud').style.display='none';dispatchEvent(new Event('focus'));Rebuild.grab()
 }
 /* The city, its trains and its people step aside for a 3D set; the sky and the lights stay. */
 function bare(v){
  if(v===!!hidden)return;
  if(!v){for(const o of hidden)o.visible=true;hidden=null;return}
  keep=new Set([W.cam,W.sky,W.sunL,W.sunL.target,...W.pl,W.spot,W.spot.target,W.hemi,W.rain]);
  hidden=W.scene.children.filter(o=>o.visible&&!keep.has(o)&&!o.isLight);for(const o of hidden)o.visible=false
 }
 /* The first game's own music, only while a game is on. Rhythm games bring theirs. */
 function tune(v){
  clearInterval(music);music=0;if(!v||!Snd.ctx)return;
  Snd.style='hub';Snd.combat=false;Snd.next=Snd.ctx.currentTime+.1;music=setInterval(()=>{if(playing())Snd.seq()},40)
 }
 function size(){const c=$('mini'),k=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(innerWidth*k)||c.height!==Math.round(innerHeight*k)){c.width=Math.round(innerWidth*k);c.height=Math.round(innerHeight*k)}}
 addEventListener('resize',()=>{if(on)size()});
 /* The rowhouse and tower fronts behind some sets are the first game's own material. */
 function props(){if(!M2.fac){M2.fac=facadeMat(true);M2.sky=facadeMat(false)}if(!MUR.length)buildMurals()}
 if(!Live.want){
 const run=Mini.run,begin=Mini.begin,stop=Mini.stop,finish=Mini.finish,card=UI.card;
 Mini.run=function(id,name,done){
  if(!this.games[id])throw Error('No such minigame: '+id);
  if(!on)enter();auto=false;
  // "Play again" comes through here a second time with the same done.
  const f=done.host?done:st=>{leave();done(st)};f.host=1;run.call(this,id,name,f)
 };
 Mini.begin=function(){props();if(this.D.three)bare(true);Snd.init();begin.call(this);tune(1);free();size();if(this.D.lock)lock()};
 Mini.stop=function(){stop.call(this);bare(false);tune(0);$('hud').style.display='none';W.pl.forEach(l=>{l.intensity=0});W.spot.intensity=0};
 // levels.js would pay for every stamp again each session. XP here is Skills' business.
 Mini.finish=function(){const l=JSON.stringify(Game.save.levels);finish.call(this);Game.save.levels=JSON.parse(l)};
 /* Any other card of the first game stops the city too, until it is closed. The weapon wheel and the car radio look after themselves. */
 UI.card=function(html,...more){
  if(html&&!on&&!/id="(wheel|cr-menu)"/.test(html)){enter();auto=true}
  card.call(this,html,...more);if(!html&&on&&auto)leave()
 };
 // Ported code calls this after a game; there is nothing left to do here.
 Game.afterMini=()=>{};
 }
 /* True: this frame was the game's. */
 function frame(){
  if(!on)return false;
  const now=performance.now(),dt=last?clamp((now-last)/1000,0,.05):0;last=now;
  if(UI.sayT>0&&(UI.sayT-=dt)<=0)UI.say();
  if(mini()){
   M.dx=Inp.dx;M.dy=Inp.dy;if(!UI.open)Mini.update(dt);if(!on)return true;Inp.flush();
   if(mini()&&Mini.cur.three||W.miniScene){updateWorld(dt*.25);updateShadow(W.cam.position);renderFrame()}
  }else if(now-drawn>250){drawn=now;renderFrame()} // a still picture behind the card
  return true
 }
 if(!Live.want)listen();
 return {frame,leave,get on(){return on}}
})();
