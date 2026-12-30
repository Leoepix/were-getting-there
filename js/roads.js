/* Municipal curb boundaries and on-street markings. The bike alignment
   already contains the measured lateral offset. Never offset it a second
   time. X is east and Z is south, so (-dz, dx) points to travel right. */
const StreetsPhase=(()=>{
 const white='#f1eee0',paint='#e6b852';
 let lookup;
 function network(){
  if(!lookup)lookup=new Map(Geography.graph.street.map(r=>[r[0],r]));
  return lookup
 }
 // Use the same footprint to fill asphalt, clip its paint and place posts.
 // Page padding is shared through Survey.at. An unrelated curb entering a
 // tile cannot change the width of a street elsewhere in the tile.
 const masks=new WeakMap();
 function replacement(x,z){
  return typeof Interchange!=='undefined'&&Interchange.contains(x,z)||
         typeof StationRoads!=='undefined'&&StationRoads.inside(x,z)
 }
 // The cut owns its full roadbed and the bridges spanning it. Test
 // section coordinates, not whole street IDs, which can extend far beyond it.
 function inCut(x,z){return x>=-1096&&x<=824&&Math.abs(z+633-.166*x)<=25}
 function filterTransit(data){
  if(!data)return data;
  const keep=([a,b])=>!inCut((a[0]+b[0])/2,(a[2]+b[2])/2);
  if(data.main?.length)data.main=data.main.filter(seg=>{
   const [a,b]=seg;
   // Keep the entire segment spanning the eastern lip. The lower road
   // mesh occludes the excess, while the outside lanes meet it exactly.
   return keep(seg)||Math.max(a[0],b[0])>=824
  });
  // Include endpoints for bridges. A short terminal section can otherwise
  // survive as an isolated strip where it leaves an upper street.
  if(data.way?.length)data.way=data.way.filter(seg=>{
   const [a,b,,bridge]=seg;
   return keep(seg)&&!(bridge&&(inCut(a[0],a[2])||inCut(b[0],b[2])))
  });
  return data
 }
 const widths=[14,14,12,9,6.8,4.5];
 function inPolygon(rings,x,z){
  let inside=false;
  for(const ring of rings)for(let j=0,k=ring.length-1;j<ring.length;k=j++){
   const [a,b]=ring[j],[u,v]=ring[k];
   if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
  }
  return inside
 }
 function paved(x,z){
  return Survey.at(x,z)?.pave?.some(r=>inPolygon(r,x,z))||false
 }
 // Curb polygons stop at the trench. Recover a section from the same
 // feature on the approaches, never from the side of an adjacent tile.
 const sections=new Map();
 function deckSection(id,r){
  if(sections.has(id))return sections.get(id);
  const road=network().get(id)?.[6]||[],left=[],right=[];
  for(let j=1;j<road.length;j++){
   const [a,b]=road[j-1],dx=road[j][0]-a,dz=road[j][1]-b,L=Math.hypot(dx,dz);
   for(let d=4;d<L;d+=8){
    const x=a+dx*d/L,z=b+dz*d/L;
    if(Math.abs(x)>1250||z> -300||z< -1040||!paved(x,z))continue;
    for(const sign of [-1,1]){
     let reach=.5;
     while(reach<=r*1.9&&paved(x-sign*dz*reach/L,z+sign*dx*reach/L))reach+=.5;
     // Discard readings taken in open intersections and curb return tips.
     if(reach>r*.52&&reach<=r*1.9)(sign<0?left:right).push(reach-.25)
    }
   }
  }
  const median=values=>values.sort((a,b)=>a-b)[values.length>>1]??r;
  const lo=median(left),hi=median(right),out=[(lo+hi)/2,(hi-lo)/2];
  sections.set(id,out);return out
 }
 function onRoad(D,x,z){
  const mask=masks.get(D);
  if(!mask)return true;
  if(paved(x,z))return true;
  return mask.fills.some(([a,b,c,d,r])=>{
   const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
   return (a+t*u-x)**2+(b+t*v-z)**2<=r*r
  })
 }
 // At the Parkway the roadbed is missing from Curbs over Vine Street.
 // Reconstruct one central slab, not one narrow strip per traffic direction.
 // These sections are in metres along and across the Parkway from 20th St.
 // Widths follow returns at stations -30, +65 and +140 on either bank.
 const parkwayLinks=new Set([12304,13021,12254,13022,10988,10993]);
 const local=(s,d)=>[-720-.72*s+.694*d,-732-.694*s-.72*d];
 const parkwayTile=t=>t.i>=-8&&t.i<=-5&&t.j>=-8&&t.j<=-5;
 function parkwayBase(addRing,fills){
  const strip=(points,w)=>{
   for(let i=1;i<points.length;i++)fills.push([...points[i-1],...points[i],w/2])
  };
  const profile=[[-12,-12.8,15.5],[6,-11.7,14],[36,-11,13.35],[74,-11,13.3]];
  addRing([...profile.map(([s,a])=>local(s,a)),...profile.slice().reverse().map(([s,,b])=>local(s,b))]);
  addRing([[-25,2.4],[-10,2.2],[-10,15.6],[-25,16.8]].map(([s,d])=>local(s,d)));
  // The short right turn from 20th occupies the northeast corner.
  addRing([[-3,11.5],[27,11.5],[30,16],[22,21],[11,24],[7,18]].map(([s,d])=>local(s,d)));
  strip([[-723.94,-710.46],[-746.95,-721.72],[-764.9,-735.72],[-776.07,-746.17],[-783.93,-753.83],[-807,-776.55]],8.85);
  strip([[-724,-710.4],[-720.33,-724.55],[-716.08,-738.76],[-709.45,-765.61]],11.7)
 }
 function parkwayLines(g,line){
  g.save();g.lineCap='butt';
  // The public centerlines are separate one-way features on a common
  // pavement. Keep both directions on the same divider through the bend.
  // 20th St cuts obliquely across the Parkway. In the local frame
  // the street centre is at station .554*d - 2.2, from its GIS endpoints.
  function crossing(d,side,delta=0){return local(.554*d-2.2+side*(9+delta),d)}
  for(const side of [-1,1]){
   const stripe=(offset,width,color)=>{
    const d=1.24+offset*side;
    if(offset>.2)line([local(-32,1.45+offset*side*1.16),crossing(d,-1,3)],width,color);
    line([crossing(d,1,3),local(48,1.18+offset*side),local(136,1.07+offset*side*1.01),
     local(offset<.2?164:169,1.12+offset*side*1.04)],width,color)
   };
   stripe(.18,.19,paint);
   stripe(11.48,.17,white);
   g.setLineDash([3,7]);
   for(const offset of [3.93,7.71])stripe(offset,.18,white);
   g.setLineDash([]);
   // Crosswalks run completely across the carriageway. Only approaching
   // traffic stops. The raised median resumes east of the intersection.
   for(let i=-10;i<=10;i++){
    const d=1.24+i*1.08;
    line([crossing(d,side,-1.13),crossing(d,side,1.13)],.55,white)
   }
   line([crossing(1.24-.35*side,side,2.48),crossing(1.24-11.55*side,side,2.48)],.4,white)
  }
  g.restore()
 }
 // The source pairs bikeside=Both with grouping="one-way, one side"
 // on these one-way service drives. Use only the travel-right line.
 const parkwayBikes=new Set([1683,1687,2037,2059,2071,2170]);
 function bikeRows(D){
  return (D.transit?.bike||[]).filter(row=>row[4]!==-1||!parkwayBikes.has(row[3])).map(row=>{
   // Join the two offset service-drive paths around the corner at 20th.
   if(row[3]!==2170||row[6]!==0)return row;
   const copy=row.slice();
   copy[2]=[[-725.34,-707.6],[-723.3,-706.63],[-721.12,-705.85],...row[2].slice(1)];
   return copy
  })
 }
 function pavement(t,D,g,line){
  const path=new Path2D(),fills=[],asphalt='#43444a';
  masks.set(D,{path,fills,parkway:parkwayTile(t)});
  // Normalize winding, so a fallback strip overlapping a polygon does not
  // punch a hole at an intersection when the canvas applies nonzero fill.
  function addRing(ring,hole=false){
   if(ring.length<3)return;
   let area=0;
   for(let j=0,k=ring.length-1;j<ring.length;k=j++)
    area+=ring[k][0]*ring[j][1]-ring[j][0]*ring[k][1];
   if((area<0)!==hole)ring=ring.slice().reverse();
   path.moveTo(...ring[0]);
   for(let j=1;j<ring.length;j++)path.lineTo(...ring[j]);path.closePath()
  }
  for(const polygon of D.pave||[])polygon.forEach((ring,j)=>addRing(ring,j>0));
  if(parkwayTile(t))parkwayBase(addRing,fills);
  const upper=!!Rebuild.vine.mesh[tkey(t.i,t.j)];
  // Fill unsupported longitudinal spans only. The municipal polygons
  // intentionally break at bridges, so surface streets must span the gap.
  for(const [cls,points,id,kind] of D.s){
   if(id===13644||parkwayLinks.has(id))continue;
   const express=kind==='EXPY'||kind==='RAMP';
   const owned=(a,b)=>express&&(inCut(a,b)||typeof Interchange!=='undefined'&&Interchange.contains(a,b));
   const r=(widths[cls]||3)/2;
   for(let j=1;j<points.length;j++){
    const [x,z]=points[j-1],[X,Z]=points[j],u=X-x,v=Z-z,L=Math.hypot(u,v);
    if(L<.03)continue;
    const steps=Math.ceil(L/1.6),nx=-v/L,nz=u/L;
    let start=-1;
    for(let k=0;k<=steps;k++){
     const f=(k+.5)/steps,a=x+u*f,b=z+v*f;
     const covered=owned(a,b);
     const missing=k<steps&&!covered&&!paved(a,b)&&!(paved(a+nx*r,b+nz*r)&&paved(a-nx*r,b-nz*r));
     if(missing&&start===-1)start=k;
     if(!missing&&start!==-1){
      const p=start/steps,q=k/steps;
      if((q-p)*L>1.8||start===0&&k===steps){
       const [half,offset]=upper&&!express?deckSection(id,r):[r,0];
       const ox=x+nx*offset,oz=z+nz*offset;
       // Square the ends beside the 3D ramp so a round cap cannot run
       // half a carriageway past the transition.
       const flatA=owned(x+u*(p-1/L),z+v*(p-1/L)),flatB=owned(x+u*(q+1/L),z+v*(q+1/L));
       fills.push([ox+u*p,oz+v*p,ox+u*q,oz+v*q,half,flatA,flatB])
      }
      start=-1
     }
    }
   }
  }
  for(const [a,b,c,d,r,flatA,flatB] of fills){
   if(flatA||flatB){g.save();g.lineCap='butt'}
   line([[a,b],[c,d]],2*r+3.4,'#c8bfb0');
   if(flatA||flatB)g.restore();
   const angle=Math.atan2(d-b,c-a);
   path.moveTo(a+Math.sin(angle)*r,b-Math.cos(angle)*r);
   if(flatB){
    path.lineTo(c+Math.sin(angle)*r,d-Math.cos(angle)*r);
    path.lineTo(c-Math.sin(angle)*r,d+Math.cos(angle)*r)
   }else path.arc(c,d,r,angle-Math.PI/2,angle+Math.PI/2);
   if(flatA)path.lineTo(a-Math.sin(angle)*r,b+Math.cos(angle)*r);
   else path.arc(a,b,r,angle+Math.PI/2,angle+1.5*Math.PI);
   path.closePath()
  }
  g.fillStyle=asphalt;g.fill(path)
 }
 function majorPaint(g,D,line){
  if(!D.s?.length)return;
  const records=network();
  // Match the real endpoints of each feature, not the edges of its tile clip.
  // Use position as well as node ID. Some IDs occur at distant intersections.
  const junctions=new Map(),paths=[];
  for(const [cls,path,fid,kind] of D.s){
   const row=records.get(fid);
   if(!row||parkwayLinks.has(fid)||kind==='EXPY'||kind==='RAMP'||cls<2||cls>5||path.length<2)continue;
   const full=row[6],ends=[];
   for(const e of [0,1]){
    const [x,z]=path[e?path.length-1:0],ref=full[e?full.length-1:0];
    if(Math.hypot(x-ref[0],z-ref[1])>.03){ends.push(null);continue}
    const key=row[2+e]+'@'+x.toFixed(1)+','+z.toFixed(1);
    if(!junctions.has(key))junctions.set(key,new Set());
    junctions.get(key).add(row[1]);ends.push(junctions.get(key))
   }
   if((cls===2||cls===3)&&row[4]==='B')paths.push([path,ends,fid])
  }
  g.save();g.lineCap='butt';
  for(const [path,ends,fid] of paths){
   let total=0;
   for(let i=1;i<path.length;i++)total+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
   if(total<.1)continue;
   // Preserve a clear intersection box, including the crosswalk band.
   const start=fid===10995&&ends[0]?37:ends[0]?.size>1?11:0,stop=total-(ends[1]?.size>1?11:0);
   let s=0;
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],a=u-x,b=v-z,L=Math.hypot(a,b);
    if(L<.001)continue;
    const pt=(d,o)=>[x+(a*(d-s)-b*o)/L,z+(b*(d-s)+a*o)/L];
    const p=Math.max(s,start),q=Math.min(s+L,stop);
    if(q>p)for(const o of [-.16,.16])line([pt(p,o),pt(q,o)],.135,paint);
    if(total>24)for(const d of [start?8.5:-1,stop<total?total-8.5:-1]){
     if(d<s||d>=s+L)continue;
     const [X,Z]=pt(d,0);
     // The south service drive overlaps Winter at this corner. Avoid a
     // second crosswalk on top of its cycle strip.
     if(X>-743&&X<-708&&Z>-725&&Z<-691)continue;
     for(let k=-3;k<=3;k++)line([pt(d-1.15,k),pt(d+1.15,k)],.48,white)
    }
    s+=L
   }
  }
  g.restore()
 }
 function bikePaint(g,D,line){
  const mask=masks.get(D);
  if(mask){g.save();g.clip(mask.path)}
  majorPaint(g,D,line);
  if(mask?.parkway)parkwayLines(g,line);
  for(const [kind,width,path,,,,station=0] of bikeRows(D)){
   if(kind==='Sharrow'||kind==='Bus/Bike Lane'||kind==='Shared Use Sidepath')continue;
   const separated=kind.includes('Separated');
   g.save();g.lineCap='butt';g.lineDashOffset=-station;
   if(kind.includes('Advisory'))g.setLineDash([2,2]);
   line(path,width+(separated?.72:.36),white);
   g.setLineDash([]);
   line(path,width,separated?'#277866':'#41655d');
   if(width>2.5){g.setLineDash([2,3]);line(path,.16,paint)}
   g.restore()
  }
  if(mask?.parkway){
   // Carry the cycle turn through the 20th Street intersection inside
   // its paved footprint. Leave dashed gaps at the crossing.
   const turn=[[-713,-742.29],[-711.6,-744.2],[-710.7,-747],[-706.7,-762],[-706.5,-765],[-707.51,-767.66]];
   g.save();g.lineCap='butt';g.setLineDash([2.2,1.3]);
   line(turn,1.95,white);line(turn,1.59,'#41655d');g.restore()
  }
  if(mask)g.restore();
  // A recorded off-street sidepath is outside the carriageway by design.
  for(const [kind,width,path] of bikeRows(D))if(kind==='Shared Use Sidepath'){
   line(path,width+.36,'#d2c8ac');line(path,width,'#897f70')
  }
 }
 // Submit glyphs with the curb batch. Drawing a bicycle on the tile's
 // three-pixel-per-metre ground texture alone loses its wheels and frame.
 function bicycle(g,x,z,ux,uz,h,shared){
  // Sample the local slope once per symbol, keeping paint on sloped streets.
  const dy=(a,b)=>((Rebuild.sample(x+a,z+b)??h)-(Rebuild.sample(x-a,z-b)??h))/2;
  const along=dy(ux,uz),cross=dy(-uz,ux);
  const pt=(a,b)=>[x+ux*a-uz*b,h+a*along+b*cross,z+uz*a+ux*b];
  function stroke(a,b,c,d,width=.085){
   const scale=width*.5/Math.hypot(c-a,d-b),s=(d-b)*scale,t=(a-c)*scale;
   g.quad(pt(a+s,b+t),pt(a-s,b-t),pt(c-s,d-t),pt(c+s,d+t),white)
  }
  // Side silhouette across the lane, stretched along its longitudinal axis.
  for(const offset of [-.35,.35]){
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5,b=(j+1)*Math.PI/5;
    stroke(-.24+.36*Math.cos(a),offset+.225*Math.sin(a),-.24+.36*Math.cos(b),offset+.225*Math.sin(b),.065)
   }
  }
  stroke(-.24,-.35,.22,-.17);stroke(.22,-.17,-.24,0);stroke(-.24,0,-.24,-.35);
  stroke(.22,-.17,.22,.23);stroke(.22,.23,-.24,0);
  stroke(-.24,.35,.44,.17);stroke(.44,.17,.44,.33);
  stroke(.27,-.27,.27,-.08);
  for(const a of shared?[.85,1.49]:[1.42]){
   stroke(a-.42,-.39,a,0,.13);stroke(a,0,a-.42,.39,.13)
  }
  if(!shared)stroke(.75,0,1.37,0,.13)
 }
 function nearCrossing(D,x,z,dx,dz){
  for(const [cls,path] of D.s){
   if(cls>5)continue;
   for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1],a=path[i][0]-u,b=path[i][1]-v,L=a*a+b*b;
    if(L<.001||(a*dx+b*dz)**2>.66*L)continue;
    const f=Math.max(0,Math.min(1,((x-u)*a+(z-v)*b)/L));
    if((x-u-a*f)**2+(z-v-b*f)**2<49)return true
   }
  }
  return false
 }
 function furniture(t,D,g,at){
  for(const [kind,width,path,id,side=0,travel=1,station=0] of bikeRows(D)){
   const protect=kind==='On-Street Separated Bike Lane'&&Math.abs(side)===1;
   const shared=kind==='Sharrow'||kind==='Bus/Bike Lane';
   let s=station;
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],L=Math.hypot(u-x,v-z);
    if(L<.001)continue;
    const dx=(u-x)/L,dz=(v-z)/L;
    // The station value belongs to the complete facility. A clipped piece
    // does not start a fresh sequence of flexible posts or pavement symbols.
    for(let k=Math.max(0,Math.ceil((s-4)/8));4+8*k<s+L;k++){
     const d=4+8*k-s,a=x+dx*d,b=z+dz*d;
     const mark=k%4===2;
     if((!mark&&!protect)||replacement(a,b)||nearCrossing(D,a,b,dx,dz))continue;
     if(kind!=='Shared Use Sidepath'&&!onRoad(D,a,b))continue;
     if(protect){
      const o=side*(width/2+.19),X=a+dz*o,Z=b-dx*o;
      if(at(X,Z)&&!replacement(X,Z)&&onRoad(D,X,Z)){
       const h=Rebuild.sample(X,Z);
       if(h!==null){
        g.cyl(X,h,Z,.135,.075,'#373837');
        g.cyl(X,h+.075,Z,.052,.8,white);
        g.cyl(X,h+.6,Z,.054,.11,'#c7b675')
       }
      }
     }
     if(!mark||!at(a,b))continue;
     for(const direction of width>2.5?[1,-1]:[travel]){
      const offset=width>2.5?direction*width*.25:0,X=a-dz*offset,Z=b+dx*offset;
      if(kind!=='Shared Use Sidepath'&&(!onRoad(D,X+dx*direction*1.45,Z+dz*direction*1.45)||!onRoad(D,X-dz*.6,Z+dx*.6)||!onRoad(D,X+dz*.6,Z-dx*.6)))continue;
      const h=Rebuild.sample(X,Z);
      if(h!==null)bicycle(g,X,Z,dx*direction,dz*direction,h+.034,shared)
     }
    }
    s+=L
   }
  }
 }
 function curbs(t,D,g){
  const left=128*t.i,top=128*t.j;
  for(const polygon of D.pave||[])for(const ring of polygon){
   for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
    if(L<.04)continue;
    // Clip the padded pavement rings to the exact tile. Reject synthetic
    // closure edges in the 25 cm margin instead of extruding them.
    let lo=0,hi=1;
    for(const [d,p] of [[dx,x-left],[dz,z-top]]){
     if(!d){if(p<0||p>=128)hi=-1;continue}
     const a=-p/d,b=(128-p)/d;
     lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
    }
    if((hi-lo)*L<.005)continue;
    const n=Math.ceil((hi-lo)*L/2.8),nx=-dz/L*.095,nz=dx/L*.095;
    const edge=j=>{
     const f=lo+(hi-lo)*j/n,a=x+dx*f,b=z+dz*f,h=Rebuild.sample(a,b);
     if(h===null||inCut(a,b)||replacement(a,b)||typeof Winter!=='undefined'&&Winter.skipCurb?.(a,b))return null;
     return [[a-nx,h+.125,b-nz],[a+nx,h+.125,b+nz],[a-nx,h-.085,b-nz],[a+nx,h-.085,b+nz]]
    };
    let prev=edge(0);
    for(let j=1;j<=n;j++){
     const cur=edge(j);
     if(prev&&cur&&Math.abs(prev[0][1]-cur[0][1])<.65){
      g.quad(prev[0],prev[1],cur[1],cur[0],'#d8d2c3');
      g.quad(prev[0],cur[0],cur[2],prev[2],'#9c9991');
      g.quad(cur[1],prev[1],prev[3],cur[3],'#9c9991')
     }
     prev=cur
    }
   }
  }
 }
 function build(t,D){
  const g=new GB(),left=128*t.i,top=128*t.j;
  const at=(x,z)=>x>=left&&x<left+128&&z>=top&&z<top+128;
  curbs(t,D,g);
  furniture(t,D,g,at);
  if(g.p.length){
   const m=g.mesh(undefined,false);
   m.name='Curbs and cycle facilities';m.receiveShadow=true;t.group.add(m)
  }
 }
 return {pavement,bikePaint,build,filterTransit}
})();
