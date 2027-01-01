/* tire-runs.js: Nunzio's tire runs on the 1:1 map. The words, spots, pay and rules are the
   first game's (nightdump.js). Take his van to a road nobody uses, stop, and roll the tires
   out with E while nobody looks. The piles stay until you haul them away, which pays too.

   YARD and DUMPS are real places: x, z of the curb where you stop, px, pz where the pile
   lies, a the way the road runs. Nunzio and the piles are places in quests.js.
   Saved in Game.save.dump {pile: {id: tires}, runs: {id: times}}. See docs/crime-work.md. */
'use strict';
const TireRuns=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,XP={first:60,again:15,clean:15},CLEAR=300,MOST=18;
 const YARD={x:-5117,z:4826,a:1.351};
 const DUMPS={
  ferry:{n:'Penrose Ferry Road',hood:'Eastwick',x:-4121.8,z:6496.4,px:-4124.7,pz:6498.1,a:-2.616,k:7,pay:190,d:'A bend by the marsh. The only traffic is geese.'},
  milnor:{n:'Milnor Street',hood:'Bridesburg',x:7446.2,z:-5904.2,px:7445.5,pz:-5908.4,a:1.738,k:8,pay:260,d:'One block of fence between the highway and the river.'},
  allegheny:{n:'The end of Allegheny Avenue',hood:'Port Richmond',x:5524,z:-3068,px:5526.7,pz:-3069.8,a:.59,k:9,pay:300,d:'Where the avenue runs out. Truckers cut through, so keep an eye open.'},
  hog:{n:'Hog Island Road',hood:'Behind the airport',x:-9570.7,z:9775.3,px:-9569.9,pz:9778.5,a:1.814,k:12,pay:420,d:'A mile of nothing, with planes over it. Far, but nobody’s ever there.'}
 };
 const few=(v,b)=>Object.fromEntries(Object.keys(DUMPS).filter(k=>Number.isFinite(v?.[k])&&v[k]>=1).map(k=>[k,Math.round(Math.min(b,v[k]))]));
 Ride.FIELDS.dump=v=>({pile:few(v?.pile,MOST),runs:few(v?.runs,1e6)});
 const late=()=>W.day<.24||W.day>.8,tire=(g,x,y,z,o={})=>g.add('torus',x,y,z,.37,.37,1.15,'#1b1c1f',{rx:Math.PI/2,...o});
 let run=null,line,told='',wait=0;
 /* ---- the yard ---- */
 function yard(){
  const G=new T3.Group(),g=new GB(),R=new RNG(77);
  g.box(0,.03,-3.5,10.6,.05,6.6,'#4a4743');g.bx(-2.6,-.3,-4.7,4.8,3.4,3.6,'#7a8a8e');g.box(-2.6,3.2,-4.6,5.2,.18,4,'#4f5a5e');g.box(-3.4,1.3,-2.88,1.1,2.3,.05,'#39424a');g.box(-1.5,1.7,-2.88,1.5,1,.05,'#e8d9a0',{glow:.6});
  for(let i=0;i<6;i++)for(let j=0,n=R.i(4,8);j<n;j++)g.add('torus',1.5+(i%3)*1.15,.16+j*.26,-5.6+(i/3|0)*1.25,.42,.42,1.2,'#1c1d20',{rx:Math.PI/2});
  G.add(g.mesh());const s=panel(signTex('NUNZIO’S USED TIRES',{bg:'#e0b02a',ink:'#17181c',center:true,w:512,h:96}),4.4,.82,.7);s.position.set(-2.6,3.8,-2.7);G.add(s);
  const m=kitPerson({seed:611,body:'m',plain:1,hat:'cap',shirt:'#4a5a3a'});m.position.set(.2,.05,-1.5);G.add(m);Gfx.adopt(G);return G
 }
 const level=(o,pts)=>{let y=-1e9;for(const [u,v] of pts){const p=L2W({x:o.x,z:o.z,ry:o.a},u,v);if(!K.loaded(p.x,p.z))return null;const h=Rebuild.surface(p.x,p.z);if(Number.isFinite(h))y=Math.max(y,h)}return y>-1e8?{x:o.x,y,z:o.z,a:o.a}:null};
 function pile(id){const n=S().dump.pile[id]||1,g=new GB(),R=new RNG(id.length*31+n);for(let i=0;i<Math.min(MOST,n);i++){const a=R.r(0,TAU),q=R.r(0,1.5);tire(g,Math.cos(a)*q,.15+(i%4)*.2,Math.sin(a)*q,{rx:Math.PI/2+R.r(-.35,.35),rz:R.r(-.3,.3)})}return g.mesh()}
 /* The pile is drawn again with the tires it has now. */
 const redraw=id=>{DUMPS[id].stale=1};
 function card(){
  if(Miss.busy())return;const D=S().dump,N=late();
  K.card(`<h2>Nunzio’s Used Tires</h2><p class="lead">“The city wants four dollars a tire to take ’em. I want to give YOU the four dollars.”</p><p>Take the van out, dump the load, and don’t be seen doing it. Anybody passing by fills the meter. If somebody calls it in, lose the patrol cars and you still get paid.</p><ul>${Object.values(DUMPS).map(d=>`<li><b>${esc(d.n)}</b>, ${esc(d.hood)}. ${d.k} tires, ${$n(Math.round(d.pay*(N?1.25:1)))}. ${esc(d.d)}${D.pile[d.id]?' <i>Your last load’s still there.</i>':''}</li>`).join('')}</ul><p class="dim">${N?'After dark pays a quarter more, and there are fewer people around.':'After dark pays a quarter more.'} Feeling bad about it? Go back to any pile and haul it away.</p>`,[...Object.keys(DUMPS).map(k=>[DUMPS[k].n,()=>start(k)]),['I’m good']],true)
 }
 /* ---- a run ---- */
 function start(id){
  if(!StarMissions.may())return;const D=DUMPS[id],q=StarMissions.kerb(P.x,P.z),was=Driver.last,v=StarMissions.lend('hauler','#e8e6df',q.x,q.z,q.yaw);if(!v)return;Driver.last=was;
  const g=new GB();for(let i=0;i<6;i++)tire(g,i%2?.4:-.4,2.2+(i/4|0)*.24,-.4+(i%4/2|0)*.9);const load=g.mesh();v.m.add(load);
  const J=run={D,id,v,load,left:D.k,st:'drive',pay:Math.round(D.pay*(late()?1.25:1)),seen:0,hot:0,cd:0,out:0,eye:0,look:0,called:0,held:0,junk:[]};
  StarMissions.begin({n:'Tire run',color:'#e0b02a',txt:'',upd:dt=>update(dt),fail:w=>{StarMissions.back();UI.toast('Tire run: not this time',(w||'')+' Nunzio’s got more tires.',5)}},()=>{
   run=null;disposeTree(load);for(const j of J.junk)disposeTree(j.m);if(J.left<D.k){const o=S().dump.pile;o[id]=Math.min(MOST,(o[id]||0)+D.k-J.left);redraw(id);Ride.store()}});
  StarMissions.go({n:D.n,txt:`Drive the load to ${D.n}`,x:D.x,z:D.z,r:10,on:1,fn:()=>{J.st='dump';Miss.go({txt:'',n:D.n});Quests.errand=null;UI.toast('This is the spot','Stop and press E to roll them out. Wait if somebody’s coming.',5)}});
  UI.say('Nunzio','Lights off, radio off, and if anybody asks, you’re an artist.')
 }
 /* How exposed you are: moving cars and people who are close and have a clear view. */
 function eyes(){
  let n=0;const o=V3(P.x,P.y+1.8,P.z),sees=(x,y,z)=>{const d=V3(x,y+1.3,z).sub(o),l=d.length();return l<1||Guns.wall(o,d.divideScalar(l),l)>l-1.2};
  for(const c of Traffic.a){const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<36&&c.v>.3&&Math.abs(c.y-P.y)<4&&sees(c.x,c.y,c.z))n+=1.2-d/36}
  for(const p of Crowd.a){const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<26&&p.up&&Math.abs(p.y-P.y)<4&&sees(p.x,p.y,p.z))n+=.8-d/40}return Math.min(2.4,n)
 }
 const ready=()=>{const J=run,v=Driver.on;return !!J&&J.st==='dump'&&J.left>0&&!Hero.down&&!K.fight&&(!v||Math.abs(v.v)<2)&&Math.hypot(P.x-J.D.x,P.z-J.D.z)<26&&Math.hypot(P.x-J.v.x,P.z-J.v.z)<9};
 function toss(){
  const J=run;if(!ready()||J.cd>0)return;const D=J.D,v=J.v,x=v.x+Math.sin(v.h)*3.1,z=v.z+Math.cos(v.h)*3.1,dx=D.px-x,dz=D.pz-z,l=Math.hypot(dx,dz)||1,k=clamp(l*.55,1.2,5),g=new GB();J.cd=.55;J.left--;J.hot=1.3;tire(g,0,0,0);
  const m=g.mesh();m.name='Tire';W.scene.add(m);J.junk.push({m,x,y:v.h0+1.2,z,vx:dx/l*k+rnd(-.8,.8),vz:dz/l*k+rnd(-.8,.8),vy:2,s:rnd(-4,4)});Snd.play('throw');if(J.left===D.k>>1)J.load.visible=false;
  if(J.left<=0){J.st='leave';UI.toast('That’s the load','Now get away from here.',3);Snd.play('good')}
 }
 function roll(J,dt){for(const j of J.junk){if(j.still)continue;j.vy-=Phys.g*dt;j.x+=j.vx*dt;j.z+=j.vz*dt;j.y+=j.vy*dt;const h=(K.ground(j.x,j.z,j.y)??j.y-.13)+.13;if(j.y<h){j.y=h;j.vy=j.vy<-1?-j.vy*.45:0;const f=Math.exp(-dt*7);j.vx*=f;j.vz*=f;j.s*=f;if(!j.vy&&Math.hypot(j.vx,j.vz)<.08)j.still=1}j.m.position.set(j.x,j.y,j.z);j.m.rotation.y+=j.s*dt}}
 function update(dt){
  const J=run,M=Miss.on;if(!J||!(dt>0))return;const D=J.D,v=J.v,st=Police.status.state;roll(J,dt);J.cd-=dt;J.hot=Math.max(0,J.hot-dt);
  // Arrested: the police forget you, and so does Nunzio.
  if(st==='held')J.held=1;else if(Police.n)J.held=0;else if(J.held){Miss.fail('Pulled over.');return false}
  if(!Driver.cars.includes(v)||v.hp<=0){Miss.fail('The van’s done.');return false}
  J.out=Driver.on===v?0:J.out+dt;if(J.out>45&&J.left>0){Miss.fail('You lost the van.');return false}if(J.st==='drive')return;
  const d=Math.hypot(P.x-D.x,P.z-D.z);
  if(J.st==='dump'){
   if((J.look-=dt)<=0){J.look=.2;J.eye=eyes()}const e=J.hot>0?J.eye:0;J.seen=clamp(J.seen+(e>.1?e*.2:-.09)*dt);M.bar=J.seen;
   M.txt=d>26?'Go back to the spot':e>.1?'Somebody can see you! Stop':`${J.left} tire${J.left===1?'':'s'} left${J.eye>.1?' · somebody’s coming':''}`;if(d>170){Miss.fail('You drove off with the load.');return false}
  }else{
   const hot=Police.n||st==='call';M.bar=J.seen||null;M.txt=Police.n?'Lose the patrol cars':d<CLEAR?`Get clear of the area (${Math.round((CLEAR-d)/10)*10} m)`:'';
   if(!hot&&d>=CLEAR){
    const r=S().dump.runs,first=!r[J.id];r[J.id]=(r[J.id]||0)+1;Miss.end();Snd.play('win');Ride.earn(J.pay,'Nunzio pays cash');Skills.award(first?XP.first:XP.again);UI.toast('Clean getaway','The street’s not clean. You are. Leave the van anywhere, he’ll find it.',5);S().stats.tires=(S().stats.tires||0)+D.k;Ride.store();return false}
  }
  if(J.seen>=1&&!J.called){J.called=1;Police.crime(2,'Illegal dumping',null,200);UI.toast('Somebody called it in',J.left?'Finish up or run for it.':'Lose them, then get paid.',4)}
 }
 function clean(id){
  const n=S().dump.pile[id];if(!n||UI.fading||Miss.busy())return;
  UI.fade(()=>{delete S().dump.pile[id];redraw(id);Snd.play('win');Ride.earn(20+n*5,'Hauled away');Skills.award(XP.clean);Game.heal(15,true);UI.toast(`${n} tires, gone`,`${DUMPS[id].n} looks like somebody cares about it.`,4);Ride.store()},'Two hours and one bad back later',.5)
 }
 function tick(dt){
  if((wait-=dt)>0)return;wait=.1;const s=ready()&&!K.open()?`E  ·  Roll one out (${run.left} left)`:'';if(s!==told){told=s;Hud.ask(line,s)}
  for(const id in DUMPS){const D=DUMPS[id],q=D.q;if(D.stale&&!q.g)D.stale=0;q.ok=!!S().dump.pile[id]||!!q.g}
 }
 // At the wheel E is the next tire. Before the car doors, so this listens from the start.
 addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.metaKey||e.ctrlKey||e.altKey||!ready()||Trouble.hand()||K.open()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)toss()},true);
 function init(){
  S().dump=Ride.FIELDS.dump(S().dump);line=Hud.line();const at=(u,v)=>L2W({x:YARD.x,z:YARD.z,ry:YARD.a},u,v),n=()=>Object.keys(S().dump.runs).length,N=Object.keys(DUMPS).length;
  // You meet him in front of his shed, so that is the place.
  const q=at(.2,-1.5);Quests.add({id:'nunzio',kind:'job',n:'Nunzio’s Used Tires',area:'Southwest Philly',say:'“I don’t know where they go. That’s the whole service.”',act:'Ask Nunzio about work',x:q.x,z:q.z,over:()=>n()>=N,hint:()=>`${n()?n()+' of '+N+' spots used · ':''}Dump a van of tires where nobody looks`,
   find:()=>{const o=level(YARD,[[-4,-5],[0,-3],[4,-5],[0,0]]);return o&&{...o,x:q.x,z:q.z}},run:card,
   build:o=>{const G=yard();G.position.set(-.2,0,1.5);return{m:[G],cols:[[-2.6,-4.7,2.4,1.8],[2.65,-5,1.75,1.2],[.2,-1.5,.25,.25]].map(([u,v,w,d])=>{const p=at(u,v);return{x:p.x,z:p.z,w,d,a:YARD.a,y:0}})}}});
  for(const id in DUMPS){const D=DUMPS[id];D.id=id;D.q=Quests.add({id:'tires-'+id,kind:'job',n:'Tires: '+D.n,area:D.hood,say:'',plain:1,act:'Haul these tires away',x:D.px,z:D.pz,a:D.a,away:()=>!S().dump.pile[id]||!!D.stale,over:()=>false,hint:()=>'Your pile. Clean it up for a few dollars',find:()=>level({x:D.px,z:D.pz,a:D.a},[[0,0]]),run:()=>clean(id),build:()=>({m:[pile(id)],col:[1.2,1.2]})})}
  DevUI.add('you',function(){
   return this.h('Tire runs',`${n()} of ${N} spots used`)+this.seg([this.b('Nunzio',()=>{this.close();Quests.go('nunzio')}),...Object.keys(DUMPS).map(k=>this.b(esc(DUMPS[k].n),async()=>{if(Miss.on)Miss.fail('Stopped from dev mode.');this.close();if(await Quests.go('nunzio'))start(k)})),this.b('Skip to the spot',()=>{if(run?.st==='drive'){this.close();const v=run.v,D=run.D;Rebuild.go({n:D.n,x:D.x,z:D.z,street:1}).then(()=>{if(Driver.on)Driver.leave(false);Object.assign(v,{x:D.x,z:D.z,h0:K.ground(D.x,D.z)??v.h0});Driver.enter(v)})}}),this.b('Clean slate',()=>{S().dump={pile:{},runs:{}};for(const k in DUMPS)redraw(k)})])
  })
 }
 return{init,update:tick,start,toss,clean,ready,eyes,DUMPS,YARD,get run(){return run}}
})();
SideStories.parts.push(TireRuns);
