/* Real store names on the signs. map/shops.bin (raw/shops/match.py) says which
   outline carries which stores and where in it each one is. The models offer
   their sign boards; fit() letters them, and hangs more where a building has
   more stores than boards. Letters are only made near the player. */
'use strict';
const ShopNames=(()=>{
 const NEAR=240,FAR=300,WIDE=4.4;       /* metres: letters appear, letters go, widest board */
 let names=[],at={},kinds={};           /* kinds: one letter a store, in the order of `at` (raw/shops/kinds.py) */
 const off=typeof location!=='undefined'&&new URLSearchParams(location.search).has('noshopnames');
 async function load(){
  if(off)return;
  try{const r=await fetch('map/shops.bin');if(!r.ok)throw Error('missing');({names,at,kinds={}}=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json())}
  catch(e){console.warn('No store names: '+e.message)}
 }
 const has=fid=>!!at[fid];
 const of=fid=>{const q=at[fid]||[],out=[];for(let i=0;i<q.length;i+=3)out.push({n:names[q[i]],x:q[i+1],z:q[i+2],k:kinds[fid]?.[i/3]||'o'});return out};
 /* boards: [point, wall, height, width] as the model gave them. Returns the lettered ones. */
 function fit(b,boards,surface){
  const list=of(b.fid),spots=boards.map(([p,e,y,w])=>({x:p[0],z:p[1],y:y+.1,w,e}));   // clear of the awning
  if(spots.length<list.length){
   const E=Rowhomes.edges(b.rings[0],b.fronts,b.streets||[]).filter(e=>e.w>1.6),street=E.filter(e=>e.street),open=E.filter(e=>e.f&&e.f!==3);
   for(const e of (street.length?street:open.length?open:E).sort((a,c)=>c.w-a.w)){
    const n=Math.max(1,Math.floor(e.w/5.6));
    const over=b.claim.block==='rec'?5.4:3.35;           // a hall's entrance stands out: go above it
    for(let i=0;i<n&&spots.length<list.length;i++){
     const u=e.w*(i+.5)/n,x=e.a[0]+e.u[0]*u+e.n[0]*.42,z=e.a[1]+e.u[1]*u+e.n[1]*.42,w=Math.min(e.w/n-.4,WIDE);
     if(spots.some(s=>s.e.n[0]*e.n[0]+s.e.n[1]*e.n[1]>.5&&Math.hypot(s.x-x,s.z-z)<(s.w+w)/2+.2))continue;
     spots.push({x,z,y:Math.min(b.top-.5,surface(x,z)+over),w,e})
    }
    if(spots.length>=list.length)break
   }
  }
  const pairs=[],out=[],done=new Set(),faces=new Set();
  for(const s of spots)for(const r of list)pairs.push([Math.hypot(s.x-r.x,s.z-r.z),s,r]);
  pairs.sort((a,c)=>a[0]-c[0]);
  const hang=(s,r)=>{s.n=r.n;s.k=r.k;s.r=r;faces.add(s.e);out.push(s)};
  for(const [,s,r] of pairs)if(!s.n&&!done.has(r)){done.add(r);hang(s,r)}
  /* a corner store has its name on both streets */
  for(const [,s,r] of pairs)if(!s.n&&!faces.has(s.e))hang(s,r);
  return out
 }
 function letter(t){
  const list=[...new Set(t.shops.map(s=>s.n))],row=new Map(list.map((n,i)=>[n,i])),Q=new Quads(Math.ceil(list.length/2));
  for(const s of t.shops)Q.add(s.x,s.y,s.z,Math.atan2(s.e.n[0],s.e.n[1]),s.w,s.w/8,row.get(s.n));
  const m=Q.mesh(nameMat(list));m.name='Shop names';t.group.add(m);t.shopMesh=m
 }
 function wipe(t){const m=t.shopMesh;t.shopMesh=null;t.group.remove(m);m.geometry.dispose();m.material.map.dispose();m.material.dispose()}
 /* one tile a frame, so walking into a busy street costs nothing you can feel */
 function update(tiles,p,all){
  let best=null,near=NEAR;
  for(const t of tiles.values()){
   if(!t.shops?.length)continue;
   const d=Math.hypot(Math.max(0,Math.abs(t.i*128+64-p.x)-64),Math.max(0,Math.abs(t.j*128+64-p.z)-64),p.y||0);
   if(t.shopMesh){if(d>FAR)wipe(t)}else if(all&&d<NEAR)letter(t);else if(d<near){near=d;best=t}
  }
  if(best)letter(best)
 }
 /* a place of the game's own that moved in: its name comes first */
 const put=(fid,n,x,z)=>{names.push(n);at[fid]=[names.length-1,x,z,...at[fid]||[]]};
 /* every store of one kind: [name, x, z, outline] */
 const every=k=>{const out=[];for(const fid in kinds)if(kinds[fid].includes(k))for(const r of of(fid))if(r.k===k)out.push([r.n,r.x,r.z,fid]);return out};
 return {load,has,of,fit,update,put,every}
})();
