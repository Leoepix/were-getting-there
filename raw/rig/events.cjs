/* The random events of js/events.js, with "python3 play.py PORT" running:
     node raw/rig/events.cjs [PORT] PART [PICTURE FOLDER]
   ONLY='cat|smash' in front runs only the steps whose names match.
   PART: neighbors | marks | scenes | fights | trains | traffic | suburbs | hurt | alone
   A simple player that only uses keys walks up to each event, presses E and
   does what it asks. alone: nothing is started by hand, the player walks about
   and the events have to come, and go, by themselves. Run the parts side by
   side. Parties, car meets and disasters are not in here. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,part='neighbors',shots='']=process.argv;
const SPOTS={neighbors:[39.9592,-75.1745],marks:[39.9394,-75.1578],scenes:[39.9493,-75.1646],fights:[39.9601,-75.2246],trains:[39.9592,-75.1745],traffic:[39.9496,-75.1645],hurt:[39.9592,-75.1745],alone:[39.9394,-75.1578]};
function lib(){
 const P=Game.P,E=Events;
 window.D=(a,b=P)=>Math.hypot(a.x-b.x,a.z-b.z);window.U_=()=>U.time.value;
 const key=window.key=(c,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:c,key:c.replace('Key','').toLowerCase(),bubbles:true,cancelable:true}));
 window.press=c=>{key(c);key(c,false);tick(2)};
 // f is asked every frame for up to sec seconds of the game's time
 const until=window.until=async(f,sec=20,each)=>{for(let i=0;i<sec*30;i++){if(Hud.paused)document.getElementById('pause')?.close?.();const r=f();if(r)return r;each?.(i);tick(1);if(i%6===0)await rest(1)}return f()||false};
 // walks there: straight at it, and sideways for a moment when something is in the way
 window.walk=async(q,stop=1.5,sec=60,each)=>{const at=typeof q==='function'?q:()=>q;let last=[P.x,P.z],side=0,bend=0;key('KeyW');key('ShiftLeft');
  const ok=await until(()=>{const t=at();return !t||D(t)<stop},sec,i=>{const t=at();if(!t)return;each?.(i);let a=Math.atan2(P.x-t.x,P.z-t.z);if(i%15===14){if(Math.hypot(P.x-last[0],P.z-last[1])<.7){side=20+Math.random()*25|0;bend=(Math.random()<.5?-1:1)*(1+Math.random()*.9)}last=[P.x,P.z]}if(side-->0)a+=bend;P.yaw=a;P.pitch=0});
  key('KeyW',false);key('ShiftLeft',false);return !!ok};
 // hits whoever comes close, twice a second
 window.fists=i=>{if(i%3===0){const g=E.goons.filter(g=>g.up).sort((a,b)=>D(a)-D(b))[0];if(g&&!Trains.ride&&!Metro.ride&&!Driver.on){P.yaw=Math.atan2(P.x-g.x,P.z-g.z);key('KeyW',D(g)>2)}else key('KeyW',false)}for(const g of E.goons)if(g.up&&i%15===0&&D(g)<3)g.struck({dmg:22,part:'chest',d:V3(Math.sin(g.a),0,Math.cos(g.a))})};
 window.to=async(la,lo)=>{const [x,z]=CityScale.project(la,lo);const r=await Rebuild.go({x,z,street:1});await until(()=>!Rebuild.loading,10);for(let i=0;i<20;i++){tick(4);await rest(20)}return r};
 window.line=()=>E.hand()?.[0]||'';
 // how many lines about E are on screen
 window.lines=()=>[...document.querySelectorAll('.ask,#act')].filter(e=>getComputedStyle(e).display!=='none'&&/^E/.test(e.textContent)).map(e=>e.textContent);
 window.only=(...on)=>{E.S().off={};for(const k in E.NAMES)if(!on.includes(k))E.S().off[k]=1;E.S().rate='off'};
 window.ours=()=>W.scene.children.filter(m=>m.name==='Event'||m.name==='Goon').length;
}
const RUN={
 neighbors:`const N=E.Neighbors;for(const k of Object.keys(N.KIND))await one(k,async()=>{N.spawn(k,true);ok(await until(()=>N.on,15),'no place for it');const o=N.on,c=Ride.cash,far=D(o)|0;
  ok(await walk(()=>N.on&&(N.on.car||N.on),o.D.r*.8,45),'never reached');tick(/turkey|cart/.test(k)?1:8);ok(line()===o.D.act,'E says '+line());ok(lines().length===1,'lines: '+lines());await snap(k);press('KeyE');
  if(k==='flat')for(let i=0;i<4&&N.on;i++){await until(()=>{const s=document.querySelector('#nuts').style,g=n=>parseFloat(s.getPropertyValue(n));return g('--at')>g('--lo')+2&&g('--at')<g('--lo')+g('--w')-2},20);press('KeyE')}
  ok(!N.on,'not finished');ok(Ride.cash-c>=12,'not paid');tick(30);return far+' m away, $'+(Ride.cash-c)})`,
 marks:`const M=E.Marks;for(const k of Object.keys(M.KIND))await one(k,async()=>{M.clear();tick(3);M.spawn(k,true);const e=await until(()=>M.a[0],15);ok(e,'no place for it');const c=Ride.cash,far=D(e)|0;
  ok(await walk(e,2.6,60),'never reached, '+(D(e)|0)+' m left at '+[P.x|0,P.z|0]);tick(8);ok(line()===e.D.act,'E says '+line());ok(lines().length===1,'lines: '+lines());await snap(k);press('KeyE');let s='';
  if(k==='minutes')while(E.mission){window.got=E.mission.txt+' with '+(E.mission.t|0)+' s left';const o=W.scene.children.filter(m=>m.isMesh&&!m.name&&m.material===MAT.vc&&D(m.position,e)<21&&Math.abs(m.position.y-P.y-1)<2).sort((a,b)=>D(a.position)-D(b.position))[0];if(!o)break;await walk(()=>o.parent&&E.mission?o.position:null,1.2,15)}
  if(k==='rush'){s=E.mission.txt+', '+(D(E.mission)|0)+' m in '+Math.round(E.mission.t)+' s';// the walker knows no way round a block: put down near the corner, it walks the end
   const m=E.mission,o=Rebuild.land(m.x+(e.x-m.x)/D(m,e)*35,m.y+1,m.z+(e.z-m.z)/D(m,e)*35);// in hops: one long jump counts as travelling and ends the mission
   while(D(o)>1){const f=Math.min(1,90/D(o));P.x+=(o.x-P.x)*f;P.z+=(o.z-P.z)*f;P.y=o.y;tick(1)}P.y=o.y;await rest(500);await walk(()=>E.mission,10,40)}
  if(k==='meter')while(E.mission){await walk(()=>E.mission,.5,8);tick(2)}
  if(k==='show'){ok(Driver.on,'no car');key('KeyW');key('KeyS');await until(()=>!E.mission,20);key('KeyW',false);key('KeyS',false)}
  await until(()=>!E.fight,90,fists);ok(!E.mission&&!E.fight,'not finished');ok(Ride.cash-c>=4,'not paid: '+(window.got||''));if(k!=='party')ok(!M.a.length,'still there');if(Driver.on)Driver.leave();tick(30);return far+' m away, $'+(Ride.cash-c)+(s&&', '+s)});M.clear()`,
 scenes:`const S=E.Scenes;for(const [kind,k] of [...Object.keys(S.CRIMES).map(k=>['crime',k]),...[0,1,2,3,4].map(i=>['hate',i])])await one(kind+' '+k,async()=>{S.end();Driver.cars.filter(v=>v!==Driver.on).forEach(v=>Driver.remove(v));S.spawn(kind,k,true);const o=await until(()=>S.on,15);ok(o,'no place for it');const far=D(o)|0;if(o.D.car)ok(o.v,'no car');
  // the last steps along the sidewalk, where somebody walks by; put there if the way was blocked
  const q=o.q;await walk(()=>o.A,9,45);const by=[4,-4,5.5,-5.5].map(u=>({x:o.A.x+q.nx*.5+Math.sin(q.a)*u,z:o.A.z+q.nz*.5+Math.cos(q.a)*u})).map(c=>Rebuild.land(c.x,o.A.y+1,c.z)).filter(c=>c&&!collide({x:c.x,y:c.y+.6,z:c.z},.35)&&Math.abs(c.y-o.A.y)<.6&&D(c,o.A)<8);ok(by.length,'no room beside');for(const c of by){if(!await walk(c,1,8)){P.x=c.x;P.y=c.y;P.z=c.z}P.yaw=Math.atan2(P.x-o.A.x,P.z-o.A.z);tick(6);if(line())break}P.yaw=Math.atan2(P.x-o.A.x,P.z-o.A.z);tick(8);
  if(kind==='crime'){ok(line()==='Take a picture','E says '+line()+' from '+D(o.A).toFixed(1)+' m, '+[o.A.up,Crowd.a.includes(o.A),!!o.gone,o.bye,S.on===o,o.t|0]);ok(lines().length===1,'lines: '+lines());await snap(k);const n=Tips.s.ev.length;press('KeyE');ok(o.shot&&Tips.s.ev.length===n+1,'no evidence');let f='ran';await until(()=>!S.on&&!E.fight,45,i=>{if(E.fight)f='fought';fists(i)});ok(!S.on,'never ended');return far+' m away, '+f}
  ok(await walk(()=>o.V,2.4,20),'never reached');ok(line()==='Stand with them','E says '+line());await snap('hate'+k);press('KeyE');let f='';await until(()=>o.done&&!E.fight,60,i=>{if(E.fight)f=', fought';fists(i)});ok(o.done,'not settled');await until(()=>S.on!==o,40);ok(S.on!==o,'never ended');return far+' m away'+f})`,
 fights:`const hp=()=>Game.save.hp;for(const how of ['hit back','run','stand still','drive off'])await one(how,async()=>{Hero.god=0;Hero.heal();const c=Ride.cash,t=U_();let d=null;
  if(how==='drive off'){d=Driver.call('commuter')||Driver.on||Driver.cars.at(-1);if(d&&d!==Driver.on)Driver.enter(d);ok(Driver.on,'no car')}
  ok(E.Ambush.street(),'did not start');const k=new Set();if(how==='run'){key('KeyW');key('ShiftLeft')}if(d)key('KeyW');
  const done=await until(()=>!E.fight,how==='stand still'?60:80,i=>{for(const g of E.goons)k.add(g.k);if(how==='hit back')fists(i)});key('KeyW',false);key('ShiftLeft',false);
  ok(done,'never ended');if(how==='stand still')ok(Hero.down,'nobody hurt the player');const s=[...k].join()+', '+(U_()-t|0)+' s, health '+(hp()|0)+', $'+(Ride.cash-c);if(Driver.on)Driver.leave();await until(()=>!Hero.down&&!Rebuild.loading,12);tick(30);ok(!E.goons.length,'goons left');return s})`,
 trains:`for(const id of ['El','T1','B1','PATCO'])await one(id,async()=>{Hero.god=0;Hero.heal();const car=()=>Trains.ride||Metro.ride;for(let i=0;i<4&&!car();i++){await DevUI.ride(id);tick(20);await rest(300)}ok(car(),'not aboard: '+document.querySelector('#toasts')?.textContent);tick(30);const c=Ride.cash,t=U_();ok(E.Ambush.train(),'did not start');let off=0;const k=new Set();
  const done=await until(()=>!E.fight,60,i=>{for(const g of E.goons){k.add(g.k);if(Math.abs(g.y-P.y)>.6||D(g)>20)off++}fists(i);if(i===40)pics=1});ok(done,'never ended');ok(!off,off+' times outside the car');if(Hero.down)return 'knocked out by '+[...k]+' after '+(U_()-t|0)+' s';ok(Ride.cash>c,'not paid, '+[Hero.down,!!car(),Game.save.hp|0,E.goons.length,U_()-t|0,[...k]]);return [...k].join()+', '+(U_()-t|0)+' s'});
  // it also has to come without being called, after some stops
  await one('by itself',async()=>{only('trains');Hero.god=1;await DevUI.ride('El');const t=U_();ok(await until(()=>E.fight,70*60/10,()=>{if(Trains.ride||Metro.ride){const d=3;Trains.advance(d);Metro.advance(d)}}),'never came');return 'after '+(U_()-t|0)+' s of ten times the clock'})`,
 traffic:`only('traffic');const F=E.Fuss;await one('fed-up driver',async()=>{Hero.god=0;Hero.heal();const c=await until(()=>Traffic.a.filter(c=>c.box&&c.v>4&&D(c)<80&&D(c)>14).sort((a,b)=>D(a)-D(b))[0],40);ok(c,'no car');
   const o=Rebuild.land(c.x+Math.sin(c.a)*(c.L+13),c.y+1,c.z+Math.cos(c.a)*(c.L+13));ok(o,'no road');P.x=o.x;P.y=o.y;P.z=o.z;const t=U_();let m=0;ok(await until(()=>Hero.down,130,()=>{for(const q of Traffic.a)m=Math.max(m,q.fed||0)}),'nobody lost patience, '+m.toFixed(1)+' s');const s=U_()-t;await until(()=>!Hero.down&&!Rebuild.loading,12);return (s|0)+' s'});
  await one('daredevils',async()=>{Hero.god=1;F.chance=1;const L=new Set;await until(()=>L.size>2,90,()=>{for(const p of Crowd.a)if(p.dare)L.add(p)});F.chance=.01;ok(L.size>2,'only '+L.size);return L.size+' walked'})`,
 suburbs:`for(const [n,a,b] of [['Ardmore',40.0070,-75.2860],['Camden',39.9440,-75.1190],['King of Prussia',40.0890,-75.3880]])await one(n,async()=>{ok(await to(a,b),'not there');const no=[];
   const t=async(k,f,g,end)=>{end();f();if(!await until(g,5))no.push(k);end()};for(const k in E.Neighbors.KIND)await t(k,()=>E.Neighbors.spawn(k),()=>E.Neighbors.on,E.Neighbors.stop);for(const k in E.Marks.KIND)await t(k,()=>E.Marks.spawn(k),()=>E.Marks.a[0],E.Marks.clear);for(const k in E.Scenes.CRIMES)await t(k,()=>E.Scenes.spawn('crime',k),()=>E.Scenes.on,E.Scenes.end);ok(no.length<4,'no place for '+no);return 17-no.length+' of 17'+(no.length?', not '+no:'')})`,
 hurt:`// somebody in it is knocked over, and somebody is hit: the game has to go on, and the event to end
  const H={flat:()=>E.Neighbors.spawn('flat',true),hoagie:()=>E.Neighbors.spawn('hoagie',true),band:()=>E.Neighbors.spawn('band',true),rush:()=>E.Marks.spawn('rush',true),show:()=>E.Marks.spawn('show',true),shake:()=>E.Marks.spawn('shake',true),tag:()=>E.Scenes.spawn('crime','tag',true),hate:()=>E.Scenes.spawn('hate',0,true)};
  for(const k in H)for(const how of ['knocked over','hit'])await one(k+' '+how,async()=>{E.clear();tick(10);H[k]();const L=()=>Crowd.a.filter(p=>p.ev);ok(await until(()=>L().length,15),'no place for it');tick(10);const p=L().at(-1),n=ours();
   if(how==='hit'){p.hp-=10;Guns.hurt?0:0;Crowd.scare(p,{x:P.x,z:P.z,gun:1,far:60})}else Crowd.strike(p,20,V3(1,0,0),8,true);await until(()=>0,9,fists);await until(()=>!L().length&&!ours(),45,fists);if(E.fight)await until(()=>!E.fight,30,fists);const w=k==='hate'||k==='tag';ok(w||!L().length,L().length+' still in it');return ''});E.clear();tick(10);await one('all gone',async()=>{ok(!ours(),ours()+' left');return ''})`,
 alone:`await one('six minutes',async()=>{only('neighbors','marks','scenes','ambush','traffic');Hero.god=1;const seen={},t=U_();let most=0,goal=null,n=0;
   await until(()=>U_()-t>360,380,i=>{const k=E.Neighbors.on?.k||'';if(k)seen['neighbor '+k]=1;for(const e of E.Marks.a)seen['mark '+e.k]=1;const S=E.Scenes.on;if(S)seen['scene '+(S.k||'hate')]=1;if(E.fight)seen.fight=1;fists(i);most=Math.max(most,ours());
    if(!goal||D(goal)<4||i%600===0){const w=Walkways.near(P.x,P.z,120).filter(r=>r.sides?.length);if(w.length){const r=w[Math.random()*w.length|0];goal=Walkways.spot(r.sides[0],r.len/2,.5,{})}key('KeyW')}if(goal)P.yaw=Math.atan2(P.x-goal.x,P.z-goal.z)+(i%90>70?1:0)});key('KeyW',false);
   const L=Object.keys(seen);ok(L.some(k=>/^n/.test(k))&&L.some(k=>/^m/.test(k))&&L.some(k=>/^s/.test(k))&&seen.fight,'only '+L);E.clear();tick(5);ok(!ours(),ours()+' things left behind');return L.join(', ')+'; at most '+most+' things, '+Crowd.a.length+' people'})`
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];let bad=0;
 try{
  const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();p.on('pageerror',e=>errors.push(e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.exposeFunction('shoot',async n=>{if(shots)await p.screenshot({path:`${shots}/${n}.png`,timeout:90000}).catch(()=>console.log('no picture of',n))});await p.exposeFunction('report',(n,good,t)=>{if(!good)bad++;console.log(good?'ok  ':'BAD ',part,n,'·',t)});
  await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
  await p.evaluate(()=>{window.held=true;const draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};window.rest=ms=>new Promise(f=>setTimeout(f,ms));window.snap=async n=>{window.renderFrame=draws;tick(2);await shoot(n);window.renderFrame=()=>{}}});
  await p.evaluate(lib);
  await p.evaluate(([code,at,pick_,back])=>new (Object.getPrototypeOf(async()=>{}).constructor)('at','only_','back',`const P=Game.P,E=Events,ok=(v,t)=>{if(!v)throw Error(t)};let pics=0,at0=back;const rested=async()=>{await until(()=>!Hero.down&&!Rebuild.loading&&!E.fight,20);Hero.heal();if(at0===1){P.x=back.x;P.y=back.y;P.z=back.z;tick(5);await rest(200);tick(10)}};
   const one=async(n,f)=>{if(only_&&!new RegExp(only_).test(n))return;try{if(back)await rested();const r=await f();await report(String(n),true,r||'')}catch(e){await report(String(n),false,(e.message+(/^[A-Z]/.test(e.stack)&&e.name!=='Error'?' '+e.stack.split('\\n').slice(1,5).join(' | '):'')).slice(0,600))}};
   for(let i=0;i<60&&Skills.me()<12;i++)Skills.award(4000);Trouble.on=false;Police.on=false;Hero.god=1;only();tick(60);if(at)await to(...at);E.clear();if(back)back={x:P.x,y:P.y,z:P.z};${code}`)(at,pick_,back),[RUN[part],SPOTS[part],process.env.ONLY||'',part==='marks'||part==='scenes'?1:part==='trains'?2:0]);
  assert(!errors.length,errors.join('\n'))
 }catch(e){bad++;console.log('BAD ',part,e.message.slice(0,1500))}finally{await b.close()}
 process.exit(bad?1:0)
})();
