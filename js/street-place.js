/* Where streetlights, poles, signals, stop signs and street names stand. Nothing here has a fixed final spot.
   map/street holds the city's recorded poles and junction types (raw/street/pack.py); when a tile is built this file
   puts each thing beside the road the map has at that moment: the nearest kerb, the arms the junction has now, the
   names those streets carry. Move a road and everything along it stands beside the new one on the next load, and
   whatever finds no free sidewalk within a few metres is left out.
   An item is [kind, x, z, turn, options, y]: turn 0 faces +z, options.y is height above the ground. */
'use strict';
const StreetPlace=(()=>{
 const KINDS=['wood','woodlight','alley','cobra','twin','posttop','acorn','c13','c20','d30','map','trolley','box'],SIGNAL=new Set(['c13','c20','d30','map']);
 const HALF=[7,7,6,4.5,3.4,2.25],WALKS=/^(WALK|PATH|TRL|RUN|CRK|EXPY|RAMP|TUNL|SPUR)$/,GRADE=6,BIG=/^(trunk|primary|secondary|tertiary|motorway_link)(_link)?$/;
 const claims=[];/* stops and bike stations: fn(tile i, tile j, the roadside) lists what to keep clear there, {x,z,ry,hw,hl}: half width along the front, half depth */
 const reserve=fn=>claims.push(fn);
 const pages=new Map(),stats={placed:0,moved:0,left:0,ms:0};let known,J,X,nodes,byTile;
 const inflate=r=>new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw')));
 const get=async n=>{const r=await fetch('map/street/'+n);if(!r.ok)throw Error('Missing '+n);return r};
 const off=(x,z,a,b,c,d)=>{const u=c-a,v=d-b,f=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1));return (a+u*f-x)**2+(b+v*f-z)**2};
 const face=(x,z)=>Math.atan2(x,z);
 async function load(){
  known=new Set(await (await get('poles/index.json')).json());J=await inflate(await get('junctions.bin')).json();X=await inflate(await get('signals-outer.bin')).json();
  for(const k of ['signal','allway','plain','mast']){let n=0;J[k]=new Set(J[k].map(d=>n+=d))}
  index()
 }
 /* Junctions straight from the live street network: its nodes, directions and names. */
 function index(){
  nodes=new Map();byTile=new Map();
  for(const [id,name,a,b,dir,type,p] of Geography.graph.street){
   if(!name||WALKS.test(type)||p.length<2)continue;
   for(const [n,at,path] of [[a,p[0],p],[b,p.at(-1),p.slice().reverse()]]){
    if(!nodes.has(n))nodes.set(n,{n,x:at[0],z:at[1],legs:[]});
    // which way the street leaves, measured a little way out so a bend at the corner does not count
    let q=path[1],s=0;for(let i=1;i<path.length&&s<14;i++){s+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);q=path[i]}
    const L=Math.hypot(q[0]-at[0],q[1]-at[1]);if(L<1)continue;
    nodes.get(n).legs.push({id,name,x:(q[0]-at[0])/L,z:(q[1]-at[1])/L,L:s,out:dir!==(n===a?'TF':'FT'),in:dir!==(n===a?'FT':'TF'),grade:J.grade[id]||GRADE,hundred:J.hundred[id]||0})
   }
  }
  // Past the city line only the corners with a signal are known: raw/rebuild/suburb/traffic.py, with the ids of its lanes.
  for(const [n,x,z,...legs] of X.at)nodes.set(n,{n,x,z,lit:true,legs:legs.map(([id,name,a,way,grade])=>({id,name:X.names[name],x:Math.cos(a*Math.PI/180),z:Math.sin(a*Math.PI/180),L:14,out:!!(way&1),in:!!(way&2),grade,hundred:0}))});
  const signal=[...J.signal,...X.at.map(q=>q[0])];
  // Both halves of a divided street change together: signals within 40 m share one clock and one main street.
  const cell=new Map(),key=(x,z)=>Math.floor(x/40)+'_'+Math.floor(z/40),up=new Map(),top=n=>{while(up.get(n)!==n)n=up.get(n);return n};
  for(const n of signal){const o=nodes.get(n);if(!o)continue;up.set(n,n);const k=key(o.x,o.z);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(o)}
  for(const o of [...cell.values()].flat()){const [a,b]=key(o.x,o.z).split('_').map(Number);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of cell.get((a+i)+'_'+(b+j))||[])if(q.n>o.n&&Math.hypot(q.x-o.x,q.z-o.z)<40)up.set(top(q.n),top(o.n))}
  const main=new Map();
  for(const n of up.keys()){const o=nodes.get(n),t=top(n);for(const l of o.legs){const m=main.get(t);if(!m||l.grade<m.grade||l.grade===m.grade&&l.id<m.id)main.set(t,{...l,ox:o.x,oz:o.z})}}
  for(const o of nodes.values()){
   const c=up.has(o.n)&&main.get(top(o.n));o.type=o.lit||J.signal.has(o.n)?'signal':J.allway.has(o.n)?'allway':'plain';o.mast=o.lit||J.mast.has(o.n);
   // a wave down the main street, about 25 mph
   if(c){o.o=Math.round((c.ox+c.oz)/11)%60;for(const l of o.legs)l.g=Math.abs(l.x*c.x+l.z*c.z)>.7?0:1}
   const k=tkey(Math.floor(o.x/128),Math.floor(o.z/128));if(o.legs.length>1)(byTile.get(k)||byTile.set(k,[]).get(k)).push(o)
  }
 }
 const pageName=(i,j)=>(i>>3)+'_'+(j>>3);
 /* The tile's page of poles: true once it is here. */
 function ready(i,j){
  if(!nodes||typeof CityTrees!=='undefined'&&CityTrees.on&&!CityTrees.ready(i,j))return false;const k=pageName(i,j);if(!known.has(k))return true;let p=pages.get(k);
  if(!p){
   pages.set(k,p={});get('poles/'+k+'.bin').then(r=>inflate(r).arrayBuffer()).then(b=>p.data=b).catch(e=>{console.warn(e.message);p.data=new ArrayBuffer(256)});
   if(pages.size>20)for(const q of pages.keys())if(Math.max(Math.abs(q.split('_')[0]-(i>>3)),Math.abs(q.split('_')[1]-(j>>3)))>2)pages.delete(q)
  }
  return !!p.data
 }
 function recorded(i,j){
  const b=pages.get(pageName(i,j))?.data,out=[];if(!b)return out;
  const n=new Uint32Array(b,0,64),v=new DataView(b),k=(j&7)*8+(i&7);let at=256;for(let q=0;q<k;q++)at+=n[q]*5;
  for(let q=0;q<n[k];q++,at+=5)out.push([KINDS[v.getUint8(at+4)],i*128+v.getUint16(at,true)/4,j*128+v.getUint16(at+2,true)/4]);
  return out
 }

 /* ---- the road beside a tile as it is now ---- */
 function roadside(i,j){
  const X=i*128,Z=j*128,M=34,edges=new Map(),B=[],L=[],S=[],own=[],T=Survey.data.tiles,key=(x,z)=>Math.floor(x/12)*4096+Math.floor(z/12);
  const near=(a,b,c,d,r)=>Math.max(a,c)+r>X-M&&Math.min(a,c)-r<X+128+M&&Math.max(b,d)+r>Z-M&&Math.min(b,d)-r<Z+128+M;
  let kerbs=0;const line=(a,b,c,d,r)=>{
   if(!near(a,b,c,d,0))return;kerbs++;const e=[a,b,c,d,r];
   for(let u=Math.floor((Math.min(a,c)-r)/12);u<=Math.floor((Math.max(a,c)+r)/12);u++)for(let v=Math.floor((Math.min(b,d)-r)/12);v<=Math.floor((Math.max(b,d)+r)/12);v++){const k=u*4096+v,q=edges.get(k);q?q.push(e):edges.set(k,[e])}
  };
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const t=T[tkey(i+a,j+b)],x0=X+a*128,z0=Z+b*128;if(!t)continue;
   for(const q of t.pave||[])for(const r of q)for(let n=0,m=r.length-1;n<r.length;m=n++){
    const [p,o]=r[m],[u,v]=r[n];
    // where a tile cuts its pavement off there is no kerb
    if(Math.abs(p-u)<.02&&(Math.abs(p-x0)<.4||Math.abs(p-x0-128)<.4)||Math.abs(o-v)<.02&&(Math.abs(o-z0)<.4||Math.abs(o-z0-128)<.4))continue;
    line(p,o,u,v,0)
   }
   for(const h of t.b||[]){const R=h[1][0];let c=1e9,d=1e9,e=-1e9,f=-1e9;for(const [x,z] of R){c=Math.min(c,x);d=Math.min(d,z);e=Math.max(e,x);f=Math.max(f,z)}if(near(c,d,e,f,0))B.push([h[1],c-.3,d-.3,e+.3,f+.3])}
   for(const q of t.transit?.way||[])if(near(q[0][0],q[0][2],q[1][0],q[1][2],q[2]))L.push([q[0][0],q[0][2],q[1][0],q[1][2],(q[2]/2+(t.suburb&&BIG.test(q[5])?.35:.8))**2]);
   for(const q of Rails.open?.get(tkey(i+a,j+b))||[])L.push([q.a[0],q.a[2],q.b[0],q.b[2],q.kind===2?1.7*1.7:9]);
   // Roadway the survey has no kerb for: past the city line every street, inside it the odd gap.
   for(const [c,p,,kind] of t.s||[])if(kind!=='EXPY'&&kind!=='RAMP')for(let n=1;n<p.length;n++)if(near(...p[n-1],...p[n],0))S.push([...p[n-1],...p[n],HALF[c]||2])
   // the suburbs keep their numbered highways (West Chester Pike, Lancaster Avenue) in another list, each with its own width
   for(const q of [...t.transit?.main||[],...t.suburb&&t.transit?.way||[]])if(BIG.test(q[5])&&near(q[0][0],q[0][2],q[1][0],q[1][2],q[2]/2))S.push([q[0][0],q[0][2],q[1][0],q[1][2],q[2]/2]);
  }
  const bridge=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const r=T[tkey(i+a,j+b)]?.ride;if(r?.length)bridge.push(RoadSurface.bridges(r))}
  const paved=(x,z)=>{for(const q of T[tkey(Math.floor(x/128),Math.floor(z/128))]?.pave||[]){let hit=false;for(const r of q)for(let n=0,m=r.length-1;n<r.length;m=n++){const [a,b]=r[n],[u,v]=r[m];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)hit=!hit}if(hit)return true}return false};
  /* Signed distance to the roadway (minus: standing in it) and the way to the nearest point of its edge. */
  function kerb(x,z){
   let best=1e9,px=0,pz=0;const u=Math.floor(x/12),v=Math.floor(z/12);
   for(let r=1;r<3&&best>144;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
    if(r>1&&Math.max(Math.abs(a),Math.abs(b))<r)continue;
    for(const e of edges.get((u+a)*4096+v+b)||[]){const p=e[2]-e[0],q=e[3]-e[1],f=clamp(((x-e[0])*p+(z-e[1])*q)/(p*p+q*q||1)),s=e[0]+p*f,t=e[1]+q*f,d=(s-x)**2+(t-z)**2;if(d<best){best=d;px=s;pz=t}}
   }
   if(best<1e9){
    const d=Math.sqrt(best),inside=paved(x,z);
    if(inside||d<14){
     const l=d||1;return {d:inside?-d:d,x:(px-x)/l*(inside?-1:1),z:(pz-z)/l*(inside?-1:1)}
    }
   }
   let o=null;for(const e of S){const p=e[2]-e[0],q=e[3]-e[1],f=clamp(((x-e[0])*p+(z-e[1])*q)/(p*p+q*q||1)),s=e[0]+p*f-x,t=e[1]+q*f-z,l=Math.hypot(s,t)||.01,d=l-e[4];if(!o||d<o.d)o={d,x:s/l,z:t/l}}
   return o
  }
  const trunks=typeof SuburbTrees!=='undefined'&&typeof CityTrees!=='undefined'&&CityTrees.on&&CityTrees.ready(i,j)?SuburbTrees.list(i,j).map(t=>[t[1],t[2]]):[];
  const El=Metro.stations.length?1:0,keep=[];
  /* ground somebody has claimed with reserve() */
  const kept=(x,z,gap=.3)=>keep.some(q=>{const a=x-q.x,b=z-q.z,c=Math.cos(q.ry||0),n=Math.sin(q.ry||0);return Math.abs(a*c-b*n)<q.hw+gap&&Math.abs(a*n+b*c)<q.hl+gap});
  /* Anything but a sidewalk: a wall, a railway, a highway or its ramp, the El's columns and stairs. */
  function taken(x,z,gap=.22,trees=false){
   for(const [R,a,b,c,d] of B){
    if(x<a||x>c||z<b||z>d)continue;let hit=false;
    for(const r of R)for(let n=0,m=r.length-1;n<r.length;m=n++){const [p,q]=r[n],[u,v]=r[m];if(off(x,z,p,q,u,v)<gap*gap)return true;if((q>z)!==(v>z)&&x<(u-p)*(z-q)/(v-q)+p)hit=!hit}
    if(hit)return true
   }
   for(const [a,b,c,d,w] of L)if(off(x,z,a,b,c,d)<w)return true;
   if(trees)for(const [a,b] of trunks)if(Math.abs(a-x)<.95&&Math.abs(b-z)<.95)return true;
   const e=El&&Metro.locate(x,z);
   if(e)for(const s of Metro.stations)if(Math.abs(s.s-e.s)<140)for(const q of s.stairs)if(q.street&&e.s>Math.min(q.a,q.b)-1&&e.s<Math.max(q.a,q.b)+1&&e.v>q.v0-.5&&e.v<q.v1+.5)return true;
   return false
  }
  /* The nearest free sidewalk spot to x, z, between lo and hi metres back from the kerb: [x, z, to the road x, z]. */
  function settle(x,z,lo=.45,hi=1.5,slide=[0,1.3,-1.3,2.6,-2.6,4.2,-4.2],give=true){
   if(give&&keep.length&&kept(x,z,3))slide=slide.concat(6,-6,8,-8);
   const from=kerb(x,z);if(!from||Math.abs(from.d)>14)return null;
   for(const s of slide){
    let p=x-from.z*s,q=z+from.x*s,k=s?kerb(p,q):from;
    for(let n=0;n<4&&k;n++){const w=clamp(k.d,lo,hi),m=k.d-w;if(Math.abs(m)<.03)break;p+=k.x*m;q+=k.z*m;k=kerb(p,q)}
    if(!k||k.d<lo-.12||give&&keep.length&&kept(p,q))continue;
    if(!taken(p,q,.22,true))return [p,q,k.x,k.z];
    // a narrow sidewalk: right up to the kerb, as they do
    if(lo>.3){const m=k.d-.3;if(!taken(p+k.x*m,q+k.z*m,.22,true))return [p+k.x*m,q+k.z*m,k.x,k.z]}
   }
   return null
  }
  /* A street on its own bridge has no survey kerb; its edge is the bridge's. */
  function deck(x,z){for(const f of bridge){const b=f?.(x,z);if(b?.inside)return b.y(x,z)+.1}return null}
  return {kerb,settle,taken,deck,keep,kept,get kerbs(){return kerbs}}
 }

 /* ---- one tile ---- */
 function place(i,j){
  const t0=performance.now(),out=[],R=roadside(i,j),posts=[],used=new Set(),hosts=[];
  const put=(k,x,z,ry,o={})=>{const q=[k,x,z,ry,o];out.push(q);return q};
  for(const f of claims)try{R.keep.push(...f(i,j,R)||[])}catch(e){console.warn('Street claim:',e.message)}
  const rec=recorded(i,j),lost=()=>{stats.left++};
  const moved=(x,z,p)=>{if(Math.hypot(p[0]-x,p[1]-z)>1)stats.moved++};
  for(const [k,x,z] of rec){
   if(SIGNAL.has(k)){posts.push([k,x,z]);if(k!=='d30')continue}
   if(R.deck(x,z)!==null&&k!=='alley'){lost();continue}
   if(k==='alley'){if(R.taken(x,z)||R.kept(x,z)||(R.kerb(x,z)?.d??9)<.4){lost();continue}const r=R.kerb(x,z);put('alley',x,z,r?face(r.x,r.z):0);continue}
   if(k==='d30')continue;
   const p=R.settle(x,z,k==='box'?.8:.45);if(!p){lost();continue}
   moved(x,z,p);if(hosts.some(h=>Math.hypot(h[0]-p[0],h[1]-p[1])<1)){lost();continue}
   put(k==='wood'||k==='woodlight'?'wood':k,p[0],p[1],face(p[2],p[3]));if(k==='woodlight')put('woodarm',p[0],p[1],face(p[2],p[3]));
   if(k!=='box')hosts.push([p[0],p[1],k==='acorn'?.1:.14])
  }
  wires(out,put);
  for(const n of byTile.get(tkey(i,j))||[])junction(n,R,posts,hosts,used,put);
  // a signal post with a streetlight on it, where no signal claimed it
  posts.forEach(([k,x,z],n)=>{if(k==='d30'&&!used.has(n)){const p=R.settle(x,z);if(p)put('d30',p[0],p[1],face(p[2],p[3]))}});
  stats.placed+=out.length;stats.ms=Math.max(stats.ms,performance.now()-t0);return out
 }
 /* Three wires from each wood pole to the next one down the same side of the street. */
 function wires(out,put){
  const P=out.filter(q=>q[0]==='wood');
  for(const a of P){
   let best=null,far=52;const u=Math.cos(a[3]),v=-Math.sin(a[3]);
   for(const b of P){if(b===a)continue;const x=b[1]-a[1],z=b[2]-a[2],l=Math.hypot(x,z);if(l<8||l>=far||(x*u+z*v)/l<.92)continue;far=l;best=b}
   if(best)put('wire',a[1],a[2],face(best[1]-a[1],best[2]-a[2]),{to:[best[1],best[2]],len:far})
  }
 }
 function junction(J0,R,posts,hosts,used,put){
  const names=new Set(J0.legs.map(l=>l.name).filter(Boolean));if(J0.legs.length<3&&names.size<2)return;
  const {x:jx,z:jz,type,o}=J0,legs=J0.legs.slice().sort((a,b)=>Math.atan2(a.z,a.x)-Math.atan2(b.z,b.x)),N=legs.length,corners=[];
  // A corner between every two neighbouring arms: walk out between them until the pavement ends.
  for(let n=0;n<N;n++){
   const a=legs[n],b=legs[(n+1)%N],t=Math.atan2(a.z,a.x);let gap=Math.atan2(b.z,b.x)-t;while(gap<=0)gap+=TAU;if(N===1||gap<.5||gap>TAU*.62)continue;
   const u=Math.cos(t+gap/2),v=Math.sin(t+gap/2);let d=2,k;for(;d<34;d+=.6){k=R.kerb(jx+u*d,jz+v*d);if(!k||k.d>.5)break}
   if(!k||d>=34||R.deck(jx+u*d,jz+v*d)!==null)continue;corners.push({n,a,b,gap,x:jx+u*d,z:jz+v*d,u,v})
  }
  if(!corners.length)return;
  /* the city's own traffic post on this corner if it lists one, else a new one */
  const post=(c,mast)=>{
   if(c.post!==undefined)return c.post;let best=-1,far=9;
   posts.forEach(([k,x,z],n)=>{const d=Math.hypot(x-c.x,z-c.z)-(mast&&k==='map'?4:0);if(!used.has(n)&&d<far){far=d;best=n}});
   const q=best<0?null:posts[best],p=(q&&R.settle(q[1],q[2],.45,1.6,undefined,false))||R.settle(c.x,c.z,.7,1.2,undefined,false);if(!p)return c.post=null;if(q)used.add(best);
   const near=hosts.find(h=>h.post&&Math.hypot(h[0]-p[0],h[1]-p[1])<3);if(near)return c.post=near.post;
   const k=q?.[0]||'c20',m={x:p[0],z:p[1],rx:p[2],rz:p[3],short:k==='c13',tall:k==='d30'||k==='map',H:k==='c13'?3.18:3.95,seen:[],arms:[]};
   if(k==='d30')put('d30',m.x,m.z,face(m.rx,m.rz));else put(k==='map'?'mast':m.short?'post13':'post',m.x,m.z,0);
   hosts.push(Object.assign([m.x,m.z,.12],{post:m}));return c.post=m
  };
  /* what a sign can hang on near a corner: a signal post, a pole that stands there, or nothing */
  const host=(c,r=5)=>{if(c.post)return [c.post.x,c.post.z,.1];let best=null;for(const h of hosts){const d=Math.hypot(h[0]-c.x,h[1]-c.z);if(d<r){r=d;best=h}}return best};
  const arrive=legs.filter(l=>l.in);
  if(type==='signal')for(const l of arrive){
   if(N===2&&names.size<2)continue;
   const w=[-l.x,-l.z],r=[-w[1],w[0]],rel=corners.map(c=>({c,f:(c.x-jx)*w[0]+(c.z-jz)*w[1],s:(c.x-jx)*r[0]+(c.z-jz)*r[1]})),far=rel.filter(q=>q.f>1);
   let pick=[far.filter(q=>q.s>-2).sort((a,b)=>b.s-a.s)[0],far.filter(q=>q.s<=2).sort((a,b)=>a.s-b.s)[0]].filter(Boolean);
   if(new Set(pick).size<2){const n=rel.filter(q=>q.f<=1&&q.s>1).sort((a,b)=>b.s-a.s)[0];if(n)pick.push(n)}
   for(const [n,q] of [...new Set(pick)].entries()){
    const m=post(q.c,J0.mast);if(!m)continue;const f=[-w[0],-w[1]],g={g:l.g,o};
    // two arms that point nearly the same way share one head
    if(m.seen.some(s=>s[0]*f[0]+s[1]*f[1]>.94))continue;m.seen.push(f);
    const hx=m.x+f[0]*.33,hz=m.z+f[1]*.33;put('head',hx,hz,face(...f),{y:m.H,...g});put('arm',hx,hz,face(w[0],w[1]),{y:m.H});
    if(n===0&&q.f>1&&J0.mast&&m.arms.length<2){
     // how wide the road is that the arm reaches across, seen from the post
     let W=1;while(W<30&&!((R.kerb(m.x-r[0]*W,m.z-r[1]*W)?.d??-1)>.3&&W>4))W+=1;
     if(W>8){
      const len=clamp(l.out?W*.5:W*.62,4.5,13);m.arms.push(1);put('mastarm',m.x,m.z,face(-r[0],-r[1]),{len});
      for(const e of len>8?[len-.4,len-4]:[len-.4])put('headplate',m.x-r[0]*e+f[0]*.1,m.z-r[1]*e+f[1]*.1,face(...f),{y:5.55,...g})
     }
    }
   }
  }
  if(type==='signal')for(const c of corners){
   const m=post(c);if(!m||m.walks)continue;m.walks=1;
   for(const [l,d] of [[c.a,-1],[c.b,1]]){
    const e=corners.find(q=>q.n===(c.n+d+N)%N);if(!e||e===c)continue;const p=post(e);if(!p||p===m)continue;
    const L=Math.hypot(p.x-m.x,p.z-m.z);if(L>45)continue;const f=[(p.x-m.x)/L,(p.z-m.z)/L];
    put('ped',m.x+f[0]*.3,m.z+f[1]*.3,face(...f),{y:m.short?2.36:2.62,g:1-l.g,o})
   }
   put('button',m.x,m.z,face(m.rx,m.rz)+Math.PI)
  }
  // ---- who stops where there are no signals
  const stops=type==='allway'?arrive:type==='plain'?minor(legs).filter(l=>l.in):[];
  for(const l of stops){
   const w=[-l.x,-l.z],r=[-w[1],w[0]],sides=l.out?[1]:[1,-1];
   for(const s of sides){
    const c=corners.filter(c=>c.a===l||c.b===l).find(c=>((c.x-jx)*r[0]+(c.z-jz)*r[1])*s>0);if(!c)continue;
    const p=R.settle(c.x+l.x*2.2,c.z+l.z*2.2,.5,.9);if(!p)continue;
    put('stop',p[0],p[1],0);put('sign',p[0]+l.x*.05,p[1]+l.z*.05,face(l.x,l.z),{y:2.5,w:.76,h:.76,t:'stop'});if(type==='allway')put('sign',p[0]+l.x*.05,p[1]+l.z*.05,face(l.x,l.z),{y:1.98,w:.46,h:.16,t:'allway'});
    c.stop??=[p[0],p[1],.05]
   }
  }
  // ---- the names, on two opposite corners at a signal and one elsewhere
  const list=[...names].slice(0,3);
  if(names.size>1){
   const good=corners.filter(c=>c.gap<2.7),C=good.length?good:corners,first=C[0],pick=type==='signal'&&C.length>2?[first,C[C.length>>1]]:[first];
   for(const c of pick){
    let h=host(c,4.5);if(!h&&c.stop)h=c.stop;
    if(!h){const p=R.settle(c.x,c.z,.6,1);if(!p)continue;put('stop',p[0],p[1],0);h=[p[0],p[1],.05]}
    // clear of the signal head on the same post: two names under it, a third above; on a short post all above
    const m=c.post,at=k=>!m?3.02+.27*k:m.short?3.9+.27*k:k<2?2.98+.265*k:4.7;
    list.forEach((name,k)=>{
     const l=[c.a,c.b].find(l=>l.name===name)||legs.find(l=>l.name===name),n=[-l.z,l.x];
     for(const s of [1,-1])put('sign',h[0]+n[0]*s*(h[2]+.02),h[1]+n[1]*s*(h[2]+.02),face(n[0]*s,n[1]*s),{y:at(k),w:1.02,h:.25,t:'name|'+name+'|'+(l.hundred?l.hundred*100:'')})
    });
    c.named=true
   }
  }
  // ---- ONE WAY, read by the drivers about to cross it
  for(const l of arrive){
   const w=[-l.x,-l.z],r=[-w[1],w[0]],cross=legs.find(q=>q!==l&&Math.abs(q.x*w[0]+q.z*w[1])<.6&&q.name!==l.name&&q.in!==q.out);if(!cross)continue;
   const to=cross.out?[cross.x,cross.z]:[-cross.x,-cross.z],c=corners.filter(c=>(c.x-jx)*w[0]+(c.z-jz)*w[1]>1).sort((a,b)=>((b.x-a.x)*r[0]+(b.z-a.z)*r[1]))[0],h=c&&host(c,4);if(!h||c.way>1)continue;
   c.way=(c.way||0)+1;put('sign',h[0]+l.x*(h[2]+.04),h[1]+l.z*(h[2]+.04),face(l.x,l.z),{y:(c.named?2.66:2.95)-(c.way-1)*.36,w:.92,h:.31,t:'oneway|'+(to[0]*r[0]+to[1]*r[1]>0?'r':'l')})
  }
 }
 /* The arms that give way: all but the pair that runs straight on along the bigger street. */
 function minor(legs){
  if(legs.length<3)return [];let best=null,top=1e9;
  for(let a=0;a<legs.length;a++)for(let b=a+1;b<legs.length;b++){
   const p=legs[a],q=legs[b],c=p.x*q.x+p.z*q.z;if(c>-.6)continue;
   const s=p.grade+q.grade+(p.name===q.name?0:1.5)+(1+c);if(s<top){top=s;best=[p,q]}
  }
  return best?legs.filter(l=>!best.includes(l)):[]
 }
 return {load,ready,place,reserve,index,roadside,recorded,stats,minor,get nodes(){return nodes},KINDS}
})();
