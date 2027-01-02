/* rooms-downtown.js: five downtown landmarks from the inside (indoors.js puts you in there).
   Sizes are the published ones, in metres; where they come from is in docs/interiors.md.
   What was not published (where a stall or a stairwell stands) is laid out to look right.

   cityhall  the north vestibule, the corridor, the Mayor's Reception Room, Conversation Hall
             and the tower elevator. It goes up to the real deck, 150 m over the real city (Deck)
   market    Reading Terminal Market: four columns of stalls and the avenues between them
   station   the main hall of 30th Street Station, 88 by 41 by 29 m
   wana      the Grand Court of the Wanamaker Building, 37 by 20 by 46 m, and its organ
   indy      Independence Hall: the central hall, the courtroom, the Assembly Room, the stair */
'use strict';
const Downtown=(()=>{
 const PI=Math.PI,H90=PI/2,P=Game.P,S=()=>Game.save,done=id=>!!s85().inn[id]?.sig,face=Indoors.face;
 const kinds=()=>window.MESHDSTORES?.colors||[];
 /* A piece of shop furniture, in its own colours. */
 const shop=(B,k,x,y,z,ry,s=1)=>{if(!KIT.m[k])return;const c=kinds();B.M.add(k,x,y,z,s,s,s,ry,q=>[c[q]||'#8a8a8a',q===10?1.1:0])};
 const pew=(B,x,z,len,ry=0,c='#7a4e2a')=>{const g=B.tex('wood'),b=(u,y,v,w,h,d,o={})=>g.box(x+u*Math.cos(ry)+v*Math.sin(ry),y,z-u*Math.sin(ry)+v*Math.cos(ry),w,h,d,c,{ry,...o});
  b(0,.72,0,len,1.0,.09);for(const e of[-1,1]){b(0,.45,e*.28,len,.07,.5);b(0,.22,e*.44,len,.38,.05);b(e*len/2,.56,0,.1,1.12,1.14);for(const q of[-1,1])b(e*len/2,1.16,q*.0,.16,.09,1.2)}for(let u=-len/2+1.2;u<len/2-.6;u+=1.2)for(const e of[-1,1])b(u,.66,e*.3,.06,.06,.46);B.hit(x,z,len/2+.08,.6,ry,{low:1,y1:1.25})};
 const say=(t,l,s)=>UI.toast(t,l,s);

 /* ================= 30th Street Station ================= */
 Indoors.add('station',{
  ll:[39.95562,-75.18295],n:'30th Street Station',hi:'Ninety-five feet of ceiling and no hurry at all.',doors:[{n:'30th Street Station, east doors',ll:[39.95545,-75.18085],in:[0,-85,PI]}],
  start:[0,-2.6,0],sky:1.55,hue:'#fff0d6',hue2:'#c9a984',shine:true,cell:2.8,
  build(B){
   const g=B.g,I=B.I,X=20.5,Z=-88.4,H=29,T='#f0dfba',gold='#a98a4c',red='#74302a';
   // the floor, with the stairs down to the trains left open
   const wells=[];for(let i=0;i<5;i++)for(const e of[-1,1])wells.push([e*12.6,-15-i*14.6]);const WW=1.7,WL=4.2,fl=(a,b,c,d)=>B.floor(a,b,c,d,0,'#e6d2b2','terrazzo');
   fl(-10.9,Z,10.9,0);for(const e of[-1,1]){const a=Math.min(e*14.3,e*X),b=Math.max(e*14.3,e*X);fl(a,Z,b,0);const c=Math.min(e*10.9,e*14.3),d=Math.max(e*10.9,e*14.3);let z=0;for(const [,w] of wells.filter(q=>q[0]*e>0)){fl(c,w+WL,d,z);z=w-WL}fl(c,Z,d,z)}
   // borders in the floor
   const line=(x,z,w,d,c='#9a7448')=>g.box(x,.004,z,w,.008,d,c);for(const e of[-1,1]){line(e*9.6,Z/2,.3,86);line(e*16.4,Z/2,.3,86)}for(let i=0;i<=12;i++)line(0,-.5-i*7.28,19,.22);
   wells.forEach(([x,z],i)=>{
    const s=B.tex('concrete'),e=Math.sign(x);for(let k=0;k<14;k++)s.box(x,-.18*(k+.5)-.08,z+WL-.3-k*.56,WW*2,.18,.58,'#b9b2a2');for(const q of[-1,1])s.box(x+q*(WW+.02),-1.4,z,.06,2.8,WL*2,'#cfc3a4');s.box(x,-1.4,z-WL,WW*2,2.8,.06,'#3a352c');
    for(const q of[-1,1]){B.wall(x+q*WW-.13,z-WL,x+q*WW+.13,z+WL,1.02,T,{tex:'travertine'});g.box(x+q*WW,1.06,z,.4,.08,WL*2+.2,'#8a6a3a')}B.wall(x-WW,z-WL-.13,x+WW,z-WL+.13,1.02,T,{tex:'travertine'});g.box(x,1.06,z-WL,WW*2+.4,.08,.4,'#8a6a3a');
    B.hit(x,z+WL,WW,.15,0,{low:1,y1:1.1});B.m('i_velvet',x-.55,0,z+WL+.1,0,1,null,0);B.m('i_velvet',x+.55,0,z+WL+.1,0,1,null,0);
    for(const q of[-1,1])g.bx(x+q*WW,1.1,z+WL-.2,.12,2.3,.12,'#8a6a3a');g.box(x,3.3,z+WL-.2,3.7,.72,.16,'#3a2c1c');B.label('STAIRWAY '+(i+1),x,3.3,z+WL-.1,0,3.4,.6,{bg:'#14120e',ink:'#ffc860',glow:1});B.label('TRACK '+(i+1),x,3.3,z+WL-.3,PI,3.4,.6,{bg:'#14120e',ink:'#ffc860',glow:1});
    B.use(x,z+WL+1,1.5,'Track '+(i+1),()=>say('Not boarding yet',pick(['They call it twenty minutes before. They never call it twenty minutes before.','The gate’s across. Regional Rail and Amtrak run from the real platforms: go out and round.','The board says ON TIME. It’s said that since noon.']),4))
   });
   // long walls: a stone base with openings, then windows five storeys tall between giant pilasters
   for(const e of[-1,1]){
    const x=e*(X+.35),n=7,w=-Z/n;B.arcade('z',Z,0,x,.7,0,8.2,Array.from({length:n},(_,i)=>[Z+w*(i+.5),5.2,6.6]),T,{tex:'travertine',ring:gold,base:'#8f7a52'});B.wall(e>0?X:-X-.7,Z,e>0?X+.7:-X,0,H-8.2,T,{y:8.2,tex:'travertine'});g.box(e*(X-.12),8.2,Z/2,.5,.5,-Z,gold);g.box(e*(X-.06),7.6,Z/2,.3,.3,-Z,'#e9d6a8');
    for(let i=0;i<n;i++){const z=Z+w*(i+.5);B.window('z',z,e*(X-.02),-e,4.6,9.6,25.4,{c:'#7a5c34',nu:5,nv:12,light:130,R:34});
     // what is behind the openings: a lit side hall
     g.box(e*(X+4.5),3.4,z,.2,6.9,12.7,'#d8c39a');g.box(e*(X+2.6),-.05,z,4,.1,12.7,'#bfa988');g.box(e*(X+2.6),6.9,z,4,.1,12.7,'#efe2c4');B.hit(e*(X+1),z,.15,2.7);B.light(e*(X+2.4),5,z,26,'#ffe0ac');
     const name=e<0?['BAKERY','TICKETS','COFFEE','TICKETS','SANDWICHES','SOUVENIRS','PRETZELS'][i]:['NEWS','SHOES SHINED','BOOKS','WAITING ROOM','FLOWERS','POST CARDS','ICE CREAM'][i],c=['#4a2a22','#24508a','#3a5a3a','#7a2f2a'][i%4];g.bx(e*(X+.9),0,z,.5,1.1,4.6,'#6a4a2c');g.box(e*(X+.9),1.14,z,.7,.07,4.8,'#d9cdb4');g.box(e*(X+4.3),2.6,z,.2,1.9,4.6,'#fff0cc',{glow:.7});for(let k=0;k<3;k++)for(let j=0;j<8;j++)g.box(e*(X+4.1),1.9+k*.66,z-1.9+j*.54,.18,.3,.3,['#b8452f','#d9a13b','#3f6f5a','#e9dfc8','#2f4f7a'][(j*3+k*5+i)%5]);B.label(name,e*(X+.34),5.1,z,-e*H90,4,.66,{bg:c,ink:'#fff2d0',glow:.95})}
    for(let i=0;i<=n;i++){const z=clamp(Z+w*i,Z+1.1,-1.1),t=B.tex('travertine');t.bx(e*(X-.35),8.4,z,.7,17.2,2.3,'#f7e8c6');for(const q of[-.7,0,.7])t.bx(e*(X-.74),8.9,z+q,.12,16.2,.42,'#e7d3a6');g.box(e*(X-.45),25.9,z,1.1,1.1,2.8,gold);g.box(e*(X-.45),25.2,z,.9,.3,2.5,red)}
    g.box(e*(X-.5),27.2,Z/2,1.1,1.5,-Z,'#e9d6a8');g.box(e*(X-.85),26.7,Z/2,.5,.24,-Z,gold);g.box(e*(X-.95),27.95,Z/2,1.5,.3,-Z,red)
   }
   // end walls: three doors, tall windows and free-standing columns
   for(const [z,s] of[[0,-1],[Z,1]]){
    const zz=z-s*.35;B.arcade('x',-X,X,zz,.7,0,8.2,[[-9,3.4,5],[0,3.4,5],[9,3.4,5]],T,{tex:'travertine',ring:gold,base:'#8f7a52'});B.wall(-X,z-s*.7,X,z,H-8.2,T,{y:8.2,tex:'travertine'});for(const x of[-9,0,9]){B.doors(x,z-s*.3,s>0?0:PI,3.2,3.6,{sign:0});g.box(x,4.5,z-s*.3,3.4,1.2,.06,'#fff0cc',{glow:.6});B.hit(x,z-s*.3,1.8,.15)}
    for(const x of[-12.4,-6.2,0,6.2,12.4])B.window('x',x,z+s*.02,s,4,9.6,25.4,{c:'#7a5c34',nu:4,nv:12,light:120,R:34});for(const x of[-15.5,-9.3,-3.1,3.1,9.3,15.5]){B.col(x,z+s*2,24.8,0,11);g.bx(x,24.6,z+s*1.3,2.2,1,2.6,gold)}
    g.box(0,26.2,z+s*1.3,X*2,1.4,2.6,'#e9d6a8');g.box(0,27.6,z+s*1.1,X*2,1.4,2.2,T);g.box(0,8.2,z+s*.12,X*2,.5,.5,gold);B.label(s>0?'TO 29TH STREET':'TO 30TH STREET',0,6.3,z+s*.08,s>0?0:PI,4.6,.62,{bg:'#2a2118',ink:'#ffd98a',glow:.9})
   }
   B.exit(0,-1.6,'Out to 30th Street',0);B.exit(0,Z+1.6,'Out to 29th Street',1);
   B.coffers(-X,Z,X,0,H,7,15,1.1,'#b8985a',red,{edge:'#d9c9a0',rose:'#b87a3a'});
   // ten hanging lanterns
   for(let i=0;i<5;i++)for(const e of[-1,1]){const x=e*8.2,z=-9-i*17.6;g.box(x,23.2,z,.1,10.4,.1,'#8a6a3a');for(const [y,r,h] of[[12.9,.42,.5],[13.4,.78,3.9],[17.3,.5,.9]])g.cyl(x,y,z,r,h,'#ffe9bd',{glow:1.25,hi:1});for(const y of[12.8,13.3,14.6,15.9,17.2,18.2])g.cyl(x,y,z,y>17.5||y<13?.52:.86,.16,'#8a6a3a',{hi:1});for(let k=0;k<8;k++){const a=k/8*TAU;g.box(x+Math.cos(a)*.82,15.3,z+Math.sin(a)*.82,.07,4,.07,'#a8823f')}B.light(x,12,z,150,'#ffe2ac',26)}
   for(const e of[-1,1])for(const z of[-14,-21,-28,-58,-65])pew(B,e*5.4,z,6.4,H90);
   // the information desk, and the board over it
   B.m('i_infodesk',0,0,-44,0,1.25,null,[2.2,2.2]);for(const e of[-1,1]){g.bx(e*3.1,0,-44,.34,5.2,.34,'#3a2c1c');B.hit(e*3.1,-44,.2,.2)}g.bx(0,5,-44,8.4,3.5,.7,'#2a2118');g.box(0,8.6,-44,8.8,.3,1,gold);board(B,0,6.7,-43.62,0);board.copy(B,0,6.7,-44.38,PI);B.label('INFORMATION',0,4.75,-43.6,0,3.4,.5,{bg:'#2a2118',ink:'#ffd98a',glow:1});B.label('INFORMATION',0,4.75,-44.4,PI,3.4,.5,{bg:'#2a2118',ink:'#ffd98a',glow:1});B.light(0,4,-41,30);B.light(0,4,-47,30);
   B.npc(0,-43,0,{hat:'conductor',shirt:'#24508a',ghost:1});
   const bags=()=>I.st.bags||0,tell=()=>{I.task=bags()>=3?'That’s all three. Back to the <b>information desk</b>.':`<b>30th Street Station</b>: ${bags()} of 3 suitcases.`;I.tell()};
   B.use(0,-40.4,2.4,()=>bags()>=3?'Hand over the suitcases':'Information',()=>{
    if(bags()>=3){I.st.bags=-9;I.sig('Lost and found','Three suitcases, one of them ticking. It was an alarm clock.',140);return}
    if(done('station'))return UI.say('Information',pick(['Track 5. It’s always track 5, until you’re standing on track 5.','Restrooms are that way, the trains are that way, and the answer is yes, it’s late.']));
    const L=['one went behind a bench on the 30th Street side','one’s by a big column down the far end','one’s over by the flowers, by the stairs'].filter((_,i)=>!I.st['b'+i]);UI.say('Information','Three suitcases went for a walk. People tell me '+L.join(', ')+'. Bring them here, I’ll make it worth your while.');tell()
   });
   [[-7.2,-23.4,'#8d1f22'],[15.5,-83.4,'#24508a'],[17.6,-52.4,'#9a6a2a']].forEach(([x,z,c],i)=>{const G=B.part(q=>{q.bx(x,0,z,.74,.52,.27,c);q.box(x,.58,z,.24,.1,.05,'#2a2d31');for(const e of[-.24,.24])q.box(x+e,.26,z+.14,.05,.52,.02,'#c9a227')}),hb=B.hit(x,z,.38,.16,0,{low:1,y1:.6}),t=B.use(x,z,1.7,'Pick up the suitcase',()=>{t.gone=1;G.visible=false;hb.off=1;I.st['b'+i]=1;I.st.bags=bags()+1;Snd.play('coin');tell()},{off:()=>t.gone||done('station')})});
   // the war memorial at the east end
   B.m('i_angel',0,.9,-77,0,1.24,'#7a6444',0);B.tex('marble').bx(0,0,-77,4.4,.9,3.4,'#4a4642');B.hit(0,-77,2.2,1.7,0,{y1:11});B.light(-4,7,-73,60);B.light(4,7,-73,60);
   B.plaque('angel',3.4,-73.6,0,'Angel of the Resurrection','Walker Hancock’s bronze archangel lifts a dead man out of the flames of war. It remembers 1,307 employees of the Pennsylvania Railroad who died in the Second World War, and every one of their names is on the base. It is the quietest corner of the busiest room in the city.');
   B.plaque('hall30',-4,-6,0,'The main hall','Built between 1927 and 1933 for the Pennsylvania Railroad: 290 feet long, 135 feet wide and 95 feet high, under a coffered ceiling in red, gold and cream. The floor is Tennessee marble. The whole station was built over the tracks, so the trains leave from underneath your feet.');
   B.plaque('board',-5,-40.8,0,'The flip board','The clattering Solari board that hung over this desk was taken down in January 2019 and went to the Railroad Museum of Pennsylvania. People still look up for it. This one isn’t it. This one is what people were looking for.');
   const carts=[[-18.4,-37.4,H90,'COFFEE','#4a2a22',[['A large coffee',4,25,'It’s mostly foam and it’s mostly gone.'],['A soft pretzel',3,25,'Warm in the middle, which is more than you hoped.']]],[18.4,-7,-H90,'NEWS','#24508a',[['The paper',3,10,'The crossword is already done. In pen.'],['A bag of butterscotch',4,20,'You’re eighty now.']]]];
   for(const [x,z,ry,n,c,L] of carts){const s=Math.sin(ry);B.npc(x-s*.9,z,ry,{ghost:1,hat:'cap',shirt:c});g.bx(x,0,z,.7,1.06,3.4,c);g.box(x,1.1,z,.9,.07,3.6,'#e0d2b4');g.box(x+s*.36,.6,z,.03,.1,3.2,gold);B.hit(x,z,.5,1.8,0,{low:1});B.hit(x-s*1.1,z,.7,1.8,0,{low:1});shop(B,'s_register',x,1.13,z+1.1,ry);shop(B,n==='COFFEE'?'s_espresso':'s_candy',x,1.13,z-.7,ry);for(const q of[-1.7,1.7])g.bx(x,1.1,z+q,.08,1.7,.08,'#3a2c1c');g.box(x,3,z,.9,.6,3.7,'#3a2c1c');B.label(n,x+s*.47,3,z,ry,3.2,.5,{bg:c,glow:1});B.light(x+s*1,2.6,z,14);B.use(x+s*1.5,z,1.9,n==='COFFEE'?'Coffee':'Newsstand',()=>I.menu(n==='COFFEE'?'Coffee':'News','What can I get you?',L))}
   B.npc(4.4,-40.6,-2.4,{x:['pack']},'Commuter',['The 5:14 is now the 5:14, but tomorrow.','I like it here. Nobody’s ever mad at a ceiling.']);
   for(const [x,z,q] of[[-4.9,-13,H90],[-5.9,-15.4,-H90],[4.9,-20,-H90],[5.9,-22.4,H90],[-4.9,-28.8,H90],[4.9,-57,-H90],[-5.9,-64,-H90],[5.9,-66,H90]])B.npc(x+Math.sin(q)*.1,z,q,{pose:'sit',ghost:1,up:.0});
   B.crowd([[2.4,-36],[-1.8,-37.4],[1.2,-50],[-3,-52],[8,-36],[-8.6,-50],[3,-72],[-9,-8]]);
   for(const [r,sp] of[[[[-2,-5],[-2,-38],[-8.6,-46],[-8.6,-80,4],[-8.4,-46],[-2.4,-37]],1.5],[[[2.4,-82],[3.2,-50],[8.8,-44],[8.8,-9,5],[9,-44.4],[3.6,-51]],1.4],[[[-17.6,-5],[-17.6,-34,6],[-17.4,-12]],1.3],[[[17.2,-82],[17.2,-10,4]],1.55],[[[-9.6,-3],[9.6,-3],[9,-31],[-9,-31,3]],1.25]])for(const f of[0,2])B.walker(r,{sp,from:f})
  }});
 /* The flap board: one picture, redrawn while it flips. */
 function board(B,x,y,z,ry){
  const cv=document.createElement('canvas');cv.width=768;cv.height=280;const cx=cv.getContext('2d'),tx=new T3.CanvasTexture(cv);tx.colorSpace=T3.SRGBColorSpace;const pn=panel(tx,7.9,2.86,.85);pn.position.set(x,y,z);pn.rotation.y=ry;B.G.add(pn);board.tx=tx;
  const D=['TRENTON','PAOLI','NEW YORK','WASHINGTON','HARRISBURG','AIRPORT','DOYLESTOWN','WILMINGTON','BOSTON','FOX CHASE'],rows=[0,1,2,3,4].map(i=>({d:D[i],t:5+i*7,k:1+i*2,f:0}));let tt=0,nx=6;
  const draw=()=>{cx.fillStyle='#0c0d0f';cx.fillRect(0,0,768,280);cx.font=`700 40px ${FONT}`;cx.textBaseline='middle';cx.textAlign='center';rows.forEach((r,i)=>{const y=32+i*54;for(let k=0;k<19;k++){cx.fillStyle='#1b1d21';cx.fillRect(10+k*39.5,y-22,36,44);cx.fillStyle='#0c0d0f';cx.fillRect(10+k*39.5,y-1,36,2)}const s=(r.d.padEnd(12)+String(r.t).padStart(3)+'  T'+r.k).split('');cx.fillStyle='#f2ead0';s.forEach((c,k)=>{if(r.f>0)c='ABCDEFGHJKLMNPRSTUVW'[Math.random()*20|0];cx.fillText(c,28+k*39.5,y+2)})});tx.needsUpdate=true};draw();
  B.I.tick.push(dt=>{tt-=dt;nx-=dt;if(nx<0){nx=rnd(6,11);rows.shift();rows.push({d:pick(D),t:rnd(20,48)|0,k:rnd(1,10)|0,f:0});rows.forEach(r=>{r.f=1.1;r.t=Math.max(1,r.t-3)})}if(rows[0].f>0&&tt<0){tt=.07;rows.forEach(r=>r.f-=.07);draw();if(Math.hypot(P.x-IX-x,P.z-z)<16)Snd.nz(.03,2600,{v:.05})}})
 }
 board.copy=(B,x,y,z,ry)=>{const q=panel(board.tx,7.9,2.86,.85);q.position.set(x,y,z);q.rotation.y=ry;B.G.add(q)};

 /* ================= The Wanamaker Building ================= */
 Indoors.add('wana',{
  ll:[39.95245,-75.16195],doors:[{n:'The Wanamaker Building, Chestnut Street',ll:[39.95062,-75.16232],in:[0,-46.4,PI]}],start:[0,-2.4,0],sky:1.6,hue:'#fff4e0',hue2:'#d6c3a0',shine:true,cell:2.8,
  build(B){
   const g=B.g,I=B.I,CX=10,A=16,z0=-6,bay=7.44,z1=z0-5*bay,Z=z1-5.4,F=7.6,T=10.3,W1='#f4efe4',green='#3d5a4c',gold='#a98a48',mar='marble',col=(ax,u,at,y,h,r=.42)=>ax==='x'?B.col(u,at,h,y,r*12):B.col(at,u,h,y,r*12);
   B.floor(-A,Z,A,0,0,'#f4f0e8',mar);
   // green borders and diamonds, and the middle aisle
   for(const e of[-1,1]){g.box(e*2.6,.004,Z/2,.35,.008,-Z-1,green);g.box(e*(CX-.9),.004,(z0+z1)/2,.3,.008,z0-z1,green)}for(let i=0;i<5;i++)for(const e of[-1,0,1])g.box(e*6,.005,z0-bay*(i+.5),1.5,.008,1.5,green,{ry:PI/4});
   // ground-floor arcade
   const long=Array.from({length:5},(_,i)=>[z0-bay*(4.5-i),5.3,6.3]),wide=[-1,0,1].map(i=>[i*6.5,4.9,6.3]),o={tex:mar,ring:green,base:green,rw:.34};
   for(const e of[-1,1]){B.arcade('z',z1,z0,e*CX,1,0,F,long,W1,o)}B.arcade('x',-CX,CX,z0,1,0,F,wide,W1,o);B.arcade('x',-CX,CX,z1,1,0,F,wide,W1,o);
   // outer walls, ground and above
   for(const e of[-1,1]){B.wall(e>0?A:-A-.4,Z,e>0?A+.4:-A,0,46,'#efe7d6',{tex:'plaster',dado:'#d8ccb4',dh:1.1})}
   B.wallx(-A,A,.2,.4,F,'#efe7d6',[[0,3.4,3.6]],{tex:mar});B.wallx(-A,A,Z-.2,.4,F,'#efe7d6',[[0,3.4,3.6]],{tex:mar});for(const [z,q] of[[.2,-1],[Z-.2,1]]){B.doors(0,z,q>0?0:PI,3.3,3.5);B.hit(0,z,1.8,.16);B.wall(-A,z-.2,A,z+.2,46-F,'#efe7d6',{y:F,tex:'plaster'})}
   B.exit(0,-1.4,'Out to Market Street',0);B.exit(0,Z+1.4,'Out to Chestnut Street',1);
   // the second floor is a gallery you can walk round; the stair comes up on the east side
   const sz0=-27,sz1=-8,deck=(a,b,c,d)=>{B.floor(a,b,c,d,F,'#e9dcc2',mar,.4)};deck(-CX-.5,Z,-CX-3.1,0);B.I.fl.pop();B.I.fl.push({x0:-CX-3.1,x1:-CX+.5,z0:Z,z1:0,y:F});
   deck(-A,Z,-CX-3.1,sz0);deck(-A,sz1,-CX-3.1,0);deck(CX-.5,Z,A,0);deck(-CX-.5,z0-.5,CX+.5,0);deck(-CX-.5,Z,CX+.5,z1+2.2);
   B.tex(mar).box(-CX-1.5,F-.2,Z/2,4,.4,-Z,'#e9dcc2');
   B.stairs(-A,sz0,-CX-3.1,sz1,F,0,'z','#e6dcc8',{tex:mar});B.rail(-CX-3.1,sz0,-CX-3.1,sz1,F,gold);B.rail(-A,sz1,-CX-3.1,sz1,F,gold);for(const k of[0,1,2,3,4,5])g.box(-CX-3.1,lerp(F,0,k/6)+.2,lerp(sz0,sz1,(k+.5)/6),.12,1.3,3.3,'#e6dcc8');B.hit(-CX-3.1,(sz0+sz1)/2-3.4,.12,6,0,{y0:0,y1:7});
   B.label('TO THE ORGAN',-A+.45,3.2,-5.2,H90,2.6,.42,{bg:'#5a3a24',ink:'#ffe6b0',glow:.9});
   // three tiers of two storeys each, then arches under the ceiling
   const fr=(f)=>{for(const e of[-1,1])f('z',e*CX,z1,z0,5,-e);f('x',z0,-CX,CX,3,-1);f('x',z1,-CX,CX,3,1)};
   fr((ax,at,a,b,n,s)=>{
    const X=ax==='x',bx=(u,y,v,w,h,d,c,q)=>X?g.bx(u,y,at+s*v,w,h,d,c,q):g.bx(at+s*v,y,u,d,h,w,c,q),L=b-a,m=(a+b)/2,w=L/n,organ=X&&s>0;
    for(let t=0;t<3;t++){
     const y=F+t*T;for(let i=0;i<=n;i++){const u=a+w*i;bx(u,y,0,1.5,T-.9,1,W1);for(const q of[-.5,-.17,.17,.5])bx(u+q,y+.9,.53,.14,T-3,.08,'#dfd5c0');bx(u,y,.1,1.8,.8,1.2,'#e5dbc6');bx(u,y+T-1.8,.12,1.9,.9,1.24,gold)}
     bx(m,y+T-.9,.05,L,.9,1.1,'#f0e6d2');bx(m,y+T-.15,.25,L,.15,1.5,gold);
     // the floor in the middle of the tier, and its railing
     if(!organ){bx(m,y+5,-.2,L,.5,.8,'#efe5d0');for(let i=0;i<n;i++)bx(a+w*(i+.5),y+4.7,.15,.5,.4,.5,gold)}
     for(const yy of organ?[]:[y,y+5.5]){bx(m,yy+1,.2,L,.1,.14,gold);for(let u=a+.3;u<b;u+=.42)if(Math.abs((u-a)/w%1-.5)<.41)bx(u,yy,.2,.05,1,.05,'#3a4038')}
    }
    const y=F+3*T;X?B.arcade('x',a,b,at,1,y,46-y,Array.from({length:n},(_,i)=>[a+w*(i+.5),w-1.4,5.8]),W1,{ring:gold}):B.arcade('z',a,b,at,1,y,46-y,Array.from({length:n},(_,i)=>[a+w*(i+.5),w-1.4,5.8]),W1,{ring:gold});
    // what you see in the galleries: floors and lit back walls
    if(!organ)for(let k=1;k<=7;k++){const yy=F+k*5.15;X?g.box(m,yy,at-s*2.9,L,.25,5,'#efe6d4'):g.box(at-s*3.4,yy,m,5.4,.25,L+8,'#efe6d4')}
   });
   for(const e of[-1,1])for(const y of[F,F+T,F+2*T])for(let i=0;i<5;i++){const z=z0-bay*(i+.5);B.light(e*13,y+3.6,z,26,'#ffe2b0',12);g.box(e*(A-.05),y+2.6,z,.06,2.4,3.6,i%2?'#ffe9c4':'#f6dcae',{glow:.55});B.light(e*13,4.6,z,26,'#ffe9c8',12)}
   B.coffers(-CX,z1,CX,z0,46,6,11,1,W1,'#dfe8ea',{edge:gold});for(const [a,b,c,d] of[[-A,Z,-CX,0],[CX,Z,A,0],[-CX,z0,CX,0],[-CX,Z,CX,z1]])B.ceil(a,b,c,d,46,'#efe6d4');for(let i=0;i<5;i++)for(const x of[-5,5])B.light(x,40,z0-bay*(i+.5),300,'#fff6e6',46);for(let i=0;i<4;i++)for(const x of[-5,5])B.light(x,18,z0-4-bay*i*1.1,90,'#fff0d4',26);
   for(const e of[-1,1]){for(let i=0;i<5;i++){B.light(e*5.5,6.5,z0-bay*(i+.5),36,'#fff0d8')}}for(const x of[-11,-4,4,11]){B.light(x,5.4,-3,24);B.light(x,5.4,Z+2.6,24)}
   B.rail(-CX+.6,z1+1,-CX+.6,z0-.6,F,gold);B.rail(CX-.6,z1+1,CX-.6,z0-.6,F,gold);B.rail(-CX,z0-.6,CX,z0-.6,F,gold);
   // the organ: a balcony on two big brackets, three domed towers of pipes
   B.tex(mar).box(0,F-.25,z1+1.2,CX*2,.5,2.4,W1);g.box(0,F-.05,z1+2.35,CX*2,.25,.3,gold);B.rail(-CX+.6,z1+2.2,CX-.6,z1+2.2,F,gold);for(const e of[-1,1])for(let k=0;k<3;k++)g.box(e*3.25,F-.7-k*.5,z1+1.1-k*.4,.9,.5,1.9-k*.6,W1);
   const wd='#7a4b25',pipe=(x,y,z,r,h)=>{g.cyl(x,y+.5,z,r,h,'#d9b04a',{glow:.06});g.cone(x,y+.25,z,r,.5,'#c99c38',{rx:PI});g.box(x,y+.95,z+r,r*.9,.22,.04,'#3a2a14')},oz=z1+.3;
   B.tex('wood').bx(0,F,oz-.5,19,3.1,1.3,wd);g.box(0,F+3.1,oz-.1,19.2,.3,1.9,gold);B.hit(0,oz-.4,9.5,.9,0,{y0:F,y1:F+6});
   for(const [x,h,r] of[[-6.5,13,1.9],[0,18,2.4],[6.5,13,1.9]]){for(let i=0;i<9;i++){const a=(i-4)/4*1.35,k=Math.abs(i-4);pipe(x+Math.sin(a)*r,F+3.4,oz-.5+Math.cos(a)*r*.62,.24+(k<2?.04:0),h-4.6-k*.35)}g.cyl(x,F+h-1.2,oz-.3,r+.45,.9,wd,{hi:1});g.cyl(x,F+h-.35,oz-.3,r+.6,.25,gold,{hi:1});g.add('dome',x,F+h-.1,oz-.3,r+.3,r*.9,r*.8,gold);g.cone(x,F+h+r*.9-.2,oz-.3,.16,1.1,gold);for(const e of[-1,1])g.bx(x+e*(r+.25),F+3.3,oz-.2,.3,h-4.4,.5,wd)}
   for(const e of[-1,1]){for(let i=0;i<7;i++)pipe(e*(2.95+i*.24),F+3.4,oz+.1,.11,6.6-Math.abs(i-3)*.5)}B.M.add('i_angel',0,F+19.9,oz-.2,.3,.3,.3,0,()=>[gold,.1]);
   for(const x of[-6.5,0,6.5])for(let i=0;i<9;i++)for(let j=0;j<6;j++)g.box(x-2.6+i*.65,F+T+6.2+j*.65,z1-.2,.62,.62,.1,(i+j)%2?'#c9b284':'#efe2c4');g.box(0,F+10,z1-.9,19.5,20,.1,'#8a7650');B.light(-5,F+9,z1+6,90,'#ffe9bd');B.light(5,F+9,z1+6,90,'#ffe9bd');
   // the console, east on the second floor
   const kx=-CX-2.2,kz=-37.4;B.tex('wood').bx(kx,F,kz,2.3,1.5,.8,wd);for(const e of[-1,1])g.box(kx+e*1.25,F+1,kz+.5,.5,1.3,.8,wd,{ry:-e*.5});for(let k=0;k<6;k++){g.box(kx,F+.86+k*.1,kz+.86-k*.13,1.7,.05,.17,'#f4f0e6');for(let i=0;i<17;i++)g.box(kx-.8+i*.1,F+.9+k*.1,kz+.82-k*.13,.04,.04,.1,'#1a1a1c')}for(let r=0;r<4;r++)for(let i=0;i<18;i++)g.box(kx-.85+i*.1,F+1.52+r*.1,kz+.42,.07,.06,.05,['#f4f0e6','#c23a34','#2f62ab','#e6bb35'][(i+r)%4]);g.bx(kx,F,kz+1.75,1.6,.56,.4,wd);B.hit(kx,kz+.1,1.6,.8,0,{low:1,y0:F,y1:F+1.5});B.hit(kx,kz+1.75,.8,.2,0,{low:1,y0:F,y1:F+.6});B.light(kx,F+3,kz+2,30);
   const TUNES=[['Something for a parade',[392,392,392,523,659,523,659,784]],['Something for a wedding',[523,494,440,392,349,392,440,523]],['Something for a rainy lunch hour',[330,392,494,440,392,330,294,330]]],show=[];
   for(let i=0;i<60;i++){const m=new T3.Mesh(ball(),new T3.MeshBasicMaterial({color:'#ffffff'}));m.material.userData.own=true;m.visible=false;B.G.add(m);show.push(m)}let lt=0;
   I.tick.push(dt=>{if(lt<=0)return;lt-=dt;const t=U.time.value;show.forEach((m,i)=>{const r=i%3,a=i/60*TAU*3+t*(.4+r*.2)*(r%2?-1:1);m.visible=lt>0;m.material.color.setHSL((i/60+t*.12)%1,.9,.6);m.position.set(Math.cos(a)*(3+r*2.6),F+13+Math.sin(a)*(3+r*2.6),z1+3.4)})});
   B.use(kx,kz+2.4,1.9,'Play the organ',()=>{const [n,t]=TUNES[(I.st.or=(I.st.or||0)+1)%3];t.forEach((f,i)=>{for(const k of[1,.5,2])Snd.tone(f*k,.7,{v:k===1?.12:.05,del:i*.34,type:k===2?'sine':'triangle',a:.04})});lt=14;if(!done('wana'))setTimeout(()=>{if(I.on&&I.k==='wana')I.sig('The whole court stopped to listen','All 28,762 pipes. You used about nine.',130)},2800);else say(n,'Somebody on the third floor is crying, in a good way.',3)},{y:F});
   B.plaque('organ',-CX-1.1,-34.4,0,'The organ','Built for the same 1904 fair and enlarged by the store’s own organ shop until it reached 28,762 pipes, which makes it the largest working pipe organ anybody plays. It has been heard here, for free, since 1911.',{y:F});
   // the Eagle
   B.tex('stone').bx(0,0,-14,3.6,1.1,2.8,'#8f8a82');B.m('i_eagle',0,1.1,-14,PI,1,null,0);B.hit(0,-14,1.8,1.4,0,{y1:4});B.light(0,6,-10,40);B.light(0,6,-18,40);
   B.plaque('eagle',3.3,-16.6,0,'The Eagle','August Gaul made it for the German exhibit at the 1904 St. Louis World’s Fair, all 2,500 pounds of it, and John Wanamaker brought it home. The floor underneath had to be braced. For more than a century “meet me at the Eagle” has been the only directions anybody downtown needed.');
   B.plaque('wana',-3.6,-3.4,0,'The store','Twelve floors around a court seven stories high: 150 feet from the marble to the ceiling. John Wanamaker’s store became a Hecht’s, a Lord & Taylor and then a Macy’s, which closed on March 23, 2025. The building is being made over, and the organ and the Eagle are staying right where they are.');
   // counters on the west side, dressed for a store that has just left
   for(let i=0;i<4;i++){const z=-11-i*8.6;for(const x of[6,13.4]){B.tex('wood').bx(x,0,z,1.2,.95,4.4,'#6b4426');g.bx(x,.95,z,1.2,.32,4.4,'#a9c4cc');g.box(x,1.29,z,1.3,.04,4.5,gold);B.hit(x,z,.7,2.3,0,{low:1})}B.m('i_mannequin',14,0,z+3.6,-H90,1,['#24508a','#8d1f22','#3a6a4a','#c08a1a'][i])}
   for(const [n,z] of[['PERFUME',-13.44],['GLOVES',-28.3],['HATS',-20.9]])B.label(n,CX-.55,6.85,z-.0,-H90,2.8,.5,{bg:'#3f6a55',ink:'#fff2d0',glow:.7});
   B.npc(-2.6,-17,.4,{body:'f'},'Somebody waiting',['I said the Eagle. He said, which eagle. I’m reconsidering.','My grandparents met here. Right here. She was early.']);
   B.npc(-12.4,-31,.4,{shirt:'#24324a',pants:'#24324a',y:F},'Organ shop volunteer',['Six keyboards, 729 color-coded stop tablets and one bench. Go on, sit down. Everybody asks.','It’s quiet up here until it isn’t.']);
   B.crowd([[-3.4,-11.6],[4,-22],[-6,-29],[2.6,-34],[7.6,-41]]);B.crowd([[-9,-14],[12,-30]],{y:F});for(const e of[-1,1]){B.walker([[e*3.6,-3.4],[e*3.8,-40,4],[e*7.8,-36],[e*7.8,-9,3]]);B.walker([[e*12,-3],[e*11.8,-45,4]],{from:1})}
  }});
 let ball0=null;function ball(){if(!ball0){ball0=new T3.SphereGeometry(.26,10,8);ball0.userData.shared=true}return ball0}

 /* ================= Reading Terminal Market ================= */
 const FOOD={
  pork:[['Roast pork, sharp provolone, greens',14,60,'Better than a cheesesteak. You didn’t hear it from me.'],['Pork, long hots',15,60,'You can feel your ears.']],
  ice:[['Vanilla, two scoops',7,35,'The marble counter came with the building.'],['Butterscotch vanilla',8,35,'Somebody’s grandfather invented this and he was right.']],
  dutch:[['Apple dumpling',6,30,'With cream. She poured until you said stop. You didn’t say stop.'],['Shoofly pie',5,30,'Wet bottom. That’s the good kind.'],['Dozen donuts',16,90,'You meant to share.']],
  fruit:[['Bag of apples',6,25,'Bucks County, this morning.'],['Jersey tomatoes',5,25,'Late ones. Still better than yours.']],
  pretzel:[['Hand-rolled, buttered',4,30,'Rolled while you watched. Gone while they watched.']],
  oyster:[['Half dozen, on ice',18,45,'Jersey salts. Lemon. Nothing else.'],['Snapper soup',9,40,'Pour the sherry in. Pour it.']],
  choc:[['Chocolate-covered onion',8,20,'It’s a real thing. It’s a real onion.'],['Box of truffles',14,40,'There were eight.']],
  cheese:[['A wedge of something loud',11,35,'The bus will know.']],
  meat:[['Scrapple, a pound',6,30,'Everything but the oink, and they’re working on the oink.']],
  soup:[['Matzo ball soup',8,45,'One ball. It’s the size of the bowl.'],['Pastrami on rye',16,70,'Needs two hands and a plan.']],
  duck:[['Roast duck over rice',13,65,'The counter’s eleven stools and a wait.']],
  coffee:[['A large coffee',4,20,'Standing room only. Standing helps.'],['A sticky bun',5,30,'Your hands are a problem now.']],
  spice:[['A jar of something red',7,10,'“A pinch,” she said. She watched you nod.']],
  hoagie:[['Italian hoagie',12,60,'Seeded roll. Oil first. No discussion.']],
  flower:[['Carnations',8,0,'For your mother. Call her.']],
  books:[['Somebody’s old cookbook',5,0,'Page 40 has a stain. Page 40 is the good one.']]
 };
 const LOOK={pork:['s_case_deli','s_grill','s_oven','#8d1f22'],ice:['s_icecase','s_soda','s_fridge','#24508a'],dutch:['s_case_pastry','s_wall_bread','s_oven','#7a5a2a'],fruit:['s_produce','s_produce','s_wall_jar','#2f6b3a'],pretzel:['s_case_pastry','s_oven','s_wall_bread','#a86f12'],oyster:['s_icecase','s_fridge','s_backbar','#1f5b6a'],choc:['s_case_pastry','s_wall_box','s_wall_jar','#4a2a22'],cheese:['s_case_deli','s_wall_jar','s_fridge','#a8761a'],meat:['s_case_deli','s_fridge','s_fridge','#8d1f22'],soup:['s_case_deli','s_soda','s_wall_jar','#3a4a7a'],duck:['s_counter','s_oven','s_grill','#a8331f'],coffee:['s_case_pastry','s_wall_jar','s_wall_bread','#3a2a20'],spice:['s_counter','s_wall_jar','s_wall_jar','#8a4a1a'],hoagie:['s_case_deli','s_wall_bread','s_fridge','#1f6a3a'],flower:['s_flowers','s_flowers','s_flowers','#7a3a6a'],books:['s_gon_box','s_wall_book','s_wall_book','#4a4a5a']};
 // column by column, front and back of each block, from the 12th Street door inward
 const STALLS=[
  [['PRODUCE','fruit'],['SMOKED FISH','oyster'],['THE DUMPLING LADIES','duck'],['CHOCOLATE','choc'],['CUT FLOWERS','flower'],['BUTCHER','meat'],['FARM EGGS','cheese'],['COFFEE ROASTER','coffee'],['LANCASTER PIES','dutch'],['PICKLES','spice']],
  [['ICE CREAM SINCE 1893','ice'],['ROAST PORK','pork'],['CHEESE','cheese'],['HOAGIES','hoagie'],null,null,['SPICES','spice'],['ROAST DUCK','duck'],['DUTCH BAKERY','dutch'],['HAND-ROLLED PRETZELS','pretzel']],
  [['SEEDED ROLLS','pretzel'],['DELI','soup'],['OYSTERS','oyster'],['CANNOLI','choc'],null,null,['POULTRY','meat'],['LUNCH COUNTER','soup'],['FISH','oyster'],['DONUTS','dutch']],
  [['OLD COOKBOOKS','books'],['JERSEY TOMATOES','fruit'],['HONEY AND TEA','spice'],['CHEESESTEAKS','pork'],['ICED COFFEE','coffee'],['SCRAPPLE','meat'],['FUDGE','choc'],['GREENS','fruit'],['ORCHIDS','flower'],['CRAB CAKES','oyster']]];
 Indoors.add('market',{
  ll:[39.95325,-75.15975],doors:[{n:'Reading Terminal Market, Arch Street',ll:[39.95412,-75.1588],in:[24.4,-57,PI]}],start:[0,-2.2,0],stores:1,sky:1.6,hue:'#fff3dc',hue2:'#c4b59c',shine:true,cell:2.4,
  build(B){
   const g=B.g,I=B.I,X=27,Z=-60,H=5.2;I.st.eat0=S().stats.eat85||0;
   B.shell(-X,X,Z,H,'#efe6d0',{tex:'brick',dado:'#7a2f2a',dh:1.2,trim:'#7a2f2a',top:'#5d5850',ttex:'plaster',open:1,door:3.2});B.wallx(-X,X,Z-.2,.4,H,'#efe6d0',[[24.4,3.2,3]],{tex:'brick',dado:'#7a2f2a',dh:1.2});B.doors(24.4,Z-.1,0,3.1,2.9);B.hit(24.4,Z-.2,1.8,.15);B.exit(24.4,Z+1.4,'Out to Arch Street',1);
   B.floor(-X,Z,X,0,0,'#cfc8b8','concrete');for(const x of[-12.5,0,12.5])g.box(x,.004,Z/2,3.6,.008,-Z-2,'#b09a84');for(let i=0;i<4;i++)g.box(0,.005,-14-i*10,X*2-2,.008,3,'#c9b890');
   // the beams that used to hold up the trains, the pipes and the lamps
   for(let i=0;i<12;i++)g.box(0,H-.28,-2.5-i*5,X*2,.5,.34,'#4f4b45');for(const x of[-22,-12.5,0,12.5,22]){g.box(x,H-.62,Z/2,.3,.3,-Z,'#4a4640')}for(const x of[-10.6,10.6])g.rod(V3(x,H-.85,0),V3(x,H-.85,Z),.2,'#a9adb0');g.rod(V3(-1.2,H-.8,0),V3(-1.2,H-.8,Z),.06,'#9a2a22');
   for(const x of[-22.9,-14.5,-10.5,10.5,14.5,22.9])for(const z of[-4,-14,-24,-34,-44,-54]){if(Math.abs(x)===10.5&&z===-24)continue;g.cyl(x<0?x+.0:x,0,z,.16,H,'#33503f');g.cyl(x,0,z,.26,.5,'#33503f');B.hit(x,z,.18,.18)}
   for(let i=0;i<6;i++)for(const x of[-25,-12.5,0,12.5,25]){const z=-4-i*10.4;g.cone(x,3.65,z,.34,.28,'#1f3a2c');g.sph(x,3.62,z,.12,'#ffeec2',{glow:2.2});g.box(x,4.4,z,.03,1.4,.03,'#222');B.light(x,3.3,z,44,'#ffe9c4')}
   let n=0;STALLS.forEach((L,c)=>L.forEach((q,i)=>{if(!q)return;stall(B,[-18.5,-6.5,6.5,18.5][c],-9-(i>>1)*10,i%2?-1:1,...q,n++)}));
   // street signs over the crossings, as the market has
   ['1ST AVENUE','3RD AVENUE','5TH AVENUE','7TH AVENUE','9TH AVENUE'].forEach((t,i)=>{for(const x of[-12.5,0,12.5])B.label(t,x,4.25,-3.6-i*10.2,0,1.7,.3,{bg:'#1f5a3a',ink:'#fff',glow:.8,both:.05})});
   // the middle: tables, and the pig
   for(const [x,z] of[[-8,-26],[-4.6,-27.4],[-8.2,-30.6],[-4.4,-31.4],[4.6,-31.6],[8,-30.8],[8.2,-27],[5.2,-26.4]]){shop(B,'s_table',x,0,z,0,1.05);B.hit(x,z,.42,.42,0,{low:1});for(const a of[.4,2.5,4.6]){const u=x+Math.sin(a)*.95,v=z+Math.cos(a)*.95;shop(B,'s_chair',u,0,v,a+PI);B.hit(u,v,.2,.2,0,{low:1})}}
   for(const [x,z,a] of[[-8,-26.9,PI],[-3.7,-27.8,-1.4],[8.1,-29.9,PI],[5.3,-27.3,PI]])B.npc(x,z,a,{pose:'sit',ghost:1});
   B.tex('wood').bx(0,0,-29,2.1,.34,1.3,'#6b4426');B.m('i_pig',0,.34,-29,.3,1.15,null,0);B.hit(0,-29,1.05,.65,0,{y1:1.6,low:1});B.light(0,3.4,-27,40);B.label('MEET ME AT THE PIG',0,3.1,-29,0,3,.42,{bg:'#7a2f2a',ink:'#ffe6b0',glow:1,both:.08});
   B.plaque('pig',2.2,-27.6,0,'Philbert','A bronze pig by the sculptor Eric Berg, and a working piggy bank. What you feed him goes to teaching kids about good food. Everybody in Philadelphia who has ever got lost in here has been told the same thing: meet me at the pig.');
   B.plaque('market',-3,-3,0,'The market','Farmers were already selling at 12th and Market when the Reading Railroad wanted the corner for its terminal, so the railroad built its trains upstairs and gave the market the ground floor. It opened in 1893. The trains stopped using the shed in 1984. The market never stopped at all. About 80 merchants trade here.');
   B.use(0,-27.7,1.8,'Feed the pig a dollar',()=>{if(!done('market')&&(S().stats.eat85||0)<=I.st.eat0){say('You first','Philbert doesn’t eat alone. Get yourself something from a stall.',3);I.task='<b>Reading Terminal Market</b>: eat something at any stall.';I.tell();return}if(!Ride.pay(1,'Philbert'))return;Snd.play('coin');const n=(I.st.pig=(I.st.pig||0)+1);if(n===3)I.sig('Philbert is full','Good luck for the rest of the day.',90);else say('Clink',['He looks pleased. He’d take another.','He’s always looked pleased. One more.'][n-1]||'He’s had enough. He’ll take it anyway.',2)});
   // the kitchen on the back wall
   const kx=-12.5,kz=-57.6;for(const [k,u] of[['s_grill',-2.2],['s_oven',-.6],['s_fridge',1],['s_soda',2.6]]){shop(B,k,kx+u,0,Z+.7,0);}B.hit(kx,Z+.6,3.6,.55,0,{low:1});g.bx(kx,0,kz,6.4,.95,.7,'#b9bec2');g.box(kx,.97,kz,6.6,.05,.9,'#d9dde0');B.hit(kx,kz,3.3,.45,0,{low:1});B.label('MARKET SHIFT · HELP WANTED',kx,3.3,Z+.2,0,5,.6,{bg:'#315b4b',ink:'#ffffff',glow:1});B.light(kx,3,kz+1,30);B.npc(kx+1.4,kz-.9,0,{hat:'cap',shirt:'#f2efe6',ghost:1});
   B.use(kx,kz+1.3,1.9,'Work a kitchen shift',()=>I.play('marketshift','Reading Terminal Market kitchen',s=>{if(s)say('Shift complete','Your kitchen score is saved.',3)}));
   B.npc(-2.4,-24.8,1.2,{},'Lunch regular',['Thirty-one years, same stool. Not this stool. That one. There’s somebody on it.','You get the pork, you walk it over here, you don’t make eye contact till you’re done.','My wife says meet her at the pig. I’ve been at the pig. She’s at the other pig.']);
   B.crowd([[-7.4,-4.4],[5.2,-4.5],[-16.4,-14.4],[8,-14.2],[-6,-23.6],[17.6,-24.2],[-19,-34.4],[6.4,-43.8],[-5.4,-53.8],[19.4,-44]]);
   for(const r of[[[0,-3],[0,-24.4],[-12.5,-24.4],[-12.5,-4,3]],[[12.5,-4],[12.5,-34.2,3],[0,-34.2],[.6,-55],[12.4,-54.4]],[[-25,-4],[-25,-54.6],[-12.5,-54.4,3],[-12.4,-14.2],[-25,-14.2]],[[25,-56],[25,-4,3],[12.7,-4],[12.6,-44.2],[25,-44.2]]])for(const f of[0,2])B.walker(r,{from:f})
  }});
 /* One stall: a counter across the front, a back wall full of stock, a canopy with its name. */
 function stall(B,x,z,s,name,kind,n){
  const g=B.g,[cs,wl,w2,c]=LOOK[kind],W=7.6,D=2.9,at=(u,v)=>[x+u*s,z+v*s],ry=s>0?0:PI,b=(u,y,v,w,h,d,col,o)=>{const q=at(u,v);g.box(q[0],y+h/2,q[1],w,h,d,col,o)},put=(k,u,y,v,r=0,k2=1)=>{const q=at(u,v);shop(B,k,q[0],y,q[1],ry+r,k2)},hit=(u,v,w,d,o)=>{const q=at(u,v);B.hit(q[0],q[1],w,d,0,o)};
  b(0,0,.06,W,3.5,.12,'#e9e4d6');hit(0,.05,W/2,.1);B.tex('tile').box(...(q=>[q[0],1.5,q[1]])(at(0,.13)),W,3,.03,'#f2efe6');
  const wide=cs==='s_produce'||cs==='s_flowers'?2.3:cs==='s_gon_box'?2.3:1.85;for(let u=-W/2+wide/2+.2;u<W/2-wide/2+.1;u+=wide)put(cs,u,0,D-.5);b(0,0,D-.95,W-.3,.5,.08,c);hit(0,D-.5,W/2,.5,{low:1,y1:1.2});for(const e of[-1,1]){b(e*(W/2-.03),0,D/2,.08,1.15,D,c);b(e*(W/2-.03),1.15,D/2,.12,.05,D,'#d9cdb4');hit(e*W/2,D/2,.08,D/2,{low:1});b(e*(W/2-.05),0,D-.05,.1,3.1,.1,'#2a2d31')}
  put(wl,-W/4,0,.4);put(w2,W/4,0,.4);if(cs!=='s_produce')put('s_register',W/2-.8,1,D-.5);
  // canopy and name
  b(0,3.05,D-.02,W+.1,.72,.14,c);b(0,3.0,D-.02,W+.2,.06,.2,'#e8c56a',{glow:.35});b(0,3.77,D/2,W,.06,D,'#4a4640');const q=at(0,D+.07);B.label(name,q[0],3.41,q[1],ry,Math.min(W-.4,name.length*.34+1),.56,{bg:c,ink:'#fff3d0',glow:1});
  for(const u of[-2.4,0,2.4]){const q=at(u,D-.7);g.cone(q[0],2.62,q[1],.2,.18,'#22262a');g.sph(q[0],2.6,q[1],.07,'#fff0c8',{glow:2.4});g.box(q[0],2.9,q[1],.02,.4,.02,'#222')}const l=at(0,D-.5);B.light(l[0],2.5,l[1],20,'#fff0d2',9);
  const k=at(n%2?1:-1,1.35);B.npc(k[0],k[1],ry,{shirt:n%3?'#f2efe6':c,hat:n%2?'cap':'none',ghost:1});
  const t=name[0]+name.slice(1).toLowerCase(),u=at(0,D+.9);for(const e of[-2.2,2.2]){const p=at(e,D+.9);B.use(p[0],p[1],1.9,t,()=>B.I.menu(t,'What are you having?',FOOD[kind]))}
 }

 /* ================= Independence Hall ================= */
 Indoors.add('indy',{
  ll:[39.94915,-75.15005],doors:[{n:'Independence Hall, the square side',door:{...(([x,z])=>({x,z}))(CityScale.project(39.94845,-75.15012)),a:.17},in:[0,-20.4,PI]}],start:[0,-2,0],sky:1.5,hue:'#fff2dd',hue2:'#b8a080',cell:1.1,
  build(B){
   const g=B.g,I=B.I,H=6.1,D=-12.4,C0=3.1,X=15.6,T=.5,wl='#e9e3d2',pan='#b4bdb2',wh='#f4efe2',blue='#a9b7b8',win=(ax,m,at,s,o={})=>{B.window(ax,m,at,s,1.35,1,4.5,{nu:3,nv:6,bar:.035,c:wh,light:46,...o});const b=(u,w,h,y,d,c)=>ax==='x'?g.box(u,y,at+s*.08,w,h,d,c):g.box(at+s*.08,y,u,d,h,w,c);b(m,1.9,.16,.92,.3,wh);b(m,1.9,.2,4.62,.2,wh)};
   // central hall
   B.floor(-C0,D,C0,0,0,'#b97a58','tile');B.ceil(-C0,D,C0,0,H,wl,{tex:'plaster'});B.wallx(-X-T,X+T,T/2,T,H,wl,[[0,2,3.2]],{tex:'plaster'});B.doors(0,.35,PI,1.9,3.1,{c:'#f0eadb'});B.hit(0,.4,1.2,.16);B.exit(0,-1.2,'Out to Chestnut Street',0);
   B.wallz(D,0,-C0-T/2,T,H,wl,[[-6.2,1.9,3.1]],{tex:'plaster',dado:wh,dh:1});
   for(const e of[-1,1]){for(const z of[-.5,-3.1,-9.3,D+.5]){B.col(e*(C0-.3),z,4.9,0,4.6)}g.box(e*(C0-.25),5.15,D/2,.6,.35,-D,wh);g.box(e*(C0-.3),5.75,D/2,.9,.3,-D,wh);for(let i=0;i<20;i++)g.box(e*(C0-.56),5.47,-.4-i*.61,.06,.34,.26,wh);g.box(e*(C0-.2),5.47,D/2,.5,.34,-D,wl)}
   B.m('i_chandelier',0,4.1,-6.2,0,.6);B.light(0,3.8,-3,40);B.light(0,3.8,-9.4,40);
   // three arches into the courtroom, one to the stair
   B.arcade('z',D,0,C0+T/2,T,0,H,[[-10.2,2.5,4.4],[-6.2,2.7,4.7],[-2.2,2.5,4.4]],wl,{ring:wh,rw:.22,base:wh});B.arcade('x',-C0,C0,D-T/2,T,0,H,[[0,3.3,4.8]],wl,{ring:wh,rw:.25,base:wh});
   B.label('ASSEMBLY ROOM',-C0+.04,3.45,-6.2,H90,1.7,.26,{bg:'#f4efe2',ink:'#3b3325'});
   B.floor(-C0-T,-7.2,-C0,-5.2,0,'#a87f56','wood');for(const z of[-10.2,-6.2,-2.2])B.floor(C0,z-1.36,C0+T,z+1.36,0,'#b08a62','wood');B.floor(-1.7,D-T,1.7,D,0,'#b97a58','tile');
   // the Assembly Room, 40 feet each way and 20 high
   {const a=-X,b=-C0-T,cx=(a+b)/2,cz=D/2;B.floor(a,D,b,0,0,'#a87f56','wood');B.ceil(a,D,b,0,H,'#f2ecdd',{tex:'plaster'});g.box(cx,H-.14,cz,b-a,.28,-D,'#f2ecdd');
    B.wall(a-T,D-T,a,0,H,pan);B.wall(a-T,D-T,b+T,D,H,pan);g.box(cx,H/2,-.04,b-a,H,.08,pan);g.box(b-.04,H/2+1.6,cz,.08,H-3.2,-D,pan);for(const z of[-2.6,-9.8])g.box(b-.04,1.6,z,.08,3.2,z===-2.6?5.2:5.2,pan);
    const pnl=(ax,m,at,s,w,y,h)=>{const q=(u,yy,ww,hh)=>ax==='x'?g.box(u,yy,at+s*.04,ww,hh,.05,'#c4ccc1'):g.box(at+s*.04,yy,u,.05,hh,ww,'#c4ccc1');q(m,y+h/2,w,h);const k=(u,yy,ww,hh)=>ax==='x'?g.box(u,yy,at+s*.07,ww,hh,.05,'#a3ada1'):g.box(at+s*.07,yy,u,.05,hh,ww,'#a3ada1');for(const e of[-1,1]){k(m+e*w/2,y+h/2,.06,h);k(m,y+h/2+e*h/2,w,.06)}};
    for(const [z,s] of[[-.08,-1],[D,1]]){for(const x of[-2.9,.0,2.9]){win('x',cx+x*1.35,z,s);for(const e of[-1,1])g.box(cx+x*1.35+e*.86,2.8,z+s*.14,.3,3.7,.1,'#5f7f62')}for(const x of[-1.95,1.95]){pnl('x',cx+x,z,s,1.3,1.2,3.4);pnl('x',cx+x,z,s,1.3,.15,.8)}g.box(cx,5.3,z+s*.14,b-a,.26,.26,wh);g.box(cx,5.75,z+s*.2,b-a,.5,.4,wh);g.box(cx,1.05,z+s*.06,b-a,.1,.12,wh)}
    for(const [x,s] of[[a,1],[b-.08,-1]]){g.box(x+s*.14,5.3,cz,.26,.26,-D,wh);g.box(x+s*.2,5.75,cz,.4,.5,-D,wh);for(const z of s>0?[-1.3,-11.1]:[-1.6,-3.9,-8.5,-10.8]){pnl('z',z,x,s,1.6,1.2,3.4);pnl('z',z,x,s,1.6,.15,.8)}for(const z of[-4.75,-7.65,-.2,D+.2])g.bx(x+s*.14,0,z,.24,5.2,.42,wh)}
    // the chair's end: two fireplaces and a frame behind the dais
    for(const z of[-2.9,-9.5]){g.bx(a+.25,0,z,.5,1.55,2.1,'#d9d2c2');g.box(a+.52,.62,z,.05,1.15,1.25,'#15110d');g.box(a+.56,.16,z,.3,.14,.9,'#3a2a1c');g.box(a+.35,1.62,z,.75,.12,2.5,wh);pnl('z',z,a+.1,1,1.7,2.1,2.5);B.hit(a+.3,z,.35,1.1,0,{low:1,y1:1.7})}
    g.box(a+.12,2.7,-6.2,.1,3.9,2,'#c9d0c6');g.gable?.(a+.25,4.9,-6.2,.3,.5,2.6,wh);B.m('i_dais',a+1.9,0,-6.2,H90,1,null,[1.6,1.2]);
    // thirteen tables in two blocks with an aisle, all turned to the chair
    for(const [x,z] of[[-10.6,-2],[-10.6,-4.3],[-10.6,-8.1],[-10.6,-10.4],[-8.5,-1.8],[-8.5,-4.2],[-8.5,-8.2],[-8.5,-10.6],[-6.5,-1.8],[-6.5,-4],[-6.5,-8.4],[-6.5,-10.6]])B.m('i_table76',x,0,z,-H90,.92);
    // the railing visitors stay behind, open in the middle
    for(const [p,q] of[[-.4,-5.2],[-7.2,D+.4]])B.rail(-5,p,-5,q,0,'#8a5c38','#9a6a44');B.m('i_chandelier',-9.5,4,-6.2,0,.75);for(const z of[-3.4,-9])for(const x of[-12.5,-6.6])B.light(x,4,z,34);
    B.m('i_table76',-12,0,-6.2,-H90,.95);B.use(-11.1,-6.2,1.8,'Sign the sheet',()=>sheet(I));
    B.plaque('chair',-12.4,-3.9,0,'The rising sun chair','George Washington sat in it for nearly three months in 1787. As the last delegates signed the Constitution, Benjamin Franklin said he had often looked at the sun carved on its back without being able to tell whether it was rising or setting, and that now he had the happiness to know it was a rising sun.');
    B.plaque('room',-4.3,-3.6,0,'The Assembly Room','The Declaration of Independence was adopted in this room in July 1776, and the Constitution was signed in it eleven years later. The states sat at tables with an aisle down the middle, the northern ones to the north and the southern ones to the south. Most of what you see is of the period rather than original, but the chair is the chair.');
    B.npc(-9.4,-5.5,1.2,{hat:'ben',shirt:'#6a4a3a',pants:'#d8ccb0'},'Not actually Ben',['People ask me if it was hot. It was July. They kept the windows shut so nobody could hear. Of COURSE it was hot.','I do this five days a week. On the sixth day I wear sweatpants and speak to no one.','Go on, sign the visitor sheet. It’s that table up front by the chair. Big letters. Tradition.']);B.crowd([[-4.3,-8.6],[-4.2,-10.4],[-4.4,-1.5]])}
   // the Supreme Court chamber
   {const a=C0+T,b=X,cx=(a+b)/2,cz=D/2;B.floor(a,D,b,0,0,'#b08a62','wood');B.ceil(a,D,b,0,H,'#f2ecdd',{tex:'plaster'});B.wall(b,D-T,b+T,0,H,blue);B.wall(a-T,D-T,b+T,D,H,blue);g.box(cx,H/2,-.04,b-a,H,.08,blue);
    for(const [z,s] of[[-.08,-1],[D,1]]){for(const x of[-3.9,0,3.9])win('x',cx+x,z,s);g.box(cx,5.6,z+s*.18,b-a,.4,.36,wh);g.box(cx,1.05,z+s*.06,b-a,.1,.12,wh);for(const x of[-5.8,-1.95,1.95,5.8])g.bx(cx+x,0,z+s*.12,.5,5.4,.24,wh)}for(const z of[-2.3,-10.1])win('z',z,b,-1);g.box(b-.18,5.6,cz,.36,.4,-D,wh);
    const wd=B.tex('wood'),c='#8a5a36';wd.bx(b-1,0,-6.2,1.9,.55,5.4,c);wd.bx(b-2,0,-6.2,.16,1.5,5.6,c);g.box(b-2,1.55,-6.2,.4,.07,5.8,'#6a4026');B.hit(b-1,-6.2,1.1,2.8);for(const z of[-4.6,-6.2,-7.8]){g.bx(b-.9,.55,z,.6,.5,.6,'#7a2f2a');g.box(b-.62,1.4,z,.08,1.1,.6,'#6a4026')}
    B.pic(b-.1,3.9,-6.2,-H90,1.7,1.7,(k,w,h)=>{k.fillStyle='#23344a';k.fillRect(0,0,w,h);k.fillStyle='#d9b04a';k.beginPath();k.moveTo(w*.3,h*.25);k.lineTo(w*.7,h*.25);k.lineTo(w*.7,h*.55);k.quadraticCurveTo(w*.68,h*.75,w*.5,h*.82);k.quadraticCurveTo(w*.32,h*.75,w*.3,h*.55);k.fill();k.fillStyle='#2f5a8a';k.fillRect(w*.33,h*.28,w*.34,h*.14);k.fillStyle='#5a3a20';k.fillRect(w*.33,h*.45,w*.34,h*.1);k.fillStyle='#3f7a3a';k.fillRect(w*.37,h*.58,w*.26,h*.12)},{px:256});
    for(const [z,s] of[[-1.5,-1],[-10.9,1]]){for(let r=0;r<2;r++){wd.bx(cx+1.6,0,z-s*(.35-r*.0)+s*(r*.9-.5),4.6,.45+(1-r)*.25,.5,c)}wd.bx(cx+1.6,0,z+s*1.05,4.9,1.05,.1,c);g.box(cx+1.6,1.08,z+s*1.05,5,.07,.24,'#6a4026');B.hit(cx+1.6,z+s*.1,2.5,1.05,0,{low:1})}
    // the cage the accused stood in
    const qx=5.9,qz=-6.2;wd.bx(qx,0,qz,1.7,.2,1.7,c);for(const e of[-1,1])for(let i=0;i<9;i++){const u=(i-4)*.2;g.box(qx+u,1.25,qz+e*.82,.035,1.1,.035,'#2a2622');g.box(qx+e*.82,1.25,qz+u,.035,1.1,.035,'#2a2622')}for(const e of[-1,1]){wd.bx(qx,0,qz+e*.82,1.72,.72,.07,c);wd.bx(qx+e*.82,0,qz,.07,.72,1.72,c)}B.hit(qx,qz,.9,.9,0,{low:1,y1:1.8});wd.bx(9.3,0,qz,1.8,.78,2.6,'#3f6a4a');B.hit(9.3,qz,.9,1.3,0,{low:1});
    for(const x of[6.4,12])for(const z of[-3.4,-9])B.light(x,4.2,z,32);B.m('i_chandelier',cx,4.1,-6.2,0,.7);
    B.plaque('court',4.9,-9.7,0,'The courtroom','Pennsylvania’s Supreme Court met here. The King’s coat of arms was torn down from above the bench in 1776, and the state hung its own, painted by George Rutter, in 1785. The accused stood in the cage. It’s where “to stand trial” comes from, they’ll tell you.');B.use(5.9,-4.7,1.5,'Stand in the dock',()=>say('In session','Pennsylvania v. somebody who left a wagon on the pavement overnight.',3));B.crowd([[7.6,-4],[7.4,-8.6]])}
   // the tower stair
   {const Z=-22,a=-4.6,b=4.6,z0=D-T;B.floor(a,Z,b,z0,0,'#b97a58','tile');B.ceil(a,Z,b,z0,11,wl,{tex:'plaster'});for(const [x0,x1] of[[a-.4,a],[b,b+.4]])B.wall(x0,Z,x1,z0,11,wl,{tex:'plaster'});B.wall(a,z0-.05,b,z0,11-H,wl,{y:H});B.wallx(a-.4,b+.4,Z-.2,.4,11,wl,[[0,1.9,3]],{tex:'plaster'});B.doors(0,Z-.05,0,1.8,2.9,{c:'#f0eadb'});B.hit(0,Z-.1,1.2,.16);B.exit(0,Z+1.1,'Out to the square',1);
    const st='#8a5c3a';B.stairs(2.9,-19.6,b,-14,3.2,0,'z',st,{tex:'wood'});B.floor(a,Z+.0,b,-19.6,3.2,st,'wood',.25);B.rail(2.9,-19.6,2.9,-14.2,1.6,'#4a2c18',wh);B.I.box.pop();B.hit(2.85,-17,.08,2.9,0,{y0:0,y1:2.2});B.hit(2.85,-18.4,.08,1.3,0,{y0:1.5,y1:4.4});B.rail(a,-19.6,2.9,-19.6,3.2,'#4a2c18',wh);B.stairs(a,-19.6,-2.9,-14,3.2,6.4,'z',st,{tex:'wood'});B.m('i_velvet',-3.7,3.2,-19.9,0,1.3,null,0);B.hit(-3.7,-19.8,.9,.12,0,{y0:3.2,y1:4.4});B.hit(-3.75,-16.8,.85,2.8,0,{y0:0,y1:3});
    B.window('x',0,Z+.02,1,1.9,4.2,8.2,{round:1,nu:4,nv:6,bar:.04,c:wh,light:110});for(const e of[-1,1])B.window('x',e*1.9,Z+.02,1,1.1,4.2,7,{nu:3,nv:5,bar:.04,c:wh,light:40});for(const x of[-2.6,-1.15,1.15,2.6])B.M.add('i_column',x,4.1,Z+.25,1.6,3.2,1.6,0,propCol);B.light(0,8,-17,70);B.light(0,3,-15,26);B.use(-3.4,-20.6,1.4,'Look up the stairwell',()=>say('The bell tower','The Liberty Bell hung up there until the 1840s. The stairs are roped off. The rope is load-bearing, socially.',4),{y:3.2})}
   B.plaque('indy',-2.1,-11.5,0,'The building','It was the Pennsylvania State House. The Liberty Bell hung in its steeple, and Pennsylvania’s government moved out in 1799, a year before the capital moved to Washington. The city bought the building in 1816, for the price of not having it torn down.');
   B.npc(1.8,-7.8,-1.2,{shirt:'#5a6a4a',pants:'#4a4436',hat:'cap'},'Park ranger',['Next tour’s in ten minutes. The one before it was in ten minutes too.','No, the treasure map is not on the back. I have looked.','Assembly Room on your left, court on your right. Washington’s chair is the one nobody’s sitting in.']);B.crowd([[-1.4,-3.6],[1.5,-10.8]]);B.walker([[-.6,-2.6],[-.5,-14.5,4],[.6,-14.2],[.5,-2.8,3]])
  }});
 const sheet=I=>{const L=['Large enough to read from London','Small and neat','Just an X'];UI.card(`<h2>The sheet’s waiting</h2><p class="lead">There’s a quill. There’s ink. There’s a line forming.</p><div class="list">${L.map((t,i)=>`<button data-i="${i}"><span>${t}</span><em>✒</em></button>`).join('')}</div>`);$('card').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{UI.card(null);I.sig('Signed',['Mr. Hancock would like a word. Admiring.','Nobody will ever find it. That was the idea.','It’s legal. You checked.'][+b.dataset.i],130)})};

 /* ================= City Hall ================= */
 Indoors.add('cityhall',{
  ll:[39.95325,-75.16345],hi:'Nearly 700 rooms. You can see four of them.',start:[0,-2.2,0],sky:1.5,hue:'#ffecc8',hue2:'#b89c78',shine:true,cell:1.4,
  build(B){
   const g=B.g,I=B.I,C0=3.3,H=6.2,Z=-46,mah='#5b2f1e',gold='#c9a24a',cream='#e9e0ca',tile='#d8c48c',V=-11;
   // the north vestibule: sandstone walls, veined blue marble, red granite columns three feet thick
   B.shell(-7,7,V,9.2,'#e0d2b2',{tex:'stone',open:1,door:3,dh_:3.6,top:'#e6dabd',ttex:'stone',trim:'#8a3f34'});B.floor(-7,V,7,0,0,'#dcd2bd','marble');for(const e of[-1,1]){for(const z of[-2.4,-8.6]){const t=B.tex('marble');t.cyl(e*4.6,.9,z,.457,6.2,'#a8574a',{hi:1});g.bx(e*4.6,0,z,1.3,.9,1.3,'#5c5a58');g.cyl(e*4.6,7,z,.62,.3,'#e9dcb8',{hi:1});g.bx(e*4.6,7.3,z,1.5,.5,1.5,'#e9dcb8');B.hit(e*4.6,z,.62,.62)}B.tex('marble').box(e*6.97,2.6,V/2,.08,4.2,-V-1.4,'#5a6a8c');g.box(e*6.9,4.8,V/2,.2,.24,-V,'#e9dcb8')}for(const z of[-2.4,-8.6])g.box(0,8.2,z,14,.9,1,'#e9dcb8');g.cyl(0,.004,V/2,2.3,.008,'#8a3f34',{hi:1});g.cyl(0,.006,V/2,2.05,.008,'#dcd2bd',{hi:1});g.cyl(0,.008,V/2,.9,.008,'#5a6a8c',{hi:1});
   B.m('i_chandelier',0,6.2,V/2,0,1.1);B.light(0,5.6,V/2,80);B.light(-4,4,V/2,20);B.light(4,4,V/2,20);B.arcade('x',-7,7,V-.25,.5,0,9.2,[[0,4.6,5.4]],'#e0d2b2',{tex:'stone',ring:'#e9dcb8'});
   B.plaque('hall',-2.9,-3.4,0,'City Hall','Built between 1871 and 1901 to designs by John McArthur Jr. and Thomas Ustick Walter. It has almost 700 rooms. At 548 feet it was meant to be the tallest building in the world, and by the time it was finished it was the tallest one you could live or work in. The tower has no steel in it. It is masonry all the way.');
   // the corridor: glazed yellow tile to head height, plaster above
   const z0=V-.5,co={tex:'plaster',dado:tile,dtex:'tile',dh:2.3,trim:gold,base:'#7a5a3a'};B.floor(-C0,Z,C0,z0,0,'#e4dac4','terrazzo');B.ceil(-C0,Z,C0,z0,H,cream,{tex:'plaster'});B.floor(-2.3,z0,2.3,V,0,'#dcd2bd','marble');for(const e of[-1,1])B.floor(Math.min(e*C0,e*(C0+.5)),-23.6,Math.max(e*C0,e*(C0+.5)),-21,0,'#e4dac4','terrazzo');
   B.wallz(Z,z0,-C0-.25,.5,H,cream,[[-22.3,2.6,3.6]],co);B.wallz(Z,z0,C0+.25,.5,H,cream,[[-22.3,2.6,3.6]],co);B.wall(-C0-.5,Z-.4,C0+.5,Z,H,cream,{...co});
   for(const e of[-1,1]){g.box(e*(C0-.14),H-.3,(Z+z0)/2,.3,.5,z0-Z,gold);g.box(e*(C0-.4),H-.12,(Z+z0)/2,.5,.24,z0-Z,cream);g.box(e*(C0-.9),.005,(Z+z0)/2,.16,.008,z0-Z,'#8a3f34')}for(let i=0;i<7;i++){const z=-14-i*4.9;g.box(0,H-.2,z-1.2,C0*2,.4,.3,cream);g.box(0,H-1,z,.04,1.4,.04,gold);g.sph(0,H-1.9,z,.3,'#fff0cc',{glow:1.3});g.cyl(0,H-1.62,z,.18,.1,gold);B.light(0,H-2.2,z,40)}
   const dr=(x,z,t)=>{const s=-Math.sign(x);g.bx(x-s*.0,0,z,.16,3.1,1.7,mah);g.box(x+s*.1,1.4,z,.04,2.5,1.2,'#7a4a30');g.box(x+s*.12,2.1,z,.03,1.1,.9,'#e9dcb0',{glow:.35});g.sph(x+s*.16,1.1,z+.5,.05,gold);if(t)B.label(t,x+s*.14,3.4,z,s*H90,1.5,.26,{bg:'#2a2118',ink:'#ffd98a'})};
   dr(-C0,-34,'CAUCUS ROOM');dr(-C0,-40.5,'ROOM 412');dr(C0,-33.6,'ROOM 415');dr(C0,-41,'ROOM 417');for(const z of[-15.5,-28.5,-37.4])for(const e of[-1,1])B.pic(e*(C0-.02),3.7,z,-e*H90,1.2,1.5,paint85(3+Math.round(-z)+e));
   B.label('MAYOR’S RECEPTION ROOM',-C0+.05,4.1,-22.3,H90,2.9,.34,{bg:'#2a2118',ink:'#ffd98a',glow:.8});B.label('CONVERSATION HALL',C0-.05,4.1,-22.3,-H90,2.5,.34,{bg:'#2a2118',ink:'#ffd98a',glow:.8});
   // the Mayor's Reception Room, 50 feet square and 30 high
   {const b=-C0-.5,a=b-15.2,t=-14.7,d=t-15.2,h=9.1,cx=(a+b)/2,cz=(t+d)/2,mar='#7a2f33';B.floor(a,d,b,t,0,'#d6c8b0','terrazzo');B.tex('carpet').box(cx,.012,cz,10.5,.02,10.5,'#8d2a2c');g.box(cx,.008,cz,11,.02,11,gold);
    const o={dado:mah,dtex:'wood',dh:2.6,trim:gold,base:'#3f6a55'};B.wall(a-.4,d,a,t,h,mar,o);B.wall(a-.4,d-.4,b,d,h,mar,o);B.wall(a-.4,t,b,t+.4,h,mar,o);g.box(b-.03,(h+3.6)/2+.1,cz,.06,h-3.7,15.2,mar);for(const z of[(t-21)/2,(d-23.6)/2])g.box(b-.05,1.3,z,.1,2.6,Math.abs(z<cz?d+23.6:t+21),mah);
    for(const [x,z] of[[a+.7,t-.7],[a+.7,d+.7],[b-.7,t-.7],[b-.7,d+.7],[a+.7,cz-3.4],[a+.7,cz+3.4]]){B.tex('marble').cyl(x,1,z,.36,6.2,'#b0463c',{hi:1});g.bx(x,0,z,.95,1,.95,mah);g.cyl(x,7.1,z,.5,.5,gold,{hi:1});g.bx(x,7.6,z,1.1,.3,1.1,gold);B.hit(x,z,.48,.48)}
    for(const e of[[cx,t-.15,15.2,.3],[cx,d+.15,15.2,.3],[a+.15,cz,.3,15.2],[b-.15,cz,.3,15.2]])g.box(e[0],8.1,e[1],e[2],.5,e[3],gold);B.coffers(a,d,b,t,h,6,6,.6,gold,'#2f4f86',{edge:'#e9d08a',rose:gold});
    for(const z of[cz-5.2,cz,cz+5.2])B.window('z',z,a+.03,1,2,2.9,7.4,{c:mah,nu:2,nv:3,light:60});B.m('i_chandelier',cx,5.6,cz,0,1.9);for(const [u,v] of[[-4,-4],[4,-4],[-4,4],[4,4]])B.light(cx+u,5,cz+v,46,'#ffe0ac');
    for(let i=0;i<5;i++){const x=a+2.2+i*2.7;B.pic(x,4.7,d+.06,0,1.5,2,paint85(3+i*5));B.pic(x,4.7,t-.06,PI,1.5,2,paint85(33+i*5))}B.m('i_mdesk',a+2.6,0,cz,H90,1.3);for(const z of[cz-4.6,cz+4.6])for(const x of[cx-2,cx+1.6])pew(B,x,z,2.6,0,mah);
    B.plaque('mayor',b-2.2,t-2,0,'Portraits of the mayors','The Mayor’s Reception Room is 50 feet square and 30 feet high, hung with portraits of the mayors of Philadelphia, under a blue and gold ceiling and a lot of mahogany. There is one gap on the wall. The plate under it says GRIDLEY, 1973 TO, and then it stops.');
    B.npc(a+5,cz+2.2,1.2,{hat:'none'},'City archivist',['Every mayor gets a portrait. Some of them got two, and one of them asked for a third.','The room next door is the Caucus Room. It’s where they agree on things before they disagree about them.','That gap? He never sat for it. He said he didn’t have the time. Then he said he had all of it.'])}
   // Conversation Hall, 42 by 46 feet and 30 high
   {const a=C0+.5,b=a+12.9,t=-15.3,d=t-14.1,h=9.25,cx=(a+b)/2,cz=(t+d)/2,ma='#e6dcc6';B.floor(a,d,b,t,0,'#efe8d8','marble');const o={tex:'marble',dado:'#8f5a48',dtex:'marble',dh:1.4,trim:gold};B.wall(b,d,b+.4,t,h,ma,o);B.wall(a,d-.4,b+.4,d,h,ma,o);B.wall(a,t,b+.4,t+.4,h,ma,o);g.box(a+.03,(h+3.6)/2+.1,cz,.06,h-3.7,14.1,ma);for(const [p,q] of[[t,-21],[-23.6,d]])g.box(a+.05,1.9,(p+q)/2,.1,3.8,p-q,ma);
    for(const [x,z,ry] of[[cx-4,d+.3,0],[cx,d+.3,0],[cx+4,d+.3,0],[cx-4,t-.3,0],[cx,t-.3,0],[cx+4,t-.3,0],[b-.3,cz-4.4,0],[b-.3,cz+4.4,0]]){g.bx(x,1.4,z,.9,5.6,.5,gold);B.tex('marble').bx(x,1.5,z,.7,5.3,.62,'#c98a6a')}
    for(const [x,z,w,q] of[[cx,d+.25,12.9,.5],[cx,t-.25,12.9,.5],[b-.25,cz,.5,14.1],[a+.25,cz,.5,14.1]]){g.box(x,7.3,z,w,.5,q,gold);g.box(x,7.75,z,w*1,.4,q*1.3,ma)}
    // the dome, and relief portraits round its foot
    B.ceil(a,d,b,t,h,ma);g.cyl(cx,h-.35,cz,5.6,.3,gold,{hi:1});g.cyl(cx,h-.4,cz,5.3,.1,'#3a5a86',{hi:1});for(let i=0;i<16;i++){const k=i/16*TAU;g.box(cx+Math.cos(k)*2.9,h-.46,cz+Math.sin(k)*2.9,4.6,.1,.14,gold,{ry:-k})}for(let i=0;i<8;i++){const k=(i+.5)/8*TAU,x=cx+Math.cos(k)*4.3,z=cz+Math.sin(k)*4.3;g.cyl(x,h-.52,z,.55,.1,'#efe4cc',{hi:1});g.sph(x,h-.56,z,.3,'#d8c8a4',{sy:.35})}g.cyl(cx,h-.55,cz,.9,.2,gold,{hi:1});
    B.m('i_chandelier',cx,4.7,cz,0,2.7);B.light(cx,4,cz,120,'#ffe6b8');for(const e of[-1,1])for(const q of[-1,1])B.light(cx+e*4,5,cz+q*4.6,36);
    // the fireplace, in Tennessee marble and onyx
    B.tex('marble').bx(b-.45,0,cz,.9,3.1,3.2,'#a85c4c');g.box(b-.92,.95,cz,.06,1.7,1.7,'#15110d');g.box(b-.5,3.2,cz,1.2,.22,3.7,'#e6c790');B.pic(b-.1,5.2,cz,-H90,2,2.4,paint85(18));B.hit(b-.5,cz,.55,1.7);for(const z of[cz-3,cz+3])pew(B,cx+1,z,3,0,mah);
    B.m('i_penn',cx,0,cz,-H90,.46,null,[.8,.8,4]);B.plaque('penn',a+2.4,cz-1.9,0,'William Penn, the big one','The bronze Penn on top of the tower is 37 feet tall and weighs 53,348 pounds. He was made by Alexander Milne Calder, whose son and grandson were sculptors too. This one is a good deal smaller, and nobody has ever put a jersey on him. Officially.');
    B.plaque('conv',a+2.2,t-2,0,'Conversation Hall','Forty-two feet wide, 46 long and 30 high. The relief portraits are of early Philadelphians: Mifflin, Morris, Rush, Biddle, Rawle, Evans, Cope and Shippen. Offices were built into it for decades. Then somebody took them out again and found a room.');B.crowd([[cx-2.6,cz+4.4],[cx+3.4,cz-4.6]])}
   // the marriage bureau, because everybody is always there for the marriage bureau
   pew(B,2.55,-30.6,2.8,H90);B.npc(2.1,-33,-H90,{body:'f',shirt:'#f4f0e6',pants:'#f4f0e6',pose:'wave'},'Bride',['We’re NEXT! We’ve been next since ten thirty.','My mother’s on the El. If they call our number, stall.']);B.npc(2.2,-34.3,-H90,{body:'m',shirt:'#22262e',pants:'#22262e'},'Groom',['Do I look okay? Don’t tell me.','We came for a parking permit. It got away from us.']);
   B.crowd([[-2.2,-18.2],[5,-6],[-2.3,-36.6]]);B.walker([[-1,-3],[-1.2,-42,5]],{shirt:'#24324a'});B.walker([[1.1,-42,4],[1,-14],[-4.4,-5.6,4],[.9,-13.6]],{from:1});
   // the tower elevator
   g.bx(0,0,Z+.08,3.2,3.9,.3,gold);for(const e of[-1,1]){g.bx(e*.62,0,Z+.26,1.16,3.2,.06,'#3a3f45');for(let i=0;i<5;i++)g.bx(e*.62+(i-2)*.2,.3,Z+.3,.03,2.6,.03,gold);B.m('i_velvet',e*2,0,Z+2.3,H90,1,null,[1,.15])}B.label('TOWER',0,4.35,Z+.1,0,2.2,.5,{bg:'#2a2118',ink:'#ffd98a',glow:1});B.light(0,3.6,Z+2.6,34);
   B.npc(2.6,Z+3.6,-.6,{hat:'conductor',shirt:'#1b2a44',pants:'#1b2a44'},'Tower guide',['Four at a time. It’s a small elevator and it’s an old elevator, and it’s doing its best.','The deck’s about five hundred feet up. You can’t see Penn from it. You can see what he sees.']);
   B.plaque('tower',-2.5,Z+5,0,'The tower','The observation deck sits just under Penn’s feet, about 500 feet up, and the elevator to it is so small that only a handful of visitors ride at once. For most of a century nobody would build higher than his hat. The first tower that did went up in 1987, and a lot of people will tell you exactly what happened to the teams after that.');
   B.use(0,Z+1.5,1.8,'Take the elevator up',()=>Deck.up())
  }});

 /* ---- the real tower's deck: the walk round the lantern under Penn, 149.8 m over the street ---- */
 const Deck=(()=>{
  const K=FriendKit,IN=2.9,OUT=3.95,UP=149.8;let t=null,G=null,zoom=false,saw='';
  const SEEN=[[0,'North Broad Street, all the way to Temple'],[25,'Kensington and the El'],[62,'The Ben Franklin Bridge'],[92,'Market Street, Old City, and Camden across the river'],[125,'Society Hill and Penn’s Landing'],[172,'South Broad Street, the stadiums, the Navy Yard'],[215,'Point Breeze and the refinery tanks'],[255,'The Schuylkill and University City'],[282,'30th Street Station'],[318,'The Parkway and the Art Museum'],[360,'North Broad Street, all the way to Temple']];
  const ring=(x,z)=>{const dx=x-t.x,dz=z-t.z,d=Math.hypot(dx,dz)||1,r=clamp(d,IN,OUT);return{x:t.x+dx/d*r,y:t.y,z:t.z+dz/d*r}};
  const under={move(dx,dz){const q=ring(P.x+dx,P.z+dz);P.x=q.x;P.z=q.z;P.y=t.y;return true},footing:(x,z)=>({...ring(x,z),level:0}),sample:(x,z,l)=>l?null:t.y,surface:()=>t.y,deckAt:()=>null,settle(){},indoors:()=>false,ground:()=>({h:t.y,level:0,deck:false})};
  const within=f=>{const was={};for(const k in under){was[k]=Rebuild[k];Rebuild[k]=under[k]}COL.get=()=>undefined;try{return f()}finally{delete COL.get;Object.assign(Rebuild,was)}};
  for(const k of['walk','camera']){const f=Hero[k];Hero[k]=(...a)=>{if(!t)return f(...a);const v=k==='walk'&&zoom?a.map((q,i)=>i===1||i===2?0:q):a;within(()=>f(...v));if(k==='camera'&&zoom){W.cam.fov=14;W.cam.updateProjectionMatrix()}}}
  const at=()=>Landmarks.top;
  function up(){
   UI.fade(async()=>{
    SideRoom.drop();await Quests.go('in-cityhall');const q=at();if(!q){say('Out of order','The elevator came back down. Try it again in a minute.',3);return}
    t={x:q.x,y:q.y+UP,z:q.z};G=new T3.Group();const g=new GB();for(let i=0;i<4;i++){const a=i*H90+.6,x=Math.sin(a)*3.85,z=Math.cos(a)*3.85;g.cyl(x,0,z,.05,1.15,'#39423f');g.box(x,1.28,z,.18,.2,.42,'#6f7d86',{ry:a});g.box(x+Math.sin(a)*.2,1.28,z+Math.cos(a)*.2,.14,.12,.1,'#1c2226',{ry:a})}G.add(g.mesh());G.position.set(t.x,t.y,t.z);Gfx.adopt(G);W.scene.add(G);
    Object.assign(P,{x:t.x,y:t.y,z:t.z-3.5,yaw:0,pitch:-.12,vy:0,kx:0,kz:0});K.trail.length=0;Rebuild.level=0;if(!done('cityhall')){s85().inn.cityhall.sig=1;Ride.earn(150,'The top of City Hall');Skills.award(150);Snd.play('win');if(S().track==='in-cityhall')S().track=null;Ride.store()}say('The top of City Hall','You can see where everybody lives. Walk round, and use the binoculars.',5)
   },'<small>Four visitors at a time</small>Going up',.8)
  }
  function off(){t=null;zoom=false;saw='';if(G)disposeTree(G);G=null}
  const down=()=>UI.fade(async()=>{off();await Quests.go('in-cityhall')},'Going down',.5);
  K.uses.push(add=>{
   if(!t)return;const a=Math.atan2(P.x-t.x,P.z-t.z);
   if(zoom){add(P.x,P.y,P.z,3,'Step back from the binoculars',()=>{zoom=false});return}
   for(let i=0;i<4;i++){const b=i*H90+.6;if(Math.abs(angDiff(a,b))<.3)add(t.x+Math.sin(b)*3.85,t.y,t.z+Math.cos(b)*3.85,1.6,'Look through the binoculars',()=>{zoom=true;P.yaw=b+PI;P.pitch=-.04})}
   for(const b of[PI,0])add(t.x+Math.sin(b)*2.9,t.y,t.z+Math.cos(b)*2.9,1.5,'Take the elevator down',down)
  });
  function update(){
   if(!t)return;if(Math.hypot(P.x-t.x,P.z-t.z)>12||Math.abs(P.y-t.y)>6){off();return}
   if(zoom){const a=(-P.yaw*180/PI%360+360)%360,b=SEEN.reduce((m,q)=>Math.abs(q[0]-a)<Math.abs(m[0]-a)?q:m);if(b[1]!==saw){saw=b[1];say('You can see',saw,2.4)}}
  }
  return{up,down,off,update,get on(){return t}}
 })();
 return{init(){},update(){Deck.update()},Deck}
})();
SideStories.parts.push(Downtown);
