/* Philadelphia rail GIS uses planar nodes even at flyovers. Never weld
   a crossing between the NEC floor and the SEPTA viaduct. */
const West=(()=>{
 const axis=(x,z)=>x+1570+.17*(z+350);
 const across=(x,z)=>z+450-.165*(x+1500);
 const inside=(x,z)=>Math.abs(axis(x,z))<51&&z>-555&&z<-178;
 const byTile=new Map(),ends=new Map(),beds=new Map(),counts={upper:0,lower:0,links:0};
 const islands=[-1603.5,-1588,-1572.6,-1557.9,-1538.45];
 const deck=17.8,bed=4.45,concourse=11.25;
 // Only replace the station footprint and its small attached enclosure.
 // The adjoining office tower and post office keep their surveyed shells.
 const omit=(x,z)=>Math.hypot(x+1563.15,z+389.95)<3||Math.hypot(x+1589.1,z+501.5)<2;
 const upperPlatforms=[-466.75,-451.7,-435.2];
 function floor(x,z,cur){
  const road=StationRoads.floor(x,z,cur);if(road!==null)return road;
  // Leave outdoor walks on the measured upper DEM. Rail platforms remain
  // accessible from the corresponding level only, never by snapping up.
  if(cur>=16&&cur<21&&Math.abs(x+1625)<102){
   const a=z-.165*(x+1500);
   if(upperPlatforms.some(h=>Math.abs(h-a)<3))return deck+.915
  }
  if(!inside(x,z)||!(cur>2&&cur<8))return null;
  const local=x+.17*(z+350);
  return z>=-517&&z<=-217&&islands.some(a=>Math.abs(local-a)<1.65)?5.325:bed-.14
 }
 function prepare(){
  StationRoads.prepare();
  byTile.clear();ends.clear();beds.clear();
  counts.upper=counts.lower=counts.links=0;
  const lowerIDs=new Set(TRACK_PATHS[0].flatMap(r=>r[1]));
  const upperIDs=new Set(TRACK_PATHS[1].flatMap(r=>r[1]));
  const rendered=[];
  for(const [index,[a,b,points]] of Survey.data.rails.entries()){
   const A=points[0],B=points.at(-1),dx=B[0]-A[0],dz=B[1]-A[1],x=(A[0]+B[0])/2,z=(A[1]+B[1])/2;
   const upper=upperIDs.has(index)||(!lowerIDs.has(index)&&Math.abs(dx)>Math.abs(dz)&&Math.abs(across(x,z))<73);
   const high=!lowerIDs.has(index)&&!upper&&Math.abs(x+1677+.21*(z+350))<10&&Math.abs(dz)>Math.abs(dx);
   const level=upper?1:high?2:0;
   function grade(x,z){
    if(high)return 23;
    if(upper)return lerp(deck,14.2,smooth(0,180,-1780-x));
    if(lowerIDs.has(index)){
     const rise=smooth(580,1200,-z);
     return bed+rise*1.8+smooth(115,600,z)*1.4
    }
    if(Math.abs(axis(x,z))<65&&z>-585&&z<-120)return bed;
    const base=4.1+smooth(580,1200,-z)*1.8;
    return x>-1670&&x<-1480&&z< -480?clamp(base+.23,4.35,5.65):base+.22
   }
   const vertices=rendered[index]=[];
   for(let i=1;i<points.length;i++){
    const [u,v]=points[i-1],[r,s]=points[i],n=Math.max(1,Math.ceil(Math.hypot(r-u,s-v)/6));
    for(let j=0;j<n;j++){
     const X=lerp(u,r,j/n),Z=lerp(v,s,j/n);
     vertices.push([X,grade(X,Z),Z])
    }
   }
   vertices.push([B[0],grade(...B),B[1]]);
   for(const [node,p] of [[a,vertices[0]],[b,vertices.at(-1)]]){
    const id=node+':'+level,prev=ends.get(id);
    if(prev&&Math.hypot(p[0]-prev[0],p[2]-prev[2])<.5){
     p.splice(0,3,...prev);counts.links++
    }else ends.set(id,p)
   }
   for(let j=1;j<vertices.length;j++){
    const p=vertices[j-1],q=vertices[j];
    if(upper&&Math.min(p[0],q[0])<=-1640&&Math.max(p[0],q[0])>-1640)counts.upper++;
    if(!level&&Math.min(p[2],q[2])<=-350&&Math.max(p[2],q[2])>-350&&Math.abs(axis(p[0],p[2]))<42)counts.lower++;
    if(p[0]>=-Math.abs(p[2])||q[0]>=-Math.abs(q[2]))continue;
    const k=tkey(Math.floor(p[0]/128),Math.floor(p[2]/128));
    if(!byTile.has(k))byTile.set(k,[]);
    byTile.get(k).push([p,q,level])
   }
  }
  // Verify both adjacent endpoints in all three coordinates, including
  // graph nodes where the 2D source crosses an unrelated rail level.
  counts.joints=0;counts.maxGap=0;
  for(const [level,chains] of TRACK_PATHS.entries())for(const [,chain] of chains){
   for(let i=1;i<chain.length;i++){
    const one=Survey.data.rails[chain[i-1]],two=Survey.data.rails[chain[i]];
    const node=one.slice(0,2).find(n=>two.slice(0,2).includes(n));
    const P=ends.get(node+':'+level);
    if(!P)throw Error('Disconnected station node '+node);
    counts.joints++;
    for(const j of [i-1,i]){
     const row=Survey.data.rails[chain[j]],points=rendered[chain[j]];
     const q=points[row[0]===node?0:points.length-1];
     counts.maxGap=Math.max(counts.maxGap,Math.hypot(P[0]-q[0],P[1]-q[1],P[2]-q[2]))
    }
   }
  }
  // Only seat the open yard in ground. The DEM over the station and
  // Market Street is the walkable lid of the lower railway.
  for(const segs of byTile.values())for(const [p,q,lvl] of segs){
   if(lvl||p[0]<-2110||p[0]>-1445||p[2]<-1280||p[2]>-550)continue;
   for(let u=0;u<=1;u+=.5){
    const x=lerp(p[0],q[0],u),z=lerp(p[2],q[2],u),height=Math.round((lerp(p[1],q[1],u)-.19)*100);
    for(let i=Math.floor(x/4)-1;i<=Math.floor(x/4)+2;i++)for(let j=Math.floor(z/4)-1;j<=Math.floor(z/4)+2;j++){
     if(Math.hypot(i*4-x,j*4-z)>6.4||j*4>=-555)continue;
     for(const dx of i%32?[0]:[0,-1])for(const dz of j%32?[0]:[0,-1]){
      const a=Math.floor(i/32)+dx,b=Math.floor(j/32)+dz,id=tkey(a,b);
      if(!beds.has(id))beds.set(id,new Map());
      const map=beds.get(id),k=(j-32*b)*33+i-32*a;
      map.set(k,Math.min(height,map.get(k)??Infinity))
     }
    }
   }
  }
 }
 function grade(t,D){
  StationRoads.grade(t,D);
  const heights=beds.get(tkey(t.i,t.j));
  if(!heights)return;
  for(const [k,y] of heights){
   // Elevated road decks and other substantial terrain steps retain their grade.
   if(D.h[k]<y+185)D.h[k]=Math.min(D.h[k],y)
  }
 }
 function draw(t,G){
  StationRoads.draw(t,G);
  if(t.i===-13&&t.j===-3)station(t,G);
  const segs=byTile.get(tkey(t.i,t.j));
  if(!segs)return;
  const g=new GB();
  for(const [A,B,level] of segs){
   const span=RailPhase.yardSpan(A,B,byTile);if(!span)continue;
   const [p,q]=span;
   const dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz);
   if(len<.01)continue;
   const point=(a,o,h)=>[a[0]-dz*o/len,a[1]+h,a[2]+dx*o/len];
   const strip=(u,v,h,col)=>g.quad(point(p,u,h),point(p,v,h),point(q,v,h),point(q,u,h),col);
   strip(-1.78,1.78,-.13,'#615c57');
   // Sleepers and contact wire share the segment's longitudinal slope.
   if(inside(p[0],p[2])||level===1&&Math.abs(p[0]+1600)<230){
    const at=(t,o,h)=>point([lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)],o,h);
    const n=Math.max(1,Math.round(len/.65));
    for(let j=0;j<n;j++){
     const a=j/n,b=(j+.36)/n;
     g.quad(at(a,-1.24,-.08),at(a,1.24,-.08),at(b,1.24,-.08),at(b,-1.24,-.08),'#423939')
    }
    strip(-.025,.025,5.08,'#29292c')
   }
   if(level)for(const o of [-1.78,1.78])g.quad(point(p,o,-.14),point(q,o,-.14),point(q,o,-.88),point(p,o,-.88),'#555b60');
   for(const o of [-.7175,.7175])strip(o-.055,o+.055,.02,'#ddd9cf');
   if(level&&len>4&&Math.floor(Math.abs(p[0]+p[2]))%7===0&&!(p[0]>-1510&&p[0]<-1225&&p[2]>-485&&p[2]<-338)){
    const h=Rebuild.surface(p[0],p[2]);
    if(p[1]>h+4&&!inside(p[0],p[2])&&h<7&&Math.abs(axis(p[0],p[2]))>65)g.bx(p[0],h,p[2],.68,p[1]-h-.18,.68,'#75716c')
   }
  }
  const mesh=g.mesh(MAT.vc,false);mesh.name='Surveyed yard track';G.add(mesh)
  if(t.i===-11&&t.j===-4)riverRail(G)
 }
 // Six surveyed upper tracks converge on four approaches over the river.
 // Support the whole fan on one slab following the two outer alignments.
 function riverRail(G){
  const selected=new Set(TRACK_PATHS[1].flatMap(r=>r[1])),g=new GB();
  const envelope=x=>{
   const hits=[];
   for(const i of selected){
    const path=Survey.data.rails[i][2];
    for(let k=1;k<path.length;k++){
     const [a,b]=path[k-1],[c,d]=path[k];
     if((a<=x)===(c<=x))continue;
     const z=lerp(b,d,(x-a)/(c-a));if(z> -488&&z< -335)hits.push(z)
    }
   }
   if(hits.length<2)return null;
   return [x,Math.min(...hits)-2.32,Math.max(...hits)+2.32]
  };
  const stone='#a49d90',metal='#455560';
  let prev=null;
  for(let x=-1510;x<=-1226;x+=2){
   const next=envelope(x);if(!next){prev=null;continue}
   const [,lo,hi]=next;
   if(prev){
    const p=(r,j,h)=>[r[0],deck+h,r[j]];
    for(const h of [-.23,-1.02])g.quad(p(prev,1,h),p(prev,2,h),p(next,2,h),p(next,1,h),'#6e706d');
    for(const j of [1,2]){
     const segment=(a,b,c)=>g.quad(p(prev,j,a),p(prev,j,b),p(next,j,b),p(next,j,a),c);
     segment(-1.02,-.23,metal);segment(-.23,.18,stone);
     segment(.46,.53,'#525455');segment(.84,.91,metal);
     if(x%4===0)g.box(x,deck+.4,next[j],.11,1.06,.11,metal)
    }
   }
   if([-1426,-1380,-1334].includes(x)){
    const mid=(lo+hi)/2,w=hi-lo-2;
    g.box(x,deck-1.38,mid,3.1,.84,w,stone);
    for(const side of [-1,1]){
     const z=mid+side*w*.36;
     g.bx(x,-1.2,z,2.5,deck-.52,3.2,stone);
     g.box(x,deck-2.05,z,2.88,.65,3.82,'#c2bdad');
     g.box(x,.78,z,3.65,1.28,4.3,'#807d78')
    }
   }
   prev=next
  }
  const m=g.mesh();m.name='Schuylkill · Regional Rail viaduct';G.add(m)
 }
 function station(t,G){
  function solid(x,z,w,d,y0,y1,ry=-.168){
   const wall=addCol(x,z,w/2,d/2,ry,'station');
   wall.y0=y0;wall.y1=y1;t.colO.push(wall)
  }
  // Reuse the game's limestone portico model. Stop its foundation at the
  // concourse so none of the old below-ground plinth cuts through the shed.
  const ref=SETDEF.find(s=>s.n==='30th Street Station');
  const facade=new GB(),hall=new T3.Group();
  ref.draw(facade,hall);
  for(let i=1;i<facade.p.length;i+=3)facade.p[i]=Math.max(-.25,facade.p[i]);
  hall.add(facade.mesh());hall.position.set(-1568,concourse,-356);
  hall.scale.set(2.84,34.75/21.3,2.48);hall.rotation.y=-.168;
  hall.name='William H. Gray III 30th Street Station';G.add(hall);
  solid(-1568,-356,85,119,concourse-.25,concourse+22);
  solid(-1568,-356,95,55,concourse-.25,concourse+34.75);
  const g=new GB(),stone='#aba394',steel='#485861',lamp='#ffefc3';
  function box(x,y,z,w,h,d,c,ry=-.168,glow=0){g.box(x,y,z,w,h,d,c,{ry,glow})}
  // A continuous slab, with its floor and soffit separate from the running rails.
  for(let j=0;j<19;j++){
   const z=-545+j*20,x=-1570-.17*(z+350);
   box(x,10.55,z,103,.56,20.4,stone);
   box(x,4.15,z,102,.32,20.4,'#686866');
   box(x,10.37,z,102,.46,.55,steel);
   for(let side of [-1,1]){
    box(x+side*50,7.45,z,1,6.45,20.4,stone);
    solid(x+side*50,z,1,20.4,4,10.5)
   }
  }
  // Platform axes derived from the five paired NEC tracks at z=-350.
  for(let x of islands){
   for(let j=0;j<12;j++){
    const z=-505+j*25,u=x-.17*(z+350);
    box(u,4.8,z,3.35,1.05,25.5,'#aea89e');
    for(let side of [-1,1])box(u+side*1.5,5.34,z,.21,.03,25.5,'#efb63a');
    solid(u,z,.46,.46,5.25,10.5);box(u,7.84,z,.46,5.1,.46,steel);box(u,9.94,z,.23,.12,14,lamp,-.168,1.6)
   }
  }
  // Signal cabinets, track numbers and extinguisher bands on the columns.
  const signs=new T3.Group();
  for(let i=0;i<islands.length;i++)for(let j=0;j<5;j++){
   const z=-492+j*58,x=islands[i]-.17*(z+350);
   box(x,9.04,z,1.86,.63,.18,'#17304b');
   box(x,8.7,z,1.86,.07,.18,'#e69e39');
   const tex=canvasTex(256,80,c=>{
    c.fillStyle='#15324e';c.fillRect(0,0,256,80);c.fillStyle='#ffffff';
    c.font='bold 48px sans-serif';c.textAlign='center';c.fillText((10-i*2)+'   |   '+(9-i*2),128,57)
   });
   const material=new T3.MeshBasicMaterial({map:tex});material.userData.own=true;
   for(const dir of [-1,1]){
    const m=new T3.Mesh(new T3.PlaneGeometry(1.82,.58),material);
    m.position.set(x+.018*dir,9.04,z+.11*dir);m.rotation.y=-.168+(dir===1?0:Math.PI);signs.add(m)
   }
   box(x,6.5,z,.48,.19,.48,'#b44d3c')
  }
  G.add(signs);
  // Three island platforms between the six surveyed upper tracks.
  for(let Z of upperPlatforms){
   const z=Z-.165*125;
   box(-1625,deck+.24,z,209,1.35,6.1,'#b3ada3',-.163);
   for(const side of [-1,1])box(-1625,deck+.93,z+side*2.88,209,.04,.23,'#f0bf49',-.163);
   box(-1625,deck+5.3,z,198,.34,7.2,'#55626a',-.163);
   for(let i=-90;i<=90;i+=15)box(-1625+i,deck+3,z+.165*i,.25,4.3,.25,steel)
  }
  const m=g.mesh(MAT.vc,false);m.name='30th Street • concourse & train shed';G.add(m)
 }
 return {prepare,grade,draw,omit,floor,counts}
})();
