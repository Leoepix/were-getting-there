/* story-film.js: the opening film, the first lesson and the parade on the 1:1
   map. The words, the song and the title cards are opening9.js; the parade is
   the first game's Game.finale. See docs/main-story.md.

   Film.play(shots, done)  a shot: d seconds at least, say [[who, line]], at() where to load [x, z],
                           in(o) once it is loaded, cam(u, o) → [from, to, field of view], off(o) clears up
                           The city itself runs on. The camera is Rebuild's free camera.
   Film.opening()          eleven shots, then the lesson. A brand new game starts with it
   Film.parade()           the last scene
   Learn9                  "First stop": walk, shoot, stamp, ride. save.open9.step 1 to 5, 9 over */
'use strict';
Ride.FIELDS.open9=v=>({step:Number.isInteger(v?.step)&&v.step>=0&&v.step<=9?v.step:0,tips:{}});
const Film=(()=>{
 const P=Game.P,surf=(x,z)=>{const y=Rebuild.surface(x,z);return Number.isFinite(y)?y:8},ease=u=>u*u*(3-2*u),geo=(a,b)=>CityScale.project(a,b);
 let on=null;const el=()=>Open9.el(),black=v=>{el().querySelector('.blk').style.opacity=v};
 /* ---- the projector ---- */
 function play(shots,done,o={}){
  if(on)return;if(Live.on)Live.rules.film.on();else{if(Driver.on)Driver.leave();Guns.holster?.()}
  on={shots,i:-1,t:0,d:1,done,day:W.day,w:W.weather,quiet:Snd.quiet,G:new T3.Group(),wait:true,...o};on.G.name='Film';W.weather='clear';W.scene.add(on.G);
  document.body.classList.add('film');el().classList.add('on');el().querySelector('button').textContent='Skip · Space';el().querySelector('button').style.display=o.noskip?'none':'';black(1);
  if(o.bed){Snd.quiet=true;Bed9.start(shots.slice(0,shots.findIndex(s=>s.cut)).reduce((a,s)=>a+Open9.time(s)+.6,0))}next()
 }
 function strike(o){o.s?.off?.(o);while(o.G.children.length)disposeTree(o.G.children[0])}
 async function next(){
  const o=on;strike(o);Open9.card();const s=o.shots[++o.i];if(Live.on)Live.rules.film.clear(!!s?.empty);if(!s){finish(o);return}
  o.wait=true;o.s=s;black(1);try{const [x,z]=s.at();await Rebuild.eye([x,70,z],[x,60,z-30]);if(on!==o)return;await s.in?.(o)}catch(e){console.error(e);if(on===o)next();return}
  if(on!==o)return;o.t=0;o.d=Open9.time(s);o.li=0;o.lt=s.t0||.25;Open9.say();o.wait=false;black(0)
 }
 function update(dt){
  const o=on;if(!o||o.wait||o.out)return;o.t+=dt;Open9.line(o);if(o.bed)Bed9.update();
  if(o.t>=o.d&&!o.s.hold)next()
 }
 /* Last word on the camera, after Rebuild has set its own. */
 function lens(){
  const o=on;if(Me.G)Me.G.visible=false;if(!o||o.wait||!Rebuild.flight)return;
  const [p,q,f]=o.s.cam(clamp(o.t/o.d),o),v=Rebuild.flight;W.cam.position.copy(p);W.cam.up.set(0,1,0);W.cam.lookAt(q);W.cam.fov=f||50;W.cam.updateProjectionMatrix();
  const e=new T3.Euler().setFromQuaternion(W.cam.quaternion,'YXZ');Object.assign(v,{x:p.x,y:p.y,z:p.z,yaw:e.y,pitch:e.x})
 }
 function finish(o){
  if(o.out)return;o.out=true;Open9.say();black(1);
  setTimeout(async()=>{strike(o);disposeTree(o.G);Snd.quiet=o.quiet;if(o.bed)Bed9.end();W.day=o.keep??o.day;W.weather=o.w;Open9.card();try{if(Live.on)Live.rules.film.off();await o.done?.()}finally{on=null;document.body.classList.remove('film');black(0);setTimeout(()=>on||el().classList.remove('on'),500);if(Me.G)Me.G.visible=true}},380)
 }
 /* Out of the camera and onto the sidewalk, in front of a place of quests.js. */
 async function land(q){
  const s=q.spot?q:{x:q.x,z:q.z};if(!s.spot){await Rebuild.eye([q.x,60,q.z],[q.x,50,q.z-20]);for(let i=0;i<80&&!s.spot;i++)if(!Quests.settle(s))await still(30)}
  const o=s.spot;return o?Rebuild.start(-1,[q.n,o.x+Math.sin(o.a)*1.8,o.z+Math.cos(o.a)*1.8,0,o.a,o.y]):Rebuild.toggleFlight()
 }
 const skip=()=>{if(on&&!on.noskip)finish(on)};
 Open9.skip=skip;
 addEventListener('keydown',e=>{if(!on||document.querySelector('dialog[open]')||e.code==='Escape')return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&/^(Space|Enter|KeyE)$/.test(e.code))skip()},true);
 /* ---- what the shots need ---- */
 /* The middle of the street called so nearest to a point: where, and its direction as a unit vector. */
 function street(re,x,z){
  let b=null,l=1e9;for(const [,n,,,,k,p] of Geography.graph.street){if(!re.test(n||'')||k==='RAMP'||k==='EXPY')continue;for(let i=1;i<p.length;i++){const a=p[i-1],c=p[i],u=c[0]-a[0],v=c[1]-a[1],t=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)),X=a[0]+u*t,Z=a[1]+v*t,d=Math.hypot(X-x,Z-z);if(d<l){const m=Math.hypot(u,v)||1;l=d;b={x:X,z:Z,dx:u/m,dz:v/m}}}}
  if(b&&b.dz>0){b.dx*=-1;b.dz*=-1}return b||{x,z,dx:0,dz:-1} // always northbound
 }
 const on9=(s,f,r)=>({x:s.x+s.dx*f-s.dz*r,z:s.z+s.dz*f+s.dx*r}); // f metres on, r to the right
 const still=n=>new Promise(r=>setTimeout(r,n));
 async function who(o,id,day){
  W.day=day;const q=place(id),s=q.spot?{spot:q.spot}:{x:q.x,z:q.z};for(let i=0;i<80&&!s.spot&&on===o;i++){if(!Quests.settle(s))await still(30)}
  const w=s.spot||{x:q.x,y:surf(q.x,q.z),z:q.z,a:0};o.F=w;if(q.g)q.g.visible=false;const m=o.m=friendMesh(id);m.position.set(w.x,w.y+.02,w.z);m.rotation.y=w.a;o.G.add(m)
 }
 /* where the film's people and the theater stand: quests.js, or the full game's own */
 const place=id=>Live.on?Live.rules.film.place(id):Quests.by[id];
 const round=(u,o,a0,a1,r0,r1,h=1.5,look=1.3)=>{const F=o.F,a=F.a+lerp(a0,a1,u),r=lerp(r0,r1,u);return [V3(F.x+Math.sin(a)*r,F.y+h,F.z+Math.cos(a)*r),V3(F.x,F.y+look,F.z),42]};
 const back=o=>{for(const k of['theo','jameo','isaac'])if(place(k)?.g)place(k).g.visible=true};
 const view=(lat,lon,from,to,look,day,first)=>({d:5,haze:.0007,say:[],at:()=>geo(lat,lon),in(){W.day=day;if(first)Bed9.back()},cam(u){const [x,z]=geo(lat,lon),y=surf(x,z);return [V3(x+lerp(from[0],to[0],ease(u)),y+lerp(from[1],to[1],ease(u)),z+lerp(from[2],to[2],ease(u))),V3(x+look[0],y+look[1],z+look[2]),50]}});
 const says=i=>SHOTS9[i].say;
 /* ---- the eleven shots, on the real map ---- */
 const opening=[
  {d:6.5,t0:.9,say:says(0),at(){const a=Metro.stations.find(s=>s.name.startsWith('46th')).s,up=Math.sign(Metro.stations.find(s=>s.name.startsWith('Spring Garden')).s-a),l=Metro.states().filter(p=>(a-p.s)*up>250);const p=this.p=l.find(p=>p.v>6)||l[0]||{k:-1,s:a-300*up,dir:up};this.s=p.s+p.dir*150;const q=Metro.at(this.s,0);return[q[0],q[2]]},in(){W.day=.34},
   cam(u){const p=Metro.states().find(p=>p.k===this.p.k)||this.p,a=Metro.at(this.s,0),b=Metro.at(this.s+4,0),d=Math.hypot(b[0]-a[0],b[2]-a[2])||1,nx=-(b[2]-a[2])/d,nz=(b[0]-a[0])/d,t=Metro.at(p.s,0);return [V3(a[0]+nx*7,a[1]+6.5-u,a[2]+nz*7),V3(t[0],t[1]+1.5,t[2]),48]}},
  {d:5.5,haze:.0007,say:says(1),at:()=>[150,-560],in(){W.day=.29},cam:u=>[V3(lerp(250,150,ease(u)),lerp(310,235,ease(u)),lerp(-780,-560,ease(u))),V3(-20,75,0),46]},
  {d:6.5,empty:1,say:says(2),at:()=>{const s=street(/BROAD/i,60,900);return[s.x,s.z]},
   in(o){W.day=.36;const s=o.st=street(/BROAD/i,60,900),y=Math.atan2(-s.dx,-s.dz);CityTraffic.shut.push(o.shut={x:s.x+s.dx*20,z:s.z+s.dz*20,y:surf(s.x,s.z),r:60});
    for(let i=0;i<9;i++)for(const n of[-5,-1.8,1.8,5]){const q=on9(s,i*5.6+(n>0?1.6:0),n+rnd(-.3,.3)),m=carMesh(CARC[(i*3+n*2+20|0)%8]);m.position.set(q.x,surf(q.x,q.z)+.04,q.z);m.rotation.y=y+(n>0?0:Math.PI)+rnd(-.12,.12);o.G.add(m)}
    o.c=[0,1,2,3,4].map(i=>{const m=new T3.Group(),q=on9(s,6+i*6,i%2?.2:-3.4);EN.cone.mk({}).forEach(e=>m.add(e));m.position.set(q.x,surf(q.x,q.z)+.05,q.z);m.userData.y=m.position.y;m.rotation.y=y+Math.PI;o.G.add(m);return m});o.h=0},
   off(o){const i=CityTraffic.shut.indexOf(o.shut);if(i>=0)CityTraffic.shut.splice(i,1)},
   cam(u,o){o.c.forEach((m,i)=>m.position.y=m.userData.y+Math.abs(Math.sin(o.t*5+i*1.3))*.5);if(o.t>o.h){Snd.play('honk');o.h=o.t+rnd(.9,1.6)}const p=on9(o.st,-7+u*9,.2),q=on9(o.st,18,0);return [V3(p.x,surf(p.x,p.z)+2.6+u*.7,p.z),V3(q.x,surf(q.x,q.z)+1.2,q.z),50]}},
  {d:3.3,t0:.1,say:says(3),at:()=>[place('theo').x,place('theo').z],in:o=>who(o,'theo',.37),off:back,cam:(u,o)=>round(u,o,.75,.3,4.1,3,1.5,1.45)},
  {d:3.1,t0:.1,say:says(4),at:()=>[place('jameo').x,place('jameo').z],in:o=>who(o,'jameo',.4),off:back,cam:(u,o)=>{o.m.position.y=o.F.y+.02+Math.abs(Math.sin(o.t*4.6))*.05;return round(u,o,-.8,-.3,3.6,2.7)}},
  {d:3.1,t0:.1,say:says(5),at:()=>[place('isaac').x,place('isaac').z],in(o){o.h=0;return who(o,'isaac',.38)},off:back,cam:(u,o)=>{if(o.t>1.7&&!o.h){o.h=1;Snd.play('shutter')}return round(u,o,.3,.75,2.5,3.3)}},
  {d:7.5,t0:1.7,tail:1.2,cut:1,haze:.0011,say:says(6),at:()=>{const s=street(/BROAD/i,40,330);return[s.x,s.z]},
   in(o){W.day=.93;o.st=street(/BROAD/i,40,330);const m=o.m=FILM9.shape();m.scale.setScalar(4.6);m.rotation.y=.12;o.G.add(m);Bed9.cut();Snd.play('boom');Snd.tone(41,6,{v:.26,type:'sawtooth',to:30});o.al=0},
   cam(u,o){const e=1-(1-u)**2,p=on9(o.st,u*8,-6);const b=on9(o.st,185,-8);o.m.position.set(b.x,surf(b.x,b.z)+lerp(-62,-1,e)+Math.sin(o.t*1.3)*.5,b.z);if(o.t>o.d-1.5&&!o.al){o.al=1;Game.glitch=1;Snd.play('alarm')}return [V3(p.x,surf(p.x,p.z)+4+u*4,p.z),V3(0,lerp(26,52,e),0),58]}},
  view(39.9524,-75.1636,[95,260,-560],[60,190,-380],[-124,60,0],.35,true),
  view(39.9656,-75.1810,[-230,190,300],[-50,130,280],[20,40,-20],.39),
  view(39.9535,-75.1395,[260,200,260],[150,140,90],[-520,60,10],.42),
  {d:6.5,t0:.5,say:says(10),at:()=>{const q=place('tower');return[q.x,q.z]},
   async in(o){W.day=o.day;Bed9.fade(8);const q=place('tower'),s=q.spot?q:{x:q.x,z:q.z};for(let i=0;i<80&&!s.spot&&on===o;i++)if(!Quests.settle(s))await still(30);Learn9.at=s.spot||{x:q.x,y:surf(q.x,q.z),z:q.z,a:0};Learn9.dolores();o.c=0},
   cam(u,o){
    if(o.t>1&&!o.c){o.c=1;Open9.card('We’re Getting There','All of Philadelphia. Eventually.');Snd.play('chime')}if(u>.62&&o.c===1){o.c=2;Open9.card()}
    const a=Learn9.L(3,16),b=Learn9.L(2,0),s=Learn9.start(),e=ease(clamp((u-.3)/.7)),y=Learn9.at.y;return [V3(a.x,y+7,a.z).lerp(V3(s.x,y+1.62,s.z),e),V3(b.x,y+3,b.z).lerp(V3(Learn9.at.x,y+1.5,Learn9.at.z),e),lerp(52,72,e)]}}
 ];
 const start=()=>play(opening,async()=>{
  if(Live.on){Learn9.undo();Game.toStreet(...Learn.start9());P.pitch=.1;Learn.begin(1);return}
  if(!Learn9.at)await land(Quests.by.tower);else await Learn9.stand();Learn9.begin(1)},{bed:1});
 /* ---- the parade up Broad Street ---- */
 function parade(){
  const LEN=125;let road,y0,yaw,float,crowd,conf,paper,shut,done=false;
  const at=(f,r)=>{const q=on9(road,f,r);return V3(q.x,surf(q.x,q.z),q.z)};
  play([{d:1e3,hold:1,empty:1,say:[],at(){road=street(/BROAD/i,60,250);Object.assign(road,on9(road,0,-7.5)); // two one-way halves here: down the middle
   return[road.x,road.z]},
   in(o){
    W.day=.795;Snd.combat=false;yaw=Math.atan2(-road.dx,-road.dz);CityTraffic.clear();CityTraffic.shut.push(shut={x:road.x+road.dx*60,z:road.z+road.dz*60,y:surf(road.x,road.z),r:120});
    crowd=[];for(let i=0;i<110;i++){const m=person({seed:i*7+1,lod:1,pose:i%3?'cheer':'wave',shirt:pick(['#004c54','#e81828','#f74902','#0a8fd8','#ffffff'])}),s=i%2?1:-1,p=at(i*1.15-4+rnd(-.5,.5),s*rnd(4.4,8.4));m.position.copy(p);m.userData.y=p.y;m.rotation.y=yaw+s*Math.PI/2;o.G.add(m);crowd.push(m)}
    const f=new GB();f.bx(0,.5,0,3,.9,7,'#1e6b46');f.bx(0,1.4,-1.4,2.6,1.2,4,'#efe6c4');f.bx(0,2.6,-1.4,2.8,.3,4.3,'#1e6b46');for(let i=0;i<6;i++)for(const s of[-1,1])f.box(s*1.32,2,-3+i*.7,.05,.7,.5,'#ffe9b8',{glow:1.5});for(let i=0;i<28;i++)f.sph(Math.cos(i/28*TAU)*1.6,1.5,Math.sin(i/28*TAU)*3.6,.1,['#ff5a5a','#ffd23f','#5cffb0','#5cc8ff'][i%4],{glow:5});float=f.mesh();o.G.add(float);
    conf=new T3.InstancedMesh(new T3.PlaneGeometry(.12,.2),new T3.MeshStandardMaterial({side:T3.DoubleSide}),700);paper=[];for(let i=0;i<700;i++){conf.setColorAt(i,C(pick(['#ffd23f','#e81828','#0a8fd8','#ffffff','#2fbf71','#f26a1b'])));paper.push({x:rnd(-13,13),y:rnd(0,16),z:rnd(-34,14),v:rnd(.8,2),a:rnd(0,6)})}conf.frustumCulled=false;o.G.add(conf);Snd.play('crowd');Snd.play('bell');o.was=0
   },
   off(){const i=CityTraffic.shut.indexOf(shut);if(i>=0)CityTraffic.shut.splice(i,1)},
   cam(u,o){
    const t=o.t,dt=Math.min(.1,t-o.was);o.was=t;const p=at(Math.min(LEN,t*3.2),0),s=Math.sin(yaw),c=Math.cos(yaw),w=(x,y,z)=>V3(p.x+x*c+z*s,p.y+y,p.z-x*s+z*c);y0=y0===undefined?p.y:damp(y0,p.y,4,dt);p.y=y0;
    float.position.copy(p);float.rotation.y=yaw;crowd.forEach((m,i)=>m.position.y=m.userData.y+Math.abs(Math.sin(t*5+i))*.22);
    paper.forEach((q,i)=>{q.y-=q.v*dt;if(q.y<0)q.y=16;_e.set(t*3+q.a,q.a+t*2,0);_q.setFromEuler(_e);_m.compose(w(q.x+Math.sin(t+q.a)*.4,q.y,q.z),_q,_s.setScalar(1));conf.setMatrixAt(i,_m)});conf.instanceMatrix.needsUpdate=true;
    if(Math.random()<dt*.35)Snd.play('crowd');
    if(Math.random()<dt*2.2){const k=pick(['#ff5a5a','#ffd23f','#5cffb0','#5cc8ff','#ff7ad8','#ffffff']),v=on9(road,250+rnd(-30,90),rnd(-110,110));FX8.emit(110,V3(v.x,p.y+rnd(90,170),v.z),{c:k,sp:26,life:2.2,s:.7,g:6});Snd.tone(80,.5,{v:.22,to:30});Snd.nz(.7,1400,{v:.12,to:300})}
    if(t>16&&!done){done=true;card()}
    const a=w(Math.sin(t*.23)*.3,3.9+Math.sin(t*3)*.02,2.4),h=Math.sin(t*.35)*.38;return [a,w(-Math.sin(h)*30,3.9+3+Math.sin(t*.3)*1.4,2.4-Math.cos(h)*30),72]
   }}],async()=>{W.day=.4;if(Live.on){const e=stn('L','15th St/City Hall').ent;Game.toStreet(e.x,e.z-2,e.ry);Hero.heal();Game.store();UI.toast('Free ride','Everything stays open. Go get those three-star scores.',5);return}await land(Quests.by.under);Hero.heal();Ride.store();UI.toast('Free ride','Everything stays open. Go get those three-star scores.',5)},{noskip:1,keep:.4})
 }
 function card(){
  const S=Game.save,n=Object.keys(S.stamps).length,st=Object.values(S.stamps).reduce((a,b)=>a+b,0),fact=(a,b)=>`<div><b>${a}</b><span>${b}</span></div>`;
  FriendKit.card(`<h2>You got there.</h2><p>The whole city came out.</p><div class="goals">${fact(n+'/'+HUBS.length,'hubs stamped')}${fact(st,'stars')}${fact(Depths.friends()+'/'+Object.keys(FRIENDS).length,'friends made')}${fact(Bosses.keys(),'keys')}${fact(s8().tapes.length+'/7','tapes heard')}${fact(Math.max(1,Math.floor((S.stats.time||0)/60)),'minutes')}</div><p>${s8().end===1?'Barnaby Gridley works the information window at 15th Street now. He gives very good directions. He takes the train home.':'There’s a bench seven floors under City Hall with a man on it. Dot sends somebody down with coffee on Tuesdays.'}</p>`,[['Keep riding',()=>{if(on)finish(on)}]],true)
 }
 /* A brand new game, opened without anything in the address: the film, then the lesson. A lesson that was cut short goes on. */
 function fresh(){
  if(location.search)return;const n=o9().step;
  if(!Ride.when&&!n){start();return}
  const q=Quests.by.tower;if(n>0&&n<6){if(Math.hypot(q.x-P.x,q.z-P.z)<700)Learn9.begin(n===2?1:n===5?4:n);else o9().step=9}
 }
 return {play,update,lens,skip,opening:start,parade,fresh,street,get haze(){return on?.s?.haze??.0031},get on(){return on}}
})();

const Learn9=(()=>{
 const P=Game.P,M_=()=>Miss.on?.learn9;let at=null,m=null,sign=null,q=[],qt=0,step=0,late=0,retry=0;
 const L=(u,v)=>({x:at.x+Math.cos(at.a)*u+Math.sin(at.a)*v,z:at.z-Math.sin(at.a)*u+Math.cos(at.a)*v}); // u along the sidewalk, v towards the street
 const start=()=>L(-11,0),spot=()=>L(-3.2,0),tower=()=>Quests.by.tower,y=(x,z)=>FriendKit.ground(x,z,at.y)??at.y;
 const tell=(...l)=>{q=l;qt=0},set=n=>{step=n;o9().step=n;late=0;Ride.store()};
 function dolores(){if(m)return;const s=spot(),a=start();m=kitPerson({seed:69,body:'f',pose:'wave',hat:'conductor',shirt:'#1f3f7a',pants:'#20242c',hair:'#8b8b8b',plain:1});m.name='Dolores';m.position.set(s.x,y(s.x,s.z)+.02,s.z);m.rotation.y=Math.atan2(a.x-s.x,a.z-s.z);W.scene.add(m)}
 function unsign(){if(sign)disposeTree(sign.G);sign=null}
 function gone(){if(m)disposeTree(m);m=null;unsign();tell();Quests.errand=null}
 function stand(){const s=start();return Rebuild.start(-1,['Tower Theater',s.x,s.z,0,Math.atan2(-(at.x-s.x),-(at.z-s.z)),y(s.x,s.z)])}
 function skip(quiet){const was=M_();set(9);if(was)Miss.end();gone();if(!quiet)UI.toast('The city’s yours','Esc lists all the keys. The map is on G.',5)}
 function go(o){
  Miss.go(o);const k=Marks.a.find(k=>k.tag==='miss');if(k)k.snap='ground';
  const e=o.to||(o.x!==undefined&&{x:o.x,z:o.z});Quests.errand=e?{id:'errand',kind:'job',n:o.n||o.txt,x:e.x,z:e.z}:null
 }
 function plant(){
  unsign();const p=L(5,.4),s=spot(),g=new GB(),G=new T3.Group();g.bx(0,0,0,.5,.08,.5,'#2a2c30');g.bx(0,.08,0,.07,1.2,.07,'#8a8f96');g.box(0,1.65,0,.92,.92,.05,'#ff8a1e',{rz:Math.PI/4});g.box(0,1.65,.03,.78,.78,.02,'#1a1a1a',{rz:Math.PI/4});g.box(0,1.65,.045,.7,.7,.02,'#ff8a1e',{rz:Math.PI/4});for(const x of[-.12,.12])g.box(x,1.72,.06,.07,.2,.02,'#1a1a1a');g.box(0,1.47,.06,.36,.06,.02,'#1a1a1a');
  G.add(g.mesh(MAT.vc));G.name='Sign';G.position.set(p.x,y(p.x,p.z)+.02,p.z);G.rotation.y=Math.atan2(s.x-p.x,s.z-p.z);W.scene.add(G);sign={G,hp:1,t:0};
  sign.q={x:p.x,y:G.position.y,z:p.z,cop:0,jolt:0,burn:null,sc:1.5,w:{},m:G,flat:false,a:G.rotation.y,max:1,level:1,get hp(){return sign?.hp??0},set hp(v){},get up(){return !!sign&&sign.hp>0},struck(){if(!sign)return;sign.hp=0;sign.t=.9;G.rotation.x=-.5;Snd.play('crit');Snd.nz(.3,3200,{v:.2,q:8})}}
 }
 function next(n){
  set(n);const s=spot();
  if(n===1){tell(...TELL9.hi);go({txt:'Walk to Dolores. W A S D moves you, the mouse looks around.',x:s.x,z:s.z,r:3,n:'Dolores',fn:()=>next(2)})}
  else if(n===2){tell(['dolores','See that orange sign? That’s theirs. Knock it down for me, hon.']);plant();go({txt:'Z takes out a gun. Shoot the orange sign.'})}
  else if(n===3){tell(...TELL9.tower);const t=tower().spot||at;go({txt:'Press E at the Tower’s stand, then play its game for your first stamp.',to:t,n:'Tower Theater'})}
  else if(n===4){tell(...TELL9.el);const a=Metro.stations.find(s=>s.name.startsWith('69th')),p=Metro.at(a.s,0);go({txt:'Walk to the 69th Street station and up to the platform.',to:{x:p[0],z:p[2]},n:'69th Street station'})}
  else if(n===5)go({txt:'Wait for the doors to open, then walk on.'});
 }
 function fight(){
  unsign();tell(...TELL9.arm);let k=0;go({txt:'Knock out the cone-heads. X dodges, Space jumps.'});late=0;
  Game.streetFight(['cone','cone'],{max:2,at:()=>{const c=L(7+2*(k++%2),.3);return V3(c.x,y(c.x,c.z),c.z)},onWin:()=>{if(!M_())return;Snd.play('win');Game.heal(40,true);next(3)},onLose:()=>{late=1}});for(const e of Combat.list)e.hp=e.max=60
 }
 function done(){set(9);Miss.end();gone();Snd.play('win');Ride.earn(20,'Dolores',true);UI.toast('You’re riding','G opens the map. Press Esc for everything else.',7);setTimeout(()=>Radio.play(TELL9.grid),4000)}
 function upd(dt){
  if(step>=9)return false;if(q.length&&(qt-=dt)<=0){const l=q.shift()[1];UI.say('Dolores',l);Snd.say(l,{pitch:.92,rate:1.02});qt=UI.sayT+.15}
  if(m&&!Hero.riding())m.rotation.y+=angDiff(m.rotation.y,Math.atan2(P.x-m.position.x,P.z-m.position.z))*Math.min(1,dt*3);
  if(sign&&sign.t>0&&(sign.t-=dt)<=0){fight();return}
  const s=spot(),far=Math.hypot(P.x-s.x,P.z-s.z);
  if(step===2&&late&&!Combat.on&&!UI.fading){late=0;tell(...TELL9.lost);go({txt:'Catch your breath, then go back to Dolores.',x:s.x,z:s.z,r:5,n:'Dolores',fn:()=>fight()});return}
  if(step<4&&Game.save.stamps.tower)next(4);
  if(Metro.ride){done();return false}
  if(step===4&&Metro.on)next(5);else if(step===5&&!Metro.on)next(4);
  if(far>1500)skip(1)
 }
 async function begin(n=1){
  if(Miss.on)Miss.end();const t=tower();
  if(!at||Math.hypot(P.x-at.x,P.z-at.z)>400){if(!t.spot)await Quests.go('tower');for(let i=0;i<60&&!t.spot;i++)await new Promise(r=>setTimeout(r,50));at=t.spot;if(!at){set(9);return}if(n===1)await stand()}
  if(t.spot)at=t.spot;gone();Miss.start({n:'First stop',learn9:1,color:'#ffd23f',upd,off:gone,fail:()=>{const n=step;clearTimeout(retry);retry=setTimeout(()=>{if(step===n&&n<6&&!Miss.on)begin(n===5?4:n)},2600)}});dolores();next(n)
 }
 if(!Live.want)Learn.skip=skip;
 Guns.people.push(()=>sign?[sign.q]:[]);
 FriendKit.uses.push(add=>{if(m&&M_()&&!sign&&!Combat.on&&step>1){const p=m.position;add(p.x,p.y,p.z,1.9,'Talk to Dolores',()=>{tell();Talk.run('dolores','You want me to walk you through it, or you know your way around?',null,[['Walk me through it',null],['I know my way around',()=>skip()]])})}});
 // Nobody is knocked out in their first lesson.
 const hurt=Hero.hurt;if(!Live.want)Hero.hurt=function(n){if(M_())n=Math.min(n,Math.max(0,Game.save.hp-25)/1.4);if(n>0)hurt.call(this,n)};
 return {undo:gone,L,start,spot,stand,dolores,begin,skip,get step(){return step},get on(){return !!M_()},get at(){return at},set at(v){at=v}}
})();
