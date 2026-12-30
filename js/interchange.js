/* West end of Vine Street. These are City Street_Centerline feature IDs,
   not legacy game road indices. Positions are unscaled metres in the shared
   City Hall projection. Stations start at each feature's first GIS vertex.
   Profiles follow NOAA bare-earth returns, with class 17 deck controls
   at the river, ramps A/B, and the two Schuylkill flyovers. */
const Interchange=(()=>{
 const roads=new Map(),owners=new Map(),near=new Map(),clearance=new Map();
 const limit=-650,west=-1096,profiles=new Map(),sizes=new Map();
 const key=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
 function append(map,id,value){
  if(!map.has(id))map.set(id,[]);
  map.get(id).push(value)
 }
 function contains(x,z,pad=1){
  for(const [a,b,w] of near.get(key(x,z))||[]){
   const dx=b[0]-a[0],dz=b[2]-a[2];
   const f=clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz));
   if(Math.hypot(x-a[0]-dx*f,z-a[2]-dz*f)<w/2+pad)return true
  }
  return false
 }
 function replaces(seg){
  const [a,b,,,,mode]=seg;
  if(seg.cityId||mode!=='motorway'&&mode!=='motorway_link')return false;
  const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
  return z<=limit&&z>=-1240&&(
   x<=west&&contains(x,z,16)||
   x>west&&x<=-1000&&mode==='motorway_link'&&contains(x,z,6)
  )
 }
 // Slope-limited cubic Hermite interpolation retains the observed crests.
 // Avoid a vertical kink at every change in slope.
 function profile(pins){
  const slopes=pins.slice(1).map(([x,y],i)=>(y-pins[i][1])/(x-pins[i][0]));
  const derivatives=pins.map((_,i)=>{
   if(!i)return slopes[0];
   if(i===slopes.length)return slopes[i-1];
   const a=slopes[i-1],b=slopes[i];
   return a*b>0?2*a*b/(a+b):0
  });
  return s=>{
   let j=1;
   while(j<pins.length-1&&s>pins[j][0])j++;
   const [x,y]=pins[j-1],[X,Y]=pins[j],d=X-x,k=clamp((s-x)/d);
   return y+(Y-y)*k*k*(3-2*k)+d*k*(1-k)*((1-k)*derivatives[j-1]-k*derivatives[j])
  }
 }
 const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
 const mix=(a,b,f)=>a.map((v,i)=>lerp(v,b[i],f));
 // Round the survey's chord junctions only within their adjacent segments.
 function round(path){
  const out=[path[0]];
  for(let i=1;i<path.length-1;i++){
   const [a,b,c]=path.slice(i-1,i+2),l=dist(a,b),r=dist(b,c);
   if(!l||!r)continue;
   const d=Math.min(l*.42,r*.42,13),p=mix(b,a,d/l),q=mix(b,c,d/r);
   const n=Math.max(2,Math.ceil(d*.65));
   for(let j=0;j<=n;j++){
    const f=j/n;out.push(mix(mix(p,b,f),mix(b,q,f),f))
   }
  }
  out.push(path.at(-1));return out
 }
 function trim(path,axis,value,sign){
  const out=[];
  for(let i=0;i<path.length;i++){
   const b=path[i],a=path[i-1];
   if(i&&(a[axis]-value)*(b[axis]-value)<0){
    const q=mix(a,b,(value-a[axis])/(b[axis]-a[axis]));
    q[axis]=value;out.push(q)
   }
   if(sign*(b[axis]-value)>=0)out.push(b)
  }
  return out
 }
 function excavate(a,b,w){
  // The same 4 m grid sample can be held by up to four adjacent tiles.
  const pad=w/2+22;
  for(let i=Math.ceil((Math.min(a[0],b[0])-pad)/4);i<=(Math.max(a[0],b[0])+pad)/4;i++)
  for(let j=Math.ceil((Math.min(a[2],b[2])-pad)/4);j<=(Math.max(a[2],b[2])+pad)/4;j++){
   const x=i*4,z=j*4;
   const dx=b[0]-a[0],dz=b[2]-a[2];
   const f=clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz));
   const distance=Math.hypot(x-a[0]-dx*f,z-a[2]-dz*f);
   if(distance>pad)continue;
   // Avoid discrete 4 m terraces at the edge of the excavation. All
   // segments contribute an upper envelope with a continuous 1:4 bank.
   const run=Math.max(0,distance-w*.5-3.4);
   const bank=.25*run*run/(run+3);
   const end=clamp((Math.max(a[0],b[0])+1036)/17);
   const y=Math.floor((lerp(a[1],b[1],f)-.17+.165*end+bank)*100);
   for(let u=Math.floor((i-1)/32);u<=Math.floor(i/32);u++)
   for(let v=Math.floor((j-1)/32);v<=Math.floor(j/32);v++){
    const id=tkey(u,v),k=(j-v*32)*33+i-u*32;
    if(!clearance.has(id))clearance.set(id,new Map());
    const rows=clearance.get(id);rows.set(k,Math.min(y,rows.get(k)??Infinity))
   }
  }
 }
 function road(id,width,pins,reverse=false){
  const wide=typeof width==='number'?()=>width:s=>{const i=Math.max(1,width.findIndex(p=>p[0]>=s));const [a,b]=width[i-1],[c,d]=width[i];return lerp(b,d,clamp((s-a)/(c-a)))};
  let path=roads.get(id).map(p=>p.slice());
  path=trim(trim(path,1,limit,-1),1,-1240,1);
  if(id!==12355&&id!==12358)path=trim(path,0,west,-1);
  if(id===12211||id===12176){
   // The middle of the cut is at -804 here (raw/rebuild/vine.py).
   const z=id===12211?-811.8:-796.2;
   path=[[-1096,z],[-1123,z-4.45],...path.slice(1)]
  }
  if(id===12400)path.splice(0,1,[-1434.05839,-650],[-1435.2,-656]);
  if(id===12355)path.splice(1,0,[-1047,-830.2],[-1084,-830.1],[-1098,-831.9]);
  const smooth=round(path),points=[smooth[0]];
  for(let i=1;i<smooth.length;i++){
   const a=smooth[i-1],b=smooth[i],count=Math.ceil(dist(a,b)/3.8);
   for(let j=1;j<=count;j++){
    const p=mix(a,b,j/count);
    if(dist(p,points.at(-1))>.04)points.push(p)
   }
  }
  const station=[0];
  for(let j=1;j<points.length;j++)station.push(station[j-1]+dist(points[j-1],points[j]));
  const length=station.at(-1);
  const controls=[[0,pins[0]],...pins.slice(1,-1),[length,pins.at(-1)]];
  const height=profile(controls);
  let vertices=points.map(([x,z],i)=>[x,height(station[i])-.075,z]),widths=station.map(wide);
  if(reverse){vertices.reverse();widths.reverse()}
  profiles.set(id,vertices);sizes.set(id,widths);
  // Both edges at every vertex, laid out with the roads they join
  // (raw/rebuild/lay.py): [left x, z, right x, z, middle x, z].
  const edges=Geography.edges?.[id];
  let offset=0;
  for(let i=1;i<vertices.length;i++){
   const a=vertices[i-1],b=vertices[i],w=(widths[i-1]+widths[i])/2;
   const s=[a,b,w,true,offset,id<12240||id===12360||id===12354||id>12900&&id<12914||id>13100&&id<13163?'motorway':'motorway_link'];
   s.cityId=id;s.ends=[widths[i-1],widths[i]];
   if(edges)s[8]=[edges[i-1],edges[i]];offset+=Math.hypot(a[0]-b[0],a[2]-b[2]);
   const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
   append(owners,tkey(Math.floor(x/128),Math.floor(z/128)),s);
   const pad=w/2+20;
   for(let u=Math.floor((x-pad)/32);u<=Math.floor((x+pad)/32);u++)
   for(let v=Math.floor((z-pad)/32);v<=Math.floor((z+pad)/32);v++)append(near,u*65536+v,s);
   excavate(a,b,w)
  }
 }
 function prepare(){
  owners.clear();near.clear();clearance.clear();profiles.clear();roads.clear();
  for(const [id,,,,,,p] of Geography.graph.street)roads.set(id,p);
  // Vine approach and the paired spans over the Schuylkill River.
  road(12211,[[0,15.7],[62,11.5]],[3.86,6.36]);
  road(12354,14.4,[6.36,[55,8.5],[101,10.25],[145,11.5],12]);
  road(12176,[[0,15.7],[60,12.6],[150,11.5],[246,9.8]],[3.86,[60,6.28],[113,8.35],[150,9.8],[200,11.3],12],true);
  road(12355,4.9,[6.82,[18,6.13],[53,4.85],[83,4.06],[97,4.22],6.36]);
  road(12358,4.9,[6.75,[31,6.21],[77,5.57],4.62],true);
  road(12357,4.9,[4.62,[47,5.1],[93,6.7],[128,8.36],[162,10.3],[193,11.55],12],true);
  road(12353,4.9,[3.86,[43,4.25],[88,4.35],[143,3.82],[181,3.65],4.06],true);
  // Eastbound mainline. The first short approach is the cut at Spring Garden.
  road(12234,10,[10.04,10.4]);
  road(13101,10,[10.4,[90,11.3],[130,11.47],[227,10.55],9.23]);
  road(12913,10,[9.23,[64,8.15],[128,7.26],[193,6.44],[255,5.87],5.2]);
  // Westbound flyover passes above the rail bank and both Vine ramps.
  road(12360,10,[11.65,11.6],true);
  road(13102,10,[11.6,[92,13.8],[174,16],[239,17.36],[287,17.7],[352,17.18],[385,16.6],[428,15.38],[480,13.4],12],true);
  road(13162,10,[6.15,[65,8.03],[98,9.25],[128,10.47],12]);
  // Ramp C loops under both carriageways. The through ramp to its south
  // shares its first section, then separates across the west bank.
  road(12359,7.2,[12,[64,11.46],[126,9.55],[191,7.72],[286,5.96],[350,4.72],[385,4.47],4.6]);
  road(12363,7.2,[12,[64,11.46],[126,9.55],[190,8.32],[219,8.11],[290,9.48],[353,11.74],[418,13.85],[458,14.25],[520,13.31],11.6]);
  road(12362,5,[4.6,[42,5.68],[94,8.18],[160,10.48],[207,10.77],10.4],true);
  road(12914,7.2,[12,[72,11.65],[126,10.26],[176,8.44],[220,7.95],[250,8.3],[266,8.83],9.23],true);
  road(12352,5,[6.2,[61,5.01],[116,5.81],[158,6.05],[248,5.53],[319,4.9],4.6]);
  road(12400,5,[5.2,[51,5.54],[91,5.46],[122,5.86],[156,6.05],[210,5.69],[308,5.05],4.6],true);
  road(13163,6.5,[12,[79,11.4],[119,10.97],10.4],true);
  road(13164,5,[10.4,[31,9.63],[47,9.18],8.66],true);
  road(13165,5,[12,[57,9.78],[83,9.08],8.66],true);
  road(13166,5,[10.4,[38,9.36],[66,8.71],6.7],true);
  road(12912,5,[8.66,[39,7.45],7.3]);
 }
 // Adjust all duplicate terrain vertices (including along tile edges)
 // before indexing contact triangles. Leave the existing Vine decks alone.
 function tieBanks(vine){
  for(const [top] of Object.values(vine.mesh))for(const p of top){
   const [x,,z]=p;
   if(x> -1000||x< -1152||z> -745||z< -870)continue;
   if(x>west&&z> -823&&z< -769)continue;
   const i=Math.floor(x/128),j=Math.floor(z/128);
   const y=clearance.get(tkey(i,j))?.get(Math.round(z/4-j*32)*33+Math.round(x/4-i*32));
   if(y!==undefined)p[1]=Math.min(p[1],y/100)
  }
 }
 // Several 4 m bare-earth cells on the west bank record the overpass
 // crest (17 m) instead of the embankment (8 m). Limit the spike, then
 // smooth the cut against its neighbours without lifting the riverbed.
 const rawHeights=new WeakMap();
 function original(D){
  if(!rawHeights.has(D))rawHeights.set(D,D.h.slice());
  return rawHeights.get(D)
 }
 function bank(x,z){
  const i=Math.floor(x/128),j=Math.floor(z/128),D=Survey.data.tiles[tkey(i,j)];
  if(!D)return null;
  const k=(z/4-j*32)*33+x/4-i*32;
  const h=Math.min(original(D)[k],clearance.get(tkey(i,j))?.get(k)??Infinity);
  if(z> -1000&&z< -875&&Math.abs(x+1538-.55*(z+936))<15)
   return Math.min(h,835+.027*(z+936)**2);
  return h
 }
 function grade(t,D){
  const table=clearance.get(tkey(t.i,t.j));
  if(!table)return;
  original(D);
  for(const [i,h] of table){
   D.h[i]=Math.min(D.h[i],h);
   const x=t.i*128+i%33*4,z=t.j*128+Math.floor(i/33)*4;
   const weight=clamp(Math.min(x+1710,-1380-x,z+1100,-680-z)/26);
   if(!weight)continue;
   let sum=0,n=0;
   for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++){
    const y=bank(x+4*u,z+4*v);
    if(y===null)continue;
    const w=(4-Math.abs(u))*(4-Math.abs(v));
    sum+=w*y;n+=w
   }
   if(n)D.h[i]=Math.min(D.h[i],Math.round(lerp(bank(x,z),sum/n,weight)))
  }
 }
 function ways(i,j,existing){
  const added=owners.get(tkey(i,j));
  if(!added&&!near.has(key(i*128+64,j*128+64))&&
    (i< -15||i> -9||j< -10||j> -6))return existing;
  return existing.filter(s=>!replaces(s)).concat(added||[])
 }
 function section(seg,p,N){
  if(!seg.cityId)return N;
  const [x,,z]=p;
  if(z===limit)return [Math.sign(N[0]),0];
  if(x===west)return [0,Math.sign(N[1])*(seg[2]>6?15.72/seg[2]:1)];
  if(seg[2]>6&&x<west&&x>west-40){
   const f=1+(15.72/seg[2]-1)*(x-west+40)/40;
   return N.map(a=>a*f)
  }
  return N
 }
 // For the bake: each road's vertices, and its width at each of them.
 const dump=()=>[...profiles].map(([id,v])=>[id,v,sizes.get(id)]);
 return {prepare,dump,tieBanks,grade,ways,contains,replaces,section,profiles,owns:id=>profiles.has(id)}
})();
