/* Homes past the city line that stand alone or in pairs. Colours, windows and
   doors come from the city's own looks (HomeTypes.LOOK); what is new is the
   shape: a surveyed outline is read as a few rectangles, each with walls on
   every open side and its own gable or hip roof. Rows go to HomeTypes. */
'use strict';
const SuburbHomes=(()=>{
 const S=FINISH,{window_,door,stoop,dormer,planter,chair,dot,mix,BRICK,DOOR}=Rowhomes.parts;
 const SIDING=[0xe9e6dc,0xb9c6c9,0xd9cda6,0xa9b59b,0xc9b7a4,0xdedbd2,0x9fb2bd,0xcfc9bb],ROOF=[0x55585a,0x5f544a,0x4a5148,0x6a5f57,0x44484c],SHUT=[0x1f3a2e,0x22262b,0x6d1f22,0x27405e];
 const look=(n,R,Q,h)=>HomeTypes.LOOK[n](R,Q,h),siding=(R,Q)=>({wall:Q.pick(SIDING),kind:S.siding});
 /* R is shared by a pair or a stretch of street, Q is this home's own. pitch: rise over run. */
 const STYLE={
  ranch(R,Q,h){const o=look('cape',R,Q,h),brick=Q.chance(.5);
   return {...o,...(brick?{wall:R.pick(BRICK),kind:S.brick}:siding(R,Q)),lower:0,face:!brick&&Q.chance(.45)&&[R.pick([...BRICK,0xa39a8c]),R.chance(.6)?S.brick:S.rubble],roof:R.chance(.42)?'hip':'gable',pitch:.4,over:.55,big:1,garage:1,shutter:Q.chance(.4)&&o.shutter,awn:0}},
  split(R,Q,h){const o=look('cape',R,Q,h);
   return {...o,...siding(R,Q),lower:R.pick([0x9a5644,0xa39a8c,0x8a4c3d]),lowk:R.chance(.6)?S.brick:S.rubble,face:0,roof:'gable',pitch:.42,over:.5,big:1,garage:1,awn:0}},
  cape(R,Q,h){const o=look('cape',R,Q,h);return {...o,lower:0,roof:'gable',pitch:.95,over:.28,dormers:Q.chance(.7)&&2,awn:0}},
  house(R,Q,h){const o=look('cape',R,Q,h),brick=Q.chance(.42);
   return {...o,...(brick?{wall:R.pick(BRICK),kind:S.brick}:siding(R,Q)),lower:!brick&&Q.chance(.55)&&R.pick([0x9a5644,0x8a4c3d,0xa39a8c]),lowk:S.brick,roof:R.chance(.25)?'hip':'gable',pitch:.55,over:.35,garage:Q.chance(.5),off:Q.chance(.5),awn:0}},
  colonial(R,Q,h){const o=look('colonial',R,Q,h),brick=Q.chance(.5);
   return {...o,...(brick?{}:siding(R,Q)),trim:0xf1ede1,cornice:0xf1ede1,lintel:brick?o.lintel:'none',steps:0xb9b0a6,roof:'gable',pitch:.62,over:.3,five:1,shutter:o.shutter||SHUT[1],rail:0,garage:Q.chance(.4)}},
  manor(R,Q,h){const o=look('schist',R,Q,h),v=Q.f();
   return {...o,...(v<.66?{}:v<.8?{wall:0xe2dccd,kind:S.plain}:{wall:R.pick(BRICK),kind:S.brick}),trim:0xf1ede1,porch:0,roof:Q.chance(.3)?'hip':'gable',pitch:.85,over:.4,five:Q.chance(.55),cross:Q.chance(.6),dormers:Q.chance(.55)&&(Q.chance(.5)?3:2),stacks:2,steps:0xa7a298}},
  foursquare(R,Q,h){const stone=Q.chance(.24),o=look(stone?'schist':'porchrow',R,Q,h),side=!stone&&Q.chance(.66);
   return {...o,...(side?siding(R,Q):{}),pent:0,awn:0,trim:0xf0ece0,slate:Q.pick(ROOF),lintel:side?'none':'flat',roof:Q.chance(.52)?'hip':Q.chance(.5)?'front':'gable',pitch:.72,over:.5,porch:2.2,dormers:Q.chance(.6)&&1,off:1,kind:side?S.siding:o.kind,shutter:0}},
  twin(R,Q,h){const stone=R.chance(.36),o=look(stone?'schist':'porchrow',R,Q,h),up=R.chance(.3);
   return {...o,pent:0,awn:Q.chance(.2)&&o.awn,trim:Q.chance(.8)?0xf0ece0:o.trim,upper:up&&R.pick(SIDING),upk:S.siding,slate:R.pick(ROOF),roof:R.chance(.45)?'hip':'gable',pitch:R.chance(.5)?.62:.75,over:.4,porch:2.1,dormers:R.chance(.35)&&1,off:1,shutter:0}},
  halves(R,Q,h){const o=look('cape',R,Q,h);
   return {...o,wall:R.pick(SIDING),kind:S.siding,lower:R.chance(.7)&&R.pick([0x9a5644,0x8a4c3d,0xa39a8c]),lowk:S.brick,slate:R.pick(ROOF),roof:'gable',pitch:.5,over:.35,off:1,garage:R.chance(.35),awn:0}},
  newer(R,Q,h){const o=look('colonial',R,Q,h);
   return {...o,...siding(R,Q),trim:0xf4f1ea,cornice:0xf4f1ea,lintel:'none',face:R.chance(.6)&&[R.pick([0xa39a8c,0x9a7b67,0x9a5644]),R.chance(.6)?S.rubble:S.brick],roof:R.chance(.35)?'hip':'gable',pitch:.75,over:.4,cross:1,five:1,garage:1,wide:1,rail:0,steps:0xb9b6ae}}
 };
 /* ---------- the outline as rectangles, in a frame that looks at the street ---------- */
 function read(b,ctx){
  const E=Rowhomes.edges(b.rings[0],b.fronts,ctx.streets);if(E.length<3)return;
  let main=null,best=-1e9;for(const e of E){const v=(e.street?20-e.street*.4:e.f?0:-30)+Math.min(e.w,14);if(v>best){best=v;main=e}}
  // the building's own axis, whichever way its long walls run
  let s=0,c=0;for(const e of E){const t=4*Math.atan2(e.u[1],e.u[0]);s+=e.w*Math.sin(t);c+=e.w*Math.cos(t)}
  const t=Math.atan2(s,c)/4;let n=null;for(let k=0;k<4;k++){const q=[Math.cos(t+k*Math.PI/2),Math.sin(t+k*Math.PI/2)];if(!n||dot(q,main.n)>dot(n,main.n))n=q}
  const u=[-n[1],n[0]],o=main.a,L=p=>[(p[0]-o[0])*u[0]+(p[1]-o[1])*u[1],(p[0]-o[0])*n[0]+(p[1]-o[1])*n[1]],P=E.map(e=>L(e.a));
  const lines=k=>{const v=P.map(p=>p[k]).sort((a,b)=>a-b),r=[];let g=[v[0]];for(const x of v.slice(1)){if(x-g[0]>.7){r.push(g);g=[x]}else g.push(x)}r.push(g);return r.map((g,i)=>i?i===r.length-1?g[g.length-1]:g[g.length>>1]:g[0])};
  const X=lines(0),D=lines(1),inside=(x,d)=>{let h=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],c=P[j];if((a[1]>d)!==(c[1]>d)&&x<(c[0]-a[0])*(d-a[1])/(c[1]-a[1])+a[0])h=!h}return h};
  const nx=X.length-1,nd=D.length-1,cell=[];for(let i=0;i<nx;i++)for(let j=0;j<nd;j++)cell[i*nd+j]=inside((X[i]+X[i+1])/2,(D[j]+D[j+1])/2);
  let rects=[],sum=0;
  while(rects.length<4&&nx*nd<400){
   let top=null,most=0;
   for(let i=0;i<nx;i++)for(let j=0;j<nd;j++)if(cell[i*nd+j]){
    let lim=nd;for(let k=i;k<nx;k++){let m=j;while(m<lim&&cell[k*nd+m])m++;lim=m;if(m===j)break;
     const w=X[k+1]-X[i],d=D[m]-D[j],a=w*d;if(a>most&&Math.min(w,d)>1.5){most=a;top=[i,k,j,m]}}}
   if(!top||rects.length&&most<5)break;
   const [i,k,j,m]=top;rects.push({x0:X[i],x1:X[k+1],d0:D[j],d1:D[m]});sum+=most;for(let p=i;p<=k;p++)for(let q=j;q<m;q++)cell[p*nd+q]=false
  }
  if(sum<b.area*.78||sum>b.area*1.25){ // not built of rectangles: one of the same size and place
   const x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0])),d0=Math.min(...P.map(p=>p[1])),d1=Math.max(...P.map(p=>p[1])),k=(1-Math.sqrt(Math.min(1,b.area/((x1-x0)*(d1-d0)))))/2,w=(x1-x0)*k,d=(d1-d0)*k;
   rects=[{x0:x0+w,x1:x1-w,d0:d0+d,d1:d1-d}]
  }
  // which side of the pair the neighbour is on
  const party=[0,0];let joint=null;for(const e of E)if(!e.f&&e.w>2.4&&Math.abs(dot(e.n,u))>.8){const k=dot(e.n,u)>0?1:0;party[k]=1;joint=mix(e.a,e.b,.5)}
  return {o,u,n,rects,party,joint}
 }
 const put=(g,p)=>g.frame(p.o[0],p.o[1],p.u[0],p.u[1],p.n[0],p.n[1]);
 /* one side of a rectangle: its start, direction and outward normal */
 function side(p,r,k){
  const at=(x,d)=>[p.o[0]+x*p.u[0]+d*p.n[0],p.o[1]+x*p.u[1]+d*p.n[1]],neg=v=>[-v[0],-v[1]];
  return k==='f'?{a:at(r.x0,r.d1),u:p.u,n:p.n,w:r.x1-r.x0}:k==='b'?{a:at(r.x0,r.d0),u:p.u,n:neg(p.n),w:r.x1-r.x0}:k==='l'?{a:at(r.x0,r.d0),u:p.n,n:neg(p.u),w:r.d1-r.d0}:{a:at(r.x1,r.d0),u:p.n,n:p.u,w:r.d1-r.d0}
 }
 const wallAt=(g,e)=>g.frame(e.a[0],e.a[1],e.u[0],e.u[1],e.n[0],e.n[1]);
 /* the open stretches of a side: [from, to, height it starts at] */
 function open(all,r,k){
  const across=k==='f'||k==='b',lo=across?r.x0:r.d0,hi=across?r.x1:r.d1,line=k==='f'?r.d1+.3:k==='b'?r.d0-.3:k==='l'?r.x0-.3:r.x1+.3,cuts=[lo,hi],by=[];
  for(const q of all){if(q===r||q.porch)continue;const [a,b,c,d]=across?[q.d0,q.d1,q.x0,q.x1]:[q.x0,q.x1,q.d0,q.d1];if(line>a&&line<b&&d>lo+.05&&c<hi-.05){by.push([c,d,q]);cuts.push(clamp(c,lo,hi),clamp(d,lo,hi))}}
  cuts.sort((a,b)=>a-b);const out=[];
  for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i];if(b-a<.05)continue;
   const m=(a+b)/2,q=by.find(v=>m>v[0]&&m<v[1])?.[2];if(q&&q.eave>=r.eave-.05)continue;
   const y=q?q.eave:null,l=out[out.length-1];l&&l[1]===a-lo&&l[2]===y?l[1]=b-lo:out.push([a-lo,b-lo,y])}
  return out
 }
 function roof(g,p,r,o){
  put(g,p);const {x0,x1,d0,d1,eave:y,rise,ridge,hip,shut=[0,0,0,0]}=r,v=o.over,top=y+rise,along=ridge==='u',col=o.slate,L=S.slate;
  // work along the ridge: s runs with it, t across
  const s0=along?x0:d0,s1=along?x1:d1,t0=(along?d0:x0)-v,t1=(along?d1:x1)+v,m=(t0+t1)/2,h=(t1-t0)/2,Q=(s,y,t)=>along?[s,y,t]:[t,y,s],N=(s,y,t)=>along?[s,y,t]:[t,y,s];
  const a=s0-(shut[0]?0:hip?v:v*.7),b=s1+(shut[1]?0:hip?v:v*.7),ha=hip&&!shut[0]?Math.min(h,(b-a)/2):0,hb=hip&&!shut[1]?Math.min(h,(b-a)/2):0;
  for(const [t,k] of [[t0,-1],[t1,1]])g.poly([Q(a,y,t),Q(b,y,t),Q(b-hb,top,m),Q(a+ha,top,m)],N(0,h,k*rise),col,L);
  if(ha)g.poly([Q(a,y,t0),Q(a,y,t1),Q(a+ha,top,m)],N(-rise,ha,0),col,L);if(hb)g.poly([Q(b,y,t0),Q(b,y,t1),Q(b-hb,top,m)],N(rise,hb,0),col,L);
  const e=y+rise*v/h;
  for(const [s,k,i,z] of [[s0,-1,0,ha],[s1,1,1,hb]])if(!z&&!(shut[i]===2)){
   g.poly([Q(s,y,t0+v),Q(s,e,t0+v),Q(s,top,m),Q(s,e,t1-v),Q(s,y,t1-v)],N(k,0,0),o.gable??o.side,o.gablek??o.sideKind);
   if(g.lod<2&&!shut[i]){const c=s+k*v*.7;for(const t of [t0,t1])g.poly([Q(c,y-.18,t),Q(c,y,t),Q(c,top,m),Q(c,top-.2,m)],N(k,0,0),o.trim);
    if(rise>2.1&&h>3){const w=.42,f=[...g.f],q=along?{a:g.at(s,m),u:p.n,n:k>0?p.u:[-p.u[0],-p.u[1]]}:{a:g.at(m,s),u:p.u,n:k>0?p.n:[-p.n[0],-p.n[1]]};const l=g.lod;wallAt(g,{...q,a:[q.a[0]+q.n[0]*.03,q.a[1]+q.n[1]*.03]});g.lod=1;window_(g,-w,w,y+.5,y+1.5,{...o,plain:1,seed:.4});g.lod=l;g.frame(...f)}}
  }
  if(g.lod<2)for(const [t,i] of [[t0,0],[t1,1]]){const [c,d]=i?[t-v,t]:[t,t+v];along?g.box(a,b,y-.2,y,c,d,o.trim,0,'t'):g.box(c,d,y-.2,y,a,b,o.trim,0,'t')}
  if(g.lod<2&&hip)for(const [c,d,z] of [[a,s0,ha],[s1,b,hb]])if(z)along?g.box(c,d,y-.2,y,t0,t1,o.trim,0,'t'):g.box(t0,t1,y-.2,y,c,d,o.trim,0,'t')
 }
 const chimney=(g,p,x,d,y0,y1,o)=>{put(g,p);const k=o.kind===S.rubble?S.rubble:S.brick,c=k===S.rubble?o.wall:o.kind===S.brick?o.wall:0x8a4a3c;g.box(x-.45,x+.45,y0,y1,d-.36,d+.36,c,k,'u');g.box(x-.52,x+.52,y1,y1+.12,d-.43,d+.43,0xb9b2a4,0,'')};
 const run=(a,b,n,w)=>Array.from({length:n},(_,i)=>{const m=a+(b-a)*(i+.5)/n;return [m-w/2,m+w/2]});
 function draw(g,b,ctx,name){
  const p=b.plan??=read(b,ctx)||0;if(!p)return Rowhomes.shed(g,b,Rowhomes.edges(b.rings[0],b.fronts,ctx.streets));
  const j=p.joint,key=j?Math.round(j[0]/3)*131+Math.round(j[1]/3)*17:Math.floor(b.cx/64)*131+Math.floor(b.cz/64)*17,Q=new RNG(b.seed+11),R_=new RNG(Math.abs(key)+7);
  const o=Object.assign({railCol:0x1d1f21,seed:Q.f()},STYLE[name](R_,Q,b.h));
  o.side=o.wall;o.sideKind=o.kind??S.brick;o.kind=o.sideKind;o.brick2=new T3.Color(o.wall).multiplyScalar(.72);o.door2=new T3.Color(o.door).multiplyScalar(1.35);o.hood=0;if(o.kind===S.siding){o.lintel='flat';o.stone=o.trim}
  if(o.upper){o.gable=o.upper;o.gablek=S.siding}else if(o.kind===S.brick&&Q.chance(.4)){o.gable=o.trim;o.gablek=S.siding}
  const left=p.party[0]?true:p.party[1]?false:Q.chance(.5);                       // which end the door is at; a pair mirrors
  const shift=Q.f(),flower=Q.chance(.4);
  const low=b.base,one=/ranch|cape|split/.test(name),floors=one?1:b.h<6.4?1:b.h<(/manor|newer/.test(name)?11:9.9)?2:3,f0=low+(name==='split'||name==='ranch'?.3:Math.min(.55,b.h*.08));
  const rects=p.rects.map(r=>({...r})),M=rects[0];
  /* the porch comes out of the front of the main block */
  let porch=null;
  if(o.porch&&M.d1-M.d0>8.4&&M.x1-M.x0>4&&!rects.some(q=>q!==M&&q.d0>=M.d1-.2)){porch={x0:M.x0,x1:M.x1,d0:M.d1-o.porch,d1:M.d1};M.d1-=o.porch}
  const W=M.x1-M.x0,Dp=M.d1-M.d0;
  const joined=p.party[0]||p.party[1];M.ridge=o.roof==='front'&&!joined||!joined&&W<Dp*.72?'d':'u';if(joined&&o.roof!=='hip')M.ridge='u';
  const span=(M.ridge==='u'?Dp:W)/2+o.over,most=b.top-(f0+floors*2.5+.25);
  M.rise=clamp(Math.min(span*o.pitch,most),span*.28,4.6);M.eave=Math.max(f0+floors*2.35+.2,b.top-M.rise);M.rise=Math.min(M.rise,b.top+.6-M.eave);
  if(M.eave-f0>floors*3.15+.3)M.eave=f0+floors*3.15+.3;
  M.floors=floors;M.y=f0;M.hip=o.roof==='hip';
  // a neighbour's wall carries the roof on; the shut end has neither overhang nor hip
  if(joined)M.shut=M.ridge==='u'?[p.party[0]?1:0,p.party[1]?1:0]:[0,0];
  const fh=(M.eave-f0-.25)/floors,slope=M.rise/span;
  for(const q of rects.slice(1)){
   const w=q.x1-q.x0,d=q.d1-q.d0,small=w*d<W*Dp*.42,beside=q.x1<=M.x0+.1||q.x0>=M.x1-.1;
   q.floors=floors>1&&small&&!joined?1:floors;q.y=f0;q.eave=q.floors===floors?M.eave:f0+2.75;
   q.ridge=beside?'u':'d';const hs=(q.ridge==='u'?d:w)/2+o.over*.7;q.rise=Math.min(hs*Math.min(o.pitch,.8),M.eave+M.rise-.15-q.eave,q.floors<floors?M.eave-q.eave-.1+(beside?0:.2):9);if(q.rise<.25)q.rise=.25;q.wing=1;q.beside=beside;
   if(beside&&w>=3&&w<8.6&&d>4.6&&(o.garage||name!=='foursquare'&&Q.chance(.4)))q.gar=1
  }
  /* a split-level: garage and bedrooms in one half, the living room half a floor up in the other */
  let S2=null;
  if(name==='split'&&W>10.4){
   const c=left?M.x1-W*.46:M.x0+W*.46,hi=left?{...M,x0:c}:{...M,x1:c};S2=left?{...M,x1:c}:{...M,x0:c};
   Object.assign(hi,{floors:2,y:low+.12,eave:low+4.95,gar:1,ridge:'u',level:1});hi.rise=clamp(b.top-hi.eave,1.2,2.4);Object.assign(S2,{floors:1,y:low+1.05,eave:low+3.8,ridge:'u',rise:hi.rise,face:1});rects.splice(0,1,hi,S2)
  }else if(name==='split'){M.floors=2;M.y=low+.12;M.eave=low+4.95;M.rise=clamp(b.top-M.eave,1.1,2.4);M.level=1}
  else if(o.garage&&!rects.some(q=>q.gar)&&!joined&&W>(o.wide?13:13.5)&&floors<3)M.inset=o.wide||W>16?5:2.9;
  else if(joined&&o.garage&&W>6.4)M.inset=2.7;
  const doorRect=S2||rects[0];let doorDone=0,garDone=0;
  for(const r of rects){
   const F=(r.eave-r.y-.25)/r.floors;
   for(const k of ['f','b','l','r']){
    if(r===doorRect&&!S2&&(k==='l'&&p.party[0]||k==='r'&&p.party[1])){const e=side(p,r,k);wallAt(g,e);if(g.lod<2||1)g.face(0,e.w,b.bottom,r.eave,0,o.side,o.sideKind);continue}
    const e=side(p,r,k),front=k==='f';
    for(const [a,c,from] of open(rects,r,k)){
     wallAt(g,{...e,a:[e.a[0]+e.u[0]*a,e.a[1]+e.u[1]*a]});
     const w=c-a,y0=from??b.bottom,holes=[],wins=[];let D=null,G=null;
     if(front&&!from&&!doorDone&&r===doorRect&&w>2.6){
      const dw=1,side_=left?.45+dw/2:w-.45-dw/2,near=M.inset?(left?M.inset+1+dw:w-M.inset-1-dw):null;
      let m=o.five&&w>7.4&&!M.inset?w/2:M.inset?near:o.off||joined?side_:w*(left?.34:.66);if(M.inset&&w<M.inset+3)m=side_;
      D=[m-dw/2,m+dw/2];holes.push([...D,r.y,r.y+2.54]);doorDone=1;
      if(M.inset&&w>=M.inset+3){const q=M.inset,u=left?.5:w-.5-q;G=[u,u+q]}
     }
     if(front&&!from&&r.gar&&!garDone&&w>3){const q=Math.min(w>5.6?4.9:2.7,w-.5);G=[(w-q)/2,(w+q)/2];if(r.level&&w>5.8&&q<w-2.6)G=left?[w-.5-q,w-.5]:[.5,.5+q]}
     if(G){garDone=1;holes.push([...G,low-.2,low+2.2])}
     const bay=front?o.five?2.15:2.5:k==='b'?3:3.5,n0=Math.max(w>1.5?1:0,Math.round((w-.5)/bay));
     for(let i=0;i<r.floors;i++){
      const y=r.y+i*F;if(from&&y<from-.4&&y+2.3>from)continue;if(from&&y+1<from)continue;
      const big=o.big&&front&&i===r.floors-1&&w>4.5&&!r.level,ww=big?2.3:Math.min(front?o.win[0]*1.02:.95,w-.5),wh=big?1.45:Math.min(o.win[1],F-1.05),t=y+(big?.65:.82);
      let list=[];
      if(front&&(D||G)&&i===0||front&&G&&r.level&&i===0){
       const blocks=[D&&[D[0]-.25,D[1]+.25],G&&[G[0]-.35,G[1]+.35]].filter(Boolean).sort((x,z)=>x[0]-z[0]);let at=.25;
       for(const q of [...blocks,[w-.25,w]]){const room=q[0]-at;if(room>1.3){const m=big&&room>2.7?1:Math.max(1,Math.round(room/bay));list.push(...run(at,q[0],m,Math.min(big&&room>2.7?2.3:ww,room-.3)))}at=Math.max(at,q[1])}
      }else if(big)list=run(.2,w-.2,Math.max(1,Math.round(w/4.6)),Math.min(ww,w/Math.max(1,Math.round(w/4.6))-.5));
      else if(n0&&ww>.45)list=run(.25,w-.25,n0,Math.min(ww,(w-.5)/n0-.3)).filter((_,q)=>front||hash2(q*31+i,b.seed+k.charCodeAt(0))>.22);
      if(porch&&front&&i===0)list=list.filter(v=>v[1]-v[0]>.5);
      for(const [q,s] of list)if(s-q>.4){holes.push([q,s,t,t+wh]);wins.push([q,s,t,t+wh,i])}
     }
     const kd=front?o.kind:o.sideKind,fc=front&&o.face?o.face:null,cut=(lo,hi)=>holes.map(h=>[h[0],h[1],Math.max(h[2],lo),Math.min(h[3],hi)]).filter(h=>h[3]>h[2]),
      skin=(lo,hi,c,kk)=>{if(hi-lo<.02)return;g.wall(0,w,lo,hi,g.lod>1?[]:cut(lo,hi),c,kk)};
     const foot=Math.min(r.y-.08,r.eave);let y=y0;
     if(!from&&g.lod<2){skin(y,foot,0xaaa498,o.kind===S.rubble?S.rubble:S.plain);y=foot}
     const mid=r.floors>1&&(o.lower||o.upper||fc)?r.y+F-.12:null;
     if(mid&&mid>y){skin(y,mid,fc?fc[0]:o.lower||o.wall,fc?fc[1]:o.lower?o.lowk:kd);y=mid;skin(y,r.eave,o.upper||o.wall,o.upper?o.upk:kd)}
     else skin(y,r.eave,fc?fc[0]:o.wall,fc?fc[1]:kd);
     for(const [i,[q,s,c0,c1,f]] of wins.entries())window_(g,q,s,c0,c1,{...o,plain:!front||g.lod&&k==='b',wall:o.wall,seed:hash2(i*13+f,b.seed+k.charCodeAt(0)),shutter:front&&s-q<1.3&&!r.level&&(wins.length<2||(w/n0)>s-q+1)?o.shutter:0});
     if(G){const y2=low+2.2,z=g.lod?.03:-.1;g.face(...G,y0,y2,z,o.wide?0xe9e4d6:[0xf0ece0,0xe4dcc8,0x8b9296,0xf0ece0][b.seed%4],S.siding);
      if(g.lod<2){g.box(G[0]-.1,G[1]+.1,y2,y2+.16,0,.06,o.trim,0,'b');g.box(G[0]-.1,G[0],y0,y2,0,.05,o.trim,0,'bu');g.box(G[1],G[1]+.1,y0,y2,0,.05,o.trim,0,'bu')}
      if(!g.lod){const m=G[1]-G[0]>4?8:4;for(let i=0;i<m;i++)g.face(lerp(...G,(i+.14)/m),lerp(...G,(i+.86)/m),y2-.5,y2-.2,z+.012,0x2c3a42,S.glass)}}
     if(D){door(g,D[0],D[1],r.y,o);
      if(porch)front_(g,b,ctx,p,porch,o,r.y,e,D[0]+a,left,Q);
      else{
       const m=(D[0]+D[1])/2,gy=ctx.y(...g.at(m,.9)),d=stoop(g,D[0]-.15,D[1]+.15,Math.min(gy,r.y-.05),r.y,{...o,steps:o.steps??0xb9b6ae});ctx.block(g.at(m,d/2),e,.8,d/2,Math.min(gy,r.y-.05),r.y);
       if(g.lod<2&&o.five&&shift>.25){const y=r.y+2.75;g.box(m-.95,m+.95,y,y+.22,0,1.15,o.trim);g.poly([[m-1.05,y+.22,1.25],[m+1.05,y+.22,1.25],[m,y+.85,1.25]],[0,0,1],o.trim);for(const s of [-1,1]){g.poly([[m+s*1.05,y+.22,0],[m,y+.85,0],[m,y+.85,1.25],[m+s*1.05,y+.22,1.25]],[s*.6,1,0],o.slate,S.slate);g.box(m+s*.82-.08,m+s*.82+.08,r.y-.05,y,.95,1.1,o.trim,0,'tu')}}
       if(!g.lod&&flower)planter(g,D[1]+.75,.35,gy,Q.f())
      }}
    }
   }
  }
  for(const r of rects){
   if(r.wing){
    // run the ridge back until it dies into the slope behind it; no gable where it joins
    const q={...r,hip:M.hip&&!r.beside&&r.floors===floors},m=S2?rects[0]:M;
    if(r.beside){if(r.x0>=m.x1-.1){q.shut=[2,0]}else if(r.x1<=m.x0+.1)q.shut=[0,2]}
    else{const into=r.eave<m.eave-.2?0:Math.min((m.d1-m.d0)/2,r.rise/Math.max(.2,slope)+o.over);if(r.d0>=m.d1-.2){q.d0-=into;q.shut=[2,0]}else if(r.d1<=m.d0+.2){q.d1+=into;q.shut=[0,2]}}
    roof(g,p,q,o)
   }else if(S2)roof(g,p,r===S2?{...r,shut:left?[0,2]:[2,0]}:r,o);
   else roof(g,p,r,o)
  }
  /* cross gables and dormers on the street slope */
  const eave=M.eave,top=M.eave+M.rise;put(g,p);
  if(M.ridge==='u'&&!S2&&name!=='split'){
   if(o.cross&&W>8&&!joined){const w=Math.min(5.4,W*.36),x=o.wide&&M.inset?(left?M.x0+.5+M.inset/2:M.x1-.5-M.inset/2):left?M.x0+w*.62:M.x1-w*.62,h=Math.min(M.rise-.15,w/2*o.pitch*1.05),into=h/Math.max(.2,slope)+o.over;
     roof(g,p,{x0:x-w/2,x1:x+w/2,d0:M.d1-into,d1:M.d1+.12,eave,rise:h,ridge:'d',shut:[2,0]},{...o,over:.25});put(g,p);}
   if(o.dormers&&g.lod<2&&M.rise>1.9){const n=o.dormers,s=o.over+(name==='cape'?.75:.95),y=eave+s*slope-.35,h=Math.min(1.25,top-y-.75);
    if(h>.7){const f=[...g.f],a=g.at(M.x0,M.d1+o.over-s);g.frame(a[0],a[1],...f.slice(2));const x=o.cross?(left?[W*.42,W]:[0,W*.58]):[0,W];
     for(const [q,c] of run(x[0]+.4,x[1]-.4,Math.min(n,Math.max(1,Math.floor((x[1]-x[0])/2.3))),1.25))dormer(g,q,c,y,y+h,{...o,accent:o.trim,shutter:0,ac:0},o.slate,hash2(q*9|0,b.seed));g.frame(...f)}}
  }
  if(g.lod<2){const m=(M.d0+M.d1)/2;if(M.ridge==='u'){const c=M.hip?Math.min(W*.36,Dp*.5):.75;chimney(g,p,left?M.x1-c:M.x0+c,m-.2,top-1.6,top+.75,o);if(o.stacks>1&&W>11)chimney(g,p,left?M.x0+c:M.x1-c,m-.2,top-1.6,top+.75,o)}else chimney(g,p,(M.x0+M.x1)/2+W*.22,m-Dp*.12,eave+.3,top+.6,o)}
 }
 /* a porch across the front, under its own low roof */
 function front_(g,b,ctx,p,q,o,fy,e,dx,left,Q){
  const f=[...g.f];put(g,p);const {x0,x1,d0,d1}=q,ry=fy+2.6,W=x1-x0,pc=o.pier===S.rubble?0x948e84:o.kind===S.siding?0x9a5a45:o.wall,pk=o.pier??S.brick,Y=fy-.05;
  g.box(x0,x1,Y-.12,Y,d0,d1,0x9a958b,0,'bu');g.box(x0+.05,x1-.05,b.bottom,Y-.12,d0,d1-.08,pc,pk,'btu');
  g.box(x0,x1,ry,ry+.3,d1-.25,d1,o.trim,0,g.lod>1?'bt':'');if(g.lod<2){g.poly([[x0,ry+.02,d0],[x1,ry+.02,d0],[x1,ry+.02,d1],[x0,ry+.02,d1]],[0,-1,0],0xb9d0cc);for(const x of [x0,x1])g.poly([[x,ry,d0],[x,ry+.3,d1],[x,ry,d1]],[x===x0?-1:1,0,0],o.trim)}
  const r=ry+.95,a=p.party[0]?x0:x0-.3,c=p.party[1]?x1:x1+.3;g.poly([[a,r,d0],[c,r,d0],[c,ry+.28,d1+.3],[a,ry+.28,d1+.3]],[0,d1-d0,.7],o.slate,S.slate);
  for(const [x,s] of [[x0,-1],[x1,1]])g.poly([[x,ry+.2,d0],[x,r,d0],[x,ry+.28,d1]],[s,0,0],o.trim);
  const s0=x0+dx-.2,s1=s0+1.4,mid=left?s1+.2:s0-.2,posts=[x0+.22,mid,x1-.22];if(W>8.5)posts.splice(left?2:1,0,left?(mid+x1)/2:(mid+x0)/2);
  for(const x of posts){if(g.lod<2)g.box(x-.2,x+.2,Y,Y+.85,d1-.45,d1-.05,pc,pk,'bu');g.box(x-.1,x+.1,g.lod>1?Y:Y+.85,ry,d1-.35,d1-.15,o.trim,0,'tu')}
  if(g.lod<2){const lo=left?s1+.4:x0+.42,hi=left?x1-.42:s0-.4;if(hi-lo>.5){if(b.seed%3){g.box(lo,hi,Y+.72,Y+.8,d1-.3,d1-.2,o.trim,0,'');if(!g.lod){const n=Math.round((hi-lo)/.2);for(let i=1;i<n;i++){const x=lerp(lo,hi,i/n);g.box(x-.02,x+.02,Y,Y+.72,d1-.27,d1-.23,o.trim,0,'btu')}}}else g.box(lo,hi,Y,Y+.7,d1-.36,d1-.12,pc,pk,'u')}
   if(!g.lod&&Q.chance(.5))chair(g,(lo+hi)/2,d0+1.1,Y,Q.pick([0x2f7d4f,0xc8453a,0x2f6bab]))}
  const at=g.at(0,d1),gy=ctx.y(...g.at((s0+s1)/2,d1+.8));g.frame(at[0],at[1],...g.f.slice(2));const d=stoop(g,s0+.16,s1-.16,Math.min(gy,Y-.05),Y,o);ctx.block(g.at((s0+s1)/2,d/2),e,.7,d/2,Math.min(gy,Y-.05),Y);g.frame(...f)
 }
 return {draw,STYLE,read}
})();
