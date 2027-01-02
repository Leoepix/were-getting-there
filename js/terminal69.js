/* 69th Street Transit Center. Local metres in the landmark survey frame: u east
   along the Market Street arcade, d south, zero at the front of the arcade.
   The concourse sits over the El. Only the stair down and the island belong to
   Metro, so walking into the hall doesn't count as reaching a train. */
'use strict';
const Terminal69=(()=>{
 const {M,sign,gable}=OuterLandmarks.kit,{arch,square,column}=Landmarks.parts,S=FINISH;
 const H=35.3,BRIDGE=37.1,brick=0x8e4635,trim=0xd8cbb4,iron=0x23483f,cream=0xeaddbc,
       steel=0x9caaa8,blue=0x1266ac,tile=0x9a604a,glass=0x435964,red=0x9f392b;
 let site,well,boarding;
 const place=o=>{site=o},owns=fid=>!!site&&fid===site.fid;
 function world(u,d){
  const [x,z,a,c]=site.f;return {x:x+u*a-d*c,z:z+u*c+d*a}
 }
 function local(X,Z){
  const [x,z,a,c]=site.f,b=X-x,k=Z-z,l=a*a+c*c;
  return [(b*a+k*c)/l,(k*a-b*c)/l]
 }
 // The western end of the opening sits just beyond the mapped overpass.
 function flight(s,floor){
  boarding=null;
  const a=s+12,b=s+1;
  return well={a,b,ya:H,yb:floor(b),v0:-1.8,v1:1.8,street:-1,d:-1,g:0}
 }
 // Flat decks [left,right,back,front,height]. The upper flight of the footbridge
 // is a separate surface, with headroom over the sidewalk and the bus lane.
 const decks=[
  [5.4,36.7,-57,-20.3,H],[-18.6,5.4,-57,-7,H],
  [13.8,36.7,-80.6,-57,H],[11,31,-20.3,-14,H],
  [26,30,-9,24,BRIDGE]
 ];
 // [axis, width limits, start and end along that axis, bottom and top].
 const runs=[
  ['d',11,24,-4,-14,31.7,H],       // street steps
  ['d',26,30,-14,-9,H,BRIDGE],    // station end of the truss
  ['u',21,24,40,30,31.12,BRIDGE], // 69th Street sidewalk
  ['u',-34,-26,45,36.7,30.85,H],  // South Terminal
  ['u',-34,-26,-19.55,-17.9,34.46,H], // clear of the trolley loop
  ['d',23,31,-91,-80.6,30.95,H]   // North Terminal and M
 ];
 const pos=(axis,w,l,y)=>axis==='u'?[l,y,w]:[w,y,l];
 function floor(x,z,y){
  if(!site||x<site.x0-4||x>site.x1+14||z<site.z0-15||z>site.z1+35)return null;
  const [u,d]=local(x,z);
  if(d<-57&&d>-75&&well){
   const q=Metro.locate(x,z);
   if(q&&q.s>=well.b&&q.s<well.a&&Math.abs(q.v)<well.v1)return null
  }
  for(const [axis,l,r,a,b,h,k] of runs){
   const w=axis==='u'?d:u,t=axis==='u'?u:d;
   if(w<l||w>r||t<Math.min(a,b)||t>Math.max(a,b))continue;
   const v=lerp(h,k,(t-a)/(b-a));if(Math.abs(y-v)<.6)return v
  }
  for(const [l,r,b,f,h] of decks)if(u>=l&&u<=r&&d>=b&&d<=f&&Math.abs(y-h)<.6)return h;
  return null
 }
 // Use the same wall breaks for the model and the persistent tile colliders.
 function shell(box){
  const wall=(l,r,b,f,y=H+5,c=brick,base=27)=>box(l,r,base,y,b,f,c,S.brick);
  wall(5.4,11,-21,-20.3,H+11);wall(31,36.7,-21,-20.3,H+11);
  for(const [a,b] of [[-57,-34],[-26,-20.3]])wall(36,36.7,a,b,H+11);
  for(const [a,b] of [[-57,-43],[-35,-20.3]])wall(5.4,6.1,a,b,H+11);
  wall(-18.6,13.8,-57,-56.3,H+6.4);
  wall(5.4,13.8,-57,-56.3,H+11,brick,H+6.4);
  wall(13.8,15.1,-57,-56.3,H+11);wall(34.8,36.7,-57,-56.3,H+11);
  wall(-18.6,-18,-56.3,-34,H+6.4);wall(-18.6,-18,-26,-7,H+6.4);
  wall(-18,5.4,-7.6,-7,H+6.4);wall(4.8,5.4,-20.3,-7,H+6.4);
  for(const d of [-12,-21,-40,-50])box(-17.9,-15,H,H+3.9,d-2.55,d+2.55,glass,S.glazed);
  // The Market Street arcade and its three brick gables.
  wall(-47.8,5.4,-.5,0,H+3.2,trim);wall(-47.8,-47.3,-7,-.5,H+3.2,trim);
  // No columns through either track.
  wall(13.8,14.3,-80.6,-57,H+4.2,brick,H-.35);
  wall(36.2,36.7,-80.6,-57,H+4.2,brick,H-.35);
  wall(14.3,23,-80.6,-80,H+4.2,brick,H-.35);
  wall(31,36.2,-80.6,-80,H+4.2,brick,H-.35);
  wall(23,31,-80.6,-80,H+4.2,brick,H+3);
  for(const u of [14.5,36])box(u-.45,u+.45,26,H-.35,-78,-77,trim,S.stone);
  // Ticketing, fare lanes, benches and lamp bases.
  for(const u of [15.5,18.5,21.5,24.5,30.5,34.5])box(u-.17,u+.17,H,H+1.04,-53.5,-51.7,steel);
  for(const u of [13,29]){
   box(u-.38,u+.38,H,H+.56,-41,-35,iron);
   for(const d of [-45,-31])box(u-.18,u+.18,H,H+.65,d-.18,d+.18,iron)
  }
  for(const u of [17.67,24.33])box(u-.55,u+.55,H,H+.55,-20.8,-19.7,trim,S.stone);
  for(const u of [11,30.8])box(u-.12,u+.12,H,H+1.1,-19.8,-14,trim);
  box(24,26,27,H+1,-14,-9,trim,S.stone);
  box(30,31,H-.35,H+1,-14.12,-14,trim);
  box(11,11.25,27,H,-14,-4,trim,S.stone);
  for(const u of [26,29.7])box(u,u+.3,27,BRIDGE,-2.5,-1.9,trim,S.stone);
  box(26,26.2,BRIDGE-.35,BRIDGE+1.05,-9,24,steel);
  box(29.8,30,BRIDGE-.35,BRIDGE+1.05,-9,21,steel);
  box(26,30,BRIDGE-.35,BRIDGE+1.2,23.9,24,steel);
  box(26,30,27,BRIDGE,21,24,trim,S.stone)
 }
 // Thin rails on a sloping run. Heights track the treads, leaving the area
 // beneath the long bridge flight clear for somebody on the sidewalk.
 function guards(put){
  for(const [axis,l,r,a,b,h,k] of runs)for(const w of [l,r]){
   for(let i=0;i<6;i++){
    const [x,y,z]=pos(axis,w,lerp(a,b,(i+.5)/6),lerp(h,k,(i+.5)/6));
    const n=Math.abs(b-a)/12,dx=axis==='u'?n:.065,dz=axis==='u'?.065:n;
    put(x-dx,x+dx,y-.75,y+1.2,z-dz,z+dz)
   }
  }
  if(!well)return;
  for(const v of [well.v0,well.v1]){
   const [x,,z]=Metro.at(well.a,v),[u,d]=local(x,z);
   put(u-(well.a-well.b),u,H-.5,H+1.12,d-.07,d+.07)
  }
  const [x,,z]=Metro.at(well.b,0),[u,d]=local(x,z);
  put(u-.07,u+.07,H-.5,H+1.12,d-1.85,d+1.85)
 }
 function colliders(t){
  const ry=Math.atan2(-site.f[3],site.f[2]);
  function put(l,r,y0,y1,b,f){
   const p=world((l+r)/2,(b+f)/2),o=addCol(p.x,p.z,(r-l)/2,(f-b)/2,ry,'tower');
   Object.assign(o,{y0,y1,fid:site.fid});t.colO.push(o)
  }
  shell(put);guards(put)
 }

 // A semicircular opening with an actual soffit and a brick archivolt, open
 // below the spring line. Faces are drawn from both the porch and the hall.
 function opening(g,u,d,r,spring,top,depth,col){
  const n=g.lod?8:18;
  for(let i=0;i<n;i++){
   const a=Math.PI*i/n,b=Math.PI*(i+1)/n;
   const p=(t,z,R=r)=>[u+Math.cos(t)*R,spring+Math.sin(t)*R,z];
   for(const side of [-1,1]){
    const z=side>0?d:d-depth,A=p(a,z),B=p(b,z);
    g.poly([A,B,[B[0],top,z],[A[0],top,z]],[0,0,side],col,S.brick);
    if(!g.lod)g.poly([p(a,z+side*.035),p(b,z+side*.035),p(b,z+side*.035,r+.29),p(a,z+side*.035,r+.29)],[0,0,side],i%2?0xae6245:0x98492e)
   }
   g.poly([p(a,d),p(a,d-depth),p(b,d-depth),p(b,d)],[-Math.cos(a),-Math.sin(a),0],trim)
  }
 }
 function rail(g,a,b,col=steel){
  const y=(p,h)=>[p[0],p[1]+h,p[2]],n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.55);
  for(const h of g.lod?[1.04]:[.41,.72,1.04])g.bar(y(a,h),y(b,h),.035,col);
  for(let i=0;i<=n;i++){const p=a.map((q,j)=>lerp(q,b[j],i/n));g.bar(p,y(p,1.05),.036,col)}
 }
 function* ways(g,t,box){
  for(const [axis,l,r,a,b,h,k] of runs){
   const n=Math.ceil((k-h)/.165);
   for(let i=1;i<=n;i++){
    const A=lerp(a,b,(i-1)/n),B=lerp(a,b,i/n),y=lerp(h,k,i/n);
    const step=(m,p,q,v,c)=>axis==='u'?box(Math.min(m,p),Math.max(m,p),q,v,l,r,c):box(l,r,q,v,Math.min(m,p),Math.max(m,p),c);
    step(A,B,axis==='u'&&l>0?y-.38:h-.5,y,0xb1aaa0);
    if(!g.lod)step(A,lerp(A,B,.13),y,y+.009,0xead489)
   }
   for(const w of [l,r])rail(g,pos(axis,w,a,h),pos(axis,w,b,k));
   yield
  }
  // Market Street footbridge, portal frames and alternating diagonals.
  const green=0x9bafa1;
  for(const u of [26.1,29.9]){
   box(u-.11,u+.11,BRIDGE+3.25,BRIDGE+3.48,-9,24,green);
   for(let i=0;i<=8;i++){
    const d=-9+33*i/8;
    box(u-.12,u+.12,BRIDGE,BRIDGE+3.3,d-.11,d+.11,green);
    if(u<28)box(26,30,BRIDGE+3.26,BRIDGE+3.4,d-.09,d+.09,green);
    if(i<8){
     g.bar([u,BRIDGE+(i%2?3.27:0),d],[u,BRIDGE+(i%2?0:3.27),d+33/8],.098,green);
     if(!g.lod)for(let j=1;j<12;j++)g.bar([u,BRIDGE+1,d+j*.344],[u,BRIDGE+2.35,d+j*.344],.014,steel)
    }
   }
   box(u-.06,u+.06,BRIDGE+2.3,BRIDGE+2.37,-9,24,green)
  }
  for(const s of [-1,1]){
   side(g,28+2*s,12,s);
   // The blue interlocking numerals and script wordmark sit outside the truss.
   for(const [x,y,r,start,end] of [[-2.45,2.18,.84,0,2],[-1.07,1.28,.84,0,2],[-1.5,2.12,1.79,.25,1.04],[-2.02,1.33,1.79,1.25,2.04]]){
    const p=a=>[x+r*Math.cos(a*Math.PI),BRIDGE+y+r*Math.sin(a*Math.PI),.24];
    for(let i=0;i<20;i++)g.bar(p(lerp(start,end,i/20)),p(lerp(start,end,(i+1)/20)),.155,blue)
   }
   sign(t,g,'th',.57,BRIDGE+2.65,.24,1.35,1.33,null,'#1977c0',true);
   sign(t,g,'Street',2.22,BRIDGE+1.25,.24,4.7,1.95,null,'#1977c0',true);
   frame(g)
  }
  sign(t,g,'L   69th Street   ↑',28,BRIDGE+2.68,23.99,3.8,.49,'#1364a9','#fff',true)
 }
 const frame=g=>{const [x,z,a,c]=site.f;g.frame(x,z,a,c,-c,a)};
 function side(g,u,d,s){
  const p=world(u,d),[,,a,c]=site.f;
  g.frame(p.x,p.z,s*c,-s*a,s*a,s*c)
 }
 function* front(g,t,box){
  const D=-20.3;
  // Three open entry arches, five upper windows and the blind bull's eye.
  for(let i=-1;i<=1;i++){
   const m=21+i*20/3;
   opening(g,m,D,10/3,H+3.1,H+7.1,.7,brick);
   // Recessed metal door frames, with the leaves open.
   for(const j of [-1,1])box(m+2.78*j-.07,m+2.78*j+.07,H,H+3.16,-21.5,-20.95,iron);
   box(m-3.32,m+3.32,H+2.85,H+3.08,-21.22,-20.95,iron);
   if(!g.lod)for(let j=-3;j<=3;j++)g.bar([m,H+3.1,-21.06],[m+3.23*Math.sin(j*.4),H+3.1+3.23*Math.cos(j*.4),-21.06],.042,iron)
  }
  for(const u of [17.67,24.33])column(g,u,D,H,H+3.1,.5,trim);
  box(11,31,H+7,H+11,D-.7,D,brick,S.brick);
  for(const h of [6.94,10.95])box(5.2,36.9,H+h,H+h+.22,D-.2,D+.31,trim);
  for(let i=-2;i<=2;i++)arch(g,21+i*3.72,2.58,H+7.46,H+10.5,D+.05,{col:0x70362a,seed:.48+i*.12,t:.26,k:.24});
  for(const u of [8.2,33.8]){
   arch(g,u,2.55,H+.82,H+5.8,D+.04,{col:trim,seed:.63});
   square(g,u,1.55,H+7.5,H+10.1,D+.04,{col:trim,seed:.74})
  }
  // Cross gables and terra cotta coping.
  gable(g,[5.4,36.7,-57,D],H+11,6.7,'d',red,brick,S.slate,.46);
  gable(g,[5.4,36.7,-54,-24],H+11,6.7,'u',red,brick,S.slate,.46);
  for(const s of [-1,1])g.bar([21,H+17.78,D+.47],[21+s*16.1,H+10.92,D+.47],.2,trim);
  for(const [r,depth,col] of [[1.38,.07,trim],[1.19,.09,0x582f25],[.97,.11,brick]]){
   g.poly(Array.from({length:24},(_,i)=>[21+r*Math.cos(i*TAU/24),H+13.7+r*Math.sin(i*TAU/24),D+depth]),[0,0,1],col,S.brick)
  }
  sign(t,g,'1906',21,H+16.18,D+.15,1.65,.64,'#d8c9ad','#532e23');
  sign(t,g,'69th Street Transit Center',21,H+6.61,D+.41,15,.83,'#185b99','#ffffff',true);
  yield;
  side(g,36.7,-38.65,1);
  for(let i=-4;i<=4;i++){
   if(Math.abs(i+2)>1)arch(g,i*3.91,2.45,H+.7,H+5.2,.06,{col:0x75382b,seed:.45+i*.05});
   square(g,i*3.91,1.5,H+7.2,H+9.9,.06,{col:trim,seed:.45+i*.05})
  }
  sign(t,g,'L   Market–Frankford Line   ↑',-8.65,H+3,.1,7,.76,'#116aba','#fff',true);frame(g);
  box(36,36.7,H+3.6,H+11,-34,-26,brick,S.brick);
  box(5.4,6.1,H+3.6,H+11,-43,-35,brick,S.brick);
  box(-18.6,-18,H+3.6,H+6.4,-34,-26,brick,S.brick);
  side(g,-18.6,-30,-1);
  for(const d of [-23,-18,-13,-8,8,13,18])arch(g,d,2.8,H+.55,H+4.68,.06,{col:trim,seed:.47});
  sign(t,g,'L    El to Center City    ↑',0,H+3.77,.14,7.95,.82,'#115cae','#fff',true);frame(g);
  box(-18.6,5.4,H+6.35,H+6.65,-57,-7,0x807b74);
  box(-47.8,5.4,H+3.12,H+3.32,-7,.1,trim);
  box(-47.8,5.4,29,33.5,-.58,.07,0x595c5b,S.stone);
  for(let i=0;i<12;i++){
   const m=-45.55+i*4.44;
   arch(g,m,3.08,33.65,37.1,.08,{col:0xc2b89e,seed:.56,k:.18});
   if(i%4===0)yield
  }
  for(const u of [-45,-20.7,2.8]){
   box(u-2,u+2,29,39,-.62,.32,brick,S.brick);
   gable(g,[u-2,u+2,-6,.32],39,2,'d',red,brick,S.slate,.18);
   arch(g,u,2.58,33.55,37.9,.36,{col:trim,seed:.5})
  }
 }

 function* hall(g,t,box){
  const lamp=0xfff4d3;
  // Brown tile, with a regular field of cream inserts.
  if(!g.lod)for(let i=0;i<23;i++){
   const u=7.2+i*1.25;
   for(let d=-55;d<-22;d+=1.25)g.poly([[u-.13,H+.008,d],[u,H+.008,d+.13],[u+.13,H+.008,d],[u,H+.008,d-.13]],[0,1,0],0xdabe95);
   if(i%6===0)yield
  }
  box(5.4,36.7,H+10.9,H+11,-57,-20.3,cream);
  // Bowed skylight, green glazing bars, central fan.
  const rise=u=>H+10.84-1.24*((u-21)/6.5)**2;
  for(let i=0;i<=16;i++){
   const u=14.5+13*i/16,v=u+13/16,w=i%4?.033:.105,y=rise(u);
   box(u-w,u+w,y-.14,y+.02,-46,-31,iron);
   if(i===16)break;
   g.poly([[u,y,-46],[u,y,-31],[v,rise(v),-31],[v,rise(v),-46]],[0,-1,0],0xcfe6ec,S.lamp);
   for(let j=0;j<=18;j+=g.lod?3:1){
    const d=-46+15*j/18;
    g.bar([u,y-.08,d],[v,rise(v)-.08,d],j%6?.03:.087,iron)
   }
   if(i%4===0)yield
  }
  g.turn(21,-38.5,[[0,H+9.32],[.48,H+9.42],[.42,H+9.7],[.09,H+9.76],[.09,H+10.83]],12,iron);
  for(let i=0;i<10;i++)g.bar([21,H+9.5,-38.5],[21+4*Math.sin(i*TAU/10),H+9.5,-38.5+4*Math.cos(i*TAU/10)],.1,0xb2aa93);
  // Offices and gallery around the upper walls.
  for(const s of [-1,1]){
   const u=21+s*13,d=-38.5+s*15;
   const wall=21+s*14.9,end=s>0?-21.15:-56.15;
   box(wall-.06,wall+.06,H+3.6,H+10.92,-56.3,-21,cream);
   box(6.1,36,H+(s>0?7:3.6),H+10.92,end-.07,end+.07,cream);
   box(wall-.13,wall+.13,H+3.57,H+3.73,-56.3,-21,trim);
   box(u-1.95,u+1.95,H+5,H+5.48,-56.4,-21,cream);
   box(9,33,H+5,H+5.48,d-2.5,d+2.5,cream);
   rail(g,[21+s*11.1,H+5.48,-51],[21+s*11.1,H+5.48,-26],iron);
   rail(g,[10,H+5.48,-38.5+s*12.5],[32,H+5.48,-38.5+s*12.5],iron);
   for(let i=-3;i<=3;i++){
    const z=-38.5+i*4.5;
    box(u+1.59*s-.04,u+1.59*s+.04,H+5.5,H+8.1,z-.62,z+.62,iron);
    box(u+1.52*s-.04,u+1.52*s+.04,H+6.58,H+7.97,z-.5,z+.5,glass,S.glass);
    box(u-1.35*s-.28,u-1.35*s+.28,H+4.89,H+5.01,z-.23,z+.23,lamp,S.lamp)
   }
   for(let i=-2;i<=2;i++){
    const x=21+i*4.2;
    box(x-.9,x+.9,H+7.33,H+9.35,end-.14,end+.14,iron);
    for(const j of [-1,1])box(x+.42*j-.36,x+.42*j+.36,H+7.47,H+9.22,end-.16,end+.16,glass,S.glass);
    box(x-.38,x+.38,H+4.89,H+5.01,d-1.94*s-.16,d-1.94*s+.16,lamp,S.lamp)
   }
   yield
  }
  for(const u of [13,29]){
   for(const d of [-45,-31]){
    g.turn(u,d,[[.24,H],[.18,H+.56],[.085,H+.88],[.085,H+4.08],[.14,H+4.18]],8,iron);
    for(const i of [-1,0,1]){
     const h=H+4.15-Math.abs(i)*.32;
     g.bar([u,H+3.7,d],[u+i*.58,h,d],.055,iron);
     g.turn(u+i*.58,d,[[0,h],[.23,h+.1],[.29,h+.29],[.2,h+.51],[0,h+.57]],10,lamp,S.lamp)
    }
    // Hanging pennants, with a cream diamond echoing the tile inlay.
    g.bar([u,H+3.47,d-1],[u,H+3.47,d+1],.045,iron);
    for(const i of [-1,1]){
     const z=d+.52*i;
     box(u-.032,u+.032,H+1.99,H+3.46,z-.38,z+.38,0x9e2933);
     for(const h of [2.1,3.36])box(u-.04,u+.04,H+h,H+h+.035,z-.38,z+.38,0xe3be7c);
     for(const s of [-1,1]){
      const x=u+s*.045;
      g.poly([[x,H+2.42,z],[x,H+2.75,z+.22],[x,H+3.08,z],[x,H+2.75,z-.22]],[s,0,0],trim)
     }
    }
   }
   for(let i=0;i<8;i++){
    const d=-40.59+i*.75;
    box(u-.38,u+.38,H+.55,H+.63,d-.33,d+.33,0x48544e);
    box(u-.06,u+.06,H+.6,H+1,d-.33,d+.33,iron)
   }
  }
  // Glazed route boards on the brick dado. The L diagram reads from the
  // terminal through the transfer at City Hall.
  for(const [u,d,s] of [[35.95,-42,-1],[6.12,-28,1]]){
   side(g,u,d,s);
   box(-3.5,3.5,H+.56,H+2.95,0,.09,iron);
   box(-3.38,3.38,H+.67,H+2.4,.09,.12,0xe9e3d1);
   box(-3.12,3.12,H+1.46,H+1.58,.12,.14,blue);
   for(const x of [-3,-2.6,-2.2,-1.8,-1.4,-1,-.6,-.2,.2,.6,1,1.4,1.8,2.2,2.6,3]){
    const j=x===.6;
    box(x-.038,x+.038,H+(j?.85:1.38),H+(j?1.99:1.67),.14,.16,j?0xe78121:iron)
   }
   sign(t,g,'L    Market–Frankford Line',0,H+2.67,.09,6.7,.47,'#135daa','#fff',true);
   sign(t,g,'69th Street               15th • City Hall       Frankford',0,H+2.12,.14,6.58,.43,null,'#202a35',true);
   frame(g)
  }
  // Fare line with a wide central opening. Keep the whole route to the well clear.
  box(13.8,36.7,H+3.6,H+11,-57,-56.32,brick,S.brick);
  for(const u of [15.5,18.5,21.5,24.5,30.5,34.5]){
   box(u-.18,u+.18,H+1,H+1.19,-53.52,-51.64,iron);
   box(u-.125,u+.125,H+1.2,H+1.25,-52.1,-51.78,0x52df9b,S.lamp)
  }
  for(const u of [22.3,32.7])box(u-.05,u+.05,H+3.79,H+5.2,-51.53,-51.43,iron);
  box(21.5,33.5,H+2.83,H+3.8,-51.55,-51.36,0x114889);
  sign(t,g,'L   Frankford via Center City   ↑',27.5,H+3.32,-51.35,11.9,.91,'#0b60ab','#ffffff',true);
  side(g,6,-39,-1);sign(t,g,'←   L   Market–Frankford',0,H+3.15,.15,7,.8,'#1260a8','#fff',true);frame(g);
  side(g,5.9,-39,1);sign(t,g,'West Terminal    D1  D2   •   Buses',0,H+3.1,.26,7.8,.66,'#292d31','#fff',true);frame(g);
  for(const d of [-12,-21,-40,-50]){
   box(-18,-14.6,H+3.6,H+4,d-2.6,d+2.6,iron);
   box(-10,-3,H+5.94,H+6.4,d-.23,d+.23,lamp,S.lamp)
  }
 }
 function overpass(g,t,box){
  // Deck panels and railings share the actual edges of the stair in line
  // coordinates. The island curves a little relative to the hall.
  const pt=(s,v,y)=>{const [x,,z]=Metro.at(s,v),[u,d]=local(x,z);return [u,y,d]};
  const {a,b,v0,v1}=well;
  const A=pt(a,v0,H),B=pt(b,v0,H),C=pt(b,v1,H),D=pt(a,v1,H);
  function slab(a,b,c,d){
   const p=[a,b,c,d],bottom=p.map(([u,y,z])=>[u,y-.35,z]);
   g.poly(p,[0,1,0],tile,S.stone);g.poly(bottom,[0,-1,0],0x969182)
  }
  const at=(u,d)=>[u,H,d];
  const back=-80.6,front=-57;
  for(const [l,r] of [[at(13.8,B[2]),B],[B,A],[A,at(36.7,A[2])]])slab(at(l[0],back),at(r[0],back),r,l);
  for(const [l,r] of [[at(13.8,C[2]),C],[C,D],[D,at(36.7,D[2])]])slab(l,r,at(r[0],front),at(l[0],front));
  slab(at(13.8,B[2]),B,C,at(13.8,C[2]));slab(A,at(36.7,A[2]),at(36.7,D[2]),D);
  for(const [p,q] of [[A,B],[B,C],[C,D]]){
   rail(g,p,q);const v=p.map((x,i)=>x-(i===1?.35:0)),w=q.map((x,i)=>x-(i===1?.35:0));
   g.poly([p,q,w,v],[p[2]-q[2],0,q[0]-p[0]],blue)
  }
  box(13.8,36.7,H+4.13,H+4.4,-80.6,-57,0x897e71);
  for(const u of [14.04,36.45])for(let j=0;j<6;j++){
   const d=-59.15-j*3.74;
   box(u-.32,u+.32,H+1.08,H+3.45,d-1.68,d+1.68,iron);
   for(const s of [-1,1])box(u-.35,u+.35,H+1.18,H+3.34,d+.82*s-.76,d+.82*s+.76,glass,S.glass);
   box(u-.42,u+.42,H+1,H+1.12,d-1.75,d+1.75,trim)
  }
  for(let i=0;i<10;i++){
   const d=-58-2.4*i;
   box(14.2,36.3,H+3.91,H+4.15,d-.09,d+.09,steel);
   if(i%2)box(19,31,H+3.85,H+3.94,d-.13,d+.13,0xffedd1,S.lamp)
  }
  for(const u of [24.45,30.55])box(u-.03,u+.03,H+3.27,H+4,-69.08,-68.98,iron);
  for(const d of [-67.35,-64.15])box(23.45,23.53,H+3.19,H+4,d-.03,d+.03,iron);
  side(g,23.5,-65.75,1);
  sign(t,g,'L   Frankford   ↓',0,H+2.9,0,3.6,.64,'#125d9a','#fff',true);frame(g);
  // On the way down, facing west, the boarding side is on the right.
  side(g,B[0]-.1,-65.75,1);
  sign(t,g,'L    Frankford  •  15th St   →',0,H-.73,0,4.8,.65,'#0b60ab','#fff',true);
  frame(g);
  sign(t,g,'←  L   El to Center City',27.5,H+2.91,-69,7,.76,'#0a5eab','#fff',true);
  sign(t,g,'M   Norristown    •    North Terminal   ↑',27,H+3.36,-80,9.4,.61,'#693587','#fff',true);
  for(const u of [18.6,33.6]){
   box(u-1.98,u+1.98,H+.83,H+3.31,-80.71,-80.5,trim);
   for(const j of [-1,0,1])box(u+1.24*j-.57,u+1.24*j+.57,H+.93,H+3.23,-80.78,-80.6,glass,S.glass)
  }
  const [x,z,ux,uz]=site.f;
  g.frame(x,z,-ux,-uz,uz,-ux);
  sign(t,g,'L    69th Street    •    Frankford   ↑',-27,H+3.55,80.62,11,.84,'#115cae','#fff',true);frame(g);
  side(g,36.2,-66,-1);sign(t,g,'Exit    •    Market Street   →',0,H+2.65,.05,6.3,.66,'#283036','#fff',true);frame(g)
 }

 // White peaked canopies above the West Terminal loop and the long red
 // shelter east of the station. Clear of the baked trolley and bus lanes.
 function shelters(g,t,box){
  for(const [u,d,w,h] of [[-68,-27,46,40.1],[-79,-44,54,39.9]]){
   gable(g,[u-w/2,u+w/2,d-5,d+5],h,1.9,'u',0xd8d8ce,cream,S.metal);
   for(let i=-2;i<=2;i++){
    // Offset the support beside the inside curve of the trolley loop.
    const x=u+i*w/5,z=d===-44&&i===1?d-3:d;
    box(x-.13,x+.13,31,h-.6,z-.13,z+.13,trim);
    for(const s of [-1,1])g.bar([x,h-1.6,z],[x,h+.1,d+s*4.85],.13,cream)
   }
   box(u-w/2,u+w/2,h-.28,h,d+4.8,d+5.3,cream)
  }
  sign(t,g,'WEST TERMINAL     D1   D2    •    Buses',-67,39.28,-21.6,14,.83,'#282e31','#fff',true);
  for(const [u,d,w,h] of [[72,-30,50,36.1],[50,-106,47,36.9]]){
   gable(g,[u-w/2,u+w/2,d-2.5,d+2.5],h,.98,'u',red,brick,S.metal);
   for(let i=-3;i<=3;i++){
    const x=u+i*w/7;
    box(x-.09,x+.09,29,h,d+1.9,d+2.1,iron);
    box(x-.09,x+.09,h-.12,h,d-2.5,d+2.5,iron)
   }
   box(u-w/2,u+w/2,h-.21,h+.02,d+2.42,d+2.6,iron)
  }
  sign(t,g,'SOUTH TERMINAL',75,35.45,-27.37,8,.72,'#282e31','#fff',true)
 }
 M('terminal69',function*(g,b,t){
  const box=(l,r,a,h,z,d,col,k)=>g.box(l,r,a,h,z,d,col,k,'');
  shell(box);
  for(const [l,r,z,d,y] of decks){
   if(z===-80.6&&well)continue;
   const west=l===-18.6;
   if(west)for(const [a,b] of [[z,-34],[-26,d]])box(l,-17.9,27,H,a,b,tile,S.stone);
   box(west?-17.9:l,r,z===-57?27:y-.39,y,z,d,y===BRIDGE?0x919489:tile,S.stone)
  }
  yield* ways(g,t,box);yield* front(g,t,box);
  if(well)overpass(g,t,box);
  yield;yield* hall(g,t,box);yield;shelters(g,t,box)
 });

 function platform(g,st,h,at,post,run){
  const {s,edge}=st,q=st.stairs[0],p=(a,v,y)=>V3(...at(a,v,h+y));
  for(const [l,r] of [[s-54,q.b-3],[q.a+11,s+54]]){
   for(const e of [-1,1]){
    run(g,l,r,0,h+3.66,e*(edge+.15),h+3.42,'#807d71');
    run(g,l,r,e*(edge+.15),h+3.42,e*(edge+.15),h+3.19,'#aca89c')
   }
   for(let a=l+2;a<r;a+=7.5){
    post(g,a,0,h+3.18,edge*2,.16,.18,'#aea99c');
    for(const e of [-1,1]){
     const v=e*2.38;
     post(g,a,v,h,.19,3.2,.19,'#a5a59a');post(g,a,v,h,.21,1.05,.21,'#236194');
     for(const j of [-1,1])g.rod(p(a,v,2.35),p(a,v+j*.91,3.23),.074,'#98978d');
     post(g,a,e*1.28,h+3,.16,.09,2.8,'#fff2c4',{glow:1.2})
    }
   }
  }
  // Side cheeks enclose the void under the stairs. Keep the walking lanes
  // on both sides of the well clear for passengers passing along the island.
  for(const v of [q.v0,q.v1]){
   run(g,q.b,q.a,v,h-.25,v,a=>lerp(q.yb,q.ya,(a-q.b)/(q.a-q.b))-Metro.rail(a),'#6b7376')
  }
  post(g,q.a,0,h,q.v1*2,H-q.yb,.12,'#7d868a');
  for(let a=s-53;a<s+54;a+=.64)for(const e of [-1,1])
   post(g,a,e*(edge-.28),h+.009,.5,.01,.026,'#b4893a')
 }
 // The lesson and Lyle share the same directions, including on the walk back
 // up the stairs. The station is also accessible from the bus loops.
 function goal(P,transfer=false){
  if(!site||!well)return null;
  const [u,d]=local(P.x,P.z),to=(u,d,y,n,txt)=>({...world(u,d),y,n,txt});
  if(transfer&&(u < -140||u>150||d < -150||d>40))return null;
  const track=(s,v,y,n,txt)=>{const [x,,z]=Metro.at(s,v);return {x,y,z,n,txt}};
  if(Metro.on){
   const q=Metro.locate(P.x,P.z),f=q&&Metro.floor(q.s,q.v,P.y,1);
   if(f?.st.terminal){
    if(f.r?.stair)return track(well.b-2,0,well.yb,'El platform','Go down the stairs to the El platform.');
    // The working eastbound track is on the north edge of the island.
    if(!boarding){
     const o=Metro.berth(f.st.id,1).cars[3];
     const door=Metro.locate(o.x-2*Math.sin(o.yaw),o.z-2*Math.cos(o.yaw));
     boarding={...track(door.s,-f.st.edge+.9,well.yb,'L to Frankford','Wait by the north edge for the Frankford train. Walk through an open door.'),platform:true}
    }
    return boarding
   }
   return null
  }
  if(d<-80.6)return to(27,-79,H,'North entrance','Climb the North Terminal stairs and follow the blue L signs.');
  if(d<-56&&P.y>H-.6){
   if(Math.abs(d+65.75)>1.25||u<27)return to(29,-65.75,H,'El stairs','Follow the blue L sign to the stairs down.');
   return track(well.b-2,0,well.yb,'El platform','Go down the stairs to the El platform.')
  }
  if(d<-19){
   if(u<-18.6)return to(-17,-30,H,'West Terminal','Enter the West Terminal from the bus loop.');
   if(u<-9)return to(-7,-30,H,'West concourse','Continue into the West Terminal.');
   if(u<5)return to(7,-42,H,'Great Hall','Go through the West Terminal into the Great Hall.');
   if(u<15)return to(18,-42,H,'L fare gates','Pass the benches and head toward the blue L sign.');
   if(u>36.7)return to(35,-30,H,'South entrance','Take the South Terminal stairs into the Great Hall.');
   if(u>28&&d>-35)return to(26,-30,H,'Great Hall','Go past the lamps into the Great Hall.');
   return to(27.5,-59,H,'L to Frankford','Walk through the wide fare lane under the blue Frankford sign.')
  }
  if(d>20&&u>29){
   if(u>40.5||d>24.5)return to(40,22.5,31.12,'69th Street footbridge','Walk to the steps of the 69th Street footbridge.');
   return to(28,22.5,BRIDGE,'69th Street footbridge','Climb the steps and turn right onto the footbridge.')
  }
  if(u>25&&u<31&&P.y>H-.4)return to(27.5,-24,H,'Cross Market Street','Cross the footbridge and go through the right arch.');
  if(d>-4)return to(20,-4,31.7,'69th Street entrance','Take the broad steps under the brick arches.');
  return to(21,-24,H,'Great Hall','Go through the arches into the Great Hall.')
 }
 return {place,owns,world,local,flight,colliders,floor,platform,goal}
})();
