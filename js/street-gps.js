/* Pin navigation. Build adjacency only when a street route is requested.
   Indexed transit, stations and mission guidance keep their own planner. */
'use strict';
const StreetGPS=(()=>{
  let graph,route=null,miss,pending;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const usable=(r,drive)=>r && !r.gone && !r.xt && !r.bfb &&
    (!drive || !r.kind || (r.kind!=='walk' && r.kind!=='alley' && r.w>=1.2));
  function* build(){
    let work=0;
    const scale=typeof CityScale==='undefined'?1:CityScale.factor;
    const key=(n,p,q,len)=>JSON.stringify([n,...p,...q,Math.round(len/scale*100)]);
    const index=new Map();
    for(const r of ROADS) if(r.c && !r.gone){
      if(++work%128===0)yield;
      index.set(key(r.n,r.p[0],r.p.at(-1),r.len),r);
    }
    const roads=District.roads.concat(JUNCTIONS.keys.map(([n,x,z,a,b,l])=>index.get(key(n,[x,z],[a,b],l))));
    const cuts=new Map();
    function node(r,s){
      s=Math.max(0,Math.min(s,r.len));
      if(!cuts.has(r))cuts.set(r,new Map());
      const bag=cuts.get(r);
      if(!bag.has(s)){
        const v={r,s,p:r.pos(s),edges:[]};
        bag.set(s,v);
      }
      return bag.get(s);
    }
    for(const r of roads)if(usable(r,false)){if(++work%128===0)yield;node(r,0);node(r,r.len)}
    for(const [i,s,j,t] of JUNCTIONS.links){
      if(++work%128===0)yield;
      const a=roads[i],b=roads[j];
      if(!usable(a,false)||!usable(b,false)||!District.surface(a,s)||!District.surface(b,t)||Math.abs(a.hs(s)-b.hs(t))>.6)continue;
      const x=node(a,s),y=node(b,t),cost=distance(x.p,y.p);
      if(cost>2.3)continue;
      x.edges.push([y,cost]);y.edges.push([x,cost]);
    }
    for(const [r,m] of cuts){
      if(++work%64===0)yield;
      const list=[...m.values()].sort((a,b)=>a.s-b.s);
      cuts.set(r,list);
      for(let i=1;i<list.length;i++){
        const a=list[i-1],b=list[i];
        a.edges.push([b,b.s-a.s]);b.edges.push([a,b.s-a.s]);
      }
    }
    return {cuts};
  }
  function snap(p,drive){
    let best=16,hit;
    function visit(r,d,s){
      if(d>best||!usable(r,drive)||!graph.cuts.has(r)||!District.surface(r,s))return;
      best=d;hit={r,s,p:r.pos(s)};
    }
    District.neighbors(p.x,p.z,7,visit);
    Knit.near(-1,p.x,p.z,16,visit);
    return hit;
  }
  const permits=(a,b,drive)=>!drive || a.r!==b.r || !oneWay(a.r) || (b.s-a.s)*oneWay(a.r)>=0;
  function* search(from,to,drive=false){
    let work=0;
    if(!District.roads.length || District.roads.length!==JUNCTIONS.local)return null;
    if(!graph)graph=yield* build();
    const start=snap(from,drive),goal=snap(to,drive);
    if(!start||!goal)return null;
    // Virtual endpoints are never inserted into the cached graph.
    const heap=[],prev=new Map(),dist=new Map();
    function offer(a,b,cost){
      const d=(dist.get(a)||0)+cost;
      if(!usable(b.r,drive)||!permits(a,b,drive)||dist.get(b)<=d)return;
      dist.set(b,d);prev.set(b,a);
      const entry={v:b,d,f:d+distance(b.p,goal.p)};
      let i=heap.length;
      while(i && heap[(i-1)>>1].f>entry.f){ heap[i]=heap[(i-1)>>1];i=(i-1)>>1 }
      heap[i]=entry;
    }
    function pop(){
      const top=heap[0],last=heap.pop();
      if(heap.length){
        let i=0;
        while(2*i+1<heap.length){
          let j=2*i+1;
          if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
          if(heap[j].f>=last.f)break;
          heap[i]=heap[j];i=j;
        }
        heap[i]=last;
      }
      return top;
    }
    function finish(a){
      if(a.r===goal.r)offer(a,goal,Math.abs(goal.s-a.s));
    }
    finish(start);
    const list=graph.cuts.get(start.r);
    const k=list.findIndex(v=>v.s>=start.s);
    for(const v of [list[k-1],list[k]])if(v)offer(start,v,Math.abs(start.s-v.s));
    while(heap.length){
      if(++work%64===0)yield;
      const {v,d}=pop();
      if(d!==dist.get(v))continue;
      if(v===goal)break;
      finish(v);
      for(const [b,cost] of v.edges)offer(v,b,cost);
    }
    let destination=goal,walk=0;
    if(!prev.has(goal)){
      if(!drive)return null;
      let best=Infinity;
      for(const [v,cost] of dist){
        if(++work%128===0)yield;
        const gap=distance(v.p,to);
        if(gap>22 || cost+gap*4>=best || !District.surface(v.r,v.s))continue;
        destination=v;walk=gap;best=cost+gap*4;
      }
      if(destination===goal)return null;
    }
    const steps=[];
    for(let v=destination;v;v=prev.get(v))steps.push(v);
    steps.reverse();
    const points=[start.p];
    let turn;
    for(let i=1;i<steps.length;i++){
      const a=steps[i-1],b=steps[i],r=a.r;
      if(r===b.r){
        const dir=Math.sign(b.s-a.s);
        if(dir)for(let j=dir>0?r.seg(a.s):r.seg(a.s)-1;j>=0&&j<r.p.length && (b.s-r.cum[j])*dir>0;j+=dir)
          points.push({x:r.p[j][0],z:r.p[j][1]});
      }else if(!turn && b.r.n && b.r.n!==r.n && dist.get(b)>2){
        let before=i-2,after=i+1;
        while(before>=0 && distance(steps[before].p,a.p)<.4)before--;
        while(after<steps.length && distance(steps[after].p,b.p)<.4)after++;
        if(before>=0 && after<steps.length){
          const u=steps[before].p,v=steps[after].p;
          const angle=Math.atan2(v.z-b.p.z,v.x-b.p.x)-Math.atan2(a.p.z-u.z,a.p.x-u.x);
          const side=Math.sin(angle);
          turn={p:b.p,n:b.r.n,d:dist.get(b),action:Math.abs(side)<.38?'Continue onto':side>0?'Turn right onto':'Turn left onto'};
        }
      }
      points.push(b.p);
    }
    return {from:{x:from.x,z:from.z},to:{x:to.x,z:to.z},drive,points,length:dist.get(destination),turn,walk};
  }
  // Offline checks may exhaust a search synchronously. The HUD uses sliced
  // work and keeps the previous instruction while recalculating a route.
  function plan(from,to,drive=false){
    const job=search(from,to,drive);
    let result;
    do result=job.next();while(!result.done);
    return result.value;
  }
  function resume(job){
    if(job!==pending)return;
    const until=performance.now()+2;
    do{
      const step=job.iterator.next();
      if(step.done){
        pending=null;
        route=step.value;
        miss=route?null:{from:job.from,to:job.to,drive:job.drive};
        return;
      }
    }while(performance.now()<until);
    setTimeout(()=>resume(job),0);
  }
  function update(p,wp,drive){
    if(!wp || wp.job || wp.transit){route=miss=pending=null;return null}
    if(route && (route.drive!==drive || distance(route.to,wp)>.1))route=null;
    if(pending){
      if(pending.drive===drive && distance(pending.to,wp)<=.1)return route;
      pending=null;
    }
    if(!route && miss && miss.drive===drive && distance(miss.to,wp)<.1 && distance(miss.from,p)<4)return null;
    if(!route || distance(route.from,p)>(drive?6:2)){
      const from={x:p.x,z:p.z},to={x:wp.x,z:wp.z};
      pending={from,to,drive,iterator:search(from,to,drive)};
      resume(pending);
    }
    return route;
  }
  function draw(g,k){
    if(!route || Game.mode!=='street' || !Game.save.wp || Game.save.wp.transit || Game.save.wp.job || distance(route.to,Game.save.wp)>.1)return;
    g.save();g.lineJoin='round';g.lineCap='round';g.beginPath();
    for(const p of route.points)g.lineTo(p.x,p.z);
    g.strokeStyle='#141f2f';g.lineWidth=6/k;g.stroke();
    g.strokeStyle=route.drive?'#ffd15a':'#71f5df';g.lineWidth=3.2/k;g.stroke();g.restore();
  }
  return {plan,update,draw};
})();
