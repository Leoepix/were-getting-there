/* hood-games.js: the fourteen neighborhood minigames on the 1:1 map.

   The games (games6.js, games7.js, climb.js, lastload.js), who runs them and their words
   (VENUES in six.js) and the prizes (LADDER) are the first game's. Mini.run plays
   them through mini-host.js. Here is where each one stands in the real city, what
   stands there, and what the stars are worth.

   Most are somebody on the sidewalk with a sign and a few things. Five have the
   room for the whole set of the first game, on open ground picked by measuring:
   the orchard (two games), the climbing wall, the Swarthmore field, the rowing dock and the bocce
   court. Last Load has its shop front on a real wall on Frankford Avenue.

   Each is a place in quests.js of the kind `game`. Saved in Game.save.hood:
   stars[id] 1 to 3, prizes [the star counts already paid]. See docs/hood-games.md. */
'use strict';
const HoodGames=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,XP={win:10,star:40},ids=VENUES.map(v=>v.id),by=Object.fromEntries(VENUES.map(v=>[v.id,v]));
 /* ll: the nearest free sidewalk is used. at [x, z, which way it faces]: exactly there. set: the first game's whole set.
    stand: where that one stands in the set, if not where they used to. lift: [x, z, half width, half depth] of what needs a level base. props: [model, x, z, size, turn] beside the one who runs it. area: in place of the first game's. */
 const SPOT={
  mow:{ll:[39.9805,-75.3110],c:'#4f8a3a',props:[['y_mower',.9,-.15,1,.6],['y_flam',1.8,-.3],['y_gnome',2.2,.05,.8]]},
  leaf:{ll:[39.9195,-75.3935],c:'#c8641e',props:[['y_leafpile',1.2,-.2,.9],['y_jack',2.1,.05,1],['y_ghost',-2.2,-.3,.9,.4]]},
  paper:{ll:[39.9290,-75.3300],c:'#e8e2d0',props:[['y_kbike',1.9,-.15,1.3,1.3]],extra(g){for(let i=0;i<5;i++)g.bx(.75+i%2*.42,i>1?.3*(i>>1):0,-.2,.4,.28,.34,'#efe9d8')}},
  bowl:{ll:[39.9560,-75.2960],c:'#d1306c',props:[['y_pin',.9,-.2,3.4],['y_pin',1.45,-.3,2.6],['y_pin',1.9,-.15,2]]},
  pinball:{ll:[39.9612,-75.2602],area:'69th Street, Upper Darby',c:'#4a2f7a',props:[['y_pinball',1,-.4],['y_arcade',2.1,-.35]]},
  maze:{at:[-21076,7556,Math.PI],c:'#8a5a2a',set:1,lift:[[10.4,-19,3.7,5],[14,-11.6,1.2,1.2],[-6,-7.2]]},
  launch:{on:'maze',c:'#e2701a'},
  keeper:{at:[-16297,5861,0],c:'#2f6fd0',set:1},
  haggle:{ll:[39.9360,-75.2740],c:'#c8302a',props:[['y_recl',-2.3,-.25,.9,.3],['y_board',2.5,-.3,.9]],extra(g){
   g.box(1.15,.74,-.15,1.7,.05,.6,'#f2efe6');for(const u of[-.75,.75])g.bx(1.15+u,0,-.15,.05,.74,.5,'#8a9298');
   ['#c8302a','#2f6fd0','#ffd23f','#3aa06a','#d94f91','#7a4a2a'].forEach((c,i)=>g.bx(.5+i*.26,.765,-.15+(i%2-.5)*.24,.16,.14+(i*7%5)*.05,.16,c))}},
  row:{at:[-2210,-1924,2.36],area:'Boathouse Row, Kelly Drive',c:'#1c3a6a',set:1,stand:[-2.6,1],lift:[[0,-4.5,6.3,4.3]]},
  bocce:{at:[-788,4066,Math.PI/2],c:'#3f6b34',set:1,lift:[[1.2,-10,2.18,9.18]]},
  park:{ll:[39.92126,-75.1655],c:'#93403a',props:[['y_barrel',1.9,-.15]],extra(g){g.bx(1,0,-.2,.5,.42,.5,'#3aa06a');g.box(1,.7,-.42,.5,.55,.05,'#3aa06a');g.cone(2.5,0,-.1,.2,.6,'#ff6a14')}},
  climb:{at:[-15186.4,8965.4,-.97],area:'Fairview Road, Crum Lynne',c:'#2f6f8f',set:1,lift:[[-2,-5.6,4.5,1.6],[4.9,-10.6,3.5,4],[6.6,-3.4,1,.5],[-6.2,-2]]},
  lastload:{at:[7250.6,-7719.65,Math.atan2(-.657,-.754)],c:'#105258',area:'Frankford Avenue',front:1}
 };
 /* ---- what is saved ---- */
 Ride.FIELDS.hood=v=>({stars:Object.fromEntries(ids.filter(k=>v?.stars?.[k]>=1).map(k=>[k,Math.min(3,Math.round(v.stars[k]))])),prizes:LADDER.map(l=>l[0]).filter(n=>Array.isArray(v?.prizes)&&v.prizes.includes(n))});
 Ride.FIELDS.nightRewards=v=>({rave:!!v?.rave,laundry:!!v?.laundry});
 const stars=id=>S().hood.stars[id]||0,sum=()=>ids.reduce((a,k)=>a+stars(k),0),MOST=ids.length*3,show=n=>'★'.repeat(n)+'☆'.repeat(3-n);
 /* ---- playing ---- */
 function play(id){
  if(MiniHost.on||UI.fading||K.open())return;const v=by[id];
  UI.say(v.who,v.line.replace(/[“”]/g,''));
  Mini.run(id,v.n,st=>{UI.say();if(st)win(id,st);Ride.store()})
 }
 function win(id,n){
  const had=stars(id),more=Math.max(0,Math.min(3,n)-had),xp=XP.win+more*XP.star;if(more)S().hood.stars[id]=had+more;if(more&&S().track===id)S().track=null;
  Skills.award(xp);label();if(id==='lastload'){GunPerks.apply();Hero.heal()}
  const won=LADDER.filter(l=>sum()>=l[0]&&!S().hood.prizes.includes(l[0]));
  if(more)UI.toast(`${show(stars(id))} ${MGS[id].title}`,`${sum()} of ${MOST} neighborhood stars. +${xp} XP`,4);
  if(won.length){for(const l of won){S().hood.prizes.push(l[0]);PRIZE[l[0]].get?.()}Snd.play('stamp');Ride.store();prizes(won)}
 }
 /* ---- prizes ---- */
 const PRIZE={
  4:{n:'Gas money',d:'$150, in an envelope.',get:()=>Ride.earn(150,'',true)},
  9:{d:'Yours to keep.',car:['scoot','#7fc8b8']},
  15:{d:'It goes in your place once you have one.'},
  21:{d:'Yours to keep.',car:['cart','#4c8a5a']},
  28:{d:'$800, and a machine you can play from here.',get:()=>Ride.earn(800,'',true),play:'pinball'},
  36:{d:'Yours to keep. People will look.',car:['roadster','#e8b020']}
 };
 function bring(n){
  const pause=$('pause');if(pause?.open)pause.close();
  if(!K.onStreet()||Driver.on){UI.toast('Not from here','Stand on a street first.',2.6);return}
  const [m,c]=PRIZE[n].car;if(Driver.call(m,c))Driver.last=m
 }
 function prizes(won){
  const have=S().hood.prizes,title=won?.length?`${won.at(-1)[0]} stars!`:'Neighborhood stars';
  const row=([n,t])=>`<tr><td>${n}★</td><td>${have.includes(n)?'<b>'+esc(PRIZE[n].n||t)+'</b><br><small>'+esc(PRIZE[n].d)+'</small>':esc(PRIZE[n].n||t)}</td><td>${have.includes(n)?'✓':''}</td></tr>`;
  const cars=LADDER.filter(l=>have.includes(l[0])&&PRIZE[l[0]].car);
  K.card(`<h2>${title}</h2><p>${won?.length?'From all of us in the suburbs, and three guys on Wolf Street.':`${sum()} of ${MOST}. Fourteen games around the neighborhoods, three stars each.`}</p><table class="medals prizes">${LADDER.map(row).join('')}</table>`,
   [[won?.length?'Nice':'Close',null],...cars.map(l=>['Bring the '+MOTORS[PRIZE[l[0]].car[0]].s,()=>bring(l[0])]),...(have.includes(28)?[['Play pinball',()=>{const p=$('pause');if(p?.open)p.close();K.box.close();play('pinball')}]]:[])],true)
 }
 let button,section;
 const label=()=>{if(!button)return;const n=sum();if(n){button.textContent=`Neighborhood stars · ${n} of ${MOST}`;if(!button.isConnected)section.append(button)}else button.remove()};
 /* ---- what stands there ---- */
 const person=v=>kitPerson({seed:v.seed,plain:1,body:v.body});
 function sign(id,x,z,out){
  const g=new GB(),t={n:MGS[id].title,c:SPOT[id].c};g.cyl(x,0,z,.04,2.3,'#3a3f45');const s=panel(CityJobs.sign(t),1.5,.56,.5,{double:true});s.position.set(x,2.1,z+.05);out.push(s,g.mesh(MAT.vc))
 }
 const add=(M,m,x,y,z,s=1,ry=0,col)=>{const a=Array.isArray(s)?s:[s,s,s];M.add(m,x,y,z,a[0],a[1],a[2],ry,col||propCol)};
 function corner(id){
  const v=by[id],o=SPOT[id],out=[],g=new GB(),M=new Merge();
  if(v.who&&!o.front){const p=person(v);p.position.z=-.1;out.push(p)}
  sign(id,-1.15,-.15,out);o.extra?.(g);for(const [m,x,z,s,ry] of o.props||[])add(M,m,x,0,z,s,ry);
  out.push(g.mesh(MAT.vc));if(o.props)out.push(M.mesh(MAT.vc));return{m:out}
 }
 /* The first game's set, every piece put on the ground under it. Its own lawn is left out, the real one is there. */
 function scene(id,q){
  const v=by[id],o=SPOT[id],[ax,az]=o.stand||v.at,c=Math.cos(q.spot.a),s=Math.sin(q.spot.a),G=new T3.Group(),g=new GB(),M=new Merge();
  const h=(x,z)=>{const u=x-ax,w=z-az,y=Rebuild.surface(q.spot.x+u*c+w*s,q.spot.z-u*s+w*c);return Number.isFinite(y)?y-q.spot.y:0};
  // Something wide stands on the highest ground under it, so that nothing sinks in.
  const base=(o.lift||[[0,-(v.d/2)]]).map(([x,z,w=1,d=1])=>{let y=-9;for(const i of[-w,0,w])for(const j of[-d,0,d])y=Math.max(y,h(x+i,z+j));return[x,z,y,w,d]}),lift=(x,z)=>base.reduce((a,b)=>Math.hypot(b[0]-x,b[1]-z)<Math.hypot(a[0]-x,a[1]-z)?b:a)[2];
  const put=g.add;g.add=function(t,x,y,z,w,k,d,...r){if(t==='box'&&w>12&&k<.1)return this;return put.call(this,t,x,y+lift(x,z),z,w,k,d,...r)};
  const rod=g.rod;g.rod=function(a,b,...r){const y=lift(a.x,a.z);a.y+=y;b.y+=y;return rod.call(this,a,b,...r)};
  v.draw((m,x,y,z,k,ry,col)=>add(M,m,x,y+h(x,z),z,k,ry,col),g,G);
  for(const m of G.children)m.position.y+=lift(m.position.x,m.position.z);
  for(const [x,z,y,w,d] of base)if(w>1)put.call(g,'box',x,y-.49,z,w*2,1,d*2,'#6b655c')
  G.add(g.mesh(MAT.vc));const mm=M.mesh(MAT.vc);if(mm)G.add(mm);G.position.set(-ax,0,-az);
  const p=person(v),out=[G,p];if(!/maze|row/.test(id))sign(id,-1.15,-.15,out);
  return{m:out,cols:(v.cols||[]).filter(Array.isArray).map(([x,z,w,d])=>{const u=x-ax,k=z-az;return{x:q.spot.x+u*c+k*s,z:q.spot.z-u*s+k*c,w,d,a:q.spot.a,y:lift(x,z)}})}
 }
 /* Last Load: the lit shop front, flat against the building behind the spot. */
 function front(){
  // It asks the first game's ground how high it stands, which isn't here. The spot's own height counts.
  const out=[],v=by.lastload,n=PLACES.length,old=groundY;let F;groundY=()=>0;try{F=v.front()}finally{groundY=old;PLACES.length=n}F.G.removeFromParent();F.G.position.set(0,0,-1.19);F.G.rotation.y=0;out.push(F.G);return{m:out}
 }
 function init(el){
  section=el;S().hood??=Ride.FIELDS.hood();S().nightRewards??=Ride.FIELDS.nightRewards();
  // Dead Air isn't in this city, so nobody is sent looking for the other half of that prize.
  if(!S().guest){const p=NightRewards.preview;NightRewards.preview=k=>p(k).replace(/ Beat both .*$/,'')}
  const M=by.maze.at,L=by.launch.at,O=SPOT.maze.at,c=Math.cos(O[2]),s=Math.sin(O[2]),u=L[0]-M[0],w=L[1]-M[1];SPOT.launch.at=[O[0]+u*c+w*s,O[1]-u*s+w*c,O[2]];
  for(const id of ids){
   const v=by[id],o=SPOT[id];if(!o)continue;const [x,z]=o.at||CityScale.project(...o.ll);
   Quests.add({id,kind:'game',n:v.n,area:o.area||v.hood,say:MGS[id].title,x,z,...(o.at?{wild:o.at[2]||1}:{}),act:'Play '+MGS[id].title,
    build:q=>o.set?scene(id,q):o.front?front():corner(id),over:()=>stars(id)>=3,hint:()=>(stars(id)?show(stars(id))+' · ':'')+'Play '+MGS[id].title,run:()=>play(id)})
  }
  button=document.createElement('button');button.onclick=()=>prizes();label();
  if(typeof DevUI!=='undefined')DevUI.add('you',function(){return this.h('Neighborhood games',sum()+' of '+MOST+' stars')
   +this.seg(ids.map(id=>this.b(MGS[id].title,async()=>{this.close();if(await Quests.go(id))play(id)})))
   +this.seg([this.b('+3 stars',()=>{const id=ids.find(k=>stars(k)<3);this.close();if(id)win(id,3)}),this.b('Prizes',()=>{this.close();prizes()}),this.b('Clear stars',()=>{S().hood={stars:{},prizes:[]};label()})])})
 }
 return {init,play,win,stars,sum,prizes,bring,SPOT,MOST}
})();
