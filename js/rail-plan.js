/* Timetables. A service is a closed round trip over real track; where a train
   is depends only on the time, so any number of trains costs nothing until
   they are near. Pure arithmetic: raw/rebuild/phases.cjs runs the same code to
   find departure times at which no two trains want the same track. */
const RailPlan=(()=>{
 const V={S:24,P:29,R:31,T:12.5,K:19},ACC={S:1.1,P:1.2,R:.75,T:1.15,K:1.15},LAT={S:.95,P:1,R:.9,T:1.0,K:1},DWELL={S:22,P:22,R:42,T:8,K:14},QUICK={S:14,P:14,R:18,T:5,K:9};
 const PITCH={B:20.9,P:21,R:26.2,T:15.4,G:14.4,N:20.4,K:16.5};
 function path(d){
  const n=d.length/3,X=new Float64Array(n),Y=new Float64Array(n),Z=new Float64Array(n),S=new Float64Array(n);let x=0,y=0,z=0;
  for(let i=0;i<n;i++){x+=d[i*3];y+=d[i*3+1];z+=d[i*3+2];X[i]=x/100;Y[i]=y/100;Z[i]=z/100;if(i)S[i]=S[i-1]+Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1])}
  return {X,Y,Z,S,n,L:S[n-1]}
 }
 function find(S,s){let a=0,b=S.length-2;while(a<b){const m=(a+b+1)>>1;if(S[m]<=s)a=m;else b=m-1}return a}
 /** A point s metres along a run. Loops wrap, open ends run on straight. */
 function at(p,s,o=[0,0,0]){
  if(p.ring)s=((s%p.L)+p.L)%p.L;
  let i=find(p.S,s);while(i<p.n-2&&p.S[i+1]-p.S[i]<1e-6)i++;const f=(s-p.S[i])/Math.max(1e-6,p.S[i+1]-p.S[i]);
  o[0]=p.X[i]+(p.X[i+1]-p.X[i])*f;o[1]=p.Y[i]+(p.Y[i+1]-p.Y[i])*Math.min(1,Math.max(0,f));o[2]=p.Z[i]+(p.Z[i+1]-p.Z[i])*f;return o
 }
 /** pad: extra seconds waited at the far end, at the start of the round trip, and at 30th Street on the way back. quick: short stops, for the test timetable. skip: for each run the stops it goes through without stopping. */
 function plan(sv,[far=0,near=0,mid=0]=[0,0],quick=false,skip=null){
  const DW=quick?QUICK:DWELL,turn=quick?6:20;
  const art=sv.art,mode=art==='P'||art==='K'?art:sv.mode,half=sv.cars*PITCH[art]/2,runs=sv.runs.map(r=>path(r.p)),two=runs.length>1,ring=sv.ends[0]==='ring';
  if(ring)runs[0].ring=true;
  const T=[],R=[],S=[],W=[],A=[],Q=[],stops=[],limits=[];let t=0;
  const put=(dt,r,s,v,a,q=-1)=>{T.push(t);R.push(r);S.push(s);W.push(v);A.push(a);Q.push(q);t+=dt};
  const gap=(r,s)=>two?r===0?sv.ends[0]:sv.ends[1]:sv.ends[0];
  runs.forEach((p,r)=>{
   const sEnd=two?(r===0?sv.ends[0]:sv.ends[1]):sv.ends[0],sBeg=two?(r===0?sv.ends[1]:sv.ends[0]):sv.ends[0];
   const lo=sBeg==='turn'?Math.min(half+.5,p.L/2):0,hi=sEnd==='turn'?Math.max(p.L-half-.5,p.L/2):p.L;
   const D=5,N=Math.ceil(p.L/D),cap=new Float64Array(N+1),a=[0,0,0],b=[0,0,0],c=[0,0,0],w=mode==='T'?6:14;
   for(let i=0;i<=N;i++){
    const s=i*D;at(p,Math.max(ring?-1e9:0,s-w),a);at(p,Math.min(s,p.L),b);at(p,ring?s+w:Math.min(p.L,s+w),c);
    let u=b[0]-a[0],v=b[2]-a[2],x=c[0]-b[0],z=c[2]-b[2];const l=Math.hypot(u,v)||1,m=Math.hypot(x,z)||1,ang=Math.acos(Math.min(1,Math.max(-1,(u*x+v*z)/(l*m))));
    cap[i]=Math.max(3.2,Math.min(V[mode]*(sv.id==='B2'?1.12:1),Math.sqrt(LAT[mode]/Math.max(1e-4,ang/w))))
   }
   // The whole train keeps to a curve's limit, not just its middle.
   const k=Math.round(half*.9/D),lim=mode==='T'?cap:cap.map((_,i)=>{let m=99;for(let j=Math.max(0,i-k);j<=Math.min(N,i+k);j++)m=Math.min(m,cap[j]);return m});limits.push(lim);
   let st=sv.runs[r].st.map(([name,s,id,side],i)=>({name,s:Math.min(hi,Math.max(lo,s-(id<0?4.5:0)*(s>6?1:0))),id,side,run:r,i}));
   if(ring&&st.length>1&&st[0].name===st[st.length-1].name&&p.L-st[st.length-1].s+st[0].s<60)st.pop();
   st=st.filter((q,i)=>!i||q.s-st[i-1].s>3);
   let s=lo,v=0;
   function leg(to,v1){
    const n=Math.max(v||v1?1:2,Math.round((to-s)/6)),ds=(to-s)/n;if(to-s<.4){s=to;return}
    const u=new Float64Array(n+1),ac=ACC[mode];
    for(let i=0;i<=n;i++)u[i]=lim[Math.min(N,Math.round((s+i*ds)/D))];
    u[0]=Math.min(u[0],v);u[n]=Math.min(u[n],v1);
    for(let i=1;i<=n;i++)u[i]=Math.min(u[i],Math.sqrt(u[i-1]**2+2*ac*ds));
    for(let i=n-1;i>=0;i--)u[i]=Math.min(u[i],Math.sqrt(u[i+1]**2+2*ac*ds));
    for(let i=0;i<n;i++){const dt=2*ds/(u[i]+u[i+1]);put(dt,r,s+i*ds,u[i],(u[i+1]-u[i])/dt)}
    s=to;v=u[n]
   }
   if(sBeg==='off')v=V[mode];
   if(r===0&&(sBeg==='turn'))put(turn+near,r,s,0,0);
   st.forEach((q,i)=>{
    if(skip?.[r]?.includes(i)){leg(q.s,99);stops.push(q);q.t=t;q.dt=0;q.pass=true;return}
    leg(q.s,0);v=0;stops.push(q);q.t=t;
    q.dt=(quick?0:sv.runs[r].st[q.i][4]||0)+(q.id<0?DW.T-(/&/.test(q.name)?1.5:0):DW[mode]*(mode==='R'&&/Suburban|Jefferson|30th|Temple/.test(q.name)?1.35:mode==='T'?1.9:1))+(ring&&!i&&r===0?(quick?8:30)+near:0)+(r===1&&/30th/.test(q.name)?mid:0);
    put(q.dt,r,s,0,0,stops.length-1)
   });
   leg(hi,sEnd==='off'?V[mode]:0);if(sEnd!=='off')v=0;
   if(sEnd==='off')put(60+(two&&r===0?far:two?near:near+far),r,-1,0,0,-2);
   else if(sEnd==='turn'&&two)put(two&&r===0?turn+far:1+(skip?.end||0),r,s,0,0);
   else if(sEnd==='turn')put(1,r,s,0,0)
  });
  const trains=Math.max(1,Math.round(t/sv.head)),cycle=t;
  return {sv,id:sv.id,art,mode:sv.mode,half,pitch:PITCH[art],cars:sv.cars,runs,ring,two,stops,limits,cycle,head:sv.head,split:sv.runs[0].split,T:Float64Array.from(T),R:Uint8Array.from(R),S:Float64Array.from(S),W:Float32Array.from(W),A:Float32Array.from(A),Q:Int16Array.from(Q)}
 }
 /** The same trip with stops left out. Downtown it keeps the times of the plain one, so it takes nobody's track there: what it saves on the way it waits at the ends of the line. */
 function express(q,sv,pads,skip){
  const mid=(p,r)=>p.stops.find(s=>s.run===r&&/Suburban/.test(s.name)),far=pads[0]||0,near=pads[1]||0,m=pads[2]||0,x=plan(sv,[far,near,m],false,skip),A=mid(q,0),B=mid(q,1),a=mid(x,0),b=mid(x,1);if(!A||!B||q.ring||!q.two)return null;
  const over=(B.t-A.t)-(b.t-a.t),rest=q.cycle-x.cycle-over,off=sv.ends[1]==='off',y=plan(sv,[far+over,near+(off?rest:0),m],false,Object.assign([...skip],{end:off?0:rest}));
  y.shift=mid(q,0).t-mid(y,0).t;y.trains=q.trains;y.step=q.step;y.first=q.first;y.spec=q.spec;y.express=true;return y
 }
 /** The plan train k of a line runs, and when it set out. */
 const of=(q,k)=>q.express?.get(k)||q,left=(q,k)=>q.phase+(of(q,k).shift||0)+k*q.step;
 /** Where a train is t seconds into its round trip, or null off the map. */
 function state(q,t){
  t=((t%q.cycle)+q.cycle)%q.cycle;const i=find(q.T,t)+(t>=q.T[q.T.length-1]?1:0),k=Math.min(i,q.T.length-1);if(q.Q[k]===-2)return null;
  const u=t-q.T[k],o={r:q.R[k],s:q.S[k]+q.W[k]*u+q.A[k]*u*u/2,v:q.W[k]+q.A[k]*u,stop:q.Q[k]<0?null:q.stops[q.Q[k]],open:0,t};
  if(o.stop){const left=o.stop.dt-u;o.open=Math.min(1,Math.max(0,(u-.8)/1.5))*Math.min(1,Math.max(0,(left-.8)/1.5));o.left=left}
  return o
 }
 /** The time in the round trip at which a train passes s on run r, or stands at that stop with its doors open. */
 function when(q,r,s,stop){
  if(stop)return stop.t+2.4;
  for(let i=0;i<q.T.length-1;i++){
   if(q.R[i]!==r||q.Q[i]!==-1||!q.W[i]&&!q.A[i])continue;const dt=q.T[i+1]-q.T[i],w=q.W[i],a=q.A[i],d=s-q.S[i];if(d<-.01||d>w*dt+a*dt*dt/2+.01)continue;
   return q.T[i]+Math.min(dt,Math.max(0,Math.abs(a)<1e-4?d/w:(-w+Math.sqrt(Math.max(0,w*w+2*a*d)))/a))
  }
  const last=q.stops.filter(p=>p.run===r).at(-1);return last?last.t+2.4:0
 }
 /** When each piece of the trip ends. A piece is the way to a stop and the wait there; the last is what follows the last stop. */
 const pieces=q=>Float64Array.from([...q.stops.map(s=>s.t+s.dt),q.cycle]);
 return {plan,express,of,left,state,when,at,path,pieces,PITCH}
})();
if(typeof module!=='undefined')module.exports=RailPlan;
