/* The station houses that still stand on the Regional Rail lines, on their
   real footprints. Shapes come from map/rails.bin (stations.py: house). */
const StationDetail=(()=>{
 const LOOK={
  brick:{wall:'#8d4c3a',base:'#6f675d',trim:'#d9cfb8',frame:'#2f4a3c',roof:'#4a4644',door:'#2f4a3c'},
  stone:{wall:'#8e897d',base:'#6d685f',trim:'#c9c1ae',frame:'#3f5a48',roof:'#4f4a48',door:'#5a3324'},
  frame:{wall:'#c2a878',base:'#7b7468',trim:'#6a3526',frame:'#6a3526',roof:'#5a4a40',door:'#6a3526'},
  furness:{wall:'#93503c',base:'#7a7468',trim:'#3f5f4a',frame:'#2f4d3b',roof:'#54605f',door:'#2f4d3b'},
  chateau:{wall:'#a9704f',base:'#847a6c',trim:'#d8c8a8',frame:'#5b3a2a',roof:'#4b5557',door:'#4a2c20'}
 };
 function build(c,g,st){
  const h=st.house;if(!h)return;const L=Outdoor.house(st)||LOOK[h.look],furn=Outdoor.house(st)?L.turret||L.beams:h.look==='furness'||h.look==='chateau',R=h.ring,n=R.length,two=h.h>5.4,floors=two?Math.max(2,Math.round(h.h/3.6)):1,fh=h.h/floors,top=h.y+h.h;
  // The side that faces the tracks carries the name.
  const near=st.P.flatMap(p=>p.c).reduce((a,q)=>{const d=Math.hypot(q[0]-R[0][0],q[1]-R[0][1]);return d<a[0]?[d,q]:a},[1e9,null])[1];
  let best=null;
  for(let i=0;i<n;i++){
   const a=R[i],b=R[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;
   const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,nx=tz,nz=-tx,ry=Math.atan2(-tz,tx),at=(s,y,o=0)=>[a[0]+tx*s+nx*o,y,a[1]+tz*s+nz*o];
   const wall=(s0,s1,y0,y1,o,k)=>{g.quad(at(s1,y0,o),at(s0,y0,o),at(s0,y1,o),at(s1,y1,o),k)};
   wall(0,l,h.y-1.2,top,0,L.wall);if(L.wall2&&two)wall(0,l,h.y+fh,top,.02,L.wall2);
   // Half-timbering over the ground floor, or white panels in the end walls.
   if(L.beams&&two){for(let s=0;s<=l;s+=l/Math.max(1,Math.round(l/1.25)))g.box(...at(s,h.y+fh*1.5,.05),.14,fh,.06,L.beams,{ry});g.box(...at(l/2,h.y+fh*1.5,.05),l,.13,.06,L.beams,{ry})}
   if(L.panel&&two&&l>2.5&&l<8)g.box(...at(l/2,h.y+fh+.55,.04),l*.7,.8,.08,L.panel,{ry});wall(-.04,l+.04,h.y-1.2,h.y+.7,.06,L.base);g.quad(at(l,h.y+.7,.06),at(0,h.y+.7,.06),at(0,h.y+.7,0),at(l,h.y+.7,0),L.trim);
   for(let f=1;f<floors;f++)g.box(...at(l/2,h.y+f*fh,.03),l,.18,.1,L.trim,{ry});g.box(...at(l/2,top-.18,.04),l,.3,.12,L.trim,{ry});
   const m=Math.floor((l-.7)/2.5);
   for(let f=0;f<floors;f++)for(let j=0;j<m;j++){
    const s=l*(j+.5)/m,y=h.y+f*fh,door=f===0&&j===Math.floor(m/2)&&l>4.5,w=door?1.15:1.0,y0=door?.1:1.0,y1=Math.min(fh-.65,door?2.6:2.75);if(y1-y0<.6)continue;
    g.box(...at(s,y+(y0+y1)/2,.03),w+.26,y1-y0+.26,.1,L.trim,{ry});g.box(...at(s,y+(y0+y1)/2,.07),w,y1-y0,.08,door?L.door:'#39505c',{ry});
    if(!door){g.box(...at(s,y+(y0+y1)/2,.115),.06,y1-y0,.04,L.frame,{ry});g.box(...at(s,y+lerp(y0,y1,.55),.115),w,.06,.04,L.frame,{ry});if(furn)g.box(...at(s,y+y1+.22,.05),w+.36,.2,.14,L.trim,{ry})}
    else{g.box(...at(s,y+lerp(y0,y1,.72),.115),w-.3,.7,.03,'#39505c',{ry});g.bx(...at(s,y-.6,.75),w+.7,.62,1.3,'#9c968a',{ry})}
   }
   // Eave brackets.
   if(L.flat){g.box(...at(l/2,top+.3,-.15),l+.1,.7,.34,L.wall,{ry});g.box(...at(l/2,top+.7,-.15),l+.2,.14,.46,L.trim,{ry})}else if(h.look!=='chateau')for(let s=.6;s<l-.3;s+=1.7)g.rod(V3(...at(s,top-1.0,.08)),V3(...at(s,top-.08,.95)),.055,L.frame,{t:'cyl6'});
   if(L.timber&&!two){wall(0,l,h.y+1.15,top,.025,L.timber);for(let s=0;s<=l+.01;s+=l/Math.max(1,Math.round(l/1.25)))g.box(...at(s,h.y+(fh+1.15)/2,.06),.13,fh-1.15,.06,L.frame,{ry});g.box(...at(l/2,h.y+1.15,.06),l,.13,.07,L.frame,{ry})}
   // Gabled dormers rise from the wall through the eaves.
   if(L.dormers&&two&&l>7){const k=Math.max(1,Math.round(l/4.2));for(let j=0;j<k;j++){const s=l*(j+.5)/k,H=1.55,W=1.0,a=at(s-W,top-.1,.95),b=at(s+W,top-.1,.95),d=at(s,top+H,.95),e=at(s,top+H,-2.3),A=at(s-W-.15,top-.2,1.1),B=at(s+W+.15,top-.2,1.1),D=at(s,top+H+.08,1.1);g.quad(a,b,d,d,L.panel||L.trim);g.quad(b,a,d,d,L.panel||L.trim);g.quad(A,D,e,at(s-W-.15,top-.2,-.3),L.roof);g.quad(D,B,at(s+W+.15,top-.2,-.3),e,L.roof);g.rod(V3(...A),V3(...D),.07,L.frame);g.rod(V3(...D),V3(...B),.07,L.frame)}}
   // A slate skirt between the floors, on brackets: the porch of a Pennsylvania Railroad station.
   if(L.skirt&&two&&l>1){const o=1.75,y=h.y+fh,c=[at(-.5,y-.55,o),at(l+.5,y-.55,o),at(l,y+.28,.03),at(0,y+.28,.03)];g.quad(...c,L.roof);const d=c.map(p=>[p[0],p[1]-.08,p[2]]);g.quad(d[1],d[0],d[3],d[2],L.trim);g.rod(V3(...c[0]),V3(...c[1]),.07,L.frame);for(let s=.4;s<l;s+=2.4)g.rod(V3(...at(s,y-1.35,.08)),V3(...at(s,y-.55,o-.2)),.055,L.frame)}
   if(L.awning&&l===Math.max(...R.map((p,k)=>Math.hypot(R[(k+1)%n][0]-p[0],R[(k+1)%n][1]-p[1])))){g.box(...at(l/2,h.y+2.95,.9),3.4,.22,1.8,L.awning,{ry})}
   if(near){const d=(near[0]-a[0]-tx*l/2)*nx+(near[1]-a[1]-tz*l/2)*nz,v=l*(d>0?1:0)*Math.max(0,d/(Math.hypot(near[0]-a[0],near[1]-a[1])||1));if(l>4&&(!best||v>best.v))best={v,at,l,ry:Math.atan2(nx,nz)}}
   const o=addCol((a[0]+b[0])/2-nx*.2,(a[1]+b[1])/2-nz*.2,l/2,.2,Math.atan2(-tz,tx),'station house');o.y0=h.y-1.5;o.y1=h.top;c.col.push(o)
  }
  if(L.flat){for(const [a,b,d] of h.roof){const q=[a,b,d].map(p=>[p[0],top+.05,p[2]]);g.quad(q[0],q[1],q[2],q[2],L.roof);g.quad(q[2],q[1],q[0],q[0],L.roof)}}
  else for(const [a,b,d] of h.roof){g.quad(a,b,d,d,L.roof);const q=[a,b,d].map(p=>[p[0],p[1]-.16,p[2]]);g.quad(q[2],q[1],q[0],q[0],L.frame)}
  // Chimneys on the longest line of the house, and a dormer turret on the Furness ones.
  const cx=R.reduce((s,p)=>s+p[0],0)/n,cz=R.reduce((s,p)=>s+p[1],0)/n,i=R.map((p,i)=>Math.hypot(R[(i+1)%n][0]-p[0],R[(i+1)%n][1]-p[1])).reduce((m,v,i,a)=>v>a[m]?i:m,0),a=R[i],b=R[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,ry=Math.atan2(-tz,tx);
  if(!L.flat)for(const e of two||l>16?[-.24,.24]:[.2]){const x=cx+tx*l*e,z=cz+tz*l*e;g.bx(x,top-.2,z,.95,h.top-top+1.5,.7,L.wall,{ry});g.bx(x,h.top+1.3,z,1.15,.22,.9,L.trim,{ry});for(const s of[-.22,.22])g.cyl(x+tx*s,h.top+1.5,z+tz*s,.12,.4,'#8a4a34')}
  if(Outdoor.house(st)?L.turret:h.look==='furness'||h.look==='chateau'){
   const y=h.top-.9;g.bx(cx,y-1.2,cz,2.6,2.6,2.6,L.wall,{ry});for(const [u,v,r] of[[1.32,0,Math.PI/2],[-1.32,0,Math.PI/2],[0,1.32,0],[0,-1.32,0]])g.box(cx+tx*u-tz*v,y+.65,cz+tz*u+tx*v,1.2,.9,.08,'#39505c',{ry:ry+r});
   const q=[[-1.7,-1.7],[1.7,-1.7],[1.7,1.7],[-1.7,1.7]].map(([u,v])=>[cx+tx*u-tz*v,y+1.4,cz+tz*u+tx*v]),p=[cx,y+4.0,cz];for(let k=0;k<4;k++){g.quad(q[k],q[(k+1)%4],p,p,L.roof);g.quad(q[(k+1)%4],q[k],p,p,L.roof)}
   g.cyl(cx,y+3.9,cz,.05,1.2,L.frame);g.sph(cx,y+5.1,cz,.12,L.frame)
  }
  if(best)Stations.plate(c.grp,st,best.at(best.l/2,h.y+Math.min(3.05,h.h-.55),.12),best.ry)
 }
 return {build}
})();
