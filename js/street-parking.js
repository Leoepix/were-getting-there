/* street-parking.js: cars parked along the city's kerbs.

   Nothing is stored. When js/street-place.js sets a tile's poles, the same look at the road (its kerbs, walls, tracks, and
   what bus stops and bike stations have claimed) is used here to find room for cars: along the right-hand lane of every
   street of js/traffic.js, and along the left one too where it is one-way. A street is cut into places of 6 m. A place is
   left empty where a car would stand in a lane, a bike lane, a bus stop, a driveway, a track, a wall, under a column,
   close to a corner, or where the kerb bends. How many of the rest are taken is a guess: most of them where houses stand close.
   A place always has the same car. One that was taken or wrecked stays away until a reload.

   StreetParking.list: the cars near the player, as CarModels.nearest and take want them, so theft, crashes and explosions
   work as in the garages. /?noparked turns it off. See docs/street-parking.md. */
'use strict';
const StreetParking=(()=>{
 const T=T3,on=!/[?&](noparked|nostreet|notraffic)\b/.test(location.search),PLACE=6,GAP=.14,ROOM=1.24,REACH=230,SOLID=64,NEAR=26,MID=45,MOST=14,CORNER=5;
 const roads=new Map(),tiles=new Map(),list=[],cells=new Map(),gone=new Set(),stats={cars:0,places:0,ms:0,drawn:0,draws:0,why:{}};
 const PAINT=['#e8e9ea','#e8e9ea','#e8e9ea','#17191c','#17191c','#17191c','#70757b','#70757b','#a9adb2','#a9adb2','#23395f','#365a86','#8c1f1f','#a62a22','#5d4a38','#2f4a3a','#c9b899'];
 let amount=1,root=null,job=null,names=null,dirty=true;
 /* ---- where there is room ---- */
 StreetPlace.reserve((i,j,R)=>{if(on)roads.set(tkey(i,j),{R,t:Survey.data.tiles[tkey(i,j)]});return []});
 const chance=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296};
 const seg=(x,z,a,b,c,d)=>{const u=c-a,v=d-b,f=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1));return Math.hypot(a+u*f-x,b+v*f-z)};
 /* How full a street is: an estimate from how closely it is built up. */
 function full(i,j){let n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)n+=Survey.data.tiles[tkey(i+a,j+b)]?.b?.length||0;const city=Math.hypot(i*128+64,j*128+64)<2600;return city?.92:n>420?.92:n>200?.8:n>70?.6:.3}
 function* find(i,j,{R,t}){
  const X=i*128,Z=j*128,out=[],O={},bikes=[],walks=[],want=full(i,j),no=k=>{stats.why[k]=(stats.why[k]||0)+1};
  names??=new Map(Geography.graph.street.map(s=>[s[0],s]));
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const D=Survey.data.tiles[tkey(i+a,j+b)];if(!D)continue;
   for(const [kind,w,p] of D.transit?.bike||[])if(kind!=='Sharrow'&&kind!=='Shared Use Sidepath')for(let n=1;n<p.length;n++)bikes.push([...p[n-1],...p[n],w/2]);
   for(const w of D.transit?.walk||[])if(w[0]>X-12&&w[0]<X+140&&w[1]>Z-12&&w[1]<Z+140)walks.push(w)
  }
  const docks=[...StreetDetails.pages?.values()||[]].flat().filter(q=>q[0]==='dock'||q[0]==='kiosk'||q[0]==='hydrant');
  // every other lane that comes by: streets that meet at a slant
  const by=new Map();for(const n of Traffic.near(X+64,Z+64,70)){yield;const e=Traffic.edge(n);if(e.f===1)continue;for(const l of e.lanes)for(let s=0;s<=l.L;s+=1.5){Traffic.at(l,s,O);if(O.x<X-9||O.z<Z-9||O.x>X+137||O.z>Z+137)continue;const k=key(O.x,O.z);(by.get(k)||by.set(k,[]).get(k)).push([O.x,O.z,e.id>>1])}}
  const crossed=(x,z,dx,dz,L,W,id)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of by.get(key(x+a*8,z+b*8))||[])if(q[2]!==id){const u=q[0]-x,w=q[1]-z;if(Math.hypot(Math.max(0,Math.abs(u*dx+w*dz)-L),Math.max(0,Math.abs(-u*dz+w*dx)-W))<1.2)return true}return false};
  for(const n of Traffic.near(X+64,Z+64,63)){
   const e=Traffic.edge(n),id=e.id>>1,S=names.get(id);if(e.f||!S||e.id>=2e5||e.L<9)continue;
   const open=(StreetPlace.nodes.get(e.a)?.legs.length||0)>2,shut=(StreetPlace.nodes.get(e.b)?.legs.length||0)>2,one=S[4]==='TF'||S[4]==='FT';
   for(const side of one?[1,-1]:[1]){
    const p=e.lanes[side>0?0:e.n-1];
    for(let k=0,s;(s=(k+.5)*PLACE)<p.L;k++){
     Traffic.at(p,s,O);const px=O.x,pz=O.z;if(px<X||pz<Z||px>=X+128||pz>=Z+128)continue;yield;stats.places++;
     const own=(e.id*2+(side>0?0:1))*512+k,r=chance(own);if(s<(open?CORNER:0)+2.6||s>p.L-(shut?CORNER:0)-2.6){no('corner');continue}
     const nx=-O.dz*side,nz=O.dx*side;let q=null,far=0,aside=0; // kerb() points from the kerb to the road
     for(const d of [1.5,3,4.5,6.5]){const c=R.kerb(px+nx*d,pz+nz*d);if(!c)break;if(c.d>0&&d<2)break;if(c.x*nx+c.z*nz<-.93&&c.d<=.3){q=c;far=d-c.d;break}}
     if(!q){no('no kerb');continue}
     let kind=CarModels.pickKind(chance(own+77)),[,L,W,H]=CarModels.STREET[kind];
     // a narrow street: a narrower car, or none
     if(far-GAP-2*W<ROOM){kind=chance(own+5)<.5?'hatch':'sedan';[,L,W,H]=CarModels.STREET[kind];if(far-GAP-2*W<ROOM){kind='hatch';[,L,W,H]=CarModels.STREET[kind]}if(far-GAP-2*W<ROOM){
      // one lane with room on one side only: cars stand on the right, and traffic keeps a hand's width further left (aside in traffic.js)
      aside=ROOM+.02-(far-GAP-2*W);if(side<0||!one||e.n>1||aside>.5||Buses.passes(px,pz,2)){no('narrow');continue}}}
     if(side<0&&e.parks&&far-GAP-2*W-Math.max(...[-2,-1,0,1,2].map(n=>e.parks.get(k+n)||0))<ROOM-.04){no('narrow');continue}
     if(far>11){no('wide');continue}
     // along the kerb, not the lane
     const slip=(chance(own+9)-.5)*Math.max(0,PLACE-2*L-.5),bx=px+O.dx*slip,bz=pz+O.dz*slip,ends=[-L,L].map(d=>{const x=bx+O.dx*d+nx*(far-W),z=bz+O.dz*d+nz*(far-W),c=R.kerb(x,z);return c&&c.d<0&&Math.abs(c.d+W)<.75&&c.x*nx+c.z*nz<-.85?[x+c.x*(W+GAP+c.d),z+c.z*(W+GAP+c.d)]:null});
     if(!ends[0]||!ends[1]){no('kerb bends');continue}
     const x=(ends[0][0]+ends[1][0])/2,z=(ends[0][1]+ends[1][1])/2,l=Math.hypot(ends[1][0]-ends[0][0],ends[1][1]-ends[0][1]),dx=(ends[1][0]-ends[0][0])/l,dz=(ends[1][1]-ends[0][1])/l,mx=-dz*side,mz=dx*side;
     const at=(u,w)=>[x+dx*u+mx*w,z+dz*u+mz*w],five=[[0,0],[-L,-W],[L,-W],[-L,W-.1],[L,W-.1],[0,-W]];
     // bump-outs between the ends, and the middle of the lane again
     if([-L*.5,0,L*.5].some(u=>{const c=R.kerb(...at(u,W-.05));return !c||c.d>0})||(px-x)*-mx+(pz-z)*-mz<W+ROOM-.06-aside){no('kerb bends');continue}
     if(R.deck(x,z)!==null){no('bridge');continue}
     if(five.some(([u,w])=>{const c=GroundCover.at(...at(u,w));return c&&c!=='road'&&c!=='walk'})){no('no kerb');continue}
     if(five.some(([u,w])=>R.taken(...at(u,w),.2))){no('wall or track');continue}
     if(five.some(([u,w])=>R.kept(...at(u,w),.35))||docks.some(d=>{const a=d[1]-x,b=d[2]-z;return Math.abs(a*dx+b*dz)<L+(d[0]==='hydrant'?4.6:1)&&Math.abs(a*mx+b*mz)<W+(d[0]==='hydrant'?3:1)})){no('claimed');continue}
     if([-L,0,L].some(u=>BusStops.columns(...at(u,0),W+.15))){no('column');continue}
     if(bikes.some(b=>[-L,0,L].some(u=>seg(...at(u,0),b[0],b[1],b[2],b[3])<W+b[4]-.1))){no('bike lane');continue}
     if(walks.some(w=>{const a=w[0]-x,b=w[1]-z;return Math.abs(a*dx+b*dz)<L+2.6&&Math.abs(a*mx+b*mz)<12})){no('crosswalk');continue}
     if(BusStops.near(x,z,36).some(o=>{const a=x-o.x,b=z-o.z,u=a*o.hx+b*o.hz;return mx*-o.hz+mz*o.hx>.7&&Math.abs(-a*o.hz+b*o.hx)<9&&u>-27-L&&u<12+L})){no('bus stop');continue}
     if([-L*.8,0,L*.8].some(u=>[1,2.6].some(w=>{const c=GroundCover.at(...at(u,W+GAP+w));return c==='drive'||c==='alley'||c==='road'}))){no('driveway');continue}
     if(crossed(x,z,dx,dz,L,W,id)){no('lane');continue}
     if([-L,0,L].some(u=>Buses.passes(...at(u,0),W+1.27))){no('bus turns');continue}
     if(r>want){no('free');continue}
     if(aside)(e.parks??=new Map()).set(k,aside);
     out.push({id:own,k:kind,x,z,a:Math.atan2(-dx,-dz),dx,dz,c:PAINT[Math.floor(chance(own+31)*PAINT.length)],L,W,H})
    }
   }
  }
  // two streets that run into each other can both claim the last place
  const ok=[];for(const o of out)if(!ok.some(q=>Math.hypot(q.x-o.x,q.z-o.z)<9&&touch(o,q)))ok.push(o);return ok
 }
 const touch=(o,q)=>{const a=(p,q)=>[[-1,-1],[-1,1],[1,-1],[1,1],[0,1],[0,-1],[0,0]].some(([u,w])=>{const x=q.x+q.dx*q.L*u-q.dz*q.W*w-p.x,z=q.z+q.dz*q.L*u+q.dx*q.W*w-p.z;return Math.abs(x*p.dx+z*p.dz)<p.L+.15&&Math.abs(-x*p.dz+z*p.dx)<p.W+.05});return a(o,q)||a(q,o)};
 /* ---- coming and going ---- */
 const key=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8);
 function show(o){
  if(gone.has(o.id)||o.on||chance(o.id+3)>=amount)return;
  const f=Rebuild.surface(o.x+o.dx*1.4,o.z+o.dz*1.4),b=Rebuild.surface(o.x-o.dx*1.4,o.z-o.dz*1.4);if(!Number.isFinite(f+b)||Math.abs(f-b)>.75)return;
  for(const v of Driver.cars)if(Math.hypot(v.x-o.x,v.z-o.z)<5.2)return;
  o.y=(f+b)/2+.03;o.p=Math.atan2(f-b,2.8);o.on=true;o.m=new Float32Array(M.compose(V.set(o.x,o.y,o.z),Q.setFromEuler(E.set(o.p,o.a,0)),ONE).elements);o.taken=()=>{gone.add(o.id);hide(o,true)};list.push(o);const k=key(o.x,o.z);(cells.get(k)||cells.set(k,[]).get(k)).push(o);dirty=true
 }
 function hide(o,out){
  if(!o.on)return;o.on=false;if(o.col){rmCol(o.col);o.col=null}const i=list.indexOf(o);if(i>=0)list.splice(i,1);const k=key(o.x,o.z),q=cells.get(k);if(q){q.splice(q.indexOf(o),1);if(!q.length)cells.delete(k)}dirty=true
 }
 function drop(k){for(const o of tiles.get(k).cars)hide(o);tiles.delete(k)}
 /* One tile at a time, two milliseconds a frame. */
 function work(p){
  for(const k of tiles.keys()){const t=Rebuild.tiles.get(k);if(!t||tiles.get(k).t!==t)drop(k)}
  for(const k of roads.keys())if(!Rebuild.tiles.has(k))roads.delete(k);
  const t0=performance.now();
  if(!job){
   let best=null,far=REACH+60;for(const [k,r] of roads){const t=Rebuild.tiles.get(k),d=Math.hypot(t.i*128+64-p.x,t.j*128+64-p.z)-64;if(d<far&&Survey.data.tiles[k]===r.t){far=d;best=[k,t,r]}}
   if(!best)return;const [k,t,r]=best;roads.delete(k);if(r.t.suburb)return;job={k,t,g:find(t.i,t.j,r)}
  }
  let r;do r=job.g.next();while(!r.done&&performance.now()-t0<2);stats.ms=Math.max(stats.ms,performance.now()-t0);
  if(r.done){const {k,t}=job;job=null;if(Rebuild.tiles.get(k)!==t)return;if(tiles.has(k))drop(k);tiles.set(k,{t,cars:r.value});for(const o of r.value)show(o)}
 }
 /* ---- drawing ---- */
 const sets=new Map(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),ONE=new T.Vector3(1,1,1),K=new T.Color(),F=new T.Vector3();let seen=null;
 const FAR={altima18:'sedan',bmw_m3_f80:'sedan',trackhawk:'suv',charger20:'muscle',challenger20:'muscle'};
 function set(k,lod){
  const id=k+lod;let m=sets.get(id);if(m)return m;
  m=new T.InstancedMesh(CarModels.geo(k,lod),MAT.car,lod?lod>1?700:90:MOST);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,K.set('#fff'));m.castShadow=lod<2;m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.name='Parked '+k;sets.set(id,m);root.add(m);return m
 }
 function draw(){
  const c=W.cam.position;W.cam.getWorldDirection(F);
  if(!dirty&&seen&&Math.hypot(c.x-seen[0],(c.y-seen[1])*2,c.z-seen[2])<2&&F.x*seen[3]+F.y*seen[4]+F.z*seen[5]>.995)return;dirty=false;seen=[c.x,c.y,c.z,F.x,F.y,F.z];
  for(const m of sets.values())m.count=0;
  // what is behind the camera is left out, with a margin for the next turn of the head
  const half=Math.atan(Math.tan(W.cam.fov*Math.PI/360)*Math.hypot(1,W.cam.aspect))+.14,edge=Math.cos(Math.min(half,Math.PI)),close=[];let n=0;
  for(const o of list){
   const x=o.x-c.x,y=o.y-c.y,z=o.z-c.z,d=Math.hypot(x,y,z);if(d>REACH+70||d>MID+12&&x*F.x+y*F.y+z*F.z<d*edge-6)continue;
   if(d<NEAR)close.push([d,o]);else put(o,d<(FAR[o.k]?NEAR:MID)?1:2);n++
  }
  close.sort((a,b)=>a[0]-b[0]).forEach(([,o],i)=>put(o,i<MOST?0:FAR[o.k]?2:1));
  stats.drawn=n;stats.draws=0;for(const m of sets.values()){m.visible=m.count>0;if(m.count){stats.draws++;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}}
 }
 function put(o,lod){const m=set(lod===2?FAR[o.k]||o.k:o.k,lod);if(m.count>=m.instanceMatrix.count)return;m.instanceMatrix.array.set(o.m,m.count*16);m.setColorAt(m.count++,K.set(o.c))}
 let hard=null;const made=new WeakSet();
 function update(){
  if(!on||!W.scene||!W.cam||!CarModels.ready||!Traffic.ready||!StreetPlace.nodes||!BusStops.ready||Buses.runs.length&&!Buses.ready||Rebuild.loading)return;
  if(!root){root=new T.Group();root.name='Parked cars on the street';W.scene.add(root);CarModels.fields.add(list)}
  const p=W.cam.position,P=Game.P;work(p);list.moved=false;
  if(!hard||hard.n!==list.length||Math.hypot(P.x-hard.x,P.z-hard.z)>5){
   for(const o of list){const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<SOLID&&!o.col){const c=o.col=addCol(o.x,o.z,o.W,o.L,o.a,'parked');c.y0=o.y-.3;c.y1=o.y+o.H}else if(d>SOLID+8&&o.col){rmCol(o.col);o.col=null}}
   // whoever or whatever a quest puts at the kerb keeps its place
   if(typeof Quests!=='undefined')for(const q of Quests.list)if(q.g&&q.spot&&!made.has(q.g)){made.add(q.g);clear(q.spot.x,q.spot.z,4)}
   hard={x:P.x,z:P.z,n:list.length}
  }
  draw();stats.cars=list.length
 }
 /* Does something of this half width, r round x, z, touch a parked car? */
 function hit(x,z,y,r){
  for(let a=Math.floor((x-3.4)/8);a<=Math.floor((x+3.4)/8);a++)for(let b=Math.floor((z-3.4)/8);b<=Math.floor((z+3.4)/8);b++)for(const o of cells.get(a*65536+b)||[]){const u=x-o.x,w=z-o.z;if(Math.abs(o.y-y)<2&&Math.hypot(Math.max(0,Math.abs(u*o.dx+w*o.dz)-o.L),Math.max(0,Math.abs(-u*o.dz+w*o.dx)-o.W))<r)return o}return null
 }
 /* Room for something that is put down here: whatever stands there is gone. */
 function clear(x,z,r){for(const o of [...list])if(Math.hypot(o.x-x,o.z-z)<r){gone.add(o.id);hide(o)}}
 if(on){
  const spawn=Driver.spawn;Driver.spawn=function(k,o,...a){const v=spawn.call(this,k,o,...a);if(v)for(const d of [-1.6,0,1.6]){const q=hit(v.x+Math.sin(v.h)*d,v.z+Math.cos(v.h)*d,v.h0,.9);if(q){gone.add(q.id);hide(q)}}return v};
  const world=updateWorld;updateWorld=function(dt){world(dt);StreetParking.update()}
 }
 /* How far left of its lane a car keeps at s on a narrow street with cars on the right. */
 const aside=(e,s)=>{if(!e?.parks||!amount)return 0;const k=Math.floor(s/PLACE);return Math.max(...[-1,0,1,2].map(n=>e.parks.get(k+n)||0))};
 return {update,aside,hit,clear,list,tiles,stats,find,get busy(){return !!job||roads.size},get amount(){return amount},set amount(v){amount=v;for(const o of [...list])hide(o);for(const t of tiles.values())for(const o of t.cars)show(o)}}
})();
