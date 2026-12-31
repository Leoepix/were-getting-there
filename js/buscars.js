/* SEPTA's buses at real size. The outside is the game's own bus art (FLEET.bus in js/fleet.js, an XDE40) laid over a body
   with real lengths: the windows and doors are cut out of it, so you look through them. The inside is built here.
   x is right, y up from the road, -z the way it faces, z=0 the rear axle of the front body (of the tail: the hinge, z backwards).
   Turning: steer(+) and bend(+) are to the left, as rotation.y is. roll(d) is how far it moved since the last call. */
'use strict';
const BusCars=(()=>{
 const T=T3,LOW=.36,HIGH=.77,HW=1.295,R=.5,PX=121.8,PY=117;
 /* Lengths over the bumpers, axles and widths: New Flyer's sheets (see SOURCES.md). kf, kr fit the art's overhangs to the length.
    Doors stand where the art has them. steps: where the raised rear floor begins. */
 const SPEC={
  F40:{L:12.5,W:2.59,H:3.2,floor:LOW,front:2.32,back:2.98,axle:7.2,kf:1,kr:1,steps:-1.5,num:[3000,3744]},
  F60:{L:18.54,W:2.59,H:3.2,floor:LOW,front:2.32,back:1.15,axle:5.8,kf:1,kr:1,steps:null,joint:1.8,num:[7300,7484]},
  E40:{L:12.5,W:2.59,H:3.3,floor:LOW,front:2.2,back:2.86,axle:7.44,kf:.94,kr:.955,steps:-1.55,num:[800,837]}
 };
 for(const k in SPEC){
  const s=SPEC[k];s.front+=s.axle;s.seatFloor=HIGH;
  s.doors=[{z:-(s.axle+(1398.5-1252)/PX*s.kf),w:157/PX*s.kf,front:true},{z:-(655.5-375)/PX,w:157/PX}];
  if(k==='F60'){const a=7.44-s.joint;s.tail={L:a+2.98,axle:a,steps:a-1.62,gap:.65}}
  const fz=-(s.axle+1.78*s.kf),rd=s.doors[1],end=s.joint??1.95,side=-(s.axle-2.5);
  // Where there is room to stand: [x0,x1,z0,z1].
  s.zones=[[-.12,1.02,fz,-(s.axle+.62)],[-.6,.6,-(s.axle+.7),side],[-.33,.33,side-.1,end],[-.33,1.02,rd.z-rd.w/2+.08,rd.z+rd.w/2-.08],
   ...s.doors.map(d=>[.9,HW+.02,d.z-d.w/2+.2,d.z+d.w/2-.2])];
  if(s.tail)s.zones.push([-.55,.55,.9,end]);
  s.aisle={x0:-.33,x1:.33,z0:fz,z1:end}
 }
 const TZ=[[-.55,.55,-.1,.95],[-.33,.33,.8,SPEC.F60.tail.axle+1.95]];
 const inside=(Z,x,z)=>Z.some(q=>x>=q[0]&&x<=q[1]&&z>=q[2]&&z<=q[3]);
 const height=(z,st)=>st===null||z<st?LOW:z<st+.3?(LOW+HIGH)/2:HIGH;
 /** Height of the floor above the road (bus not kneeling), or null where nobody can stand. */
 const floorAt=(k,x,z)=>inside(SPEC[k].zones,x,z)?height(z,SPEC[k].steps):null;
 const floorTail=(k,x,z)=>SPEC[k].tail&&inside(TZ,x,z)?height(z,SPEC[k].tail.steps):null;

 /* ---- pieces of the art ----
    Sides are measured on a 2000 x 1000 picture of the sheet, front, back and door on the full 2048 x 1024. */
 const S=(x,y)=>[x/2000,1-y/1000],A=(x,y)=>[x/2048,1-y/1024],WHITE=S(880,290),ROOF=S(880,47),BLACK=S(770,160);
 class Art{
  constructor(){this.p=[];this.n=[];this.t=[];this.i=[]}
  /* four corners, turned to face `out`; ns: their own normals */
  face(P,uv,out,ns){
   const k=this.p.length/3,[a,b,c,d]=P,u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];
   let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1,f=n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0;n=n.map(q=>q/l*(f?-1:1));
   P.forEach((q,i)=>{this.p.push(...q);this.n.push(...ns?ns[i]:n);this.t.push(...Array.isArray(uv[0])?uv[i]:uv)});
   this.i.push(...f?[k,k+2,k+1,k,k+3,k+2]:[k,k+1,k+2,k,k+2,k+3])
  }
  get size(){return this.i.length}
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.t,2));g.setIndex(this.i);g.userData.shared=true;return g}
 }
 const share=g=>{const q=g.geo();q.userData.shared=true;return q};
 // Windows on the art: [left, right, top, bottom], right side and left side.
 const WIN={r:[[172,343,101,206],[370,556,101,206],[788,980,107,221],[1005,1171,107,221],[1195,1316,102,221]],l:[[77,215,101,223],[232,355,101,223],[374,545,104,223],[568,762,104,223],[825,965,104,223],[988,1177,104,209],[1201,1382,104,209]]};
 const DOORS=[[577,734],[1320,1477]],SMEAR={r:[[100,158]],l:[[1388,1446]]};
 // The front edge of a side leans back towards the roof.
 const edge=y=>y>226?1497:y>100?1477+(y-100)/126*20:1462+(y-40)/60*15;
 const zEdge=(s,y)=>-(s.axle+(edge(y)-1252)/PX*s.kf),yOf=py=>(382-py)/PY;
 const wide=y=>y<2.8?HW:lerp(HW,1.13,Math.min(1,(y-2.795)/.125));
 const uniq=a=>[...new Set(a)].sort((x,y)=>x-y);
 /* What is where along a side: spans [zA,zB,pA,pB] of the art for the roof band, the windows and the panels below. */
 function plan(kind,tail,sd){
  const s=SPEC[kind],ax=s.axle,r=sd>0;
  if(kind!=='F60'){
   const back=[0,s.kr*333/PX,375,42],mid=[-ax,0,1252,375],head=['F',-ax,1480,1252];
   if(r)return {all:[head,mid,back]};
   return {all:[['F',-ax,75,298],[-ax,0,298,1178],[0,s.kr*333/PX,1178,1509]]}
  }
  const t=s.tail,g=t.gap,e=s.joint-g,a=t.axle,w=12.2*10;
  if(!tail){
   if(r){const cut=-3.32,up=[[-ax,-ax+.95,1252,1184],[-ax+.95,cut,992,784],[cut,-.02,784,366]];
    return {top:[['F',-ax,1480,1252],[-ax,-.02,1252,366],[-.02,e,366,330]],win:[['F',-ax,1480,1252],...up,[-.02,e,366,160]],low:[['F',-ax,1480,1252],[-ax,-ax+.66,1252,1172],[-ax+.66,cut,1000,784],[cut,.66,784,295],[.66,e,295,246]]}}
   const k=-ax+3.1,end=[k,e,298+3.1*PX,970];
   return {top:[['F',-ax,75,298],[-ax,e,298,1100]],win:[['F',-ax,75,298],[-ax,k,298,298+3.1*PX],end],low:[['F',-ax,75,298],[-ax,-1,298,900],[-1,e,1178-w,1178+(e)*w]]}
  }
  const f=a-g,z0=g,zb=a+2.73;
  if(r)return {top:[[z0,zb,375+f*PX,42]],win:[[z0,a-1.6,985+(f-1.6-1.66)*PX,785],[a-1.6,zb,570,42]],low:[[z0,a-1.6,1190,786],[a-1.6,zb,570,42]]};
  return {top:[[z0,zb,1178-f*w,1509]],win:[[z0,zb,1178-f*w,1509]],low:[[z0,zb,1178-f*w,1509]]}
 }
 const inner=(g,sd,zA,zB,y0,y1,st)=>{const x=sd*(HW-.06);if(y1-y0>.01&&zB-zA>.01)g.quad([x,y0,zA],[x,y0,zB],[x,y1,zB],[x,y1,zA],'#d9dbd8',-.9)};
 /* One side, onto o.shell and o.glass, with its inner wall on o.g. lod: no holes, painted wheels. */
 function side(o,kind,tail,sd,axles){
  const s=SPEC[kind],P=plan(kind,tail,sd),r=sd>0,dy=r?0:436,wins=r?WIN.r:WIN.l,sm=(r?SMEAR.r:SMEAR.l)[0],{shell,glass,g,lod}=o,out=[sd,0,0];
  const rows=[['top',40,55],['top',55,100],['win',100,226],['low',226,lod?382:345]];
  rows.forEach(([key,y0,y1],row)=>{
   for(let [zA,zB,pA,pB] of P[key]||P.all){
    const nose=zA==='F';if(nose)zA=zEdge(s,226);
    const at=p=>zA+(p-pA)/(pB-pA)*(zB-zA),inside=p=>p>Math.min(pA,pB)+.5&&p<Math.max(pA,pB)-.5;
    let cut=[pA,pB];
    if(row===1)cut.push(...sm.filter(inside));
    if(r)cut.push(...DOORS.flat().filter(q=>row>1&&inside(q)));
    if(row===2&&!lod)cut.push(...wins.flatMap(q=>[q[0],q[1]]).filter(inside));
    const wheels=row===3&&!lod?axles.filter(a=>a>=zA-.01&&a<=zB+.01):[];
    // Around a wheel the panel is cut by place, not by picture.
    const inv=z=>pA+(z-zA)/(zB-zA)*(pB-pA);for(const a of wheels)for(const e of[-.62,.62])if(a+e>zA&&a+e<zB)cut.push(inv(a+e));
    cut=uniq(cut);if(pB<pA)cut.reverse();
    for(let i=1;i<cut.length;i++){
     const a=cut[i-1],b=cut[i],m=(a+b)/2,first=nose&&i===1,door=r&&row>1&&DOORS.some(d=>m>d[0]&&m<d[1]),w=wheels.find(q=>at(m)>q-.62&&at(m)<q+.62);
     const X=(p,y)=>[sd*wide(yOf(y)),yOf(y),first&&p===a?zEdge(s,y):at(p)],U=(p,y)=>S(row===1&&m>sm[0]&&m<sm[1]?sm[0]:first&&p===a?(r?edge(y):1557-edge(y)):p,y+dy);
     const quad=(t,u,v)=>t.face([X(a,v),X(b,v),X(b,u),X(a,u)],[U(a,v),U(b,v),U(b,u),U(a,u)],out);
     if(door){if(row===3){quad(shell,337,345)}continue}
     if(w!==undefined){
      const za=at(a),zb=at(b),N=lod?1:8,c=q=>Math.PI*(1-q/N),Uz=(z,y)=>S(clamp(z<=za?a:z>=zb?b:inv(z),Math.min(a,b),Math.max(a,b)),382-y*PY+dy),a0=z=>clamp(z,za,zb);
      // From the arch outwards to the edge of the panel.
      const y1=yOf(226),yb=yOf(345),rim=[],box=[];
      for(let q=0;q<=N;q++){const t=-.33+(Math.PI+.66)*q/N,x=-Math.cos(t),y=Math.sin(t);rim.push([a0(w+x*.568),Math.max(yb,.5+y*.568)]);const k=Math.min(.62/Math.max(.001,Math.abs(x)),y>0?(y1-.5)/y:9);box.push([a0(w+x*k),clamp(.5+y*k,yb,y1)])}
      // corners of the panel that the rays miss
      for(let q=1;q<=N;q++){const A0=box[q-1],B0=box[q],f=(z,y)=>[sd*HW,y,z],t=[rim[q-1],A0,B0,rim[q]];shell.face(t.map(v=>f(...v)),t.map(v=>Uz(...v)),out);
       if(A0[1]<y1-.001&&B0[1]>=y1-.001||A0[1]>=y1-.001&&B0[1]<y1-.001){const k=[A0[1]<y1-.001?A0[0]:B0[0],y1],t2=[A0,k,B0,B0];shell.face(t2.map(v=>f(...v)),t2.map(v=>Uz(...v)),out,t2.map(()=>out))}}
      if(g)inner(g,sd,za,zb,1.17,y1);continue
     }
     const h=row===2&&!lod&&wins.find(q=>m>q[0]&&m<q[1]);
     if(h){if(h[2]>y0)quad(shell,y0,h[2]);quad(glass,h[2],h[3]);quad(shell,h[3],y1);inner(g,sd,at(a),at(b),yOf(y1),yOf(h[3]));if(o.lit)o.lit.push([sd,at(a),at(b),yOf(h[3]),yOf(h[2])]);continue}
     quad(shell,y0,y1);
     if(g&&row===2)inner(g,sd,at(a),at(b),yOf(y1),yOf(y0));if(g&&row===3)inner(g,sd,at(a),at(b),LOW,yOf(y0));
     // The cove under the roof stops short of the curved front.
     if(g&&row===1){const za=first?at(a)+.22:at(a);g.quad([sd*(HW-.06),2.41,za],[sd*(HW-.06),2.41,at(b)],[sd*.86,2.7,at(b)],[sd*.86,2.7,za],'#e7e8e4',.25)}
    }
   }
  })
 }
 const COL=[-1,-.97,-.913,-.78,-.59,-.3,0,.243,.35,.51,.71,.78,.832,.93,.97,1],COL1=[-1,-.913,-.59,.243,.35,.51,.71,.832,1];
 const nose=(s,u,y)=>zEdge(s,382-y*PY)-.2*Math.pow(1-Math.pow(Math.abs(u),3),.55)-(y<.61?.1*(1-Math.pow(u,8)):0);
 const stern=(z,u,y)=>z+.1*Math.pow(1-Math.pow(Math.abs(u),5),.6)+(y<.61?.13*(1-Math.pow(u,12)):0);
 function ends(o,s,zb,front,back){
  const cols=o.lod?COL1:COL;
  const grid=(rows,zf,uv,dir,glass)=>{
   for(let j=1;j<rows.length;j++)for(let i=1;i<cols.length;i++){
    const y=[rows[j-1],rows[j-1],rows[j],rows[j]],u=[cols[i-1],cols[i],cols[i],cols[i-1]],m=[(cols[i-1]+cols[i])/2,(rows[j]+rows[j-1])/2];
    const P=u.map((q,k)=>[q*wide(y[k]),y[k],zf(q,y[k])]),N=u.map((q,k)=>{const e=.02,d=(zf(clamp(q+e,-1,1),y[k])-zf(clamp(q-e,-1,1),y[k]))/(HW*2*e);const l=Math.hypot(1,d);return [-d*dir/l,0,dir/l]});
    (glass&&glass(...m)?o.glass:o.shell).face(P,u.map((q,k)=>uv(q,y[k],...m)),[0,0,dir],N)
   }
  };
  if(front){
   const fy=y=>368-y*PY,cx=u=>1798-u*149;
   // The painted number and destination are wiped out by stretching the picture beside them: ours go on top.
   grid([.215,.6,.62,1.04,1.215,1.316,...o.lod?[]:[2.375],2.41,2.735,2.8,2.915],(u,y)=>nose(s,u,y),(u,y,mu,my)=>{let x=cx(u),v=fy(y);if(my>1.04&&my<1.215){if(mu>.51&&mu<.832)x=1722;if(mu>-.913&&mu<-.59)x=1886}if(my>2.41&&my<2.735)x=mu>0?Math.min(x,1682):Math.max(x,1916);return A(x,v)},-1,o.lod?null:(u,y)=>Math.abs(u)<.93&&y>1.316&&y<2.375)
  }
  if(back)grid([.256,.6,.62,2.11,2.265,...o.lod?[]:[2.41],2.42,2.79,2.8,2.88],(u,y)=>stern(zb,u,y),(u,y,mu,my)=>{let x=1765.5+u*150,v=765-y*PY;if(my>2.11&&my<2.265&&mu>.35&&mu<.71)x=1819;if(my>2.41&&my<2.79&&mu>.243&&mu<.71)x=1806;return A(x,v)},1);
  return cols
 }
 function roof(o,cols,zf,zb){
  for(let i=1;i<cols.length;i++){const a=cols[i-1],b=cols[i],w=1.13,y=2.918;o.shell.face([[a*w,y,zf(a)],[b*w,y,zf(b)],[b*w,y,zb(b)],[a*w,y,zb(a)]],ROOF,[0,1,0])}
 }
 // Roof equipment: the picture of its side, a plain top.
 function pod(o,z0,z1,h,w,px=[1015,540,8,40],plain){
  const y=2.91,e=Math.min(.28,(z1-z0)/4),k=.97,d=o.shell;
  for(const sd of[-1,1])d.face([[sd*w,y,z0],[sd*w,y,z1],[sd*w*k,y+h,z1-e],[sd*w*k,y+h,z0+e]],plain?WHITE:[S(px[0]-6,px[3]),S(px[1]+6,px[3]),S(px[1]+22,px[2]+4),S(px[0]-22,px[2]+4)],[sd,.1,0]);
  d.face([[-w*k,y+h,z0+e],[w*k,y+h,z0+e],[w*k,y+h,z1-e],[-w*k,y+h,z1-e]],ROOF,[0,1,0]);
  d.face([[-w,y,z0],[w,y,z0],[w*k,y+h,z0+e],[-w*k,y+h,z0+e]],ROOF,[0,.3,-1]);d.face([[-w,y,z1],[w,y,z1],[w*k,y+h,z1-e],[-w*k,y+h,z1-e]],ROOF,[0,.3,1])
 }
 function tops(o,kind,tail){
  if(tail){const a=SPEC.F60.tail.axle;pod(o,a-.6,a+1.2,.1,.7,0,1);pod(o,a+1.7,a+2.5,.22,.95,0,1);pod(o,a-4.2,a-1.6,.2,.95,0,1);return}
  if(kind==='F60'){pod(o,-6.9,-6,.12,.8,0,1);pod(o,-5.2,-1.35,.27,.98);return}
  const s=SPEC[kind],z=p=>-(p-375)/877*s.axle;pod(o,z(1440),z(1310),.1,.8,0,1);pod(o,.1,1.3,.07,.6,0,1);
  if(kind==='F40'){pod(o,z(1015),z(540),.27,.98);pod(o,2.1,2.5,.18,.95,0,1)}
  else{pod(o,-5.6,-3.1,.24,.95);pod(o,-2.75,-.3,.16,.8,0,1);pod(o,1.5,2.5,.12,.8,0,1)}
 }
 /* ---- inside ---- */
 const BLUE='#24508f',NAVY='#1c3c6e',YEL='#e5b721',GREY='#5b6066';
 function chair(g,x,y,z,ry,n=1){
  const q=new T.Matrix4().makeRotationY(ry).setPosition(x,y,z);g.base=q;const w=n*.45;
  g.box(0,.42,0,w,.07,.43,BLUE,{glow:-.35});g.box(0,.76,.23,w,.62,.06,BLUE,{rx:.12,glow:-.35});g.box(0,.72,.262,w-.02,.6,.02,'#9da2a6',{rx:.12});g.box(0,.2,.02,.1,.4,.3,'#6d7276');
  for(let i=0;i<n;i++)g.box((i-(n-1)/2)*.45,.8,.195,.34,.42,.02,NAVY,{rx:.12,glow:-.35});if(ry===0)g.box(0,1.09,.29,w-.08,.03,.03,YEL);g.base=null
 }
 const seat=(L,g,x,y,z,ry,n)=>{chair(g,x,y,z,ry,n);for(let i=0;i<n;i++){const e=(i-(n-1)/2)*.45;L.push({x:x+e*Math.cos(ry),y,z:z-e*Math.sin(ry),ry})}};
 function room(g,L,z0,z1,st,axles,plan){
  const w=2*(HW-.06),mid=(z0+z1)/2,lo=st??z1;
  // The floor leaves room for the wheels; steps in front of the raised part.
  const slab=(a,b,y)=>{const e=[a,b];for(const q of axles)for(const k of[-.62,.62])if(q+k>a&&q+k<b)e.push(q+k);e.sort((p,q)=>p-q);for(let i=1;i<e.length;i++){const m=(e[i]+e[i-1])/2,n=axles.some(q=>Math.abs(q-m)<.62);g.box(0,y-.02,m,n?1.36:w,.04,e[i]-e[i-1],'#4b4f54',{glow:-.4})}};
  slab(z0,lo,LOW);
  if(st!==null){slab(st,st+.3,(LOW+HIGH)/2);slab(st+.3,z1,HIGH);for(const [z,y] of[[st,(LOW+HIGH)/2],[st+.3,HIGH]]){g.quad([-w/2,y-.21,z],[w/2,y-.21,z],[w/2,y,z],[-w/2,y,z],'#5d6267');g.box(0,y+.002,z+.03,w,.008,.06,YEL)}}
  g.box(0,2.72,mid,1.76,.03,z1-z0,'#eceeea',{glow:.3});for(const x of[-.8,.8])g.box(x,2.685,mid,.14,.03,z1-z0-.5,'#fff8e6',{glow:1.5});
  for(const a of axles)for(const e of[-1,1]){const p=e*.68,q=e*(HW-.06),y=1.17,c='#8a8f94';g.quad([p,LOW,a-.62],[p,LOW,a+.62],[p,y,a+.62],[p,y,a-.62],c,.05);g.quad([p,y,a-.62],[p,y,a+.62],[q,y,a+.62],[q,y,a-.62],c,.05);for(const k of[-.62,.62])g.quad([p,LOW,a+k],[q,LOW,a+k],[q,y,a+k],[p,y,a+k],c,.05)}
  for(const e of[-1,1]){g.box(e*.42,2.36,mid,.032,.032,z1-z0-1.4,YEL)}
  for(const [x,y,z,ry,n] of plan)seat(L,g,x,y,z,ry,n)
 }
 const post=(g,x,z,y=LOW)=>g.add('cyl6',x,(y+2.7)/2,z,.018,2.7-y,.018,YEL);
 function cabin(g,L,kind){
  const s=SPEC[kind],ax=s.axle,zf=-(ax+1.85*s.kf),end=kind==='F60'?s.joint-.65:2.52,rd=s.doors[1],d0=rd.z-rd.w/2,d1=rd.z+rd.w/2,P=[],mx=.81;
  for(const e of[-1,1]){P.push([e*.98,LOW,-(ax-1.55),-e*Math.PI/2,3]);let z=-(ax-2.75);const stop=e>0?d0-.25:s.steps!==null?s.steps-.35:-.95;for(;z<stop;z+=.78)P.push([e*mx,LOW,z,0,2])}
  if(s.steps!==null){for(const e of[-1,1])for(const z of[-.72,.05,.82,1.58])P.push([e*mx,HIGH,z,0,2]);P.push([0,HIGH,2.2,0,5])}
  else for(const e of[-1,1])P.push([e*mx,LOW+.42,-.2,0,2]);
  room(g,L,zf,end,s.steps,[-ax,0],P);
  if(s.steps!==null)g.box(0,1.75,end+.02,2*HW-.14,1.96,.04,'#cfd2cf',{glow:-.2});
  // The driver's place: dash, wheel, seat, screen and the farebox.
  const z=-(ax+1.12*s.kf);g.box(0,LOW+.42,zf-.08,2.3,.84,.3,'#2a2d31');g.box(-.72,LOW+.86,zf+.14,.95,.12,.42,'#24272b',{rx:.25});g.add('torusT',-.72,LOW+.98,zf+.42,.23,.23,.23,'#15171a',{rx:-1.05});g.rod(V3(-.72,LOW+.5,zf+.15),V3(-.72,LOW+.97,zf+.41),.03,'#222');
  g.box(-.72,LOW+.09,z+.1,1,.18,1.15,'#3b3f44');g.box(-.72,LOW+.55,z+.06,.5,.1,.48,'#1f2226');g.box(-.72,LOW+1.02,z+.3,.48,.85,.1,'#1f2226',{rx:.1});g.box(-.72,LOW+.3,z+.16,.2,.4,.3,'#333');
  g.box(-.72,1.18,-(ax+.63),1.02,1.6,.04,'#868b90');g.box(-.24,1.75,-(ax+.63),.05,1.9,.05,YEL);
  g.bx(-.28,LOW,-(ax+1.42*s.kf),.24,.95,.28,'#8d9499');g.box(-.28,LOW+1.02,-(ax+1.42*s.kf),.26,.16,.3,'#30353a');g.box(-.28,LOW+1.11,-(ax+1.42*s.kf),.1,.01,.12,'#3fae5a',{glow:.8});
  g.box(0,2.55,zf-.02,2.2,.32,.1,'#25282c');
  for(const e of s.doors){g.box(HW-.12,LOW+.004,e.z,.24,.01,e.w,YEL)}
  // What the windscreen and the front door hang in, seen from inside.
  const pz=zEdge(s,100)+.1;for(const e of[-1,1])g.box(e*(HW-.07),1.5,pz,.07,2.2,.07,'#2b2f33');for(const q of[d0,d1])g.box(HW-.07,1.4,q,.07,2.05,.07,'#2b2f33');g.box(HW-.09,2.5,s.doors[0].z,.09,.2,s.doors[0].w,'#c9ccc9',{glow:.1});
  // Posts beside the doors and along the aisle.
  for(const [x,q] of[[.62,-(ax+.62)],[.62,d0-.06],[.62,d1+.06],[-.42,-(ax-.75)],[.42,-(ax-2.35)],[-.42,-(ax-2.35)],[-.42,d0+.3]])post(g,x,q);if(s.steps!==null)for(const [x,q] of[[.42,.45],[-.42,.45]])post(g,x,q,HIGH);
  for(const q of[d0-.08,d1+.08])g.box(.93,LOW+.62,q,.6,.9,.03,'#a9aeb2')
 }
 function salon(g,L){
  const t=SPEC.F60.tail,a=t.axle,P=[],zb=a+2.52;
  for(const e of[-1,1]){P.push([e*.98,LOW,1.5,-e*Math.PI/2,2]);for(let z=2.35;z<t.steps-.3;z+=.78)P.push([e*.81,LOW,z,0,2]);for(const z of[-.72,.05,.82,1.58])P.push([e*.81,HIGH,a+z,0,2])}P.push([0,HIGH,a+2.2,0,5]);
  room(g,L,t.gap,zb,t.steps,[a],P);g.box(0,1.75,zb+.02,2*HW-.14,1.96,.04,'#cfd2cf',{glow:-.2});
  for(const [x,q,y] of[[.42,1.95],[-.42,1.95],[.42,t.steps-.2],[-.42,t.steps-.2],[.42,a+.45,HIGH],[-.42,a+.45,HIGH]])post(g,x,q,y)
 }
 /* ---- shapes, made once ---- */
 const made=new Map(),once=(id,f)=>{if(!made.has(id))made.set(id,f());return made.get(id)};
 const art=()=>Fleet.mat('bus');
 const glassMat=()=>once('glass',()=>{const b=art(),m=new T.MeshStandardMaterial({map:b.map,transparent:true,opacity:.5,roughness:.08,metalness:.25,depthWrite:false});return m});
 const lampMat=()=>once('lamp',()=>new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}));
 // Wells and floor pan: what is dark under the bus.
 function pan(o,z0,z1,axles,open){
  const d=o.shell,y=.318;let z=z0;const strip=(a,b,x)=>d.face([[-x,y,a],[x,y,a],[x,y,b],[-x,y,b]],BLACK,[0,-1,0]);
  for(const a of axles){strip(z,a-.6,HW-.01);strip(a-.6,a+.6,.7);for(const e of[-1,1]){d.face([[e*.7,y,a-.6],[e*.7,y,a+.6],[e*.7,1.15,a+.6],[e*.7,1.15,a-.6]],BLACK,[e,0,0]);d.face([[e*.7,1.15,a-.6],[e*HW,1.15,a-.6],[e*HW,1.15,a+.6],[e*.7,1.15,a+.6]],BLACK,[0,-1,0]);for(const q of[-1,1])d.face([[e*.7,y,a+q*.6],[e*(HW-.01),y,a+q*.6],[e*(HW-.01),1.15,a+q*.6],[e*.7,1.15,a+q*.6]],BLACK,[0,0,-q])}z=a+.6}
  strip(z,z1,HW-.01)
 }
 const body=(kind,tail,lod)=>once(kind+tail+lod,()=>{
  const s=SPEC[kind],o={shell:new Art(),glass:new Art(),lod,lit:lod?null:[],g:lod?null:new GB()},axles=tail?[s.tail.axle]:[-s.axle,0],L=[];
  for(const sd of[-1,1])side(o,kind,tail,sd,axles);
  const j=kind==='F60',zb=j?(tail?s.tail.axle+2.73:s.joint-s.tail.gap):s.kr*333/PX,cols=ends(o,s,zb,!tail,!j||tail);
  roof(o,cols,tail?()=>s.tail.gap:u=>nose(s,u,2.915),j&&!tail?()=>zb:u=>stern(zb,u,2.88));tops(o,kind,tail);
  if(lod){o.shell.face([[-HW,.32,tail?s.tail.gap:-s.front+.3],[HW,.32,tail?s.tail.gap:-s.front+.3],[HW,.32,zb],[-HW,.32,zb]],BLACK,[0,-1,0]);if(!tail)leafs(o.shell,o.shell,s)}
  else pan(o,tail?s.tail.gap:-s.front+.25,zb,axles);
  if(j&&lod){
   // From far away the bellows is a drum on the hinge between two plain collars.
   const d=o.shell,g=s.tail.gap,z0=tail?-.02:s.joint-g,z1=tail?g:s.joint+.02,x=HW-.07;for(const e of[-1,1])d.face([[e*x,.36,z0],[e*x,.36,z1],[e*x,2.86,z1],[e*x,2.86,z0]],BLACK,[e,0,0]);d.face([[-x,2.86,z0],[x,2.86,z0],[x,2.86,z1],[-x,2.86,z1]],BLACK,[0,1,0]);
   if(!tail)for(let i=0;i<14;i++){const p=i/14*TAU,q=(i+1)/14*TAU,X=[Math.cos(p)*x,Math.cos(q)*x],Z=[Math.sin(p)*x+s.joint,Math.sin(q)*x+s.joint];d.face([[X[0],.37,Z[0]],[X[1],.37,Z[1]],[X[1],2.85,Z[1]],[X[0],2.85,Z[0]]],BLACK,[X[0]+X[1],0,Z[0]+Z[1]-2*s.joint]);d.face([[0,2.85,s.joint],[X[0],2.85,Z[0]],[X[1],2.85,Z[1]],[0,2.85,s.joint]],BLACK,[0,1,0],[[0,1,0],[0,1,0],[0,1,0],[0,1,0]])}
  }
  if(lod)return {shell:o.shell.geo()};
  if(tail)salon(o.g,L);else{cabin(o.g,L,kind);trim(o.g,s)}
  if(j){const g=o.g,z=tail?s.tail.gap-.03:zb+.03;for(const e of[-1,1])g.box(e*(HW-.13),1.6,z,.26,2.6,.06,'#26292c');g.box(0,2.8,z,2*HW-.1,.2,.06,'#26292c')}
  return {shell:o.shell.geo(),glass:o.glass.geo(),inner:share(o.g),seats:L,lit:o.lit}
 });
 // Mirrors and the bicycle rack folded up on the nose.
 function trim(g,s){
  const z=-(s.axle+1.95*s.kf),D='#17191b';g.rod(V3(1.27,2.42,z),V3(1.6,2.38,z-.18),.022,D);g.box(1.62,2.08,z-.18,.19,.37,.11,D);g.rod(V3(-1.27,1.42,z),V3(-1.55,1.45,z-.14),.022,D);g.box(-1.56,1.75,z-.14,.19,.37,.11,D);
  g.box(1.62,2.08,z-.117,.16,.31,.01,'#9fb0ba');g.box(-1.56,1.75,z-.077,.16,.31,.01,'#9fb0ba')
 }
 // Door leaves from the picture of the doors. d: on whose art, gl: where the panes go; a leaf alone turns on its outer edge.
 function leaf(d,gl,o,n,w,x,z0,back){
  const f=n?[1676,1733]:[1605,1662],p=n?[1684,1726]:[1612,1654],y0=.375,y1=2.385,py=y=>1015-(y-y0)/(y1-y0)*219,Y=[y0,.545,2.29,y1],Q=[f[0],p[0],p[1],f[1]];
  // Seen from outside the picture runs from the back of the bus to the front.
  const zz=q=>z0-(q-f[0])/(f[1]-f[0])*w;
  for(const sx of back?[1,-1]:[1])for(let i=0;i<3;i++)for(let j=0;j<3;j++){const pane=i===1&&j===1;if(!gl&&pane)continue;const a=Q[i],b=Q[i+1],X=x+(sx<0?-.035:0);(pane?gl:d).face([[X,Y[j],zz(a)],[X,Y[j],zz(b)],[X,Y[j+1],zz(b)],[X,Y[j+1],zz(a)]],[A(a,py(Y[j])),A(b,py(Y[j])),A(b,py(Y[j+1])),A(a,py(Y[j+1]))],[sx,0,0])}
 }
 function leafs(d,gl,s){for(const e of s.doors){const w=e.w/2-.035;leaf(d,gl,s,0,w,HW-.03,e.z+e.w/2-.02);leaf(d,gl,s,1,w,HW-.03,e.z-.015);d.face([[HW-.035,.37,e.z-e.w/2],[HW-.035,.37,e.z+e.w/2],[HW-.035,2.41,e.z+e.w/2],[HW-.035,2.41,e.z-e.w/2]],BLACK,gl===d?[1,0,0]:[1,0,0])}}
 const doorGeo=kind=>once('doors'+kind,()=>{
  const s=SPEC[kind],d=new Art(),gl=new Art();for(const e of s.doors){const w=e.w/2-.035;leaf(d,gl,s,0,w,HW-.03,e.z+e.w/2-.02,1);leaf(d,gl,s,1,w,HW-.03,e.z-.015,1)}
  // Single leaves: z=0 at the hinge.
  const one=(n,w)=>{const a=new Art(),b=new Art();leaf(a,b,s,n,w,0,n?w:0,1);return [a.geo(),b.geo()]};
  return {shut:[d.geo(),gl.geo()],L:s.doors.flatMap(e=>{const w=e.w/2-.035;return [{geo:one(0,w),z:e.z+e.w/2-.02,a:1},{geo:one(1,w),z:e.z-e.w/2+.02,a:-1}]})}
 });
 // Wheels with the picture of the real rim.
 const wheel=twin=>once('wheel'+twin,()=>{
  const d=new Art(),N=20,disc=(x,e,on)=>{for(let i=0;i<N;i++){const p=i/N*TAU,q=(i+1)/N*TAU,c=(t,r)=>[x+(r<.3?-e*.05:0),Math.sin(t)*r,Math.cos(t)*r],u=(t,r)=>S(1252+Math.cos(t)*r*121,320-Math.sin(t)*r*121);d.face([c(p,.29),c(q,.29),c(q,R),c(p,R)],on?[u(p,.29),u(q,.29),u(q,R),u(p,R)]:BLACK,[e,0,0]);if(on)d.face([[x-e*.03,0,0],c(p,.29),c(q,.29),[x-e*.03,0,0]],[u(0,0),u(p,.29),u(q,.29),u(0,0)],[e,0,0],[[e,0,0],[e,0,0],[e,0,0],[e,0,0]])}},
  tread=(a,b)=>{for(let i=0;i<N;i++){const p=i/N*TAU,q=(i+1)/N*TAU;d.face([[a,Math.sin(p)*R,Math.cos(p)*R],[b,Math.sin(p)*R,Math.cos(p)*R],[b,Math.sin(q)*R,Math.cos(q)*R],[a,Math.sin(q)*R,Math.cos(q)*R]],BLACK,[0,Math.sin(p),Math.cos(p)])}};
  if(twin)for(const e of[-1,1]){disc(e*1.26,e,1);tread(e*1.26,e*.72);disc(e*.72,-e)}else{disc(.15,1,1);disc(-.15,-1,1);tread(-.15,.15)}
  return d.geo()
 });
 /* ---- lamps ---- */
 const lampGeo=(kind,tail,what)=>once('lamp'+kind+tail+what,()=>{
  const s=SPEC[kind],g=new GB(),rear=kind!=='F60'||tail,zb=tail?s.tail.axle+2.73:s.kr*333/PX;
  const dot=(u,y,r,c,z)=>g.add('cyl',u*HW,y,z,r,.012,r,c,{rx:Math.PI/2}),B=(u,y,r,c)=>dot(u,y,r,c,stern(zb,u,y)+.004),F=(u,y,r,c)=>dot(u,y,r,c,nose(s,u-Math.sign(u)*.05,y)-.004);
  const RY=[1.487,1.265,1.043,.786],U=.935;
  if(what==='night'||what==='far'){
   if(rear)for(const e of[-1,1]){B(e*U,RY[2],.055,'#a01208');B(e*U,RY[0],.055,'#a01208')}
   if(rear)for(const u of[-.09,.03,.15])g.box(u*HW,2.815,stern(zb,u,2.81)+.004,.1,.035,.01,'#c01a0c');
   if(!tail){for(const e of[-1,1]){F(e*.74,.82,.075,'#fff6de');g.box(e*.93*HW,2.735,nose(s,e*.93,2.73)-.02,.1,.04,.03,'#ff9a20')}for(const u of[-.16,0,.16])g.box(u*HW,2.81,nose(s,u,2.8)-.03,.1,.04,.06,'#ff9a20')}
   if(what==='far')for(const [sd,a,b,y0,y1] of body(kind,tail,false).lit)g.quad([sd*(HW+.012),y0+.05,a+.04],[sd*(HW+.012),y0+.05,b-.04],[sd*(HW+.012),y1-.05,b-.04],[sd*(HW+.012),y1-.05,a+.04],'#4d4531')
  }
  if(what==='brake'&&rear){for(const e of[-1,1])for(const y of[RY[0],RY[2]])B(e*U,y,.075,'#ff2412');g.box(.03*HW,2.815,stern(zb,0,2.81)+.008,.42,.04,.01,'#ff2412')}
  if(what==='left'||what==='right'){const e=what==='left'?-1:1;if(rear)B(e*U,RY[1],.075,'#ff9a14');if(!tail){F(e*.9,.86,.05,'#ff9a14');for(const z of[-s.axle+.65,-s.axle-.63])g.box(e*HW,1.17,z,.02,.06,.1,'#ff9a14')}else g.box(e*HW,1.17,s.tail.axle-.65,.02,.06,.1,'#ff9a14')}
  return g.p.length?share(g):null
 });
 /* ---- destination signs: amber dots, one picture for every bus that shows the same words ---- */
 const signs=new Map();
 function led(text,w,h){
  const id=w+text;let q=signs.get(id);
  if(!q){
   const map=canvasTex(w,h,g=>{g.fillStyle='#0b0907';g.fillRect(0,0,w,h);g.fillStyle='#ffa31f';g.textAlign='center';g.textBaseline='middle';fitText(g,text,w-14,h*.86,800);g.fillText(text,w/2,h*.54);g.fillStyle='#0b0907';for(let i=0;i<w;i+=4)g.fillRect(i,0,1,h);for(let i=0;i<h;i+=4)g.fillRect(0,i,w,1)});
   const mat=new T.MeshBasicMaterial({map});mat.color.setScalar(1.25);q={mat,n:0};signs.set(id,q);
   if(signs.size>90)for(const [k,o] of signs)if(!o.n&&o!==q){o.mat.map.dispose();o.mat.dispose();signs.delete(k);if(signs.size<=70)break}
  }
  return q
 }
 const signGeo=(kind,what)=>once('sign'+kind+what,()=>{
  const s=SPEC[kind],p=[],t=[],ix=[],put=(P,U)=>{const k=p.length/3;P.forEach(q=>p.push(...q));U.forEach(q=>t.push(...q));ix.push(k,k+1,k+2,k,k+2,k+3)};
  if(what==='front'){const N=6,z=(u,y)=>nose(s,u,y)-.012,W=.76;for(let i=0;i<N;i++){const a=W-2*W*i/N,b=W-2*W*(i+1)/N;put([[a*HW,2.45,z(a,2.45)],[b*HW,2.45,z(b,2.45)],[b*HW,2.71,z(b,2.71)],[a*HW,2.71,z(a,2.71)]],[[i/N,0],[(i+1)/N,0],[(i+1)/N,1],[i/N,1]])}}
  if(what==='side'){const d=s.doors[0],z=d.z+d.w/2+.12,x=HW+.008;put([[x,2.18,z+.92],[x,2.18,z],[x,2.34,z],[x,2.34,z+.92]],[[0,0],[1,0],[1,1],[0,1]])}
  if(what==='rear'){const j=s.tail,zb=j?j.axle+2.73:s.kr*333/PX,z=stern(zb,.47,2.6)+.012,a=.26*HW,b=.68*HW;put([[a,2.46,z],[b,2.46,z],[b,2.73,z],[a,2.73,z]],[[0,0],[1,0],[1,1],[0,1]])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setIndex(ix);g.computeVertexNormals();g.userData.shared=true;return g
 });
 // Fleet numbers, blue on white and white on blue, from one strip of figures.
 const figures=()=>once('fig',()=>new T.MeshStandardMaterial({map:canvasTex(320,96,g=>{g.clearRect(0,0,320,96);g.textAlign='center';g.textBaseline='middle';g.font='700 46px Arial,sans-serif';for(let r=0;r<2;r++){g.fillStyle=r?'#fff':'#20368a';for(let i=0;i<10;i++)g.fillText(i,i*32+16,r*48+26)}}),transparent:true,alphaTest:.3,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
 function number(s,n,tail,rear){
  const d=new Art(),D=[...String(n)].map(Number),put=(P,row,out)=>D.forEach((f,i)=>{const a=(i-D.length/2),q=[[a,0],[a+1,0],[a+1,1],[a,1]].map(v=>P(...v));d.face(q,[[f/10+.012,1-(row+1)/2+.03],[(f+1)/10-.012,1-(row+1)/2+.03],[(f+1)/10-.012,1-row/2],[f/10+.012,1-row/2]],out)});
  if(!tail)for(const u of[-.75,.72])put((a,b)=>{const v=u-a*.068;return [v*HW,1.04+b*.18,nose(s,v,1.1)-.008]},0,[0,0,-1]);
  if(rear){const zb=tail?s.tail.axle+2.73:s.kr*333/PX;put((a,b)=>{const v=.555+a*.075;return [v*HW,2.1+b*.19,stern(zb,v,2.2)+.008]},0,[0,0,1]);const m=zb-.72;for(const e of[-1,1])put((a,b)=>[e*(HW+.006),2.56+b*.17,m-e*a*.1],1,[e,0,0])}
  const g=d.geo();delete g.userData.shared;return g
 }
 /* ---- the bellows: rings from one body to the other, moved when the bus bends ---- */
 function bellows(s){
  const N=17,x=HW-.05,Q=[[-x,.3],[-x,2.55],[-x+.22,2.86],[x-.22,2.86],[x,2.55],[x,.3],[-x,.3]],M=Q.length,p=new Float32Array(N*M*3),c=[],gl=[],ix=[],g=new T.BufferGeometry(),b=s.tail.gap;
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const k=i%2?.028:.075;c.push(k,k,k*1.05);gl.push(0);if(i&&j){const a=i*M+j;ix.push(a-M-1,a-M,a,a-M-1,a,a-1)}}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('glow',new T.Float32BufferAttribute(gl,1));g.setIndex(ix);
  const set=a=>{for(let i=0;i<N;i++){const t=i/(N-1),w=a*t,cs=Math.cos(w),sn=Math.sin(w),k0=(1-t)*(1-t)*-b,k1=t*t*b,cx=k1*Math.sin(a),cz=k0+k1*Math.cos(a),f=i%2?.955:1;for(let j=0;j<M;j++){const X=Q[j][0]*f,o=(i*M+j)*3;p[o]=cx+X*cs;p[o+1]=1.6+(Q[j][1]-1.6)*f;p[o+2]=cz-X*sn}}g.attributes.position.needsUpdate=true;g.computeVertexNormals()};
  set(0);const m=new T.Mesh(g,MAT.vc);m.castShadow=true;m.frustumCulled=false;m.position.z=s.joint;return {m,set}
 }
 const turntable=()=>once('turn',()=>{const g=new GB();g.add('cyl24',0,LOW-.028,0,1.1,.06,1.1,'#43474b');g.add('cyl24',0,LOW-.026,0,.5,.06,.5,'#565b60');return share(g)});
 const driver=()=>once('driver',()=>{const m=kitPerson({pose:'sit',seed:417,body:'m',shirt:'#8fa9c9',pants:'#1d2736',hat:'cap',hatc:'#1b2a4a',plain:1,lod:true});m.geometry.userData.shared=true;return m});
 let count=0;
 /** A new bus. Starts as the far version, facing -z. */
 function make(kind){
  const s=SPEC[kind],grp=new T.Group(),up=new T.Group(),joint=s.tail,tail=joint&&new T.Group(),n=s.num[0]+Math.floor(hash2(++count,s.num[0])*(s.num[1]-s.num[0]+1));grp.name='Bus '+kind;grp.add(up);if(tail){tail.position.z=s.joint;grp.add(tail)}
  const mesh=(to,geo,mat,cast)=>{const m=new T.Mesh(geo,mat);m.castShadow=!!cast;m.receiveShadow=!!cast;to.add(m);return m};
  const far=[mesh(up,body(kind,false,true).shell,art(),1)];if(tail)far.push(mesh(tail,body(kind,true,true).shell,art(),1));
  let full=null,on=false,e0=0,L={},pole=null,words=null,turn=0,bent=0,shown=[];const faces=[mesh(up,signGeo(kind,'front'),led('',512,64).mat)],lamps={};
  function build(){
   full={near:[],leaves:[],front:[],spin:[],side:0};const f=full,b=body(kind,false,false),keep=m=>(f.near.push(m),m),rear=tail||up;
   for(const [to,q] of tail?[[up,b],[tail,body(kind,true,false)]]:[[up,b]]){keep(mesh(to,q.shell,art(),1));keep(mesh(to,q.inner,MAT.vc,1));keep(mesh(to,q.glass,glassMat())).renderOrder=2}
   const D=doorGeo(kind);f.shut=new T.Group();f.open=new T.Group();mesh(f.shut,D.shut[0],art());mesh(f.shut,D.shut[1],glassMat());for(const l of D.L){const g=new T.Group();g.position.set(HW-.03,0,l.z);g.userData.a=l.a;mesh(g,l.geo[0],art());mesh(g,l.geo[1],glassMat());f.open.add(g);f.leaves.push(g)}f.open.visible=false;up.add(keep(f.shut),f.open);
   for(const e of[-1,1]){const w=mesh(grp,wheel(false),art(),1);w.position.set(e*1.11,R,-s.axle);w.rotation.order='YXZ';f.front.push(keep(w));f.spin.push(w)}
   for(const [to,z] of tail?[[grp,0],[tail,joint.axle]]:[[grp,0]]){const w=mesh(to,wheel(true),art(),1);w.position.set(0,R,z);f.spin.push(keep(w))}
   const m=driver().clone();m.position.set(-.72,LOW+.12,-(s.axle+1.02*s.kf));m.rotation.y=Math.PI;up.add(keep(m));
   f.geo=[number(s,n,false,!tail)];keep(mesh(up,f.geo[0],figures()));if(tail){f.geo.push(number(s,n,true,true));keep(mesh(tail,f.geo[1],figures()));f.bellows=bellows(s);f.geo.push(f.bellows.m.geometry);grp.add(keep(f.bellows.m));f.bellows.set(bent);const t=mesh(grp,turntable(),MAT.vc);t.position.z=s.joint;keep(t)}
   faces.push(keep(mesh(up,signGeo(kind,'side'),faces[0].material)),keep(mesh(rear,signGeo(kind,'rear'),led('',128,64).mat)));if(words)paint()
  }
  function paint(){
   const a=led((words[0]+'  '+words[1]).toUpperCase().trim(),512,64),b=led(String(words[0]),128,64);a.n++;b.n++;for(const q of shown)q.n--;shown=[a,b];faces[0].material=a.mat;if(faces[1]){faces[1].material=a.mat;faces[2].material=b.mat}
  }
  function lit(){
   const want={night:L.night&&on,far:L.night&&!on,brake:L.brake&&on,left:L.left&&on,right:L.right&&on};
   for(const k in want){if(want[k]&&!lamps[k]){lamps[k]=[];for(const [to,t] of tail?[[up,false],[tail,true]]:[[up,false]]){const g=lampGeo(kind,t,k);if(g)lamps[k].push(mesh(to,g,lampMat()))}}for(const m of lamps[k]||[])m.visible=!!want[k]}
  }
  const bus={
   kind,grp,s,number:n,body:up,tail,get isNear(){return on},
   near(v=true){v=!!v;if(v&&!full)build();if(full){for(const m of full.near)m.visible=v;if(v)bus.open(e0,true);else full.open.visible=false}for(const m of far)m.visible=!v;on=v;lit()},
   open(e,force){e=clamp(e);if(e===e0&&!force)return;e0=e;if(!full||!on)return;full.shut.visible=e<.002;full.open.visible=e>=.002;for(const g of full.leaves){g.rotation.y=g.userData.a*e*1.5;g.position.x=HW-.03-Math.min(1,e*3)*.03}},
   kneel(e){e=clamp(e);up.rotation.set(-e*.1/s.axle,0,-e*.018)},
   sign(route,dest=''){if(words&&words[0]===route&&words[1]===dest)return;words=[route,dest];paint()},
   steer(a){if(full)for(const w of full.front)w.rotation.y=a},
   roll(d){turn=(turn-d/R)%TAU;if(full&&on)for(const w of full.spin)w.rotation.x=turn},
   bend(a){if(!tail||a===bent)return;bent=a;tail.rotation.y=a;if(full&&on)full.bellows.set(a)},
   lights(o){L={...L,...o};lit()},
   /* h: height of the wires over the road, or null for poles tied down. off: how far right of the bus the wires are. */
   poles(h,off=0){if(!pole)return;const l=pole.l;pole.q.rotation.set(h==null?-.015:-Math.asin(clamp((h-pole.y)/l,-.02,.75)),Math.asin(clamp(off/l,-.5,.5)),0,'YXZ')},
   dispose(){for(const q of shown)q.n--;shown=[];if(full)for(const g of full.geo)g.dispose();grp.removeFromParent();grp.clear()}
  };
  if(kind==='E40'){
   // Two poles six metres long; tied down they reach a metre past the back, as New Flyer's sheet has it.
   const l=6.05,g=once('poles',()=>{const q=new GB();for(const x of[-.3,.3]){q.rod(V3(x,0,0),V3(x,0,l),.024,'#35393c');q.box(x,.03,l,.07,.1,.2,'#7b5130');q.box(x,0,.15,.12,.12,.5,'#4a4f53')}return share(q)});
   pole={q:mesh(up,g,MAT.vc),l,y:3.36};pole.q.position.set(0,pole.y,-2.15);const st=mesh(up,once('base',()=>{const q=new GB();q.box(0,3.16,-2.15,1,.24,.7,'#8b9194');return share(q)}),MAT.vc);st.visible=false;bus.poles(null);
   const near=bus.near;bus.near=v=>{near(v);st.visible=on}
  }
  const bend=bus.near;bus.near=v=>{bend(v);if(on&&full.bellows)full.bellows.set(bent)};
  return bus
 }
 /** Seats for riders: {x,y (floor),z,ry,tail}. ry turns a figure that faces -z. */
 const seats=k=>[...body(k,false,false).seats.map(q=>({...q})),...SPEC[k].tail?body(k,true,false).seats.map(q=>({...q,tail:true})):[]];
 return {SPEC,make,floorAt,floorTail,seats,signs}
})();
