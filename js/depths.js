/* depths.js: the end of the main story on the 1:1 map. The rooms, fights and
   words are the first game's (dungeon8.js, final8.js, story8.js, Final in
   combat.js). This file finds them a place here and says when each one opens.
   See docs/main-story.md.

   Gridlock on the El   all eleven keys and all twelve friends; bosses.js runs the train
   the standstill       from then to the end nobody on the street moves (Story.frozen)
   the door             on the sidewalk by City Hall; seven floors, 40 to 124 m down
   the end              Film.parade() in story-film.js
   While Depths.on the city is put away: Rebuild.frame hands over to frame() below,
   and Rebuild.move, footing, sample and COL answer for the floors instead. */
'use strict';
const Depths=(()=>{
 const P=Game.P,K=FriendKit,D=Dungeon,S=()=>Game.save,XP={shell:1200,floor:120,end:2500};
 // How much he can take: eyes and engine on the El, then the three fights on the last floor.
 const HP={eye:2200,core:4000,grid1:7500,grid2:8000,grid3:8500,pylon:420};
 EN.pylon.hp=HP.pylon;
 let on=false,guest=null,ways=[],again=false,hid=[],keep=null,was=null,cols=[],music=0,busy=false,push=null,line,said='',drawn=0,me=null,idle=null,froze=false,beat=0,quiet=0,gap=210;
 const friends=()=>Object.keys(FRIENDS).filter(k=>Pals.done(k)).length,all=()=>Object.keys(FRIENDS).length;
 const ready=()=>!s8().shell&&(again||Bosses.keys()>=11&&friends()>=all());
 /* ---- the floors as something solid ---- */
 function wall(k){
  const y=D.y(k),l=[],open=(i,j)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(D.at(k,i+a,j+b))return true;return false};
  const put=(x,z,w,d,o,y0,y1,b)=>{const c=addCol(x,z,w,d,0,o);if(b){rmCol(c);const e=addCol(x,z,w,d,Math.atan2(b.s,b.c),o);e.y0=y0;e.y1=y1;l.push([e,b,y1]);return}c.y0=y0;c.y1=y1;l.push([c])};
  // Rock, in rows. Only what borders on a room.
  for(let j=-1;j<=DN;j++)for(let i=-1;i<=DN;i++){if(D.at(k,i,j)||!open(i,j))continue;let e=i;while(e<DN&&!D.at(k,e+1,j)&&open(e+1,j))e++;put((dcx(i)+dcx(e))/2,dcz(j),(e-i+1)*DC/2,DC/2,'wall',y-.9,y+DH-1);i=e}
  for(const b of D.box[k])put(b.x,b.z,b.w,b.d,b.low?'prop':'wall',y-.9,y+(b.h||DLV[k].h),b);
  return l
 }
 function solids(){
  for(let k=0;k<7;k++)if(!!D.G[k]!==!!cols[k]){if(cols[k]){for(const [c] of cols[k])rmCol(c);cols[k]=null}else cols[k]=wall(k)}
  for(const l of cols)if(l)for(const [c,b,y1] of l)if(b)c.y1=b.off?-1e6:y1
 }
 const near=D.near;D.near=function(){near.call(this);solids()};
 const under={
  move(dx,dz){
   const q={x:P.x+dx,z:P.z+dz,y:P.y+.5};D.collide(q,.32);const y=D.floor(q.x,q.z,P.y);
   if(Math.abs(y-P.y)>.62)return false;P.x=q.x;P.z=q.z;P.y=y;return true
  },
  footing:(x,z,y)=>({x,y:D.floor(x,z,y),z,level:0}),sample:(x,z,l)=>l?null:D.floor(x,z,P.y+1),surface:(x,z)=>D.floor(x,z,P.y+1),
  deckAt:()=>null,settle(){},indoors:()=>false,ground:(x,z,y)=>({h:D.floor(x,z,y),level:0,deck:false})
 };
 /* ---- in and out ---- */
 const stays=c=>c.isLight||c===W.cam||c===Me.G||c===W.spot.target||c.isPoints&&c!==W.rain||c.name==='Mate';
 /* Put the city away. u answers for the ground meanwhile, fall() is what running out of Health does. */
 function seal(u,fall){
  if(Driver.on)Driver.leave();Metro.reset();Stations.reset();Trains.reset();Buses.reset();Rebuild.level=0;
  Police.clear();Heavy.clear();Trouble.clear();Events.clear();Quests.update(1,false);
  hid=W.scene.children.filter(c=>c.visible&&!stays(c));for(const c of hid)c.visible=false;
  keep=[...COL];COL.clear();was={rescue:Hero.rescue,god:Hero.god};ways=Object.keys(u);for(const k of ways){was[k]=Rebuild[k];Rebuild[k]=u[k]}
  Hero.rescue=()=>was.rescue?.()||(fall(),true);document.body.classList.add('depths')
 }
 /* And back. Nobody is moved. */
 function unseal(){
  const late=[...COL];COL.clear();for(const [k,v] of keep)if(v.length)COL.set(k,v);for(const [k,v] of late){const a=COL.get(k);a?a.push(...v):COL.set(k,v)}keep=null;
  for(const c of hid)c.visible=true;hid=[];for(const k of ways)Rebuild[k]=was[k];Hero.rescue=was.rescue;Hero.god=was.god;was=null;
  W.ug=0;W.pl.forEach(l=>{l.intensity=0});Gfx.mirror=null;Game.slow=0;document.body.classList.remove('depths','bossfight');goal('')
 }
 function begin(k){
  seal(under,fall);D.plan();on=D.on=true;D.state=D.fresh();
  if(!D.sh)D.shaft();D.sh.visible=true;
  clearInterval(music);if(Snd.ctx){Snd.style='menu';Snd.combat=false;Snd.next=Snd.ctx.currentTime+.1;music=setInterval(()=>{if(!document.hidden&&!Hud.paused&&Snd.ctx)Snd.seq()},40)}
  D.go(clamp(k??s8().lv,0,6))
 }
 /* At once, without moving the player: whoever calls this puts them somewhere. */
 function drop(){
  if(guest){guest.drop();return}if(!on)return;if(Combat.on)Combat.end(true);Haz.clear();D.bossOff?.();
  on=D.on=false;D.said=-1;D.fin=null;D.idle=null;busy=false;push=null;
  for(const k in D.G)disposeTree(D.G[k].G);D.G={};solids();D.box=D.box.map(()=>[]);D.th=D.th.map(()=>[]);D.sh.visible=false;
  unseal();
  clearInterval(music);music=0;Snd.combat=false
 }
 function enter(k){
  if(on||guest||busy||UI.fading)return;
  if(Miss.busy()||K.fight||Bosses.on||Events.fight){UI.toast('Not right now','Finish what you are doing first.',2.4);return}
  busy=true;UI.fade(()=>{busy=false;begin(k)},'<small>Philadelphia City Hall</small>Going down',.9)
 }
 const home=()=>Quests.go('under');
 function leave(f){if(!on||UI.fading)return;UI.fade(async()=>{drop();await home();f?.()},'Back up to City Hall',.9)}
 Object.assign(D,{enter,leave,out(){drop()},
  /* Stand at the head of a floor. */
  go(k){
   const [i,j,a]=k===0?[13.5,24.5,0]:k===6?[25.5,19.6,Math.PI/2]:[k%2?1.5:25.5,19.2,k%2?-Math.PI/2:Math.PI/2];
   if(Combat.on)Combat.end(true);Haz.clear();this.bossOff?.();this.k=k;
   Object.assign(P,{x:dcx(i),y:this.y(k),z:dcz(j),yaw:a,pitch:0,vy:0,kx:0,kz:0});this.near();K.trail.length=0;for(const m of Mates.a)m.fresh=1;this.arrive(k)
  },
  snack(){if(!Ride.pay(this.price()))return;Game.heal(1e4,true);for(const w in S().mag)if(GUN[w])S().mag[w]=GUN[w].mag;UI.weapons();UI.toast('Soft pretzel, slightly haunted','Full Health, and every gun is loaded.',3)}
 });
 const arrive=D.arrive;D.arrive=function(k){if(k>s8().lv)Skills.award(XP.floor);arrive.call(this,k)};
 const phase=D.phase;D.phase=function(n){phase.call(this,n);const b=Combat.boss;if(n>2||!b)return;b.max=b.hp=HP['grid'+(n+1)];document.body.classList.add('bossfight')};
 const off=D.bossOff;D.bossOff=function(){off.call(this);document.body.classList.remove('bossfight')};
 /* Out of Health down here: back to the top of the same floor. */
 function fall(){
  if(busy)return;busy=true;Hero.god=1;Snd.play('lose');
  UI.fade(()=>{
   if(!on)return;const k=D.k;D.go(k);Hero.heal();
   K.card(`<h2>${k===6?'He lets you go':'You sat down for a minute'}</h2><p>${k===6?'“Take your time,” he says. “I have.”':'It was longer than a minute. It always is, down here.'}</p><p class="dim">You’re back at the top of this floor. What you’ve already cleared stays cleared.</p>`,[['Get up'],['Go back up to City Hall',()=>setTimeout(leave,700)]]);
   setTimeout(()=>{busy=false;if(on)Hero.god=was.god},700)
  },pick(['Just resting your eyes','Five more minutes']),.6)
 }
 /* ---- every frame down there, in place of the city's ---- */
 function frame(dt,f,r,fast){
  if(guest)return guest.frame(dt,f,r,fast);
  if(Game.dv){push={...Game.dv,t:Game.dash||.2};Game.dv=null;Game.dash=0}
  if(push){if((push.t-=dt)<=0)push=null;else{P.kx=push.x;P.kz=push.z}}
  Quests.wear();Hero.begin();if(!UI.fading)Hero.walk(dt,f,r,fast);Hero.end();
  Guns.update(dt,true);Ride.update(dt);Bosses.update(dt);
  if(!K.open()&&dt>0)K.world(()=>D.update(dt));if(!on)return;
  solids();K.update(dt);Hero.camera(dt);Guns.show(dt);
  updateWorld(dt);W.scene.fog.density=.0031;updateShadow(W.cam.position);renderFrame();
  if((drawn-=dt)<=0){drawn=.09;plan()}
 }
 function goal(t){
  if(!line){line=document.createElement('div');line.id='depth-goal';document.body.append(line)}
  if(t===said)return;said=t;const m=/^<b>(.*?)<\/b>:? ?(.*)$/.exec(t);line.innerHTML=m&&m[2]?`<b>${m[1]}</b><span>${m[2]}</span>`:t?`<span>${t}</span>`:''
 }
 const words=UI.goal;UI.goal=function(t){on||guest?goal(t):words.call(this,t)};
 /* The round map becomes the floor's plan, north up like the map of the city. */
 function plan(){
  const c=$('mini-city');if(!c)return;const g=c.getContext('2d'),R=180,z=3.4,m=D.L[D.k];g.save();g.fillStyle='#0d0b12';g.fillRect(0,0,360,360);g.translate(R,R);g.scale(z,z);g.translate(-P.x,-P.z);
  for(let i=0;i<DN;i++)for(let j=0;j<DN;j++){const v=m[j*DN+i];if(!v)continue;g.fillStyle=v===1?'#4a4d5c':v===2?'#3a1f6a':v===3?(D.done(D.k)?'#2f8f5a':'#7a2a2a'):'#33363f';g.fillRect(dcx(i)-DC/2,dcz(j)-DC/2,DC+.15,DC+.15)}
  const dot=(x,y,r,k)=>{g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
  for(const t of D.th[D.k])if(!t.off?.())dot(t.x,t.z,1.2,'#ffcf5c');
  if(Combat.on)for(const e of Combat.list)if(!e.dead)dot(e.m.position.x,e.m.position.z,e.boss?2.2:1.2,'#ff5a3a');
  g.restore();g.save();g.translate(R,R);g.rotate(-P.yaw);g.fillStyle='#ffce68';g.strokeStyle='#0a2635';g.lineWidth=5;g.beginPath();g.moveTo(0,-22);g.lineTo(15,16);g.lineTo(0,10);g.lineTo(-15,16);g.closePath();g.stroke();g.fill();g.restore()
 }
 /* ---- E ---- */
 function prompts(put){
  if(!on||UI.fading)return;const y=D.y(D.k),add=(x,z,r,label,fn)=>put(x,y,z,r,label,fn);
  if(Combat.on){const b=Combat.boss;if(b?.k==='grid3'&&b.gate&&!(b.call>0))add(P.x,P.z,60,'Call the train!',()=>K.world(()=>D.train()));return}
  for(const t of D.th[D.k])if(!t.off?.())add(t.x,t.z,t.r,typeof t.t==='function'?t.t():t.t,t.f);
  if(D.k===0)add(dcx(13.5),dcz(25.9),2.6,'Back up to City Hall',()=>leave());
  else{const e=D.k===6?[26,19.6]:[D.k%2?1.2:25.8,19.4];add(dcx(e[0]),dcz(e[1]),2.2,'Ladder back up to City Hall',()=>leave())}
  if(D.k===6)D.talk(add)
 }
 /* ---- Gridlock beside the El. bosses.js has the train, Final is him ---- */
 function king(G,where){
  me=where;Final.start(G);for(const e of Final.eye)e.hp=e.max=HP.eye;Final.core.hp=Final.core.max=HP.core;Final.total=HP.eye*2+HP.core;
  idle=Combat.idle;Combat.idle=Final.root;UI.toast('He’s right outside','Shoot out his headlights. Step off the red rings.',5)
 }
 function gone(){if(Final.on)Final.end();if(me){Combat.idle=idle;me=null}Hero.bonus.hop=1}
 const v=V3(),marks=()=>{
  if(!Final.on||Final.dead)return [];
  return [...Final.eye,Final.core].filter(e=>e.hp>0&&e.m.visible).map(e=>e.q??={
   cop:0,jolt:0,burn:null,sc:1.9,w:{},m:e.m,flat:false,a:0,max:e.max,level:20,
   get x(){return e.m.getWorldPosition(v).x},get y(){return e.m.getWorldPosition(v).y-1.9},get z(){return e.m.getWorldPosition(v).z},
   get hp(){return e.hp},set hp(n){},get up(){return Final.on&&!Final.dead&&e.hp>0&&e.m.visible},
   struck(h){
    e.hp-=h.dmg;e.fl=.12;const p=e.m.getWorldPosition(V3());Game.popW(p.clone(),String(Math.round(h.dmg)),'#fff');Snd.play('hit');
    FX8.emit(8,p,{c:'#ffd23f',sp:5,life:.5,s:.06,g:9});if(e.hp>0)return;FX8.boom(p,1.6);Snd.play('boom');Game.shake(.6);if(e!==Final.core)e.m.visible=false
   }})
 };
 Game.finalAdds=()=>{if(me?.())K.carFight(Bosses.on.G,{x0:-.9,x1:.9,z0:-7,z1:7.4,spawn:()=>V3(rnd(-.5,.5),0,P.yaw?6.6:7)},{list:[pick(['cone','boot']),pick(['cone','pigeon'])],max:2},me)};
 /* What the first game calls when he goes down: outside the El that was only his coat. */
 Game.finale=()=>{
  if(s8().end){end();return}
  gone();Bosses.over('grid',true);if(K.fight)K.lose();const first=!s8().shell;s8().shell=1;again=false;if(first)Skills.award(XP.shell);S().track='under';Snd.play('win');
  UI.fade(async()=>{W.day=.86;await home();Hero.heal();Ride.store()},'<small>4:44, and it stays 4:44</small>Everything stops',2)
 };
 function end(){
  const first=!S().done;S().done=true;if(S().track==='under')S().track=null;if(first)Skills.award(XP.end);Object.assign(P,{x:2,z:110});P.y=0;Ride.store();Film.parade()
 }
 /* ---- the door, and him, among the places ---- */
 let locks=[];
 function door(){
  const g=new GB();g.bx(0,0,0,3.4,.5,2.6,'#6d675c');g.box(0,.53,0,2.6,.08,1.9,'#2a2d31');g.bx(0,.5,-1.2,3.4,2.3,.3,'#7d776a');g.box(0,2,-1.03,2.6,.6,.04,'#14161a');const m=[g.mesh()];locks=[];
  for(let i=0;i<12;i++){const b=i===11,q=new GB();q.add('cyl24',0,0,0,b?.16:.09,.05,b?.16:.09,'#ffffff',{rx:Math.PI/2});const e=q.mesh(new T3.MeshBasicMaterial({color:'#ff3a2a'}),false);e.position.set(b?0:-1.15+(i%6)*.23+(i>5?.12:0)+(i%6>2?1.05:0),b?2:i>5?1.86:2.12,-.99);m.push(e);locks.push(e)}
  light();return {m,col:[1.7,1.3]}
 }
 const light=()=>{const n=Bosses.keys(),o=s8().shell;locks.forEach((m,i)=>m.material.color.set(i<11?(i<n?'#3aff7a':'#ff3a2a'):o?'#ffd23f':'#5a2a6a'))};
 function knock(){
  if(s8().shell){enter();return}
  const n=Bosses.keys();Snd.play('bad');UI.say('You',n>=11?'Eleven green lights. The big one in the middle’s still dark.':n?`${n} of the locks are green. It’s warm. Doors shouldn’t be warm.`:'Eleven locks. No handle. Something’s humming under it.')
 }
 // The stops where the El is up in the air, which is where he can ride along.
 const DEEP=/^(40th|34th|30th|15th|13th|11th|8th|5th|2nd)/;let stops=null;
 const stop=()=>{stops??=Metro.stations.filter(s=>!DEEP.test(s.name)).map(s=>{const a=Metro.at(s.s,0);return{n:s.name,x:a[0],y:a[1],z:a[2]}});return stops.reduce((a,b)=>!a||Math.hypot(b.x-P.x,b.z-P.z)<Math.hypot(a.x-P.x,a.z-P.z)?b:a,null)};
 function places(){
  const q=Quests.add({id:'under',kind:'boss',area:'City Hall',n:'The door under City Hall',x:2,z:100,say:'',ok:true,run:knock,build:door,over:()=>!!s8().end,hint:()=>s8().end?'You have been down there':s8().shell?'It’s open: '+DLV[s8().lv].n:'Eleven locks and no handle'});
  Object.defineProperty(q,'act',{get:()=>s8().shell?(s8().lv?`Go down to ${DLV[s8().lv].n}`:'Go down'):'Look at the door'});
  const k=Quests.add({id:'gridlock',kind:'boss',area:'Market-Frankford Line',x:0,z:0,say:'',ok:true,away:()=>true,over:()=>!!s8().shell,goal:stop,hint:()=>s8().shell?'That was only his coat':Bosses.keys()<11?`Needs all eleven keys, you have ${Bosses.keys()}`:friends()<all()?`Finish every friend’s quest, ${friends()} of ${all()} done`:'Ride the El where it runs above the street'});
  Object.defineProperties(k,{n:{get:()=>s8().shell?'Gridlock':'Something riding alongside the El'},x:{get:()=>stop().x},z:{get:()=>stop().z}})
 }
 /* ---- the story's own calls on the radio ---- */
 function story(dt){
  const q=s8(),still=Story.frozen();
  if(still&&!froze){Police.clear();Heavy.clear();Trouble.clear();Events.clear()}froze=still;
  const t=Gfx.u?.uThreat;if(t)t.value=damp(t.value,still?.5:0,.6,dt);
  if((beat-=dt)>0)return;light();beat=1.2;
  if(UI.fading||K.open()||Combat.on||Final.on||Bosses.on||K.fight||Miss.on||Radio.busy()||Rebuild.loading||Rebuild.flight||Film.on||Hero.down||Learn9.on)return;
  // Dot is gone from her desk between the standstill and the end.
  for(const b of Story.BEATS)if((!still||b.id==='under')&&!q.heard.includes(b.id)&&b.when(S())){q.heard.push(b.id);b.run();Ride.store();beat=14;return}
  // Now and then he has something to say.
  if(q.act>=2&&!q.end&&(quiet+=1.2)>gap){quiet=0;const T=Story.threat();gap=rnd(260,420)-T*110;Radio.play([['grid',pick(T<.4?GSAY[0]:T<.75?GSAY[1]:GSAY[2])]])}
 }
 /* Every frame up in the city. */
 function update(dt){
  if(!(dt>0))return;
  if(Final.on){const p=me?.();if(p&&!K.open())Final.update(dt,p);if(Final.on&&!Combat.on&&$('boss').style.display==='none')UI.boss('BARON VON GRIDLOCK','King of the Schuylkill Expressway')}
  story(dt)
 }
 function init(){
  places();K.uses.push(prompts);Guns.people.push(marks);
  const hurt=Game.hurt;Game.hurt=function(d,env){if(on||guest){if(Game.inv>0||busy)return;Game.inv=.55;Game.shake(.25)}hurt.call(this,d,env)};
  Hero.on('dash',()=>{if(on||guest)Game.inv=Math.max(Game.inv||0,.36)});
  const ex=Crowd.excuse;Crowd.excuse=(...a)=>on||!!guest||ex?.(...a);
  DevUI.add('you',function(){
   const go=f=>()=>{this.close();f()};
   return this.h('Main story',s8().end?'finished':s8().shell?'the door is open':'before Gridlock')
    +this.seg([this.b('Gridlock on the El',go(()=>{again=true;s8().shell=0;s8().end=0;ride()})),this.b('Everything stops',go(()=>{s8().shell=1;s8().end=0;W.day=.86;home()})),this.b('Hit Gridlock hard',()=>{if(Final.on)for(const e of[...Final.eye,Final.core])if(e.m.visible&&e.hp>0){marks();e.q.struck({dmg:1e4});break}})])
    +this.seg(DLV.map((l,k)=>this.b(esc(l.n),go(()=>{s8().shell=1;if(on)drop();begin(k)}))))
    +this.seg([this.b('Open every gate',()=>{D.unlock=!D.unlock},D.unlock),this.b('Win this fight',()=>{if(Combat.boss&&!Combat.boss.dead)K.world(()=>Combat.kill(Combat.boss));else if(Combat.on)K.world(()=>{for(const e of[...Combat.list])if(!e.dead)Combat.kill(e);Combat.queue=[]})}),this.b('The parade',go(()=>{s8().end||=1;end()})),this.b('The opening film',go(()=>Film.opening())),this.b('The first lesson',go(()=>Learn9.begin()))])
    +this.seg(Story.BEATS.map(b=>this.b('Radio: '+b.id,()=>b.run())))
  })
 }
 /* Dev mode: onto an El train out in the open. */
 function ride(){
  const a=Metro.stations.find(s=>s.name.startsWith('Spring Garden')).s,b=Metro.stations.find(s=>s.name.startsWith('46th')).s,up=Math.sign(a-b);
  const l=Metro.states().filter(p=>(p.s-a)*up>600||(b-p.s)*up>600),p=l.find(p=>p.v>5&&((p.s-a)*up>0?p.dir===up:p.dir===-up))||l[0];
  if(!p){UI.toast('No train out there now','Try again in a moment.',2);return}if(Driver.on)Driver.leave();
  return Rebuild.aboard(p,()=>Metro.aboard(p.k))
 }
 return {HP,XP,init,update,frame,enter,leave,drop,begin,king,gone,ready,ride,friends,seal,unseal,get on(){return on||!!guest},
  /* Another place sealed off from the city that wants the same seat (heist-city.js): {frame, drop}. */
  set guest(v){guest=v},get guest(){return guest},set again(v){again=v}}
})();
