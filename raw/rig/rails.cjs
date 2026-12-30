/* Every station but the El's, walked: from each platform to every other and up
   to the street by real moves. Then every stop of every line: each open door
   must have something to step onto. Serve the repository on 8172 first.
   PART=0/3 checks a third. ONLY=name checks matching stations. */
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});let bad=0;
 try{
  const p=await b.newPage({viewport:{width:320,height:200}});p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
  await p.goto('http://127.0.0.1:8172/');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});
  const [part,of]=(process.env.PART||'0/1').split('/').map(Number),only=process.env.ONLY;
  const n=await p.evaluate(()=>Stations.list.length);
  if(!process.env.DOORS)for(let i=0;i<n;i++){
   if(i%of!==part)continue;
   const r=await p.evaluate(async([i,only])=>{
    const st=Stations.list[i],P=Game.P;if(st.extra||!st.P.length||only&&!st.n.includes(only))return null;
    const S=.4,out={n:st.n,m:st.m,plats:st.P.length,streets:st.st.filter(q=>q.kind!=='i').length,miss:[]};
    const q0=st.P[0],m0=q0.c[q0.c.length>>1];
    await Rebuild.start(0,['t',st.c[0],st.c[1],0,0,m0[2]+q0.up]);Stations.stream({x:st.c[0],z:st.c[1]},true);
    // Where people arrive from: the foot of each way in.
    const ways=st.st.filter(q=>q.kind!=='i'&&!st.P.some(p=>p.pad.length&&q.kind==='r'&&Math.abs(q.y1-q.y0-.96)<.35&&q.hw>.9&&Stations.floor(q.x1+q.tx,q.z1+q.tz,q.y1,.3))).map(q=>{const e=[q.x1+q.tx*.9,q.z1+q.tz*.9];return {e,hit:false,kind:q.kind}});
    const goals=st.P.flatMap((p,k)=>{const o=[];for(const f of[.12,.5,.88]){const j=Math.round((p.c.length-1)*f),c=p.c[j],d=p.c[Math.min(j+1,p.c.length-1)],b=p.c[Math.max(0,j-1)],l=Math.hypot(d[0]-b[0],d[1]-b[1]),nx=-(d[1]-b[1])/l,nz=(d[0]-b[0])/l,v=(p.isl?1:p.g)*0;o.push({k,f,x:c[0]+nx*v,z:c[1]+nz*v,y:c[2]+p.up,w:p.w[j],hit:false,pad:p.pad.length})}return o});
    const start=g=>{for(let a=0;a<90;a++){const t=a*.7,x=g.x+Math.cos(a)*t*.2,z=g.z+Math.sin(a)*t*.2,f=Stations.floor(x,z,g.y);if(f&&!f.stair)return[x,z,f.y]}return null};
    const stop=await new Promise(r=>{r(0)});let off=0,free=[];
    const seen=new Set(),key=(x,z,y)=>Math.round(x/S)+','+Math.round(z/S)+','+Math.round(y/1.2);let todo=[],steps=0;
    const near=(x,z,y)=>{for(const g of goals)if(!g.hit&&Math.abs(g.y-y)<(g.pad?1.4:.6)&&Math.hypot(g.x-x,g.z-z)<Math.max(.9,g.w/2+.2))g.hit=true};
    for(let k=0;k<goals.length;k+=3){
    if(goals.slice(k,k+3).every(g=>g.hit))continue;const s0=start(goals[k+1]);if(!s0){out.miss.push('no floor on platform '+goals[k].k);continue}todo=[s0];seen.add(key(...s0));off=0;
    while(todo.length&&steps<1200000){
     const [x,z,y]=todo.pop();near(x,z,y);
     for(let a=0;a<8;a++){
      steps++;const dx=[S,-S,0,0,S,S,-S,-S][a],dz=[0,0,S,-S,S,-S,S,-S][a];if(seen.has(key(x+dx,z+dz,y))&&a>3)continue;
      P.x=x;P.z=z;P.y=y;Stations.on=st;let ok=true;for(let h=0;h<4&&ok;h++)ok=Rebuild.move(dx/4,dz/4)!==false;if(Math.hypot(P.x-x-dx,P.z-z-dz)>.05)continue;
      if(!Stations.on){off++;for(const w of ways)if(Math.hypot(w.e[0]-P.x,w.e[1]-P.z)<1.9)w.hit=true;continue}
      const k=key(P.x,P.z,P.y);if(!seen.has(k)){seen.add(k);todo.push([P.x,P.z,P.y])}
     }
    }
    free.push(off);if(!off)out.miss.push('no way off platform '+goals[k].k)}
    for(const g of goals)if(!g.hit)out.miss.push('platform '+g.k+' at '+g.f);ways.forEach((w,j)=>{if(!w.hit&&Rebuild.sample(...w.e)!==null)out.miss.push(w.kind+' way '+j)});
    out.cells=seen.size;out.steps=steps;return out
   },[i,only]);
   if(r&&(r.miss.length||only)){bad+=r.miss.length;console.log(r.m,r.n,'platforms',r.plats,'ways',r.streets,'cells',r.cells,r.miss.join('; ')||'ok')}
  }
  if(part===0&&!only||process.env.DOORS)console.log('doors',JSON.stringify(await p.evaluate(()=>{
   const out={},all={doors:0,bad:0};
   for(const q of Trains.plans)for(const s of q.stops)if(s.id>=0){
    let miss=0,n=0,dy=0;const o={r:s.run,s:s.s};
    for(let i=0;i<q.cars;i++){const c=Trains.pose(q,o,i),co=Math.cos(c.yaw),si=Math.sin(c.yaw);
     for(const d of q.spec.doors){const u=(i===q.cars-1&&q.cars>1?-1:1)*d,w=(s.side||1)*(q.spec.W/2+.35),x=c.x+w*co+u*si,z=c.z-w*si+u*co,f=Stations.floor(x,z,c.y,1.45);n++;if(!f)miss++;else dy=Math.max(dy,Math.abs(f.y-c.y))}}
    all.doors+=n;all.bad+=miss;if(miss)out[q.id+' '+s.name+' '+s.run+' side '+s.side]=miss+'/'+n
   }
   return {all,out}
  }),null,0).replace(/","/g,'"\n "'));
  console.log(bad?bad+' places not reached':'every platform reached');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
