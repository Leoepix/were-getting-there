const o={},R=[];const p=new THREE.Vector3();let n=0;
for(const r of ROADS){if(r.gone||r.len<2)continue;let l=null,ls=0;for(let s=0;s<=r.len;s+=.5){for(const sd of [0]){r.pos(s,r.w*.5,p);const y=roadY(p.x,p.z,r,s);if(l!==null&&Math.abs(y-l)>.45){R.push([r.n,p.x|0,p.z|0,+(y-l).toFixed(2),r.c])}l=y;n++}}}
const by={};for(const q of R){const k=q[0]+'/'+Math.round(q[1]/40)+'/'+Math.round(q[2]/40);(by[k]=by[k]||[]).push(q)}
return [n,R.length,Object.keys(by).length,Object.values(by).sort((a,b)=>Math.max(...b.map(q=>Math.abs(q[3])))-Math.max(...a.map(q=>Math.abs(q[3])))).slice(0,45).map(v=>v[0].concat(v.length))]
