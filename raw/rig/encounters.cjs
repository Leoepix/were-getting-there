/* Fights the game starts, with "python3 play.py PORT" running:
     node raw/rig/encounters.cjs [PORT] [PICTURE FOLDER]
   Every goon and boss takes damage from aimed shots, close by too. Shooting them, and a while after, brings no
   police; shooting in the street still does. The pretzel and the hoagie are there from the start and hit. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,shots='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>errors.push(e.stack.split('\n').slice(0,4).join(' | ')));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks&start=clarion`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&Traffic.ready,null,{timeout:180000});
  const arms=await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance),P=Game.P;performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){if(Hud.paused)document.getElementById('pause').close();add+=33;frame(performance.now())}};
   Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;
   window.foes=()=>Guns.everyone().filter(q=>q.goon&&q.up);window.closest_=()=>foes().sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
   window.face=(q,n=12)=>{for(let j=0;j<n;j++){const c=W.cam.position,x=q.x-c.x,z=q.z-c.z;P.yaw=Math.atan2(-x,-z);P.pitch=Math.atan2(q.y+.75*(q.sc||1)-c.y,Math.hypot(x,z));tick(1)}};
   window.stop=()=>{FriendKit.lose();Events.clear();Police.clear();tick(3)};
   // Shoot whoever is nearest until the wave is over. Each entry: what, how far, how much it took.
   window.clean=(w,max=60)=>{const o=[];Guns.equip(w);tick(5);for(let i=0;i<max;i++){const q=closest_();if(!q){tick(50);if(!closest_())break;continue}const k=q.k||q.goon.k,h=q.hp;face(q);if(!q.up)continue;const d=Math.hypot(q.x-P.x,q.z-P.z);Game.save.mag[w]=12;Guns.press('fire');tick(1);Guns.press('fire',false);tick(5);o.push([k,+d.toFixed(1),Math.round(h-q.hp)])}return o};return Game.arms()});
  console.log('a new game carries',arms.join(', '));assert.deepEqual(arms,['hands','pistol','pretzel','hoagie']);
  const wave=async(name,go)=>{
   const o=await p.evaluate(async go=>{stop();eval(go);for(let i=0;i<80&&!closest_();i++){tick(10);await new Promise(f=>setTimeout(f,40))}const l=clean('pistol');tick(240);const r={l,left:foes().length,police:[Police.n,Police.status.state]};stop();return r},go),hit=o.l.filter(x=>x[2]>0).length;
   console.log(name,`${hit} of ${o.l.length} shots hit`,'left',o.left,'police',o.police.join(' '),'missed',JSON.stringify(o.l.filter(x=>!x[2])));
   assert.deepEqual(errors,[]);assert.ok(o.l.length>3&&hit>o.l.length*.7,name+' takes damage');assert.equal(o.left,0);assert.equal(o.police[0],0,name+': no police');assert.equal(o.police[1],'none',name+': nobody calls')
  };
  await wave('ambush',"Events.start(['cone','boot','pigeon','ticket','fan','honker'],{max:3})");
  await wave('street fight',"Game.streetFight(['cone','boot','pigeon','ticket','honker','ghost','fan'],{max:3})");
  await wave('Tow Crew',"Game.streetFight(['crewb','crewp','crews','crewr'],{max:3})");
  await p.waitForFunction(()=>!Rebuild.loading);
  const boss=await p.evaluate(()=>{const o={};for(const k of[...Object.keys(BOSSKEY).map(k=>BOSSKEY[k]),...Object.keys(LTS),'rita']){stop();if(k==='grid2')continue;/* nothing hurts him until his signal boxes are broken */Game.streetFight([],{boss:k,fix:1});tick(40);const q=closest_(),h=q.hp;let n=0;Guns.equip('pistol');for(let i=0;i<6;i++){const a=q.hp;face(q,8);Game.save.mag.pistol=12;Guns.press('fire');tick(1);Guns.press('fire',false);tick(6);if(q.hp<a)n++}o[k]=n}stop();return o});
  console.log('bosses, hits of 6',JSON.stringify(boss),errors.join('\n'));assert.deepEqual(errors,[]);for(const k in boss)assert.ok(boss[k]>0,k+' takes damage');
  const melee=await p.evaluate(()=>{const o={};for(const w of['pretzel','hoagie']){stop();Events.start(['cone'],{max:1});tick(60);Guns.equip(w);const q=closest_();let n=0;for(;n<20&&q.up;n++){for(let i=0;i<80&&Math.hypot(q.x-Game.P.x,q.z-Game.P.z)>1.7;i++)tick(1);face(q,3);const h=q.hp;Guns.press('fire');tick(1);Guns.press('fire',false);tick(w==='pretzel'?24:8);(o[w]??=[]).push(Math.round(h-q.hp));tick(10)}}stop();return o});
  console.log('melee',JSON.stringify(melee));assert.deepEqual(errors,[]);for(const w of['pretzel','hoagie'])assert.ok(melee[w].some(x=>x>0),w);
  const crime=await p.evaluate(()=>{stop();tick(220);Guns.equip('pistol');Game.P.pitch=.6;for(let i=0;i<4;i++){Game.save.mag.pistol=12;Guns.press('fire');tick(1);Guns.press('fire',false);tick(8)}tick(30);const r=[Police.n,Police.status.state];stop();return r});
  console.log('shooting with no fight on',crime.join(' '));assert.ok(crime[0]||crime[1]==='call','a crime without a fight');
  if(shots)for(const [n,w,chase] of[['pistol-first','pistol',false],['pistol-third','pistol',true],['pretzel-first','pretzel',false],['pretzel-third','pretzel',true],['hoagie-first','hoagie',false],['hoagie-third','hoagie',true],['parts','pistol',false],['aim','pistol',false],['parts-aim','pistol',false]]){
   await p.evaluate(([w,chase,parts,aim])=>{Game.P.pitch=-.05;Game.save.chase=chase;for(const k of['dot','quiet','mag','laser']){GunParts.own('pistol',k);GunParts.put('pistol',k,parts)}Guns.equip(w);Guns.press('aim',aim);tick(40);window.renderFrame=draws;tick(3);window.renderFrame=()=>{}},[w,chase,n.startsWith('parts'),n.endsWith('aim')]);
   await p.waitForTimeout(400);await p.evaluate(()=>{window.renderFrame=draws;tick(2);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})}
  console.log('ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
