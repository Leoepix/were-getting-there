const t=await (await fetch("/raw/gen/ramps.js")).text();(0,eval)(t);const t0=performance.now();const r=await BAKERAMPS();r.ms=performance.now()-t0;return JSON.stringify(r,null,0)
