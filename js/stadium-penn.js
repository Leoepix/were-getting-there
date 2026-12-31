/* Franklin Field (1922, upper deck 1925) and the Palestra (1927), University of
   Pennsylvania. Plan, tier edges, slopes, roof steps and wall heights follow the
   2022 laser survey; brick arcades, colours, the scoreboard and doors are drawn
   from written descriptions and are estimates. See docs/stadiums.md. */
'use strict';
Stadiums.on&&(()=>{
 const K=Stadiums,S=FINISH,BRICK=0x7d5643,LIME=0xcfc7b4,DARK=0x231f1e,CONC=0xb3ada0,BENCH=0x9b9384,NAVY=0x2b4576,RED=0x9a2f30;
 /* a round-headed opening on the current wall frame: dark inside, stone or brick round it */
 function arch(g,m,w,y0,y1,{d=.03,k=.35,t=.18,col=LIME,fill=DARK,kind=0,seed=.2,bars=0}={}){
  const r=w/2,sp=y1-r,n=g.lod?4:12,P=(q,a,z)=>[m+Math.cos(a)*q,sp+Math.sin(a)*q,z],pts=[[m-r,y0,d],[m+r,y0,d]];
  for(let i=0;i<=n;i++)pts.push(P(r,Math.PI*i/n,d));
  g.poly(pts,[0,0,1],fill,kind,pts.map(p=>[seed,(p[1]-y0)/(y1-y0)]));if(g.lod)return;
  for(let i=0;i<n;i++){const a=Math.PI*i/n,b=Math.PI*(i+1)/n,c=(a+b)/2;g.poly([P(r,a,d+t),P(r+k,a,d+t),P(r+k,b,d+t),P(r,b,d+t)],[0,0,1],col);g.poly([P(r,a,0),P(r,b,0),P(r,b,d+t),P(r,a,d+t)],[-Math.cos(c),-Math.sin(c),0],col)}
  for(const s of [-1,1])g.box(m+(s<0?-r-k:r),m+(s<0?-r:r+k),y0,sp,0,d+t,col);
  g.box(m-.22,m+.22,y1-.05,y1+k+.22,0,d+t+.12,LIME);
  if(bars){for(let u=-r+.45;u<r-.1;u+=.45){const h=Math.sqrt(Math.max(0,r*r-u*u));g.box(m+u-.025,m+u+.025,y0,sp+h,d,d+.05,0x3c4240,0,'btu')}for(const f of [.33,.66,1])g.box(m-r,m+r,lerp(y0,sp,f)-.05,lerp(y0,sp,f)+.05,d,d+.07,0x3c4240)}
 }

 /* ================= Franklin Field =================
    u runs along the field from 33rd Street towards the river, d across it from the
    north wall to the south wall. */
 const O=[-2261.3,150.4],A=.735,Q=.678,L=(u,d)=>[O[0]+u*A-d*Q,O[1]+u*Q+d*A],GY=11.78,MID=72.2;
 const st=(f,fy,b,by)=>[...f,fy,...b,by];
 const up=(d)=>25.8+(17-d)*.586;
 const UN=[st(L(.5,17),25.8,L(.5,.8),35.3),st(L(164,17),25.8,L(167,.8),35.3)];
 const UE=[UN[1],st([-2152.2,275.4],27.2,[-2143.6,272.4],32.9),st([-2152.7,279],27.3,[-2136.9,282.4],37),st([-2154,286],27.3,[-2137.4,294.8],38),st([-2158,298],27.3,[-2140.4,306.2],38.3),st([-2164.4,311],27.3,[-2147.8,322.8],38.3),st([-2174.5,325],27.3,[-2160.5,340.6],38.3),st([-2189,338.5],27.3,[-2176,354],38.3),st([-2204,347],27.3,[-2197,365.2],38.3),st([-2217,351.8],27.3,[-2217.8,370.2],37.6),st([-2226.4,354],27,[-2225,365.2],33.2)];
 const US=[UE[10],st(L(163.6,125.4),25.8,L(167,145.4),34.8),st(L(1.8,125.4),25.8,L(1.8,145.4),34.8)];
 const LN=[st(L(6,22.9),13.2,L(6,10),19.1),st(L(150,22.9),13.2,L(161,10),19.1)];
 const LE=[LN[1],st([-2166.8,272],13.2,[-2147.5,273],19.6),st([-2170,290],13.2,[-2147.5,295],20.3),st([-2176.3,304.2],13.2,[-2157,316],20.3),st([-2190,320.8],13.2,[-2175,338],20.3),st([-2205.3,331],13.2,[-2196,350.5],20.3),st([-2220.4,338.6],13.2,[-2216.5,359.5],20.2)];
 const LS=[st([-2226.8,343.5],13.2,[-2223.5,359.5],19.6),st(L(166,121.4),13.2,L(166,136.5),19.6),st(L(5.3,121.4),13.2,L(5.3,136.5),19.6)];
 LS.splice(0,1);LS[0]=st([-2226.9,348.6],13.2,L(166,136.5),19.6);
 // outer wall, [point, top]; the river side stands on the slope down to the railroad
 const OUT=[[L(0,0),36.4],[L(167.7,.1),36.4],[[-2142.7,270],34],[[-2142.9,275.3],34],[[-2136.1,282.1],38.4],[[-2136.6,289.4],39],[[-2137.4,294.8],39.2],[[-2139.9,306.2],39.4],[[-2147.2,322.6],39.4],[[-2151.8,331.5],39.4],[[-2166.3,347.2],39.4],[[-2175.7,354.4],39.4],[[-2184.5,360.4],39.4],[[-2199,367],39.2],[[-2217.9,371.1],38.6],[[-2224.5,365],34.2],[[-2228.3,364.6],34.2],[[-2232.2,366.1],35.4],[[-2237.1,371.4],35.9],[L(1.5,146.1),35.9]];
 const GATE=15;                                          // OUT[15] to OUT[16]: the tunnel to the field
 const CENTRE=L(84,MID);
 const FRONT=[...LN.map(s=>[s[0],s[1]]),...LE.slice(1).map(s=>[s[0],s[1]]),[-2223.8,341],...LS.map(s=>[s[0],s[1]])];
 const FIELD=[L(3,22.9),...FRONT.slice(1,-1),L(3,121.4)],GROUND=[L(1,15),L(158,15),[-2155,277],[-2160,303],[-2178,331],[-2199,345],[-2222,353],[-2232,352],L(160,129),L(1,129)];
 const oval=(c,h,W,E,step=.08)=>{c.beginPath();for(let a=-Math.PI/2;a<=Math.PI/2+.001;a+=step)c.lineTo(E+Math.cos(a)*(h-6),MID+Math.sin(a)*h);for(let a=Math.PI/2;a<=Math.PI*1.5+.001;a+=step)c.lineTo(W+Math.cos(a)*h,MID+Math.sin(a)*h);c.closePath()};
 function paint(c){
  c.transform(A,Q,-Q,A,O[0],O[1]);
  c.fillStyle='#8f4a3e';c.fillRect(-10,10,210,130);K.speckle(c,-5,15,185,128,26000,['#9a5447','#85443a','#94503f'],3);
  // lanes: the inner kerb is where the survey has it, 31 m off the axis
  c.strokeStyle='#e9e4da';c.lineWidth=.07;for(let k=0;k<=9;k++){oval(c,37.2+k*1.07,52,125);c.stroke()}
  for(const u of [118,121.5]){c.lineWidth=.08;c.beginPath();c.moveTo(u,MID+37.2);c.lineTo(u,MID+46.8);c.stroke()}
  for(let k=0;k<9;k++){c.save();c.translate(113,MID+37.75+k*1.07);c.rotate(-Math.PI/2);c.fillStyle='#e9e4da';c.font='700 .8px Arial';c.textAlign='center';c.fillText(k+1,0,.3);c.restore()}
  // turf, cut off square at the river end
  c.save();c.beginPath();c.rect(0,20,144.2,105);c.clip();oval(c,31,52,150);c.fillStyle='#3f7a43';c.fill();c.clip();
  const F0=33.2,Y=.9144,x=y=>F0+(y+10)*Y,z0=MID-24.38,z1=MID+24.38;
  for(let y=-10;y<110;y+=10){c.fillStyle=(y/10)%2?'#437f47':'#3a7340';c.fillRect(x(y),z0,10*Y,z1-z0)}
  K.speckle(c,18,40,146,104,24000,['#4a874d','#37703c','#42803f'],9);
  for(const [y,col,t,r] of [[-10,'#24407a','PENN',-1],[100,'#95202c','QUAKERS',1]]){c.fillStyle=col;c.fillRect(x(y),z0,10*Y,z1-z0);c.save();c.translate(x(y+5),MID);c.rotate(r*Math.PI/2);c.fillStyle='#f3efe4';c.font='800 6.6px "Barlow Condensed",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,.4,40);c.restore()}
  c.strokeStyle='#f6f4ee';c.lineWidth=1.8;c.strokeRect(F0-.9,z0-.9,120*Y+1.8,z1-z0+1.8);
  c.fillStyle='#f6f4ee';for(let y=0;y<=100;y++){if(y%5===0){c.fillRect(x(y)-.05,z0,.1,z1-z0)}else for(const z of [z0+.1,z1-.7,z0+18.29-.3,z1-18.29-.3])c.fillRect(x(y)-.05,z,.1,.61);if(y%5===0&&y&&y<100)for(const z of [z0+18.29,z1-18.29])c.fillRect(x(y)-.3,z-.05,.6,.1)}
  c.font='800 2.1px "Barlow Condensed",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(let y=10;y<100;y+=10)for(const s of [-1,1]){c.save();c.translate(x(y),MID+s*(24.38-7.3));if(s<0)c.rotate(Math.PI);const t=String(Math.min(y,100-y));c.fillText(t[0],-.85,0);c.fillText(t[1],.85,0);c.restore()}
  c.restore();c.strokeStyle='#d9d5ca';c.lineWidth=.2;c.save();c.beginPath();c.rect(0,20,144.2,105);c.clip();oval(c,31,52,150);c.stroke();c.restore()
 }
 /* one length of the outer wall: tall arches, a second row above, brick piers, stone bands */
 function arcade(g,a,b,ya,yb,to,o={}){
  const w=K.along(g,a,b,to),f=g.f,y=u=>Math.min(ya,yb),top=Math.min(ya,yb),lo=Math.min(...[0,.25,.5,.75,1].map(k=>Rebuild.surface(...g.at(w*k,1))))-1.2,n=w<4.4?0:Math.max(1,Math.round(w/5.9)),p=w/(n||1);
  const flip=Math.hypot(f[0]-a[0],f[1]-a[1])>.1,y0=flip?yb:ya,y1=flip?ya:yb;
  g.poly([[0,lo,0],[w,lo,0],[w,y1,0],[0,y0,0]],[0,0,1],BRICK,S.brick);g.poly([[0,lo,-.45],[w,lo,-.45],[w,y1,-.45],[0,y0,-.45]],[0,0,-1],0x86503f,S.brick);
  g.poly([[-.1,y0,.3],[w+.1,y1,.3],[w+.1,y1,-.6],[-.1,y0,-.6]],[0,1,0],LIME);g.poly([[-.1,y0-.5,.3],[w+.1,y1-.5,.3],[w+.1,y1,.3],[-.1,y0,.3]],[0,0,1],LIME);
  for(const [h,t,d] of [[21.2,.55,.3],[31.2,.5,.3],[11.9,.35,.22]])g.box(0,w,h,h+t,0,d,LIME,0,g.lod?'blr':'b');
  if(!g.lod&&lo<9)g.box(0,w,lo,11.9,0,.2,0x7e4637,S.brick);
  for(let i=0;i<n;i++){
   const m=(i+.5)*p,ww=Math.min(3.9,p*.66),s=hash2(i*3+1,Math.round(a[0]));
   if(!o.bare)arch(g,m,ww,12.25,19.9,{bars:1,col:0xa9634e,k:.42});
   arch(g,m,ww*.86,22.6,29.9,{col:0xa9634e,k:.36,bars:1,fill:0x2a2727});
   for(const q of g.lod?[]:[-1.1,0,1.1]){g.box(m+q-.32,m+q+.32,32.2,33.5,0,.02,DARK);g.box(m+q-.4,m+q+.4,32,32.2,0,.14,LIME)}
   if(!g.lod)g.box(m-ww/2-.5,m+ww/2+.5,22.1,22.45,0,.24,LIME)
  }
  if(!g.lod&&n)for(let i=0;i<=n;i++){const u=clamp(i*p,.4,w-.4);g.box(u-.45,u+.45,lo,top-.6,0,.26,BRICK,S.brick);g.box(u-.52,u+.52,20.5,21.2,0,.36,LIME);g.box(u-.52,u+.52,30.6,31.2,0,.34,LIME)}
  g.world()
 }
 const hood=(g,x,z,y,fx,fz)=>{const l=Math.hypot(fx,fz);g.frame(x,z,-fz/l,fx/l,fx/l,fz/l);g.box(-1.1,1.1,y-1.7,y+1,-1.7,1.4,CONC,0,'');g.box(-.85,.85,y-1.2,y+.75,1.4,1.43,DARK);g.world()};
 function* franklin(g,b,t){
  const low={bench:true,con:CONC,aisle:9.2,drop:1.7,front:.9,under:0,skirt:8,skirtCol:0x9a6050,skirtKind:S.brick,ends:false,open:'front',seat:BENCH};
  yield* K.tier(g,t,LN,{...low,rows:16,seat:(s,r)=>s>.28&&s<.72?NAVY:BENCH,open:'both'});
  yield* K.tier(g,t,LE,{...low,rows:18});yield* K.tier(g,t,LS,{...low,rows:18,seat:(s,r)=>s>.3&&s<.72?RED:BENCH});
  const high={bench:true,con:CONC,aisle:9.2,front:.85,drop:1.1,ends:false,seat:BENCH,rail:1.05};
  yield* K.tier(g,t,UN,{...high,rows:21});yield* K.tier(g,t,UE,{...high,rows:23});yield* K.tier(g,t,US,{...high,rows:23});
  // the outer wall and what closes it off
  for(let i=1;i<OUT.length;i++){const [a,ya]=OUT[i-1],[c,yc]=OUT[i],m=[(a[0]+c[0])/2,(a[1]+c[1])/2],to=[2*m[0]-CENTRE[0],2*m[1]-CENTRE[1]];
   if(i-1===GATE){ // over the tunnel only
    const w=K.along(g,a,c,to);g.face(0,w,16.4,ya,0,BRICK,S.brick);g.poly([[0,16.4,-.45],[w,16.4,-.45],[w,ya,-.45],[0,ya,-.45]],[0,0,-1],BRICK,S.brick);g.box(-.2,w+.2,16,16.6,-.5,.3,LIME,0,'');g.box(-.1,w+.1,ya-.5,ya,-.6,.3,LIME,0,'');g.box(0,w,21.2,21.75,0,.3,LIME);g.world();continue}
   arcade(g,a,c,ya,yc,to);K.solid(t,a,c,0,yc,.3);yield}
  // tunnel walls, from the gate in the corner to the track
  for(const [a,c] of [[OUT[15][0],[-2220.6,339]],[OUT[16][0],[-2227.2,348.4]]]){for(const s of [-1,1]){const w=K.along(g,a,c,s>0?[a[0]+30,a[1]]:[a[0]-30,a[1]]);const h=[17,14.2],far=Math.hypot(g.f[0]-a[0],g.f[1]-a[1])>.1;g.poly([[0,10.8,.1],[w,10.8,.1],[w,far?h[0]:h[1],.1],[0,far?h[1]:h[0],.1]],[0,0,1],0x9a6050,S.brick)}g.world();K.solid(t,a,c,8,18,.15)}
  // ends of the stands at 33rd Street
  for(const [d,u0,u1] of [[1,.4,5.9],[-1,1.6,5.2]]){const X=v=>d>0?v:146.1-v,far=d>0?17:20.7,fr=d>0?22.9:24.7,e=(u,s)=>{const P=[[L(u,X(0)),10.8,d>0?36.4:35.9],[L(u,X(far)),10.8,26.7]],R=[[L(u1,X(far-.1)),10.8,17.4],[L(u1,X(fr)),10.8,14.1]],dir=[-A*s,0,-Q*s];for(const [p,q] of [P,R])g.poly([[p[0][0],p[1],p[0][1]],[q[0][0],q[1],q[0][1]],[q[0][0],q[2],q[0][1]],[p[0][0],p[2],p[0][1]]],dir,BRICK,S.brick,[[0,p[1]],[far,q[1]],[far,q[2]],[0,p[2]]])};
   e(u0,1);e(u0+.4,-1);const a=L(u0,X(0)),c=L(u0,X(far));K.solid(t,a,c,8,37,.2);K.solid(t,c,L(u1,X(far)),8,26,.2);K.solid(t,L(u1,X(far)),L(u1,X(fr)),8,15,.15);
   g.poly([[c[0],10.8,c[1]],[...L(u1,X(far))].reduce((r,v,i)=>i?[...r,10.8,v]:[v],[]),[...L(u1,X(far))].reduce((r,v,i)=>i?[...r,17.4,v]:[v],[]),[c[0],17.4,c[1]]],[-Q*d,0,A*d],BRICK,S.brick);
   const w=K.along(g,a,c,L(-20,X(8)));for(const f of [.27,.66]){arch(g,w*f,3.6,12.2,19.4,{bars:1,col:0xa9634e});arch(g,w*f,3,22,Math.min(28,lerp(35,26,f)-3),{col:0xa9634e,fill:0x2a2727})}g.box(0,w,21,21.5,0,.25,LIME);g.world();yield}
  // steps from the track to the first row, and the wall between them
  const wallTo=(a,c)=>K.solid(t,a,c,GY-1,14.15,.1);
  const line=(P,Q2,at)=>{const l=Math.hypot(Q2[0]-P[0],Q2[1]-P[1]),v=[(Q2[0]-P[0])/l,(Q2[1]-P[1])/l];let n=[-v[1],v[0]];if((CENTRE[0]-P[0])*n[0]+(CENTRE[1]-P[1])*n[1]<0)n=[-n[0],-n[1]];const q=(s,o)=>[P[0]+v[0]*s+n[0]*o,P[1]+v[1]*s+n[1]*o];let from=0;
   for(const f of at){const s=f*l;wallTo(q(from,0),q(s-.8,0));K.ramp(g,t,[q(s-.8,2.3),q(s+.8,2.3)],GY+.05,[q(s-.8,0),q(s+.8,0)],13.2,{steps:true,col:0xc3bdaf,sides:.95});from=s+.8}wallTo(q(from,0),q(l,0))};
  const fr=s=>[s[0],s[1]];line(fr(LN[0]),fr(LN[1]),[.08,.3,.52,.74,.93]);line(fr(LS[0]),fr(LS[1]),[.07,.26,.48,.7,.92]);for(let i=1;i<LE.length;i++)line(fr(LE[i-1]),fr(LE[i]),i===3||i===5?[.5]:[]);
  yield;
  // stair behind the north stand to the upper deck; its last step is the deck itself
  {const a=L(30,10),c=L(34,10);const bl=LN[0],be=LN[1];K.solid(t,[bl[3],bl[4]],a,18,20.3);K.solid(t,c,[be[3],be[4]],18,20.3);K.slab(g,t,[L(29,10),L(34.2,10),L(34.2,7.9),L(29,7.9)],19.1,CONC,{thick:.3});K.solid(t,L(29,10),L(29,7.9),18,20.3);K.solid(t,L(29,7.9),L(34.2,7.9),18,20.3);
   K.ramp(g,t,[L(34.2,7.9),L(34.2,9.9)],19.1,[L(53,7.9),L(53,9.9)],up(8.9),{steps:true,col:CONC,sides:1})}
  // vomitories, where the survey has them
  for(let k=0;k<13;k++){for(const [d,n] of [[10.4,1],[133.8,-1]]){const u=10.4+k*12.25;if(d<20&&u>50&&u<56)continue;const y=d<20?up(d):25.8+(d-125.4)*.45;hood(g,...L(u,d),y,-Q*n,A*n)}}
  for(const [x,z] of [[-2146,283.5],[-2149,299],[-2156,312],[-2165,326],[-2174.5,337],[-2187,347.5],[-2200.5,355],[-2215.5,360]]){let best=1e9,y=32;for(let i=1;i<UE.length;i++){const s=UE[i],F=Math.hypot(x-s[0],z-s[1]),B=Math.hypot(x-s[3],z-s[4]);if(F+B<best){best=F+B;y=lerp(s[2],s[5],F/(F+B))}}hood(g,x,z,y,-2200-x,285-z)}
  yield;
  // columns under the upper deck
  const col=(p,y0,y1)=>{g.box(p[0]-.22,p[0]+.22,y0,y1,p[1]-.22,p[1]+.22,0x6d7a80,0,'tu');K.solid(t,[p[0]-.2,p[1]],[p[0]+.2,p[1]],y0,y0+3,.2)};
  for(let u=9;u<160;u+=9.4){col(L(u,14.6),16.6,26.8);col(L(u,128.4),15.6,26.6)}
  for(let i=1;i<UE.length;i++)for(const f of [.25,.75]){const a=UE[i-1],c=UE[i],m=k=>lerp(lerp(a[k],a[k+3],.14),lerp(c[k],c[k+3],.14),f);if(Math.hypot(a[0]-c[0],a[1]-c[1])>5)col([m(0),m(1)],18,27.6)}
  // press box on the north rim, the raised camera deck along its front, stair heads round the rim
  g.frame(...O,A,Q,-Q,A);
  g.box(57,125,32,40.3,-.3,6.2,0xd7d5cc,S.metal,'');g.face(57.5,124.5,34.9,37.6,6.25,0x9aa3a8,S.ribbon,[[0,0],[34,0],[34,1],[0,1]]);g.face(57.5,124.5,37.9,39.7,6.25,0x9aa3a8,S.ribbon,[[0,0],[34,0],[34,1],[0,1]]);
  g.box(56.7,125.3,40.3,40.6,-.6,6.9,0xb9b8b1,0,'');g.box(68,98,40.6,42.2,4.2,6.4,0xc7c6bf,S.metal,'');
  g.poly([[57,34.5,-.33],[125,34.5,-.33],[125,39.5,-.33],[57,39.5,-.33]],[0,0,-1],0xb2b4b0,S.ribbon,[[0,0],[20,0],[20,2],[0,2]]);
  for(const [u,d,w,y] of [[40,2.2,4,38.6],[133,2.2,4.2,38.6],[41.5,143.6,3.4,39.6],[86,143.6,3.4,39.6],[132,143.6,3.4,39.6]])g.box(u-w,u+w,33,y,d-2,d+2,0xcfcbc0,S.metal,'');
  // floodlights: along the press box and the south stair heads
  for(const u of [72,82,92])K.lamps(g,u-2.4,u+2.4,42.3,44,6.4,2,6);
  g.frame(...L(0,146.1),-A,-Q,Q,-A);for(const u of [-41.5,-86,-132]){g.box(u-.15,u+.15,39.6,42,2.2,2.5,0x6d7276,0,'');K.lamps(g,u-3,u+3,41,43.4,3,3,7)}
  g.world();g.box(-2163.8,-2159.6,36,40.9,335.8,340,0xcfcbc0,S.metal,'');
  yield;
  // goalposts
  g.frame(...O,A,Q,-Q,A);const G=GY+.05,Yc=0xf0c51e;
  for(const [u,s] of [[33.2,-1],[142.9,1]]){const v=u+s*.2,k=v+s*1.6;g.bar([k,G,MID],[k,G+2.3,MID],.12,Yc);g.bar([k,G+2.3,MID],[v,G+3.05,MID],.1,Yc);g.bar([v,G+3.05,MID-2.82],[v,G+3.05,MID+2.82],.08,Yc);for(const e of [-2.82,2.82])g.bar([v,G+3.05,MID+e],[v,G+12.2,MID+e],.06,Yc);g.box(k-.35,k+.35,G,G+1.9,MID-.35,MID+.35,0x24407a,0,'u')}
  // team benches
  for(const d of [MID-28.4,MID+28.4])for(let u=72;u<104;u+=6)g.box(u,u+4.6,G+.4,G+.48,d-.2,d+.2,0xb9bcbd,0,'');
  // west gates: brick walls between the stands and the college buildings
  g.world();
  for(const [a,c] of [[[-2271.4,165.6],[-2280,176]],[[-2345,243.4],[-2334.7,235.7]]]){
   const l=Math.hypot(c[0]-a[0],c[1]-a[1]),at=s=>[a[0]+(c[0]-a[0])*s/l,a[1]+(c[1]-a[1])*s/l],g0=l/2-2,g1=l/2+2;
   for(const [p,q] of [[0,g0],[g1,l]])K.solid(t,at(p),at(q),8,16,.25);
   for(const s of [-1,1]){K.along(g,a,c,[a[0]+(c[1]-a[1])*s*9,a[1]-(c[0]-a[0])*s*9]);for(const [p,q] of [[0,g0],[g1,l]])g.box(p,q,10.6,15.4,0,.25,BRICK,S.brick);for(const u of [g0,g1])g.box(u-.45,u+.45,10.6,16.2,0,.5,BRICK,S.brick);g.box(g0-.5,g1+.5,16.2,17.4,0,.4,LIME,0,'');g.box(0,g0-.4,15.4,15.7,0,.35,LIME,0,'');g.box(g1+.4,l,15.4,15.7,0,.35,LIME,0,'')}
   g.world();
   if(t){const m=at(l/2);let n=[(c[1]-a[1])/l,-(c[0]-a[0])/l];if((m[0]-CENTRE[0])*n[0]+(m[1]-CENTRE[1])*n[1]<0)n=[-n[0],-n[1]];K.board(t,[m[0]+n[0]*.44,16.35,m[1]+n[1]*.44],n,4.4,.9,K.text('FRANKLIN FIELD',{bg:'#cfc7b4',ink:'#3a332b'}),{px:48,glow:.05})}
  }
  if(!t)return;
  K.field(t,FIELD,GY,paint,13);
  // scoreboard on the front of the upper deck at the river end
  {const p=[-2167.5,315],n=[-.79,-.61];g.frame(p[0],p[1],-n[1],n[0],n[0],n[1])}
  g.box(-8.3,8.3,22.6,27.9,-.9,-.05,0x1b1d22,0,'');g.world();
  K.board(t,[-2167.5,22.8,315],[-.79,-.61],16.2,4.9,(c,w,h)=>{c.fillStyle='#0b0d12';c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';const T_=(s,x,y,z,k)=>{c.fillStyle=k;c.font=`700 ${z*h}px "Barlow Condensed",Arial,sans-serif`;c.fillText(s,x*w,y*h)};T_('FRANKLIN FIELD',.5,.13,.17,'#ffffff');T_('PENN',.2,.4,.2,'#f2c94c');T_('VISITOR',.8,.4,.2,'#f2c94c');T_('21',.2,.72,.36,'#ff5a3c');T_('14',.8,.72,.36,'#ff5a3c');T_('8:42',.5,.55,.32,'#ffffff');T_('QTR 3',.5,.84,.16,'#9fd0ff')},{glow:.8,px:40});
  // the name over the corner gate
  K.board(t,[-2226.4,16.7,365.3],[-.1,1],3.6,.7,K.text('GATE',{bg:'#8f5140',ink:'#efe8d8'}),{glow:.1})
 }
 K.add({id:'franklinField',name:'Franklin Field',fid:6688,open:true,model:franklin,start:[...L(88,MID+20),.75,GY+.06,.12],
  area:[L(-2,-1),L(171,-1),[-2132,280],[-2136,312],[-2160,346],[-2184,364],[-2216,374],[-2238,375],L(-2,148),L(-2,121),L(-2,24)],level:[{ring:GROUND,y:GY}]});

 /* ================= the Palestra =================
    u along the hall from the west front, v from its north wall. The roof goes up in
    flat steps: 26.2, 31.1, 33.5 m on the map's datum, the porches 18.4. */
 const PO=[-2167.3,75.9],PA=.987,PQ=.1615;
 function* palestra(g,b,t){
  const F=()=>g.frame(...PO,PA,PQ,-PQ,PA),bot=Math.min(b.bottom,9),R=0x8d8b85,W=1.2,E=71.3;
  const side=(u0,v0,u1,v1,nu,nv)=>{const P=(u,v)=>[PO[0]+u*PA-v*PQ,PO[1]+u*PQ+v*PA],a=P(u0,v0),c=P(u1,v1);return K.along(g,a,c,P(u0+nu*9,v0+nv*9))};
  // stepped section: [from v, to v, roof]
  const steps=[[2.6,9.6,26.2],[11,20.6,31.1],[20.6,38.3,33.5],[38.3,48.4,31.1],[50.4,56.2,26.2]];
  F();for(const [a,c,y] of steps)g.poly([[W,y,a],[E,y,a],[E,y,c],[W,y,c]],[0,1,0],R);
  g.poly([[W,26.2,9.6],[E,26.2,9.6],[E,31.1,11],[W,31.1,11]],[0,1.4,-4.9],0x66727a,S.metal);g.poly([[W,31.1,48.4],[E,31.1,48.4],[E,26.2,50.4],[W,26.2,50.4]],[0,2,4.9],0x66727a,S.metal);
  g.poly([[W,31.1,20.6],[E,31.1,20.6],[E,33.5,20.6],[W,33.5,20.6]],[0,0,-1],0x9fb0b4,S.panes,[[0,0],[30,0],[30,1],[0,1]]);g.poly([[W,31.1,38.3],[E,31.1,38.3],[E,33.5,38.3],[W,33.5,38.3]],[0,0,1],0x9fb0b4,S.panes,[[0,0],[30,0],[30,1],[0,1]]);
  yield;
  // north and south walls
  for(const [v,n] of [[2.6,-1],[56.2,1]]){
   const w=side(W,v,E,v,0,n);g.face(0,w,bot,26.4,0,BRICK,S.brick);g.box(0,w,26.3,27,-.4,.3,LIME,0,'');g.box(0,w,23.9,24.4,0,.25,LIME,0,'b');
   const m=10,p=w/m;for(let i=0;i<m;i++){if(n<0||i<2||i>7)arch(g,(i+.5)*p,3.4,n<0?16.4:19.8,23.2,{fill:0x2b3a44,kind:S.glass,seed:hash2(i,3),col:LIME,k:.3,bars:0});if(!g.lod&&n<0){g.box(i*p-.45,i*p+.45,bot,23.9,0,.3,BRICK,S.brick);for(const q of [-.55,.55])g.box((i+.5)*p+q-.05,(i+.5)*p+q+.05,16.4,22.6,.03,.1,LIME);for(const y of [18,19.6,21.2])g.box((i+.5)*p-1.7,(i+.5)*p+1.7,y,y+.1,.03,.1,LIME)}}
   yield}
  F();g.box(W,E,bot,15.4,0,2.6,BRICK,S.brick,'b');g.box(W-.1,E+.1,15.3,15.6,-.2,2.7,LIME,0,'');
  // gable ends: the parapet follows the steps of the roof
  for(const [u,n] of [[W,-1],[E,1]]){
   const w=side(u,2.6,u,56.2,n,0),X=v=>n<0?v-2.6:56.2-v,fr=g.f,x0=Math.hypot(fr[0]-(PO[0]+u*PA-2.6*PQ),fr[1]-(PO[1]+u*PQ+2.6*PA))<.1,U=v=>x0?v-2.6:56.2-v;
   for(const [a,c,y] of [[2.6,10.2,27],[10.2,20.4,31.9],[20.4,38.5,34.2],[38.5,49.6,31.9],[49.6,56.2,27]]){const p=Math.min(U(a),U(c)),q=Math.max(U(a),U(c));g.face(p,q,bot,y,0,BRICK,S.brick);g.poly([[p,20,-.5],[q,20,-.5],[q,y,-.5],[p,y,-.5]],[0,0,-1],BRICK,S.brick);g.box(p-.1,q+.1,y,y+.35,-.7,.35,LIME,0,'');for(const e of [p,q])g.box(e-.25,e+.25,y-5,y,-.5,.1,BRICK,S.brick,'')}
   const c=U(29.45);for(const [o,k,y1] of [[-13.2,3.4,27.6],[-7.2,4.2,30],[0,5.2,31.4],[7.2,4.2,30],[13.2,3.4,27.6]]){arch(g,c+o,k,20.4,y1,{fill:0x2b3a44,kind:S.glass,seed:hash2(o+20|0,n+3),col:LIME,k:.42,t:.26});if(!g.lod){for(let i=1;i<4;i++)g.box(c+o-k/2+k*i/4-.05,c+o-k/2+k*i/4+.05,20.4,y1-k/2+k*.38,.03,.12,LIME);for(let y=22;y<y1-k/2;y+=1.6)g.box(c+o-k/2,c+o+k/2,y,y+.1,.03,.12,LIME)}g.box(c+o-k/2-.6,c+o+k/2+.6,19.9,20.4,0,.35,LIME)}
   g.box(U(29.45)-26.8,U(29.45)+26.8,19.2,19.6,0,.2,LIME);yield;
   // the low entrance hall in front
   const v0=10.8,v1=45.8,u1=u+n*6.9;F();g.box(Math.min(u,u1),Math.max(u,u1),18.3,18.45,v0,v1,R,0,'u');
   for(const v of [v0,v1]){const k=side(u,v,u1,v,0,v===v0?-1:1);g.face(0,k,bot,18.9,0,BRICK,S.brick);g.box(-.1,k+.1,18.7,19.1,-.4,.3,LIME,0,'')}
   const k=side(u1,v0,u1,v1,n,0);g.face(0,k,bot,18.9,0,BRICK,S.brick);g.box(-.3,k+.3,18.7,19.15,-.5,.35,LIME,0,'');g.box(0,k,17.7,18,0,.2,LIME,0,'b');g.box(0,k,bot,12.9,0,.2,LIME,S.stone);
   const m=7,p=k/m;for(let i=0;i<m;i++){const door=i>0&&i<6&&i%1===0;arch(g,(i+.5)*p,2.7,door?12.4:13.6,17.1,{fill:door?0x3a2a22:0x2b3a44,kind:door?0:S.glass,col:LIME,k:.34,t:.24});if(door&&!g.lod){g.box((i+.5)*p-1.35,(i+.5)*p+1.35,15,15.2,.03,.2,LIME);g.box((i+.5)*p-.04,(i+.5)*p+.04,12.4,15,.03,.12,0x1e1613);for(const q of [-.65,.65])g.box((i+.5)*p+q-.42,(i+.5)*p+q+.42,13.4,14.7,.03,.07,0x54707e,S.glass)}}
   if(!g.lod)for(let i=0;i<=m;i++){const q=clamp(i*p,.35,k-.35);g.box(q-.32,q+.32,bot,17.7,0,.3,BRICK,S.brick);g.box(q-.4,q+.4,17.3,17.7,0,.38,LIME)}
   g.box(k/2-2.6*p,k/2+2.6*p,bot,12.42,0,1.2,0xb9b3a5,S.stone);
   if(t&&n<0){const q=g.at(k/2,.42);K.board(t,[q[0],19.2,q[1]],[g.f[4],g.f[5]],13,1.5,K.text('THE PALESTRA',{bg:'#cfc7b4',ink:'#3a332b'}),{px:48,glow:.08})}
   if(n<0){g.box(k/2-7,k/2+7,19.1,20.9,-.3,.36,LIME,0,'')}
   g.world();yield
  }
 }
 K.add({id:'palestra',name:'The Palestra',fid:326066,model:palestra,area:[[-2182,74],[-2091,88],[-2099,146],[-2178,133]],start:[-2196,107,-1.72,undefined,.12]});
})();
