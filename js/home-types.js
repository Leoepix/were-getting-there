/* More kinds of Philadelphia home, fitted to surveyed outlines like rowhomes.js.
   colonial, brownstone, italianate, worker, modern, porchrow, airlite, schist, cape */
'use strict';
const HomeTypes=(()=>{
 const S=FINISH,R=Rowhomes.parts,{window_,door,stoop,cornice,awning,flag,planter,chair,trash,bay,dormer,spread,common,roof,clutter,clip,dot,mix,BRICK,AWN,DOOR}=R;
 const dark=(c,k)=>new T3.Color(c).multiplyScalar(k),RAIL=0x1d1f21;
 /* R: shared by a run of neighbours, Q: this owner's own choices */
 const LOOK={
  colonial(R,Q,h){
   const wall=R.pick([0x9a5140,0x8c4838,0xa35d48,0x94503f]),trim=Q.pick([0xf1ede1,0xe9e2cf,0xf1ede1,0x3d4b44,0x55606a]);
   return {wall,trim,stone:0xe6e1d3,cornice:trim,accent:trim,lintel:R.pick(['flat','key','key']),grid:1,rise:.42,fh:2.95,win:[.9,1.6],every:.34,deep:.3,tall:.34,belt:R.chance(.6),
    shutter:Q.chance(.72)&&Q.pick([0x1f3a2e,0x22262b,0x6d1f22,0x27405e,0x3f5a48]),roof:h>7.4?'gable':'flat',slate:R.pick([0x4a4e52,0x5a4a42,0x43484c]),door:Q.pick([0x1f3a2e,0x7a1f24,0x22262b,0x27405e,0xb98a2c]),
    steps:0xe9e6de,rail:Q.chance(.55)?2:0,lamp:1,hood:1}},
  brownstone(R,Q,h){
   const stone=R.chance(.55),wall=stone?R.pick([0x9a7b67,0xa88b74,0x8d6f5e]):R.pick([0x935643,0x9f6450]),trim=R.pick([0x4a3a30,0xe9e2cf,0x3a4238,0x5b2b2b]);
   return {wall,kind:stone?S.stone:S.brick,side:0x8a4c3c,trim,stone:stone?0x866855:R.pick([0x7a5b49,0xd9d2c2]),cornice:trim,accent:trim===0xe9e2cf?0x8a6a55:0xb89a62,lintel:'hood',rise:1.14,fh:3.35,win:[1,2.05],every:.6,deep:.62,tall:.9,dent:1,
    roof:h>10.5&&R.chance(.45)?'mansard':'flat',slate:R.pick([0x4c545c,0x574448]),oriel:h>9&&R.chance(.35),door:Q.pick([0x4b2d1f,0x22262b,0x5c1f22,0x24402f]),steps:stone?0x9a7b67:0xcfc8b8,rail:2,lamp:1,lite:1}},
  italianate(R,Q,h){
   const wall=R.pick([...BRICK,0x8a4a3c]),trim=R.pick([0xe9e2cf,0x3f5a48,0x6e2f2b,0xcbbf9c,0x40566b]);
   return {wall:Q.chance(.1)?Q.pick([0xd9cfb8,0x9fb2bd,0xc58f7a]):wall,trim:0xeee8da,stone:R.pick([0xddd6c5,0x8d6f5b]),cornice:trim,accent:R.pick([trim,0xe9dfc4,0x7c2d33]),lintel:R.pick(['flat','flat','hood']),rise:h>8?.95:.6,fh:3.05,win:[.92,1.78],every:.56,deep:.55,tall:.82,dent:1,
    roof:'flat',door:Q.pick(DOOR),steps:0xe4e0d6,rail:Q.chance(.7)?1:0,lamp:Q.chance(.4),awn:Q.chance(.14)&&Q.pick(AWN)}},
  worker(R,Q,h){
   const v=Q.f(),brick=R.pick(BRICK);
   return {...(v<.42?{wall:brick}:v<.64?{wall:brick,upper:Q.pick([0xe9e6dc,0xb9c6c9,0xd9cda6,0xa9b59b,0xcbb9a6]),upk:S.siding}:v<.82?{wall:Q.pick([0xb7ab98,0xa8a09a,0xc0a68c]),kind:S.rubble}:{wall:Q.pick([0x93a9b4,0xd8c08f,0xb4694e,0x7f9a86,0xe4dcc7]),kind:S.plain}),
    side:brick,trim:0xf0ece2,stone:0xd6cfbf,cornice:R.pick([0xe9e4d6,0x4a5a50,0x6d3a32,0x54606a]),accent:0xd6cfbf,lintel:R.pick(['flat','soldier','none']),rise:.4,fh:2.75,win:[.84,1.45],every:.9,deep:.3,tall:.42,
    roof:'flat',door:Q.pick(DOOR),steps:Q.pick([0xb8b4aa,0xe4e0d6,0x9a6a48]),rail:Q.chance(.35)?1:0,awn:Q.chance(.22)&&Q.pick(AWN),lamp:Q.chance(.5),bits:1}},
  modern(R,Q,h){
   const c=Q.pick([[0x3e4347,0xa8703f],[0xb9bdbd,0x2f3437],[0xdedbd2,0x8b5a36],[0x5b6b74,0xd8d6cf],[0x2f3437,0xc7a45a]]);
   return {wall:c[0],kind:S.siding,lower:Q.pick([0x7d463b,0x55585a,0xa39a8c]),lowk:S.brick,side:0xb4b6b4,sideKind:S.plain,trim:0x22262a,stone:0x4a4d50,cornice:0x2f3437,accent:c[1],lintel:'none',rise:.36,fh:3.05,win:[1.5,1.9],plainTop:1,
    roof:'deck',box:c[1],garage:Q.chance(.5),door:Q.pick([0x22262a,0xc7561f,0xe0b22c,0x8b5a36,0x2c6f73]),steps:0x9b9c9a,lamp:1,lite:1}},
  porchrow(R,Q,h){
   const wall=R.pick([0x8f4e3e,0xa06a4e,0x9c5a45,0x7d463b,0xb08d68]),trim=Q.pick([0xf0ece0,0xe6dcc3,0x3f5a48,0xf0ece0,0x5a3030,0x4c6478]);
   return {wall,trim,stone:0xd6cdb9,cornice:trim,accent:Q.pick([trim,0x3f5a48,0x7c2d33,0xd8b25a]),lintel:R.pick(['soldier','flat']),rise:.8,fh:2.85,win:[.92,1.55],every:.5,deep:.42,tall:.5,porch:2.15,pier:R.pick([S.rubble,S.brick]),bow:R.chance(.72),pent:R.chance(.6)&&R.pick([0x6b7a63,0x8d4a38,0x4f5a62]),
    roof:'flat',door:Q.pick(DOOR),steps:0xb5b1a7,rail:Q.chance(.5)?2:0,awn:Q.chance(.24)&&Q.pick(AWN),lamp:1,lite:Q.chance(.5)}},
  airlite(R,Q,h){
   const wall=R.pick([0xa25f49,0x9a5644,0xb0715a,0xb89672]),trim=0xf1ede1;
   return {wall,lower:Q.chance(.4)&&Q.pick([0xb7ab98,0xc2b8a4,0x9a948a]),lowk:S.rubble,trim,stone:0xd9d3c5,cornice:0xd4cfc2,accent:0xb9b4a8,lintel:'soldier',rise:1.05,fh:2.7,win:[1.2,1.4],plainTop:1,peak:R.chance(.42),pic:1,
    roof:'flat',door:Q.pick([0xf0ece0,0x7a1f24,0x1f3d2b,0x27466b,0x4b2d1f]),steps:0xb9b6ae,rail:2,railCol:Q.pick([0xf0eee6,RAIL]),awn:Q.chance(.55)&&Q.pick(AWN),hood:1,lamp:1,lite:Q.chance(.5)}},
  walkup(R,Q,h){
   const wall=R.pick([0x9a5644,0x8a4c3d,0xb08a68,0xa8674f,0xc0ad8c,0x7d463b]),trim=Q.pick([0xe9e4d6,0x3f4a44,0x2f3437,0xe9e4d6]);
   return {wall,trim,stone:0xd9d0bd,lower:Q.chance(.55)&&0xc9c0ad,lowk:S.stone,cornice:Q.pick([0xd9d0bd,0x4a5a50,0xe0d8c6]),accent:0xcfc5b0,lintel:R.pick(['flat','key','soldier']),grid:Q.chance(.4),rise:.55,fh:3.15,win:[1.15,1.75],every:.8,deep:.55,tall:.95,dent:1,belt:Q.chance(.4),oriel:h<17&&Q.chance(.3),
    roof:'flat',door:Q.pick([0x22262b,0x5c1f22,0x24402f,0x4b2d1f]),steps:0xc4bfb3,rail:2,lamp:1,lite:1,hood:1}},
  schist(R,Q,h){
   const trim=Q.pick([0xf1ede1,0xe6dcc3,0x3f5a48,0x5a3030]);
   return {wall:R.pick([0x8f8a82,0x9a9184,0x858481]),kind:S.rubble,side:0x8f8a82,sideKind:S.rubble,trim,stone:0xd6cfbf,cornice:trim,accent:Q.pick([0x3f5a48,0x7c2d33,0x33475c,trim]),lintel:'flat',grid:1,rise:.7,fh:2.95,win:[.98,1.6],every:1.2,deep:.4,tall:.3,porch:h>7&&Q.chance(.65)&&2.2,pier:S.rubble,
    roof:h>6.5?'gable':'flat',slate:R.pick([0x4c545c,0x55604f,0x5c4a47]),gablet:Q.chance(.5),shutter:Q.chance(.55)&&Q.pick([0x1f3a2e,0x22262b,0x6d1f22,0x27405e]),door:Q.pick(DOOR),steps:0xa7a298,rail:0,lamp:1,lite:Q.chance(.4)}},
  cape(R,Q,h){
   const sid=Q.chance(.6);
   return {wall:sid?Q.pick([0xe9e6dc,0xb9c6c9,0xd9cda6,0xa9b59b,0xc9b7a4]):R.pick(BRICK),kind:sid?S.siding:S.brick,side:undefined,lower:sid&&Q.chance(.5)&&0x9a5644,lowk:S.brick,trim:0xf4f1ea,stone:0xd9d3c5,cornice:0xf4f1ea,accent:0xd9d3c5,lintel:'none',grid:Q.chance(.5),rise:.5,fh:2.7,win:[1.1,1.35],every:2,deep:.3,tall:.22,
    roof:h>5?'gable':'flat',slate:Q.pick([0x55585a,0x6a5a4c,0x4a5148]),gablet:Q.chance(.4),shutter:Q.chance(.6)&&Q.pick([0x1f3a2e,0x22262b,0x6d1f22,0x27405e]),pic:1,door:Q.pick(DOOR),steps:0xb9b6ae,rail:Q.chance(.4)?2:0,awn:Q.chance(.2)&&Q.pick(AWN),hood:1,lamp:1}}
 };
 function build(g,b,ctx,kind){
  const E0=Rowhomes.edges(b.rings[0],b.fronts,ctx.streets),wide=E0.filter(e=>e.street&&e.w>2.2);
  if(!wide.length)return Rowhomes.shed(g,b,E0);
  let main=wide[0];for(const e of wide)if(e.w<main.w*.7&&e.w>3.2||Math.abs(e.w-main.w)<main.w*.3&&e.street<main.street-.5)main=e;
  const corner=wide.some(e=>Math.abs(dot(e.n,main.n))<.4&&e.w>5);
  if(corner&&/shop|mixed/.test(b.use)&&b.h<12)return Rowhomes.south(g,b,ctx);
  const pos=mix(main.a,main.b,.5),along=pos[0]*main.u[0]+pos[1]*main.u[1];
  const run=Math.floor(Math.abs(along)/24)*131+Math.round(Math.atan2(main.n[1],main.n[0])*3+9)*17+Math.floor(Math.abs(pos[0]*main.n[0]+pos[1]*main.n[1])/14);
  const Q=new RNG(b.seed+11),R_=new RNG(run+7);
  const o=Object.assign({kind:S.brick,sideKind:S.brick,railCol:RAIL,seed:Q.f()},LOOK[kind](R_,Q,b.h));
  o.side??=o.wall;if(kind==='cape')o.sideKind=o.kind;o.brick2=dark(o.wall,.72);o.door2=dark(o.door,1.35);
  /* a porch takes its depth out of the surveyed outline */
  let E=E0,F=main,line;const n=main.n,ext=Math.max(...E0.map(e=>-(e.a[0]-main.a[0])*n[0]-(e.a[1]-main.a[1])*n[1]));
  if(o.porch&&ext>o.porch+6&&main.w>3.4){
   line=[main.a[0]-n[0]*o.porch,main.a[1]-n[1]*o.porch];
   E=clip(E0,line,n);F=E.filter(e=>e.front).sort((a,c)=>c.w-a.w)[0];if(!F){E=E0;F=main;o.porch=0}
  }else o.porch=0;
  const low=Math.max(ctx.y(...F.a),ctx.y(...F.b))+.02,rise=Math.min(o.rise,b.h*.14),floor0=low+rise,w=F.w;
  const attic=o.roof==='gable'?Math.min(3.1,b.h*.32):o.roof==='mansard'?2.8:0,eave=b.top-attic;
  const floors=Math.max(1,Math.round((eave-floor0-.35)/o.fh)),fh=(eave-floor0-(o.plainTop?.3:.5))/floors;
  const house={top:eave,bottom:b.bottom,floor0,floors,fh,seed:b.seed,depth:Math.min(ext,14)};
  const left=hash2(run,9)<.5,twin=b.party===1;
  const dw=o.hood?1:.96;
  const facade=(e,isMain)=>{
   put(g,e);e.done=1;
   const W=e.w,face=dot(e.n,n)>.8,narrow=W<2.2,holes=[],wins=[];let D=null,gar=null;
   const bow=isMain&&(o.bow||o.oriel)&&floors>1&&W>3.7&&b.party<3;let B0=null;
   if(isMain){
    const m=o.garage&&W>4.4?W-.3-dw:left?.32:W-.32-dw;D=[m,m+dw];holes.push([...D,floor0,floor0+2.54]);
    if(o.garage&&W>4.4){gar=[.3,Math.min(2.8,W-dw-.7)];holes.push([...gar,low-.1,low+2.2])}
    if(bow){const q=Math.min(2.5,W*.56);B0=D[0]<W/2?[W-.25-q,W-.25]:[.25,.25+q]}
   }
   for(let k=0;k<floors;k++){
    const wh=Math.min(k===0&&o.pic?1.5:o.win[1],fh-1.05),y0=floor0+k*fh+(o.box?.55:.78),y1=y0+wh;let list=[];
    if(narrow){if(W>.7)list=[[W*.16,W*.84]]}
    else if(k===0&&isMain){
     if(gar)continue;
     const [a,c]=D[0]<W/2?[D[1]+.2,W-.14]:[.14,D[0]-.2],room=c-a;
     list=o.pic&&room>2?spread(a,c,1,Math.min(2.1,room-.4)):room>3?spread(a,c,Math.max(2,Math.min(15,Math.round(room/(o.win[0]+.95)))),o.win[0]):room>1.2?spread(a,c,1,Math.min(room-.2,room>2.1&&!o.shutter?1.5:o.win[0])):[]
    }else if(bow&&k===1){const [a,c]=D[0]<W/2?[.15,B0[0]-.1]:[B0[1]+.1,W-.15];if(c-a>1.2)list=spread(a,c,1,Math.min(o.win[0],c-a-.2))}
    else list=spread(.14,W-.14,Math.max(1,face?Math.min(Math.round((W-.2)/(o.win[0]+.85)),kind==='walkup'?16:7):Math.round(W/3.2)),Math.min(o.win[0],W-.5)).filter((_,i)=>face||hash2(i+k*5,b.seed)>.2);
    for(const [a,c] of list){holes.push([a,c,y0,y1]);wins.push([a,c,y0,y1,k])}
   }
   const split=(o.lower||o.upper)&&floors>1?floor0+fh-.1:null,skin=(lo,hi,c,k)=>g.wall(0,W,lo,hi,holes.map(h=>[h[0],h[1],Math.max(h[2],lo),Math.min(h[3],hi)]).filter(h=>h[3]>h[2]),c,k);
   if(split){skin(b.bottom,split,o.lower||o.wall,o.lower?o.lowk:o.kind);skin(split,eave,o.upper||o.wall,o.upper?o.upk:o.kind);g.box(0,W,split-.05,split+.08,0,.05,o.stone,0,'blr')}
   else skin(b.bottom,eave,o.wall,o.kind);
   for(const [i,[a,c,p,q,k]] of wins.entries()){
    const s=hash2(i*13+k,b.seed);
    window_(g,a,c,p,q,{...o,plain:narrow,seed:s,ac:!o.box&&k>0&&s>.88,shutter:c-a<1.15&&(c-a+.86)*(wins.length/floors)<W-(k?0:1)?o.shutter:0});
    if(k===0&&isMain&&o.awn&&!o.porch)awning(g,a-.12,c+.12,q+.32,o.awn,.7,.4)
   }
   if(!isMain)return trim(W,face);
   door(g,D[0],D[1],floor0,o);
   if(gar){const y=low+2.2;g.lod?g.face(...gar,low-.1,y,0,o.accent,S.siding):(g.box(gar[0],gar[1],low-.1,y,-.13,-.1,o.accent,S.siding),g.box(gar[0]-.08,gar[1]+.08,y,y+.12,0,.05,o.trim));if(!g.lod)for(let i=0;i<4;i++)g.face(lerp(...gar,(i+.12)/4),lerp(...gar,(i+.88)/4),y-.55,y-.2,-.09,0x2c3a42,S.glass)}
   if(o.hood&&!g.lod&&!o.porch){const m=(D[0]+D[1])/2,y=floor0+2.72;
    if(kind==='colonial'){g.poly([[D[0]-.25,y,.2],[D[1]+.25,y,.2],[m,y+.42,.2]],[0,0,1],o.trim);for(const s of [-1,1])g.poly([[m+s*(dw/2+.3),y,0],[m,y+.48,0],[m,y+.48,.26],[m+s*(dw/2+.3),y,.26]],[s*.4,1,0],o.trim)}
    else if(!o.awn){g.box(D[0]-.3,D[1]+.3,y,y+.12,0,.95,o.trim,0,'');for(const u of [D[0]-.22,D[1]+.22])g.bar([u,y,.85],[u,y+.6,0],.02,o.railCol)}}
   if(o.awn&&!o.porch)awning(g,D[0]-.2,D[1]+.2,floor0+2.95,o.awn,.85,.4);
   if(!o.porch){
    const y=ctx.y(...g.at((D[0]+D[1])/2,.8)),d=stoop(g,D[0],D[1],y,floor0,o);
    ctx.block(g.at((D[0]+D[1])/2,d/2),e,dw/2+.16,d/2,y,floor0);
    if(o.kind===S.brick&&!split)g.lod<2&&g.box(0,W,b.bottom,floor0-.1,0,.04,o.stone,S.stone,'blr');
    if(!g.lod&&W>3.4){const u=D[0]<W/2?D[1]+.65:D[0]-.65,far=D[0]<W/2?W-.45:.45,gy=ctx.y(...g.at(u,.4));
     if(Q.chance(.36)&&!gar)planter(g,u,.32,gy,Q.f());if(Q.chance(.2))trash(g,far,.36,gy,Q.pick([0x2f6bab,0x3d4144,0x6f7376]));if(Q.chance(.07))chair(g,(u+far)/2,.75,gy,0x2f7d4f);
     if(Q.chance(.1))flag(g,D[0]<W/2?D[1]+.28:D[0]-.28,floor0+2.75,Q.pick([[0x0c4c54,0xb9c0c4],[0xc22a35,0xf4f1e8,0x25478f],[0xd9423a,0xf0913a,0xf5d547,0x3f9a57,0x3a62b0,0x6f3f8f],[0x3a7d44,0xf4f1e8,0xd98b2b]]))}
   }
   if(bow)bay(g,e,...B0,o.oriel?.75:.55,o.oriel?.5:.4,floor0+fh-.02,o.oriel||floors===2?eave-(o.oriel?.7:.25):floor0+2*fh,Array.from({length:o.oriel?floors-1:1},(_,i)=>floor0+(i+1)*fh-.05),{...o,accent:o.accent},b.seed);
   if(o.box&&floors>1&&W>3.6){const p=W*.3,q=W-.35,y0=floor0+fh-.1,y1=eave-.5;
    g.box(p,q,y0,y1,0,.62,o.box,S.siding,'bf');const at=g.at(0,.62),f=[...g.f],hs=[];for(let k=1;k<floors;k++)hs.push([p+.35,q-.35,floor0+k*fh+.4,Math.min(floor0+k*fh+2.45,y1-.25)]);
    g.frame(at[0],at[1],...f.slice(2));g.wall(p,q,y0,y1,hs,o.box,S.siding);hs.forEach((h,i)=>window_(g,...h,{...o,plain:1,wall:o.box,seed:hash2(i,b.seed)}));g.frame(...f)}
   if(o.belt)for(let k=1;k<floors;k++)g.lod<2&&g.box(0,W,floor0+k*fh+.1,floor0+k*fh+.24,0,.05,o.stone,0,'blr');
   if(o.porch)porch(e,D);
   trim(W,face)
  };
  const trim=(W,face)=>{
   if(o.plainTop){g.box(0,W,eave-.12,eave+.14,-.12,.08,o.cornice,0,g.lod>1?'blru':'b');
    if(o.peak&&W>3.5){const m=W/2,r=Math.min(1.7,W*.36);g.poly([[m-r,eave,.02],[m+r,eave,.02],[m,eave+r*.95,.02]],[0,0,1],o.wall,o.kind);g.poly([[m-r,eave,-.15],[m+r,eave,-.15],[m,eave+r*.95,-.15]],[0,0,-1],o.side,S.brick);
     for(const s of [-1,1])g.poly([[m+s*r,eave,-.15],[m,eave+r*.95,-.15],[m,eave+r*.95,.1],[m+s*r,eave,.1]],[s*.95,1,0],o.cornice)}
    return}
   if(o.pent&&face){const y=eave-.75;g.poly([[0,y,.55],[W,y,.55],[W,eave+.2,0],[0,eave+.2,0]],[0,.55,.95],o.pent,S.slate);g.poly([[0,y,0],[W,y,0],[W,y,.55],[0,y,.55]],[0,-1,0],o.trim);g.lod<2&&g.box(0,W,y-.1,y+.04,.45,.58,o.trim);return}
   cornice(g,0,W,eave+.1,{...o,tall:Math.min(o.tall,.9)})
  };
  /* low stone piers, a shared roof line and one flight of steps */
  const porch=(e,D)=>{
   const W=e.w,p=o.porch,py=floor0-.05,ry=floor0+2.72,pc=o.pier===S.rubble?0x948e84:o.wall,s0=D[0]-.12,s1=D[1]+.12;
   g.box(0,W,py-.12,py,0,p,0x9a958b,0,'b');g.box(.02,W-.02,b.bottom,py-.12,0,p-.08,pc,o.pier,'bt');
   if(g.lod<2)g.poly([[0,ry,0],[W,ry,0],[W,ry,p-.05],[0,ry,p-.05]],[0,-1,0],0xb9d0cc);
   g.box(0,W,ry-.02,ry+.36,p-.3,p,o.trim,0,g.lod>1?'bt':'');
   g.poly([[0,ry+.75,0],[W,ry+.75,0],[W,ry+.36,p+.16],[0,ry+.36,p+.16]],[0,p,.4],o.pent||0x55595c,S.slate);
   for(const [u,s] of [[0,-1],[W,1]])g.poly([[u,ry+.36,0],[u,ry+.75,0],[u,ry+.36,p+.1]],[s,0,0],o.trim);
   const posts=D[0]<W/2?[.17,Math.min(s1+.2,W-.17),W-.17]:[.17,Math.max(s0-.2,.17),W-.17];
   for(const u of posts){g.box(u-.17,u+.17,py,py+.9,p-.4,p-.04,pc,o.pier,'bu');if(g.lod<2)g.box(u-.21,u+.21,py+.9,py+.98,p-.44,p,o.stone);g.box(u-.1,u+.1,py+.9,ry,p-.32,p-.12,o.trim,0,'tu')}
   const [a,c]=D[0]<W/2?[posts[1]+.17,W-.34]:[.34,posts[1]-.17];
   if(c-a>.4){if(b.seed%3){if(!g.lod){g.box(a,c,py+.76,py+.83,p-.26,p-.16,o.trim,0,'');const n=Math.round((c-a)/.18);for(let i=1;i<n;i++){const u=lerp(a,c,i/n);g.box(u-.02,u+.02,py,py+.76,p-.23,p-.19,o.trim,0,'btu')}}}else g.box(a,c,py,py+.72,p-.32,p-.1,pc,o.pier,'u')}
   ctx.porch(line,n,E.filter(q=>q.front),e,[0,W],p,py,[...posts.map(u=>[u-.17,u+.17,.98,p-.22]),...c-a>.4?[[a,c,b.seed%3?.83:.72,p-.21]]:[]]);
   if(o.awn)awning(g,.05,W-.05,ry+.3,o.awn,p+.75,.55);
   const f=[...g.f],at=g.at(0,p),gy=ctx.y(...g.at((s0+s1)/2,p+.8));g.frame(at[0],at[1],...f.slice(2));
   const sd=stoop(g,s0+.16,s1-.16,gy,py,o);ctx.block(g.at((s0+s1)/2,sd/2),e,(s1-s0)/2,sd/2,gy,py);g.frame(...f);
   if(Q.chance(.5))chair(g,(a+c)/2,1,py,Q.pick([0x2f7d4f,0xc8453a,0x2f6bab]))
  };
  for(const e of E)if(e.front&&e!==F&&!e.done){put(g,e);e.done=1;g.wall(0,e.w,b.bottom,eave,[],o.wall,o.kind)}
  for(const e of E)if(!e.done&&(e===F||e.street&&(e.w>=2.2||e.w>.5&&dot(e.n,n)>.3)))facade(e,e===F);
  common(g,E,house,o);
  roof(g,E.map(e=>e.a),eave-(attic?0:.22),[0x9a9c9b,0x55585a,0xc6c8c6,0x6d6a65][b.seed%4]);
  put(g,F);
  if(o.roof==='mansard'){const d=1;g.poly([[0,eave,0],[w,eave,0],[w,b.top,-d],[0,b.top,-d]],[0,d,attic],o.slate,S.slate);
   for(const u of [0,w])g.poly([[u,eave,0],[u,b.top,-d],[u,b.top,-9],[u,eave,-9]],[u?1:-1,0,0],o.side,S.brick);g.poly([[0,b.top,-d],[w,b.top,-d],[w,b.top,-9],[0,b.top,-9]],[0,1,0],0x5b5e60);g.poly([[0,eave,-9],[w,eave,-9],[w,b.top,-9],[0,b.top,-9]],[0,0,-1],o.side,S.brick);
   if(g.lod<2){g.box(0,w,b.top-.06,b.top+.12,-d-.1,-d+.14,o.trim);for(const c of w>4.4?[w*.27,w*.75]:[w/2])dormer(g,c-.6,c+.6,eave+.4,b.top-.42,{...o,shutter:0,ac:0},o.slate,hash2(c*9,b.seed))}
  }else if(o.roof==='gable'){
   /* main block only: stop at the notch where the rear wing begins */
   let D=Math.min(ext-o.porch,10.5);for(const e of E){const d=-(e.a[0]-F.a[0])*n[0]-(e.a[1]-F.a[1])*n[1];if(d>4.4&&d<D)D=d}
   const h=attic,r=-D/2,x=b.party<2?.25:0;
   g.poly([[-x,eave-.02,.28],[w+x,eave-.02,.28],[w+x,eave+h,r],[-x,eave+h,r]],[0,D/2,h],o.slate,S.slate);g.poly([[-x,eave-.02,-D-.2],[w+x,eave-.02,-D-.2],[w+x,eave+h,r],[-x,eave+h,r]],[0,D/2,-h],o.slate,S.slate);
   for(const u of [0,w])g.poly([[u,eave,.05],[u,eave+h-.08,r],[u,eave,-D]],[u?1:-1,0,0],o.side,o.sideKind);
   if(o.gablet&&w>5){const m=w*(left?.32:.68),q=1.5,y=eave,pk=eave+2.05;g.poly([[m-q,y,.3],[m+q,y,.3],[m,pk,.3]],[0,0,1],o.trim,S.siding);const dd=-r*(2.05/h)-.3;for(const s of [-1,1])g.poly([[m+s*(q+.15),y-.1,.42],[m,pk+.1,.42],[m,pk+.1,-dd],[m+s*(q+.15),y-.1,.1]],[s*2.05,q,0],o.slate,S.slate);if(!g.lod)g.box(m-.3,m+.3,y+.35,y+1.1,.3,.34,0x26343e,S.glass)}
   else if(kind==='colonial'&&h>1.9&&g.lod<2){const f=[...g.f],at=g.at(0,-.95);g.frame(at[0],at[1],...f.slice(2));for(const c of w>5.6?[w*.28,w*.72]:[w/2])dormer(g,c-.52,c+.52,eave+.75,eave+h-.28,{...o,accent:o.trim,shutter:0},o.slate,hash2(c*9,b.seed));g.frame(...f)}
   if(g.lod<2){const u=left?.4:w-.4;g.box(u-.35,u+.35,eave,eave+h+.75,r-.45,r+.45,o.kind===S.rubble?0x8a4a3c:o.wall,o.kind===S.rubble||o.kind===S.siding?S.brick:o.kind,'u');g.box(u-.4,u+.4,eave+h+.75,eave+h+.86,r-.5,r+.5,0xb9b2a4,0,'')}
  }else{
   clutter(g,F,house,o,Q);
   if(o.roof==='deck'&&g.lod<2){const y=eave-.1,a=.3,c=w-.3,d0=-Math.min(ext-1,8);g.box(a,c,y,y+.12,d0,-1.2,0x9a7650,0,'');g.box(a+.1,Math.min(a+2.3,c),y,y+2.35,d0,d0+2.4,o.wall,S.siding,'u');
    if(!g.lod){for(const [p,q] of [[[a,-1.2],[c,-1.2]],[[a,-1.2],[a,d0]],[[c,-1.2],[c,d0]]]){for(const k of [.5,1])g.bar([p[0],y+k,p[1]],[q[0],y+k,q[1]],.02,0x22262a);const l=Math.hypot(q[0]-p[0],q[1]-p[1]),m=Math.ceil(l/1.4);for(let i=0;i<=m;i++)g.bar([lerp(p[0],q[0],i/m),y,lerp(p[1],q[1],i/m)],[lerp(p[0],q[0],i/m),y+1,lerp(p[1],q[1],i/m)],.025,0x22262a)}planter(g,c-.5,-1.7,y+.1,Q.f())}}
  }
 }
 const put=Rowhomes.put;
 /* ---------- which kind belongs where ----------
    [name, x0, x1, z0, z1, [kind, share]...], first match wins. Bounds are metres from City Hall. */
 const AREAS=[
  ['Society Hill, Old City',480,1950,-450,1130,['colonial',.8],['italianate',.12],['modern',.08]],
  ['Washington Square West',60,480,150,1130,['colonial',.6],['brownstone',.25],['italianate',.15]],
  ['Rittenhouse, Fitler Square',-1750,60,120,1000,['brownstone',.5],['colonial',.3],['italianate',.14],['modern',.06]],
  ['Logan Square',-1500,480,-700,120,['brownstone',.5],['colonial',.3],['italianate',.2]],
  ['Queen Village, Pennsport',480,2100,1130,3300,['south',.45],['colonial',.35],['worker',.12],['modern',.08]],
  ['Graduate Hospital, Point Breeze',-2300,-120,1000,2750,['south',.52],['italianate',.22],['modern',.26]],
  ['South Philadelphia',-2300,2100,1000,3750,['south',.92],['modern',.08]],
  ['Girard Estate, Packer Park',-3200,2300,3750,7000,['airlite',.45],['porchrow',.3],['south',.25]],
  ['Fairmount, Spring Garden',-1900,250,-2250,-700,['brownstone',.4],['italianate',.36],['south',.14],['modern',.1]],
  ['Brewerytown, Francisville, Poplar',-2300,1000,-3400,-700,['italianate',.5],['modern',.27],['worker',.23]],
  ['Northern Liberties, Fishtown',1000,3300,-3500,-700,['worker',.56],['modern',.28],['italianate',.16]],
  ['Kensington, Port Richmond',1000,6200,-5900,-1000,['worker',.76],['porchrow',.14],['modern',.1]],
  ['North Philadelphia',-3300,1000,-6500,-3400,['italianate',.5],['porchrow',.32],['worker',.18]],
  ['Spruce Hill, Cedar Park',-6000,-2300,-450,1500,['west',.62],['porchrow',.28],['italianate',.1]],
  ['West Philadelphia',-9500,-2300,-4500,3000,['porchrow',.76],['west',.14],['airlite',.1]],
  ['Southwest Philadelphia',-9500,-2300,3000,9500,['airlite',.5],['porchrow',.5]],
  ['Manayunk, Roxborough',-9500,-3300,-12500,-4500,['worker',.45],['schist',.35],['airlite',.2]],
  ['Germantown, Mount Airy, Chestnut Hill',-6500,300,-16500,-6500,['schist',.62],['porchrow',.28],['west',.1]],
  ['Olney, Logan, Oak Lane',-300,4200,-14000,-5900,['porchrow',.7],['airlite',.3]],
  ['Northeast',4200,30000,-30000,-1000,['airlite',.72],['cape',.28]]];
 function pick(b){
  const A=AREAS.find(a=>b.cx>=a[1]&&b.cx<a[2]&&b.cz>=a[3]&&b.cz<a[4]);
  /* neighbours on the same stretch agree; new infill is one lot at a time */
  let v=hash2(Math.floor(b.cx/52)*31+Math.floor(b.cz/52),77),kind=b.party?'airlite':'cape';
  if(hash2(b.seed,41)<.13)v=hash2(b.seed,43);
  if(A){const l=A.slice(5),m=l.find(k=>k[0]==='modern'),r=l.filter(k=>k!==m),t=r.reduce((a,k)=>a+k[1],0);
   if(m&&hash2(b.seed,47)<m[1])kind='modern';else{v*=t;kind=r[r.length-1][0];for(const [k,q] of r){if(v<q){kind=k;break}v-=q}}}
  /* a house standing alone is never drawn as half of a row */
  if(!b.party&&/west|porchrow|airlite|italianate|worker|south/.test(kind)&&b.area>75&&b.cz<-3000)kind=b.cx>4200?'cape':'schist';
  if(kind==='west'&&b.h<8.4)kind='porchrow';if(kind==='brownstone'&&b.h<8.2)kind='italianate';if(kind==='airlite'&&b.h>9.4)kind='italianate';if(kind==='modern'&&b.h<7.4)kind='worker';
  return kind
 }
 function draw(g,b,ctx,kind=pick(b)){
  /* past the city line the record names the look: '~ranch' (raw/rebuild/suburb/buildings.py) */
  if(b.zone?.[0]==='~'){kind=b.zone.slice(1);if(SuburbHomes.STYLE[kind])return SuburbHomes.draw(g,b,ctx,kind)}
  if(b.claim.walkup)kind='walkup';
  if(b.h<4.5)return Rowhomes.shed(g,b,Rowhomes.edges(b.rings[0],b.fronts,ctx.streets));
  return kind==='south'||kind==='west'?Rowhomes[kind](g,b,ctx):build(g,b,ctx,kind)
 }
 return {draw,pick,AREAS,LOOK}
})();
