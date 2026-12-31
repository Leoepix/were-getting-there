/* The city's other parks: paths, steps, footbridges, walls, hedges, benches,
   lamps and a fountain each. Trees come from map/trees/park through the shared
   tree code. Data: map/parks/city/U_V.bin, one file per 1024 m map page, from
   raw/parks/cityparks.py. Paths and lawns are painted into the ground's own
   cells, so they lie on it without a seam. Heights are always read from the
   terrain. ?noparks turns all of it off. */
'use strict';
const CityParks=(()=>{
 const T=T3,NEAR=230,LEAVE=300;
 const WOOD=0x6b4e35,DARK=0x2f3a35,STONE=0xb8b0a0,PALE=0xcfc8b8;
 const on=typeof location==='undefined'||!new URLSearchParams(location.search).has('noparks');
 const pages=new Map(),built=new Map(),stats={tiles:0,worst:0};let list,job=null;
 const ground=(x,z)=>Rebuild.surface(x,z),key=(i,j)=>i+'_'+j,rnd=(...a)=>Parks.rnd(...a);

 /* ---------- data ---------- */
 async function load(){list??=fetch('map/parks/city/index.json').then(r=>r.ok?r.json():[]).then(l=>new Set(l)).catch(()=>new Set());return list}
 // Called by GroundCover before it opens a page, so the paint is there in time.
 async function page(name){
  if(!on||pages.has(name)||!(await load()).has(name))return;
  try{
   const r=await fetch('map/parks/city/'+name+'.bin');if(!r.ok)return;
   pages.set(name,sort(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json()))
  }catch(e){console.warn('Park page '+name,e)}
 }
 const mid=p=>{let x=0,z=0;for(const q of p){x+=q[0]/p.length;z+=q[1]/p.length}return [x,z]};
 function sort(D){
  const t=new Map(),put=(x,z,k,v)=>{const q=key(Math.floor(x/128),Math.floor(z/128));let o=t.get(q);if(!o)t.set(q,o={});(o[k]??=[]).push(v)};
  for(const s of D.steps||[])put(...mid(s[1]),'steps',s);
  for(const s of D.decks||[])put(...mid(s[1]),'decks',s);
  for(const f of D.fountains||[])put(...mid(f[0].slice(1)),'fountains',f);
  for(const q of D.things||[])put(q[1],q[2],'things',q);
  // walls in pieces of up to 3 m, each with the tile it stands in
  for(const [k,p] of D.walls||[])for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[c,d]=p[i],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/3));
   for(let m=0;m<n;m++){const q=[a+(c-a)*m/n,b+(d-b)*m/n],r=[a+(c-a)*(m+1)/n,b+(d-b)*(m+1)/n];put((q[0]+r[0])/2,(q[1]+r[1])/2,'walls',[k,q,r])}
  }
  D.tiles=t;return D
 }

 /* ---------- ground: lawns under the trees of a square, then the paths ---------- */
 const KEEP=new Set([0,1,9,16]);          // no survey, street, pool, water
 function paint(i,j,q){
  const D=on&&pages.get((i>>3)+'_'+(j>>3));if(!D)return;
  const X=i*128,Z=j*128;
  for(const P of D.lawn||[]){
   const b=P.box??=P[0].reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[1e9,1e9,-1e9,-1e9]);
   if(b[0]>X+128||b[2]<X||b[1]>Z+128||b[3]<Z)continue;
   for(let r=Math.max(0,Math.floor((b[1]-Z)*2));r<Math.min(256,Math.ceil((b[3]-Z)*2));r++){
    const z=Z+(r+.5)/2,cuts=[];
    for(const R of P)for(let n=0,m=R.length-1;n<R.length;m=n++){const [a,c]=R[m],[u,v]=R[n];if((c>z)!==(v>z))cuts.push(a+(u-a)*(z-c)/(v-c))}
    cuts.sort((a,b)=>a-b);
    for(let n=1;n<cuts.length;n+=2)for(let c=Math.max(0,Math.ceil((cuts[n-1]-X)*2-.5));c<256&&X+(c+.5)/2<cuts[n];c++)if(q[r*256+c]===14)q[r*256+c]=17
   }
  }
  for(const [w,c,p] of D.paint||[])for(let n=1;n<p.length;n++){
   const [a,b]=p[n-1],[u,v]=p[n],h=w/2;
   const x0=Math.max(0,Math.floor((Math.min(a,u)-h-X)*2)),x1=Math.min(256,Math.ceil((Math.max(a,u)+h-X)*2)),z0=Math.max(0,Math.floor((Math.min(b,v)-h-Z)*2)),z1=Math.min(256,Math.ceil((Math.max(b,v)+h-Z)*2));
   if(x0>=x1||z0>=z1)continue;
   const e=u-a,f=v-b,l=e*e+f*f||1;
   for(let r=z0;r<z1;r++)for(let k=x0;k<x1;k++){
    if(KEEP.has(q[r*256+k]))continue;
    const x=X+(k+.5)/2-a,z=Z+(r+.5)/2-b,t=Math.max(0,Math.min(1,(x*e+z*f)/l));
    if((x-e*t)**2+(z-f*t)**2<h*h)q[r*256+k]=c
   }
  }
 }

 /* ---------- a fountain ---------- */
 function fountain(g,wet,c,[ring]){
  const p=ring.slice(0,-1),[x,z]=mid(p);let lo=1e9,hi=-1e9,r=1e9;
  for(const [a,b] of p){const y=ground(a,b);lo=Math.min(lo,y);hi=Math.max(hi,y);r=Math.min(r,Math.hypot(a-x,b-z))}
  let top=ground(x,z);for(const [a,b] of p)for(const k of [.3,.6,.85])top=Math.max(top,ground(x+(a-x)*k,z+(b-z)*k)); // no lawn above the water
  const y=Math.max(Math.min(hi,lo+.6)+.5,Math.min(top+.24,lo+1.3)),W=.32,n=p.length,edge=p.map(([a,b],i)=>{ // rim: outer and inner line
   const s=p[(i+n-1)%n],t=p[(i+1)%n],l=Math.hypot(t[0]-s[0],t[1]-s[1])||1;let u=-(t[1]-s[1])/l,v=(t[0]-s[0])/l;if((x-a)*u+(z-b)*v<0){u=-u;v=-v}return [a,b,a+u*W,b+v*W,u,v]});
  g.world();
  for(let i=0;i<n;i++){
   const a=edge[i],b=edge[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.02)continue;const nx=-(a[4]+b[4])/2,nz=-(a[5]+b[5])/2;
   g.poly([[a[0],lo-.5,a[1]],[b[0],lo-.5,b[1]],[b[0],y-.09,b[1]],[a[0],y-.09,a[1]]],[nx,0,nz],STONE,FINISH.stone,[[0,lo-.5],[l,lo-.5],[l,y],[0,y]]);
   const o=.05,A=[a[0]+nx*o,a[1]+nz*o],B=[b[0]+nx*o,b[1]+nz*o];
   g.poly([[...A.slice(0,1),y-.09,A[1]],[B[0],y-.09,B[1]],[B[0],y,B[1]],[A[0],y,A[1]]],[nx,0,nz],PALE);
   g.poly([[A[0],y,A[1]],[B[0],y,B[1]],[b[2],y,b[3]],[a[2],y,a[3]]],[0,1,0],PALE);
   g.poly([[a[2],y,a[3]],[b[2],y,b[3]],[b[2],y-.5,b[3]],[a[2],y-.5,a[3]]],[-nx,0,-nz],STONE)
  }
  // water, as a fan in ears cut by three.js
  const V=edge.map(e=>new T.Vector2(e[2],e[3]));
  for(const f of T.ShapeUtils.triangulateShape(V,[]))for(const k of f)wet.push(V[k].x,y-.16,V[k].y);
  const big=Math.min(1.9,r/2.6),jet=[];
  if(r>1.3){ // two bowls on a stem
   g.frame(x,z,1,0,0,1);const b=y-.5,s=Math.max(.62,big*.62);
   g.turn(0,0,[[.42*s+.12,b],[.42*s+.12,y-.05],[.3*s,y+.1],[.17*s,y+.35],[.2*s,y+.62*s],[.95*s,y+.8*s],[1.06*s,y+.94*s],[1.0*s,y+.96*s],[.9*s,y+.88*s],[.14*s,y+.84*s],[.12*s,y+1.35*s],[.5*s,y+1.5*s],[.56*s,y+1.6*s],[.5*s,y+1.61*s],[.07*s,y+1.54*s],[.06*s,y+1.8*s],[0,y+1.84*s]],14,PALE,FINISH.plain);
   for(const [q,h] of [[.92*s,y+.915*s],[.5*s,y+1.585*s]])for(let i=0;i<14;i++){const a=i*TAU/14,b=a+TAU/14;wet.push(x,h,z,x+Math.cos(b)*q,h,z+Math.sin(b)*q,x+Math.cos(a)*q,h,z+Math.sin(a)*q)}
   jet.push([x,y+1.8*s,z,0,0,.5*s],...ringOf(x,z,.54*s,y+1.6*s,7,.35*s,-.1),...ringOf(x,z,1.04*s,y+.94*s,12,.45*s,-.1));g.world()
  }
  if(r>9)jet.push([x,y+1.8*Math.max(.62,big*.62),z,0,0,9],...ringOf(x,z,r*.3,y-.16,9,r*.12,5),...ringOf(x,z,r*.86,y-.16,40,-r*.3,3));
  else if(r>2.8)jet.push(...ringOf(x,z,r*.74,y-.16,Math.min(20,Math.round(r*3)),-r*.32,1.1));else if(r<=1.3)jet.push([x,y-.2,z,0,0,.9]);
  c.jets.push(...jet.map(j=>[...j,y-.16]));
  // what stops the player: the rim as pieces, or a drum for a round one
  for(let i=0;i<n;i++){const a=edge[i],b=edge[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>.05)c.solid.push([(a[0]+a[2]+b[0]+b[2])/4,(a[1]+a[3]+b[1]+b[3])/4,l/2+.06,W/2,Math.atan2(-(b[1]-a[1]),b[0]-a[0]),y-ground(a[0],a[1])+.05])}
  if(r>1.3)c.solid.push([x,z,Math.min(1,r*.3),Math.min(1,r*.3),0,3])
 }
 // jets: start, sideways speed outwards, height
 const ringOf=(x,z,r,y,n,out,up)=>Array.from({length:n},(_,i)=>{const a=i*TAU/n;return [x+Math.cos(a)*r,y,z+Math.sin(a)*r,Math.cos(a)*out,Math.sin(a)*out,up]});
 let spray;
 /* falling water: ribbons whose droplets run along the arc in the shader */
 function water(){
  if(spray)return spray;
  spray=new T.MeshBasicMaterial({color:0xe6f2f5,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide});
  spray.onBeforeCompile=s=>{
   s.uniforms.uT=U.time;s.uniforms.uNight=U.night;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 run;varying vec3 vRun;varying float vFar;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRun=run;vFar=distance((modelMatrix*vec4(position,1.)).xyz,cameraPosition);');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRun;varying float vFar;uniform float uT,uNight;').replace('#include <color_fragment>',`#include <color_fragment>
float a=fract(vRun.y*3.-uT*1.7+vRun.z),b=fract(sin(floor(vRun.y*24.-uT*13.6)*12.9+vRun.z*78.)*43758.5);
diffuseColor.a*=(1.-pow(abs(vRun.x),2.))*mix(.45+.55*smoothstep(.1,.6,a)*(.5+.5*b),.6,smoothstep(20.,60.,vFar))*(1.-smoothstep(70.,170.,vFar));if(diffuseColor.a<.01)discard;diffuseColor.rgb*=mix(1.,.28,uNight);`)
  };
  return spray
 }
 function jets(L){
  const P=[],R=[],G=6;
  for(const [n,[x,y,z,u,v,up,low]] of L.entries()){
   // up to its height, then down to the water; sideways all the way
   const rise=Math.max(up,.02),a=Math.sqrt(2*G*rise),t1=(a+Math.sqrt(a*a+2*G*(y-low)))/G,N=10,w=.035+.03*Math.min(4,up);let o=null;
   for(let i=0;i<=N;i++){
    const t=t1*i/N,q=[x+u*t/t1,y+a*t-G*t*t/2,z+v*t/t1],k=w*(1+i/N);
    if(o)for(const [dx,dz] of [[1,0],[0,1]]){const c=[[o.q,-1,o.k,o.t],[o.q,1,o.k,o.t],[q,1,k,i/N],[q,-1,k,i/N]];for(const m of [0,1,2,0,2,3]){const [e,s,r,f]=c[m];P.push(e[0]+dx*r*s,e[1],e[2]+dz*r*s);R.push(s,f,n*.37%1)}}
    o={q,k,t:i/N}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('run',new T.Float32BufferAttribute(R,3));g.computeBoundingSphere();
  const m=new T.Mesh(g,water());m.name='Fountain spray';m.renderOrder=3;return m
 }

 /* ---------- furniture ---------- */
 const IRON=0x26302b;
 const make={
  0(g,y,c,x,z,a){ // bench: slats on iron legs
   for(const u of [-.8,.8]){g.box(u-.035,u+.035,y-.2,y+.44,-.2,.2,IRON,0,'u');g.box(u-.035,u+.035,y+.44,y+.86,-.27,-.2,IRON,0,'u')}
   for(const d of [-.14,.02,.17])g.box(-.95,.95,y+.44,y+.48,d-.065,d+.065,WOOD,0,'');for(const h of [.58,.74])g.box(-.95,.95,y+h,y+h+.11,-.215,-.18,WOOD,0,'');
   c.solid.push([x,z,.95,.26,a,.9])
  },
  1(g,y,c,x,z){ // lamp: fluted post with a lantern
   g.turn(0,0,[[.16,y-.3],[.16,y+.12],[.1,y+.3],[.085,y+.7],[.055,y+.8],[.045,y+3.3],[.09,y+3.36]],7,IRON);g.turn(0,0,[[.1,y+3.36],[.2,y+3.8],[.16,y+3.86]],6,0xf6ecd0);g.turn(0,0,[[.24,y+3.86],[.1,y+4.02],[.03,y+4.05],[0,y+4.2]],6,IRON);
   c.solid.push([x,z,.12,.12,0,4]);c.lit.push([x,y+3.6,z])
  },
  2(g,y,c,x,z){g.turn(0,0,[[.27,y-.1],[.3,y+.85],[.3,y+.9]],9,0x3a4a3c);g.turn(0,0,[[.32,y+.9],[.1,y+1.02],[0,y+1.03]],9,0x232b26);c.solid.push([x,z,.3,.3,0,1])},
  3(g,y,c,x,z,a){for(const u of [-.42,.42])g.box(u-.05,u+.05,y-.3,y+1.75,-.05,.05,WOOD,0,'u');g.box(-.55,.55,y+.95,y+1.6,.05,.1,0x3b5a3c,0,'');g.box(-.47,.47,y+1.02,y+1.53,.1,.112,0xd9cfae,0,'');c.solid.push([x,z,.5,.1,a,1.8])},
  4(g,y,c,x,z){g.turn(0,0,[[.2,y-.2],[.16,y+.8],[.26,y+.9],[.2,y+.98],[0,y+.93]],8,0x8f8a7c);c.solid.push([x,z,.22,.22,0,1])},
  5(g,y,c,x,z,a){g.box(-.95,.95,y+.7,y+.76,-.38,.38,WOOD,0,'');for(const d of [-.66,.66])g.box(-.95,.95,y+.42,y+.47,d-.13,d+.13,WOOD,0,'');for(const u of [-.65,.65]){g.bar([u,y-.1,-.7],[u,y+.72,-.25],.045,WOOD);g.bar([u,y-.1,.7],[u,y+.72,.25],.045,WOOD);g.box(u-.04,u+.04,y+.34,y+.42,-.72,.72,WOOD,0,'')}c.solid.push([x,z,.95,.75,a,.8])}
 };

 /* ---------- steps, footbridges, walls ---------- */
 const along=(p,step)=>{const o=[];for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],n=Math.max(1,Math.round(Math.hypot(c-a,d-b)/step));for(let k=0;k<n;k++)o.push([a+(c-a)*k/n,b+(d-b)*k/n])}o.push(p.at(-1));return o};
 function flight(g,[w,p]){
  const q=along(p,.42);
  for(let i=1;i<q.length;i++){
   const [a,b]=q[i-1],[c,d]=q[i],l=Math.hypot(c-a,d-b);if(l<.05)continue;const u=(c-a)/l,v=(d-b)/l,m=[(a+c)/2,(b+d)/2];
   // each tread is level, at the height of its middle, and never buried
   const y=Math.max(ground(...m),...[-.5,.5].map(s=>ground(m[0]-v*w*s,m[1]+u*w*s)-.12))+.05;g.frame(...m,-v,u,u,v);
   g.box(-w/2,w/2,y-.6,y,-l/2-.03,l/2+.03,0xa8a297,FINISH.stone,'u')
  }
  g.world()
 }
 /* From bank to bank in one gentle rise, clear of the ground in between. */
 const beside=(x,z,p,r,from=1,to=p.length)=>{for(let n=from;n<to;n++){const [a,b]=p[n-1],e=p[n][0]-a,f=p[n][1]-b,t=clamp(((x-a)*e+(z-b)*f)/(e*e+f*f||1));if((x-a-e*t)**2+(z-b-f*t)**2<r*r)return true}return false};
 function deck(g,c,s,all){
  const [w,p]=s,q=along(p,1.6),n=q.length-1;if(n<1)return;
  const Y=s.y??=(()=>{const a=ground(...q[0]),b=ground(...q[n]),y=q.map((_,i)=>a+(b-a)*i/n+.05);let up=0;q.forEach((e,i)=>{const f=Math.sin(Math.PI*i/n);if(f>.25)up=Math.max(up,(ground(...e)+.12-y[i])/f)});return y.map((v,i)=>v+Math.max(.12,Math.min(up,.12*n))*Math.sin(Math.PI*i/n))})();
  s.q=q;const h=w/2,S=q.map((e,i)=>{const a=q[Math.max(0,i-1)],b=q[Math.min(n,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l]});
  const at=(i,o,y)=>[q[i][0]+S[i][0]*o,Y[i]+y,q[i][1]+S[i][1]*o];g.world();
  for(let i=1;i<=n;i++){
   const l=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]),N=Math.max(1,Math.round(l/.4));
   for(let k=0;k<N;k++){ // boards
    const e=(o,t,y)=>{const a=at(i-1,o,y),b=at(i,o,y);return a.map((v,m)=>v+(b[m]-v)*t)},t0=k/N,t1=(k+.92)/N;
    g.poly([e(-h,t0,0),e(-h,t1,0),e(h,t1,0),e(h,t0,0)],[0,1,0],new T.Color(0x7d6a54).multiplyScalar(.85+.3*rnd(i*31+k,q[i][0]|0)))
   }
   for(const o of [-h,h]){
    const m=o<0?-1:1,N1=[S[i][0]*m,0,S[i][1]*m];
    g.poly([at(i-1,o,0),at(i,o,0),at(i,o,-.38),at(i-1,o,-.38)],N1,0x55483a);g.poly([at(i-1,o*.9,-.1),at(i,o*.9,-.1),at(i,o*.9,-.38),at(i-1,o*.9,-.38)],N1.map(v=>-v),0x40362b);
    // no railing across a bridge that joins, or across its own bend
    const M=at(i-1,o,0).map((v,k)=>(v+at(i,o,0)[k])/2);if(all.some(d=>d===s?beside(M[0],M[2],q,h-.12):beside(M[0],M[2],d[1],d[0]/2+.5)))continue;
    for(const y of [.5,1.02])g.bar(at(i-1,o,y),at(i,o,y),.04,WOOD);
    const A=at(i-1,o,0),B=at(i,o,0);c.solid.push([(A[0]+B[0])/2,(A[2]+B[2])/2,Math.hypot(B[0]-A[0],B[2]-A[2])/2+.05,.05,Math.atan2(-(B[2]-A[2]),B[0]-A[0]),1.1,Math.min(A[1],B[1])])
   }
   g.poly([at(i-1,-h,-.12),at(i,-h,-.12),at(i,h,-.12),at(i-1,h,-.12)],[0,-1,0],0x40362b)
  }
  for(let i=0;i<=n;i++)for(const o of [-h,h]){const [x,y,z]=at(i,o,0);if(all.some(d=>d===s?beside(x,z,q,h-.12):beside(x,z,d[1],d[0]/2+.5)))continue;g.box(x-.06,x+.06,y-.38,y+1.1,z-.06,z+.06,WOOD,0,'u')}
  for(const i of [0,n]){const [x,y,z]=at(i,0,0);g.frame(x,z,S[i][0],S[i][1],S[i][1],-S[i][0]);g.box(-h-.25,h+.25,y-2.2,y-.1,-.35,.35,0x8b867a,FINISH.rubble,'u')}
  g.world();c.decks.push(s)
 }
 function wall(g,c,[k,a,b]){
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.1)return;const u=(b[0]-a[0])/w,v=(b[1]-a[1])/w,ya=ground(...a),yb=ground(...b),lo=Math.min(ya,yb)-.5;
  const h=k===2?1:.6,t=k===2?.38:.2;g.frame(a[0],a[1],u,v,-v,u);
  if(k===2){ // clipped leaves: small facets, each a little off the plane and its own green
   const n=Math.max(1,Math.round(w/.32)),R=[[-1,-.5],[-1.02,.3],[-1,.72],[-.72,1],[0,1.05],[.72,1],[1,.72],[1.02,.3],[1,-.5]],X=a[0]*9|0,Z=a[1]*9|0;
   const V=(i,m)=>{const e=i===0||i===n?0:1;return [w*i/n,ya+(yb-ya)*i/n+R[m][1]*h+(m&&m<8?e*.09*(rnd(X+i,Z,m)-.5):0),R[m][0]*t+e*.1*(rnd(X,Z+i,m+20)-.5)]};
   for(let i=0;i<n;i++)for(let m=1;m<9;m++)g.poly([V(i,m-1),V(i+1,m-1),V(i+1,m),V(i,m)],[.5*(rnd(X+i,Z,m+40)-.5),R[m][1]+R[m-1][1]>1?1:.25,R[m][0]+R[m-1][0]],new T.Color(0x456b35).multiplyScalar(.62+.65*rnd(X+i,Z+m,60)));
   for(const [i,s] of [[0,-1],[n,1]])g.poly(R.map((_,m)=>V(i,m)),[s,0,0],0x3a5a2d)
  }
  else{for(const d of [-t,t])g.poly([[0,lo,d],[w,lo,d],[w,yb+h,d],[0,ya+h,d]],[0,0,d],0x8b867a,FINISH.rubble);g.poly([[-.03,ya+h,-t-.05],[w+.03,yb+h,-t-.05],[w+.03,yb+h,t+.05],[-.03,ya+h,t+.05]],[0,1,0],0xa8a295,FINISH.stone);for(const d of [-t-.05,t+.05])g.poly([[-.03,ya+h-.1,d],[w+.03,yb+h-.1,d],[w+.03,yb+h,d],[-.03,ya+h,d]],[0,0,d],0xa8a295);for(const [e,y,s] of [[0,ya,-1],[w,yb,1]])g.poly([[e,lo,-t],[e,lo,t],[e,y+h,t],[e,y+h,-t]],[s,0,0],0x8b867a,FINISH.rubble)}
  g.world();c.solid.push([(a[0]+b[0])/2,(a[1]+b[1])/2,w/2,t,Math.atan2(-v,u),h+.1])
 }

 /* ---------- one tile ---------- */
 function* open(k,c,D){
  const g=new Mason.Builder(),wet=[];
  for(const f of D.fountains||[]){fountain(g,wet,c,f);yield}
  for(const s of D.steps||[]){flight(g,s);yield}
  for(const s of D.decks||[]){deck(g,c,s,D.decks);yield}
  let n=0;for(const s of D.walls||[]){wall(g,c,s);if(++n%20===0)yield}
  for(const [q,x,z,a] of D.things||[]){g.frame(x,z,Math.cos(a),-Math.sin(a),Math.sin(a),Math.cos(a));make[q](g,ground(x,z)+.02,c,x,z,a);if(++n%12===0)yield}
  g.world();const G=c.group=new T.Group();G.name='Park';
  if(g.p.length)G.add(yield* g.slowMesh('Park furniture'));
  if(wet.length){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(wet,3));b.computeVertexNormals();const N=b.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,0,1,0);b.computeBoundingSphere();const m=new T.Mesh(b,pond());m.name='Fountain water';m.receiveShadow=true;G.add(m)}
  if(c.jets.length)G.add(jets(c.jets));
  W.city.add(G);
  for(const [x,z,w,d,a,h,y] of c.solid){const o=Parks.solid(x,z,w,d,a,h);if(y!==undefined){o.y0=y-.4;o.y1=y+h}c.cols.push(o)}
  c.ready=true;stats.tiles++
 }
 let pondMat;const pond=()=>{if(!pondMat){pondMat=Parks.mats.water.clone();pondMat.onBeforeCompile=Parks.mats.water.onBeforeCompile;pondMat.color.set(0x3c6a72);pondMat.side=T.DoubleSide;pondMat.polygonOffset=false}return pondMat};
 function close(k,c){if(c.group){W.city.remove(c.group);c.group.traverse(o=>o.geometry?.dispose())}for(const o of c.cols)rmCol(o);for(const s of c.decks)delete s.y;built.delete(k);if(job?.k===k)job=null}
 function update(p,all){
  if(!on||!Parks.mats)return;
  const t0=performance.now(),I=Math.floor(p.x/128),J=Math.floor(p.z/128),gap=(i,j)=>Math.hypot(Math.max(i*128-p.x,0,p.x-i*128-128),Math.max(j*128-p.z,0,p.z-j*128-128));
  for(const [k,c] of built)if(gap(c.i,c.j)>LEAVE)close(k,c);
  const slice=()=>{let r;do r=job.it.next();while(!r.done&&(all||performance.now()-t0<2.5));if(r.done)job=null};
  if(job)slice();
  while(!job){
   let best=null,d=NEAR;
   for(let i=I-2;i<I+3;i++)for(let j=J-2;j<J+3;j++){
    const k=key(i,j),e=gap(i,j);if(e>=d||built.has(k))continue;const D=pages.get((i>>3)+'_'+(j>>3))?.tiles.get(k);if(!D)continue;
    if(![[1,1],[-9,1],[1,-9],[137,1],[1,137]].every(([a,b])=>Survey.at(i*128+a,j*128+b)))continue;
    best={k,i,j,D};d=e
   }
   if(!best)break;const c={i:best.i,j:best.j,solid:[],cols:[],jets:[],lit:[],decks:[]};built.set(best.k,c);job={k:best.k,it:open(best.k,c,best.D)};
   if(!all)break;slice()
  }
  stats.worst=Math.max(stats.worst,performance.now()-t0)
 }
 /* Footbridges hold the player up. */
 function floor(x,z,y){
  let best=null;
  for(let i=Math.floor((x-40)/128);i<=Math.floor((x+40)/128);i++)for(let j=Math.floor((z-40)/128);j<=Math.floor((z+40)/128);j++){
   const c=built.get(key(i,j));if(!c?.ready)continue;
   for(const {q,y:Y,0:w} of c.decks)for(let n=1;n<q.length;n++){
    const [a,b]=q[n-1],e=q[n][0]-a,f=q[n][1]-b,l=e*e+f*f||1,t=((x-a)*e+(z-b)*f)/l;if(t<-.05||t>1.05)continue;
    if(Math.abs((x-a)*f-(z-b)*e)/Math.sqrt(l)>w/2)continue;
    const h=Y[n-1]+(Y[n]-Y[n-1])*clamp(t);if((y===undefined||h<y+.9)&&(best===null||h>best))best=h
   }
  }
  return best
 }
 /* For code that plants: is a path, bridge or fountain here? */
 function taken(x,z,r=1){
  const D=on&&pages.get((Math.floor(x/1024))+'_'+Math.floor(z/1024));if(!D)return false;
  return (D.decks||[]).some(d=>beside(x,z,d[1],d[0]/2+r))||(D.paint||[]).some(d=>beside(x,z,d[2],d[0]/2+r))||(D.fountains||[]).some(f=>beside(x,z,f[0],r+2))
 }
 return {taken,page,paint,update,floor,pages,built,stats,idle:()=>!job}
})();
