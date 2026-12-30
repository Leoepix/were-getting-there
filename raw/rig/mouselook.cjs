// Mouse look: node raw/rig/mouselook.cjs [PORT], with "python3 play.py PORT" running.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172]=process.argv;
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1000,height:620}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/?start=hazel`);
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
  const yaw=()=>p.evaluate(()=>Game.P.yaw),locked=()=>p.evaluate(()=>document.pointerLockElement===document.querySelector('#gl'));
  const held=v=>p.waitForFunction(v=>(document.pointerLockElement!==null)===v,v,{timeout:15000});
  const hint=()=>p.locator('#navigator small').textContent();
  // Moves with no button down.
  const sweep=async()=>{const a=await yaw();await p.mouse.move(400,300);await p.mouse.move(520,300,{steps:6});return await yaw()-a};
  assert.equal(await sweep(),0);assert.match(await hint(),/Click the city/);
  await p.keyboard.press('w');await held(true);
  assert.notEqual(await sweep(),0,'looks after a key press');assert.match(await hint(),/Mouse looks/);
  // R frees the cursor, takes a mark and a note, and hands the mouse back.
  await p.keyboard.press('r');await p.waitForSelector('#report[open]');await held(false);
  const box=await p.locator('#report canvas').boundingBox(),still=await yaw();
  await p.mouse.click(box.x+box.width*.3,box.y+box.height*.7);
  assert.match(await p.locator('#report i').getAttribute('style'),/left: ?(29|30)/);
  await p.keyboard.type('wasd gm');assert.equal(await p.locator('#report input').inputValue(),'wasd gm');
  assert.equal(await locked(),false);assert.equal(await yaw(),still);
  await p.getByText('Cancel · Esc').click();await held(true);assert.notEqual(await sweep(),0,'looks after R');
  await p.keyboard.press('g');await p.waitForSelector('#phl-atlas[open]');await held(false);
  await p.locator('#phl-atlas section > button').click();await held(true);
  // Losing the mouse (Esc) keeps the cursor free, also while walking, until a click.
  await p.evaluate(()=>document.exitPointerLock());await held(false);
  await p.keyboard.press('w');await p.waitForTimeout(400);assert.equal(await locked(),false);assert.equal(await sweep(),0);
  await p.mouse.click(500,300);await held(true);
  // Freecam turns its own view.
  await p.keyboard.press('f');await p.waitForFunction(()=>Rebuild.mode()==='freecam');
  const cam=()=>p.evaluate(()=>W.cam.rotation.y),a=await cam(),foot=await yaw();
  await p.mouse.move(300,300);await p.mouse.move(380,300,{steps:4});await p.waitForFunction(a=>W.cam.rotation.y!==a,a);
  assert.equal(await yaw(),foot);
  // A browser that refuses still gets dragging.
  await p.keyboard.press('f');await p.waitForFunction(()=>Rebuild.mode()==='on foot');
  await p.evaluate(()=>{document.exitPointerLock();document.querySelector('#gl').requestPointerLock=()=>{document.dispatchEvent(new Event('pointerlockerror'))}});await held(false);
  const d=await yaw();
  for(let i=0;i<3;i++){await p.mouse.move(500,300);await p.mouse.down();await p.mouse.move(560,300,{steps:3});await p.mouse.up()}
  assert.notEqual(await yaw(),d);assert.match(await hint(),/Drag to look/);
  assert.deepEqual(errors,[]);console.log('Mouse look passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
