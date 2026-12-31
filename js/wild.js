/* The Wissahickon: woods grown by rule, trails cut level into the slopes, the
   creek, its dams and the stops along Forbidden Drive. Loaded by parks.js from
   map/parks/wissahickon.bin (raw/parks/wissahickon.py). Only outlines, routes
   and a map of where trees may stand are stored; every tree, rock and height
   is worked out when its 128 m tile comes near, and always comes out the same. */
'use strict';
const Wild=(()=>{
 const T=T3,CHUNK=430,LEAVE=560,THINGS=240;
 // Colours read off photos of Forbidden Drive: grey crushed stone, brown leaves along its edge, weathered rails.
 const GRAVEL='#948b7b',LITTER='#6e5b47',RAIL=0x8b7d67,DIRT=0x7a6a54,PAVED='#8d8a82',EARTH=0x5f5547,WOOD=0x6b4e35,DARK=0x2f3a35,ROCK=[0x77756d,0x68665e,0x85807a,0x6f7068];
 const ground=(x,z)=>Rebuild.surface(x,z),key=(i,j)=>i+'_'+j,rnd=(...a)=>Parks.rnd(...a);
 const mine=(i,j)=>!!P.own[j]?.includes(i);
 let P,D,gravel,chunks=new Map(),roofs=new Map(),job=null,segs,busy=true;

 /* ---------- where things are ---------- */
 function put(map,x,z,v){const k=key(Math.floor(x/128),Math.floor(z/128));let a=map.get(k);if(!a)map.set(k,a=[]);a.push(v)}
 function resample(p,step){
  const out=[];
  for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],n=Math.max(1,Math.round(Math.hypot(c-a,d-b)/step));for(let k=0;k<n;k++)out.push([a+(c-a)*k/n,b+(d-b)*k/n])}
  out.push(p.at(-1));return out
 }
 const normal=(p,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l]};
 function* raise(park,data){
  P=park;D=data;P.wild=true;chunks=new Map();roofs=new Map();segs={trail:new Map(),stream:new Map()};
  for(const [w,k,pts,name] of D.trails){
   const p=resample(pts,1.5);for(let i=1;i<p.length;i++)put(segs.trail,(p[i-1][0]+p[i][0])/2,(p[i-1][1]+p[i][1])/2,{w,k,p,i});yield
  }
  for(const pts of D.streams){const p=resample(pts,2);for(let i=1;i<p.length;i++)put(segs.stream,(p[i-1][0]+p[i][0])/2,(p[i-1][1]+p[i][1])/2,{p,i});yield}
  WildPlaces.load(D);busy=false
 }
 /* The nearest point of the drive or a trail, for things that face it. */
 function near(x,z,kinds,reach=14){
  let best=null,d=reach;const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const s of segs.trail.get(key(i+a,j+b))||[])if(!kinds||kinds.includes(s.k)){const q=s.p[s.i],e=Math.hypot(q[0]-x,q[1]-z);if(e<d){d=e;best=q}}
  return best
 }
 /* A trunk that would stand in a trail steps back from it, so there is room to pass. */
 function aside(x,z){
  const i=Math.floor(x/128),j=Math.floor(z/128);let best=null;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const s of segs.trail.get(key(i+a,j+b))||[]){
   const p=s.p[s.i-1],q=s.p[s.i];if(Math.abs(q[0]-x)>7||Math.abs(q[1]-z)>7)continue;
   const u=q[0]-p[0],v=q[1]-p[1],f=clamp(((x-p[0])*u+(z-p[1])*v)/(u*u+v*v||1)),dx=x-p[0]-u*f,dz=z-p[1]-v*f,d=Math.hypot(dx,dz)||.01,o=s.w/2+1.3-d;if(o>0&&(!best||o>best[0]))best=[o,dx/d,dz/d]
  }
  return best?[x+best[1]*best[0],z+best[2]*best[0]]:[x,z]
 }
 /* Level water: the lowest ground within a few metres, so a bank stays dry. */
 function level(x,z,r=5){let y=1e9;for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]])y=Math.min(y,ground(x+a,z+b));return y+.07}

 /* ---------- trails ---------- */
 /* Height of a trail at a sample: as high as the uphill side, so the path is
    level across, but never more than a step above its middle. */
 function bench(s,i){
  const c=s.p.lift??=[];if(c[i])return c[i];
  const [x,z]=s.p[i],[u,v]=normal(s.p,i),h=s.w/2,last=i===0||i===s.p.length-1,one=(x,z)=>{const m=ground(x,z);if(last)return m;return Math.min(Math.max(m,ground(x+u*h,z+v*h),ground(x-u*h,z-v*h)),m+.3)};
  let y=0;for(let k=-1;k<2;k++){const q=s.p[Math.max(0,Math.min(s.p.length-1,i+k))];y+=one(...q)/3}
  // an open end comes down to the ground instead of stopping as a step
  const edge=o=>last?ground(x+u*o,z+v*o)+.06:Math.max(y,ground(x+u*o,z+v*o))+.06;
  return c[i]=[x-u*h,edge(-h),z-v*h,x,Math.max(y,ground(x,z))+.06,z,x+u*h,edge(h),z+v*h,u,v]
 }
 function trails(c,g){
  for(const s of c.trails){
   if(s.k===0||s.k===4)continue;
   const a=bench(s,s.i-1),b=bench(s,s.i),t=.93+.14*rnd(s.p[s.i][0]|0,s.p[s.i][1]|0),col=new T.Color(DIRT).multiplyScalar(t),e=new T.Color(EARTH).multiplyScalar(t);
   const L=[[a[0],a[1],a[2]],[b[0],b[1],b[2]]],M=[[a[3],a[4],a[5]],[b[3],b[4],b[5]]],R=[[a[6],a[7],a[8]],[b[6],b[7],b[8]]];
   g.poly([L[0],L[1],M[1],M[0]],[0,1,0],col);g.poly([M[0],M[1],R[1],R[0]],[0,1,0],col);
   for(const [q,o] of [[L,-1],[R,1]]){
    const f=q.map(([x,y,z])=>[x+a[9]*o*.12,Math.min(y,ground(x+a[9]*o*.12,z+a[10]*o*.12))-.12,z+a[10]*o*.12]);
    if(q[0][1]-f[0][1]>.2||q[1][1]-f[1][1]>.2)g.poly([q[0],q[1],f[1],f[0]],[a[9]*o,.4,a[10]*o],e)
   }
   if(s.k===3&&s.i%1===0){const l=Math.hypot(b[3]-a[3],b[5]-a[5])||1;g.frame(b[3],b[5],b[9],b[10],(b[3]-a[3])/l,(b[5]-a[5])/l);g.box(-s.w/2,s.w/2,b[4]-.12,b[4]+.1,-.09,.09,WOOD,0,'');g.world()}
  }
 }
 /* What holds the player up on a trail, easing off beyond its edge. */
 function floor(x,z,y,exact){
  if(busy)return null;const on=WildPlaces.floor(x,z,y,exact);if(on!==null)return on;
  const c=chunks.get(key(Math.floor(x/128),Math.floor(z/128)));if(!c?.grid)return null;
  let best=null;const reach=v=>Math.abs(v-y)<=.45;
  for(const s of c.grid.get(Math.floor(x/6)*4096+Math.floor(z/6))||[]){
   if(s.k===0||s.k===4)continue; // these lie on the ground itself
   const a=bench(s,s.i-1),b=bench(s,s.i),dx=b[3]-a[3],dz=b[5]-a[5],q=dx*dx+dz*dz;if(q<1e-6)continue;
   const f=((x-a[3])*dx+(z-a[5])*dz)/q;if(f<-.02||f>1.02)continue;
   const m=clamp(f),o=(x-(a[3]+dx*m))*a[9]+(z-(a[5]+dz*m))*a[10],h=s.w/2,k=clamp(Math.abs(o)/h),e=o<0?1:7;
   if(Math.abs(o)>h+.7)continue;
   let v=lerp(a[4]+(a[e]-a[4])*k,b[4]+(b[e]-b[4])*k,m);
   if(Math.abs(o)>h)v=lerp(v,ground(x,z),(Math.abs(o)-h)/.7);
   v=Math.max(v,ground(x,z));if(best===null||(reach(v)===reach(best)?v>best:reach(v)))best=v
  }
  // Where another trail's bank is too high to step on, you pass on the ground.
  if(best===null||exact||reach(best))return best;const g=ground(x,z);
  return Math.abs(g-y)<.42?null:Math.abs(best-y)<1.8?y+Math.sign(best-y)*.44:best
 }

 /* ---------- one tile ---------- */
 function rock(g,x,z,s,seed,o={}){
  if(D.clear?.some(r=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c}))return;
  // a rough block of schist: a squashed eight-sided drum with uneven corners
  const y=(o.y??ground(x,z))-s*.35,a=rnd(seed,3)*6.3,n=o.flat?6:7,h=s*(o.flat??(.75+.6*rnd(seed,5))),col=new T.Color(ROCK[seed%4&3]).multiplyScalar(.8+.4*rnd(seed,9));
  const ring=(r,yy,k)=>Array.from({length:n},(_,i)=>{const t=a+i*TAU/n,q=r*(.72+.5*rnd(seed,i,k));return [x+Math.cos(t)*q*1.25,yy+h*.18*(rnd(seed,i,k+7)-.5),z+Math.sin(t)*q*.9]});
  const A=ring(s,y,1),B=ring(s*.95,y+h*.7,2),C2=ring(s*.6,y+h,3),mid=[x,y+h*1.03,z];
  for(let i=0;i<n;i++){
   const j=(i+1)%n,m=a+(i+.5)*TAU/n,nn=[Math.cos(m),.15,Math.sin(m)];
   g.poly([A[i],A[j],B[j],B[i]],nn,col);g.poly([B[i],B[j],C2[j],C2[i]],[Math.cos(m),1,Math.sin(m)],col);g.poly([C2[i],C2[j],mid],[0,1,0],col)
  }
 }
 function seat(g,x,z,nx,nz){ // timber bench facing (nx,nz)
  const y=ground(x,z)+.03;g.frame(x,z,nz,-nx,nx,nz);
  for(const u of [-.75,.75]){g.box(u-.07,u+.07,y-.3,y+.43,-.22,.2,DARK,0,'u');g.box(u-.05,u+.05,y+.43,y+.88,-.27,-.18,DARK,0,'u')}
  for(const d of [-.17,0,.17])g.box(-1,1,y+.43,y+.49,d-.075,d+.075,WOOD,0,'');for(const h of [.6,.78])g.box(-1,1,y+h,y+h+.13,-.2,-.15,WOOD,0,'');g.world()
 }
 function things(c,g){
  for(const [k,x,z] of c.points){
   const y=ground(x,z)+.03,q=near(x,z),l=q&&Math.hypot(q[0]-x,q[1]-z),d=l>.05?[(q[0]-x)/l,(q[1]-z)/l]:[0,1];
   if(k==='bench'){seat(g,x,z,...d);c.solid.push([x,z,1,.3,Math.atan2(d[0],d[1]),.9]);continue}
   g.frame(x,z,d[1],-d[0],d[0],d[1]);
   if(k==='street_lamp'){g.turn(0,0,[[.13,y-.3],[.11,y+3],[.085,y+5.6]],7,0x6d6354);for(const [a,b,c,d] of [[5.1,0,5.45,.8],[5.45,.8,5.5,1.9]])g.bar([0,y+a,b],[0,y+c,d],.035,0x6f7472);g.box(-.09,.09,y+5.42,y+5.5,1.8,2.35,0x5b605e,0,'');c.solid.push([x,z,.12,.12,0,4])}
   else if(k==='information'){for(const u of [-.42,.42])g.box(u-.05,u+.05,y-.3,y+1.75,-.05,.05,WOOD,0,'u');g.box(-.55,.55,y+.95,y+1.6,.05,.1,0x3b5a3c,0,'');g.box(-.47,.47,y+1.02,y+1.53,.1,.112,0xd9cfae,0,'');g.box(-.62,.62,y+1.72,y+1.8,-.14,.2,WOOD,0,'');c.solid.push([x,z,.5,.1,Math.atan2(d[0],d[1]),1.8])}
   else if(k==='waste_basket'){g.turn(0,0,[[.27,y-.1],[.3,y+.85],[.3,y+.9]],9,0x3a4a3c);g.turn(0,0,[[.32,y+.9],[.1,y+1.02],[0,y+1.03]],9,0x232b26);c.solid.push([x,z,.3,.3,0,1])}
   else if(/gate/.test(k)){for(const u of [-1.5,1.5])g.box(u-.1,u+.1,y-.3,y+1.15,-.1,.1,WOOD,0,'u')}
   else if(k==='drinking_water')g.turn(0,0,[[.2,y-.2],[.16,y+.8],[.26,y+.9],[.2,y+.98]],8,0x8f8a7c,FINISH.stone);
   else if(k==='bicycle_parking')for(const u of [-.8,0,.8])g.box(u-.03,u+.03,y,y+.8,-.3,.3,0x8b9094,0,'');
   g.world()
  }
  for(const s of c.rails){
   const [a,b]=s.q,w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.3)continue;
   const u=[(b[0]-a[0])/w,(b[1]-a[1])/w],ya=ground(...a),yb=ground(...b);
   if(/wall/.test(s.k)){
    g.frame(a[0],a[1],u[0],u[1],-u[1],u[0]);const h=.75,lo=Math.min(ya,yb)-.4;
    for(const d of [-.24,.24])g.poly([[0,lo,d],[w,lo,d],[w,yb+h,d],[0,ya+h,d]],[0,0,d],0x8b867a,FINISH.rubble);g.poly([[0,ya+h,-.3],[w,yb+h,-.3],[w,yb+h,.3],[0,ya+h,.3]],[0,1,0],0xa09a8c,FINISH.stone);
    g.world();c.solid.push([(a[0]+b[0])/2,(a[1]+b[1])/2,w/2,.26,Math.atan2(-u[1],u[0]),1])
   }else{
    const [x,z]=a;g.box(x-.08,x+.08,ya-.3,ya+1.2,z-.08,z+.08,RAIL,0,'u');
    for(const h of [.45,.92])g.bar([x,ya+h,z],[b[0],yb+h,b[1]],.055,RAIL);
    c.solid.push([(a[0]+b[0])/2,(a[1]+b[1])/2,w/2,.06,Math.atan2(-u[1],u[0]),1.1])
   }
  }
 }
 function rocks(c,g){
  // along the creek
  for(const poly of D.creek)for(const ring of poly){
   const p=c.shore.get(ring)||[];for(const [x,z,i] of p){const r=rnd(i,x|0);if(r<.42)rock(g,x+(rnd(i,2)-.5)*3,z+(rnd(i,4)-.5)*3,.25+.95*rnd(i,8)**2,i*7+(x|0)&65535)}
  }
  for(const s of c.streams)if(rnd(s.i,s.p[0][0]|0)<.45){const [x,z]=s.p[s.i],[u,v]=normal(s.p,s.i),o=(rnd(s.i,1)<.5?-1:1)*(.7+rnd(s.i,6)*1.2);rock(g,x+u*o,z+v*o,.2+.5*rnd(s.i,7),s.i*13+(x|0)&65535)}
  // outcrops where the hillside is too steep for soil
  const m=D.tiles[key(c.i,c.j)];if(!m)return;
  for(let b=0;b<32;b+=2)for(let a=0;a<32;a+=2){
   if(!(m[0][b]>>>a&1))continue;const x=c.i*128+a*4+2,z=c.j*128+b*4+2,s=Math.hypot(ground(x+3,z)-ground(x-3,z),ground(x,z+3)-ground(x,z-3))/6;
   if(s>.72&&rnd(x,z,3)<(s-.55)*.9)rock(g,x+3*rnd(x,z,1),z+3*rnd(x,z,2),.7+2*rnd(x,z,4),(x*31+z*17)&65535)
   else if(rnd(x,z,8)<.012){const t=rnd(x,z,9)*6.3,l=2+3*rnd(x,z,5),q=[x+Math.cos(t)*l,z+Math.sin(t)*l];const r=.16+.14*rnd(x,z,6);g.bar([x,ground(x,z)+r*.7,z],[q[0],ground(...q)+r*.7,q[1]],r,0x54453a)}
  }
 }
 /* ---------- Devil's Pool, its aqueduct, the dams and the Fingerspan ---------- */
 const at=(c,x,z)=>Math.floor(x/128)===c.i&&Math.floor(z/128)===c.j;
 function places(c,g){
  if(at(c,-4310,-10971)){
   // boulders and ledges round the basin, clear of the water itself
   let n=0;for(let i=0;i<260&&n<46;i++){
    const a=rnd(i,1,77)*TAU,r=8.5+22*rnd(i,2,77),x=-4311+Math.cos(a)*r,z=-10971+Math.sin(a)*r,s=Math.hypot(ground(x+2.5,z)-ground(x-2.5,z),ground(x,z+2.5)-ground(x,z-2.5))/5;
    if(s<.4&&r>13||near(x,z,null,2.6)||D.creek.some(q=>inside(q,x,z)))continue;
    rock(g,x,z,1+2.1*rnd(i,3,77),i*37+5,{flat:.5+.5*rnd(i,4,77)});n++
   }
   aqueduct(g,c)
  }
  for(const [name,p] of D.dams){
   if(!at(c,...p[0]))continue;const h=name==='Livezey Dam'?1.5:1.1;
   for(let i=1;i<p.length;i++){
    const [a,b]=[p[i-1],p[i]],w=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/w,(b[1]-a[1])/w];g.frame(a[0],a[1],u[0],u[1],-u[1],u[0]);
    const y=Math.max(ground(a[0]-u[1]*4,a[1]+u[0]*4),ground(a[0]+u[1]*4,a[1]-u[0]*4))+.12,lo=y-h-.8;
    const s=ground(a[0]-u[1]*5,a[1]+u[0]*5)<ground(a[0]+u[1]*5,a[1]-u[0]*5)?1:-1;
    g.box(0,w,lo,y,-.7,.7,0x7f7a6e,FINISH.rubble,'u');
    g.poly([[0,y+.03,-.6*s],[w,y+.03,-.6*s],[w,y+.03,.72*s],[0,y+.03,.72*s]],[0,1,0],0xb8c8c4);g.poly([[0,y+.03,.72*s],[w,y+.03,.72*s],[w,lo,1.25*s],[0,lo,1.25*s]],[0,.3,s],0xdfe9e6);g.world()
   }
  }
  WildPlaces.build(c,g);
  const f=D.extra.Fingerspan;if(f&&at(c,...f[0]))span(g,c,f)
 }
 const inside=(poly,x,z)=>{let q=false;for(const r of poly)for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[u,v]=r[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)q=!q}return q};
 /* One stone arch, 1892, carrying a sewer about 20 m above the pool. */
 function aqueduct(g,c){
  const a=[-4323.8,-10994.6],b=[-4292.1,-10968.1],w=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/w,(b[1]-a[1])/w],top=Math.max(44.2,ground(...a)+.7),W=1.5,n=18;
  g.frame(a[0],a[1],u[0],u[1],-u[1],u[0]);const G=q=>ground(a[0]+u[0]*q,a[1]+u[1]*q);
  const u0=6,u1=w-6,mid=(u0+u1)/2,R=(u1-u0)/2,crown=top-2.1,foot=crown-R*.82,X=t=>mid-R*Math.cos(t*Math.PI),Y=t=>foot+(crown-foot)*Math.sin(t*Math.PI),col=0x857f72,K=FINISH.rubble;
  for(const d of [-W,W]){
   for(let i=0;i<n;i++){const p=i/n,q=(i+1)/n;g.poly([[X(p),Y(p),d],[X(q),Y(q),d],[X(q),top,d],[X(p),top,d]],[0,0,d],col,K);
    const e=1.07,Z=t=>[mid-(X(t)-mid)*-e,foot+(Y(t)-foot)*e];const A=Z(p),B=Z(q);g.poly([[X(p),Y(p),d*1.05],[X(q),Y(q),d*1.05],[B[0],B[1],d*1.05],[A[0],A[1],d*1.05]],[0,0,d],0x9c9587,FINISH.stone)}
   for(const [p,q] of [[-7,u0],[u1,w+7]])g.poly([[p,Math.min(G(p),G(q),foot)-2,d],[q,Math.min(G(p),G(q),foot)-2,d],[q,top,d],[p,top,d]],[0,0,d],col,K)
  }
  for(let i=0;i<n;i++){const p=i/n,q=(i+1)/n;g.poly([[X(p),Y(p),-W],[X(q),Y(q),-W],[X(q),Y(q),W],[X(p),Y(p),W]],[mid-(X(p)+X(q))/2,-(Y(p)+Y(q))/2+foot-.1,0],0x777166,K)}
  for(const [q,o] of [[u0,1],[u1,-1]]){const lo=Math.min(G(q),foot)-3;if(lo<foot)g.poly([[q,lo,-W],[q,foot,-W],[q,foot,W],[q,lo,W]],[o,0,0],0x777166,K)}
  g.box(-7,w+7,top,top+.25,-W-.15,W+.15,0x9c9587,FINISH.stone,'');for(const d of [-W,W-.3])g.box(-7,w+7,top+.25,top+.75,d,d+.3,col,K,'u');g.world();
  // the piers are solid at the bottom of the gorge
  for(const q of [u0/2-3,(u1+w)/2+3])c.solid.push([a[0]+u[0]*q,a[1]+u[1]*q,6,W,Math.atan2(-u[1],u[0]),6])
 }
 /* Jody Pinto's Fingerspan, 1987: a covered walkway of open steel. */
 function span(g,c,[a,b]){
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/w,(b[1]-a[1])/w],ya=ground(...a)+.1,yb=ground(...b)+.1,S=0x6b4632,n=12;g.frame(a[0],a[1],u[0],u[1],-u[1],u[0]);
  const y=t=>lerp(ya,yb,t)+Math.sin(t*Math.PI)*.5;
  for(let i=0;i<n;i++){const p=i/n,q=(i+1)/n;g.poly([[p*w,y(p),-.6],[q*w,y(q),-.6],[q*w,y(q),.6],[p*w,y(p),.6]],[0,1,0],0x5a4334);g.poly([[p*w,y(p)-.15,-.6],[q*w,y(q)-.15,-.6],[q*w,y(q)-.15,.6],[p*w,y(p)-.15,.6]],[0,-1,0],S);
   const H=[[-.6,0],[-.72,1.3],[-.45,2.2],[.45,2.2],[.72,1.3],[.6,0]];
   for(let k=1;k<H.length;k++)g.bar([p*w,y(p)+H[k-1][1],H[k-1][0]],[p*w,y(p)+H[k][1],H[k][0]],.045,S);
   for(const [d,h] of H)g.bar([p*w,y(p)+h,d],[q*w,y(q)+h,d],.035,S);
   for(const d of [-.68,.68])g.bar([p*w,y(p)+.1,d],[q*w,y(q)+1.25,d],.02,S)}
  g.world()
 }

 /* ---------- building and dropping a tile ---------- */
 /* Every piece that reaches into a tile, its neighbours' included. Flat surfaces
    are cut at the tile's edge, so each tile draws its own side of a crossing. */
 function reach(map,i,j,m=4){
  const out=[],x=i*128,z=j*128;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const s of map.get(key(i+a,j+b))||[]){
   const p=s.p[s.i-1],q=s.p[s.i];
   if(Math.max(p[0],q[0])>x-m&&Math.min(p[0],q[0])<x+128+m&&Math.max(p[1],q[1])>z-m&&Math.min(p[1],q[1])<z+128+m)out.push(s)
  }
  return out
 }
 /* Crushed stone with fallen leaves on it, instead of the streets' asphalt. */
 function stony(m){
  gravel??=new Map();if(gravel.has(m))return gravel.get(m);
  const n=makeVC({polygonOffset:true,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits,roughness:.97});
  SurfaceDetail.hook(n,'|gravel',s=>{
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vGr;float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
{vec2 p=vGr.xz;float d=length(vViewPosition),near=1.-smoothstep(5.,26.,d),brown=smoothstep(.38,.55,(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.01));
diffuseColor.rgb*=.86+.16*gn(p*.45)+.12*gn(p*2.3)+near*.5*(gh(floor(p*42.))-.5);
vec2 c=floor(p*9.);float l=gh(c+7.),r=length(fract(p*9.)-.5+.25*(vec2(gh(c),gh(c+3.))-.5));
float leaf=step(mix(.975,.55,brown),l)*step(r,.42)*(1.-smoothstep(12.,45.,d));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.23,.12,.05),vec3(.36,.22,.07),gh(c+5.)),leaf*.75);}`)
  });gravel.set(m,n);return n
 }
 function* open(c){
  const g=c.group=new T.Group();g.name='Wissahickon';W.city.add(g);
  const k=key(c.i,c.j),x0=c.i*128,z0=c.j*128,own=(x,z)=>x>=x0&&x<x0+128&&z>=z0&&z<z0+128;
  c.trails=segs.trail.get(k)||[];c.streams=segs.stream.get(k)||[];c.points=D.points.filter(p=>own(p[1],p[2]));c.rails=[];c.solid=[];c.shore=new Map();c.cols=[];
  for(const [kind,p] of D.rails)for(let q=resample(p,/wall/.test(kind)?3:2.6),i=1;i<q.length;i++)if(own(...q[i-1])&&!near((q[i-1][0]+q[i][0])/2,(q[i-1][1]+q[i][1])/2,null,1.5)&&!near(...q[i],null,1.1)&&!near(...q[i-1],null,1.1)&&!WildPlaces.over(...q[i],2.5)&&!WildPlaces.over(...q[i-1],2.5))c.rails.push({k:kind,q:[q[i-1],q[i]]});
  const lap=r=>{let a=1e9,b=1e9,u=-1e9,v=-1e9;for(const [x,z] of r){a=Math.min(a,x);b=Math.min(b,z);u=Math.max(u,x);v=Math.max(v,z)}return u>x0&&a<x0+128&&v>z0&&b<z0+128};
  yield;
  // the drive and paved paths lie on the ground like the streets do
  const road=new RoadSurface.Drape(x0,z0,ground),done=new Set();
  const paths=reach(segs.trail,c.i,c.j);
  for(const s of paths)if(s.k===0||s.k===4){const n=s.k===0?s.w:s.w;for(const [i,e] of [[s.i-1,0],[s.i,1]]);
   const a=s.p[s.i-1],b=s.p[s.i],m=normal(s.p,s.i-1),q=normal(s.p,s.i),h=n/2,E=(p,o,t)=>[p[0]+o[0]*t,p[1]+o[1]*t];
   if(s.k===0){road.pass=0;road.convex([E(a,m,-h-.9),E(a,m,h+.9),E(b,q,h+.9),E(b,q,-h-.9)],LITTER)}
   road.pass=1;road.convex([E(a,m,-h),E(a,m,h),E(b,q,h),E(b,q,-h)],s.k===0?GRAVEL:PAVED);
   if(s.k===0){road.pass=2;for(const t of [-1,1])road.convex([E(a,m,t-.45),E(a,m,t+.45),E(b,q,t+.45),E(b,q,t-.45)],'#9a9080')}}
  yield;{const n=g.children.length;road.build(g,'Forbidden Drive');for(const m of g.children.slice(n))m.material=stony(m.material)}yield;
  // water
  const wet=new RoadSurface.Drape(x0,z0,(x,z)=>level(x,z)),still=new RoadSurface.Drape(x0,z0,()=>c.pool);
  for(const poly of D.creek)if(lap(poly[0])){
   wet.polygon(poly,'#4d6f62');yield;
   for(const r of poly){const p=[];for(let q=resample(r,2.4),i=0;i<q.length;i++)if(own(...q[i]))p.push([...q[i],i]);if(p.length)c.shore.set(r,p)}
  }
  for(const poly of D.pool)if(lap(poly[0])){c.pool=1e9;for(const [x,z] of poly[0])c.pool=Math.min(c.pool,ground(x,z));c.pool+=.35;still.polygon(poly.map(r=>{const m=r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0]);return r.map(p=>[m[0]+(p[0]-m[0])*1.35,m[1]+(p[1]-m[1])*1.35])}),'#33584d')}
  const brook=new RoadSurface.Drape(x0,z0,(x,z)=>level(x,z,1.6));
  for(const s of reach(segs.stream,c.i,c.j)){const a=s.p[s.i-1],b=s.p[s.i],m=normal(s.p,s.i-1),q=normal(s.p,s.i),h=.8;brook.convex([[a[0]-m[0]*h,a[1]-m[1]*h],[a[0]+m[0]*h,a[1]+m[1]*h],[b[0]+q[0]*h,b[1]+q[1]*h],[b[0]-q[0]*h,b[1]-q[1]*h]],'#4d6f62')}
  for(const [d,name] of [[wet,'Wissahickon Creek'],[still,"Devil's Pool"],[brook,'Stream']]){const n=g.children.length;d.build(g,name);for(const m of g.children.slice(n)){m.material=Parks.mats.water;m.renderOrder=.2}}
  yield;
  // trails, rocks and what stands beside them
  c.grid=new Map();for(const s of paths)if(s.k!==0&&s.k!==4){const [x,z]=s.p[s.i];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const q=(Math.floor(x/6)+a)*4096+Math.floor(z/6)+b;let l=c.grid.get(q);if(!l)c.grid.set(q,l=[]);l.push(s)}}
  const far=new Mason.Builder();trails(c,far);yield;places(c,far);yield;
  const small=new Mason.Builder();things(c,small);yield;rocks(c,small);yield;
  if(far.p.length)g.add(yield* far.slowMesh('Trails'));
  if(small.p.length){c.near=yield* small.slowMesh('Trailside');g.add(c.near)}
  for(const s of c.solid){const o=Parks.solid(...s);if(s[6]!==undefined){o.y0=s[6]-.4;o.y1=s[6]+s[5]}c.cols.push(o)}
  c.ready=true
 }
 function close(k,c){W.city.remove(c.group);c.group?.traverse(o=>o.geometry?.dispose());for(const o of c.cols||[])rmCol(o);chunks.delete(k)}

 /* ---------- trees ---------- */
 const SPECIES=[['tulip',.27,23,31],['oak',.31,17,26],['maple',.2,14,22],['hemlock',.12,13,21],['maple',.1,6,9]];
 function grow(i,j){
  const X=i*128,Z=j*128,m=D.tiles[key(i,j)],trees=[],cols=[],bad=typeof SuburbTrees!=='undefined'?SuburbTrees.blocked(i,j,true):()=>false;
  for(let b=0;b<16;b++)for(let a=0;a<16;a++){
   const x0=i*128+a*8,z0=j*128+b*8,[x,z]=aside(...aside(...aside(x0+.6+6.8*rnd(x0,z0,1),z0+.6+6.8*rnd(x0,z0,2)))),bit=(x,z)=>m[0][Math.floor((z-j*128)/4)]>>>Math.floor((x-i*128)/4)&1;
   if(rnd(x0,z0,3)<.97&&x>=X&&x<X+128&&z>=Z&&z<Z+128&&bit(x,z)&&!bad(x,z)&&!WildPlaces.over(x,z,1.3)){
    const wet=m[2][Math.floor(b/4)*4+Math.floor(a/4)];let r=rnd(x0,z0,4),s=SPECIES[0];
    if(wet<22&&r<.4)s=['plane',0,19,28];else{if(wet<22)r=(r-.4)/.6;for(s of SPECIES){if(r<s[1])break;r-=s[1]}}
    const seen=parseInt(m[3][b*17+a],36)*1.5;if(seen<11&&s[0]!=='hemlock')s=SPECIES[4];
    const H=Math.max(4,seen*(.8+.28*rnd(x0,z0,5))),k=H/Parks.kinds[s[0]].h,t=Parks.plant(s[0],x,ground(x,z)-.1,z,k*(.86+.2*rnd(x0,z0,6)),rnd(x0,z0,7)*6.28,1.08,.24);
    t.wild=1;trees.push(t);const o=Parks.solid(x,z,.13+H*.011,.13+H*.011,0,6);cols.push(o)
   }
   for(let n=0;n<4;n++){const u=x0+8*rnd(x0,z0,20+n),v=z0+8*rnd(x0,z0,30+n);if(rnd(x0,z0,40+n)<.55&&bit(Math.min(u,i*128+127.9),Math.min(v,j*128+127.9))){const t=Parks.plant('bush',u,ground(u,v)-.06,v,.5+.7*rnd(x0,z0,50+n),rnd(x0,z0,60+n)*6.28,.8,.4);t.low=1;trees.push(t)}}
  }
  return {x:i*128+64,z:j*128+64,trees,cols}
 }
 /* the wood from outside or far away: one rolling surface at treetop height */
 const roof=(i,j,a,b)=>{if(a>16){i++;a-=16}else if(a<0){i--;a+=16}if(b>16){j++;b-=16}else if(b<0){j--;b+=16}return D.tiles[key(i,j)]?.[1][b]>>>a&1};
 function canopy(i,j){
  if(!D.tiles[key(i,j)])return null;
  const pos=[],colr=[],idx=[],id=new Map(),c=new T.Color();
  const lump=(x,z,r,s)=>{const u=x/r,v=z/r,a=Math.floor(u),b=Math.floor(v),f=u-a,g=v-b,q=(m,n)=>rnd(a+m,b+n,s);return lerp(lerp(q(0,0),q(1,0),f),lerp(q(0,1),q(1,1),f),g)};
  const inner=(a,b)=>{for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)if(!roof(i,j,a+u,b+v))return false;return true};
  function vert(a,b,low){
   const k=a+b*20+(low?1000:0);if(id.has(k))return id.get(k);
   const x=i*128+a*8,z=j*128+b*8,y0=ground(x,z),n=lump(x,z,34,70)*9+rnd(x,z,71)*5,t=a>=0&&b>=0&&a<17&&b<17?parseInt(D.tiles[key(i,j)][3][b*17+a],36)*1.5:20,y=low?y0+1:y0+t*(inner(a,b)?.72:.5)+n*.45;
   c.set(['#55803a','#4b7636','#648a3c','#3f6c35'][rnd(x,z,72)*4|0]).multiplyScalar(low?.35:.78+.25*rnd(x,z,73));
   id.set(k,pos.length/3);pos.push(x+(low?0:(rnd(x,z,74)-.5)*3*(a%16&&b%16?1:0)),y,z+(low?0:(rnd(x,z,75)-.5)*3*(a%16&&b%16?1:0)));colr.push(c.r,c.g,c.b);return id.get(k)
  }
  // the wood's edge swells out half way down, as a row of crowns does, and is dark beneath
  function belly(a,b,da,db){
   const k=a+b*20+2000+(da+1)*1000+(db+1)*4000;if(id.has(k))return id.get(k);
   const t=vert(a,b)*3,m=vert(a,b,1)*3,x=i*128+a*8,z=j*128+b*8,o=1.2+3.2*rnd(x,z,76),f=.42+.25*rnd(x,z,77);id.set(k,pos.length/3);
   pos.push(pos[t]+da*o,lerp(pos[m+1],pos[t+1],f),pos[t+2]+db*o);const l=.62+.25*rnd(x,z,78);colr.push(colr[t]*l,colr[t+1]*l,colr[t+2]*l);return id.get(k)
  }
  const full=(a,b)=>roof(i,j,a,b)&&roof(i,j,a+1,b)&&roof(i,j,a,b+1)&&roof(i,j,a+1,b+1);
  for(let b=0;b<16;b++)for(let a=0;a<16;a++){
   if(!full(a,b))continue;const p=vert(a,b),q=vert(a+1,b),r=vert(a,b+1),s=vert(a+1,b+1);idx.push(p,r,q,q,r,s);
   for(const [da,db,A,B] of [[-1,0,[a,b],[a,b+1]],[1,0,[a+1,b+1],[a+1,b]],[0,-1,[a+1,b],[a,b]],[0,1,[a,b+1],[a+1,b+1]]])if(!full(a+da,b+db)){const u=vert(...A),v=vert(...B),e=belly(...A,da,db),f=belly(...B,da,db),m=vert(...A,1),n=vert(...B,1);idx.push(u,e,v,v,e,f,e,m,f,f,m,n)}
  }
  if(!idx.length)return null;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colr,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,Parks.mats.canopy);m.name='Woods';m.receiveShadow=false;return m
 }
 let left=0;
 function update(park,p,all){
  if(!park.ready||busy)return;
  const [a,b,c,d]=D.box.map(v=>v/128),pi=Math.floor(p.x/128),pj=Math.floor(p.z/128),gap=(i,j)=>Math.hypot(Math.max(i*128-p.x,0,p.x-i*128-128),Math.max(j*128-p.z,0,p.z-j*128-128));
  const t=performance.now();let todo=null,score=1e9;left=0;
  const want=(s,f)=>{left++;if(s<score){score=s;todo=f}};
  for(let i=Math.max(a,pi-5);i<Math.min(c,pi+6);i++)for(let j=Math.max(b,pj-5);j<Math.min(d,pj+6);j++){
   const e=gap(i,j),k=key(i,j);if(!mine(i,j)||!Survey.at(i*128+1,j*128+1)||!Survey.at(i*128-9,j*128+1)||!Survey.at(i*128+1,j*128-9)||!Survey.at(i*128+137,j*128+137))continue;
   if(e<Parks.MID+6&&D.tiles[k]&&!Parks.woods.has(k))want(e,()=>{Parks.woods.set(k,grow(i,j));Parks.touch()});
   if(e<Parks.FAR&&!roofs.has(k))want(e+30,()=>{const m=canopy(i,j);roofs.set(k,m);if(m)park.group.add(m)});
   if(e<CHUNK&&!chunks.has(k))want(e+15,()=>{const q={i,j};chunks.set(k,q);job={k,q,it:open(q)}})
  }
  const slice=()=>{if(!job)return;let r;do r=job.it.next();while(!r.done&&(all||performance.now()-t<3));if(r.done)job=null};
  if(job){left++;slice()}else if(todo)do{todo();slice()}while(0);
  for(const [k,q] of chunks){const e=gap(q.i,q.j);if(e>LEAVE&&job?.q!==q)close(k,q);else if(q.near)q.near.visible=e<THINGS}
  for(const [k,w] of Parks.woods){const e=gap((w.x-64)/128,(w.z-64)/128);if(e>Parks.MID+140){w.cols.forEach(rmCol);Parks.woods.delete(k)}}
  for(const [k,m] of roofs){const [i,j]=k.split('_').map(Number),e=gap(i,j);if(e>Parks.FAR+200){if(m){park.group.remove(m);m.geometry.dispose()}roofs.delete(k)}
   else if(m)m.visible=Math.hypot(Math.abs(i*128+64-p.x)+64,Math.abs(j*128+64-p.z)+64)>Parks.MID-10}
 }
 function drop(){for(const [k,c] of chunks)close(k,c);for(const w of Parks.woods.values())w.cols.forEach(rmCol);Parks.woods.clear();for(const m of roofs.values())m?.geometry.dispose();roofs.clear();job=null;busy=true}
 return {raise,update,floor,drop,busy:()=>!!P?.ready&&left>0,get chunks(){return chunks},get roofs(){return roofs},get data(){return D}}
})();

/* Valley Green Inn, about 1850, on its survey outline. The outline, position and
   date are records; the white walls, shutters, porch posts, dormers and roof
   heights are a judgment, not checked against a photograph. */
if(typeof Landmarks!=='undefined'){
 Landmarks.valleyGreen=function*(g,b){
  // the house stands on the level of the drive, with the hillside behind it
  const S=FINISH,B=Rebuild.surface(-4648.5,-11298)+.25,y=v=>B+v,WHITE=0xe9e4d6,TRIM=0xf5f2e8,SHUT=0x2f4a3b,SLATE=0x565a5c,STONE=0x8b867a,{glass}=Landmarks.parts;
  g.frame(-4652.59,-11307.12,.2225,.975,.975,-.2225);
  const near=!g.lod;
  function front(u0,u1,d,h,bays,rows,door){
   const p=(u1-u0)/bays;g.face(u0,u1,b.bottom,y(.5),d+.04,STONE,S.rubble);g.face(u0,u1,y(.5),y(h),d,WHITE);
   for(let i=0;i<bays;i++)for(const [r,[lo,hi]] of rows.entries()){
    const m=u0+(i+.5)*p,w=.48;if(door&&!r&&i===door){g.box(m-.75,m+.75,y(.5),y(2.95),d,d+.07,TRIM);g.box(m-.5,m+.5,y(.5),y(2.6),d+.07,d+.1,SHUT);continue}
    g.box(m-w-.1,m+w+.1,y(lo-.12),y(hi+.12),d,d+.05,TRIM);glass(g,m-w,m+w,y(lo),y(hi),d+.06,(i*.37+r*.21)%1);
    if(near){g.box(m-.025,m+.025,y(lo),y(hi),d+.06,d+.09,TRIM);g.box(m-w,m+w,y((lo+hi)/2-.03),y((lo+hi)/2+.03),d+.06,d+.09,TRIM);for(const s of [-1,1])g.box(m+s*(w+.34)-.23,m+s*(w+.34)+.23,y(lo-.05),y(hi+.05),d,d+.06,SHUT)}
   }
  }
  const back=(u0,u1,d,h)=>{g.poly([[u0,b.bottom,d],[u1,b.bottom,d],[u1,y(h),d],[u0,y(h),d]],[0,0,-1],WHITE)};
  const end=(u,s,d0,d1,h,R)=>{const m=(d0+d1)/2;g.poly([[u,b.bottom,d0],[u,b.bottom,d1],[u,y(h),d1],[u,y(R),m],[u,y(h),d0]],[s,0,0],WHITE);if(near&&R-h>2.5)for(const q of [-1,1]){g.poly([[u+s*.03,y(h+.3),m+q-.35],[u+s*.03,y(h+.3),m+q+.35],[u+s*.03,y(h+1.4),m+q+.35],[u+s*.03,y(h+1.4),m+q-.35]],[s,0,0],0x25323c)}};
  const gable=(u0,u1,d0,d1,h,R)=>{const m=(d0+d1)/2,o=.45,k=(R-h)/((d1-d0)/2);for(const [d,s] of [[d0-o,-1],[d1+o,1]]){g.poly([[u0-.35,y(h-o*k),d],[u1+.35,y(h-o*k),d],[u1+.35,y(R),m],[u0-.35,y(R),m]],[0,1,s*k],SLATE,S.slate);g.box(u0-.35,u1+.35,y(h-o*k-.22),y(h-o*k),Math.min(d,d-s*.1),Math.max(d,d-s*.1),TRIM,0,'')}};
  // main house: two storeys and an attic
  front(0,18.9,0,5.9,7,[[.95,2.7],[3.75,5.3]],3);back(0,18.9,-9.4,5.9);end(0,-1,-9.4,0,5.9,9.5);end(18.9,1,-9.4,0,5.9,9.5);gable(0,18.9,-9.4,0,5.9,9.5);yield;
  for(const u of [1.1,17.8]){g.box(u-.45,u+.45,y(7),y(10.9),-5.2,-4.2,0x9a5a45,S.brick,'u');g.box(u-.55,u+.55,y(10.9),y(11.1),-5.3,-4.1,STONE,0,'u')}
  for(const m of [4,9.45,14.9]){g.box(m-.75,m+.75,y(6.3),y(8),-3.2,-1.1,WHITE,0,'bu');glass(g,m-.42,m+.42,y(6.65),y(7.75),-1.08,.4);for(const s of [-1,1])g.poly([[m+s*.95,y(7.85),-.95],[m+s*.95,y(7.85),-3.6],[m,y(8.7),-3.6],[m,y(8.7),-.95]],[s*.85,.95,0],SLATE,S.slate);g.poly([[m-.8,y(8),-1.1],[m+.8,y(8),-1.1],[m,y(8.65),-1.1]],[0,0,1],TRIM)}
  // porch the length of the house
  g.box(-.3,19.2,b.bottom,y(.42),0,2.9,0x9b9282,S.stone,'bu');g.poly([[-.6,y(3.55),0],[19.5,y(3.55),0],[19.5,y(2.95),3.2],[-.6,y(2.95),3.2]],[0,3.2,.6],SLATE,S.slate);g.poly([[-.6,y(3.2),0],[19.5,y(3.2),0],[19.5,y(2.85),3.2],[-.6,y(2.85),3.2]],[0,-1,0],0xcfd8cf);g.box(-.6,19.5,y(2.72),y(2.97),3.05,3.2,TRIM,0,'');
  for(let i=0;i<=8;i++){const u=.1+i*18.7/8;g.box(u-.08,u+.08,y(.42),y(2.8),2.72,2.88,TRIM,0,'u');if(near&&i<8&&i!==3&&i!==4){const v=.1+(i+1)*18.7/8;g.box(u,v,y(1.2),y(1.27),2.77,2.84,TRIM,0,'');for(let q=u+.3;q<v-.1;q+=.28)g.box(q-.02,q+.02,y(.42),y(1.2),2.78,2.82,TRIM,0,'ut')}}
  g.box(7.2,11.7,b.bottom,y(.22),2.9,3.4,0x9b9282,S.stone,'bu');yield;
  // rear rooms and the later wing to the south, set back
  back(1.5,17.5,-13.6,3.4);for(const [u,s] of [[1.5,-1],[17.5,1]])g.poly([[u,b.bottom,-13.6],[u,b.bottom,-9.4],[u,y(4.9),-9.4],[u,y(3.4),-13.6]],[s,0,0],WHITE);g.poly([[1.2,y(3.3),-14],[17.8,y(3.3),-14],[17.8,y(5),-9.4],[1.2,y(5),-9.4]],[0,1,-.4],SLATE,S.slate);
  front(18.9,38.2,-5.8,3.6,6,[[.95,2.7]]);back(18.9,38.2,-19,3.6);end(38.2,1,-19,-5.8,3.6,7.2);end(18.9,-1,-19,-5.8,3.6,7.2);gable(18.9,38.2,-19,-5.8,3.6,7.2);g.world()
 };
 // The small park buildings beside it: stone walls under one slate roof.
 Landmarks.parkHut=function*(g,b){
  const v=b.rings[0].map(p=>new T3.Vector2(...p)),h=b.base+2.7,m=[b.cx,b.cz];g.world();
  for(const e of Rowhomes.edges(b.rings[0],b.fronts,[])){Rowhomes.put(g,e);g.face(0,e.w,b.bottom,h,0,0x8b867a,FINISH.rubble);if(e.w>2.4&&!g.lod){g.box(e.w/2-.5,e.w/2+.5,b.base,b.base+2.15,0,.05,0x2f4a3b)}}
  g.world();const out=v.map(p=>[p.x+(p.x-m[0])*.1,p.y+(p.y-m[1])*.1]);
  for(let i=0;i<out.length;i++){const p=out[i],q=out[(i+1)%out.length],n=[(p[0]+q[0])/2-m[0],2,(p[1]+q[1])/2-m[1]],s=t=>[m[0]+(t[0]-m[0])*.12,h+1.5,m[1]+(t[1]-m[1])*.5];g.poly([[p[0],h-.1,p[1]],[q[0],h-.1,q[1]],s(q),s(p)],n,0x565a5c,FINISH.slate)}
  g.poly(out.map(t=>[m[0]+(t[0]-m[0])*.12,h+1.5,m[1]+(t[1]-m[1])*.5]),[0,1,0],0x565a5c,FINISH.slate)
 };
 Object.assign(Landmarks.BY_ID,{11640:'valleyGreen',11603:'parkHut',11680:'parkHut',11685:'parkHut'})
}
