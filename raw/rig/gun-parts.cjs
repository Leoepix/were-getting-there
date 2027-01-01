/* Weapon attachments (js/gun-parts.js), with "python3 play.py PORT" running:
     node raw/rig/gun-parts.cjs [PORT] [PICTURE]
   Buys a part at a gun shop's counter, puts parts on and off with P, checks what
   each does to the gun, that it lasts through a reload of the page and that a
   broken record is cleaned. PICTURE: a sheet of every gun with its parts. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const [,,port=8172,picture]=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:960,height:640}});p.on('pageerror',e=>errors.push(e.stack));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  const ready=()=>p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
  const setup=()=>p.evaluate(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};Hero.god=1;Crowd.amount=Traffic.amount=0;let t=performance.now();window.tick=n=>{t=Math.max(t,performance.now());for(let i=0;i<n;i++)frame(t+=1000/30)};tick(3)});
  await p.goto(`http://127.0.0.1:${port}/?noparks`);await ready();await setup();
  // the shop
  await p.waitForFunction(()=>Stores.ready||(tick(1),false),null,{timeout:20000});
  let o=await p.evaluate(async()=>{
   const o={};Game.save.cash=300;Guns.equip('pistol');GunParts.open();o.street=[...document.querySelectorAll('#gun-parts [data-do=buy]')].length;document.querySelector('#gun-parts').close();
   const n=await Stores.go('g');tick(2);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));tick(30);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));tick(2);o.in=Stores.inside?.name===n;
   StoreKinds.counter(Stores.inside);const d=[...document.querySelectorAll('#inventory li')].find(l=>/Attachments/.test(l.textContent));d.querySelector('button').click();
   o.open=document.querySelector('#gun-parts').open&&!document.querySelector('#inventory').open;
   document.querySelector('#gun-parts [data-k=quiet]').click();o.cash=Math.floor(Game.save.cash);o.has=GunParts.has('pistol','quiet');
   o.poor=document.querySelector('#gun-parts [data-k=brake]').disabled;document.querySelector('#gun-parts').close();return o});
  assert.deepEqual(o,{street:0,in:true,open:true,cash:60,has:true,poor:true});
  // through a reload
  await p.evaluate(()=>{GunParts.own('pistol','mag');GunParts.put('pistol','mag');Game.save.mag.pistol=18;Ride.store()});
  await p.reload();await ready();await setup();
  o=await p.evaluate(()=>({on:GunParts.on('pistol'),mag:Game.save.mag.pistol,size:GUN.pistol.mag}));assert.deepEqual(o,{on:['quiet','mag'],mag:18,size:18},'kept through a reload');
  // what they do
  o=await p.evaluate(()=>{
   const o={},heard=[];Crowd.on('shot',()=>heard.push(1));for(const w of GUNS)Guns.give(w);Rebuild.mode();Game.save.chase=false;
   const sp=w=>{Guns.equip(w);tick(3);return GUN[w].sp/Guns.BASE[w].sp},fire=w=>{Guns.equip(w);tick(25);heard.length=0;Guns.press('fire');tick(1);const fl=Arms.fl;Guns.press('fire',false);tick(4);return [heard.length,fl>0]};
   o.quiet=fire('pistol');GunParts.put('pistol','quiet',false);o.loud=fire('pistol');o.muzzle=MUZZLE.pistol;
   for(const w in GunParts.FITS)for(const k of GunParts.FITS[w].l)GunParts.own(w,k);
   GunParts.put('m4','laser');GunParts.put('m4','grip');o.hip=sp('m4');Guns.press('aim');tick(3);o.aimed=GUN.m4.sp/Guns.BASE.m4.sp;Guns.press('aim',false);tick(3);o.again=GUN.m4.sp/Guns.BASE.m4.sp;
   GunParts.put('mp5','grip');o.smg=sp('mp5');tick(20);o.smg2=GUN.mp5.sp/Guns.BASE.mp5.sp;GunParts.put('m4','laser',false);GunParts.put('m4','grip',false);o.off=sp('m4');o.kick=GUN.m4.kick===Guns.BASE.m4.kick;
   // two sights never at once, and the scope is a scope only while it is on
   GunParts.put('ak47','dot');GunParts.put('ak47','scope');o.sights=GunParts.on('ak47');Guns.equip('ak47');Guns.press('aim');tick(30);o.scope=!!Arms.sc;GunParts.put('ak47','holo');tick(20);o.holo=[!!Arms.sc,!!GUN.ak47.scope,document.querySelector('#guns').classList.contains('reticle')];Guns.press('aim',false);tick(20);
   // a perk for the same gun stays beside a part
   GunParts.put('ak47','brake');Guns.bonus('recoil',.5,['ak47']);o.both=GUN.ak47.kick/Guns.BASE.ak47.kick;Guns.bonus('recoil',1,['ak47']);
   // every gun shoots with everything on, in both views
   o.stuck=[];for(const w in GunParts.FITS){for(const k of GunParts.FITS[w].l)GunParts.put(w,k);for(const c of[true,false]){Game.save.chase=c;Guns.equip(w);Game.save.mag[w]=GUN[w].mag;tick(40);Guns.press('fire');tick(1);Guns.press('fire',false);tick(3);if(Game.save.mag[w]>=GUN[w].mag)o.stuck.push(w)}}
   o.clean=GunParts.clean({pistol:{own:['dot','scope','x','dot'],on:['dot','mag']},ak47:{own:['dot','holo'],on:['dot','holo']},rocket:{own:['dot']},m4:5});return o});
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' is not '+b);
  assert.deepEqual([o.quiet,o.loud],[[0,false],[1,true]],'only a suppressed shot goes unheard');near(o.muzzle,-.19);near(o.hip,.6*.85);near(o.aimed,.85);near(o.again,.6*.85);near(o.smg,.85);near(o.smg2,.85);near(o.off,1);assert.ok(o.kick);
  assert.deepEqual(o.sights,['scope']);assert.equal(o.scope,true);assert.deepEqual(o.holo,[false,false,true]);near(o.both,.325);assert.deepEqual(o.stuck,[]);
  assert.deepEqual(o.clean,{pistol:{own:['dot'],on:['dot']},ak47:{own:['dot','holo'],on:['dot']}});
  // the key
  await p.evaluate(()=>{held=false;requestAnimationFrame(frame)});await p.keyboard.press('p');await p.waitForFunction(()=>document.querySelector('#gun-parts').open);await p.keyboard.press('p');await p.waitForFunction(()=>!document.querySelector('#gun-parts').open);
  if(picture){
   await p.waitForTimeout(1500);const s=await p.evaluate(()=>{
    const c=document.createElement('canvas'),W=Object.keys(GunParts.FITS),x=c.getContext('2d');c.width=1920;c.height=Math.ceil(W.length/4)*190;x.fillStyle='#19242a';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font='600 17px Barlow,sans-serif';
    GunParts.open();W.forEach((w,i)=>{if(i%2&&GunParts.owned(w,'dot'))GunParts.put(w,'dot');document.querySelector(`[data-gun=${w}]`).click();const X=i%4*480,Y=Math.floor(i/4)*190;x.drawImage(document.querySelector('#gun-parts canvas'),X+6,Y+26,468,160);x.fillText(GUN[w].n,X+12,Y+22)});return c.toDataURL()});
   fs.writeFileSync(picture,Buffer.from(s.split(',')[1],'base64'))
  }
  assert.deepEqual(errors,[]);console.log('Gun parts passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
