/* What the 52 open-air stations look like, station by station, written
   while looking at photos of the real ones (sources: SOURCES.md, "Outdoor
   stations"). No photo was found of Cheltenham or Airport Terminals C & D;
   those two follow their neighbors. Shapes and heights still come from map/rails.bin; js/stations.js
   draws the platforms and asks here for looks and for what stands around them.

   Keys on top of stationfacts.py: soffit, gable (canopy underside and ends),
   closed (panelled back wall under a canopy: low, high, frame), ribs (concrete
   T-beams), truss (red steel under a canopy), lamp shoe|bell|goose, track
   link|picket (fence between the tracks), piers (slab on stub piers), floor,
   bank, bankBase (retaining wall), shelter glass|green|gable, bench, bridge. */
const Outdoor=(()=>{
 const T=T3;
 const ASPHALT='#6a6862',CONC='#b3aea2',GREEN='#1f4d40',TEAL='#2c6257',RED='#9c3527',CREAM='#d9d0b4',SLATE='#666a70',BLACK='#25292c';
 // The restored Pennsylvania Railroad stations of the Chestnut Hill West line.
 const PRR={style:'victorian',post:GREEN,roof:SLATE,soffit:CREAM,gable:'#e4dfd0',floor:ASPHALT,track:'link',lamp:'shoe',bench:TEAL,fence:TEAL,shelter:'gable'};
 const REDWHITE={...PRR,post:RED,floor:CONC,closed:['#e6e1d4','#4a3a34',RED]};
 const RDG={style:'victorian',post:GREEN,roof:'#74777a',soffit:CREAM,gable:CREAM,floor:CONC,track:'link',lamp:'shoe',bench:TEAL,fence:TEAL,shelter:'gable'};
 const PLAIN={style:'plain',post:BLACK,roof:'#4b5254',soffit:'#8d8f8c',floor:ASPHALT,lamp:'shoe',bench:TEAL,fence:'#8f9698',shelter:'glass'};
 const NEC={...PLAIN,cross:1,fence:'#7f8688'};
 const HIGHLEVEL={style:'modern',post:GREEN,roof:'#5b6b66',soffit:'#8d9590',floor:'#c2beb3',piers:1,lamp:'shoe',bench:BLACK,fence:GREEN,shelter:'glass'};
 const AIR={style:'concrete',roof:'#b9b3a4',post:'#b5af9f',ribs:1,floor:'#aeaaa0',lamp:'shoe',bench:BLACK,fence:'#8a9195',shelter:'glass'};
 const LOOK={
  // Center City, the shared main line and the airport.
  'S|Fern Rock Transit Center':{style:'modern',post:'#737d80',roof:'#8e9698',soffit:'#6d5650',floor:CONC,piers:1,lamp:'shoe',bench:BLACK},
  'R|Fern Rock Transit Center':{style:'modern',post:'#7b868a',roof:'#6e2f28',soffit:'#7d4a42',floor:CONC,piers:1,lamp:'goose',bench:BLACK,fence:'#8f9a9d',bridge:{roof:'#6e2f28',frame:'#76858a',side:'#8d999c',s:104}},
  'R|Penn Medicine Station':{style:'modern',post:'#8e3029',roof:'#8d9092',soffit:'#cfcbc2',floor:'#b9b3a8',disc:'#a4574d',bench:'#8e3029',lamp:'shoe',fence:'#294a86',arch:1},
  'R|Gray 30th St Station':{floor:'#b1aea6',bench:BLACK,lamp:'shoe'},
  'R|Temple University':{style:'concrete',post:'#bdb7a8',roof:'#c0baab',truss:RED,soffit:'#8d3a30',floor:'#c0bbae',piers:1,lamp:'shoe',bench:BLACK,fence:BLACK},
  'R|North Broad':{...PLAIN,bench:TEAL,fence:BLACK,bank:'#b8aa8c'},
  'R|Wayne Junction':{style:'plain',post:'#4c4f4d',roof:'#565a59',soffit:'#6a5a4a',floor:'#b7b2a4',lamp:'shoe',bench:BLACK,fence:BLACK},
  'R|Melrose Park':{...HIGHLEVEL,lamp:'bell',shelter:'green'},
  'R|Eastwick':{...PLAIN,floor:'#7a6d5b',boards:1,cross:1,track:'link',fence:'#6d7376'},
  'R|Airport Terminals E & F':AIR,'R|Airport Terminals C & D':AIR,'R|Airport Terminal B':AIR,'R|Airport Terminal A':AIR,
  // Manayunk/Norristown.
  'R|Allegheny':{style:'plain',post:TEAL,roof:'#435552',soffit:'#8a6c4a',floor:ASPHALT,track:'link',lamp:'shoe',bench:TEAL,closed:['#a9a89f','#4b5653',TEAL]},
  'R|East Falls':{...PLAIN,post:TEAL,roof:'#5b615e',soffit:CREAM,floor:'#77675b',track:'link',closed:['#35604f','#8fa3a0',TEAL]},
  'R|Wissahickon':{...PLAIN,style:'victorian',post:GREEN,roof:'#4d5553',soffit:CREAM,floor:'#8f7f70',track:'link',bank:'#97917f',fence:BLACK},
  'R|Manayunk':{style:'victorian',post:'#24493f',roof:'#3d4a48',soffit:'#9a9788',floor:'#77777a',track:'picket',lamp:'shoe',bench:'#24493f',fence:BLACK,closed:['#6b3f33','#3a4448','#24493f']},
  'R|Ivy Ridge':{...PLAIN,post:GREEN,roof:'#3f5049',track:'link',shelter:'green'},
  // Chestnut Hill West.
  'R|North Philadelphia Septa':{...PLAIN,floor:'#8a857a',fence:BLACK,shelter:'glass'},
  'R|Queen Ln':{...REDWHITE,bridge:{roof:SLATE,frame:RED,side:'#e6e1d4'}},
  'R|Chelten Av':{style:'plain',post:GREEN,roof:'#24473c',soffit:CREAM,floor:CONC,lamp:'shoe',bench:GREEN,fence:GREEN,bank:'#d3c6a3',bankBase:'#24473c',bankCap:'#c3b793',shelter:'green'},
  'R|Tulpehocken':PRR,'R|Upsal':{...PRR,lamp:'bell',roofHut:'#a8473a'},'R|Carpenter':{...PRR,lamp:'bell',roofHut:'#b3493b',floor:CONC},
  'R|Richard Allen Ln':{...REDWHITE,fence:TEAL},'R|St. Martins':{...PRR,post:TEAL},
  'R|Highland':{...PRR,shelter:'glass',bank:'#8f8b80'},'R|Chestnut Hill West':{...PRR,floor:'#b9b3a6',roof:'#d5d3cb',track:'',gable:'#46564f',runs:[[60,108]]},
  // Chestnut Hill East.
  'R|Wister':{...RDG,track:'picket',roof:'#5d5a56',bank:'#a8a294'},'R|Germantown':{...RDG,post:'#7a2f2a',roof:'#6b6358',soffit:'#d8c79a',floor:'#aaa28c',track:'picket',closed:['#7a2f2a','#c9c3ab','#d3c08c']},
  'R|Washington Ln':{...RDG,track:'picket',post:'#33403b',roof:'#4b4b49',floor:ASPHALT},'R|Stenton':RDG,'R|Sedgwick':{...RDG,track:'picket',shelter:'glass',fence:'#8f9698',floor:ASPHALT},
  'R|Mount Airy':{...RDG,gable:'#cbb98e',bank:'#a29a88'},'R|Wyndmoor':RDG,
  'R|Gravers':{...RDG,post:'#4a3830',roof:'#5b5350',soffit:'#6b5648',gable:'#4a3830',floor:'#6b5a55',fence:TEAL,bank:'#8c8779'},
  'R|Chestnut Hill East':{...PLAIN,post:GREEN,roof:'#3e4644',soffit:'#6b6a60',floor:'#b5afa1',fence:GREEN},
  // PATCO in New Jersey: plain 1969 stations, flat concrete roofs over island platforms. An estimate, from descriptions.
  ...Object.fromEntries([['Ferry Av',.45],['Collingswood',.6],['Westmont',.6],['Haddonfield',.8],['Woodcrest',.6],['Ashland',.6],['Lindenwold',.7]].map(([n,canopy])=>['S|'+n,{...PLAIN,style:'concrete',roof:'#cfcabd',post:'#aeaaa0',floor:CONC,bench:'#8f3a34',fence:'#8b9296',lamp:'shoe',canopy}])),
  // Fox Chase, Trenton, Media and Cynwyd.
  'R|Olney':{...PLAIN,post:'#4a5049',fence:'#737a7c'},'R|Lawndale':{...PLAIN,track:'link'},'R|Cheltenham':HIGHLEVEL,
  'R|Ryers':{...HIGHLEVEL,post:'#26352f',roof:'#33413c',closed:['#2f4038','#4a5a55','#26352f'],piers:0},
  'R|Fox Chase':{...PLAIN,post:GREEN,fence:'#2b463c',floor:'#b7b1a4',shelter:'green'},
  'R|North Philadelphia Amtrak':{style:'victorian',post:'#30403c',roof:'#4a5254',soffit:'#8d8a7e',floor:'#b9a77c',piers:1,lamp:'shoe',bench:BLACK,fence:BLACK},
  'R|Torresdale':{...NEC,post:'#33564c',roof:'#66716c'},'R|Holmesburg Junction':NEC,'R|Tacony':{...NEC,shelter:'block'},'R|Bridesburg':{...NEC,shelter:'green',floor:ASPHALT},
  'R|Angora':{...PLAIN,track:'link'},'R|49th St':{...PLAIN,floor:CONC,track:'link'},
  'R|Bala':{...PLAIN,style:'victorian',post:GREEN,roof:'#5a5c58',soffit:CREAM,floor:'#8b7c72',fence:GREEN,gable:''},'R|Wynnefield Av':{...PLAIN,post:GREEN,roof:'#56605b',soffit:CREAM,fence:GREEN}
 };
 // Station houses: ground-floor and upper walls, and whether a slate skirt runs round between them.
 const brick={wall:'#8f4a39',base:'#8a8377',trim:'#e2dccb',frame:GREEN,roof:'#5d6166',door:GREEN};
 const HOUSES={
  'Olney':{wall:'#b9a98a',base:'#7b5b48',trim:'#6a4a3a',frame:'#6a4a3a',roof:'#6f706c',door:'#6a4a3a'},
  // No photo of Cheltenham's house was found: roof and outline are real, the walls a guess.
  'Cheltenham':{wall:'#a08a72',base:'#7d776c',trim:'#d9d2c0',frame:'#3c4a48',roof:'#5b5d60',door:'#3c4a48'},
  'Stenton':{wall:'#8c867b',base:'#77726a',trim:'#a59f92',frame:GREEN,roof:'#6d7175',door:GREEN},
  'Queen Ln':{...brick,wall:'#84503f',wall2:'#5b4a40',beams:'#d8cfb9',skirt:1,dormers:1},
  'St. Martins':{...brick,wall:'#8d7f6c',wall2:'#a5402f',trim:'#d9cfae',frame:TEAL,door:'#1f5650',roof:'#4a4f58',skirt:1},
  'Richard Allen Ln':{...brick,wall:'#9c4a36',wall2:'#a54b36',trim:'#e6e1d4',frame:RED,door:RED,roof:SLATE,skirt:1,dormers:1},
  'Carpenter':{...brick,wall2:'#93452f',skirt:1,panel:'#e2dccb',dormers:1},'Upsal':{...brick,wall2:'#7f3d2e',skirt:1,panel:'#e2dccb',dormers:1},'Tulpehocken':{...brick,wall:'#8a4433',wall2:'#7c3527',skirt:1,panel:'#e2dccb',dormers:1},
  'Wyndmoor':{wall:'#97907f',base:'#cfc6b2',trim:'#cfc6b2',frame:'#39505c',roof:'#77756e',door:'#1f3b33',flat:1,awning:GREEN},
  'Chestnut Hill East':{wall:'#968872',base:'#a39a88',trim:'#d3cbb8',frame:GREEN,roof:'#565b62',door:GREEN,pots:1,awning:GREEN},
  'Mount Airy':{wall:'#a34a33',base:'#8f897c',trim:'#ddd6bd',frame:'#33604f',roof:'#666a70',door:'#33604f',turret:1,timber:'#ddd6bd'},
  'Gravers':{wall:'#8c4535',wall2:'#c9a24a',beams:'#46352c',base:'#8a8377',trim:'#5a4438',frame:'#46352c',roof:'#575150',door:'#46352c',turret:1},
  'Torresdale':{wall:'#d9d6ca',base:'#8b8a80',trim:'#e8e5da',frame:'#33564c',roof:'#66716c',door:'#33564c'},
  'Fox Chase':{wall:'#a5614c',base:'#6f3b33',trim:'#d9cda6',frame:GREEN,roof:'#2f5a4a',door:GREEN},
  'Wayne Junction':{wall:'#c6c5bf',base:'#a9a7a0',trim:'#7e3129',frame:'#7e3129',roof:'#5f3631',door:'#7e3129'},
  'Overbrook':{wall:'#4f3a30',base:'#7d766a',trim:'#6e5242',frame:'#4a342b',roof:'#874036',door:'#4a342b'},
  'North Philadelphia Amtrak':{wall:'#d3cab6',base:'#a59c89',trim:'#e5decd',frame:'#4c5557',roof:'#40484c',door:'#4a4038'}
 };
 const of=st=>st.u?null:LOOK[st.m+'|'+st.n]||PLAIN,house=st=>HOUSES[st.n];
 const V=(a)=>new T.Vector3(...a);
 /** Looks laid over the generated facts, and the footbridges added to what holds you up. */
 function extend(list,poles){
  for(const st of list){const L=of(st);if(!L||st.extra)continue;st.fact={...st.fact,...L};if(L.runs)for(const p of st.P)if(!p.roof?.length)p.roof=L.runs;if(L.bridge)bridge(st,L.bridge,poles)}
 }
 const at=(p,s)=>{const f=clamp(s/6,0,p.c.length-1.001),i=Math.floor(f),a=p.c[i],b=p.c[i+1]||a,t=f-i,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/l,(b[1]-a[1])/l];return {x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),y:lerp(a[2],b[2],t)+p.up,d,n:[-d[1]*p.g,d[0]*p.g],w:p.w[i]}};
 /* A covered footbridge from one platform to the other, clear of the wires: a
    flight along each platform's back and a level span over the tracks. */
 function bridge(st,B,poles){
  const [p,q]=st.P,len=(p.c.length-1)*6,rise=7.75,hw=.62;
  const taken=(o,a,b)=>[...(o.roof||[]).map(r=>[r[0]-1,r[1]+1]),...(o.pad.length?[[Math.min(...o.pad)-1,Math.max(...o.pad)+1]]:[]),...o.shed.map(s=>[s-4,s+4])].some(([c,d])=>a<d&&b>c);
  const back=(o,a)=>a.w<4?a.w/2-hw-.12:o.isl?0:a.w/2-hw-.12;let best=null;
  for(let s=16;s<len-4;s+=2)for(const e of[-1,1]){
   const a=at(p,s);let k=0,d=1e9;for(let j=0;j<=(q.c.length-1)*6;j++){const c=at(q,j),v=Math.abs((c.x-a.x)*a.d[0]+(c.z-a.z)*a.d[1]);if(v<d){d=v;k=j}}
   const c=at(q,k),run=(rise-p.up)/.62,same=a.d[0]*c.d[0]+a.d[1]*c.d[1]>0?1:-1,s1=s+e*run,k1=k+e*same*run;
   if(d>.7||s1<2||s1>len-2||k1<2||k1>(q.c.length-1)*6-2)continue;
   const hit=(o,u,v)=>taken(o,Math.min(u,v)-3,Math.max(u,v)+3),near=(poles||[]).some(w=>{const u=(w[0]-a.x)*a.d[0]+(w[2]-a.z)*a.d[1],v=(w[0]-a.x)*a.n[0]+(w[2]-a.z)*a.n[1];return Math.abs(v)<22&&Math.abs(u+e*1.3)<3.2});
   const cost=(hit(p,s,s1)?30:0)+(hit(q,k,k1)?30:0)+(near?60:0)+Math.abs(s-(B.s??len*.4))*.1;if(!best||cost<best.cost)best={cost,s,e,k,s1,k1,a,c}
  }
  if(!best||best.cost>=60)return;
  const {a,c,e,s1,k1}=best,top=Math.max(a.y-p.up,c.y-q.up)+rise,dir=[a.d[0]*e,a.d[1]*e],W=2.4,oa=back(p,a),oc=back(q,c);
  for(const [o,j,u] of[[p,s1,a],[q,k1,c]]){
   const f=at(o,j),v=back(o,u),z=back(o,f);
   st.S.push(['i',f.x+f.n[0]*z,f.y,f.z+f.n[1]*z,u.x+u.n[0]*v,top,u.z+u.n[1]*v,hw]);
  }
  // The span's two ends lie at the backs of the flights.
  const A=[a.x+a.n[0]*(oa+hw+.1),a.z+a.n[1]*(oa+hw+.1)],C=[c.x+c.n[0]*(oc+hw+.1),c.z+c.n[1]*(oc+hw+.1)],r=[A,[A[0]-dir[0]*W,A[1]-dir[1]*W],[C[0]-dir[0]*W,C[1]-dir[1]*W],C];
  st.F.push(['m',[r.map(v=>[v[0],top,v[1]])]]);st.span={r,top,B,dir,hw,W}
 }
 /* ---- what stands around the platforms ---- */
 let net;
 const mesh=()=>net??=(()=>{const map=canvasTex(128,128,g=>{g.clearRect(0,0,128,128);g.strokeStyle='#a5aaaa';g.lineWidth=3;for(let i=-128;i<256;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+128,128);g.moveTo(i+128,0);g.lineTo(i,128);g.stroke()}},{repeat:1});const m=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});m.userData.shared=true;return m})();
 /** The fence between two tracks, midway between facing platforms. */
 function between(c,g,st,kind){
  if(st.P.length<2)return;const [p,q]=st.P,edge=(o,k)=>{const a=at(o,k*6);return [a.x-a.n[0]*a.w/2,a.y-o.up,a.z-a.n[1]*a.w/2]},E=q.c.map((_,k)=>edge(q,k)),pts=[];
  for(let k=0;k<p.c.length;k++){const a=edge(p,k),b=E.reduce((m,v)=>Math.hypot(v[0]-a[0],v[2]-a[2])<Math.hypot(m[0]-a[0],m[2]-a[2])?v:m),d=Math.hypot(a[0]-b[0],a[2]-b[2]);if(d>6.6&&d<9.4)pts.push([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);else pts.push(null)}
  const P=[],U=[],I=[];let run=0;
  for(let k=1;k<pts.length;k++){
   const a=pts[k-1],b=pts[k];if(!a||!b||st.n==='Eastwick'&&k===pts.length>>1)continue;
   const l=Math.hypot(b[0]-a[0],b[2]-a[2]),m=(t,h)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)+h,lerp(a[2],b[2],t)],ry=Math.atan2(-(b[2]-a[2]),b[0]-a[0]);if(l>9)continue;
   if(kind==='picket'){
    for(const h of[.3,1.22])g.rod(V(m(0,h)),V(m(1,h)),.022,'#2a2d2f');const n=Math.round(l/.32);for(let i=0;i<n;i++){const v=m(i/n,.1);g.bx(v[0],v[1],v[2],.022,1.24,.022,'#2a2d2f',{ry})}
    for(const t of[0,.5]){const v=m(t,-.1);g.bx(v[0],v[1],v[2],.08,1.52,.08,'#2a2d2f',{ry})}
   }else{
    for(const t of[0,.5]){const v=m(t,-.1);g.bx(v[0],v[1],v[2],.07,1.42,.07,'#a3a8a8',{ry});const w=m(t+.46,0);g.rod(V(m(t+.03,1.25)),V([w[0],w[1]+1.25,w[2]]),.022,'#a3a8a8');g.rod(V(m(t+.03,.2)),V([w[0],w[1]+.2,w[2]]),.018,'#a3a8a8')}
    const n=P.length/3;P.push(...m(0,.2),...m(1,.2),...m(1,1.25),...m(0,1.25));U.push(run/.9,0,(run+l)/.9,0,(run+l)/.9,1.15,run/.9,1.15);I.push(n,n+1,n+2,n,n+2,n+3);run+=l
   }
   if(k%5===2){const v=m(.25,.95),s=Stations.sign('DANGER · Keep off the tracks',{bg:'#b3231f',w:512,h:128});Stations.hang(c.grp,s,...v,ry,1.15,false)}
  }
  if(P.length){const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();const m=new T.Mesh(G,mesh());m.name='Station fence';c.grp.add(m)}
 }
 function lamp(g,x,y,z,ry,kind,o,post){
  // o: which way across the platform the light leans, 0 on an island.
  const nx=Math.sin(ry),nz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry);
  g.cyl(x,y,z,.16,.3,kind==='bell'?'#25292c':'#a9a499');
  if(kind==='bell'){
   g.cyl(x,y+.3,z,.055,3.9,'#25292c');for(const e of[-1,1]){g.rod(V([x,y+4.15,z]),V([x+tx*e*.55,y+4.35,z+tz*e*.55]),.028,'#25292c');g.cyl(x+tx*e*.55,y+4.12,z+tz*e*.55,.05,.24,'#25292c');g.cone(x+tx*e*.55,y+3.86,z+tz*e*.55,.24,.32,'#25292c');g.sph(x+tx*e*.55,y+3.86,z+tz*e*.55,.12,'#fff3cf',{glow:1.6})}return
  }
  if(kind==='goose'){g.cyl(x,y+.3,z,.07,3.9,'#8b8a80');for(const e of o?[Math.sign(o)]:[-1,1]){g.box(x+nx*e*.42,y+4.2,z+nz*e*.42,.34,.24,.6,'#b9ab8d',{ry});g.box(x+nx*e*.42,y+4.06,z+nz*e*.42,.26,.05,.48,'#fff3cf',{ry,glow:1.6})}return}
  g.bx(x,y+.3,z,.11,3.9,.11,'#25292c',{ry});for(const e of o?[Math.sign(o)]:[-1,1]){g.box(x+nx*e*.4,y+4.18,z+nz*e*.4,.4,.16,.62,'#25292c',{ry});g.box(x+nx*e*.42,y+4.09,z+nz*e*.42,.3,.03,.46,'#fff3cf',{ry,glow:1.6})}
 }
 /** Panels under a canopy's back edge: solid below, glazed above, framed. */
 function wall(g,a,b,Y0,Y1,[low,high,frame]){
  const q=(t,h)=>[lerp(a[0],b[0],t),lerp(Y0,Y1,t)+h,lerp(a[1],b[1],t)],two=(h0,h1,c)=>{g.quad(q(0,h0),q(1,h0),q(1,h1),q(0,h1),c);g.quad(q(1,h0),q(0,h0),q(0,h1),q(1,h1),c)};
  two(.1,1.05,low);two(1.05,2.35,high);const ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
  for(const h of[.1,1.05,2.35])g.rod(V(q(0,h)),V(q(1,h)),.05,frame);for(const t of[0,.25,.5,.75]){const v=q(t,.05);g.bx(v[0],v[1],v[2],.1,2.6,.1,frame,{ry})}
 }
 function span(g,st){
  const s=st.span;if(!s)return;const {r,top,B}=s,[A,A1,C1,C]=r,l=Math.hypot(C[0]-A[0],C[1]-A[1]),n=Math.round(l/2.2),q=(t,u,h)=>{const x=lerp(lerp(A[0],A1[0],u),lerp(C[0],C1[0],u),t),z=lerp(lerp(A[1],A1[1],u),lerp(C[1],C1[1],u),t);return [x,top+h,z]},ry=Math.atan2(-(C[1]-A[1]),C[0]-A[0]),w=2*s.hw+.3;
  g.quad(q(0,0,-.22),q(0,1,-.22),q(1,1,-.22),q(1,0,-.22),B.frame);
  for(const u of[0,1]){
   // The flights come in on side 0: leave their doorways.
   const f0=u?0:w/l,f1=u?1:1-w/l,rail=h=>g.rod(V(q(f0,u,h)),V(q(f1,u,h)),.05,B.frame);
   g.quad(q(f0,u,.08),q(f1,u,.08),q(f1,u,1.1),q(f0,u,1.1),B.side);g.quad(q(f1,u,.08),q(f0,u,.08),q(f0,u,1.1),q(f1,u,1.1),B.side);rail(.08);rail(1.12);
   g.rod(V(q(0,u,-.12)),V(q(1,u,-.12)),.11,B.frame);g.rod(V(q(0,u,2.35)),V(q(1,u,2.35)),.07,B.frame);
   for(let i=0;i<=n;i++){const a=q(i/n,u,0);if(!(u===0&&(i/n<f0-.01&&i>0||i/n>f1+.01&&i<n)))g.bx(a[0],top,a[2],.11,2.35,.11,B.frame,{ry});if(i<n&&i/n>=f0-.01&&(i+1)/n<=f1+.01)g.rod(V(q((i+(i%2))/n,u,1.12)),V(q((i+1-(i%2))/n,u,2.35)),.035,B.frame)}
  }
  for(const e of[-.18,1.18]){g.quad(q(-.03,e,2.3),q(1.03,e,2.3),q(1.03,.5,3.1),q(-.03,.5,3.1),B.roof);g.quad(q(1.03,e,2.24),q(-.03,e,2.24),q(-.03,.5,3.04),q(1.03,.5,3.04),'#d9d0b4')}
  for(const t of[-.03,1.03]){const a=q(t,-.18,2.3),b=q(t,1.18,2.3),c=q(t,.5,3.1);g.quad(a,b,c,c,B.side);g.quad(b,a,c,c,B.side)}
  // Legs at the platform backs, a roof over each flight.
  for(const t of[0,1])for(const u of[0,1]){const a=q(t,u,0),y=Math.min(...st.P.map(p=>p.c[0][2]))-1;g.bx(a[0],y,a[2],.2,top-y,.2,B.frame,{ry})}
  for(const f of st.st.filter(f=>f.kind==='i')){
   const p=(s,v,h)=>[f.x0+f.tx*s+f.nx*v,lerp(f.y0,f.y1,s/f.l)+h,f.z0+f.tz*s+f.nz*v],e=f.hw+.3;
   for(const v of[-f.hw,f.hw]){g.quad(p(0,v,.1),p(f.l,v,.1),p(f.l,v,1.0),p(0,v,1.0),B.side);g.quad(p(f.l,v,.1),p(0,v,.1),p(0,v,1.0),p(f.l,v,1.0),B.side);for(let i=0;i<6;i++){const a=p(f.l*i/6,v,0);g.bx(a[0],a[1],a[2],.09,2.4,.09,B.frame)}}
   for(const v of[-1,1]){g.quad(p(0,v*e,2.35),p(f.l,v*e,2.35),p(f.l,0,2.8),p(0,0,2.8),B.roof);g.quad(p(f.l,v*e,2.3),p(0,v*e,2.3),p(0,0,2.75),p(f.l,0,2.75),'#d9d0b4')}
  }
 }
 /** Timber walkways laid level with the rails, where people cross between the platforms. */
 function crossing(g,st){
  if(st.P.length<2)return;const [p,q]=st.P,k=(p.c.length>>1)*6,a=at(p,k),E=q.c.map((_,j)=>at(q,j*6)),b=E.reduce((m,v)=>Math.abs((v.x-a.x)*a.d[0]+(v.z-a.z)*a.d[1])<Math.abs((m.x-a.x)*a.d[0]+(m.z-a.z)*a.d[1])?v:m),e=(v,o)=>[v.x-v.n[0]*(v.w/2-.02),v.y-o.up+.165,v.z-v.n[1]*(v.w/2-.02)],A=e(a,p),B=e(b,q);
  if(Math.hypot(A[0]-B[0],A[2]-B[2])>18)return;const w=1.5,m=(t,s)=>[lerp(A[0],B[0],t)+a.d[0]*s,lerp(A[1],B[1],t),lerp(A[2],B[2],t)+a.d[1]*s];
  for(let i=0;i<8;i++)g.quad(m(0,-w+i*w/4+.02),m(1,-w+i*w/4+.02),m(1,-w+(i+1)*w/4),m(0,-w+(i+1)*w/4),i===0||i===7?'#d0a32c':'#8d7c5e')
 }
 /** Penn Medicine's street door: a glazed barrel vault in red and white. */
 function arch(c,g,st){
  const w=st.st.find(q=>q.kind==='r'||q.kind==='o');if(!w)return;const s0=w.l+.6,R=1.9,L=5,H=2.5,y=w.y1,q=(s,v,h)=>[w.x0+w.tx*(s0+s)+w.nx*v,y+h,w.z0+w.tz*(s0+s)+w.nz*v],two=(a,b,d,e,k)=>{g.quad(a,b,d,e,k);g.quad(b,a,e,d,k)},ry=Math.atan2(-w.tz,w.tx),n=10,P=i=>[Math.cos(Math.PI*i/n)*R,H+Math.sin(Math.PI*i/n)*R];
  for(let j=0;j<5;j++)for(let i=0;i<n;i++){const [a,b]=P(i),[d,e]=P(i+1);two(q(j,a,b),q(j+1,a,b),q(j+1,d,e),q(j,d,e),j%2?'#c9cdcc':'#93362f')}
  for(const s of[0,L]){for(let i=0;i<n;i++){const [a,b]=P(i),[d,e]=P(i+1);g.rod(V(q(s,a,b)),V(q(s,d,e)),.08,'#e4e6e4')}for(const i of[2,4,6,8]){const [a,b]=P(i);g.rod(V(q(s,0,H)),V(q(s,a,b)),.035,'#e4e6e4')}g.rod(V(q(s,-R,H)),V(q(s,R,H)),.09,'#e4e6e4')}
  for(const s of[0,L/2,L])for(const v of[-R,R]){const a=q(s,v,-.3);g.cyl(a[0],a[1],a[2],.12,H+.3,'#e4e6e4')}
  for(const v of[-R,R])two(q(0,v,.1),q(L,v,.1),q(L,v,H-.1),q(0,v,H-.1),'#a9babd');
  Stations.hang(c.grp,Stations.sign('Penn Medicine Station',{bg:'#1f3f8f'}),...q(L+.06,0,H+.15),Math.atan2(w.tx,w.tz),3,false)
 }
 /** The name on a tall post where people come in from the street. */
 function totem(c,g,st){
  const w=st.st.find(q=>q.kind==='o'||q.kind==='r');if(!w)return;
  const f=of(st);if(f.arch)return arch(c,g,st);const lowEnd=w.l+1.2,x=w.x0+w.tx*lowEnd+w.nx*(w.hw+1),z=w.z0+w.tz*lowEnd+w.nz*(w.hw+1),y=Rebuild.surface(x,z);
  if(y===null||Math.abs(y-w.y1)>1.2||Rails.seek(x,z,y)||Rails.kindAt&&st.P.some(p=>p.c.some((q,i)=>Math.hypot(q[0]-x,q[1]-z)<p.w[i]/2+.6)))return;
  const ry=Math.atan2(w.tx,w.tz);g.cyl(x,y-.2,z,.26,.6,'#aaa59a');g.cyl(x,y+.3,z,.06,3.7,'#9aa0a2');
  Stations.hang(c.grp,Stations.sign(Stations.nameOf(st),{bg:'#1f3f8f',line:'#c8202f',top:1,w:512,h:256}),x,y+3.4,z,ry,1.3,false)
 }
 const glassy=()=>glassy.m??=(()=>{const m=new T.MeshLambertMaterial({color:0xdfeaec,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide});m.userData.shared=true;return m})();
 const pane=(c,Q)=>{const P=[],I=[];for(const q of Q){const n=P.length/3;P.push(...q.flat());I.push(n,n+1,n+2,n,n+2,n+3)}const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setIndex(I);G.computeVertexNormals();const m=new T.Mesh(G,glassy());m.name='Station glass';c.grp.add(m)};
 /** The airport's second platforms: white steel arms from a row of posts at the back, glass between them. */
 function lattice(c,g,p,i,ry,nx,nz){
  const a=p.c[i],b=p.c[i+1],w=p.w[i],s=p.g,W='#dcdeda',q=(t,o,h)=>[lerp(a[0],b[0],t)+nx*o*s,lerp(a[2],b[2],t)+p.up+h,lerp(a[1],b[1],t)+nz*o*s],k=w/2-.45,f=-w/2-.2,y=o=>3.0+(k-o)/(k-f)*1.15;
  for(const t of[0,.5]){const v=q(t,k,0);g.bx(v[0],v[1],v[2],.2,3.1,.2,W,{ry});g.rod(V(q(t,k+.35,y(k+.35))),V(q(t,f,y(f))),.09,W);g.rod(V(q(t,k,2.1)),V(q(t,k-1.6,y(k-1.6)-.1)),.06,W);const o=addCol(v[0],v[2],.12,.12,ry,'station');o.y0=v[1];o.y1=v[1]+3;c.col.push(o)}
  for(let j=0;j<=5;j++){const o=lerp(k+.35,f,j/5);g.rod(V(q(0,o,y(o)+.06)),V(q(1,o,y(o)+.06)),j%5?.04:.08,W)}
  pane(c,[[q(0,k+.35,y(k+.35)+.12),q(1,k+.35,y(k+.35)+.12),q(1,f,y(f)+.12),q(0,f,y(f)+.12)]]);
  // Clay planters stand along the back.
  if(i%3===1){const v=q(.3,k-.15,0);g.cyl(v[0],v[1],v[2],.38,.55,'#b98a70');g.sph(v[0],v[1]+.75,v[2],.42,'#5d7a45')}
 }
 /** Walkways over the tracks to the terminals, and the stair houses beside the platforms. */
 function blocks(c,g,st){
  for(const {ring:R,y0,y1,look} of st.blocks||[]){
   const walk=look==='walk',H=y1-y0,wallC=walk?'#b7b3a8':'#8c8478',f=T.ShapeUtils.triangulateShape(R.map(p=>new T.Vector2(p[0],p[1])),[]),turn=T.ShapeUtils.area(R.map(p=>new T.Vector2(p[0],p[1])))>0?1:-1;
   for(const t of f){const q=t.map(i=>R[i]);for(const [y,k] of[[y1,'#6f706d'],...(walk?[[y0,'#8f8b81']]:[])]){const v=q.map(p=>[p[0],y,p[1]]);g.quad(v[0],v[1],v[2],v[2],k);g.quad(v[2],v[1],v[0],v[0],k)}}
   R.forEach((a,i)=>{
    const b=R[(i+1)%R.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)return;const ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),nx=(b[1]-a[1])/l*turn,nz=-(b[0]-a[0])/l*turn,q=(s,y,o=0)=>[lerp(a[0],b[0],s/l)+nx*o,y,lerp(a[1],b[1],s/l)+nz*o],face=(y,z,k,o=0)=>{g.quad(q(0,y,o),q(l,y,o),q(l,z,o),q(0,z,o),k);g.quad(q(l,y,o),q(0,y,o),q(0,z,o),q(l,z,o),k)};
    face(y0,y1,wallC);if(l<2)return;const lo=walk?y0+1.1:y0+3.1,hi=y1-.8;face(lo,hi,'#33444d',.03);const n=Math.max(1,Math.round(l/2.4));for(let j=0;j<=n;j++){const v=q(l*j/n,(lo+hi)/2,.06);g.box(v[0],v[1],v[2],.12,hi-lo,.1,'#c9c6bc',{ry})}
    if(!walk){const o=addCol((a[0]+b[0])/2,(a[1]+b[1])/2,l/2,.15,ry,'station house');o.y0=y0;o.y1=y1;c.col.push(o)}
   })
  }
 }
 /** 30th Street: one flat roof on steel posts over all the upper tracks, with long skylights. */
 function shed(c,g,st){
  const {ring:[A,B,C,D],y}=st.shed,q=(s,t,h)=>[lerp(lerp(A[0],B[0],s),lerp(D[0],C[0],s),t),y+h,lerp(lerp(A[1],B[1],s),lerp(D[1],C[1],s),t)],L=Math.hypot(B[0]-A[0],B[1]-A[1]),W=Math.hypot(D[0]-A[0],D[1]-A[1]),ry=Math.atan2(-(B[1]-A[1]),B[0]-A[0]);
  // Across the roof: solid strips with skylights over each platform's two sides.
  const T0=[];for(const p of st.P){const m=p.c[p.c.length>>1],v=((m[0]-A[0])*(D[0]-A[0])+(m[1]-A[1])*(D[1]-A[1]))/W/W;for(const o of[-3.6,3.6])T0.push(clamp(v+o/W,.03,.97))}T0.sort((a,b)=>a-b);
  let last=0;const slab=(t0,t1)=>{g.quad(q(0,t0,.5),q(1,t0,.5),q(1,t1,.5),q(0,t1,.5),'#77756d');g.quad(q(0,t1,0),q(1,t1,0),q(1,t0,0),q(0,t0,0),'#8d8a80')};
  const glass=[];for(const t of T0){const e=.8/W;slab(last,t-e);last=t+e;for(const [s0,s1] of[[0,.03],[.97,1]]){g.quad(q(s0,t-e,.5),q(s1,t-e,.5),q(s1,t+e,.5),q(s0,t+e,.5),'#77756d');g.quad(q(s0,t+e,0),q(s1,t+e,0),q(s1,t-e,0),q(s0,t-e,0),'#8d8a80')}
   glass.push([q(.03,t-e,.6),q(.97,t-e,.6),q(.97,t+e,.6),q(.03,t+e,.6)]);for(const o of[-e,e]){g.quad(q(.03,t+o,0),q(.97,t+o,0),q(.97,t+o,.62),q(.03,t+o,.62),'#a5a297');g.quad(q(.97,t+o,0),q(.03,t+o,0),q(.03,t+o,.62),q(.97,t+o,.62),'#a5a297')}
   const n=Math.round(L*.94/6);for(let i=0;i<=n;i++)g.rod(V(q(.03+.94*i/n,t-e,.6)),V(q(.03+.94*i/n,t+e,.6)),.05,'#a5a297')}
  slab(last,1);pane(c,glass);
  for(const [a,b] of[[[0,0],[1,0]],[[1,0],[1,1]],[[1,1],[0,1]],[[0,1],[0,0]]]){const u=q(...a,-.35),v=q(...b,-.35),U=q(...a,.75),X=q(...b,.75);g.quad(u,v,X,U,'#b3ad9e');g.quad(v,u,U,X,'#b3ad9e')}
  const n=Math.round(L/9);for(let i=1;i<n;i++)g.rod(V(q(i/n,0,-.18)),V(q(i/n,1,-.18)),.17,'#6b675f');
  // Posts down the middle of each platform, lights between them.
  for(const p of st.P)for(let i=1;i<p.c.length-1;i+=2){const a=p.c[i],Y=a[2]+p.up;if(st.st.some(s=>Math.hypot(s.x0-a[0],s.z0-a[1])<4))continue;g.bx(a[0],Y,a[1],.32,y-Y,.32,'#6b675f',{ry});g.bx(a[0],Y,a[1],.5,.5,.5,'#4d4a45',{ry});const o=addCol(a[0],a[1],.2,.2,ry,'station');o.y0=Y;o.y1=y;c.col.push(o);const b=p.c[i+1];g.box(b[0],Y+4.2,b[1],2.4,.1,.22,'#fff6da',{ry,glow:1.3});for(const e of[-1,1])g.rod(new T.Vector3(b[0]+Math.cos(ry)*e,Y+4.2,b[1]-Math.sin(ry)*e),new T.Vector3(b[0]+Math.cos(ry)*e,y,b[1]-Math.sin(ry)*e),.015,'#6b675f')}
 }
 /** Chestnut Hill East: the canopy goes round the ends of the tracks to the house. */
 function link(c,g,st){
  const {ring:R,y}=st.link,f=of(st),q=h=>R.map(p=>[p[0],y+h,p[1]]),a=q(3.0),b=q(3.4);g.quad(b[0],b[1],b[2],b[3],f.roof);g.quad(b[3],b[2],b[1],b[0],f.roof);g.quad(a[3],a[2],a[1],a[0],f.soffit);g.quad(a[0],a[1],a[2],a[3],f.soffit);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(a[i],a[j],b[j],b[i],f.post);g.quad(a[j],a[i],b[i],b[j],f.post)}
  for(const t of[.2,.5,.8]){const x=lerp(R[3][0],R[2][0],t)+.5,z=lerp(R[3][1],R[2][1],t);g.bx(x,y,z,.18,3,.18,f.post);const o=addCol(x,z,.12,.12,0,'station');o.y0=y;o.y1=y+3;c.col.push(o)}
  // Bumping posts where the rails end.
  for(const p of st.P){const e=p.c.at(-1),n=p.c.at(-2),l=Math.hypot(e[0]-n[0],e[1]-n[1]),s=p.w[0]/2+1.66,x=e[0]-(-(e[1]-n[1])/l*p.g)*s,z=e[1]-((e[0]-n[0])/l*p.g)*s;g.box(x,e[2]+.85,z,.5,.5,2.0,'#d0a32c');for(const o of[-.72,.72])g.rod(new T.Vector3(x,e[2]+.85,z+o),new T.Vector3(x+2,e[2]+.1,z+o),.09,'#d0a32c')}
 }
 return {crossing,lattice,blocks,shed,link,of,house,extend,between,lamp,wall,span,totem}
})();
