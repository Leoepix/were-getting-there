'use strict';
/* right-of-way.js: who may go. Cars, buses and people on foot all ask the same junctions.
   Around is a grid of what is on the street this frame. Junctions finds where a road crosses another, once per
   stretch of road. RightOfWay turns both into a speed for a car and a yes or no for someone at the kerb. */
const Around = {
  size: 12, cells: new Map(), crossing: [], buses: [],
  key(x, z) { return (Math.floor(x / this.size) + 4096) * 8192 + Math.floor(z / this.size) + 4096; },
  build() {
    for (const a of this.cells.values()) a.length = 0;
    if (this.cells.size > 4000) this.cells.clear();
    for (const c of Cars.a) if (c.r) this.add(c);
    this.crossing = Peds.a.filter(p => p.r && !p.rag && p.xg);
    this.buses = Hail.a.filter(h => h.T).map(h => h.T);
    if (Game.mode === 'train' && Game.T?.line.street) this.buses.push(Game.T);
    if (Game.veh?.T) this.buses.push(Game.veh.T);
  },
  add(c) {
    const k = this.key(c.x, c.z);
    let a = this.cells.get(k);
    if (!a) this.cells.set(k, a = []);
    a.push(c);
  },
  /* Cars are filed where they stood at the start of the frame, so look a little wider than asked. */
  visit(x, z, R, f) {
    const s = this.size, r = R + 1;
    for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++)
      for (let j = Math.floor((z - r) / s); j <= Math.floor((z + r) / s); j++) {
        const a = this.cells.get((i + 4096) * 8192 + j + 4096);
        if (a) for (const c of a) if (c.r && f(c)) return true;
      }
    return false;
  },
  busWithin(x, z, R) {
    return this.buses.some(T => {
      const p = T === Game.veh?.T ? Game.P : T.car.root.position;
      return Math.abs(p.x - x) < R && Math.abs(p.z - z) < R;
    });
  }
};

const Junctions = {
  step: 48, roads: new Map(), nodes: new Map(),
  rank: r => r.kind ? r.kind === 'alley' ? 30 : 20 : r.c + (r.w < 4 ? .5 : 0),
  /* one node per crossing. The halves of a divided street share the node of their traffic light. */
  node(x, z, w) {
    const J = StreetLights.at(x, z, 9);
    if (J) {
      const n = J.node ||= { x: J.x, z: J.z, J, r: J.r || w + 1.5 };
      n.r = Math.max(n.r, w + 1.5);
      return n;
    }
    const i = Math.floor(x / 8), j = Math.floor(z / 8);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++)
      for (const n of this.nodes.get(a * 8192 + b) || []) if (Math.hypot(n.x - x, n.z - z) < 4) {
        n.r = Math.max(n.r, w + 1.5);
        return n;
      }
    const n = { x, z, r: w + 1.5, J: null }, k = i * 8192 + j;
    if (!this.nodes.has(k)) this.nodes.set(k, []);
    this.nodes.get(k).push(n);
    return n;
  },
  chunk(r, k) {
    let all = this.roads.get(r);
    if (!all) this.roads.set(r, all = new Map());
    if (all.has(k)) return all.get(k);
    const found = new Map(), a = Math.max(0, k * this.step), b = Math.min(r.len, (k + 1) * this.step);
    for (let s = a; s <= b; s += 2) {
      const p = r.pos(s), y = r.hs(s), an = r.ang(s);
      const see = (q, d, u) => {
        if (q === r || q.gone || !q.c || q.ramp || q.xt || q.bfb || q.kind === 'walk' || d > 1.5) return;
        if (Math.abs(q.hs(u) - y) > 1.1 || Math.abs(Math.sin(q.ang(u) - an)) < .45) return;
        const old = found.get(q);
        if (!old || d < old.d) found.set(q, { d, s, u });
      };
      Knit.near(r.kind ? -1 : r.i, p.x, p.z, 1.5, see);
      District.neighbors(p.x, p.z, 1.5, see);
    }
    const list = [];
    for (const [q, f] of found) {
      // A driveway or alley gives way to the street. The street need not stop for it.
      if (r.c && !(this.rank(r) >= 20) && this.rank(q) >= 20 && !StreetLights.at(r.pos(f.s).x, r.pos(f.s).z, 6)) continue;
      const p = r.pos(f.s), n = this.node(p.x, p.z, Math.max(r.w, q.w)), off = q.w + 1.9;
      const old = list.find(e => e.n === n);
      if (old) {
        old.a = Math.min(old.a, f.s - off); old.b = Math.max(old.b, f.s + off);
        if (this.rank(q) < this.rank(old.q)) { old.q = q; old.qa = q.ang(f.u); old.s = f.s; }
      } else list.push({ n, q, s: f.s, qa: q.ang(f.u), a: f.s - off, b: f.s + off });
    }
    list.sort((e, f) => e.a - f.a);
    all.set(k, list);
    return list;
  },
  /* the next crossing on this road whose far side is still ahead of s */
  next(r, s, d) {
    let best = null;
    for (const k of [0, d]) for (const e of this.chunk(r, Math.floor(clamp(s, 0, r.len) / this.step) + k)) {
      if (d > 0 ? e.b <= s : e.a >= s) continue;
      if (!best || (d > 0 ? e.a < best.a : e.b > best.b)) best = e;
    }
    return best;
  }
};

const RightOfWay = {
  crosses: (a, b) => Math.abs(Math.sin(a - b)) > .5,
  brake: d => Math.sqrt(Math.max(0, 9 * d)),
  /* something is in the box, going another way */
  occupied(n, an, y, self) {
    if (n.own && n.own !== self && n.own.r && U.time.value < n.until && this.crosses(n.oa, an)) return true;
    if (Around.visit(n.x, n.z, n.r + 2, o => o !== self && o.f > .3 && Math.abs(o.y - y) < 2 && o.box === n && this.crosses(o.a, an))) return true;
    if (!Around.busWithin(n.x, n.z, n.r + 9)) return false;
    return Around.buses.some(T => {
      const mine = T === Game.veh?.T, p = mine ? Game.P : T.car.root.position, a = (mine ? Game.veh.h : T.car.root.rotation.y) + Math.PI;
      if (Math.abs(p.y - y) > 3 || !this.crosses(a, an)) return false;
      const dx = n.x - p.x, dz = n.z - p.z, half = dim(T.line).L / 2;
      return Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < half + n.r - 1 && Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < n.r + 1;
    });
  },
  /* somebody with priority is about to use a crossing that has no light */
  approached(n, c, an) {
    const mine = Junctions.rank(c.r);
    if (Around.visit(n.x, n.z, 24, o => {
      if (o === c || o.f < .3 || o.v < 1 || !this.crosses(o.a, an) || Math.abs(o.y - c.y) > 2) return false;
      const theirs = Junctions.rank(o.r);
      if (theirs > mine || theirs === mine && o.i > c.i) return false;
      const dx = n.x - o.x, dz = n.z - o.z, u = dx * Math.sin(o.a) + dz * Math.cos(o.a);
      return u > 0 && Math.abs(dx * Math.cos(o.a) - dz * Math.sin(o.a)) < 3 && u / o.v < 2.4;
    })) return true;
    return Around.buses.some(T => {
      const p = T.car.root.position, a = T.car.root.rotation.y + Math.PI, dx = n.x - p.x, dz = n.z - p.z;
      if (T === Game.veh?.T || T.v < 1 || Math.abs(p.y - c.y) > 3 || !this.crosses(a, an)) return false;
      const u = dx * Math.sin(a) + dz * Math.cos(a) - dim(T.line).L / 2;
      return u > 0 && u < 16 && Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < 3;
    });
  },
  /* The speed a driver chooses: the car in front, then the next crossing. */
  speed(c, go, an, dt) {
    const fx = Math.sin(an), fz = Math.cos(an), L = 2.3 + c.L6, d = c.d, nose = c.s + d * L;
    let gap = Infinity;
    if (!c.nx || c.nxr !== c.r || c.nxd !== d || (d > 0 ? c.nx.b <= c.s - L : c.nx.a >= c.s + L)) {
      c.nx = c.r.c ? Junctions.next(c.r, c.s - d * L, d) : null; c.nxr = c.r; c.nxd = d; c.held = 0;
    }
    const e = c.nx, line = e ? d > 0 ? e.a - nose : nose - e.b : Infinity;
    Around.visit(c.x + fx * 13, c.z + fz * 13, 21, o => {
      if (o === c || o.f < .05 || Math.abs(o.y - c.y) > 2.5) return;
      const dx = o.x - c.x, dz = o.z - c.z, u = dx * fx + dz * fz;
      if (u <= 0 || u > 34) return;
      const v = Math.abs(dx * fz - dz * fx), same = Math.cos(o.a - an), Lo = 2.3 + o.L6;
      if (same > .5) {
        if (v > 1.55) return;
        const g = u - L - Lo;
        gap = o.v < 3.2 ? Math.min(gap, g) : gap;
        go = Math.min(go, g < 1.1 ? 0 : Math.sqrt(Math.max(0, o.v) ** 2 + 8 * (g - 1.1)));
      } else if (v < 1.7 + Math.abs(Math.sin(o.a - an)) * (Lo - .9) && u < 11 && same > -.5 && !(o.v < .4 && o.line > 0)) {
        // Across our nose. Stop short of it unless this car is already the one in the box.
        if (c.box && !o.box) return;
        const g = u - L - 1.1;
        if (o.v > .4 || g < 6) go = Math.min(go, this.brake(Math.max(0, g - .5)));
      }
    });
    c.line = line;
    c.box = null;
    if (!e) return go;
    const n = e.n;
    if (line < -.5) {
      c.box = n;
      // Once over the line a car clears the crossing, whatever the light does.
      n.own = c; n.oa = an; n.until = U.time.value + .6;
      return go;
    }
    if (line > 22) return go;
    const far = line + (e.b - e.a);
    let wait = false;
    if (n.J) {
      const light = StreetLights.state(an, U.time.value, n.J);
      if (light === 2 || light === 1 && line > c.v * c.v / 11) wait = true;
    }
    if (!wait && line < Math.max(5, c.v * c.v / 8)) {
      const full = gap > line - 1 && gap < far + 2 * L + 1;
      if (full || this.occupied(n, an, c.y, c)) wait = true;
      else if (!n.J && (c.held || 0) < 6 && this.approached(n, c, an)) wait = true;
      if (wait) c.held = (c.held || 0) + dt;
      else if (line < 2) { n.own = c; n.oa = an; n.until = U.time.value + 1.2; }
    }
    if (wait) go = Math.min(go, line < .25 ? 0 : this.brake(line - .2));
    return go;
  },
  /* A bus slows for the car ahead and for people on the road. True: it has to stand. */
  bus(T, by) {
    if (!by) return false;
    const r = T.car.root, p = r.position, a = r.rotation.y + Math.PI, fx = Math.sin(a), fz = Math.cos(a), L = dim(T.line).L / 2;
    const look = (o, w, room) => {
      if (Math.abs(o.y - p.y) > 2.6) return Infinity;
      const dx = o.x - p.x, dz = o.z - p.z, u = dx * fx + dz * fz - L;
      return u > -1 && u < 24 && Math.abs(dx * fz - dz * fx) < w ? u - room : Infinity;
    };
    let gap = Infinity;
    Around.visit(p.x + fx * (L + 9), p.z + fz * (L + 9), 13, c => {
      if (c.f > .3 && !(c.ghost > 0) && Math.cos(c.a - a) > .5) gap = Math.min(gap, look(c, 2.1, 3.6 + c.L6) + c.v * c.v / 8);
    });
    for (const q of Around.crossing) gap = Math.min(gap, look(q, 1.9, 1.5));
    if (gap === Infinity) return false;
    T.v = Math.min(T.v, Math.sqrt(Math.max(0, 7 * gap)));
    return gap <= .2;
  },
  /* May someone step off the kerb to cross a road w wide whose traffic runs along qa? */
  walk(x, z, y, qa, w, waited) {
    const J = StreetLights.at(x, z, 13), need = 2 * w / 1.5 + 1;
    if (J) {
      if (StreetLights.state(qa, U.time.value, J) !== 2 || StreetLights.left(qa, U.time.value, J) < Math.min(need, 11)) return false;
    }
    const fx = Math.sin(qa), fz = Math.cos(qa), reach = J ? 7 : 15;
    const coming = (p, a, v, L) => {
      if (Math.abs(p.y - y) > 2.6) return false;
      const dx = x - p.x, dz = z - p.z;
      if (Math.abs(dx * fz - dz * fx) > w + 1.5 || Math.abs(Math.cos(a - qa)) < .5) return false;
      const u = dx * Math.sin(a) + dz * Math.cos(a);
      return u > -L - .6 && u < L + reach && (v > .8 || Math.abs(u) < L + .6);
    };
    if (waited > 25 && !J) return true; // drivers stop for whoever is on the road
    if (Around.visit(x, z, reach + 6, o => o.f > .3 && coming(o, o.a, o.v, 2.3 + o.L6))) return false;
    return !Around.buses.some(T => T !== Game.veh?.T && coming(T.car.root.position, T.car.root.rotation.y + Math.PI, T.v, dim(T.line).L / 2));
  }
};
