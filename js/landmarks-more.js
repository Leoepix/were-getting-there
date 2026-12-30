/* Nine more landmarks at documented heights, standing on their survey
   outlines. Massing between the published figures is estimated. */
'use strict';
(()=>{
 const S=FINISH,{glass,arch,square,pediment,column,belt,figure}=Landmarks.parts,H=Rowhomes.parts;
 const A=.1755,CA=Math.cos(A),SA=Math.sin(A),FL=3.9;
 const site=(g,x,z,a=A)=>g.frame(x,z,Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a));
 const tint=k=>new T3.Color(k,k,k);
 /* call fn once per side of a rectangle, in that side's own wall frame */
 function sides(g,x0,x1,z0,z1,fn){
  const f=g.f;
  for(const [i,[u,d,a,c,e,k,w]] of [[x0,z1,1,0,0,1,x1-x0],[x0,z0,1,0,0,-1,x1-x0],[x1,z0,0,1,1,0,z1-z0],[x0,z0,0,1,-1,0,z1-z0]].entries()){
   g.frame(f[0]+u*f[2]+d*f[4],f[1]+u*f[3]+d*f[5],a*f[2]+c*f[4],a*f[3]+c*f[5],e*f[2]+k*f[4],e*f[3]+k*f[5]);fn(w,i);g.frame(...f)
  }
 } /* sides: 0 south, 1 north, 2 east, 3 west */
 const side=(g,x0,x1,z0,z1,n,fn)=>sides(g,x0,x1,z0,z1,(w,i)=>{if(i===n)fn(w)});
 /* office wall in the shared curtain shader; strip 1 = stone bands, 0 = glass; lift picks a bluer tone */
 const skin=(g,u0,u1,y0,y1,d,b,strip,lift=0)=>g.face(u0,u1,y0,y1,d,tint(strip),S.curtain,[[u0,y0-b+lift],[u1,y0-b+lift],[u1,y1-b+lift],[u0,y1-b+lift]]);
 function shaft(g,r,y0,y1,b,strip,o={}){
  sides(g,...r,(w,i)=>{skin(g,0,w,y0,y1,0,b,strip,o.lift);
   if(o.fin&&!g.lod){const n=Math.round(w/o.fin);for(let j=0;j<=n;j++)g.box(w*j/n-.16,w*j/n+.16,y0,y1,0,.32,o.col??0x9fb0bd,0,'btu')}
   if(o.edge)for(const u of [0,w])g.box(u-.3,u+.3,y0,y1,-.3,.3,o.col??0x9fb0bd,0,'tu')});
  g.poly([[r[0],y1,r[2]],[r[1],y1,r[2]],[r[1],y1,r[3]],[r[0],y1,r[3]]],[0,1,0],o.roof??0x76838d)
 }
 /* the survey outline as a street-level base */
 function* podium(g,b,h,o){
  g.world();
  for(const e of Rowhomes.edges(b.rings[0],b.fronts,[])){
   yield;Rowhomes.put(g,e);const y=b.base;
   g.face(0,e.w,b.bottom,y+h,0,o.wall,o.kind??S.stone);
   if(o.clear&&e.w>12){ /* a glass base, no stone piers */
    skin(g,0,e.w,y,y+h-1,.05,b.base,0,78);const n=Math.round(e.w/3.1);if(!g.lod)for(let i=0;i<=n;i++)g.box(i*e.w/n-.12,i*e.w/n+.12,b.bottom,y+h-1,.05,.4,0xe6edf1,0,'bu');
    if(!g.lod)g.box(0,e.w,y+5,y+5.3,.05,.5,0xe6edf1)
   }else if(e.w>3){
    const n=Math.max(1,Math.round(e.w/(o.bay??6))),p=e.w/n;
    for(let i=0;i<n;i++){const m=(i+.5)*p,w=p*.4;
     glass(g,m-w,m+w,y+.5,y+Math.min(5.2,h-1),.03,hash2(i,Math.round(e.w*9)));
     if(o.upper!==0&&h>10)for(let q=7;q+3<h-1;q+=4.6)skin(g,m-w,m+w,y+q,y+q+3.4,.03,b.base,0,78);
     if(!g.lod){g.box(m-w-.1,m+w+.1,y+5.2,y+5.7,0,.4,o.metal??0x6b7680);g.box(m-.05,m+.05,y+.5,y+5.2,.03,.12,0x40474d);g.box(i*p,i*p+.5,b.bottom,y+h-1,0,.3,o.pier??o.wall,o.kind??S.stone,'bu')}}
   }
   g.box(0,e.w,y+h-1,y+h,0,.35,o.metal??0x8e97a0,0,g.lod?'blr':'b')
  }
  g.world();const v=b.rings[0].map(p=>new T3.Vector2(...p));for(const q of T3.ShapeUtils.triangulateShape(v,[]))g.poly(q.map(i=>[v[i].x,b.base+h,v[i].y]),[0,1,0],0x8b8d8c)
 }
 /* signs and lamps that change colour after dark: one small mesh beside the building */
 function glow(t,s,day,night,k=1){
  if(!t?.group||!s.p.length)return;
  const m=new T3.MeshBasicMaterial({color:0xffffff,side:T3.DoubleSide}),a={value:C(day)},b={value:new T3.Color(night).multiplyScalar(k)};m.userData.own=true;
  m.onBeforeCompile=q=>{q.uniforms.uNight=U.night;q.uniforms.dayC=a;q.uniforms.nightC=b;q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;uniform vec3 dayC,nightC;').replace('#include <color_fragment>','diffuseColor.rgb=mix(dayC,nightC,uNight);')};
  const o=new T3.Mesh(s.geometry(),m);o.name='Lights';t.group.add(o)
 }

 /* ---------- Philadelphia Museum of Art, 1928 ---------- */
 const GOLD=0xc9a876,PALE=0xdac092,TILE=0x4f8a8c,BLUE=0x2f5f9e,RED=0xa8402f;
 /* temple front: u runs 0..w, columns on d=0, the hall behind */
 function temple(g,w,deep,b,o){
  const y=v=>b+v,n=o.n,ent=19.4,cor=23.6,peak=cor+w*.185,back=-5.6;
  g.box(0,w,y(-1.5),y(1.5),back,.0,PALE,S.stone);for(let i=0;i<3&&!g.lod;i++)g.box(0,w,y(-1.5),y(1.1-i*.4),0,.35*(i+1),PALE,0,'b');
  g.face(0,w,y(1.5),y(ent),back,GOLD,S.stone);
  g.poly([[0,y(ent),back],[w,y(ent),back],[w,y(ent),0],[0,y(ent),0]],[0,-1,0],BLUE);
  for(const [u,s] of [[0,1],[w,-1]]){g.poly([[u+s*.02,y(1.5),back],[u+s*.02,y(1.5),0],[u+s*.02,y(ent),0],[u+s*.02,y(ent),back]],[s,0,0],GOLD,S.stone);const q=u+s*.75;g.box(q-.75,q+.75,y(1.5),y(ent),-1.6,.0,PALE,S.stone)}
  for(let i=1;i<n-1;i++){const u=lerp(1.4,w-1.4,i/(n-1)),r=.95;
   if(g.lod)column(g,u,-1.1,y(1.5),y(ent),r,PALE);
   else{g.box(u-1.3,u+1.3,y(1.5),y(1.9),-2.4,.1,PALE,0,'');g.turn(u,-1.15,[[1.22,y(1.9)],[1.2,y(2.2)],[r,y(2.5)],[r*.98,y(8)],[r*.82,y(17.2)],[r*.9,y(17.4)],[1.3,y(18.9)]],14,PALE);g.box(u-1.35,u+1.35,y(18.9),y(ent),-2.5,.2,PALE,0,'');for(const k of [-1,1])g.turn(u+k*1.05,-.1,[[0,y(18)],[.34,y(18.35)],[0,y(18.75)]],6,PALE)}}
  /* tall bronze doors and lit clerestory behind the columns */
  for(let i=0;i<n-1;i++){const m=(lerp(1.4,w-1.4,i/(n-1))+lerp(1.4,w-1.4,(i+1)/(n-1)))/2,mid=Math.abs(m-w/2)<w*.22;
   if(mid){glass(g,m-1.15,m+1.15,y(1.6),y(8.6),back+.05,.55);g.lod||(g.box(m-1.5,m-1.15,y(1.5),y(9),back,back+.35,0x5c6b52),g.box(m+1.15,m+1.5,y(1.5),y(9),back,back+.35,0x5c6b52),g.box(m-1.6,m+1.6,y(8.6),y(9.4),back,back+.5,PALE),g.box(m-.05,m+.05,y(1.6),y(8.6),back,back+.15,0x5c6b52))}
   glass(g,m-1,m+1,y(11.2),y(15),back+.05,hash2(i,3));if(!g.lod)g.box(m-1.25,m+1.25,y(10.8),y(11.2),back,back+.3,PALE)}
  /* painted terra-cotta entablature */
  g.box(0,w,y(ent),y(ent+1.6),back,.15,PALE);g.box(0,w,y(ent+1.6),y(ent+3),back,.05,BLUE);g.box(-.5,w+.5,y(ent+3),y(cor),back,.95,PALE,0,'');
  if(!g.lod){const k=Math.round(w/1.55);for(let i=0;i<k;i++){const u=(i+.5)*w/k;g.box(u-.3,u+.3,y(ent+1.65),y(ent+2.95),.05,.22,i%2?RED:PALE);g.box(u-.16,u+.16,y(ent+3.02),y(ent+3.3),.95,1.05,i%2?0xd9b24a:BLUE)}}
  g.poly([[0,y(cor),-.35],[w,y(cor),-.35],[w/2,y(peak),-.35]],[0,0,1],o.art?BLUE:GOLD,o.art?0:S.stone);
  const h=peak-cor;
  for(const s of [-1,1]){const e=w/2+s*(w/2+.7);
   g.poly([[e,y(cor),1],[w/2,y(peak+.75),1],[w/2,y(peak+.75),-deep],[e,y(cor),-deep]],[s*h,w/2,0],TILE,S.slate);
   g.poly([[e,y(cor),1],[w/2,y(peak+.75),1],[w/2,y(peak-.25),1],[e-s*3.2,y(cor),1]],[0,0,1],PALE);
   g.poly([[e-s*3.2,y(cor),1],[w/2,y(peak-.25),1],[w/2,y(peak-.25),-.35],[e-s*3.2,y(cor),-.35]],[-s*h,-w/2,0],RED);
   if(!g.lod)griffin(g,s<0?1:w-1,.1,y(cor+.45),1.7,s)}
  g.poly([[0,y(cor),-deep],[w,y(cor),-deep],[w/2,y(peak),-deep]],[0,0,-1],GOLD,S.stone);
  if(!g.lod){g.turn(w/2,.4,[[.5,y(peak+.7)],[.35,y(peak+1.3)],[.9,y(peak+2)],[.5,y(peak+3)],[0,y(peak+3.3)]],8,0xd9b24a);
   if(o.art){const col=[0xd9b24a,0xb8503c,0xe8dcc0,0x4c8a63,0xc98a5a,0xe8dcc0,0xd9b24a];for(let i=-6;i<=6;i++){const u=w/2+i*w*.063,room=h*(1-Math.abs(i)*.063*2)-.35;if(room>.9)figure(g,u,.15,y(cor+.05),Math.min(room,5.4),col[(i+6)%7])}}
  }
 }
 function griffin(g,u,d,y,s,k){const c=0x6d8f7a;g.box(u-.6*s,u+.6*s,y,y+.5*s,d-.3*s,d+.3*s,c,0,'');g.turn(u+k*.5*s,d,[[.3*s,y+.4*s],[.24*s,y+1.1*s],[.3*s,y+1.4*s],[0,y+1.75*s]],7,c);g.poly([[u-.4*s,y+.5*s,d+.2*s],[u+k*-.9*s,y+1.6*s,d+.2*s],[u+.2*s,y+1*s,d+.2*s]],[0,0,1],0xd9b24a)}
 function* artMuseum(g,b){
  const base=b.base,y=v=>base+v,O=[-1479.8,-1462.2],a=.7625,ca=Math.cos(a),sa=Math.sin(a);
  const loc=p=>[(p[0]-O[0])*ca+(p[1]-O[1])*sa,-(p[0]-O[0])*sa+(p[1]-O[1])*ca],T=20.4;
  const front=(m,n)=>Math.abs(n[0])>.8&&(m[0]>51.5&&Math.abs(m[1])>46||n[0]>0&&Math.abs(m[0]+10.6)<.6&&Math.abs(m[1])<20||m[0]<-80)||Math.abs(n[1])>.8&&Math.abs(m[1])>84.5&&m[0]<-23;
  g.world();
  for(const [i,e] of Rowhomes.edges(b.rings[0],b.fronts,[]).entries()){
   const m=loc([(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2]),n=[e.n[0]*ca+e.n[1]*sa,-e.n[0]*sa+e.n[1]*ca];
   if(front(m,n))continue;yield;
   Rowhomes.put(g,e);const w=e.w;
   g.face(0,w,b.bottom-3,y(3.6),0,PALE,S.stone);g.face(0,w,y(3.6),y(T),0,GOLD,S.stone);
   if(!g.lod)g.box(0,w,y(3.4),y(4),0,.35,PALE);
   if(w>4){const k=Math.max(1,Math.round(w/6.2)),p=w/k;
    for(let j=0;j<k;j++){const q=(j+.5)*p;square(g,q,1.9,y(6.2),y(12.4),.04,{col:PALE,seed:hash2(j,i)});if(!g.lod)pediment(g,q,3.4,y(12.75),.04,{col:PALE});square(g,q,1.5,y(15),y(17),.04,{col:PALE,seed:hash2(j,i+40)});glass(g,q-.8,q+.8,y(1),y(2.7),.04,hash2(j,i+9))}
    if(!g.lod)for(let j=0;j<=k;j++){const u=clamp(j*p,.6,w-.6);g.box(u-.6,u+.6,y(4),y(17.6),0,.4,PALE,S.stone,'bu')}}
   g.box(0,w,y(17.6),y(18.5),0,.35,PALE,0,g.lod?'blrtu':'b');g.box(0,w,y(18.5),y(19.4),0,.2,BLUE,0,g.lod?'blrtu':'b');g.box(-.3,w+.3,y(19.4),y(T),0,1.05,PALE,0,g.lod?'blr':'b');
   if(!g.lod){const k=Math.round(w/1.5);for(let j=0;j<k;j++){const u=(j+.5)*w/k;g.box(u-.24,u+.24,y(18.55),y(19.35),.2,.34,j%2?RED:0xd9b24a)}}
  }
  yield;g.world();const v=b.rings[0].map(p=>new T3.Vector2(...p));for(const q of T3.ShapeUtils.triangulateShape(v,[]))g.poly(q.map(i=>[v[i].x,y(T),v[i].y]),[0,1,0],0x8f9488);
  site(g,O[0],O[1],a);
  for(const r of [[-52,-25.2,-80,80],[-26,25,-80,-53.3],[-26,25,54,80.4]]){const [u,q,p,s]=r;g.hip(u+.8,q-.8,p+.8,s-.8,[[0,y(T)],[(Math.min(q-u,s-p)/2-.9),y(T+4.6)]],TILE,S.slate,TILE)}
  /* six pedimented fronts */
  yield;side(g,-50,-10.6,-18,19,2,w=>temple(g,w,42,base,{n:8}));
  yield;side(g,-81.3,-45,-17.8,19.1,3,w=>temple(g,w,36,base,{n:8}));
  yield;side(g,24.7,52.75,-85.8,-47.4,2,w=>temple(g,w,29,base,{n:8,art:1}));
  yield;side(g,24.7,52.3,48.7,86.4,2,w=>temple(g,w,29,base,{n:8}));
  yield;side(g,-52.6,-24.7,-86,-50,1,w=>temple(g,w,30,base,{n:6}));
  yield;side(g,-52.6,-24.7,50,86,0,w=>temple(g,w,30,base,{n:6}));
  yield;steps(g)
 }
 /* The long flight toward the Parkway. Treads lie on the surveyed slope, so
    walking still follows the ground; each covers the drop of one riser. */
 function steps(g){
  const W=24,at=u=>{let h=-1e9;for(let d=-W;d<=W;d+=8)h=Math.max(h,Rebuild.surface(...g.at(u,d)));return h},rise=g.lod?.7:.17;
  let u=77,from=u,h=at(u)+.03;const list=[];
  for(;u<144;u+=.1){const q=at(u)+.03;if(q<=h-rise){list.push([from,u,h]);from=u;h=Math.min(h,q)}}list.push([from,from+1.4,h]);
  for(const [i,[p,q,t]] of list.entries()){const low=(list[i+1]?.[2]??t-.2)-.12,c=i%2?0xc9bfa9:0xd2c8b2;
   g.poly([[p,t,-W],[q,t,-W],[q,t,W],[p,t,W]],[0,1,0],c);g.poly([[q,low,-W],[q,low,W],[q,t,W],[q,t,-W]],[1,0,0],0xb3a88f);
   for(const s of [-1,1])g.poly([[p,t-1.6,s*W],[q,t-1.6,s*W],[q,t,s*W],[p,t,s*W]],[0,0,s],0xb3a88f)}
  /* cheek walls step down in blocks, with lamps */
  for(const s of [-1,1])for(let p=78;p<142;p+=8){const t=at(p)+1,d=s*(W+.8);g.box(p,p+8,at(Math.min(p+8,143))-2,t,d-.8,d+.8,PALE,S.stone,'');if(!g.lod){g.box(p-.1,p+8.1,t,t+.22,d-.95,d+.95,0xe3d3ad,0,'');g.turn(p+4,d,[[.35,t+.2],[.16,t+.6],[.12,t+3.4],[.2,t+3.5]],8,0x3d4a44);g.turn(p+4,d,[[.15,t+3.5],[.42,t+3.9],[.3,t+4.4],[0,t+4.6]],8,0xffe8b8,S.glass)}}
  if(!g.lod){const p=[79.2,W-3],t=at(79)+.02; /* two bronze footprints at the top, as on the real landing */
   for(const s of [-.2,.2])g.box(p[0]-.16,p[0]+.16,t,t+.02,p[1]+s-.06,p[1]+s+.06,0x7a6238,0,'')}
 }

 /* ---------- Comcast Center, 2008: 973 ft ---------- */
 function* comcastCenter(g,b){
  const B=b.base,y=v=>B+v,L=93.6;
  yield* podium(g,b,11,{wall:0xb9bcbc,metal:0xaebbc4,bay:5,clear:true});site(g,-430.26,-255.5);
  const X0=-29,X1=38,Z0=-32.5,Z1=12.4,TOP=296.7,CUT=238,cx=(X0+X1)/2,cz=(Z0+Z1)/2,hx=(X1-X0)/2,hz=(Z1-Z0)/2;
  /* very slight taper; corners are clear glass, folded in */
  const at=v=>{const k=1-.085*Math.max(0,(v-60)/(TOP-60))**1.3;return [hx*k,hz*k]},c=4.2;
  const ring=v=>{const [p,q]=at(v);return [[p,-q+c],[p,q-c],[p-c,q],[-p+c,q],[-p,q-c],[-p,-q+c],[-p+c,-q],[p-c,-q]]};
  const lv=g.lod?[11,120,CUT]:[11,50,90,130,170,205,CUT];
  const panel=(P,a0,a1,b0,b1,v0,v1,s)=>{const l=Math.hypot(a1[0]-a0[0],a1[1]-a0[1]),n=[a1[1]-a0[1],0,a0[0]-a1[0]];if(n[0]*(a0[0]+a1[0])+n[2]*(a0[1]+a1[1])<0){n[0]*=-1;n[2]*=-1}
   g.poly([[cx+a0[0],y(v0),cz+a0[1]],[cx+a1[0],y(v0),cz+a1[1]],[cx+b1[0],y(v1),cz+b1[1]],[cx+b0[0],y(v1),cz+b0[1]]],n,tint(s),S.curtain,[[0,v0+L],[l,v0+L],[l,v1+L],[0,v1+L]])};
  for(let i=1;i<lv.length;i++){const p=ring(lv[i-1]),q=ring(lv[i]);p.forEach((v,j)=>{const k=(j+1)%8;panel(0,v,p[k],q[j],q[k],lv[i-1],lv[i],j%2?0:.18)})}
  /* above the cut the north and south faces step back, leaving two glass shoulders */
  yield;const [tx,tz]=at(CUT),[ux,uz]=at(TOP),slot=tx*.36,deep=7.5;
  for(const s of [-1,1]){
   const P=[[s*slot,-tz],[s*(tx-c),-tz],[s*tx,-tz+c],[s*tx,tz-c],[s*(tx-c),tz],[s*slot,tz]],Q=[[s*slot,-uz],[s*(ux-c),-uz],[s*ux,-uz+c],[s*ux,uz-c],[s*(ux-c),uz],[s*slot,uz]];
   for(let j=0;j<5;j++)panel(0,P[j],P[j+1],Q[j],Q[j+1],CUT,TOP,0);
   for(const e of [-1,1])g.poly([[cx+s*slot,y(CUT),cz+e*tz],[cx+s*slot,y(CUT),cz+e*(tz-deep)],[cx+s*slot,y(TOP),cz+e*(uz-deep)],[cx+s*slot,y(TOP),cz+e*uz]],[-s,0,0],tint(0),S.curtain,[[0,CUT+L],[deep,CUT+L],[deep,TOP+L],[0,TOP+L]]);
   g.poly(Q.map(v=>[cx+v[0],y(TOP),cz+v[1]]),[0,1,0],0x8fa3b0);
   /* bright mullion lines at the edge of the slot */
   for(const e of [-1,1])g.bar([cx+s*slot,y(CUT-1),cz+e*tz],[cx+s*slot,y(TOP),cz+e*uz],.3,0xc4d3dd)
  }
  for(const e of [-1,1]){panel(0,[-slot,e*(tz-deep)],[slot,e*(tz-deep)],[-slot,e*(uz-deep)],[slot,e*(uz-deep)],CUT,TOP-9,0);g.poly([[cx-slot,y(CUT),cz+e*tz],[cx+slot,y(CUT),cz+e*tz],[cx+slot,y(CUT),cz+e*(tz-deep)],[cx-slot,y(CUT),cz+e*(tz-deep)]],[0,1,0],0x8fa3b0);g.box(cx-slot,cx+slot,y(CUT-1),y(CUT+1),cz+e*tz-.2,cz+e*tz+.2,0xc4d3dd,0,'')}
  g.poly([[cx-slot,y(TOP-9),cz-uz+deep],[cx+slot,y(TOP-9),cz-uz+deep],[cx+slot,y(TOP-9),cz+uz-deep],[cx-slot,y(TOP-9),cz+uz-deep]],[0,1,0],0x8fa3b0);
  if(!g.lod){for(let j=0;j<8;j++){const V=lv.map(v=>ring(v)[j]);for(let i=1;i<lv.length;i++)g.bar([cx+V[i-1][0],y(lv[i-1]),cz+V[i-1][1]],[cx+V[i][0],y(lv[i]),cz+V[i][1]],.17,0xb7c8d4)}
   for(let v=50;v<CUT;v+=46.8){const p=ring(v);p.forEach((q,j)=>{const w=p[(j+1)%8];g.bar([cx+q[0],y(v),cz+q[1]],[cx+w[0],y(v),cz+w[1]],.24,0xc4d3dd)})}}
  /* 110 ft winter garden on the plaza side */
  yield;const r=[-8,30.6,12.8,33];
  sides(g,...r,(w,i)=>{if(i===1)return;skin(g,0,w,y(0),y(33.5),.05,B,0,L+78);if(!g.lod){const n=Math.round(w/3.1);for(let j=0;j<=n;j++)g.box(j*w/n-.12,j*w/n+.12,B,y(33.5),.05,.5,0xe6edf1,0,'bu');for(let v=5;v<33;v+=5.6)g.box(0,w,y(v),y(v+.2),.05,.35,0xe6edf1);
    if(i===0){g.box(w/2-5,w/2+5,y(5),y(5.35),0,2.6,0xdfe7ec,0,'b');glass(g,w/2-4.4,w/2+4.4,y(.1),y(4.4),.1,.55)}}});
  g.poly([[r[0],y(33.5),r[2]],[r[1],y(33.5),r[2]],[r[1],y(33.5),r[3]],[r[0],y(33.5),r[3]]],[0,1,0],0x9fb3bf);g.box(r[0]-.4,r[1]+.4,y(33.2),y(34),r[2],r[3]+.6,0xe6edf1,0,'b')
 }

 /* ---------- Comcast Technology Center, 2018: 1,121 ft ---------- */
 function* comcastTech(g,b,t){
  const B=b.base,y=v=>B+v,L=101.4;
  yield* podium(g,b,22,{wall:0xa7adb0,metal:0xc3ccd1,bay:4.5});site(g,-579.35,-291.95);
  const Z0=-27,Z1=24.4,o={lift:L,fin:4.55,col:0xc6d0d6,edge:1};
  /* three glass blocks step back toward the middle; the hotel is the slimmest */
  yield;shaft(g,[-26,52,Z0+7.2,Z1],y(22),y(150),B,.25,o);
  yield;shaft(g,[-17,46,Z0+4,Z1-2],y(150),y(214),B,.25,o);shaft(g,[-26,52,Z0+1.5,Z1-19],y(22),y(168),B,.12,o);
  yield;shaft(g,[-7,37,Z0+6,Z1-5],y(214),y(268),B,.12,o);
  /* white belts at the setbacks and three-storey sky gardens up the west side */
  for(const [r,v] of [[[-26,52,Z0+1.5,Z1],150],[[-17,46,Z0+4,Z1-2],214],[[-7,37,Z0+6,Z1-5],268]])g.box(r[0]-.5,r[1]+.5,y(v-1.4),y(v),r[2]-.5,r[3]+.5,0xe0e6e9,0,'');
  side(g,-26,52,Z0+1.5,Z1,3,w=>{for(let v=30;v<142;v+=15.6){skin(g,w*.62,w*.92,y(v),y(v+11.7),.12,B,0,L+78);if(!g.lod)g.box(w*.62-.3,w*.92+.3,y(v-.4),y(v),0,.7,0xe0e6e9)}});
  /* the glass lift spine, running past the roof as the lantern */
  yield;const sp=[9,21,-9.5,7.5];
  sides(g,-26,52,Z0+1.5,Z1,(w,i)=>{if(i>1)return;const top=i?214:214,m=41;for(const u of [m-5.6,m+3.6])g.box(u,u+2,y(8),y(top),0,i?1.1:1,0xe0e6e9,0,g.lod?'btu':'b');skin(g,m-3.6,m+3.6,y(8),y(top),i?.4:.4,B,0,L+78);
   if(!g.lod)for(const [u,v] of [[m-2.4,88],[m-.4,41],[m+1.6,163]])g.box(u,u+1.5,y(v),y(v+2.7),.4,1.2,0xffe6b0,S.glass)});
  shaft(g,sp,y(268),y(336),B,0,{lift:L+78,fin:2.4,col:0xe8eef1,edge:1,roof:0xe8eef1});
  shaft(g,[4,26,-7,5],y(268),y(292),B,0,{lift:L,fin:4.4,col:0xe0e6e9,edge:1});
  g.turn(15,-1,[[.5,y(336)],[.28,y(339)],[0,y(341.7)]],6,0xe8eef1);
  if(t){const s=new Mason.Builder(1);site(s,-579.35,-291.95);sides(s,...sp,w=>{for(let v=296;v<334;v+=4)s.face(.7,w-.7,y(v),y(v+2.9),.45,0xffffff)});glow(t,s,0xc3d6e2,0xe9f2ff,1.1)}
 }

 /* ---------- Two Liberty Place, 1990: 848 ft ---------- */
 function* twoLiberty(g,b){
  const B=b.base,y=v=>B+v;
  yield* podium(g,b,19.4,{wall:0xb9b3aa,metal:0x8e97a0});site(g,-328.55,82.42);
  const cu=.6,cd=1,Hx=19.6,Hz=26,n=[3.4,6.2],o=2,T=[166,184,205];
  const cross=[[Hx-o*2,Hz-o*2,T[0]]];
  /* square with two steps out of each corner, as on its taller twin */
  const box=(hx,hz,top,strip,ex)=>shaft(g,[cu-hx,cu+hx,cd-hz,cd+hz],y(19.4),y(top),B,strip,{fin:ex,edge:0,col:0x8798a8,roof:0x5f7890});
  yield;box(Hx,Hz-n[1],T[2],1,0);box(Hx-n[1],Hz,T[2],1,0);yield;box(Hx-o,Hz-n[0],T[1],.8,0);box(Hx-n[0],Hz-o,T[1],.8,0);box(Hx-o*2+.02,Hz-o*2+.02,T[0],.8,0);
  sides(g,cu-Hx,cu+Hx,cd-Hz,cd+Hz,w=>{const m=w/2,c=m-n[1];
   for(const [p,q] of [[-c+1.6,-3.4],[-1.7,1.7],[3.4,c-1.6]])if(q-p>1)skin(g,m+p,m+q,y(26),y(T[2]),.14,B,0);
   for(const u of [-c,-c+1.5,-3.2,-1.9,1.9,3.2,c-1.5,c])g.box(m+u-.18,m+u+.18,y(19.4),y(T[2]),0,.42,0x8798a8,0,g.lod?'btu':'b')});
  /* two gabled setbacks, then a short broad cap */
  yield;for(const [i,[k,w0,e,a]] of [[1,0,203,222],[.8,1.6,211,235]].entries())sides(g,cu-Hx*k,cu+Hx*k,cd-Hz*k,cd+Hz*k,w=>{
   const m=w/2,h=m-n[1]*(i?.75:1),half=Hx*k+6,Y=u=>e+(1-Math.abs(u)/h)*(a-e),y0=i?e-7:e;
   for(const [p,q,s] of [[-h,-h*.6,1],[-h*.6,-h*.18,0],[-h*.18,0,.6],[0,h*.18,.6],[h*.18,h*.6,0],[h*.6,h,1]])g.poly([[m+p,y(y0),0],[m+q,y(y0),0],[m+q,y(Y(q)),0],[m+p,y(Y(p)),0]],[0,0,1],tint(s),S.curtain,[[p,y0],[q,y0],[q,Y(q)],[p,Y(p)]]);
   for(const s of [-1,1]){g.poly([[m+s*h,y(e),0],[m,y(a),0],[m,y(a),-half],[m+s*h,y(e),-half]],[s*(a-e),h,0],0x5f7890);g.poly([[m+s*h,y(y0),0],[m+s*h,y(e),0],[m+s*h,y(e),-half],[m+s*h,y(y0),-half]],[s,0,0],0x6c8499);
    g.poly([[m+s*(h+.15),y(e),.45],[m,y(a+.5),.45],[m,y(a-1.6),.45],[m+s*(h-.8),y(e-.3),.45]],[0,0,1],0xb9c6d1);g.poly([[m+s*(h+.15),y(e),0],[m,y(a+.5),0],[m,y(a+.5),.45],[m+s*(h+.15),y(e),.45]],[s*(a-e),h,0],0xb9c6d1)}});
  g.hip(cu-10.5,cu+10.5,cd-13.5,cd+13.5,[[0,y(218)],[0,y(232)],[7.6,y(250)],[8.6,y(251.5)]],0x86a0b4,0,0x9fb2c2);
  for(const [a,c] of [[-1,-1],[-1,1],[1,-1],[1,1]])g.bar([cu+a*10.5,y(232),cd+c*13.5],[cu+a*2.9,y(250),cd+c*5.9],.3,0xd9e2ea);
  g.turn(cu,cd,[[1.2,y(251)],[.7,y(253)],[.12,y(258.4)],[0,y(258.4)]],6,0xd9e2ea)
 }

 /* ---------- BNY Mellon Center, 1990: 792 ft ---------- */
 function* mellon(g,b,t){
  const B=b.base,y=v=>B+v;
  yield* podium(g,b,24,{wall:0x9d9b98,metal:0xb9c2c8});site(g,-506.14,-137.51);
  const h=23.8,q=27.2,top=204;
  yield;shaft(g,[-h,h,-h,h],y(24),y(top),B,1,{edge:0});
  /* a broad stone-framed bay projects from the middle of every face */
  yield;for(const r of [[-q+.2,q-.2,-13.5,13.5],[-13.5,13.5,-q+.2,q-.2]])shaft(g,r,y(24),y(top-9),B,.85,{roof:0x9aa5ad});
  sides(g,-q+.2,q-.2,-q+.2,q-.2,w=>{const m=w/2;for(let i=0;i<=6;i++){const u=m-13.5+i*4.5;g.box(u-.42,u+.42,y(24),y(top-9),0,.55,i%6?0xa7b0b6:0xb5b1aa,0,g.lod?'btu':'b')}for(const [a,c] of [[-6.6,-2.4],[2.4,6.6]])skin(g,m+a,m+c,y(30),y(top-12),.12,B,0);g.box(m-14,m+14,y(top-9.6),y(top-8.4),-.2,.9,0xc4ccd1)});
  sides(g,-h,h,-h,h,w=>{for(const u of [0,4.6,w-4.6,w])g.box(u-.45,u+.45,y(24),y(top),0,.45,0xb5b1aa,0,g.lod?'btu':'b')});
  /* flared cornice, then the open lattice pyramid that carries the steam vents */
  yield;for(const [a,v,k] of [[h+.6,top-1,2],[h+1.6,top+1,1.6],[h+.4,top+2.6,3]])g.box(-a,a,y(v),y(v+k),-a,a,0xb7bfc4,0,'');
  shaft(g,[-20,20,-20,20],y(top+5),y(212),B,.4,{edge:1,col:0xb7bfc4});
  const P0=212,P1=241,R=20,at=(s,f)=>[s*R*(1-f),y(lerp(P0,P1,f))];
  g.turn(0,0,[[R*1.414*.86,y(P0)],[0,y(P1-4)]],4,0x4e5c66);
  const n=g.lod?3:6;
  sides(g,-R,R,-R,R,w=>{const m=w/2,p=(u,f)=>[m+u*R*(1-f),y(lerp(P0,P1,f)),-R*f];
   for(let i=0;i<n;i++){const f=i/n,f1=(i+1)/n,k=n-i;g.bar(p(-1,f),p(1,f),.22,0xdfe6ea);
    for(let j=0;j<k;j++){const u0=-1+2*j/k,u1=-1+2*(j+1)/k,c=k>1?-1+2*j/(k-1):0,um=k>1?c:0;g.bar(p(u0,f),p(um,f1),.17,0xdfe6ea);g.bar(p(u1,f),p(um,f1),.17,0xdfe6ea)}}
   g.bar(p(-1,0),p(-1,1),.4,0xdfe6ea)});
  if(t){const s=new Mason.Builder(1);site(s,-506.14,-137.51);s.turn(0,0,[[R*1.414*.8,y(P0+.5)],[.4,y(P1-3.6)]],4,0xffffff);glow(t,s,0x4e5c66,0xffd9a0,.8)}
 }

 /* ---------- PSFS Building, 1932: 491 ft and its sign ---------- */
 const LET={P:['1110','1001','1001','1110','1000','1000','1000'],S:['0111','1000','1000','0110','0001','0001','1110'],F:['1111','1000','1000','1110','1000','1000','1000']};
 function* psfs(g,b,t){
  const B=b.base,y=v=>B+v,GR=0x3d4247,BUFF=0xc2ab86,LIME=0xd9d0ba,INK=0x2a2c31;
  g.world();
  /* polished granite base with the banking hall's long windows */
  for(const e of Rowhomes.edges(b.rings[0],b.fronts,[])){yield;Rowhomes.put(g,e);const w=e.w;
   g.face(0,w,b.bottom,y(21),0,GR);
   if(w>2.5){glass(g,.5,w-.5,y(.6),y(4.6),.03,.55);const n=Math.max(1,Math.round(w/3));for(let i=0;i<n;i++){const p=.5+(w-1)*i/n,q=.5+(w-1)*(i+1)/n;glass(g,p,q,y(7.6),y(15),.03,.05+hash2(i,9)*.2+.35);if(!g.lod){g.box(p-.07,p+.07,y(7.6),y(15),.03,.25,0xd5dade);g.box(p-.05,p+.05,y(.6),y(4.6),.03,.15,0xd5dade)}}
    if(!g.lod){g.box(.3,w-.3,y(4.6),y(5.3),0,1.3,0xb8bec2);g.box(.3,w-.3,y(15),y(15.4),0,.3,0xd5dade);g.box(.3,w-.3,y(7.2),y(7.6),0,.3,0xd5dade)}
    glass(g,.5,w-.5,y(17),y(19.4),.03,.3)}
   g.box(0,w,y(20.4),y(21.2),0,.25,0x565c61,0,g.lod?'blr':'b')}
  yield;g.world();const v=b.rings[0].map(p=>new T3.Vector2(...p));for(const q of T3.ShapeUtils.triangulateShape(v,[]))g.poly(q.map(i=>[v[i].x,y(21),v[i].y]),[0,1,0],0x8b8d8c);
  site(g,278.77,108.84);
  /* office slab: buff spandrels, banded windows, limestone piers on the long sides */
  const O=[-9.5,11,-47,18],top=142,f0=23.5,F=3.5,n=Math.floor((top-f0)/F);
  yield;g.box(O[0],O[1],y(21),y(f0),O[2]+2,O[3],INK,0,'tu');g.poly([[O[0],y(f0),O[2]],[O[1],y(f0),O[2]],[O[1],y(f0),O[2]+2],[O[0],y(f0),O[2]+2]],[0,-1,0],BUFF);
  let q=0;for(const i of [1,2,3]){yield;side(g,...O,i,w=>{
   g.face(0,w,y(f0),y(top),0,BUFF,S.brick);const long=i>1,k=Math.max(1,Math.round(w/(long?6.5:5.1)));
   for(let j=0;j<n;j++){const yy=f0+j*F+1.15;for(let m=0;m<k;m++){const p=w*m/k+(long?.62:.12),r=w*(m+1)/k-(long?.62:.12);glass(g,p,r,y(yy),y(yy+(j===16?1:1.75)),.03,hash2(j*31+m,i));if(!g.lod&&j!==16)for(let z=1;z<4;z++){const u=lerp(p,r,z/4);g.poly([[u-.06,y(yy),.05],[u+.06,y(yy),.05],[u+.06,y(yy+1.75),.05],[u-.06,y(yy+1.75),.05]],[0,0,1],0xd5dade)}}}
   if(long)for(let m=0;m<=k;m++)g.box(clamp(w*m/k,.45,w-.45)-.45,clamp(w*m/k,.45,w-.45)+.45,y(f0),y(top+1),0,.38,LIME,0,g.lod?'btu':'bu');
   g.box(0,w,y(top),y(top+1.2),-.3,.3,LIME)})}
  g.poly([[O[0],y(top),O[2]],[O[1],y(top),O[2]],[O[1],y(top),O[3]],[O[0],y(top),O[3]]],[0,1,0],0x8b8d8c);
  /* black glazed-brick spine across the south end: the bar of the T */
  yield;const K=[-16.6,23,18,46.6];
  sides(g,...K,(w,i)=>{g.face(0,w,y(21),y(149.7),0,INK,S.brick);const k=i<2?6:4;for(let j=0;j<35;j++)for(let m=0;m<k;m++)if(i===0||m===0||m===k-1){const u=w*(m+.5)/k;glass(g,u-.85,u+.85,y(24.6+j*3.5),y(26.3+j*3.5),.03,hash2(j*17+m,i+20))}g.box(0,w,y(149),y(150.2),-.3,.2,0x4a4d52)});
  g.poly([[K[0],y(149.7),K[2]],[K[1],y(149.7),K[2]],[K[1],y(149.7),K[3]],[K[0],y(149.7),K[3]]],[0,1,0],0x6d6f70);
  /* curved penthouse and the 27 ft letters */
  yield;g.box(-6,8,y(top),y(149),-20,18,0xb9b4a6,0,'u');g.turn(1,-20,[[7,y(top)],[7,y(149)],[0,y(149)]],20,0xb9b4a6);
  const LX=1,LW=26,Z=-14,y0=150.5;
  g.box(LX-.35,LX+.35,y(149),y(y0+9.2),Z-1.4,Z+LW+1.4,0x3a3e44,0,'');
  if(!g.lod)for(let i=0;i<6;i++)for(const s of [-1,1])g.bar([LX+s*4,y(149),Z+i*LW/5],[LX,y(y0+7),Z+i*LW/5],.12,0x5b6066);
  if(t){const s=new Mason.Builder(1);site(s,278.77,108.84);const cw=1.25,ch=8.2/7;
   for(const e of [-1,1])[...'PSFS'].forEach((c,i)=>LET[c].forEach((row,j)=>[...row].forEach((p,m)=>{if(p==='0')return;
    const k=i*(4*cw+1.95)+m*cw,z0=e>0?Z+LW-k:Z+k,z1=z0-e*cw,yy=y0+.5+(6-j)*ch,x=LX+e*.62;
    s.poly([[x,y(yy),z0],[x,y(yy),z1],[x,y(yy+ch),z1],[x,y(yy+ch),z0]],[e,0,0],0xffffff);
    s.poly([[x,y(yy+ch),z0],[x,y(yy+ch),z1],[x-e*.25,y(yy+ch),z1],[x-e*.25,y(yy+ch),z0]],[0,1,0],0xffffff)})));
   glow(t,s,0xf1efe8,0xff1a10,1.5)}
  /* 258 ft broadcast mast south of the sign */
  const M=[3,32];const s=g.lod?3:14;
  for(let i=0;i<s;i++){const f=i/s,f1=(i+1)/s,r=2.6*(1-f)+.2,r1=2.6*(1-f1)+.2,v0=lerp(150,228,f),v1=lerp(150,228,f1),c=i%2?0xe9e6de:0xc8432f;
   for(const [a,d] of [[-1,-1],[1,-1],[1,1],[-1,1]]){g.bar([M[0]+a*r,y(v0),M[1]+d*r],[M[0]+a*r1,y(v1),M[1]+d*r1],.14,c);if(!g.lod){const [e,h]=a===d?[-a,d]:[a,-d];g.bar([M[0]+a*r,y(v0),M[1]+d*r],[M[0]+e*r1,y(v1),M[1]+h*r1],.07,c)}}}
  g.turn(...M,[[.2,y(228)],[.1,y(242)],[0,y(242)]],6,0xe9e6de)
 }

 /* ---------- shared colonial parts ---------- */
 const WHITE=0xf1ece0,HB=0x96503f;
 const wo={trim:WHITE,stone:0xd9d3c4,lintel:'key',grid:1,brick2:0x7a3e30,wall:HB,accent:WHITE};
 /* brick wall with sash windows given as [middle,width,y0,y1] */
 function sash(g,w,y0,y1,list,o={}){
  const h=list.map(([m,k,a,c])=>[m-k/2,m+k/2,a,c]);g.wall(0,w,y0,y1,[...h,...(o.doors||[])],HB,S.brick);
  h.forEach((q,i)=>H.window_(g,...q,{...wo,...o,seed:hash2(i*7+Math.round(w*10),o.s??1)}))
 }
 function rail(g,x0,x1,z0,z1,y,h=1.1,skip=[]){sides(g,x0,x1,z0,z1,(w,i)=>{if(skip.includes(i))return;g.box(0,w,y+h-.14,y+h,-.12,.12,WHITE,0,'');if(g.lod)return;g.box(0,w,y,y+.14,-.1,.1,WHITE,0,'');const n=Math.round(w/.42);for(let j=0;j<=n;j++){const u=j*w/n,p=j%8===0||j===n;g.box(u-(p?.16:.06),u+(p?.16:.06),y,y+(p?h+.12:h-.1),-(p?.16:.06),p?.16:.06,WHITE,0,p?'u':'tu')}})}
 function dial(g,m,y,d,r){
  const disc=(R,z,c)=>{const p=[];for(let i=0;i<20;i++)p.push([m+Math.cos(i*TAU/20)*R,y+Math.sin(i*TAU/20)*R,z]);g.poly(p,[0,0,1],c,0)};
  disc(r*1.18,d,0x8b7a52);disc(r,d+.04,0xf6f1e0);
  if(!g.lod)for(let i=0;i<12;i++){const a=i*TAU/12,s=Math.sin(a),c=Math.cos(a),k=.05*r;g.poly([[m+s*r*.74-c*k,y+c*r*.74+s*k,d+.06],[m+s*r*.74+c*k,y+c*r*.74-s*k,d+.06],[m+s*r*.92+c*k,y+c*r*.92-s*k,d+.06],[m+s*r*.92-c*k,y+c*r*.92+s*k,d+.06]],[0,0,1],0x1d1f22)}
  for(const [a,l,k] of [[TAU*10.17/12,.5,.09],[TAU/6,.8,.06]]){const s=Math.sin(a),c=Math.cos(a);g.poly([[m-c*k*r,y+s*k*r,d+.08],[m+c*k*r,y-s*k*r,d+.08],[m+s*l*r,y+c*l*r,d+.08]],[0,0,1],0x1a1d1f)}
 }
 const urn=(g,u,d,y,s,c=WHITE)=>g.lod||g.turn(u,d,[[.28*s,y],[.12*s,y+.3*s],[.34*s,y+.8*s],[.3*s,y+1*s],[.1*s,y+1.1*s],[.13*s,y+1.4*s],[0,y+1.75*s]],7,c);

 /* ---------- Independence Hall ---------- */
 function* independenceHall(g,b){
  const B=b.base,y=v=>B+v;site(g,1158.36,389.72);
  const M=[-16.8,16.25,-9.1,6.3],E=10.9;
  yield;sides(g,...M,(w,i)=>{
   const list=[],doors=[];
   if(i<2){const n=9;for(let k=0;k<n;k++){const m=w*(k+.5)/n;if(k===4){doors.push([m-1,m+1,y(.5),y(4.3)]);if(i)list.push([m,1.35,y(6.2),y(8.9)]);continue}list.push([m,1.35,y(1.6),y(4.5)],[m,1.35,y(6.2),y(8.9)])}}
   else for(const m of [w*.2,w*.8])list.push([m,1.25,y(6.2),y(8.9)]);
   sash(g,w,b.bottom,y(E),i===0?list.filter(l=>Math.abs(l[0]-w/2)>6.8):list,{doors:i===0?[]:doors,s:i});
   g.box(0,w,b.bottom,y(.8),0,.12,0xb9b2a2,S.stone,g.lod?'blr':'b');g.box(0,w,y(5.1),y(5.4),0,.12,wo.stone,0,'blr');
   if(i===1){const [a,c]=doors[0];if(!g.lod){for(const s of [a-.35,c+.35])g.box(s-.25,s+.25,y(.4),y(4.4),0,.2,WHITE);g.box(a-.8,c+.8,y(4.4),y(4.9),0,.4,WHITE);g.box(a-.2,c+.2,b.bottom,y(.45),0,.9,0xd6d0c2)}g.face(a,c,y(.5),y(3.6),-.1,0x6b4a34);glass(g,a,c,y(3.6),y(4.3),-.1,.55);
    /* marble panels between the storeys */
    if(!g.lod)for(let k=0;k<9;k++){const m=w*(k+.5)/9;g.box(m-.6,m+.6,y(9.15),y(9.7),0,.06,0xd9d3c4)}}
   H.cornice(g,0,w,y(E+.35),{cornice:WHITE,accent:WHITE,deep:.7,tall:.7,every:.55});
   if(!g.lod)for(const u of [.25,w-.25])for(let k=0;k<14;k++)g.box(u-.27+(k%2?.04:0),u+.27-(k%2?.04:0),y(.8+k*.7),y(1.42+k*.7),0,.06,0xd9d3c4)
  });
  /* gable roof with a balustraded deck between paired end chimneys */
  yield;const zc=(M[2]+M[3])/2,hz=(M[3]-M[2])/2,R=15.2;
  for(const s of [-1,1])g.poly([[M[0]-.2,y(E+.3),zc+s*(hz+.6)],[M[1]+.2,y(E+.3),zc+s*(hz+.6)],[M[1]+.2,y(R),zc+s*2.2],[M[0]-.2,y(R),zc+s*2.2]],[0,hz,s*(R-E)],0x6a5c50,S.slate);
  g.poly([[M[0],y(R),zc-2.2],[M[1],y(R),zc-2.2],[M[1],y(R),zc+2.2],[M[0],y(R),zc+2.2]],[0,1,0],0x77706a);rail(g,M[0]+2.6,M[1]-2.6,zc-2.1,zc+2.1,y(R),1.2);
  for(const [x,s] of [[M[0],-1],[M[1],1]]){g.poly([[x,y(E),zc-hz],[x,y(E),zc+hz],[x,y(R),zc+2.2],[x,y(R),zc-2.2]],[s,0,0],HB,S.brick);const p=x-s*.75;for(const z of [zc-3,zc+3]){g.box(p-.75,p+.75,y(E),y(17.4),z-1.25,z+1.25,HB,S.brick,'u');g.box(p-.85,p+.85,y(17.4),y(17.75),z-1.35,z+1.35,0xb9b2a4,0,'')}g.box(p-.6,p+.6,y(R),y(16.4),zc-2,zc+2,HB,S.brick,'u')}
  /* arcades and wings */
  yield;for(const [x0,x1,z0,z1] of [[16.3,26.2,-7.9,-4],[-27.1,-16.9,-7.6,-3.5]]){
   for(const i of [0,1])side(g,x0,x1,z0,z1,i,w=>{const n=3,p=w/n,op=[];for(let k=0;k<n;k++)op.push([k*p+.42,(k+1)*p-.42,b.bottom,y(3.6)]);g.wall(0,w,b.bottom,y(4.5),op,HB,S.brick);
    for(const [a,c] of op){const r=(c-a)/2,m=(a+c)/2,sp=3.6-r,N=g.lod?4:8;for(let j=0;j<N;j++){const t0=Math.PI*j/N,t1=Math.PI*(j+1)/N,X=t=>[m+Math.cos(t)*r,y(sp+Math.sin(t)*r)],p0=X(t0),p1=X(t1);g.poly([[...p0,0],[...p1,0],[p1[0],y(3.6),0],[p0[0],y(3.6),0]],[0,0,1],HB,S.brick);if(!g.lod)g.poly([[...p0,.05],[...p1,.05],[m+Math.cos(t1)*(r+.2),y(sp+Math.sin(t1)*(r+.2)),.05],[m+Math.cos(t0)*(r+.2),y(sp+Math.sin(t0)*(r+.2)),.05]],[0,0,1],WHITE)}
     for(const [u,s] of [[a,1],[c,-1]])g.poly([[u,b.bottom,0],[u,y(sp),0],[u,y(sp),-.5],[u,b.bottom,-.5]],[s,0,0],HB,S.brick)}
    g.box(0,w,y(4.4),y(4.7),0,.35,WHITE,0,'b')});
   const c=(z0+z1)/2;for(const s of [-1,1])g.poly([[x0,y(4.7),c+s*(z1-z0+.7)/2],[x1,y(4.7),c+s*(z1-z0+.7)/2],[x1,y(6.2),c],[x0,y(6.2),c]],[0,1.6,s*1.4],0x6a5c50,S.slate)}
  for(const [r,d] of [[[26.3,40.9,-9.9,-.1],-1],[[-42.6,-27.2,-9.4,.6],1]]){
   yield;sides(g,...r,(w,i)=>{const n=i<2?5:3,list=[];for(let k=0;k<n;k++){const m=w*(k+.5)/n;list.push([m,1.05,y(1.2),y(3.4)],[m,1.05,y(4.8),y(6.8)])}sash(g,w,b.bottom,y(7.9),list,{s:i+7});g.box(0,w,y(4),y(4.2),0,.1,wo.stone,0,'blr');H.cornice(g,0,w,y(8.2),{cornice:WHITE,accent:WHITE,deep:.5,tall:.5,every:.5})});
   g.hip(r[0]-.4,r[1]+.4,r[2]-.4,r[3]+.4,[[0,y(8.2)],[4.7,y(11.9)]],0x6a5c50,S.slate);g.box((r[0]+r[1])/2-.6,(r[0]+r[1])/2+.6,y(10),y(13),(r[2]+r[3])/2-.5,(r[2]+r[3])/2+.5,HB,S.brick,'u')}
  /* brick stair tower on the south side, with the Palladian window */
  yield;const T=[-6.4,5.85,5.4,15.8],tc=[-.27,10.6],k=(a,c,h0,h1,fn,wall=1)=>{const q=[tc[0]-a,tc[0]+a,tc[1]-c,tc[1]+c];if(wall)g.box(q[0],q[1],y(h0),y(h1),q[2],q[3],WHITE,0,'u');if(fn)sides(g,...q,fn)};
  sides(g,...T,(w,i)=>{sash(g,w,b.bottom,y(21),i===1?[]:[[w*.2,1.1,y(6.2),y(8.6)],[w*.8,1.1,y(6.2),y(8.6)],[w/2,1.2,y(16.6),y(19.4)]],{s:i+3});
   if(i===1)return;g.box(0,w,y(5.1),y(5.4),0,.12,wo.stone,0,'blr');for(const v of [10.8,15.4])H.cornice(g,0,w,y(v+.35),{cornice:WHITE,accent:WHITE,deep:.45,tall:.5,every:.5});
   if(i===0){arch(g,w/2,1.9,y(7),y(12.6),.05,{col:WHITE,seed:.55,k:.3,t:.25});for(const s of [-1,1])square(g,w/2+s*2.05,.9,y(7),y(10.2),.05,{col:WHITE,seed:.3});g.face(w/2-1,w/2+1,y(.3),y(3.6),.04,0x6b4a34);if(!g.lod){for(const s of [-1.35,1.35])column(g,w/2+s,.3,y(.3),y(3.9),.22,WHITE);pediment(g,w/2,3.6,y(3.9),.1,{col:WHITE})}}
   H.cornice(g,0,w,y(21.4),{cornice:WHITE,accent:WHITE,deep:.7,tall:.8,every:.5})});
  rail(g,T[0]+.3,T[1]-.3,T[2]+.3,T[3]-.3,y(21.4),1.2);for(const u of [T[0]+.3,T[1]-.3])for(const d of [T[2]+.3,T[3]-.3])urn(g,u,d,y(22.7),1.3);
  /* Strickland's steeple: clock stage, open belfry, cupola, spire to 168 ft 7 in */
  yield;k(4.2,4.2,21.4,29.2,w=>{dial(g,w/2,y(25.9),.06,1.45);if(!g.lod){for(const u of [.45,w-.45])g.box(u-.4,u+.4,y(21.6),y(28.3),0,.22,WHITE);pediment(g,w/2,5,y(28),.05,{col:WHITE})}g.box(-.4,w+.4,y(28.4),y(29.2),-.2,.55,WHITE,0,'b')});
  for(const a of [-1,1])for(const c of [-1,1])urn(g,tc[0]+a*3.9,tc[1]+c*3.9,y(29.2),1.4);
  g.turn(...tc,[[3.7,y(29.2)],[3.7,y(30.6)],[0,y(30.6)]],8,WHITE);g.turn(...tc,[[1.9,y(30.6)],[1.9,y(35.6)]],8,0x565c5f);
  for(let i=0;i<8;i++){const a=Math.PI/8+i*TAU/8;g.turn(tc[0]+Math.cos(a)*3.1,tc[1]+Math.sin(a)*3.1,[[.42,y(30.6)],[.34,y(34.9)],[.5,y(35.3)]],6,WHITE)}
  g.turn(...tc,[[1.1,y(31.6)],[1.05,y(32)],[.7,y(33)],[.4,y(33.5)],[0,y(33.6)]],10,0x8a6f3c);
  g.turn(...tc,[[3.3,y(35.2)],[3.9,y(35.9)],[3.9,y(36.4)],[3.1,y(36.5)],[2.9,y(37.8)],[2.1,y(39.2)],[1.9,y(39.4)],[1.9,y(42)],[2.3,y(42.3)],[2.3,y(42.6)],[1.5,y(43.2)],[.75,y(44.6)],[.4,y(47)],[.12,y(50)],[0,y(50)]],8,WHITE);
  if(!g.lod){for(let i=0;i<8;i++){const a=(i+.5)*TAU/8+Math.PI/8;const p=[tc[0]+Math.cos(a)*1.78,tc[1]+Math.sin(a)*1.78];g.turn(...p,[[.3,y(39.8)],[.3,y(41.3)],[0,y(41.7)]],6,0x2c3a42,S.glass)}g.turn(...tc,[[0,y(49.6)],[.34,y(49.95)],[0,y(50.3)]],8,0xd9b24a);g.bar([tc[0],y(50),tc[1]],[tc[0],y(51.4),tc[1]],.05,0xd9b24a);g.bar([tc[0]-.8,y(50.9),tc[1]],[tc[0]+.8,y(50.9),tc[1]],.06,0xd9b24a)}
 }

 /* ---------- Cira Centre, 2005: 437 ft ---------- */
 function* ciraCentre(g,b,t){
  const B=b.base,y=v=>B+v,TOP=133.2,L=101.4;
  yield* podium(g,b,9.5,{wall:0x9aa3a8,metal:0xc9d2d7,bay:4});site(g,-1605.9,-547.5);
  /* two opposite corners are sliced on a slant, so the plan changes as it climbs */
  const P=[[-36,-17.8],[28.4,-21.8],[41.4,-21.8],[41.4,-5],[31,18.8],[-41.8,19.2],[-41.8,-14.8]],Q=[[-12,-19.2],[28.4,-21.8],[41.4,-21.8],[41.4,-19.4],[8,19],[-41.8,19.2],[-41.8,6]];
  const G=t?new Mason.Builder(1):null;if(G)site(G,-1605.9,-547.5);
  P.forEach((p,i)=>{const j=(i+1)%P.length,p1=P[j],q=Q[i],q1=Q[j],l=Math.hypot(p1[0]-p[0],p1[1]-p[1]),k=Math.max(l,1e-3),u=[(p1[0]-p[0])/k,(p1[1]-p[1])/k],pr=v=>(v[0]-p[0])*u[0]+(v[1]-p[1])*u[1];
   const tri=(A,h)=>{const [a,c,d]=A.map((v,m)=>[v[0],h[m],v[1]]),e=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const m=[(a[0]+c[0]+d[0])/3,(a[2]+c[2]+d[2])/3];if(n[0]*m[0]+n[2]*m[1]<0)n=n.map(v=>-v);
    if(Math.hypot(...n)<.01)return;g.poly([a,c,d].map(v=>[v[0],y(v[1]),v[2]]),n,tint(i===3||i===6?0:.12),S.curtain,A.map((v,m)=>[pr(v),h[m]+L]))};
   tri([p,p1,q1],[9.5,9.5,TOP]);tri([p,q1,q],[9.5,TOP,TOP]);
   g.bar([p[0],y(9.5),p[1]],[q[0],y(TOP),q[1]],.2,0xdfe8ec);g.bar([q[0],y(TOP),q[1]],[q1[0],y(TOP),q1[1]],.25,0xdfe8ec);
   if(i===2||i===4||i===0){ /* shadow-box lights behind the glass */
    const n=[u[1],-u[0]],s=n[0]*p[0]+n[1]*p[1]>0?1:-1;
    if(G)for(let v=16;v<TOP-6;v+=7.8){const f=(v-9.5)/(TOP-9.5),a=[lerp(p[0],q[0],f),lerp(p[1],q[1],f)],c=[lerp(p1[0],q1[0],f),lerp(p1[1],q1[1],f)],w=Math.hypot(c[0]-a[0],c[1]-a[1]),m=Math.floor(w/4.6);
     for(let z=0;z<m;z++){if(hash2(z+i*9,Math.round(v))>.78)continue;const X=e=>[lerp(a[0],c[0],e)+n[0]*s*.3,lerp(a[1],c[1],e)+n[1]*s*.3],e0=(z+.36)/m,e1=(z+.64)/m,A=X(e0),D=X(e1);G.poly([[A[0],y(v),A[1]],[D[0],y(v),D[1]],[D[0],y(v+1),D[1]],[A[0],y(v+1),A[1]]],[n[0]*s,0,n[1]*s],0xffffff)}}}
  });
  yield;g.poly(Q.map(v=>[v[0],y(TOP),v[1]]),[0,1,0],0x9fb0b8);
  if(G)glow(t,G,0x3f7599,0x6a4dff,1.3)
 }

 /* ---------- Christ Church, 1744, steeple 196 ft ---------- */
 function* christChurch(g,b){
  const B=b.base,y=v=>B+v;site(g,1683.47,186.33);
  const N=[-9.45,17.05,-10.2,8.85],E=11.6,zc=(N[2]+N[3])/2,hz=(N[3]-N[2])/2;
  yield;sides(g,...N,(w,i)=>{
   g.face(0,w,b.bottom,y(E),0,HB,S.brick);g.box(0,w,b.bottom,y(.9),0,.15,0xb9b2a2,S.stone,g.lod?'blr':'b');
   if(i<2){const n=6,p=w/n;for(let k=0;k<n;k++){const m=(k+.5)*p;arch(g,m,1.35,y(1.9),y(4.9),.05,{col:WHITE,seed:hash2(k,i),k:.2,t:.14,bar:WHITE});arch(g,m,1.35,y(6.7),y(10),.05,{col:WHITE,seed:hash2(k,i+5),k:.2,t:.14,bar:WHITE})}
    if(!g.lod)for(let k=0;k<=n;k++){const u=clamp(k*p,.35,w-.35);g.box(u-.34,u+.34,y(.9),y(E-.7),0,.24,HB,S.brick,'bu');g.box(u-.4,u+.4,y(5.55),y(5.9),0,.32,WHITE)}}
   g.box(0,w,y(5.6),y(5.85),0,.16,WHITE,0,'blr');H.cornice(g,0,w,y(E+.35),{cornice:WHITE,accent:WHITE,deep:.75,tall:.85,every:.55})});
  for(const s of [-1,1])g.poly([[N[0],y(E+.3),zc+s*(hz+.1)],[N[1],y(E+.3),zc+s*(hz+.1)],[N[1],y(16.6),zc],[N[0],y(16.6),zc]],[0,hz,s*5],0x5f6266,S.slate);
  for(const [x,s] of [[N[0],-1],[N[1],1]]){g.poly([[x,y(E),zc-hz],[x,y(E),zc+hz],[x,y(16.5),zc]],[s,0,0],HB,S.brick)}
  rail(g,N[0]+.2,N[1]-.2,N[2]-.1,N[3]+.1,y(E+.4),1.15,[2,3]);for(let k=0;k<=6;k++)for(const z of [N[2]-.1,N[3]+.1])urn(g,lerp(N[0]+.2,N[1]-.2,k/6),z,y(E+1.55),1.15);
  /* chancel with its great Palladian window facing Second Street */
  yield;const C=[16.5,19.05,-5.8,4.65];sides(g,...C,(w,i)=>{if(i===3)return;g.face(0,w,b.bottom,y(E-.6),0,HB,S.brick);H.cornice(g,0,w,y(E-.3),{cornice:WHITE,accent:WHITE,deep:.6,tall:.7,every:.5});
   if(i===2){arch(g,w/2,2.7,y(2.4),y(9.4),.05,{col:WHITE,seed:.55,k:.32,t:.3,bar:WHITE});for(const s of [-1,1]){square(g,w/2+s*2.75,1.25,y(2.4),y(6.7),.05,{col:WHITE,seed:.55});if(!g.lod){for(const q of [1.85,3.75])column(g,w/2+s*q,.32,y(2.2),y(7.3),.2,WHITE);g.box(w/2+s*2.8-1.25,w/2+s*2.8+1.25,y(7.3),y(7.8),0,.55,WHITE)}}}});
  g.poly([[C[0],y(E-.3),C[2]-.4],[C[0],y(E-.3),C[3]+.4],[C[1]+.4,y(E-.3),C[3]+.4],[C[1]+.4,y(E-.3),C[2]-.4]],[0,1,0],0x5f6266);
  side(g,...N,2,w=>{if(g.lod)return;const p=w/2;g.poly([[.2,y(E+.4),.3],[w-.2,y(E+.4),.3],[p,y(17),.3]],[0,0,1],HB,S.brick);for(const s of [-1,1])g.poly([[p+s*(p+.2),y(E+.3),.6],[p,y(17.3),.6],[p,y(16.6),.6],[p+s*(p-1),y(E+.3),.6]],[0,0,1],WHITE);dial(g,p,y(13.9),.35,.85)});
  /* brick tower, white stages, octagon and spire */
  yield;const T=[-19.2,-9.4,-4.95,4.95],tc=[-14.3,0];
  sides(g,...T,(w,i)=>{g.face(0,w,b.bottom,y(24.5),0,HB,S.brick);if(i===2)return void H.cornice(g,0,w,y(24.9),{cornice:WHITE,accent:WHITE,deep:.7,tall:.8,every:.5});
   if(i===3){g.face(w/2-1.1,w/2+1.1,y(.2),y(3.6),.05,0x6b2a26);if(!g.lod){for(const s of [-1.5,1.5])column(g,w/2+s,.3,y(.2),y(4),.24,WHITE);pediment(g,w/2,4,y(4),.1,{col:WHITE})}}else arch(g,w/2,1.5,y(1.8),y(4.9),.05,{col:WHITE,seed:.3,k:.2,t:.15,bar:WHITE});
   arch(g,w/2,1.7,y(7),y(10.8),.05,{col:WHITE,seed:.55,k:.24,t:.18,bar:WHITE});arch(g,w/2,1.7,y(13.6),y(17),.05,{col:WHITE,seed:.2,k:.24,t:.18,bar:WHITE});arch(g,w/2,2,y(19.4),y(23),.05,{col:WHITE,seed:.1,k:.26,t:.2,bar:0x3a4a44});
   for(const v of [5.7,12.1,18.2])g.box(0,w,y(v),y(v+.4),0,.3,WHITE,0,g.lod?'blr':'b');if(!g.lod)for(const u of [.4,w-.4])g.box(u-.4,u+.4,b.bottom,y(24),0,.2,HB,S.brick,'bu');H.cornice(g,0,w,y(24.9),{cornice:WHITE,accent:WHITE,deep:.7,tall:.8,every:.5})});
  g.poly([[T[0],y(24.7),T[2]],[T[1],y(24.7),T[2]],[T[1],y(24.7),T[3]],[T[0],y(24.7),T[3]]],[0,1,0],0x8b8d8c);
  rail(g,T[0]+.2,T[1]-.2,T[2]+.2,T[3]-.2,y(24.9),1.2);for(const u of [T[0]+.2,T[1]-.2])for(const d of [T[2]+.2,T[3]-.2])urn(g,u,d,y(26.2),1.6);
  yield;g.box(tc[0]-3.6,tc[0]+3.6,y(24.7),y(33.6),-3.6,3.6,WHITE,0,'u');
  sides(g,tc[0]-3.6,tc[0]+3.6,-3.6,3.6,w=>{arch(g,w/2,2.1,y(26.6),y(31.6),.05,{col:WHITE,seed:.12,k:.28,t:.22,bar:0x3a4a44});if(!g.lod){for(let v=26.9;v<30.4;v+=.42)g.box(w/2-1,w/2+1,y(v),y(v+.12),.05,.18,0x6f7f78);for(const u of [.5,1.35,w-1.35,w-.5])g.box(u-.26,u+.26,y(25.4),y(32.4),0,.22,WHITE)}g.box(-.4,w+.4,y(32.6),y(33.6),-.2,.5,WHITE,0,'b')});
  for(const a of [-1,1])for(const c of [-1,1])urn(g,tc[0]+a*3.5,c*3.5,y(33.6),1.5);
  g.turn(...tc,[[3.2,y(33.6)],[3.2,y(34.4)],[2.7,y(34.5)],[2.7,y(39.6)],[3.2,y(40)],[3.2,y(40.5)],[2.6,y(40.6)],[2.5,y(41.6)],[1.75,y(45)],[1.05,y(50)],[.42,y(56)],[.1,y(58.6)],[0,y(58.6)]],8,WHITE);
  if(!g.lod){for(let i=0;i<8;i++){const a=i*TAU/8+Math.PI/4,p=[tc[0]+Math.cos(a)*2.3,Math.sin(a)*2.3];g.turn(...p,[[.42,y(35)],[.42,y(37.9)],[0,y(38.7)]],8,0x33443e,S.glass)}g.turn(...tc,[[0,y(57.7)],[.42,y(58.2)],[0,y(58.7)]],8,0xd9b24a);g.bar([tc[0],y(58),0],[tc[0],y(60),0],.05,0xd9b24a);g.bar([tc[0]-.9,y(59.2),0],[tc[0]+.9,y(59.2),0],.07,0xd9b24a)}
 }
 Object.assign(Landmarks,{artMuseum,comcastCenter,comcastTech,twoLiberty,mellon,psfs,independenceHall,ciraCentre,christChurch});
 Object.assign(Landmarks.BY_ID,{275370:'artMuseum',915:'comcastCenter',9745:'comcastTech',283136:'twoLiberty',493251:'mellon',20583:'psfs',119829:'independenceHall',399348:'ciraCentre',421536:'christChurch'})
})();
