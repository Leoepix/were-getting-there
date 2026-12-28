module.exports=async p=>p.evaluate(async()=>{planTile.raw=1;const o=[];const base=[...new Set([].concat(...COL.values()))].filter(c=>c.tag!=='lot'&&c.tag!=='car').map(c=>[c.x,c.z,c.w,c.d,c.c,c.s,c.tag]);
for(const k of TR.keys()){let i=Math.floor(k/4096),j=k-i*4096;if(j>2048){i++;j-=4096}const T=planTile(i,j);T.colO.forEach(rmCol);for(const L of T.lots)o.push([L.r,L.i4,+L.x.toFixed(2),+L.z.toFixed(2),+L.w.toFixed(2),+L.d.toFixed(2),+L.ry.toFixed(4),L.k,L.shop===undefined?-1:L.shop,ROADS[L.r].c,L.H.k])}
const kp=KEEP.map(k=>[k.x,k.z,k.w,k.d,k.c,k.s]);
await fetch('/save/lots.txt',{method:'POST',body:JSON.stringify({o,base,kp,geo:[geoXZ(40,-75),geoXZ(39.9,-75),geoXZ(40,-75.1)],roads:ROADS.map(r=>r.n)})});return o.length+' '+base.length});
