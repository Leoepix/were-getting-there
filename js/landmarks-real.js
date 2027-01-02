/* Landmarks at their documented size. City Hall follows the survey outline and
   the 1901 measured description; One Liberty follows its survey outline,
   published height and floor count. See SOURCES.md for what is estimated. */
'use strict';
const Landmarks=(()=>{
 const S=FINISH,A=.1755,CA=Math.cos(A),SA=Math.sin(A);
 const MARBLE=0xbfb9aa,GRANITE=0x9b9a97,PALE=0xcdc8ba,SLATE=0x4d5a68,IRON=0xaeb0ac,GLASS=0x26323b,LEAD=0x6f777c;
 /* a frame whose u and d run along the building's own sides */
 const site=(g,x,z)=>g.frame(x,z,CA,SA,-SA,CA);
 const glass=(g,u0,u1,y0,y1,d,s)=>g.face(u0,u1,y0,y1,d,GLASS,S.glass,[[s,0],[s,0],[s,1],[s,1]]);
 function arch(g,m,w,y0,y1,d,o){ /* round-headed window with a projecting surround */
  const r=w/2,sp=y1-r,s=o.seed,n=o.t>.24?10:6,k=o.k??.28,t=o.t??.22;
  if(g.lod){const P=[[m-r,y0,d],[m+r,y0,d]];for(let i=0;i<=4;i++)P.push([m+Math.cos(Math.PI*i/4)*r,sp+Math.sin(Math.PI*i/4)*r,d]);return g.poly(P,[0,0,1],GLASS,S.glass,P.map(q=>[s,(q[1]-y0)/(y1-y0)]))}
  glass(g,m-r,m+r,y0,sp,d,s);
  for(let i=0;i<n;i++){
   const a=Math.PI*i/n,b=Math.PI*(i+1)/n,P=(q,t,z)=>[m+Math.cos(t)*q,sp+Math.sin(t)*q,z];
   g.poly([[m,sp,d],P(r,a,d),P(r,b,d)],[0,0,1],GLASS,S.glass,[[s,.8],[s,.9],[s,.9]]);
   g.poly([P(r,a,d+t),P(r+k,a,d+t),P(r+k,b,d+t),P(r,b,d+t)],[0,0,1],o.col);
   g.poly([P(r,a,d),P(r,b,d),P(r,b,d+t),P(r,a,d+t)],[-Math.cos((a+b)/2),-Math.sin((a+b)/2),0],o.col);
   g.poly([P(r+k,a,d),P(r+k,b,d),P(r+k,b,d+t),P(r+k,a,d+t)],[Math.cos((a+b)/2),Math.sin((a+b)/2),0],o.col)
  }
  for(const s of [-1,1])g.box(m+s*(r+k/2)-k/2,m+s*(r+k/2)+k/2,y0,sp,d,d+t,o.col);
  g.box(m-.2,m+.2,y1-.08,y1+k+.18,d,d+t+.14,o.col);
  g.box(m-.05,m+.05,y0,sp,d,d+.06,o.bar??0x59605e);g.box(m-r,m+r,lerp(y0,sp,.55)-.05,lerp(y0,sp,.55)+.05,d,d+.06,o.bar??0x59605e);
  g.box(m-r-k-.1,m+r+k+.1,y0-.25,y0,d,d+t+.12,o.col)
 }
 function square(g,m,w,y0,y1,d,o){
  const r=w/2,k=.24,t=.2;glass(g,m-r,m+r,y0,y1,d,o.seed);if(g.lod)return;
  g.box(m-r-k,m-r,y0,y1,d,d+t,o.col);g.box(m+r,m+r+k,y0,y1,d,d+t,o.col);g.box(m-r-k,m+r+k,y1,y1+.3,d,d+t+.06,o.col);g.box(m-r-k-.06,m+r+k+.06,y0-.22,y0,d,d+t+.1,o.col);
  g.box(m-.04,m+.04,y0,y1,d,d+.06,0x59605e)
 }
 function pediment(g,m,w,y,d,o,round){
  if(g.lod&&w<6)return;
  const r=w/2,t=.5;g.box(m-r,m+r,y,y+.24,d,d+t,o.col);
  if(round){const n=6,h=w*.24;for(let i=0;i<n;i++){const p=t=>[m-r+w*t,y+.24+h*Math.sin(Math.PI*t)],a=p(i/n),b=p((i+1)/n);g.poly([[a[0],y+.24,d+t-.15],[b[0],y+.24,d+t-.15],[...b,d+t-.15],[...a,d+t-.15]],[0,0,1],o.col);g.poly([[...a,d],[...b,d],[...b,d+t],[...a,d+t]],[a[1]-b[1],b[0]-a[0],0],o.col)}}
  else{const h=w*.3;g.poly([[m-r,y+.24,d+t-.12],[m+r,y+.24,d+t-.12],[m,y+.24+h,d+t-.12]],[0,0,1],o.col);
   for(const s of [-1,1])g.poly([[m+s*r,y+.24,d],[m,y+.3+h,d],[m,y+.3+h,d+t],[m+s*r,y+.24,d+t]],[s*h,r,0],o.col)}
 }
 function column(g,u,d,y0,y1,r,col){
  const h=y1-y0;if(g.lod)return g.face(u-r,u+r,y0,y1,d+r,col);
  g.box(u-r*1.35,u+r*1.35,y0,y0+h*.06,d-r*1.2,d+r*1.35,col,0,'bu');
  g.turn(u,d,[[r*1.1,y0+h*.06],[r*.88,y1-h*.12],[r*1.3,y1-h*.03]],6,col);
  g.box(u-r*1.4,u+r*1.4,y1-h*.03,y1,d-r*1.2,d+r*1.4,col,0,'b')
 }
 function belt(g,w,y,h,out,col,brackets){
  if(g.lod)return g.box(0,w,y+h*.4,y+h,0,out*.8,col,0,'blr');
  g.box(0,w,y,y+h*.45,0,out*.45,col);g.box(-out*.6,w+out*.6,y+h*.45,y+h*.75,0,out*.8,col);g.box(-out*.75,w+out*.75,y+h*.75,y+h,0,out,col);
  if(brackets){const n=Math.max(1,Math.round(w/1.25));for(let i=0;i<=n;i++){const u=lerp(.12,w-.12,i/n);g.box(u-.13,u+.13,y+h*.02,y+h*.5,0,out*.72,col,0,'bu')}}
 }
 /* the four storeys of City Hall on one length of outline */
 const LV=[0,5.6,15.8,26.6,33.4];
 function storeys(g,w,b,o){
  const y=v=>b+v,court=o.court;
  g.face(0,w,o.bottom,y(LV[1]),0,GRANITE,S.stone);g.face(0,w,y(LV[1]),y(LV[4]),0,MARBLE,S.stone);
  g.box(0,w,o.bottom,y(1.3),0,.3,GRANITE,S.stone,'bu');
  belt(g,w,y(LV[1])-.6,.9,.45,PALE);belt(g,w,y(LV[2])-.9,1.3,.65,PALE,1);belt(g,w,y(LV[3])-1,1.4,.75,PALE,1);belt(g,w,y(LV[4])-1.1,1.6,1.15,PALE,1);
  if(w<1.7){if(w>.9&&!court)for(const [a,c] of [[1,2],[2,3]])g.box(w/2-.35,w/2+.35,y(LV[a])+.4,y(LV[c])-.9,0,.16,PALE);return}
  const n=Math.max(1,Math.round(w/(court?4.6:4.1))),p=w/n;
  for(let i=0;i<n;i++){
   const m=(i+.5)*p,s=k=>hash2(i*7+k,o.seed),ww=Math.min(1.75,p*.46);
   if(o.skip&&o.skip(m,ww))continue;
   square(g,m,ww,y(1.75),y(4.3),.03,{col:GRANITE,seed:s(1)});
   arch(g,m,ww,y(6.9),y(11.6),.03,{col:PALE,seed:s(2)});
   if(p>2.6)square(g,m,ww*.86,y(12.75),y(14.4),.03,{col:PALE,seed:s(3)});
   square(g,m,ww,y(17.2),y(21.6),.03,{col:PALE,seed:s(4)});pediment(g,m,ww+1,y(21.95),.03,{col:PALE},i%2);
   if(p>2.6)square(g,m,ww*.8,y(23.6),y(25.1),.03,{col:PALE,seed:s(5)});
   arch(g,m,ww*.86,y(28.1),y(31.7),.03,{col:PALE,seed:s(6),k:.2})
  }
  if(court){for(let i=0;i<=n;i++){const u=clamp(i*p,.35,w-.35);for(const [a,c] of [[1,2],[2,3],[3,4]])g.box(u-.32,u+.32,y(LV[a])+.3,y(LV[c])-1,0,.2,PALE,0,'bu')}return}
  for(let i=0;i<=n;i++){
   const pair=i>0&&i<n&&p>3?[-.42,.42]:[0],u=clamp(i*p,.42,w-.42);
   if(o.skip&&o.skip(u,.2))continue;
   for(const q of pair)for(const [a,c,r] of [[1,2,.33],[2,3,.31]]){column(g,u+q,.3,y(LV[a])+.3,y(LV[c])-.9,r,PALE)}
   g.box(u-(pair.length>1?.8:.36),u+(pair.length>1?.8:.36),y(LV[3])+.4,y(LV[4])-1.1,0,.3,PALE,0,'bu')
  }
 }
 /* attic storey and slate mansard over one block, u/d are its extents */
 function crown(g,u0,u1,d0,d1,b,o){
  const y=v=>b+v,at=o.attic,top=LV[4]+.4+at,f=g.f;
  g.hip(u0,u1,d0,d1,[[0,y(LV[4])],[0,y(top)]],MARBLE,S.stone,LEAD);
  const sides=[[u0,d1,1,0,0,1,u1-u0],[u0,d0,1,0,0,-1,u1-u0],[u1,d0,0,1,1,0,d1-d0],[u0,d0,0,1,-1,0,d1-d0]];
  const h=o.top-top,prof=o.steep?[[.5,0],[1.1,h*.22],[1.7,h*.5],[2.1,h*.8],[2.2,h]]:[[.4,0],[1.6,h*.55],[2.6,h]];
  const lift=i=>prof.map(([a,c])=>[a*(o.k??1),y(top+c)]);
  g.hip(u0,u1,d0,d1,lift(),SLATE,S.slate,LEAD);
  sides.forEach(([u,d,a,c,e,k,w],si)=>{
   if(o.hide?.includes(si))return;
   const O=[f[0]+u*f[2]+d*f[4],f[1]+u*f[3]+d*f[5]];
   g.frame(O[0],O[1],a*f[2]+c*f[4],a*f[3]+c*f[5],e*f[2]+k*f[4],e*f[3]+k*f[5]);
   belt(g,w,y(top)-.7,1.1,.8,PALE,1);
   const n=Math.max(1,Math.round(w/(o.bay??4.6))),p=w/n;
   if(at>2)for(let i=0;i<n;i++){square(g,(i+.5)*p,1.3,y(LV[4]+1.1),y(top-1.2),.03,{col:PALE,seed:hash2(i,si+3)});for(const q of [i*p+.45,(i+1)*p-.45])g.box(q-.3,q+.3,y(LV[4]+.4),y(top-.7),0,.22,PALE,0,'bu')}
   const dn=o.dorm??n,dp=w/dn;
   for(let i=0;i<dn;i++){
    const m=(i+.5)*dp,big=o.big&&dn%2&&i===(dn-1)/2,W=big?3.6:1.7,H=big?h*.62:Math.min(3.6,h*.62),y0=y(top+.35);
    g.box(m-W/2-.35,m+W/2+.35,y0,y0+H,-3,-.15,PALE,0,'bu');
    if(big){arch(g,m,W*.6,y0+.6,y0+H-.5,-.12,{col:PALE,seed:.55,k:.35,t:.3});for(const s of [-1,1])column(g,m+s*(W/2+.05),.1,y0,y0+H,.26,PALE)}
    else arch(g,m,W*.58,y0+.5,y0+H-.35,-.12,{col:PALE,seed:hash2(i+9,si),k:.2});
    pediment(g,m,W+1.1,y0+H,-.35,{col:PALE},!big);
    g.box(m-W/2-.4,m+W/2+.4,y0+H,y0+H+.3,-3,-.3,PALE,0,'bu');
    if(big)for(const s of [-1,1])figure(g,m+s*(W/2+.9),-.1,y0,3.2,PALE)
   }
   g.frame(...f)
  });
  if(o.steep&&!g.lod){ /* iron cresting along the flat top */
   const i=2.2*(o.k??1),a=u0+i,c=u1-i,p=d0+i,q=d1-i,yy=y(o.top);
   const crest=(P,Q)=>{const l=Math.hypot(Q[0]-P[0],Q[1]-P[1]),n=Math.max(2,Math.round(l/1.1));g.bar([P[0],yy+.75,P[1]],[Q[0],yy+.75,Q[1]],.05,0x3a4247);for(let j=0;j<=n;j++){const u=lerp(P[0],Q[0],j/n),d=lerp(P[1],Q[1],j/n);g.turn(u,d,[[.06,yy],[.05,yy+.85],[.14,yy+1.05],[0,yy+1.35]],4,0x3a4247)}};
   crest([a,p],[c,p]);crest([c,p],[c,q]);crest([c,q],[a,q]);crest([a,q],[a,p])
  }
 }
 function figure(g,u,d,y,h,col){ /* a robed statue, simplified */
  if(g.lod&&h<5)return;
  g.box(u-.17*h,u+.17*h,y,y+.08*h,d-.15*h,d+.15*h,col,0,'u');
  g.turn(u,d,[[.15*h,y+.08*h],[.12*h,y+.35*h],[.09*h,y+.55*h],[.14*h,y+.74*h],[.05*h,y+.82*h]],7,col,0,{sd:.8});
  g.turn(u,d,[[.03*h,y+.81*h],[.075*h,y+.89*h],[.06*h,y+.96*h],[0,y+h]],7,col);
  g.bar([u+.12*h,y+.72*h,d],[u+.2*h,y+.5*h,d+.09*h],.035*h,col);g.bar([u-.12*h,y+.72*h,d],[u-.17*h,y+.48*h,d+.05*h],.035*h,col)
 }
 function eagle(g,u,d,y,s){ /* 12-foot wingspan */
  const c=0x7f8a80;g.turn(u,d,[[.35*s,y],[.5*s,y+.9*s],[.3*s,y+1.7*s],[.22*s,y+2*s],[0,y+2.3*s]],7,c);
  g.bar([u,y+2.05*s,d],[u,y+1.95*s,d+.5*s],.08*s,0xb79a4a);
  for(const k of [-1,1])g.poly([[u+k*.3*s,y+1.6*s,d],[u+k*1.1*s,y+2.5*s,d],[u+k*1.85*s,y+1.9*s,d],[u+k*1.3*s,y+.7*s,d],[u+k*.4*s,y+.4*s,d]],[0,0,1],c),
   g.poly([[u+k*.3*s,y+1.6*s,d],[u+k*1.1*s,y+2.5*s,d],[u+k*1.85*s,y+1.9*s,d],[u+k*1.3*s,y+.7*s,d],[u+k*.4*s,y+.4*s,d]],[0,0,-1],c)
 }
 function penn(g,u,d,y){ /* 37 ft of William Penn, facing the northeast corner of his own street plan */
  const c=0x6f7d74,h=11.28,Y=v=>y+v*h;
  for(const k of [-1,1])g.turn(u+k*.62,d,[[.5,Y(0)],[.42,Y(.06)],[.36,Y(.2)],[.45,Y(.3)]],8,c);
  g.turn(u,d,[[1.5,Y(.2)],[1.35,Y(.4)],[1.05,Y(.56)],[1.35,Y(.7)],[1.2,Y(.78)],[.45,Y(.815)]],12,c,0,{sd:.8});
  g.turn(u,d,[[.42,Y(.81)],[.62,Y(.86)],[.62,Y(.9)],[.55,Y(.93)]],10,c);
  g.turn(u,d,[[.75,Y(.79)],[.85,Y(.84)],[.78,Y(.92)]],10,c,0,{from:5,to:10});
  g.turn(u,d,[[1.35,Y(.925)],[1.38,Y(.94)],[.66,Y(.945)],[.6,Y(1)],[0,Y(1)]],14,c);g.turn(u,d,[[.6,Y(.924)],[1.35,Y(.925)]],14,c);
  g.bar([u+1.2,Y(.74),d],[u+1.75,Y(.6),d+.7],.3,c);g.bar([u+1.75,Y(.6),d+.7],[u+1.95,Y(.62),d+1.75],.24,c);
  g.bar([u-1.2,Y(.74),d],[u-1.6,Y(.55),d+.2],.3,c);g.bar([u-1.6,Y(.55),d+.2],[u-1.1,Y(.5),d+1.1],.24,c);
  g.box(u-1.55,u-.65,Y(.38),Y(.52),d+1.12,d+1.2,0x87958a,0,'')
 }
 function clock(g,m,y,d,r){

  const disc=(R,z,col,k)=>{const n=32,pts=[];for(let i=0;i<n;i++){const a=i*TAU/n;pts.push([m+Math.cos(a)*R,y+Math.sin(a)*R,z])}g.poly(pts,[0,0,1],col,k,pts.map(()=>[.55,.3]))};
  disc(r+.75,d+.1,PALE,0);disc(r+.28,d+.22,0x565d5c,0);disc(r,d+.3,0xf3ecd2,0);
  if(!g.lod)for(let i=0;i<60;i++){const a=i*TAU/60,q=i%5?.08:.17,p=i%5?r-.35:r-1.05,s=Math.sin(a),c=Math.cos(a);g.poly([[m+s*p-c*q,y+c*p+s*q,d+.33],[m+s*p+c*q,y+c*p-s*q,d+.33],[m+s*(r-.12)+c*q,y+c*(r-.12)-s*q,d+.33],[m+s*(r-.12)-c*q,y+c*(r-.12)+s*q,d+.33]],[0,0,1],0x23282a)}
  const hand=(a,l,q)=>{const s=Math.sin(a),c=Math.cos(a);g.poly([[m-s*.6-c*q,y-c*.6+s*q,d+.38],[m-s*.6+c*q,y-c*.6-s*q,d+.38],[m+s*l,y+c*l,d+.38]],[0,0,1],0x1a1d1f)};
  hand(TAU*(10+10/60)/12,2.75,.32);hand(TAU*10/60,3.55,.2)
 }

 const TC=[-1.75,-38.3],HALF=13.7;                 /* tower centre and half width, 90 ft square */
 function* tower(g,b){
  const [cu,cd]=TC,y=v=>b+v,f=g.f;
  const faces=(half,fn)=>{for(const [a,c,e,k] of [[1,0,0,1],[-1,0,0,-1],[0,-1,1,0],[0,1,-1,0]]){
   const u=cu-a*half+e*half,d=cd-c*half+k*half,O=[f[0]+u*f[2]+d*f[4],f[1]+u*f[3]+d*f[5]];
   g.frame(O[0],O[1],a*f[2]+c*f[4],a*f[3]+c*f[5],e*f[2]+k*f[4],e*f[3]+k*f[5]);fn(half*2);g.frame(...f)}};
  const block=(h,a,c,col=MARBLE,k=S.stone)=>g.hip(cu-h,cu+h,cd-h,cd+h,[[0,y(a)],[0,y(c)]],col,k,PALE);
  /* shaft in three diminishing stages */
  block(HALF,33,47);faces(HALF,w=>{belt(g,w,y(45.4),1.8,1.1,PALE,1);for(const i of [0,1,2]){arch(g,w*(i+.5)/3,2.5,y(36),y(43.2),.05,{col:PALE,seed:.3+i*.11,k:.4,t:.35})}for(const u of [.9,w/3,w*2/3,w-.9])g.box(u-.75,u+.75,y(33),y(45.4),0,.45,PALE,S.stone,'bu')});
  yield;const h2=12.7;block(h2,47,68.5);
  faces(h2,w=>{for(const i of [0,1,2]){const m=w*(i+.5)/3;arch(g,m,2.3,y(49.5),y(56),.05,{col:PALE,seed:.21+i*.07,k:.36,t:.3});square(g,m,2.1,y(59),y(64.6),.05,{col:PALE,seed:.4+i*.09});pediment(g,m,3.4,y(65),.05,{col:PALE},i!==1)}
   for(const u of [.8,w/3,w*2/3,w-.8])g.box(u-.7,u+.7,y(47),y(66.8),0,.4,PALE,S.stone,'bu');belt(g,w,y(57),1,.6,PALE);belt(g,w,y(66.8),1.9,1.15,PALE,1)});
  /* the tall colonnaded belfry stage */
  yield;const h3=11.8;block(h3,68.5,92);
  faces(h3,w=>{
   g.box(0,w,y(68.5),y(71),0,.7,PALE,S.stone,'bu');
   arch(g,w/2,5.2,y(72),y(87),.05,{col:PALE,seed:.12,k:.6,t:.5});
   for(const s of [-1,1]){arch(g,w/2+s*7.2,1.9,y(72.4),y(84),.05,{col:PALE,seed:.37,k:.35,t:.3});
    for(const q of [4.1,5.2,9.2,10.5])column(g,w/2+s*q,.75,y(71),y(88.4),.5,PALE)}
   for(let i=0;i<5;i++)g.box(w/2-2.5,w/2+2.5,y(72.5+i*2.3),y(72.7+i*2.3),.05,.16,0x59605e);
   belt(g,w,y(88.4),3.6,1.7,PALE,1)});
  /* balcony at 296 ft, then the last marble to 337 ft */
  g.box(cu-h3-1.9,cu+h3+1.9,y(90.2),y(90.7),cd-h3-1.9,cd+h3+1.9,PALE,0,'');
  faces(h3+1.75,w=>{for(let u=.2;u<w;u+=.9)g.box(u-.09,u+.09,y(90.7),y(91.7),-.2,0,PALE,0,'u');g.box(0,w,y(91.7),y(91.95),-.3,.08,PALE,0,'')});
  yield;const h4=10.9;block(h4,90.7,102.7);
  faces(h4,w=>{for(let i=0;i<5;i++)arch(g,w*(i+.5)/5,1.9,y(93),y(98.6),.05,{col:PALE,seed:.2+i*.06,k:.3,t:.25});for(let i=0;i<=5;i++)g.box(clamp(w*i/5,.5,w-.5)-.45,clamp(w*i/5,.5,w-.5)+.45,y(91),y(100.4),0,.4,PALE,0,'bu');belt(g,w,y(100.4),2.3,1.4,PALE,1)});
  /* clock storey, 67 ft 8 in: chamfered square with corner columns */
  yield;const h5=9.3,cut=3.1,yc=110.3,oct=(h,c)=>[[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
  const loop=(h,c,a,e,col,h1=h,c1=c)=>{const p=oct(h,c),q=oct(h1,c1);p.forEach((v,i)=>{const w=p[(i+1)%8],V=q[i],X=q[(i+1)%8],m=[(v[0]+w[0])/2,(v[1]+w[1])/2],l=Math.hypot(...m);g.poly([[cu+v[0],y(a),cd+v[1]],[cu+w[0],y(a),cd+w[1]],[cu+X[0],y(e),cd+X[1]],[cu+V[0],y(e),cd+V[1]]],[m[0]/l,Math.abs(e-a)<.01?1:(h-h1)/(e-a),m[1]/l],col)});};
  const slab=(h,c,a,e,col)=>{loop(h,c,a,e,col);for(const [yy,n] of [[a,-1],[e,1]])g.poly(oct(h,c).map(v=>[cu+v[0],y(yy),cd+v[1]]),[0,n,0],col)};
  slab(h5+.9,cut+.2,102.7,104.3,IRON);loop(h5,cut,104.3,121,IRON);slab(h5+.5,cut,117.4,118.1,IRON);slab(h5+1.1,cut+.2,120.6,121.6,IRON);slab(h5+1.6,cut+.3,121.6,122.4,IRON);
  faces(h5,w=>{
   clock(g,w/2,y(yc),.12,3.96);
   for(const s of [-1,1]){column(g,w/2+s*5.35,.55,y(104.3),y(117.4),.42,IRON);column(g,w/2+s*6.35,.2,y(104.3),y(117.4),.36,IRON)}
   g.box(w/2-3,w/2+3,y(104.6),y(105.6),0,.3,IRON);
   pediment(g,w/2,9.6,y(118.1),.2,{col:IRON},1);
   eagle(g,w/2,1.2,y(122.4),1)});
  for(const [a,c] of [[1,1],[1,-1],[-1,1],[-1,-1]]){ /* corner groups, about 24 ft tall */
   const q=h5-1.1;figure(g,cu+a*q,cd+c*q,y(122.4),7.2,0x8a958c);figure(g,cu+a*(q+.4),cd+c*(q-1.9*c*c)-0,y(122.4),3.4,0x8a958c);
   g.turn(cu+a*(h5-1.05),cd+c*(h5-1.05),[[.9,y(104.3)],[.8,y(105.2)],[.7,y(116.6)],[1,y(117.4)]],10,IRON)
  }
  yield;/* painted iron dome to 510 ft, ribbed, with its lantern and deck */
  const D=[[8.6,122.4],[8.6,124.4],[8,125],[7.7,128],[7.1,131.5],[6.2,135],[5.1,138.4],[4.2,141],[4.6,141.4],[4.6,142.2]];
  g.turn(cu,cd,D.map(([r,h])=>[r,y(h)]),8,IRON);
  for(let i=0;i<8;i++){const a=Math.PI/8+i*TAU/8;for(let j=2;j<7;j++){const [r,h]=D[j],[s,k]=D[j+1];g.bar([cu+Math.cos(a)*r,y(h),cd+Math.sin(a)*r],[cu+Math.cos(a)*s,y(k),cd+Math.sin(a)*s],.24,PALE)}
   const m=a+Math.PI/8,r=7.35;g.turn(cu+Math.cos(m)*r*.93,cd+Math.sin(m)*r*.93,[[.95,y(127)],[.95,y(129.6)],[1.15,y(129.8)],[0,y(131.4)]],6,PALE);
   g.turn(cu+Math.cos(m)*6*.93,cd+Math.sin(m)*6*.93,[[.6,y(133)],[.6,y(134.7)],[0,y(135.8)]],6,PALE)}
  g.turn(cu,cd,[[3.5,142.2],[3.3,148.4],[3.9,148.9],[4.3,149.3],[4.3,149.8],[0,149.8]].map(([r,h])=>[r,y(h)]),16,IRON);
  for(let i=0;i<8;i++){const a=i*TAU/8,p=[cu+Math.cos(a)*3.6,cd+Math.sin(a)*3.6];g.turn(...p,[[.3,y(142.2)],[.26,y(148.2)],[.4,y(148.6)]],6,PALE)}
  for(let i=0;i<16;i++){const a=i*TAU/16,b=a+TAU/16,P=(t,h)=>[cu+Math.cos(t)*4.2,y(h),cd+Math.sin(t)*4.2];g.bar(P(a,149.8),P(a,151),.04,0x3a4247);g.bar(P(a,151),P(b,151),.05,0x3a4247);g.bar(P(a,150.4),P(b,150.4),.03,0x3a4247)}
  g.turn(cu,cd,[[2.7,149.8],[2.5,152.6],[2.9,153],[2.2,154],[1.7,155.5],[0,155.5]].map(([r,h])=>[r,y(h)]),12,IRON);
  penn(g,cu,cd,y(155.5))
 }

 /* arched ways through the middle of each side, 18 by 30 ft in the 1901 text */
 const WAY=2.75,WAYH=9.1,MID={'0,-1':1,'0,1':2.7,'1,-1':2.2,'1,1':1.45};
 let top=null; /* the foot of City Hall's tower, once it has been built: rooms-downtown.js */
 function* cityHall(g,b,t){
  const base=b.base,O=[1,-3],oc=v=>[(v[0]-O[0])*CA+(v[1]-O[1])*SA,-(v[0]-O[0])*SA+(v[1]-O[1])*CA];
  for(const [ri,ring] of b.rings.entries()){
   if(ring.length<5)continue;
   const open=ri===0?b.fronts:ring.map(()=>1),es=Rowhomes.edges(ring,open,[]),court=ri>0;
   for(const [i,e] of es.entries()){
    const n=court?[-e.n[0],-e.n[1]]:e.n,ln=[n[0]*CA+n[1]*SA,-n[0]*SA+n[1]*CA],A_=oc(e.a),B_=oc(e.b);
    yield;g.frame(e.a[0],e.a[1],e.u[0],e.u[1],n[0],n[1]);
    /* where the archway crosses this wall */
    let cut=null;
    if(ring.length>50){const k=Math.abs(ln[1])>.8?0:1,mid=(A_[1-k]+B_[1-k])/2,c=MID[[k,Math.sign(mid)]],far=k||mid<-14||mid>30;
     if(far&&Math.min(A_[k],B_[k])<c-WAY*.2&&Math.max(A_[k],B_[k])>c+WAY*.2||far&&(Math.abs(A_[k]-c)<WAY||Math.abs(B_[k]-c)<WAY)){
      const s=(q)=>(q-A_[k])/(B_[k]-A_[k])*e.w,p=clamp(Math.min(s(c-WAY),s(c+WAY)),0,e.w),q=clamp(Math.max(s(c-WAY),s(c+WAY)),0,e.w);if(q-p>.1)cut=[p,q,s(c)]}}
    const o={bottom:b.bottom,court:court,seed:i*3+ri};
    if(!cut)storeys(g,e.w,base,o);
    else{
     const [p,q,c]=cut,y=base,f=[...g.f];
     const part=(a,z)=>{if(z-a<.05)return;const at=g.at(a,0);g.frame(at[0],at[1],...f.slice(2));storeys(g,z-a,base,o);g.frame(...f)};
     part(0,p);part(q,e.w);
     /* wall over the arch */
     const w=q-p,r=WAY,sp=y+WAYH-r,n=12;g.face(p,q,y+WAYH,y+LV[4],0,MARBLE,S.stone);
     for(let j=0;j<n;j++){const a=lerp(p,q,j/n),z=lerp(p,q,(j+1)/n),h=u=>sp+Math.sqrt(Math.max(0,r*r-(u-c)**2));g.poly([[a,h(a),0],[z,h(z),0],[z,y+WAYH,0],[a,y+WAYH,0]],[0,0,1],MARBLE,S.stone);
      const k=1+.7/r,P=u=>[c+(u-c)*k,sp+(h(u)-sp)*k];g.poly([[a,h(a),.5],[z,h(z),.5],[...P(z),.5],[...P(a),.5]],[0,0,1],PALE);g.poly([[a,h(a),0],[z,h(z),0],[z,h(z),.5],[a,h(a),.5]],[c-(a+z)/2,-1,0],PALE);g.poly([[...P(a),0],[...P(z),0],[...P(z),.5],[...P(a),.5]],[(a+z)/2-c,1,0],PALE)}
     belt(g,w,y+LV[2]-.9,1.3,.65,PALE,1);belt(g,w,y+LV[3]-1,1.4,.75,PALE,1);belt(g,w,y+LV[4]-1.1,1.6,1.15,PALE,1);
     if(w>4){for(const [a,z] of [[17.2,21.6],[28.1,31.7]])arch(g,c,2.4,y+a,y+z+1,.04,{col:PALE,seed:.55,k:.35,t:.3});g.box(c-.45,c+.45,y+WAYH-.1,y+WAYH+1.3,0,.8,PALE);
      for(const s of [-1,1])figure(g,c+s*1.7,.45,y+10.2,3.6,PALE)}
    }
   }
  }
  /* the archways themselves, with their colliders */
  site(g,O[0],O[1]);const y=base;
  const passage=(k,c,side)=>{const [p0,q0]=span(k,c,side);const P=(s,h,l)=>k?[l,h,c+s]:[c+s,h,l],r=WAY,sp=y+WAYH-r;
   for(const s of [-1,1]){const [p,q]=span(k,c+s*(r-.02),side);g.poly([P(s*r,b.bottom,p),P(s*r,sp,p),P(s*r,sp,q),P(s*r,b.bottom,q)],k?[0,0,-s]:[-s,0,0],0xc3bfb2,S.stone);
    for(let l=p+2;l<q-1;l+=4.2){const w=[l-.4,l+.4],d=.22;const x0=s*r-(s>0?d:0),x1=s*r+(s>0?0:d);k?g.box(w[0],w[1],b.bottom,sp,c+Math.min(x0,x1),c+Math.max(x0,x1),PALE,0,'u'):g.box(c+Math.min(x0,x1),c+Math.max(x0,x1),b.bottom,sp,w[0],w[1],PALE,0,'u')}
    const a=g.at(...(k?[p,c+s*(r+.07)]:[c+s*(r+.07),p])),z=g.at(...(k?[q,c+s*(r+.07)]:[c+s*(r+.07),q]));if(t)wall(t,a,z,b.bottom,b.top)}
   for(let i=0;i<10;i++){const a=Math.PI*i/10,z=Math.PI*(i+1)/10,X=t=>[Math.cos(t)*r,sp+Math.sin(t)*r],m=(a+z)/2,[pa,qa]=span(k,c+Math.cos(a)*(r-.02),side),[pz,qz]=span(k,c+Math.cos(z)*(r-.02),side);g.poly([P(...X(a),pa),P(...X(z),pz),P(...X(z),qz),P(...X(a),qa)],k?[0,-Math.sin(m),-Math.cos(m)]:[-Math.cos(m),-Math.sin(m),0],0xd3cfc2)}
   for(let l=p0+6;l<q0-3;l+=9){const [u,h,d]=P(0,y+WAYH-2.1,l);g.bar([u,h,d],[u,y+WAYH,d],.03,0x2b2f31);g.turn(u,d,[[.12,h-.55],[.26,h-.1],[0,h+.1]],8,0xffe2a0,S.glass)}
  };
  const span=(k,c,side)=>{ /* how deep the building is along this axis */
   const hits=[];for(const ring of b.rings)if(ring.length>50)ring.forEach((v,i)=>{const a=oc(v),z=oc(ring[(i+1)%ring.length]);if((a[k]-c)*(z[k]-c)<0)hits.push(lerp(a[1-k],z[1-k],(c-a[k])/(z[k]-a[k])))});
   const s=hits.filter(v=>v*side>0).sort((a,z)=>a*side-z*side);return [s[0],s[s.length-1]].sort((a,z)=>a-z)};
  const ways=[[0,-1],[0,1],[1,-1],[1,1]].map(([k,s])=>{const c=MID[[k,s]],v=span(k,c,s);passage(k,c,s);return [k,c,...v]});
  /* open the survey colliders where an archway passes through */
  if(t)for(const o of t.colO.slice()){
   if(o.fid!==b.fid)continue;const m=oc([o.x,o.z]);
   for(const [k,c,p,q] of ways){
    if(m[1-k]<p-1||m[1-k]>q+1)continue;
    const ux=o.c,uz=-o.s,l=[ux*CA+uz*SA,-ux*SA+uz*CA],a=m[k]-l[k]*o.w,z=m[k]+l[k]*o.w,lo=Math.min(a,z),hi=Math.max(a,z);
    if(hi<c-WAY||lo>c+WAY)continue;
    rmCol(o);t.colO.splice(t.colO.indexOf(o),1);
    const pt=v=>{const s=Math.abs(l[k])<1e-3?0:(v-m[k])/l[k];return [o.x+ux*s,o.z+uz*s]};
    if(lo<c-WAY-.1)wall(t,pt(lo),pt(c-WAY),o.y0,o.y1);if(hi>c+WAY+.1)wall(t,pt(c+WAY),pt(hi),o.y0,o.y1);break
   }
  }
  /* flat roofs behind the parapets */
  {const f=g.f;g.world();const v=b.rings.filter(r=>r.length>4).map(r=>r.map(p=>new T3.Vector2(...p))),flat=v.flat();for(const q of T3.ShapeUtils.triangulateShape(v[0],v.slice(1)))g.poly(q.map(i=>[flat[i].x,y+LV[4]+.3,flat[i].y]),[0,1,0],LEAD);g.frame(...f)}
  /* long roofs over the ranges */
  const low={attic:.3,top:39.2,bay:4.6};
  for(const [a,c,p,q] of [[-52,-31,-60.6,-39],[29.5,50,-61.5,-39],[-50,-29.5,49.5,66.8],[31,51,49.5,66],[-64,-36,-47,-27],[45.5,63.2,-49,-28.6],[-63,-46,34,54],[47.8,63.6,32.5,52.5]]){yield;crown(g,a,c,p,q,y,low)}
  const wing={attic:1.4,top:42.5,bay:4.3};
  for(const [a,c,p,q] of [[-31,-15,-67.4,-37.5],[14.2,29.3,-67.9,-38],[-29.3,-13.2,25,69],[15.8,30.8,24,68.6],[-66.4,-35.5,-26.6,-11],[35,66.2,-25.6,-12.8],[-66,-35,17.6,33.5],[35,66.6,16,32]]){yield;crown(g,a,c,p,q,y,wing)}
  const corner={attic:4.1,top:49.1,steep:1,k:1.5,bay:4.6,dorm:3,big:1};
  for(const [a,c,p,q] of [[-68.6,-52.5,-64.6,-48.5],[50.8,67.2,-66,-49.8],[-65.6,-49.9,53.8,69.8],[51.8,68.4,52.6,68.9]]){yield;crown(g,a,c,p,q,y,corner)}
  const mid={attic:5.9,top:61.8,steep:1,k:2,bay:4.5,dorm:3,big:1};
  for(const [a,c,p,q] of [[-14.2,13.4,-72.8,-53.2],[-12.6,15,48,73.4],[-70.8,-45,-10.5,16],[45,72.6,-11.4,15]]){yield;crown(g,a,c,p,q,y,mid)}
  top={x:O[0]+TC[0]*CA-TC[1]*SA,y,z:O[1]+TC[0]*SA+TC[1]*CA};yield* tower(g,y)
 }
 function wall(t,a,b,y0,y1){const w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.05)return;const o=addCol((a[0]+b[0])/2,(a[1]+b[1])/2,w/2,.065,Math.atan2(a[1]-b[1],b[0]-a[0]),'tower');o.y0=y0;o.y1=y1;t.colO.push(o)}

 /* ---------- One Liberty Place, 1987: 945 ft, 61 floors ---------- */
 function* oneLiberty(g,b){
  const base=b.base,y=v=>base+v,FL=3.9;
  const STONE=[1,.5,.5],ALL=[0,.5,.5];const tint=k=>new T3.Color(k,k,k);
  site(g,-385,-10);
  const cu=-3,cd=-9.4,H=25.1;
  const skin=(u0,u1,y0,y1,d,strip)=>g.face(u0,u1,y0,y1,d,tint(strip),S.curtain,[[u0,y0-base],[u1,y0-base],[u1,y1-base],[u0,y1-base]]);
  const f=g.f,faces=(half,fn)=>{for(const [a,c,e,k] of [[1,0,0,1],[-1,0,0,-1],[0,-1,1,0],[0,1,-1,0]]){const u=cu+e*half,d=cd+k*half,O=[f[0]+u*f[2]+d*f[4],f[1]+u*f[3]+d*f[5]];g.frame(O[0],O[1],a*f[2]+c*f[4],a*f[3]+c*f[5],e*f[2]+k*f[4],e*f[3]+k*f[5]);fn();g.frame(...f)}};
  /* retail podium on the survey outline */
  g.world();
  for(const e of Rowhomes.edges(b.rings[0],b.fronts,[])){
   Rowhomes.put(g,e);const h=19.4;g.face(0,e.w,b.bottom,y(h),0,0xb9b3aa,S.stone);
   if(e.w>3&&e.f){const n=Math.max(1,Math.round(e.w/6)),p=e.w/n;
    for(let i=0;i<n;i++){const m=(i+.5)*p,w=p*.38;glass(g,m-w,m+w,y(.5),y(5.4),.03,.55);g.box(m-w-.1,m+w+.1,y(5.4),y(6),0,.5,0x4d5a66);g.box(m-.05,m+.05,y(.5),y(5.4),.03,.12,0x40474d);for(const q of [7.6,12.9]){g.face(m-w,m+w,y(q),y(q+3.8),.03,tint(0),S.curtain);g.box(m-w-.15,m+w+.15,y(q-.3),y(q),0,.25,0x8e97a0)}g.box(i*p,i*p+.55,b.bottom,y(18),0,.35,0xa7a29a,S.stone,'bu')}
    g.box(0,e.w,y(18),y(19.4),0,.4,0x8e97a0,0,'b')}
  }
  const v=b.rings[0].map(p=>new T3.Vector2(...p));g.world();for(const q of T3.ShapeUtils.triangulateShape(v,[]))g.poly(q.map(i=>[v[i].x,y(19.4),v[i].y]),[0,1,0],0x8b8d8c);
  g.frame(...f);
  /* shaft: a square with two steps cut from every corner, which grow near the top */
  const n1=4.2,n2=7.6,out=2.1,TOPS=[150,169,186];
  faces(0,()=>{
   const half=H,c=half-n2;
   skin(-c,c,y(19.4),y(TOPS[2]),half,1);                                  /* banded face … */
   for(const [a,z] of [[-10.4,-6.6],[-3.2,3.2],[6.6,10.4]])skin(a,z,y(24),y(TOPS[2]),half+.12,0); /* … with clear glass strips */
   for(const a of [-c,-10.6,-6.4,-3.4,3.4,6.4,10.6,c])g.box(a-.2,a+.2,y(19.4),y(TOPS[2]),half,half+.42,0x8798a8);
   for(const s of [-1,1]){
    const q=(a,z,h,d)=>skin(Math.min(a*s,z*s),Math.max(a*s,z*s),y(19.4),y(h),d,.75);
    q(c,half-n1,TOPS[1],half-out);q(half-n1,half-out*2,TOPS[0],half-out*2);
    /* returns of the steps */
    for(const [u,d0,d1,h] of [[c,c,half,TOPS[2]],[half-n1,half-out*2,half-out,TOPS[1]],[half-out*2,half-n1-.0,half-out*2,TOPS[0]]])if(d1>d0)g.poly([[s*u,y(19.4),d0],[s*u,y(19.4),d1],[s*u,y(h),d1],[s*u,y(h),d0]],[s,0,0],tint(.75),S.curtain);
    g.box(Math.min(s*c,s*(half-n1)),Math.max(s*c,s*(half-n1)),y(TOPS[1]-1.2),y(TOPS[1]),half-out-.1,half-out+.35,0x8798a8,0,'');
    g.box(Math.min(s*(half-n1),s*(half-out*2)),Math.max(s*(half-n1),s*(half-out*2)),y(TOPS[0]-1.2),y(TOPS[0]),half-out*2-.1,half-out*2+.35,0x8798a8,0,'')
   }
  });
  for(const [h,k,yy] of [[H-out*2,H-out*2,TOPS[0]],[H-n1,H-out,TOPS[1]],[H-out,H-n1,TOPS[1]],[H-n2,H,TOPS[2]-.02],[H,H-n2,TOPS[2]-.02]])g.poly([[cu-h,y(yy),cd-k],[cu+h,y(yy),cd-k],[cu+h,y(yy),cd+k],[cu-h,y(yy),cd+k]],[0,1,0],0x5f7890);
  /* four gabled setbacks: crossed roofs, each narrower and taller than the last */
  const G=[[H,17.5,184,203.5],[21.2,14.6,184,217],[16.6,11.6,198,229.5],[11.6,8.4,212,240.5]];
  faces(0,()=>{
   for(const [i,[d,w,e,a]] of G.entries()){
    const y0=i?e-6:e,steep=(a-e)/w,Y=u=>e+(w-Math.abs(u))*steep,q=0,strips=[[-w,-w*.62,1],[-w*.62,-w*.22,.0],[-w*.22,0,.55],[0,w*.22,.55],[w*.22,w*.62,.0],[w*.62,w,1]];
    for(const [p,z,s] of strips)g.poly([[p,y(y0),d],[z,y(y0),d],[z,y(Y(z)),d],[p,y(Y(p)),d]],[0,0,1],tint(s),S.curtain,[[p,y0],[z,y0],[z,Y(z)],[p,Y(p)]]);
    for(const s of [-1,1]){
     g.poly([[s*w,y(y0),q],[s*w,y(y0),d],[s*w,y(e),d],[s*w,y(e),q]],[s,0,0],tint(.4),S.curtain);
     g.poly([[s*w,y(e),0],[s*w,y(e),d],[0,y(a),d],[0,y(a),0]],[s*(a-e),w,0],0x5f7890);
     /* bright metal chevrons along the gable */
     const k=.62;g.poly([[s*(w+.15),y(e),d+.45],[0,y(a+.5),d+.45],[0,y(a-1.5),d+.45],[s*(w-.7),y(e-.3),d+.45]],[0,0,1],0xb9c6d1);
     g.poly([[s*(w+.15),y(e),d],[0,y(a+.5),d],[0,y(a+.5),d+.45],[s*(w+.15),y(e),d+.45]],[s*(a-e),w,0],0xb9c6d1);
     for(const m of [.34,.62]){const h=t=>lerp(e,a,1-m)-2*t;if(h(0)-3>y0)g.poly([[s*w*m,y(e+(a-e)*(1-m)-3.4),d+.2],[0,y(a-3.4-(a-e)*0-m*3),d+.2],[0,y(a-4.3-m*3),d+.2],[s*w*m,y(e+(a-e)*(1-m)-4.3),d+.2]],[0,0,1],0x8fa3b5)}
    }
   }
  });
  /* 146 ft spire */
  g.turn(cu,cd,[[7.6,y(232)],[5.1,y(243)],[3.4,y(252)],[2.1,y(262)],[1.1,y(273)],[.42,y(274)],[.16,y(288)],[0,y(288)]],4,0x9fb2c2);
  for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;for(const [r,h,s,k] of [[7.7,232,5.2,243],[5.2,243,3.5,252],[3.5,252,2.2,262],[2.2,262,1.2,273]])g.bar([cu+Math.cos(a)*r,y(h),cd+Math.sin(a)*r],[cu+Math.cos(a)*s,y(k),cd+Math.sin(a)*s],.16,0xd9e2ea)}
  g.turn(cu,cd,[[.3,y(286.8)],[.3,y(287.4)],[0,y(287.6)]],6,0xff5a4a);
  yield
 }
 const BY_ID={492450:'cityHall',316763:'oneLiberty'};
 return {cityHall,oneLiberty,BY_ID,get top(){return top},parts:{glass,arch,square,pediment,column,belt,crown,figure,eagle,clock,wall}}
})();
