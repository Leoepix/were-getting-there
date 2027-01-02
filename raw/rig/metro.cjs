/* The El at 1:1: every street stair walked to a platform and back, a train
   boarded and ridden, and every drawn floor compared with the walked one.
   Serve the repository on 8172 first. PART=0/3 checks a third of the stops. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const base='http://127.0.0.1:'+(process.argv[2]||8172)+'/';
 const b=await chromium.launch({executablePath:process.env.CH,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:480,height:300}});
  p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({body:''}));
  await p.goto(base+'?start=69th');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street',null,{timeout:120000});
  const [part,of]=(process.env.PART||'0/1').split('/').map(Number);
  if(part===0)console.log('trains',await p.evaluate(()=>{
   // A whole cycle: no jumps, no two trains on one track closer than 200 m.
   let bad=[],prev=null;const n=Metro.stations.length;
   for(let k=0;k<2600;k++){
    Metro.advance(1);const all=Metro.states();
    for(const a of all)for(const c of all)if(a.k<c.k&&a.dir===c.dir&&Math.abs(a.s-c.s)<200)bad.push(['close',a.s|0,c.s|0]);
    if(prev)for(const a of all){const c=prev.find(q=>q.k===a.k);if(c&&Math.abs(a.s-c.s)>24)bad.push(['jump',a.s|0,c.s|0])}
    prev=all
   }
   return {n,trains:prev.length,bad:bad.slice(0,5),count:bad.length}
  }));
  const names=await p.evaluate(()=>Metro.stations.map(s=>s.name));
  for(let i=0;i<names.length;i++){
   if(i%of!==part||process.env.ONLY&&i!==+process.env.ONLY)continue;
   const r=await p.evaluate(async i=>{
    const st=Metro.stations[i],P=Game.P,out=[];
    const go=(s,v)=>{
     let stuck=0,last=1e9;
     for(let k=0;k<1500;k++){
      const [x,,z]=Metro.at(s,v),dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);
      if(d<.12)return true;
      const y=P.y;Rebuild.move(dx/d*Math.min(d,.1),dz/d*Math.min(d,.1));
      if(Math.abs(P.y-y)>.4)return 'step '+(P.y-y).toFixed(2);
      if(k%25===24){if(last-d<.2)return 'stuck '+[s-st.s,v,d,P.y].map(q=>q.toFixed(1));last=d}
     }
     return 'long'
    };
    for(const q of st.stairs)if(q.street){
     const foot=q.street>0?q.b:q.a,head=q.street>0?q.a:q.b,d=Math.sign(foot-head),m=(q.v0+q.v1)/2,g=Math.sign(m);
     const [x,,z]=Metro.at(foot+d*1.6,m);
     await Rebuild.start(0,['check',x,z,0,0,(q.street>0?q.yb:q.ya)]);
     const entry=(x,z)=>Rebuild.deckAt(x,z,P.y)??Rebuild.sample(x,z);
     P.y=entry(x,z);
     const e=Metro.at(foot,m),ground=entry(e[0],e[2]);
     let path;
     if(st.under){
      const w=st.stairs.find(w=>w.inner&&Math.sign(w.b-st.s)===q.d&&(st.island||Math.sign(w.v0+w.v1)===g)),wm=(w.v0+w.v1)/2,D=Math.sign(w.b-w.a);
      path=[[head,m],[head-d*1.3,m],[head-d*1.3,g*4],[w.b+D*1.2,g*4],[w.b+D*1.2,wm],[w.a-D*1.2,wm],[w.a-D*1.2,(st.island?0:g*(st.edge+.8))],[st.s,(st.island?0:g*(st.edge+.8))]]
     }else if(st.island)path=[[head+Math.sign(head-foot)*1.2,m],[head+Math.sign(head-foot)*1.2,2.5],[st.s,2.5]];
     else path=[[head-d*1.1,m],[head-d*1.1,g*(st.edge+.8)],[st.s,g*(st.edge+.8)]];
     path=[[foot,m],...path];
     let res=true;for(const w of path){res=go(...w);if(res!==true)break}
     if(res===true){for(const w of path.slice(0,-1).reverse()){res=go(...w);if(res!==true){res='back '+res;break}}
      if(res===true){res=go(foot+d*1.6,m);if(res===true&&Metro.on)res='still on the El'}}
     out.push([res,+(ground-(q.street>0?q.yb:q.ya)).toFixed(2)])
    }
    return out
   },i);
   const bad=r.filter(q=>q[0]!==true||Math.abs(q[1])>.3);
   console.log(bad.length?'FAIL':'ok',names[i],JSON.stringify(bad.length?r:r.length));if(bad.length)process.exitCode=1
  }
  if(part===0){
   const ride=await p.evaluate(async()=>{
    const P=Game.P,i=Metro.stations.findIndex(s=>s.name.startsWith('8th')),st=Metro.stations[i];
    const [x,y,z]=Metro.at(st.s,st.edge+.9,1.17);await Rebuild.start(0,['check',x,z,0,0,y]);Rebuild.move(.02,.02);
    let k=0,t;for(;k<4000;k++){Metro.update(.2,P);t=Metro.trains.find(t=>t.st===st&&t.dir>0&&t.open>.9);if(t)break}
    if(!t)return 'no train';
    const o=t.cars[2],door=-2,c=Math.cos(o.yaw),s=Math.sin(o.yaw),to=w=>[o.x+w*c+door*s,o.z-w*s+door*c];
    for(const w of[2.3,0]){const [a,b]=to(w);for(let j=0;j<900;j++){const dx=a-P.x,dz=b-P.z,d=Math.hypot(dx,dz);if(d<.12)break;Rebuild.move(dx/d*.1,dz/d*.1)}}
    if(!Metro.ride)return 'not aboard '+[P.x-o.x,P.z-o.z];
    let far=0,stops=[];for(let j=0;j<900;j++){Metro.update(.2,P);const r=Metro.ride;if(!r)return 'fell off';const n=Metro.trains.find(q=>q.k===r.k);if(n.st&&!stops.includes(n.st.name))stops.push(n.st.name);far=Math.max(far,Math.abs(Metro.locate(P.x,P.z).v));if(n.st?.name.startsWith('2nd')&&n.open>.9)break}
    const r=Metro.ride,q=r.pose,C=Math.cos(q.yaw),S=Math.sin(q.yaw);
    for(let j=0;j<60&&Metro.ride;j++)Rebuild.move(.1*C,-.1*S);
    return {stops,far,off:!Metro.ride,station:Metro.locate(P.x,P.z).s-Metro.stations[i+2].s}
   });
   console.log('ride',ride);assert(ride.off&&Math.abs(ride.station)<60)
  }
 }finally{await b.close()}
})();
