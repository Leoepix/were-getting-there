/* Straight walls where the land steps down to the railway or the highway
   beside 30th Street. The 4 m height grid can only draw such a step as a row
   of slopes. Each wall stands at the foot of the step, a slab closes the
   slope behind it, and portals open where tracks run under the street.
   Points are [x, z, back x, back z]: foot of the wall, then firm ground. */
const Cuts=(()=>{
 const WALLS=[
  // Powelton yard goes on under the parking deck at 30th and Arch.
  {top:11.2,portal:1,deep:.5,color:'#4a4b4d',p:[[-1566,-606.5,-1564,-594],[-1545,-602.4,-1543,-592],[-1524,-598.3,-1522,-587],[-1503,-594.2,-1501,-585],[-1483.5,-590.4,-1481.5,-584]]},
  // Tracks under JFK Boulevard, and the sides of the cut before it.
  {top:11.9,p:[[-1724,-474,-1734,-474],[-1723,-452,-1734,-452],[-1721,-434,-1730,-434],[-1717,-420,-1726,-418],[-1712.5,-411,-1722,-404]]},
  {top:11.9,portal:1,p:[[-1712.5,-411,-1716,-400],[-1700,-411,-1700,-394],[-1688,-411,-1688,-392],[-1676,-411,-1676,-395],[-1667,-411,-1664,-399]]},
  {top:11.3,p:[[-1667,-411,-1659,-407],[-1667,-420,-1659,-420],[-1664.3,-428,-1657,-428],[-1664,-440,-1655,-440],[-1660.3,-446,-1653,-446],[-1660,-462,-1651,-462],[-1665,-474,-1651,-474]]},
  // The work yard between 30th Street and the expressway.
  {top:11.3,p:[[-1443.6,-478,-1449,-478],[-1443.6,-504.6,-1449,-498],[-1458,-505,-1458,-497],[-1474.6,-505.5,-1480,-498]]},
  {top:10.6,road:1,p:[[-1474.6,-505.5,-1481,-505],[-1474.6,-522,-1481,-522],[-1470.6,-531,-1478,-531],[-1470.6,-546,-1476,-546],[-1466.8,-558,-1474,-558],[-1465.6,-568,-1472,-568],[-1460.4,-581,-1469,-580],[-1460.2,-606,-1467,-600],[-1468,-607.5,-1470,-601]]}
 ];
 // Land the grid throws up inside the yard: [x0,z0,x1,z1,height].
 const FLAT=[[-1461,-607,-1430,-546,4.9],[-1714,-470,-1667,-411,4.3]];
 // Silverliners laid up in Powelton yard: track by its x at z -690, first and last car.
 const PARKED=[[-1545,-742,3],[-1535,-712,4],[-1524,-748,3],[-1505,-738,4],[-1496,-694,3]];
 const wall='#a5a299',cap='#c3bfb3',dark='#17181b';
 function grade(t,D){
  for(const [x0,z0,x1,z1,y] of FLAT){
   const X=t.i*128,Z=t.j*128;
   if(x1<X||x0>X+128||z1<Z||z0>Z+128)continue;
   for(let v=0;v<33;v++)for(let u=0;u<33;u++){
    const x=X+u*4,z=Z+v*4,k=v*33+u;
    if(x>=x0&&x<=x1&&z>=z0&&z<=z1&&D.h[k]>y*100)D.h[k]=Math.round(y*100)
   }
  }
 }
 const land=(x,z,y)=>{const h=Rebuild.sample(x,z);return h===null||Math.abs(h-y)>2?y:h};
 function draw(t){
  const g=new GB();
  for(const W of WALLS)for(let i=1;i<W.p.length;i++){
   const a=W.p[i-1],b=W.p[i],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
   if(Math.floor(mx/128)!==t.i||Math.floor(mz/128)!==t.j)continue;
   const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,ry=Math.atan2(-uz,ux);
   // Outward, away from the firm ground.
   let nx=-uz,nz=ux;if((a[2]-a[0])*nx+(a[3]-a[1])*nz>0){nx=-nx;nz=-nz}
   const ya=land(a[2],a[3],W.top)+.04,yb=land(b[2],b[3],W.top)+.04,base=Math.min(Rebuild.surface(a[0]+nx,a[1]+nz),Rebuild.surface(b[0]+nx,b[1]+nz))-.6,sunk=1.5;
   const at=(f,o,y)=>[lerp(a[0],b[0],f)+nx*o,y+lerp(ya,yb,f),lerp(a[1],b[1],f)+nz*o];
   const foot=(f,o,h)=>{const p=at(f,o,0);p[1]=base+.6+h;return p};
   const slab=[at(0,0,0),at(1,0,0),[b[2],yb,b[3]],[a[2],ya,a[3]]];
   g.quad(...slab,W.color||(W.road?'#8d8980':'#a39e93'));HighwayPhase.register(t,slab);
   const face=(o,f0,f1,lo,hi,c)=>g.quad(lo===null?foot(f0,o,-.6-sunk):at(f0,o,lo),at(f0,o,hi),at(f1,o,hi),lo===null?foot(f1,o,-.6-sunk):at(f1,o,lo),c);
   if(W.portal){
    const deep=W.deep||2.6,clear=Math.min(ya,yb)-base-.6-1.3;
    // The dark under the street, the beam over it and columns between tracks.
    face(-deep,0,1,null,-.2,dark);face(.02,0,1,-1.3,.02,wall);
    g.quad(at(0,.02,-1.3),at(1,.02,-1.3),at(1,-deep,-1.3),at(0,-deep,-1.3),'#55534e');
    const n=Math.round(L/3.5);
    for(let j=0;j<=n;j++){
     const p=foot(j/n,-.45,0),near=tracks(p[0],p[2]);
     if(near<2)continue;
     g.bx(p[0],p[1]-.6,p[2],.8,clear+.7,.8,wall,{ry})
    }
   }else{
    face(0,0,1,null,.02,wall);
    // Joints of the poured panels.
    for(let s=3;s<L;s+=6){const f=s/L;g.quad(foot(f,.02,-.5),at(f,.02,-.1),at(f+.07/L,.02,-.1),foot(f+.07/L,.02,-.5),'#87847b')}
   }
   // Coping and a railing nobody falls over.
   g.box(mx-nx*.1,(ya+yb)/2+.1,mz-nz*.1,L+.3,.24,.5,cap,{ry});
   if(!W.road){
    const n=Math.max(1,Math.round(L/2.4));
    for(const h of [.62,1.1])g.rod(new T3.Vector3(...at(0,-.1,h)),new T3.Vector3(...at(1,-.1,h)),.03,'#3f474b');
    for(let j=0;j<=n;j++){const p=at(j/n,-.1,0);g.bx(p[0],p[1],p[2],.06,1.1,.06,'#3f474b')}
   }
   const c=addCol(mx,mz,L/2,.15,ry,'parapet');c.y0=base;c.y1=Math.max(ya,yb)+(W.road?.3:1.1);t.colO.push(c)
  }
  park(t);
  if(g.p.length){const m=g.mesh();m.name='Retaining walls';t.group.add(m)}
 }
 // Follow a yard track from tile to tile: its [x, y] at this z.
 let rails=null;
 function along(x,z){
  rails??=[...West.byTile.values()].flat().filter(([p,q,upper])=>!upper&&p[0]<-1480&&p[0]>-1580&&Math.min(p[2],q[2])<-590&&Math.max(p[2],q[2])>-800);
  let best=null,d=1.6;
  for(const [p,q] of rails){
   if((p[2]<=z)===(q[2]<=z))continue;
   const f=(z-p[2])/(q[2]-p[2]),u=lerp(p[0],q[0],f);
   if(Math.abs(u-x)<d){d=Math.abs(u-x);best=[u,lerp(p[1],q[1],f)]}
  }
  return best
 }
 function park(t){
  for(const [x0,z0,n] of PARKED){
   if(Math.floor(x0/128)!==t.i&&Math.floor((x0-20)/128)!==t.i)continue;
   const s=RailCars.SPEC.R,gap=s.L+.55,at=z=>{let v=-690,p=[x0,0];const step=z<v?-2:2;for(;Math.abs(z-v)>2;v+=step)p=along(p[0],v)||p;return along(p[0],z)};
   for(let i=0;i<n;i++){
    const z=z0+i*gap,a=at(z-s.truck),b=at(z+s.truck);if(!a||!b)continue;
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,ry=Math.atan2(b[0]-a[0],2*s.truck);
    if(Math.floor(x/128)!==t.i||Math.floor(z/128)!==t.j)continue;
    const cab=i===0||i===n-1,car=RailCars.make('R',cab),turn=i===n-1;
    car.grp.position.set(x,y+s.floor,z);car.grp.rotation.y=ry+(turn?Math.PI:0);car.arm?.(s.floor+s.top+.27);car.grp.name='Parked Silverliner';t.group.add(car.grp);
    const c=addCol(x,z,s.W/2,s.L/2,ry,'train');c.y0=y-.3;c.y1=y+s.floor+s.top;t.colO.push(c)
   }
  }
 }
 function tracks(x,z){
  let d=1e9;
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [p,q,upper] of West.byTile.get(tkey(Math.floor(x/128)+i,Math.floor(z/128)+j))||[]){
   if(upper)continue;const u=q[0]-p[0],v=q[2]-p[2],k=clamp(((x-p[0])*u+(z-p[2])*v)/(u*u+v*v||1));
   d=Math.min(d,Math.hypot(p[0]+u*k-x,p[2]+v*k-z))
  }
  for(const [p] of Survey.at(x,z)?.rail||[])for(let k=1;k<p.length;k++)if(HighwayPhase.tooClose(x,z,[p[k-1],p[k]],2))d=Math.min(d,1.5);
  return d
 }
 // The expressway keeps its side barrier where it runs level past the yard.
 const guard=(x,z)=>x>-1500&&x<-1380&&z>-800&&z<-520;
 return {grade,draw,guard}
})();
