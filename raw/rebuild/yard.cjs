/* Write the 30th Street yard rails as drawn (West + RailPhase.yardSpan) to a
   JSON file, so railnet.py can lay trains on them.
   node yard.cjs OUT.json, with the repo served on 127.0.0.1:8172 */
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:320,height:200}});
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
await p.goto('http://127.0.0.1:8172/?start=yard');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:60000});
const out=await p.evaluate(()=>[...West.byTile.values()].flat().map(([a,b,l])=>{const s=RailPhase.yardSpan(a,b,West.byTile);return s&&[...s[0],...s[1],l].map(v=>+v.toFixed(3))}).filter(Boolean));
fs.writeFileSync(process.argv[2],JSON.stringify(out));console.log(out.length,'yard spans');await b.close()})()
