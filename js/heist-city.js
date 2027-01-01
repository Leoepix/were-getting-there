/* heist-city.js: the five Gridley Holding banks on the 1:1 map. The hall, the guards, the
   drill, the dial, the money and the words are the first game's (heist8.js). New here:

   SITES   the real building each bank is in, big enough for the whole hall, near the
           first game's address (found by raw/rig/street-lots.cjs). Its front is built
           onto that building's own wall.
   inside  the hall has no windows, so the city is put away while you are in there
           (Depths.seal) and it stands 40 m under City Hall, as the seven floors do
   after   the police come for the bag (Police). It is yours once nobody looks for you

   Saved in Game.save.s8: banks {id: times}, bag, bagK, bankT {id: when}, jobs.
   See docs/heists.md. */
'use strict';
const HeistCity=(()=>{
 const P=Game.P,K=FriendKit,V=Vault,S=()=>Game.save;
 const LEVEL=7,FIRST=250,AGAIN=40; // the XP level that opens the banks, and the XP for a job
 /* x, z of the middle of the front on the real wall, and the way it faces */
 const SITES={center:[-87.41,422.51,1.4273],south:[-226.27,3232.67,1.3976],kenz:[3508.84,-4235.61,-2.5472],hill:[-3832.26,-13657.61,-2.2212],yard:[9675.74,-8811.03,.5846]};
 let busy=false,hold=0,solid=[],music=0,drawn=0;
 const night=()=>V.night(),key=id=>'bank-'+id;
 const whole=(v,a,b)=>Object.fromEntries(Object.entries(v&&typeof v==='object'?v:{}).filter(([k,n])=>BANKS[k]&&Number.isFinite(n)&&n>=a&&n<=b).map(([k,n])=>[k,Math.round(n)]));
 /* What a saved game may bring back (bosses.js reads the rest of s8). */
 const check=v=>({banks:whole(v?.banks,1,1e6),bankT:whole(v?.bankT,-1e9,1e12),bag:Number.isFinite(v?.bag)?clamp(Math.round(v.bag),0,1e5):0,bagK:BANKS[v?.bagK]?v.bagK:null,jobs:Number.isInteger(v?.jobs)&&v.jobs>0?v.jobs:0});
 V.ready=()=>Skills.me()>=LEVEL||s8().heard.includes('money');
 {const b=Story.BEATS.find(b=>b.id==='money'),when=b.when;b.when=s=>when(s)||s8().act>=2&&Skills.me()>=LEVEL}
 /* ---- the front ---- */
 function front(id){
  const B=BANKS[id],G=new T3.Group(),g=new GB(),st='#e2dccd',f=.3;
  g.bx(0,-.6,.1,14.4,8,.4,B.c);g.bx(0,-.5,.85,14.8,.54,1.7,'#a59c8a');
  for(let i=0;i<6;i++){const X=-5.75+i*2.3;g.cyl(X,.3,1.1,.36,5.75,st);g.bx(X,.04,1.1,.98,.28,.98,'#cfc7b5');g.bx(X,6,1.1,.98,.3,.98,'#cfc7b5')}
  g.bx(0,6.3,.85,14.8,1,1.7,'#d8d1c0');g.gable(0,7.3,.85,15,2.1,1.7,'#cfc7b5','#cfc7b5');
  g.bx(0,0,f+.02,2.3,4.1,.1,'#5a4632');g.box(0,2,f+.08,1.7,3.4,.04,'#ffe2a0',{glow:.5});g.box(0,2,f+.11,.08,3.5,.04,'#5a4632');
  for(const X of[-4.6,-2.3,2.3,4.6]){const x=X+Math.sign(X)*.0;g.box(x,3.1,f+.03,1.2,2.9,.06,'#22303c');for(let k=0;k<3;k++)g.box(x-.4+k*.4,3.1,f+.09,.05,2.9,.05,'#8a7a4a')}
  g.add('cyl24',0,8.1,1.74,.62,.1,.62,'#f4f1e8',{rx:Math.PI/2,glow:.7});g.box(0,8.3,1.82,.06,.4,.03,'#14161a');g.box(.14,8.1,1.82,.3,.06,.03,'#14161a');
  G.add(g.mesh());const s=panel(signTex(B.n.toUpperCase(),{bg:B.t,ink:'#f2e6c4',center:true,w:1024,h:96}),9.4,.82,.5);s.position.set(0,6.8,1.72);G.add(s);Gfx.adopt(G);return G
 }
 function places(){
  Quests.KIND.heist=['Bank to rob','#3fae6a'];
  for(const id in SITES){
   const B=BANKS[id],[x,z,a]=SITES[id],at=(u,v)=>L2W({x,z,ry:a},u,v);
   const q=Quests.add({id:key(id),kind:'heist',n:B.n,area:hoodAt(x,z)?.n||B.hood,say:'',x,z,plain:1,over:()=>!!s8().banks[id],run:()=>card(id),
    hint:()=>!V.ready(id)?`Opens at level ${LEVEL}`:V.cool(id)?`The vault is empty for ${Math.ceil(V.cool(id)/60)} more min`:s8().banks[id]?`Robbed ${s8().banks[id]} time${s8().banks[id]>1?'s':''}`:'Loud by day, quiet at night',
    find(){let y=-1e9;for(const u of[-7,0,7]){const p=at(u,1.2);if(!K.loaded(p.x,p.z))return null;const h=Rebuild.surface(p.x,p.z);if(Number.isFinite(h))y=Math.max(y,h)}return y>-1e8?{x,y,z,a}:null},
    build:()=>({m:[front(id)],cols:[[0,.1,7.2,.25],...[0,1,2,3,4,5].map(i=>[-5.75+i*2.3,1.1,.42,.42])].map(([u,v,w,d])=>{const p=at(u,v);return{x:p.x,z:p.z,w,d,a,y:0}})})});
   Object.defineProperty(q,'act',{get:()=>V.ready(id)?'Case the bank':'Look at the bank'})
  }
 }
 /* ---- going in ---- */
 function card(id){
  const B=BANKS[id],c=V.cool(id),n=s8().banks[id]||0,N=night();
  if(!V.ready(id)){UI.say('You',pick(['Closed for a private event, it says. There’s dust on the sign.','It’s a bank. The clock over the door is eleven minutes slow.']));return}
  if(c>0){const m=Math.ceil(c/60);UI.toast('Still counting what’s left',`The vault’s empty. Give them ${m} more minute${m>1?'s':''}.`,3);return}
  if(Police.n){UI.toast('Not with company','Lose the police first.',2.4);return}
  if(!free()){UI.toast('Not right now','Finish what you’re doing first.',2.4);return}
  K.card(`<h2>${esc(B.n)}</h2><p class="lead">${esc(Quests.by[key(id)].area)}. Owned by Gridley Holding. About ${$n(V.pay(id))} in the vault.</p><p><b>Loud:</b> through the front. Alarm from the first second. Guard the drill, fill the bag, run.</p><p><b>Quiet:</b> ${N?'the night door’s open a crack. Stay out of the camera beams, crack the dial, and leave with a third more.':'only after dark. Come back at night, or sleep till midnight at home.'}</p><p class="dim">The money’s yours once nobody’s chasing you, or the moment you get home. Run out of Health or get arrested and it goes back.${n?` You’ve done this one ${n} time${n>1?'s':''}.`:' The first time you empty each bank, your Health limit goes up by 6 for good.'}</p>`,[['Loud',()=>enter(id,'loud')],['Quiet',()=>enter(id,'quiet'),!N],['Walk past']],1)
 }
 const free=()=>!(busy||V.on||Miss.on||K.fight||Bosses.on||Events.fight||Combat.on||Depths.on||Story.frozen());
 function enter(id,mode){
  if(!free()||UI.fading)return;busy=true;
  UI.fade(()=>{busy=false;begin(id,mode)},`<small>${esc(BANKS[id].n)}</small>${mode==='quiet'?'After hours':'Good afternoon'}`,.6)
 }
 const under={
  move(dx,dz){const q={x:P.x+dx,z:P.z+dz,y:VY+.5};collide(q,.32);P.x=clamp(q.x,VX-13.9,VX+13.9);P.z=clamp(q.z,-40.9,-.1);P.y=VY;return true},
  footing:(x,z)=>({x,y:VY,z,level:0}),sample:(x,z,l)=>l?null:VY,surface:()=>VY,deckAt:()=>null,settle(){},indoors:()=>false,ground:()=>({h:VY,level:0,deck:false})
 };
 function begin(id,mode){
  Depths.guest=seat;Depths.seal(under,fall);
  Object.assign(V,{k:id,on:true,loud:0,quiet:mode==='quiet',opened:0,boxed:0,got:0,bags:0,sus:0,drill:null,dial:null,clock:null,wave:0,t:0,swing:0,wt:3});
  V.build(id);W.scene.add(V.G);solids();
  Object.assign(P,{x:VX,y:VY,z:-2.4,yaw:0,pitch:0,vy:0,kx:0,kz:0});K.trail.length=0;for(const m of Mates.a)m.fresh=1;
  clearInterval(music);if(Snd.ctx){Snd.style='menu';Snd.combat=false;Snd.next=Snd.ctx.currentTime+.1;music=setInterval(()=>{if(!document.hidden&&!Hud.paused&&Snd.ctx)Snd.seq()},40)}
  V.tell();V.bar(1);
  if(V.quiet){V.guards();UI.toast('Quietly','Keep out of the beams and the flashlights. Sneak up behind a guard and press E. Shots are loud.',6)}
  else{V.alarm();V.fight(['guard','guard','ticket','guard','plate'],3);UI.say('You','Everybody sit down! …You’re already sitting. Okay. Good.')}
 }
 /* The hall's walls and furniture, as what stops people and bullets here. */
 function solids(){solid=V.box.map(b=>{const o=addCol(b.x,b.z,b.w,b.d,0,b.tag==='prop'?'prop':'wall');o.y0=VY-1;o.y1=VY+(b.low?1.25:6.4);return[o,b,o.y1]})}
 /* At once, without moving the player. */
 function drop(){
  if(!V.on)return;if(Combat.on)Combat.end(true);V.on=false;V.dial=null;V.dialUi();V.bar(0);
  for(const [o] of solid)rmCol(o);solid=[];if(V.G)disposeTree(V.G);V.G=null;V.box=[];V.men=[];V.cams=[];V.th=[];
  clearInterval(music);music=0;Snd.combat=false;Depths.guest=null;Depths.unseal();UI.say('','')
 }
 const door=id=>Quests.go(key(id));
 Object.assign(V,{
  enter,card,out:drop,
  fight(l,max=3){
   K.world(()=>Combat.start(W.scene,{x0:VX-13.4,x1:VX+13.4,z0:-25.4,z1:-.6,gy:VY,street:1,spawn:()=>{for(let i=0;i<40;i++){const x=VX+rnd(-12.6,12.6),z=rnd(-24.6,-1);if(!V.solid(x,z,.7)&&Math.hypot(x-P.x,z-P.z)>5)return V3(x,VY,z)}return V3(VX,VY,-3)}},l,{max,fix:1,onWin:()=>V.tell()}))
  },
  bar(on){let e=$('sus8');if(!e){e=document.createElement('div');e.id='sus8';e.innerHTML='<b></b><div><i></i></div>';document.body.append(e)}e.style.cssText=`position:fixed;z-index:9;color:#fff;text-shadow:0 0 3px #000c,0 1px 8px #000;display:${on?'block':'none'}`;return e},
  leave(){
   if(busy||UI.fading)return;busy=true;const id=V.k,v=Math.round(V.worth()),loud=V.loud,bags=V.bags;
   UI.fade(async()=>{
    try{drop();await door(id)}finally{busy=false}
    if(!bags)return;const q=s8();q.bag=v;q.bagK=id;q.bankT[id]=Math.round(S().stats.time||0);hold=3;S().stats.heists=(S().stats.heists||0)+1;
    Police.crime(loud?4:2,loud?'The bank called everybody':'Somebody found the door open',true);UI.toast(`${$n(v)} in the bag`,'Lose the police, or get home, and it’s yours.',6);Ride.store()
   },bags?'Walk, don’t run. Okay, run.':'',.3)
  }
 });
 /* Out of Health in there. */
 function fall(){
  if(busy)return;busy=true;Hero.god=1;Snd.play('lose');const id=V.k;
  UI.fade(async()=>{
   try{drop();await door(id)}finally{busy=false}
   S().hp=Hero.stat('health')*.6;UI.health(S().hp,Hero.stat('health'));s8().bankT[id]=Math.round((S().stats.time||0)-600);Ride.store();
   K.card('<h2>Escorted out</h2><p class="lead">They were very polite about it.</p><p>The bag stays. The doors open again in a few minutes.</p>',[['Fine']])
  },'The room goes sideways',.5)
 }
 /* ---- every frame in there, in place of the city's ---- */
 function frame(dt,f,r,fast){
  if(Game.dv){Game.dv=null;Game.dash=0}
  Quests.wear();Hero.begin();if(!UI.fading)Hero.walk(dt,f,r,fast);Hero.end();
  Guns.update(dt,true);Ride.update(dt);Bosses.update(dt);if(!V.on)return;
  if(!K.open()&&dt>0)K.world(()=>V.update(dt));if(!V.on)return;
  for(const [o,b,y] of solid)o.y1=b.off?-1e6:y;
  K.update(dt);Hero.camera(dt);Guns.show(dt);updateWorld(dt);W.scene.fog.density=.0031;updateShadow(W.cam.position);renderFrame();
  if((drawn-=dt)<=0){drawn=.09;plan()}
 }
 const seat={frame,drop};
 /* The round map becomes the plan of the hall, with what the cameras and guards see. */
 function plan(){
  const c=$('mini-city');if(!c)return;const g=c.getContext('2d'),R=180,z=6.4,dot=(x,y,r,k)=>{g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
  g.save();g.fillStyle='#0d1210';g.fillRect(0,0,360,360);g.translate(R,R);g.scale(z,z);g.translate(-P.x,-P.z);
  g.fillStyle='#4a4a40';g.fillRect(VX-14,-26,28,26);g.fillRect(VX-8,-41,16,15);
  for(const b of V.box)if(!b.off){g.fillStyle=b.low?'#6a6250':'#1a1a18';g.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2)}
  for(const t of V.th)if(!t.off?.())dot(t.x,t.z,.7,'#ffcf5c');if(!V.opened)dot(VX,-24.9,.7,'#ffcf5c');
  if(V.quiet&&!V.loud)for(const m of[...V.men.filter(m=>!m.out),...V.cams.map(c=>({x:c.x,z:c.z,r:c.r,h:c.h,a:c.m.rotation.y}))]){g.fillStyle='#ff5a3a66';g.beginPath();g.moveTo(m.x,m.z);g.arc(m.x,m.z,m.r,Math.PI/2-m.a-m.h,Math.PI/2-m.a+m.h);g.fill();dot(m.x,m.z,.6,'#ff5a3a')}
  if(Combat.on)for(const e of Combat.list)if(!e.dead)dot(e.m.position.x,e.m.position.z,.8,'#ff4a3a');
  g.restore();g.save();g.translate(R,R);g.rotate(-P.yaw);g.fillStyle='#ffce68';g.strokeStyle='#0a2635';g.lineWidth=5;g.beginPath();g.moveTo(0,-22);g.lineTo(15,16);g.lineTo(0,10);g.lineTo(-15,16);g.closePath();g.stroke();g.fill();g.restore()
 }
 /* ---- E ---- */
 function prompts(put){
  if(!V.on||busy||UI.fading)return;const add=(x,z,r,label,fn)=>put(x,VY,z,r,label,()=>{if(V.on)K.world(fn)}),d=V.drill;
  if(!Combat.on)for(const t of V.th)if(!t.off?.())add(t.x,t.z,t.r,typeof t.t==='function'?t.t():t.t,t.f);
  if(!V.opened){
   if(V.quiet&&!V.loud)add(VX,-24.9,2.4,V.dial?'Now':'Crack the vault',()=>V.crack());
   else if(!d){if(!Combat.on)add(VX,-24.9,2.6,'Set the drill',()=>V.setDrill())}
   else if(d.jam)add(VX,-24.7,2.8,'Kick the drill',()=>{d.jam=0;Snd.play('bat');Game.shake(.2);V.tell()})
  }
  if(V.quiet&&!V.loud&&!V.dial)for(const g of V.men)if(!g.out&&Math.cos(g.a-Math.atan2(P.x-g.x,P.z-g.z))<-.1)add(g.x,g.z,1.9,'Put them to sleep with a hoagie',()=>{g.out=1;g.m.rotation.x=-Math.PI/2;g.m.position.y=VY+.3;g.m.children.at(-1).visible=false;Snd.play('hit');UI.toast('Shhh','Italian. Sharp provolone. Goodnight.',1.6)})
 }
 /* ---- the bag ---- */
 function lost(){const q=s8();if(!(q.bag>0))return;q.bag=0;UI.toast('The bag’s gone','It went back to the bank. The bank will be ready for you again soon.',4);Ride.store()}
 function update(dt){
  const q=s8();if(!(dt>0)||V.on||busy||!(q.bag>0))return;if(hold>0){hold-=dt;return}
  if(Police.n||Hero.down||Miss.on||UI.fading||!(K.onStreet()||Home.in&&Home.own(Home.in.id)))return;
  const first=!q.banks[q.bagK];V.bank();Skills.award(first?FIRST:AGAIN);GunPerks.apply()
 }
 function init(){
  places();K.uses.push(prompts);Hero.on('ko',lost);
  Guns.on('shot',e=>{if(V.on&&V.quiet&&!V.loud&&!Guns.hook.silent?.(e?.gun))K.world(()=>V.alarm('Somebody heard that.'))});
  DevUI.add('you',function(){
   const go=(id,m)=>()=>{this.close();drop();delete s8().bankT[id];enter(id,m)};
   return this.h('Bank heists',`${Object.keys(s8().banks).length} of 5 emptied`)+Object.keys(SITES).map(id=>this.seg([this.b(esc(BANKS[id].n),()=>{this.close();door(id)}),this.b('Loud',go(id,'loud')),this.b('Quiet',go(id,'quiet'))])).join('')
    +this.seg([this.b('Open the vault',()=>{if(V.on&&!V.opened)K.world(()=>V.open())}),this.b('Banks forget you',()=>{Object.assign(s8(),{banks:{},bankT:{},bag:0,jobs:0});GunPerks.apply()})])
  })
 }
 return{init,update,enter,drop,lost,check,prompts,SITES,LEVEL,front}
})();
