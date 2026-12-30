// Issue reports: node raw/rig/report.cjs FOLDER [PORT], with
// "python3 play.py PORT --reports FOLDER" running and FOLDER empty.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert');
const [,,folder,port=8172]=process.argv,site=`http://127.0.0.1:${port}/`;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:760}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const ready=()=>p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
  await p.goto(site+'?view=station');await ready();
  await p.waitForTimeout(1500);
  await p.keyboard.press('r');await p.waitForSelector('#report[open]');
  const box=await p.locator('#report canvas').boundingBox();
  await p.mouse.click(box.x+box.width*.3,box.y+box.height*.7);
  // Letters in the note must not steer the game.
  const before=await p.evaluate(()=>W.cam.position.toArray());
  await p.keyboard.type('road gap | wfm *test*');
  await p.screenshot({path:path.join(require('os').tmpdir(),'report-dialog.png')});
  await p.keyboard.press('Enter');await p.waitForFunction(()=>!document.querySelector('#report').open);
  assert.deepEqual(await p.evaluate(()=>W.cam.position.toArray()),before);
  const log=JSON.parse(fs.readFileSync(path.join(folder,'001.json')));
  console.log(log);
  assert.equal(log.note,'road gap | wfm *test*');assert(log.target&&log.street&&log.version);
  assert(fs.statSync(path.join(folder,'001.jpg')).size>3e4);
  // The saved link opens the same view.
  await p.goto(log.view);await ready();await p.waitForTimeout(800);
  const cam=await p.evaluate(()=>W.cam.position.toArray());
  cam.forEach((v,i)=>assert(Math.abs(v-before[i])<.02));
  await p.keyboard.press('r');await p.keyboard.press('Escape');
  assert(!await p.evaluate(()=>document.querySelector('#report').open));
  await p.keyboard.press('r');await p.keyboard.press('Enter');await p.waitForFunction(()=>!document.querySelector('#report').open);
  assert(fs.existsSync(path.join(folder,'002.json')));
  // Without the server the picture and log download.
  await p.route('**/report',r=>r.fulfill({status:501}));
  const got=[];p.on('download',d=>got.push(d.suggestedFilename()));
  await p.keyboard.press('r');await p.keyboard.press('Enter');await p.waitForTimeout(1800);
  assert.equal(got.length,2,String(got));
  // Another site can't write reports.
  const r=await fetch(site+'report',{method:'POST',headers:{'x-philly':'report',origin:'http://example.com'},body:'{}'});
  assert.equal(r.status,403);
  assert.deepEqual(errors,[]);console.log('Reports passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
