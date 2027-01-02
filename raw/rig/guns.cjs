/* The guns, with "python3 play.py PORT" running:
     node raw/rig/guns.cjs [PORT]
   Fires all of them with real clicks and keys and by script: hits, misses,
   walls, reloads, explosions, the wheel, the keys shared with the issue
   reporter, a station and a train. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172]=process.argv;
const open=async(b,query,stop=true)=>{
 const p=await b.newPage({viewport:{width:320,height:200}});p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.goto(`http://127.0.0.1:${port}/?noparks&${query}`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:100000});
 await p.evaluate(stop=>{for(const w of GUNS)Guns.give(w);window.log=[];for(const k of['shot','hit','down'])Guns.on(k,e=>log.push({k,...e,target:undefined}));
  if(!stop)return;window.requestAnimationFrame=()=>0;const P=Game.P;
  window.step=(n=1,dt=1/30,f=0)=>{for(let i=0;i<n;i++){Hero.begin();Hero.walk(dt,f,0,0);Hero.end();Trains.update(dt,P);Guns.update(dt,true);Hero.camera(dt);Guns.show(dt)}};
  window.face=(m,h=1.25)=>{for(let i=0;i<25;i++){const c=W.cam.position,x=m.x-c.x,z=m.z-c.z;P.yaw=Math.atan2(-x,-z);P.pitch=Math.atan2(m.y+h-c.y,Math.hypot(x,z));step()}};
  window.fire=(n=1)=>{for(let i=0;i<n;i++){Guns.press('fire');step();Guns.press('fire',false);step(Math.ceil((GUN[Guns.gun].rate+.95*(Guns.gun==='rocket'))*30))}}
 },stop);await p.waitForTimeout(300);return p
};
const street=async b=>{
 const p=await open(b,'start=clarion'),o=await p.evaluate(()=>{
  const o={},P=Game.P,up=()=>{const q=Guns.marks[0];if(!q.up){step(200)}q.hp=q.max;return q};
  o.placed=Guns.targets();o.names=GUNS.length;o.miss=[];o.head=[];
  for(const chase of[true,false]){
   Game.save.chase=chase;step(5);
   for(const w of GUNS){
    Guns.equip(w);step(25);const q=up();if(w==='flamer'||w==='eoka'){q.x=P.x-Math.sin(P.yaw)*4;q.z=P.z-Math.cos(P.yaw)*4;q.y=P.y;q.m.position.set(q.x,q.y,q.z)}
    Game.save.mag[w]=GUN[w].mag;face(q);log.length=0;const mag=Game.save.mag[w];fire(Math.min(mag,GUN[w].n2?3:2));step(40);
    if(!log.some(e=>e.k==='hit'))o.miss.push([w,chase]);if(Game.save.mag[w]>=mag&&GUN[w].mag>2)o.miss.push([w,'magazine']);
    if(w==='flamer'||w==='eoka'){Guns.clear();Guns.targets()}
   }
   Guns.equip('barrett');step(20);const q=up();face(q,1.67);log.length=0;fire();o.head.push(log.find(e=>e.k==='hit')?.part,log.some(e=>e.k==='down'));
  }
  // Down, then back up in the same place.
  step(5);o.down=!Guns.marks[0].up;step(200);o.back=Guns.marks[0].up&&Guns.marks[0].hp===Guns.marks[0].max&&Guns.marks[0].m.visible;
  // The magazine empties, reloads by itself and stops at its size.
  Guns.equip('pistol');step(20);P.pitch=1;log.length=0;Game.save.mag.pistol=12;fire(12);o.shots=log.filter(e=>e.k==='shot').length;Arms.reload('pistol');step(60);o.mag=Game.save.mag.pistol;
  // Straight up hits nothing, straight down the street, sideways a house.
  const eye=()=>V3(P.x,P.y+1.5,P.z);o.sky=Guns.trace(eye(),V3(0,1,0),60).what;o.floor=Guns.trace(eye(),V3(0,-1,0),60);
  o.walls=[];for(let i=0;i<24;i++){const a=i*Math.PI/12,h=Guns.trace(eye(),V3(Math.sin(a),0,Math.cos(a)),80);o.walls.push(h.what&&h.t)}
  // A target behind a house is safe.
  const q=Guns.marks[0],i=o.walls.findIndex(t=>t&&t<12),a=i*Math.PI/12,t=o.walls[i];Object.assign(q,{x:P.x+Math.sin(a)*(t+3),z:P.z+Math.cos(a)*(t+3),y:P.y});log.length=0;Guns.equip('barrett');step(20);P.yaw=Math.atan2(-Math.sin(a),-Math.cos(a));P.pitch=0;step(10);fire(2);o.through=log.some(e=>e.k==='hit');
  // A rocket at your own feet hurts.
  Guns.equip('rocket');Game.save.mag.rocket=1;Game.save.chase=true;step(20);P.pitch=-1.4;step(5);fire();o.hp=Game.save.hp;
  const t0=performance.now();for(let k=0;k<400;k++)Guns.trace(eye(),V3(Math.sin(k),.02,Math.cos(k)).normalize(),260);o.ms=(performance.now()-t0)/400;
  o.bonus=[Guns.bonus('reload',.5,'handgun'),GUN.pistol.rl,GUN.ak47.rl];Guns.bonus('reload',1,'handgun');return o});
 assert.deepEqual(p.errors,[]);console.log('street',JSON.stringify({...o,walls:o.walls.filter(Boolean).length}));
 assert.equal(o.placed,3);assert.deepEqual(o.miss,[],'every gun hits');assert.deepEqual(o.head,['head',true,'head',true]);
 assert.ok(o.down&&o.back);assert.equal(o.shots,12);assert.equal(o.mag,12);assert.equal(o.sky,null);assert.equal(o.floor.what,'ground');assert.ok(Math.abs(o.floor.t-1.5)<.1);
 assert.ok(o.walls.filter(Boolean).length>14);assert.equal(o.through,false,'walls stop bullets');assert.ok(o.hp<100&&o.hp>=0);assert.ok(o.bonus[1]<.6&&o.bonus[2]===1.9);await p.close()
};
const inside=async(b,query)=>{
 const p=await open(b,query),o=await p.evaluate(()=>{const n=Guns.targets(),q=Guns.marks[0];Guns.equip('ak47');step(20,1/30,.2);if(q){face(q);fire(3)}
  return {n,station:!!Stations.on,hits:log.filter(e=>e.k==='hit').length,dy:Guns.marks.map(m=>m.y-Game.P.y)}});
 console.log(query,JSON.stringify(o));assert.deepEqual(p.errors,[]);assert.ok(o.n&&o.hits,query);await p.close()
};
const keys=async b=>{
 const p=await open(b,'start=clarion',false),gun=()=>p.evaluate(()=>[Guns.gun,Game.save.mag.pistol,!!document.querySelector('dialog[open]'),!!document.querySelector('#wheel')]);
 await p.evaluate(()=>{Game.save.mag.pistol=5});await p.keyboard.press('h');await p.waitForFunction(()=>Guns.gun==='pistol');
 await p.waitForFunction(()=>document.pointerLockElement);await p.waitForTimeout(700);await p.mouse.move(160,60);await p.mouse.down();await p.waitForFunction(()=>Game.save.mag.pistol===4);await p.mouse.up();
 await p.mouse.down({button:'right'});await p.waitForFunction(()=>Game.ads&&Hero.first);await p.mouse.up({button:'right'});await p.waitForFunction(()=>!Game.ads);
 await p.keyboard.press('r');await p.waitForFunction(()=>Game.save.mag.pistol===12);assert.equal((await gun())[2],false,'R reloads instead of reporting');
 await p.keyboard.press('z');await p.waitForFunction(()=>document.querySelector('#wheel'));assert.ok(await p.evaluate(()=>!!document.pointerLockElement),'the wheel keeps the mouse');await p.keyboard.press('4');await p.waitForFunction(()=>Guns.kind(Guns.gun||'')==='rifle'&&!document.querySelector('#wheel'));
 // The number keys: a kind each, again for the next one, back to the one used last, 0 for empty hands. Nobody moves.
 {const at=()=>p.evaluate(()=>[Game.P.x,Game.P.z,Rebuild.mode(),Guns.marks.length]),hold=()=>p.evaluate(()=>Game.arms()[Game.wpn]),from=await at(),got=[];
  for(const k of ['1','1','2','1','8','9','7','6','5','3','4','0']){await p.keyboard.press(k);await p.waitForTimeout(120);got.push(await hold())}
  assert.equal(got[0],'pistol');assert.notEqual(got[1],'pistol');assert.equal(got[3],got[1]);assert.deepEqual([got[2],got[4],got[5]],['shotgun','hoagie','pretzel']);assert.equal(got.at(-1),'hands');
  for(const k of ['f','m','j'])await p.keyboard.press(k);await p.waitForTimeout(500);assert.deepEqual(await at(),from,'F, M, J and the numbers leave you where you are');
  // A shop or a minigame on screen keeps its numbers.
  await p.evaluate(()=>{UI.card('<p>x</p>')});await p.keyboard.press('2');await p.waitForTimeout(120);assert.equal(await hold(),'hands');await p.evaluate(()=>UI.card(null));
  await p.evaluate(()=>{SideGames.play('alequiz');document.querySelector('#mgo').click()});await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>MiniHost.on),true);await p.keyboard.press('2');await p.waitForTimeout(120);assert.equal(await hold(),'hands','the quizzo keeps its numbers');await p.evaluate(()=>{Mini.finish();document.querySelector('#mok').click()});await p.waitForFunction(()=>!MiniHost.on);
  // F flies in dev mode only, and leaving it lands.
  await p.keyboard.press('F2');await p.keyboard.press('f');await p.waitForFunction(()=>Rebuild.mode()==='freecam');await p.keyboard.press('2');await p.keyboard.press('F2');await p.waitForFunction(()=>Rebuild.mode()==='on foot'&&!Rebuild.loading&&!Dev.on);
  console.log('numbers',got.join());await p.keyboard.press('4');await p.waitForFunction(()=>Guns.gun)}
 await p.waitForFunction(()=>document.pointerLockElement);await p.mouse.wheel(0,100);const was=(await gun())[0];await p.waitForTimeout(400);
 await p.keyboard.press('b');await p.waitForFunction(()=>document.querySelector('dialog[open]'));await p.evaluate(()=>document.querySelector('dialog[open]').close());
 await p.keyboard.press('h');await p.waitForFunction(()=>!Guns.gun);await p.keyboard.press('r');await p.waitForFunction(()=>document.querySelector('dialog[open]'));
 assert.deepEqual(p.errors,[]);console.log('keys passed',was);await p.close()
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{const r=await Promise.allSettled(process.argv[3]==='keys'?[keys(b)]:[street(b),inside(b,'start=bsl'),inside(b,'start=i95'),inside(b,'start=el15'),keys(b)]);for(const q of r)if(q.reason){console.error(q.reason);process.exitCode=1}if(!process.exitCode)console.log('Guns passed')}
 finally{await b.close()}
})();
