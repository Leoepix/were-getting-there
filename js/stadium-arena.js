/* The two indoor arenas: Xfinity Mobile Arena (1996) and Liacouras Center (1997).
   Outlines, roof curves and every roof height are from the 2022 laser survey;
   colours follow photographs; facade patterns and sign places are estimates. docs/stadiums.md */
'use strict';
Stadiums.on&&(()=>{
 const K=Stadiums,S=FINISH,ROOF=0xe4e5e2,FLAT=0xb7b4ab,CREAM=0xdcd7cd,BROWN=0x745c4e,BAND=0xe6e1d6,BRICK=0x8a4b3b,STEEL=0xc4c9cb,DARK=0x2b353c,TEAL=0x3b5560;
 const glass=(g,u0,u1,y0,y1,d,bay=1.6,fl=3.6,tint=TEAL)=>{if(u1-u0>.3&&y1-y0>.3){const n=Math.max(1,Math.round((u1-u0)/bay)),m=Math.max(1,Math.round((y1-y0)/fl));g.face(u0,u1,y0,y1,d,tint,S.glazed,[[0,0],[n,0],[n,m],[0,m]])}};
 const middle=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0]);
 /* one mass of the building: walls by `face`(g,w,edge,y0,y1), then a flat roof inside a parapet */
 function mass(g,ring,y0,y1,face,{roof=FLAT,rim=.7,cap=BAND}={}){
  K.edges(g,ring,(w,e)=>{face(g,w,e,y0,y1);if(rim){g.box(-.12,w+.12,y1-.35,y1+.05,-.5,.18,cap,0,g.lod?'blru':'b');g.poly([[0,y1-rim,-.5],[w,y1-rim,-.5],[w,y1,-.5],[0,y1,-.5]],[0,0,-1],cap)}});
  K.slab(g,null,ring,y1-rim,roof,{thick:0,walk:false})
 }
 const plain=(col,kind=S.stone)=>(g,w,e,y0,y1)=>g.face(0,w,y0,y1,0,col,kind);
 /* a tall service door with its own frame, a man door, a lit strip of windows */
 const dock=(g,m,y,w=4,h=4.4)=>{g.box(m-w/2-.25,m+w/2+.25,y,y+h+.3,0,.1,0x6d6a63,0,'bu');g.face(m-w/2,m+w/2,y,y+h,.13,0x9a9d9b,S.siding)};
 function plant(g,x,z,a,w,l,y,h,col=0xa9adab){const c=Math.cos(a),s=Math.sin(a);g.frame(x,z,c,s,-s,c);g.box(-w/2,w/2,y,y+h,-l/2,l/2,col,S.metal,'u');if(!g.lod){for(let u=-w/2+1.2;u<w/2-.6;u+=2.4)g.turn(u,0,[[.8,y+h],[.8,y+h+.35],[.62,y+h+.35],[.6,y+h+.1],[0,y+h+.1]],10,0x5f6466)}g.world()}

 /* ================= Xfinity Mobile Arena ================= */
 const AX=[Math.sin(16.5*Math.PI/180),Math.cos(16.5*Math.PI/180)],MID=[-711.5,5684.5];
 // the roof is one barrel, curved across its long axis only: measured fit, 11 cm off at most places
 const dome=(x,z)=>{const v=(x-MID[0])*AX[1]+(z-MID[1])*AX[0];return 43.97-.00916*v-.0023*v*v};
 const OVAL=[[-658.7,5683],[-660.6,5689.7],[-662.4,5696.1],[-664.1,5702.5],[-665.8,5709.2],[-667.7,5716.5],[-670.2,5724.4],[-674.2,5732.2],[-679.2,5738.9],[-685.9,5744.9],[-693.6,5749.6],[-702.2,5753.4],[-711.5,5754.7],[-721,5754.9],[-730.1,5753],[-739.4,5750.4],[-748,5746.2],[-755.3,5740.1],[-761.7,5733.2],[-766.6,5725.3],[-770,5716.8],[-771.6,5707.9],[-771.4,5699],[-770,5690.7],[-768,5683],[-765.9,5676],[-763.9,5669],[-761.8,5662.3],[-759.8,5655],[-757.3,5648],[-754.3,5640.2],[-749.9,5633],[-744,5626.7],[-736.9,5621.6],[-729,5617.8],[-720.4,5615.1],[-711.5,5614],[-702.6,5614.8],[-694,5617],[-685.5,5620.2],[-677.8,5624.5],[-670.7,5629.8],[-664.8,5636.3],[-660.3,5643.7],[-657.4,5651.8],[-655.6,5659.8],[-655.5,5668],[-656.8,5675.8]];
 const smooth=(P)=>P.flatMap((b,i)=>{const n=P.length,a=P[(i+n-1)%n],c=P[(i+1)%n],d=P[(i+2)%n];return [b,[0,1].map(k=>(-a[k]+9*b[k]+9*c[k]-d[k])/16)]});
 const shrink=(P,m)=>P.map(([x,z])=>{const l=Math.hypot(x-MID[0],z-MID[1]);return [x-(x-MID[0])/l*m,z-(z-MID[1])/l*m]});
 const NW=[[-760,5617],[-749,5618.6],[-748.7,5616.6],[-740.5,5617.4],[-737,5620.2],[-735,5640],[-752,5655],[-760,5655],[-765.3,5652]],
  NE=[[-686,5617.2],[-668.9,5619.3],[-669.6,5625.4],[-648,5628],[-652.5,5664],[-656.5,5664.5],[-668,5660],[-690,5632]],
  SW=[[-773.4,5704.5],[-779.6,5740.2],[-760.8,5743.8],[-761.8,5750],[-722,5755.6],[-716,5745],[-745,5720],[-765,5704]],
  SE=[[-667,5713.6],[-661.6,5715.4],[-666,5751.6],[-690,5748.6],[-693,5735],[-676,5718]];
 const BASE=12.6,LED=[0xff7a1c,0x2f74d8];
 function precast(o={}){return (g,w,e,y0,y1)=>{
  if(w<1.2){g.face(0,w,y0,BASE,0,BRICK,S.brick);g.face(0,w,BASE,y1,0,o.block?BROWN:CREAM,o.block?S.brick:S.stone);return}
  g.face(0,w,y0,BASE,0,BRICK,S.brick);g.face(0,w,BASE,y1,0,o.block?BROWN:CREAM,o.block?S.brick:S.stone);
  for(const y of [BASE-.2,20.2,28.2])g.box(0,w,y,y+.55,0,.22,o.block&&y>BASE?0x67503f:BAND,0,g.lod?'blr':'b');
  if(w>7&&!o.block){const n=Math.max(1,Math.round(w/7.2)),p=w/n;
   for(let i=0;i<n;i++){const m=(i+.5)*p;if(!g.lod){g.box(i*p-.09,i*p+.09,BASE,y1-.4,0,.09,0xb5aa95,0,'b');glass(g,m-p*.3,m+p*.3,21.6,24.4,.04,1.4,2.8,DARK);for(const v of [22.95])g.box(m-p*.3,m+p*.3,v,v+.08,.04,.12,STEEL)}else glass(g,m-p*.3,m+p*.3,21.6,24.4,.06,1.4,2.8,DARK)}}
  if(!g.lod&&w>5)for(let i=0,n=Math.round(w/5);i<n;i++)g.box((i+.5)*w/n-.35,(i+.5)*w/n+.35,y0,BASE-.3,0,.25,0x7c4335,S.brick,'bu')
 }}
 /* storeys of glass between thin fins, as on the long sides */
 const curtain=(base=y=>y,foot=BASE-1)=>(g,w,e,y0,y1)=>{
  if(w<2){g.face(0,w,y0,y1,0,STEEL,S.metal);return}
  g.face(0,w,y0,7.6,0,BRICK,S.brick);glass(g,0,w,7.6,y1-1.1,0,1.6,3.7);g.box(0,w,y1-1.1,y1,-.05,.25,STEEL,S.metal,g.lod?'blr':'b');
  for(const y of [11.6,19.1])if(y<y1-2)g.box(0,w,y,y+.7,0,.18,BAND,0,g.lod?'blr':'b');
  if(!g.lod){const n=Math.max(1,Math.round(w/4.8));for(let i=0;i<=n;i++){const u=clamp(i*w/n,.12,w-.12);g.box(u-.12,u+.12,y0,y1-1,0,.4,STEEL,0,'bu')}}
 };
 const doors=(g,u0,u1,y)=>{const n=Math.max(1,Math.round((u1-u0)/2.1)),p=(u1-u0)/n;g.box(u0-.3,u1+.3,y+3,y+3.4,0,.35,STEEL);for(let i=0;i<n;i++){const a=u0+i*p;g.face(a+.08,a+p-.08,y,y+3,.14,0x3a4850,S.glass,[[.55,.3],[.55,.3],[.55,1],[.55,1]]);if(!g.lod){g.box(a-.07,a+.07,y,y+3,0,.24,STEEL,0,'bu');g.box(a+p/2-.03,a+p/2+.03,y,y+3,.14,.2,STEEL,0,'bu');g.box(a+p/2-.45,a+p/2+.45,y+1,y+1.06,.14,.22,STEEL,0,'b')}}};
 function screen(draw){return (c,w,h)=>{const G=c.createLinearGradient(0,0,w,0);G.addColorStop(0,'#28105e');G.addColorStop(.55,'#6a2bd0');G.addColorStop(1,'#1c2f7d');c.fillStyle=G;c.fillRect(0,0,w,h);c.globalAlpha=.16;c.fillStyle='#fff';for(let i=0;i<7;i++){c.beginPath();const x=w*(i/6);c.moveTo(x,0);c.lineTo(x+w*.05,0);c.lineTo(x-w*.12,h);c.lineTo(x-w*.17,h);c.fill()}c.globalAlpha=1;draw(c,w,h)}}
 const lines=(L)=>screen((c,w,h)=>{c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';const k=h/(L.length+.3);L.forEach((s,i)=>{let z=k*.8;do{c.font=`800 ${z}px "Barlow Condensed",Arial,sans-serif`;z*=.95}while(c.measureText(s).width>w*.9);c.fillText(s,w/2,k*(i+.68))})});
 function* arena(g,b,t){
  const lo=b.bottom-1,far=g.lod,edge=far?OVAL:smooth(OVAL),wall=shrink(edge,1.5);
  /* roof: rings that follow the measured barrel, a rolled edge, and the wall below it */
  const rings=[1,.985,.8,.6,.4,.2].slice(0,far?undefined:6),pt=(p,k)=>{const x=lerp(MID[0],p[0],k),z=lerp(MID[1],p[1],k);return [x,dome(x,z),z]};
  const n=edge.length,up=[0,1,0];g.world();
  const nrm=([x,,z])=>{const v=(x-MID[0])*AX[1]+(z-MID[1])*AX[0],d=.00916+.0046*v;return [d*AX[1],1,d*AX[0]]};
  for(let i=0;i<n;i++){
   const a=edge[i],c=edge[(i+1)%n],out=[a[0]+c[0]-2*MID[0],0,a[1]+c[1]-2*MID[1]];
   for(let r=0;r<rings.length;r++){const k=rings[r],q=rings[r+1]??0,P=q?[pt(a,k),pt(c,k),pt(c,q),pt(a,q)]:[pt(a,k),pt(c,k),pt(a,0)],o=g.n.length;g.poly(P,up,r?ROOF:0xcfd1cf,r?S.metal:0,q?P.map(p=>[(p[0]-MID[0])*AX[1]+(p[2]-MID[1])*AX[0],p[2]]):undefined);P.forEach((p,j)=>{const N=nrm(p),l=Math.hypot(...N);for(let m=0;m<3;m++)g.n[o+j*3+m]=N[m]/l})}
   const A=pt(a,1),D=pt(c,1),dn=(p,h)=>[p[0],p[1]-h,p[2]],w0=wall[i],w1=wall[(i+1)%n];
   g.poly([dn(A,1.3),dn(D,1.3),D,A],out,0xd8dad8,S.metal);
   g.poly([dn(A,1.3),dn(D,1.3),[w1[0],D[1]-2,w1[1]],[w0[0],A[1]-2,w0[1]]],[0,-1,0],0xf0eee6,0);
   // LED uplights under the eyebrow
   const wa=[w0[0],A[1]-2,w0[1]],wd=[w1[0],D[1]-2,w1[1]];
   const W=K.along(g,w0,w1,[a[0]+out[0],a[1]+out[2]]),l=(A[1]+D[1])/2-2;
   g.face(0,W,lo,BASE,0,BRICK,S.brick);
   g.face(0,W,BASE,l-.6,0,CREAM,S.stone);for(const y of [20,28.2])g.box(0,W,y,y+.3,0,.12,BAND,0,'blr');g.face(0,W,l-.6,l+.6,0,STEEL,S.metal);
   g.face(0,W,l-.95,l-.7,.12,LED[0],S.lamp,[[.5,.5],[.5,.5],[.5,.5],[.5,.5]]);
   if(!far)g.box(0,.07,BASE,l-.5,0,.05,0xb9b4aa,0,'bu');
   g.world();if(i%8===7)yield
  }
  /* north: the curved front stands 2 m further out up to 26 m */
  {const N=edge.filter(p=>p[1]<5621&&p[0]>-738&&p[0]<-684),O=shrink(N,-2.1);
   for(let i=1;i<N.length;i++){const W=K.along(g,O[i-1],O[i],[MID[0],5500]);g.face(0,W,lo,8,0,BRICK,S.brick);glass(g,0,W,8,14,0,1.6,3);g.face(0,W,14,25.2,0,CREAM,S.stone);g.box(0,W,25.2,26.3,-.05,.3,STEEL,S.metal,'blr');for(const y of [14,19])g.box(0,W,y,y+.7,0,.2,BAND,0,'blr');if(!far)g.box(-.1,.1,lo,25.2,0,.4,STEEL,0,'bu');g.world();
    g.poly([[O[i-1][0],26.3,O[i-1][1]],[O[i][0],26.3,O[i][1]],[N[i][0]*.97+MID[0]*.03,26.3,N[i][1]*.97+MID[1]*.03],[N[i-1][0]*.97+MID[0]*.03,26.3,N[i-1][1]*.97+MID[1]*.03]],[0,1,0],FLAT)}}
  yield;
  /* four corner blocks */
  for(const [R,y] of [[NW,36.4],[NE,35.4],[SW,35.9],[SE,35.4]]){
   mass(g,R,lo,y,precast({block:1}),{rim:1.1,cap:0x67503f});yield;
   // light struts: up every outer corner and along the top
   K.edges(g,R,(w,e)=>{const c=[(e.a[0]+e.b[0])/2+e.n[0],(e.a[1]+e.b[1])/2+e.n[1]];if(w<2||K.inside(OVAL,...c))return;const uv=[[.5,.5],[.5,.5],[.5,.5],[.5,.5]],col=R===NW||R===SE?LED[0]:LED[1];g.box(0,w,y-1.6,y-1.25,.2,.42,STEEL,0,'b');g.face(0,w,y-1.55,y-1.3,.45,col,S.lamp,uv);if(w>6)for(const u of [.5,w-.5]){g.box(u-.2,u+.2,BASE+.6,y-1.6,.2,.4,STEEL,0,'b');g.face(u-.12,u+.12,BASE+.6,y-1.6,.43,col,S.lamp,uv)}})
  }
  if(!far){ /* roof plant on the blocks */
   for(const [x,z,w,l,h] of [[-757,5626,5,3,1.6],[-752,5624,3,5,1.4],[-759,5640,3,6,1.8],[-657,5640,3,6,3],[-654,5650,2.4,5,1.7],[-663,5629,5,2.6,1.5],[-676,5623,4,2.4,1.4],[-774,5725,3,6,1.7],[-771,5735,6,3,1.5],[-750,5749,6,2.4,1.4],[-668,5735,3,7,1.8],[-672,5745,5,3,1.6]])plant(g,x,z,.14,w,l,34.4,h+.3)}
  yield;
  /* Broad Street side (west): glass hall, podium, rotunda and its pointed fin */
  mass(g,[[-775.5,5654],[-764,5652.6],[-758,5656],[-766,5690],[-771,5705],[-773.6,5712],[-779.6,5724.4],[-786,5723.3],[-778.6,5690]],lo,26.4,curtain(),{});
  mass(g,[[-772.5,5661],[-766,5661],[-769.5,5686],[-774,5686]],25,31.2,plain(STEEL,S.metal),{rim:.4});
  mass(g,[[-785.3,5637],[-778,5637],[-774.5,5656],[-777.5,5690],[-783.4,5724],[-795.7,5722.5],[-791.6,5689.3],[-788.3,5661.9]],lo,11.85,(g,w,e,y0,y1)=>{g.face(0,w,y0,y1,0,BRICK,S.brick);if(w>5&&e.n[0]<-.8){const n=Math.round(w/6.2),p=w/n;for(let i=0;i<n;i++){glass(g,i*p+.7,(i+1)*p-.7,7.4,10.6,.05,1.4,3.2,DARK);if(!g.lod)g.box(i*p-.35,i*p+.35,y0,y1-.4,0,.3,CREAM,S.stone,'bu')}}});
  mass(g,[[-784.8,5723.5],[-778,5723],[-779.3,5740.3],[-785.4,5741.2]],lo,19,precast(),{});
  yield;
  mass(g,[[-765.4,5615.9],[-759.8,5616.8],[-764,5653],[-775,5653.5],[-770,5634]],lo,19.6,curtain(),{});
  {const R=8.65,C=[-776.4,5630.9],m=far?16:36,ring=Array.from({length:m},(_,i)=>[C[0]+R*Math.cos(i*TAU/m),C[1]+R*Math.sin(i*TAU/m)]);
   K.edges(g,ring,w=>{g.face(0,w,lo,7.4,0,BAND,S.stone);glass(g,0,w,7.4,18.6,0,1.5,3.6,0x4a6a74);g.box(0,w,18.6,20.3,-.3,.5,STEEL,S.metal,'blr');g.box(0,w,11.2,11.8,0,.3,BAND,0,'blr');g.face(0,w,18.2,18.45,.2,LED[1],S.lamp,[[.5,.5],[.5,.5],[.5,.5],[.5,.5]]);if(!far)g.box(-.09,.09,lo,18.6,0,.3,STEEL,0,'bu')});K.slab(g,null,ring,20.3,ROOF,{thick:0,walk:false})}
  // the survey sees only its top: a pointed canopy over the corner, on two masts
  K.slab(g,null,[[-778.6,5630.6],[-774.8,5659.8],[-783.6,5658]],29.6,BAND,{thick:1.1,walk:false,under:0xe9e6dc,edge:STEEL});
  for(const [x,z] of [[-778.6,5638],[-780.4,5655]])g.turn(x,z,[[.42,lo],[.42,28.6]],far?6:12,STEEL,S.metal);g.world();
  yield;
  /* 11th Street side (east): glass concourse whose roof slopes down to the south, the square pavilion, the loading yard */
  {const P=[[-650.6,5646],[-643.8,5647.4],[-649.8,5690],[-655,5724],[-661.5,5723],[-667.5,5713.5],[-664,5690],[-656.5,5664]],H=z=>z<5688?25.6:lerp(25.4,18.7,clamp((z-5688)/33));g.world();
   K.edges(g,P,(w,e)=>{const y0=H(e.a[1]),y1=H(e.b[1]);if(e.n[0]<-.3)return;g.face(0,w,lo,8,0,BRICK,S.brick);const m=Math.max(1,Math.round(w/1.6)),q=v=>(v-8)/3.6;g.poly([[0,8,0],[w,8,0],[w,y1-.9,0],[0,y0-.9,0]],[0,0,1],TEAL,S.glazed,[[0,0],[m,0],[m,q(y1)],[0,q(y0)]]);g.poly([[0,y0-.9,.1],[w,y1-.9,.1],[w,y1,.1],[0,y0,.1]],[0,0,1],STEEL,S.metal);if(!far&&w>4)for(let i=0,k=Math.round(w/4.8);i<=k;i++){const u=clamp(i*w/k,.12,w-.12);g.box(u-.12,u+.12,lo,lerp(y0,y1,i/k)-.8,0,.4,STEEL,0,'bu')}});
   const V=P.map(p=>new T3.Vector2(...p));for(const f of T3.ShapeUtils.triangulateShape(V,[]))g.poly(f.map(i=>[P[i][0],H(P[i][1]),P[i][1]]),[0,1,0],0xc9c9c2,S.metal)}
  yield;
  const Q=[[-641.7,5618.5],[-616.3,5621.5],[-619.8,5650.5],[-645.3,5647.3]];
  mass(g,Q,lo,27.3,(g,w,e,y0,y1)=>{precast()(g,w,e,y0,y1);if(e.n[0]>.8||e.n[1]<-.8){glass(g,w*.2,w*.8,7.6,19.4,.12,1.6,3.8);g.box(w*.2-.4,w*.8+.4,19.4,20.2,0,.6,STEEL);if(!g.lod)for(let i=0;i<=5;i++)g.box(w*(.2+.12*i)-.12,w*(.2+.12*i)+.12,y0,19.4,.1,.4,STEEL,0,'bu')}},{rim:.2});
  {const c=middle(Q),R=Q.map(p=>[lerp(c[0],p[0],.72),lerp(c[1],p[1],.72)]),R2=Q.map(p=>[lerp(c[0],p[0],.42),lerp(c[1],p[1],.42)]);mass(g,R,26,28.6,plain(STEEL,S.metal),{rim:1.4});mass(g,R2,26,28.2,plain(0x9da19f,S.metal),{rim:.2})}
  mass(g,[[-644.2,5647.6],[-622.6,5650.2],[-638.1,5696],[-650,5693.3]],lo,19.1,(g,w,e,y0,y1)=>{precast()(g,w,e,y0,y1);g.box(0,w,y1-1,y1,0,.2,BAND)},{});
  mass(g,[[-650,5627],[-642.8,5627.8],[-645.3,5647.3],[-653,5646.5]],lo,19.3,curtain(),{});
  mass(g,[[-650.3,5693.5],[-638.1,5696.2],[-641.5,5726.1],[-655,5724]],lo,16.8,(g,w,e,y0,y1)=>{g.face(0,w,y0,y1,0,CREAM,S.stone);g.box(0,w,11.8,12.2,0,.15,BAND);if(e.n[0]>.8)for(let i=0;i<5;i++)dock(g,w*(i+.5)/5,5.7,4.2,4.6)},{});
  mass(g,[[-661.4,5715.6],[-655,5724],[-649.8,5727.1],[-647.6,5747.8],[-664,5750]],lo,15.5,(g,w,e,y0,y1)=>{g.face(0,w,y0,y1,0,CREAM,S.stone);g.box(0,w,BASE-2,BASE-1.6,0,.15,BAND);if(w>12&&e.n[0]>.8)for(let i=0;i<3;i++)dock(g,w*(i+.5)/3,5.7,4.2,4.6)},{});
  mass(g,[[-662,5733],[-659.6,5733.4],[-663,5752.6],[-666.3,5752]],lo,19.2,plain(CREAM),{});
  yield;
  /* south: service range with its rooftop plant behind a screen */
  mass(g,[[-761.6,5749.6],[-763.9,5760.5],[-732.2,5764.4],[-732.4,5766.1],[-707.9,5769],[-700.3,5767.9],[-693.6,5768.8],[-694.1,5773.1],[-679.7,5774.8],[-677,5750],[-692,5745],[-722,5748]],lo,16.4,(g,w,e,y0,y1)=>{g.face(0,w,y0,10.4,0,BRICK,S.brick);g.face(0,w,10.4,y1,0,CREAM,S.stone);g.box(0,w,10.2,10.7,0,.2,BAND);if(e.n[1]>.8&&w>10)for(let i=0,n=Math.floor(w/7.5);i<n;i++)i%2?dock(g,w*(i+.5)/n,5.7,3.6,3.6):glass(g,w*(i+.5)/n-1.8,w*(i+.5)/n+1.8,11.6,14.6,.05,1.2,3,DARK)},{});
  mass(g,[[-731,5757],[-731,5765],[-707,5767.6],[-699,5766.6],[-698,5757]],15,19.6,plain(STEEL,S.metal),{rim:3});
  if(!far)for(const [x,z,w,l,h] of [[-757,5755,6,5,2.6],[-748,5757,5,4,2.3],[-739,5759,6,5,2.7],[-725,5762,7,5,3.4],[-714,5763,6,5,3],[-704,5762,5,5,3.2]])plant(g,x,z,.13,w,l,15.6,h);
  yield;
  /* entrances: doors, and the three heated canopies of 2023 */
  const enter=(a,c,to,deep,name)=>{const W=K.along(g,a,c,to),f=g.f.slice(),ys=[.1,.5,.9].map(k=>Rebuild.surface(...g.at(W*k,deep*.6))),y=Math.max(...ys);doors(g,1,W-1,y);g.box(0,W,y+4.2,y+4.75,0,deep,0x33393d,0,'');g.box(-.05,W+.05,y+4.15,y+4.8,deep,deep+.12,STEEL,0,'');g.face(.2,W-.2,y+4.28,y+4.42,deep+.14,0xffffff,S.lamp,[[.5,.5],[.5,.5],[.5,.5],[.5,.5]]);const m=Math.max(1,Math.round(W/7));for(let i=0;i<=m;i++){const u=clamp(i*W/m,.4,W-.4);g.box(u-.16,u+.16,y-1,y+4.2,deep-.7,deep-.38,STEEL,0,'tu');if(t){const p=g.at(u,deep-.54);K.solid(t,[p[0]-.16,p[1]],[p[0]+.16,p[1]],y-1,y+4.2,.16)}}
   const p=g.at(W/2,deep+.2);K.board(t,[p[0],y+4.9,p[1]],[f[4],f[5]],Math.min(W*.8,name.length*.75),1,K.text(name,{bg:null}),{clear:true,glow:.9});g.world()};
  enter([-790.6,5681],[-788.6,5664.5],[-900,5670],6,'BROAD STREET ENTRANCE');
  enter([-631.2,5676],[-625,5657.5],[-560,5660],6,'11TH STREET ENTRANCE');
  enter([-617.6,5632],[-618.7,5641],[-560,5636],4,'PREMIUM ACCESS');
  yield;
  /* screens (each just under 35 feet tall; together about 975 square metres) and lettering */
  const on=(a,c,to,y,h,w,draw,off=.55,k=.5,o={})=>{const W=K.along(g,a,c,to),p=g.at(W*k,off),N=[g.f[4],g.f[5]];if(!o.clear)g.box(W*k-w/2-.3,W*k+w/2+.3,y-.3,y+h+.3,0,off-.05,0x25282b,0,'b');g.world();K.board(t,[p[0],y,p[1]],N,w,h,draw,{glow:.95,px:30,...o})};
  const HI=lines(['TONIGHT','DOORS OPEN 6 PM']),HO=lines(['PHILADELPHIA','SPORTS COMPLEX']),SO=lines(['WELCOME TO','SOUTH PHILADELPHIA']);
  on([-765.2,5651],[-760,5617],[-900,5634],21.8,10.5,29,HO);on([-760,5617],[-749.2,5618.5],[-755,5500],21.8,10.5,9.6,HI);
  on([-669.6,5625.4],[-648,5628],[-658,5500],21.8,10.5,20,HI);on([-648.1,5628.4],[-652.4,5662],[-560,5645],21.8,10.5,24,HO);
  on([-761.8,5750],[-722,5755.6],[-740,5900],21.6,10.5,33,SO);
  const NAME=K.text('XFINITY MOBILE ARENA',{bg:null,ink:'#6a35d8',weight:800});
  on([-765.2,5651],[-760,5617],[-900,5634],32.7,1.9,24,NAME,.5,.5,{clear:true,glow:.7});on([-779.6,5740],[-773.5,5705],[-900,5720],30,3.4,30,NAME,.35,.5,{clear:true,glow:.7});
  on([-648.1,5628.4],[-652.4,5662],[-560,5645],32.6,1.6,22,NAME,.5,.5,{clear:true,glow:.7});on([-761.8,5750],[-722,5755.6],[-740,5900],32.4,1.8,26,NAME,.5,.5,{clear:true,glow:.7});on([-616.3,5621.5],[-641.7,5618.5],[-630,5500],22.4,2.4,21,NAME,.3,.5,{clear:true,glow:.7});on([-666,5751.6],[-690,5748.6],[-678,5900],29.6,2.4,21,NAME,.3,.5,{clear:true,glow:.7})
 }
 K.add({id:'arena',name:'Xfinity Mobile Arena',fid:80604,model:arena,area:[[-798,5608],[-612,5614],[-634,5778],[-800,5764]],start:[-818,5668,-1.57,undefined,.12]});

 /* ================= Liacouras Center ================= */
 const LA=9.25*Math.PI/180,LC=Math.cos(LA),LS=Math.sin(LA),L0=[426.4,-3047.3],site=g=>g.frame(L0[0],L0[1],LC,LS,-LS,LC);
 // height of the roof by distance from the ridge, from the survey
 const CURVE=[[-46.4,48.4],[-42.5,48.55],[-37.5,49.75],[-31.5,50.98],[-25.5,51.98],[-19.5,52.74],[-13.5,53.34],[-7.5,53.68],[0,53.86],[7.5,53.72],[13.5,53.44],[19.5,52.95],[25.5,52.2],[31.5,51.25],[37.5,50],[43.5,48.7],[46.8,48.4]];
 const HB=0xa2694a,HC=0xd9cfba,GR=0x4c6d70;
 /* brick with pale bands and tall windows */
 const hall=(o={})=>(g,w,e,y0,y1)=>{
  g.face(0,w,y0,y1,0,HB,S.brick);g.box(0,w,y0,28.3,0,.2,0xa9a497,S.stone,g.lod?'blr':'bu');for(const y of [32.4,37.6,43.4])if(y<y1-1.4)g.box(0,w,y,y+.5,0,.15,HC,0,g.lod?'blr':'b');
  if(w<5)return;const n=Math.max(1,Math.round(w/6)),p=w/n;
  for(let i=0;i<n;i++){const m=(i+.5)*p,q=p*.27;
   if(o.shop)glass(g,m-p*.4,m+p*.4,28.4,31.8,.05,1.3,3.2,GR);else if(o.low!==false)glass(g,m-q,m+q,29.4,31.8,.05,1.2,2.4,GR);
   if(y1>37)glass(g,m-q,m+q,33.6,36.8,.05,1.2,3.2,GR);if(y1>45)g.face(m-q*1.2,m+q*1.2,39,42.6,.06,0x86463a,S.brick);
   if(!g.lod){g.box(i*p-.4,i*p+.4,y0,y1-.4,0,.28,HB,S.brick,'bu');if(y1>37)g.box(m-q-.15,m+q+.15,33.35,33.6,0,.2,HC);if(y1>45)for(const [a,c,l,k] of [[m-q*1.2-.15,m+q*1.2+.15,38.75,39],[m-q*1.2-.15,m+q*1.2+.15,42.6,42.85]])g.box(a,c,l,k,0,.16,HC)}}
 };
 function* liacouras(g,b,t){
  const lo=b.bottom-1,U=44,W=(u,d)=>[L0[0]+u*LC-d*LS,L0[1]+u*LS+d*LC],R=(u0,u1,d0,d1)=>[W(u0,d0),W(u1,d0),W(u1,d1),W(u0,d1)];
  /* the hall: long brick sides, two arched end walls, one barrel roof */
  site(g);
  for(let i=1;i<CURVE.length;i++){const [a,y]=CURVE[i-1],[c,z]=CURVE[i],k=i===1||i===CURVE.length-1;g.poly([[-U,y,a],[U,y,a],[U,z,c],[-U,z,c]],[0,c-a,-(z-y)],k?0x9f978e:0xbcb4a9,k?0:S.metal,[[-U,a],[U,a],[U,c],[-U,c]]);
   for(const s of [-1,1]){const x=s*U;g.poly([[x,41,a],[x,41,c],[x,z-.9,c],[x,y-.9,a]],[s,0,0],0xa1988d,S.metal);g.poly([[x+s*.2,41,a],[x+s*.2,41,c],[x+s*.2,42.1,c],[x+s*.2,42.1,a]],[s,0,0],0xb3202c);g.poly([[x+s*.3,y-1,a],[x+s*.3,z-1,c],[x+s*.3,z+.12,c],[x+s*.3,y+.12,a]],[s,0,0],HC);g.poly([[x+s*.3,y+.12,a],[x+s*.3,z+.12,c],[x-s*.4,z+.12,c],[x-s*.4,y+.12,a]],[0,1,0],HC);
    if(!g.lod&&Math.abs(a+c)/2<34&&!k)g.box(x-.1,x+.1,41,Math.min(y,z)-1,a-.15,a+.15,HC,0,'tu');
    // the fan window over each front
    if(Math.abs(a)<27&&Math.abs(c)<27)g.poly([[x+s*.08,43.6,a+.4],[x+s*.08,43.6,c-.4],[x+s*.08,z-1.7,c-.4],[x+s*.08,y-1.7,a+.4]],[s,0,0],GR,S.glazed,[[0,0],[3,0],[3,(z-44)/2.6],[0,(y-44)/2.6]])}}
  g.world();yield;
  for(const s of [-1,1]){const P=[W(-U,s*46.4),W(U,s*46.4)],w=K.along(g,...P,W(0,s*99));hall()(g,w,null,lo,46.9);g.box(-.3,w+.3,46.6,48.5,-.2,.5,HC,0,'b');g.world()}
  K.edges(g,R(-U,U,-46.4,46.4),(w,e)=>{if(Math.abs(e.n[0])>.7)hall({low:false})(g,w,e,lo,41)});yield;
  /* 15th Street side (west) */
  mass(g,[[366.5,-3014],[371,-3035],[370.6,-3047.3],[374.1,-3068.3],[378.5,-3079.6],[384,-3079],[384,-3050],[377,-3014]],lo,39.65,hall({shop:1}),{cap:HC});
  mass(g,[[375.9,-3080],[379,-3098.6],[391,-3097],[387,-3078]],lo,39.6,hall(),{cap:HC});mass(g,[[379.6,-3098],[381.3,-3102.1],[391.5,-3100.6],[391,-3096]],lo,32.6,hall(),{cap:HC});
  mass(g,[[364.9,-3003.8],[366.6,-3014.5],[378,-3013],[376,-3002.4]],lo,33.65,hall({shop:1}),{cap:HC});
  mass(g,[[375,-3006.5],[388.6,-3004.4],[388,-2999.9],[374.4,-3002]],lo,43.9,plain(HB,S.brick),{cap:HC});
  yield;
  /* Broad Street side (east): glazed lobby, canopy, and the open brick frames at both corners */
  mass(g,[[465,-3060],[490.8,-3056.4],[485.5,-3022.3],[484.8,-3017],[460,-3014]],lo,39.75,(g,w,e,y0,y1)=>{
   if(e.n[0]<.8)return hall()(g,w,e,y0,y1);g.face(0,w,y0,28,0,0xa9a497,S.stone);glass(g,0,w,28,38.4,0,1.7,3.5,0x5b8284);g.box(0,w,38.4,y1,0,.35,HC,0,'b');for(const y of [32.2])g.box(0,w,y,y+.4,0,.3,HC,0,'b');if(!g.lod)for(let i=0,n=Math.round(w/5.1);i<=n;i++){const u=clamp(w*i/n,.35,w-.35);g.box(u-.35,u+.35,y0,38.4,0,.6,HB,S.brick,'bu')}},{cap:HC});
  for(const [ring,y] of [[[[473.5,-3084],[494.6,-3081.2],[490.6,-3056.6],[469,-3060]],33.9],[[[463.4,-3016.5],[484.4,-3016.5],[481.3,-2996.9],[461.6,-2993]],33.8]]){
   mass(g,ring,lo,y,hall({shop:1}),{cap:HC});
   // brick piers and a beam 6 m above the terrace
   K.edges(g,ring,(w,e)=>{if(e.n[0]<-.5)return;const n=Math.max(1,Math.round(w/5));for(let i=0;i<=n;i++){const u=clamp(w*i/n,.45,w-.45);g.box(u-.45,u+.45,y,39.3,-1,-.1,HB,S.brick,'u')}g.box(0,w,39.3,40.2,-1.15,.05,HC,0,'')})}
  yield;
  {const P=[[490.2,-3053.1],[498.6,-3051.8],[493.9,-3023.5],[485.6,-3022.4]];K.slab(g,null,P,33,HC,{thick:.9,walk:false,under:0xd8d3c6});
   K.edges(g,P,(w,e)=>{if(e.n[0]<.8)return;g.face(.2,w-.2,32.2,32.36,.03,0xffffff,S.lamp,[[.5,.5],[.5,.5],[.5,.5],[.5,.5]]);for(let i=0;i<=5;i++){const u=clamp(w*i/5,.6,w-.6);g.box(u-.4,u+.4,lo,32.1,-1.1,-.3,HB,S.brick,'tu')}
    const p=g.at(w/2,.06);K.board(t,[p[0],33.1,p[1]],e.n,21,1.9,K.text('LIACOURAS CENTER',{bg:null,ink:'#f4efe2'}),{clear:true,glow:.8,both:true})});
   const w=K.along(g,[490.2,-3053],[485.6,-3022.5],[600,-3040]);doors(g,3,w-3,27.15);g.world();
   // lit programme board on the lobby and the name on both arched ends
   const N=[LC,LS],p=W(U+.5,0);K.board(t,[p[0],41.5,p[1]],N,24,1.8,K.text('TEMPLE UNIVERSITY',{bg:null,ink:'#f4efe2'}),{clear:true,glow:.6});const q=W(-U-.5,0);K.board(t,[q[0],41.5,q[1]],[-LC,-LS],24,1.6,K.text('LIACOURAS CENTER',{bg:null,ink:'#f4efe2'}),{clear:true,glow:.6})}
  if(!g.lod)for(const [x,z,w,l,y,h] of [[384,-3088,4,6,39,1.8],[375,-3058,3,6,39,1.6],[373,-3027,3,7,39,1.5],[482,-3070,5,8,33.2,4.4],[476,-3040,5,4,39,1.6],[474,-3027,4,4,39,1.4]])plant(g,x,z,LA,w,l,y,h)
 }
 K.add({id:'liacouras',name:'Liacouras Center',fid:59273,model:liacouras,area:[[364,-3104],[494,-3086],[500,-3052],[484,-2994],[366,-3000]],start:[515,-3040,1.42,undefined,.2]})
})();
