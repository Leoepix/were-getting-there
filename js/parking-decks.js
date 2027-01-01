/* The city's parking garages as places to walk up through: flat floors, one
   stack of ramps, open sides, stalls and cars, a roof to stand on.
   raw/industry/parking.py lays each one out from its surveyed outline
   (map/parking.json); heights come from the ground when its tile is built.
   The outside is drawn with the other buildings (PlaceTypes.KINDS.parking), the
   inside and its colliders only near the player. ?noparkingdecks turns it off. */
'use strict';
const ParkingDecks=(()=>{
 const T=T3,S=FINISH,old=PlaceTypes.KINDS.parking,on=typeof location==='undefined'||!new URLSearchParams(location.search).has('noparkingdecks');
 const INSIDE=250,CARS=125,SOLID=45,SLAB=.32,LIP=.85,WHITE=0xefeae0,PAINT=0xd9d6cb,YELLOW=0xe0b22c,cell=new Map(),live=new Map(),stats={built:0,worst:0,triangles:0,cars:0};
 const {outline,cap,within}=BlockTypes.parts,put=Rowhomes.put,open=e=>e.f||e.yard;
 let data={},root=null,geo=null,job=null;
 /* no texture inside, so a plain material: many floors are on screen at once */
 let mat;const flatMat=()=>mat??=new T.MeshLambertMaterial({vertexColors:true});
 async function init(){
  if(!on)return;data=await fetch('map/parking.json').then(r=>r.json());
  if(typeof CityTrees==='undefined')return;
  // No street tree in a driveway: the way in, from the street to the first aisle.
  const list=CityTrees.list,ways=[];for(const L of Object.values(data)){const c=Math.cos(L.a),s=Math.sin(L.a),w=L.way.map(([u,d])=>[u*c-d*s,u*s+d*c]);for(let i=1;i<w.length;i++)ways.push([...w[i-1],...w[i]])}
  CityTrees.list=(i,j)=>{const near=ways.filter(w=>Math.abs(w[0]-i*128-64)<110&&Math.abs(w[1]-j*128-64)<110),T=list(i,j);
   return near.length?T.filter(([,x,z])=>!near.some(([a,b,p,q])=>{const u=p-a,v=q-b,f=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1));return (a+u*f-x)**2+(b+v*f-z)**2<9})):T}
 }
 const get=fid=>live.get(fid)||null,has=fid=>!!data[fid];

 /* ---------- one garage: called as its tile is built, before it is drawn ---------- */
 function begin(t,fid,rings,top){
  const L=data[fid];if(!L)return null;
  const c=Math.cos(L.a),s=Math.sin(L.a),loc=([x,z])=>[x*c+z*s,z*c-x*s],D={fid,t,L,c,s,stalls:L.stalls,in:(u,d)=>within([u,d],D.rings[0])&&!D.rings.slice(1).some(r=>within([u,d],r)),rings:rings.map(r=>r.map(loc)),top,roof:top-1.05,cols:[],solid:false,y:(u,d)=>Rebuild.surface(u*c-d*s,u*s+d*c),world:(u,d)=>[u*c-d*s,u*s+d*c]};
  const R=D.rings[0],U=R.map(p=>p[0]),V=R.map(p=>p[1]);[D.u0,D.u1,D.d0,D.d1]=[Math.min(...U),Math.max(...U),Math.min(...V),Math.max(...V)];
  let hi=-1e9,lo=1e9;const see=(u,d)=>{const y=D.y(u,d);hi=Math.max(hi,y);lo=Math.min(lo,y)};
  R.forEach(p=>see(...p));for(let u=D.u0+3;u<D.u1;u+=6)for(let d=D.d0+3;d<D.d1;d+=6)if(D.in(u,d))see(u,d);
  D.low=lo;D.high=hi;const rise=D.roof-hi;D.n=Math.max(1,Math.min(Math.round(rise/3.1),Math.floor(rise/2.75)));D.fh=rise/D.n;D.Y=k=>hi+k*D.fh;
  const [a,b,p,q]=L.ramp;Object.assign(D,{a,b,p,q,foot:D.y(L.flip>0?a:b,(p+q)/2)});
  D.ramp=(k,u)=>{const f=clamp(L.flip>0?(u-a)/(b-a):(b-u)/(b-a));return k?D.Y(k)+f*D.fh:lerp(D.foot,D.Y(1),f)};
  const [x0,z0,x1,z1]=L.b;D.box=L.b;for(let i=Math.floor(x0/64);i<=Math.floor(x1/64);i++)for(let j=Math.floor(z0/64);j<=Math.floor(z1/64);j++){const k=i+'_'+j;if(!cell.has(k))cell.set(k,new Set());cell.get(k).add(D)}
  D.door=L.way[0];D.gate=D.y(...D.door);D.booth=booth(D);D.st=stair(D);live.set(fid,D);return D
 }
 /* The stair: two flights a storey round a middle wall, with a door on every
    level at the same end. t runs from the door end, s across. */
 function stair(D){
  const L=D.L,r=L.stair;if(!r)return null;const [u0,u1,d0,d1]=r,long=u1-u0>=d1-d0,len=long?u1-u0:d1-d0,wid=long?d1-d0:u1-u0,land=len>5?1.3:1.1;if(wid<2.6||len<4.2)return null;
  const car=([u,d],b)=>u+1.35>b[0]&&u-1.35<b[1]&&d+2.5>b[2]&&d-2.5<b[3];let best=null;
  for(const far of [0,1])for(const way of ['end','s0','s1']){
   const P=(t,s)=>{const v=far?len-t:t;return long?[u0+v,d0+s]:[u0+s,d0+v]},B=(t0,t1,s0,s1)=>{const a=P(t0,s0),b=P(t1,s1);return [Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])]};
   const out=way==='end'?B(-1.5,0,wid/2-.6,wid/2+.6):way==='s0'?B(.05,land,-1.5,0):B(.05,land,wid,wid+1.5),bump=(b,m)=>b[1]>out[0]-m&&b[0]<out[1]+m&&b[3]>out[2]-m&&b[2]<out[3]+m;
   if(![0,1].every(i=>[0,1].every(j=>D.in(out[i],out[2+j])))||bump(L.ramp,.4)||L.cols.some(([u,d])=>bump([u-.3,u+.3,d-.3,d+.3],0))||D.booth&&bump([D.booth[0]-.6,D.booth[0]+.6,D.booth[1]-.9,D.booth[1]+.9],.1))continue;
   const cost=L.stalls.filter(q=>car(q,out)).length+(way==='end'?.2:0);if(!best||cost<best.cost)best={cost,out,P,B,way,len,wid,land,to:(u,d)=>{const v=long?u-u0:d-d0;return [far?len-v:v,long?d-d0:u-u0]}}
  }
  if(!best)return null;
  D.stalls=L.stalls.filter(q=>!car(q,best.out));const q=best.B(0,land,0,wid);best.base=Math.max(D.y(q[0],q[2]),D.y(q[1],q[2]),D.y(q[0],q[3]),D.y(q[1],q[3]))+.05;best.box=r;
  // on a slope: no more than a kerb up from the doorway
  best.base=Math.min(best.base,D.y((best.out[0]+best.out[1])/2,(best.out[2]+best.out[3])/2)+.18);
  best.Y=k=>k?D.Y(k):best.base;return best
 }
 function* treads(D,t,s){ // every height the stair has at one spot
  const S=D.st,f=clamp((t-S.land)/(S.len-2*S.land)),up=s<S.wid/2;
  for(let k=0;k<=D.n;k++){const a=S.Y(k),h=k<D.n?(S.Y(k+1)-a)/2:0;if(t<=S.land)yield a;else if(k<D.n)yield up?a+f*h:a+2*h-f*h;}
 }
 /* walls with the doorways left out, as [t0,t1,s0,s1]; W is how thick */
 function shaft(S,W=.12){
  const m=S.wid/2,g=S.way==='end'?[m-.5,m+.5]:[.14,S.land-.02],w=[[S.len-W,S.len,0,S.wid]];
  if(S.way==='end')w.push([0,W,0,g[0]],[0,W,g[1],S.wid]);else w.push([0,W,0,S.wid]);
  for(const [k,a,b] of [['s0',0,W],['s1',S.wid-W,S.wid]])if(S.way===k)w.push([g[1],S.len,a,b]);else w.push([0,S.len,a,b]);
  return {walls:w,door:S.way==='end'?[0,W,...g]:S.way==='s0'?[...g,0,W]:[...g,S.wid-W,S.wid]}
 }
 function end(D){for(const l of cell.values())l.delete(D);harden(D,false);drop(D,'inner');drop(D,'cars');if(job?.D===D)job=null;live.delete(D.fid)}
 /* the outline wall that has the way in: two pieces and a lintel over the gap */
 function wall(t,D,a,b,bottom,top){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],m=D.L.at;
  for(const [p,q,y0] of [[0,m-3.2,bottom],[m-3.2,m+3.2,D.gate+2.35],[m+3.2,L,bottom]]){
   if(q-p<.05)continue;const o=addCol(a[0]+u[0]*(p+q)/2,a[1]+u[1]*(p+q)/2,(q-p)/2,.065,Math.atan2(-u[1],u[0]),'tower');o.y0=y0;o.y1=top;o.fid=D.fid;t.colO.push(o)
  }
 }
 /* Where a footbridge meets the roof, its plan has gaps [x, z, half width]:
    the stretches of wall a-b that only reach up to the roof there, as [from, to, open]. */
 function pieces(D,a,b){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],out=[];let at=0;
  const cuts=(D.L.gaps||[]).map(([x,z,w])=>[(x-a[0])*u[0]+(z-a[1])*u[1],Math.abs(-(x-a[0])*u[1]+(z-a[1])*u[0]),w]).filter(([p,off,w])=>off<1.5&&p>-w&&p<L+w).sort((p,q)=>p[0]-q[0]);
  for(const [p,,w] of cuts){const q=Math.max(0,p-w),r=Math.min(L,p+w);if(q>at+.05)out.push([at,q,false]);out.push([q,r,true]);at=r}
  if(at<L-.05)out.push([at,L,false]);return out
 }
 /* the floor within a step of y, or nothing where the street itself is the floor */
 function floor(x,z,y){
  const l=cell.get(Math.floor(x/64)+'_'+Math.floor(z/64));if(!l)return null;
  for(const D of l){
   const u=x*D.c+z*D.s,d=z*D.c-x*D.s;if(!D.in(u,d))continue;
   let best=null;const put=h=>{if(h<=y+.5&&(best===null||h>best))best=h},S=D.st;
   if(S&&u>S.box[0]&&u<S.box[1]&&d>S.box[2]&&d<S.box[3]){for(const h of treads(D,...S.to(u,d)))put(h);if(best!==null)return best;continue}
   if(u>D.a&&u<D.b&&d>D.p&&d<D.q)for(let k=0;k<D.n;k++)put(k?D.ramp(k,u):Math.max(D.ramp(0,u),D.y(u,d)+.04));
   else for(let k=1;k<=D.n;k++)put(D.Y(k));
   if(best!==null)return best
  }
  return null
 }

 /* ---------- the outside, with the other buildings ---------- */
 function shell(g,b,ctx){
  const D=live.get(b.fid);if(!D)return old(g,b,ctx);
  const O=outline(b,ctx),Q=new RNG(b.seed+109),top=b.top;O.area=b.area;
  const con=Q.pick([0xbdb7aa,0xaaa59b,0xc9c1ae]),brick=Q.chance(.35),face=brick?Q.pick([0x8f4a3a,0x9a5342,0xa4614b]):con,kind=brick?S.brick:0,W=D.world(...D.door);
  D.con=con;let gate=null,near=1.5;
  for(const e of O.E){const p=[W[0]-e.a[0],W[1]-e.a[1]],u=p[0]*e.u[0]+p[1]*e.u[1],d=Math.abs(p[0]*e.n[0]+p[1]*e.n[1]);if(u>2&&u<e.w-2&&d<near){near=d;gate=[e,u]}}
  for(const x of O.all){
   put(g,x);const w=x.w,G=gate?.[0]===x?gate[1]:null;
   if(!open(x)&&G===null){g.face(0,w,b.bottom,top,0,con);if(g.lod<2)g.poly([[0,b.bottom,-.02],[w,b.bottom,-.02],[w,top,-.02],[0,top,-.02]],[0,0,-1],con);continue}
   const curb=D.high+.75,cut=G===null?[[0,w]]:[[0,G-3.2],[G+3.2,w]];
   for(const [p,q] of cut){if(q-p<.05)continue;g.lod>1?g.face(p,q,b.bottom,curb,0,con):g.box(p,q,b.bottom,curb,-.18,0,con,0,'')}
   for(let k=0;k<D.n;k++){
    const lo=D.Y(k+1)-.5,hi=k===D.n-1?top:D.Y(k+1)+LIP;
    if(g.lod>1){g.face(0,w,k?D.Y(k)+LIP:curb,lo,-.02,0x25272a);g.face(0,w,lo,hi,0,face,kind)}
    else if(k===D.n-1&&D.L.gaps){for(const [p,q,way] of pieces(D,x.a,x.b))g.box(p,q,lo,way?D.roof:hi,-.18,.12,face,kind,'')}
    else{g.box(0,w,lo,hi,-.18,.12,face,kind,'');if(!g.lod&&k<D.n-1)g.box(0,w,hi,hi+.07,-.22,.16,con,0,'')}
   }
   if(g.lod<2){const m=Math.max(1,Math.round(w/8.5));for(let i=0;i<=m;i++){const u=clamp(w*i/m,.3,w-.3);if(G!==null&&Math.abs(u-G)<3.6)continue;g.box(u-.3,u+.3,b.bottom,top-.05,-.3,.3,con,0,'u')}for(const [p,q,way] of pieces(D,x.a,x.b))if(!way)g.box(p,q,top-.02,top+.06,-.26,.2,con,0,'')}
   if(G===null)continue;
   const gy=D.gate,lo=D.Y(1)-.5,hand=x.u[0]*x.n[1]-x.u[1]*x.n[0]<0?-1:1; // some outlines run the other way round
   if(g.lod>1){g.face(G-3.2,G+3.2,b.bottom,curb,.02,0x25272a);g.box(G-3.4,G+3.4,gy+2.45,Math.min(lo,gy+3),0,.2,YELLOW);continue}
   if(lo>gy+2.5)g.box(G-3.2,G+3.2,gy+2.45,lo+.02,-.18,.1,con,0,'');
   for(const s of [-1,1]){g.box(G+s*3.35-.16,G+s*3.35+.16,b.bottom,Math.max(lo,gy+2.45),-.3,.34,YELLOW,0,'u');g.turn(G+s*2.85,.75,[[.1,gy-.2],[.1,gy+.95],[0,gy+1]],8,YELLOW)}
   // height bar on chains, stripes, and the sign that sticks out over the pavement
   for(const s of [-2.6,2.6])g.bar([G+s,gy+2.2,.42],[G+s,gy+2.6,.42],.02,0x55595c);for(let i=0;i<12;i++)g.box(G-2.9+i*.483,G-2.9+(i+1)*.483,gy+2.02,gy+2.2,.36,.48,i%2?0x1d1f21:YELLOW,0,'');
   const v=G+(G>w/2?-4.1:4.1),h=Math.max(gy+3,D.Y(1)-.3);g.box(v-.1,v+.1,h,h+2.6,.1,1.75,0x245a9c,0,'b');
   for(const s of [-1,1]){const P=(a,c,l,m)=>g.poly([[v+s*.11,h+l,a],[v+s*.11,h+l,c],[v+s*.11,h+m,c],[v+s*.11,h+m,a]],[s,0,0],WHITE),x=a=>.92-s*hand*a;const seg=(a,c,l,m)=>P(Math.min(x(a),x(c)),Math.max(x(a),x(c)),l,m);seg(-.38,-.14,.4,2.2);seg(-.14,.38,1.97,2.2);seg(-.14,.38,1.2,1.42);seg(.16,.38,1.42,1.97)}
   g.box(G-2.6,G+2.6,lo+.1,lo+.95,.12,.2,0x245a9c,0,'b');word(g,'PARKING',G,lo+.24,.21,.085,WHITE,hand)
  }
  g.world();if(g.lod>1)cap(g,O,D.roof,0x8f8d87);
  const st=D.L.stair;g.frame(0,0,D.c,D.s,-D.s,D.c);
  if(st&&D.st&&g.lod<2){const S=D.st,{walls,door}=shaft(S),b=(q,y0,y1)=>{const [a,c,e,f]=S.B(...q);g.box(a,c,y0,y1,e,f,face,kind,'')};for(const w of walls)b(w,D.roof,top+2.1);b(door,D.roof+2.1,top+2.1)}
  else if(st)g.box(st[0],st[1],D.roof,top+2.1,st[2],st[3],face,kind,'u');
  if(st)g.box(st[0]-.12,st[1]+.12,top+2.1,top+2.25,st[2]-.12,st[3]+.12,con,0,'')
 }
 /* block capitals out of bars, enough for the sign over the door */
 const FONT={P:'0,0,0,4 0,4,2,4 2,4,2,2 2,2,0,2',A:'0,0,0,4 0,4,2,4 2,4,2,0 0,2,2,2',R:'0,0,0,4 0,4,2,4 2,4,2,2 2,2,0,2 1,2,2,0',K:'0,0,0,4 0,2,2,4 0,2,2,0',I:'1,0,1,4',N:'0,0,0,4 0,4,2,0 2,0,2,4',G:'2,4,0,4 0,4,0,0 0,0,2,0 2,0,2,2 2,2,1,2'};
 function word(g,t,u,y,d,k,col,hand){const w=[...t].length*3.1*k;[...t].forEach((c,i)=>{const x=u-w/2+i*3.1*k*1.05;for(const s of FONT[c].split(' ')){const [a,b,p,q]=s.split(',').map(Number);const m=v=>u+hand*(x+v*k*1.05-u);g.bar([m(a),y+b*k*1.6,d],[m(p),y+q*k*1.6,d],.045,col)}})}

 /* ---------- the inside ---------- */
 function* inside(D){
  const g=new Mason.Builder(1).frame(0,0,D.c,D.s,-D.s,D.c),{a,b,p,q,L}=D,con=D.con??0xbdb7aa,up=L.flip>0,A=up?a:b,B=up?b:a,V=r=>r.map(v=>new T.Vector2(...v)),hole=[[a,p],[b,p],[b,q],[a,q]],z=D.st?.box,holes=[hole,...z?[[[z[0],z[2]],[z[1],z[2]],[z[1],z[3]],[z[0],z[3]]]]:[]];
  const rings=[V(D.rings[0]),...D.rings.slice(1).map(V)],full=T.ShapeUtils.triangulateShape(rings[0].slice(),[...rings.slice(1),...holes.map(V)]),flat=[...rings,...holes.map(V)].flat();
  for(let k=1;k<=D.n;k++){
   const Y=D.Y(k),tone=new T.Color(k===D.n?0x9a978e:0xa29e94);
   for(const f of full){const P=f.map(i=>[flat[i].x,Y,flat[i].y]);g.poly(P,[0,1,0],tone);g.poly(P.map(([u,,d])=>[u,Y-SLAB,d]),[0,-1,0],0xf4f0e6)}
   for(const [m,n,c] of [[[a,p],[b,p],[0,0,1]],[[a,q],[b,q],[0,0,-1]],[[a,p],[a,q],[1,0,0]],[[b,p],[b,q],[-1,0,0]]])g.poly([[m[0],Y-SLAB,m[1]],[n[0],Y-SLAB,n[1]],[n[0],Y,n[1]],[m[0],Y,m[1]]],c,con);
   // rails beside the opening; the end is closed where no ramp leaves
   const rail=(m,n)=>{for(const h of [.4,.72,1.05])g.bar([m[0],Y+h,m[1]],[n[0],Y+h,n[1]],h>1?.045:.025,h>1?YELLOW:0x8d9599);const l=Math.hypot(n[0]-m[0],n[1]-m[1]),c=Math.max(1,Math.round(l/2.6));for(let i=0;i<=c;i++){const u=lerp(m[0],n[0],i/c),d=lerp(m[1],n[1],i/c);g.bar([u,Y,d],[u,Y+1.05,d],.035,0x8d9599)}};
   for(const d of [p-.1,q+.1])rail([a,d],[b,d]);if(k===D.n)rail([A,p],[A,q]);
   yield
  }
  for(let k=0;k<D.n;k++){ // ramps
   const N=k?1:8,at=i=>lerp(A,B,i/N),h=u=>D.ramp(k,u);
   for(let i=0;i<N;i++){const u=at(i),v=at(i+1),y=h(u),w=h(v),lo=k?.3:0,s=(w-y)/(v-u);
    g.poly([[u,y,p],[v,w,p],[v,w,q],[u,y,q]],[-s,1,0],0x8b887f);if(k)g.poly([[u,y-.3,p],[v,w-.3,p],[v,w-.3,q],[u,y-.3,q]],[s,-1,0],0xf4f0e6);
    for(const [d,n] of [[p,-1],[q,1]]){const U=k?y-.3:Math.min(y,D.y(u,d))-1,Z=k?w-.3:Math.min(w,D.y(v,d))-1;g.poly([[u,U,d],[v,Z,d],[v,w+.5,d],[u,y+.5,d]],[0,0,n],con);g.poly([[u,y,d-n*.16],[v,w,d-n*.16],[v,w+.5,d-n*.16],[u,y+.5,d-n*.16]],[0,0,-n],con);g.poly([[u,y+.5,d],[v,w+.5,d],[v,w+.5,d-n*.16],[u,y+.5,d-n*.16]],[-s,1,0],YELLOW)}}
   if(!k)g.poly([[B,D.low-1,p],[B,D.low-1,q],[B,D.Y(1),q],[B,D.Y(1),p]],[up?1:-1,0,0],con);
   arrow(g,lerp(A,B,.3),lerp(A,B,.5),(p+q)/2,u=>h(u)+.025);yield
  }
  for(const [u,d] of L.cols){const y=D.y(u,d)-.5;g.box(u-.28,u+.28,y,D.roof,d-.28,d+.28,0xb9b5a9,0,'tu');for(let k=0;k<D.n;k++){const Y=k?D.Y(k):y+.5;g.box(u-.3,u+.3,Y,Y+1.1,d-.3,d+.3,YELLOW,0,'tu')}}
  yield;
  if(D.st)yield* steps(g,D);
  const st=D.st?null:L.stair;if(st){const [u0,u1,d0,d1]=st;g.box(u0,u1,D.low-1,D.roof,d0,d1,0xaaa59b,0,'tu');
   for(let k=0;k<=D.n;k++){const Y=k?D.Y(k):D.y((u0+u1)/2,(d0+d1)/2),m=(u0+u1)/2,e=(d0+d1)/2;for(const s of [-1,1]){const d=s>0?d1+.03:d0-.03,u=s>0?u1+.03:u0-.03;g.poly([[m-.5,Y,d],[m+.5,Y,d],[m+.5,Y+2.1,d],[m-.5,Y+2.1,d]],[0,0,s],0x2a62a8);g.poly([[u,Y,e-.5],[u,Y,e+.5],[u,Y+2.1,e+.5],[u,Y+2.1,e-.5]],[s,0,0],0x2a62a8);g.poly([[m-.3,Y+1.2,d+s*.01],[m+.3,Y+1.2,d+s*.01],[m+.3,Y+1.8,d+s*.01],[m-.3,Y+1.8,d+s*.01]],[0,0,s],WHITE)}}}
  // paint: one pair of lines and a wheel stop a stall
  const line=(u0,u1,d0,d1,y)=>g.poly([[u0,y(u0,d0)+.02,d0],[u1,y(u1,d0)+.02,d0],[u1,y(u1,d1)+.02,d1],[u0,y(u0,d1)+.02,d1]],[0,1,0],PAINT);
  for(let k=0;k<=D.n;k++){const y=k?()=>D.Y(k):(u,d)=>D.y(u,d)+.05;let c=0;
   for(const [u,d,f,way] of D.stalls){if(!k&&way)continue;for(const s of [-1.35,1.35])line(u+s-.05,u+s+.05,d-2.5,d+2.5,y);if(k){const e=d-f*2.1;g.box(u-.8,u+.8,D.Y(k),D.Y(k)+.12,e-.08,e+.08,0xc9c5b8,0,'u')}if(!(++c%80))yield}
   const l=L.lane,m=(a+b)/2;if(k)for(const s of [-1,1])arrow(g,m+s*7*(up?-1:1)+(up?1.6:-1.6),m+s*7*(up?-1:1)-(up?1.6:-1.6),l,()=>D.Y(k)+.025);
   if(k<D.n)for(let u=D.u0+5;u<D.u1-2;u+=9)for(let d=D.d0+7.6;d<D.d1-2;d+=16.8)if(D.in(u,d)&&!(u>a-1&&u<b+1&&d>p-.5&&d<q+.5)){const h=D.Y(k+1)-SLAB;g.box(u-.7,u+.7,h-.12,h,d-.09,d+.09,0xfff6df,0,'')}
   yield
  }
  for(let u=D.u0+9;u<D.u1-4;u+=17){const d=(D.d0+D.d1)/2;if(!D.in(u,d)||u>a-1&&u<b+1&&d>p-1&&d<q+1)continue;const h=D.roof;g.bar([u,h,d],[u,h+5,d],.07,0x6d7276);g.box(u-1,u+1,h+4.95,h+5.08,d-.18,d+.18,0x6d7276,0,'')}
  if(D.booth){const [u,d]=D.booth,y=D.y(u,d);g.box(u-.6,u+.6,y-.3,y+1,d-.9,d+.9,0x245a9c,0,'u');g.box(u-.56,u+.56,y+1,y+2.05,d-.86,d+.86,0x2c3a42,S.glass,'u');g.box(u-.72,u+.72,y+2.05,y+2.2,d-1.02,d+1.02,WHITE,0,'')}
  const m=yield* g.slowMesh('Parking deck');m.material=flatMat();stats.triangles+=m.geometry.index.count/3;return m
 }
 function* steps(g,D){
  const S=D.st,{walls,door}=shaft(S),m=S.wid/2,wall=0xc9c4b6,b=(q,y0,y1,c,skip='')=>{const [a,e,f,h]=S.B(...q);g.box(a,e,y0,y1,f,h,c,0,skip)},run=S.len-2*S.land;
  for(const w of walls)b(w,D.low-1,D.roof,wall);
  b([S.land,S.len-S.land,m-.05,m+.05],D.low-1,D.roof+1.05,0xb5afa0);
  for(let k=0;k<=D.n;k++){
   const y=S.Y(k),next=k<D.n?S.Y(k+1):null;b([.02,S.land,.02,S.wid-.02],k?y-.2:D.low-1,y,0x8b887f);
   if(next===null){b([S.land-.06,S.land,.1,m],y,y+1.05,YELLOW);break}
   b(door,y+2.1,next,wall);const [a,e,f,h]=S.B(...door);g.box(a-.03,e+.03,y+2.1,y+2.35,f-.03,h+.03,0x245a9c,0,'');
   const H=(next-y)/2,n=Math.max(4,Math.round(H/.18));b([S.len-S.land,S.len-.1,.1,S.wid-.1],y+H-.2,y+H,0x8b887f);
   for(let i=0;i<n;i++){const t=S.land+run*i/n,w=S.land+run*(i+1)/n,h=H*(i+.5)/n;b([t,w,.1,m-.05],y+h-.28,y+h,0x9a978e);b([t,w,m+.05,S.wid-.1],next-h-.28,next-h,0x9a978e)}
   yield
  }
 }
 function arrow(g,u0,u1,d,y){const s=Math.sign(u1-u0),t=u1-s*1.1,v=(u,e)=>[u,y(u),d+e];g.poly([v(u0,-.09),v(t,-.09),v(t,.09),v(u0,.09)],[0,1,0],PAINT);g.poly([v(t,-.42),v(t,.42),v(u1,0)],[0,1,0],PAINT)}
 function booth(D){
  const [m,n]=D.L.way,l=Math.hypot(n[0]-m[0],n[1]-m[1]),v=[(n[0]-m[0])/l,(n[1]-m[1])/l];
  for(const s of [1,-1]){const u=m[0]+v[0]*2.6-v[1]*s*2.45,d=m[1]+v[1]*2.6+v[0]*s*2.45,ok=[[-.9,-1.2],[.9,-1.2],[.9,1.2],[-.9,1.2]].every(([a,b])=>D.in(u+a,d+b)&&!(u+a>D.a-1&&u+a<D.b+1&&d+b>D.p-.5&&d+b<D.q+.5));if(ok)return [u,d]}
  return null
 }

 /* ---------- cars ---------- */
 const CAR=[0xe9e9e6,0xe9e9e6,0x2a2d31,0x1d1f22,0x8d9296,0xb9bdc0,0x4b5054,0x7d1c20,0x2a4570,0x5a6a5c];
 function shape(){
  const g=new Mason.Builder(0).world(),W=.9,dark=0x22282d; // nose at +u
  g.box(-2.25,2.25,.32,.88,-W,W,0xffffff,0,'u');const lo=[[-1.75,.88],[1.05,.88]],hi=[[-1.35,1.46],[.35,1.46]];
  for(const s of [-1,1]){g.poly([[...lo[0],s*.86],[...lo[1],s*.86],[...hi[1],s*.72],[...hi[0],s*.72]],[0,.2,s],dark);for(const u of [-1.4,1.4]){const c=[];for(let i=0;i<8;i++)c.push([u+.33*Math.cos(i*TAU/8+.4),.33+.33*Math.sin(i*TAU/8+.4),s*(W+.02)]);g.poly(c,[0,0,s],0x17191b)}
   g.poly([[2.26,.6,s*.5],[2.26,.6,s*.85],[2.26,.76,s*.85],[2.26,.76,s*.5]],[1,0,0],0xf2f0e2);g.poly([[-2.26,.62,s*.5],[-2.26,.62,s*.85],[-2.26,.8,s*.85],[-2.26,.8,s*.5]],[-1,0,0],0xa82a26)}
  g.poly([[lo[1][0],.88,-.86],[lo[1][0],.88,.86],[hi[1][0],1.46,.72],[hi[1][0],1.46,-.72]],[.6,.7,0],dark);g.poly([[lo[0][0],.88,-.86],[lo[0][0],.88,.86],[hi[0][0],1.46,.72],[hi[0][0],1.46,-.72]],[-.6,.4,0],dark);g.poly([[-1.35,1.465,-.72],[.35,1.465,-.72],[.35,1.465,.72],[-1.35,1.465,.72]],[0,1,0],0xffffff);
  return g.geometry()
 }
 function parked(D){
  if(D.spots)return D.spots;const out=[],most=Math.min(1,700/(D.stalls.length*(D.n+1)*.45));
  for(let k=0;k<=D.n;k++)for(const [i,[u,d,f,way]] of D.stalls.entries()){if(!k&&way||hash2(i*13+k*101&65535,D.fid&65535)>most*lerp(.72,.22,k/D.n))continue;const r=hash2(i*7+k*31&65535,D.fid*3&65535),kind=CarModels.pickKind(hash2(i*17+k*53&65535,D.fid*5&65535));
   // a long car sticks out into the aisle, not into the one behind it
   out.push([u,k?D.Y(k):D.y(u,d)+.05,d+f*Math.max(0,(CarModels.ready?CarModels.STREET[kind][1]:0)-2.45),r<.8?f:-f,CAR[r*991%CAR.length|0],kind])}
  return D.spots=out
 }
 function fleet(D){
  if(CarModels.ready){const F=CarModels.field(parked(D).map(q=>{const [u,y,d,f,c,k]=q,w=D.world(u,d);return {k,taken(){D.spots=D.spots.filter(o=>o!==q);if(D.solid){harden(D,false);harden(D,true)}},x:w[0],y,z:w[1],a:-(D.L.a-f*Math.PI/2)-Math.PI/2,c}}));stats.cars+=F.count;return F}
  geo??=shape();const l=parked(D),m=new T.InstancedMesh(geo,flatMat(),Math.max(1,l.length)),M=new T.Matrix4(),K=new T.Color(),q=new T.Quaternion(),UP=new T.Vector3(0,1,0),V=new T.Vector3(),one=new T.Vector3(1,1,1);m.count=l.length;m.name='Parked cars';
  l.forEach(([u,y,d,f,c],i)=>{const w=D.world(u,d);q.setFromAxisAngle(UP,-(D.L.a-f*Math.PI/2));m.setMatrixAt(i,M.compose(V.set(w[0],y,w[1]),q,one));m.setColorAt(i,K.setHex(c))});m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();stats.cars+=l.length;return {root:m,count:l.length,update(){},drop(){m.removeFromParent();m.dispose()}}
 }

 /* ---------- near the player ---------- */
 function harden(D,yes){
  if(!yes){D.cols.forEach(rmCol);D.cols=[];D.solid=false;return}
  D.solid=true;const {a,b,p,q,L}=D,add=(u0,u1,d0,d1,y0,y1)=>{const w=D.world((u0+u1)/2,(d0+d1)/2),o=addCol(w[0],w[1],(u1-u0)/2,(d1-d0)/2,-L.a,'tower');o.y0=y0;o.y1=y1;D.cols.push(o)},up=L.flip>0,A=up?a:b,B=up?b:a;
  for(const d of [p,q])add(a,b,d-.06,d+.06,D.low-2,D.roof+1.1);
  add(A-.06,A+.06,p,q,D.roof-.2,D.roof+1.1);add(B-.06,B+.06,p,q,D.low-2,D.Y(1)-.6);
  for(const [u,d] of L.cols)add(u-.28,u+.28,d-.28,d+.28,D.low-2,D.roof+.1);
  if(D.st){const S=D.st,m=S.wid/2;for(const w of shaft(S).walls)add(...S.B(...w),D.low-2,D.top+2);add(...S.B(S.land,S.len-S.land,m-.05,m+.05),D.low-2,D.roof+1.1);
   add(...S.B(S.land-.08,S.land,m,S.wid),D.low-2,S.base+1.1);add(...S.B(S.land-.08,S.land,0,m),D.roof-.2,D.roof+1.1)}
  else if(L.stair)add(...L.stair,D.low-2,D.top+2);if(D.booth){const [u,d]=D.booth;add(u-.6,u+.6,d-.9,d+.9,D.low-2,D.y(u,d)+2)}
  // above the street the wall is half a metre deep, so a car can't squeeze anyone through it
  for(const r of D.rings)r.forEach((m,i)=>{const n=r[(i+1)%r.length],l=Math.hypot(n[0]-m[0],n[1]-m[1]);if(l<.05)return;let v=[(n[1]-m[1])/l,(m[0]-n[0])/l];if(D.in((m[0]+n[0])/2+v[0]*.1,(m[1]+n[1])/2+v[1]*.1))v=[-v[0],-v[1]];
   const W=D.world(...m),X=D.world(...n),U=[(n[0]-m[0])/l,(n[1]-m[1])/l];
   for(const [p,q,way] of pieces(D,W,X)){const c=(p+q)/2,w=D.world(m[0]+U[0]*c+v[0]*.25,m[1]+U[1]*c+v[1]*.25),o=addCol(w[0],w[1],(q-p)/2+(way?0:p>0||q<l-.01?0:.1),.25,-(L.a+Math.atan2(n[1]-m[1],n[0]-m[0])),'tower');o.y0=D.Y(1)-.1;o.y1=way?D.roof-.05:D.top;D.cols.push(o)}});
  for(const [u,y,d,,,k] of parked(D)){const [,l,w,h]=CarModels.ready?CarModels.STREET[k]:[0,2.25,.9,1.45];add(u-w,u+w,d-l,d+l,y-.2,y+h);D.cols[D.cols.length-1].tag='parked'}
 }
 const drop=(D,k)=>{const m=D[k];if(!m)return;if(k==='inner'){root.remove(m);stats.triangles-=m.geometry.index.count/3;m.geometry.dispose()}else{stats.cars-=m.count;m.drop()}D[k]=null};
 function update(tiles,p,all){
  if(!live.size&&!job)return;if(!root){root=new T.Group();root.name='Parking decks'}if(root.parent!==W.city)W.city.add(root);
  const t0=performance.now();let todo=null,best=INSIDE;
  for(const D of [...live.values()]){
   if(tiles.get(tkey(D.t.i,D.t.j))!==D.t){end(D);continue}
   const [x0,z0,x1,z1]=D.box,d=Math.hypot(Math.max(x0-p.x,0,p.x-x1),Math.max(z0-p.z,0,p.z-z1));
   if(d<best&&!D.inner&&job?.D!==D){best=d;todo=D}
   if(d>INSIDE+30)drop(D,'inner');
   if(d<CARS&&!D.cars)root.add((D.cars=fleet(D)).root);else if(d>CARS+30)drop(D,'cars');
   D.cars?.update(p);
   if((d<SOLID)!==D.solid)harden(D,d<SOLID)
  }
  const run=()=>{do{const r=job.it.next();if(r.done){root.add(job.D.inner=r.value);stats.built++;job=null;return}}while(all||performance.now()-t0<3)};
  if(job)run();if(!job&&todo){job={D:todo,it:inside(todo)};run()}
  if(!all)stats.worst=Math.max(stats.worst,performance.now()-t0);return !!(todo||job)
 }
 const settle=(tiles,p)=>{for(let i=0;i<60&&update(tiles,p,true);i++);};
 PlaceTypes.KINDS.parking=shell;
 return {init,pieces,has,get,begin,wall,floor,update,settle,live,stats,get data(){return data}}
})();
