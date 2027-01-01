/* dead-air.js: Chamounix Woods on the 1:1 map. Leor and the sound system stand on the
   grass by Chamounix Drive; the two boss fights are the first game's (guestFight.js,
   guestStage.js, guestModels.js, nightMusic.js), in a sealed room under the origin.
   This file says where it is, how you get in and out, and what you take home.

   Saved in Game.save.guest {checkpoint, wins, reward: 'crowd' or 'ice', gentle}.
     crowd  knocking somebody out gives 10 Health
     ice    three more of every food fits in the bag (Bag.room in bag.js)
   See docs/side-stories.md. */
'use strict';
const DeadAir=(()=>{
 const P=Game.P,K=FriendKit,F=GuestFight,S=()=>Game.save,Y=-40,HEAL=10,XP={set:150,win:450,again:60};
 Ride.FIELDS.guest=v=>({checkpoint:v?.checkpoint?1:0,wins:Math.max(0,Math.min(999,Math.round(+v?.wins||0))),reward:['crowd','ice'].includes(v?.reward)?v.reward:'',gentle:typeof v?.gentle==='boolean'?v.gentle:null});
 const st=()=>S().guest,NAME={crowd:'Crowd favorite',ice:'Backstage cooler'},TEXT={crowd:`Every knockout gives you ${HEAL} Health.`,ice:'Carry three more of every food.'};
 EN.guestLeor.hp=2600;EN.guestHeadliner.hp=3900;EN.guestEcho.hp=260;
 let walls=[],music=0,busy=false,drawn=0,held=false,god=0;
 /* ---- the room ---- */
 const fl=()=>Y,under={
  move(dx,dz){const q={x:P.x+dx,z:P.z+dz,y:P.y+.5};F.collide(q,.32);P.x=q.x;P.z=q.z;P.y=Y;return true},
  footing:(x,z)=>({x,y:Y,z,level:0}),sample:(x,z,l)=>l?null:Y,surface:fl,deckAt:()=>null,settle(){},indoors:()=>false,ground:()=>({h:Y,level:0,deck:false})
 };
 const on=()=>F.on;
 const begin=F.start;F.start=function(i){ // the first game's start, with its doors pointed at this room
  const g=W.group,t=Game.toStreet;W.group=W.scene;Game.toStreet=(x,z,a)=>Object.assign(P,{x,y:Y,z,yaw:a,pitch:0,vy:0,kx:0,kz:0});
  try{K.world(()=>begin.call(this,i))}finally{W.group=g;Game.toStreet=t}
  held=false;Hero.god=god;Hero.heal();K.trail.length=0;if(Me.G)Me.G.visible=true
 };
 function enter(index){
  if(Police.n){UI.toast('Not with company','Lose the police first.',2.4);return}
  if(busy||on()||SideRoom.on||!SideRoom.free()){UI.toast('Not right now','Finish what you’re doing first.',2.4);return}
  busy=true;UI.fade(()=>{busy=false;if(Snapshot.on)Snapshot.stop();god=Hero.god;
   Depths.guest=seat;Depths.seal(under,fall);for(const [x,z,w,d] of[[0,-16.84,17,.5],[0,16.84,17,.5],[-16.84,0,.5,17],[16.84,0,.5,17]]){const c=addCol(x,z,w,d,0,'wall');c.y0=Y-1;c.y1=Y+9;walls.push(c)}
   F.gentle=st().gentle;F.on=true;document.body.classList.add('guest-fight');const G=F.group=new T3.Group();G.position.set(0,Y,0);G.name='Dead Air';W.scene.add(G);
   F.pads=[];for(const [x,z,label,name] of[[-12,-9,'A','Lasers'],[12,-9,'B','Bass'],[0,12,'C','Echo']])F.pads.push({x,z,label,name,state:'idle'});
   F.stage=GuestStage.build(G,F.pads);F.headliner=GuestModels.make('cj');F.headliner.position.set(1.2,0,-13);F.ally=GuestModels.make('leor');F.ally.position.set(0,0,-13);G.add(F.headliner,F.ally);Gfx.adopt?.(G);
   clearInterval(music);if(Snd.ctx)music=setInterval(()=>{if(!document.hidden&&!Hud.paused&&Snd.ctx)Snd.seq()},40);
   F.start(index)
  },'<small>Chamounix Woods</small>Dead Air',.6)
 }
 function drop(){
  if(!on())return;F.on=held=false;NightMusic.stop();F.hideScare();Haz.clear();for(const f of Combat.foe||[])f.m.removeFromParent();Combat.foe=[];if(Combat.on)Combat.end(true);if(F.wave){disposeTree(F.wave.m);F.wave=null}
  disposeTree(F.group);F.group=F.stage=F.ally=F.headliner=F.lock=F.follow=null;$('boss').classList.remove('shielded');document.body.classList.remove('guest-fight','guest-break');
  for(const c of walls)rmCol(c);walls=[];clearInterval(music);music=0;Snd.combat=false;Game.down=Game.inv=0;Hero.god=god;Depths.guest=null;Depths.unseal();if(Me.G)Me.G.visible=true;UI.say()
 }
 function leave(then){if(!on()||busy||UI.fading)return;busy=true;UI.fade(async()=>{try{drop();await Quests.go('rave')}finally{busy=false}Hero.heal();then?.()},'Back in the woods',.4)}
 F.out=()=>leave();
 /* Out of Health: the same set again, or out. */
 function fall(){
  if(Game.down||busy||!on())return;Game.down=1;Hero.god=1;NightMusic.stop();F.hideScare();Snd.play('lose');Hero.heal();
  const tip=F.shield==='scream'?'Wait for red on an amber pad, dodge out, then return to fire it.':F.shield==='mix'?'Attack the copies on the pads. Cut the echo channel first to stop the second drop.':F.shield==='rescue'?'Run to Leor at the star on the map. She can get you back in the fight.':'Keep moving and dodge with X when the floor turns red.';
  K.card(`<h2>Signal lost</h2><p class="lead">${tip}</p><p>You keep your cash. Retry this set with full Health.</p>`,[[`Retry ${F.index?'CJ':'Leor'}`,()=>{if(!on())return;Combat.end(true);F.start(F.index)}],['Return to the woods',()=>leave()]])
 }
 F.win=function(){
  if(!this.on||Game.down)return;NightMusic.stop();this.hideScare();const q=st();
  if(!this.index){
   if(!q.checkpoint&&!q.wins)Skills.award(XP.set);q.checkpoint=1;Ride.store();this.headliner.visible=this.ally.visible=true;this.stage.update(this.time,1,this.pads,this.gentle);document.body.classList.add('guest-break');held=true;if(Me.G)Me.G.visible=false;UI.goal('<b>Checkpoint saved</b>');
   Talk.run('CJ',['Flew in from Cali to put Philly on to SoundCloud rap. No immigrants on my floor. Get ’em out.'],()=>Talk.run('Leor',['Cut the mic. Everybody stays. I’ll cover the stage. You take the floor.'],null,[['Take on CJ',()=>this.on&&this.start(1)],['Return to the woods',()=>leave()]]));return
  }
  q.checkpoint=0;q.wins++;const first=q.wins===1;Snd.play('crowd');Skills.award(first?XP.win:XP.again);
  leave(()=>{const receipt=NightRewards.rave();if(first&&S().track==='rave')S().track=null;Ride.store();if(!q.reward)reward(receipt);else UI.toast('Everybody stays',receipt+' '+NAME[q.reward]+' is still yours.',5)})
 };
 /* Every frame in there. */
 function frame(dt,f,r,fast){
  if(Game.dv){Game.dv=null;Game.dash=0}Quests.wear();Hero.begin();if(!UI.fading&&!held&&!Game.down)Hero.walk(dt,f,r,fast);Hero.end();P.y=Math.max(P.y,Y);
  Guns.update(dt,true);Ride.update(dt);Bosses.update(dt);if(!on())return;
  if(!K.open()&&dt>0)K.world(()=>F.update(dt));if(!on())return;K.update(dt);if(!on())return;Dungeon.lc=1;
  Hero.camera(dt);if(held){const d=Math.max(1.76,1.84/W.cam.aspect);W.cam.position.set(.6,Y+1.4,-13+d);W.cam.rotation.set(-.18,0,0,'YXZ');W.cam.fov=60;W.cam.updateProjectionMatrix()}
  Guns.show(dt);updateWorld(dt);F.lights();W.scene.fog.density=.0031;updateShadow(W.cam.position);renderFrame();
  if((drawn-=dt)<=0){drawn=.07;const c=$('mini-city')?.getContext('2d');if(c){c.save();c.setTransform(360/380,0,0,360/380,0,0);F.radar(c);c.restore()}}
 }
 const seat={frame,drop};
 K.uses.push(add=>{if(on()&&!busy&&!held)F.interact((x,z,r,label,fn)=>add(x,Y,z,r,label,()=>K.world(fn)))});
 /* ---- the clearing ---- */
 const status=()=>{const q=st();return q.wins?q.reward?NAME[q.reward]+': '+TEXT[q.reward]:'Meet Leor to pick your reward':q.checkpoint?'The headliner is next':'Follow the lights and meet Leor'};
 function setup(){
  const q=st(),again=q.checkpoint,gentle=q.gentle??matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go=i=>()=>{const b=$('guestGentle');q.gentle=b?b.checked:gentle;enter(i)};
  K.card(`<h2>Dead Air</h2><p class="lead">West Fairmount Park · 2:17 AM</p><p>The last bus has passed the same tree three times. Nobody on the floor can leave until you break the sound system.</p><p><b>Two boss fights.</b> Your Health refills for each set. The second set has its own checkpoint.</p><p class="perk">${NightRewards.preview('rave')}</p><p><kbd>X</kbd> dodges, <kbd>Space</kbd> jumps the sound waves, <kbd>E</kbd> uses a speaker.</p><label class="ck"><input id="guestGentle" type="checkbox"${gentle?' checked':''}> Reduce jumpscares and sudden sounds</label>`,
   [[again?'Continue at the headliner':'Take the mic',go(again?1:0)],...(again?[['Play both sets',go(0)]]:[]),['Stay outside']],true)
 }
 function reward(receipt=''){
  const choose=k=>()=>{st().reward=k;Hero.heal();Ride.store();Snd.play('win');UI.toast(NAME[k],TEXT[k],6);UI.say('Leor',k==='crowd'?'Hear that? That’s us. We’ve got your back now.':'I packed you the good cooler. See you at the next stop.')};
  Talk.run('Leor',[(receipt?receipt+' ':'')+'The bus finally made it past that tree. Pick a permanent perk for the road.'],null,[[`The crowd: knockouts give ${HEAL} Health`,choose('crowd')],['Leor: carry 3 more of every food',choose('ice')]])
 }
 function meet(){
  if(Miss.busy()||on())return;const q=st();if(q.wins&&!q.reward)return reward();
  Talk.run('Leor',[q.checkpoint?'The others got out. CJ’s still in there. I saved your spot by the speakers.':q.wins?'Everybody made it home. Want to hear the tape? It starts right before the screaming.':'My eyeliner’s running uphill. That’s new. Take this mic. If you hear my voice coming out of the trees, get it out of me. Promise?'],null,[[q.wins?'Replay the night':'Step onto the floor',setup],['Stay outside']])
 }
 let leor=null,dancers=null,kick=0,spot=null;
 function build(q){
  const G=new T3.Group(),s=spot=q.spot,lift=(x,z)=>{const p=L2W({x:s.x,z:s.z,ry:s.a},x,z-1.3),h=Rebuild.surface(p.x,p.z);return Number.isFinite(h)?clamp(h-s.y,-2,2):0};G.position.z=-1.3;
  GuestStage.rig(G,lift(0,-3.5),-3.5);dancers=GuestStage.crowd(G,lift,false);leor=GuestModels.make('leor');leor.position.set(0,lift(0,1.3),1.3);G.add(leor);Gfx.adopt?.(G);
  const col=(u,v,w,d)=>{const p=L2W({x:s.x,z:s.z,ry:s.a},u,v-1.3);return{x:p.x,z:p.z,w,d,a:s.a,y:0}};return{m:[G],cols:[col(0,-3.5,4.5,1.3),col(0,1.3,.24,.24)]}
 }
 function update(dt){
  const q=Quests.by.rave;if(!q?.g||!leor||!spot||on()||!(dt>0))return;const d=Math.hypot(q.spot.x-P.x,q.spot.z-P.z);if(d>70)return;const t=U.time.value;
  GuestStage.dance(dancers,t);GuestModels.pose(leor,t);const k=Math.floor(t*2);if(d<26&&k!==kick&&!Snd.quiet&&!K.open()){kick=k;Snd.tone(112,.24,{to:43,v:.44*(1-d/26),bus:Snd.mus})}
  leor.rotation.y+=angDiff(leor.rotation.y,Math.atan2(P.x-q.spot.x,P.z-q.spot.z)-q.spot.a)*Math.min(1,5*dt)
 }
 function init(){
  Quests.KIND.side=['Side story','#ff7ab0'];
  Quests.add({id:'rave',kind:'side',n:'Chamounix Woods',area:'West Fairmount Park',say:'Leor',act:'Meet Leor',x:-3193,z:-5120,wild:-2.3665,plain:0,over:()=>!!(st().wins&&st().reward),hint:status,run:meet,build});
  const room=Bag.room;Bag.room=()=>room()+(st().reward==='ice'?3:0);
  const kill=Combat.kill;Combat.kill=function(e,...a){const fresh=!e.dead;kill.call(this,e,...a);if(fresh&&st().reward==='crowd'&&!Hero.down)Hero.heal(Math.min(Hero.stat('health'),S().hp+HEAL))};
  DevUI.add('you',function(){
   const go=f=>async()=>{this.close();drop();await Quests.go('rave');f?.()};
   return this.h('Chamounix Woods',status())+this.seg([this.b('Go there',go()),this.b('Fight Leor',go(()=>enter(0))),this.b('Fight CJ',go(()=>enter(1))),this.b('Win this set',()=>{const b=Combat.boss;if(on()&&b&&!b.dead)K.world(()=>Combat.kill(b))}),this.b('Crowd favorite',()=>{st().wins||=1;st().reward='crowd'},st().reward==='crowd'),this.b('Backstage cooler',()=>{st().wins||=1;st().reward='ice'},st().reward==='ice'),this.b('Forget it',()=>{drop();S().guest=Ride.FIELDS.guest()})])
  })
 }
 return{init,update,enter,leave,drop,setup,meet,status,get on(){return on()}}
})();
SideStories.parts.push(DeadAir);
