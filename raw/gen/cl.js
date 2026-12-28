// collision checks: walk a circle at each kind of thing and see how deep it gets
module.exports=async p=>p.evaluate(()=>{TT.start();const S=Game.save;S.stats.goons=5;const o=[];let bad=0;for(const s of STOPS)if(s.curb)for(const q of s.sp){const r=roadAt(q.x,q.z,16);if(r&&r.d<r.r.w+.3)bad++}o.push('stops on asphalt '+bad+' of '+STOPS.filter(s=>s.curb).length*2);
const push=(tx,tz,n)=>{let mn=1e9;for(let k=0;k<8;k++){const a=k*TAU/8,P=Game.P;P.x=tx+Math.cos(a)*5;P.z=tz+Math.sin(a)*5;for(let i=0;i<110;i++){const d=Math.hypot(tx-P.x,tz-P.z);if(d<.05)break;const q={x:P.x+(tx-P.x)/d*.09,z:P.z+(tz-P.z)/d*.09};Game.space.collide(q);P.x=q.x;P.z=q.z}mn=Math.min(mn,Math.hypot(tx-P.x,tz-P.z))}o.push(n+' closest '+mn.toFixed(2))};
const go=(x,z)=>{TT.at(x,z,0,.4)};
const e=ENTS.find(e=>e.st.under);go(e.x,e.z);push(e.x+Math.sin(e.ry)*2.1,e.z+Math.cos(e.ry)*2.1,'subway stairs');
const e2=ENTS.find(e=>!e.st.under&&e.st.line.y(e.st.s)>4);go(e2.x,e2.z);push(e2.x+Math.sin(e2.ry)*2.6,e2.z+Math.cos(e2.ry)*2.6,'el stairs');
const d=DOCKS[0];go(d.x,d.z);push(d.x,d.z,'bike dock');
const F=FRIENDS.bryce;go(F.x+2,F.z);for(let i=0;i<20;i++)Game.step(1/30);push(F.x,F.z,'Bryce '+!!F.m);
const P0=PLACES.find(p=>p.npcs.length&&p.h);go(...(q=>[q.x,q.z])(L2W(P0,0,6)));for(let i=0;i<10;i++)Game.step(1/30);const n=P0.npcs[0],w=L2W(P0,n.m.position.x,n.m.position.z);push(w.x,w.z,'npc at '+P0.h.name);
const c=Cars.a.filter(c=>c.r)[0];go(c.x,c.z);const c2=Cars.a.filter(c=>c.r&&Math.hypot(c.x-Game.P.x,c.z-Game.P.z)<200)[0];if(c2)push(c2.x,c2.z,'car');
let tt=0;const B=PHL.fit;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)if(Math.abs(B[i].o[0]-B[j].o[0])<60&&obbHit(B[i].o,B[j].o,-.1))tt++;o.push('towers '+B.length+' overlapping '+tt);
return o.join('\n')});
