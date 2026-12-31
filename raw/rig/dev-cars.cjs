/* The Vehicles tab of dev mode, with real clicks. Serve the repository (python3 play.py PORT), then:
     node raw/rig/dev-cars.cjs [PORT]
   SHOTS=folder also takes pictures. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path');
const port=process.argv[2]||8172,out=process.env.SHOTS;
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1280,height:760}}),errors=[];
 p.on('pageerror',e=>errors.push(e.stack));await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 const ev=(f,a)=>p.evaluate(f,a),shot=async n=>{if(!out)return;await ev(()=>{renderFrame=window.drawIt});await p.waitForTimeout(2500);await p.screenshot({path:path.join(out,n+'.png')});await ev(()=>{renderFrame=()=>{}})};
 const row=n=>p.locator('#devp .m').filter({hasText:n}),click=(n,l)=>row(n).getByRole('button',{name:l,exact:true}).first().click(),idle=()=>p.waitForFunction(()=>!Rebuild.loading,null,{timeout:90000});
 try{
  await p.goto(`http://127.0.0.1:${port}/?start=south&nosound`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:150000});
  await ev(()=>{window.drawIt=renderFrame;renderFrame=()=>{}});
  await p.keyboard.press('Backquote');await p.keyboard.press('t');await p.locator('#devp nav button').filter({hasText:'Vehicles'}).click();
  // Every vehicle is listed once, with its picture.
  const n=await ev(()=>[document.querySelectorAll('#devp .car').length,Driver.kinds().length,document.querySelectorAll('#devp .car em:empty').length]);assert.deepEqual(n,[36,36,0]);
  await p.evaluate(async()=>{for(const e of document.querySelectorAll('#devp .car')){e.scrollIntoView();for(let i=0;i<80&&e.querySelector('[data-car]');i++)await new Promise(requestAnimationFrame)}document.querySelector('#dvb').scrollTop=0});
  assert.equal(await ev(()=>[...document.querySelectorAll('#devp .car img')].filter(i=>!i.src||!i.naturalWidth).length),0,'pictures');await shot('tab');
  // Park two, in a chosen paint: both solid, neither inside the other, the player where they were.
  const me=await ev(()=>[Game.P.x,Game.P.z]);
  await row('Bala Commuter').getByRole('button',{name:'Paint 4'}).click();await click('Bala Commuter','Park');await click('Bus 14','Park');
  const two=await ev(()=>Driver.cars.map(v=>[v.id,v.col0===MOTORS[v.id].cols[3],!!v.col,v.x,v.z,Math.abs(v.h0-Game.P.y)]));
  assert.deepEqual(two.map(v=>v[0]),['commuter','schoolbus']);assert(two[0][1]&&two[0][2]&&two[1][2]);assert(Math.hypot(two[0][3]-two[1][3],two[0][4]-two[1][4])>2.5);assert(two.every(v=>v[5]<1.5));
  assert.deepEqual(await ev(()=>[Game.P.x,Game.P.z]),me);await shot('parked');
  // Drive, change paint and car at the wheel.
  await click('Corvette C8','Drive');assert.equal(await ev(()=>Driver.on?.id),'corvette_c8');
  await row('Corvette C8').getByRole('button',{name:'Paint 2'}).click();assert.deepEqual(await ev(()=>[Driver.on.id,Driver.on.col0===MOTORS.corvette_c8.cols[1]]),['corvette_c8',true]);
  await p.keyboard.press('Escape');const at=await ev(()=>[Game.P.x,Game.P.z]);await p.keyboard.down('w');await p.waitForFunction(([x,z])=>Math.hypot(Game.P.x-x,Game.P.z-z)>4,at,{timeout:30000});await p.keyboard.up('w');await shot('drive');
  await p.keyboard.press('t');
  const swapped=await ev(()=>{const bad=[];for(const [id] of Driver.kinds()){DevUI.draw();const r=[...document.querySelectorAll('#devp .car')].find(e=>e.querySelector('span').firstChild.data===MOTORS[id].n);[...r.querySelectorAll('button')].at(-1).click();if(Driver.on?.id!==id)bad.push(id)}return bad});assert.deepEqual(swapped,[],'every one can be driven');
  assert.equal(await ev(()=>Driver.cars.length),3,'swapping leaves none behind');
  // A jump takes the car along, onto the street.
  await click('Nissan Altima','Drive');await p.locator('#devp nav button').filter({hasText:'Go to'}).click();await p.locator('#dq').fill('Italian Market');await p.locator('#dvl button').first().click();await idle();await p.waitForFunction(()=>Driver.on);
  const j=await ev(()=>[Driver.on.id,Math.hypot(Game.P.x-487,Game.P.z-1506),Driver.cars.filter(v=>v.id==='altima18').length]);assert.equal(j[0],'altima18');assert(j[1]<200,'jumped '+j[1]);assert.equal(j[2],1);
  // Out, back to the bus by its row, and away with the rest.
  await p.locator('#devp nav button').filter({hasText:'Vehicles'}).click();await p.waitForFunction(()=>Math.abs(Driver.on.v)<4);await p.locator('#devp').getByRole('button',{name:'Get out',exact:true}).click();assert.equal(await ev(()=>Driver.on),null);
  await click('m away','Remove');assert.equal(await ev(()=>Driver.cars.length),2);
  await row(/Bus 14.*m away/).getByRole('button',{name:'Drive'}).click();await idle();await p.waitForFunction(()=>Driver.on?.id==='schoolbus');assert(await ev(([x,z])=>Math.hypot(Game.P.x-x,Game.P.z-z)<1,two[1].slice(3,5)));
  await p.locator('#devp').getByRole('button',{name:'Remove them all'}).click();assert.deepEqual(await ev(()=>Driver.cars.map(v=>v.id)),['schoolbus']);
  // Flying: the bus stays behind, right there, so it goes first. Then a car goes where the camera points, Drive lands at the wheel.
  await ev(()=>Rebuild.eye([-6.3,16,2822],[-6.3,Rebuild.surface(-6.3,2800),2800]));await p.waitForTimeout(300);await ev(()=>{for(const v of [...Driver.cars])Driver.remove(v);DevUI.draw()});await click('Penn Comet','Park');
  const f=await ev(()=>{const v=Driver.cars.find(v=>v.id==='comet');return v&&[!!Rebuild.flight,Math.hypot(v.x+6.3,v.z-2800)]});assert(f&&f[0]&&f[1]<3,'aimed '+f);await shot('flying');
  await click('Patrol car','Drive');await idle();await p.waitForFunction(()=>Driver.on?.id==='patrol');assert.equal(await ev(()=>!!Rebuild.flight),false);
  // The search box finds them, and leaving dev mode keeps the car but not the boost.
  await p.locator('#dev-search').fill('trackhawk');assert(await row('Trackhawk').first().isVisible());assert.equal(await row('Fairway Cruiser').first().isVisible(),false);await p.locator('#dev-search').fill('');
  await p.locator('#devp').getByRole('button',{name:'Endless boost'}).click();assert(await ev(()=>Driver.endless));await p.locator('#dev-search').blur();await p.keyboard.press('Backquote');
  assert.deepEqual(await ev(()=>[Dev.on,Driver.on.id,Driver.endless]),[0,'patrol',false]);
  assert.deepEqual(errors,[]);console.log('Vehicles tab passed')
 }catch(e){console.error('FAILED',e.message.slice(0,1200),e.stack.match(/dev-cars\.cjs:\d+:\d+/)?.[0],errors.slice(0,2));process.exitCode=1}
 await b.close()
})();
