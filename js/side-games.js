/* side-games.js: the Pulse arcade, Market Shift and McGillin's quizzo on the 1:1 map.

   The games are the first game's: the three cabinets with their four modes
   (pulse.js, philly.js), the kitchen (food.js) and the quizzo questions (Inn.QZ in
   landmarks85.js). The quizzo was a row of cards there. Here it is a minigame like
   the others, so that it pauses, works by touch and gives stars.

   The cabinets and the quizzo are inside the Pulse arcade and McGillin's (bar-rooms.js).
   The kitchen is in Reading Terminal Market and on the sidewalk outside. A room starts a game with
   SideGames.play(id, done): done gets the stars, and false means it couldn't start. Or it moves the kitchen's stand
   indoors by giving the place a find: Quests.by.marketshift.find = () => ({x, y, z, a}).

   wide: how far to either side of the middle has to be free of walls.

   A place in quests.js of the kind `game`: marketshift. Saved in
   Game.save.side: stars[id] 1 to 3, day of the last paid quizzo, sweep once all
   three cabinets are cleared. See docs/side-games.md. */
'use strict';
const SideGames=(()=>{
 const P=Game.P,S=()=>Game.save,XP={win:10,star:40},SWEEP=175,DAY=700,PRIZE=[0,25,50,100];
 const CABS=['pulseEl','pulseBridge','pulseRiver'],ids=[...CABS,'marketshift','alequiz'],MOST=ids.length*3;
 const WHERE={marketshift:{ll:[39.9527,-75.1594],wide:1.5,n:'Reading Terminal kitchen',area:'Reading Terminal Market',c:'#315b4b',who:'Kitchen manager',say:'Three tickets, two burners, one of you. Apron’s on the hook.'},
  alequiz:{n:'McGillin’s quizzo',who:'Quizzo host',say:'Pens down when I say pens down. Phones down now.'}};
 const FRESH=()=>({stars:{},day:-1,sweep:false});
 Ride.FIELDS.side=v=>({stars:Object.fromEntries(ids.filter(k=>v?.stars?.[k]>=1).map(k=>[k,Math.min(3,Math.round(v.stars[k]))])),day:Number.isInteger(v?.day)?v.day:-1,sweep:v?.sweep===true});
 const stars=id=>S().side.stars[id]||0,sum=()=>ids.reduce((a,k)=>a+stars(k),0),show=n=>'★'.repeat(n)+'☆'.repeat(3-n),cleared=()=>CABS.filter(stars).length;
 /* ---- the quizzo ---- */
 const today=()=>Math.floor((S().stats.time||0)/DAY),BOX=i=>[330,392+i*98,860,84];let round=true;
 MGS.alequiz={
  title:'Quizzo at McGillin’s',street:1,how:['Five questions, three answers each. Click one or press <kbd>1</kbd>–<kbd>3</kbd>.','Three right wins $25, four $50, all five $100. One paid round a day.'],star:[3,4,5],goal:n=>n+' of 5 correct',fmt:n=>n+' / 5',
  init(s){s.q=shuffle(Inn.QZ).slice(0,5).map(([q,...a])=>({q,o:shuffle(a.map((t,i)=>[t,i===0]))}));s.i=0;s.p=-1;s.w=0},
  update(s,dt,I){
   if(s.w>0){if((s.w-=dt)<=0){if(s.i===4)s.over=.3;else{s.i++;s.p=-1}}return}
   if(s.p>=0)return;
   for(let i=0;i<3;i++)if(I.tap(String(i+1))||I.hit&&inR(I,...BOX(i)))s.p=i;
   if(s.p>=0){s.w=1.6;if(s.q[s.i].o[s.p][1]){s.score++;Snd.play('good')}else Snd.play('bad')}
  },
  draw(s,g){
   const q=s.q[s.i],t=s.t;
   g.fillStyle=grad(g,'#3a2416','#1a0f09');g.fillRect(-400,0,2080,VH);
   for(let i=0;i<20;i++)rr(g,-400+i*106,0,100,VH,0,i%2?'#4a2e1c55':'#2a180e55');
   // A string of lights, and the bar.
   for(let i=0;i<22;i++)disc(g,-380+i*96,30+Math.sin(i*1.3)*10,7,i%3?'#ffdf9a':'#ff9a5a');
   rr(g,-400,690,2080,40,0,'#6a3d20');
   // The host, with the microphone.
   const y=440+Math.sin(t*2)*4,talk=s.w<=0&&Math.sin(t*13)>0;
   rr(g,62,y+78,216,300,60,'#2f5d46');rr(g,148,y+70,44,40,12,'#c98d68');g.fillStyle='#d9a27c';g.beginPath();g.ellipse(170,y+10,64,78,0,0,TAU);g.fill();
   g.fillStyle='#33231a';g.beginPath();g.ellipse(170,y-44,68,38,0,Math.PI,TAU);g.fill();rr(g,118,y+34,104,46,22,'#33231a');g.fillStyle='#7a3a34';g.beginPath();g.ellipse(170,y+52,17,talk?9:3,0,0,TAU);g.fill();
   for(const u of[-1,1])disc(g,170+u*25,y+2,6,'#1b1410');rr(g,214,y+78,16,80,8,'#15171b');disc(g,222,y+72,17,'#8f979e');
   // The question, on the chalkboard.
   rr(g,318,76,884,292,12,'#8a5a2c');rr(g,332,90,856,264,6,'#1f2d27');
   tx(g,'QUESTION '+(s.i+1)+' OF 5',364,126,26,'#ffd98a');
   for(let i=0;i<5;i++)disc(g,1030+i*30,126,9,i<s.score?'#6fd08c':'#ffffff26');
   g.fillStyle='#f4f1e6';g.font='700 48px '+FONT;g.textAlign='left';wrapText(g,q.q,364,206,790,56);
   q.o.forEach(([a,ok],i)=>{const b=BOX(i),shown=s.p>=0;rr(g,...b,12,shown?ok?'#2c9c62':s.p===i?'#c8302a':'#3b2a1f':inR(Inp.mini,...b)?'#7a5230':'#5a3b24');tx(g,i+1,b[0]+40,b[1]+43,32,'#ffffff90','center');tx(g,a,b[0]+84,b[1]+43,36,'#fff')})
  },
  hud:s=>s.score+' right',
  payout(s,n){if(S().side.day===today()){round=false;return'You had your paid round today. This one was for the table.'}S().side.day=today();Ride.earn(PRIZE[n],'',true);return`+$${PRIZE[n]}. Your team was called Quizteama Aguilera. Everybody’s was.`}
 };
 MGS.marketshift.street=1;
 /* ---- playing ---- */
 function play(id,done){
  if(MiniHost.on||UI.fading||FriendKit.open()||!ids.includes(id))return false;
  const o=WHERE[id];round=true;if(o?.who)UI.say(o.who,o.say);
  Mini.run(id,o?o.n:`Pulse · ${cleared()} of 3 cleared`,st=>{UI.say();if(st)win(id,st);Ride.store();done?.(st)});return true
 }
 function win(id,n){
  const side=S().side,had=stars(id),more=Math.max(0,Math.min(3,n)-had),xp=(round?XP.win:0)+more*XP.star;
  if(more)side.stars[id]=had+more;if(xp)Skills.award(xp);
  const sweep=!side.sweep&&cleared()===3;if(sweep){side.sweep=true;Ride.earn(SWEEP,'',true);Snd.play('stamp');if(typeof Finds!=='undefined')Finds.earn('pulse',true)}
  if(S().track===id&&Quests.by[id]?.over())S().track=null;
  if(sweep)UI.toast('Clean sweep',`All three cabinets cleared. +$${SWEEP}, +${xp} XP and the Neon token, a keepsake for your bag`,5);
  else if(more)UI.toast(`${show(stars(id))} ${MGS[id].title}`,`+${xp} XP`,4)
 }
 /* ---- what stands there ---- */
 function person(seed,shirt,x,z){const p=kitPerson({seed,plain:1,shirt});p.position.set(x,0,z);return p}
 function post(t,c,x,out,g){g.cyl(x,0,-.15,.04,2.3,'#3a3f45');const s=panel(CityJobs.sign({n:t,c}),1.5,.56,.5,{double:true});s.position.set(x,2.1,-.1);out.push(s)}
 function kitchen(){
  const g=new GB(),out=[person(8123,'#f4f0e6',-.1,-.25)];post('Market Shift',WHERE.marketshift.c,-1.3,out,g);
  // A prep board and the two burners.
  g.bx(1.35,0,-.1,1.9,.86,.62,'#9aa4ab');g.box(1.35,.89,-.1,1.96,.05,.68,'#c4cacf');g.box(.72,.93,-.1,.46,.03,.36,'#c98d50');for(let i=0;i<4;i++)g.sph(.58+i*.09,.98,-.14+(i%2)*.1,.045,['#c8302a','#7cbf4a','#f2b632','#c8302a'][i]);
  for(const x of[1.32,1.9]){g.cyl(x,.915,-.1,.2,.03,'#22262b');g.cyl(x,.945,-.1,.17,.035,'#ff7a2a',{glow:1.2});g.cyl(x,.98,-.1,.18,.09,'#3b424b');g.box(x,1.05,.2,.04,.03,.3,'#15171b')}
  g.cyl(1.32,1.04,-.1,.14,.04,'#8a4a24');g.cyl(1.9,1.04,-.1,.14,.04,'#e8c23a');
  g.box(1.35,1.72,-.34,1.7,.03,.03,'#8d979f');for(const u of[-.84,.84])g.cyl(1.35+u,.9,-.34,.018,.82,'#8d979f');for(let i=0;i<3;i++)g.box(.85+i*.5,1.58,-.32,.24,.28,.012,'#f7f2e2');
  out.push(g.mesh(MAT.vc));return{m:out}
 }
 function init(){
  S().side??=FRESH();
  const o=WHERE.marketshift,[x,z]=CityScale.project(...o.ll);
  Quests.add({id:'marketshift',kind:'game',n:o.n,area:o.area,say:o.say,x,z,wide:o.wide,build:kitchen,act:'Play '+MGS.marketshift.title,
   over:()=>stars('marketshift')>=3,hint:()=>(stars('marketshift')?show(stars('marketshift'))+' · ':'')+MGS.marketshift.title,run:()=>play('marketshift')});
  if(typeof DevUI!=='undefined')DevUI.add('you',function(){return this.h('Arcade, kitchen and quizzo',sum()+' of '+MOST+' stars')
   +this.seg(ids.map(id=>this.b(MGS[id].title,async()=>{this.close();if(id!=='marketshift'){SideRoom.drop();const k=id==='alequiz'?'ale':'pulse';await Quests.go('in-'+k);await Indoors.begin(k);play(id)}else if(await Quests.go(id))play(id)})))
   +this.seg([this.b('+3 stars',()=>{const id=ids.find(k=>stars(k)<3);this.close();round=true;if(id)win(id,3)}),this.b('New quizzo day',()=>{S().side.day=-1;this.close()}),this.b('Clear stars',()=>{S().side=FRESH();this.draw()})])})
 }
 return {init,play,win,stars,sum,cleared,MOST,ids}
})();
