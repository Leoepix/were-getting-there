// node camden.cjs OUT.json [PORT]: what raw/rebuild/suburb/camden.py works from.
// Reads the ribbons and ground past the Ben Franklin Bridge as map/suburb has
// them, so ?plainhighways keeps map/highway out.
const {chromium}=require('playwright');const [,,out,port='8172']=process.argv;
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});const p=await b.newPage(),W=[],H={};
for(const x of [2820,3750]){
 await p.goto(`http://127.0.0.1:${port}/?plainhighways&cam=${x},60,${x<3000?0:400},0,-.8`);await p.waitForFunction(()=>typeof Rebuild!=='undefined'&&Rebuild.mode()==='freecam',null,{timeout:150000});await p.waitForTimeout(9000);
 const r=await p.evaluate(far=>{const W=[],H={};for(let i=far?26:19;i<(far?33:26);i++)for(let j=-2;j<6;j++){const id=i*4096+j,t=Survey.data.tiles[id];if(!t?.h)continue;H[id]=Array.from(t.h);if(far)for(const w of t.transit?.way||[])W.push([id,w])}return{W,H}},x>3000);
 W.push(...r.W);Object.assign(H,r.H)}
const T=await p.evaluate(()=>{const o=[];for(const q of Trains.plans)if(/PATCO/.test(q.id))for(let r=0;r<q.runs.length;r++)for(let s=0;s<q.runs[r].L;s+=2){const c=Trains.pose(q,{r,s},0);if(c.x>2440&&c.x<3720&&c.z>-100&&c.z<340)o.push([c.x,c.y,c.z].map(v=>+v.toFixed(2)))}return o});
require('fs').writeFileSync(out,JSON.stringify({W,H,T}));console.log(W.length,'ribbons',Object.keys(H).length,'tiles');await b.close()})()
