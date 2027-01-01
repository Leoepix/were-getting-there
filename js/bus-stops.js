/* Every SEPTA bus and trackless stop inside the map, and the T and G trolleys' stops at the kerb.
   map/street/busstops.bin (raw/street/busstops.py) says where the feed has each stop, which way the bus is heading
   there and who calls. Where the pole stands is found when a tile is built, as in js/street-place.js: the kerb on the
   right of that heading, clear of walls, stairs, El columns, trees and signals. Poles, boxes and signs of
   js/street-details.js then give way (StreetPlace.reserve). A stop with no free sidewalk within 26 m is not drawn but
   stays in the lists. A stop's ry turns its front (+z) to the road.
   BusStops.near(x,z,r), at(P), get(id), all(), names: see the end. /?nostreet leaves only the lists. */
'use strict';
const BusStops=(()=>{
 const T=T3,on=!new URLSearchParams(location.search).has('nostreet'),REACH=230,SIGNFAR=75,CELL=64;
 const list=[],grid=new Map(),tiles=new Map(),spots=new Map(),roads=new Map(),stats={placed:0,moved:0,dropped:0,shelters:0,slim:0,noroom:0,ms:0,drawn:0,draws:0,tris:0};
 let routes=[],ready=false,failed=false,started=false,bents=null;
 const COLOR=['#ffffff','#d3202e','#00857d','#ffffff','#5a960a','#ffd200'];
 /* The El's columns are only built near the player: keep where they all are. */
 if(typeof SuburbRail!=='undefined'&&SuburbRail.el){const f=SuburbRail.el;SuburbRail.el=async D=>{const r=await f(D);bents=D.bents;return r}}
 let posts=null;
 function columns(x,z,r){
  if(!posts){if(!bents||!Metro.stations.length)return false;posts=new Map();for(const [i,l,q] of bents)for(const v of [-l,q]){const p=Metro.at(i*3,v),k=tkey(Math.floor(p[0]/32),Math.floor(p[2]/32));(posts.get(k)||posts.set(k,[]).get(k)).push(p)}}
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const p of posts.get(tkey(Math.floor(x/32)+a,Math.floor(z/32)+b))||[])if(Math.hypot(p[0]-x,p[2]-z)<r+.4)return true;
  return false
 }

 async function load(){
  const r=await fetch('map/street/busstops.bin');if(!r.ok)throw Error('Missing bus stops');
  const D=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json();let x=0,z=0;
  routes=D.routes.map(([id,label,look,a,b])=>({id,label,look,to:[a,b]}));
  D.name.forEach((n,i)=>{
   x+=D.x[i];z+=D.z[i];const h=D.h[i]*Math.PI/60,s={id:i,name:D.names[n],fx:x/2,fz:z/2,hx:Math.cos(h),hz:Math.sin(h),f:D.f[i],no:D.no[i],settled:false};
   // to: where this direction of the route ends; ends: this is that end, nobody boards
   s.calls=D.r[i].map(c=>({...routes[c>>2],dir:c>>1&1,to:routes[c>>2].to[c>>1&1],ends:!!(c&1)}));s.routes=s.calls.map(c=>c.id);
   s.x=s.fx;s.z=s.fz;s.ry=Math.atan2(s.hz,-s.hx);s.wait={x:s.x,z:s.z};list.push(s);
   const k=tkey(Math.floor(s.x/CELL),Math.floor(s.z/CELL));(grid.get(k)||grid.set(k,[]).get(k)).push(s);
   const t=tkey(Math.floor(s.x/128),Math.floor(s.z/128));(tiles.get(t)||tiles.set(t,[]).get(t)).push(s)
  });
  ready=true;
  // tiles whose poles were set before this list came are done again, round the stops
  if(on&&typeof StreetDetails!=='undefined')StreetDetails.cells.clear()
 }

 /* ---- where it stands ---- */
 const local=(s,u,w)=>[s.x+Math.cos(s.ry)*u+Math.sin(s.ry)*w,s.z-Math.sin(s.ry)*u+Math.cos(s.ry)*w];
 const STEPS=[0,1.5,-1.5,3,-3,4.5,-4.5,6,-6,8,-8,10,-10,13,-13,16,-16,19,-19,22,-22,26,-26],ACROSS=[0,2.5,-2.5,5,-5,8,-8,12,16];
 const inTheWay=new Set(['dock','bike','kiosk','hydrant']);
 function settle(s,R,signals){
  const rx=-s.hz,rz=s.hx;
  const busy=(x,z,r)=>R.taken(x,z,r,true)||R.kept(x,z,.1)||columns(x,z,r)||signals.some(p=>Math.hypot(p[0]-x,p[1]-z)<r+.35)||props(x,z,r);
  // a kerb whose road lies to the left of somebody facing along the route
  const side=(k,c=.8)=>k&&-(k.x*rx+k.z*rz)>c;
  const kerbed=(x,z)=>{let k=R.kerb(x,z);if(!k||Math.abs(k.d)>5)return null;for(let n=0;n<4&&k;n++){const m=k.d-.7;if(Math.abs(m)<.03)break;x+=k.x*m;z+=k.z*m;k=R.kerb(x,z)}return side(k)&&Math.abs(k.d-.7)<.12?[x,z,k]:null};
  for(const strict of [true,false])for(const a of STEPS)for(const b of ACROSS){
   const p=kerbed(s.fx+s.hx*a+rx*b,s.fz+s.hz*a+rz*b);if(!p)continue;const [x,z,k]=p;
   if(Math.hypot(x-s.fx,z-s.fz)>27||R.deck(x,z)!==null||busy(x,z,.3))continue;
   // a straight piece of kerb, not the round of a corner, and room to stand behind it
   if(strict&&![2,-2].every(m=>{const q=R.kerb(x+s.hx*m,z+s.hz*m);return side(q,.85)&&Math.abs(q.d-.7)<.8}))continue;
   const w=[[-1.1,-.4],[1.1,-.4],[0,-.95],[-1.8,-.5],[1.8,-.5]].map(([u,v])=>[x+s.hx*u-k.x*v*-1,z+s.hz*u-k.z*v*-1]).find(q=>!busy(q[0],q[1],.25)&&(R.kerb(...q)?.d??0)>.3);
   if(strict&&!w)continue;
   Object.assign(s,{x,z,ry:Math.atan2(k.x,k.z),wait:w?{x:w[0],z:w[1]}:{x,z},settled:true});s.extra=[];
   const far=Math.hypot(x-s.fx,z-s.fz);stats.placed++;if(far>5)stats.moved++;s.off=far;
   if(s.f&3)shelter(s,R,busy);
   if(s.f&4&&!s.extra.length)thing(s,R,busy,'bench',.95,.3,1.35);
   if(s.f&8)thing(s,R,busy,'bin',.3,.3,.75);
   return true
  }
  s.settled=false;s.extra=[];s.off=undefined;stats.dropped++;return false
 }
 /* clear ground for a box with its middle u along and w back from the pole's line, `free` metres of walk behind it */
 function clear(s,R,busy,u,w,hw,hd,free){
  for(let a=-hw;a<=hw+.01;a+=hw/3)for(const b of [w-hd,w,w+hd,w+hd+free]){const [x,z]=local(s,u+a,-b);if(b>w+hd?R.taken(x,z,.1):busy(x,z,.12)||(R.kerb(x,z)?.d??0)<.35)return false}
  return true
 }
 /* The city's siting rules: 18 in. from the kerb line and 6 ft of walk. A recorded shelter may leave less, ours may not. */
 function shelter(s,R,busy){
  const ahead=Math.cos(s.ry)*s.hx-Math.sin(s.ry)*s.hz>0?1:-1,old=s.f&1;
  for(const free of old?[1.8,1.2,.7]:[1.8])for(const [k,hw,hd] of [['shelter',2.15,.8],['slim',.95,.45]])for(const u of [-hw-.8,hw+.8,-hw-2.3,-hw-4,hw+2.3,-hw-6,hw+4,-hw-8]){
   const w=hd-.15;if(!clear(s,R,busy,ahead*u,w,hw,hd,free))continue;
   const [x,z]=local(s,ahead*u,-w),c=R.kerb(x,z),ry=c&&c.x*Math.sin(s.ry)+c.z*Math.cos(s.ry)>.95?Math.atan2(c.x,c.z):s.ry;
   s.extra.push([k==='shelter'&&!inCity(s)?'plainshelter':k,x,z,ry,hw,hd]);const [a,b]=local({x,z,ry},-.35,-.1);s.wait={x:a,z:b};stats.shelters++;if(k==='slim')stats.slim++;return
  }
  stats.noroom++
 }
 function thing(s,R,busy,k,hw,hd,w){const q=s.extra[0],far=q?Math.abs((q[1]-s.x)*Math.cos(s.ry)-(q[2]-s.z)*Math.sin(s.ry))+q[4]+.5:0;for(const u of [hw+.5,-hw-.5,far+hw,-far-hw,hw+1.8,-hw-1.8])if((!q||Math.hypot(...[0,1].map(i=>local(s,u,-w+.7)[i]-q[i+1]))>q[4]+hw+.2)&&clear(s,R,busy,u,w-.7,hw,hd,.6)){const [x,z]=local(s,u,-w+.7);s.extra.push([k,x,z,s.ry,hw,hd]);return}}
 const inCity=s=>City?.has(Math.floor(s.fx/1024)+'_'+Math.floor(s.fz/1024));let City=null;
 function props(x,z,r){if(typeof StreetDetails==='undefined'||!StreetDetails.pages?.size)return false;for(const p of StreetDetails.pages.values())for(const q of p)if(inTheWay.has(q[0])&&Math.hypot(q[1]-x,q[2]-z)<r+.9)return true;return false}
 const signalsOf=(i,j,R)=>StreetPlace.recorded(i,j).filter(q=>/^(c13|c20|d30|map)$/.test(q[0])).map(q=>R.settle(q[1],q[2],.45,1.6,undefined,false)||[q[1],q[2]]);
 /* Settles the stops of one tile, once for each version of the ground they stand on. */
 function tile(i,j,R){
  const k=tkey(i,j),own=tiles.get(k)||[],now=Survey.data.tiles[k];if(!own.length||!now||roads.get(k)===now)return own;
  if(!StreetPlace.ready(i,j))return own;
  const t0=performance.now();R=R||StreetPlace.roadside(i,j);const G=signalsOf(i,j,R),keep=R.keep.length;roads.set(k,now);
  // the busiest first; each keeps the next one off its ground
  for(const s of own.slice().sort((a,b)=>b.calls.length-a.calls.length||a.id-b.id))if(settle(s,R,G))R.keep.push(...claim(s));
  R.keep.length=keep;stats.ms=Math.max(stats.ms,performance.now()-t0);return own
 }
 const claim=s=>[{x:s.x,z:s.z,ry:s.ry,hw:1.3,hl:.8},...s.extra.map(([,x,z,ry,hw,hd])=>({x,z,ry,hw,hl:hd+.1}))];
 /* What a tile's street details keep clear: its own stops and those of the next tiles that reach over the line. */
 function reserve(i,j,R){
  if(!ready)return [];const out=[];
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const q=tiles.get(tkey(i+a,j+b));if(!q)continue;const X=i*128,Z=j*128,edge=s=>s.fx>X-9&&s.fx<X+137&&s.fz>Z-9&&s.fz<Z+137;
   if((a||b)&&!q.some(edge))continue;for(const s of tile(i+a,j+b,a||b?null:R))if(s.settled)out.push(...claim(s))
  }
  return out
 }
 if(on)StreetPlace.reserve(reserve);

 /* ---- models: metres, the road is at +z; built once each and drawn instanced ---- */
 const STEEL='#9aa1a5',DARK='#2b3236',WOOD='#93603a',GLASS='#dfeef2',WIDE=.46,TALL=.92,LOW=2.14;
 const M={
  // square perforated post with a plate on each side of it, across the kerb so the driver and those walking up read it
  pole(g){g.bx(0,0,0,.05,3.12,.05,STEEL);g.bx(0,0,0,.1,.04,.1,'#6e7579')},
  plate(g){g.box(0,LOW+TALL/2,0,WIDE+.012,TALL+.012,.058,'#c9cdcc')},
  // the rolled schedule holder on the post
  tube(g){g.bx(0,1.2,.045,.14,.42,.03,DARK);g.box(0,1.41,.062,.12,.38,.004,'#f1efe6')},
  frame(g,ad){
   for(const x of [-1.95,1.95])for(const z of [-.62,.55])g.bx(x,0,z,.08,2.42,.08,DARK);
   for(const z of [-.74,.74])g.box(0,2.47,z,4.3,.1,.07,DARK);for(const x of [-2.12,-.71,.71,2.12])g.box(x,2.47,0,.06,.1,1.5,DARK);
   for(const y of [.35,2.3])g.box(0,y,-.62,3.9,.05,.05,DARK);for(const x of [-.65,.65])g.bx(x,.35,-.62,.045,1.95,.045,DARK);
   g.box(0,2.38,-.58,3.8,.03,.03,'#fff4da',{glow:-1.6});
   for(let i=0;i<4;i++)g.box(-.5,.46,-.45+i*.1,2.1,.04,.08,WOOD);for(const x of [-1.4,.4])g.bx(x,0,-.3,.06,.44,.34,DARK);
   g.box(1.1,1.4,-.58,.62,.95,.03,DARK);g.box(1.1,1.4,-.562,.56,.88,.006,'#e9ece4',{glow:-.35});for(const [x,y,w,r] of [[1.05,1.5,.4,.5],[1.15,1.35,.42,-.4],[1.1,1.25,.36,.1]])g.box(x,y,-.557,w,.014,.004,'#c23b3b',{rz:r});
   if(ad){g.bx(1.95,.2,-.03,.13,2.1,1.06,DARK);for(const s of [-1,1]){g.box(1.95+s*.07,1.28,-.03,.008,1.75,.92,'#2f6f8f',{glow:-.9});g.box(1.95+s*.076,1.62,-.03,.008,.75,.8,'#e8b04a',{glow:-.9});g.box(1.95+s*.076,.72,-.03,.008,.14,.8,'#f1efe6',{glow:-.9})}}
  },
  shelter(g){M.frame(g,true)},plainshelter(g){M.frame(g,false)},
  slim(g){for(const x of [-.86,.86])g.bx(x,0,-.36,.08,2.4,.08,DARK);for(const y of [.35,2.3])g.box(0,y,-.36,1.7,.05,.05,DARK);g.box(0,2.45,.02,1.9,.07,.9,DARK);g.box(0,2.4,-.3,1.6,.02,.03,'#fff4da',{glow:-1.6});for(const y of [.68,.76])g.box(0,y,-.22,1.5,.05,.09,WOOD);g.box(0,.7,-.31,1.5,.05,.12,DARK)},
  glass(g){g.box(0,1.33,-.62,3.8,1.9,.015,GLASS);g.box(-1.95,1.33,-.03,.015,1.9,1.05,GLASS);g.box(0,2.5,0,4.2,.02,1.42,'#a9c4c8')},
  glass2(g){g.box(1.95,1.33,-.03,.015,1.9,1.05,GLASS)},
  slimglass(g){g.box(0,1.33,-.36,1.65,1.9,.015,GLASS)},
  bench(g){StreetDetails.models.bench(g)},bin(g){StreetDetails.models.bin(g)},
  'pole~'(g){g.box(0,1.56,0,.05,3.12,.05,STEEL)},
  'shelter~'(g){for(const x of [-1.95,1.95])g.box(x,1.2,-.6,.1,2.4,.1,DARK);g.box(0,2.47,0,4.3,.1,1.55,DARK);g.box(1.95,1.25,-.03,.13,2.1,1.06,'#2f6f8f',{glow:-.6});g.box(-.5,.44,-.3,2.1,.08,.36,WOOD)},
  'plainshelter~'(g){for(const x of [-1.95,1.95])g.box(x,1.2,-.6,.1,2.4,.1,DARK);g.box(0,2.47,0,4.3,.1,1.55,DARK);g.box(-.5,.44,-.3,2.1,.08,.36,WOOD)}
 };
 const GLAZED={shelter:['glass'],plainshelter:['glass','glass2'],slim:['slimglass']};
 const SHADE=new Set(['pole','plate','shelter','plainshelter','slim','bench','bin']);
 let root,signs,sheet,ctx,round=0;const kinds=new Map(),slots=new Map(),solids=new Map();
 const inst=(geo,mat,n,shadow)=>{const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.count=0;m.castShadow=shadow;m.receiveShadow=true;m.matrixAutoUpdate=false;root.add(m);return m};
 function batch(k,n){
  let b=kinds.get(k);
  if(!b){const g=new GB();M[k](g);const glass=/glass/.test(k);b={geo:g.geo(),tris:g.i.length/3,mat:glass?batch.glass??=new T.MeshStandardMaterial({color:GLASS,transparent:true,opacity:.2,roughness:.1,depthWrite:false}):MAT.vc,shadow:SHADE.has(k)};b.mesh=inst(b.geo,b.mat,16,b.shadow);kinds.set(k,b)}
  if(b.mesh.instanceMatrix.count<n){root.remove(b.mesh);b.mesh.dispose();b.mesh=inst(b.geo,b.mat,Math.max(n,b.mesh.instanceMatrix.count*2),b.shadow)}
  return b
 }

 /* ---- the signs: 36 faces at a time on one sheet; the stop unused for longest makes room ---- */
 const SW=170,SH=340,COLS=6,ROWS=6,PW=1024,PH=2048;
 const short=t=>t.replace(/ Transit C(en)?te?r\b/,' TC').replace(/ Street TC/,' St TC');
 function icon(g,x,y,s,col,bg){g.fillStyle=col;g.beginPath();g.roundRect(x-s*.4,y-s*.5,s*.8,s*.86,s*.12);g.fill();g.fillRect(x-s*.32,y+s*.3,s*.16,s*.2);g.fillRect(x+s*.16,y+s*.3,s*.16,s*.2);g.fillStyle=bg;g.fillRect(x-s*.31,y-s*.27,s*.62,s*.33);g.fillRect(x-s*.18,y-s*.42,s*.36,s*.07);for(const q of [-.23,.23]){g.beginPath();g.arc(x+q*s,y+s*.2,s*.065,0,7);g.fill()}}
 function wrap(g,t,w,n){const out=[];let l='';for(const p of t.split(' ')){const q=l?l+' '+p:p;if(l&&g.measureText(q).width>w){out.push(l);l=p}else l=q}out.push(l);return out.length>n?[...out.slice(0,n-1),out.slice(n-1).join(' ')]:out}
 function pill(g,c,x,y,w,h){
  const dark=c.look===0||c.look===3||c.look===5;g.fillStyle='#111';g.beginPath();g.roundRect(x,y,w,h,h/2);g.fill();g.fillStyle=c.look===3?'#111':COLOR[c.look];g.beginPath();g.roundRect(x+2,y+2,w-4,h-4,h/2-2);g.fill();
  g.fillStyle=c.look===3?'#fff':dark?'#111':'#fff';g.textAlign='center';g.textBaseline='middle';const n=c.label.length;g.font=`700 ${Math.round(h*(n>6?.42:n>4?.5:.74))}px Roboto,Arial,sans-serif`;g.fillText(c.label,x+w/2,y+h/2+1,w-8)
 }
 function face(g,s){
  g.fillStyle='#fbfbf8';g.fillRect(0,0,SW,SH);g.fillStyle='#0f1011';g.fillRect(0,0,SW,s?116:120);icon(g,s?30:SW/2,s?32:60,s?42:84,'#fff','#0f1011');
  if(!s){g.fillStyle='#111';for(let i=0;i<3;i++){g.beginPath();g.roundRect(12,140+i*50,62,32,16);g.fill();g.fillStyle='#777';g.fillRect(84,152+i*50,70,8);g.fillStyle='#111'}return}
  g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.font='700 27px Roboto,Arial,sans-serif';g.fillText(s.f&16?'Trolley':'Bus',62,33);
  g.font='700 19px Roboto,Arial,sans-serif';wrap(g,s.name,SW-20,2).forEach((t,i,a)=>g.fillText(t,10,a.length>1?72+i*24:84,SW-20));
  // one line a route; the same route both ways or two branches share a pill
  const rows=[];for(const c of s.calls){const r=rows.find(q=>q.id===c.id);if(r)r.dest.push(c);else rows.push({...c,dest:[c]})}
  const n=rows.length,top=124,room=SH-top-(s.no?22:6);
  if(n>6){const cols=n>12?3:2,h=Math.min(34,room/Math.ceil(n/cols)-5),w=(SW-10-(cols-1)*6)/cols;rows.slice(0,24).forEach((r,i)=>pill(g,r,5+i%cols*(w+6),top+Math.floor(i/cols)*(h+5),w,h))}
  else{
   const h=Math.min(n<2?64:46,room/n);
   rows.forEach((r,i)=>{
    const y=top+i*h,H=Math.min(34,h-5),w=r.label.length>4?66:54;pill(g,r,5,y+(h-H)/2-1,w,H);const d=r.dest.find(c=>!c.ends),t=d?short(d.to):'Last stop';
    g.fillStyle='#111';g.textAlign='left';g.font=`${d?600:500} ${h>40?15:13}px Roboto,Arial,sans-serif`;const L=wrap(g,t,SW-w-14,h>30?2:1);L.forEach((q,j)=>g.fillText(q,w+10,y+h/2+(j-(L.length-1)/2)*(h>40?16:13),SW-w-14));
    if(i){g.fillStyle='#d5d5d0';g.fillRect(5,y-1,SW-10,1)}
   })
  }
  if(s.no){g.fillStyle='#333';g.textAlign='left';g.font='500 14px Roboto,Arial,sans-serif';g.fillText('Stop '+s.no,8,SH-12)}
 }
 function slot(k,s){
  let r=slots.get(k);
  if(!r){
   let n=slots.size;if(n>=COLS*ROWS){let old=null;for(const [q,v] of slots)if(q!=='far'&&v.used<round&&(old===null||v.used<slots.get(old).used))old=q;if(old===null)return null;n=slots.get(old).n;slots.delete(old)}
   const x=n%COLS*SW,y=Math.floor(n/COLS)*SH;ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,SW,SH);ctx.clip();face(ctx,s);ctx.restore();sheet.needsUpdate=true;
   slots.set(k,r={n,at:[(x+1)/PW,1-(y+SH-1)/PH,(SW-2)/PW,(SH-2)/PH]})
  }
  r.used=round;return r.at
 }
 function begin(){
  root=new T.Group();root.name='Bus stops';const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;ctx=cv.getContext('2d');sheet=new T.CanvasTexture(cv);sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map:sheet,emissiveMap:sheet,emissive:'#ffffff',emissiveIntensity:.12,roughness:.6});
  mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 rect;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=rect.xy+uv*rect.zw;vEmissiveMapUv=vMapUv;')};
  // both sides of the plate in one draw
  const g=new T.PlaneGeometry(WIDE,TALL),P=[],N=[],V=[];for(const s of [1,-1])for(let i=0;i<4;i++){P.push(g.attributes.position.getX(i)*s,g.attributes.position.getY(i)+LOW+TALL/2,.031*s);N.push(0,0,s);V.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));q.setAttribute('uv',new T.Float32BufferAttribute(V,2));q.setIndex([0,2,1,2,3,1,4,6,5,6,7,5]);
  q.setAttribute('rect',new T.InstancedBufferAttribute(new Float32Array(256*4),4));signs=inst(q,mat,256,false);W.scene.add(root)
 }

 /* ---- what is near is drawn ---- */
 const _o=new T.Object3D(),mat4=(x,y,z,ry)=>{_o.position.set(x,y,z);_o.rotation.set(0,ry,0);_o.updateMatrix();return _o.matrix};
 let last=null,lastFill=0,seen=0;
 function fill(p){
  const L={},S=[],keep=new Set();round++;
  const add=(k,x,y,z,ry)=>(L[k]??=[]).push([x,y,z,ry]);
  const solid=(key,boxes,y,h)=>{keep.add(key);if(!solids.has(key))solids.set(key,boxes.map(([x,z,a,b,ry])=>{const c=addCol(x,z,a,b,ry,'prop');c.y0=y-.3;c.y1=y+h;return c}))};
  for(const s of within(p.x,p.z,REACH)){
   if(!s.settled)continue;const t=Rebuild.tiles.get(tkey(Math.floor(s.x/128),Math.floor(s.z/128)));if(!t)continue;
   const d=Math.hypot(s.x-p.x,s.z-p.z),y=Rebuild.surface(s.x,s.z),near=d<45;s.y=y;
   if(d<170){add(near?'pole':'pole~',s.x,y,s.z,s.ry);if(near){add('plate',s.x,y,s.z,s.ry+Math.PI/2);if(!(s.f&16))add('tube',s.x,y,s.z,s.ry+Math.PI)}S.push([s,y,d])}
   if(d<60)solid(s,[[s.x,s.z,.05,.05,s.ry]],y,3);
   for(const e of s.extra){
    const [k,x,z,ry]=e;if((k==='bench'||k==='bin')&&d>90)continue;const h=Rebuild.surface(x,z),far=d>60&&M[k+'~'];add(far?k+'~':k,x,h,z,ry);
    if(!far)for(const g of GLAZED[k]||[])add(g,x,h,z,ry);
    if(d<60){const at=(u,w)=>local({x,z,ry},u,w);solid(e,k==='shelter'||k==='plainshelter'?[[...at(0,-.62),1.95,.05,ry],[...at(1.95,-.03),.07,.6,ry],[...at(-1.95,-.03),.05,.55,ry],[...at(-.5,-.3),1.05,.2,ry]]:k==='slim'?[[...at(0,-.36),.9,.06,ry]]:[[x,z,e[4]-.05,e[5]-.05,ry]],h,k==='bench'||k==='bin'?.9:2.45)}
   }
  }
  for(const [k,c] of solids)if(!keep.has(k)){c.forEach(rmCol);solids.delete(k)}
  stats.drawn=stats.draws=stats.tris=0;
  for(const k in L)batch(k,L[k].length);
  for(const [k,b] of kinds){const l=L[k]||[],m=b.mesh;l.forEach((q,i)=>m.setMatrixAt(i,mat4(...q)));m.count=l.length;m.visible=l.length>0;m.instanceMatrix.needsUpdate=true;stats.drawn+=l.length;stats.draws+=l.length>0;stats.tris+=l.length*b.tris}
  S.sort((a,b)=>a[2]-b[2]);const R=signs.geometry.attributes.rect;let n=0,fresh=0;
  for(const [s,y,d] of S){
   if(n>=256)break;let at=null;if(d<SIGNFAR&&(slots.has(s.id)||fresh<6)){fresh+=!slots.has(s.id);at=slot(s.id,s)}
   else if(d<SIGNFAR)last=undefined;
   at??=slot('far',null);if(!at)continue;signs.setMatrixAt(n,mat4(s.x,y,s.z,s.ry+Math.PI/2));R.setXYZW(n,...at);n++
  }
  signs.count=n;signs.visible=n>0;signs.instanceMatrix.needsUpdate=R.needsUpdate=true;stats.signs=n;stats.draws+=n>0;stats.tris+=n*4;
  last=last===undefined?null:{x:p.x,z:p.z};lastFill=performance.now()
 }
 function update(){
  if(failed)return;
  if(!started){started=true;fetch('map/index.json').then(r=>r.json()).then(p=>City=new Set(p.map(q=>q.join('_')))).then(load).catch(e=>{failed=true;console.warn('Bus stops off:',e.message)});return}
  if(!on||!ready||!W.scene||!W.cam)return;
  if(!root)begin();
  const p=W.cam.position,n=StreetDetails.cells.size;
  if(!last||Math.hypot(last.x-p.x,last.z-p.z)>8+Pace.speed*.25||n!==seen&&performance.now()-lastFill>400){seen=n;fill(p)}
 }
 function within(x,z,r){const out=[];for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++)for(const s of grid.get(tkey(i,j))||[])if((s.fx-x)**2+(s.fz-z)**2<r*r)out.push(s);return out}
 return {
  /** Stops within r metres, nearest first: {id,name,x,z,ry,routes:[id],calls:[{id,label,look,dir,to,ends}],wait:{x,z},hx,hz,settled,...}. x, z is the pole once its tile is built, the feed's point before (settled false). hx, hz: the way the bus faces. */
  near(x,z,r=60){return within(x,z,r+28).filter(s=>Math.hypot(s.x-x,s.z-z)<r).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))},
  /** The stop somebody at P stands at, within 4 m of its pole or in its shelter, or null. */
  at(P,r=4){let best=null,d=r;for(const s of this.near(P.x,P.z,14)){if(s.y!==undefined&&P.y!==undefined&&Math.abs(P.y-s.y)>3)continue;const e=Math.min(Math.hypot(s.x-P.x,s.z-P.z),Math.hypot(s.wait.x-P.x,s.wait.z-P.z)+.5);if(e<d){d=e;best=s}}return best},
  get:id=>list[id]||null,
  /** Every stop as [x, z, name, route labels, id], for maps. */
  all(){return this._all??=list.map(s=>[s.fx,s.fz,s.name,[...new Set(s.calls.map(c=>c.label))],s.id])},
  /** Whether a hand-placed stop at x, z is already one of ours. */
  covers:(x,z,r=18)=>on&&ready&&within(x,z,r+28).some(s=>s.settled&&Math.hypot(s.x-x,s.z-z)<r),
  clears:(x,z)=>on&&ready&&within(x,z,40).some(s=>s.settled&&claim(s).some(q=>{const a=x-q.x,b=z-q.z,c=Math.cos(q.ry),n=Math.sin(q.ry);return Math.abs(a*c-b*n)<q.hw+.2&&Math.abs(a*n+b*c)<q.hl+.2})),
  claim:reserve,columns,list,update,tile,stats,refresh(){last=null},get ready(){return ready},get routes(){return routes},get sheet(){return sheet?.image}
 }
})();
{const world=updateWorld;updateWorld=function(dt){world(dt);BusStops.update()}}
