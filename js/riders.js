/* riders.js: the people in the train stations and on the trains.

   Some wait along the platform where the doors will be, on their phone, talking
   or on a bench. Some just wander about, upstairs in the hall too. When a train
   opens its doors, whoever gets off comes first, then those waiting step in and
   ride along. New ones come down the stairs.

   How many: a weekday's real boardings at that station (ON below), spread over
   the day like people on foot (Crowd.share), times the minutes one waits.

   A Place is one station as a half-metre grid of spots to stand, found by asking
   the same floors that hold the player up, with the way to every exit worked out
   once. Stations (stations.js) and the El (metro.js) differ only in adapt().
   People use the looks, the fear and the falling of crowd.js, in a list of their
   own, because those on the street belong to a sidewalk and these don't. */
'use strict';
const Riders=(()=>{
 const P=Game.P,G=.5,MOST=110,ABOARD=60,REACH=150,READY=260;
 /* Boardings on a weekday. El and Broad Street: SEPTA's stations of 2012; trolley tunnel, Norristown and Media lines: fall 2022; Regional Rail: Wikipedia's list. See SOURCES.md. */
 const ON={
  L:'69th St 12942,Millbourne 277,63rd 1529,60th 4542,56th 4004,52nd 6849,46th 3511,40th 4921,34th 4893,Drexel 5534,15th 23739,13th 6034,8th 9474,5th 3467,2nd 2848,Spring Garden 2334,Front-Girard 2833,Berks 807,York 1331,Huntingdon 1371,Somerset 1791,Kensington 4487,Tioga 1363,Erie 3730,Church 652,Arrott 4196,Frankford 14200',
  S:'NRG 2432,Oregon 2509,Snyder 3812,Tasker 3390,Ellsworth 2437,Lombard 2293,Walnut 5417,15th 12685,Race 2066,Broad-Spring 4876,Fairmount 1534,Broad-Girard 3763,Cecil 5437,Susquehanna 2605,North Phil 3917,Broad-All 3273,Erie 7086,Hunting 2805,Wyoming 2296,Logan 2317,Olney 16542,Fern Rock 4701,8th 3288,Chinatown 102,69th 3936,Parkview 73,Township 76,Penfield 117,Beechwood 118,Wynnewood 95,Ardmore J 300,Ardmore A 96,Haverford 117,Bryn Mawr 525,Roberts 75,Garrett 95,Stadium 12,Villanova 119,Radnor 285,County 23,Matsonford 25,Gulph 345,Hughes 200,DeKalb 239,Bridgeport 83,Norristown 1722',
  T:'13th 4245,15th 5144,19th 2046,22nd 1458,Drexel 2594,33rd 584,36th 657,37th 854,69th 1000,Fairfield 118,Walnut 150,Avon 204,Hilltop 136,Beverly 281,Congress 100,Lansdowne 547,Drexel Park 25,Irvington 35,Drexel Hill 273,Huey 56,School 44,Aronimink 169,Anderson 42,Drexelbrook 70,Drexeline 55,Scenic 27,Saxer 73,Woodland 26,Springfield Mall 143,Providence 140,Garrettford 135,Drexel Manor 58,Marshall 85,Baltimore 188,Penn St 29,North St 150,Bartram 55,Andrews 31,MacDade 589',
  R:'Gray 9920,Suburban 25062,Jefferson 12122,Penn Med 2605,Temple 3191,North Broad 142,East Falls 835,Wissahickon 520,Manayunk 723,Ivy Ridge 703,Airport Terminals E 388,Airport Terminals C 418,Airport Terminal B 425,Airport Terminal A 400,Eastwick 354,Wayne J 375,Fern Rock 650,Melrose 507,Overbrook 774,Angora 26,49th 42,Chestnut Hill W 308,Highland 70,St. Martins 201,Carpenter 342,Upsal 356,Tulpehocken 194,Chelten 359,Queen 427,North Philadelphia 195,Olney 170,Lawndale 168,Cheltenham 293,Ryers 357,Fox Chase 1446,Torresdale 1227,Holmesburg 471,Tacony 192,Bridesburg 164,Wister 64,Germantown 102,Washington 162,Stenton 382,Sedgwick 258,Mount Airy 208,Wyndmoor 109,Chestnut Hill E 224,Wynnefield 58,Miquon 444,Spring Mill 509,Conshohocken 771,Norristown T 856,Main 185,Norristown E 300,Curtis 68,Sharon 98,Folcroft 167,Glenolden 170,Norwood 267,Prospect 182,Ridley 217,Crum 62,Elkins 302,Jenkintown 1246,Glenside 1213,Ardsley 146,Roslyn 285,Crestmont 66,Willow 388,North Hills 208,Oreland 243,Fort Wash 1125,Narberth 714,Wynnewood 765,Ardmore 821,Haverford 404,Bryn Mawr 937,Rosemont 323,Villanova 466,Radnor 586,St. Davids 242,Wayne 526,Strafford 780,Devon 455,Berwyn 363,Noble 197,Rydal 121,Meadowbrook 122,Bethayres 636,Philmont 595,Forest 367,Somerton 724,Fernwood 72,Lansdowne 321,Gladstone 195,Clifton 269,Primos 652,Secane 564,Morton 612,Swarthmore 790,Wallingford 280,Moylan 221,Media 512,Elwyn 425,Cornwells 1505'
 },GUESS={L:2500,S:900,T:60,R:200},WAIT={L:6,S:7,T:6,R:12};
 for(const k in ON)ON[k]=ON[k].split(',').map(v=>{const i=v.lastIndexOf(' ');return [v.slice(0,i),+v.slice(i+1)]}).sort((a,b)=>b[0].length-a[0].length);
 const a=[],places=new Map(),riding=new Map(),to={};
 let job=null,beat=0,eye=P,sunk=false,quiet=0,budget=0,last=null,trains=[],live=[];
 const hyp=Math.hypot,cellKey=(i,j)=>i*65536+j;
 /* ---- a station as a grid ---- */
 /* What a station of either kind has to tell: its floor, where to start looking, its exits and its trains' doors. */
 function adapt(key){
  const el=key[0]==='L',id=key.slice(1);
  if(el){
   const st=Metro.stations[+id],at=(s,v,h=0)=>Metro.at(s,v,h),c=at(st.s,0);
   return {key,el,st,name:st.name,mode:'L',x:c[0],z:c[2],y:st.under?c[1]+1.17:c[1]+1.17,under:!!st.under,half:60,
    floor(x,z,y){const q=Metro.locate(x,z);if(!q)return null;const f=Metro.floor(q.s,q.v,y);if(!f||!f.r||f.st!==st)return null;
     // The posts along an island and the cashier's booth have nothing that stops you.
     if(st.island&&!f.r.stair&&Math.abs(q.v)<.45||f.r.mezz&&Math.abs(q.s-st.s)<2.1&&Math.abs(q.v)<1.3)return null;return f.f},
    seeds:()=>[-40,0,40].flatMap(o=>(st.island?[-1.4,1.4]:[-st.edge-1.5,st.edge+1.5]).map(v=>at(st.s+o,v,1.17))),
    exits:()=>st.stairs.filter(q=>q.street).map(q=>{const s=q.street>0?q.b:q.a,d=Math.sign(s-(q.street>0?q.a:q.b)),p=at(s-d*.3,(q.v0+q.v1)/2);return [p[0],q.street>0?q.yb:q.ya,p[2]]}),
    berths:()=>[1,-1].filter(d=>!(st.id===Metro.stations.length-1&&d>0||st.id===0&&d<0)).map(d=>({...Metro.berth(st.id,d),k:CAR.L,w:1}))}
  }
  const st=Stations.list.find(s=>String(s.id)===id),y=p=>p.c[p.c.length>>1][2]+p.up;
  return {key,el,st,name:st.n,mode:st.m,x:st.c[0],z:st.c[1],y:y(st.P[0]),under:!!st.u,half:Math.max(...st.P.flatMap(p=>[p.c[0],p.c.at(-1)]).map(q=>hyp(q[0]-st.c[0],q[1]-st.c[1]))),
   floor(x,z,y){const f=Stations.floor(x,z,y);if(!f||f.st!==st)return null;if(!f.stair)for(const c of st.C)if(Math.abs(c[0]-x)<.5&&Math.abs(c[2]-z)<.5&&Math.abs(c[1]-y)<1)return null;return f.y},
   seeds:()=>st.P.flatMap(p=>{const n=p.c.length;return [.1,.3,.5,.7,.9].flatMap(f=>{const i=Math.min(n-2,Math.floor(n*f)),q=p.c[i],r=p.c[i+1],l=hyp(r[0]-q[0],r[1]-q[1])||1;return [0,-1,1].map(o=>{const v=o*p.w[i]*.28;return [q[0]-(r[1]-q[1])/l*v,q[2]+p.up,q[1]+(r[0]-q[0])/l*v]})})}),
   exits:()=>st.st.filter(q=>q.kind!=='i').map(q=>{const base=y(st.P.reduce((b,p)=>{const d=p=>Math.min(...p.c.map(c=>hyp(c[0]-q.x0,c[1]-q.z0)));return d(p)<d(b)?p:b})),up=q.kind==='s'||Math.abs(q.y1-base)>Math.abs(q.y0-base),s=up?q.l-.3:.3;return [q.x0+q.tx*s,lerp(q.y0,q.y1,s/q.l),q.z0+q.tz*s]}),
   berths(){const out=[];for(const q of Trains.plans)for(const s of q.stops){if(String(s.id)!==id||ends(q,s))continue;const o={r:s.run,s:s.s};out.push({cars:Array.from({length:q.cars},(_,i)=>Trains.pose(q,o,i)),sx:s.side||1,k:CAR.of(q),w:3600/q.head})}return out}}
 }
 // Where everybody has to get off.
 const ends=(q,s)=>s.final||q.two&&q.sv.ends[s.run]==='turn'&&s.next?.run!==s.run;
 /* What the inside of a car is like: half width, doors, seats. */
 const CAR=(()=>{
  const seats=(L,W,doors,dw,pair,nose=0)=>{
   const out=[],E=[-L/2+nose,...doors.flatMap(d=>[d-dw/2,d+dw/2]),L/2];
   for(const sd of[-1,1])for(let i=0;i<E.length;i+=2){
    const p=E[i]+(i===0?2:.22),q=E[i+1]-(i===E.length-2?.9:.22);if(q-p<.7)continue;
    // In pairs facing forward, or along the wall facing the aisle.
    if(pair){const r0=E[i]+(i===0?1.9:.22),r1=E[i+1]-.22,n=Math.floor((r1-r0)/.84),o=(r1-r0-n*.84)/2;for(let j=0;j<n;j++)out.push([sd*(W/2-.6),r0+o+(j+.5)*.84,Math.PI])}
    else for(let u=p+.4;u<q-.3;u+=.72)out.push([sd*(W/2-.34),u,sd>0?-Math.PI/2:Math.PI/2])
   }
   return out
  },made=new Map(),make=(W,L,doors,dw,pair,nose,none)=>({W,L,doors,dw,seats:none?[]:seats(L,W,doors,dw,pair,nose),aisle:pair?.28:.42});
  return {L:make(3,16.8,[-2,6.2],1.3,false,1),of(q){if(!made.has(q.art)){const s=q.spec;made.set(q.art,make(s.W,s.L,s.doors,s.dw,s.seats==='pair',s.nose||.8,!!s.make||s.seats==='trolley'))}return made.get(q.art)}}
 })();
 /* A door of car i: where it is along the car. The last car stands the other way round. */
 const doorsOf=(k,i,n)=>k.doors.map(d=>i===n-1&&n>1?-d:d);
 const world=(c,w,u,o=to)=>{const cs=Math.cos(c.yaw),s=Math.sin(c.yaw);o.x=c.x+w*cs+u*s;o.z=c.z-w*s+u*cs;o.y=c.y-Math.sin(c.pitch)*u;return o};
 const local=(c,x,z)=>{const cs=Math.cos(c.yaw),s=Math.sin(c.yaw),p=x-c.x,q=z-c.z;return [p*cs-q*s,p*s+q*cs]};
 function* lay(pl){
  const X=[],Y=[],Z=[],M=pl.grid=new Map(),open=[];pl.X=X;pl.Y=Y;pl.Z=Z;
  const has=(i,j,y,r=.3)=>{for(const n of M.get(cellKey(i,j))||[])if(Math.abs(Y[n]-y)<r)return n;return -1};
  const put=(i,j,y)=>{
   const x=i*G,z=j*G,f=pl.floor(x,z,y);if(f===null||has(i,j,f)>=0)return;
   for(const [p,q] of[[.3,0],[-.3,0],[0,.3],[0,-.3]])if(pl.floor(x+p,z+q,f)===null)return;
   if(collide({x,y:f+.6,z},.2))return;
   const n=X.length,k=cellKey(i,j);X.push(x);Y.push(f);Z.push(z);if(!M.has(k))M.set(k,[]);M.get(k).push(n);open.push(n)
  };
  for(const [x,y,z] of pl.seeds())for(const e of[0,1])put(Math.floor(x/G)+e,Math.floor(z/G)+e,y);
  for(let h=0;h<open.length&&X.length<24000;h++){const n=open[h],i=Math.round(X[n]/G),j=Math.round(Z[n]/G);put(i+1,j,Y[n]);put(i-1,j,Y[n]);put(i,j+1,Y[n]);put(i,j-1,Y[n]);if(h%24===0)yield}
  const N=X.length;pl.N=N;
  // Eight ways on from every spot, straight ones first, and how much room there is.
  const J=pl.J=new Int32Array(N*8).fill(-1),R=pl.R=new Uint8Array(N),D=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
  for(let n=0;n<N;n++){
   const i=Math.round(X[n]/G),j=Math.round(Z[n]/G);let free=0;
   for(let d=0;d<8;d++){const m=has(i+D[d][0],j+D[d][1],Y[n],.5);if(d<4){J[n*8+d]=m;if(m>=0)free++}else if(m>=0&&J[n*8+d-4]>=0&&J[n*8+(d-3)%4]>=0)J[n*8+d]=m}
   R[n]=4-free;if(n%120===0)yield
  }
  yield;
  // The exits, and from every spot the next one towards each.
  const E=pl.exits().map(([x,y,z])=>nearest(pl,x,z,y,1.6)).filter((n,i,l)=>n>=0&&l.indexOf(n)===i).slice(0,10);pl.doors=E.length>0;
  if(!E.length)for(const p of pl.el?[]:pl.st.P)for(const q of[p.c[0],p.c.at(-1)]){const n=nearest(pl,q[0],q[1],q[2]+p.up,4);if(n>=0&&!E.includes(n))E.push(n)}
  pl.E=[];
  for(const e of E){
   const next=new Int32Array(N).fill(-1),cost=new Float32Array(N).fill(1e9),H=heap();cost[e]=0;next[e]=e;H.push(0,e);let k=0;
   while(H.n){const n=H.pop(),c=cost[n];if(H.key>c+1e-3)continue;for(let d=0;d<8;d++){const m=J[n*8+d];if(m<0)continue;const q=c+(d<4?1:1.414)*(1+R[m]*.7);if(q<cost[m]-1e-4){cost[m]=q;next[m]=n;H.push(q,m)}}if(++k%60===0)yield}
   pl.E.push({n:e,next,cost})
  }
  // Where the doors of every train that stops here will be.
  pl.B=[];
  for(const b of pl.berths()){
   const at=[];b.cars.forEach((c,i)=>{for(const u of doorsOf(b.k,i,b.cars.length)){const o=world(c,b.sx*(b.k.W/2+.75),u,{}),n=nearest(pl,o.x,o.z,o.y,1.3,1.5);if(n>=0)at.push({x:o.x,z:o.z,y:Y[n],n,ox:Math.cos(c.yaw)*b.sx,oz:-Math.sin(c.yaw)*b.sx})}});
   if(at.length)pl.B.push({at,w:b.w});yield
  }
  pl.seats=[];
  if(!pl.el)for(const o of Stations.built.get(pl.st.id)?.col||[])if(Math.abs(o.d-.25)<.01&&o.w>.9&&o.w<1.05)for(const e of[-.5,.5]){
   const x=o.x+o.c*e,z=o.z-o.s*e;let b=null,l=1e9;for(const B of pl.B)for(const q of B.at){const d=hyp(q.x-x,q.z-z);if(d<l){l=d;b=q}}
   if(!b)continue;const s=(b.ox*o.s+b.oz*o.c)>0?-1:1,n=nearest(pl,x+o.s*s*.75,z+o.c*s*.75,o.y0+.2,1);if(n>=0)pl.seats.push({x,z,y:Y[n],n,a:Math.atan2(o.s*s,o.c*s)})
  }
  const T=ON[pl.mode]?.find(([n])=>pl.name.startsWith(n));pl.on=T?T[1]:GUESS[pl.mode]||200;pl.ready=true
 }
 function heap(){
  const K=[],V=[];return {get n(){return K.length},key:0,push(k,v){let i=K.length;K.push(k);V.push(v);while(i){const p=i-1>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v},
   pop(){const v=V[0];this.key=K[0];const k=K.pop(),w=V.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=w}return v}}
 }
 function nearest(pl,x,z,y,r=1.5,dy=1){
  const i0=Math.round(x/G),j0=Math.round(z/G),k=Math.ceil(r/G);let b=-1,l=r*r;
  for(let i=i0-k;i<=i0+k;i++)for(let j=j0-k;j<=j0+k;j++)for(const n of pl.grid.get(cellKey(i,j))||[]){if(Math.abs(pl.Y[n]-y)>dy)continue;const d=(pl.X[n]-x)**2+(pl.Z[n]-z)**2;if(d<l){l=d;b=n}}
  return b
 }
 const stands=(pl,x,z,y)=>{for(const n of pl.grid.get(cellKey(Math.round(x/G),Math.round(z/G)))||[])if(Math.abs(pl.Y[n]-y)<.55)return n;return -1};
 /* ---- ways through it ---- */
 function straight(pl,p,q){
  const d=hyp(pl.X[q]-pl.X[p],pl.Z[q]-pl.Z[p]),k=Math.ceil(d/.12);let y=pl.Y[p];
  // Along an edge the spot may be there and the line between two of them not.
  for(let i=1;i<k;i++){const x=lerp(pl.X[p],pl.X[q],i/k),z=lerp(pl.Z[p],pl.Z[q],i/k),n=stands(pl,x,z,y);if(n<0||pl.R[n]&&pl.floor(x,z,y)===null)return false;y=pl.Y[n]}return Math.abs(y-pl.Y[q])<.55
 }
 // A chain of spots becomes a few corners.
 function pull(pl,c){
  const out=[];let i=0;while(i<c.length-1){let j=Math.min(c.length-1,i+24);while(j>i+1&&!straight(pl,c[i],c[j]))j=j-i>6?j-3:j-1;if(j<=i)j=i+1;out.push(c[j]);i=j}
  return out.map(n=>({x:pl.X[n],y:pl.Y[n],z:pl.Z[n]}))
 }
 const chain=(e,n)=>{if(e.next[n]<0)return null;const c=[n];while(n!==e.n&&c.length<4000)c.push(n=e.next[n]);return c};
 function search(pl,s,t){
  if(s===t)return [];if(straight(pl,s,t))return pull(pl,[s,t]);
  const C=new Map([[s,0]]),F=new Map(),H=heap(),h=n=>hyp(pl.X[n]-pl.X[t],pl.Z[n]-pl.Z[t])/G;H.push(h(s),s);let k=0;
  while(H.n&&k++<3000){
   const n=H.pop();if(n===t){const c=[t];let m=t;while(m!==s)c.push(m=F.get(m));return pull(pl,c.reverse())}
   const c=C.get(n);if(H.key>c+h(n)+1e-3)continue;
   for(let d=0;d<8;d++){const m=pl.J[n*8+d];if(m<0)continue;const q=c+(d<4?1:1.414)*(1+pl.R[m]*.5);if(q<(C.get(m)??1e9)-1e-4){C.set(m,q);F.set(m,n);H.push(q+h(m),m)}}
  }
  return null
 }
 const here=p=>{const pl=p.pl,n=stands(pl,p.x,p.z,p.y);return n>=0?n:nearest(pl,p.x,p.z,p.y,2.5)};
 function go(p,path,then){p.path=path;p.pi=0;p.then=then;p.mode='go';p.hold=0;p.code=undefined;p.stuck=0;p.near=1e9;p.talk=0;p.seat=null}
 /* ---- who ---- */
 const looks=()=>Math.floor(Math.random()*Crowd.LOOK);
 function person(pl,n,o){const p=Crowd.make(looks(),pl?pl.X[n]:0,pl?pl.Y[n]:0,pl?pl.Z[n]:0,{rider:1,pl,mode:'wait',until:rnd(1,12),sp:rnd(1,1.55),...o});p.a=rnd(0,TAU);a.push(p);return p}
 function drop(p){const i=a.indexOf(p);if(i>=0)a.splice(i,1)}
 const crowdedAt=(pl,x,z,y,r=.7,me)=>a.some(q=>q!==me&&q.pl===pl&&!q.car&&Math.abs((q.gx??q.x)-x)<r&&Math.abs((q.gz??q.z)-z)<r&&Math.abs(q.y-y)<1.5);
 /* A place to wait: by one of the doors to come, behind the yellow strip. */
 function berth(pl,p){
  let w=0;for(const b of pl.B)w+=b.w;if(!w)return null;
  for(let t=0;t<7;t++){
   let k=Math.random()*w,b=pl.B.at(-1);for(const q of pl.B)if((k-=q.w)<0){b=q;break}
   const d=pick(b.at),e=rnd(-2.8,2.8),o=rnd(.25,2),x=d.x+d.ox*o-d.oz*e,z=d.z+d.oz*o+d.ox*e,n=nearest(pl,x,z,d.y,1);
   if(n<0||crowdedAt(pl,pl.X[n],pl.Z[n],d.y,.7,p))continue;const g=(pl.X[n]-d.x)*d.ox+(pl.Z[n]-d.z)*d.oz;if(g<-.05&&t<6)continue;
   return {n,face:Math.atan2(-d.ox,-d.oz)}
  }
  return null
 }
 /* Stand at spot s and wait there. */
 function settle(p,s){p.mode='wait';p.face=s.face;p.want=s.face+rnd(-.6,.6);p.until=rnd(3,16);p.hold=pick([0,0,7,7,7,8]);p.roam=0;p.path=null}
 const SITS=p=>{const s=p.seat;p.mode='sit';p.code=-1;p.x=s.x;p.z=s.z;p.y=s.y;p.a=s.a;p.face=s.a;p.until=rnd(60,300)};
 const freeSeat=pl=>{const l=pl.seats.filter(s=>!a.some(p=>p.seat===s));return l.length?pick(l):null};
 const some=pl=>{for(let i=0;i<8;i++){const n=Math.floor(Math.random()*pl.N);if(pl.R[n]===0&&!crowdedAt(pl,pl.X[n],pl.Z[n],pl.Y[n]))return n}return Math.floor(Math.random()*pl.N)};
 const hidden=(x,y,z,d)=>{const r=hyp(x-eye.x,z-eye.z);return r>d||r>9&&(!inView(x,z,2)||Math.abs(y-eye.y)>2.8)};
 /* The station as it is when you get there. */
 function fill(pl){
  let w=pl.want[0],r=pl.want[1];
  while(w>0){
   w--;const s=Math.random()<.14&&freeSeat(pl);if(s){if(hidden(s.x,s.y,s.z,5))SITS(Object.assign(person(pl,s.n),{seat:s}));continue}
   const b=berth(pl);if(!b||!hidden(pl.X[b.n],pl.Y[b.n],pl.Z[b.n],5))continue;const p=person(pl,b.n);settle(p,b);p.a=p.want;
   // Two who know each other.
   if(w>0&&Math.random()<.3){const e=p.face+Math.PI/2,n=nearest(pl,p.x+Math.sin(e)*.85,p.z+Math.cos(e)*.85,p.y,.5);if(n>=0&&!crowdedAt(pl,pl.X[n],pl.Z[n],p.y,.5,p)){w--;const q=person(pl,n);settle(q,{face:p.face});chat(p,q)}}
  }
  while(r-->0&&pl.N){const n=some(pl);if(hidden(pl.X[n],pl.Y[n],pl.Z[n],5))person(pl,n,{roam:1,until:rnd(0,6)})}
 }
 function chat(p,q){const d=Math.atan2(q.x-p.x,q.z-p.z);p.want=p.a=d;q.want=q.a=d+Math.PI;p.talk=q.talk=1;p.until=q.until=rnd(25,90)}
 /* One more comes in from the street. */
 function enter(pl,roam){
  const E=pl.E.filter(e=>hidden(pl.X[e.n],pl.Y[e.n],pl.Z[e.n],pl.doors?34:60));if(!E.length)return false;const e=pick(E);
  const s=roam?{n:some(pl)}:Math.random()<.14&&freeSeat(pl)||berth(pl);if(!s)return false;const c=chain(e,s.n);if(!c)return false;
  const p=person(pl,e.n,{roam:roam?1:0});aim(p,s);go(p,pull(pl,c.reverse()),q=>s.a!==undefined?(q.seat=s,SITS(q)):roam?rest(q):settle(q,s));if(s.a!==undefined)p.seat=s;return true
 }
 const aim=(p,s)=>{p.gx=s.x??p.pl.X[s.n];p.gz=s.z??p.pl.Z[s.n]};
 const rest=p=>{p.mode='wait';p.path=null;p.until=rnd(1.5,11);p.hold=pick([0,0,0,7,7,8]);p.want=p.a+rnd(-1.6,1.6)};
 /* Out by the exit that is nearest from here, or now and then another one. */
 function leave(p,run,from){
  const pl=p.pl,n=here(p);if(n<0){drop(p);return}let b=null,l=1e9;
  for(const e of pl.E){if(e.next[n]<0)continue;let c=e.cost[n]*(run?1:rnd(.7,1.5));if(from){const k=e.next[n],q=e.next[k],x=from.x-p.x,z=from.z-p.z;if((pl.X[q]-p.x)*x+(pl.Z[q]-p.z)*z>0)c+=500}if(c<l){l=c;b=e}}
  p.roam=0;p.gx=p.gz=undefined;if(!b){p.roam=1;rest(p);return}
  p.out=1;go(p,pull(pl,chain(b,n)),q=>{q.fear=0;q.path=null;if(!pl.under&&Crowd.join(q)){drop(q);return}q.mode='gone'})
 }
 /* ---- trains ---- */
 /* Every train that is drawn now, the El's and the others in the same words. */
 function look(){
  const o=[];
  for(const p of Metro.trains){const s=p.stop;o.push({key:'L'+p.k,way:p.dir,cars:p.cars,sx:p.sx,k:CAR.L,open:p.open,left:p.left??0,at:s===undefined?null:'L'+s,end:s===Metro.stations.length-1&&p.dir>0||s===0&&p.dir<0})}
  for(const p of Trains.now){if(p.q.mode==='T'&&!p.o.stop&&!riding.has(p.q.id+':'+p.k)&&p.q.art==='G')continue;const s=p.o.stop;o.push({key:p.q.id+':'+p.k,way:p.o.r,cars:p.cars,sx:p.sx,k:CAR.of(p.q),open:p.o.open,left:p.o.left??0,at:s?'S'+s.id:null,end:!!p.o.last||!!s&&ends(p.q,s)})}
  return o
 }
 function seatIn(t,i,p){
  const n=t.cars.length,in_=a.filter(q=>q!==p&&q.car?.key===t.key&&q.car.i===i),flip=i===n-1&&n>1?-1:1;
  if(Math.random()<.65&&t.k.seats.length)for(let j=0;j<5;j++){const [w,u,f]=pick(t.k.seats);if(!in_.some(q=>Math.abs(q.car.tw-w*flip)<.5&&Math.abs(q.car.tu-u*flip)<.6))return {w:w*flip,u:u*flip,sit:f+(flip<0?Math.PI:0)}}
  for(let j=0;j<6;j++){const w=rnd(-t.k.aisle,t.k.aisle),u=rnd(-1,1)*(t.k.L/2-2.9);if(!in_.some(q=>Math.abs(q.car.tu-u)<.6&&Math.abs(q.car.tw-w)<.6)||j===5)return {w,u}}
 }
 const inCar=(t,i)=>a.reduce((n,p)=>n+(p.car?.key===t.key&&p.car.i===i),0);
 /* Put into a car as if they had been on since the last stop. */
 function seed(t){
  const busy=Crowd.share()/7.8,n=a.reduce((n,p)=>n+!!p.car,0);let room=ABOARD-n;
  t.cars.forEach((c,i)=>{for(let k=Math.round(rnd(3,8)*clamp(busy,.15,1)*Math.min(1.5,Crowd.amount)*t.k.L/18);k-->0&&room>0;room--){const s=seatIn(t,i),p=person(null,0,{mode:'ride',f0:1});p.car={key:t.key,i,w:s.w,u:s.u,tw:s.w,tu:s.u,sit:s.sit,path:[]};if(s.sit!==undefined)p.code=-1;else{p.ca=rnd(0,TAU);p.hold=pick([0,7,7,8])}}})
 }
 const doorNear=(t,i,u)=>doorsOf(t.k,i,t.cars.length).reduce((b,d)=>Math.abs(d-u)<Math.abs(b-u)?d:b);
 function tendTrains(){
  trains=look();const keys=new Map(trains.map(t=>[t.key,t]));
  for(const [k,r] of riding)if(!keys.has(k)){riding.delete(k);for(const p of [...a])if(p.car?.key===k)drop(p)}
  const near=t=>Math.min(...t.cars.map(c=>hyp(c.x-eye.x,c.z-eye.z)));
  for(const t of trains){
   let r=riding.get(t.key);
   if(!r){const d=near(t);if(d>170||Math.abs(t.cars[0].y-eye.y)>14)continue;r={way:t.way,stop:null};riding.set(t.key,r);if(!(typeof Bosses!=='undefined'&&Bosses.on))seed(t)}
   // It goes back the way it came: the first car is the last one now.
   if(r.way!==t.way){const turns=t.k===CAR.L||Trains.plans.find(q=>t.key.startsWith(q.id+':'))?.two;r.way=t.way;if(turns)for(const p of a)if(p.car?.key===t.key){const c=p.car;c.i=t.cars.length-1-c.i;for(const k of['w','u','tw','tu'])c[k]=-c[k];c.path=c.path.map(([w,u])=>[-w,-u]);if(c.sit!==undefined)c.sit+=Math.PI}r.stop=null}
   const stop=t.at&&t.open>.9?t.at+'/'+t.way:null;if(!stop){if(!t.at)r.stop=null;continue}
   if(r.stop===stop)continue;r.stop=stop;const pl=places.get(t.at);if(!pl?.ready||!live.includes(pl))continue;
   // The doors are open. First who gets off, by door, one after the other.
   const turn=new Map(),big=pl.on/(pl.on+4000);
   for(const p of a){
    const c=p.car;if(!c||c.key!==t.key||c.path.length||!(t.end||Math.random()<.18+.5*big))continue;
    const d=doorNear(t,c.i,c.u),k=c.i+'/'+d,n=turn.get(k)||0;turn.set(k,n+1);c.off=pl;c.wait=n*.75+rnd(0,.5);c.path=[[clamp(c.w,-.2,.2),c.u],[0,d],[t.sx*(t.k.W/2-.3),d],[t.sx*(t.k.W/2+.75),d]];p.hold=0
   }
   if(t.end)continue;
   for(const p of a){
    if(p.pl!==pl||p.car||p.fear||p.mode!=='wait'&&p.mode!=='sit'||p.roam||Math.random()<.14)continue;let b=null,l=11;
    t.cars.forEach((c,i)=>{if(Math.abs(c.y-p.y)>1.6)return;for(const u of doorsOf(t.k,i,t.cars.length)){world(c,t.sx*(t.k.W/2+.75),u);const d=hyp(to.x-p.x,to.z-p.z);if(d<l&&inCar(t,i)<14){l=d;b={i,u,x:to.x,z:to.z,y:p.y}}}});
    // Not the one on the far side of the platform.
    if(!b||Math.sin(p.face)*(b.x-p.x)+Math.cos(p.face)*(b.z-p.z)<-1.2)continue;
    const s=here(p),e=nearest(pl,b.x,b.z,p.y,1.3);if(s<0||e<0)continue;const k=b.i+'/'+b.u,n=turn.get(k)||0;turn.set(k,n+.6);
    p.board={key:t.key,stop,i:b.i,u:b.u,e,wait:rnd(.2,1)+n*.7};if(p.mode==='sit'){p.mode='wait';p.code=undefined;p.seat=null}
   }
  }
  return keys
 }
 /* Waiting with a train at the platform: to the door, and in when it is their turn. */
 function boards(p,dt,keys){
  const b=p.board,t=keys.get(b.key),r=riding.get(b.key);
  if(!t||r?.stop!==b.stop||t.open<.85||t.left<1.4){p.board=null;if(p.mode==='go'&&p.then===at){const s=berth(p.pl,p),n=here(p);const path=s&&n>=0&&search(p.pl,n,s.n);if(path){aim(p,s);go(p,path,q=>settle(q,s))}else settle(p,{face:p.face})}return}
  b.wait-=dt;if(p.mode==='wait'&&!b.walk){if(b.wait>.9||budget<=0)return;budget--;const path=search(p.pl,here(p),b.e);if(!path){p.board=null;return}b.walk=1;go(p,path,at);p.sp=Math.max(p.sp,1.35)}
  if(!b.there||b.wait>0)return;
  const c=t.cars[b.i],[w,u]=local(c,p.x,p.z),s=seatIn(t,b.i,p);p.board=null;p.pl=null;p.gx=p.gz=undefined;p.mode='ride';p.path=null;
  p.car={key:t.key,i:b.i,w,u,tw:s.w,tu:s.u,sit:undefined,to:s,y0:p.y-c.y,path:[[t.sx*(t.k.W/2-.3),b.u],[0,b.u],[clamp(s.w,-.25,.25),s.u],[s.w,s.u]]}
 }
 const at=p=>{p.mode='wait';p.path=null;if(p.board){p.board.there=1;p.until=99}};
 /* On the train: everything is counted from the car they are in. */
 function rides(p,dt,keys){
  const c=p.car,t=keys.get(c.key);if(!t){drop(p);return}const o=t.cars[c.i];if(!o){drop(p);return}
  const half=t.k.W/2;let v=0;
  if(c.path.length){
   if(c.off&&(c.wait-=dt)>0); // seated until it is their turn
   else if(c.off&&Math.abs(c.w)<half-.45&&(t.open<.85||t.left<1.2)){c.off=null;const s=seatIn(t,c.i,p);c.to=s;c.tw=s.w;c.tu=s.u;c.path=[[0,clamp(c.u,-t.k.L/2+2,t.k.L/2-2)],[clamp(s.w,-.25,.25),s.u],[s.w,s.u]]}
   else{
    c.sit=undefined;p.code=undefined;const [w,u]=c.path[0],d=hyp(w-c.w,u-c.u),s=Math.min(d,(Math.abs(c.w)>half-.6?1.7:p.sp)*dt);
    if(d<.04){c.path.shift();if(!c.path.length){
      if(c.off){const pl=c.off;world(o,c.w,c.u);p.x=to.x;p.z=to.z;const n=nearest(pl,p.x,p.z,o.y,1.6,1.6);if(n<0){drop(p);return}p.y=pl.Y[n];p.pl=pl;p.car=null;if(Math.random()<.1){p.roam=1;rest(p)}else leave(p);return}
      const s=c.to;if(s?.sit!==undefined){c.sit=s.sit;p.code=-1}else{p.ca=rnd(0,TAU);p.hold=pick([0,7,7,8])}}
    }else{c.w+=(w-c.w)/d*s;c.u+=(u-c.u)/d*s;v=s/Math.max(dt,.001);p.ca=Math.atan2(w-c.w,u-c.u);p.hold=0}
   }
  }else if(c.sit===undefined&&Math.random()<dt*.05)p.hold=pick([0,7,7,8]);
  world(o,c.w,c.u);p.x=to.x;p.z=to.z;
  // One step between a low platform and the floor of the car.
  const out=clamp((Math.abs(c.w)-half+.1)/.5);let y=to.y;if(out>0){const f=c.off?nearest(c.off,p.x,p.z,o.y,1.2,1.6):-1;y=lerp(y,f>=0?c.off.Y[f]:o.y+(c.y0||0),out)}p.y=y;
  const a0=o.yaw+(c.sit!==undefined?c.sit:p.ca||0);if(c.sit!==undefined)p.a=a0;else p.a+=clamp(angDiff(p.a,a0),-7*dt,7*dt);p.gv=damp(p.gv,v/1.45,9,dt)
 }
 /* ---- on the platform and in the hall ---- */
 function step(p,dt){
  const pl=p.pl;if(p.jolt>0)p.jolt=Math.max(0,p.jolt-dt*5);
  if(p.fear){if((p.ft-=dt)<0)p.fear=0;else if((p.hush-=dt)<0&&quiet<=0){p.hush=rnd(2.5,6);quiet=.4;Crowd.cry(p)}}
  if(p.mode==='gone'){p.f0-=dt*2.4;p.gv=1;p.x+=Math.sin(p.a)*dt;p.z+=Math.cos(p.a)*dt;if(p.f0<=0)drop(p);return}
  if(p.mode==='sit'){if((p.until-=dt)<0){p.code=undefined;p.mode='wait';p.seat=null;p.until=rnd(1,4)}return}
  if(p.mode==='wait'){
   p.gv=damp(p.gv,0,10,dt);
   if(p.want!==undefined)p.a+=clamp(angDiff(p.a,p.want),-3*dt,3*dt);
   if(p.talk&&Math.random()<dt*.4)p.hold=pick([9,9,0,8]);
   aside(p,dt);
   if((p.until-=dt)>0||p.board)return;
   if(p.roam){ // nowhere in particular
    if(budget<=0)return;budget--;const n=here(p);let t=some(pl);for(let i=0;i<5&&(hyp(pl.X[t]-p.x,pl.Z[t]-p.z)>32||hyp(pl.X[t]-p.x,pl.Z[t]-p.z)<4);i++)t=some(pl);
    if(Math.random()<.06){leave(p);return}const path=n>=0&&search(pl,n,t);if(!path||!path.length){p.until=rnd(1,4);return}p.gx=pl.X[t];p.gz=pl.Z[t];p.sp=rnd(.75,1.25);go(p,path,rest);p.hold=Math.random()<.3?7:0;return}
   p.until=rnd(4,18);p.talk=0;const k=Math.random();
   if(k<.16&&budget>0){const e=rnd(-3,3),n=here(p),t=n<0?-1:nearest(pl,p.x+Math.cos(p.face)*e,p.z-Math.sin(p.face)*e,p.y,.5);if(t>=0&&t!==n&&straight(pl,n,t)&&!crowdedAt(pl,pl.X[t],pl.Z[t],p.y,.7,p)){budget--;const f=p.face;p.gx=pl.X[t];p.gz=pl.Z[t];go(p,pull(pl,[n,t]),q=>settle(q,{face:f}));return}}
   // A look down the track, or back to the phone.
   p.want=p.face+(k<.4?pick([-1,1])*rnd(.9,1.4):rnd(-.6,.6));p.hold=k<.4?0:pick([0,7,7,8]);return
  }
  const q=p.path?.[p.pi];if(!q){const f=p.then;p.then=null;p.path=null;if(f)f(p);else rest(p);return}
  let x=q.x-p.x,z=q.z-p.z;const d=hyp(x,z);if(d<(p.pi<p.path.length-1?.35:.08)){p.pi++;p.near=1e9;p.stuck=0;return}
  // Stuck is whoever gets no closer.
  if(d<(p.near??1e9)-.05){p.near=d;p.stuck=0}else p.stuck+=dt;
  x/=d;z/=d;const sp=p.fear?p.run:p.sp,s=Math.min(d,sp*dt);let nx=p.x+x*s,nz=p.z+z*s;
  // Round whoever is in the way, on the side with more room.
  for(const o of a){if(o===p||o.pl!==pl||o.car||!o.up)continue;const u=o.x-nx,w=o.z-nz,l=u*u+w*w;if(l<.64&&Math.abs(o.y-p.y)<1&&u*x+w*z>0){const k=(u*z-w*x>0?-1:1)*dt*(l<.2?1.3:.8);nx+=z*k;nz-=x*k}}
  {const u=nx-P.x,w=nz-P.z,l=hyp(u,w);if(l<.7&&l>.01&&Math.abs(P.y-p.y)<1.4){nx+=u/l*(.7-l);nz+=w/l*(.7-l)}}
  if(stands(pl,nx,nz,p.y)<0){nx=p.x+x*s;nz=p.z+z*s}
  const v=hyp(nx-p.x,nz-p.z)/Math.max(dt,.001);p.x=nx;p.z=nz;
  const f=pl.floor(nx,nz,p.y)??pl.Y[nearest(pl,nx,nz,p.y,.8,1.6)]??p.y;p.y=damp(p.y,f,30,dt);
  if(v>.2)p.a+=clamp(angDiff(p.a,Math.atan2(x,z)),-6*dt,6*dt);p.gv=damp(p.gv,Math.min(v,sp)/1.45,8,dt);
  if(p.stuck>3){const n=here(p);p.stuck=0;if(n<0)drop(p);else if(p.out)leave(p);else{p.board=null;rest(p);p.roam=1}}
 }
 // Somebody standing makes a little room for the player.
 function aside(p,dt){const u=p.x-P.x,w=p.z-P.z,l=hyp(u,w);if(l<.6&&l>.01&&Math.abs(P.y-p.y)<1.4){const x=p.x+u/l*dt*1.5,z=p.z+w/l*dt*1.5;if(stands(p.pl,x,z,p.y)>=0){p.x=x;p.z=z}}}
 /* ---- fear and falling, as in crowd.js ---- */
 function alarm(x,z,r,gun,far){
  for(const p of a)if(p.up&&!p.fear&&p.mode!=='gone'&&(p.pl?p.pl.under:sunk)===sunk&&hyp(p.x-x,p.z-z)<r)scare(p,{x,z,gun,far})
 }
 function scare(p,from){
  p.fear=from;p.ft=rnd(9,20);p.run=rnd(4,5.4);p.hush=rnd(0,1.2);p.board=null;if(p.car)return;
  p.seat=null;p.code=undefined;p.talk=0;leave(p,1,from)
 }
 function fallen(p,dt){
  if(!p.flat||p.hp<=0){drop(p);return}if((p.wait-=dt)>0)return;
  const b=p.body?.P?.[0],pl=p.pl;if(p.body&&Phys.a.includes(p.body))Phys.gone(p.body);p.body=null;p.flat=false;p.up=true;p.m.visible=true;
  if(!pl)return;const n=b?nearest(pl,b.x,b.z,p.y,2):here(p);if(n<0){drop(p);return}p.x=pl.X[n];p.y=pl.Y[n];p.z=pl.Z[n];p.fear=0;scare(p,{x:P.x,z:P.z,far:60})
 }
 function hurt(p,e){
  if(p.hp<=0){drop(p);Crowd.alarm(p.x,p.z,30,1);Crowd.tell('down',p,e);return}
  if(!p.up)return;Crowd.tell('hurt',p,e);Crowd.alarm(p.x,p.z,24,1);if(!p.fear)scare(p,{x:P.x,z:P.z,gun:1,far:130})
 }
 /* ---- every frame ---- */
 const dist=pl=>{const d=hyp(pl.x-eye.x,pl.z-eye.z);return Math.max(0,d-pl.half)};
 function survey(){
  const ground=Rebuild.surface(eye.x,eye.z),foot=eye===P?P.y:eye.y-1.6;sunk=ground!==null&&ground!==undefined&&foot<ground-.6;
  const near=[];
  const see=(key,x,z,half)=>{const d=hyp(x-eye.x,z-eye.z)-half;if(d<READY)near.push([d,key])};
  for(const s of Metro.stations){const c=Metro.at(s.s,0);see('L'+s.id,c[0],c[2],54)}
  for(const s of Stations.list)if(!s.extra&&s.P.length)see('S'+s.id,s.c[0],s.c[1],60);
  near.sort((p,q)=>p[0]-q[0]);
  for(const [k,pl] of places)if(pl.ready&&dist(pl)>READY+200)shut(k,pl);
  if(!job)for(const [,key] of near){
   if(places.has(key)||key[0]==='S'&&!Stations.built.has(Stations.list.find(s=>'S'+s.id===key)?.id))continue;
   const pl=adapt(key);places.set(key,pl);job={pl,it:lay(pl)};break
  }
  // Who is there now: what is under the street only while you are down there too.
  let room=MOST;const share=Crowd.share(),was=live;live=[];
  for(const [d,key] of near){
   const pl=places.get(key);if(!pl?.ready||!pl.N||d>REACH||pl.under!==sunk)continue;
   const n=pl.on*share/100*WAIT[pl.mode]/60,low=share>1?4:1,f=Crowd.amount,w=Math.round(clamp(n,low,44)*f),r=Math.round(clamp(n*.4,share>1?3:1,14)*f);
   pl.want=[Math.min(w,room),Math.min(r,Math.max(0,room-w))];room=Math.max(0,room-w-r);live.push(pl);pl.idle=0;
   if(!was.includes(pl)&&!a.some(p=>p.pl===pl))fill(pl)
  }
 }
 function shut(k,pl){places.delete(k);live=live.filter(q=>q!==pl);for(const p of [...a])if(p.pl===pl||p.car?.off===pl)drop(p)}
 function update(dt,view){
  eye=view;beat++;quiet-=dt;budget=Math.min(3,budget+1);
  if(last&&hyp(view.x-last.x,view.z-last.z)>90)clear();last={x:view.x,z:view.z};
  if(!Crowd.amount){if(a.length)clear();return}
  if(beat%12===1)survey();
  if(job){const end=performance.now()+1.5;let r;do r=job.it.next();while(!r.done&&performance.now()<end);if(r.done)job=null}
  const keys=tendTrains();
  if(Crowd.still)return;
  for(const pl of places.values())if(pl.ready&&!live.includes(pl)){if((pl.idle=(pl.idle||0)+dt)>4)for(const p of [...a])if(p.pl===pl)drop(p)}
   else if(pl.ready&&(pl.next=(pl.next??2)-dt)<0){
    let w=0,r=0;for(const p of a)if(p.pl===pl&&!p.out){if(p.roam)r++;else w++}const [W0,R0]=pl.want,lack=W0-w;
    pl.next=rnd(.4,1.6)*clamp(25/Math.max(4,W0),.5,4);if(lack>0)enter(pl,0);else if(r<R0)enter(pl,1)
   }
  for(const p of [...a]){
   if(p.burn)Guns.burning(p,dt);
   if(!p.up){fallen(p,dt);continue}
   if(p.mode!=='gone')p.f0=Math.min(1,p.f0+dt*2.5);
   if(p.car){rides(p,dt,keys);continue}
   if(p.board){boards(p,dt,keys);if(p.car)continue}
   // Out of sight every third frame is enough.
   p.lag=(p.lag||0)+dt;if(!inView(p.x,p.z,5)&&(beat+p.ph*7|0)%3&&p.lag<.2)continue;const t=p.lag;p.lag=0;step(p,Math.min(t,.25))
  }
 }
 function clear(){a.length=0;riding.clear();live=[]}
 function init(){Crowd.also.push({a,alarm});Guns.people.push(()=>a);Guns.on('hit',e=>{if(e.target.rider)hurt(e.target,e)})}
 return {init,update,clear,a,places,riding,get live(){return live},get sunk(){return sunk},get busy(){return !!job}}
})();
