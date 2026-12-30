// node raw/rig/architecture.cjs http://localhost:8152/
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const sites=[
  ['south',39.927,-75.164],['west',39.954,-75.216],['north',39.98165,-75.157],
  ['east',39.971,-75.128],['love',39.954,-75.1656],['ne',40.052,-75.065],
  ['southwest',39.935,-75.23],['station',39.9557,-75.181]
];
(async()=>{
  const url=new URL(process.argv[2] || 'http://localhost:8152/');
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage({viewport:{width:960,height:600}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('/updates')) errors.push(r.url())});
    await p.route('**/*',r=>new URL(r.request().url()).origin===url.origin ?
      r.continue() : r.fulfill({body:'',contentType:'text/css'}));
    await p.goto(url.href);
    await p.waitForFunction(()=>document.querySelector('#go').onclick!==null,null,{timeout:120000});
    const towers=await p.evaluate(()=>W.far.children.filter(m=>m.name.startsWith('tower_')).map(m=>m.name));
    assert.equal(towers.length,4);
    await p.evaluate(()=>{Game.saved={pos:[...geoXZ(39.927,-75.164),-2.98]};Game.begin(true)});
    await p.waitForFunction(()=>Game.mode==='street'&&Game.space?.parent&&!UI.fading,null,{timeout:90000});
    for(const [name,la,lo] of sites) {
      const report=await p.evaluate(([la,lo])=>{
        const [x,z]=geoXZ(la,lo),r=roadAt(x,z,60),q=r.r.pos(r.s);
        Game.toStreet(q.x,q.z,r.r.ang(r.s));
        streamTiles(q,true,5000);
        const lots=[...Tiles.values()].flatMap(t=>t.lots).filter(l=>Math.hypot(l.x-x,l.z-z)<155);
        const models=lots.filter(l=>l.model);
        let overlaps=0;
        for(let i=0;i<lots.length;i++) for(let j=0;j<i;j++) {
          const a=lots[i],b=lots[j];
          if(Math.hypot(a.x-b.x,a.z-b.z)>(Math.hypot(a.w,a.d)+Math.hypot(b.w,b.d))/2) continue;
          if(obbHit(Architecture.box(a),Architecture.box(b))) overlaps++;
        }
        return {hood:hoodAt(x,z).n,lots:lots.length,models:models.length,
          measured:lots.filter(l=>l.survey).length,moved:lots.filter(l=>l.shift).length,
          road:lots.filter(Architecture.roadConflict).length,overlaps,styles:[...new Set(models.map(l=>l.model))]};
      },[la,lo]);
      console.log(name,JSON.stringify(report));
      assert.ok(report.lots);
      assert.equal(report.road+report.overlaps,0);
      await p.waitForTimeout(650);
      if(process.env.PHL_SHOTS) await p.screenshot({path:process.env.PHL_SHOTS+'/'+name+'.png'});
    }
    assert.deepEqual(errors,[]);
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
