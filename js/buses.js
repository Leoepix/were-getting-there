/* SEPTA's buses and trackless trolleys on their real routes. map/buses.bin (raw/rebuild/buspack.py) has the lane
   every bus drives, its stops and how many buses an hour there are. Where a bus should be follows from the clock
   alone, so the thousand that nobody sees cost nothing. One that comes near is driven for real from there on: it
   keeps to corners, waits at red lights and behind whatever stands in the road, and pulls up at stops where
   somebody waits, gets off or the player asked for it.
   Bodies are js/buscars.js, poles and signs js/bus-stops.js. /?nobuses turns it off. See docs/buses.md. */
'use strict';
const Buses=(()=>{
 const T=T3,P=Game.P,on=!new URLSearchParams(location.search).has('nobuses');
 const STEP=4,BASE=[10.5,12.5,24],ACC=1.05,BRK=1.25,SIDE=1.25,DWELL=9,NEAR=62,SHOW=470,GONE=560;
 // Which routes get the long bus is an estimate: the ones with most buses an hour.
 const LONG=new Set(['6','16','18','23','33','47','52','56','BLVDDIR','L1_OWL','B1_OWL']),WIRE=new Set(['59','66','75']);
 const runs=[],live=[],calls=new Map(),wires=[];let D=null,px,pz,py,first,root,ride=null,scan=0,ready=false,tried=false,serial=0,clock0=0;
 const blown=new Map(); // blown up in front of the player: off the road until then
 const angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),clock=()=>Trains.clock-Trains.skipped; // waits cut for trains (js/short-wait.js) are not theirs
 /* ---- the routes ---- */
 async function load(){
  tried=true;const r=await fetch('map/buses.bin');if(!r.ok)throw Error('Missing bus routes');
  D=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json();
  const sum=(a,k)=>{const o=new Float32Array(a.length);let v=0;for(let i=0;i<a.length;i++)o[i]=(v+=a[i])*k;return o};
  px=sum(D.x,.1);pz=sum(D.z,.1);py=D.y?sum(D.y,.01):null;first=new Uint32Array(D.p.length+1);D.p.forEach((n,i)=>first[i+1]=first[i]+n);
  for(const [id,hours,list] of D.route)list.forEach(([keys,off,stops],n)=>{
   const box=[1e9,1e9,-1e9,-1e9];for(const k of keys)for(let i=first[k];i<first[k+1];i++){box[0]=Math.min(box[0],px[i]);box[1]=Math.min(box[1],pz[i]);box[2]=Math.max(box[2],px[i]);box[3]=Math.max(box[3],pz[i])}
   const R={id,n,keys,off,ring:!off,box,raw:stops,hours:[...hours].map(c=>parseInt(c,36)),kind:WIRE.has(id)?'E40':LONG.has(id)?'F60':'F40',built:false};runs.push(R);
   for(const [s,i] of stops)(calls.get(i)||calls.set(i,[]).get(i)).push(R)
  });
  for(const R of runs)R.seed=[...R.id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)+R.n*97;
  ready=true
 }
 const label=id=>BusStops.routes.find(r=>r.id===id)?.label||id,ends=id=>BusStops.routes.find(r=>r.id===id)?.to||['',''];
 const tidy=n=>String(n).replace(/ Transportation Center| Transit Center/g,' T.C.').replace(/\bAv\b/g,'Ave');
 /* Does a bus drive within r metres of x, z on any route? */
 let ways=null;
 function passes(x,z,r){
  if(!ready)return false;
  if(!ways){ways=new Map();for(let k=0;k<D.p.length;k++)for(let i=first[k]+1;i<first[k+1];i++)for(let a=Math.floor((Math.min(px[i],px[i-1])-4)/32);a<=Math.floor((Math.max(px[i],px[i-1])+4)/32);a++)for(let b=Math.floor((Math.min(pz[i],pz[i-1])-4)/32);b<=Math.floor((Math.max(pz[i],pz[i-1])+4)/32);b++){const c=tkey(a,b);(ways.get(c)||ways.set(c,[]).get(c)).push(i)}}
  for(const i of ways.get(tkey(Math.floor(x/32),Math.floor(z/32)))||[]){const a=px[i-1],b=pz[i-1],u=px[i]-a,v=pz[i]-b,f=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1));if((a+u*f-x)**2+(b+v*f-z)**2<r*r)return true}return false
 }
 function build(R){
  const x=[],z=[],y=[],g=[];for(const k of R.keys)for(let i=first[k];i<first[k+1];i++){const n=x.length-1;if(n>=0&&Math.abs(x[n]-px[i])+Math.abs(z[n]-pz[i])<.05)continue;x.push(px[i]);z.push(pz[i]);y.push(py?py[i]:NaN);g.push(D.v?+D.v[k]:0)}
  const n=x.length,S=new Float64Array(n);for(let i=1;i<n;i++)S[i]=S[i-1]+Math.hypot(x[i]-x[i-1],z[i]-z[i-1]);
  Object.assign(R,{X:Float32Array.from(x),Z:Float32Array.from(z),Y:Float32Array.from(y),S,L:S[n-1],top:new Map(),built:true});
  // How fast it may go every four metres: the street, then the bends, then what the brakes and the engine can do.
  const m=Math.ceil(R.L/STEP)+1,V=R.V=new Float32Array(m),a=[0,0,0],b=[0,0,0],c=[0,0,0];let i=0;
  for(let j=0;j<m;j++){
   const s=j*STEP;while(i<n-2&&S[i+1]<s)i++;let v=BASE[g[i]];
   at(R,s-7,a);at(R,s,b);at(R,s+7,c);const t=Math.abs(angle(Math.atan2(c[0]-b[0],c[2]-b[2])-Math.atan2(b[0]-a[0],b[2]-a[2])));if(t>.05)v=Math.min(v,Math.max(2.6,Math.sqrt(SIDE*7/t)));V[j]=v
  }
  const pass=R.ring?2:1;
  for(let q=0;q<pass;q++){for(let j=m-2;j>=0;j--)V[j]=Math.min(V[j],Math.sqrt(V[j+1]**2+2*BRK*STEP));for(let j=1;j<m;j++)V[j]=Math.min(V[j],Math.sqrt(V[j-1]**2+2*ACC*STEP));if(R.ring){V[m-1]=Math.min(V[m-1],V[0]);V[0]=V[m-1]}}
  const door=-BusCars.SPEC[R.kind].doors[0].z;
  R.stops=R.raw.map(([s,id,d],k)=>{const o={k,id,d,s0:s/10,s:s/10-door};if(o.s<0)o.s=R.ring?o.s+R.L:0;return o}).sort((p,q)=>p.s-q.s);R.stops.forEach((o,k)=>o.k=k);
  // The timetable: running time, and half the stops made at 14 seconds each.
  const tt=R.T=new Float32Array(m);let q=0;for(let j=1;j<m;j++){let e=STEP/Math.max(1.5,(V[j]+V[j-1])/2)*1.12;while(q<R.stops.length&&R.stops[q].s<j*STEP){e+=7;q++}tt[j]=tt[j-1]+e}
  R.time=tt[m-1];R.cycle=R.time+(R.off?R.off/8:180);
  // A route that leaves the map at both ends comes in as two runs of one direction each.
  R.need=R.hours.map(h=>h?Math.max(1,Math.round(h/2*R.cycle/3600)):0);R.N=Math.max(1,...R.need);R.step=R.cycle/R.N;R.phase=(R.seed*37.7%R.cycle+R.cycle)%R.cycle
 }
 function find(S,s){let a=0,b=S.length-2;while(a<b){const m=(a+b+1)>>1;if(S[m]<=s)a=m;else b=m-1}return a}
 const wrap=(R,s)=>R.ring?((s%R.L)+R.L)%R.L:s;
 function at(R,s,o=[0,0,0]){
  s=wrap(R,s);const i=find(R.S,s),d=R.S[i+1]-R.S[i],f=d>1e-6?(s-R.S[i])/d:0;o[0]=R.X[i]+(R.X[i+1]-R.X[i])*f;o[1]=R.Y[i]+(R.Y[i+1]-R.Y[i])*clamp(f);o[2]=R.Z[i]+(R.Z[i+1]-R.Z[i])*f;return o
 }
 const grid=(R,A,s)=>{const f=clamp(wrap(R,s)/STEP,0,A.length-1.001),i=Math.floor(f);return A[i]+(A[i+1]-A[i])*(f-i)};
 /* The road under the wheels as it is now, looked for round the height the route is known to have there. */
 function surf(x,z,y){
  const g=Rebuild.sample(x,z)??Outer.height(x,z);if(isNaN(y))return g??0;let b=null,e=1.3;
  const look=h=>{if(h!=null&&Math.abs(h-y)<e){e=Math.abs(h-y);b=h}};look(HighwayPhase.floor(x,z,y,1.3));if(e>.4){for(const d of[0,.8,-.8]){look(West.floor(x,z,y+d));look(East.floor(x,z,y+d))}look(Rebuild.sample(x,z,1))}
  // Land that stands a little over a deck is what a wheel meets.
  if(g!=null&&(b===null&&Math.abs(g-y)<1.3||b!==null&&g>b&&g<b+.45&&Math.abs(g-y)<1.5))b=g;return b??y
 }
 const loaded=(x,z)=>Rebuild.tiles.has(tkey(Math.floor(x/128),Math.floor(z/128)));
 function height(R,s,p){
  const f=wrap(R,s)/3,i=Math.floor(f),get=j=>{let h=R.top.get(j);if(h===undefined){const q=at(R,j*3);h=surf(q[0],q[2],q[1]);if(!loaded(q[0],q[2]))return h;R.top.set(j,h)}return h};
  const a=get(i),b=get(i+1);return a+(b-a)*(f-i)
 }
 /* A bus leaves its lane for the kerb at a stop: how far to the right of the lane it is at s. */
 const ease=u=>{u=clamp(u);return u*u*(3-2*u)};
 function side(b,s){
  let o=0;for(const q of[b.go!=null?stopAt(b.R,b.go):b.stop,b.last]){if(!q||!q.in||o)continue;let u=s-q.s;if(b.R.ring){if(u>b.R.L/2)u-=b.R.L;else if(u<-b.R.L/2)u+=b.R.L}
   const back=b.spec.tail?b.spec.tail.L:2;o=q.in*Math.min(ease((u+back+17)/17),1-ease((u-b.spec.axle-1)/17))}
  return o
 }
 function put(b,s,o){at(b.R,s,o);const e=side(b,s);if(e){const x=o[0],z=o[2],y=o[1];at(b.R,s+1,_d);const dx=_d[0]-x,dz=_d[2]-z,l=Math.hypot(dx,dz)||1;o[0]=x-dz/l*e;o[2]=z+dx/l*e;o[1]=y}return o}
 const _d=[0,0,0],_a=[0,0,0],_b=[0,0,0],_c=[0,0,0];
 function pose(b){
  const R=b.R,q=b.spec,B=put(b,b.s,_b),A=put(b,b.s+q.axle,_a),y=height(R,b.s),Y=height(R,b.s+q.axle),dx=A[0]-B[0],dz=A[2]-B[2],o=b.p;
  o.x=B[0];o.z=B[2];o.y=y;o.yaw=Math.atan2(-dx,-dz);o.pitch=Math.atan2(Y-y,Math.hypot(dx,dz)||1);
  const C=put(b,b.s+q.axle+2.5,_c);b.turn=clamp(angle(Math.atan2(-(C[0]-A[0]),-(C[2]-A[2]))-o.yaw)*1.1,-.75,.75);
  if(q.tail){const hx=o.x+Math.sin(o.yaw)*q.joint,hz=o.z+Math.cos(o.yaw)*q.joint,E=put(b,b.s-q.joint-q.tail.axle,_c);b.bent=clamp(angle(Math.atan2(E[0]-hx,E[2]-hz)-o.yaw),-.9,.9)}
 }
 /* ---- which buses there are ---- */
 const hour=()=>Math.floor(((W.day*24)%24+24)%24);
 const runsNow=(R,k)=>{const n=R.need[hour()];return n>0&&Math.floor(k*n/R.N)!==Math.floor((k-1)*n/R.N)};
 /** Where bus k of a run should be now, in metres, or null while it is off the map. */
 function due(R,k,t=clock()){
  let u=((t-R.phase-k*R.step)%R.cycle+R.cycle)%R.cycle;if(u>R.time)return null;
  let a=0,b=R.T.length-2;while(a<b){const m=(a+b+1)>>1;if(R.T[m]<=u)a=m;else b=m-1}return Math.min(R.L-.1,(a+(u-R.T[a])/Math.max(.01,R.T[a+1]-R.T[a]))*STEP)
 }
 const hit=(R,v,r)=>v.x>R.box[0]-r&&v.x<R.box[2]+r&&v.z>R.box[1]-r&&v.z<R.box[3]+r;
 function start(R,k,s){
  const b={id:++serial,R,k,s,v:grid(R,R.V,s)*.7,spec:BusCars.SPEC[R.kind],car:BusCars.make(R.kind),p:{x:0,y:0,z:0,yaw:0,pitch:0},open:0,want:0,stay:0,stop:null,next:0,ask:false,block:0,honk:0,riders:null,cols:null,seed:R.seed*13+k*7,wait:0};
  b.next=after(R,s);pose(b);root.add(b.car.grp);b.car.near(false);sign(b);live.push(b);place(b);return b
 }
 function end(b){if(ride?.b===b)leave();for(const p of b.riders||[])gone(p);solid(b,false);b.car.dispose();live.splice(live.indexOf(b),1)}
 /** Blown up (js/clear-way.js): gone for half an hour of the timetable. */
 function remove(b){if(!live.includes(b))return;blown.set(b.R.id+'/'+b.R.n+'/'+b.k,clock()+1800);for(const p of b.busy||[])gone(p);b.busy=null;end(b)}
 const after=(R,s)=>{const i=R.stops.findIndex(q=>q.s>s+.5);return i<0?(R.ring&&R.stops.length?R.stops.length:-1):i};
 // Stop number n counts on past the end of a round trip.
 const stopAt=(R,n)=>n<0||!R.stops.length?null:R.stops[n%R.stops.length];
 const togo=(b,q)=>{let d=q.s-b.s;if(b.R.ring){if(d<-b.R.L/2)d+=b.R.L;else if(d>b.R.L/2)d-=b.R.L}return d};
 function sign(b){const q=stopAt(b.R,b.next),d=q?q.d:b.R.stops.at(-1)?.d??0;b.dir=d;b.car.sign(label(b.R.id),tidy(ends(b.R.id)[d]))}
 function roster(view){
  let job=0;const fresh=!live.length;
  for(const R of runs){
   if(!hit(R,view,SHOW))continue;if(!R.built){if(job<(fresh?200:2)){build(R);job++}else continue}
   for(let k=0;k<R.N;k++){
    if(live.some(b=>b.R===R&&b.k===k)||!runsNow(R,k)||blown.get(R.id+'/'+R.n+'/'+k)>clock())continue;const s=due(R,k);if(s===null)continue;const q=at(R,s,_a),d=Math.hypot(q[0]-view.x,q[2]-view.z);
    if(d>SHOW||!fresh&&d<300&&inView(q[0],q[2],12)||live.some(b=>Math.hypot(b.p.x-q[0],b.p.z-q[2])<21))continue;start(R,k,s)
   }
  }
  for(const b of [...live]){const d=Math.hypot(b.p.x-view.x,b.p.z-view.z);if(ride?.b!==b&&own?.b!==b&&(d>GONE||!runsNow(b.R,b.k)&&d>150&&!inView(b.p.x,b.p.z,12)||b.block>70&&d>40&&!inView(b.p.x,b.p.z,12)||b.extra&&b.rush===undefined&&!b.stop&&d>110&&ShortWait.hidden(b.p.x,b.p.y,b.p.z)))end(b)}
 }
 /* ---- the next bus for the player ----
    Somebody at a stop doesn't wait for the timetable: the bus due next is put on its route just out of sight, and drives
    in from there. Lines take turns, no more than three at a time, and only those that run at this hour. */
 const GAP=12,AGAIN=35,AWAY=[110,125,140,155,170,190,210,235,260,290,320,360,400,450],served=new Map();let stood=0,stand=null,lately=0;
 function spotFor(R,s){ // room there, and not in the player's sight
  const q=at(R,s,_a),spec=BusCars.SPEC[R.kind],y=isNaN(q[1])?0:q[1];if(Math.hypot(q[0]-P.x,q[2]-P.z)<70||live.some(b=>Math.hypot(b.p.x-q[0],b.p.z-q[2])<23))return false;
  for(const m of[spec.axle+2,-(spec.tail?spec.joint+spec.tail.L:spec.back)]){const e=at(R,R.ring?s+m:clamp(s+m,0,R.L-.1),_c);if(!ShortWait.hidden(e[0],y,e[2],300))return false;
   if(typeof Traffic!=='undefined'&&Traffic.a.some(o=>Math.abs(o.y-y)<4&&Math.hypot(o.x-(q[0]+e[0])/2,o.z-(q[2]+e[2])/2)<8))return false}
  return true
 }
 function bring(dt){
  const s=ShortWait.on&&!ride&&!Rebuild.flight&&!Hero.inside()&&!Hero.down&&!(typeof Driver!=='undefined'&&Driver.on)?BusStops.at(P,6):null;
  lately+=dt;if(!s||!s.settled||!calls.has(s.id)){stand=null;return}if(stand!==s.id){stand=s.id;stood=0;served.clear();lately=GAP}stood+=dt;if(stood<1)return;
  let coming=0;const want=[];
  for(const R of new Set(calls.get(s.id))){if(!R.built)build(R);for(const p of R.stops){if(p.id!==s.id||s.calls.find(c=>c.id===R.id&&c.dir===p.d)?.ends)continue;
   const key=R.id+'/'+p.d;let on=null;
   for(const b of live)if(b.R===R){if(b.stop===p){on='here';served.set(key,stood);break}let d=togo(b,p);if(d<-3&&R.ring)d+=R.L;if(d<-3||d>1000)continue;const t=grid(R,R.T,p.s)-grid(R,R.T,b.s);if(b.block<12&&(b.rush===s.id||(t<0?t+R.cycle:t)<35)){on='near';break}}
   if(on){coming++;continue}
   if(stood-(served.get(key)??-1e9)>AGAIN)want.push({R,p,key})}}
  if(coming>2||coming&&lately<GAP||!want.length||live.filter(b=>b.rush===s.id).length>2)return;
  // the line that has waited longest, then the one due next
  const t1=q=>{let m=1e9,k=-1;const{R,p}=q,T1=grid(R,R.T,p.s);for(let i=0;i<R.N;i++){if(!runsNow(R,i)||blown.get(R.id+'/'+R.n+'/'+i)>clock())continue;const b=live.find(b=>b.R===R&&b.k===i);if(b&&(b.near||b.riders||own?.b===b||!ShortWait.hidden(b.p.x,b.p.y,b.p.z)))continue;
   let d=b?T1-grid(R,R.T,b.s):T1-((clock()-R.phase-i*R.step)%R.cycle+R.cycle)%R.cycle;if(d<0)d+=R.cycle;if(d<m){m=d;k=i}}q.k=k;q.due=m;return q};
  for(const q of want.map(t1).filter(q=>q.k>=0).sort((a,b)=>(served.get(a.key)??-1)-(served.get(b.key)??-1)||a.due-b.due)){
   const {R,p}=q;let from=null;
   for(const m of AWAY){const s=p.s-m;if(!R.ring&&s<0)break;if(spotFor(R,wrap(R,s))){from=wrap(R,s);break}}
   if(from===null)continue;
   const old=live.find(b=>b.R===R&&b.k===q.k);if(old)end(old);const b=start(R,q.k,from);b.rush=s.id;b.extra=true;lately=0;return
  }
 }
 /* ---- what a driver minds ---- */
 let cell=null;
 function lights(R){ // the signals a run meets: [metres of the crossing, junction, which phase]
  if(R.lights||typeof StreetPlace==='undefined'||!StreetPlace.nodes||StreetDetails.stats.items===0)return R.lights||[];
  if(!cell){cell=new Map();for(const n of StreetPlace.nodes.values())if(n.type==='signal'){const k=tkey(Math.floor(n.x/32),Math.floor(n.z/32));(cell.get(k)||cell.set(k,[]).get(k)).push(n)}}
  const got=new Map(),L=[],a=[0,0,0],b=[0,0,0];
  for(let s=0;s<R.L;s+=5){at(R,s,a);const i=Math.floor(a[0]/32),j=Math.floor(a[2]/32);
   for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const n of cell.get(tkey(i+u,j+v))||[]){const d=Math.hypot(n.x-a[0],n.z-a[2]);if(d>13)continue;const g=got.get(n);if(g&&s-g.s<60){if(d<g.d){g.d=d;g.s=s}}else{const q={n,d,s};got.set(n,q);L.push(q)}}}
  R.lights=L.map(({n,s})=>{at(R,s-14,a);at(R,s-6,b);const x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z)||1;let g=0,m=0;for(const q of n.legs){const c=Math.abs(q.x*x+q.z*z)/l;if(c>m){m=c;g=q.g||0}}return {s,o:{g,o:n.o}}}).sort((p,q)=>p.s-q.s);return R.lights
 }
 /** Metres free in front of the bumper, up to `far`. */
 function clearAhead(b,far){
  const R=b.R,q=b.spec,L=[],swift=ride?.b===b&&Operator.swift;const add=(x,z,r,y,o)=>{if(Math.abs(x-b.p.x)+Math.abs(z-b.p.z)<far+40&&Math.abs(y-b.p.y)<3.2+far*.08)L.push([x,z,r,o])};
  if(!ride&&!Rebuild.flight){const d=typeof Driver!=='undefined'&&Driver.on;if(!d)add(P.x,P.z,.35,P.y)}
  if(!swift&&typeof Driver!=='undefined')for(const v of Driver.cars){const s=CarCrash.size(v.K),n=Math.sin(v.h),c=Math.cos(v.h);for(const m of[-s.L*.7,0,s.L*.7])add(v.x+n*m,v.z+c*m,s.w,v.h0)}
  if(typeof Police!=='undefined'){if(!swift)for(const v of Police.cars)add(v.x,v.z,1.3,v.y??v.h0??b.p.y);for(const v of Police.men)add(v.x,v.z,.35,v.y)}
  if(typeof Crowd!=='undefined')for(const p of Crowd.a)if(!p.held&&!p.dare&&(p.mode==='cross'&&p.kerb||p.fear))add(p.x,p.z,.3,p.y);
  // Cars: those that come towards it have their own side, and it won't wait for ever for one across its way.
  if(!swift&&typeof Traffic!=='undefined')for(const o of Traffic.a){if(Math.abs(o.x-b.p.x)+Math.abs(o.z-b.p.z)>far+45)continue;const c=-Math.cos(o.a-b.p.yaw);if(c<-.5||c<.6&&b.block>7)continue;const s=Math.sin(o.a),k=Math.cos(o.a);for(const m of[-o.L+.8,0,o.L-.8])add(o.x+s*m,o.z+k*m,.85,o.y)}
  if(!swift)for(const t of Trains.now)if(t.q.mode==='T'||t.q.mode==='G')for(const c of t.cars)for(const m of[-5,0,5])add(c.x+Math.sin(c.yaw)*m,c.z+Math.cos(c.yaw)*m,1.25,c.y);
  if(typeof Traffic!=='undefined')for(const h of Traffic.shut)if(Math.hypot(h.x-b.p.x,h.z-b.p.z)>h.r+q.front)add(h.x,h.z,h.r,h.y);
  if(!swift)for(const o of live)if(o!==b){
   const c=Math.cos(o.p.yaw-b.p.yaw);if(c<-.5)continue;
   // Where two cross, the one that has waited goes; the other holds for a while and then squeezes by.
   if(c<.6&&(b.id<o.id||b.block>7))continue;
   for(let m=-o.spec.front;m<=o.spec.back+(o.spec.tail?o.spec.tail.L*.9:0);m+=2.6)add(o.p.x+Math.sin(o.p.yaw)*m,o.p.z+Math.cos(o.p.yaw)*m,1.2,o.p.y,o)}
  if(!L.length)return far;const a=[0,0,0];
  for(let m=0;m<=far;m+=1.5){if(!R.ring&&b.s+q.front+m>R.L)break;put(b,b.s+q.front+m,a);for(const o of L)if(Math.hypot(o[0]-a[0],o[1]-a[2])<o[2]+1.25){b.by=o[3]?.id??o[4]??'?';return m}}
  b.by=null;return far
 }
 /** Will this bus call at that stop? Whoever waits there, somebody who gets off, or the player. */
 function serves(b,q){
  const s=BusStops.get(q.id);if(!s)return false;if(ride?.b===b&&(b.ask||q===b.R.stops.at(-1)&&!b.R.ring))return true;
  if(!ride&&!Rebuild.flight&&(b.rush===q.id&&stand===q.id||Math.hypot(P.x-s.x,P.z-s.z)<9)&&Math.abs(P.y-b.p.y)<4)return true;
  if(b.rush!==undefined&&b.rush===stand)return false; // straight to whoever waits for it
  if(waiting.get(s.id)?.length)return true;return hash2(b.seed+q.k*3,q.id)<.36
 }
 /* The pole may stand some metres from the point in the feed: pull up with the front door at it. */
 function pull(b,q){
  const s=BusStops.get(q.id);if(!s?.settled||q.set===s.x)return;q.set=s.x;const R=b.R,a=[0,0,0];let m=1e9,w=q.s0;
  for(let e=-30;e<=30;e+=1){const t=q.s0+e;if(!R.ring&&(t<0||t>R.L))continue;at(R,t,a);const d=Math.hypot(a[0]-s.x,a[2]-s.z);if(d<m){m=d;w=t}}
  if(m<14){q.s=wrap(R,w+b.spec.doors[0].z);q.in=clamp(m-b.spec.W/2-1.15,0,2.6);
   // not over the crosswalk, where the stop is right before a light
   for(const l of lights(R)){const d=l.s-8.4-b.spec.front-q.s;if(d<0&&d>-8){q.s+=d;break}}}
 }
 function drive(b,dt){
  const R=b.R;b.wait+=dt;
  if(b.stop){ // doors
   b.want=1;b.stay-=dt;if(b.open>.95)trade(b);const door=b.busy||ride?.b===b&&atDoor();if(b.stay<=0&&!(door&&b.stay>-12)){b.want=0;if(b.open<=.01){b.last=b.stop;b.stop=null;b.next++;if(!R.ring&&b.next>=R.stops.length)b.next=-1;sign(b)}}
   b.v=0;b.brake=true;return
  }
  let v=grid(R,R.V,b.s+b.v*.4),q=stopAt(R,b.next);const room=d=>Math.sqrt(Math.max(0,2*BRK*.8*d));
  if(q){pull(b,q);let d=togo(b,q);if(d<-3){b.next++;b.go=null;if(!R.ring&&b.next>=R.stops.length)b.next=-1;q=null}
   else if(d<55){if(b.go!==b.next&&(d>b.v*b.v/2/BRK||b.v<.5)&&serves(b,q))b.go=b.next;
    if(b.go===b.next){v=Math.min(v,room(d-.15));if(d<.5&&b.v<.6){b.rush=undefined;b.stop=q;b.stay=ride?.b!==b?DWELL:b.ask?DWELL+2:6;b.v=0;b.ask=false;b.go=null;if(ride?.b===b||Math.hypot(b.p.x-P.x,b.p.z-P.z)<30)Snd.play('open');return}}}}
  // One brought in for the player doesn't sit at a red light round the corner that nobody sees.
  const unseen=b.rush!==undefined&&(b.peek=(b.peek||0)-dt)<0?(b.peek=.4,b.dark=ShortWait.hidden(b.p.x,b.p.y,b.p.z)):b.rush!==undefined&&b.dark;
  if(b.v<14||b.near){
   const t=performance.now()/1000+(StreetDetails.shift||0),nose=b.s+b.spec.front;
   if(!unseen)for(const l of lights(R)){let d=l.s-nose;if(R.ring&&d<-R.L/2)d+=R.L;d-=8.5;if(d<-4||d>70)continue;const c=StreetDetails.light(l.o,t);if(c==='red'&&d>-2.5||c==='amber'&&d>b.v*b.v/2/BRK)v=Math.min(v,room(d-.5));break}
   if((b.look=(b.look||0)-dt)<0){b.look=.12+Math.random()*.06;b.free=clearAhead(b,Math.max(10,b.v*b.v/1.8+7))-b.v*.1}
   v=Math.min(v,room(b.free-1.6));if(b.free<2.4&&b.v<.3){b.block+=dt;if(b.block>6&&(b.honk-=dt)<0&&b.near){b.honk=9+Math.random()*8;Snd.play('honk')}}else b.block=Math.max(0,b.block-dt*3)
  }
  if(b.rage>0){v=12;b.v=Math.min(12,b.v+12*dt)}
  const old=b.v;b.v=v<b.v?Math.max(v,b.v-(v<b.v-2.5?4.5:2.2)*dt,0):Math.min(v,b.v+ACC*dt);if(b.v<.05&&v<.3)b.v=0;b.brake=b.v<old-.001||b.v===0;
  b.s+=b.v*dt;if(R.ring){if(b.s>=R.L)b.s-=R.L}else if(b.s>R.L-b.spec.front-1){if(ride?.b===b){leave();say('The map ends here for this bus')}end(b)}
  if(R.ring&&b.next>=R.stops.length*2)b.next-=R.stops.length
 }
 /* ---- people ---- */
 const waiting=new Map();let people=0;const MOST=30;
 function somebody(x,y,z,a,seed){if(people>=MOST||typeof Crowd==='undefined'||!Crowd.person||!Crowd.amount)return null;const p=Crowd.person(Math.floor(hash2(seed,5)*Crowd.LOOK),x,y,z,{held:1,bus:1,mode:'stand',a,sp:1.3});p.f0=1;people++;return p}
 const gone=p=>{if(p.bus){p.bus=0;people--}Crowd.drop(p)};
 // Out on the sidewalk again, as one of the crowd.
 function free(p){
  p.bus=0;people--;let w=null,m=9;for(const r of Walkways.near(p.x,p.z,30))for(const q of r.sides||[]){const s=Walkways.where(q,p.x,p.z),o=Walkways.spot(q,s,.5,{}),d=Math.hypot(o.x-p.x,o.z-p.z);if(d<m){m=d;w=[q,s]}}
  if(!w)return Crowd.drop(p);p.held=0;p.way=w[0];p.s=w[1];p.d=Math.random()<.5?1:-1;p.mode='walk';p.code=undefined;p.hold=0
 }
 const world=(b,x,z,tail)=>{const o=b.p;if(tail){const c=Math.cos(b.bent||0),s=Math.sin(b.bent||0),J=b.spec.joint;[x,z]=[x*c+z*s,J-x*s+z*c]}const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [o.x+x*c+z*s,o.y-z*Math.sin(o.pitch),o.z-x*s+z*c]};
 function seat(b,p){const q=p.seat,[x,y,z]=world(b,clamp(q.x,-.9,.9),q.z,q.tail);p.x=x;p.y=y+q.y;p.z=z;p.a=b.p.yaw+(q.tail?b.bent||0:0)+q.ry+Math.PI;p.code=-1;p.mode='sit'}
 function fill(b){ // riders, once the bus is close enough to see them
  if(b.riders)return;b.riders=[];const S=BusCars.seats(b.R.kind),n=Math.min(10,Math.round(2+hash2(b.seed,1)*7*Math.min(1,b.R.need[hour()]/Math.max(1,b.R.N)+.3)));
  for(let i=0,k=Math.floor(hash2(b.seed,2)*S.length);i<n;i++,k=(k+7)%S.length){const q=S[k];if(b.riders.some(p=>p.seat===q))continue;const p=somebody(b.p.x,b.p.y,b.p.z,0,b.seed+i*11);if(!p)break;p.seat=q;seat(b,p);b.riders.push(p)}
  b.seats=S
 }
 function empty(b){for(const p of b.riders||[])gone(p);b.riders=null}
 function trade(b){ // at the open doors: one off, then those who wait get on
  if(b.traded===b.stop||!b.riders)return;b.traded=b.stop;const s=BusStops.get(b.stop.id);
  if(b.riders.length>1&&hash2(b.seed+b.stop.k,9)<.6){const p=b.riders.splice(1,1)[0],d=b.spec.doors[1];const [x,y,z]=world(b,b.spec.W/2+.55,d.z);p.x=x;p.z=z;p.y=Rebuild.ground(x,z,y+.15,0)?.h??y;p.a=b.p.yaw-Math.PI/2;p.code=undefined;p.seat=null;free(p)}
  const L=waiting.get(s?.id);if(L){b.busy=L.splice(0);waiting.delete(s.id);for(const p of b.busy)p.code=undefined}
 }
 function board(b,dt){
  if(!b.busy)return;const d=b.spec.doors[0],[x,,z]=world(b,b.spec.W/2+.1,d.z);
  b.busy=b.busy.filter((p,i)=>{
   if(!p.up){gone(p);return false}const u=x-p.x,w=z-p.z,l=Math.hypot(u,w),m=Math.min(l,1.3*dt);p.late=(p.late||0)+dt;
   if(l<.35||p.late>7){const q=b.seats?.find(q=>!b.riders.some(r=>r.seat===q)&&hash2(b.seed+i,Math.round(q.z*10))>.5);if(!b.riders||!q){gone(p);return false}p.seat=q;p.gv=0;b.riders.push(p);return false}
   if(i&&l<1+i*.7){p.gv=0;return true}p.x+=u/l*m;p.z+=w/l*m;p.a=Math.atan2(u,w);p.gv=.9;p.y=Rebuild.ground(p.x,p.z,p.y+.1,0)?.h??p.y;return true
  });if(!b.busy.length)b.busy=null
 }
 let crowdT=0;
 function queue(view){ // people at the stops round about
  const L=new Set();
  for(const s of BusStops.near(view.x,view.z,70)){
   if(!s.settled||!calls.has(s.id)||s.calls.every(c=>c.ends))continue;L.add(s.id);if(waiting.has(s.id)||s.seen)continue;s.seen=1;
   const n=Math.floor(hash2(s.id,hour())*3.4)-1;if(n<=0)continue;const c=Math.cos(s.ry),k=Math.sin(s.ry),l=[];
   for(let i=0;i<n;i++){const x=s.wait.x+c*(i*.8-.3),z=s.wait.z-k*(i*.8-.3),g=Rebuild.ground(x,z,(s.y??Rebuild.surface(x,z))+.1,0);if(!g||collide({x,y:g.h+.6,z},.25))continue;const p=somebody(x,g.h,z,s.ry+rnd(-.5,.5),s.id*7+i);if(p){p.hold=[0,7,8,0][i+s.id&3];l.push(p)}}
   if(l.length)waiting.set(s.id,l)
  }
  for(const [id,l] of waiting)if(!L.has(id)){l.forEach(gone);waiting.delete(id)}
  for(const s of seenStops)if(!L.has(s)){const q=BusStops.get(s);if(q)q.seen=0;seenStops.delete(s)}for(const s of L)seenStops.add(s)
 }
 const seenStops=new Set();
 /* ---- the body in the world ---- */
 function solid(b,yes){
  if(b.cols){b.cols.forEach(rmCol);b.cols=null}if(!yes)return;
  const q=b.spec,o=b.p,box=(z0,z1,yaw,x,z)=>{const m=(z0+z1)/2,c=addCol(x+Math.sin(yaw)*m,z+Math.cos(yaw)*m,q.W/2,(z1-z0)/2,yaw,'bus');c.y0=o.y-.4;c.y1=o.y+q.H;return c};
  b.cols=[box(-q.front,q.tail?q.joint:q.back,o.yaw,o.x,o.z)];if(q.tail)b.cols.push(box(0,q.tail.L,o.yaw+(b.bent||0),o.x+Math.sin(o.yaw)*q.joint,o.z+Math.cos(o.yaw)*q.joint))
 }
 function place(b){const g=b.car.grp;g.position.set(b.p.x,b.p.y,b.p.z);g.rotation.set(b.p.pitch,b.p.yaw,0,'YXZ');b.car.steer(b.turn);if(b.spec.tail)b.car.bend(b.bent)}
 // Somebody on foot the bus reaches is shoved aside, and hurt if it was going at any speed.
 function shove(b){
  if(ride||Rebuild.flight||typeof Driver!=='undefined'&&Driver.on||Math.abs(P.y-b.p.y)>2.6)return;const [x,z]=local(b.p,P.x,P.z),q=b.spec,w=q.W/2+.33;
  if(Math.abs(x)>w||z<-q.front-.35||z>q.back+.3)return;const sx=Math.sign(x)||1,[X,,Z]=world(b,sx*(w+.02),z),g=Rebuild.ground(X,Z,P.y+.1,0);
  if(b.v>2.5&&z<-q.front+1.2){Hero.hurt?.(b.v*4,'bus');Snd.play('hit')}if(g&&Math.abs(g.h-P.y)<1.2){P.x=X;P.z=Z;P.y=g.h}
 }
 const local=(o,x,z)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw),a=x-o.x,b=z-o.z;return [a*c-b*s,a*s+b*c]};
 /* ---- every frame ---- */
 let last=0;
 function update(dt,view){
  if(!on||!W.scene)return;if(!root){root=new T.Group();root.name='Buses';W.scene.add(root);load().catch(e=>console.warn('Buses off:',e.message));return}
  if(!ready||!BusStops.ready||!Trains.root||Rebuild.loading)return;
  // Dev mode moved the clock: everybody but the player's bus is somewhere else now.
  const c=clock();if(Math.abs(c-clock0)>8+dt*2)for(const b of [...live])if(ride?.b!==b)end(b);clock0=c;
  if((scan-=dt)<0||!live.length&&scan<.4){const gap=.5-scan;scan=.5;roster(view);bring(gap)}
  if((crowdT-=dt)<0){crowdT=.6;queue(view)}
  const n=Math.max(1,Math.ceil(dt/.05)),night=U.night?.value>.35,old=ride&&{...ride.b.p};
  for(const b of [...live]){
   const s0=b.s,d0=Math.hypot(b.p.x-view.x,b.p.z-view.z);
   // A bus that waits for land that is still loading, or nobody sees, needs no fine steps.
   b.lag=(b.lag||0)+dt;if(d0>150&&ride?.b!==b&&(b.id+(performance.now()/50|0))%3&&b.lag<.25)continue;const t=b.lag;b.lag=0;
   if(own?.b===b)control(b);else for(let i=0;i<(t>dt?1:n)&&live.includes(b);i++)drive(b,t>dt?t:t/n);if(!live.includes(b))continue;
   pose(b);const d=Math.hypot(b.p.x-view.x,b.p.z-view.z),near=d<(b.near?NEAR+8:NEAR)||ride?.b===b;
   if(near!==b.near){b.near=near;b.car.near(near)}
   if(d<48||ride?.b===b)fill(b);else if(d>75&&b.riders)empty(b);
   place(b);b.car.roll(((b.s-s0)+b.R.L)%b.R.L);
   if(b.open!==b.want){b.open+=clamp(b.want-b.open,-t/1.1,t/1.1);b.car.open(b.open);b.car.kneel(b.open)}
   if(near||night!==b.night){b.night=night;b.car.lights({night,brake:!!b.brake,left:b.turn>.16&&U.time.value%1<.5,right:(b.turn<-.16||b.open>0)&&U.time.value%1<.5})}
   if(b.kindE!==false)poles(b);
   if(b.riders)for(const p of b.riders)seat(b,p);board(b,t);
   if(d<45&&ride?.b!==b){solid(b,true);shove(b)}else if(b.cols)solid(b,false)
  }
  if(ride){P.yaw+=angle(ride.b.p.yaw-old.yaw);settle()}
  overhead(view);inform(dt)
 }
 /* ---- trackless trolleys: two wires over the lane, and the poles up to them ---- */
 function poles(b){if(b.R.kind!=='E40'){b.kindE=false;return}b.car.poles(5.55,-side(b,b.s))}
 function overhead(view){
  for(const R of runs)if(R.kind==='E40'&&R.built&&py){
   const near=hit(R,view,300);if(near&&!R.wire){
    const v=[],a=[0,0,0],b=[0,0,0];for(let s=0;s<R.L-.1;s+=12){const e=Math.min(R.L-.01,s+12);at(R,s,a);at(R,e,b);const l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,u=(b[2]-a[2])/l*.3,w=(b[0]-a[0])/l*.3;for(const k of[-1,1])v.push(a[0]-u*k,a[1]+5.55,a[2]+w*k,b[0]-u*k,b[1]+5.55,b[2]+w*k)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));R.wire=new T.LineSegments(g,new T.LineBasicMaterial({color:'#1b1e20',transparent:true,opacity:.8}));R.wire.frustumCulled=false;root.add(R.wire)
   }else if(R.wire)R.wire.visible=near
  }
 }
 /* ---- the player on board ---- */
 const floorAt=(b,x,z,tail)=>tail?BusCars.floorTail(b.R.kind,x,z):BusCars.floorAt(b.R.kind,x,z);
 function settle(){const [x,y,z]=world(ride.b,ride.x,ride.z,ride.tail);P.x=x;P.z=z;P.y=y+(floorAt(ride.b,ride.x,ride.z,ride.tail)??BusCars.SPEC[ride.b.R.kind].floor)}
 const atDoor=()=>ride&&!ride.tail&&ride.x>.45&&ride.b.spec.doors.some(d=>Math.abs(ride.z-d.z)<d.w/2+.2);
 function boardAt(x,z){
  for(const b of live){
   if(b.open<.75||Math.abs(b.p.x-x)+Math.abs(b.p.z-z)>26||Math.abs(P.y-b.p.y)>1.2)continue;const [u,w]=local(b.p,x,z),W2=b.spec.W/2;
   if(u<W2+.42&&u>W2-.6&&b.spec.doors.some(d=>Math.abs(w-d.z)<d.w/2-.12)){ride={b,x:W2-.12,z:w,tail:false};b.stay=Math.max(b.stay,3);solid(b,false);Stations.on=false;settle();Rebuild.controls();return true}
  }
  return false
 }
 function out(x,z,y){const g=Rebuild.ground(x,z,y,0)||Rebuild.ground(x,z,y+.4,0);return g&&Math.abs(g.h-y)<1.1?g.h:null}
 function move(dx,dz){
  if(!ready)return;if(!ride)return boardAt(P.x+dx,P.z+dz)||undefined;
  const b=ride.b,yaw=b.p.yaw+(ride.tail?b.bent||0:0),c=Math.cos(yaw),s=Math.sin(yaw);let x=ride.x+dx*c-dz*s,z=ride.z+dx*s+dz*c;const W2=b.spec.W/2;
  if(!ride.tail&&x>W2-.05){
   if(b.open>.75&&b.spec.doors.some(d=>Math.abs(z-d.z)<d.w/2)){const [X,,Z]=world(b,W2+.5,z),h=out(X,Z,b.p.y+.15);if(h!==null){ride=null;P.x=X;P.z=Z;P.y=h;Rebuild.controls();return true}}x=W2-.06}
  // through the bend of a long bus
  if(b.spec.tail){if(!ride.tail&&z>b.spec.joint){ride.tail=true;ride.z=.01;ride.x=clamp(x,-.5,.5);settle();return true}if(ride.tail&&z<0){ride.tail=false;ride.z=b.spec.joint-.02;ride.x=clamp(x,-.5,.5);settle();return true}}
  for(const [u,w] of[[x,z],[x,ride.z],[ride.x,z]])if(floorAt(b,u,w,ride.tail)!==null){ride.x=u;ride.z=w;settle();return true}
  settle();return true
 }
 function leave(){
  const b=ride.b;ride=null;Rebuild.controls();for(const d of[.55,1.2,2,3])for(const e of[1,-1])for(const q of b.spec.doors){const [x,,z]=world(b,e*(b.spec.W/2+d),q.z),h=out(x,z,b.p.y+.1);if(h!==null&&!collide({x,y:h+.5,z},.3)){P.x=x;P.z=z;P.y=h;return}}
  const f=Rebuild.land(b.p.x,b.p.y+.5,b.p.z);if(f){P.x=f.x;P.y=f.y;P.z=f.z}
 }
 /** E on board rings for the next stop; behind the wheel area it takes the controls. */
 function key(code){
  if(!ride||code!=='KeyE')return false;const b=ride.b;if(own)return false;
  if(!ride.tail&&ride.z<-(b.spec.axle+.9))return Operator.key(code);
  if(!b.stop&&!b.ask){b.ask=true;Snd.tone?.(880,.35,{v:.12});say('Stop requested')}return true
 }
 /* ---- at the wheel (js/operator.js) ---- */
 let own=null;
 function wheel(){
  if(!ride||ride.tail||ride.z>-(ride.b.spec.axle+.9))return null;const b=ride.b,R=b.R,o={r:0,s:b.s,v:b.v,stop:b.stop,open:b.open,left:1e3,t:0},me={b,o};own=me;b.go=null;b.ask=false;
  const L=()=>R.stops,sit=()=>{ride.x=-.12;ride.z=-(b.spec.axle+1.1);ride.tail=false;settle()};sit();const home={x:ride.x,z:ride.z};
  return {o,name:'bus',oneWay:!R.ring,eye:1.35,color:'#5b6470',acc:1.25,brk:2.2,dwell:7,get valid(){return own===me&&ride?.b===b},get yaw(){return b.p.yaw},
   label:p=>tidy(BusStops.get(p.id)?.name||'stop'),at:()=>o.stop,halt:p=>{o.stop=p},
   first:()=>L().find(p=>p.s>o.s-.5)||(R.ring?L()[0]:null),after:p=>{const l=L();return l[l.indexOf(p)+1]||(R.ring?l[0]:null)},
   away:p=>{pull(b,p);let d=p.s-o.s;if(R.ring){if(d<-R.L/2)d+=R.L;else if(d>R.L/2)d-=R.L}return d},
   move:m=>{o.s+=m;if(R.ring&&o.s>=R.L)o.s-=R.L},limit:m=>grid(R,R.V,o.s+m)*1.25,
   ahead:far=>{const f=Math.min(far,60),d=clearAhead(b,f);return d<f?d:Infinity},turn(){},
   release(){if(own!==me)return;own=null;b.s=o.s;b.v=o.v;b.stop=null;b.next=after(R,b.s-1);if(o.open>.1&&o.stop){b.stop=o.stop;b.next=R.stops.indexOf(o.stop);b.stay=4}else b.want=0;ride&&Object.assign(ride,home)}}
 }
 function control(b){const o=own.o;b.brake=o.v<b.v-.001||o.v===0;b.s=o.s;b.v=o.v;b.open=b.want=o.open;b.car.open(o.open);b.car.kneel(o.open);if(o.stop&&b.told!==o.stop){b.told=o.stop;b.next=b.R.stops.indexOf(o.stop)+1;if(b.next>=b.R.stops.length&&!b.R.ring)b.next=-1;sign(b);b.stop=o.stop;b.traded=null}if(!o.stop)b.stop=null;else if(o.open>.95)trade(b)}
 /* ---- what the player is told ---- */
 let said='',until=0,tick=0;const say=t=>{said=t;until=U.time.value+4;tick=0};
 function arrivals(id){
  const o=[];for(const R of new Set(calls.get(id)||[])){
   if(!R.built)build(R);const q=R.stops.filter(s=>s.id===id);for(const p of q){
    if(BusStops.get(id)?.calls.find(c=>c.id===R.id&&c.dir===p.d)?.ends)continue;const t1=grid(R,R.T,p.s);let best=1e9,here=false;
    for(let k=0;k<R.N;k++){if(!runsNow(R,k))continue;const b=live.find(b=>b.R===R&&b.k===k);let d;if(b){if(b.stop===p){best=0;here=true;continue}d=t1-grid(R,R.T,b.s);if(d<0)d+=R.cycle}else{const u=((clock()-R.phase-k*R.step)%R.cycle+R.cycle)%R.cycle;d=t1-u;if(d<0)d+=R.cycle}best=Math.min(best,d)}
    if(best<7200)o.push({id:R.id,label:label(R.id),to:tidy(ends(R.id)[p.d]),d:best,say:here?'boarding':best<60?'under 1 min':Math.round(best/60)+' min'})
   }
  }return o.sort((a,b)=>a.d-b.d)
 }
 function inform(dt){
  if((tick-=dt)>0)return;tick=.3;
  let t=null;const blue='#2f63b8';
  if(own);else if(ride){const b=ride.b,q=b.stop||stopAt(b.R,b.next),n=q&&BusStops.get(q.id)?.name;t={tag:label(b.R.id),tone:blue,title:n?(b.stop?'':'Next stop ')+tidy(n):'Last stop',sub:'To '+tidy(ends(b.R.id)[b.dir])+(b.stop?'':b.ask?', stop requested':', E rings for the stop')}}
  else if(!Rebuild.flight&&!Stations.on&&!(typeof Driver!=='undefined'&&Driver.on)){const s=BusStops.at(P);if(s&&calls.has(s.id)){const l=arrivals(s.id);t={title:tidy(s.name),sub:l.length?'':'No more buses at this hour',rows:l.slice(0,4).map(a=>({tag:a.label,tone:blue,to:a.to,say:a.say}))}}}
  if(U.time.value<until)t={title:said};Hud.board('bus-board',t)
 }
 /* ---- for dev mode and other systems ---- */
 /** Every street a bus takes, once, in squares of two kilometres for the city map: [{box,path}]. */
 let chart;function map(){
  if(chart)return chart;const M=new Map(),used=new Set();for(const R of runs)for(const k of R.keys)used.add(k);
  for(const k of used){const a=first[k],e=first[k+1],u=Math.floor(px[a]/2048),v=Math.floor(pz[a]/2048),id=u+'_'+v;let q=M.get(id);if(!q)M.set(id,q={box:[1e9,1e9,-1e9,-1e9],path:new Path2D()});
   for(let i=a;i<e;i++){i===a?q.path.moveTo(px[i],pz[i]):q.path.lineTo(px[i],pz[i]);q.box[0]=Math.min(q.box[0],px[i]);q.box[1]=Math.min(q.box[1],pz[i]);q.box[2]=Math.max(q.box[2],px[i]);q.box[3]=Math.max(q.box[3],pz[i])}}
  return chart=[...M.values()]
 }
 const lines=()=>D?D.route.map(([id])=>({id,label:label(id),to:ends(id).map(tidy)})):[];
 function pick(id){let best=null;for(const R of runs)if(R.id===id){if(!R.built)build(R);for(let k=0;k<R.N;k++){if(!runsNow(R,k))continue;const s=due(R,k);if(s===null||s<60||s>R.L-400)continue;const p=at(R,s);if(!Geography.available.has(Math.floor(p[0]/1024)+'_'+Math.floor(p[2]/1024))&&best)continue;const d=Math.hypot(p[0]-P.x,p[2]-P.z);if(!best||d<best.d)best={R,k,s,d,x:p[0],y:p[1],z:p[2]}}}return best}
 function aboard(p){if(!p)return false;let b=live.find(b=>b.R===p.R&&b.k===p.k);if(!b)b=start(p.R,p.k,p.s);const z=b.spec.aisle.z0+3.4;ride={b,x:0,z,tail:false};if(floorAt(b,0,z)===null)ride.z=(b.spec.aisle.z0+b.spec.aisle.z1)/2;settle();P.yaw=b.p.yaw;return true}
 function dueNext(){if(ride){const b=ride.b,q=stopAt(b.R,b.next);if(!q)return null;const d=grid(b.R,b.R.T,q.s)-grid(b.R,b.R.T,b.s);return Math.max(.5,d<-60?d+b.R.cycle:d)}const s=!Rebuild.flight&&BusStops.ready&&BusStops.at(P);if(!s)return null;const l=arrivals(s.id);return l.length?l[0].d:null}
 /** The clock has been put t seconds on: every bus here goes that much further along. */
 function skip(t){
  clock0=clock();for(const b of [...live]){
   const R=b.R,u=grid(R,R.T,b.s)+t;b.stop=null;b.open=b.want=0;b.busy=null;b.block=0;let i=0;for(;i<R.T.length-1&&R.T[i+1]<u;)i++;
   if(ride?.b===b){const q=stopAt(R,b.next);if(q){pull(b,q);b.s=wrap(R,q.s-1.5);b.v=1;b.go=b.next;b.ask=true}continue}
   if(u>R.time){end(b);continue}b.s=Math.min(R.L-1,i*STEP);b.v=grid(R,R.V,b.s)*.6;b.next=after(R,b.s);b.go=null;sign(b)
  }scan=0
 }
 /** The way ahead of the bus the player is on: how fast it goes, and the place m metres in front of its bumper. */
 function way(){if(!ride)return null;const b=ride.b,R=b.R;return {v:b.v,at:m=>{const s=b.s+b.spec.front+m;return !R.ring&&s>R.L?null:put(b,s,[0,0,0])}}}
 function reset(){blown.clear();if(own)own=null;ride=null;for(const l of waiting.values())l.forEach(gone);waiting.clear();for(const b of [...live])end(b);seenStops.forEach(i=>{const s=BusStops.get(i);if(s)s.seen=0});seenStops.clear()}
 if(on&&typeof Walkways!=='undefined')Walkways.traffic.push(add=>{for(const b of live)if(b.v>.2)add(b.p.x-Math.sin(b.p.yaw)*b.spec.axle,b.p.z-Math.cos(b.p.yaw)*b.spec.axle,-Math.sin(b.p.yaw)*b.v,-Math.cos(b.p.yaw)*b.v)});
 return {passes,update,skip,way,remove,surf,clearAhead,get front(){return ride&&!ride.tail&&ride.z<-(ride.b.spec.axle+.9)},move,key,wheel,reset,aboard,pick,due:dueNext,arrivals,lines,map,live,runs,build,at,start,end,pose,waiting,lights,inside(x,z){const b=ride.b,[u,w]=local(b.p,x,z),q=b.spec;return !ride.tail&&Math.abs(u)<q.W/2-.25&&w>-q.front+.7&&w<q.back-.5},get ride(){return ride&&{...ride,pose:ride.b.p}},get ready(){return ready},get own(){return own}}
})();
