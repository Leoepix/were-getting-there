// Real stream, car pool, pedestrians, intersections, local pathfinding and eviction.
const check=(condition,label)=>{ if(!condition) throw Error(label); };
const results={walkers:0,cars:0,turns:0,paths:0,times:[],tiles:[]};
const presets=Object.keys(Gfx.L);
const locations=[[39.925,-75.166],[39.985,-75.159],[39.9503,-75.166],[39.952,-75.144]];
const chosen=[];
for(const [lat,lon] of locations) {
  const [x,z]=geoXZ(lat,lon);
  const road=District.roads.filter(r=>r.kind==='small'&&r.len>22).sort((a,b)=>{
    const dist=r=>Math.hypot(r.p[0][0]-x,r.p[0][1]-z);
    return dist(a)-dist(b);
  })[0];
  chosen.push(road);
}
for(let round=0;round<3;round++) for(let i=0;i<chosen.length;i++){
  const r=chosen[i],p=r.pos(r.len/2);
  Gfx.set(presets[(round*chosen.length+i)%presets.length],true);
  const start=performance.now();
  TT.at(p.x,p.z,r.ang(r.len/2),.55);
  results.times.push(+(performance.now()-start).toFixed(1));
  results.tiles.push(Tiles.size);
  check(District.near(p.x,p.z)?.d<.02,'road index');
  for(let k=0;k<100;k++) {
    updateCars(.033,Game.P,Game.P.y);
    updatePeds(.033,Game.P,0);
  }
  for(const c of Cars.a) if(c.r?.kind) {
    check(!['walk','alley'].includes(c.r.kind),'car on restricted link');
    check(!oneWay(c.r)||c.d===oneWay(c.r),'wrong direction');
    check(Number.isFinite(c.x+c.z+c.a),'bad pose');
    results.cars++;
  }
  results.walkers+=Peds.a.filter(p=>p.r?.kind).length;
  const dir=oneWay(r)||1;
  const c={r,s:dir>0?r.len:0,d:dir};
  if(LocalRouting.turn(c)) results.turns++;
  const a=r.pos(dir>0?3:r.len-3),b=r.pos(dir>0?r.len-3:3);
  a.y=terr(a.x,a.z);
  if(LocalRouting.waypoint(a,b))results.paths++;
}
check(results.walkers && results.cars && results.turns && results.paths,JSON.stringify(results));
check(Math.max(...results.tiles)<180,'unbounded stream');
return results;
