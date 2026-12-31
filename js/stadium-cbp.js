/* Citizens Bank Park (2004). Deck lines, slopes, roofs, light banks, blocks and the
   scoreboard are read off the 2022 laser survey; wall heights and distances are the
   club's published ones; facade bays, colours and rooms are estimates. docs/stadiums.md
   Everything is laid out in the park's own square grid: a towards first base side,
   b towards the backstop, home plate at 0,0, centre field at minus b. */
'use strict';
Stadiums.on&&(()=>{
 const K=Stadiums,S=FINISH,HX=-255.5,HZ=5196.5,CA=.98532,SA=.17072;
 const L=(a,b)=>[HX+a*CA-b*SA,HZ+a*SA+b*CA],LL=r=>r.map(p=>L(...p)),loc=g=>g.frame(HX,HZ,CA,SA,-SA,CA);
 const BRICK=0x8d4a39,DARKBRICK=0x6f382c,PRECAST=0xd3c7ae,GRANITE=0x77726f,PATINA=0x7fa596,RED=0x8f2c2a,BLUE=0x1d4a94,GREEN=0x1c4a36,FLAT=0xaeaaa0,GLASSC=0x35505c,WHITE=0xe7e4da;
 const F=-1.5,C0=5.35;                                    // field, concourse
 const nrm=(p,q)=>{const x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y);return [-y/l,x/l]};
 /* a deck line that can be pushed outwards: P(k,d) is corner k moved d metres back, ends cut along e0, e1 */
 const line=(V,e0,e1)=>{const N=V.slice(1).map((q,i)=>nrm(V[i],q));return (k,d)=>{const v=V[k];
  if(k===0||k===V.length-1){const n=N[k?k-1:0],e=(k?e1:e0)||n,m=e[0]*n[0]+e[1]*n[1];return [v[0]+e[0]*d/m,v[1]+e[1]*d/m]}
  const [p,q]=[N[k-1],N[k]],m=1+p[0]*q[0]+p[1]*q[1];return [v[0]+(p[0]+q[0])*d/m,v[1]+(p[1]+q[1])*d/m]}};
 const MAINV=[[-78,-74],[-78,-15],[-19,42],[20,42],[77,-12]],RFV=[[78,-18],[78,-75],[34,-120]];
 const main=line(MAINV,[-.747,.665]),right=line(RFV,null,[1,-.02]);
 const deck=(P,n,d0,y0,d1,y1)=>Array.from({length:n},(_,k)=>[...L(...P(k,d0)),y0,...L(...P(k,d1)),y1]);
 const st=(fa,fb,fy,ba,bb,by=C0)=>[...L(fa,fb),fy,...L(ba,bb),by];
 const band=(g,P,n,d0,y0,d1,y1,up,col,kind=0)=>{g.world();for(let k=0;k<n-1;k++){const q=[[k,d0,y0],[k+1,d0,y0],[k+1,d1,y1],[k,d1,y1]].map(([i,d,y])=>{const w=L(...P(i,d));return [w[0],y,w[1]]});g.poly(q,[0,up,0],col,kind)}};
 const each=(g,P,n,d,out,fn)=>{for(let k=0;k<n-1;k++){const a=P(k,d),b=P(k+1,d),f=out?1e3:-1e3,m=nrm(a,b);const w=K.along(g,L(...a),L(...b),L((a[0]+b[0])/2+m[0]*f,(a[1]+b[1])/2+m[1]*f));fn(w,k)}g.world()};
 const mid=(p,q,f)=>[lerp(p[0],q[0],f),lerp(p[1],q[1],f)];
 const pane=(g,u0,u1,y0,y1,d,bay=1.5,fl=1.7)=>{const n=Math.max(1,Math.round((u1-u0)/bay)),m=Math.max(1,Math.round((y1-y0)/fl));g.face(u0,u1,y0,y1,d,GLASSC,S.glazed,[[0,0],[n,0],[n,m],[0,m]])};

 /* one brick front: granite foot, brick, precast belts, big windows between piers */
 function front(g,w,y0,y1,{bay=6.6,foot=1.3,floors,top=1}={}){
  const far=g.lod,skip=far?'blru':'b';
  g.face(0,w,y0,y0+foot,0,GRANITE,S.stone);g.face(0,w,y0+foot,y1,0,BRICK,S.brick);
  if(w<3){g.box(0,w,y1-.5,y1,-.1,.2,PRECAST,0,skip);return}
  const n=Math.max(1,Math.round(w/bay)),p=w/n,H=y1-y0-foot-top,m=floors||Math.max(1,Math.round(H/4.8)),h=H/m;
  g.box(-.1,w+.1,y1-.55,y1+.05,-.3,.3,PRECAST,S.stone,skip);
  for(let j=0;j<m;j++){const y=y0+foot+j*h;if(j)g.box(0,w,y-.2,y+.25,0,.16,PRECAST,S.stone,skip);
   for(let i=0;i<n;i++){const u=(i+.5)*p,a=p*.33;pane(g,u-a,u+a,y+.75,y+h-.75,.03);
    if(!far){g.box(u-a-.12,u+a+.12,y+h-.75,y+h-.4,0,.12,PRECAST,S.stone,'b');g.box(u-a-.12,u+a+.12,y+.55,y+.75,0,.16,PRECAST,S.stone,'b')}}}
  if(!far)for(let i=0;i<=n;i++){const u=clamp(i*p,.45,w-.45);g.box(u-.45,u+.45,y0,y1-.55,0,.24,i%2?BRICK:DARKBRICK,S.brick,'bu')}
 }
 /* a block on a local outline, solid to walk into from the ground up */
 function mass(g,t,ring,y0,y1,{face=front,o,roof=FLAT,para=.9,hard=true}={}){
  const R=LL(ring);K.edges(g,R,w=>{face(g,w,y0,y1,o);g.poly([[0,y1-para,-.35],[w,y1-para,-.35],[w,y1,-.35],[0,y1,-.35]],[0,0,-1],PRECAST)});
  K.slab(g,null,R,y1-para,roof,{thick:0,walk:false});
  if(t&&hard)for(let i=0;i<R.length;i++)K.solid(t,R[i],R[(i+1)%R.length],y0-1,Math.min(y1,y0+20))
 }
 const rect=(a0,a1,b0,b1)=>[[a0,b0],[a1,b0],[a1,b1],[a0,b1]];
 /* the pavilions on the roofs: brick and glass under a shallow curved copper-green roof */
 function pavilion(g,a0,a1,b0,b1,y0,y1,along='a'){
  const e=y1-1.1;K.edges(g,LL(rect(a0,a1,b0,b1)),w=>{g.face(0,w,y0,e,0,BRICK,S.brick);const n=Math.max(1,Math.round(w/4.2)),p=w/n;for(let i=0;i<n;i++)pane(g,(i+.14)*p,(i+.86)*p,y0+1,e-.7,.04);g.box(0,w,e-.45,e,0,.2,PRECAST,0,g.lod?'blru':'b')});
  loc(g);const o=1.5,n=g.lod?4:8,A=along==='a',[u0,u1,v0,v1]=A?[a0-o,a1+o,b0-o,b1+o]:[b0-o,b1+o,a0-o,a1+o],y=f=>e-.05+1.15*(1-(2*f-1)**2),pt=(u,h,v)=>A?[u,h,v]:[v,h,u];
  for(let i=0;i<n;i++){const f=i/n,q=(i+1)/n,p=lerp(u0,u1,f),r=lerp(u0,u1,q),s=(y(f)-y(q))*n/(u1-u0),N=A?[s,1,0]:[0,1,s];
   g.poly([pt(p,y(f)+.3,v0),pt(r,y(q)+.3,v0),pt(r,y(q)+.3,v1),pt(p,y(f)+.3,v1)],N,PATINA,S.metal);g.poly([pt(p,y(f),v0),pt(r,y(q),v0),pt(r,y(q),v1),pt(p,y(f),v1)],[0,-1,0],WHITE);
   for(const [v,s] of [[v0,-1],[v1,1]])g.poly([pt(p,y(f),v),pt(r,y(q),v),pt(r,y(q)+.3,v),pt(p,y(f)+.3,v)],A?[0,0,s]:[s,0,0],RED)}
  for(const [f,s] of [[0,-1],[1,1]]){const u=f?u1:u0;g.poly([pt(u,y(f),v0),pt(u,y(f),v1),pt(u,y(f)+.3,v1),pt(u,y(f)+.3,v0)],A?[s,0,0]:[0,0,s],RED)}
  g.world()
 }
 /* padded or brick wall in front of a stand, h above the field; hard: also a collider */
 function pad(g,t,p,q,h,{col=GREEN,kind=0,hard=false,cap=0xe3c53a,th=.22}={}){
  const w=K.along(g,L(...p),L(...q),L(0,-55));g.box(0,w,F-.1,F+h,-.05,th,col,kind,'bu');if(cap)g.box(0,w,F+h-.1,F+h+.01,-.06,th+.02,cap,0,'bu');
  if(!g.lod&&!kind)for(let u=3;u<w-1;u+=3)g.face(u-.02,u+.02,F,F+h-.12,th+.01,0x133526);
  if(hard)K.solid(t,L(...p),L(...q),F-1,F+Math.max(h,1.2),.2);g.world()
 }
 const rail=(g,t,p,q,y,h=1.1)=>{const A=L(...p),B=L(...q),w=K.along(g,A,B,L(0,-55));for(const k of [h,h*.55])g.bar([0,y+k,0],[w,y+k,0],.03,0x7d8486);if(!g.lod)for(let u=0;u<=w+.1;u+=w/Math.max(1,Math.round(w/2)))g.bar([u,y,0],[u,y+h,0],.028,0x7d8486);K.solid(t,A,B,y-.6,y+h);g.world()};

 /* ---------- the field ---------- */
 const EDGE=[[-71.2,-65.9],[-53.4,-48.3],[-53.4,-41],[-47.3,-27],[-41.3,-18.7],[-16.2,5.6],[-6,15.5],[7.2,15.5],[39.5,-17.1],[44.5,-19.8],[53.1,-41.4],[53.1,-48.6],[67.4,-63.3],[71.6,-63.4],[71.8,-70.2],[22.6,-118.7],[-11.5,-124.2],[-22.3,-113.7],[-30.6,-113.7],[-71.2,-72.7]];
 function paint(c){
  c.transform(CA,SA,-SA,CA,HX,HZ);const path=(P,shut=true)=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(shut)c.closePath()},disc=(a,b,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(a,b,r,0,TAU);c.fill()};
  const DIRT='#9a6342',G='#47752f';
  c.fillStyle=G;c.fillRect(-90,-140,180,170);
  c.save();c.rotate(-Math.PI/4);                          // u along first-base line, v = -(towards third)
  for(let i=-12;i<26;i++){if(i%2)continue;c.fillStyle='rgba(150,190,90,.17)';c.fillRect(i*6.1,-190,6.1,260);c.fillStyle='rgba(12,40,10,.13)';c.fillRect(-90,-i*6.1,260,6.1)}
  c.restore();
  const track=()=>{path(EDGE);c.strokeStyle=DIRT;c.lineWidth=9.2;c.lineJoin='round';c.stroke()};track();
  // skinned infield: 95 ft round the rubber, between the lines
  c.save();path([[0,2.2],[70,-67.8],[0,-90],[-70,-67.8]]);c.clip();disc(0,-18.44,28.96,DIRT);c.restore();
  c.save();c.rotate(-Math.PI/4);c.fillStyle=G;c.fillRect(1.5,-25.9,24.4,24.4);for(let i=0;i<4;i+=2){c.fillStyle='rgba(150,190,90,.2)';c.fillRect(1.5+i*6.1,-25.9,6.1,24.4);c.fillStyle='rgba(12,40,10,.13)';c.fillRect(1.5,-25.9+i*6.1,24.4,6.1)}
  for(const [u,v] of [[27.43,0],[27.43,-27.43],[0,-27.43]])disc(u,v,3.96,DIRT);c.restore();
  disc(0,0,3.96,DIRT);disc(0,-18,2.74,DIRT);disc(0,-18.2,1.4,'#8d5839');
  for(const s of [-1,1]){disc(s*11.3,4,1.5,DIRT);}
  K.speckle(c,-75,-125,75,17,26000,['rgba(20,50,10,.1)','rgba(190,210,120,.07)','rgba(60,40,20,.06)'],5);
  c.strokeStyle='#f3f1ea';c.lineWidth=.12;for(const s of [-1,1]){path([[s*1.1,-1.1],[s*71.2,-71.2]],false);c.stroke();
   c.strokeRect(s>0?.37:-1.59,-1.13,1.22,1.83);}
  path([[-.6,2.6],[-.6,1.1]],false);c.stroke();path([[.6,2.6],[.6,1.1]],false);c.stroke();
  c.save();c.rotate(-Math.PI/4);path([[13.7,.92],[27.43,.92]],false);c.stroke();c.fillStyle='#fff';c.fillRect(26.97,-.46,.46,.46);c.fillRect(27.2,-27.66,.46,.46);c.fillRect(0,-27.43,.46,.46);c.restore();
  c.fillStyle='#fff';path([[-.216,-.43],[.216,-.43],[.216,-.216],[0,0],[-.216,-.216]]);c.fill();c.fillRect(-.305,-18.5,.61,.15)
 }

 const LAMPS=[[-86,8,-39],[-57,35,-39],[57,35,-39],[86,5,-39],[72,-114,-39]];
 const HOLE=[[-86,-87.5],[-86,-11.5],[-22.3,50],[23.2,50],[86,-9.5],[86,-80],[43,-123],[43,-136.5],[14,-136.5],[14,-130],[-45,-130],[-45,-128.3]];
 const FLOOR=[[-105,-3],[-30,70],[30.5,70],[105,-1],[107,-1],[107,-117],[95,-117],[95,-151],[67,-151],[67,-142],[-57,-142],[-57,-137],[-73,-137],[-103,-108],[-117,-108],[-117,-58],[-105,-58]];

 function* cbp(g,b,t){
  const far=g.lod;
  if(t){K.field(t,LL(EDGE),F,paint,24)}
  /* lower bowl: one slope from the field to the street-level concourse, cut by two
     stairs that go from the concourse to the field */
  const low={seat:BLUE,front:.9,drop:.5,under:0,rail:0,open:'back'},Y=-1.2;
  yield* K.tier(g,t,[st(-53.2,-48.3,Y,-86,-48.3),st(-53.2,-42,Y,-86,-42)],{...low,rows:41});
  yield* K.tier(g,t,[st(-53.2,-40.2,Y,-86,-40.2),st(-47,-27,Y,-86,-22),st(-43.5,-19.6,Y,-84,-9.6),st(-41,-18.5,Y,-76,-1.8),st(-16.2,5.4,Y,-45.8,27.3),st(-6,15.3,Y,-22.3,50),st(7.2,15.3,Y,23.2,50),st(17,5.5,Y,44.7,29.6),st(39.3,-17.1,Y,77,-1),st(44.3,-19.8,Y,86,-10),st(52.5,-40.2,Y,86,-40.2)],{...low,rows:42});
  yield* K.tier(g,t,[st(52.9,-42,Y,86,-42),st(52.9,-48.6,Y,86,-48.6)],{...low,rows:41});
  for(const s of [-1,1]){const f=s<0?-53.2:52.7;K.ramp(g,t,[L(f,-42),L(f,-40.2)],Y,[L(s*86,-42),L(s*86,-40.2)],C0,{steps:true,sides:0,thick:.3})}
  // rows cut off along the foul line in both corners
  const cuts=[];for(let i=0;i<4;i++)cuts.push([-1,53.2+i*4.4,4.4,-48.3-i*4.4]);for(let i=0;i<3;i++)cuts.push([1,52.9+i*4.9,4.9,-48.6-i*4.9]);
  for(const [s,a0,w,b0] of cuts){
   const a1=a0+w,b1=b0-w,d=86-a1,y=C0-d*.2,q=[[s*a0,b0],[s*a1,b0],[s*a1,b1]].map(p=>{const o=L(...p);return [o[0],y,o[1]]});
   yield* K.tier(g,t,[st(s*a1,b0,y,s*86,b0),st(s*a1,b1,y,s*86,b1)],{...low,front:0,drop:0,rows:Math.round(d/.8),open:'both',ends:false});
   g.world();g.poly(q,[0,1,0],K.CON);if(t)K.tri(...q);
   const l=K.along(g,L(s*a0,b0),L(s*a1,b1),L(0,-55));g.box(0,l,F-.1,y+.9,-.12,.02,K.CON,0,'u');K.solid(t,L(s*a0,b0),L(s*a1,b1),F-1,y+1);
   if(w){const m=K.along(g,L(s*a0,b0),L(s*a1,b0),L(0,-200));g.face(0,m,-1.6,y,.01,K.CON)}g.world()
  }
  yield* K.tier(g,t,[st(-71,-72.6,1.1,-86,-87.5),st(-71,-72.5,1.5,-86,-73),st(-71,-65.9,2.3,-86,-65.9)],{...low,rows:18,front:.8,drop:3.9});
  yield* K.tier(g,t,[st(-30.4,-113.5,1,-45.4,-128.5),st(-71,-72.7,1,-86,-87.5)],{...low,rows:26,front:.7,drop:2.7});
  yield* K.tier(g,t,[st(71.6,-63.3,2.4,86,-63.3),st(71.8,-70.4,2.2,86,-71),st(71.9,-70.5,1.65,86,-80),st(72,-70.6,1.65,84,-82)],{...low,rows:18,front:.9,drop:4});
  yield* K.tier(g,t,[st(72,-70.6,1.65,84,-82),st(30,-112,1.65,42,-124)],{...low,rows:21,front:.9,drop:3.2});

  /* concourse: the street-level ring all the way round */
  const holes=[LL(HOLE)];K.slab(g,t,LL(FLOOR),C0,0xa9a59b,{thick:.35,holes});yield;

  /* ---- main grandstand: club deck, terrace, upper deck, roof ---- */
  yield* K.tier(g,t,deck(main,5,0,12.3,7.5,14.5),{rows:9,seat:BLUE,front:1,drop:1.6,under:.7,rail:0,open:'back'});
  yield* K.tier(g,t,deck(main,5,3,20,9.5,23.2),{rows:8,seat:BLUE,front:1,drop:1.5,under:.7,rail:0,open:'back'});
  yield* K.tier(g,t,deck(main,5,11.5,26.2,27.4,34.1),{rows:20,seat:BLUE,front:1,drop:3,under:.7});
  for(let k=0;k<4;k++)K.slab(g,t,LL([main(k,9.4),main(k+1,9.4),main(k+1,11.6),main(k,11.6)]),23.2,K.CON,{thick:.4});
  shell(main,5,[[8,10.8],[27.5,10.8],[27.5,33.6],[11.5,25.6],[11.5,23],[9.5,22.9],[8,21.8]]);
  roofs(main,5,17,39,27.8,38.4,11.5,26.2);yield;
  /* ---- right field: club deck and one upper deck ---- */
  yield* K.tier(g,t,deck(right,3,0,12.3,7.5,14.4),{rows:9,seat:BLUE,front:1,drop:1.6,under:.7,rail:0,open:'back'});
  yield* K.tier(g,t,deck(right,3,7.5,20,27.4,28.9),{rows:24,seat:BLUE,front:1,drop:1.8,under:.7});
  shell(right,3,[[8,10.8],[27.5,10.8],[27.5,28.4],[8,19.6]]);
  roofs(right,3,17,34.2,28,33.6,7.5,20);yield;

  /* rooms under the upper decks: ceiling, glass of the clubs, back wall, both ends */
  function shell(P,n,sec){
   band(g,P,n,8,10.8,27.5,10.8,-1,0xb3aea2);
   const top=sec[sec.length-1][1],back=sec[2][1];
   each(g,P,n,8,false,w=>{g.face(0,w,10.8,14.6,0,K.CON);pane(g,0,w,14.6,top,0,1.8,2.4);for(let i=0,m=Math.round(w/9);i<=m;i++)g.box(clamp(i*w/m,.3,w-.3)-.3,clamp(i*w/m,.3,w-.3)+.3,14.5,top,0,.3,BRICK,S.brick,'bu')});
   each(g,P,n,27.5,true,(w,k)=>{g.face(0,w,10.8,20.5,0,BRICK,S.brick);g.face(0,w,20.5,back+1.6,0,PRECAST,S.stone);
    const m=Math.max(1,Math.round(w/6.6)),p=w/m;g.box(0,w,10.6,11.4,0,.3,PRECAST,S.stone,far?'blru':'b');g.box(0,w,20.3,20.9,0,.3,PRECAST,S.stone,far?'blru':'b');g.box(0,w,back+1.2,back+1.7,-.2,.35,PATINA,S.metal,far?'blru':'b');
    for(let i=0;i<m;i++){pane(g,(i+.2)*p,(i+.8)*p,12.4,19.2,.04);if(!far){g.box(i*p-.35,i*p+.35,10.8,back+1.2,0,.35,RED,0,'bu')}pane(g,(i+.2)*p,(i+.8)*p,22.4,back-1.6,.04,2,2.4)}});
   for(const k of [0,n-1]){const o=P(k?k-1:1,8),e=P(k,8),q=sec.map(([d,y])=>{const w=L(...P(k,d));return [w[0],y,w[1]]}),W=L(...e),O=L(...o);g.poly(q,[W[0]-O[0],0,W[1]-O[1]],BRICK,S.brick)}
   g.world();
   // columns on the concourse
   for(let k=0;k<n-1;k++){const l=Math.hypot(P(k,14)[0]-P(k+1,14)[0],P(k,14)[1]-P(k+1,14)[1]),m=Math.max(1,Math.round(l/9.5));for(let i=k?0:.5;i<m;i++)for(const d of [8.5,18]){const p=mid(P(k,d),P(k+1,d),i/m),w=L(...p);loc(g);g.box(p[0]-.4,p[0]+.4,C0,11,p[1]-.4,p[1]+.4,K.CON,0,'tu');g.box(p[0]-.46,p[0]+.46,C0,C0+1.5,p[1]-.46,p[1]+.46,BRICK,S.brick,'u');
     if(t){const o=addCol(w[0],w[1],.45,.45,0,'tower');o.y0=C0-1;o.y1=11;t.colO.push(o)}}}
   g.world()
  }
  /* thin copper-green roof on red steel */
  function roofs(P,n,d0,y0,d1,y1,u0,uy){
   band(g,P,n,d0,y0,d1,y1,1,PATINA,S.metal);band(g,P,n,d0,y0-.35,d1,y1-.35,-1,WHITE,S.metal);
   each(g,P,n,d0,false,w=>g.box(0,w,y0-.75,y0+.06,-.1,.15,RED,0,far?'blr':''));each(g,P,n,d1,true,w=>g.box(0,w,y1-.6,y1+.06,-.1,.15,RED,0,far?'blr':''));
   for(const k of [0,n-1]){const o=L(...P(k?k-1:1,d0)),a=L(...P(k,d0)),c=L(...P(k,d1));g.poly([[a[0],y0-.6,a[1]],[c[0],y1-.6,c[1]],[c[0],y1+.05,c[1]],[a[0],y0+.05,a[1]]],[a[0]-o[0],0,a[1]-o[1]],RED)}
   for(let k=0;k<n-1;k++){const A=P(k,d0),B=P(k+1,d0),l=Math.hypot(A[0]-B[0],A[1]-B[1]),m=Math.max(1,Math.round(l/(far?19:9.5)));
    for(let i=0;i<=m;i++){if(k&&!i)continue;const f=clamp(i/m,.02,.98),q=(d,y)=>{const w=L(...mid(P(k,d),P(k+1,d),f));return [w[0],y,w[1]]},s=(y1-y0)/(d1-d0),deckY=uy+(d1-2.2-u0)*(P===main?.497:.447);
     g.bar(q(d1-2.2,deckY),q(d1-2.2,y1-.3),.2,RED);g.bar(q(d0,y0-.5),q(d1,y1-.5),.17,RED);g.bar(q(d1-2.2,deckY+1.4),q(d0+2.6,y0+s*2.6-.5),.13,RED)}}
   g.world()
  }

  /* light banks on the roofs, tops 165 ft above the street */
  for(const [a,c] of LAMPS){const o=L(a,c),m=L(0,-35),l=Math.hypot(m[0]-o[0],m[1]-o[1]),n=[(m[0]-o[0])/l,(m[1]-o[1])/l];g.frame(o[0],o[1],-n[1],n[0],n[0],n[1]);const y=a===72?33:38;
   K.lamps(g,-5.6,5.6,47,55.1,1.6,far?6:7,far?11:11);
   for(const u of [-5.4,-1.8,1.8,5.4]){g.bar([u,y,1],[u,55.3,1],.16,WHITE);if(!far||Math.abs(u)>5)g.bar([u,y,-2.6],[u,52,-2.6],.14,WHITE);if(!far){g.bar([u,y,-2.6],[u,46.5,1],.1,WHITE);g.bar([u,46.5,-2.6],[u,54.5,1],.1,WHITE)}}
   if(!far)for(const h of [42.5,46.6,50.8,55.2])g.box(-5.6,5.6,h-.07,h+.07,-2.6,1,0x9aa0a0,0,'')}
  g.world();yield;

  /* ---- left field: upper stand, office block and the video board ---- */
  yield* K.tier(g,t,[st(-42,-122,9.9,-50,-130,13.6),st(-80,-84,9.9,-88,-92,13.6)],{rows:14,seat:BLUE,front:.5,drop:1.4,under:.7,open:'back',rail:0});
  K.slab(g,t,LL([[-88,-92],[-50,-130],[-57,-137],[-57,-129],[-103,-92]]),13.6,K.CON,{thick:.5});
  for(let i=0;i<=5;i++)for(const d of [0,10]){const p=mid([-82.5-d*.7,-88-d*.7],[-46-d*.7,-124.5-d*.7],i/5);loc(g);g.box(p[0]-.35,p[0]+.35,C0,d?13:10.2,p[1]-.35,p[1]+.35,RED,0,'tu');if(t){const w=L(...p),o=addCol(w[0],w[1],.4,.4,0,'tower');o.y0=C0-1;o.y1=10;t.colO.push(o)}}
  mass(g,t,[[-103,-92],[-103,-108],[-73,-137],[-58,-137],[-57.5,-127.5]],4.8,20.3);
  {const n=[.607,.795],c=[-79.6,-111.5],W=L(...c),d=[n[0]*CA-n[1]*SA,n[0]*SA+n[1]*CA];                  // 152 x 86 ft
   g.frame(W[0],W[1],-d[1],d[0],...d);
   g.box(-23.6,23.6,22.4,49.1,-2.2,-.12,0x2a2d30,S.metal,'');g.box(-23.9,23.9,22,22.6,-2.4,.2,RED,0,'');g.box(-23.9,23.9,48.95,49.4,-2.4,.2,RED,0,'');for(const u of [-23.8,23.8])g.box(u-.3,u+.3,19,49.4,-2.4,.2,RED,0,'');
   for(let u=-21;u<=21;u+=7){g.box(u-.25,u+.25,19,22.4,-1.8,-1.2,RED,0,'');if(!far)g.bar([u,20,-6],[u,42,-2.4],.18,RED)}
   K.board(t,[W[0],22.7,W[1]],d,46.3,26.2,(x,w,h)=>{
    const G=x.createLinearGradient(0,0,0,h);G.addColorStop(0,'#0a1c44');G.addColorStop(1,'#153a7c');x.fillStyle=G;x.fillRect(0,0,w,h);const T=(s,u,v,z,al='center',col='#fff',wt=700)=>{x.fillStyle=col;x.textAlign=al;x.textBaseline='middle';x.font=`${wt} ${z*h}px "Barlow Condensed",Arial,sans-serif`;x.fillText(s,u*w,v*h)};
    T('CITIZENS BANK PARK',.5,.075,.09);x.fillStyle='#b3202c';x.fillRect(0,.135*h,w,.012*h);
    x.fillStyle='rgba(0,0,0,.35)';x.fillRect(.02*w,.18*h,.24*w,.56*h);x.fillRect(.74*w,.18*h,.24*w,.56*h);
    ['VISITORS','1  CF','2  SS','3  1B','4  DH','5  LF','6  3B','7  2B','8  RF','9  C'].forEach((s,i)=>T(s,.035,.215+i*.055,i?.045:.05,'left',i?'#dfe7f5':'#ffd45a'));
    ['PHILADELPHIA','1  SS','2  LF','3  1B','4  RF','5  3B','6  DH','7  C','8  2B','9  CF'].forEach((s,i)=>T(s,.755,.215+i*.055,i?.045:.05,'left',i?'#dfe7f5':'#ffd45a'));
    T('WELCOME',.5,.34,.15,'center','#fff',800);T('TO SOUTH PHILADELPHIA',.5,.47,.068,'center','#ffd45a');T('FIRST PITCH 7:05',.5,.6,.075);
    x.fillStyle='rgba(0,0,0,.5)';x.fillRect(.02*w,.78*h,.96*w,.19*h);T('VISITORS',.04,.835,.055,'left');T('PHILADELPHIA',.04,.92,.055,'left');for(let i=0;i<9;i++){T(String(i+1),.36+i*.047,.79,.03,'center','#9fb4d8');T('0',.36+i*.047,.835,.055);T('0',.36+i*.047,.92,.055)}'RHE'.split('').forEach((s,i)=>{T(s,.83+i*.05,.79,.03,'center','#ffd45a');T('0',.83+i*.05,.835,.055);T('0',.83+i*.05,.92,.055)})},{glow:.8,px:40})}
  g.world();yield;

  /* ---- outfield walls, batter's eye, bullpens ---- */
  pad(g,t,[-71.1,-72.6],[-30.5,-113.6],3.2);pad(g,t,[-30.6,-113.6],[-22.3,-113.6],3.9,{hard:true});pad(g,t,[-22.3,-113.6],[-11.5,-124.1],5.8,{hard:true});
  pad(g,t,[-11.5,-124.1],[14,-120.1],1.83,{hard:true});pad(g,t,[14,-120.1],[22.6,-118.6],1.83,{hard:true});pad(g,t,[22.6,-118.6],[30,-111.9],4.04,{hard:true});pad(g,t,[30,-111.9],[71.9,-70.4],4.04);
  for(const [p,q] of [[[-53.4,-48.3],[-53.4,-42]],[[-53.4,-40.2],[-47.2,-27]],[[-47.2,-27],[-43.7,-19.6]],[[-43.7,-19.6],[-41.2,-18.5]],[[-41.2,-18.5],[-16.3,5.5]],[[-16.3,5.5],[-6,15.4]],[[-6,15.4],[7.2,15.4]],[[7.2,15.4],[39.3,-17.2]],[[39.3,-17.2],[44.3,-19.9]],[[44.3,-19.9],[52.4,-40.2]],[[52.8,-42],[52.8,-48.6]]])pad(g,t,p,q,1.2,{col:BRICK,kind:S.brick,cap:PRECAST,th:.1});
  g.world();const shelf=(R,y,col)=>K.slab(g,t,LL(R),y,col,{thick:y-F+.2,edge:col===K.CON?BRICK:0x24472c,kind:0,walk:false});
  shelf([[-30.6,-113.7],[-22.3,-113.7],[-11.5,-124.2],[14,-120.2],[14,-130],[-46,-130]],.2,0x3c5f33);
  shelf([[-24,-120],[-13,-126.2],[14,-123],[14,-130],[-40,-130]],2.2,0x35592f);shelf([[-28,-126],[14,-126],[14,-130],[-38,-130]],4.2,0x2f522b);
  loc(g);g.box(-37,14,C0,C0+1.2,-130.5,-129.9,GREEN,0,'u');g.world();
  if(!far)for(let i=0;i<150;i++){const a=lerp(-34,13,hash2(i,3)),r=i%3,B=[-123.4,-125,-128][r]-hash2(i,4)*1.8,y=[.2,2.2,4.2][r];if(a<-20&&!r)continue;loc(g);const s=.5+.5*hash2(i,5);g.hip(a-s,a+s,B-s,B+s,[[0,y],[-.1,y+.5*s],[.35*s,y+1.4*s]],[0x3b6a2f,0x2f5a2a,0x4b7434][i%3],0)}
  g.world();
  // home pen below, visitors above
  K.slab(g,t,LL([[14,-120.4],[22.6,-118.9],[30,-112.2],[43.4,-125.6],[14,-125.6]]),-.8,0x567d3a,{thick:.8,edge:K.CON});K.slab(g,t,LL([[14,-125.6],[43,-125.6],[43,-136.5],[14,-136.5]]),2.4,0x567d3a,{thick:4,edge:DARKBRICK});
  loc(g);for(const [y,B] of [[-.78,-122.6],[2.42,-130.5]]){for(const o of [0,2.6])for(const a of [17.5,36]){if(y<0&&a>30)continue;g.turn(a,B+o*.8,[[1.3,y],[0,y+.02]],12,0x9a6342);}g.box(17,34,y,y+.01,B-.5,B+2.6,0x9a6342,0,'blru')}
  g.box(15,42,2.4,2.9,-136.3,-135.6,0x35404a,0,'');g.world();
  rail(g,t,[14,-125.6],[43,-125.6],2.4);rail(g,t,[-45.4,-130],[14,-130],C0);rail(g,t,[14,-130],[14,-136.5],C0);rail(g,t,[14,-136.5],[43,-136.5],C0);rail(g,t,[43,-136.5],[43,-124],C0);
  // out-of-town scoreboard in the right-field wall
  {const p=mid([30,-111.9],[71.9,-70.4],.45),W=L(p[0]-.2,p[1]+.24),d=[-.704*CA-.71*SA,-.704*SA+.71*CA];K.board(t,[W[0],F+.5,W[1]],d,27,3,(x,w,h)=>{x.fillStyle='#10241b';x.fillRect(0,0,w,h);x.textBaseline='middle';x.font=`700 ${h*.19}px "Barlow Condensed",Arial`;const N=['ATL','NYM','WSH','MIA','CHC','STL','MIL','LAD','SD','SF','BOS','NYY'];N.forEach((s,i)=>{const X=(i%6)*w/6,Y=(i<6?0:.5)*h;x.strokeStyle='#3d5a4c';x.strokeRect(X+4,Y+4,w/6-8,h/2-8);x.fillStyle='#f0e6c0';x.fillText(s,X+w*.012,Y+h*.17);x.fillText(N[(i+5)%12],X+w*.012,Y+h*.35);x.fillText('0  0  0',X+w*.08,Y+h*.17);x.fillText('0  0  0',X+w*.08,Y+h*.35)})},{px:50,glow:.3})}
  // foul poles, 85 ft
  for(const p of [[-70.9,-70.9],[70.9,-70.9]]){const s=Math.sign(p[0]);loc(g);g.turn(p[0],p[1],[[.2,F],[.2,F+25.9],[0,F+25.9]],8,0xf0cf2a);for(const y of far?[6,24]:[4,8,12,16,20,24])g.bar([p[0],y,p[1]],[p[0]-s*.9,y,p[1]-.9],.05,0xf0cf2a);g.bar([p[0]-s*.9,4,p[1]-.9],[p[0]-s*.9,24.2,p[1]-.9],.05,0xf0cf2a)}
  g.world();
  // dugouts and the net behind the plate
  for(const [p,q,s] of [[[-39.4,-17.6],[-19.6,2.2],-1],[[13.4,9.2],[34.6,-12.4],1]]){const w=K.along(g,L(...p),L(...q),L(0,-55));g.box(0,w,.75,1.05,.05,3.1,BLUE,0,'');g.face(0,w,F,.8,.16,0x2c4a78);g.box(.3,w-.3,F+.03,F+.55,.3,.9,0x9b7448,0,'bu');for(let u=0;u<=w+.1;u+=w/6)g.box(clamp(u,.08,w-.08)-.08,clamp(u,.08,w-.08)+.08,F,.8,2.9,3.06,0xd6d6d0,0,'tu');for(const y of [-.5,-.95])g.bar([0,y,3],[w-1.6,y,3],.035,0x2b3f66);if(t){const A=g.at(0,3),B=g.at(w-1.6,3);K.solid(t,A,B,F-1,-.3)}}
  if(!far){const N=[[-41,-18.6],[-16.2,5.3],[-6,15.2],[7.2,15.2],[39.3,-17.2]];for(let k=0;k<4;k++){const w=K.along(g,L(...N[k]),L(...N[k+1]),L(0,-55));const m=Math.max(1,Math.round(w/9));for(let i=0;i<=m;i++)g.bar([i*w/m,-.3,0],[i*w/m,F+7.6,0],.03,0x3a3f41);for(let y=.5;y<6.2;y+=.8)g.bar([0,y,0],[w,y,0],.008,0x4a4f52);g.bar([0,F+7.6,0],[w,F+7.6,0],.03,0x3a3f41)}}
  g.world();yield;

  /* ---- Ashburn Alley side: shops, roof stands, bell tower ---- */
  mass(g,t,rect(-56,24,-156,-142.2),4.8,10.8,{o:{floors:1}});mass(g,t,rect(24,56,-156,-142.2),4.8,14.4,{o:{floors:2}});mass(g,t,rect(56,67,-156,-141.2),4.8,20.6);
  loc(g);g.box(57.5,65.5,19.7,23.6,-154,-143,BRICK,S.brick,'u');
  for(let i=0;i<6;i++)g.box(-20,22,9.9+i*.45,10.35+i*.45,-144.4-i*1.6,-142.8-i*1.6,i%2?BLUE:0x9da2a2,0,'u');
  K.slab(g,null,LL(rect(60,66,-141.2,-124)),17,PATINA,{thick:.5,walk:false});g.world();
  {const W=K.along(g,L(-56,-142.2),L(56,-142.2),L(0,0));const n=Math.round(W/7);for(let i=0;i<n;i++){const u=(i+.5)*W/n;g.box(u-2.7,u+2.7,8.1,8.35,0,1.5,[RED,BLUE,PATINA][i%3],0,'b');g.box(u-2.2,u+2.2,C0,6.4,.05,.6,BRICK,S.brick,'bu');g.face(u-2.2,u+2.2,6.45,8,.08,0xe8dcae,S.lamp,[[.5,.5],[.5,.5],[.5,.5],[.5,.5]])}g.world()}
  const sign=(a,c,y,na,nb,w,h,s,o,k)=>K.board(t,[L(a,c)[0],y,L(a,c)[1]],[na*CA-nb*SA,na*SA+nb*CA],w,h,K.text(s,o),{px:48,glow:.35,...k});
  sign(-16,-141.9,9.1,0,1,24,1.5,'ASHBURN ALLEY',{bg:'#16263f',ink:'#f2e6c4'});
  // the bell: 52 x 35 ft, top about 102 ft above the street
  loc(g);const bell=[[5.33,20.4],[5.25,20.9],[4.75,22],[4.2,24],[3.85,27],[3.65,29.8],[3.2,31.6],[2.2,32.8],[0,33.2]],BA=30.5,BB=-155.6;
  for(const a of [24.8,36.2])for(const c of [-157.4,-153.8])g.box(a-.3,a+.3,4.8,35.2,c-.3,c+.3,RED,0,'u');
  for(const y of [15.5,19.6,34.8])g.box(24.5,36.5,y,y+.5,-157.7,-153.5,RED,0,'');g.box(BA-3.6,BA+3.6,33,34.6,BB-.7,BB+.7,0x5b3b28,0,'');
  // as in photographs: an open steel lattice with the bell, its yoke and its crack drawn in white light
  {const l=(p,q,col,r=.2)=>{const x=q[0]-p[0],y=q[1]-p[1],m=Math.hypot(x,y),i=-y/m*r,j=x/m*r;for(const s of [-1,1]){const d=BB+s*1.75;g.poly([[p[0]+i,p[1]+j,d],[q[0]+i,q[1]+j,d],[q[0]-i,q[1]-j,d],[p[0]-i,p[1]-j,d]],[0,0,s],col,S.lamp,[[.5,.5],[.5,.5],[.5,.5],[.5,.5]])}},W=0xf4f6ff,O=bell.slice(0,-1),yoke=[[1.6,31.2],[1.6,32.4],[4.6,32.6],[5.2,33.6],[5,35],[3.4,35.2],[2.6,36],[0,36]];
   for(const m of [-1,1]){for(const P of [O.slice(0,7),yoke])for(let i=1;i<P.length;i++)l([BA+m*P[i-1][0],P[i-1][1]],[BA+m*P[i][0],P[i][1]],W);
    for(let y=20.6;y<33;y+=3.1)g.bar([BA-m*4.4,y,BB],[BA+m*4.4,y+3.1,BB],.08,0x4b3a36)}
   l([BA-5.4,20.4],[BA+5.4,20.4],W);l([BA-3.2,31.6],[BA+3.2,31.6],W);l([BA+1.2,20.6],[BA+.5,23.2],W,.13);l([BA+.5,23.2],[BA+1.3,25],W,.13);l([BA+1.3,25],[BA+1,27.4],W,.13);
   for(let y=20.6;y<33;y+=3.1)g.bar([BA-4.8,y,BB],[BA+4.8,y,BB],.1,0x4b3a36);
   g.world();for(const s of [-1,1]){const p=L(BA,BB+s*1.9);K.board(t,[p[0],14.6,p[1]],[-SA*s,CA*s],12,4.4,(c,w,h)=>{c.fillStyle='#39d48a';c.textAlign='center';c.textBaseline='middle';c.font=`800 ${h*.46}px "Barlow Condensed",Arial,sans-serif`;c.fillText('CITIZENS BANK',w/2,h*.28,w*.96);c.fillText('PARK',w/2,h*.74)},{clear:true,glow:.9,px:40})}loc(g)}
  g.world();yield;

  /* ---- the blocks round the park ---- */
  mass(g,t,rect(-129,-117.2,-104,-58),4.6,21);mass(g,t,rect(-129,-105.2,-58,10),4.6,24.3);mass(g,t,rect(-128,-108,10,24),4.6,17.2);
  pavilion(g,-127,-111,-43,-27,23.4,32.1,'b');pavilion(g,-128,-107,-26,-13,23.4,29.6,'b');pavilion(g,-127,-107,-10,5,23.4,29.6,'b');yield;
  mass(g,t,rect(-52,54,70.2,90),4.3,24.5);for(const [a0,a1,y] of [[-47,-29,29.4],[-25,-8.5,29.4],[-7,8,32.1],[9.5,27,29.4],[31,49,29.4]])pavilion(g,a0,a1,70.5,88,23.6,y);yield;
  mass(g,t,rect(-72,-52,61,89),4.4,16);mass(g,t,rect(54,73,60,88),4.4,16);pavilion(g,-63,-49,63,80,15.2,29);pavilion(g,51,65,63,80,15.2,29);
  mass(g,t,rect(107.2,137,-117,-10),4.4,17.9);mass(g,t,rect(95.2,131,-152,-117),4.6,15.7);
  for(const [p,q,r,s,y] of [[105,122,-117,-98,23.4],[103.5,120,-95,-84,26.7],[107,122,-78,-52,23.4],[107,122,-45,-22,23.4]])pavilion(g,Math.max(p,107.6),q,r+.4,s,17,y,'b');
  mass(g,t,rect(121,137,-26,-9.8),16,25.3,{hard:false});loc(g);g.box(103,115,14.8,16.3,-145,-130,0x9ea3a2,S.metal,'u');g.box(118,130,14.8,16.6,-140,-124,0x9ea3a2,S.metal,'u');yield;
  // stair and lift towers beside the two street gates
  for(const [a,c,y] of [[-104,5,32.7],[-96,18,26.6],[-66,44,26.6],[-54,53,31.4],[56,52,31.4],[67,44,26.6],[95,17,26.6],[103,3,27.7]])mass(g,t,rect(a-3.4,a+3.4,c-3.4,c+3.4),4.8,y,{o:{bay:6.8,floors:5}});
  // gates: brick piers, green canopy, name
  for(const [p,q,nm,o] of [[[-93.5,20.5],[-68.5,41.5],'THIRD BASE GATE',-1],[[69.5,41.5],[92.5,19.5],'FIRST BASE GATE',1]]){
   const w=K.along(g,L(...p),L(...q),L(o*300,300)),n=5;for(let i=0;i<=n;i++){const u=i*w/n;g.box(u-.7,u+.7,4.6,9.4,-.7,.7,BRICK,S.brick,'u');g.box(u-.8,u+.8,4.6,5.9,-.8,.8,GRANITE,S.stone,'u');if(t){const A=g.at(u-.7,0),B=g.at(u+.7,0);K.solid(t,A,B,3,10,.7)}}
   g.box(-1.5,w+1.5,9.4,9.8,-3.2,3.2,PATINA,S.metal,'');g.box(-1.5,w+1.5,9.8,11.9,-.3,.3,RED,0,'');const m=g.at(w/2,.36),N=[g.f[4],g.f[5]];K.board(t,[m[0],9.95,m[1]],N,Math.min(26,w-1),1.75,K.text('CITIZENS BANK PARK · '+nm,{bg:'#7c2321',ink:'#f5ead0'}),{px:48,glow:.45})}
  g.world();
  sign(1,90.45,18.9,0,1,46,3.66,'P H I L A D E L P H I A',{bg:null,ink:'#191614',weight:800,pad:.01},{clear:true,glow:.02,px:40});
  // statues and the plaza bell
  const statue=(a,c)=>{const o=L(a,c);g.frame(o[0],o[1],CA,SA,-SA,CA);g.box(-.9,.9,5,6.4,-.9,.9,GRANITE,S.stone,'u');g.turn(-.22,0,[[.2,6.4],[.26,7.5],[.2,7.7]],6,0x5a4a34);g.turn(.22,0,[[.2,6.4],[.26,7.5],[.2,7.7]],6,0x5a4a34);g.turn(0,0,[[.38,7.6],[.5,8.7],[.2,9],[.16,9.1],[.24,9.25],[.2,9.5],[0,9.55]],8,0x5a4a34);g.bar([.45,8.7,0],[.85,9,.5],.11,0x5a4a34);g.bar([.85,9,.5],[1.1,10.1,.1],.05,0x5a4a34);if(t){const q=addCol(o[0],o[1],.95,.95,0,'tower');q.y0=4;q.y1=9;t.colO.push(q)}};
  statue(-98,41);statue(97,43);statue(-110,-113);g.world();

  /* ---- ramps behind first base, up to the walkway of the terrace deck ---- */
  {const h=(23.2-C0)/4,B0=3,B1=47;let y=C0;for(let i=0;i<4;i++){const up=i%2===0,a0=up?113:120,a1=up?119.6:126.6,p=up?B0:B1,q=up?B1:B0;K.ramp(g,t,[L(a0,p),L(a1,p)],y,[L(a0,q),L(a1,q)],y+h,{});y+=h;
    if(i<3){const r=up?[B1,53]:[-3,B0];K.slab(g,t,LL(rect(113,126.6,...r)),y,K.CON);rail(g,t,[113,up?53:-3],[126.6,up?53:-3],y);rail(g,t,[113,r[0]],[113,r[1]],y);rail(g,t,[126.6,r[0]],[126.6,r[1]],y)}}
   K.slab(g,t,LL([[126.6,B0],[126.6,-3],[106,-6.2],[84.8,-6.2],[83.5,-5.2],[85,-3.6],[106,-3.2],[113,B0]]),23.2,K.CON,{thick:.5});
   rail(g,t,[126.6,B0],[126.6,-3],23.2);rail(g,t,[126.6,-3],[106,-6.2],23.2);rail(g,t,[106,-6.2],[84.8,-6.2],23.2);rail(g,t,[113,B0],[106,-3.2],23.2);rail(g,t,[106,-3.2],[86.5,-3.6],23.2);rail(g,t,[113,B0],[120,B0],23.2);
   loc(g);for(const a of [112.6,127])for(let c=B0;c<=B1+.1;c+=11)g.box(a-.35,a+.35,4.8,23,c-.35,c+.35,BRICK,S.brick,'u');g.box(112,127.6,26.6,27,-4,54,PATINA,S.metal,'');for(const a of [112.6,127])for(const c of [B0,25,B1])g.box(a-.2,a+.2,23,26.6,c-.2,c+.2,RED,0,'u');for(const a of [96,106])g.box(a-.45,a+.45,4.8,22.7,-5.2,-4.3,K.CON,0,'u');g.world()}
  yield;

  /* food stands on the concourse, against the outer wall */
  const N=['HOT DOGS','CHEESESTEAKS','WATER ICE','PRETZELS','CRAB FRIES','ROAST PORK','PIZZA','SODA'];
  [[-104.8,-46,1,0],[-104.8,-30,1,0],[-104.8,-14,1,0],[-20,69.8,0,-1],[0,69.8,0,-1],[20,69.8,0,-1],[106.8,-30,-1,0],[106.8,-60,-1,0]].forEach(([a,c,na,nb],i)=>{const n=[na*CA-nb*SA,na*SA+nb*CA],o=L(a,c);g.frame(o[0],o[1],-n[1],n[0],...n);g.box(-5,5,C0,6.45,0,3,BRICK,S.brick,'bu');g.box(-5.1,5.1,6.45,6.55,2.4,3.2,0xc9ccca,0,'b');g.box(-5,5,8.2,9.6,0,3,RED,0,'b');for(const u of [-4.8,4.8])g.box(u-.2,u+.2,6.4,8.2,0,3,BRICK,S.brick,'btu');g.face(-4.6,4.6,6.5,8.2,.3,0xefe2b6,S.lamp,[[.5,.5],[.5,.5],[.5,.5],[.5,.5]]);const m=g.at(0,3.06);K.board(t,[m[0],8.35,m[1]],n,8,1.1,K.text(N[i],{bg:'#17294a',ink:'#ffe9b0'}),{px:48,glow:.5});if(t){const q=[g.at(-5,0),g.at(-5,3),g.at(5,3),g.at(5,0)];for(let j=0;j<3;j++)K.solid(t,q[j],q[j+1],C0-1,C0+3)}});
  g.world()
 }
 const yaw=Math.atan2(-SA,CA);
 K.add({id:'cbp',name:'Citizens Bank Park',fid:40704,open:true,model:cbp,start:[...L(0,6),-yaw,F+.06,.08],
  area:LL([[-131,-110],[-75,-140],[-58,-158],[133,-158],[139,-8],[129,56],[75,92],[-74,92],[-131,26]]),
  level:[{ring:LL([[-119,-110],[-75,-139],[-58,-146],[97,-153],[109,-117],[109,-8],[129,-5],[129,55],[75,62],[33,73],[-33,73],[-75,62],[-109,26],[-107,-56],[-119,-58]]),y:5.3},{ring:LL(HOLE),y:-1.6}]})
})();
