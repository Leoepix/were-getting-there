/* How well does every street bridge end meet its street, in the game itself?
     python3 raw/rebuild/bridges.py --ends ENDS.json
     node raw/rebuild/bridgeends.cjs ENDS.json OUT.json [PORT] [all] [FROM TO]
   Without `all` only the ends that approach.py left alone. Walks five lines
   across each end, 6 m on the deck to 12 m past it, with the game's own movement:
   step   largest change of height in 20 cm
   poke   how far the land stands up through the deck
   stuck  lines that a wall, a building or a ledge stops
   Sorted worst first. A turn right behind the bridge counts as stuck too, so
   look at a picture. Needs a server; about 3 s an end. */
const {chromium}=require('playwright'),fs=require('fs');
const [,,file,out,port=8172,...more]=process.argv,all=more.includes('all'),[from=0,to=1e9]=more.filter(v=>!isNaN(v)).map(Number);
const list=JSON.parse(fs.readFileSync(file)).filter(e=>all||e[0]).slice(from,to);
const measure=async([why,x,z,h,dx,dz,g,lo,hi])=>{
 await Geography.near(x,z);await Rebuild.eye([x,h+60,z],[x,h,z-1]);
 const P=Game.P,r={step:0,poke:0,stuck:0,at:null};
 for(let i=0;i<5;i++){
  const o=-lo*.75+(lo+hi)*.75*i/4,at=s=>[x+dx*s-dz*o,z+dz*s+dx*o];
  for(let s=-6;s<=-.5;s+=.5){const [u,v]=at(s),y=h+g*s,d=HighwayPhase.floor(u,v,y,.5),l=Rebuild.sample(u,v);if(d!=null&&l!=null&&l<d+3)r.poke=Math.max(r.poke,l-d)}
  Metro.reset();Stations.reset();Trains.reset();
  const [u,v]=at(-6);Object.assign(P,{x:u,z:v,y:HighwayPhase.floor(u,v,h-6*g,.8)??Rebuild.sample(u,v)});
  for(let s=-6;s<12;s+=.2){
   const y=P.y;if(!Rebuild.move(dx*.2,dz*.2)){r.stuck++;r.at??=[+P.x.toFixed(1),+P.y.toFixed(1),+P.z.toFixed(1)];break}
   if(Math.abs(P.y-y)>r.step){r.step=Math.abs(P.y-y);if(r.step>.2)r.at=[+P.x.toFixed(1),+P.y.toFixed(1),+P.z.toFixed(1)]}
  }
 }
 return r
};
module.exports={measure};
if(require.main===module)(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:320,height:200}});
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.goto(`http://127.0.0.1:${port}/`);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:150000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
 const R=[],score=r=>r.step+r.poke+.5*r.stuck/5;
 for(const e of list){const r=await p.evaluate(measure,e);R.push({why:e[0],x:e[1],z:e[2],...r});fs.writeFileSync(out,'['+R.sort((a,b)=>score(b)-score(a)).map(v=>JSON.stringify(v)).join(',\n')+']')}
 for(const r of R.slice(0,40))console.log((r.x+','+r.z).padEnd(20),'step',r.step.toFixed(2),'poke',r.poke.toFixed(2),'stuck',r.stuck+'/5',r.why,r.at||'');
 await b.close()
})().catch(e=>{console.log(e.message);process.exit(1)});
