/* The city's stadiums at real size: the shared kit. Each stadium is a file of its
   own (js/stadium-*.js) that calls Stadiums.add(). Shapes and heights were read off
   the 2022 laser survey; heights are absolute, in metres, on the map's own datum.
   Seating is made of `tier`s that are drawn and walked on from the same numbers.
   ?nostadiums brings the plain outlines back. See docs/stadiums.md. */
'use strict';
const Stadiums=(()=>{
 const T=T3,S=FINISH,on=!new URLSearchParams(location.search).has('nostadiums');
 const list={},byFid={},ruins=new Set(),feet=new Map(),CELL=8,CON=0xb9b5aa;
 const inside=(R,x,z)=>{let hit=false;for(let n=0,m=R.length-1;n<R.length;m=n++){const [a,b]=R[n],[c,d]=R[m];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}return hit};
 const mix3=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
 /* spec: {id, name, fid, model, start:[x,z,yaw,y?,pitch?], area:[[x,z]..] (no street
    trees in here), drop:[other outlines to leave out], level:[{ring,y}] ground made
    flat, open:true when the outline is no wall. model is a generator like the other
    landmarks: (g, b, t); t is the tile on the first, far drawing (g.lod 1) and null
    for the close one (g.lod 0). Colliders, floors, fields and boards go in when t is set. */
 function add(o){
  if(!on)return;list[o.id]=o;byFid[o.fid]=o;Landmarks[o.id]=function*(g,b,t){if(!ruins.has(o.id))yield* o.model(g,b,t)};Landmarks.BY_ID[o.fid]=o.id;
  for(const q of [...(o.level||[]).map(l=>l.ring),o.area||[]])for(const p of q)o.box=o.box?[Math.min(o.box[0],p[0]),Math.min(o.box[1],p[1]),Math.max(o.box[2],p[0]),Math.max(o.box[3],p[1])]:[...p,...p]
 }
 const near=(o,x,z,m)=>o.box&&x>o.box[0]-m&&x<o.box[2]+m&&z>o.box[1]-m&&z<o.box[3]+m;

 /* ---------- what holds a walker up: triangles in 8 m cells ---------- */
 const same=(p,q)=>p[0]===q[0]&&p[1]===q[1]&&p[2]===q[2];   // a tile that comes back adds nothing twice
 function tri(a,b,c){
  const x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0]),z0=Math.min(a[2],b[2],c[2]),z1=Math.max(a[2],b[2],c[2]);
  for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){const k=i*65536+j;let l=feet.get(k);if(!l)feet.set(k,l=[]);if(!l.some(o=>same(o[0],a)&&same(o[1],b)&&same(o[2],c)))l.push([a,b,c])}
 }
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 function floor(x,z,y){
  const l=feet.get(Math.floor(x/CELL)*65536+Math.floor(z/CELL));if(!l)return null;let best=null;
  for(const id of ruins)if(near(list[id],x,z,0))return null;
  for(const [a,b,c] of l){
   const u=b[0]-a[0],v=b[2]-a[2],w=c[0]-a[0],t=c[2]-a[2],k=u*t-v*w;if(Math.abs(k)<1e-6)continue;
   const p=x-a[0],q=z-a[2],r=(p*t-q*w)/k,s=(q*u-p*v)/k;if(r<-1e-4||s<-1e-4||r+s>1.0001)continue;
   const h=a[1]+r*(b[1]-a[1])+s*(c[1]-a[1]);if(h<=y+.5&&(best===null||h>best))best=h
  }
  return best
 }

 /* ---------- parts ---------- */
 /* a wall you can't walk through, from a to b ([x,z]) between two heights */
 function solid(t,a,b,y0,y1,thick=.12){
  if(!t)return;const w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.05)return;
  const o=addCol((a[0]+b[0])/2,(a[1]+b[1])/2,w/2,thick,Math.atan2(a[1]-b[1],b[0]-a[0]),'tower');o.y0=y0;o.y1=y1;t.colO.push(o)
 }
 /* flat slab on an outline [[x,z]..]: top, underside `thick` lower (0 for none), edges; walk: also a floor */
 function slab(g,t,ring,y,col,{thick=.4,kind=0,walk=true,under=0x8d8a82,edge=col,holes=[]}={}){
  const V=[ring,...holes].map(r=>r.map(p=>new T.Vector2(...p))),F=V.flat();g.world();
  for(const f of T.ShapeUtils.triangulateShape(V[0].slice(),V.slice(1).map(r=>r.slice()))){
   const P=f.map(i=>[F[i].x,y,F[i].y]);g.poly(P,[0,1,0],col,kind);if(thick)g.poly(P.map(p=>[p[0],y-thick,p[2]]),[0,-1,0],under);if(walk&&t)tri(...P)}
  if(thick)for(const r of [ring,...holes])edges(g,r,(w,e)=>g.face(0,w,y-thick,y,0,edge),r!==ring);
  g.world()
 }
 /* fn(width, edge) in the wall frame of every side of an outline, d pointing out, u to the right for someone facing it */
 function edges(g,ring,fn,hole=false){
  const n=ring.length;let A=0;for(let i=0;i<n;i++){const p=ring[i],q=ring[(i+1)%n];A+=p[0]*q[1]-q[0]*p[1]}
  for(let i=0;i<n;i++){
   let a=ring[i],b=ring[(i+1)%n];const w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.02)continue;
   let nx=(b[1]-a[1])/w,nz=-(b[0]-a[0])/w;if(A<0){nx=-nx;nz=-nz}if(hole){nx=-nx;nz=-nz}
   if((b[0]-a[0])*nz-(b[1]-a[1])*nx>0)[a,b]=[b,a];   // text reads left to right
   g.frame(a[0],a[1],(b[0]-a[0])/w,(b[1]-a[1])/w,nx,nz);fn(w,{i,a,b,n:[nx,nz]})
  }
  g.world()
 }
 /* the wall frame along one line a to b, facing the side where `to` ([x,z]) lies */
 function along(g,a,b,to){
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]);let nx=(b[1]-a[1])/w,nz=-(b[0]-a[0])/w;if((to[0]-a[0])*nx+(to[1]-a[1])*nz<0){nx=-nx;nz=-nz}
  if((b[0]-a[0])*nz-(b[1]-a[1])*nx>0)[a,b]=[b,a];g.frame(a[0],a[1],(b[0]-a[0])/w,(b[1]-a[1])/w,nx,nz);return w
 }
 /* a sloping walkway or stair between two edges: a0-a1 at height ya, b0-b1 at height yb.
    steps: draw it as stairs (walked as a slope). sides: parapet height, solid. */
 function ramp(g,t,[a0,a1],ya,[b0,b1],yb,{steps=false,col=CON,sides=1.05,thick=.35,rail=0x8d9599}={}){
  g.world();const A=[a0[0],ya,a0[1]],B=[a1[0],ya,a1[1]],D=[b0[0],yb,b0[1]],E=[b1[0],yb,b1[1]],up=Math.abs(yb-ya);
  if(t)quad(A,B,E,D);
  if(steps&&!g.lod){const n=Math.max(1,Math.round(up/.17)),f=[(b0[0]-a0[0])*Math.sign(yb-ya),0,(b0[1]-a0[1])*Math.sign(yb-ya)];
   for(let i=0;i<n;i++){const p=mix3(A,D,i/n),q=mix3(B,E,i/n),r=mix3(A,D,(i+1)/n),s=mix3(B,E,(i+1)/n),lo=ya+(yb-ya)*i/n,hi=ya+(yb-ya)*(i+1)/n,y=Math.max(lo,hi),h=(v,k)=>[v[0],k,v[2]],[c,d]=yb>ya?[p,q]:[r,s];
    g.poly([h(p,y),h(q,y),h(s,y),h(r,y)],[0,1,0],col);g.poly([h(c,Math.min(lo,hi)),h(d,Math.min(lo,hi)),h(d,y),h(c,y)],[-f[0],0,-f[2]],col)}}
  else g.poly([A,B,E,D],[0,1,0],col);
  const dn=v=>[v[0],v[1]-thick,v[2]];g.poly([A,B,E,D].map(dn),[0,-1,0],0x8d8a82);
  for(const [p,q,o] of [[A,D,B],[B,E,A]]){const n=[p[0]-o[0],0,p[2]-o[2]];g.poly([dn(p),dn(q),q,p],n,col);
   if(sides){for(const h of [sides,sides*.55])g.bar([p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],.035,rail);const l=Math.hypot(q[0]-p[0],q[2]-p[2]),m=Math.max(1,Math.round(l/2.4));if(!g.lod)for(let i=0;i<=m;i++){const v=mix3(p,q,i/m);g.bar(v,[v[0],v[1]+sides,v[2]],.03,rail)}
    if(t)for(let i=0,k=Math.max(1,Math.ceil(up/.8));i<k;i++){const u=mix3(p,q,i/k),v=mix3(p,q,(i+1)/k);solid(t,[u[0],u[2]],[v[0],v[2]],Math.min(u[1],v[1])-.2,Math.max(u[1],v[1])+sides,.06)}}}
 }
 /* A bank of seats. s: stations along it, each [front x, front z, front y, back x,
    back z, back y]; `front y` is the first row's floor, `back y` the last one's.
    rows, seat (colour, or fn(share along 0-1, row, station) => colour), aisle: metres
    between aisles, front: height of the wall before the first row, drop: how far that
    wall goes down, skirt: how far down the back wall goes (0: none), under: thickness
    seen from below (0: solid ground, none drawn), ends: close both ends, bench: metal
    benches instead of chairs, skip: fn(share, row) => true where there are no seats.
    Everything is walkable, front and back edges are solid unless open:'front'|'back'|'both'. */
 function* tier(g,t,s,{rows,seat=0x24523f,con=CON,aisle=9,front=.95,drop=front,skirt=0,skirtCol=con,skirtKind=0,under=.6,ends=true,bench=false,skip,open='',aisleCol=0xcac6bb,rail=1.1}={}){
  g.world();const n=s.length-1,F=i=>[s[i][0],s[i][2],s[i][1]],B=i=>[s[i][3],s[i][5],s[i][4]],mid=[0];
  for(let i=0;i<n;i++){const p=mix3(F(i),B(i),.5),q=mix3(F(i+1),B(i+1),.5);mid.push(mid[i]+Math.hypot(q[0]-p[0],q[2]-p[2]))}
  const L=mid[n],R=rows,color=typeof seat==='function'?seat:()=>seat,plain=typeof seat!=='function';
  for(let i=0;i<n;i++){
   const f0=F(i),f1=F(i+1),b0=B(i),b1=B(i+1),w=mid[i+1]-mid[i];if(w<.05)continue;
   const out=[f0[0]+f1[0]-b0[0]-b1[0],0,f0[2]+f1[2]-b0[2]-b1[2]];            // towards the field
   const at=(f,v,y)=>{const p=mix3(mix3(f0,f1,f),mix3(b0,b1,f),v);return [p[0],y??p[1],p[2]]},rise=(f,k)=>lerp(lerp(f0[1],f1[1],f),lerp(b0[1],b1[1],f),R>1?k/(R-1):0);
   if(t){quad(f0,f1,b1,b0);if(!/front|both/.test(open))solid(t,[f0[0],f0[2]],[f1[0],f1[2]],Math.min(f0[1],f1[1])-drop,Math.max(f0[1],f1[1])+front);if(!/back|both/.test(open))solid(t,[b0[0],b0[2]],[b1[0],b1[2]],Math.min(b0[1],b1[1])-(skirt||.5),Math.max(b0[1],b1[1])+rail)}
   const m=Math.max(1,Math.round(w/aisle)),wide=.62;
   if(g.lod){ // one painted slope per block
    const K=plain&&!skip?1:Math.ceil(R/5);
    for(let j=0;j<m;j++)for(let k=0;k<K;k++){const a=j/m,b=(j+1)/m,v=k/K,q=(k+1)/K,r=(k+.5)/K*R;const sh=(mid[i]+w*(a+b)/2)/L;
     g.poly([at(a,v),at(b,v),at(b,q),at(a,q)],[0,1,0],skip?.(sh,r|0)?con:color(sh,r|0,i),skip?.(sh,r|0)?0:S.stand,[[0,v*R],[1,v*R],[1,q*R],[0,q*R]])}
   }else for(let k=0;k<R;k++){
    const v=k/R,q=(k+1)/R,y=f=>rise(f,k),p=(f,e)=>at(f,lerp(v,q,e),y(f));
    g.poly([p(0,0),p(1,0),p(1,1),p(0,1)],[0,1,0],con);
    if(k)g.poly([at(0,v,rise(0,k-1)),at(1,v,rise(1,k-1)),p(1,0),p(0,0)],out,con);
    for(let j=0;j<m;j++){
     const a0=j/m,a1=(j+1)/m,sh=(mid[i]+w*(a0+a1)/2)/L,d=wide/w;
     g.poly([at(a0,v,y(a0)+.015),at(a0+d,v,y(a0+d)+.015),at(a0+d,q,y(a0+d)+.015),at(a0,q,y(a0)+.015)],[0,1,0],aisleCol);
     if(k<R-1){const h=f=>(rise(f,k+1)-rise(f,k))/2,c=(f,e,o)=>at(f,lerp(v,q,e),y(f)+o);g.poly([c(a0,.62,h(a0)),c(a0+d,.62,h(a0)),c(a0+d,1,h(a0)),c(a0,1,h(a0))],[0,1,0],aisleCol);g.poly([c(a0,.62,0),c(a0+d,.62,0),c(a0+d,.62,h(a0)),c(a0,.62,h(a0))],out,0xe0c65a)}
     if(skip?.(sh,k))continue;
     const c=color(sh,k,i),l=(a1-a0-d)*w,U=l/.5,P=(f,e,o)=>at(f,lerp(v,q,e),y(f)+o),e0=a0+d,uv=[[0,0],[U,0],[U,1],[0,1]];
     if(bench){g.poly([P(e0,.55,.43),P(a1,.55,.43),P(a1,.88,.43),P(e0,.88,.43)],[0,1,0],c,S.seat,uv);g.poly([P(e0,.55,.3),P(a1,.55,.3),P(a1,.55,.43),P(e0,.55,.43)],out,c);continue}
     g.poly([P(e0,.5,.45),P(a1,.5,.45),P(a1,.84,.42),P(e0,.84,.42)],[0,1,0],c,S.seat,uv);
     g.poly([P(e0,.5,.2),P(a1,.5,.2),P(a1,.5,.45),P(e0,.5,.45)],out,c,S.seat,uv);
     g.poly([P(e0,.84,.42),P(a1,.84,.42),P(a1,.93,.86),P(e0,.93,.86)],[out[0],.3*Math.hypot(...out),out[2]],c,S.seat,uv);
     g.poly([P(e0,.86,.38),P(a1,.86,.38),P(a1,.94,.86),P(e0,.94,.86)],[-out[0],0,-out[2]],c,S.seat,uv)
    }
    if(k%6===5)yield
   }
   // front wall, back wall, underside
   const wallAt=(p,q,lo,hi,nrm,c,k=0)=>g.poly([[p[0],p[1]+lo,p[2]],[q[0],q[1]+lo,q[2]],[q[0],q[1]+hi,q[2]],[p[0],p[1]+hi,p[2]]],nrm,c,k);
   if(front||drop){wallAt(f0,f1,-drop,front,out,con);if(front){wallAt(f0,f1,0,front,out.map(v=>-v),con)}}
   if(skirt)wallAt(b0,b1,-skirt,rail,out.map(v=>-v),skirtCol,skirtKind);else if(rail&&!/back|both/.test(open))wallAt(b0,b1,-under,rail,out.map(v=>-v),con);
   if(rail&&!/back|both/.test(open))wallAt(b0,b1,0,rail,out,con);
   if(under)g.poly([f0,f1,b1,b0].map(p=>[p[0],p[1]-under,p[2]]),[0,-1,0],0x9a968c);
   yield
  }
  if(ends)for(const [i,o] of [[0,1],[n,n-1]]){const f=F(i),b=B(i),h=F(o),nn=[f[0]-h[0],0,f[2]-h[2]],lo=under||1;g.poly([[f[0],f[1]-lo,f[2]],[b[0],b[1]-lo,b[2]],[b[0],b[1]+rail,b[2]],[f[0],f[1]+Math.max(front,.9),f[2]]],nn,con);g.poly([[f[0],f[1]-lo,f[2]],[b[0],b[1]-lo,b[2]],[b[0],b[1]+rail,b[2]],[f[0],f[1]+Math.max(front,.9),f[2]]],nn.map(v=>-v),con);
   if(t)for(let j=0,k=Math.max(1,Math.ceil(Math.abs(b[1]-f[1])));j<k;j++){const p=mix3(f,b,j/k),q=mix3(f,b,(j+1)/k);solid(t,[p[0],p[2]],[q[0],q[2]],p[1]-1,q[1]+1.1)}}
 }
 /* a field: `draw(ctx)` paints it in map metres (x right, z down) at px pixels a metre.
    Put `level` under it at y so the ground is flat there; it lies 6 cm above. */
 function field(t,ring,y,draw,px=12){
  if(!t)return;const X=ring.map(p=>p[0]),Z=ring.map(p=>p[1]),x0=Math.min(...X),z0=Math.min(...Z),w=Math.max(...X)-x0,h=Math.max(...Z)-z0;px=Math.min(px,4096/Math.max(w,h));
  const map=canvas(Math.ceil(w*px),Math.ceil(h*px),c=>{c.scale(px,px);c.translate(-x0,-z0);draw(c)}),V=ring.map(p=>new T.Vector2(...p)),P=[],U=[],N=[];
  for(const f of T.ShapeUtils.triangulateShape(V.slice(),[])){const q=f.map(i=>[ring[i][0],y+.06,ring[i][1]]);const [a,b,c]=q;if((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])>0)[q[1],q[2]]=[c,b];for(const p of q){P.push(...p);N.push(0,1,0);U.push((p[0]-x0)/w,1-(p[2]-z0)/h)}tri(...q)}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  const mat=new T.MeshStandardMaterial({map,roughness:.95});mat.userData.own=true;const m=new T.Mesh(G,mat);m.name='Playing field';m.receiveShadow=true;t.group.add(m);return m
 }
 function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m}
 /* noise and mowing stripes for a field's draw(): a colour laid over what is there */
 function speckle(c,x0,z0,x1,z1,n,cols,seed=1){for(let i=0;i<n;i++){c.fillStyle=cols[i%cols.length];const r=.05+.25*hash2(i,seed+2);c.fillRect(lerp(x0,x1,hash2(i,seed)),lerp(z0,z1,hash2(i,seed+1)),r,r)}}
 /* a picture on a flat board, centre x, bottom y, centre z, turned so it faces (nx,nz).
    draw(ctx,w,h) in pixels. glow: how bright it is by itself (screens 1, lit signs .5, paint 0) */
 function board(t,[x,y,z],[nx,nz],w,h,draw,{px=24,glow=.5,both=false,clear=false}={}){
  if(!t)return;const W=Math.min(2048,Math.ceil(w*px)),H=Math.max(8,Math.round(W*h/w)),map=canvas(W,H,c=>draw(c,W,H)),mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:glow,transparent:clear,alphaTest:clear?.4:0,side:both?T.DoubleSide:T.FrontSide});mat.userData.own=true;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.position.set(x,y+h/2,z);m.rotation.y=Math.atan2(nx,nz);m.name='Stadium board';t.group.add(m);return m
 }
 /* plain lettering for board(): one line, as large as fits */
 const text=(str,{bg='#10243c',ink='#fff',font='"Barlow Condensed",Arial,sans-serif',weight=700,pad=.06}={})=>(c,w,h)=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}let z=h*.86;c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';do{c.font=`${weight} ${z}px ${font}`;z*=.95}while(c.measureText(str).width>w*(1-pad*2));c.fillText(str,w/2,h*.53)};
 /* a bank of floodlights on a face: rows x cols lamps in the current frame at u0..u1, y0..y1, d */
 function lamps(g,u0,u1,y0,y1,d,rows,cols){
  g.box(u0,u1,y0,y1,d-.35,d,0x53585c,0,'');if(g.lod)return g.face(u0,u1,y0,y1,d+.05,0xf4f1e2,S.lamp,[[0,0],[cols,0],[cols,rows],[0,rows]]);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const u=lerp(u0,u1,(i+.5)/cols),y=lerp(y0,y1,(j+.5)/rows),r=Math.min((u1-u0)/cols,(y1-y0)/rows)*.42,P=[];for(let k=0;k<8;k++)P.push([u+Math.cos(k*TAU/8)*r,y+Math.sin(k*TAU/8)*r,d+.12]);g.poly(P,[0,0,1],0xf8f6ea,S.lamp,P.map(()=>[.5,.5]))}
 }

 /* ---------- hooks ---------- */
 const wrap=(o,k,fn)=>{const f=o[k];o[k]=function(...a){return fn.call(this,f,a)}};
 function grade(D,t){
  if(!D||!t)return;const X=t.i*128,Z=t.j*128;
  for(const o of Object.values(list)){
   if(!near(o,X+64,Z+64,70))continue;
   if(o.drop&&D.b)D.b=D.b.filter(b=>!o.drop.includes(b[3]));
   // The survey splits a stadium into several outlines: one model, on the largest.
   if(o.open&&D.b){const w=b=>{const X=b[1][0].map(p=>p[0]),Z=b[1][0].map(p=>p[1]);return (Math.max(...X)-Math.min(...X))*(Math.max(...Z)-Math.min(...Z))},P=D.b.filter(b=>b[3]===o.fid);
    if(P.length>1){const keep=P.reduce((a,b)=>w(b)>w(a)?b:a);D.b=D.b.filter(b=>b[3]!==o.fid||b===keep)}}
   if(D.h)for(const L of o.level||[])for(let n=0;n<1089;n++){const x=X+n%33*4,z=Z+Math.floor(n/33)*4;if(inside(L.ring,x,z))D.h[n]=Math.round(L.y*100)}
  }
 }
 if(on){
  wrap(Rails,'footprints',function(f,a){const r=f.apply(this,a);grade(...a);return r});
  wrap(CityParks,'floor',function(f,a){return f.apply(this,a)??floor(...a)});
  // An open stadium's outline is no wall: its colliders start far above everybody.
  wrap(OuterLandmarks,'lift',function(f,a){return byFid[a[0]]?.open||ruins.has(byFid[a[0]]?.id)?1e6:f.apply(this,a)});
  if(typeof CityTrees!=='undefined')wrap(CityTrees,'list',function(f,a){const r=f.apply(this,a),L=Object.values(list).filter(o=>o.area&&near(o,a[0]*128+64,a[1]*128+64,70));return L.length?r.filter(([,x,z])=>!L.some(o=>inside(o.area,x,z))):r});
  wrap(Rebuild,'boot',async function(f,a){
   const p=new URLSearchParams(location.search).get('stadium');for(const o of Object.values(list))if(o.start){const [x,z,yaw,y,pitch]=o.start;Rebuild.starts.push([(o.label||'Stadium')+' · '+o.name,x,z,0,yaw,y,pitch])}
   const r=await f.apply(this,a),o=list[p];if(o?.start){const [x,z,yaw,y,pitch]=o.start;await Rebuild.start(0,[o.name,x,z,0,yaw,y,pitch])}return r})
 }
 // ruins: ids of stadiums that are gone (js/river-city.js). Rebuild.reload() their tiles after a change.
 return {add,list,ruins,near,tier,slab,ramp,edges,along,field,board,text,lamps,speckle,solid,quad,tri,floor,inside,canvas,CON,on}
})();
