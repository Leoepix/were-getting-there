// Sample complete service geometry in each direction, including tunnels.
// This tests vehicle placement, separate from timed boarding or route logic.
const body=new T3.Object3D(),report={lines:0,placements:0,tunnels:0,maxStep:0,worst:null};
for(const [id,line] of Object.entries(LN)){
  if(!line.X||!line.len)continue;
  report.lines++;
  for(const sign of [-1,1]){
    const last=V3(),count=Math.ceil(line.len/3);
    for(let j=0;j<=count;j++){
      const s=line.len*(sign>0?j/count:1-j/count);
      placeCar(body,line,s,sign);
      const p=body.position;
      if(!Number.isFinite(p.x+p.z+p.y+body.rotation.y))throw Error(id+' at '+s);
      if(j && p.distanceTo(last)>report.maxStep){
        report.maxStep=p.distanceTo(last);report.worst=[id,sign,s];
      }
      last.copy(p);
      report.placements++;
      if(line.kd(s)===2)report.tunnels++;
    }
  }
}
if(report.lines<170)throw Error('missing transit');
return report;
