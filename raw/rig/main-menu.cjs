/* The main menu with real keys and clicks: node raw/rig/main-menu.cjs [port] [picture folder]. Serve with play.py first. ONLY=fresh,saved,map,wipe,phone runs parts of it. */
const {chromium}=require('playwright'),assert=require('assert');
const [,,port=8172,out]=process.argv,site=`http://127.0.0.1:${port}/`;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];
 async function open(size,q='',seed){
  const c=await b.newContext({viewport:size,...(size.width<500?{hasTouch:true,isMobile:true}:{})}),p=await c.newPage();p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.stack.slice(0,500)));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith(site)?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false})); // scripts skip the menu, players don't
  if(seed)await p.addInitScript(s=>{if(!sessionStorage.seeded){sessionStorage.seeded=1;localStorage.setItem(s[0],s[1])}},seed);
  await p.goto(site+q);if(!q){await p.waitForSelector('#launch-intro[open],#title[open]');if(await p.locator('#launch-intro[open]').count())await p.keyboard.press('Space');await p.waitForSelector('#title[open]')}return p
 }
 const pic=async(p,n)=>{if(out){await p.waitForTimeout(900);await p.screenshot({path:`${out}/${n}.png`})}};
 const on=p=>p.evaluate(()=>({on:MainMenu.on,open:document.querySelector('#title').open,row:document.querySelector('#title [aria-current=true]')?.dataset.row,focus:document.activeElement.dataset.row||document.activeElement.dataset.do||document.activeElement.type,rows:[...document.querySelectorAll('#title nav button')].map(b=>b.dataset.row).join()}));
 const save={v:1,save:{cash:412,stamps:{},stats:{time:7800},q:{}},pos:[-588.5,0,262.5,.95],day:.48,weather:'clear',at:Date.now()-36e5},big={width:1280,height:720};
 const key=await (async()=>{const p=await open(big,'?start=love');await p.waitForFunction(()=>typeof Ride!=='undefined'&&Game.mode==='street');const k=await p.evaluate(()=>[Ride.key,document.querySelector('#title').open]);assert.equal(k[1],false,'a link to a place skips the menu');await p.close();return k[0]})();
 const runs={
  async fresh(){
   const p=await open(big);let s=await on(p);assert.equal(s.rows,'new,settings,controls,credits');assert.equal(s.focus,'new');await pic(p,'new');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null,'nothing is saved yet');
   await p.keyboard.press('Enter');await p.waitForFunction(()=>!document.querySelector('#title').open&&Film.on);console.log('fresh ok: the film starts');await p.close()
  },
  async saved(){
   const p=await open(big,'',[key,JSON.stringify(save)]);let s=await on(p);assert.equal(s.rows,'continue,new,map,settings,controls,credits');assert.equal(s.focus,'continue');await pic(p,'continue');
   const at=await p.evaluate(()=>[Game.P.x,Game.P.z]);assert(Math.hypot(at[0]+588.5,at[1]-262.5)<40,'stands where the save was '+at);
   await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');s=await on(p);assert.deepEqual([s.on,s.row,s.focus],[true,'new','keep']);await pic(p,'start-over');
   await p.keyboard.press('Escape');s=await on(p);assert.deepEqual([s.open,s.focus],[true,'new']);
   await p.keyboard.press('Escape');assert((await on(p)).open,'Esc never closes it');
   await p.click('[data-row=settings]');await pic(p,'settings');await p.click('#title [data-size="1.2"]');assert.equal(await p.evaluate(()=>JSON.parse(localStorage['phl-hud']).size),1.2);await p.click('#title [data-size="1"]');
   await p.click('[data-row=controls]');await pic(p,'controls');await p.click('[data-row=credits]');await pic(p,'credits');
   await p.keyboard.press('g');assert(!await p.evaluate(()=>document.querySelector('#phl-atlas').open),'game keys wait');
   await p.click('[data-row=map]');assert(await p.evaluate(()=>document.querySelector('#phl-atlas').open));await pic(p,'map');await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('#phl-atlas').open);assert((await on(p)).on,'closing the map goes back');
   const kept=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);assert.deepEqual(kept.pos,save.pos,'the save is untouched');
   await p.click('[data-row=continue]');await p.waitForFunction(()=>!document.querySelector('#title').open);assert(Math.abs(await p.evaluate(()=>W.day)-.48)<.01,'daylight is back');
   const x=await p.evaluate(()=>Game.P.x);assert(Math.abs(x-at[0])<1);
   // The Esc menu, and back to the main menu from it.
   await p.waitForTimeout(600);await p.evaluate(()=>document.exitPointerLock());await p.waitForTimeout(600);if(!await p.evaluate(()=>Hud.paused))await p.keyboard.press('Escape');await p.waitForSelector('#pause[open]');await pic(p,'esc');
   await p.click('#navigator button:has-text("Main menu")');await p.waitForSelector('#title[open]');s=await on(p);assert.equal(s.focus,'continue');await pic(p,'again');
   await p.keyboard.press('Enter');await p.waitForFunction(()=>!document.querySelector('#title').open&&!Hud.paused);
   console.log('saved ok')
   await p.close()
  },
  async map(){
   const p=await open(big,'',[key,JSON.stringify(save)]);await p.click('[data-row=map]');await p.fill('#phl-atlas input','Passyunk Ave');await p.keyboard.press('Enter');
   await p.waitForFunction(()=>!document.querySelector('#title').open&&!MainMenu.on);console.log('map ok',await p.evaluate(()=>[Game.P.x|0,Game.P.z|0]));await p.close()
  },
  async wipe(){
   const p=await open(big,'',[key,JSON.stringify(save)]);await p.click('[data-row=new]');await p.click('[data-do=wipe]');await p.waitForFunction(()=>typeof Film!=='undefined'&&Film.on,null,{timeout:60000});
   assert.equal(await p.evaluate(()=>Ride.cash),15);console.log('wipe ok: new game without a second menu');await p.close()
  },
  async phone(){
   const p=await open({width:390,height:844},'',[key,JSON.stringify(save)]);await pic(p,'phone');await p.tap('[data-row=controls]');await pic(p,'phone-controls');
   await p.close();
   const q=await open({width:844,height:390},'',[key,JSON.stringify(save)]);await pic(q,'phone-side');await q.close()
  }};
 try{for(const k of process.env.ONLY?.split(',')||Object.keys(runs))try{await runs[k]()}catch(e){errors.push(k+': '+String(e.message).slice(0,500))}}finally{await b.close()}
 console.log(errors.length?errors.join('\n'):'all ok');process.exitCode=errors.length?1:0
})();
