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
  {top:11.9,portal:1,p:[[-1712.5,-411,-1722,-403.9],[-1700,-411,-1700,-403.9],[-1688,-411,-1688,-403.9],[-1672,-411,-1671.9,-403.9],[-1669,-411,-1669.6,-404.2],[-1667,-411,-1667.9,-407.9]]},
  {top:11.3,p:[[-1667,-411,-1663.9,-408],[-1667,-420,-1663.9,-420],[-1665.6,-424,-1663.9,-424],[-1664.3,-428,-1659.9,-428],[-1664,-440,-1659.9,-440],[-1661.5,-444,-1655.9,-444],[-1660,-462,-1655.9,-462],[-1665,-474,-1652,-474]]},
  // The work yard between 30th Street and the expressway.
  {top:11.3,p:[[-1443.6,-478,-1449,-478],[-1443.6,-504.6,-1449,-498],[-1458,-505,-1458,-497],[-1474.6,-505.5,-1480,-498]]},
  {top:10.6,road:1,p:[[-1474.6,-505.5,-1481,-505],[-1474.6,-522,-1481,-522],[-1470.6,-531,-1478,-531],[-1470.6,-546,-1476,-546],[-1466.8,-558,-1474,-558],[-1465.6,-568,-1472,-568],[-1460.4,-581,-1469,-580],[-1460.2,-606,-1467,-600],[-1468,-607.5,-1470,-601]]},
  // The railroad under Broad and Lehigh (rail: the train tunnels start behind the portal).
  {top:32.5,base:25.6,rail:1,portal:1,p:[[734.6,-4629.6,734.9,-4625.5],[751.6,-4627.9,751.3,-4624.5]]},
  {top:32.6,base:25.5,rail:1,portal:1,p:[[774.9,-4528.2,774.2,-4531],[783.2,-4550.9,779,-4552.5]]},
  {top:32.6,p:[[783.2,-4550.9,779,-4552.5],[780.2,-4558.2,778,-4557.5]]}
 ];
 // There the street's land goes on to the wall: grid points and their height. What the
 // grid slopes down in front of the wall is cut away: four corners and the floor's height.
 const RAISE=[[736,-4628,748,-4624,32.5],[776,-4532,776,-4528,32.6],[780,-4552,780,-4544,32.6]];
 const FRONT=[[[734.6,-4629.6],[751.6,-4627.9],[749.6,-4632.5],[732.7,-4634.2],25.6],[[775.6,-4530],[779.5,-4526.8],[786.2,-4543.5],[783.2,-4550.9],25.5],[[775.6,-4530],[777.6,-4523.8],[781,-4523],[779.5,-4526.8],25.5]];
 // Land the grid throws up inside the yard: [x0,z0,x1,z1,height].
 const FLAT=[[-1461,-607,-1430,-546,4.9],[-1714,-470,-1667,-411,4.3]];
 /* The corner of JFK Boulevard and 30th Street, over the yard's portal. The
    land is at street level there, so the bridge ribbons the map source has
    across it go, and the streets lie on the land along the City's curbs. Land
    the grid lost behind the portal comes back at the street's height. */
 const CORNER=[-1712,-458,-1638,-360],BACK=[[-1700,-404,-1672,-400,-396],[-1668,-408,-1668,-408,-400],[-1664,-424,-1664,-424,-420]];
 // Silverliners laid up in Powelton yard: track by its x at z -690, first and last car.
 const PARKED=[[-1545,-742,3],[-1535,-712,4],[-1524,-748,3],[-1505,-738,4],[-1496,-694,3]];
 const wall='#a5a299',cap='#c3bfb3',dark='#17181b';
 /* Beside PATCO's cut at N 5th Street the height grid dips with the trench, and
    the parking lot slid into it. Between the two rows [from,to] the land runs
    straight, so the cut's own walls stand at the edge of a level lot. */
 const LOT=[[1356,1392,-300,-288],[1396,1400,-296,-284]];
 /* Ground under a street bridge as two even banks: [x,z on the track, the way
    across it (ux,uz), the track's floor, the street's level, where each bank
    starts and tops out across, the deck's middle along and how far it reaches].
    The banks are even concrete slabs. The land under them starts to climb 4 m
    later, or its 4 m folds would stand up through the concrete. */
 const BANKED=[[3145,-4393,.76,-.65,12.95,19.4,[-22,-13],[4,10.5],2.8,14,22]];
 /* Streets under a railway where the survey had one bank from side to side (the
    ground: raw/rebuild/hand/part1.json). [x,z where they cross, the street's way
    (ux,uz), half its width, how far the bank reaches along it, height of the bank].
    The track is a bridge there (js/rails.js), on a wall at each side. */
 const UNDER=[[-4614,-7798.2,.76,-.65,8,5.5,24.95],[-4702.3,-7884.4,.716,-.698,8,5.5,25.35],[-5677.5,-8522.3,.665,-.747,7.5,5.5,21.05]];
 const passes=(x,z)=>UNDER.filter(q=>Math.hypot(x-q[0],z-q[1])<200);
 // Beside these stretches of street the railway's cut keeps off the pavement.
 const HOLD=[[-4176.3,-7290.1,-4186.9,-7304.1],[-4186.9,-7304.1,-4197.6,-7319.9],[-4197.6,-7319.9,-4206,-7334.8],[-4206,-7334.8,-4215.8,-7354.4],[-4215.8,-7354.4,-4240,-7395.6],[-3648.8,-14261.3,-3636.1,-14257.5],[-3636.1,-14257.5,-3623.4,-14252.4],[-3623.4,-14252.4,-3588,-14225.9]];
 const hold=(x,z)=>HOLD.some(([a,b,c,d])=>Math.abs(x-a)<60&&Math.abs(z-b)<60&&HighwayPhase.tooClose(x,z,[[a,b],[c,d]],4.3));
 /* A street under a hill: raw/rebuild/hand/part2.json opens the land to the
    street's level, and this lays the old hill over it again. Points along the
    street: [x, z, the hill's height across it from left edge to right edge].
    half: from the middle to those edges, wall: to the tunnel's sides. */
 const COVER=[
  // Kelly Drive through Promontory Rock.
  {half:17.3,wall:5.8,floor:7.5,high:5.6,color:'#434f2c',face:'#7d766a',p:[[-2467,-2646.6,6.9,12.5,15.2,19.8,21.1],[-2471.8,-2653,10.2,17.9,20.2,21.1,22.2],[-2476.6,-2659.4,13.3,18.9,20.8,21.9,22.6],[-2481.4,-2665.9,10.8,19.2,21.1,21.9,22.5],[-2486.2,-2672.4,8,17.4,20.1,21.3,22.5]]},
  // Fort Mifflin Road under the end of runway 8-26.
  {half:16.7,wall:5.2,floor:2.05,high:5.6,color:'#53692f',face:'#a39e93',p:[[-4137.4,7745.6,8.6,10.4,9.6,10,9.9],[-4134.3,7768,10.6,10.6,10.5,10.3,10.1],[-4131.4,7789,10.5,10.6,10.6,10.5,10.4],[-4129,7806,10.7,10.7,10.8,10.8,10.7],[-4126.2,7830,10.7,10.8,10.8,10.9,10.9],[-4123.5,7854,10.4,10.5,10.5,10.5,10.4],[-4120.8,7878,10.5,10.5,10.5,10.3,10.2],[-4118.9,7894.3,10.1,9.4,10.5,10.4,10.2]]}
 ];
 function covers(t,g){
  for(const C of COVER){
   const P=C.p,n=P.length,N=P.map((_,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v);return[-v/l,u/l]});
   const hill=(i,o)=>{const k=clamp((o/C.half+1)*2,0,4),a=Math.min(3,Math.floor(k));return lerp(P[i][2+a],P[i][3+a],k-a)+.04};
   const at=(i,o,y)=>[P[i][0]+N[i][0]*o,y,P[i][1]+N[i][1]*o],top=C.floor+C.high,low=C.floor-1;
   for(let i=1;i<n;i++){
    const mx=(P[i-1][0]+P[i][0])/2,mz=(P[i-1][1]+P[i][1])/2;if(Math.floor(mx/128)!==t.i||Math.floor(mz/128)!==t.j)continue;
    for(let k=0;k<4;k++){const a=(k/2-1)*C.half,b=a+C.half/2,q=[at(i-1,a,hill(i-1,a)),at(i,a,hill(i,a)),at(i,b,hill(i,b)),at(i-1,b,hill(i-1,b))];g.quad(...q,C.color);HighwayPhase.register(t,q)}
    const W=C.wall;g.quad(at(i-1,-W,top),at(i-1,W,top),at(i,W,top),at(i,-W,top),'#8f8a80');
    for(const o of[-W,W]){
     const a=at(i-1,o,low),b=at(i,o,low),q=[a,at(i-1,o,top),at(i,o,top),b];g.quad(...(o<0?q:q.reverse()),'#a8a297');
     const c=addCol((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(b[0]-a[0],b[2]-a[2])/2,.2,Math.atan2(a[2]-b[2],b[0]-a[0]),'wall');c.y0=low;c.y1=top;t.colO.push(c)
    }
    for(const e of[i===1?0:-1,i===n-1?n-1:-1])if(e>=0){
     const X=[-C.half,-C.half/2,-W,0,W,C.half/2,C.half].sort((a,b)=>a-b);
     for(let k=1;k<X.length;k++){const a=X[k-1],b=X[k],y=Math.abs(a+b)/2<W?top:low;if(Math.min(hill(e,a),hill(e,b))<=y)continue;const q=[at(e,a,y),at(e,a,hill(e,a)),at(e,b,hill(e,b)),at(e,b,y)];g.quad(...(e?q.reverse():q),C.face)}
    }
   }
  }
 }
 const corner=(a,b)=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return x>CORNER[0]&&x<CORNER[2]&&z>CORNER[1]&&z<CORNER[3]};
 function grade(t,D){
  if(t.i>=-14&&t.i<=-13&&t.j>=-4&&t.j<=-3){
   D.ride=D.ride?.filter(r=>!corner(r,[r[3],r[4]]));
   if(D.transit?.way)D.transit.way=D.transit.way.filter(([a,b])=>!corner([a[0],a[2]],[b[0],b[2]]));
   for(const [x0,z0,x1,z1,like] of BACK)for(let z=z0;z<=z1;z+=4)for(let x=x0;x<=x1;x+=4){
    const u=x/4-t.i*32,v=z/4-t.j*32,w=like/4-t.j*32;if(u<0||u>32||v<0||v>32||w<0||w>32)continue;
    if(D.h[w*33+u]-D.h[v*33+u]>100)D.h[v*33+u]=D.h[w*33+u]
   }
  }
  if(t.i===10&&t.j===-3)for(const [x0,x1,z0,z1] of LOT)for(let x=x0;x<=x1;x+=4){
   const u=x/4-320,v0=z0/4+96,v1=z1/4+96;
   for(let v=v0+1;v<v1;v++)D.h[v*33+u]=Math.round(lerp(D.h[v0*33+u],D.h[v1*33+u],(v-v0)/(v1-v0)))
  }
  for(const [x0,z0,ux,uz,lo,hi,w,e,mid,full,none] of BANKED){
   if(Math.abs(t.i*128+64-x0)>150||Math.abs(t.j*128+64-z0)>150)continue;
   for(let v=0;v<33;v++)for(let u=0;u<33;u++){
    const x=t.i*128+u*4-x0,z=t.j*128+v*4-z0,d=x*ux+z*uz,a=Math.abs(-x*uz+z*ux-mid);
    if(d<w[0]||d>e[1]||a>none)continue;
    const y=lerp(lo,hi,Math.max(clamp((w[1]-4-d)/(w[1]-4-w[0])),clamp((d-e[0]-5)/(e[1]-5-e[0])))),k=v*33+u;
    D.h[k]=Math.round(lerp(y*100,D.h[k],clamp((a-full)/(none-full))))
   }
  }
  for(const [x0,z0,x1,z1,y] of RAISE)for(let z=z0;z<=z1;z+=4)for(let x=x0;x<=x1;x+=4){
   const u=x/4-t.i*32,v=z/4-t.j*32;if(u>=0&&u<=32&&v>=0&&v<=32)D.h[v*33+u]=Math.max(D.h[v*33+u],Math.round(y*100))
  }
  for(const [x0,z0,x1,z1,y] of FLAT){
   const X=t.i*128,Z=t.j*128;
   if(x1<X||x0>X+128||z1<Z||z0>Z+128)continue;
   for(let v=0;v<33;v++)for(let u=0;u<33;u++){
    const x=X+u*4,z=Z+v*4,k=v*33+u;
    if(x>=x0&&x<=x1&&z>=z0&&z<=z1&&D.h[k]>y*100)D.h[k]=Math.round(y*100)
   }
  }
 }
 /* Under a bridge the land was lowered (raw/rebuild/under.py), but not beside
    its last metres, where it rests on the bank. Land drawn at deck height
    from the air stayed there as spikes and walls beside the road. No such
    point may stand steeper than SLOPE over the open land within 12 m.
    Heights come from the untouched grids (h0), so the edges that tiles share
    agree whatever order they are built in. */
 const SLOPE=.6,WIDE=[14,14,12,9,6.8,4.5];
 const near=(t,f)=>{for(let i=t.i-1;i<=t.i+1;i++)for(let j=t.j-1;j<=t.j+1;j++){const D=Survey.data.tiles[tkey(i,j)];if(D)f(D)}};
 const old=(a,b)=>{const D=Survey.data.tiles[tkey(a>>5,b>>5)],h=D&&(D.h0||D.h);return h?h[(a&31)+33*(b&31)]:null};
 // Places with their own fitted ground: the river, 30th Street, the Vine
 // Street cut and N 5th Street (under.py: hand, CLOSED).
 const fitted=(x,z)=>x>-1790&&x<-1000&&z>-1240&&z<200||x>-1100&&x<896&&z>-1290&&z<-420||x>=1300&&x<=1444&&z>=-412&&z<=-252;
 function banks(t,D){
  D.h0??=D.h.slice();
  const ways=[],X=t.i*128,Z=t.j*128;
  near(t,q=>{for(const w of q.transit?.way||[]){
   const e=w[8],[a,b]=e?e.map((e,i)=>[(e[0]+e[2])/2,w[i][1],(e[1]+e[3])/2]):w,r=w[2]/2+8;
   if(Math.max(a[0],b[0])>X-r&&Math.min(a[0],b[0])<X+128+r&&Math.max(a[2],b[2])>Z-r&&Math.min(a[2],b[2])<Z+128+r)ways.push([a,b,w[2]/2,w])
  }});
  const decks=ways.filter(([,,,w])=>w[3]&&!w[7]&&/^motorway|^trunk/.test(w[5]));if(!decks.length)return;
  // Metres past the edge of a road, how far along it, and its height there.
  const beside=([a,b,half],x,z)=>{
   const u=b[0]-a[0],v=b[2]-a[2],f=((x-a[0])*u+(z-a[2])*v)/(u*u+v*v||1),k=clamp(f);
   return [Math.hypot(a[0]+u*k-x,a[2]+v*k-z)-half,f,lerp(a[1],b[1],k)]
  };
  const spots=new Set();
  for(const d of decks){
   const [a,b,half]=d,r=half+8,c=(p,q,o)=>[Math.max(0,Math.ceil((Math.min(p,q)-r-o)/4)),Math.min(32,Math.floor((Math.max(p,q)+r-o)/4))];
   const [u0,u1]=c(a[0],b[0],X),[v0,v1]=c(a[2],b[2],Z);
   for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++){
    const [e,f,y]=beside(d,X+u*4,Z+v*4),h=D.h0[v*33+u]/100;
    if(e>=.5&&e<=8&&f>=-.2&&f<=1.2&&h>=y-1.2&&h<=y+2)spots.add(v*33+u)
   }
  }
  if(!spots.size)return;
  const close=HighwayPhase.tooClose,stairs=Stations.list.flatMap(s=>(s.S||[]).filter(q=>q[0]==='s'&&Math.abs(q[1]-X-64)<130&&Math.abs(q[3]-Z-64)<130));
  for(const k of spots){
   const u=k%33,v=Math.floor(k/33),x=X+u*4,z=Z+v*4,h=D.h0[k];
   let cap=h;
   for(let i=-3;i<4;i++)for(let j=-3;j<4;j++){const n=old(t.i*32+u+i,t.j*32+v+j);if(n!==null)cap=Math.min(cap,n+SLOPE*400*Math.hypot(i,j))}
   if(cap>h-100||fitted(x,z))continue;
   // Whatever stands or runs on this land keeps it.
   if(ways.some(q=>beside(q,x,z)[0]<(q[3][3]?.5:5.7)))continue;
   if(Metro.owns(x,z)||stairs.some(([,a,,b,c,,d,w])=>close(x,z,[[a,b],[c,d]],w+6)))continue;
   let used=false;
   near(t,q=>{used||=q.s.some(([c,p])=>c>1&&c<6&&close(x,z,p,WIDE[c]/2+5))||q.rail.some(([p])=>close(x,z,p,6))||(q.transit?.track||[]).some(([a,b])=>close(x,z,[[a[0],a[2]],[b[0],b[2]]],6))||q.b.some(([,rings])=>rings[0]&&(holds(x,z,rings[0])||close(x,z,[...rings[0],rings[0][0]],4.5)))});
   if(!used)D.h[k]=Math.min(D.h[k],Math.round(cap))
  }
 }
 const holds=(x,z,ring)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))hit=!hit}return hit};
 const land=(x,z,y)=>{const h=Rebuild.sample(x,z);return h===null||Math.abs(h-y)>2?y:h};
 function draw(t){
  const g=new GB();
  for(const W of WALLS)for(let i=1;i<W.p.length;i++){
   const a=W.p[i-1],b=W.p[i],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
   if(Math.floor(mx/128)!==t.i||Math.floor(mz/128)!==t.j)continue;
   const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,ry=Math.atan2(-uz,ux);
   // Outward, away from the firm ground.
   let nx=-uz,nz=ux;if((a[2]-a[0])*nx+(a[3]-a[1])*nz>0){nx=-nx;nz=-nz}
   const ya=land(a[2],a[3],W.top)+.04,yb=land(b[2],b[3],W.top)+.04,base=(W.base??Math.min(Rebuild.surface(a[0]+nx,a[1]+nz),Rebuild.surface(b[0]+nx,b[1]+nz)))-.6,sunk=1.5;
   const at=(f,o,y)=>[lerp(a[0],b[0],f)+nx*o,y+lerp(ya,yb,f),lerp(a[1],b[1],f)+nz*o];
   const foot=(f,o,h)=>{const p=at(f,o,0);p[1]=base+.6+h;return p};
   const slab=[at(0,0,0),at(1,0,0),[b[2],yb,b[3]],[a[2],ya,a[3]]];
   g.quad(...slab,W.color||(W.road?'#8d8980':'#a39e93'));HighwayPhase.register(t,slab);
   const face=(o,f0,f1,lo,hi,c)=>g.quad(lo===null?foot(f0,o,-.6-sunk):at(f0,o,lo),at(f0,o,hi),at(f1,o,hi),lo===null?foot(f1,o,-.6-sunk):at(f1,o,lo),c);
   if(W.portal){
    const deep=W.deep||2.6,beam=W.rail?Math.max(ya,yb)-W.base-4.95:1.3,clear=Math.min(ya,yb)-base-.6-beam,tracks=W.rail?rail:yard;
    // The dark under the street, the beam over it and columns between tracks.
    if(W.rail){
     // Trains go on into it: the dark stands only between their tunnels, and along a tunnel's open side.
     const m=Math.ceil(L*3);for(let j=0;j<m;j++){const p=at((j+.5)/m,-1.2,0);if(rail(p[0],p[2],[mx,mz,L/2+3])>1.95)face(-1.2,j/m,(j+1)/m,null,-.2,dark)}
     for(const v of near3(Rails.tubes,mx,mz))for(const q of v)if(q.m==='R'&&Math.hypot(q.a[0]-mx,q.a[2]-mz)<30)for(const [e,w] of [[-1,q.L],[1,q.R]])if(w<=0){
      const p=(P,N,h)=>[P[0]+N[0]*e*o,P[1]+h,P[2]+N[1]*e*o],o=Math.min(2,Math.abs(w)||2),c=p(q.a,q.na,0),d=p(q.b,q.nb,0);
      if(rail((c[0]+d[0])/2,(c[2]+d[2])/2)>1.7)g.quad(c,d,p(q.b,q.nb,4.9),p(q.a,q.na,4.9),dark)
     }
     g.quad(foot(0,.3,-.04),foot(1,.3,-.04),foot(1,-4,-.04),foot(0,-4,-.04),'#4a4640');
    }else face(-deep,0,1,null,-.2,dark);
    face(.02,0,1,-beam,.02,wall);
    g.quad(at(0,.02,-beam),at(1,.02,-beam),at(1,-deep,-beam),at(0,-deep,-beam),'#55534e');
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
  if(t.i===-14&&t.j===-4){
   const y=land(-1662,-412,11.3),lay=(h,c,...q)=>{const p=q.map(([x,z])=>[x,y+h,z]);g.quad(...p,c);HighwayPhase.register(t,p)};
   lay(.05,'#a39e93',[-1667.9,-407.9],[-1667,-411],[-1665.9,-411],[-1667.6,-408]);
   lay(.07,ROAD,[-1667.6,-408],[-1665.9,-411],[-1663.9,-411],[-1663.9,-407.9]);
   lay(.07,ROAD,[-1665.9,-411],[-1663.9,-415.3],[-1663.9,-411],[-1663.9,-411])
  }
  for(const q of FRONT)if(Math.floor(q[0][0]/128)===t.i&&Math.floor(q[0][1]/128)===t.j){
   // Ballast between the tracks, and a little lower on past the edges.
   const c=[0,1].map(i=>(q[0][i]+q[1][i]+q[2][i]+q[3][i])/4);
   for(const [s,y] of [[1,.03],[1.6,.12]])for(const k of [[0,1,2,3],[3,2,1,0]])g.quad(...k.map(k=>[lerp(c[0],q[k][0],s),q[4]-y,lerp(c[1],q[k][1],s)]),'#7b746a')
  };
  // Concrete slope paving on the banks under the deck.
  for(const [x0,z0,ux,uz,lo,hi,w,e,mid] of BANKED){
   if(Math.floor(x0/128)!==t.i||Math.floor(z0/128)!==t.j)continue;
   const at=(d,a,y)=>[x0+ux*d-uz*a,y,z0+uz*d+ux*a],W=9.5;
   for(const [d0,d1] of [[w[1],w[0]],[e[0],e[1]]]){
    const y=f=>lerp(lo,hi,f)+.06,p=(f,o,h=0)=>at(lerp(d0,d1,f),mid+o,y(f)+h),n=3,m=5;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     const a=-W+2*W*j/m,b=a+2*W/m,q=[p(i/n,a),p((i+1)/n,a),p((i+1)/n,b),p(i/n,b)];
     g.quad(...q,'#a39e93');HighwayPhase.register(t,q);
     g.quad(p(i/n,a,.012),p(i/n+.012,a,.012),p(i/n+.012,b,.012),p(i/n,b,.012),'#837f76');
     g.quad(p(i/n,a,.012),p((i+1)/n,a,.012),p((i+1)/n,a+.08,.012),p(i/n,a+.08,.012),'#837f76')
    }
    for(const o of [-W,W])g.quad(p(0,o,-1),p(1,o,-1.6),p(1,o),p(0,o),wall);
    g.quad(p(0,-W,-.8),p(0,W,-.8),p(0,W),p(0,-W),wall)
   }
  }
  for(const [x0,z0,ux,uz,w,l,top] of UNDER){
   if(Math.floor(x0/128)!==t.i||Math.floor(z0/128)!==t.j)continue;
   const at=(d,a,y)=>[x0+ux*d-uz*a,y,z0+uz*d+ux*a];
   for(const e of[-1,1]){
    const a=e*w,b=e*(w+3.6),lo=Math.min(...[-l,0,l].map(d=>Rebuild.sample(...at(d,a,0).filter((_,i)=>i!==1))??top-6))-.8;
    g.quad(at(-l,a,lo),at(-l,a,top),at(l,a,top),at(l,a,lo),wall);g.quad(at(-l,a,top),at(-l,b,top),at(l,b,top),at(l,a,top),'#8a857b');
    for(const d of[-l,l])g.quad(at(d,a,lo),at(d,a,top),at(d,b,top),at(d,b,lo),wall);
    const m=at(0,e*(w+.15),0),c=addCol(m[0],m[2],l,.15,Math.atan2(-uz,ux),'wall');c.y0=lo;c.y1=top;t.colO.push(c)
   }
  }
  park(t);
  covers(t,g);park(t);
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
 const near3=(M,x,z)=>[-1,0,1].flatMap(i=>[-1,0,1].map(j=>M.get(tkey(Math.floor(x/128)+i,Math.floor(z/128)+j))||[]));
 // Metres to the nearest railroad track, in the open or in a tunnel. With a portal
 // [x,z,reach], leave out tracks that end there: no train goes on into the dark.
 function rail(x,z,at){
  let d=1e9,S=[Rails.open,Rails.tubes].flatMap(M=>near3(M,x,z).flat()).filter(q=>q.m==='R');
  if(at)for(let n=0;n<3;n++){const D=S.filter(q=>[q.a,q.b].some(p=>Math.hypot(p[0]-at[0],p[2]-at[1])<at[2]&&!S.some(o=>o!==q&&[o.a,o.b].some(e=>Math.hypot(e[0]-p[0],e[2]-p[2])<.3))));S=S.filter(q=>!D.includes(q))}
  for(const q of S){
   const u=q.b[0]-q.a[0],w=q.b[2]-q.a[2],f=clamp(((x-q.a[0])*u+(z-q.a[2])*w)/(u*u+w*w||1));
   d=Math.min(d,Math.hypot(q.a[0]+u*f-x,q.a[2]+w*f-z))
  }
  return d
 }
 const holes=t=>FRONT.filter(([a,,c])=>Math.max(a[0],c[0])>t.i*128-8&&Math.min(a[0],c[0])<t.i*128+136&&Math.max(a[1],c[1])>t.j*128-8&&Math.min(a[1],c[1])<t.j*128+136).map(q=>Rails.quadHole(q.slice(0,4),q[4]-1,q[4]+9));
 // In front of such a portal no wall between two tracks holds the street.
 const front=(x,z)=>FRONT.some(q=>holds(x,z,q.slice(0,4)))||WALLS.some(({rail,portal,p:[a,b]})=>{
  if(!rail||!portal)return false;
  const u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v),f=((x-a[0])*u+(z-a[1])*v)/l/l,d=((x-a[0])*v-(z-a[1])*u)/l*Math.sign((a[2]-a[0])*v-(a[3]-a[1])*u);
  return f>.12&&f<.88&&d>-.1&&d<3
 });
 function yard(x,z){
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
 // Under a street bridge with banks of its own nothing of the street lies on the ground.
 const under=(x,z)=>BANKED.some(([x0,z0,ux,uz,,,w,e,mid,full])=>{const d=(x-x0)*ux+(z-z0)*uz,a=(z-z0)*ux-(x-x0)*uz-mid;return d>w[0]&&d<e[1]&&Math.abs(a)<full});
 return {passes,hold,banks,fitted,grade,draw,guard,under,holes,front}
})();
