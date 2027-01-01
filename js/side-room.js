/* side-room.js: a closed room of a story on the 1:1 map, built with the first game's
   Inn and Rooms (inside85.js). As in the bank heists, the city is put away while you
   are in there (Depths.seal) and the room stands 40 m under City Hall, where
   coordinates are fine enough that nothing shakes.

   SideRoom.enter({id, n, sub, key, build(B), sky, start, style, in(), tick(dt), fall(why)})
     key is the place in quests.js you come back out at. fall() is running out of Health.
   SideRoom.leave(then)  out of the door, with a fade
   SideRoom.drop()       at once, without moving the player
   still() true keeps the player where they are, after() runs once the lights are set.
   Everything in Inn.th is on E, everything in Inn.box stops people and bullets. */
'use strict';
const SideRoom=(()=>{
 const P=Game.P,K=FriendKit;let cur=null,solid=[],music=0,busy=false,drawn=0;
 const under={
  move(dx,dz){const q={x:P.x+dx,z:P.z+dz,y:P.y+.5};collide(q,.32);const y=Inn.floor(q.x,q.z,P.y);if(Math.abs(y-P.y)>.62)return false;P.x=q.x;P.z=q.z;P.y=y;return true},
  footing:(x,z,y)=>({x,y:Inn.floor(x,z,y),z,level:0}),sample:(x,z,l)=>l?null:Inn.floor(x,z,P.y+1),surface:(x,z)=>Inn.floor(x,z,P.y+1),
  deckAt:()=>null,settle(){},indoors:()=>false,ground:(x,z,y)=>({h:Inn.floor(x,z,y),level:0,deck:false})
 };
 const top=b=>IY+(b.y1??(b.low?1.25:6.4));
 function solids(){
  for(const b of Inn.box)if(!solid.some(s=>s[1]===b)){const o=addCol(b.x,b.z,b.w,b.d,Math.atan2(b.s,b.c),b.tag==='prop'||b.low?'prop':'wall');o.y0=IY+(b.y0??-1)-.05;o.y1=top(b);solid.push([o,b])}
  for(const [o,b] of solid)o.y1=b.off?-1e6:top(b)
 }
 const free=()=>!(busy||cur||UI.fading||Miss.on||K.fight||Bosses.on||Events.fight||Combat.on||Depths.on||MiniHost.on||Driver.on||Story.frozen());
 function enter(o){
  if(Police.n){UI.toast('Not with company','Lose the police first.',2.4);return false}
  if(!free()){UI.toast('Not right now','Finish what you’re doing first.',2.4);return false}
  busy=true;UI.fade(()=>{busy=false;begin(o)},`<small>${esc(o.sub||'')}</small>${esc(o.n)}`,.5);return true
 }
 function begin(o){
  cur=o;if(Snapshot.on)Snapshot.stop();Depths.guest=seat;Depths.seal(under,()=>cur?.fall?.());
  INN[o.id]={n:o.n,hood:o.sub||'',aim:o.aim||'',extra:1,sky:o.sky||1.1,hue:o.hue,hue2:o.hue2,build:o.build};Object.defineProperty(INN,o.id,{enumerable:false});
  Inn.k=o.id;Inn.on=true;Inn.deck=0;Inn.task=null;s85().inn[o.id]??={n:0};Inn.make(o.id);W.scene.add(Inn.G);Gfx.adopt(Inn.G);solids();
  const s=o.start||[0,-1.8,0];Object.assign(P,{x:IX+s[0],y:IY,z:s[1],yaw:s[2],pitch:0,vy:0,kx:0,kz:0});K.trail.length=0;for(const m of Mates.a)m.fresh=1;
  tune(o.style||'menu');Inn.tell();o.in?.()
 }
 function tune(style){clearInterval(music);music=0;if(!Snd.ctx)return;Snd.style=style;Snd.combat=false;Snd.next=Snd.ctx.currentTime+.1;music=setInterval(()=>{if(!document.hidden&&!Hud.paused&&Snd.ctx&&!cur?.hush)Snd.seq()},40)}
 function drop(){
  const o=cur;if(!o)return;cur=null;if(Combat.on)Combat.end(true);o.out?.();
  for(const [c] of solid)rmCol(c);solid=[];Inn.clear();Inn.on=false;Inn.task=null;W.hemi.groundColor.set('#6d5f50');W.pl.forEach(l=>l.color.set('#ffe2b8'));
  clearInterval(music);music=0;Snd.combat=false;Depths.guest=null;Depths.unseal();UI.say('','')
 }
 function leave(then,words=''){
  if(!cur||busy||UI.fading)return;busy=true;const key=cur.key;
  UI.fade(async()=>{try{drop();await Quests.go(key)}finally{busy=false}then?.()},words,.35)
 }
 /* Every frame in there, in place of the city's. */
 function frame(dt,f,r,fast){
  if(Game.dv){Game.dv=null;Game.dash=0}
  Quests.wear();Hero.begin();if(!UI.fading&&!cur.still?.())Hero.walk(dt,f,r,fast);Hero.end();
  Guns.update(dt,true);Ride.update(dt);Bosses.update(dt);if(!cur)return;
  if(!K.open()&&dt>0)K.world(()=>{Inn.update(dt);cur?.tick?.(dt)});if(!cur)return;
  solids();K.update(dt);if(!cur)return;Hero.camera(dt);Guns.show(dt);updateWorld(dt);Inn.after();cur.after?.();W.scene.fog.density=.0031;updateShadow(W.cam.position);renderFrame();
  if((drawn-=dt)<=0){drawn=.09;const c=$('mini-city');if(c)Inn.mini(c.getContext('2d'),360)}
 }
 const seat={frame,drop};
 K.uses.push(add=>{
  if(!cur||busy||UI.fading)return;
  for(const t of Inn.th)if(!t.off?.())add(t.x,IY+(t.y||0),t.z,t.r,typeof t.t==='function'?t.t():t.t,()=>{if(cur)K.world(t.f)})
 });
 // What the first game's rooms call.
 Inn.leave=cb=>leave(cb);Inn.out=()=>drop();
 return{enter,begin,leave,drop,free,tune,get on(){return cur}}
})();

/* The three side stories each put {init, update} in `parts`. */
const SideStories = {
  parts: [],
  init() { for (const p of this.parts) p.init?.(); },
  update(dt) { for (const p of this.parts) p.update?.(dt); }
};
