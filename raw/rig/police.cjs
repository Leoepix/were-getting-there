/* How the police find, chase and lose the player, with "python3 play.py PORT" running:
     node raw/rig/police.cjs [PORT] [START] [FOLDER for pictures]
   ONLY=know,search,seen,block,heli picks parts; they don't need each other.
   No witness means no heat; a caller brings one car from out of sight, and none
   when they are put down; running round corners ends it; the helicopter flies a
   high circle over the roofs and loses somebody under cover. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,start='clarion',shots]=process.argv,only=(process.env.ONLY||'know,search,seen,block,heli').split(',');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:shots?{width:1280,height:720}:{width:160,height:100}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{if(String(f).includes('frame'))window.frame=f;return window.held?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks&start=${start}`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:100000});
  await p.evaluate(()=>{window.held=true;window.real=renderFrame;window.renderFrame=()=>{};let t=performance.now();window.tick=n=>{for(let i=0;i<n;i++)frame(t+=1000/30)};W.day=.5;W.weather='clear';Hero.god=1;Trouble.on=false;tick(200)});
  const say=(k,o)=>console.log(k,JSON.stringify(o)),shot=async n=>{if(!shots)return;await p.evaluate(()=>{window.renderFrame=real;tick(1);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${n}.png`})};
  // Who knows about it.
  if(only.includes('know')){
  const know=await p.evaluate(()=>{
   const o={},P=Game.P,cops=()=>{for(const q of [...Crowd.a])if(q.cop)Crowd.drop(q)};
   Crowd.amount=0;Crowd.clear();tick(5);Police.crime(1,'Test');tick(5);o.alone=[Police.n,Police.status.state];
   const put=()=>{Crowd.amount=1;tick(150);cops();const q=Crowd.a.filter(q=>q.civ&&!q.cop&&q.up&&q.hp>0).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];for(const k of [...Crowd.a])if(k!==q)Crowd.drop(k);Crowd.amount=.0001;Crowd.a.includes(q)||Crowd.a.push(q);Object.assign(q,{x:P.x+2,y:P.y,z:P.z+1,mode:'stand',until:99,talk:0,hold:0,pal:null,keep:1});return q};
   let q=put();Police.crime(1,'Test');o.call=Police.status.state;q.hp=0;tick(5);o.cut=[Police.n,Police.status.state];
   q=put();Police.crime(1,'Test');let i=0;while(!Police.n&&i++<400)tick(1);o.after=+(i/30).toFixed(1);o.heat=Police.n;return o
  });say('witness',know);assert.deepEqual(know.alone,[0,'none']);assert.equal(know.call,'call');assert.deepEqual(know.cut,[0,'none']);assert.equal(know.heat,1);
  }
  // One car, from far off; it finds nobody and goes.
  if(only.includes('search')){
  const search=await p.evaluate(()=>{
   const o={first:null,most:0,states:[]},P=Game.P;Police.clear();Crowd.amount=0;tick(2);const x=P.x,z=P.z;Police.set(2);const real=Hero.inside;let i=0;
   for(;i<30*150&&Police.n;i++){if(i===60)Hero.inside=()=>true;tick(1);const c=Police.cars[0];if(c&&!o.first)o.first=[+(i/30).toFixed(1),Math.round(Math.hypot(c.x-P.x,c.z-P.z))];o.most=Math.max(o.most,Police.cars.length);const s=Police.status.state;if(o.states.at(-1)!==s)o.states.push(s)}
   Hero.inside=real;o.over=+(i/30).toFixed(1);o.n=Police.n;Police.clear();return o
  });say('search',search);assert.equal(search.n,0,'never gave up');assert.ok(search.first[1]>100);assert.ok(search.most<=2);
  }
  // In plain sight they come, spread out and don't let go.
  if(only.includes('seen')){
  const seen=await p.evaluate(()=>{
   const o={},P=Game.P;Police.set(3);let i=0,s=0;for(;i<30*60;i++){tick(1);if(Police.status.state==='seen')s++;if(s>30*12)break;if(Police.status.state==='held')break}
   o.secs=+(i/30).toFixed(1);o.state=Police.status.state;o.cars=Police.cars.length;o.men=Police.men.length;o.angles=Police.men.filter(m=>m.los).map(m=>[Math.round(Math.hypot(m.x-P.x,m.z-P.z)),Math.round(Math.atan2(m.x-P.x,m.z-P.z)*57.3)]);return o
  });say('seen',seen);await shot('chase');
  }
  // Two cars across the street ahead of a fast car.
  if(only.includes('block')){
  const block=await p.evaluate(()=>{
   const P=Game.P,o={};Police.clear();const L=Walkways.net(P.x,P.z),A=L.p[L.at(P.x,P.z)],B=L.p[A.to[0]],a=Math.atan2(B.x-A.x,B.z-A.z);Police.set(3);
   const v=Driver.spawn('commuter',{x:A.x,z:A.z,y:P.y,yaw:a+Math.PI});Driver.enter(v);
   for(const s of[1,-1]){v.rd.vx=Math.sin(a)*15*s;v.rd.vz=Math.cos(a)*15*s;v.v=15;if(o.ok=Police.kit.block())break}
   const C=Police.cars.filter(c=>c.block);o.driving=!!Driver.on;o.at=C.map(c=>[Math.round(Math.hypot(c.x-P.x,c.z-P.z)),Math.round(Math.abs(angDiff(c.a,a))*57.3)]);o.gap=C.length>1?+Math.hypot(C[0].x-C[1].x,C[0].z-C[1].z).toFixed(1):0;v.rd.vx=v.rd.vz=v.v=0;tick(60);o.crew=Police.men.filter(m=>C.includes(m.car)).length;Driver.leave(false);Police.clear();return o
  });say('block',block);assert.ok(block.ok&&block.crew>=3)
  }
  if(only.includes('heli')){
  const heli=await p.evaluate(()=>{
   const P=Game.P,o={};Police.clear();tick(5);Heavy.call('heli');Police.on&&0;const h=Heavy.helis[0],r=[],up=[],ms=[];let saw=0,lit=0,min=1e9;
   for(let i=0;i<30*60&&Heavy.helis.length;i++){for(const c of [...Police.men,...Police.cars])c.los=false;const t=performance.now();tick(1);ms.push(performance.now()-t);if(i<300)continue;r.push(Math.hypot(h.x-h.cx,h.z-h.cz));up.push(h.y-P.y);min=Math.min(min,h.y-Heavy.roof(h.x,h.z,4));if(h.los)saw++}
   const mm=a=>[Math.min(...a),Math.max(...a)].map(Math.round);o.radius=mm(r);o.above=mm(up);o.clear=Math.round(min);o.saw=Math.round(saw/r.length*100)+'%';ms.sort((a,b)=>a-b);o.ms=[ms[ms.length>>1],ms[ms.length*.99|0]].map(v=>+v.toFixed(1));return o
  });say('helicopter',heli);assert.ok(heli.clear>8,'too close to a roof');assert.ok(heli.above[0]>70);
  if(shots){await p.evaluate(()=>{const h=Heavy.helis[0],P=Game.P;if(h){P.yaw=Math.atan2(-(h.x-P.x),-(h.z-P.z));P.pitch=.75;tick(1)}});await shot('helicopter');await p.evaluate(()=>{W.day=.98;Game.P.pitch=.1;tick(20)});await shot('night')}
  // With the officers gone, a roof over the head is enough for the helicopter.
  const lose=await p.evaluate(()=>{
   const real=Hero.inside;Hero.inside=()=>true;let i=0;for(;i<30*90&&Police.n;i++)tick(1);Hero.inside=real;const o={n:Police.n,secs:+(i/30).toFixed(1)};tick(30*25);o.helis=Heavy.helis.length;Police.clear();Heavy.clear();tick(5);o.light=W.spot.intensity;o.left=W.scene.children.filter(m=>/^(Patrol car|Officer|Police helicopter|Searchlight)$/.test(m.name)).length;return o
  });say('lose',lose);assert.equal(lose.n,0);assert.equal(lose.helis,0);assert.equal(lose.left,0);assert.equal(lose.light,0,'searchlight left on');
  }
  assert.deepEqual(errors,[]);console.log('Police passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
