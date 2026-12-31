/* The Wissahickon's landmarks: Teedyuscung on Council Rock, Toleration on Mom
   Rinker's Rock and Gorgas Cave, set where OpenStreetMap has them. Their shapes
   come from map/parks/landmarks.bin (raw/parks/landmarks.py). js/wild-places.js
   asks for each when it builds the tile. The rocks are walked on by their own
   height grid, and the cave is a real tunnel: the land's mesh is opened inside.
   Loaded after wild.js. */
'use strict';
const WildLandmarks=(()=>{
 const ROCKS={council:'Teedyuscung',rinker:'Toleration Statue',gorgas:'Gorgas Cave'},S=FINISH,on=typeof Wild!=='undefined'&&typeof WildPlaces!=='undefined'&&typeof Parks!=='undefined';
 const LIME=0xd8d2c2,AGED=0xc2baa9,GRANITE=0x97948c,SCHIST=[0x7c7365,0x6b665c,0x86796a,0x5f5d57];
 let D=null;
 const load=Parks.load;
 if(on)Parks.load=async()=>{
  try{const r=await fetch('map/parks/landmarks.bin');if(!r.ok)throw Error('Missing landmarks');D=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json()}catch(e){console.error(e)}
  return load()
 };
 const ground=(x,z)=>Rebuild.surface(x,z);
 /* a stored shape, set down at (x,y,z) with its own x and z along e and f */
 function shape(g,m,x,y,z,e,f,paint){
  const n=m.p.length/3,P=new Float32Array(m.p.length),I=new Int32Array(m.i.length);
  for(let i=0;i<n;i++){const a=m.p[i*3]/m.k,b=m.p[i*3+1]/m.k,c=m.p[i*3+2]/m.k;P[i*3]=x+a*e[0]+c*f[0];P[i*3+1]=y+b;P[i*3+2]=z+a*e[1]+c*f[1]}
  for(let i=0,k=0;i<m.i.length;i++)I[i]=k+=m.i[i];
  // turning x and z may mirror the shape, so the winding follows the frame
  const flip=e[0]*f[1]-e[1]*f[0]<0,base=g.p.length/3;
  if(m.n){
   for(let i=0;i<n;i++){const a=m.n[i*3]/100,b=m.n[i*3+1]/100,c=m.n[i*3+2]/100,t=paint(P[i*3+1]-y,b,i);g.p.push(P[i*3],P[i*3+1],P[i*3+2]);g.n.push(a*e[0]+c*f[0],b,a*e[1]+c*f[1]);g.c.push(t.r,t.g,t.b);g.s.push(S.plain,P[i*3],P[i*3+1])}
   for(let i=0;i<I.length;i+=3)flip?g.i.push(base+I[i],base+I[i+2],base+I[i+1]):g.i.push(base+I[i],base+I[i+1],base+I[i+2]);
   return
  }
  // stone is faceted: every face has its own corners
  for(let i=0;i<I.length;i+=3){
   const q=[I[i],flip?I[i+2]:I[i+1],flip?I[i+1]:I[i+2]].map(k=>[P[k*3],P[k*3+1],P[k*3+2]]),[a,b,c]=q,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
   const N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...N)||1,k=g.p.length/3,t=paint((a[1]+b[1]+c[1])/3-y,N[1]/l,i,a);
   for(const p of q){g.p.push(...p);g.n.push(N[0]/l,N[1]/l,N[2]/l);g.c.push(t.r,t.g,t.b);g.s.push(S.plain,p[0],p[1])}
   g.i.push(k,k+1,k+2)
  }
 }
 const MOSS=C(0x59663a),stone=SCHIST.map(c=>C(c)),tint=new T3.Color();
 /* beds of schist, moss and leaves where it lies flat, darker under a ledge */
 const schist=(h,n,i,p)=>{tint.copy(stone[Math.floor(h*1.15+p[0]*.12+p[2]*.09+40)&3]).multiplyScalar(.82+.3*Parks.rnd(p[0]*9|0,p[2]*9|0,i));if(n>.72)tint.lerp(MOSS,.5*Parks.rnd(p[0]*1.3|0,p[2]*1.3|0,3)+.12);if(n<-.2)tint.multiplyScalar(.62);return tint};
 const pale=(col,wear)=>{const c=C(col);return (h,n,i)=>tint.copy(c).multiplyScalar((n<-.25?.74:.94+.08*n)-wear*Parks.rnd(i,h*7|0,2)*(n>.3?1:.4))};
 const rock=(g,m)=>shape(g,m,m.at[0],m.g,m.at[1],m.u,m.f,schist);

 /* ---------- standing on the rocks ---------- */
 function top(m,x,z){
  const [u0,v0,s,nu,nv]=m.grid,a=x-m.at[0],b=z-m.at[1],u=(a*m.u[0]+b*m.u[1]-u0)/s,v=(a*m.f[0]+b*m.f[1]-v0)/s,i=Math.floor(u),j=Math.floor(v);
  if(i<0||j<0||i>=nu-1||j>=nv-1)return null;
  const p=u-i,q=v-j;let t=0,w=0;for(const [k,l,r] of [[i,j,(1-p)*(1-q)],[i+1,j,p*(1-q)],[i,j+1,(1-p)*q],[i+1,j+1,p*q]]){const h=m.h[k*nv+l];if(h>-9000){t+=h/100*r;w+=r}}
  return w<.5?null:m.g+t/w
 }
 const CAVE={half:.62,deep:5.7,high:1.95};
 const inCave=(x,z)=>{const m=D.gorgas,a=x-m.at[0],b=z-m.at[1];return [a*m.u[0]+b*m.u[1],a*m.f[0]+b*m.f[1]]};
 function floor(x,z,y){
  if(!D)return null;
  for(const k in ROCKS){
   const m=D[k];if(Math.abs(x-m.at[0])>13||Math.abs(z-m.at[1])>13)continue;
   if(k==='gorgas'&&y<m.g+2.2){const [u,v]=inCave(x,z);if(v<1&&v>-CAVE.deep&&Math.abs(u)<CAVE.half)return lerp(ground(x,z),m.g+.02,clamp((1-v)/1.2))}
   const h=top(m,x,z);if(h!==null&&h>ground(x,z)+.04)return h
  }
  return null
 }
 if(on){
  const under=Wild.floor;Wild.floor=(x,z,y,exact)=>{const h=floor(x,z,y);if(h===null)return under(x,z,y,exact);const t=under(x,z,y,exact);return t!==null&&t>h&&!(h<ground(x,z)-.1)?t:h};
  if(typeof Stations!=='undefined'&&typeof Rails!=='undefined'){
   // The survey's land runs through the tunnel as a slope: it is opened there, below the roof.
   const holes=Stations.holes;let H;
   Stations.holes=t=>{
    const L=holes(t);if(!D||t.i!==Math.floor(D.gorgas.at[0]/128)||t.j!==Math.floor(D.gorgas.at[1]/128))return L;
    const m=D.gorgas;H??=Rails.quadHole([[-1.05,-6.5],[1.05,-6.5],[1.05,.15],[-1.05,.15]].map(([u,v])=>[m.at[0]+u*m.u[0]+v*m.f[0],m.at[1]+u*m.u[1]+v*m.f[1]]),m.g-.2,m.g+2.3);return L.concat(H)
   }
  }
 }

 /* ---------- what stands there ---------- */
 const MARKS={
  Teedyuscung(c,g,x,z){
   const m=D?.council;if(!m)return;rock(g,m);
   // 15 ft with its stone, looking out over the creek
   const y=(top(m,x,z)??ground(x,z))-.22,f=m.f,e=[f[1],-f[0]];shape(g,D.teedyuscung,x,y,z,e,f,pale(LIME,.16));
   c.solid.push([x+f[0]*.3,z+f[1]*.3,1.15,1.35,Math.atan2(f[0],f[1]),4.4,y])
  },
  'Toleration Statue'(c,g,x,z){
   const m=D?.rinker;if(!m)return;rock(g,m);
   const y=(top(m,x,z)??ground(x,z))-.12,f=m.f,e=[f[1],-f[0]];g.frame(x,z,e[0],e[1],f[0],f[1]);
   // a block 4 ft 3 in high under the 9 ft 6 in figure
   g.box(-.86,.86,y-.7,y+.2,-.8,.8,GRANITE,S.stone,'u');g.hip(-.74,.74,-.72,.72,[[0,y+.2],[.02,y+.46],[.07,y+.5],[.07,y+1.12],[.2,y+1.28],[.22,y+1.4]],AGED,S.plain,AGED);
   letters(g,'TOLERATION',.66,y+.78,.15);
   g.world();shape(g,D.toleration,x,y+1.4,z,e,f,pale(AGED,.12));c.solid.push([x,z,.88,.82,Math.atan2(f[0],f[1]),4.3,y])
  },
  'Gorgas Cave'(c,g){
   const m=D?.gorgas;if(!m)return;rock(g,m);
   // the tunnel's walls and end, as high as its roof only
   const y=m.g,at=(u,v)=>[m.at[0]+u*m.u[0]+v*m.f[0],m.at[1]+u*m.u[1]+v*m.f[1]],a=Math.atan2(m.f[0],m.f[1]);
   for(const s of [-1,1])c.solid.push([...at(s*1.5,-2.9),.62,2.9,a,CAVE.high,y]);c.solid.push([...at(0,-6.4),1.6,.45,a,CAVE.high,y]);
   g.frame(m.at[0],m.at[1],m.u[0],m.u[1],m.f[0],m.f[1]);g.poly([[-1.2,y+.01,-6.4],[1.2,y+.01,-6.4],[1.2,y+.01,.2],[-1.2,y+.01,.2]],[0,1,0],0x5d5344);g.world()
  }
 };
 /* capitals cut from short strokes, on a three by five grid */
 const STROKES={T:[[0,4,2,4],[1,0,1,4]],O:[[0,0,0,4],[2,0,2,4],[0,0,2,0],[0,4,2,4]],L:[[0,0,0,4],[0,0,2,0]],E:[[0,0,0,4],[0,0,2,0],[0,2,1.6,2],[0,4,2,4]],R:[[0,0,0,4],[0,4,2,4],[2,2,2,4],[0,2,2,2],[1,2,2,0]],A:[[0,0,1,4],[1,4,2,0],[.5,1.6,1.5,1.6]],I:[[1,0,1,4]],N:[[0,0,0,4],[0,4,2,0],[2,0,2,4]]};
 function letters(g,text,d,y,h){
  if(g.lod)return;const k=h/4,w=k*2+k*1.3,x0=-text.length*w/2+k*.65,r=k*.28;
  [...text].forEach((c,i)=>{for(const [a,b,u,v] of STROKES[c]||[]){const X=x0+i*w,l=Math.hypot(u-a,v-b)||1,p=-(v-b)/l*r,q=(u-a)/l*r;const P=(a,b,s)=>[X+a*k+p*s,y+b*k+q*s,d];g.poly([P(a,b,-1),P(u,v,-1),P(u,v,1),P(a,b,1)],[0,0,1],0x6f6d66)}})
 }
 if(on)Object.assign(WildPlaces.MARKS,MARKS);
 return {MARKS,floor,top,get data(){return D}}
})();
