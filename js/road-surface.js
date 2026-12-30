/* Streets as geometry. Every strip and polygon of pavement is cut along the
   4 m terrain triangles and laid a few centimetres above them, so an edge or
   a lane line is as sharp as the same line on a bridge deck, and no part of
   a road can sink into the ground. The calls follow the 2D canvas API that
   roads.js, winter.js and highway-phase.js draw with. Metres throughout. */
const ROAD='#47484c';
const RoadSurface=(()=>{
 const LIFT=.02,STEP=.0045,mats=[];
 function material(n){
  return mats[n]??=makeVC({polygonOffset:true,polygonOffsetFactor:-1-n*.5,polygonOffsetUnits:-4-n*6,side:T3.FrontSide})
 }
 // Keep the part of a convex polygon where a*x+b*z>=c.
 function half(poly,a,b,c){
  const out=[];
  for(let i=0,n=poly.length;i<n;i++){
   const p=poly[i],q=poly[(i+1)%n],d=a*p[0]+b*p[1]-c,e=a*q[0]+b*q[1]-c;
   if(d>=0)out.push(p);
   if(d>0&&e<0||d<0&&e>0){const f=d/(d-e);out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}
  }
  return out
 }
 // Asphalt height on an approach slab, f of the way from the deck to the
 // street and o to the right of its line. It ends a hair above the ground.
 const slabHeight=(r,f,o)=>r.ay+(r.by-r.ay)*f+r.tilt*f*o+.075-.04*f;
 // The street bridge at a place, from the records of raw/rebuild/bridges.py.
 function bridges(list){
  if(!list?.length)return null;
  const R=list.map(([ax,az,ay,bx,bz,by,lo,hi,sl,sr,,,cross,,lo2,hi2,tilt])=>{
   const L=Math.hypot(bx-ax,bz-az)||1,r={ax,az,ay,by,dx:(bx-ax)/L,dz:(bz-az)/L,L,lo:lo+sl,hi:hi+sr,cross};
   if(lo2!==undefined)Object.assign(r,{slab:true,lo2:lo2+sl,hi2:hi2+sr,tilt});
   return r
  });
  for(const r of R)r.y=r.slab?(x,z)=>{
   const u=x-r.ax,v=z-r.az,f=Math.max(0,Math.min(1,(u*r.dx+v*r.dz)/r.L));return slabHeight(r,f,v*r.dx-u*r.dz)-.075
  }:(x,z)=>r.ay+(r.by-r.ay)*Math.max(-.2,Math.min(1.2,((x-r.ax)*r.dx+(z-r.az)*r.dz)/r.L));
  // The four edges of each approach slab, for cutting pavement along them.
  const slabs=R.filter(r=>r.slab).map(r=>{
   const at=(s,o)=>[r.ax+r.dx*s-r.dz*o,r.az+r.dz*s+r.dx*o],q=[at(0,-r.lo),at(0,r.hi),at(r.L,r.hi2),at(r.L,-r.lo2)];
   const e=q.map((p,i)=>{const n=q[(i+1)%4],a=p[1]-n[1],b=n[0]-p[0],l=Math.hypot(a,b)||1;return [a/l,b/l,(a*p[0]+b*p[1])/l]});
   const m=[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2];
   for(const v of e)if(v[0]*m[0]+v[1]*m[1]<v[2])v.forEach((n,i)=>v[i]=-n);
   return {e,x:m[0],z:m[1],r:Math.max(...q.map(p=>Math.hypot(p[0]-m[0],p[1]-m[1])))+6}
  });
  // Where two bridges cross, the one that runs the way the paint does.
  return Object.assign((x,z,d)=>{
   let near=null,best=null,run=-1;
   for(const r of R){
    const u=x-r.ax,v=z-r.az,s=u*r.dx+v*r.dz,o=v*r.dx-u*r.dz;
    const f=r.slab?s/r.L:0,lo=r.slab?r.lo+(r.lo2-r.lo)*f:r.lo,hi=r.slab?r.hi+(r.hi2-r.hi)*f:r.hi;
    if(s< -.05||s>r.L+(r.slab?-.001:.05)||o< -lo-4||o>hi+4)continue;
    const inside=r.slab?o>=-lo&&o<=hi:o>=-lo-.1&&o<=hi+.1;
    if(inside){const k=d?Math.abs(d[0]*r.dx+d[1]*r.dz):1;if(k>run){run=k;best=r}continue}
    near??=r
   }
   if(best){best.inside=true;return best}
   if(near)return {...near,inside:false};return null
  },{slabs})
 }
 class Drape{
  constructor(x,z,height){
   this.x=x;this.z=z;this.height=height;this.layers=[];this.pass=0;this.stack=[];
   this.s={dash:null,offset:0,cap:'round',keep:null,rects:[],fill:ROAD};this.rings=[]
  }
  save(){this.stack.push({...this.s,rects:this.s.rects.slice()})}
  restore(){this.s=this.stack.pop()}
  setLineDash(d){this.s.dash=d.length?d:null}
  set lineDashOffset(v){this.s.offset=v}
  set lineCap(v){this.s.cap=v}
  set lineJoin(v){}
  set fillStyle(v){this.s.fill=v}
  beginPath(){this.rings=[]}
  moveTo(x,z){this.rings.push([[x,z]])}
  lineTo(x,z){this.rings.at(-1).push([x,z])}
  closePath(){}
  rect(x,z,w,h){this.area=[x,z,x+w,z+h]}
  // Clip to the last rect(), or to a test of position.
  clip(test){if(test)this.s.keep=test;else this.s.rects.push(this.area)}
  fill(){this.polygon(this.rings,this.s.fill);this.rings=[]}
  polygon(rings,color){
   this.dir=null;
   rings=rings.map(r=>{
    const o=r.filter((p,i)=>{const q=r[(i+1)%r.length];return Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])>.004});
    return o.map(p=>new T3.Vector2(p[0],p[1]))
   }).filter(r=>r.length>2);
   if(!rings.length)return;
   const flat=rings.flat();
   for(const f of T3.ShapeUtils.triangulateShape(rings[0],rings.slice(1)))this.convex(f.map(i=>[flat[i].x,flat[i].y]),color)
  }
  // One convex piece: clip to the tile, then to each terrain triangle.
  convex(poly,color){
   let area=0;
   for(let i=0,n=poly.length;i<n;i++){const p=poly[i],q=poly[(i+1)%n];area+=p[0]*q[1]-q[0]*p[1]}
   if(Math.abs(area)<1e-5)return;
   if(area<0)poly=poly.slice().reverse();
   const {x,z}=this;
   for(const [a,b,c,d] of [[x,z,x+128,z+128],...this.s.rects]){
    if(poly.some(p=>p[0]<a))poly=half(poly,1,0,a);
    if(poly.some(p=>p[0]>c))poly=half(poly,-1,0,-c);
    if(poly.some(p=>p[1]<b))poly=half(poly,0,1,b);
    if(poly.some(p=>p[1]>d))poly=half(poly,0,-1,-d);
    if(poly.length<3)return
   }
   const n=this.pass*3+(color===ROAD?1:/^#(c8bfb0|d2c8ac)$/.test(color)?0:2);
   const L=this.layers[n]??={p:[],n:[],c:[],g:[],i:[]},col=C(color);
   col.base=color===ROAD||color==='#c8bfb0';
   const span=(q,k)=>{let a=1/0,b=-1/0;for(const p of q){a=Math.min(a,p[k]);b=Math.max(b,p[k])}return [Math.floor(a/4+1e-6),Math.ceil(b/4-1e-6)]};
   const [i0,i1]=span(poly,0);
   for(let i=i0;i<i1;i++){
    let col0=poly;
    if(i>i0)col0=half(col0,1,0,i*4);
    if(i<i1-1)col0=half(col0,-1,0,-i*4-4);
    if(col0.length<3)continue;
    const [j0,j1]=span(col0,1);
    for(let j=j0;j<j1;j++){
     let cell=col0;
     if(j>j0)cell=half(cell,0,1,j*4);
     if(j<j1-1)cell=half(cell,0,-1,-j*4-4);
     if(cell.length<3)continue;
     const m=i*4+j*4+4,s=cell.map(p=>p[0]+p[1]-m);
     if(!s.some(v=>v>1e-6))this.emit(L,cell,col,n);
     else if(!s.some(v=>v< -1e-6))this.emit(L,cell,col,n);
     else{this.emit(L,half(cell,-1,-1,-m),col,n);this.emit(L,half(cell,1,1,m),col,n)}
    }
   }
  }
  emit(L,poly,col,n,from=0){
   if(poly.length<3)return;
   // Cut along the edges of an approach slab, so nothing is left out or doubled.
   const slabs=this.bridge?.slabs;
   if(slabs)for(let k=from;k<slabs.length;k++){
    const {e,x,z,r}=slabs[k];if(Math.abs(poly[0][0]-x)>r||Math.abs(poly[0][1]-z)>r)continue;
    let rest=poly;const out=[];
    for(const [a,b,c] of e){
     const s=rest.map(p=>a*p[0]+b*p[1]-c);
     if(!s.some(v=>v< -1e-4))continue;
     if(!s.some(v=>v>1e-4)){rest=null;break}
     out.push(half(rest,-a,-b,-c));rest=half(rest,a,b,c)
    }
    if(rest&&out.length){for(const q of [rest,...out])this.emit(L,q,col,n,k+1);return}
   }
   // Look up heights a hair inside the piece: a ledge belongs to one side.
   let u=0,v=0;for(const p of poly){u+=p[0];v+=p[1]}u/=poly.length;v/=poly.length;
   // A street on its own bridge: its paint goes up onto the deck, which has
   // the asphalt and sidewalks, and only a street that passes below stays.
   const on=this.bridge?.(u,v,this.dir);let lift=null;
   if(on){
    const d=this.dir,with_=d&&Math.abs(d[0]*on.dx+d[1]*on.dz)>.94,low=on.y(u,v)-(this.height(u,v)??-9)>.9;
    if(!d||with_){
     const base=col.base;
     if(on.slab&&on.inside){if(base)return;lift=on}
     else if(on.inside&&!base&&(with_||!low&&!on.cross))lift=on;
     else if(on.inside?!(on.cross&&!d&&low):low)return
    }else if(on.slab&&on.inside){if(col.base)return;lift=on}
    else if(low&&!on.cross)return
   }
   const y=lift?poly.map(p=>lift.y(p[0],p[1])+.075):poly.map(p=>this.height(p[0]+(u-p[0])*1e-4,p[1]+(v-p[1])*1e-4));
   if(y.some(h=>h===null||h===undefined))return;
   let nx=0,ny=1,nz=0,best=0;
   for(let i=2;i<poly.length;i++){
    const [a,b]=poly[0],p=poly[i-1][0]-a,q=poly[i-1][1]-b,r=poly[i][0]-a,s=poly[i][1]-b,d=p*s-q*r;
    if(Math.abs(d)<=best)continue;
    best=Math.abs(d);const e=y[i-1]-y[0],f=y[i]-y[0],gx=(e*s-f*q)/d,gz=(f*p-e*r)/d,l=Math.hypot(gx,1,gz);
    nx=-gx/l;ny=1/l;nz=-gz/l
   }
   // Where the ground breaks away into a cut there is a wall, not a road.
   if(best<1e-6||!lift&&this.steep?.(ny,u,v))return;
   const k=L.p.length/3;
   poly.forEach((p,i)=>{L.p.push(p[0],y[i]+LIFT+n*STEP,p[1]);L.n.push(nx,ny,nz);L.c.push(col.r,col.g,col.b);L.g.push(0)});
   for(let i=2;i<poly.length;i++)L.i.push(k,k+i,k+i-1)
  }
  // A stroke with mitred joints. Dashes run along the whole path.
  line(pts,width,color){
   const p=pts.filter((q,i)=>!i||Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1])>.004);
   if(p.length<2)return;
   const h=width/2,dir=[],{dash,keep,cap}=this.s,round=cap==='round'&&width>1;
   for(let i=1;i<p.length;i++){const a=p[i][0]-p[i-1][0],b=p[i][1]-p[i-1][1],l=Math.hypot(a,b);dir.push([a/l,b/l,l])}
   const side=(i,o)=>{
    const a=dir[Math.max(0,i-1)],b=dir[Math.min(dir.length-1,i)];let x=-a[1]-b[1],z=a[0]+b[0];
    const l=Math.hypot(x,z)||1;x/=l;z/=l;const k=Math.min(1.6,1/Math.max(.3,-x*b[1]+z*b[0]));
    return [p[i][0]+x*o*k,p[i][1]+z*o*k]
   };
   let s=0,total=dash&&dash.reduce((a,b)=>a+b);
   for(let i=1;i<p.length;i++){
    this.dir=dir[i-1];
    const l=dir[i-1][2],A=[side(i-1,-h),side(i-1,h)],B=[side(i,-h),side(i,h)],cuts=[];
    const at=(e,f)=>[A[e][0]+(B[e][0]-A[e][0])*f,A[e][1]+(B[e][1]-A[e][1])*f];
    if(dash){
     // Canvas starts the pattern at lineDashOffset, here minus the station.
     const shift=-this.s.offset;
     for(let d=Math.floor((s+shift)/total)*total-shift;d<s+l;d+=total){
      const a=Math.max(0,d-s),b=Math.min(l,d+dash[0]-s);if(b-a>.01)cuts.push([a/l,b/l])
     }
    }else cuts.push([0,1]);
    for(const [a,b] of cuts){
     const n=keep?Math.max(1,Math.ceil((b-a)*l/1.5)):1;
     for(let j=0;j<n;j++){
      const f=a+(b-a)*j/n,g=a+(b-a)*(j+1)/n,m=(f+g)/2;
      if(keep&&!keep(p[i-1][0]+(p[i][0]-p[i-1][0])*m,p[i-1][1]+(p[i][1]-p[i-1][1])*m))continue;
      this.convex([at(0,f),at(1,f),at(1,g),at(0,g)],color)
     }
    }
    s+=l
   }
   if(!dash)for(let i=0;i<p.length;i++){
    // Round ends, and round sharp corners the mitre does not reach.
    const end=!i||i===p.length-1;
    if(end?!round:dir[i-1][0]*dir[i][0]+dir[i-1][1]*dir[i][1]>.8)continue;
    if(keep&&!keep(...p[i]))continue;
    this.dir=dir[Math.max(0,i-1)];
    this.convex(Array.from({length:12},(_,k)=>[p[i][0]+h*Math.cos(k*Math.PI/6),p[i][1]+h*Math.sin(k*Math.PI/6)]),color)
   }
  }
  build(group,name){
   this.layers.forEach((L,n)=>{
    if(!L.i.length)return;
    const g=new T3.BufferGeometry();
    g.setAttribute('position',new T3.Float32BufferAttribute(L.p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(L.n,3));
    g.setAttribute('color',new T3.Float32BufferAttribute(L.c,3));g.setAttribute('glow',new T3.Float32BufferAttribute(L.g,1));g.setIndex(L.i);
    const m=new T3.Mesh(g,material(n));m.name=name;m.receiveShadow=true;m.renderOrder=n*.01;group.add(m)
   })
  }
 }
 return {Drape,bridges,slabHeight}
})();
