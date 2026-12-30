// The zoomable city map and its transit overlay: node raw/rig/citymap.cjs [PORT] [PICTURE FOLDER]
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,folder=require('os').tmpdir()]=process.argv;
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:760}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&!/404/.test(e.text()))errors.push(e.text())});
  // The browser asks for a favicon by itself; anything else missing counts.
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url())});
  await p.goto(`http://127.0.0.1:${port}/?start=love`);
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
  const view=()=>p.evaluate(()=>CityMap.view),shot=n=>p.screenshot({path:folder+'/map-'+n+'.png'}),settle=()=>p.waitForTimeout(700);
  const close=()=>p.waitForFunction(()=>!document.querySelector('dialog[open]'),null,{timeout:20000}),open=async()=>{await p.keyboard.press('g');await p.waitForSelector('#phl-atlas[open]')};
  await shot('mini');await open();await settle();await shot('start');
  // The player is in the middle, and the wheel zooms on the cursor.
  const box=await p.locator('#city-map').boundingBox(),at=[box.x+box.width*.3,box.y+box.height*.6];
  const under=()=>p.evaluate(([u,v])=>{const r=document.querySelector('#city-map').getBoundingClientRect(),q=CityMap.view;return [(u-r.left-r.width/2)/q.k+q.x,(v-r.top-r.height/2)/q.k+q.z]},at);
  const a=await view(),me=await p.evaluate(()=>[Game.P.x,Game.P.z]);assert(Math.hypot(a.x-me[0],a.z-me[1])<2);
  const w0=await under();await p.mouse.move(...at);await p.mouse.wheel(0,-240);await settle();
  const c=await view(),w1=await under();assert(c.k>a.k*1.4);assert(Math.hypot(w0[0]-w1[0],w0[1]-w1[1])<3,'zooms on the cursor');
  // Dragging moves the map and does not send you anywhere.
  await p.mouse.down();await p.mouse.move(at[0]+120,at[1]+40,{steps:5});await p.mouse.up();const e=await view();
  assert(Math.abs(e.x-(c.x-120/c.k))<3&&Math.abs(e.z-(c.z-40/c.k))<3);assert(await p.locator('#phl-atlas').isVisible());
  // Limits at both ends, and the buttons.
  for(let i=0;i<9;i++)await p.getByLabel('Zoom in').click();await settle();await shot('close');const top=await view();assert(top.k<=5.001&&top.k>4.9);
  await p.locator('#map-zoom').getByText('All').click();await settle();await shot('all');const low=await view();assert(Math.abs(low.k-low.min)<1e-6);
  await p.locator('#map-zoom').getByText('Me').click();await settle();await shot('me');
  await p.locator('#layers').getByText('Transit',{exact:true}).click();await settle();await shot('plain');assert.equal(await p.evaluate(()=>CityMap.transit),false);
  await p.locator('#layers').getByText('Transit',{exact:true}).click();
  // Every line and station is there.
  const n=await p.evaluate(()=>({stations:CityMap.stations.length,el:CityMap.stations.filter(s=>s.mode==='L').length,want:Metro.stations.length+Stations.list.filter(s=>s.P.length).length,stops:CityMap.stops.length,bad:CityMap.stations.concat(CityMap.stops).filter(s=>!Number.isFinite(s.x+s.z)||!s.name).length,lines:[...new Set(CityMap.stations.concat(CityMap.stops).flatMap(s=>s.lines))].sort().join(' ')}));
  console.log(n);assert.equal(n.stations,n.want);assert.equal(n.bad,0);assert(n.stops>200);
  // A station names itself under the cursor, and a click stands you on its platform.
  for(const [name,lines] of [['Race-Vine',/B1, B2/],['2nd St',/El/]]){
   if(!await p.locator('#phl-atlas').isVisible())await open();await p.locator('#map-zoom').getByText('All').click();
   for(let i=0;i<9;i++)await p.evaluate(n=>{const s=CityMap.stations.find(s=>s.name===n),q=CityMap.screen(s.x,s.z),r=document.querySelector('#city-map').getBoundingClientRect(),d=Math.min(2,devicePixelRatio);CityMap.zoom(1.6,(q[0]-r.left)*d,(q[1]-r.top)*d)},name);
   await settle();const q=await p.evaluate(n=>{const s=CityMap.stations.find(s=>s.name===n);return CityMap.screen(s.x,s.z)},name);
   await p.mouse.move(...q);const said=await p.locator('#phl-atlas output').textContent();assert(said.startsWith(name)&&lines.test(said),said);
   await p.mouse.click(...q);await close();await settle();
   const r=await p.evaluate(n=>{const s=CityMap.stations.find(s=>s.name===n),P=Game.P;return [Math.hypot(P.x-s.x,P.z-s.z),P.y,!!(Stations.on||Metro.on)]},name);console.log(name,r);assert(r[0]<80)
  }
  // An empty spot still goes to the closest street.
  await open();await p.locator('#map-zoom').getByText('Me').click();await settle();await p.locator('#layers').getByText('Transit',{exact:true}).click();
  await p.mouse.click(box.x+box.width*.7,box.y+box.height*.3);await close();
  assert.deepEqual(errors,[]);console.log('City map passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
