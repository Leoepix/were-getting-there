/* fishing.js: fishing on the Schuylkill and the Delaware, on the 1:1 map.

   The fish, the junk, the words, the pay and the fight with the line are the first
   game's (js/rivers.js on main). Where the water is comes from this map: GroundCover
   says what is river, and its level is the tide below the Fairmount dam and the
   river's own height above it. You can fish from any bank, pier or wharf within reach of
   either river. Fourteen named places have a sign, bite faster and run bigger.

   Nothing is kept: every fish goes back, and the pay is a made-up tagging program.
   Saved in Game.save.fish: n {fish: how many}, best {fish: pounds}, at {place: catches},
   total (junk counts), all (1 once the prize for all ten was paid). See docs/fishing.md. */
'use strict';
/* p: the middle of the river, traced from this map's own water. r: how far from it the water still belongs to this river, in meters. */
const RIVERS={
 schuylkill:{n:'Schuylkill',r:260,p:[[39.8878,-75.1948],[39.8926,-75.1956],[39.8941,-75.1971],[39.8949,-75.2009],[39.8947,-75.2061],[39.8993,-75.2140],[39.9078,-75.2157],[39.9092,-75.2154],[39.9104,-75.2141],[39.9106,-75.2079],[39.9114,-75.2065],[39.9185,-75.2020],[39.9199,-75.2021],[39.9209,-75.2035],[39.9209,-75.2090],[39.9216,-75.2107],[39.9240,-75.2125],[39.9282,-75.2114],[39.9358,-75.2055],[39.9423,-75.2049],[39.9433,-75.2037],[39.9440,-75.2002],[39.9422,-75.1955],[39.9428,-75.1921],[39.9496,-75.1833],[39.9567,-75.1796],[39.9593,-75.1796],[39.9661,-75.1847],[39.9681,-75.1869],[39.9694,-75.1904],[39.9765,-75.1943],[39.9812,-75.2028],[39.9840,-75.2043],[39.9868,-75.2030],[39.9949,-75.1941],[39.9971,-75.1926],[40.0021,-75.1913],[40.0062,-75.1923],[40.0072,-75.1936],[40.0088,-75.1999],[40.0115,-75.2058],[40.0147,-75.2100],[40.0193,-75.2154],[40.0229,-75.2222],[40.0279,-75.2317],[40.0371,-75.2435],[40.0380,-75.2456],[40.0413,-75.2483],[40.0495,-75.2600],[40.0592,-75.2686],[40.0641,-75.2741],[40.0697,-75.2780],[40.0725,-75.2816],[40.0732,-75.2831],[40.0731,-75.2867],[40.0702,-75.2958],[40.0689,-75.3040],[40.0701,-75.3087],[40.0734,-75.3140],[40.0766,-75.3170],[40.0826,-75.3199],[40.0888,-75.3215],[40.0983,-75.3213],[40.1048,-75.3264],[40.1061,-75.3295],[40.1068,-75.3344],[40.1088,-75.3382],[40.1115,-75.3512],[40.1155,-75.3606],[40.1163,-75.3673]]},
 delaware:{n:'Delaware',r:900,p:[[39.8600,-75.2373],[39.8735,-75.2127],[39.8807,-75.1940],[39.8834,-75.1494],[39.8870,-75.1377],[39.9005,-75.1295],[39.9167,-75.1295],[39.9329,-75.1359],[39.9492,-75.1359],[39.9618,-75.1307],[39.9699,-75.1119],[39.9762,-75.0780],[39.9888,-75.0627],[40.0050,-75.0545],[40.0149,-75.0416],[40.0203,-75.0135],[40.0501,-74.9737]]}
};
/* rivers (s, d), rarity weight, smallest and largest in pounds, fight 0 to 1, pay, dollars a pound */
const FISH={
  sunfish: { n: 'Redbreast sunfish', w: 26, r: 'sd', lb: [.2, .9], f: .1, pay: 4, per: 3, c: '#c8843a', say: 'Small, orange, furious.' },
  perch: { n: 'White perch', w: 22, r: 'd', lb: [.4, 1.8], f: .18, pay: 6, per: 3, c: '#b9c2c4', say: 'Every spring, like clockwork.' },
  small: { n: 'Smallmouth bass', w: 17, r: 's', lb: [.8, 5], f: .42, pay: 10, per: 5, c: '#7f7a3c', say: 'It jumped. Everybody on the bank saw it jump.' },
  catfish: { n: 'Channel catfish', w: 22, r: 'sd', lb: [1.5, 14], f: .4, pay: 9, per: 2, c: '#6a7480', say: 'Whiskers and opinions.' },
  shad: { n: 'American shad', w: 11, r: 'sd', lb: [2, 7], f: .55, pay: 18, per: 5, c: '#c3d0d6', say: 'They came all the way up from the ocean for this.' },
  carp: { n: 'Common carp', w: 12, r: 'sd', lb: [5, 28], f: .6, pay: 12, per: 1.5, c: '#b08a3c', say: 'Like reeling in a couch.' },
  snake: { n: 'Northern snakehead', w: 7, r: 'sd', lb: [3, 13], f: .7, pay: 30, per: 4, c: '#5a4a34', say: 'Invasive. The state would like a word with it.' },
  flat: { n: 'Flathead catfish', w: 5, r: 's', lb: [10, 48], f: .82, pay: 35, per: 2, c: '#8a7444', say: 'It lives under the dam and it is not happy to see you.' },
  striper: { n: 'Striped bass', w: 7, r: 'd', lb: [6, 42], f: .85, pay: 40, per: 2.5, c: '#a9b8be', say: 'Stripes down the side and a tail like a door.' },
  sturgeon: { n: 'Atlantic sturgeon', w: 1.2, r: 'd', lb: [60, 190], f: .97, pay: 220, per: .5, c: '#77705f', say: 'Endangered, older than the bridge, and back in the water in ten seconds flat.' }
};
const JUNK = [['a tire', 'Somebody dumped this. You could find out who.', 3], ['a SEPTA token', 'Worth more as a story.', 12], ['a boot', 'Left. It’s always a left.', 1], ['a scooter', 'Still beeping.', 8], ['half a hoagie', 'Sealed. You’re not going to. Are you?', 2], ['a parking boot', 'Somebody won that argument.', 15]];
/* id, name, where the sign stands and which way it faces (away from the water) */
const FISHSPOTS=[
 ['bartram','Bartram’s bend','Bartram’s Garden',-3952.3,2288.3,3.93],
 ['crescent','Grays Ferry Crescent','Grays Ferry',-3483,1249.3,1.57],
 ['banks','Schuylkill Banks','Center City West',-1586,280,1.18],
 ['works','Below the Water Works','Under the Fairmount dam',-1694.4,-1421,1.57],
 ['boathouse','Boathouse Row','Kelly Drive',-2022.3,-1871.8,3.14],
 ['strawberry','Strawberry Mansion','Kelly Drive, by the bridge',-2442.3,-4752.5,.4],
 ['falls','East Falls','Kelly Drive, by Falls Bridge',-2703.1,-6215.5,3.14],
 ['manayunk','Manayunk','Below Cotton Street',-5104.2,-7962,3.14],
 ['consho','Conshohocken','The riverfront',-12349.7,-13112.1,1.18],
 ['norris','Norristown','Riverfront Park',-15487.6,-17649.7,3.14],
 ['navy','Navy Yard','South Philadelphia',-634.6,7251.5,3.14],
 ['pier68','Pier 68','South Philadelphia',2131.7,3563.5,3.93],
 ['treaty','Penn Treaty','Penn Treaty Park',2991.6,-1444.4,2.36],
 ['camden','Camden Waterfront','New Jersey',2716,760,1.18]
].map(([id,n,area,x,z,a])=>({id,n,area,x,z,a}));

const Fishing=(()=>{
 const P=Game.P,K=FriendKit,COLOR='#5ab4ff',NEW=25,ALL=250; // XP for a new kind, and for all ten
 const kinds=Object.keys(FISH),S=()=>Game.save.fish,key=s=>'fish-'+s.id;
 let F=null,show=null,can=null,wait=0,box=null,button,hold=false,tap=false;const keys=new Set();
 const count=(ids,v,max,whole)=>{const o={};for(const k of ids)if(Number.isFinite(v?.[k])&&v[k]>0)o[k]=whole?Math.min(max,Math.max(1,Math.round(v[k]))):Math.min(max,v[k]);return o};
 Ride.FIELDS.fish=v=>({n:count(kinds,v?.n,1e6,true),best:count(kinds,v?.best,500),at:count(FISHSPOTS.map(s=>s.id),v?.at,1e6,true),total:Number.isFinite(v?.total)?clamp(Math.round(v.total),0,1e9):0,all:v?.all?1:0});

 /* ---- the water ---- */
 const wet=(x,z)=>GroundCover.at(x,z)==='water';
 /* The tide where the map has a surveyed shore, and the river's own height everywhere else. */
 const level=(x,z)=>Survey.at(x,z)?.banks&&!Rebuild.ground(x,z,.5,0)?.15:Math.max(.15,Rebuild.surface(x,z));
 /* which river a spot is on, or null for creeks and ponds */
 function river(x,z){
  let b=null,bd=1;
  for(const k in RIVERS){const R=RIVERS[k];for(let i=1;i<R.q.length;i++){const [ax,az]=R.q[i-1],[bx,bz]=R.q[i],ex=bx-ax,ez=bz-az,t=clamp(((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez)),d=Math.hypot(x-ax-ex*t,z-az-ez*t)/R.r;if(d<bd){bd=d;b=k}}}
  return b
 }
 const spot=()=>FISHSPOTS.find(s=>Math.hypot(s.x-P.x,s.z-P.z)<45)||null;
 /* Where a cast would land: straight ahead if that is water, otherwise whichever water needs the least turning. */
 function aim(yaw=P.yaw){
  if(wet(P.x,P.z))return null;
  for(const o of[0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.1,-2.1,2.6,-2.6,3.14]){
   const a=yaw+o,s=-Math.sin(a),c=-Math.cos(a);
   for(const d of P.y>level(P.x+s*16,P.z+c*16)+2?[22,26,18,14,10,7]:[13,16,10,20,7,24]){
    const x=P.x+s*d,z=P.z+c*d;if(!wet(x,z)||!wet(x+s*2,z+c*2)||!wet(x-s*1.5,z-c*1.5))continue;
    const y=level(x,z);if(!Number.isFinite(y)||P.y-y>8||P.y<y-1)continue;
    if(Guns.wall(V3(P.x,P.y+1.6,P.z),V3(s,0,c),d)<d-.3)continue;
    return{x,z,y,a}
   }
  }
  return null
 }
 const free=()=>K.onStreet()&&!K.open()&&!Miss.busy()&&!K.fight&&!Combat.on&&!Police.n;

 /* ---- a cast ---- */
 function start(yaw){
  if(F||!K.onStreet()||K.open())return;
  if(Police.n){UI.toast('Not with company','Lose the police first.',2.4);return}
  if(!free()){UI.toast('Not right now','Finish what you’re doing first.',2.4);return}
  const q=aim(yaw),R=river(P.x,P.z);if(!q||!R){UI.toast('No room to cast','Get closer to the water.',2);return}
  // A little to the side, or the rod hides the bobber.
  const u=q.x+Math.cos(q.a)*2.4,v=q.z-Math.sin(q.a)*2.4;if(wet(u,v)){q.x=u;q.z=v}
  const gun=Guns.gun;if(gun)Guns.equip('hands');
  P.yaw=q.a;P.pitch=Math.max(P.pitch,-.2);
  const G=new T3.Group(),g=new GB();g.rod(V3(0,0,.25),V3(0,.3,-.6),.02,'#2b2622');g.rod(V3(0,.3,-.6),V3(0,.95,-2.1),.011,'#3f6fae');g.add('cyl',.05,.02,0,.07,.06,.07,'#c9ced4',{rz:Math.PI/2});G.add(g.mesh(MAT.vc));G.name='Fishing rod';
  const b=new GB();b.sph(0,0,0,.11,'#e8303a');b.cyl(0,.05,0,.02,.2,'#fff');const bob=b.mesh(MAT.vc);bob.scale.setScalar(1.7);bob.name='Bobber';
  const lg=new T3.BufferGeometry();lg.setAttribute('position',new T3.Float32BufferAttribute(new Float32Array(9),3));const mt=new T3.LineBasicMaterial({color:'#e8eef0'});mt.userData.own=true;const line=new T3.Line(lg,mt);line.frustumCulled=false;line.name='Fishing line';
  W.scene.add(G,bob,line);const s=spot(),dusk=W.day<.32||W.day>.72;
  F={st:'cast',t:0,R,G,bob,line,gun,a:q.a,x0:P.x,z0:P.z,tx:q.x,tz:q.z,ty:q.y,x:P.x,z:P.z,y:P.y+1.6,s,move:0,wait:rnd(3.5,9)*(s?.65:1)*(dusk?.75:1)};
  pace=Hero.boost.walk;Hero.boost.walk=1e-6;hold=tap=false;keys.clear();Snd.play('swish');tell()
 }
 let pace;
 function stop(){
  const f=F;if(!f)return;F=null;for(const m of[f.G,f.bob,f.line])disposeTree(m);
  if(pace===undefined)delete Hero.boost.walk;else Hero.boost.walk=pace;
  if(f.gun&&!Guns.gun)Guns.equip(f.gun);if(box)box.hidden=true;can=null;wait=.5
 }
 function pick_(){
  const h=F.R==='schuylkill'?'s':'d',L=kinds.filter(k=>FISH[k].r.includes(h)),big=F.s?1.5:1,w=L.map(k=>FISH[k].w*(FISH[k].f>.5?big:1));
  let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<L.length;i++)if((r-=w[i])<=0)return L[i];return L[0]
 }
 const here=()=>{if(F.s)S().at[F.s.id]=(S().at[F.s.id]||0)+1};
 /* E or a click while the line is out. */
 function hook(){
  if(F.st==='wait'||F.st==='cast'){stop();UI.toast('Reeled in','Nothing yet. That’s fishing.',1.6);return}
  if(F.st!=='bite')return;Snd.play('splash');F.t=0;
  if(Math.random()<.13){const j=pick(JUNK);S().total++;stop();Ride.earn(j[2],'River cleanup',true);UI.toast('You caught '+j[0],`${j[1]} +$${j[2]}`,4);Ride.store();return}
  fight(pick_())
 }
 function fight(k){
  const D=FISH[k],u=Math.pow(Math.random(),F.s?1.5:2.1);
  Object.assign(F,{k,lb:Math.round(lerp(D.lb[0],D.lb[1],u)*10)/10,f:clamp(D.f*(.75+u*.45)),st:'fight',t:0,ten:45,run:0,rt:rnd(.8,1.6),slack:0});F.dist=F.D0=34+F.f*30;tell()
 }
 function land(){
  const k=F.k,lb=F.lb,D=FISH[k],s=S(),first=!s.n[k],best=!first&&lb>(s.best[k]||0),pay=Math.round((D.pay+D.per*lb)*(first?1.5:1)),a=F.a;
  s.n[k]=(s.n[k]||0)+1;s.total++;here();if(lb>(s.best[k]||0))s.best[k]=lb;stop();
  const m=fishMesh(k,lb);W.scene.add(m);show={m,t:2.6,x:P.x-Math.sin(a)*1.9,z:P.z-Math.cos(a)*1.9,y:P.y+1.35,a};
  Snd.play('win');Ride.earn(pay,'Tagged and released',true);if(first)Skills.award(NEW);label();
  UI.toast(`${D.n}, ${lb} lb${first?' · new species!':best?' · personal best!':''}`,`${D.say} +$${pay}${first?`, +${NEW} XP`:''}`,5);
  if(!s.all&&kinds.every(k=>s.n[k])){s.all=1;Skills.award(ALL);Ride.earn(1000,'Every fish in both rivers',true);K.card('<h2>River regular</h2><p>All ten species, tagged. The herons know you now.</p><p class="perk">+$1,000, +'+ALL+' XP</p>',[['Nice']])}
  Ride.store()
 }
 function fishMesh(k,lb){
  const D=FISH[k],g=new GB(),s=clamp(.3+Math.cbrt(lb)*.13,.3,1.1);
  g.add('sph',0,0,0,s,s*.32,s*.16,D.c);g.add('sph',s*.1,-s*.1,0,s*.75,s*.22,s*.13,'#e4e6dc');g.add('cone4',-s*1.1,0,0,s*.32,s*.4,s*.04,D.c,{rz:-Math.PI/2});g.box(0,s*.33,0,s*.6,s*.2,.02,D.c);for(const e of[-1,1])g.sph(s*.72,s*.07,e*s*.11,s*.05,'#14161a');
  const m=g.mesh(MAT.vc);m.name='Catch';return m
 }
 const lose=(t,d)=>{stop();Snd.play('lose');UI.toast(t,d,2.8)};

 /* ---- what it says while the line is out ---- */
 function tell(){
  if(!box){box=document.createElement('div');box.id='fish';box.className='ask';box.innerHTML='<b></b><span></span><div><label>Line</label><i><u></u></i><label>Fish</label><i><u></u></i></div>';document.body.append(box)}
  box.hidden=false;const [b,t,d]=box.children,w=F.st==='fight';d.hidden=!w;
  const say=(e,v)=>{if(e.textContent!==v)e.textContent=v};
  if(!w){say(b,F.st==='bite'?'Bite! Press E':RIVERS[F.R].n+' River'+(F.s?' · '+F.s.n:''));say(t,F.st==='bite'?'':'Wait for the bobber to go under, then press E.');return}
  say(b,F.run?'It’s running! Let go!':hold?'Reeling':'Hold E to reel');say(t,'Hold E or the mouse button. Let go when it runs, before the line turns red.');
  const [l,f]=d.querySelectorAll('u');l.style.width=F.ten+'%';l.style.background=F.ten>80?'#ff5a44':F.ten<12?'#5cb8ff':'#49d68a';f.style.width=clamp(1-F.dist/F.D0)*100+'%'
 }

 /* ---- every frame ---- */
 function step(dt){
  if(!K.onStreet()||K.open()||K.fight||Combat.on||Guns.gun||Math.hypot(P.x-F.x0,P.z-F.z0)>3){stop();return}
  const hit=tap;tap=false;F.t+=dt;const T=U.time.value;
  F.move=F.st!=='fight'&&['KeyW','KeyA','KeyS','KeyD'].some(k=>keys.has(k))?F.move+dt:0;if(F.move>.45){stop();return}
  let bend=0;
  if(F.st==='cast'){const u=Math.min(1,F.t/.8);F.x=lerp(F.x0,F.tx,u);F.z=lerp(F.z0,F.tz,u);F.y=lerp(P.y+1.6,F.ty,u)+Math.sin(u*Math.PI)*2.4;if(u>=1){F.st='wait';F.t=0;Snd.play('splash')}}
  else if(F.st==='wait'){
   F.y=F.ty+.04+Math.sin(T*2.2)*.03;
   if(F.t>F.wait){F.st='bite';F.t=0;Snd.play('splash');Snd.tone(900,.12,{v:.14})}else if(F.wait-F.t<1.1&&Math.sin(T*14)>.8)F.y-=.06;
   if(hit&&F.st==='wait'){hook();return}
  }else if(F.st==='bite'){
   F.y=F.ty-.16+Math.sin(T*26)*.06;bend=.15;
   if(hit){hook();if(!F)return}else if(F.t>1.15){F.st='wait';F.t=0;F.wait=rnd(3,8);UI.toast('It got the bait','Faster next time.',1.4)}
  }else{
   // Kinder than the first game, where anything over a few pounds could not be landed at all.
   if((F.rt-=dt)<0){F.run=F.run?0:1;F.rt=F.run?rnd(.7,1.3)+F.f*.3:rnd(1.1,2.3)-F.f*.2;if(F.run){Snd.play('splash');FX8.emit(8,V3(F.x,F.ty+.1,F.z),{c:'#dff2f6',sp:3,life:.6,s:.08,g:9})}}
   F.ten+=(hold?24+F.f*16+(F.run?34+F.f*40:0):F.run?6:-55)*dt;F.dist+=(hold?F.run?-2:-(14-F.f*3):F.run?1.5+F.f*1.5:1.2)*dt;F.ten=clamp(F.ten,0,100);F.slack=F.ten<=2?F.slack+dt:0;
   if(hold&&(F.ck=(F.ck||0)-dt)<0){F.ck=.09;Snd.tone(1500+F.ten*5,.015,{v:.035,type:'square'})}
   const u=clamp(F.dist/F.D0,0,1.2),sway=Math.sin(T*1.3)*2.2*u,c=Math.cos(F.a),s=Math.sin(F.a),q=Math.min(1,.45+u*.55);
   // It never comes up the bank: at the end it is lifted out.
   F.x=lerp(F.x0,F.tx,q)+c*sway;F.z=lerp(F.z0,F.tz,q)-s*sway;if(!wet(F.x,F.z)){F.x=F.wx??F.tx;F.z=F.wz??F.tz}else{F.wx=F.x;F.wz=F.z}
   F.y=F.ty-.05+Math.sin(T*17)*.05;bend=F.ten/100;
   if(F.ten>=100){lose('The line snapped','Let go when it runs.');return}
   if(F.slack>1.4||F.dist>F.D0*1.35){lose('It threw the hook','Keep a little tension on it.');return}
   if(F.dist<=0){land();return}
  }
  tell();
  const a=F.a,c=Math.cos(a),s=Math.sin(a);F.G.position.set(P.x+c*.34-s*.42,P.y+1.12,P.z-s*.34-c*.42);F.G.rotation.set((F.st==='cast'?Math.sin(Math.min(1,F.t/.5)*Math.PI)*.9:0)-bend*.28,a,0,'YXZ');F.G.updateMatrixWorld(true);F.bob.position.set(F.x,F.y,F.z);
  const tip=V3(0,.95,-2.1).applyMatrix4(F.G.matrixWorld),q=F.line.geometry.attributes.position;q.setXYZ(0,tip.x,tip.y,tip.z);q.setXYZ(1,(tip.x+F.x)/2,(tip.y+F.y)/2-(1-bend)*.5,(tip.z+F.z)/2);q.setXYZ(2,F.x,F.y+.1,F.z);q.needsUpdate=true
 }
 function update(dt){
  if(show){const s=show;s.t-=dt;s.m.position.set(s.x,s.y+Math.sin(s.t*9)*.03,s.z);s.m.rotation.set(Math.sin(s.t*14)*.16,s.a,Math.sin(s.t*11)*.1);if(s.t<0){disposeTree(s.m);show=null}}
  if(F)step(dt)
 }
 /* E at the water, away from the signs. Looked up twice a second at most. */
 K.uses.push(add=>{
  if(F)return;if(U.time.value>=wait){wait=U.time.value+.5;can=free()&&river(P.x,P.z)?aim():null;if(can)can.R=river(P.x,P.z)}
  if(can)add(P.x,Hero.floor,P.z,.9,'Fish the '+RIVERS[can.R].n,()=>start())
 });
 /* While the line is out, E and the mouse button belong to the rod. */
 const typing=e=>/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'');
 addEventListener('keydown',e=>{keys.add(e.code);if(!F||e.code!=='KeyE'||typing(e)||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return;e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)tap=hold=true},true);
 addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyE')hold=false},true);
 addEventListener('mousedown',e=>{if(F&&e.button===0&&!e.target.closest?.('button,dialog,#devp'))tap=hold=true},true);
 addEventListener('mouseup',e=>{if(e.button===0)hold=false},true);
 addEventListener('blur',()=>{keys.clear();hold=tap=false});

 /* ---- the fourteen signs ---- */
 const fished=s=>S().at[s.id]||0;
 const sign=s=>q=>{
  // Each thing on the ground under it: a bank slopes.
  const c=Math.cos(q.spot.a),z=Math.sin(q.spot.a),y=(u,v)=>{const h=Rebuild.surface(q.spot.x+u*c+v*z,q.spot.z-u*z+v*c);return Number.isFinite(h)?clamp(h-q.spot.y,-1.2,1.2):0};
  const g=new GB(),b=panel(CityJobs.sign({n:s.n,c:'#1f5f8f'}),1.5,.56,.5,{double:true}),R=Math.PI/2;const top=Math.max(y(-2.1,0),y(-.9,0));b.position.set(-1.5,top+1.62,0);
  for(const x of[-2.1,-.9])g.cyl(x,y(x,0)-.3,-.04,.04,top-y(x,0)+2.2,'#6b5136');
  // a cooler, a bucket, and a rod in a holder
  const k=y(1.25,.2),l=y(1.95,.2);g.bx(1.25,k-.1,.2,.62,.44,.38,'#2f6fd0');g.bx(1.25,k+.34,.2,.66,.07,.42,'#eef2f4');g.cyl(1.95,l-.1,.2,.15,.4,'#d9dde0');
  g.cyl(.6,y(.6,-.35)-.1,-.35,.03,.8-y(.6,-.35),'#5a636c');g.rod(V3(.6,.55,-.3),V3(.6,2.3,-1.5),.014,'#3f6fae');g.add('cyl',.64,.75,-.42,.06,.05,.06,'#c9ced4',{rz:R});
  return{m:[b,g.mesh(MAT.vc)]}
 };
 /* ---- the record book ---- */
 function log(){
  const s=S(),rows=kinds.map(k=>{const D=FISH[k],n=s.n[k];return`<tr><td>${n?'<b>'+esc(D.n)+'</b>':'???'}<br><small>${D.r==='sd'?'Both rivers':D.r==='s'?'Schuylkill':'Delaware'}</small></td><td>${n?'×'+n:''}</td><td>${n?s.best[k]+' lb':''}</td></tr>`}).join('');
  K.card(`<h2>Fishing log</h2><p>${Object.keys(s.n).length} of ${kinds.length} species · ${Object.keys(s.at).length} of ${FISHSPOTS.length} signed places · ${s.total} pulled out of the water</p><table class="medals">${rows}</table>`,[['Close']],true)
 }
 const label=()=>{if(!button)return;if(S().total){button.textContent=`Fishing log · ${Object.keys(S().n).length} of ${kinds.length}`;if(!button.isConnected)document.querySelector('#navigator section')?.append(button)}else button.remove()};
 function init(){
  Game.save.fish=Ride.FIELDS.fish(Game.save.fish);
  // Both hands on the rod.
  const carry=Guns.carry;Guns.carry=q=>{if(!F)return carry(q);q.sh[1]=-.75;q.el[1]=-.75;q.sh[0]=-.7;q.el[0]=-1;q.cross=.3;return true};
  for(const k in RIVERS)RIVERS[k].q=RIVERS[k].p.map(l=>CityScale.project(...l));
  Quests.KIND.fish=['Fishing',COLOR,'F'];
  for(const s of FISHSPOTS)Object.defineProperty(Quests.add({id:key(s),kind:'fish',n:s.n,area:s.area,say:'Fishing',x:s.x,z:s.z,wild:s.a||TAU,exact:1,plain:1,over:()=>!!fished(s),hint:()=>fished(s)?fished(s)+' caught here':'Nothing caught here yet',build:sign(s),run:()=>start(s.a)}),'act',{get:()=>!F?'Fish here':F.st==='fight'?'Hold to reel':F.st==='bite'?'Hook it':'Reel in'});
  button=document.createElement('button');button.onclick=log;label();
  DevUI.add('you',function(){return this.h('Fishing',`${Object.keys(S().n).length} of ${kinds.length} species`)
   +this.seg(FISHSPOTS.map(s=>this.b(esc(s.n),()=>{this.close();Quests.go(key(s))})))
   +this.seg([this.b('A bite now',()=>{if(F?.st==='wait')F.wait=0}),...kinds.map(k=>this.b(esc(FISH[k].n),()=>{this.close();if(F)fight(k);else UI.toast('Cast first','Then pick what bites.',2)})),this.b('The log',()=>{this.close();log()}),this.b('Forget the fish',()=>{Game.save.fish=Ride.FIELDS.fish();label()})])})
 }
 return{init,update,start,stop,fight,log,aim,river,wet,level,fishMesh,key,get on(){return F},get can(){return can}}
})();
SideStories.parts.push(Fishing);
