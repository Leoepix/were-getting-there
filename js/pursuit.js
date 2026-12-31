/* pursuit.js: how people who are after somebody get there: officers (law.js, posse.js), whoever holds the knife (street-drama.js) and police cars.
   On foot Chase.to looks for the shortest way over a fine grid, round buildings, station entrances, planters and standing vehicles. Far off it first
   plans over a coarse grid and then walks that piece by piece. By car Chase.road plans over the street crossings. Run node --test raw/rig/pursuit.test.cjs. */
'use strict';
const Chase = {
  left: 0, searches: 0,
  /* a few searches per frame, however many are running */
  begin() { this.left = 3; },
  wide: () => typeof Live !== 'undefined' && Live.on,
  free(x, z, y, coarse) {
    if (solidAt(x, z, coarse ? this.wide() ? .6 : .38 : .35) || isWater(x, z)) return false; if (coarse) return true;
    if (streetBusAt(x, z, y, .3)) return false;
    const in1 = c => { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.a), k = Math.cos(c.a); return Math.abs(dx * k - dz * s) < 1.32 && Math.abs(dx * s + dz * k) < 2.6 + (c.L6 || 0) && Math.abs((c.y || 0) - y) < 2.4; };
    if (Around.visit(x, z, 6, c => c.f > .3 && c.v < 1 && in1(c))) return false;
    for (const c of Heat.cops) if (Math.abs(c.v) < 1 && in1(c)) return false; for (const c of Posse.cars) if (Math.abs(c.v) < 1 && in1(c)) return false;
    return true;
  },
  height: (x, z, y, deck) => deck || overCut(x, z, .2) ? groundY(x, z, y + .5) : terr(x, z),
  clear(a, b, y, coarse) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / (coarse ? .7 : .4)); let h = y; for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (!this.free(x, z, h, coarse)) return false; const g = this.height(x, z, h, Math.abs(terr(x, z) - h) > .8); if (Math.abs(g - h) > .8) return false; h = g; } return true; },
  /* The way over a grid with cells this big, at most this many steps out. Without a way right up to the end it goes as near as it can get. */
  grid(o, q, C, most, coarse) {
    this.searches++; const y0 = o.y || 0, deck = Math.abs(terr(o.x, o.z) - y0) > .8, seen = new Map(), heap = [], h = (x, z) => 1.15 * Math.hypot(q.x - x, q.z - z);
    const push = e => { let n = heap.push(e) - 1; while (n) { const u = n - 1 >> 1; if (heap[u].f <= e.f) break; heap[n] = heap[u]; n = u; } heap[n] = e; };
    const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= e.f) break; heap[n] = heap[c]; n = c; } heap[n] = e; } return top; };
    const inside = !this.free(o.x, o.z, y0, coarse), start = { i: 0, j: 0, x: o.x, z: o.z, y: y0, g: 0, f: h(o.x, o.z), from: null }; seen.set(0, start); push(start); let best = start, bh = start.f;
    const at = (i, j, p) => { const k = i * 4096 + j; let c = seen.get(k); if (c === undefined) { const x = o.x + i * C, z = o.z + j * C, ok = inside && Math.abs(i) + Math.abs(j) < 1.6 / C || this.free(x, z, p.y, coarse); c = ok ? { i, j, x, z, y: this.height(x, z, p.y, deck), g: 1e9, f: 0, from: null } : null; seen.set(k, c); } return c && Math.abs(c.y - p.y) < .9 ? c : null; };
    for (let n = 0; n < most && heap.length; n++) {
      const p = pop(); if (p.done) continue; p.done = 1; const l = h(p.x, p.z); if (l < bh) { bh = l; best = p; } if (l < C * 1.25) break;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const c = at(p.i + a, p.j + b, p); if (!c || c.done || a && b && (!at(p.i + a, p.j, p) || !at(p.i, p.j + b, p))) continue;
        const g = p.g + C * (a && b ? Math.SQRT2 : 1); if (g < c.g) { const e = c.g === 1e9 ? c : { ...c }; e.g = g; e.from = p; e.f = g + h(c.x, c.z); if (e !== c) { c.done = 1; seen.set(e.i * 4096 + e.j, e); } push(e); }
      }
    }
    const path = []; for (let p = best; p && p !== start; p = p.from) path.unshift({ x: p.x, z: p.z }); path.near = bh < Math.max(C * 1.25, 1.7); path.inside = inside; return path;
  },
  /* leave out what they can cut past */
  straight(o, L, coarse) { const out = []; let a = o, i = 0, y = o.y || 0; if (L.inside && L.length) { out.push(a = L[0]); i = 1; } while (i < L.length) { let j = i; for (const k of [12, 6, 3, 1]) if (i + k < L.length && this.clear(a, L[i + k], y, coarse)) { j = i + k; break; } out.push(a = L[j]); y = this.height(a.x, a.z, y); i = j + 1; } return out; },
  /* The point to walk to now for somebody who wants to be where q is. */
  to(o, q) {
    const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < 1.6) { o.nav = null; return q; }
    const now = U.time.value; let w = o.nav;
    if (!w || now > w.until || Math.hypot(q.x - w.x, q.z - w.z) > Math.max(1.2, d * .2)) {
      if (this.left > 0) {
        this.left--; const old = w; w = o.nav = { x: q.x, z: q.z, until: now + .5 + Math.random() * .2, p: [], far: null };
        const n = Math.min(d, 26), ahead = { x: o.x + (q.x - o.x) * n / d, z: o.z + (q.z - o.z) * n / d };
        w.open = d <= 26 && this.clear(o, ahead, o.y || 0);
        if (!w.open) {
          let g = q, L = d > 15 ? null : this.grid(o, q, .55, 900);
          if (!L || !L.near) {
            /* the coarse way holds for a few seconds, unless the other one has gone somewhere else */
            const f = old?.far; if (f && now < f.until && Math.hypot(f.x - q.x, f.z - q.z) < 9) w.far = f; else w.far = { x: q.x, z: q.z, until: now + (this.wide() && d > 30 ? 8 : 3), L: this.grid(o, q, 1.4, this.wide() && d > 30 ? 9000 : 1500, true) } /* the blocks of the 1:1 city are long: look further for the way round, less often */;
            const F = w.far.L; let i = 0, m = 1e9; F.forEach((p, k) => { const r = Math.hypot(p.x - o.x, p.z - o.z); if (r < m) { m = r; i = k; } }); if (F.length) g = F[Math.min(F.length - 1, i + 7)]; w.near = F.near; L = null;
          }
          else w.near = true;
          w.p = !L && this.clear(o, g, o.y || 0) ? [g] : this.straight(o, L || this.grid(o, g, .55, 1100));
        }
      } else if (!w) return q;
    }
    while (w.p.length && Math.hypot(w.p[0].x - o.x, w.p[0].z - o.z) < .3) w.p.shift();
    /* no way there at all: as near as it gets, and wait */
    return w.p[0] || (w.open || w.near ? q : { x: o.x, z: o.z });
  },

  /* ---------- by car ---------- */
  fit: r => r.c >= 1 && r.c <= 5 && !r.gone && !r.bfb && !r.xt && !r.busLink,
  /* the nearest street a police car takes; footpaths and motorways don't count */
  on(x, z, m) { let b = null, l = 1e9; Knit.near(-1, x, z, m, (r, d, s) => { if (this.fit(r) && d < l) { l = d; b = { r, s: clamp(s, 0, r.len) }; } }); return b; },
  /* every place where one can turn off this road: s on it, and t on the other road r. Worked out once per road. */
  links: new WeakMap(),
  crossings(r) {
    let L = this.links.get(r); if (L) return L; this.links.set(r, L = []); const near = new Map(), step = 2.5, n = Math.max(1, Math.ceil(r.len / step));
    for (let i = 0; i <= n; i++) {
      const s = Math.min(r.len, i * step), p = r.pos(s), x = p.x, z = p.z, y = r.hs(s), end = i === 0 || i === n; for (const o of near.values()) o.on = false;
      Knit.near(-1, x, z, 6, (q, d, t) => { if (q === r || !this.fit(q)) return; t = clamp(t, 0, q.len); if (d > (end || t < 2 || t > q.len - 2 ? 5 : 2.2) || Math.abs(q.hs(t) - y) > 1.2) return; let o = near.get(q); if (o && d < o.d) Object.assign(o, { d, s, t }); if (!o) { near.set(q, o = { d, s, t, r: q }); L.push(o); } o.on = true; });
      for (const [q, o] of near) if (!o.on) near.delete(q);
    }
    return L;
  },
  /* Shortest way over the crossings, as points to drive for. Turning round where it stands and going the wrong way down a one-way street cost extra. */
  streets(c, q) {
    const A = this.on(c.x, c.z, 14), B = A && this.on(q.x, q.z, 45); if (!B) return null; const end = B.r.pos(B.s), E = { x: end.x, z: end.z };
    const open = [], seen = new Set(), add = (r, s, d, g, from) => { const k = r.i + ':' + Math.round(s / 5) + ':' + d; if (seen.has(k)) return; const p = r.pos(s); open.push({ k, r, s, d, g, from, f: g + Math.hypot(p.x - E.x, p.z - E.z) }); }, wrong = (r, d) => oneWay(r) && oneWay(r) !== d ? 25 : 0;
    for (const d of [1, -1]) add(A.r, A.s, d, (Math.cos(A.r.ang(A.s) + (d < 0 ? Math.PI : 0) - c.a) < 0 ? 14 : 0) + wrong(A.r, d), null);
    let last = null;
    for (let n = 0; n < 400 && open.length; n++) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[m].f) m = i; const p = open.splice(m, 1)[0]; if (p.goal) { last = p; break; } if (seen.has(p.k)) continue; seen.add(p.k);
      if (p.r === B.r && (B.s - p.s) * p.d >= -1) { const g = p.g + Math.abs(B.s - p.s); open.push({ k: 'goal', goal: 1, r: p.r, s: B.s, d: p.d, g, f: g, from: p }); }
      for (const l of this.crossings(p.r)) { const m = (l.s - p.s) * p.d; if (m < (p.from ? 2 : 0) || m > 320) continue; for (const d of [1, -1]) if ((d > 0 ? l.r.len - l.t : l.t) > 6) add(l.r, l.t, d, p.g + m + 3 + wrong(l.r, d), p); }
    }
    if (!last) return null; const legs = []; for (let p = last; p; p = p.from) legs.unshift(p); const L = [];
    for (let i = 0; i + 1 < legs.length; i++) {
      const p = legs[i], n = legs[i + 1], r = p.r, off = oneWay(r) ? 0 : Math.min(1.9, r.w * .42); let to = n.r === r ? n.s : 0; if (n.r !== r) { const e = n.r.pos(n.s); to = clamp(p.s + p.d * Math.hypot(e.x - r.pos(p.s).x, e.z - r.pos(p.s).z), 0, r.len); let m = 1e9; for (let u = -6; u <= 6; u++) { const t = clamp(to + u, 0, r.len), v = r.pos(t), k = Math.hypot(v.x - e.x, v.z - e.z); if (k < m) { m = k; to = t; } } to -= p.d * 2; }
      for (let s = p.s + p.d * 3; (to - s) * p.d > 0; s += p.d * 3) { const v = r.pos(s, p.d * off); L.push({ x: v.x, z: v.z }); }
    }
    L.push(E); return L;
  },
  /* where a police car steers for, or nothing when it has to feel its own way */
  road(c, q) {
    const now = U.time.value, d = Math.hypot(q.x - c.x, q.z - c.z); let w = c.nav; if (d < 24) { c.nav = null; return null; }
    /* it got stuck on the way: for a while it feels its way instead */
    if (w?.L && c.st > .7) { w.L = null; w.until = now + 5; w.x = q.x; w.z = q.z; }
    if (!w || now > w.until || Math.hypot(q.x - w.x, q.z - w.z) > Math.max(8, d * .25)) { if (this.left <= 0 && w) return w.L && w.L[w.i]; this.left--; const L = this.streets(c, q); w = c.nav = { x: q.x, z: q.z, L, i: 0, until: now + (L ? 5 : 1.5) }; }
    if (!w.L) return null; const L = w.L; let m = 1e9, i = w.i; for (let k = w.i; k < Math.min(L.length, w.i + 14); k++) { const r = Math.hypot(L[k].x - c.x, L[k].z - c.z); if (r < m) { m = r; i = k; } }
    if (m > 16) { w.until = 0; return null; } w.i = i; const look = 6 + Math.abs(c.v) * .35; let k = i; while (k + 1 < L.length && Math.hypot(L[k].x - c.x, L[k].z - c.z) < look) k++; return L[k];
  }
};
{
  const street = Game.street; Game.street = function (dt) { Chase.begin(); return street.call(this, dt); };
  const route = Heat.route; Heat.route = function (c, q) { return Chase.road(c, q) || route.call(this, c, q); };
}
