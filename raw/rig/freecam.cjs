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
 const pos=()=>p.evaluate(()=>[Game.P.x,Game.P.y,Game.P.z]);
 const initial=await pos();
 await p.getByText('Sprint',{exact:true}).click();
 await p.keyboard.press('f');
 await p.keyboard.down('e');
 await p.waitForFunction(()=>W.cam.position.y>35);
 await p.keyboard.up('e');
 await p.keyboard.down('w');
 await p.waitForFunction(()=>W.cam.position.z< -900);
 await p.keyboard.up('w');
 assert.deepEqual(await pos(),initial);
 // The keys above gave the mouse to the game; a player presses Esc to reach the buttons.
 await p.evaluate(()=>document.exitPointerLock());
 await p.waitForFunction(()=>!document.pointerLockElement);
 await p.getByText('Freecam · F').click();
 // The player is put down where the camera was, not back at the start.
 await p.waitForFunction(()=>Rebuild.mode()==='on foot'&&Math.hypot(W.cam.position.x-Game.P.x,W.cam.position.z-Game.P.z)<4);
 const landed=await pos();
 assert(landed[2]< -850&&landed[1]<30,String(landed));
 await p.keyboard.down('w');
 await p.waitForFunction(([x,,z])=>Math.hypot(Game.P.x-x,Game.P.z-z)>1,landed);
 await p.keyboard.up('w');
 assert.equal(await p.getByText('Sprint',{exact:true}).getAttribute('aria-pressed'),'true');
 console.log('Freecam, landing and sprint passed');
 }finally{await b.close()}
})()
