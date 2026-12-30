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
 for(const [name,i] of [['south',14],['center',15],['old',16],['west',17]]){
  const data=await p.evaluate(async([name,i])=>{
   await Rebuild.start(i);const {x,z,y,yaw}=Game.P;
   const counts={};let faces=0,expected=0;
   for(const t of Rebuild.tiles.values()){
    for(const [k,v] of Object.entries(t.useCounts||{}))counts[k]=(counts[k]||0)+v;
    expected+=Survey.at(t.i*128+1,t.j*128+1).b.length;faces+=t.surveyCount||0
   }
   W.cam.position.set(x,y+3.2,z);W.cam.rotation.set(.07,yaw-.23,0,"YXZ");updateShadow(W.cam.position);renderFrame();
   return {counts,faces,expected,img:W.r.domElement.toDataURL(),kit:!!pilotKit(x,z)}
  },[name,i]);
  require('fs').writeFileSync((process.env.TMPDIR||'/tmp')+'/pilot-'+name+'.png',Buffer.from(data.img.split(',')[1],'base64'));
  console.log(name,data.counts,data.faces,data.expected,data.kit);assert(data.faces===data.expected&&data.faces>0&&data.kit&&data.counts.house&&data.counts.mixed)
 }
 await p.keyboard.press('g');
 for(const label of ['Building use','OPA zoning']){
  await p.getByText(label,{exact:true}).click();
  assert.equal(await p.locator('.overlay:visible').count(),1)
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
