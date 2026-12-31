// Test actual active lots, including their rotations, against both service directions.
const bins=new Map(), issues=new Map();
let buildings=0,checks=0,lines=0;
for(const key of Object.keys(DISTRICTS.tiles)) {
  const i=Math.round(+key/4096),j=key-4096*i;
  const t=Tiles.get(+key)||planTile(i,j);
  for(const l of t.lots) if(l.k==='infill'||l.k==='wing') {
    buildings++;
    const r=Math.hypot(l.w,l.d)/2+1.6;
    const box={...l,c:Math.cos(l.ry),s:Math.sin(l.ry)};
    for(let a=Math.floor((l.x-r)/8);a<=Math.floor((l.x+r)/8);a++)
      for(let b=Math.floor((l.z-r)/8);b<=Math.floor((l.z+r)/8);b++) {
        const index=a*8192+b;
        if(!bins.has(index))bins.set(index,[]);
        bins.get(index).push(box);
      }
  }
  if(!Tiles.has(+key))t.colO.forEach(rmCol);
}
const check=(x,z,y,margin,id)=>{
  checks++;
  for(const l of bins.get(Math.floor(x/8)*8192+Math.floor(z/8))||[]) {
    if(y!==null && (y+3.6<l.y-l.fd || y>l.y+l.h+.2)) continue;
    const u=Math.abs((x-l.x)*l.c-(z-l.z)*l.s)-l.w/2;
    const v=Math.abs((x-l.x)*l.s+(z-l.z)*l.c)-l.d/2;
    if(Math.hypot(Math.max(0,u),Math.max(0,v))<margin) issues.set(l.x+','+l.z,id);
  }
};
for(const [id,l] of Object.entries(LN)){
  if(!l.X||!l.len)continue;
  lines++;
  for(let s=0;s<l.len;s+=1.2){
    const mid=l.pos(s);
    if(Math.abs(mid.x)>1800||Math.abs(mid.z)>3150)continue;
    const y=l.y(s),o=l.off(s);
    for(const sign of [-1,1]) {
      const p=l.pos(s,o*sign);
      check(p.x,p.z,y,l.kind==='bus'||l.kind==='tless'?1.2:1.43,id);
    }
  }
}
indexSpots();
for(const [x,z] of SPOTS)check(x,z,null,.75,'interaction');
const summary={lines,checks,buildings,issues:issues.size,examples:[...issues].slice(0,15)};
if(issues.size) throw Error(JSON.stringify(summary));
return summary;
