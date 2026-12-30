/* Street entrances of the underground stations, each kind after photographs of
   the real ones (docs/rail.md says which):
   suburban  granite posts, steel rails, fan-pattern walls, the Pennsylvania
             Railroad slab across the back and SEPTA's green lens on a pole
   iron      Broad Street's black cast-iron balustrade with its SUBWAY panel
   arch      the black name board on two posts over the outer stations' stairs
   teal      Race-Vine's glass house with a steep blue-green glass roof
   canopy    33rd Street's white arched roof on blue posts
   pcc       37th Street's green and cream trolley car, over the first stair
   juniper   the green steel shelter with the curved roof at Juniper Street
   fascia    the flat concrete roofs with an orange band at Oregon and Pattison
   stations.js cuts the hole, lays the steps and stops you at the sides. */
const Entrances=(()=>{
 const {tex,words,shadeOf}=Tilework,T=T3,KIND={
  'R|Suburban Station':'suburban',
  'S|Race-Vine':'teal','S|Oregon':'fascia','S|NRG Station':'fascia',
  'T|33rd St':'canopy','T|37th-Spruce':'pcc','T|13th St':'juniper','T|15th St/City Hall':'juniper',
  'S|Erie':'arch','S|Hunting Park':'arch','S|Wyoming':'arch','S|Logan':'arch',
 };
 for(const n of['Snyder','Tasker-Morris','Ellsworth-Federal','Lombard-South','Walnut-Locust','Broad-Spring Garden','Fairmount','Broad-Girard','Susquehanna-Dauphin','North Philadelphia','Broad-Allegheny'])KIND['S|'+n]='iron';
 const of=st=>KIND[st.m+'|'+st.n];
 const SERIF='Georgia, "Times New Roman", serif',SANS='"Helvetica Neue", Arial, sans-serif';
 const fans=()=>tex('ent|fans',512,512,g=>{
  // Overlapping scallops, each with ribs that open out like a fan.
  g.fillStyle='#17161a';g.fillRect(0,0,512,512);
  for(let row=-1;row<6;row++)for(let c=-1;c<4;c++){
   const x=c*170.67+(row%2?85.33:0),y=512-row*102.4,R=100;g.fillStyle='#17161a';g.beginPath();g.moveTo(x,y);g.arc(x,y-46,R*.86,Math.PI,0);g.lineTo(x,y+52);g.fill();
   g.fillStyle='#d3c79a';for(let k=-3;k<=3;k++){const a=k*.26;g.save();g.translate(x,y+46);g.rotate(a);g.beginPath();g.moveTo(-2.5,-6);g.quadraticCurveTo(-13,-R*.95,0,-R*(1.42-.05*Math.abs(k)));g.quadraticCurveTo(13,-R*.95,2.5,-6);g.fill();g.restore()}
  }
 });
 const slab=()=>tex('ent|slab',1024,320,g=>{
  const v=g.createLinearGradient(0,0,0,320);v.addColorStop(0,'#aeb1af');v.addColorStop(.5,'#979a98');v.addColorStop(1,'#a6a9a7');g.fillStyle=v;g.fillRect(0,0,1024,320);
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=6;g.strokeRect(12,12,1000,296);
  for(const [t,y] of[['PENNSYLVANIA RAILROAD',118],['SUBURBAN STATION',216]]){words(g,t,514,y+3,880,74,'rgba(255,255,255,.55)',SANS);words(g,t,512,y,880,74,'#6a6d6c',SANS)}
 });
 const over=()=>tex('ent|over',1024,200,g=>{
  g.fillStyle='#3f6f8f';g.fillRect(0,0,1024,128);g.fillStyle='#e9eef0';g.fillRect(0,128,1024,72);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.font=`700 58px ${SANS}`;g.fillText('Regional Rail Lines',150,48);g.font=`500 30px ${SANS}`;g.fillText('Suburban Station',150,98);
  g.strokeStyle='#fff';g.lineWidth=7;g.strokeRect(40,26,56,66);g.fillRect(52,42,32,20);
  g.fillStyle='#2b3238';g.font=`600 28px ${SANS}`;g.fillText('Concourse access to',30,164);
  for(const [t,c,x] of[['Market–Frankford Line','#1f63b5',330],['Broad Street Line','#e2612a',620],['Trolley Lines','#3f8f3a',860]]){g.fillStyle=c;g.fillRect(x,138,t.length*13.5+10,50);g.fillStyle='#fff';g.font=`600 25px ${SANS}`;g.fillText(t,x+8,164)}
 });
 const blade=(t,bg)=>tex('ent|blade'+t,128,900,g=>{g.fillStyle=bg;g.fillRect(0,0,128,900);g.save();g.translate(64,450);g.rotate(-Math.PI/2);words(g,t,0,4,820,74,'#fff',SANS);g.restore()});
 const board=(t,sub,bg,ink,w=1024,h=256)=>tex('ent|'+[t,sub,bg,w,h],w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);words(g,t,w/2,sub?h*.36:h*.54,w*.88,h*(sub?.44:.52),ink,SANS);if(sub)words(g,sub,w/2,h*.76,w*.84,h*.22,ink,SANS)});
 const lens=()=>tex('ent|lens',256,256,g=>{const r=g.createRadialGradient(128,128,20,128,128,128);r.addColorStop(0,'#a4ec5a');r.addColorStop(1,'#3f9a1c');g.fillStyle=r;g.fillRect(0,0,256,256);g.fillStyle='#fff';g.beginPath();g.moveTo(176,66);g.bezierCurveTo(90,60,70,120,118,130);g.lineTo(150,138);g.bezierCurveTo(160,146,150,158,130,156);g.lineTo(82,154);g.lineTo(82,190);g.bezierCurveTo(170,200,198,136,150,120);g.lineTo(118,110);g.bezierCurveTo(104,100,120,92,140,94);g.lineTo(176,96);g.fill()});
 // A flat picture from corner a, w along (tx,tz), h up; seen from both sides the right way round.
 function sheet(skin,mat,a,b,h,k=1,both=true){
  const n=[-(b[2]-a[2]),0,b[0]-a[0]],l=Math.hypot(n[0],n[2])||1,o=.012/l,P=(q,y,s)=>[q[0]+n[0]*o*s,q[1]+y,q[2]+n[2]*o*s];
  skin.quad(mat,[P(a,0,1),P(b,0,1),P(b,h,1),P(a,h,1)],[[0,0],[1,0],[1,1],[0,1]],k);
  if(both)skin.quad(mat,[P(b,0,-1),P(a,0,-1),P(a,h,-1),P(b,h,-1)],[[0,0],[1,0],[1,1],[0,1]],k)
 }
 function totem(up,skin,b,ry,text,bg){
  const [x,y,z]=b,dark='#20332c',u=[Math.cos(ry),-Math.sin(ry)];
  up.cyl(x,y,z,.075,3.75,dark);up.cyl(x,y,z,.13,.25,dark);
  for(const s of[1,-1]){const c=[x+Math.sin(ry)*.13*s,y+3.62,z+Math.cos(ry)*.13*s],n=20;for(let i=0;i<n;i++){const a=i/n*TAU,e=(i+1)/n*TAU,q=t=>[c[0]+u[0]*Math.cos(t)*.36*s,c[1]+Math.sin(t)*.36,c[2]+u[1]*Math.cos(t)*.36*s],w=t=>[.5+.5*Math.cos(t),.5+.5*Math.sin(t)];skin.tri(lens(),[c,q(a),q(e)],[[.5,.5],w(a),w(e)],1.05)}}
  for(let i=0;i<20;i++){const a=i/20*TAU,e=(i+1)/20*TAU,q=(t,s)=>[x+u[0]*Math.cos(t)*.38+Math.sin(ry)*.13*s,y+3.62+Math.sin(t)*.38,z+u[1]*Math.cos(t)*.38+Math.cos(ry)*.13*s];up.quad(q(a,-1),q(e,-1),q(e,1),q(a,1),'#2f6f1c')}
  const A=[x+u[0]*.12,y+1.75,z+u[1]*.12],B=[x+u[0]*.36,y+1.75,z+u[1]*.36];sheet(skin,blade(text,bg),A,B,1.42)
 }
 /** Everything above the sidewalk and the walls of the shaft. */
 function draw(kind,o){
  const {st,q,p,ground,up,g,skin,ry,name}=o,hw=q.hw,L=q.l,G0=ground(0),G1=ground(L),n=6;
  const wall=(mat,scale,top)=>{for(const v of[-hw,hw])for(let i=0;i<n;i++){const s=L*i/n,t=L*(i+1)/n,a=lerp(q.y0,q.y1,i/n)-.25,b=lerp(q.y0,q.y1,(i+1)/n)-.25,A=ground(s)+top,B=ground(t)+top,U=x=>(v<0?x:-x)/scale;skin.quad(mat,[p(s,v,a),p(t,v,b),p(t,v,B),p(s,v,A)],[[U(s),(a-q.y0)/scale],[U(t),(b-q.y0)/scale],[U(t),(B-q.y0)/scale],[U(s),(A-q.y0)/scale]],lerp(.7,.96,i/n))}};
  const cube=(s,v,y,w,h,d,c)=>{const a=p(s,v,y);up.bx(a[0],y,a[2],w,h,d,c,{ry})};
  if(kind==='suburban'){
   const stone='#7d6a58',steel='#b4babb',e=hw+.24;wall(fans(),2.3,.9);
   for(const v of[-1,1]){
    for(let i=0;i<n;i++){
     const s=L*i/n,t=L*(i+1)/n,A=ground(s),B=ground(t),out=v*(hw+.34),inn=v*(hw+.01);
     up.quad(p(s,out,A-.5),p(t,out,B-.5),p(t,out,B+.2),p(s,out,A+.2),stone);up.quad(p(t,out,B-.5),p(s,out,A-.5),p(s,out,A+.2),p(t,out,B+.2),stone);
     // Steel bars outside, a broad steel rail on top, light tucked under it.
     for(let j=0;j<5;j++){const f=s+(t-s)*(j+.5)/5,a=p(f,v*(hw+.3),0);up.bx(a[0],lerp(A,B,(j+.5)/5)+.2,a[2],.03,.72,.05,steel,{ry})}
     for(const [c,d,y0,y1] of[[inn,out,.9,.9],[inn,out,1.0,1.0]])up.quad(p(s,c,A+y0),p(t,c,B+y1),p(t,d,B+y1),p(s,d,A+y0),steel),up.quad(p(s,d,A+y0),p(t,d,B+y1),p(t,c,B+y1),p(s,c,A+y0),steel);
     for(const c of[inn,out])up.quad(p(s,c,A+.9),p(t,c,B+.9),p(t,c,B+1),p(s,c,A+1),steel),up.quad(p(t,c,B+.9),p(s,c,A+.9),p(s,c,A+1),p(t,c,B+1),steel);
     g.quad(p(s,v*(hw-.02),A+.8),p(t,v*(hw-.02),B+.8),p(t,v*(hw-.05),B+.87),p(s,v*(hw-.05),A+.87),'#fff1c4')
    }
    for(const s of[-.12,L*.62,L+.1]){const y=ground(clamp(s,0,L));cube(s,v*e,y-.4,.46,1.56,.46,stone);cube(s,v*e,y+1.16,.4,.05,.4,'#8d7a67')}
   }
   cube(-.12,0,G0-.3,.34,.5,2*hw+.1,stone);sheet(skin,slab(),p(-.14,-hw,G0+.24),p(-.14,hw,G0+.24),.78);cube(-.12,0,G0+1.02,.3,.1,2*hw+.1,steel);
   const w=Math.min(hw*.96,1.7),y=Math.min(G0-.75,q.y0+2.75);sheet(skin,over(),p(.06,w,y),p(.06,-w,y),w*.4,1,false);
   const b=p(L+.35,hw+.62,0);totem(up,skin,[b[0],G1,b[2]],ry+Math.PI/2,'Regional Rail Lines','#4b6673');return true
  }
  const iron='#25282c';
  const balusters=(s0,s1,v0,v1,c,h=1,gap=.14)=>{
   const l=Math.hypot(s1-s0,v1-v0),m=Math.max(1,Math.round(l/gap)),P=f=>{const s=lerp(s0,s1,f),a=p(s,lerp(v0,v1,f),0);a[1]=ground(clamp(s,0,L))+.17;return a},r=Math.abs(v1-v0)>.1?ry+Math.PI/2:ry;
   for(let i=1;i<m;i++){const a=P(i/m);up.bx(a[0],a[1]+.12,a[2],.026,h-.2,.026,c,{ry:r})}
   for(const y of[.12,h-.12,h])up.rod(V3(...P(0)).add(V3(0,y,0)),V3(...P(1)).add(V3(0,y,0)),y===h?.045:.024,c)
  };
  if(kind==='iron'){
   const e=hw+.1;for(const v of[-e,e])balusters(-.1,L,v,v,iron);balusters(-.1,-.1,-e,e,iron);
   for(const s of[-.1,L+.02])for(const v of[-e,e]){const y=ground(clamp(s,0,L));cube(s,v,y,.34,1.24,.34,iron);cube(s,v,y+1.24,.42,.07,.42,iron);cube(s,v,y+1.31,.26,.1,.26,iron);const a=p(s,v,0);up.sph(a[0],y+1.46,a[2],.1,iron)}
   sheet(skin,board('SUBWAY','NORTH BOUND   ·   SOUTH BOUND','#25282c','#e9e6dc',1024,384),p(-.2,-hw*.8,G0+.36),p(-.2,hw*.8,G0+.36),hw*.6);
   const a=p(L+.02,e+.42,0);up.cyl(a[0],G1,a[2],.05,2.3,iron);up.box(a[0],G1+2.55,a[2],.26,.56,.26,'#d2452e',{ry,glow:.7});up.box(a[0],G1+2.86,a[2],.32,.06,.32,iron,{ry});return true
  }
  if(kind==='arch'){
   const e=hw+.1,stone='#b1ada2';for(const v of[-e,e]){balusters(-.1,L-.35,v,v,iron);cube(L-.1,v,G1-.2,.62,.78,.5,stone);const a=p(L-.1,v,0);up.cyl(a[0],G1+.55,a[2],.07,2.3,iron)}balusters(-.1,-.1,-e,e,iron);
   const b=p(L-.1,0,0);up.box(b[0],G1+2.98,b[2],.22,.62,2*e+.7,iron,{ry});const A=p(L+.02,e+.28,G1+2.7),B=p(L+.02,-e-.28,G1+2.7);sheet(skin,board('BROAD STREET SUBWAY','','#33363a','#f2f1ec',1280,240),A,B,.55,1,false);sheet(skin,board('BROAD STREET SUBWAY','','#33363a','#f2f1ec',1280,240),p(L-.22,-e-.28,G1+2.7),p(L-.22,e+.28,G1+2.7),.55,1,false);
   const m=L*.45,c=ground(m)+.42;for(const v of[-1,1]){const u=[p(m-.55,v*(e+.05),c),p(m+.55,v*(e+.05),c)];if(v>0)u.reverse();sheet(skin,board('SUBWAY','Northbound · Southbound','#4a2f2a','#f4f0e6',900,360),u[0],u[1],.44)}return true
  }
  if(kind==='teal'){
   const e=hw+.22,h=2.45,fr='#9aa09f',gl='#a9cdd0',top=G1+h,A=[[-.35,-e],[-.35,e],[L+.3,e],[L+.3,-e]];
   for(const v of[-e,e]){for(let i=0;i<=5;i++){const s=lerp(-.35,L+.3,i/5),y=ground(clamp(s,0,L));cube(s,v,y,.08,top-y,.08,fr);if(i<5){const t=lerp(-.35,L+.3,(i+1)/5),z=ground(clamp(t,0,L));for(const w of[[s,t,y,z],[t,s,z,y]])up.quad(p(w[0],v,w[2]+.35),p(w[1],v,w[3]+.35),p(w[1],v,top-.1),p(w[0],v,top-.1),gl)}}balusters(-.35,L+.3,v,v,fr,.95,.5)}
   for(const f of[0,1])up.quad(...(f?[-e,e,e,-e]:[e,-e,-e,e]).map((v,i)=>p(-.35,v,i<2?G0+.35:top-.1)),gl);
   const O=.35,R=A.map(([s,v])=>p(s+Math.sign(s-.5)*O,v+Math.sign(v)*O,top)),I=A.map(([s,v])=>p(clamp(s,1.05,L-1.05),v*.18,top+1.75));
   for(let i=0;i<4;i++){const j=(i+1)%4;up.quad(R[i],R[j],I[j],I[i],i%2?'#5fa3aa':'#6fb2b8');up.quad(R[j],R[i],I[i],I[j],'#5b9aa0');up.rod(V3(...R[i]),V3(...R[j]),.07,'#e6e9e8');up.rod(V3(...R[i]),V3(...I[i]),.05,'#e6e9e8');for(let k=1;k<5;k++)up.rod(V3(...R[i]).lerp(V3(...R[j]),k/5),V3(...I[i]).lerp(V3(...I[j]),k/5),.025,'#e6e9e8')}
   up.quad(I[3],I[2],I[1],I[0],'#e6e9e8');up.quad(I[0],I[1],I[2],I[3],'#e6e9e8');
   sheet(skin,board('Broad Street Line','','#e2612a','#fff',900,170),p(L+.33,e,top-.36),p(L+.33,-e,top-.36),.34,1,false);return true
  }
  // A curved roof across the stair: from s0 to s1, half width e, springing at y, rising by r.
  const vault=(s0,s1,e,y,r,top,under,k=10)=>{const H=f=>y+r*(1-f*f);for(let i=0;i<k;i++){const a=-1+2*i/k,b=-1+2*(i+1)/k,q=[p(s0,a*e,H(a)),p(s1,a*e,H(a)),p(s1,b*e,H(b)),p(s0,b*e,H(b))];up.quad(q[3],q[2],q[1],q[0],top);up.quad(...q.map(v=>[v[0],v[1]-.1,v[2]]),under);
    for(const [s,o] of[[s0,1],[s1,0]]){const A=p(s,a*e,H(a)),B=p(s,b*e,H(b)),c=[A[0],A[1]-.1,A[2]],d=[B[0],B[1]-.1,B[2]];up.quad(A,B,d,c,top);up.quad(B,A,c,d,top)}}};
  if(kind==='canopy'||kind==='juniper'){
   const drexel=kind==='canopy',e=hw+(drexel?.55:.3),y=Math.max(G0,G1)+2.55,fr=drexel?'#2b4f9e':'#1f4f4c',S=drexel?L*.35:-.2,E=L+(drexel?1.3:.5);
   for(const v of[-hw-.12,hw+.12])balusters(-.1,L,v,v,fr,1.02,drexel?.16:.13);balusters(-.1,-.1,-hw-.12,hw+.12,fr,1.02,.16);
   for(const v of[-1,1])for(const s of[S+.3,E-.35]){const b=ground(clamp(s,0,L));if(drexel){cube(s,v*e,b-.2,.62,1.25,.5,'#4d78a8');cube(s,v*e,b+1.05,.7,.1,.58,'#e8e6de')}cube(s,v*e,b,.13,y-b+.05,.13,fr)}
   vault(S,E,e+.35,y,drexel?.75:.5,drexel?'#e9eaea':'#24605a',drexel?'#f1f1ee':'#b9cfc8');
   for(const v of[-1,1]){const m=p((S+E)/2,v*e,0);up.bx(m[0],y-.08,m[2],E-S,.14,.12,fr,{ry})}
   const m=p(E-.3,0,0);up.bx(m[0],y-.36,m[2],.1,.44,2*e,fr,{ry});
   const mat=drexel?board('33rd Street Station','Trolleys to Center City','#22418f','#fff',1024,200):board(name.includes('13th')?'13th':'15th','','#1f4f4c','#e7f0ec',1024,200);sheet(skin,mat,p(E-.22,e*.92,y-.36),p(E-.22,-e*.92,y-.36),.42,1,false);
   if(!drexel){const a=p(L+.35,e+.45,0);totem(up,skin,[a[0],G1,a[2]],ry+Math.PI/2,'Trolley Lines','#3f8f3a')}return true
  }
  if(kind==='pcc'){
   const first=st.st.filter(v=>v.kind==='s').indexOf(q)===0;for(const v of[-hw-.12,hw+.12])balusters(-.1,L,v,v,'#22272b');balusters(-.1,-.1,-hw-.12,hw+.12,'#22272b');
   const a=p(L+.1,0,0),y=G1+2.35;
   if(!first){for(const v of[-hw-.12,hw+.12]){const c=p(L+.05,v,0);up.cyl(c[0],G1,c[2],.05,2.8,'#22272b')}sheet(skin,board('37th Street Station','Trolleys','#22418f','#fff',1024,240),p(L+.12,hw+.1,y),p(L+.12,-hw-.1,y),.44);return true}
   // The front of a streamlined trolley standing over the stair: green skirt, cream above, an open end with the station sign.
   const e=hw+.34,S=-.6,E=L+.7,gr='#1f7a3e',cr='#e9e0c0',top=Math.max(G0,G1)+2.75,sk=.95,skin2=(v,s0,s1,y0,y1,c)=>{for(const [i,j] of[[s0,s1],[s1,s0]])up.quad(p(i,v,y0(i)),p(j,v,y0(j)),p(j,v,y1(j)),p(i,v,y1(i)),c)},G=s=>ground(clamp(s,0,L));
   for(const v of[-e,e]){skin2(v,S,E,s=>G(s)-.2,s=>G(s)+sk,gr);skin2(v,S,E,s=>G(s)+sk,s=>G(s)+sk+.07,cr);skin2(v,S,E,()=>top-.55,()=>top,cr);
    for(let i=0,n=Math.round((E-S)/1.15);i<=n;i++){const s=lerp(S,E,i/n);cube(s,v,G(s)+sk,.13,top-.5-G(s)-sk,.09,i%4===3?gr:cr)}}
   for(const [y0,y1,c] of[[G0-.2,G0+sk,gr],[G0+sk,G0+sk+.35,cr],[top-.6,top,cr]])for(const [i,j] of[[-e,e],[e,-e]])up.quad(p(S,i,y0),p(S,j,y0),p(S,j,y1),p(S,i,y1),c);
   for(const v of[-.36,0,.36])cube(S,v*e*1.9,G0+sk+.3,.1,top-G0-sk-.8,.1,cr);
   vault(S-.25,E+.35,e+.06,top,.42,cr,'#d8caa0',12);
   const l=p(S-.03,0,G0+sk*.55),n=12,u=[Math.cos(ry),-Math.sin(ry)];up.sph(l[0]-u[0]*.02,l[1],l[2]-u[1]*.02,.13,'#fff6d8',{});
   sheet(skin,board('56    WOODLAND AVE','','#17181a','#f2efe2',1024,170),p(S-.04,-e*.7,top-.42),p(S-.04,e*.7,top-.42),.3);
   sheet(skin,board('37th Street Station','Trolleys Eastbound to Center City','#22418f','#fff',1024,240),p(E+.02,e*.8,top-.5),p(E+.02,-e*.8,top-.5),.44);return true
  }
  if(kind==='fascia'){
   const e=hw+1.1,top=Math.max(G0,G1)+2.75,S=-1.0,E=L+1.5,b='#b9b5aa';
   for(const s of[S+.3,(S+E)/2,E-.4])for(const v of[-e+.2,e-.2]){const y=ground(clamp(s,0,L));cube(s,v,y-.3,.42,top-y+.3,.42,b)}
   const m=p((S+E)/2,0,0);up.bx(m[0],top,m[2],E-S+.8,.34,2*e+.8,'#c9c5ba',{ry});up.bx(m[0],top+.34,m[2],E-S+.9,.5,2*e+.9,'#e2612a',{ry});up.bx(m[0],top+.84,m[2],E-S+.8,.3,2*e+.8,'#8f8b81',{ry});
   const mat=board('Broad Street Line','','#e2612a','#fff',1200,170);for(const v of[-1,1]){const y=top+.38,a=p((S+E)/2-1.6,v*(e+.46),y),c=p((S+E)/2+1.6,v*(e+.46),y);v<0?sheet(skin,mat,a,c,.43,1):sheet(skin,mat,c,a,.43,1)}
   sheet(skin,mat,p(E+.46,1.4,top+.38),p(E+.46,-1.4,top+.38),.4,1,false);
   for(const v of[-hw-.1,hw+.1])balusters(-.1,L,v,v,'#6e787d',1,.3);balusters(-.1,-.1,-hw-.1,hw+.1,'#6e787d',1,.3);return true
  }
 }
 const shafted=k=>k==='suburban';
 return {of,draw,shafted}
})();
