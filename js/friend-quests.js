/* friend-quests.js: the twelve friends' stories on the 1:1 map, and what they
   give you. The words, fights and steps are the first game's (friends.js,
   friend-journeys.js, crew.js, arms.js). A quest is written out here only where
   the first game leaned on something this map does another way: deliveries,
   Lyle's trip, Gabe's sealed room and Charlie's three acts.
   How far somebody is lives in Game.save.q[id]: 0 not asked, 99 done. */
'use strict';
const FriendQuests=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,dist=(x,z)=>Math.hypot(x-P.x,z-P.z),at=(la,lo)=>CityScale.project(la,lo),stage=id=>Pals.stage(id);
 const mark=tag=>{let b=null,l=1e12;for(const m of Marks.a)if(m.tag===tag){const d=dist(m.x,m.z);if(d<l){l=d;b=m}}return b};
 const goalOf=(m,n)=>m&&{x:m.x,z:m.z,y:m.y??undefined,n};
 const start=id=>{S().track=id;Ride.store()};
 /* The words on the card at the end, where this map does it differently. */
 const TXT={
  theo:'<b>New weapon: Pretzel Cannon</b> Pick it on the wheel (Z). Hold to charge, let go for an exploding pretzel.',
  isaac:'<b>Operator’s Key</b> While you wait at a stop or station, trains, trolleys and buses arrive in half the time.',
  james:'<b>The Havertown Slugger</b> Pick it on the wheel (Z). Every third swing hits hardest, and a well-timed one sends goons’ shots straight back.',
  dox:'<b>Your own bike</b> Press C for a car, and C again right away to get the bike instead. And <b>Valerie</b>: pickpockets leave you alone now.',
  jameo:'<b>Hype Man</b> The speaker is yours. It fills the crowd meter, which this version of the city doesn’t have yet. Winston does walk with you whenever you ask Jameo.',
  lyle:'<b>Token finder</b> It shows lost tokens on your map. Nobody has lost any in this version of the city yet, so hold on to it.',
  bryce:'<b>Granddad’s carbine</b> Your Main Line Carbine now hits 20% harder.',
  charlie:'<b>Wissahickon ’64</b> Press C for a car, and C again right away until it’s the one you want. <b>The Quiet:</b> the police lose interest twice as fast. His guest wing is yours too: the big stone house past Villanova.'};
 {const f=Pals.finish;Pals.finish=function(id,t,x){for(const m of[id,'miss'])Marks.clear(m);return f.call(this,id,t,TXT[id]||x)}}
 Object.assign(FSAY,{dox:[...FSAY.dox,'How’s the bike? The brakes are more of a suggestion.']});
 const talk=id=>{
  const s=stage(id);
  if(s>=99){
   if(id==='gabe')Game.heal(200);
   const more=id==='luca'?[['Give me a run',()=>Run.start()],['See you',null]]:id==='jameo'?[[Mates.has('winston')?'Bring Winston home':'Can I walk Winston?',()=>Mates.has('winston')?Mates.drop('winston'):Mates.add('winston',dogMesh('#c98a4a'),{pet:1})],['See you',null]]:null;
   Talk.run(id,pick(FSAY[id]),null,more);return
  }
  if(Miss.on&&id==='charlie'){UI.toast('Finish what you’re doing first',Miss.on.n,2.4);return}
  QUEST[id](s);if(stage(id)>0)start(id)
 };

 /* ---- Luca: three deliveries between his food spots ---- */
 /* A house number that fits the grid: hundreds count from Market Street north and south, and by numbered street going west. */
 const number=(n,x,z)=>{const up=/\d(st|nd|rd|th)\b|^[NS] /i.test(n),h=x<-7500||Math.abs(z)>9000?1+Math.floor(Math.random()*9):up?Math.floor(Math.abs(z)/150):clamp(Math.round(14-x/(x>0?145:120)),1,63);return h*100+1+Math.floor(Math.random()*48)};
 const Run={
  start(){
   if(Miss.busy())return;const L=Quests.open().filter(q=>q.kind==='food').sort((a,b)=>dist(a.x,a.z)-dist(b.x,b.z)),q=L[0];if(!q)return;const o=q.spot||q;
   let late=false,t=0,T=0,drop=null;
   const M=Miss.start({n:'Delivery for Luca',luca:1,color:'#ff9a2a',fail:w=>UI.toast('The bag got cold',(w||'')+' Ask Luca for another run.',4),
    upd:dt=>{if(!drop)return;const was=Math.ceil(t);t-=dt;if(t<6&&t>0&&Math.ceil(t)!==was)Snd.play('ui');if(t<0&&!late){late=true;UI.toast('You’re late','They still want it. The tip is gone.',2.6)}M.txt=drop.n+(late?' · late':` · ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`);M.bar=clamp(t/T)}});
   Miss.go({x:o.x,z:o.z,r:3.4,time:0,txt:'Pick up at '+q.n,fn:()=>{
    let s=null;for(let k=0;k<30&&!s;k++){const a=Math.random()*TAU,d=rnd(350,800),n=Rebuild.nearestStreet(o.x+Math.sin(a)*d,o.z+Math.cos(a)*d);if(n&&n[0]!=='Philadelphia'&&dist(n[1],n[2])>250&&dist(n[1],n[2])<1100)s=n}
    if(!s){Miss.fail('Nobody nearby is hungry.');return}
    const far=dist(s[1],s[2]),title=s[0].toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()),n=number(title,s[1],s[2])+' '+title,food=pick(q.food)[0];
    T=t=far*1.35/5+35;drop={n,far};UI.toast('Delivery: '+n,`${food}. ${Math.floor(t/60)} min ${Math.round(t%60)} s. Run, or press C for a car.`,4.5);
    Miss.go({x:s[1],z:s[2],r:3.2,time:0,txt:n,fn:()=>{
     Miss.end();const s=S(),tip=late?0:Math.round(t/T*(6+far/150));s.stats.del=(s.stats.del||0)+1;
     Ride.earn(Math.round((late?2:6+far/120+tip)*(s.items.partner?1.3:1)),late?'Late. They noticed.':pick(['“Still hot! Look at that.”','“You’re a lifesaver.”','“Keep the change, hon.”','“That was QUICK.”'])+(tip?` $${tip} tip`:''));Snd.play('good');Ride.store();
     if(stage('luca')===1)UI.toast(s.stats.del<3?`${s.stats.del} of three`:'Three for three','Go see Luca.',3.4)
    }})
   }})
  }
 };
 QUEST.luca=s=>{
  const n=S().stats.del||0,go=()=>{Pals.stage('luca',1);Run.start()};
  if(s===0)Talk.run('luca',['Ayy, there he is. Or she is. Or they is. Whoever you is, you look like somebody who likes MONEY.','Luca Sella. Delancey Place. My family’s from the old country, my espresso machine’s from the old country, and my prices are from right now.','I’m a prod. I produce. Results. I got a food spot on every corner and zero drivers who know the city. You know the city?','Bring me three deliveries and we’ll talk partnership.'],null,[['Give me one now',go],['I’ll think about it',()=>Pals.stage('luca',1)]]);
  else if(n<3)Talk.run('luca',`That’s ${n} of three. Tick tock. Time is money, money is money.`,null,[['Give me a run',go],['Later',null]]);
  else Talk.run('luca',['Three for three. Nobody dropped nothin’. You know how rare that is?','You’re a partner now. Every minute that goes by, you get a little taste.'],()=>{S().items.partner=1;Game.earn(50,'Luca Sella',true);Pals.finish('luca','Luca made you a partner','<b>Partner’s cut</b> Earn $2 every minute you play, and his deliveries pay 30% more.')})
 };

 /* ---- Dox: the first game's search, with C for the bike ---- */
 {const f=QUEST.dox;QUEST.dox=s=>{
  if(s<2)return f(s);DoxSearch.resume();
  Talk.run('dox',['VALERIE! I was worried sick. Come here, little gray gargoyle.','You found her even when she was scared. I won’t forget that.','Here’s the bike I promised. Press C for a car, then C again, and it’s there. Valerie likes you too.'],()=>{Mates.drop('valerie');S().items.bike=1;S().items.valerie=1;Pals.finish('dox','Valerie is home','')})
 }}

 /* ---- Lyle: the 104, 69th Street, the El ---- */
 const HALL=at(39.9525,-75.1653);let nerve=25,rode=0,said=0,told=0,stop=null,look=0;
 const lyle={
  go(){Pals.stage('lyle',1);nerve=25;rode=0;told=0;Mates.add('lyle',friendMesh('lyle'),{off:1.6});start('lyle');UI.toast('Get Lyle to City Hall','Walk to the 104, ride to 69th, then take the El to 15th. When his nerves climb, press E to talk him down. F speeds up any ride.',8)},
  calm(){nerve=Math.max(0,nerve-35);Talk.run('lyle',pick(['In for four… hold for four… okay. The seat is sticky. The seat is sticky and I’m okay.','Tell me a fact. …The 104 runs on West Chester Pike, which opened as a toll road in 1848? Okay. Facts help.','Someone SMILED at me. What do I do with that?','If I look at the floor it’s just a very long room.']))},
  tick(dt){
   if(!Mates.has('lyle'))return;const on=Hero.riding();if(on)rode+=dt;
   nerve=clamp(nerve+dt*(on?(Trains.under||Metro.ride&&Metro.ride.pose.y<4?.75:.5):K.fight?3:-1.5),0,100);
   if((said-=dt)<0&&nerve>62&&!K.open()){said=9;UI.say('Lyle',pick(['The walls are moving. Are the walls supposed to MOVE?','Is that noise normal? IS THAT NOISE NORMAL?','I’m gonna pull the cord. I’m gonna do it.']))}
   if(nerve>=100){Mates.drop('lyle');UI.toast('Lyle panicked','He’s gone home to Broomall. He’d like to try again.',5);Snd.play('lose');return}
   if(dist(...HALL)<230&&!on&&!K.open()&&!Driver.on){
    if(rode<20){if(!told){told=1;UI.say('Lyle','We’re here, but… that wasn’t the bus. I wanted to do it with the DOORS.');UI.toast('Lyle still wants to ride','Take him on any bus, trolley or train and come back to City Hall.',5)}return}
    Mates.drop('lyle');Talk.run('lyle',['We’re… here? That’s City Hall? I did it? I DID IT.','I touched a POLE. I made EYE CONTACT. I’m basically an operator.','I’ve been mapping lost SEPTA tokens for years from satellite photos. Take my data. All of it.'],()=>{S().items.finder=1;Game.earn(40,'Lyle',true);Pals.finish('lyle','Lyle rode transit','')})
   }
  },
  goal(){
   if(!Mates.has('lyle'))return null;
   if(rode<20&&!Hero.riding()&&dist(...HALL)>9000){
    if(!stop||U.time.value-look>4){look=U.time.value;let l=1500;stop=null;for(const R of Buses.runs)if(R.id==='104')for(const [,i] of R.raw){const s=BusStops.get(i);if(s){const d=dist(s.x,s.z);if(d<l){l=d;stop=s}}}}
    if(stop)return{x:stop.x,z:stop.z,n:'The 104 to 69th Street'}
   }
   return{x:HALL[0],z:HALL[1],n:'City Hall, with Lyle'}
  }
 };
 QUEST.lyle=s=>{
  if(Mates.has('lyle'))return lyle.calm();
  if(s===0)Talk.run('lyle',['H-hi. Is that the bus stop? I’ve lived two hundred feet from that bus stop for my entire life.','I’ve read every page about it. Fleet numbers. Headways. But the DOORS. They just… close. With you INSIDE.','There’s a board game convention by City Hall and my mom won’t drive me. Would you… could you go with me?'],null,[['You’ll be fine. Let’s go.',lyle.go],['Not today',null]]);
  else Talk.run('lyle','I got scared and went home. Can we try again? I brought headphones this time.',null,[['Let’s go',lyle.go],['Later',null]])
 };

 /* ---- Gabe: a sealed room under the PATCO platform at 8th and Market ---- */
 let site=null;
 function hatch(){
  if(site)return site;const st=Stations.list.find(s=>s.n.startsWith('8th-Market')&&s.l.includes('PATCO')),p=st?.P[0];if(!p)return null;
  const i=p.c.length>>1,q=p.c[i],a=p.c[i-1],b=p.c[i+1],ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),v=p.isl?0:p.g*-.5;return site={st,x:q[0]+Math.sin(ry)*v,z:q[1]+Math.cos(ry)*v,y:q[2]+p.up,ry}
 }
 const Room={
  on:false,W:3.4,L:12,G:null,wit:null,
  world(u,w){const c=Math.cos(this.a),s=Math.sin(this.a);return[this.x+u*c+w*s,this.z-u*s+w*c]},local(x,z){const c=Math.cos(this.a),s=Math.sin(this.a),X=x-this.x,Z=z-this.z;return[X*c-Z*s,X*s+Z*c]},
  build(){
   const G=this.G=new T3.Group(),g=new GB(),w=this.W,l=this.L,A={glow:.42};G.name='Archive';
   g.box(0,-.1,-l/2,w*2,.2,l,'#6b7074',A);g.box(0,3.3,-l/2,w*2,.2,l,'#353b40',A);for(const s of[-1,1])g.box(s*(w+.1),1.6,-l/2,.2,3.4,l,'#555c62',A);g.box(0,1.6,-l-.1,w*2,3.4,.2,'#4c5359',A);g.box(0,1.6,.1,w*2,3.4,.2,'#4c5359',A);
   g.box(0,1.05,-.02,1.1,2.1,.08,'#2c3135',{glow:.4});g.box(.4,1.05,-.08,.06,.2,.06,'#d9d2a0',{glow:.8});for(const z of[-3,-9])g.box(0,3.17,z,1.6,.05,.3,'#eaf4f8',{glow:2.4});
   for(let i=0;i<5;i++)for(const s of[-1,1]){g.box(s*(w-.25),1.1,-2-i*1.9,.5,2.2,1.2,'#3f464b',A);for(let k=0;k<3;k++)g.box(s*(w-.52),.5+k*.65,-2-i*1.9,.04,.5,1,'#7d7462',A)}
   g.bx(0,0,-10,2.4,.9,.8,'#3b4349',A);g.box(0,.95,-10,.55,.1,.4,'#d1c7aa',{glow:.9});G.add(g.mesh(MAT.vc,false));
   const q=panel(signTex('TRIBUNAL · SEALED ARCHIVE',{bg:'#22282c',ink:'#d9e4eb',center:true,w:1024,h:128}),3.6,.45,.8);q.position.set(0,2.75,-l+.03);G.add(q);
   this.wit=friendMesh('gabe');this.wit.position.set(-1.7,0,-9);this.wit.rotation.y=.4;G.add(this.wit);G.position.set(this.x,this.y,this.z);G.rotation.y=this.a;W.scene.add(G)
  },
  enter(){
   const h=hatch();if(!h||UI.fading)return;
   UI.fade(()=>{Object.assign(this,{x:h.x,z:h.z,y:h.y-22,a:h.ry});this.build();Mates.drop('gabe');this.on=true;const [x,z]=this.world(0,-1.4);Object.assign(P,{x,y:this.y,z,yaw:this.a,pitch:0,kx:0,kz:0});UI.toast('The Execution Chamber','Speak to Gabe by the ledger.',4)},'Down the ladder',.5)
  },
  out(quiet){
   const go=()=>{this.on=false;if(this.G)disposeTree(this.G);this.G=null;const h=hatch();Object.assign(P,{x:h.x,y:h.y,z:h.z,kx:0,kz:0});Stations.on=h.st;if(stage('gabe')===1)GabeJourney.resume()};
   if(quiet)go();else UI.fade(go,'Back up to the platform',.4)
  },
  move(dx,dz){const [u,w]=this.local(P.x+dx,P.z+dz);if(Math.abs(u)>this.W-.85||w>-.35||w<-this.L+.4||Math.abs(u)<1.5&&w<-9.3&&w>-10.7)return false;P.x+=dx;P.z+=dz;P.y=this.y;return true}
 };
 {const f=Buses.move,g=Stations.floor;Buses.move=function(...a){return Room.on?Room.move(...a):f.apply(this,a)};
  Stations.floor=function(x,z,y,r){if(!Room.on)return g.call(this,x,z,y,r);const [u,w]=Room.local(x,z);return Math.abs(u)<Room.W-.25&&w<-.2&&w>-Room.L+.25?{y:Room.y,st:Stations.on}:null}}
 Object.assign(GabeJourney,{
  resume(){if(S().q.gabe===1&&!Mates.has('gabe')&&!Room.on)Mates.add('gabe',friendMesh('gabe'),{off:1.7})},enter:()=>Room.enter(),leave:()=>Room.out(),station:()=>hatch()?.st,
  tick(dt){if(!Mates.has('gabe')||!Hero.riding()||K.open()||(this.t-=dt)>0)return;this.t=22;UI.say('Gabe',this.lines[this.i++%this.lines.length])},
  finish(choice){
   S().gabeChoice=choice;S().items.doc=1;if(choice==='leave'&&Room.wit)Room.wit.visible=true;
   const l=choice==='stay'?['Thank you for coming all this way. Go on. I’ll take the next part from here.','Keep my medical kit. Look after the people still out there.']:['Then we’ll find another way. No one should have to prove their worth by giving up their life.','You keep the medical kit. We’ll need it. Let’s get back to the city.'];
   Talk.run('gabe',l,()=>{Mates.drop('gabe');Pals.finish('gabe','Gabe’s choice','<b>Pocket medical kit</b> Once every few minutes, running out of Health puts you back on your feet instead of ending your run.');if(Room.wit)Room.wit.visible=choice==='stay'})
  }
 });

 /* ---- Trey: the premiere, on a card of this map's own ---- */
 QUEST.treyShow=()=>{
  const [x,z]=at(40.0084,-75.2622),show=()=>{
   Marks.clear('trey');const [b]=K.card('<h2>Six and a half seconds</h2><p>The old movie house on Haverford Avenue, screen one, eleven people and both grandmothers</p><canvas id="flip" width="720" height="380"></canvas>',[['Shh',()=>Talk.run('trey',['They CLAPPED. My nani yelled. My grandmom yelled LOUDER. It’s a competition now.','I almost didn’t show it. I had it in the bag and I almost just… went home.','Here, I wrote down everything I saw you do. Read it back to yourself. It’s all timing.'],()=>{Mates.drop('trey');S().items.flow=1;Game.earn(120,'Trey’s ticket money',true);Pals.finish('trey','Trey put you on the page','<b>Frame perfect</b> Dodge with X just as a hit lands: it goes through you, time slows down, and you hit twice as hard for a few seconds.')}),true]],true);
   flipbook($('flip'),()=>{Snd.play('crowd');b.disabled=false;b.textContent='Stand up and clap';b.focus()})
  };
  Talk.run('trey',['I inked it. All of it. I was up till four with one song on repeat.','There’s an open screen night at the old movie house, right up Haverford Avenue. I signed up. I also threw up. Can you just… walk me there?'],()=>{if(!Mates.has('trey'))Mates.add('trey',friendMesh('trey'),{off:1.8});Marks.clear('trey');Marks.add(x,z,{tag:'trey',color:'#8a5af0',r:3.4,fn:show})})
 };

 /* ---- Charlie and CJ ---- */
 /* Old Gulph Road from Villanova to the bend in Bryn Mawr, 3 km, off the map's own street lines. */
 const GULPH=[[-14269,-11024],[-14219,-10937],[-14183,-10879],[-14127,-10785],[-14096,-10731],[-14043,-10640],[-13985,-10539],[-13936,-10464],[-13868,-10352],[-13811,-10254],[-13714,-10096],[-13637,-9968],[-13563,-9840],[-13490,-9712],[-13424,-9600],[-13336,-9456],[-13258,-9328],[-13184,-9207],[-13101,-9072],[-13041,-8976],[-12943,-8819],[-12930,-8792],[-12912,-8802],[-12886,-8816],[-12828,-8848],[-12784,-8872],[-12726,-8903],[-12682,-8925],[-12615,-8950],[-12528,-8974]].map(([x,z])=>({x,z}));
 const way={c:[0]};for(let i=1;i<GULPH.length;i++)way.c.push(way.c[i-1]+Math.hypot(GULPH[i].x-GULPH[i-1].x,GULPH[i].z-GULPH[i-1].z));way.len=way.c.at(-1);
 function along(s,off=0){s=clamp(s,0,way.len-.01);let i=1;while(way.c[i]<s)i++;const A=GULPH[i-1],B=GULPH[i],t=(s-way.c[i-1])/(way.c[i]-way.c[i-1]),a=Math.atan2(B.x-A.x,B.z-A.z);return{x:lerp(A.x,B.x,t)-Math.cos(a)*off,z:lerp(A.z,B.z,t)+Math.sin(a)*off,a}}
 function where(x,z,s0){let b=s0,l=1e9;for(let i=1;i<GULPH.length;i++){if(way.c[i]<s0-150||way.c[i-1]>s0+300)continue;const A=GULPH[i-1],B=GULPH[i],dx=B.x-A.x,dz=B.z-A.z,u=clamp(((x-A.x)*dx+(z-A.z)*dz)/(dx*dx+dz*dz)),d=Math.hypot(A.x+dx*u-x,A.z+dz*u-z);if(d<l){l=d;b=way.c[i-1]+u*(way.c[i]-way.c[i-1])}}return[b,l]}
 const HOUSE=()=>Quests.by.charlie,ARDMORE=at(40.0085,-75.2865);let lane=null,gate=null,cjf=0,gcar=null;
 /* His path: lamps and signs from the street to where he stands. */
 function path(){
  const h=HOUSE();if(!h)return;const near=dist(h.x,h.z)<240;
  if(!near){if(lane&&dist(h.x,h.z)>300){disposeTree(lane);lane=null}return}
  if(lane||!h.spot)return;const g=gate??=(()=>{const n=Rebuild.nearestStreet(h.spot.x,h.spot.z);return{x:n[1],z:n[2],yaw:n[3]}})(),L=Math.hypot(g.x-h.spot.x,g.z-h.spot.z),n=Math.max(4,Math.round(L/9)),G=new T3.Group(),b=new GB(),fx=(h.spot.x-g.x)/L,fz=(h.spot.z-g.z)/L;let k=0;
  for(let i=0;i<=n;i++){
   const u=lerp(6/L,1-3/L,i/n),s=i%2?1:-1,w=Math.sin(u*Math.PI*2)*5*Math.sin(u*Math.PI),x=lerp(g.x,h.spot.x,u)-fz*(w+s*1.7),z=lerp(g.z,h.spot.z,u)+fx*(w+s*1.7),y=K.ground(x,z);if(y===null)return disposeTree(G);
   const X=x-g.x,Z=z-g.z;if(collide({x,y:y+.6,z},.2))continue;
   b.bx(X,y-.2,Z,.1,1.3,.1,'#22262b');b.box(X,y+1.2,Z,.2,.26,.2,'#ffdf9a',{glow:2.2});b.box(X,y+1.37,Z,.26,.06,.26,'#22262b');
   if(i%2===0&&k<CHSIGN.length){const q=panel(signTex(CHSIGN[k++],{bg:'#f2efe6',ink:'#22262b',center:true,w:512,h:128}),1.5,.38,.5);q.position.set(X+fz*.02-fx*.12,y+.85,Z-fz*.12);q.rotation.y=Math.atan2(-fx,-fz);G.add(q)}
  }
  G.add(b.mesh());G.position.set(g.x,0,g.z);G.name='Lane';W.scene.add(G);lane=G;place()
 }
 /* Who stands where at this point of the story. */
 function place(){
  for(const k of['cj','cjcar','gcar'])Cast.rm(k);const s=stage('charlie');
  if(s===1&&gate){const h=HOUSE().spot,l=Math.hypot(h.x-gate.x,h.z-gate.z),fx=(h.x-gate.x)/l,fz=(h.z-gate.z)/l;Cast.put('cj',gate.x+fx*7,gate.z+fz*7,Math.atan2(fx,fz),{talk:cjTalk});Cast.put('cjcar',gate.x+fx*4.6-fz*4,gate.z+fz*4.6+fx*4,gate.yaw,{still:1,car:1,mesh:()=>motorMesh('wiss','#ff7ab8')})}
  if(s===2&&!(Miss.on&&Miss.on.charlie)){const n=Rebuild.nearestStreet(...ARDMORE),c=Math.cos(n[3]),i=Math.sin(n[3]);gcar={x:n[1]+c*3.6,z:n[2]-i*3.6,yaw:n[3]};Cast.put('gcar',gcar.x,gcar.z,n[3],{still:1,car:1,mesh:()=>motorMesh('wiss','#4aa3b8')});Marks.clear('charlie');if(!cjf)Marks.add(gcar.x,gcar.z,{tag:'charlie',snap:'ground',color:'#4aa3b8',r:11,fn:staff})}
 }
 QUEST.charlie=s=>{
  if(s===0)Talk.run('charlie',['…','…You walked the whole path.','*He looks at you for a while. He seems to decide something.* …My ex. CJ. Took some things.','…The records. The car. …The quiet.','…Mostly the quiet.'],null,[['I’ll get it all back',()=>{Pals.stage('charlie',1);start('charlie');place();Talk.run('charlie',['…She’s at the end of the path. She’s been there since Tuesday. …She has a megaphone.'])}],['That’s… a lot',null]]);
  else if(s===1)Talk.run('charlie',['…She’s still at the gate. She’ll want to race. …She always wants to race.']);
  else if(s===2)Talk.run('charlie',['*He is holding the records very carefully.* …Thank you.','…The car was my grandfather’s. It’s blue. She’s got it at the shops in Ardmore. With staff.']);
  else Talk.run('charlie',['…You got the car.','*Bass. Distant. Then not distant.*','…Oh no.','…She’s on the lawn.'],party)
 };
 const cjTalk=()=>{if(Miss.busy())return;Talk.run('cj',[pick(['*through a megaphone, from four feet away* OH. He sent a FRIEND. He HAS a friend? Since WHEN?','*lowers enormous sunglasses* You again. I was JUST telling my assistant about you. I don’t have an assistant. Do you want a job? You’re fired.']),'You want the records? His sad little trumpet records? I don’t even LIKE them! I like that he WANTS them!','Down Old Gulph Road to the bend in Bryn Mawr. I told the neighbors it’s a parade, so it’s EMPTY. You win, you get the records. I win, I get to be right. AGAIN.'],null,[['You’re on',race],['Not now',null]])};
 function race(){
  if(UI.fading||Miss.busy())return;
  UI.fade(async()=>{
   const o=along(4,-1.9),c=along(4,1.9);if(!await Rebuild.go({n:'Old Gulph Road',x:o.x,z:o.z,a:o.a+Math.PI})){UI.toast('The road isn’t ready','Try again in a moment.',3);return}
   const mine=Driver.spawn('commuter',{x:o.x,z:o.z,yaw:o.a+Math.PI,col:'#5c6a5e'});if(!mine){UI.toast('No room for the cars','Try again in a moment.',3);return}Driver.enter(mine);UI.toast('Charlie’s mom’s car','It has cup holders. It’ll do.',4);
   const m=new T3.Group();m.add(motorMesh('wiss','#ff7ab8'));const d=kitPerson({seed:5,body:'f',pose:'sit',shirt:'#e0287a',hair:'#f6d566',hat:'long',plain:1});d.position.set(-.4,.1,.2);d.rotation.y=Math.PI;m.add(d);m.name='CJ';W.scene.add(m);
   let s=4,v=0,y=K.ground(c.x,c.z)??P.y,a=c.a,t=-3,me=4,say=8,off=0,out=0;const put=dt=>{const q=along(s,1.9);a+=angDiff(a,q.a)*(dt?Math.min(1,dt*5):1);const h=K.ground(q.x,q.z,y);if(h!==null)y=dt?damp(y,h,10,dt):h;m.visible=h!==null;m.position.set(q.x,y+.05,q.z);m.rotation.y=a+Math.PI};put(0);
   Cast.rm('cj');Cast.rm('cjcar');const e=along(way.len);
   const M=Miss.start({n:'Race CJ',charlie:1,color:'#ff7ab8',txt:'Ready…',off:()=>disposeTree(m),fail:w=>{UI.toast('CJ is insufferable',w||'She will be telling this story for years. Talk to her to try again.',4.5);place()},upd:dt=>{
    const was=t;t+=dt;
    if(t<0){const r=mine.rd;r.vx=r.vz=0;Object.assign(mine,{x:o.x,z:o.z});if(Math.ceil(-t)!==Math.ceil(-was))Snd.play('ui');M.txt=Math.ceil(-t)+'…';return}
    if(was<0){Snd.play('horn');UI.toast('GO!','',1);Marks.add(e.x,e.z,{tag:'miss',snap:'ground',color:'#ff7ab8',r:0})}
    if(!Driver.on){Miss.fail('You got out. She counted that as a win.');return false}
    [me,off]=where(P.x,P.z,me);const lead=me-s;v=damp(v,clamp(21+clamp(lead,-120,120)*.06,13,30),1.1,dt);s+=v*dt;put(dt);
    M.txt=off>45?'Get back on Old Gulph Road':lead>0?`You’re ahead by ${lead.toFixed(0)} m`:`CJ’s ahead by ${(-lead).toFixed(0)} m`;M.bar=me/way.len;
    out=off>120?out+dt:0;if(out>12){Miss.fail('That was a different road.');return false}
    if((say-=dt)<0){say=rnd(11,17);UI.say('CJ',pick(lead>0?['I’m LETTING you! This is me LETTING you!','My mirrors are decorative! I can’t even see you!','I have a HEAD COLD!']:['Is that thing in REVERSE?','I’m not even HOLDING the wheel!','Tell Charlie I said NOTHING! Tell him I said it LOUDLY!']))}
    if(s>=way.len-6){Miss.fail();return false}if(me>=way.len-18){Miss.end();won();return false}
   }})
  },'Old Gulph Road',.4)
 }
 function won(){
  Snd.play('win');Game.earn(150,'CJ threw it at you');Pals.stage('charlie',2);
  Talk.run('cj',['The bend was SLIPPERY. The sun was in my HAIR.','FINE. Take the trumpets. I already scratched one. …I didn’t. I couldn’t do it. SHUT UP.','But I’m keeping the CAR. It’s parked in Ardmore with my PEOPLE. Good LUCK.'],()=>{place();UI.toast('Records: back','Now grandpa’s car. It’s in Ardmore. Keep this one until you’re there.',5)})
 }
 function staff(){
  UI.say('CJ’s staff','Ma’am said NOBODY touches it. We’re paid in EXPOSURE.');Snd.play('alarm');
  Game.streetFight(['fan','ticket','fan','honker','fan'],{max:4,onWin:()=>{cjf=1;UI.toast('Staff meeting’s over','Now the car.',3);Game.heal(30,true)},onLose:()=>setTimeout(place,1500)})
 }
 function take(){
  if(Miss.busy()||UI.fading)return;const c=gcar;Cast.rm('gcar');let v=Driver.spawn('wiss',{x:c.x,z:c.z,yaw:c.yaw,col:'#4aa3b8'})||Driver.place('wiss','#4aa3b8');if(!v){place();return}Driver.enter(v);Snd.play('good');
  let left=0;const h=HOUSE(),g=gate||(n=>({x:n[1],z:n[2]}))(Rebuild.nearestStreet(h.x,h.z));
  Miss.start({n:'Take it home',charlie:1,color:'#4aa3b8',fail:x=>{if(Driver.cars.includes(v))Driver.remove(v);UI.toast('CJ got the car back',x||'',4);place()},upd:dt=>{
   if(!Driver.cars.includes(v)){Miss.fail('It’s gone.');return false}if(v.hp<=0){Miss.fail('Oh, he is going to be so quiet about this.');return false}
   left=Driver.on===v?0:left+dt;if(left>20){Miss.fail('You left it. She’ll have it back in an hour.');return false}}});
  const home=()=>Miss.go({txt:'Lose the police, then bring it up the path',x:g.x,z:g.z,r:7,n:'Charlie’s gate',fn:()=>{
   if(Police.n||Driver.on!==v){UI.toast(Police.n?'Not with them behind you':'Bring the car',Police.n?'He likes it quiet. Shake them first.':'',3);setTimeout(()=>Miss.on&&home(),1500);return}
   Miss.end();Driver.leave();Driver.remove(v);Pals.stage('charlie',3);Snd.play('win');place();UI.toast('Grandpa’s car is home','Walk up to Charlie. Something’s thumping up there.',5)}});
  home();Marks.a.forEach(m=>{if(m.tag==='miss')m.snap='ground'});if(Police.on)Police.crime(3,'CJ called everyone she knows',true);UI.say('CJ','THIEF! THIEF! That’s MY car that I STOLE!')
 }
 function party(){
  if(Miss.busy())return;const h=HOUSE().spot,ry=gate?Math.atan2(gate.x-h.x,gate.z-h.z):h.a,to=(a,b)=>({x:h.x+Math.cos(ry)*a+Math.sin(ry)*b,z:h.z-Math.sin(ry)*a+Math.cos(ry)*b});
  if(W.day<.78&&W.day>.2)W.day=.8;const keys=[],free=(a,b)=>{for(let k=0;k<14;k++){const q=to(a+(k?rnd(-k,k):0),b+(k?rnd(-k,k):0)),y=K.ground(q.x,q.z),o=y!==null&&Rebuild.land(q.x,y+1,q.z);if(o&&!collide({x:o.x,y:o.y+.6,z:o.z},.8))return{x:o.x,y:o.y,z:o.z}}return{...to(0,3),y:h.y}};
  const col=['#ff5ad0','#5cd8ff','#ffd23f','#5cffb0','#b48aff'],sp=[[-13,6],[12,8],[-17,22],[15,26],[0,34]].map((q,i)=>{const o=free(...q);keys.push('sp'+i);
   Cast.put('sp',o.x,o.z,ry,{key:'sp'+i,y:o.y,still:1,mesh:()=>{const g=new GB();g.bx(0,-.2,0,1.3,2.4,.9,'#17181c');for(const y of[.6,1.6]){g.add('cyl24',0,y,.46,.42,.06,.42,'#33363e',{rx:Math.PI/2});g.add('cyl24',0,y,.5,.2,.05,.2,'#ff5ad0',{rx:Math.PI/2,glow:2})}g.sph(0,2.45,0,.2,col[i],{glow:4});return g.mesh()}});return o});
  for(let i=0;i<9;i++){const o=free(rnd(-14,14),rnd(6,32)),k='guest'+i;keys.push(k);Cast.put('guest',o.x,o.z,Math.random()*6,{key:k,y:o.y,bop:7,mesh:()=>kitPerson({seed:900+i*13,pose:'stand',plain:1}),upd:(A,dt)=>{A.m.rotation.y+=Math.sin(U.time.value*3+i)*dt*2}})}
  const c0=free(0,18),cj=Cast.put('cj',c0.x,c0.z,0,{key:'cjb',still:1,y:c0.y});keys.push('cjb');let left=5,stun=0,beat=0,say=4;
  UI.say('CJ','WELCOME TO CHARLIE’S BIRTHDAY! IT IS NOT HIS BIRTHDAY!');
  const M=Miss.start({n:'Party of one hundred',charlie:1,color:'#ff5ad0',txt:'Unplug the speakers: 5 left',t:110,T:110,late:'She started the karaoke. It’s over.',off:()=>keys.forEach(k=>Cast.rm(k)),fail:w=>UI.toast('The party wins',(w||'')+' Talk to Charlie to try again.',4.5),upd:dt=>{
   if((beat-=dt)<0){beat=.46;for(const q of sp)if(!q.off){const d=dist(q.x,q.z);if(d<80)Snd.tone(62,.18,{v:.16*(1-d/80),to:40})}}
   if((say-=dt)<0){say=rnd(9,14);UI.say('CJ',pick(['NOBODY LEAVES! I have SO many more songs!','Stop UNPLUGGING things! That’s MY thing!','I’m doing this FOR him! TO him! FOR him!','I hired a FOG MACHINE and it is LATE!']))}
   if(cj.m){
    const dx=P.x-cj.x,dz=P.z-cj.z,d=Math.hypot(dx,dz)||1,v=d<40?5.4:3;
    if(stun>0)stun-=dt;else{
     const q={x:cj.x+dx/d*v*dt,z:cj.z+dz/d*v*dt,y:cj.gy+.6};collide(q,.35);const y=K.ground(q.x,q.z,cj.gy);if(y!==null){cj.x=q.x;cj.z=q.z;cj.gy=y}cj.m.rotation.y=Math.atan2(dx,dz);cj.m.userData.walk?.(1.4);
     if(d<1.5){stun=2.6;cj.m.userData.walk?.(0);P.kx+=dx/d*24;P.kz+=dz/d*24;M.t=Math.max(1,M.t-6);Snd.nz(.6,900,{v:.3});Game.shake(.5);UI.toast('LEAF BLOWER!','−6 seconds',1.6)}
    }
   }
   for(let i=0;i<5;i++){const q=sp[i];if(!q.off&&dist(q.x,q.z)<2){q.off=1;left--;Cast.rm('sp'+i);Snd.play('zap');Snd.play('close');M.txt=`Unplug the speakers: ${left} left`;if(left)UI.toast('Unplugged','',1)}}
   if(dist(h.x,h.z)>110){Miss.fail('You left early. So did nobody else.');return false}
   if(!left){Miss.end();end();return false}
  }});M.party=()=>sp.filter(q=>!q.off).sort((a,b)=>dist(a.x,a.z)-dist(b.x,b.z))[0];Miss.draw()
 }
 const end=()=>{Snd.play('good');Talk.run('cj',['*Silence. Crickets. A single confused guest puts down a drink.*','Charlie! CHARLIE! Tell them to turn it BACK ON!'],()=>Talk.run('charlie',['*He walks all the way down the steps. He has never walked all the way down the steps.*','CJ. I liked you. Then I was tired for two years. I don’t want the last word, you can have it, you can have all of them. Please go home.','*Nobody breathes. That was thirty-one words. There’s no record of him ever going past twelve.*'],()=>Talk.run('cj',['…','…FINE. But I’m keeping the MEGAPHONE.','*she says this through the megaphone, all the way down the path, getting smaller*'],()=>{S().items.hush=1;S().items.wiss=1;Talk.run('charlie',['…The car. You drive it. …It should go places.','…And there’s a room. If you want. …It’s far. That’s the good part.'],()=>Pals.finish('charlie','Charlie gave you the car. And the quiet.',''))})))};
 const cjGoal=()=>{const s=stage('charlie'),m=Miss.on?.charlie;if(m){const q=Miss.on.party?.();return q?{x:q.x,z:q.z,y:q.y,n:'Unplug the speakers'}:goalOf(mark('miss'),Miss.on.n)}if(s===1){const c=Cast.get('cj');return c?{x:c.x,z:c.z,y:c.gy,n:'CJ, at the end of the path'}:null}if(s===2)return{x:gcar?.x??ARDMORE[0],z:gcar?.z??ARDMORE[1],n:'Grandpa’s car, in Ardmore'};return null};

 /* ---- what is still to do, for the list and the beam ---- */
 const MODES=[['metro','the subway or El'],['tram','a trolley'],['bus','a bus'],['tless','a trackless trolley (59, 66 or 75)'],['rail','Regional Rail'],['bike','an Indego bike']],need=()=>MODES.filter(m=>!S().modes[m[0]]);
 const HINT={theo:()=>S().parts.length<3?`${S().parts.length} of 3 parts. Follow the beams`:'Bring Theo the parts',isaac:()=>need().length?'Still to ride: '+need().map(m=>m[1]).join(', '):'All six. Tell Isaac',james:()=>'Hit six home runs',luca:()=>`${Math.min(3,S().stats.del||0)} of 3 deliveries. Ask Luca for a run`,lyle:()=>Mates.has('lyle')?'Get Lyle to City Hall by bus and train':'He went home. Try again',dox:()=>S().q.dox===2?'Bring Valerie home':'Follow Valerie’s trail',jameo:()=>S().q.jameo===2?'Bring Winston back':'Walk Winston to Malcolm X Park',leo:()=>'Walk with Leo',gabe:()=>'Take Gabe to PATCO’s 8th-Market platform',bryce:()=>S().bryce.length<3?`${S().bryce.length} of 3 corners cleared`:'Tell Bryce',trey:()=>S().treyN<3?`${S().treyN} of 3 frames`:'The premiere. Talk to Trey',charlie:()=>['','CJ is at the end of the path','Grandpa’s car is in Ardmore','Talk to Charlie'][stage('charlie')]||''};
 const NAME={theo:'A part for Theo',bryce:'Tow Crew corner',trey:'Trey’s next page',dox:'Valerie’s trail',jameo:'Malcolm X Park',leo:'Leo’s walk'};
 const GOAL={
  luca:()=>Miss.on?.luca?goalOf(mark('miss'),Miss.on.txt.split(' · ')[0]):null,lyle:lyle.goal,charlie:cjGoal,
  gabe:()=>{if(stage('gabe')!==1)return null;if(Room.on){const [x,z]=Room.world(0,-9);return{x,z,y:Room.y,n:'Gabe, at the ledger'}}if(!Mates.has('gabe'))return null;const h=hatch();return h&&{x:h.x,z:h.z,y:Stations.on===h.st?h.y:undefined,n:Stations.on===h.st?'The sealed hatch':'PATCO, 8th-Market'}}};

 /* ---- the gifts ---- */
 MOTORS.bicycle={n:'Bicycle',s:'Bike',k:'bicycle',t:'n',ride:1,pedal:1,acc:4,max:9,brk:9,turn:2,r:.4,eye:1.5,L:.9,cols:['#1a6fc4','#5cffb0'],animal:1};
 {const f=motorMesh;motorMesh=function(id,col){return id==='bicycle'?bikeMesh(col||'#1a6fc4'):f.apply(this,arguments)}}
 function gifts(){const i=S().items;GunPerks.apply();Guns.bonus('damage',i&&Pals.done('bryce')?1.2:1,['rifle'])}
 let medic=0,wage=0;
 Hero.rescue=()=>{if(!S().items.doc||medic>0)return false;medic=240;Snd.play('good');UI.toast('Gabe’s medical kit','Back on your feet. It needs four minutes before it works again.',4);return true};
 /* Yours besides the last car: the bike and the Wissahickon. C again within a few seconds swaps. */
 let called=null,since=-99,turn=0;
 {const f=Driver.key;Driver.key=function(code){
  const own=[['bike','bicycle','#5cffb0'],['wiss','wiss','#4aa3b8']].filter(o=>S().items[o[0]]);
  if(code!=='KeyC'||Driver.on||!own.length||Hero.down||Hero.riding())return f.call(this,code);
  const base=Driver.last,L=[[0,base,undefined],...own.filter(o=>o[1]!==base)],t=U.time.value;turn=t-since<9?(turn+1)%L.length:0;since=t;
  if(called&&turn&&Driver.cars.includes(called)&&Driver.on!==called)Driver.remove(called);
  const [,id,col]=L[turn];called=Driver.call(id,col);if(called){const n=L[(turn+1)%L.length][1];UI.toast(called.name+' is on the way',L.length>1?`C again for the ${MOTORS[n].n}.`:'',2.6)}
 }}
 /* The pretzel and the hoagie everybody starts with, the bat and the cannon, beside the guns of guns.js. */
 let swing=0,combo=0,comboT=0,cd=0,charge=0,down=false,click=false;const EXTRA=['pretzel','hoagie','bat','cannon'],FREE=['pretzel','hoagie'],
  // what the three swings in a row do, how far they reach, how long one takes
  MELEE={pretzel:{d:[14,14,28],R:2.2,t:.3},hoagie:{d:[24,24,44],R:2.4,t:.4},bat:{d:[34,34,62],R:2.7,t:.46}},held=()=>{const w=Game.arms()[Game.wpn];return EXTRA.includes(w)?w:null};
 GUNM.bat=g=>{g.rod(V3(0,0,.12),V3(0,.02,-.25),.022,'#c98d50');g.rod(V3(0,.02,-.25),V3(0,.05,-.78),.038,'#c98d50');g.sph(0,0,.13,.03,'#8a5a30')};

 {const held=(g,f,m)=>{const b=g.base;g.base=b?b.clone().multiply(m):m;f(g);g.base=b},turn=(x,y,z,a,b,c,s)=>new T3.Matrix4().compose(V3(x,y,z),new T3.Quaternion().setFromEuler(new T3.Euler(a,b,c)),V3(s,s,s));
  GUNM.hoagie=g=>held(g,FOOD.hoagie,turn(0,.03,-.2,0,Math.PI/2,0,1.05));
  GUNM.pretzel=g=>held(g,g=>{const c='#b8692c';for(const s of[-1,1])g.add('torus',s*.075,.03,0,.085,.09,.14,c);g.add('torus',0,-.05,0,.07,.06,.14,c);for(let i=0;i<10;i++)g.box(Math.cos(i*2.4)*.14,Math.sin(i*2.4)*.1+.02,.03,.016,.016,.016,'#fff',{glow:.4})},turn(0,.03,-.14,-Math.PI/2,0,0,1));
  MUZZLE.hoagie=-.4;MUZZLE.pretzel=-.3}
 GUNM.cannon=g=>{g.add('cyl24',0,.05,-.2,.09,.6,.09,'#8a9298',{rx:Math.PI/2});g.add('torusT',0,.05,-.5,.1,.1,.8,'#c98d2a');g.add('torusT',0,.05,.06,.1,.1,.8,'#c98d2a');g.bx(0,-.12,.05,.05,.16,.07,'#3a2a1c');g.sph(0,.05,-.52,.07,'#b8692c')};MUZZLE.bat=-.7;MUZZLE.cannon=-.55;
 function arms(){
  const f=Game.arms;Game.arms=()=>{const a=f(),i=S().items;return[a[0],...a.slice(1),...EXTRA.filter(k=>FREE.includes(k)||i[k])]};
  const c=$('gl');c.addEventListener('mousedown',e=>{if(document.pointerLockElement&&e.button===0){down=true;click=true}});addEventListener('mouseup',()=>down=false);addEventListener('blur',()=>{down=click=false;charge=0});
  const g=Guns.carry;Guns.carry=q=>{const w=held();if(!w)return g(q);if(w==='cannon'){q.cross=.2;q.sh[1]=-.35-P.pitch*.8-charge*.6;q.el[1]=-1-charge*.1;return true}const k=swing>0?Math.sin((1-swing/.36)*Math.PI):0;q.sh[1]=-.5-k*1.5;q.el[1]=-1.3+k*1.1;q.out[1]=.15+k*.3;return true};
  const s=Guns.show;Guns.show=function(dt){
   s.call(this,dt);const w=held(),foot=Rebuild.mode()==='on foot'&&!Rebuild.flight;for(const k of EXTRA)if(Game.hands[k])Game.hands[k].visible=k===w;if(!w||!foot)return;$('guns').classList.add('out');
   if(Hero.first){const H=Game.hand,k=swing>0?Math.sin((1-swing/.36)*Math.PI):0,d=combo%2?-1:1;H.visible=true;if(w!=='cannon'){H.position.set(.34-k*.3,-.27+k*.1,-.5-k*.22);H.rotation.set(-k*1.1,k*.9*d,k*1.2*d)}else{H.position.set(.34,-.27+Math.sin(P.bob)*.008,-.5+charge*.08);H.rotation.set(0,0,0)}}
   else if(Me.G?.visible){const t=Guns.inHand(w);t.visible=true}
  }
 }
 function strike(w,n){
  const M=MELEE[w],D=M.d[n],big=w!=='pretzel';
  const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),y=Hero.floor;let any=0;
  for(const q of Guns.everyone()){if(!q.up||q.heavy)continue;const dx=q.x-P.x,dz=q.z-P.z,d=Math.hypot(dx,dz);if(d>M.R||Math.abs(q.y-y)>1.8||(dx*fx+dz*fz)/(d||1)<.45)continue;const v=V3(dx/(d||1),.1,dz/(d||1));any=1;if(q.goon)q.struck({q,dmg:D,part:'chest',d:v,melee:1});else{Guns.hurt(q,D,'chest',v,big?n===2?9:5:3,w);if(big&&n===2&&q.up)Guns.knock(q,2.4,v,7,1.6)}}
  for(const f of Combat.foe){const p=f.m.position,dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);if(!f.mine&&d<3&&(dx*fx+dz*fz)/(d||1)>.1){f.mine=1;f.v.multiplyScalar(-1.7);f.t=0;any=1;Game.popW(p.clone(),'SENT IT','#ffd23f')}}
  if(any){Snd.play(w==='bat'?'bat':'hit');Game.shake(n===2?.4:.2)}
 }
 function tickArms(dt){
  const w=held(),ok=w&&Rebuild.mode()==='on foot'&&!Hero.down&&!K.open();cd-=dt;swing=Math.max(0,swing-dt);if((comboT-=dt)<0)combo=0;
  if(!ok){charge=0;click=false;return}Game.wd=.2;
  if(MELEE[w]){if((click||down)&&cd<=0){cd=MELEE[w].t;swing=Math.min(.36,cd);combo=comboT>0?(combo+1)%3:0;comboT=1.1;Snd.nz(.14,700,{v:.22,to:1600});const n=combo;Guns.after(.1,()=>strike(w,n))}}
  else if(down&&cd<=0){charge=Math.min(1,charge+dt*1.15);if(Math.random()<dt*14)Snd.tone(200+charge*500,.05,{v:.05})}
  else if(charge>0){
   const c=charge,d=V3(0,0,-1).applyEuler(W.cam.rotation),o=V3(P.x,P.y+CityScale.eye-.15,P.z).addScaledVector(d,.6),m=new T3.Mesh(pretzelGeo,MAT.vc);m.scale.setScalar(1.6+c);W.scene.add(m);charge=0;cd=.5;Snd.play('boom');Game.shake(.2+c*.25);
   Guns.flying.push({m,p:o,v:d.clone().multiplyScalar(24+c*24).add(V3(0,1.5,0)),t:0,g:.8,R:2.4+c*2.4,dmg:(40+c*90),w:'cannon'});Crowd.alarm(P.x,P.z,40,1)
  }click=false
 }

 /* ---- every frame ---- */
 let beat=0,hurry=0;
 const mode=()=>Trains.ride?{S:'metro',R:'rail',T:'tram'}[Trains.ride.q.mode]:Metro.ride?'metro':Buses.ride?Buses.ride.b.R.kind==='E40'?'tless':'bus':Driver.on?.id==='bicycle'?'bike':null;let aboard=null,took=0;
 function update(dt){
  if(!Quests.by.theo)return;tickArms(dt);medic=Math.max(0,medic-dt);lyle.tick(dt);GabeJourney.tick(dt);
  if(Room.on&&(Hero.down||Rebuild.flight||dist(Room.x,Room.z)>40)){Room.on=false;if(Room.G)disposeTree(Room.G);Room.G=null}
  const s=S(),m=mode();if(m!==aboard){aboard=m;took=0}else if(m&&!s.modes[m]&&(took+=dt)>4){s.modes[m]=1;Ride.store();if(stage('isaac')===1){const n=need().length;UI.toast(`${6-n} of 6 for Isaac`,n?'Still to ride: '+need().map(q=>q[1]).join(', ')+'.':'That’s all of them. Tell Isaac!',4);Snd.play('good')}}
  if(s.items.partner&&!Dev.on&&(wage+=dt)>60){wage=0;Ride.earn(2,'',true)}
  if(s.items.calm&&Rebuild.mode()==='on foot'&&!Hero.down&&s.hp<Hero.stat('health')){s.hp=Math.min(Hero.stat('health'),s.hp+dt*1.5);UI.health(s.hp,Hero.stat('health'))}
  if((beat-=dt)>0)return;beat=.5;path();
  hurry=s.items.key&&!Hero.riding()&&(Metro.on||Stations.on&&!Room.on||BusStops.at(P))?2:1;
  for(const [id,L] of[['jameo',()=>[...Mates.has('winston')?[]:[[dogMesh('#c98a4a'),1,.4]],[catMesh('#4a4a50'),-.9,.3],[catMesh('#d88a3a'),-1.3,-.2]]],['dox',()=>Pals.done('dox')?[[catMesh('#85888f',1),.8,.3]]:[]]]){
   const q=Quests.by[id],key=id==='jameo'?!!Mates.has('winston'):Pals.done('dox');if(!q?.g||q.pets===q.g&&q.petKey===key)continue;for(const o of q.g.children.filter(c=>c.name==='Pet'))disposeTree(o);for(const [m,x,z] of L()){m.name='Pet';m.position.set(x,0,z);q.g.add(m)}q.pets=q.g;q.petKey=key
  }
 }
 /* ---- wiring ---- */
 function init(){
  K.init();arms();
  for(const id in FRIENDS){
   const q=Quests.by[id];if(!q)continue;q.run=()=>talk(id);q.act='Talk to '+FRIENDS[id].name;
   q.away=()=>Mates.has(id)||id==='gabe'&&S().gabeChoice==='stay'&&Pals.done(id);
   q.hint=()=>{const s=stage(id);return s>=99?'Friend':s>0?HINT[id]():S().met[id]?'Talk to start':''};
   q.goal=()=>{const s=stage(id);return s<1||s>=99?null:GOAL[id]?GOAL[id]():goalOf(mark(id),NAME[id])}
  }
  if(Quests.by.charlie)Quests.by.charlie.wild=1;
  K.uses.push(add=>{
   const m=Mates.a.find(f=>f.id==='lyle');if(m&&nerve>35)add(m.x,m.y,m.z,3,`Calm Lyle down (nerves ${Math.round(nerve)}%)`,lyle.calm);
   if(Room.on){let [x,z]=Room.world(0,-.5);add(x,Room.y,z,1.6,'Climb back up',()=>Room.out());[x,z]=Room.world(0,-9);if(stage('gabe')<99)add(x,Room.y,z,2.4,'Speak to Gabe at the ledger',()=>GabeJourney.decision());return}
   const h=stage('gabe')===1&&Mates.has('gabe')&&hatch();if(h&&Stations.on===h.st)add(h.x,h.y,h.z,2.6,'Open the sealed archive hatch',()=>Room.enter());
   if(gcar&&cjf&&stage('charlie')===2&&!Miss.on)add(gcar.x,Hero.floor,gcar.z,4,'Take grandpa’s Wissahickon',take);
   if(K.onStreet()&&typeof BikeShare!=='undefined'&&BikeShare.at(P,1.6))add(P.x,Hero.floor,P.z,1,'Take an Indego bike · $1',()=>{if(!Ride.pay(1))return;const v=Driver.place('bicycle','#1a6fc4');if(v)Driver.enter(v);else Ride.earn(1,'No room for a bike here')})
  });
  const f=Operator.tick;Operator.tick=function(...a){return f.apply(this,a)*(hurry||1)};
  // Pick up where the save left off.
  const s=S();if(s.q.theo===1&&s.parts.length<3)resumeTheo();if(s.q.dox===1||s.q.dox===2)DoxSearch.resume();if(s.q.gabe===1)GabeJourney.resume();if(s.q.bryce===1&&s.bryce.length<3){const r=Talk.run;Talk.run=()=>{};try{QUEST.bryce(1)}finally{Talk.run=r}}
  if(s.q.trey===1&&s.treyN<3){Mates.add('trey',friendMesh('trey'),{off:2.4});QUEST.treyMark([[40.0068,-75.2625],[40.0095,-75.2590],[40.0050,-75.2585]].map(q=>spot(...q)))}if(s.q.charlie===2)place();
  gifts();
  DevUI.add('you',function(){return this.h('Friend quests','each can be started again')+this.seg([this.b('Forget all twelve',()=>{for(const k in FRIENDS){delete s.q[k];Marks.clear(k)}for(const m of[...Mates.a])Mates.drop(m.id);Object.assign(s,{parts:[],bryce:[],treyN:0,dox:0,gabeChoice:null,modes:{}});s.stats.del=0;cjf=0;Miss.end();place();UI.toast('Nobody knows you anymore','',2)})])})
 }
 const PARTS=[[39.9660,-75.1838,'spring','the Water Works'],[39.9690,-75.1862,'gear','Boathouse Row'],[39.9698,-75.1722,'gauge','the wall behind Eastern State']],resumeTheo=()=>QUEST.theoMarks(PARTS);
 {const f=Marks.add;Marks.add=function(x,z,o){if(o.tag==='leo')o.snap='ground';return f.call(this,x,z,o)}}
 /* Random events (events.js) wait while a story is on. */
 const busy=()=>!!K.fight||!!Miss.on||Room.on||K.open();
 return {busy,number,init,update,gifts,swing(){click=true},talk,Run,Room,lyle,race,party,staff,take,place,along,where,way,get nerve(){return nerve},set nerve(v){nerve=v},get gate(){return gate}}
})();
