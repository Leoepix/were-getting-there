/* Buildings the city's records name by use: churches, gas stations, banks,
   garages, hotels, hospitals and so on. Same parts and rules as block-types.js. */
'use strict';
const PlaceTypes=(()=>{
 const S=FINISH,put=Rowhomes.put,{window_,cornice,awning,common,clutter,dot,BRICK,AWN,DOOR}=Rowhomes.parts;
 const {outline,cap,lid,sheet,grid,shop,shops,piers,plain,balconies,heart,within,body}=BlockTypes.parts,{pediment,column}=Landmarks.parts;
 const dark=(c,k)=>new T3.Color(c).multiplyScalar(k),FOOD=[0,1,2,5,6,10],WHITE=0xefeae0,LIT=[[.5,0],[.5,0],[.5,.4],[.5,.4]];
 const strip=(g,b,ctx)=>BlockTypes.KINDS.strip(g,b,ctx);
 const open=e=>e.f||e.yard;

 /* biggest upright rectangle inside the outline, in the main wall's frame:
    [u0,u1,d0,d1] with d negative going back from the street */
 function room(b,O){
  if(b.room)return b.room;
  const m=O.main,ring=O.E.map(e=>[(e.a[0]-m.a[0])*m.u[0]+(e.a[1]-m.a[1])*m.u[1],(e.a[0]-m.a[0])*m.n[0]+(e.a[1]-m.a[1])*m.n[1]]);
  const cut=k=>{let v=[...new Set(ring.map(p=>Math.round(p[k]*4)/4))].sort((a,c)=>a-c).filter((x,i,a)=>!i||x-a[i-1]>.7);while(v.length>9)v=v.filter((_,i)=>i%2===0||i===v.length-1);return v};
  const U=cut(0),D=cut(1);let best=null,area=0;
  for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++)for(let k=0;k<D.length;k++)for(let l=k+1;l<D.length;l++){
   const w=U[j]-U[i],h=D[l]-D[k];if(w*h<=area||Math.min(w,h)<2.5)continue;let ok=true;
   for(let n=0;n<12&&ok;n++){const t=[.04,.35,.65,.96][n%4],s=n>>2;const p=s===0?[U[i]+w*t,D[k]+.45]:s===1?[U[i]+w*t,D[l]-.45]:[U[i]+(n%2?w-.45:.45),D[k]+h*t];ok=within(p,ring)}
   if(ok){area=w*h;best=[U[i],U[j],D[k],D[l]]}
  }
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  return b.room={r:best||[Math.min(...xs)+1,Math.max(...xs)-1,Math.min(...zs)+1,Math.max(...zs)-1],fits:!!best,fill:area/b.area,m}
 }
 /* the wall that looks along direction v, widest first, streets preferred */
 const facing=(O,v)=>O.E.filter(e=>open(e)&&dot(e.n,v)>.85).sort((a,c)=>(c.street?1:0)*c.w+c.w-(a.street?1:0)*a.w-a.w)[0];
 const flagpole=(g,u,d,y,h=8)=>{if(g.lod)return;g.bar([u,y,d],[u,y+h,d],.05,0xd5d8da);for(let i=0;i<6;i++)g.box(u+.05,u+1.75,y+h-1.5+i*.2,y+h-1.3+i*.2,d-.01,d+.01,i%2?0xb22a35:0xf2efe6,0,'');g.box(u+.05,u+.75,y+h-.9,y+h-.3,d-.02,d+.02,0x27407a,0,'')};
 /* a door set in a wall face, no hole needed */
 function doors(g,m,half,y,h,d,col,glass){
  Mason.mark?.(g,m,y,'door');
  g.face(m-half,m+half,y-.3,y+h,d,glass?0x2f3d45:col,glass?S.glass:0,glass?LIT:undefined);if(g.lod>1)return;
  const c=glass?0x9aa1a5:dark(col,.72);for(const u of [m-half,m,m+half])g.box(u-.05,u+.05,y,y+h,d,d+.05,c);
  g.box(m-half-.05,m+half+.05,y+h,y+h+.12,d,d+.07,c);if(!g.lod)for(const s of [-.14,.14])g.box(m+s-.025,m+s+.025,y+.9,y+1.3,d+.03,d+.1,0xd8b45a)
 }
 /* steps up to a door, solid for walkers when the tile is built */
 const steps=(g,ctx,e,m,half,gy,y,d0=0)=>{const n=Math.max(1,Math.round((y-gy)/.17)),run=n*.3;if(y-gy<.12)return;
  if(g.lod>1)g.box(m-half,m+half,gy-.3,y,d0,d0+run*.6,0xc9c3b6,0,'bu');else for(let i=0;i<n;i++)g.box(m-half,m+half,gy-.4,y-i*(y-gy)/n,d0,d0+.3+i*.3,0xc9c3b6,0,'bu');
  ctx.block(g.at(m,d0+run/2),e,half,run/2,gy,y)};
 const roll=(g,a,c,bottom,gy,top,col,trim)=>{ /* roll-up or folding door, drawn proud of the wall */
  g.face(a,c,bottom,top,.05,col,S.siding);if(g.lod>1)return;
  for(const [p,q] of [[a-.16,a],[c,c+.16]])g.box(p,q,bottom,top+.16,0,.13,trim,0,'bu');g.box(a-.16,c+.16,top,top+.18,0,.15,trim)};

 /* ---------- churches ---------- */
 /* pointed or round window: glass and wall corners share the plane, so nothing flickers */
 function lancet(g,a,c,p,q,o,z=0,col=o.wall,kind=o.kind){
  const m=(a+c)/2,w=(c-a)/2,rise=o.point?w*1.65:w,s=q-rise,n=g.lod>1?1:g.lod?3:6,R=[];
  for(let i=0;i<=n;i++){const t=i/n;if(o.point){const r=(w*w+rise*rise)/(2*w),x=Math.sqrt(Math.max(0,r*r-(rise*t)**2))-(r-w);R.push([m+Math.max(0,x),s+rise*t])}else R.push([m+w*Math.cos(t*Math.PI/2),s+rise*Math.sin(t*Math.PI/2)])}
  const L=R.map(([u,y])=>[2*m-u,y]),v=o.v??.31;
  g.poly([[m,p,z],[c,p,z],...R.map(r=>[...r,z]),...[...L].reverse().slice(1).map(r=>[...r,z]),[a,p,z]],[0,0,1],o.glass,S.glass,Array.from({length:3+R.length+L.length-1},()=>[v,.2]));
  for(const [H,x] of [[R,c],[L,a]])g.poly([[x,q,z],...H.map(r=>[...r,z])],[0,0,1],col,kind);
  if(g.lod>1)return;
  for(const H of [R,L])for(let i=1;i<H.length;i++)g.bar([H[i-1][0],H[i-1][1],z+.03],[H[i][0],H[i][1],z+.03],.09,o.stone);
  for(const u of [a,c])g.box(u-.09,u+.09,p,s,z,z+.12,o.stone);g.box(a-.15,c+.15,p-.18,p,z,z+.2,o.stone);
  if(!g.lod){g.box(m-.04,m+.04,p,q-.25,z,z+.05,o.bar);for(let y=p+.9;y<s;y+=.9)g.box(a+.09,c-.09,y-.025,y+.025,z,z+.04,o.bar);if(c-a>1.1)for(const k of [-1,1])g.bar([m,s-.1,z+.02],[m+k*w*.62,s+rise*.5,z+.02],.035,o.bar)}
 }
 const cross=(g,u,d,y,h,col)=>{g.box(u-h*.05,u+h*.05,y,y+h,d-h*.05,d+h*.05,col,0,'u');g.box(u-h*.3,u+h*.3,y+h*.6,y+h*.7,d-h*.05,d+h*.05,col,0,'')};
 function rose(g,m,y,r,z,o){
  const n=g.lod?10:16,P=k=>Array.from({length:n},(_,i)=>[m+Math.cos(i*TAU/n)*k,y+Math.sin(i*TAU/n)*k]);
  const A=P(r),B=P(r*.8);for(let i=0;i<n;i++){const j=(i+1)%n;g.poly([[...A[i],z+.14],[...A[j],z+.14],[...B[j],z+.14],[...B[i],z+.14]],[0,0,1],o.stone);if(!g.lod)g.poly([[...A[i],z],[...A[j],z],[...A[j],z+.14],[...A[i],z+.14]],[Math.cos((i+.5)*TAU/n),Math.sin((i+.5)*TAU/n),0],o.stone)}
  g.poly(B.map(p=>[...p,z+.1]),[0,0,1],o.glass,S.glass,B.map(()=>[.31,.2]));
  if(!g.lod)for(let i=0;i<8;i++){const a=i*TAU/8;g.bar([m+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2,z+.12],[m+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8,z+.12],.045,o.stone)}
 }
 function chapel(g,b,ctx,O){ /* a rowhouse-size storefront church */
  const e=O.main,Q=new RNG(b.seed+71),top=b.top,wall=Q.pick([...BRICK,0xd9cfb8,0xece6d8]),brick=BRICK.includes(wall),o={wall,kind:brick?S.brick:0,side:brick?wall:BRICK[b.seed%5],sideKind:S.brick,stone:0xe4dccb,trim:WHITE,point:Q.chance(.6),glass:Q.pick([0x5a3f6b,0x3f5f7a,0x6b4a35]),bar:0xeee6d2,brick2:0x6a3a2e,seed:Q.f(),lintel:'soldier'};
  put(g,e);e.done=1;const w=e.w,m=w/2,gy=ctx.y(...g.at(m,.5)),f0=gy+.3,dh=Math.min(3,top-f0-.5),half=Math.min(.95,w*.2),holes=[],q=Math.min(f0+3.1,top-.5);
  if(w>4.2)for(const s of [-1,1]){const c=m+s*(half+(w/2-half)*.52),k=Math.min(.75,(w/2-half)*.3);holes.push([c-k,c+k,f0+.9,q])}
  const up=top-f0>5.6;if(up)for(let i=0,n=Math.max(2,Math.round(w/2.6)),z=Math.min(f0+7.6,top-1),k=Math.min(.6,(z-f0-3.9)*.28);i<n;i++){const c=w*(i+.5)/n;holes.push([c-k,c+k,f0+3.95,z])}
  g.wall(0,w,b.bottom,top,holes,wall,o.kind);for(const h of holes)lancet(g,...h,o);
  if(g.lod<2)g.box(m-half-.3,m+half+.3,b.bottom,f0+dh+.3,0,.16,o.stone,0,'bu');
  doors(g,m,half,f0,Math.min(2.3,dh-.3),.18,Q.pick([0x8d1f24,0x4b2d1f,0xf0ece0,0x24402f]));steps(g,ctx,e,m,half+.25,gy,f0,.16);
  const r=Math.min(1.9,w*.26);g.poly([[m-r*1.6,top-.02,.04],[m+r*1.6,top-.02,.04],[m,top+r,.04]],[0,0,1],wall,o.kind);g.poly([[m-r*1.6,top-.02,-.25],[m+r*1.6,top-.02,-.25],[m,top+r,-.25]],[0,0,-1],wall,o.kind);
  for(const s of [-1,1])g.poly([[m+s*r*1.65,top,-.3],[m,top+r+.05,-.3],[m,top+r+.05,.12],[m+s*r*1.65,top,.12]],[s*r,r*1.6,0],o.stone);
  if(g.lod<2){g.box(0,w,top-.25,top+.08,-.2,.1,o.stone);if(up)g.box(0,w,f0+3.4,f0+3.56,0,.08,o.stone);cross(g,m,-.1,top+r-.05,1.3,WHITE)}
  common(g,O.E,{top,bottom:b.bottom,floor0:f0,fh:3,floors:Math.max(1,Math.floor((top-f0)/3)),seed:b.seed},{...o,wall:o.side});cap(g,O,top-.25,0x77746d)
 }
 function church(g,b,ctx){
  const O=outline(b,ctx);O.area=b.area;const rm=room(b,O);
  if(b.area<235||!rm.fits||Math.min(rm.r[1]-rm.r[0],rm.r[3]-rm.r[2])<6)return chapel(g,b,ctx,O);
  const Q=new RNG(b.seed+73),stony=Q.chance(.6),wall=stony?Q.pick([0x9a948a,0x8b867e,0xa39a88,0x7f7c78]):Q.pick(BRICK),o={wall,kind:stony?S.rubble:S.brick,side:wall,stone:Q.pick([0xd9d0bd,0xcabfa8,0xe4dccb]),point:Q.chance(.72),glass:Q.pick([0x4a3f6b,0x3b5a78,0x5c3a4a,0x3d6357]),bar:0x2b2d2e,slate:Q.pick([0x4a4f55,0x59504c,0x4c564f,0x5c4a48]),seed:Q.f(),brick2:dark(wall,.72),trim:WHITE};
  const [u0,u1,d0,d1]=rm.r,W=u1-u0,L=d1-d0,m=O.main,deep=L>=W*.8,span=deep?W:L,long=deep?L:W;
  /* The surveyed height usually lies between eaves and ridge. */
  const eave=O.low+clamp(b.h*.74,3.6,b.h-.3),rise=clamp(span*.52,2.4,11),ridge=eave+rise;
  /* which gable end is the front: the one on a street */
  const ends=deep?[[m.n,1],[[-m.n[0],-m.n[1]],-1]]:[[m.u,1],[[-m.u[0],-m.u[1]],-1]],cand=ends.map(([v,s])=>({v,s,e:facing(O,v)})).sort((a,c)=>(c.e?.street?1:0)-(a.e?.street?1:0)||(b.seed%2?1:-1)),F=cand[0],E0=F.e||m;
  const bay=4.2;
  for(const e of O.all){
   put(g,e);const w=e.w;
   if(!open(e)||w<2.2){g.face(0,w,b.bottom,eave,0,wall,o.kind);continue}
   const n=Math.max(1,Math.round(w/bay)),front=e===E0,holes=[],gy=ctx.y(...g.at(w/2,.4)),tall=eave-O.low>4.6,p=O.low+(tall?1.9:1.1),q=Math.min(eave-.55,O.low+8.5);
   if(q-p>1.2&&!front)for(let i=0;i<n;i++){const c=w*(i+.5)/n,k=Math.min(.75,w/n*.24);holes.push([c-k,c+k,p,q])}
   if(front&&w>9&&q-p>1.2)for(const s of [-1,1]){const c=w/2+s*Math.min(w*.32,5);holes.push([c-.6,c+.6,p,q])}
   g.wall(0,w,b.bottom,eave,holes,wall,o.kind);for(const h of holes)lancet(g,...h,o);
   if(g.lod<2){
    g.box(0,w,b.bottom,O.low+.7,0,.14,o.stone,S.stone,'bu');
    if(!front&&w>5)for(let i=0;i<=n;i++){const u=clamp(w*i/n,.3,w-.3),t=eave-.9;g.box(u-.3,u+.3,b.bottom,O.low+(t-O.low)*.55,0,.75,wall,o.kind,'bu');g.box(u-.3,u+.3,O.low+(t-O.low)*.55,t,0,.42,wall,o.kind,'bu');
     if(!g.lod){g.poly([[u-.34,O.low+(t-O.low)*.55+.32,.4],[u+.34,O.low+(t-O.low)*.55+.32,.4],[u+.34,O.low+(t-O.low)*.55,.8],[u-.34,O.low+(t-O.low)*.55,.8]],[0,1,1],o.stone);g.poly([[u-.34,t+.4,0],[u+.34,t+.4,0],[u+.34,t,.47],[u-.34,t,.47]],[0,1,1],o.stone)}}
    g.box(0,w,eave-.22,eave+.06,0,.2,o.stone,0,g.lod?'blr':'b')
   }
   if(front){ /* deep stone portal with a pair of painted doors */
    const c=w/2,h=clamp(eave-gy-.6,2.9,4.4),y=gy+.45,k=Math.min(1.75,w*.3);
    g.box(c-k,c+k,b.bottom,gy+h,0,.7,o.stone,S.stone,'bu');
    g.poly([[c-k-.15,gy+h,.78],[c+k+.15,gy+h,.78],[c,gy+h+k*1.05,.78]],[0,0,1],o.stone,S.stone);for(const s of [-1,1])g.poly([[c+s*(k+.15),gy+h,0],[c,gy+h+k*1.05,0],[c,gy+h+k*1.05,.82],[c+s*(k+.15),gy+h,.82]],[s,1,0],o.slate,S.slate);
    doors(g,c,Math.min(1,k-.4),y,2.3,.74,Q.pick([0x8d1f24,0x6b3a22,0x24402f]));steps(g,ctx,e,c,k,gy,y,.7);
    if(g.lod<2)lancet(g,c-.8,c+.8,y+2.45,Math.max(y+2.8,Math.min(gy+h+k*.35,y+3.5)),{...o,point:0},.8,o.stone,S.stone)
   }
  }
  cap(g,O,eave,0x6d6b67);
  /* nave roof, gables and the rose window, in the main wall's frame */
  put(g,m);const axis=(t,c,y)=>deep?[c,y,t]:[t,y,c],A0=deep?d0:u0,A1=deep?d1:u1,C0=deep?u0:d0,C1=deep?u1:d1,cm=(C0+C1)/2,lip=.35;
  for(const [c,s] of [[C0,-1],[C1,1]]){const over=c+s*lip,y=eave-rise*lip/(span/2);const nn=deep?[s*rise,span/2,0]:[0,span/2,s*rise],pts=[axis(A0-.1,over,y),axis(A1+.1,over,y),axis(A1+.1,cm,ridge),axis(A0-.1,cm,ridge)],sl=Math.hypot(span/2,rise);g.poly(pts,nn,o.slate,S.slate,[[A0,0],[A1,0],[A1,sl],[A0,sl]])}
  for(const [t,s] of [[A0,-1],[A1,1]])g.poly([axis(t,C0,eave-.05),axis(t,C1,eave-.05),axis(t,cm,ridge-.08)],deep?[0,0,s]:[s,0,0],wall,o.kind);
  if(g.lod<2){for(const [t,s] of [[A0,-1],[A1,1]])for(const c of [C0-lip,C1+lip])g.bar(axis(t+s*.05,c,eave-.15),axis(t+s*.05,cm,ridge+.12),.14,o.stone);g.bar(axis(A0,cm,ridge+.04),axis(A1,cm,ridge+.04),.09,dark(o.slate,.7))}
  /* face the front gable for the rose, belfry and tower */
  const t=F.s>0?A1:A0,ctr=g.at(...(deep?[cm,t]:[t,cm])),v=F.v,uu=[v[1],-v[0]];g.frame(ctr[0],ctr[1],uu[0],uu[1],v[0],v[1]);
  const rr=Math.min(1.7,span*.13);if(g.lod<2&&rise>3)rose(g,0,eave+rise*.36,rr,0,o);
  const tower=b.area>420&&span>8&&Q.chance(.68),yt=tower?0:ridge;
  if(tower){
   const w=clamp(span*.32,3.4,6.6),side=b.seed%2?-1:1,cx=side*(span/2-w/2+.05),cd=-w/2+.12,ht=ridge+clamp(span*.35,2.5,7),spire=Q.chance(.68),h=w/2;
   const base=[...g.f],faces=[[0,1],[1,0],[0,-1],[-1,0]];
   for(const [fx,fd] of faces){ /* u runs along each face */
    const O2=[cx+fx*h,cd+fd*h],at0=(()=>{g.frame(...base);return g.at(...O2)})(),nn=[base[2]*fx+base[4]*fd,base[3]*fx+base[5]*fd],ud=[nn[1],-nn[0]];g.frame(at0[0]-ud[0]*h,at0[1]-ud[1]*h,...ud,...nn);
    const bell=[w/2-w*.17,w/2+w*.17,ht-Math.min(4.2,w*.85),ht-.9],mid=[w/2-.4,w/2+.4,eave-2.6,eave-.7],hs=[bell].concat(eave-O.low>5?[mid]:[]);
    g.wall(0,w,b.bottom,ht,hs,wall,o.kind);lancet(g,...bell,{...o,glass:0x26282b,bar:0x3b3d3e});if(hs[1])lancet(g,...mid,o);
    if(g.lod<2){for(const y of [eave,ht-Math.min(4.2,w*.85)-.55])g.box(-.08,w+.08,y,y+.28,0,.14,o.stone,0,'b');g.box(-.14,w+.14,ht-.25,ht+.15,-.2,.24,o.stone);
     if(!g.lod)for(const u of [.28,w-.28])g.box(u-.28,u+.28,b.bottom,ht-.6,0,.22,wall,o.kind,'bu');
     if(!spire)for(let i=0,n=Math.max(2,Math.round(w/1.2));i<n;i++){const u=w*(i+.5)/n;g.box(u-.3,u+.3,ht+.15,ht+.95,-.35,.14,o.stone,0,'u')}}
   }
   g.frame(...base);g.box(cx-h,cx+h,ht-.1,ht,cd-h,cd+h,0x6d6b67,0,'bflru');
   if(spire){const sh=w*Q.pick([1.7,2.2,2.7]);if(Q.chance(.6))g.turn(cx,cd,[[h*1.02,ht+.1],[h*.78,ht+sh*.16],[0,ht+sh]],8,o.slate,S.slate);else g.turn(cx,cd,[[h*1.45,ht+.1],[0,ht+sh*.8]],4,o.slate,S.slate);
    const tip=ht+(sh*.98);cross(g,cx,cd,g.lod>1?ht+sh*.8:Math.max(ht+sh*.8,ht+sh*.78),1.8,0xd8c38a)}
   else cross(g,cx,cd,ht,2.1,o.stone)
  }else cross(g,0,-.3,yt-.1,1.7,o.stone);
  if(!g.lod){const c=heart(O.E);if(b.area>900){g.world();g.box(c[0]-.4,c[0]+.4,eave,ridge+1.1,c[1]-.4,c[1]+.4,wall,o.kind,'u')}}
 }

 /* ---------- gas stations ---------- */
 function clear(ctx,pts,b){ /* no street and no neighbour under these points */
  for(const [x,z] of pts){
   for(const [,[p,q]] of ctx.streets){const r=[q[0]-p[0],q[1]-p[1]],t=clamp(((x-p[0])*r[0]+(z-p[1])*r[1])/((r[0]**2+r[1]**2)||1),0,1);if(Math.hypot(x-p[0]-r[0]*t,z-p[1]-r[1]*t)<7.5)return false}
   if(typeof Survey!=='undefined')for(const [i,j] of [[0,0],[14,0],[-14,0],[0,14],[0,-14]])for(const n of Survey.at(x+i,z+j)?.b||[])if(within([x,z],n[1][0]))return false
  }
  return true
 }
 function gas(g,b,ctx){
  if(b.area>420)return strip(g,b,ctx);
  const O=outline(b,ctx),Q=new RNG(b.seed+79),e=O.main,top=b.top,c=Q.pick([[0xc8352e,0xf0ede4],[0x1f5a8c,0xf0ede4],[0x2f7a4a,0xf2d23c],[0xd98a1f,0x3b4045],[0x3a4a86,0xc8352e]]);O.area=b.area;
  const o={wall:Q.pick([0xe2dccd,0xd8cdb6,0xb98f6f]),kind:0,trim:0xe6e4dc,band:c[0],stone:0xcfccc2,seed:Q.f(),metal:0x9da2a4,base:0x8f8a80};o.side=o.wall;
  const y1=Math.min(top-.25,O.low+3.4);
  for(const x of O.all){put(g,x);if(x!==e&&!(x.street&&x.w>5)||x.w<2.6||y1-O.low<2.5){plain(g,b,x,top,o);if(open(x)&&x.w>3&&g.lod<2)g.box(0,x.w,top-.75,top-.45,0,.06,c[0],0,'blr');continue}
   shops(g,b,ctx,x,y1,o,4.6,0);g.face(0,x.w,y1,top,0,o.wall);if(x===e)ctx.sign(g.at(x.w/2,.24),x,y1-.32,Math.min(x.w*.7,3.8),FOOD[5])}
  lid(g,O,top,o);
  /* pump canopy: try in front, then nearer, smaller and to the sides */
  if(b.pumps===undefined){put(g,e);b.pumps=null;const m=e.w/2;
   search:for(const [L,D] of [[16,8],[11,7],[8,6]])for(const d of [4,6.5,2.5])for(const s of [0,-7,7]){const P=[];for(const u of [-1,-.5,0,.5,1])for(const k of [0,.5,1])P.push(g.at(m+s+u*L/2,d+k*D));if(clear(ctx,P,b)){b.pumps=[m+s-L/2,m+s+L/2,d,d+D];break search}}}
  if(!b.pumps)return;
  put(g,e);const [a,q,d0,d1]=b.pumps,ys=[a,q].flatMap(u=>[d0,d1].map(d=>ctx.y(...g.at(u,d)))),hi=Math.max(...ys),y=hi+4.7,mid=(d0+d1)/2,n=q-a>12?3:2;
  g.box(a,q,y,y+.75,d0,d1,0xf0ede4,0,'');if(g.lod<2){for(const [p,r,s,t] of [[a-.03,q+.03,d0-.03,d0],[a-.03,q+.03,d1,d1+.03],[a-.03,a,d0,d1],[q,q+.03,d0,d1]])g.box(p,r,y+.12,y+.5,s,t,c[0],0,'');}
  for(let i=0;i<n;i++){const u=lerp(a,q,(i+.5)/n),gy=ctx.y(...g.at(u,mid));
   g.box(u-.17,u+.17,gy-.3,y,mid-.17,mid+.17,0xd9d8d2,0,'tu');if(g.lod>1)continue;
   g.box(u-.6,u+.6,gy-.2,gy+.16,mid-2.2,mid+2.2,0xb9b6ac,0,'u');ctx.block(g.at(u,mid),e,.6,2.2,gy,gy+1.8);
   for(const s of [-1.35,1.35]){g.box(u-.28,u+.28,gy+.16,gy+1.75,mid+s-.42,mid+s+.42,0xe9e6de,0,'u');g.box(u-.3,u+.3,gy+1.4,gy+1.8,mid+s-.44,mid+s+.44,c[0],0,'u');
    if(!g.lod){for(const k of [-1,1]){g.box(Math.min(u+k*.285,u+k*.3),Math.max(u+k*.285,u+k*.3),gy+.95,gy+1.3,mid+s-.25,mid+s+.25,0x22303a,0,'');g.bar([u+k*.31,gy+1.05,mid+s+.34],[u+k*.42,gy+.5,mid+s+.36],.025,0x1b1c1e)}}}
   if(!g.lod)g.box(u-1.2,u-.6,y-.03,y,mid-.6,mid+.6,0xfff4d0,S.glass,'t')}
 }

 /* ---------- repair garages ---------- */
 function auto(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+83),top=b.top,e=O.main;O.area=b.area;
  const brick=Q.chance(.6),wall=brick?Q.pick(BRICK):Q.pick([0xd9d4c6,0xc3c8c6,0xb9ae9a]),c=Q.pick([0xb8342f,0x24507d,0xd59a2b,0x2f7d4f]),o={wall,kind:brick?S.brick:0,side:wall,sideKind:brick?S.brick:0,stone:0xb9b2a4,trim:c,band:c,base:0x6d6a65,metal:0x9da2a4,seed:Q.f(),paint:S.sash,bay:4,frame:0x4b5753,brick2:dark(wall,.7)},dc=Q.pick([0xe4e1d8,0x9aa4a6,c]);
  for(const x of O.all){
   put(g,x);const face=x===e||x.street&&x.w>6;
   if(!face||x.w<3.4){if(open(x)&&x.w>5&&b.h>4){g.face(0,x.w,b.bottom,O.low+1.6,0,wall,o.kind);grid(g,x,O.low+1.6,top-.7,1,o,i=>i%2);g.face(0,x.w,top-.7,top,0,wall,o.kind)}else plain(g,b,x,top,o);continue}
   g.face(0,x.w,b.bottom,top,0,wall,o.kind);const n=Math.max(1,Math.floor(x.w/4.6)),bw=x.w/n,office=n>1?(b.seed%2?0:n-1):-1;
   for(let i=0;i<Math.min(n,12);i++){const m=(i+.5)*bw,gy=ctx.y(...g.at(m,.4)),h=Math.min(3.5,top-gy-1);if(h<2)continue;
    if(i===office){g.face(m-bw*.38,m+bw*.38,gy+.8,gy+Math.min(2.6,h),.05,0x33434d,S.glass,LIT);if(g.lod<2){g.box(m-bw*.38-.1,m+bw*.38+.1,gy+.65,gy+.8,0,.14,o.stone);g.box(m-bw*.38-.1,m+bw*.38+.1,gy+Math.min(2.6,h),gy+Math.min(2.6,h)+.12,0,.12,o.stone)}doors(g,m-bw*.2,.48,gy+.05,2.1,.09,c,1);continue}
    const k=Math.min(1.75,bw/2-.35);roll(g,m-k,m+k,b.bottom,gy,gy+h,dc,o.stone);
    if(!g.lod){for(let j=0;j<4;j++)g.face(m-k+.2+j*(2*k-.4)/4+.05,m-k+.2+(j+1)*(2*k-.4)/4-.05,gy+1.5,gy+1.95,.06,0x2c3a42,S.glass);for(const u of [m-k-.42,m+k+.42])g.turn(u,.4,[[.1,gy-.1],[.1,gy+.95],[0,gy+1]],8,0xe0b22c)}
   }
   const y=Math.min(top-.15,O.low+4.6);if(top-O.low>4){g.box(0,x.w,y-.75,y,0,.12,c,0,g.lod>1?'blru':'b');if(!g.lod&&x===e){g.box(x.w*.3,x.w*.7,y-.62,y-.13,.12,.16,WHITE);for(let i=0;i<5;i++)g.box(x.w*.34+i*x.w*.065,x.w*.34+i*x.w*.065+x.w*.04,y-.48,y-.27,.16,.17,c)}}
  }
  lid(g,O,top,o)
 }

 /* ---------- classical fronts: banks, libraries, halls ---------- */
 function temple(g,b,ctx,O,o,small){
  const top=b.top,e=O.main,floors=Math.max(1,Math.round((top-O.low-1.6)/(small?5.2:4.6))),base=O.low+(put(g,e),clear(ctx,[g.at(e.w/2,4.6)],b)?Math.min(1.2,b.h*.16):.4),y1=top-1.1;
  o.many=O.all.reduce((a,x)=>a+x.w,0)/o.bay*floors>120;
  for(const x of O.all){
   put(g,x);if(!open(x)||x.w<1.6){g.face(0,x.w,b.bottom,top,0,o.side,o.sideKind);continue}
   const n=Math.max(1,Math.round(x.w/o.bay)),front=x===e;
   g.lod<2?g.box(0,x.w,b.bottom,base,0,.14,o.stone,S.stone,'bu'):g.face(0,x.w,b.bottom,base,0,o.stone,S.stone);
   const mid=n>>1,pw=Math.min(x.w*.62,13),porch=front&&x.w>7&&b.h>5.4;
   grid(g,x,base,y1,floors,o,porch?(i,k)=>k===0&&Math.abs((i+.5)/n*x.w-x.w/2)<1.5:null);g.face(0,x.w,y1,top,0,o.wall,o.kind);
   g.box(0,x.w,y1-.05,y1+.35,0,.16,o.stone,0,g.lod>1?'blru':'b');front||x.street?cornice(g,0,x.w,top+.08,o):g.box(0,x.w,top-.4,top+.08,0,.14,o.stone,0,g.lod>1?'blru':'b');
   if(!porch){if(front){const m=x.w/2,gy=ctx.y(...g.at(m,.5));doors(g,m,.8,Math.max(gy,base-.3),2.4,.2,0x3a2a20)}continue}
   const m=x.w/2,gy=ctx.y(...g.at(m,1.6)),cy=Math.min(y1-.2,base+8.5),D=1.7,nc=pw>9?6:4;
   g.box(m-pw/2,m+pw/2,b.bottom,base,0,D,o.stone,S.stone,'bu');ctx.block(g.at(m,D/2),x,pw/2,D/2,gy,base);
   for(let i=0;i<nc;i++){const u=lerp(m-pw/2+.55,m+pw/2-.55,i/(nc-1)),r=Math.min(.42,(cy-base)*.075);g.lod?g.box(u-r*.8,u+r*.8,base,cy,D-.55-r*.8,D-.55+r*.8,o.stone,0,'tu'):column(g,u,D-.55,base,cy,r,o.stone)}
   g.box(m-pw/2,m+pw/2,cy,cy+.75,0,D,o.stone,0,'b');
   if(o.pediment){const h=pw*.17;g.poly([[m-pw/2-.2,cy+.75,D+.05],[m+pw/2+.2,cy+.75,D+.05],[m,cy+.75+h,D+.05]],[0,0,1],o.stone);if(g.lod<2)g.poly([[m-pw/2+.9,cy+.93,D+.1],[m+pw/2-.9,cy+.93,D+.1],[m,cy+.55+h,D+.1]],[0,0,1],dark(o.stone,.84));for(const s of [-1,1])g.poly([[m+s*(pw/2+.3),cy+.72,0],[m,cy+.85+h,0],[m,cy+.85+h,D+.3],[m+s*(pw/2+.3),cy+.72,D+.3]],[s*h,pw/2,0],o.roof??0x7d8a83)}
   else if(g.lod<2)g.box(m-pw/2-.15,m+pw/2+.15,cy+.75,cy+1.05,0,D+.2,o.stone);
   doors(g,m,1.05,base,2.9,.1,0x3a2a20);if(g.lod<2){g.box(m-1.35,m-1.1,base,base+3.2,0,.22,o.stone);g.box(m+1.1,m+1.35,base,base+3.2,0,.22,o.stone);g.box(m-1.5,m+1.5,base+3.2,base+3.55,0,.32,o.stone)}
   steps(g,ctx,x,m,Math.min(pw/2,2.8),gy,base,D);
   if(!g.lod){for(const s of [-1,1]){const u=m+s*Math.min(pw/2,2.8)+s*.25;if(Math.abs(u-m)<pw/2){g.box(u-.2,u+.2,base,base+.9,D-.3,D+.1,o.stone,0,'u');g.turn(u,D-.1,[[.06,base+.9],[.06,base+1.9],[.22,base+2],[.24,base+2.4],[0,base+2.5]],8,0xf6ecd0)}}}
  }
  lid(g,O,top,{...o,cope:o.stone})
 }
 const STONE=[0xd2c8b2,0xc9bfa9,0xddd5c4,0xc4b8a0];
 function classic(b,Q,brick){const wall=brick?Q.pick([0x9a5644,0x8a4c3d,0xa8674f]):Q.pick(STONE),stone=brick?0xddd4c0:dark(wall,1.08);return {wall,kind:brick?S.brick:S.stone,side:wall,sideKind:brick?S.brick:S.stone,stone,cornice:stone,accent:stone,trim:brick?WHITE:0x3c4a45,lintel:'key',brick2:dark(wall,.72),paint:S.panes,tone:brick?.35:-.3,bay:3.1,seed:Q.f(),deep:.7,tall:.95,every:.7,dent:1,grid:1,pediment:1}}
 function bank(g,b,ctx){
  if(b.h>=34)return BlockTypes.KINDS.tower(g,b,ctx);
  const O=outline(b,ctx),Q=new RNG(b.seed+89);O.area=b.area;
  if(b.h>5.4&&O.main.w>7&&Q.chance(.62))return temple(g,b,ctx,O,{...classic(b,Q,Q.chance(.2)),pediment:Q.chance(.6)},b.h<12);
  /* a plain modern branch: glass corner, stone fin, coloured fascia */
  const c=Q.pick([0x1f4f7a,0x2f6b4a,0x8d1f2c,0x37455a]),o={wall:Q.pick([0xcabfa9,0xa9745a,0xd8d2c4]),kind:S.stone,trim:0xd8d5cc,band:c,stone:0xd9d2c2,metal:0x9aa1a5,base:0x8f8a80,seed:Q.f(),pier:.3},top=b.top,y1=Math.min(top-.4,O.low+4);o.side=o.wall;
  for(const x of O.all){put(g,x);if(x!==O.main&&!(x.street&&x.w>4)||x.w<3||y1-O.low<2.6){plain(g,b,x,top,o);continue}
   const k=Math.min(x.w*.3,5),f=[...g.f];g.face(0,k,b.bottom,top,0,o.wall,S.stone);const at=g.at(k,0);g.frame(at[0],at[1],...f.slice(2));shops(g,b,ctx,{...x,w:x.w-k},y1,o,4.4,0);g.frame(...f);
   if(top-y1>2.4){const at2=g.at(k,0);g.frame(at2[0],at2[1],...f.slice(2));sheet(g,x.w-k,y1,top-.5,Math.max(1,Math.round((top-y1-.5)/3.6)),1.6,S.ribbon,o.wall,0,3);g.face(0,x.w-k,top-.5,top,0,o.wall);g.frame(...f)}else g.face(k,x.w,y1,top,0,o.wall,S.stone);
   g.box(k-.5,k,b.bottom,top+1.3,-.3,.5,o.stone,S.stone,'u');
   if(!g.lod){const gy=ctx.y(...g.at(k*.5,.3));g.box(k*.5-.4,k*.5+.4,gy+.75,gy+1.75,0,.1,0x59626a);g.face(k*.5-.27,k*.5+.27,gy+1.3,gy+1.62,.11,0x7fc4e0,S.glass,LIT);g.box(k*.5-.6,k*.5+.6,gy+2,gy+2.35,0,.35,c)}}
  lid(g,O,top,o)
 }
 function culture(g,b,ctx){
  if(b.h>=40)return BlockTypes.KINDS.tower(g,b,ctx);
  const O=outline(b,ctx),Q=new RNG(b.seed+97);O.area=b.area;
  if(b.h<5||O.main.w<7)return BlockTypes.KINDS.school(g,b,ctx);
  temple(g,b,ctx,O,{...classic(b,Q,Q.chance(b.area<1500?.45:.25)),pediment:Q.chance(b.area<1500?.7:.4)},b.area<1500)
 }

 /* ---------- places to eat ---------- */
 function food(g,b,ctx){
  if(b.h>=16||b.area>1100)return BlockTypes.KINDS[b.h<9?'strip':'office'](g,b,ctx); /* a restaurant inside something bigger */
  const O=outline(b,ctx),Q=new RNG(b.seed+101),{main,low,E}=O,top=b.top,attached=E.some(e=>!e.f&&e.w>4);O.area=b.area;
  const sign=Q.pick(FOOD);
  if(b.h>6.4||attached){ /* corner or mid-block restaurant */
   const wall=Q.pick([...BRICK,0xd9cfb8,0x3d4a46]),c=Q.pick([0x7a1f24,0x24402f,0x2b2d30,0x8a5a2a,0x26384c]),plainW=!BRICK.includes(wall),o={wall,kind:plainW?0:S.brick,side:plainW?BRICK[b.seed%5]:wall,sideKind:S.brick,trim:c,band:c,cornice:Q.pick([WHITE,0x3f5a48,c]),accent:0xe9dfc4,stone:0xd9d2c2,lintel:'flat',brick2:0x6a3a2e,paint:S.panes,tone:.3,bay:1.95,seed:Q.f(),metal:0x2b2f32,door:Q.pick(DOOR),every:.55,deep:.5,tall:.75,dent:1,acs:1};
   const y1=b.h<5.8?top-.5:low+clamp(b.h*.42,3.5,4.2),floors=top-y1>3?Math.max(1,Math.round((top-y1-.7)/3.1)):0,aw=Q.pick(AWN);
   for(const e of E){if(!e.street||e.w<1)continue;put(g,e);e.done=1;if(e.w<2.4){g.face(0,e.w,b.bottom,top,0,wall,o.kind);continue}
    const n=shops(g,b,ctx,e,y1,o,4.4,0);if(e===main||e.w>5)ctx.sign(g.at(e.w/2,.23),e,y1-.32,Math.min(e.w-.5,4.2),sign);awning(g,.12,e.w-.12,y1-.58,aw,1.3,.5);
    if(floors){grid(g,e,y1,top-.7,floors,{...o,trim:WHITE});g.face(0,e.w,top-.7,top,0,wall,o.kind)}else g.face(0,e.w,y1,top,0,wall,o.kind);cornice(g,0,e.w,top+.08,o);
    if(!g.lod&&e===main&&n>1)for(let i=0;i<Math.min(4,e.w/2.6|0);i++){const u=1.4+i*2.6,y=ctx.y(...g.at(u,1.2));if(Math.abs(u/e.w-.5)<.16)continue;g.turn(u,1.25,[[.05,y],[.05,y+.72],[.36,y+.73],[.36,y+.76],[0,y+.76]],10,0x3b4045);for(const s of [-.62,.62]){g.box(u+s-.2,u+s+.2,y+.43,y+.47,1.05,1.45,c,0,'');g.box(u+s+(s<0?-.2:.16),u+s+(s<0?-.16:.2),y+.47,y+.9,1.05,1.45,c,0,'');for(const p of [-.17,.17])for(const q of [1.08,1.42])g.box(u+s+p-.015,u+s+p+.015,y,y+.43,q-.015,q+.015,0x2b2f32,0,'tu')}}}
   if(!E.some(e=>e.done)){put(g,main);main.done=1;shops(g,b,ctx,main,Math.min(y1,top),o,4.4,0);g.face(0,main.w,y1,top,0,wall,o.kind)}
   common(g,E,{top,bottom:b.bottom,floor0:low+.4,fh:3.1,floors:Math.max(1,Math.floor((top-low)/3.1)),seed:b.seed},{...o,wall:o.side,trim:0xe9e6dc});cap(g,O,top-.25,0x77746d);if(b.area<450)clutter(g,main,{top,depth:Math.sqrt(b.area)*1.2},o,Q);return
  }
  const diner=Q.chance(.45),c=Q.pick([[0xb8242c,0xf2efe6],[0x1f6f78,0xf2efe6],[0x9a3a1f,0xe9c46a],[0x2c5a8a,0xf2efe6]]),o={wall:diner?0xc5cacc:Q.pick([0xa65f48,0xd9cfb8,0xb98f6f]),kind:diner?S.siding:Q.chance(.5)?S.brick:0,trim:diner?0xd9dddf:0xe6e1d5,band:diner?0xd9dddf:c[0],stone:0xcfc8ba,metal:0xb9bfc2,base:diner?c[0]:0x7a6a5a,seed:Q.f(),many:0};o.side=diner?0xb9bfc1:o.wall;
  if(o.kind===S.brick)o.wall=o.side=0xa65f48;const y1=Math.min(top-.2,low+3.3),tall=y1-low>2.5;
  for(const e of O.all){put(g,e);const w=e.w;if(!tall||w<2.6||!open(e)||(e!==main&&w<main.w*.55)){g.face(0,w,b.bottom,top,0,o.side,o.kind)}
   else{shops(g,b,ctx,e===main?e:{...e},y1,o,diner?2.6:4,0);g.face(0,w,y1,top,0,o.wall,o.kind);if(e===main)ctx.sign(g.at(w/2,diner?.24:.62),e,diner?y1-.32:Math.max(y1+.35,top+.1),Math.min(w*.6,4.4),sign)}
   if(diner){if(g.lod<2)for(let i=0;i<3;i++)g.box(0,w,top-.62+i*.22,top-.52+i*.22,0,.1,i%2?0xe3e7e8:c[0],0,g.lod?'blr':'b')}
   else if(open(e)){const y=Math.max(y1+.05,top-.9);g.poly([[-.55,y-.25,.55],[w+.55,y-.25,.55],[w+.05,top+.75,.05],[-.05,top+.75,.05]],[0,.55,1],c[0],S.slate);if(g.lod<2){g.poly([[-.55,y-.25,0],[w+.55,y-.25,0],[w+.55,y-.25,.55],[-.55,y-.25,.55]],[0,-1,0],o.trim);g.poly([[-.05,top-.3,0],[w+.05,top-.3,0],[w+.05,top+.75,.04],[-.05,top+.75,.04]],[0,0,-1],0x8f8a80)}}}
  if(diner&&g.lod<2){put(g,main);const m=main.w/2,y=top;g.box(m-1.7,m+1.7,y,y+1,-.5,-.1,c[0],0,'u');g.box(m-1.9,m+1.9,y+.95,y+1.1,-.55,0,0xe3e7e8)}
  lid(g,O,top,o);
  put(g,main);const u=main.w+1.6,p=g.at(u,1.6);if(!g.lod&&b.h<6&&clear({...ctx},[p],b)){const y=ctx.y(...p);g.box(u-.12,u+.12,y-.2,y+4.4,1.5,1.7,0x8f9598,0,'u');g.box(u-1.1,u+1.1,y+3.4,y+4.9,1.4,1.8,c[0],0,'');g.box(u-.9,u+.9,y+3.6,y+4.7,1.8,1.83,c[1],0,'')}
 }

 /* ---------- hotels and hospitals ---------- */
 function canopy(g,ctx,e,m,half,h,D,col){ /* flat roof over an entrance, on two posts */
  const p=g.at(m,D),room=clear(ctx,[p],{}),d=room?D:1.6,gy=ctx.y(...g.at(m,d));g.box(m-half,m+half,gy+h,gy+h+.45,0,d,col,0,'b');if(g.lod>1)return gy;
  g.box(m-half+.05,m+half-.05,gy+h+.1,gy+h+.3,d,d+.03,0xf6ecd0,S.glass,'b');if(room)for(const s of [-1,1]){g.box(m+s*(half-.4)-.16,m+s*(half-.4)+.16,gy-.2,gy+h,d-.7,d-.38,0xc9ccce,0,'tu');ctx.block(g.at(m+s*(half-.4),d-.54),e,.2,.2,gy,gy+h)}return gy
 }
 function hotel(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+103),e=O.main;O.area=b.area;
  if(b.h>=40)BlockTypes.KINDS.tower(g,b,ctx);
  else if(b.h<9){ /* a motel: doors along a gallery */
   const top=b.top,wall=Q.pick([0xd8cdb6,0xb98f6f,0xc9d3cf]),c=Q.pick([0x2f6f78,0x9a3a2c,0x35508a]),floors=Math.max(1,Math.round((top-O.low-.4)/2.9)),fh=(top-O.low-.4)/floors,o={wall,kind:0,side:wall,stone:0xcfc8ba,trim:WHITE,seed:Q.f()};
   for(const x of O.all){put(g,x);g.face(0,x.w,b.bottom,top,0,wall);if(!open(x)||x.w<8)continue;const n=Math.round(x.w/4.1),bw=x.w/n;
    for(let k=0;k<floors;k++){const y=O.low+k*fh+.1;for(let i=0;i<n;i++){const u=i*bw;g.face(u+.5,u+1.4,y,y+2.1,.03,c);g.face(u+1.8,u+3.4,y+.8,y+2.1,.03,0x33434d,S.glass,[[hash2(i,k+b.seed),0],[hash2(i,k+b.seed),0],[hash2(i,k+b.seed),1],[hash2(i,k+b.seed),1]]);if(!g.lod)g.box(u+1.7,u+3.5,y+.2,y+.7,0,.3,0xb9b6ac)}
     if(k&&g.lod<2){g.box(0,x.w,y-.2,y-.05,0,1.35,0xc4c2bc);g.box(0,x.w,y+.9,y+.97,1.28,1.35,0x3b4045,0,'');if(!g.lod)for(let u=.1;u<x.w;u+=.8)g.box(u-.02,u+.02,y-.05,y+.9,1.3,1.34,0x3b4045,0,'tu')}}
    if(g.lod<2){g.box(0,x.w,top-.2,top+.05,0,1.5,c,0,'');for(let i=0;i<=n;i+=2){const u=clamp(i*bw,.15,x.w-.15);g.box(u-.07,u+.07,b.bottom,top-.2,1.2,1.34,WHITE,0,'tu')}}}
   lid(g,O,top,o)
  }else{body(g,b,ctx,O,{st:Q.pick(['deco','grid','ribbon']),wall:Q.pick([0xc9c1b0,0xa8674f,0xb08a68,0xdad6cb]),tiers:[]},Q,b.top)}
  if(e.w<6||b.h<9)return;put(g,e);const c=Q.pick([0x7a1f24,0x2b2d30,0x8a6a2f]),gy=canopy(g,ctx,e,e.w/2,Math.min(4,e.w*.3),3.4,3.6,c);
  if(g.lod<2&&b.h>9){const h=Math.min(9,b.h-5);if(h>4)g.box(1.2,1.6,gy+4.8,gy+4.8+h,.4,1.7,c,0,'');}
  if(!g.lod)for(const s of [-1,1]){const u=e.w/2+s*1.9,y=ctx.y(...g.at(u,.6));g.turn(u,.65,[[.24,y],[.3,y+.55],[0,y+.55]],10,0x3b4045);g.turn(u,.65,[[.1,y+.5],[.34,y+.95],[0,y+1.7]],8,0x4e7d3a)}
 }
 function hospital(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+107),e=O.main,top=b.top;O.area=b.area;
  if(b.h>=40)BlockTypes.KINDS.tower(g,b,ctx);
  else{
   const wall=Q.pick([0xd9d5ca,0xc9b79c,0xb9a08c,0xa86a55]),o={wall,kind:wall===0xa86a55?S.brick:0,side:wall,stone:dark(wall,1.08),trim:0x8f9598,seed:Q.f(),paint:S.ribbon,bay:1.5,roofs:0xc6c8c6},y0=O.low+.5,floors=Math.max(1,Math.round((top-y0-.8)/4)),fh=(top-.8-y0)/floors,glassy=0x5f8291;
   for(const x of O.all){put(g,x);if(!open(x)||x.w<1.6){g.face(0,x.w,b.bottom,top,0,wall,o.kind);continue}
    const w=x.w,part=x===e&&w>16?[w*.5-Math.min(7,w*.18),w*.5+Math.min(7,w*.18)]:null;g.face(0,w,b.bottom,y0,0,0x8a867e);
    for(const [p,q] of part?[[0,part[0]],[part[1],w]]:[[0,w]]){sheet(g,q-p,y0,top-.8,floors,1.55,S.ribbon,wall,0,p?2:5,p);if(g.lod<2)for(let k=0;k<=floors;k++)g.box(p,q,y0+k*fh-.12,y0+k*fh+.14,0,.18,o.stone,0,g.lod?'blr':'b')}
    g.face(0,w,top-.8,top,0,wall,o.kind);
    if(part){const [p,q]=part;g.box(p,q,b.bottom,top+1.2,0,.75,glassy,0,'bfu');const f=[...g.f],at=g.at(0,.75);g.frame(at[0],at[1],...f.slice(2));sheet(g,q-p,y0-.5,top+1.2,floors,1.5,S.glazed,glassy,0,1,p);g.face(p,q,b.bottom,y0-.5,0,0x59636a);g.frame(...f)}}
   lid(g,O,top,o)
  }
  if(e.w<7)return;put(g,e);const m=e.w/2,D=b.h<40&&e.w>16?5.2:4,gy=canopy(g,ctx,e,m,Math.min(5.5,e.w*.32),3.6,D,0xe6e8e6);const z=b.h<40&&e.w>16?.77:.14;doors(g,m,1.7,gy,2.5,z,0x59636a,1);
  if(g.lod<2){const u=e.w*.16,y=Math.min(top-2.2,O.low+6);g.box(u-1.1,u+1.1,y,y+2.2,0,.3,0xf4f4f0);g.box(u-.22,u+.22,y+.3,y+1.9,.3,.34,0x2a62a8);g.box(u-.8,u+.8,y+.88,y+1.32,.3,.34,0x2a62a8)}
 }

 /* ---------- parking decks ---------- */
 function parking(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+109),top=b.top,e=O.main;O.area=b.area;
  if(b.h<4.2||b.area<350)return auto(g,b,ctx);
  const con=Q.pick([0xbdb7aa,0xaaa59b,0xc9c1ae]),brick=Q.chance(.35),face=brick?Q.pick(BRICK):con,o={wall:face,kind:brick?S.brick:0,side:con,stone:con,seed:Q.f(),roofs:0x8f8d87},n=Math.max(1,Math.round((top-O.low-1)/3.1)),fh=(top-1.05-O.low)/n;
  for(const x of O.all){put(g,x);const w=x.w;if(!open(x)){g.face(0,w,b.bottom,top,0,con);continue}
   const m=Math.max(1,Math.round(w/8.5)),way=x===e&&w>9;
   g.face(0,w,b.bottom,O.low+.6,0,con);
   for(let k=0;k<n;k++){const y=O.low+k*fh,a=k?y+.75:y+.6,q=y+fh-.35;g.face(0,w,a,q,0,0x25272a);const t=k===n-1?top:y+fh+.75;
    g.lod>1?g.face(0,w,q,t,0,face,o.kind):g.box(0,w,q,t,0,.3,face,o.kind,g.lod?'blr':'b');
    if(!g.lod&&k<6&&w>6)for(let i=0;i<Math.min(40,w/2.9|0);i++){if(hash2(i+k*17,b.seed)>.62)continue;const u=1.2+i*2.9;if(u>w-1.4)break;g.box(u-.85,u+.85,a,Math.min(q-.1,a+.28),.004,.03,[0x8d1f24,0xb9bdbd,0x35508a,0x3b3f42,0xd9d6cc][(i*7+k)%5],0,'bu');g.box(u-.6,u+.6,a+.28,Math.min(q-.05,a+.7),.004,.03,0x46545c,0,'bu')}}
   if(g.lod<2)for(let i=0;i<=m;i++){const u=clamp(w*i/m,.3,w-.3);g.box(u-.3,u+.3,b.bottom,top-.05,0,.38,con,0,'bu')}
   if(way){const c=Math.round(m*.5)*w/m+(m>1?w/m/2:-w/2+w/2),u=clamp(m>1?c:w/2,3.6,w-3.6),gy=ctx.y(...g.at(u,.5)),h=Math.min(2.6,fh-.5);
    g.face(u-3.2,u+3.2,b.bottom,gy+h,.4,0x1d1f21);if(g.lod<2){g.box(u-3.4,u+3.4,gy+h,gy+h+.55,0,.6,0xe0b22c);g.box(u-3.45,u-3.15,b.bottom,gy+h,0,.55,0xe0b22c,0,'bu');g.box(u+3.15,u+3.45,b.bottom,gy+h,0,.55,0xe0b22c,0,'bu');g.box(u-.2,u+.2,b.bottom,gy+h,.4,.6,0x8f8d87,0,'bu');
     g.box(u+3.9,u+4.9,gy+h+.1,gy+h+1.9,.1,.4,0x245a9c);if(!g.lod){g.box(u+4.5,u+4.65,gy+h+.35,gy+h+1.65,.4,.43,WHITE);g.box(u+4.18,u+4.5,gy+h+1.5,gy+h+1.65,.4,.43,WHITE);g.box(u+4.18,u+4.5,gy+h+.95,gy+h+1.1,.4,.43,WHITE);g.box(u+4.15,u+4.3,gy+h+1.0,gy+h+1.6,.4,.43,WHITE);g.bar([u-2.8,gy+1,.8],[u-.4,gy+1,.8],.05,0xf2efe6);g.bar([u-1.6,gy+1,.8],[u-1,gy+1,.8],.055,0xc8372f)}}}}
  cap(g,O,top-1,0x8f8d87);
  if(g.lod<2){for(const x of O.all)if(open(x)){put(g,x);g.box(0,x.w,top-1,top+.04,-.25,.02,con,0,'uf')}
   const R=room(b,O),[u0,u1,d0,d1]=R.r;put(g,e);g.box(u0+.3,Math.min(u0+4.5,u1),top-1,top+2.4,Math.max(d0,d1-6),d1-.3,face,o.kind,'u');
   if(!g.lod&&u1-u0>14&&d1-d0>12){for(let u=u0+9;u<u1-4;u+=16){const d=(d0+d1)/2;g.bar([u,top-1,d],[u,top+4.5,d],.08,0x6d7276);g.box(u-1,u+1,top+4.4,top+4.55,d-.2,d+.2,0x6d7276,0,'')}
    for(let i=0,n=Math.min(16,(u1-u0-8)/2.8|0);i<n;i++)if(hash2(i,b.seed+4)<.45){const u=u0+7+i*2.8,d=d0+3.6,y=top-1,c=[0x8d1f24,0xb9bdbd,0x35508a,0x3b3f42,0xd9d6cc][i%5];g.box(u-.88,u+.88,y+.25,y+.85,d-2.2,d+2.2,c,0,'u');g.box(u-.76,u+.76,y+.85,y+1.4,d-1.1,d+1.2,0x36444c,0,'u');g.box(u-.7,u+.7,y+1.4,y+1.45,d-1,d+1.1,c,0,'u')}}}
 }

 /* ---------- fire and police stations ---------- */
 function station(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+113),e=O.main,top=b.top;O.area=b.area;
  if(b.h>=20)return BlockTypes.KINDS.office(g,b,ctx);
  const wall=Q.pick([0x9a5342,0x8a4a3c,0xa4614b,0xb08a68]),o={wall,kind:S.brick,side:wall,sideKind:S.brick,stone:0xddd4c0,trim:WHITE,lintel:'key',brick2:dark(wall,.72),paint:S.panes,tone:.35,bay:2.6,seed:Q.f(),cornice:0xddd4c0,accent:0xcfc5b0,deep:.5,tall:.75,every:.8,dent:1,grid:1},base=O.low+.5,floors=Math.max(1,Math.round((top-base-.9)/4)),y1=top-.8,fh=(y1-base)/floors;
  const N=e.w>8?Math.min(4,Math.floor((e.w-1.5)/5)):e.w>4.6?1:0,dw=3.7,gap=N?Math.min(1.4,(e.w-1-N*dw)/Math.max(1,N)):0,start=e.w/2-(N*dw+(N-1)*gap)/2;
  for(const x of O.all){put(g,x);if(!open(x)||x.w<1.6){g.face(0,x.w,b.bottom,top,0,wall,S.brick);continue}
   const n=Math.max(1,Math.round(x.w/o.bay));
   g.lod<2?g.box(0,x.w,b.bottom,base,0,.12,o.stone,S.stone,'bu'):g.face(0,x.w,b.bottom,base,0,o.stone,S.stone);
   if(x===e&&floors>1){ /* ground floor kept clear behind the engine doors at every distance */
    g.face(0,x.w,base,base+fh,0,wall,S.brick);grid(g,x,base+fh,y1,floors-1,o)
   }else if(x===e)g.face(0,x.w,base,y1,0,wall,S.brick);else grid(g,x,base,y1,floors,o);
   g.face(0,x.w,y1,top,0,wall,S.brick);x===e||x.street?cornice(g,0,x.w,top+.05,o):g.box(0,x.w,top-.4,top+.05,0,.14,o.stone,0,g.lod>1?'blru':'b');if(g.lod<2&&floors>1)g.box(0,x.w,base+fh-.1,base+fh+.15,0,.1,o.stone,0,'blr');
   if(x!==e)continue;const red=Q.pick([0xa3201f,0xa3201f,0x24507d]);
   for(let i=0;i<N;i++){const a=start+i*(dw+gap),c=a+dw,gy=ctx.y(...g.at((a+c)/2,.5)),h=Math.min(4,(floors>1?base+fh:top)-gy-.7);if(h<2.4)continue;
    if(g.lod<2)g.box(a-.45,c+.45,b.bottom,gy+h+.45,0,.18,o.stone,S.stone,'bu');roll(g,a,c,b.bottom,gy,gy+h,red,o.stone);g.lod<2&&g.face(a,c,b.bottom,gy+h,.2,red,S.siding);
    if(!g.lod)for(let r=0;r<2;r++)for(let j=0;j<4;j++)g.face(lerp(a,c,(j+.14)/4),lerp(a,c,(j+.86)/4),gy+h*(.5+r*.2),gy+h*(.65+r*.2),.24,0x2c3a42,S.glass)}
   const u=N?Math.max(.9,start-1.4):x.w/2,gy=ctx.y(...g.at(u,.5));if(!N||start>2.2)doors(g,u,.6,Math.max(gy,base-.35),2.2,.16,N?red:0x26384c);
   flagpole(g,Math.min(x.w-.3,N?e.w-start+.9:u+3),1.1,ctx.y(...g.at(x.w-.6,1.1)),7.5);
   if(g.lod<2)g.box(x.w/2-Math.min(3,x.w*.3),x.w/2+Math.min(3,x.w*.3),top-.6,top+1,-.25,.12,o.stone,S.stone,'u')}
  lid(g,O,top,o);
  if(N&&b.area>250&&b.seed%3){const R=room(b,O),[u0,,d0]=R.r;put(g,e);const h=top+4.5;g.box(u0+.4,u0+3.4,top-.3,h,d0+.4,d0+3.4,wall,S.brick,'u');if(g.lod<2){g.box(u0+.25,u0+3.55,h,h+.3,d0+.25,d0+3.55,o.stone,0,'');for(const s of [1.1,2.1])g.box(u0+s,u0+s+.6,h-1.8,h-.5,d0+3.4,d0+3.43,0x26282b)}}
 }

 /* ---------- gyms and rec centers ---------- */
 function rec(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+127),top=b.top,e=O.main,R=room(b,O),vault=R.fits&&R.fill>.55&&b.h>4.5&&Q.chance(.7);O.area=b.area;
  const wall=Q.pick([0xa8674f,0xb08a68,0x9a5644,0xc0a27c]),c=Q.pick([0x24507d,0x2f7d4f,0xb8342f,0xd59a2b]),o={wall,kind:S.brick,side:wall,stone:0xd9d2c2,trim:0x6d7276,seed:Q.f(),roofs:0xc6c8c6},hi=top-O.low>4.2;
  for(const x of O.all){put(g,x);const w=x.w;if(!open(x)||w<3){g.face(0,w,b.bottom,top,0,wall,S.brick);continue}
   const n=Math.max(1,Math.round(w/5)),holes=[];if(hi)for(let i=0;i<n;i++)holes.push([(i+.12)*w/n,(i+.88)*w/n,top-2,top-.75]);
   g.wall(0,w,b.bottom,top,holes,wall,S.brick);for(const [i,h] of holes.entries()){const s=hash2(i,b.seed);g.face(...h,0,0x46606c,S.glass,[[s,0],[s,0],[s,.4],[s,.4]]);if(!g.lod){for(let j=1;j<4;j++){const u=lerp(h[0],h[1],j/4);g.box(u-.03,u+.03,h[2],h[3],0,.05,o.trim)}g.box(h[0]-.05,h[1]+.05,h[2]-.14,h[2],0,.12,o.stone)}}
   g.box(0,w,top-.35,top+.08,0,.1,c,0,g.lod>1?'blru':'b');if(g.lod<2)piers(g,w,n,b.bottom,top-.4,.2,.25,wall,S.brick);
   if(x===e&&w>5){const m=w/2,gy=ctx.y(...g.at(m,1)),h=Math.min(3.2,top-gy-.3);g.box(m-2.6,m+2.6,b.bottom,gy+h,0,.5,c,0,'bu');g.face(m-2.2,m+2.2,gy,gy+h-.5,.52,0x33434d,S.glass,LIT);doors(g,m,1,gy,2.2,.54,c,1);if(g.lod<2)g.box(m-3,m+3,gy+h,gy+h+.25,0,1.7,o.stone,0,'')}}
  lid(g,O,top,o,!vault);
  if(vault){put(g,e);const [u0,u1,d0,d1]=R.r,deep=d1-d0>u1-u0,A=deep?[d0,d1]:[u0,u1],B=deep?[u0,u1]:[d0,d1],n=g.lod>1?4:8,h=Math.min(5,(B[1]-B[0])*.2),P=(t,k)=>{const c=lerp(B[0]+.5,B[1]-.5,k/n),y=top-.3+h*Math.sin(k/n*Math.PI);return deep?[c,y,t]:[t,y,c]},T0=A[0]+.5,T1=A[1]-.5;
   for(let k=0;k<n;k++){const v=Math.cos((k+.5)/n*Math.PI),nn=deep?[-v*h*Math.PI/(B[1]-B[0]),1,0]:[0,1,-v*h*Math.PI/(B[1]-B[0])];g.poly([P(T0,k),P(T1,k),P(T1,k+1),P(T0,k+1)],nn,0xa9b4b6,S.metal,[[T0,k],[T1,k],[T1,k+1],[T0,k+1]])}
   for(const [t,s] of [[T0,-1],[T1,1]])g.poly(Array.from({length:n+1},(_,k)=>P(t,k)),deep?[0,0,s]:[s,0,0],wall,S.brick)}
 }

 /* ---------- station houses ---------- */
 function transit(g,b,ctx){
  if(b.area>1400||b.h>11)return culture(g,b,ctx);
  const O=outline(b,ctx),Q=new RNG(b.seed+131),R=room(b,O),e=O.main;O.area=b.area;
  const stony=Q.chance(.5),wall=stony?Q.pick([0x8f8a82,0x9a9184]):Q.pick(BRICK),trim=Q.pick([0x3f5a48,0x5a2f2a,0x26384c]),o={wall,kind:stony?S.rubble:S.brick,side:wall,stone:0xd9d2c2,trim,lintel:'flat',brick2:dark(wall,.7),paint:S.panes,tone:-.3,bay:2.6,seed:Q.f(),grid:1},eave=O.low+Math.max(2.8,b.h*(R.fits?.8:1)),floors=Math.max(1,Math.round((eave-O.low-.5)/3.3));
  for(const x of O.all){put(g,x);if(!open(x)||x.w<1.6){g.face(0,x.w,b.bottom,eave,0,wall,o.kind);continue}
   const n=Math.max(1,Math.round(x.w/o.bay)),mid=n>>1,door=x===e||x.w>8;g.face(0,x.w,b.bottom,O.low+.35,0,o.stone,S.stone);grid(g,x,O.low+.35,eave-.25,floors,o,door?(i,k)=>!k&&i===mid:null);g.face(0,x.w,eave-.25,eave,0,wall,o.kind);
   if(door){const m=(mid+.5)/n*x.w,gy=ctx.y(...g.at(m,.4));doors(g,m,.7,Math.max(gy,O.low),2.2,.06,trim)}
   if(x===e&&x.w>5){const y=O.low+3,D=2.2;g.poly([[0,y+.5,0],[x.w,y+.5,0],[x.w,y,D],[0,y,D]],[0,D,.5],0x55595c,S.slate);if(g.lod<2){g.box(0,x.w,y-.16,y+.02,D-.12,D+.05,trim,0,'');for(let i=0;i<=Math.round(x.w/3.4);i++){const u=clamp(i*3.4,.15,x.w-.15);g.bar([u,y-1.1,.05],[u,y-.05,D-.3],.06,trim)}}}}
  if(!R.fits||R.fill<.6)return lid(g,O,eave,o);
  cap(g,O,eave,0x6d6b67);put(g,e);const [u0,u1,d0,d1]=R.r,k=.8,w=Math.min(u1-u0,d1-d0)/2+k,h=Math.min(3.6,w*.55);
  /* a long hip: ridge along the longer side */
  const a0=u0-k,a1=u1+k,c0=d0-k,c1=d1+k,wide=a1-a0>c1-c0,y=eave+.02,Y=eave+h,r0=wide?[a0+w,Y,(c0+c1)/2]:[(a0+a1)/2,Y,c0+w],r1=wide?[a1-w,Y,(c0+c1)/2]:[(a0+a1)/2,Y,c1-w];
  const c=[[a0,y,c0],[a1,y,c0],[a1,y,c1],[a0,y,c1]],roofc=Q.pick([0x4a4f55,0x6d4a3c,0x4c5a4f]),F=wide?[[c[0],c[1],r1,r0],[c[3],c[2],r1,r0],[c[0],c[3],r0],[c[1],c[2],r1]]:[[c[0],c[1],r0],[c[3],c[2],r1],[c[0],c[3],r1,r0],[c[1],c[2],r1,r0]],N=[[0,w,-h],[0,w,h],[-h,w,0],[h,w,0]];
  F.forEach((p,i)=>g.poly(p,N[i],roofc,S.slate));if(g.lod<2){g.poly(c,[0,-1,0],trim);const u=lerp(u0,u1,.7),d=(d0+d1)/2;g.box(u-.4,u+.4,eave,Y+.9,d-.4,d+.4,wall,o.kind,'u')}
 }

 /* ---------- self storage ---------- */
 function storage(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+137),top=b.top,e=O.main,c=Q.pick([0xd2661f,0x2f6fa8,0x2f8a57,0xb8242c]);O.area=b.area;
  const o={wall:Q.pick([0xd9d6cb,0xc9cdc9,0xcfc3ac]),kind:S.metal,side:0xc9c8c0,stone:0xb9b6ac,seed:Q.f(),roofs:0xc6c8c6},low=b.h<5.2,floors=Math.max(1,Math.round((top-O.low-.6)/3.2)),fh=(top-O.low-.6)/floors;let made=0;
  for(const x of O.all){put(g,x);const w=x.w;g.face(0,w,b.bottom,top,0,o.wall,o.kind);if(!open(x)||w<4)continue;
   const n=Math.round(w/3.2),bw=w/n;
   for(let k=0;k<(low?1:floors);k++)for(let i=0;i<n;i++){if(made>140||!low&&k===0&&x===e&&Math.abs((i+.5)/n-.5)*w<4.5)continue;if(!low&&x!==e&&!x.street&&k)continue;made++;const u=i*bw,gy=k?O.low+k*fh+.2:ctx.y(...g.at(u+bw/2,.3)),h=Math.min(2.4,top-gy-.5);if(h<1.6)continue;
     g.face(u+.35,u+bw-.35,k?gy:b.bottom,gy+h,.04,c,S.siding);if(!g.lod)g.box(u+.3,u+bw-.3,gy+h,gy+h+.1,0,.1,0xe6e4dc)}
   g.box(0,w,top-.55,top+.05,0,.12,c,0,g.lod>1?'blru':'b');
   if(x===e&&!low&&w>10){const m=w/2;g.box(m-4,m+4,b.bottom,top+1.6,0,.6,c,0,'bu');const f=[...g.f],at=g.at(0,.62);g.frame(at[0],at[1],...f.slice(2));sheet(g,6.8,O.low+.3,top+.4,floors,1.7,S.glazed,0x5f8291,0,1,m-3.4);doors(g,m,1,ctx.y(...g.at(m,.4)),2.2,.05,0x59636a,1);g.frame(...f)}}
  lid(g,O,top,o)
 }
 const KINDS={church,gas,auto,bank,food,hotel,parking,station,hospital,culture,library:culture,civic:culture,rec,transit,storage,supermarket:strip,bigbox:strip};
 return {KINDS,draw:(g,b,ctx,k=b.claim.block)=>KINDS[k](g,b,ctx)}
})();
