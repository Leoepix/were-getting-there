/* The railways past the city line: Regional Rail to the edge of the map, the
   Norristown High Speed Line, the Media and Sharon Hill trolleys, the two
   Darby ones, and PATCO to Lindenwold (patco.py). map/suburb/rails.bin holds them in the schema of map/rails.bin
   (raw/rebuild/suburb/railbuild.py). They are joined to the city's data before
   js/rails.js reads it, so track, stations and trains need nothing new.
   raw/rebuild/phases.cjs runs join() too. */
'use strict';
const SuburbRail=(()=>{
 let base=1e9,feet=null,box=null;
 const digs=new Map(),FILL=2,tile=(x,z)=>Math.floor(x/128)+'_'+Math.floor(z/128);let live=false;
 // The file, read once: the El asks for its part first.
 const file=()=>file.p??=new URLSearchParams(location.search).has('nosuburbs')?Promise.resolve(null):Promise.all(['rails.bin','rail-phases.json'].map(n=>fetch('map/suburb/'+n))).then(async([r,f])=>r.ok?{X:await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json(),phases:f.ok?await f.json():{}}:null).catch(e=>{console.warn('No railways past the city line',e);return null});
 /** Put the El's last kilometre to 69th Street before the city's points. Returns the number of stations added. */
 async function el(D){
  const E=(await file())?.X.el;if(!E||Math.hypot(E.line.at(-1)[0]-D.line[0][0],E.line.at(-1)[2]-D.line[0][2])>6)return 0;const k=E.line.length,s=k*3,q=[0,2].map(i=>E.line.map(p=>p[i]));box=q.flatMap(v=>[Math.min(...v),Math.max(...v)]);
  D.line=E.line.concat(D.line);D.poke=D.poke.map(i=>i+k);D.bents=D.bents.map(b=>[b[0]+k,...b.slice(1)]);
  D.stations=E.stations.concat(D.stations.map(([n,a,i,u,y,doors])=>[n,a+s,i,u,y,doors.map(([d,g,b,...o])=>[d,g,b===null?null:b+s,...o])]));return E.stations.length
 }
 async function load(D){
  const F=await file();if(!F)return;join(D,F.X);D.phases=F.phases;live=true;
   if(typeof CityMap!=='undefined'){Object.assign(CityMap.COLOR,{N:'#b06fc0',K:'#ff5f97'});Object.assign(CityMap.NAMES,{N:'Norristown Line',K:'Media and Sharon Hill'})}
 }
 // PATCO's city track ends at a line across it (PAST in patco.py), not at the edge of a tile.
 const past=([x0,z0,x1,z1,nx,nz,d])=>(x,z)=>x>x0&&x<x1&&z>z0&&z<z1&&x*nx+z*nz>d;
 /** Put X, the suburbs' railways, into D, the city's. */
 function join(D,X){
  const drop=new Set(X.drop.map(([i,j])=>i+'_'+j)),own=st=>st.map(([n,s,i,...o])=>[n,s,i<0?-1:i+base,...o]);
  base=D.stations.length;
  // The city's track stops where ours takes over.
  const T=[];
  for(const c of D.tracks){
   const [m,k,d,lr,f]=c;if(m==='S'&&!X.past){T.push(c);continue}
   const gone=m==='S'?past(X.past):(x,z)=>drop.has(tile(x,z));
   const n=d.length/3;let x=d[0],y=d[1],z=d[2],from=0,at=[x,y,z],cut=false;const give=(a,b,p)=>{if(b>a){const q=[...p,...d.slice(a*3+3,b*3+3)];T.push([m,k,q,...lr?.length?[lr.slice(a*2,b*2)]:[0],f])}};
   for(let i=1;i<n;i++){
    const u=x+d[i*3],v=y+d[i*3+1],w=z+d[i*3+2];
    if(gone((x+u)/200,(z+w)/200)){cut=true;give(from,i-1,at);from=i;at=[u,v,w]}x=u;y=v;z=w
   }
   if(cut)give(from,n-1,at);else T.push(c)
  }
  const stays=p=>!drop.has(tile(p[0],p[2]));
  D.tracks=T.concat(X.tracks);D.piers=D.piers.filter(stays).concat(X.piers);D.poles=(D.poles||[]).filter(stays).concat(X.poles);
  D.stations=D.stations.concat(X.stations);D.omit=(D.omit||[]).concat(X.omit);
  // Trains that left at the limit go on to their real ends.
  for(const e of X.ext){const sv=D.services.find(s=>s.id===e.id);if(sv)carry(sv.runs[e.run],{...e,st:own(e.st)})}
  for(const e of X.ext){
   const sv=D.services.find(s=>s.id===e.id);if(!sv)continue;
   const side=sv.runs.length>1?e.run===0===!!e.end?0:1:0;
   if(sv.runs.length<2)sv.ends=['ring'];else{sv.to[side]=X.to[e.line];if(X.turn.includes(e.line))sv.ends[side]='turn'}
  }
  for(const s of X.services)D.services.push({...s,runs:s.runs.map(r=>({...r,st:own(r.st)}))});
  for(const q of X.dig)for(const o of[-40,0,40]){const k=tile(q[0]+q[2]*o,q[1]+q[3]*o);if(!digs.has(k))digs.set(k,new Set());digs.get(k).add(q)}
  return D
 }
 const open=d=>{const P=[];let x=0,y=0,z=0;for(let i=0;i<d.length;i+=3)P.push([x+=d[i],y+=d[i+1],z+=d[i+2]]);return P};
 const shut=P=>P.flatMap((p,i)=>i?[p[0]-P[i-1][0],p[1]-P[i-1][1],p[2]-P[i-1][2]]:p);
 const lengths=P=>{const S=[0];for(let i=1;i<P.length;i++)S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2])/100);return S};
 /* Replace one end of a run. e.v is the last point both have. */
 function carry(run,e){
  const P=open(run.p),S=lengths(P),v=e.v.map(c=>Math.round(c*100)),Q=open(e.p);let best=1e9,k=0,f=0;
  for(let i=1;i<P.length;i++){
   const a=P[i-1],b=P[i],u=b[0]-a[0],w=b[2]-a[2],t=Math.max(0,Math.min(1,((v[0]-a[0])*u+(v[2]-a[2])*w)/(u*u+w*w||1))),d=Math.hypot(a[0]+u*t-v[0],a[2]+w*t-v[2])-(e.end?i:-i)*1e-6;
   if(d<best){best=d;k=i;f=t}
  }
  const at=S[k-1]+(S[k]-S[k-1])*f,off=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2])>30;
  // Our own first steps may lie before the joint: begin after it.
  const ahead=(L,n)=>{let i=0,d=1e9,j=0;for(;i<L.length&&i<12;i++){const q=Math.hypot(L[i][0]-v[0],L[i][2]-v[2]);if(q<d){d=q;j=i}}const a=L[j],b=L[Math.min(j+1,L.length-1)],on=(v[0]-a[0])*(b[0]-a[0])+(v[2]-a[2])*(b[2]-a[2])>=0;return L.slice(j+(on&&d>1?1:off(a,v)?0:1))};
  if(e.end){
   const keep=P.slice(0,k).filter(p=>off(p,v)),tail=ahead(Q,0),R=[...keep,v,...tail],SQ=lengths(Q),shift=at-(SQ.at(-1)-lengths([v,...tail]).at(-1));
   run.st=run.st.filter(q=>q[1]<=at).concat(e.st.map(([n,s,...o])=>[n,+(s+shift).toFixed(2),...o]));run.p=shut(R)
  }else{
   const keep=P.slice(k).filter(p=>off(p,v)),head=ahead([...Q].reverse(),0).reverse(),R=[...head,v,...keep],shift=lengths([...head,v]).at(-1)-at;
   run.st=e.st.concat(run.st.filter(q=>q[1]>=at).map(([n,s,...o])=>[n,+(s+shift).toFixed(2),...o]));run.p=shut(R);if(run.split!=null)run.split+=shift
  }
 }
 // The land meets the foot of every stair and ramp of our stations.
 const steps=()=>{
  feet=new Map();Stations.list.forEach((st,i)=>{if(i<base||!st.P)return;for(const q of st.st){
   if(q.kind==='i'||q.kind==='r'&&Math.abs(q.y1-q.y0-.96)<.35&&st.P.some(p=>p.pad.length))continue;
   const x=q.x1+q.tx*1.2,z=q.z1+q.tz*1.2;for(const [a,b] of[[0,0],[9,9],[9,-9],[-9,9],[-9,-9]]){const k=tile(x+a,z+b);if(!feet.has(k))feet.set(k,new Set());feet.get(k).add(q)}
  }})
 };
 /* Banks under track the 8 m survey put too low, and dips where a road passes under a bridge. */
 function grade(t,D,tracks){
  if(!live||!D.suburb||D.add)return;const h=D.h,firm=[[-1,0],[1,0],[0,-1],[0,1]].map(([a,b])=>{const n=Survey.data.tiles[tkey(t.i+a,t.j+b)];return n&&!n.suburb||n?.add}),held=(u,v)=>u===0&&firm[0]||u===32&&firm[1]||v===0&&firm[2]||v===32&&firm[3];
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of tracks.get(tkey(t.i+a,t.j+b))||[]){
   if(!(q.live&FILL))continue;const n=Math.max(1,Math.ceil(q.l/1.5));
   for(let i=0;i<=n;i++){
    const f=i/n,y=Math.round((q.a[1]+(q.b[1]-q.a[1])*f)*100)-7;
    for(const o of[-1.95,0,1.95]){
     const x=(q.a[0]+(q.b[0]-q.a[0])*f+q.na[0]*o)/4-t.i*32,z=(q.a[2]+(q.b[2]-q.a[2])*f+q.na[1]*o)/4-t.j*32,u0=Math.floor(x),v0=Math.floor(z);
     for(const u of[u0,u0+1])for(const v of[v0,v0+1]){if(u<0||v<0||u>32||v>32)continue;const k=v*33+u;if(h[k]<y&&h[k]>y-700&&!held(u,v))h[k]=y}
    }
   }
  }
  // Land over a shallow tunnel (PATCO in Camden) covers its roof.
  const lids=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of Rails.tubes.get(tkey(t.i+a,t.j+b))||[])lids.push([q,Math.max(q.a[1],q.b[1])+Rails.CEIL[q.m]+.5]);
  if(lids.length)for(let v=0;v<33;v++)for(let u=0;u<33;u++){
   if(held(u,v))continue;const k=v*33+u,x=t.i*128+u*4,z=t.j*128+v*4;let top=-1e9;
   for(const [q,y] of lids){const a=q.b[0]-q.a[0],b=q.b[2]-q.a[2],f=Math.max(0,Math.min(1,((x-q.a[0])*a+(z-q.a[2])*b)/(a*a+b*b))),d=Math.hypot(q.a[0]+a*f-x,q.a[2]+b*f-z);top=Math.max(top,y-Math.max(0,d-6.5)*.12)}
   if(h[k]<top*100&&h[k]>top*100-350)h[k]=Math.round(top*100)
  }
  if(!feet)steps();
  for(const q of feet.get(t.i+'_'+t.j)||[]){
   const X=q.x1+q.tx*1.2,Z=q.z1+q.tz*1.2;
   for(let v=0;v<33;v++)for(let u=0;u<33;u++){
    const x=t.i*128+u*4,z=t.j*128+v*4,d=Math.hypot(x-X,z-Z);if(d>9||held(u,v))continue;const k=v*33+u,e=q.y1*100-h[k],to=Math.round(h[k]+e*Math.min(1,(9-d)/4.5));if(Math.abs(e)<20||Math.abs(e)>650)continue;
    if(e<0&&near(x,z,tracks,2.7))continue;h[k]=to
   }
  }
  for(const [X,Z,tx,tz,w,y] of digs.get(t.i+'_'+t.j)||[])for(let v=0;v<33;v++)for(let u=0;u<33;u++){
   const x=t.i*128+u*4-X,z=t.j*128+v*4-Z,s=Math.abs(x*tx+z*tz),o=Math.abs(x*tz-z*tx);if(s>45||o>w+2.9||held(u,v))continue;
   const m=Math.round((y+Math.max(0,s-5)*.09)*100);if(h[v*33+u]>m)h[v*33+u]=m
  }
 }
 const near=(x,z,tracks,r)=>{
  const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of tracks.get(tkey(i+a,j+b))||[]){const g=q.b[0]-q.a[0],h=q.b[2]-q.a[2],f=Math.max(0,Math.min(1,((x-q.a[0])*g+(z-q.a[2])*h)/(q.l*q.l)));if(Math.hypot(q.a[0]+g*f-x,q.a[2]+h*f-z)<r)return true}
  return false
 };
 /** Would a road bridge's pier at x,z, reaching u,w to both sides, stand in one of our tracks? */
 function blocks(x,y,z,u,w){
  if(!live)return false;const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of Rails.open.get(tkey(i+a,j+b))||[]){
   if(q.live===undefined||q.a[1]>y-1)continue;const g=q.b[0]-q.a[0],h=q.b[2]-q.a[2];
   for(const o of[-1,-.5,0,.5,1]){const X=x+u*o-q.a[0],Z=z+w*o-q.a[2],f=Math.max(0,Math.min(1,(X*g+Z*h)/(q.l*q.l)));if(Math.hypot(g*f-X,h*f-Z)<2.9)return true}
  }
  return false
 }
 /* Buildings the map has where a track or a platform is: canopies, mostly. */
 function footprints(t,D,tracks){
  if(!live||!D.b.length)return;const L=[];
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of tracks.get(tkey(t.i+a,t.j+b))||[])if(q.live!==undefined)L.push(q);
  const S=typeof Stations==='undefined'?[]:Stations.list.filter(s=>!s.u&&Math.abs(s.c[0]-t.i*128-64)<260&&Math.abs(s.c[1]-t.j*128-64)<260).flatMap(s=>s.P.flatMap(p=>p.c));
  const M=box&&t.i*128<box[1]+20&&t.i*128+148>box[0]&&t.j*128<box[3]+20&&t.j*128+148>box[2];if(!L.length&&!S.length&&!M)return;
  D.b=D.b.filter(b=>{
   // The upper concourse bridges both tracks. Its own walls stop above the trains.
   if(typeof Terminal69!=='undefined'&&Terminal69.owns(b[3]))return true;
   if(typeof b[3]!=='string')return true;const R=b[1][0];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of R){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
   const hit=(x,z)=>{if(x<x0||x>x1||z<z0||z>z1)return false;let c=false;for(let n=0,m=R.length-1;n<R.length;m=n++){const [a,b]=R[n],[p,q]=R[m];if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c};
   for(const q of L){if(Math.max(q.a[0],q.b[0])<x0-2||Math.min(q.a[0],q.b[0])>x1+2||Math.max(q.a[2],q.b[2])<z0-2||Math.min(q.a[2],q.b[2])>z1+2)continue;const n=Math.ceil(q.l/1.5);for(let i=0;i<=n;i++)for(const o of[-2.2,0,2.2])if(hit(q.a[0]+(q.b[0]-q.a[0])*i/n+q.na[0]*o,q.a[2]+(q.b[2]-q.a[2])*i/n+q.na[1]*o))return false}
   if(M)for(let i=0;i<R.length;i++){const [a,c]=R[i],[p,q]=R[(i+1)%R.length];if(Metro.owns(a,c)||Metro.owns((a+p)/2,(c+q)/2))return false}
   return !S.some(c=>hit(c[0],c[1]))
  })
 }
 return {el,load,join,grade,footprints,blocks}
})();
if(typeof module!=='undefined')module.exports=SuburbRail;
