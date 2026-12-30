/* Only the rail renderer owns visible ties, ballast and rolling surfaces.
   The GIS overlay has no altitude or tunnel flag, so it fills gaps only. */
const RailPhase=(()=>{
 const box=[-2176,-1408,-1152,512];
 // [OSM x,z, municipal x,z, shared rail head height]. These boundary
 // intersections use the matched corridor survey and transport snapshot.
 // Never tie two branches to a single nearby point at a turnout.
 const ties=[
  [-1152,-329.88,-1152,-330.614,17.82],
  [-1152,-334.27,-1152,-335.037,17.82],
  [-1152,-339.35,-1152,-340.268,17.82],
  [-1152,-345.38,-1152,-346.574,17.82],
  [-1927.57,-1408,-1927.386,-1408,10.82],
  [-1972.39,-1408,-1972.171,-1408,11.79],
  [-1966.38,-1408,-1966.87,-1408,11.67],
  [-2023.42,-1408,-2022.748,-1408,17.47],
  [-2027.54,-1408,-2028.06,-1408,17.55],
  [-1921.91,-1408,-1921.85,-1408,10.73],
  [-1926.02,-1408,-1926.796,-1408,10.81],
  [-1944.71,-1408,-1945.362,-1408,20.88],
  [-2048.81,-1408,-2049.448,-1408,17.37],
  [-2054.69,-1408,-2053.602,-1408,17.14],
  [-1786.91,512,-1786.594,512,4.34],
  [-1781.95,512,-1781.296,512,4.34],
  [-2176,371.96,-2176,372.797,4.85],
  [-2176,396.67,-2176,393.494,4.84],
  [-2176,417.12,-2176,415.152,13.74],
  [-2169.19,512,-2169.267,512,5.748],
  [-2160.31,512,-2159.544,512,5.748]
 ];
 function clip(a,b,[x,z,X,Z]){
  let lo=0,hi=1;
  for(const [i,min,max] of [[0,x,X],[2,z,Z]]){
   const d=b[i]-a[i];
   if(!d){if(a[i]<min||a[i]>max)return null;continue}
   const u=(min-a[i])/d,v=(max-a[i])/d;
   lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
  }
  return hi-lo>1e-6?[lo,hi].map(t=>a.map((v,i)=>lerp(v,b[i],t))):null
 }
 // Follow the original graph inside the yard. Blend to surveyed tie grades
 // on its approaches, retaining distinct elevations across flyovers.
 let yard;
 function yardSpan(a,b,byTile){
  if(!yard||yard.source!==byTile){
   const nodes=new Map(),spans=new WeakMap();
   const node=(p,l)=>{
    const k=l+':'+p.map(x=>x.toFixed(3)).join(':');
    if(!nodes.has(k))nodes.set(k,{point:p,adj:[],sum:0,weight:0});
    return nodes.get(k)
   };
   for(const list of byTile.values())for(const [u,v,l] of list){
    const pair=clip(u,v,box);if(!pair)continue;
    const p=node(pair[0],l),q=node(pair[1],l),d=Math.hypot(p.point[0]-q.point[0],p.point[2]-q.point[2]);
    p.adj.push([q,d]);q.adj.push([p,d]);spans.set(u,[p.point,q.point])
   }
   // Follow the track rather than selecting the nearest gate in plan.
   // Nearby routes with different levels must never exchange heights.
   for(const [,,x,z,h] of ties){
    const root=[...nodes.values()].find(n=>Math.hypot(n.point[0]-x,n.point[2]-z)<.002);
    if(!root)continue;
    const queue=[[root,0]],seen=new Map();
    for(let i=0;i<queue.length;i++){
     const [n,d]=queue[i];
     if(d>=210||seen.get(n)<=d)continue;
     seen.set(n,d);
     for(const [q,l] of n.adj)if(!(seen.get(q)<=d+l))queue.push([q,d+l])
    }
    for(const [n,d] of seen){
     const w=(1-smooth(0,210,d))/Math.max(.000001,d*d);
     n.sum+=w*(h-.02);n.weight+=w;n.d=Math.min(n.d??Infinity,d)
    }
   }
   for(const n of nodes.values())if(n.weight)n.point[1]=lerp(n.sum/n.weight,n.point[1],smooth(0,210,n.d));
   // Remove abrupt grade changes at switch nodes. Hold boundary controls
   // fixed by limiting the height envelope before raising low samples.
   const low=[],high=[];
   for(const n of nodes.values())if(n.d===0){n.ceiling=n.point[1];low.push(n)}
   for(let i=0;i<low.length;i++){
    const n=low[i];
    for(const [q,d] of n.adj)if(q.d!==0&&(q.ceiling??Infinity)>n.ceiling+.06*d){
     q.ceiling=n.ceiling+.06*d;low.push(q)
    }
   }
   for(const n of nodes.values()){
    n.point[1]=Math.min(n.point[1],n.ceiling??Infinity);high.push(n)
   }
   for(let i=0;i<high.length;i++){
    const n=high[i];
    for(const [q,d] of n.adj)if(q.d!==0&&q.point[1]<n.point[1]-.06*d){
     q.point[1]=n.point[1]-.06*d;high.push(q)
    }
   }
   yard={source:byTile,spans}
  }
  return yard.spans.get(a)
 }
 function dist2(x,z,a,b){
  const u=b[0]-a[0],v=b.at(-1)-a.at(-1),s=clamp(((x-a[0])*u+(z-a.at(-1))*v)/(u*u+v*v||1));
  return (a[0]+s*u-x)**2+(a.at(-1)+s*v-z)**2
 }
 // Build one local graph including a complete 128 m margin. Propagation
 // stops before the edge of the margin, so adjacent tiles agree exactly.
 function build(t,D){
  if(!D.transit?.track?.length&&!D.rail?.length)return;
  const g=new GB(),nodes=new Map(),spans=[],fallback=[],trams=[],x0=t.i*128,z0=t.j*128;
  function node(p,mode,name){
   const [x,h,z]=p,id=mode+':'+x+':'+z+':'+h;
   let n=nodes.get(id);
   if(!n){
    const ground=Rebuild.surface(x,z);
    n={x,z,y:ground,ground,edges:[],dx:0,dz:0};
    if(mode==='rail'){
     const gate=ties.find(v=>v[0]===x&&v[1]===z);
     if(gate)n.gate=gate
    }
    nodes.set(id,n)
   }
   n.y=Math.max(n.y,h);
   if(name?.includes('PATCO')&&x>=1450&&x<=2520&&Math.abs(z-East.center(x))<36){
    const side=Math.sign(z-East.center(x)),blend=smooth(1450,1600,x);
    n.deck=lerp(n.y,East.height(x)-.55,blend);
    // Leave the tower feet outside both running rails.
    n.dz=blend*(East.center(x)+side*19.55-z)
   }
   return n
  }
  for(let i=t.i-1;i<=t.i+1;i++)for(let j=t.j-1;j<=t.j+1;j++){
   const src=Survey.data.tiles[tkey(i,j)]?.transit;
   if(!src)continue;
   for(const [a,b,,bridge,s,mode,name] of src.track){
    if(Math.min(a[0],b[0])>x0+210||Math.max(a[0],b[0])<x0-82||
       Math.min(a[2],b[2])>z0+210||Math.max(a[2],b[2])<z0-82)continue;
    const len=Math.hypot(a[0]-b[0],a[2]-b[2]);if(len<.01)continue;
    const u=node(a,mode,name),v=node(b,mode,name);
    u.edges.push([v,len]);v.edges.push([u,len]);
    if(i===t.i&&j===t.j)spans.push([u,v,mode,bridge,s,name]);
    if(mode==='tram')trams.push([a,b]);
    if(mode!=='tram'&&a[0]>=x0-20&&a[0]<x0+148&&a[2]>=z0-20&&a[2]<z0+148)fallback.push([a,b])
   }
  }
  const queue=[];
  for(const n of nodes.values()){
   if(n.gate){
    const [x,z,u,v,y]=n.gate;
    queue.push([n,0,u-x,v-z,y-.146]);
   }else if(n.deck!==undefined)n.y=n.deck
  }
  for(let i=0;i<queue.length;i++){
   const [n,d,dx,dz,y]=queue[i];
   if(d>=72||n.d<=d)continue;
   n.d=d;n.dx=dx*(1-smooth(0,24,d));n.dz=dz*(1-smooth(0,24,d));
   n.y=lerp(y,n.original??=n.y,smooth(0,72,d));
   for(const [q,len] of n.edges)if(q.d===undefined||q.d>d+len)queue.push([q,d+len,dx,dz,y])
  }
  // At an ordinary joint both segments use the same miter. At a switch
  // the next route is ambiguous, so share the center and overlap ballast.
  function end(n,q){
   const x=n.x+n.dx,z=n.z+n.dz;
   let u=q.x+q.dx-x,v=q.z+q.dz-z,l=Math.hypot(u,v)||1;
   u/=l;v/=l;
   let nx=-v,nz=u;
   if(n.edges.length===2){
    const r=n.edges[n.edges[0][0]===q?1:0][0];
    const i=x-r.x-r.dx,j=z-r.z-r.dz,L=Math.hypot(i,j)||1;
    const dot=(i*u+j*v)/L;
    if(dot>.15){nx=(nx-j/L)/(1+dot);nz=(nz+i/L)/(1+dot)}
   }
   return [x,n.y,z,nx,nz]
  }
  function draw(a,b,mode,bridge,s){
   const len=Math.hypot(b[0]-a[0],b[2]-a[2]);if(len<.01)return;
   const pt=(f,o,h)=>[lerp(a[0]+a[3]*o,b[0]+b[3]*o,f),lerp(a[1],b[1],f)+h,lerp(a[2]+a[4]*o,b[2]+b[4]*o,f)];
   const strip=(u,v,h,col,l=0,r=1)=>g.quad(pt(l,u,h),pt(l,v,h),pt(r,v,h),pt(r,u,h),col);
   const face=(o,h,H,col)=>g.quad(pt(0,o,h),pt(0,o,H),pt(1,o,H),pt(1,o,h),col);
   const tram=mode==='tram'&&!bridge,edge=1.74;
   if(!tram){
    strip(-edge,edge,.046,'#756c63');
    // Clip the ends of sleepers at segment cuts without losing a piece.
    for(let d=Math.floor(s/.68)*.68-s;d<len;d+=.68)if(d+.23>0)
     strip(-1.22,1.22,.074,'#403c39',Math.max(0,d/len),Math.min(1,(d+.23)/len))
   }
   for(const side of [-1,1]){
    const o=.7175*side;
    strip(o-.075,o+.075,tram?.026:.095,'#383738');
    strip(o-.044,o+.044,tram?.042:.146,'#d8d5ca');
    if(!tram){face(o-.042,.088,.146,'#655c54');face(o+.042,.146,.088,'#655c54')}
    if(bridge){
     face(side*edge,-.77,.1,'#74787d');
     face(side*(edge-.12),-.61,-.18,'#4d5963')
    }
   }
   if(bridge)strip(-edge,edge,-.77,'#60666a')
  }
  for(const [u,v,m,b,s,name] of spans){
   const a=end(u,v),c=end(v,u);c[3]*=-1;c[4]*=-1;
   // Paired lines above West Market Street. Emit one bent from the
   // eastbound track only, with legs beyond the carriageway. Reject sites
   // at intersections, inside structures, or beside a large grade change.
   if(name==='Market-Frankford Line'&&b&&a[0]<-3000&&c[0]>a[0]&&Math.abs(c[2]-a[2])<(c[0]-a[0])*.45){
    const L=Math.hypot(c[0]-a[0],c[2]-a[2]),d=Math.ceil((s-10)/28)*28+10-s;
    if(d>=0&&d<L){
     const dx=(c[0]-a[0])/L,dz=(c[2]-a[2])/L;
     const x=lerp(a[0],c[0],d/L)+1.75*dz,z=lerp(a[2],c[2],d/L)-1.75*dx;
     const y=lerp(a[1],c[1],d/L)-.85,ry=-Math.atan2(dz,dx);
     const legs=[-1,1].map(sign=>{
      const px=x-sign*dz*10.8,pz=z+sign*dx*10.8;
      const h=Rebuild.sample(px,pz),tile=Survey.at(px,pz);
      if(h==null||y-h<5||!tile||tile.s.some(([,path])=>path.some((q,i)=>i&&dist2(px,pz,path[i-1],q)<36)))return null;
      if(tile.b.some(([,rings])=>rings[0].some((q,i,r)=>dist2(px,pz,q,r[(i+1)%r.length])<2.25)))return null;
      return [px,pz,h]
     });
     if(legs.every(Boolean)){
      g.box(x,y-.4,z,.7,1,22.5,'#46626b',{ry});
      for(const [px,pz,h] of legs){
       g.bx(px,h-.4,pz,.56,y-h+.3,.56,'#536f77',{ry});
       g.bx(px,h-.4,pz,.96,1.05,.96,'#918c80',{ry});
       const col=addCol(px,pz,.36,.36,ry,'el support');
       col.y0=h-.4;col.y1=y;t.colO.push(col)
      }
     }
    }
   }
   draw(a,c,m,b||Math.min(u.y-u.ground,v.y-v.ground)>1.7,s)
  }
  // City-only spurs are useful in freight yards. Discard submerged,
  // tunnel-adjacent or redundant spans instead of stamping all GIS paths.
  if(!(x0>=box[0]&&x0<box[2]&&z0>=box[1]&&z0<box[3])){
   for(const [path] of D.rail||[])for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[X,Z]=path[i];
    const seg=clip([x,0,z],[X,0,Z],[x0,z0,x0+128,z0+128]);if(!seg)continue;
    const [a,b]=seg,dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    if(len<.1||a[0]===x0+128&&b[0]===x0+128||a[2]===z0+128&&b[2]===z0+128)continue;
    const n=Math.ceil(len/4),point=f=>{
     const u=a[0]+f*dx,v=a[2]+f*dz;return [u,Rebuild.surface(u,v),v,-dz/len,dx/len]
    };
    for(let j=0;j<n;j++){
     const [u,h,v]=point((j+.5)/n);
     if(h<.15||fallback.some(([p,q])=>dist2(u,v,p,q)<81)||
        D.transit?.buried?.some(([p,q])=>dist2(u,v,p,q)<144))continue;
     const p=point(j/n),q=point((j+1)/n);
     if(Math.abs(p[1]-q[1])>=len/n*.1)continue;
     // The City layer also holds 130 km of trolley track laid in streets.
     // Those rails sit flush in the paving, without ties or ballast.
     const paved=(D.s||[]).some(([,way])=>way.some((c,i)=>{
      if(!i)return false;
      const e=way[i-1],dd=dist2(u,v,e,c),ex=c[0]-e[0],ez=c[1]-e[1];
      return dd<20||dd<49&&Math.abs(ex*dx+ez*dz)>.94*Math.hypot(ex,ez)*len
     }));
     if(paved&&trams.some(([p,q])=>dist2(u,v,p,q)<9))continue;
     draw(p,q,paved?'tram':'rail',false,j*len/n)
    }
   }
  }
  if(g.p.length){
   const mesh=g.mesh();mesh.name='Railway · tracks and spans';t.group.add(mesh)
  }
 }
 return {build,yardSpan}
})();
