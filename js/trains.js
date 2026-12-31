/* The trains and trolleys on every line but the El. js/rail-plan.js says where
   each one is; this file draws those nearby, opens their doors at the platform
   side, and carries the player. */
const Trains=(()=>{
 const T=T3,P=Game.P;
 const FAST=new URLSearchParams(location.search).get('trains')==='fast';
 let plans=[],clock=0,ready=false,root,now=[],ride=null,panel,under=false;
 const sets=new Map(),angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
 async function load(){
  const r=await fetch('map/phases.json'),ph={...r.ok?await r.json():{},...Rails.data.phases},f=FAST&&await fetch(Rails.data.phases?'map/suburb/rail-fast.json':'map/fast.json'),quick=f&&f.ok?await f.json():null;
  plans=Rails.data.services.map(sv=>{
   const [p=0,far=0,near=0,mid=0]=ph[sv.id]||[],t=quick?.lines[sv.id],s=t&&RailPlan.plan(sv,[0,0],true),fast=s&&Math.abs(s.cycle-t[1])<.1&&t[2].every(m=>m.length===s.stops.length+1),q=fast?s:RailPlan.plan(sv,[far,near,mid]);
   // map/fast.json was made for other tracks: this line keeps its real timetable.
   if(quick&&!fast)console.warn('No test timetable for',sv.id,'- run raw/rebuild/fast.cjs');
   q.phase=fast?t[0]:p;q.fast=fast?{every:quick.every,period:quick.period,on:t[2],ends:RailPlan.pieces(q)}:null;q.trains=Math.max(1,Math.round(q.cycle/q.head));q.step=q.cycle/q.trains;
   q.first=q.stops[0].name===sv.to[0];q.spec=RailCars.SPEC[q.art];
   q.kinds=q.runs.map(r=>new Int8Array(Math.ceil(r.L/8)+2).fill(-1));q.tops=q.runs.map(r=>q.mode==='T'?new Float32Array(Math.ceil(r.L/6)+2).fill(NaN):null);
   q.stops.forEach((s,i)=>{const n=q.stops[(i+1)%q.stops.length];s.k=i;s.next=n;s.final=(!n||n.run!==s.run||i===q.stops.length-1)&&(q.two?sv.ends[s.run]:sv.ends[0])==='off'});
   return q
  });
  clock=Date.now()/1000%86400;ready=true
 }
 // Every train of a line that is on the map now, as [name, where].
 function* running(q){
  if(!q.fast){for(let k=0;k<q.trains;k++){const o=RailPlan.state(q,clock-q.phase-k*q.step);if(o)yield[k,o]}return}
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
 const toward=(q,o)=>q.sv.to[q.two?o.r:(o.s<q.split)!==q.first?0:1];
 const tidy=n=>n.replace(/ - (MB|FS|NS|BS|MBFS|MBNS).*$/,'').replace(/ Transportation Center| Transit Center/,' T.C.').replace(/ - B1$/,'').replace(/^Gray /,'').replace(/ Septa$| Amtrak$/,'').replace(/\bAv\b/g,'Ave');
 const kind=(q,r,s)=>{const p=q.runs[r],i=clamp(Math.round(s/8),0,q.kinds[r].length-1);let k=q.kinds[r][i];if(k<0){const a=RailPlan.at(p,Math.min(i*8,p.L));k=q.kinds[r][i]=Rails.kindAt(a[0],a[2],a[1])}return k};
 const DARK=3;
 // Street track lies on the pavement as it really is, so the car does too.
 function level(q,r,s,a){
  const t=q.tops[r];if(!t)return a[1];
  const f=clamp(s/6,0,t.length-1.01),i=Math.floor(f),get=j=>{if(isNaN(t[j])){const b=RailPlan.at(q.runs[r],Math.min(j*6,q.runs[r].L));const y=Rails.flush(b[0],b[2],b[1]);if(y===undefined)return 0;t[j]=y-b[1]}return t[j]};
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
  if(c.text===text)return;c.text=text;plane??=(()=>{const g=new T.PlaneGeometry(1,1);g.userData.shared=true;return g})();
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
  now=[];const seen=new Set();
  for(const q of plans)for(const [k,o] of running(q)){
   const mine=ride&&ride.q===q&&ride.k===k;
   const a=RailPlan.at(q.runs[o.r],o.s,_a),d=Math.hypot(a[0]-view.x,a[2]-view.z)-q.half;
   if(!mine){if(d>(q.mode==='T'?430:640))continue;if(kind(q,o.r,o.s)===DARK&&!under&&[-q.half-12,q.half+12].every(e=>kind(q,o.r,o.s+e)===DARK))continue}
   const c=consist(q,k),id=q.id+':'+k;seen.add(id);c.grp.visible=true;c.used=clock;
   const p={q,k,o,cars:[],sx:0,to:toward(q,o)};now.push(p);p.sx=o.stop?(o.stop.side||1):0;
   board(c,q,(q.mode==='R'?'':q.art==='P'?'':q.id+' ')+tidy(p.to));
   const e=o.open*o.open*(3-2*o.open);
   c.cars.forEach((v,i)=>{
    const w=pose(q,o,i);p.cars.push(w);v.car.position.set(w.x,w.y,w.z);v.car.rotation.set(w.pitch,w.yaw,0);
    const close=Math.hypot(w.x-view.x,w.z-view.z)<(v.on?78:62);if(close!==v.on){v.near(close);v.on=close}
    if(close)v.open(p.sx*(v.turned?-1:1),e);
    if(v.arm){const dark=kind(q,o.r,w.s)===DARK,h=q.mode==='T'?dark?4.16:5.5:dark?4.7:5.97;v.wire=v.wire===undefined?h:v.wire+(h-v.wire)*Math.min(1,dt*3);v.arm(v.wire+(q.mode==='T'?-.1:0))}
   })
  }
  for(const [id,c] of sets)if(!seen.has(id)){c.grp.visible=false;if(clock-c.used>90){disposeTree(c.grp);sets.delete(id)}}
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
  const s=ride.q.spec,cab=ride.i===0||ride.i===ride.q.cars-1,f=s.L/2-.45,front=ride.i===0?s.L/2-2.1:f,back=ride.i===ride.q.cars-1&&(ride.q.cars>1||s.rear)?s.L/2-1.7:f;
  // Through the gangway into the next car.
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
 let tick=0,text='',tone='';
 function inform(){
  if(!panel){panel=document.createElement('div');panel.id='rail-board';panel.style.cssText='position:fixed;left:50%;top:18px;transform:translateX(-50%);padding:9px 18px;border-radius:9px;background:#0d1217d9;color:#fff;font:600 17px "Barlow Condensed",Arial,sans-serif;letter-spacing:.3px;border-left:6px solid #888;pointer-events:none;display:none;z-index:9;max-width:80vw';document.body.append(panel)}
  if(clock<tick)return;tick=clock+.25;text='';
  if(ride){
   const q=ride.q,o=ride.o;tone=COLOR[q.art];const to=label(q)+' to '+tidy(toward(q,o)),nx=o.stop?(o.stop.final?null:o.stop.next):q.stops.find(s=>s.run===o.r&&s.s>o.s-1)||q.stops[0];
   text=to+(o.stop?' · '+tidy(o.stop.name):'')+(nx?(o.stop?' · next ':' · next stop ')+tidy(nx.name):' · last stop')
  }else if(Stations.on&&!Stations.on.extra){
   const st=Stations.on,l=arrivals(st.id);tone=COLOR[l[0]?.q.art]||'#888';text=[st.n,...l.slice(0,4).map(a=>label(a.q)+' '+tidy(a.to)+' '+a.say)].join(' · ')
  }
  if(clock<until)text=said;
  if(panel.textContent!==text)panel.textContent=text;panel.style.borderColor=tone;panel.style.display=text?'':'none'
 }
 function arrivals(id){
  const out=[];
  for(const q of plans)for(const s of q.stops)if(s.id===id&&!(s.final)){
   let best=Infinity,here=false;
   if(q.fast){const {every,period,on}=q.fast;for(let j=0;j<on.length;j++)if(on[j][s.k]==='1'&&on[j][s.k+1]==='1'){let d=(((s.t+q.phase+j*every-clock)%period)+period)%period;if(d>period-s.dt+3)here=true;best=Math.min(best,d)}if(!here&&best===Infinity)continue}
   else for(let k=0;k<q.trains;k++){const t=(((clock-q.phase-k*q.step)%q.cycle)+q.cycle)%q.cycle;let d=s.t-t;if(d<-s.dt+3)d+=q.cycle;if(d<=0)here=true;best=Math.min(best,d)}
   out.push({q,d:best,to:toward(q,{r:s.run,s:s.s+1}),say:here||best<=0?'boarding':best<60?'under 1 min':Math.round(best/60)+' min'})
  }
  return out.sort((a,b)=>a.d-b.d)
 }
 /* ---- for dev mode, as in js/metro.js ---- */
 const at=(q,k)=>{for(const [i,o] of running(q))if(i===k)return o};
 function due(){
  if(ride){const id=o=>o?.stop&&o.r+'/'+o.stop.k,was=id(at(ride.q,ride.k)),from=clock;try{for(let t=1;t<1200;t++){clock=from+t;const o=at(ride.q,ride.k);if(!o)return null;if(o.stop&&id(o)!==was)return t}}finally{clock=from}return null}
  const l=Stations.on&&!Stations.on.extra?arrivals(Stations.on.id):[];return l.length?Math.max(0,l[0].d):null
 }
 function pick(id){
  // The fastest one is well away from both of its stops.
  const q=plans.find(q=>q.id===id),all=q?[...running(q)].filter(([,o])=>!o.stop&&!o.last).sort((a,b)=>b[1].v-a[1].v):[],v=all.find(([,o])=>kind(q,o.r,o.s)!==DARK)||all[0];
  return v?{k:v[0],...pose(q,v[1],q.cars>>1)}:null
 }
 function aboard(id,k){
  const q=plans.find(q=>q.id===id),o=q&&at(q,k);if(!o)return false;const i=q.cars>>1;
  ride={q,k,i,w:0,u:0,r:o.r,o,pose:pose(q,o,i)};Stations.on=false;Metro.reset();settle();return true
 }
 function init(){root=new T.Group();root.name='Trains';W.scene.add(root)}
 function reset(){ride=null;now=[]}
 return {due,pick,aboard,load,init,update,move,board:boardAt,reset,pose,kind,arrivals,get ride(){return ride},get now(){return now},get plans(){return plans},get under(){return under},get clock(){return clock},advance:t=>{clock+=t},get root(){return root}}
})();
