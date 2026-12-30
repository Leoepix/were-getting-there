/* Run from the game root with node raw/rig/scale-ride.cjs --metric.
   Uses production placement functions, not timed game simulation or rendering. */
const {capture}=require('./scale-transit.cjs');
function traverse() {
  const rows=[],round=n=>Math.round(n*100)/100;
  let placements=0, cars=0, stops=0, doors=0, curb=0,platform=0,closed=0;
  const issues={};
  function warn(type,r,info) {
    const entry=issues[type]??={count:0,examples:[]};
    entry.count++;
    if(entry.examples.length<12) entry.examples.push({id:r.id,dir:r.dir,...info});
  }
  for(const id of LIST) for(const dir of [1,-1]) {
    const line=LN[id],D=dim(line);
    // Physics uses root poses only, so omit expensive interior/mesh construction.
    const train={line,dir,cars:Array.from({length:line.cars},()=>({root:new T3.Group(),previous:V3()}))};
    const row={id,dir,length:round(line.len),visits:0,maxStep:0,maxRise:0,jumps:0,rises:0};
    rows.push(row);
    const steps=Math.ceil(line.len);
    if(!Number.isFinite(steps)||steps<1||!train.cars.length) throw Error('bad line '+id);
    for(let i=0;i<=steps;i++) {
      train.s=line.len*(dir===1?i:steps-i)/steps;
      placeTrain(train);
      placements++;
      for(const car of train.cars) {
        const p=car.root.position,q=car.previous,t=car.root.rotation;
        if(!Number.isFinite(p.x+p.y+p.z+t.x+t.y+t.z)) throw Error('bad pose '+id+' at '+train.s);
        cars++;
        if(i) {
          const d=Math.hypot(p.x-q.x,p.z-q.z),dy=Math.abs(p.y-q.y);
          if(d>row.maxStep) {row.maxStep=d;row.stepAt=round(train.s);}
          if(dy>row.maxRise) {row.maxRise=dy;row.riseAt=round(train.s);}
          if(d>2.2) row.jumps++;
          if(dy>.24) row.rises++;
        }
        q.copy(p);
      }
    }
    row.maxStep=round(row.maxStep);row.maxRise=round(row.maxRise);
    for(const st of dir===1?line.st:[...line.st].reverse()) {
      row.visits++;stops++;
      if(st.closed) {closed++;continue;}
      const lead=train.cars[0].root;
      train.s=st.curb?Hail.dock(st,dir):st.s;
      placeTrain(train);
      const center=line.pos(st.s),tan=line.tan(st.s),pole=st.curb&&Hail.pole(st,dir);
      const ends=!st.curb&&platEnds(st);
      let best=Infinity,aligned=0;
      for(const z of D.doors) {
        doors++;
        const p=lead.localToWorld(V3(st.curb?1.9:-1.9,0,z));
        if(!Number.isFinite(p.x+p.y+p.z)) throw Error('bad door '+id+'#'+st.i);
        if(st.curb) best=Math.min(best,Math.hypot(p.x-pole.x,p.z-pole.z));
        else {
          const x=p.x-center.x,dz=p.z-center.z,along=x*tan.x+dz*tan.z;
          const gap=Math.abs(dir*(dz*tan.x-x*tan.z)-PLAT.w);
          const vertical=Math.abs(p.y-line.y(st.s)-PLAT.h);
          if(along>=-ends[0] && along<=ends[1] && gap<=.6 && vertical<=.45) aligned++;
        }
      }
      const info={i:st.i,name:st.name,s:round(train.s),x:round(lead.position.x),z:round(lead.position.z)};
      if(st.curb) {
        curb++;
        if(!Number.isFinite(best)) throw Error('bad pole '+id+'#'+st.i);
        if(line.st[st.i+dir] && best>=3.4) warn('poleOutsideBoardRadius',row,{...info,distance:round(best)});
      } else {
        platform++;
        if(aligned<D.doors.length) warn(aligned?'someDoorsOffset':'allDoorsOffset',row,info);
      }
    }
  }
  if(rows.length!==340||stops!==9222||!doors) throw Error('incomplete built-in inventory');
  return {metric:CityScale.metric,placements,cars,stops,closed,platform,curb,doors,
    jumps:rows.reduce((n,r)=>n+r.jumps,0),rises:rows.reduce((n,r)=>n+r.rises,0),issues,rows};
}
const metric=process.argv.includes('--metric');
capture(metric,traverse).then(r=>{
  if(metric!==r.metric) throw Error('wrong scale mode');
  console.log(JSON.stringify(r,null,2));
}).catch(e=>{console.error(e);process.exitCode=1;});
