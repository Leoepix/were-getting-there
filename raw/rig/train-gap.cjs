/* Do two trains ever stand in the same place? Runs both timetables without a
   browser and compares every car with every other, a second at a time.
     node raw/rig/train-gap.cjs          the real timetable
     SUBURB=1 joins the lines past the city line on first.
     SUBURB=1 EXPRESS=1 adds the express trains of js/express-city.js. FROM=0 and
     SPAN=2400 pick the seconds: their pattern repeats only after 10,800.
     node raw/rig/train-gap.cjs fast     the test timetable of ?trains=fast  */
const fs=require('fs'),path=require('path'),z=require('zlib'),root=path.join(__dirname,'../..'),{car,depth}=require(path.join(root,'raw/rebuild/carspace.cjs'));
const R=require(path.join(root,'js/rail-plan.js')),D=JSON.parse(z.inflateRawSync(fs.readFileSync(path.join(root,'map/rails.bin')))),read=f=>JSON.parse(fs.readFileSync(path.join(root,'map',f))),SUB=!!process.env.SUBURB;
require(path.join(root,'js/station-fix.js')).apply(D,JSON.parse(fs.readFileSync(path.join(root,'map/station-fix.json'),'utf8')));
if(SUB){require(path.join(root,'js/suburb-rail.js')).join(D,JSON.parse(z.inflateRawSync(fs.readFileSync(path.join(root,'map/suburb/rails.bin')))))}
const FAST=process.argv[2]==='fast',ph={...read('phases.json'),...SUB?read('suburb/rail-phases.json'):{}},F=FAST&&read(SUB?'suburb/rail-fast.json':'fast.json'),SPAN=FAST?F.period:+process.env.SPAN||2400,FROM=+process.env.FROM||0,CITY=process.env.EXPRESS?new Function(fs.readFileSync(path.join(root,'js/express-city.js'),'utf8')+';return EXPRESS_CITY')():{};
const Q=D.services.map(sv=>{
 if(FAST){const f=F.lines[sv.id],q=R.plan(sv,[0,0],true);return Object.assign(q,{phase:f[0],on:f[2],ends:R.pieces(q)})}
 const [p=0,far=0,near=0,mid=0]=ph[sv.id]||[],q=R.plan(sv,[far,near,mid]);q.phase=p;q.trains=Math.max(1,Math.round(q.cycle/q.head));q.step=q.cycle/q.trains;
 // as js/trains.js deals them out
 if(CITY[sv.id]){const v=['out','in'].map(w=>CITY[sv.id][w]&&R.express(q,sv,[far,near,mid],CITY[sv.id][w]));q.express=new Map();for(let k=0;k<q.trains;k++){const x=v[k%4===1?0:k%4===3?1:2];if(x)q.express.set(k,x)}}
 return q});
function* trains(q,t){
 if(!FAST){for(let k=0;k<q.trains;k++){const o=R.state(R.of(q,k),t-R.left(q,k));if(o)yield[k,o]}return}
 for(let j=0;j<q.on.length;j++)for(let u=(((t-q.phase-j*F.every)%F.period)+F.period)%F.period,g=0;u<q.cycle;u+=F.period,g++){
  let i=0;while(i<q.ends.length-1&&q.ends[i]<=u)i++;if(q.on[j][i]==='1'){const o=R.state(q,u);if(o)yield[j+'/'+g,o]}}
}
const spots=[];
for(let t=FROM;t<FROM+SPAN;t++){
 const cells=new Map(),C=[];for(const q of Q)for(const [k,o] of trains(q,t))for(let i=0;i<q.cars;i++){const c=car(q,o.r,o.s+((q.cars-1)/2-i)*q.pitch);c.t=q.id+':'+k;C.push(c);const g=Math.floor(c.x/32)+','+Math.floor(c.z/32);cells.has(g)?cells.get(g).push(c):cells.set(g,[c])}
 for(const a of C)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const b of cells.get((Math.floor(a.x/32)+i)+','+(Math.floor(a.z/32)+j))||[]){
  if(a.t>=b.t)continue;const d=depth(a,b);if(d<=.05)continue;
  let s=spots.find(s=>Math.hypot(s.x-a.x,s.z-a.z)<120&&s.square===Math.abs(a.u*b.u+a.v*b.v)<.95);if(!s)spots.push(s={x:a.x,y:a.y,z:a.z,square:Math.abs(a.u*b.u+a.v*b.v)<.95,d:0,when:new Set(),lines:new Set()});
  s.when.add(t);s.lines.add([a.id,b.id].sort().join(' and '));if(d>s.d)Object.assign(s,{d,x:a.x,y:a.y,z:a.z,at:t})}
}
for(const s of spots.sort((a,b)=>b.d-a.d))console.log(Math.round(s.x),s.y.toFixed(1),Math.round(s.z),s.d.toFixed(2)+' m',s.when.size,'s of',SPAN,'at clock',s.at,[...s.lines].join(', '));
console.log(spots.length,'places where trains overlap')
