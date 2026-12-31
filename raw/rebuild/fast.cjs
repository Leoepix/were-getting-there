/* The test timetable of ?trains=fast: a train every minute on every line.
   Many lines share tracks, so not every train can run its whole route. Each
   trip is cut into pieces (the way to a stop and the wait there) and a piece
   is left out where another train has the track. Writes map/fast.json:
   {every, period, lines:{service:[phase, round trip, [pieces run, per train]]}}.
     node raw/rebuild/fast.cjs
   With SUBURB=1 the lines past the city line are joined on and the answer goes
   to map/suburb/rail-fast.json, for every line.                             */
const fs=require('fs'),path=require('path'),z=require('zlib'),root=path.join(__dirname,'../..'),{car,depth}=require('./carspace.cjs');
const R=require(path.join(root,'js/rail-plan.js')),D=JSON.parse(z.inflateRawSync(fs.readFileSync(path.join(root,'map/rails.bin')))),SUB=!!process.env.SUBURB;
require(path.join(root,'js/station-fix.js')).apply(D,JSON.parse(fs.readFileSync(path.join(root,'map/station-fix.json'),'utf8')));
if(SUB){require(path.join(root,'js/suburb-rail.js')).join(D,JSON.parse(z.inflateRawSync(fs.readFileSync(path.join(root,'map/suburb/rails.bin')))))}
const EVERY=60,PERIOD=600,N=PERIOD/EVERY,G=2,PAD=1,CELL=30,NEVER=2400;
const mod=(a,b)=>((a%b)+b)%b;
// Every place a car of one train stands, G metres apart, and when: from the first car getting there to the last one leaving.
function samples(q,line){
 const ends=R.pieces(q),out=[],by=[];
 for(let k=0;k<q.T.length;k++){if(q.Q[k]===-2)continue;const t1=k+1<q.T.length?q.T[k+1]:q.cycle,dt=t1-q.T[k];let i=0;while(q.T[k]>=ends[i]-1e-6)i++;
  const s1=q.S[k]+q.W[k]*dt+q.A[k]*dt*dt/2,key=i*4+q.R[k];(by[key]??=[]).push([q.T[k],q.S[k]],[t1,s1])}
 by.forEach((K,key)=>{
  const i=key>>2,r=key&3,p=q.runs[r],reach=(q.cars-1)/2*q.pitch+G/2,a=K[0],b=K[K.length-1];
  const when=(s,late)=>{if(s<=a[1])return a[0];if(s>=b[1])return b[0];let k=0;while(K[k+1][1]<s)k++;const f=(s-K[k][1])/Math.max(.01,K[k+1][1]-K[k][1]);return K[k][0]+(K[k+1][0]-K[k][0])*f};
  for(let g=Math.ceil((a[1]-reach)/G);g*G<=b[1]+reach;g++){
   const s=g*G,c=car(q,r,s);c.a=when(s-reach-1)-PAD;c.b=when(s+reach+1,true)+PAD;c.i=i;c.line=line;out.push(c)}
 });return out
}
const Q=D.services.map(sv=>R.plan(sv,[0,0],true)),S=Q.map(samples),M=Q.map(q=>q.stops.length+1);
// clash[line A][piece] = [[line B, piece, seconds B may not start after A]]
const H=new Map();for(const l of S)for(const p of l){const k=Math.floor(p.x/CELL)*100003+Math.floor(p.z/CELL);H.has(k)?H.get(k).push(p):H.set(k,[p])}
const T=new Map();
for(const l of S)for(const p of l)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of H.get((Math.floor(p.x/CELL)+i)*100003+Math.floor(p.z/CELL)+j)||[]){
 if(o.line<p.line||Q[o.line].mode!==Q[p.line].mode||depth(p,o,G/2)<=0)continue;
 const lo=Math.ceil(p.a-o.b),hi=Math.floor(p.b-o.a),id=p.line+','+p.i+','+o.line+','+o.i;if(hi<lo)continue;
 let b=T.get(id);if(!b)T.set(id,b=new Uint8Array(PERIOD));
 for(let d=lo;d<=hi;d++)if(!(p.line===o.line&&d===0))b[mod(d,PERIOD)]=1}
const C=M.map(n=>Array.from({length:n},()=>[]));
for(const [id,b] of T){const [a,i,c,j]=id.split(',').map(Number);C[a][i].push([c,j,b,1]);if(a!==c||i!==j)C[c][j].push([a,i,b,-1])}
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function build(ph,order){
 const on=M.map(n=>Array.from({length:N},()=>new Uint8Array(n)));
 for(const [a,k] of order){const ta=ph[a]+k*EVERY;
  for(let i=0;i<M[a];i++){let ok=true;
   test:for(const [c,j,b,w] of C[a][i])for(let m=0;m<N;m++)if(on[c][m][j]&&b[mod(w*(ph[c]+m*EVERY-ta),PERIOD)]){ok=false;break test}
   if(ok)on[a][k][i]=1}}
 return on}
// The longest wait at every platform: any line that stops there going the same way.
const PL=new Map();Q.forEach((q,a)=>q.stops.forEach((s,i)=>{const p=q.runs[s.run],A=R.at(p,Math.max(0,s.s-20)),B=R.at(p,Math.min(p.L,s.s+20)),k=(s.id<0?q.id+' '+s.name:s.id+' '+s.name)+' '+((B[0]-A[0])*.37-(B[2]-A[2])>0?'north':'south');PL.has(k)?PL.get(k).push([a,i]):PL.set(k,[[a,i]])}));
function waits(on,ph){const w=[];for(const [k,l] of PL){const t=[];for(const [a,i] of l)for(let m=0;m<N;m++)if(on[a][m][i])t.push(mod(ph[a]+m*EVERY+Q[a].stops[i].t,PERIOD));t.sort((x,y)=>x-y);w.push([k,t.length?Math.max(...t.map((v,j)=>j?v-t[j-1]:v+PERIOD-t[t.length-1])):Infinity])}return w}
const cost=w=>w.reduce((s,[,v])=>s+(v>PERIOD?NEVER:Math.max(0,v-EVERY)),0);
let best=null;
const orders=()=>{const o=[],r=rnd()<.5,m=Math.floor(rnd()*Q.length);for(let k=0;k<N;k++)for(let a=0;a<Q.length;a++)o.push([(a*(r?1:5)+k*m)%Q.length,k]);return o};
function look(ph,order){
 const on=build(ph,order),w=waits(on,ph),v=cost(w);
 if(!best||v<=best.cost)best={cost:v,on,ph,order,w}
}
const TRIES=+(process.env.TRIES||4000);
for(let go=0;go<TRIES;go++){
 if(go<TRIES*.1){look(Q.map(()=>Math.floor(rnd()*EVERY)),orders());continue}
 // Better the best one a little: another departure for one line, or two trains swapped in rank.
 const ph=[...best.ph],order=[...best.order];if(rnd()<.4)ph[Math.floor(rnd()*Q.length)]=Math.floor(rnd()*EVERY);
 else for(let n=1+Math.floor(rnd()*6);n--;){const x=Math.floor(rnd()*order.length),[v]=order.splice(x,1);order.splice(Math.floor(rnd()*order.length),0,v)}
 look(ph,order)
}
// Then platform by platform: let one train call there, take out the pieces in its way, and fill what that frees.
{const {ph,on}=best,at=(a,k)=>ph[a]+k*EVERY,foes=(a,k,i)=>{const o=[];for(const [c,j,b,w] of C[a][i])for(let m=0;m<N;m++)if(on[c][m][j]&&!(c===a&&j===i&&m===k)&&b[mod(w*(at(c,m)-at(a,k)),PERIOD)])o.push([c,m,j]);return o};
 for(let round=0,won=true;won&&round<20;round++){won=false;
  for(const [key,long] of best.w)if(long>120)for(const [a,i] of PL.get(key))for(let k=0;k<N;k++){
   if(on[a][k][i])continue;const out=foes(a,k,i),put=[[a,k,i]];for(const [c,m,j] of out)on[c][m][j]=0;on[a][k][i]=1;
   for(const [c,m,j] of out)for(const [e,l] of C[c][j])for(let n=0;n<N;n++)if(!on[e][n][l]&&!foes(e,n,l).length){on[e][n][l]=1;put.push([e,n,l])}
   const w=waits(on,ph),v=cost(w);if(v<best.cost){best.cost=v;best.w=w;won=true}else{for(const [c,m,j] of put)on[c][m][j]=0;for(const [c,m,j] of out)on[c][m][j]=1}
  }}}
{const n=(a,b)=>best.w.filter(v=>v[1]>a&&v[1]<=b).length;console.log('longest wait at',best.w.length,'platforms: 1 min',n(0,60),'2 min',n(60,120),'5 min',n(120,300),'10 min',n(300,600),'never',n(600,1/0))}
if(process.env.LIST)for(const [k,v] of best.w)if(v>120)console.log(v,k);
fs.writeFileSync(path.join(root,SUB?'map/suburb/rail-fast.json':'map/fast.json'),JSON.stringify({every:EVERY,period:PERIOD,lines:Object.fromEntries(Q.map((q,a)=>[q.id,[best.ph[a],Math.round(q.cycle*100)/100,best.on[a].map(m=>m.join(''))]]))}));
