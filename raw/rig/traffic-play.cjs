/* Taking a car out of traffic, hitting one, the panel's buttons, buses and police beside it:   node raw/rig/traffic-play.cjs [PORT] */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:{width:160,height:100}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{window.frame=f;return window.held?0:raf(f)}});
 await p.goto(`http://127.0.0.1:${process.argv[2]||8172}/?noparks&start=cityhall`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:100000});
 await p.evaluate(()=>{window.held=true;window.renderFrame=()=>{};let t=performance.now();performance.now=()=>t;window.tick=n=>{for(let i=0;i<n;i++)frame(t+=1000/30)};W.day=17.5/24;W.weather='clear';Hero.god=1});
 await p.waitForFunction(()=>{tick(1);return Traffic.ready&&StreetPlace.nodes},null,{polling:200});
 const o=await p.evaluate(()=>{const o={},P=Game.P;tick(300);
  // stand beside a car that has stopped, and press E
  const c=Traffic.a.filter(c=>c.v<.5&&c.e).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
  P.x=c.x-Math.cos(c.a)*(c.W+.7);P.z=c.z+Math.sin(c.a)*(c.W+.7);P.y=c.y;tick(2);const n=Traffic.a.length;
  o.near=!!Traffic.nearest(P.x,P.y,P.z,3);o.before=Driver.cars.length;o.prompt=Driver.prompt();Driver.board(Driver.closest());tick(30);o.driving=!!Driver.on;o.gone=!Traffic.a.includes(c);o.cars=Driver.cars.length;o.wanted=Police.level;o.model=Driver.on?.K?.id;o.of=c.q.id;
  // drive into the nearest one
  const v=Driver.on;if(v){const q=Traffic.a.filter(c=>Math.hypot(c.x-v.x,c.z-v.z)<60&&c.box).sort((a,b)=>Math.hypot(a.x-v.x,a.z-v.z)-Math.hypot(b.x-v.x,b.z-v.z))[0];if(q){const s=Math.sin(q.a),k=Math.cos(q.a);o.hit=q.id;const made=Driver.cars.length;v.x=q.x-s*(q.L+4.5);v.z=q.z-k*(q.L+4.5);v.h=q.a+Math.PI;v.h0=q.y;v.rd.vx=s*14;v.rd.vz=k*14;v.v=14;tick(45);o.loose=!Traffic.a.includes(q);o.made=Driver.cars.length-made}}
  if(Driver.on)Driver.leave?.();Police.set?.(3);tick(600);o.patrols=Police.cars.length;o.level=Police.level;
  o.traffic=Traffic.a.length;Traffic.amount=0;tick(60);o.none=Traffic.a.length;Traffic.amount=1;tick(90);o.back=Traffic.a.length;o.buses=Buses.live.length;return o});
 console.log(JSON.stringify(o));console.log(errors.slice(0,3).join('\n'));assert.ok(!errors.length&&o.driving&&o.gone)
}finally{await b.close()}})().catch(e=>{console.error(e.message);process.exit(1)});
