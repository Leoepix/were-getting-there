const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:900,height:560}});
 p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
 p.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(0,400));process.exitCode=1}});
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
 await p.goto('http://127.0.0.1:8172/');
 await p.waitForFunction(()=>Game.mode==='street');
 const snap=async id=>p.screenshot({path:require('os').tmpdir()+'/'+id+'.png'});
 const dialog=p.locator('#phl-atlas');
 await p.locator('#mini-city').click();
 await dialog.waitFor();
 for(const b of await p.locator('#layers button').all())await b.click();
 await p.waitForFunction(()=>[...document.querySelectorAll('.overlay')].every(e=>!e.hidden&&e.naturalWidth));
 await snap('layers');
 const buttons=p.locator('#regions button');
 assert.equal(await buttons.count(),13);
 for(const button of await buttons.all()){
  if(!await dialog.isVisible())await p.keyboard.press('g');
  const name=await button.textContent();
  await button.click();await dialog.waitFor({state:'hidden',timeout:20000});
  const result=await p.evaluate(()=>{
   const {x,y,z}=Game.P,r=Rebuild.tiles.get(tkey(Math.floor(x/128),Math.floor(z/128)));
   return {x,z,y,loaded:!!r,hit:collide({x,y:y+.5,z},.32),pages:Geography.resident.size}
  });
  console.log(name,result);assert(result.loaded&&result.pages<=9&&!result.hit);
 }
 for(const n of [10,11,12,13]){
  await p.keyboard.press('g');
  await p.locator('#quick button').nth(n).click();
  await dialog.waitFor({state:'hidden'});
  const result=await p.evaluate(n=>{
   const p=Game.P;
   const h=HighwayPhase.floor(p.x,p.z,p.y);
   let steps=0;
   for(let i=0;i<((n===11||n===12)?300:30);i++){
    const x=p.x,z=p.z;
    if(!Rebuild.move(-Math.sin(p.yaw)*.15,-Math.cos(p.yaw)*.15)||Math.hypot(x-p.x,z-p.z)<.12)break;
    steps++
   }
   return {steps,h,x:p.x,y:p.y,z:p.z}
  },n);
  console.log(n,result);
  await snap('stop'+n);
  if(n===11||n===12)assert(result.h!==null);
  assert.equal(result.steps,n===11||n===12?300:30)
 }
 await p.keyboard.press('f');await p.keyboard.down('w');
 await p.waitForFunction(()=>Math.abs(Game.P.z-W.cam.position.z)>10);await p.keyboard.up('w');
 await p.keyboard.press('g');
 await p.waitForFunction(()=>!document.querySelector('.pin.camera').hidden);
 assert(await p.evaluate(()=>document.querySelector('.pin.person').style.top!==document.querySelector('.pin.camera').style.top));
 await p.getByText('Whole city').click();await snap('regions');
 await p.keyboard.press('Escape');
 await p.keyboard.press('f');
 await p.waitForFunction(()=>Math.abs(Game.P.z-W.cam.position.z)<.1);
 console.log('map controls passed');
 }finally{await b.close()}
})()
