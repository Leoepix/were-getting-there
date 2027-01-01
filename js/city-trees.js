/* Trees of the city outside js/parks.js: along the streets, in yards and lots
   (map/trees/street, raw/trees/street.py) and in the other parks (map/trees/park).
   Places, heights and crowns come from the 2022 laser survey. A page of 1024 m is
   fetched when the player comes near; js/suburb-trees.js draws both this list and
   its own: full models close by, light ones to 150 m, plain crowns past that.
   A page is deflated: 64 counts (uint32, tile row * 8 + column), then five bytes a
   tree: x and z in the tile (half metres), height (quarters), crown radius (tenths),
   kind (the order of map/parks/trees.bin without the bush).
   ?nocitytrees turns it off, ?noparks turns off every tree. */
'use strict';
const CityTrees=(()=>{
 const T=T3,on=typeof location==='undefined'||!['nocitytrees','noparks'].some(k=>new URLSearchParams(location.search).has(k));
 const CLEAR=4.6,BUS=3.3,WIDE=[14,14,12,9,6.8,4.5],SETS=['street','park'],pages=new Map(),stats={dropped:0,listed:0};
 const clear=[]; // [x, z, half width] of a place somebody has made in the woods (woods-party.js)
 let known=null,names,wide,pit,soil;
 async function load(){
  if(!on)return;
  known=await Promise.all(SETS.map(s=>fetch('map/trees/'+s+'/index.json').then(r=>r.ok?r.json():[]).catch(()=>[]).then(l=>new Set(l))))
 }
 async function read(set,name){
  const r=await fetch('map/trees/'+set+'/'+name+'.bin');if(!r.ok)throw Error('Missing trees '+set+' '+name);
  const b=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(),n=new Uint32Array(b,0,64),at=[256];
  for(let i=0;i<64;i++)at.push(at[i]+n[i]*5);
  return {set,at,b:new Uint8Array(b)}
 }
 const page=(i,j)=>(i>>3)+'_'+(j>>3),covers=(i,j)=>!!known&&known.some(s=>s.has(page(i,j)));
 /* Is this tile's page here? Asks for it when it is not. */
 function ready(i,j){
  if(!on)return true;if(!known)return false;const k=page(i,j);if(!covers(i,j))return true;
  let p=pages.get(k);
  if(!p){
   pages.set(k,p={used:0,data:null});
   Promise.all(SETS.filter((s,n)=>known[n].has(k)).map(s=>read(s,k).catch(e=>{console.warn(e.message);return null}))).then(l=>p.data=l.filter(Boolean));
   if(pages.size>30)for(const [q,o] of pages)if(o.data&&Math.max(Math.abs(q.split('_')[0]-(i>>3)),Math.abs(q.split('_')[1]-(j>>3)))>2)pages.delete(q)
  }
  return !!p.data
 }
 /* Roads and railways may have moved since the trees were packed. */
 function blocked(i,j){
  const rail=SuburbTrees.blocked(i,j,true),X=i*128,Z=j*128,P=[],S=[],L=[],H=[],t=Survey.data.tiles[tkey(i,j)];
  // Roadway without a kerb outline: paths, bike lanes, widened street bridges.
  for(const s of t?.s||[])for(let k=1;k<s[1].length;k++)L.push([...s[1][k-1],...s[1][k],(WIDE[s[0]]||4)*.4]);
  for(const b of t?.transit?.bike||[])for(let k=1;k<b[2].length;k++)L.push([...b[2][k-1],...b[2][k],b[1]/2+.5]);
  for(const q of t?.pave||[])for(const r of q)P.push(r);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const t=Survey.data.tiles[tkey(i+a,j+b)];
   for(const q of t?.ride||[])L.push([q[0],q[1],q[3],q[4],Math.max(q[6]+q[8],q[7]+q[9])+1]);
   for(const q of t?.transit?.way||[])if(q[8])L.push([q[0][0],q[0][2],q[1][0],q[1][2],Math.max(...q[8].flatMap(([a,b,c,d,x,z])=>[Math.hypot(a-x,b-z),Math.hypot(c-x,d-z)]).filter(Number.isFinite))+1.5]);
   // Homes from past the line, which the packer has not seen.
   for(const h of t?.b||[])if(typeof h[3]==='string'){const R=h[1][0],x=R.map(p=>p[0]),z=R.map(p=>p[1]);if(Math.max(...x)>X-2&&Math.min(...x)<X+130&&Math.max(...z)>Z-2&&Math.min(...z)<Z+130)H.push(R)}
  }
  for(const s of Stations.list)if(Math.abs(s.c[0]-X-64)<400&&Math.abs(s.c[1]-Z-64)<400)for(const q of s.st||[])if(q.kind==='s')S.push(q);
  return (x,z,edge)=>{
   if(rail(x,z))return true;
   for(const [a,b,c,d,w] of L)if(off(x,z,a,b,c,d)<w*w)return true;
   let odd=false;
   for(const r of P)for(let n=0,m=r.length-1;n<r.length;m=n++){
    const [a,b]=r[n],[c,d]=r[m];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd;
    if(Math.min(a,c)-edge<x&&Math.max(a,c)+edge>x&&Math.min(b,d)-edge<z&&Math.max(b,d)+edge>z){const u=c-a,v=d-b,f=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1));if((a+u*f-x)**2+(b+v*f-z)**2<edge*edge)return true}
   }
   if(odd)return true;
   for(const r of H){let hit=false;for(let n=0,m=r.length-1;n<r.length;m=n++){const [a,b]=r[n],[c,d]=r[m];if(off(x,z,a,b,c,d)<1)return true;if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}if(hit)return true}
   for(const q of S){const s=(x-q.x0)*q.tx+(z-q.z0)*q.tz,o=(x-q.x0)*q.nx+(z-q.z0)*q.nz;if(s>-3&&s<q.l+3&&Math.abs(o)<q.hw+1.2)return true}
   const e=Metro.locate(x,z);if(!e)return false;
   // The El overhead and its stairs, but not where it runs deep under the street.
   if(Metro.rail(e.s)>Rebuild.surface(x,z)-4.6&&Math.abs(e.v)<Metro.half(e.s)+3.2)return true;
   for(const s of Metro.stations)if(Math.abs(s.s-e.s)<140)for(const q of s.stairs)if(q.street&&e.s>Math.min(q.a,q.b)-2.5&&e.s<Math.max(q.a,q.b)+2.5&&e.v>q.v0-1.2&&e.v<q.v1+1.2)return true;
   return false
  }
 }
 /* How wide a crown may be here: trains, the El and raised roads keep their room. */
 function room(i,j){
  const L=[];
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const k=tkey(i+a,j+b);
   for(const q of Rails.open.get(k)||[])if(q.kind!==2)L.push([q.a[0],q.a[2],q.b[0],q.b[2],3.6]);
   for(const q of (Survey.data.tiles[k]?.transit?.way||[]).concat(Outer.ways(i+a,j+b)))if(q[0][1]>Rebuild.surface(q[0][0],q[0][2])+2.5)L.push([q[0][0],q[0][2],q[1][0],q[1][2],q[2]/2+1.6]);
   for(const q of Survey.data.tiles[k]?.ride||[])if(Math.max(q[2],q[5])>Rebuild.surface(q[0],q[1])+2.5)L.push([q[0],q[1],q[3],q[4],Math.max(q[6]+q[8],q[7]+q[9])+1.6])
  }
  if(typeof PlusCity!=='undefined')PlusCity.room(i,j,L);
  return (x,z)=>{
   let r=30;for(const [a,b,c,d,w] of L)r=Math.min(r,Math.sqrt(off(x,z,a,b,c,d))-w);
   const e=Metro.locate(x,z);if(e&&Metro.rail(e.s)>Rebuild.surface(x,z)-4.6)r=Math.min(r,Math.abs(e.v)-Metro.half(e.s)-1.2);return r
  }
 }
 /* How far the closest roadway is, and how much higher it lies than the ground here. */
 function roads(i,j){
  const X=i*128,Z=j*128,L=[],G=10,put=(a,b,c,d,w)=>{const r=G+w;if(Math.max(a,c)>X-r&&Math.min(a,c)<X+128+r&&Math.max(b,d)>Z-r&&Math.min(b,d)<Z+128+r)L.push([a,b,c,d,w])};
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const t=Survey.data.tiles[tkey(i+a,j+b)];
   for(const s of t?.s||[])if(s[3]!=='TRL')for(let k=1;k<s[1].length;k++)put(...s[1][k-1],...s[1][k],(WIDE[s[0]]||4)/2);
   for(const q of t?.pave||[])for(const r of q)for(let n=0,m=r.length-1;n<r.length;m=n++)put(...r[m],...r[n],0);
   for(const q of t?.ride||[])put(q[0],q[1],q[3],q[4],Math.max(q[6]+q[8],q[7]+q[9]));
   for(const q of (t?.transit?.way||[]).concat(Outer.ways(i+a,j+b)))put(q[0][0],q[0][2],q[1][0],q[1][2],q[2]/2)
  }
  return (x,z)=>{
   let best=G,q=null;
   for(const s of L){
    const [a,b,c,d,w]=s,m=best+w;if(Math.min(a,c)-m>x||Math.max(a,c)+m<x||Math.min(b,d)-m>z||Math.max(b,d)+m<z)continue;
    const e=Math.sqrt(off(x,z,a,b,c,d))-w;if(e<best){best=e;q=s}
   }
   if(!q)return null;
   const u=q[2]-q[0],v=q[3]-q[1],f=clamp(((x-q[0])*u+(z-q[1])*v)/(u*u+v*v||1)),X=q[0]+u*f,Z=q[1]+v*f;
   return [Math.max(0,best),clamp(Rebuild.surface(X,Z)-Rebuild.surface(x,z),0,2.5)]
  }
 }
 /* Branches over a roadway start above the traffic, as the City prunes them. A tree
    too low even for a bus gets a narrower crown as well. Sets [5], the radius, and [7], the height of the lowest leaves. */
 function prune(L,i,j){
  const near=roads(i,j);
  for(const t of L){
   const [kind,x,z,h]=t,r=t[5]||h/Parks.kinds[kind].h*spread(kind),q=near(x,z);if(!q||q[0]>r*1.45)continue;
   const need=CLEAR+q[1],most=h*.55;t[7]=Math.min(need,most);if(most<BUS+q[1])t[5]=Math.min(r,Math.max(r*.5,q[0]/1.45))
  }
  return L
 }
 const off=(x,z,a,b,c,d)=>{const u=c-a,v=d-b,f=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1));return (a+u*f-x)**2+(b+v*f-z)**2};
 /* [kind, x, z, height, turn, crown radius, set] of every tree of one tile */
 function list(i,j){
  const p=on&&pages.get(page(i,j));if(!p?.data?.length)return [];
  names??=Object.keys(Parks.kinds).filter(k=>k!=='bush');
  const out=[],n=(j&7)*8+(i&7),bad=blocked(i,j),free=room(i,j);
  for(const {set,at,b} of p.data)for(let k=at[n];k<at[n+1];k+=5){
   const x=i*128+b[k]/2,z=j*128+b[k+1]/2;stats.listed++;
   const most=free(x,z);if(most<1||bad(x,z,.4)||clear.some(q=>Math.abs(q[0]-x)<q[2]&&Math.abs(q[1]-z)<q[2])){stats.dropped++;continue}
   out.push([names[b[k+4]]||'maple',x,z,b[k+2]/4,Parks.rnd(x*2|0,z*2|0,6)*6.28,Math.min(b[k+3]/10,most),set])
  }
  return out
 }
 /* How wide each model is against its height, so a crown gets its own width. */
 function spread(kind){
  if(!wide){
   wide={};
   for(const [k,K] of Object.entries(Parks.kinds)){const p=K.lod[0].p,s=K.lod[0].s,r=[];for(let i=0;i<p.length;i+=3)if(s[i/3])r.push(Math.hypot(p[i],p[i+2])/500);r.sort((a,b)=>a-b);wide[k]=r[Math.floor(r.length*.9)]||1}
  }
  return wide[kind]
 }
 /* The square of soil a tree stands in where the sidewalk is paved. */
 function pits(L){
  const S=L.filter(t=>t[6]==='street'&&GroundCover.at(t[1],t[2])==='walk');if(!S.length)return null;
  if(!pit){pit=new T.BoxGeometry(1.15,.16,1.15);pit.userData.shared=true;soil=new T.MeshLambertMaterial({color:0x5b4a3a})}
  const m=new T.InstancedMesh(pit,soil,S.length),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),O=new T.Vector3(1,1,1);m.name='Tree pits';m.receiveShadow=true;
  S.forEach(([,x,z],n)=>{
   const h=Rebuild.surface,y=h(x,z),a=turn(x,z);m.setMatrixAt(n,M.compose(V.set(x,y-.045,z),Q.setFromEuler(E.set(Math.atan(h(x,z+.5)-h(x,z-.5)),a,-Math.atan(h(x+.5,z)-h(x-.5,z)))),O))
  });
  m.computeBoundingSphere();W.city.add(m);return m
 }
 // square to the nearest street
 function turn(x,z){
  let best=1e9,a=0;
  for(const s of Survey.data.tiles[tkey(Math.floor(x/128),Math.floor(z/128))]?.s||[])for(let k=1;k<s[1].length;k++){const [c,d]=s[1][k-1],[e,f]=s[1][k],u=e-c,v=f-d,t=clamp(((x-c)*u+(z-d)*v)/(u*u+v*v||1)),q=(c+u*t-x)**2+(d+v*t-z)**2;if(q<best){best=q;a=Math.atan2(-v,u)}}
  return a
 }
 return {clear,load,ready,covers,list,prune,room,spread,pits,stats,pages,get on(){return on}}
})();
