// Run from the repo root with Playwright and installed Chrome. Saves PNGs to /tmp.
// Each build gets a new browser context. Timed frames include synchronized GPU work.
const {chromium} = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const spots=[
  ['cityhall',39.9519,-75.1652,.3],
  ['south',39.927,-75.164,0],
  ['north',39.98165,-75.157,0]
];

function bench({spot,samples}) {
  const [id,lat,lon,angle]=spot;
  const renderer=W.r, info=renderer.info, gl=renderer.getContext(), pixel=new Uint8Array(4);
  const t0=performance.now();
  // Snapshot the name before TT updates the shared result of roadAt.
  const street=roadAt(...geoXZ(lat,lon),100).r.n;
  TT.geo(lat,lon,angle,.45,0);
  streamTiles(Game.P,true);
  const load=performance.now()-t0;
  for(let i=0;i<60;i++) Game.step(.016);
  info.autoReset=false;
  const data=[];
  for(let i=-3;i<samples;i++) {
    info.reset();
    const t=performance.now();
    Game.step(.016);
    const cpu=performance.now()-t;
    renderFrame();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const total=performance.now()-t;
    if(i>=0) data.push({cpu,total,calls:info.render.calls,triangles:info.render.triangles});
  }
  const mean=key=>+(data.reduce((v,row)=>v+row[key],0)/data.length).toFixed(2);
  const p=Game.P;
  const sorted=data.map(t=>t.total).sort((a,b)=>a-b);
  const percentile=p=>+sorted[Math.ceil(p*sorted.length)-1].toFixed(2);
  return {id,street,load:Math.round(load),calls:mean('calls'),triangles:mean('triangles'),cpu:mean('cpu'),
    frame:mean('total'),p95:percentile(.95),p99:percentile(.99),tiles:Tiles.size,lots:[...Tiles.values()].reduce((a,t)=>a+t.lots.length,0),
    geometry:info.memory.geometries,textures:info.memory.textures,heapMB:Math.round(performance.memory.usedJSHeapSize/1048576),
    pose:[p.x,p.y,p.z,p.yaw].map(n=>+n.toFixed(3)),image:renderer.domElement.toDataURL()};
}

async function run(browser,metric) {
  const mode=metric?'metric':'legacy', samples=Number(process.env.SAMPLES||100);
  const page=await browser.newPage({viewport:{width:800,height:450}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,250));});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='http://localhost') return route.fulfill({body:''});
    const file=path.resolve(root,'.'+url.pathname);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)) return route.fulfill({status:404});
    return route.fulfill({path:file});
  });
  const t=Date.now();
  await page.goto('http://localhost/index.html'+(metric?'?scale=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#lmsg').textContent.includes('Doors are open'),null,{timeout:120000});
  const bootMs=Date.now()-t;
  await page.evaluate(fs.readFileSync(path.join(__dirname,'../t2.js'),'utf8'));
  const settings=await page.evaluate(()=>{
    TT.start(); Gfx.set('low',true); W.quality=1; resize();
    const gl=W.r.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
    return [CityScale.metric,Gfx.lv,gl.drawingBufferWidth,gl.drawingBufferHeight,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)];
  });
  assert.equal(settings[0],metric);
  console.log(JSON.stringify({mode,settings,bootMs,samples}));
  for(const spot of spots) {
    const {image,...row}=await page.evaluate(bench,{spot,samples});
    fs.writeFileSync('/tmp/scale-perf-'+mode+'-'+row.id+'.png',Buffer.from(image.split(',')[1],'base64'));
    console.log(JSON.stringify({mode,...row}));
  }
  await page.close();
  assert.deepEqual(errors,[]);
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']});
  try {for(const metric of [false,true]) await run(browser,metric);}
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
