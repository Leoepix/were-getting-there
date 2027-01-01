/* Willow Grove: heights under each part of the mall, then checks and pictures.
     node raw/rig/willow-grove.cjs PORT bases|check [PICTURE FOLDER]
   "bases" prints what raw/rebuild/suburb/hand/willow-base.json should hold. */
const {chromium}=require('playwright');
(async()=>{
 const [port='8172',what='check',out]=process.argv.slice(2),url='http://127.0.0.1:'+port+'/',b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']});let bad=0;
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>{console.error('PAGE',e.stack);bad++});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.goto(url+'?check');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:60000});
  if(what==='bases')console.log(JSON.stringify(await p.evaluate(async()=>{await Geography.near(3430,-20860);return Object.fromEntries(WillowGrove.data.parts.filter(q=>!/plaza|athome/.test(q[0])).map(q=>[q[0].slice(2),+Math.max(...q[2][0].map(v=>Rebuild.surface(...v))).toFixed(2)]))})));
  else{
   const r=await p.evaluate(async()=>{
    await Geography.near(3430,-20860);await Rebuild.eye([3340,108,-20760],[3430,98,-20850]);const o={},S=WillowGrove;
    for(let i=0;i<4;i++)WillowGrove.update(Rebuild.tiles,{x:3340,y:99,z:-20760},true);
    o.stats={...S.stats};o.ride=!!S.ride;
    // no stall, lamp or tree inside a building, no parked car on a drive
    const B=Object.values(Survey.data.tiles).flatMap(t=>t.b.map(b=>b[1][0])),I=OuterLandmarks.kit.inside,all=k=>[...S.tiles.values()].flatMap(t=>t[k]);
    const near=(x,z)=>B.some(r=>Math.abs(r[0][0]-x)<260&&Math.abs(r[0][1]-z)<260&&I(r,x,z));
    o.inWalls={cars:all('cars').filter(c=>near(c[0],c[1])).length,lamps:all('lamps').filter(c=>near(...c)).length,trees:all('trees').filter(c=>near(...c)).length};o.where=[...all('cars'),...all('lamps')].filter(c=>near(c[0],c[1])).map(c=>c.slice(0,2));
    o.classes={};for(const c of all('cars')){const k=GroundCover.at(c[0],c[1]);o.classes[k]=(o.classes[k]||0)+1}
    o.bridge=[WillowGrove.floor(3425,-20934.7,99.2),WillowGrove.floor(3458,-20882,99.2),WillowGrove.floor(3425,-20934.7,90)];
    o.garage=[...ParkingDecks.live.values()].filter(D=>/^s/.test(D.fid)).map(D=>[D.fid,D.n,+D.roof.toFixed(2)]);
    // on foot: from the garage's roof over both footbridges to the doors, and round the carousel's posts
    const walk=(a,b,y)=>{const q={x:a[0],y,z:a[1]},n=90;for(let i=0;i<n;i++){q.x+=(b[0]-a[0])/n;q.z+=(b[1]-a[1])/n;collide(q,.3);const f=Rebuild.floor?Rebuild.floor(q.x,q.z,q.y+.4):WillowGrove.floor(q.x,q.z,q.y)??ParkingDecks.floor(q.x,q.z,q.y)??Rebuild.surface(q.x,q.z);q.y=f}return [q.x,q.y,q.z].map(v=>+v.toFixed(1))};
    WillowGrove.update(Rebuild.tiles,{x:3440,y:99,z:-20920},true);ParkingDecks.settle(Rebuild.tiles,{x:3440,y:99,z:-20920});
    o.walk=[walk([3437,-20935],[3419,-20934.6],99),walk([3470,-20892.5],[3453,-20877.5],99)];
    return o});
   console.log(JSON.stringify(r,null,1));if(r.inWalls.cars||r.inWalls.lamps||r.inWalls.trees||!r.ride||!r.stats.cars)bad++
  }
 }finally{await b.close()}
 process.exitCode=bad?1:0
})()
