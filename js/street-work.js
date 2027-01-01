/* street-work.js: the Tow Crew's lots and the traffic jams on the 1:1 map. The crews, Rita,
   prizes, pay and words are the first game's (arms.js, play.js). New here:

   TOW   where each lot stands: a real piece of parking lot or yard near its address
   JAM   the real crossings that are stuck. Some have moved to the next crossing that has
         room and no trolley tracks, and carry its name
   Both were found by raw/rig/street-lots.cjs. Walk up to one, or drive up slowly, and the
   fight is on. A lot is back after 15 minutes of play, a jam after 10. Rita is beaten once.

   Saved in Game.save: stash and jams {number: when}, items.busted and items.buster (the
   damage they bring is in gun-perks.js and friend-kit.js). See docs/heists.md. */
'use strict';
const StreetWork=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,SEE=260,GONE=300,XP={lot:60,rita:300,jam:40};
 /* x, z of the middle of the front edge, and the way it faces. In the order of LOTS in arms.js. */
 const TOW=[[-8141.3,-522.8,1.845],[4331,-4908,-2.537],[1711.2,-6704,1.403],[-2590.2,1595,-.161],[4610,-2996.3,-2.561],[-5555.6,2569.2,-2.404],[-1427.5,-3868.3,-1.726],[1.9,1683,2.979],[6716.7,-7134,-2.185],[-5134.3,-498.6,-.16],[4226,1927.2,.08],[-14913.2,-17567.5,-.457],[5330,-8585.8,-.552]];
 /* name, x, z, the way its wider street runs, and how much room there is */
 const JAM=[['Broad & Hunting Park',1195.7,-7163.5,0,12],['Belmont & Ford',-4829.4,-5532.5,0,10],['Washington & Columbus',1606.8,2093.5,1.047,12],['Front & Wildey',2293.5,-1653.4,1.309,7.2],['62nd & Market',-6921.8,-1116.6,1.41,10],['22nd & the Parkway',-986,-947.5,0,7.2],['Broad & Oregon',-654.9,3952.6,1.41,10],['Ridge & Osborn, Manayunk',-4075.7,-7260.5,0,6.2],['Castor & Erie',5508.3,-5923.6,0,10],['40th & Walnut',-3327.4,-191.1,1.41,10]];
 const jams=JAM.map(([n,x,z,a,R],i)=>({id:i,n,x,z,a,R,armed:true})),lots=LOTS;
 const dist=o=>Math.hypot(o.x-P.x,o.z-P.z),time=()=>S().stats.time;
 const jammed=j=>!(S().jams[j.id]>time()-600),busy=()=>Miss.on||K.fight||Combat.on||Bosses.on||Events.fight||Depths.on||K.open()||Story.frozen();
 /* On foot, or in a car that has stopped for it. Driving past is nobody's business. */
 const here=(d,r)=>K.onStreet()&&d<r&&(!Driver.on||Math.abs(Driver.on.v)<2.5);
 Object.assign(Ride.FIELDS,Object.fromEntries([['stash',LOTS.length],['jams',JAM.length]].map(([k,n])=>[k,v=>Object.fromEntries(Object.entries(v&&typeof v==='object'?v:{}).filter(([i,t])=>+i>=0&&+i<n&&Number.isInteger(+i)&&Number.isFinite(t)).map(([i,t])=>[+i,Math.round(t)]))])));
 /* ---- Tow Crew lots ---- */
 const inLot=(l,x,z)=>L2W(l,x,z);
 function raise(l){
  let y=-1e9;for(let u=-1;u<2;u++)for(let v=0;v<3;v++){const p=inLot(l,u*6.5,-v*5),h=Rebuild.surface(p.x,p.z);if(Number.isFinite(h))y=Math.max(y,h)}if(y<-1e8)return;
  l.y=y;const G=l.G=Arms.yard(l);G.name='Tow lot';G.position.set(l.x,y,l.z);G.rotation.y=l.ry;
  // Rita has what she took standing around.
  if(l.boss)[['sedan',-5.2,-1.9,.1,'#8a2f2a'],['coupe',5.3,-3.2,-.15,'#d8dadd']].forEach(([k,x,z,a,c])=>{const m=car(k,c);m.position.set(x,.05,z);m.rotation.y=a;G.add(m)});
  Gfx.adopt(G);W.scene.add(G);
  const A=(x,z,w,d,h)=>{const p=inLot(l,x,z),o=addCol(p.x,p.z,w,d,l.ry,'prop');o.y0=y-1;o.y1=y+h;return o};
  l.o=[A(-3.9,-6.6,1.5,2.7,2.3),A(4.1,-7.5,1.1,.6,2.6),A(1.2,-7.4,.36,.36,.95),A(2.6,-5,.65,.36,.6),A(0,-9.75,6.3,.1,2.4)];if(l.boss)l.o.push(A(-5.2,-1.9,.95,2.3,1.5),A(5.3,-3.2,.95,2.3,1.4))
 }
 function clear(o){if(o.G){for(const m of o.cars||[])m.dispose();disposeTree(o.G)}for(const c of o.o||[])rmCol(c);o.G=o.cars=null;o.o=[];const i=Traffic.shut.indexOf(o.shut);if(i>=0)Traffic.shut.splice(i,1);o.shut=null}
 function raid(l){
  const first=S().stash[l.id]===undefined,n=Skills.me(),list=l.crew.filter(k=>k!=='rita');if(!first||n>7)list.push(pick(['crewp','crews','crewb']));if(n>15)list.push('crewr');
  const at=()=>{for(let k=0;k<24;k++){const p=inLot(l,rnd(-5.5,5.5),rnd(-8.6,1)),y=K.ground(p.x,p.z,l.y)??l.y;if(!collide({x:p.x,y:y+.6,z:p.z},.5)&&Math.hypot(p.x-P.x,p.z-P.z)>4)return V3(p.x,y,p.z)}const p=inLot(l,5,-1);return V3(p.x,l.y,p.z)},c=inLot(l,0,-4);
  l.armed=false;Game.streetFight(list,{max:3,x:c.x,z:c.z,R:21,at,boss:l.boss?'rita':undefined,onWin(){
   S().stash[l.id]=Math.round(time());const p=inLot(l,2.6,-3.9);K.world(()=>Arms.drop(p.x,p.z,first?l.prize:'ammo'));Ride.earn(l.boss?80:14,l.n+' lot shut down',true);if(first)Skills.award(l.boss?XP.rita:XP.lot);
   const c=lots.filter(q=>S().stash[q.id]!==undefined).length;Snd.play('crowd');
   if(l.boss&&!S().items.busted){S().items.busted=1;UI.toast('THE TOW CREW IS DONE','Rita’s retiring to Wildwood. All your guns hit 25% harder. Her Buzzer’s by the crate.',6)}
   else UI.toast('Lot shut down',`${c} of ${lots.length} Tow Crew lots. ${first&&l.prize!=='ammo'?'Grab what’s in the crate!':'There’s ammo in the crate.'}`,4.5);Ride.store()
  }});
  UI.toast(l.boss?'IMPOUND RITA':'TOW CREW LOT: '+l.n.toUpperCase(),Arms.mine().length?'Red line means they’re aiming. Get behind a car or a wall.':'They’re armed. Dodge, use cars for cover, and swing when they reload.',4.6);Snd.play('alarm')
 }
 /* ---- traffic jams ---- */
 function car(k,col,night){const m=new T3.InstancedMesh(CarModels.geo(k,0,night),MAT.car,1);m.setMatrixAt(0,new T3.Matrix4());m.setColorAt(0,C(col));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;return m}
 const KINDS=['sedan','suv','hatch','wagon','minivan','pickup','coupe'];
 function block(j){
  const y=Rebuild.surface(j.x,j.z);if(!Number.isFinite(y))return;j.y=y;const G=j.G=new T3.Group(),R=new RNG(j.id+3),g=new GB(),dark=W.day<.24||W.day>.78;G.name='Traffic jam';j.cars=[];j.o=[];
  // Three abreast, four deep, nobody straight. Only where there is road under it.
  const got=[];for(let i=0;i<60&&got.length<12;i++){
   const u=((i%3)-1)*3+R.r(-.35,.35),v=((i/3|0)%4-1.5)*5.3+R.r(-.5,.5)+(i>11?R.r(-3,3):0),p=L2W({x:j.x,z:j.z,ry:j.a},u,v),a=j.a+R.r(-.42,.42)+(R.f()<.4?Math.PI:0);
   if(Math.hypot(u,v)>j.R+3||!Walkways.road(p.x,p.z)||got.some(q=>{const dx=q.x-p.x,dz=q.z-p.z,s=Math.sin(j.a),c=Math.cos(j.a);return Math.abs(dx*c-dz*s)<2.45&&Math.abs(dx*s+dz*c)<5})||Math.hypot(p.x-P.x,p.z-P.z)<2.5)continue;
   const h=K.ground(p.x,p.z,y);if(h===null||Math.abs(h-y)>1.2||collide({x:p.x,y:h+.6,z:p.z},.9))continue;
   const k=R.pick(KINDS),[,L,w,H]=CarModels.STREET[k],m=car(k,R.pick(CARC),dark);m.position.set(p.x,h+.02,p.z);m.rotation.y=a;G.add(m);j.cars.push(m);got.push(p);m.userData.sp=0;
   const o=addCol(p.x,p.z,w,L,a,'prop');o.y0=h-1;o.y1=h+H;j.o.push(o)
  }
  for(let i=0;i<14;i++){const p=L2W({x:j.x,z:j.z,ry:j.a},(R.f()-.5)*11,R.r(-13,13)),h=K.ground(p.x,p.z,y);if(h!==null&&Math.abs(h-y)<1.5)g.cone(p.x-j.x,h-y,p.z-j.z,.22,.75,'#ff6a14',{glow:.15})}
  const c=g.mesh();c.position.set(j.x,y,j.z);G.add(c);W.scene.add(G);j.shut={x:j.x,y,z:j.z,r:j.R+4};Traffic.shut.push(j.shut)
 }
 function bust(j){
  const n=Skills.me(),list=Array.from({length:Math.min(9,4+(n/4|0))},()=>pick(['cone','boot','honker','ticket',n>3?'fan':'cone',n>10?'ghost':'pigeon']));j.armed=false;
  Game.streetFight(list,{max:4,x:j.x,z:j.z,R:17,onWin(){
   const first=S().jams[j.id]===undefined;S().jams[j.id]=Math.round(time());j.go=9;for(const c of j.o)rmCol(c);j.o=[];Ride.earn(18,`${j.n} is moving again`,true);if(first)Skills.award(XP.jam);
   const c=jams.filter(q=>S().jams[q.id]!==undefined).length;UI.toast('Traffic cleared!',`${j.n}. ${c} of ${jams.length} jams busted. Drivers are honking, but nicely.`,4);Snd.play('crowd');
   if(c===jams.length&&!S().items.buster){S().items.buster=1;UI.toast('TRAFFIC BUSTER','Every jam in the city, cleared. All damage up 15%.',6)}Ride.store()
  }});
  UI.toast('GRIDLOCK AT '+j.n.toUpperCase(),'Clear his goons to free the intersection.',3.4);Snd.play('alarm')
 }
 /* It's over: everybody finds first gear, one after another, and is gone down the street. */
 function roll(j,dt){
  j.go-=dt;j.cars.forEach((m,i)=>{
   if(j.go>8.6-i*.3||!m.visible)return;const q=m.userData,ahead=Math.abs(angDiff(m.rotation.y,j.a))<Math.PI/2?j.a:j.a+Math.PI;q.sp=Math.min(11,q.sp+dt*4);
   m.rotation.y+=angDiff(m.rotation.y,ahead)*Math.min(1,dt*1.6);m.position.x-=Math.sin(m.rotation.y)*q.sp*dt;m.position.z-=Math.cos(m.rotation.y)*q.sp*dt;
   const h=K.ground(m.position.x,m.position.z,m.position.y);if(h===null||Math.abs(h-m.position.y)>.8||Math.hypot(m.position.x-j.x,m.position.z-j.z)>48){m.visible=false;return}m.position.y=h+.02;if(Math.random()<dt*.25)Snd.play('honk')
  });
  if(j.go<=0||j.cars.every(m=>!m.visible)){j.go=0;clear(j)}
 }
 /* ---- every frame ---- */
 let wait=0;
 function update(dt){
  if(!(dt>0))return;for(const j of jams)if(j.go>0&&j.G)roll(j,dt);
  if((wait-=dt)>0)return;wait=.2;if(Depths.on||!CarModels.ready)return;
  const riding=!!(Trains.ride||Metro.ride||Buses.ride); // nobody waits in a jam they can't get out to clear
  for(const l of lots){
   const d=dist(l);if(l.G&&d>GONE)clear(l);else if(!l.G&&d<SEE&&K.loaded(l.x,l.z))raise(l);if(!l.G)continue;
   const live=Arms.live(l);l.lid.rotation.x=live?0:-1.9;if(d>32&&!K.fight)l.armed=true;
   if(live&&l.armed&&Math.abs(P.y-l.y)<4&&here(d,15)&&!busy()&&!Police.n&&!Mates.has('lyle'))raid(l)
  }
  for(const j of jams){
   const d=dist(j),on=jammed(j)&&!riding&&!Story.frozen();if(j.go>0){if(d>GONE){j.go=0;clear(j)}continue}
   if(j.G&&(!on||d>GONE))clear(j);else if(!j.G&&on&&d<SEE&&K.loaded(j.x,j.z))block(j);if(!j.G)continue;
   if(d>34&&!K.fight)j.armed=true;if(d<70&&Math.random()<.12)Snd.play('honk');
   if(j.armed&&Math.abs(P.y-j.y)<4&&here(d,17)&&!busy()&&!Police.n)bust(j)
  }
  // What was dropped and left behind.
  for(const q of[...Arms.items])if(Math.hypot(q.x-P.x,q.z-P.z)>160){Arms.gone(q);Arms.items.splice(Arms.items.indexOf(q),1)}
 }
 function init(){
  Object.assign(Quests.KIND,{tow:['Tow Crew','#d8a01e'],jam:['Traffic jam','#ff6a14']});
  lots.forEach((l,i)=>{const [x,z,ry]=TOW[i];Object.assign(l,{x,z,ry,dead:0,armed:true,o:[]});
   Quests.add({id:'tow-'+i,kind:l.boss?'boss':'tow',n:l.boss?l.n:'Tow Crew: '+l.n,area:hoodAt(x,z)?.n||'',x,z,say:'',away:()=>true,over:()=>S().stash[l.id]!==undefined,
    hint:()=>S().stash[l.id]===undefined?l.boss?'The Tow Crew’s boss. Bring ammo':l.prize==='ammo'?'Armed crew, a crate of ammo':'Armed crew, and something good in the crate':Arms.live(l)?'They’re back, with more people':'Shut down'})});
  for(const j of jams)Quests.add({id:'jam-'+j.id,kind:'jam',n:'Jam: '+j.n,area:hoodAt(j.x,j.z)?.n||'',x:j.x,z:j.z,say:'',away:()=>true,over:()=>S().jams[j.id]!==undefined,hint:()=>jammed(j)?'Nobody is moving. Clear his goons':'Moving again, for now'});
  DevUI.add('you',function(){
   const go=q=>()=>{this.close();Quests.go(q)};
   return this.h('Tow lots and jams',`${Object.keys(S().stash).length} of ${lots.length} lots, ${Object.keys(S().jams).length} of ${jams.length} jams`)+this.seg(lots.map((l,i)=>this.b(esc(l.n),()=>{delete S().stash[l.id];go('tow-'+i)()})))+this.seg(jams.map(j=>this.b(esc(j.n),()=>{delete S().jams[j.id];go('jam-'+j.id)()})))
    +this.seg([this.b('All of them are back',()=>{S().stash={};S().jams={};delete S().items.busted;delete S().items.buster})])
  })
 }
 return{init,update,lots,jams,jammed,raid,bust}
})();
