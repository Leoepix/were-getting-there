/* Which surveyed outlines get a designed model, and how much of it to draw.
   Survey.build keeps colliders and the building count. Every home is drawn far
   (one mesh a tile); 64 m cells near the player swap in richer versions. */
'use strict';
const Models=(()=>{
 const ZONES=[
  {name:'Clarion Street',x:-262.5,z:2385.5,u:[-.1597,.9872],along:66,across:47.5,make:'south'},
  {name:'Hazel Avenue',x:-5132,z:167.7,u:[-.9867,-.1626],along:86,across:43,make:'west'}
 ];
 const on=typeof location==='undefined'||!new URLSearchParams(location.search).has('oldmodels');
 const local=(Z,x,z)=>[(x-Z.x)*Z.u[0]+(z-Z.z)*Z.u[1],-(x-Z.x)*Z.u[1]+(z-Z.z)*Z.u[0]];
 const CLOSE=42,MIDDLE=135,SLACK=10,BUDGET=5;       /* metres, metres, metres, ms of building a frame */
 const stats={homes:0,built:0,ms:0,worst:0};
 const other=b=>typeof BlockTypes==='undefined'?null:{block:BlockTypes.pick(b),party:0};
 function claim(b){
  if(!on&&!(typeof Terminal69!=='undefined'&&Terminal69.owns(b.fid)))return null;
  if(typeof Landmarks!=='undefined'&&Landmarks.BY_ID[b.fid])return {special:Landmarks.BY_ID[b.fid]};
  /* the few real gun shops get a shop front whatever the records call the building, so each has a door */
  if(typeof ShopNames!=='undefined'&&ShopNames.has(b.fid)&&ShopNames.of(b.fid).some(r=>r.k==='g'))return {block:b.area>1700||b.h<5.6?'strip':'storefront',party:0};
  /* homes past the city line: any size and height, the look is in the record */
  if(typeof b.fid==='string'&&b.fid[0]==='s'&&b.zone[0]==='~')return {home:1,party:Math.min(2,b.fronts.reduce((n,f,i)=>{const p=b.ring[i],q=b.ring[(i+1)%b.ring.length];return n+(!f&&Math.hypot(q[0]-p[0],q[1]-p[1])>3.5)},0))};
  const Z=ZONES.find(Z=>{const [a,c]=local(Z,b.cx,b.cz);return Math.abs(a)<Z.along&&Math.abs(c)<Z.across});
  if(Z)return {zone:Z,party:2};
  /* the city's records decide first; homes and unrecorded outlines go on by size */
  const rec=typeof BlockTypes!=='undefined'&&BlockTypes.byRecord(b);
  if(rec&&rec!=='home')return {block:rec,party:0};
  if(rec)b={...b,use:b.use==='apartment'?'apartment':/shop|mixed/.test(b.use)?b.use:'house'};
  if(b.h<4.5||b.h>26||b.area<26||b.area>950||!/house|unknown|mixed|shop|apartment/.test(b.use)||b.use==='shop'&&b.area>190||(b.h>15.2||b.area>300)&&(!/house|unknown|apartment/.test(b.use)||b.h<8))return other(b);
  let party=0,street=0;const r=b.ring,big=b.h>15.2||b.area>300;
  for(let i=0;i<r.length;i++){const q=r[(i+1)%r.length],w=Math.hypot(q[0]-r[i][0],q[1]-r[i][1]);if(!b.fronts[i]&&w>3.5)party++;if(Math.abs(b.fronts[i])===2&&w>2.2)street=Math.max(street,w)}
  /* wide free-standing blocks and unknown uses with no neighbour are not rowhomes */
  if(big)return street>5&&r.length<60?{home:1,walkup:1,party:Math.min(party,2)}:other(b);
  if(!street||street>24||!party&&(b.area>230||b.use!=='house'&&b.area>170))return other(b);
  return {home:1,party:Math.min(party,2)}
 }
 function streetsNear(t){
  const out=[],seen=new Set();
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of Survey.data.tiles[tkey(t.i+i,t.j+j)]?.s||[])for(let k=1;k<s[1].length;k++){const p=s[1][k-1],q=s[1][k],id=p+'|'+q;if(!seen.has(id)){seen.add(id);out.push([0,[p,q]])}}
  return out
 }
 const nothing=()=>{};
 function context(t,b,extra){
  const m=Math.max(22,b.reach+4),x0=b.cx-m,x1=b.cx+m,z0=b.cz-m,z1=b.cz+m;
  b.streets??=t.streets.filter(([,[p,q]])=>Math.max(p[0],q[0])>x0-8&&Math.min(p[0],q[0])<x1+8&&Math.max(p[1],q[1])>z0-8&&Math.min(p[1],q[1])<z1+8);
  const Z=b.claim.zone;
  return {streets:b.streets,y:Rebuild.surface,across:Z&&[-Z.u[1],Z.u[0]],block:nothing,porch:nothing,sign:nothing,named:typeof ShopNames!=='undefined'?ShopNames.has:nothing,...extra}
 }
 function home(g,t,b,extra){
  const c=context(t,b,extra),Z=b.claim.zone;
  Z?Rowhomes[Z.make](g,b,c):b.claim.block?BlockTypes.draw(g,b,c):HomeTypes.draw(g,b,c)
 }
 /* A new tile arrives in the fog, so it is built a few homes a frame. */
 function draw(t,group,list){t.pending={group,list}}
 function* raise(t){
  const {group,list}=t.pending;t.streets=streetsNear(t);yield;
  const g=new Mason.Builder(2),signs=[],cells=[0,1,2,3].map(i=>({t,list:[],level:2,x:t.i*128+32+64*(i%2),z:t.j*128+32+64*(i>>1),big:32,y0:1e9,y1:-1e9}));
  const put=(p,e,w,d,y0,y1,walk)=>{const o=addCol(p[0],p[1],w,d,Math.atan2(-e.u[1],e.u[0]),'tower');o.y0=y0;o.y1=y1;if(walk)o.walk=1;t.colO.push(o);return o};
  /* A flight of steps comes in as one block, d half its depth. Each step gets its own
     solid from the wall out, so feet go up them one by one (js/hero.js). */
  const solid=(p,e,w,d,y0,y1)=>{
   const rise=y1-y0;
   for(const [tall,first,each] of [[.19,.42,.27],[.17,.3,.3]]){ /* Rowhomes' stoop, PlaceTypes' steps */
    const n=Math.max(1,Math.round(rise/tall));if(Math.abs(2*d-first-(n-1)*each)>.004)continue;
    for(let i=0;i<n;i++){const k=(first+each*i)/2-d;put([p[0]+e.n[0]*k,p[1]+e.n[1]*k],e,w,(first+each*i)/2,y0-1,y1-rise*i/n,1)}
    return
   }
   put(p,e,w,d,y0-1,y1)
  };
  /* A porch lies inside the surveyed outline. The outline's walls end at `line` instead,
     walls stand where the house is drawn, and the porch gets a floor and its rails.
     front: the drawn walls; f: the one with the porch, which runs from u0 to u1 and
     `deep` out from f at height y; rails: [from,to,height,depth of its middle]. */
  const porch=b=>(line,n,front,f,[u0,u1],deep,y,rails)=>{
   const s=(x,z)=>(x-line[0])*n[0]+(z-line[1])*n[1],mine=new Map(b.rings[0].map((p,i,r)=>{const q=r[(i+1)%r.length];return [((p[0]+q[0])/2).toFixed(3)+','+((p[1]+q[1])/2).toFixed(3),[p,q]]}));
   t.colO=t.colO.filter(o=>{
    const w=o.fid===b.fid&&mine.get(o.x.toFixed(3)+','+o.z.toFixed(3));if(!w)return true;
    let [p,q]=w,a=s(...p),c=s(...q);if(a<=.01&&c<=.01)return true;
    rmCol(o);if(a>=-.01&&c>=-.01)return false;
    const m=a/(a-c),x=[p[0]+(q[0]-p[0])*m,p[1]+(q[1]-p[1])*m];if(a>0)p=x;else q=x;
    const v=addCol((p[0]+q[0])/2,(p[1]+q[1])/2,Math.hypot(q[0]-p[0],q[1]-p[1])/2,o.d,Math.atan2(p[1]-q[1],q[0]-p[0]),o.tag);v.y0=o.y0;v.y1=o.y1;v.fid=o.fid;t.colO.push(v);return false
   });
   const at=(u,d)=>[f.a[0]+f.u[0]*u+n[0]*d,f.a[1]+f.u[1]*u+n[1]*d],e={u:f.u,n};
   for(const v of front)put([(v.a[0]+v.b[0])/2,(v.a[1]+v.b[1])/2],v,v.w/2,.065,b.bottom,b.top).fid=b.fid;
   put(at((u0+u1)/2,deep/2),e,(u1-u0)/2,deep/2,b.bottom,y,1);
   for(const [a,c,h,d] of rails)if(c>a)put(at((a+c)/2,d),e,(c-a)/2,.09,y-.3,y+h)
  };
  const sign=(p,e,y,w,s)=>signs.push([p,e,y,w,s]);
  const specials=[];
  for(const b of list){
   if(b.claim.special){
    const S={t,b,name:b.claim.special,level:1,x0:Math.min(...b.rings[0].map(p=>p[0])),x1:Math.max(...b.rings[0].map(p=>p[0])),z0:Math.min(...b.rings[0].map(p=>p[1])),z1:Math.max(...b.rings[0].map(p=>p[1])),y0:b.base,y1:b.top};
    const L=new Mason.Builder(1);yield* Landmarks[S.name](L,b,t);S.far=L.mesh(S.name);group.add(S.far);specials.push(S);continue
   }
   const c=cells[(b.cx>=t.i*128+64?1:0)+(b.cz>=t.j*128+64?2:0)];c.list.push(b);b.reach=Math.max(...b.rings[0].map(p=>Math.max(Math.abs(p[0]-b.cx),Math.abs(p[1]-b.cz))));c.big=Math.max(c.big,Math.min(80,Math.max(Math.abs(b.cx-c.x),Math.abs(b.cz-c.z))+b.reach));c.y0=Math.min(c.y0,b.base);c.y1=Math.max(c.y1,b.top)
  }
  t.shops=[];t.stores=[];const walkIn=typeof Stores!=='undefined'&&Stores.on;let bays=[];const bay=walkIn?v=>bays.push(v):undefined;
  for(const c of cells){c.from=g.i.length;for(const b of c.list){
   if(typeof ShopNames!=='undefined'&&ShopNames.has(b.fid)){const boards=[];home(g,t,b,{block:solid,porch:porch(b),bay,sign:(...s)=>boards.push(s)});const l=ShopNames.fit(b,boards,Rebuild.surface);t.shops.push(...l);if(bays.some(v=>v.half))t.stores.push({t,c,b,bays,signs:l,named:1})}
   else{const k=signs.length;home(g,t,b,{block:solid,porch:porch(b),bay,sign});if(signs.length>k&&bays.some(v=>v.half))t.stores.push({t,c,b,bays,signs:signs.slice(k).map(([p,e,y,w,s])=>({x:p[0],z:p[1],y,w,e,g:s%14}))})}
   bays=[];yield}c.to=g.i.length}
  t.specials=specials;t.cells=cells.filter(c=>c.list.length);stats.homes+=list.length;t.pending=null;
  if(g.p.length){t.farIndex=new Uint32Array(g.i);t.far=yield* g.slowMesh('Homes far');group.add(t.far)}
  if(signs.length){const Q=new Quads();for(const q of signs){const [p,e,y,w,s]=q;if(typeof Chinatown==='undefined'||!Chinatown.sign(t,q))Q.add(p[0],y,p[1],Math.atan2(e.n[0],e.n[1]),w,w/8,s%14)}if(Q.p.length)group.add(Q.mesh())}
  for(const Z of ZONES)if(Z.make==='south'&&Math.floor(Z.x/128)===t.i&&Math.floor(Z.z/128)===t.j){const s=new Mason.Builder();street(s,Z);group.add(s.mesh('Street props'))}
 }
 /* leave out of the far mesh whatever a nearer version already draws */
 function hide(t){
  const keep=t.cells.filter(c=>!c.mesh),n=keep.reduce((a,c)=>a+c.to-c.from,0),I=t.far.geometry.index;let k=0;
  for(const c of keep){I.array.set(t.farIndex.subarray(c.from,c.to),k);k+=c.to-c.from}
  t.far.geometry.setDrawRange(0,n);t.far.visible=n>0;I.needsUpdate=true
 }
 const ghost=new T3.MeshBasicMaterial({colorWrite:false,depthWrite:false});
 let job=null;
 function* build(c,level){
  const g=new Mason.Builder(level),bays=[],bay=level?undefined:v=>bays.push(v);
  for(const b of c.list){home(g,c.t,b,{bay});yield}
  const m=yield* g.slowMesh(level?'Homes middle':'Homes close');m.userData.bays=bays;return m
 }
 function* detail(S){const g=new Mason.Builder(0);yield* Landmarks[S.name](g,S.b,null);return yield* g.slowMesh(S.name)}
 const drop=m=>{if(m){m.parent?.remove(m);m.geometry.dispose()}};
 const away=(o,p,x0,x1,z0,z1)=>Math.hypot(Math.max(x0-p.x,0,p.x-x1),Math.max(z0-p.z,0,p.z-z1),Math.max(0,(p.y??0)-o.y1));
 function swap(o,mesh,level){
  if(o.far){ /* close up, the simple version only casts the shadow */
   o.far.material=level?Mason.material():ghost;drop(o.mesh);o.mesh=mesh;if(mesh)mesh.castShadow=false}
  else{drop(o.mesh);o.mesh=mesh;}
  o.level=level;if(mesh)o.t.group.add(mesh);if(o.list)hide(o.t)
 }
 function update(tiles,p,all){
  // From a fast car nobody sees the doorbells: no closest version, and nothing better for what lies behind.
  const quick=typeof Pace==='undefined'?0:clamp((Pace.speed-18)/14),close=CLOSE*(1-quick),[vx,vz]=quick?Pace.v:[0,0];
  const passed=c=>quick&&(c.x-p.x)*vx+(c.z-p.z)*vz< -45*Pace.speed;
  const alive=o=>{const t=o.t||o;return tiles.get(tkey(t.i,t.j))===t};
  const wanted=()=>{
   let best=null,score=1e9;
   for(const t of tiles.values()){
    if(t.pending){const d=Math.hypot(t.i*128+64-p.x,t.j*128+64-p.z)-90,v=Math.max(0,d)*.25;if(v<score){score=v;best={o:t,tile:1,d}}continue}
    if(t.cells)for(const c of t.cells){
     const d=away(c,p,c.x-c.big,c.x+c.big,c.z-c.big,c.z+c.big),s=k=>c.level<=k?SLACK:0;
     const want=d<close+(quick===1?0:s(0))?0:d<MIDDLE+s(1)?1:2;c.want=want;
     if(want===c.level||quick&&(want<c.level?passed(c):want===1&&c.level===0))continue;
     if(want===2){swap(c,null,2);continue}
     const v=d+(want?40:0);if(v<score){score=v;best={o:c,level:want,d}}
    }
    if(t.specials)for(const S of t.specials){
     const d=away(S,p,S.x0,S.x1,S.z0,S.z1),want=d<150+(S.level?0:30)?0:1;
     if(want===S.level)continue;
     if(want){swap(S,null,1);continue}
     if(d<score){score=d;best={o:S,level:0,d}}
    }
   }
   return best
  };
  const start=performance.now(),most=quick&&!all?Math.max(2,Math.min(BUDGET*1.6,Pace.left())):0;
  for(;;){
   if(job&&!alive(job.o))job=null;
   if(!job){const w=wanted();if(!w)break;job={...w,it:w.tile?raise(w.o):w.o.b?detail(w.o):build(w.o,w.level)}}
   const now=all&&(job.tile||job.d<CLOSE);
   let r;do r=job.it.next();while(!r.done&&(now||performance.now()-start<(most||(job.tile?BUDGET*1.6:BUDGET))));
   if(r.done){if(!job.tile)swap(job.o,r.value,job.level);stats.built++;job=null;if(!all&&performance.now()-start>BUDGET*.6)break}
   else break
  }
  if(typeof ShopNames!=='undefined')ShopNames.update(tiles,p,all);
  const ms=performance.now()-start;stats.ms=ms;if(!all)stats.worst=Math.max(stats.worst,ms)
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
 return {claim,draw,update,ZONES,stats}
})();
