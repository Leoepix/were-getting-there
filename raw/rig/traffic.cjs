/* Car traffic, with "python3 play.py PORT" running:   node raw/rig/traffic.cjs [PORT] [START or x,z ...]
   At each place the streets fill up and the cars drive for a minute and a half. Prints how many there are and how fast,
   and lists cars that stand in one another, leave the road, jump in height or never move on. SHOT=folder takes pictures. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,...names]=process.argv,starts=names.length?names:['cityhall','clarion'],shot=process.env.SHOT,hour=+(process.env.HOUR||17.5);
const run=async(b,start)=>{
 const p=await b.newPage({viewport:shot?{width:1280,height:720}:{width:160,height:100}});p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{window.frame=f;return window.held?0:raf(f)}});
 const xz=/^-?\d/.test(start)?start.split(',').map(Number):null;
 await p.goto(`http://127.0.0.1:${port}/?noparks${process.env.Q||''}&start=${xz?'cityhall':start}`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:100000});
 await p.evaluate(async([xz,hour])=>{if(xz)await Rebuild.go({x:xz[0],z:xz[1],y:xz[2],n:'test'});window.held=true;window.real=window.renderFrame;window.renderFrame=()=>{};const now=performance.now.bind(performance);let t=now();window.clockNow=now;performance.now=()=>t;window.tick=n=>{for(let i=0;i<n;i++)frame(t+=1000/30)};W.day=hour/24;W.weather='clear';Hero.god=1},[xz,hour]);
 await p.waitForFunction(()=>{tick(1);return Traffic.ready&&StreetPlace.nodes},null,{polling:200});
 await p.evaluate(async()=>{for(let i=0;i<500&&(i<250||StreetParking.busy);i++){tick(1);await new Promise(r=>setTimeout(r,12))}});
 const o=await p.evaluate(SECS=>{
  const o={},bad={parked:new Map(),over:new Map(),off:new Map(),jump:[]},hold=new Map(),was=new Map();let used=0,n=0;const f=Traffic.update;Traffic.update=(...v)=>{const t=clockNow();f(...v);used+=clockNow()-t;n++};
  tick(60);o.want=Math.round(Traffic.want);o.start=Traffic.a.length;used=n=0;let v=0,m=0;
  for(let s=0;s<SECS;s++){
   for(let q=0;q<10;q++){tick(3);for(const c of Traffic.a){const y=was.get(c);if(y!==undefined&&Math.abs(c.y-y)>.1*c.v*.35+.15&&bad.jump.length<8)bad.jump.push([c.x,c.y,c.z,c.y-y].map(k=>+k.toFixed(1)));was.set(c,c.y)}}
   const L=Traffic.a;for(const c of L){v+=c.v;m++;hold.set(c,c.v<.3?(hold.get(c)||0)+1:0);const g=GroundCover.at(c.x,c.z);const q=StreetParking.list.length&&[-c.L*.8,0,c.L*.8].map(m=>StreetParking.hit(c.x+Math.sin(c.a)*m,c.z+Math.cos(c.a)*m,c.y,c.W-.12)).find(Boolean);if(q)bad.parked.set(c.id+'-'+q.id,[c.x,c.z,c.lat,c.swing,c.W].map(k=>+k.toFixed(1)).concat(c.e?'lane '+c.e.id:'corner',c.q.k));
    if(c.p.kind===0&&g&&g!=='road')bad.off.set(c.id,[c.x,c.z,g,c.e?'lane':'corner'].map(k=>k.toFixed?+k.toFixed(1):k));
    for(const d of L)if(d.id>c.id&&Math.abs(c.y-d.y)<1.5){const e=(p,q)=>{const s=Math.sin(p.a),k=Math.cos(p.a);for(const m of[-q.L+.4,0,q.L-.4]){const x=q.x+Math.sin(q.a)*m-p.x,z=q.z+Math.cos(q.a)*m-p.z;if(Math.abs(x*k-z*s)<p.W+.3&&Math.abs(x*s+z*k)<p.L)return true}return false};if(e(c,d)||e(d,c))bad.over.set(c.id+'-'+d.id,[+c.x.toFixed(1),+c.z.toFixed(1),...[c,d].map(c=>(c.e?'lane '+c.e.id+(c.go?' go':''):'corner '+c.from.id+'>'+c.way.e.id)+' '+c.v.toFixed(1)+(c.swing?' swing':'')+(c.free?' free':'')+(c.pull?' pull':'')),s])}}
  }
  const l=Traffic.a;o.now=l.length;o.speed=+(v/m*2.237).toFixed(1)+' mph';o.ms=+(used/n).toFixed(2);o.waits=l.filter(c=>hold.get(c)>50).map(c=>[c.x|0,c.z|0,hold.get(c),c.hold?'corner '+Traffic.rule(c.e)?.k:c.by?.[7],c.stuck|0]);
  o.over=[bad.over.size,...[...bad.over.values()].slice(0,8)];o.parked=[StreetParking.list.length,bad.parked.size,...[...bad.parked.values()].slice(0,8)];o.off=[bad.off.size,...[...bad.off.values()].slice(0,8)];o.jump=bad.jump;o.ids=Math.max(...l.map(c=>c.id));o.buses=Buses.live.map(b=>b.block|0).filter(Boolean);return o},+(process.env.SECS||90));
 console.log(start,JSON.stringify(o));
 // CAM="x,y,z,tx,ty,tz;..." where to look from and at, or from above the start
 if(shot)for(const [i,c] of (process.env.CAM?process.env.CAM.split(';').map(c=>c.split(',').map(Number)):[null]).entries()){
  await p.evaluate(c=>{const P=Game.P;c??=[P.x+10,P.y+38,P.z+55,P.x,P.y,P.z];window.renderFrame=()=>{W.cam.position.set(c[0],c[1],c[2]);W.cam.lookAt(c[3],c[4],c[5]);W.cam.updateMatrixWorld();real()};Traffic.look=1;tick(2);tick(1)},c);await p.screenshot({path:`${shot}/${start.replace(/\W/g,'_')}-${i}.png`})
 }
 assert.deepEqual(p.errors,[]);assert.ok(o.now>o.want*.6||o.now>120,start+': too few cars');await p.close()
};
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{for(const s of starts)await run(b,s)}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
