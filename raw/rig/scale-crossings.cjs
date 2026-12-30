// Sampling audit for the rendered platform slab in train.js buildStation.
const {capture} = require('./scale-transit.cjs');

function scan() {
  const issues = [], counts = {}, closest = {};
  let tested=0, platforms=0, underground=0, overlaps=0;
  const maxWidth=ROADS.reduce((v,r)=>r.gone?v:Math.max(v,r.w),0);
  if(!(maxWidth>0 && Number.isFinite(maxWidth))) throw Error('invalid road width');
  const round=n=>Math.round(n*1000)/1000;
  for(const st of STOPS) {
    if(st.curb) continue;
    platforms++;
    if(st.under) underground++;
    const l=st.line,c=l.pos(st.s),t=l.tan(st.s),[before,after]=platEnds(st);
    const angle=Math.atan2(t.x,t.z),sn=Math.sin(angle),cs=Math.cos(angle);
    const top=l.y(st.s)+PLAT.h, bottom=top-.28;
    const worst=new Map(),roads=new Set();
    const rows=Math.ceil((before+after)*2),cols=Math.ceil(PLAT.w*4);
    if(!(rows>0 && cols>0 && [sn,cs,top].every(Number.isFinite))) throw Error('invalid slab '+l.id+' '+st.name);
    for(let row=0;row<=rows;row++) {
      const v=-before+(before+after)*row/rows;
      for(let col=0;col<=cols;col++) {
        const u=-PLAT.w+2*PLAT.w*col/cols;
        const x=c.x+v*sn+u*cs,z=c.z+v*cs-u*sn;
        tested++;
        Knit.near(-1,x,z,maxWidth,(r,d,s)=>{
          if(r.gone || d>=r.w) return;
          roads.add(r.i);
          const y=surfY(r,s,x,z);
          if(!Number.isFinite(y)) throw Error('invalid road elevation '+r.i);
          // Game-space clearance budgets, not road design standards.
          const issue=y>top?'headroom':y<bottom?'vehicle':'surface';
          const gap=issue==='headroom'?y-top:issue==='vehicle'?bottom-y:0;
          // Outdoor pitched canopy from buildStation. Exclude uncovered ends.
          const roof=!st.under && !st.closed && Math.abs(u)<PLAT.w*.975 &&
            v>-Math.min(24,before-.5) && v<Math.min(24,after-.5);
          const need=issue==='headroom'?(roof?4.7-PLAT.h-.7*Math.abs(u)/(PLAT.w*.975):2):issue==='vehicle'?3.6:0;
          if(!closest[issue] || closest[issue].gap>gap)
            closest[issue]={gap:round(gap),line:l.id,station:st.name,road:r.n,x:round(x),z:round(z)};
          if(issue!=='surface' && gap>=need) return;
          const key=r.i+'/'+issue,prior=worst.get(key);
          if(prior && prior.gap-prior.need<=gap-need) return;
          worst.set(key,{id:l.id+'#'+st.i+'/'+key,station:st.name,road:r.n,under:!!st.under,issue,need,gap,
            x:round(x),z:round(z),roadY:round(y),platformY:round(top),roadKind:r.kd(s)});
        });
      }
    }
    overlaps+=roads.size;
    for(const item of worst.values()) {
      counts[item.issue]=(counts[item.issue]||0)+1;
      item.gap=round(item.gap); item.need=round(item.need);
      issues.push(item);
    }
  }
  if(!tested || !overlaps) throw Error('empty crossing audit');
  return {platforms,underground,tested,overlaps,counts,closest,issues};
}

if(require.main===module) {
  const metric=process.argv.includes('--metric');
  capture(metric,scan).then(report=>{
    console.log(JSON.stringify({mode:metric?'metric':'legacy',...report},null,2));
  }).catch(error=>{console.error(error);process.exitCode=1;});
}
module.exports={scan};
