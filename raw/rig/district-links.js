// Check every new approach after actual tile streaming and GPS graph loading.
Game.noSave=1;
Gfx.set('lite',true);
const result=[];
for(const [mode,id,name,end,start,points,target,width] of extensions){
  const r=District.roads[id],q=target<0?ROADS[-1-target]:District.roads[target];
  if(r.n!==name || r.w!==width)throw Error('Stale approach '+id);
  const last=points.at(-1);
  TT.at(...last,0,.55);
  let samples=0;
  const obstacles=new Set();
  let a=start;
  for(const b of points){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*4);
    for(let step=0;step<=n;step++){
      const x=lerp(a[0],b[0],step/n),z=lerp(a[1],b[1],step/n);
      if(!(District.near(x,z)?.d<.02))throw Error('Missing asphalt '+id);
      const hit=solidAt(x,z,mode==='drive'?.88:.28);
      if(hit)obstacles.add(hit.tag);
      samples++;
    }
    a=b;
  }
  const at=end===0?0:r.len;
  const match=target<0?District.roads.length+JUNCTIONS.keys.findIndex(([n,x,z,a,b,len])=>
    n===q.n && x===q.p[0][0] && z===q.p[0][1] && a===q.p.at(-1)[0] &&
    b===q.p.at(-1)[1] && Math.abs(len-q.len)<.006):target;
  const valid=(s,t)=>Math.abs(s-at)<.02 && District.surface(q,t) &&
    Math.abs(q.hs(t)-r.hs(at))<=.6;
  const junction=(target>=0 || match>=District.roads.length) &&
    JUNCTIONS.links.some(([i,s,j,t])=>i===id && j===match && valid(s,t) ||
      j===id && i===match && valid(t,s));
  result.push({id,name,mode,to:q.n,samples,junction,obstacles:[...obstacles]});
}
return result;
