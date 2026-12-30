/* Land-use is sampled at the lot, not at the neighbourhood or road centre.
   The offline grid is built from public GIS polygons by raw/gen/landuse.py. */
'use strict';
const LandUse = (() => {
  const {x0,z0,step,width,height,runs,parks} = LAND_GRID;
  function decode(bytes) {
    const out = new Uint8Array(width * height);
    let p = 0, i = 0;
    const read = () => { let v = 0, shift = 0, b; do { b = bytes[p++]; v += (b & 127) * 2 ** shift; shift += 7; } while (b & 128); return v; };
    while(p < bytes.length) { i += read(); const n = read(), value = bytes[p++]; out.fill(value,i,i+n); i += n; }
    return out;
  }
  let land,park;
  async function load() { [land,park]=await Promise.all([unpack(runs,Uint8Array),unpack(parks,Uint8Array)]).then(a=>a.map(decode)); }
  function sample(grid,x,z) {
    if (typeof CityScale !== 'undefined' && CityScale.metric && !assemblingLegacy) {
      x/=CityScale.factor; z/=CityScale.factor;
    }
    const a = Math.floor((x-x0)/step), b = Math.floor((z-z0)/step);
    return grid && a >= 0 && a < width && b >= 0 && b < height ? grid[b*width+a] : 0;
  }
  const at = (x,z) => sample(land,x,z), parkAt = (x,z) => sample(park,x,z);
  function treePark(x,z,pad=0) {
    if(!parkAt(x,z)) return false;
    // The baked cells are already inset from the source boundary. Test crown
    // extents too, rather than allowing foliage across the park perimeter.
    return !pad || [[-pad,0],[pad,0],[0,-pad],[0,pad],[-pad,-pad],[-pad,pad],[pad,-pad],[pad,pad]].every(([a,b])=>parkAt(x+a,z+b));
  }
  const uses = ['unknown','residential','mixed','retail','office','institution','industrial','open','mixed','retail','office','institution','industrial'];
  function type(x,z) { return uses[at(x,z)] || 'unknown'; }
  function apply(L, name, hash) {
    const u = type(L.x,L.z);
    // Existing real shop names are stronger evidence than zoning permissions.
    const use = name ? (u === 'retail' ? 'retail' : 'mixed') : u;
    if(use === 'unknown' || use === 'open' || L.church) return L;
    L.landUse=use;
    if(use === 'residential') {
      if(L.st===1) { L.st=0; L.shop=-1; delete L.nm; }
      return L;
    }
    const q=hash(L.x|0,L.z|0), actual=at(L.x,L.z)>=8 || !!name;
    if(use==='mixed' && !actual && q<.42 && L.shop<0) return L;
    const shop = use==='retail'||use==='mixed';
    // Preserve existing footprint/height and every clearance check. Detached
    // houses gain a flat commercial/institutional envelope instead of a roof.
    L.k = L.k==='row' && use==='mixed' ? 'row' : 'big';
    L.st = shop?1:use==='office'?4:2;
    L.por=false; L.mod=false; L.church=0; delete L.mural;
    L.shop=shop ? (L.shop>=0?L.shop:Math.floor(q*32)) : -1;
    L.q = Number.isFinite(L.q) ? L.q : Math.floor(q*9999);
    L.n = Number.isFinite(L.n) ? L.n : 0;
    if(name) L.nm=name;
    if(use==='retail') {
      // Large single-purpose shops have low parapets; keep true taller blocks.
      L.c=['#bdb7a9','#c6c4be','#a6adb1','#d4bea3','#a18b77'][Math.floor(q*5)];
      if(L.h<10 && L.w>7) L.h=Math.max(4.4,Math.min(L.h,6.2+q*1.8));
    } else if(use==='office') L.c=['#798995','#a0a9ae','#879b9c','#b0b4b7'][Math.floor(q*4)];
    else if(use==='institution') L.c=['#b6a58d','#a57c65','#a8a3a0','#c1b7a3'][Math.floor(q*4)];
    else if(use==='industrial') L.c=['#929998','#b0a69b','#867d73','#a29d95'][Math.floor(q*4)];
    return L;
  }
  return {load,at,type,treePark,forest:(x,z)=>parkAt(x,z)===2,apply};
})();
