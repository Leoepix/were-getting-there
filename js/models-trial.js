/* The building trial: which surveyed outlines get a hand-designed model.
   Survey.build keeps the colliders and the building count; this draws. */
'use strict';
const Trial=(()=>{
 const ZONES=[
  {name:'Clarion Street',x:-262.5,z:2385.5,u:[-.1597,.9872],along:66,across:47.5,make:'south'},
  {name:'Hazel Avenue',x:-5132,z:167.7,u:[-.9867,-.1626],along:86,across:43,make:'west'}
 ];
 const on=typeof location==='undefined'||!new URLSearchParams(location.search).has('oldmodels');
 const local=(Z,x,z)=>[(x-Z.x)*Z.u[0]+(z-Z.z)*Z.u[1],-(x-Z.x)*Z.u[1]+(z-Z.z)*Z.u[0]];
 const SPECIAL={492450:'cityHall',316763:'oneLiberty'};
 function claim(cx,cz,fid){
  if(!on)return null;
  if(SPECIAL[fid]&&typeof Landmarks!=='undefined')return {special:SPECIAL[fid]};
  const Z=ZONES.find(Z=>{const [a,b]=local(Z,cx,cz);return Math.abs(a)<Z.along&&Math.abs(b)<Z.across});
  return Z?{zone:Z}:null
 }
 function streetsNear(t){
  const out=[];
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)out.push(...(Survey.data.tiles[tkey(t.i+i,t.j+j)]?.s||[]));
  return out
 }
 function draw(t,group,list){
  const g=new Mason.Builder(),signs=[],streets=streetsNear(t),solid=(p,e,w,d,y0,y1)=>{
   const o=addCol(p[0],p[1],w,d,Math.atan2(-e.u[1],e.u[0]),'tower');o.y0=y0-1;o.y1=y1;t.colO.push(o)};
  for(const b of list){
   if(b.claim.special){const m=Landmarks[b.claim.special](b,t);group.add(m);continue}
   const Z=b.claim.zone;
   Rowhomes[Z.make](g,b,{streets,y:Rebuild.surface,across:[-Z.u[1],Z.u[0]],block:solid,sign:(p,e,y,w,s)=>signs.push([p,e,y,w,s])})
  }
  for(const Z of ZONES)if(Z.make==='south'&&Math.floor(Z.x/128)===t.i&&Math.floor(Z.z/128)===t.j)street(g,Z);
  if(g.p.length)group.add(g.mesh('Rowhomes'));
  if(signs.length){
   const Q=new Quads();
   for(const [p,e,y,w,s] of signs)Q.add(p[0],y,p[1],Math.atan2(e.n[0],e.n[1]),w,w/8,s%14);
   group.add(Q.mesh())
  }
 }
 /* a saved parking spot, and sneakers over the wire */
 function street(g,Z){
  g.frame(Z.x,Z.z,Z.u[0],Z.u[1],-Z.u[1],Z.u[0]);
  const y=(u,d)=>Rebuild.surface(...g.at(u,d));
  Rowhomes.chair(g,-22,2.1,y(-22,2.1),0x2f7d4f);Rowhomes.cone(g,-24.3,2.1,y(-24.3,2.1));Rowhomes.cone(g,-19.6,2.2,y(-19.6,2.2));
  const h=y(-10,0)+5.7,n=8,w=5.2,p=i=>{const t=i/n*2-1;return [-10+t*.6,h-.35*(1-t*t),t*w]};
  for(let i=0;i<n;i++)g.bar(p(i),p(i+1),.012,0x222426);
  const m=p(4);for(const [s,l] of [[-.07,.42],[.09,.55]]){
   g.bar(m,[m[0]+s,m[1]-l,m[2]],.006,0xf0eee6);g.box(m[0]+s-.045,m[0]+s+.045,m[1]-l-.1,m[1]-l,m[2]-.12,m[2]+.16,0xf4f2ea,0,'');g.box(m[0]+s-.05,m[0]+s+.05,m[1]-l-.13,m[1]-l-.1,m[2]-.13,m[2]+.17,0xc8372f,0,'')}
 }
 return {claim,draw,ZONES}
})();
