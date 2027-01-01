/* Jobs, deliveries and races on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/jobs.cjs [PORT] [PICTURE FOLDER] [IDS,WITH,COMMAS]
   Goes to each one, starts it and takes it to the end by jumping from mark to
   mark, then checks the pay. Nothing is really walked or driven. Give some ids
   to split it into runs side by side; "deliveries" is one of them. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,shots='',ids='']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];let at='boot',bad=0;
 try{
  const p=await (await b.newContext({viewport:{width:960,height:540}})).newPage();p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(at+': '+m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  await p.goto(`http://127.0.0.1:${port}/?noparks`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report')&&Traffic.ready,null,{timeout:180000});
  await p.evaluate(()=>{
   window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false;
   window.rest=ms=>new Promise(f=>setTimeout(f,ms));window.said=[];const t=UI.toast;UI.toast=function(a,b,c){said.push(a+' / '+b);return t.call(this,a,b,c)};
   // Put the player, or the car they drive, somewhere, and wait for the land there.
   window.put=async(x,z)=>{await Geography.near(x,z);const v=Driver.on;
    // nose along the lane, or the car stands across it in the parked ones
    if(v&&Traffic.ready){let d=9,o={};for(const i of Traffic.near(x,z,9)){const e=Traffic.edge(i);for(let u=0;u<e.L;u+=2){Traffic.at(e.lanes[0],u,o);const k=Math.hypot(o.x-x,o.z-z);if(k<d){d=k;v.h=v.rd.h=o.a+Math.PI}}}}
    for(let i=0;i<60;i++){Game.P.x=x;Game.P.z=z;if(v){v.x=x;v.z=z;v.rd.vx=v.rd.vz=0}tick(1);if(FriendKit.loaded(x,z))break;await rest(30)}
    const y=FriendKit.ground(x,z);if(y!==null){Game.P.y=y;if(v)v.h0=y;else{const o=Rebuild.land(x,y+1,z);if(o){Game.P.x=o.x;Game.P.z=o.z;Game.P.y=o.y;Rebuild.level=o.level}}}tick(2)};
   window.play=async(run,most=45)=>{const c0=Ride.cash,n0=said.length;run();for(let i=0;i<40&&!Miss.on;i++){await rest(50);tick(2)}if(!Miss.on)return{fail:'never started',said:said.slice(n0)};let hops=0,peek=0,first=Miss.on.n;
    for(;Miss.on&&hops<most;hops++){await rest(UI.fading?900:20);const race=Miss.on?.race;if(!Miss.on)break;if(Hud.paused)document.getElementById('pause').close();if(race)tick(100);const m=Quests.errand;if(m){await put(m.x,m.z);for(let i=0;i<14&&Marks.a.some(q=>q.tag==='miss'&&q.y===null);i++){tick(3);await rest(15)}const q=Marks.a.find(q=>q.tag==='miss');if(q&&!race){await put(q.x,q.z)}if(q&&!Driver.on){Game.P.x=q.x;Game.P.z=q.z;Game.P.y=q.y??Game.P.y;tick(2)}}
     if(CityJobs.shift?.kids)peek++;tick(CityJobs.shift?.hold?110:4);const c=document.querySelector('#friend[open] .row button');if(c)c.click();tick(2)}
    const left=!!Miss.on,q_=Marks.a.find(q=>q.tag==='miss'),v_=Driver.on,where=left&&{txt:Miss.on.txt,mark:q_&&[q_.x,q_.y,q_.z,q_.snap],me:[Game.P.x,Game.P.y,Game.P.z],v:v_&&[v_.v,v_.rd.ay],hold:CityJobs.shift?.hold,ht:CityJobs.shift?.ht,open:[...document.querySelectorAll('dialog[open],#wheel')].map(e=>e.id+' '+e.innerText.slice(0,80)),fading:UI.fading,paused:Hud.paused,street:FriendKit.onStreet()};if(left)Miss.fail('test');return{n:first,hops,left,where,peek,paid:Ride.cash-c0,said:said.slice(n0).slice(-3),mates:Mates.a.length,errand:!!Quests.errand,driving:!!Driver.on}}
  });
  const all=await p.evaluate(()=>[...Object.keys(JOB85),...Object.keys(SHIFTS),...RACES.map(r=>r.id),'deliveries']);
  for(const id of all){
   if(ids&&!ids.split(',').includes(id))continue;at=id;const n=errors.length;let o;
   try{
    if(id==='deliveries'){
     await p.evaluate(()=>Quests.go('ninth').then(v=>v||Quests.go(Quests.list.find(q=>q.kind==='food').id)));
     o=[];for(const k of['bag','local','rush','round'])o.push(await p.evaluate(k=>play(()=>CityJobs.deliver(Quests.list.find(q=>q.kind==='food'&&q.spot)||Quests.list.find(q=>q.kind==='food'),k)),k));
     for(const q of o)assert.ok(!q.left&&!q.fail&&q.paid>0,JSON.stringify(q))
    }else{
     const spot=await p.evaluate(async id=>{const ok=await Quests.go(id);for(let i=0;i<60&&!Quests.by[id].g;i++){if(Hud.paused)document.getElementById('pause').close();tick(6);await rest(20)}const q=Quests.by[id];if(q.spot){const s=q.spot;await put(s.x+Math.sin(s.a)*2.4,s.z+Math.cos(s.a)*2.4);Game.P.yaw=s.a;tick(8)}return{ok,seen:!!q.g,near:Quests.near?.id,off:q.spot?Math.round(Math.hypot(q.spot.x-q.x,q.spot.z-q.z)):null}},id);
     assert.ok(spot.ok&&spot.seen,'not on the street '+JSON.stringify(spot));
     if(shots){await p.evaluate(()=>{window.renderFrame=draws;tick(2);window.renderFrame=()=>{}});await p.screenshot({path:`${shots}/${id}.png`})}
     const mini=await p.evaluate(id=>JOB85[id]?.mg,id);
     if(mini){
      await p.evaluate(id=>CityJobs.start(id),id);await p.waitForSelector('#card #mgo',{timeout:4000});await p.click('#mgo');
      o=await p.evaluate(async()=>{tick(20);const c=Ride.cash;Mini.S.score=1e5;Mini.finish();tick(5);await rest(100);document.querySelector('#card #mok,#card .big')?.click();await rest(50);tick(3);return{paid:Ride.cash-c,left:MiniHost.on,said:said.slice(-1)}})
     }else o=await p.evaluate(id=>play(()=>CityJobs.start(id)),id);
     o.spot=spot;assert.ok(!o.left&&!o.fail&&o.paid>0,JSON.stringify(o));assert.ok(!o.errand&&!o.mates,'something was left behind '+JSON.stringify(o))
    }
    assert.equal(errors.length,n,errors.slice(n).join('\n'));console.log('ok ',id,JSON.stringify(o))
   }catch(e){bad++;console.log('BAD',id,String(e.message).slice(0,900));await p.evaluate(()=>{if(Miss.on)Miss.fail('test');if(MiniHost.on)MiniHost.leave();if(Driver.on)Driver.leave()}).catch(()=>{})}
  }
 }finally{await b.close()}
 for(const e of errors)console.log('ERROR',e);process.exit(bad||errors.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
