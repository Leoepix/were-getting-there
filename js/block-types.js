/* Everything that is not a home or a landmark: shops, offices, towers, mills,
   warehouses, schools, apartment blocks and sheds, fitted to surveyed outlines.
   Bays and floors keep human size; a bigger outline gets more of them. */
'use strict';
const BlockTypes=(()=>{
 const S=FINISH,put=Rowhomes.put,{window_,cornice,awning,bay,common,roof,clutter,flag,dot,mix,BRICK,AWN,DOOR}=Rowhomes.parts;
 const dark=(c,k)=>new T3.Color(c).multiplyScalar(k),STONE=[0xd2c8b2,0xc4b8a0,0xddd5c4,0xb9b0a0],OLD=[...BRICK,0x7d463b,0x94503f];
 const central=(x,z)=>x>-2700&&x<1950&&z>-1000&&z<1250;

 /* What the city's records say an outline is (map/uses.bin): a model, 'home' for the
    rowhome code, or nothing when the records are silent. */
 function byRecord(b){
  const {kind:k,h,area,back,use}=b;if(!k)return;
  const small=area<320&&h<15.5&&h>4.5,tall=h>=40;
  if(area<60&&h>=20)return 'shaft';
  if(/^(row|twin|house|flats)$/.test(k))return 'home';
  if(k==='shed')return h<6.5?'shed':'rear';
  if(back){
   if(area<60||h<4.5&&area<200)return 'shed';
   if(/^(warehouse|factory|storage|loft|auto|bigbox|strip|supermarket)$/.test(k))return 'warehouse';
   if(!tall)return area<300?'rear':/^(school|college|church|hospital|civic|culture|library|hall|rec)$/.test(k)?'school':h<7?'strip':'office'
  }
  if(tall)return 'tower';
  if(k==='highrise')return 'flats';
  if(k==='store'||k==='bar')return h<16&&area<1100?h<6.6&&area>420?'strip':'storefront':h<9?'strip':area>3500&&h<15?'strip':use==='mixed'?'flats':'office';
  if(k==='strip'||k==='supermarket'||k==='bigbox')return h<13?area<300&&h>6.6?'storefront':'strip':'office';
  if(k==='office')return small?'home':area>15000&&h<12?'warehouse':'office';
  if(k==='medical')return small?'storefront':area>2500&&h>9?'hospital':'office';
  if(k==='warehouse')return h>10.5&&area>400?'mill':'warehouse';
  if(k==='factory'||k==='loft')return h>9.5?'mill':'warehouse';
  if(k==='storage')return h<14?'storage':'mill';
  if(k==='school')return 'school';
  if(k==='college')return h<16||area<500?'school':'office';
  if(k==='hall')return area>330?'culture':'storefront';
  if(k==='civic')return h>24?'office':area>2600?'school':'culture';
  if(k==='library'||k==='culture')return h>26?'office':'culture';
  if(k==='transit')return area>6000&&h>12?'culture':area>700?'warehouse':'transit';
  if(k==='gas')return area>450||h>8?'strip':'gas';
  if(k==='auto')return area>2200||h>9?'warehouse':'auto';
  if(k==='bank'&&h>=34||k==='station'&&h>=20)return 'office';
  if(k==='food'&&(h>=16||area>1100))return h<9?'strip':'office';
  return k            /* church, bank, food, hotel, parking, station, hospital, rec */
 }
 /* ---------- when the records are silent: judged from size, zoning and place ---------- */
 function pick(b){
  const {h,area,use,zone=''}=b,street=b.ring.some((p,i)=>{const q=b.ring[(i+1)%b.ring.length];return Math.abs(b.fronts[i])===2&&Math.hypot(q[0]-p[0],q[1]-p[1])>2.2});
  if(area<60&&h>=20)return 'shaft';
  if(h>=40)return 'tower';
  if(area<60||h<4.5&&area<310&&!/shop|mixed|office/.test(use))return 'shed';
  const work=/industrial/.test(use)||/^I/.test(zone)&&use==='unknown';
  if(work)return h>9.5&&area>400&&b.fid%3?'mill':'warehouse';
  if(use==='civic')return area<200&&h<7?'rear':'school';
  if(/shop|mixed|office/.test(use)&&street){
   if(h<6.6&&(area>420||h<5))return 'strip';
   if(h<16&&area<(use==='office'?420:1100))return 'storefront';
   if(use==='shop'&&h<9)return 'strip'
  }
  if(use==='office'||use==='shop')return 'office';
  if(/apartment|mixed/.test(use))return area<250&&h<12?'rear':'flats';
  if(use==='house')return area>260&&h>7?'flats':'rear';
  /* no recorded use: judged from size and place */
  if(area<420&&h<16)return street&&/^CMX/.test(zone)?'storefront':'rear';
  const v=hash2(b.fid%65521,31);
  if(central(b.cx,b.cz))return h<7&&area>420?'strip':h<16&&v<.3?'school':area>380?v<.72?'office':'flats':'rear';
  if(h<8)return area>3500?v<.8?'warehouse':'school':street&&v<.42?'strip':v<.75?'warehouse':'school';
  if(h<16)return area>4000?v<.45?'warehouse':'school':v<.3?'school':v<.42?'mill':v<.5?'office':'flats';
  return v<.22?'mill':v<.4?'office':'flats'
 }

 /* ---------- shared pieces ---------- */
 const ring2=E=>E.map(e=>e.a);
 function outline(b,ctx){
  const E=Rowhomes.edges(b.rings[0],b.fronts,ctx.streets),holes=b.rings.slice(1).map(r=>Rowhomes.edges(r,r.map(()=>1),[]).map(e=>({...e,n:[-e.n[0],-e.n[1]],yard:1,street:0})));
  let sum=0;for(const e of E)sum+=ctx.y(...e.a);
  const streets=E.filter(e=>e.street&&e.w>2.2).sort((a,c)=>c.w-a.w),out=E.filter(e=>e.f&&e.f!==3).sort((a,c)=>c.w-a.w);
  return {E,holes,all:[...E,...holes.flat()],streets,main:streets[0]||out[0]||[...E].sort((a,c)=>c.w-a.w)[0],low:sum/E.length}
 }
 function cap(g,O,y,col){
  if(!O.holes.length)return roof(g,ring2(O.E),y,col);
  g.world();const v=[ring2(O.E),...O.holes.map(ring2)].map(r=>r.map(p=>new T3.Vector2(...p))),flat=v.flat();
  for(const f of T3.ShapeUtils.triangulateShape(v[0],v.slice(1)))g.poly(f.map(i=>[flat[i].x,y,flat[i].y]),[0,1,0],col)
 }
 /* roof, coping and what stands on it */
 function lid(g,O,top,o,gear=1){
  const col=o.roofs??[0x9a9c9b,0x5f6264,0xc6c8c6,0x77746d][o.seed*4|0],y=g.lod>1?top:top-.3;
  cap(g,O,y,col);if(g.lod>1)return;
  for(const e of O.all){if(!e.f&&!e.yard)continue;put(g,e);g.box(0,e.w,top-.3,top+.1,-.3,.06,o.cope??o.stone??0xb9b2a4,0,'u')}
  if(!gear)return;
  const ring=ring2(O.E),m=O.main,area=O.area,R=new RNG(o.seed*9999|0),n=Math.min(9,Math.ceil(area/320));
  put(g,m);let made=0;
  const xs=ring.map(p=>[(p[0]-m.a[0])*m.u[0]+(p[1]-m.a[1])*m.u[1],(p[0]-m.a[0])*m.n[0]+(p[1]-m.a[1])*m.n[1]]),lo=[0,1].map(k=>Math.min(...xs.map(p=>p[k]))),hi=[0,1].map(k=>Math.max(...xs.map(p=>p[k])));
  const inside=(u,d)=>{let c=false;for(let i=0,j=xs.length-1;i<xs.length;j=i++)if(xs[i][1]>d!==xs[j][1]>d&&u<(xs[j][0]-xs[i][0])*(d-xs[i][1])/(xs[j][1]-xs[i][1])+xs[i][0])c=!c;return c};
  for(let i=0;i<n*4&&made<n;i++){
   const u=R.r(lo[0]+2,hi[0]-2),d=R.r(lo[1]+2,hi[1]-2.5),w=made?R.r(.6,1.4):1.5;
   if(![[-1,-1],[1,-1],[1,1],[-1,1]].every(([p,q])=>inside(u+p*(w+.8),d+q*(w+.8)))||O.holes.length&&i%2)continue;
   made++;const h=made===1&&area>500?2.6:R.r(.8,1.5);
   if(made===1&&area>500)g.box(u-w,u+w,y,y+h,d-w,d+w,o.side??o.wall,o.kind===S.metal?0:o.kind,'u');
   else{g.box(u-w,u+w,y+.2,y+h,d-w*.7,d+w*.7,0xb9bcba,S.metal,'');if(!g.lod)g.turn(u,d,[[w*.5,y+h],[w*.5,y+h+.12],[0,y+h+.12]],10,0x4c4f52)}
  }
 }
 /* a grid of windows. Real openings near by, one painted sheet far away. */
 const FRAC={8:[.22,.25,.82],11:[.1,.14,.87],13:[.11,.13,.85]};
 function sheet(g,w,y0,y1,floors,bayW,paint,wall,tone=0,shift=0,u0=0){
  const n=Math.max(1,Math.round(w/bayW)),i=shift*13;
  g.face(u0,u0+w,y0,y1,0,wall,paint+tone,[[i,0],[i+n,0],[i+n,floors],[i,floors]]);return n
 }
 function grid(g,e,y0,y1,floors,o,skip){
  const w=e.w,F=FRAC[o.paint],n=Math.max(1,Math.round(w/o.bay));
  if(w<1.5||floors<1)return g.face(0,w,y0,y1,0,o.wall,o.kind);
  if(g.lod>1||!F||o.sheet){sheet(g,w,y0,y1,floors,o.bay,o.paint,o.wall,o.tone,b9(o.seed));return}
  const bw=w/n,fh=(y1-y0)/floors,holes=[];
  for(let k=0;k<floors;k++)for(let i=0;i<n;i++){if(skip?.(i,k,n))continue;holes.push([(i+F[0])*bw,(i+1-F[0])*bw,y0+(k+F[1])*fh,y0+(k+F[2])*fh,i,k])}
  g.wall(0,w,y0,y1,holes,o.wall,o.kind);
  const keep=g.lod;if(o.many)g.lod=keep?2:1;
  for(const [a,c,p,q,i,k] of holes){const s=hash2(i*13+k+o.seed*99|0,b9(o.seed)+3);
   if(o.paint===S.sash)pane(g,a,c,p,q,s,o);else window_(g,a,c,p,q,{...o,seed:s,ac:o.acs&&s>.9})}
  g.lod=keep
 }
 const b9=s=>Math.floor(s*9);
 function pane(g,a,c,p,q,s,o){ /* steel factory window, many small lights */
  const d=g.lod?0:-.16;g.face(a,c,p,q,d,0x33424a,S.glass,[[s,0],[s,0],[s,.4],[s,.4]]);if(g.lod>1)return;
  if(!g.lod)g.box(a,c,p,q,d,0,o.wall,0,'bf');
  const n=Math.max(2,Math.round((c-a)/.75)),m=Math.max(2,Math.round((q-p)/.6)),f=o.frame??0x3d4a46,z=d+.03;
  for(let i=0;i<=n;i++){const u=lerp(a,c,i/n);g.face(Math.max(a,u-.025),Math.min(c,u+.025),p,q,z,f)}
  for(let i=0;i<=m;i++){const y=lerp(p,q,i/m);g.face(a,c,Math.max(p,y-.025),Math.min(q,y+.025),z,f)}
  g.box(a-.1,c+.1,p-.18,p,0,.12,o.stone,0,'b');g.face(a-.12,c+.12,q,q+.28,.02,o.stone)
 }
 /* one glazed shop bay at the pavement it stands on */
 function shop(g,b,ctx,u0,u1,top,o,door){
  const m=(u0+u1)/2,w=u1-u0,gy=ctx.y(...g.at(m,.4)),head=Math.min(top-.62,gy+3.3),s=.5;
  if(top-gy<2.5)return g.face(u0,u1,b.bottom,top,0,o.wall,o.kind);
  const shut=o.grilles&&!ctx.named?.(b.fid)&&hash2(Math.round(u0*3),b.seed)<.13;
  /* js/stores.js opens the door and the glass, so the wall under the glass stops at the doorway,
     and the shapes of this bay are the ones from `from` on */
  const dw=door&&w>1.7?w>3?.95:.5:0,from=g.i.length,done=()=>{if(!shut)ctx.bay?.({e:g.f.slice(),u0,u1,m,half:dw,gy,head,top,from,to:g.i.length});return gy},gap=dw?[[u0,m-dw],[m+dw,u1]]:[[u0,u1]];
  for(const [a,c] of gap)g.face(a,c,b.bottom,gy+.45,0,o.base??o.trim);
  if(shut)g.face(u0,u1,gy+.45,head,0,0x9aa0a2,S.siding);
  else g.face(u0,u1,gy+.45,head,0,0x33434d,S.glass,[[s,0],[s,0],[s,.4],[s,.4]]);
  g.face(u0,u1,head,top,0,o.band??o.trim);
  if(g.lod>1)return done();
  const k=o.pier??.16;
  for(const [a,c] of [[u0,u0+k],[u1-k,u1]])g.box(a,c,b.bottom,top,0,.16,o.trim,o.trimKind??0,'bu');
  for(const [a,c] of gap)g.box(Math.max(a,u0+k),Math.min(c,u1-k),b.bottom,gy+.45,0,.1,o.base??o.trim,0,dw?'bu':'blru');
  g.box(u0,u1,head,top,0,.2,o.band??o.trim,0,g.lod?'blr':'b');g.box(u0,u1,top-.1,top+.06,0,.34,o.trim,0,g.lod?'blr':'b');
  if(!g.lod&&!shut){const n=Math.max(1,Math.round((w-2*k)/1.5));for(let i=1;i<n;i++){const u=lerp(u0+k,u1-k,i/n);g.box(u-.035,u+.035,gy+.45,head,0,.07,o.metal??0x2b2f32)}
   if(head-gy>2.7)g.box(u0+k,u1-k,gy+2.32,gy+2.4,0,.08,o.metal??0x2b2f32)}
   if(dw){const d=dw;Mason.mark?.(g,m,gy,'shop');
   g.face(m-d,m+d,b.bottom,gy+2.25,.11,0x2f3d45,S.glass,[[s,0],[s,0],[s,.4],[s,.4]]);
   const c=o.door??o.metal??0x2b2f32;for(const u of d>.6?[m-d,m,m+d]:[m-d,m+d])g.box(u-.05,u+.05,gy,gy+2.3,.1,.17,c);
   g.box(m-d-.05,m+d+.05,gy+2.2,gy+2.32,.1,.18,c);g.box(m-d,m+d,gy-.1,gy+.18,.1,.16,c);
   if(!g.lod)for(const u of d>.6?[m-.14,m+.14]:[m+d-.14])g.box(u-.02,u+.02,gy+.9,gy+1.3,.16,.22,0xc9ccce)}
  return done()
 }
 const shops=(g,b,ctx,e,top,o,bayW,signs)=>{
  const n=Math.max(1,Math.round(e.w/bayW)),mid=n>>1;
  for(let i=0;i<n;i++)shop(g,b,ctx,e.w*i/n,e.w*(i+1)/n,top,o,n<3?i===0||e.w/n>4.4:i===mid||o.many&&i%2===0);
  if(signs)for(let i=0;i<n;i+=signs){const k=Math.min(signs,n-i),u=e.w*(i+k/2)/n;ctx.sign(g.at(u,.23),e,top-.32,Math.min(e.w*k/n-.5,4.4),b.seed+i*5)}
  return n
 };
 const piers=(g,w,n,y0,y1,d,half,col,kind)=>{for(let i=0;i<=n;i++){const u=clamp(w*i/n,half,w-half);g.box(u-half,u+half,y0,y1,0,d,col,kind,'bu')}};
 const plain=(g,b,e,y,o)=>{put(g,e);g.face(0,e.w,b.bottom,y,0,o.side??o.wall,o.sideKind??o.kind)};

 /* bigger lots on a commercial street have shops along the whole side */
 const use4=b=>b.use==='shop'||/^CMX/.test(b.zone);
 /* ---------- corner stores and main-street shops ---------- */
 function storefront(g,b,ctx){
  const O=outline(b,ctx),{E,streets,low}=O;if(!streets.length)return rear(g,b,ctx);O.area=b.area;
  const Q=new RNG(b.seed+23),run=Math.floor(b.cx/38)*31+Math.floor(b.cz/38),R=new RNG(run+3);
  let main=streets[0];for(const e of streets)if(e.w<main.w*.7&&e.w>3.4)main=e;O.main=main;
  const v=Q.f(),wall=R.pick(OLD),trim=Q.pick([0x2e4b3b,0x5a2f2a,0x26384c,0xe9e2cf,0x2b2d30,0x6b4a2c,0x116a6c,0x8d1f24]);
  const o={wall,kind:S.brick,side:wall,sideKind:S.brick,trim,stone:0xd9d2c2,accent:Q.pick([0xe9dfc4,0xb89a62,trim]),cornice:R.pick([0xe9e2cf,0x3f5a48,0x6e2f2b,0x4c5660]),lintel:R.pick(['flat','hood','key']),brick2:dark(wall,.72),
   bay:1.95,paint:S.panes,tone:.3,every:.55,deep:.55,tall:.8,dent:1,seed:Q.f(),grilles:1,metal:Q.pick([0x2b2f32,0xb9bcbd]),door:Q.pick(DOOR),acs:1};
  if(v<.16)Object.assign(o,{wall:Q.pick([0xd9cfb8,0xc9d3cf,0xcdb294,0x9fb2bd]),kind:S.plain,flat:1});
  else if(v<.27)Object.assign(o,{wall:Q.pick(STONE),kind:S.stone,cornice:0xd2c8b2,accent:0xb9ae98,lintel:'key'});
  else if(v<.36)Object.assign(o,{wall:Q.pick([0x4b5156,0xb9bdbd,0x8b5a36]),kind:S.siding,flat:1,bay:2.4});
  const top=b.top,one=b.h<5.6,sh=one?top-low-.55:clamp(b.h*.4,3.7,4.5),y1=low+sh,floors=one?0:Math.max(1,Math.round((top-y1-.6)/3.15));
  const up=top-(one?0:.75),win={...o,trim:o.kind===S.siding?0x24282b:0xefeae0};
  for(const e of E){
   if(!e.street||e.w<1.2)continue;put(g,e);e.done=1;
   const face=e===main||e.w>2.8&&(e.w<main.w*1.7||b.area>350&&use4(b));
   if(e.w<2.3)g.face(0,e.w,b.bottom,top,0,o.wall,o.kind);
   else{
    if(face)shops(g,b,ctx,e,y1,o,4.8,1);
    else{ /* the long side street: one shop bay by the corner, then wall */
     const near=p=>Math.min(Math.hypot(p[0]-main.a[0],p[1]-main.a[1]),Math.hypot(p[0]-main.b[0],p[1]-main.b[1])),first=near(e.a)<near(e.b),k=Math.min(3.6,e.w*.4);
     shop(g,b,ctx,first?0:e.w-k,first?k:e.w,y1,o,0);
     const at=first?e.a.map((p,i)=>p+e.u[i]*k):e.a,part={...e,a:at,w:e.w-k};put(g,part);
     g.lod>1?g.face(0,part.w,b.bottom,y1,0,o.wall,o.kind):grid(g,part,Math.max(b.bottom,low-.4),y1,1,{...win,bay:3.6,lintel:'soldier'},i=>hash2(i,b.seed)<.4);
     if(low-.4>b.bottom)g.face(0,part.w,b.bottom,low-.4,0,o.wall,o.kind);put(g,e)
    }
    if(face&&Q.chance(.42))awning(g,.15,e.w-.15,y1-.55,Q.pick(AWN),1.15,.5);
    if(floors){grid(g,e,y1,up,floors,win);g.face(0,e.w,up,top,0,o.wall,o.kind);
     if(floors>1&&e===main&&e.w>5&&b.seed%5===0&&!o.flat){const f=(up-y1)/floors,p=e.w*.5-1.25;bay(g,e,p,p+2.5,.6,.42,y1+.12,up-.15,Array.from({length:floors},(_,i)=>y1+i*f),{...win,trim:o.cornice,accent:o.accent},b.seed)}}
    else g.face(0,e.w,y1,top,0,o.wall,o.kind)
   }
   if(o.flat||one)g.box(0,e.w,top-.3,top+.12,0,.1,o.cornice,0,g.lod>1?'blru':'b');else cornice(g,0,e.w,top+.1,o)
  }
  if(o.kind!==S.brick)for(const e of E)if(e.f&&!e.done&&e.w<5){put(g,e);e.done=1;g.face(0,e.w,b.bottom,top,0,o.wall,o.kind)}
  common(g,E,{top,bottom:b.bottom,floor0:low+.4,fh:floors?(top-low-.6)/(floors+1):sh,floors:floors+1,seed:b.seed},{...o,wall:o.side,trim:0xe9e6dc});
  roof(g,ring2(E),top-.25,[0x9a9c9b,0x55585a,0xc6c8c6,0x6d6a65][b.seed%4]);
  if(b.area<450)clutter(g,main,{top,depth:Math.sqrt(b.area)*1.2},o,Q)
 }

 /* ---------- one-story shops with parking ---------- */
 function strip(g,b,ctx){
  const O=outline(b,ctx),{main,low}=O,Q=new RNG(b.seed+31),top=b.top;O.area=b.area;
  const c=Q.pick([[0xd8cdb6,0x8d3f2f],[0xc9c4b8,0x2c5a73],[0xb98f6f,0x3d5a45],[0xe2dccd,0xb23a2c],[0xa65f48,0xe6dfce],[0xbcae95,0x4a4f55]]);
  const o={wall:c[0],kind:Q.chance(.4)?S.brick:S.plain,trim:Q.pick([0xe6e1d5,0x3b4045,c[1]]),band:c[1],stone:0xcfc8ba,side:dark(c[0],.92),seed:Q.f(),many:1,metal:0x9da2a4,base:0x8f8a80},big=b.area>1700;
  if(o.kind===S.brick&&o.wall!==0xa65f48&&o.wall!==0xb98f6f)o.wall=0xa9745a;
  const y1=Math.min(top-.35,low+3.7),wide=O.streets.length?O.streets:[main];
  for(const e of O.all){
   put(g,e);const face=e===main||wide.includes(e)&&e.w>7&&(!big||e.w>main.w*.6);
   if(!face||e.w<3||y1-low<2.4){plain(g,b,e,top,o);if(e.f&&e.w>5&&g.lod<2){const u=e.w*.3,y=ctx.y(...g.at(u,.3));g.box(u,u+1,y,Math.min(y+2.1,top-.3),0,.06,0x6b7074)}continue}
   if(big){ /* a supermarket: glass in the middle, blank wall with a stripe either side */
    const k=Math.min(e.w*.42,24),a=(e.w-k)/2;g.face(0,a,b.bottom,top,0,o.wall,o.kind);g.face(a+k,e.w,b.bottom,top,0,o.wall,o.kind);
    const f=[...g.f],at=g.at(a,0);g.frame(at[0],at[1],...f.slice(2));shops(g,b,ctx,{...e,w:k},y1,o,4.8,0);g.face(0,k,y1,top,0,o.wall,o.kind);
    g.box(-.4,k+.4,y1+.1,top+1.5,0,.55,o.band,0,'');ctx.sign(g.at(k/2,.58),e,(y1+top+1.6)/2,Math.min(k*.75,11),b.seed);g.frame(...f);
    g.box(0,e.w,top-1.1,top-.6,0,.08,o.band,0,'blr')
   }else{
    const n=shops(g,b,ctx,e,y1,o,5.4,1);g.face(0,e.w,y1,top,0,o.wall,o.kind);
    if(g.lod<2){g.box(0,e.w,y1-.72,y1-.58,0,1.5,o.trim,0,'');if(b.seed%3)for(let i=0;i<=n;i++){const u=clamp(e.w*i/n,.2,e.w-.2);g.box(u-.11,u+.11,b.bottom,y1-.7,1.2,1.42,o.trim,0,'tu')}}
    for(let i=1;i<n;i+=3)g.box(e.w*i/n,e.w*(i+1)/n,top-.3,top+1.1,-.4,.2,o.band,o.kind===S.brick?0:o.kind,'u')
   }
   g.box(0,e.w,top-.2,top+.1,0,.14,o.trim,0,'b')
  }
  lid(g,O,top,o)
 }

 /* ---------- mills and warehouses ---------- */
 function warehouse(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+41),top=b.top;O.area=b.area;
  const metal=Q.chance(.45),o={wall:metal?Q.pick([0xb8bfc0,0x8fa3a8,0xc9c2ae,0x7d8a86,0x9b6a55]):Q.pick(OLD),kind:metal?S.metal:S.brick,base:Q.pick([0x9a5a45,0xa7a196,0x8a4a3c]),stone:0xb7b1a4,seed:Q.f(),frame:0x59625f,door:Q.pick([0xd9d6cb,0x5b7480,0x8b9296,0x3f5a48]),roofs:Q.pick([0xc9cac6,0x8b8e8d,0x5f6264])};
  o.side=o.wall;o.sideKind=o.kind;let docks=0;
  for(const e of O.all){
   put(g,e);if(!e.f&&!e.yard||e.w<3.2){g.face(0,e.w,b.bottom,top,0,o.wall,o.kind);continue}
   const n=Math.max(1,Math.round(e.w/7.5)),bw=e.w/n,holes=[],doors=[],wins=[];
   for(let i=0;i<n;i++){const m=(i+.5)*bw,gy=ctx.y(...g.at(m,.4)),v=hash2(i+docks,b.seed),dh=Math.min(4.1,top-gy-.9);
    if(dh>2&&bw>4&&(v<.38||e===O.main&&i===n>>1)&&docks<14){docks++;const d=[m-1.75,m+1.75,b.bottom,gy+dh];holes.push(d);doors.push([d,gy])}
    if(top-gy>4.4&&v>.2){const y=top-1.75;if(y>gy+dh+.2||v>=.38){const d=[m-bw*.36,m+bw*.36,y,top-.7];holes.push(d);wins.push([d,v])}}}
   const split=metal&&top-O.low>5?O.low+1.6:null,cut=(lo,hi)=>holes.map(h=>[h[0],h[1],Math.max(h[2],lo),Math.min(h[3],hi)]).filter(h=>h[3]>h[2]);
   if(split){g.wall(0,e.w,b.bottom,split,cut(b.bottom,split),o.base,S.brick);g.wall(0,e.w,split,top,cut(split,top),o.wall,o.kind)}else g.wall(0,e.w,b.bottom,top,holes,o.wall,o.kind);
   for(const [d,v] of wins)pane(g,...d,v,o);
   for(const [d,gy] of doors){const z=g.lod?0:-.14;g.face(...d,z,o.door,S.siding);if(g.lod<2){g.box(d[0]-.16,d[0],b.bottom,d[3]+.16,0,.1,o.stone,0,'bu');g.box(d[1],d[1]+.16,b.bottom,d[3]+.16,0,.1,o.stone,0,'bu');g.box(d[0],d[1],d[3],d[3]+.16,0,.1,o.stone);
     if(!g.lod){for(const u of [d[0]-.42,d[1]+.42])g.turn(u,.5,[[.11,gy-.1],[.11,gy+1],[0,gy+1.05]],8,0xe0b22c);g.box((d[0]+d[1])/2-.2,(d[0]+d[1])/2+.2,d[3]+.3,d[3]+.42,0,.3,0x2b2f32)}}}
   if(!metal&&g.lod<2)piers(g,e.w,n,b.bottom,top-.4,.16,.28,o.wall,o.kind)
  }
  lid(g,O,top,o)
 }
 function mill(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+43),top=b.top;O.area=b.area;
  const wall=Q.pick(OLD),base=O.low+.5,floors=Math.max(1,Math.round((top-base-1)/4.1)),o={wall,kind:S.brick,side:wall,stone:Q.pick([0xcfc6b2,0xb9ae9a]),paint:S.sash,bay:4.1,seed:Q.f(),frame:Q.pick([0x3d4a46,0x2b2f32,0x6b7d74]),many:0,brick2:dark(wall,.7)};
  o.many=O.all.reduce((a,e)=>a+e.w,0)/4.1*floors>170;
  for(const e of O.all){
   put(g,e);if(!e.f&&!e.yard||e.w<1.6){g.face(0,e.w,b.bottom,top,0,wall,S.brick);continue}
   g.face(0,e.w,b.bottom,base,0,o.stone,S.stone);grid(g,e,base,top-1,floors,o);g.face(0,e.w,top-1,top,0,wall,S.brick);
   const n=Math.max(1,Math.round(e.w/4.1));if(g.lod<2){piers(g,e.w,n,b.bottom,top-.9,.24,.3,wall,S.brick);g.box(0,e.w,top-.9,top-.5,0,.26,o.brick2,S.brick,'b');g.box(0,e.w,top-.5,top+.1,0,.36,wall,S.brick,'b')}
   if(e===O.main&&g.lod<2){const u=e.w*(((n>>1)+.5)/n),y=ctx.y(...g.at(u,.4));g.box(u-1.5,u+1.5,b.bottom,y+3.5,0,.3,o.stone,S.stone,'bu');g.box(u-1,u+1,y,y+2.7,.3,.34,Q.pick([0x2e4b3b,0x5a2f2a,0x3a2a20]),S.siding)}
  }
  lid(g,O,top,o);if(top-O.low>13&&b.seed%3)tank(g,O,top,b)
 }
 /* the wooden rooftop tank on steel legs */
 function tank(g,O,top,b){
  g.world();const c=heart(O.E);if(!within(c,ring2(O.E))||b.rings.length>1)return;const [x,z]=c,n=g.lod>1?6:14;
  if(g.lod<2)for(const [i,k] of [[-1,-1],[1,-1],[1,1],[-1,1]]){g.bar([x+i*1.7,top-.3,z+k*1.7],[x+i*1.3,top+4,z+k*1.3],.08,0x3a3d3f);if(!g.lod)g.bar([x+i*1.7,top,z+k*1.7],[x-k*1.3,top+4,z+i*1.3],.03,0x3a3d3f)}
  else g.box(x-1.2,x+1.2,top-.3,top+4,z-1.2,z+1.2,0x3a3d3f);
  g.turn(x,z,[[2,top+4],[1.9,top+7.6]],n,0x76573c,S.siding);g.turn(x,z,[[2.1,top+7.6],[0,top+9.1]],n,0x4b4f50);if(!g.lod)for(const y of [4.6,5.6,6.6])g.turn(x,z,[[2.02,top+y],[2.02,top+y+.07]],n,0x33302c)
 }
 const heart=E=>{let a=0,x=0,z=0;for(const e of E){const k=e.a[0]*e.b[1]-e.b[0]*e.a[1];a+=k;x+=(e.a[0]+e.b[0])*k;z+=(e.a[1]+e.b[1])*k}return [x/(3*a),z/(3*a)]};
 const within=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i][1]>p[1]!==r[j][1]>p[1]&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};

 /* ---------- schools, halls, hospitals ---------- */
 function school(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+47),top=b.top;O.area=b.area;
  const stony=Q.chance(.2),wall=stony?Q.pick(STONE):Q.pick([0x9a5644,0x8a4c3d,0xb08a68,0xa8674f,0xc0a27c]),stone=stony?0xc9bfa9:0xddd4c0,o={wall,kind:stony?S.stone:S.brick,side:wall,stone,trim:Q.pick([0xeeeae0,0xeeeae0,0x4b6a5c,0x3c4a56]),lintel:Q.pick(['flat','key']),brick2:dark(wall,.72),paint:S.panes,tone:.3,bay:2.9,seed:Q.f(),grid:1,plain:0,cornice:stone,accent:stone,deep:.5,tall:.75,every:.9};
  const base=O.low+Math.min(1.1,b.h*.14),floors=Math.max(1,Math.round((top-base-.9)/3.9)),y1=top-.9;
  o.many=O.all.reduce((a,e)=>a+e.w,0)/o.bay*floors>130;
  for(const e of O.all){
   put(g,e);if(!e.f&&!e.yard||e.w<1.6){g.face(0,e.w,b.bottom,top,0,wall,o.kind);continue}
   const main=e===O.main&&e.w>8,n=Math.max(1,Math.round(e.w/o.bay)),m=n>>1;
   g.lod<2?g.box(0,e.w,b.bottom,base,0,.12,stone,S.stone,'bu'):g.face(0,e.w,b.bottom,base,0,stone,S.stone);
   grid(g,e,base,y1,floors,o,main?(i,k)=>k===0&&i===m:null);g.face(0,e.w,y1,top,0,wall,o.kind);
   if(g.lod<2){g.box(0,e.w,y1-.05,y1+.18,0,.1,stone,0,'blr');if(floors>1)g.box(0,e.w,base+(y1-base)/floors-.1,base+(y1-base)/floors+.12,0,.1,stone,0,'blr')}
   if(e.street||e===O.main)cornice(g,0,e.w,top+.05,o);
   if(main){const u=(m+.5)/n*e.w,gy=ctx.y(...g.at(u,1)),h=Math.min(4.6,top-gy-.8),k=2.3;
    g.box(u-k,u+k,b.bottom,gy+h,0,.7,stone,S.stone,'bu');g.box(u-k-.25,u+k+.25,gy+h-.1,gy+h+.35,0,.95,stone);
    if(g.lod<2){g.face(u-1.2,u+1.2,gy+.3,gy+h-1,.72,0x2c3a42,S.glass,[[.5,0],[.5,0],[.5,.4],[.5,.4]]);const c=Q.pick(DOOR);g.box(u-1.2,u-.05,gy+.3,gy+2.5,.72,.76,c);g.box(u+.05,u+1.2,gy+.3,gy+2.5,.72,.76,c);
     for(let i=0;i<2;i++)g.box(u-k,u+k,gy-.4,gy+.3-i*.15,.7,1.5+i*.35,0xc9c3b6,0,'b');if(!g.lod)for(const s of [-1,1]){g.turn(u+s*1.75,.95,[[.24,gy+.3],[.2,gy+h-.35],[.27,gy+h-.1]],10,0xe4dcca);}
     if(b.h>7&&!g.lod){g.bar([u+k+1.6,gy,2.2],[u+k+1.6,gy+8,2.2],.05,0xd5d8da);const p=u+k+1.65;for(let i=0;i<6;i++)g.box(p,p+1.7,gy+6.6+i*.2,gy+6.8+i*.2,2.18,2.2,i>2?i%2?0xb22a35:0xf2efe6:i%2?0xb22a35:0xf2efe6,0,'');g.box(p,p+.7,gy+7.2,gy+7.8,2.17,2.21,0x27407a,0,'')}}}
  }
  lid(g,O,top,{...o,cope:stone})
 }

 /* ---------- mid-rise offices and lofts ---------- */
 const GLASS=[0x3f6078,0x52727f,0x6f8b98,0x48605f,0x2f4254];
 function office(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+53),top=b.top,v=Q.f(),old=v<.5;O.area=b.area;
  const wall=v<.26?Q.pick(OLD):old?Q.pick(STONE):v<.76?Q.pick([0xb8b0a2,0x9c8d7c,0x8d8f90,0x7a5a4a,0xc9c4b8]):Q.pick(GLASS);
  const o={wall,kind:v<.26?S.brick:old?S.stone:S.plain,side:v<.76?wall:0xa9abab,sideKind:v<.26?S.brick:S.plain,stone:0xd6cdb9,trim:old?Q.pick([0x2f3b36,0xe9e2cf,0x3a2f2a]):0x3a4045,lintel:'flat',brick2:dark(wall,.72),paint:v<.26?S.sash:old?S.panes:v<.76?S.ribbon:S.glazed,bay:v<.26?3.4:old?2.5:v<.76?1.6:1.5,tone:Q.pick([-.35,.3]),seed:Q.f(),frame:0x35403c,
   cornice:old?0xd6cdb9:0x6d7276,accent:0xc4b9a2,deep:.7,tall:1,dent:1,every:.9,metal:old?0x35403c:0x9aa1a5,band:old?undefined:0x3a4045,base:0x5b5a57,pier:.32,trimKind:0};
  o.trim2=old?o.stone:0x8f9598;
  const y1=b.h>8?O.low+4.6:O.low+.4,floors=Math.max(1,Math.round((top-y1-.9)/3.7)),y2=top-.9;
  o.many=O.all.reduce((a,e)=>a+e.w,0)/o.bay*floors>140;
  for(const e of O.all){
   put(g,e);if(!e.f&&!e.yard||e.w<1.5){g.face(0,e.w,b.bottom,top,0,o.side,o.sideKind);continue}
   const st=e.street&&e.w>3&&b.h>8,n=Math.max(1,Math.round(e.w/5));
   st?shops(g,b,ctx,e,y1,{...o,trim:o.trim2,trimKind:old?S.stone:0},5,0):g.face(0,e.w,b.bottom,y1,0,old?o.stone:o.side,old?S.stone:0);
   grid(g,e,y1,y2,floors,o);g.face(0,e.w,y2,top,0,o.paint===S.glazed?0x6d7276:wall,o.paint===S.glazed?0:o.kind);
   if(old&&(e.street||e===O.main))cornice(g,0,e.w,top+.1,o);else g.box(0,e.w,top-.35,top+.1,0,.12,o.cornice,0,g.lod>1?'blru':'b');
   if(g.lod<2){if(o.paint===S.sash)piers(g,e.w,Math.max(1,Math.round(e.w/o.bay)),y1,y2,.2,.2,wall,o.kind);
    if(o.paint===S.ribbon)for(let k=0;k<floors;k++)g.box(0,e.w,y1+(y2-y1)*(k+.3)/floors,y1+(y2-y1)*(k+.36)/floors,0,.14,o.stone,0,g.lod?'blr':'b')}
  }
  lid(g,O,top,o)
 }

 /* ---------- apartment blocks ---------- */
 function flats(g,b,ctx){
  const O=outline(b,ctx),Q=new RNG(b.seed+59),top=b.top,fresh=Q.chance(/^CMX|^RM|^IRMX/.test(b.zone)?.5:.36);O.area=b.area;
  const pal=Q.pick([[0x5b6468,0xc9c4b8,0xb4683c],[0xa5523c,0x3b4247,0xd9d4c6],[0xd3cbb9,0x6b4a38,0x44606b],[0x8c8f8d,0xe0dccf,0xc79a3a]]),wall=fresh?pal[0]:Q.pick([0x9a5644,0x8a4c3d,0xb08a68,0xa8674f,0xc0ad8c,0x7d463b]);
  const o={wall,kind:fresh?S.siding:S.brick,side:fresh?pal[1]:wall,stone:fresh?0x3a3f43:0xd9d0bd,trim:fresh?0x24282b:Q.pick([0xe9e4d6,0x3f4a44]),lintel:fresh?'none':'flat',brick2:dark(wall,.72),paint:S.panes,tone:fresh?-.4:.3,bay:fresh?3.1:2.45,seed:Q.f(),acs:!fresh,cornice:0xd9d0bd,accent:0xcfc5b0,deep:.55,tall:.9,every:.8,dent:1,metal:0x2b2f32,band:0x34393d,base:0x4a4d4f,pier:.35};
  const shopsHere=fresh&&b.h>11&&O.streets.length,y1=O.low+(shopsHere?4.4:.8),floors=Math.max(1,Math.round((top-y1-.6)/3.05)),y2=top-.6,fh=(y2-y1)/floors;
  o.many=O.all.reduce((a,e)=>a+e.w,0)/o.bay*floors>130;
  for(const [j,e] of O.all.entries()){
   put(g,e);if(!e.f&&!e.yard||e.w<1.4){g.face(0,e.w,b.bottom,top,0,o.side,fresh?S.plain:S.brick);continue}
   if(shopsHere&&e.street&&e.w>3)shops(g,b,ctx,e,y1,{...o,trim:0x55595c,trimKind:0},5.2,b.seed%2?2:0);else g.face(0,e.w,b.bottom,y1,0,fresh?0x6d6f70:o.stone,fresh?S.brick:S.stone);
   if(fresh&&e.w>9){ /* panels change colour every few bays, and step out a little */
    const n=Math.max(2,Math.round(e.w/9.3)),w=e.w/n,f=[...g.f];
    for(let i=0;i<n;i++){const c=pal[(i+j)%3],at=[e.a[0]+e.u[0]*w*i,e.a[1]+e.u[1]*w*i],d=(i+j)%2&&!(put(g,e),brushed(g,w*i,w*(i+1),.45,top))?.45:0,p={...e,a:[at[0]+e.n[0]*d,at[1]+e.n[1]*d],w};put(g,p);grid(g,p,y1,y2,floors,{...o,wall:c,kind:(i+j)%3===1?S.brick:S.siding});g.face(0,w,y2,top,0,c);
     if(d){for(const [u,s] of [[0,-1],[w,1]])g.poly([[u,y1,-d],[u,y1,0],[u,top,0],[u,top,-d]],[s,0,0],c);g.poly([[0,y1,-d],[w,y1,-d],[w,y1,0],[0,y1,0]],[0,-1,0],0x55595c);g.poly([[0,top,-d],[w,top,-d],[w,top,0],[0,top,0]],[0,1,0],c)}
     else if(g.lod<2)balconies(g,w*.5-1.5,w*.5+1.5,y1,fh,floors,0x2b2f32)}
    g.frame(...f)
   }else{grid(g,e,y1,y2,floors,o);g.face(0,e.w,y2,top,0,wall,o.kind)}
   if(!fresh&&(e.street||e===O.main))cornice(g,0,e.w,top+.08,o);
   if(e===O.main&&!shopsHere&&g.lod<2){const n=Math.max(1,Math.round(e.w/o.bay)),u=((n>>1)+.5)/n*e.w,gy=ctx.y(...g.at(u,.6));
    g.box(u-1.3,u+1.3,b.bottom,gy+3,0,.3,fresh?0x3a3f43:o.stone,0,'bu');g.box(u-.95,u+.95,gy+.1,gy+2.35,.3,.36,0x33434d,0);g.face(u-.85,u+.85,gy+.15,gy+2.25,.37,0x33434d,S.glass,[[.5,0],[.5,0],[.5,.4],[.5,.4]]);g.box(u-.04,u+.04,gy+.1,gy+2.35,.36,.41,0x24282b);awning(g,u-1.4,u+1.4,gy+3,Q.pick(AWN),1.5,.45)}
  }
  lid(g,O,top,o)
 }
 // Would a train brush what stands d metres out from this stretch of wall, up to height y?
 const brushed=(g,a,c,d,y)=>[a,(a+c)/2,c].some(u=>{const [x,z]=g.at(u,d);return Rails.below(x,y,z,2.2,-1)});
 function balconies(g,a,c,y0,fh,floors,col){
  if(brushed(g,a,c,1.25,y0+floors*fh))return;
  for(let k=1;k<floors;k++){const y=y0+k*fh;g.box(a,c,y-.14,y+.04,0,1.25,0xc4c2bc,0,'b');
   if(g.lod){g.box(a,c,y+.04,y+1,1.17,1.22,col,0,'blru');continue}
   g.box(a,c,y+.98,y+1.04,1.16,1.24,col,0,'');for(const u of [a+.03,c-.03])g.bar([u,y+1,0],[u,y+1,1.2],.025,col);
   const n=Math.round((c-a)/.24);if(k<5)for(let i=0;i<=n;i++){const u=lerp(a+.03,c-.03,i/n);g.box(u-.012,u+.012,y+.04,y+1,1.19,1.21,col,0,'btu')}else g.box(a,c,y+.12,y+.96,1.19,1.21,0x55636b,0,'btu')}
 }

 /* ---------- towers ----------
    Named ones were matched by position to the list of tallest buildings; colours are
    descriptions where a source gives one (see SOURCES.md), otherwise judgment. */
 const KNOWN={
  315722:{n:'Three Logan Square',st:'granite',wall:0x9b5f53,tiers:[.72,.86],crown:'fins'},5542:{n:'FMC Tower',st:'glass',wall:0x4d7390},398683:{n:'G. Fred DiBona Jr. Building',st:'glass',wall:0x3a6a92,tiers:[.86]},
  401788:{n:'W and Element Philadelphia',st:'glass',wall:0x7d95a1},338769:{n:'The Laurel',st:'flats',wall:0xd4d3cc},339541:{n:'The Laurel, west side',st:'flats',wall:0xd4d3cc},
  492912:{n:'One Commerce Square',st:'granite',wall:0xb5b5b0,tiers:[.3,.8],crown:'diamonds'},425584:{n:'Two Commerce Square',st:'granite',wall:0xb5b5b0,tiers:[.3,.8],crown:'diamonds'},
  546307:{n:'Arthaus',st:'flats',wall:0xdedcd4},319389:{n:'The Residences at The Ritz-Carlton',st:'glass',wall:0x5b7f97},307017:{n:'1818 Market Street',st:'piers',wall:0xcfc9bc},320610:{n:'The St. James',st:'flats',wall:0xbfb5a2},
  493747:{n:'PNC Bank Building',st:'ribbon',wall:0xc0b9ab},320147:{n:'Five Penn Center',st:'grid',wall:0xc9c3b4},492261:{n:'Centre Square',st:'grid',wall:0xb3aa9b,twin:[127,149.6]},126395:{n:'Murano',st:'glass',wall:0x3f7ea0},
  303337:{n:'One South Broad',st:'deco',wall:0xd6cbb3,tiers:[.68,.84]},301305:{n:'Two Logan Square',st:'granite',wall:0xa89c8f},493215:{n:'1700 Market',st:'piers',wall:0x6b6560},425613:{n:'Evo',st:'glass',wall:0x6d8794},319896:{n:'1835 Market Street',st:'ribbon',wall:0xb9aa98},9499:{n:'Jefferson Tower',st:'ribbon',wall:0xc7bba6},
  401519:{n:'One Logan Square',st:'granite',wall:0xb08d78},317734:{n:'2000 Market Street',st:'piers',wall:0x8d8478},246854:{n:'10 Rittenhouse Square',st:'deco',wall:0xb0705a,tiers:[.82]},326714:{n:'1706 Rittenhouse',st:'glass',wall:0x7c9099},494993:{n:'1500 Locust Street',st:'grid',wall:0xb8a995},316007:{n:'Lewis Tower',st:'deco',wall:0xb99a78,tiers:[.7,.86]},
  491927:{n:'PECO Building',st:'piers',wall:0x3a3d40,tiers:[.16]},500753:{n:'1650 Arch Street',st:'ribbon',wall:0xa39c92},322899:{n:'Ritz-Carlton Philadelphia',st:'deco',wall:0xd9d2c0,tiers:[.75]},1835:{n:'Wells Fargo Building',st:'deco',wall:0xcfc3aa,tiers:[.72]},331409:{n:'Drake Hotel',st:'deco',wall:0xa8684e,tiers:[.72,.84,.93]},
  5401:{n:'Medical Tower Building',st:'deco',wall:0xb59a7c,tiers:[.7,.85]},425125:{n:'Roberts Center for Pediatric Research',st:'glass',wall:0x7fa0ac},501382:{n:'3025 JFK',st:'grid',wall:0xd8d6cf},376393:{n:'The Alexander',st:'deco',wall:0xb0765c,tiers:[.8]}};
 function scaled(E,k,c){return E.map(e=>{const s=p=>[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k];return {...e,a:s(e.a),b:s(e.b),w:e.w*k,f:e.f||1}})}
 function tower(g,b,ctx){
  const O=outline(b,ctx),K=KNOWN[b.fid]||{},Q=new RNG(b.seed+61),v=Q.f(),home=/apartment|house|mixed/.test(b.use);O.area=b.area;
  if(K.twin)return twin(g,b,ctx,O,K);
  const st=K.st||(home?v<.45?'flats':v<.7?'deco':v<.85?'grid':'glass':b.h>105?v<.4?'glass':v<.7?'granite':'ribbon':v<.24?'deco':v<.48?'ribbon':v<.66?'grid':v<.8?'piers':'glass');
  body(g,b,ctx,O,{...K,st,wall:K.wall??{deco:Q.pick([...STONE,0xa8674f,0xb08a68]),ribbon:Q.pick([0xc0b9ab,0x9c8d7c,0x8d8f90,0xb6a48e,0x6b6560]),grid:Q.pick([0xc4bdae,0xb0a797,0xd3cdc0]),piers:Q.pick([0xcfc9bc,0x8d8478,0x5b5a58]),granite:Q.pick([0xa89c8f,0xb08d78,0x8f8b88]),glass:Q.pick(GLASS),flats:Q.pick([0xa8674f,0xc9c1b0,0xb08a68,0xdad6cb])}[st],
   tiers:K.tiers??(st==='deco'&&b.h>55&&Q.chance(.7)?Q.chance(.5)?[.72,.87]:[.8]:st==='granite'&&Q.chance(.5)?[.86]:[])},Q,b.top)
 }
 function twin(g,b,ctx,O,K){
  /* two towers over one shared podium outline, split across the long side */
  g.world();const m=O.main,u=e=>(e[0]-m.a[0])*m.u[0]+(e[1]-m.a[1])*m.u[1],us=ring2(O.E).map(u),lo=Math.min(...us),hi=Math.max(...us),ds=ring2(O.E).map(p=>(p[0]-m.a[0])*m.n[0]+(p[1]-m.a[1])*m.n[1]),d0=Math.min(...ds),d1=Math.max(...ds),pod=O.low+16;
  const at=(p,q)=>[m.a[0]+m.u[0]*p+m.n[0]*q,m.a[1]+m.u[1]*p+m.n[1]*q],east=Math.sign(m.u[0])||1,Q=new RNG(b.seed);
  body(g,{...b,top:pod,h:16},ctx,O,{...K,tiers:[],low:1},Q,pod);
  for(const i of [0,1]){const w=(hi-lo)*.4,a=i?hi-w-2:lo+2,R=[[a,d0+3],[a+w,d0+3],[a+w,d1-3],[a,d1-3]].map(p=>at(...p)),h=K.twin[(i===1)===(east>0)?0:1];
   const E=Rowhomes.edges(R,[1,1,1,1],[]);body(g,{...b,bottom:pod-1,seed:b.seed+i},ctx,{E,holes:[],all:E,streets:[],main:E[0],low:pod,area:w*(d1-d0)},{...K,tiers:[]},Q,O.low+h)}
 }
 function body(g,b,ctx,O,K,Q,top){
  const {st,wall}=K,c=heart(O.E),star=!O.holes.length&&O.E.every(e=>dot(e.n,[e.a[0]-c[0],e.a[1]-c[1]])>1),floorH=st==='flats'?3.1:3.85,ground=!K.low&&O.streets.length;
  const stone={deco:S.stone,granite:S.stone}[st]??S.plain,o={wall,kind:stone,side:wall,stone:dark(wall,1.12),seed:Q.f(),cornice:dark(wall,1.1),accent:dark(wall,.9),deep:.9,tall:1.4,dent:0,every:1.6,trim:st==='glass'?0x59636a:dark(wall,.95),band:st==='glass'?0x39434a:dark(wall,.8),base:0x4b4c4d,metal:0x9aa1a5,pier:.5,trimKind:stone,roofs:0x7d807f,cope:dark(wall,1.05)};
  const P={deco:[S.panes,2.3],granite:[S.panes,2.9],ribbon:[S.ribbon,1.6],grid:[S.grid,2.9],piers:[S.glazed,1.55],glass:[S.glazed,1.5],flats:[S.panes,3.3]}[st];
  const base=O.low+(ground?Math.min(8.5,b.h*.16):.2);
  for(const e of O.all){
   put(g,e);if(!e.w)continue;
   if(ground&&e.street&&e.w>3)shops(g,b,ctx,e,base,o,5,0);else g.face(0,e.w,b.bottom,base,0,st==='glass'?0x8b9296:wall,stone)
  }
  const tiers=star&&K.tiers?.length?[...K.tiers,1]:[1];let y=base,E=O.all,k=1;
  tiers.forEach((t,i)=>{
   const y1=i===tiers.length-1?top:O.low+(top-O.low)*t,floors=Math.max(1,Math.round((y1-y)/floorH)),party=e=>!e.f&&!e.yard&&y1-O.low<14;
   for(const e of E){
    put(g,e);if(e.w<1||party(e)){g.face(0,e.w,y,y1,0,wall,stone);continue}
    const n=sheet(g,e.w,y,y1,floors,P[1],P[0],st==='piers'?0x34434e:wall,st==='flats'||st==='deco'?.2:-.35,b9(o.seed));
    if(st==='piers'){const q=Math.max(1,Math.round(e.w/3.1));for(let j=0;j<=q;j++){const u=clamp(e.w*j/q,.35,e.w-.35);g.box(u-.35,u+.35,y,y1,0,g.lod>1?.3:.42,wall,0,'btu')}if(g.lod<2)for(let f=0;f<floors;f+=1)g.face(0,e.w,lerp(y,y1,f/floors),lerp(y,y1,(f+.22)/floors),.05,dark(wall,.8))}
    if(g.lod<2){
     if(st==='deco'&&e.w>5){const q=Math.max(1,Math.round(n/2));piers(g,e.w,q,y,y1,.3,.24,wall,0)}
     if(st==='granite'&&e.w>5)piers(g,e.w,Math.max(1,Math.round(n/3)),y,y1,.25,.3,wall,0);
     if(st==='ribbon')for(let f=0;f<floors;f++)g.box(0,e.w,lerp(y,y1,(f+.02)/floors),lerp(y,y1,(f+.35)/floors),0,.16,wall,0,g.lod?'blr':'b');
     if(st==='grid'){piers(g,e.w,n,y,y1,.32,.16,wall,0);for(let f=0;f<=floors;f++){const q=lerp(y,y1,f/floors);g.box(0,e.w,q-.2,q+.2,0,.32,wall,0,'blr')}}
     if(st==='glass'&&!g.lod)piers(g,e.w,n,y,y1,.1,.035,0xaeb8bd,0);
     if(st==='flats'&&e.w>7){const q=Math.max(1,Math.floor(n/3)),bw=e.w/n;for(let j=0;j<q;j++){const u=(j*3+1)*bw;if(u+bw*1.0<=e.w)balconies(g,u+.1,u+bw-.1,y,(y1-y)/floors,floors,0x8d979c)}}
    }
    if(st==='deco'||st==='granite'){const q=Math.min(3.2,(y1-y)*.1);g.box(0,e.w,y1-.5,y1+.5,0,.5,o.cornice,0,g.lod>1?'blru':'b');if(g.lod<2&&i===tiers.length-1)g.box(0,e.w,y1-q-.3,y1-q,0,.4,o.cornice,0,'b')}
   }
   const L={...O,E,all:E,main:i?{...E.reduce((a,e)=>e.w>a.w?e:a)}:O.main};
   if(i<tiers.length-1){cap(g,i?{...L,holes:[]}:O,y1,0x8b8d8b);k-=st==='granite'&&K.crown==='diamonds'?.17:.13;E=scaled(O.E,k,c)}
   else lid(g,i?{...L,holes:[]}:O,y1,o,b.h<60);
   y=y1
  });
  if(K.low||b.h<30)return;
  if(K.crown==='diamonds'){ /* two standing stone diamonds with square cutouts */
   const m=[...E].sort((a,e)=>e.w-a.w)[0],r=7.5,q=2.8,yc=top+r-.6,Dm=[[0,-r],[r,0],[0,r],[-r,0]],H=[[0,-q],[q,0],[0,q],[-q,0]];put(g,m);
   for(const s of [.27,.73])for(let i=0;i<4;i++){const j=(i+1)%4,P=(p,d)=>[m.w*s+p[0],yc+p[1],d-9],n=[Dm[i][0]+Dm[j][0],Dm[i][1]+Dm[j][1],0];
    for(const d of [-1,1])g.poly([P(Dm[i],d),P(Dm[j],d),P(H[j],d),P(H[i],d)],[0,0,d],o.stone,S.stone);
    g.poly([P(Dm[i],-1),P(Dm[j],-1),P(Dm[j],1),P(Dm[i],1)],n,o.cornice);g.poly([P(H[i],-1),P(H[j],-1),P(H[j],1),P(H[i],1)],n.map(v=>-v),o.accent)}
   return
  }
  if(!star)return;
  const pent=scaled(E,.52,c),ph=Math.min(6.5,b.h*.07),hide=st==='glass'?0x6d7980:dark(wall,.85);
  for(const e of pent){put(g,e);g.face(0,e.w,top-.4,top+ph,0,hide,st==='deco'?S.stone:S.metal)}roof(g,pent.map(e=>e.a),top+ph,0x7d807f);
  if(K.crown==='fins')for(const e of scaled(E,.8,c)){put(g,e);g.face(e.w*.25,e.w*.75,top-.3,top+9,0,wall,S.stone);g.poly([[e.w*.25,top-.3,-.8],[e.w*.75,top-.3,-.8],[e.w*.75,top+9,-.8],[e.w*.25,top+9,-.8]],[0,0,-1],wall,S.stone)}
  g.world();
  if(b.h>95){g.bar([c[0],top+ph,c[1]],[c[0],top+ph+7,c[1]],.12,0xc9ccce);g.box(c[0]-.3,c[0]+.3,top+ph+7,top+ph+7.6,c[1]-.3,c[1]+.3,0xff2a20,0,'')}
  else if(st==='deco'&&b.seed%2)tank(g,{...O,E:pent},top+ph,b)
 }
 /* ---------- stair cores, back buildings, sheds ---------- */
 function shaft(g,b,ctx){
  const O=outline(b,ctx),o={wall:[0xa79f92,0x8a4c3d,0x8d8f90][b.seed%3],seed:.3,stone:0xb9b2a4};o.kind=b.seed%3===1?S.brick:0;O.area=b.area;
  for(const e of O.all){put(g,e);g.face(0,e.w,b.bottom,b.top,0,o.wall,o.kind)}lid(g,O,b.top,o,0)
 }
 function rear(g,b,ctx){
  const O=outline(b,ctx),{E,main,low}=O,Q=new RNG(b.seed+67),top=b.top,v=Q.f(),wall=Q.pick(OLD);O.area=b.area;
  const o={wall:v<.7?wall:Q.pick([0xb9b2a4,0xd9cfb8,0x9aa4a6,0xc4b59c]),sideKind:v<.7?S.brick:v<.85?S.siding:0,stone:0xcfc8b8,trim:0xe9e6dc,lintel:'soldier',brick2:dark(wall,.72),seed:Q.f(),door:Q.pick(DOOR),door2:0x55504a,railCol:0x26282a,steps:0xb8b4aa,lite:1};
  const floors=Math.max(1,Math.round((top-low-.7)/3)),house={top,bottom:b.bottom,floor0:low+.25,fh:(top-low-.7)/floors,floors,seed:b.seed,depth:Math.sqrt(b.area)};
  common(g,E,house,o);for(const e of O.holes.flat()){put(g,e);g.face(0,e.w,b.bottom,top,0,o.wall,o.sideKind)}
  if(main.f&&main.w>2.6&&g.lod<2&&b.h>2.8){put(g,main);const u=main.w*(b.seed%2?.12:.75),gy=ctx.y(...g.at(u,.3)),w=.95,a=clamp(u,.15,main.w-w-.15);
   g.box(a-.1,a+w+.1,b.bottom,Math.min(top-.3,gy+2.35),0,.05,o.trim,0,'bu');g.face(a,a+w,gy+.05,Math.min(top-.4,gy+2.2),.06,o.door);if(!g.lod)g.box(a-.1,a+w+.1,gy-.3,gy+.08,0,.8,0xb0aca2)}
  if(b.h>5.6&&b.area>60&&b.area<420&&!O.holes.length)clutter(g,main,house,{...o},Q);
  cap(g,O,top-.25,[0x9a9c9b,0x55585a,0xc6c8c6,0x6d6a65][b.seed%4])
 }
 function shed(g,b,ctx){
  const O=outline(b,ctx),{main}=O,top=b.top,s=b.seed%7,o={wall:[0x9c5a48,0xb8ab98,0x8a4a3c,0xa7a398,0xd3ccbd,0x7f8b8a,0x9a9184][s],seed:.4};o.kind=s===0||s===2?S.brick:s===4||s===5?S.siding:0;
  for(const e of O.all){put(g,e);
   if(e===main&&e.w>2.4&&b.h>2.2&&g.lod<2){const w=Math.min(e.w>5.4?4.6:2.5,e.w-.4),u=(e.w-w)/2,y=ctx.y(...g.at(e.w/2,.2)),h=Math.min(y+2.2,top-.25);
    if(h-y>1.4){g.wall(0,e.w,b.bottom,top,[[u,u+w,b.bottom,h]],o.wall,o.kind);g.face(u,u+w,b.bottom,h,g.lod?0:-.09,[0xdcd7c9,0x8f9a9c,0xc9c2b0][b.seed%3],S.siding);if(!g.lod)g.box(u-.08,u+w+.08,h,h+.12,0,.05,0xd9d2c2);continue}}
   g.face(0,e.w,b.bottom,top,0,o.wall,o.kind)}
  cap(g,O,top,[0x6c6d6b,0x8f918f,0x55585a][b.seed%3]);
  if(!g.lod)for(const e of O.E)if(e.f){put(g,e);g.box(0,e.w,top-.12,top+.03,0,.08,0xb9b5aa,0,'b')}
 }
 const KINDS={storefront,strip,warehouse,mill,school,office,flats,tower,shaft,rear,shed};
 const draw=(g,b,ctx)=>(KINDS[b.claim.block]||PlaceTypes.KINDS[b.claim.block])(g,b,ctx);
 return {pick,byRecord,draw,KNOWN,KINDS,parts:{outline,cap,lid,sheet,grid,shop,shops,piers,plain,balconies,heart,within,scaled,body}}
})();
