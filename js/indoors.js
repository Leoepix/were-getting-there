/* indoors.js: real buildings you can go into on the 1:1 map. A fade at the door, then a
   room at its real size (side-room.js puts the city away meanwhile). Each building is one
   call, and gets its sign on the sidewalk, its line in the quest list, its saved task and
   its buttons in dev mode from it. See docs/interiors.md.

   Indoors.add(id, {
     n, hood, hi, aim        name, neighborhood, a line for the list, the task ("find the <b>...</b>.")
     ll:[lat,lon]            the free sidewalk nearest to there, or at:[x,z] in map metres,
                             or wall:'N' with an ll inside the building: outside that wall of it
                             or door:{x,z,a}: exactly there, a is the way the sign faces, out to the street
     doors:[{n, ll|at|door, in:[x,z,yaw,y]}]   more ways in. B.exit(x, z, text, 1) leaves by the first of them
     start:[x,z,yaw]         where you stand when you come in
     sky, hue, hue2          how bright (1.5 is a normal room), colour of the light from above and below
     shine                   true: the floor at height 0 mirrors the room (only on High and up)
     style                   the music; hush:true for none
     build(B)                the room. The door is at z = 0 and the building runs to -z
     tick(dt), in(), out(), xp })
   What is left out comes from the first game's INN[id].

   B is a Hall: everything Rooms (inside85.js) has, and
     B.tex(kind)             a GB whose boxes wear a real surface (SURF below), tinted by their colour
     o.tex / floor(.., kind) the same for wall, wallx, wallz, ceil and floor
     B.arcade, B.window, B.coffers, B.label   arches, tall windows, a panelled ceiling, and signs that
                           cost one draw together
     B.light(x,y,z,k,colour) as many as you like. Light is worked out once, for every corner of
                             everything built, and evened out to `sky`, so k only matters against the others
     B.part(fn)              fn(g) draws into a mesh of its own, lit the same: for things that move or vanish */
'use strict';
const Indoors=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,list=[],by={},TARGET=1.3,XP=150,FULL=20;let cur=null,hall=null;
 Quests.KIND.place=['Go inside','#7fe3c4'];
 /* ---- surfaces ---- [metres one picture covers, roughness, how much it mirrors, draw(g, px)] */
 const PX=512,rng=n=>new RNG(n),wrap=(g,f)=>{for(const x of[-PX,0,PX])for(const y of[-PX,0,PX]){g.save();g.translate(x,y);f();g.restore()}};
 const base=(g,c)=>{g.fillStyle=c;g.fillRect(0,0,PX,PX)};
 const specks=(g,R,n,a,b,cols)=>{for(let i=0;i<n;i++){const x=R.r(0,PX),y=R.r(0,PX),r=R.r(a,b);g.fillStyle=R.pick(cols);g.beginPath();g.ellipse(x,y,r,r*R.r(.5,1),R.r(0,3),0,TAU);g.fill()}};
 const clouds=(g,R,n,a,cols)=>{const l=[];for(let i=0;i<n;i++)l.push([R.r(0,PX),R.r(0,PX),R.r(30,120),R.pick(cols)]);wrap(g,()=>{for(const [x,y,r,c] of l){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c+a);q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}})};
 const SURF={
  marble:[2.4,.28,1,g=>{const R=rng(5);base(g,'#e9e6df');clouds(g,R,26,'55',['#c9c4ba','#f6f3ec','#d8d2c6']);const v=[];for(let i=0;i<15;i++){let x=R.r(0,PX),y=R.r(0,PX),a=R.r(.5,1.1);const q=[[x,y]];for(let k=0;k<14;k++){a+=R.r(-.35,.35);x+=Math.cos(a)*22;y+=Math.sin(a)*22;q.push([x,y])}v.push([q,R.r(.5,2.2),R.r(.12,.4)])}wrap(g,()=>{for(const [q,w,a] of v){g.strokeStyle=`rgba(96,92,88,${a})`;g.lineWidth=w;g.beginPath();q.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}});g.fillStyle='rgba(70,64,56,.5)';for(const k of[0,PX/2]){g.fillRect(k,0,1.5,PX);g.fillRect(0,k,PX,1.5)}}],
  travertine:[3.2,.55,.25,g=>{const R=rng(9);base(g,'#ddd0b4');for(let i=0;i<240;i++){g.fillStyle=R.pick(['#c9b68f','#eee3cb','#bba67c','#e5d8bc'])+'44';const y=R.r(0,PX),h=R.r(1,9),x=R.r(-PX,PX);g.fillRect(x,y,R.r(80,PX),h);g.fillRect(x+PX,y,R.r(80,PX),h)}for(let i=0;i<420;i++){g.fillStyle='rgba(104,84,54,.4)';g.fillRect(R.r(0,PX),R.r(0,PX),R.r(2,11),R.r(1,2.4))}g.fillStyle='rgba(84,70,46,.5)';for(let j=0;j<4;j++){g.fillRect(0,j*PX/4,PX,1.6);g.fillRect((j%2?PX/2:0),j*PX/4,1.6,PX/4)}}],
  terrazzo:[1.6,.3,.8,g=>{const R=rng(13);base(g,'#d6d0c4');specks(g,R,2600,.8,3.4,['#a49a8a','#f4f0e6','#8a7f70','#c2b49c','#6e6a66']);g.fillStyle='rgba(150,120,60,.7)';g.fillRect(0,0,PX,2);g.fillRect(0,0,2,PX)}],
  wood:[1.6,.5,.15,g=>{const R=rng(17);for(let i=0;i<8;i++){const w=PX/8,x=i*w,o=R.r(0,PX),c=R.pick(['#b48a5e','#a87c50','#bd9468','#9c7148','#b08456']);g.fillStyle=c;g.fillRect(x,0,w,PX);for(let k=0;k<26;k++){g.fillStyle=R.pick(['#7a5330','#d0a878','#8a6038'])+'30';g.fillRect(x+R.r(0,w-3),0,R.r(.6,3),PX)}g.fillStyle='rgba(50,30,14,.7)';g.fillRect(x,0,1.6,PX);g.fillRect(x,o,w,1.8);if(R.f()<.5){g.strokeStyle='rgba(80,48,22,.35)';g.lineWidth=1.4;for(let k=1;k<4;k++){g.beginPath();g.ellipse(x+w/2,(o+200)%PX,k*5,k*11,0,0,TAU);g.stroke()}}}}],
  herringbone:[1.44,.42,.3,g=>{const R=rng(19),n=6,u=PX/n/2;base(g,'#9c7148');/* blocks of 1 x 4 units, stepping down */for(let j=-4;j<2*n+4;j++)for(let i=-4;i<2*n+4;i++){const m=((i-j)%8+8)%8;if(m!==0&&m!==4)continue;const c=['#b08456','#a07448','#bb9166','#94693f'][((i*7+j*3)%4+4)%4],[x,y,w,h]=m===0?[i*u,j*u,u*4,u]:[i*u,j*u,u,u*4];for(const a of[-PX,0,PX])for(const b of[-PX,0,PX]){if(x+a>PX||y+b>PX||x+a+w<0||y+b+h<0)continue;g.fillStyle=c;g.fillRect(x+a,y+b,w,h);g.strokeStyle='rgba(52,32,16,.65)';g.lineWidth=1.3;g.strokeRect(x+a,y+b,w,h)}}for(let i=0;i<300;i++){g.fillStyle='rgba(70,42,20,.12)';g.fillRect(R.r(0,PX),R.r(0,PX),R.r(4,40),1)}}],
  plaster:[3.4,.92,0,g=>{const R=rng(23);base(g,'#e6e2d8');clouds(g,R,40,'40',['#d2ccbe','#f6f3ea','#dcd6c8']);specks(g,R,900,.4,1.2,['rgba(150,142,126,.25)'])}],
  brick:[1.6,.9,0,g=>{const R=rng(29),r=24,h=PX/r;base(g,'#a59a8a');for(let j=0;j<r;j++)for(let i=-1;i<8;i++){const w=PX/8,x=i*w+(j%2?w/2:0),c=R.pick(['#9a5540','#8c4a38','#a8614a','#934f3e','#7e4335']);if(i===7&&j%2)continue;g.fillStyle=c;g.fillRect(x+1.5,j*h+1.5,w-3,h-3);if(i===-1)g.fillRect(x+PX+1.5,j*h+1.5,w-3,h-3)}for(let i=0;i<1600;i++){g.fillStyle=R.pick(['rgba(40,20,14,.2)','rgba(240,210,190,.14)']);g.fillRect(R.r(0,PX),R.r(0,PX),R.r(1,4),R.r(1,3))}}],
  carpet:[1.2,1,0,g=>{const R=rng(31);base(g,'#c4c0ba');for(let i=0;i<9000;i++){g.fillStyle=R.pick(['#a39e96','#dedad4','#b2ada5','#8f8a82'])+'66';g.fillRect(R.r(0,PX),R.r(0,PX),2,R.r(2,5))}}],
  tile:[.9,.22,.5,g=>{const R=rng(37),n=6,w=PX/n;base(g,'#a8a49a');for(let i=0;i<n;i++)for(let j=0;j<n;j++){const k=230+R.r(-9,9)|0;g.fillStyle=`rgb(${k},${k-2},${k-8})`;g.fillRect(i*w+2,j*w+2,w-4,w-4);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(i*w+4,j*w+4,w-10,3)}}],
  stone:[3.2,.85,0,g=>{const R=rng(41);for(let j=0;j<4;j++)for(let i=0;i<3;i++){const w=PX/3,h=PX/4,x=i*w+(j%2?w/2:0),k=R.r(.9,1.06);for(const a of[0,-PX]){g.fillStyle=`rgb(${200*k|0},${193*k|0},${178*k|0})`;g.fillRect(x+a,j*h,w,h);g.strokeStyle='rgba(70,62,50,.55)';g.lineWidth=2.4;g.strokeRect(x+a,j*h,w,h)}}for(let i=0;i<5200;i++){g.fillStyle=R.pick(['rgba(90,80,64,.16)','rgba(255,250,238,.16)']);g.fillRect(R.r(0,PX),R.r(0,PX),R.r(1,4),R.r(1,3))}}],
  concrete:[3,.8,.2,g=>{const R=rng(43);base(g,'#bdb9b1');clouds(g,R,40,'50',['#a39f97','#d0ccc4','#aeaaa2']);specks(g,R,1400,.5,1.6,['rgba(80,76,70,.35)','rgba(240,236,228,.3)'])}]
 };
 const mats={};
 /* One material for each surface. '' is plain paint and wood, as all kit models are. */
 function surface(kind){
  if(mats[kind])return mats[kind];const s=SURF[kind]||[1,.72,0];let map=null,gain=1;
  if(SURF[kind]){
   map=canvasTex(PX,PX,s[3],{repeat:true});map.anisotropy=8;
   const d=map.image.getContext('2d').getImageData(0,0,PX,PX).data;let t=0;for(let i=0;i<d.length;i+=64)t+=((d[i]+d[i+1]+d[i+2])/765)**2.2;gain=Math.min(2.2,.92/(t/(d.length/64)))
  }
  const m=new T3.MeshStandardMaterial({vertexColors:true,roughness:s[1],metalness:0,side:T3.DoubleSide,envMapIntensity:.4});
  m.userData.g8='room';m.customProgramCacheKey=()=>'hall'+(map?s[2]>0?2:1:0);
  m.onBeforeCompile=o=>{
   Gfx.bind(o);Object.assign(o.uniforms,{uNight:U.night,hMap:{value:map},hK:{value:new T3.Vector3(1/s[0],gain,s[2])}});
   o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nattribute float glow;attribute vec3 bake;varying float vGlow;varying vec3 vBake,vP9,vN9,vW9;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=glow;vBake=bake;vP9=position;vN9=normal;vW9=(modelMatrix*vec4(position,1.)).xyz;');
   o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nvarying float vGlow;varying vec3 vBake,vP9,vN9,vW9;uniform float uNight;uniform sampler2D hMap;uniform vec3 hK;')
    .replace('#include <normal_pars_fragment>','#include <normal_pars_fragment>\n'+Gfx.HEAD)
    .replace('#include <color_fragment>','#include <color_fragment>'+(map?'\n{vec3 a=abs(vN9);vec2 u=(a.y>.6?vP9.xz:a.x>a.z?vP9.zy:vP9.xy)*hK.x;diffuseColor.rgb*=texture2D(hMap,u).rgb*hK.y;}':'')+'\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.8);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat gg=vGlow>=0.?vGlow:-vGlow*uNight;totalEmissiveRadiance+=vColor*gg;'+(s[2]?'if(uReflA>.01&&vN9.y>.8&&abs(vW9.y-uReflY)<.25){float fr=.05+.6*pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);totalEmissiveRadiance+=d8r(vW9,vec2(0.))*fr*uReflA*hK.z;}':''))
    // Its light is in the corners already: no lamps and no sun.
    .replace('#include <lights_fragment_begin>',T3.ShaderChunk.lights_fragment_begin.replace(/NUM_(POINT|SPOT|DIR|HEMI)_LIGHTS/g,'0')+'\n#if defined(RE_IndirectDiffuse)\nirradiance=vBake;\n#endif\n')
  };
  return mats[kind]=m
 }
 /* ---- geometry: no edge longer than `cell`, so light can change along a wall ---- */
 function split(q,cell){
  const {p,n,c,g}=q,out=[],mid=new Map(),L=cell*cell,st=[];
  const half=(a,b)=>{const k=a<b?a*4194304+b:b*4194304+a;let m=mid.get(k);if(m===undefined){m=p.length/3;for(const A of[p,n,c])A.push((A[a*3]+A[b*3])/2,(A[a*3+1]+A[b*3+1])/2,(A[a*3+2]+A[b*3+2])/2);g.push((g[a]+g[b])/2);mid.set(k,m)}return m};
  const len=(a,b)=>(p[a*3]-p[b*3])**2+(p[a*3+1]-p[b*3+1])**2+(p[a*3+2]-p[b*3+2])**2;
  for(let i=0;i<q.i.length;i+=3){st.push(q.i[i],q.i[i+1],q.i[i+2]);while(st.length){const C_=st.pop(),B_=st.pop(),A_=st.pop(),x=len(A_,B_),y=len(B_,C_),z=len(C_,A_),m=Math.max(x,y,z);if(m<=L){out.push(A_,B_,C_);continue}if(m===x){const h=half(A_,B_);st.push(A_,h,C_,h,B_,C_)}else if(m===y){const h=half(B_,C_);st.push(A_,B_,h,A_,h,C_)}else{const h=half(C_,A_);st.push(A_,B_,h,h,B_,C_)}}}
  q.i=out;return q
 }
 /* ---- light ---- */
 const GR=.5;
 class Lamps{
  constructor(H){
   this.L=H.I.L.map(l=>{const c=C(l[4]||H.d.hue||'#ffe9cc');return{x:l[0],y:l[1],z:l[2],k:l[3]||40,r:c.r,g:c.g,b:c.b,R:l[5]||Math.max(9,Math.min(34,Math.sqrt(l[3]||40)*3.4)),v:new Map()}});
   const A=this.near=new Map();for(const l of this.L)for(let i=Math.floor((l.x-l.R)/6);i<=(l.x+l.R)/6;i++)for(let j=Math.floor((l.z-l.R)/6);j<=(l.z+l.R)/6;j++){const k=i*4096+j;A.get(k)?.push(l)??A.set(k,[l])}
   // Walls that stop light, on a half-metre grid: how low and how high they reach.
   const W_=this.w=new Map();for(const o of H.I.box){if(o.low||o.lid||o.walker||Math.max(o.w,o.d)<.9)continue;const y0=o.y0??0,y1=o.y1??3;if(y1-y0<1.9)continue;const n=Math.ceil(o.w/.24),m=Math.ceil(o.d/.24);for(let i=-n;i<=n;i++)for(let j=-m;j<=m;j++){const u=o.w*i/n,v=o.d*j/m,k=this.key(o.x-IX+u*o.c+v*o.s,o.z-u*o.s+v*o.c),e=W_.get(k);if(e){e[0]=Math.min(e[0],y0);e[1]=Math.max(e[1],y1)}else W_.set(k,[y0,y1])}}
   this.F=H.I.fl.filter(f=>f.y1===undefined&&f.y>1.5&&(f.x1-f.x0)*(f.z1-f.z0)>8);this.scale=1;this.amb=.12;
   this.up=C(H.d.hue||'#fff2de').clone();this.dn=C(H.d.hue2||'#b8a68c').clone()
  }
  key(x,z){return Math.round(x/GR)*8192+Math.round(z/GR)}
  sees(l,x,y,z){
   for(const f of this.F)if((y-f.y)*(l.y-f.y)<0&&Math.abs(y-f.y)>.02){const t=(f.y-y)/(l.y-y),a=x+(l.x-x)*t,b=z+(l.z-z)*t;if(a>f.x0&&a<f.x1&&b>f.z0&&b<f.z1)return 0}
   const q=this.key(x,z)*16+Math.min(15,Math.floor(Math.max(0,y)/1.5));let s=l.v.get(q);if(s!==undefined)return s;
   x=Math.round(x/GR)*GR;z=Math.round(z/GR)*GR;y=Math.floor(Math.max(0,y)/1.5)*1.5+.75;
   const dx=l.x-x,dz=l.z-z,n=Math.ceil(Math.hypot(dx,dz)/.4);s=1;for(let i=1;i<n;i++){const t=i/n,e=this.w.get(this.key(x+dx*t,z+dz*t));if(!e)continue;const h=y+(l.y-y)*t;if(h>e[0]&&h<e[1]&&t*n*.4>.65){s=0;break}}
   l.v.set(q,s);return s
  }
  at(x,y,z,nx,ny,nz,o){
   let r=0,g=0,b=0;const px=x+nx*.6,pz=z+nz*.6,py=y+ny*.1;
   for(const l of this.near.get(Math.floor(x/6)*4096+Math.floor(z/6))||[]){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>l.R*l.R)continue;const d=Math.sqrt(d2)+.001,f=1-d2/(l.R*l.R),w=.3+.7*Math.max(0,(dx*nx+dy*ny+dz*nz)/d),e=l.k/Math.max(1.6,d*Math.sqrt(d))*f*f*w*(this.sees(l,px,py,pz)?1:.05);r+=e*l.r;g+=e*l.g;b+=e*l.b}
   const k=this.scale,u=.5+.5*ny,a=this.amb*(.75+.25*u);r=r*k+a*(this.dn.r+(this.up.r-this.dn.r)*u);g=g*k+a*(this.dn.g+(this.up.g-this.dn.g)*u);b=b*k+a*(this.dn.b+(this.up.b-this.dn.b)*u);
   // Right under a lamp is bright, not white.
   const m=Math.max(r,g,b),c=m>3?(3+(m-3)*.3)/m:1;o[0]=r*c;o[1]=g*c;o[2]=b*c;return o
  }
  /* The floor ends up as bright as the place asks for, however many lamps somebody hung. */
  level(sky){
   const o=[0,0,0],v=[];this.scale=1;this.amb=0;for(const f of hall.I.fl){if(f.y1!==undefined)continue;const n=Math.min(24,Math.ceil((f.x1-f.x0)/2)),m=Math.min(24,Math.ceil((f.z1-f.z0)/2)),w=(f.x1-f.x0)*(f.z1-f.z0)/n/m;for(let i=0;i<n;i++)for(let j=0;j<m;j++){this.at(f.x0+(i+.5)*(f.x1-f.x0)/n,f.y,f.z0+(j+.5)*(f.z1-f.z0)/m,0,1,0,o);v.push([(o[0]+o[1]+o[2])/3,w])}}
   const t=v.reduce((a,b)=>a+b[0]*b[1],0)/Math.max(1,v.reduce((a,b)=>a+b[1],0)),want=TARGET*sky/1.5;this.amb=want*.42;this.scale=t>.001?want*.86/t:1
  }
 }
 /* One flat face with its normal given, whichever way round its corners come. */
 function face(g,q,n,c,glow=0){
  const k=g.p.length/3,[a,b,d]=q,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],w=(u[1]*v[2]-u[2]*v[1])*n[0]+(u[2]*v[0]-u[0]*v[2])*n[1]+(u[0]*v[1]-u[1]*v[0])*n[2];c=C(c);
  for(const p of q){g.p.push(...p);g.n.push(...n);g.c.push(c.r,c.g,c.b);g.g.push(glow)}for(let i=2;i<q.length;i++)w>=0?g.i.push(k,k+i-1,k+i):g.i.push(k,k+i,k+i-1)
 }
 /* ---- the builder ---- */
 class Hall extends Rooms{
  constructor(I,G,d){super(I,G);this.d=d;this.cell=d.cell||1.25;this.T={};this.parts=[];this.words=[];this.day=1-clamp(U.night.value)}
  tex(k){if(!SURF[k])throw Error('no surface '+k);return this.T[k]??=new GB()}
  on(k,f){const g=this.g;if(k)this.g=this.tex(k);try{return f()}finally{this.g=g}}
  part(f,o={}){const g=new GB(),G=new T3.Group();f(g);this.parts.push([g,G,o.tex||'']);this.G.add(G);return G}
  wall(x0,z0,x1,z1,h,c,o={}){
   const y=o.y||0,cx=(x0+x1)/2,cz=(z0+z1)/2,w=Math.abs(x1-x0),d=Math.abs(z1-z0);this.on(o.tex,()=>this.g.bx(cx,y,cz,w,h,d,c));
   if(o.dado)this.on(o.dtex,()=>{this.g.bx(cx,y,cz,w+.06,o.dh||1.1,d+.06,o.dado)}),this.g.bx(cx,y+(o.dh||1.1),cz,w+.1,.07,d+.1,o.trim||'#efe6d2');
   if(o.base)this.g.bx(cx,y,cz,w+.09,.2,d+.09,o.base);if(o.crown)this.g.bx(cx,y+h-.24,cz,w+.24,.24,d+.24,o.crown);
   return this.hit(cx,cz,w/2,d/2,0,{y0:y,y1:y+h,...(o.low?{low:1}:{})})
  }
  run(ax,a0,a1,at,t,h,c,gaps,o){
   const y=o.y||0,X=ax==='x',box=(g,m,yy,w,hh,d,col)=>X?g.bx(m,yy,at,w,hh,d,col):g.bx(at,yy,m,d,hh,w,col);let a=a0;
   for(const [m,w,dh=2.6] of[...gaps,[a1+50,100]]){
    const b=Math.min(a1,m-w/2);if(b>a+.01)X?this.wall(a,at-t/2,b,at+t/2,h,c,o):this.wall(at-t/2,a,at+t/2,b,h,c,o);
    if(m-w/2<a1-.01){if(h>dh)this.on(o.tex,()=>box(this.g,m,y+dh,w,h-dh,t,c));const k=o.trim||'#e8dfc8';for(const e of[-1,1])box(this.g,m+e*(w/2-.06),y,.14,dh,t+.14,k);box(this.g,m,y+dh-.06,w+.2,.2,t+.16,k);if(h>dh)X?this.hit(m,at,w/2,t/2,0,{y0:y+dh,y1:y+h,lid:1}):this.hit(at,m,t/2,w/2,0,{y0:y+dh,y1:y+h,lid:1})}
    a=m+w/2
   }
  }
  wallx(x0,x1,z,t,h,c,gaps=[],o={}){this.run('x',x0,x1,z,t,h,c,gaps,o)}
  wallz(z0,z1,x,t,h,c,gaps=[],o={}){this.run('z',z0,z1,x,t,h,c,gaps,o)}
  floor(x0,z0,x1,z1,y,c,tile,th=.2){
   if(typeof tile!=='string')return super.floor(x0,z0,x1,z1,y,c,tile,th);
   this.I.fl.push({x0,x1,z0,z1,y});this.tex(tile).box((x0+x1)/2,y-th/2,(z0+z1)/2,x1-x0,th,z1-z0,c)
  }
  ceil(x0,z0,x1,z1,y,c,o={}){this.on(o.tex,()=>this.g.box((x0+x1)/2,y+.1,(z0+z1)/2,x1-x0,.2,z1-z0,c,o));this.hit((x0+x1)/2,(z0+z1)/2,Math.abs(x1-x0)/2,Math.abs(z1-z0)/2,0,{y0:y,y1:y+.3,lid:1})}
  stairs(...a){const o=typeof a[9]==='object'?a[9]:{};return this.on(o.tex,()=>super.stairs(...a))}
  /* A wall along x or z with round arches open to its foot: [[middle, width, height at the crown]]. `ring` is the colour of the moulding. */
  arcade(ax,a0,a1,at,t,y,h,list,c,o={}){
   const X=ax==='x',P=(u,v,d)=>X?[u,v,at+d]:[at+d,v,u],N=s=>X?[0,0,s]:[s,0,0],g=o.tex?this.tex(o.tex):this.g;let a=a0;const q={...o,y};
   for(const [m,w,top] of[...list,[a1+500,1,1]]){
    const b=Math.min(a1,m-w/2);if(b>a+.01)X?this.wall(a,at-t/2,b,at+t/2,h,c,q):this.wall(at-t/2,a,at+t/2,b,h,c,q);if(m-w/2>=a1)break;a=m+w/2;
    const R=w/2,sp=y+top-R,n=w>4?16:10,A=i=>[m-Math.cos(Math.PI*i/n)*R,sp+Math.sin(Math.PI*i/n)*R];
    for(let i=0;i<n;i++){
     const p=A(i),r=A(i+1),f=Math.PI*(i+.5)/n,nn=[Math.cos(f),-Math.sin(f)];
     for(const s of[-1,1]){face(g,[P(p[0],p[1],s*t/2),P(r[0],r[1],s*t/2),P(r[0],y+h,s*t/2),P(p[0],y+h,s*t/2)],N(s),c);
      if(o.ring){const e=(o.rw||.3)/R+1,O=v=>[m+(v[0]-m)*e,sp+(v[1]-sp)*e],d=s*(t/2+.07),u=O(p),v=O(r);face(this.g,[P(...p,d),P(...r,d),P(...v,d),P(...u,d)],N(s),o.ring);face(this.g,[P(...u,d),P(...v,d),P(...v,s*t/2),P(...u,s*t/2)],X?[-nn[0],-nn[1],0]:[0,-nn[1],-nn[0]],o.ring)}}
     face(g,[P(...p,-t/2),P(...p,t/2),P(...r,t/2),P(...r,-t/2)],X?[nn[0],nn[1],0]:[0,nn[1],nn[0]],o.soffit||c)
    }
   }
  }
  /* A tall window on a wall: daylight by day, dark by night. side 1 or -1 is the way it faces along the other axis */
  window(ax,m,at,side,w,y0,y1,o={}){
   const X=ax==='x',P=(u,v,d)=>X?[u,v,at+side*d]:[at+side*d,v,u],n=X?[0,0,side]:[side,0,0],g=this.g,k=this.day,c=o.glass||(k>.5?'#eaf1f3':'#20304a'),gl=.08+k*(o.glow??.5),R=o.round?w/2:0,sp=y1-R,col=o.c||'#6a5a40',bar=(u,v,uw,vh,d=.07)=>X?g.box(u,v,at+side*.05,uw,vh,d,col):g.box(at+side*.05,v,u,d,vh,uw,col);
   face(g,[P(m-w/2,y0,.03),P(m+w/2,y0,.03),P(m+w/2,sp,.03),P(m-w/2,sp,.03)],n,c,gl);if(R){const q=[];for(let i=0;i<=12;i++)q.push(P(m-Math.cos(Math.PI*i/12)*R,sp+Math.sin(Math.PI*i/12)*R,.03));face(g,q,n,c,gl)}
   const nu=o.nu||Math.max(2,Math.round(w/1)),nv=o.nv||Math.max(2,Math.round((sp-y0)/1.3)),b=o.bar||.07;for(let i=0;i<=nu;i++){const u=-w/2+w*i/nu,top=R?sp+Math.sqrt(Math.max(0,R*R-u*u)):sp;bar(m+u,(y0+top)/2,i%nu?b:b*2.2,top-y0)}for(let j=0;j<=nv;j++)bar(m,lerp(y0,sp,j/nv),w,j%nv?b:b*2.2);
   if(o.light!==0)this.light(...P(m,(y0+y1)/2,1.2),o.light||60*(.25+k),k>.5?'#f2f4f4':'#7f93b8',o.R)
  }
  /* A ceiling of square panels between beams */
  coffers(x0,z0,x1,z1,y,nx,nz,deep,beam,field,o={}){
   const w=(x1-x0)/nx,d=(z1-z0)/nz,b=o.b||Math.min(w,d)*.2,g=this.g,cx=(x0+x1)/2,cz=(z0+z1)/2;this.ceil(x0,z0,x1,z1,y,field);
   for(let i=0;i<=nx;i++)g.box(x0+i*w,y-deep/2,cz,b,deep,z1-z0,beam);for(let j=0;j<=nz;j++)g.box(cx,y-deep/2,z0+j*d,x1-x0,deep*.96,b,beam);
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*w,z=z0+(j+.5)*d;if(o.edge)for(const s of[-1,1]){g.box(x+s*(w/2-b/2-.08),y-deep*.55,z,.16,.16,d-b,o.edge);g.box(x,y-deep*.55,z+s*(d/2-b/2-.08),w-b,.16,.16,o.edge)}if(o.rose)g.box(x,y-.08,z,w*.3,.14,d*.3,o.rose,{ry:(i+j)%2?Math.PI/4:0})}
  }
  /* Like sign(), but all of a room's are one picture and one draw. both: readable from behind too */
  label(t,x,y,z,ry,w,h,o={}){this.words.push({t,x,y,z,ry,w,h,...o});if(o.both)this.words.push({t,x:x-Math.sin(ry)*(o.both===1?0:o.both),y,z:z-Math.cos(ry)*(o.both===1?0:o.both),ry:ry+Math.PI,w,h,...o})}
  letters(){
   const L=this.words,H=96,W0=2048,at=new Map();if(!L.length)return;let x=0,y=0;
   for(const l of L){l.k=l.t+(l.bg||'')+(l.ink||'')+Math.round(l.w/l.h*8);if(at.has(l.k))continue;const w=Math.min(1000,Math.round(H*l.w/l.h));if(x+w>W0){x=0;y+=H}at.set(l.k,[x,y,w,l]);x+=w}
   const HH=Math.max(H,2**Math.ceil(Math.log2(y+H))),tex=canvasTex(W0,HH,g=>{for(const [x,y,w,l] of at.values()){g.fillStyle=l.bg||'#1b2a24';g.fillRect(x,y,w,H);g.fillStyle=l.ink||'#f2e6c4';g.textAlign='center';g.textBaseline='middle';fitText(g,l.t,w-20,70,l.bold||700);g.fillText(l.t,x+w/2,y+H/2+4)}});
   const p=[],uv=[],ix=[],n=[],e=[];for(const l of L){const [x,y,w]=at.get(l.k),c=Math.cos(l.ry),s=Math.sin(l.ry),k=p.length/3;for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(l.x+a*l.w/2*c+s*.02,l.y+b*l.h/2,l.z-a*l.w/2*s+c*.02);n.push(s,0,c);uv.push((x+(a>0?w-1:1))/W0,1-(y+(b>0?1:H-1))/HH);const q=l.glow??.55;e.push(q,q,q)}ix.push(k,k+1,k+2,k,k+2,k+3)}
   const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(n,3));g.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));g.setAttribute('color',new T3.Float32BufferAttribute(e.map(v=>.3+v*.7),3));g.setIndex(ix);
   const m=new T3.MeshBasicMaterial({map:tex,vertexColors:true});m.userData.own=true;const q=new T3.Mesh(g,m);q.name='Hall signs';this.G.add(q)
  }
  light(x,y,z,k=40,c,R){this.I.L.push([x,y,z,k,c,R])}
  exit(x=0,z=-1,t='Walk out',n=0){this.use(x,z,2,t,()=>leave(typeof n==='number'?n:0),{out:1})}
  /* a pair of glazed doors in a wall, daylight behind them. ry: the way they face, into the room */
  doors(x,z,ry,w=2.4,h=3,o={}){
   const g=this.g,c=Math.cos(ry),s=Math.sin(ry),y=o.y||0,k=o.c||'#4a3524',at=(u,v)=>[x+u*c+v*s,z-u*s+v*c],b=(u,yy,v,ww,hh,d,col,q={})=>{const [X,Z]=at(u,v);g.box(X,y+yy,Z,ww,hh,d,col,{ry,...q})};
   b(0,h/2,-.02,w+.3,h+.15,.06,k);for(const e of[-1,1]){b(e*w/4,h*.5,.03,w/2-.24,h-.5,.03,'#e8f1f4',{glow:o.glow??.9});b(e*w/4,h*.36,.06,w/2-.1,.1,.06,k);for(const q of[-1,1])b(e*w/4+q*(w/4-.07),h/2,.06,.13,h-.06,.06,k);b(e*w/4,.16,.06,w/2-.06,.32,.06,k);b(e*w/4,h-.1,.06,w/2-.06,.2,.06,k);b(e*.13,1.1,.13,.035,.42,.05,'#c9a227')}
   if(o.sign!==0){const [X,Z]=at(0,.1);this.sign('EXIT',X,y+h+.34,Z,ry,.72,.24,{bg:'#f2efe6',ink:'#b3202a',glow:1})}
  }
  shell(x0,x1,z1,h,wall,o={}){
   const t=.4,dw=o.door||2.4,dh=o.dh_||3,q={...o};this.wallx(x0-t,x1+t,t/2,t,h,wall,[[0,dw,dh]],q);this.wall(x0-t,z1,x0,0,h,wall,q);this.wall(x1,z1,x1+t,0,h,wall,q);if(!o.open)this.wall(x0-t,z1-t,x1+t,z1,h,wall,q);
   this.hit(0,.5,dw/2+.2,.2,0,{y0:0,y1:dh+.2});this.doors(0,.3,Math.PI,dw,dh,{c:o.doorc});if(!o.noceil)this.ceil(x0,z1,x1,0,h,o.top||'#efe8d8',{tex:o.ttex||'plaster'});this.exit()
  }
  done(){
   // Kit models join the plain surface, with their own colours.
   const m=this.M.mesh(MAT.vc);if(m){const a=m.geometry.attributes,g=this.g,k=g.p.length/3,ix=m.geometry.index.array,add=(A,B)=>{for(let i=0;i<B.length;i++)A.push(B[i])};add(g.p,a.position.array);add(g.n,a.normal.array);add(g.c,a.color.array);add(g.g,a.glow.array);for(let i=0;i<ix.length;i++)g.i.push(ix[i]+k);m.geometry.dispose()}
   const Q=this.lamps=new Lamps(this);Q.level(this.d.sky||1.5);
   const put=(g,k,to)=>{if(!g.p.length)return;split(g,this.cell);const n=g.p.length/3,b=new Float32Array(n*3),o=[0,0,0];for(let i=0;i<n;i++){const j=i*3;Q.at(g.p[j],g.p[j+1],g.p[j+2],g.n[j],g.n[j+1],g.n[j+2],o);b[j]=o[0];b[j+1]=o[1];b[j+2]=o[2]}const geo=g.geo();geo.setAttribute('bake',new T3.BufferAttribute(b,3));const e=new T3.Mesh(geo,surface(k));e.name='Hall '+k;to.add(e)};
   put(this.g,'',this.G);for(const k in this.T)put(this.T[k],k,this.G);for(const [g,G,k] of this.parts)put(g,k,G);
   this.letters();if(this.d.shine)Gfx.mirror={y:IY}
  }
 }
 const make=Inn.make;Inn.make=function(id){
  if(!cur||cur.id!==id)return make.call(this,id);this.clear();const d=cur.d,G=this.G=new T3.Group();G.position.set(IX,IY,0);G.name='Indoors';hall=new Hall(this,G,d);d.build(hall);hall.done();W.group.add(G)
 };
 /* People, signs and whatever else moves get the light of where you stand. */
 const o3=[0,0,0];let lit=null;
 function glow(){
  const Q=hall?.lamps;if(!Q)return;Q.at(P.x-IX,P.y-IY+1.2,P.z,0,.45,0,o3);lit=lit?lit.map((v,i)=>damp(v,o3[i],5,.03)):[...o3];const m=Math.max(...lit,.05);
  W.hemi.intensity=m*.95;W.hemi.color.setRGB(lit[0]/m,lit[1]/m,lit[2]/m);W.hemi.groundColor.copy(W.hemi.color).multiplyScalar(.45);
  const a=W.pl[0],s=Math.sin(P.yaw+.7),c=Math.cos(P.yaw+.7);a.position.set(P.x+s*3.2,P.y+3.4,P.z+c*3.2);a.color.copy(W.hemi.color);a.intensity=m*5;a.distance=18;a.decay=1.4;W.pl[1].intensity=0
 }
 /* ---- in and out ---- */
 let ready=null;const kit=()=>ready??=(async()=>{for(const D of[MESHD,MESHD6,MESHD85])await unpackKit(D,k=>!KIT.m[k])})();
 /* The shops' furniture (s_*), for a place with stores:1. */
 const shopkit=async()=>{for(let i=0;i<400&&typeof Stores!=='undefined'&&!Stores.ready&&!KIT.m.s_counter;i++)await new Promise(r=>setTimeout(r,25))};
 const sig=id=>!!s85().inn[id]?.sig,key=(d,n)=>'in-'+d.id+(n?'-'+n:'');
 async function enter(id,n=0){
  const d=by[id];if(!d||cur)return false;if(!SideRoom.free()||Police.n){return SideRoom.enter({n:d.n})}
  await kit();if(d.stores)await shopkit();if(cur||!SideRoom.free())return false;const o=room(d,n);return SideRoom.enter(o)
 }
 /* At once, without a fade: dev mode and the check. */
 async function begin(id,n=0){await kit();if(by[id].stores)await shopkit();SideRoom.drop();SideRoom.begin(room(by[id],n))}
 function room(d,n){
  const at=n?d.doors[n-1].in:d.start,o={id:d.id,n:d.n,sub:d.hood,aim:d.aim,key:key(d,n),sky:d.sky,hue:d.hue,hue2:d.hue2,start:at,style:d.style,hush:d.hush,build:d.build,still:d.still,
   in(){
    cur.o=o;if(at[3])P.y=IY+at[3];const q=s85().inn[d.id],first=!q.n;q.n=(q.n||0)+1;if(first){Ride.earn(25,'First time in '+d.n);Skills.award(40);full()}d.in?.();Ride.store()
   },
   out(){d.out?.();cur=null;hall=null;lit=null;Gfx.mirror=null;for(const l of W.pl){l.intensity=0;l.distance=32;l.decay=1.5}},tick(dt){const q=Inn.esc.find(e=>Math.abs(P.x-IX-e.x)<.7&&P.z>Math.min(e.z0,e.z1)-.1&&P.z<Math.max(e.z0,e.z1)+.1);if(q)P.y=Inn.floor(P.x,P.z,P.y+.5);if(back&&!MiniHost.on&&(played-=dt)<0){const f=back;back=null;f()}d.tick?.(dt)},after:()=>{glow();d.after?.()},
   fall(){leave(0,'You sat down for a minute',()=>{S().hp=Hero.stat('health')*.6;UI.health(S().hp,Hero.stat('health'))})}};
  // Set before begin() builds it.
  const b=o.build;cur={id:d.id,d,o};o.build=b;return o
 }
 function leave(n=0,words='',then){if(!cur)return;cur.o.key=key(cur.d,n);SideRoom.leave(()=>{P.yaw+=Math.PI;then?.()},words)}
 const begin0=SideRoom.enter;SideRoom.enter=o=>{const ok=begin0(o);if(!ok&&cur?.o===o)cur=null;return ok};
 function full(){if(S().items.key85||list.length<FULL||!list.every(d=>s85().inn[d.id]?.n))return;S().items.key85=1;Ride.earn(1200,'Every building visited');UI.toast('A real key to the city','You’ve been inside all of them. Counters in there charge you half from now on.',7)}
 /* ---- what the rooms call ---- */
 const pay=Inn.sig;Inn.sig=function(what,say,n){const d=cur?.d,was=d&&sig(d.id);pay.call(this,what,say,n);if(d&&!was){Skills.award(d.xp||XP);if(S().track===key(d,0))S().track=null;Ride.store()}};
 Inn.menu=function(t,lead,L){
  const box=UI.card(`<h2>${esc(t)}</h2><p class="lead">${esc(lead)}</p><div class="list">${L.map((q,i)=>`<button data-i="${i}"><span>${esc(q[0])}<br><small>${esc(q[3]||'')}</small></span><em>${$n(this.price(q[1]))}</em></button>`).join('')}</div><div class="row"><button id="mx">That’s all</button></div>`);void box;
  $('mx').onclick=()=>UI.card(null);$('card').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const q=L[+b.dataset.i];if(!Ride.pay(this.price(q[1]),q[0]))return;if(q[2]){Game.heal(q[2]);S().stats.eat85=(S().stats.eat85||0)+1}Snd.play(q[2]?'eat':'coin');UI.card(null);if(q[4])q[4]();else UI.toast(q[0],q[3]||'',3);Ride.store()})
 };
 Inn.go=function(x,z,yaw,y=0){UI.fade(()=>{Object.assign(P,{x:IX+x,y:IY+y,z,yaw,pitch:0,vy:0,kx:0,kz:0});K.trail.length=0;for(const m of Mates.a)m.fresh=1},'',.25);Snd.play('open')};
 let played=0,back=null; /* SideGames keeps its own stars and doesn't call back: see tick() */
 /* A minigame in there. The room waits, and you stand where you stood. */
 Inn.play=function(g,name,cb){if(!cur)return;const o=cur.o,h=o.hush,end=s=>{o.hush=h;cb?.(s)};o.hush=true;if(typeof SideGames!=='undefined'&&SideGames.ids.includes(g)){played=1.5;back=()=>{o.hush=h;cb?.()};SideGames.play(g)}else Mini.run(g,name,end)};
 /* ---- the sign on the sidewalk ---- */
 function post(n){
  const G=new T3.Group(),g=new GB();for(const e of[-1,1]){g.cyl(e*.95,0,0,.07,2.5,'#2a3a34');g.sph(e*.95,2.62,0,.13,'#ffe6b0',{glow:3})}g.box(0,2.06,0,1.9,.9,.08,'#1f3a2c');for(const y of[1.6,2.52])g.box(0,y,0,1.9,.05,.1,'#c9a227');G.add(g.mesh(MAT.vc));
  const w=n.toUpperCase().split(' '),cut=w.length>1?w.reduce((b,_,i)=>{const m=Math.max(w.slice(0,i).join(' ').length,w.slice(i).join(' ').length);return i&&m<b[0]?[m,i]:b},[99,1])[1]:1;
  const p=panel(canvasTex(512,236,(c,W0,h)=>{c.fillStyle='#1f3a2c';c.fillRect(0,0,W0,h);c.fillStyle='#f2e2b0';c.textAlign='center';c.textBaseline='middle';[w.slice(0,cut).join(' '),w.slice(cut).join(' ')].forEach((s,i,A)=>{if(!s)return;let z=92;do c.font=`800 ${z}px ${FONT}`;while(c.measureText(s).width>W0-36&&(z-=3)>20);c.fillText(s,W0/2,A[1]?68+i*104:h/2)})}),1.8,.83,.7,{double:true});p.position.set(0,2.06,.046);G.add(p);const r=p.clone();r.position.z=-.046;r.rotation.y=Math.PI;G.add(r);return G
 }
 const exact=o=>q=>{const y=K.loaded(o.x,o.z)?Rebuild.surface(o.x,o.z):NaN;return Number.isFinite(y)?{x:o.x,y:o.y??y,z:o.z,a:o.a}:null};
 /* wall:'N': ll is inside the real building, and its sign stands outside that wall of it. */
 const WAY={S:-.16,E:Math.PI/2-.16,N:Math.PI-.16,W:-Math.PI/2-.16};
 const outside=(x,z,a)=>()=>{
  if(!K.loaded(x,z))return null;const s=Math.sin(a),c=Math.cos(a);let best=null;
  // The last way out within 110 m of the middle, as a building can have a court. Further along the wall if it meets the road there.
  // A porch counts as outside already, so a second look takes the first free spot even if ll isn't indoors.
  for(const loose of[0,1]){for(const k of[0,5,-5,10,-10,16,-16,24,-24,32,-32]){
   const X=x+c*k,Z=z-s*k;best=null;
   for(let d=0,was=false,at=0;d<110;d+=.5){const u=X+s*d,v=Z+c*d,y=Rebuild.surface(u,v);if(!Number.isFinite(y)||Walkways.road(u,v)){if(was||best)break;continue}if(Rebuild.indoors(u,v,y)){was=true;best=null;at=d;continue}if(best||!was&&!loose||was&&d-at<1)continue;const o=Rebuild.land(u,y+1,v);if(o&&Math.hypot(o.x-u,o.z-v)<.5&&!collide({x:o.x,y:o.y+.6,z:o.z},.7))best={x:o.x,y:o.y,z:o.z,a}}
   if(best)return best
  }}
  return null
 };
 function place(d,n){
  const o=n?d.doors[n-1]:d,[x,z]=o.door?[o.door.x,o.door.z]:o.at||CityScale.project(...o.ll);
  Quests.add({id:key(d,n),kind:'place',n:o.n||d.n,area:d.hood,say:d.hi,x,z,plain:1,act:'Go into '+d.n,over:()=>sig(d.id),hint:()=>sig(d.id)?'Done. Go in any time':n?'Another way in':(d.aim||'').replace(/<[^>]+>/g,'').replace(/^./,c=>c.toUpperCase()).replace(/\.$/,''),
   run:()=>enter(d.id,n),...(o.door?{find:exact(o.door)}:o.wall?{find:outside(x,z,WAY[o.wall])}:{}),build:()=>{kit();const G=(d.outside||post)(o.n||d.n);G.position.z-=.5;return{m:[G],cols:[]}}})
 }
 let up=false;
 function add(id,o){const was=INN[id]||{},d={start:[0,-3,0],...Object.fromEntries(['n','hood','hi','aim','ll','sky','hue','hue2','build'].map(k=>[k,was[k]]).filter(e=>e[1]!==undefined)),...o,id};if(typeof d.ll?.[2]==='object')d.ll=d.ll.slice(0,2);list.push(d);by[id]=d;if(up)open(d);return d}
 const open=d=>{for(let n=0;n<=(d.doors?.length||0);n++)place(d,n)};
 function init(){
  up=true;list.forEach(open);
  DevUI.add('you',function(){
   return this.h('Places to go inside',list.filter(d=>sig(d.id)).length+' of '+list.length+' tasks')+list.map(d=>this.seg([this.b(esc(d.n),()=>{this.close();SideRoom.drop();Quests.go(key(d,0))}),this.b('Go in',async()=>{this.close();SideRoom.drop();await Quests.go(key(d,0));begin(d.id)}),this.b('Task done',()=>{const q=s85().inn[d.id]??={n:0};q.sig=q.sig?0:1;this.draw?.()},sig(d.id))])).join('')
  })
 }
 Ride.FIELDS.s85=v=>{
  const o=JSON.parse(JSON.stringify(SAVE0_EXTRA.s85)),num=q=>Object.fromEntries(Object.entries(q&&typeof q==='object'?q:{}).filter(([,n])=>Number.isFinite(n)));
  for(const [k,q] of Object.entries(v?.inn&&typeof v.inn==='object'?v.inn:{}))if(q&&typeof q==='object')o.inn[k]={n:0,...num(q)};if(Array.isArray(v?.read))o.read=[...new Set(v.read)].filter(k=>typeof k==='string'&&k.length<60);o.day=num(v?.day);return o
 };
 return{face,init,add,enter,begin,leave,list,by,SURF,Hall,get on(){return cur},get hall(){return hall}}
})();
SideStories.parts.push(Indoors);
