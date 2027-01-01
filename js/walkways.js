/* walkways.js: where people walk and police cars drive on the 1:1 map.

   Every street has up to two sides. A side is found when somebody is about to
   need it: stations every few metres along the street, and from each one a look
   outward over the painted ground (GroundCover) for the sidewalk behind the
   kerb. lo and hi are how far from the middle of the street feet may go, y is
   the height there. Streets with no surveyed sidewalk use the width of their
   kind. Highways and ramps have none; footpaths are their own middle.

   Sides are joined by looking: from the end of one to the ends of others close
   by. No roadway between them is a corner, a roadway is a crossing, and
   whoever crosses waits for the walk signal or for a gap in the traffic.

   The paths of the parks are streets like any other here, with one side as wide
   as the path (park-people.js); where they meet comes with their data.

   Other systems: Walkways.traffic.push(f) for anything that drives. f(add)
   calls add(x, z, vx, vz) for every vehicle, and people wait for it at kerbs. */
'use strict';
const Walkways=(()=>{
 const HALF=[7,7,6,4.5,3.4,2.25],FOOT=/^(WALK|PATH|TRL)$/,NOT=/^(EXPY|RAMP|RUN|CRK|TUNL|SPUR)$/,CELL=64,STEP=4;
 const rows=new Map(),cells=new Map(),done=new Set(),traffic=[];let graph=null,nodeAt=null,cars=[],carsAt=-1,lanes=null;
 const cell=(x,z)=>Math.floor(x/CELL)*8192+Math.floor(z/CELL);
 const h2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 /* ---- the streets near a point ---- */
 function row(id,name,type,p,cls,tile,park){
  if(rows.has(id)||p.length<2)return;const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+h2(p[i],p[i-1]));const len=cum.at(-1);if(len<8)return;
  const r={id,name,type,p,cum,len,cls,tile,foot:FOOT.test(type),sides:null,park,kerb:HALF[cls]||3.4};rows.set(id,r);
  const seen=new Set();for(let s=0;s<=len;s+=CELL/3){const q=on(r,Math.min(s,len)),k=cell(q[0],q[1]);if(seen.has(k))continue;seen.add(k);cells.get(k)?.push(r)||cells.set(k,[r])}
 }
 /* The point s metres along, and the way the street runs there. */
 function on(r,s){
  s=clamp(s,0,r.len);let i=1;while(i<r.cum.length-1&&r.cum[i]<s)i++;
  const a=r.p[i-1],b=r.p[i],l=r.cum[i]-r.cum[i-1]||1,t=(s-r.cum[i-1])/l;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l]
 }
 function index(){
  if(graph===Geography.graph)return;graph=Geography.graph;rows.clear();cells.clear();done.clear();lanes=null;if(typeof ParkPeople!=='undefined')ParkPeople.reset();
  for(const [id,name,,,,type,p] of graph.street)if(!NOT.test(type))row('c'+id,name,type,p,3)
 }
 /* Past the city line the streets come with the ground's tiles. */
 function tiles(x,z){
  const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const k=tkey(i+a,j+b);if(typeof ParkPeople!=='undefined')ParkPeople.rows(i+a,j+b,row);if(done.has(k))continue;const t=Survey.data.tiles[k];if(!t)continue;done.add(k);
   if(t.suburb)(t.s||[]).forEach(([c,p,id,type],n)=>{const name=typeof Suburbs!=='undefined'?Suburbs.name(String(id)):'';if(name&&c<6&&!NOT.test(type))row('s'+k+'_'+n,name,type,p,c,k)})
  }
 }
 function near(x,z,R=130){
  index();tiles(x,z);const out=new Set(),n=Math.ceil(R/CELL),i=Math.floor(x/CELL),j=Math.floor(z/CELL);
  for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)for(const r of cells.get((i+a)*8192+j+b)||[])out.add(r);return [...out]
 }
 /* Is this roadway? */
 function road(x,z){
  if(GroundCover.at(x,z)==='road')return true;
  const t=Survey.data.tiles[tkey(Math.floor(x/128),Math.floor(z/128))];if(!t?.suburb)return false;
  for(const [k,p] of t.s||[])if(k<6)for(let n=1;n<p.length;n++){const a=p[n-1],b=p[n],dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));if(Math.hypot(a[0]+dx*u-x,a[1]+dz*u-z)<(HALF[k]||3)-.1)return true}
  return false
 }
 /* Inside a building? Most places are outside every outline's box, which is quick to see. */
 const boxes=new WeakMap();
 function box(t){
  let b=boxes.get(t);if(b)return b;const L=[];for(const o of t.b||[]){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const g of o[1])for(const [x,z] of g){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}L.push(x0,x1,z0,z1)}
  boxes.set(t,b=new Float32Array(L));return b
 }
 function indoors(x,z,y){
  const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const t=Survey.data.tiles[tkey(i+a,j+b)];if(!t)continue;const B=box(t);for(let n=0;n<B.length;n+=4)if(x>=B[n]&&x<=B[n+1]&&z>=B[n+2]&&z<=B[n+3])return Rebuild.indoors(x,z,y)}
  return false
 }
 /* ---- one side of a street ---- */
 /* From the middle outward: past the roadway, over a strip of grass if there is one, to the sidewalk. */
 function look(x,z,nx,nz){
  let was=false,kerb=null,from=null,end=null;
  for(let d=0;d<=17;d+=.5){
   const c=GroundCover.at(x+nx*d,z+nz*d);
   if(from===null){if(c==='road'){was=true;kerb=null}else if(was&&kerb===null)kerb=d;if(c==='walk'&&(was||d>1.5))from=d;else if(kerb!==null&&d-kerb>5)return null}
   else if(c!=='walk'){end=d;if(end-from<1&&c!=='road'){from=null;continue}
    // the island between two roadways is no sidewalk
    if(c==='road'&&end-from<6)return null;break}
  }
  if(from===null)return null;end??=17;return {kerb:kerb??from,from,end}
 }
 function* side(r,k){
  const list=[],n=Math.max(2,Math.round(r.len/STEP)),out=[];let run=[],y=null,had=null,miss=0;
  // Stations are far apart: walk on from the last one in small steps, up to the real corner.
  const reach=(q,d)=>{let b=null;for(let u=1;u<=STEP+1;u++){const s=q.s+d*u;if(s<0||s>r.len)break;const [x,z,ux,uz]=on(r,s),nx=-uz*k,nz=ux*k,m=(q.lo+q.hi)/2,px=x+nx*m,pz=z+nz*m;if(road(px,pz))break;const g=Rebuild.ground(px,pz,(b||q).y,0);if(!g||Math.abs(g.h-(b||q).y)>.4||indoors(px,pz,g.h))break;b={s,lo:q.lo,hi:q.hi,x,z,nx,nz,y:g.h}}return b};
  const close=()=>{if(run.length>1){const a=reach(run[0],-1),b=reach(run.at(-1),1);if(a)run.unshift(a);if(b)run.push(b);if(run.at(-1).s-run[0].s>5)out.push(run)}run=[];y=null};
  for(let i=0;i<=n;i++){
   yield;const s=r.len*i/n,[x,z,ux,uz]=on(r,s),nx=-uz*k,nz=ux*k;let lo,hi;
   if(r.park){hi=Math.max(.2,r.park.w/2-.35);lo=-hi}
   else if(r.foot){lo=k>0?.1:-.6;hi=k>0?.6:-.1}
   else if(r.tile){lo=r.kerb+.9;hi=lo+.7}
   else{
    const q=look(x,z,nx,nz);
    if(q){if(!had){const w=q.end-q.from;lo=q.from+(w>2.6?1.15:.45);for(let b=Math.max(0,i-3);b<i;b++){const u=r.len*b/n,[X,Z,a,c]=on(r,u);list.push({s:u,lo,hi:lo+.5,x:X,z:Z,nx:-c*k,nz:a*k})}}
     r.kerb=had?Math.min(r.kerb,q.kerb):q.kerb;had=q;miss=0;const w=q.end-q.from;lo=q.from+(w>2.6?1.15:.45);hi=Math.max(lo+.2,Math.min(q.end-.5,lo+3.2))}
    else if(had&&++miss<4){const w=had.end-had.from;lo=had.from+(w>2.6?1.15:.45);hi=lo+.5}
    else{close();continue}
   }
   list.push({s,lo,hi,x,z,nx,nz})
  }
  // Where the sidewalk jumps, step over to it instead of cutting the corner at once.
  for(let p=0;p<2;p++)for(let i=1;i<list.length-1;i++){const a=list[i-1],b=list[i],c=list[i+1];if(Math.abs(b.lo-(a.lo+c.lo)/2)>1.2)b.lo=(a.lo+c.lo)/2;b.hi=Math.max(b.lo+.2,Math.min(b.hi,(a.hi+b.hi+c.hi)/3+.4))}
  for(const q of list){
   yield;
   // Where another street comes in the sidewalk ends: over it is a crossing, with a wait.
   if(road(q.x+q.nx*(q.lo+q.hi)/2,q.z+q.nz*(q.lo+q.hi)/2)){close();continue}
   if(q.hi-q.lo>.4&&road(q.x+q.nx*q.lo,q.z+q.nz*q.lo))q.lo=(q.lo+q.hi)/2-.1;
   const m=(q.lo+q.hi)/2,px=q.x+q.nx*m,pz=q.z+q.nz*m;let g=null;
   if(y===null){const t=Rebuild.surface(px,pz);g=t===null||t===undefined||!Number.isFinite(t)?null:Rebuild.ground(px,pz,t,0)}else g=Rebuild.ground(px,pz,y,0);
   if(!g||y!==null&&Math.abs(g.h-y)>1.3||indoors(px,pz,g.h)){close();continue}
   if(q.hi-q.lo>.5&&indoors(q.x+q.nx*(q.hi+.2),q.z+q.nz*(q.hi+.2),g.h))q.hi=m-.2;
   if(run.length&&q.s-run.at(-1).s>STEP*3)close();
   y=q.y=g.h;run.push(q)
  }
  close();return out.map(q=>({r,k,q,s0:q[0].s,s1:q.at(-1).s,links:[null,null]}))
 }
 /* Both sides of a street. Dear the first time, so build() does it in slices of ms; true once they are there. */
 function* both(r){const a=yield* side(r,1);if(!r.park&&!(r.foot&&a.length))a.push(...yield* side(r,-1));return a}
 function build(r,ms=1){
  if(r.sides)return true;const t=performance.now(),g=r.job??=both(r);
  do{const o=g.next();if(o.done){r.sides=o.value;r.job=null;return true}}while(performance.now()-t<ms);return false
 }
 function sides(r){if(!r.sides)build(r,1e9);return r.sides}
 /* Where somebody is: s along the street, f from the kerb side (0) to the houses (1). */
 function spot(w,s,f,to={}){
  const q=w.q;s=clamp(s,w.s0,w.s1);let i=w.i&&q[w.i]&&q[w.i].s>=s&&q[w.i-1].s<=s?w.i:1;while(i<q.length-1&&q[i].s<s)i++;w.i=i;
  const a=q[i-1],b=q[i],t=clamp((s-a.s)/(b.s-a.s||1)),ma=a.lo+(a.hi-a.lo)*f,mb=b.lo+(b.hi-b.lo)*f,ax=a.x+a.nx*ma,az=a.z+a.nz*ma,bx=b.x+b.nx*mb,bz=b.z+b.nz*mb;
  to.x=ax+(bx-ax)*t;to.z=az+(bz-az)*t;to.y=a.y+(b.y-a.y)*t;to.a=Math.atan2(bx-ax,bz-az);to.nx=a.nx;to.nz=a.nz;to.w=a.hi-a.lo;return to
 }
 /* How far along a side the place nearest to x, z is. */
 function where(w,x,z){let b=w.s0,l=1e9;for(const q of w.q){const m=(q.lo+q.hi)/2,d=Math.hypot(q.x+q.nx*m-x,q.z+q.nz*m-z);if(d<l){l=d;b=q.s}}return b}
 /* ---- corners and crossings ---- */
 /* Does a street of another name come by here? Nobody crosses in the middle of a block. */
 function corner(x,z,name){
  for(const r of near(x,z,30)){if(r.foot||r.name===name)continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));if(Math.hypot(a[0]+dx*u-x,a[1]+dz*u-z)<20)return true}}
  return false
 }
 function links(w,e){
  if(w.links[e])return w.links[e];
  if(w.r.park){const L=ParkPeople.links(w,e);if(L===null)return null;if(L.length)return w.links[e]=L}
  const p=spot(w,e?w.s1:w.s0,.4,{}),dir=p.a+(e?0:Math.PI),out=[],all=[],had=new Set();let meet=null;
  for(const r of near(p.x,p.z,40)){
   if(!r.sides){if(Math.hypot(on(r,0)[0]-p.x,on(r,0)[1]-p.z)>40&&Math.hypot(on(r,r.len)[0]-p.x,on(r,r.len)[1]-p.z)>40)continue;return null}
   for(const o of r.sides)for(const f of[0,1]){if(o===w)continue;const q=spot(o,f?o.s1:o.s0,.4,{}),d=Math.hypot(q.x-p.x,q.z-p.z);if(d<27&&Math.abs(q.y-p.y)<1.4)all.push({w:o,e:f,d,x:q.x,z:q.z,y:q.y,a:Math.atan2(q.x-p.x,q.z-p.z)})}
  }
  // The nearest one each way will do: on ahead, left, right and back.
  for(const o of all.sort((a,b)=>a.d-b.d)){
   const t=angDiff(dir,o.a),way=(Math.round(t/1.5708)+4)%4,off=Math.abs(angDiff(way*1.5708,t));if(had.has('c'+way)||had.has('x'+way)&&(had.size>3||off>.45)||o.d>18&&off>.45)continue;
   let wet=0,first=null,last=0;const n=Math.ceil(o.d/.7),dx=o.x-p.x,dz=o.z-p.z;
   for(let i=1;i<n;i++)if(road(p.x+dx*i/n,p.z+dz*i/n)){wet+=o.d/n;first??=i/n;last=i/n}
   const cross=wet>1.6;
   // Straight over or square to the way they come, never through the middle of the junction.
   if(cross?had.has('x'+way)||off>.45||(last-first)*o.d>wet*1.7:o.d>18)continue;
   if(cross&&!w.r.foot&&!o.w.r.foot&&!(meet??=corner(p.x,p.z,w.r.name)))continue;
   let bad=false;if(o.d>5)for(let i=2;i<n;i+=4)if(indoors(p.x+dx*i/n,p.z+dz*i/n,p.y)){bad=true;break}
   if(bad)continue;had.add((cross?'x':'c')+way);out.push(Object.assign(o,{cross,px:p.x,pz:p.z,turn:Math.abs(t),first:(first||0)*o.d,last:last*o.d}))
  }
  return w.links[e]=out
 }
 /* The junction whose signal rules a crossing from p towards q, and which of its streets is crossed. */
 function signal(x,z,a){
  const N=typeof StreetPlace!=='undefined'&&StreetPlace.nodes;if(!N)return null;
  if(!nodeAt||nodeAt.N!==N){nodeAt=new Map();nodeAt.N=N;for(const o of N.values())if(o.type==='signal'&&o.legs.length>2){const k=cell(o.x,o.z);nodeAt.get(k)?.push(o)||nodeAt.set(k,[o])}}
  let b=null,l=24;const i=Math.floor(x/CELL),j=Math.floor(z/CELL);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const o of nodeAt.get((i+u)*8192+j+v)||[]){const d=Math.hypot(o.x-x,o.z-z);if(d<l){l=d;b=o}}
  if(!b)return null;let leg=null,m=.5;for(const g of b.legs){const c=Math.abs(g.x*Math.sin(a)+g.z*Math.cos(a));if(c<m){m=c;leg=g}}
  return leg&&leg.g!==undefined?{o:b.o,g:leg.g}:null
 }
 const clock=()=>performance.now()/1000+(typeof StreetDetails!=='undefined'?StreetDetails.shift||0:0);
 /* Vehicles, asked for once a frame. */
 function moving(){const t=U.time.value;if(t!==carsAt){carsAt=t;cars=[];const add=(x,z,vx,vz)=>cars.push([x,z,vx,vz]);for(const f of traffic)f(add)}return cars}
 /* May somebody at x, z walk len metres towards a now? */
 function clear(x,z,a,len,pace=1.4){
  const s=Math.sin(a),c=Math.cos(a),t=len/pace;
  for(const [u,v,p,q] of moving()){for(let k=0;k<=t+1.5;k+=.75){const dx=u+p*k-x,dz=v+q*k-z,al=dx*s+dz*c;if(al>-1&&al<len+1.5&&Math.abs(dx*c-dz*s)<2.6&&Math.hypot(p,q)>1.2)return false}}
  return true
 }
 function go(x,z,a,len,pace){const g=signal(x+Math.sin(a)*len/2,z+Math.cos(a)*len/2,a);if(g&&typeof StreetDetails!=='undefined'&&StreetDetails.walk({g:1-g.g,o:g.o},clock())!==1)return false;return clear(x,z,a,len,pace)}
 /* ---- for police cars: every street within reach as points, joined where streets meet ---- */
 function net(x,z){
  if(lanes&&Math.hypot(lanes.x-x,lanes.z-z)<90&&lanes.n===rows.size)return lanes;
  const L=lanes={x,z,p:[],c:new Map(),n:0},key=(u,v)=>Math.floor(u/8)*65536+Math.floor(v/8);
  for(const r of near(x,z,330)){
   if(r.foot)continue;const n=Math.max(1,Math.round(r.len/8));let was=-1;
   for(let i=0;i<=n;i++){const q=on(r,r.len*i/n),id=L.p.length,o={x:q[0],z:q[1],r,to:[]};L.p.push(o);if(was>=0){o.to.push(was);L.p[was].to.push(id)}was=id;const k=key(o.x,o.z);L.c.get(k)?.push(id)||L.c.set(k,[id])}
  }
  L.p.forEach((o,id)=>{const i=Math.floor(o.x/8),j=Math.floor(o.z/8);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of L.c.get((i+a)*65536+j+b)||[])if(q!==id&&L.p[q].r!==o.r&&Math.hypot(L.p[q].x-o.x,L.p[q].z-o.z)<5.2)o.to.push(q)});
  L.at=(u,v,m=30,ok)=>{let b=-1,l=m;const i=Math.floor(u/8),j=Math.floor(v/8),n=Math.ceil(m/8);for(let a=-n;a<=n;a++)for(let e=-n;e<=n;e++)for(const q of L.c.get((i+a)*65536+j+e)||[]){const d=Math.hypot(L.p[q].x-u,L.p[q].z-v);if(d<l&&(!ok||ok(L.p[q]))){l=d;b=q}}return b};
  L.n=rows.size;return L
 }
 /* Shortest way by street from one place to another, as points to drive for, kept to the right. */
 function route(a,b,where=b){
  const L=net(where.x,where.z),A=L.at(a.x,a.z),B=L.at(b.x,b.z,45);if(A<0||B<0)return null;
  const G=new Float64Array(L.p.length).fill(1e9),from=new Int32Array(L.p.length).fill(-1),shut=new Uint8Array(L.p.length),E=L.p[B],heap=[[0,A]];G[A]=0;
  const push=e=>{let n=heap.push(e)-1;while(n){const u=n-1>>1;if(heap[u][0]<=e[0])break;heap[n]=heap[u];n=u}heap[n]=e};
  const pop=()=>{const t=heap[0],e=heap.pop();if(heap.length){let n=0;for(;;){let c=2*n+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=e[0])break;heap[n]=heap[c];n=c}heap[n]=e}return t};
  while(heap.length){const [,i]=pop();if(i===B)break;if(shut[i])continue;shut[i]=1;const p=L.p[i];for(const j of p.to){const q=L.p[j],g=G[i]+Math.hypot(q.x-p.x,q.z-p.z)+.2;if(g<G[j]){G[j]=g;from[j]=i;push([g+Math.hypot(q.x-E.x,q.z-E.z),j])}}}
  if(B!==A&&from[B]<0)return null;const way=[];for(let i=B;i>=0;i=from[i])way.unshift(L.p[i]);
  return way.map((p,i)=>{const q=way[Math.min(i+1,way.length-1)],o=way[Math.max(0,i-1)],dx=q.x-o.x,dz=q.z-o.z,l=Math.hypot(dx,dz)||1,k=clamp((p.r.kerb||4)-3.6,0,1.9);return {x:p.x-dz/l*k,z:p.z+dx/l*k}})
 }
 return {near,sides,build,spot,where,links,road,go,clear,traffic,moving,net,route,on,rows,get lanes(){return lanes}}
})();
