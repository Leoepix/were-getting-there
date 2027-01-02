/* crowd.js: the people on the streets, from the original game's life.js,
   on-foot.js, hours.js and panic.js, on the sidewalks of walkways.js.

   Most walk, some of them side by side. They turn corners, wait at the kerb for
   the walk signal or a gap, and step round each other. Others hang about: in a
   group talking, on their phone, arms folded by a wall, or sitting on a stoop.
   How many depends on the neighbourhood (CROWD in life.js) and on the hour
   (counts of real Philadelphia streets, WALK below).

   Whoever sees a gun fired or somebody hurt runs, and so does whoever is beside
   them. They can be shot (Guns.people), run over and knocked down. police.js
   hears about it through Crowd.on('hurt'|'down', f). */
'use strict';
const Crowd=(()=>{
 const P=Game.P,MOST=230,FAR=130,GONE=155,LOOK=14,COP=2;
 /* DVRPC counts of people on foot in Philadelphia: percent of a weekday in each hour, midnight first (356 places in the centre, 654 elsewhere). See SOURCES.md. */
 const WALK={centre:[.66,.39,.27,.18,.22,.72,2.33,4.72,6.68,5.64,5.33,6.14,8.05,7.49,6.52,6.77,7.47,8.59,6.87,5.19,3.63,2.68,2.01,1.42],
  rest:[1.32,.9,.63,.41,.47,.81,2.16,4.24,5.61,5.23,5.23,5.6,6.66,6.49,6.5,7.22,7.48,7.79,7.02,5.62,4.42,3.47,2.65,2.06]};
 const YO=['Yo!','Ay, watch it!','I’m WALKIN’ here!','Yo, my hoagie!','What’s ya problem?','Real nice.','Go Birds!','You good?','Jawn almost hit me!'];
 const CRY=['AAAAAAH!','RUN!','OH MY GOD!','HELP!','CALL 911!','NOOOO!','MOVE! MOVE!','GET AWAY!'],SHOT=['GUN! GUN!','RUN!','OH MY GOD!','GET DOWN!','CALL 911!','THEY’RE SHOOTING!','MOVE! MOVE!','AAAAAAH!'];
 /* Others who look and fear the same but go their own ways: {a, alarm} each (riders.js). */
 const looks=[],a=[],also=[],free=[],calls={},tell=(k,...v)=>{if(Crowd.excuse?.(k,...v))return;for(const f of calls[k]||[])f(...v)},to={};
 let ready=false,ways=[],list=0,want=0,green=[],lawn=0,parks=0,beat=0,fresh=0,spread=0,quiet=0,amount=1,last=null,eye=P;
 /* ---- the looks ---- */
 function look(w){
  const L=[0,1].map(l=>{
   const g=fuse(personParts(w,l),{limb:1,shared:false}),n=40,ph=new T3.InstancedBufferAttribute(new Float32Array(n*3),3);ph.setUsage(T3.DynamicDrawUsage);g.setAttribute('aPh',ph);
   const m=new T3.InstancedMesh(g,MAT.walk??=walkMat(),n);m.instanceMatrix.setUsage(T3.DynamicDrawUsage);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=!l;m.receiveShadow=true;m.name='People';m.userData.ph=ph;W.scene.add(m);return m
  });looks.push({w,L,n:0})
 }
 const badge=(w,s)=>({...w,girth:Build.snug(w),shirt:'#27477f',pants:'#161c28',shoe:'#111418',acc:'#161c28',skin:SKIN[s],x:[],long:false,shorts:false,top:'capb',hat:undefined,h:1});
 function init(){
  ready=true;const body=['m','f','h','f','m','f','m','f','h','f','m','m','f','m'],top=['beanie','bun','capb','braids','fro','bob','crop','pony','side','long','short','beanie','hijab','fro'],GIRTH=[0,.5,0,.8,.3,0,1,0,.2,.6,0,.7,.5,0],PEAR=[0,.5,0,1,0,0,0,0,.5,.5,0,.5,1,0]; // how heavy, and where (builds.js)
  for(let i=0;i<LOOK;i++){const w=whois({seed:i*37+11,body:body[i],skin:SKIN[i*5%7],girth:GIRTH[i],pear:PEAR[i]});w.top=top[i];w.x=w.x.filter(k=>k!=='hood'&&k!=='glasses');if(i%3===1)w.x.push('glasses');if(i===7)w.x.push('pin');look(w)}
  for(let i=0;i<COP;i++)look(badge(whois({seed:71+i,plain:1,body:i?'f':'m'}),i?3:0));
  Guns.people.push(()=>a);
  Guns.on('hit',e=>{const p=e.target;if(p.civ)hurt(p,e)});
  Guns.on('shot',e=>{if(!Guns.hook.silent?.(e?.gun??Guns.gun)){alarm(P.x,P.z,55,1);tell('shot')}});
  Walkways.traffic.push(add=>{const v=typeof Driver!=='undefined'&&Driver.on;if(v)add(v.x,v.z,-Math.sin(v.h)*v.v,-Math.cos(v.h)*v.v)})
 }
 /* ---- who is where ---- */
 function hour(zone){const L=/^(cc|old)$/.test(zone)?WALK.centre:WALK.rest,h=((W.day*24-.5)%24+24)%24,i=Math.floor(h),k=h-i;return Math.max(.03,(L[i]*(1-k)+L[(i+1)%24]*k)/Math.max(...L))}
 function wanted(){
  const h=hoodAt(eye.x,eye.z).k,n=CROWD[h]??4;
  return Math.min(MOST-6,Math.round((n*5.5+(n<3?5:9))*hour(h)*(W.weather==='rain'||W.weather==='snow'?.55:1)*amount*Math.min(1,ways.length/14)))
 }
 function survey(){
  ways=[];green=[];list=lawn=0;for(const r of Walkways.near(eye.x,eye.z,FAR))for(const w of r.sides||[]){const m=w.q[w.q.length>>1],d=Math.hypot(m.x-eye.x,m.z-eye.z);if(d>FAR+60)continue;if(r.park){green.push([w,lawn+=(w.s1-w.s0)/100*r.park.busy]);continue}const k=(w.s1-w.s0)*(.5+Math.min(m.hi-m.lo,3.2))*(r.foot?.3:1);ways.push([w,list+=k])}
 }
 /* The percent of a weekday's people on foot who are out in this hour. */
 const share=()=>{const h=((W.day*24-.5)%24+24)%24,i=Math.floor(h);return lerp(WALK.rest[i],WALK.rest[(i+1)%24],h-i)};
 const cry=p=>talk(p,pick(p.fear?.gun?SHOT:CRY),'#ffd8c8');
 const some=(L=ways,all=list)=>{const k=Math.random()*all;let i=0,j=L.length-1;while(i<j){const m=i+j>>1;L[m][1]<k?i=m+1:j=m}return L[i]?.[0]};
 const inPark=p=>!!p.way?.r?.park;
 function person(v,x,y,z,o){const p=make(v,x,y,z,o);p.lane=p.f;a.push(p);return p}
 function make(v,x,y,z,o){
  if(!ready)init();return {civ:1,i:'p'+v,v,w:looks[v].w,m:{visible:true,position:V3(),rotation:new T3.Euler(),scale:V3(1,1,1)},x,y,z,a:0,sc:v<LOOK?looks[v].w.h*rnd(.97,1.03):1,head:1.8,up:true,flat:false,hp:60,max:60,jolt:0,f0:0,ph:rnd(0,6),gv:0,hold:0,t:0,mode:'walk',f:rnd(.05,.8),d:Math.random()<.5?1:-1,sp:rnd(1.05,1.65),s:0,way:null,fear:0,wait:0,age:0,stuck:0,lost:0,turns:0,...o}
 }
 const open=(x,y,z,r=.3)=>{const q={x,y:y+.6,z};return !collide(q,r)};
 const flat=(x,y,z)=>{const g=Rebuild.ground(x,z,y+.1,0);return g&&Math.abs(g.h-y)<.6?g.h:null};
 const other=v=>(v+1+Math.floor(Math.random()*(LOOK-1)))%LOOK;
 /* A place to sit: the top of a stoop or a bench that is within reach of the sidewalk. */
 function seat(x,y,z){
  let b=null,l=5;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of COL.get(ckey(Math.floor(x/CC)+i,Math.floor(z/CC)+j))||[]){
   const h=o.y1-y;if(h<.4||h>.95||o.w<.35||o.d<.25||o.w>1.6||o.d>1.6||o.car)continue;const d=Math.hypot(o.x-x,o.z-z);if(d<l&&!a.some(p=>p.on===o)){l=d;b=o}}
  return b
 }
 function birth(first,park){
  const w=park?some(green,lawn):some();if(!w)return;const s=rnd(w.s0+1,w.s1-1);Walkways.spot(w,s,.5,to);const d=Math.hypot(to.x-eye.x,to.z-eye.z);
  if(d>FAR||d<(first?7:22)||!first&&d<75&&inView(to.x,to.z,3))return;
  if(park){ParkPeople.birth(w,s,{...to},first,{a,person,place,open,flat,other,LOOK});return}
  // a piece of sidewalk that leads nowhere is for standing about
  const shut=w.shut||Walkways.links(w,0)?.length===0&&Walkways.links(w,1)?.length===0,loiter=!w.r.foot&&Math.random()<.18;if(shut&&!loiter)return;
  const v=Math.floor(Math.random()*LOOK),side=Math.atan2(-to.nx,-to.nz);
  if(!loiter){
   const h=hoodAt(to.x,to.z).k;if(/^(cc|old|campus|south|north|west)$/.test(h)&&Math.random()<.035&&a.filter(p=>p.cop).length<2){person(LOOK+(Math.random()*COP|0),0,to.y,0,{way:w,s,cop:1,sp:1.05,f:.35,hp:90,max:90});return place(a.at(-1))}
   const p=person(v,0,to.y,0,{way:w,s});place(p);
   if(to.w>1.3&&Math.random()<.22){p.f=.15;const q=person(other(v),0,to.y,0,{way:w,s,d:p.d,sp:p.sp,f:.15+Math.min(.8,.85/to.w)});p.pal=q;q.pal=p;p.lane=.15;q.lane=q.f;place(q)}
   return
  }
  const k=Math.random(),x=to.x,z=to.z,y=to.y,nx=to.nx,nz=to.nz,W2=to.w/2;
  if(k<.45){ // talking in a group
   const n=k<.28?2:k<.4?3:4,r=n<3?.46:.62,cx=x+nx*Math.max(0,W2-r),cz=z+nz*Math.max(0,W2-r),t0=rnd(0,TAU);if(!open(cx,y,cz,r+.2)||flat(cx,y,cz)===null)return;
   for(let i=0,u=v;i<n;i++,u=other(u)){const t=t0+i*TAU/n;const X=cx+Math.sin(t)*r,Z=cz+Math.cos(t)*r;person(u,X,flat(X,y,Z)??y,Z,{way:w,s,mode:'stand',talk:1,a:t+Math.PI,face:t+Math.PI,until:rnd(60,300)})}
   return
  }
  if(k<.75){const o=seat(x+nx*2,y,z+nz*2);if(o){
   const out=(o.x-x)*nx+(o.z-z)*nz>0?1:-1,ex=-nx*out,ez=-nz*out,deep=Math.abs(ex*o.s+ez*o.c)>.7?o.d:o.w,fx=o.x+ex*Math.max(0,deep-.32),fz=o.z+ez*Math.max(0,deep-.32);
   person(v,fx,o.y1-.47,fz,{way:w,s,mode:'sit',on:o,a:Math.atan2(ex,ez),until:rnd(90,400)});return}}
  const e=Math.max(0,W2-.05),px=x+nx*e,pz=z+nz*e;const g=flat(px,y,pz);if(g===null||!open(px,g,pz,.25))return;
  person(v,px,g,pz,{way:w,s,mode:'stand',hold:k<.88?7:8,a:side+rnd(-.6,.6),until:rnd(40,240)})
 }
 function place(p){Walkways.spot(p.way,p.s,p.f,to);p.x=to.x;p.y=to.y;p.z=to.z;p.a=to.a+(p.d<0?Math.PI:0)}
 function drop(p){const i=a.indexOf(p);if(i>=0)a.splice(i,1);if(p.pal)p.pal.pal=null}
 /* ---- fear ---- */
 /* Somebody from elsewhere (riders.js) walks on along the nearest sidewalk. False: there is none. */
 function join(p){
  let b=null,l=12;for(const r of Walkways.near(p.x,p.z,30))for(const w of r.sides||[]){if(w.shut)continue;const s=Walkways.where(w,p.x,p.z);Walkways.spot(w,s,.5,to);const d=Math.hypot(to.x-p.x,to.z-p.z);if(d<l&&Math.abs(to.y-p.y)<1.5){l=d;b={way:w,s}}}
  if(!b)return false;const q=person(p.v,p.x,p.y,p.z,{...b,sp:p.sp,a:p.a,ph:p.ph,hp:p.hp,gv:p.gv,f0:p.f0});q.d=Math.random()<.5?1:-1;return true
 }
 /* Everybody within r of x, z runs from there. */
 function alarm(x,z,r=26,gun=0,far=gun?130:60){
  quiet=0;for(const p of a)if(p.up&&!p.fear&&!p.held&&Math.hypot(p.x-x,p.z-z)<r)scare(p,{x,z,gun,far});
  for(const o of also)o.alarm(x,z,r,gun,far)
 }
 function scare(p,from){
  if(p.cop){tell('cop',p,from);return}
  if(!p.way)return; // part of an event and on no sidewalk: the event itself says when they run (Events.release)
  if(p.pal){p.pal.pal=null;p.pal=null}
  from.at??=U.time.value;const l=p.l;
  // Still at the kerb: run along it. On the way over towards the danger: back again.
  if(p.mode==='cross'){if(!p.kerb){p.mode='walk';p.l=null}else if((l.x-p.x)*(from.x-p.x)+(l.z-p.z)*(from.z-p.z)>0){p.l={...l,x:l.px,z:l.pz,y:p.from[2],w:p.way,e:p.s*2>p.way.s0+p.way.s1?1:0};p.from=[p.x,p.z,p.y]}}
  else{if(p.mode!=='walk')p.s=Walkways.where(p.way,p.x,p.z);p.mode='walk'}
  p.pause=0;p.on=null;p.hold=0;p.talk=0;if(p.code===ParkPeople.GRASS)p.code=undefined;p.fear=from;p.ft=rnd(9,20);p.run=rnd(4.2,5.8);p.hush=rnd(0,1.2);away(p)
 }
 function away(p){const w=p.way;if(!w)return;Walkways.spot(w,p.s,p.f,to);if((Math.sin(to.a)*(p.fear.x-p.x)+Math.cos(to.a)*(p.fear.z-p.z))*p.d>0)p.d*=-1}
 const talk=(p,t,c='#fff')=>{if(Math.hypot(p.x-eye.x,p.z-eye.z)<34&&inView(p.x,p.z))Game.popW(V3(p.x,p.y+2.05,p.z),t,c)};
 function hurt(p,e){
  if(p.hp<=0){drop(p);alarm(p.x,p.z,30,1);tell('down',p,e);return}
  if(!p.up)return;tell('hurt',p,e);alarm(p.x,p.z,24,1);if(!p.fear)scare(p,{x:P.x,z:P.z,gun:1,far:130})
 }
 /* Somebody is hit by something other than a bullet: d the way they fly, v how fast it was. mine: the player did it. */
 function strike(p,dmg,d,v,mine){
  if(!p.up)return;p.hp-=dmg;Snd.play('hit');const dead=p.hp<=0;Impact.hit(p.x,p.y,p.z,'chest',dmg,d);
  p.up=true;Guns.knock(p,3.2,d,clamp(v,3,13),clamp(v*.3,1,4));if(dead)drop(p);
  alarm(p.x,p.z,22);if(mine)tell(dead?'down':'hurt',p,{car:1})
 }
 /* Back on their feet where they landed. */
 function rise(p,dt){
  if((p.wait-=dt)>0)return;const b=p.body?.P?.[0];if(b){const f=Rebuild.footing(b.x,b.z,p.y+1,2);if(f&&Math.abs(f.y-p.y)<1.5){p.x=b.x;p.z=b.z;p.y=f.y}}
  if(p.body&&Phys.a.includes(p.body))Phys.gone(p.body);p.body=null;p.flat=false;p.up=true;p.m.visible=true;p.mode=p.way?'walk':'stand';p.l=null;if(p.way)p.s=Walkways.where(p.way,p.x,p.z);p.lost=0;if(!p.held){p.fear=0;scare(p,{x:P.x,z:P.z,far:60})}
 }
 /* ---- a step ---- */
 /* Two who walk together turn round together. */
 const turn=p=>{p.d*=-1;if(++p.turns>2)p.lost=99;const q=p.pal;if(q&&q.way===p.way&&q.mode==='walk')q.d=p.d};
 function next(p){
  const e=p.d>0?1:0,L=Walkways.links(p.way,e);if(!L){p.pause=.4;if((p.stuck+=.4)>3){turn(p);p.stuck=0}return}
  p.stuck=0;let o=null,m=-1;
  for(const l of L){let k=(l.cross?.8:1)*(l.turn>2.6?.12:l.turn<.6?1.5:1)*(l.w.r.park?p.park?2:.6:l.w.r.foot?.35:1)*Math.random();if(p.fear){const x=p.fear.x-p.x,z=p.fear.z-p.z;k*=((l.x-p.x)*x+(l.z-p.z)*z)>.35*l.d*Math.hypot(x,z)?.05:1}if(k>m){m=k;o=l}}
  // Nowhere to run but back at it: stay there, out of breath.
  if(p.fear&&m<.05&&Math.hypot(p.x-p.fear.x,p.z-p.fear.z)>12){p.pause=rnd(1.5,3);return}
  if(!o){turn(p);return}
  // Whoever waits stands anywhere along the kerb, not all on one spot.
  const off=p.pal?rnd(-1,.3):rnd(-1,1),back=o.cross?rnd(0,.9):0;
  // Two who walk together go the same way.
  const dx=o.x-o.px,dz=o.z-o.pz,D=Math.hypot(dx,dz)||1;
  for(const q of p.pal?[p,p.pal]:[p]){
   q.off=off+(q===p?0:.75);let k=Math.max(0,o.first-.7-back);q.kx=o.px+(dx*k-dz*q.off)/D;q.kz=o.pz+(dz*k+dx*q.off)/D;
   // the kerb is round: off the roadway, or wait where the sidewalk ends
   for(let i=0;o.cross&&i<4&&Walkways.road(q.kx,q.kz);i++){if(i===3){q.kx=o.px;q.kz=o.pz}else{q.kx-=dx/D*.7;q.kz-=dz/D*.7}}
   q.mode='cross';q.l=o;q.from=[q.x,q.z,q.y];q.kerb=!o.cross;q.wt=0;q.look=0}
 }
 function arrive(p){const l=p.l;p.way=l.w;p.s=l.e?l.w.s1:l.w.s0;p.d=l.e?-1:1;p.f=p.lane;p.mode='walk';p.l=null;p.turns=0}
 function step(p,dt,d){
  p.age+=dt;let tx,tz,ty=p.y,sp=p.fear?p.run:p.sp,go=true;const near=d<45;
  if(p.fear){
   if((p.hush-=dt)<0&&quiet<=0){p.hush=rnd(2.5,6);quiet=.35;talk(p,pick(p.fear.gun?SHOT:CRY),'#ffd8c8')}
   if((p.ft-=dt)<0&&(d>30||p.ft<-15)||Math.hypot(p.x-p.fear.x,p.z-p.fear.z)>p.fear.far)p.fear=0
  }
  if(p.pause>0){p.pause-=dt;go=false}
  if(p.mode==='stand'||p.mode==='sit'){
   if((p.until-=dt)<0&&p.mode==='stand'){p.mode='walk';p.hold=0;p.talk=0}
   if(p.talk){if((p.t-=dt)<0){p.t=rnd(1.5,5);p.hold=Math.random()<.45?9:Math.random()<.3?8:0}p.a+=clamp(angDiff(p.a,p.face),-3*dt,3*dt)}
   p.gv=damp(p.gv,0,10,dt);return
  }
  if(p.mode==='cross'){
   const l=p.l,dx=l.x-l.px,dz=l.z-l.pz,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,off=l.cross?p.off:p.off*.5;
   if(!p.kerb){ // up to the kerb first, then for the light
    tx=p.kx;tz=p.kz;
    if(p.wt>0||Math.hypot(tx-p.x,tz-p.z)<.3||(p.late=(p.late||0)+dt)>6&&Math.hypot(tx-p.x,tz-p.z)<2){
     p.wt+=dt;go=false;if((p.look-=dt)<0){p.look=.25;const len=l.last-l.first+1.4,pace=clamp(len/11,p.sp,1.9);if(p.fear||Walkways.go(p.x,p.z,l.a,len,pace)){for(const q of[p,p.pal])if(q&&q.l===l&&!q.kerb){q.kerb=true;q.pace=pace;q.late=0}}else if(p.wt>75){for(const q of[p,p.pal])if(q&&q.l===l){q.mode='walk';q.d*=-1;q.l=null}return}}
     p.a+=clamp(angDiff(p.a,l.a),-4*dt,4*dt)
    }
   }else{
    tx=l.x-uz*off*.6;tz=l.z+ux*off*.6;if(l.cross&&!p.fear)sp=Math.max(sp,p.pace||0);
    if(Math.hypot(tx-p.x,tz-p.z)<.45){arrive(p);return}
   }
   const u=clamp(((p.x-l.px)*ux+(p.z-l.pz)*uz)/L);ty=p.from[2]+(l.y-p.from[2])*u
  }else{
   const w=p.way,b=p.pal;
   // Side by side: whoever is ahead waits a little. Once they are on different streets they are strangers.
   if(b&&b.mode==='walk'){if(b.way===w){const k=(p.s-b.s)*p.d;if(b.d!==p.d&&Math.abs(k)>9)p.pal=b.pal=null;else sp*=clamp(1-k*.3,.6,1.15)}else if(b.mode==='walk'&&Math.hypot(b.x-p.x,b.z-p.z)>12)p.pal=b.pal=null}
   if(go)p.s+=p.d*sp*dt;
   // A wall somebody else met here: turn round before it.
   if(w.shut){const k=w.shut.find(k=>(k.s-p.s)*p.d>0&&(k.s-p.s)*p.d<1.2);if(k){if(k.t<U.time.value){w.shut.splice(w.shut.indexOf(k),1);if(!w.shut.length)w.shut=null}else if(p.fear)p.pause=rnd(1,2);else turn(p)}}
   if(p.s<w.s0&&p.d<0||p.s>w.s1&&p.d>0){p.s=clamp(p.s,w.s0,w.s1);if(p.pal&&p.pal.mode==='cross')return;next(p);if(p.mode==='cross')return}
   p.f+=clamp((p.lane-p.f),-dt*.25,dt*.25);Walkways.spot(w,p.s,p.f,to);{const o=p.out||0;tx=to.x+to.nx*o;tz=to.z+to.nz*o;ty=to.y}
   const far=Math.hypot(tx-p.x,tz-p.z);if(far>1.5&&go)p.s-=p.d*sp*dt; // they are catching up with it
   if(p.lost<99)p.lost=far>3?p.lost+dt:0 // 99: up and down a dead end, off with them when nobody looks
  }
  if(!go){p.gv=damp(p.gv,0,10,dt);if(near)level(p,ty,dt);return}
  let ex=tx-p.x,ez=tz-p.z,e=Math.hypot(ex,ez),mv=Math.min(e,sp*1.15*dt);if(e>1e-4){ex/=e;ez/=e}
  const q={x:p.x+ex*mv,z:p.z+ez*mv,y:p.y+.6};
  if(near){
   // Somebody in the way, or the player: a step to the side.
   for(const o of a)if(o!==p&&o!==p.pal&&o.up){const x=o.x-q.x,z=o.z-q.z,l=x*x+z*z;if(l<1.1&&x*ex+z*ez>0){const k=Math.sign(x*ez-z*ex)||1;q.x+=-ez*k*dt*.9;q.z+=ex*k*dt*.9;p.lane=clamp(p.lane+k*(to.nx*-ez+to.nz*ex>0?1:-1)*dt*.6,.02,.95);if(l<.2){q.x-=x*dt*2;q.z-=z*dt*2}}}
   {const x=q.x-P.x,z=q.z-P.z,l=Math.hypot(x,z);if(l<.75&&l>.01&&Math.abs(P.y-p.y)<1.5&&!Rebuild.flight){q.x+=x/l*(.75-l);q.z+=z/l*(.75-l)}}
   const hx=q.x,hz=q.z;collide(q,.26);
   if(Math.hypot(q.x-hx,q.z-hz)>mv*.4){
    // Round a stoop on the kerb's side, round a pole on whichever side they slipped to.
    p.stuck+=dt;const k=(q.x-hx)*to.nx+(q.z-hz)*to.nz;p.out=clamp((p.out||0)+(k>mv*.3?1:-1)*dt*1.6,-.7-p.f*Math.min(to.w,2),.6);if(p.stuck>2.2){p.stuck=0;p.out=0;if(p.mode==='cross'){if(p.kerb)arrive(p);else{p.mode='walk';p.d*=-1;p.l=null}}else{(p.way.shut??=[]).push({s:p.s,t:U.time.value+90});turn(p);p.lane=rnd(.1,.8)}}}else{p.stuck=Math.max(0,p.stuck-dt);if(p.out)p.out=Math.abs(p.out)<.02?0:p.out-Math.sign(p.out)*Math.min(Math.abs(p.out),dt*.3)}
  }
  const vx=q.x-p.x,vz=q.z-p.z,v=Math.hypot(vx,vz)/Math.max(dt,.001);p.x=q.x;p.z=q.z;
  if(v>.25)p.a+=clamp(angDiff(p.a,Math.atan2(vx,vz)),-6*dt,6*dt);p.gv=damp(p.gv,v/1.45,8,dt);
  if(d<75)level(p,ty,dt);else p.y=ty
 }
 /* Their feet on the real ground, asked for a few times a second. */
 function level(p,ty,dt){if((p.lt=(p.lt||0)-dt)<0){p.lt=.12+Math.random()*.08;const g=Rebuild.ground(p.x,p.z,p.y+.1,0);p.gy=g&&Math.abs(g.h-p.y)<.8?g.h:ty}p.y=damp(p.y,p.gy??ty,14,dt)}
 /* ---- the player's car ---- */
 function car(dt){
  const v=typeof Driver!=='undefined'&&Driver.on;if(!v)return;const s=Math.hypot(v.rd?.vx||0,v.rd?.vz||0)||Math.abs(v.v);if(s<1)return;
  const S=CarCrash.size(v.K),sn=Math.sin(v.h),cs=Math.cos(v.h),k=Math.sign(v.v)||1,D=V3(-sn*k,.28,-cs*k);
  for(const p of [...a]){
   if(!p.up)continue;const x=p.x-v.x,z=p.z-v.z;if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(p.y-v.h0)>2)continue;const lat=x*cs-z*sn,al=x*D.x+z*D.z;
   if(Math.abs(lat)<S.w+.22&&Math.abs(al)<S.L+.25){if(s>3.2)strike(p,Math.max(0,s-3)*9,D,s*.95,true);continue}
   // out of the way of one that comes at them
   if(s>3&&al>0&&al<s*.9+2&&Math.abs(lat)<S.w+.8){const u=(Math.sign(lat)||1)*dt*3.4;p.x+=cs*u;p.z-=sn*u;p.gv=2.4;if(!(p.yo>0)){p.yo=4;if(Math.random()<.6)talk(p,pick(YO));if(s>11)scare(p,{x:v.x,z:v.z,far:26})}}
  }
 }
 /* ---- every frame ---- */
 /* still: the night everything stops (story8.js). People are there and don't move. */
 let still=false;
 function update(dt,view){
  if(!ready)init();eye=view;eyeSync();beat++;quiet-=dt;
  // somewhere else all of a sudden: start over
  if(last&&Math.hypot(view.x-last.x,view.z-last.z)>90){for(const p of [...a])if(!p.held)drop(p);fresh=0;ways=[];green=[]}
  last={x:view.x,z:view.z};
  // one street at a time, nearest first and a millisecond a frame
  {let b=null,l=FAR+40;for(const r of (Walkways.near(view.x,view.z,FAR)))if(!r.sides&&(!r.park||ParkPeople.ready(r))){const q=Walkways.on(r,r.len/2),d=Math.hypot(q[0]-view.x,q[1]-view.z)-r.len/2;if(d<l){l=d;b=r}}if(b)Walkways.build(b,fresh<1?4:1)}
  if((fresh+=dt)<3?beat%4===0:beat%30===0){survey();want=wanted();const h=view.y-(Rebuild.surface(view.x,view.z)??view.y);parks=ParkPeople.wanted(lawn,hour('rest'))*amount|0;if(h>220)want=parks=0;want=Math.min(want,MOST-6-parks)}
  const first=fresh<4;let walks=0,strolls=0;for(const p of a)inPark(p)?strolls++:walks++;
  for(let i=first?6:2;i--&&walks<want&&ways.length;walks=a.length-strolls)birth(first);
  if(lawn)for(let i=first?6:1,n=a.length;i--&&strolls<parks;strolls+=a.length-n,n=a.length)birth(first,true);
  car(dt);
  for(const p of [...a]){
   const d=Math.hypot(p.x-view.x,p.z-view.z);if(p.yo>0)p.yo-=dt;p.jolt=Math.max(0,p.jolt-dt*5);if(p.burn)Guns.burning(p,dt);
   if(!p.held&&!p.keep&&(d>GONE||p.lost>9&&(d>90||!inView(p.x,p.z))||(inPark(p)?strolls>parks+8:walks>want+8)&&d>50&&!inView(p.x,p.z))){drop(p);continue}
   if(!p.up){if(p.flat)rise(p,dt);else drop(p);continue}
   p.f0=Math.min(1,p.f0+dt*(first?4:1.1));if(p.held||still&&p.set)continue;p.set=1;
   // whoever nobody sees moves every third frame
   p.lag=(p.lag||0)+dt;if(d>18&&!inView(p.x,p.z,5)&&(beat+p.ph*7|0)%3&&p.lag<.2)continue;const t=p.lag;p.lag=0;step(p,Math.min(t,.25),d)
  }
  // fear jumps over to whoever is next to them
  if((spread-=dt)<0){spread=.25;const L=a.filter(p=>p.fear&&U.time.value-p.fear.at<9);if(L.length&&L.length<a.length)for(const p of a)if(!p.fear&&p.up&&!p.held&&!p.cop)for(const q of L)if(q.fear&&Math.abs(q.x-p.x)<6&&Math.abs(q.z-p.z)<6&&Math.hypot(p.x-q.fear.x,p.z-q.fear.z)<q.fear.far*.6){scare(p,q.fear);break}}
  ParkPeople.update(dt,a,eye);draw()
 }
 const _q=new T3.Quaternion(),_u=V3(0,1,0),_m=new T3.Matrix4(),_p=V3(),_s=V3();
 function draw(){
  for(const l of looks)for(const m of l.L)m.count=0;const near=[],all=also.length?a.concat(...also.map(o=>o.a)):a;for(const p of all)if(p.up)near.push(Math.hypot(p.x-EYE.p.x,p.z-EYE.p.z));const close=near.length>16?Math.min(24,near.sort((x,y)=>x-y)[16]):24;
  for(const p of all){
   if(!p.up||p.mesh||!inView(p.x,p.z,30))continue;const m=looks[p.v].L[Math.hypot(p.x-EYE.p.x,p.z-EYE.p.z)<close?0:1],i=m.count;if(i>=40)continue;m.count++;
   _q.setFromAxisAngle(_u,p.a);_m.compose(_p.set(p.x,p.y+.02,p.z),_q,_s.setScalar(p.sc));m.setMatrixAt(i,_m);
   const c=p.code??(p.mode==='sit'?-1:gait(p.gv,p.gv>1.2?0:p.hold)),r=running(c);if(r!==!!p.rn){p.rn=r;p.ph=runPhase(p.ph,r)}const A=m.userData.ph.array;A[i*3]=p.ph;A[i*3+1]=c;A[i*3+2]=p.f0
  }
  for(const l of looks)for(const m of l.L){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.userData.ph.needsUpdate=true}}
 }
 function clear(){for(const p of [...a])drop(p);fresh=0}
 return {a,also,make,join,share,cry,tell,update,alarm,scare,strike,drop,person,clear,talk,badge,LOOK,on(k,f){(calls[k]??=[]).push(f)},get still(){return still},set still(v){still=!!v},get want(){return want+parks},get parks(){return parks},get amount(){return amount},set amount(v){amount=v;fresh=0;want=wanted();parks=ParkPeople.wanted(lawn,hour('rest'))*v|0;for(const p of [...a])if(a.length>want+parks)drop(p)}}
})();
