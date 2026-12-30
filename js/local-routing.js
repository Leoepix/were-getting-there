/* Junctions use the same coordinates as the render and grip queries. Never
   promote local roads into the numbered SEPTA or multiplayer route tables. */
'use strict';
const LocalRouting = (() => {
  const allowed = (r,foot) => foot || (r.kind!=='walk' && r.kind!=='alley' && r.w>=1.2);
  function nearest(x,z,limit,foot=false) {
    const q=District.near(x,z,3.8,!foot);
    const old=roadAt(x,z,limit);
    if (!q || q.d>=limit || !allowed(q.r,foot) || q.r.len<(foot?5:10) ||
        old && (old.d<=q.d || !District.surface(old.r,old.s))) return old;
    return q;
  }
  // At a junction prefer continuing along the same street. Re-evaluate
  // heights and direction before selecting a turn onto a through road.
  function options(c,foot) {
    const r=c.r,end=c.d>0?r.len:0,p=r.pos(end);
    if(!r.kind && (!r.c || !District.surface(r,end) || r.xt || r.bfb)) return [];
    const incoming=r.ang(end)+(c.d<0?Math.PI:0);
    const choices=[];
    const consider=(next,distance,s)=>{
      if(next===r || next.gone || !next.c || next.xt || next.bfb || !District.surface(next,s) ||
         distance>Math.min(2.3,next.w+.3) || !allowed(next,foot) ||
         Math.abs(next.hs(s)-r.hs(end))>.6) return;
      const one=foot?0:oneWay(next);
      for(const d of [-1,1]) {
        if(one && one!==d || (d>0?next.len-s:s)<(foot?3:7)) continue;
        const a=next.ang(s)+(d<0?Math.PI:0), dot=Math.cos(incoming-a);
        if(dot<-.75) continue;
        const ahead=next.pos(s+d*2);
        if(solidAt(ahead.x,ahead.z,foot?.28:.88)) continue;
        const weight=dot+(r.n && r.n===next.n ? .45 : 0)-distance*.28;
        choices.push({r:next,d,s,weight});
      }
    };
    District.neighbors(p.x,p.z,2.3,consider);
    if(r.kind) Knit.near(-1,p.x,p.z,2.3,consider);
    return choices.sort((a,b)=>b.weight-a.weight);
  }

  // Search only when there is a choice. Prefer an exit to an indexed road
  // over a straight continuation into a dead end or a cycle. A temporary
  // obstruction can change the result, so do not persist steering decisions.
  function turn(c,foot=false) {
    const queue=options(c,foot);
    if(!queue.length) return false;
    let best=queue[0];
    if(queue.length>1) {
      const key=q=>q.r.i*2+(q.d>0);
      const seen=new Set([key(c)]);
      for(let i=0;i<queue.length && i<32;i++) {
        const q=queue[i];
        if(!q.r.kind) { best=q.first||q; break; }
        if(seen.has(key(q))) continue;
        seen.add(key(q));
        for(const next of options(q,foot)) {
          next.first=q.first||q;
          queue.push(next);
        }
      }
    }
    c.r=best.r; c.d=best.d; c.s=best.s;
    return true;
  }

  // Bounded A* for an occluded target. Follow the local pavement mask,
  // rejecting solid corners, rail cuts and height jumps. Ordinary pursuit
  // resumes beyond the local network or if the search budget runs out.
  function waypoint(from,to,foot=false) {
    if(!District.near(from.x,from.z,3) && !District.near(to.x,to.z,3)) return null;
    const step=foot?1.35:1.8, radius=foot?.35:.93, reach=foot?3:5;
    if(Math.hypot(from.x-to.x,from.z-to.z)>105) return null;
    const heap=[], known=new Map(), blocked=new Set();
    const push=n=>{
      let i=heap.length;
      while(i && heap[(i-1)>>1].f>n.f) {heap[i]=heap[(i-1)>>1];i=(i-1)>>1;}
      heap[i]=n;
    };
    const pop=()=>{
      const n=heap[0],v=heap.pop();
      if(heap.length) {
        let i=0;
        while(i*2+1<heap.length) {
          let j=i*2+1;
          if(j+1<heap.length && heap[j+1].f<heap[j].f) j++;
          if(heap[j].f>=v.f) break;
          heap[i]=heap[j];i=j;
        }
        heap[i]=v;
      }
      return n;
    };
    const start={x:from.x,z:from.z,i:0,j:0,y:terr(from.x,from.z),g:0,f:0};
    if(Math.abs((from.y??start.y)-start.y)>2) return null;
    push(start);known.set(0,0);
    for(let n=0;n<420 && heap.length;n++) {
      const p=pop();
      if(p.g>known.get(p.i*2048+p.j)) continue;
      if(Math.hypot(to.x-p.x,to.z-p.z)<reach) {
        let q=p;
        while(q.prev && q.prev.g>=reach) q=q.prev;
        return q===start?null:q;
      }
      for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) {
        if(!a&&!b) continue;
        const i=p.i+a,j=p.j+b,key=i*2048+j,g=p.g+step*(a&&b?Math.SQRT2:1);
        if(blocked.has(key) || known.get(key)<=g) continue;
        const x=from.x+i*step,z=from.z+j*step;
        if(solidAt(x,z,radius)) { blocked.add(key); continue; }
        if(solidAt((p.x+x)/2,(p.z+z)/2,radius)) continue;
        const local=District.near(x,z,foot?.45:-.18,!foot);
        if(!local || !allowed(local.r,foot)) {
          const old=roadAt(x,z,9);
          if(!old || !old.r.c || !District.surface(old.r,old.s) || old.d>old.r.w+(foot?1.35:-.3)) { blocked.add(key); continue; }
        } else if(!foot && oneWay(local.r)) {
          const angle=local.r.ang(local.s);
          if((a*Math.sin(angle)+b*Math.cos(angle))*oneWay(local.r)<-.5) continue;
        }
        const y=terr(x,z);
        if(overCut(x,z,.2) || isWater(x,z)) { blocked.add(key); continue; }
        if(Math.abs(y-p.y)>.7) continue;
        known.set(key,g);
        push({x,z,i,j,y,g,f:g+1.2*Math.hypot(x-to.x,z-to.z),prev:p});
      }
    }
    return null;
  }
  return {nearest,turn,waypoint};
})();
