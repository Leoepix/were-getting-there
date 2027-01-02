/* events-party.js: block parties, house parties, warehouse raves and car meets
   in the 1:1 city, with the songs in audio/parties (party-catalog.js). From the
   original game's party-events.js and takeovers.js: same rolloff, clocks,
   scores and pay, placed on real streets. See docs/events.md.

   Tunes plays one song at a time, that of the nearest party. A party is
   {x,y,z,kind,R}: kind 'house', 'rave' or 'meet' picks the playlist, R is how
   far it carries. Tunes.add(party), Tunes.remove(party). */
'use strict';
const Tunes=(()=>{
 const P=Game.P,on=new Set(),VOL=.8;let audio=null,graph=null,cur=null,part=0,left=0,failed=0,tried=0,said='';
 const kinds={house:t=>t.kind!=='rave',rave:t=>t.kind!=='house',meet:()=>true};
 const list=k=>PARTY_CATALOG.filter(t=>typeof t.url==='string'&&t.url.startsWith('audio/parties/')&&kinds[k](t));
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 /* Quiet, dull and to one side from far away; loud and clear in front of it. */
 function spatial(p,e,car){
  const d=Math.hypot(e.x-p.x,e.y+1-p.y,e.z-p.z),near=clamp(1-d/e.R),dx=e.x-p.x,dz=e.z-p.z,h=p.yaw||0;
  return {d,gain:near*near*(car?.42:1),pan:clamp((dx*Math.cos(h)-dz*Math.sin(h))/Math.max(3,Math.hypot(dx,dz)),-.85,.85),cut:car?380+900*near:240+15500*near*near}
 }
 function open(){
  if(audio)return;audio=new Audio();audio.preload='none';
  audio.addEventListener('ended',()=>{if(cur)next()});
  audio.addEventListener('error',()=>{if(cur&&audio.src&&++failed<8)next()});
  audio.addEventListener('playing',()=>{failed=0;if(!cur)audio.pause()});
  for(const k of['pointerdown','keydown'])addEventListener(k,()=>{tried=0},true)
 }
 function wire(){
  if(graph||!Snd.ctx||!Snd.master)return;const c=Snd.ctx;
  try{const f=c.createBiquadFilter(),g=c.createGain(),p=c.createStereoPanner(),s=c.createMediaElementSource(audio);f.type='lowpass';f.frequency.value=400;g.gain.value=0;s.connect(f);f.connect(g);g.connect(p);p.connect(Snd.master);graph={c,f,g,p}}catch(e){console.warn('Party sound:',e.message)}
 }
 const files=t=>Array.isArray(t.parts)&&t.parts.length?t.parts:[t.url];
 /* Every party has an order of its own. A long mix starts at any of its parts. */
 function next(first){
  const e=cur;e.songs??=shuffle(list(e.kind));if(!e.songs.length)return;const t=e.songs[e.at??0],F=files(t);
  if(first)part=e.part??Math.floor(Math.random()*F.length);
  else if(F.length>1&&++left<F.length)part=(part+1)%F.length;
  else{e.at=((e.at??0)+1)%e.songs.length;left=0;part=Math.floor(Math.random()*files(e.songs[e.at]).length)}
  const now=e.songs[e.at??0];e.part=part;e.title=now.title;audio.pause();audio.src=files(now)[part];tried=0
 }
 function hush(){cur=null;if(graph)graph.g.gain.setTargetAtTime(0,graph.c.currentTime,.05);if(audio&&!audio.paused)audio.pause()}
 function mix(){
  if(!on.size&&!cur)return;const car=!!(typeof Driver!=='undefined'&&Driver.on);let best=null,m=null;
  if(!Hud.paused&&!document.hidden&&Snd.musicVol&&!Hero.inside())for(const e of on){const s=spatial(P,e,car);if(s.gain>.001&&(!m||s.gain>m.gain)){m=s;best=e}}
  if(!best){if(cur)hush();return}open();
  if(cur!==best){cur=best;left=0;next(true)}wire();const v=VOL*m.gain*clamp(Snd.musicVol*1.6);
  if(graph){const {c,f,g,p}=graph,t=c.currentTime;g.gain.setTargetAtTime(v,t,.12);f.frequency.setTargetAtTime(m.cut,t,.18);p.pan.setTargetAtTime(m.pan,t,.12)}else audio.volume=clamp(v);
  if(audio.paused&&performance.now()>tried){tried=performance.now()+4e3;audio.play()?.catch(()=>{})}
 }
 // The menu stops the game's own clock, so the music looks for itself.
 setInterval(()=>{if(cur&&(Hud.paused||MiniHost.on||document.hidden))hush()},250);
 return {add:e=>on.add(e),remove(e){on.delete(e);if(cur===e)hush()},mix,spatial,list,get title(){return cur?.title||''},get on(){return cur},get audio(){return audio},parties:on}
})();

/* ---- lights, speakers and the like, shared by all of them ---- */
const PartyKit=(()=>{
 const COL=['#ff5a5a','#ffd23f','#5cffb0','#5cc8ff'];
 function speaker(g,x,y,z,s=1){g.bx(x,y,z,.7*s,1.4*s,.5*s,'#17181c');for(const v of[.4,1])g.add('cyl24',x,y+v*s,z+.27*s,.24*s,.06,.24*s,'#3a3f45',{rx:Math.PI/2})}
 function string(g,x0,y0,z0,x1,y1,z1,n=12){let was=null;for(let i=0;i<=n;i++){const t=i/n,p=V3(lerp(x0,x1,t),lerp(y0,y1,t)-Math.sin(t*Math.PI)*.7,lerp(z0,z1,t));if(was)g.rod(was,p,.012,'#22252a');was=p;if(i&&i<n)g.sph(p.x,p.y-.09,p.z,.085,COL[i%4],{glow:3})}}
 function glow(color){const m=new T3.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.75,roughness:.7});m.userData.own=true;return m}
 return {speaker,string,glow,COL}
})();

/* ---- the block party: a small street, shut at both ends (an orange mark in events.js) ---- */
const Block=(()=>{
 const LONG=15;
 function build(e,G,g,person){
  const q=e.q,half=Math.min(6,q.r.kerb),far=half+2.4;G.rotation.y=q.a; // the street runs along z here
  e.seat=(u,v)=>({x:e.x+Math.cos(q.a)*u+Math.sin(q.a)*v,z:e.z-Math.sin(q.a)*u+Math.cos(q.a)*v});
  const put=(u,v,o)=>{const p=e.seat(u,v),h=Rebuild.ground(p.x,p.z,e.y+.1,0);if(!h||Math.abs(h.h-e.y)>1.2||collide({x:p.x,y:h.h+.6,z:p.z},.3))return null;const f=Events.folk(p.x,h.h,p.z,0,o);f.a=f.home=Math.atan2(e.x-p.x,e.z-p.z);f.y0=f.y;e.L.push(f);return f};
  const low=(u,v)=>{const p=e.seat(u,v);return (Rebuild.ground(p.x,p.z,e.y+.1,0)?.h??e.y)-e.y};
  // sawhorses at both ends
  for(const v of[-LONG,LONG]){const y=low(0,v);for(const u of[-half*.5,half*.5]){for(const s of[-.8,.8])g.bx(u+s,y,v,.07,.95,.5,'#8a8f96');for(let i=0;i<6;i++)g.box(u-.9+i*.36,y+.9,v,.36,.2,.05,i%2?'#f7f5ee':'#ff7a1a')}}
  // the grill, the table, the speakers
  const y=low(-half*.55,-1);g.bx(-half*.55,y,-1,.6,.9,1.2,'#22252a');g.box(-half*.55,y+.94,-1,.5,.04,1,'#ff7a2a',{glow:2});for(let i=0;i<5;i++)g.box(-half*.55+(i%2)*.18-.1,y+.98,-1.4+i*.2,.1,.05,.16,'#7a3a1e');
  const t=low(half*.5,-2.5);g.box(half*.5,t+.75,-2.5,.8,.05,2.6,'#f2efe6');for(const s of[-1.1,1.1])g.bx(half*.5,t,-2.5+s,.6,.74,.06,'#8a9298');for(let i=0;i<10;i++)g.box(half*.5+(i%2)*.34-.17,t+.82,-3.6+i*.24,.2,.1,.18,['#d99a4e','#c8302a','#f0ece2','#3aa06a'][i%4]);
  const w=low(half*.4,5);PartyKit.speaker(g,half*.55,w,5);PartyKit.speaker(g,-half*.55,w,5);g.bx(0,w,5.2,1.6,1,.6,'#252834');
  // lights from house to house
  for(const v of[-9,-3,3,9]){const a=low(-far,v),b=low(far,v);g.bx(-far,a,v,.08,4.2,.08,'#5f6670');g.bx(far,b,v,.08,4.2,.08,'#5f6670');PartyKit.string(g,-far,a+4.15,v,far,b+4.15,v)}
  for(let i=0;i<17;i++)put(rnd(-half+.6,half-.6)*(i%5?.8:1),i<9?rnd(-.5,3.6):rnd(-8,9),{});
  const uncle=put(-half*.55-.75,-1,{code:90.1});if(uncle){uncle.uncle=1;uncle.home=q.a+Math.PI/2}
  const dj=put(0,6,{code:60.2});if(dj)dj.home=q.a+Math.PI;
  Traffic.shut.push(e.shut={x:e.x,z:e.z,y:e.y,r:LONG+.5});e.kind='house';e.R=95;Tunes.add(e)
 }
 function stop(e){if(e.shut){const i=Traffic.shut.indexOf(e.shut);if(i>=0)Traffic.shut.splice(i,1);e.shut=null}Tunes.remove(e)}
 function tick(e,dt,d){if(d<120)Events.dance(e.L,1,6);if(d<30&&(e.smoke=(e.smoke||0)-dt)<0){e.smoke=.3;const p=e.seat(-Math.min(6,e.q.r.kerb)*.55,-1);FX8.emit(1,V3(p.x,e.y+1.1,p.z),{k:1,c:'#cfcac2',sp:.4,life:1.8,s:.25,g:-.6})}}
 return {build,stop,tick}
})();

/* ---- house parties and warehouse raves: a crowd in front of a real building ---- */
const Parties=(()=>{
 const P=Game.P,E=Events,DEF={
  house:{name:'House party',R:85,life:180,min:6,max:14,col:['#f5a94e','#ed6577','#725cf7'],area:[25,520],h:[3,15],far:16,kinds:/^(row|twin|house|flats)$/},
  rave:{name:'Warehouse rave',R:145,life:240,min:14,max:30,col:['#4be5fd','#c54aff','#ff437a'],area:[700,1e6],h:[4,17],far:16,kinds:/^(warehouse|factory|loft|storage)$/}
 };
 let on=null,t=30;const night=()=>W.day>=.79||W.day<.24;
 const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(a/2)},within=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
 /* The building at x, z: how high it is and how much ground it covers. */
 function building(x,z){for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const T=Survey.data.tiles[tkey(Math.floor(x/128)+a,Math.floor(z/128)+b)];for(const o of T?.b||[]){const r=o[1]?.[0];if(r&&Math.abs(r[0][0]-x)<160&&Math.abs(r[0][1]-z)<160&&within(r,x,z))return {h:o[0],area:area(r),kind:Survey.data.uses[o[3]]?.[2]||''}}}return null}
 /* The wall behind this bit of sidewalk, if the city's records say it is the right kind of building. */
 function wall(q,D){for(let d=.4;d<D.far;d+=.4){const x=q.x+q.nx*d,z=q.z+q.nz*d,b=building(x,z);if(b)return D.kinds.test(b.kind)&&b.area>=D.area[0]&&b.area<=D.area[1]&&b.h>=D.h[0]&&b.h<=D.h[1]?{d:d-.2,...b}:null}return null}
 function start(k,near){
  if(on){if(near)stop();else return}k??=night()&&Math.random()<.55?'rave':'house';const D=DEF[k];let got=null;
  E.seek({lo:near?8:30,hi:near?190:Math.min(D.R+45,185),near,f:.5,w:.6,room:.5,ok:q=>(got=wall(q,D))&&(q.w>=1.2||got.d>2)},q=>{
   if(!q||on){if(near&&!q)UI.toast(k==='rave'?'No warehouse near here':'No house near here','Try another part of the city.',2.5);else t=32;return}
   build({k,D,q,b:got,x:q.x,y:q.y,z:q.z,left:D.life,L:[],kind:k,R:D.R})
  })
 }
 function build(e){
  const {D,q,b}=e,G=e.m=new T3.Group(),g=new GB(),rave=e.k==='rave',w=q.w,hi=b.d;G.name='Event';G.position.set(q.x,q.y+.02,q.z);G.rotation.y=q.out; // +z is the street, the wall at z -hi
  e.flash=PartyKit.glow(D.col[0]);
  // is the same wall behind this, u to the side? Nothing may hang in the air past a corner
  const c=Math.cos(q.out),n=Math.sin(q.out),solid=(u,d)=>building(q.x+c*u-n*d,q.z-n*u-c*d),flat=u=>!!solid(u,hi+.35)&&!solid(u,hi-.35);
  for(const u of[-1,1].filter(u=>[-1,0,1].every(k=>flat(rave?u*4.6+k*1.2:u*1.7+k*.4)))){const m=new T3.Mesh(new T3.BoxGeometry(rave?2.4:.8,rave?.8:1.05,.06),e.flash);m.position.set(u*(rave?4.6:1.7),Math.min(b.h*.55,rave?4.6:2.5),-hi+.1);G.add(m)}
  const N=rave?9:4;for(let i=0;i<N;i++)g.sph((i-(N-1)/2)*.8,Math.min(b.h*.7,3.3)-Math.abs(i-(N-1)/2)*.03,-hi+.15,.075,PartyKit.COL[i%4],{glow:3});
  for(const u of rave?[-3.4,3.4]:[1.5]){PartyKit.speaker(g,u,0,-hi+.55,rave?1.25:.8);if(rave)PartyKit.speaker(g,u,1.75,-hi+.55,.8)}
  G.add(g.mesh());neon(G,rave?'WAREHOUSE RAVE':'PARTY',0,rave?3.4:2.75,-hi+.16,rave?3.4:1.7,.5,D.col[1],{glow:.9});
  e.light=new T3.PointLight(D.col[0],9,16,1.6);e.light.position.set(0,2.8,-hi+1.6);G.add(e.light);W.scene.add(G);
  // on the sidewalk and up to the wall, with a way through along the kerb
  const L=rave?9:5;for(let i=0;i<220&&e.L.length<D.max;i++){
   const s=e.q.s+rnd(-L,L);if(s<w.s0+.5||s>w.s1-.5)continue;const o=Walkways.spot(w,s,rnd(.35,1),{}),k=rnd(0,Math.max(0,hi-.7)),x=o.x+o.nx*k*Math.random(),z=o.z+o.nz*k*Math.random(),h=Rebuild.ground(x,z,o.y+.1,0);
   if(!h||Math.abs(h.h-q.y)>.9||e.L.some(p=>Math.hypot(p.x-x,p.z-z)<.7)||collide({x,y:h.h+.6,z},.28)||Rebuild.indoors(x,z,h.h)||Walkways.road(x,z))continue;
   const p=E.folk(x,h.h,z,0,{});p.a=p.home=Math.atan2(q.x+q.nx*hi-x,q.z+q.nz*hi-z)+rnd(-.7,.7);p.y0=p.y;e.L.push(p)
  }
  if(e.L.length<D.min){on=e;stop();t=20;return}
  on=e;Tunes.add(e)
 }
 function stop(scare){const e=on;if(!e)return;on=null;Tunes.remove(e);disposeTree(e.m);for(const p of e.L)E.dist(p,P)<90?E.release(p,scare&&{x:P.x,z:P.z,gun:0,far:60}):E.gone(p);t=rnd(88,145)}
 return {k:'parties',DEF,start,stop,building,get on(){return on},off(k){if(k==='parties')stop()},
  update(dt){
   Tunes.mix();const e=on;if(!e){if(E.may('parties')&&E.calm()&&(t-=dt)<0){t=60;start()}return}
   const d=E.dist(P,e);if((e.left-=dt)<=0||d>350){stop();return}if(e.L.some(p=>!E.here(p)||p.hp<p.max)){stop(true);return}
   if(d<34&&!e.seen){e.seen=1;UI.toast(e.D.name,e.q.st+' · '+e.q.hood,3)}
   if(d<130){const T=U.time.value,rave=e.k==='rave',c=e.D.col[Math.floor(T*(rave?2.1:.55))%3];E.dance(e.L.filter(p=>!p.fear),rave?1.3:.9,rave?7:5);e.flash.color.set(c);e.flash.emissive.set(c);e.flash.emissiveIntensity=1.2+.75*Math.sin(T*(rave?7:5));e.light.color.set(c);e.light.intensity=6+3*Math.sin(T*(rave?7:5))}
  },
  /* say hello: a drink and a little health, once a party */
  hand(){const e=on;return e&&!e.met&&!E.driving()&&E.dist(P,e)<4&&Math.abs(P.y-e.y)<2?['Join the party',()=>{e.met=1;E.mend(40);Snd.play('crowd');UI.say('DJ','Stay as long as you like. The party keeps playing.')}]:null},
  pins:()=>on?[{name:on.D.name,lines:[on.q.st],x:on.x,z:on.z,color:'#ac6ae9',b:'♪'}]:[],clear(){stop()}}
})();

/* ---- car meets: a crossing taken over, two cars doing donuts, and room for you ---- */
const Meets=(()=>{
 const P=Game.P,E=Events,TA=TAU,MOST=56,LONG=150,CARS=['bmw_m3_f80','charger20','challenger20','corvette_c8','muscle'];
 let on=null,t=38,last=null;
 const fresh=()=>({points:0,streak:0,quiet:0,burn:0,best:0});
 /* Points for a slide, a donut or a burnout: the original numbers. */
 function score(c,s,dt,hit){
  if(!s||s.grounded===false||hit){c.quiet=2;c.streak=0;c.burn=0;return 0}
  const speed=Math.hypot(s.forward,s.lateral),angle=Math.abs(s.slipAngle||0),donut=!!s.donut&&speed>1.3,slide=s.forward>1&&speed>5&&angle>.16&&angle<1.22&&s.drift>.16,burn=!!s.burnout&&s.wspin>.5&&speed<4;
  c.burn=burn&&!donut?c.burn+dt:Math.max(0,c.burn-dt*.5);if(!(slide||donut||burn&&c.burn<5)){c.quiet+=dt;if(c.quiet>1.1)c.streak=0;return 0}
  c.quiet=0;c.streak+=dt;const n=(donut?42:slide?20+speed*2+angle*34:12)*(1+Math.min(3,c.streak/4))*dt;c.points+=n;c.best=Math.max(c.best,c.points);return n
 }
 const ground=(x,z,y,pad)=>{const g=Rebuild.ground(x,z,y+.1,0);return g&&Math.abs(g.h-y)<1.2&&!collide({x,y:g.h+.6,z},pad)?g.h:null};
 let tracks=null;
 /* Not where trolleys run: they can't go round. */
 function tram(x,z){
  if(!tracks){tracks=new Set();for(const q of Trains.plans)if(q.mode==='T'||q.mode==='G')q.runs.forEach((r,i)=>{for(let s=0;s<r.L;s+=12)try{const o=Trains.pose(q,{r:i,s},0);if(Trains.kind(q,i,s)!==3)tracks.add(tkey(Math.floor(o.x/24),Math.floor(o.z/24)))}catch(e){}})}
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(tracks.has(tkey(Math.floor(x/24)+a,Math.floor(z/24)+b)))return true;return false
 }
 /* A real crossing with room for a circle of cars and a crowd round it. */
 function venue(n){
  const x=n.x,z=n.z,y0=Rebuild.surface(x,z),y=ground(x,z,y0,1);if(y===null||tram(x,z))return null;let R=0;
  for(const r of[12,10,8.5,7.2,6.2]){let ok=true;for(let j=0;j<16&&ok;j++){const a=j*TA/16,X=x+Math.cos(a)*(r-.8),Z=z+Math.sin(a)*(r-.8);if(!Walkways.road(X,Z)||ground(X,Z,y,.7)===null)ok=false}if(ok){R=r;break}}
  if(!R)return null;const bays=[],L=[];
  for(let j=0;j<24&&bays.length<2;j++){const a=j*TA/24,q={x:x+Math.cos(a)*(R+4),z:z+Math.sin(a)*(R+4),a};if(Walkways.road(q.x,q.z)&&ground(q.x,q.z,y,1.7)!==null&&!bays.some(b=>Math.hypot(b.x-q.x,b.z-q.z)<8))bays.push(q)}
  if(bays.length<2)return null;
  // every street keeps a lane clear through the crowd, or nobody could drive in without hitting somebody
  const lane=(X,Z)=>n.legs.some(l=>{const u=X-x,w=Z-z;return u*l.x+w*l.z>0&&Math.abs(u*l.z-w*l.x)<2});
  for(let k=0;k<7&&L.length<MOST;k++){const r=R+2.2+k*1.15;for(let j=0;j<64&&L.length<MOST;j++){const a=j*TA/64+k*.055,X=x+Math.cos(a)*r+rnd(-.15,.15),Z=z+Math.sin(a)*r+rnd(-.15,.15);if(bays.some(b=>Math.abs(Math.sin(a-b.a))*r<2.4&&Math.cos(a-b.a)>0)||lane(X,Z)||L.some(p=>Math.hypot(p.x-X,p.z-Z)<.68))continue;const h=ground(X,Z,y,.3);if(h===null||Rebuild.indoors(X,Z,h))continue;L.push({x:X,y:h,z:Z})}}
  return L.length>=24?{y,R,bays,L}:null
 }
 const names=n=>[...new Set(n.legs.map(l=>E.street(l.name)))].slice(0,2).join(' & ');
 let search=null;
 function start(near){
  if(on){if(near)stop('over',false);else return}
  const N=[...StreetPlace.nodes?.values()||[]].filter(n=>{const d=Math.hypot(n.x-P.x,n.z-P.z);return n.legs.length>3&&(near||d>50)&&d<260&&E.loaded(n.x,n.z)&&new Set(n.legs.map(l=>l.name)).size>1&&!(last&&Math.hypot(last.x-n.x,last.z-n.z)<45&&!near)});
  const mine=n=>Math.hypot(n.x-P.x,n.z-P.z);if(near)N.sort((a,b)=>mine(a)-mine(b));else N.sort(()=>Math.random()-.5);search={N:N.slice(0,60),near}
 }
 function look(){ // one crossing a frame
  const s=search,n=s.N.shift();if(!n){search=null;t=25;if(s.near)UI.toast('No crossing with room for it','Try wider streets.',2.5);return}
  const v=venue(n);if(!v)return;search=null;last={x:n.x,z:n.z};build({x:n.x,z:n.z,name:names(n),hood:hoodAt(n.x,n.z).n||'Philadelphia',left:LONG,live:0,score:fresh(),total:0,...v,spots:v.L,L:[],kind:'meet',R0:v.R})
 }
 const mesh=(id,col)=>{const M=MOTORS[id];if(id===F80.id&&F80.drivingMesh)return F80.drivingMesh(col);return RealFleet.D[M.k]?RealFleet.driving(M.k,col):motorMesh(id,col)};
 function build(e){
  e.r=e.R;e.R=120; // how far the music carries
  const G=e.m=new T3.Group(),g=new GB();G.name='Event';
  for(let i=0;i<32;i++){const a=i*TA/32,x=e.x+Math.cos(a)*e.r,z=e.z+Math.sin(a)*e.r;g.box(x,(ground(x,z,e.y,0)??e.y)+.035,z,.4,.025,.1,'#d9a450',{ry:-a-Math.PI/2,glow:.4});for(const r of[e.r*.42,e.r*.58]){const X=e.x+Math.cos(a)*r,Z=e.z+Math.sin(a)*r;g.box(X,(ground(X,Z,e.y,0)??e.y)+.028,Z,r*.2,.01,.16,'#1d1c1f',{ry:-a-Math.PI/2})}}
  G.add(g.mesh(MAT.vc,false));W.scene.add(G);
  const ids=CARS.map(k=>MOTORS[k]?k:Object.keys(MOTORS).find(i=>MOTORS[i].k===k)).filter(Boolean),pickd=[...ids].sort(()=>Math.random()-.5);
  e.cars=[0,1].map(i=>{const id=pickd[i%pickd.length],M=MOTORS[id],m=mesh(id,M.cols[i%M.cols.length]),b=e.bays[i],s=CarCrash.size(M);m.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(m);return {id,m,bay:b,x:b.x,z:b.z,y:ground(b.x,b.z,e.y,0)??e.y,h:Math.atan2(b.x-e.x,b.z-e.z),s,v:0,a:0}});
  for(const c of e.cars)set(c);
  for(const q of e.spots){const p=E.folk(q.x,q.y,q.z,Math.atan2(e.x-q.x,e.z-q.z));p.y0=p.y;e.L.push(p)}
  e.shut={x:e.x,z:e.z,y:e.y,r:e.r+7.5};Traffic.shut.push(e.shut);on=e;Tunes.add(e);UI.toast('Car meet',e.name+', '+e.hood+'. Follow the D on your map.',5)
 }
 /* A stunt car: drawn, and solid. h is the way its nose points as Driver has it: nose at -sin, -cos. */
 function set(c){c.m.position.set(c.x,c.y+.05,c.z);c.m.rotation.y=c.h;if(c.box)rmCol(c.box);const o=c.box=addCol(c.x,c.z,c.s.w,c.s.L,c.h,'prop');o.y0=c.y-.3;o.y1=c.y+c.s.H}
 const clash=(e,c,x,z)=>Math.hypot(P.x-x,P.z-z)<(E.driving()?4.6:3)&&Math.abs(P.y-c.y)<3||e.cars.some(o=>o!==c&&Math.hypot(o.x-x,o.z-z)<4.4);
 function roll(e,c,q,sp,dt,nose){const dx=q.x-c.x,dz=q.z-c.z,d=Math.hypot(dx,dz);if(d<.08)return true;const s=Math.min(d,sp*dt),x=c.x+dx/d*s,z=c.z+dz/d*s;if(clash(e,c,x,z))return false;c.x=x;c.z=z;c.y=ground(x,z,c.y,0)??c.y;c.h+=angDiff(c.h,nose??Math.atan2(-dx,-dz))*Math.min(1,dt*6);for(const w of c.m.userData.roadWheels||[])w.spin.rotation.x-=dt*sp*2.6;set(c);return d-s<.1}
 function stunt(e,dt){
  const n=Math.floor(e.live/13)%2,c=e.cars[n],o=e.cars[1-n],v=E.driving(),busy=v&&E.dist(v,e)<e.r+1.5;
  o.spin=0;roll(e,o,o.bay,3.5,dt);if(busy||E.dist(o,o.bay)>.6){c.spin=0;roll(e,c,c.bay,3.5,dt);return}
  const r=e.r*.5,d=E.dist(c,e);if(!c.spin&&Math.abs(d-r)>.5){const a=Math.atan2(c.z-e.z,c.x-e.x);roll(e,c,{x:e.x+Math.cos(a)*r,z:e.z+Math.sin(a)*r},4,dt);c.t=a;return}
  c.t??=Math.atan2(c.z-e.z,c.x-e.x);const a=c.t+dt*1.5,x=e.x+Math.cos(a)*r,z=e.z+Math.sin(a)*r;if(clash(e,c,x,z))return;
  // nose turned in towards the middle, tail out
  c.t=a;c.spin=1;c.x=x;c.z=z;c.y=ground(x,z,c.y,0)??c.y;const face=Math.atan2(-(-Math.sin(a)),-Math.cos(a));c.h+=angDiff(c.h,face+.6*-1)*Math.min(1,dt*7);set(c);c.m.rotation.z=.04;
  for(const w of c.m.userData.roadWheels||[]){w.pivot.rotation.y=w.front?.5:0;w.spin.rotation.x-=dt*26}
  if((e.smoke=(e.smoke||0)-dt)<=0){e.smoke=.06;const s=Math.sin(c.h),k=Math.cos(c.h);for(const u of[-1,1])FX8.emit(2,V3(c.x+s*1.35+k*u*.77,c.y+.24,c.z+k*1.35-s*u*.77),{k:1,c:'#d6d7da',life:1.6,s:.55,sp:.8,g:-.3})}
  if(E.dist(P,e)<45&&(e.snd=(e.snd||0)-dt)<=0){e.snd=.34;Snd.nz(.3,1800,{v:.08,to:900,q:2});Snd.tone(150+Math.random()*50,.3,{v:.05,type:'sawtooth',to:190})}
 }
 function stop(why='over',pay=true,scare){
  const e=on;if(!e)return;on=null;Tunes.remove(e);const i=Traffic.shut.indexOf(e.shut);if(i>=0)Traffic.shut.splice(i,1);for(const c of e.cars)if(c.box)rmCol(c.box);disposeTree(e.m);
  for(const p of e.L)if(E.here(p))E.dist(p,P)<130?E.release(p,scare):E.gone(p);t=rnd(90,150);
  if(e.joined&&pay){const n=Math.floor(e.total),d=Math.min(300,Math.floor(n/15)),S=E.S();S.best=Math.max(S.best,n);if(d>0){Ride.earn(d,'',true);Skills.award(15)}UI.toast('Car meet '+why,n+' points'+(d?' · +$'+d:''),4);Ride.store()}
 }
 return {k:'meets',score,fresh,start,stop,venue,get on(){return on},off(k){if(k==='meets')stop('over',false)},
  update(dt){
   if(search)look();const e=on;if(!e){if(E.may('meets')&&E.calm()&&!search&&(t-=dt)<0){t=40;start()}return}
   const d=E.dist(P,e);e.live+=dt;if((e.left-=dt)<0||d>420){stop();return}
   // somebody got hurt: everybody runs, and that was that
   if(!e.fled&&e.L.some(p=>!E.here(p)||p.hp<p.max||p.flat)){e.fled=1;stop('broken up',true,{x:P.x,z:P.z,gun:0,far:90});UI.toast('EVERYBODY RUN!','Somebody got hit.',3);return}
   if(d<170){E.dance(e.L.filter(p=>!p.fear),.8,6);stunt(e,dt)}
   const v=E.driving(),inside=v&&d<e.r+1.8&&!v.K.ride;
   if(inside){if(!e.joined){e.joined=true;UI.toast('Your turn','Show controlled drifts or donuts in the circle.',3)}const hp=v.hp??100;e.total+=score(e.score,v.rd,dt,hp<(v.seen??hp)-1);v.seen=hp}
   else{e.score.quiet+=dt;if(e.score.quiet>1.1)e.score.streak=0}
  },
  board(){const e=on;if(!e||E.dist(P,e)>46)return null;const v=E.driving(),inside=v&&E.dist(P,e)<e.r+1.8;return {tag:Math.max(0,Math.ceil(e.left))+' s',tone:'#b86a1c',title:'Car meet',sub:Math.floor(e.total)+' points  ·  ×'+(1+Math.min(3,e.score.streak/4)).toFixed(1)+(inside?'  ·  YOUR TURN':v?'  ·  Drive into the circle':'  ·  Bring a car to join in')}},
  hand:()=>null,pins:()=>on?[{name:'Car meet',lines:[on.name],x:on.x,z:on.z,color:'#e8a348',b:'D'}]:[],clear(){search=null;stop('over',false)}}
})();
Events.parts.push(Parties,Meets);
