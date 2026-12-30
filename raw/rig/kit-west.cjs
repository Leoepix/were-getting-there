const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:900,height:560}});
 p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
 p.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(0,400));process.exitCode=1}});
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
 await p.goto('http://127.0.0.1:8172/?start=west');
 console.log(await p.evaluate(()=>[$('lmsg').textContent,Game.mode,ROADS.length]));
 await p.waitForFunction(()=>Game.mode==='street',null,{timeout:20000});
 const fs=require('fs');
 const {img,counts}=await p.evaluate(()=>{
 const counts={};
 for(const t of Rebuild.tiles.values())for(const [k,n] of Object.entries(t.useCounts||{}))counts[k]=(counts[k]||0)+n;
 W.cam.position.set(-4475,Game.P.y+3,-176);W.cam.lookAt(-4458,Game.P.y+4,-166);updateShadow(W.cam.position);renderFrame();
 return {img:W.r.domElement.toDataURL(),counts}
 });
 console.log(counts);
 fs.writeFileSync('/private/tmp/philly-density/kit-west.png',Buffer.from(img.split(',')[1],'base64'))
 }finally{await b.close()}
})()
