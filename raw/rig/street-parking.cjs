/* Cars parked along the streets, with "python3 play.py PORT" running:
     node raw/rig/street-parking.cjs [PORT] [PICTURE FOLDER] [x,z ...]
   At each place: how many there are and why other places stay empty, then every car against lanes, bus routes, tracks,
   bus stops, bike stations, walls, other cars and the surveyed roadway. The last place also tests taking and hitting one. */
const rig=require('./page.cjs'),[,,port=8172,shots='',...at]=process.argv,spots=(at.length?at:['-588,262','1000,2300','354,-2117','-3369,71','4287,-4897']).map(s=>s.split(',').map(Number));
rig(port,shots,async({p,step,pic})=>{
 await p.evaluate(()=>{Hero.god=1;W.day=.5;W.weather='clear';window.full=async()=>{await calm(4);for(let i=0;i<900;i++){tick(1);if(i%8===0)await rest(8);if(i>60&&!StreetParking.busy&&!Rebuild.loading)break}tick(3)}});
 for(const [x,z] of spots){
  await step(x+','+z,async([x,z])=>{
   StreetParking.stats.why={};StreetParking.stats.places=StreetParking.stats.ms=0;if(!await fly({n:'t',x,z,street:1}))return{bad:1,no:'landing'};await full();
   const L=StreetParking.list,o={cars:L.length,draws:StreetParking.stats.draws,ms:+StreetParking.stats.ms.toFixed(1),why:StreetParking.stats.why},bad={lane:[],bus:[],rail:[],stop:[],bike:[],wall:[],off:[],each:[]},f=v=>+v.toFixed(1),add=(k,o,...m)=>bad[k].push([f(o.x),f(o.z),...m]);
   const gap=(o,x,z)=>{const u=x-o.x,w=z-o.z;return Math.hypot(Math.max(0,Math.abs(u*o.dx+w*o.dz)-o.L),Math.max(0,Math.abs(-u*o.dz+w*o.dx)-o.W))},worst={};
   const near=(x,z,y,k,r,m)=>{for(const o of L)if(Math.abs(o.x-x)<7&&Math.abs(o.z-z)<7&&!(y===y&&Math.abs(y-o.y)>3)){const d=gap(o,x,z);if(d<r){const q=(worst[k]??=new Map()).get(o);if(!q||d<q[0])worst[k].set(o,[d,m])}}};
   const q={};for(const i of Traffic.near(x,z,330)){const e=Traffic.edge(i);if(e.f)continue;for(const l of e.lanes)for(let s=0;s<l.L;s+=1){Traffic.at(l,s,q);const k=StreetParking.aside(e,s);near(q.x+q.dz*k,q.z-q.dx*k,q.y,'lane',1.05,e.id)}}
   const B=[0,0,0];for(const R of Buses.runs){if(R.box[0]>x+300||R.box[2]<x-300||R.box[1]>z+300||R.box[3]<z-300)continue;if(!R.built)Buses.build(R);for(let s=0;s<R.L;s+=2){Buses.at(R,s,B);if(Math.abs(B[0]-x)<330&&Math.abs(B[2]-z)<330)near(B[0],B[2],B[1],'bus',1.25,R.id)}}
   for(const l of Rails.open?.values()||[])for(const r of l)if(Math.abs(r.a[0]-x)<330&&Math.abs(r.a[2]-z)<330){const n=Math.ceil(Math.hypot(r.b[0]-r.a[0],r.b[2]-r.a[2]));for(let i=0;i<=n;i++)near(r.a[0]+(r.b[0]-r.a[0])*i/n,r.a[2]+(r.b[2]-r.a[2])*i/n,r.a[1],'rail',1.35,r.kind)}
   for(const k in worst)for(const [o,[d,m]] of worst[k])add(k,o,f(d),m);
   for(const s of BusStops.near(x,z,330))if(s.settled)for(const o of L){if(gap(o,s.x,s.z)<1.2)add('stop',o,s.name)}
   for(const b of BikeShare.list||[])if(!b.demo)for(const o of L)if(gap(o,b.x,b.z)<.6)add('bike',o,b.name);
   for(const o of L){
    for(const [u,w] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const X=o.x+(o.dx*o.L*u-o.dz*o.W*w)*.88,Z=o.z+(o.dz*o.L*u+o.dx*o.W*w)*.88,g=GroundCover.at(X,Z);if(g&&g!=='road'&&g!=='walk'){add('off',o,g);break}if(Math.abs(Rebuild.surface(X,Z)-o.y)>.5){add('off',o,'height',f(Rebuild.surface(X,Z)-o.y));break}}
    if(o.col){const c=o.col;rmCol(c);for(const u of [-.6,0,.6])if(collide({x:o.x+o.dx*o.L*u,z:o.z+o.dz*o.L*u,y:o.y+.7},.8)){add('wall',o);break}o.col=addCol(o.x,o.z,o.W,o.L,o.a,'parked');o.col.y0=c.y0;o.col.y1=c.y1}
    for(const q of L)if(q.id>o.id&&Math.hypot(q.x-o.x,q.z-o.z)<5.6&&gap(o,q.x-q.dx*q.L*Math.sign((q.x-o.x)*q.dx+(q.z-o.z)*q.dz),q.z-q.dz*q.L*Math.sign((q.x-o.x)*q.dx+(q.z-o.z)*q.dz))<.05)add('each',o,f(q.x),f(q.z))
   }
   for(const k in bad){o[k]=[bad[k].length,...bad[k].slice(0,4)]}o.bad=bad.rail.length||bad.each.length||bad.stop.length||bad.lane.length>L.length*.01||bad.bus.length>L.length*.03||bad.wall.length||!L.length;return o
  },[x,z]);
  if(shots){await p.evaluate(()=>{const P=Game.P,o=StreetParking.list.slice().sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[4];if(o)Object.assign(P,{x:o.x+o.dz*3.1-o.dx*9,z:o.z-o.dx*3.1-o.dz*9,y:o.y,yaw:Math.atan2(-o.dx,-o.dz),pitch:-.04});tick(8)});await pic(`street_${x}_${z}`)}
 }
 await step('broken into',()=>{const P=Game.P,o=StreetParking.list.filter(o=>o.col).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0],r=0;Object.assign(P,{x:o.x+o.dz*(o.W+.5),z:o.z-o.dx*(o.W+.5),y:o.y});tick(4);const q=Driver.closest();window.o_=o;if(q?.o!==o)return{bad:1,q:q&&Object.keys(q)};E();const w=!!Steal.w;Steal.stop();const v=Driver.board(q);tick(3);return{w,k:o.k,bad:!w||!v||StreetParking.list.includes(o)||o.col||Driver.on!==v,y:v&&+(v.h0-o.y).toFixed(2)}});
 await step('hit',()=>{Driver.leave();const free=o=>[5,7,9,11,13].every(d=>!collide({x:o.x-o.dx*d+o.dz*.8,z:o.z-o.dz*d-o.dx*.8,y:o.y+.6},1.1)),o=StreetParking.list.filter(o=>o.col&&free(o)).sort((a,b)=>Math.hypot(a.x-o_.x,a.z-o_.z)-Math.hypot(b.x-o_.x,b.z-o_.z))[0],v=Driver.cars.at(-1);Driver.enter(v);const h=Math.atan2(-o.dx,-o.dz);Object.assign(v,{x:o.x-o.dx*12+o.dz*.8,z:o.z-o.dz*12-o.dx*.8,h});v.rd.h=h;v.rd.vx=o.dx*14;v.rd.vz=o.dz*14;const n=Driver.cars.length;tick(40);return{bad:StreetParking.list.includes(o)||Driver.cars.length<=n,hp:v.hp|0,cars:Driver.cars.length-n}});
 await step('stays away',async()=>{const id=o_.id;Driver.leave();StreetParking.amount=0;const n=StreetParking.list.length;StreetParking.amount=1;return{bad:n||StreetParking.list.some(o=>o.id===id),back:StreetParking.list.length}});
});
