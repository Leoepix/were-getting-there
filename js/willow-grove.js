/* Willow Grove: the mall on the site of the old amusement park, and its lots.
   map/suburb/willow.json (raw/rebuild/suburb/willowgrove.py) holds the real
   outlines, islands, aisles and entrances. Here are the store fronts, the
   carousel in its pavilion, the footbridges from the garage, stall lines,
   parked cars, trees and lamps. Colours, lettering and roof shapes are judged.
   ?nowillow turns it off. See docs/willow-grove.md. */
'use strict';
const WillowGrove=(()=>{
 const T=T3,S=FINISH,TILE=128,CARS=230,SOLID=60,RIDE=260,on=typeof location==='undefined'||!new URLSearchParams(location.search).has('nowillow');
 const {M,shell,sign,gable,roof,inside}=OuterLandmarks.kit,{glass}=Landmarks.parts;
 const CREAM=0xe9e0cc,GREEN=0x3d6a58,TAN=0xb4977a,STEEL=0x8d9296;
 let data=null;const tiles=new Map(),stats={cars:0,stalls:0,lamps:0};
 const at=(x,z)=>{const i=Math.floor(x/TILE),j=Math.floor(z/TILE),k=i+'_'+j;let t=tiles.get(k);if(!t)tiles.set(k,t={i,j,rows:[],cars:[],lamps:[],trees:[],cols:[]});return t};
 const R=(a,b=0)=>hash2(Math.round(a*7.3)&65535,Math.round(b*5.1)+31&65535);
 const box=o=>{const p=(o.rings||[o.p]).flat(),m=(o.w||0)/2,X=p.map(q=>q[0]),Z=p.map(q=>q[1]);o.box=[Math.min(...X)-m,Math.min(...Z)-m,Math.max(...X)+m,Math.max(...Z)+m];return o};

 /* ---------- data: called by js/landmarks-outer.js before the first page is read ---------- */
 async function load(){
  if(!on)return [];
  const d=await fetch('map/suburb/willow.json').then(r=>{if(!r.ok)throw Error('willow.json');return r.json()});
  d.areas=d.areas.map(([c,rings])=>box({c,rings}));d.lines=d.lines.map(([c,w,p])=>box({c,w,p}));
  for(const r of d.rows){
   const [x,z,k,side,n]=r,a=k*Math.PI/256,c=Math.cos(a),s=Math.sin(a),L=n*2.7,seen=new Set();
   for(let u=0;u<=L;u+=2.7)for(const v of [0,5.4]){const t=at(x+c*u-side*s*v,z+s*u+side*c*v);if(!seen.has(t)){seen.add(t);t.rows.push(r)}}
   for(let e=0;e<n;e++){
    const u=(e+.5)*2.7,X=x+c*u-side*s*2.75,Z=z+s*u+side*c*2.75;stats.stalls++;
    // fuller near the doors
    const d=Math.hypot(Math.max(0,Math.abs(X-3425)-185),Math.max(0,Math.abs(Z+20850)-145));
    if(R(X,Z)>.1+.5*Math.max(0,1-d/170))continue;
    at(X,Z).cars.push([X,Z,a,R(Z,X)<.82?-side:side,R(X+9,Z),R(X,Z+9)])
   }
  }
  for(const r of d.roofs){const t=at(r[0][0],r[0][1]);(t.roofs??=[]).push(r)}
  for(const q of d.lamps)at(...q).lamps.push(q);for(const q of d.trees)at(...q).trees.push(q);
  data=d;return d.parts
 }
 /* lots, walks and lawns of a freshly read page */
 function lay(p){
  if(!data)return;const X=p.u*1024,Z=p.v*1024,hit=o=>o.box[0]<X+1032&&o.box[2]>X-8&&o.box[1]<Z+1032&&o.box[3]>Z-8;
  const a=data.areas.filter(hit),l=data.lines.filter(hit);if(!a.length&&!l.length)return;
  p.areas.push(...a);p.lines.push(...l);
  // shops the survey missed
  const mid=r=>[r.reduce((a,q)=>a+q[0],0)/r.length,r.reduce((a,q)=>a+q[1],0)/r.length];
  data.extra.forEach(([h,ring,kind],n)=>{
   const [x,z]=mid(ring),t=p.tiles[tkey(Math.floor(x/TILE),Math.floor(z/TILE))];if(!t||Math.floor(x/1024)!==p.u||Math.floor(z/1024)!==p.v)return;
   for(const q of Object.values(p.tiles))for(const b of q.b){const r=b[1][0],c=mid(r);if(inside(r,x,z)||inside(ring,...c)||r.some(v=>inside(ring,...v)))return}
   const fid='s'+p.u+'_'+p.v+'_w'+n;t.b.push([h,[ring],ring.map(()=>1),fid]);p.uses.push(fid,['shop','',kind,0]);stats.added=(stats.added||0)+1
  });
  // the garage: its top deck level with the mall's top floor, and floors to walk on (js/parking-decks.js)
  const [id,h,plan]=data.garage,decks=typeof ParkingDecks!=='undefined'&&ParkingDecks.data;
  for(const t of Object.values(p.tiles))for(const b of t.b)if(b[3]===id){b[0]=h;if(decks&&Object.keys(decks).length)decks[id]=plan}
  // the canopy in front of the carousel was an ordinary little building
  for(const t of Object.values(p.tiles))t.b=t.b.filter(b=>{const r=b[1][0];let x=0,z=0;for(const q of r){x+=q[0]/r.length;z+=q[1]/r.length}return Math.hypot(x-RX,z-RZ)>7||String(b[3])[0]==='o'})
 }
 const rows=(i,j)=>tiles.get(i+'_'+j)?.rows||[];
 const KIND=['zelkova','maple','pear','linden','zelkova'];
 const trees=(i,j)=>(tiles.get(i+'_'+j)?.trees||[]).map(([x,z])=>[KIND[Math.floor(R(x,z)*KIND.length)],x,z,5.5+4*R(z,x),R(x,z+3)*6.28,undefined]);

 /* ---------- the mall ---------- */
 const SIGNS={
  wghall:[['WILLOW GROVE PARK',3397,-20800,14,1.7,null,'#fff6dc',104.2],['WILLOW GROVE PARK',3452,-20877,15,1.7,null,'#fff6dc',104.2],['TGI FRIDAYS',3470,-20859,7,1.2,'#a81e24','#ffffff',101.6],['WILLOW GROVE PARK',3340,-20841,15,1.6,null,'#fff6dc',104.1],['WILLOW GROVE PARK',3515,-20839.6,15,1.6,null,'#fff6dc',104.1]],
  wgwest:[['NORDSTROM rack',3283,-20927.3,17,2.1,null,'#ffffff',105],['TILTED 10',3236.8,-20868,11,2,null,'#ffd23f',105],['NORDSTROM rack',3236.8,-20894,11,1.5,null,'#ffffff',105.2],['The Cheesecake Factory',3243.4,-20842,12,1.5,'#5a2c1c','#f0cf8a',104.6],['YARD HOUSE',3296,-20834.6,9,1.5,'#1d1f22','#ffffff',104.4]],
  wgprimark:[['PRIMARK',3383,-20995.8,19,3,'#0b8fc4','#ffffff',103.6],['PRIMARK',3351.6,-20945,15,2.5,'#0b8fc4','#ffffff',104],['PRIMARK',3413.6,-20970,16,2.6,'#0b8fc4','#ffffff',103.8]],
  wgmacys:[['★ macy’s',3411,-20730,19,3.2,'#c8102e','#ffffff',104.4],['★ macy’s',3455,-20680,21,3.4,'#c8102e','#ffffff',104.4],['★ macy’s',3503,-20725,19,3.2,'#c8102e','#ffffff',104.4]],
  wgbloomingdales:[['bloomingdale’s',3612,-20782,22,2.7,null,'#ffffff',104.2],['bloomingdale’s',3575,-20753,20,2.6,null,'#ffffff',104.2],['bloomingdale’s',3595,-20860.3,15,2.3,null,'#ffffff',104.2]],
  wgplaza:[["DICK'S SPORTING GOODS",3692,-21068,26,2.5,'#1f4d3a','#ffffff',7],['RALLY HOUSE',3661,-21022,12,1.7,'#a81e24','#ffffff',6.4],['SHOE CARNIVAL',3642,-21001,10,1.5,'#1d3f8a','#ffe14d',6.4],['PETCO',3624,-20986,9,1.8,null,'#1455a4',6.4],['MATTRESS WAREHOUSE',3609,-20971.5,8.6,1.2,'#c62828','#ffffff',6.4],['planet fitness',3585,-20963.7,13,1.9,'#5b2a86','#ffe14d',6.6],["DICK'S SPORTING GOODS",3629,-21118,20,2,'#1f4d3a','#ffffff',7],['planet fitness',3565,-20989,13,1.9,'#5b2a86','#ffe14d',6.6]],
  wgathome:[['at home',3455,-21184,18,3,'#d9481f','#ffffff',6.2],['at home',3387,-21171,15,2.6,'#d9481f','#ffffff',6.2]]
 };
 /* doors: part, a spot on the wall, width, and the floor when it is not the ground outside */
 const DOORS={
  wghall:[[3397,-20800,9],[3452,-20877,8,99],[3452,-20877,8],[3340,-20841,9],[3515,-20839.6,9]],wgwest:[[3283,-20927.3,9],[3236.8,-20881,8],[3243.4,-20842,7],[3296,-20834.6,7]],
  wgprimark:[[3383,-20995.8,12],[3418.3,-20934.5,5,99],[3418.3,-20934.5,5],[3351.6,-20945,7]],wgmacys:[[3411,-20730,10],[3455,-20680,11],[3503,-20725,10]],
  wgbloomingdales:[[3618,-20806,6],[3612,-20782,9],[3575,-20753,10],[3577,-20865,3.4]],
  wgplaza:[[3692,-21068,13],[3661,-21022,6],[3642,-21001,6],[3624,-20986,5],[3609,-20971.5,5],[3585,-20963.7,6],[3629,-21118,8],[3565,-20989,6]],wgathome:[[3455,-21184,12],[3387,-21171,10]]
 };
 const WALL={wghall:[TAN,S.brick],wgwest:[0xa9886c,S.brick],wgprimark:[0xc4b59c,S.stone],wgmacys:[0xd6cab2,S.stone],wgbloomingdales:[0x9c7b62,S.brick],wgplaza:[0xcfc3ab,S.stone],wgathome:[0xb9b4a8,S.stone]};
 const mallPart=m=>m!=='wgplaza'&&m!=='wgathome';
 const ground=(x,z)=>Rebuild.surface(x,z);
 /* walls that can be seen: not the ones two stores share */
 const walls=(b,model)=>Rowhomes.edges(b.rings[0],b.rings[0].map(()=>1),[]).filter(e=>e.w>.3).map(e=>{const x=(e.a[0]+e.b[0])/2+e.n[0]*.9,z=(e.a[1]+e.b[1])/2+e.n[1]*.9;e.open=!mallPart(model)||!data.parts.some(q=>q[0]!==model&&mallPart(q[0])&&inside(q[2][0],x,z));return e});
 function spot(E,x,z){let best=null,d=1e9;for(const e of E){if(!e.open||e.w<2)continue;const u=clamp((x-e.a[0])*e.u[0]+(z-e.a[1])*e.u[1],0,e.w),q=Math.hypot(e.a[0]+e.u[0]*u-x,e.a[1]+e.u[1]*u-z);if(q<d){d=q;best=[e,u]}}return best}
 function portal(g,b,e,u,w,floor,top,green){
  Rowhomes.put(g,e);w=Math.min(w,e.w-.8);u=clamp(u,w/2+.4,e.w-w/2-.4);
  const x=e.a[0]+e.u[0]*u+e.n[0]*1.5,z=e.a[1]+e.u[1]*u+e.n[1]*1.5,y=floor??ground(x,z),h=Math.min(top-y+.9,floor?5.6:9.4),low=floor?y-.3:b.bottom,f=w/2;
  for(const s of [-1,1])g.box(u+s*f-.45,u+s*f+.45,low,y+h,0,1,CREAM,S.stone,'bu');
  g.box(u-f,u+f,y+h-1.5,y+h,0,1,CREAM,S.stone,'blr');g.face(u-f+.4,u+f-.4,low,y+h-1.4,.06,0x2c3438,0);
  const n=Math.max(2,Math.round((w-.9)/1.9)),p=(w-.9)/n;
  for(let i=0;i<n;i++)for(const [a,c] of h>7?[[.08,2.6],[2.85,h-3.9],[h-3.7,h-1.6]]:[[.08,2.6],[2.85,h-1.6]])if(c-a>.4)glass(g,u-f+.45+i*p+.07,u-f+.45+(i+1)*p-.07,y+a,y+c,.12,hash2(i*3+a|0,w*9|0));
  g.box(u-f-.7,u+f+.7,y+2.95,y+3.25,.1,3,green?GREEN:STEEL,0,'b');if(!g.lod)for(const s of [-1,1])g.turn(u+s*(f+.2),2.7,[[.13,low],[.13,y+2.95]],8,green?GREEN:STEEL);
  // a small green gable over the public doors, after the old park's pavilions
  if(green&&!floor)gable(g,[u-f-.9,u+f+.9,-3.5,1.3],y+h,w*.27,'d',GREEN,CREAM,S.slate,.35,S.stone)
 }
 function* part(g,b,t,y,o){
  const m=o.model,[col,kind]=WALL[m],mall=mallPart(m),top=b.base+o.h,E=walls(b,m);
  yield* shell(g,b,{col,kind,trim:CREAM,rows:[],cornice:.9,roof:0xa9aaa6});yield;
  for(const [n,e] of E.entries()){
   if(!e.open)continue;Rowhomes.put(g,e);
   // belts at the floors, which are level all the way round, and piers between them
   const lo=Math.min(ground(e.a[0]+e.n[0],e.a[1]+e.n[1]),ground(e.b[0]+e.n[0],e.b[1]+e.n[1]));
   if(mall)for(const Y of [93.6,99.1])if(Y>lo+2)g.box(0,e.w,Y-.25,Y+.25,0,.2,CREAM,S.stone,g.lod?'blr':'b');
   g.box(0,e.w,b.bottom,Math.max(lo,b.bottom)+.9,0,.14,0x8f877a,S.stone,g.lod?'blru':'bu');
   if(e.w>8&&!g.lod){const q=Math.round(e.w/8.5);for(let i=0;i<=q;i++){const u=clamp(i*e.w/q,.5,e.w-.5);g.box(u-.4,u+.4,b.bottom,top-.9,0,.26,CREAM,S.stone,'bu')}}
   if(n%8===7)yield
  }
  for(const [x,z,w,f] of DOORS[m]||[]){const s=spot(E,x,z);if(s)portal(g,b,s[0],s[1],w,f,top,m==='wghall'||m==='wgwest')}
  yield;
  for(const [text,x,z,w,h,bg,ink,Y] of SIGNS[m]||[]){const s=spot(E,x,z);if(!s)continue;const [e,u]=s;Rowhomes.put(g,e);const W=Math.min(w,e.w-.6),v=clamp(u,W/2+.3,e.w-W/2-.3),q=mall?Math.min(Y,top-h/2-.5):b.base+Y,d=bg?.5:1.08;
   if(bg)g.box(v-W/2-.25,v+W/2+.25,q-h/2-.25,q+h/2+.25,0,.45,new T.Color(bg).getHex(),0,'b');else if(mall)g.box(v-W/2-.5,v+W/2+.5,q-h/2-.2,q+h/2+.2,0,1,ink==='#ffffff'||ink==='#fff6dc'||ink==='#ffd23f'?0x4a4038:CREAM,0,'b');else g.box(v-W/2-.5,v+W/2+.5,q-h/2-.3,q+h/2+.3,0,1,0xf2efe6,0,'b');
   sign(t,g,text,v,q,d,W,h,bg,ink,true)}
  g.world();
  // skylights over the concourse, and plant on the stores' roofs
  const P=m==='wghall'?[[3322,-20884],[3392,-20884],[3432,-20838],[3470,-20806],[3541,-20806]]:m==='wgwest'?[[3262,-20884],[3318,-20884]]:null;
  if(P)for(let i=1;i<P.length;i++){const [a,c]=P[i-1],[d,e]=P[i],L=Math.hypot(d-a,e-c),x=(d-a)/L,z=(e-c)/L;g.frame(a,c,x,z,-z,x);g.box(3,L-3,top,top+1,-4.6,4.6,CREAM,0,'u');gable(g,[3,L-3,-4.4,4.4],top+1,2.8,'u',0x9fb8c4,0xcfd6da,S.glazed,0,0)}
  if(m==='wghall'){const c=[3432,-20838];g.world();g.turn(...c,[[10.5,top],[10.5,top+2.4]],8,CREAM,S.stone);g.turn(...c,[[11.2,top+2.4],[2.2,top+6.4]],8,0x9fb8c4,S.glazed);g.turn(...c,[[2.2,top+6.4],[2.2,top+7.6],[2.6,top+7.6],[0,top+9.4]],8,GREEN)}
  else if(m!=='wgwest'||!g.lod){const X=o.rings[0].map(p=>p[0]),Z=o.rings[0].map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),z0=Math.min(...Z),z1=Math.max(...Z);g.world();
   for(let i=0;i<9;i++){const x=lerp(x0,x1,.12+.76*R(i,x0)),z=lerp(z0,z1,.12+.76*R(z0,i)),a=1.4+1.6*R(i,7),d=1.1+R(7,i);if(m==='wgwest'&&Math.abs(z+20884)<9||![[-4,-4],[4,-4],[4,4],[-4,4]].every(q=>inside(o.rings[0],x+q[0],z+q[1])))continue;g.box(x-a,x+a,top,top+1.7,z-d,z+d,0xbcc0c1,S.metal,'u')}}
 }
 for(const m in WALL)M(m,part);

 /* ---------- the carousel: an open pavilion at the top door, with the ride turning inside ---------- */
 const RX=3380.6,RZ=-20809.3,PR=6.5;let ride=null;
 const HORSE=[0xf4efe2,0x8a5a3a,0x2c2a2c,0xd9b98a,0xb8b4ac],SADDLE=[0xc8102e,0x1d5fa8,0x2f8f5b,0xe0a92c,0x7a2f8a];
 function horse(g,c,s,y){ // in a frame with u the way it runs
  const q=(p,w,col)=>{for(const e of [-1,1])g.poly(p.map(([u,v])=>[u,y+v,e*w]),[0,0,e],col);p.forEach((a,i)=>{const b=p[(i+1)%p.length],n=[a[1]-b[1],b[0]-a[0]];const m=p.reduce((t,r)=>[t[0]+r[0]/p.length,t[1]+r[1]/p.length],[0,0]),f=(a[0]-m[0])*n[0]+(a[1]-m[1])*n[1]>0?1:-1;g.poly([[a[0],y+a[1],-w],[b[0],y+b[1],-w],[b[0],y+b[1],w],[a[0],y+a[1],w]],[n[0]*f,n[1]*f,0],col)})};
  q([[-.55,.72],[.5,.72],[.62,1],[.5,1.2],[-.5,1.2],[-.66,1]],.19,c);q([[.38,1],[.62,.98],[.86,1.62],[.62,1.7]],.1,c);q([[.62,1.7],[.84,1.6],[1.12,1.38],[1.06,1.28],[.78,1.42]],.085,c);q([[.3,1.18],[.42,1.15],[.66,1.72],[.56,1.76]],.05,s);
  for(const [a,b] of [[-.5,-.72],[-.38,-.3],[.42,.72],[.3,.24]])for(const w of [a<0?-.1:.1])q([[a-.07,.8],[a+.09,.8],[b+.06,.16],[b-.06,.16]].map(([u,v])=>[u,v]),.06+Math.abs(w)*.2,c);
  q([[-.6,1.12],[-.72,1.14],[-.95,.62],[-.82,.6]],.05,s);q([[-.22,1.2],[.2,1.2],[.24,1.27],[-.26,1.3]],.2,s);q([[-.2,.86],[.16,.86],[.2,1.2],[-.22,1.2]],.2,s)
 }
 function rideModel(y){ // about its own middle
  const g=new Mason.Builder(0),RED=0xa8242c,GOLD=0xe0b64a;g.world();
  g.turn(0,0,[[4.9,y+.02],[4.9,y+.34],[0,y+.34]],28,0x8a5f3b);g.turn(0,0,[[4.95,y+.1],[4.95,y+.26]],28,GOLD);
  g.turn(0,0,[[1.15,y+.3],[1.05,y+3.9],[1.5,y+4.2]],14,CREAM);for(let i=0;i<7;i++){const a=i*TAU/7;g.frame(0,0,-Math.sin(a),Math.cos(a),Math.cos(a),Math.sin(a));g.face(-.4,.4,y+.9,y+3.2,1.16,0xcfe0e8,S.glass);g.box(-.46,.46,y+3.2,y+3.4,1.08,1.22,GOLD)}
  for(let i=0;i<16;i++){const a=i*TAU/16,b=a+TAU/16,c=i%2?RED:CREAM;g.world();const p=(r,h,t)=>[Math.cos(t)*r,y+h,Math.sin(t)*r];g.poly([p(5.1,4.2,a),p(5.1,4.2,b),p(.01,5.7,(a+b)/2)],[Math.cos((a+b)/2)*.3,1,Math.sin((a+b)/2)*.3],c);g.poly([p(5.1,4.2,a),p(5.1,4.2,b),p(.01,4.5,(a+b)/2)],[0,-1,0],0xefe3c2);g.poly([p(5.1,3.6,a),p(5.1,3.6,b),p(5.1,4.2,b),p(5.1,4.2,a)],[Math.cos((a+b)/2),0,Math.sin((a+b)/2)],i%2?GOLD:RED);g.poly([p(5.08,3.6,a),p(5.08,3.6,b),p(5.08,4.2,b),p(5.08,4.2,a)],[-Math.cos((a+b)/2),0,-Math.sin((a+b)/2)],CREAM)}
  for(const [r,n,o] of [[4.15,10,0],[2.55,6,.5]])for(let i=0;i<n;i++){const a=(i+o)*TAU/n,x=Math.cos(a)*r,z=Math.sin(a)*r,up=.28+.34*(.5+.5*Math.sin(i*2.4));g.frame(x,z,-Math.sin(a),Math.cos(a),Math.cos(a),Math.sin(a));g.turn(0,0,[[.03,y+.34],[.03,y+4.3]],6,GOLD);horse(g,HORSE[(i*3+(r>3?0:1))%5],SADDLE[(i*2+(r>3?0:3))%5],y+up)}
  return g.mesh('Carousel')
 }
 function pavilion(y){
  const g=new Mason.Builder(0),n=8,ph=Math.PI/8,c=i=>[Math.cos(ph+i*TAU/n)*PR,Math.sin(ph+i*TAU/n)*PR],cols=[];g.world();
  g.turn(0,0,[[PR+.5,y-1.2],[PR+.5,y+.06],[0,y+.06]],8,0xb9b1a2,S.stone,{phase:ph});
  for(let i=0;i<n;i++){const [x,z]=c(i),[a,b]=c((i+1)%n),L=Math.hypot(a-x,b-z),u=[(a-x)/L,(b-z)/L];g.world();g.turn(x,z,[[.42,y-1],[.42,y+.7],[.24,y+.8],[.22,y+4.7],[.42,y+5]],10,CREAM);cols.push([x,z]);g.frame(x,z,u[0],u[1],u[1],-u[0]);g.box(0,L,y+5,y+5.7,-.2,.25,CREAM,S.stone,'');g.box(0,L,y+5.7,y+5.9,-.3,.5,GREEN,0,'');for(let k=1;k<7;k++)g.bar([L*k/7,y+5,.02],[L*(k<3.5?k-.9:k+.9)/7,y+4.5,.02],.03,GREEN)}
  g.world();g.turn(0,0,[[PR+.8,y+5.8],[PR*.52,y+8],[2.1,y+10.1]],8,GREEN,S.slate,{phase:ph});g.turn(0,0,[[PR-.2,y+5.5],[2,y+9.8]],8,0xd8ceb6,0,{phase:ph});
  g.turn(0,0,[[1.9,y+10],[1.9,y+11.3]],8,0xcfe0e8,S.glazed,{phase:ph});g.turn(0,0,[[2.4,y+11.3],[.1,y+13.4],[.06,y+15.4],[0,y+15.5]],8,GREEN,S.slate,{phase:ph});g.poly([[0,y+14.5,0],[1.5,y+14.9,0],[0,y+15.3,0]],[0,0,1],0xc8102e);g.poly([[0,y+14.5,0],[1.5,y+14.9,0],[0,y+15.3,0]],[0,0,-1],0xc8102e);
  return [g.mesh('Carousel pavilion'),cols]
 }
 /* ---------- footbridges from the garage's roof to the top floor ---------- */
 const DECK=99,BRIDGE=[[3418.4,-20934.5,3431.2,-20934.9,3],[3452,-20876.6,3464.4,-20887.6,4]];
 const along=([a,b,c,d],x,z)=>{const L=Math.hypot(c-a,d-b),u=[(c-a)/L,(d-b)/L];return [(x-a)*u[0]+(z-b)*u[1],-(x-a)*u[1]+(z-b)*u[0],L]};
 function floor(x,z,h){if(!data||h<DECK-1||Math.abs(x-3440)>40||Math.abs(z+20905)>40)return null;for(const q of BRIDGE){const [u,v,L]=along(q,x,z);if(u>-.6&&u<L+.8&&Math.abs(v)<q[4]/2)return DECK}return null}
 function bridges(g){const Y=DECK;for(const q of BRIDGE){const [a,b,c,d,w]=q,L=Math.hypot(c-a,d-b),u=[(c-a)/L,(d-b)/L],W=w/2;g.frame(a,b,u[0],u[1],-u[1],u[0]);g.box(-.4,L+.6,Y-.6,Y,-W,W,0xc9c2b2,S.stone,'');for(const s of [-1,1]){g.box(0,L,Y+1.05,Y+1.14,s*W-.06,s*W+.06,GREEN,0,'');for(let i=0;i<=L*2;i++)g.box(Math.min(i/2,L)-.02,Math.min(i/2,L)+.02,Y,Y+1.05,s*W-.02,s*W+.02,GREEN,0,'u')}
  for(const s of [-1,1])for(const e of [.5,L-.5])g.box(e-.08,e+.08,Y,Y+3,s*W-.08,s*W+.08,CREAM,0,'u');gable(g,[-.2,L+.2,-W-.2,W+.2],Y+3,.9,'u',GREEN,CREAM,S.slate,.15,0)}}

 /* ---------- near the player ---------- */
 const solid=(list,x,z,w,d,ry,y0,y1,tag)=>{const o=addCol(x,z,w,d,ry,tag);o.y0=y0;o.y1=y1;list.push(o)};
 let root=null,post=null;
 function lamps(t){
  if(!post){const g=new Mason.Builder(0).world();g.turn(0,0,[[.34,-.6],[.34,.75],[0,.75]],8,0xb9b3a6,S.stone);g.turn(0,0,[[.11,.7],[.075,9]],8,0x3b3f41);for(const s of [-1,1]){g.box(s<0?-1.15:.05,s<0?-.05:1.15,8.9,9,-.04,.04,0x3b3f41,0,'');g.box(s<0?-1.6:.95,s<0?-.95:1.6,8.86,9.02,-.17,.17,0x3b3f41,0,'u');g.poly([[s*.98,8.85,-.14],[s*1.57,8.85,-.14],[s*1.57,8.85,.14],[s*.98,8.85,.14]],[0,-1,0],0xfff3cf,S.lamp)}post=g.geometry()}
  const m=new T.InstancedMesh(post,Mason.material(),t.lamps.length),X=new T.Matrix4();m.name='Lot lamps';t.lamps.forEach(([x,z],i)=>m.setMatrixAt(i,X.makeTranslation(x,ground(x,z),z)));m.castShadow=true;m.computeBoundingSphere();return m
 }
 /* an open roof on posts: the Wawa's pumps, a bank's drive-through */
 function canopy(g,ring){
  const E=Rowhomes.edges(ring,ring.map(()=>1),[]).sort((a,b)=>b.w-a.w),e=E[0],o=E.filter(q=>Math.abs(q.u[0]*e.u[0]+q.u[1]*e.u[1])<.3)[0];if(!o)return;
  let x=0,z=0;for(const q of ring){x+=q[0]/ring.length;z+=q[1]/ring.length}
  const y=ground(x,z),w=e.w/2,d=o.w/2;g.frame(x,z,e.u[0],e.u[1],e.n[0],e.n[1]);g.box(-w,w,y+4.7,y+5.6,-d,d,0xa8242c,0,'');g.box(-w-.05,w+.05,y+5,y+5.3,-d-.05,d+.05,0xf3ecdc,0,'ut');
  for(let i=0,n=Math.max(2,Math.round(w/3.5));i<n;i++){const u=lerp(-w+1.6,w-1.6,i/(n-1));for(const s of d>4.5?[-1,1]:[0]){const v=s*d*.45;g.turn(u,v,[[.2,y-.5],[.2,y+4.7]],8,0xe6e2d8);if(d>3)g.box(u+.5,u+1.5,y,y+1.7,v-.3,v+.3,0xd8d4ca,0,'u')}}
 }
 function open(t){
  t.root=new T.Group();t.root.name='Willow Grove lot';root.add(t.root);
  if(t.lamps.length){t.root.add(t.posts=lamps(t));stats.lamps+=t.lamps.length}
  if(t.roofs){const g=new Mason.Builder(0);for(const r of t.roofs)canopy(g,r);t.root.add(g.mesh('Canopies'))}
  if(!CarModels.ready)return;
  t.list??=t.cars.map(([x,z,a,face,r,q])=>{
   const k=CarModels.pickKind(r),[,l]=CarModels.STREET[k],nx=-Math.sin(a)*face,nz=Math.cos(a)*face,y0=ground(x-nx*1.4,z-nz*1.4),y1=ground(x+nx*1.4,z+nz*1.4),o={k,x,z,y:(y0+y1)/2+.03,a:Math.atan2(-nx,-nz),c:PAINT[Math.floor(q*PAINT.length)],p:Math.atan2(y1-y0,2.8),row:a};
   o.taken=()=>{t.list=t.list.filter(e=>e!==o);if(t.cols.length)harden(t,true)};return o});
  t.field=CarModels.field(t.list.slice());t.root.add(t.field.root);stats.cars+=t.list.length
 }
 const PAINT=['#e9e9e6','#e9e9e6','#2a2d31','#1d1f22','#8d9296','#b9bdc0','#4b5054','#7d1c20','#2a4570','#5a6a5c','#8a8272'];
 function shut(t){harden(t,false);if(t.field){stats.cars-=t.field.count;t.field.drop();t.field=null}if(t.roofs)t.root.children.find(m=>m.name==='Canopies')?.geometry.dispose();if(t.posts){stats.lamps-=t.lamps.length;t.posts.dispose();t.posts=null}root.remove(t.root);t.root=null}
 function harden(t,yes){
  t.cols.forEach(rmCol);t.cols=[];if(!yes)return;
  for(const o of t.list||[]){const [,l,w,h]=CarModels.STREET[o.k];solid(t.cols,o.x,o.z,w,l,-o.row,o.y-.3,o.y+h,'parked')}
  for(const [x,z] of t.lamps){const y=ground(x,z);solid(t.cols,x,z,.34,.34,0,y-1,y+9,'prop')}
 }
 function showRide(yes){
  if(!yes){ride.cols.forEach(rmCol);root.remove(ride.root);ride.root.traverse(o=>o.geometry?.dispose());ride=null;return}
  const y=Math.max(...[0,1,2,3,4,5,6,7].map(i=>ground(RX+Math.cos(i*TAU/8)*PR,RZ+Math.sin(i*TAU/8)*PR)))+.02,r=new T.Group(),[p,c]=pavilion(y),m=rideModel(y+.06),g=new Mason.Builder(0),cols=[];
  p.position.set(RX,0,RZ);m.position.set(RX,0,RZ);bridges(g);r.add(p,m,g.mesh('Footbridges'));
  for(const [x,z] of c)solid(cols,RX+x,RZ+z,.4,.4,0,y-2,y+5.5,'tower');for(const a of [0,Math.PI/4])solid(cols,RX,RZ,4.5,1.9,a,y-1,y+4.2,'tower'),solid(cols,RX,RZ,1.9,4.5,a,y-1,y+4.2,'tower');
  for(const q of BRIDGE){const [a,b,c,d,w]=q,L=Math.hypot(c-a,d-b),A=Math.atan2(d-b,c-a);for(const s of [-1,1])solid(cols,(a+c)/2-Math.sin(A)*s*w/2,(b+d)/2+Math.cos(A)*s*w/2,L/2,.08,-A,DECK-.6,DECK+1.15,'tower')}
  root.add(r);ride={root:r,turn:m,cols,t:performance.now()}
 }
 function update(live,p,all){
  if(!data)return;if(!root){root=new T.Group();root.name='Willow Grove'}if(root.parent!==W.city)W.city.add(root);
  const near=Math.hypot(Math.max(0,Math.abs(p.x-3700)-1000),Math.max(0,Math.abs(p.z+21000)-900));if(near>CARS+200&&!ride&&!tiles.open)return;
  let any=false,opened=false;
  for(const t of tiles.values()){
   const d=Math.hypot(Math.max(0,Math.abs(t.i*TILE+64-p.x)-64),Math.max(0,Math.abs(t.j*TILE+64-p.z)-64)),here=live.has(tkey(t.i,t.j));
   if(!t.root&&here&&d<CARS&&(all||!opened)){open(t);opened=true}else if(t.root&&(!here||d>CARS+30))shut(t);
   if(!t.root)continue;any=true;t.field?.update(p);if((d<SOLID)!==!!t.hard){t.hard=d<SOLID;harden(t,t.hard)}
  }
  tiles.open=any;
  const d=Math.hypot(p.x-RX,p.z-RZ),here=live.has(tkey(Math.floor(RX/128),Math.floor(RZ/128)));
  if(!ride&&here&&d<RIDE)showRide(true);else if(ride&&(!here||d>RIDE+40))showRide(false);
  if(ride){const n=performance.now(),q=Math.min(.1,(n-ride.t)/1000);ride.t=n;ride.turn.rotation.y-=q*.55}
 }
 return {load,lay,rows,trees,floor,update,stats,tiles,get data(){return data},get ride(){return ride}}
})();
