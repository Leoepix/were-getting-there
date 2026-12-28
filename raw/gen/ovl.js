module.exports=async p=>p.evaluate(()=>{ // every lot in the city against its neighbours, roads, tracks, keep zones
const t0=performance.now(),all=[],grid=new Map(),K=24;let tiles=0;const keep0=COL.size;
for(const k of TR.keys()){const i=Math.floor(k/4096),j=k-i*4096;const jj=j>2048?j-4096:j,ii=j>2048?i+1:i;const T=planTile(ii,jj);tiles++;T.colO.forEach(rmCol);
 T.lots.forEach(L=>all.push({x:L.x,z:L.z,w:L.w/2,d:L.d/2,c:Math.cos(L.ry),s:Math.sin(L.ry),k:L.k,H:L.H.n,r:L.r}));T.trees.forEach(t=>all.push({x:t[0],z:t[1],w:.2,d:.2,c:1,s:0,k:'tree',H:''}))}
const land=[];for(const a of COL.values())for(const o of a)if(!land.includes(o))land.push(o);land.forEach(o=>all.push({...o,k:o.tag||'?',H:''}));
const ax=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;let m=1e9;for(const [o,q] of [[a,b],[b,a]])for(const [ux,uz,h] of [[o.c,-o.s,o.w],[o.s,o.c,o.d]]){const D=Math.abs(dx*ux+dz*uz),r=h+Math.abs(q.c*ux-q.s*uz)*q.w+Math.abs(q.s*ux+q.c*uz)*q.d;m=Math.min(m,r-D);if(m<=0)return 0}return m};
all.forEach((o,n)=>{o.n=n;const e=o.w+o.d;for(let i=Math.floor((o.x-e)/K);i<=Math.floor((o.x+e)/K);i++)for(let j=Math.floor((o.z-e)/K);j<=Math.floor((o.z+e)/K);j++){const k=i*1e5+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(o)}});
const C={},ex={},seen=new Set();for(const c of grid.values())for(let a=0;a<c.length;a++)for(let b=a+1;b<c.length;b++){const A=c[a],B=c[b];if(A.k==='tree'&&B.k==='tree')continue;const id=A.n*1e6+B.n;if(seen.has(id))continue;seen.add(id);const m=ax(A,B);if(m>.25){const k=[A.k,B.k].sort().join('+')+(A.r===B.r&&A.r!==undefined?' same road':'');C[k]=(C[k]||0)+1;(ex[k]=ex[k]||[]).length<2&&ex[k].push([A.x|0,A.z|0,+m.toFixed(1),A.H])}}
let water=0,track=0;for(const L of all)if(L.r!==undefined){if(isWater(L.x,L.z))water++;const t=nearTrack(L.x,L.z,8);if(t&&t.y>.3&&t.d<5)track++}
return JSON.stringify({ms:performance.now()-t0|0,tiles,n:all.length,C,ex,water,track},null,0)});
