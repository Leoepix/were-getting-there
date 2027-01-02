/* traffic.js: cars on the streets of the 1:1 city.

   map/traffic.bin (raw/rebuild/traffic.py), and map/traffic-outer.bin past the city line, have the lane every car drives, where it stops at the corner and how many
   cars a street carries on an average weekday. How many there are now follows from that count, the share of the day
   that falls in this hour (real counts, STREET and HIGHWAY below) and how fast a street moves.

   A car keeps its distance to whatever is ahead in its own lane: cars, buses, trolleys, police, people, the player.
   At a corner it waits for the signal, stops at a stop sign, lets whoever has the right of way go first and doesn't
   enter a crossing it can't leave. It picks where to go next by how busy those streets are.

   Traffic.amount: 0 none, 1 real. Traffic.a: the cars. /?notraffic turns it off. See docs/traffic.md. */
'use strict';
const Traffic=(()=>{
 const T=T3,P=Game.P,on=!new URLSearchParams(location.search).has('notraffic'),FAR=330,GONE=390,MOST=220,CLOSE=14,ACC=1.9,BRK=2.6,STREETS=0,HIGHWAY=1,RAMP=2,BOULEVARD=3;
 /* Percent of a weekday's cars in each hour, midnight first: DVRPC counts on 446 Philadelphia streets, and PennDOT's table for urban interstates. See SOURCES.md. */
 const HOURS={street:[1.01,.63,.47,.44,.67,1.62,3.57,6.41,6.61,5.57,5.11,5.35,5.67,5.82,6.53,7.25,7.43,7.42,6.19,4.88,3.98,3.16,2.45,1.78],
  highway:[1.17,.85,.78,.89,1.31,2.51,4.18,5.4,5.37,5.28,5.56,5.87,6.13,6.31,6.77,7.21,7.34,6.81,5.44,4.3,3.55,2.89,2.34,1.74]};
 /* How fast each kind goes when free, m/s, and on average with its stops, km/h (an estimate). */
 const FREE=[11,25.5,13,18],MEAN=[23,82,42,48];
 const a=[],nodes=new Map(),grid=new Map(),cells=new Map(),edges=[];
 let D=null,first,px,pz,py,out,ready=false,tried=false,root=null,amount=1,slots=[],want=0,scanned=null,fill=0,serial=0,last=null,survey=0,beat=0;
 const angle=v=>Math.atan2(Math.sin(v),Math.cos(v)),damp=(v,to,k,dt)=>to+(v-to)*Math.exp(-k*dt),key=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8),cell=(x,z)=>Math.floor(x/128)*4096+Math.floor(z/128);
 /* ---- the streets ---- */
 async function load(){
  tried=true;const r=await fetch('map/traffic.bin');if(!r.ok)throw Error('Missing traffic lanes');
  const read=r=>new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json();D=await read(r);D.cut=[];D.r=[];D.tip=[];D.high=[];
  // the land past the city line, unless that is off
  if(Suburbs.index.pages.length)try{const o=await fetch('map/traffic-outer.bin');if(!o.ok)throw Error('no file');join(await read(o))}catch(e){console.warn('No traffic past the city line:',e.message)}
  const n=D.x.length;
  px=new Float32Array(n);pz=new Float32Array(n);py=new Float32Array(n);let x=0,z=0,y=0;
  for(let i=0;i<n;i++){px[i]=(x+=D.x[i])*.1;pz[i]=(z+=D.z[i])*.1;py[i]=D.y[i]===null?NaN:(y+=D.y[i])*.05}
  {let i=0,at=0;const q=new Map(D.tip.map(([l,e,h])=>[l+'_'+e,h]));for(const c of D.p){for(const e of[0,1]){const h=q.get(i+'_'+e),j=at+e*(c-1);if(h!==undefined&&py[j]!==py[j])py[j]=h}i++;at+=c}}
  halve();first=new Uint32Array(D.p.length+1);out=new Map();let id=0;
  D.p.forEach((c,i)=>{
   first[i+1]=first[i]+c;if(!D.whole)D.id[i]=id+=D.id[i];const o=out.get(D.a[i]);o?o.push(i):out.set(D.a[i],[i]);
   const seen=new Set();for(let j=first[i];j<first[i+1];j++){const m=j+1<first[i+1]?Math.max(1,Math.ceil(Math.hypot(px[j+1]-px[j],pz[j+1]-pz[j])/60)):1;for(let u=0;u<m;u++){const f=u/m,k=j+1<first[i+1]?cell(px[j]+(px[j+1]-px[j])*f,pz[j]+(pz[j+1]-pz[j])*f):cell(px[j],pz[j]);if(!seen.has(k)){seen.add(k);const q=cells.get(k);q?q.push(i):cells.set(k,[i])}}}
  });
  D.x=D.z=D.y=null;ready=true
 }
 /* Adds the lanes of map/traffic-outer.bin. Both files hold steps, so the first of the second starts from the last of the first. */
 function join(o){
  const last=k=>{let v=0;for(const d of D[k])if(d!==null)v+=d;return v};
  for(const k of ['id','x','z','y']){const v=last(k),i=o[k].findIndex(d=>d!==null);if(i>=0)o[k][i]-=v}
  for(let i=D.id.length;i--;)D.r[i]=0;
  for(const k of ['id','a','b','n','w','f','s','t','v','r','p','x','z','y'])D[k]=D[k].concat(o[k]);D.cut=o.cut;D.tip=o.tip||[];D.high=o.high||[]
 }
 /* A city street that one from outside runs into halfway becomes two, with a corner between them. */
 function halve(){
  const at=new Map(),high=new Map();for(const [id,...q] of D.cut)at.set(id,q);for(const [i,...q] of D.high)high.set(i,q);
  const ben=new Set(Geography.graph.street.filter(s=>s[1]==='BENJAMIN FRANKLIN BRG').map(s=>s[0]));
  const O={id:[],a:[],b:[],n:[],w:[],f:[],s:[],t:[],v:[],r:[],p:[]},X=[],Z=[],Y=[];let id=0,j=0;
  D.p.forEach((c,i)=>{
   id+=D.id[i];const q=at.get(id>>1),add=(a,b,s,t,l)=>{for(const k of['n','w','f','v'])O[k].push(D[k][i]);O.id.push(id);O.a.push(a);O.b.push(b);O.s.push(s);O.t.push(t);O.r.push(D.r[i]);O.p.push(l.length);if(ben.has(id>>1)){O.n[O.n.length-1]=3;O.w[O.w.length-1]=320}for(const [x,z,y] of l){X.push(x);Z.push(z);Y.push(y)}};
   let P=[];for(let k=0;k<c;k++,j++)P.push([px[j],pz[j],py[j]]);
   // a bridge whose heights the file of the city lacks
   const h=high.get(i)||ben.has(id>>1)&&franklin(P);if(h){P=[];for(let k=0;k<h.length;k+=3)P.push([h[k],h[k+1],h[k+2]]);c=P.length}
   if(!q)return add(D.a[i],D.b[i],D.s[i],D.t[i],P);
   // the shares are measured along the street's own direction
   const S=[0];for(let k=1;k<c;k++)S.push(S[k-1]+Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]));const L=S[c-1],back=id&1,m=[];for(let k=0;k<q.length;k+=2)m.push([(back?1-q[k]:q[k])*L,q[k+1]]);m.sort((a,b)=>a[0]-b[0]);
   let from=0,node=D.a[i],s0=D.s[i];const put=(to,b,t)=>{const l=[],pt=s=>{let k=1;while(k<c-1&&S[k]<s)k++;const f=(s-S[k-1])/(S[k]-S[k-1]||1),A=P[k-1],B=P[k],y=A[2]+(B[2]-A[2])*f;return [A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,y===y?y:f<.5?A[2]:B[2]]};l.push(pt(from));for(let k=0;k<c;k++)if(S[k]>from+.2&&S[k]<to-.2)l.push(P[k]);l.push(pt(to));add(node,b,s0,t,l);from=to;node=b;s0=50};
   for(const [s,n] of m)if(s>from+4&&s<L-4)put(s,n,50);put(L,D.b[i],D.t[i])
  });
  // ids stay absolute from here on
  Object.assign(D,O);px=Float32Array.from(X);pz=Float32Array.from(Z);py=Float32Array.from(Y);D.whole=true
 }
 /* The Ben Franklin Bridge's deck is js/east.js's own: the same lane with its heights, every 10 m, nearer to the railing so that three lanes fit. */
 function franklin(P){
  const o=[];for(let k=0;k<P.length;k++){const A=P[k],B=P[k+1]||A,n=Math.max(1,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/10));for(let m=0;m<(k<P.length-1?n:1);m++){const x=A[0]+(B[0]-A[0])*m/n,z=A[1]+(B[1]-A[1])*m/n,e=(P.at(-1)[0]>P[0][0]?1:-1)*1.7*clamp((x-1400)/80);o.push(x+.23*-e,z+.97*e,x>1400?East.height(x):NaN)}}return o
 }
 /* A line to drive on: points, metres so far, and how fast its bends allow, every four metres. */
 function path(x,z,y,kind,id){
  const n=x.length,S=new Float32Array(n);for(let i=1;i<n;i++)S[i]=S[i-1]+Math.hypot(x[i]-x[i-1],z[i]-z[i-1]);
  const p={x,z,y,S,L:S[n-1],kind,id,top:new Map(),i:0},m=Math.ceil(p.L/4)+1,V=p.V=new Float32Array(m),A={},B={},C={};
  for(let j=0;j<m;j++){const s=Math.min(j*4,p.L),d=Math.min(5,p.L/2);at(p,Math.max(0,s-d),A);at(p,s,B);at(p,Math.min(p.L,s+d),C);const t=Math.abs(angle(C.a-A.a)),l=Math.max(1,Math.min(p.L,s+d)-Math.max(0,s-d));V[j]=Math.min(FREE[kind],t>.06?Math.max(3,Math.sqrt((kind?3.4:2.4)*l/t)):99)}
  return p
 }
 function at(p,s,o){
  const S=p.S,n=S.length;s=s<0?0:s>p.L?p.L:s;let i=p.i;if(i>n-2)i=0;while(i<n-2&&S[i+1]<s)i++;while(i>0&&S[i]>s)i--;p.i=i;
  const l=S[i+1]-S[i]||1,f=(s-S[i])/l,dx=(p.x[i+1]-p.x[i])/l,dz=(p.z[i+1]-p.z[i])/l;o.x=p.x[i]+dx*l*f;o.z=p.z[i]+dz*l*f;o.dx=dx;o.dz=dz;o.a=Math.atan2(dx,dz);o.y=p.y[i]+(p.y[i+1]-p.y[i])*f;if(o.y!==o.y)o.y=f<.5?p.y[i]:p.y[i+1];return o
 }
 function edge(i){
  if(edges[i])return edges[i];const n=D.n[i],w=D.w[i]/100,e=edges[i]={i,id:D.id[i],a:D.a[i],b:D.b[i],n,w,f:D.f[i],v:D.v[i]*50,lanes:[],from:0,L:0},b=first[i],c=first[i+1]-b;
  for(let k=0;k<n;k++){
   const X=[],Z=[],Y=[],S=[0];
   for(let j=0;j<c;j++){
    // left of the right-hand lane by k lanes
    let ux=0,uz=0;for(const [p,q] of[[j-1,j],[j,j+1]])if(p>=0&&q<c){const x=px[b+q]-px[b+p],z=pz[b+q]-pz[b+p],l=Math.hypot(x,z)||1;ux+=x/l;uz+=z/l}const l=Math.hypot(ux,uz)||1,m=Math.min(1.5,(j&&j<c-1?2:1)/l);X.push(px[b+j]+uz/l*k*w*m);Z.push(pz[b+j]-ux/l*k*w*m);Y.push(py[b+j]);if(j)S.push(S[j-1]+Math.hypot(X[j]-X[j-1],Z[j]-Z[j-1]))
   }
   // from where the last corner lets go to where cars stop for the next
   const L=S[c-1],lo=Math.min(D.s[i]/10,L*.45),hi=L-Math.min(D.t[i]/10,L*.45),x=[],z=[],y=[],put=s=>{let j=1;while(j<c-1&&S[j]<s)j++;const f=(s-S[j-1])/(S[j]-S[j-1]||1),h=Y[j-1]+(Y[j]-Y[j-1])*f;x.push(X[j-1]+(X[j]-X[j-1])*f);z.push(Z[j-1]+(Z[j]-Z[j-1])*f);y.push(h===h?h:f<.5?Y[j-1]:Y[j])};
   put(lo);for(let j=0;j<c;j++)if(S[j]>lo+.3&&S[j]<hi-.3){x.push(X[j]);z.push(Z[j]);y.push(Y[j])}put(hi);e.lanes.push(path(x,z,y,e.f,i*8+k))
  }
  e.L=e.lanes[0].L;return e
 }
 /* Through a corner, from the end of one lane to the start of another. */
 const joints=new Map(),A0={},B0={};
 function joint(e,k,f,j){
  const id=e.i*8+k+'>'+(f.i*8+j);let c=joints.get(id);if(c)return c;const p=e.lanes[k],q=f.lanes[j];at(p,p.L,A0);at(q,0,B0);
  const dx=B0.x-A0.x,dz=B0.z-A0.z,d=Math.hypot(dx,dz),det=A0.dx*B0.dz-A0.dz*B0.dx,turn=angle(B0.a-A0.a);let h=d*.38,g=h;
  if(Math.abs(det)>.25){const u=(dx*B0.dz-dz*B0.dx)/det,v=(dx*A0.dz-dz*A0.dx)/det;if(u>.5&&v<-.5&&u<d*1.5&&-v<d*1.5){h=u*.8;g=-v*.8}}
  if(Math.abs(turn)>2.6)h=g=Math.max(3.5,d*.7);
  const x=[],z=[],y=[],n=Math.max(2,Math.min(14,Math.ceil(d/1.6)));for(let i=0;i<=n;i++){const t=i/n,r=1-t,b0=r*r*r,b1=3*r*r*t,b2=3*r*t*t,b3=t*t*t;x.push(A0.x*(b0+b1)+A0.dx*h*b1+B0.x*(b2+b3)-B0.dx*g*b2);z.push(A0.z*(b0+b1)+A0.dz*h*b1+B0.z*(b2+b3)-B0.dz*g*b2);y.push(A0.y===A0.y&&B0.y===B0.y?A0.y+(B0.y-A0.y)*t:A0.y===A0.y?A0.y:B0.y)}
  c=path(x,z,y,Math.abs(turn)<.3?Math.max(e.f===HIGHWAY&&f.f===HIGHWAY?1:0,Math.min(e.f,f.f)):0,id);c.turn=turn;c.node=e.b;c.hits=new Map();if(joints.size>6000)joints.clear();joints.set(id,c);return c
 }
 /* Do two ways through a corner cross or meet? */
 function meets(p,q){
  let r=p.hits.get(q);if(r!==undefined)return r;r=false;const A={},B={};for(let s=0;s<=p.L&&!r;s+=1.3){at(p,s,A);for(let t=0;t<=q.L;t+=1.3){at(q,t,B);if((A.x-B.x)**2+(A.z-B.z)**2<4.6){r=true;break}}}p.hits.set(q,r);q.hits.set(p,r);return r
 }
 /* What rules the far end of a street: a signal, a stop sign, all stop, giving way, or nothing. */
 let ruled=null;const OUTER=1e5,RULES=[null,{k:'stop'},{k:'all'},{k:'yield'},null];
 function rule(e){
  const N=typeof StreetPlace!=='undefined'&&StreetPlace.nodes;if(!N)return null;if(ruled!==N){ruled=N;for(const q of edges)if(q)q.rule=undefined}
  if(e.rule!==undefined)return e.rule;const o=N.get(e.b),leg=o?.legs.find(l=>l.id===e.id>>1);let r=null;
  if(e.f===RAMP&&(out.get(e.b)||[]).some(i=>D.f[i]===HIGHWAY||D.f[i]===BOULEVARD))r={k:'yield'};
  else if(leg&&o.legs.length>2&&e.f!==HIGHWAY){
   if(o.type==='signal'){const b=N.get(e.a);r=e.L<20&&b?.type==='signal'&&b.o===o.o?null:{k:'signal',at:{g:leg.g||0,o:o.o}}}
   else if(o.type==='allway')r={k:'all'};else if(StreetPlace.minor(o.legs).includes(leg))r={k:'stop'}
  }
  // past the city line: the file says; at a corner of the city the light is that of the street it lines up with
  if(!r&&D.r[e.i])r=RULES[D.r[e.i]];
  if(!leg&&e.id>=OUTER*2&&o?.type==='signal'){at(e.lanes[0],e.L,A0);let b=null,m=0;for(const l of o.legs){const d=Math.abs(l.x*A0.dx+l.z*A0.dz);if(d>m){m=d;b=l}}if(b)r={k:'signal',at:{g:b.g||0,o:o.o}}}
  return e.rule=r
 }
 /* ---- the road under the wheels ---- */
 const loaded=(x,z)=>Rebuild.tiles.has(tkey(Math.floor(x/128),Math.floor(z/128)));
 function ground(p,x,z,y){
  if(y!==y&&p.kind){const low=Rebuild.sample(x,z,1);if(low!=null)return low;if(x>1400&&Math.abs(z-East.center(x))<12.2)return East.floor(x,z,East.height(x))??East.height(x)}
  return Buses.surf(x,z,y)
 }
 function height(p,s){
  const f=(s<0?0:s>p.L?p.L:s)/3,i=Math.floor(f),get=j=>{let h=p.top.get(j);if(h===undefined){at(p,j*3,A0);h=ground(p,A0.x,A0.z,A0.y);if(h===h&&loaded(A0.x,A0.z))p.top.set(j,h)}return h};
  const u=get(i);return u+(get(i+1)-u)*(f-i)
 }
 /* ---- a car ---- */
 const KINDS=[];let total=0;
 function kinds(){
  // everyday cars, then those that work for a living: an estimate
  for(const [k,n] of [...Object.entries(CarModels.STREET).map(([k,v])=>[k,v[0]]),['van',4],['taxi',2],['boxtruck',2.5],['mail',.6],['trash',.4],['schoolbus',.4]]){const id=Driver.idOf(k);if(!id||!CGEO[k])continue;const M=MOTORS[id],s=CarCrash.size(M);KINDS.push({k,id,M,L:s.L,W:s.w,H:s.H,to:total+=n,truck:s.L>3})}
 }
 const PAINT=['#e8e9ea','#e8e9ea','#e8e9ea','#17191c','#17191c','#17191c','#70757b','#70757b','#a9adb2','#a9adb2','#23395f','#365a86','#8c1f1f','#a62a22','#5d4a38','#2f4a3a','#c9b899'];
 function somebody(){let r=Math.random()*total;for(const k of KINDS)if((r-=0)<k.to)return k;return KINDS[0]}
 /* Which way at the end of this street: busy streets draw more, straight on more than a turn. */
 function choose(c){
  const e=c.e,L=out.get(e.b)||[];let sum=0;const o=[];
  for(const i of L){const f=edge(i);if(f.id>>1===e.id>>1&&f.b===e.a)continue;at(e.lanes[0],e.L,A0);at(f.lanes[0],0,B0);const t=angle(B0.a-A0.a),b=Math.abs(t);if(b>2.7)continue;const w=f.v*(b<.5?3:e.f===HIGHWAY?1:b<2?.7:.15);o.push([f,t,sum+=w])}
  if(!o.length){const f=L.map(edge).find(f=>f.id>>1===e.id>>1&&f.b===e.a);c.next=f?{e:f,t:Math.PI}:null;return}
  const r=Math.random()*sum,q=o.find(q=>q[2]>=r)||o[0];c.next={e:q[0],t:q[1],o}
 }
 /* The lane that leads there (0 is the right-hand one), and the lane it leads to. */
 const lead=(c,t)=>{const n=c.e.n;return t>.5?n-1:t<-.5?0:c.k};
 function plan(c){
  if(!c.next){c.way=null;return}const {e:f,t}=c.next,e=c.e;let j=t>.5?f.n-1:t<-.5?0:e.n===f.n?c.k:c.k>=e.n-1&&f.n>1?f.n-1:Math.min(c.k,f.n-1);
  // where a road takes in another or splits, the nearest lane
  if(Math.abs(t)<.5&&(e.f||f.f)){let b=1e9;at(e.lanes[c.k],e.lanes[c.k].L,A0);for(let i=0;i<f.n;i++){at(f.lanes[i],0,B0);const d=Math.abs((B0.x-A0.x)*A0.dz-(B0.z-A0.z)*A0.dx);if(d<b){b=d;j=i}}}
  c.way={p:joint(e,c.k,f,j),e:f,k:j}
 }
 function enter(c,e,k,s){c.e=e;c.k=k;c.p=e.lanes[k];c.s=s;c.go=false;c.wait=0;c.arr=0;c.hold=false;choose(c);c.want=c.next?lead(c,c.next.t):k;plan(c)}
 function spawn(e,k,s,o={}){
  const q=o.kind||somebody(),c={id:++serial,q,L:q.L,W:q.W,e,k,p:e.lanes[k],s,v:0,lat:0,swing:0,x:0,y:NaN,z:0,a:0,pitch:0,gap:99,gv:0,look:Math.random()*.15,stuck:0,wait:0,arr:0,back:null,pace:rnd(.88,1.12),brake:0,sig:0,col:q.truck||q.k==='taxi'||q.k==='mail'?pick(q.M.cols):pick(PAINT)};
  enter(c,e,k,s);c.lat=-aside(e,s);c.v=Math.min(c.p.V[Math.floor(s/4)]||5,FREE[e.f])*.75;pose(c,0);a.push(c);return c
 }
 const O={},O2={};
 /* A place d metres ahead of the car's middle, on the way it is going to take. */
 function ahead(c,d,o){
  let s=c.s+d,p=c.p;if(s<0&&c.back){at(c.back,c.back.L+s,o)}
  else if(s<=p.L)at(p,s,o);
  else if(c.way){s-=p.L;if(c.e&&s<=c.way.p.L)at(c.way.p,s,o);else{if(c.e)s-=c.way.p.L;const q=c.way.e.lanes[c.way.k];if(s>q.L)return null;at(q,s,o)}}
  else return null;
  const l=c.lat;if(l){o.x-=o.dz*l;o.z+=o.dx*l}return o
 }
 function level(c,d){let s=c.s+d,p=c.p;if(s<0&&c.back)return height(c.back,c.back.L+s);if(s<=p.L||!c.way)return height(p,s);s-=p.L;return c.e?height(c.way.p,s):height(c.way.e.lanes[c.way.k],s)}
 function pose(c,dt){
  const h=c.L*.58;ahead(c,-h,O);const x=O.x,z=O.z;if(!ahead(c,h,O2)){O2.x=O.x+O.dx*2*h;O2.z=O.z+O.dz*2*h}
  c.x=(x+O2.x)/2;c.z=(z+O2.z)/2;c.a=Math.atan2(O2.x-x,O2.z-z);const u=level(c,-h),v=level(c,h),y=(u+v)/2;if(y!==y)return;c.y=c.y===c.y&&Math.abs(c.y-y)<2?damp(c.y,y,14,dt):y;c.pitch=damp(c.pitch,Math.abs(v-u)<h?Math.atan2(v-u,2*h):0,12,dt||9)
 }
 /* ---- everything that stands or moves on the road, in squares of 8 m ---- */
 let used=[];
 /* Streets shut for a while, {x,y,z,r}: nobody drives in, whoever is inside drives out. (events-party.js) */
 const shut=[],inside=(h,x,z)=>Math.hypot(h.x-x,h.z-z)<h.r+2;
 function put(x,z,r,y,vx,vz,who,kind){const k=key(x,z),o=[x,z,r,y,vx,vz,who,kind];let q=grid.get(k);if(!q)grid.set(k,q=[]);if(!q.length)used.push(q);q.push(o)}
 function gather(){
  for(const q of used)q.length=0;used=[];if(grid.size>4000)grid.clear();
  for(const c of a){const s=Math.sin(c.a),k=Math.cos(c.a),n=c.L>3?2:1,m=(c.L-.85)/n;for(let i=-n;i<=n;i++)put(c.x+s*m*i,c.z+k*m*i,.86,c.y,s*c.v,k*c.v,c,'car')}
  const near=(x,z)=>Math.abs(x-last.x)<FAR&&Math.abs(z-last.z)<FAR;
  for(const b of Buses.live)if(near(b.p.x,b.p.z)){const q=b.spec,s=Math.sin(b.p.yaw),k=Math.cos(b.p.yaw),v=b.v;for(let m=-q.front;m<=q.back+(q.tail?q.tail.L*.9:0);m+=2.4)put(b.p.x+s*m,b.p.z+k*m,1.2,b.p.y,-s*v,-k*v,b,b.stop?'halt':'bus')}
  for(const t of Trains.now)if((t.q.mode==='T'||t.q.mode==='G')&&t.cars[0]&&near(t.cars[0].x,t.cars[0].z))for(const c of t.cars){const s=Math.sin(c.yaw),k=Math.cos(c.yaw),v=t.v||0;for(const m of[-6,-3,0,3,6])put(c.x+s*m,c.z+k*m,1.25,c.y,-s*v,-k*v,t,'bus')}
  for(const v of Driver.cars){const S=CarCrash.size(v.K),s=Math.sin(v.h),k=Math.cos(v.h),mine=v===Driver.on;for(const m of[-S.L*.65,0,S.L*.65])put(v.x+s*m,v.z+k*m,S.w,v.h0,mine?-s*v.v:0,mine?-k*v.v:0,v,mine?'you':'still')}
  if(typeof Police!=='undefined'){for(const v of Police.cars){const s=Math.sin(v.a),k=Math.cos(v.a);for(const m of[-1.6,0,1.6])put(v.x+s*m,v.z+k*m,1,v.y,s*v.v,k*v.v,v,v.men||v.dead?'still':'police')}for(const o of Police.men)put(o.x,o.z,.4,o.y,0,0,o,'man')}
  if(typeof Crowd!=='undefined')for(const p of Crowd.a)if(!p.held&&p.up&&!p.dare&&(p.mode==='cross'&&p.kerb||p.fear)){const g=p.gv||0;put(p.x,p.z,.45,p.y,0,0,p,'man');if(g>.3)put(p.x+Math.sin(p.a)*g*.9,p.z+Math.cos(p.a)*g*.9,.45,p.y,0,0,p,'man')}
  if(typeof Cyclists!=='undefined')for(const b of Cyclists.a){const s=Math.sin(b.p.a),k=Math.cos(b.p.a);for(const m of[-.5,.5])put(b.p.x+s*m,b.p.z+k*m,.4,b.p.y,s*b.v,k*b.v,b,'bike')}
  for(const h of shut){const n=Math.ceil(h.r*TAU/2);for(let i=0;i<n;i++)put(h.x+Math.cos(i*TAU/n)*h.r,h.z+Math.sin(i*TAU/n)*h.r,.8,h.y,0,0,h,'hold')}
  if(!Rebuild.flight&&!Driver.on&&!Hero.inside())put(P.x,P.z,.4,P.y,P.kx||0,P.kz||0,P,'man');
 }
 /* How far the way is free, in metres from the bumper, and how fast whatever is there moves along it. */
 function scan(c,far,lat){
  const keep=c.lat;if(lat!==undefined)c.lat=lat;c.by=null;c.gv=0;let r=far;const wide=c.W-.05;
  loop:for(let m=0;m<=far;m+=1.4){
   if(!ahead(c,c.L+m,O)){c.gv=0;if(!c.next&&c.e)r=m;break}
   const X=O.x,Z=O.z,i=Math.floor(X/8),j=Math.floor(Z/8),fx=X/8-i,fz=Z/8-j;let best=null,bd=1e9;
   for(let u=fx<.35?-1:0;u<=(fx>.65?1:0);u++)for(let v=fz<.35?-1:0;v<=(fz>.65?1:0);v++){const q=grid.get((i+u)*65536+j+v);if(q)for(const o of q){
    if(o[6]===c||o[6]===c.free||o[7]==='hold'&&inside(o[6],c.x,c.z)||Math.abs(o[3]-c.y)>2.6+m*.09)continue;const x=o[0]-X,z=o[1]-Z,al=x*O.dx+z*O.dz,R=o[2]+wide-(o[7]==='car'?.12:0);if(x*x+z*z>R*R+1||Math.abs(x*O.dz-z*O.dx)>R||al<-1.2)continue;
    // whoever comes the other way on the same street has a side of their own
    if(o[7]==='car'&&!c.swing&&o[6].e&&c.e&&o[6].e.id>>1===c.e.id>>1&&o[6].e.id!==c.e.id)continue;
    if(al<bd){bd=al;best=o}}}
   if(best){r=Math.max(0,m+bd-best[2]*.9);c.by=best;c.gv=Math.max(0,best[4]*O.dx+best[5]*O.dz);break loop}
  }
  // out of the lane there may be parked cars
  if(lat&&typeof StreetParking!=='undefined')for(let m=4;m<r;m+=2.5){if(!ahead(c,c.L+m,O))break;if(StreetParking.hit(O.x,O.z,c.y,wide)){r=m;break}}
  c.lat=keep;return r
 }
 /* ---- corners ---- */
 const clock=()=>performance.now()/1000+(typeof StreetDetails!=='undefined'?StreetDetails.shift||0:0);
 const lit=()=>typeof StreetDetails!=='undefined'&&StreetDetails.stats.items>0;
 /* May this one go, as far as the others at the corner are concerned? */
 function free(c,r){
  const mine=c.way.p,need=mine.L/5+(r.k==='yield'?.8:1.6),left=mine.turn>.5;
  for(const q of nodes.get(c.e.b)||[]){
   if(q===c||q.e===c.e||!q.e&&q.from===c.e)continue;
   if(!q.e){if(q.p.node===c.e.b&&meets(mine,q.p)&&q.s<q.p.L-1)return false;continue}
   if(!q.way||q.hold&&r.k!=='all'||!meets(mine,q.way.p))continue;const d=q.p.L-q.s-q.L,R=rule(q.e);
   if(r.k==='all'||r.k==='stop'&&R?.k==='stop'){if(q.arr&&q.arr<c.arr&&d<3)return false;continue}
   if(r.k==='signal'&&left&&q.way.p.turn>.5)continue;
   if(d<Math.max(q.v,q.go?3:0)*need+1&&(q.v>1||q.go))return false
  }
  return true
 }
 /* Someone still in the crossing, across the way this one is going. */
 function taken(c){for(const q of nodes.get(c.e.b)||[])if(!q.e&&q!==c&&q.from!==c.e&&q.p.node===c.e.b&&q.s<q.p.L-1&&meets(c.way.p,q.p))return true;return false}
 /* Is there room for it on the far side? */
 function room(c){const e=c.way.e,k=c.way.k,n=c.L*2+2.5;for(const q of nodes.get(e.b)||[])if(q.e===e&&q.k===k&&q.v<1.5&&q.s-q.L<n&&q.s-q.L<e.L)return false;return true}
 /* Metres to the place where it has to stop, or far. */
 function corner(c,dt){
  const d=c.p.L-c.s-c.L;c.hold=false;if(!c.e||!c.way||c.go)return 999;if(d>c.v*c.v/3.4+14)return 999;
  let r=rule(c.e),stop=false;const t=clock();
  if(r?.k==='signal'){
   if(!lit())r=null;else{const l=StreetDetails.light(r.at,t),turn=c.way.p.turn;
    if(l==='red')stop=!(turn<-.5&&c.wait>1.2&&free(c,r)&&d<2.5);
    else if(l==='amber')stop=d>c.v*c.v/6&&!(c.wait>2&&turn>.5&&free(c,r));
    else stop=turn>.5&&d<9&&!free(c,r)||d<12&&c.wait<14&&taken(c)}
  }else if(r){
   if(r.k==='yield')stop=d<30&&!free(c,r);
   else{if(d<1.8&&c.v<.7&&!c.arr)c.arr=t;stop=!c.arr||t-c.arr<.7||!free(c,r)}
  }
  if(!stop&&c.e.f===STREETS&&d<8&&c.wait<14&&!room(c))stop=true;
  if(d<2.6&&c.v<.4)c.wait+=dt;
  // Nobody waits for ever at a stop sign.
  if(stop&&c.wait>22&&r?.k!=='signal')stop=false;
  if(!stop){if(d<Math.max(1.2,c.v*c.v/6))c.go=true;return 999}
  if(d<-1.5&&c.v>1){c.go=true;return 999}
  c.hold=true;return Math.max(0,d)
 }
 /* ---- lanes ---- */
 function beside(c,k){for(const q of nodes.get(c.e.b)||[])if(q!==c&&q.e===c.e&&(q.k===k||Math.abs(q.lat)>1&&q!==c)){const d=q.s-c.s,g=c.L+q.L;if(d>-g-2-Math.max(0,q.v-c.v)*2.2&&d<g+2+Math.max(0,c.v-q.v)*2)return false}return true}
 function shift(c,k){const w=(k-c.k)*c.e.w,p=c.e.lanes[k];c.s*=p.L/c.p.L;c.p=p;c.k=k;c.lat+=w;c.back=null;c.sig=w>0?1:-1;plan(c)}
 function lanes(c){
  const e=c.e;if(!e||e.n<2||c.go||Math.abs(c.lat)>.4||c.swing)return;const left=e.L-c.s;
  if(c.want!==c.k){
   const k=c.k+Math.sign(c.want-c.k);if(left>12&&beside(c,k))return shift(c,k);
   // Too late for that turn: somewhere this lane leads to.
   if(left<Math.max(14,c.v*1.5)&&c.next.o){const o=c.next.o.filter(([,t])=>t>.5?c.k===e.n-1:t<-.5?!c.k:true);if(o.length){const [f,t]=pick(o);c.next={e:f,t,o:c.next.o}}c.want=c.k;plan(c)}
   return
  }
  // Something slow ahead, and the next lane is free.
  if(left<45||!c.by||c.gap>16||c.gv>c.v0*.55||Math.random()>.1)return;const ok=[c.k+1,c.k-1].filter(k=>k>=0&&k<e.n&&beside(c,k));if(ok.length){const back=c.want;shift(c,ok[0]);c.want=left>90&&back!==c.k&&Math.abs(c.next?.t||0)>.5?back:c.k}
 }
 /* ---- driving ---- */
 const aside=(e,s)=>typeof StreetParking!=='undefined'?StreetParking.aside(e,s):0;
 function siren(c){
  if(typeof Police==='undefined'||!Police.n)return false;for(const v of Police.cars)if(!v.men&&!v.bye&&!v.dead){const x=v.x-c.x,z=v.z-c.z,d=Math.hypot(x,z);if(d<42&&(x*Math.sin(c.a)+z*Math.cos(c.a)<4||d<14)&&Math.abs(v.v)>3)return true}return false
 }
 function drive(c,dt){
  const near=Math.abs(c.x-last.x)<120&&Math.abs(c.z-last.z)<120;
  if((c.look-=dt)<0){
   c.look=near?.1+Math.random()*.05:.22+Math.random()*.1;const far=Math.max(9,c.v*c.v/3.6+c.v*1.2+6);c.gap=scan(c,far);c.clear=!c.by;c.pull=near&&siren(c);lanes(c)
  }else if(!c.clear)c.gap=Math.max(0,c.gap-Math.max(-2,c.v-c.gv)*dt);
  const V=c.p.V,j=Math.min(V.length-1,Math.floor(c.s/4));let v0=V[j];
  // slower in time for the next bend
  const look=c.v*c.v/3.4+4;for(let i=j+1;i<V.length&&i*4-c.s<look;i++)v0=Math.min(v0,Math.sqrt(V[i]**2+3.4*Math.max(0,i*4-c.s)));
  if(c.way&&c.p.L-c.s<look){const W=c.e?c.way.p.V:c.way.e.lanes[c.way.k].V,d=Math.max(0,c.p.L-c.s);for(let i=0;i<W.length&&i<4;i++)v0=Math.min(v0,Math.sqrt(W[i]**2+3.4*(d+i*4)))}
  v0=c.v0=Math.max(1.5,v0*c.pace*(W.weather==='snow'?.7:W.weather==='rain'?.88:1));if(c.pull)v0=Math.min(v0,2.2);if(c.swing)v0=Math.min(v0,6);
  const stop=corner(c,dt);let acc=ACC*(1-(c.v/v0)**4);if(c.v>v0)acc=Math.max(acc,-BRK);
  const idm=(gap,vl,s0)=>{const s=s0+Math.max(0,c.v*1.15+c.v*(c.v-vl)/(2*Math.sqrt(ACC*BRK)));acc=Math.min(acc,ACC*(1-(c.v/v0)**4-(s/Math.max(.1,gap))**2))};
  if(!c.clear)idm(c.gap,c.gv,c.by?.[7]==='man'?1.6:2);if(stop<900)idm(stop+1.6,0,1.9);
  acc=Math.max(-7.5,acc);const was=c.v;c.v=Math.max(0,c.v+acc*dt);if(c.v<.12&&acc<=0)c.v=0;if(!c.clear&&c.gap<.4)c.v=0;if(c.rage>0){c.v=Math.min(12,was+13*dt);c.stuck=0}
  c.brake=acc<-.6||c.v<.15?.35:Math.max(0,c.brake-dt);
  // Held up by something that isn't going anywhere: past it, if nobody comes.
  if(c.v<.3&&!c.hold&&!c.clear){
   c.stuck+=dt;const k=c.by?.[7];if(c.e&&!c.swing&&c.stuck>3.5&&(k==='still'||k==='halt'||k==='you'&&c.stuck>9)&&c.p.L-c.s>16){for(const s of c.e.n>1&&c.k?[2.9,-2.9]:[-2.9]){if(scan(c,26,s)>25){c.swing=s;c.run=0;c.gap=9;c.clear=true;c.look=.3;break}}}
   // Two that wait for each other: one squeezes by.
   if(k==='car'&&c.stuck>14&&!c.free&&c.by[6].v<.3&&Math.abs(angle(c.by[6].a-c.a))>.5){c.free=c.by[6];c.stuck=6}
   if(near&&c.stuck>7&&(c.honk=(c.honk||0)-dt)<0){c.honk=rnd(6,18);if(k!=='car'&&k!=='hold'&&Math.hypot(c.x-P.x,c.z-P.z)<45)Snd.play('honk')}
  }else if(c.v>1)c.stuck=Math.max(0,c.stuck-dt*4);
  if(c.v>2&&c.free)c.free=(c.ft=(c.ft||0)+dt)>3?(c.ft=0,null):c.free;
  const d=c.v*dt;c.s+=d;if(c.swing&&((c.run+=d)>9||!c.e)&&(!c.e||scan(c,9,0)>8.5)&&(c.run>14||!c.e))c.swing=0;
  if(c.pull&&c.look>.09)c.tight=typeof StreetParking!=='undefined'&&[-c.L,0,c.L,c.L+3].some(d=>StreetParking.hit(c.x+Math.cos(c.a)*-(.75-c.lat)+Math.sin(c.a)*d,c.z+Math.sin(c.a)*(.75-c.lat)+Math.cos(c.a)*d,c.y,c.W+.1));
  const side=c.swing||(c.pull&&!c.tight?.75:-aside(c.e,c.s)),slip=Math.max(.25,Math.min(1.3,c.v*.22))*dt;c.lat+=clamp(side-c.lat,-slip,slip);
  if(c.s>=c.p.L){
   if(!c.way){c.dead=true;return}
   const rest=c.s-c.p.L;c.back=c.p;
   if(c.e){c.from=c.e;c.p=c.way.p;c.s=rest;c.e=null}else{const {e,k}=c.way;enter(c,e,k,rest)}
  }
  const t=c.e?c.next?.t||0:c.p.turn,soon=c.e?c.p.L-c.s<32:true;c.sig=Math.abs(c.lat)>.5&&c.e?c.sig:soon&&Math.abs(t)>.5&&Math.abs(t)<2.8?t>0?1:-1:0
 }
 /* ---- how many, and where ---- */
 function rate(L){const h=((W.day*24-.5)%24+24)%24,i=Math.floor(h),k=h-i;return (L[i]*(1-k)+L[(i+1)%24]*k)/100}
 /* Cars on a metre of this street now. */
 const density=(f,v)=>v*rate(f?HOURS.highway:HOURS.street)/(MEAN[f]*1000);
 function look(view){
  scanned={x:view.x,z:view.z,t:0};slots=[];want=0;const seen=new Set(),i=Math.floor(view.x/128),j=Math.floor(view.z/128),dens=[0,1,2,3].map(f=>density(f,1)),o={};
  for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++)for(const n of cells.get((i+u)*4096+j+v)||[]){
   if(seen.has(n))continue;seen.add(n);const e=edge(n),p=e.lanes[0];if(p.L<9)continue;const m=Math.max(1,Math.round(p.L/16)),w=dens[e.f]*e.v*(p.L+(D.s[n]+D.t[n])/10)/m;
   for(let k=0;k<m;k++){const s=(k+.5)*p.L/m;at(p,s,o);const d=Math.hypot(o.x-view.x,o.z-view.z);if(d<FAR)slots.push([e,s,p.L/m,want+=w,o.x,o.z,d])}
  }
 }
 function birth(first,view){
  const r=Math.random()*want;let i=0,j=slots.length-1;while(i<j){const m=i+j>>1;slots[m][3]<r?i=m+1:j=m}const q=slots[i];if(!q)return;
  const [e,s0,len,,x,z]=q,d=Math.hypot(x-view.x,z-view.z);if(d>FAR||!loaded(x,z)||d<(first?9:60)||!first&&d<215&&inView(x,z,8))return;
  const s=clamp(s0+rnd(-.5,.5)*len,3,e.L-3);if(!(s>=3))return;const k=Math.floor(Math.random()*e.n);at(e.lanes[k],Math.min(s,e.lanes[k].L),O);if(!first&&Math.hypot(O.x-view.x,O.z-view.z)<215&&inView(O.x,O.z,8))return;
  for(const c of a)if(Math.abs(c.x-O.x)<9&&Math.abs(c.z-O.z)<9)return;
  for(const b of Buses.live)if(Math.hypot(b.p.x-O.x,b.p.z-O.z)<16)return;for(const v of Driver.cars)if(Math.hypot(v.x-O.x,v.z-O.z)<9)return;
  const c=spawn(e,k,s);if(c.y!==c.y||shut.some(h=>inside(h,c.x,c.z)))drop(c)
 }
 function drop(c){solid(c,false);const i=a.indexOf(c);if(i>=0)a.splice(i,1)}
 /* ---- drawing: a few meshes for everybody ---- */
 const sets=new Map(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),ONE=new T.Vector3(1,1,1),K=new T.Color();let lamps=null;
 function set(k,lod,night){
  const id=k+lod+night;let m=sets.get(id);if(m)return m;m=new T.InstancedMesh(CarModels.geo(k,lod,night),MAT.car,lod?lod>1?MOST:70:CLOSE);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,K.set('#fff'));m.castShadow=lod<2;m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.name='Traffic '+k;sets.set(id,m);root.add(m);return m
 }
 function lamp(c,x,y,z,col){
  if(lamps.count>=600)return;const s=Math.sin(c.a),k=Math.cos(c.a),h=c.y+y+Math.sin(c.pitch)*z;lamps.setMatrixAt(lamps.count,M.compose(V.set(c.x-k*x+s*z,h,c.z+s*x+k*z),Q.setFromEuler(E.set(-c.pitch,c.a,0)),ONE));lamps.setColorAt(lamps.count++,K.set(col))
 }
 function draw(){
  const cam=W.cam.position,night=U.night?.value>.35?1:0,blink=U.time.value*1.5%1<.5;let close=0;
  if(!lamps){lamps=new T.InstancedMesh(new T.BoxGeometry(.2,.11,.05),new T.MeshBasicMaterial({color:'#fff'}),600);lamps.setColorAt(0,K.set('#fff'));lamps.frustumCulled=false;lamps.name='Traffic lamps';root.add(lamps)}
  for(const m of sets.values())m.count=0;lamps.count=0;
  for(const c of a)c.d=Math.hypot(c.x-cam.x,(c.y-cam.y)*1.5,c.z-cam.z);
  a.sort((p,q)=>p.d-q.d);
  for(const c of a){
   if(c.d>40&&!inView(c.x,c.z,4))continue;const lod=c.d<26&&close<CLOSE?(close++,0):c.d<48?1:2,m=set(c.q.k,lod,night);if(m.count>=m.instanceMatrix.count)continue;
   m.setMatrixAt(m.count,M.compose(V.set(c.x,c.y+.03,c.z),Q.setFromEuler(E.set(c.pitch,c.a+Math.PI,0)),ONE));m.setColorAt(m.count++,K.set(c.col));
   if(c.d<110){const w=c.W-.26,l=c.L-.03,h=c.q.H*.46;if(c.brake>0){lamp(c,w,h,-l,'#ff2114');lamp(c,-w,h,-l,'#ff2114')}if(c.sig&&blink){const u=-c.sig*w;lamp(c,u,h-.12,-l,'#ff9a1a');lamp(c,u,h-.08,l,'#ff9a1a')}}
  }
  for(const m of [...sets.values(),lamps]){m.visible=m.count>0;if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
 }
 /* ---- in the way of the player, and the player in its way ---- */
 function solid(c,yes){if(c.box){rmCol(c.box);c.box=null}if(!yes)return;const o=c.box=addCol(c.x,c.z,c.W-.04,c.L,c.a,'traffic');o.y0=c.y-.3;o.y1=c.y+c.q.H;o.traffic=c}
 function touch(c,dt){
  const s=Math.sin(c.a),k=Math.cos(c.a);
  if(c.v>4)for(const p of [...Crowd.a])if(p.up&&!p.held){const x=p.x-c.x,z=p.z-c.z;if(Math.abs(x)<5&&Math.abs(z)<5&&Math.abs(p.y-c.y)<1.6&&Math.abs(x*k-z*s)<c.W&&Math.abs(x*s+z*k)<c.L)Crowd.strike(p,(c.v-2)*7,V3(s,.28,k),c.v,false)}
  if(Driver.on||Rebuild.flight||Hero.inside()||Math.abs(P.y-c.y)>1.2)return;const x=P.x-c.x,z=P.z-c.z,al=x*s+z*k,lat=x*k-z*s,w=c.W+.33;if(Math.abs(lat)>w||Math.abs(al)>c.L+.33)return;
  const e=Math.sign(lat)||1,X=c.x+k*e*(w+.03)+s*al,Z=c.z-s*e*(w+.03)+k*al,g=Rebuild.ground(X,Z,P.y+.1,0);if(c.v>2.5&&al>0&&!(c.ran>U.time.value)){c.ran=U.time.value+1;Hero.hurt?.(clamp((c.v-2)*4.5,5,70),'car');Snd.play('hit');P.kx+=s*c.v*.8;P.kz+=k*c.v*.8;c.v*=.4}
  if(g&&Math.abs(g.h-P.y)<1.2){P.x=X;P.z=Z;P.y=g.h}
 }
 /* A traffic car becomes one of the player's kind: hit hard, or taken. */
 function loosen(c){if(!a.includes(c))return null;drop(c);const v=Driver.spawn(c.q.id,{x:c.x,z:c.z,y:c.y+.2,yaw:c.a+Math.PI,col:c.col});if(v){v.rd.vx=Math.sin(c.a)*c.v;v.rd.vz=Math.cos(c.a)*c.v}return v}
 function nearest(x,y,z,reach){let b=null;for(const c of a){if(c.v>2.5||Math.abs(c.y-y)>1.6)continue;const s=Math.sin(c.a),k=Math.cos(c.a),dx=x-c.x,dz=z-c.z,d=Math.hypot(Math.max(0,Math.abs(dx*k-dz*s)-c.W),Math.max(0,Math.abs(dx*s+dz*k)-c.L));if(d<reach){reach=d;b=c}}return b}
 /* The driver has to get out, and runs. */
 function take(c){
  const k=Math.cos(c.a),s=Math.sin(c.a),x=c.x+k*(c.W+.6),z=c.z-s*(c.W+.6),y=Rebuild.ground(x,z,c.y+.1,0)?.h,v=loosen(c);if(!v)return null;
  if(y!=null&&typeof Crowd!=='undefined'&&Crowd.amount){let w=null,m=20;for(const r of Walkways.near(x,z,30))for(const q of r.sides||[]){const u=Walkways.where(q,x,z),o=Walkways.spot(q,u,.5,{}),d=Math.hypot(o.x-x,o.z-z);if(d<m){m=d;w=[q,u]}}
   if(w){const p=Crowd.person(Math.floor(Math.random()*Crowd.LOOK),x,y,z,{way:w[0],s:w[1],mode:'walk',a:c.a});Crowd.scare(p,{x:P.x,z:P.z,far:60});Crowd.talk(p,pick(['My car!','Yo! That’s my car!','HELP!','Are you serious?!']),'#ffd8c8')}}
  if(typeof Police!=='undefined'&&typeof Crowd!=='undefined'){if(!Police.n)Police.crime(1,'Car taken from its driver')};return v
 }
 /* ---- every frame ---- */
 /* still: the night everything stops (story8.js). Cars are there and stand where they are. */
 let still=false;
 function update(dt,view){
  if(!on||!W.scene)return;if(!tried)load().catch(e=>console.warn('Traffic off:',e.message));if(!ready||!CarModels.ready||!StreetPlace.nodes||Rebuild.loading)return;
  if(!root){root=new T.Group();root.name='Traffic';W.scene.add(root);kinds()}
  dt=Math.min(dt,.1);if(!(dt>0)){draw();return}
  if(last&&Math.hypot(view.x-last.x,view.z-last.z)>120){clear();scanned=null}last={x:view.x,z:view.z};beat++;
  if(!scanned||Math.hypot(view.x-scanned.x,view.z-scanned.z)>45||(scanned.t+=dt)>12){const f=!scanned;look(view);if(f)fill=0}
  const n=Math.min(MOST,Math.round(want*amount)),start=fill<1.5;fill+=dt;
  if(a.length<n)for(let i=start?n*3:4;i--&&a.length<n;)birth(start,view);else if(a.length>n+6){const c=a.findLast(c=>Math.hypot(c.x-view.x,c.z-view.z)>150&&!inView(c.x,c.z,8));if(c)drop(c)}
  gather();nodes.clear();for(const c of a){const k=c.e?c.e.b:c.p.node,q=nodes.get(k);q?q.push(c):nodes.set(k,[c])}
  for(const c of [...a]){
   const d=Math.hypot(c.x-view.x,c.z-view.z);if(!still)drive(c,dt);if(!c.dead)pose(c,still?1e-5:dt);
   if(d>GONE||c.dead&&(d>70||!inView(c.x,c.z,4))||c.stuck>40&&(d>90||!inView(c.x,c.z,6))||c.free&&d>60&&!inView(c.x,c.z,8)){drop(c);continue}if(c.dead){c.v=0;c.s=c.p.L}
   if(d<42&&!Rebuild.flight){solid(c,true);touch(c,dt)}else if(c.box)solid(c,false)
  }
  draw()
 }
 function clear(){for(const c of [...a])drop(c);fill=0}
 /* Police cars drive as if the others had made room. */
 function part(f){const l=[];for(const c of a)if(c.box){l.push(c.box,c.box.y1);c.box.y1=-1e8}try{return f()}finally{for(let i=0;i<l.length;i+=2)l[i].y1=l[i+1]}}
 if(on){Walkways.traffic.push(add=>{for(const c of a)if(c.v>.3&&Math.abs(c.x-last.x)<140&&Math.abs(c.z-last.z)<140)add(c.x,c.z,Math.sin(c.a)*c.v,Math.cos(c.a)*c.v)})}
 /* For the jobs (city-jobs.js): the streets with a lane within r metres, and where one can drive on to from the end of one. */
 function near(x,z,r){const s=new Set();if(ready)for(let i=x-r;i<x+r+128;i+=128)for(let j=z-r;j<z+r+128;j+=128)for(const e of cells.get(cell(Math.min(i,x+r),Math.min(j,z+r)))||[])s.add(e);return [...s]}
 const onward=e=>(out.get(e.b)||[]).filter(i=>(D.id[i]>>1)!==e.id>>1).map(edge);
 /* For SEPTA+ (js/plus-land.js): every street that starts where this one ends, and the way through the corner. */
 const exits=e=>out.get(e.b)||[];
 return {near,onward,exits,joint,a,shut,update,clear,remove:drop,nearest,take,loosen,part,edge,rule,at,density,HOURS,get want(){return want},get ready(){return ready},set still(v){still=!!v},get slots(){return slots},get amount(){return amount},set amount(v){amount=v;if(!v)clear();else fill=0}}
})();
