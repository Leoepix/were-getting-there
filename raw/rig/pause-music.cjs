/* Test the actual HUD dialog and browser MP3 playback without loading all of
   Philadelphia. Start node server/server.js --local first, then pass its port. */
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('request',r=>{if(r.url().includes('/audio/pause/'))requests.push(r.url())});
  const base='http://127.0.0.1:'+(process.argv[2]||8123);
  await page.route(base+'/',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><body>
   <div id="card" style="display:none"></div><div id="talk" style="display:none"></div>
   <aside id="navigator"><section><button>Open city map</button></section></aside>
   <script>
   const $=id=>document.getElementById(id),esc=s=>s;
   const Game={P:{x:0,z:0}},Dev={near:()=>({h:'Philadelphia'})},Stations={},DevUI={clock:()=>''};
   const Loadout={},Inp={},UI={},Driver={loud(){}},Tunes={mix(){}};
   const CarRadio={paused:false,pauseMenu(on){this.paused=on}};
   const MainMenu={on:false,logo:'',icon:()=>'',hints:s=>'<footer>'+s+'</footer>',open(){this.on=true}};
   const Snd={master:{gain:{value:.8}},ctx:{state:'running',suspend(){this.state='suspended'},resume(){this.state='running'}}};
   const nativeAudio=window.Audio;window.created=[];
   window.Audio=function(...args){const a=new nativeAudio(...args);created.push(a);return a};
   </script><script src="/js/hud.js"></script><script>Hud.init($('navigator'))</script></body></html>`}));
  await page.goto(base+'/');
  assert.equal(requests.length,0);
  await page.keyboard.press('Escape'); // may need a click on browsers that do not activate with Escape
  await page.waitForSelector('#pause[open]');
  await page.locator('#pause h2').click();
  await page.waitForFunction(()=>created[0]?.currentTime>.15);
  const state=()=>page.evaluate(()=>({count:created.length,time:created[0].currentTime,paused:created[0].paused,loop:created[0].loop,volume:created[0].volume,duration:created[0].duration,hud:Hud.paused,radio:CarRadio.paused,ctx:Snd.ctx.state}));
  let s=await state();assert.equal(s.loop,true);assert.equal(s.radio,true);assert.equal(s.ctx,'suspended');assert.ok(s.duration>260);
  await page.locator('#pause input[type=range]').evaluate(e=>{e.value=0;e.dispatchEvent(new Event('input'))});
  assert.equal((await state()).volume,0);
  await page.locator('#pause input[type=range]').evaluate(e=>{e.value=.5;e.dispatchEvent(new Event('input'))});
  assert.equal((await state()).volume,.4);
  await page.locator('#pause nav button, #pause section button').filter({hasText:'Resume'}).click();
  await page.waitForFunction(()=>!Hud.paused&&created[0].paused);
  s=await state();assert.equal(s.radio,false);assert.equal(s.ctx,'running');
  const saved=s.time;
  await page.waitForTimeout(300);assert.equal((await state()).time,saved);
  await page.locator('#look button').click();await page.waitForFunction(t=>created[0].currentTime>t+.1,saved);
  assert.equal((await state()).count,1);
  await page.evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,value:true}));
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForFunction(()=>created[0].paused);
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
  await page.waitForFunction(()=>!created[0].paused);
  await page.waitForTimeout(300);await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!Hud.paused&&created[0].paused);
  assert.deepEqual(errors,[]);
  console.log('Pause music: actual browser playback, loop, volume, resume position, visibility, Esc and Resume verified.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
