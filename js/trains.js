/* The trains and trolleys on every line but the El. js/rail-plan.js says where
   each one is; this file draws those nearby, opens their doors at the platform
   side, and carries the player. */
const Trains=(()=>{
 const T=T3,P=Game.P;
 const FAST=new URLSearchParams(location.search).get('trains')==='fast';
 let plans=[],clock=0,ready=false,root,now=[],ride=null,under=false;
 const sets=new Map(),angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
 async function load(){
  const r=await fetch('map/phases.json'),ph={...r.ok?await r.json():{},...Rails.data.phases},f=FAST&&await fetch(Rails.data.phases?'map/suburb/rail-fast.json':'map/fast.json'),quick=f&&f.ok?await f.json():null;
  plans=plans.concat(Rails.data.services.map(sv=>{
   const [p=0,...pad]=ph[sv.id]||[],t=quick?.lines[sv.id],s=t&&RailPlan.plan(sv,[0,0],true),fast=s&&Math.abs(s.cycle-t[1])<.1&&t[2].every(m=>m.length===s.stops.length+1),q=fast?s:RailPlan.plan(sv,pad);
   // map/fast.json was made for other tracks: this line keeps its real timetable.
   if(quick&&!fast)console.warn('No test timetable for',sv.id,'- run raw/rebuild/fast.cjs');
   q.phase=fast?t[0]:p;q.fast=fast?{every:quick.every,period:quick.period,on:t[2],ends:RailPlan.pieces(q)}:null;q.trains=Math.max(1,Math.round(q.cycle/q.head));q.step=q.cycle/q.trains;
   return dress(q)
  }));
  clock=Date.now()/1000%86400;ready=true
 }
 /* What the plan doesn't know: which way it starts, its cars, what its track lies on. */
 function dress(q){
   const sv=q.sv;q.first=q.stops[0].name===sv.to[0];q.spec=RailCars.SPEC[q.art];
   q.kinds=q.runs.map(r=>new Int8Array(Math.ceil(r.L/8)+2).fill(-1));q.tops=q.runs.map(r=>q.mode==='T'?new Float32Array(Math.ceil(r.L/6)+2).fill(NaN):null);
   q.stops.forEach((s,i)=>{const n=q.stops[(i+1)%q.stops.length];s.k=i;s.next=n;s.final=(!n||n.run!==s.run||i===q.stops.length-1)&&(q.two?sv.ends[s.run]:sv.ends[0])==='off'});
   return q
 }
 /** A line more, or one less (js/plus-city.js). sv as in map/rails.bin, `own` what differs: color, kind (what the track lies on). */
 function lay(sv,own){
  const q=RailPlan.plan(sv);q.phase=0;q.fast=null;q.trains=Math.max(1,Math.round(q.cycle/sv.head));q.step=q.cycle/q.trains;dress(q);Object.assign(q,own);if(own.kind!==undefined)for(const k of q.kinds)k.fill(own.kind);plans.push(q);return q
 }
 function lift(id){
  const i=plans.findIndex(q=>q.id===id);if(i<0)return;const q=plans[i];if(ride?.q===q)leave();if(own?.q===q){own=null;cut.clear()}plans.splice(i,1);now=now.filter(p=>p.q!==q);
  for(const [k,c] of sets)if(k.startsWith(id+':')){scrap(c);sets.delete(k)}
 }
 const scrap=c=>{for(const v of c.cars)v.drop?.();disposeTree(c.grp)};
 // Lines with trains that pass stations or keep hours (js/express-city.js).
 const fast=q=>typeof Express!=='undefined'&&!q.plus&&Express.has(q),leg=(q,o)=>q.two?o.r:o.s<q.split?0:1;
 // Every train of a line that is on the map now, as [name, where].
 function* running(q){
  if(!q.fast){const special=!!fast(q);for(let k=0;k<q.trains;k++){
    const t=clock-q.phase-k*q.step,o=RailPlan.state(q,t);if(!o)continue;
    if(special){const x=Express.trip(q,k,Math.floor(t/q.cycle),leg(q,o));if(x?.rest){if(!(ride&&ride.q===q&&ride.k===k))continue}else if(x)Express.bend(x,o,o.t)}
    yield[k,o]
   }return}
  // The test timetable: each departure runs once, on the pieces of its trip where the track is free.
  const {every,period,on,ends}=q.fast;
  for(let j=0;j<on.length;j++){
   const t0=clock-q.phase-j*every;let n=Math.floor(t0/period);
   for(let t=t0-n*period;t<q.cycle;t+=period,n--){
    let i=0;while(i<ends.length-1&&ends[i]<=t)i++;if(on[j][i]!=='1')continue;
    const o=RailPlan.state(q,t);if(!o)continue;o.last=o.stop&&on[j][i+1]!=='1';yield[j+'/'+n,o]
   }
  }
 }
 /* The one train the player drives or has driven. While they do, `o` says where it is.
    After that it runs its timetable again, but late or early by `base`, until nobody is near. */
 const blown=new Map(); // blown up in front of the player: not seen until then
 let own=null,ownCars=null;const cut=new Set();
 function mineAt(){
  if(own.o)return own.o;const o=RailPlan.state(own.q,clock-own.base);if(o)o.s+=own.ds;return o
 }
 function* all(q){
  const m=own?.q===q;if(m){const o=mineAt();if(o)yield[own.k,o]}
  for(const e of running(q))if(!m||e[0]!==own.k)yield e
 }
 const poses=(q,o)=>Array.from({length:q.cars},(_,i)=>pose(q,o,i));
 // Off its timetable it can meet others on its track. Those make way: they are not drawn.
 function meets(id,q,cars){
  const more=cut.has(id)?30:2,L=(own.q.spec.L+q.spec.L)/2+more;
  const hit=ownCars.some(a=>cars.some(b=>{if(Math.abs(a.y-b.y)>2.5)return false;const [w,u]=local(a,b.x,b.z);return Math.abs(u)<L&&Math.abs(w)<1.9+Math.abs(u)*.02}));
  if(hit)cut.add(id);else cut.delete(id);return hit
 }
 function tend(dt,view){
  ownCars=null;if(!own)return;
  if(!own.o){own.base+=dt*(1-own.f);own.f+=(1-own.f)*-Math.expm1(-dt*.7);own.ds*=Math.exp(-dt*.25)}
  const o=mineAt(),near=(q,o)=>{if(!o)return false;const a=RailPlan.at(q.runs[o.r],o.s);return Math.hypot(a[0]-view.x,a[2]-view.z)<900};
  if(!own.o&&!(ride&&ride.q===own.q&&ride.k===own.k)){let due=null;for(const [k,v] of running(own.q))if(k===own.k)due=v;if(!near(own.q,o)&&!near(own.q,due)){own=null;cut.clear();return}}
  if(o)ownCars=poses(own.q,o)
 }
 /** Hands the player the controls of the train they ride, if they are in its first car. For js/operator.js.
     With `guest` somebody else drives and the player stays in the car they are in (js/bosses.js). */
 function wheel(guest){
  const r=ride;if(!r||r.i&&!guest)return null;const q=r.q,p=r.o,o={r:p.r,s:p.s,v:p.v,stop:p.stop,open:p.open,left:1e3,t:0},s=q.spec,art=q.art==='B',me={q,k:r.k,o,guest};
  own=me;cut.clear();const run=()=>q.runs[o.r],list=()=>q.stops.filter(p=>p.run===o.r);
  const sit=()=>{ride.i=0;ride.r=o.r;ride.o=o;ride.w=art?.9:-.42*(s.W/2-s.taper);ride.u=art?-8.8:-s.L/2+s.nose+1.05;ride.pose=pose(q,o,0);settle()};if(!guest)sit();
  return {o,name:q.spec.make?'bus':q.mode==='T'?'trolley':'train',eye:art?1.5:1.42,color:q.color||COLOR[q.art],acc:q.mode==='R'?1:1.35,brk:q.mode==='R'?1.1:1.35,dwell:q.mode==='R'?14:q.mode==='T'?6:10,
   get valid(){return own===me&&ride?.q===q&&ride.k===r.k&&(!!guest||ride.i===0)},get yaw(){return ride.pose.yaw},
   label:p=>tidy(p.name),at:()=>o.stop,halt:p=>{o.stop=p},
   first:()=>list().find(p=>p.s>o.s-.5)||(q.ring?list()[0]:null),
   after:p=>{const l=list();return l[l.indexOf(p)+1]||(q.ring?l[0]:null)},
   away:p=>{let d=p.s-o.s;if(q.ring){const L=run().L;if(d<-50)d+=L;else if(d>L-50)d-=L}return d},
   move:m=>{o.s+=m;if(q.ring&&o.s>=run().L)o.s-=run().L},
   limit:m=>{const l=q.limits[o.r];let i=Math.round((o.s+m)/5);if(q.ring)i%=l.length;return l[clamp(i,0,l.length-1)]},
   // Metres of free track before the train in front.
   ahead(far){
    if(Operator.swift)return Infinity;
    const L=now.flatMap(p=>p.q===q&&p.k===r.k?[]:p.cars.map(c=>[c,p.q.spec.L/2]));if(!L.length)return Infinity;
    for(let m=q.half;m<q.half+far;m+=7){
     if(!q.ring&&o.s+m>run().L)break;const [x,y,z]=RailPlan.at(run(),o.s+m),b=RailPlan.at(run(),o.s+m+1),yaw=Math.atan2(x-b[0],z-b[2]),h={x,z,yaw};
     for(const [c,l] of L){if(Math.hypot(c.x-x,c.z-z)>l+2||Math.abs(c.y-y)>3||Math.cos(c.yaw-yaw)<.5)continue;const [w,u]=local(h,c.x,c.z);if(Math.abs(w)<1.9&&Math.abs(u)<l)return Math.max(0,m-q.half-12)}
    }
    return Infinity
   },
   turn(){if(q.two)o.r=1-o.r;const p=list()[0];o.s=p.s;o.v=0;o.stop=p;cut.clear();sit();P.yaw=ride.pose.yaw},
   /** Back to the operator: the timetable goes on from here. */
   release(){
    if(own!==me)return;const p=o.stop,t=RailPlan.when(q,o.r,o.s,p),v=RailPlan.state(q,t);own={q,k:r.k,o:null,base:clock-t,ds:v&&v.r===o.r&&Math.abs(o.s-v.s)<9?o.s-v.s:0,f:p?1:clamp(o.v/Math.max(1,v?.v||1),0,1.6)};
    if(!guest&&ride?.q===q&&ride.k===r.k&&!ride.i){ride.w=0;ride.u=-s.L/2+2.6;settle()}
   }}
 }
 const toward=(q,o)=>q.sv.to[q.two?o.r:(o.s<q.split)!==q.first?0:1];
 const tidy=n=>n.replace(/ - (MB|FS|NS|BS|MBFS|MBNS).*$/,'').replace(/ Transportation Center| Transit Center/,' T.C.').replace(/ - B1$/,'').replace(/^Gray /,'').replace(/ Septa$| Amtrak$/,'').replace(/\bAv\b/g,'Ave');
 const kind=(q,r,s)=>{const p=q.runs[r],i=clamp(Math.round(s/8),0,q.kinds[r].length-1);let k=q.kinds[r][i];if(k<0){const a=RailPlan.at(p,Math.min(i*8,p.L));k=q.kinds[r][i]=Rails.kindAt(a[0],a[2],a[1])}return k};
 const DARK=3;
 // Street track lies on the pavement as it really is, so the car does too.
 function level(q,r,s,a){
  const t=q.tops[r];if(!t)return a[1];
  const f=clamp(s/6,0,t.length-1.01),i=Math.floor(f),get=j=>{if(isNaN(t[j])){const b=RailPlan.at(q.runs[r],Math.min(j*6,q.runs[r].L));const y=q.plus?Rebuild.tiles.has(tkey(Math.floor(b[0]/128),Math.floor(b[2]/128)))?q.surf(j*6,b[0],b[2],b[1]):undefined:Rails.flush(b[0],b[2],b[1]);if(y===undefined)return 0;t[j]=y-b[1]}return t[j]};
  return a[1]+lerp(get(i),get(i+1),f-i)
 }
 const _a=[0,0,0],_b=[0,0,0];
 function pose(q,o,i){
  const p=q.runs[o.r],c=o.s+((q.cars-1)/2-i)*q.pitch,k=q.spec.truck*.93,A=RailPlan.at(p,c+k,_a),ya=level(q,o.r,c+k,A),B=RailPlan.at(p,c-k,_b),yb=level(q,o.r,c-k,B),x=A[0]-B[0],z=A[2]-B[2];
  return {x:(A[0]+B[0])/2,y:(ya+yb)/2+q.spec.floor,z:(A[2]+B[2])/2,yaw:Math.atan2(-x,-z),pitch:Math.atan2(ya-yb,Math.hypot(x,z)),s:c}
 }
 /* ---- signs on the cars ---- */
 const faces=new Map();let plane;
 function led(text,w=512,h=56){
  if(!faces.has(text)){const map=canvasTex(w,h,g=>{g.fillStyle='#0b0a08';g.fillRect(0,0,w,h);g.fillStyle='#ffa52e';g.textAlign='center';g.textBaseline='middle';fitText(g,text,w-18,h*.82,700);g.fillText(text,w/2,h*.54)});faces.set(text,new T.MeshBasicMaterial({map}))}
  return faces.get(text)
 }
 function board(c,q,text){
  if(c.text===text)return;c.text=text;if(q.spec.make){c.cars[0].sign(q.id,tidy(text.slice(q.id.length+1)));return}plane??=(()=>{const g=new T.PlaneGeometry(1,1);g.userData.shared=true;return g})();
  const s=q.spec,k=q.art;c.cars.forEach((v,i)=>{
   if(!v.signs){
    v.signs=[];const put=(x,y,z,w,h,ry,rx=0)=>{const m=new T.Mesh(plane);m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');m.scale.set(w,h,1);v.turn.add(m);v.signs.push(m)};
    if(k==='B'){for(const e of[-1,1])put(e*1.462,2.2,-4.3,1.1,.12,e*Math.PI/2)}
    else{
     const y=(s.head+s.y1)/2+.03,h=Math.min(.24,s.y1-s.head-.04),lean=s.rake*(y-s.sill)/(s.y1-s.sill);
     if(v.cab)put(0,y,-s.L/2+lean-.035,Math.min(1.5,s.W*.55),h,Math.PI,0);
     for(const e of s.sides==='R'?[1]:[-1,1])put(e*(s.W/2+.012),y-.01,s.doors[0]+1.55,1.25,Math.min(.17,h),e*Math.PI/2)
    }
   }
   for(const m of v.signs)m.material=led(text)
  })
 }
 function consist(q,k){
  const id=q.id+':'+k;if(sets.has(id))return sets.get(id);
  const c={grp:new T.Group(),cars:[]};c.grp.name='Train '+id;
  for(let i=0;i<q.cars;i++){
   const cab=i===0||i===q.cars-1&&q.cars>1,v=RailCars.make(q.art,cab),car=new T.Group(),turned=i===q.cars-1&&q.cars>1;
   v.turn=v.grp;v.cab=cab;v.turned=turned;if(turned)v.grp.rotation.y=Math.PI;car.add(v.grp);car.rotation.order='YXZ';v.car=car;v.near(false);c.grp.add(car);c.cars.push(v)
  }
  root.add(c.grp);sets.set(id,c);return c
 }
 function update(dt,view){
  if(!ready)return;clock+=dt;
  const eye=view===P?P.y+1.6:view.y,old=ride&&{...ride.pose};
  const ground=Rebuild.surface(view.x,view.z);under=ride?kind(ride.q,ride.o.r,ride.o.s)===DARK:ground!==null&&ground!==undefined&&eye<ground-.9;
  tend(dt,view);now=[];const seen=new Set();
  for(const q of plans)for(const [k,o] of all(q)){
   const mine=ride&&ride.q===q&&ride.k===k;if(!mine&&blown.get(q.id+':'+k)>clock)continue;
   const a=RailPlan.at(q.runs[o.r],o.s,_a),d=Math.hypot(a[0]-view.x,a[2]-view.z)-q.half;
   if(!mine){if(d>(q.mode==='T'?430:640))continue;if(kind(q,o.r,o.s)===DARK&&!under&&[-q.half-12,q.half+12].every(e=>kind(q,o.r,o.s+e)===DARK))continue}
   const id=q.id+':'+k,at=poses(q,o);if(ownCars&&!(own.q===q&&own.k===k)&&!mine&&meets(id,q,at))continue;
   const c=consist(q,k);seen.add(id);c.grp.visible=true;c.used=clock;
   const p={q,k,o,cars:[],sx:0,to:toward(q,o)};now.push(p);p.sx=o.stop?(o.stop.side||1):0;
   board(c,q,(o.xp?Express.label(q,o):'')+(q.mode==='R'?'':q.art==='P'?'':q.id+' ')+tidy(p.to));
   const e=o.open*o.open*(3-2*o.open);
   c.cars.forEach((v,i)=>{
    const w=at[i];p.cars.push(w);v.car.position.set(w.x,w.y,w.z);v.car.rotation.set(w.pitch,w.yaw,0);
    const close=Math.hypot(w.x-view.x,w.z-view.z)<(v.on?78:62);if(close!==v.on){v.near(close);v.on=close}
    if(close)v.open(p.sx*(v.turned?-1:1),e);
    if(v.arm){const dark=kind(q,o.r,w.s)===DARK,h=q.mode==='T'?dark?4.16:5.5:dark?4.7:5.97;v.wire=v.wire===undefined?h:v.wire+(h-v.wire)*Math.min(1,dt*3);v.arm(v.wire+(q.mode==='T'?-.1:0))}
   })
  }
  for(const [id,c] of sets)if(!seen.has(id)){c.grp.visible=false;if(clock-c.used>90){scrap(c);sets.delete(id)}}
  if(ride){
   const p=now.find(v=>v.q===ride.q&&v.k===ride.k);
   if(!p)leave();
   else{
    if(ride.r!==p.o.r){ride.i=p.q.cars-1-ride.i;ride.u=-ride.u;ride.w=-ride.w;ride.r=p.o.r;old.yaw=p.cars[ride.i].yaw}
    ride.o=p.o;ride.pose=p.cars[ride.i];
    if((p.o.stop?.final||p.o.last)&&p.o.left<2.6){const end=p.o.stop.final;leave(p);say(end?'Last stop on this map':'This test train ends here')}
    else{if(p.o.open<.6)ride.w=clamp(ride.w,-lane(),lane());P.yaw+=angle(ride.pose.yaw-old.yaw);settle()}
   }
  }
  inform();
  if(ride&&deep())W.city.visible=false
 }
 // Well inside a tunnel there is no street to draw.
 const deep=()=>{for(let e=-280;e<=280;e+=40)if(kind(ride.q,ride.o.r,ride.o.s+e)!==DARK)return false;return !ride.o.stop||ride.o.open<.05};
 const lane=()=>ride.q.spec.W/2-.36;
 function settle(){
  const o=ride.pose,c=Math.cos(o.yaw),s=Math.sin(o.yaw);P.x=o.x+ride.w*c+ride.u*s;P.z=o.z-ride.w*s+ride.u*c;P.y=o.y-Math.sin(o.pitch)*ride.u
 }
 const local=(o,x,z)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw),a=x-o.x,b=z-o.z;return [a*c-b*s,a*s+b*c]};
 const doorway=(q,i,u)=>q.spec.doors.some(d=>Math.abs((i===q.cars-1&&q.cars>1?-u:u)-d)<q.spec.dw/2-.1);
 function boardAt(x,z){
  if(ride)return false;
  for(const p of now)if(p.o.open>.75&&!p.o.last)for(let i=0;i<p.cars.length;i++){
   const o=p.cars[i];if(Math.abs(o.x-x)+Math.abs(o.z-z)>24)continue;const [w,u]=local(o,x,z),q=p.q,W=q.spec.W/2;
   if(P.y-o.y<.35&&o.y-P.y<(q.spec.low?1.4:.5)&&Math.sign(w)===p.sx&&Math.abs(w)<W+.28&&doorway(q,i,u)){
    ride={q,k:p.k,i,w:Math.sign(w)*Math.min(Math.abs(w),W),u,r:p.o.r,o:p.o,pose:o};Stations.on=false;Metro.reset();settle();return true
   }
  }
  return false
 }
 function move(dx,dz){
  if(!ready)return;if(!ride)return boardAt(P.x+dx,P.z+dz)||undefined;
  const p=now.find(v=>v.q===ride.q&&v.k===ride.k),o=ride.pose;if(!p)return false;
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),w=ride.w+dx*c-dz*s,u=ride.u+dx*s+dz*c,L=lane(),W=ride.q.spec.W/2;
  if(Math.abs(w)>L){
   if(!(p.o.open>.75&&Math.sign(w)===p.sx&&(doorway(ride.q,ride.i,u)||Math.abs(ride.w)>L&&doorway(ride.q,ride.i,ride.u))))return walk(clamp(w,-L,L),u);
   if(Math.abs(w)>W+.22){const x=P.x+dx,z=P.z+dz,f=land(x,z,P.y);if(!f)return false;ride=null;P.x=x;P.z=z;P.y=f.y;Stations.on=f.st||false;return true}
   ride.w=w;settle();return true
  }
  return walk(w,u)
 }
 function land(x,z,y){
  const f=Stations.floor(x,z,y,1.45);if(f)return f;
  const h=Rails.floor(x,z,y)??HighwayPhase.floor(x,z,y)??Rebuild.sample(x,z)??Outer.height(x,z);return h!==null&&h!==undefined&&y-h<1.7&&h-y<.5?{y:h}:null
 }
 function walk(w,u){
  const s=ride.q.spec,cab=ride.i===0||ride.i===ride.q.cars-1,f=s.L/2-.45,front=s.ahead??(ride.i===0?s.L/2-(s.glide?s.nose+.6:2.1):f),back=s.back??(ride.i===ride.q.cars-1&&(ride.q.cars>1||s.rear)?s.L/2-(s.glide?s.nose+.5:1.7):f);
  // Through the gangway into the next car, unless a boss holds this one.
  if(own?.guest&&own.o){ride.w=w;ride.u=clamp(u,-front,back);settle();return true}
  if(u<-front&&ride.i>0&&Math.abs(w)<.5){ride.i--;ride.u=f-.1;ride.w=w;ride.pose=now.find(v=>v.q===ride.q&&v.k===ride.k).cars[ride.i];settle();return true}
  if(u>back&&ride.i<ride.q.cars-1&&Math.abs(w)<.5){ride.i++;ride.u=-f+.1;ride.w=w;ride.pose=now.find(v=>v.q===ride.q&&v.k===ride.k).cars[ride.i];settle();return true}
  ride.w=w;ride.u=clamp(u,-front,back);settle();return true
 }
 function leave(p){
  // Step out onto the platform or curb beside the car.
  const o=ride.pose,sx=p?.sx||1,W=ride.q.spec.W/2,c=Math.cos(o.yaw),s=Math.sin(o.yaw);ride=null;
  for(const w of[.6,1,1.5,2.2,3])for(const e of[sx,-sx])for(const u of[0,3,-3,6,-6]){const x=o.x+e*(W+w)*c+u*s,z=o.z-e*(W+w)*s+u*c,f=land(x,z,o.y);if(f){P.x=x;P.z=z;P.y=f.y;Stations.on=f.st||false;return}}
 }
 /* ---- what the player is told ---- */
 let said='',until=0;const say=t=>{said=t;until=clock+6};
 const COLOR={B:'#f26a1b',P:'#c8202f',R:'#4b6f9e',T:'#5a960a',G:'#e0b400',N:'#84329b',K:'#dc2e6b'};
 const label=q=>q.mode==='R'?'Train':q.art==='P'?'PATCO':q.id;
 let tick=0;
 function inform(){
  if(clock<tick)return;tick=clock+.25;let t=null;
  if(ride){
   const q=ride.q,o=ride.o;const to=(o.xp&&Express.label(q,o)?'Express to ':'To ')+tidy(toward(q,o)),n1=o.stop?(o.stop.final?null:o.stop.next):q.stops.find(s=>s.run===o.r&&s.s>o.s-1)||q.stops[0],nx=o.xp?Express.next(o.xp,n1):n1;
   t={tag:label(q),tone:q.color||COLOR[q.art],title:o.stop?tidy(o.stop.name):nx?'Next stop '+tidy(nx.name):'Last stop',sub:to+(o.stop?nx?', next '+tidy(nx.name):', last stop':'')}
  }else if(Stations.on&&!Stations.on.extra){
   const st=Stations.on,l=arrivals(st.id);t={title:st.n,rows:l.slice(0,4).map(a=>({tag:label(a.q),tone:a.q.color||COLOR[a.q.art],to:tidy(a.to),say:a.say}))}
  }
  if(clock<until)t={title:said};
  Hud.board('rail-board',t)
 }
 function arrivals(id){
  const out=[];
  for(const q of plans)for(const s of q.stops)if(s.id===id&&!(s.final)){
   let best=Infinity,here=false;
   if(q.fast){const {every,period,on}=q.fast;for(let j=0;j<on.length;j++)if(on[j][s.k]==='1'&&on[j][s.k+1]==='1'){let d=(((s.t+q.phase+j*every-clock)%period)+period)%period;if(d>period-s.dt+3)here=true;best=Math.min(best,d)}if(!here&&best===Infinity)continue}
   else if(fast(q)){
    const r=leg(q,{r:s.run,s:s.s});let xp=null;
    for(let k=0;k<q.trains;k++){const t=clock-q.phase-k*q.step,n=Math.floor(t/q.cycle);
     for(let i=n;i<n+3;i++){const x=Express.trip(q,k,i,r);if(x?.rest||x?.skip?.has(s))continue;const [a,b]=Express.time(x?.legs?x:null,s),d=i*q.cycle+a-t;if(i*q.cycle+b-t<3)continue;if(d<best){best=d;xp=x}if(d<=0)here=true;break}}
    if(best===Infinity)continue;if(xp?.legs?.some(l=>l.a.s>=s.s&&l.a.run===s.run)){out.push({q,d:best,to:'Express '+toward(q,{r:s.run,s:s.s+1}),say:here||best<=0?'boarding':best<60?'under 1 min':Math.round(best/60)+' min'});continue}
   }
   else for(let k=0;k<q.trains;k++){const t=(((clock-q.phase-k*q.step)%q.cycle)+q.cycle)%q.cycle;let d=s.t-t;if(d<-s.dt+3)d+=q.cycle;if(d<=0)here=true;best=Math.min(best,d)}
   out.push({q,d:best,to:toward(q,{r:s.run,s:s.s+1}),say:here||best<=0?'boarding':best<60?'under 1 min':Math.round(best/60)+' min'})
  }
  return out.sort((a,b)=>a.d-b.d)
 }
 /* ---- for dev mode, as in js/metro.js ---- */
 const at=(q,k)=>{for(const [i,o] of all(q))if(i===k)return o};
 function due(){
  if(ride){const id=o=>o?.stop&&o.r+'/'+o.stop.k,was=id(at(ride.q,ride.k)),from=clock;try{for(let t=1;t<1200;t++){clock=from+t;const o=at(ride.q,ride.k);if(!o)return null;if(o.stop&&id(o)!==was)return t}}finally{clock=from}return null}
  const l=Stations.on&&!Stations.on.extra?arrivals(Stations.on.id):[];return l.length?Math.max(0,l[0].d):null
 }
 function pick(id){
  // The fastest one is well away from both of its stops.
  const q=plans.find(q=>q.id===id),all_=q?[...all(q)].filter(([,o])=>!o.stop&&!o.last).sort((a,b)=>b[1].v-a[1].v):[],v=all_.find(([,o])=>kind(q,o.r,o.s)!==DARK)||all_[0];
  return v?{k:v[0],...pose(q,v[1],q.cars>>1)}:null
 }
 function aboard(id,k){
  const q=plans.find(q=>q.id===id),o=q&&at(q,k);if(!o)return false;const i=q.cars>>1;
  ride={q,k,i,w:0,u:0,r:o.r,o,pose:pose(q,o,i)};Stations.on=false;Metro.reset();settle();return true
 }
 /* ---- for js/short-wait.js ---- */
 let skipped=0;
 /** Seconds until the next train of line q stands at its stop s; 0 or less while one does. */
 function eta(q,s){
  let best=Infinity;if(q.fast)return best;
  for(let k=0;k<q.trains;k++){if(blown.get(q.id+':'+k)>clock)continue;const t=(((clock-q.phase-k*q.step)%q.cycle)+q.cycle)%q.cycle;let d=s.t-t;if(d<-s.dt+3)d+=q.cycle;best=Math.min(best,d)}return best
 }
 /** Every train within r metres of the player t seconds from now: [{id,y,open,at:[[x,z] of its ends and middle]}]. */
 function scene(t,r=640){
  const L=[];clock+=t;
  try{for(const q of plans)for(const [k,o] of all(q)){
   if(ride?.q===q&&ride.k===k||blown.get(q.id+':'+k)>clock)continue;const p=q.runs[o.r],a=RailPlan.at(p,o.s,_a);if(Math.hypot(a[0]-P.x,a[2]-P.z)>r+q.half)continue;
   const dark=kind(q,o.r,o.s)===DARK;if(dark&&!under)continue;
   L.push({id:q.id+':'+k,y:a[1],open:o.open,dark,at:[-q.half,0,q.half].map(e=>{const b=RailPlan.at(p,o.s+e,_b);return [b[0],b[2]]})})
  }}finally{clock-=t}
  return L
 }
 // An express keeps its own times round the stations it passes (js/express-city.js).
 const rest=()=>ride?.o.xp&&ride.o.since!==undefined?ride.o.stop?{since:ride.o.since,left:ride.o.left,stop:true}:null:ride&&!own?.o?RailPlan.rest(ride.q,clock-(own?.q===ride.q&&own.k===ride.k?own.base:ride.q.phase+ride.k*ride.q.step)):null;
 /** The player needn't wait for this: every train is t seconds further on at once, buses and the day are not. */
 const hurry=t=>{clock+=t;skipped+=t;tick=0};
 function init(){root=new T.Group();root.name='Trains';W.scene.add(root)}
 /** Blown up (js/clear-way.js): gone for half an hour of the timetable. */
 function remove(p){const i=now.indexOf(p);if(i<0)return;now.splice(i,1);const id=p.q.id+':'+p.k;blown.set(id,clock+1800);const c=sets.get(id);if(c)c.grp.visible=false}
 /** The way ahead of the train the player is on: how fast it goes, and the place m metres in front of its nose. */
 function way(){if(!ride)return null;const q=ride.q,o=ride.o,r=q.runs[o.r];return {v:o.v||0,at:m=>{let s=o.s+q.half+m;if(s>r.L){if(!q.ring)return null;s-=r.L}return RailPlan.at(r,s,[0,0,0])}}}
 function reset(){ride=null;now=[];blown.clear()}
 return {eta,scene,rest,hurry,get skipped(){return skipped},lay,lift,wheel,name:q=>tidy(q.name),way,remove,due,pick,aboard,load,init,update,move,board:boardAt,reset,pose,kind,arrivals,get ride(){return ride},get now(){return now},get plans(){return plans},get under(){return under},get clock(){return clock},advance:t=>{clock+=t},get root(){return root}}
})();
