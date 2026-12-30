/* Checks of the joined railways, city and suburbs, without a browser:
   every run continuous, joints, grades, stops in order and trains' ends.
     node raw/rebuild/suburb/railcheck.cjs [-v]                             */
const fs=require('fs'),path=require('path'),z=require('zlib'),root=path.join(__dirname,'../../..'),V=process.argv.includes('-v');
const read=f=>JSON.parse(z.inflateRawSync(fs.readFileSync(path.join(root,f)))),R=require(path.join(root,'js/rail-plan.js')),J=require(path.join(root,'js/suburb-rail.js'));
const old=read('map/rails.bin'),D=J.join(read('map/rails.bin'),read('map/suburb/rails.bin')),was=Object.fromEntries(old.services.map(s=>[s.id,s]));
const changed=s=>!was[s.id]||JSON.stringify(was[s.id])!==JSON.stringify(s);
// Track pieces by 8 m cell, to see that trains always have rails under them.
const cell=new Map(),key=(x,z)=>Math.floor(x/8)+'_'+Math.floor(z/8);
for(const [m,k,d] of D.tracks){let x=0,y=0,w=0,p=null;for(let i=0;i<d.length;i+=3){x+=d[i];y+=d[i+1];w+=d[i+2];const q=[x/100,y/100,w/100];if(p){const l=Math.hypot(q[0]-p[0],q[2]-p[2]),n=Math.ceil(l/6)||1;for(let j=0;j<=n;j++){const c=key(p[0]+(q[0]-p[0])*j/n,p[2]+(q[2]-p[2])*j/n);if(!cell.has(c))cell.set(c,new Set());cell.get(c).add([p,q,m])}}p=q}}
const rail=(x,y,w)=>{let b=null,e=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [p,q] of cell.get(key(x+i*8,w+j*8))||[]){const u=q[0]-p[0],v=q[2]-p[2],l=u*u+v*v||1,t=Math.max(0,Math.min(1,((x-p[0])*u+(w-p[2])*v)/l)),d=Math.hypot(p[0]+u*t-x,p[2]+v*t-w),h=p[1]+(q[1]-p[1])*t-y;if(d+Math.abs(h)*.5<e){e=d+Math.abs(h)*.5;b=[d,h]}}return b};
let bad=0;const fail=(...a)=>{bad++;console.log('  FAULT',...a)};
for(const s of D.services){
 if(!changed(s))continue;console.log(s.id,JSON.stringify(s.ends),s.to.join(' / '),'every',s.head,'s, round trip',Math.round(R.plan(s).cycle/60),'min');
 s.runs.forEach((r,k)=>{
  const p=R.path(r.p);let gap=0,step=0,grade=0,turn=0,where='',off=0,far=0,high=0,no=0;
  for(let i=1;i<p.n;i++){const l=p.S[i]-p.S[i-1],h=p.Y[i]-p.Y[i-1];if(l>gap)gap=l;if(l<.3)step=Math.max(step,Math.abs(h));
   if(i>1){const a=Math.atan2(p.X[i]-p.X[i-1],p.Z[i]-p.Z[i-1]),b=Math.atan2(p.X[i-1]-p.X[i-2],p.Z[i-1]-p.Z[i-2]),t=Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*57.3;if(t>turn&&l>.5&&p.S[i-1]-p.S[i-2]>.5){turn=t;where=[p.X[i],p.Z[i]].map(Math.round)}}}
  const a=[0,0,0],b=[0,0,0];let gw='';for(let q=0;q+20<p.L;q+=5){R.at(p,q,a);R.at(p,q+20,b);const g=Math.abs(a[1]-b[1])/20;if(g>grade){grade=g;gw=[a[0],a[2]].map(Math.round)}}
  let miss='';for(let q=2;q<p.L;q+=5){R.at(p,q,a);const t=rail(a[0],a[1],a[2]);if(!t||t[0]>1||Math.abs(t[1])>.35){no++;if(!miss||V)miss+=' '+[a[0],a[2]].map(Math.round)+(t?':'+t.map(v=>v.toFixed(1)):':-')}}
  const order=r.st.every((q,i)=>!i||q[1]>=r.st[i-1][1]);
  console.log('  run',k,(p.L/1000).toFixed(2),'km',r.st.length,'stops, longest piece',gap.toFixed(1),'sharpest',turn.toFixed(1)+'° '+where,'grade',(grade*100).toFixed(2)+'% '+gw,'without rails',no,miss);
  if(V)console.log('   ',r.st.map(q=>q[0]+(q[2]<0?'*':'')).join(', '));
  if(!order)fail('stops out of order');if(r.st.some(q=>q[1]<0||q[1]>p.L+.1))fail('stop off the run');if(s.ends[0]==='ring'){const d=Math.hypot(p.X[0]-p.X[p.n-1],p.Z[0]-p.Z[p.n-1]);if(d>1)fail('ring open by',d.toFixed(1))}
  if(turn>40)fail('kink',turn.toFixed(0),where);if(gap>100)fail('long piece',gap);
  for(const q of r.st)if(q[2]>=0){R.at(p,q[1],a);const S=D.stations[q[2]],d=Math.min(...S.P.flatMap(v=>v.c).map(c=>Math.hypot(c[0]-a[0],c[1]-a[2])));if(!(d<14))fail('no platform at',q[0],d.toFixed(1))}
 });
 if(s.runs.length===2){const[a,b]=s.runs.map(r=>R.path(r.p)),d=(p,i,q,j)=>Math.hypot(p.X[i]-q.X[j],p.Z[i]-q.Z[j]);console.log('  from end to start',d(a,a.n-1,b,0).toFixed(1),d(b,b.n-1,a,0).toFixed(1));if(s.ends[0]==='turn'&&d(a,a.n-1,b,0)>2||s.ends[1]==='turn'&&d(b,b.n-1,a,0)>2)fail('turn does not close')}
}
console.log(bad,'faults');process.exitCode=bad?1:0;
