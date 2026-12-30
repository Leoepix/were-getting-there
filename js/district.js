/* Local streets have no transit indices. The original graph remains the authority
   for scheduled vehicles, grade separation, missions and parking spawns. */
'use strict';
const District = (() => {
  const enabled = !/[?&](originalCity|bake|nojoin|noramp)\b/.test(location.search);
  const data = DISTRICTS, removed = new Set(enabled ? data.remove : []);
  const factor=typeof CityScale==='undefined' ? 1 : CityScale.factor;
  if (enabled && factor!==1) {
    const f = factor, tiles = {};
    for (const road of data.roads) for (const p of road[3]) { p[0]*=f; p[1]*=f; }
    for (const list of Object.values(data.tiles)) for (const site of list) {
      site[0]*=f; site[1]*=f;
      const k=tkey(Math.floor(site[0]/TILE), Math.floor(site[1]/TILE));
      (tiles[k] ||= []).push(site);
    }
    data.tiles=tiles;
  }
  const cells = new Map(), runs = new Map(), roads = [];
  // Skip unrelated tiles, including adjacent owners of long street runs.
  const active=new Set();
  function activate(x,z) {
    const i=Math.floor(x/TILE), j=Math.floor(z/TILE);
    for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++) active.add(tkey(a,b));
  }
  if(enabled) {
    for (const id of [...removed,...Object.keys(data.dress)]) {
      const [x,z]=id.split(',').map(Number);
      activate(x*factor/100,z*factor/100);
    }
    for (const k in data.tiles) active.add(+k);
  }
  function push(map,k,item) {
    if (!map.has(k)) map.set(k,[]);
    map.get(k).push(item);
  }
  if (enabled) for (const [name,kind,dir,p,w] of data.roads) {
    const r = new Road(name,5,p);
    Object.assign(r,{w,kind,dir,i:-1-roads.length});
    roads.push(r);
    for (let i=1;i<p.length;i++) {
      const [x,z]=p[i-1], [X,Z]=p[i], dx=X-x, dz=Z-z, len=Math.hypot(dx,dz);
      if (!len) continue;
      const seg={r,x,z,dx,dz,len,s:r.cum[i-1]};
      for(let a=Math.floor((Math.min(x,X)-7)/32);a<=Math.floor((Math.max(x,X)+7)/32);a++)
        for(let b=Math.floor((Math.min(z,Z)-7)/32);b<=Math.floor((Math.max(z,Z)+7)/32);b++)
          push(cells,a*8192+b,seg);
      const n=Math.ceil(len/32);
      for(let j=0;j<n;j++) {
        const mid=(j+.5)/n;
        activate(x+dx*mid,z+dz*mid);
        push(runs,tkey(Math.floor((x+dx*mid)/TILE),Math.floor((z+dz*mid)/TILE)),[r,seg.s+len*j/n,seg.s+len*(j+1)/n]);
      }
    }
  }
  function neighbors(x,z,radius,visit) {
    const seen=new Map();
    for(const e of cells.get(fkey(x,z))||[]) {
      const t=clamp(((x-e.x)*e.dx+(z-e.z)*e.dz)/(e.len*e.len));
      const d=Math.hypot(x-e.x-t*e.dx,z-e.z-t*e.dz);
      if(d<=radius && !(seen.get(e.r)?.d<=d)) seen.set(e.r,{d,s:e.s+t*e.len});
    }
    for(const [r,q] of seen) visit(r,q.d,q.s);
  }
  // Knit also marks small terrain corrections as fill (4). Only accept
  // ground/fill spans flush with the terrain, never cuts or bridge ramps.
  function surface(r,s){
    if(!r.lifted(s))return true;
    if(!r.K || r.K.length<2)return false;
    const i=clamp(Math.floor(s/RS),0,r.K.length-2);
    if((r.K[i] && r.K[i]!==4) || (r.K[i+1] && r.K[i+1]!==4))return false;
    const p=r.pos(s);
    return Math.abs(r.hs(s)-terr(p.x,p.z))<=.35;
  }
  function near(x,z,pad=0,drive=false,skip) {
    const bucket=cells.get(fkey(x,z));
    if (!bucket) return null;
    let best=null;
    for (const e of bucket) {
      if (e.r.i===skip || drive && e.r.kind==='walk') continue;
      const t=clamp(((x-e.x)*e.dx+(z-e.z)*e.dz)/(e.len*e.len));
      const d2=(x-e.x-t*e.dx)**2+(z-e.z-t*e.dz)**2;
      if (d2<(e.r.w+pad)**2 && (!best || d2<best.d2))
        best={r:e.r,d2,d:Math.sqrt(d2),s:e.s+t*e.len};
    }
    return best;
  }
  const key=L=>Math.round(L.x*100/factor)+','+Math.round(L.z*100/factor);
  function style(L,id) {
    const name=data.names[id], q=hash2(Math.round(L.x*10),Math.round(L.z*10));
    const loft=/INDUSTRIAL|NAVY_YARD|GRAYS_FERRY|BREWERYTOWN|NICETOWN|TIOGA/.test(name);
    const stone=/RITTENHOUSE|LOGAN_SQUARE|FAIRMOUNT|SPRING_GARDEN|STRAWBERRY/.test(name);
    const historic=/OLD_CITY|SOCIETY_HILL|QUEEN_VILLAGE|WASHINGTON_SQUARE/.test(name);
    const glass=/CENTER_CITY|LOGAN_SQUARE|RITTENHOUSE/.test(name) && L.h>16;
    const palette=glass?['#748896','#8c969c','#5f7280']:stone?['#98735c','#b49978','#a87866','#a69586']:
      historic?['#934939','#9c5442','#884136','#ad6851']:loft?['#805147','#994e36','#a68671','#786d63']:
      id<28?['#934635','#aa644b','#c79b74','#874035','#c6ad93']:['#86503c','#a36144','#917766','#9c4933','#ba8561'];
    L.district=name;
    L.c=palette[Math.floor(q*palette.length)];
    L.trim=historic?'#eee0c4':stone?'#d1c5ae':loft?'#514e49':q>.5?'#d6ceba':'#4e605a';
    L.lit=loft?.13+.38*q:glass?.4+.48*q:historic?.18+.54*q:.19+.62*q;
    if (L.k==='infill') {
      const use=L.landUse;
      L.st=use==='mixed'||use==='retail'?1:glass?4:loft||use==='industrial'?2:stone?8:0;
    }
  }
  // Terrain, the numbered lanes and the baked railway alignment are static
  // for this session. Recheck mutable keep-outs and interactions on every
  // visit. No geometry, colliders or destructible objects live in this cache.
  const suitability=new WeakMap();
  function plan(T) {
    if (!enabled) return;
    const k=tkey(T.i,T.j);
    if (!active.has(k)) return;
    T.local=runs.get(k);
    T.lots=T.lots.filter(L=>{
      const id=key(L);
      if (removed.has(id) && !L.church && (L.k==='row'||L.k==='big')) return false;
      if (data.dress[id]!==undefined) style(L,data.dress[id]);
      return true;
    });
    const points=spotsByTile.get(k)||[];
    for (const site of data.tiles[k]||[]) {
      const [x,z,w,d,ry,fl,id,nm]=site;
      const memo=suitability.get(site);
      if (memo===false) continue;
      const landUse=LandUse.type(x,z);
      if (keepNear(x,z,-1)) continue;
      if (!memo && (landUse==='open'||inPark(x,z)||isWater(x,z)||overCut(x,z,1))) {
        suitability.set(site,false); continue;
      }
      const radius=Math.hypot(w,d)/2+1.42;
      if (points.some(([a,b])=>Math.abs(x-a)<radius && Math.abs(z-b)<radius &&
          obbHit([x,z,w/2,d/2,ry],[a,b,1,1,0]))) continue;
      const L={x,z,w,d,ry,fl,h:fl*3.05+.4,k:'infill',H:hoodAt(x,z),landUse,n:0,q:Math.floor(hash2(x*10,z*10)*9999),shop:-1};
      if (!memo) {
        const usable=!lotOnRail(L,.85);
        suitability.set(site,usable);
        if (!usable) continue;
      }
      style(L,id);
      if(nm) { L.st=1; L.nm=nm; }
      const shape=data.rear?.[key(L)];
      if(shape){
        // Both volumes stay strictly inside the original clearance envelope.
        // Keep the street-facing plane fixed as the back wall moves forward.
        const c=Math.cos(ry),s=Math.sin(ry),depth=d*.33;
        L.x+=s*depth/2; L.z+=c*depth/2; L.d-=depth;
        L.rear=shape;L.yard=depth;
        if(shape!=='yard'){
          const u=(shape==='left'?-1:shape==='right'?1:0)*w*.2,v=-(d-depth)/2;
          const wing={...L,k:'wing',x:x+c*u+s*v,z:z-s*u+c*v,w:w*.6,d:depth-.025,
            h:Math.min(6.5,L.h-.45),st:0,nm:null,rear:null,yard:0};
          T.lots.push(wing);
        }
      }
      T.lots.push(L);
    }
    T.cars=T.cars.filter(([x,z])=>!near(x,z,2.3));
    T.lamps=T.lamps.filter(([x,z])=>!near(x,z,.25));
    T.poles=T.poles.filter(([i,s])=>{
      const r=ROADS[i],p=r.pos(s,r.w+.55);
      return !near(p.x,p.z,.25);
    });
  }
  const asphalt={walk:'#ab9077',alley:'#57514c',service:'#49494a',small:'#424045',local:'#3d3e40',avenue:'#343539'};
  // Mark only entrances on the same deck. Keep the stop bar upstream
  // of the crossing, including when the surveyed line runs backwards.
  function entrance(g,r,end,sign){
    if(r.len<22 || r.kind==='alley' || r.kind==='walk' || r.kind==='service')return;
    const p=r.pos(end);
    let setback=0;
    const check=(other,d,s)=>{
      if(other===r || other.gone || !other.c || !surface(other,s) ||
          Math.abs(other.hs(s)-r.hs(end))>.4 || d>1.5 ||
          Math.abs(Math.sin(r.ang(end)-other.ang(s)))<.52)return;
      if(other.kind && other.w<=r.w)return;
      setback=Math.max(setback,other.w+.55);
    };
    Knit.near(-1,p.x,p.z,1.5,check);
    District.neighbors(p.x,p.z,1.5,check);
    if(!setback || setback+2.5>r.len/2)return;
    const paint=(distance,span,a,b)=>{
      const s=end+sign*distance;
      roadStrip(g,r,s-span/2,s+span/2,a,b,.072,'#d6d1bc');
    };
    for(let a=-r.w+.2;a+.3<r.w;a+=.62)paint(setback+.6,1.12,a,a+.3);
    const dir=oneWay(r);
    if(!dir || dir===-sign)paint(setback+1.65,.16,dir||sign>0?-r.w+.12:0,dir||sign<0?r.w-.12:0);
  }
  // Cache the keep-outs for turn mouths on each road. The projected half
  // width grows for an oblique crossing. Separate decks never cut the curb.
  const mouths=new WeakMap();
  function openings(r){
    if(mouths.has(r))return mouths.get(r);
    const ranges=[];
    const add=(other,d,s,t)=>{
      if(other===r||other.gone||!other.c||d>1.6||!surface(other,s)||
          Math.abs(other.hs(s)-r.hs(t))>.55)return;
      const sine=Math.abs(Math.sin(other.ang(s)-r.ang(t)));
      if(sine<.36)return;
      const reach=(other.w+.48+r.w*Math.sqrt(1-sine*sine))/sine;
      ranges.push([t-reach,t+reach]);
    };
    for(const t of stations(r)){
      const p=r.pos(t),visit=(q,d,s)=>add(q,d,s,t);
      neighbors(p.x,p.z,1.6,visit);
      Knit.near(-1,p.x,p.z,1.6,visit);
    }
    ranges.sort((a,b)=>a[0]-b[0]);
    mouths.set(r,ranges);
    return ranges;
  }
  let crossingStations;
  function stations(r){
    if(!crossingStations){
      crossingStations=new Map();
      for(const [i,a,j,b] of JUNCTIONS.links){
        if(i<roads.length)push(crossingStations,i,a);
        if(j<roads.length)push(crossingStations,j,b);
      }
    }
    return new Set([0,r.len,...(crossingStations.get(-1-r.i)||[])]);
  }
  function clearSpans(start,end,gaps,draw){
    for(const [lo,hi] of gaps){
      if(hi<=start)continue;
      if(lo>=end)break;
      if(lo>start+.1)draw(start,lo);
      start=Math.max(hi,start);
      if(start>=end)return;
    }
    if(end>start+.1)draw(start,end);
  }
  function pave(T,g,detail) {
    if (!T.local) return;
    for (const [r,start,end] of T.local) {
      const w=r.w, sidewalk=r.kind==='alley'?.16:.56;
      const strip=(a,b,y,col)=>roadStrip(g,r,start,end,a,b,y,col);
      if(detail && Gfx.q!==Gfx.L.lite) {
        if(start===0)entrance(g,r,0,1);
        if(end>=r.len-.001)entrance(g,r,r.len,-1);
      }
      if (!detail) strip(-w,w,.052,asphalt[r.kind]);
      else if(Gfx.q===Gfx.L.lite || r.kind==='walk'){
        for(const s of [-1,1])strip(Math.min(s*w,s*(w+sidewalk)),Math.max(s*w,s*(w+sidewalk)),.038,r.kind==='walk'?'#8b6554':'#948f86');
      }else clearSpans(start,end,openings(r),(lo,hi)=>{
        for(const s of [-1,1]){
          const a=s*w,b=s*(w+sidewalk);
          roadStrip(g,r,lo,hi,Math.min(a,b),Math.max(a,b),.038,'#948f86');
          if(sidewalk>.3)roadStrip(g,r,lo,hi,Math.min(a,a+s*.11),Math.max(a,a+s*.11),.065,'#b4afa5');
        }
        if(w>2.2 && !oneWay(r) && hi-lo>5)
          for(const s of [-1,1])roadStrip(g,r,lo+.45,hi-.45,s*.1-.035,s*.1+.035,.069,'#dbb657');
      });
    }
  }
  function signs(T,g,list) {
    if (!T.local || Gfx.q===Gfx.L.lite) return;
    const seen=new Set();
    for(const [r,start] of T.local) {
      if (start || !r.n || seen.has(r.n) || r.len<12 || seen.size>=5) continue;
      const p=r.pos(5,r.w+.32), {x,z}=p;
      if (near(x,z,.2) || solidAt(x,z,.24) || inTheWay(x,z,.32,2) ||
          Route.hit(x,z,.4) || overCut(x,z,.3) || isWater(x,z)) continue;
      const y=terr(x,z);
      g.bx(x,y-.1,z,.075,2.98,.075,'#6b7477');
      list.push({x,y:y+2.74,z,ry:r.ang(5)+Math.PI/2,n:r.n});
      seen.add(r.n);
    }
  }
  // Street-facing modules share the tile's material, light mask and damage
  // pass. Dimensions are in the lot's local coordinates, front at +Z.
  function frontage(g,L,panel){
    const {w,d,h,q,trim,district:name}=L,z=d/2;
    const iron='#323636',sand='#c3ae91',cream='#d5cabb';
    const loft=L.st===2,shop=L.st===1;
    const course=(y,c=trim)=>panel(0,y,z+.145,w-.08,.115,c);
    const post=(x,y,high,depth,c)=>g.bx(x,y,z+depth,.075,high,.075,c);
    if(loft){
      // Piered factory bays and clerestories.
      const bays=Math.max(1,Math.floor(w/3.4));
      for(let i=0;i<bays;i++){
        const x=w*((i+.5)/bays-.5);
        panel(x,h-1.25,z+.11,w/bays*.75,.65,'#526574');
        panel(x,h-1.25,z+.12,.08,.68,iron);
      }
      if(q%4===0)g.bx(w*.27,h,-d*.14,.5,2.25,.5,'#774838');
      return;
    }
    if(shop){
      // Transom, timber mullions and a kick plate beneath the display.
      panel(w*.18,.38,z+.19,w*.49,.34,trim);
      panel(w*.18,2.08,z+.19,w*.49,.065,iron);
      if(/CHINATOWN/.test(name)){
        course(3,'#994133');
        g.box(0,3.22,z+.21,w*.96,.13,.54,'#285c52',{rx:.18});
        for(const s of [-1,1])g.box(s*w*.42,3.28,z+.24,w*.15,.095,.52,'#285c52',{rz:s*.3});
      }else if(/PASSYUNK|BELLA_VISTA|PENNSPORT/.test(name)){
        for(let j=-2;j<=2;j++)panel(j*w*.16,2.54,z+.56,w*.078,.19,cream);
      }else if(q%3===0){
        g.box(w*.38,3.35,z+.29,.08,.85,.56,trim);
        g.box(w*.38,3.85,z+.26,.055,.06,.55,iron);
      }
      return;
    }
    if(h>21)return;
    if(/OLD_CITY|SOCIETY_HILL|QUEEN_VILLAGE|WASHINGTON_SQUARE/.test(name)){
      course(h-.42);
      for(let i=-2;i<=2;i++)panel(w*.17*i,h-.28,z+.16,.12,.16,cream);
      for(const side of [-1,1])post(-w*.25+side*.49,.15,2.06,.16,cream);
      panel(-w*.25,2.35,z+.16,.94,.21,'#64797b');
    }else if(/RITTENHOUSE|FAIRMOUNT|SPRING_GARDEN|STRAWBERRY_MANSION/.test(name)){
      // Brownstone stoop and iron balustrades.
      for(const side of [-1,1]){
        const x=-w*.25+side*.5;
        post(x,.15,.77,.38,iron);
        g.box(x,.96,z+.23,.05,.055,.47,iron,{rx:.32});
      }
      panel(-w*.25,2.51,z+.18,1.06,.19,sand);
    }else if(/NORTH_CENTRAL|YORKTOWN|HARTRANFT|LUDLOW/.test(name) && q%3===0){
      for(let j=1;j<Math.min(4,L.fl);j++){
        const y=j*3.05+.15;
        g.box(0,y,z+.22,w*.8,.1,.46,iron);
        panel(0,y+.75,z+.465,w*.8,.08,iron);
        for(const s of [-1,1])post(s*w*.39,y,.8,.42,iron);
        g.box(0,y+1.51,z+.4,.064,3.14,.075,iron,{rz:j%2?.31:-.31});
      }
    }else if(/POINT_BREEZE|NEWBOLD|BREWERYTOWN|FRANCISVILLE/.test(name) && q%4===0){
      panel(-w*.26,h/2,z+.04,w*.47,h-.14,'#454c51');
      for(let j=1;j<L.fl;j++)panel(-w*.26,3.05*j+1.48,z+.08,w*.32,1.88,'#8296a1');
      course(2.85,iron);
    }else if(q%4===1){
      g.box(0,2.58,z+.23,w*.94,.125,.56,trim,{rx:.12});
      for(const s of [-1,1])post(s*w*.43,0,2.55,.43,trim);
      panel(w*.22,.89,z+.46,w*.44,.1,trim);
    }
  }
  function furnishings(g,L,panel){
    const {w,d,h,q,yard}=L,f=d/2,shop=L.st===1;
    const cool=/NAVY_YARD|INDUSTRIAL|NICETOWN/.test(L.district);
    const lamp=cool?'#b8dfe1':q%4?'#f9c77a':'#fee7bd';
    if(q%4===0){
      // Vertical utility conduit, meter and patched base course.
      const x=w*.415;
      panel(x,1.75,f+.17,.042,3.5,'#686766');
      panel(x,1.34,f+.18,.21,.25,'#848781');
      panel(w*.11,.22,f+.095,w*.36,.24,q%8?'#716863':'#726865');
    }
    if(shop && q%5===0){
      // Open produce boxes stay inside the awning line.
      const x=w*.225;
      g.bx(x,.08,f+.28,.77,.59,.42,'#986742');
      for(let j=0;j<3;j++)panel(x,.2+j*.17,f+.498,.77,.035,'#573e2a');
      for(let j=-1;j<=1;j++)g.box(x+.235*j,.7,f+.28,.2,.13,.3,
        ['#c54c2c','#85a44a','#e9a237'][j+1]);
    }
    if(yard && L.rear!=='center'){
      const side=L.rear==='left'?1:-1;
      const x=w*(L.rear==='yard'?.31:.32)*side;
      const z=-f-yard*.65;
      if(q%3===0){
        g.bx(x,.05,z,.43,.69,.42,q%2?'#33645a':'#305680');
        g.box(x,.76,z,.47,.08,.46,'#283d40');
      }else if(q%3===1){
        g.bx(x,.045,z,.5,.49,.46,'#99988c');
        g.box(x,.54,z,.36,.024,.33,'#515658');
      }
      if(q%2===0){
        g.bx(side*(w/2-.05),.04,-f-yard*.5,.064,1.24,yard-.08,'#70553f');
        for(const y of [.27,1.12])g.box(side*(w/2-.1),y,-f-yard*.5,.06,.078,yard-.08,'#483c32');
      }
    }
    if(q%6===1 && !yard){
      // Faded bands and overpaint on otherwise blank service walls.
      for(let i=0;i<4;i++)panel((i-1.5)*w*.156,1.26+.16*(i%2),-f-.099,w*.142,.38,
        ['#957467','#796565','#a48c72','#796565'][i]);
    }
    if(!shop && q%3===0){
      panel(-w*.25,2.36,f+.205,.33,.135,lamp,.82);
      if(h>7 && q%2)panel(w*.2,4.55,f+.19,.58,.95,lamp,.46);
    }
    if(cool || q%7===0){
      g.box(0,2.86,-f-.14,.65,.13,.22,'#36393a');
      panel(0,2.8,-f-.26,.49,.07,lamp,.9);
    }
  }
  function detail(T,g,close) {
    const transform=new T3.Matrix4();
    // Flush details have one exposed face. Keep real volumes for projecting
    // steps, canopies, bays and rooftop features that affect the silhouette.
    const panel=(x,y,z,w,h,color,glow=0)=>{
      const a=x-w/2,b=x+w/2,lo=y-h/2,hi=y+h/2;
      if(z>0) g.quad([a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z],color,glow);
      else g.quad([b,lo,z],[a,lo,z],[a,hi,z],[b,hi,z],color,glow);
    };
    const lite=Gfx.q===Gfx.L.lite || Gfx.q===Gfx.L.phone;
    for(const L of T.lots) {
      if (L.model || L.k==='wing' || !L.district || (L.k!=='infill' && (!close || lite))) continue;
      const {w,d,h,trim,q,district}=L, f=d/2;
      g.base=transform.makeRotationY(L.ry).setPosition(L.x,L.y,L.z);
      if (!close) {
        if (L.k==='infill') {
          panel(0,h-.12,f+.035,w,.25,trim);
          if (h>15) {
            const tower=h>24 && w>5,cap=Math.min(4,h*.12);
            g.bx(0,h,0,w*.65,cap,d*.63,L.c);
            if(tower){
              const crown=q%4;
              g.bx(0,h+cap,0,w*.45,1.5+crown,d*.45,trim);
              const roof=h+cap+1.5+crown;
              if(crown===2)g.bx(0,roof,0,.18,3,.18,'#888d94');
              if(!lite){
                if(crown===3){
                  g.box(0,roof+.9,0,w*.32,.12,d*.42,trim,{rz:.36});
                  for(const x of [-1,1])g.bx(x*w*.13,roof,0,.13,x<0?.55:1.28,.13,trim);
                }else if(crown===1){
                  for(let j=0;j<3;j++)g.bx(0,roof+j*.65,0,w*(.38-j*.1),.65,d*(.36-j*.09),L.c);
                }else if(crown===0){
                  for(const x of [-1,1])g.bx(x*w*.13,roof,0,w*.17,.8,d*.24,'#555e64');
                }
                if(crown===2)g.box(0,roof+3,0,.22,.23,.22,'#ff4827',{glow:1.5});
              }
              g.box(0,h+cap-.18,0,w*.665,.18,d*.65,'#debc81',{glow:.58});
            }
          }
          else if(!lite && q%9===2 && L.st!==2 && w>3.1){
            g.box(0,h+.24,0,w*.83,.08,d*.63,'#796350');
            for(const s of [-1,1])g.box(0,h+.62,s*d*.3,w*.83,.09,.07,'#474747');
          }else if (!lite && q%3===0) g.bx(-w*.28,h,-d*.27,.4,.78,.51,'#744137');
        }
        continue;
      }
      if (L.k!=='infill') {
        panel(0,h-.48,f+.12,w*.96,.095,trim);
        continue;
      }
      const shop=L.st===1, accent=/CHINATOWN|BELLA_VISTA|PASSYUNK/.test(district)?'#ae392b':
        ['#2b554d','#78383a','#274765','#bc8334'][q%4];
      panel(-w*.25,1.07,f+.085,.84,2.14,accent);
      if (lite) continue;
      frontage(g,L,panel);
      furnishings(g,L,panel);
      panel(-w*.25,2.22,f+.13,1.04,.14,trim);
      panel(w*.19,1.56,f+.11,w*.37,1.28,q%3?'#2e3842':'#edbc78',q%3?0:.54);
      // Keep the rear treatments flush with the shell so that service
      // vehicles still fit in narrow lanes. Reuse the tile geometry batch.
      if(!lite && q%5===2){
        panel(-w*.29,2.48,-f-.06,.32,.14,'#f9ce84',1.2);
        panel(w*.29,1.62,-f-.065,.42,.58,'#484e4f');
        panel(w*.29,1.66,-f-.075,.3,.26,'#80827c');
      }
      if(L.rear==='center'){
        for(const s of [-1,1])g.box(s*w*.4,.015,-f-L.yard/2,w*.2-.045,.04,L.yard-.04,'#656353');
      }else if(L.yard){
        const span=L.rear==='yard'?w:w*.4;
        const u=L.rear==='yard'?0:(L.rear==='left'?1:-1)*w*.3;
        const back=-f-L.yard;
        g.box(u,.015,-f-L.yard/2,span-.06,.04,L.yard-.04,q%2?'#706b61':'#595e45');
        // A low planter leaves the rear access and adjoining alleys open.
        if(span>1.6)g.bx(u+span*.27,0,back+.25,span*.36,.36,.35,'#565f3d');
        if(q%3===1)panel(u,1,-f-.03,Math.min(.8,span-.1),2,accent);
      } else if (L.st===2 || (q%5===1 && w>=3)) {
        const bay=Math.min(4,w-.36),top=L.st===2?2.95:2.24;
        panel(0,top/2,-f-.055,bay,top,'#555956');
        g.box(0,top,-f-.06,bay+.16,.15,.14,trim);
        panel(0,top*.69,-f-.085,bay*.83,.19,'#293436');
      } else if (/OLD_CITY|SOCIETY_HILL|QUEEN_VILLAGE/.test(district)) {
        for(const side of [-1,1]) panel(w*(.19+side*.24),1.56,f+.13,w*.09,1.4,accent);
        g.box(w*.19,.88,f+.09,w*.43,.11,.2,trim);
      } else if (q%6===2 && !shop && h>6) {
        g.box(w*.18,4.46,f+.085,w*.46,1.51,.22,'#37454b');
        g.box(w*.18,5.25,f+.1,w*.51,.14,.26,trim);
      }
      if(/FAIRMOUNT|SPRING_GARDEN|STRAWBERRY_MANSION/.test(district)){
        panel(0,2.86,f+.07,w*.98,.19,trim);
        panel(0,h-.65,f+.04,w*.98,.13,trim);
      }else if(/PASSYUNK|PENNSPORT|BELLA_VISTA|WHITMAN/.test(district) && !shop){
        g.box(-w*.22,2.41,f+.24,1.35,.09,.59,q%2?accent:trim,{rx:.16});
        if(q%2)panel(0,.33,f+.03,w,.66,'#978e81');
      }else if(L.st===2){
        panel(-w*.39,h*.48,f+.04,.2,h*.92,trim);
        panel(w*.39,h*.48,f+.04,.2,h*.92,trim);
      }else if(h>24 && w>5){
        for(let i=-1;i<=1;i++)panel(i*w*.32,h*.51,f+.07,.14,h*.94,trim);
      }
      if (shop) {
        g.box(0,2.68,f+.24,w*.96,.17,.57,accent,{rx:.18});
        const lantern=/CHINATOWN|BELLA_VISTA/.test(district);
        const bulb=lantern?'#ff7450':q%3?'#ffce83':'#a9e1f4';
        g.box(0,2.87,f+.06,w*.8,.12,.12,bulb,{glow:q%5?.92:.24});
        if(lantern || q%4===2){
          g.bx(w*.39,2.25,f+.32,.17,.72,.21,bulb,{glow:1.4});
          g.box(w*.39,3,f+.18,.1,.08,.42,trim);
        }
        if(q%3===1)for(const u of [-.36,-.12,.12,.36])
          panel(w*u,2.61,f+.535,w*.1,.15,trim);
      } else {
        g.bx(-w*.25,-.17,f+.2,1.12,.36,.42,'#867d72');
        if (!L.yard && q%4===0 && L.st!==2 && !(q%5===1 && w>=3)) g.bx(w*.24,0,-f-.13,.47,.83,.36,'#455447');
      }
    }
    g.base=null;
  }
  // Merge only adjoining low-rise fronts on the same building line.
  // The full instanced layer remains authoritative for damage and repair.
  function blocks(T,rows){
    if(!T.local || rows.length<20)return;
    const far=new Batch();
    let last,merged=0,i=0;
    for(const L of T.lots){
      if(L.model||L.k==='house'||L.k==='civic')continue;
      const q=rows[i++];
      if(L.k!=='infill' || L.h>19){far.b.push(q);last=null;continue}
      if(last && last[6]===q[6] && Math.abs(last[5]-q[5])<.1 &&
          Math.abs(last[1]+last[4]-q[1]-q[4])<.65 && last[3]<36){
        const dx=q[0]-last[0],dz=q[2]-last[2],c=Math.cos(q[6]),s=Math.sin(q[6]);
        const along=dx*c-dz*s,across=dx*s+dz*c;
        const gap=Math.abs(along)-(q[3]+last[3])/2;
        if(Math.abs(across)<.04 && Math.abs(gap)<.09){
          const shift=Math.sign(along)*(q[3]+gap)/2;
          last[0]+=shift*c;last[2]-=shift*s;last[3]+=q[3]+gap;
          const y=Math.min(q[1],last[1]);
          last[4]=Math.max(last[1]+last[4],q[1]+q[4])-y;last[1]=y;
          merged++;continue;
        }
      }
      last=q.slice();far.b.push(last);
    }
    if(merged<rows.length*.08)return;
    const group=new T3.Group();
    far.build(group);
    group.children[0].renderOrder=-1;
    group.visible=false;
    return group;
  }
  function lod(T,d){
    if(!T.blocks)return;
    // Phone presets stream a smaller radius than the desktop transition.
    const compact=Gfx.q===Gfx.L.phone || Gfx.q===Gfx.L.lite;
    const threshold=compact?(T.blocks.visible?1.9:2.15):(T.blocks.visible?2.65:3);
    const far=!T.blocks.damaged && d>threshold;
    T.blocks.visible=far;
    T.shell.visible=!far;
  }
  function audit() {
    let infill=0,restyled=0,segments=0;
    for(const t of Tiles.values()) {
      segments+=t.local?.length||0;
      for(const l of t.lots) if(l.k==='infill') infill++; else if(l.district && l.k!=='wing') restyled++;
    }
    return {infill,restyled,segments};
  }
  return {cells,roads,runs,clearSpans,surface,near,neighbors,plan,pave,detail,signs,blocks,lod,audit};
})();
