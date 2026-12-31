/* Parks at real size: ground, paths, furniture and plants from map/parks/*.bin
   (raw/blender/park_pack.py, tree_pack.py, raw/parks/wissahickon.py).
   A park is built in slices when the player comes near and removed when they
   leave. Heights are always read from the terrain, never stored, so parks stay
   on the ground when the terrain pages change. Metres throughout. */
'use strict';
const Parks=(()=>{
 const T=T3;
 const FAR=620,GONE=760,THINGS=260,DETAIL=70;       // build a park, drop it, benches and walls, flowers
 const NEAR=46,MID=150;                     // full trees, light trees; past MID a wood is one canopy
 const BUDGET=3.5;                                  // milliseconds of building in one frame
 const on=typeof location==='undefined'||!new URLSearchParams(location.search).has('noparks');
 const col=new T.Color(),M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3();
 const eye={value:new T.Vector2(1e6,1e6)};
 const stats={trees:0,light:0,plants:0,built:0,ms:0,worst:0};
 let index,kinds,job=null,mats,last=[1e9,1e9],dirty=true,root;
 const parks=new Map(),woods=new Map();
 async function read(name){
  const r=await fetch('map/parks/'+name+'.bin');if(!r.ok)throw Error('Missing park '+name);
  return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json()
 }
 const rnd=(a,b,c=0)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c+11,1274126177);h=Math.imul(h^h>>>13,1103515245);return ((h^h>>>16)>>>0)/4294967296};
 const ground=(x,z)=>Rebuild.surface(x,z);

 /* ---------- materials ---------- */
 function leaves(map){
  const m=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.92,alphaTest:.42,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
   s.uniforms.uT=U.time;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;attribute float bark;attribute vec2 crown;attribute float lift;varying float vBark;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvBark=bark;\n#ifdef USE_INSTANCING\nif(bark<.5){float w=uT*1.2+instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;transformed.x+=sin(w+position.y*.3)*position.y*.007;transformed.z+=cos(w*.8+position.x)*position.y*.006;}\nif(lift>crown.y)transformed.y+=(lift-crown.y)*crown.x;\n#endif');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vBark;')
    .replace('#include <map_fragment>','if(vBark<.5){\n#include <map_fragment>\n}')
    // Both faces of a leaf card are lit by the shape of the crown.
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(vBark<.5)normal=normalize(vNormal);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(vBark<.5)totalEmissiveRadiance+=diffuseColor.rgb*.05;')
  };
  return m
 }
 /* the roof of a wood in the distance: open around the player, where real trees stand */
 function canopy(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
   s.uniforms.uEye=eye;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vP;uniform vec2 uEye;
vec2 ch(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float crown(vec2 p,out float id){vec2 c=floor(p);float d=9.;id=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 g=c+vec2(float(i),float(j)),o=ch(g);float e=length(g+.5+(o-.5)*.7-p);if(e<d){d=e;id=o.x;}}return d;}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
float cd=distance(vP.xz,uEye),ci;if(cd<${(MID-9).toFixed(1)}+8.*ch(floor(vP.xz*1.5)).x)discard;
float cr=crown(vP.xz/7.5,ci),cl=ch(floor(vP.xz*1.4)+floor(vP.y)).x;float fd=smoothstep(560.,200.,cd);
diffuseColor.rgb*=mix(.92,(1.18-.75*cr*cr)*(.84+.32*ci)*(.88+.24*cl),.35+.65*fd);`)
  };
  return m
 }
 /* running water and pools; the terrain below it is already level */
 function water(){
  const m=new T.MeshStandardMaterial({color:0x3f5c4c,roughness:.2,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});
  m.onBeforeCompile=s=>{
   s.uniforms.uT=U.time;s.uniforms.uSky=U.sky;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vP;uniform float uT;uniform vec3 uSky;
float wh(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*43758.5);return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);}
float wv(vec2 p){return wh(p*.9+vec2(uT*.25,uT*.6))+.5*wh(p*2.3-vec2(uT*.4,-uT*.7));}`)
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat wn=wv(vP.xz);diffuseColor.rgb*=.8+.28*wn;diffuseColor.rgb+=vec3(.05,.06,.055)*smoothstep(1.22,1.4,wn);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float e=.15,k=.35*exp(-length(vViewPosition)*.02);vec3 wN=normalize(vec3((wn-wv(vP.xz+vec2(e,0.)))*k,1.,(wn-wv(vP.xz+vec2(0.,e)))*k));normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=uSky*(.02+.34*f);}')
  };
  return m
 }

 /* ---------- plants ---------- */
 // crown: how far a point follows when the lowest leaves (second number) are lifted off a road; the top stays.
 function geometry(K,l){
  const d=K.lod[l],n=d.p.length/3,g=new T.BufferGeometry(),c=new Float32Array(n*3),b=new Float32Array(n),w=new Float32Array(n*2),L=C('#'+K.leaf),B=C('#'+K.bark);
  let low=1e9,top=0;for(let i=0;i<n;i++){const y=d.p[i*3+1]/500;top=Math.max(top,y);if(d.s[i])low=Math.min(low,y)}low=Math.max(0,low);
  for(let i=0;i<n;i++){
   const y=d.p[i*3+1]/500;w[i*2]=y<low||!d.s[i]&&y<top*.06?0:Math.min(1,(top-y)/(top-low));w[i*2+1]=low;
   const s=d.s[i]/200,q=s?L:B,k=s?1.36*s*s**.3:1;b[i]=s?0:1;
   c[i*3]=q.r*k;c[i*3+1]=q.g*k;c[i*3+2]=q.b*k
  }
  const a=(name,v,k,q)=>g.setAttribute(name,new T.BufferAttribute(Float32Array.from(v,x=>x/q),k));
  a('position',d.p,3,500);a('normal',d.n,3,100);a('uv',d.uv,2,1024);
  g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('bark',new T.BufferAttribute(b,1));g.setAttribute('crown',new T.BufferAttribute(w,2));g.setIndex(d.i);return g
 }
 /* a pool draws every copy of one model; it grows when it is full */
 function pool(geo,mat,shadow,name){
  let mesh,lift,n=0,cap=0;
  function grow(k){
   const old=mesh,was=lift;cap=Math.max(32,Math.ceil(k*1.4));mesh=new T.InstancedMesh(geo,mat,cap);mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=shadow;mesh.receiveShadow=true;
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);
   lift=new T.InstancedBufferAttribute(new Float32Array(cap),1);if(was)lift.array.set(was.array);geo.setAttribute('lift',lift);
   if(old){mesh.instanceMatrix.array.set(old.instanceMatrix.array);mesh.instanceColor.array.set(old.instanceColor.array);root.remove(old);old.dispose()}
   root.add(mesh)
  }
  return {start(){n=0},
   add(t){if(n>=cap)grow(n+1);t.m.toArray(mesh.instanceMatrix.array,n*16);mesh.instanceColor.array.set(t.tint,n*3);lift.array[n]=t.lift||0;n++},
   end(){if(!mesh)return;mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=lift.needsUpdate=true},
   get n(){return n},get tri(){return n*geo.index.count/3}}
 }
 const pools={};
 function plant(k,x,y,z,s,a,tall=1,vary=.16){
  const v=1-vary/2+vary*rnd(x*31|0,z*17|0,5),w=1-.07+.14*rnd(x*7|0,z*37|0,6);
  return {k,x,z,m:new T.Matrix4().compose(V.set(x,y,z),Q.setFromEuler(E.set(0,a,0)),S.set(s,s*tall,s)),tint:[v*w,v,v*(2-w)*.97]}
 }

 /* ---------- one park ---------- */
 const open=v=>{const o=new Int32Array(v.length);for(let i=0;i<v.length;i++)o[i]=v[i]+(i>2?o[i-3]:0);return o};
 function* mesh(D,lists,name,o={}){
  let n=0;const sets=[];
  for(const L of lists)for(const [c,v] of Object.entries(L||{}))if(!o.only||o.only(c)){const a=open(v);sets.push([c,a]);n+=a.length;yield}
  if(!n)return null;
  const P=new Float32Array(n),K=new Float32Array(n),G=new Float32Array(n/3);let k=0;
  for(const [c,a] of sets){
   col.set('#'+c);const glow=c==='fff3cf'?-2.6:0;
   for(let i=0;i<a.length;i+=3,k+=3){
    const x=D.at[0]+a[i]/100,z=D.at[1]+a[i+2]/100;
    P[k]=x;P[k+1]=ground(x,z)+a[i+1]/100;P[k+2]=z;K[k]=col.r;K[k+1]=col.g;K[k+2]=col.b;G[k/3]=glow;
    if(k%9000===0)yield
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(K,3));g.setAttribute('glow',new T.BufferAttribute(G,1));
  g.computeVertexNormals();yield;g.computeBoundingSphere();
  const m=new T.Mesh(g,o.mat||mats.solid);m.name=name;m.receiveShadow=true;m.castShadow=!!o.shadow;return m
 }
 /* small things in 40 m squares, so only the squares around the player are drawn */
 function* split(D,L){
  const cells=new Map();
  for(const [c,v] of Object.entries(L||{})){
   const a=open(v);
   for(let i=0;i<a.length;i+=9){
    const k=Math.floor(a[i]/4000)+'_'+Math.floor(a[i+2]/4000);let q=cells.get(k);if(!q)cells.set(k,q={x:(Math.floor(a[i]/4000)+.5)*40+D.at[0],z:(Math.floor(a[i+2]/4000)+.5)*40+D.at[1],L:{}});
    const o=q.L[c]??=[];for(let k=i;k<i+9;k++)o.push(a[k]);if(i%9000===0)yield
   }
  }
  for(const q of cells.values()){yield;for(const v of Object.values(q.L))for(let i=v.length-1;i>2;i--)v[i]-=v[i-3]}
  return [...cells.values()]
 }
 const WET='4f9fc0';
 function* raise(P){
  const D=P.data=P.data||(yield* wait(read(P.file)));
  const g=P.group=new T.Group();g.name=D.name;P.plants=[];P.cols=[];
  let m=yield* mesh(D,[D.ground],D.name+' ground',{mat:mats.flat});if(m)g.add(m);
  m=P.things=yield* mesh(D,[D.main],D.name,{shadow:true,only:c=>c!==WET});if(m)g.add(m);
  m=yield* mesh(D,[D.main],D.name+' water',{mat:mats.water,only:c=>c===WET});if(m)g.add(m);
  P.cells=yield* split(D,D.detail);yield;
  for(const [k,x,z,y,s,a] of D.plants||[]){const t=plant(k,x,ground(x,z)+y-.05,z,s,a);P.plants.push(t);if(k!=='bush')P.cols.push([x,z,.055*s*4+.06,.055*s*4+.06,0,5])}
  yield;
  for(const [x,z,w,d,a,h] of [...(D.col||[]),...P.cols])P.solid.push(solid(x,z,w,d,a,h));
  if(D.wild&&typeof Wild!=='undefined')yield* Wild.raise(P,D);
  W.city.add(g);P.ready=true;dirty=true
 }
 function solid(x,z,w,d,a,h){const y=ground(x,z),o=addCol(x,z,w,d,a,'park');o.y0=y-1;o.y1=y+h;return o}
 function* wait(p){let r,e,done=false;p.then(v=>{r=v;done=true},v=>{e=v;done=true});while(!done)yield 'wait';if(e)throw e;return r}
 function drop(P){
  if(P.group){W.city.remove(P.group);P.group.traverse(o=>o.geometry?.dispose())}
  for(const o of P.solid)rmCol(o);
  if(P.wild&&typeof Wild!=='undefined')Wild.drop();
  Object.assign(P,{group:null,ready:false,started:false,solid:[],plants:[],cells:null,woods:null,bands:null,streams:null});dirty=true
 }
 function place(p){
  const near={},mid={};stats.trees=stats.light=stats.plants=0;
  for(const q of Object.values(pools)){q[0].start();q[1].start()}
  const put=t=>{
   const d=Math.hypot(t.x-p.x,t.z-p.z),q=pools[t.k];
   if(t.k==='bush'||t.low){if(d<34)q[0].add(t);else if(d<(t.low?60:95))q[1].add(t);else return;stats.plants++}
   else if(d<NEAR){q[0].add(t);stats.trees++}else if(d<(t.wild?MID:FAR)){q[1].add(t);stats.light++}
  };
  for(const P of parks.values())if(P.ready)for(const t of P.plants)put(t);
  for(const w of woods.values())if(Math.hypot(Math.max(0,Math.abs(w.x-p.x)-64),Math.max(0,Math.abs(w.z-p.z)-64))<MID)for(const t of w.trees)put(t);
  for(const q of Object.values(pools)){q[0].end();q[1].end()}
 }
 function step(all){
  if(!job)return false;
  const t=performance.now();
  for(;;){
   let r;try{r=job.it.next()}catch(e){console.error('Park '+job.P.file,e);job.P.failed=true;job=null;return true}
   if(r.done){job=null;stats.built++;break}
   if(r.value==='wait'||!all&&performance.now()-t>BUDGET)break
  }
  const ms=performance.now()-t;stats.ms+=ms;stats.worst=Math.max(stats.worst,ms);return true
 }
 const away=(P,p)=>P.box?Math.hypot(Math.max(P.box[0]-p.x,0,p.x-P.box[2]),Math.max(P.box[1]-p.z,0,p.z-P.box[3])):Math.max(0,Math.hypot(P.at[0]-p.x,P.at[1]-p.z)-P.r);
 const landed=P=>{if(P.wild)return true;const b=P.box||[P.at[0]-P.r,P.at[1]-P.r,P.at[0]+P.r,P.at[1]+P.r];for(const x of [b[0],(b[0]+b[2])/2,b[2]])for(const z of [b[1],(b[1]+b[3])/2,b[3]])if(!Survey.at(x,z))return false;return true};
 function update(p,all){
  if(!on||!kinds)return;
  eye.value.set(p.x,p.z);
  for(const P of parks.values()){
   const d=away(P,p);
   if(P.started&&d>GONE){if(job?.P===P)job=null;drop(P)}
   else if(!P.started&&!P.failed&&!job&&d<FAR&&landed(P)){P.started=true;job={P,it:raise(P)}}
   if(!P.ready)continue;
   if(P.things)P.things.visible=d<THINGS;
   if(P.cells)for(const c of P.cells){
    const e=Math.hypot(Math.max(0,Math.abs(c.x-p.x)-20),Math.max(0,Math.abs(c.z-p.z)-20));
    if(e<DETAIL&&!c.mesh&&!job)job={P,it:(function*(){c.mesh=yield* mesh(P.data,[c.L],P.data.name+' flowers');if(P.group&&c.mesh)P.group.add(c.mesh)})()};
    else if(c.mesh)c.mesh.visible=e<DETAIL+8
   }
   if(P.wild)Wild.update(P,p,all)
  }
  step(all);
  if(dirty||Math.hypot(p.x-last[0],p.z-last[1])>2.5){dirty=false;last=[p.x,p.z];place(p)}
 }
 async function init(){if(on)index=await fetch('map/parks/index.json').then(r=>r.json())}
 async function load(){
  if(!on)return;
  root=new T.Group();root.name='Plants';W.scene.add(root);
  const list=index,[trees,map]=await Promise.all([read('trees'),new T.TextureLoader().loadAsync('map/parks/leaves.png')]);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  mats={leaf:leaves(map),canopy:canopy(),water:water(),solid:MAT.vc,flat:makeVC({polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-22,roughness:.95})};
  for(const [k,K] of Object.entries(trees))pools[k]=[0,1].map(l=>pool(geometry(K,l),mats.leaf,k!=='bush'&&!l,'Tree '+k));
  for(const P of list)parks.set(P.file,{...P,solid:[],plants:[]});
  kinds=trees
 }
 /* build everything around a point at once: for tests and pictures */
 async function settle(p){
  for(let k=0;k<900;k++){update(p,true);if(!job&&k>12&&[...parks.values()].every(P=>P.ready||P.failed||away(P,p)>FAR)&&(typeof Wild==='undefined'||!Wild.busy()))break;await new Promise(r=>setTimeout(r,k<40?4:0))}
  dirty=true;update(p,true)
 }
 /* The city's street file lists trails as streets and draws creeks over their
    banks. Inside a park that draws its own, both are left out. */
 function claim(id,t){
  if(!on)return;const j=((+id+2048)%4096+4096)%4096-2048,i=(+id-j)/4096;
  const P=index?.find(P=>P.wild&&P.own[j]?.includes(i));if(!P)return;
  t.wild=true;
  if(P.gone)t.b=t.b.filter(b=>!P.gone.includes(b[3])); // the covered bridge is a building in the city's file
  // Forbidden Drive is a street in the city's file for the stretch past the inn.
  // Only the pieces near this tile: the ground asks for every spot of it.
  const X=i*128,Z=j*128,G=40,S=[];
  for(const l of P.drive)for(let k=1;k<l.length;k++){const [c,d]=l[k-1],[a,b]=l[k];if(Math.max(a,c)>X-G&&Math.min(a,c)<X+128+G&&Math.max(b,d)>Z-G&&Math.min(b,d)<Z+128+G)S.push([c,d,a-c,b-d,(a-c)**2+(b-d)**2||1])}
  const by=(x,z,r=9)=>{for(const [c,d,u,v,q] of S){const f=clamp(((x-c)*u+(z-d)*v)/q);if((x-c-u*f)**2+(z-d-v*f)**2<r*r)return true}return false};
  t.drive=by; // ground-cover.js paints no asphalt here
  if(t.pave)t.pave=t.pave.filter(q=>{const p=q[0]||[];return p.filter(([x,z])=>by(x,z,11)).length<p.length*.6});
  t.s=t.s.filter(s=>s[3]!=='TRL').flatMap(s=>{
   const l=s[1].flatMap(([x,z],k)=>{if(!k)return [[x,z]];const [a,b]=s[1][k-1],n=Math.ceil(Math.hypot(x-a,z-b)/6)||1;return Array.from({length:n},(_,i)=>[a+(x-a)*(i+1)/n,b+(z-b)*(i+1)/n])});
   if(!l.some((p,k)=>k&&by((p[0]+l[k-1][0])/2,(p[1]+l[k-1][1])/2)))return [s];
   const out=[];let run=null;
   for(let k=1;k<l.length;k++){const p=l[k-1],q=l[k];if(by((p[0]+q[0])/2,(p[1]+q[1])/2)){run=null;continue}if(!run)out.push(run=[p]);run.push(q)}
   return out.map(p=>[s[0],p,...s.slice(2)])
  })

 }
 const floor=(x,z,y,exact)=>typeof Wild!=='undefined'?Wild.floor(x,z,y,exact):null;
 return {init,idle:()=>!job&&!!kinds&&(typeof Wild==='undefined'||!Wild.busy()),claim,load,update,settle,floor,stats,parks,woods,pools,plant,rnd,solid,get mats(){return mats},get kinds(){return kinds},touch(){dirty=true},NEAR,MID,FAR}
})();
