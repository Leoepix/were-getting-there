/* police.js: the police of the original game (cars.js, law.js, dispatch.js,
   posse.js, pursuit.js) on the 1:1 map.

   A crime only counts once the police know. An officer who sees it, or hears a
   shot close by, is after the player at once. Otherwise somebody who saw or
   heard it calls 911, which takes some seconds; put the callers down and there
   is no call. With nobody about there is no heat at all.

   Then as many patrol cars come as the heat has dots (six at five dots), from
   different sides and from out of sight. Losses are made good slowly. Two
   officers get out of each, spread round the player, warn, use a taser, warn
   once more, and only from two dots on do they shoot, from behind their car if
   it is near. Stand still beside one and you are taken away. From three dots on
   they block the road ahead of a fast car.

   They only know what they see. Noticing somebody takes a moment, longer far
   off, in a crowd or in a car they don't know. Out of sight they search round
   the place they last saw the player: some on foot, some by car. The clock runs
   twice as fast outside that area, and at the end of it they give up.

   Some of the people on the street are officers on their round (crowd.js). They
   join in when they see it. Officers have a level, so they are worth skill XP. */
'use strict';
const Police=(()=>{
 const P=Game.P,men=[],cars=[],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 let ready=false,on=true,n=0,t=0,ct=0,box=0,met=false,age=0,send=0,last={x:0,z:0},stage=0,contact=0,attempt=0,nextShot=0,hot=false,zap=null,siren=0,note=0,el,was='',busy=false,safe=0,slow=0,extra=0,budget=0,frame=0,call=null,bodies=0,fallen=0,heardOf=0,known=null,plain=1,mix=0,hint=0,blocked=0,told=0,told2=0,here=false;
 /* street-skills.js: veil() nobody can see the player, plain() how easily they are noticed, quiet() nobody here calls, lost() they got away */
 const hook={};
 const CARS=[0,1,2,3,4,6],EVERY=[0,14,11,9,7,5];
 const driving=()=>typeof Driver!=='undefined'&&Driver.on||null;
 const pace=()=>{const v=driving();return v?Math.abs(v.v):Math.hypot(P.kx,P.kz)};
 function init(){
  ready=true;el=document.createElement('div');el.id='heat';el.style.cssText='position:fixed;z-index:30;color:#fff;top:22px;right:22px;pointer-events:none';document.body.append(el);
  Guns.people.push(()=>men);{const f=Guns.hook.damage;Guns.hook.damage=e=>{f?.(e);if(e.q.swat&&!e.melee)e.dmg=Swat.hit(e.q,e.dmg,e)}}
  Guns.on('hit',e=>{const o=e.target;if(!men.includes(o))return;o.cd=Math.max(o.cd,.35);if(o.hp>0)offence(2,'Assaulting an officer',o)});
  Guns.on('down',e=>{const o=e.target;if(men.includes(o)){lose(o);killed()}});
  Crowd.on('shot',()=>offence(1,'Shots fired',null,110));
  Crowd.on('hurt',(p,e)=>p.cop?offence(2,'Assaulting an officer',p):offence(1,e?.car?'Hit and run':'Assault'));
  Crowd.on('down',(p,e)=>p.cop?killed():offence(++bodies>2?3:2,e?.car?'Somebody’s been run over':'Somebody’s down'));
  Crowd.on('cop',p=>{if(n)join(p)});
  Hero.on('ko',()=>clear())
 }
 /* ---- who knows about it ---- */
 const where=()=>({x:P.x,z:P.z}),area=()=>35+n*12,need=()=>10+n*5;
 /* Something that deserves this many dots. who: an officer it was done to. loud: how far it is heard, m. */
 function offence(to,why,who,loud=0){
  if(!on||busy)return;to=Math.min(5,to);const shot=why==='Shots fired';
  // While they look at the player there is nothing to report, only to add.
  if(who||here&&n){raise(to,why,who);if(shot||who)open();return}
  const spot=o=>{const d=dist(o,P);return d<(loud?70:45)&&(loud&&d<40||(o.a===undefined||d<8||Math.abs(angDiff(o.a,Math.atan2(P.x-o.x,P.z-o.z)))<1.5)&&sight(o,70))};
  if(men.some(o=>o.up&&spot(o))||cars.some(c=>!c.men&&!c.dead&&spot(c))||Crowd.a.some(p=>p.cop&&p.up&&spot(p))||typeof Heavy!=='undefined'&&Heavy.sees()){raise(to,why);if(shot)open();return}
  if(call){if(to>call.to){call.to=to;call.why=why}if(loud||dist(call,P)<30){call.x=P.x;call.z=P.z}return}
  if(hint>0&&to<=told2)return;hint=2;told2=to;
  // Whoever saw it, nearest first. Looking costs a little, so a few are enough.
  const L=Crowd.a.concat(typeof Riders!=='undefined'?Riders.a:[]).filter(p=>p.civ&&!p.cop&&p.hp>0&&!p.prey&&dist(p,P)<Math.max(45,loud)).sort((a,b)=>dist(a,P)-dist(b,P)),w=[];
  for(const p of L.slice(0,16)){if(loud||dist(p,P)<6||sight(p,45))w.push(p);if(w.length>4)break}
  if(w.length&&hook.quiet?.()){if(!n)UI.toast('Nobody saw a thing','Your block looks out for you.',2.4);return}
  if(!w.length&&loud<200){if(!n)UI.toast('Nobody saw that','No witnesses, no police.',2.2);return}
  call={to,why,x:P.x,z:P.z,w,t:w.length?w.length>4?4.5:7:10}
 }
 /* They saw the player shoot, or were shot at. Until the chase is over there are no warnings and no Taser: whoever sees them fires, at one dot as at five. */
 function open(){if(!n||hot)return;hot=true;zap=null;shout('Shots fired! Take them down!')}
 /* The call goes on while one of them can still talk. */
 function phone(dt){
  const c=call;if(!c)return;
  if(c.w.length){c.w=c.w.filter(p=>p.hp>0);if(!c.w.length){call=null;if(!n)UI.toast('The call was cut off','The police know nothing.',2.6);return}
   const p=c.w.find(p=>p.up);if(!p)return;if(!c.said||!c.said.up){c.said=p;Crowd.talk(p,pick(['911? You gotta come quick!','Yo, I’m calling the cops!','Hello, 911?','Police? Right now, please!']),'#ffd23f')}}
  if((c.t-=dt)>0)return;call=null;raise(c.to,c.why,null,c)
 }
 /* ---- heat ---- */
 /* at: where it was reported. Without it an officer saw it. */
 function raise(to,why,who,at){
  if(!on||busy)return;const had=n;n=Math.min(5,Math.max(n,to));last=at?{x:at.x,z:at.z}:where();call=null;
  if(!at||!had)t=0;
  if(!had){report();known=driving();send=[0,5,4,3,2,2][n];age=0;met=false;Snd.play('alarm');UI.toast('Heat',at?why+'. Somebody called it in.':why+'. The police saw it.',4)}else if(n>had){send=Math.min(send,3);UI.toast('Heat '+'●'.repeat(n),why,2.4)}
  if(who)join(who);if(n>had||who)for(const p of [...Crowd.a])if(p.cop&&p.up&&dist(p,P)<60&&sight(p,60))join(p);draw()
 }
 /* k dots more, for everything outside this file. */
 function crime(k,why,who,loud){if(!k&&!who||ct>0&&n>=2&&k)return;if(k)ct=1.2;offence(n?n+k:Math.max(k,1),why,who,loud)}
 const killed=()=>{fallen++;offence(Math.max(fallen>7?5:fallen>2?4:3,Math.min(n,5)),'Officer down',true)};
 function report(){contact=attempt=stage=0;nextShot=0;zap=null}
 function calm(a,b){
  const had=n;n=0;t=0;box=0;call=null;hot=false;bodies=fallen=0;here=false;report();for(const c of cars)c.bye=1;for(const o of men){o.los=false;o.aw=0;o.seek=null;o.bye=o.bye||0;o.cover=null}
  if(had&&a){UI.toast(a,b||'',3.4);Snd.play('good')}draw()
 }
 function clear(){calm();shut.length=0;for(const o of [...men])lose(o,true);for(const c of [...cars])scrap(c)}
 const clean=()=>dist(P,last)>area();
 function status(){
  const left=Math.max(0,Math.ceil((need()-t)/pace2()));
  if(!n)return call?{level:0,state:'call',left:Math.max(0,Math.ceil(call.t)),text:'Somebody is calling 911'}:{level:0,state:'none',left:0,text:''};
  if(box>0)return {level:n,state:'held',left:Math.ceil(3-box),text:'Being detained'};
  if(here||met&&t<.6)return {level:n,state:'seen',left,text:'They see you'};
  if(!met&&t<=0)return {level:n,state:'coming',left,text:'They’re on the way'};
  return clean()?{level:n,state:'clear',left,text:'Clear of the search… '+left}:{level:n,state:'search',left,text:'Searching this area… '+left}
 }
 function draw(){
  if(!el)return;const o=status(),s=o.level?`<b>HEAT</b> ${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5-n)}<span>${o.text}</span>`:o.text?`<b>911</b><span>${o.text}… ${o.left}</span>`:'';
  if(s!==was){was=s;el.innerHTML=s;el.dataset.state=o.state;el.style.display=s?'block':'none'}
 }
 /* How fast they lose interest: faster away from where they look, on a train, and in a car they don't know. */
 const pace2=()=>(Game.save.items.hush?2:1)*Math.max(1,Hero.inside()?2.2:1,clean()?2:1,driving()&&driving()!==known?1.6:1);
 /* ---- officers ---- */
 /* Dressing one takes some milliseconds, so there are LOOKS of each kind, dressed
    one a frame before the first patrol car is there. Officers of one look share
    its shape on the graphics card; bodies nobody uses any more wait in spare. */
 const LOOKS=5,dress={pistol:[],m4:[],swat:[]},spare=[];
 function wear(gun){
  const L=dress[gun],i=L.length,v=gun!=='pistol',w={...Crowd.badge(whois({seed:i*17+5,plain:1,body:i%3===1?'f':'m'}),i*4%7),shirt:v?'#20262e':'#27477f',long:v,top:'crop'};
  const m=kitFriend({h:1,w,right:1,look:q=>{if(gun==='swat'){q.dome(0, 1.7, 0, .185, '#14171c', { sy: 1.05 }); q.box(0, 1.69, .168, .24, .1, .05, '#5f7f96'); for (const x of [-1, 1]) q.box(x * .175, 1.64, 0, .04, .16, .15, '#0c0e12'); q.box(0, 1.25, 0, .5, .5, .4, '#171b21'); q.box(0, 1.3, .205, .36, .1, .02, '#dfe5ec'); for (const x of [-.14, 0, .14]) q.box(x, 1.1, .215, .1, .16, .06, '#0c0e12'); for (const x of [-1, 1]) { q.box(x * .11, .5, .1, .13, .15, .06, '#0c0e12'); q.box(x * .27, 1.42, 0, .14, .12, .22, '#171b21'); } q.box(0, .95, 0, .42, .09, .3, '#0c0e12');return}q.dome(0,1.735,0,.166,'#141b2b');q.box(0,1.745,.17,.22,.02,.13,'#0c111c');q.box(0,1.79,.155,.05,.05,.02,'#ffd34d');q.box(.09,1.36,.17,.05,.06,.02,'#ffd34d');q.box(0,.95,0,.35,.07,.24,'#0e1116');if(v)q.box(0,1.24,0,.4,.4,.3,'#12161c')},
   hand:q=>{q.base=new T3.Matrix4().makeBasis(V3(-1,0,0),V3(0,0,1),V3(0,1,0)).setPosition(-.235,.8,.03);GUNM[gun==='pistol'?'sidearm':gun==='swat'?'m4':gun](q);q.base=null}});
  L.push({w,g:m.geometry})
 }
 function mesh(gun){
  const L=dress[gun];if(!L.length)wear(gun);const k=L[Math.random()*L.length|0],i=spare.findIndex(o=>o.look===k);let e=i<0?null:spare.splice(i,1)[0];
  if(!e){
   const g=new T3.BufferGeometry(),ph=new T3.InstancedBufferAttribute(new Float32Array([rnd(0,6),0,1]),3);for(const a in k.g.attributes)g.setAttribute(a,k.g.attributes[a]);g.setAttribute('aPh',ph);g.setIndex(k.g.index);g.userData.shared=true;
   const m=new T3.InstancedMesh(g,MAT.walk,1);m.setMatrixAt(0,new T3.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.name='Officer';let was=false;
   m.userData.walk=(v,hold=0)=>{const c=v<.95?hold*10+v:gait(v*2.2,hold),r=running(c);if(r!==was){was=r;ph.array[0]=runPhase(ph.array[0],r)}ph.array[1]=c;ph.needsUpdate=true};e={m,w:k.w,look:k}
  }
  e.m.visible=true;e.m.scale.set(1,1,1);W.scene.add(e.m);return e
 }
 function officer(x,y,z,a,o={}){
  const gun=n>=4?'m4':'pistol',seed=Math.random()*1e5|0,body=mesh(o.swat?'swat':gun),{m,w}=body,level=Skills.me(),hp=(gun==='m4'?150:90)*Skills.foe(level).hp;
  const q={i:'c'+seed,cop:1,m,w,wear:body,gunk:gun,level,hp,max:hp,head:1.8,sc:1,up:true,flat:false,jolt:0,burn:null,x,y,z,a,cd:rnd(.7,1.6),side:Math.random()<.5?1:-1,v:0,turn:0,los:false,car:null,look:0,...o};men.push(q);return q
 }
 /* An officer on their round has seen it. */
 function join(p){if(!Crowd.a.includes(p)||men.length>18)return;Crowd.drop(p);officer(p.x,p.y,p.z,p.a,{beat:1})}
 function lose(o,all){
  const i=men.indexOf(o);if(i>=0)men.splice(i,1);W.scene.remove(o.m);if(o.wear)spare.push(o.wear);o.wear=null;if(o.car&&!all&&o.hp<=0)o.car.lost=(o.car.lost||0)+1;if(o.body&&(all||o.flat)&&Phys.a.includes(o.body))Phys.gone(o.body)
 }
 /* Out of both front doors, and out of the back of a van as well. */
 function out(c){
  c.men=1;c.v=0;solid(c,true);for(const [s,b]of c.swat?[[-1,1],[1,1],[-1,-1.6],[1,-1.6]]:[[-1,0],[1,0]]){const w=c.swat?2.05:1.75,x=c.x+Math.cos(c.a)*s*w+Math.sin(c.a)*b,z=c.z-Math.sin(c.a)*s*w+Math.cos(c.a)*b,q={x,z,y:c.y+.6};collide(q,.35);const g=Rebuild.ground(q.x,q.z,c.y,0);officer(q.x,g?.h??c.y,q.z,c.a,{car:c,side:s,swat:c.swat,foot:dist(c,last)>36})}
 }
 const eyes=V3(),to=V3();
 /* Is there nothing solid between this one and the player? */
 function sight(o,range,low=1.6){
  const d=dist(o,P);if(hook.veil?.()||d>range||Math.abs(P.y-o.y)>9||Hero.inside())return false;eyes.set(o.x,o.y+low,o.z);to.set(P.x,P.y+1.25,P.z).sub(eyes);const L=to.length();if(L<.8)return true;to.divideScalar(L);
  if(Guns.wall(eyes,to,L)<L-.9)return false;
  for(let u=6;u<L-2;u+=6){const g=Rebuild.sample(eyes.x+to.x*u,eyes.z+to.z*u);if(g!==null&&g>eyes.y+to.y*u+.2&&g<P.y+1.6)return false}return true
 }
 const facing=(o,half)=>Math.abs(angDiff(o.a,Math.atan2(P.x-o.x,P.z-o.z)))<=half;
 /* Seen at once from close by or while they are on to the player, else it takes up to a second and a half. */
 function observe(dt){
  let seen=false;const v=driving();
  if((mix-=dt)<0){mix=.4;let k=0;if(!v&&pace()<2.2&&!(ct>0))for(const p of Crowd.a)if(p.up&&!p.fear&&dist(p,P)<7)k++;plain=v&&v!==known?.5:k>3?.55:1;if(U.night.value>.5)plain*=.8;plain*=hook.plain?.()??1}
  const hot=met&&t<2.5;for(const o of [...men,...cars]){
   const foot=!!o.cop;if(foot?!o.up||o.bye:o.bye||o.men||o.dead){o.los=false;continue}
   if((o.look-=dt)<0){
    o.look=.12+Math.random()*.05;const d=dist(o,P),far=(foot?42:55)*(hot?1:plain),raw=facing(o,o.los?1.5:foot?.95:.75)&&sight(o,far)||foot&&d<2.5&&sight(o,3);
    o.aw=raw?hot||d<9?1:Math.min(1,(o.aw||0)+.14/(d/32)):Math.max(0,(o.aw||0)-.07);o.los=raw&&o.aw>=1
   }if(o.los)seen=true
  }
  if(typeof Heavy!=='undefined'&&Heavy.sees())seen=true; // the helicopter and the tank tell everybody
  // They saw which way the player went, for a moment.
  if(seen){known=v;last=where()}else if(met&&t<1.2)last=where();
  return here=seen
 }
 /* A place on a sidewalk to look at, no more than R from where the player was last seen. */
 function corner(R){
  const L=[];for(const q of Walkways.near(last.x,last.z,R))for(const w of q.sides||[])L.push(w);
  for(let i=0;i<8&&L.length;i++){const w=L[Math.random()*L.length|0],q=Walkways.spot(w,rnd(w.s0,w.s1),.5,{});if(dist(q,last)<R)return {x:q.x,z:q.z}}
  const a=rnd(0,TAU),k=rnd(5,R*.6);return {x:last.x+Math.sin(a)*k,z:last.z+Math.cos(a)*k}
 }
 /* ---- on foot ---- */
 function free(a,b,y){
  const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<.5)return true;const d=V3(dx/L,0,dz/L);
  for(const s of[-.32,.32])if(Guns.wall(V3(a.x-d.z*s,y+.7,a.z+d.x*s),d,L)<L-.3)return false;return true
 }
 /* The streets are looked up round one place for everybody: asking for another place each time costs milliseconds. */
 const hub=()=>n?last:P,shut=[];
 /* The way by street. Where a car got stuck (a street that ends at a bank, say) nobody else tries. */
 function way(a,b){
  const h=hub(),L=Walkways.net(h.x,h.z);if(shut.length&&L.shut!==shut.length){L.shut=shut.length;for(const q of shut)for(const p of L.p)if(Math.hypot(p.x-q.x,p.z-q.z)<7)p.to=[]}
  if(shut.length){const i=L.at(a.x,a.z,40,p=>p.to.length);if(i>=0)a=L.p[i]}
  return Walkways.route(a,b,h)
 }
 /* The next point on the way to q: straight there, or along the streets. */
 function toward(o,q){
  const now=U.time.value;let w=o.nav;
  if((!w||now>w.t||Math.hypot(w.x-q.x,w.z-q.z)>Math.max(2,dist(o,q)*.2))&&budget>0){
   budget--;w=o.nav={x:q.x,z:q.z,t:now+.6+Math.random()*.3,p:null};
   if(!free(o,q,o.y)){const L=way(o,q);if(L?.length){let i=Math.min(5,L.length-1);while(i>0&&!free(o,L[i],o.y))i--;w.p=L[i];if(Math.hypot(w.p.x-o.x,w.p.z-o.z)<1.2)w.p=L[Math.min(i+1,L.length-1)]}}
  }
  return w?.p&&Math.hypot(w.p.x-o.x,w.p.z-o.z)>1?w.p:q
 }
 /* Something low or awkward stops them: a look round over a fine grid, at most 9 m out, for the
    way that gets nearest to g. Only for whoever is held up, a few times a second at most. */
 function detour(o,g){
  const C=.6,N=31,M=15,G=new Float32Array(N*N).fill(1e9),from=new Int16Array(N*N).fill(-1),ok=new Int8Array(N*N),open=[M*N+M],at=k=>[o.x+(k%N-M)*C,o.z+((k/N|0)-M)*C];let best=M*N+M,near=Math.hypot(g.x-o.x,g.z-o.z);G[best]=0;
  const far=k=>{const [x,z]=at(k);return Math.hypot(g.x-x,g.z-z)},can=k=>{if(!ok[k]){const [x,z]=at(k),f=Rebuild.ground(x,z,o.y,0);ok[k]=f&&Math.abs(f.h-o.y)<1.2&&!collide({x,z,y:o.y+.6},.34)?1:-1}return ok[k]>0};
  for(let n=0;n<420&&open.length;n++){
   let m=0;for(let i=1;i<open.length;i++)if(G[open[i]]+far(open[i])<G[open[m]]+far(open[m]))m=i;const k=open.splice(m,1)[0],d=far(k);if(d<near-.1){near=d;best=k}if(d<.7)break;
   const u=k%N,v=k/N|0;for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){if(u+a<0||v+b<0||u+a>=N||v+b>=N)continue;const j=k+a+b*N,c=G[k]+C*Math.hypot(a,b);if(c<G[j]&&can(j)&&(!a||!b||can(k+a)&&can(k+b*N))){if(G[j]>1e8)open.push(j);G[j]=c;from[j]=k}}
  }
  const L=[];for(let k=best;from[k]>=0;k=from[k]){const [x,z]=at(k);L.unshift({x,z})}return L
 }
 function walk(o,q,sp,dt){
  const d=Math.hypot(q.x-o.x,q.z-o.z);if(d<.25)sp=0;o.want=sp;let g=sp>0&&!q.near?toward(o,q):q;
  if(sp>0){if(Math.hypot(o.x-(o.px??1e9),o.z-(o.pz??1e9))>.8){o.px=o.x;o.pz=o.z;o.held=0}else if((o.held+=dt)>.7&&budget>0){budget=0;o.held=-1;o.round=detour(o,g)}}
  if(o.round){while(o.round.length&&Math.hypot(o.round[0].x-o.x,o.round[0].z-o.z)<.4)o.round.shift();if(o.round.length&&sp>0)g=o.round[0];else o.round=null}
  const l=Math.hypot(g.x-o.x,g.z-o.z)||1,b=o.turn>0&&!o.round?1.2*o.side:0;o.turn-=dt;
  const ux=((g.x-o.x)*Math.cos(b)-(g.z-o.z)*Math.sin(b))/l,uz=((g.x-o.x)*Math.sin(b)+(g.z-o.z)*Math.cos(b))/l,mv=Math.min(sp*dt,l),n1={x:o.x+ux*mv,z:o.z+uz*mv,y:o.y+.6};
  for(const e of men)if(e!==o&&e.up){const x=n1.x-e.x,z=n1.z-e.z,k=Math.hypot(x,z);if(k<.9&&k>.01){n1.x+=x/k*(.9-k)*.5;n1.z+=z/k*(.9-k)*.5}}
  {const x=n1.x-P.x,z=n1.z-P.z,k=Math.hypot(x,z);if(k<.7&&k>.01&&!driving()){n1.x+=x/k*(.7-k);n1.z+=z/k*(.7-k)}}
  collide(n1,.34);const f=Rebuild.ground(n1.x,n1.z,o.y,0);
  if(f&&f.h-o.y<.55&&f.h-o.y>-2){const v=Math.hypot(n1.x-o.x,n1.z-o.z)/Math.max(dt,.001);if(sp>0&&v<sp*.4&&!(o.turn>0)){o.turn=.7;if(Math.random()<.4)o.side*=-1}o.x=n1.x;o.z=n1.z;o.y=f.h<o.y-.4?Math.max(f.h,o.y-6*dt):damp(o.y,f.h,14,dt);o.v=damp(o.v,v,8,dt)}else{o.turn=.8;o.side*=-1;o.v=damp(o.v,0,8,dt)}
  return {d,a:Math.atan2(ux,uz)}
 }
 /* Somewhere down the street, away from the player. */
 function beyond(o){const L=Walkways.net(hub().x,hub().z).p;let b=null;for(let i=0;i<12;i++){const p=L[Math.random()*L.length|0];if(p&&dist(p,o)>30&&(!b||dist(p,o)-dist(p,P)<dist(b,o)-dist(b,P)))b=p}return b?{x:b.x,z:b.z}:{x:o.x+Math.sin(o.a)*40,z:o.z+Math.cos(o.a)*40}}
 const door=(o,c)=>{const s=o.side||1;return {x:c.x+Math.cos(c.a)*s*1.7+Math.sin(c.a)*.4,z:c.z-Math.sin(c.a)*s*1.7+Math.cos(c.a)*.4}};
 function man(o,dt){
  o.jolt=Math.max(0,o.jolt-dt*5);if(o.burn)Guns.burning(o,dt);if(!men.includes(o))return;
  if(!o.up){
   if(o.flat&&(o.wait-=dt)<=0){const b=o.body?.P?.[0],f=b&&Rebuild.footing(b.x,b.z,o.y+1,2);if(f){o.x=b.x;o.z=b.z;o.y=f.y}if(o.body&&Phys.a.includes(o.body))Phys.gone(o.body);o.body=null;o.flat=false;o.up=true;o.m.visible=true}return
  }
  const v=driving(),d=dist(o,P),home=o.car&&cars.includes(o.car)?o.car:null,post=home?.block>age&&!o.los;let q=last,sp=Math.hypot(last.x-o.x,last.z-o.z)>25?5.2:3,face=null,aim=0;
  // Over, or the player drove off: back into the car.
  // The same when they get left behind on foot: by car they are quicker.
  if(o.los||!n||t<2)o.seek=null;
  // Every second car goes round the block instead of searching on foot.
  const sweep=n&&home&&met&&t>7&&cars.indexOf(home)%2&&dist(o,home)<60;
  if(n&&home&&!home.dead&&!post&&!o.off&&(sweep||!o.seek&&(v?pace()>7&&d>38&&!o.los:!o.foot&&dist(o,last)>42&&dist(o,home)<dist(o,last)*.9)))o.off=true;else if(o.off&&(!home||d<(v&&pace()>5?12:24)&&o.los)||home?.dead)o.off=false;
  const leave=!n||o.off;
  if(leave){
   if(!n)o.bye=(o.bye||0)+dt;
   if(home){q=door(o,home);sp=dist(o,home)>18||n?5:2.6;if(dist(o,q)<.9||o.bye>45){lose(o,true);return}}
   else{const c=o.path||(o.path=beyond(o));q=c;sp=1.4;if(d>150||o.bye>12&&!inView(o.x,o.z)||o.bye>60){lose(o,true);return}}
  }else if(o.los){const stop=v?3.2:pace()<.65?1.5:stage>=4&&n>=2?8:5;sp=d>stop?(contact>2.5?d>9?6.2:5.4:4):0;if(!v&&d<26)q=flank(o,stop);if(q!==last&&Math.hypot(q.x-o.x,q.z-o.z)<.5)sp=0;else if(q!==last&&d<=stop+1.5)sp=2.2;face=Math.atan2(P.x-o.x,P.z-o.z);aim=armed()?1:0}
  else if(post){sp=0;face=Math.atan2(last.x-o.x,last.z-o.z)}
  else if(met&&t>2&&(o.seek||o.side>0||dist(o,last)<4)){if(!o.seek||dist(o,o.seek)<1.5||(o.st-=dt)<0){o.seek=corner(Math.min(40,area()));o.st=rnd(9,15)}q=o.seek;sp=2.6}
  else if(!met&&!o.beat&&o.car)sp=4;
  const hide=!leave&&cover(o,d,dt);if(hide){q=hide;sp=hide.near===2?0:4;face=sp?null:Math.atan2(P.x-o.x,P.z-o.z)}
  o.duck=hide&&!sp&&o.cd>.55?1:0;o.m.scale.y=damp(o.m.scale.y,o.duck?.72:1,12,dt);
  if(d>230){lose(o,true);return}
  if(!leave&&!o.los&&!o.seek&&dist(o,last)<2.5){sp=0;face=o.a+dt*1.4}
  const r=walk(o,q,sp,dt);o.a+=angDiff(o.a,face??(o.v>.2?r.a:o.a))*Math.min(1,dt*9);
  o.m.position.set(o.x,o.y+.02,o.z);o.m.rotation.set(-.14*o.jolt,o.a,0);o.m.userData.walk(clamp(o.v/3.2,0,1.6),n&&!leave?3+(o.gunk==='m4'?2:0)+aim:3);
  o.cd-=dt;if(leave||!aim||!o.los||d>45||o.cd>0||nextShot>0||!facing(o,.3)||!sight(o,60,1.4))return;
  fire(o,d);o.cd=rnd(1.5,2.3);nextShot=n>=4?.45:.85
 }
 /* Not all from one side: each has a place of their own round the player, the nearest in the middle. */
 function flank(o,stop){
  const L=men.filter(e=>e.up&&e.los&&!e.bye&&!e.off&&dist(e,P)<30).sort((a,b)=>dist(a,P)-dist(b,P)),f=L[0];if(!f||f===o)return last;
  const base=Math.atan2(f.x-P.x,f.z-P.z),mine=angDiff(base,Math.atan2(o.x-P.x,o.z-P.z)),S=L.slice(1).filter(e=>(angDiff(base,Math.atan2(e.x-P.x,e.z-P.z))>0)===mine>0),a=base+(mine>0?1:-1)*Math.min(2.8,.75*(S.indexOf(o)+1)),q={x:P.x+Math.sin(a)*stop*.92,z:P.z+Math.cos(a)*stop*.92};
  return free(P,q,P.y)?q:last
 }
 /* Once it has come to shooting: behind a standing patrol car, beside its bonnet, on the side
    away from the player. They duck between shots. The way there goes round its nose. */
 function cover(o,d,dt){
  if(!armed()||driving()||d<7||d>42){o.cover=null;return null}
  if((o.hunt=(o.hunt||0)-dt)<0){
   o.hunt=1.2;const free=c=>(c.men||c.dead)&&dist(c,o)<17&&!men.some(e=>e!==o&&e.cover?.c===c&&e.cover.at===(o.cover?.c===c?o.cover.at:-9));let b=o.cover&&free(o.cover.c)&&cars.includes(o.cover.c)?o.cover.c:null;
   if(!b)for(const c of cars)if(free(c)&&dist(c,P)>5&&men.filter(e=>e!==o&&e.cover?.c===c).length<2&&(!b||dist(c,o)<dist(b,o)))b=c;
   if(!b)o.cover=null;else{const x=P.x-b.x,z=P.z-b.z,lat=x*Math.cos(b.a)-z*Math.sin(b.a),side=Math.abs(lat)>2.5||!o.cover?(lat>0?-1:1):o.cover.side,taken=men.some(e=>e!==o&&e.cover?.c===b&&e.cover.at===1.9);o.cover={c:b,side,at:taken?1.15:1.9}}
  }
  const w=o.cover;if(!w)return null;const c=w.c,s=Math.sin(c.a),k=Math.cos(c.a),x=o.x-c.x,z=o.z-c.z,lat=(x*k-z*s)*w.side,al=x*s+z*k,at=(l,a,near=1)=>({x:c.x+k*l*w.side+s*a,z:c.z-s*l*w.side+k*a,near});
  if(lat<1.05)return al>2.75?at(1.5,3.1):at(-1.55,3.1);
  return Math.hypot(lat-1.5,al-w.at)<.35?at(1.5,w.at,2):at(1.5,w.at)
 }
 /* One bullet. It can miss. */
 function fire(o,d){
  const v=driving(),from=V3(o.x+Math.sin(o.a)*.6,o.y+1.36,o.z+Math.cos(o.a)*.6),e=.03+d*.0012+pace()*.003,D=V3(P.x,P.y+(v?.9:1.15),P.z).sub(from).normalize();D.x+=rnd(-e,e);D.y+=rnd(-e,e)*.7;D.z+=rnd(-e,e);D.normalize();
  const wall=Guns.wall(from,D,90);let h=null;
  if(v){const p=Math.abs((P.x-from.x)*D.z-(P.z-from.z)*D.x);if(p<1.1)h={t:d,part:'car'}}else h=Hit.one(from,D,wall,{kind:'me',q:{a:P.yaw+Math.PI},x:P.x,y:P.y,z:P.z,s:Hero.size},null);
  const end=from.clone().addScaledVector(D,h?h.t:Math.min(wall,70));Guns.streak(from,end,o.gunk,!h&&wall<70);FX8.emit(3,from,{c:'#ffe08a',sp:1.5,life:.08,s:.09,g:0});if(d<90)Arms.noise(o.gunk);
  Crowd.alarm(o.x,o.z,30,1);if(!h||safe>0)return;
  const dmg=(o.gunk==='m4'?15:18)*Skills.foe(o.level).damage;safe=.2;
  if(v){CarCrash.harm(v,6.5);if(Math.random()<.35)Hero.hurt(dmg*.6);return}
  Hero.hurt(Math.min(60,dmg*(h.part==='head'?2.2:h.part==='chest'?1:.7)));P.kx+=D.x*1.5;P.kz+=D.z*1.5
 }
 const shout=s=>{UI.toast('Police',s,2);Snd.say(s,{rate:1.12,pitch:.86,cut:false})};
 const armed=()=>hot&&n>0||n>=2&&stage===5&&contact-attempt>=(n>=4?1:3);
 /* Everybody shares one clock, so nobody skips the warnings. */
 function escalate(dt){
  const L=men.filter(o=>o.up&&o.los&&!o.bye).sort((a,b)=>dist(a,P)-dist(b,P)),f=L[0],v=driving();nextShot-=dt;
  if(!f){zap=null;if(t>4&&stage){report()}return}
  contact+=dt;if(hot){zap=null;stage=5;return}
  if(!stage){stage=1;shout(v?'Pull over!':'Police! Stop right there!')}
  // An officer is down, or it has gone far already: no more talking.
  if(n>=4&&stage<5&&contact>1){stage=5;attempt=contact;shout('Drop it! Drop it now!')}
  if(stage===1&&contact>=3){stage=2;shout(v?'Stop the vehicle!':'Stop resisting! Hands up!')}
  if(stage===2&&contact>=6){if(v)stage=4,attempt=contact;else if(dist(f,P)<=10){stage=3;shout('Taser! Taser!')}else if(contact>=10)stage=4,attempt=contact}
  if(stage===3&&!v&&dist(f,P)<=11){
   zap||={o:f,x:P.x,z:P.z,t:.95};
   if(!L.includes(zap.o))zap=null;else if((zap.t-=dt)<=0){
    const z=zap;stage=4;attempt=contact;zap=null;Guns.streak(V3(z.o.x,z.o.y+1.3,z.o.z),V3(z.x,P.y+1,z.z),'pistol');Snd.tone(145,.22,{type:'sawtooth',v:.09});
    if(Math.hypot(z.x-P.x,z.z-P.z)<1.6&&!Hero.god){if(!(slow>0)){Hero.boost.walk=(Hero.boost.walk||1)*.4}slow=1.65;Game.shake(.35);UI.toast('Tased','Your legs won’t listen for a moment.',1.6)}
   }
  }else zap=null;
  if(stage===4&&n>=2&&contact-attempt>=3){stage=5;attempt=contact;shout('Last warning! Stop now!')}
 }
 /* ---- patrol cars ---- */
 function solid(c,yes){for(const o of c.cols||[])rmCol(o);c.cols=null;if(!yes)return;const put=(w,d,off,h)=>{const o=addCol(c.x+Math.sin(c.a)*off,c.z+Math.cos(c.a)*off,w,d,c.a,'car');o.y0=c.y-.3;o.y1=c.y+h;o.patrol=c;return o};c.cols=c.swat?[put(1.22,2.95,0,2.45)]:[put(1,2.35,0,1.05),put(.85,1.45,-.35,1.72)]}
 function scrap(c){solid(c,false);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);W.scene.remove(c.m);(c.swat?vans:garage).push(c.m)}
 const garage=[],vans=[],van=()=>{const m=Swat.mesh();m.traverse(o=>{if(o.isMesh)o.castShadow=true});return m},make=()=>{const m=Patrol.mesh();m.name='Patrol car';m.traverse(o=>{if(o.isMesh)o.castShadow=true});return m};
 function spawn(){
  const L=Walkways.net(last.x,last.z);if(!L.p.length)return false;
  // From a side nobody comes from yet, as long as there is one.
  const side=p=>Math.atan2(p.x-last.x,p.z-last.z),busy=cars.filter(c=>!c.bye&&dist(c,last)>30).map(side);
  for(let i=0,tries=0;i<60&&tries<3;i++){
   const p=L.p[Math.random()*L.p.length|0],d=dist(p,P),e=dist(p,last);if(e<120||e>300||d<120||inView(p.x,p.z,6)&&d<230||cars.some(c=>dist(c,p)<12)||i<40&&busy.some(a=>Math.abs(angDiff(a,side(p)))<.9))continue;
   tries++;const R=way(p,last);if(!R||R.length<4||R.length>70)continue;const s=R[0],q=R[2],y=Rebuild.surface(s.x,s.z);if(!Number.isFinite(y)||!Rebuild.ground(s.x,s.z,y,0)||collide({x:s.x,y:y+.6,z:s.z},1))continue;
   const swat=Swat.next(n,cars)?1:0,m=swat?vans.pop()||van():garage.pop()||make(),a=Math.atan2(q.x-s.x,q.z-s.z);W.scene.add(m);if(swat&&!heardOf){heardOf=1;UI.toast('SWAT','Four to a van, and bullets do a quarter less to them.',4)}cars.push({m,swat,x:s.x,z:s.z,y,a,v:6,st:0,stk:0,rev:0,way:R,i:0,at:{...last},rt:4,look:0,los:false});return true
  }
  return false
 }
 /* Two cars across the road ahead of somebody who drives fast, crews behind them. */
 function block(){
  const v=driving(),s=Math.hypot(v?.rd?.vx||0,v?.rd?.vz||0);if(s<9)return false;const ux=v.rd.vx/s,uz=v.rd.vz/s,L=Walkways.net(last.x,last.z).p;
  for(const p of L){
   const x=p.x-P.x,z=p.z-P.z,d=Math.hypot(x,z);if(d<110||d>200||(x*ux+z*uz)/d<.93||!p.to.length||inView(p.x,p.z,6)&&d<170||cars.some(c=>dist(c,p)<25)||typeof Traffic!=='undefined'&&Traffic.a.some(c=>dist(c,p)<9))continue;
   const q=L[p.to[0]],l=dist(p,q)||1,dx=(q.x-p.x)/l,dz=(q.z-p.z)/l;if(Math.abs(dx*ux+dz*uz)<.8)continue;
   const y=Rebuild.surface(p.x,p.z),put=[];if(!Number.isFinite(y))continue;for(const k of[-1,1]){const X=p.x-dz*k*2.7+dx*k*.8,Z=p.z+dx*k*2.7+dz*k*.8,g=Rebuild.ground(X,Z,y,0);if(g&&Math.abs(g.h-y)<.8&&!collide({x:X,y:g.h+.6,z:Z},1))put.push([X,g.h,Z,Math.atan2(-dz*k,dx*k)+k*.3])}
   if(put.length<2)continue;for(const [X,Y,Z,a] of put){const m=garage.pop()||make();W.scene.add(m);const c={m,x:X,z:Z,y:Y,a,v:0,st:0,stk:0,rev:0,way:null,i:0,at:{...last},rt:0,look:0,los:false,block:age+18};cars.push(c);out(c)}
   shout('Roadblock ahead!');return true
  }
  return false
 }
 /* The point ahead on its way, or null at the end of it. */
 function ahead(c,goal,every=2.5){
  if(c.rt<0||c.way&&Math.hypot(c.at.x-goal.x,c.at.z-goal.z)>Math.max(12,dist(c,goal)*.25)){if(budget>0){budget--;c.way=way(c,goal);c.i=0;c.rt=c.way?every+Math.random():.7;c.at={x:goal.x,z:goal.z}}}
  const L=c.way;if(!L?.length)return null;let m=1e9,i=c.i;for(let k=c.i;k<Math.min(L.length,c.i+10);k++){const d=Math.hypot(L[k].x-c.x,L[k].z-c.z);if(d<m){m=d;i=k}}c.i=i;
  const look=6+Math.abs(c.v)*.4;let k=i;while(k+1<L.length&&Math.hypot(L[k].x-c.x,L[k].z-c.z)<look)k++;c.left=0;for(let j=k;j+1<L.length;j++)c.left+=Math.hypot(L[j+1].x-L[j].x,L[j+1].z-L[j].z);c.left+=Math.hypot(L[k].x-c.x,L[k].z-c.z);return L[k]
 }
 function roll(c,q,go,dt){
  const e=angDiff(c.a,Math.atan2(q.x-c.x,q.z-c.z));go*=Math.max(.24,Math.cos(clamp(e,-1.4,1.4)));if(c.rev>0){c.rev-=dt;go=-5}
  c.v=damp(c.v,go,go<c.v?3.4:1.1,dt);c.a+=clamp(e*(c.rev>0?-1:1),-1,1)*2.4*clamp(c.v/7,-1,1)*dt;
  const ox=c.x,oz=c.z;c.x+=Math.sin(c.a)*c.v*dt;c.z+=Math.cos(c.a)*c.v*dt;let hit=false;
  for(const s of[1.4,-1.4]){const b={x:c.x+Math.sin(c.a)*s,z:c.z+Math.cos(c.a)*s,y:c.y+.6},x=b.x,z=b.z;if(typeof Traffic!=='undefined'?Traffic.part(()=>collide(b,.95)):collide(b,.95)){c.x+=b.x-x;c.z+=b.z-z;hit=true}}
  const f=Rebuild.ground(c.x+Math.sin(c.a)*1.4,c.z+Math.cos(c.a)*1.4,c.y,0),b=Rebuild.ground(c.x-Math.sin(c.a)*1.4,c.z-Math.cos(c.a)*1.4,c.y,0);
  if(!f||!b||Math.abs(f.h-c.y)>1||Math.abs(b.h-c.y)>1){c.x=ox;c.z=oz;hit=true}else{c.y=damp(c.y,(f.h+b.h)/2,12,dt);c.tilt=damp(c.tilt||0,Math.atan2(f.h-b.h,2.8),8,dt)}
  const mv=Math.hypot(c.x-ox,c.z-oz)/Math.max(dt,.001);if(hit&&mv<Math.abs(c.v)*.5)c.v*=1-3*dt;
  c.st=Math.abs(go)>2&&mv<1?c.st+dt:0;if(c.st>1.2){c.st=0;c.rev=1.1;c.stk++;c.rt=-1;if(c.stk>1&&shut.length<30&&!cars.some(o=>o!==c&&dist(o,c)<9)&&!(driving()&&dist(c,P)<9))shut.push({x:c.x+Math.sin(c.a)*5,z:c.z+Math.cos(c.a)*5});if(c.stk>3&&!c.bye&&!driving()&&dist(c,last)<120)c.halt=true}
 }
 function show(c){
  c.m.position.set(c.x,c.y+.03,c.z);c.m.rotation.set(c.tilt||0,c.a+Math.PI,0,'YXZ');const k=U.time.value*5%1<.5,L=c.m.userData.L,lit=!c.bye;L[0].visible=lit&&k;L[1].visible=lit&&!k;c.m.visible=Math.hypot(c.x-W.cam.position.x,c.z-W.cam.position.z)<420
 }
 function bump(c,v,dt){
  const S=CarCrash.size(v.K),sn=Math.sin(v.h),cs=Math.cos(v.h),x=c.x-v.x,z=c.z-v.z;if(Math.abs(x)>7||Math.abs(z)>7||Math.abs(c.y-v.h0)>2)return;
  const lat=x*cs-z*sn,al=x*sn+z*cs,w=S.w+1.05+Math.abs(Math.sin(c.a-v.h))*1.2-Math.abs(lat),l=S.L+2.3-Math.abs(Math.sin(c.a-v.h))*1.2-Math.abs(al);if(w<=0||l<=0)return;
  const side=w<l,k=(Math.sign(side?lat:al)||1),nx=side?cs*k:sn*k,nz=side?-sn*k:cs*k,p=Math.min(side?w:l,.6);c.x+=nx*p;c.z+=nz*p;
  const rel=(Math.sin(c.a)*c.v-(v.rd?.vx||0))*nx+(Math.cos(c.a)*c.v-(v.rd?.vz||0))*nz;if(rel<-1.2){if(v.rd){v.rd.vx+=nx*rel*.45;v.rd.vz+=nz*rel*.45}c.v*=.5;if(!(c.bt>0)){c.bt=1;Snd.play('hit');Game.shake(Math.min(.5,-rel*.04));CarCrash.harm(v,-rel)}}
 }
 function drive(c,dt){
  const d=dist(c,P),v=driving(),crew=men.some(o=>o.car===c);c.bt=(c.bt||0)-dt;c.ran=(c.ran||0)-dt;c.rt-=dt;
  if(c.men&&!crew){if((c.lost||0)>=2){c.dead=1;if(d>200||(c.ft=(c.ft||0)+dt)>30&&!inView(c.x,c.z)){scrap(c);return}show(c);return}if(d>200&&!inView(c.x,c.z,6)){scrap(c);return}c.men=0;c.halt=false;c.stk=0;solid(c,false);if(!n)c.bye=1}
  if(c.men||c.dead){show(c);return}
  if(c.bye){
   if(c.halt){c.halt=false;c.stk=0}
   // off along the streets, until nobody could see them any more
   if(!c.go||dist(c,c.go)<20){const L=Walkways.net(P.x,P.z);let b=null;for(let i=0;i<14;i++){const p=L.p[Math.random()*L.p.length|0];if(p&&(!b||dist(p,P)>dist(b,P)))b=p}c.go=b;c.rt=-1}
   c.ft=(c.ft||0)+dt;if(d>260||d>110&&!inView(c.x,c.z)||c.ft>30&&(d>25&&!inView(c.x,c.z)||d>45&&c.stk>6)||!c.go){scrap(c);return}
   roll(c,ahead(c,c.go,20)||c.go,10,dt);for(const o of cars)if(o!==c)apart(c,o);show(c);return
  }
  if(d>420){scrap(c);return}
  const far=dist(c,last),chase=v&&pace()>5,direct=c.los&&far<32;let q=direct?last:ahead(c,last)||last,go=chase?Math.min(40,pace()+6):15+n;
  // Gone from where they were last seen: a look round the streets nearby.
  if(!c.los&&(chase&&far<16||met&&t>3&&far<60))c.seek=1;else if(c.los||far>150||here)c.seek=0;if(c.seek){if(!c.go||dist(c,c.go)<14){const L=Walkways.net(last.x,last.z).p.filter(p=>dist(p,last)<area()*1.3),p=L[Math.random()*L.length|0];c.go=p&&{x:p.x,z:p.z};c.rt=-1}if(c.go){q=ahead(c,c.go,9)||c.go;go=chase?14:9}}
  if(!c.seek&&!direct&&c.left!==undefined&&!chase)go=Math.min(go,Math.max(0,(c.left-3)*1.1));if(c.seek);else if(!chase)go=Math.min(go,Math.max(0,(far-(!c.los?5:pace()>5?7:13))*1.1));else if(far<9)go=Math.min(go,pace());
  for(const o of cars)if(o!==c&&!o.bye){const x=o.x-c.x,z=o.z-c.z,al=x*Math.sin(c.a)+z*Math.cos(c.a),still=o.men||o.dead;if(al>0&&al<26&&Math.abs(x*Math.cos(c.a)-z*Math.sin(c.a))<2.2){if(still&&al<9&&far<45)c.halt=true;if(!still||far<45)go=Math.min(go,Math.max(0,(al-6.5)*1.4))}}
  q=round(c,q);if(c.by)go=Math.min(go,7);
  // The player runs and the car keeps beside them: after a while the crew jumps out.
  c.tail=!v&&c.los&&far<24&&pace()>4?(c.tail||0)+dt:0;if(c.tail>4)c.halt=true;if(chase&&far>45)c.halt=false;
  if(c.halt)go=0;
  // People in front of it: it brakes, but at that speed not always in time.
  if(go>3)for(const p of [...Crowd.a,...men])if(p.up){const x=p.x-c.x,z=p.z-c.z,al=x*Math.sin(c.a)+z*Math.cos(c.a),la=Math.abs(x*Math.cos(c.a)-z*Math.sin(c.a));if(la<1.3&&al>0&&al<14&&Math.abs(p.y-c.y)<2)go=Math.min(go,Math.max(0,(al-4)*1.5))}
  roll(c,q,go,dt);for(const o of cars)if(o!==c)apart(c,o);if(v)bump(c,v,dt);run(c);
  // Nowhere to go for a while: the crew walks, or nobody saw it and it was never there.
if(far<14||Math.hypot(c.x-(c.jx??1e9),c.z-(c.jz??1e9))>4){c.jx=c.x;c.jz=c.z;c.jam=0}else if((c.jam+=dt)>6){c.jam=0;if(!v&&far<110)c.halt=true;else if(!inView(c.x,c.z)||d>120){scrap(c);return}else c.rt=-1}
  if(!chase&&!(c.seek&&!c.halt)&&Math.abs(c.v)<2.5&&(far<30||c.halt||c.left<7&&far<140)&&d<200&&!(v&&pace()>4))out(c);show(c)
 }
 /* Somebody under it. */
 function run(c){
  const v=Math.abs(c.v);if(v<3.2)return;const s=Math.sin(c.a),k=Math.cos(c.a),g=Math.sign(c.v),A=V3(s*g,.28,k*g),under=p=>{const x=p.x-c.x,z=p.z-c.z;return Math.abs(x)<4&&Math.abs(z)<4&&Math.abs(p.y-c.y)<1.7&&Math.abs(x*k-z*s)<1.15&&Math.abs(x*s+z*k)<2.55};
  for(const p of [...Crowd.a])if(p.up&&under(p)){Crowd.strike(p,v*7,A,v,false);c.v*=.9}
  if(!driving()&&!Hero.inside()&&!(c.ran>0)&&P.y-c.y<1.3&&under(P)){c.ran=1;c.v*=.5;Hero.hurt(clamp((v-2)*4.5,6,60));P.kx+=A.x*v*.9;P.kz+=A.z*v*.9;Snd.play('hit');Game.shake(.5)}
 }
 /* Another patrol car stands in the way: steer past it, on the side that has more room. */
 function round(c,q){
  const s=Math.sin(c.a),k=Math.cos(c.a);c.by=0;
  const slow=typeof Traffic==='undefined'?[]:Traffic.a.filter(o=>Math.abs(o.x-c.x)<17&&Math.abs(o.z-c.z)<17&&o.v<Math.abs(c.v)+2);
  for(const o of [...cars,...slow])if(o!==c&&(o.men||o.dead||o.box)){
   const x=o.x-c.x,z=o.z-c.z,al=x*s+z*k,lat=x*k-z*s;if(al<-3||al>16||Math.abs(lat)>3.2)continue;
   const room=u=>Guns.wall(V3(o.x,o.y+.8,o.z).addScaledVector(V3(k*u,0,-s*u),1.3),V3(k*u,0,-s*u),6);if(o.byT!==c){o.byT=c;c.side=room(1)>room(-1)?1:-1}
   c.by=1;const l=lat+c.side*3,a=Math.max(al,4);return {x:c.x+s*a+k*l,z:c.z+k*a-s*l}
  }
  return q
 }
 function apart(c,o){if(c.men)return;const x=c.x-o.x,z=c.z-o.z,k=Math.hypot(x,z);if(k<3.2&&k>.01){c.x+=x/k*(3.2-k)*.4;c.z+=z/k*(3.2-k)*.4}}
 /* ---- taken away ---- */
 function bust(){
  busy=true;HeistCity.lost();Stickup.lost();const car=driving();Snd.play('lose');n=0;box=0;draw();
  UI.fade(async()=>{try{clear();const s=Rebuild.nearestStreet(P.x+rnd(-260,260),P.z+rnd(-260,260));if(car)Driver.leave(false);if(s)await Rebuild.start(0,[s[0],s[1],s[2],0,P.yaw]);UI.toast('Let go with a warning',pick(['The desk sergeant gave you a transit map and a long look.','You spent an hour under a poster about responsible parking.','You explained yourself. It took a while.']),5)}finally{busy=false}},car?'Pulled over':'Under arrest',.8)
 }
 /* ---- every frame ---- */
 function update(dt,active){
  if(!ready)init();budget=1;ct-=dt;safe-=dt;if(slow>0&&(slow-=dt)<=0){const w=Hero.boost.walk/.4;Math.abs(w-1)<.01?delete Hero.boost.walk:Hero.boost.walk=w}
  if(!active||busy)return;
  if(++frame>200||n){const k=dress.pistol.length<LOOKS?'pistol':dress.m4.length<LOOKS&&n!==1?'m4':dress.swat.length<LOOKS&&n>2?'swat':0;if(k&&frame%(n?2:20)===0){wear(k);budget=0}else if(!n&&frame<330&&frame%40===2&&garage.length<3)garage.push(make());else if(!n&&frame===204)Walkways.net(P.x,P.z)}
  hint-=dt;if(call){phone(dt);if(!n)draw()}
  if(!n&&!men.length&&!cars.length)return;
  if(n){
   // Until the first officer is there, whoever sees the player go tells the dispatcher, for a few seconds.
   if(!met&&age<9&&(told-=dt)<0){told=3;const p=Crowd.a.find(p=>p.up&&!p.cop&&dist(p,P)<35);if(p&&sight(p,35))last=where()}
   age+=dt;send-=dt;blocked-=dt;const seen=observe(dt);
   if(send<=0&&(!met||seen)&&cars.filter(c=>!c.bye&&!c.dead&&!c.block).length<CARS[n]+(n>3&&!cars.some(c=>c.swat&&!c.bye&&!c.dead)?1:0))send=spawn()?age<12?1.6:EVERY[n]:.12;
   if(n>2&&seen&&blocked<0&&pace()>11)blocked=block()?28:1;
   // The clock runs once somebody is there to look.
   if(seen){t=0;met=true}else if(met||age>45||age>4&&[...men,...cars].some(o=>!o.bye&&!o.dead&&dist(o,last)<25)){t+=dt*pace2();if(t>3)met=true}
   if(t>=need()){hook.lost?.(n);calm('You lost them',Hero.inside()?'They don’t take the train.':'Out of sight. Radio quiet.')}
   else{escalate(dt);const held=pace()<(driving()?1.2:.65)&&men.some(o=>o.up&&!o.bye&&o.los&&dist(o,P)<(driving()?4.2:2.2));box=held?box+dt:0;if(box>3){bust();return}
    let near=1e9;for(const c of cars)if(!c.bye&&!c.men)near=Math.min(near,dist(c,P));if((siren-=dt)<0&&near<170){siren=.42;note=note===640?860:640;Snd.tone(note,.4,{v:.07*(1-near/170),type:'triangle'})}}
   draw()
  }
  for(const c of [...cars])if(cars.includes(c))drive(c,dt);for(const o of [...men])if(men.includes(o))man(o,dt)
 }
 Walkways.traffic.push(add=>{for(const c of cars)add(c.x,c.z,Math.sin(c.a)*c.v,Math.cos(c.a)*c.v)});
 return {kit:{officer,walk,door,ahead,roll,show,solid,bump,block},men,cars,crime,get status(){return status()},get at(){return last},get level(){return n},clear,calm,hook,/* One dot less; the last one ends it. */ease(a,b){if(!n)return;if(n===1)return calm(a,b);n--;t=0;draw();UI.toast(a,b||'',3)},update,spawn:()=>spawn(),get n(){return n},get stage(){return stage},get armed(){return armed()},get hot(){return hot},set hot(v){hot=!!v},get on(){return on},set on(v){on=v;if(!v)clear()},set(k){if(k>n)raise(k,'Dev mode');else if(!k)clear();else{n=k;draw()}}}
})();
