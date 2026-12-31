/* Indego, the city's bike share: every station OpenStreetMap has (map/street/indego.json, raw/street/indego.py), 273 of the
   325 or so there are. The record gives a point and a number of docks. Which way the row runs and exactly where it stands is
   settled here once the tile is built, beside the road the map has at that moment, as js/street-place.js does for poles:
   one straight row along the kerb, in the parking lane if the point lies in the roadway, on the sidewalk or plaza if not,
   clear of walls, tracks, trees, bus stops and signal posts. Poles and signs keep off it (StreetPlace.reserve).
   Guessed: which end the kiosk is, how many bikes stand there at which hour, 7 in 10 of them electric.
   A model's front is +z: the dock's post, with the bike's nose to it. /?nobikes turns it off. */
'use strict';
const BikeShare=(()=>{
 const T=T3,on=!/[?&](nobikes|nostreet)\b/.test(location.search);
 const PITCH=.78,FRONT=.82,BACK=.9,KIOSK=2,PANEL=.9,LOD=30,FAR=170,NEAR=60;
 const list=[],byTile=new Map(),rows=new Map(),solids=new Map(),stats={settled:0,again:0,blocked:0,drawn:0,draws:0,tris:0,ms:0};
 let loaded=false,demo=[];

 /* ---- the list ---- */
 async function load(){
  const get=async n=>{const r=await fetch('map/street/'+n);if(!r.ok)throw Error('Missing '+n);return r.json()};
  const D=await get('indego.json');
  // The first street corner has its docks drawn by hand: those stations are listed, not drawn again.
  for(const n of await get('index.json'))for(const q of (await get(n+'.json')).items||[])if(q[0]==='dock')demo.push(q);
  D.stations.forEach(([name,x,z,docks,flags],id)=>{
   const s={id,name,x,z,docks,at:[x,z],guess:!!(flags&1),kiosk:!(flags&4)};
   const own=demo.filter(q=>Math.hypot(q[1]-x,q[2]-z)<24);if(own.length>4){s.demo=true;s.docks=own.length;s.x=own.reduce((a,q)=>a+q[1],0)/own.length;s.z=own.reduce((a,q)=>a+q[2],0)/own.length}
   list.push(s);const k=tkey(Math.floor(x/128),Math.floor(z/128));(byTile.get(k)||byTile.set(k,[]).get(k)).push(s)
  });
  loaded=true
 }

 /* ---- where a row stands ---- */
 /* The way the nearest street runs, for a row on a plaza away from any kerb. */
 function along(x,z){
  let best=1e9,o=null;const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const [,p,,kind] of Survey.data.tiles[tkey(i+a,j+b)]?.s||[])if(kind!=='EXPY'&&kind!=='RAMP')for(let n=1;n<p.length;n++){
   const [u,v]=p[n-1],[s,t]=p[n],q=s-u,w=t-v,l=q*q+w*w;if(l<1)continue;const f=clamp(((x-u)*q+(z-v)*w)/l),d=Math.hypot(u+q*f-x,v+w*f-z);if(d<best){best=d;o=[q/Math.sqrt(l),w/Math.sqrt(l),u+q*f-x,v+w*f-z]}
  }
  return o
 }
 function* settle(s,R){
  const [x0,z0]=s.at,end=s.kiosk?KIOSK:PANEL,i=Math.floor(x0/128),j=Math.floor(z0/128),k0=R.kerb(x0,z0),posts=[];
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const [k,x,z] of StreetPlace.recorded(i+a,j+b))if((k==='c13'||k==='c20'||k==='d30'||k==='map')&&Math.hypot(x-x0,z-z0)<60)posts.push([x,z]);
  if(s.solid&&typeof StreetDetails!=='undefined')for(const c of StreetDetails.cells.values())for(const q of c.items)if(Math.abs(q[1]-x0)<60&&Math.abs(q[2]-z0)<60&&/^(wood|alley|cobra|twin|posttop|acorn|trolley|box|stop|post|post13|d30|mast)$/.test(q[0]))posts.push([q[1],q[2]]);
  const nodes=[];for(const n of StreetPlace.nodes.values())if(n.legs.length>2&&Math.abs(n.x-x0)<60&&Math.abs(n.z-z0)<60)nodes.push(n);
  const street0=k0&&k0.d<-.4,plaza=k0&&!street0&&k0.d>4.2||!k0;
  /* 0 free, 1 something small in the way that a row can leave a gap for, 2 no */
  const spot=(x,z,road,front)=>{
   const k=R.kerb(x,z);
   if(road){if(!k||k.d>-.05)return 2}else if(k&&k.d<(front?.12:.2))return 2;
   if(R.taken(x,z,.25)||R.deck(x,z)!==null||R.kept?.(x,z,.15))return 2;
   if(s.solid&&collide({x,y:Rebuild.surface(x,z)+.5,z},.25))return 2;
   return R.taken(x,z,0,true)||posts.some(p=>Math.abs(p[0]-x)<.55&&Math.abs(p[1]-z)<.55)?1:0
  };
  /* A row of n docks with its middle at x, z, facing f: the docks' places, or null */
  function fit(x,z,f,road,n,gaps){
   const u=[f[1],-f[0]],L=n*PITCH+end,at=(a,b)=>[x+u[0]*a+f[0]*b,z+u[1]*a+f[1]*b],out=[],need=n+gaps;
   if(road){
    // room left for cars beside it, and off the crossings
    for(const a of [-L/2,0,L/2]){const k=R.kerb(...at(a,-BACK-3));if(!k||k.d>-.3)return null;const q=at(a,FRONT),e=R.kerb(...q);if(!e||e.d<-1)return null}
    for(const m of nodes)for(const a of [-L/2,0,L/2]){const q=at(a,0);if(Math.hypot(m.x-q[0],m.z-q[1])<10)return null}
   }
   const total=need*PITCH+end,test=(a,w)=>{let t=0;for(const c of w)for(const [b,front] of [[FRONT,1],[0,0],[-BACK,0]]){t=Math.max(t,spot(...at(a+c,b),road,front));if(t>1)return 2}return t};
   if(test(-total/2,[0])>1||test(total/2,[0])>1||test(0,[0])>1)return null;
   for(let m=0;m<need&&out.length<n;m++){const a=-total/2+(m+.5)*PITCH,t=test(a,[-.3,.3]);if(t>1)return null;if(!t)out.push(a)}
   if(out.length<n)return null;
   const e=out.at(-1)+PITCH/2+end/2;if(test(e,end>1?[-.7,0,.7]:[0]))return null;
   // a metre and more to walk past the bikes
   let tight=0;if(!road)for(const a of [out[0],0,e])if(R.taken(...at(a,-BACK-1.1),.1))tight=1;
   return {x,z,ry:Math.atan2(f[0],f[1]),road,docks:out,end:e,lo:out[0]-PITCH/2,hi:e+end/2,tight}
  }
  let best=null,cost=1e9;
  const modes=street0?[['road',0],['walk',3]]:plaza?[['plaza',0],['walk',2],['road',7]]:[['walk',0],['road',3.5]];
  const dir=plaza&&along(x0,z0),V=dir?[dir[0],dir[1]]:k0?[-k0.z,k0.x]:[1,0];
  const seek=function*(n,far,extra){
   for(let a=0;a<=far;a+=a<8?1:2)for(const m of a?[a,-a]:[0])for(const [mode,pen] of modes){
    yield;
    if(a*.9+pen+extra>=cost)continue;let x=x0+V[0]*m,z=z0+V[1]*m,f;const L=n*PITCH+end;
    if(mode==='plaza'){f=dir?[-V[1],V[0]]:k0?[k0.x,k0.z]:[0,1];if(dir&&f[0]*dir[2]+f[1]*dir[3]<0)f=[-f[0],-f[1]]}
    else{
     let k=R.kerb(x,z);if(!k||Math.abs(k.d)>16)continue;
     // the kerb's line over the length of the row, not the direction of one short piece of it
     const c=[x+k.x*k.d,z+k.z*k.d],[p,q]=[-1,1].map(h=>{const X=c[0]-k.z*h*L*.38+k.x*-1,Z=c[1]+k.x*h*L*.38+k.z*-1,e=R.kerb(X,Z);return e&&Math.abs(e.d)<4?[X+e.x*e.d,Z+e.z*e.d]:null});
     let nx=k.x,nz=k.z;if(p&&q){const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,X=(q[1]-p[1])/l,Z=-(q[0]-p[0])/l;if(X*k.x+Z*k.z>.9){nx=X;nz=Z;const o=((p[0]+q[0])/2-c[0])*nx+((p[1]+q[1])/2-c[1])*nz;c[0]+=nx*Math.min(o,0);c[1]+=nz*Math.min(o,0)}}
     const d=mode==='road'?-FRONT-.22:FRONT+.3;x=c[0]-nx*d;z=c[1]-nz*d;f=mode==='road'?[-nx,-nz]:[nx,nz]
    }
    for(const gaps of [0,1,2,3,4]){
     const c0=Math.hypot(x-x0,z-z0)+pen+extra+gaps*.9;if(c0>=cost)break;
     const r=fit(x,z,f,mode==='road',n,gaps);if(!r)continue;const c=c0+r.tight*3;if(c<cost){cost=c;best=r;best.gaps=gaps}break
    }
   }
  };
  /* any open ground close by: a square, a triangle between streets, a wide median; along the street or across it */
  const open=function*(n,far){
   const d=dir||along(x0,z0);if(!d)return;let g=[-d[1],d[0]];if(g[0]*d[2]+g[1]*d[3]<0)g=[-g[0],-g[1]];
   for(let r=0;r<=far;r+=1.5)for(let q=0,m=r?Math.ceil(r*2.2):1;q<m;q++){
    const c=r+2.5;if(c>=cost)return;yield;const t=q/m*TAU,x=x0+r*Math.cos(t),z=z0+r*Math.sin(t);if(spot(x,z,false,0)>1)continue;
    for(const f of [g,[g[1],-g[0]]]){const e=c+(f===g?0:.7);if(e>=cost)continue;for(const gaps of [0,2]){if(e+gaps*.9>=cost)break;const w=fit(x,z,f,false,n,gaps);if(w&&e+gaps*.9+w.tight*3<cost){cost=e+gaps*.9+w.tight*3;best=w;best.gaps=gaps;best.open=true}if(w)break}}
   }
  };
  yield* seek(s.docks,14,0);if(cost>5)yield* open(s.docks,24);if(!best)yield* seek(s.docks,40,0);
  if(!best){
   // no room for all of it in one row: a shorter one near the spot
   for(const p of [.8,.65,.5]){const n=Math.max(6,Math.round(s.docks*p));if(n<s.docks){yield* seek(n,14,0);yield* open(n,24)}if(best)break}
  }
  if(!best)return null;
  best.from=street0?'road':plaza?'plaza':'walk';best.moved=Math.hypot(best.x-x0,best.z-z0);return best
 }
 /* What the place depends on: which map tiles are here, the trees and the bus stops. */
 function state(s){
  const i=Math.floor(s.at[0]/128),j=Math.floor(s.at[1]/128);let k='';
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)k+=Survey.data.tiles[tkey(i+a,j+b)]?1:0;
  return k+(StreetPlace.ready(i,j)?'t':'')+(typeof BusStops!=='undefined'&&BusStops.ready?'b':'')
 }
 function* work(s,R){
  const i=Math.floor(s.at[0]/128),j=Math.floor(s.at[1]/128);R||=StreetPlace.roadside(i,j);yield;
  // bus stops were there first
  if(typeof BusStops!=='undefined'&&BusStops.ready){
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){BusStops.tile(i+a,j+b);yield}
   for(const q of BusStops.near(s.at[0],s.at[1],75))if(q.settled)R.keep.push({x:q.x,z:q.z,ry:q.ry,hw:1.3,hl:.8},...q.extra.map(([,x,z,ry,hw,hd])=>({x,z,ry,hw,hl:hd+.1})))
  }
  return yield* settle(s,R)
 }
 const fresh=s=>s.fixed||s.home===Survey.data.tiles[tkey(Math.floor(s.at[0]/128),Math.floor(s.at[1]/128))]&&s.key===state(s);
 function done(s,row,key,home){if(s.solid){row||=s.row;s.fixed=true}s.row=row;s.key=key;s.home=home;if(row){s.x=row.x;s.z=row.z}return row}
 /* One place per station and state of the map round it. A tile's poles ask for the stations next door as well. */
 function row(s,R){
  const home=Survey.data.tiles[tkey(Math.floor(s.at[0]/128),Math.floor(s.at[1]/128))];if(!home)return null;if(fresh(s))return s.row;
  const t=performance.now(),r=done(s,Pace.whole(work(s,R)),state(s),home);stats.ms=Math.max(stats.ms,performance.now()-t);return r
 }
 /* The search takes a few to a hundred ms, so it is done in small pieces while the station is still far off. */
 let job=null,then=0;
 function ahead(p){
  // a tenth of the time a frame takes, whatever the machine
  const now=performance.now(),slice=clamp((now-then)*.09,1.5,14);then=now;if(job&&!job.s.solid&&list.some(s=>s.solid&&!s.fixed))job=null;
  if(!job){
   for(const s of [...list.filter(s=>s.solid&&!s.fixed),...list]){if(s.demo||Math.abs(s.at[0]-p.x)>520||Math.abs(s.at[1]-p.z)>520||fresh(s))continue;const home=Survey.data.tiles[tkey(Math.floor(s.at[0]/128),Math.floor(s.at[1]/128))],key=state(s);if(home&&key.includes('t')){job={s,home,key,it:work(s)};break}}
   if(!job)return
  }
  if(fresh(job.s)||state(job.s)!==job.key){job=null;return}
  const end=now+slice;let r;do r=job.it.next();while(!r.done&&performance.now()<end);if(r.done){done(job.s,r.value,job.key,job.home);job=null}
 }
 const box=r=>{const m=(r.lo+r.hi)/2,c=Math.cos(r.ry),n=Math.sin(r.ry),b=(FRONT-BACK)/2;return {x:r.x+c*m+n*b,z:r.z-n*m+c*b,ry:r.ry,hw:(r.hi-r.lo)/2+.1,hl:(FRONT+BACK)/2+.1}};
 const claim=(i,j,R)=>{
  const out=[];if(!loaded)return out;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const s of byTile.get(tkey(i+a,j+b))||[]){if(s.demo)continue;const r=row(s,a||b?null:R);if(r)out.push(box(r))}
  return out
 };

 /* ---- models ---- */
 const BLUE='#1673b9',LIGHT='#2fa6df',DARK='#22282c',STEEL='#a4abae',PLATE='#5d6468',v=(x,y,z)=>V3(x,y,z);
 function cycle(g,e){
  const b=BLUE,rod=(p,q,r,c=b)=>g.rod(v(...p),v(...q),r,c);
  for(const z of [-.53,.53]){
   g.add('torusT',0,.33,z,.305,.305,.42,DARK,{ry:Math.PI/2});g.add('cyl',0,.33,z,e&&z>0?.085:.045,.1,e&&z>0?.085:.045,e&&z>0?DARK:STEEL,{rz:Math.PI/2});
   for(let i=0;i<4;i++){const a=i*Math.PI/4+.2;g.rod(v(0,.33-Math.sin(a)*.29,z-Math.cos(a)*.29),v(0,.33+Math.sin(a)*.29,z+Math.cos(a)*.29),.005,STEEL)}
   // mudguard
   let p=null;for(let i=0;i<=5;i++){const a=z>0?.55+i*.36:.35+i*.48,q=[0,.33+Math.sin(a)*.36,z-Math.cos(a)*.36];if(p){const w=Math.hypot(q[1]-p[1],q[2]-p[2]);g.box(0,(p[1]+q[1])/2,(p[2]+q[2])/2,.075,.012,w,b,{rx:-Math.atan2(q[1]-p[1],q[2]-p[2])})}p=q}
  }
  // the low frame one steps through: one thick tube from the head down to the cranks and up to the seat
  rod([0,.86,.37],[0,.52,.24],e?.055:.042);rod([0,.52,.24],[0,.34,.02],e?.055:.042);rod([0,.34,.02],[0,.82,-.19],.032);rod([0,.34,.02],[0,.33,-.53],.022);rod([0,.66,-.12],[0,.33,-.53],.02);
  for(const s of [-1,1]){rod([s*.055,.33,.53],[s*.055,.74,.41],.017);rod([s*.055,.74,.41],[0,.86,.37],.02)}
  rod([0,.86,.37],[0,1.05,.3],.02,DARK);rod([-.29,1.06,.24],[0,1.05,.3],.016,DARK);rod([.29,1.06,.24],[0,1.05,.3],.016,DARK);for(const s of [-1,1])rod([s*.29,1.06,.24],[s*.2,1.06,.265],.024,'#111416');
  rod([0,.8,-.18],[0,.96,-.24],.018,STEEL);g.box(0,.985,-.26,.17,.065,.27,'#15181a');g.box(0,.985,-.12,.08,.05,.1,'#15181a');
  // chain guard, cranks, pedals
  g.box(.075,.35,-.22,.025,.13,.56,DARK);g.add('cyl',.08,.34,.02,.1,.03,.1,DARK,{rz:Math.PI/2});rod([.11,.34,.02],[.11,.2,.1],.012,STEEL);rod([-.09,.34,.02],[-.09,.48,-.06],.012,STEEL);g.box(.16,.2,.1,.1,.025,.07,DARK);g.box(-.14,.48,-.06,.1,.025,.07,DARK);
  // skirt guard with the sponsor's panel over the back wheel
  for(const s of [-1,1])g.box(s*.052,.5,-.62,.012,.26,.4,LIGHT);
  // basket: four sides and a floor, blue front plate
  const y=.86,z=.64;g.box(0,y-.11,z,.36,.02,.26,DARK);for(const s of [-1,1])g.box(s*.18,y,z,.015,.22,.26,DARK);g.box(0,y,z-.13,.36,.22,.015,DARK);g.box(0,y,z+.13,.38,.25,.018,b);g.box(0,y+.03,z+.141,.27,.07,.006,'#eef6fa');
  g.box(0,.69,z+.1,.07,.05,.04,'#fff2c8',{glow:-2.2});g.box(0,.62,-.92,.06,.05,.03,'#ff3b2a',{glow:-2});
  if(e){g.box(0,.5,-.02,.075,.3,.13,DARK,{rx:-.42});g.box(0,.72,-.075,.05,.03,.02,'#8dff6a',{glow:-1})}
 }
 const M={
  dock(g){g.bx(0,0,-.05,PITCH,.045,1.5,PLATE);g.box(0,.05,-.36,.09,.012,.72,'#3c4346');for(const s of [-1,1])g.box(s*.07,.075,-.3,.02,.06,.62,STEEL);
   g.bx(0,.045,.64,.17,.62,.17,BLUE);g.box(0,.74,.615,.19,.2,.24,DARK,{rx:.25});g.box(0,.845,.6,.15,.02,.16,LIGHT,{rx:.25});g.box(0,.79,.482,.09,.05,.02,'#6dff9a',{glow:.5});g.box(0,.5,.55,.08,.1,.015,'#eef6fa')},
  bike(g){cycle(g,false)},ebike(g){cycle(g,true)},
  /* the pay station and its solar panel */
  kiosk(g){g.bx(0,0,0,.62,.06,.7,PLATE);g.bx(0,.06,.08,.46,1.5,.3,BLUE);g.box(0,1.64,.08,.46,.18,.3,DARK);g.box(0,1.33,-.082,.34,.3,.02,DARK);g.box(0,1.34,-.095,.28,.2,.01,'#bfe6f5',{glow:.3});g.box(0,1.05,-.085,.3,.16,.03,STEEL);g.box(.07,1.06,-.103,.1,.05,.01,DARK);g.box(0,.55,-.077,.3,.5,.01,LIGHT);
   g.rod(v(0,1.7,.08),v(0,2.72,.08),.035,STEEL);g.box(0,2.78,.05,.95,.035,.55,'#17233d',{rx:-.45});for(const x of [-.24,0,.24])g.box(x,2.8,.045,.008,.03,.53,STEEL,{rx:-.45})},
  /* frame of the panel with the map; its two faces are painted */
  panel(g){g.bx(0,0,0,.35,.05,1.05,PLATE);for(const z of [-.49,.49])g.bx(0,.05,z,.07,2.05,.07,DARK);g.box(0,1.28,0,.06,1.56,.95,DARK);g.box(0,2.1,0,.09,.07,1.05,BLUE)}
 };
 const FARM={
  dock(g){g.bx(0,0,-.05,PITCH,.045,1.5,PLATE);g.bx(0,.04,.63,.18,.8,.2,BLUE)},
  bike(g){for(const z of [-.53,.53])g.box(0,.33,z,.03,.56,.56,DARK);g.box(0,.55,0,.06,.34,.8,BLUE);g.box(0,.86,.64,.37,.24,.27,BLUE);g.box(0,.98,-.25,.16,.07,.26,DARK);g.box(0,1.05,.26,.56,.03,.05,DARK)},
  kiosk(g){g.bx(0,0,.08,.46,1.72,.3,BLUE);g.bx(0,1.7,.08,.06,1,.06,STEEL);g.box(0,2.78,.05,.95,.035,.55,'#17233d',{rx:-.45})},
  panel(g){g.bx(0,.4,0,.07,1.75,1.05,LIGHT)}
 };
 const root=new T.Group(),kinds=new Map();root.name='Bike share';
 function inst(geo,mat,n,shadow){const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.count=0;m.castShadow=shadow;m.receiveShadow=true;m.matrixAutoUpdate=false;root.add(m);return m}
 function batch(k,n){
  let b=kinds.get(k);if(!b){const g=new GB(),far=k.endsWith('~');(far?FARM[k.slice(0,-1)]:M[k])(g);b={geo:g.geo(),tris:g.i.length/3,far};kinds.set(k,b)}
  if(!b.mesh||b.mesh.instanceMatrix.count<n){let c=32;while(c<n)c*=2;if(b.mesh){root.remove(b.mesh);b.mesh.dispose()}b.mesh=inst(b.geo,MAT.vc,c,!b.far)}
  return b
 }
 /* The panels' faces: the eight nearest carry their own station's name over a map drawn from the streets round it. */
 const FACES=8;let sheet,ctx,faces;const slots=new Map();
 function paint(n,s){
  const W=256,H=416,g=ctx;g.save();g.translate(n%4*W,(n>>2)*H);g.beginPath();g.rect(0,0,W,H);g.clip();g.fillStyle='#e9eee9';g.fillRect(0,0,W,H);
  const i=Math.floor(s.x/128),j=Math.floor(s.z/128),S=.36;g.lineCap='round';g.strokeStyle='#ffffff';
  for(let a=-3;a<4;a++)for(let b=-3;b<4;b++)for(const [c,p] of Survey.data.tiles[tkey(i+a,j+b)]?.s||[]){g.lineWidth=c<3?5:3;g.beginPath();for(const [x,z] of p)g.lineTo(128+(x-s.x)*S,250+(z-s.z)*S);g.stroke()}
  g.fillStyle=LIGHT;for(const o of near(s.x,s.z,480)){g.beginPath();g.arc(128+(o.x-s.x)*S,250+(o.z-s.z)*S,o===s?9:6,0,7);g.fill()}g.fillStyle='#d8352a';g.beginPath();g.arc(128,250,5,0,7);g.fill();
  g.fillStyle=BLUE;g.fillRect(0,0,W,92);g.fillRect(0,H-22,W,22);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='700 40px Arial,sans-serif';g.fillText('indego',128,28);g.font='700 25px "Arial Narrow",Arial,sans-serif';g.fillText(s.name,128,68,240);
  g.restore();sheet.needsUpdate=true
 }
 function begin(){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=832;ctx=cv.getContext('2d');sheet=new T.CanvasTexture(cv);sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map:sheet,emissiveMap:sheet,emissive:'#ffffff',emissiveIntensity:.18,roughness:.4});
  mat.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 cell;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(cell+uv)*vec2(.25,.5);vEmissiveMapUv=vMapUv;')};
  const p=new T.PlaneGeometry(.86,1.4);p.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(FACES*4),2));faces=inst(p,mat,FACES*2,false);W.scene.add(root)
 }

 /* ---- bikes at the hour ---- */
 const rnd=(a,b)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q)};
 /* About 4 docks in 10 hold a bike (some 2,300 bikes for 5,900 docks). By day they gather in Center City, at night where people live. */
 function filled(s,h){const mid=1-clamp((Math.hypot(s.at[0],s.at[1])-900)/1600),day=clamp(1.3*Math.cos((h-13)/24*TAU)+.2,-1,1);return clamp(.42+day*(mid*.34-.14)+(rnd(s.id,7)-.5)*.5,.08,.92)}
 function stock(r,s){const h=Math.floor((W.day||.5)*24);r.hour=h;const f=filled(s,h);r.bikes=r.docks.map((a,n)=>rnd(s.id+1,n+1)<f?rnd(n+3,s.id+5)<.7?2:1:0)}

 /* ---- drawing ---- */
 const _m=new T.Matrix4(),_x=new T.Vector3(),_y=new T.Vector3(),_z=new T.Vector3();
 const inside=(r,a)=>{const c=Math.cos(r.ry),n=Math.sin(r.ry);return [-.6,0,.6].some(b=>{const x=r.x+c*a+n*b,z=r.z-n*a+c*b;return collide({x,y:Rebuild.surface(x,z)+.5,z},.2)})},blocked=r=>[...r.docks,r.end-.5,r.end+.5].filter(a=>inside(r,a)).length;
 /* Lay a settled row on the ground of its finished tile: height and slope for every dock. */
 function lay(s,r){
  const c=Math.cos(r.ry),n=Math.sin(r.ry),at=(a,b)=>Rebuild.surface(r.x+c*a+n*b,r.z-n*a+c*b);
  const put=(a,turn=0,w=PITCH/2)=>{
   const l=at(a-w,0),h=at(a+w,0),f=at(a,.6),b=at(a,-.6),C=Math.cos(r.ry+turn),N=Math.sin(r.ry+turn),m=new T.Matrix4(),up=turn?0:clamp((h-l)/(2*w),-.2,.2),tip=turn?0:clamp((f-b)/1.2,-.12,.12);
   _x.set(C,up,-N).normalize();_z.set(N,tip,C);_y.crossVectors(_z,_x).normalize();_z.crossVectors(_x,_y);m.makeBasis(_x,_y,_z);m.setPosition(r.x+c*a,Math.max((l+h)/2,(f+b)/2)+.005,r.z-n*a);return m
  };
  // hedges and walls that only the finished tile knows: no dock inside one
  const free=r.docks.filter(a=>!inside(r,a));stats.blocked+=r.docks.length-free.length;r.docks=free;
  r.mats=r.docks.map(a=>put(a));r.panel=put(s.kiosk?r.end+.62:r.end);if(s.kiosk)r.kiosk=put(r.end-.45,0,.3);stock(r,s)
 }
 let last=null,busy=false;
 function fill(p){
  const lists={},put=(k,m)=>(lists[k]??=[]).push(m),keep=new Set(),signs=[];stats.drawn=stats.draws=stats.tris=0;
  for(const [s,r] of rows){
   const d=Math.hypot(r.x-p.x,r.z-p.z);if(d>FAR+20)continue;
   const e=s=>d>LOD&&Math.hypot(s.elements[12]-p.x,s.elements[14]-p.z)>LOD?'~':'';
   r.mats.forEach((m,n)=>{const f=e(m),b=r.bikes[n];put('dock'+f,m);if(b)put(f?'bike~':b>1?'ebike':'bike',m)});put('panel'+e(r.panel),r.panel);if(r.kiosk)put('kiosk'+e(r.kiosk),r.kiosk);
   if(d<NEAR+15){signs.push([d,s,r]);keep.add(s);if(!solids.has(s))solids.set(s,walls(r))}
  }
  for(const [s,c] of solids)if(!keep.has(s)){c.forEach(rmCol);solids.delete(s)}
  for(const k in lists)batch(k,lists[k].length);
  for(const [k,b] of kinds){const l=lists[k]||[],m=b.mesh;l.forEach((q,n)=>m.setMatrixAt(n,q));m.count=l.length;m.visible=!!l.length;m.instanceMatrix.needsUpdate=true;stats.drawn+=l.length;stats.draws+=l.length>0;stats.tris+=l.length*b.tris}
  signs.sort((a,b)=>a[0]-b[0]);signs.length=Math.min(signs.length,FACES);const used=new Set(signs.map(q=>q[1])),cell=faces.geometry.attributes.cell;let n=0;
  for(const [k] of slots)if(!used.has(k))slots.delete(k);
  for(const [,s,r] of signs){
   if(!slots.has(s)){const t=new Set(slots.values());let q=0;while(t.has(q))q++;slots.set(s,q);paint(q,s)}
   const q=slots.get(s),e=r.panel.elements;
   for(const h of [1,-1]){_x.set(-e[8]*h,-e[9]*h,-e[10]*h);_z.set(e[0]*h,e[1]*h,e[2]*h);_y.set(e[4],e[5],e[6]);_m.makeBasis(_x,_y,_z);_m.setPosition(e[12]+e[0]*h*.034+e[4]*1.28,e[13]+e[1]*h*.034+e[5]*1.28,e[14]+e[2]*h*.034+e[6]*1.28);faces.setMatrixAt(n,_m);cell.setXY(n,q%4,1-(q>>2));n++}
  }
  faces.count=n;faces.visible=n>0;faces.instanceMatrix.needsUpdate=cell.needsUpdate=true;stats.draws+=n>0;last=[p.x,p.z]
 }
 function walls(r){
  const c=Math.cos(r.ry),n=Math.sin(r.ry),out=[],add=(m,u,w,hw,hd,top)=>{const e=m.elements,q=addCol(e[12]+c*u+n*w,e[14]-n*u+c*w,hw,hd,r.ry,'prop');q.y0=e[13]-.3;q.y1=e[13]+top;out.push(q)};
  r.mats.forEach((m,k)=>{add(m,0,.63,.11,.13,.85);if(r.bikes[k])add(m,0,-.05,.13,.72,1.05)});add(r.panel,0,0,.08,.53,2.15);if(r.kiosk)add(r.kiosk,0,.08,.25,.18,1.75);return out
 }
 let begun=false,failed=false,turn=0;
 function update(){
  if(!on||failed||!W.scene||!W.cam||!StreetPlace.nodes)return;
  if(!begun){begun=true;begin();return}
  if(!loaded)return;
  const p=W.cam.position;if(job||turn%6===0)ahead(p);const jump=!last||Math.hypot(last[0]-p.x,last[1]-p.z)>6+Pace.speed*.25;
  if(++turn%20===0||jump||busy){
   let next=null,far=FAR+40,gone=false;
   for(const [s,r] of rows)if(Rebuild.tiles.get(r.tile)!==r.on){rows.delete(s);gone=true}
   const a=Math.floor(p.x/128),b=Math.floor(p.z/128);
   for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){
    const k=tkey(i,j),t=byTile.has(k)&&Rebuild.tiles.get(k);if(!t)continue;
    for(const s of byTile.get(k))if(!s.demo&&!rows.has(s)&&s.lost!==t&&(!s.solid||s.fixed)&&StreetPlace.ready(i,j)){const d=Math.hypot(s.at[0]-p.x,s.at[1]-p.z);if(d<far){far=d;next=[s,k,t]}}
   }
   if(next){const [s,k,t]=next,q=row(s);if(q){const r={...q,tile:k,on:t};
     // the finished tile has a hedge or a wall there that the plan did not show: look again, knowing its solids
     if(!s.fixed&&blocked(r)>1){s.solid=true;s.key='';stats.again++}else{lay(s,r);rows.set(s,r);if(solids.has(s)){solids.get(s).forEach(rmCol);solids.delete(s)}stats.settled++}}else s.lost=t}
   const h=Math.floor((W.day||.5)*24);for(const [s,r] of rows)if(r.hour!==h&&Math.hypot(r.x-p.x,r.z-p.z)>90)stock(r,s);
   busy=!!next;if(jump||next||gone)fill(p)
  }
 }
 const near=(x,z,r=150)=>list.filter(s=>Math.hypot(s.x-x,s.z-z)<=r).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
 /* The station somebody at P stands at, or null. */
 function at(P,r=3){
  for(const s of near(P.x,P.z,40)){const q=rows.get(s);if(!q){if(s.demo&&Math.hypot(s.x-P.x,s.z-P.z)<8)return s;continue}const c=Math.cos(q.ry),n=Math.sin(q.ry),x=P.x-q.x,z=P.z-q.z,u=x*c-z*n,w=x*n+z*c;if(u>q.lo-r&&u<q.hi+r&&Math.abs(w)<1+r)return s}
  return null
 }
 const ready=on?load().then(()=>true).catch(e=>{failed=true;console.warn('Bike share off:',e.message);return false}):Promise.resolve(false);
 if(on)StreetPlace.reserve?.(claim);
 return {ready,list,near,at,update,claim,row,rows,stats,models:M,refresh(){last=null}}
})();
{const world=updateWorld;updateWorld=function(dt){world(dt);BikeShare.update()}}
