/* The radio and television masts of Roxborough, on the hill over Manayunk.
   js/skyline.js draws them as plain posts from far off. Within NEAR metres this file
   puts up the real thing: lattice, guy wires, anchors. `up` tells the far drawing
   which masts stand here, and it leaves out only those, so none is ever missing.

   Places are OpenStreetMap's, set right by the 2022 laser survey, which also gives the
   tops (metres, on the map's own datum). See docs/sky.md. */
'use strict';
const AntennaFarm=(()=>{
 const NEAR=450,BUILD=620,GONE=700,RED=0xb8452f,WHITE=0xe6e2d8,WIRE=0x6f7679;
 /* x, z, g: the ground, top, w: width at the foot and at the top, pole: length of the bare antenna on top,
    sides, guys: [first wire's direction in degrees, outer ring, inner ring], gy: the ground at each anchor as anchors() lists them, rings: [height, reach] of antennas.
    The Fox mast's top is from its published 1,184 ft: the survey lost it above 205 m. */
 const list=[
  {name:'Fox',x:-6362.8,z:-9772.3,g:68.2,top:429.2,w:[2.8,2.8],pole:18,sides:3,guys:[16,245,144],gy:[71.1,82.7,48.6,54,82.9,79],rings:[[300,2.6]]},
  {name:'Banks',x:-6470.9,z:-9936.6,g:67.2,top:398.6,w:[3,3],pole:19,sides:3,guys:[44,211,124],gy:[72,67.9,69.5,74.9,81.7,81.8],rings:[[352,6],[294,3.4]]},
  {name:'Old WCAU',x:-6198.4,z:-9943.5,g:86.2,top:209,w:[3,3],pole:0,sides:3,guys:[12,88,52],gy:[87.1,88.5,83.1,86.4,83.7,83.9],rings:[]},
  {name:'WCAU',x:-6189.2,z:-9911.7,g:88.7,top:432.4,w:[3,3],pole:0,sides:3,guys:[26,238,140],gy:[81.4,71.1,63.1,75.5,87,85],rings:[],arms:11},
  {name:'KYW and WPVI digital',x:-6712.2,z:-10017.4,g:73.9,top:448.6,w:[2.7,2.5],pole:12,sides:3,guys:[40,245,144],gy:[54.6,79.6,42.3,46.6,93.7,87.7],rings:[[420,2.4]]},
  {name:'KYW and WPVI',x:-6699.6,z:-10044.9,g:76.8,top:398.2,w:[3,2.6],pole:0,sides:3,guys:[4,211,124],gy:[80.9,89.6,48,53.5,90.3,88.7],rings:[[397,3.6],[337,3.8],[322,3],[265,3.4]]},
  {name:'WFIL',x:-6685.3,z:-10105.9,g:83,top:248.9,w:[3.2,2],pole:5,sides:4,guys:[0,105,62],gy:[84.7,84.6,76.4,77.9,82,83.6,90.4,88.2],rings:[]},
  {name:'Channel 48',x:-6529.3,z:-10183.8,g:78.6,top:390,w:[2.4,2.4],pole:16,sides:3,guys:[0,204,120],gy:[83.2,81,84.6,86.4,99.6,92.7],rings:[[372,2.6]]},
  {name:'Gross',x:-6253.6,z:-9589.5,g:75.6,top:414.3,w:[3.2,3],pole:0,sides:3,guys:[34,235,138],gy:[72.3,49.3,46.9,58.1,83.7,81.2],rings:[[402,3],[382,3],[362,3],[323,4],[258,4]]},
  {name:'WFLN',x:-6405.5,z:-11743.6,g:124.8,top:236.9,w:[19,1],pole:12,sides:4},
  {name:'Ridge Avenue, north',x:-6563.3,z:-11944.4,g:129.2,top:220.7,w:[14,6.5],pole:0,sides:4},
  {name:'Ridge Avenue, west',x:-6635.9,z:-11714.4,g:125.3,top:243.8,w:[13,1.2],pole:4,sides:4}
 ];
 const up=new Float32Array(list.length),sites=list.map(()=>({state:'none',mesh:null,cols:[],it:null}));
 const BANDS=7,band=f=>Math.min(BANDS-1,Math.floor(f*BANDS))%2?WHITE:RED;
 const wide=(m,y)=>{const f=clamp((y-m.g)/(m.top-m.pole-m.g));return lerp(m.w[0],m.w[1],f)};
 const anchors=m=>{const o=[];if(m.guys)for(let k=0;k<m.sides;k++){const a=(m.guys[0]+k*360/m.sides)*Math.PI/180;for(const r of m.guys.slice(1))o.push([m.x+Math.cos(a)*r,m.z+Math.sin(a)*r,r])}return o};

 function* build(m,s){
  const g=new Mason.Builder(0),{x,z,sides:n}=m,H=m.top-m.g,head=m.top-m.pole,turn=m.guys?m.guys[0]*Math.PI/180:Math.PI/4;
  // a corner of the lattice; w is the width of a side
  const P=(k,y)=>{const a=turn+k*TAU/n,r=wide(m,y)/2/Math.sin(Math.PI/n);return [x+Math.cos(a)*r,y,z+Math.sin(a)*r]};
  const solid=(px,pz,r,y0,y1)=>s.cols.push([px,pz,r,y0,y1]);
  g.world();
  const foot=m.guys?m.g+1.2:m.g-.3;
  if(m.guys){g.turn(x,z,[[2.9,m.g-1],[2.9,m.g+.5],[1.2,m.g+.5],[1,foot],[0,foot]],8,0xaaa79c);solid(x,z,2,m.g-1,m.top)}
  else for(let k=0;k<n;k++){const p=P(k,m.g);g.turn(p[0],p[2],[[1.1,m.g-1.2],[1.1,m.g+.35],[0,m.g+.35]],8,0xaaa79c);solid(p[0],p[2],.8,m.g-1,m.g+9)}
  for(let y=foot,i=0;y<head-.05;i++){
   const step=m.guys?4:clamp(wide(m,y)*.75,3,9),t=head-y<step*1.5?head:y+step,c=band((y-m.g)/H),leg=m.guys?.19:.22;
   for(let k=0;k<n;k++){const a=P(k,y),b=P(k+1,y),d=P(k,t),e=P(k+1,t);g.bar(a,d,leg,c);g.bar(d,e,.07,c);g.bar(i%2?a:b,i%2?e:d,.08,c);if(!m.guys)g.bar(i%2?b:a,i%2?d:e,.08,c)}
   if(m.guys)g.bar([x,y,z],[x,t,z],.1,0x3d4245);                                   // the line that feeds the antenna
   y=t;if(i%12===11)yield
  }
  if(m.pole){g.turn(x,z,[[.42,head],[.3,m.top-.4],[0,m.top]],8,WHITE)}
  for(const [y,r] of m.rings||[])for(let k=0;k<6;k++){const a=turn+k*TAU/6,q=[x+Math.cos(a)*r,y,z+Math.sin(a)*r];g.bar([x,y-.5,z],q,.06,WIRE);g.bar([q[0],y-1.6,q[2]],[q[0],y+1.6,q[2]],.17,0xd5d6d0)}
  if(m.arms){                                                                       // three antennas on a triangle of beams
   const y=m.top-6.4,T=k=>{const a=turn+k*TAU/3;return [x+Math.cos(a)*m.arms,y,z+Math.sin(a)*m.arms]};
   for(let k=0;k<3;k++){const a=T(k),b=T(k+1),c=P(k,y-9);for(const h of [0,1.8]){g.bar([x,y+h,z],[a[0],y+h,a[2]],.16,RED);g.bar([a[0],y+h,a[2]],[b[0],y+h,b[2]],.1,RED)}g.bar(c,a,.12,RED);g.turn(a[0],a[2],[[.35,y],[.3,m.top-.2],[0,m.top]],8,WHITE)}
  }
  yield;
  for(const f of [.33,.66,1])for(const q of f===1?[[x,z]]:[0,1,2].map(k=>{const p=P(k,m.g+H*f);return [p[0],p[2]]}))g.turn(q[0],q[1],[[.28,m.g+H*f],[.28,m.g+H*f+.55],[0,m.g+H*f+.75]],6,0xc22a1c);
  for(const [i,[ax,az,r]] of anchors(m).entries()){
   const y=m.gy[i],outer=r===m.guys[1],k=Math.atan2(az-z,ax-x),F=outer?[.58,.76,.94]:[.16,.3,.44];
   g.frame(ax,az,Math.cos(k),Math.sin(k),-Math.sin(k),Math.cos(k));g.box(-1.3,1.3,y-1.2,y+.9,-.8,.8,0xaaa79c,0,'u');g.world();solid(ax,az,1.2,y-1,y+1.2);
   for(const f of F){const t=m.g+(head-m.g)*f,w=wide(m,t)/2/Math.sin(Math.PI/n),b=[x+Math.cos(k)*w,t,z+Math.sin(k)*w],a=[ax,y+.8,az];
    // a wire hangs a little: eight pieces, lowest in the middle
    const sag=r*.018,at=q=>[lerp(a[0],b[0],q),lerp(a[1],b[1],q)-sag*4*q*(1-q),lerp(a[2],b[2],q)];for(let i=0;i<8;i++)g.bar(at(i/8),at((i+1)/8),.045,WIRE)}
   yield
  }
  const mesh=yield* g.slowMesh('Mast '+m.name);mesh.visible=false;return mesh
 }
 const drop=s=>{if(s.mesh){s.mesh.removeFromParent();s.mesh.geometry.dispose()}for(const c of s.solids||[])rmCol(c);Object.assign(s,{state:'none',mesh:null,it:null,cols:[],solids:null})};
 function update(p,all){
  if(!W.city)return;const t0=performance.now();
  list.forEach((m,i)=>{
   const s=sites[i],d=Math.hypot(m.x-p.x,m.z-p.z);
   if(d>GONE){if(s.state!=='none')drop(s);up[i]=0;return}
   if(s.state==='none'&&d<BUILD){s.it=build(m,s);s.state='work'}
   while(s.state==='work'&&(all||performance.now()-t0<1.5)){const r=s.it.next();if(!r.done)continue;
    s.mesh=r.value;s.it=null;s.state='up';W.city.add(s.mesh);s.solids=s.cols.map(([x,z,r,y0,y1])=>{const o=addCol(x,z,r,r,0,'tower');o.y0=y0;o.y1=y1;return o})}
   // one or the other, decided in the same place for both drawings
   if(s.mesh){up[i]=d<(up[i]?NEAR+40:NEAR)?1:0;s.mesh.visible=!!up[i]}
  })
 }
 {const f=updateSky;updateSky=function(dt){f(dt);if(W.cam)update(W.cam.position)}}
 return {list,up,sites,anchors,update,band,wide,BANDS}
})();
