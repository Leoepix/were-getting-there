/* Lincoln Financial Field, 2003 (NBBJ), changed 2013-14. Every seating deck, wing,
   ramp and stair stands where the 2022 laser survey found it (metres, x east,
   z south, absolute heights). Colours follow photographs; facade bays, lettering
   and the turbines' places are estimates. See docs/stadiums.md. */
'use strict';
Stadiums.on&&(()=>{
 const K=Stadiums,S=FINISH,GREEN=0x0d4a43,DEEP=0x0a3530,STEEL=0x4d5458,PRE=0x8f9492,BRICK=0x5b6366,RUST=0x96593b,METAL=0x7d8485,FIELD=3.4,MAIN=10.72,TOP=33.6;
 const C=[-329.6,5727],AX=[.1426,.9898],mid=(a,b,f=.5)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
 /* lower bowl: front of the first row, back of the last, going round clockwise from the west side */
 const BOWL=[[-374.2,5716,-399,5718],[-374.5,5705,-398.5,5707],[-374,5694,-396.7,5685],[-370,5674.5,-393,5663],[-363.5,5667.8,-383,5647],[-355,5666,-366,5642],[-330,5662.5,-331,5637.7],[-315,5660,-308,5636.5],[-304,5667.5,-296,5641.5],[-301.5,5673,-283,5659.5],[-292.5,5692,-268,5689],[-288,5718,-263.3,5719],[-284,5748,-260.2,5747],[-286.3,5765,-262,5762],[-289,5781,-266,5788],[-292.5,5787,-282,5807],[-298,5785.6,-299,5819.5],[-330,5790.2,-331.8,5824.5],[-347.5,5792.3,-351,5829],[-351,5791,-371,5813],[-352.5,5789.5,-374.5,5799.5],[-359.5,5776,-383.5,5783.7],[-367,5761,-391.5,5767],[-372,5738,-397,5742]];
 const backY=i=>({16:12.8,17:13.3,18:13.4,19:12.4})[i%24]??10.95,B=i=>{const p=BOWL[i%24];return [p[0],p[1],4.75,p[2],p[3],backY(i)]};
 const FRONT=BOWL.map(p=>[p[0],p[1]]),BACK=BOWL.map(p=>[p[2],p[3]]);
 /* outside line at the main concourse. n high north wall, p plaza edge, s head of a stair, f full facade, g gate in it */
 const OUT=[[-374,5606.5,'n'],[-305.5,5598.5,'p'],[-300,5596,'p'],[-293.9,5609.7,'s'],[-280.9,5603.7,'p'],[-269.2,5598,'p'],[-262.5,5607,'f'],[-254,5622,'f'],[-231,5669,'f'],[-226,5695,'f'],[-222,5730,'f'],[-221,5752,'f'],[-225,5780,'f'],[-229,5815,'f'],[-239,5827,'f'],[-257,5843,'f'],[-267,5849.5,'f'],[-317,5856.5,'f'],[-354,5861,'f'],[-394.5,5866,'f'],[-404,5843,'f'],[-418,5814,'f'],[-434,5778,'f'],[-439.5,5760.5,'g'],[-443,5729.5,'f'],[-443,5700,'f'],[-438.5,5665,'f'],[-431,5630,'p'],[-422.5,5630.5,'s'],[-400.5,5627.5,'p'],[-400,5612,'p'],[-374,5608.5,'p']],OR=OUT.map(p=>[p[0],p[1]]);
 // [front x,z,y, back x,z,y]
 const CLUBS=[
  [[-392.2,5661.5,19,-407,5653.5,26],[-395,5684,19,-410.5,5686,26],[-398,5706,19,-413.3,5708.5,26]],
  [[-402.5,5709,21.6,-413.3,5709,26],[-400.7,5735,21.6,-409.8,5737,26],[-395.3,5766,21.6,-405.2,5770,26]],
  [[-390,5767.5,19,-405,5771.5,26],[-370.3,5807.5,19,-382.7,5819,26]],
  [[-288.7,5645,18.8,-278.7,5636,26],[-268.7,5686,18.8,-253.7,5682.5,26],[-263.7,5717,18.8,-250.2,5717,26],[-260,5747,18.8,-245.6,5749,26],[-266.2,5790.6,18.8,-253.2,5799.5,26],[-283,5809,18.8,-275.8,5824,26],[-293,5810.6,18.8,-292,5826.3,26]]],
  STRIP=[[-300.8,5822,24.6,-300.6,5827.3,26.6],[-350,5829.5,24.6,-351.5,5834,26.6]],SW=[[-350.5,5830.2,24.1,-354.6,5841,29.2],[-371,5820,24.1,-377.3,5832,29.2]],
  WEST=[[-407.2,5653.4,32.7,-424.5,5645,44.4],[-411,5686,32.7,-429,5688.5,44.5],[-413.8,5709,32.7,-431,5710.5,44.6],[-411.3,5729,32.7,-428.6,5727,44.6],[-405.2,5770.5,32.7,-421.8,5775,44.6],[-383,5819.3,32.7,-396.6,5832,44.6]],
  EAST=[[-278.5,5635.8,32.7,-265.5,5623.5,43.5],[-253.4,5682.5,32.7,-236.6,5679,44.4],[-250,5717,32.7,-233,5716,44.5],[-245.4,5749,32.7,-228.4,5749,44.5],[-252.5,5797.5,32.7,-236.3,5804.5,44]],
  SOUTH=[[-252.5,5802.8,32.7,-242.3,5814,45],[-275.8,5824.3,32.7,-268.7,5840.5,45],[-330,5831.8,32.7,-335,5850.2,45],[-352,5834.5,32.7,-354.5,5853.6,45]],
  NORTH=[[-369.5,5639,26.4,-372.5,5614,44],[-330,5633.7,26.4,-338.5,5609.5,44],[-309.5,5630.5,26.4,-304.5,5605,44]];
 const st=p=>[p[0],p[1],p[2],p[3],p[4],p[5]];
 /* the wings: inner edge, crease, outer edge, and the truss outside them, north to south */
 const WW={i:[[-421.5,5634],[-419.5,5657],[-418.8,5686],[-418.6,5705],[-417,5727],[-409,5770],[-401,5805.5],[-395.5,5827],[-389.5,5842],[-393,5850]],
  b:[[-427,5630.5],[-430.5,5656],[-434.2,5686],[-436,5702],[-432.6,5727],[-427,5770],[-412.5,5808],[-404.5,5828],[-398,5844],[-394,5851]],
  o:[[-429,5630],[-434,5656],[-439.3,5686],[-441.6,5702],[-438.6,5727],[-432,5774],[-416.5,5810.5],[-407,5831],[-399.5,5845.5],[-394.8,5852]],
  t:[[-431,5622],[-438,5652],[-444,5685],[-446,5702],[-444,5726],[-438,5774],[-421,5809],[-410,5827],[-401,5843],[-395.5,5857]]},
  EW={i:[[-269.5,5612],[-263,5633],[-247.3,5680],[-241,5710],[-240.3,5733],[-237,5761],[-236.8,5794],[-238.3,5820],[-233,5825.5]],
  b:[[-265,5605],[-255.5,5627.5],[-235.8,5674],[-229,5706],[-226.5,5733],[-223.5,5761],[-228.8,5794],[-230.3,5815],[-231.5,5826]],
  o:[[-263,5603.5],[-252,5625.5],[-229.5,5671],[-223.3,5704],[-219.5,5733],[-219.3,5761],[-225.2,5794],[-228,5814],[-230.3,5827]],
  t:[[-264,5597],[-247.5,5624],[-226.5,5670],[-219.3,5704],[-215,5733],[-215.5,5761],[-220.5,5794],[-224.5,5814],[-229,5829.5]]};
 const len=P=>{const l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return l};
 const on=(P,i,f)=>mid(P[i],P[i+1],f);

 function* model(g,b,t){
  const far=g.lod>0;g.world();
  const wall=(a,b,y0,y1,to,col,k=0,uv)=>{const n=[-(b[1]-a[1]),0,b[0]-a[0]];if((to[0]-a[0])*n[0]+(to[1]-a[1])*n[2]<0){n[0]*=-1;n[2]*=-1}g.poly([[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]],n,col,k,uv)};
  const both=(a,b,y0,y1,col,k,uv)=>{const n=[a[0]-(b[1]-a[1]),a[1]+b[0]-a[0]],m=[a[0]+(b[1]-a[1]),a[1]-b[0]+a[0]];wall(a,b,y0,y1,n,col,k,uv);wall(a,b,y0,y1,m,col,k,uv)};
  const guard=(a,b,y,h=1.1)=>{K.solid(t,a,b,y-.5,y+h,.06);if(far)return both(a,b,y+h-.12,y+h,METAL);const w=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(w/2.2));for(const k of [.35,.7,h])g.bar([a[0],y+k,a[1]],[b[0],y+k,b[1]],.03,METAL);for(let i=0;i<=n;i++){const p=mid(a,b,i/n);g.bar([p[0],y,p[1]],[p[0],y+h,p[1]],.035,METAL)}};
  const prism=(R,y0,y1,col,k=0,roof=0x8f9190,hard=true)=>{K.edges(g,R,(w,e)=>{g.face(0,w,y0,y1,0,col,k,k===S.ribbon||k===S.glazed||k===S.grid?[[0,0],[Math.round(w/3),0],[Math.round(w/3),Math.round((y1-y0)/4)],[0,Math.round((y1-y0)/4)]]:undefined);if(hard)K.solid(t,e.a,e.b,y0-1,y1)});K.slab(g,null,R,y1,roof,{thick:0,walk:false})};
  const panes=(a,b,y0,y1,to,every=2.2)=>{const w=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(w/every)),f=Math.max(1,Math.round((y1-y0)/3.6));wall(a,b,y0,y1,to,0x7d9aa0,S.glazed,[[0,0],[n,0],[n,f],[0,f]])};

  /* ---- field ---- */
  if(t){
   K.field(t,FRONT,FIELD,paint,14);
   for(const e of [-1,1]){ // goalposts stand behind the end lines
   }
  }
  const at=(l,w)=>[C[0]+AX[0]*l+AX[1]*w,C[1]+AX[1]*l-AX[0]*w];
  for(const e of [-1,1]){const p=at(e*56.8,0),q=at(e*54.9,0),Y=FIELD+.06,l=at(e*54.9,-2.82),r=at(e*54.9,2.82),c=0xf0c93a;g.bar([p[0],Y,p[1]],[p[0],Y+2.2,p[1]],.09,c);g.bar([p[0],Y+2.2,p[1]],[q[0],Y+3.05,q[1]],.09,c);g.bar([l[0],Y+3.05,l[1]],[r[0],Y+3.05,r[1]],.07,c);for(const v of [l,r])g.bar([v[0],Y+3.05,v[1]],[v[0],Y+13.7,v[1]],.05,c);g.box(p[0]-.3,p[0]+.3,Y,Y+1.9,p[1]-.3,p[1]+.3,GREEN,0,'u');K.solid(t,[p[0]-.3,p[1]],[p[0]+.3,p[1]],2,6,.3)}
  // team benches and pads along both sidelines
  if(!far)for(const e of [-1,1])for(const l of [-12,-4,4,12]){const p=at(l-3,e*30),q=at(l+3,e*30);g.frame(p[0],p[1],(q[0]-p[0])/6,(q[1]-p[1])/6,-e*AX[1],e*AX[0]);g.box(0,6,FIELD+.35,FIELD+.5,-.25,.25,0xd4d8d8,0,'');g.box(0,6,FIELD+.5,FIELD+1.05,-.28,-.2,GREEN,0,'');for(const u of [.5,5.5])g.box(u,u+.1,FIELD,FIELD+.35,-.2,.2,0x777c7e,0,'');g.world()}
  yield;

  /* ---- lower bowl, open to the concourse behind the last row ---- */
  const lower={rows:27,seat:GREEN,ends:false,under:0,open:'back',front:1.05,drop:1.6,con:0xb4b1a8,skirtCol:PRE};
  yield* K.tier(g,t,[20,21,22,23,24,25,26,27,28,29,30,31,32].map(B),lower);
  yield* K.tier(g,t,[32,33].map(B),{...lower,open:'both',front:0,drop:1.4,rows:27});
  yield* K.tier(g,t,[33,34,35,36,37,38,39].map(B),lower);
  yield* K.tier(g,t,[39,40,41,42,43].map(B),{...lower,rows:38,open:'',skirt:3,rail:1.1});
  yield* K.tier(g,t,[43,44].map(B),{...lower,open:'both',front:0,drop:1.4,rows:27});
  if(t)K.solid(t,BACK[19],mid(BACK[19],BACK[20],.8),9.5,13.4);
  for(const [i,j] of [[8,9],[19,20]]){const a=FRONT[i],b=FRONT[j],m=mid(a,b),d=[C[0]-m[0],C[1]-m[1]],l=Math.hypot(...d),to=p=>[p[0]+d[0]/l*2.6,p[1]+d[1]/l*2.6];K.ramp(g,t,[to(a),to(b)],FIELD+.06,[a,b],4.75,{steps:true,sides:0,thick:.1})}

  /* ---- main concourse and plazas ---- */
  K.slab(g,t,OR,MAIN,0xa9a59b,{thick:.7,holes:[BACK]});yield;
  // stairs: north-west, north-east and west gates, each with a landing
  const flight=(p,q,d,y0,run)=>{const o=(v,s)=>[v[0]+d[0]*s,v[1]+d[1]*s],Y=[y0,(y0+MAIN)/2,(y0+MAIN)/2,MAIN];for(let i=0;i<3;i++){const A=[o(p,run[i]),o(q,run[i])],D=[o(p,run[i+1]),o(q,run[i+1])];if(i===1){K.slab(g,t,[A[0],A[1],D[1],D[0]],Y[1],0xb5b0a4,{thick:.3});for(const k of [0,1])guard(A[k],D[k],Y[1])}else K.ramp(g,t,A,Y[i],D,Y[i+1],{steps:true,col:0xb5b0a4});
    for(const k of [0,1]){const a=A[k],b=D[k];g.poly([[a[0],2,a[1]],[b[0],2,b[1]],[b[0],Y[i+1],b[1]],[a[0],Y[i],a[1]]],[p[0]-q[0],0,p[1]-q[1]].map(v=>k?-v:v),BRICK,S.metal);K.solid(t,a,b,0,Math.min(Y[i],Y[i+1]),.08)}
    if(!i){const w=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.floor(w/6);if(!far)for(let k=1;k<n;k++){const f=k/n,a=mid(A[0],A[1],f),b=mid(D[0],D[1],f);g.bar([a[0],Y[0]+.95,a[1]],[b[0],Y[1]+.95,b[1]],.03,METAL)}}}};
  flight([-424,5617],[-402,5614],[.105,.9945],4.6,[0,4.5,9,13.55]);
  flight([-300,5596],[-287,5590],[.41,.912],4.6,[0,6.2,9,15.05]);
  flight([-458,5731.2],[-454.5,5762.2],[.9937,-.112],4.65,[0,6.8,9.2,15.1]);yield;

  /* ---- outside walls ---- */
  const bay=(w,y0,y1)=>{ // one length of facade between two levels: brick piers, precast bands, glass and metal panels
   const n=Math.max(1,Math.round(w/8.5)),p=w/n;
   if(far){g.face(0,w,y0,y1,0,METAL,S.glazed,[[0,0],[n*4,0],[n*4,6],[0,6]]);for(const v of [y0,18.2,25.6,y1-.7])g.box(0,w,v,v+1.1,0,.35,PRE,0,'blr');return}
   for(const [a,c,k] of [[y0+1.1,17.4,0],[19.3,25,1],[26.7,y1-.7,2]])for(let i=0;i<n;i++){const u=i*p+.6,v=(i+1)*p-.6,m=Math.max(1,Math.round((v-u)/1.9));if((k===1&&i%3===1)||(k===2&&i%2)){g.face(u,v,a,c,.02,METAL,S.metal);g.bar([u,a,.15],[v,c,.15],.13,STEEL);g.bar([u,c,.15],[v,a,.15],.13,STEEL)}else g.face(u,v,a,c,.02,0x6f8c92,S.glazed,[[0,0],[m,0],[m,2],[0,2]])}
   for(const v of [y0,17.4,25,y1-.7])g.box(0,w,v,v+(v===y1-.7?1.3:1.7),0,.4,PRE,S.stone,'blr');
   for(let i=0;i<=n;i++)g.box(clamp(i*p-.6,0,w-1.2),clamp(i*p+.6,1.2,w),y0,y1-.7,0,.55,i%3?BRICK:RUST,S.metal,'bt')
  };
  const n=OUT.length,cen=C;
  for(let i=0;i<n;i++){
   const [ax,az,kind]=OUT[i],a=[ax,az],b=OR[(i+1)%n],w=K.along(g,a,b,[2*(a[0]+b[0])/2-cen[0],(a[1]+b[1])-cen[1]]);
   const m=Math.max(1,Math.round(w/8.5)),p=w/m,low=1.6;
   g.face(0,w,low,MAIN-.7,0,BRICK,S.metal);g.box(0,w,MAIN-.75,MAIN+.02,0,.25,PRE,S.stone,'b');
   if(kind!=='s'&&!far)for(let k=0;k<m;k++){const u=k*p+p*.22,v=(k+1)*p-p*.22;g.face(u,v,5.2,8.7,.03,k%4===2?0x59646a:0x2f3b40,k%4===2?S.metal:S.glass,[[.3,0],[.3,0],[.3,1],[.3,1]]);g.box(u-.2,v+.2,8.7,9.2,0,.2,PRE,0,'b')}
   if(kind!=='s')K.solid(t,a,b,0,MAIN);
   if(kind==='n'){
    const L=w;g.box(0,L,MAIN,14.6,0,.5,BRICK,S.metal,'b');K.solid(t,a,b,MAIN-1,32);
    if(far)g.face(0,L,14.6,31.7,0,0x6f8c92,S.glazed,[[0,0],[34,0],[34,5],[0,5]]);else for(let k=0;k<m;k++)g.face(k*p+.7,(k+1)*p-.7,14.6,27.2,.02,0x6f8c92,S.glazed,[[0,0],[4,0],[4,4],[0,4]]);
    for(let k=0;k<=m;k++)g.box(clamp(k*p-.7,0,L-1.4),clamp(k*p+.7,1.4,L),14.6,27.2,0,.6,RUST,S.metal,'bt');
    g.box(0,L,27.2,31.7,0,.8,PRE,S.stone,'b');g.box(0,L,31.7,32.6,-.3,.8,METAL,0,'b');g.box(4,L-4,8.9,9.9,0,5,0x4f5a5e,0,'b'); // the glass canopy over the doors
    if(!far)for(let u=8;u<L-6;u+=9)g.bar([u,9.9,4.6],[u,14,.5],.07,STEEL);
    if(t){const q=g.at(L/2,.9),N=[g.f[4],g.f[5]];K.board(t,[q[0],27.7,q[1]],N,46,3.4,K.text('LINCOLN FINANCIAL FIELD',{bg:null,ink:'#12403b'}),{px:24,glow:.35,clear:true})}
   }
   if(kind==='p'){g.world();guard(a,b,MAIN)}
   if(kind==='f'){bay(w,MAIN,TOP);K.solid(t,a,b,MAIN-1,TOP+1)}
   if(kind==='g'){g.box(0,w,16.4,18.2,0,.5,PRE,S.stone,'b');g.face(0,w,18.2,TOP,0,0x6f8c92,S.glazed,[[0,0],[15,0],[15,4],[0,4]]);g.poly([[0,16.4,0],[w,16.4,0],[w,16.4,.5],[0,16.4,.5]],[0,-1,0],PRE);
    for(let k=0;k<=4;k++){const u=clamp(k*w/4,.6,w-.6);g.box(u-.6,u+.6,MAIN,16.4,-.6,.5,BRICK,S.metal,'');const q=g.at(u-.6,0),r=g.at(u+.6,0);K.solid(t,q,r,MAIN-1,16.5,.55)}
    g.box(0,w,TOP-.7,TOP+.6,0,.4,PRE,S.stone,'b');if(t){const q=g.at(w/2,.55);K.board(t,[q[0],16.55,q[1]],[g.f[4],g.f[5]],14,1.4,K.text('WEST GATE',{bg:null,ink:'#12403b'}),{glow:.3,clear:true})}}
   g.world();if(i%5===4)yield
  }
  // solar panels cover the south wall towards I-95
  for(const i of [16,17,18]){const a=OR[i],b=OR[i+1],w=K.along(g,a,b,[a[0],a[1]+50]);const N=Math.max(1,Math.floor((w-3)/1.75));g.poly([[1.5,19.5,.65],[w-1.5,19.5,.65],[w-1.5,TOP+3,1.5],[1.5,TOP+3,1.5]],[0,.1,1],0x22375c,S.glazed,[[0,0],[N,0],[N,16],[0,16]]);g.box(1.5,w-1.5,19.3,TOP+3.1,.5,.62,0x59646a,0,'bf');g.world()}
  yield;

  /* ---- decks above ---- */
  const club={seat:GREEN,under:.8,aisle:8.5,front:.95,drop:1.4,rail:.9,con:0xb4b1a8};
  for(const [i,c] of CLUBS.entries()){yield* K.tier(g,t,c.map(st),{...club,rows:i===1?11:17});
   for(let k=1;k<c.length;k++){const a=[c[k-1][3],c[k-1][4]],q=[c[k][3],c[k][4]];panes(a,q,26.9,31.9,C)}} // suites above the club seats
  yield* K.tier(g,t,STRIP.map(st),{...club,rows:5,front:1});panes([STRIP[0][3],STRIP[0][4]],[STRIP[1][3],STRIP[1][4]],27.6,31.9,C);
  yield* K.tier(g,t,SW.map(st),{...club,rows:12,skirt:3});
  const logo=(sh,r)=>GREEN,high={rows:20,seat:logo,under:.8,aisle:9,skirt:TOP?10.8:0,skirtCol:METAL,skirtKind:S.metal,con:0xb4b1a8,drop:1.3};
  yield* K.tier(g,t,WEST.map(st),high);yield* K.tier(g,t,EAST.map(st),{...high,ends:false});yield* K.tier(g,t,SOUTH.map(st),{...high,rows:21});
  yield* K.tier(g,t,NORTH.map(st),{...high,rows:29,skirt:12.3,under:1});
  { // open north end of the east deck, reached from the ramp tower
   const e=EAST[0],f=[e[0],e[1]],q=[e[3],e[4]],P=k=>mid(f,q,k),H=k=>lerp(32.7,43.5,k),o=[-.69,-.73],off=(p,s)=>[p[0]+o[0]*s,p[1]+o[1]*s];
   for(const [a,c] of [[0,.03],[.15,1]]){const A=P(a),D=P(c);for(const s of [1,-1])g.poly([[A[0],H(a)-1,A[1]],[D[0],H(c)-1,D[1]],[D[0],H(c)+1.1,D[1]],[A[0],H(a)+1.1,A[1]]],[o[0]*s,0,o[1]*s],0xb4b1a8);for(let k=0;k<6;k++){const u=lerp(a,c,k/6),v=lerp(a,c,(k+1)/6);K.solid(t,P(u),P(v),H(u)-1.5,H(v)+1.1)}}
   const R=[P(.02),P(1),[-264.2,5619],[-265.2,5609],[-275.2,5613.5],off(P(1),3),off(P(.02),3)];
   K.slab(g,t,R,33.55,0xa9a59b,{thick:.5});for(const [a,c] of [[1,2],[2,3],[4,5],[5,6],[6,0]])guard(R[a],R[c],33.55)
  }
  // fascia of the lower stands behind the boards, and the ends of the big stands
  for(let i=1;i<3;i++)wall([NORTH[i-1][0],NORTH[i-1][1]],[NORTH[i][0],NORTH[i][1]],15.2,25.6,C,0x20292b);
  wall([STRIP[0][0],STRIP[0][1]],[STRIP[1][0],STRIP[1][1]],15.2,24,C,0x20292b);
  const tie=(P,y0,y1,to)=>{for(let i=1;i<P.length;i++){panes(P[i-1],P[i],y0,y1,to);wall(P[i-1],P[i],y0,y1,[2*P[i][0]-to[0],2*P[i][1]-to[1]],PRE)}};
  tie([[-392.2,5661.5],[-407,5653.5],[-424.5,5645],[-433.5,5641]],16.2,TOP,[-405,5600]);tie([[-370.3,5807.5],[-382.7,5819],[-396.6,5832],[-404,5843]],16.2,TOP,[-370,5850]);
  tie([[-288.7,5645],[-278.7,5636],[-265.5,5623.5],[-254,5622]],16.2,32.4,[-290,5600]);tie([[-372.5,5614],[-369.5,5639]],15.2,26,[-400,5620]);tie([[-304.5,5605],[-309.5,5630.5]],15.2,26,[-280,5615]);yield;
  // ceilings over the concourse, and the roofs between the stands and the facade
  const strip=(P,Q,y,col,down)=>{for(let i=1;i<P.length;i++)g.poly([[P[i-1][0],y,P[i-1][1]],[P[i][0],y,P[i][1]],[Q[i][0],y,Q[i][1]],[Q[i-1][0],y,Q[i-1][1]]],[0,down?-1:1,0],col)};
  const f=T=>T.map(p=>[p[0],p[1]]),k=T=>T.map(p=>[p[3],p[4]]);
  const wf=[[-433.5,5641],[-441,5686],[-443,5710],[-443,5729],[-436,5772],[-404,5843]],ef=[[-254,5622],[-228.5,5681],[-223.5,5717],[-221,5749],[-228.5,5806]],sf=[[-230,5817],[-262,5846],[-334,5858.5],[-355,5861]];
  strip([...f(CLUBS[0]),[-400.7,5735],[-390,5767.5],[-370.3,5807.5]],wf,16.2,0xc9c5ba,1);strip([[-288.7,5645],[-268.7,5686],[-263.7,5717],[-260,5747],[-266.2,5790.6]],ef,16.2,0xc9c5ba,1);strip([[-266.2,5790.6],[-283,5809],[-330,5826],[-350,5829.5]],sf,16.2,0xc9c5ba,1);strip(f(NORTH),[[-374,5606.5],[-340,5602.5],[-305.5,5598.5]],15.2,0xc9c5ba,1);
  strip(k(WEST),wf,TOP,0x9a9b98);strip(k(EAST),ef,TOP,0x9a9b98);strip(k(SOUTH),sf,TOP,0x9a9b98);strip(k(NORTH),[[-374,5606.5],[-340,5602.5],[-305.5,5598.5]],31.7,0x9a9b98);
  K.slab(g,null,[[-355,5861],[-394.5,5866],[-404,5843],[-378,5833],[-354.5,5842]],29,0x9a9b98,{thick:.6,walk:false});
  K.slab(g,null,[[-250,5801],[-236.3,5804.5],[-229,5815],[-242,5814]],TOP,0x9a9b98,{thick:.6,walk:false});
  // columns of the concourse
  if(!far||t)for(const T of [WEST,EAST,SOUTH])for(let i=1;i<T.length;i++){const w=Math.hypot(T[i][0]-T[i-1][0],T[i][1]-T[i-1][1]),m=Math.max(1,Math.round(w/11));for(let j=0;j<m;j++){const s=(j+.5)/m,p=[lerp(T[i-1][0],T[i][0],s),lerp(T[i-1][1],T[i][1],s)];g.box(p[0]-.45,p[0]+.45,MAIN,16.2,p[1]-.45,p[1]+.45,PRE,0,'tu');K.solid(t,[p[0]-.45,p[1]],[p[0]+.45,p[1]],MAIN-1,16.5,.45)}}
  yield;
  // north-east deck with its bar box, 27.5 m
  K.slab(g,null,[[-309.3,5630.5],[-293,5639],[-286,5637],[-283,5629],[-303,5617.5],[-306,5614]],27.5,0xa9a59b,{thick:.8,walk:false});prism([[-299,5616],[-284.5,5624],[-287,5630],[-302,5621.5]],27.5,32.3,METAL,S.metal,0x8f9190,false);
  if(!far)for(const [x,z] of [[-303,5619],[-288,5626],[-293,5637]])g.box(x-.5,x+.5,MAIN,26.7,z-.5,z+.5,PRE,0,'tu');
  // standing decks in the north-west corner of the bowl
  prism([[-389.5,5642],[-379,5632.5],[-370,5633],[-371,5639.5],[-378,5640],[-385,5646]],MAIN,15.6,PRE,S.stone,0xa9a59b);
  yield;

  /* ---- ramp towers: switchbacks in open concrete frames ---- */
  const tower=(o,u,v,L,W,y0,y1,legs,walk,base)=>{
   const T_=walk?t:null,P=(a,b)=>[o[0]+u[0]*a+v[0]*b,o[1]+u[1]*a+v[1]*b],e=3.2,h=(y1-y0)/legs;
   for(let i=0;i<legs;i++){const lane=i%2?[W/2+.15,W]:[0,W/2-.15],a=i%2?L-e:e,c=i%2?e:L-e,Y=y0+i*h;
    K.ramp(g,T_,[P(a,lane[0]),P(a,lane[1])],Y,[P(c,lane[0]),P(c,lane[1])],Y+h,{sides:1.05,thick:.45,col:0xb0aca2,rail:METAL});
    const q=i%2?[0,e]:[L-e,L];if(i<legs-1||!walk)K.slab(g,T_,[P(q[0],0),P(q[1],0),P(q[1],W),P(q[0],W)],Y+h,0xb0aca2,{thick:.45});
    if(i%2===0){guard(P(L,0),P(L,W),Y+h);guard(P(L-e,0),P(L,0),Y+h);guard(P(L-e,W),P(L,W),Y+h)}else if(i<legs-1){guard(P(0,0),P(0,W),Y+h);guard(P(0,0),P(e,0),Y+h);guard(P(0,W),P(e,W),Y+h)}
    for(const b of [0,W]){const s=P(0,b),z=P(L,b),m=P(L/2,b),out=[2*m[0]-P(L/2,W/2)[0],2*m[1]-P(L/2,W/2)[1]];wall(s,z,Y+h-.5,Y+h+.6,out,i%2?METAL:PRE)}}
   if(walk){K.slab(g,T_,[P(0,0),P(e,0),P(e,W),P(0,W)],y1,0xb0aca2,{thick:.45});K.slab(g,T_,[P(0,0),P(e,0),P(e,W),P(0,W)],y0+.02,0xb0aca2,{thick:.1});guard(P(e,0),P(e,W/2-.1),y1);K.solid(t,P(e,W/2),P(e,W),y0-.5,y0+1.2);guard(P(0,0),P(e,0),y1);guard(P(0,W),P(e,W),y1)}
   for(const a of [.3,L/2,L-.3])for(const b of [-.25,W/2,W+.25]){const p=P(a,b);g.box(p[0]-.32,p[0]+.32,base,y1+(b===W/2?0:2.4),p[1]-.32,p[1]+.32,PRE,0,'u')}
   K.slab(g,null,[P(-.6,-.6),P(L+.6,-.6),P(L+.6,W+.6),P(-.6,W+.6)],y1+3,0x9a9b98,{thick:.5,walk:false});
   if(!walk)for(const [a,b,c,d] of [[0,0,L,0],[L,0,L,W],[L,W,0,W],[0,W,0,0]])K.solid(t,P(a,b),P(c,d),0,y1)
  };
  // north-east: from the plaza to the top deck. Its foot stands on a brick base.
  tower([-275.2,5613.5],[-.409,-.912],[.912,-.409],30,10.8,MAIN,33.55,8,true,MAIN);
  prism([[-280.9,5603.7],[-287.7,5586],[-277.6,5581.7],[-269.2,5598]],2,MAIN-.05,BRICK,S.metal,0xa9a59b);yield;
  tower([-443.2,5696],[-.12,-.9928],[-.9928,.12],38,10,4.6,TOP-3,9,false,2);
  tower([-361.5,5850.8],[-.991,.13],[.13,.991],32,9,4.6,TOP-6,8,false,2);yield;
  // lift and service towers beside the wings
  for(const [R,y] of [[[[-452.5,5697],[-442.5,5695.5],[-441,5709.5],[-450,5710]],42.2],[[[-445.5,5668],[-437,5666],[-440,5694],[-442.5,5694]],37.7],[[[-440,5780],[-431,5779],[-427,5796],[-438,5797]],42.3],[[[-438,5797],[-427,5796],[-421.5,5809],[-436,5811]],37.6],[[[-436,5811],[-421,5809],[-421,5821],[-432,5823]],32.5],[[[-227.5,5673],[-216,5674],[-218,5700],[-224,5700]],33.6],[[[-216,5672],[-203,5673],[-203.5,5684.5],[-217.5,5682.5]],31.2],[[[-217.5,5682.5],[-203.5,5684.5],[-205.5,5700.5],[-219,5702.5]],37.9],[[[-219,5702.5],[-205.5,5700.5],[-209.5,5725],[-220,5724]],42.4]])prism(R,2,y,y>40?METAL:BRICK,y>40?S.metal:S.metal);
  // the round corner of the north-west plaza and the lit frame on top
  g.turn(-386,5625.5,[[8,2],[8,27.5],[0,27.5]],far?12:24,0x7d9aa0,S.glazed);if(t)for(let i=0;i<10;i++){const a=i*TAU/10,b=a+TAU/10;K.solid(t,[-386+8*Math.cos(a),5625.5+8*Math.sin(a)],[-386+8*Math.cos(b),5625.5+8*Math.sin(b)],2,27)}
  prism([[-385,5612.5],[-376,5611.5],[-375.5,5629.5],[-384,5630.5]],2,37,BRICK,S.metal);
  for(const x of [-389.5,-384])for(const z of [5617,5630.5])g.bar([x,27.5,z],[x,47,z],.22,STEEL);for(const y of [31,36.5,42,47]){for(const x of [-389.5,-384])g.bar([x,y,5617],[x,y,5630.5],.15,STEEL);for(const z of [5617,5630.5])g.bar([-389.5,y,z],[-384,y,z],.15,STEEL)}
  if(t)K.board(t,[-390,33,5623.7],[-1,0],12.5,9.5,(c,w,h)=>{c.fillStyle='#0b3f39';c.fillRect(0,0,w,h);c.fillStyle='#e9eeee';c.textAlign='center';c.font=`800 ${h*.3}px Arial`;c.fillText('THE',w/2,h*.36);c.fillText('LINC',w/2,h*.74)},{glow:.5});
  yield;

  /* ---- the wings ---- */
  for(const [side,W] of [[-1,WW],[1,EW]]){
   K.slab(g,null,[...W.i,...W.b.slice().reverse()],56.5,0xe3e5e3,{thick:1.1,walk:false,under:0xd9dcda,edge:0xeef0ee});
   const m=W.i.length;
   for(let i=1;i<m;i++){const p=W.b[i-1],q=W.b[i],r=W.o[i],s=W.o[i-1];for(const [d,e] of [[0,1],[-.35,-1]])g.poly([[p[0],53.8+d,p[1]],[q[0],53.8+d,q[1]],[r[0],52.6+d,r[1]],[s[0],52.6+d,s[1]]],[0,e,0],0xc9cfd0,S.metal);wall(s,r,52.25,52.6,[C[0]+side*400,p[1]],0xeef0ee)}
   // truss outside the wing, columns to the ground, and a rib under the roof every ten metres
   const L=len(W.t);for(let i=1;i<m;i++){
    const w=L[i]-L[i-1],n=Math.max(1,Math.round(w/(far?20:10)));
    for(let j=0;j<n;j++){
     const a=on(W.t,i-1,j/n),b=on(W.t,i-1,(j+1)/n),c=on(W.o,i-1,j/n),d=on(W.b,i-1,j/n),e=on(W.i,i-1,j/n),h=mid(a,b);
     for(const y of [51.2,59])g.bar([a[0],y,a[1]],[b[0],y,b[1]],y>55?.28:.22,STEEL);
     g.bar([a[0],51.2,a[1]],[h[0],59,h[1]],.13,STEEL);g.bar([h[0],59,h[1]],[b[0],51.2,b[1]],.13,STEEL);
     const foot=[lerp(a[0],c[0],.15),lerp(a[1],c[1],.15)];g.bar([foot[0],2,foot[1]],[a[0],59,a[1]],.34,STEEL);
     g.bar([a[0],51.6,a[1]],[d[0],53.2,d[1]],.2,STEEL);g.bar([a[0],59,a[1]],[d[0],56.6,d[1]],.16,STEEL);
     g.bar([d[0],55,d[1]],[e[0],55.1,e[1]],.26,STEEL);g.bar([foot[0],TOP+4,foot[1]],[d[0],53.4,d[1]],.2,STEEL);
     if(!far){const u=mid(d,e,.5);g.bar([d[0],53.4,d[1]],[u[0],55,u[1]],.12,STEEL)}
     K.solid(t,[foot[0]-.35,foot[1]],[foot[0]+.35,foot[1]],1,50,.35)
    }
    if(i%3===2)yield
   }
   // columns from the top deck up to the roof
   const D=side<0?WEST:EAST;for(let i=1;i<D.length;i++){const w=Math.hypot(D[i][3]-D[i-1][3],D[i][4]-D[i-1][4]),n=Math.max(1,Math.round(w/11));for(let j=0;j<n;j++){const s=(j+.5)/n,x=lerp(D[i-1][3],D[i][3],s),z=lerp(D[i-1][4],D[i][4],s);g.bar([x,TOP,z],[x,55.4,z],.3,STEEL)}}
   // floodlights on a catwalk along the inner edge
   for(let i=2;i<m-1;i++){const a=W.i[i-1],b=W.i[i],w=K.along(g,a,b,C),n=Math.max(1,Math.floor(w/9));g.box(.5,w-.5,54.2,54.35,.2,1.3,0x6d7477,0,'');
    for(let j=0;j<n;j++){const u=(j+.5)*w/n;K.lamps(g,u-3.2,u+3.2,54.4,55.9,1.2,2,8)}g.world()}
   yield;
   // panels on the roof, where the survey shows a raised field on it
   const pan=side<0?[[-430.5,5700],[-424,5700],[-420,5757],[-426.5,5757]]:[[-241,5682],[-234.5,5682],[-229.5,5742],[-236,5742]];g.poly(pan.map(p=>[p[0],56.75,p[1]]),[0,1,0],0x22375c,S.glazed,[[0,0],[6,0],[6,48],[0,48]]);
  }

  /* ---- boards ---- */
  if(t){
   const face=(a,b,y,h,draw,o,out=.35,W)=>{const m=mid(a,b),n=[-(b[1]-a[1]),b[0]-a[0]],l=Math.hypot(...n);if((C[0]-m[0])*n[0]+(C[1]-m[1])*n[1]<0){n[0]*=-1;n[1]*=-1}n[0]/=l;n[1]/=l;K.board(t,[m[0]+n[0]*out,y,m[1]+n[1]*out],n,W||l,h,draw,o)};
   const screen=(home)=>(c,w,h)=>{c.fillStyle='#04211f';c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#0c4a43';c.fillRect(w*.27,h*.05,w*.46,h*.9);c.fillStyle='#eef3f2';c.font=`800 ${h*.42}px Arial`;c.fillText(home?'E-A-G-L-E-S':'FLY EAGLES FLY',w/2,h*.4,w*.42);c.font=`600 ${h*.16}px Arial`;c.fillText('LINCOLN FINANCIAL FIELD',w/2,h*.76,w*.4);
    for(const [x,a,b] of [[.135,'PHILADELPHIA','24'],[.865,'VISITORS','17']]){c.fillStyle='#eef3f2';c.font=`700 ${h*.16}px Arial`;c.fillText(a,w*x,h*.22,w*.22);c.fillStyle='#ffd75a';c.font=`800 ${h*.5}px Arial`;c.fillText(b,w*x,h*.62)}};
   face([-369.5,5639],[-309.5,5630.5],16.4,8.23,screen(1),{px:32,glow:.8},1.2,58.5);face([STRIP[0][0],STRIP[0][1]],[STRIP[1][0],STRIP[1][1]],15.3,8.23,screen(0),{px:32,glow:.8},.5,48.8);
   for(const T of [WEST,EAST,SOUTH])for(let i=1;i<T.length;i++)face([T[i-1][0],T[i-1][1]],[T[i][0],T[i][1]],31.75,.95,ribbon(i),{px:20,glow:.75},.25);
   for(const T of CLUBS)for(let i=1;i<T.length;i++)face([T[i-1][0],T[i-1][1]],[T[i][0],T[i][1]],T[i][2]-1.1,.9,ribbon(i+1),{px:20,glow:.75},.25)
  }
  // small wind turbines on the rims of the north and south stands
  for(const T of [NORTH,SOUTH])for(let i=0;i<7;i++){const s=(i+.5)/7*(T.length-1),j=Math.min(T.length-2,s|0),f=s-j,x=lerp(T[j][3],T[j+1][3],f),z=lerp(T[j][4],T[j+1][4],f),y=T===NORTH?45:46;g.bar([x,y,z],[x,y+5,z],.08,STEEL);if(!far)for(let q=0;q<3;q++){let v=null;for(let e=0;e<=5;e++){const a=q*TAU/3+e*.42,p=[x+Math.cos(a)*1.1,y+4+e*.75,z+Math.sin(a)*1.1];if(v)g.bar(v,p,.09,0xf2f3f1);if(e===1||e===4)g.bar([x,p[1],z],p,.04,STEEL);v=p}}g.bar([x,y+5,z],[x,y+7.8,z],.05,STEEL)}
  g.world()
 }
 const ribbon=i=>(c,w,h)=>{c.fillStyle='#04302c';c.fillRect(0,0,w,h);c.fillStyle='#e8f0ee';c.textAlign='center';c.textBaseline='middle';c.font=`700 ${h*.7}px Arial`;const T=['GO BIRDS','PHILADELPHIA','EAGLES','THE LINC'],n=Math.max(1,Math.round(w/420));for(let k=0;k<n;k++)c.fillText(T[(k+i)%4],(k+.5)*w/n,h*.54)};
 /* regulation field: 120 by 53 1/3 yards, in yards along (l) and across (w) */
 function paint(c){
  const Y=.9144;c.fillStyle='#3d6b3c';c.fillRect(-420,5600,200,240);c.save();
  c.transform(AX[1]*Y,-AX[0]*Y,AX[0]*Y,AX[1]*Y,C[0],C[1]);                 // x across, y along, in yards
  for(let i=-13;i<13;i++){c.fillStyle=i%2?'#47793f':'#3f6f3b';c.fillRect(-45,i*5,90,5)}
  c.fillStyle='#0f4d45';for(const s of [-60,50])c.fillRect(-26.67,s,53.33,10);
  c.strokeStyle='#f4f5f0';c.lineWidth=2;c.strokeRect(-27.67,-61,55.33,122);
  c.fillStyle='#f4f5f0';for(let y=-50;y<=50;y+=5)c.fillRect(-26.67,y-(y%50?.055:.11),53.33,y%50?.11:.22);
  for(let y=-49;y<50;y++)if(y%5)for(const x of [-26.4,-3.42,2.75,25.73])c.fillRect(x,y-.055,.67,.11);
  c.textAlign='center';c.textBaseline='middle';c.font='700 2.6px Arial';
  for(let y=-40;y<=40;y+=10){const n=String(50-Math.abs(y));for(const s of [-1,1]){c.save();c.translate(s*16.7,y);c.rotate(s>0?-Math.PI/2:Math.PI/2);c.fillText(n[0],-1.25,0);c.fillText(n[1],1.25,0);if(y){const d=(y<0?-1:1)*(s>0?-1:1);c.beginPath();c.moveTo(-d*2.6,-.65);c.lineTo(-d*3.5,-.4);c.lineTo(-d*2.6,-.15);c.fill()}c.restore()}}
  c.font='800 7.6px "Arial Narrow",Arial';for(const s of [-1,1]){c.save();c.translate(0,s*55);if(s<0)c.rotate(Math.PI);c.fillText('EAGLES',0,.3,44);c.restore()}
  c.restore();K.speckle(c,-380,5655,-280,5798,9000,['rgba(30,60,30,.16)','rgba(150,170,90,.13)','rgba(70,110,50,.16)'],4)
 }
 const grow=(R,m)=>R.map(([x,z])=>{const l=Math.hypot(x-C[0],z-C[1]);return [x+(x-C[0])/l*m,z+(z-C[1])/l*m]});
 K.add({id:'linc',name:'Lincoln Financial Field',fid:36680,open:true,start:[-330,5745,.144,FIELD+.06,.05],area:[...OR.slice(0,3),[-288,5581],[-262,5590],...OR.slice(6,24),[-462,5764],[-462,5650],...OR.slice(26)],
  level:[{ring:grow(OR,-3),y:4.3},{ring:grow(FRONT,15),y:FIELD}],model})
})();
