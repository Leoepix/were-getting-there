/* plus-land.js: where a line the player builds after the story runs on the 1:1 map
   (js/air.js did this for the first game; kinds, prices and words are still PT there).

   Buses and trolleys follow the lanes cars drive (js/traffic.js): one-way streets,
   the right-hand lane, real corners, out and back as one ring. Everything else is a
   curve through its stops with a height worked out from map/plus.bin, which knows
   the land and every tall roof of the whole map (raw/rebuild/plus-survey.cjs), and
   from the rails that are there already.

   PlusLand.make(r, others) gives {l, bad}. r: {id, t: kind, c: color, p: [[x, z, stop?, name]], far?}.
   l: X Y Z S (a point every 5 m, with a tail past both ends), st: the stops, L: metres
   from the first to the last, sv: what Trains.lay() takes. bad: [{x, z, t: words, b: 1}]. */
'use strict';
const PlusLand=(()=>{
 const DS=5,hyp=Math.hypot;let D=null,asked=null,el=null;
 /* Half the track spacing, room to each side, height over the land, steepest grade, sizes of cars. up: how far the floor is over the track. */
 const KIND={
  rail:{off:2.15,side:6,base:13.5,g:.035,cars:3,pitch:26.2,V:30,acc:.8,lat:.9,dwell:26,head:360,R:35,lean:112,wide:3.8},
  metro:{off:2.15,side:6,base:-21,g:.05,cars:4,pitch:21,V:24,acc:1.15,lat:1,dwell:20,head:210,R:30,lean:90,wide:3.8},
  sky:{off:2,side:5,base:14.5,g:.06,cars:2,pitch:18.1,V:27,acc:1.2,lat:1.1,dwell:18,head:180,R:27,lean:90,wide:3.6},
  bullet:{off:3.4,side:7,base:26,g:.12,cars:3,pitch:24.6,V:95,acc:3.2,lat:4.5,dwell:24,head:300,R:60,lean:200,wide:4.2},
  tram:{street:1,cars:1,pitch:15.4,V:12.5,acc:1.15,lat:1,dwell:11,head:300},
  bus:{street:1,cars:1,pitch:12.5,V:13,acc:1.1,lat:1.1,dwell:11,head:360}
 };
 const GAP={bus:110,tram:130,rail:550,metro:450,sky:400,bullet:1400};
 /* ---- the land, known everywhere ---- */
 function load(){
  return asked??=(async()=>{
   const r=await fetch('map/plus.bin');if(!r.ok)throw Error('Missing map/plus.bin');
   const a=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),n=a[0]|a[1]<<8|a[2]<<16,h=JSON.parse(new TextDecoder().decode(a.subarray(4,4+n))),W=h.nx*32+1,H=h.nz*32+1,G=new Int16Array(W*H);
   let i=4+n;for(let j=0;j<H;j++){let v=0;for(let k=0;k<W;k++){let z=a[i++];if(z===255){z=a[i]|a[i+1]<<8;i+=2}v+=z&1?-(z+1)/2:z/2;G[j*W+k]=v}}
   const P=new Map();h.pages.forEach((k,m)=>P.set(k,a.subarray(4+n+h.land+m*16384,4+n+h.land+(m+1)*16384)));D={...h,W,H,G,P}
  })().catch(e=>{asked=null;throw e})
 }
 function land(x,z){
  const u=clamp(x/32-D.x*32,0,D.W-1.001),v=clamp(z/32-D.z*32,0,D.H-1.001),i=u|0,j=v|0,f=u-i,g=v-j,a=D.G,k=j*D.W+i;
  return (lerp(lerp(a[k],a[k+1],f),lerp(a[k+D.W],a[k+D.W+1],f),g))/2
 }
 /* How far a roof or a raised road stands over the land here, 0 under 11 m. */
 function roof(x,z){const u=Math.floor(x/1024),v=Math.floor(z/1024),p=D.P.get(u+'_'+v);return p?p[(Math.floor(z/8)-v*128)*128+Math.floor(x/8)-u*128]*2:0}
 const known=(x,z)=>{const k=Math.floor(x/1024)+'_'+Math.floor(z/1024);return Geography.available.has(k)||Suburbs.has(k)};
 /* ---- along the streets ---- */
 const drivable=e=>e.f!==1&&e.f!==2;
 function onto(p,x,z){
  let b=null,d=1e9;for(let i=1;i<p.x.length;i++){const a=p.x[i-1],c=p.z[i-1],u=p.x[i]-a,v=p.z[i]-c,f=clamp(((x-a)*u+(z-c)*v)/(u*u+v*v||1)),e=hyp(a+u*f-x,c+v*f-z);if(e<d){d=e;b={d,x:a+u*f,z:c+v*f,s:p.S[i-1]+(p.S[i]-p.S[i-1])*f}}}return b
 }
 /* The lanes that pass a place: both ways of its street, or the one way it has. */
 function lanes(x,z,reach){
  let L=[],d=reach;for(const i of Traffic.near(x,z,reach)){const e=Traffic.edge(i);if(!drivable(e)||e.L<8)continue;const q=onto(e.lanes[0],x,z);if(e.f===3)q.d+=35; // the fast lanes of a boulevard, often in a cut
  if(q.d<reach){L.push({e,...q,s:clamp(q.s,Math.min(6,e.L/2),Math.max(e.L/2,e.L-4))});d=Math.min(d,q.d)}}
  return L.filter(q=>q.d<d+13).sort((a,b)=>a.d-b.d)
 }
 const snap=(x,z)=>{const q=lanes(x,z,80)[0];return q?[q.x,q.z]:null};
 function search(from,goals,x,z){
  const G=new Map(),F=new Map(),B=new Map(goals.map(q=>[q.e.i,q])),heap=[],done=new Set(),ends=(e)=>{const p=e.lanes[0];return hyp(p.x.at(-1)-x,p.z.at(-1)-z)};
  const push=v=>{let i=heap.push(v)-1;while(i){const j=i-1>>1;if(heap[j][0]<=v[0])break;heap[i]=heap[j];i=j}heap[i]=v},pop=()=>{const t=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=v[0])break;heap[i]=heap[c];i=c}heap[i]=v}return t};
  let best=null;const win=(g,q,via,src)=>{const c=g+q.d*2;if(!best||c<best.c)best={c,q,via,src}};
  const grow=(e,g,src)=>{for(const j of Traffic.exits(e)){const f=Traffic.edge(j);if(done.has(j))continue;const back=f.id>>1===e.id>>1&&f.b===e.a,A=e.lanes[0],C=f.lanes[0],n=A.x.length,t=Math.abs(Math.atan2(Math.sin(C.a0??=Math.atan2(C.x[1]-C.x[0],C.z[1]-C.z[0])),Math.cos(C.a0))-Math.atan2(A.x[n-1]-A.x[n-2],A.z[n-1]-A.z[n-2]));
   const c=g+(back?260:t>.6&&t<5.7?14:0);if(c<(G.get(j)??1e18)){G.set(j,c);F.set(j,src?{src}:{e});push([c+f.L+ends(f),j])}}};
  for(const q of from){const t=B.get(q.e.i);if(t&&t.s>q.s+20)win(t.s-q.s+q.d*2,t,null,q);grow(q.e,q.e.L-q.s+q.d*2,q)}
  for(let n=0;heap.length&&n<60000;n++){
   const [c,i]=pop();if(best&&c>best.c+30)break;if(done.has(i))continue;done.add(i);const e=Traffic.edge(i),g=G.get(i),q=B.get(i);if(q)win(g+q.s,q,e);
   grow(e,g+e.L*(e.f===1?2.6:e.f===2?2:e.f===3?1.5:1))
  }
  if(!best)return null;const way=[];let src=best.src;for(let e=best.via;e;){way.unshift(e);const f=F.get(e.i);if(f.src){src=f.src;break}e=f.e}
  return {from:src,way,to:best.q}
 }
 function street(stops){
  const X=[],Y=[],Z=[],S=[],soft=[],o={};let fast=false;const put=(x,y,z)=>{const n=X.length,d=n?hyp(x-X[n-1],z-Z[n-1]):0;if(n&&d<.25)return;X.push(x);const on=Number.isFinite(y);Y.push(on?y:land(x,z));soft.push(on?0:fast?2:1);Z.push(z);S.push(n?S[n-1]+d:0)};
  const along=(p,a,b)=>{Traffic.at(p,a,o);put(o.x,o.y,o.z);for(let i=0;i<p.x.length;i++)if(p.S[i]>a+.2&&p.S[i]<b-.2)put(p.x[i],p.y[i],p.z[i]);Traffic.at(p,b,o);put(o.x,o.y,o.z)};
  const order=[...stops.map((_,i)=>i),...stops.map((_,i)=>i).slice(1,-1).reverse(),0],at=[0];let cur=null,home=null;
  for(let k=1;k<order.length;k++){
   const q=stops[order[k]],last=k===order.length-1,A=cur?[cur]:lanes(stops[0][0],stops[0][1],45),B=last?[{...home,d:0}]:lanes(q[0],q[1],45);if(!A.length||!B.length)return {gap:order[k]};
   const w=search(A,B,last?home.x:q[0],last?home.z:q[1]);if(!w)return {gap:order[k]};home??={...w.from,d:0};
   if(!w.way.length){fast=w.from.e.f===3;along(w.from.e.lanes[0],w.from.s,w.to.s)}
   else{let e=w.from.e;fast=e.f===3;along(e.lanes[0],w.from.s,e.L);for(const f of w.way){const j=Traffic.joint(e,0,f,0);along(j,0,j.L);fast=f.f===3;along(f.lanes[0],0,f===w.way.at(-1)?w.to.s:f.L);e=f}}
   cur={...w.to,d:0};at.push(S.at(-1))
  }
  return {X,Y,Z,S,soft,order,at}
 }
 /* ---- curves through the air or the ground ---- */
 function curve(r,K){
  const P=r.p,cu=[0];let A=[];for(let i=1;i<P.length;i++){const [a,b]=P[i-1],[c,d]=P[i],n=Math.max(1,Math.ceil(hyp(c-a,d-b)/DS));cu.push(cu[i-1]+n);for(let k=i>1?1:0;k<=n;k++)A.push([lerp(a,c,k/n),lerp(b,d,k/n)])}
  const n=A.length,round=R=>{const x=[0],z=[0];for(let i=0;i<n;i++){x.push(x[i]+A[i][0]);z.push(z[i]+A[i][1])}A=A.map((p,i)=>{const m=Math.min(R,i,n-1-i),c=m*2+1;return [(x[i+m+1]-x[i-m])/c,(z[i+m+1]-z[i-m])/c]})};
  for(let k=0;k<3;k++)round(K.R);
  // Rounding the corners pulls the line off its stops, so lean it back onto each of them.
  for(let pass=0;pass<4;pass++)P.forEach((p,k)=>{
   if(!p[2]||!k||k===P.length-1)return;const m=cu[k];let b=1e9,at=0;for(let i=Math.max(0,m-110);i<=Math.min(n-1,m+110);i++){const d=hyp(A[i][0]-p[0],A[i][1]-p[1]);if(d<b){b=d;at=i}}if(b>500)return;
   const dx=p[0]-A[at][0],dz=p[1]-A[at][1],lim=Math.min(K.lean,m-cu[k-1],cu[k+1]-m)||1;for(let i=Math.max(0,at-lim);i<=Math.min(n-1,at+lim);i++){const w=.5+.5*Math.cos(Math.PI*(i-at)/lim);A[i]=[A[i][0]+dx*w,A[i][1]+dz*w]}
  });
  round(3);
  // Room past both ends for the train to stand in and change tracks.
  const T=K.tail=Math.ceil((K.cars*K.pitch+34)/DS),end=(a,b)=>{const l=hyp(a[0]-b[0],a[1]-b[1])||1;return [(a[0]-b[0])/l,(a[1]-b[1])/l]},m=Math.min(5,n-1),u=end(A[0],A[m]),v=end(A[n-1],A[n-1-m]);
  const head=[],foot=[];for(let i=T;i>0;i--)head.push([A[0][0]+u[0]*i*DS,A[0][1]+u[1]*i*DS]);for(let i=1;i<=T;i++)foot.push([A[n-1][0]+v[0]*i*DS,A[n-1][1]+v[1]*i*DS]);
  return head.concat(A,foot)
 }
 /* The El, by squares of 64 m. */
 function metro(){
  if(el)return el;el=new Map();for(let s=0;s<Metro.lengths;s+=8){const p=Metro.at(s,0),k=Math.floor(p[0]/64)+'_'+Math.floor(p[2]/64);if(!el.has(k))el.set(k,[]);el.get(k).push([p[0],p[1],p[2]])}return el
 }
 function height(l,r,K,bad,others){
  const n=l.X.length,up=r.t!=='metro',need=new Float32Array(n),Y=new Float32Array(n),g0=new Float32Array(n),W=r.t==='metro'?8:10,g=K.g*DS,hs=Math.ceil((K.cars*K.pitch/2+14)/DS),S=l.st.map(s=>s.i);
  for(let i=0;i<n;i++)g0[i]=land(l.X[i],l.Z[i]);
  const E=metro(),side=i=>{const a=Math.max(0,i-1),b=Math.min(n-1,i+1),u=l.X[b]-l.X[a],v=l.Z[b]-l.Z[a],d=hyp(u,v)||1;return [-v/d,u/d]};
  const near=(M,x,z,r,f)=>{const a=Math.floor(x/128),b=Math.floor(z/128);for(let i=Math.floor((x-r)/128);i<=Math.floor((x+r)/128);i++)for(let j=Math.floor((z-r)/128);j<=Math.floor((z+r)/128);j++)for(const q of M.get(tkey(i,j))||[]){const u=q.b[0]-q.a[0],v=q.b[2]-q.a[2],t=clamp(((x-q.a[0])*u+(z-q.a[2])*v)/(u*u+v*v||1));if(hyp(q.a[0]+u*t-x,q.a[2]+v*t-z)<r)f(lerp(q.a[1],q.b[1],t),q)}};
  for(let i=0;i<n;i++){
   let m=g0[i];for(let k=-W;k<=W;k++){const v=g0[clamp(i+k,0,n-1)];m=up?Math.max(m,v):Math.min(m,v)}
   const x=l.X[i],z=l.Z[i];let d=1e9;for(const s of S)d=Math.min(d,Math.abs(s-i));const at=d<hs,w=at?K.side+4:K.side,[nx,nz]=side(i);let v=m+(r.t==='bullet'?lerp(K.base,64,smooth(130,1100,d*DS)):K.base);
   if(up){
    let h=0;for(const o of[-w,0,w])h=Math.max(h,roof(x+nx*o,z+nz*o)&&roof(x+nx*o,z+nz*o)+land(x+nx*o,z+nz*o));
    if(h){const top=h+(r.t==='bullet'?6:3.2);if(r.t!=='bullet'&&top>g0[i]+50){if(!bad.some(b=>b.tall&&hyp(b.x-x,b.z-z)<220))bad.push({x,z,tall:1,b:1,t:`${hyp(x-7,z+43)<90?'City Hall':'A tall building'} is in the way. Bend the line around it, or ${r.t==='sky'?'use a flying bullet':'go under it with a subway'}.`})}else v=Math.max(v,top)}
   }
   if(i%2===0){
    const reach=w+3;
    if(up)near(Rails.open,x,z,reach,y=>{if(y<v+60)v=Math.max(v,y+8.6)});
    else{near(Rails.tubes,x,z,reach,y=>{v=Math.min(v,y-8)});near(Rails.open,x,z,reach,(y,q)=>{if(q.kind===4||y<m-1)v=Math.min(v,y-9)})}
    const a=Math.floor(x/64),b=Math.floor(z/64);for(let u=-1;u<2;u++)for(let t=-1;t<2;t++)for(const q of E.get((a+u)+'_'+(b+t))||[])if(hyp(q[0]-x,q[2]-z)<reach+4){const deep=q[1]<land(q[0],q[2])-2;if(up&&!deep)v=Math.max(v,q[1]+9);else if(!up&&deep)v=Math.min(v,q[1]-8.5)}
    for(const o of others)if(o!==l&&!o.street&&o.up===up)for(const j of close(o,x,z,reach+4)){const y=o.Y[j];v=up?y<v+9&&y>v-9?Math.max(v,y+9):v:y>v-8.5&&y<v+8.5?Math.min(v,y-8.5):v}
   }
   need[i]=up?v:-v
  }
  // The gentlest way over (or under) all of it, dead level through the stations.
  const env=()=>{for(let i=1;i<n;i++)Y[i]=Math.max(Y[i],Y[i-1]-g);for(let i=n-2;i>=0;i--)Y[i]=Math.max(Y[i],Y[i+1]-g)},flat=()=>{for(const s of S){let m=-1e9;for(let j=-hs;j<=hs;j++)m=Math.max(m,Y[clamp(s+j,0,n-1)]);for(let j=-hs;j<=hs;j++)Y[clamp(s+j,0,n-1)]=m}};
  Y.set(need);env();for(let k=0;k<4;k++){flat();env()}flat();
  const R=r.t==='bullet'?30:12;for(let k=0;k<2;k++){const c=new Float64Array(n+1);for(let i=0;i<n;i++)c[i+1]=c[i]+Y[i];const Q=Y.slice();for(let i=0;i<n;i++){const m=Math.min(R,i,n-1-i);let d=1e9;for(const s of S)d=Math.min(d,Math.abs(s-i));Y[i]=lerp(Q[i],(c[i+m+1]-c[i-m])/(m*2+1),smooth(hs,hs+R,d))}}
  l.Y=Y;if(!up)for(let i=0;i<n;i++)Y[i]=-Y[i]
 }
 /* Points of a line near a place, through squares of 64 m. */
 function close(l,x,z,r){
  if(!l.sq){l.sq=new Map();for(let i=0;i<l.X.length;i+=2){const k=Math.floor(l.X[i]/64)*65536+Math.floor(l.Z[i]/64);l.sq.get(k)?.push(i)||l.sq.set(k,[i])}}
  const o=[];for(let a=Math.floor((x-r)/64);a<=Math.floor((x+r)/64);a++)for(let b=Math.floor((z-r)/64);b<=Math.floor((z+r)/64);b++)for(const i of l.sq.get(a*65536+b)||[])if(hyp(l.X[i]-x,l.Z[i]-z)<r)o.push(i);return o
 }
 /* ---- a route becomes a line ---- */
 const cm=P=>{const d=[];let a=0,b=0,c=0;for(const [x,y,z] of P){const u=Math.round(x*100),v=Math.round(y*100),w=Math.round(z*100);d.push(u-a,v-b,w-c);a=u;b=v;c=w}return d};
 function make(r,others=[]){
  const K=KIND[r.t],bad=[],stops=r.p.filter(p=>p[2]),none={l:null,bad};if(!D||!K||stops.length<2)return none;const ty=PT[r.t],name=i=>stops[i][3]||'Stop '+(i+1);
  for(let i=1;i<stops.length;i++){const d=hyp(stops[i][0]-stops[i-1][0],stops[i][1]-stops[i-1][1]);if(d<GAP[r.t])bad.push({x:stops[i][0],z:stops[i][1],b:1,t:`${name(i-1)} and ${name(i)} are too close for a ${ty.n.toLowerCase()} (${Math.round(d)} m, needs ${GAP[r.t]}).`})}
  for(let i=0;i<stops.length;i++)if(!known(stops[i][0],stops[i][1]))bad.push({x:stops[i][0],z:stops[i][1],b:1,t:name(i)+' is off the edge of the map.'});
  const n=stops.length,to=[stops[n-1][3],stops[0][3]],last=n-1,sv={id:r.id,art:r.id+r.t+r.c,mode:K.street?'T':'S',plus:1,cars:K.cars,head:K.head};
  if(K.street){
   if(!Traffic.ready){bad.push({x:stops[0][0],z:stops[0][1],b:1,wait:1,t:'The street map is still loading. Try again in a moment.'});return none}
   // Bends are places the bus has to pass, too.
   const q=street(r.p);if(q.gap!==undefined){const p=r.p[q.gap];bad.push({x:p[0],z:p[1],b:1,t:'No street joins this point to the one before it.'});return none}
   const l={r,street:1,soft:q.soft,up:1,X:q.X,Y:q.Y,Z:q.Z,S:q.S,st:[],L:0},turn=q.at[r.p.length-1],all=[];
   // No railway stands 300 m apart between points: trains.js asks by distance only.
   q.order.forEach((p,k)=>{if(k===q.order.length-1||!r.p[p][2])return;const i=stops.indexOf(r.p[p]),back=k>=r.p.length,id=r.id+':'+i+(back?'b':''),s=q.at[k],o={id,name:name(i),s,back,k:i};l.st.push(o);all.push([o.name,s,id])});
   l.L=turn;sv.to=[stops[0][3],stops[last][3]];sv.ends=['ring'];sv.runs=[{p:cm(l.X.map((x,i)=>[x,l.Y[i],l.Z[i]])),st:all,split:turn}];
   for(const o of l.st){const a=spot(l,o.s);Object.assign(o,a)}l.sv=sv;return {l,bad}
  }
  const A=curve(r,K),l={r,up:r.t!=='metro',X:A.map(p=>p[0]),Z:A.map(p=>p[1]),S:[0],st:[]};for(let i=1;i<A.length;i++)l.S.push(l.S[i-1]+hyp(l.X[i]-l.X[i-1],l.Z[i]-l.Z[i-1]));
  let from=K.tail;stops.forEach((p,k)=>{
   let b=1e9,at=from;if(!k)at=K.tail,b=0;else if(k===last)at=A.length-1-K.tail,b=0;else for(let i=from;i<A.length-K.tail;i++){const d=hyp(l.X[i]-p[0],l.Z[i]-p[1])+(i-from)*.02;if(d<b){b=d;at=i}}
   from=at;b=hyp(l.X[at]-p[0],l.Z[at]-p[1]);if(b>70)bad.push({x:p[0],z:p[1],b:1,t:`The curve is too tight here, so the line would miss ${name(k)}.`});
   l.st.push({id:r.id+':'+k,k,name:name(k),i:at,s:l.S[at],x:l.X[at],z:l.Z[at]})
  });
  height(l,r,K,bad,others);for(const s of l.st)s.y=l.Y[s.i];l.L=l.st[last].s-l.st[0].s;
  for(const s of l.st)if(Traffic.ready&&!Traffic.near(s.x,s.z,170).some(i=>drivable(Traffic.edge(i))))bad.push({x:s.x,z:s.z,b:1,t:`Nobody could reach ${s.name}: there’s no street near it.`});
  {const seen=new Map(),L=[];for(let i=0;i<A.length;i+=3){const x=l.X[i],z=l.Z[i],a=Math.floor(x/16),b=Math.floor(z/16);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const j of seen.get((a+u)*65536+b+v)||[])if(i-j>36&&hyp(l.X[j]-x,l.Z[j]-z)<13&&Math.abs(l.Y[i]-l.Y[j])<8&&!L.some(q=>hyp(q[0]-x,q[1]-z)<250)){L.push([x,z]);bad.push({x,z,b:1,t:'The line runs into itself here.'})}const k=a*65536+b;seen.get(k)?.push(i)||seen.set(k,[i])}}
  const run=e=>{const P=[],s=[0];for(let i=0;i<A.length;i++){const [nx,nz]=normal(l,i);P.push([l.X[i]+nx*K.off*e,l.Y[i],l.Z[i]+nz*K.off*e])}if(e<0)P.reverse();for(let i=1;i<P.length;i++)s.push(s[i-1]+hyp(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));return [P,s]},half=K.cars*K.pitch/2;
  sv.to=to;sv.ends=['turn','turn'];sv.runs=[1,-1].map(e=>{const [P,s]=run(e),st=l.st.map(o=>[o.name,s[e>0?o.i:A.length-1-o.i],o.id,1]);if(e<0)st.reverse();return {p:cm(P),st}});l.sv=sv;return {l,bad}
 }
 const normal=(l,i)=>{const n=l.X.length,a=Math.max(0,i-1),b=Math.min(n-1,i+1),u=l.X[b]-l.X[a],v=l.Z[b]-l.Z[a],d=hyp(u,v)||1;return [-v/d,u/d]};
 /* The point s metres along, and the way to the right of it. */
 function spot(l,s){
  let a=0,b=l.S.length-2;while(a<b){const m=a+b+1>>1;if(l.S[m]<=s)a=m;else b=m-1}const d=l.S[a+1]-l.S[a]||1,f=clamp((s-l.S[a])/d),u=(l.X[a+1]-l.X[a])/d,v=(l.Z[a+1]-l.Z[a])/d;
  return {i:a,x:lerp(l.X[a],l.X[a+1],f),y:lerp(l.Y[a],l.Y[a+1],f),z:lerp(l.Z[a],l.Z[a+1],f),tx:u,tz:v,nx:-v,nz:u}
 }
 return {KIND,GAP,DS,load,make,snap,land,roof,known,spot,normal,close,lanes,get ready(){return !!D}}
})();
