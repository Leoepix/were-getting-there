/* bar-rooms.js: six places to go inside on the 1:1 map, built with indoors.js:
   McGillin's Olde Ale House, Ralph's Italian Restaurant, Dalessandro's Steaks, the
   Velvet Room, the Pulse arcade and the Switchback Apartments.

   The first three are real, stand in their real buildings and have the size of those
   buildings. What is known about their rooms is in SOURCES.md; the rest of the furniture
   is a guess. The other three are the first game's own inventions.
   The tasks, words and pay are the first game's (landmarks85.js, philly.js). The quizzo
   and the three cabinets are side-games.js. See docs/bar-rooms.md.

   A room's own frame: the door is at 0,0, the room goes toward -z, one unit is a metre. */
'use strict';
const BarRooms=(()=>{
 const E90=Math.PI/2,BRASS='#c9a24a',CREAM='#f4ecd8',IRON='#23262b',GLASS='#cfe0e4';
 const done=B=>!!s85().inn[B.I.k]?.sig;

 /* ---------- furniture ---------- */
 const tx=(B,k)=>B.tex?B.tex(k):B.g;
 /* draw in a frame of its own: x, y, z and a turn */
 const at=(B,x,y,z,a,f)=>{const g=B.g,o=g.base;g.base=new T3.Matrix4().makeRotationY(a).setPosition(x,y,z);f(g);g.base=o};
 /* a skin on the four walls, clear of the front door (w wide, h high) */
 function skin(B,k,x0,x1,z1,y0,y1,c,w=2.7,h=3.45,t=.03){
  const g=tx(B,k),y=(y0+y1)/2,H=y1-y0,d=-z1;g.box(x0+t/2,y,z1/2,t,H,d,c);g.box(x1-t/2,y,z1/2,t,H,d,c);g.box((x0+x1)/2,y,z1+t/2,x1-x0,H,t,c);
  if(y0<h){const q=Math.min(y1,h);for(const [a,b] of [[x0,-w/2],[w/2,x1]])g.box((a+b)/2,(y0+q)/2,-t/2,b-a,q-y0,t,c);if(y1>q)g.box((x0+x1)/2,(q+y1)/2,-t/2,x1-x0,y1-q,t,c)}
  else g.box((x0+x1)/2,y,-t/2,x1-x0,H,t,c)
 }
 /* panelled wood along a wall, from (x0,z0) to (x1,z1), facing n = [nx,nz] */
 function panels(B,x0,z0,x1,z1,n,y,h,c,c2=shade(c,.82)){
  const g=B.g,l=Math.hypot(x1-x0,z1-z0),a=Math.atan2(n[0],n[1]),m=Math.max(1,Math.round(l/.8)),w=l/m;
  at(B,(x0+x1)/2,y,(z0+z1)/2,a,g=>{g.bx(0,0,.045,l,h,.03,c2);g.bx(0,h-.05,.07,l,.07,.1,c);g.bx(0,0,.065,l,.16,.05,c);
   for(let i=0;i<=m;i++)g.bx(-l/2+i*w,.1,.068,.1,h-.15,.03,c);g.box(0,h-.14,.068,l,.12,.03,c);for(let i=0;i<m;i++)g.box(-l/2+(i+.5)*w,h*.48,.064,w-.3,h*.52,.02,shade(c,.94))})
 }
 // The wood surface is brown already, so a full tint on top comes out orange.
 const pale=c=>'#'+C(c).lerp(C('#8c8782'),.5).getHexString();
 const wood=(B,x0,z0,x1,z1,y,c,k='wood')=>tx(B,k).box((x0+x1)/2,y+.002,(z0+z1)/2,x1-x0,.01,z1-z0,pale(c));
 function chair(B,x,z,a,c='#5a3420',seat='#7a2a22',y=0){
  at(B,x,y,z,a,g=>{for(const u of[-1,1]){g.rod(V3(u*.19,0,.19),V3(u*.17,.44,.16),.018,c);g.rod(V3(u*.2,0,-.2),V3(u*.18,.92,-.19),.018,c);g.rod(V3(u*.18,.2,.17),V3(u*.185,.2,-.19),.01,c)}
   g.box(0,.455,0,.42,.04,.42,c);g.box(0,.485,0,.38,.03,.38,seat);g.box(0,.9,-.19,.4,.09,.03,c);g.box(0,.68,-.19,.36,.05,.025,c);for(const u of[-.1,0,.1])g.rod(V3(u,.48,-.19),V3(u,.88,-.19),.009,c)});
  B.hit(x,z,.2,.2,0,{low:1,y0:y,y1:y+.9})
 }
 function stool(B,x,z,c='#7a2a22',m=IRON,y=0){const g=B.g;g.cyl(x,y,z,.18,.025,m);g.cyl(x,y,z,.028,.68,m);g.add('torusT',x,y+.27,z,.14,.14,.14,m,{rx:E90});g.cyl(x,y+.68,z,.185,.07,c);g.cyl(x,y+.665,z,.19,.02,'#b9bec4');B.hit(x,z,.16,.16,0,{low:1,y0:y,y1:y+.75})}
 const glass=(B,x,y,z,c='#d99a2b')=>{const g=B.g;g.cyl(x,y,z,.035,.12,c,{glow:.1});g.cyl(x,y+.12,z,.036,.022,'#fff6e0',{glow:.15})};
 const plate=(B,x,y,z,food,r=.13)=>{const g=B.g;g.cyl(x,y,z,r,.012,'#f6f3ea');g.cyl(x,y+.01,z,r*.72,.006,'#e6e1d4');if(food)g.sph(x,y+.02,z,r*.55,food,{sy:.38})};
 const bottle=(g,x,y,z,c,h=.28)=>{g.cyl(x,y,z,.035,h*.68,c);g.cyl(x,y+h*.66,z,.014,h*.34,c)};
 const SPIRIT=['#2f5a34','#8a4a1c','#d9c79a','#6a1f1c','#c98a2c','#2a4a6a','#e8e4d8','#3a2418'];
 /* a back bar along x: cupboards, mirror, three shelves of bottles, a cornice. Faces +z */
 function backbar(B,x,z,a,l,h,c,y=0){
  at(B,x,y,z,a,g=>{g.bx(0,0,.25,l,.92,.48,c);g.bx(0,.92,.27,l+.06,.05,.56,shade(c,1.25));const n=Math.round(l/.7);for(let i=0;i<n;i++){const u=-l/2+(i+.5)*l/n;g.box(u,.48,.495,l/n-.08,.72,.02,shade(c,1.12));g.sph(u+l/n*.32,.55,.52,.018,BRASS)}
   g.box(0,(h+.97)/2,.03,l,h-.97,.05,shade(c,.8));g.box(0,(h+1.05)/2,.06,l-.3,h-1.25,.02,'#8ea3a8',{glow:.18});
   const m=Math.max(2,Math.round(l/2.2));for(let i=0;i<=m;i++)g.bx(-l/2+i*l/m*(1-.14/l)+.07,.97,.14,.13,h-1.1,.22,c);g.box(0,h-.06,.16,l+.1,.16,.34,c);g.box(0,h+.05,.18,l+.2,.07,.42,shade(c,1.2));
   for(const [j,q] of[1.0,1.38,1.76].entries()){if(j)g.box(0,q-.02,.17,l-.2,.03,.2,shade(c,1.15));if(q+.35>h-.1)break;for(let i=0;i<(l-.4)/.11;i++){const r=hash2(i*7+j*31,l*10|0);if(r<.08)continue;bottle(g,-l/2+.22+i*.11,q,.17+(r-.5)*.05,SPIRIT[(r*97|0)%8],.25+r*.07)}}
   g.box(0,h-.2,.14,l-.4,.02,.04,'#ffd9a0',{glow:1.6})});
  const s=Math.sin(a),k=Math.cos(a);B.hit(x+s*.25,z+k*.25,l/2,.27,a,{y0:y,y1:y+h})
 }
 /* a bar counter along x with its rail and taps, customers on the +z side */
 function bar(B,x,z,a,l,c,top='#8a5430',y=0){
  at(B,x,y,z,a,g=>{g.bx(0,0,0,l,1.02,.5,shade(c,.85));const n=Math.round(l/.9);for(let i=0;i<n;i++){const u=-l/2+(i+.5)*l/n;g.box(u,.56,.262,l/n-.16,.66,.02,c);g.box(u,.56,.276,l/n-.34,.46,.015,shade(c,1.16))}g.bx(0,0,.26,l,.14,.04,shade(c,.7));
   g.box(0,1.06,.06,l+.08,.07,.76,top);g.add('cyl6',0,1.08,.44,.035,l+.08,.035,shade(top,1.15),{rz:E90});g.add('cyl6',0,.2,.42,.022,l-.1,.022,BRASS,{rz:E90});for(let i=0;i<=n;i++)g.box(-l/2+i*l/n*.99+.02,.2,.34,.03,.03,.16,BRASS)});
  B.hit(x+Math.sin(a)*.08,z+Math.cos(a)*.08,l/2+.04,.38,a,{low:1,y0:y,y1:y+1.12})
 }
 const pendant=(B,x,y,z,top,c='#1f3a2c',k=15,w='#ffd9a0')=>{const g=B.g;g.cyl(x,y+.2,z,.012,top-y-.2,IRON);g.cyl(x,top-.04,z,.06,.04,BRASS);g.cone(x,y+.03,z,.2,.2,c);g.cyl(x,y+.01,z,.2,.03,c);g.sph(x,y+.02,z,.07,'#fff0cc',{glow:3});B.light(x,y-.1,z,k,w)};
 const globe=(B,x,y,z,top,k=15,w='#ffe2b4')=>{const g=B.g;g.cyl(x,y+.14,z,.014,top-y-.14,BRASS);g.cyl(x,top-.05,z,.09,.05,BRASS);g.cyl(x,y+.13,z,.07,.05,BRASS);g.sph(x,y,z,.16,'#fff2d8',{glow:2.2});B.light(x,y-.2,z,k,w)};
 /* a window with the daylight or the street at night behind it. Faces a */
 function windowed(B,x,y,z,a,w,h,frame='#e8e0cc',blind=0){
  const t=canvasTex(128,128,(g,W,H)=>{const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#b9d4e6');q.addColorStop(.5,'#dfe9ea');q.addColorStop(1,'#a9a69c');g.fillStyle=q;g.fillRect(0,0,W,H);for(let i=0;i<5;i++){g.fillStyle=['#a5654e','#8f5646','#b57a5c','#9a8a78','#7f4f42'][(i+(x*3|0)+20)%5];const u=i*W/5;g.fillRect(u,H*(.34+.08*hash2(i,x*9|0)),W/5,H*.5);g.fillStyle='#55636c';for(const v of[.46,.62])g.fillRect(u+6,H*v,W/5-12,H*.09)}g.fillStyle='#8b8b88';g.fillRect(0,H*.84,W,H*.16)});
  const p=panel(t,w,h,.75-.55*(U.night.value||0));p.position.set(x+Math.sin(a)*.04,y,z+Math.cos(a)*.04);p.rotation.y=a;B.G.add(p);
  at(B,x,y,z,a,g=>{for(const u of[-1,1]){g.box(u*(w/2+.05),0,.06,.11,h+.2,.1,frame);g.box(0,u*(h/2+.05),.06,w+.2,.11,.1,frame)}g.box(0,0,.07,w,.04,.04,frame);g.box(0,0,.07,.04,h,.04,frame);g.box(0,-h/2-.12,.12,w+.3,.05,.2,frame);if(blind)for(let i=0;i<h*.4/.07;i++)g.box(0,h/2-.05-i*.07,.1,w,.045,.03,'#eee6d2',{rx:.5})})
 }
 const frames=(B,x,y,z,a,w,h,draw,c='#2a1c14')=>{const p=panel(canvasTex(128,Math.round(128*h/w),draw),w,h,.3);p.position.set(x+Math.sin(a)*.045,y,z+Math.cos(a)*.045);p.rotation.y=a;B.G.add(p);at(B,x,y,z,a,g=>{for(const u of[-1,1]){g.box(u*(w/2+.02),0,.03,.05,h+.09,.05,c);g.box(0,u*(h/2+.02),.03,w+.09,.05,.05,c)}})};
 const coats=(B,x,z,a,y=0)=>at(B,x,y,z,a,g=>{g.box(0,1.75,.04,1.4,.1,.03,'#4a2e1a');for(let i=0;i<5;i++){g.box(-.56+i*.28,1.74,.1,.02,.02,.1,BRASS);if(i%2===0){g.box(-.56+i*.28,1.35,.12,.3,.75,.12,['#24344c','#5a4231','#3f4a3a'][i/2])}}});
 const heat=(B,x,z,a,l=1,y=0)=>{at(B,x,y,z,a,g=>{for(let i=0;i<l/.09;i++)g.box(-l/2+.045+i*.09,.4,.14,.065,.66,.14,'#d5cfc0');g.box(0,.1,.14,l,.05,.1,'#c5bfae')});B.hit(x+Math.sin(a)*.14,z+Math.cos(a)*.14,l/2,.1,a,{low:1,y0:y,y1:y+.75})};
 const sitters=(B,L,o={})=>{for(const [x,z,a,y] of L)B.npc(x,z,a,{pose:'sit',ghost:1,up:.02,y:y||0,...o})};
 const tin=(B,x0,z0,x1,z1,y,c)=>{const g=B.g,s=.62;g.box((x0+x1)/2,y-.012,(z0+z1)/2,x1-x0,.02,z1-z0,c);for(let x=x0;x<=x1;x+=s)g.box(x,y-.03,(z0+z1)/2,.035,.03,z1-z0,shade(c,.9));for(let z=z0;z<=z1;z+=s)g.box((x0+x1)/2,y-.03,z,x1-x0,.03,.035,shade(c,.9))};

 /* ================= McGillin's: two floors, 1310 Drury Street ================= */
 function ale(B){
  const g=B.g,I=B.I,dk='#4c3427',X=6.2,Z=-13.2,UP=3.85,H=7.3;
  B.shell(-X,X,Z,H,'#d8b988',{trim:dk,top:'#6e5138',door:1.7,dh_:2.5});
  skin(B,'plaster',-X,X,Z,1.45,UP-.2,'#d2bd98',2.1,2.7);skin(B,'plaster',-X,X,Z,UP,H,'#c3ab88',2.1,2.7);
  // Pa McGillin laid ceramic tile because the boots wore the wood out
  B.floor(-X,Z,X,0,0,'#8a4a34');for(let i=0;i<41;i++)for(let j=0;j<44;j++)if((i+j)%2)g.quad([-X+i*.3,.004,-j*.3],[-X+i*.3+.3,.004,-j*.3],[-X+i*.3+.3,.004,-j*.3-.3],[-X+i*.3,.004,-j*.3-.3],(i%4===1&&j%4===0)?'#35513f':'#c9a577');
  B.floor(-X,-11.9,X,0,UP,'#6b4426');B.floor(-X,Z,-.6,-11.9,UP,'#6b4426');B.floor(4.6,Z,X,-11.9,UP,'#6b4426');wood(B,-X,-11.9,X,0,UP,'#8a5a36');wood(B,-X,Z,-.6,-11.9,UP,'#8a5a36');wood(B,4.6,Z,X,-11.9,UP,'#8a5a36');
  B.stairs(-.6,Z,4.6,-11.9,0,UP,'x','#5f3a22');B.rail(-.6,-11.84,4.5,-11.84,UP,dk,dk);B.rail(-.66,Z,-.66,-11.9,UP,dk,dk);
  for(let i=0;i<5;i++)g.box(0,UP-.34,-1.3-i*2.5,X*2,.28,.24,dk);
  const ring=(y,h)=>{panels(B,-X,Z,-X,0,[1,0],y,h,dk);panels(B,X,0,X,Z,[-1,0],y,h,dk);if(y<1)panels(B,-X,Z,-.7,Z,[0,1],y,h,dk);else panels(B,-X,Z,-.7,Z,[0,1],y,h,dk);for(const s of[-1,1])panels(B,s*1.1,0,s*X,0,[0,-1],y,h,dk)};ring(0,1.45);ring(UP,1);
  // the long bar down the left
  backbar(B,-X+.08,-4.2,E90,5,2.75,dk);backbar(B,-X+.08,-9.3,E90,5,2.75,dk);bar(B,-4.05,-6.7,E90,8.8,'#6b3a20');for(let i=0;i<8;i++)stool(B,-3.1,-3-i*1.05,'#6a2a22');
  for(const z of[-5,-8.4]){B.m('i_taps',-4.05,1.1,z,E90,1,null,0);for(let i=0;i<5;i++)glass(B,-3.85,1.1,z-.9-i*.11)}
  // two bells behind the bar: a ship's and a cow's
  at(B,-5.5,2.45,-6.75,E90,g=>{g.box(0,.28,-.1,.06,.06,.5,IRON);g.sph(0,.05,.1,.13,BRASS,{sy:1.1});g.cyl(0,-.12,.1,.16,.06,BRASS);g.box(.5,.05,.1,.16,.22,.12,'#8a7a5a')});
  // long tables in the middle
  for(const z of[-4,-8.7]){tx(B,'wood').box(1.15,.755,z,.95,.06,3.5,pale('#7a4a2c'));for(const e of[-1,1]){g.bx(1.15,0,z+e*1.45,.1,.72,.1,dk);g.bx(1.15,0,z+e*1.45,.7,.07,.12,dk)}g.box(1.15,.35,z,.06,.1,2.9,dk);B.hit(1.15,z,.48,1.75,0,{low:1,y0:0,y1:.8});for(let i=0;i<4;i++)for(const s of[-1,1])chair(B,1.15+s*.72,z-1.25+i*.83,-s*E90,dk,'#7a4a2c');for(const [x,d,f] of[[.95,-1.2],[1.4,.4],[.9,1.2]])glass(B,x,.785,z+d);plate(B,1.35,.785,z-.5,'#a5581e');plate(B,.95,.785,z+.45,'#c98a2c')}
  // booths and the fire on the right
  for(const z of[-2.3,-5.05,-7.8]){B.m('i_booth',X-.82,0,z,0,1,wood85('#6b4426','#7a2a22'),[.78,1.3]);glass(B,5.1,.77,z+.1);pendant(B,X-.95,2.05,z,UP-.2,'#1f3a2c',9)}
  {const b=tx(B,'brick');b.bx(X-.25,0,-10.5,.5,UP-.2,1.9,'#c9bcb2');g.box(X-.51,.62,-10.5,.03,.9,1.1,'#15110f');g.box(X-.6,1.35,-10.5,.45,.1,2.1,dk);for(let i=0;i<3;i++)g.add('cyl6',X-.55,.28+i*.07,-10.5+(i-1)*.1,.06,.8,.06,'#3a2416',{rx:E90});for(let i=0;i<7;i++)g.cone(X-.56,.3,-10.9+i*.13,.05,.2+.14*(i%3),['#ff8a2a','#ffc04a'][i%2],{glow:3});g.box(X-.68,.02,-10.5,.5,.05,1.5,'#4a4540');B.hit(X-.35,-10.5,.45,1.05);B.light(X-1.2,.9,-10.5,12,'#ff9a4a')}
  // signs of stores that are gone
  [['STRAWBRIDGE & CLOTHIER','#23456e',-2.3,2.5],['LIT BROTHERS','#2f5d46',-5.05,2.2],['F. W. WOOLWORTH CO.','#a3231f',-7.8,2.4]].forEach(([t,c,z,w])=>B.sign(t,X-.1,2.72,z,-E90,w,.48,{bg:c,ink:CREAM,glow:.35}));
  B.sign('WANAMAKER’S',-3.4,2.9,Z+.1,0,2.5,.5,{bg:'#17171a',ink:'#e8c76a',glow:.35});B.sign('GIMBELS',3.7,3.15,-.08,Math.PI,2.4,.46,{bg:'#8d1f22',ink:CREAM,glow:.35});B.sign('LE BEC-FIN',-3.7,3.15,-.08,Math.PI,2,.42,{bg:'#3a2c4a',ink:'#e8d8a8',glow:.35});
  // the first sign: a carved arm that rings a bell
  at(B,-1.5,3.05,Z+.12,0,g=>{g.rod(V3(-.35,-.1,.06),V3(.05,.06,.08),.06,'#8a5a34');g.rod(V3(.05,.06,.08),V3(.35,-.02,.1),.05,'#caa078');g.sph(.4,-.04,.1,.07,'#caa078');g.rod(V3(.4,-.02,.1),V3(.4,-.16,.1),.02,BRASS);g.cone(.4,-.32,.1,.12,.18,BRASS)});
  // a license for every year since 1871
  for(let i=0;i<9;i++)for(let j=0;j<2;j++)frames(B,-5.85+i*.48,1.85+j*.52,Z+.03,0,.34,.42,(c,w,h)=>{c.fillStyle='#efe3c2';c.fillRect(0,0,w,h);c.strokeStyle='#6a5a3a';c.strokeRect(6,6,w-12,h-12);c.fillStyle='#3a2c1a';c.textAlign='center';c.font='700 16px serif';c.fillText('LICENSE',w/2,32);c.font='700 30px serif';c.fillText(String(1871+(i*2+j)*9),w/2,78);for(let k=0;k<5;k++)c.fillRect(22,96+k*9,w-44-(k%2)*16,2)});
  for(const s of[-1,1])windowed(B,s*3.7,1.95,-.05,Math.PI,2.3,1.25,dk);coats(B,5.5,-.06,Math.PI);
  for(const [x,z] of[[-2.1,-3.2],[-2.1,-6.7],[-2.1,-10.4],[1.15,-4],[1.15,-8.7],[1.1,-1.3]])pendant(B,x,2.55,z,UP-.2,'#1f3a2c',15,'#ffcf8a');
  for(let i=0;i<40;i++)g.sph(-X+.1+i*.31,UP-.48+Math.sin(i*.9)*.05,-3.95,.035,['#ff5a4a','#ffd23f','#5cc88a','#5aa8ff'][i%4],{glow:3.5});
  B.npc(-4.95,-6,E90,{shirt:'#22262e',ghost:1});B.npc(-4.95,-9.6,E90,{shirt:'#22262e',ghost:1,seed:5});
  const order=()=>I.menu('The bar','What’ll it be?',[['House lager and a shot',7,35,'The citywide special. It’s a unit of currency here.'],['Wings, a dozen',14,60,'The bones go in the bowl. The bowl fills up.'],['Mile high meatloaf',17,80,'It’s not a mile. It’s a good few inches.'],['Ginger ale',3,15,'Nobody asked why. Good bar.'],['A round for the bar',60,100,'They sang. Somebody knew your name by the end.',()=>{Snd.play('bell');Snd.play('crowd');Hero.heal();UI.toast('A round for the bar','Both bells rang. You are, briefly, the mayor.',4)}]]);
  for(const z of[-5.5,-8.9])B.use(-3.2,z,1.5,'Order at the bar',order);
  const host=B.npc(3.1,-10.9,-.5,{shirt:'#2f5d46'},'Quizzo host',['Pens down when I say pens down. Phones down now.'],()=>{I.play('alequiz','Quizzo night',st=>{if(st&&!done(B))I.sig('Quizzo night','Your team was called Quizteama Aguilera. Everybody’s was.',50)});return 1});
  B.sign('QUIZZO TONIGHT',2.3,2.6,-11.72,0,2.1,.42,{bg:'#1f3a2c',ink:'#f2d88a',glow:.5});g.cyl(2.2,0,-10.7,.03,1.15,IRON);g.cyl(2.2,0,-10.7,.16,.03,IRON);g.sph(2.2,1.2,-10.7,.05,'#3a3f45');
  B.plaque('ale',2.35,-1.15,Math.PI,'The Bell in Hand','Catherine and William McGillin opened it in 1860 as the Bell in Hand. Everybody called it McGillin’s, and in time it gave in. They raised thirteen children upstairs. William died in 1901 and Catherine, “Ma,” ran the place until 1937, with a list of people who weren’t allowed back in.');
  B.plaque('signs',-2.45,Z+.75,0,'The signs','Signs from Philadelphia businesses that aren’t there any more: Wanamaker’s, Gimbels, Lit Brothers, Strawbridge’s, Woolworth’s, Le Bec-Fin. And every liquor license since 1871. If you want to know what used to be somewhere, stand in here and turn around slowly.');
  sitters(B,[[1.87,-3.58,-E90],[.43,-4.42,E90],[1.87,-8.28,-E90],[.43,-9.95,E90],[5.4,-3.2,0],[5.5,-4.1,Math.PI],[5.3,-8.7,0]]);B.crowd([[-2.35,-4.3,-1.3],[-2.3,-7.6,-1.9]]);B.walker([[-1.6,-1.9,3],[-1.5,-11,4],[3.5,-10,1],[3.4,-2,2]],{shirt:'#1f3a2c'});
  // ---- upstairs, where the tea was not tea ----
  tin(B,-X,Z,X,0,H-.02,'#8a7458');backbar(B,-X+.08,-4.6,E90,4.4,2.5,'#3f2a1e',UP);bar(B,-4.25,-4.6,E90,4.2,'#4a2e1e','#7a4a2c',UP);for(let i=0;i<4;i++)stool(B,-3.3,-3.2-i*.95,'#2f4a3a',IRON,UP);B.npc(-5.05,-4.4,E90,{shirt:'#5a2230',ghost:1,y:UP,seed:3});
  B.use(-3.4,-4.1,1.4,'Order upstairs',()=>I.menu('Upstairs','“Tea?”',[['A pot of “tea”',6,30,'It came in a teapot. It was not tea. That’s the tradition.'],['Oysters on crackers',13,55,'There was an oyster house next door, until the bar ate it.'],['Ice cream, one scoop',5,30,'What Ma sold downstairs while it was against the law to sell the other thing.']]),{y:UP});
  g.bx(3.9,UP,-1.3,3.8,.24,2.2,'#4a2e1a');B.hit(3.9,-1.3,1.9,1.1,0,{low:1,y0:UP,y1:UP+.5});B.sign('KARAOKE',3.9,UP+2.55,-.1,Math.PI,2.2,.5,{bg:'#3a1430',ink:'#ff9ac0',glow:1.1});g.cyl(3.4,UP+.24,-1.6,.018,1.3,IRON);g.sph(3.4,UP+1.56,-1.6,.045,'#3a3f45');for(const x of[2.3,5.5])g.bx(x,UP+.24,-.55,.45,1,.35,'#17181b');B.npc(3.4,-1.25,Math.PI,{pose:'cheer',ghost:1,y:UP+.24,seed:8});B.light(3.9,UP+2.4,-1.8,16,'#ff9ac0');
  for(const [x,z] of[[-.4,-3.4],[2,-4.6],[4.6,-5],[-.4,-6.6],[2.2,-7.8],[4.7,-8.2],[-2.9,-9.6]]){g.cyl(x,UP,z,.22,.03,IRON);g.cyl(x,UP,z,.04,.72,IRON);g.cyl(x,UP+.72,z,.38,.04,'#6b4426',{hi:1});B.hit(x,z,.34,.34,0,{low:1,y0:UP,y1:UP+.8});for(const a of[.6,2.7,4.8])chair(B,x+Math.sin(a)*.68,z+Math.cos(a)*.68,a+Math.PI,dk,'#2f4a3a',UP);g.cyl(x,UP+.76,z,.04,.07,'#ffcf7a',{glow:2})}
  for(const s of[-1,1])windowed(B,s*3.4-(s>0?2.2:0),UP+1.75,-.05,Math.PI,1.2,1.6,dk);for(const [x,z] of[[-2,-3],[1.5,-6.2],[4,-9.2],[-3,-9.8]])globe(B,x,UP+2.35,z,H,14,'#ffcf96');
  B.plaque('tea',-4.7,Z+.75,0,'Tea upstairs','During Prohibition the bar downstairs sold food and ice cream. Upstairs, people were served tea. It was a popular tea. In 1971 a fire that began in the kitchen on this floor burned the two floors above it. Downstairs opened again.',{y:UP});
  B.crowd([[1.2,-3,0,'cheer'],[2.9,-3.6,.2]],{y:UP})
 }

 /* ================= Ralph's: 760 South 9th Street, five metres wide and very deep ================= */
 function ralphs(B){
  const g=B.g,I=B.I,X=2.55,Z=-26,K=-18,UP=3.7,H=7,dk='#5e2f20',w='#ecd9ac';
  B.shell(-X,X,Z,H,w,{trim:dk,top:'#efe4cc',door:1.3,dh_:2.4});skin(B,'plaster',-X,X,K,1.2,UP-.2,'#e4d5b2',1.7,2.6);skin(B,'plaster',-X,X,K,UP,H,'#dccdb6',1.7,2.6);
  // the mosaic floor a century of feet has polished
  B.floor(-X,K,X,0,0,'#d9d0ba');{const s=.17,n=Math.floor(X*2/s),m=Math.floor(-K/s);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const e=Math.min(i,n-1-i,j,m-1-j),u=Math.abs(i-(n-1)/2),v=Math.abs(j%14-7),c=e===2?'#7a2a24':e===3||e===1?'#2f4a42':u+v<2.6?'#8a3028':Math.abs(u+v-6)<.6?'#35544a':hash2(i,j)>.5?'#e6dcc4':'#d8cdb2',x=-X+i*s,z=-j*s;g.quad([x+.006,.004,z-.006],[x+s-.006,.004,z-.006],[x+s-.006,.004,z-s+.006],[x+.006,.004,z-s+.006],c)}}
  B.floor(-X,Z,X,K,0,'#b0543e',['#a04a36',.3]);B.floor(-X,-11,X,0,UP,'#7a4a2c');B.floor(-1.45,-16.6,X,-11,UP,'#7a4a2c');B.floor(-X,K,X,-16.6,UP,'#7a4a2c');for(const q of[[-X,-11,X,0],[-1.45,-16.6,X,-11],[-X,K,X,-16.6]])wood(B,...q,UP,'#9a6238','herringbone');
  B.stairs(-X,-16.6,-1.45,-11,UP,0,'z',dk);B.rail(-1.4,-16.6,-1.4,-11,UP,BRASS,dk);B.rail(-X,-10.95,-1.45,-10.95,UP,BRASS,dk);B.wall(-1.47,-16.6,-1.4,-13.2,UP-.2,w);
  B.wallx(-X,X,K-.1,.2,UP,w,[[1.4,1,2.2]],{trim:dk});B.wall(-X,K-.2,X,K,H-UP,w,{y:UP});
  for(const s of[-1,1]){panels(B,s*X,s<0?-10.9:0,s*X,s<0?0:K,[-s,0],0,1.2,dk);panels(B,s*X,s<0?K:0,s*X,s<0?0:K,[-s,0],UP,1,dk);panels(B,s*.9,0,s*X,0,[0,-1],0,1.2,dk)}
  tin(B,-X,K,X,0,H-.02,'#efe6d0');tin(B,-X,-10.9,X,0,UP-.2,'#efe6d0');tin(B,-1.4,K,X,-10.9,UP-.2,'#efe6d0');
  const table=(x,z,y=0,food)=>{g.bx(x,y,z,.1,.72,.1,IRON);g.bx(x,y,z,.44,.04,.44,IRON);g.box(x,y+.745,z,.86,.03,.86,'#fbf8ef');for(const e of[-1,1]){g.box(x+e*.43,y+.62,z,.012,.26,.87,'#f1ecdf');g.box(x,y+.62,z+e*.43,.87,.26,.012,'#f1ecdf')}B.hit(x,z,.42,.42,0,{low:1,y0:y,y1:y+.78});for(const e of[-1,1]){chair(B,x,z+e*.74,e<0?0:Math.PI,dk,'#7a2a22',y);plate(B,x,y+.762,z+e*.24,food?['#b8321f','#d9b04a','#c9782c'][(z*3|0)%3+2&3]||'#b8321f':0);g.box(x-.18,y+.766,z+e*.24,.012,.006,.17,'#c9ccce');g.box(x+.18,y+.766,z+e*.24,.012,.006,.17,'#c9ccce')}g.cyl(x+.28,y+.76,z,.018,.1,'#f6f2e8');g.cyl(x-.28,y+.76,z,.035,.05,'#7a1f22',{glow:.3});bottle(g,x-.3,y+.76,z+.12,'#2f4a2c',.26)};
  const T=[[-2.05,-2.9],[-2.05,-5.5],[-2.05,-8.1],[2.05,-2.9],[2.05,-5.5],[2.05,-8.1],[2.05,-10.7],[2.05,-13.3]];T.forEach(([x,z],i)=>table(x,z,0,i%3));
  // the small bar by the kitchen, and the host's stand
  backbar(B,X-.06,-16.2,-E90,2.2,2.5,dk);
  at(B,-1.7,0,-1.1,.35,g=>{g.bx(0,0,0,.5,1.05,.4,dk);g.box(0,1.08,.03,.58,.05,.48,'#7a4a2c',{rx:.2});g.box(0,1.13,.03,.34,.02,.28,CREAM,{rx:.2})});B.hit(-1.7,-1.1,.28,.24,.35,{low:1,y0:0,y1:1.1});
  // the family on the walls
  for(let i=0;i<7;i++)for(const s of[-1,1]){if(s<0&&i>4)continue;const z=-1.9-i*1.95,n=i*2+(s>0);frames(B,s*(X-.03),1.95+(n%3)*.12,z,-s*E90,.5+.12*(n%2),.62,(c,w,h)=>{c.fillStyle=['#8a7a62','#6f6658','#a08a68'][n%3];c.fillRect(0,0,w,h);c.fillStyle='#4a4238';const m=1+n%4;for(let k=0;k<m;k++){const u=w*(k+.5)/m;c.beginPath();c.arc(u,h*.42,w*.3/Math.sqrt(m)/1.6,0,TAU);c.fill();c.fillRect(u-w*.16/Math.sqrt(m)*1.3,h*.56,w*.42/Math.sqrt(m),h*.44)}c.strokeStyle='#e8dcc0';c.lineWidth=12;c.strokeRect(0,0,w,h)},'#b08d3a')}
  for(const s of[-1,1])windowed(B,s*1.72,1.75,-.05,Math.PI,1.1,1.5,dk);for(const z of[-2.9,-7,-11.2,-15.2])globe(B,z<-10?.5:0,2.6,z,UP-.2,14,'#ffd69a');
  // the kitchen, through the swing door
  {const t=tx(B,'tile');for(const s of[-1,1])t.box(s*(X-.02),1.1,(Z+K)/2,.03,2.2,K-Z-.2,'#f2efe4');t.box(0,1.1,Z+.02,X*2,2.2,.03,'#f2efe4')}B.ceil(-X,Z,X,K-.2,UP-.2,'#e8e4d6');
  B.m('i_grill',-.9,0,Z+.6,0,1.05);for(let i=0;i<4;i++){g.cyl(-1.8+i*.5,.88,Z+.55,.17,.2+.06*(i%2),'#b9bec4');g.cyl(-1.8+i*.5,1.02+.06*(i%2),Z+.55,.15,.04,'#a82a1c')}
  B.m('fur_fridge',2.05,0,Z+.5,0,1,furCol('#c9ced4','#c9ced4','#9aa0a6','fridge'));tx(B,'wood').box(-.7,.9,-21.9,2.2,.08,1,pale('#caa070'));g.bx(-.7,0,-21.9,2,.86,.8,'#8d9399');B.hit(-.7,-21.9,1.1,.5,0,{low:1,y0:0,y1:.95});for(let i=0;i<14;i++)g.sph(-1.6+i%7*.13,.97,-21.75-(i>6?.14:0),.045,'#8a4a2c');for(let i=0;i<4;i++)g.sph(-.4+i*.14,.98,-22.1,.06,'#c8321f');plate(B,.1,.94,-21.7,'#b8321f',.15);
  for(let i=0;i<5;i++)g.cyl(-1.9+i*.35,1.85,-22-.2*(i%2),.1,.18,'#a8682c');g.box(-1.2,2.1,-22.1,1.8,.03,.03,IRON);for(const z of[-20.5,-23.8])B.light(0,3,z,26,'#fff4e0');g.box(0,3.42,-22,1.4,.05,.3,'#fffaf0',{glow:2});
  B.npc(-.7,-22.75,0,{shirt:CREAM,ghost:1,body:'f',hat:'none',hair:'#8b8b8b'},'Somebody’s grandmother',['Gravy’s been on since six. Don’t touch the gravy.','You’re too thin. Sit. Who let you in my kitchen?','There’s no recipe. There’s me.']);
  B.npc(1,-24.9,Math.PI,{shirt:CREAM,ghost:1,hat:'none'});
  // three courses at a table
  const L=[[['Mussels, red',16,40,'You used all the bread. They brought more bread.'],['Roasted peppers and sharp provolone',13,35,'You can hear the provolone.'],['Escarole soup',9,35,'Somebody’s aunt nodded from across the room.']],[['Spaghetti and meatballs',19,80,'Gravy, not sauce. You knew that.'],['Chicken parm',23,90,'It’s the size of a hubcap.'],['Sausage and peppers',22,90,'From the shop two doors down. Everything here is.']],[['Cannoli',7,40,'Filled when you ordered it. That’s the whole secret.'],['Espresso and a wedge of lemon peel',4,25,'You may never sleep again.']]];
  const seat=()=>{const S=I.st,c=S.c||0;I.menu(['To start','And then','You have room'][c],['They put bread down before you sat down.','The plate needed two hands.','It wasn’t a question.'][c],L[c].map(q=>[...q,()=>{S.c=c+1;UI.toast(q[0],q[3],3);if(S.c>=3){S.c=0;Hero.heal();setTimeout(()=>I.on&&I.k==='ralphs'&&I.sig('Three courses','You had to be helped up. It’s an honor here.',110),1600)}else{I.task=`<b>Ralph’s</b>: ${['','the main course','dessert'][S.c]}. Sit back down.`;I.tell()}}]))};
  B.use(-1.3,-5.5,1.1,'Sit down and order',seat);B.use(1.3,-8.1,1.1,'Sit down and order',seat);B.use(1.3,-2.9,1.1,'Sit down and order',seat);
  B.plaque('ralphs',-X+.03,-9.75,E90,'Ralph’s','Francesco and Catherine Dispigno opened it in 1900 at 9th and Montrose, and later bought a boarding house down the street, which is where you’re standing. It is named for their son. The family still runs it, which makes it the oldest Italian restaurant in the country in the hands of the family that started it. In the Depression they sold spaghetti and meatballs at the front door for five cents a bowl.',{wall:1});
  B.walker([[.3,-16.9,4],[.2,-9.5,2],[-.1,-4.2,3],[.1,-12]],{shirt:'#f4f0e6',pants:'#1a1a1c'});B.npc(-.75,-1.4,Math.PI*.9,{shirt:'#f4f0e6',pants:'#1a1a1c'},'Waiter',['You want the gravy. I’m not asking, I’m reading your face.','That table? That table’s been reserved since 1974. They’ll be here.','Upstairs there’s a christening. Down here there’s peace.']);
  sitters(B,[[-2.05,-3.64,0],[2.05,-4.76,Math.PI],[2.05,-6.24,0],[-2.05,-8.84,0],[-2.05,-7.36,Math.PI],[2.05,-14.04,0],[2.05,-12.56,Math.PI]]);
  // ---- upstairs: the christening ----
  const y=UP;tx(B,'wood').box(0,y+.74,-5.6,1,.04,6,pale('#fbf8ef'));for(const e of[-1,1])g.box(e*.5,y+.6,-5.6,.012,.3,6,'#f1ecdf');for(const z of[-3,-5.6,-8.2])g.bx(0,y,z,.5,.7,.1,dk);B.hit(0,-5.6,.5,3,0,{low:1,y0:y,y1:y+.8});for(let i=0;i<7;i++)for(const s of[-1,1]){const z=-3-i*.87;chair(B,s*.85,z,-s*E90,dk,'#7a2a22',y);plate(B,s*.28,y+.76,z,(i+s)%3?'#b8321f':'#d9b04a')}
  for(let i=0;i<4;i++){bottle(g,(i%2-.5)*.3,y+.76,-3.4-i*1.3,'#5a1c20',.3);g.cyl(0,y+.76,-4-i*1.2,.09,.08,'#f6f2e8');g.sph(0,y+.88,-4-i*1.2,.1,'#e7b6c4')}
  g.cyl(1.9,y,-12.6,.34,.72,'#fbf8ef',{hi:1});for(let i=0;i<3;i++)g.cyl(1.9,y+.72+i*.15,-12.6,.26-i*.07,.15,i%2?'#f6dfe4':'#fffdf6',{hi:1});g.sph(1.9,y+1.22,-12.6,.05,'#e7b6c4');B.hit(1.9,-12.6,.34,.34,0,{low:1,y0:y,y1:y+1.1});
  B.sign('AUGURI',0,y+2.5,-.1,Math.PI,2,.45,{bg:'#f6efe0',ink:'#b88a3a',glow:.4});for(let i=0;i<20;i++)g.sph(-2.4+i*.25,y+2.9+Math.sin(i*.55)*.1,-.35,.09,['#f6dfe4','#fffdf6','#e8cf90'][i%3]);for(const s of[-1,1])windowed(B,s*1.3,y+1.6,-.05,Math.PI,.9,1.4,dk);
  sitters(B,[[-.85,-3,E90,y],[.85,-3.87,-E90,y],[-.85,-4.74,E90,y],[.85,-5.61,-E90,y],[-.85,-7.35,E90,y],[.85,-8.22,-E90,y]]);B.npc(-1.6,-9.6,.5,{y,body:'f',shirt:'#8a3b9c'},'Godmother',['Three hours old at the last one of these. This one’s already running for council.','Eat. There’s cake. There’s always been cake.']);B.crowd([[1.8,-10.4,-2.2],[1.2,-11.6,2.4]],{y});
  B.use(1.9,-11.95,1.2,'Have some cake',()=>{if(!once85('cake')){UI.say('Godmother','One slice, hon. There’s cousins.');return}Snd.play('eat');Hero.heal(Game.save.hp+40);UI.toast('Christening cake','Somebody pinched your cheek. +40 Health.',3)},{y});
  for(const z of[-3.2,-8,-13.6])globe(B,z<-11?.6:0,y+2.5,z,H,14,'#ffdcae')
 }

 /* ================= Dalessandro's: Henry and Wendover, a narrow room with a counter ================= */
 function dal(B){
  const g=B.g,I=B.I,X0=-3.4,X1=2.7,Z=-11,H=3.1,red='#9c2226',steel='#c3c8cd';
  B.shell(X0,X1,Z,H,'#efe9da',{trim:red,top:'#f2eee2',door:1.3,dh_:2.3});skin(B,'tile',X0,X1,Z,0,1.3,'#f6f2e6',1.7,2.6);for(const [x,a] of[[X0,1],[X1,-1]])g.box(x+a*.05,1.33,Z/2,.05,.08,-Z,red);
  B.floor(X0,Z,X1,0,0,'#e6dfcd',['#9c3a34',.45]);
  // counter down the left, the grill behind it, windows down the right
  const C0=-1.55;at(B,C0,0,-5.3,E90,g=>{g.bx(0,0,0,8,.98,.5,'#e9e4d6');for(let i=0;i<20;i++)g.box(-3.8+i*.4,.5,.255,.38,.9,.01,i%2?red:'#f4efe2');g.box(0,1.01,.08,8.1,.06,.78,'#d9d4c8');g.box(0,1.01,.475,8.1,.065,.02,steel);g.box(0,.18,.4,7.9,.04,.04,steel)});B.hit(C0+.08,-5.3,.4,4.05,0,{low:1,y0:0,y1:1.05});B.wall(C0-.25,-1.28,C0+.48,-1.2,1.05,steel,{low:1});
  for(let i=0;i<9;i++)stool(B,-.72,-1.9-i*.78,red,steel);
  for(let i=0;i<4;i++){const z=-2.1-i*1.5;g.cyl(C0+.15,1.04,z,.035,.17,'#c8321f');g.cyl(C0+.15,1.04,z-.1,.035,.17,'#e6b832');g.bx(C0+.1,1.04,z-.35,.14,.13,.1,steel)}for(const [z,f] of[[-2.68,1],[-4.24,1],[-5.8,0]]){g.box(C0+.24,1.05,z,.3,.015,.24,'#f4f0e4');g.box(C0+.24,1.09,z,.26,.07,.09,'#d9a860');if(f)g.box(C0+.24,1.125,z,.24,.03,.05,'#8a5a38')}
  for(const z of[-3,-5.8])B.m('i_grill',X0+.55,0,z,E90,1);for(const z of[-3,-5.8])for(let i=0;i<26;i++)g.box(X0+.45+hash2(i,z*3|0)*.4,.9,z-.9+hash2(i,7)*1.3,.07,.03,.06,i%4?'#7a4a30':'#e6d6ae',{ry:i});
  // rolls in their bags, cheese, and a fridge
  g.bx(X0+.35,0,-8.3,.6,1.9,1.5,steel);B.hit(X0+.35,-8.3,.3,.75);for(let j=0;j<4;j++)for(let i=0;i<7;i++)g.add('cyl6',X0+.45,.42+j*.42,-8.9+i*.2,.06,.42,.06,'#dba860',{rz:E90});
  g.bx(X0+.3,0,-9.9,.5,1.9,1.2,'#b81a24');g.box(X0+.56,1,-9.9,.02,1.6,1.05,GLASS,{glow:.5});for(let j=0;j<4;j++)for(let i=0;i<8;i++)g.cyl(X0+.5,.35+j*.4,-10.34+i*.125,.035,.2,['#c8321f','#2f7a4a','#24508a','#d98a1e'][(i+j)%4]);B.hit(X0+.3,-9.9,.27,.62);
  // fixin's at the end of the counter: peppers and pickles
  g.bx(.6,0,Z+.45,2.2,.9,.7,steel);g.box(.6,.93,Z+.45,2.3,.05,.78,'#dfe3e6');B.hit(.6,Z+.45,1.15,.4,0,{low:1,y0:0,y1:1});[['#c8321f','long hots'],['#3f7a34','pickles'],['#e0a92c','banana peppers'],['#8a1c1c','cherry peppers']].forEach(([c],i)=>{const x=-.2+i*.52;g.bx(x,.95,Z+.45,.42,.12,.5,steel);for(let k=0;k<12;k++)g.sph(x-.14+(k%4)*.095,1.08,Z+.3+(k/4|0)*.13,.05,c)});
  B.sign('FIXIN’S',.6,2,Z+.06,0,1.3,.3,{bg:red,ink:CREAM,glow:.5});B.use(.6,Z+1.3,1.3,'Take a long hot',()=>{if(!once85('longhot')){UI.say('Counter','Leave some for the customers.');return}Snd.play('eat');Game.buff.speed=Math.max(Game.buff.speed||0,60);UI.toast('That was a hot one','You can’t feel your tongue, but you’re faster for a minute.',3)});
  for(const z of[-2.2,-4.6,-7,-9.2]){windowed(B,X1-.03,1.95,z,-E90,1.6,1.1,red,1);}g.box(X1-.22,1.02,-5.7,.42,.05,8.4,'#d9d4c8');for(let i=0;i<5;i++)g.box(X1-.2,.94,-1.9-i*1.9,.34,.1,.04,steel);B.hit(X1-.2,-5.7,.2,4.2,0,{low:1,y0:0,y1:1.05});
  const board=(t,x,z,w,h)=>{const p=panel(canvasTex(512,Math.round(512*h/w),(c,W,Q)=>{c.fillStyle='#17181b';c.fillRect(0,0,W,Q);c.fillStyle='#f6e6b0';c.textBaseline='middle';const n=t.length;t.forEach((l,i)=>{c.font=`800 ${Math.min(38,Q/n*.66)|0}px ${FONT}`;c.fillStyle=i?'#f4f0e6':'#ffcf4a';c.textAlign='left';c.fillText(l[0],22,Q*(i+.5)/n);c.textAlign='right';if(l[1])c.fillText(l[1],W-22,Q*(i+.5)/n)})}),w,h,.8);p.position.set(x,2.5,z);p.rotation.y=E90;B.G.add(p)};
  board([['STEAKS','CHOPPED FINE'],['Cheesesteak','14'],['With onions','14'],['Chicken cheesesteak','14'],['Long hots','ASK']],X0+1.1,-3.1,2.5,.95);board([['HOAGIES',''],['Italian','13'],['Turkey','13'],['Cash only. Know your order.','']],X0+1.1,-6,2.5,.8);
  for(const z of[-4.4,-7.3])g.box(X0+1.08,2.5,z,.04,1.15,.04,steel);
  for(let i=0;i<5;i++)frames(B,1.1+.55*(i%2)+.05,1.65+.42*(i/2|0),-.035,Math.PI,.36,.34,(c,w,h)=>{c.fillStyle=['#f6f2e6','#e8d9b0','#d9e0e4'][i%3];c.fillRect(0,0,w,h);c.fillStyle='#8d1f22';c.textAlign='center';c.font='800 24px '+FONT;c.fillText(['BEST','STEAK','IN PHILA.'][i%3],w/2,h*.45);c.fillRect(20,h*.62,w-40,4)},red);
  const smoke=[-3,-5.8];I.tick.push(()=>{if(Math.random()<.2&&typeof FX8!=='undefined')FX8.emit(1,V3(IX+X0+.6,IY+1.1,pick(smoke)+rnd(-.9,.9)),{k:1,c:'#e8e4dc',sp:.25,life:1.5,s:.3,g:-.6,r:.2})});
  for(const z of[-1.8,-4.4,-7,-9.6]){g.box(.4,H-.03,z,1.2,.05,.3,'#fffaf0',{glow:2});B.light(.2,H-.4,z,17,'#fff4e2')}
  B.npc(-2.35,-3.1,E90,{shirt:CREAM,hat:'cap',ghost:1});B.npc(-2.35,-5.9,-E90,{shirt:CREAM,hat:'cap',ghost:1,seed:9});B.npc(-2.35,-8.4,E90,{shirt:CREAM,hat:'cap',ghost:1,seed:4});
  // the line, along the windows, and the register at the far end of the counter
  B.crowd([[1.75,-2.6,Math.PI],[1.7,-3.9,Math.PI],[1.8,-5.1,Math.PI],[1.72,-6.4,Math.PI]]);g.bx(C0+.1,1.04,-8.5,.4,.26,.36,IRON);g.box(C0+.28,1.33,-8.5,.03,.18,.28,'#5aa0c0',{glow:.6,rz:-.2});
  sitters(B,[[-.72,-3.46,-E90],[-.72,-5.8,-E90]],{up:.3});
  B.use(-.6,-8.6,1.5,'Next!',()=>{
   const A=shuffle([['Whiz wit',1],['Provolone, fried onions, long hots',1],['Could I see a menu?',0],['Swiss, please, and is it organic?',0],['American, no onions, extra chopped',1]]);
   UI.card(`<h2>“Next! What d’you want?”</h2><p class="lead">There are nineteen people behind you.</p><div class="list">${A.map((q,i)=>`<button data-i="${i}"><span>${esc(q[0])}</span><em>$14</em></button>`).join('')}</div><div class="row"><button id="mx">Still thinking</button></div>`);$('mx').onclick=()=>UI.card(null);
   $('card').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const q=A[+b.dataset.i];UI.card(null);if(!q[1]){Snd.play('bad');Snd.play('crowd');UI.say('Counter',pick(['Back of the line, chief.','Next! …Not you. NEXT.']));return}
    const S=Game.save,free=typeof Bag!=='undefined'&&Bag.free?.('Cheesesteak'),c=free?0:I.price(14);if(c&&!Ride.pay(c))return;Snd.play('eat');Hero.heal(S.hp+80);Game.buff.power=Math.max(Game.buff.power||0,120);UI.hud?.();Game.store();
    if(!done(B))I.sig('You ordered right','He didn’t even look up. That’s respect.',90);else UI.toast('Chopped so fine it’s a rumor','You hit harder for a couple of minutes.',3)})});
  B.use(-.4,-10,1.1,'Work the window for an hour',()=>I.play('steaks','Dalessandro’s, behind the counter',st=>{if(st)Game.earn(20+st*25,'An hour on the window',1)}));
  B.plaque('dal',-2.2,-.03,Math.PI,'Dalessandro’s','William Dalessandro opened on Ridge Avenue in 1960 and moved to this corner, Henry and Wendover, a year later. The steak is chopped fine rather than sliced, and you can sit at the counter and watch your lunch happen. Ask anybody where the best one is and you’ll start a fight. This is one of the names that gets shouted.',{wall:1});
  B.npc(.35,-1.9,-1.2,{},'Man by the door',['Pat’s, Geno’s, that’s for people with luggage.','Forty years I’ve been coming here. I live in New Jersey.'])
 }

 /* ================= The Velvet Room: a cabaret, with its own small stage ================= */
 function velvet(B){
  const g=B.g,I=B.I,X=7.5,Z=-18,H=5.4,wine='#5a1436',S=-12.2,pads=[['Rose','#ff73a8'],['Sky','#59ceff'],['Gold','#ffce53']];
  B.shell(-X,X,Z,H,'#2c1426',{top:'#170d1c',trim:BRASS,door:1.8,dh_:2.6});skin(B,'plaster',-X,X,Z,1.3,H,'#451a38',2.2,2.9);panels(B,-X,Z,-X,0,[1,0],0,1.3,'#2a1420');panels(B,X,0,X,Z,[-1,0],0,1.3,'#2a1420');for(const s of[-1,1])panels(B,s*1.15,0,s*X,0,[0,-1],0,1.3,'#2a1420');
  B.floor(-X,Z,X,0,0,'#2a1822');tx(B,'carpet').box(0,.003,S/2,X*2,.01,-S,'#6a1c3c');for(const z of[-3.6,-7.4])for(let i=0;i<11;i++)g.cyl(-6.6+i*1.32,.004,z,.12,.008,'#a8743c');
  // the stage: a curved front with footlights, a tongue into the room, and a painted sky of bulbs
  const wd=tx(B,'wood');wd.bx(0,0,(Z+S)/2,X*2-.1,.7,S-Z,'#5a3424');B.hit(0,(Z+S)/2,X,(S-Z)/2,0,{low:1,y0:0,y1:1.2});for(let i=0;i<22;i++){const x=-4.9+i*.467;g.bx(x,0,S+.02,.47,.7,.08+.5*Math.cos(x/5*E90),'#3a1426');wd.bx(x,.66,S+.02,.47,.05,.1+.55*Math.cos(x/5*E90),'#6a3e2a');g.sph(x,.73,S+.12+.26*Math.cos(x/5*E90),.05,'#ffe2b0',{glow:3})}B.hit(0,S+.15,4.9,.28,0,{low:1,y0:0,y1:1});
  for(let i=0;i<52;i++){const x=-X+.15+i*.29;g.bx(x,.7,Z+.25+.07*Math.sin(i*1.9),.3,H-.9,.14+.07*(i%2),i%2?'#7d1f44':wine)}
  for(const s of[-1,1])for(let i=0;i<8;i++)g.bx(s*(X-.2-i*.2),.7,S-.55+.05*(i%2),.21,H-.8,.14,i%2?'#8d2550':'#6a1838');for(let i=0;i<30;i++)g.box(-X+.25+i*.5,H-.55-.16*Math.abs(Math.sin(i*.6)),S-.5,.52,.9,.16,i%2?'#8d2550':'#6a1838');for(let i=0;i<30;i++)g.box(-X+.25+i*.5,H-1.08-.16*Math.abs(Math.sin(i*.6)),S-.42,.5,.07,.04,BRASS);
  B.sign('THE VELVET ROOM',0,H-1.75,S-.45,0,5.4,.72,{bg:'#250c1d',ink:'#ff9ac0',glow:1.5});
  // drums, piano, a bass: the band plays on the left of the stage
  B.m('f_drums',-4.6,.7,-15.6,.5,1,null,0);B.m('f_piano',4.9,.7,-15.4,-.7,1,null,0);B.npc(-4.9,-16.3,.5,{pose:'sit',ghost:1,y:.7,shirt:'#1a1a1f',pants:'#1a1a1f'});B.npc(4.3,-14.6,2.4,{pose:'sit',ghost:1,y:.7,shirt:'#1a1a1f',pants:'#1a1a1f'});
  // three performers in long sequined coats, and the singer's microphone
  const live=[];pads.forEach(([,c],i)=>{const x=(i-1)*2.1,m=B.npc(x,i===1?-13.1:-14.2,0,{body:i===1?'f':'m',h:1.03,pose:i===1?'wave':'cheer',shirt:c,pants:'#241a30',y:.7,ghost:1});m.userData.live=1;live.push([m,x,i])});
  g.cyl(.35,.7,-12.75,.02,1.45,BRASS);g.cyl(.35,.7,-12.75,.15,.03,BRASS);g.sph(.35,2.2,-12.75,.05,'#3a3f45');
  I.tick.push(()=>{const t=U.time.value*2;for(const [m,x,i] of live){m.position.x=x+Math.sin(t*.7+i)*.4;m.rotation.y=.5*Math.sin(t*.5+i);m.rotation.z=.04*Math.cos(t+i)}});
  // light that moves: three beams from the rig, and the mirror ball
  const beams=[],lit=c=>beams.forEach(b=>b.material.color.set(c));g.box(0,H-.35,S+1.6,9,.07,.07,IRON);for(let i=0;i<7;i++){const x=-4.2+i*1.4;g.add('cyl',x,H-.55,S+1.6,.13,.3,.13,IRON,{rx:.7})}
  for(let i=0;i<3;i++){const q=new T3.ConeGeometry(.85,5.2,20,1,true);q.translate(0,-2.6,0);const m=new T3.Mesh(q,new T3.MeshBasicMaterial({color:'#fff2dd',transparent:true,opacity:.03,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide}));m.userData.live=1;m.position.set((i-1)*2.8,H-.6,S+1.5);B.G.add(m);beams.push(m)}
  const ball=new GB();ball.sph(0,0,0,.34,'#cfd6dc');for(let i=0;i<60;i++){const a=i*2.4,b=Math.acos(1-2*(i+.5)/60);ball.box(Math.sin(a)*Math.sin(b)*.34,Math.cos(b)*.34,Math.cos(a)*Math.sin(b)*.34,.06,.06,.06,['#ffffff','#9fb4c4','#ffd9ec'][i%3],{ry:a,rx:b,glow:.9})}const bm=ball.mesh();bm.userData.live=1;bm.position.set(0,H-.9,-6);B.G.add(bm);g.cyl(0,H-.58,-6,.01,.58,IRON);
  I.tick.push(()=>{const t=U.time.value;beams.forEach((m,i)=>{m.rotation.set(.52+.06*Math.sin(t*.8+i),0,.16*Math.sin(t*.6+i*2))});bm.rotation.y=t*.5});
  // round tables with a lamp each, all facing the stage
  for(const [x,z] of[[-3.2,-3.2],[3.2,-3.2],[-2.1,-5.5],[2.1,-5.5],[-.2,-3.4],[4.3,-5.6],[-4.1,-6],[0,-7.1]]){g.cyl(x,0,z,.24,.03,IRON);g.cyl(x,0,z,.04,.7,IRON);g.cyl(x,.52,z,.4,.2,'#3a1426',{hi:1});g.cyl(x,.72,z,.42,.03,'#4a1a30',{hi:1});g.cyl(x,.75,z,.03,.12,BRASS);g.cone(x,.85,z,.1,.12,'#ff9a5a',{glow:1.8});B.hit(x,z,.38,.38,0,{low:1,y0:0,y1:.8});for(const a of[2.2,4.1])chair(B,x-Math.sin(a)*-.72,z-Math.cos(a)*.72,a+(a>3?-1.3:1.3)+Math.PI*0,'#241018','#8d2550')}
  // the bar on the left, banquettes on the right
  backbar(B,-X+.08,-6.2,E90,5,2.9,'#2c1420');bar(B,-5.35,-6.2,E90,5,'#3a1828','#1d1014');for(let i=0;i<5;i++)stool(B,-4.95+.45,-4.2-i*1,'#8d2550',BRASS);B.npc(-6.3,-6.1,E90,{shirt:CREAM,ghost:1});for(const z of[-3,-6,-9])B.m('i_booth',X-.85,0,z,0,1,wood85('#2a1420','#8d2550'),[.78,1.3]);
  B.use(-4.6,-5.7,1.4,'Order at the bar',()=>I.menu('Velvet Room · cash bar','Last orders before the next set.',[['Lime soda',4,16,'With a twist of lime.'],['Loaded fries',10,45,'Enough to share.'],['Something with an umbrella in it',12,35,'You kept the umbrella.']]));
  // the lighting desk: the three cues, called one at a time
  const cues=shuffle([0,1,2]);let hit=0;const Q=-9.6;
  const call=()=>{I.task='<b>Light cue '+(hit+1)+'/3</b> '+pads[cues[hit]][0];I.tell()};
  pads.forEach(([name,c],i)=>{const x=(i-1)*2.5;g.bx(x,0,Q,1.5,.86,.7,'#17141f');g.box(x,.95,Q,1.46,.08,.7,'#2a2636',{rx:.16});for(let k=0;k<6;k++){g.box(x-.58+k*.23,1,Q-.08,.03,.02,.34,'#0c0b10',{rx:.16});g.box(x-.58+k*.23,1.02,Q-.2+.05*(k*i%4),.07,.04,.05,c,{rx:.16,glow:1})}g.box(x,.99,Q+.23,1.1,.05,.14,c,{rx:.16,glow:1.8});B.sign(name,x,.46,Q+.37,0,1,.34,{bg:'#17141f',ink:c,glow:.9});B.hit(x,Q,.76,.36,0,{low:1,y0:0,y1:1.05});
   B.use(x,Q+.95,1.2,'Set lights to '+name,()=>{lit(c);if(done(B)){Snd.play('ui');return}if(i===cues[hit]){hit++;Snd.play('good')}else{hit=0;Snd.play('bad');UI.toast('Missed the cue','Back to the first light.',2)}if(hit===3)I.sig('Curtain call','The stage manager puts you on the guest list.',100);else call()})});
  if(!done(B))I.task='<b>Light cue 1/3</b> '+pads[cues[0]][0];
  B.npc(3.9,-8.4,-.7,{shirt:'#181824',t:'Talk to the stage manager'},'Stage manager',['My light operator called out. Hit the three cues, in order, at the consoles in front of the stage.','Cue’s on your sheet. Right light, right time, nobody gets hurt.']);
  sitters(B,[[6.65,-3.95,0],[6.6,-5.05,Math.PI],[6.7,-9.95,0]]);B.crowd([[-2.4,-8.4,2.8],[1.1,-2,3.1],[5.1,-2.1,2.6]]);
  for(const s of[-1,1])for(const z of[-2.2,-5.6,-9]){if(s<0&&z<-4)continue;at(B,s*(X-.07),2.3,z,-s*E90,g=>{g.box(0,0,.06,.1,.3,.06,BRASS);g.cone(0,.2,.12,.12,.2,'#ffb07a',{glow:2})});B.light(s*(X-.7),2.5,z,8,'#ff9a6a')}
  for(const [x,y,z,k,c] of[[0,3.6,-13.4,48,'#ffdfe8'],[-4,3.4,-14,22,'#ff9ac0'],[4,3.4,-14,22,'#9ad4ff'],[0,3.6,-6,20,'#ff9ac0'],[-5.4,2.6,-6.2,16,'#ffb884'],[0,3,-1.8,13,'#ffb0a0']])B.light(x,y,z,k,c);
  for(const s of[-1,1])frames(B,s*4.2,2.6,-.06,Math.PI,1.1,1.5,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,s>0?'#2a4a8a':'#a8324a');q.addColorStop(1,'#170d1c');c.fillStyle=q;c.fillRect(0,0,w,h);c.fillStyle='#ffce53';c.textAlign='center';c.font='800 24px '+FONT;c.fillText('TONIGHT',w/2,36);c.fillStyle='#fff';c.font='800 19px '+FONT;c.fillText(s>0?'THREE SHOWS':'LIVE BAND',w/2,h-24);c.beginPath();c.arc(w/2,h*.5,26,0,TAU);c.fill()},BRASS)
 }

 /* ================= Pulse: three cabinets on South Street ================= */
 const CABS=[['pulseEl','Last train',55,'#59ceff'],['pulseBridge','Over the bridge',65,'#ffce53'],['pulseRiver','After hours',75,'#ff73a8']];
 const stars=id=>SideGames.stars(id);
 function pulse(B){
  const g=B.g,I=B.I,X=6,Z=-14,H=4.2,dark='#18152a';
  B.shell(-X,X,Z,H,'#2a2648',{top:'#0f0d18',trim:'#59ceff',door:1.8,dh_:2.6});skin(B,'brick',-X,X,Z,0,H,'#4a3f78',2.2,2.9);B.floor(-X,Z,X,0,0,dark);tx(B,'carpet').box(0,.003,Z/2,X*2,.01,-Z,'#2a2150');
  for(let i=0;i<70;i++){const x=-X+.3+hash2(i,3)*(X*2-.6),z=-.3+hash2(i,8)*(Z+.6),c=['#59ceff','#ffce53','#ff73a8','#57f1d5'][i%4];if(i%3)g.box(x,.012,z,.05,.006,.5,c,{ry:i,glow:.25});else g.add('torusT',x,.01,z,.16,.16,.02,c,{rx:E90,glow:.25})}
  for(let i=0;i<6;i++){g.box(0,H-.12,-1.2-i*2.3,X*2,.14,.14,'#1f1b33');}for(const s of[-1,1]){g.box(s*(X-.1),H-.3,Z/2,.06,.06,-Z-.3,s<0?'#59ceff':'#ff73a8',{glow:2.4});g.box(s*(X-.1),.12,Z/2,.05,.05,-Z-.3,s<0?'#59ceff':'#ff73a8',{glow:1.6})}
  B.sign('PULSE',0,3.45,Z+.1,0,4.6,1.05,{ink:'#59ceff',bg:dark,glow:1.5});
  const n=()=>CABS.filter(c=>stars(c[0])>0).length,report=()=>{if(n()===3){if(!done(B)){s85().inn.pulse.sig=1;I.task=null;I.tell();Ride.store()}}else{I.task='<b>Pulse · '+n()+'/3 cleared</b> Earn a star at each cabinet.';I.tell()}};
  CABS.forEach(([id,name,goal,c],i)=>{
   const x=(i-1)*3.7,z=Z+1.15,s=stars(id);
   g.bx(x,0,z-.25,2.5,2.9,1.1,'#111329');g.bx(x,0,z+.5,2.4,.98,.55,'#1c1f3c');g.box(x,1.04,z+.5,2.4,.06,.62,'#303354',{rx:.12});B.hit(x,z,1.3,.82);
   for(const e of[-1,1]){g.bx(x+e*1.27,0,z-.1,.06,3.05,1.5,'#23264a');g.bx(x+e*1.3,.05,z+.66,.05,2.9,.05,c,{glow:2});g.cyl(x+e*.95,2.5,z+.33,.14,.03,IRON);g.add('cyl24',x+e*1,.55,z+.79,.16,.03,.16,'#0c0d18',{rx:E90})}
   B.sign(name.toUpperCase(),x,2.72,z+.34,0,2.3,.44,{ink:dark,bg:c,glow:1.2});B.sign(s?'★'.repeat(s)+'  CLEARED':'FIRST STAR AT '+goal+'%',x,.42,z+.8,0,1.5,.28,{bg:'#182039',ink:c,glow:.9});
   g.box(x,1.84,z+.3,2.14,1.18,.04,'#05060c');const t=panel(canvasTex(256,144,(k,w,h)=>{k.fillStyle='#0a0b18';k.fillRect(0,0,w,h);for(let a=0;a<4;a++){const u=w*(.2+a*.15);k.fillStyle=LANEC[a]+'44';k.fillRect(u,0,w*.13,h);k.fillStyle=LANEC[a];for(let b=0;b<4;b++)k.fillRect(u+3,(hash2(a*5+b,i*3)*h*.8)|0,w*.13-6,9)}k.fillStyle='#fff';k.fillRect(w*.18,h*.86,w*.62,3);k.font='800 20px '+FONT;k.textAlign='right';k.fillText('PLAY',w-8,24)}),2.06,1.1,1.1);t.position.set(x,1.84,z+.33);B.G.add(t);
   for(let j=0;j<4;j++){const col=LANEC[j],u=x-.66+j*.44;g.cyl(u,1.07,z+.55,.13,.05,col,{glow:1.1});g.cyl(u,1.05,z+.55,.16,.03,'#0c0d18');g.box(u,.03,z+1.35,.4,.05,.9,col,{glow:.5});g.box(u,.035,z+1.35,.42,.04,.92,'#0c0d18')}
   B.light(x,2.9,z+1.6,20,c);B.use(x,z+1.75,1.5,()=>'Play '+name,()=>I.play(id,'Pulse · '+n()+' of 3 cleared',report))});
  // older machines along the left wall, prizes on the right
  ['TROLLEY INVADERS','WOODER RUN','POTHOLE','JAWN KONG'].forEach((t,i)=>{const z=-2.3-i*1.35,c=['#57f1d5','#ffce53','#ff73a8','#9a7bff'][i];at(B,-X+.5,0,z,E90,g=>{g.bx(0,0,0,.72,1.85,.72,'#1a1c34');g.bx(0,0,.36,.72,.88,.2,'#23264a');g.box(0,.95,.42,.7,.06,.36,'#303354',{rx:.25});g.box(0,1.34,.37,.56,.5,.02,c,{glow:.8});g.box(0,1.34,.385,.48,.42,.01,'#0a0b18');for(let k=0;k<9;k++)g.box(-.18+(k%5)*.09,1.2+hash2(k,i)*.28,.395,.04,.04,.006,c,{glow:1.6});g.sph(-.18,1.05,.45,.03,'#e03a3a');g.cyl(-.18,.96,.45,.01,.08,IRON);for(const u of[.05,.15,.25])g.cyl(u,.975,.48,.025,.02,c)});B.sign(t,-X+.9,1.72,z,E90,.68,.17,{bg:'#0f0d18',ink:c,glow:1.1});B.hit(-X+.6,z,.55,.37)});
  at(B,X-.55,0,-4.3,-E90,g=>{g.bx(0,0,.2,3,.95,.6,'#2a2648');g.box(0,.5,.51,2.9,.7,.02,GLASS,{glow:.25});for(let i=0;i<14;i++)g.bx(-1.3+i*.2,.3,.44,.12,.14+.1*(i%3),.1,['#ff73a8','#ffce53','#59ceff','#57f1d5'][i%4]);g.box(0,.98,.2,3.05,.05,.7,'#4a4478');g.box(0,1.9,-.45,3,1.7,.06,'#1a1730');for(let j=0;j<3;j++){g.box(0,1.3+j*.5,-.34,2.9,.03,.24,'#4a4478');for(let i=0;i<9;i++){const r=hash2(i,j*9);g.sph(-1.25+i*.31,1.43+j*.5,-.34,.1+.03*r,['#e8a0b8','#8ac0e0','#e8c860','#9ad8a8','#b89ae0'][(r*50|0)%5]);g.sph(-1.25+i*.31,1.58+j*.5,-.34,.07,['#e8a0b8','#8ac0e0','#e8c860','#9ad8a8','#b89ae0'][(r*50|0)%5])}}});B.hit(X-.75,-4.3,.34,1.55,0,{low:1,y0:0,y1:1});B.sign('PRIZES',X-.08,2.98,-4.3,-E90,1.8,.36,{bg:dark,ink:'#ffce53',glow:1.2});B.light(X-1.4,2.7,-4.3,13,'#ffd9a0');
  B.npc(X-.72+.3,-4.3,-E90,{shirt:'#2f2a5a',ghost:1});B.use(X-1.5,-4.3,1.4,'Ask about prizes',()=>UI.say('Prize counter',done(B)?'You cleared all three? Your name’s on the board. We spelled it right and everything.':'We don’t do tickets. Clear all three cabinets and there’s $175 in it.'));
  // air hockey in the middle
  g.bx(0,0,-5.6,1.15,.72,2,'#23264a');g.box(0,.76,-5.6,1.25,.1,2.15,'#dfe7f2');g.box(0,.815,-5.6,1.05,.01,1.95,'#f8fbff',{glow:.3});g.box(0,.822,-5.6,1.05,.004,.03,'#e03a3a');g.cyl(.2,.82,-5.1,.05,.02,'#e03a3a');g.cyl(-.1,.82,-4.85,.07,.07,'#59ceff');g.cyl(.1,.82,-6.35,.07,.07,'#ff73a8');B.hit(0,-5.6,.62,1.07,0,{low:1,y0:0,y1:.85});g.box(0,2.2,-5.6,1.2,.08,.3,'#fffaf0',{glow:1.6});for(const z of[-5.5,-5.7])g.cyl(0,2.24,z,.01,H-2.24,IRON);B.light(0,2,-5.6,11,'#cfe0ff');
  B.crowd([[.1,-4.15,Math.PI],[-.1,-7.05,0],[-4.5,-3.65,-E90],[-4.5,-6.35,-E90]]);
  for(const s of[-1,1])frames(B,s*3.6,2.1,-.06,Math.PI,1.6,1.1,(c,w,h)=>{c.fillStyle='#0a0b18';c.fillRect(0,0,w,h);for(let i=0;i<6;i++){c.fillStyle=LANEC[i%4];c.fillRect(i*w/6+4,h*(.3+.4*hash2(i,s+4)),w/6-8,h)}c.fillStyle='#fff';c.font='800 17px '+FONT;c.textAlign='center';c.fillText(s<0?'FOUR KEYS · DRUMLINE':'FRUIT CATCH · ORBIT',w/2,20)},'#59ceff');
  B.npc(2.6,-9.4,-.5,{t:'Ask about the tournament'},'Attendant',['Try Four Keys, Drumline, Fruit Catch or Orbit. The targets get higher from left to right. Earn one star at each cabinet, in any mode.']);B.light(0,3,-1.6,12,'#b9a8ff');B.light(-4,2.6,-4.5,12,'#8fd0ff');report()
 }

 /* ================= Switchback Apartments: a walk-up on the Manayunk hill ================= */
 function manayunk(B){
  const g=B.g,I=B.I,X=5,Z=-14,UP=3.55,H=6.6,wall='#e2d8bc',grn='#3f6a62',W='#7a5234';
  const F=(n,x,y,z,a,hit)=>B.m('fur_'+n,x,y,z,a,1,furCol('#2c6870',BRASS,W,n),hit);
  B.shell(-X,X,Z,H,wall,{trim:'#efe8d4',top:'#efe8d6',door:1.5,dh_:2.4});skin(B,'plaster',-X,X,Z,1.1,UP-.2,'#e6dab8',1.9,2.7);skin(B,'plaster',-X,X,Z,UP,H,'#dfe0cc',1.9,2.7);
  B.floor(-X,Z,X,0,0,'#cfc6b0');for(let i=0;i<40;i++)for(let j=0;j<56;j++){const e=Math.min(i,39-i);if((i+j)%2&&j<35||e===2&&j<35)g.quad([-X+i*.25,.004,-j*.25],[-X+i*.25+.24,.004,-j*.25],[-X+i*.25+.24,.004,-j*.25-.24],[-X+i*.25,.004,-j*.25-.24],e===2?'#2f4a44':'#efe9d8')}
  B.floor(-X,Z,2.4,0,UP,'#8a5a34');B.floor(2.4,Z,X,-9,UP,'#8a5a34');wood(B,-X,Z,2.4,0,UP,'#b07a48');wood(B,2.4,Z,X,-9,UP,'#9a6a40');
  B.stairs(2.4,-9,X,-2.8,UP,0,'z',W);B.wall(2.2,-9,2.4,-2.8,UP,wall);B.wall(2.2,-9,2.4,0,H-UP,wall,{y:UP});B.wall(2.4,-9.2,X,-9,UP-.2,grn);B.wallx(-X,2.3,-8.9,.18,UP,wall,[[-.2,2]]);B.wallx(-X,2.3,-9,.18,H-UP,wall,[[.35,1.5,2.2]],{y:UP});B.wallx(-X,2.3,-4.9,.18,H-UP,wall,[[.35,1.3,2.2]],{y:UP});
  g.add('cyl6',X-.12,2.72,-5.9,.03,7.15,.03,W,{rx:-Math.atan2(6.2,UP)});for(let i=0;i<7;i++)frames(B,X-.03,2.15+i*.42,-3.6-i*.75,-E90,.3,.36,paint85(i*3+2),W);
  panels(B,-X,-8.8,-X,0,[1,0],0,1.1,grn);for(const s of[-1,1])panels(B,s*1,0,s*X,0,[0,-1],0,1.1,grn);panels(B,2.2,-2.8,2.2,-8.8,[-1,0],0,1.1,grn);
  B.sign('UP TO 2B',3.7,2.9,-2.75,0,1.7,.36,{bg:'#2f5a50'});g.box(3.7,3.14,-2.82,2.4,.9,.06,wall);B.sign('2B',.35,UP+2.48,-9.13,Math.PI,.5,.26,{bg:BRASS,ink:'#1a1a1c'});B.sign('MAIL',-3.3,2.45,-8.78,0,1.2,.3,{bg:'#2f5a50'});B.sign('LAUNDRY',-.2,2.8,-8.78,0,1.5,.3,{bg:'#2f5a50'});
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){const x=-4.3+i*.4,y=.92+j*.36;g.box(x,y,-8.7,.38,.34,.2,'#a8894a');g.box(x,y,-8.595,.34,.3,.01,'#c9a85c');g.box(x,y+.07,-8.585,.2,.025,.01,'#1d232c');g.cyl(x+.1,y-.08,-8.59,.012,.012,'#5a4a2a')}
  windowed(B,-2.9,1.75,-.05,Math.PI,1.7,1.4,grn);windowed(B,3.5,1.75,-.05,Math.PI,1.5,1.4,grn);heat(B,-2.9,-.04,Math.PI,1.3);F('plantpot',-4.5,0,-.6,0,[.2,.2]);for(const z of[-1.6,-6.6])globe(B,-1.5,2.7,z,UP-.2,15);globe(B,3.7,5.5,-7.2,H,12);
  F('sofa',-4.4,0,-3.4,E90,[1.2,.45]);g.box(-3,.012,-3.4,1.7,.012,2.4,'#8c3f4b');B.npc(-2.1,-2.5,.75,{t:'Talk to the super'},'Super',['Mailboxes straight ahead. Stairs to your right. Three flights if you count the hill outside.','The parcel for 2B’s been there since Tuesday. They’ve got a cat. They don’t come down.']);
  // a bike nobody has ridden since the hill
  at(B,1.85,0,-6.5,E90*.96,g=>{for(const x of[-.5,.5]){g.add('torusT',x,.34,0,.32,.32,.25,IRON);g.cyl(x,.33,0,.03,.03,'#9aa0a6')}const r=(a,b)=>g.rod(V3(...a),V3(...b),.018,'#3a6a8a');r([-.5,.34,0],[-.1,.34,0]);r([-.1,.34,0],[.36,.78,0]);r([-.16,.82,0],[-.1,.34,0]);r([-.16,.76,0],[.36,.78,0]);r([-.5,.34,0],[-.16,.76,0]);r([.36,.86,0],[.5,.34,0]);g.box(-.17,.86,0,.24,.05,.12,'#1a1a1c');g.box(.38,.92,0,.04,.03,.5,IRON)});B.hit(1.9,-6.5,.2,.85,0,{low:1,y0:0,y1:1});
  // the laundry
  for(const x of[-3.8,-2.5,-1.2,.1]){g.bx(x,0,-13.35,1.1,1.05,1,'#e3e6e2');g.add('cyl24',x,.55,-12.84,.34,.04,.34,'#9aa4ac',{rx:E90});g.add('cyl24',x,.55,-12.82,.27,.04,.27,'#26333f',{rx:E90});g.box(x,1.14,-13.6,1.1,.2,.4,'#cfd4d0');for(const u of[-.3,0,.3])g.cyl(x+u,1.1,-13.37,.04,.04,'#566476')}B.hit(-1.85,-13.35,2.5,.55,0,{low:1,y0:0,y1:1.25});
  tx(B,'wood').box(-3.9,.88,-10.2,1.9,.06,.8,pale('#caa070'));for(const u of[-4.7,-3.1])g.bx(u,0,-10.2,.07,.85,.7,IRON);B.hit(-3.9,-10.2,.95,.4,0,{low:1,y0:0,y1:.95});for(let i=0;i<5;i++)g.box(-4.3+i*.05,.95+i*.06,-10.2,.5,.055,.4,['#d98a8a','#e8e4d8','#8ab0c8','#e0c060','#9ac0a0'][i]);at(B,-3.3,.91,-10.2,.3,g=>{g.bx(0,0,0,.5,.3,.36,'#8ac0d0');g.bx(0,.28,0,.44,.06,.3,'#e8e4d8')});
  g.bx(3.7,0,-13.3,2.2,2,.9,'#b9b3a2');B.hit(3.7,-13.3,1.1,.45);B.sign('BOILER · DON’T',3.7,1.5,-12.82,0,1.2,.26,{bg:'#8d1f22',ink:CREAM});for(const x of[3,4.4])g.cyl(x,2,-13.4,.09,UP-2.2,'#8a8a86');for(const [x,z] of[[-2,-11],[2.8,-11.2]]){g.box(x,UP-.24,z,1.2,.05,.2,'#fffaf0',{glow:1.8});B.light(x,2.8,z,18,'#f4f6ee')}
  B.plaque('socks',-X+.03,-11.9,E90,'Missing socks','The lost and found is full. Anything unclaimed on Friday goes into a quilt.',{wall:1});
  // the parcel
  const P=new GB();P.bx(0,0,0,.6,.4,.42,'#b98a52');P.bx(0,.005,0,.1,.4,.43,'#dcc08a');P.box(.16,.405,.06,.18,.006,.12,'#f4f0e4');const par=P.mesh();par.userData.live=1;B.G.add(par);par.position.set(-1.72,.01,-8.5);const pb=B.hit(-1.72,-8.5,.3,.21,0,{low:1,y0:0,y1:.4});let held=false;if(done(B)){par.position.set(-2.3,UP+.95,-13.45);pb.off=1}
  B.use(-1.72,-7.8,1.3,'Pick up the parcel for 2B',()=>{held=true;par.visible=false;pb.off=1;Snd.play('good');I.task='<b>Parcel for 2B</b> Walk upstairs. Leave it on the kitchen counter.';I.tell()},{off:()=>held||done(B)});
  B.use(-2.3,-12.4,1.5,'Leave the parcel on the counter',()=>{if(!held){UI.toast('Waiting on a package','Try the lobby mailboxes.',2);return}par.position.set(-2.3,UP+.95,-13.45);par.visible=true;I.sig('Signed for','A whole box of tiny plastic feet for a wobbly table.',90)},{y:UP,off:()=>done(B)});
  // ---- 2B: kitchen at the back, living room, bedroom over the street ----
  const y=UP;F('fridge',-4.5,y,-13.5,0,[.43,.4,2]);F('stove',-.6,y,-13.5,0,[.43,.4]);tx(B,'wood').bx(-2.55,y,-13.6,2.9,.86,.62,pale('#4a6a60'));g.box(-2.55,y+.91,-13.56,2.96,.06,.72,'#e8e0cc');B.hit(-2.55,-13.6,1.47,.36,0,{low:1,y0:y,y1:y+.95});for(let i=0;i<5;i++){const x=-3.7+i*.58;g.box(x,y+.46,-13.28,.52,.72,.02,'#56786c');g.box(x+.18,y+.62,-13.26,.02,.12,.02,BRASS)}for(const x of[-3.5,-2.5,-1.5]){g.box(x,y+2.1,-13.78,.95,.75,.36,'#56786c');g.box(x+.38,y+1.85,-13.58,.02,.12,.02,BRASS)}tx(B,'tile').box(-2.55,y+1.33,-13.95,3.6,.78,.04,'#f4efe0');g.box(-1.65,y+.93,-13.55,.5,.04,.4,'#aeb4ba');g.cyl(-1.65,y+.94,-13.78,.014,.26,'#aeb4ba');g.cyl(-3.5,y+.94,-13.6,.07,.2,'#c8583a');for(let i=0;i<3;i++)plate(B,-3,y+.94+i*.014,-13.6,0,.12);
  {const x=-3.5,z=-10.6;tx(B,'wood').box(x,y+.74,z,1.1,.05,.8,pale('#b07a48'));for(const a of[-1,1])for(const b of[-1,1])g.bx(x+a*.48,y,z+b*.33,.05,.72,.05,W);B.hit(x,z,.55,.4,0,{low:1,y0:y,y1:y+.8});chair(B,x+.85,z,-E90,W,'#8c3f4b',y);chair(B,x,z+.7,Math.PI,W,'#8c3f4b',y);g.cyl(x,y+.765,z,.09,.1,'#e8e0cc');for(let i=0;i<4;i++)g.sph(x+Math.sin(i*1.6)*.05,y+.9,z+Math.cos(i*1.6)*.05,.045,['#d8a02c','#c8321f'][i%2])}
  windowed(B,-X+.03,y+1.65,-11.9,E90,1.2,1.2,'#efe8d4');F('sofa',-4.4,y,-7,E90,[1.2,.45]);g.box(-2.6,y+.012,-7,2.3,.012,3.2,'#8c3f4b');g.box(-2.6,y+.02,-7,2,.012,2.9,'#e0b878');g.cyl(-2.9,y+.36,-7,.42,.05,W,{hi:1});for(const a of[0,2.1,4.2])g.rod(V3(-2.9+Math.sin(a)*.3,y,-7+Math.cos(a)*.3),V3(-2.9+Math.sin(a)*.2,y+.37,-7+Math.cos(a)*.2),.02,W);B.hit(-2.9,-7,.38,.38,0,{low:1,y0:y,y1:y+.45});g.box(-2.95,y+.4,-7.05,.24,.03,.18,'#2c6870');
  F('plantpot',-4.5,y,-5.3,0,[.2,.2]);B.m('f_books',1.9,y,-6.3,-E90,1);B.pic(2.17,y+1.7,-7.6,-E90,1.3,.9,paint85(1));windowed(B,-X+.03,y+1.65,-7,E90,1.9,1.35,'#efe8d4');
  // the cat who does not come down
  const cat=new GB();cat.sph(0,.13,0,.15,'#3a3a40',{sy:.8});cat.sph(.16,.24,0,.09,'#3a3a40');for(const u of[-.04,.04])cat.cone(.17,.3,u,.03,.06,'#3a3a40');for(const u of[-.03,.03])cat.sph(.245,.25,u,.014,'#d8c83a',{glow:1});cat.rod(V3(-.12,.1,0),V3(-.34,.04,.1),.02,'#3a3a40');const cm=cat.mesh();cm.userData.live=1;cm.position.set(-4.35,y+.48,-7.7);B.G.add(cm);I.tick.push(()=>{cm.rotation.y=.4*Math.sin(U.time.value*.4);cm.scale.y=1+.02*Math.sin(U.time.value*2)});B.use(-3.9,-8,1.1,'Say hello to the cat',()=>{Snd.play('pop');UI.say('The cat',pick(['Looks at you. Looks away. That was the whole conversation.','Permits one (1) scratch.','Has seen the hill. Is not interested.']))},{y});
  F('bed',-3.3,y,-1.4,Math.PI,[.96,1.12]);F('lamp',-1.8,y,-.55,0,[.14,.14]);for(const x of[-3.4,.7])windowed(B,x,y+1.65,-.05,Math.PI,1.3,1.5,'#efe8d4');heat(B,.7,-.04,Math.PI,1.1,y);B.m('f_vinyl',1.9,y,-3.6,-E90,1);B.pic(-X+.05,y+1.7,-3.4,E90,1.1,.8,paint85(2));g.box(-1,y+.012,-2.6,2.2,.012,1.6,'#4a6a7a');
  B.use(-1.5,-3.3,1.3,'Look through a photo album',()=>I.read('album','On the canal','One picture a week from the same towpath bench. Ducks, barges, dogs and a thousand different shades of green.'),{y});
  for(const [x,z] of[[-2.3,-11.6],[-2,-7],[-1.8,-2.6]])globe(B,x,y+2.45,z,H,17)
 }

 const ROOM={ale,ralphs,dal,velvet,pulse,manayunk};

 /* ---------- on the sidewalk ---------- */
 /* A chalkboard by a door that is there already: the building has its own sign. The wall is 1.3 m behind. */
 const chalk=(...l)=>()=>{
  const G=new T3.Group(),g=new GB();for(const s of[-1,1]){g.box(1.35,.5,s*.17,.66,1.02,.03,'#5a3420',{rx:-s*.3});g.box(1.35,.52,s*.18,.56,.86,.03,'#1e2422',{rx:-s*.3})}G.add(g.mesh(MAT.vc));
  const p=panel(canvasTex(192,288,(c,w,h)=>{c.fillStyle='#1e2422';c.fillRect(0,0,w,h);c.fillStyle='#f4ecd8';c.textAlign='center';l.forEach((t,i)=>{let z=46;do c.font=`800 ${z}px ${FONT}`;while(c.measureText(t).width>w-22&&--z>14);c.fillText(t,w/2,64+i*58)})}),.54,.82,.4);p.position.set(1.35,.52,.2);p.rotation.x=-.3;G.add(p);return G};
 /* A front of its own on a plain building: a pair of doors, a canopy and a lit sign. */
 const front=(name,sub,c,bg,w=6)=>()=>{
  const G=new T3.Group(),g=new GB(),z=-.66;g.bx(0,0,z,2.5,2.75,.14,bg);for(const s of[-1,1]){g.bx(s*.52,.06,z+.06,.98,2.45,.08,shade(c,.45));g.box(s*.52,1.5,z+.11,.66,1.5,.02,'#ffe2b0',{glow:-1.2});g.box(s*.13,1.15,z+.15,.04,.5,.05,BRASS);g.box(s*1.5,2.2,z+.12,.16,.34,.16,'#ffe2b0',{glow:-2.2})}
  g.box(0,2.95,z+.55,3,.14,1.2,bg);g.box(0,2.95,z+1.16,3,.1,.03,c,{glow:1});// Far enough out to cover the sign of the shop behind it.
  const f=z+.5;g.box(0,3.75,z+.25,w,1.15,.5,bg);for(const y of[3.2,4.3])g.box(0,y,f+.01,w,.05,.05,c,{glow:1.5});G.add(g.mesh(MAT.vc));
  const t=(s,y,h,k)=>{const p=panel(signTex(s,{center:true,bg,ink:k,w:1024,h:Math.round(1024*h/(w-.2))}),w-.2,h,1);p.position.set(0,y,f+.01);G.add(p)};t(name,3.9,.62,c);t(sub,3.4,.26,CREAM);return G};
 const PLACES={
  ale:{n:'McGillin’s Olde Ale House',hood:'Midtown Village',hi:'Pouring since the year Lincoln was elected.',aim:'it’s <b>quizzo</b> night. Find the host at the back.',sky:1.3,hue:'#ffe8cc',door:{x:88.78,z:236.37,a:2.982},outside:chalk('QUIZZO','TONIGHT','EST. 1860')},
  ralphs:{n:'Ralph’s Italian Restaurant',hood:'Italian Market',hi:'Same family, same street, since 1900.',aim:'sit down and <b>eat a whole dinner</b>.',sky:1.45,hue:'#ffefd8',door:{x:505.17,z:1370.39,a:1.402},outside:chalk('GRAVY','ON SINCE','SIX')},
  dal:{n:'Dalessandro’s Steaks',hood:'Roxborough',hi:'The line’s out the door. The line’s always out the door.',aim:'get to the register and <b>order right</b>.',sky:1.7,hue:'#fff6e6',door:{x:-3622.09,z:-8556.96,a:-1.065},outside:chalk('CASH','KNOW YOUR','ORDER')},
  velvet:{n:'The Velvet Room',hood:'South Philadelphia',hi:'A cabaret behind the big stores. Run the lights for the floor show.',aim:'work the <b>stage lights</b>.',sky:.85,hue:'#ffc2d8',style:'hub',door:{x:1782.17,z:3666.26,a:1.969},outside:front('THE VELVET ROOM','CABARET  ·  LIVE BAND  ·  21+','#ff73a8','#2a1020',8)},
  pulse:{n:'Pulse Rhythm Arcade',hood:'South Street',hi:'Four modes, three cabinets, six tracks. Free play.',aim:'clear all <b>three cabinets</b>.',sky:.85,hue:'#cfd4ff',hush:true,door:{x:1243.19,z:1191.71,a:-.179},outside:front('PULSE','RHYTHM ARCADE','#59ceff','#18152a',4.8)},
  manayunk:{n:'Switchback Apartments',hood:'Manayunk',hi:'An upstairs apartment and a package downstairs.',aim:'find the <b>parcel</b> by the lobby mailboxes.',sky:1.5,hue:'#fff5e6',door:{x:-4905.55,z:-8212.69,a:-1.037},outside:front('SWITCHBACK','APARTMENTS','#d9ad60','#234843',4.4)}
 };
 for(const id in PLACES)Indoors.add(id,{start:[0,-1.7,0],...PLACES[id],build:ROOM[id]});
 // These three have a room of their own now, in place of the shop that fits any door (stores.js).
 if(typeof Stores!=='undefined')for(const n of['Mcgillin\'s Olde Ale House','Ralph\'s Italian Restaurant','Dalessandro\'s Steaks'])Stores.away.add(n);
 return{ROOM,PLACES}
})();
