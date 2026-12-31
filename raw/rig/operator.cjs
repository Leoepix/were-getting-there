/* Drives trains from the cab with the game's own pedals and doors: js/operator.js.
     node raw/rig/operator.cjs [PORT] [El,B1,PATCO,...]
   For each line: into the first car, E, a robot driver to the next stops, once with super speed,
   E again, then checks that the operator carries on without a jump. SHOTS=folder saves cab pictures. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,only]=process.argv,shots=process.env.SHOTS;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:960,height:600}});p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith(`http://127.0.0.1:${port}/`)?r.continue():r.fulfill({body:''}));
  await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:120000});
  await p.evaluate(()=>{window.draw=renderFrame;renderFrame=()=>{}});
  const lines=only?only.split(','):await p.evaluate(()=>{const seen=new Set(['El']);return['El',...Trains.plans.filter(q=>!seen.has(q.art)&&seen.add(q.art)).map(q=>q.id)]});
  for(const id of lines){
   const r=await p.evaluate(async id=>{
    const el=id==='El',src=el?Metro:Trains,P=Game.P,out={id,stops:[]},rest=ms=>new Promise(r=>setTimeout(r,ms));
    const at=el?Metro.pick():Trains.pick(id);if(!at)return{id,fail:'none running'};
    if(!await Rebuild.aboard(at,()=>el?Metro.aboard(at.k):Trains.aboard(id,at.k)))return{id,fail:'not aboard'};
    out.middle=src.ride.i>0&&Operator.take();                                  // must refuse outside the first car
    src.ride.i=0;src.ride.w=0;src.ride.u=-5;src.update(0,P);
    out.took=Operator.key('KeyE');const o=Operator.on.o;out.v0=+o.v.toFixed(1);
    let top=0,time=0,seen=null,jump=0;src.update(0,P);let px=P.x,pz=P.z;
    const drive=(keys,dt=.05)=>{const K=new Set(keys);Operator.update(dt,K);src.update(dt,P);if(Operator.phase!=='turn'&&!UI.fading)jump=Math.max(jump,Math.hypot(P.x-px,P.z-pz)-o.v*dt);px=P.x;pz=P.z;time+=dt};
    for(let n=0;n<60000&&out.stops.length<4;n++){
     if(Operator.phase==='turn'){out.turned=1;await rest(900);px=P.x;pz=P.z;continue}
     if(!Operator.on)return{...out,fail:'lost the controls'};
     const next=Operator.next,d=next?Operator.on.away(next):0,b=Operator.on.brk*.8;top=Math.max(top,o.v);
     const key=Operator.phase!=='run'?[]:o.v>Math.sqrt(Math.max(0,2*b*(d-.4)))||d<.6?['KeyS']:['KeyW'];
     drive(key,out.stops.length===1?.18:.05);
     if(Operator.phase==='dwell'&&seen!==Operator.on.at()&&o.open===1){seen=Operator.on.at();out.stops.push(Operator.on.label(seen));out.side=(el?Metro.trains.find(t=>t.k===src.ride.k):Trains.now.find(t=>t.k===src.ride.k&&t.q===src.ride.q)).sx}
    }
    out.top=Math.round(top*2.237);out.min=+(time/60).toFixed(1);out.jump=+jump.toFixed(2);
    // Let go under way: the train goes on from the same spot, near the same speed.
    for(let i=0;i<900&&!(Operator.phase==='run'&&o.v>8);i++){if(Operator.phase==='turn')await rest(900);drive(['KeyW'])}
    const v=o.v;let q=[src.ride.pose.x,src.ride.pose.z];Operator.key('KeyE');out.speeds=[];
    for(let i=0;i<60;i++){src.update(.1,P);const a=src.ride?.pose;if(!a){out.off=1;break}if(i%12===0)out.speeds.push(+(Math.hypot(a.x-q[0],a.z-q[1])/.1).toFixed(1));q=[a.x,a.z]}
    out.v=+v.toFixed(1);out.still=!!src.ride&&!Operator.on;return out
   },id);
   console.log(JSON.stringify(r));
   if(!r.fail){assert(r.took&&!r.middle&&r.stops.length===4&&r.still);assert(r.jump<.3,'jump '+r.jump);assert(Math.abs(r.speeds[0]-r.v)<3,'speed after letting go')}else process.exitCode=1;
   if(shots){await p.evaluate(()=>{const s=Trains.ride?Trains:Metro;s.ride.i=0;s.ride.u=-5;s.ride.w=0;s.update(0,Game.P);Operator.take();renderFrame=window.draw});await p.waitForTimeout(6000);await p.screenshot({path:`${shots}/cab-${id}.png`});await p.evaluate(()=>{renderFrame=()=>{};Operator.leave()})}
  }
 }finally{await b.close()}
})();
