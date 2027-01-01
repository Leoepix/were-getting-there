/* Pick departure times and waits at the ends of each line so that no two
   trains want the same piece of track at once. Writes map/phases.json:
   {service:[phase, wait at the far end, wait at the start, wait at 30th Street
   on the way back, extra at every stop]} in seconds.
     node raw/rebuild/phases.cjs
   With SUBURB=1 the lines past the city line are joined on first, the lines
   they do not touch keep the times they have, and the answer goes to
   map/suburb/rail-phases.json instead.                                     */
const fs=require('fs'),path=require('path'),z=require('zlib'),root=path.join(__dirname,'../..');
const R=require(path.join(root,'js/rail-plan.js')),read=f=>JSON.parse(z.inflateRawSync(fs.readFileSync(path.join(root,f)))),D=read('map/rails.bin'),SUB=!!process.env.SUBURB;
const KEEP=SUB?JSON.parse(fs.readFileSync(path.join(root,'map/phases.json'))):{};
require(path.join(root,'js/station-fix.js')).apply(D,JSON.parse(fs.readFileSync(path.join(root,'map/station-fix.json'),'utf8')));
const was=SUB?Object.fromEntries(D.services.map(s=>[s.id,JSON.stringify(s)])):{};
if(SUB)require(path.join(root,'js/suburb-rail.js')).join(D,read('map/suburb/rails.bin'));
const fixed=sv=>SUB&&was[sv.id]===JSON.stringify(sv)&&KEEP[sv.id];
const G=16;                      // spacing of the sampled track, m
// When does the middle of the train reach s on run r (first and last time there)?
function times(q){
 const at=q.runs.map(()=>[]);for(let k=0;k<q.T.length;k++)if(q.Q[k]!==-2)at[q.R[k]].push(k);
 return (r,s,late)=>{const K=at[r];let a=0,b=K.length-1;while(a<b){const m=(a+b+(late?1:0))>>1;if(late?q.S[K[m]]<=s:q.S[K[m]]<s){if(late)a=m;else a=m+1}else{if(late)b=m-1;else b=m}}
  if(late){const k=K[a],n=K[a+1];if(n===undefined)return q.T[k+1]??q.cycle;const f=(s-q.S[k])/Math.max(.01,q.S[n]-q.S[k]);return q.T[k]+(q.T[n]-q.T[k])*Math.min(1,Math.max(0,f))}
  const k=K[a],n=K[a-1];if(n===undefined||q.S[k]<s)return q.T[k];const f=(s-q.S[n])/Math.max(.01,q.S[k]-q.S[n]);return q.T[n]+(q.T[k]-q.T[n])*f}
}
function samples(q){
 const when=times(q),out=[];
 q.runs.forEach((p,r)=>{for(let s=G/2;s<p.L;s+=G){const [x,y,w]=R.at(p,s),[u,,v]=R.at(p,s+.5),pad=(q.mode==='T'?8:12);
  const a=when(r,s-q.half-2,true),b=when(r,s+q.half+2,false);out.push({x,y,z:w,a:a-pad,b:b+pad,r,s,tx:(u-x)*2,tz:(v-w)*2})}});return out
}
const key=(x,z)=>Math.floor(x/8)*100003+Math.floor(z/8);
function hash(S){const m=new Map();for(const q of S)for(const [dx,dz] of [[0,0]]){const k=key(q.x+dx,q.z+dz);if(!m.has(k))m.set(k,[]);m.get(k).push(q)}return m}
function* pairs(A,H){for(const p of A)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of H.get(key(p.x+i*8,p.z+j*8))||[]){
 if(Math.abs(p.y-q.y)>2.2)continue;const dx=q.x-p.x,dz=q.z-p.z;const c=Math.abs(p.tx*q.tx+p.tz*q.tz);
 // On one track, or where two tracks cross.
 if(c>.97?Math.abs(dx*p.tx+dz*p.tz)<=G/2+.2&&Math.abs(dx*p.tz-dz*p.tx)<1.25:Math.hypot(dx,dz)<7)yield[p,q]}}
// Forbidden differences phase(B)-phase(A), as time is t = clock - phase.
function forbid(A,B,h,same){const bad=new Uint16Array(h);
 for(const [p,q] of pairs(A,B)){if(same&&p.r===q.r&&Math.abs(p.s-q.s)<80)continue;const lo=Math.ceil(p.a-q.b),hi=Math.floor(p.b-q.a);if(hi-lo>=h){bad.fill(999);continue}for(let d=lo;d<=hi;d++)if(!same||d%same)bad[((d%h)+h)%h]++}
 return bad}
const Q=[],pads={};
// Lines that don't come out even: a little more at every stop, or the next train pulls in while one still waits at the end of the line. Found with raw/rig/train-gap.cjs.
const MORE={T2:1.5,D1:2,D2:2,CYN:10,'MED-WTR':-.2};
for(const sv of D.services){
 let best=null;const two=sv.runs.length>1,old=fixed(sv),more=MORE[sv.id]||0;
 if(old){const q=R.plan(sv,old.slice(1)),S=samples(q);Q.push({c:0,pad:old.slice(1),q,S,H:hash(S),old:old[0]});continue}
 const base=R.plan(sv,[0,0,0,more]).cycle,trains=Math.ceil((base-18)/sv.head),slack=trains*sv.head-base;
 // A long wait at one end of the Fox Chase line would hold its single track, so part of it is spent at 30th Street.
 // Shared single track in both directions: the wait at the far end decides where trains meet.
 for(const mid of sv.id==='CHW-FOX'?[0,120,180]:[0])for(let extra=0;extra<(SUB?3:2)&&!(best&&best.c===0);extra++)for(const step of two?[15,3]:[1e9])for(let f=0;f<=Math.max(0,slack-mid+extra*sv.head)&&!(best&&best.c===0);f+=step){
  const pad=[Math.min(f,slack-mid+extra*sv.head),0];pad[1]=slack-mid+extra*sv.head-pad[0];if(mid||more)pad[2]=mid;if(more)pad[3]=more;if(!two){pad[1]=pad[0]+pad[1];pad[0]=0}
  const q=R.plan(sv,pad),S=samples(q),c=two||sv.id==='B3'||SUB&&sv.ends[0]!=='ring'?forbid(S,hash(S),sv.head,Math.round(q.cycle))[0]:0;
  if(!best||c<best.c)best={c,pad,q,S};if(c===0)break
 }
 console.log(sv.id,'trains',best.q.cycle/sv.head,'waits',best.pad.map(Math.round).join('/'),'meets itself',best.c);pads[sv.id]=best.pad;best.H=hash(best.S);Q.push(best)
}
const n=Q.length,F=[];
for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=Q[i].q,b=Q[j].q;if((a.mode==='T')!==(b.mode==='T')||(a.mode==='R')!==(b.mode==='R'))continue;const h=Math.min(a.head,b.head);if(Math.max(a.head,b.head)%h)continue;const f=forbid(Q[i].S,Q[j].H,h);if(f.some(v=>v))F.push([i,j,h,f])}
for(const [i,j,h,f] of F)console.log(Q[i].q.id,Q[j].q.id,'free',f.reduce((a,v)=>a+!v,0),'of',h);
const step=5,ph=new Array(n).fill(0),cost=(i,p,P=ph)=>{let c=0;for(const [a,b,h,f] of F)if(a===i)c+=Math.min(200,f[(((P[b]-p)%h)+h)%h]);else if(b===i)c+=Math.min(200,f[(((p-P[a])%h)+h)%h]);return c};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;let win=null;
for(let go=0;go<260&&!(win&&win.c===0);go++){
 for(let i=0;i<n;i++)ph[i]=Q[i].old??Math.floor(rnd()*Q[i].q.head/step)*step;
 for(let it=0;it<14;it++){let moved=false;const order=[...ph.keys()].sort(()=>rnd()-.5);for(const i of order){if(Q[i].old!==undefined)continue;let b=cost(i,ph[i]);if(!b)continue;const o=Math.floor(rnd()*1e3);for(let k=0;k<Q[i].q.head/step;k++){const p=((k+o)*step)%Q[i].q.head,c=cost(i,p);if(c<b){b=c;ph[i]=p;moved=true}}}if(!moved)break}
 const c=ph.reduce((a,p,i)=>a+cost(i,p),0)/2;if(!win||c<win.c){win={c,ph:[...ph]};console.log('try',go,'clashes',c)}
}
for(const [a,b,h,f] of F){const v=f[(((win.ph[b]-win.ph[a])%h)+h)%h];if(v)console.log('CLASH',Q[a].q.id,Q[b].q.id,v,'track pieces')}
fs.writeFileSync(path.join(root,SUB?'map/suburb/rail-phases.json':'map/phases.json'),JSON.stringify(Object.fromEntries(Q.map((q,i)=>[q.q.id,[win.ph[i],...q.pad.map(v=>Math.round(v*1e3)/1e3)]]).filter((_,i)=>Q[i].old===undefined))));
