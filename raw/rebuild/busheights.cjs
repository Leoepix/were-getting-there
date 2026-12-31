/* How high is the road under every point of every bus route? Reads the finished
   city in the game, because only that knows all the decks, cuts and fixes.
     node raw/rebuild/busheights.cjs OUT.json [PORT] [PART PARTS]
   Each point gets every height a bus could stand on there; busheights.py picks. */
const {chromium}=require('playwright'),fs=require('fs'),zlib=require('zlib'),path=require('path');
const [,,out,port=8172,part=0,parts=1]=process.argv,D=JSON.parse(zlib.inflateRawSync(fs.readFileSync(path.join(__dirname,'../../map/buses.bin'))));
const cells=new Map();let x=0,z=0;D.x.forEach((d,i)=>{x+=d;z+=D.z[i];const k=Math.floor(x/5120)+','+Math.floor(z/5120);(cells.get(k)||cells.set(k,[]).get(k)).push([i,x/10,z/10])});
const look=async(pts)=>{
 const xs=pts.map(p=>p[1]),zs=pts.map(p=>p[2]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
 await Rebuild.eye([x,60,z],[x,0,z-1]);const R=[];
 for(const [i,x,z] of pts){
  const g=Rebuild.sample(x,z)??Outer.height(x,z),c=[];const add=(h,d)=>{if(h!=null&&!c.some(q=>Math.abs(q[0]-h)<.25))c.push([Math.round(h*100)/100,d])};
  const wet=g==null||g<.6;
  for(const y of [-8,(g??0)+.1,(g??0)+7,(g??0)+13,90]){add(HighwayPhase.floor(x,z,y,120),1)}
  for(let h=(g??0)-.4;h<(g??0)+24;h+=.8){add(West.floor(x,z,h),1);add(East.floor(x,z,h),1)}
  add(Rebuild.sample(x,z,1),1);if(!wet||!c.length)add(g,0);R.push([i,c])
 }
 return R
};
(async()=>{
 let keys=[...cells.keys()].sort((a,b)=>{const p=a.split(',').map(Number),q=b.split(',').map(Number);return p[0]-q[0]||(p[0]&1?q[1]-p[1]:p[1]-q[1])});
 const n=Math.ceil(keys.length/parts);keys=keys.slice(part*n,part*n+n);
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),t0=Date.now(),all=[];let p,k=0;
 const fresh=async()=>{if(p)await p.close();p=await b.newPage({viewport:{width:160,height:100}});await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.goto(`http://127.0.0.1:${port}/?noparks&nostreet&nobikes`);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:150000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0})};
 for(const q of keys){
  if(k++%25===0)await fresh();
  try{all.push(...await p.evaluate(look,cells.get(q)))}catch(e){console.log('failed',q,e.message.slice(0,90));await fresh()}
  if(k%25===0){fs.writeFileSync(out,JSON.stringify(all));console.log(k+'/'+keys.length,((Date.now()-t0)/1000).toFixed(0)+' s')}
 }
 fs.writeFileSync(out,JSON.stringify(all));console.log('done',all.length,((Date.now()-t0)/1000).toFixed(0)+' s');await b.close()
})().catch(e=>{console.log(e.message);process.exit(1)});
