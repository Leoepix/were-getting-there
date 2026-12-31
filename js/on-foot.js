/* on-foot.js: how people on the pavement get past things. Foot finds a way round whatever stops a walker (a station entrance, a planter, a car
   that stands across their way), holds them back while a car or bus goes by in front of them, and keeps them on the kerb while one stands in the way.
   updatePeds in life.js asks it. Run node --test raw/rig/on-foot.test.cjs. */
'use strict';
const Foot = {
  CELL: .5, R: 18, /* cells each way: nine metres */ left: 0, searches: 0,
  begin() { this.left = 2; },
  free: (x, z, y) => !solidAt(x, z, .27) && !walkerBlocked(x, z, y),
  /* the kerb line at s, moved in or out where something stands on it, or nothing where it is shut */
  kerb(p, s) { for (const o of [p.go > 0 || p.xg ? Math.min(p.o, 1) : p.o, 1.15, .5, 1.95]) { const q = p.r.pos(s, p.sd * (p.r.kind === 'walk' ? .26 : p.r.w + o)); if (this.free(q.x, q.z, p.y)) return { x: q.x, z: q.z, s }; if (p.r.kind === 'walk') break; } return null; },
  /* how far out on a roadway this is */
  deep(x, z) { const q = walkRoad(x, z); return q && q.r.c && q.r.kind !== 'walk' ? q.r.w - q.d : -9; },
  road(x, z) { return this.deep(x, z) > .1; },
  /* where on their own street they could carry on, behind whatever is in the way */
  goals(p) {
    if (p.joining) { const q = walkTarget(p), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 8.5) return [{ x: q.x, z: q.z, s: p.s }]; const o = []; for (let u = 8; u > 3; u -= 1.5) o.push({ x: p.x + (q.x - p.x) / d * u, z: p.z + (q.z - p.z) / d * u, s: p.s }); return o.filter(q => this.free(q.x, q.z, p.y)); }
    const L = [], over = p.go > 0 || p.xg || p.fl > 0; let last = { x: p.x, z: p.z }, shut = 0;
    for (let k = .5; k <= 13; k += .5) {
      const s = p.s + p.d * k; if (s < .3 || s > p.r.len - .3) break;
      const q = this.kerb(p, s), gap = !q || !this.free((q.x + last.x) / 2, (q.z + last.z) / 2, p.y); if (q) last = q; if (gap && !shut) { shut = k; L.length = 0; continue; }
      if (q && (shut || k >= 2.5) && Math.hypot(q.x - p.x, q.z - p.z) < 8.6 && (over || !this.road(q.x, q.z))) L.push(q);
    }
    return L;
  },
  /* The shortest way over a small grid to any of the goals, or null. Whoever a car has rolled up against may step out of it, and those on the pavement go along the edge of the road at most. */
  search(p, goals) {
    const R = this.R, C = this.CELL, W = 2 * R + 1, at = (i, j) => (i + R) * W + j + R, ends = new Map(); this.searches++;
    for (const g of goals) { const i = Math.round((g.x - p.x) / C), j = Math.round((g.z - p.z) / C); if (Math.abs(i) <= R && Math.abs(j) <= R && !ends.has(at(i, j))) ends.set(at(i, j), g); }
    if (!ends.size) return null;
    const cost = new Float32Array(W * W).fill(1e9), from = new Int32Array(W * W).fill(-1), ok = new Int8Array(W * W), done = new Uint8Array(W * W), over = p.go > 0 || p.xg || p.fl > 0, inside = !this.free(p.x, p.z, p.y);
    const open = (i, j) => { const k = at(i, j); if (!ok[k]) { const x = p.x + i * C, z = p.z + j * C; ok[k] = inside && Math.abs(i) + Math.abs(j) < 3 || this.free(x, z, p.y) && !isWater(x, z) ? over ? 1 : (r => r > .55 ? -1 : r > .1 ? 2 : 1)(this.deep(x, z)) : -1; } return ok[k]; };
    const heap = [[0, 0, 0]], push = e => { let n = heap.push(e) - 1; while (n) { const u = n - 1 >> 1; if (heap[u][0] <= e[0]) break; heap[n] = heap[u]; n = u; } heap[n] = e; };
    const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[n] = heap[c]; n = c; } heap[n] = e; } return top; };
    cost[at(0, 0)] = 0;
    while (heap.length) {
      const [d, i, j] = pop(), k = at(i, j); if (done[k]) continue; done[k] = 1;
      if (ends.has(k)) {
        const path = [ends.get(k)]; for (let q = from[k]; q >= 0 && q !== at(0, 0); q = from[q]) path.unshift({ x: p.x + (Math.floor(q / W) - R) * C, z: p.z + (q % W - R) * C });
        return this.straight(p, path, inside);
      }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const I = i + a, J = j + b; if (Math.abs(I) > R || Math.abs(J) > R) continue; const n = at(I, J); if (done[n]) continue; const o = open(I, J);
        if (o < 0 || a && b && (open(I, j) < 0 || open(i, J) < 0)) continue; const c = d + Math.hypot(a, b) * (o === 2 ? 7 : 1); if (c < cost[n]) { cost[n] = c; from[n] = k; push([c, I, J]); }
      }
    }
    return null;
  },
  /* leave out the points they can cut past */
  straight(p, path, inside) {
    const out = [], clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z); if (d > 5) return false; for (let u = .3; u < d; u += .3) { const x = a.x + (b.x - a.x) * u / d, z = a.z + (b.z - a.z) * u / d; if (!this.free(x, z, p.y) || !(p.go > 0 || p.xg || p.fl > 0) && this.road(x, z)) return false; } return true; };
    let a = p, i = 0; if (inside) { out.push(a = path[0]); i = 1; }
    while (i < path.length) { let j = i; while (j + 1 < path.length && clear(a, path[j + 1])) j++; out.push(a = path[j]); i = j + 1; }
    return out;
  },
  /* called at the end of every step: have they got anywhere? */
  tick(p, sp, dt) {
    if (p.jx === undefined || p.jid !== p.spawnId || !(sp > 0)) { p.jx = p.x; p.jz = p.z; p.jt = p.jn = 0; if (p.jid !== p.spawnId) p.fails = 0; p.jid = p.spawnId; return; }
    /* up and down the same short stretch: there is no way on along this side */
    if (p.d !== p.ld) { p.ld = p.d; if (p.tid === p.spawnId && Math.hypot(p.x - p.tx, p.z - p.tz) < 28) p.tn++; else { p.tid = p.spawnId; p.tn = 0; p.tx = p.x; p.tz = p.z; } }
    if (p.tn > 2 && p.tid === p.spawnId && !p.joining && !(p.go > 0) && !p.xg) { if (this.over(p)) p.tn = 0; else if (p.tn > 5 && (!inView(p.x, p.z) || Math.hypot(p.x - Game.P.x, p.z - Game.P.z) > 15)) p.out = 1; }
    if ((p.jt += dt) < .7) return; const far = Math.hypot(p.x - p.jx, p.z - p.jz); if (far > .3 * sp * p.jt) { p.jx = p.x; p.jz = p.z; p.jt = p.jn = 0; return; }
    /* a car that stands in the way may be off again in a moment */
    if (!p.jn && p.xg && !(p.fl > 0) && !solidAt(p.x, p.z, .7)) { p.jn = 1; p.jt = -.8; return; }
    if (this.left < 1) return; this.left--; p.jx = p.x; p.jz = p.z; p.jt = p.jn = 0; this.round(p);
  },
  /* to the pavement on the other side */
  over(p) {
    if (!p.r.c || p.r.kind === 'walk' || p.r.lifted(p.s) || p.r.w > 9) return false; const w = p.r.w, y = p.y, q = p.r.pos(p.s, -p.sd * (w + 1.3)); if (!this.free(q.x, q.z, y) || Math.abs(groundY(q.x, q.z, y + .5) - y) > 1.2) return false;
    if (inView(p.x, p.z) && !RightOfWay.walk(p.x, p.z, y, p.r.ang(p.s) + Math.PI / 2, w + 1, 0)) return false;
    p.sd *= -1; p.o = 1.3; p.joining = true; p.go = 2 * w / 1.5 + 2; p.pace = 1.5; p.jt = 0; p.via = null; return true;
  },
  round(p) {
    const g = this.goals(p), way = g.length ? this.search(p, g) : null;
    if (way) { p.via = way; p.vt = 0; p.vs = way[way.length - 1].s; return true; }
    /* no way past: turn round, and after a few goes at it take whichever pavement is nearest */
    p.fails = (p.fails || 0) + 1;
    /* shut in on this side, between walls that stand out to the kerb: over to the other pavement */
    if (p.fails % 4 === 2 && this.over(p)) return true;
    if (!p.joining && p.fails % 3) { p.d *= -1; return false; }
    const f = LocalRouting.nearest(p.x, p.z, 30, true); if (f) { p.r = f.r; p.s = f.s; if (f.sd) p.sd = f.sd; if (Math.random() < .5) p.d *= -1; p.joining = true; }
    if (p.fails > 5 && (!inView(p.x, p.z) || p.fails > 8 && Math.hypot(p.x - Game.P.x, p.z - Game.P.z) > 15)) p.out = 1; return false;
  },
  /* along the way round. False when there is none, or it has just ended. */
  follow(p, dt, sp) {
    const L = p.via; if (!L) return false; if (p.vid !== p.spawnId) { if (p.vt) { p.via = null; return false; } p.vid = p.spawnId; }
    p.vt += dt; let q = L[0]; while (q && Math.hypot(q.x - p.x, q.z - p.z) < .16) { L.shift(); q = L[0]; }
    if (!q || p.vt > 14) { if (!q) p.s = clamp(p.vs, 0, p.r.len); p.via = null; p.vid = 0; return false; }
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), mv = Math.min(d, Math.max(sp, .9) * dt), u = Math.min(d, Math.max(mv, .3)), x = p.x + dx / d * u, z = p.z + dz / d * u;
    if (walkerBlocked(x, z, p.y) && !walkerBlocked(p.x, p.z, p.y)) { p.gv = damp(p.gv || 0, 0, 10, dt); drawStreetPed(p); if ((p.vw = (p.vw || 0) + dt) > 1.2) { p.vw = 0; p.via = null; p.vid = 0; p.jt = 1; } return true; }
    p.vw = 0; p.x += dx / d * mv; p.z += dz / d * mv; p.y = groundY(p.x, p.z, p.y + .3); p.a += clamp(angDiff(p.a, Math.atan2(dx, dz)), -7 * dt, 7 * dt); p.gv = damp(p.gv || 0, mv / Math.max(dt, .001) / 1.45, 8, dt);
    if ((p.ck -= dt) < 0) { p.ck = .4; p.xg = this.deep(p.x, p.z) > .7; }
    drawStreetPed(p); return true;
  },
  /* A driver who has waited this many seconds for people gets a gap. Where a crowd never ends, nobody would ever drive there again, and the street behind fills up. */
  FAIR: 6, AHEAD: 11,
  /* the strip such a driver is about to use: is this spot in it? */
  strip(o, x, z) { const s = Math.sin(o.a), c = Math.cos(o.a), dx = x - o.x, dz = z - o.z, u = dx * s + dz * c; return u > 0 && u < this.AHEAD + (o.L6 || 0) && Math.abs(dx * c - dz * s) < 1.75; },
  owed(x, z, y, f) { return Around.visit(x, z, 15, o => o.wp > this.FAIR && o.f > .3 && !o.atRed && Math.abs((o.y || 0) - y) < 2.4 && f(o)); },
  turn9(p, near, far) { return this.owed(p.x, p.z, p.y, o => !this.strip(o, p.x, p.z) && (this.strip(o, near.x, near.z) || this.strip(o, far.x, far.z))); },
  /* On the road, and something is about to go by right in front of them: stand still until it has. */
  hold(p, dt) {
    if (!(p.xg || p.go > 0) || p.dare || p.fl > 0) return false; if (this.owed(p.x, p.z, p.y, o => this.strip(o, p.x, p.z))) return false; /* somebody waits for them already */ const s = Math.sin(p.a), c = Math.cos(p.a), near = { x: p.x + s * .7, z: p.z + c * .7 }, far = { x: p.x + s * 1.7, z: p.z + c * 1.7 };
    const by = (o, a, v, w, L) => {
      if (v < 1 || Math.abs(o.y - p.y) > 2.4) return false; const f = Math.sin(a), g = Math.cos(a), spot = q => { const x = q.x - o.x, z = q.z - o.z, u = x * f + z * g; return Math.abs(x * g - z * f) < w && u > -L - .3 && u < L + 1 + v * 1.3; };
      return !spot(p) /* in its way already: get on with it */ && (spot(near) || spot(far));
    };
    const wait = this.turn9(p, near, far) || Around.visit(p.x, p.z, 15, o => o.f > .3 && by(o, o.a, o.v, 1.35, 2.2 + (o.L6 || 0))) || Around.buses.some(T => T !== Game.veh?.T && by(T.car.root.position, T.car.root.rotation.y + Math.PI, Math.abs(T.v || 0), 1.7, dim(T.line).L / 2));
    p.hw = wait ? (p.hw || 0) + dt : 0; if (!wait || p.hw > 8) return false;
    if (p.go > 0) p.go += dt; p.jt = 0; p.gv = damp(p.gv || 0, 0, 12, dt); drawStreetPed(p); return true;
  },
  /* The driver has waited long enough and waves: whoever stands in front goes to the nearest pavement. */
  shoo(c, loud) {
    for (const p of Around.crossing) {
      if (loud && p.r && !p.dare && !(p.fl > 0) && Math.abs((p.y || 0) - (c.y || 0)) < 2 && this.strip(c, p.x, p.z)) { p.fl = 1.3; p.via = null; p.cross = null; if (Math.hypot(c.x - Game.P.x, c.z - Game.P.z) < 40) Snd.play('honk'); continue; }
      if (!p.r || p.dare || p.fl > 0 || p.via || p.cross || this.left < 1 || Math.abs((p.y || 0) - (c.y || 0)) > 2 || !this.strip(c, p.x, p.z)) continue; const g = [];
      for (let d = 2; d < 9 && g.length < 6; d += 1) for (let a = 0; a < TAU; a += Math.PI / 6) { const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!this.strip(c, x, z) && !this.road(x, z) && this.free(x, z, p.y)) g.push({ x, z, s: p.s }); }
      if (!g.length) continue; this.left--; const go = p.go; p.go = Math.max(p.go || 0, 1); const way = this.search(p, g); p.go = go; if (way) { p.via = way; p.vt = 0; p.vs = p.s; p.joining = true; p.pace = Math.max(p.pace || 0, 1.8); }
    }
  },
  /* Before stepping off: does something stand across the way over? c is the crossing kerbAhead found. */
  shut(p, c) {
    const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || 1, end = Math.min(2 * d, c.len + 1);
    if (this.owed(p.x, p.z, p.y, o => { for (let u = .4; u < c.len; u += .8) if (this.strip(o, p.x + dx / d * u, p.z + dz / d * u)) return true; return false; })) return true;
    for (let u = .7; u < end; u += .8) if (walkerBlocked(p.x + dx / d * u, p.z + dz / d * u, p.y)) return true; return false;
  }
};
{ const peds = updatePeds; updatePeds = function (...a) { Foot.begin(); return peds.apply(this, a); }; }
