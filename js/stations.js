/* Stations of the Broad Street and Ridge lines, PATCO, Regional Rail and the
   trolley tunnel. Shapes come ready from map/rails.bin (raw/rebuild/
   stations.py): what is drawn here is exactly what holds you up. Looks come
   from each station's entry in raw/rebuild/stationfacts.py. */
const Stations=(()=>{
 const T=T3,P=Game.P,BIN=6;
 let list=[],on=false,root,ready=false;
 const cells=new Map(),stairs=new Map(),mouths=new Map(),built=new Map();
 const bin=(x,z)=>Math.floor(x/BIN)*65536+Math.floor(z/BIN);
 const put=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 const over=(m,x0,x1,z0,z1,v)=>{for(let i=Math.floor(x0/BIN);i<=Math.floor(x1/BIN);i++)for(let j=Math.floor(z0/BIN);j<=Math.floor(z1/BIN);j++)put(m,i*65536+j,v)};
 const flat=new Set(['p','m']);
 function triangles(rings){
  const R=rings.map(r=>r.map(p=>new T.Vector2(p[0],p[2]))),all=rings.flat();
  return T.ShapeUtils.triangulateShape(R[0],R.slice(1)).map(f=>f.map(i=>all[i]))
 }
 function load(D){
  list=D.stations;
  list.push(...(D.extra||[]).map(([ring,y],i)=>({n:'Gray 30th St Station',m:'R',l:[],u:0,extra:1,c:ring[0],y,F:[['p',[ring.map(p=>[p[0],y+1.2,p[1]])]]],S:[],W:[],E:[[...ring,ring[0]].map(p=>[p[0],y+1.2,p[1]])],C:[],P:[],fact:{}})));
  Outdoor.extend(list,D.poles);
  list.forEach(enter);ready=true
 }
 /* A station's floors and stairs go into the squares walking looks in. */
 function enter(st,id){
   st.id=id;st.tri=[];st.st=[];
   for(const [k,rings] of st.F){
    const t=triangles(rings);st.tri.push([k,t]);
    if(flat.has(k))for(const f of t){const x=f.map(p=>p[0]),z=f.map(p=>p[2]),v={st,f};over(cells,Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z),v)}
   }
   for(const [kind,x0,y0,z0,x1,y1,z1,hw] of st.S){
    const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),q={st,kind,x0,y0,z0,x1,y1,z1,hw,l,tx:dx/l,tz:dz/l,nx:-dz/l,nz:dx/l};st.st.push(q);
    const r=hw+.8;over(stairs,Math.min(x0,x1)-r,Math.max(x0,x1)+r,Math.min(z0,z1)-r,Math.max(z0,z1)+r,q);
    if(kind==='s'){
     // The opening in the sidewalk: only where the stair comes up to it.
     q.g0=null;const w=hw+.02,c=[[0,-w],[0,w],[l,w],[l,-w]].map(([a,o])=>[x0+q.tx*a+q.nx*o,z0+q.tz*a+q.nz*o]),h=Rails.quadHole(c,y1-1.6,y1+1.6);
     for(let i=Math.floor(h.x0/128);i<=Math.floor(h.x1/128);i++)for(let j=Math.floor(h.z0/128);j<=Math.floor(h.z1/128);j++)put(mouths,tkey(i,j),h)
    }
   }
   if(!st.u)for(const p of st.P)for(let i=1;i<p.c.length;i++){
    const h=Rails.quadHole(strip(p,i),Math.min(p.c[i-1][2],p.c[i][2])+p.up+.01,Math.max(p.c[i-1][2],p.c[i][2])+p.up+9);
    for(let i=Math.floor(h.x0/128);i<=Math.floor(h.x1/128);i++)for(let j=Math.floor(h.z0/128);j<=Math.floor(h.z1/128);j++)put(beds,tkey(i,j),h)
   }
 }
 /** One more station, in the form of map/rails.bin, and away with it (js/plus-city.js). */
 const add=(st,id)=>{list.push(st);enter(st,id)};
 function drop(st){
  const i=list.indexOf(st);if(i<0)return;list.splice(i,1);if(on===st)on=false;if(job?.st===st)job=null;
  for(const m of[cells,stairs])for(const [k,a] of m)if(a.some(v=>v.st===st))m.set(k,a.filter(v=>v.st!==st));
  const c=built.get(st.id);if(c){disposeTree(c.grp);c.col.forEach(rmCol);built.delete(st.id)}
 }
 /* A platform in the open lies in a notch of the bank beside it: the land is cut
    away over its floor, and a retaining wall (bank) holds what is left standing. */
 const beds=new Map(),side=(p,i)=>{const a=p.c[Math.max(0,i-1)],b=p.c[Math.min(p.c.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l*p.g,(b[0]-a[0])/l*p.g]};
 const strip=(p,i)=>[[i-1,-1],[i-1,1],[i,1],[i,-1]].map(([k,e])=>{const n=side(p,k),o=e*p.w[k]/2;return [p.c[k][0]+n[0]*o,p.c[k][1]+n[1]*o]});
 const cutLand=t=>beds.get(tkey(t.i,t.j))||[];
 const holes=t=>mouths.get(tkey(t.i,t.j))||[];
 /* ---- walking ---- */
 const rise=(q,s)=>lerp(q.y0,q.y1,clamp(s/q.l));
 function floor(x,z,y,reach=.45){
  if(!ready)return null;const k=bin(x,z);
  let block=false,best=null,d=reach;
  for(const q of stairs.get(k)||[]){
   const u=x-q.x0,v=z-q.z0,s=u*q.tx+v*q.tz,o=u*q.nx+v*q.nz;if(Math.abs(o)>q.hw+.02||s<-.05||s>q.l+.05)continue;
   const h=rise(q,s),e=Math.abs(h-y);
   if(e<=d){d=e;best={y:h,st:q.st,stair:q,s}}else if(h>y&&h-y<2.1&&!(q.kind==='s'&&y>h))block=true
  }
  if(best)return best;if(block)return null;
  for(const v of cells.get(k)||[]){
   const [a,b,c]=v.f,dx=x-a[0],dz=z-a[2],p=b[0]-a[0],q=b[2]-a[2],r=c[0]-a[0],t=c[2]-a[2],det=p*t-q*r;if(Math.abs(det)<1e-9)continue;
   const m=(dx*t-dz*r)/det,n=(dz*p-dx*q)/det;if(m<-1e-4||n<-1e-4||m+n>1.0001)continue;
   const h=a[1]+m*(b[1]-a[1])+n*(c[1]-a[1]),e=Math.abs(h-y);if(e<=d){d=e;best={y:h,st:v.st}}
  }
  return best
 }
 const outside=(x,z,y)=>{const h=Rails.floor(x,z,y)??HighwayPhase.floor(x,z,y)??Rebuild.sample(x,z)??Outer.height(x,z);return h!==null&&Math.abs(h-y)<.6?h:null};
 const roomy=(x,z,y)=>[[.24,0],[-.24,0],[0,.24],[0,-.24]].every(([a,b])=>floor(x+a,z+b,y,.75)||outside(x+a,z+b,y)!==null);
 function move(dx,dz){
  if(!ready)return;
  for(const [a,b] of on?[[dx,dz],[dx,0],[0,dz]]:[[dx,dz]]){
   if(!a&&!b)continue;
   const x=P.x+a,z=P.z+b,f=floor(x,z,P.y,on?.45:.6);
   if(f&&(f.stair||roomy(x,z,f.y))){P.x=x;P.z=z;P.y=f.y;on=f.st;return true}
   if(on){if(Trains.board(x,z)){on=false;return true}const h=f?null:outside(x,z,P.y);if(h!==null){on=false;return}}
  }
  return on?false:undefined
 }
 /* ---- drawing ---- */
 const hash=(a,b)=>hash2(a*13+b,7);
 const TILES={cream:'#ddd6c3',white:'#e4e3dc',buff:'#cbb58f',grey:'#b4b6b4',brown:'#8b6a4e',brick:'#97543f',blue:'#5f86a8',green:'#7fa08d',orange:'#d8793a',red:'#a83e34',yellow:'#d9b64c',steel:'#aeb5b8',concrete:'#aaa69b',black:'#33363a'};
 // Pictures of glazed tile read stronger than the tile does under tunnel light.
 const muted=new Map(),col=c=>{c=TILES[c]||c||'#d9d6c8';if(!muted.has(c)){const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),m=v[0]*.3+v[1]*.59+v[2]*.11;muted.set(c,'#'+v.map(x=>Math.round((x*.68+m*.32)*.94).toString(16).padStart(2,'0')).join(''))}return muted.get(c)};
 /** The station whose platform lies across the track from this piece of tunnel wall. */
 function wallAt(x,z,y,m){
  for(const st of list){
   if(!st.u||st.m!==m||Math.abs(st.y-y)>2.5||Math.hypot(st.c[0]-x,st.c[1]-z)>170)continue;
   for(const p of st.P)for(let i=1;i<p.c.length;i++){const a=p.c[i-1],b=p.c[i],dx=b[0]-a[0],dz=b[1]-a[1],t=((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz);if(t<-.02||t>1.02)continue;const d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<p.w[i]/2+EDGES[m]+4.4){const L=Tilework.of(st);if(L){const c=L.wall.kind==='paint'?'#cfcabb':'#d6d3c8';return {st,tile:c,band:c,upper:c,skin:L.wall.kind==='autumn'?L:null}}const f=st.fact,tile=col(f.tile||(m==='S'?'cream':'white'));return {st,tile,band:col(f.band||'#b4602e'),upper:f.upper?col(f.upper):tile,stripe:f.stripe&&col(f.stripe)}}}
  }
  return null
 }
 const EDGES={S:1.55,R:1.66,T:1.42},plate=(grp,st,v,ry)=>hang(grp,sign(nameOf(st),look(st)),v[0],v[1],v[2],ry,3.2,true,false);
 function shade(g,k){const c=g.c,n=c.length;for(let i=n-12;i<n;i++)c[i]*=k}
 const wallQuad=(g,a,b,h0,h1,c,k=1)=>{g.quad([a[0],a[1]+h0,a[2]],[b[0],b[1]+h0,b[2]],[b[0],b[1]+h1,b[2]],[a[0],a[1]+h1,a[2]],c);if(k!==1)shade(g,k)};
 // Tile joints and grime are drawn once, laid over every tiled wall.
 let tileMat,boards=new Map(),plane;
 function sign(text,o={}){
  const id=text+JSON.stringify(o);
  if(!boards.has(id)){
   const w=o.w||768,h=o.h||96,map=canvasTex(w,h,g=>{
    g.fillStyle=o.bg||'#14161a';g.fillRect(0,0,w,h);
    if(o.line){g.fillStyle=o.line;g.fillRect(0,o.top?0:h-h*.13,w,h*.13)}
    let x=h*.22;
    if(o.badge){g.fillStyle=o.color;g.beginPath();g.roundRect(x,h*.16,h*(o.badge.length>2?1.5:.68),h*.68,h*.12);g.fill();g.fillStyle=o.dark?'#16181a':'#fff';g.textAlign='center';g.textBaseline='middle';g.font=`800 ${h*(o.badge.length>2?.38:.5)}px ${FONT}`;g.fillText(o.badge,x+h*(o.badge.length>2?.75:.34),h*.53);x+=h*(o.badge.length>2?1.5:.68)+h*.2}
    g.fillStyle=o.ink||'#fff';g.textAlign=o.badge?'left':'center';g.textBaseline='middle';fitText(g,text,w-x-h*.2,h*.62,700);g.fillText(text,o.badge?x:w/2,h*(o.line?o.top?.58:.46:.53))
   });
   boards.set(id,[new T.MeshBasicMaterial({map,fog:false}),new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.2}),w/h])
  }
  return boards.get(id)
 }
 function hang(grp,s,x,y,z,ry,w,lit,both=true){
  plane??=(()=>{const p=new T.PlaneGeometry(1,1);p.userData.shared=true;return p})();
  for(const k of both?[0,Math.PI]:[0]){const m=new T.Mesh(plane,s[lit?0:1]);m.position.set(x,y,z);m.scale.set(w,w/s[2],1);m.rotation.y=ry+k;m.translateZ(.045);grp.add(m)}
 }
 const LINE={B1:['B','#f26a1b'],B2:['B','#f26a1b'],B3:['B','#f26a1b'],PATCO:['PATCO','#c8202f'],M1:['M','#84329b']};
 const look=st=>{
  const f=st.fact,m=st.m;
  if(m==='R')return {bg:'#1f3f8f',line:'#c8202f',top:1,ink:'#fff'};
  if(m==='T')return st.l[0]?.[0]==='D'?{badge:'D',color:'#dc2e6b',bg:'#14161a'}:{badge:'T',color:'#5a960a',bg:'#14161a'};
  const l=LINE[st.l[0]]||LINE.B1;return l[0]==='PATCO'?{bg:'#22262c',line:'#c8202f'}:{badge:l[0],color:l[1],bg:'#14161a'}
 };
 const nameOf=st=>st.fact.label||st.n.replace(' Transportation Center',' T.C.').replace('Gray 30th St Station','Gray 30th Street');
 function steps(g,q,k,o={}){
  const n=Math.max(2,Math.round(Math.abs(q.y1-q.y0)/.17)),p=(s,v,y)=>[q.x0+q.tx*s+q.nx*v,y,q.z0+q.tz*s+q.nz*v],w=q.hw,c=o.color||'#a19d92';
  if(q.kind==='r'){
   g.quad(p(0,-w,q.y0),p(0,w,q.y0),p(q.l,w,q.y1),p(q.l,-w,q.y1),c);if(k!==1)shade(g,k)
  }else for(let i=0;i<n;i++){
   const a=q.l*i/n,b=q.l*(i+1)/n,up=q.y1>q.y0,y=lerp(q.y0,q.y1,(i+(up?1:0))/n),y0=y-Math.abs(q.y1-q.y0)/n;
   g.quad(p(a,-w,y),p(a,w,y),p(b,w,y),p(b,-w,y),c);if(k!==1)shade(g,k);
   const e=up?a:b;g.quad(p(e,-w,y0),p(e,w,y0),p(e,w,y),p(e,-w,y),'#6f6b64');if(k!==1)shade(g,k);
   const f=up?a:b-.05;g.quad(p(f,-w,y+.004),p(f,w,y+.004),p(f+.05,w,y+.004),p(f+.05,-w,y+.004),'#d9b23a');if(k!==1)shade(g,k)
  }
  return p
 }
 function railing(g,a,b,h,c='#5c6f70',n=null){
  // Posts and three bars between two points.
  const l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<.05)return;
  for(const y of[.18,.62,h]){const r=y===h?.03:.018;g.rod(V3(a[0],a[1]+y,a[2]),V3(b[0],b[1]+y,b[2]),r,c,{t:'cyl6'})}
  const k=n??Math.max(1,Math.round(l/1.6));for(let i=0;i<=k;i++){const f=i/k;g.bx(lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f),.045,h,.045,c)}
 }
 function solid(c,a,b,t,y0,y1,tag){const o=addCol((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(a[0]-b[0],a[2]-b[2])/2,t,Math.atan2(-(b[2]-a[2]),b[0]-a[0]),tag);o.y0=y0;o.y1=y1;c.col.push(o)}
 const face=(g,rings,h,c,k)=>{for(const t of rings){const [a,b,d]=t.map(p=>[p[0],p[1]+h,p[2]]);g.quad(a,b,d,d,c);if(k!==1)shade(g,k)}};
 // A generator: stream() does a little of it a frame.
 function* build(st){
  const c={grp:new T.Group(),col:[]},g=new GB(),up=new GB(),f=st.fact,U=!!st.u,k=U?.88:1,tile=col(f.tile||(st.m==='R'?'white':st.m==='T'?'white':'cream')),band=col(f.band||'#b4602e'),lookup=look(st);
  c.grp.name='Station · '+st.n;
  const L=Tilework.of(st),skin=new Tilework.Skin(),axis=near(st,st.c[0],st.c[1])?.ry??0;
  const floorC=f.floor?col(f.floor):U?'#b0aa9c':'#aaa79d',H=Rails.CEIL[st.m];
  for(const [kind,t] of st.tri){
   if(kind==='p'&&L){Tilework.ground(skin,L.floor,t,axis,k);continue}
   if(kind==='m'&&L){Tilework.ground(skin,L.mezzFloor||['#a8a294'],t,axis,k*.98);continue}
   if(kind==='p'){face(g,t,0,floorC,k);if(!U)face(g,t,-.34,'#6d6b66',1)}
   if(kind==='m')face(g,t,0,f.mezzFloor||'#a39d90',k*.98);
   if(kind==='c')face(g,t,0,(t[0][0][1]>st.y+H+.3?L?.mezzCeiling:L?.ceiling)||f.ceiling||'#cbc6b9',.66)
  }
  yield;
  // Planks across a timber platform.
  if(f.boards)for(const p of st.P)for(let i=1;i<p.c.length;i++){const a=p.c[i-1],b=p.c[i],n=side(p,i),d=[(b[0]-a[0])/6*.03,(b[1]-a[1])/6*.03];for(let t=0;t<1;t+=.05){const x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t),y=lerp(a[2],b[2],t)+p.up+.004,u=-p.w[i]/2+.65,v=p.w[i]/2-.02;g.quad([x+n[0]*u,y,z+n[1]*u],[x+n[0]*v,y,z+n[1]*v],[x+n[0]*v+d[0],y,z+n[1]*v+d[1]],[x+n[0]*u+d[0],y,z+n[1]*u+d[1]],'#4d4438')}}
  // Platform edges: a face to the track bed, a warning strip and a nosing.
  for(const e of st.E)for(let i=1;i<e.length;i++){
   const a=e[i-1],b=e[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<.05)continue;
   const q0=near(st,(a[0]+b[0])/2,(a[2]+b[2])/2),A=q0?clamp(a[1]-q0.y,.2,1.3):1.2;const m=inward(st,a,b),w=.61,LIFT=U?.007:.022;
   if(!U&&f.piers&&A>.7){
    // A concrete deck on stub piers, dark underneath.
    const o=q=>[q[0]+m[0]*.75,q[1],q[2]+m[1]*.75];wallQuad(g,a,b,-.42,0,'#aaa598');g.quad([a[0],a[1]-.42,a[2]],[b[0],b[1]-.42,b[2]],[o(b)[0],b[1]-.42,o(b)[2]],[o(a)[0],a[1]-.42,o(a)[2]],'#55524b');wallQuad(g,o(a),o(b),-A-.1,-.4,'#3f3d39');
    const n=Math.max(1,Math.round(l/4.5)),r=Math.atan2(-(b[2]-a[2]),b[0]-a[0]);for(let i=0;i<n;i++){const t=(i+.5)/n;g.bx(lerp(a[0],b[0],t)+m[0]*.42,lerp(a[1],b[1],t)-A-.1,lerp(a[2],b[2],t)+m[1]*.42,.75,A-.3,.6,'#b3aea1',{ry:r})}
   }else wallQuad(g,a,b,-A-(U?0:.1),0,U?'#77716a':'#8f8a80',U?.7:1);
   g.quad([a[0],a[1]+LIFT,a[2]],[b[0],b[1]+LIFT,b[2]],[b[0]+m[0]*w,b[1]+LIFT,b[2]+m[1]*w],[a[0]+m[0]*w,a[1]+LIFT,a[2]+m[1]*w],f.edge||'#e2ba34');if(k!==1)shade(g,k);
   g.quad([a[0],a[1]+LIFT+.004,a[2]],[b[0],b[1]+LIFT+.004,b[2]],[b[0]+m[0]*.07,b[1]+LIFT+.004,b[2]+m[1]*.07],[a[0]+m[0]*.07,a[1]+LIFT+.004,a[2]+m[1]*.07],'#d7d4ca');if(k!==1)shade(g,k)
  }
  yield;let sinceName=0;
  for(const [kind,h,line] of st.W){yield;const pts=kind==='t'?clear(st,line):kind==='f'&&!U?short(line):line;if(kind==='t'&&L)Tilework.run(skin,L,L.name||nameOf(st),pts,h,h<=3,(a,b)=>inward(st,a,b),k);
  else for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<.02)continue;
   if(kind==='t'){
    // Tile, a colour band, tile, and a dark base.
    const hall=h<=3,z=hall?1.95:2.45,w=.34,tc=hall?col(f.mezzTile||f.tile||'cream'):tile,bc=hall?col(f.mezzBand||f.band||'#b4602e'):band,lo=f.base?.62:.18,n0=inward(st,a,b);
    wallQuad(g,a,b,0,lo,f.base?col(f.base):'#3f4042',k);wallQuad(g,a,b,lo,z,tc,k);
    if(f.band2&&!hall){wallQuad(g,a,b,z,z+w*.5,col(f.band2),k);wallQuad(g,a,b,z+w*.5,z+w,bc,k)}else wallQuad(g,a,b,z,z+w,bc,k);
    wallQuad(g,a,b,z+w,h,f.upper&&!hall?col(f.upper):tc,k*.92);
    if(f.stripe&&!hall)for(let t=.6;t<l;t+=1.2){const x=lerp(a[0],b[0],t/l)+n0[0]*.006,y=lerp(a[1],b[1],t/l),z0=lerp(a[2],b[2],t/l)+n0[1]*.006,ux=(b[0]-a[0])/l*.11,uz=(b[2]-a[2])/l*.11;g.quad([x-ux,y+lo,z0-uz],[x+ux,y+lo,z0+uz],[x+ux,y+z,z0+uz],[x-ux,y+z,z0-uz],col(f.stripe));if(k!==1)shade(g,k)}
    for(let y=.18+.62;y<z;y+=.62){const n=inward(st,a,b,.03);g.quad([a[0]+n[0]*.004,a[1]+y,a[2]+n[1]*.004],[b[0]+n[0]*.004,b[1]+y,b[2]+n[1]*.004],[b[0]+n[0]*.004,b[1]+y+.012,b[2]+n[1]*.004],[a[0]+n[0]*.004,a[1]+y+.012,a[2]+n[1]*.004],'#8f8a7f');shade(g,.8)}
    sinceName+=l;
    if(l>3.2&&sinceName>15){sinceName=0;const n=inward(st,a,b),ry=Math.atan2(n[0],n[1]);hang(c.grp,sign(nameOf(st),{...lookup}),(a[0]+b[0])/2+n[0]*.02,(a[1]+b[1])/2+1.62,(a[2]+b[2])/2+n[1]*.02,ry,Math.min(4.4,l-.4),true,false);
     // An advertising panel beside it now and then.
    }
   }else if(kind==='w')wallQuad(g,a,b,0,h,'#b9b3a6',k*.9);
   else if(kind==='r')railing(g,a,b,h,'#55706f');
   else if(kind==='f')fence(g,a,b,f)
  }}
  yield;for(const [x,y,z,h,isl] of st.C)if(U)column(g,st,x,y,z,h,isl,band,k,L,skin);
  for(const q of st.st){yield;stair(c,g,up,st,q,k,tile,skin,L)}
  yield;
  if(U)below(c,g,st,k,lookup);else {above(c,g,st,lookup);yield;bank(g,st)}
  yield;skin.add(c.grp);yield;
  const mat=U?Rails.lit:MAT.vc;
  if(g.p.length){const m=new T.Mesh(g.geo(),mat);if(!U)m.castShadow=m.receiveShadow=true;m.name='Station';c.grp.add(m)}
  c.top=new T.Group();if(up.p.length){const m=up.mesh(MAT.vc);m.name='Station entrance';c.top.add(m)}
  for(const m of c.signs||[])c.top.add(m);c.out?.add(c.top);
  c.grp.add(c.top);return c
 }
 function bank(g,st){
  const f=st.fact,face=f.bank||'#a39d90',cap=f.bankCap||'#bdb8ac',foe=(x,z)=>st.st.some(q=>{const u=x-q.x0,v=z-q.z0,t=u*q.tx+v*q.tz,o=u*q.nx+v*q.nz;return t>-.4&&t<q.l+.4&&Math.abs(o)<q.hw+.15});
  const run=(a,b,ha,hb,n)=>{
   // a, b: floor corners; ha, hb: rise of the land behind; n: away from the platform.
   if(Math.max(ha,hb)<.1||foe((a[0]+b[0])/2+n[0]*.3,(a[2]+b[2])/2+n[1]*.3))return;
   const at=(q,o,h)=>[q[0]+n[0]*o,q[1]+h,q[2]+n[1]*o],A=Math.max(0,ha)+(ha>.5?.14:.02),B=Math.max(0,hb)+(hb>.5?.14:.02);
   g.quad(at(a,0,-.3),at(b,0,-.3),at(b,0,B),at(a,0,A),face);if(f.bankBase&&Math.min(A,B)>1.1)g.quad(at(a,-.02,0),at(b,-.02,0),at(b,-.02,1),at(a,-.02,1),f.bankBase);
   g.quad(at(a,-.05,A-.16),at(b,-.05,B-.16),at(b,-.05,B),at(a,-.05,A),cap);g.quad(at(a,-.05,A),at(b,-.05,B),at(b,.4,B),at(a,.4,A),cap);g.quad(at(a,.4,A),at(b,.4,B),at(b,.4,B-1),at(a,.4,A-1),face);
   // Joints of the poured wall.
   if(Math.min(A,B)>.6)g.quad(at(a,-.012,0),at(a,-.012,A-.16),[...at(a,-.012,A-.16)].map((v,i)=>v+(b[i]-a[i])*(i===1?0:.01)),[...at(a,-.012,0)].map((v,i)=>v+(b[i]-a[i])*(i===1?0:.01)),'#7f7a70')
  };
  for(const p of st.P){
   const n=p.c.length,pt=(k,e)=>{const m=side(p,k),o=e*p.w[k]/2;return [p.c[k][0]+m[0]*o,p.c[k][2]+p.up,p.c[k][1]+m[1]*o]};
   if(!p.isl)for(let i=1;i<n;i++){
    // Two metres at a time, so the wall follows the bank.
    const a=pt(i-1,1),b=pt(i,1),m0=side(p,i-1),m1=side(p,i),hs=[0,1,2,3].map(j=>{const f=j/3,x=lerp(a[0],b[0],f),z=lerp(a[2],b[2],f),mx=lerp(m0[0],m1[0],f),mz=lerp(m0[1],m1[1],f);return Math.max(...[.1,.45].map(o=>Rebuild.surface(x+mx*o,z+mz*o)))-lerp(a[1],b[1],f)});
    for(let j=0;j<3;j++){const q=f=>a.map((v,k)=>lerp(v,b[k],f));run(q(j/3),q((j+1)/3),hs[j],hs[j+1],m0)}
   }
   for(const [k,d] of[[0,-1],[n-1,1]]){
    const m=side(p,k),t=[m[1]*p.g*d,-m[0]*p.g*d],a=pt(k,-.8),b=pt(k,1),up=q=>Math.max(...[.1,.45].map(o=>Rebuild.surface(q[0]+t[0]*o,q[2]+t[1]*o)))-q[1];
    run(a,b,up(a),up(b),t)
   }
  }
 }
 function fence(g,a,b,f){
  // Beside a bank the railing stands on the wall that holds it.
  const lift=q=>{const h=Math.max(...[[.3,0],[-.3,0],[0,.3],[0,-.3]].map(([x,z])=>Rebuild.surface(q[0]+x,q[2]+z)))-q[1];return h>.35?h+.12:0};
  const A=lift(a),B=lift(b);if(A||B){a=[a[0],a[1]+A,a[2]];b=[b[0],b[1]+B,b[2]]}
  const c=f.fence||'#59666a';
  if(f.wind){wallQuad(g,a,b,.12,1.06,'#8fa3a8');g.rod(V3(a[0],a[1]+1.1,a[2]),V3(b[0],b[1]+1.1,b[2]),.035,c);return}
  railing(g,a,b,1.1,c,Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/1.8)));
  const l=Math.hypot(b[0]-a[0],b[2]-a[2]);for(let s=.15;s<l;s+=.3){const t=s/l;g.bx(lerp(a[0],b[0],t),lerp(a[1],b[1],t)+.18,lerp(a[2],b[2],t),.014,.9,.014,c)}
 }
 function column(g,st,x,y,z,h,isl,band,k,L,skin){
  const q=near(st,x,z),ry=q?.ry??0,f=st.fact;
  if(L&&(L.post||L.stripes)){const w=Math.min(L.wide||.44,(q?.w||3)*.2);Tilework.column(skin,L,x,y,z,h,w,ry,k);return}
  if(L?.round){
   // Cast iron of 1907: a broad green foot, a slim white shaft, a flared head.
   const [lo,hi]=L.round;g.cyl(x,y,z,.3,.12,lo,{hi:1});g.cyl(x,y+.12,z,.22,.18,lo,{hi:1});g.cyl(x,y+.3,z,.16,.95,lo,{hi:1});g.cyl(x,y+1.25,z,.2,.1,lo,{hi:1});g.cyl(x,y+1.35,z,.12,h-1.75,hi,{hi:1});g.cyl(x,y+h-.4,z,.2,.12,hi,{hi:1});g.cyl(x,y+h-.28,z,.3,.28,hi,{hi:1});return}
  if(L?.steel){const w=L.wide?.5:.42;g.bx(x,y,z,w,h,w,'#a3a9ab',{ry});shade24(g,k);g.bx(x,y,z,w+.05,.14,w+.05,'#3f4042',{ry});return}
  if(L?.alt){g.bx(x,y,z,.36,h,.36,L.alt[Math.abs(Math.round(x*.7+z*.9))%2],{ry});shade24(g,k);return}
  if(L?.drum){g.cyl(x,y,z,.36,h-.75,'#a8998c',{hi:1});for(let i=0;i<4;i++)g.cyl(x,y+h-.75+i*.16,z,.4+i*.17,.17,L.drum,{hi:1});return}
  const c=col(f.columnColor||(st.m==='T'?'#7a8b7c':band)),lo=f.columnLow&&col(f.columnLow),top=f.columnTop&&col(f.columnTop);
  if(f.column==='round'){g.cyl(x,y,z,.27,h,c,{hi:1});g.cyl(x,y,z,.32,.14,'#3f4042',{hi:1});g.cyl(x,y+h-.22,z,.34,.22,'#a39f95',{hi:1})}
  else if(f.column==='beam'){
   // A riveted steel I-beam: web, two flanges, base plate.
   const s=Math.sin(ry),o=Math.cos(ry),t=.2;g.bx(x,y,z,.05,h,.34,c,{ry});shade24(g,k);for(const e of[-t,t]){g.bx(x+s*e,y,z+o*e,.3,h,.05,c,{ry});shade24(g,k);if(lo){g.bx(x+s*e*1.14,y,z+o*e*1.14,.31,1.1,.03,lo,{ry});shade24(g,k)}}
   g.bx(x,y,z,.52,.05,.6,'#3f4042',{ry});g.bx(x,y+h-.3,z,.4,.3,.62,c,{ry});shade24(g,k)
  }else{
   const w=isl?.42:.34,d=isl?.42:.5;g.bx(x,y,z,w,h,d,c,{ry});shade24(g,k);
   if(lo){g.bx(x,y,z,w+.02,h*.33,d+.02,lo,{ry});shade24(g,k)}
   if(top){g.bx(x,y+2.3,z,w+.02,.16,d+.02,top,{ry});shade24(g,k)}
   for(let v=.62;v<2.6;v+=.62){g.box(x,y+v,z,w+.012,.014,d+.012,'#8f8a7f',{ry});shade24(g,k*.8)}
   g.bx(x,y,z,w+.08,.16,d+.08,'#3f4042',{ry})
  }
  if(isl)g.bx(x,y+1.45,z,.45,.24,.45,'#ece7d8',{ry})
 }
 const shade24=(g,k)=>{const n=g.c.length;for(let i=n-72;i<n;i++)g.c[i]*=k};
 // The platform's own axis near a point.
 function near(st,x,z){
  let best=null,d=1e9;
  for(const p of st.P)for(let i=0;i<p.c.length;i++){const q=p.c[i],e=(q[0]-x)**2+(q[1]-z)**2;if(e<d){d=e;const a=p.c[Math.max(0,i-1)],b=p.c[Math.min(p.c.length-1,i+1)];best={p,i,ry:Math.atan2(-(b[1]-a[1]),b[0]-a[0]),w:p.w[i],y:q[2]}}}
  return best
 }
 const inside=(st,x,z)=>{for(const [k,t] of st.tri)if(flat.has(k))for(const [a,b,c] of t){const s=(p,q)=>(q[0]-p[0])*(z-p[2])-(q[2]-p[2])*(x-p[0]),u=s(a,b),v=s(b,c),w=s(c,a);if(Math.min(u,v,w)>=-1e-6||Math.max(u,v,w)<=1e-6)return true}return false};
 // A platform's end wall stops short of the edge. On a curve a car cuts up to .26 m over it.
 const ROOM=.35;
 function clear(st,pts){
  const at=pts.map(p=>[...p]),far=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2]);
  if(at.reduce((l,p,i)=>i?l+far(p,at[i-1]):0,0)<1)return pts;
  // The wall may stand on the track bed, a platform's height below the edge.
  const edge=(p,d)=>st.E.some(e=>e.some((q,i)=>{if(!i)return false;const r=e[i-1],x=q[0]-r[0],z=q[2]-r[2],n=Math.hypot(x,z);if(n<.05||q[1]-p[1]<-.6||q[1]-p[1]>1.6||Math.abs(x*d[0]+z*d[1])/n>.5)return false;const t=clamp(((p[0]-r[0])*x+(p[2]-r[2])*z)/n/n,0,1);return Math.hypot(r[0]+x*t-p[0],r[2]+z*t-p[2])<.2}));
  for(let k=0;k<2;k++,at.reverse()){
   const a=at[0],b=at.find(p=>far(a,p)>.3);if(!b)continue;
   if(!edge(a,[(b[0]-a[0])/far(a,b),(b[2]-a[2])/far(a,b)]))continue;
   let r=ROOM;while(at.length>2&&far(at[0],at[1])<=r){r-=far(at[0],at[1]);at.shift()}
   const l=far(at[0],at[1]),f=Math.min(r,l*.9)/l;at[0]=at[0].map((v,i)=>lerp(v,at[1][i],f))
  }
  return at
 }
 // A fence across an open platform's end stops where a car would brush it.
 function short(pts){
  const at=pts.map(p=>[...p]),hit=p=>Rails.below(p[0],p[1]+1,p[2],1.95,0);
  for(let k=0;k<2;k++,at.reverse()){
   const [a,b]=at,l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<.3||!hit(a))continue;
   for(let s=.1;s<Math.min(1.2,l-.1);s+=.1){const p=a.map((v,i)=>lerp(v,b[i],s/l));if(!hit(p)){at[0]=p;break}}
  }
  return at
 }
 function inward(st,a,b){
  const l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,nx=-(b[2]-a[2])/l,nz=(b[0]-a[0])/l,x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
  return inside(st,x+nx*.3,z+nz*.3)?[nx,nz]:[-nx,-nz]
 }
 /* The railing round a street stair, by its period: ornate 1928 cast iron on
    Broad Street, streamlined 1938 on South Broad, flat 1950s panels on
    Market and the trolley line, glass at the rebuilt ones. */
 function guard(g,a,b,kind,c){
  const l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<.05)return;const ry=Math.atan2(-(b[2]-a[2]),b[0]-a[0]),at=(t,y)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)+y,lerp(a[2],b[2],t)],bar=(y,r)=>g.rod(V3(...at(0,y)),V3(...at(1,y)),r,c,{t:'cyl6'});
  if(kind==='glass'){
   for(const y of[.06,1.02])bar(y,.03);const m=at(.5,.12),dy=b[1]-a[1];g.quad(at(0,.1),at(1,.1),at(1,.98),at(0,.98),'#9fbcc4');g.quad(at(1,.1),at(0,.1),at(0,.98),at(1,.98),'#9fbcc4');for(const t of[0,1]){const q=at(t,0);g.bx(q[0],q[1],q[2],.07,1.08,.07,c,{ry})}return
  }
  if(kind==='panel'){
   // Cast panels between round posts.
   for(const t of[0,1]){const q=at(t,0);g.cyl(q[0],q[1],q[2],.055,1.08,c);g.sph(q[0],q[1]+1.1,q[2],.07,c)}
   bar(1.0,.035);for(const [y,h] of[[.1,.32],[.5,.38]])for(const f of[0,1]){const A=at(.05,y),B=at(.95,y),C=at(.95,y+h),D=at(.05,y+h);f?g.quad(A,B,C,D,c):g.quad(B,A,D,C,c)}
   return
  }
  if(kind==='deco'){for(const y of[.14,.34,.54,.74])bar(y,.022);bar(.98,.045);const n=Math.max(1,Math.round(l/1.5));for(let i=0;i<=n;i++){const q=at(i/n,0);g.bx(q[0],q[1],q[2],.12,1.02,.12,c,{ry});g.bx(q[0],q[1]+1.02,q[2],.07,.07,.07,'#cfd4d3',{ry})}return}
  // Ornate: square newels with balls, close balusters, rings under the rail.
  const n=Math.max(1,Math.round(l/1.7));for(let i=0;i<=n;i++){const q=at(i/n,0);g.bx(q[0],q[1],q[2],.11,1.0,.11,c,{ry});g.sph(q[0],q[1]+1.07,q[2],.08,c)}
  bar(.1,.022);bar(.72,.018);bar(.95,.035);const m=Math.round(l/.17);for(let i=0;i<m;i++){const q=at((i+.5)/m,.1);g.bx(q[0],q[1],q[2],.018,.62,.018,c,{ry});if(i%2===0)g.bx(q[0],q[1]+.67,q[2],.13,.13,.018,c,{ry,rz:.785})}
 }
 function mouth(g,st,q,p,ground,kind,c,ry){
  const yh=q.y1,w=q.hw+.1,at=(s,v,y)=>p(s,v,y);
  if(kind==='glass'){
   // A steel frame with a glass roof rising with the stair.
   const h=2.75,hs=[0,.34,.67,1];for(const f of hs)for(const v of[-w,w]){const a=at(q.l*f,v,0),y=ground(q.l*f);g.bx(a[0],y,a[2],.1,h+.35*f,.1,c,{ry})}
   const e=w+.25,A=ground(0)+h,B=ground(q.l)+h+.35;g.quad(at(-.3,-e,A),at(-.3,e,A),at(q.l+.5,e,B),at(q.l+.5,-e,B),'#86a3ab');g.quad(at(-.3,e,A-.02),at(-.3,-e,A-.02),at(q.l+.5,-e,B-.02),at(q.l+.5,e,B-.02),'#6d878e');
   for(const v of[-e,e])g.rod(V3(...at(-.3,v,A)),V3(...at(q.l+.5,v,B)),.07,c);g.rod(V3(...at(q.l+.5,-e,B)),V3(...at(q.l+.5,e,B)),.07,c);
   g.quad(at(-.1,-w,ground(0)+1.1),at(-.1,w,ground(0)+1.1),at(-.1,w,A-.1),at(-.1,-w,A-.1),'#9fbcc4');return
  }
  if(kind==='shed'||kind==='kiosk'){
   // Roofed stair house: cast-iron posts, brackets and a hipped roof.
   const h=2.7,top=ground(q.l)+h,dark=kind==='shed'?'#1d3527':'#3a2c22',e=w+.45,n=4;for(let i=0;i<=n;i++)for(const v of[-w,w]){const s=q.l*i/n,a=at(s,v,0),y=ground(s);g.bx(a[0],y,a[2],.13,top-y,.13,c,{ry});if(i<n){const r=at(q.l*(i+1)/n,v,0),yy=y+1.1;g.quad([a[0],yy,a[2]],[r[0],yy,r[2]],[r[0],top-.35,r[2]],[a[0],top-.35,a[2]],'#a9c0c0');g.quad([r[0],yy,r[2]],[a[0],yy,a[2]],[a[0],top-.35,a[2]],[r[0],top-.35,r[2]],'#a9c0c0')}}
   const R=[at(-.45,-e,top),at(-.45,e,top),at(q.l+.45,e,top),at(q.l+.45,-e,top)],a=at(1.0,0,top+.85),b=at(q.l-1.0,0,top+.85);g.quad(R[0],R[1],a,a,dark);g.quad(R[1],R[2],b,a,dark);g.quad(R[2],R[3],b,b,dark);g.quad(R[3],R[0],a,b,dark);g.quad(R[3],R[2],R[1],R[0],'#cfc9b8');
   for(let i=0;i<4;i++)g.rod(V3(...R[i]),V3(...R[(i+1)%4]),.08,c);return
  }
  const lamp=kind==='ornate';
  for(const v of[-w,w]){
   const a=at(q.l-.05,v,0);
   if(lamp){g.bx(a[0],yh-.1,a[2],.42,.55,.42,'#aaa39a',{ry});g.cyl(a[0],yh+.45,a[2],.11,.3,c);g.cyl(a[0],yh+.7,a[2],.06,2.1,c);for(const y of[.75,1.7,2.7])g.cyl(a[0],yh+y,a[2],.1,.09,c);g.sph(a[0],yh+3.03,a[2],.24,'#f6f0dc',{});g.cyl(a[0],yh+3.24,a[2],.07,.12,c)}
   else if(kind==='deco'){g.bx(a[0],yh-.1,a[2],.38,1.35,.38,'#aaa39a',{ry});g.bx(a[0],yh+1.25,a[2],.26,.3,.26,'#aaa39a',{ry});g.bx(a[0],yh+1.5,a[2],.09,1.25,.09,c,{ry});g.bx(a[0],yh+2.7,a[2],.24,.5,.24,'#f6f0dc',{ry});g.bx(a[0],yh+3.2,a[2],.3,.06,.3,c,{ry})}
   else{g.cyl(a[0],yh-.1,a[2],.07,3.0,c);g.sph(a[0],yh+3.02,a[2],.17,'#f6f3e6',{})}
  }
 }
 function stair(c,g,up,st,q,k,tile,skin,L){
  const p=steps(g,q,q.kind==='s'?.85:k,{color:q.kind==='s'&&st.n==='Suburban Station'?'#6d5148':q.kind==='i'&&L?.stairs||(st.u?'#a19d92':'#a8a59b')}),slope=(q.y1-q.y0)/q.l;
  if(q.kind==='i'){for(const v of[-q.hw+.06,q.hw-.06])g.rod(V3(...p(0,v,q.y0+.95)),V3(...p(q.l,v,q.y1+.95)),.028,'#d5d9da');
   for(const v of[-q.hw,q.hw])g.quad(p(0,v,q.y0-.3),p(0,v,q.y0+.08),p(q.l,v,q.y1+.08),p(q.l,v,q.y1-.3),'#5f6d70');
   // A closed soffit, so the flight reads as solid from the platform.
   g.quad(p(0,-q.hw,q.y0-.3),p(0,q.hw,q.y0-.3),p(q.l,q.hw,q.y1-.3),p(q.l,-q.hw,q.y1-.3),'#8c887e');shade(g,.7);return}
  if(q.kind==='o'||q.kind==='r'){
   const n=Math.ceil(q.l/3),c2=st.fact.fence||'#59666a';
   for(const v of[-q.hw,q.hw]){
    const a=p(0,v,q.y0),b=p(q.l,v,q.y1);railing(g,a,b,1.05,c2);
    // Sides go down to the ground, or stand on posts when high.
    for(let i=0;i<n;i++){const s=q.l*i/n,e=q.l*(i+1)/n,A=p(s,v,lerp(q.y0,q.y1,i/n)),B=p(e,v,lerp(q.y0,q.y1,(i+1)/n)),ga=Rebuild.surface(A[0],A[2])??A[1],gb=Rebuild.surface(B[0],B[2])??B[1],high=Math.max(A[1]-ga,B[1]-gb)>2.4;
     g.quad([A[0],high?A[1]-.35:Math.min(A[1],ga-.1),A[2]],[B[0],high?B[1]-.35:Math.min(B[1],gb-.1),B[2]],B,A,q.kind==='r'?'#98948a':'#85817a');
     if(high&&i%2===0)g.bx(A[0],ga-.2,A[2],.16,A[1]-ga+.1,.16,c2)}
   }
   const lowEnd=q.y0<q.y1?0:q.l;
   for(let i=0;i<4;i++){const f=(i+.5)/4,s=q.l*f,y=lerp(q.y0,q.y1,f),a=p(q.l*i/4,0,0),b=p(q.l*(i+1)/4,0,0),low=Math.min(q.y0,q.y1);if(y-low<3)solid(c,a,b,q.hw,low-1,y-.5,'station steps')}
   return
  }
  // A street entrance: tiled shaft, kerb, rails on three sides, a sign on posts.
  const own=Entrances.of(st),ground=s=>{const [x,,z]=p(s,0,0);return Rebuild.dem?.(x,z)??Rebuild.surface(x,z)??q.y1},n=6,kind=st.fact.entry||'panel',green=st.fact.entryColor||{ornate:'#24432f',deco:'#46565c',panel:'#3f5a4a',shed:'#24432f',kiosk:'#4a3a2c',glass:'#7c868b'}[kind],stone=kind==='ornate'||kind==='deco'?'#aaa39a':'#b9b6ab';
  for(const v of[-q.hw,q.hw]){
   const e=Math.sign(v);
   for(let i=0;i<n;i++){
    const s=q.l*i/n,t=q.l*(i+1)/n,a=lerp(q.y0,q.y1,i/n),b=lerp(q.y0,q.y1,(i+1)/n),A=ground(s),B=ground(t);
    if(!Entrances.shafted(own)){g.quad(p(s,v,a-.25),p(t,v,b-.25),p(t,v,B+.02),p(s,v,A+.02),tile);shade(g,lerp(.62,.95,i/n))}
    if(Entrances.shafted(own))continue;
    const w=v+e*.2;up.quad(p(s,v,A-.4),p(s,v,A+.17),p(t,v,B+.17),p(t,v,B-.4),stone);up.quad(p(s,w,A-.4),p(s,w,A+.17),p(t,w,B+.17),p(t,w,B-.4),stone);up.quad(p(s,v,A+.17),p(s,w,A+.17),p(t,w,B+.17),p(t,v,B+.17),'#cbc8bd');
    if(!own)guard(up,p(s,v+e*.1,A+.17),p(t,v+e*.1,B+.17),kind,green)
   }
   g.rod(V3(...p(0,v-e*.08,q.y0+.92)),V3(...p(q.l,v-e*.08,q.y1+.92)),.028,'#d5d9da');
   solid(c,p(0,v+e*.1,0),p(q.l,v+e*.1,0),.1,Math.min(ground(0),ground(q.l))-.3,Math.max(ground(0),ground(q.l))+1.2,'station rail')
  }
  const top=ground(0),lid=q.y0+(st.mezz!==null?2.6:2.7);
  g.quad(p(0,-q.hw,lid),p(0,q.hw,lid),p(0,q.hw,top+.02),p(0,-q.hw,top+.02),tile);shade(g,.7);
  if(!own)guard(up,p(-.1,-q.hw-.1,top+.17),p(-.1,q.hw+.1,top+.17),kind,green);up.quad(p(0,-q.hw-.2,top-.3),p(0,q.hw+.2,top-.3),p(0,q.hw+.2,top+.17),p(0,-q.hw-.2,top+.17),'#b9b6ab');up.quad(p(0,-q.hw-.2,top+.17),p(0,q.hw+.2,top+.17),p(-.2,q.hw+.2,top+.17),p(-.2,-q.hw-.2,top+.17),'#cbc8bd');
  solid(c,p(-.1,-q.hw-.1,0),p(-.1,q.hw+.1,0),.1,top-.3,top+1.2,'station rail');
  const yh=q.y1,ry=Math.atan2(q.tx,q.tz);
  if(own){c.out??=new Tilework.Skin();Entrances.draw(own,{st,q,p,ground,up,g,skin:c.out,ry:Math.atan2(-q.tz,q.tx),name:nameOf(st)});return}
  mouth(up,st,q,p,ground,kind,green,ry);
  const s=sign(nameOf(st),look(st)),a=p(q.l-.1,0,0),G=new T.Group();hang(G,s,a[0],yh+2.62,a[2],ry,2.05,false);(c.signs??=[]).push(G)
 }
 function below(c,g,st,k,lookup){
  // Lights, hanging names, benches and litter bins along every platform.
  const H=Rails.CEIL[st.m],L=Tilework.of(st);
  st.P.forEach((p,pi)=>{
   let s=0;
   for(let i=1;i<p.c.length-1;i++){
    const a=p.c[i],b=p.c[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),y=a[2];s+=l;
    const nx=Math.sin(ry),nz=Math.cos(ry),w=p.w[i];
    const ok=(x,z,m)=>st.st.every(q=>{const u=x-q.x0,v=z-q.z0,t=u*q.tx+v*q.tz,o=u*q.nx+v*q.nz;return t<-m||t>q.l+m||Math.abs(o)>q.hw+m});
    for(const o of p.isl&&w>5?[-w/4,w/4]:[0]){const x=a[0]+nx*o,z=a[1]+nz*o;if(ok(x,z,.4)){g.box(x,y+H-.07,z,2.6,.1,.18,st.fact.light||'#fffbe8',{ry});g.box(x,y+H-.03,z,2.7,.05,.3,'#8b8d8c',{ry})}}
    if(w>1.6){const f={slats:L?.slats||st.fact.slats,strips:L?.strips||st.fact.strips},x0=(a[0]+b[0])/2,z0=(a[1]+b[1])/2;if(f.slats&&ok(x0,z0,.6))for(let o=-w/2+.35;o<w/2-.2;o+=.42)if(Math.abs(Math.abs(o)-(p.isl&&w>5?w/4:0))>.24){g.box(x0+nx*o,y+H-.13,z0+nz*o,l,.03,.3,f.slats,{ry});shade24(g,.8)}
     if(f.strips)for(const o of[-w/2+.12,w/2-.12])if(ok(x0+nx*o,z0+nz*o,.3)){g.box(x0+nx*o,y+H-.2,z0+nz*o,l,.26,.1,f.strips,{ry});shade24(g,.9)}}
    if(i%4===2&&ok(a[0],a[1],1.6))hang(c.grp,sign(nameOf(st),lookup),a[0],y+p.up+2.42,a[1],ry+Math.PI/2,Math.min(2.7,w-.6),true);
    if(i%6===4&&ok(a[0],a[1],1.5)){
     const back=p.isl?0:p.g*(w/2-.42);let x=a[0]+nx*back,z=a[1]+nz*back;const Y=y+p.up,tx=Math.cos(ry),tz=-Math.sin(ry);
     // Slide along the platform until no column stands in the bench or the bin beside it.
     const slot=[0,.8,-.8,1.6,-1.6,2.4,-2.4].find(s=>st.C.every(q=>{const u=q[0]-x-tx*s,v=q[2]-z-tz*s,o=u*tx+v*tz;return o<-1.35||o>2.55||Math.abs(u*nx+v*nz)>.62}));if(slot===undefined)continue;x+=tx*slot;z+=tz*slot;
     g.box(x,Y+.44,z,1.9,.07,.42,L?.bench||'#7d5b3d',{ry});if(L?.bench&&!p.isl)g.box(x+nx*p.g*.2,Y+.74,z+nz*p.g*.2,1.9,.5,.05,L.bench,{ry});for(const e of[-.8,.8])g.bx(x+Math.cos(ry)*e,Y,z-Math.sin(ry)*e,.07,.42,.36,'#3c3f41',{ry});
     g.bx(x+Math.cos(ry)*1.9,Y,z-Math.sin(ry)*1.9,.46,.86,.46,'#4c5b57',{ry});block(c,x,z,1,.25,ry,Y)
    }
   }
  });
  if(st.mezz!==null&&st.mezz!==undefined)hall(c,g,st,k,lookup)
 }
 const block=(c,x,z,w,d,ry,y)=>{const o=addCol(x,z,w,d,ry,'station');o.y0=y-.2;o.y1=y+1.3;c.col.push(o)};
 function hall(c,g,st,k,lookup){
  // Fare line, booth and lights on the mezzanine.
  const y=st.mezz,q=near(st,st.c[0],st.c[1]),ry=q.ry,tx=Math.cos(ry),tz=-Math.sin(ry),nx=Math.sin(ry),nz=Math.cos(ry),pt=(s,v)=>[st.c[0]+tx*s+nx*v,st.c[1]+tz*s+nz*v];
  const free=(x,z,m)=>floorAt(st,x,z,y)&&[[m,0],[-m,0],[0,m],[0,-m]].every(([a,b])=>floorAt(st,x+a,z+b,y));
  for(let s=-130;s<=130;s+=6)for(let v=-24;v<=24;v+=4){const [x,z]=pt(s,v);if(free(x,z,1.1)){g.box(x,y+2.53,z,1.7,.07,.2,'#fffbe8',{ry});}}
  for(const s of[0,-2,2,-4,4]){
   const [x,z]=pt(s,0);if(!free(x,z,1.9))continue;
   g.bx(x,y,z,2.3,1.05,1.7,'#4e5f6b',{ry});g.bx(x,y+1.05,z,2.2,1.0,1.6,'#a9c1c9',{ry});g.bx(x,y+2.05,z,2.4,.3,1.8,'#39454d',{ry});block(c,x,z,1.15,.85,ry,y);
   hang(c.grp,sign('Fares  ·  Information',{bg:'#1d3f73'}),x,y+2.22,z,ry,1.9,true);break
  }
  // Fare gates: a row across the hall on each side of the booth.
  for(const e of[-1,1])for(let s=5;s<14;s+=1.5){
   const row=[];for(let v=-14;v<=14;v+=.95){const [x,z]=pt(e*s,v);if(free(x,z,.35))row.push([x,z])}
   if(row.length<4)continue;
   for(const [x,z] of row){g.bx(x,y,z,1.35,1.0,.24,'#c3c9cb',{ry});g.box(x,y+1.02,z,1.25,.05,.2,'#2b3034',{ry});g.box(x+tx*e*.5,y+1.06,z+tz*e*.5,.16,.05,.14,'#2fbf5a',{ry})}
   break
  }
  let n=0;for(let s=-60;s<=60&&n<3;s+=3)for(const v of[-6,6]){const [x,z]=pt(s,v);if(n<3&&free(x,z,1)&&!free(x+nx*Math.sign(v)*1.6,z+nz*Math.sign(v)*1.6,.1)){n++;g.bx(x+nx*Math.sign(v)*.4,y,z+nz*Math.sign(v)*.4,.9,1.85,.6,'#2c4a7c',{ry});g.box(x+nx*Math.sign(v)*.08,y+1.35,z+nz*Math.sign(v)*.08,.5,.34,.04,'#9fd8ff',{ry})}}
 }
 const floorAt=(st,x,z,y)=>{for(const v of cells.get(bin(x,z))||[])if(v.st===st&&Math.abs(v.f[0][1]-y)<.1){const [a,b,c]=v.f,s=(p,q)=>(q[0]-p[0])*(z-p[2])-(q[2]-p[2])*(x-p[0]),u=s(a,b),w=s(b,c),t=s(c,a);if(Math.min(u,w,t)>=0||Math.max(u,w,t)<=0)return true}return false};
 /* Waiting shelters: bronze and glass, green steel, painted block, or a small
    gabled hut of boards. q(along, across, up), s: the side its back stands on. */
 function shelter(g,q,f,s,post,ry){
  const kind=f.shelter,two=(a,b,c,d,k)=>{g.quad(a,b,c,d,k);g.quad(b,a,d,c,k)},glass=kind==='glass',fr=glass?'#2c3133':post,wall={glass:'#a9babd',green:'#1f4a3e',block:'#5f7442',gable:post}[kind],L=2.5,D=.85;
  two(q(-L,s*D,.12),q(L,s*D,.12),q(L,s*D,2.3),q(-L,s*D,2.3),wall);for(const e of[-L,L])two(q(e,-s*D*(glass?.4:1),.12),q(e,s*D,.12),q(e,s*D,2.3),q(e,-s*D*(glass?.4:1),2.3),wall);
  for(const e of kind==='gable'?[-L,0,L]:[-L,-L/3,L/3,L])for(const v of[-D,D])g.rod(V3(...q(e,v,0)),V3(...q(e,v,2.4)),.05,fr,{t:'cyl6'});
  for(const v of[-D,D])g.rod(V3(...q(-L,v,2.35)),V3(...q(L,v,2.35)),.06,fr);
  if(kind==='gable'){const c=f.roofHut||f.roof,o=D+.5,E=L+.4;for(const v of[-o,o]){two(q(-E,v,2.2),q(E,v,2.2),q(E,0,3.25),q(-E,0,3.25),c)}for(const e of[-L,L])two(q(e,-D,2.4),q(e,D,2.4),q(e,0,3.15),q(e,0,3.15),f.gable||wall);for(const e of[-E,E])for(const v of[-o,o])g.rod(V3(...q(e,v,2.2)),V3(...q(e,0,3.25)),.05,'#e2dccb')}
  else{const R=[q(-L-.2,-D-.3,2.46),q(L+.2,-D-.3,2.46),q(L+.2,D+.2,2.38),q(-L-.2,D+.2,2.38)],up=R.map(v=>[v[0],v[1]+.1,v[2]]);two(...R,'#8d918d');two(...up,glass?'#3a4042':'#46584f');for(let i=0;i<4;i++)two(R[i],R[(i+1)%4],up[(i+1)%4],up[i],fr)}
  const b=q(0,s*D*.6,.46);g.box(b[0],b[1],b[2],3.6,.07,.4,f.bench||'#8a6844',{ry})
 }
 /* Open-air platforms: canopy, shelters, lamps, names, all sized from the real place. */
 function above(c,g,st,lookup){
  const f=st.fact,style=f.style||'plain',thick=style==='concrete',post=col(f.post||({victorian:'#2f5b45',modern:'#8d969a',plain:'#5b666a',concrete:'#b7b3a8'})[style]),dark=f.soffit,bench=f.bench||'#8a6844',roof=f.roof||({victorian:'#6a4d3a',modern:'#9aa5aa',plain:'#5c6669',concrete:'#c3bfb4'})[style];
  st.P.forEach((p,pi)=>{
   const n=p.c.length,cov=clamp(f.canopy??.35),mid=(n-1)/2,wide=Math.min(...p.w),roofed=i=>p.roof?p.roof.some(([a,b])=>i*6+3>a-1&&i*6+3<b+1):cov>0&&Math.abs(i+.5-mid)<=mid*cov,flights=st.st.filter(q=>q.kind==='i'),open=(x,z,m=1.1)=>flights.every(q=>{const u=x-q.x0,v=z-q.z0,t=u*q.tx+v*q.tz;return t<-m||t>q.l+m+2.4||Math.abs(u*q.nx+v*q.nz)>q.hw+m}),raised=(x,z)=>p.pad.length&&st.st.some(q=>q.kind==='r'&&Math.hypot((q.x0+q.x1)/2-x,(q.z0+q.z1)/2-z)<11);
   for(let i=0;i<n-1;i++){
    const a=p.c[i],b=p.c[i+1],ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),nx=Math.sin(ry),nz=Math.cos(ry),w=p.w[i],Y=a[2]+p.up,out=p.isl?0:p.g*(w/2-.35),under=roofed(i)&&!p.glass;if(p.glass)Outdoor.lattice(c,g,p,i,ry,nx,nz);if(raised((a[0]+b[0])/2,(a[1]+b[1])/2)&&!under)continue;
    const at=(q,o,h)=>[q[0]+nx*o,q[2]+p.up+h,q[1]+nz*o];
    if(under){
     const e=w<2?w/2-.38:w/2-.15,h=3.15; // cars overhang a low, narrow platform
     if(thick){const v=[at(a,-e,h),at(a,e,h),at(b,e,h),at(b,-e,h)],u=v.map(q=>[q[0],q[1]+.38,q[2]]);g.quad(u[0],u[1],u[2],u[3],roof);g.quad(v[3],v[2],v[1],v[0],roof);for(let j=0;j<4;j++)if(j===0&&roofed(i-1)||j===2&&roofed(i+1))continue;else g.quad(v[j],v[(j+1)%4],u[(j+1)%4],u[j],roof)}
     else if(p.isl&&style==='modern'){g.quad(at(a,-e,h+.5),at(a,0,h+.1),at(b,0,h+.1),at(b,-e,h+.5),roof);g.quad(at(a,0,h+.1),at(a,e,h+.5),at(b,e,h+.5),at(b,0,h+.1),roof)}
     else if(p.isl||style==='victorian'){g.quad(at(a,-e,h-.25),at(a,0,h+.35),at(b,0,h+.35),at(b,-e,h-.25),roof);g.quad(at(a,0,h+.35),at(a,e,h-.25),at(b,e,h-.25),at(b,0,h+.35),roof)}
     else{const s=p.g;g.quad(at(a,-s*e,h+.3),at(a,s*e,h),at(b,s*e,h),at(b,-s*e,h+.3),roof);g.quad(at(a,-s*e,h+.18),at(a,-s*e,h+.34),at(b,-s*e,h+.34),at(b,-s*e,h+.18),post)}
     if(dark&&!thick){const under=[[-e,h+(style==='modern'?p.isl?.46:-1:p.isl||style==='victorian'?-.29:-1)],[0,h+(style==='modern'?.06:.31)],[e,0]];if(under[0][1]>h-.5){const y0=under[0][1],y1=under[1][1];g.quad(at(b,-e,y0),at(b,0,y1),at(a,0,y1),at(a,-e,y0),dark);g.quad(at(b,0,y1),at(b,e,y0),at(a,e,y0),at(a,0,y1),dark)}else{const s=p.g;g.quad(at(b,-s*e,h+.26),at(b,s*e,h-.04),at(a,s*e,h-.04),at(a,-s*e,h+.26),dark)}}
     // Gable boards close the ends of a pitched canopy.
     if(f.gable&&style==='victorian')for(const [q,go] of[[a,!roofed(i-1)||i===0],[b,!roofed(i+1)||i===n-2]])if(go){const A=at(q,-e,h-.25),B=at(q,e,h-.25),C=at(q,0,h+.35);g.quad(A,B,C,C,f.gable);g.quad(B,A,C,C,f.gable);g.rod(V3(...A),V3(...C),.06,post);g.rod(V3(...C),V3(...B),.06,post);g.rod(V3(...A),V3(...B),.06,post)}
     if(f.ribs)for(let o=-e+.35;o<e-.1;o+=.95){const v=[at(a,o,h-.34),at(b,o,h-.34)],u=[at(a,o,h),at(b,o,h)];for(const k of[-.07,.07]){const m=q=>[q[0]+nx*k,q[1],q[2]+nz*k];g.quad(m(v[0]),m(v[1]),m(u[1]),m(u[0]),'#8f897b')}const m=k=>q=>[q[0]+nx*k,q[1],q[2]+nz*k];g.quad(m(-.07)(v[0]),m(.07)(v[0]),m(.07)(v[1]),m(-.07)(v[1]),'#7d776a')}
     if(f.truss)for(const s of[-1,1])for(let v=0;v<1;v+=.25){const q=(t,o,y)=>[lerp(a[0],b[0],t)+nx*o,Y+y,lerp(a[1],b[1],t)+nz*o];g.rod(V3(...q(v,s*.2,h-.62)),V3(...q(v+.125,s*(e-.2),h-.06)),.035,f.truss);g.rod(V3(...q(v+.125,s*(e-.2),h-.06)),V3(...q(v+.25,s*.2,h-.62)),.035,f.truss);if(v===0)g.rod(V3(...q(0,s*.2,h-.62)),V3(...q(1,s*.2,h-.62)),.05,f.truss)}
     if(f.closed&&!p.isl&&!st.st.some(q=>q.kind!=='i'&&Math.hypot(q.x0-(a[0]+b[0])/2,q.z0-(a[1]+b[1])/2)<5)){const o=p.g*(w/2-.12);Outdoor.wall(g,[a[0]+nx*o,a[1]+nz*o],[b[0]+nx*o,b[1]+nz*o],Y,b[2]+p.up,f.closed)}
     if(!thick)for(const s of[-1,1])if(style==='modern')g.quad(at(a,s*e,h+(p.isl?.4:s===p.g?-.1:.2)),at(a,s*e,h+(p.isl?.62:s===p.g?.1:.42)),at(b,s*e,h+(p.isl?.62:s===p.g?.1:.42)),at(b,s*e,h+(p.isl?.4:s===p.g?-.1:.2)),post);else g.quad(at(a,s*e,h-.42),at(a,s*e,h-.2),at(b,s*e,h-.2),at(b,s*e,h-.42),post);
     if(style==='victorian')for(let v=.1;v<1;v+=.2)for(const s of[-1,1]){const x=lerp(a[0],b[0],v)+nx*s*e,z=lerp(a[1],b[1],v)+nz*s*e;g.box(x,Y+h-.5,z,.5,.12,.03,post,{ry})}
     if(i%1===0){
      g.bx(a[0]+nx*out,Y,a[1]+nz*out,.17,h+(p.isl?.3:0),.17,post,{ry});block(c,a[0]+nx*out,a[1]+nz*out,.12,.12,ry,Y);
      if(style==='victorian')for(const s of p.isl?[-1,1]:[-p.g])g.rod(V3(a[0]+nx*out,Y+2.2,a[1]+nz*out),V3(a[0]+nx*(out+s*Math.min(1.1,e)),Y+3.0,a[1]+nz*(out+s*Math.min(1.1,e))),.05,post);
      else g.box(a[0],Y+h-.03,a[1],.1,.12,w-.4,post,{ry})
     }
     if(i%2===0)g.box((a[0]+b[0])/2,Y+h-.12,(a[1]+b[1])/2,1.4,.06,.16,'#fff6da',{ry,glow:1.2})
    }else if(p.cover||p.glass){
    }else if(i%4===1&&f.lamp){const x=a[0]+nx*out,z=a[1]+nz*out;if(open(x,z,.5)){Outdoor.lamp(g,x,Y,z,ry,f.lamp,p.isl?0:-p.g,post);block(c,x,z,.08,.08,ry,Y)}
    }else if(i%4===1){
     // Lamp posts light the uncovered ends.
     const x=a[0]+nx*out,z=a[1]+nz*out;g.cyl(x,Y,z,.06,4.1,post);g.box(x-nx*(p.isl?0:p.g*.35),Y+4.12,z-nz*(p.isl?0:p.g*.35),.3,.1,.8,post,{ry});g.box(x-nx*(p.isl?0:p.g*.35),Y+4.05,z-nz*(p.isl?0:p.g*.35),.22,.05,.66,'#fff3cf',{ry,glow:1.6});block(c,x,z,.08,.08,ry,Y)
    }
    if((under?i%4===2:i%6===2||n<9&&i===2)&&w>1.5&&open(a[0]+nx*out,a[1]+nz*out)){
     const x=a[0]+nx*out,z=a[1]+nz*out,h=p.up>.6?2.35:2.5;
     if(!under&&!p.cover)for(const e of[-1.05,1.05])g.bx(x+Math.cos(ry)*e,Y,z-Math.sin(ry)*e,.08,h+.25,.08,'#2d3338',{ry});
     hang(c.grp,sign(nameOf(st),lookup),x,Y+h+(p.cover?.45:under?0:-.1),z,ry,2.2,false)
    }
    if(i%5===3&&w>1.9&&open(a[0],a[1],2)){
     const x=a[0]+nx*(p.isl?.0:out*.92),z=a[1]+nz*(p.isl?.0:out*.92);
     g.box(x,Y+.45,z,1.8,.07,.4,bench,{ry});if(!p.isl)g.box(x+nx*p.g*.2,Y+.8,z+nz*p.g*.2,1.8,.4,.05,bench,{ry});for(const e of[-.7,.7])g.bx(x+Math.cos(ry)*e,Y,z-Math.sin(ry)*e,.06,.43,.34,'#30363a',{ry});block(c,x,z,.92,.25,ry,Y);
     g.cyl(x+Math.cos(ry)*1.6,Y,z-Math.sin(ry)*1.6,.26,.9,'#2b3033')
    }
   }
   // Shelters where the scan shows one, or one where nothing else gives cover.
   const spots=p.shed?.length?p.shed.map(v=>clamp(Math.round(v/6),1,n-2)):!(p.roof?.length)&&(p.roof||cov===0)?[Math.round(mid)]:[];
   if(wide>1.9)for(const i of new Set(spots)){
    const a=p.c[i],b=p.c[Math.min(n-1,i+1)],ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),nx=Math.sin(ry),nz=Math.cos(ry),Y=a[2]+p.up,o=p.isl?0:p.g*(p.w[i]/2-.75),x=a[0]+nx*o,z=a[1]+nz*o,s=p.isl?1:p.g,old=style==='victorian',fr=old?post:'#5c6a70',cx=Math.cos(ry),cz=-Math.sin(ry),q=(u,v,y)=>[x+cx*u+nx*v,Y+y,z+cz*u+nz*v];
    if(raised(x,z)||!open(x,z,2.6))continue;
    if(f.shelter){shelter(g,q,f,s,post,ry);block(c,x+nx*s*.6,z+nz*s*.6,2.2,.15,ry,Y);continue}
    if(old){g.quad(q(-2.7,-1,2.45),q(-2.7,0,3.1),q(2.7,0,3.1),q(2.7,-1,2.45),roof);g.quad(q(-2.7,0,3.1),q(-2.7,1,2.45),q(2.7,1,2.45),q(2.7,0,3.1),roof);for(const e of[-2.5,2.5])g.quad(q(e,-.9,2.45),q(e,.9,2.45),q(e,0,3.05),q(e,0,3.05),post)}
    else g.box(x,Y+2.5,z,4.6,.12,1.7,fr,{ry});
    for(const e of[-2.1,2.1])for(const v of[-.65,.65]){const c0=q(e,v,0);g.bx(c0[0],Y,c0[2],.09,2.5,.09,fr,{ry})}
    const B=q(0,s*.68,.2);g.bx(B[0],B[1],B[2],4.2,2.1,.04,old?'#7d6a50':'#a9c4cc',{ry});for(const e of[-2.1,2.1]){const S=q(e,s*.1,.2);g.bx(S[0],S[1],S[2],.04,2.1,1.1,old?'#7d6a50':'#a9c4cc',{ry})}
    const D=q(0,s*.35,.46);g.box(D[0],D[1],D[2],3.4,.07,.4,'#8a6844',{ry});block(c,x+nx*s*.6,z+nz*s*.6,2.2,.15,ry,Y)
   }
  });
  if(!st.extra){if(f.track)Outdoor.between(c,g,st,f.track);if(f.cross)Outdoor.crossing(g,st);Outdoor.span(g,st);Outdoor.totem(c,g,st);Outdoor.blocks(c,g,st);if(st.shed)Outdoor.shed(c,g,st);if(st.link)Outdoor.link(c,g,st)}
  if(typeof StationDetail!=='undefined')StationDetail.build(c,g,st)
 }
 /* ---- streaming ---- */
 let job=null;
 const standing=(st,c)=>{c.grp.traverse(m=>{m.matrixAutoUpdate=false;m.updateMatrix()});root.add(c.grp);built.set(st.id,c)};
 // Nearest first; one started is finished before the next, unless a jump needs them all.
 function work(ms){const end=performance.now()+ms;do{const r=job.it.next();if(r.done){standing(job.st,r.value);job=null;return}}while(performance.now()<end)}
 function stream(view,all){
  if(!ready)return;
  if(job)work(all?1e9:2);if(job)return;
  let todo=[];
  const landed=q=>{const i=Math.floor(q[0]/128),j=Math.floor(q[1]/128);return Rebuild.tiles.has(tkey(i,j))||!Survey.at(q[0],q[1])};
  for(const st of list){
   const d=Math.hypot(st.c[0]-view.x,st.c[1]-view.z),c=built.get(st.id),reach=st.u?360:560;
   if(!c&&d<reach)todo.push([d,st]);else if(c&&d>reach+110){disposeTree(c.grp);c.col.forEach(rmCol);built.delete(st.id)}
  }
  todo.sort((a,b)=>a[0]-b[0]);
  for(const [,st] of all?todo:todo.slice(0,1)){if(!st.u&&!all&&!st.P.every(p=>landed(p.c[0])&&landed(p.c.at(-1))))continue;if(!(Rebuild.tiles.has(tkey(Math.floor(st.c[0]/128),Math.floor(st.c[1]/128)))||Outer.has(Math.floor(st.c[0]/128),Math.floor(st.c[1]/128)))&&!all)continue;job={st,it:build(st)};work(all?1e9:2)}
 }
 function init(){root=new T.Group();root.name='Stations';W.scene.add(root)}
 function reset(){on=false}
 /** A standing place on a platform: metres along from its middle. */
 function spot(name,o=0,pi=0,mode){
  const st=list.find(s=>s.n.startsWith(name)&&s.P.length&&(!mode||s.m===mode)),p=st.P[pi%st.P.length],i=clamp(Math.round((p.c.length-1)/2+o/6),0,p.c.length-1),q=p.c[i],r=p.c[Math.min(p.c.length-1,i+1)],a=p.c[Math.max(0,i-1)];
  const ry=Math.atan2(-(r[1]-a[1]),r[0]-a[0]),v=p.isl?p.w[i]/2-.9:p.g*-.5;return {x:q[0]+Math.sin(ry)*v,y:q[2]+p.up,z:q[1]+Math.cos(ry)*v,yaw:ry-Math.PI/2,st}
 }
 /** The ceiling of an underground hall or platform at a spot, for cellars that would hang into it. */
 const roof=(x,z)=>{let y=-1e3;for(const v of cells.get(bin(x,z))||[])if(v.st.u){const Y=v.f[0][1],t=Y+(Math.abs(Y-v.st.mezz)<.1?2.6:Rails.CEIL[v.st.m]);if(t>y&&floorAt(v.st,x,z,Y))y=t}return y};
 return {add,drop,sign,hang,nameOf,roof,load,init,holes,cutLand,wallAt,plate,floor,move,stream,reset,spot,get list(){return list},get on(){return on},set on(v){on=v},get root(){return root},built}
})();
