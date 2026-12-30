const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:900,height:560}});
 p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
 p.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(0,400));process.exitCode=1}});
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
 await p.goto('http://127.0.0.1:8172/');
 console.log(await p.evaluate(()=>[$('lmsg').textContent,Game.mode,ROADS.length]));
 await p.waitForFunction(()=>Game.mode==='street',null,{timeout:20000});
 const result=await p.evaluate(()=>{
 const points=[[-1011.85,-798.37],[-875.01,-776.07],[-793.05,-762.81],[-752.81,-755.68],[-728.84,-751.58],[-578.08,-727.07],[-444.16,-705.73],[-307.73,-682.64]];
 const levels=points.map(([x,z])=>[Rebuild.sample(x,z),Rebuild.sample(x,z,1)]);
 const gap=Rebuild.sample(-910,-782);
 const range=[];let fail=[];
 for(let j=0;j<400;j++){
  const z=-734-j*.25,x=-883.1+j*.25*.17,h=Rebuild.sample(x,z);
  if(h===null||collide({x,y:h+.5,z},.32))fail.push([j,x,z,h]);
  if(j<40)range.push(h)
 }
 return {levels,gap,fail,delta:Math.max(...range)-Math.min(...range),legacy:ROADS.length}
 });
 console.log(result);
 const shot=async name=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));await p.screenshot({path:require('os').tmpdir()+'/'+name+'.png'})};
 await shot('winter-street');await p.keyboard.press('m');await shot('winter-air');await p.keyboard.press('m');
 await p.keyboard.down('w');await p.waitForFunction(()=>Game.P.z< -734.2);await p.keyboard.up('w');
 await p.keyboard.press('2');await shot('vine-floor');
 console.log(await p.evaluate(()=>[Game.P.x,Game.P.y,Game.P.z]));
 await p.keyboard.press('g');await shot('city-atlas');
 await p.fill('#phl-atlas input','39.95501, -75.14769');await p.keyboard.press('Enter');
 await p.waitForFunction(()=>!document.querySelector('dialog[open]'));
 await shot('city-east');
 for(let n of [3,4,5,7,2,8,9,0]){
  const stats=await p.evaluate(async i=>{
   await Rebuild.start(i);
   return [i,Game.P.x,Game.P.z,Game.P.y,Rebuild.tiles.size,Geography.resident.size,[...Rebuild.tiles.values()].reduce((a,t)=>a+t.surveyCount,0)]
  },n);
  console.log(stats);assert(stats[4]>0&&stats[5]<=9&&(n===9||stats[6]>0));
  await shot('region'+n)
  if(n===9)assert.equal(await p.evaluate(()=>{
   let fail=0;
   for(let x=1410;x<2300;x++)for(const dz of [-9,0,9]){
    const z=East.center(x)+dz;
    if(collide({x,z,y:East.height(x)+.5},.32))fail++
   }
   return fail
  }),0)
 }
 console.log(await p.evaluate(()=>West.counts));
 assert.equal(await p.evaluate(()=>{
  let fails=0;
  for(let x=1351;x<2513;x++)for(const o of [-9,0,9]){
   const z=East.center(x)+o,y=East.height(x);
   if(East.floor(x,z,y)===null||collide({x,z,y:y+.5},.4))fails++
  }
  return fails
 }),0);
 assert.equal(result.legacy,0);assert.equal(result.gap,null);assert.equal(result.fail.length,0);
 assert(result.delta<.6);assert(result.levels.every(([a,b])=>a!==null&&b!==null&&a-b>5));
 }finally{await b.close()}
})()
