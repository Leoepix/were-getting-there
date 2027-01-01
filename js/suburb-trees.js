/* Trees past the city line, and the drawing of the city's own (js/city-trees.js). The packed pages say which 8 m squares have tree
   canopy (ESA WorldCover 2021); kind, size and exact place are worked out here
   and always come out the same. Close trees are the parks' own models, through
   Parks.woods; far ones are plain crowns. ?noparks turns both off. */
'use strict';
const SuburbTrees=(()=>{
 const T=T3,CELL=8,CARS=[14,14,12,9,6.8,4.5],SOFT=new Set([8,10,13,14,15,17,19,24]);
 const TALL=[['oak',15,25],['tulip',18,28],['maple',12,20],['oak',14,23],['hemlock',12,20]],YARD=[['maple',8,15],['oak',10,18],['linden',8,13],['spruce',6,13],['zelkova',8,13],['pear',5,9],['plane',11,18]];
 const crowns=new Map(),lists=new Map(),eye={value:new T.Vector2(1e6,1e6)},M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3(),col=new T.Color();
 let geo,mat;
 const off=(x,z,a,b,c,d)=>{const u=c-a,v=d-b,f=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return (a+u*f-x)**2+(b+v*f-z)**2};
 /* What a trunk must keep clear of: [ax,az,bx,bz,metres], and outlines. */
 function blocked(i,j,rails){ // rails: only tracks, stations and raised roads, for woods that already know their streets
  const X=i*128-6,Z=j*128-6,L=[],B=[],put=(a,b,c,d,r)=>{if(Math.max(a,c)+r>X&&Math.min(a,c)-r<X+140&&Math.max(b,d)+r>Z&&Math.min(b,d)-r<Z+140)L.push([a,b,c,d,r*r])};
  if(!rails)for(const s of Survey.data.tiles[tkey(i,j)]?.s||[])for(let k=1;k<s[1].length;k++)put(...s[1][k-1],...s[1][k],CARS[s[0]]/2+(s[0]<5?2.9:1.4));
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const k=tkey(i+a,j+b),t=Survey.data.tiles[k];
   if(t){
    for(const q of t.transit?.way||[])put(q[0][0],q[0][2],q[1][0],q[1][2],q[2]/2+3);
    for(const q of t.ride||[])put(q[0],q[1],q[3],q[4],Math.max(q[6]+q[8],q[7]+q[9])+1);
    for(const q of t.transit?.main||[])put(q[0][0],q[0][2],q[1][0],q[1][2],q[2]/2+3);
    if(!rails)for(const b of t.b){const R=b[1][0];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of R){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}if(x1>X&&x0<X+140&&z1>Z&&z0<Z+140)B.push([R,x0-3,x1+3,z0-3,z1+3])}
   }
   for(const q of Outer.ways(i+a,j+b))put(q[0][0],q[0][2],q[1][0],q[1][2],q[2]/2+3); // roads drawn from map/outer
   for(const q of Rails.open?.get(k)||[])put(q.a[0],q.a[2],q.b[0],q.b[2],5)
  }
  for(const s of Stations.list)if(!s.u&&s.P&&Math.abs(s.c[0]-X-70)<300&&Math.abs(s.c[1]-Z-70)<300){for(const p of s.P)for(const c of p.c)put(c[0],c[1],c[0],c[1],5);for(const q of s.st||[])if(q.x1!==undefined)put(q.x1,q.z1,q.x1+(q.tx||0)*3,q.z1+(q.tz||0)*3,5)}
  return (x,z)=>{
   for(const q of L)if(off(x,z,q[0],q[1],q[2],q[3])<q[4])return true;
   for(const [R,a,b,c,d] of B){if(x<a||x>b||z<c||z>d)continue;let hit=false;for(let n=0,m=R.length-1;n<R.length;m=n++){const [p,q]=R[n],[u,v]=R[m];if(off(x,z,p,q,u,v)<9)return true;if((q>z)!==(v>z)&&x<(u-p)*(z-q)/(v-q)+p)hit=!hit}if(hit)return true}
   return false
  }
 }
 /* [kind, x, z, height, turn, crown radius if known, set, height of the lowest leaves over a road] of every tree of one tile */
 function list(i,j){
  const k=i+'_'+j;if(lists.has(k))return lists.get(k);
  const out=CityTrees.list(i,j),g=Suburbs.look(i,j),r=Parks.rnd;if(g){
   const bad=blocked(i,j),free=CityTrees.room(i,j);
   for(let v=0;v<16;v++)for(let u=0;u<16;u++){
    const a=i*16+u,b=j*16+v,x=(a+.12+.76*r(a,b,1))*CELL,z=(b+.12+.76*r(a,b,2))*CELL,c=g.q[Math.min(255,Math.floor((z-j*128)*2))*256+Math.min(255,Math.floor((x-i*128)*2))],leafy=g.tree[v*16+u],wood=c===14;
    if(!SOFT.has(c)||r(a,b,3)>(leafy?wood?.86:.72:g.town(u,v)||c!==8?0:.07)||bad(x,z)||typeof CityParks!=='undefined'&&CityParks.taken(x,z))continue;
    const [kind,lo,hi]=(wood?TALL:YARD)[Math.floor(r(a,b,4)*(wood?TALL:YARD).length)];
    const h=lo+(hi-lo)*r(a,b,5),most=free(x,z),wide=h/Parks.kinds[kind].h*CityTrees.spread(kind);if(most<1)continue;
    out.push([kind,x,z,h,r(a,b,6)*6.28,most<wide?most:undefined])
   }
  }
  if(typeof WillowGrove!=='undefined')out.push(...WillowGrove.trees(i,j));
  CityTrees.prune(out,i,j);lists.set(k,out);return out
 }
 function near(i,j){
  const trees=[],cols=[],L=list(i,j);
  for(const [kind,x,z,h,a,r,,up] of L){
   const y=Rebuild.surface(x,z),k=h/Parks.kinds[kind].h,s=r?Math.min(r/CityTrees.spread(kind),k*1.5):k,t=Parks.plant(kind,x,y-.1,z,s,a,r?k/s:1.05,.22);t.wild=true;if(up)t.lift=(up+.1)/(r?k:k*1.05);trees.push(t);
   cols.push(Parks.solid(x,z,.22*k+.06,.22*k+.06,0,5))
  }
  return {x:i*128+64,z:j*128+64,trees,cols,pits:CityTrees.pits(L)}
 }
 function prepare(){
  geo=new T.IcosahedronGeometry(1,0);const n=geo.attributes.position;geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(n.array),3));const c=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){const s=.72+.3*(n.getY(i)*.5+.5);c.set([s,s,s],i*3)}geo.setAttribute('color',new T.BufferAttribute(c,3));geo.userData.shared=true;
  mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=s=>{s.uniforms.uEye=eye;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 uEye;varying vec3 vP;').replace('#include <begin_vertex>',`#include <begin_vertex>\nif(distance(instanceMatrix[3].xz,uEye)<${Parks.MID.toFixed(1)})transformed*=0.;vP=position*instanceMatrix[1].y*1.1+instanceMatrix[3].xyz;`);
   // clumps of leaves, and gaps at the edge of the crown
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;float lf(vec3 p){vec3 q=fract(floor(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}').replace('#include <color_fragment>','#include <color_fragment>\nfloat a=lf(vP*.75),b=lf(vP*1.9+7.);if(dot(normalize(vNormal),normalize(vViewPosition))<.42*b)discard;diffuseColor.rgb*=vec3(1.12,1.,.8)*(.72+.34*a+.24*b);')}
 }
 function far(i,j){
  const L=list(i,j);if(!L.length)return null;if(!geo)prepare();
  const m=new T.InstancedMesh(geo,mat,L.length);m.name='Far trees';
  L.forEach(([kind,x,z,h,a,r,,up],n)=>{
   const y=Rebuild.surface(x,z),fir=kind==='spruce'||kind==='hemlock',w=r||h*(fir?.22:.36),tall=h*(fir?.52:.45),top=h*.6+tall,low=Math.max(h*.6-tall,up||0);
   m.setMatrixAt(n,M.compose(V.set(x,y+(top+low)/2,z),Q.setFromEuler(E.set(0,a,0)),S.set(w,(top-low)/2,w)));col.set('#'+Parks.kinds[kind].leaf).multiplyScalar(.72+.3*Parks.rnd(x|0,z|0,8));m.setColorAt(n,col)
  });
  m.computeBoundingSphere();W.city.add(m);return m
 }
 function update(tiles,p,all){
  if(!Parks.kinds||!Parks.woods)return;eye.value.set(p.x,p.z);
  let todo=null,best=1e9;
  for(const [k,t] of tiles){
   if(!Suburbs.covers(t.i,t.j)&&!CityTrees.covers(t.i,t.j)||!CityTrees.ready(t.i,t.j))continue;const d=Math.hypot(Math.max(0,Math.abs(t.i*128+64-p.x)-64),Math.max(0,Math.abs(t.j*128+64-p.z)-64)),w='s'+t.i+'_'+t.j;
   const go=()=>{
    // One of its three parts a frame: where the trees stand, the far crowns, the models.
    if(!all&&!lists.has(t.i+'_'+t.j)){list(t.i,t.j);return}
    if(!crowns.has(k)){crowns.set(k,far(t.i,t.j));if(!all)return}
    if(d<Parks.MID+6&&!Parks.woods.has(w)){Parks.woods.set(w,near(t.i,t.j));Parks.touch()}};
   if(crowns.has(k)&&(d>=Parks.MID+6||Parks.woods.has(w)))continue;
   if(all)go();else if(d<best){best=d;todo=go}
  }
  if(todo)todo();
  for(const [k,m] of crowns)if(!tiles.has(k)){if(m){W.city.remove(m);m.dispose()}crowns.delete(k)}
  for(const [k,w] of Parks.woods)if(k[0]==='s'&&Math.hypot(Math.max(0,Math.abs(w.x-p.x)-64),Math.max(0,Math.abs(w.z-p.z)-64))>Parks.MID+140){w.cols.forEach(rmCol);if(w.pits){W.city.remove(w.pits);w.pits.dispose()}Parks.woods.delete(k);Parks.touch()}
  if(lists.size>220)for(const k of lists.keys()){lists.delete(k);if(lists.size<120)break}
 }
 return {update,list,crowns,blocked}
})();
