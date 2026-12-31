/* Rowhomes fitted to surveyed outlines. Doors, windows, steps and trim keep
   human size: a wider lot gets more windows, never stretched ones. */
'use strict';
const Rowhomes=(()=>{
 const S=FINISH;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 /* Drop survey vertices that only wobble a wall by a few centimetres. */
 function tidy(ring,fronts){
  let e=ring.map((p,i)=>({p,f:fronts[i]||0}));
  for(let go=true;go&&e.length>4;){
   go=false;
   for(let i=0;i<e.length&&e.length>4;i++){
    const a=e[(i+e.length-1)%e.length],b=e[i],c=e[(i+1)%e.length];
    if(!a.f!==!b.f||(a.f===3)!==(b.f===3))continue;
    const dx=c.p[0]-a.p[0],dz=c.p[1]-a.p[1],l=Math.hypot(dx,dz)||1;
    if(Math.abs((b.p[0]-a.p[0])*dz-(b.p[1]-a.p[1])*dx)/l<.16&&dot([b.p[0]-a.p[0],b.p[1]-a.p[1]],[dx,dz])>0){
     /* 3: a wall cut to clear a railway (js/rails.js). Along a curve the corners
        dropped earlier count too, or it creeps into the trains */
     if(a.f===3){const gone=[...a.gone||[],b.p,...b.gone||[]];if(gone.some(p=>Math.abs((p[0]-a.p[0])*dz-(p[1]-a.p[1])*dx)/l>.12))continue;a.gone=gone}
     if(Math.abs(b.f)>Math.abs(a.f))a.f=b.f;
     e.splice(i,1);go=true;break
    }
   }
  }
  return e
 }
 const area=r=>{let s=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
 /* Every edge gets its outward normal and, if it looks onto a street, `street`. */
 function edges(ring,fronts,streets){
  const e=tidy(ring,fronts),turn=area(e.map(v=>v.p))>0?1:-1;
  return e.map((v,i)=>{
   const a=v.p,b=e[(i+1)%e.length].p,w=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/w,(b[1]-a[1])/w],n=[u[1]*turn,-u[0]*turn],m=mix(a,b,.5);
   let street=0;
   if(v.f&&v.f!==3&&w>.4)for(const [,pts] of streets)for(let j=1;j<pts.length&&!street;j++){
    const p=pts[j-1],q=pts[j],r=[q[0]-p[0],q[1]-p[1]],det=n[0]*r[1]-n[1]*r[0];
    if(Math.abs(det)/Math.hypot(...r)<.75)continue;
    const d=[p[0]-m[0],p[1]-m[1]],t=(d[0]*r[1]-d[1]*r[0])/det,s=(d[0]*n[1]-d[1]*n[0])/det;
    if(t>1&&t<34&&s>-.15&&s<1.15)street=t
   }
   /* homes behind lawns count when the city map calls the wall a street front */
   if(!(street&&street<14.5))street=Math.abs(v.f)===2&&w>2.2?street||20:0;
   return {a,b,w,u,n,f:v.f,street}
  }).filter(v=>v.w>.02)
 }
 const put=(g,e)=>g.frame(e.a[0],e.a[1],e.u[0],e.u[1],e.n[0],e.n[1]);

 /* ---------- parts, all in the wall's own frame ---------- */
 function window_(g,u0,u1,y0,y1,o){
  const r=.13,t=o.trim,m=(u0+u1)/2,s=o.seed;
  if(g.lod){ /* painted flat into the opening, so nothing can flicker far away */
   const uv=[[s,0],[s,0],[s,1],[s,1]];
   if(g.lod>1)return g.face(u0,u1,y0,y1,0,0x26343e,S.glass,uv);
   const k=.07,h=lerp(y0,y1,.52);
   g.face(u0,u0+k,y0,y1,0,t);g.face(u1-k,u1,y0,y1,0,t);
   for(const [a,b] of [[y0,y0+k],[h-k/2,h+k/2],[y1-k,y1]])g.face(u0+k,u1-k,a,b,0,t);
   g.face(u0+k,u1-k,y0+k,h-k/2,0,0x26343e,S.glass,[[s,0],[s,0],[s,.5],[s,.5]]);g.face(u0+k,u1-k,h+k/2,y1-k,0,0x26343e,S.glass,[[s,.5],[s,.5],[s,1],[s,1]]);
   if(!o.plain){g.box(u0-.09,u1+.09,y0-.13,y0,0,.09,o.stone,0,'blru');if(o.lintel!=='none')g.face(u0-.12,u1+.12,y1,y1+.21,.035,o.lintel==='hood'?o.accent:o.stone);
    if(o.shutter)for(const a of [u0-.42,u1+.04])g.face(a,a+.38,y0,y1,.04,o.shutter)}
   return
  }
  g.box(u0,u1,y0,y1,-r,0,o.reveal??o.wall,0,'bf');               /* reveal, inside out */
  for(const [a,b,n] of [[u0,u0,1],[u1,u1,-1]])g.poly([[a,y0,-r],[a,y0,0],[a,y1,0],[a,y1,-r]],[n,0,0],o.wall,0);
  g.poly([[u0,y1,-r],[u1,y1,-r],[u1,y1,0],[u0,y1,0]],[0,-1,0],o.wall,0);
  g.poly([[u0,y0,-r],[u1,y0,-r],[u1,y0,0],[u0,y0,0]],[0,1,0],t,0);
  const pane=(a,b,c,d,z)=>g.face(a,b,c,d,z,0x26343e,S.glass,[[s,0],[s,0],[s,1],[s,1]]);
  pane(u0,u1,y0,y1,-r);
  const k=.065,z=-r+.05;
  g.box(u0,u0+k,y0,y1,-r,z,t);g.box(u1-k,u1,y0,y1,-r,z,t);g.box(u0+k,u1-k,y1-k,y1,-r,z,t);g.box(u0+k,u1-k,y0,y0+k,-r,z,t);
  const mid=lerp(y0,y1,.52);g.box(u0+k,u1-k,mid-.035,mid+.035,-r,z+.01,t);
  if(u1-u0>1.35)g.box(m-.06,m+.06,y0,y1,-r,z+.01,t);
  if(o.grid&&u1-u0<1.35)g.box(m-.015,m+.015,mid,y1-k,-r,z-.02,t);
  if(o.plain)return;
  g.box(u0-.09,u1+.09,y0-.13,y0,0,.09,o.stone);
  if(o.lintel==='flat')g.box(u0-.14,u1+.14,y1,y1+.21,0,.035,o.stone);
  else if(o.lintel==='key'){g.box(u0-.1,u1+.1,y1,y1+.2,0,.03,o.brick2,S.brick);g.box(m-.11,m+.11,y1-.02,y1+.27,0,.07,o.stone)}
  else if(o.lintel==='hood'){g.box(u0-.12,u1+.12,y1,y1+.16,0,.07,o.accent);g.box(u0-.19,u1+.19,y1+.16,y1+.25,0,.15,o.accent)}
  else g.box(u0-.05,u1+.05,y1,y1+.2,0,.015,o.brick2,S.brick);
  if(o.shutter)for(const a of [u0-.42,u1+.04]){
   g.box(a,a+.38,y0,y1,0,.05,o.shutter);
   for(let y=y0+.12;y<y1-.12;y+=.16)g.box(a+.05,a+.33,y,y+.045,.05,.075,o.shutter)
  }
  if(o.ac){g.box(m-.32,m+.32,y0,y0+.42,-r,.34,0xd9d6cc);g.box(m-.27,m+.27,y0+.06,y0+.36,.34,.345,0x8f918d)}
 }
 function door(g,u0,u1,y0,o){
  const h=2.12,r=.16,m=(u0+u1)/2,top=y0+h+.42;Mason.mark?.(g,m,y0,'home');
  if(g.lod){g.face(u0,u1,y0,y0+h,0,o.door);g.face(u0,u1,y0+h,top,0,0x2c3a42,S.glass,[[.55,0],[.55,0],[.55,1],[.55,1]]);
   if(g.lod<2){g.face(u0-.13,u0,y0,top,.05,o.trim);g.face(u1,u1+.13,y0,top,.05,o.trim);g.box(u0-.2,u1+.2,top,top+.17,0,.12,o.trim,0,'blr')}return}
  for(const [a,n] of [[u0,1],[u1,-1]])g.poly([[a,y0,-r],[a,y0,0],[a,top,0],[a,top,-r]],[n,0,0],o.trim,0);
  g.poly([[u0,top,-r],[u1,top,-r],[u1,top,0],[u0,top,0]],[0,-1,0],o.trim,0);
  g.poly([[u0,y0,-r],[u1,y0,-r],[u1,y0,0],[u0,y0,0]],[0,1,0],o.stone,0);
  g.face(u0,u1,y0,y0+h,-r,o.door);
  g.face(u0,u1,y0+h,top,-r+.01,0x2c3a42,S.glass,[[.55,0],[.55,0],[.55,1],[.55,1]]);
  g.box(u0,u1,y0+h-.04,y0+h+.05,-r,-r+.07,o.trim);
  const w=u1-u0;
  for(const [a,b,c,d] of [[.12,.45,.2,.85],[.55,.88,.2,.85]])g.box(u0+w*a,u0+w*b,y0+c,y0+d,-r,-r+.03,o.door2);
  if(o.lite)g.face(u0+w*.16,u0+w*.84,y0+1.05,y0+1.92,-r+.02,0x33424a,S.glass,[[o.seed,0],[o.seed,0],[o.seed,1],[o.seed,1]]);
  else for(const [a,b] of [[.12,.45],[.55,.88]])g.box(u0+w*a,u0+w*b,y0+1.02,y0+1.92,-r,-r+.03,o.door2);
  g.box(u1-.17,u1-.09,y0+.96,y0+1.04,-r,-r+.08,0xd8b45a);
  g.box(m-.12,m+.12,y0+.9,y0+.96,-r,-r+.05,0xd8b45a);
  g.box(u0-.13,u0,y0,top,0,.06,o.trim);g.box(u1,u1+.13,y0,top,0,.06,o.trim);
  g.box(u0-.2,u1+.2,top,top+.17,0,.12,o.trim);
  if(o.lamp){g.box(u1+.2,u1+.32,y0+1.75,y0+2.02,0,.14,0x2a2a2a);g.box(u1+.215,u1+.305,y0+1.79,y0+1.97,.14,.155,0xffe3a8,S.glass)}
 }
 /* three or four pale marble steps, scrubbed on Saturdays */
 function stoop(g,u0,u1,low,y,o){
  const n=Math.max(1,Math.round((y-low)/.19)),h=(y-low)/n,a=u0-.16,b=u1+.16;
  if(g.lod){const d=.42+(n-1)*.27;g.lod<2?(g.box(a,b,low-.2,(y+low)/2,0,d,o.steps,0,'bu'),g.box(a,b,(y+low)/2,y-.02,0,d*.55,o.steps,0,'bu')):g.box(a,b,low-.2,(y+low)/2,0,d,o.steps,0,'blru');return d}
  for(let i=0;i<n;i++)g.box(a,b,low-.3,y-h*i-.02,0,.42+i*.27,o.steps,o.stepKind??0);
  const deep=.42+(n-1)*.27;
  if(o.rail)for(const u of o.rail===2?[a+.05,b-.05]:[o.railSide?a+.05:b-.05]){
   const c=o.railCol;g.bar([u,y-.02,.1],[u,y+.86,.1],.018,c);g.bar([u,low+.12,deep-.12],[u,low+1.02,deep-.12],.018,c);
   g.bar([u,y+.86,.1],[u,low+1.02,deep-.12],.022,c);
   for(let i=1;i<4;i++){const t=i/4,d=lerp(.1,deep-.12,t);g.bar([u,lerp(y,low+.12,t),d],[u,lerp(y+.86,low+1.02,t),d],.01,c)}
  }
  return deep
 }
 function cornice(g,u0,u1,y,o,lip=0){
  const c=o.cornice,d=o.deep??.42,h=o.tall??.62;
  if(g.lod>1)return g.box(u0,u1,y-h*.7,y+.05,0,d*.8,c,0,'blr');
  if(g.lod){g.box(u0,u1,y-h,y-.2,0,.12,o.accent,0,'blrt');return g.box(u0,u1,y-.2,y+.05,0,d,c)}
  g.box(u0,u1,y-h,y-.2,0,.09,c);g.box(u0,u1,y-h-.07,y-h+.03,0,.15,o.accent);
  g.box(u0-lip,u1+lip,y-.2,y-.08,0,d-.1,c);g.box(u0-lip,u1+lip,y-.08,y+.05,0,d,c);
  const n=Math.max(2,Math.round((u1-u0)/(o.every??.62)));
  for(let i=0;i<=n;i++){
   const u=lerp(u0+.1,u1-.1,i/n),k=.055;
   g.box(u-k,u+k,y-.34,y-.2,.09,d-.13,o.accent);g.box(u-k,u+k,y-h+.05,y-.34,.09,.2,o.accent);
   if(i<n&&o.dent){const v=(u0+u1-.2-(u1-u0-.2)*(1-(2*i+1)/n))/2+0;g.box(v-.13,v+.13,y-h+.1,y-.3,.09,.12,o.accent)}
  }
 }
 function awning(g,u0,u1,y,o,deep=.95,drop=.5){
  const n=g.lod>1?1:Math.max(4,Math.round((u1-u0)/(g.lod?.44:.22))),[a,b]=o;
  for(let i=0;i<n;i++){
   const p=lerp(u0,u1,i/n),q=lerp(u0,u1,(i+1)/n),c=i%2?a:b;
   g.poly([[p,y,0],[q,y,0],[q,y-drop,deep],[p,y-drop,deep]],[0,deep,drop],c);
   if(g.lod)continue;
   g.poly([[p,y-.03,0],[q,y-.03,0],[q,y-drop-.03,deep],[p,y-drop-.03,deep]],[0,-deep,-drop],c);
   g.box(p,q,y-drop-.17,y-drop,deep-.02,deep,c,0,'')
  }
  for(const u of [u0,u1])g.poly([[u,y,0],[u,y-drop,deep],[u,y-drop-.17,deep],[u,y-drop-.17,0]],[u===u0?-1:1,0,0],a)
 }
 function flag(g,u,y,cols,dir=1){if(g.lod)return;
  g.bar([u,y,.03],[u,y+.75,1.15],.018,0xe8e4d8);
  const n=cols.length,w=.95;
  for(let i=0;i<n;i++)for(const s of [1,-1]){
   const p=t=>[u+s*.004,y+.72-.02-t*.02,1.1-t*w*.62],q=t=>{const v=p(t);return [v[0],v[1]-.62-t*.32,v[2]]};
   g.poly([p(i/n),p((i+1)/n),q((i+1)/n),q(i/n)],[s,0,0],cols[i])
  }
 }
 function planter(g,u,d,y,r){if(g.lod)return;
  g.turn(u,d,[[.13,y],[.2,y+.32],[0,y+.32]],8,0xb4633f);
  for(let i=0;i<5;i++){const a=i*1.26+r,c=[0xe04f6d,0xf2c84b,0xffffff,0xd8567f,0xf08a3c][(i+r*7|0)%5];g.turn(u+Math.cos(a)*.1,d+Math.sin(a)*.1,[[0,y+.3],[.11,y+.42],[0,y+.56]],5,0x4e7d3a);g.turn(u+Math.cos(a)*.13,d+Math.sin(a)*.13,[[.05,y+.53],[.05,y+.6],[0,y+.62]],5,c)}
 }
 function chair(g,u,d,y,c){ /* folding lawn chair */if(g.lod)return;
  const m=0xcfd3d6;
  for(const s of [-.25,.25]){g.bar([u+s,y,d+.24],[u+s,y+.62,d-.22],.015,m);g.bar([u+s,y,d-.24],[u+s,y+.4,d+.24],.015,m);g.bar([u+s,y+.4,d-.2],[u+s,y+.92,d-.34],.015,m);g.bar([u+s,y+.6,d-.26],[u+s,y+.6,d+.2],.02,0xf2f0ea)}
  for(let i=0;i<4;i++){g.box(u-.25,u+.25,y+.39,y+.4,d-.2+i*.11,d-.11+i*.11,i%2?0xf3efe2:c,0,'');g.box(u-.25,u+.25,y+.47+i*.11,y+.56+i*.11,d-.3-i*.02,d-.29-i*.02,i%2?0xf3efe2:c,0,'')}
 }
 function cone(g,u,d,y){g.box(u-.18,u+.18,y,y+.03,d-.18,d+.18,0xe8571d,0,'');g.turn(u,d,[[.13,y+.03],[.09,y+.3]],10,0xf0641e);g.turn(u,d,[[.09,y+.3],[.065,y+.46]],10,0xf6f2ea);g.turn(u,d,[[.065,y+.46],[.03,y+.7],[0,y+.7]],10,0xf0641e)}
 function trash(g,u,d,y,c){if(g.lod)return;g.turn(u,d,[[.2,y],[.25,y+.72],[.27,y+.72],[.27,y+.78],[.1,y+.87],[0,y+.87]],10,c)}

 function bay(g,F,p,q,out_,k,y0,y1,lev,o,seed){ /* three-sided bay; returns its corners */
   const P=[[p,0],[p+k,out_],[q-k,out_],[q,0]];
   for(let i=0;i<3;i++){
    const A=P[i],C_=P[i+1],a=g.at(...A),c=g.at(...C_),l=Math.hypot(C_[0]-A[0],C_[1]-A[1]),u=[(c[0]-a[0])/l,(c[1]-a[1])/l],m=[(C_[1]-A[1])/l,(C_[0]-A[0])/l],n=[F.u[0]*-m[0]+F.n[0]*m[1],F.u[1]*-m[0]+F.n[1]*m[1]],keep=g.f;
    g.frame(a[0],a[1],u[0],u[1],n[0],n[1]);
    const hs=lev.map(y=>[i===1?l*.12:l*.16,i===1?l*.88:l*.84,y+.72,y+2.4]);
    g.wall(0,l,y0,y1,hs,o.trim,S.plain);
    hs.forEach((h,j)=>{window_(g,...h,{...o,trim:o.accent,wall:o.trim,plain:1,seed:hash2(i*5+j,seed+3)});g.box(.08,l-.08,h[2]-.58,h[2]-.12,0,.035,o.accent);g.box(.0,l,h[2]-.08,h[2],0,.07,o.trim)});
    g.box(0,l,y0-.1,y0+.08,-.05,.08,o.accent);
    cornice(g,0,l,y1,{...o,tall:.5,deep:.3,every:.4,dent:0});
    g.frame(...keep)
   }
   g.poly([[P[0][0],y0-.1,0],[P[1][0],y0-.1,out_],[P[2][0],y0-.1,out_],[P[3][0],y0-.1,0]],[0,-1,0],o.trim);
   return P
 }
 function dormer(g,p,q,y0,y1,o,slate,seed){
    const m=(p+q)/2;
    g.wall(p,q,y0-.1,y1,[[p+.2,q-.2,y0+.05,y1-.12]],o.trim,S.plain,.02);
    const keep=g.f,at=g.at(0,.02);g.frame(at[0],at[1],...keep.slice(2));window_(g,p+.2,q-.2,y0+.05,y1-.12,{...o,trim:o.accent,wall:o.trim,plain:1,seed:seed});g.frame(...keep);
    for(const [u,s] of [[p,-1],[q,1]])g.poly([[u,y0-.1,.02],[u,y1,.02],[u,y1,-1],[u,y0-.1,-.4]],[s,0,0],slate,S.slate);
    const pk=y1+.62;
    g.poly([[p-.1,y1,.05],[q+.1,y1,.05],[m,pk,.05]],[0,0,1],o.trim);g.poly([[p+.18,y1+.09,.07],[q-.18,y1+.09,.07],[m,pk-.14,.07]],[0,0,1],o.accent);
    g.poly([[p-.16,y1-.04,.16],[m,pk+.06,.16],[m,pk+.06,-1.3],[p-.16,y1-.04,-1.3]],[-1,1,0],slate,S.slate);
    g.poly([[q+.16,y1-.04,.16],[m,pk+.06,.16],[m,pk+.06,-1.3],[q+.16,y1-.04,-1.3]],[1,1,0],slate,S.slate)
 }
 /* Openings along a wall: n windows of width w centred in [a,b]. */
 function spread(a,b,n,w){const out=[];for(let i=0;i<n;i++){const m=lerp(a,b,(i+.5)/n);out.push([m-w/2,m+w/2])}return out}
 function common(g,E,house,o){ /* party and rear walls, roof, roof clutter */
  const {top,bottom,floor0,fh,floors}=house;
  for(const e of E){
   if(e.done)continue;
   put(g,e);
   const holes=[];
   if(e.f&&e.w>1.9&&!o.blank&&g.lod<2){
    const n=Math.max(1,Math.floor(e.w/3.4)),side=e.w>7;
    for(let k=0;k<floors;k++)for(const [i,[a,b]] of spread(.3,e.w-.3,n,.82).entries()){
     if(side&&hash2(i*31+k,house.seed)<.35)continue;
     const y=floor0+k*fh+.95;if(y+1.35>top-.3)continue;holes.push([a,b,y,y+1.35])
    }
   }
   g.wall(0,e.w,bottom,top,holes,o.side??o.wall,o.sideKind??S.brick);
   holes.forEach(([a,b,c,d],i)=>window_(g,a,b,c,d,{...o,wall:o.side??o.wall,trim:0xe9e6dc,seed:hash2(i*7+house.seed,5),plain:1}));
   if(g.lod>1)continue;
   if(e.f&&!o.blank)g.box(0,e.w,top-.02,top+.07,-.14,.05,0x8b8d8b);
   if(!e.f)g.box(0,e.w,top-.3,top+.2,-.13,0,o.cope??0x9b958a,0,'u')
  }
 }
 function roof(g,ring,y,col){
  g.world();
  const v=ring.map(p=>new T3.Vector2(...p));
  for(const f of T3.ShapeUtils.triangulateShape(v,[]))g.poly(f.map(i=>[ring[i][0],y,ring[i][1]]),[0,1,0],col,0)
 }
 function clutter(g,e,house,o,R){
  if(g.lod>1)return;
  const {top}=house,y=top-.25;put(g,e);
  const back=-house.depth;
  g.box(.16,.66,y,top+.95,back*.4-.4,back*.4+.4,o.side??o.wall,S.brick,'u');g.box(.1,.72,top+.95,top+1.05,back*.4-.46,back*.4+.46,0xb9b2a4,0,'');
  if(g.lod)return;
  for(const d of [-.2,.2])g.turn(.41,back*.4+d,[[.1,top+1.05],[.12,top+1.35],[.07,top+1.35]],8,0xb05a3a);
  if(R.chance(.55)){const u=e.w*.62;g.box(u-.45,u+.45,y,y+.5,back*.6-.5,back*.6+.5,0x9b9c98,0,'u');g.box(u-.5,u+.5,y+.5,y+.56,back*.6-.55,back*.6+.55,0x6f716e,0,'')}
  if(R.chance(.5)){const u=e.w*.7,d=back*.25;g.box(u-.45,u+.45,y+.1,y+.85,d-.4,d+.4,0xc9c9c2,0,'');g.turn(u,d,[[.33,y+.86],[.33,y+.9],[0,y+.9]],10,0x54575a)}
  g.turn(e.w*.35,back*.75,[[.06,y],[.06,y+.7],[0,y+.7]],6,0x5d6062);
  if(R.chance(.35)){const u=e.w-.5,d=-.9;g.bar([u,y,d],[u,y+.8,d],.025,0x8b8e90);g.turn(u,d+.12,[[.0,y+.66],[.3,y+.8],[.34,y+.95]],10,0xc2c5c7)}
 }

 /* ---------- South Philly: two or three stories, brick, marble steps ---------- */
 const BRICK=[0x9a5342,0x8a4a3c,0xa4614b,0x7e463b,0xad7258],TAN=[0xb99a6e,0xc4a87c],DOOR=[0x8d1f24,0x1f3d2b,0x20324f,0xf0ece0,0x3a2a20,0x116a6c,0x24262a,0xc7a021];
 const TRIM=[0xf1ede1,0xece4cf,0x2e4b3b,0x5a2f2a,0xf4f1ea],AWN=[[0x2f7d4f,0xf3efe2],[0xb8342f,0xf3efe2],[0x24507d,0xf3efe2],[0xd59a2b,0xf3efe2],[0x7a4a2c,0xe6d3ac]];
 function southLook(seed,run,three){
  const R=new RNG(run*91+17),Q=new RNG(seed+5);
  const tan=R.chance(.22),wall=R.pick(tan?TAN:BRICK),trim=R.pick(TRIM);
  const o={wall,kind:S.brick,trim:0xf1ede1,stone:tan?0xd9d2c2:0xe4ddcd,brick2:new T3.Color(wall).multiplyScalar(.72),lintel:R.pick(['flat','key','flat','soldier']),cornice:trim,accent:R.pick([trim,trim,0x3f5a48,0x6e2f2b,0xe9dfc4]),
   door:Q.pick(DOOR),steps:0xe9e6de,rail:Q.chance(.6)?1:0,railCol:Q.chance(.5)?0x1d1f21:0xe9e9e4,railSide:0,lamp:Q.chance(.6),lite:Q.chance(.4),grid:Q.chance(.3),dent:three||Q.chance(.4),seed:Q.f()};
  /* A row shares its brick and cornice; about a third of owners changed something. */
  const v=Q.f();
  if(v<.09)Object.assign(o,{wall:Q.pick([0xe4dcc7,0xc9d3cf,0xd8b9a1,0x9fb2bd]),kind:S.plain,was:'stucco'});
  else if(v<.17)Object.assign(o,{lower:Q.pick([0xb7ab98,0xa8a09a,0xc3a88e]),was:'stone front'});
  else if(v<.23)Object.assign(o,{upper:Q.pick([0xe9e6dc,0xb9c6c9,0xd9cda6]),was:'siding'});
  else if(v<.29)Object.assign(o,{wall:Q.pick([0x7a2f2b,0xe9e2d2,0x40586a]),was:'painted'});
  if(Q.chance(.16))o.shutter=Q.pick([0x1f3d2b,0x24262a,0x7c2226,0x27466b]);
  if(Q.chance(.34))o.awn=Q.pick(AWN);
  o.door2=new T3.Color(o.door).multiplyScalar(o.door===0xf0ece0?.85:1.35);o.side=o.was==='stucco'?0xa35a45:tan?0x9c5a45:wall;o.sideKind=S.brick;
  return {o,Q}
 }
 function south(g,b,ctx){
  const E=edges(b.rings[0],b.fronts,ctx.streets),wide=E.filter(e=>e.street&&e.w>2.3);
  const three=b.h>8.6,floors=b.h<4.4?1:three?3:2;
  if(!wide.length||floors<2)return shed(g,b,E);
  wide.sort((a,c)=>(c.f&&Math.abs(c.f)===2?1:0)-(a.f&&Math.abs(a.f)===2?1:0)||(b.corner?0:a.street-c.street));
  /* The narrow end of a corner lot is its front. */
  let main=wide[0];for(const e of wide)if(e.w<main.w*.7||(Math.abs(e.w-main.w)<main.w*.3&&e.street<main.street-.5))main=e;
  const along=main.n[0]*17+main.n[1]*5,mid=mix(main.a,main.b,.5),run=Math.round(along*10)*97+Math.floor((mid[0]*main.u[0]+mid[1]*main.u[1])*Math.sign(main.u[0]*3+main.u[1])/21);
  const {o,Q}=southLook(b.seed,run,three),corner=wide.some(e=>Math.abs(e.n[0]*main.n[0]+e.n[1]*main.n[1])<.4&&e.w>5);
  const shop=corner&&(/shop|mixed/.test(b.use)||(b.claim?.zone||!b.kind)&&b.seed%5<2); /* recorded homes are never guessed to be shops */
  const low=Math.max(ctx.y(...main.a),ctx.y(...main.b))+.02,rise=shop?.12:.57;
  const house={top:b.top,bottom:b.bottom,floor0:low+rise,floors,seed:b.seed,depth:Math.sqrt(b.area)*1.3};
  house.fh=(b.top-low-rise-.62)/floors;
  const {floor0,fh}=house,top=b.top;
  const facade=(e,isMain)=>{
   put(g,e);e.done=1;
   const face=Math.abs(dot(e.n,main.n))>.8,holes=[],wins=[],w=e.w;let D=null,store=0;
   const bay=w<2.3;
   if(isMain){
    if(shop&&w>3.4)store=1;
    const dw=.94,left=hash2(run,9)<.5,m=left?.34:w-.34-dw;D=[m,m+dw];
    holes.push([D[0],D[1],floor0,floor0+2.54]);
   }
   for(let k=0;k<floors;k++){
    let y0=floor0+k*fh+(k?.72:.78),y1=Math.min(y0+(k?1.55:1.62),floor0+(k+1)*fh-.32),list=[];
    if(k===floors-1)y1=Math.min(y1,top-.98);
    if(bay){if(w>.62)list=[[w*.14,w*.86]]}
    else if(k===0&&isMain){
     if(store)continue;
     const [a,c]=D[0]<w/2?[D[1]+.2,w-.12]:[.12,D[0]-.2];
     list=c-a>3.1?spread(a,c,2,.95):c-a>1.5?spread(a,c,1,c-a>2.2&&!three?1.75:.98):[]
    }else if(face||w<6.5)list=spread(.12,w-.12,w>6.6?Math.round(w/2.05):w>5.3?3:w>2.6?2:1,.92);
    else {list=spread(.4,w-.4,Math.max(2,Math.round(w/3.1)),.86).filter((_,i)=>hash2(i+k*5,b.seed)>.22)}
    for(const [a,c] of list){holes.push([a,c,y0,y1]);wins.push([a,c,y0,y1,k])}
   }
   if(store){
    const [a,c]=D[0]<w/2?[D[1]+.25,w-.3]:[.3,D[0]-.25];holes.push([a,c,floor0+.5,floor0+2.35]);
    g.box(a-.1,c+.1,b.bottom,floor0+.42,0,.06,o.accent);g.box(a-.1,c+.1,floor0+.4,floor0+.5,0,.1,o.trim);
    const n=Math.max(2,Math.round((c-a)/1.3));
    g.face(a,c,floor0+.5,floor0+2.35,-.12,0x2b3a43,S.glass,[[.5,0],[.5,0],[.5,1],[.5,1]]);
    for(let i=0;i<=n;i++){const u=lerp(a,c,i/n);g.box(u-.045,u+.045,floor0+.5,floor0+2.35,-.12,.02,o.trim)}
    g.box(.08,w-.08,floor0+2.62,floor0+3.24>floor0+fh+.62?floor0+3.2:floor0+3.24,0,.1,o.accent);
    ctx.sign(g.at(w/2,.115),e,floor0+2.93,Math.min(w-.4,4.2),b.seed);
    awning(g,.12,w-.12,floor0+2.62,o.awn||AWN[b.seed%5],1.05,.42)
   }
   const split=o.lower||o.upper?floor0+fh-.12:null,skin=(lo,hi,c,k)=>g.wall(0,w,lo,hi,holes.map(h=>[h[0],h[1],Math.max(h[2],lo),Math.min(h[3],hi)]).filter(h=>h[3]>h[2]),c,k);
   if(split){skin(b.bottom,split,o.lower??o.wall,o.lower?S.rubble:o.kind);skin(split,top,o.upper??o.wall,o.upper?S.siding:o.kind);g.box(0,w,split-.05,split+.07,0,.06,o.stone)}
   else skin(b.bottom,top,bay&&three?o.cornice:o.wall,bay&&three?S.plain:o.kind);
   const lowHere=Math.min(ctx.y(...e.a),ctx.y(...e.b));
   if(isMain&&!store)g.box(0,w,b.bottom,floor0-.1,0,.045,o.stone,S.stone);
   for(const [i,[a,c,p,q,k]] of wins.entries()){
    const s=hash2(i*13+k,b.seed),first=k===0&&isMain;
    window_(g,a,c,p,q,{...o,plain:bay,wall:bay?o.cornice:o.wall,seed:s,ac:!bay&&k>0&&s>.86,lintel:bay?'none':o.lintel,shutter:!bay&&c-a<1.3&&w>4.2&&wins.length<6?o.shutter:0});
    if(first&&!store&&o.awn)awning(g,a-.12,c+.12,q+.34,o.awn,.72,.42)
   }
   if(D){
    door(g,D[0],D[1],floor0,o);
    const y=ctx.y(...g.at((D[0]+D[1])/2,.8));
    if(!store){const d=stoop(g,D[0],D[1],y,floor0,o);ctx.block(g.at((D[0]+D[1])/2,d/2),e,(D[1]-D[0])/2+.16,d/2,y,floor0);if(o.awn)awning(g,D[0]-.2,D[1]+.2,floor0+2.95,o.awn,.85,.4)}
    if(!store&&w>3.6){
     const u=D[0]<w/2?D[1]+.75:D[0]-.75,far=D[0]<w/2?w-.45:.45,gy=ctx.y(...g.at(u,.4));
     if(Q.chance(.4)){planter(g,u,.32,gy,Q.f());if(Q.chance(.5))planter(g,u+(D[0]<w/2?.5:-.5),.32,gy,Q.f())}
     if(Q.chance(.28))trash(g,far,.36,gy,Q.pick([0x2f6bab,0x3d4144,0x6f7376]));
     if(Q.chance(.13))chair(g,(u+far)/2,.75,gy,Q.pick([0x2f7d4f,0xc8453a,0x2f6bab]));
     if(Q.chance(.17))flag(g,D[0]<w/2?D[1]+.28:D[0]-.28,floor0+2.75,Q.pick([[0x1d6b43,0xf4f1e8,0xc8372f],[0x0c4c54,0x0c4c54,0xb9c0c4],[0xc22a35,0xf4f1e8,0x25478f],[0x0c4c54,0xb9c0c4]]));
     /* a basement light and a coal-chute door at the foot of the wall */
     const mw=(u+far)/2;if(Math.abs(far-u)>1&&floor0-gy>.45)g.box(mw-.34,mw+.34,gy+.1,floor0-.16,.045,.06,0x29333a,S.glass)
    }
    g.box(D[0]<w/2?D[1]+.2:D[0]-.4,D[0]<w/2?D[1]+.4:D[0]-.2,floor0+1.5,floor0+1.62,0,.02,0xf1ede1)
   }
   if(face||bay)cornice(g,0,w,top+.12,{...o,every:three?.52:.66,deep:three?.52:.42,tall:three?.78:.62,dent:o.dent&&!bay},bay?0:0);
   else {g.box(0,w,top-.3,top+.1,0,.1,o.cornice);g.box(0,w,top+.1,top+.17,-.1,.2,o.cornice)}
   if(three&&!bay&&isMain)g.box(0,w,floor0+fh-.18,floor0+fh-.02,0,.07,o.stone);
   if(isMain&&hash2(b.seed,4)<.5)g.box(w-.13,w-.04,b.bottom,top-.5,0,.09,0xdedbd0) /* rain pipe */
  };
  for(const e of E)if(e.street&&(e.w>=2.3||e.w>.5&&dot(e.n,main.n)>.3))facade(e,e===main);
  common(g,E,house,o);roof(g,E.map(e=>e.a),top-.25,[0x9a9c9b,0x55585a,0xc6c8c6,0x6d6a65][b.seed%4]);clutter(g,main,house,o,Q);
  return {main,house,o}
 }
 function shed(g,b,E){
  const o={wall:[0x9c5a48,0xb8ab98,0x8a4a3c][b.seed%3],blank:1},top=b.top;
  for(const e of E)if(e.street&&e.w>2.4&&!E.done){E.done=1;e.done=1;put(g,e);
   const y=ctx0(b,e),w=Math.min(2.6,e.w-.4),u=(e.w-w)/2,h=Math.min(2.2,b.h-.4);
   g.wall(0,e.w,b.bottom,top,[[u,u+w,b.bottom,y+h]],o.wall);g.face(u,u+w,b.bottom,y+h,-.1,0xdcd7c9,S.siding);g.box(u-.1,u+w+.1,y+h,y+h+.15,0,.05,0xd9d2c2)}
  common(g,E,{top,bottom:b.bottom,floor0:b.top,fh:3,floors:0,seed:b.seed},o);roof(g,E.map(e=>e.a),top-.02,0x6c6d6b)
 }
 const ctx0=(b,e)=>(Rebuild.surface(...e.a)+Rebuild.surface(...e.b))/2;

 /* ---------- West Philly: three-story Victorian twins with porches ---------- */
 const PAINT=[ /* trim, accent, porch ceiling, columns */
  [0xf0e8d2,0x7c2d33,0x9fc4c4,0xf0e8d2],[0x2f5245,0xd8b25a,0xa9cbc4,0xe9dfc4],[0x5b3f6d,0xe2b84f,0x9cc0d6,0xefe6d8],[0x26566b,0xe07a4a,0xb8d6d6,0xf4efe2],[0x8a3b2c,0xe9d9a8,0xa7c7bd,0xf0e8d2],[0xe7dcc0,0x3d6b50,0x9fc4c4,0x3d6b50],[0xb7cbb4,0x7b3a4a,0xd4e2d8,0xf4efe2]];
 /* Everything of a ring on the inner side of a line; the new edge is marked. */
 function clip(E,p,n){
  const out=[],s=q=>(q[0]-p[0])*n[0]+(q[1]-p[1])*n[1];
  for(const e of E){
   const a=s(e.a),b=s(e.b),t=a/(a-b),x=()=>mix(e.a,e.b,t);
   if(a<=0&&b<=0)out.push({...e});
   else if(a<=0)out.push({...e,b:x(),w:e.w*t},{cut:1,a:x()});
   else if(b<=0){const q=x();const c=out.findLast?.(v=>v.cut&&!v.b)||[...out].reverse().find(v=>v.cut&&!v.b);if(c)c.b=q;else out.lead=q;out.push({...e,a:q,w:e.w*(1-t)})}
  }
  const open=out.find(v=>v.cut&&!v.b);if(open)open.b=out.lead;
  return out.filter(e=>e.b).map(e=>{
   const w=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]);
   return e.cut?{a:e.a,b:e.b,w,u:[(e.b[0]-e.a[0])/w,(e.b[1]-e.a[1])/w],n,f:2,street:9,front:1}:{...e,w}
  }).filter(e=>e.w>.03)
 }
 function west(g,b,ctx){
  const E=edges(b.rings[0],b.fronts,ctx.streets);
  if(b.h<6)return shed(g,b,E);
  const facing=E.filter(e=>e.street&&e.w>1.4&&(!ctx.across||Math.abs(dot(e.n,ctx.across))>.8));
  if(!facing.length)return shed(g,b,E);
  /* furthest-out edge sets the porch line */
  const main=facing.reduce((a,e)=>e.w>a.w*1.6||e.street<a.street&&e.w>a.w*.6?e:a),out=main.n;
  const reach=Math.max(...facing.filter(e=>dot(e.n,out)>.9).map(e=>dot(e.a,out)));
  const party=E.filter(e=>!e.f).sort((a,c)=>c.w-a.w)[0],pm=party?mix(party.a,party.b,.5):main.a;
  const pair=party&&party.w>5?Math.abs(Math.round(pm[0]*.5)*31+Math.round(pm[1]*.5)*17):b.seed;
  const R=new RNG(pair+3),Q=new RNG(b.seed+9),pal=R.pick(PAINT),deep=2.45;
  const line=[main.a[0]+out[0]*(reach-dot(main.a,out)-deep),main.a[1]+out[1]*(reach-dot(main.a,out)-deep)];
  const B=clip(E,line,out),fronts=B.filter(e=>e.front),F=fronts.sort((a,c)=>c.w-a.w)[0];
  if(!F)return shed(g,b,E);
  const low=Math.max(ctx.y(...F.a),ctx.y(...F.b))+.03,rise=.95,floor0=low+rise,floors=3;
  const slate=R.pick([0x4c545c,0x5c4347,0x4d5a50]),style=R.i(0,2); /* 0 gable, 1 mansard, 2 bay tower */
  const brick=R.pick([0x8e4d3e,0x9d5c48,0xa68b70,0x7d453b]),ground=R.chance(.45)?S.rubble:S.brick;
  const o={wall:brick,kind:S.brick,trim:pal[0],accent:pal[1],cornice:pal[0],stone:0xd6cdb9,brick2:new T3.Color(brick).multiplyScalar(.7),lintel:R.pick(['flat','hood','key']),side:brick,sideKind:S.brick,
   door:Q.pick([0x6b3a22,0x7a1f28,0x1f4a3a,0x27466b,0x4b2d55,0xc79a2c]),steps:0xb9b4a8,stepKind:S.stone,rail:2,railCol:0x26282a,lamp:1,lite:1,grid:Q.chance(.5),seed:Q.f(),every:.55,deep:.5,tall:.7,dent:1};
  o.door2=new T3.Color(o.door).multiplyScalar(1.4);
  const eave=style===0?b.top-.2:b.top-2.9,fh=(eave-floor0-(style===0?.7:.35))/(style===0?3:2),wallTop=eave;
  const house={top:b.top,bottom:b.bottom,floor0,floors:style===0?3:3,fh:(b.top-floor0-.5)/3,seed:b.seed,depth:Math.sqrt(b.area)};
  /* which end of the front is the party wall? the door goes at the outer end */
  const pa=Math.hypot(F.a[0]-pm[0],F.a[1]-pm[1]),near=e=>B.find(x=>!x.f&&(Math.hypot(x.a[0]-e[0],x.a[1]-e[1])<.4||Math.hypot(x.b[0]-e[0],x.b[1]-e[1])<.4));
  const partyAtStart=near(F.a)?true:near(F.b)?false:pa<Math.hypot(F.b[0]-pm[0],F.b[1]-pm[1]);
  const w=F.w,flip=u=>partyAtStart?u:w-u,span=(a,c)=>{const p=flip(a),q=flip(c);return p<q?[p,q]:[q,p]};
  put(g,F);F.done=1;
  const dw=1.02,D=span(w-.42-dw,w-.42),holes=[[...D,floor0,floor0+2.54]],wins=[];
  const add=(a,c,y0,y1,k)=>{const [p,q]=span(a,c);holes.push([p,q,y0,y1]);wins.push([p,q,y0,y1,k])};
  const room=w-dw-.75;
  if(room>2.7){add(room*.27-.5,room*.27+.5,floor0+.5,floor0+2.45,0);add(room*.77-.5,room*.77+.5,floor0+.5,floor0+2.45,0)}else if(room>1.3)add(room/2-.62,room/2+.62,floor0+.5,floor0+2.45,0);
  const y2=floor0+fh,bw=Math.min(2.7,w*.52),b0=.32;      /* the second-floor bay sits by the party wall */
  add(w-.55-.95,w-.55,y2+.75,y2+2.45,1);
  if(style===0){const y3=floor0+2*fh;for(const c of [w*.25,w*.75])add(c-.46,c+.46,y3+.75,Math.min(y3+2.3,eave-1),2)}
  const split=y2-.1,skin=(lo,hi,c,k)=>g.wall(0,w,lo,hi,holes.map(h=>[h[0],h[1],Math.max(h[2],lo),Math.min(h[3],hi)]).filter(h=>h[3]>h[2]),c,k);
  skin(b.bottom,split,ground===S.rubble?0x9a948a:brick,ground);skin(split,wallTop,brick,S.brick);
  for(const [i,[a,c,p,q,k]] of wins.entries())window_(g,a,c,p,q,{...o,seed:hash2(i*13+k,b.seed),ac:k>0&&hash2(i,b.seed+1)>.84});
  door(g,D[0],D[1],floor0,o);
  /* bay: three faces, panelled in the trim colours, two stories on the tower type */
  {const [p,q]=span(b0,b0+bw),out_=.85,k=.55,y0=y2-.05,y1=style===2?b.top+.15:style===0?floor0+2*fh+.05:eave+.05;
   const P=bay(g,F,p,q,out_,k,y0,y1,style===2?[y2,y2+(b.top-y2)/2]:[y2],o,b.seed);
   if(style===2){const m=(p+q)/2,ya=y1+.05,yb=ya+2.1;for(let i=0;i<3;i++){const n=[[-1,.6,.6],[0,.5,1],[1,.6,.6]][i];g.poly([[P[i][0]-(i?0:.1),ya,P[i][1]+.12],[P[i+1][0]+(i===2?.1:0),ya,P[i+1][1]+.12],[m,yb,-.5]],n,slate,S.slate)}g.poly([[p-.1,ya,0],[m,yb,-.5],[q+.1,ya,0],[m,ya,-2.6]],[0,1,-1],slate,S.slate);g.turn(m,-.5,[[.05,yb-.1],[.09,yb+.15],[.03,yb+.3],[.015,yb+.7],[0,yb+.7]],8,o.accent)}
   else g.poly([[P[0][0],y1+.05,0],[P[1][0],y1+.05,out_],[P[2][0],y1+.05,out_],[P[3][0],y1+.05,0]],[0,1,0],0x5a5d5f)
  }
  /* top story */
  if(style===0)cornice(g,0,w,b.top+.1,o);
  else{
   cornice(g,0,w,eave+.08,o);
   const d=1.05,y=b.top;
   g.poly([[0,eave,0],[w,eave,0],[w,y,-d],[0,y,-d]],[0,d,y-eave],slate,S.slate);
   for(const u of [0,w])g.poly([[u,eave,0],[u,y,-d],[u,eave,-d]],[u?1:-1,0,0],brick,S.brick);
   g.box(0,w,y-.06,y+.12,-d-.1,-d+.14,o.trim);
   const list=style===2?[w-1.02]:[w*.27,w*.75];
   for(const c of list){
    dormer(g,...span(c-.62,c+.62),eave+.42,y-.42,o,slate,hash2(c*9,b.seed));
   }
  }
  for(const e of fronts)if(e!==F){put(g,e);e.done=1;g.wall(0,e.w,b.bottom,b.top,[],brick)}
  /* porch over the survey strip that was cut away */
  {put(g,F);
   const py=floor0-.06,ry=floor0+2.95,d1=deep-.12,a=0,c=w;
   g.box(a,c,py-.14,py,0,deep,0x8f8a80,0,'b');g.box(a+.03,c-.03,b.bottom,py-.14,0,deep-.1,ground===S.rubble?0x8f897f:brick,ground);
   if(!g.lod)for(let u=.25;u<w-.8;u+=.95)g.box(u,u+.7,low+.12,py-.22,deep-.1,deep-.085,pal[0]===0xf0e8d2?0x3d4a42:pal[0]); /* lattice panels */
   g.poly([[a,ry,0],[c,ry,0],[c,ry,deep-.08],[a,ry,deep-.08]],[0,-1,0],pal[2]);
   g.box(a,c,ry-.02,ry+.34,deep-.42,deep-.1,o.trim,0,'');g.box(a,c,ry+.34,ry+.46,0,deep+.14,o.accent,0,'');
   g.poly([[a,ry+.95,0],[c,ry+.95,0],[c,ry+.46,deep+.14],[a,ry+.46,deep+.14]],[0,deep,.5],slate,S.slate);
   for(const [u,s] of [[a,-1],[c,1]])g.poly([[u,ry+.46,0],[u,ry+.95,0],[u,ry+.46,deep+.14]],[s,0,0],o.trim);
   if(!g.lod)for(let u=.2;u<w-.05;u+=.3)g.box(u-.05,u+.05,ry+.36,ry+.44,deep+.14,deep+.19,o.trim);
   const [s0,s1]=span(w-.42-dw-.12,w-.3),posts=[.16,w-.16,flip(w-.42-dw-.34)].concat(w>5.4?[flip((w-dw-.7)/2)]:[]);
   for(const u of posts){
    if(g.lod){g.box(u-.11,u+.11,py,ry,d1-.22,d1,pal[3],0,'btu');if(g.lod<2)g.box(u-.17,u+.17,py,py+.9,d1-.28,d1+.05,ground===S.rubble?0x9a948a:brick,ground,'bu');continue}
    g.box(u-.15,u+.15,py,py+.85,d1-.26,d1+.04,ground===S.rubble?0x9a948a:brick,ground,'');g.box(u-.19,u+.19,py+.85,py+.94,d1-.3,d1+.08,o.stone,0,'');
    g.turn(u,d1-.11,[[.12,py+.94],[.12,py+1.02],[.09,py+1.06],[.105,py+1.6],[.08,ry-.2],[.13,ry-.12],[.13,ry-.02]],10,pal[3]);
    for(const s of [-1,1])if(u+s*.55>0&&u+s*.55<w)g.poly([[u+s*.08,ry-.02,d1-.06],[u+s*.55,ry-.02,d1-.06],[u+s*.08,ry-.5,d1-.06]],[0,0,1],o.accent)
   }
   const ps=[...posts].sort((x,y)=>x-y);
   for(let i=1;i<ps.length;i++){
    const p=ps[i-1]+.15,q=ps[i]-.15;if(q-p<.2||p<s1&&q>s0&&q-p<1.7)continue;
    g.box(p,q,py+.78,py+.85,d1-.16,d1-.06,o.trim,0,'');g.box(p,q,py+.1,py+.16,d1-.15,d1-.07,o.trim,0,'');
    if(g.lod)continue;
    const n=Math.round((q-p)/.16);for(let j=1;j<n;j++){const u=lerp(p,q,j/n);g.box(u-.022,u+.022,py+.16,py+.78,d1-.13,d1-.09,o.trim,0,'btu')}
   }
   ctx.porch(line,out,fronts,F,[a,c],deep,py,[...ps.slice(1).map((q,i)=>[ps[i],q]).filter(([p,q])=>!(p+.15<s1&&q-.15>s0&&q-p<2)).map(([p,q])=>[p,q,.85,d1-.11]),...posts.map(u=>[u-.15,u+.15,.94,d1-.11])]);
   const keep=g.f,at=g.at(0,deep),gy=ctx.y(...g.at((s0+s1)/2,deep+.9));
   g.frame(at[0],at[1],...keep.slice(2));const sd=stoop(g,s0+.16,s1-.16,gy,py,o);
   ctx.block(g.at((s0+s1)/2,sd/2),F,(s1-s0)/2,sd/2,gy,py);
   if(Q.chance(.6))planter(g,s0>w/2?s0-.4:s1+.4,.4,ctx.y(...g.at(s0,.4)),Q.f());
   g.frame(...keep);
   if(Q.chance(.55))chair(g,flip(w*.3),1.1,py,Q.pick([0x2f7d4f,0xc8453a,0x2f6bab]));
   if(!g.lod&&Q.chance(.4)){const u=flip(w*.42);g.box(u-.7,u+.7,py+.32,py+.46,.35,.95,0x8c6a45,0,'');g.box(u-.7,u+.7,py+.46,py+.95,.25,.36,0x9a7650,0,'');for(const s of [-.62,.62])g.box(u+s-.05,u+s+.05,py,py+.6,.3,.9,0x7a5b3b,0,'')}
   if(Q.chance(.3))flag(g,flip(w-.16),ry-.7,Q.pick([[0xd9423a,0xf0913a,0xf5d547,0x3f9a57,0x3a62b0,0x6f3f8f],[0x0c4c54,0xb9c0c4],[0xc22a35,0xf4f1e8,0x25478f]]));
  }
  common(g,B,house,o);roof(g,B.map(e=>e.a),b.top-.2,[0x5b5e60,0x8f918f,0x4b4c4d][b.seed%3]);
  clutter(g,F,house,o,Q);
  return {main:F,house,o}
 }
 return {south,west,edges,chair,cone,put,shed,parts:{window_,door,stoop,cornice,awning,flag,planter,chair,trash,bay,dormer,spread,common,roof,clutter,clip,dot,mix,BRICK,AWN,DOOR}}
})();
