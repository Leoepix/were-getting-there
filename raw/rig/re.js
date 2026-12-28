const out=[];const chk=(n,x,z)=>{TT.clr&&0;Game.P.x=x;Game.P.z=z;streamNear({x,z});const r=B2.reach(x,z);if(r)out.push(n+' '+r+' '+LLof(x,z).map(v=>v.toFixed(4))+' solid '+((solidAt(x,z,.3)||{}).tag||''));};
let n=0;for(const h of HUBS){if(!h.pos)continue;const p=h.P,mk=p.mark||p.B&&p.B.mark,t=h.mini||!p.B?L2W(p,mk[0],mk[1]):L2W(p,p.B.counter[0],p.B.counter[1]);chk('hub '+h.id,t.x,t.z);n++}
const t0=performance.now();for(const s of STOPS){const e=s.ent;if(!e||e.wx===undefined&&e.x===undefined)continue;const x=e.wx??e.x,z=e.wz??e.z;if(performance.now()-t0>window.LIM)break;if(s._c)continue;s._c=1;chk('stop '+s.line.id+' '+s.name,x,z);n++}
return n+' checked of '+STOPS.length+'\n'+out.join('\n')
