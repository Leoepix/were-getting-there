/* Songs at their moments, in a real page: node raw/rig/friend-songs.cjs (needs port 8123 free). Prints what played where. */
const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{const srv=spawn('node',['raw/rig/srv.js']);await new Promise(r=>setTimeout(r,700));
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{const p=await b.newPage({viewport:{width:480,height:300}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:8123/?plain');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='title'&&Game.T,null,{timeout:240000});await p.waitForTimeout(3000);
const r=await p.evaluate(async()=>{const o={};window.requestAnimationFrame=()=>0;const W8=ms=>new Promise(r=>setTimeout(r,ms));const go=async(s)=>{for(let i=0;i<s*6;i++){Game.step(.1);await W8(100)}};
 Snd.init();(0,eval)(await(await fetch('/raw/t2.js')).text());TT.start();const F=FRIENDS.theo;TT.at(F.x+1.5,F.z+1.5);UI.open=null;UI.card(null);Object.assign(Game.P,{x:F.x+1.5,z:F.z+1.5});await go(.5);o.mode=Game.mode;o.line95=!!LN['95'];o.st69=STOPS.filter(s=>s.name?.startsWith('69th St')).slice(0,3).map(s=>s.name);
 Pals.stage('theo',99);Pals.talk('theo');o.buttons=[...document.querySelectorAll('#talk button')].map(b=>b.textContent);[...document.querySelectorAll('#talk button')][1]?.click();await go(2);
 o.ask=[FriendSongs.current?.title,FriendSongs.playing,+FriendSongs.level.toFixed(2),FriendSongs.kind];
 Pals.talk('theo');o.off=document.querySelector('#talk button').textContent;document.querySelector('#talk button').click();await go(.5);o.stopped=FriendSongs.current;
 FriendSongs.play(FriendSongs.next('theo'),{kind:'ask',at:F});await go(1.5);Game.P.x+=80;await go(10);o.away=FriendSongs.current;
 Pals.finish('leo','t','x');await go(1);o.finish=[FriendSongs.current?.title,FriendSongs.playing,FriendSongs.level];UI.card(null);
 FriendSongs.stop();Game.toPlatform(stn('L','69th St Transit Center'));UI.open=null;await go(3);o.platform=[Game.mode,FriendSongs.current?.title];FriendSongs.stop();{const m=Game.mode,l=Game.line;Game.mode='train';Game.line=LN['95'];for(let i=0;i<30;i++){FriendSongs.tick(.1);await W8(20)}o.ride=FriendSongs.current?.title;FriendSongs.stop();Game.mode=m;Game.line=l}Pals.finish('gabe','t','x');o.none=FriendSongs.current;UI.card(null);
 FriendSongs.party('cj',()=>.5);await go(1);o.party=[FriendSongs.current?.title,+FriendSongs.level.toFixed(2)];FriendSongs.stop('party');
 try{Game.save.s8=Object.assign(s8(),{shell:1,end:1});Game.finale();for(let i=0;i<60;i++){try{Game.step(.05)}catch(e){o.stepErr=e.stack.slice(0,300)}await W8(100)}o.finale=[Game.mode,FriendSongs.current?.title,+FriendSongs.level.toFixed(2)]}catch(e){o.finErr=e.stack}
 return o});for(const t of await p.evaluate(()=>RADIO_CATALOG.map(t=>t.url)))if(await p.evaluate(u=>new Promise(r=>{const a=new Audio(u),end=v=>{a.onerror=null;a.removeAttribute('src');a.load();r(v)};a.onloadedmetadata=()=>end(a.duration>60);a.onerror=()=>end(false);setTimeout(end,5000,false)}),t)===false)errs.push('cannot play '+t);
r.friends=await p.evaluate(()=>Object.keys(FRIENDS).map(id=>id+': '+(FriendSongs.next(id)?.title||'none')));console.log(JSON.stringify(r,null,1),errs)}finally{await b.close();srv.kill()}})().catch(e=>{console.error(e);process.exit(1)})
