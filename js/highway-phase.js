/* Elevated roads use shared end sections at matched XYZ nodes, including
   tile boundaries. Grade-separated crossings never share a section. */
const HighwayPhase=(()=>{
 const BARRIER=1.075; // barriers stand 1 m above the pavement, which lies at .075
 const spans=new Map(), asphalt=ROAD,white='#f2eee1',yellow='#efb431';
 const tile=(i,j)=>Survey.data.tiles[tkey(i,j)];
 const major=mode=>mode==='motorway'||mode==='motorway_link'||mode==='trunk_link';
 const run=p=>Math.hypot(p[1][0]-p[0][0],p[1][2]-p[0][2]);

 // All paint uses the unbroken distance along a source path, in metres.
 const lanesOf=w=>Math.max(1,Math.round((w-1.1)/3.45));
 function markings(w,s,len,mode,stripe,lanes=lanesOf(w)){
  const edge=w/2-.42;
  stripe(-edge,.15,major(mode)?yellow:white,0,1);
  stripe(edge,.15,white,0,1);
  for(let i=1;i<lanes;i++){
   const u=edge*(2*i/lanes-1);
   if(!major(mode)&&lanes%2===0&&i===lanes/2){
    for(const sign of [-1,1])stripe(u+sign*.135,.114,yellow,0,1,true);
    continue
   }
   for(let j=Math.floor(s/12.2)*12.2;j<s+len;j+=12.2){
    if(j+3.05<=s)continue;
    stripe(u,.15,white,Math.max(0,(j-s)/len),Math.min(1,(j+3.05-s)/len),true)
   }
  }
 }
 function paint(g,D,line){
  const main=D.transit?.main?.filter(r=>typeof Interchange==='undefined'||!Interchange.replaces(r));
  if(!main?.length)return;
  g.save();g.lineCap='round';
  for(const [a,b,w] of main)line([[a[0],a[2]],[b[0],b[2]]],w,asphalt);
  g.lineCap='butt';
  for(const seg of main){
   const [a,b,w,,s,mode]=seg,L=run(seg);
   if(L<.03)continue;
   const dx=b[0]-a[0],dz=b[2]-a[2];
   // Only one-way trunk mainlines are included in ground paint.
   markings(w,s,L,mode==='trunk'?'motorway':mode,(o,width,color,l,r)=>{
    const p=t=>[a[0]+t*dx-dz*o/L,a[2]+t*dz+dx*o/L];
    // A merge has a single painted surface. Stop link edge paint at
    // the through lane instead of carrying its yellow edge across traffic.
    if(mode.endsWith('_link')){
     const clear=([x,z])=>!main.some(([a,b,w,,,kind])=>{
      if(kind.endsWith('_link'))return false;
      const u=b[0]-a[0],v=b[2]-a[2],d=u*u+v*v;
      const t=clamp(((x-a[0])*u+(z-a[2])*v)/(d||1));
      return Math.hypot(a[0]+t*u-x,a[2]+t*v-z)<w/2-.1
     });
     const n=Math.ceil((r-l)*L);
     for(let j=0;j<n;j++){
      const t=l+(r-l)*j/n,h=(r-l)/n;
      if(clear(p(t+h*.5)))line([p(t),p(t+h)],width,color)
     }
    }else line([p(l),p(r)],width,color)
   })
  }
  g.restore()
 }

 // A record that carries its own edges (raw/rebuild/lay.py) can be off its
 // source line. Its body is the strip between them: [end, end, width].
 function body(seg){
  if(!seg[8])return seg;
  if(!seg.body){
   const [E,F]=seg[8],mid=(e,p)=>[(e[0]+e[2])/2,p[1],(e[1]+e[3])/2],wide=e=>Math.hypot(e[2]-e[0],e[3]-e[1]);
   seg.body=[mid(E,seg[0]),mid(F,seg[1]),(wide(E)+wide(F))/2]
  }
  return seg.body
 }
 // Get the outward offset vector of a mitered section. For very short
 // samples limit tangent displacement, so neither edge ever folds over.
 function normal(seg,i,nodes){
  const p=seg[i],sign=i?1:-1,q=seg[1-i],length=run(seg);
  const x=sign*(p[0]-q[0])/length,z=sign*(p[2]-q[2])/length;
  const joints=nodes.get(p.join());
  // Marked loose where the two edges cannot meet: build() closes those.
  const loose=()=>Object.assign([-z,x],{loose:joints?.length>1});
  if(joints?.length!==2)return loose();
  const [next,end]=joints.find(([piece])=>piece!==seg)||[];
  if(!next)return loose();
  // Lane counts change at a joint too. One bisector closes the wedge.
  const width=Math.max(seg[2],next[2]);
  const r=next[1-end],L=run(next);
  if(L<.03)return loose();
  const u=sign*(r[0]-p[0])/L,v=sign*(r[2]-p[2])/L;
  const dot=x*u+z*v;
  if(dot<.25)return loose();
  const half=Math.atan2(x*v-z*u,dot)/2;
  const reach=Math.min(1/Math.cos(half),.85*Math.min(length,L)/(width*Math.abs(Math.sin(half))||1e-10));
  // Clamp both meetings to the same reduced bisector instead of clipping
  // one segment on its own. Ignore speck-sized kinks from cm rounding.
  if(reach<.8)return loose();
  const c=Math.cos(half)*reach,d=Math.sin(half)*reach;
  return [-z*c-x*d,x*c-z*d]
 }
 function register(t,points){
  const vertices=points.map(p=>p.map(Math.fround));
  const X=vertices.map(p=>p[0]),Z=vertices.map(p=>p[2]);
  for(let i=Math.floor(Math.min(...X)/128);i<=Math.floor(Math.max(...X)/128);i++)
   for(let j=Math.floor(Math.min(...Z)/128);j<=Math.floor(Math.max(...Z)/128);j++){
    const id=tkey(i,j);
    if(!spans.has(id))spans.set(id,new Set());
    spans.get(id).add(vertices);(t.highwayContacts??=[]).push([id,vertices])
   }
 }
 function floor(x,z,y,reach=.44){
  const set=spans.get(tkey(Math.floor(x/128),Math.floor(z/128)));
  if(!set)return null;
  let result=null,cost=reach;
  // Match GB.quad's diagonal. At a stacked crossing take the closest
  // reachable sheet instead of snapping to whichever was streamed last.
  for(const p of set)for(let i=1;i<=2;i++){
   const a=p[0],b=p[i],c=p[i+1];
   const dx=x-a[0],dz=z-a[2],u=b[0]-a[0],v=b[2]-a[2],w=c[0]-a[0],t=c[2]-a[2];
   const det=u*t-v*w;
   if(Math.abs(det)<1e-9)continue;
   const r=(dx*t-dz*w)/det,s=(dz*u-dx*v)/det;
   // Coordinates are stored as floats, so allow a hair at a shared edge.
   if(r< -.003||s< -.003||r+s>1.003)continue;
   const h=a[1]+r*(b[1]-a[1])+s*(c[1]-a[1]),d=Math.abs(h-y);
   if(d<cost){result=h;cost=d}
  }
  return result
 }
 // The same from the map alone, for a deck whose tile is not built yet.
 function planned(x,z,y,reach){
  const i=Math.floor(x/128),j=Math.floor(z/128);let result=null;
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const w of tile(u,v)?.transit?.way||[]){
   if(!w[3]||Math.abs(w[0][0]-x)>24||Math.abs(w[0][2]-z)>24)continue;
   const [a,b,wide]=body(w),dx=b[0]-a[0],dz=b[2]-a[2],k=((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1);
   if(k<0||k>1||Math.hypot(a[0]+dx*k-x,a[2]+dz*k-z)>wide/2)continue;
   const h=lerp(a[1],b[1],k)+.075;
   if(Math.abs(h-y)<reach){result=h;reach=Math.abs(h-y)}
  }
  return result
 }
 function drop(t){
  for(const [id,p] of t.highwayContacts||[]){
   const set=spans.get(id);set.delete(p);if(!set.size)spans.delete(id)
  }
  t.highwayContacts=[]
 }
 function inside(x,z,ring){
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [a,b]=ring[i],[c,d]=ring[j];
   if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))hit=!hit
  }
  return hit
 }
 function tooClose(x,z,path,r){
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i],u=c-a,v=d-b;
   const k=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
   if(Math.hypot(a+u*k-x,b+v*k-z)<r)return true
  }
  return false
 }
 // Supports are inferred only in open water. Keep road and railway
 // corridors free, and skip parallel bridges' piers near the Franklin.
 function clearWater(x,y,z){
  const D=Survey.at(x,z);
  if(!D)return Outer.wet(x,z);
  if(!D.water?.some(poly=>inside(x,z,poly[0])&&!poly.slice(1).some(r=>inside(x,z,r))))return false;
  if(x>1300&&x<2550&&Math.abs(z-East.center(x))<35)return false;
  if(D.rail.some(([p])=>tooClose(x,z,p,5)))return false;
  if(D.s.some(([cls,p])=>cls!==1&&tooClose(x,z,p,9)))return false;
  const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   const meta=tile(u,v)?.transit;
   if(!meta)continue;
   for(const lines of [meta.track,meta.main,meta.way])for(const [a,b,w] of lines||[]){
    if(lines===meta.way&&Math.min(a[1],b[1])>y-1)continue;
    if(tooClose(x,z,[[a[0],a[2]],[b[0],b[2]]],Math.max(4,w*.5+2)))return false
   }
  }
  return true
 }
 // The survey shows these spans in the air, so they stand on something.
 // Take a spot only where no street, track, building or lower deck is hit.
 function clearLand(x,y,z,w){
  const D=Survey.at(x,z);
  if(!D||D.water?.some(poly=>inside(x,z,poly[0])))return false;
  if(x>1300&&x<2550&&Math.abs(z-East.center(x))<35)return false;
  const r=w*.41+1;
  if(D.rail.some(([p])=>tooClose(x,z,p,r+3)))return false;
  if(D.s.some(([cls,p])=>cls!==1&&tooClose(x,z,p,r+7)))return false;
  if(D.b.some(([,rings])=>rings[0]&&(inside(x,z,rings[0])||tooClose(x,z,rings[0],r))))return false;
  const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   const meta=tile(u,v)?.transit;
   if(!meta)continue;
   for(const lines of [meta.track,meta.main,meta.way])for(const [a,b,k] of lines||[]){
    if(lines===meta.way&&Math.min(a[1],b[1])>y-1)continue;
    if(tooClose(x,z,[[a[0],a[2]],[b[0],b[2]]],r+(k||4)*.5+.5))return false
   }
  }
  return true
 }
 const meets=(p,q)=>p[0]===q[0]&&p[2]===q[2]&&p[1]===q[1];
 // Half of a divided road: another big road runs the other way beside it.
 function divided(seg,nearby){
  if(seg[5]!=='trunk'&&seg[5]!=='primary')return major(seg[5]);
  // Kept for one tile: the roads around a piece further out are not all known.
  const known=nearby.half??=new Map(),big=nearby.big??=nearby.filter(o=>o[5]==='trunk'||o[5]==='primary'||o[5]==='motorway');
  if(known.has(seg))return known.get(seg);
  const [a,b]=seg,L=run(seg)||1,ux=(b[0]-a[0])/L,uz=(b[2]-a[2])/L,reach=seg[5]==='trunk'?45:22;
  const half=big.some(o=>{
   const x=(o[0][0]+o[1][0]-a[0]-b[0])/2,z=(o[0][2]+o[1][2]-a[2]-b[2])/2;
   if(Math.abs(x)>47||Math.abs(z)>47||Math.abs(x*ux+z*uz)>9||x*x+z*z>reach*reach)return false;
   return (o[1][0]-o[0][0])*ux+(o[1][2]-o[0][2])*uz<-.8*run(o)
  });
  known.set(seg,half);return half
 }
 // lay.py widens the deck over 45 m where a road gains a lane, half on either
 // side, so the lanes would jump sideways there. The lanes that go on keep to
 // the edge away from the new one: how far each ribbon's lanes move at its ends.
 const TAPER=45;
 // A road of three lanes that forks into two and one: each keeps its own.
 function fork(joint,fade,nearby){
  const one=joint.find(([,e])=>joint.filter(q=>q[1]===e).length===1);
  if(!one||joint.some(([q])=>!q[8]||q.cityId||!divided(q,nearby)))return;
  const p=one[0][one[1]],[l0,l1,r0,r1]=one[0][8][one[1]],W=Math.hypot(r0-l0,r1-l1),u=(r0-l0)/W,v=(r1-l1)/W;
  const at=([q,e])=>{
   const E=q[8][e],n=lanesOf(q[2]),half=q[2]/2-.42,mid=(E[4]-p[0])*u+(E[5]-p[2])*v;
   return {q,e,n,half,mid,left:(E[0]-p[0])*u+(E[1]-p[2])*v}
  };
  const S=at(one),[A,B]=joint.filter(q=>q!==one).map(at).sort((a,b)=>a.mid-b.mid);
  if(S.n!==A.n+B.n)return;
  const a=S.mid-S.half-A.mid+A.half,b=S.mid+S.half-B.mid-B.half;
  if(Math.abs(a)>1.5||Math.abs(b)>1.5)return;
  fade(A.q,A.e,a);fade(B.q,B.e,b);
  fade(B.q,B.e,S.mid-S.half+2*S.half*A.n/S.n-B.left,2)
 }
 function tapers(nodes,nearby,X,Z){
  const moves=new Map(),ease=t=>t>=1?0:1-t*t*(3-2*t);
  const walk=(seg,near,limit)=>{
   const out=[];let s=0;
   for(let e=near;seg&&s<limit;){
    const L=run(seg);out.push([seg,e,s,s+L]);s+=L;
    const j=nodes.get(seg[1-e].join()),q=j?.length===2&&j.find(([o])=>o!==seg);
    out.end=[seg,1-e,j];if(!q)break;[seg,e]=q
   }
   return out
  };
  // Lets a move at one end of a road fade away along it. Slot 2: its left edge.
  const fade=(seg,e,move,slot=0)=>{
   const path=walk(seg,e,TAPER),T=Math.min(TAPER,path.at(-1)[3])||1;
   for(const [o,near,s,S] of path){
    if(!moves.has(o))moves.set(o,[0,0,0,0]);
    const m=moves.get(o);m[slot+near]+=move*ease(s/T);m[slot+1-near]+=move*ease(S/T)
   }
  };
  for(const joint of nodes.values()){
   const [[p,n]]=joint;if(joint.length<2||Math.abs(p[n][0]-X)>115||Math.abs(p[n][2]-Z)>115)continue;
   if(joint.length===3)fork(joint,fade,nearby);
   if(joint.length!==2)continue;
   let [[a,i],[b,j]]=joint;
   if(i===j||!a[8]||!b[8]||a.cityId||b.cityId||lanesOf(a[2])===lanesOf(b[2]))continue;
   if(!divided(a,nearby)||!divided(b,nearby))continue;
   if(!i)[a,b]=[b,a];
   // The lane comes on the right, unless it leads to a ramp on the left.
   const wide=b[2]>a[2]?walk(b,0,75):walk(a,1,75),[last,end,arms]=wide.end;let side=1;
   if(arms?.length===3){
    const p=last[end],q=last[1-end],to=arms.filter(([o])=>o!==last).sort((o,u)=>o[0][2]-u[0][2]).map(([o,e])=>[o[1-e][0]-p[0],o[1-e][2]-p[2]]);
    const [[x,z],[X,Z]]=to,dx=p[0]-q[0],dz=p[2]-q[2];
    // Its turn from the wider arm, seen the way the traffic goes.
    if(x*dx+z*dz>0&&X*dx+Z*dz>0&&(X*z-Z*x)*(end?1:-1)<0)side=-1
   }
   const d=side*(b[2]-a[2])/4;
   fade(a,1,-d);fade(b,0,d)
  }
  return moves
 }
 // At a fork, the line merge in the source can make two outbound roads
 // look like a U-turn. Keep both deck branches. Leave out any parapet that
 // would lie inside another lane at the same level.
 function crossesLane(seg,pt,offset,nearby){
  for(const f of [.05,.5,.95]){
   const [x,y,z]=pt(f,offset,0);
   for(const other of nearby){
    // In a bend the inner edge lies over the piece before or after: its own road.
    if(other===seg||meets(other[0],seg[1])||meets(other[1],seg[0]))continue;
    const [a,b,w]=body(other),r=w*.5-.18;
    if(Math.abs(a[0]-x)>r+6.1||Math.abs(a[2]-z)>r+6.1)continue;
    const dx=b[0]-a[0],dz=b[2]-a[2],L2=dx*dx+dz*dz||1;
    const k=((x-a[0])*dx+(z-a[2])*dz)/L2;
    if(k<0||k>1||Math.abs(lerp(a[1],b[1],k)-y)>.86)continue;
    if(Math.hypot(x-a[0]-k*dx,z-a[2]-k*dz)<r)return true
   }
  }
  return false
 }
 // Traffic can move between two ribbons that run the same way side by side,
 // so nothing stands between them. Opposing roads keep their barrier.
 // The next or last piece of the same road is not beside this one, though in a
 // bend its edge comes just as near: barriers had gaps there.
 function beside(seg,pt,offset,nearby){
  const [P,Q]=[pt(0,0,0),pt(1,0,0)],ux=Q[0]-P[0],uz=Q[2]-P[2];
  for(const f of [.05,.5,.95]){
   const [x,y,z]=pt(f,offset,0);
   for(const other of nearby){
    if(other===seg||meets(other[0],seg[1])||meets(other[1],seg[0]))continue;
    const [a,b,w]=body(other),reach=w*.5+.7;
    if(Math.abs(a[0]-x)>reach+6.1||Math.abs(a[2]-z)>reach+6.1)continue;
    const dx=b[0]-a[0],dz=b[2]-a[2],L2=dx*dx+dz*dz||1,k=((x-a[0])*dx+(z-a[2])*dz)/L2;
    if(k<0||k>1||Math.abs(lerp(a[1],b[1],k)-y)>.86)continue;
    const d=Math.hypot(x-a[0]-k*dx,z-a[2]-k*dz);
    if(d<(dx*ux+dz*uz>0?reach:w*.5-4))return true
   }
  }
  return false
 }
 // The stretches of an edge that no road crosses at its own height. A barrier
 // stands only there: where a street or ramp comes in at an angle it stops.
 function clearOf(seg,pt,offset,nearby){
  const P=pt(0,offset,0),Q=pt(1,offset,0),ux=Q[0]-P[0],uz=Q[2]-P[2],L=Math.hypot(ux,uz),across=[];
  for(const other of nearby){
   if(other===seg||!other[3])continue;
   const [a,b,w]=body(other);
   if(Math.abs((a[0]+b[0]-P[0]-Q[0])/2)>w+L+6||Math.abs((a[2]+b[2]-P[2]-Q[2])/2)>w+L+6)continue;
   const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
   if(l<.03||Math.abs(dx*ux+dz*uz)>.96*l*L)continue;
   across.push([a,b,w/2-.3,dx,dz,l*l])
  }
  if(!across.length)return [[0,1]];
  const n=Math.max(2,Math.ceil(L/.4)),out=[];
  for(let i=0;i<n;i++){
   const f=(i+.5)/n,x=P[0]+ux*f,y=lerp(P[1],Q[1],f),z=P[2]+uz*f;
   if(across.some(([a,b,r,dx,dz,l2])=>{const k=((x-a[0])*dx+(z-a[2])*dz)/l2;return k>=0&&k<=1&&Math.abs(lerp(a[1],b[1],k)-y)<.6&&Math.hypot(x-a[0]-k*dx,z-a[2]-k*dz)<r}))continue;
   const last=out.at(-1);
   if(last&&Math.abs(last[1]-i/n)<1e-6)last[1]=(i+1)/n;else out.push([i/n,(i+1)/n])
  }
  return out.filter(([l,r])=>(r-l)*L>.7||r-l>.99)
 }
 // Is a road for the other direction right beside this edge?
 function opposed(seg,pt,offset,nearby){
  const [P,Q]=[pt(0,0,0),pt(1,0,0)],ux=Q[0]-P[0],uz=Q[2]-P[2],[x,y,z]=pt(.5,offset,0);
  return nearby.some(other=>{
   if(other===seg)return false;
   const [a,b,w]=body(other),dx=b[0]-a[0],dz=b[2]-a[2];
   if(dx*ux+dz*uz>=0||Math.abs(a[0]-x)>w+8||Math.abs(a[2]-z)>w+8)return false;
   const k=((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1);
   return k>=0&&k<=1&&Math.abs(lerp(a[1],b[1],k)-y)<1&&Math.hypot(x-a[0]-k*dx,z-a[2]-k*dz)<w/2+2
  })
 }
 // Bare-earth pixels can drop into the cut several metres before the
 // mapped abutment. Continue the actual deck tangent only where a matching
 // motorway segment leaves the same endpoint and the bank is within reach.
 function approach(t,g,seg,end,nodes,axis){
  const a=seg[end],b=seg[1-end],w=seg[2],mode=seg[5];
  if(!major(mode)||nodes.get(a.join()).length!==1)return;
  const dx=(a[0]-b[0])/run(seg),dz=(a[2]-b[2])/run(seg);
  const connects=tile(Math.floor(a[0]/128),Math.floor(a[2]/128))?.transit?.main?.some(r=>{
   if(r[5]!==mode)return false;
   const j=Math.hypot(r[0][0]-a[0],r[0][2]-a[2])<.6?0:1;
   const q=r[j],v=r[1-j];
   return Math.hypot(q[0]-a[0],q[2]-a[2])<.6&&
    ((v[0]-q[0])*dx+(v[2]-q[2])*dz)>.97*run(r)
  });
  if(!connects)return;
  const bank=d=>Rebuild.sample(a[0]+dx*d,a[2]+dz*d);
  if(bank(0)===null||Math.abs(bank(0)-a[1])<.15)return;
  for(let d=1;d<=24;d++){
   const h=bank(d);
   if(h==null||Math.abs(h-a[1])>.08*d||Math.abs(bank(d+1)-h)>.2)continue;
   const pt=(u,o,y)=>[a[0]+u*d*dx+axis[0]*o,lerp(a[1],h,u)+y,a[2]+u*d*dz+axis[1]*o];
   const E=w/2,deck=[pt(0,-E,.075),pt(0,E,.075),pt(1,E,.075),pt(1,-E,.075)];
   g.quad(...deck,asphalt);register(t,deck);
   for(const o of [-E,E])g.quad(pt(0,o,-.55),pt(0,o,.075),pt(1,o,.075),pt(1,o,-.55),'#94938a');
   markings(w,end?seg[4]+run(seg):seg[4]-d,d,mode,(o,v,color,l,r)=>{
    if(!end)[l,r]=[1-r,1-l];
    g.quad(pt(l,o-v/2,.098),pt(l,o+v/2,.098),pt(r,o+v/2,.098),pt(r,o-v/2,.098),color)
   });
   return
  }
 }
 // An embankment cannot stand on a railway: over open track such a piece is part of the bridge.
 const filled=seg=>(seg[7]==='fill'||seg[7]==='road')&&!(seg.spans??=overTrack(seg));
 // Seven points across either end: a skewed track can pass between the edges.
 function overTrack([a,b,w,,,,,,e]){
  const l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,x=-(b[2]-a[2])/l*w/2,z=(b[0]-a[0])/l*w/2;
  return [a,b].some((p,i)=>{
   const [x0,z0,x1,z1]=e?.[i]||[p[0]-x,p[2]-z,p[0]+x,p[2]+z];
   for(let k=0;k<7;k++)if(Rails.below(lerp(x0,x1,k/6),p[1],lerp(z0,z1,k/6),2.4,4.5))return true;
   return false
  })
 }
 // A highway on the ground stands about 10 cm above it. Where the land beside it
 // lies up to 1.2 m lower, its edge is a ledge that nothing can cross, and it
 // runs on through a street wherever a ramp leaves. Such land comes up to the
 // road, one square past its edge. Tracks, stairs and hand-made ground stay.
 function level(t,D){
  if(Rebuild.vine.mesh[tkey(t.i,t.j)]||typeof Interchange==='undefined')return;
  const X=t.i*128,Z=t.j*128,ways=[],at=new Map();
  for(let i=t.i-1;i<=t.i+1;i++)for(let j=t.j-1;j<=t.j+1;j++)for(const w of Interchange.ways(i,j,tile(i,j)?.transit?.way||[])){
   const [a,b,wide]=body(w);if(Math.hypot(b[0]-a[0],b[2]-a[2])>.03)ways.push([a,b,wide/2,w])
  }
  for(const [a,b,half,w] of ways){
   const ground=w[7]==='road'&&w[3]&&!w.cityId,r=half+4.1,dx=b[0]-a[0],dz=b[2]-a[2],L2=dx*dx+dz*dz;
   const u0=Math.max(0,Math.ceil((Math.min(a[0],b[0])-r-X)/4)),u1=Math.min(32,Math.floor((Math.max(a[0],b[0])+r-X)/4));
   const v0=Math.max(0,Math.ceil((Math.min(a[2],b[2])-r-Z)/4)),v1=Math.min(32,Math.floor((Math.max(a[2],b[2])+r-Z)/4));
   for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++){
    const x=X+u*4-a[0],z=Z+v*4-a[2],q0=(x*dx+z*dz)/L2,f=clamp(q0),d=Math.hypot(x-dx*f,z-dz*f)-half;
    if(d>4||Math.abs(q0-f)*Math.sqrt(L2)>1.5)continue; // nor past its end
    const k=v*33+u,y=lerp(a[1],b[1],f)-.06;let e=at.get(k);if(!e)at.set(k,e={sum:0,n:0,cap:1e9});
    if(ground){const q=1/(.2+Math.max(0,d));e.sum+=y*q;e.n+=q}
    // Never up through a road: the squares across an edge slope under it too,
    // so a point just outside may be little higher, one 4 m away anything.
    // Only the piece it lies beside: on a slope the next one is lower.
    if(Math.abs(q0-f)*Math.sqrt(L2)<.3)e.cap=Math.min(e.cap,y+(d>0?.1*4.1/(4.1-d)-.1:0))
   }
  }
  if(!at.size)return;
  const stairs=Stations.list.flatMap(s=>(s.S||[]).filter(q=>q[0]==='s'&&Math.abs(q[1]-X-64)<130&&Math.abs(q[3]-Z-64)<130));
  // Next to land that already comes up over a road, nothing is raised.
  const over=k=>{const e=at.get(k);return e&&D.h0[k]>e.cap*100+6},high=new Set();
  for(const k of at.keys())if(over(k))for(const i of [-34,-33,-32,-1,0,1,32,33,34])high.add(k+i);
  for(const [k,e] of at){
   if(high.has(k))continue;
   const h=D.h[k],y=Math.round(Math.min(e.cap,e.sum/e.n)*100);
   if(!e.n||!(y-h>4)||y-h>120)continue;
   const x=X+k%33*4,z=Z+Math.floor(k/33)*4;
   if(Cuts.fitted(x,z)||Metro.owns(x,z)||stairs.some(([,a,,b,c,,d,w])=>tooClose(x,z,[[a,b],[c,d]],w+6)))continue;
   if(D.water?.some(p=>inside(x,z,p[0]))||D.rail.some(([p])=>tooClose(x,z,p,6))||(D.transit?.track||[]).some(([a,b])=>tooClose(x,z,[[a[0],a[2]],[b[0],b[2]]],6)))continue;
   D.h[k]=y
  }
 }
 function* build(t,D){
  // Past the city line a tile can hold ribbons of both: its own and map/outer's.
  const local=(i,j,source=(tile(i,j)?.transit?.way||[]).concat(Outer.ways(i,j)))=>typeof Interchange==='undefined'?source:Interchange.ways(i,j,source);
  const ways=local(t.i,t.j,D.transit?.way||[]);
  const slabs=(D.ride||[]).filter(r=>r.length>14&&Math.floor((r[0]+r[3])/256)===t.i&&Math.floor((r[1]+r[4])/256)===t.j);
  if(!ways?.length&&!D.transit?.mouth&&!D.bore&&!slabs.length)return;
  const nodes=new Map(),g=new GB(),nearby=[];
  for(let i=t.i-1;i<=t.i+1;i++)for(let j=t.j-1;j<=t.j+1;j++){
   const rows=local(i,j);
   nearby.push(...rows);
   for(const piece of rows)for(const n of [0,1]){
    const id=piece[n].join();
    if(!nodes.has(id))nodes.set(id,[]);
    nodes.get(id).push([piece,n])
   }
  }
  yield;const moves=tapers(nodes,nearby,t.i*128+64,t.j*128+64);yield;
  for(const seg of ways){
   const [,,own,bridge,s,mode]=seg,[a,b,w]=body(seg),len=Math.hypot(b[0]-a[0],b[2]-a[2]);
   if(!bridge||len<.03)continue;yield;
   const dx=b[0]-a[0],dz=b[2]-a[2],edge=w/2,edges=seg[8];
   const normalAt=i=>seg.cityId?Interchange.section(seg,seg[i],normal(seg,i,nodes)):normal(seg,i,nodes);
   const A=edges?[0,0]:normalAt(0),B=edges?A:normalAt(1);
   if(!edges&&!seg.cityId&&seg[7]!=='fill'){approach(t,g,seg,0,nodes,A);approach(t,g,seg,1,nodes,B)}
   const pt=edges?(f,o,h)=>{
    const [E,F]=edges,u=o/w+.5;
    return [lerp(lerp(E[0],E[2],u),lerp(F[0],F[2],u),f),lerp(a[1],b[1],f)+h,lerp(lerp(E[1],E[3],u),lerp(F[1],F[3],u),f)]
   }:(f,o,h)=>[a[0]+dx*f+lerp(A[0],B[0],f)*o,lerp(a[1],b[1],f)+h,a[2]+dz*f+lerp(A[1],B[1],f)*o];
   const strip=(u,v,h,col,l=0,r=1)=>g.quad(pt(l,u,h),pt(l,v,h),pt(r,v,h),pt(r,u,h),col);
   const face=(o,h,H,col,l=0,r=1)=>g.quad(pt(l,o,h),pt(l,o,H),pt(r,o,H),pt(r,o,h),col);
   // The end of a barrier that stops at a road.
   const stop=(o,O,H,l,r,col)=>{if(l>0)g.quad(pt(l,o,.075),pt(l,O,.075),pt(l,O,H),pt(l,o,H),col);if(r<1)g.quad(pt(r,o,.075),pt(r,O,.075),pt(r,O,H),pt(r,o,H),col)};
   const deck=[pt(0,-edge,.075),pt(0,edge,.075),pt(1,edge,.075),pt(1,-edge,.075)];
   // In a tight bend a piece can fold over itself. Both halves still face up.
   const up=(p,q,r)=>(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])>=0,[D0,D1,D2,D3]=deck;
   if(up(D0,D1,D2)===up(D0,D2,D3))g.quad(...deck,asphalt);
   else for(const v of [[D0,D1,D2],[D0,D2,D3]]){if(!up(...v))v.reverse();g.quad(...v,v[2],asphalt)}
   register(t,deck);
   // Three roads cannot share one bisector, nor can a sharp turn.
   // Close the middle of the joint.
   for(const [p,t0,N] of [[a,0,A],[b,1,B]])if(!edges&&!seg.cityId&&N.loose){
    const c=[-1,1].map(i=>[-1,1].map(j=>{const k=1.3/len;return [p[0]+dx*k*i-dz*k*i*j,lerp(a[1],b[1],t0+k*i)+.07,p[2]+dz*k*i+dx*k*i*j]}));
    const cap=[c[0][0],c[0][1],c[1][0],c[1][1]];g.quad(...cap,asphalt);register(t,cap)
   }
   // Lanes keep their width where the deck widens for a ramp beside them.
   const wn=edges?(seg.cityId?Math.min(own,11.45):own):w;
   // A record with a lane count of its own (seg[9]) may be narrower
   // than its lanes: they share what there is.
   const count=!seg.past&&seg[9]>1?seg[9]:lanesOf(wn),shift=moves.get(seg)||[0,0,0,0];
   const lane=(f,o)=>{
    const at=(e,m)=>{
     const l=Math.hypot(e[2]-e[0],e[3]-e[1]),u=(e[2]-e[0])/l,v=(e[3]-e[1])/l;
     const at=o*(seg[9]>1?Math.min(1,(l-.84)/(wn-.84)):1)+m;
     return [e[4]+u*at,e[5]+v*at]
    };
    const p=at(edges[0],shift[0]),q=at(edges[1],shift[1]);return [lerp(p[0],q[0],f),lerp(a[1],b[1],f)+.099,lerp(p[1],q[1],f)]
   };
   // A street bridge has its street's own paint (RoadSurface lifts it) and sidewalks.
   const walks=seg.wide;
   if(walks)for(const [q,sw] of [[-1,walks.pl<0?0:walks.sl],[1,walks.pr<0?0:walks.sr]])if(sw>.3){
    const e=q*edge,c=q*(edge-sw);strip(Math.min(e,c),Math.max(e,c),.2,'#c8bfb0');face(c,.075,.2,'#b5ada0')
   }
   if(walks?.bare){
    const m=(walks.sl-walks.sr)/2;
    if(walks.bare===2)for(const u of [-.16,.16])strip(m+u-.06,m+u+.06,.099,yellow);
    else for(let j=Math.floor(s/12.2)*12.2;j<s+len;j+=12.2)if(j+3.05>s)strip(m-.06,m+.06,.099,white,Math.max(0,(j-s)/len),Math.min(1,(j+3.05-s)/len))
   }
   const clearance=Math.min(a[1]-Rebuild.surface(a[0],a[2]),b[1]-Rebuild.surface(b[0],b[2]));
   // A concrete divider on the left of every highway, on the ground too. A
   // road with junctions gets one only where the other direction is right there.
   // Past the city line raw/rebuild/suburb/highways.py says where one stands.
   // None on a piece without lane lines: a toll plaza.
   const median=seg.past?seg.median:seg[9]!==0&&(mode==='motorway'||mode==='trunk'&&clearance>1&&opposed(seg,pt,-edge,nearby))&&!beside(seg,pt,-edge,nearby);
   // A new lane gets its line once it is wide enough to drive in.
   const opens=(f,o)=>{const [x,,z]=lane(f,o),[X,,Z]=pt(f,-edge,0),[u,,v]=pt(f,edge,0),l=Math.hypot(u-X,v-Z),at=((x-X)*(u-X)+(z-Z)*(v-Z))/l;return at>2.6&&at<l-2.6};
   if(seg[9]!==0&&!walks)markings(wn,s,len,(seg.past?seg[9]===2:divided(seg,nearby))?'motorway':mode,(o,width,color,l,r,inner)=>{
    if(!inner&&edges)o=Math.sign(o)*(edge-(o<0&&median?.72:.42));
    if(inner&&(shift[0]||shift[1])&&!opens((l+r)/2,o))return;
    if((seg.cityId||edges)&&!inner&&crossesLane(seg,pt,o,nearby))return;
    if(edges&&!inner&&beside(seg,pt,Math.sign(o)*edge,nearby)){
     // Lanes that run on side by side are divided by a dashed line.
     if(o<0)for(let j=Math.floor(s/12.2)*12.2;j<s+len;j+=12.2)if(j+3.05>s)
{
      const l=Math.max(0,(j-s)/len),r=Math.min(1,(j+3.05-s)/len),at=(f,o)=>pt(f,lerp(shift[2],shift[3],f)-edge+o,.103);
      g.quad(at(l,-.075),at(l,.075),at(r,.075),at(r,-.075),white)
     }
     return
    }
    if(inner&&edges)g.quad(lane(l,o-width/2),lane(l,o+width/2),lane(r,o+width/2),lane(r,o-width/2),color);
    else strip(o-width/2,o+width/2,.099,color,l,r)
   },count);
   // A fill is a road on an embankment (raw/rebuild/grade.py). Its walls
   // reach the ground, so no gap shows where the terrain falls away.
   const fill=filled(seg);
   if(fill)for(const side of [-1,1]){
    const o=side*edge,foot=f=>{const p=pt(f,o,.075);p[1]=Math.min(p[1],Rebuild.surface(p[0],p[2])-.25);return p};
    const l=foot(0),r=foot(1);
    if(pt(0,o,.075)[1]-l[1]>.3||pt(1,o,.075)[1]-r[1]>.3)g.quad(l,pt(0,o,.075),pt(1,o,.075),r,'#a5a299')
   }
   // Where an embankment gives way to a bridge, an abutment holds it.
   if(fill)for(const [f,p] of [[0,a],[1,b]]){
    const next=nodes.get(seg[f].join());
    if(!next?.some(([q])=>q!==seg&&!filled(q))||next.some(([q])=>q!==seg&&filled(q)))continue;
    const foot=o=>{const q=pt(f,o,.075);q[1]=Math.min(q[1],Rebuild.surface(q[0],q[2]),Rebuild.surface(q[0]+(f?dx:-dx)/len*3,q[2]+(f?dz:-dz)/len*3))-.3;return q};
    const l=foot(-edge),r=foot(edge);
    if(p[1]-Math.min(l[1],r[1])>.6){const u=pt(f,-edge,.075),v=pt(f,edge,.075);if(f)g.quad(l,r,v,u,'#aeaba2');else g.quad(r,l,u,v,'#aeaba2')}
   }
   if(median)for(const [f,F] of clearOf(seg,pt,-edge+.23,nearby)){
    const l=-edge-.04,r=-edge+.5,m=(l+r)/2,h=.075,H=BARRIER;
    const side=(o,O,u,U)=>g.quad(pt(f,o,u),pt(f,O,U),pt(F,O,U),pt(F,o,u),'#b9b6aa');
    side(m-.09,l,H,h);side(r,m+.09,h,H);strip(m-.09,m+.09,H,'#cfcbbf',f,F);stop(m-.17,m+.17,H,f,F,'#b9b6aa');
    const p=pt(f,m,0),q=pt(F,m,0),wall=addCol((p[0]+q[0])/2,(p[2]+q[2])/2,Math.hypot(q[0]-p[0],q[2]-p[2])/2,.2,Math.atan2(p[2]-q[2],q[0]-p[0]),'barrier');
    wall.y0=Math.min(a[1],b[1]);wall.y1=Math.max(a[1],b[1])+BARRIER;t.colO.push(wall)
   }
   const kept=mode==='motorway'&&Cuts.guard(a[0],a[2]);
   if(clearance<.15&&!kept&&!walks?.rail)continue;
   if(!fill)strip(-edge,edge,-.51,'#797a76');
   // No parapet where the street beside the deck is level with it: a junction.
   const level=o=>[.15,.85].every(f=>{const p=pt(f,o,0);return Rebuild.surface(p[0],p[2])>p[1]-.45});
   for(const side of [-1,1]){
    const o=side*edge;
    if(!fill)face(o,-.51,.075,'#969790');
    if(walks&&(side<0?walks.pl:walks.pr)<1||side<0&&median||!kept&&!walks?.rail&&(clearance<(fill?1.2:.5)||level(o+side*1.2))||(walks?false:edges?beside(seg,pt,o,nearby):crossesLane(seg,pt,o,nearby)))continue;
    const inward=o-side*.25;
    for(const [f,F] of clearOf(seg,pt,(o+inward)/2,nearby)){
     face(o,.075,BARRIER,'#aaa99f',f,F);face(inward,.075,BARRIER,'#b6b4a8',f,F);
     strip(o,inward,BARRIER,'#cac7bb',f,F);stop(o,inward,BARRIER,f,F,'#aaa99f');
     const p=pt(f,(o+inward)/2,0),q=pt(F,(o+inward)/2,0);
     const wall=addCol((p[0]+q[0])/2,(p[2]+q[2])/2,Math.hypot(q[0]-p[0],q[2]-p[2])/2,.125,Math.atan2(p[2]-q[2],q[0]-p[0]),'barrier');
     wall.y0=Math.min(a[1],b[1]);wall.y1=Math.max(a[1],b[1])+BARRIER;t.colO.push(wall)
    }
   }
   if(fill||clearance<4)continue;
   for(const side of [-1,1]){
    const u=side*edge*.63;
    face(u,-1,-.51,'#575f63');strip(u-.15,u+.15,-1,'#4d5459')
   }
   const along=Math.ceil((s-18)/38)*38+18-s;
   if(along<0||along>=len)continue;
   const [x,y,z]=pt(along/len,0,0);
   if(!clearWater(x,y,z)&&!clearLand(x,y,z,w)||typeof SuburbRail!=='undefined'&&SuburbRail.blocks(x,y,z,-dz/len*w*.18,dx/len*w*.18)||[-1,-.5,0,.5,1].some(k=>Rails.below(x-dz/len*w*.18*k,y,z+dx/len*w*.18*k,2.9,4.5)))continue;
   const ground=Rebuild.surface(x,z)-1.5,ry=Math.atan2(-dz,dx);
   g.box(x,y-1.3,z,2.1,.8,w*.82,'#969289',{ry});
   g.bx(x,ground,z,1.7,y-1.6-ground,w*.36,'#aaa595',{ry});
   const pier=addCol(x,z,.85,w*.18,ry,'pier');
   pier.y0=ground;pier.y1=y-1.6;t.colO.push(pier)
  }
  // Portals where a highway goes under a covered stretch: a concrete head
  // from the opening back to the land above, and the dark behind it.
  // A ramp's own small tunnel gives its length (deep) and height (raw/rebuild/rampends_south.py).
  for(const [x,y,z,ux,uz,w,rise,deep=16,room] of D.transit?.mouth||[]){
   const ry=Math.atan2(-uz,ux),top=room?rise:Math.max(rise+.15,6),clear=room||Math.min(top-.8,5.4),half=w/2+.6,side=Math.min(10,deep);
   const at=(d,o)=>[x+ux*d-uz*o,z+uz*d+ux*o];
   for(const o of [-half-.5,half+.5]){const p=at(side/2,o);g.bx(p[0],y-.5,p[1],side,top+.5,1,'#a5a299',{ry})}
   const h=at(deep/2,0);g.bx(h[0],y+clear,h[1],deep,top-clear,half*2,'#aaa99f',{ry});
   // The road inside is bored() below. Walls of the head, for whoever walks.
   for(const o of [-half-.5,half+.5]){const p=at(side/2,o),c=addCol(p[0],p[1],side/2,.5,ry,'parapet');c.y0=y-1;c.y1=y+top;t.colO.push(c)}
  }
  for(const r of slabs)approachSlab(t,g,r);
  if(D.bore)bored(t,g,D.bore);
  if(g.p.length){const m=g.mesh();m.name='Road bridges';t.group.add(m)}
  if(D.bore||[-1,0,1].some(i=>[-1,0,1].some(j=>Survey.data.tiles[tkey(t.i+i,t.j+j)]?.bore)))open(t)
 }
 // From the end of a street bridge to the street (raw/rebuild/approach.py):
 // asphalt, curbs and sidewalks that run down to the ground's, and walls to
 // the land beside them. RoadSurface lays the street's paint on it.
 function approachSlab(t,g,[ax,az,ay,bx,bz,by,lo,hi,sl,sr,wl,wr,,,lo2,hi2,tilt]){
  const L=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/L,dz=(bz-az)/L,n=wl.length,R={ay,by,tilt};
  const pt=(f,o,h)=>[ax+dx*L*f-dz*o,RoadSurface.slabHeight(R,f,o)+h,az+dz*L*f+dx*o];
  const left=f=>-lerp(lo,lo2,f),right=f=>lerp(hi,hi2,f);
  const across=(f,u)=>lerp(left(f)-sl,right(f)+sr,u);
  // Where tracks cross at a skew they run on under the slab's near end. There
  // the slab is part of the bridge, and its walls start behind the tracks.
  const N=8,M=Math.max(4,Math.ceil(L/.4)),from=Array.from({length:N+1},(_,i)=>{
   for(let m=M;m>=0;m--){const p=pt(m/M,across(m/M,i/N),0);if(Rails.below(p[0],p[1],p[2],2.3,2.5))return (m+1)/M}
   return 0
  });
  const spans=from.some(f=>f>0),under=-.585;
  let deep=0;
  for(let j=0;j<n;j++){
   const f=j/n,k=(j+1)/n,A=left(f)-sl,B=right(f)+sr,C=left(k)-sl,E=right(k)+sr;
   for(let i=0;i<4;i++)g.quad(pt(f,lerp(A,B,i/4),0),pt(f,lerp(A,B,i/4+.25),0),pt(k,lerp(C,E,i/4+.25),0),pt(k,lerp(C,E,i/4),0),asphalt);
   register(t,[pt(f,A,0),pt(f,B,0),pt(k,E,0),pt(k,C,0)]);
   for(const [q,sw,edge,walk] of [[-1,sl,left,wl],[1,sr,right,wr]]){
    const p=edge(f),e=edge(k),P=p+q*sw,Q=e+q*sw;
    if(sw>.3&&walk[j]==='1'){
     // Its top comes down to the ground, its curb to the height of the street's.
     const h=u=>lerp(.125,.105,u),H=u=>lerp(.125,.02,u),w=q*Math.min(.19,sw);
     const strip=(a,b,ha,hb,col)=>g.quad(...(q>0?[pt(f,p+a,ha(f)),pt(f,p+b,hb(f)),pt(k,e+b,hb(k)),pt(k,e+a,ha(k))]:[pt(f,p+b,hb(f)),pt(f,p+a,ha(f)),pt(k,e+a,ha(k)),pt(k,e+b,hb(k))]),col);
     strip(0,w,h,h,'#d8d2c3');strip(w,q*sw,h,H,'#c8bfb0');
     g.quad(pt(f,p,-.05),pt(f,p,h(f)),pt(k,e,h(k)),pt(k,e,-.05),'#b5ada0');
     for(const [u,j2] of [[f,j-1],[k,j+1]])if(walk[j2]==='0'){const o=edge(u);g.quad(pt(u,o,-.05),pt(u,o,h(u)),pt(u,o+q*sw,H(u)),pt(u,o+q*sw,-.05),'#b5ada0')}
    }
    // The wall beside it, down into the land.
    const top=sw>.3&&walk[j]==='1'?u=>lerp(.125,.02,u):()=>0,foot=(u,o)=>{const v=pt(u,o,0),y=Rebuild.surface(v[0],v[2]);deep=Math.max(deep,v[1]-y);v[1]=Math.min(v[1],y)-.35;return v};
    const start=from[q<0?0:N],c=clamp(start,f,k),m=(c-f)/(k-f),o=lerp(P,Q,m);
    if(c<k)g.quad(foot(c,o),pt(c,o,top(c)),pt(k,Q,top(k)),foot(k,Q),'#a5a299');
    if(c>f)g.quad(pt(f,P,under),pt(f,P,top(f)),pt(c,o,top(c)),pt(c,o,under),'#969790')
   }
  }
  // The abutment under the deck's end, or behind the tracks under the slab, between those walls.
  if(deep>.5)for(let i=0;i<N;i++){
   const at=j=>{const f=Math.min(from[j],1);return [f,across(f,j/N)]},foot=([f,o])=>{const v=pt(f,o,0);v[1]=Math.min(v[1],Rebuild.surface(v[0],v[2]))-.35;return v},o=at(i),q=at(i+1);
   if(from[i]>1&&from[i+1]>1)continue;
   g.quad(foot(o),foot(q),pt(...q,-.03),pt(...o,-.03),'#aeaba2')
  }
  // Seen from below only where the land falls away under it.
  if(deep>1.2||spans){const s=(f,o)=>pt(f,o,under);g.quad(s(0,left(0)-sl),s(0,right(0)+sr),s(1,right(1)+sr),s(1,left(1)-sl),'#797a76')}
 }
 // The inside of a covered highway: road, walls, ceiling and lamps.
 const CLEAR=5.4;
 function bored(t,g,pieces){
  for(const [a,b,w,s,mode,room=CLEAR,sky] of pieces){
   const H=w/2+.6,len=Math.hypot(b[0]-a[0],b[2]-a[2]);
   const pt=(f,o,h)=>[lerp(a[0]+a[3]*o,b[0]+b[3]*o,f),lerp(a[1],b[1],f)+h,lerp(a[2]+a[4]*o,b[2]+b[4]*o,f)];
   const strip=(u,v,h,col,l=0,r=1)=>g.quad(pt(l,u,h),pt(l,v,h),pt(r,v,h),pt(r,u,h),col);
   const deck=[pt(0,-H,.075),pt(0,H,.075),pt(1,H,.075),pt(1,-H,.075)];
   g.quad(...deck,asphalt);register(t,deck);
   markings(w,s,len,mode,(o,width,color,l,r)=>strip(o-width/2,o+width/2,.099,color,l,r));
   if(sky){cutting(t,g,a,b,H,pt);continue}
   strip(H,-H,room,'#8f8c84');
   // Seen from above only where the land over the tunnel is thin.
   strip(-H-.6,H+.6,room+.5,'#a5a299');
   for(const q of [-1,1]){
    const o=q*H,e=[pt(0,o,-.2),pt(0,o,room),pt(1,o,room),pt(1,o,-.2)];
    g.quad(...(q>0?e:e.slice().reverse()),'#c3bfb3');
    const k=[pt(0,o-q*.03,.1),pt(0,o-q*.03,1.1),pt(1,o-q*.03,1.1),pt(1,o-q*.03,.1)];
    g.quad(...(q>0?k:k.slice().reverse()),'#8b8880');
    if(Math.floor(s/12)!==Math.floor((s+len)/12)){const x=q*w*.27;g.quad(pt(.2,x+.3,room-.03),pt(.2,x-.3,room-.03),pt(.8,x-.3,room-.03),pt(.8,x+.3,room-.03),'#fff1cf',1.8)}
    const p=pt(0,o+q*.15,0),r=pt(1,o+q*.15,0),c=addCol((p[0]+r[0])/2,(p[2]+r[2])/2,len/2,.15,Math.atan2(p[2]-r[2],r[0]-p[0]),'parapet');
    c.y0=Math.min(a[1],b[1])-1;c.y1=Math.max(a[1],b[1])+room;t.colO.push(c)
   }
  }
 }
 // An open ramp down to a tunnel (raw/rebuild/streettunnels.py): walls up to
 // the street beside it and a parapet on them, too narrow for the 4 m land grid.
 function cutting(t,g,a,b,H,pt){
  for(const q of [-1,1]){
   const o=q*H,far=o+q*.35,land=f=>{const p=pt(f,o+q*.9,0);return Math.max(Rebuild.surface(p[0],p[2])??p[1],p[1])},y=[land(0),land(1)],at=(f,o,h)=>{const p=pt(f,o,0);p[1]=h;return p};
   const wall=(o,lo,q)=>{const e=[at(0,o,lo(0)),at(0,o,y[0]+1),at(1,o,y[1]+1),at(1,o,lo(1))];g.quad(...(q>0?e:e.reverse()),'#b5b0a4')};
   wall(o,f=>lerp(a[1],b[1],f)-.2,q);wall(far,f=>y[f]-.5,-q);
   const cap=[at(0,o,y[0]+1),at(0,far,y[0]+1),at(1,far,y[1]+1),at(1,o,y[1]+1)];g.quad(...(q>0?cap:cap.reverse()),'#cbc6b8');
   const p=pt(0,o+q*.17,0),r=pt(1,o+q*.17,0),c=addCol((p[0]+r[0])/2,(p[2]+r[2])/2,Math.hypot(r[0]-p[0],r[2]-p[2])/2,.17,Math.atan2(p[2]-r[2],r[0]-p[0]),'parapet');
   c.y0=Math.min(a[1],b[1])-.5;c.y1=Math.max(...y)+1;t.colO.push(c)
  }
 }
 // The land has one height per point, so its face stands across each mouth.
 function open(t){
  const holes=[];
  for(let i=t.i-1;i<=t.i+1;i++)for(let j=t.j-1;j<=t.j+1;j++)for(const [a,b,w,,,room=CLEAR,sky] of Survey.data.tiles[tkey(i,j)]?.bore||[]){
   const H=w/2+.65,e=.02,p=(q,o,u)=>[q[0]+q[3]*o+(b[0]-a[0])*u,q[2]+q[4]*o+(b[2]-a[2])*u];
   holes.push(Object.assign(Rails.quadHole([p(a,-H,-e),p(b,-H,e),p(b,H,e),p(a,H,-e)],Math.min(a[1],b[1])+.1,Math.max(a[1],b[1])+room+(sky?3:0)),{all:true}))
  }
  t.group.traverse(m=>{if(m.isMesh&&/^(Street|Street surface|Curbs)/.test(m.name)){m.updateWorldMatrix(true,false);Metro.punch(m,holes)}})
 }
 // Buildings of the City's file that a highway runs through: a toll plaza is a
 // roof over the lanes. Walt Whitman Bridge, 14 lanes (OpenStreetMap 1044593728).
 // Booths, columns and lane spacing are a guess.
 const PLAZAS=new Set([191]);
 const PIERS=new Set([5780]);   // a pier of the Market St bridge the City files as a building
 function plaza(t,fid,ring,h){
  if(PIERS.has(fid))return true;
  if(!PLAZAS.has(fid))return false;
  let e=[0,0,0];ring.forEach(([a,b],i)=>{const [c,d]=ring[(i+1)%ring.length],l=Math.hypot(c-a,d-b);if(l>e[2])e=[Math.atan2(d-b,c-a),i,l]});
  const [q,,L]=e,ux=Math.cos(q),uz=Math.sin(q),along=ring.map(p=>p[0]*ux+p[1]*uz),across=ring.map(p=>p[1]*ux-p[0]*uz);
  const s0=Math.min(...along),o0=Math.min(...across),W=Math.max(...across)-o0,ry=Math.atan2(-uz,ux),g=new GB();
  const at=(s,o)=>[(s0+s)*ux-(o0+o)*uz,(s0+s)*uz+(o0+o)*ux],n=Math.round(L/5.2),mid=at(L/2,W/2);
  const roof=Rebuild.surface(...mid)+h;
  g.box(mid[0],roof-.45,mid[1],L,.9,W,'#d9d6cb',{ry});g.box(mid[0],roof-.98,mid[1],L-1.2,.16,W-1.2,'#8f8c84',{ry});
  for(let i=0;i<=n;i++){
   const s=clamp(i*L/n,.8,L-.8),[x,z]=at(s,W/2),y=Rebuild.surface(x,z)+.05;
   g.bx(x,y-.3,z,1.5,.5,W+6,'#b9b6aa',{ry});
   for(const o of [1.2,W-1.2]){const p=at(s,o);g.bx(p[0],y,p[1],.45,roof-1-y,.45,'#a5a299',{ry})}
   if(i%n){
    g.bx(x,y+.2,z,1.25,1.05,3,'#3f6f86',{ry});g.bx(x,y+1.25,z,1.2,1,2.9,'#2a3a44',{ry});g.bx(x,y+2.25,z,1.35,.25,3.2,'#d9d6cb',{ry});
    // One lamp over every lane.
    const p=at(s+L/n/2,W/2);if(i<n)g.box(p[0],roof-1.1,p[1],.5,.08,3,'#fff1cf',{ry,glow:1.4})
   }
   const c=addCol(x,z,.75,W/2,ry,'parapet');c.y0=y-1;c.y1=roof;t.colO.push(c)
  }
  const m=g.mesh();m.name='Toll plaza';t.group.add(m);return true
 }
 // Is a highway ribbon within r of this point of tile t?
 function near(t,x,z,r){
  for(let i=t.i-1;i<=t.i+1;i++)for(let j=t.j-1;j<=t.j+1;j++)for(const q of tile(i,j)?.transit?.way||[]){
   const [a,b]=q;
   if(Math.abs(a[0]-x)>r+6||Math.abs(a[2]-z)>r+6||!(major(q[5])||q[5]==='trunk'))continue;
   if(tooClose(x,z,[[a[0],a[2]],[b[0],b[2]]],r))return true
  }
  return false
 }
 return {build,level,drop,floor,planned,paint,near,tooClose,register,plaza}
})();
