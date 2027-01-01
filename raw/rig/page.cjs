/* The 1:1 map in a headless browser for the tests here: held frames (tick(n) runs them), no drawing, no traffic.
   rig(port, picture folder, async ({p, step, pic}) => …). In the page: tick, rest, E (the key), card (the open card's words),
   click (a button by its first words), hear (read a talk through), visit (a quest's spot), fly, calm, hop (reach the goal), said (toasts). */
const {chromium}=require('playwright');
module.exports=async(port,shots,run)=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),errors=[];let bad=0;
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>errors.push(e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&Traffic.ready,null,{timeout:180000});
  await p.evaluate(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){if(Hud.paused)document.getElementById('pause').close();add+=33;frame(performance.now())}};
   Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false;UI.fade=f=>Promise.resolve(f?.());window.rest=ms=>new Promise(f=>setTimeout(f,ms));window.said=[];const t=UI.toast;UI.toast=function(a,b,c){said.push(a+' / '+b);return t.call(this,a,b,c)};
   window.E=()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true}));
   window.top_=()=>document.querySelector('dialog[open]:not(#mini-host)')||(document.querySelector('#mini-host')?.open?document.querySelector('#card'):null);window.card=(n=160)=>{const d=top_();return d?d.innerText.replace(/\s+/g,' ').slice(0,n):null};
   window.click=w=>{const d=top_();const b=d&&[...d.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(w));if(!b)return false;b.click();return true};
   window.hear=async(w,n=30)=>{for(let i=0;i<n;i++){await rest(8);tick(1);const d=top_();if(!d)return true;if(w&&click(w))continue;const b=d.querySelectorAll('button');if(!b.length)return false;b[0].click()}return !card()};
   window.visit=async id=>{const q=Quests.by[id];await Quests.go(id);for(let i=0;i<80&&!q.g;i++){tick(4);await rest(20)}await Quests.go(id);tick(6);return !!q.g};
   window.fly=async o=>{for(let i=0;i<40;i++){if(await Rebuild.go(o))return true;tick(1);await rest(30)}return false};
   window.calm=async n=>{for(let i=0;i<n;i++){tick(1);for(let k=0;k<200&&Rebuild.loading;k++)await rest(20)}};
   window.hop=async()=>{const m=Marks.a.find(m=>m.tag==='miss');if(!m)return false;const v=Driver.on,to={x:m.x,z:m.z};for(let k=0;k<200&&Rebuild.loading;k++)await rest(20);await fly({n:'hop',...to,street:v?1:0});const y=FriendKit.ground(to.x,to.z)??Game.P.y;if(v){if(Driver.on!==v){Driver.cars.includes(v)||Driver.cars.push(v);Driver.enter(v)}Object.assign(v,to);if(v.rd)Object.assign(v.rd,{vx:0,vz:0})}Object.assign(Game.P,{...to,y});for(let i=0;i<40&&Marks.a.includes(m);i++){if(m.y!==null){if(v)Object.assign(v,{x:m.x,z:m.z});Object.assign(Game.P,{x:m.x,z:m.z,y:m.y})}await calm(3)}return !Marks.a.includes(m)}});
  const pic=async n=>{if(!shots)return;await p.evaluate(()=>{window.renderFrame=draws;tick(3);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})};
  const step=async(n,f,a)=>{const k=errors.length;try{const o=await p.evaluate(f,a);console.log(n,JSON.stringify(o)?.slice(0,1500));if(o?.bad||errors.length>k){bad++;console.log('BAD',n,errors.slice(k).join('\n').slice(0,2500))}return o}catch(e){bad++;console.log('BAD',n,String(e.message).slice(0,700))}};
  await run({p,pic,step});
 }catch(e){bad++;console.log('BAD',String(e.message).slice(0,500),errors.slice(0,3).join('\n'))}finally{await b.close()}
 console.log(bad?bad+' failed':'all ok');process.exitCode=bad?1:0
};
