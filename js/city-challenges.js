/* city-challenges.js: the 200 city challenges on the 1:1 map.

   The ten games with twenty levels each are the first game's (city-games.js),
   and Mini.run plays them through mini-host.js. Here is where each stands, what
   stands there and what a star is worth. The addresses are challenge-places.js,
   picked by raw/rig/challenge-places.cjs: 100 in Philadelphia, 100 past the
   city line, each game at the kind of address it is about.

   Each is a place in quests.js of the kind `challenge`, a gold G on the maps.
   Saved in Game.save.challenges: id -> 1 to 3 stars. See docs/city-games.md. */
'use strict';
const CityChallenges=(()=>{
 const P=Game.P,S=()=>Game.save.challenges,XP={win:5,star:15},L=CityGames.defs,MOST=L.length*3,GOLD='#ffc21a',by=Object.fromEntries(L.map(d=>[d.id,d]));
 const clean=v=>Object.fromEntries(L.filter(d=>v?.[d.id]>=1).map(d=>[d.id,Math.min(3,Math.round(v[d.id]))]));
 Ride.FIELDS.challenges=clean;
 Quests.KIND.challenge=['City challenge',GOLD,'G'];
 const stars=id=>S()[id]||0,sum=(f=()=>true)=>L.reduce((a,d)=>a+(f(d)?stars(d.id):0),0),show=n=>'★'.repeat(n)+'☆'.repeat(3-n);
 /* ---- playing ---- */
 function play(id){
  if(MiniHost.on||UI.fading||FriendKit.open())return;const q=Quests.by[id];
  Mini.run(id,q.area,st=>{if(st)win(id,st);Ride.store()})
 }
 function win(id,n){
  const had=stars(id),more=Math.max(0,Math.min(3,n)-had),xp=XP.win+more*XP.star;
  if(more){S()[id]=had+more;if(Game.save.track===id)Game.save.track=null}
  Skills.award(xp);
  if(more)UI.toast(`${show(stars(id))} ${MGS[id].title}`,sum()===MOST?'That was the last one. All 200, three stars each.':`${sum()} of ${MOST} challenge stars. +${xp} XP`,4)
 }
 /* ---- what stands there: a gold ring, a sign, who runs it and a few things ---- */
 const fam=CityGames.families.map(f=>f.key);
 const cone=(g,x,z)=>{g.box(x,.02,z,.34,.04,.34,'#2a2d31');g.cone(x,.04,z,.13,.52,'#ff6a14');g.cyl(x,.24,z,.085,.07,'#f4f2ec')};
 const table=(g,c,w=1.3)=>{g.box(1,.76,-.15,w,.05,.56,c);for(const u of[-1,1])g.bx(1+u*(w/2-.08),0,-.15,.05,.74,.46,'#8a9298')};
 const SET={
  checkout(g){table(g,'#a5713f');g.bx(.68,.785,-.15,.34,.2,.3,'#3b424b');g.box(.68,1.02,-.24,.3,.14,.04,'#9fe0c0');['#c8302a','#2f6fd0','#ffd23f','#3aa06a'].forEach((c,i)=>g.bx(1.05+i*.15,.785,-.2+(i%2)*.14,.11,.2+(i*5%3)*.05,.11,c))},
  memory(g,add){for(const u of[-1,1])g.rod(V3(1+u*.34,0,-.1),V3(1+u*.12,1.5,-.3),.025,'#8a5a2c');['#e19854','#63c5ad','#5a94ef','#c18de4'].forEach((c,i)=>g.box(.78+i%2*.44,.82+(i>>1)*.44,-.16,.42,.42,.04,c));add('q_bucket',1.65,0,-.1)},
  timing(g){table(g,'#5b6a72');g.box(1,.83,-.15,1.15,.09,.07,'#9aa4ab');g.box(1,.9,-.15,1.15,.03,.12,'#b8c0c5');g.cyl(.62,.785,.02,.09,.12,'#f26a1b');g.bx(1.45,.785,.02,.3,.15,.18,'#c8302a')},
  catch(g){table(g,'#c98d50');[['#c8302a',.68],['#7cbf4a',1.02],['#f2b632',1.36]].forEach(([c,x])=>{g.bx(x,.785,-.15,.31,.13,.42,'#8a5a2c');for(let i=0;i<6;i++)g.sph(x-.09+i%3*.09,.94,-.26+(i>>1)*.1,.055,c)})},
  sort(g){['#3a78c8','#3aa06a','#9aa4ab','#8a5a2c'].forEach((c,i)=>{const x=.5+i*.42;g.bx(x,0,-.2,.36,.72,.4,c);g.bx(x,.72,-.2,.38,.06,.43,'#22262b');g.box(x,.76,.02,.2,.03,.02,'#0c0e12')})},
  grid(g){for(const u of[-1,1])g.cyl(1+u*.6,0,-.2,.03,1.6,'#3a3f45');g.box(1,1.2,-.2,1.3,.8,.05,'#1d3038');for(let i=0;i<5;i++)for(let j=0;j<3;j++){const on=[0,5,6,11,12,13,14].includes(j*5+i);g.box(.54+i*.23,1.43-j*.23,-.165,.19,.19,.02,on?'#e7bf65':'#4b6570')}},
  slalom(g){cone(g,.75,-.05);cone(g,1.25,-.35);cone(g,1.75,-.05)},
  collect(g,add){g.bx(.8,0,-.15,.46,.6,.42,'#3f7f52');g.sph(1.35,.24,-.15,.26,'#22262b');g.cyl(1.35,.46,-.15,.05,.12,'#22262b');g.rod(V3(1.68,0,-.05),V3(1.78,1.15,-.25),.02,'#c8ced2')},
  target(g){for(const u of[-1,1])g.rod(V3(1.05+u*.42,0,-.05),V3(1.05+u*.1,1.5,-.3),.028,'#8a5a2c');[['#f4f2ec',.46],['#c8302a',.35],['#f4f2ec',.24],['#ffc21a',.12]].forEach(([c,r],i)=>g.add('cyl24',1.05,1.1,-.19+i*.02,r,.05,r,c,{rx:Math.PI/2}))},
  parking(g){g.cyl(1.1,0,-.2,.035,2.1,'#8a9298');g.box(1.1,1.85,-.16,.5,.5,.04,'#2456a8');g.box(1.02,1.85,-.135,.07,.34,.02,'#fff');g.box(1.12,1.98,-.135,.15,.07,.02,'#fff');g.box(1.12,1.83,-.135,.15,.07,.02,'#fff');g.box(1.19,1.905,-.135,.06,.16,.02,'#fff');cone(g,.65,0);cone(g,1.6,0)}
 };
 function build(d,n){return()=>{
  const g=new GB(),M=new Merge(),out=[];let any=0;
  g.add('cyl24',0,.02,.75,.62,.05,.62,GOLD,{glow:1.2});g.add('cyl24',0,.035,.75,.46,.05,.46,'#26313d');
  const p=kitPerson({seed:7100+n*13,plain:1});p.position.set(0,0,-.15);out.push(p);
  g.cyl(-1.1,0,-.15,.04,2.3,'#3a3f45');const s=panel(CityJobs.sign({n:d.f.titles[d.level],c:d.f.color}),1.5,.56,.5,{double:true});s.position.set(-1.1,2.1,-.1);out.push(s);
  SET[d.f.key](g,(k,x,y,z)=>{M.add(k,x,y,z,1,1,1,x,propCol);any=1});out.push(g.mesh(MAT.vc));if(any)out.push(M.mesh(MAT.vc));return{m:out}
 }}
 function init(){
  Game.save.challenges??={};
  L.forEach((d,n)=>{
   const a=CHALLENGE_PLACES[n];if(!a)return;const [x,z,street,area]=a,t=d.D.title;d.D.street=1;
   Quests.add({id:d.id,kind:'challenge',n:t,area:`${street}, ${area}`,say:t,x,z,act:'Play '+t,build:build(d,n),over:()=>stars(d.id)>=3,hint:()=>(stars(d.id)?show(stars(d.id))+' · ':'')+'Level '+(d.level+1)+' of 20',run:()=>play(d.id)})
  });
  if(typeof DevUI!=='undefined')DevUI.add('you',function(){return this.h('City challenges',sum()+' of '+MOST+' stars')
   +this.seg(CityGames.families.map(f=>this.b(f.name,async()=>{this.close();const d=L.filter(d=>d.f===f&&stars(d.id)<3).map(d=>[Math.hypot(Quests.by[d.id].x-P.x,Quests.by[d.id].z-P.z),d]).sort((a,b)=>a[0]-b[0])[0]?.[1];if(d&&await Quests.go(d.id))play(d.id)})))
   +this.seg([this.b('+3 stars',()=>{const d=L.find(d=>stars(d.id)<3);this.close();if(d)win(d.id,3)}),this.b('Clear stars',()=>{Game.save.challenges={};this.draw()})])})
 }
 return {init,play,win,stars,sum,MOST,by}
})();
