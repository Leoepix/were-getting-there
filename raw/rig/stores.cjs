/* Walk into shops (js/stores.js), with "python3 play.py PORT" running:
     node raw/rig/stores.cjs [PORT] [KINDS] [PICTURE FOLDER]
     node raw/rig/stores.cjs 8172 gd /tmp/shops
   For each letter (js/store-kinds.js NAMES) it goes to the nearest real shop of
   that kind, walks in with W and out again, and asks for the counter's line.
   Without KINDS it does the gun shops, buys a gun with E, and checks that
   walking away puts the building back as it was. Nothing is drawn unless
   pictures are asked for. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const [,,port=8172,kinds='',dir]=process.argv;
(async()=>{
 const url=`http://127.0.0.1:${port}/`,b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:960,height:600},deviceScaleFactor:dir?2:1});p.on('pageerror',e=>errors.push(e.stack));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(url+'?maponly&noparks');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
  await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let t=performance.now();window.tick=n=>{t=Math.max(t,performance.now());for(let i=0;i<n;i++)frame(t+=1000/30)};
   Hero.god=1;Game.save.chase=false;Crowd.amount=0;CityTraffic.amount=0;tick(5);
   const key=(k,c)=>window.dispatchEvent(new KeyboardEvent(k,{code:c}));window.hold=(c,n)=>{key('keydown',c);tick(n);key('keyup',c);tick(3)};
   /* from the pavement in front of a shop, through its door and out again */
   window.visit=name=>{
    tick(2);const U=[...Stores.live].find(u=>u.name===name);if(!U)return {name,open:false};
    hold('KeyW',30);const inside=Stores.inside===U,at=U.to(Game.P.x,Game.P.z).map(v=>+v.toFixed(1)),on=Math.abs(Game.P.y-U.F)<.05;Game.P.yaw+=Math.PI;hold('KeyW',at[1]>0?Math.ceil(at[1]*8)+18:1);const out=!Stores.inside;Game.P.yaw+=Math.PI;
    return {name,kind:U.k,open:true,inside,at,on,out,size:[U.R-U.L,U.D].map(v=>+v.toFixed(1)),step:+(U.F-U.v.gy).toFixed(2),triangles:U.body.geometry.index.count/3|0,uses:U.uses.length}
   }
  });
  await p.waitForFunction(()=>Stores.ready||(tick(1),false),null,{timeout:20000});
  if(kinds)for(const k of kinds){
   const o=await p.evaluate(async k=>{const n=await Stores.go(k);return n?visit(n):{kind:k,open:false}},k);console.log(JSON.stringify(o));assert.ok(o.inside&&o.on&&o.out,k);
   if(dir){fs.mkdirSync(dir,{recursive:true});for(const [n,x,v,yaw,h] of [["street",1.6,-6,.2,1.7],['inside',0,.6,0,1.7]]){
    await p.evaluate(([n,x,v,yaw,h])=>{const U=[...Stores.live].find(u=>u.name===n),[X,Z]=U.at(x,v);Hero.camera=()=>{W.cam.position.set(X,U.F+h,Z);W.cam.fov=75;W.cam.updateProjectionMatrix();W.cam.rotation.set(-.05,Math.atan2(U.n[0],U.n[1])+yaw,0,'YXZ')};tick(3);window.renderFrame=draws;tick(1);window.renderFrame=()=>{}},[o.name,x,v,yaw,h]);
    await p.screenshot({path:`${dir}/${k}-${n}.png`})}}
  }else{
   // every real gun shop has a door
   const g=await p.evaluate(async()=>{const out=[];for(const [n,x,z] of ShopNames.every('g')){await Rebuild.go({n,x,z,street:1});out.push(await Stores.front(n,x,z)?visit(n):{name:n,open:false})}return out});
   for(const o of g)console.log(JSON.stringify(o));
   // a gun off the wall, with E
   let o=await p.evaluate(async()=>{
    const n=await Stores.go('g');tick(2);const U=[...Stores.live].find(u=>u.name===n),u=U.uses.find(u=>/^Buy/.test(u.say(U))),side=u.x<0?-1:1,x=u.x-side*.35,[X,Z]=U.at(x,u.v),a=Math.atan2(U.n[0],U.n[1]);
    await Rebuild.go({n:'x',x:X,y:U.F,z:Z,a:a-side*Math.PI/2});const V=[...Stores.live].find(u=>u.name===n);tick(3);
    const before={near:Stores.near?.u.say(V),guns:Game.arms().length,shelf:Stores.inside===V,y:Game.P.y-V.F};Game.save.cash=5000;window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));tick(2);
    return {...before,after:Game.arms().length,cash:Ride.cash,held:Guns.gun,saved:Ride.store()&&JSON.parse(localStorage[Ride.key]).save.guns}});
   console.log(JSON.stringify(o));assert.ok(o.shelf&&/^Buy/.test(o.near)&&o.after===o.guns+1&&o.cash<5000&&o.saved.length===2);
   // shut leaves the building as it was, every time
   o=await p.evaluate(()=>{const m=[...Stores.live][0].near,count=()=>[...COL.values()].reduce((a,l)=>a+l.length,0),shut=()=>{for(const V of [...Stores.live])Stores.shut(V);return [m.geometry.index.array.join(),count()]};
    const open=[m.geometry.index.array.join(),count()],a=shut();let i=0;for(;i<600&&!Stores.live.size;i++)tick(1);const back=Stores.live.size,b=shut();return {opened:open[0]!==a[0],ticks:i,back,same:a[0]===b[0]&&a[1]===b[1]}});
   console.log(JSON.stringify(o));assert.ok(o.opened&&o.back&&o.same);
   assert.ok(g.filter(o=>o.inside&&o.out).length>=3)
  }
  assert.deepEqual(errors,[]);console.log('ok')
 }finally{if(errors.length)console.log(errors.slice(0,3).join('\n'));await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
