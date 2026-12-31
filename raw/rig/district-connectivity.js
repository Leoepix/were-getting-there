// Sample crossings as well as endpoints. The base network is an access
// boundary, not a claim that every pair of numbered roads is connected.
function audit(foot) {
  const allowed=r=>foot || (r.kind!=='walk' && r.kind!=='alley' && r.w>=1.2);
  const roads=District.roads.filter(allowed);
  const links=new Map(roads.map(r=>[r,new Set()]));
  const exits=new Set(), reverse=new Map(), seeds=[];
  let turns=0,states=0;
  for(const r of roads) {
    const near=(next,d,s)=>{
      if(next===r || !next.c || next.gone || next.xt || next.bfb || !District.surface(next,s) || !allowed(next)) return;
      if(d>Math.min(1.5,r.w+next.w-.45) || Math.abs(next.hs(s)-height)>.6) return;
      if(next.kind) { links.get(r).add(next); links.get(next).add(r); }
      else exits.add(r);
    };
    let height;
    const count=Math.ceil(r.len);
    for(let i=0;i<=count;i++) {
      const s=i*r.len/count,p=r.pos(s);
      height=r.hs(s);
      District.neighbors(p.x,p.z,1.5,near);
      if(!exits.has(r)) Knit.near(-1,p.x,p.z,1.5,near);
    }
    for(const d of [-1,1]) {
      if(!foot && oneWay(r) && d!==oneWay(r)) continue;
      states++;
      const c={r,d,s:d>0?r.len:0};
      if(!LocalRouting.turn(c,foot)) continue;
      turns++;
      const src=r.i*2+(d>0),dst=c.r.i*2+(c.d>0);
      if(!c.r.kind) seeds.push(src);
      else {
        if(!reverse.has(dst)) reverse.set(dst,[]);
        reverse.get(dst).push(src);
      }
    }
  }
  const escape=new Set(seeds);
  for(const id of escape) for(const src of reverse.get(id)||[]) escape.add(src);
  const seen=new Set(),isolated=[];
  let components=0,connected=0;
  for(const r of roads) {
    if(seen.has(r)) continue;
    components++;
    const group=new Set([r]);
    let access=false;
    for(const road of group) {
      seen.add(road);
      if(exits.has(road)) access=true;
      for(const q of links.get(road)) group.add(q);
    }
    if(access) connected+=group.size;
    else isolated.push([...group].map(q=>[q.i,q.n,...q.p[0]]));
  }
  if(!connected || !escape.size || seen.size!==roads.length) throw Error('broken district graph');
  return {pieces:roads.length,components,connected,direct:exits.size,states,turns,escape:escape.size,isolated};
}
return {walk:audit(true),drive:audit(false)};
