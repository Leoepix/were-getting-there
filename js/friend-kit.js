/* friend-kit.js: what the friends' quests need on the 1:1 map. The quests come
   from friends.js, friend-journeys.js, crew.js and arms.js and call the first
   game's Talk, Marks, Mates, Cast, Miss, Combat and Game.streetFight. Those are
   replaced here with ones that know the real ground, trains and mouse:

   Talk.run(who, lines, done, choices)  the words, in a window; FriendKit.card() is the same window
   Marks.add(x, z, {tag, fn, r, snap})  a beam you walk into. It moves to the nearest sidewalk, snap:'ground' keeps the spot
   Mates.add(id, mesh, {off, pet})      somebody who walks behind you, also on trains
   Cast.put(id, x, z, ry, {talk})       somebody who stands there
   Game.streetFight(list, {onWin})      goons of combat.js. Bullets, blasts and the bat hit them (Guns.people)
   Miss.start / go / end                one timed job at a time
   The quests themselves and their gifts are friend-quests.js. */
'use strict';
const FriendKit=(()=>{
 const P=Game.P,S=()=>Game.save,dist=(x,z)=>Math.hypot(x-P.x,z-P.z),floor=()=>Hero.floor;
 const loaded=(x,z)=>Rebuild.tiles.has(tkey(Math.floor(x/128),Math.floor(z/128)));
 const onStreet=()=>/^(on foot|driving)$/.test(Rebuild.mode())&&!Hero.inside()&&!Hero.down&&!Rebuild.loading&&!Depths.on&&!Home.in;
 const open=()=>!!document.querySelector('dialog[open],#wheel')||UI.fading;
 /* The floor near a height, or the plain ground. Null while the land is loading. */
 function ground(x,z,y){
  if(!loaded(x,z))return null;const f=y===undefined?null:Rebuild.footing(x,z,y+.8,3);if(f)return f.y;
  const h=Rebuild.surface(x,z);return Number.isFinite(h)?h:null
 }
 /* Goons ask the old city what is where. Lend them this one's answers. */
 function world(f){
  const a=solidAt,b=collide;
  solidAt=(x,z,pad=0)=>{const y=floor()+1;for(let i=Math.floor((x-pad)/CC);i<=Math.floor((x+pad)/CC);i++)for(let j=Math.floor((z-pad)/CC);j<=Math.floor((z+pad)/CC);j++)for(const o of COL.get(ckey(i,j))||[]){if(y<o.y0||y>o.y1)continue;const u=x-o.x,v=z-o.z;if(Math.abs(u*o.c-v*o.s)<o.w+pad&&Math.abs(u*o.s+v*o.c)<o.d+pad)return o}return null};
  collide=(q,r)=>{const n={x:q.x,z:q.z,y:floor()+.6},h=b(n,r);q.x=n.x;q.z=n.z;return h};
  try{return Guns.grounded(f)}finally{solidAt=a;collide=b}
 }
 /* ---- the window ---- */
 let box,serial=0,esc_=null;
 function show(html,cls){
  box.className=cls;box.innerHTML=html;serial++;
  if(!box.open){dispatchEvent(new Event('blur'));box.showModal()}
  box.querySelector('button.big,button')?.focus({preventScroll:true})
 }
 /* Close, then do what comes next, unless that opens the window again. */
 function shut(f){const n=serial;Talk.on=false;esc_=null;f?.();if(serial===n&&box.open)box.close()}
 function card(html,buttons,wide){
  show(html+`<div class="row">${buttons.map((b,i)=>`<button type="button" class="${i?'':'big'}" ${b[2]?'disabled':''}>${esc(b[0])}</button>`).join('')}</div>`,'card'+(wide?' wide':''));
  const all=[...box.querySelectorAll('.row button')];all.forEach((e,i)=>e.onclick=()=>{Snd.play('ui');shut(buttons[i][1])});esc_=()=>{const b=all.at(-1);if(!b.disabled)b.click()};return all
 }
 Object.assign(Talk,{
  run(who,lines,done,choices){this.on=true;this.who=who;this.l=Array.isArray(lines)?lines.slice():[lines];this.done=done;this.ch=choices;this.next()},
  next(){
   if(!this.l.length){this.end();return}
   const F=FRIENDS[this.who]||CAST[this.who],t=this.l.shift(),last=!this.l.length,ch=last&&this.ch;
   show(`<header><b>${esc(F?F.name:this.who)}</b>${F?`<span>${esc(F.tag)}</span>`:''}</header><p>${esc(t)}</p><div class="row">${ch?ch.map((c,i)=>`<button type="button" class="${i?'':'big'}">${esc(c[0])}</button>`).join(''):`<button type="button" class="big">${last?'Okay':'Next'}</button>`}</div>`,'talk');
   const all=[...box.querySelectorAll('button')];
   all.forEach((b,i)=>b.onclick=()=>{Snd.play('ui');if(ch)shut(ch[i][1]);else if(last)this.end();else this.next()});esc_=()=>all.at(-1).click();
   Snd.tone(220+(this.who.length*37)%180,.07,{v:.08,type:'triangle'})
  },
  end(q){const d=this.done;this.done=null;shut(q?null:d)},key(){}
 });
 /* ---- friends: how far, and what a finished one brings ---- */
 const XP={theo:250,isaac:400,james:200,luca:300,lyle:400,dox:250,jameo:250,leo:200,gabe:350,bryce:400,trey:400,charlie:600};
 Object.assign(Pals,{
  stage(id,v){const s=S();if(v!==undefined){s.q[id]=v;s.met[id]=1;Ride.store()}return s.q[id]||0},done(id){return this.stage(id)>=99},stream(){},
  finish(id,title,txt){
   this.stage(id,99);const n=Object.keys(FRIENDS).filter(k=>this.done(k)).length,all=Object.keys(FRIENDS).length;S().friends=n;if(S().track===id)S().track=null;
   Skills.award(XP[id]||200);FriendQuests.gifts();Ride.store();Snd.play('win');
   card(`<h2>${esc(title)}</h2><p class="perk">${txt}</p><p class="dim">+${XP[id]||200} XP. ${n} of ${all} friends made.</p>`,[['Nice']])
  }
 });
 /* ---- beams ---- */
 function settle(m){
  if(!loaded(m.x,m.z)||dist(m.x,m.z)>230)return;
  if(m.snap!=='ground'){
   const s=m.near??={x:m.x,z:m.z};if(!Quests.settle(s)&&!(s.late>40))return;
   if(s.spot){m.x=s.spot.x;m.z=s.spot.z;m.y=s.spot.y;return}
  }
  const y=ground(m.x,m.z);if(y===null)return;const o=Rebuild.land(m.x,y+1,m.z);if(o){m.x=o.x;m.z=o.z;m.y=o.y}else m.y=y
 }
 Object.assign(Marks,{
  add(x,z,o){const m={x,z,y:null,r:2.2,color:'#ffd23f',...o};this.a.push(m);return m},
  rm(m){if(!m)return;if(m.G)disposeTree(m.G);m.G=null;m.gone=1;this.a=this.a.filter(q=>q!==m)},
  update(dt){
   const go=onStreet()&&!open(),car=!!Driver.on;
   for(const m of[...this.a]){
    if(m.gone)continue;if(m.y===null){settle(m);if(m.y===null)continue}
    if(!m.G){
     const G=m.G=new T3.Group(),g=new GB();g.cyl(0,0,0,.9,.04,m.color,{hi:1,glow:.9});g.cyl(0,.04,0,.1,60,m.color,{glow:1});G.name='Mark';G.add(g.mesh(MAT.vc,false));
     if(m.mesh){m.mesh.position.y=m.still?.02:1;G.add(m.mesh)}G.position.set(m.x,m.y+.02,m.z);W.scene.add(G)
    }
    const d=dist(m.x,m.z);m.G.visible=d<900;if(m.mesh&&!m.still)m.mesh.rotation.y+=dt*2;
    if(go&&m.r&&d<Math.max(m.r,car?6:0)&&Math.abs(P.y-m.y)<4){this.rm(m);m.fn?.()}
   }
  }
 });
 /* ---- whoever walks with you ---- */
 const trail=[];
 function follow(){
  const y=floor(),q=trail[0];if(q&&Math.hypot(q.x-P.x,q.z-P.z)<.25&&Math.abs(q.y-y)<.3)return;
  if(q&&(Math.hypot(q.x-P.x,q.z-P.z)>20||Math.abs(q.y-y)>4))trail.length=0;
  trail.unshift({x:P.x,y,z:P.z});if(trail.length>60)trail.pop()
 }
 function behind(d){
  let a=trail[0]||{x:P.x,y:floor(),z:P.z},l=0;
  for(const b of trail){const k=Math.hypot(b.x-a.x,b.z-a.z);if(l+k>=d){const u=(d-l)/k;return{x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),z:lerp(a.z,b.z,u)}}l+=k;a=b}
  return l<.6?{x:P.x+Math.sin(P.yaw)*d*.7+Math.cos(P.yaw)*.6,y:floor(),z:P.z+Math.cos(P.yaw)*d*.7-Math.sin(P.yaw)*.6}:a
 }
 Object.assign(Mates,{
  add(id,mesh,o={}){if(this.has(id))return;mesh.name='Mate';W.scene.add(mesh);this.a.push({id,m:mesh,pet:o.pet,off:o.off||2,x:P.x,y:floor(),z:P.z,fresh:1})},
  drop(id){const i=this.a.findIndex(m=>m.id===id);if(i>=0){disposeTree(this.a[i].m);this.a.splice(i,1)}},place(){},
  update(dt){
   follow();const ride=Trains.ride||Metro.ride||Buses.ride,away=!!(Driver.on||Rebuild.flight);let back=0;
   for(const f of this.a)if(f.ride||Driver.on)f.out=RideAlong.move(f,dt);else f.out=false;
   RideAlong.update(dt);
   this.a.forEach((f,i)=>{
    if(f.out)return;f.m.visible=!away;if(away){f.fresh=1;return}let t;
    if(ride){
     // Along the car, on the side of its middle, turning with it.
     const o=ride.pose,s=Math.sin(o.yaw),c=Math.cos(o.yaw),u=(P.x-o.x)*s+(P.z-o.z)*c,k=(u>0?-1:1)*(1.15+i*.75);t={x:P.x+s*k,y:floor(),z:P.z+c*k};Object.assign(f,t);f.sp=0
    }else{back+=f.pet?1.2:Math.max(1.3,f.off*.8);t=behind(back)}
    const d=Math.hypot(t.x-f.x,t.z-f.z);
    if(f.fresh||d>9){f.x=t.x;f.y=t.y;f.z=t.z;f.fresh=0;f.sp=0}
    else if(d>.12){const v=Math.min(d/dt,Math.max(1.5,d*4));f.x+=(t.x-f.x)/d*v*dt;f.z+=(t.z-f.z)/d*v*dt;f.sp=damp(f.sp||0,v,7,dt)}else f.sp=damp(f.sp||0,0,9,dt);
    f.y=damp(f.y,t.y,14,dt);const n=U.time.value;
    f.m.position.set(f.x,f.y+(f.pet?Math.abs(Math.sin(n*9+i))*.05*Math.min(1,f.sp):0),f.z);
    f.m.rotation.y+=angDiff(f.m.rotation.y,Math.atan2(P.x-f.x,P.z-f.z))*Math.min(1,dt*7);f.m.userData.walk?.(clamp(f.sp/3.2,0,1.5))
   })
  }
 });
 /* ---- whoever stands around for a story ---- */
 Object.assign(Cast,{
  put(id,x,z,ry,o={}){this.rm(o.key||id);const A={id,key:o.key||id,x,z,ry,...o};this.a.push(A);return A},
  update(dt){
   const t=U.time.value;
   for(const A of this.a){
    const d=dist(A.x,A.z);
    if(!A.m&&d<150){const y=A.y??ground(A.x,A.z);if(y===null)continue;A.gy=y;A.m=A.mesh?A.mesh():castMesh(A.id);A.m.rotation.y=A.ry||0;W.scene.add(A.m);if(A.talk){const g=new GB();g.add('cone4',0,.16,0,.15,-.3,.15,'#5cd8ff',{glow:1.8});A.mk=g.mesh(MAT.vc,false);W.scene.add(A.mk)}}
    else if(A.m&&d>190){disposeTree(A.m);A.m=null;if(A.mk)disposeTree(A.mk);A.mk=null}
    if(!A.m)continue;
    // A parked car for a story: walk round it, not through.
    if(A.car&&d<4&&!Driver.on&&!Hero.riding()&&Math.abs(floor()-A.gy)<1.5){const c=Math.cos(A.ry),s=Math.sin(A.ry),X=P.x-A.x,Z=P.z-A.z,u=X*c-Z*s,w=X*s+Z*c,a=1.35-Math.abs(u),b=2.75-Math.abs(w);if(a>0&&b>0){const U_=a<b?u+a*(u<0?-1:1):u,V_=a<b?w:w+b*(w<0?-1:1);P.x=A.x+U_*c+V_*s;P.z=A.z-U_*s+V_*c}}
    if(A.upd)A.upd(A,dt,d);else if(!A.still)A.m.rotation.y+=angDiff(A.m.rotation.y,d<8?Math.atan2(P.x-A.x,P.z-A.z):A.ry||0)*Math.min(1,dt*4);
    A.m.position.set(A.x,A.gy+Math.abs(Math.sin(t*(A.bop||2)+A.x))*(A.bop?.06:.015),A.z);if(A.mk){A.mk.position.set(A.x,A.gy+2.2+Math.sin(t*3)*.08,A.z);A.mk.rotation.y=t*2}
   }
  }
 });
 /* ---- E, for everything that isn't one of the places in quests.js ---- */
 const uses=[];let ask,near=null,told='',wait=0; // uses: f(add) with add(x,y,z,r,label,fn)
 function look(){
  near=null;let l=1e9;if(open()||Hero.down||Rebuild.flight||Operator.on||Driver.on)return;
  const add=(x,y,z,r,label,fn)=>{const d=dist(x,z);if(d<r&&Math.abs(y-floor())<2.2&&d<l){l=d;near={label,fn}}};
  if(Home.in)return HomeCity.uses(add);
  if(onStreet())for(const A of Cast.a)if(A.m&&A.talk)add(A.x,A.gy,A.z,3,'Talk to '+(CAST[A.id]?.name||A.id),A.talk);for(const f of uses)f(add)
 }
 /* ---- goons ---- */
 const body=new Map();let fight=null;
 function entry(e){
  let q=body.get(e);if(q)return q;const D=e.D,k=(D.scale||1),v=V3(),car=()=>Combat.parent!==W.scene&&Combat.parent||null;
  // A fight in a moving car is held in the car's own space, and shots come from the world's.
  const p={get at(){const G=car();return G?v.copy(e.m.position).applyMatrix4(G.matrixWorld):e.m.position},get x(){return this.at.x},get y(){return this.at.y},get z(){return this.at.z}};
  q={goon:e,cop:0,level:Skills.me(),jolt:0,burn:null,sc:D.fly&&D.h<1.7?.55:Math.max(.55,D.h/1.8)*k,max:e.max,w:{},m:e.m,hull:Guns.hull(e.k,k),get hy(){return p.y},
   get x(){return p.x},get y(){return p.y-(D.fly&&D.h<1.7?.35:0)},get z(){return p.z},get a(){return e.m.rotation.y+(car()?.rotation.y||0)},get hp(){return e.hp},set hp(v){},get up(){return !e.dead&&!(e.st==='in'&&e.t>.4)},flat:false,
   toss(t,d,f){if(e.dead||e.boss)return;e.stun=Math.max(e.stun||0,t);const l=Math.hypot(d.x,d.z)||1;e.push={x:d.x/l*f*1.6,z:d.z/l*f*1.6}},
   struck(h){
    const head=h.part==='head';h.dmg*=head?1.8:1;const n=h.dmg;world(()=>Combat.hit(e,n,head,h.burn));
    if(!e.dead&&h.d){const l=Math.hypot(h.d.x,h.d.z)||1,f=h.blast?7:h.melee?6:1.2;const r=car()?.rotation.y||0,c=Math.cos(r),s=Math.sin(r),x=h.d.x/l*f,z=h.d.z/l*f;e.push={x:x*c-z*s,z:x*s+z*c}}
   }};
  body.set(e,q);return q
 }
 const goons=()=>Combat.on?Combat.list.filter(e=>!e.dead).map(entry):[];
 Game.streetFight=function(list,o={}){
  if(Driver.on)Driver.leave();const cx=o.x??P.x,cz=o.z??P.z,R=o.R||17;
  const spawn=o.at||(()=>{
   for(let k=0;k<40;k++){const a=Math.random()*TAU,d=o.R?rnd(10,16):rnd(7,12),x=P.x+Math.cos(a)*d,z=P.z+Math.sin(a)*d,y=ground(x,z,floor()),q={x,z,y:(y??0)+.6};if(y===null||Math.abs(y-floor())>2.5||collide(q,.6)||Rebuild.indoors(x,z,y))continue;if(k<28&&Guns.wall(V3(P.x,floor()+1.3,P.z),V3(x-P.x,0,z-P.z).normalize(),d)<d-.5)continue;return V3(x,y,z)}
   return V3(P.x-Math.sin(P.yaw)*4,floor(),P.z-Math.cos(P.yaw)*4)
  });
  fight={cx,cz,R,lose:o.onLose};body.clear();Crowd.alarm(cx,cz,45);
  world(()=>Combat.start(W.scene,{x0:cx-R-8,x1:cx+R+8,z0:cz-R-8,z1:cz+R+8,gy:floor(),street:1,spawn},list,{...o,onWin(){fight=null;o.onWin?.()}}));return true
 };
 /* The same in the car the player rides. G moves with the car, B is its floor in its own space, me() where the
    player is in there, or null once they are out of it. */
 function carFight(G,B,o,me){
  fight={cx:P.x,cz:P.z,R:12,lose:o.onLose,me};body.clear();
  world(()=>Combat.start(G,B,o.list||[],{...o,onWin(){fight=null;o.onWin?.()}}));return true
 }
 /* Is the player in a fight with anything that came for them, or was a moment ago? Goons, bosses, Tow Crew, raids, floors under City Hall. */
 let fought=-99;const fighting=()=>!!fight||Combat.on||Final.on||!!Events.fight||Events.goons.length>0,combat=()=>fighting()||U.time.value-fought<6;
 const face=new T3.Quaternion(),cq=new T3.Quaternion();
 function lose(){if(!fight)return;const f=fight.lose;fight=null;world(()=>Combat.end(true));f?.()}
 function brawl(dt){
  if(!Combat.on&&!Combat.fx.length&&!Combat.shots.length&&!Combat.foe.length)return;
  if(!Combat.on)Combat.root?.parent||W.scene.add(Combat.root??=new T3.Group());
  if(fight?.me){
   const me=fight.me();if(!me){lose();return}
   world(()=>{solidAt=()=>null;Combat.update(dt,me)});
   W.cam.getWorldQuaternion(cq);for(const e of Combat.list)if(e.bar)e.bar.quaternion.copy(e.m.getWorldQuaternion(face).invert()).multiply(cq);
   return
  }
  world(()=>Combat.update(dt,{x:P.x,y:P.y,z:P.z}));
  if(!fight)return;
  if(Hero.inside()||dist(fight.cx,fight.cz)>fight.R+32){UI.toast('You lost ’em','They can’t run for beans.',2);lose()}
 }
 /* What the first game's fights call. There is no crowd meter in this one. */
 let dashed=-9;const Q_=Q;
 function setup(){
  Object.assign(Game,{addBoo(){},addStyle(){},reguide(){},shake(a){this.sh=Math.max(this.sh||0,a)},wet:()=>false,maxHp:()=>Hero.stat('health'),
   heal(n,q){const s=S(),o=s.hp;Hero.heal(Math.min(Hero.stat('health'),o+n));if(!q&&s.hp-o>=1)UI.toast('+'+Math.round(s.hp-o)+' Health','',1.4)},
   hurt(d){Hero.hurt(d)}});
  Combat.host=function(){return this.on?this.root:(this.idle??=(()=>{const g=new T3.Group();W.scene.add(g);return g})())};
  // A dodge just before the blow lands: it goes straight through.
  const hurt=Hero.hurt;Hero.hurt=function(n){
   if(U.time.value-dashed<.38&&n<60&&!Hero.down&&(Q_.trey||S().items.flow)){
    if(U.time.value>(this.slipT||0)){this.slipT=U.time.value+.5;Q_.slip=(Q_.slip||0)+1;Snd.tone(900,.3,{v:.16,to:220});Game.popW(V3(P.x-Math.sin(P.yaw)*2,P.y+1.7,P.z-Math.cos(P.yaw)*2),'SLIP!','#b48aff');if(S().items.flow){Game.buff.power=Math.max(Game.buff.power||0,4);GunPerks.slow(1.1)}}
    return
   }
   return hurt.call(this,n)
  };
  Hero.on('dash',()=>dashed=U.time.value);Hero.on('hurt',()=>Q_.hits=(Q_.hits||0)+1);Hero.on('ko',()=>{lose();if(Miss.on)Miss.fail('You ran out of Health.')});
  Guns.people.push(goons);
  // Shooting in a fight is no crime, and neither is a stray bullet that only wounds. Killing a bystander or hitting an officer still is.
  const ex=Crowd.excuse;Crowd.excuse=(k,...v)=>(k==='shot'||k==='hurt'&&!v[0]?.cop&&!v[1]?.car&&dist(v[0].x,v[0].z)<40)&&combat()||ex?.(k,...v);
  const dmg=Guns.hook.damage;Guns.hook.damage=e=>{dmg?.(e);if(Game.buff.power>0)e.dmg*=2;if(S().items.buster)e.dmg*=1.15}
 }
 /* ---- the job at hand ---- */
 Miss.el=()=>{let e=$('mis');if(!e){e=document.createElement('div');e.id='mis';e.innerHTML='<b></b><span></span><em></em><div><i></i></div>';document.body.append(e)}return e};
 /* ---- wiring ---- */
 function init(){
  box=document.createElement('dialog');box.id='friend';box.setAttribute('aria-label','Conversation');document.body.append(box);
  box.addEventListener('cancel',e=>{e.preventDefault();esc_?.()});box.addEventListener('close',()=>{Talk.on=false;esc_=null});
  box.addEventListener('keydown',e=>{
   e.stopPropagation();if(e.metaKey||e.ctrlKey||e.altKey)return;const all=[...box.querySelectorAll('.row button')];
   if(/^Digit[1-9]$/.test(e.code)){const b=all[+e.code[5]-1];if(b&&!e.repeat)b.click()}
   else if(/^(KeyE|Space|Enter|NumpadEnter)$/.test(e.code)){e.preventDefault();if(!e.repeat)(all.includes(document.activeElement)?document.activeElement:all[0])?.click()}
   else if(/^Arrow/.test(e.code)&&all.length>1){e.preventDefault();const i=all.indexOf(document.activeElement);all[(i+(/Right|Down/.test(e.code)?1:all.length-1))%all.length].focus()}
  });
  box.addEventListener('keyup',e=>{if(e.code==='Space')e.preventDefault()});
  ask=Hud.line();setup();
  addEventListener('keydown',e=>{
   if(e.code!=='KeyE'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||Trouble.hand()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||open())return;
   look();if(!near)return;e.stopImmediatePropagation();e.preventDefault();Snd.play('ui');near.fn()
  },true)
 }
 function update(dt){
  if(!box)return;const talk=box.open;if(fighting())fought=U.time.value;
  Marks.update(dt);Mates.update(dt);Cast.update(dt);
  if(!talk){brawl(dt);Miss.update(dt)}
  if(UI.sayT>0&&(UI.sayT-=dt)<=0)UI.say();
  if(Game.buff.power>0)Game.buff.power-=dt;
  if((wait-=dt)<=0){wait=.15;look();const s=near&&!Quests.near?'E  ·  '+near.label:'';if(s!==told){told=s;Hud.ask(ask,s)}}
 }
 return {init,update,card,carFight,ground,loaded,onStreet,open,world,uses,XP,lose,trail,goons,combat,shut,get fight(){return fight},get box(){return box}}
})();
