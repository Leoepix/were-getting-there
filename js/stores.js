/* stores.js: shops you walk into through the door of the real building.

   Nothing is teleported. The models already draw a shop front with a door
   (BlockTypes' shop()); each front is a "bay", and model-stream.js hands over the
   bays and signs of every building in t.stores. When the player comes near:
     plan()  gives each named door the biggest room that fits behind it, inside the
             surveyed outline, clear of its neighbours and of the ground;
     raise() builds that room and its furniture a few milliseconds a frame;
     open()  takes the door and the glass out of the building's own mesh, lets the
             outline's wall end at the doorway and gives the room its own walls.
   Walking away undoes it. What stands inside each kind of shop, and what it sells,
   is store-kinds.js. The furniture is raw/blender/stores.py. ?nostores turns it off.

   A room's own frame: its middle is the doorway on the building line, +x runs
   along the front to the right of somebody inside looking out, +z points out at
   the street. `v` is how far in, so z = -v. */
'use strict';
const Stores=(()=>{
 const T=T3,P=Game.P,on=!/[?&]nostores\b/.test(typeof location==='undefined'?'':location.search);
 const SEE=27,GONE=35,MOST=7,BUDGET=3.5,STEP=.4,WALL=.12;   /* metres, metres, rooms, ms a frame, highest step in */
 /* what the made-up signs on unnamed corner stores sell (SHOPN) */
 const MADE='diddnxxClzdtfm';
 let root=null,ready=false,loading=false,job=null,wait=0,inside=null,line=null,near=null,glass=null,colors=[];
 const API={get inside(){return inside},get near(){return near},get ready(){return ready}};
 const live=new Set(),away=new Set(),   /* away: names whose building has a room of its own (bar-rooms.js) */
  stats={built:0,worst:0,closed:0};

 async function load(){
  if(loading||!on)return;loading=true;
  await new Promise(r=>{const s=document.createElement('script');s.src='js/meshesstores.js';s.onload=s.onerror=r;document.head.append(s)});
  const D=window.MESHDSTORES;if(!D)return;await unpackKit(D);D.bin=null;colors=D.colors;
  for(const k in D.dir){const p=KIT.m[k].p,b=[1e9,-1e9,1e9,-1e9,-1e9];for(let i=0;i<p.length;i+=3){b[0]=Math.min(b[0],p[i]);b[1]=Math.max(b[1],p[i]);b[2]=Math.min(b[2],p[i+2]);b[3]=Math.max(b[3],p[i+2]);b[4]=Math.max(b[4],p[i+1])}KIT.m[k].b=b}
  root=new T.Group();root.name='Stores';ready=true
 }

 /* ---------- shapes: positions, normals, colours and glow in the room's own frame ---------- */
 class Shape{
  constructor(){this.p=[];this.n=[];this.c=[];this.g=[];this.i=[]}
  quad(a,b,c,d,n,col,glow=.3){
   const k=this.p.length/3,q=C(col),s=.84+.16*n[1]+.07*n[0];this.p.push(...a,...b,...c,...d);
   for(let i=0;i<4;i++){this.n.push(...n);this.c.push(q.r*s,q.g*s,q.b*s);this.g.push(glow)}
   const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   x*n[0]+y*n[1]+z*n[2]>=0?this.i.push(k,k+1,k+2,k,k+2,k+3):this.i.push(k,k+2,k+1,k,k+3,k+2)
  }
  box(x0,x1,y0,y1,z0,z1,col,glow){
   for(const [s,x] of [[-1,x0],[1,x1]])this.quad([x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1],[s,0,0],col,glow);
   for(const [s,y] of [[-1,y0],[1,y1]])this.quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,s,0],col,glow);
   for(const [s,z] of [[-1,z0],[1,z1]])this.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,s],col,glow)
  }
  /* an upright wall at z with openings [x0,x1,y0,y1], seen from side s */
  wall(x0,x1,y0,y1,z,s,holes,col,glow){
   const ys=[...new Set([y0,y1,...holes.flatMap(h=>[h[2],h[3]])])].filter(y=>y>=y0&&y<=y1).sort((a,b)=>a-b),put=(a,b,c,d)=>this.quad([a,c,z],[b,c,z],[b,d,z],[a,d,z],[0,0,s],col,glow);
   for(let i=1;i<ys.length;i++){const a=ys[i-1],b=ys[i];if(b-a<1e-4)continue;let x=x0;
    for(const h of holes.filter(h=>h[2]<b-1e-4&&h[3]>a+1e-4).sort((p,q)=>p[0]-q[0])){if(h[0]>x+1e-4)put(x,Math.min(h[0],x1),a,b);x=Math.max(x,h[1])}
    if(x<x1-1e-4)put(x,x1,a,b)}
  }
  /* a model at x, y, z turned by a; paint replaces colour slots */
  model(m,x,y,z,a,paint={},k=1){
   const c=Math.cos(a),s=Math.sin(a),b=this.p.length/3,cols={};
   for(let i=0;i<m.nv;i++){
    const u=m.p[i*3]*k,h=m.p[i*3+1]*k,w=m.p[i*3+2]*k,nu=m.n[i*3],nh=m.n[i*3+1],nw=m.n[i*3+2],l=m.s[i],q=cols[l]??=C(paint[l]??colors[l]),nx=nu*c+nw*s,sh=.82+.18*nh+.07*nx;
    this.p.push(x+u*c+w*s,y+h,z-u*s+w*c);this.n.push(nx,nh,-nu*s+nw*c);this.c.push(q.r*sh,q.g*sh,q.b*sh);this.g.push(l===10?1.5:l===9?.9:.3)
   }
   for(const i of m.i)this.i.push(b+i)
  }
  mesh(mat){
   const g=new T.BufferGeometry();for(const [k,v,n] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['glow',this.g,1]])g.setAttribute(k,new T.BufferAttribute(Float32Array.from(v),n));
   g.setIndex(new T.BufferAttribute(Uint32Array.from(this.i),1));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.receiveShadow=true;return m
  }
 }

 /* ---------- which doors lead somewhere ---------- */
 function plan(S){
  const {b}=S,D=S.bays.filter(v=>v.half).map(v=>{const [ox,oz,ux,uz,nx,nz]=v.e;return {v,x:ox+ux*v.m,z:oz+uz*v.m,nx,nz}}),pairs=[],units=[];
  // the owner of a name on two streets needs one door
  const key=s=>S.named?s.n+'|'+s.r?.x:s,taken=new Set(),done=new Set();
  for(const s of S.signs)for(const d of D){const l=Math.hypot(s.x-d.x,s.z-d.z);if(s.e.n[0]*d.nx+s.e.n[1]*d.nz>.8&&l<9)pairs.push([l,s,d])}
  pairs.sort((a,c)=>a[0]-c[0]);
  const give=(s,d)=>{taken.add(d);done.add(key(s));d.s=s;units.push(d)};
  for(const [,s,d] of pairs)if(!taken.has(d)&&!done.has(key(s)))give(s,d);
  if(S.named)for(const s of S.signs)if(!done.has(key(s))){let best=null,l=60;for(const d of D){const q=Math.hypot(s.x-d.x,s.z-d.z);if(!taken.has(d)&&q<l){l=q;best=d}}if(best)give(s,best)}
  const rooms=[];
  for(const d of units){
   if(S.named&&away.has(d.s.n)){stats.closed++;continue}
   const v=d.v,s=d.s,U={S,v,x:d.x,z:d.z,n:[d.nx,d.nz],a:[d.nz,-d.nx],k:S.named?s.k:MADE[s.g],name:S.named?s.n:SHOPN[s.g].replace(/’/g,'’'),seed:(b.seed*7+Math.round(d.x*3+d.z*5)>>>0)%99991};
   if(API.swap)U.k=API.swap(U.k,U);
   U.to=(x,z)=>[(x-U.x)*U.a[0]+(z-U.z)*U.a[1],-((x-U.x)*U.n[0]+(z-U.z)*U.n[1])];U.at=(x,vv)=>[U.x+U.a[0]*x-U.n[0]*vv,U.z+U.a[1]*x-U.n[1]*vv];
   // every bay on this wall, in the room's frame, left to right
   U.bays=S.bays.filter(o=>o.e[4]*d.nx+o.e[5]*d.nz>.99).map(o=>{const p=U.to(o.e[0]+o.e[2]*o.u0,o.e[1]+o.e[3]*o.u0),q=U.to(o.e[0]+o.e[2]*o.u1,o.e[1]+o.e[3]*o.u1);return {o,x0:Math.min(p[0],q[0]),x1:Math.max(p[0],q[0]),v:p[1]}}).filter(o=>Math.abs(o.v)<.1).sort((p,q)=>p.x0-q.x0);
   // half way to the next shop's door, at the edge of a bay
   let L=-9,R=9;for(const e of units){if(e===d)continue;const [x,w]=U.to(e.x,e.z);if(Math.abs(w)>.3||e.nx*d.nx+e.nz*d.nz<.99)continue;let cut=x/2,best=1e9;for(const q of U.bays)for(const c of [q.x0,q.x1])if(c/x>.1&&c/x<.9&&Math.abs(c-x/2)<best){best=Math.abs(c-x/2);cut=c}if(x<0)L=Math.max(L,cut);else R=Math.min(R,cut)}
   if(room(U,b,L,R,rooms)){rooms.push(U.quad);S.units.push(U)}else stats.closed++
  }
 }
 /* the largest rectangle behind the door */
 function room(U,b,L,R,others){
  const v=U.v,[wide,deep]=StoreKinds.size(U.k),half=v.half+.12,rings=b.rings.map(r=>r.map(p=>U.to(...p))),quads=others.map(r=>r.map(p=>U.to(...p)));
  const cross=(r,w)=>{const o=[];r.forEach((p,i)=>{const q=r[(i+1)%r.length];if(p[1]>w!==q[1]>w)o.push(p[0]+(q[0]-p[0])*(w-p[1])/(q[1]-p[1]))});return o};
  let l=L+.05,r=R-.05,hi=-1e9,best=null;
  for(let w=.2;w<=deep;w+=.3){
   const X=rings.flatMap(q=>cross(q,w));if(X.filter(x=>x>0).length%2===0)break;
   for(const q of quads){const o=cross(q,w);if(o.length&&Math.min(...o)<0&&Math.max(...o)>0){X.length=0;break}X.push(...o)}
   if(!X.length)break;
   for(const x of X)if(x<0)l=Math.max(l,x+WALL+.03);else r=Math.min(r,x-WALL-.03);
   if(l>-half||r<half)break;
   for(const x of [l,(l+r)/2,r])hi=Math.max(hi,Rebuild.surface(...U.at(x,w)));
   if(hi+.05>v.gy+STEP)break;
   let x0=l,x1=r;if(x1-x0>wide){const c=clamp(0,x0+wide/2,x1-wide/2);x0=c-wide/2;x1=c+wide/2}
   const area=(x1-x0)*w;if(x1-x0>=2.5&&w>=3&&(!best||area>best.area))best={area,x0,x1,D:w,hi}
  }
  if(!best)return false;
  U.L=best.x0;U.R=best.x1;U.D=best.D;U.F=Math.max(v.gy+.03,best.hi+.05);U.head=v.head;U.C=Math.max(U.F+2.55,v.head+.12);U.top=Math.min(v.gy+2.3,v.head);
  if(U.top-U.F<1.8||U.C>b.top+.3)return false;
  U.quad=[[U.L-WALL,0],[U.R+WALL,0],[U.R+WALL,U.D+WALL],[U.L-WALL,U.D+WALL]].map(([x,w])=>U.at(x,w));U.r=Math.hypot(U.R-U.L,U.D);return true
 }

 /* ---------- one room ---------- */
 function* raise(U){
  const s=new Shape(),pane=new Shape(),{L,R,F,C:H,D,v}=U,K=StoreKinds.look(U),hd=v.half,top=U.top;U.cols=[];U.uses=[];U.G=new T.Group();U.G.name='Store';U.extra=[];
  U.G.position.set(U.x,0,U.z);U.G.rotation.y=Math.atan2(U.n[0],U.n[1]);
  // floor
  const f=K.floor;
  if(f[0]==='tile'){const n=Math.ceil((R-L)/.6),m=Math.ceil(D/.6);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const x0=L+i*.6,x1=Math.min(R,x0+.6),z1=-j*.6,z0=Math.max(-D,z1-.6);s.quad([x0,F,z0],[x1,F,z0],[x1,F,z1],[x0,F,z1],[0,1,0],f[1+(i+j)%2],.24)}}
  else if(f[0]==='wood'){const n=Math.ceil((R-L)/.19),q=new T.Color(f[1]);for(let i=0;i<n;i++)for(let z=0,j=0;z<D;j++){const len=j?2.4:1+hash2(i,7)*1.4,x0=L+i*.19,x1=Math.min(R,x0+.19),e=Math.min(D,z+len);s.quad([x0,F,-e],[x1,F,-e],[x1,F,-z],[x0,F,-z],[0,1,0],q.clone().multiplyScalar(.78+.4*hash2(i*13+j,3)),.24);z=e}}
  else s.quad([L,F,-D],[R,F,-D],[R,F,0],[L,F,0],[0,1,0],f[1],.24);
  yield;
  // walls, ceiling, skirting
  const [w1,w2]=K.wall,band=F+1,side=(x,n)=>{s.quad([x,F,-D],[x,F,0],[x,band,0],[x,band,-D],[n,0,0],w2);s.quad([x,band,-D],[x,band,0],[x,H,0],[x,H,-D],[n,0,0],w1);s.box(Math.min(x,x+n*.02),Math.max(x,x+n*.02),band-.04,band+.04,-D,0,K.trim)};
  side(L,1);side(R,-1);s.wall(L,R,F,band,-D,1,[],w2);s.wall(L,R,band,H,-D,1,[],w1);
  s.quad([L,H,-D],[R,H,-D],[R,H,0],[L,H,0],[0,-1,0],K.ceil,.42);
  // the front from inside, with the glass and the doorway left open
  const holes=[[-hd,hd,F,top]],sill=v.gy+.45;
  for(const q of U.bays){const x0=Math.max(L,q.x0+.16),x1=Math.min(R,q.x1-.16);if(x1-x0>.1)holes.push([x0,x1,q.o.gy+.45,q.o.head])}
  s.wall(L,R,F,band,-.02,-1,holes,w2);s.wall(L,R,band,H,-.02,-1,holes,w1);
  // glass where the room is, what was there before where it is not
  for(const q of U.bays){
   if(q.x1<L||q.x0>R)continue;const o=q.o,y0=o.gy+.45,mine=q.o===v,cut=mine?[[-hd,hd,y0,top]]:[];q.cut=1;
   for(const [a,c,into] of [[q.x0,Math.min(q.x1,L),0],[Math.max(q.x0,L),Math.min(q.x1,R),1],[Math.max(q.x0,R),q.x1,0]]){if(c-a<.01)continue;
    if(into)pane.wall(a,c,y0,o.head,.005,1,cut,0xbfd6de,0);else s.wall(a,c,y0,o.head,.005,1,cut,0x2c3a43,.02)}
  }
  // door frame, threshold and step
  const m=K.metal;for(const x of [-hd,hd])s.box(x-.05,x+.05,v.gy-.05,top,-.1,.12,m,.06);s.box(-hd-.05,hd+.05,top-.02,top+.1,-.1,.13,m,.06);
  s.box(-hd,hd,v.gy-.5,F-.005,-.1,.02,0x9a968c,.05);
  // the mat, and ground under the doorway
  s.box(-Math.min(hd,.8),Math.min(hd,.8),F,F+.012,-1.25,-.2,0x2a2c2e,.12);
  yield;
  // door leaves
  U.doors=[];const two=hd>.6,wd=two?hd:hd*2;for(const q of two?[-1,1]:[-1]){
   const l=new Shape(),y0=F+.02,y1=top-.03,z0=-.025,z1=.025,a=q<0?0:-wd,c=a+wd,b=Math.min(a,c)+.01,e=Math.max(a,c)-.01;
   for(const [x0,x1,h0,h1] of [[b,b+.07,y0,y1],[e-.07,e,y0,y1],[b,e,y0,y0+.16],[b,e,y1-.08,y1]])l.box(x0,x1,h0,h1,z0,z1,m,.1);
   const hx=q<0?e-.14:b+.14;for(const z of [-.07,.07])l.box(hx-.015,hx+.015,F+.85,F+1.25,z-.012,z+.012,0xc9ccce,.1);
   const g=new T.Group(),M=l.mesh(MAT.soft),w=new Shape();w.quad([b,y0,0],[e,y0,0],[e,y1,0],[b,y1,0],[0,0,1],0xbfd6de,0);const W2=w.mesh(glass);g.add(M,W2);g.position.set(q*hd,0,.03);g.userData.q=q;U.G.add(g);U.doors.push(g)
  }
  U.swing=0;
  // the furniture
  const put=layout(U,s,K);yield* StoreKinds.fill(U,put,K);
  // its name on the back wall
  if(H-F>2.9&&StoreKinds.board(U)){const Q=new Quads(1),w=Math.min(R-L-.6,3.8,(H-F-2.3)*8);Q.add((L+R)/2,Math.min(H-w/16-.08,F+2.32+(H-F-2.32)/2),-D+.05,0,w,w/8,0);const n=Q.mesh(nameMat([U.name]));n.userData.own=1;U.G.add(n)}
  yield;U.G.add(U.body=s.mesh(MAT.soft));yield;const g=pane.mesh(glass);g.renderOrder=2;U.G.add(g)
 }
 /* puts models down where there is room for them, and remembers what is solid */
 function layout(U,s,K){
  const {L,R,F,D}=U,busy=[],hit=(q,m=0)=>busy.some(b=>q[0]<b[1]-m&&q[1]>b[0]+m&&q[2]<b[3]-m&&q[3]>b[2]+m);
  /* x0,x1,v0,v1 of a model turned by a */
  const foot=(n,a)=>{const [x0,x1,z0,z1]=KIT.m[n].b,c=Math.round(Math.cos(a)),d=Math.round(Math.sin(a));const X=[x0*c+z0*d,x1*c+z1*d,x0*c+z1*d,x1*c+z0*d],Z=[-x0*d+z0*c,-x1*d+z1*c,-x0*d+z1*c,-x1*d+z0*c];return [Math.min(...X),Math.max(...X),-Math.max(...Z),-Math.min(...Z)]};
  const put=(n,x,v,a=0,o={})=>{
   const f=foot(n,a),q=[x+f[0],x+f[1],v+f[2],v+f[3]],m=KIT.m[n];
   if(!o.free&&(q[0]<L-.01||q[1]>R+.01||q[2]<-.01||q[3]>D+.01||hit(q,.02)))return null;
   s.model(m,x,F+(o.y||0),-v,a,{0:K.accent,1:K.trim,...o.paint},o.k);
   if(!o.y&&!o.soft&&m.b[4]>.2){busy.push(q);U.cols.push([(q[0]+q[1])/2,(q[2]+q[3])/2,(q[1]-q[0])/2,(q[3]-q[2])/2,m.b[4]])}
   return q
  };
  return Object.assign(put,{s,busy,hit,foot,U,keep:(...q)=>busy.push(q)})
 }

 /* ---------- opening and closing ---------- */
 const back=o=>{for(const k of o.k){const a=COL.get(k);if(a){if(!a.includes(o))a.push(o)}else COL.set(k,[o])}};
 /* take the door and the glass out of the building's mesh: flat triangles in the index */
 function carve(U){
  const m=U.S.c.mesh,g=m.geometry,I=g.index,p=g.attributes.position.array,k=g.attributes.skin.array;U.near=m;U.was=[];
  for(const q of U.bays){
   if(!q.cut)continue;const o=q.o,e=(m.userData.bays||[]).find(w=>Math.abs(w.e[0]+w.e[2]*w.m-o.e[0]-o.e[2]*o.m)<.05&&Math.abs(w.e[1]+w.e[3]*w.m-o.e[1]-o.e[3]*o.m)<.05);if(!e)continue;
   const [ox,oz,ux,uz,nx,nz]=e.e,door=o===U.v;let lo=1e9,hi=0;
   for(let i=e.from;i<e.to;i+=3){
    let glassy=true,leaf=door,bar=door;
    for(let j=0;j<3;j++){const a=I.array[i+j]*3,x=p[a]-ox,z=p[a+2]-oz,y=p[a+1],u=x*ux+z*uz-e.m,d=x*nx+z*nz;
     if(Math.floor(k[a]+.5)!==4||Math.abs(d)>.05)glassy=false;
     if(Math.abs(u)>e.half+.08||d<.09||d>.3||y>e.gy+2.34)leaf=false;
     if(Math.abs(u)>e.half-.02||d>.08||d<-.01||y<e.gy+.4)bar=false}
    if(glassy||leaf||bar){U.was.push(i,I.array[i+1],I.array[i+2]);I.array[i+1]=I.array[i+2]=I.array[i];lo=Math.min(lo,i);hi=Math.max(hi,i+3)}
   }
  }
  I.needsUpdate=true
 }
 function mend(U){
  if(U.near&&U.near===U.S.c.mesh&&U.was){const I=U.near.geometry.index;for(let i=0;i<U.was.length;i+=3){I.array[U.was[i]+1]=U.was[i+1];I.array[U.was[i]+2]=U.was[i+2]}I.needsUpdate=true}
  U.near=null
 }
 /* The surveyed wall stops either side of every open door. Shops in one building share their walls. */
 function walls(S,lost){
  S.solid?.forEach(rmCol);if(!lost)S.gone?.forEach(back);S.solid=[];S.gone=[];if(lost)return;
  const D=S.units.filter(U=>U.on);if(!D.length)return;
  for(const o of S.t.colO){
   if(o.fid!==S.b.fid)continue;const cut=[];
   for(const U of D){const dx=U.x-o.x,dz=U.z-o.z,u=dx*o.c-dz*o.s;if(Math.abs(U.a[0]*o.c-U.a[1]*o.s)>.95&&Math.abs(dx*o.s+dz*o.c)<.35&&Math.abs(u)<o.w+U.v.half)cut.push([u-U.v.half,u+U.v.half,U.top])}
   if(!cut.length)continue;rmCol(o);S.gone.push(o);cut.sort((a,b)=>a[0]-b[0]);
   const add=(a,b,y0)=>{a=Math.max(a,-o.w);b=Math.min(b,o.w);if(b-a<.02)return;const u=(a+b)/2,q=addCol(o.x+u*o.c,o.z-u*o.s,(b-a)/2,o.d,Math.atan2(o.s,o.c),o.tag);q.y0=y0;q.y1=o.y1;q.fid=o.fid;S.solid.push(q)};
   let u=-o.w;for(const [a,b,y] of cut){add(u,a,o.y0);add(a,b,y);u=b}add(u,o.w,o.y0)
  }
 }
 function open(U){
  carve(U);const {S,L,R,F,C:H,D,v}=U,ry=Math.atan2(-U.a[1],U.a[0]),t=S.t;U.solid=[];U.on=true;walls(S);
  const add=(x,w,hw,hd,y0,y1,tag='tower')=>{const [X,Z]=U.at(x,w),o=addCol(X,Z,hw,hd,ry,tag);o.y0=y0;o.y1=y1;U.solid.push(o);return o};
  const mid=(L+R)/2,hw=(R-L)/2;
  add(L-.06,D/2,.06,D/2+.1,F-1,H+.2);add(R+.06,D/2,.06,D/2+.1,F-1,H+.2);add(mid,D+.06,hw+.1,.06,F-1,H+.2);add(mid,D/2,hw,D/2,H,H+.25);
  for(const [x,w,a,d,h] of U.cols)add(x,w,a,d,F-.5,F+h,'prop');
  if(root.parent!==W.city)W.city.add(root);root.add(U.G);live.add(U);stats.built++
 }
 function close(U,lost){
  if(job?.U===U)job=null;live.delete(U);U.on=false;U.solid?.forEach(rmCol);
  if(!lost)mend(U);if(U.solid)walls(U.S,lost);U.solid=null;if(U.G){U.G.removeFromParent();U.G.traverse(o=>{if(!o.isMesh||o.userData.keep)return;if(!o.geometry.userData.shared)o.geometry.dispose();if(o.userData.own){o.material.map?.dispose();o.material.dispose()}});U.G=null}
  if(near?.U===U)near=null;if(inside===U)inside=null
 }
 /* May this one be open now? Only where the closest version of the building is drawn. */
 const can=(U,tiles)=>tiles.get(tkey(U.S.t.i,U.S.t.j))===U.S.t&&U.S.c.level===0&&U.S.c.mesh;
 const far=(U,p)=>{const [x,w]=U.to(p.x,p.z);return Math.hypot(Math.max(U.L-x,0,x-U.R),Math.max(-w,0,w-U.D))};
 const holds=(U,x,z,m=0)=>{const [a,w]=U.to(x,z);return a>U.L-m&&a<U.R+m&&w>-m&&w<U.D+m};
 function update(tiles,p,all){
  if(!on)return;if(!ready){load();return}
  const t0=performance.now();
  for(const U of [...live])if(!can(U,tiles)||U.near!==U.S.c.mesh){const lost=tiles.get(tkey(U.S.t.i,U.S.t.j))!==U.S.t;close(U,lost)}
  if(job&&!can(job.U,tiles))drop();
  const fast=typeof Pace!=='undefined'&&Pace.speed>16;
  if(all||!job&&(++wait%6===0)){
   const want=[];
   for(const t of tiles.values()){if(!t.stores?.length||Math.hypot(Math.max(0,Math.abs(t.i*128+64-p.x)-64),Math.max(0,Math.abs(t.j*128+64-p.z)-64))>GONE+20)continue;
    for(const S of t.stores){if(S.c.level!==0||!S.c.mesh||Math.hypot(S.b.cx-p.x,S.b.cz-p.z)>GONE+S.b.reach*1.5)continue;if(!S.units){S.units=[];plan(S)}for(const U of S.units){const d=far(U,p)+(p.y===undefined?0:Math.max(0,Math.abs(p.y-U.F)-6));if(d<(U.on?GONE:SEE))want.push([d,U])}}}
   want.sort((a,b)=>a[0]-b[0]);const keep=new Set(want.slice(0,MOST).map(w=>w[1]));
   for(const U of [...live])if(!keep.has(U)&&U!==inside)close(U);
   const next=!fast&&want.slice(0,MOST).find(([,U])=>!U.on);
   if(all){for(const [,U] of want.slice(0,MOST))if(!U.on){for(const _ of raise(U));open(U)}}
   else if(next)job={U:next[1],it:raise(next[1])}
  }
  if(job){let r;do r=job.it.next();while(!r.done&&performance.now()-t0<BUDGET);if(r.done){const U=job.U;job=null;open(U)}}
  if(!all)stats.worst=Math.max(stats.worst,performance.now()-t0)
 }
 function drop(){const U=job.U;job=null;if(U.G){U.G.traverse(o=>{if(o.isMesh&&!o.geometry.userData.shared)o.geometry.dispose()});U.G=null}}

 /* ---------- standing in one ---------- */
 function floor(x,z,h){
  for(const U of live)if(h>U.F-.6&&h<U.C&&holds(U,x,z,.06))return U.F;
  return null
 }
 /* every frame: doors, the people in there, and the line about E */
 function tick(dt,foot){
  if(!ready)return;inside=null;
  for(const U of live){
   const [x,w]=U.to(P.x,P.z);if(holds(U,P.x,P.z,.05)&&P.y>U.F-.5&&P.y<U.C)inside=U;
   // away from whoever comes through
   const by=Math.hypot(x,w)<2.3&&Math.abs(P.y-U.F)<2,k=by?(U.way??=w<0?-1:1):(U.way=null,0);U.swing=damp(U.swing,k,by?9:4,dt);
   for(const g of U.doors)g.rotation.y=g.userData.q*U.swing*1.45;
   if(U.folk)StoreKinds.live(U,dt,x,w)
  }
  near=null;let say='';
  if(inside&&foot&&!Hero.down){
   const U=inside,[x,w]=U.to(P.x,P.z),s=Math.sin(P.yaw),c=Math.cos(P.yaw),fx=-(s*U.a[0]+c*U.a[1]),fw=s*U.n[0]+c*U.n[1];let best=1e9;
   for(const u of U.uses){const dx=u.x-x,dw=u.v-w,d=Math.hypot(dx,dw);if(d>u.r)continue;const f=d>.3?(dx*fx+dw*fw)/d:1;if(f<(u.f??.1))continue;const q=d*(1.6-f)+(u.last||0);if(q<best){best=q;near={U,u}}}
   if(near)say='E · '+near.u.say(U)
  }
  if(!line&&say)line=Hud.line();if(line)Hud.ask(line,document.querySelector('dialog[open]')?'':say)
 }
 if(on&&typeof addEventListener!=='undefined'){
  glass=new T.MeshStandardMaterial({color:0xcfe2ea,transparent:true,opacity:.13,roughness:.06,metalness:.1,side:T.DoubleSide,depthWrite:false});
  addEventListener('keydown',e=>{
   if(e.code!=='KeyE'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!near||Trouble.hand()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel'))return;
   e.stopImmediatePropagation();e.preventDefault();near.u.act(near.U)
  },true)
 }
 /* Dev mode and the gun shops' pins: to the front of the nearest shop of a kind that has a door. */
 async function go(k,skip=0){
  const l=ShopNames.every(k).sort((a,b)=>Math.hypot(a[1]-P.x,a[2]-P.z)-Math.hypot(b[1]-P.x,b[2]-P.z));
  for(const [n,x,z] of l.slice(skip,skip+12)){
   await Rebuild.go({n,x,z,street:1});if(await front(n,x,z))return n
  }
  return null
 }
 async function front(n,x,z){
  const p={x,y:0,z},i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const S of Rebuild.tiles.get(tkey(a,b))?.stores||[]){
   if(!S.signs.some(s=>s.n===n))continue;if(!S.units){S.units=[];plan(S)}
   const U=S.units.find(u=>u.name===n);if(!U)continue;const [X,Z]=U.at(0,-2.6);
   return Rebuild.go({n,x:X,y:U.v.gy,z:Z,a:Math.atan2(U.n[0],U.n[1])})
  }
  return false
 }
 /* the doorway of a shop on the quest list, once its building is there */
 function door(q){
  const t=Rebuild.tiles.get(tkey(Math.floor(q.x/128),Math.floor(q.z/128)));if(!t?.stores)return q.door||null;
  if(q.from!==t){q.from=t;for(const S of t.stores)if(S.signs.some(s=>s.n===q.n)){if(!S.units){S.units=[];plan(S)}const U=S.units.find(u=>u.name===q.n);if(U)q.door={n:q.n,x:U.x,y:U.F,z:U.z}}}
  return q.door||null
 }
 /* swap(kind, room): another kind of shop in a certain room (the clinics of sick-city.js) */
 return Object.assign(API,{on,door,update,tick,floor,go,front,shut:close,live,stats,plan,Shape})
})();
