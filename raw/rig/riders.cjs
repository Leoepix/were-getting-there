/* The people in the train stations, with "python3 play.py PORT" running:
     node raw/rig/riders.cjs [PORT] [STATION ...]      e.g. L:46th S:Walnut R:Ardmore
   At each station people wait and wander, a train comes, some get on and some
   get off, nobody leaves the floor and the whole lot runs from a shot. Nothing
   is drawn, so this says nothing about how it looks. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,...names]=process.argv,list=names.length?names:['L:46th','S:Walnut','R:Ardmore'];
const check=async(b,name)=>{
 const [line,stop]=name.split(':'),p=await(await b.newContext({viewport:{width:160,height:100}})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
 await p.goto(`http://127.0.0.1:${port}/?noparks&`+(line==='L'?'start=el':`station=${stop}&line=${line}`));
 await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&window.frame&&document.querySelector('#report'),null,{timeout:100000});
 const o=await p.evaluate(async([line,stop])=>{
  window.held=true;window.renderFrame=()=>{};let t=performance.now();const tick=n=>{t=Math.max(t,performance.now());for(let i=0;i<n;i++)frame(t+=1000/30)};Hero.god=1;W.day=.5;tick(5);const el=line==='L',M=el?Metro:Trains;
  if(el){const a=Metro.spot(Metro.stations.findIndex(s=>s.name.startsWith(stop)),null,12);await Rebuild.go({x:a[0],y:a[1],z:a[2],a:1.4})}
  for(let i=0;i<120&&(Riders.busy||!Riders.live.length);i++){tick(6);await new Promise(r=>setTimeout(r,1))}
  (el?Metro:Stations).move(.001,0);if(!el)Stations.on=Stations.list.find(s=>s.n.startsWith(stop)&&s.m===line);tick(30);
  // Off the floor: nothing within a foot of them, or a wrong height, for three looks in a row.
  const o={start:Riders.a.length,wait:Riders.a.filter(p=>p.pl&&!p.roam).length,roam:Riders.a.filter(p=>p.roam).length,on:0,off:0,jump:0,walked:0,air:[]},was=new Map();
  for(let v=0;v<4&&(!o.on||!o.off||v<1);v++){
   const d=M.due();if(d>8)M.advance(d-8);
   for(let k=0;k<280;k++){tick(4);for(const p of Riders.a){
    const c=!!p.car,w=was.get(p),m=w?Math.hypot(w.x-p.x,w.z-p.z):0;if(w&&w.c!==c)c?o.on++:o.off++;if(w&&!c&&!w.c){if(m>1.2)o.jump++;if(p.roam)o.walked+=m}was.set(p,{c,x:p.x,z:p.z});
    if(!c&&p.up&&p.mode!=='gone'){let f=null;for(const [x,z] of[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]])f??=p.pl.floor(p.x+x,p.z+z,p.y);p.off=f===null||Math.abs(f-p.y)>.3?(p.off||0)+1:0;if(p.off===3)o.air.push([p.mode,f,p.x,p.y,p.z].join())}}}
  }
  o.air=[...new Set(o.air)];Crowd.alarm(Game.P.x,Game.P.z,60,1);o.scared=Riders.a.filter(p=>p.fear).length;tick(60);o.end=Riders.a.length;Crowd.amount=0;tick(3);o.left=Riders.a.length;return o
 },[line,stop]);
 console.log(name,JSON.stringify(o));await p.close();
 assert.ok(o.wait>3&&o.roam>1,name+': too few people');assert.ok(o.on&&o.off,name+': nobody got on or off');assert.ok(o.walked>10,name+': nobody wanders');
 assert.equal(o.jump,0,name+': somebody jumped');assert.ok(o.air.length<2,name+': off the floor '+o.air.slice(0,4));assert.ok(o.scared,name+': nobody ran');assert.equal(o.left,0);assert.deepEqual(errors,[])
};
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{await Promise.all(list.map(n=>check(b,n)));console.log('Riders passed')}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
