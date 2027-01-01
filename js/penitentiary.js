/* Eastern State Penitentiary (John Haviland, 1829) at real size. Wall, towers,
   cellblock axes, widths and every height were read off the 2022 laser survey;
   the front follows HABS PA-1729 photographs. The gate stands open: walk through
   it, across the court, down the south corridor to the hub and out along any of
   the seven original cellblocks. See docs/penitentiary.md for what is a guess. */
'use strict';
Stadiums.on&&(()=>{
 const K=Stadiums,S=FINISH,T=T3;
 const FRONT=0x857a68,DARK=0x6c6356,RUB=0x918a7c,COPE=0x5f5a52,ROOF=0x66707a,MAROON=0x6e3f3b,IRON=0x33363a,RUST=0x6a4632,PLASTER=0xdccdb2,PEEL=0xb4a78c,FLOOR=0x9a8f80,VOID=0x17181a,WOOD=0x6b5138,TEAL=0x6f9a94;
 const F=29.62,YARD=29.5,COURT=28.2,H=[-773,-1769];
 const CORNER={sw:[-872.7,-1673.3],se:[-676.7,-1668],ne:[-672.8,-1865.3],nw:[-869.3,-1870.2]};
 const AREA=[[-878,-1666],[-671,-1660],[-667,-1871],[-875,-1876]];
 /* seven blocks by their own numbers: where the axis ends, half width, eave, ridge,
    low aisles [left, right] seen from the hub, where the block starts, storeys */
 const WINGS=[
  {n:1,end:[-691.5,-1683],hw:10,eave:33,ridge:36.1,aisle:[0,0],from:26,two:0},
  {n:2,end:[-684.5,-1768.3],hw:6.5,eave:33.3,ridge:36,aisle:[3,6],from:32,two:0},
  {n:3,end:[-687,-1852.5],hw:6.5,eave:33.3,ridge:36,aisle:[3.5,3.5],from:24,two:0},
  {n:4,end:[-771.2,-1859],hw:7,eave:37,ridge:39.8,aisle:[6,6],from:17,two:1},
  {n:5,end:[-849,-1851],hw:7,eave:37.2,ridge:40,aisle:[6,6],from:17,two:1},
  {n:6,end:[-862,-1770],hw:7,eave:37,ridge:39.8,aisle:[5,6.5],from:17,two:1},
  {n:7,end:[-854,-1691],hw:7.5,eave:37.4,ridge:40.7,aisle:[0,4],from:17,two:1}
 ];
 const SKY=new T.Color(0xe4eef2),LAMP=new T.Color(0xffc980).multiplyScalar(.8);
 let skyMat;
 const skyMaterial=()=>{if(skyMat)return skyMat;const m=skyMat=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});
  m.onBeforeCompile=q=>{q.uniforms.uNight=U.night;q.uniforms.dayC={value:SKY};q.uniforms.nightC={value:LAMP};q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;uniform vec3 dayC,nightC;').replace('#include <color_fragment>','diffuseColor.rgb=mix(dayC,nightC,uNight);')};return m};
 const rows=(a,b,p)=>{const n=Math.max(1,Math.round((b-a)/p));return [n,(b-a)/n]};

 /* ---------- castle parts, in the current wall frame ---------- */
 /* pointed blind arches on corbels, a proud parapet and merlons along a wall 0..w */
 function crown(g,w,top,{out=.4,col=DARK,arches=true,corner=true}={}){
  const y=top-1.15,p0=y-1.5,a0=corner?-out:0,a1=corner?w+out:w;
  g.box(a0,a1,p0,y,-.5,out,col,S.stone,'');
  if(arches&&w>1.2){
   const [n,p]=rows(0,w,1.45);
   if(g.lod)g.box(0,w,p0-.5,p0,0,out*.5,col,0,'blr');
   else for(let i=0;i<n;i++){const u=i*p,m=u+p/2;
    for(const [e,s] of [[u,1],[u+p,-1]]){g.poly([[e,p0-1.15,out],[e+s*.16,p0-1.15,out],[e+s*.16,p0-.75,out],[m,p0,out],[e,p0,out]],[0,0,1],col,S.stone);
     g.poly([[e+s*.16,p0-.75,out],[m,p0,out],[m,p0,0],[e+s*.16,p0-.75,0]],[s*.75,-.6,0],COPE)}
    g.box(u-.16,u+.16,p0-1.5,p0-1.15,0,out*.7,col)}
  }
  const [n,p]=rows(a0,a1,2.05);
  for(let i=0;i<n;i++){const u=a0+(i+.5)*p;g.box(u-p*.31,u+p*.31,y,top,-.5,out,col,S.stone,g.lod?'u':'u');if(!g.lod)g.box(u-p*.34,u+p*.34,top,top+.16,-.56,out+.08,COPE,0,'')}
  if(!g.lod)g.box(a0,a1,y-.02,y+.1,-.5,out+.06,COPE,0,'')
 }
 /* tall narrow slit under a pointed head, in a recess */
 function lancet(g,m,y0,y1,{w=.5,frame=.55,fill=VOID,d=.03}={}){
  const r=w/2,h=y1-w*.95;g.poly([[m-r,y0,d],[m+r,y0,d],[m+r,h,d],[m,y1,d],[m-r,h,d]],[0,0,1],fill);if(g.lod)return;
  const q=r+frame*.35;for(const s of [-1,1]){g.box(m+(s<0?-q:r),m+(s<0?-r:q),y0,h,0,.14,COPE);g.poly([[m+s*r,h,.14],[m+s*q,h,.14],[m,y1+frame*.5,.14],[m,y1,.14]],[0,0,1],COPE)}
  g.box(m-q-.08,m+q+.08,y0-.2,y0,0,.22,COPE)
 }
 const low=(g,w,d=.6)=>Math.min(...[0,.25,.5,.75,1].map(k=>Rebuild.surface(...g.at(w*k,d))))-1;
 /* a closed building on an outline; windows: slits on every wall */
 function prism(g,t,ring,y0,y1,{col=RUB,kind=S.rubble,roof=0x7b7d7c,slits=0,solid=true,cornice=.3}={}){
  K.edges(g,ring,(w,e)=>{g.face(0,w,y0,y1,0,col,kind);g.box(-.15,w+.15,y1-.4,y1+.12,-.2,cornice,COPE,0,'');if(solid)K.solid(t,e.a,e.b,y0-1,y1,.2);
   if(slits&&w>3.4){const [n,p]=rows(0,w,2.7);for(let f=0;f<slits;f++)for(let i=0;i<n;i++){const y=y0+1.1+f*(y1-y0-.9)/slits;lancet(g,(i+.5)*p,y,y+1.5,{w:.42})}}
  });
  K.slab(g,null,ring,y1,roof,{thick:0})
 }
 /* low ridged skylight along a flat roof */
 function ridge(g,a,b,hw,y,h){
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/w,(b[1]-a[1])/w];g.frame(a[0],a[1],...u,-u[1],u[0]);
  for(const s of [-1,1])g.poly([[0,y,s*hw],[w,y,s*hw],[w,y+h,0],[0,y+h,0]],[0,hw,s*h],ROOF,S.metal);
  for(const [e,s] of [[0,-1],[w,1]])g.poly([[e,y,-hw],[e,y,hw],[e,y+h,0]],[s,0,0],RUB,S.rubble);
  if(!g.lod){const [n,p]=rows(2,w-2,4);for(let i=0;i<n;i++)for(const s of [-1,1]){const q=v=>[y+h*(1-v)+.06,s*hw*v],[ya,da]=q(.2),[yb,db]=q(.75),m=2+i*p;g.poly([[m,yb,db],[m+p*.62,yb,db],[m+p*.62,ya,da],[m,ya,da]],[0,hw,s*h],0x2f4a55,S.glass,[[.2,0],[.2,0],[.2,.3],[.2,.3]])}}
  g.world()
 }

 /* ---------- the wall round the site ---------- */
 function* wall(g,t){
  const C=CORNER,mid=[-771,-1769];
  // the south run stops at the two towers of the gatehouse
  for(const [a,b,top] of [[C.sw,[-806.5,-1671.5],38.7],[[-744,-1669.8],C.se,38.7],[C.se,C.ne,39.6],[C.ne,C.nw,40.6],[C.nw,C.sw,39.7]]){
   yield;const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/14);
   K.solid(t,a,b,20,top,1.25);
   for(const s of [-1,1]){
    const to=s>0?mid:[2*a[0]-mid[0],2*a[1]-mid[1]],w=K.along(g,a,b,to);
    for(let i=0;i<n;i++){const u0=w*i/n,u1=w*(i+1)/n,y0=Math.min(Rebuild.surface(...g.at(u0,1.8)),Rebuild.surface(...g.at(u1,1.8)))-1.5;
     g.poly([[u0,y0,1.45],[u1,y0,1.45],[u1,top-.55,.62],[u0,top-.55,.62]],[0,.08,1],RUB,S.rubble,[[u0,y0],[u1,y0],[u1,top-.55],[u0,top-.55]])}
    g.box(0,w,top-.6,top-.1,0,.78,COPE,S.stone,'blr');g.poly([[0,top-.1,.78],[w,top-.1,.78],[w,top+.25,0],[0,top+.25,0]],[0,1,.4],COPE)
   }
   g.world()
  }
 }
 function tower(g,t,[x,z],r,top,n=8){ // a corner tower on its battered foot
  const y0=Math.min(...[0,1,2,3].map(i=>Rebuild.surface(x+Math.cos(i*TAU/4)*r*1.3,z+Math.sin(i*TAU/4)*r*1.3)))-1.5,ring=[],base=[];
  for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;ring.push([x+Math.cos(a)*r,z+Math.sin(a)*r])}
  g.world();g.turn(x,z,[[r*1.14,y0],[r*1.1,y0+4],[r,y0+5.2]],n,FRONT,S.stone);
  K.edges(g,ring,(w,e)=>{g.face(0,w,y0+5.2,top-2.6,0,FRONT,S.stone);crown(g,w,top,{out:.35,corner:false});if(w>2)lancet(g,w/2,top-8,top-5.2,{w:.38});K.solid(t,e.a,e.b,y0,top,.3)});
  K.slab(g,null,ring,top-1.3,0x77736a,{thick:0})
 }

 /* ---------- gatehouse: u east, d out to Fairmount Avenue ---------- */
 const GW=2.3,AX=.0268,site=g=>{const l=Math.hypot(1,AX);return g.frame(-775.4,-1669.7,1/l,AX/l,-AX/l,1/l)};
 function* gatehouse(g,t){
  site(g);const at=(u,d)=>{site(g);return g.at(u,d)},rect=(u0,u1,d0,d1)=>[at(u0,d0),at(u1,d0),at(u1,d1),at(u0,d1)];
  const E=39.9,y0=25.5;
  // the two square towers at the ends
  for(const u of [[-32,-20.6],[20.8,32]]){
   const R=rect(...u,-8.3,2.6);yield;
   K.edges(g,R,(w,e)=>{g.face(0,w,y0,45,0,FRONT,S.stone);g.box(-.25,w+.25,y0,30.2,0,.25,DARK,S.stone,'bu');g.box(-.3,w+.3,30.2,30.45,0,.4,COPE);crown(g,w,46);
    const front=e.n[1]>.9;if(front)for(const m of [w*.3,w*.7]){lancet(g,m,32,37.2,{w:.55});lancet(g,m,38.6,41,{w:.45})}else lancet(g,w/2,33,37,{w:.5});K.solid(t,e.a,e.b,y0,46,.3)});
   K.slab(g,null,R,44.2,0x77736a,{thick:0})
  }
  // the curtain between them, pierced by the gateway
  yield;site(g);g.wall(-20.6,20.8,y0,E-1.2,[[-GW,GW,y0,32.4]],FRONT,S.stone,0);
  const run=(u0,u1)=>{const f=g.f,p=g.at(u0,0);g.frame(...p,f[2],f[3],f[4],f[5]);crown(g,u1-u0,E+1.2,{corner:false,out:.3});g.frame(...f)};
  run(-20.6,-6.6);run(6.6,20.8);
  g.box(-20.6,20.8,y0,29.7,0,.35,DARK,S.stone,'bu');for(const s of [-1,1])g.box(s<0?-20.6:7,s<0?-7.5:20.8,29.7,29.95,0,.45,COPE);
  for(const s of [-1,1])for(let i=0;i<3;i++){const m=s*(9+i*4.2);g.box(m-.75,m+.75,30.2,36.6,0,.02,0x5b5347,0,'btu');lancet(g,m,31.4,36.2,{w:.5});if(!g.lod)for(const q of [-.95,.95])g.box(m+q-.16,m+q+.16,30,36.9,0,.16,FRONT,S.stone)}
  // raised middle: pointed window over the gate between two tapering turrets
  g.box(-6.6,6.6,34,40.6,0,.7,FRONT,S.stone,'bu');{const f=g.f,p=g.at(-5.2,.7);g.frame(...p,f[2],f[3],f[4],f[5]);crown(g,10.4,41.4,{corner:false,arches:false,out:.25});g.frame(...f)}
  g.box(-3.9,3.9,37.3,37.75,.7,1,COPE);g.poly([[-2.3,34,.74],[2.3,34,.74],[2.3,34.5,.74],[1.5,35.7,.74],[0,36.7,.74],[-1.5,35.7,.74],[-2.3,34.5,.74]],[0,0,1],VOID);
  if(!g.lod){const P=[[-2.3,34.5],[-1.5,35.7],[0,36.7],[1.5,35.7],[2.3,34.5]];for(let i=1;i<5;i++)g.bar([...P[i-1],.85],[...P[i],.85],.17,COPE);for(let u=-1.8;u<2;u+=.6)g.bar([u,34,.8],[u,36.5-Math.abs(u)*.75,.8],.035,IRON)}
  for(const s of [-1,1]){const u=s*6;g.box(u-1.15,u+1.15,y0,35.5,0,1.5,FRONT,S.stone,'bu');
   for(const [a,b,c,d] of [[1.15,1.5,35.5,39.5]])for(const q of [-1,1])g.poly([[u+q*a,c,0],[u+q*a,c,b],[u+q*.8,d,1.15],[u+q*.8,d,0]],[q,0,0],FRONT,S.stone);
   g.poly([[u-1.15,35.5,1.5],[u+1.15,35.5,1.5],[u+.8,39.5,1.15],[u-.8,39.5,1.15]],[0,.1,1],FRONT,S.stone);
   g.hip(u-.95,u+.95,-.65,1.3,[[0,39.5],[0,39.8],[.9,42.9]],COPE,S.stone);if(!g.lod){g.poly([[u-.95,39.8,1.34],[u+.95,39.8,1.34],[u,41.4,1.34]],[0,0,1],FRONT,S.stone);lancet(g,u,36.1,38.4,{w:.32,d:1.52})}}
  // the plain stone gate housing of 1938
  yield;const B=[-7.4,6.6,3.4,33.9];
  g.frame(...g.at(0,B[2]),g.f[2],g.f[3],g.f[4],g.f[5]);g.wall(B[0],B[1],y0,B[3],[[-1.9,1.9,y0,31.9]],0x94866f,S.rubble,0);g.box(B[0]-.15,B[1]+.15,B[3],B[3]+.25,-.5,.15,0xaaa79e,0,'');
  g.box(-2.2,2.2,31.9,32.3,-.2,.12,0x3c3e40);for(const s of [-1,1])g.box(s*2.05-.15,s*2.05+.15,y0,31.9,-.2,.12,0x3c3e40);
  if(!g.lod){g.box(2.9,3.9,y0,30,0,.06,0x2c2f31);for(const u of [-4.9,4.6]){g.box(u-.35,u+.35,31.9,32.2,0,.35,0xd9d4c4)}}
  site(g);for(const [u,s] of [[B[0],-1],[B[1],1]])g.poly([[u,y0,0],[u,y0,B[2]],[u,B[3],B[2]],[u,B[3],0]],[s,0,0],0x94866f,S.rubble);g.poly([[B[0],B[3],0],[B[1],B[3],0],[B[1],B[3],B[2]],[B[0],B[3],B[2]]],[0,1,0],0x7f7e79);
  // the way through
  const D0=-15.2;for(const s of [-1,1]){g.poly([[s*GW,y0,B[2]],[s*GW,y0,D0],[s*GW,32.4,D0],[s*GW,32.4,B[2]]],[-s,0,0],PEEL,S.stone);K.solid(t,g.at(s*(GW+.2),B[2]),g.at(s*(GW+.2),D0),y0,39,.2)}
  g.poly([[-GW,32.4,B[2]],[GW,32.4,B[2]],[GW,32.4,D0],[-GW,32.4,D0]],[0,-1,0],0xb9b19c);
  K.solid(t,g.at(B[0],B[2]),g.at(-1.9,B[2]),y0,B[3],.25);K.solid(t,g.at(1.9,B[2]),g.at(B[1],B[2]),y0,B[3],.25);for(const u of [B[0],B[1]])K.solid(t,g.at(u,0),g.at(u,B[2]),y0,B[3],.25);
  K.solid(t,g.at(-20.6,0),g.at(-GW,0),y0,41,.3);K.solid(t,g.at(GW,0),g.at(20.8,0),y0,41,.3);
  // paving up from the sidewalk
  {const a=[g.at(-GW,B[2]+2.2),g.at(GW,B[2]+2.2)],b=[g.at(-GW,-3),g.at(GW,-3)],c=[g.at(-GW,D0-1),g.at(GW,D0-1)],y=Math.max(...a.map(p=>Rebuild.surface(...p)));
   K.ramp(g,t,a,y+.05,b,COURT+.14,{sides:0,thick:.2,col:0xa5a299});K.ramp(g,t,b,COURT+.14,c,COURT+.1,{sides:0,thick:.2,col:0xa5a299});site(g)}
  // barred gates folded back against the walls, and the bars over them
  if(!g.lod)for(const d of [-1.2,-13.4]){
   g.box(-GW,GW,31.2,31.5,d-.12,d+.12,RUST,0,'');for(let u=-GW+.2;u<GW;u+=.28)g.bar([u,31.5,d],[u,32.4,d],.022,RUST);
   for(const s of [-1,1]){const u=s*(GW-.1);for(let k=0;k<=8;k++)g.bar([u,COURT+.2,d-.05-k*.27],[u,31.2,d-.05-k*.27],.022,RUST);for(const y of [COURT+.25,29.4,30.5,31.15])g.bar([u,y,d-.05],[u,y,d-2.2],.04,RUST);g.bar([u,COURT+.25,d-.05],[u,31.15,d-2.2],.03,RUST)}}
  // body behind the curtain, and the eight-sided tower over the way in
  yield;site(g);const BK=-10.6,IN=D0;
  {const f=g.f,p=g.at(0,BK),q=g.at(0,IN);
   g.frame(...p,f[2],f[3],-f[4],-f[5]);for(const [a,b] of [[-20.6,-5.4],[5.4,20.8]]){g.face(a,b,y0,39.3,0,RUB,S.rubble);g.box(a,b,38.9,39.5,0,.3,COPE);const [n,w]=rows(a,b,3.4);for(let k=0;k<2;k++)for(let j=0;j<n;j++)square(g,a+(j+.5)*w,1.1,30.2+k*4.4,32.6+k*4.4)}
   g.frame(...q,f[2],f[3],-f[4],-f[5]);g.wall(-5.4,5.4,y0,38.6,[[-GW,GW,y0,32.4]],RUB,S.rubble,0);g.box(-5.6,5.6,38.3,38.8,-.2,.3,COPE);lancet(g,-3.6,34.2,37,{w:.5});lancet(g,3.6,34.2,37,{w:.5});square(g,0,1.5,34.1,36.4);
   g.frame(...f)}
  for(const [u,s] of [[-5.4,-1],[5.4,1]])g.poly([[u,y0,BK],[u,y0,IN],[u,38.6,IN],[u,38.6,BK]],[s,0,0],RUB,S.rubble);
  for(const [u,s] of [[-20.6,-1],[20.8,1]])g.poly([[u,y0,BK],[u,y0,0],[u,39.3,0],[u,39.3,BK]],[s,0,0],RUB,S.rubble);
  g.poly([[-20.6,39.3,BK],[20.8,39.3,BK],[20.8,39.3,0],[-20.6,39.3,0]],[0,1,0],0x77736a);g.poly([[-5.4,38.6,IN],[5.4,38.6,IN],[5.4,38.6,BK],[-5.4,38.6,BK]],[0,1,0],0x77736a);
  for(const s of [-1,1]){K.solid(t,g.at(s*GW,IN),g.at(s*5.4,IN),y0,38.6,.25);K.solid(t,g.at(s*5.4,IN),g.at(s*5.4,BK),y0,38.6,.25);K.solid(t,g.at(s*5.4,BK),g.at(s*20.7,BK),y0,39.3,.25)}
  {const [x,z]=g.at(.2,-9.7),R=[];for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;R.push([x+Math.cos(a)*5,z+Math.sin(a)*5])}
   g.world();g.turn(x,z,[[5.9,38.5],[5.7,41.2],[5,42.4]],8,FRONT,S.stone);K.edges(g,R,w=>{g.face(0,w,42.4,50,0,FRONT,S.stone);crown(g,w,52.1,{corner:false,arches:false,out:.45});lancet(g,w/2,44.6,48.4,{w:.55,fill:0xb9b6a8});if(!g.lod)for(let y=44.8;y<47.6;y+=.3)g.box(w/2-.26,w/2+.26,y,y+.09,.03,.1,0x6f6d66)});K.slab(g,null,R,50.9,0x77736a,{thick:0})}
  // low stores and kitchens on both sides of the court
  yield;for(const [x0,x1,z0,z1,h] of [[-806,-797,-1697,-1679.5,33.3],[-797,-780.2,-1697,-1689,32.8],[-769.4,-757,-1695,-1681,31.8],[-757,-745,-1684.5,-1678,31.5]])prism(g,t,[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],27,h,{slits:1})
 }
 const square=(g,m,w,y0,y1)=>{const r=w/2;g.face(m-r,m+r,y0,y1,.03,0x26323b,S.glass,[[.3,0],[.3,0],[.3,1],[.3,1]]);if(g.lod)return;for(let u=-r+.2;u<r;u+=.24)g.box(m+u-.02,m+u+.02,y0,y1,.05,.1,IRON);for(const y of [y0,(y0+y1)/2,y1])g.box(m-r,m+r,y-.03,y+.03,.05,.12,IRON);g.box(m-r-.25,m+r+.25,y1,y1+.35,0,.1,COPE);g.box(m-r-.15,m+r+.15,y0-.2,y0,0,.16,COPE)};

 /* ---------- a cellblock: u out from the hub, d across ---------- */
 const axis=w=>{const x=w.end[0]-H[0],z=w.end[1]-H[1],l=Math.hypot(x,z);return {l,u:[x/l,z/l],n:[-z/l,x/l]}};
 const HUB=6.3,BAY=2.75;
 function* block(g,t,w,sky){
  const {l:L,u,n}=axis(w),{hw,eave,ridge,two,from}=w,C=two?2.5:1.75,set=()=>g.frame(...H,...u,...n),at=(a,d)=>{set();return g.at(a,d)};
  const X=(a,d0,d1,y0,y1,s,col,k)=>g.poly([[a,y0,d0],[a,y0,d1],[a,y1,d1],[a,y1,d0]],[s,0,0],col,k),Z=(d,a0,a1,y0,y1,s,col,k)=>g.poly([[a0,y0,d],[a1,y0,d],[a1,y1,d],[a0,y1,d]],[0,0,s],col,k),Y=(y,a0,a1,d0,d1,s,col,k)=>g.poly([[a0,y,d0],[a1,y,d0],[a1,y,d1],[a0,y,d1]],[0,s,0],col,k);
  const wall=(a0,d0,a1,d1,y0,y1,th=.15)=>K.solid(t,at(a0,d0),at(a1,d1),y0,y1,th),B=YARD-1.2;
  set();
  /* ---- outside ---- */
  for(const [i,s] of [[0,-1],[1,1]]){
   const a=w.aisle[i],a0=Math.max(from,(hw+a)*1.9+6);
   Z(s*hw,from,L,B,eave,s,RUB,S.rubble);
   if(a){ // the lower storey reaches further out, under a nearly flat roof of its own
    const o=s*(hw+a);Z(o,a0,L-1,B,32.5,s,RUB,S.rubble);g.poly([[a0,32.5,o],[L-1,32.5,o],[L-1,33,s*hw],[a0,33,s*hw]],[0,1,0],0x7b7f80,S.metal);
    for(const [e,q] of [[a0,-1],[L-1,1]])g.poly([[e,B,s*hw],[e,B,o],[e,32.5,o],[e,33,s*hw]],[q,0,0],RUB,S.rubble);
    wall(a0,o,L-1,o,B,32.8);wall(a0,s*hw,a0,o,B,32.8);wall(L-1,s*hw,L-1,o,B,32.8);
    if(!g.lod){const f=[...g.at(0,o),...u,n[0]*s,n[1]*s];g.frame(...f);g.box(a0,L-1,32.25,32.6,0,.3,COPE);
     const [m,p]=rows(a0+.6,L-1.6,BAY*1.5);for(let j=0;j<m;j++){const c=a0+.6+(j+.5)*p,h=hash2(j*5+i,w.n);if(h<.55){g.box(c-.55,c+.55,B,YARD+1.95,0,.06,h<.2?TEAL:h<.38?WOOD:0x4b4740);g.box(c-.75,c+.75,YARD+1.95,YARD+2.25,0,.14,COPE)}else lancet(g,c,YARD+1.3,YARD+2.3,{w:.3});if(j%3===1)g.box(c+p*.42,c+p*.42+.12,B,32.4,.02,.16,IRON);
      g.frame(...H,...u,...n);{const d=s*(hw+a*.5);g.box(c-.35,c+.35,32.7,33.15,Math.min(d-.5,d+.5),Math.max(d-.5,d+.5),0x51636b,0,'u')}g.frame(...f)}set()}
   }
   {const f=[...g.at(0,s*hw),...u,n[0]*s,n[1]*s];g.frame(...f);g.box(from,L,eave-.25,eave+.1,0,.4,0x4f5a5f,0,g.lod?'blr':'b');
    if(!g.lod){const [m,p]=rows(from,L,5.5);for(let j=0;j<=m;j++){const c=clamp(from+j*p,from+.2,L-.2),b=a?33:B;g.box(c-.07,c+.07,b,eave-.2,.02,.18,IRON);if(!a&&j<m){lancet(g,c+p/2,YARD+1.4,YARD+2.6,{w:.32});}}}set()}
   wall(from,s*hw,L,s*hw,B,eave);
   g.poly([[from,eave,s*(hw+.35)],[L+.2,eave,s*(hw+.35)],[L+.2,ridge,0],[from,ridge,0]],[0,hw,s*(ridge-eave)],ROOF,S.metal);
  }
  /* ridge skylights, and the gables at both ends with a way out */
  {const [m,p]=rows(from+3,L-3,two?17:20);for(let j=0;j<m;j++){const c=from+3+(j+.5)*p,r=2.6;g.box(c-r,c+r,ridge-.55,ridge+.35,-1.25,1.25,0x3f5a61,0,'bftu');for(const s of [-1,1]){Z(s*1.25,c-r,c+r,ridge-.55,ridge+.35,s,0x3f5a61);g.poly([[c-r,ridge+.35,s*1.35],[c+r,ridge+.35,s*1.35],[c+r,ridge+1.2,0],[c-r,ridge+1.2,0]],[0,1,s*.6],0x9fb6bf,S.glass,[[.1,0],[.1,0],[.1,.3],[.1,.3]]);if(!g.lod)for(let k=0;k<=6;k++){const a=c-r+k*r/3;g.bar([a,ridge+.37,s*1.36],[a,ridge+1.22,0],.035,0x3f5a61)}}
   for(const [e,s] of [[c-r,-1],[c+r,1]])g.poly([[e,ridge+.35,-1.35],[e,ridge+.35,1.35],[e,ridge+1.2,0]],[s,0,0],0x3f5a61)}}
  const DW=1,DT=F+2.5;
  for(const [e,s,c,dt] of [[from,-1,C,34],[L,1,DW,DT]]){ // gable: two cheeks, lintel, triangle
   for(const q of [-1,1]){X(e,q*c,q*hw,B,eave,s,RUB,S.rubble);wall(e,q*c,e,q*hw,B,eave)}
   X(e,-c,c,dt,eave,s,RUB,S.rubble);X(e,-c,c,B,F,s,COPE);g.poly([[e,eave,-hw],[e,eave,hw],[e,ridge,0]],[s,0,0],RUB,S.rubble)
  }
  if(!g.lod){const f=[...g.at(L,0),...n,...u];g.frame(...f);g.box(-1.35,1.35,DT,DT+.4,0,.2,COPE);for(const s of [-1,1])g.box(s*1.18-.17,s*1.18+.17,B,DT,0,.16,COPE);if(two)lancet(g,0,34,36.6,{w:.9});else lancet(g,0,DT+.7,DT+1.9,{w:.5});set()}
  /* the covered way from the hub */
  const J=C+.55,top=two?40.6:34.5;
  for(const s of [-1,1]){Z(s*J,HUB-.1,from+.1,B,top,s,0x84705f,S.brick);wall(HUB+.3,s*(C+.28),from,s*(C+.28),B,top,.27)}
  Y(top,HUB-.1,from+.1,-J-.25,J+.25,1,0x80827f);if(!g.lod)for(const s of [-1,1])g.box(HUB,from,top-.45,top+.05,Math.min(s*J,s*(J+.25)),Math.max(s*J,s*(J+.25)),MAROON,0,'');
  /* ---- inside: floor, cells on both sides, a barrel vault with skylights ---- */
  if(t){K.quad([...at(HUB-1,-C)].toSpliced(1,0,F),[...at(HUB-1,C)].toSpliced(1,0,F),[...at(L+.4,C)].toSpliced(1,0,F),[...at(L+.4,-C)].toSpliced(1,0,F))}
  set();Y(F,HUB-.4,L+.4,-C,C,1,FLOOR);
  const spring=two?35.4:32.2,rise=two?2:1.5,cells=[],[m,p]=rows(from+1,L-1,BAY);
  for(const s of [-1,1])for(let j=0;j<m;j++)cells.push({s,j,c:from+1+(j+.5)*p,open:hash2(j*3+(s>0?1:0),w.n*7)<.16&&j>0&&j<m-1});
  for(const s of [-1,1]){
   const O=cells.filter(c=>c.s===s&&c.open);let a=from;for(const c of O){wall(a,s*(C+.15),c.c-.45,s*(C+.15),F-1,spring);a=c.c+.45}wall(a,s*(C+.15),L,s*(C+.15),F-1,spring);
   for(const c of O){const o=s*(hw-.35),h=p/2-.15;wall(c.c-h,s*C,c.c-h,o,F-1,F+3,.1);wall(c.c+h,s*C,c.c+h,o,F-1,F+3,.1);wall(c.c-h,o,c.c+h,o,F-1,F+3,.1);
    if(t)K.quad([...at(c.c-h,s*C)].toSpliced(1,0,F),[...at(c.c+h,s*C)].toSpliced(1,0,F),[...at(c.c+h,o)].toSpliced(1,0,F),[...at(c.c-h,o)].toSpliced(1,0,F))}
  }
  yield;set();if(g.lod){
   /* This drawing also casts the shadows, and only faces turned away from the sun
      do: without these the sun would shine through the roofs onto the corridors. */
   Y(eave-.05,from,L,-hw,hw,-1,RUB);Y(top-.05,HUB,from,-J,J,-1,RUB);for(const s of [-1,1]){Z(s*(hw-.05),from,L,B,eave,-s,RUB);Z(s*(J-.05),HUB,from,B,top,-s,RUB)}for(const q of [-1,1])X(L-.05,q*DW,q*hw,B,eave,-1,RUB);X(L-.05,-DW,DW,DT,eave,-1,RUB);
   if(sky){sky.frame(...H,...u,...n);const [k,q]=rows(from+3,L-3,two?8:6);for(let j=0;j<k;j++){const c=from+3+(j+.5)*q;sky.poly([[c-1.1,spring+rise-.06,-.5],[c+1.1,spring+rise-.06,-.5],[c+1.1,spring+rise-.06,.5],[c-1.1,spring+rise-.06,.5]],[0,-1,0],0xffffff)}
    for(const c of cells)if(c.open)sky.poly([[c.c-.12,F+2.9,c.s*(hw-2.2)],[c.c+.12,F+2.9,c.s*(hw-2.2)],[c.c+.12,F+2.9,c.s*(hw-1)],[c.c-.12,F+2.9,c.s*(hw-1)]],[0,-1,0],0xffffff)}
   return}
  const N=8,arc=i=>[Math.cos(Math.PI*i/N)*C,spring+Math.sin(Math.PI*i/N)*rise];
  for(let i=0;i<N;i++){const [d0,y0]=arc(i),[d1,y1]=arc(i+1);g.poly([[HUB+.3,y0,d0],[L,y0,d0],[L,y1,d1],[HUB+.3,y1,d1]],[0,-(y0+y1)/2+spring-.3,-(d0+d1)/2],PLASTER)}
  for(const a of [L-.02]){for(const q of [-1,1])X(a,q*DW,q*C,F,spring,-1,PLASTER);X(a,-DW,DW,DT,spring,-1,PLASTER);const P=[];for(let i=0;i<=N;i++){const [d,y]=arc(i);P.push([a,y,d])}g.poly(P,[-1,0,0],PLASTER)}
  for(const s of [-1,1]){ // one side of the corridor, in its own frame facing the middle
   const f=[...g.at(0,s*C),...u,-n[0]*s,-n[1]*s];g.frame(...f);const mine=cells.filter(c=>c.s===s);
   g.wall(HUB+.3,L,F,spring,mine.filter(c=>c.open).map(c=>[c.c-.42,c.c+.42,F,F+1.95]),PLASTER,0,0);g.box(HUB+.3,L,F,F+.9,0,.02,PEEL,0,'bu');
   for(const c of mine){const x=c.c,h=hash2(c.j,w.n*3+s);
    if(!c.open)g.face(x-.42,x+.42,F,F+1.95,.03,VOID);else g.face(x-.42,x+.42,F,F+.9,.025,VOID);
    for(const q of [-1,1])g.box(x+q*.5-.09,x+q*.5+.09,F,F+2.05,0,.1,0x8a7f68);g.box(x-.6,x+.6,F+1.95,F+2.15,0,.12,0x8a7f68);
    {const k=c.open?.95:h<.35?.5:.05;g.box(x+k-.42,x+k+.42,F+.05,F+2,.12,.2,h<.3?RUST:WOOD,0,'b');g.box(x-.6,x+1.5,F+2.08,F+2.16,.1,.22,IRON);if(!c.open)g.box(x+k-.18,x+k+.18,F+1.05,F+1.3,.2,.23,IRON)}
    if(two){const y=33.05;g.face(x-.42,x+.42,y,y+1.9,.03,VOID);g.box(x-.42+(h>.6?.7:.1),x+.42+(h>.6?.7:.1),y,y+1.95,.06,.13,WOOD);g.box(x-.6,x+.6,y+1.95,y+2.1,0,.1,0x8a7f68)}
    if(h>.72)g.box(x+1,x+1.3,F+1.2,F+1.75,0,.03,0xe6e0cc)
   }
   if(two){g.box(from,L,32.8,33,0,.95,WOOD,0,'');for(const y of [33.5,34])g.box(from,L,y-.025,y+.025,.88,.93,IRON);for(let a=from;a<=L;a+=BAY){g.box(a-.025,a+.025,33,34,.88,.93,IRON,0,'tu');g.bar([a,32.8,.9],[a,32.1,.05],.03,IRON)}}
   for(const y of [spring-.25,spring-.5])g.bar([from,y,.12],[L,y,.12],.05,RUST);
   set();
   for(const c of mine)if(c.open){const h=p/2-.15,o=s*(hw-.35),q=s*C,cy=F+3;
    Z(o,c.c-h,c.c+h,F,cy,-s,PLASTER);for(const e of [-1,1])X(c.c+e*h,q,o,F,cy,-e,PEEL);Y(cy,c.c-h,c.c+h,q,o,-1,PLASTER);Y(F,c.c-h,c.c+h,q,o,1,0x77736a);Z(q+s*.02,c.c-h,c.c-.42,F,cy,s,PEEL);Z(q+s*.02,c.c+.42,c.c+h,F,cy,s,PEEL);Z(q+s*.02,c.c-.42,c.c+.42,F+1.95,cy,s,PEEL);
    const b0=Math.min(o-s*.15,o-s*2.05),b1=Math.max(o-s*.15,o-s*2.05);g.box(c.c-h+.08,c.c-h+.85,F+.42,F+.5,b0,b1,RUST,0,'');g.box(c.c-h+.1,c.c-h+.83,F+.5,F+.62,b0,b1,0x8c8672,0,'');for(const a of [.1,.8])for(const d of [b0+.05,b1-.05])g.box(c.c-h+a,c.c-h+a+.05,F,F+.45,d-.03,d+.03,IRON,0,'');
    g.turn(c.c+h-.4,o-s*.4,[[.16,F],[.14,F+.25],[.22,F+.42],[.2,F+.44],[0,F+.44]],8,0xd8d4c6)}
   yield
  }
  g.world()
 }

 /* ---------- the hub and its guard tower ---------- */
 const DIRS=[...WINGS.map(w=>{const a=axis(w);return Math.atan2(a.u[1],a.u[0])}),Math.atan2(1,-.022)].sort((a,b)=>a-b);
 function* hub(g,t,sky){
  const [x,z]=H,pt=(r,a)=>[x+Math.cos(a)*r,z+Math.sin(a)*r],V=DIRS.map((a,i)=>{let b=DIRS[(i+1)%8];if(b<a)b+=TAU;return pt(HUB/Math.cos(TAU/16),(a+b)/2)}),O=V.map(p=>[x+(p[0]-x)*1.12,z+(p[1]-z)*1.12]),T2=35.2;
  g.world();
  for(let i=0;i<8;i++){const a=V[(i+7)%8],b=V[i],tall=WINGS.some(w=>{const q=axis(w);return w.two&&Math.abs(Math.atan2(q.u[1],q.u[0])-DIRS[i])<.01});yield;
   // outside: brick and stone over the covered ways
   let w=K.along(g,O[(i+7)%8],O[i],[2*b[0]-x,2*b[1]-z]);g.face(0,w,tall?37.5:33,39.6,0,0x857768,S.rubble);g.box(-.2,w+.2,39.3,39.8,-.2,.45,MAROON,0,g.lod?'b':'');if(!g.lod)for(let u=.2;u<w;u+=.45)g.box(u,u+.18,38.95,39.3,0,.25,MAROON);
   // inside: an opening to every corridor
   w=K.along(g,a,b,H);const m=w/2,hw=1.55;g.wall(0,w,F-.3,T2,[[m-hw,m+hw,F-.3,F+3.2]],PLASTER,0,0);if(!g.lod){for(const s of [-1,1])g.box(m+s*(hw+.14)-.14,m+s*(hw+.14)+.14,F,F+3.2,0,.12,0x6f8a80);g.box(m-hw-.28,m+hw+.28,F+3.2,F+3.5,0,.14,0x6f8a80);for(let u=m-hw+.2;u<m+hw;u+=.25)g.bar([u,F+2.5,-.1],[u,F+3.2,-.1],.02,RUST);g.bar([m-hw,F+2.5,-.1],[m+hw,F+2.5,-.1],.04,RUST);for(const [p,q] of [[.05,m-hw-.28],[m+hw+.28,w-.05]])g.box(p,q,F,F+1,0,.02,PEEL,0,'bu')}
   for(const q of [-1,1])g.poly([[m+q*hw,F-.3,0],[m+q*hw,F-.3,-.5],[m+q*hw,F+3.2,-.5],[m+q*hw,F+3.2,0]],[-q,0,0],PEEL);g.poly([[m-hw,F+3.2,0],[m+hw,F+3.2,0],[m+hw,F+3.2,-.5],[m-hw,F+3.2,-.5]],[0,-1,0],PEEL);
   for(const [p,q,y] of [[-.4,m-hw,F-.3],[m+hw,w+.4,F-.3],[m-hw,m+hw,F+3.2]])g.poly([[p,y,-.5],[q,y,-.5],[q,tall?37.6:34.6,-.5],[p,tall?37.6:34.6,-.5]],[0,0,-1],PLASTER);
   if(t)for(const [p,q] of [[0,m-hw],[m+hw,w]])K.solid(t,g.at(p,-.2),g.at(q,-.2),F-1,T2,.2);
   g.world();g.poly([[O[(i+7)%8][0],39.8,O[(i+7)%8][1]],[O[i][0],39.8,O[i][1]],[x,42.3,z]],[Math.cos(DIRS[i])*.35,1,Math.sin(DIRS[i])*.35],MAROON,S.slate)
  }
  K.slab(g,t,V,F,FLOOR,{thick:0});g.world();g.poly(V.map(p=>[p[0],T2,p[1]]),[0,-1,0],PLASTER);
  if(sky){sky.world();for(let i=0;i<8;i++){const a=i*TAU/8,p=r=>q=>[x+Math.cos(a+q)*r,T2-.05,z+Math.sin(a+q)*r];sky.poly([p(1.6)(0),p(3)(0),p(3)(TAU/8),p(1.6)(TAU/8)],[0,-1,0],0xffffff)}}
  // steel guard tower of 1951: ribbed shaft with clocks, gallery, glass cab
  const WHITE=0xd9d8d0,GREEN=0x3d4a4a;
  g.turn(x,z,[[3.1,40.5],[3,45.6]],8,WHITE,S.metal);g.turn(x,z,[[3,45.3],[4.3,45.7],[4.3,46.05],[2.8,46.05]],8,GREEN);g.turn(x,z,[[2.7,46],[2.7,46.9]],8,WHITE,S.metal);g.turn(x,z,[[2.62,46.9],[2.62,48.2]],8,0x2b3a42,S.glass);g.turn(x,z,[[2.7,48.2],[3.5,48.3],[3.45,48.55],[1.2,49.3],[0,49.45]],8,0xb9b8b0);
  if(!g.lod){for(let i=0;i<8;i++){const a=(i+.5)*TAU/8,b=a+TAU/8,p=(r,y,q)=>[x+Math.cos(q)*r,y,z+Math.sin(q)*r];g.bar(p(2.68,46.9,a),p(2.68,48.3,a),.11,WHITE);for(const y of [46.55,47.05])g.bar(p(4.2,y,a),p(4.2,y,b),.03,WHITE);g.bar(p(4.2,46,a),p(4.2,47.05,a),.03,WHITE);if(i%2){g.bar(p(4.25,46,a),p(4.25,48.1,a),.04,IRON);g.turn(x+Math.cos(a)*4.3,z+Math.sin(a)*4.3,[[.1,48],[.22,48.15],[.2,48.45],[0,48.5]],6,IRON)}}
   g.bar([x,49.4,z],[x,51.2,z],.04,IRON);g.bar([x+.6,49.2,z],[x+.6,50.4,z],.03,IRON)}
  if(t)for(let i=0;i<4;i++){const a=i*TAU/4,r=3.02*Math.cos(Math.PI/8)+.06;K.board(t,[x+Math.cos(a)*r,42.9,z+Math.sin(a)*r],[Math.cos(a),Math.sin(a)],1.5,1.5,(c,W,h)=>{c.fillStyle='#26302f';c.fillRect(0,0,W,h);const R=W/2;c.translate(R,R);c.fillStyle='#e9e6d8';c.beginPath();c.arc(0,0,R*.86,0,7);c.fill();c.strokeStyle=c.fillStyle='#1d2222';c.font=`700 ${R*.28}px Arial`;c.textAlign='center';c.textBaseline='middle';for(let k=1;k<13;k++)c.fillText(k,Math.sin(k*TAU/12)*R*.68,-Math.cos(k*TAU/12)*R*.68);for(const [q,l,w] of [[TAU*.98,.55,.06],[TAU/3,.36,.09]]){c.lineWidth=R*w;c.beginPath();c.moveTo(0,0);c.lineTo(Math.sin(q)*R*l,-Math.cos(q)*R*l);c.stroke()}},{px:120,glow:.35})}
 }
 /* the way in from the court: up a gentle slope to the hub */
 function* south(g,t,sky){
  const X=z=>H[0]-.022*(z-H[1]),A=z=>[[X(z)-1.7,z],[X(z)+1.7,z]],z0=-1705.2,z1=-1762.6,top=34.5;
  K.ramp(g,t,A(z0+1.4),COURT+.12,A(-1719.5),F,{sides:0,thick:.3,col:FLOOR});K.ramp(g,t,A(-1719.5),F,A(z1-1),F,{sides:0,thick:.3,col:FLOOR});
  for(const s of [-1,1]){const P=(d,z)=>[X(z)+s*d,z];K.solid(t,P(1.95,z0),P(1.95,z1),26,top,.25);
   let w=K.along(g,P(1.7,z0),P(1.7,z1),H[0]+s*-99<0?[H[0]-s*99,-1735]:[H[0],0]);g.world();
   const v=(d,y,z)=>[P(d,z)[0],y,z];g.poly([v(1.7,27,z0),v(1.7,27,z1),v(1.7,32.4,z1),v(1.7,32.4,z0)],[-s,0,0],PLASTER);g.poly([v(2.3,27,z0),v(2.3,27,z1),v(2.3,top,z1),v(2.3,top,z0)],[s,0,0],RUB,S.rubble);
   if(!g.lod)for(let z=z0-4;z>z1+3;z-=5.2)g.poly([v(1.66,F+.1,z),v(1.66,F+.1,z-1.1),v(1.66,F+2.1,z-1.1),v(1.66,F+2.1,z)],[-s,0,0],z%3<-1.5?VOID:WOOD)}
  const q=(d,y,z)=>[X(z)+d,y,z];for(let i=0;i<6;i++){const a=Math.PI*i/6,b=Math.PI*(i+1)/6,p=(e,z)=>q(Math.cos(e)*1.7,32.4+Math.sin(e)*1.1,z);g.poly([p(a,z0),p(a,z1),p(b,z1),p(b,z0)],[-Math.cos((a+b)/2),-Math.sin((a+b)/2),0],PLASTER)}
  g.poly([q(-2.5,top,z0),q(2.5,top,z0),q(2.5,top,z1),q(-2.5,top,z1)],[0,1,0],0x80827f);
  if(sky){sky.world();for(let z=z0-5;z>z1+3;z-=7)sky.poly([q(-.45,33.42,z),q(.45,33.42,z),q(.45,33.42,z-1.8),q(-.45,33.42,z-1.8)],[0,-1,0],0xffffff)}
  yield
 }
 /* later blocks and workshops packed between the spokes; closed */
 const WEDGE=[[[-776.6,-1759],[-777.6,-1747.5],[-838.5,-1688],[-833.5,-1683],[-820,-1682.5],[-796,-1705.3],[-776.6,-1705.3]],[[-770.2,-1757],[-772,-1705.1],[-754,-1704.9],[-730,-1680],[-716.5,-1680],[-711.7,-1684.7],[-766.5,-1743]],[[-737,-1750.5],[-721,-1755.5],[-701,-1744],[-685,-1739],[-685,-1712],[-692,-1703]],[[-742,-1783],[-717,-1792],[-698.2,-1795],[-698.2,-1801],[-684,-1801],[-684,-1818],[-717,-1800.5],[-732,-1790]]];
 const TALL=[[[-738,-1789.5],[-731,-1786],[-719,-1802],[-683,-1822],[-683,-1837],[-696,-1828],[-710,-1816.5]],[[-859,-1743],[-855,-1730.6],[-806,-1750],[-799,-1756],[-801,-1759.5],[-812,-1759.5]]];
 const bounds=()=>{const C=CORNER;return [[C.sw[0]+2.5,C.sw[1]-2.5],[-807,-1674],[-807,-1699],[-797,-1706],[-797,-1722],[-753,-1722],[-753,-1706],[-744,-1698],[-744,-1672.5],[C.se[0]-2.5,C.se[1]-2.5],[C.ne[0]-2.5,C.ne[1]+2.5],[C.nw[0]+2.5,C.nw[1]+2.5]]};
 function* model(g,b,t){
  const sky=t?new Mason.Builder(1):null;
  yield* wall(g,t);
  tower(g,t,CORNER.sw,4.6,44.2);tower(g,t,CORNER.se,4.6,44.2);yield;tower(g,t,CORNER.ne,3.4,43.8);tower(g,t,CORNER.nw,3.4,43.8);
  yield* gatehouse(g,t);yield* hub(g,t,sky);yield* south(g,t,sky);
  for(const w of WINGS)yield* block(g,t,w,sky);
  for(const r of WEDGE){yield;prism(g,t,r,YARD-2,33.2)}
  for(const [a,c,h] of [[[-794,-1717],[-827,-1687],3],[[-752,-1717],[-724,-1684],3],[[-722,-1748],[-690,-1728],4],[[-728,-1790],[-690,-1806],3]])ridge(g,a,c,h,33.2,1.7);
  // the court front: a barred door and windows in rough stone
  {K.along(g,[-796,-1705.25],[-754,-1704.85],[-775,-1600]);const o=(-774.4-g.f[0])*g.f[2]+(-1705-g.f[1])*g.f[3];
   g.box(0,o-1.7,COURT-1,33.3,0,.12,RUB,S.rubble,'bu');g.box(o+1.7,42,COURT-1,33.3,0,.12,RUB,S.rubble,'bu');g.box(o-1.7,o+1.7,31.6,33.3,0,.12,RUB,S.rubble,'b');g.box(o-2.2,o+2.2,31.6,32,0,.3,COPE);for(const s of [-1,1])g.box(o+s*1.9-.2,o+s*1.9+.2,COURT-.5,31.6,0,.25,COPE);
   for(const m of [-17,-12.5,-8,-4.4,4.4,8,12.5,17]){const f=g.f;g.frame(...g.at(0,.12),f[2],f[3],f[4],f[5]);square(g,o+m,1.7,29.7,31.9);g.frame(...f)}g.world()}
  yield;for(const r of TALL)prism(g,t,r,YARD-1,39.2,{col:0xa39d8c,kind:S.stone,slits:3});
  ridge(g,[-734,-1793],[-688,-1829],1.5,39.2,1.5);ridge(g,[-805,-1754],[-852,-1739],1.5,39.2,1.5);
  prism(g,t,[[-698,-1801],[-684,-1801],[-684,-1779.5],[-698,-1779.5]],YARD-1,35.4,{col:0xa39d8c,kind:S.stone,slits:2}); // death row
  prism(g,t,[[-717,-1838],[-710,-1844],[-696,-1830],[-703,-1824]],33.4,39.6,{solid:false,slits:2}); // rooms over block 3
  yield;prism(g,t,[[-817,-1850],[-794,-1860],[-790.4,-1849],[-813,-1838.4]],YARD-1,40.2,{col:0x8a5a48,kind:S.brick,slits:3});prism(g,t,[[-802,-1842],[-793,-1845.5],[-786.5,-1820],[-795,-1816.5]],YARD-1,33.8,{col:0x8a5a48,kind:S.brick,slits:1});
  prism(g,t,[[-862,-1818],[-848.5,-1818],[-848.5,-1787],[-862,-1787]],YARD-1,40.6,{slits:3});prism(g,t,[[-848.5,-1800],[-837.5,-1800],[-837.5,-1789.5],[-848.5,-1789.5]],YARD-1,35.6,{slits:2});
  if(t){const m=new T.Mesh(sky.geometry(),skyMaterial());m.name='Skylights';m.userData.keep=1;t.group.add(m)}
  g.world()
 }
 K.add({id:'easternstate',name:'Eastern State Penitentiary',label:'Landmark',fid:489108,open:true,model,start:[-775.3,-1646.3,0,null,.16],area:AREA,drop:[290505,289477,500711],
  level:[{ring:bounds(),y:YARD},{ring:[[-796,-1721],[-754,-1721],[-754,-1684],[-769,-1672],[-781,-1672],[-796,-1684]],y:COURT}]});
})();
