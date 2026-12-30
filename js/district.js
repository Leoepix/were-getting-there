/* Local streets have no transit indices. The original graph remains the authority
   for scheduled vehicles, grade separation, missions and parking spawns. */
'use strict';
const District = (() => {
  const enabled = !/[?&](originalCity|bake|nojoin|noramp)\b/.test(location.search);
  const data = DISTRICTS, removed = new Set(enabled ? data.remove : []);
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
      activate(x/100,z/100);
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
  function near(x,z,pad=0,drive=false) {
    const bucket=cells.get(fkey(x,z));
    if (!bucket) return null;
    let best=null;
    for (const e of bucket) {
      if (drive && e.r.kind==='walk') continue;
      const t=clamp(((x-e.x)*e.dx+(z-e.z)*e.dz)/(e.len*e.len));
      const d2=(x-e.x-t*e.dx)**2+(z-e.z-t*e.dz)**2;
      if (d2<(e.r.w+pad)**2 && (!best || d2<best.d2))
        best={r:e.r,d2,d:Math.sqrt(d2),s:e.s+t*e.len};
    }
    return best;
  }
  const key=L=>Math.round(L.x*100)+','+Math.round(L.z*100);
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
    L.lit=.19+.62*q;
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
        const usable=!lotInRoad(L) && !lotOnRail(L,.85);
        suitability.set(site,usable);
        if (!usable) continue;
      }
      style(L,id);
      if(nm) { L.st=1; L.nm=nm; }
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
  function pave(T,g,detail) {
    if (!T.local) return;
    for (const [r,start,end] of T.local) {
      const w=r.w, sidewalk=r.kind==='alley'?.16:.56;
      const strip=(a,b,y,col)=>roadStrip(g,r,start,end,a,b,y,col);
      if (!detail) strip(-w,w,.052,asphalt[r.kind]);
      else for(const sign of [-1,1]) {
        const a=sign*w,b=sign*(w+sidewalk);
        strip(Math.min(a,b),Math.max(a,b),.038,r.kind==='walk'?'#8b6554':'#948f86');
      }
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
      if (!L.district || (L.k!=='infill' && (!close || lite))) continue;
      const {w,d,h,trim,q,district}=L, f=d/2;
      g.base=transform.makeRotationY(L.ry).setPosition(L.x,L.y,L.z);
      if (!close) {
        if (L.k==='infill') {
          panel(0,h-.12,f+.035,w,.25,trim);
          if (h>15) g.bx(0,h,0,w*.65,Math.min(4,h*.12),d*.63,L.c);
          else if (!lite && q%3===0) g.bx(-w*.28,h,-d*.27,.4,.78,.51,'#744137');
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
      panel(-w*.25,2.22,f+.13,1.04,.14,trim);
      panel(w*.19,1.56,f+.11,w*.37,1.28,q%3?'#2e3842':'#edbc78',q%3?0:.54);
      // Keep the rear treatments flush with the shell so that service
      // vehicles still fit in narrow lanes. Reuse the tile geometry batch.
      if (L.st===2 || (q%5===1 && w>=3)) {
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
      if (shop) {
        g.box(0,2.68,f+.24,w*.96,.17,.57,accent,{rx:.18});
        g.box(0,2.87,f+.06,w*.8,.12,.12,'#ffce83',{glow:.92});
      } else {
        g.bx(-w*.25,-.17,f+.2,1.12,.36,.42,'#867d72');
        if (q%4===0 && L.st!==2 && !(q%5===1 && w>=3)) g.bx(w*.24,0,-f-.13,.47,.83,.36,'#455447');
      }
    }
    g.base=null;
  }
  function audit() {
    let infill=0,restyled=0,segments=0;
    for(const t of Tiles.values()) {
      segments+=t.local?.length||0;
      for(const l of t.lots) if(l.k==='infill') infill++; else if(l.district) restyled++;
    }
    return {infill,restyled,segments};
  }
  return {roads,runs,near,neighbors,plan,pave,detail,signs,audit};
})();
