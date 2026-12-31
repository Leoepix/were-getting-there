'use strict';
// Survey values are historical daily totals. Smooth locally, with no blanket
// increase in unsurveyed suburbs. One unit is roughly 3.33 real metres.
const Flow = {
  grids: {},
  sample(k,x,z) {
    const grid=this.grids[k] ||= new Map(FLOW_DATA[k].map(([i,j,n])=>[i*4096+j,n]));
    const span=k==='cars'?1.6:3;
    let sum=0, weights=0;
    for(let i=Math.floor(x)-2;i<=Math.ceil(x)+2;i++) for(let j=Math.floor(z)-2;j<=Math.ceil(z)+2;j++){
      const n=grid.get(i*4096+j);
      if(!n) continue;
      const w=Math.max(0,1-Math.hypot(i-x,j-z)/span)**2;
      sum+=w*n; weights+=w;
    }
    return sum/Math.max(.25,weights);
  },
  density(p) {
    const cell=typeof CityScale!=='undefined'&&CityScale.metric?1000/3:100, x=p.x/cell,z=p.z/cell;
    if(this.last && Math.hypot(x-this.last.x,z-this.last.z)<.15) return this.last;
    const pop=clamp((this.sample('pop',x,z)-2200)/10500);
    const foot=clamp((this.sample('ped',x,z)-270)/4300);
    const road=clamp((this.sample('cars',x,z)-6000)/30000);
    return this.last={x,z,walk:.3*pop+.7*foot,drive:.16*pop+.84*road};
  },
  // Daily on/off counts accumulated from the origin. Balance unmatched
  // endpoints in the compressed schedule before scaling to a single bus.
  profile(line,dir) {
    const rows=FLOW_DATA.rides[line.id];
    if(!rows || rows.length!==line.st.length) return null;
    const k=dir>0?0:2;
    const total=rows.reduce((s,r)=>s+r[k],0), exits=rows.reduce((s,r)=>s+r[k+1],0);
    if(!total || !exits) return null;
    let aboard=0, peak=0;
    const stops=[];
    for(let i=dir>0?0:rows.length-1;rows[i];i+=dir){
      const on=rows[i][k],off=rows[i][k+1]*total/exits;
      const before=aboard;
      aboard=Math.max(0,aboard-off)+on;
      stops[i]={before,after:aboard,on,off};
      peak=Math.max(peak,aboard);
    }
    return {stops,peak,total};
  },
  plan(T,st,arrival=false) {
    const line=T.line;
    const cached=T.stopPlan;
    if(!arrival && cached?.st===st && cached.dir===T.dir && cached.before===T.riders.length)return cached;
    if(!T.demand || T.demand.dir!==T.dir){
      const h=W.day*24;
      const time=h<5||h>=22?.35:h>=7&&h<10||h>=15&&h<19?1.24:.82;
      const data=this.profile(line,T.dir);
      const seats=(data?5+10*Math.sqrt(clamp(data.total/5700)):7)*2;
      T.demand={dir:T.dir,data,scale:rnd(.82,1.16)*time*seats/(data?.peak||1)};
    }
    const {data,scale}=T.demand, stop=data?.stops[st.i];
    const before=T.riders.length;
    const end=!arrival && !line.st[st.i+T.dir];
    let target=end?0:Math.min(this.room,Math.max(0,Math.round(scale*(stop?(arrival?stop.before:stop.after):rnd(.52,1)))));
    const off=stop?Math.round(stop.off*scale*rnd(.8,1.2)):Math.floor(rnd(0,6));
    const keep=arrival?0:Math.max(0,Math.min(target,before-off));
    // Whoever is standing at the pole is who gets on.
    const queue=arrival||end||typeof Transfers==='undefined'?null:Transfers.waitingFor(line,st,T.dir);
    if(queue!==null)target=Math.min(this.room,keep+queue);
    const plan={st,dir:T.dir,before,target,keep};
    if(!arrival)T.stopPlan=plan;
    return plan;
  },
  room:34,
  // About how many wait for one bus of this line here.
  boarding(line,st,dir) {
    if(!line.st[st.i+dir])return 0;
    const T={line,dir,riders:[]};
    this.plan(T,st,true);
    const {data,scale}=T.demand,stop=data?.stops[st.i];
    return Math.min(12,Math.round(stop?stop.on*scale:rnd(1,5)));
  },
  exchange(T,st,arrival=false) {
    if(!['bus','tless'].includes(T.line.kind))return false;
    if(!arrival && T.exchanged===st && T.exchangedDir===T.dir)return true;
    const {target,keep,before}=this.plan(T,st,arrival);
    T.stopPlan=null;
    if(!arrival){T.exchanged=st;T.exchangedDir=T.dir;}
    const old=new Set(T.riders),leaving=[];
    fillRiders(T,target,keep,!arrival&&typeof Transfers!=='undefined'?leaving:null);
    if(!arrival){
      T.turnover={on:T.riders.length-keep,off:before-keep};
      if(typeof Transfers!=='undefined')Transfers.bus(T,st,T.riders.filter(r=>!old.has(r)),leaving);
    }
    return true;
  }
};

// Compare distance to the curb, since a wider road can have a farther
// centreline but still contain the walker. Footpaths are never traffic lanes.
function walkRoad(x,z,skip) {
  const old=roadAt(x,z,10,skip), local=District.near(x,z,.4,true,skip);
  return local && (!old || local.d-local.r.w < old.d-old.r.w) ? local : old;
}
// Score both street networks together so a local turn cannot bypass
// sidewalk clearance or make a diagonal shortcut along the carriageway.
function walkTurn(p) {
  const end=p.d>0?p.r.len:0, pivot=p.r.pos(end);
  const incoming=p.r.ang(end)+(p.d<0?Math.PI:0);
  let best=null, score=Infinity;
  const seen=new Set();
  const consider=(r,d,s)=>{
    if(p.r.kind || r.kind){
      if(d>Math.min(2.3,r.w+.3) || !District.surface(p.r,end) ||
         !District.surface(r,s) || Math.abs(r.hs(s)-p.r.hs(end))>.6) return;
    }
    if(seen.has(r) || r===p.r || !r.c || r.bfb || r.ramp || r.xt || r.gone || r.len<(r.kind?5:14) || Math.abs(r.hs(s)-p.y)>1.3) return;
    seen.add(r);
    for(const sd of [-1,1]) for(const dir of [-1,1]){
     for(const more of [1,3.5]){
      const u=clamp(s+dir*(p.r.w+more),.7,r.len-.7);
      if((dir>0?r.len-u:u)<3) continue;
      const o=r.kind?.28:p.r.kind?1:p.o;
      const to=r.pos(u,sd*(r.kind==='walk'?.26:r.w+o)), dx=to.x-p.x,dz=to.z-p.z,dist=Math.hypot(dx,dz);
      if(dist>22 || solidAt(to.x,to.z,.33)) continue;
      let cost=dist+1-Math.cos(r.ang(u)+(dir<0?Math.PI:0)-incoming);
      if(cost>=score) continue;
      for(let i=1;i<=Math.ceil(dist);i++){
        const x=p.x+dx*i/Math.ceil(dist),z=p.z+dz*i/Math.ceil(dist);
        if(isWater(x,z)||solidAt(x,z,.28)){cost=Infinity;break;}
        const q=walkRoad(x,z);
        if(!q||q.d>=q.r.w-.1) continue;
        // Only cross the carriageway, never take a shortcut along it.
        const a=q.r.ang(q.s);
        if(!q.r.c || Math.abs(dx*Math.sin(a)+dz*Math.cos(a))>.65*dist || i===Math.ceil(dist)){cost=Infinity;break;}
        cost+=3;
      }
      if(cost<score){score=cost;best={r,s:u,sd,o,d:dir,joining:true,cross:null};}
     }
    }
  };
  Knit.near(-1,pivot.x,pivot.z,12,consider);
  if(!p.r.lk) District.neighbors(pivot.x,pivot.z,2.3,consider);
  if(best) Object.assign(p,best);
  else {p.d*=-1;p.s=clamp(p.s,1,p.r.len-1);}
}
// Is there a kerb right ahead that this walker is about to step off? Returns the
// crossing, 'turn' where their own street ends on the roadway, or nothing.
function kerbAhead(p,step) {
  const on=(x,z)=>{const q=walkRoad(x,z);return q&&q.r.c&&q.r.kind!=='walk'&&q.d<q.r.w-.1?q:null;};
  if(on(p.x,p.z)) return null; // on the road already: keep going
  let at,room;
  if(p.joining){
    const q=walkTarget(p),dx=q.x-p.x,dz=q.z-p.z;
    room=Math.hypot(dx,dz);
    if(room<.3) return null;
    at=u=>({x:p.x+dx/room*u,z:p.z+dz/room*u});
  }else{
    const off=p.r.kind==='walk'?.26:p.r.w+Math.min(p.o,1);
    room=p.d>0?p.r.len-p.s:p.s;
    at=u=>p.r.pos(p.s+p.d*u,p.sd*off);
  }
  const near=.75+step;
  let first=null,q;
  for(const u of [near*.5,near]) if(u<room&&(q=at(u),first=on(q.x,q.z))) break;
  if(!first) return null;
  // Near a corner the closest roadway can be the one they walk along. The
  // light that matters is that of the street running across their way.
  const b=at(0),e=at(Math.min(room,2)),ways=Math.atan2(e.x-b.x,e.z-b.z);
  const across=r=>Math.abs(Math.cos(r.r.ang(r.s)-ways));
  // Keep the heading, not the road: roadAt reuses its answer.
  let far=0,gap=0,best,least=.93;
  for(let u=near;u<34;u+=.6){
    if(u>=room){if(!p.joining&&gap===0) return 'turn'; break;}
    q=at(u);
    const r=on(q.x,q.z),c=r&&(p.joining||r.r!==p.r)?across(r):1;
    if(c<.93){far=u;gap=0;if(c<least-.05){least=c;best=r.r.ang(r.s);}}
    else if((gap+=.6)>1.6) break; // a strip too narrow to wait on does not count
  }
  if(best===undefined) return null;
  const mid=at(far/2);
  return {x:mid.x,z:mid.z,a:best,w:far/2,len:far+.6,t:0,ck:0};
}
function walkTarget(p) {
  const s=clamp(p.s,0,p.r.len);
  if(p.r.kind==="walk")return p.r.pos(s,p.sd*.26);
  const w=p.r.w+(Live.on?Live.out(p.r,s,p.sd):0);
  // Move around trees, poles and shop furniture within the sidewalk first.
  // On a crossing they keep to the inside, clear of the cars at the line.
  for (const offset of [p.go>0||p.cross?Math.min(p.o,1):p.o,1.15,.5,1.95]) {
    const q=p.r.pos(s,p.sd*(w+offset));
    if (!solidAt(q.x,q.z,.3)) return q;
  }
  // A missing stretch of pavement may require a short detour at the kerb.
  const edge=p.r.pos(s,p.sd*(p.r.w-.35));
  if (!solidAt(edge.x,edge.z,.35)) return edge;
  p.d*=-1; p.joining=false;
  return p.r.pos(clamp(s+p.d,0,p.r.len),p.sd*(w+p.o));
}
