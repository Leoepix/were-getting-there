// Walks from bridges down their approaches, both ways, through the game's own
// movement code, and reports decks that end in the air. Serve on 8172 first:
//   node raw/rig/ramps.cjs [step=40]     (every step-th bridge joint)
//   NEAR='x,z,r ...' keeps to the joints within r metres of a place.
const {chromium}=require('playwright'),zlib=require('zlib'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../..'),read=f=>JSON.parse(zlib.inflateRawSync(fs.readFileSync(path.join(root,'map',f+'.bin'))));
const nodes=new Map(),key=p=>p[0]+','+p[2];
for(const n of JSON.parse(fs.readFileSync(path.join(root,'map/transit/index.json'))))for(const t of Object.values(read('transit/'+n)))for(const s of t.way)if(s[3])
 for(const i of [0,1]){const k=key(s[i]);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push([s,i])}
const held=p=>p[0]>-1760&&p[0]<896&&p[2]>-1290&&p[2]<(p[0]<-1000?200:-420); // fitted by hand, see corridor.cjs and station-link.cjs
const near=(process.env.NEAR||'').split(' ').filter(Boolean).map(q=>q.split(',').map(Number));
const starts=[...nodes.values()].filter(v=>v.length===2&&v.some(([s])=>s[7]==='fill')&&v.some(([s])=>!s[7])&&!held(v[0][0][v[0][1]])&&(!near.length||near.some(q=>Math.hypot(v[0][0][v[0][1]][0]-q[0],v[0][0][v[0][1]][2]-q[1])<q[2])));
const step=+process.argv[2]||40,walks=[];
for(let i=0;i<starts.length;i+=step){
 // 60 m of road each way from the joint.
 const arm=([s,e])=>{const out=[];let L=0;while(L<60){const a=s[e],b=s[1-e];L+=Math.hypot(a[0]-b[0],a[2]-b[2]);out.push(b);const v=nodes.get(key(b));if(v.length!==2)break;[s,e]=v.find(q=>q[0]!==s)}return out};
 const [a,b]=starts[i].map(arm);walks.push([...a.reverse(),starts[i][0][0][starts[i][0][1]],...b])
}
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const lanes=4,bad=[];
 await Promise.all([...Array(lanes).keys()].map(async n=>{
  const p=await b.newPage({viewport:{width:320,height:200}});
  p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
  await p.goto('http://127.0.0.1:8172/');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:60000});
  await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
  for(let i=n;i<walks.length;i+=lanes)for(const w of [walks[i],[...walks[i]].reverse()]){
   const r=await p.evaluate(async w=>{
    await Rebuild.start(-1,['ramp',w[0][0],w[0][2],0,0,w[0][1]+.075]);const P=Game.P;
    for(const [x,y,z] of w.slice(1)){
     if(!Survey.at(x,z))return; // the city limit, where walking stops
     const dx=x-P.x,dz=z-P.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));
     for(let k=0;k<n;k++)if(!Rebuild.move(dx/n,dz/n))return [P.x,P.y,P.z,'stuck'];
     if(Math.abs(P.y-y-.075)>.6)return [P.x,P.y,P.z,'left the road at '+y]
    }
   },w);
   if(r)bad.push(r)
  }
 }));
 await b.close();console.log(walks.length*2,'walks of',starts.length,'joints;',bad.length,'failed');bad.forEach(r=>console.log(...r.map(v=>typeof v==='number'?+v.toFixed(2):v)));
 if(bad.length)process.exitCode=1
})()
