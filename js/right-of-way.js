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
  step: 48, roads: new Map(), raws: new Map(), nodes: new Map(),
  rank: r => r.kind ? r.kind === 'alley' ? 30 : 20 : r.c + (r.w < 4 ? .5 : 0),
  /* one node per crossing. The halves of a divided street share the node of their traffic light. */
  node(x, z, w) {
    const J = StreetLights.at(x, z, 9);
    if (J) {
      const n = J.node ||= { x: J.x, z: J.z, J, r: J.spread + w + 1.5 };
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
  /* the light a spot on a road belongs to, counting alleys and corners right beside it */
  litAt(r, s) {
    let a = s - 2.5, b = s + 2.5, grown = true;
    const lo = s - 9, hi = s + 9;
    const near = this.raw(r, Math.floor(clamp(s, 0, r.len) / this.step));
    while (grown) {
      grown = false;
      for (const e of near) if (e.a < Math.min(b, hi) && e.b > Math.max(a, lo) && (e.a < a || e.b > b)) {
        if (e.n.J) return e.n;
        a = Math.min(a, e.a - 2.5); b = Math.max(b, e.b + 2.5); grown = true;
      }
    }
    return null;
  },
  raw(r, k) {
    let all = this.raws.get(r);
    if (!all) this.raws.set(r, all = new Map());
    if (all.has(k)) return all.get(k);
    const found = new Map(), own = k * this.step, a = Math.max(0, own - 20), b = Math.min(r.len, own + this.step + 20); // looks past its ends, so a crossing there is seen whole
    for (let i = 0, n = Math.max(1, Math.ceil((b - a) / 2)); i <= n; i++) { // to the very end: a street that only just reaches the next one meets it there
      const s = a + (b - a) * i / n, p = r.pos(s), y = r.hs(s), an = r.ang(s);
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
        if (this.rank(q) < this.rank(old.q)) { old.q = q; old.u = f.u; old.qa = q.ang(f.u); old.s = f.s; }
      } else list.push({ n, q, u: f.u, s: f.s, qa: q.ang(f.u), a: f.s - off, b: f.s + off });
    }
    /* A street in several pieces can end right at a light, short of the street it crosses. The light still stands ahead. */
    if (r.c) for (const end of [0, 1]) {
      const s = end ? r.len : 0;
      if (s < a || s > b) continue;
      const p = r.pos(s), an = r.ang(s) + (end ? 0 : Math.PI), J = StreetLights.at(p.x, p.z, 13);
      if (!J || Math.abs(terr(p.x, p.z) - r.hs(s)) > 2.5) continue;
      const n = this.node(p.x, p.z, r.w), here = n.J === J ? list.find(e => e.n === n) : null;
      const ahead = StreetLights.first(J, p.x, p.z, Math.sin(an), Math.cos(an), 6);
      if (n.J !== J && StreetLights.at(p.x, p.z, 9) || ahead === Infinity) continue;
      const w = StreetLights.fit(J).w + 1.9, near = Math.max(-r.len * .8, ahead - w), far = ahead + w;
      const e = here || { n: J.node ||= { x: J.x, z: J.z, J, r: J.spread + J.w + 1.5 }, q: J.road || r, s, qa: an + Math.PI / 2, a: s, b: s };
      if (end) { e.a = here ? Math.min(e.a, s + near) : s + near; e.b = Math.max(e.b, s + far); }
      else { e.b = here ? Math.max(e.b, s - near) : s - near; e.a = Math.min(e.a, s - far); }
      if (!here) list.push(e);
    }
    list.sort((e, f) => e.a - f.a);
    all.set(k, list);
    return list;
  },
  chunk(r, k) {
    let all = this.roads.get(r);
    if (!all) this.roads.set(r, all = new Map());
    if (all.has(k)) return all.get(k);
    const own = k * this.step, list = this.raw(r, k).map(e => {
      const n = e.n.J || e.u === undefined ? null : this.litAt(e.q, e.u);
      return n ? { ...e, n } : { ...e };
    });
    /* An alley beside a lit corner is part of that corner, and corners a car's length apart change together. */
    const out = [];
    for (const e of list) {
      const p = out[out.length - 1];
      const lit = p && (p.n.J ? p : e.n.J ? e : null);
      if (lit && (p.n === e.n ? e.a < p.b + 12 : e.a < p.b + 2.5 && !(p.n.J && e.n.J) && (lit === p ? e.b < p.lb + 9 : p.a > e.a - 9))) {
        if (!p.n.J) { p.n = e.n; p.q = e.q; p.qa = e.qa; p.s = e.s; p.lb = e.b; }
        else if (e.n.J) p.lb = e.b;
        p.b = Math.max(p.b, e.b);
        continue;
      }
      e.lb = e.b;
      out.push(e);
    }
    const mine = out.filter(e => { const m = clamp((e.a + e.b) / 2, 0, r.len - .01); return m >= own && m < own + this.step; });
    all.set(k, mine);
    return mine;
  },
  /* the next crossing on this road whose far side is still ahead of s */
  next(r, s, d, after) {
    let best = null;
    for (const k of [0, d]) for (const e of this.chunk(r, Math.floor(clamp(s, 0, r.len) / this.step) + k)) {
      if ((d > 0 ? e.b <= s : e.a >= s) || after && (e.n === after.n || (d > 0 ? e.a <= after.a : e.b >= after.b))) continue;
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
    /* With a bus stuck behind it, a car goes round one that only stands in the crossing. */
    const urged = self?.urge > U.time.value, idle = o => urged && o.v < .3 && !this.inWay(self, an, o.x, o.z, o.a, 2.3 + o.L6, 0, { J: { spread: 9 } });
    if (n.own && n.own !== self && n.own.r && !idle(n.own) && U.time.value < n.until && this.crosses(n.oa, an)) return true;
    if (Around.visit(n.x, n.z, n.r + 2, o => o !== self && o.f > .3 && Math.abs(o.y - y) < 2 && o.box === n && this.crosses(o.a, an) && !idle(o) && this.inWay(self, an, o.x, o.z, o.a, 2.3 + o.L6, o.v, n))) return true;
    if (!Around.busWithin(n.x, n.z, n.r + 9)) return false;
    return Around.buses.some(T => {
      const mine = T === Game.veh?.T, p = mine ? Game.P : T.car.root.position, a = (mine ? Game.veh.h : T.car.root.rotation.y) + Math.PI;
      if (Math.abs(p.y - y) > 3 || !this.crosses(a, an)) return false;
      const dx = n.x - p.x, dz = n.z - p.z, half = dim(T.line).L / 2;
      return Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < half + n.r - 1 && Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < n.r + 1
        && this.inWay(self, an, p.x, p.z, a, half, T.v, n);
    });
  },
  /* At a wide junction, does this vehicle reach the strip a car is about to drive through? */
  inWay(c, an, x, z, a, half, v, n) {
    if (!c || !n.J || n.J.spread < 5) return true;
    const dx = x - c.x, dz = z - c.z, side = dx * Math.cos(an) - dz * Math.sin(an), out = Math.sin(a - an);
    if (Math.abs(side) < half * Math.abs(out) + 3) return true;
    return v > .5 && side * out < 0 && Math.abs(side) < half + 3 + v * 2.5;
  },
  /* Where there is no light, whoever has stood longest goes next. Without this a busy street never lets the other one out. */
  due(n, c, an) { const o = n.due; return !!o && o !== c && !!o.r && U.time.value < n.dueT && this.crosses(o.a, an) && (o.held || 0) > (c.held || 0); },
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
  /* A driver picks the next street before the corner, not on it, and so sees its light in time. */
  plan(c) {
    if (c.plan && c.plan.from === c.r && c.plan.way === c.d) return c.plan;
    const t = { r: c.r, s: c.d > 0 ? c.r.len - 1 : 1, d: c.d, x: c.x, z: c.z, y: c.y, a: c.a, i: c.i, L6: c.L6 };
    const go = carryOn(t, 24, r => r.c < 6) && t.r !== c.r;
    /* Two lanes that both turn: the right one goes right and the left one left, or they lock together in the corner. */
    const L = laneOf(c.r, c.i) - (laneOf(c.r, 0) + laneOf(c.r, 1)) / 2;
    if (go && Math.abs(L) > .3 && !oneWay(t.r) && Math.min(t.s, t.r.len - t.s) > 14) {
      const an = c.r.ang(c.d > 0 ? c.r.len : 0) + (c.d < 0 ? Math.PI : 0), to = t.r.ang(t.s) + (t.d < 0 ? Math.PI : 0), right = Math.sin(an - to), mine = (oneWay(c.r) ? c.d : 1) * L;
      if (Math.abs(right) > .7 && right * mine < 0) t.d *= -1;
    }
    return c.plan = { from: c.r, way: c.d, go, r: t.r, s: t.s, d: t.d };
  },
  turned(c) {
    const p = c.plan;
    c.plan = null;
    if (!p || !p.go || p.from !== c.r || p.way !== c.d || p.r.gone) return false;
    c.r = p.r; c.s = p.s; c.d = p.d;
    return true;
  },
  /* the light at the corner a street ends on, in terms of this street */
  corner(c, an, nose, d) {
    const p = this.plan(c);
    if (!p.go || !p.r.c) return null;
    const g = Junctions.next(p.r, p.s, p.d);
    if (!g || !g.n.J) return null;
    const end = d > 0 ? c.r.len : 0, into = p.d > 0 ? p.s - g.a : g.b - p.s;
    if (into < -14) return null;
    const turn = Math.abs(Math.cos(p.r.ang(p.s) - an)) < .7;
    const back = into < 0 ? into : turn ? Math.min(Math.max(into, 0), p.r.w + 1.9) : Math.min(into, 14);
    const a = end - d * back, b = end + d * Math.max(2, (p.d > 0 ? g.b - p.s : p.s - g.a));
    return { hold: 1, n: g.n, q: p.r, s: end, qa: an + Math.PI / 2, a: Math.min(a, b), b: Math.max(a, b) };
  },
  /* Half a minute first in line, no red light and nobody in front: everybody waits for everybody. This one creeps through; the bodies still stop each other. */
  creep(c, an, dt) {
    const now = U.time.value;
    if (!(c.creep > now)) {
      if (!(c.stk > 30) || c.atRed || c.hold || c.heldBy || c.wp > 1) return 0;
      const nose = c.s + c.d * (2.3 + c.L6), e = c.nx;
      if (e && e.n.J && !c.box && (c.d > 0 ? e.a - nose : nose - e.b) > -.5 && StreetLights.state(an, now, e.n.J) !== 0) return 0;
      c.creep = now + 5;
    }
    const s = Math.sin(an), k = Math.cos(an);
    return Around.visit(c.x + s * 6, c.z + k * 6, 11, o => { if (o === c || o.f < .1 || Math.abs(o.y - c.y) > 2.5 || Math.cos(o.a - an) < .5) return false; const dx = o.x - c.x, dz = o.z - c.z, u = dx * s + dz * k; return u > 0 && u < 6.4 + c.L6 + o.L6 && Math.abs(dx * k - dz * s) < 1.55; }) ? 0 : 2.4;
  },
  /* The speed a driver chooses: the car in front, then the next crossing. */
  speed(c, go, an, dt) {
    const fx = Math.sin(an), fz = Math.cos(an), L = 2.3 + c.L6, d = c.d, nose = c.s + d * L;
    let gap = Infinity;
    if (!c.nx || c.nxr !== c.r || c.nxd !== d || (d > 0 ? c.nx.b <= c.s - L : c.nx.a >= c.s + L)) {
      c.nx = c.r.c ? Junctions.next(c.r, c.s - d * L, d) : null; c.nxr = c.r; c.nxd = d; c.held = 0;
      /* the ones after it, when there is no room to wait in between */
      c.run = []; c.then = null;
      for (let e = c.nx; e && c.run.length < 4;) {
        const g = Junctions.next(c.r, c.s - d * L, d, e);
        if (e === c.nx) c.then = g;
        if (!g || (d > 0 ? g.a - e.b : e.a - g.b) > 2 * L + 1.2) break;
        c.run.push(e = g);
      }
    }
    if (c.r.c && !c.r.ramp && !(c.nx && c.nx.hold) && (d > 0 ? c.r.len - nose : nose) < 22) {
      const g = this.corner(c, an, nose, d), e = c.nx;
      if (g) {
        if (!e || !e.n.J || e.n === g.n && (d > 0 ? g.a < e.a : g.b > e.b)) c.nx = g;
        else if (e.n !== g.n && !c.then) c.then = g;
      }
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
        gap = o.v < 1.2 ? Math.min(gap, g) : gap;
        go = Math.min(go, g < 1.1 ? 0 : Math.sqrt(Math.max(0, o.v) ** 2 + 8 * (g - 1.1)));
      } else if (v < 1.7 + Math.abs(Math.sin(o.a - an)) * (Lo - .9) && u < 11 && same > -.5 && !(o.v < .4 && o.line > 0)) {
        // Across our nose. Stop short of it unless this car is already the one in the box.
        if (c.box && !o.box) return;
        // Two that stopped for each other in the middle of a crossing: whoever has stood there a while goes on past, as far as the bodies allow.
        if (c.box && (c.stk || 0) > 8 + c.i % 5 && o.v < .4) return;
        const g = u - L - 1.1;
        if (o.v > .4 || g < 6) go = Math.min(go, this.brake(Math.max(0, g - .5)));
      }
    });
    /* turning onto the next street does not put a car back behind the line */
    if (c.box) { c.was = c.box; c.wasT = U.time.value; }
    const inside = !!e && c.was === e.n && line < 2 && U.time.value - c.wasT < 2;
    c.line = line; c.atRed = false;
    c.box = null;
    if (!e) return go;
    const n = e.n;
    /* a lane so short that it ends inside the crossing: wait where you are */
    if (e && e.hold && !inside && line < .3 && StreetLights.state(an, U.time.value, n.J) === 2) { c.atRed = true; return 0; }
    if (line < -.5 || inside) {
      c.box = n;
      // Once over the line a car clears the crossing, whatever the light does.
      n.own = c; n.oa = an; n.until = U.time.value + .6;
      /* and there may be another light right after this one: stop at it, even with the tail still in this crossing */
      const g = c.then;
      if (g && g.n.J && g.n !== n) {
        const room = d > 0 ? g.a - nose : nose - g.b;
        if (room > -.5 && room < 22) {
          const light = StreetLights.state(an, U.time.value, g.n.J);
          if (light === 2 || light === 1 && room > c.v * c.v / 11) { go = Math.min(go, room < .25 ? 0 : this.brake(room - .2)); c.atRed = light === 2 && room < 3; }
        }
      }
      return go;
    }
    if (line > 22) return go;
    const g = c.run?.[c.run.length - 1], far = line + (g ? d > 0 ? g.b - e.a : e.b - g.a : e.b - e.a);
    let wait = false, stuffed = false;
    if (n.J) {
      const light = StreetLights.state(an, U.time.value, n.J);
      if (light === 2 || light === 1 && line > c.v * c.v / 11) wait = true;
      /* On yellow the driver picks one steady braking that ends at the line, so the stop starts with the light. */
      if (wait && line > .25) {
        if (!c.easy) c.easy = Math.max(1.9, 1.08 * c.v * c.v / (2 * Math.max(.3, line - .2)));
        go = Math.min(go, Math.sqrt(2 * c.easy * Math.max(0, line - .2)) + .15);
      } else c.easy = 0;
    }
    const urged = c.urge > U.time.value;
    if (!wait && g && line < 14 && !urged) for (const g of c.run) if (g.n.J) {
      const way = Math.max(0, d > 0 ? g.a - nose : nose - g.b), start = c.v < 4 ? 1 : 0;
      if ((c.reds || 0) < 20) for (const t of [way / 9, way / 4.5 + 1]) if (StreetLights.state(an, U.time.value + start + t, g.n.J) === 2) wait = true;
    }
    if (wait && line < 1) { c.reds = (c.reds || 0) + dt; /* after a while, two lights that rarely agree are taken one at a time */ } else if (!wait) c.reds = 0;
    if (!wait && line < Math.max(5, c.v * c.v / 8)) {
      const full = gap > line - 1 && gap < far + 2 * L + 1;
      stuffed = full;
      if (full || this.occupied(n, an, c.y, c)) wait = true;
      else if (!n.J && (c.held || 0) < (urged ? 1.5 : 6) && this.approached(n, c, an)) wait = true;
      else if (!n.J && this.due(n, c, an)) wait = true;
      if (wait) c.held = (c.held || 0) + dt;
      else if (line < 2) { n.own = c; n.oa = an; n.until = U.time.value + 1.2; }
    }
    if (wait && !stuffed && !n.J && line < 1 && c.held > 7 && !(n.due && n.due !== c && U.time.value < n.dueT && n.due.held > c.held)) { n.due = c; n.dueT = U.time.value + .4; }
    c.atRed = wait && line < 3 && !!n.J && StreetLights.state(an, U.time.value, n.J) === 2;
    if (c.atRed && line < .1 && c.v < 3) c.v = 0;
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
    let gap = Infinity; T.front = null;
    Around.visit(p.x + fx * (L + 9), p.z + fz * (L + 9), 13, c => {
      if (c.f > .3 && !Traffic.eases(c) && Math.cos(c.a - a) > .5) { const g = look(c, 2.1, 3.6 + c.L6) + c.v * c.v / 8; if (g < gap) { gap = g; T.front = c; } }
    });
    /* The driver brakes for whoever is on the road, but not for long: after two seconds the bus goes. */
    let foot = Infinity;
    for (const q of Around.crossing) if (!q.dare) foot = Math.min(foot, look(q, 1.9, 1.5));
    const now = U.time.value;
    if (foot > 1.5) T.footAt = 0; else T.footAt ||= now;
    if (!T.footAt || now - T.footAt < 2) gap = Math.min(gap, foot);
    if (typeof FedUp !== 'undefined') gap = Math.min(gap, FedUp.stops(T, { x: p.x, y: p.y - dim(T.line).fl, z: p.z, fx, fz, L }) - 1.5); // and for the player, until they've had enough
    if (gap === Infinity) return false;
    T.v = Math.min(T.v, Math.sqrt(Math.max(0, 7 * gap)));
    return gap <= .2;
  },
  /* May someone step off the kerb to cross a road w wide whose traffic runs along qa? */
  walk(x, z, y, qa, w, waited, need = 2 * w / 1.5 + 1) {
    const J = StreetLights.at(x, z, 13);
    if (J) {
      if (StreetLights.state(qa, U.time.value, J) !== 2 || StreetLights.left(qa, U.time.value, J) < Math.min(need, 14)) return false;
    }
    const fx = Math.sin(qa), fz = Math.cos(qa), reach = 15;
    const coming = (p, a, v, L) => {
      // A car still behind the line of this red light is going to stop.
      if (J && p.nx && p.nx.n.J === J && p.line > -.4 && !p.box) return false;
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
