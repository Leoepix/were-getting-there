/* Street furniture for the 1:1 map: signals, signs, streetlights and poles all over the city, and the bins, racks,
   shelters and bike docks of the corner at 18th and Walnut. js/street-place.js decides where signals, signs and
   poles stand, tile by tile, from the road as it is; map/street/<page>.json holds the rest. This file has the
   models and shows what is near. Every kind is one instanced draw, whatever the count, and has a plain version
   for further away. Metres, x east, z south, a model's front is +z.
   /?nostreet turns it off, /?start=18th opens the first corner. */
'use strict';
const StreetDetails=(()=>{
 const T=T3,on=!new URLSearchParams(location.search).has('nostreet');
 /* City of Philadelphia traffic engineering standards: signal housings federal yellow, black inside the visors,
    posts and arms National Park Service brown. Hydrants in service are orange. */
 const BROWN='#4b382b',YELLOW='#efb31c',BLACK='#1b1d20',STEEL='#9aa1a5',GREEN='#0c6b43',ORANGE='#e8681c',GLASS='#dfeef2',WOOD='#6d5a48',WOOD2='#5b4a3b';
 const LIT={red:'#ff2f22',amber:'#ffb01f',green:'#25f08a'},UNLIT={red:'#3d1210',amber:'#40300e',green:'#0d3324'};
 const v=(x,y,z)=>V3(x,y,z);
 const M={
  /* 20 ft post, 42 in of it buried */
  post(g){g.cyl(0,0,0,.17,.12,BROWN);g.cyl(0,.12,0,.12,.3,BROWN);g.cyl(0,.4,0,.075,4.55,BROWN);g.sph(0,4.97,0,.1,BROWN,{sy:.8})},
  post13(g){g.cyl(0,0,0,.17,.12,BROWN);g.cyl(0,.12,0,.12,.3,BROWN);g.cyl(0,.4,0,.075,3.5,BROWN);g.sph(0,3.92,0,.1,BROWN,{sy:.8})},
  /* three 12 in lenses in one housing, hung beside the post; the lenses are drawn separately */
  head(g){
   for(const y of [-.36,0,.36]){
    g.box(0,y,0,.36,.345,.24,YELLOW);g.add('cyl',0,y,.125,.165,.02,.165,BLACK,{rx:Math.PI/2});
    for(const [x,h,r] of [[0,.165,0],[-.118,.115,.8],[.118,.115,-.8]])g.box(x,y+h,.23,.15,.022,.22,YELLOW,{rz:r});
    for(const s of [-1,1])g.box(s*.162,y+.02,.215,.022,.16,.19,YELLOW)
   }
   for(const y of [-.56,.56])g.box(0,y,-.02,.1,.06,.1,YELLOW)
  },
  arm(g){for(const y of [-.56,.56])g.rod(v(0,y,0),v(0,y,.32),.028,BROWN)},
  ped(g){g.box(0,0,0,.44,.46,.2,YELLOW);g.box(0,0,.102,.38,.4,.01,BLACK);g.box(0,.235,.16,.46,.025,.14,YELLOW);for(const s of [-1,1])g.box(s*.225,.06,.15,.02,.34,.12,YELLOW);g.rod(v(0,0,-.1),v(0,0,-.3),.03,BROWN)},
  button(g){g.box(0,1.05,.1,.13,.2,.07,YELLOW);g.add('cyl',0,1.03,.145,.035,.03,.035,STEEL,{rx:Math.PI/2})},
  /* roadway light on a bracket: the arm reaches out over +z */
  cobra(g,o={}){
   const h=o.h||9.1,a=o.a||2.2,c=o.c||STEEL;
   g.cyl(0,0,0,.2,.1,c);g.cyl(0,.1,0,.15,.75,c);g.cyl(0,.85,0,.1,h*.5-.85,c);g.cyl(0,h*.5,0,.075,h*.5,c);g.sph(0,h,0,.09,c);
   let p=v(0,h-.55,0);for(let i=1;i<=5;i++){const t=i/5,q=v(0,h-.55+.62*Math.sin(t*1.5),a*t);g.rod(p,q,.042,c);p=q}
   g.box(0,p.y+.02,p.z+.26,.27,.11,.62,'#6e7579');g.box(0,p.y-.045,p.z+.3,.2,.03,.42,'#fff0cf',{glow:-3.2});g.box(0,p.y+.1,p.z+.1,.07,.07,.07,BLACK)
  },
  /* Center City's sidewalk light, about 16 ft; its outline is a guess: fluted base, slim shaft, an acorn globe under a cap */
  acorn(g){
   const c='#24423a';g.cyl(0,0,0,.21,.12,c);g.cyl(0,.12,0,.165,.5,c);g.cone(0,.6,0,.16,.35,c);g.cyl(0,.6,0,.055,3.45,c);g.cyl(0,2.9,0,.075,.05,c);
   g.cyl(0,4.05,0,.14,.08,c);g.sph(0,4.4,0,.23,'#fff1d2',{sy:1.3,glow:-2.6});g.cone(0,4.62,0,.2,.2,c);g.sph(0,4.84,0,.045,c)
  },
  /* the same light on two arms, for the middle of a wide street */
  twin(g){M.cobra(g);const a=2.2,h=9.1;let p=v(0,h-.55,0);for(let i=1;i<=5;i++){const t=i/5,q=v(0,h-.55+.62*Math.sin(t*1.5),-a*t);g.rod(p,q,.042,STEEL);p=q}g.box(0,p.y+.02,p.z-.26,.27,.11,.62,'#6e7579');g.box(0,p.y-.045,p.z-.3,.2,.03,.42,'#fff0cf',{glow:-3.2})},
  d30(g){M.cobra(g,{h:8.1,c:BROWN})},
  /* a wood pole, 35 ft with 6 of them buried; its crossarm lies across the wires, which run along the kerb */
  wood(g){g.cyl(0,0,0,.15,4.6,WOOD);g.cyl(0,4.6,0,.12,4.4,WOOD);g.box(0,8.55,0,.1,.12,2.2,WOOD2);for(const z of [-.95,0,.95]){g.cyl(0,8.61,z,.045,.13,'#8a9696')}g.rod(v(0,7.8,0),v(0,8.5,.62),.025,WOOD2);g.rod(v(0,7.8,0),v(0,8.5,-.62),.025,WOOD2);g.box(.16,5.9,0,.07,.5,.16,'#5a5f62');g.cyl(0,3.1,0,.156,.09,'#d9d5c6')},
  can(g){g.cyl(.36,6.75,0,.23,.8,'#8d9598');g.cyl(.36,7.55,0,.24,.05,'#767e81');g.cyl(.36,7.6,0,.04,.16,'#8a5b3a');g.box(.13,7.15,0,.12,.4,.12,'#5a5f62')},
  /* the city light most of Philadelphia lives under: a short arm bolted to the wood pole */
  woodarm(g){let p=v(0,7.05,.1);for(let i=1;i<=4;i++){const t=i/4,q=v(0,7.05+.45*Math.sin(t*1.5),.1+1.75*t);g.rod(p,q,.03,STEEL);p=q}g.box(0,p.y+.02,p.z+.24,.24,.1,.56,'#6e7579');g.box(0,p.y-.04,p.z+.28,.18,.03,.38,'#fff0cf',{glow:-3.2})},
  /* one metre of wire along +z, stretched to the next pole */
  wire(g){for(const x of [-.95,0,.95]){let p=v(x,8.74,0);for(let i=1;i<=6;i++){const t=i/6,q=v(x,8.74-2.2*t*(1-t),t);g.rod(p,q,.011,'#15171a');p=q}}for(const [y,r] of [[6.2,.024],[5.8,.017]]){let p=v(.17,y,0);for(let i=1;i<=4;i++){const t=i/4,q=v(.17,y-1.5*t*(1-t),t);g.rod(p,q,r,'#1b1d20');p=q}}},
  alley(g){g.cyl(0,0,0,.09,5.4,STEEL);g.rod(v(0,5.2,0),v(0,5.55,.8),.03,STEEL);g.box(0,5.55,.95,.2,.09,.42,'#6e7579');g.box(0,5.5,.97,.15,.03,.3,'#fff0cf',{glow:-2.8})},
  /* low post-top light of parkways and quieter streets */
  posttop(g){const c='#3a4144';g.cyl(0,0,0,.13,.5,c);g.cyl(0,.5,0,.07,3.9,c);g.cyl(0,4.35,0,.12,.08,c);g.cyl(0,4.43,0,.17,.42,'#fff1d2',{glow:-2.6});g.cone(0,4.85,0,.3,.16,c)},
  trolley(g){g.cyl(0,0,0,.16,.3,'#39443f');g.cyl(0,.3,0,.115,8.2,'#39443f');g.sph(0,8.5,0,.12,'#39443f')},
  box(g){g.bx(0,0,0,.72,.14,.52,'#9c9991');g.bx(0,.14,0,.62,1.35,.42,'#a9afb0');g.box(0,1.51,0,.68,.05,.48,'#8b9293');g.box(0,.82,.214,.52,1.15,.01,'#bcc1c1');g.box(.2,.85,.225,.03,.16,.03,BLACK)},
  /* mast arm: the post, then one metre of arm stretched to length */
  mast(g){g.cyl(0,0,0,.24,.1,BROWN);g.cyl(0,.1,0,.14,3.2,BROWN);g.cyl(0,3.3,0,.11,3,BROWN);g.sph(0,6.3,0,.12,BROWN,{sy:.7})},
  mastarm(g){g.box(0,6.12,.27,.14,.14,.54,BROWN);g.box(0,6.17,.76,.1,.1,.48,BROWN)},
  headplate(g){M.head(g);g.box(0,0,-.09,.62,1.34,.02,BLACK);g.box(0,.63,-.02,.05,.2,.05,BROWN)},
  hydrant(g){
   g.cyl(0,0,0,.18,.06,ORANGE);g.cyl(0,.06,0,.125,.52,ORANGE);g.cyl(0,.54,0,.155,.05,ORANGE);g.dome(0,.59,0,.135,'#2c7a4b');g.cyl(0,.7,0,.035,.08,'#2c7a4b');
   g.rod(v(-.23,.42,0),v(.23,.42,0),.06,ORANGE,{t:'cyl'});for(const s of [-1,1])g.rod(v(s*.2,.42,0),v(s*.26,.42,0),.075,'#2c7a4b',{t:'cyl'});g.rod(v(0,.36,.05),v(0,.36,.24),.085,ORANGE,{t:'cyl'});g.rod(v(0,.36,.22),v(0,.36,.28),.1,'#2c7a4b',{t:'cyl'})
  },
  bin(g){g.cyl(0,0,0,.25,.06,BLACK);g.cyl(0,.05,0,.24,.75,'#30423b');for(let i=0;i<14;i++){const a=i*TAU/14;g.box(Math.cos(a)*.275,.44,Math.sin(a)*.275,.035,.78,.05,'#22332d',{ry:-a})}g.add('torusT',0,.84,0,.285,.285,.4,'#22332d',{rx:Math.PI/2});g.cyl(0,.8,0,.23,.02,'#0f1312')},
  /* solar compactor: one body for litter, one for recycling */
  belly(g){g.bx(0,0,0,.62,1.12,.64,'#26352f');g.box(0,1.2,-.02,.62,.2,.6,'#26352f',{rx:.12});g.box(0,1.31,-.03,.54,.025,.5,'#1b2c4d',{rx:.12});g.box(0,.97,.33,.5,.2,.04,'#121715');g.box(0,.9,.36,.4,.035,.05,STEEL);g.box(0,.5,.326,.5,.6,.012,'#e9ece4');g.box(0,.62,.334,.36,.2,.01,'#2d8f5a');g.box(0,.36,.334,.36,.06,.01,'#26352f')},
  bellyr(g){M.belly(g);g.box(0,.62,.342,.37,.21,.01,'#2a6fb8');g.box(0,.36,.342,.37,.07,.01,'#2a6fb8')},
  rack(g){const n=8;let p=null;for(let i=0;i<=n;i++){const a=Math.PI*i/n,q=v(-Math.cos(a)*.34,.52+Math.sin(a)*.34,0);if(p)g.rod(p,q,.03,STEEL);p=q}for(const s of [-1,1]){g.rod(v(s*.34,0,0),v(s*.34,.53,0),.03,STEEL);g.cyl(s*.34,0,0,.08,.02,STEEL)}},
  mailbox(g){const b='#1f4f9c';for(const x of [-.2,.2])for(const z of [-.18,.18])g.bx(x,0,z,.06,.16,.06,b);g.bx(0,.14,0,.52,.86,.5,b);g.rod(v(-.26,1,0),v(.26,1,0),.25,b,{t:'cyl'});g.box(0,1.07,.215,.4,.14,.05,'#163c7a');g.box(0,.62,.253,.34,.16,.01,'#f1efe6');g.box(0,.62,.259,.28,.05,.01,'#c8202a')},
  stop(g){g.cyl(0,0,0,.035,3.05,STEEL)},
  bench(g){for(let i=0;i<4;i++)g.box(0,.45,-.17+i*.12,1.8,.045,.095,'#93603a');for(const y of [.63,.78])g.box(0,y,-.27-(y-.6)*.2,1.8,.11,.04,'#93603a');for(const x of [-.78,0,.78]){g.box(x,.22,.17,.06,.44,.06,BLACK);g.box(x,.44,-.27,.06,.9,.06,BLACK,{rx:-.1})}},
  shelter(g){
   const c='#2b3236';for(const x of [-1.95,1.95])for(const z of [-.62,.55])g.bx(x,0,z,.09,2.45,.09,c);
   g.box(0,2.52,0,4.3,.13,1.6,c);g.box(0,2.6,0,4.1,.05,1.4,'#6f8b8e');for(const y of [.35,2.3])g.box(0,y,-.62,3.9,.06,.06,c);for(const x of [-.65,.65])g.bx(x,.35,-.62,.05,1.95,.05,c);
   g.bx(1.95,.25,-.03,.14,2.05,1.1,c);for(const s of [-1,1]){g.box(1.95+s*.075,1.3,-.03,.01,1.8,.95,'#f3b93a',{glow:-.9});g.box(1.95+s*.082,1.55,-.03,.01,.7,.75,'#e2573a',{glow:-.9});g.box(1.95+s*.082,.8,-.03,.01,.16,.75,'#20484f')}
   g.box(-.4,.47,-.3,2.3,.05,.36,'#93603a');for(const x of [-1.35,.55])g.bx(x,0,-.3,.06,.45,.3,c);g.box(0,2.52,.81,3.2,.1,.02,'#f1efe6',{glow:-.5})
  },
  glass(g){g.box(0,1.33,-.62,3.8,1.9,.02,GLASS);g.box(-1.95,1.33,-.03,.02,1.9,1.05,GLASS)},
  dock(g){g.bx(0,0,0,.76,.06,1.7,'#565d61');g.bx(0,.06,.62,.2,.78,.24,'#1d63b7');g.box(0,.88,.6,.2,.1,.3,'#2aa9df');g.box(0,.78,.49,.1,.06,.02,'#6dff9a',{glow:.5})},
  kiosk(g){g.bx(0,0,0,.6,.1,.6,'#565d61');g.bx(0,.1,0,.42,1.75,.3,'#1d63b7');g.box(0,1.35,.16,.32,.34,.02,'#bfe6f5',{glow:.25});g.bx(0,1.85,0,.05,.7,.05,STEEL);g.box(0,2.65,0,.7,.4,.03,'#1b2c4d',{rx:.5});g.bx(.75,0,0,.08,2.1,.95,'#2b3236');g.box(.8,1.2,0,.012,1.5,.8,'#dfe9df')},
  bike(g){
   const b='#2378c9',w=(z,r)=>{g.add('torus',0,.33,z,.29,.29,.2,BLACK,{ry:Math.PI/2});g.rod(v(-.05,.33,z),v(.05,.33,z),.05,STEEL)};w(-.52);w(.52);
   g.rod(v(0,.33,.52),v(0,.95,.36),.03,b);g.rod(v(0,.62,.43),v(0,.36,.02),.045,b);g.rod(v(0,.36,.02),v(0,.86,-.2),.035,b);g.rod(v(0,.36,.02),v(0,.33,-.52),.028,b);g.rod(v(0,.62,-.1),v(0,.33,-.52),.022,b);
   g.rod(v(-.27,1.03,.28),v(.27,1.03,.28),.022,BLACK);g.rod(v(0,.95,.36),v(0,1.04,.3),.025,BLACK);g.box(0,.9,-.22,.17,.06,.26,BLACK);g.box(0,.78,.62,.34,.2,.24,BLACK);g.box(0,.52,-.68,.1,.28,.32,b,{rx:.5});g.box(0,.63,.79,.08,.05,.02,'#fff2c8',{glow:-3})
  }
 };
 /* From 45 m on a pole is a few boxes. */
 const pole=(h,w,c)=>g=>g.box(0,h/2,0,w,h,w,c),lamp=(y,z,s=1)=>g=>{g.box(0,y,z/2,.07,.08,z,STEEL);g.box(0,y-.02,z+.2,.26,.12,.6*s,'#fff0cf',{glow:-3.2})};
 const PLAIN={
  cobra(g){pole(9.1,.18,STEEL)(g);lamp(9.1,2.2)(g)},twin(g){pole(9.1,.18,STEEL)(g);lamp(9.1,2.2)(g);g.box(0,9.1,-1.1,.07,.08,2.2,STEEL);g.box(0,9.08,-2.4,.26,.12,.6,'#fff0cf',{glow:-3.2})},
  d30(g){pole(8.1,.18,BROWN)(g);lamp(8.1,2.2)(g)},wood(g){pole(9,.25,WOOD)(g);g.box(0,8.55,0,.1,.12,2.2,WOOD2)},woodarm(g){lamp(7.45,1.85)(g)},alley(g){pole(5.4,.15,STEEL)(g);lamp(5.5,.8,.7)(g)},
  acorn(g){pole(4.1,.14,'#24423a')(g);g.box(0,4.4,0,.36,.6,.36,'#fff1d2',{glow:-2.6});g.box(0,.3,0,.32,.6,.32,'#24423a')},posttop(g){pole(4.4,.14,'#3a4144')(g);g.box(0,4.65,0,.32,.45,.32,'#fff1d2',{glow:-2.6})},
  trolley:pole(8.5,.21,'#39443f'),post:pole(5,.15,BROWN),post13:pole(3.95,.15,BROWN),mast:pole(6.3,.21,BROWN),
  head(g){g.box(0,0,.05,.36,1.08,.3,YELLOW)},headplate(g){g.box(0,0,.05,.36,1.08,.3,YELLOW);g.box(0,0,-.09,.62,1.34,.02,BLACK)}
 };
 for(const k in PLAIN)M[k+'~']=PLAIN[k];
 const LOD=45;
 /* how far each kind is worth drawing, in metres, and how much room it takes on the ground */
 const FAR={post:210,post13:210,mast:240,mastarm:240,head:210,headplate:240,arm:60,ped:100,button:30,cobra:280,twin:280,d30:280,wood:260,can:130,woodarm:260,wire:95,alley:150,posttop:220,acorn:220,trolley:240,box:120,hydrant:90,bin:90,belly:110,bellyr:110,rack:70,mailbox:100,stop:120,sign:140,bench:90,shelter:180,glass:120,dock:130,kiosk:130,bike:110};
 const SOLID={post:[.1,.1,5],post13:[.1,.1,4],mast:[.15,.15,6],cobra:[.14,.14,8],twin:[.14,.14,8],d30:[.14,.14,8],wood:[.15,.15,9],alley:[.09,.09,5],posttop:[.12,.12,4],trolley:[.13,.13,8],box:[.34,.25,1.5],acorn:[.17,.17,4],hydrant:[.2,.2,.75],bin:[.28,.28,.9],belly:[.31,.32,1.3],bellyr:[.31,.32,1.3],rack:[.36,.05,.85],mailbox:[.26,.25,1.25],stop:[.05,.05,3],bench:[.9,.25,.9],dock:[.12,.2,.9],kiosk:[.35,.25,2],bike:[.12,.75,1]};
 const SHADOW=new Set(['post','post13','mast','mastarm','head','headplate','ped','cobra','twin','d30','wood','can','woodarm','alley','posttop','trolley','box','acorn','shelter','belly','bellyr','bin','mailbox','hydrant','bench','bike','kiosk']);
 /* the light each kind throws at night: how far out and how wide */
 const GLOW={cobra:[2.6,17],twin:[0,20],d30:[2.6,16],woodarm:[2,15],alley:[1,10],acorn:[0,8],posttop:[0,11]};

 /* ---- one sheet for every sign: a slot is painted the first time a sign asks for it ---- */
 const SHEET=1024,TALL=2048,W4=256,H4=64;let sheet,ctx,round=0;const slots=new Map();
 const pretty=s=>s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
 function face(g,k){
  const [kind,a='',b='']=k.split('|'),W=W4,H=H4;
  const text=(t,x,y,size,col,max,al='center')=>{g.fillStyle=col;g.font=`700 ${size}px "Arial Narrow",Arial,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.fillText(t,x,y,max)};
  const plate=(c,e,r=7)=>{g.fillStyle=e;g.beginPath();g.roundRect(1,1,W-2,H-2,r);g.fill();g.fillStyle=c;g.beginPath();g.roundRect(4,4,W-8,H-8,r-2);g.fill()};
  if(kind==='name'){plate(GREEN,'#f4f6ef');text(pretty(a),b?108:128,34,40,'#f8faf4',b?188:236);if(b)text(b,W-12,20,21,'#f8faf4',48,'right')}
  else if(kind==='oneway'){
   plate(BLACK,'#f5f5f0');g.fillStyle='#f5f5f0';const s=a==='l'?-1:1,X=x=>128+s*x;
   g.beginPath();g.moveTo(X(-112),20);g.lineTo(X(72),20);g.lineTo(X(72),9);g.lineTo(X(114),32);g.lineTo(X(72),55);g.lineTo(X(72),44);g.lineTo(X(-112),44);g.fill();text('ONE WAY',X(-18),33,25,BLACK,160)
  }
  else if(kind==='allway'){plate('#c1202b','#f5f5f0');text('ALL WAY',128,34,44,'#fff',230)}
  /* the sheet's slots are 4:1, so square faces are painted squeezed and stretched back on the sign */
  else{
   g.save();g.scale(W/100,H/100);
   if(kind==='hand'||kind==='walk'){
    g.fillStyle='#0c0d0e';g.fillRect(0,0,100,100);
    if(kind==='hand'){g.strokeStyle=g.fillStyle='#ff7a1f';g.lineCap='round';g.lineWidth=9;for(const [x,y] of [[36,24],[47,17],[58,20],[69,29]]){g.beginPath();g.moveTo(x,y);g.lineTo(x+(52-x)*.12,56);g.stroke()}g.beginPath();g.roundRect(32,48,41,33,12);g.fill();g.beginPath();g.moveTo(38,72);g.lineTo(21,53);g.stroke()}
    else{g.strokeStyle=g.fillStyle='#f4f8ff';g.lineCap=g.lineJoin='round';g.beginPath();g.arc(53,18,8,0,7);g.fill();g.lineWidth=13;g.beginPath();g.moveTo(52,34);g.lineTo(50,55);g.stroke();g.lineWidth=8;for(const L of [[[50,56],[62,70],[66,87]],[[49,56],[42,72],[29,86]],[[53,34],[66,45],[73,55]],[[51,34],[36,43],[33,56]]]){g.beginPath();L.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}}
   }else if(kind==='stop'){
    const oct=(r,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<8;i++){const t=(i+.5)*Math.PI/4;g.lineTo(50+r*Math.cos(t),50+r*Math.sin(t))}g.fill()};oct(53,'#f5f5f0');oct(49,'#c1202b');text('STOP',50,53,34,'#fff',80)
   }else if(kind==='bus'){
    g.fillStyle='#f5f5f0';g.fillRect(0,0,100,100);g.fillStyle='#1c4c9c';g.fillRect(3,2,94,42);text('BUS',50,24,34,'#fff',80);const r=a.split(' ');r.forEach((t,i)=>text(t,r.length<2?50:27+(i%2)*46,58+(i>>1)*17,17,'#1b1d20',40))
   }
   g.restore()
  }
 }
 /* 128 faces at once. When all are taken, the one unused for longest makes room. */
 function slot(key){
  let r=slots.get(key);
  if(!r){
   let n=slots.size;
   if(n>=SHEET/W4*TALL/H4){let old=null;for(const [k,q] of slots)if(q.used<round&&k!=='hand'&&k!=='walk'&&(!old||q.used<slots.get(old).used))old=k;if(!old)return null;n=slots.get(old).n;slots.delete(old)}
   const x=n%4*W4,y=(n>>2)*H4;ctx.save();ctx.translate(x,y);ctx.clearRect(0,0,W4,H4);face(ctx,key);ctx.restore();sheet.needsUpdate=true;
   slots.set(key,r={n,at:[(x+1)/SHEET,1-(y+H4-1)/TALL,(W4-2)/SHEET,(H4-2)/TALL]})
  }
  r.used=round;return r.at
 }

 const SIGNS=768,LENSES=1536,POOLS=512,REACH=290;
 const kinds=new Map(),pages=new Map(),cells=new Map(),solids=new Map(),stats={items:0,drawn:0,draws:0,tris:0};
 const root=new T.Group();root.name='Street details';let signs,lenses,pools,index,last=null,phaseKey='',signals=[],flip=[];
 const cap=(have,need)=>{let n=have;while(n<need)n*=2;return n};
 function inst(geo,mat,n,shadow){const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.count=0;m.castShadow=!!shadow;m.receiveShadow=true;m.matrixAutoUpdate=false;root.add(m);return m}
 function batch(k){
  if(!kinds.has(k)){const g=new GB();M[k](g);const geo=g.geo(),mat=k==='glass'?new T.MeshStandardMaterial({color:GLASS,transparent:true,opacity:.22,roughness:.1,depthWrite:false}):MAT.vc;kinds.set(k,{geo,mesh:inst(geo,mat,16,SHADOW.has(k)),tris:g.i.length/3})}
  return kinds.get(k)
 }
 function room(b,n){const m=b.mesh;if(m.instanceMatrix.count>=n)return;root.remove(m);b.mesh=inst(b.geo,m.material,cap(m.instanceMatrix.count,n),m.castShadow);m.dispose()}
 function begin(){
  const cv=document.createElement('canvas');cv.width=SHEET;cv.height=TALL;ctx=cv.getContext('2d');sheet=new T.CanvasTexture(cv);sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map:sheet,emissiveMap:sheet,emissive:'#ffffff',alphaTest:.5,roughness:.6});
  mat.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 rect;attribute float lit;varying float vLit;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=rect.xy+uv*rect.zw;vEmissiveMapUv=vMapUv;vLit=lit;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLit;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vLit;')
  };
  const n=SIGNS,q=new T.PlaneGeometry(1,1);q.setAttribute('rect',new T.InstancedBufferAttribute(new Float32Array(n*4),4));q.setAttribute('lit',new T.InstancedBufferAttribute(new Float32Array(n),1));
  signs=inst(q,mat,n);
  lenses=inst(new T.CircleGeometry(.15,14),new T.MeshBasicMaterial({color:'#ffffff'}),LENSES);lenses.receiveShadow=false;lenses.setColorAt(0,C('#fff'));
  const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,uniforms:{n:U.night},
   vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;uniform float n;void main(){float d=clamp(1.-dot(p,p),0.,1.);gl_FragColor=vec4(vec3(1.,.8,.52)*d*d*.34*n,1.);}'});
  pools=inst(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),pm,POOLS);pools.receiveShadow=false;
  W.scene.add(root)
 }
 async function load(name){pages.set(name,[]);const r=await fetch('map/street/'+name+'.json');if(!r.ok)throw Error('Missing street page '+name);pages.set(name,(await r.json()).items);last=null}

 /* a signal keeps real time, so every junction with the same offset agrees. 60 s: green, amber, all red for each street */
 /* With the traffic about (js/live.js) a head shows the light its drivers obey. o.at is where it stands and the way it faces. */
 function told(o){
  if(!Live.on||!o.at)return -1;const [x,z,ry]=o.at,J=o.J===undefined?o.J=StreetLights.at(x,z,24):o.J;
  return J?StreetLights.state(ry+Math.PI,undefined,J):-1
 }
 function light(o,t){const k=told(o);if(k>=0)return ['green','amber','red'][k];const c=((t+(o.o||0))%60+60)%60,u=(c+(o.g?30:0))%60;return u<25?'green':u<28.5?'amber':'red'}
 function walk(o,t){const k=told(o);if(k>=0)return k?0:1;const c=((t+(o.o||0))%60+60)%60,u=(c+(o.g?30:0))%60;return u<12?1:u<23?(u*2|0)%2?2:0:0}
 const _o=new T.Object3D(),mat4=(x,y,z,ry,sx=1,sy=1,sz=1,rx=0)=>{_o.position.set(x,y,z);_o.rotation.set(rx,ry,0,'YXZ');_o.scale.set(sx,sy,sz);_o.updateMatrix();return _o.matrix};
 /* Settle one tile's things, nearest first, once the tile itself is built: its ground is only final then. */
 function settle(cam){
  let best=null,far=REACH;
  for(const [k,t] of Rebuild.tiles){
   const d=Math.hypot(Math.max(t.i*128-cam.x,0,cam.x-t.i*128-128),Math.max(t.j*128-cam.z,0,cam.z-t.j*128-128)),c=cells.get(k);
   if(d<far&&(!c||c.t!==t)&&StreetPlace.ready(t.i,t.j)){far=d;best=[k,t]}
  }
  for(const [k,c] of cells)if(Rebuild.tiles.get(k)!==c.t)cells.delete(k);
  if(!best)return false;
  const [k,t]=best,items=StreetPlace.place(t.i,t.j);
  for(const q of items){
   const o=q[4],h=q[5]=Rebuild.surface(q[1],q[2])+(o.y||0);
   if(q[0]==='wire')o.rise=Rebuild.surface(...o.to)-h
  }
  for(const q of items.filter(q=>q[0]==='woodarm'))if((q[1]*7+q[2]*13|0)%5===0)items.push(['can',...q.slice(1)]);
  cells.set(k,{t,items});return true
 }
 /* The corner's hand-placed stops and shelters make way for js/bus-stops.js, and its small things for a stop's ground. */
 const standsBack=([k,x,z,,o])=>typeof BusStops!=='undefined'&&(k==='shelter'||k==='stop'||o?.t?.startsWith('bus|')?BusStops.covers(x,z):/^(rack|bin|belly|bellyr|mailbox|bench)$/.test(k)&&BusStops.clears(x,z));
 function fill(cam){
  const lists={},S=[],L=[],G=[];signals=[];flip=[];round++;let all=0,wait=false;const keep=new Set();
  const each=(it,y)=>{
   if(it.gone)return;all++;const [k,x,z,ry,o={}]=it,d=Math.hypot(x-cam.x,z-cam.z),far=FAR[k]||150;if(d>far)return;
   if(k==='sign'){if(Math.sin(ry)*(cam.x-x)+Math.cos(ry)*(cam.z-z)>-6)S.push([x,y,z,ry,o,d]);return}
   (lists[d>LOD&&PLAIN[k]?k+'~':k]??=[]).push([x,y,z,ry,o]);
   if(k==='head'||k==='headplate'){for(const [i,c] of ['green','amber','red'].entries())L.push([x+Math.sin(ry)*(d>LOD?.21:.142),y-.36+i*.36,z+Math.cos(ry)*(d>LOD?.21:.142),ry]),(o.at=[x,z,ry],signals.push([o,c]))}
   if(k==='ped')o.at=[x,z,ry],S.push([x+Math.sin(ry)*.112,y,z+Math.cos(ry)*.112,ry,{t:'hand',w:.35,h:.37,lit:1.6,ped:o},d]);
   if(k==='shelter')(lists.glass??=[]).push([x,y,z,ry,o]);
   const w=GLOW[k];if(w&&d<200)G.push([x+Math.sin(ry)*w[0],y,z+Math.cos(ry)*w[0],w[1],d]);
   const s=SOLID[k];if(s&&d<60){keep.add(it);if(!solids.has(it)){const c=addCol(x,z,s[0],s[1],ry,'prop');c.y0=y-.3;c.y1=y+s[2];c.item=it;solids.set(it,[c])}}
   if(k==='shelter'&&d<60){keep.add(it);if(!solids.has(it)){const c=Math.cos(ry),n=Math.sin(ry);solids.set(it,[[0,-.62,1.95,.05],[1.95,-.03,.08,.6],[-1.95,-.03,.05,.55]].map(([u,w,a,b])=>{const q=addCol(x+c*u+n*w,z-n*u+c*w,a,b,ry,'prop');q.y0=y-.3;q.y1=y+2.5;return q}))}}
  };
  for(const c of cells.values())if(Math.hypot(c.t.i*128+64-cam.x,c.t.j*128+64-cam.z)<REACH+91)for(const it of c.items)each(it,it[5]);
  for(const items of pages.values())for(const it of items){if(Math.hypot(it[1]-cam.x,it[2]-cam.z)>200||standsBack(it))continue;if(!Survey.at(it[1],it[2])){wait=true;continue}each(it,Rebuild.surface(it[1],it[2])+(it[4]?.y||0))}
  for(const [it,c] of solids)if(!keep.has(it)){c.forEach(rmCol);solids.delete(it)}
  for(const k in lists)room(batch(k),lists[k].length);
  stats.items=all;stats.drawn=0;stats.draws=0;stats.tris=0;
  for(const [k,b] of kinds){
   const l=lists[k]||[],m=b.mesh;
   l.forEach(([x,y,z,ry,o],i)=>{const q=mat4(x,y,z,ry,1,1,o.len||1);if(o.rise!==undefined)q.elements[9]=o.rise;m.setMatrixAt(i,q)});
   m.count=l.length;m.visible=l.length>0;m.instanceMatrix.needsUpdate=true;stats.drawn+=l.length;stats.draws+=l.length>0;stats.tris+=l.length*b.tris
  }
  const R=signs.geometry.attributes.rect,Q=signs.geometry.attributes.lit;let n=0;if(S.length>SIGNS)S.sort((a,b)=>a[5]-b[5]);
  for(const [x,y,z,ry,o] of S){if(n>=SIGNS)break;const r=slot(o.t);if(!r)continue;if(o.ped)flip.push([n,o.ped]);signs.setMatrixAt(n,mat4(x,y,z,ry,o.w,o.h,1));R.setXYZW(n,...r);Q.setX(n,o.lit||.12);n++}
  signs.count=n;signs.visible=n>0;signs.instanceMatrix.needsUpdate=R.needsUpdate=Q.needsUpdate=true;stats.signs=n;stats.faces=slots.size;
  const nl=Math.min(L.length,LENSES);for(let i=0;i<nl;i++)lenses.setMatrixAt(i,mat4(...L[i]));lenses.count=nl;lenses.visible=nl>0;lenses.instanceMatrix.needsUpdate=true;stats.lenses=nl;
  if(G.length>POOLS)G.sort((a,b)=>a[4]-b[4]);
  const ng=Math.min(G.length,POOLS);for(let i=0;i<ng;i++){ /* tilt each pool of light with the pavement, or a slope swallows half of it */
   const [x,,z,r]=G[i],e=r*.3,f=Rebuild.surface,m=mat4(x,(f(x-e,z)+f(x+e,z)+f(x,z-e)+f(x,z+e))/4+.05,z,0,r,1,r);
   m.elements[1]=(f(x+e,z)-f(x-e,z))/(2*e)*r;m.elements[9]=(f(x,z+e)-f(x,z-e))/(2*e)*r;pools.setMatrixAt(i,m)
  }pools.count=ng;pools.instanceMatrix.needsUpdate=true;
  stats.draws+=signs.visible+lenses.visible+pools.visible;phaseKey='';if(!wait)last=cam.clone()
 }
 function phases(){
  const t=performance.now()/1000+(StreetDetails.shift||0),st=signals.map(([o])=>light(o,t)),pw=flip.map(([,o])=>walk(o,t)),key=st.join()+pw.join();if(key===phaseKey)return;phaseKey=key;
  signals.forEach(([,c],i)=>{if(i<LENSES)lenses.setColorAt(i,C(st[i]===c?LIT[c]:UNLIT[c]))});if(lenses.instanceColor)lenses.instanceColor.needsUpdate=true;
  const R=signs.geometry.attributes.rect,Q=signs.geometry.attributes.lit;flip.forEach(([n],i)=>{const r=slot(pw[i]===1?'walk':'hand');R.setXYZW(n,...r);Q.setX(n,pw[i]===2?.05:1.6)});R.needsUpdate=Q.needsUpdate=true
 }
 let failed=false,fresh=false,lastFill=0;
 function update(){
  if(!on||failed||!W.scene||!W.cam)return;
  if(!signs)begin();
  if(index===undefined){index=null;Promise.all([fetch('map/street/index.json').then(r=>r.json()),StreetPlace.load()]).then(([i])=>index=new Set(i)).catch(e=>{failed=true;console.warn('Street details off:',e.message)})}
  if(!index)return;
  const p=W.cam.position,a=Math.floor(p.x/1024),b=Math.floor(p.z/1024);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const id=i+'_'+j,x=Math.max(i*1024-p.x,0,p.x-(i+1)*1024),z=Math.max(j*1024-p.z,0,p.z-(j+1)*1024);if(index.has(id)&&!pages.has(id)&&Math.hypot(x,z)<320)load(id).catch(e=>console.warn(e.message))}
  for(const id of pages.keys()){const [i,j]=id.split('_').map(Number);if(Math.abs(i-a)>1||Math.abs(j-b)>1){pages.delete(id);last=null}}
  const more=settle(p);if(more)fresh=true;pools.visible=U.night.value>.02;
  if(!last||Math.hypot(last.x-p.x,last.z-p.z)>8+Pace.speed*.25||fresh&&(!more||performance.now()-lastFill>400)){fresh=false;fill(p);lastFill=performance.now()}
  phases()
 }
 return {update,stats,light,walk,models:M,batch,cells,get pages(){return pages},refresh(){last=null},owns(o){for(const c of solids.values())if(c.includes(o))return true;return false},shift:0}
})();
{
 const world=updateWorld;updateWorld=function(dt){world(dt);StreetDetails.update()};
 /* the demo corner, without touching the list of starts the other branches add to */
 if(new URLSearchParams(location.search).get('start')==='18th'){const boot=Rebuild.boot;Rebuild.boot=async()=>{await boot();await Rebuild.start(0,['18th & Walnut',-588.5,262.5,0,.95])}}
}
