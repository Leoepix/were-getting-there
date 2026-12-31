'use strict';
// Keep open polylines open. Adjacent tiles share the exact same edge vertices.
const Greenways = {
  tiles: new Map(),
  crossings: new Map(),
  init() {
    this.tiles.clear();
    this.crossings.clear();
    for (const [surface, valley, points] of parkTrails) {
      const width = surface === 'gravel' ? 1.65 : surface === 'hard' ? 1.15 : .68;
      const path = new Road('', 5, points);
      let a = path.pos(0, width), b = path.pos(0, -width);
      for (let i = 1; i < points.length; i++) {
        const start = path.cum[i - 1], end = path.cum[i];
        const count = Math.ceil((end - start) / 3);
        for (let step = 1; step <= count; step++) {
          const s = lerp(start, end, step / count);
          const c = path.pos(s, width), d = path.pos(s, -width);
          const x = (a.x + b.x + c.x + d.x) / 4, z = (a.z + b.z + c.z + d.z) / 4;
          const key = tkey(Math.floor(x / TILE), Math.floor(z / TILE));
          if (!this.tiles.has(key)) this.tiles.set(key, []);
          const segment = {a,b,c,d,x,z,width,surface,valley};
          this.tiles.get(key).push(segment);
          // Some surveyed paths cross creeks narrower than the water mask.
          // Use the same deck height for the visible planks and the rider.
          if (isWater(x,z) && !overCut(x,z)) {
            segment.deck = Math.max(terr(x,z),waterY(x,z)+.18);
            const xs = [a.x,b.x,c.x,d.x], zs = [a.z,b.z,c.z,d.z];
            for (let u=Math.floor(Math.min(...xs)/8);u<=Math.floor(Math.max(...xs)/8);u++)
              for (let v=Math.floor(Math.min(...zs)/8);v<=Math.floor(Math.max(...zs)/8);v++) {
                const cell = tkey(u,v);
                if (!this.crossings.has(cell)) this.crossings.set(cell,[]);
                this.crossings.get(cell).push(segment);
              }
          }
          a = c;
          b = d;
        }
      }
    }
    for (const road of ROADS) road.bikes = null;
    for (const [name, kind, group, side, flow, points] of bikeNetwork) {
      for (let i = 1; i < points.length; i++) {
        const [x,z] = points[i-1], dx = points[i][0]-x, dz = points[i][1]-z;
        const length = Math.hypot(dx,dz), count = Math.ceil(length / 3);
        for (let j = 0; j < count; j++) {
          const t = (j + .5) / count;
          const hit = roadAt(x + t*dx, z + t*dz, 8);
          if (!hit || !hit.r.c || hit.r.ramp || hit.r.busLink) continue;
          const {r,s} = hit, angle = r.ang(s);
          const alignment = (Math.sin(angle)*dx + Math.cos(angle)*dz) / length;
          if (Math.abs(alignment) < .8) continue;
          const dir = Math.sign(alignment);
          const sides = group.includes('both sides') || group.includes('each side') || side === 'Both'
            ? [-1,1] : [side === 'Left' ? -dir : dir];
          r.bikes ??= new Map();
          const from = Math.floor(s - length / count / 2), to = Math.ceil(s + length / count / 2);
          for (const sd of sides) {
            const two = group.startsWith('two-way') || group.includes('each side') && sd === dir;
            const heading = sides.length === 2 ? sd : flow === 'Contra' ? -dir : dir;
            const lane = {kind, two, heading, contra: flow === 'Contra', name};
            for (let k = from; k < to; k++) r.bikes.set(2*k + (sd > 0 ? 1 : 0), lane);
          }
        }
      }
    }
  },
  lane(r,s,sd) { return r.bikes?.get(2*Math.floor(s) + (sd > 0 ? 1 : 0)); },
  lanes(m,g,r,start,end) {
    if (!r.bikes) return;
    for (const sd of [-1,1]) for (let s = start; s < end;) {
      const lane = this.lane(r,s,sd);
      let stop = Math.min(end, Math.floor(s)+1);
      while (stop < end && this.lane(r,stop,sd) === lane) stop = Math.min(stop+1,end);
      const from = s;
      s = stop;
      if (!lane) continue;
      const {kind,two,heading,contra} = lane, shared = kind === 'Sharrow';
      const protectedLane = kind.includes('Separated') || kind === 'Parking protected';
      const width = two ? 2.15 : kind === 'Bus/Bike Lane' ? 2.6 : 1.24;
      const outer = kind === 'Shared Use Sidepath' ? r.w + 1.7 : r.w - .22;
      const inner = outer - width, mid = shared ? r.w*.5 : outer-width/2;
      const paint = (a,b,h,col,u=from,v=stop) => roadStrip(m,r,u,v,sd*a,sd*b,h,col);
      if (!shared) {
        const color = kind === 'Bus/Bike Lane' ? '#99483c' : protectedLane ? '#357967' : '#485958';
        paint(inner,outer,kind.startsWith('Raised') ? .14 : .083,color);
        if (kind !== 'Advisory Bike Lane') paint(inner,inner+.11,.158,contra ? '#ffcc43' : '#f6f5e5');
        if (protectedLane) paint(inner-.43,inner-.33,.105,'#eeeadd');
      }
      const point = (u,o) => {
        const p = r.pos(u,sd*o);
        p.y = surfY(r,u,p.x,p.z) + .17;
        return p;
      };
      for (let u = Math.ceil(from/3)*3; u < stop; u+=3) {
        if (two) paint(mid-.05,mid+.05,.16,'#edc657',u,Math.min(u+1.5,end));
        if (kind === 'Advisory Bike Lane') paint(inner,inner+.11,.11,'#ffffff',u,Math.min(u+1.6,end));
        if (protectedLane && u%9 === 0) {
          const p = point(u,inner-.2);
          if (!inLane(r,p.x,p.z,p.y) && !Route.hit(p.x,p.z,.2)) {
            g.cyl(p.x,p.y-.1,p.z,.065,.78,'#edece0');
            g.cyl(p.x,p.y+.43,p.z,.069,.11,'#d39732');
          }
        }
        if (u%18) continue;
        for (const dir of two ? [-1,1] : [heading]) {
          const o = two ? mid + dir*sd*.52 : mid;
          const tip = point(u+.7*dir,o);
          for (const side of [-1,1]) g.rod(tip,point(u-.05*dir,o+side*.34),.065,'#fffde9');
          g.rod(tip,point(u-.72*dir,o),.06,'#fffde9');
        }
      }
    }
  },
  deckY(x,z) {
    const cell = this.crossings.get(tkey(Math.floor(x/8),Math.floor(z/8)));
    if (!cell) return -1000;
    let floor = -1000;
    // Match the two triangles of the deck, including the mitred ends.
    // An unsigned distance from the first edge also catches water behind it.
    const side = (p,q) => (q.x-p.x)*(z-p.z)-(q.z-p.z)*(x-p.x);
    const inside = (a,b,c) => {
      const ab=side(a,b), bc=side(b,c), ca=side(c,a);
      if (Math.abs(ab+bc+ca)<1e-8) return false;
      return Math.min(ab,bc,ca)>=-1e-7 || Math.max(ab,bc,ca)<=1e-7;
    };
    for (const {a,b,c,d,deck} of cell) {
      if (inside(a,c,d) || inside(a,d,b)) floor=Math.max(floor,deck);
    }
    return floor;
  },
  clear(T) {
    for (let i=T.i-1;i<=T.i+1;i++) for (let j=T.j-1;j<=T.j+1;j++) {
      const paths = this.tiles.get(tkey(i,j));
      if (paths) T.trees = T.trees.filter(([x,z]) => !paths.some(p => Math.abs(x-p.x)<4 && Math.hypot(x-p.x,z-p.z)<p.width+1.8));
    }
  },
  draw(G,T) {
    const paths = this.tiles.get(tkey(T.i,T.j));
    if (!paths) return;
    const g = new GB(), rng = new RNG(T.i*7927+T.j*117+348);
    let signed = false;
    for (const {a,b,c,d,x,z,surface,valley,deck} of paths) {
      if (overCut(x,z)) continue;
      if (deck !== undefined) {
        const planks = Math.max(1,Math.ceil(Math.hypot(c.x-a.x,c.z-a.z)/.32));
        const at = (p,q,i) => [lerp(p.x,q.x,i/planks),deck+.025,lerp(p.z,q.z,i/planks)];
        for (let i=0;i<planks;i++) g.quad(at(a,c,i),at(a,c,i+1),at(b,d,i+1),at(b,d,i),i%2 ? '#84745e' : '#907f65');
        continue;
      }
      const gravel = surface === 'gravel', hard = surface === 'hard';
      const strip = (lo,hi,y,color) => {
        const edge = (p,q,t) => [lerp(p.x,q.x,t),0,lerp(p.z,q.z,t)];
        drape(g,edge(a,b,lo),edge(c,d,lo),edge(c,d,hi),edge(a,b,hi),y,color,0);
      };
      strip(0,1,.074,hard ? '#797a75' : gravel ? '#ab9474' : '#856340');
      if (hard || !valley) continue;
      strip(.09,.91,.089,gravel ? '#c4af8c' : '#a07c54');
      if (gravel) for (const t of [.24,.68]) strip(t,t+.09,.102,'#bba480');
      for (let i=0;i<(gravel ? 6 : 2);i++) {
        const t = rng.r(-.16,.2) + (rng.f()<.5 ? 0 : 1);
        const px = lerp(a.x,b.x,t), pz = lerp(a.z,b.z,t);
        g.box(px,terr(px,pz)+.106,pz,rng.r(.04,.16),.015,.08,rng.pick(['#be7935','#745234','#d0be9e','#976f39']),{ry:rng.r(0,Math.PI)});
      }
      if (!gravel) continue;
      if (!signed && Math.hypot(a.x-c.x,a.z-c.z) > 1.4 && !inTheWay(a.x,a.z,1,3)) {
        signed = true;
        const y = terr(a.x,a.z);
        const angle = Math.atan2(x-a.x,z-a.z);
        g.bx(a.x,y,a.z,.13,1.85,.13,'#574331');
        g.box(a.x,y+1.58,a.z,1.46,.43,.1,'#514230',{ry:angle});
        const sign = panel(signTex('FORBIDDEN DRIVE',{bg:'#244936',ink:'#fff4d0',center:true,w:512,h:128}),1.38,.35,.18);
        sign.position.set(a.x+.06*Math.sin(angle),y+1.58,a.z+.06*Math.cos(angle));
        sign.rotation.y = angle;
        G.add(sign);
      }
      const bank = terr(a.x,a.z) > terr(b.x,b.z) ? a : b;
      if (terr(bank.x,bank.z) > terr(x,z)+.25) {
        const px = x+1.36*(bank.x-x), pz = z+1.36*(bank.z-z);
        g.box(px,terr(px,pz),pz,.9,rng.r(.4,1.1),1.2,rng.pick(['#59584e','#6b695c','#555943']),{ry:rng.r(0,3)});
      }
      const low = bank === a ? b : a, next = bank === a ? d : c;
      if (terr(low.x,low.z) < terr(x,z)-.22) {
        const post = p => V3(p.x,terr(p.x,p.z),p.z);
        const p = post(low), q = post(next);
        g.bx(p.x,p.y,p.z,.14,1.04,.14,'#544432');
        for (const y of [.48,.9]) g.rod(p.clone().setY(p.y+y),q.clone().setY(q.y+y),.062,'#756047');
      }
    }
    if (g.p.length) G.add(g.mesh());
  }
};
