/* The people on the streets and the police, with "python3 play.py PORT" running:
     node raw/rig/npcs.cjs [PORT] [START ...]
   At each start the sidewalks fill up, people walk, and nobody stands inside a
   building or off the ground. A crime at the first start brings a patrol car
   and two officers, and clearing leaves nothing behind. Nothing is drawn, so
   this says nothing about how it looks. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,...names]=process.argv,starts=names.length?names:['clarion','cityhall'];
const open=async(b,start)=>{
 const p=await b.newPage({viewport:{width:160,height:100}});p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 // The game's own frame, called by hand, with the drawing left out.
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{window.frame=f;return window.held?0:raf(f)}});
 await p.goto(`http://127.0.0.1:${port}/?noparks&start=${start}`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:100000});
 await p.evaluate(()=>{window.held=true;window.renderFrame=()=>{};let t=performance.now();window.tick=n=>{for(let i=0;i<n;i++)frame(t+=1000/30)}});
 await p.waitForTimeout(300);return p
};
const people=()=>{
 W.day=.5;W.weather='clear';Hero.god=1;tick(300);
 const was=new Map(Crowd.a.map(p=>[p,[p.x,p.z]])),o={want:Crowd.want,n:Crowd.a.length};tick(90);
 const same=Crowd.a.filter(p=>was.has(p)),walk=same.filter(p=>p.mode==='walk');
 o.walkers=walk.length;o.moved=walk.filter(p=>{const [x,z]=was.get(p);return Math.hypot(p.x-x,p.z-z)>1}).length;
 const say=p=>[p.mode,...[p.x,p.y,p.z].map(v=>+v.toFixed(1))];
 o.inside=Crowd.a.filter(p=>p.mode!=='sit'&&Rebuild.indoors(p.x,p.z,p.y)).map(say);
 o.off=Crowd.a.filter(p=>{if(p.mode==='sit')return false;const g=Rebuild.ground(p.x,p.z,p.y,0);return !g||Math.abs(g.h-p.y)>.6}).map(say);return o
};
const crime=()=>{
 const o={};for(const p of [...Crowd.a])if(p.cop)Crowd.drop(p); // one on their round would make the arrest first
 Police.set(2);o.heat=Police.n;let i=0;
 while(i++<90&&!Police.cars.length)tick(30);o.car=i;while(i++<150&&!Police.men.some(m=>m.car))tick(30);o.men=i;o.cars=Police.cars.length;o.officers=Police.men.length;
 Police.clear();tick(5);o.left=[Police.n,Police.cars.length,Police.men.length];Crowd.amount=0;Crowd.clear();tick(30);o.crowd=Crowd.a.length;
 o.meshes=W.scene.children.filter(m=>m.name==='Patrol car'||m.name==='Officer').length;return o
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  await Promise.all(starts.map(async(s,i)=>{
   const p=await open(b,s),o=await p.evaluate(people);console.log(s,JSON.stringify(o));
   assert.ok(o.n>4&&o.n>o.want*.6,`${s}: ${o.n} people, wanted ${o.want}`);assert.ok(o.moved>o.walkers*.5,`${s}: ${o.moved} of ${o.walkers} walk on`);
   assert.deepEqual(o.inside,[],s+': inside a building');assert.deepEqual(o.off,[],s+': off the ground');
   if(!i){
    const c=await p.evaluate(crime);console.log('crime',JSON.stringify(c));assert.equal(c.heat,2);assert.ok(c.cars,'no patrol car');assert.ok(c.officers>1,'nobody got out');
    assert.deepEqual(c.left,[0,0,0]);assert.equal(c.crowd,0);assert.equal(c.meshes,0,'left standing')
   }
   assert.deepEqual(p.errors,[]);await p.close()
  }));
  console.log('NPCs passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
