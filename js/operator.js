/* operator.js: the driver's seat of any train or trolley, and super speed, both
   brought over from the original game (cab.js, Game.drive).

   Metro.wheel() and Trains.wheel() hand over the train the player rides: a
   handle that says what is ahead and moves the train. This file has the pedals,
   the doors, the stops, the view from the cab and the panel. Buses have a
   wheel() with the same members.
   Super speed runs the clock of all trains 3.6 times as fast, as the original. */
'use strict';
const Operator=(()=>{
 const P=Game.P,FAST=3.6,MPH=CityScale.mph,limit=(v,a,b)=>Math.max(a,Math.min(b,v));
 let on=null,next=null,phase='run',timer=0,power=0,streak=0,horned=false,note='';
 let speed=1,held=false,latch=false,undo=false,pressed=0,aboard=false,since=0,rolled=0,still=0,seen=0,fov=72,panel,ask,shown='',asked='';
 const vehicle=()=>Trains.ride?Trains:Metro.ride?Metro:Buses.ride?Buses:null;
 /* ---- super speed: hold F, or tap it to keep it on ---- */
 function press(){pressed=performance.now();held=true;undo=latch;latch=false}
 function lift(){if(held&&!undo&&performance.now()-pressed<260&&Hero.riding())latch=true;held=false}
 // Don't outrun the city: wait while the land here is still loading.
 function loaded(){
  if(Rebuild.tiles.has(tkey(Math.floor(P.x/128),Math.floor(P.z/128))))return true;
  const id=Math.floor(P.x/1024)+'_'+Math.floor(P.z/1024);return !(Geography.available.has(id)||Suburbs.has(id))
 }
 /** Every frame, before the trains move. Returns how many times faster their clock runs. */
 function tick(real,keys,flying,loading,dt){
  if(on&&(flying||loading||!on.valid))leave();
  const r=!!Hero.riding()&&!flying;
  if(r!==aboard){aboard=r;since=0;Rebuild.controls()}
  if(!r)latch=held=false;else since+=real;
  if(!keys.has('KeyF'))held=false;
  speed=r?damp(speed,(held||latch)&&loaded()?FAST:1,5,real):1;if(Math.abs(speed-1)<.01)speed=1;
  if(r)rattle(dt*speed);
  show();return speed
 }
 let lastX=0,lastZ=0;
 function rattle(dt){
  const d=Math.hypot(P.x-lastX,P.z-lastZ);lastX=P.x;lastZ=P.z;if(d>40||!(dt>0))return;
  rolled+=d;if(rolled>14*speed&&d/dt>1){rolled=0;Snd.clack(.3+Math.min(1,d/dt/40))}
 }
 /* ---- the seat ---- */
 function take(){
  if(on||UI.fading)return false;const h=vehicle()?.wheel();if(!h)return false;
  on=h;power=0;streak=0;horned=false;still=0;const st=h.at();
  if(st){next=h.after(st);phase='dwell';timer=h.dwell}else{next=h.first();phase='run'}
  P.yaw=h.yaw;seen=0;P.pitch=-.04;Snd.play('sel');
  UI.toast('You have the controls','W for power, S to brake. Stop at the mark to open the doors. E hands the controls back.',6);
  if(!next&&phase==='run')turn();Rebuild.controls();return true
 }
 function leave(msg){
  if(!on)return;const h=on;on=null;h.release();P.pitch=-.04;Rebuild.controls();if(msg)UI.toast('The operator takes over',msg,2.6)
 }
 function key(code){
  if(!on){if(code!=='KeyE')return false;return take()}
  if(code==='KeyE'&&!UI.fading)leave('Thanks for the ride.');
  if(code==='KeyH')Snd.play('horn');
  return true
 }
 const pedal=k=>(k.has('KeyW')?1:0)-(k.has('KeyS')||k.has('Space')?1:0);
 /* ---- driving ---- */
 function turn(){
  const h=on;if(h.oneWay){leave('The route goes on beyond the map.');return}phase='turn';h.o.v=0;
  UI.fade(()=>{if(on!==h||!h.valid)return;h.turn();if(!h.at())h.halt(h.first());h.o.open=1;seen=0;next=h.after(h.at());phase='dwell';timer=h.dwell},'Last stop. The train changes ends.')
 }
 function update(dt,keys){
  if(!on||!(dt>0))return;const n=Math.ceil(dt/.05);power=pedal(keys);for(let i=0;i<n&&on;i++)step(dt/n)
 }
 // The most it may do here, so that it is slow enough for every curve, the end of the line and a train in front.
 function allowed(o,d,last){
  const b=on.brk,far=o.v*o.v/(2*b)+60;let v=Infinity;
  for(let m=0;m<far;m+=8)v=Math.min(v,Math.sqrt((on.limit(m)*1.12)**2+2*b*m));
  note='';const gap=on.ahead(far+60),w=Math.sqrt(2*b*gap);if(w<v){v=w;if(gap<far)note=on.name==='bus'?'Road blocked':'Train ahead'}
  return last?Math.min(v,Math.sqrt(Math.max(0,2*b*(d+2.5)))):v
 }
 function step(h){
  const o=on.o;
  if(phase==='dwell'){
   o.v=0;o.open=Math.min(1,o.open+h/1.3);timer-=h;
   if(timer<=0){if(next){phase='closing';Snd.play('close')}else turn()}
  }else if(phase==='closing'){
   o.open=Math.max(0,o.open-h/1.3);if(!o.open){on.halt(null);phase='run'}
  }else if(phase==='run'){
   const d=on.away(next),more=on.after(next),top=allowed(o,d,!more);
   if(power>0)o.v+=on.acc*h*(1-.6*Math.min(1,o.v/32));else if(power<0)o.v-=on.brk*h;else o.v-=(.03+o.v*.0025)*h;
   if(o.v>top)o.v=Math.max(top,o.v-3*h);o.v=Math.max(0,o.v);
   if(power>0&&o.v<1&&!horned){horned=true;Snd.play('horn')}if(o.v>6)horned=false;
   on.move(o.v*h);const e=on.away(next),miss=Math.abs(e);
   if(e<-7&&more){UI.toast('You ran through '+on.label(next),pick(['“YO! That was my STOP!”','Forty people just got out their phones to complain.','“Back door! BACK DOOR!”']),3);Snd.play('bad');streak=0;next=more}
   else if(o.v<.12&&miss<=5.5&&power<=0){
    streak=miss<1.2?streak+1:0;o.v=0;on.halt(next);phase='dwell';timer=on.dwell;next=more;Snd.play('open');Snd.play('chime');
    UI.toast(on.label(on.at()),miss<1.2?streak>1?`Perfect stop ×${streak}`:'Perfect stop, right on the mark':miss<3?'Good stop':'Close enough. Doors open',2.4)
   }
  }
 }
 /* ---- the view ---- */
 function camera(cam,dt){
  const o=on.o,k=Math.min(1,o.v/25),t=performance.now()/1000,turned=()=>Math.atan2(Math.sin(P.yaw-on.yaw),Math.cos(P.yaw-on.yaw));
  let a=limit(turned(),-2.4,2.4);still=Math.abs(a-seen)>.002?0:still+dt;if(still>1.5&&o.v>4)a=damp(a,0,.8,dt);seen=a;P.yaw=on.yaw+a;P.pitch=limit(P.pitch,-1,.8);
  if(Me.G)Me.G.visible=false;
  cam.position.set(P.x+Math.sin(t*2.3)*.005*k,P.y+on.eye+Math.sin(t*9.1)*.004*k,P.z);cam.rotation.set(P.pitch,P.yaw,0,'YXZ');
  fov=damp(fov,72+k*5+(speed-1)*4,6,dt);cam.fov=fov;cam.updateProjectionMatrix()
 }
 /* ---- on screen ---- */
 const metres=d=>(d<0?'−':'')+(Math.abs(d)<100?Math.abs(d).toFixed(0):Math.round(Math.abs(d)/10)*10)+' m';
 function show(){
  if(!panel){
   panel=$('cab');document.body.append(panel);panel.style.position='fixed';panel.style.zIndex=9;
   ask=document.createElement('div');ask.id='ride-ask';ask.style.cssText='position:fixed;z-index:1000;color:#fff;font:14px/1.3 system-ui;pointer-events:none;left:50%;bottom:16%;transform:translateX(-50%);background:#10252bdd;border-radius:9px;padding:9px 16px;display:none';document.body.append(ask)
  }
  let t='';
  if(on){
   const o=on.o,st=on.at(),mph=Math.round(o.v*MPH);let w='',name=next&&on.label(next)||'',far='';
   if(phase==='run'&&next){
    const d=on.away(next),safe=Math.sqrt(Math.max(0,2*on.brk*.9*d));far=metres(d);
    w=d<-1.2?'Past the mark: stop now':note&&o.v<1?note:o.v>safe*1.12?'Too fast: brake!':o.v>safe*.86?'Brake':note||(power>0?'Power':power<0?'Braking':o.v<.5&&d>5.5?'W to pull out':'Coasting')
   }else{name=st?on.label(st):name;far=phase==='closing'?'doors closing':'doors open';w='Hold on'}
   t=`<b>${mph}</b><i>mph</i><span><em>${esc(name)}</em>${far}</span><u class="${/^(Too|Past)/.test(w)?'bad':/^(Brake|Train|Road)/.test(w)?'mid':''}">${w}</u>`
  }
  if(speed>1.3)t+='<u class="mid">Super speed</u>';
  if(t!==shown){shown=t;panel.innerHTML=t;panel.style.display=t?'flex':'none'}
  const r=!on&&aboard&&Hero.riding(),q=!r||speed>1.3?'':(r.i===0||r.b&&Buses.front)?'E  ·  Drive this '+(r.b?'bus':Trains.ride?.q.mode==='T'?'trolley':'train')+'      F  ·  Super speed':r.b?since<9?'E rings for the next stop. Hold F for super speed. The driver’s seat is at the front.':'':since<9?'Hold F for super speed. The driver’s seat is in the first car.':'';
  if(q!==asked){asked=q;ask.textContent=q;ask.style.display=q?'block':'none'}
 }
 return {tick,update,camera,key,take,leave,press,lift,get on(){return on},get phase(){return phase},get next(){return next},get speed(){return speed},
  help:'W power · S or Space brake · Hold F super speed, tap to keep it · H horn · E hand back the controls',
  ride:'WASD walk · Hold F super speed, tap to keep it · E drive, from the front (on a bus further back it rings for the stop) · V view'}
})();
