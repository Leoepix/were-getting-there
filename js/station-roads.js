/* Independent levels of the west-bank 30th Street district. The City
   centerlines supply plan coordinates. Surface elevations around JFK,
   Market and Chestnut include class 17 returns. Covered highway grades
   are inferred between north and south open-air DEM sections. */
const StationRoads=(()=>{
 const asphalt=ROAD,white='#ecebe0',yellow='#efbc46',stone='#aaa79e',steel='#646d72';
 const sheets=new Map(),batches=new Map(),routes=new Map(),painted=new Set();
 // The three southern interfaces are at distinct GIS nodes. The motorway
 // and on-ramp join the normal section of the next elevated span, including
 // its .075 m asphalt offset. The other carriageway reaches bare earth.
 const out={
  overpass:{x:-1644.12,z:148.15,h:10.05+.075,half:5.725,dx:-2.21,dz:5.18},
  onramp:{x:-1664.33,z:146.67,h:9.18+.075,half:2.45,dx:-2.34,dz:5},
  ground:{x:-1654.78,z:148.84,h:6.38,half:4,dx:-5.39,dz:11.77}
 };
 const first=-650,last=out.ground.z;
 const profile=(x,p)=>{
  for(let i=1;i<p.length;i++)if(x<=p[i][0]){
   const [a,y]=p[i-1],[b,h]=p[i];return lerp(y,h,clamp((x-a)/(b-a)))
  }
  return p.at(-1)[1]
 };
 const upper=z=>profile(z,[[-650,7.3],[-602,8.61],[-552,10.75],[-500,11.64],[-460,11.48],[-420,11.36],[-350,11.68],[-310,11.88],[-242,11.66],[-166,12.15],[-78,12.95],[0,13.1],[87,13.15]]);
 const rampE=z=>profile(z,[[-650,6.2],[-620,7.95],[-590,9.54],[-565,10.28],[-540,10.68],[-512,11.19],[-497.59,11.63]]);
 const low=z=>profile(z,[[-650,5.2],[-600,5.15],[-520,4.63],[-460,4.28],[-350,4.07],[-242,4],[-158,4.05],[-64,4.38],[0,4.65],[56,5.68],[100,6.8],[145,6.7]]);
 function path(ids){
  const points=ids.flatMap(id=>routes.get(id)[6]);
  return points.map(([x,z])=>[z,x]).sort((a,b)=>a[0]-b[0])
 }
 let east,west,rampD,eRamp;
 const ground=[];
 function center(z){return (profile(z,east)+profile(z,west))/2}
 function inside(x,z){
  return !!east&&z>=first&&z<=last&&x>-1700&&x<-1370&&Math.abs(x-center(z))<19
 }
 function width(z){return profile(z,[[first,5],[-610,4.6],[-540,4.05],[-75,4.05],[38,4.85],[100,5],[last,5]])}
 function section(z){
  const u=profile(z,east),v=profile(z,west),w=width(z),c=(u+v)/2;
  const d=Math.max(w+.28,(v-u)/2);
  return [c-d,c+d,w]
 }
 function id(x,z){return tkey(Math.floor(x/128),Math.floor(z/128))}
 function batch(x,z){
  const k=id(x,z);
  if(!batches.has(k))batches.set(k,[]);
  return batches.get(k)
 }
 function contact(a,b,c,d){
  const X=[a,b,c,d].map(q=>q[0]),Z=[a,b,c,d].map(q=>q[2]);
  for(let i=Math.floor(Math.min(...X)/128);i<=Math.floor(Math.max(...X)/128);i++)
   for(let j=Math.floor(Math.min(...Z)/128);j<=Math.floor(Math.max(...Z)/128);j++){
    const key=tkey(i,j);
    if(!sheets.has(key))sheets.set(key,[]);
    sheets.get(key).push([a,b,c],[a,c,d])
   }
 }
 function floor(x,z,y){
  let best=null,d=.45;
  for(const [a,b,c] of sheets.get(id(x,z))||[]){
   const u=b[0]-a[0],v=b[2]-a[2],w=c[0]-a[0],q=c[2]-a[2],det=u*q-v*w;
   if(Math.abs(det)<.0001)continue;
   const i=((x-a[0])*q-(z-a[2])*w)/det,j=(u*(z-a[2])-v*(x-a[0]))/det;
   if(i< -1e-5||j< -1e-5||i+j>1.00001)continue;
   const height=a[1]+(b[1]-a[1])*i+(c[1]-a[1])*j,cost=Math.abs(height-y);
   if(cost<d){best=height;d=cost}
  }
  return best
 }
 // Is one of these decks well above the ground here, or the bend's own pavement on it?
 function above(x,z){
  if(bendHolds(x,z))return true;
  const y=Rebuild.surface(x,z);
  for(const [a,b,c] of sheets.get(id(x,z))||[]){
   const u=b[0]-a[0],v=b[2]-a[2],w=c[0]-a[0],q=c[2]-a[2],det=u*q-v*w;
   if(Math.abs(det)<.0001)continue;
   const i=((x-a[0])*q-(z-a[2])*w)/det,j=(u*(z-a[2])-v*(x-a[0]))/det;
   if(i>=0&&j>=0&&i+j<=1&&a[1]+(b[1]-a[1])*i+(c[1]-a[1])*j-y>2.5)return true
  }
  return false
 }
 function run(points,opt={}){
  let s=0;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],L=Math.hypot(b[0]-a[0],b[2]-a[2]);
   if(L<.005)continue;
   // All segments on a path share boundary cross-sections, even across tiles.
   const pt=(t,f,h)=>[lerp(a[0]+a[3]*f,b[0]+b[3]*f,t),lerp(a[1],b[1],t)+h,lerp(a[2]+a[4]*f,b[2]+b[4]*f,t)];
   const center=pt(.5,0,0),list=batch(center[0],center[2]);
   const strip=(u,v,h,col,l=0,r=1,walk=false)=>{
    const p=[pt(l,u,h),pt(l,v,h),pt(r,v,h),pt(r,u,h)];
    list.push([...p,col]);if(walk)contact(...p)
   };
   const face=(u,h,H,c)=>list.push([pt(0,u,h),pt(0,u,H),pt(1,u,H),pt(1,u,h),c]);
   const w=Math.hypot(a[3],a[4]),guard=opt.guard?.(...center);
   strip(-1,1,0,opt.color||asphalt,0,1,true);
   if(!opt.atGrade||opt.flyover&&center[2]>=86){
    strip(-1,1,-.63,'#777875');
    for(const side of [-1,1])face(side,-.63,0,stone)
   }
   if(opt.support){
    const [x,y,z]=center;
    if(opt.support(x,z,s,L)){
     list.push({pier:true,x,y,z,w:Math.min(3.2,w*.48)})
    }
   }
   for(const side of [-1,1]){
    if(opt.girder&&guard){
     // Edge beams and lower flanges follow the surveyed bridge profile.
     const edge=side*(1-.53/w);
     face(edge,-1.15,-.56,steel);
     strip(edge-.19/w,edge+.19/w,-1.15,steel);
     strip(edge-.16/w,edge+.16/w,-.73,steel)
    }
    if(guard===true||guard===side){
     const k=side*(1-.22/w);
     face(k,0,.86,stone);face(side,0,.86,stone);strip(k,side,.86,'#c6c3b6');
     list.push({barrier:true,a:pt(0,k,0),b:pt(1,k,0)})
    }
    if(opt.curb&&guard){
     const cur=side*(1-opt.curb/w);
     strip(cur,side,.118,'#c5bfb2');face(cur,0,.118,stone)
    }
    if(opt.plain||opt.paint&&!opt.paint(...center))continue;
    const edge=side*(1-((opt.curb||0)+.35)/w);
    strip(edge-.07/w,edge+.07/w,.028,side===opt.median?yellow:white)
   }
   if(opt.lanes&&(!opt.paint||opt.paint(...center)))for(const o of opt.lanes===true?[0]:opt.lanes){
    for(let j=Math.floor(s/12)*12;j<s+L;j+=12)if(j+3>s)
     strip(o-.07/w,o+.07/w,.029,white,Math.max(0,(j-s)/L),Math.min(1,(j+3-s)/L))
   }
   s+=L
  }
 }
 /* Arch Street's bend into Schuylkill Avenue, where ramp H comes in. The
    outline is the City's curb line. Ribbons cannot make this shape: laid over
    each other they left an unbounded patch of asphalt. Lane lines are inferred:
    two lanes off Arch Street, one off the ramp. */
 const BEND=[[-1497,-504.6],[-1494.6,-504.9],[-1492.9,-505.6],[-1491.4,-506.6],[-1490.2,-508.3],[-1485.4,-507.4],[-1486.7,-505],[-1477.2,-503.5],[-1476.2,-501.7],[-1474.9,-500.1],[-1473.4,-498.8],[-1471.6,-497.7],[-1464.7,-495.9],[-1456.9,-494.7],[-1452.7,-493.7],[-1448.7,-492.4],[-1445.9,-491.1],[-1443.3,-489.6],[-1440.8,-487.8],[-1438.6,-485.7],[-1436.6,-483.3],[-1435,-480.8],[-1431.1,-475.5],[-1430.7,-475.3],[-1430.2,-475.4],[-1429.9,-475.8],[-1427.3,-480.9],[-1425.2,-486.2],[-1423.5,-491.6],[-1422,-497.7],[-1417.1,-496.8],[-1420.4,-484.2],[-1438.7,-422],
  [-1453.7,-422],[-1443.7,-463.8],[-1443.8,-466.2],[-1444.3,-468.6],[-1445.1,-470.9],[-1446.2,-473.1],[-1447.6,-475.1],[-1449.3,-476.8],[-1451.1,-478.3],[-1453.2,-479.6],[-1471.3,-488.2],[-1474,-489.3],[-1476.6,-490.1],[-1497,-493.6]];
 const OPEN=new Set([4,29,32,BEND.length-1]); // edges where a road carries on: ramp E, ramp H, the avenue, Arch Street
 const bendY=(x,z)=>x< -1478&&z< -504?lerp(rampE(z),upper(z),smooth(-509,-504,z)):upper(z);
 const bendHolds=(x,z)=>{if(x< -1497||x> -1417||z< -509||z> -422)return false;let hit=false;for(let i=0,j=BEND.length-1;i<BEND.length;j=i++){const [a,b]=BEND[i],[c,d]=BEND[j];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))hit=!hit}return hit};
 function bend(){
  const cut=(q,c,s)=>{const o=[];q.forEach((p,i)=>{const n=q[(i+1)%q.length],d=s*(p[1]-c),e=s*(n[1]-c);if(d>=0)o.push(p);if(d*e<0){const f=d/(d-e);o.push([lerp(p[0],n[0],f),c])}});return o};
  const lay=(q,h,col,walk)=>{
   // In bands, because the street rises and falls along the avenue.
   const Z=q.map(p=>p[1]);
   for(let c=Math.floor(Math.min(...Z)/4)*4;c<Math.max(...Z);c+=4){
    const b=cut(cut(q,c,1),c+4,-1);
    for(let i=2;i<b.length;i++){
     let t=[b[0],b[i-1],b[i]];const s=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]);
     if(Math.abs(s)<1e-4)continue;if(s<0)t.reverse();
     const v=t.map(([x,z])=>[x,bendY(x,z)+h,z]);v.push(v[2]);batch(t[0][0],t[0][1]).push([...v,col]);if(walk)contact(...v)
    }
   }
  };
  const ring=BEND.map(p=>new T3.Vector2(...p));
  for(const f of T3.ShapeUtils.triangulateShape(ring,[]))lay(f.map(i=>BEND[i]),0,asphalt,true);
  const turn=Math.sign(T3.ShapeUtils.area(ring)),shift=(P,o,shut)=>P.map((p,i)=>{
   const a=P[shut?(i+P.length-1)%P.length:Math.max(0,i-1)],b=P[shut?(i+1)%P.length:Math.min(P.length-1,i+1)],u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],l=Math.hypot(...u)||1,m=Math.hypot(...v)||1;
   const n=[u[1]/l+v[1]/m,-u[0]/l-v[0]/m],k=Math.hypot(...n)||1,w=typeof o==='function'?o(i):o,j=w*2/Math.max(k*k,1.2)*1;
   return [p[0]+n[0]*j*(k?1:0),p[1]+n[1]*j]
  });
  // A granite curb with the sidewalk behind it.
  const back=shift(BEND,.3*turn,true);
  BEND.forEach((p,i)=>{
   if(OPEN.has(i))return;
   const j=(i+1)%BEND.length,q=BEND[j],r=back[j],s=back[i],y=(a,h)=>[a[0],bendY(...a)+h,a[1]],list=batch(p[0],p[1]);
   lay([p,q,r,s],.125,'#c5bfb2');list.push([y(p,-.02),y(p,.125),y(q,.125),y(q,-.02),stone],[y(s,-.35),y(s,.125),y(r,.125),y(r,-.35),stone])
  });
  function paint(P,dash){
   let s=0;for(let i=1;i<P.length;i++){
    const [a,b]=[P[i-1],P[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/L*.07,-(b[0]-a[0])/L*.07],at=(f,k)=>[lerp(a[0],b[0],f)+n[0]*k,lerp(a[1],b[1],f)+n[1]*k];
    for(let d=dash?Math.floor(s/12)*12:s;d<s+L;d+=dash?12:L+1){const f=Math.max(0,(d-s)/L),g=dash?Math.min(1,(d+3-s)/L):1;if(g>f)lay([at(f,-1),at(f,1),at(g,1),at(g,-1)],.029,white)}
    s+=L
   }
  }
  // Lane lines at a distance from the inner curb, from Arch Street round to the avenue.
  const inner=BEND.slice(33).reverse(),run=[0];inner.forEach((p,i)=>i&&run.push(run[i-1]+Math.hypot(p[0]-inner[i-1][0],p[1]-inner[i-1][1])));
  const total=run.at(-1),fine=P=>P.flatMap((p,i)=>i?[1,2,3,4].map(k=>[lerp(P[i-1][0],p[0],k/4),lerp(P[i-1][1],p[1],k/4)]):[p]);
  paint(shift(inner,i=>turn*lerp(5.3,5,run[i]/total)),true);
  const nose=[-1430.6,-474.6],end=[-1443.5,-422],part=(f,g)=>[f,g].map(k=>[lerp(nose[0],end[0],k),lerp(nose[1],end[1],k)]);
  paint(part(0,.24));paint(part(.24,1),true);
  // The terrain keeps below the whole bend.
  for(const o of [3,8,13])ground.push(...fine(shift(inner,turn*o)).map(([x,z])=>[x,bendY(x,z),z,0,3,900]))
 }
 function southern(z,base,join,start){
  const [x,y,w]=base,t=smooth(start,join.z,z),L=Math.hypot(join.dx,join.dz);
  const tangent=join.x+(z-join.z)*join.dx/join.dz;
  return [lerp(x,tangent,t),y,lerp(w,join.half*join.dz/L,t),lerp(0,-join.half*join.dx/L,t)]
 }
 function longitudinal(start,end,section,opts){
  const n=Math.ceil((end-start)/2),p=[];
  for(let i=0;i<=n;i++){
   const z=i===n?end:lerp(start,end,i/n),[x,y,w,v=0]=section(z);
   p.push([x,y,z,w,v])
  }
  run(p,opts)
 }
 function prepare(){
  ground.length=0;sheets.clear();batches.clear();routes.clear();painted.clear();
  for(const row of Geography.graph.street)routes.set(row[0],row);
  east=path([12913,13209,13208]);west=path([13162,13211,13210,13142]);rampD=path([13166]);eRamp=path([12352]);
  for(const n of [12913,13209,13208,13162,13211,13210,13142,13166,12352,12912,12347,12346,12400])painted.add(n);
  for(const side of [-1,1]){
   const join=side>0?out.overpass:out.ground;
   longitudinal(first,join.z,z=>{
    const [a,b,w]=section(z),x=side<0?a:b;
    const h=z<80?low(z)+(side>0?.95*(1-smooth(first,-546,z)):0):
     profile(z,[[80,low(80)],[100,side>0?7.09:6.8],[join.z,join.h]]);
    return southern(z,[x,h,w],join,88)
   },{atGrade:true,flyover:side>0,lanes:true,median:-side,guard:(x,h,z)=>side<0?true:z> -303&&(z<34||z>74)?true:-1})
  }
  // Ramp D enters at the east edge before tapering into the westbound lanes.
  longitudinal(first,-303.79,z=>{
   const [,x,w]=section(z),a=profile(z,rampD),u=smooth(-352,-303.79,z);
   return [lerp(Math.max(a,x+w+2.38),x+w,u),low(z)+1.5*(1-smooth(first,-515,z))+.012*smooth(first,-590,z),lerp(2.5,.01,u)]
  },{atGrade:true,paint:(x,h,z)=>z< -359,guard:(x,h,z)=>z< -319?1:false});
  // A retained west bank and open river-side arcade beneath the lid.
  // Both faces are outside all through and merge lanes at the same station.
  const sidewall=(z,side)=>{
   const [a,b,w]=section(z),edge=side<0?a-w-.22:Math.max(b+w,z< -308?profile(z,rampD)+2.5:b+w)+.17;
   return [edge,low(z),z]
  };
  for(let z=-500;z< -64;z+=2){
   const a=sidewall(z,-1),b=sidewall(z+2,-1),c=sidewall(z,1),d=sidewall(z+2,1);
   const records=batch(center(z),z),lift=([x,y,z],h)=>[x,h,z];
   const hi=upper(z)-.65,hj=upper(z+2)-.65;
   records.push([a,b,lift(b,hj),lift(a,hi),'#9c9991']);
   records.push([lift(c,-1.6),lift(d,-1.6),d,c,'#817e77']);
   if(z%16===0){
    records.push({beam:true,left:a,right:c,top:hi});
    records.push({post:true,x:c[0]+.6,y:hi,z})
   }
  }
  // The lid carries N/S Schuylkill Avenue across the covered highway.
  // Its open end runs from (-1478,-505) to (-1416,-496) in the 2022 survey,
  // not square to the lanes.
  longitudinal(-499,-64,z=>{
   const c=center(z),right=profile(z,[[-500,16],[-484,13],[-435,14],[-340,13],[-285,12],[-185,10],[-145,11],[-64,14]]);
   return [c+(right-19)/2,upper(z)-.055,(right+19)/2,2.7*(1-smooth(-499,-475,z))]
  },{plain:true,color:'#bcb6aa',guard:(x,h,z)=>z< -371||z> -331&&z< -258||z> -229&&z< -100?1:false});
  const avenue=path([12911,12899,12314,13304,13305,12313]);
  bend();
  longitudinal(-422,82.41,z=>[lerp(-1446.2,profile(z,avenue),smooth(-422,-395,z)),upper(z),z< -240?lerp(7.5,7.8,smooth(-422,-395,z)):6.9],{
   lanes:[-1/3,1/3],paint:(x,h,z)=>Math.abs(z+350)>22&&Math.abs(z+243)>15&&Math.abs(z+79)>14,
   guard:(x,h,z)=>z> -60&&z<65?true:false
  });
  const spur=path([13306]);
  longitudinal(-171.04,-76.68,z=>[profile(z,spur),upper(z)+.009,3.35],{lanes:true,paint:(x,h,z)=>z> -158&&z< -92});
  const hRamp=path([12912]),aRamp=path([12347]),bRamp=path([12346]);
  longitudinal(first,-496.6,z=>[profile(z,hRamp),upper(z),2.5],{guard:(x,y,z)=>z< -478&&z>-608});
  longitudinal(first,-507.4,z=>[profile(z,eRamp),rampE(z),2.5],{guard:(x,y,z)=>z< -509&&z> -590});
  longitudinal(-76.68,65.93,z=>[profile(z,aRamp),lerp(upper(-76.68),low(65.93),smooth(-76.68,65.93,z)),2.55],{guard:(x,y,z)=>z<24&&z>-60});
  longitudinal(82.41,out.onramp.z,z=>southern(z,[profile(z,bRamp),lerp(13.15,out.onramp.h,(z-82.41)/(out.onramp.z-82.41)),2.6],out.onramp,93),{guard:(x,y,z)=>z>98});
  function cross(ids,a,b,w,profileY,opts={}){
   let line=ids.flatMap(n=>routes.get(n)[6]).sort((p,q)=>p[0]-q[0]);
   // The centerline turns into the avenue. The deck itself runs straight on.
   if(opts.square){
    const far=line.filter(p=>p[0]>=opts.square),[p,q]=[far[0],far.at(-1)],k=(q[1]-p[1])/(q[0]-p[0]);
    line=[[a,p[1]+(a-p[0])*k],...far]
   }
   const n=Math.ceil((b-a)/2),points=[];
   for(let i=0;i<=n;i++){
    const x=lerp(a,b,i/n),z=profile(x,line)+(opts.shift||0)*smooth(b,b-18,x);
    // Lie just clear of the lid and the avenue wherever this crosses them.
    const y=opts.over?lerp(profile(x,profileY),upper(z)+opts.over[2],1-smooth(...opts.over.slice(0,2),x)):profile(x,profileY);
    // A road that bends keeps its width square to its own direction.
    const half=typeof w==='function'?w(x):w,l=x-6,r=Math.min(b,x+6),turn=opts.bend?Math.atan2(profile(r,line)-profile(l,line),r-l):0;
    points.push([x,opts.rise?Math.max(y,x> -1484?upper(z)+.03:-9):y,z,-Math.sin(turn)*half,Math.cos(turn)*half])
   }
   if(opts.rise)ground.push(...points);
   run(points,{lanes:true,girder:true,curb:1.45,guard:(x,h,z)=>x>opts.bank&&x<b-25,paint:(x,h,z)=>x>opts.bank-8,
    support:(x,z,s,L)=>x>opts.bank+16&&x<b-46&&Math.floor(s/48)!==Math.floor((s+L)/48),...opts})
  }
  cross([12351,13041],-1621.12,-1497,5.35,[[-1621,11.27],[-1492,11.63],[-1431,11.48]],{bank:-1438,rise:1,bend:1,curb:0,paint:x=>x> -1604});
  // One deck carries both directions of the boulevard, 28 m wide in the
  // survey, and it meets the avenue at full width.
  cross([13216,13217],-1457,-1270,z=>lerp(7.2,4.33,smooth(-1292,-1272,z)),[[-1457.34,11.58],[-1390,11.74],[-1320,12.15],[-1270,12.38]],{bank:-1438,curb:1.15,square:-1436,shift:-2.2,over:[-1445,-1425,-.012],paint:x=>x> -1438,guard:x=>x> -1432&&x< -1305?-1:false});
  cross([13218,13219],-1468,-1270,z=>lerp(7.8,4.33,smooth(-1292,-1272,z)),[[-1469,11.77],[-1391,11.74],[-1320,12.12],[-1270,12.31]],{bank:-1438,curb:1.15,square:-1436,shift:3,over:[-1445,-1425,-.012],paint:x=>x> -1438,guard:x=>x> -1432&&x< -1305?1:false});
  cross([12082,13220,13221],-1650,-1310,11,[[-1650,11.25],[-1567,11.39],[-1504,11.68],[-1426,11.57],[-1353,11.38],[-1310,10.63]],{bank:-1474,curb:2.3});
  cross([12136,12381,13212,13213],-1660,-1286,8.2,[[-1660,12.16],[-1564,12.88],[-1480,13.2],[-1410,12.18],[-1370,11.26],[-1286,8.88]],{bank:-1528});
  cross([12311,13226,13227],-1682,-1320,8.2,[[-1682,13.6],[-1638,13.15],[-1548,13.22],[-1450,12.1],[-1424,11.92],[-1320,9.68]],{bank:-1595});
 }
 // Remove duplicate source lanes before props and highway colliders are built.
 function grade(t,D){
  if(!east||t.i< -14||t.i> -10||t.j< -6||t.j>1)return;
  const x=t.i*128,z=t.j*128;
  D.ride=D.ride?.filter(r=>!bendHolds((r[0]+r[3])/2,(r[1]+r[4])/2));
  D.s=D.s.filter(([cls,p,k])=>!painted.has(k)||p.every(([x,z])=>z<first||z>last));
  if(D.transit){
   function keep([a,b,w,br,s,m]){
    const X=(a[0]+b[0])/2,Z=(a[2]+b[2])/2;
    if(Z<first||Z>last)return true;
    if(m==='motorway'||m==='motorway_link'){
     const cut=m==='motorway_link'?out.onramp.z:br?out.overpass.z:out.ground.z;
     return Z>=cut||Math.abs(X-center(Z))>60
    }
    if(m!=='primary')return true;
    if(Math.abs(X-center(Z))<31&&Z>=-525&&Z<=98)return false;
    if(Math.abs(b[0]-a[0])<Math.abs(b[2]-a[2]))return true;
    return ![[-1650,-1430,-516,-455],[-1459,-1270,-379,-310],[-1650,-1310,-276,-207],
      [-1660,-1286,-105,-27],[-1682,-1320,67,143]].some(([x,X1,z,Z1])=>X>=x&&X<=X1&&Z>=z&&Z<=Z1)
   }
   D.transit.way=D.transit.way.filter(keep);D.transit.main=D.transit.main.filter(keep)
  }
  // The street that leads here from the yards lies on the terrain, not in it.
  for(const [X,y,Z,,w,most=400] of ground)for(let i=Math.ceil((X-x-w-4)/4);i<=(X-x+w+4)/4;i++)for(let j=Math.ceil((Z-z-w-4)/4);j<=(Z-z+w+4)/4;j++){
   if(i<0||j<0||i>32||j>32||Math.hypot(x+i*4-X,z+j*4-Z)>w+4)continue;
   const k=j*33+i,h=Math.round((y-.14)*100);if(D.h[k]>h&&D.h[k]-h<most)D.h[k]=h
  }
  for(let j=0;j<=32;j++){
   const Z=z+j*4;if(Z<first||Z>last+12)continue;
   const [a,b,w]=section(Z),left=a-w-4,right=Math.max(b+w,Z<-309?profile(Z,rampD)+2.5:b+w)+4;
   for(let i=0;i<=32;i++){
    const X=x+i*4,k=j*33+i;
    if(Z< -497&&Math.abs(X-profile(Z,eRamp))<6.5)D.h[k]=Math.min(D.h[k],Math.round(100*(rampE(Z)-.19)));
    if(Z>=-500&&Z<=-64&&X>=right&&X<b+36){
     // Below the covered street, discard DEM returns from the upper deck
     // at the shoreline. Keep the bank below the visible fascia.
     const taper=1-smooth(right,right+10,X);
     D.h[k]=Math.min(D.h[k],Math.round(100*(.16+taper*(low(Z)-.47))))
    }
    if(X<left||X>right)continue;
    if(Z>102){
     const d=out.ground.z-Z,h=out.ground.h+.0086*d;
     const reach=out.ground.x-d*out.ground.dx/out.ground.dz;
     if(Math.abs(X-reach)<7.4){
      // A common abutment grade under both lane edges, easing back to
      // raw 4 m terrain once the complete oblique end section is ashore.
      const level=h-.22*smooth(0,20,d);
      D.h[k]=Math.round(lerp(level*100,D.h[k],smooth(4,12,-d)))
     }
     if(Z>last)continue
    }
    D.h[k]=Math.min(D.h[k],Math.round(100*(low(Z)-.28)))
   }
  }
 }
 function draw(t,G){
  const records=batches.get(tkey(t.i,t.j));if(!records)return;
  const g=new GB();
  for(const item of records){
   if(item.barrier){
    const {a,b}=item,o=addCol((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(a[0]-b[0],a[2]-b[2])/2,.11,Math.atan2(a[2]-b[2],b[0]-a[0]),'parapet');
    o.y0=Math.min(a[1],b[1]);o.y1=Math.max(a[1],b[1])+.9;t.colO.push(o)
   }else if(item.post){
    const {x,y,z}=item;
    g.bx(x,-1.4,z,.95,y+1.5,1.12,stone);
    g.box(x,y-.47,z,1.33,.32,1.53,steel)
   }else if(item.beam){
    const {left:a,right:b,top:h}=item;
    g.box((a[0]+b[0])/2,h-.18,a[2],b[0]-a[0]+2,.43,.61,steel);
    for(const x of [a[0]+2.55,b[0]-2.55])g.box(x,h-.44,a[2],1.14,.045,.29,'#fff1c7',{glow:1.65})
   }else if(item.pier){
    const {x,y,z,w}=item;
    if(Rebuild.surface(x,z)<1)g.bx(x,-1.55,z,2,y+.9,w*2,stone)
   }else g.quad(...item)
  }
  const m=g.mesh();m.name='Station district · I-76 and upper streets';G.add(m)
 }
 return {prepare,grade,draw,floor,above,inside}
})();
