/* The land past the city line: Delco, the Main Line, Montgomery County, the
   near side of New Jersey. map/suburb holds one small file for every 1024 m
   page (raw/rebuild/suburb/pack.py). It is unpacked here into the same tile
   records the city uses, so roads, homes, walking and the camera need nothing
   new. City tiles on the line only receive what stands outside it. */
'use strict';
const Suburbs=(()=>{
 const has=new Set(),resident=new Map(),cache=new Map(),MODES=['motorway','trunk','motorway_link','trunk_link','primary_link','primary','secondary','tertiary','residential','service'];
 const WIDTH=[14,14,12,9,6.8,4.5],WALK=2,WATER=16,LAWN=17;
 let index={pages:[],uses:[]},names=[''],line;
 const off=typeof location!=='undefined'&&new URLSearchParams(location.search).has('nosuburbs');
 const unzip=async r=>new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
 async function load(){
  if(off)return;
  await HighwayLand.load();
  try{
   const r=await fetch('map/suburb/index.json');if(!r.ok)return;
   index=await r.json();for(const [u,v] of index.pages)has.add(u+'_'+v);
   const n=await fetch('map/suburb/names.bin');if(n.ok)names=new TextDecoder().decode(await unzip(n)).split('\n')
  }catch(e){console.warn('No land past the city line',e)}
 }
 class Reader{
  constructor(b){this.b=b;this.i=0}
  get(){let v=0,m=1,c;do{c=this.b[this.i++];v+=(c&127)*m;m*=128}while(c>127);return v%2?-(v+1)/2:v/2}
  path(unit,ox,oz,d=2){
   const n=this.get(),out=new Array(n),o=[ox,oz,0],k=Math.round(1/unit),q=[0,0,0];
   for(let i=0;i<n;i++){const p=new Array(d);for(let a=0;a<d;a++){q[a]+=this.get();p[a]=o[a]+q[a]/k}out[i]=p}
   return out
  }
 }
 // Yields between its parts: Pace.through spreads them over a few frames.
 function* decode(bytes,u,v,extra){
  const r=new Reader(bytes),ox=u*1024,oz=v*1024,page={u,v,tiles:{},areas:[],lines:[],walks:[]};
  // which of the 64 tiles belong to the city
  const town=new Set();for(let n=r.get();n--;)town.add(r.get());
  const N=129,H=new Float32Array(N*N);
  for(let j=0,i=0;j<N;j++)for(let a=0;a<N;a++,i++){
   const p=a&&j?H[i-1]+H[i-N]-H[i-N-1]:a?H[i-1]:j?H[i-N]:0;H[i]=p+r.get()
  }
  const seams=new Map();
  for(let n=r.get();n--;){const k=r.get(),side=r.get(),h=[];let q=0;for(let i=0;i<33;i++)h.push(q+=r.get());if(!seams.has(k))seams.set(k,[]);seams.get(k).push([side,h])}
  yield;const cover=page.cover=new Uint8Array(128*128);
  for(let i=0;i<cover.length;){const c=r.get(),n=r.get();cover.fill(c,i,i+n);i+=n}
  for(let n=r.get();n--;){const c=r.get(),big=r.get(),rings=[];for(let m=r.get();m--;)rings.push(r.path(.25,ox,oz));page.areas.push(box({c,big,rings}))}
  for(let n=r.get();n--;){const c=r.get(),w=r.get()/10;page.lines.push(box({c,w,p:r.path(.25,ox,oz)}))}
  const tile=(i,j)=>{
   const id=tkey(i,j);
   return page.tiles[id]??={b:[],s:[],c:[],a:[],rail:[],park:[],water:[],river:[],h:null,missing:0,pave:[],marks:{get line(){return lanes(page.tiles[id])}},transit:{bike:[],way:[],track:[],main:[],buried:[]},suburb:true,add:town.has((i&7)*8+(j&7))}
  };
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const t=tile(u*8+i,v*8+j);if(t.add)continue;yield;
   const h=t.h=new Array(1089),at=(a,b)=>H[(j*16+b)*N+i*16+a]*10;
   for(let b=0;b<33;b++)for(let a=0;a<33;a++){
    const p=a>>1,q=b>>1;
    h[b*33+a]=a&1?b&1?(at(p+1,q)+at(p,q+1))/2:(at(p,q)+at(p+1,q))/2:b&1?(at(p,q)+at(p,q+1))/2:at(p,q)
   }
   for(const [side,e] of seams.get(i*8+j)||[])for(let k=0;k<33;k++)h[side===0?k*33:side===1?k*33+32:side===2?k:32*33+k]=e[k]
  }
  // Streets go to every tile they pass, with the city's 16 m of margin.
  for(let n=r.get();n--;){
   if(n%16===0)yield;
   const c=r.get(),flag=r.get(),name=r.get(),p=r.path(.1,ox,oz);
   if(HighwayLand.left(extra,p))street(c,flag,name,p)
  }
  for(const q of extra?.street||[])street(...q);
  function street(c,flag,name,p){
   const cls=c>9?c-10:c,w=WIDTH[cls];
   if(flag&1)page.walks.push(box({w:w+3.4,p}));
   spread(p,16,(i,j,q)=>{if(i>>3===u&&j>>3===v)tile(i,j).s.push(Object.assign([cls,q,'s'+name,'ST'],{one:flag&2}))})
  }
  for(let n=r.get();n--;){
   if(n%16===0)yield;
   const mode=MODES[r.get()],w=r.get()/10,p=r.path(.1,ox,oz);let s=0;
   for(let k=1;k<p.length;k++){
    const [a,b]=p[k-1],[c,d]=p[k],L=Math.hypot(c-a,d-b),i=Math.floor((a+c)/256),j=Math.floor((b+d)/256);
    // paint reaches over a tile edge
    const e=w/2+1,row=[[a,0,b],[c,0,d],w,false,s,mode];
    for(let x=Math.floor((Math.min(a,c)-e)/128);x<=Math.floor((Math.max(a,c)+e)/128);x++)for(let z=Math.floor((Math.min(b,d)-e)/128);z<=Math.floor((Math.max(b,d)+e)/128);z++)if(x>>3===u&&z>>3===v)tile(x,z).transit.main.push(row);
    s+=L
   }
  }
  for(let n=r.get();n--;){
   if(n%16===0)yield;
   const mode=MODES[r.get()],w=r.get()/10,fill=r.get(),p=r.path(.01,ox,oz,3);let s=0;
   for(let k=1;k<p.length;k++){
    const [a,b,y]=p[k-1],[c,d,Y]=p[k],i=Math.floor((a+c)/256),j=Math.floor((b+d)/256);
    if(i>>3===u&&j>>3===v)tile(i,j).transit.way.push(fill?[[a,y,b],[c,Y,d],w,true,s,mode,'','fill']:[[a,y,b],[c,Y,d],w,true,s,mode,'']);
    s+=Math.hypot(c-a,d-b)
   }
  }
  yield;if(extra)HighwayLand.apply(page,extra,tile);yield;
  page.uses=[];
  for(let n=r.get(),k=0;n--;k++){
   if(k%32===31)yield;
   const h=r.get()/10,use=r.get(),rings=[];for(let m=r.get();m--;)rings.push(r.path(.1,ox,oz));
   const f=rings[0].map(()=>r.get()),id='s'+u+'_'+v+'_'+k;let X=0,Z=0;
   for(const [a,b] of rings[0]){X+=a;Z+=b}
   page.uses.push(id,index.uses[use]);
   const i=Math.max(u*8,Math.min(u*8+7,Math.floor(X/rings[0].length/128))),j=Math.max(v*8,Math.min(v*8+7,Math.floor(Z/rings[0].length/128)));
   tile(i,j).b.push([h,rings,f,id])
  }
  // 8 m squares under tree canopy, outside the city
  const tree=page.tree=new Uint8Array(128*128);for(let i=0,on=0;i<tree.length&&r.i<r.b.length;on^=1){const n=r.get();if(on)tree.fill(1,i,i+n);i+=n}
  return page
 }
 function box(o){
  let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const r of o.rings||[o.p])for(const [x,z] of r){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
  const m=(o.w||0)/2;o.box=[a-m,b-m,c+m,d+m];return o
 }
 /* Cut a line into the parts near each tile it passes. */
 function spread(p,m,give){
  const runs=new Map();
  for(let k=1;k<p.length;k++){
   const [a,b]=p[k-1],[c,d]=p[k];
   for(let i=Math.floor((Math.min(a,c)-m)/128);i<=Math.floor((Math.max(a,c)+m)/128);i++)for(let j=Math.floor((Math.min(b,d)-m)/128);j<=Math.floor((Math.max(b,d)+m)/128);j++){
    // clip the piece to the tile and its margin
    let lo=0,hi=1;
    for(const [s,e,q] of [[a,c-a,i*128-m],[b,d-b,j*128-m]]){
     const w=128+2*m;if(!e){if(s<q||s>q+w)hi=-1;continue}
     const f=(q-s)/e,g=(q+w-s)/e;lo=Math.max(lo,Math.min(f,g));hi=Math.min(hi,Math.max(f,g))
    }
    if(hi-lo<=1e-6)continue;
    const A=lo?[a+(c-a)*lo,b+(d-b)*lo]:p[k-1],B=hi<1?[a+(c-a)*hi,b+(d-b)*hi]:p[k],key=i+'_'+j,run=runs.get(key);
    if(run&&run.k===k-1&&!lo){run.p.push(B);run.k=hi<1?-1:k}
    else{if(run)give(i,j,run.p);runs.set(key,{p:[A,B],k:hi<1?-1:k})}
   }
  }
  for(const [key,run] of runs){const [i,j]=key.split('_').map(Number);give(i,j,run.p)}
 }
 /* Centre lines on the through streets, broken where another street meets them. */
 function lanes(t,town=[]){
  const line=[];Object.defineProperty(t.marks,'line',{value:line,writable:true,configurable:true,enumerable:true});
  for(const s of t.s){
   const [cls,p]=s;if(cls>3)continue;
   let cur=[],at=0;const end=()=>{if(cur.length>1&&Math.hypot(cur[0][0]-cur.at(-1)[0],cur[0][1]-cur.at(-1)[1])>5)line.push([s.one?0:1,at,cur]);cur=[]};let d=0;
   for(let k=1;k<p.length;k++){
    const [a,b]=p[k-1],[c,e]=p[k],L=Math.hypot(c-a,e-b),n=Math.max(1,Math.ceil(L/3));
    for(let q=0;q<n;q++){
     const f=(q+.5)/n,x=a+(c-a)*f,z=b+(e-b)*f;let cut=false;
     for(const o of town.length?t.s.concat(town):t.s){
      const theirs=town.includes(o);if(o===s||o[0]>4||o[1].length<2)continue;
      const u=o[1];for(let m=1;m<u.length&&!cut;m++){
       const X=u[m][0]-u[m-1][0],Z=u[m][1]-u[m-1][1],l=X*X+Z*Z||1;if(!theirs&&((c-a)*X+(e-b)*Z)**2>.8*l*L*L)continue;
       const g=Math.max(0,Math.min(1,((x-u[m-1][0])*X+(z-u[m-1][1])*Z)/l));cut=Math.hypot(u[m-1][0]+X*g-x,u[m-1][1]+Z*g-z)<WIDTH[o[0]]/2+2.5
      }
      if(cut)break
     }
     if(cut){end();continue}
     if(!cur.length){cur.push([a+(c-a)*q/n,b+(e-b)*q/n]);at=d+L*q/n}
     if(q===n-1)cur.push([c,e]);else if(cur.length>1&&q)cur[cur.length-1]=[a+(c-a)*(q+1)/n,b+(e-b)*(q+1)/n];else cur.push([a+(c-a)*(q+1)/n,b+(e-b)*(q+1)/n])
    }
    d+=L
   }
   end()
  }
  return line
 }
 /* Tiles for Geography. Outside the city they are whole; on the line, only
    `add` records that merge() puts into the city's own tile. */
 async function page(name){
  if(!has.has(name)||resident.has(name))return resident.get(name);
  const [u,v]=name.split('_').map(Number),[r,extra]=await Promise.all([fetch('map/suburb/'+name+'.bin'),HighwayLand.page(name)]);
  if(!r.ok)throw Error('Missing land page '+name);
  const p=await Pace.through(decode(await unzip(r),u,v,extra));if(typeof OuterLandmarks!=='undefined')await OuterLandmarks.place(p);resident.set(name,p);return p
 }
 function* merge(p,own,uses,extra={}){
  for(let i=0;i<p.uses.length;i+=2)uses[p.uses[i]]=p.uses[i+1];
  for(const [id,t] of Object.entries(p.tiles)){
   // a city deck can end in a tile the city has nothing else in
   if(!t.add){if(extra[id]?.way?.length&&!t.lent){t.lent=true;t.transit.way.push(...extra[id].way)}own[id]=t;continue}
   const c=own[id];if(!c)continue;yield;
   HighwayLand.join(c,t);lanes(t,c.s);c.b=c.b.concat(t.b);c.s=c.s.concat(t.s);
   if(t.transit.way.length||t.transit.main.length){c.transit??={bike:[],way:[],track:[],main:[],buried:[]};c.transit.way=c.transit.way.concat(t.transit.way);c.transit.main=c.transit.main.concat(t.transit.main)}
   if(t.marks.line.length)c.marks={...c.marks,line:(c.marks?.line||[]).concat(t.marks.line)}
  }
 }
 /* Either side of the line may be lowered for a road (raw/rebuild/under.py,
    map/highway). The edge two tiles share follows, or the ground tears open. */
 function meet(tiles){
  const T=Survey.data.tiles;
  for(const id in tiles)for(const [d,side] of [[-4096,0],[4096,1],[-1,2],[1,3]]){
   const t=T[id],c=T[+id+d],s=side;if(!t?.h||!c?.h||!t.suburb===!c.suburb)continue;
   for(let k=0;k<33;k++){const e=s=>s===0?k*33:s===1?k*33+32:s===2?k:32*33+k;t.h[e(s)]=c.h[e(s^1)]=Math.min(t.h[e(s)],c.h[e(s^1)])}
  }
 }
 function drop(name,uses){
  const p=resident.get(name);if(!p)return;resident.delete(name);
  for(let i=0;i<p.uses.length;i+=2)delete uses[p.uses[i]];
  for(let i=p.u*8;i<p.u*8+8;i++)for(let j=p.v*8;j<p.v*8+8;j++)cache.delete(tkey(i,j))
 }
 const pageAt=(i,j)=>resident.get((i>>3)+'_'+(j>>3));
 /* Half-metre ground classes for one tile, as js/ground-cover.js wants them. */
 function ground(i,j){
  const p=pageAt(i,j),k=tkey(i,j);if(!p||!p.tiles[k]||p.tiles[k].add)return null;
  if(cache.has(k))return cache.get(k);
  const q=raster(p,i,j);cache.set(k,q);if(cache.size>180)cache.delete(cache.keys().next().value);return q
 }
 /* A city tile on the line: its survey stops there, so what lies outside comes
    from here. Streets and sidewalks the survey did see stay. */
 function beyond(i,j,own){
  const p=pageAt(i,j);if(!p||!p.tiles[tkey(i,j)]?.add||!index.line)return;
  const town=new Uint8Array(65536);area(town,{c:1,rings:line??=index.line.map(r=>{const o=[];for(let n=0;n<r.length;n+=2)o.push([r[n]/10,r[n+1]/10]);return o})},i*128,j*128);
  if(!town.includes(0))return;
  const q=raster(p,i,j);for(let n=0;n<65536;n++)if(!town[n]&&own[n]!==1&&own[n]!==WALK)own[n]=q[n]
 }
 /* Stretches of the city's highways past the line that a road runs under. */
 function open(id,rows){
  for(const n of index.open?.[id]||[])if(rows[n][7]!=='span')rows[n][7]='span';
  return rows
 }
 function raster(p,i,j){
  const N=256,q=new Uint8Array(N*N),X=i*128,Z=j*128,ox=(i&7)*16,oz=(j&7)*16,C=p.cover;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   // a slow wave bends the 8 m cells so no edge shows as stairs
   const a=X+x/2,b=Z+y/2,dx=Math.sin(b*.31+Math.sin(a*.17)*2)*2.6+Math.sin(a*.9+b*.7)*.8,dz=Math.sin(a*.29+Math.sin(b*.19)*2)*2.6+Math.sin(b*.8-a*.6)*.8;
   const u=Math.max(0,Math.min(127,Math.floor(ox+(x/2+dx)/8))),v=Math.max(0,Math.min(127,Math.floor(oz+(y/2+dz)/8)));q[y*N+x]=C[v*128+u]
  }
  const touch=o=>o.box[0]<X+128&&o.box[2]>X&&o.box[1]<Z+128&&o.box[3]>Z;
  for(const o of p.lines)if(o.c===WATER&&touch(o))stroke(q,o,X,Z);
  for(const o of p.areas)if(touch(o))area(q,o,X,Z);
  for(const o of p.lines)if(o.c!==WATER&&touch(o))stroke(q,o,X,Z);
  for(const o of p.walks)if(touch(o))stroke(q,{...o,c:WALK},X,Z);
  return q
 }
 function area(q,{c,rings},X,Z){
  // Only the edges at this tile's height matter. The city line alone has thousands.
  const xs=[],E=[];for(const r of rings)for(let n=0,m=r.length-1;n<r.length;m=n++){const b=r[n][1],d=r[m][1];if(b!==d&&(b>Z||d>Z)&&(b<Z+128||d<Z+128))E.push([r[n],r[m]])}
  if(!E.length)return;
  for(let y=0;y<256;y++){
   const z=Z+(y+.5)/2;xs.length=0;
   for(const [[a,b],[e,d]] of E)if((b>z)!==(d>z))xs.push(((e-a)*(z-b)/(d-b)+a-X)*2);
   xs.sort((a,b)=>a-b);
   for(let n=0;n+1<xs.length;n+=2){const a=Math.max(0,Math.ceil(xs[n]-.5)),b=Math.min(256,Math.ceil(xs[n+1]-.5));if(b>a)q.fill(c,y*256+a,y*256+b)}
  }
 }
 function stroke(q,{c,w,p},X,Z){
  const r=w/2;
  for(let k=1;k<p.length;k++){
   const a=p[k-1][0]-X,b=p[k-1][1]-Z,e=p[k][0]-X-a,f=p[k][1]-Z-b,L=e*e+f*f||1;
   const x0=Math.max(0,Math.floor((Math.min(a,a+e)-r)*2)),x1=Math.min(255,Math.ceil((Math.max(a,a+e)+r)*2)),y0=Math.max(0,Math.floor((Math.min(b,b+f)-r)*2)),y1=Math.min(255,Math.ceil((Math.max(b,b+f)+r)*2));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=(x+.5)/2-a,v=(y+.5)/2-b,t=Math.max(0,Math.min(1,(u*e+v*f)/L));if((u-t*e)**2+(v-t*f)**2<r*r)q[y*256+x]=c}
  }
 }
 /* For js/suburb-trees.js: ground classes, canopy squares, and which squares are the city's. */
 function look(i,j){
  const p=pageAt(i,j);if(!p||!p.tiles[tkey(i,j)])return null;const own=p.tiles[tkey(i,j)].add,tree=new Uint8Array(256),a=(i&7)*16,b=(j&7)*16;
  for(let v=0;v<16;v++)for(let u=0;u<16;u++)tree[v*16+u]=p.tree[(b+v)*128+a+u];
  return {q:own?raster(p,i,j):ground(i,j),tree,town:()=>own}
 }
 const inside=(rings,x,z)=>{let hit=false;for(const r of rings)for(let n=0,m=r.length-1;n<r.length;m=n++){const [a,b]=r[n],[c,d]=r[m];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}return hit};
 /* Rivers and lakes keep a walker out. Creeks can be waded. */
 function wet(x,z){
  const p=pageAt(Math.floor(x/128),Math.floor(z/128));if(!p)return false;
  return p.areas.some(o=>o.big&&o.box[0]<x&&o.box[2]>x&&o.box[1]<z&&o.box[3]>z&&inside(o.rings,x,z))
 }
 return {load,page,merge,meet,drop,ground,look,beyond,open,wet,has:n=>has.has(n),covers:(i,j)=>has.has((i>>3)+'_'+(j>>3)),name:id=>names[+id.slice(1)]||'',resident,get index(){return index},get names(){return names}}
})();
