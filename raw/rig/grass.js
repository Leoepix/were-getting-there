/* places where the ground, not cut away, stands above a road's surface */
const p=new THREE.Vector3(),R=new Map();let n=0;for(const r of ROADS){if(r.gone||r.bfb)continue;for(let s=1;s<r.len;s+=2)for(const o of[-.6,0,.6]){r.pos(s,o*r.w,p);n++;if(r.kd(s)===2||r.kd(s)===3)continue;const y=roadY(p.x,p.z,r,s),t=terr(p.x,p.z);if(t-y<.06||overCut(p.x,p.z,0))continue;const k=r.i+'|'+Math.round(s/20);const e=R.get(k);if(!e||t-y>e[4])R.set(k,[r.n,p.x|0,p.z|0,s,+(t-y).toFixed(2),r.kd(s),r.lifted(s)])}}
const L=[...R.values()].sort((a,b)=>b[4]-a[4]);return [n,L.length,L.slice(0,40)]
