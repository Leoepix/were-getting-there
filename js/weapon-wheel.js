/* weapon-wheel.js: how the wheel of loadout.js is picked from on the 1:1 map.
   The mouse stays captured while it is open. A dot on the wheel follows the
   mouse and whatever is nearest is chosen, so there are no gaps to miss and
   nothing to capture again afterwards. Press Z, point, click; or hold Z, point
   and let go. Without a captured mouse the ordinary cursor does the same. */
'use strict';
Loadout.open=function(){
 if(!Game.playing()||UI.fading||Game.cam||Game.veh||UI.open||$('wheel'))return;
 const list=Game.arms(),n=list.length,split=n>18,outer=split?Math.max(16,Math.round(n*.62)):n,size=split?Math.min(13,84*Math.sin(Math.PI/outer)):Math.min(16,76*Math.sin(Math.PI/n)),opened=performance.now();
 const spots=list.map((w,i)=>{const inner=i>=outer,r=inner?26:split?42:39,a=2*Math.PI*(inner?(i-outer)/(n-outer):i/outer);return[50+r*Math.sin(a),50-r*Math.cos(a)]});
 let at=Math.max(0,Game.wpn),x=50,y=50,aimed=false;
 // Opening a card normally lets go of the mouse.
 const unlock=Game.unlock;Game.unlock=()=>{};
 try{UI.card(`<div id="wheel" role="group" aria-label="Weapons">${list.map((w,i)=>`<button aria-label="${this.name(w)}" style="width:${size}%;left:${spots[i][0]}%;top:${spots[i][1]}%">${this.icon(w)}<small>${Guns.digit(w)}</small></button>`).join('')}<div id="choice" class="${split?'compact':''}"></div><i id="wheel-dot"></i></div><button id="stow">Cancel <kbd>Z</kbd></button>`)}
 finally{Game.unlock=unlock}
 const wheel=$('wheel'),dot=$('wheel-dot'),buttons=[...wheel.querySelectorAll('button')],locked=()=>!!document.pointerLockElement;
 wheel.classList.toggle('held',locked());
 const show=i=>{
  at=i;const w=list[i];buttons.forEach((b,j)=>b.classList.toggle('selected',j===i));
  $('choice').innerHTML=`<small>${i===Game.wpn?'Equipped':'Equip'}</small>${this.icon(w)}<strong>${this.name(w)}</strong><b>${this.ammo(w)}</b>`
 };
 const point=()=>{
  dot.style.left=x+'%';dot.style.top=y+'%';dot.style.opacity=Math.hypot(x-50,y-50)<5?0:1;if(Math.hypot(x-50,y-50)<(split?15:20))return;
  aimed=true;let best=0,near=1e9;spots.forEach(([a,b],i)=>{const d=Math.hypot(a-x,b-y);if(d<near){near=d;best=i}});if(best!==at)show(best)
 };
 const real=e=>{const r=wheel.getBoundingClientRect();x=(e.clientX-r.left)/r.width*100;y=(e.clientY-r.top)/r.height*100;point()};
 const events={
  mousemove(e){
   if(!locked())return real(e);
   const r=wheel.getBoundingClientRect();x+=clamp(e.movementX,-160,160)/r.width*110;y+=clamp(e.movementY,-160,160)/r.height*110;
   const d=Math.hypot(x-50,y-50);if(d>46){x=50+(x-50)*46/d;y=50+(y-50)*46/d}point()
  },
  // Touch acts here, the mouse on mousedown: otherwise that would fire the new gun.
  pointerdown(e){if(e.pointerType==='mouse')return;if(e.target.closest?.('#stow'))return close();real(e);close(at)},
  mousedown(e){if(!locked()&&e.target.closest?.('#stow')||e.button)return close();if(!locked())real(e);close(at)},
  contextmenu(){},click(){},
  wheel(e){if(e.deltaY)show((at+Math.sign(e.deltaY)+n)%n)},
  keyup(e){if(e.code==='KeyZ'&&performance.now()-opened>260&&aimed)close(at)},
  // Esc gives the mouse back to the browser.
  pointerlockchange(){if(!locked()){Hud.hold();close()}}
 };
 const listen=(k,e)=>{if(!wheel.isConnected)return stop();if(k!=='keyup'&&k!=='pointerlockchange'){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}events[k](e)},bound=Object.keys(events).map(k=>[k,e=>listen(k,e)]);
 const stop=()=>{for(const [k,f] of bound)removeEventListener(k,f,true)};
 const close=i=>{stop();if(i!=null){Guns.equip(list[i]);Snd.play('ui')}UI.card(null)};
 for(const [k,f] of bound)addEventListener(k,f,{capture:true,passive:false});
 wheel.handleKey=k=>{
  if(k==='escape'||k==='z')close();else if(k==='enter'||k===' ')close(document.activeElement===$('stow')?null:at);
  // The same numbers as without the wheel: a kind of weapon each (guns.js).
  else if(/^[0-9]$/.test(k)){close();Guns.slot(+k)}
  else if(k.startsWith('arrow'))show((at+(['arrowup','arrowleft'].includes(k)?-1:1)+n)%n)
 };
 show(at);point()
};
