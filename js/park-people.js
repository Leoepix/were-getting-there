/* park-people.js: the people in the parks. They walk the paths, jog, walk a dog,
   and sit on benches, at picnic tables and on the grass.

   The paths come from map/parks/people.bin (raw/parks/people.py): a graph of
   every mapped path in the City's parks, Independence Mall and the Wissahickon.
   Walkways takes them as streets for feet only, so crowd.js moves these people
   like any others: they cross park roads with care, go on into the street and
   come in from there, run from shots and can be run over.

   How many: the busy figure of each park (people per 100 m of path at the best
   hour, a judgement), the hour, the light and the weather. MOST at once. */
'use strict';
const ParkPeople=(()=>{
 const P=Game.P,MOST=80,GRASS=-2,DOGS=14,near=new Map(),nodes=new Map(),had=new Set(),to={};
 const on=typeof location==='undefined'||!new URLSearchParams(location.search).has('noparks');
 let D=null,asked=false,W0=null,mesh=null;
 async function load(){
  asked=true;if(!on)return;
  try{
   const r=await fetch('map/parks/people.bin');if(!r.ok)return;const d=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json();
   d.paths.forEach(([n,busy,w,a,b,q],id)=>{
    const p=[];let x=0,z=0;for(let i=0;i<q.length;i+=2){x+=q[i];z+=q[i+1];p.push([x/10,z/10])}
    const e={id:'p'+id,name:d.names[n],p,park:{w,busy,a,b,wild:d.names[n]==='Wissahickon'}},T=new Set();
    for(let i=1;i<p.length;i++)for(let f=0;f<=1;f+=.1)T.add(tkey(Math.floor((p[i-1][0]+(p[i][0]-p[i-1][0])*f)/128),Math.floor((p[i-1][1]+(p[i][1]-p[i-1][1])*f)/128)));
    for(const k of T)near.get(k)?.push(e)||near.set(k,[e]);e.park.tiles=p.map(([x,z])=>[Math.floor(x/128),Math.floor(z/128)]).filter((t,i,l)=>!i||t[0]!==l[i-1][0]||t[1]!==l[i-1][1]);
    for(const n of[a,b])nodes.get(n)?.push(e.id)||nodes.set(n,[e.id])
   });D=d
  }catch(e){console.warn('Park paths',e)}
 }
 /* Walkways asks tile by tile. */
 function rows(i,j,row){
  if(!asked)load();if(!D)return;const k=tkey(i,j);if(had.has(k))return;had.add(k);
  for(const e of near.get(k)||[])row(e.id,e.name,'WALK',e.p,5,null,e.park)
 }
 /* Footbridges, steps and trails hold people up, so they have to be there before the way is looked at. */
 function ready(r){
  if(r.name==='Rittenhouse Square'&&!Parks.parks.get('rittenhouse')?.ready)return false;
  for(const [i,j] of r.park.tiles){
   if(!Survey.at(i*128+64,j*128+64))return false;const k=i+'_'+j;
   if(r.park.wild){if(Wild.data?.tiles[k]&&!Wild.chunks.get(k)?.ready)return false}
   else if(CityParks.pages.get((i>>3)+'_'+(j>>3))?.tiles.get(k)&&!CityParks.built.get(k)?.ready)return false
  }
  return true
 }
 /* Where paths meet. null: not all of them have been looked at yet; empty: the path ends here. */
 function links(w,e){
  const r=w.r,n=e?r.park.b:r.park.a;if((e?r.len-w.s1:w.s0)>6)return [];
  const p=Walkways.spot(w,e?w.s1:w.s0,.5,{}),dir=p.a+(e?0:Math.PI),out=[];
  for(const id of nodes.get(n)){
   const o=Walkways.rows.get(id);if(!o)continue;if(!o.sides){if(o===r)continue;return null}
   for(const f of[0,1]){
    if((f?o.park.b:o.park.a)!==n||o===r&&f===e)continue;
    const v=f?o.sides.at(-1):o.sides[0];if(!v||(f?o.len-v.s1:v.s0)>6)continue;
    const q=Walkways.spot(v,f?v.s1:v.s0,.5,{});if(Math.abs(q.y-p.y)>1.4)continue;
    // Which way it goes on, not where its end is: the ends are on top of each other.
    out.push({w:v,e:f,d:Math.hypot(q.x-p.x,q.z-p.z),x:q.x,z:q.z,y:q.y,a:q.a+(f?Math.PI:0),cross:false,px:p.x,pz:p.z,turn:Math.abs(angDiff(dir,q.a+(f?Math.PI:0))),first:0,last:0})
   }
  }
  return out
 }
 /* lawn: busy path near the player; h: this hour's share of people on foot. Parks empty after dark. */
 function wanted(lawn,h){
  const t=W.day*24,wet={rain:.2,storm:.1,snow:.35}[W.weather]??1;
  return Math.min(MOST,lawn*h*wet*(t<5?.1:lerp(1,.3,U.night.value)))
 }
 /* ---- who ---- */
 /* Seats within reach: benches for two, picnic tables for four, as the parks' own code builds them. */
 const BENCH=(o,w,d)=>Math.abs(o.w-w)<.06&&Math.abs(o.d-d)<.03;
 function seats(x,z,y,r=15){
  const out=[],n=Math.ceil(r/CC);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const o of COL.get(ckey(Math.floor(x/CC)+i,Math.floor(z/CC)+j))||[]){
   if(o.tag!=='park'||Math.hypot(o.x-x,o.z-z)>r||Math.abs(o.y0+1-y)>1)continue;
   const table=BENCH(o,.95,.75);if(!table&&!BENCH(o,.95,.26)&&!BENCH(o,.9,.28))continue;
   for(const u of[-.45,.45])for(const v of table?[-.66,.66]:[.04])out.push({o,x:o.x+o.c*u+o.s*v,z:o.z-o.s*u+o.c*v,y:o.y0+1.02,a:Math.atan2(o.s,o.c)+(v>.1?Math.PI:0)})
  }
  return out
 }
 const SOFT=/^(lawn|yard|wood|garden|rough|turf|green|town|none)$/;
 const pair=(C,p,w,s,y,v,far)=>{p.f=p.lane=.2;const q=C.person(C.other(v),0,y,0,{way:w,s,d:p.d,sp:p.sp,park:1,f:.2+Math.min(.7,.8/far)});p.pal=q;q.pal=p;q.lane=q.f;C.place(q);return q};
 function birth(w,s,at,first,C){
  const wild=w.r.park.wild,dark=U.night.value>.5,wet=/rain|storm|snow/.test(W.weather),v=Math.floor(Math.random()*C.LOOK),far=Math.max(at.w,.4);let k=Math.random();
  if(!wild&&!wet&&k<(dark?.08:.3)){
   const free=seats(at.x,at.z,at.y).filter(q=>(!first||Math.hypot(q.x-P.x,q.z-P.z)>3)&&!C.a.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<.4));
   if(free.length){const q=pick(free);sit(q,v);const r=free.find(r=>r!==q&&r.o===q.o&&Math.random()<.45);if(r)sit(r,C.other(v));return}k=Math.random()
  }
  function sit(q,v){C.person(v,q.x,q.y-.02,q.z,{way:w,s,park:1,mode:'sit',on:q.o,a:q.a,until:1e9})}
  if(!wild&&!dark&&!wet&&k<.3&&grass(w,s,at,v,C))return;
  if(k<.36&&!wet&&far>1.2){ // stopped to talk at the edge of the path
   const e=far/2+.45,x=at.x+at.nx*e,z=at.z+at.nz*e,y=C.flat(x,at.y,z),t=rnd(0,TAU);
   if(y!==null&&C.open(x,y,z,.7)&&Walkways.links(w,0)?.length){for(let i=0;i<2;i++){const b=t+i*Math.PI;C.person(i?C.other(v):v,x+Math.sin(b)*.46,y,z+Math.cos(b)*.46,{way:w,s,park:1,mode:'stand',talk:1,a:b+Math.PI,face:b+Math.PI,until:rnd(40,200)})}return}
  }
  // A path that leads nowhere is no place to walk.
  if(Walkways.links(w,0)?.length===0&&Walkways.links(w,1)?.length===0&&w.s1-w.s0<40)return;
  const p=C.person(v,0,at.y,0,{way:w,s,park:1});C.place(p);k=Math.random();
  if(k<(dark?.1:wild?.24:.17)){p.sp=rnd(3,3.6);p.jog=1;if(Math.random()<.2&&far>1.5)pair(C,p,w,s,at.y,v,far)}
  else if(k<.37&&C.a.reduce((n,q)=>n+!!q.dog,0)<DOGS)leash(p);
  else if(far>1.1&&k<.62)pair(C,p,w,s,at.y,v,far)
 }
 /* One to three on the grass, some of them on a blanket. */
 function grass(w,s,at,v,C){
  const high=w.r.name==='Rittenhouse Square'?.15:0; // its lawns are drawn that much above the ground
  for(let t=0;t<5;t++){
   const o=(Math.random()<.5?-1:1)*(at.w/2+rnd(2.5,13)),x=at.x+at.nx*o,z=at.z+at.nz*o,y=Rebuild.surface(x,z),n=pick([1,1,2,2,3]),turn=rnd(0,TAU);
   if(!Number.isFinite(y)||Math.abs(y-at.y)>2||!SOFT.test(GroundCover.at(x,z)||'')||!C.open(x,y,z,1.5)||CityParks.taken(x,z,1.6)||Rebuild.indoors(x,z,y))continue;
   // Level enough, and not under somebody else.
   if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const h=Rebuild.surface(x+a,z+b);return !Number.isFinite(h)||Math.abs(h-y)>.14||!SOFT.test(GroundCover.at(x+a,z+b)||'')})||C.a.some(p=>Math.hypot(p.x-x,p.z-z)<3.5))continue;
   const rug=Math.random()<.6?{x,z,y:y+.02+high,a:turn,c:pick(['#a8322c','#2f5d8a','#d8c9a0','#4d7a4a','#6b4a7a','#c8792f'])}:null;
   for(let i=0;i<n;i++){const b=turn+i*TAU/n,r=n>1?.62:0,X=x+Math.sin(b)*r,Z=z+Math.cos(b)*r,a=n>1?b+Math.PI+rnd(-.4,.4):turn;C.person(i?C.other(v):v,X,(Rebuild.surface(X,Z)??y)+high,Z,{way:w,s,park:1,mode:'sit',code:GRASS,a,until:1e9,...!i&&rug&&{rug}})}
   return true
  }
  return false
 }
 /* ---- dogs, blankets ---- */
 const leash=p=>{p.sp=rnd(.95,1.3);p.dog={k:Math.random()*4|0,x:p.x+Math.cos(p.a)*.7,y:p.y,z:p.z-Math.sin(p.a)*.7,a:p.a,v:0,t:0,n:0,side:p.f<.5?-1:1}};
 function build(){
  W0=W.scene;const inst=(g,m,n,name)=>{const o=new T3.InstancedMesh(g,m,n);o.name=name;o.count=0;o.frustumCulled=false;o.receiveShadow=true;o.instanceMatrix.setUsage(T3.DynamicDrawUsage);W0.add(o);return o};
  const dogs=[0,1,2,3].map(i=>{const M=new Merge();M.add('q_dog'+i,0,0,0,1,1,1,0,propCol);const o=inst(M.mesh(MAT.vc).geometry,MAT.vc,DOGS,'Dogs');o.castShadow=true;return o});
  const rug=inst(new T3.PlaneGeometry(2.1,1.9).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({roughness:.95,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12}),24,'Blankets');
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(DOGS*6),3).setUsage(T3.DynamicDrawUsage));
  const line=new T3.LineSegments(g,new T3.LineBasicMaterial({color:0x2a2c30}));line.name='Leashes';line.frustumCulled=false;W0.add(line);mesh={dogs,rug,line}
 }
 const M4=new T3.Matrix4(),Q=new T3.Quaternion(),UP=V3(0,1,0),A=V3(),B=V3(1,1,1),col=new T3.Color();
 /* It trots ahead on its side of the path, and stops to sniff at the edge. */
 function trot(p,d,dt){
  const s=Math.sin(p.a),c=Math.cos(p.a);if((d.t-=dt)<0){d.sniff=!p.fear&&!d.sniff&&Math.random()<.4;d.t=d.sniff?rnd(1,2.2):rnd(3,9);d.ahead=rnd(.3,1.3);d.wide=rnd(.5,.9)}
  const tx=p.x+s*d.ahead+c*d.wide*d.side,tz=p.z+c*d.ahead-s*d.wide*d.side,x=tx-d.x,z=tz-d.z,l=Math.hypot(x,z),gap=Math.hypot(p.x-d.x,p.z-d.z);
  const v=gap>5?0:d.sniff&&gap<1.7||l<.12?0:Math.min(6.5,Math.max(p.gv*1.45*.8,l*2.2));if(gap>5){d.x=tx;d.z=tz}
  d.v=damp(d.v,v,8,dt);const m=Math.min(l,d.v*dt);if(l>.01){d.x+=x/l*m;d.z+=z/l*m}if(d.v>.25)d.a+=clamp(angDiff(d.a,Math.atan2(x,z)),-6*dt,6*dt);d.n+=d.v*dt;
  if((d.h=(d.h||0)-dt)<0){d.h=.12;const g=Rebuild.ground(d.x,d.z,p.y+.2,0);d.gy=g&&Math.abs(g.h-p.y)<.9?g.h:p.y}d.y=damp(d.y,d.gy,14,dt)
 }
 function update(dt,a,eye){
  const L=D?a.filter(p=>p.dog||p.rug):[];if(!L.length&&!mesh)return;if(!mesh)build();
  for(const m of mesh.dogs)m.count=0;mesh.rug.count=0;let n=0;const v=mesh.line.geometry.attributes.position;
  for(const p of L){
   if(!p.up){p.dog=null;continue}if(Math.hypot(p.x-eye.x,p.z-eye.z)>110)continue;
   if(p.rug){if(p.fear){p.rug=null;continue}if(mesh.rug.count<24){const r=p.rug,i=mesh.rug.count++;mesh.rug.setMatrixAt(i,M4.compose(A.set(r.x,r.y,r.z),Q.setFromAxisAngle(UP,r.a),B));mesh.rug.setColorAt(i,col.set(r.c))}continue}
   const d=p.dog;if(!Crowd.still)trot(p,d,Math.min(dt,.1));const m=mesh.dogs[d.k];if(m.count>=DOGS||n>=DOGS)continue;
   m.setMatrixAt(m.count++,M4.compose(A.set(d.x,d.y+Math.abs(Math.sin(d.n*5))*.045*Math.min(1,d.v),d.z),Q.setFromAxisAngle(UP,d.a),B));
   const s=Math.sin(p.a),c=Math.cos(p.a);v.setXYZ(n*2,p.x+c*.26*d.side+s*.05,p.y+.86,p.z-s*.26*d.side+c*.05);v.setXYZ(n*2+1,d.x+Math.sin(d.a)*.18,d.y+.5,d.z+Math.cos(d.a)*.18);n++
  }
  for(const m of[...mesh.dogs,mesh.rug]){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}if(mesh.rug.instanceColor)mesh.rug.instanceColor.needsUpdate=true;
  mesh.line.visible=n>0;mesh.line.geometry.setDrawRange(0,n*2);v.needsUpdate=true
 }
 return {GRASS,rows,ready,links,wanted,birth,update,reset(){had.clear()},get on(){return !!D}}
})();
