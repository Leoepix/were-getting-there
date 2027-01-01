/* Fishing, with "python3 play.py PORT" running:
     node raw/rig/fishing.cjs [PORT] [PICTURE FOLDER] [PLACES,WITH,COMMAS or rules]
   Goes to each signed place, casts with a press of E, waits for a bite, hooks it
   and reels the fish in with the E key: hold, and let go when it runs. "rules" is
   the line snapping, a fish thrown, every species, the prize, the log and a reload.
   Parts can run at once. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,shots='',only='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];let at='boot',bad=0;
 try{
  const x=await b.newContext({viewport:{width:1280,height:720}}),p=await x.newPage();p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));
  await x.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await x.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  const E=(f,a)=>p.evaluate(f,a),ready=async()=>{await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
   await E(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};window.rest=ms=>new Promise(f=>setTimeout(f,ms));Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false;
    window.pic=()=>{window.renderFrame=draws;tick(2);window.renderFrame=()=>{}};
    window.key=(t,c='KeyE')=>document.body.dispatchEvent(new KeyboardEvent(t,{code:c,key:c.slice(3).toLowerCase(),bubbles:true,cancelable:true}));
    // Hold the line the way a careful person would.
    window.reel=()=>{let down=false,n=0;while(Fishing.on?.st==='fight'&&n++<4000){const F=Fishing.on,want=!F.run&&F.ten<(down?80:55);if(want!==down){key(want?'keydown':'keyup');down=want}tick(1)}if(down)key('keyup');return n}})};
  await ready();const ids=await E(()=>FISHSPOTS.map(s=>s.id));assert.equal(ids.length,14);
  for(const id of ids){
   if(only&&!only.split(',').includes(id))continue;at=id;const n=errors.length;
   try{
    const o=await E(async id=>{const k='fish-'+id,q=Quests.by[k],t=Date.now();let ok=false;while(!q.g&&Date.now()-t<40000){if(!ok&&!Rebuild.loading)ok=await Quests.go(k);tick(4);await rest(25)}if(!q.g)return{seen:false};
     await Quests.go(k);for(let i=0;i<12;i++){tick(3);await rest(20)}const P=Game.P;return{seen:true,near:Quests.near?.id,ll:CityScale.inverse(P.x,P.z).map(v=>+v.toFixed(4)),off:+Math.hypot(q.spot.x-q.x,q.spot.z-q.z).toFixed(1),y:+q.spot.y.toFixed(1),river:Fishing.river(P.x,P.z),street:Rebuild.nearestStreet(P.x,P.z)[0]}},id);
    assert.equal(o.near,'fish-'+id,JSON.stringify(o));
    await E(()=>{key('keydown');key('keyup');tick(40);if(!Fishing.on)throw Error('no cast: '+document.querySelector('#toasts')?.innerText+' '+document.querySelector('dialog[open]')?.innerText);});
    Object.assign(o,await E(()=>{const F=Fishing.on;return{st:F.st,cast:+Math.hypot(F.tx-F.x0,F.tz-F.z0).toFixed(1),water:+F.ty.toFixed(1)}}));assert.equal(o.st,'wait');
    if(shots){await E(()=>pic());await p.screenshot({path:`${shots}/${id}.png`})}
    Object.assign(o,await E(()=>{const r=Math.random;Math.random=()=>.5;try{Fishing.on.wait=0;tick(2);const bite=Fishing.on.st;key('keydown');tick(1);key('keyup');const k=Fishing.on?.k,lb=Fishing.on?.lb;tick(10);return{bite,k,lb}}finally{Math.random=r}}));assert.equal(o.bite,'bite');assert.ok(o.k,'nothing hooked');
    if(shots&&id==='banks'){await E(()=>{key('keydown');tick(20);pic();key('keyup')});await p.screenshot({path:`${shots}/${id}-reel.png`})}
    Object.assign(o,await E(()=>{const c=Ride.cash,n=reel();return{sec:+(n*.033).toFixed(0),paid:Ride.cash-c,here:Game.save.fish.at}}));if(shots&&id==='banks'){await E(()=>{tick(4);pic()});await p.screenshot({path:`${shots}/${id}-catch.png`})}
    const back=await E(()=>{const P=Game.P,x=P.x,z=P.z;tick(5);return{on:!!Fishing.on,walk:Hero.stat('walk')}});
    assert.ok(o.paid>0&&o.here[id]===1&&!back.on&&back.walk>1,JSON.stringify({...o,...back}));assert.equal(errors.length,n,errors.slice(n).join('\n'));console.log('ok ',id,JSON.stringify(o))
   }catch(e){bad++;console.log('BAD',id,String(e.message).slice(0,900))}
  }
  if(!only||only.includes('rules')){
   at='rules';const r=await E(async()=>{
    const k='fish-banks';while(Rebuild.loading||!await Quests.go(k))await rest(50);for(let i=0;i<40&&!Quests.by[k].g;i++){tick(3);await rest(30)}await Quests.go(k);tick(8);
    const cast=()=>{for(let i=0;i<60&&!Fishing.on;i++){tick(8);document.querySelector('#friend[open] .row button')?.click();Fishing.start()}tick(40)},out={};
    cast();Fishing.fight('striper');key('keydown');tick(300);key('keyup');out.snap=!Fishing.on;
    cast();Fishing.fight('sunfish');tick(300);out.slack=!Fishing.on;out.none=Object.keys(Game.save.fish.n).length;
    cast();Guns.equip(Game.arms().find(w=>GUN[w]));tick(3);out.gun=!Fishing.on;Guns.equip('hands');tick(2);
    // By itself and away from a sign, and a walk away ends it.
    cast();key('keydown','KeyW');tick(20);key('keyup','KeyW');out.walk=!Fishing.on;
    const c=Ride.cash;let tries=0;for(const f in FISH)for(let i=0;i<12&&!Game.save.fish.n[f];i++){tries++;cast();Fishing.fight(f);reel()}
    out.kinds=Object.keys(Game.save.fish.n).length;out.tries=tries;out.all=Game.save.fish.all;out.paid=Ride.cash-c;return out});
   await p.waitForTimeout(100);if(shots){await E(()=>{document.querySelector('#friend[open] .row button')?.click();Fishing.log()});await p.waitForTimeout(200);await p.screenshot({path:shots+'/log.png'})}
   console.log(JSON.stringify(r));assert.ok(r.snap&&r.slack&&r.gun&&r.walk&&r.none===0&&r.kinds===10&&r.all===1&&r.paid>1000);
   // What a reload would read back. Reloading itself hangs in headless Chromium after this many frames, also without this file.
   const back=await E(()=>{Ride.store();const f=Ride.FIELDS.fish(JSON.parse(localStorage.getItem(Ride.key)).save.fish);return Object.keys(f.n).length+f.all});assert.equal(back,11);console.log('ok  rules')
  }
 }catch(e){bad++;console.log('BAD',at,e.message)}finally{await b.close()}
 for(const e of new Set(errors))console.log('ERROR',e);process.exit(bad||errors.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
