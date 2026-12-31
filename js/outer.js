/* Land, rivers and roads past the city limit (raw/rebuild/outer.py). It is
   scenery: it closes the view and carries bridges to their far bank, and
   Rebuild.move keeps the player inside the surveyed city. */
const Outer=(()=>{
 const T=T3,pages=new Map(),built=new Map();
 let data={cell:{},road:{},way:{}},mat;
 // 1, 4 or 32 squares along a side: fine where a highway is cut into the land.
 const side=h=>Math.round(Math.sqrt(h.length))-1;
 const cell=(i,j)=>data.cell[tkey(i,j)];
 const colors={'-':[0xb4,0xaf,0xa3],w:[0x40,0x7c,0x90],p:[0x86,0x99,0x67]};
 function load(d){
  data=d;
  for(const id of Object.keys(d.cell)){
   const i=Math.floor((+id+2048)/4096),j=id-i*4096,k=tkey(i>>3,j>>3);
   if(!pages.has(k))pages.set(k,{x:((i>>3)+.5)*1024,z:((j>>3)+.5)*1024,cells:[]});
   pages.get(k).cells.push([i,j,+id])
  }
 }
 function height(x,z){
  const i=Math.floor(x/128),j=Math.floor(z/128),c=cell(i,j);
  if(!c)return null;
  const h=c[0],n=side(h),u=(x/128-i)*n,v=(z/128-j)*n;
  const p=Math.min(n-1,Math.floor(u)),q=Math.min(n-1,Math.floor(v)),a=u-p,b=v-q,k=p+(n+1)*q;
  return (a+b<=1?h[k]*(1-a-b)+h[k+1]*a+h[k+n+1]*b:h[k+n+2]*(a+b-1)+h[k+1]*(1-b)+h[k+n+1]*(1-a))/100
 }
 function wet(x,z){
  const i=Math.floor(x/128),j=Math.floor(z/128),c=cell(i,j);
  if(!c)return false;
  const n=side(c[0]);
  return c[1][Math.floor((x/128-i)*n)+n*Math.floor((z/128-j)*n)]==='w'
 }
 function* build(k,page){
  const pos=[],col=[],nor=[],t={i:0,j:0,colO:[],group:new T.Group()},decks=[];
  const tri=(a,b,c,rgb)=>{
   const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
   let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   if(n[1]<0){[b,c]=[c,b];n=n.map(q=>-q)}
   const L=Math.hypot(...n)||1;
   for(const p of [a,b,c]){pos.push(...p);col.push(...rgb);nor.push(n[0]/L,n[1]/L,n[2]/L)}
  };
  const quad=(a,b,c,d,rgb)=>{tri(a,b,c,rgb);tri(a,c,d,rgb)};
  const rgb=Object.fromEntries(Object.entries(colors).map(([n,c])=>{const q=new T.Color().setRGB(...c.map(v=>v/255),T.SRGBColorSpace);return [n,[q.r,q.g,q.b]]}));
  const asphalt=new T.Color('#48494c').toArray();
  for(const [i,j,id] of page.cells){
   // js/suburbs.js has the real land here. Only the city's bridges go on.
   if(Suburbs.covers(i,j)){if(data.way[id])decks.push([i,j,Suburbs.open(id,data.way[id])]);continue}
   yield;const [h,cover]=data.cell[id],n=side(h),s=128/n;
   const p=(a,b)=>[i*128+a*s,h[a+(n+1)*b]/100,j*128+b*s];
   for(let b=0;b<n;b++)for(let a=0;a<n;a++){
    const c=rgb[cover[a+n*b]];
    tri(p(a,b),p(a,b+1),p(a+1,b),c);tri(p(a+1,b),p(a,b+1),p(a+1,b+1),c)
   }
   // Neighbours sample the shared edge at other steps. Meet them exactly.
   for(const [di,dj,A,B] of [[-1,0,[0,0],[0,1]],[1,0,[1,0],[1,1]],[0,-1,[0,0],[1,0]],[0,1,[0,1],[1,1]]]){
    const city=Survey.data?.tiles[tkey(i+di,j+dj)],other=cell(i+di,j+dj);
    const m=data.city?.has(tkey(i+di,j+dj))||city?32:other&&other[0].length>h.length?side(other[0]):0;
    if(!m)continue;
    const e=f=>{
     const x=(i+A[0]+(B[0]-A[0])*f)*128,z=(j+A[1]+(B[1]-A[1])*f)*128;
     const mine=(()=>{const u=f*n,q=Math.min(n-1,Math.floor(u)),at=q=>h[(A[0]?n:di?0:q)+(n+1)*(A[1]?n:dj?0:q)];return lerp(at(q),at(q+1),u-q)/100})();
     const r=f*m,theirs=city?city.h[di?(di<0?32:0)+33*r:r+33*(dj<0?32:0)]/100:mine;
     return [x,z,Math.min(mine,theirs)-(city?0:4),Math.max(mine,theirs)]
    };
    for(let q=0;q<m;q++){
     const a=e(q/m),b=e((q+1)/m);
     if(a[3]-a[2]<.01&&b[3]-b[2]<.01)continue;
     quad([a[0],a[2],a[1]],[b[0],b[2],b[1]],[b[0],b[3],b[1]],[a[0],a[3],a[1]],rgb['-'])
    }
   }
   for(const [x,z,X,Z,w] of data.road[id]||[]){
    yield;const L=Math.hypot(X-x,Z-z),m=Math.ceil(L/8),ox=-(Z-z)/L*w/2,oz=(X-x)/L*w/2;
    const p=(f,o)=>{const u=x+(X-x)*f+ox*o,v=z+(Z-z)*f+oz*o;return [u,Rebuild.surface(u,v)+.3,v]};
    // A highway is a ribbon with its own lines here. Don't cover it.
    const ribbon=f=>{
     const u=x+(X-x)*f,v=z+(Z-z)*f;
     for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const [k,r] of data.way[tkey(i+a,j+b)]||Survey.data?.tiles[tkey(i+a,j+b)]?.transit?.way||[])
      if(HighwayPhase.tooClose(u,v,[[k[0],k[2]],[r[0],r[2]]],9))return true;
     return false
    };
    for(let q=0;q<m;q++)if(!ribbon((q+.5)/m))quad(p(q/m,-1),p(q/m,1),p((q+1)/m,1),p((q+1)/m,-1),asphalt)
   }
   if(data.way[id])decks.push([i,j,data.way[id]])
  }
  yield;const g=new T.BufferGeometry();
  for(const [name,v] of [['position',pos],['color',col],['normal',nor]])g.setAttribute(name,new T.Float32BufferAttribute(v,3));
  mat??=GroundCover.beyond(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  const m=new T.Mesh(g,mat);m.name='Beyond the city limit';m.receiveShadow=true;t.group.add(m);
  t.parts=[];for(const [i,j,way] of decks){const d={i,j,colO:[],group:t.group};t.parts.push(d);yield* HighwayPhase.build(d,{transit:{way}})}
  GroundCover.finish(t.group);yield* Rails.clip(t,page.cells);
  W.city.add(t.group);built.set(k,t)
 }
 let job=null;
 function stream(focus,all){
  const todo=[];
  for(const [k,p] of pages){
   const d=Math.hypot(p.x-focus.x,p.z-focus.z);
   if(d<2700&&!built.has(k))todo.push([d,k,p]);
   else if(d>3300&&built.has(k)){
    const t=built.get(k);built.delete(k);
    for(const d of t.parts){HighwayPhase.drop(d);d.colO.forEach(rmCol)}
    t.group.removeFromParent();t.group.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
   }
  }
  // One started is always finished: it owns decks and walls already.
  if(all&&job){Pace.whole(job);job=null}
  if(!job&&!all&&todo.length){const [,k,p]=todo.reduce((a,b)=>b[0]<a[0]?b:a);job=build(k,p)}
  if(job&&Pace.slice(job,1.5))job=null;
  if(all)for(const [,k,p] of todo.sort((a,b)=>a[0]-b[0]))if(!built.has(k))Pace.whole(build(k,p))
 }
 return {load,height,wet,stream,has:(i,j)=>!!cell(i,j),ways:(i,j)=>data.way[tkey(i,j)]||[]}
})();
