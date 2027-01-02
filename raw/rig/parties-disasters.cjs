/* House parties, raves, car meets and the six disasters, with "python3 play.py PORT" running:
     node raw/rig/parties-disasters.cjs [PORT] [parties,meets,disasters,natural]
   Starts each, lives through it the way its own hint says and the wrong way, and
   lets them come by themselves for a while. One after another, or each part on its own. */
const {chromium}=require('playwright'),[,,port=8172,only='parties,meets,disasters,natural']=process.argv;
const LIB=()=>{
 window.held=true;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;
 window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};window.rest=ms=>new Promise(f=>setTimeout(f,ms));
 window.run=async(s,f)=>{for(let t=0;t<s*30;t+=3){tick(3);if(f?.())return true;if(t%15===0)await rest(1)}return false};
 window.key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c,bubbles:true}));
 window.P=Game.P;window.dist=Events.dist;for(const k in Events.NAMES)Events.S().off[k]=1;
 window.at=async(la,lo)=>{if(Driver.on)Driver.leave();Events.clear();const [x,z]=CityScale.project(la,lo);await Rebuild.go({x,z});for(let i=0;i<400&&Rebuild.loading;i++){tick(1);await rest(30)}for(let i=0;i<40;i++){tick(1);await rest(30)}};
 window.look=(e,d)=>{const s=Rebuild.land(e.x+Math.sin(e.q.out)*d,e.y+1,e.z+Math.cos(e.q.out)*d);P.x=s.x;P.y=s.y;P.z=s.z;Rebuild.level=s.level;tick(3)};
 window.alone=()=>{for(const c of[...Traffic.a])if(dist(c,P)<14)Traffic.remove(c)};
 window.left=()=>W.scene.children.filter(c=>c.name==='Event').length+Tunes.parties.size+Traffic.shut.length;
 window.ok=(v,t)=>{if(!v)throw Error(t)};Trouble.on=false;Police.on=false;Hero.god=1;W.day=.5
};
const TESTS={
 parties:async()=>{
  const out=[];for(const [n,la,lo,k] of[['South Philadelphia',39.9265,-75.1605,'house'],['Ardmore',40.0065,-75.2860,'house'],['Kensington',39.9905,-75.1190,'rave']]){
   await at(la,lo);for(let i=0;i<3;i++){Parties.start(k,true);ok(await run(10,()=>Parties.on),k+' found no place in '+n);const e=Parties.on;ok(e.D.kinds.test(e.b.kind),k+' at a '+e.b.kind);ok(e.L.length>=e.D.min,'nobody there');if(i<2)Parties.stop()}
   const e=Parties.on;look(e,3);Game.save.hp=40;const h=Parties.hand();ok(h,'no way to join');h[1]();ok(Game.save.hp>60&&!Parties.hand(),'no drink');ok(Tunes.on===e&&Tunes.title,'no song');
   if(k==='rave'){e.L[0].hp=e.L[0].max-1;tick(3);ok(!Parties.on&&e.L.filter(p=>p.fear).length>e.L.length*.8,'nobody ran')}else{e.left=1;ok(await run(3,()=>!Parties.on),'never ends')}ok(!left(),'something was left behind');out.push([n,k,e.L.length])}
  const gone=[];for(const t of new Set([...Tunes.list('house'),...Tunes.list('rave')]))for(const u of t.parts?.length?t.parts:[t.url])if(!(await fetch(u,{method:'HEAD'})).ok)gone.push(u);ok(!gone.length,'no file: '+gone);return out},
 meets:async()=>{
  const out=[];for(const [la,lo] of[[39.9560,-75.2250],[40.0420,-75.0550]]){
   await at(la,lo);Meets.start(true);ok(await run(10,()=>Meets.on),'no crossing');const e=Meets.on,n=[...StreetPlace.nodes.values()].find(n=>n.x===e.x&&n.z===e.z),free=l=>!e.cars.some(k=>(k.bay.x-e.x)*l.x+(k.bay.z-e.z)*l.z>0&&Math.abs((k.bay.x-e.x)*l.z-(k.bay.z-e.z)*l.x)<2.5),l=n.legs.find(free);ok(l,'both stunt cars and no street left');
   // drive in from down the street, through the gap in the crowd
   const x=e.x+l.x*26,z=e.z+l.z*26,v=Driver.spawn('muscle',{x,z,y:Rebuild.surface(x,z),yaw:Math.atan2(l.x,l.z),col:'#ff8a1a'});Driver.enter(v);ok(await run(8,()=>{alone();key('KeyW',Math.abs(v.v)<6);return dist(v,e)<2.5||!Meets.on})&&Meets.on&&e.joined,'could not drive in');
   key('KeyW',0);key('KeyS',1);await run(4,()=>Math.abs(v.v)<1);key('KeyS',0);
   key('KeyW',1);key('KeyS',1);key('KeyA',1);await run(6);for(const k of['KeyW','KeyS','KeyA'])key(k,0);ok(Meets.on&&e.total>100,'no points for a donut: '+e.total);const c=Ride.cash,t=Math.floor(e.total);e.left=.1;await run(1);ok(!Meets.on&&Ride.cash-c>=Math.min(300,Math.floor(t/15)),'not paid');ok(!left(),'something was left behind');out.push([e.name,e.L.length,t,Ride.cash-c]);Driver.leave()}
  // a car into the crowd
  await at(39.9560,-75.2250);Meets.start(true);ok(await run(10,()=>Meets.on),'no crossing');const e=Meets.on,turn=(p,k)=>Math.abs(angDiff(Math.atan2(p.x-e.x,p.z-e.z),Math.atan2(k.x-e.x,k.z-e.z))),p=e.L.find(p=>e.cars.every(k=>turn(p,k.bay)>.6&&turn(p,k)>.9)),d=dist(p,e),u=(p.x-e.x)/d,w=(p.z-e.z)/d,v=Driver.spawn('muscle',{x:p.x-u*4.5,z:p.z-w*4.5,y:e.y,yaw:Math.atan2(-u,-w),col:'#ff8a1a'});
  Driver.enter(v);v.rd.vx=u*13;v.rd.vz=w*13;key('KeyW',1);const r=await run(3,()=>!Meets.on);key('KeyW',0);ok(r&&e.fled&&e.L.filter(p=>p.fear).length>40,'nobody ran');await run(8);out.push(['hit',e.L.filter(p=>p.fear).length+' ran']);return out},
 disasters:async()=>{
  const out=[];Hero.god=0;const go=y=>{P.yaw=y;key('ShiftLeft',1);key('KeyW',1)};
  const live=async(id,f,o={})=>{
   await at(39.9265,-75.1605);for(const c of[...Traffic.a])Traffic.remove(c);Events.S().survived={};const h=Game.save.hp=Hero.stat('health');let far=0,y=0;for(let i=0;i<32;i++){const a=i*TAU/32,d=Guns.wall(V3(P.x,P.y+1,P.z),V3(-Math.sin(a),0,-Math.cos(a)),120);if(d>far){far=d;y=a}}
   P.yaw=y+(o.turn||0);if(o.car)Driver.enter(Driver.spawn('minivan',{x:P.x,z:P.z,y:P.y,yaw:y,col:'#888888'}));const c=Ride.cash,sky=W.weather;ok(Disasters.start(id),id+': '+Disasters.blocked());const e=Disasters.current;let low=h;ok(await run(45,()=>{if(!Disasters.current)return true;f?.(e,y);low=Math.min(low,Game.save.hp)}),id+' never ends');
   for(const k of['KeyW','ShiftLeft','Space'])key(k,0);const won=!!Events.S().survived[id],lost=Math.round(h-low);out.push([id+(o.car?' in a car':''),f||o.car?'dodged':'stood still',won?'survived':'down','-'+lost]);ok(!left()&&W.weather===sky,id+' left something behind');
   if(f||o.car){ok(won,id+': the hint does not save you');ok(lost<h*.6,id+': lost '+lost+' all the same');ok(Ride.cash-c>=30,id+' did not pay')}else ok(lost>=15,id+' is harmless');for(let i=0;i<60&&Hero.down;i++)await run(1)};
  const way={tornado:[(e,y)=>go(y),{turn:Math.PI/2}],volcano:[(e,y)=>go(y+Math.PI)],tsunami:[(e,y)=>go(y),{turn:Math.PI/2}],earthquake:[e=>{const d=Math.hypot(P.x-e.x,P.z-e.z)-e.radius;key('Space',e.t>0&&d<5&&d>-2)}],hurricane:[e=>{const q=Math.hypot(P.x-e.x,P.z-e.z)>4;P.yaw=Math.atan2(P.x-e.x,P.z-e.z);key('KeyW',q);key('ShiftLeft',q)}],hailstorm:[null,{car:1}]};
  for(const id in Disasters.types){await live(id);await live(id,...way[id])}return out},
 natural:async()=>{
  await at(39.9265,-75.1605);for(const k of['parties','meets','disasters'])delete Events.S().off[k];Skills.me()<2&&(Events.LEVEL.disasters=1);Disasters.rate('frequent');const seen={};let was={};
  for(let i=0;i<14;i++){await run(30,()=>{const now={party:Parties.on,meet:Meets.on,disaster:Disasters.current};for(const k in now)if(now[k]&&now[k]!==was[k])seen[k]=(seen[k]||0)+1;was=now});Hero.god=1}
  ok(seen.party&&seen.meet&&seen.disaster,'did not all come: '+JSON.stringify(seen));return seen}
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});let bad=0;
 await Promise.all(only.split(',').map(async k=>{
  const errors=[],p=await (await b.newContext({viewport:{width:640,height:360}})).newPage();p.on('pageerror',e=>errors.push(e.stack.split('\n').slice(0,4).join(' | ')));
  try{
   await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
   await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
   await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:240000});
   await p.evaluate(LIB);const r=await p.evaluate(TESTS[k]);console.log('ok ',k,JSON.stringify(r))
  }catch(e){bad++;console.log('BAD',k,String(e.message).split('\n').slice(0,4).join(' | '))}
  for(const e of new Set(errors)){bad++;console.log('ERROR',k,e)}await p.context().close()
 }));await b.close();process.exit(bad?1:0)
})();
