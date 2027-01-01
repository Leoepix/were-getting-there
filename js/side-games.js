/* side-games.js: the Pulse arcade, Market Shift and McGillin's quizzo on the 1:1 map.

   The games are the first game's: the three cabinets with their four modes
   (pulse.js, philly.js), the kitchen (food.js) and the quizzo questions (Inn.QZ in
   landmarks85.js). The quizzo was a row of cards there. Here it is a minigame like
   the others, so that it pauses, works by touch and gives stars.

   Until their rooms are built they stand on the sidewalk outside. A room starts one
   with SideGames.play(id), or moves the whole stand indoors by giving the place a
   find: Quests.by.alequiz.find = () => ({x, y, z, a}).

   wide: how far to either side of the middle has to be free of walls.

   Places in quests.js of the kind `game`: pulse, marketshift, alequiz. Saved in
   Game.save.side: stars[id] 1 to 3, day of the last paid quizzo, sweep once all
   three cabinets are cleared. See docs/side-games.md. */
'use strict';
const SideGames=(()=>{
 const P=Game.P,S=()=>Game.save,XP={win:10,star:40},SWEEP=175,DAY=700,PRIZE=[0,25,50,100];
 const CABS=[['pulseEl','#55cfff'],['pulseBridge','#ffd351'],['pulseRiver','#ff78b9']],ids=[...CABS.map(c=>c[0]),'marketshift','alequiz'],MOST=ids.length*3;
 const WHERE={pulse:{ll:[39.94140,-75.14970],wide:1.5,n:'Pulse Rhythm Arcade',area:'South Street',c:'#242347',say:'Four modes, three cabinets, six tracks. Free play.'},
  marketshift:{ll:[39.9527,-75.1594],wide:1.5,n:'Reading Terminal kitchen',area:'Reading Terminal Market',c:'#315b4b',who:'Kitchen manager',say:'Three tickets, two burners, one of you. Apron’s on the hook.'},
  alequiz:{ll:[39.9500,-75.1624],wide:1.6,n:'McGillin’s quizzo',area:'Drury Street, Midtown Village',c:'#1f3a2c',who:'Quizzo host',say:'Pens down when I say pens down. Phones down now.'}};
 const FRESH=()=>({stars:{},day:-1,sweep:false});
 Ride.FIELDS.side=v=>({stars:Object.fromEntries(ids.filter(k=>v?.stars?.[k]>=1).map(k=>[k,Math.min(3,Math.round(v.stars[k]))])),day:Number.isInteger(v?.day)?v.day:-1,sweep:v?.sweep===true});
 const stars=id=>S().side.stars[id]||0,sum=()=>ids.reduce((a,k)=>a+stars(k),0),show=n=>'★'.repeat(n)+'☆'.repeat(3-n),cleared=()=>CABS.filter(c=>stars(c[0])).length;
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
 function play(id){
  if(MiniHost.on||UI.fading||FriendKit.open()||!ids.includes(id))return;
  const o=WHERE[id];round=true;if(o?.who)UI.say(o.who,o.say);
  Mini.run(id,o?o.n:`Pulse · ${cleared()} of 3 cleared`,st=>{UI.say();if(st)win(id,st);Ride.store()})
 }
 function win(id,n){
  const side=S().side,had=stars(id),more=Math.max(0,Math.min(3,n)-had),xp=(round?XP.win:0)+more*XP.star,q=CABS.some(c=>c[0]===id)?'pulse':id;
  if(more)side.stars[id]=had+more;if(xp)Skills.award(xp);
  const sweep=!side.sweep&&cleared()===3;if(sweep){side.sweep=true;Ride.earn(SWEEP,'',true);Snd.play('stamp');if(typeof Finds!=='undefined')Finds.earn('pulse',true)}
  if(S().track===q&&Quests.by[q].over())S().track=null;
  if(sweep)UI.toast('Clean sweep',`All three cabinets cleared. +$${SWEEP}, +${xp} XP and the Neon token, a keepsake for your bag`,5);
  else if(more)UI.toast(`${show(stars(id))} ${MGS[id].title}`,`+${xp} XP`,4);
  repaint()
 }
 /* ---- what stands there ---- */
 const name=(t,bg,x,y,z,w,h,ink)=>{const m=panel(signTex(t,{bg,ink,center:true,w:512,h:Math.round(512*h/w)}),w,h,.9);m.position.set(x,y,z);return m};
 const GAP=1.34;
 /* Three cabinets side by side. Each screen shows one of the modes, as they did in the arcade. */
 function arcade(){
  const g=new GB(),out=[],led={glow:1.35};
  CABS.forEach(([id,c],i)=>{
   const x=(i-1)*GAP,n=stars(id);
   g.bx(x,0,-.32,1.1,2.1,.5,'#111329');g.bx(x,0,0,1.02,.92,.34,'#303354');for(const s of[-1,1])g.bx(x+s*.56,0,-.16,.05,2.14,.56,c,{glow:1.6});
   g.box(x,1.42,-.06,.96,.74,.02,'#20203c');
   if(i===1){for(let j=0;j<15;j++)g.bx(x-.42+j*.06,1.1,-.045,.04,.06+.12*Math.sin(j*.7)**2,.012,'#ffd351',led);g.add('torusT',x-.32,1.5,-.04,.11,.11,.11,'#57f1d5',led);for(let j=0;j<4;j++)g.add('cyl',x-.12+j*.17,1.5,-.04,.055,.03,.055,j===1?'#55cfff':'#ff635e',{rx:Math.PI/2,glow:1.4})}
   else if(i===2){g.add('torusT',x,1.42,-.04,.27,.27,.17,'#57f1d5',led);for(let j=0;j<8;j++){const a=j*Math.PI/4;g.box(x+.27*Math.sin(a),1.42+.27*Math.cos(a),-.03,.09,.06,.02,j<2?'#ffd351':c,{rz:-a,glow:1.6})}}
   else for(let j=0;j<4;j++)g.box(x-.33+j*.22,1.16+(j*3)%5*.13,-.04,.16,.07,.02,LANEC[j],led);
   for(let j=0;j<4;j++)g.box(x-.33+j*.22,.95,.03,.17,.05,.13,LANEC[j],{glow:1});
   out.push(name(MGS[id].title.toUpperCase(),c,x,1.96,-.05,.98,.186,'#18152a'),name(n?show(n):'TARGET '+MGS[id].star[0]+'%','#18152a',x,.5,.18,.8,.152,c))
  });
  out.push(name('PULSE  /  RHYTHM ARCADE','#18152a',0,2.38,-.25,3.1,.44,'#55cfff'));for(const s of[-1,1])g.bx(s*1.3,2,-.32,.06,.5,.06,'#303354');
  out.push(g.mesh(MAT.vc));return{m:out,col:[2.03,.56]}
 }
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
 function pub(){
  const g=new GB(),out=[person(8311,'#2f5d46',-.1,-.2)];post('McGillin’s Quizzo',WHERE.alequiz.c,-1.3,out,g);
  // A tall table with two pints and the answer sheets, and the chalkboard.
  g.cyl(.95,0,-.1,.26,.04,'#22262b');g.cyl(.95,.04,-.1,.035,1.0,'#22262b');g.cyl(.95,1.04,-.1,.36,.045,'#7a4a2a');for(const [x,z] of[[.8,-.22],[1.12,0]]){g.cyl(x,1.085,z,.045,.14,'#d98a1e');g.cyl(x,1.225,z,.047,.025,'#fff6e0')}g.box(.98,1.09,-.22,.17,.008,.22,'#f7f2e2',{ry:.3});
  g.box(1.95,.66,-.16,.72,1.1,.05,'#8a5a2c',{rx:-.12});const s=panel(canvasTex(256,384,(c,w,h)=>{c.fillStyle='#1f2d27';c.fillRect(0,0,w,h);c.fillStyle='#f4f1e6';c.textAlign='center';['QUIZZO','5 questions','3 right $25','4 right $50','5 right $100'].forEach((t,i)=>{c.font=`800 ${i?36:60}px ${FONT}`;c.fillText(t,w/2,82+i*66)})}),.62,.94,.35);s.position.set(1.95,.67,-.125);s.rotation.x=-.12;out.push(s);
  out.push(g.mesh(MAT.vc));return{m:out}
 }
 /* New stars show on the cabinets the next time the stand is drawn. */
 function repaint(){const q=Quests.by.pulse;if(q?.g)Quests.hide(q)}
 const facing=()=>{const q=Quests.by.pulse,o=q.spot;if(!o)return 0;const u=(P.x-o.x)*Math.cos(o.a)-(P.z-o.z)*Math.sin(o.a);return clamp(Math.round(u/GAP)+1,0,2)};
 function init(){
  S().side??=FRESH();
  const put=(id,build,of)=>{const o=WHERE[id],[x,z]=CityScale.project(...o.ll);return Quests.add({id,kind:'game',n:o.n,area:o.area,say:o.say,x,z,wide:o.wide,build,act:'Play '+(MGS[id]?.title||o.n),
   over:()=>of.every(k=>stars(k)>=3),hint:()=>of.length>1?`${cleared()} of 3 cabinets cleared`:(stars(id)?show(stars(id))+' · ':'')+MGS[id].title,run:()=>play(id)})};
  const q=put('pulse',arcade,CABS.map(c=>c[0]));put('marketshift',kitchen,['marketshift']);put('alequiz',pub,['alequiz']);
  // The cabinet you stand in front of.
  Object.defineProperty(q,'act',{get:()=>'Play '+MGS[CABS[facing()][0]].title});q.run=()=>play(CABS[facing()][0]);
  if(typeof DevUI!=='undefined')DevUI.add('you',function(){return this.h('Arcade, kitchen and quizzo',sum()+' of '+MOST+' stars')
   +this.seg(ids.map(id=>this.b(MGS[id].title,async()=>{this.close();if(await Quests.go(CABS.some(c=>c[0]===id)?'pulse':id))play(id)})))
   +this.seg([this.b('+3 stars',()=>{const id=ids.find(k=>stars(k)<3);this.close();round=true;if(id)win(id,3)}),this.b('New quizzo day',()=>{S().side.day=-1;this.close()}),this.b('Clear stars',()=>{S().side=FRESH();repaint();this.draw()})])})
 }
 return {init,play,win,stars,sum,cleared,MOST,ids}
})();
