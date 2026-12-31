/* crossings.js: railroad crossings where a street meets a railway at the same height, and the trains that pass there.
   Lamps and a bell start WARN seconds before a train, then the arms come down. Cars, buses and police wait at the line.
   Whoever is still on the track when the train comes is hit, and a car blows up.
   A crossing C is a box laid along the track: (tx,tz) runs with the rails, (nx,nz) across them; hn and ht are its half sizes. */
'use strict';
const Gates = {
  WARN: 10, EVERY: 120, V: 16, RASH: .15, all: null, near: [], trains: new Map(), pushed: [], sent: [], look: 0,

  /* ---------- where they are ---------- */
  find() {
    const out = [];
    for (const l of Object.values(LN)) {
      if (l.kind !== 'rail') continue;
      for (let s = 0; s < l.len; s += 1.5) {
        const k = l.kd(s); if (k !== 0 && k !== 4) continue;
        const p = l.pos(s, 0), y = l.y(s), t = l.tan(s), x = p.x, z = p.z, a = Math.atan2(t.x, t.z);
        const see = (r, d, u) => {
          if (r.gone || !r.c || r.ramp || r.xt || r.bfb || r.kind === 'walk' || d > 1.2) return;
          const ra = r.ang(u); if (Math.abs(r.hs(u) - y) > 1.2 || Math.abs(Math.sin(ra - a)) < .45) return;
          out.push({ l, s, x, y, z, a, r, u, ra, off: l.off(s) });
        };
        const q = roadAt(x, z, 4); if (q) see(q.r, q.d, q.s);
        District.neighbors(x, z, 1.5, see);
      }
    }
    return this.all = this.group(out);
  },
  /* samples of one place, on any number of tracks and halves of a street, become one crossing */
  group(list) {
    const all = [];
    for (const e of list) {
      let C = all.find(c => Math.hypot(c.x - e.x, c.z - e.z) < 15 && Math.abs(Math.sin(c.a - e.a)) < .35);
      if (!C) all.push(C = { x: e.x, y: e.y, z: e.z, a: e.a, tx: Math.sin(e.a), tz: Math.cos(e.a), e: [] });
      C.e.push(e);
    }
    for (const C of all) {
      C.nx = C.tz; C.nz = -C.tx; let n0 = 1e9, n1 = -1e9, t0 = 1e9, t1 = -1e9; C.lines = []; C.roads = [];
      for (const e of C.e) {
        const dx = e.x - C.x, dz = e.z - C.z, n = dx * C.nx + dz * C.nz, t = dx * C.tx + dz * C.tz, w = e.r.w / Math.abs(Math.sin(e.ra - C.a));
        n0 = Math.min(n0, n - e.off); n1 = Math.max(n1, n + e.off); t0 = Math.min(t0, t - w); t1 = Math.max(t1, t + w);
        const R = C.roads.find(q => q.r === e.r);
        if (!R) C.roads.push({ r: e.r, u: e.u });
      }
      const n = (n0 + n1) / 2, t = (t0 + t1) / 2; C.x += n * C.nx + t * C.tx; C.z += n * C.nz + t * C.tz;
      C.hn = (n1 - n0) / 2 + 1.6; C.ht = (t1 - t0) / 2; C.t = 0; C.on = false; C.arm = 0;
      const far = e => Math.hypot(e.x - C.x, e.z - C.z); // where each line is at the middle
      for (const e of [...C.e].sort((a, b) => far(a) - far(b))) if (!C.lines.some(q => q.l === e.l)) C.lines.push({ l: e.l, s: e.s });
      C.lines.sort((a, b) => a.l.id < b.l.id ? -1 : 1); delete C.e;
    }
    return all;
  },

  /* ---------- when ---------- */
  length: T => T.cars.length * (dim(T.line).L + .6),
  /* seconds until a train reaches this crossing: 0 while it is on it, Infinity when none is coming */
  eta(C) {
    let best = Infinity;
    for (const T of this.running()) for (const q of C.lines) if (q.l === T.line) {
      const half = dim(T.line).L / 2, d = (q.s - T.s) * T.dir - half - C.ht;
      if (d < -(this.length(T) + 2 * C.ht + 3)) continue;
      if (d < 4) return 0;
      if (T.v < .5 && T.state !== 'closing') { if (d < 22) return 0; continue; } // standing at a station
      const own = this.trains.has(T.key), v = T.v; best = Math.min(best, own ? d / v : (Math.sqrt(v * v + 6.4 * d) - v) / 3.2); // one that pulls out gets faster
    }
    return best;
  },
  /* every train on rails now: ours, the player's, those at the platform and the player's own lines */
  running() {
    const G = Game, a = [...this.trains.values()];
    for (const T of [G.T, G.opp, G.leaving, ...G.svc.map(q => q.T), ...Plus.amb.map(q => q.T)]) if (T && T.line && !T.line.street && T.cars && T.s !== undefined) a.push(T);
    return a;
  },
  clock: () => typeof Net !== 'undefined' && Net.id ? Date.now() / 1000 : U.time.value, // in a room everybody sees the same train
  phase(l, dir) { let h = dir > 0 ? 7 : 61; for (const c of l.id) h = (h * 31 + c.charCodeAt(0)) % 997; return h / 997 * this.EVERY; },
  /* where the trains of a line are at time t */
  timetable(l, dir, t) {
    const T = (t + this.phase(l, dir)) / this.EVERY, n = Math.floor(T), out = [], gap = this.EVERY * this.V;
    for (let k = 0; k * gap < l.len + 60; k++) { const u = (T - n + k) * gap; if (u < l.len) out.push({ key: `${l.id}:${dir}:${n - k}`, l, dir, s: dir > 0 ? u : l.len - u }); }
    return out;
  },
  /* the trains of the lines around the player, each drawn where the timetable has it */
  service(p) {
    const want = new Map(), t = this.clock();
    if (!this.quiet) for (const C of this.near) {
      const q = C.lines[0]; // lines that share this track take turns by the clock of the first
      for (const dir of [1, -1]) for (const e of this.timetable(q.l, dir, t)) if (Math.abs(e.s - q.s) < 430) want.set(e.key, e);
    }
    for (const e of this.sent) { e.s = e.s0 + e.dir * (t - e.t0) * this.V; if ((e.s - e.to) * e.dir < 430 && e.s > 0 && e.s < e.l.len) want.set(e.key, e); else e.dead = 1; }
    this.sent = this.sent.filter(e => !e.dead);
    for (const [k, T] of this.trains) if (!want.has(k)) { Game.kill(T); this.trains.delete(k); }
    for (const [k, e] of want) {
      let T = this.trains.get(k);
      if (!T) {
        const [lo, hi] = railLeadBounds(e.l, e.dir); if (e.s < lo || e.s > hi) continue;
        const o = e.l.pos(e.s, 0); if (Math.hypot(o.x - p.x, o.z - p.z) < 70) continue; // never out of thin air beside you
        if ([...this.trains.values()].some(q => { const r = q.car.root.position; return q.dir === e.dir && Math.hypot(r.x - o.x, r.z - o.z) < 90; })) continue;
        T = makeTrain(e.l, e.dir, false); T.side = -1; T.v = this.V; setDoors(T, 0); T.key = k; this.trains.set(k, T);
      }
      T.s = e.s; placeTrain(T);
    }
  },
  /* one more train, for Dev mode */
  send() {
    const p = Game.mapPos(), C = [...this.near].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!C) return null;
    const q = C.lines[0], dir = q.s > 260 ? 1 : -1, s0 = q.s - dir * 250; this.sent.push({ key: 'dev' + U.time.value, l: q.l, dir, s0, s: s0, to: q.s, t0: this.clock() }); return C;
  },

  /* ---------- who waits ---------- */
  /* how far a nose L ahead of (x,z) is from the line it has to stop at; Infinity when it isn't heading over this crossing */
  room(C, x, y, z, a, L) {
    if (Math.abs(y - C.y) > 3) return Infinity;
    const fx = Math.sin(a), fz = Math.cos(a), dx = x - C.x, dz = z - C.z, q = dx * C.nx + dz * C.nz, v = fx * C.nx + fz * C.nz;
    if (Math.abs(v) < .35) return Infinity;
    const d = (-Math.sign(v) * (C.hn + 3) - q) / v, t = (dx + fx * d) * C.tx + (dz + fz * d) * C.tz;
    if (Math.abs(t) > C.ht + 1.2 || q * Math.sign(v) > C.hn + 3) return Infinity;
    return d - L;
  },
  /* the way over, from the line to where a tail is clear */
  span: (C, a, L) => (2 * C.hn + 3.6) / Math.max(.35, Math.abs(Math.sin(a) * C.nx + Math.cos(a) * C.nz)) + 2 * L,
  /* traffic stands on the far side, so there is no room to clear the track */
  full(C, x, y, z, a, L, room, self) {
    const fx = Math.sin(a), fz = Math.cos(a), far = L + room + this.span(C, a, L) + 1;
    return Around.visit(x + fx * far / 2, z + fz * far / 2, far / 2 + 3, o => {
      if (o === self || o.f < .3 || o.v > 1.2 || Math.abs(o.y - y) > 2.5 || Math.cos(o.a - a) < .5) return false;
      const dx = o.x - x, dz = o.z - z, u = dx * fx + dz * fz - 2.3 - (o.L6 || 0);
      return u > L + room - .5 && u < far && Math.abs(dx * fz - dz * fx) < 1.7;
    });
  },
  /* The room in front of a driver that has to stop, or Infinity. One in seven rolls onto the track behind a queue. */
  hold(o, x, y, z, a, L, dt) {
    for (const C of this.near) {
      const d = this.room(C, x, y, z, a, L); if (d === Infinity || d > 30 || d < -.8) continue;
      if (o.gate !== C) { o.gate = C; o.rash = !o.car && Math.random() < this.RASH; o.kept = 0; }
      if (C.on) { if (C.t < 2 && d < o.v * o.v / 11) continue; return d; } // too close to stop when the lamps start
      if (!o.rash && d < Math.max(5, o.v * o.v / 8) && o.kept < 25 && this.full(C, x, y, z, a, L, d, o)) { o.kept += dt; return d; }
    }
    return Infinity;
  },
  car(c, go, an, dt) {
    const d = this.hold(c, c.x, c.y, c.z, an, 2.3 + c.L6, dt); if (d === Infinity) return go;
    if (d < 3) { c.atRed = true; c.gated = U.time.value; } if (d < .25 && c.v < 3 && go >= 0) c.v = 0;
    return Math.min(go, d < .25 ? 0 : RightOfWay.brake(d - .2));
  },
  bus(T, by) {
    if (!by || !this.near.length || !(T.line.street || T.line.kind === 'bus' || T.line.kind === 'tless')) return false;
    const r = T.car.root, p = r.position, d = this.hold(T, p.x, p.y - dim(T.line).fl, p.z, r.rotation.y + Math.PI, dim(T.line).L / 2, Math.abs(by) / Math.max(T.v, 1));
    if (d === Infinity) return false;
    T.v = Math.min(T.v, Math.sqrt(Math.max(0, 7 * (d - .2)))); if (d > .3 + Math.abs(by)) return false;
    T.held = 0; return true;
  },
  /* somebody on foot about to step onto the track */
  foot(p) {
    for (const C of this.near) if (C.on && Math.abs(p.y - C.y) < 3) {
      const dx = p.x - C.x, dz = p.z - C.z, q = dx * C.nx + dz * C.nz, v = Math.sin(p.a) * C.nx + Math.cos(p.a) * C.nz, n = Math.abs(q);
      if (n > C.hn - .2 && n < C.hn + 1.3 && q * v < 0 && Math.abs(v) > .3 && Math.abs(dx * C.tx + dz * C.tz) < C.ht + 5) return true;
    }
    return false;
  },
  police(c, go, dt) {
    for (const C of this.near) if (C.on) { const d = this.room(C, c.x, c.y, c.z, c.a, 2.3); if (d > -.8 && d < 30 && !(d < c.v * c.v / 14 && C.t < 2)) { const v = d < .3 ? 0 : Math.sqrt(13 * (d - .3)); go = Math.min(go, v); if (c.v > v) c.v = Math.max(v, c.v - 15 * dt); } }
    return go;
  },

  /* ---------- who gets hit ---------- */
  /* is (x,z) inside a train car, pad wider than it is? */
  under(T, x, y, z, pad) {
    const h = dim(T.line).L / 2;
    return T.cars.some(c => { const p = c.root.position, a = c.root.rotation.y, dx = x - p.x, dz = z - p.z; return Math.abs(y + dim(T.line).fl - p.y) < 2.6 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < h + pad && Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < 1.4 + pad; });
  },
  way(T) { const a = T.car.root.rotation.y + Math.PI; return { x: Math.sin(a), z: Math.cos(a) }; },
  crash(x, y, z, T) { const w = this.way(T); this.pushed.push({ x, z, vx: w.x * T.v * .7, vz: w.z * T.v * .7, t: U.time.value + 1 }); if (Math.hypot(x - EYE.p.x, z - EYE.p.z) < 120) Snd.play('hit'); },
  /* a wreck goes the way the train was going */
  thrown(b, x, z) { const k = this.pushed.find(q => Math.hypot(q.x - x, q.z - z) < 3 && q.t > U.time.value); if (!b || !k) return b; k.t = 0; b.vx += k.vx; b.vz += k.vz; return b; },
  strike(C, T) { this.mute = 1; try { this.sweep(C, T); } finally { this.mute = 0; } },
  sweep(C, T) {
    Around.visit(C.x, C.z, C.hn + C.ht + 5, c => {
      if (c.f < .3 || c.remoteTraffic || c.fuse > 0 || ![-1.3, 0, 1.3].some(u => this.under(T, c.x + Math.sin(c.a) * u, c.y, c.z + Math.cos(c.a) * u, .7))) return;
      this.crash(c.x, c.y, c.z, T); c.hp = 0; c.fuse = .01;
    });
    for (const p of [...Peds.a]) if (p.r && !p.rag && !p.dead && !p.remote && Math.abs(p.x - C.x) < 30 && Math.abs(p.z - C.z) < 30 && this.under(T, p.x, p.y, p.z, .25)) { const w = this.way(T); Impact.hit(p.x, p.y, p.z, 'chest', 90, V3(w.x, .3, w.z)); Folk.hurt(p, 999, V3(w.x, .5, w.z), T.v, 'chest', 1); }
    for (const c of [...Heat.cops, ...Posse.cars]) if (!c.remote && !(c.fuse > 0) && this.under(T, c.x, c.y, c.z, .9)) { this.crash(c.x, c.y, c.z, T); c.hp = 0; c.fuse = .01; c.remoteFuse = 1; }
    for (const h of [...Hail.a]) if (h.T) {
      const p = h.T.car.root.position, a = h.T.car.root.rotation.y, L = dim(h.l).L / 2 - 1; if (![-L, -L / 2, 0, L / 2, L].some(u => this.under(T, p.x + Math.sin(a) * u, p.y - dim(h.l).fl, p.z + Math.cos(a) * u, 1))) continue;
      const { x, y, z } = p; this.crash(x, y, z, T); Hail.back(h); Boom.at(x, y + .8, z, 7, 120, 0);
    }
  },
  player(dt) {
    const P = Game.P; this.hurt = (this.hurt || 0) - dt; if (Game.mode !== 'street' || Under() || this.hurt > 0 || Dev.fly) return;
    for (const T of this.trains.values()) {
      const v = Game.veh, big = v && (v.type === 'car' || v.type === 'bus'), a = v ? v.h + Math.PI : 0, L = big ? (v.L || 2.2) - .6 : 0;
      if (![-L, 0, L].some(u => this.under(T, P.x + Math.sin(a) * u, P.y, P.z + Math.cos(a) * u, big ? .8 : .25))) continue;
      const w = this.way(T); this.hurt = 2.5; Snd.play('hit'); Game.shake(1);
      if (big) { if (!(v.fuse > 0 && v.fuse < .1)) { this.crash(P.x, P.y, P.z, T); v.hp = 0; v.fuse = .01; UI.toast('Hit by a train', 'Never stop on the tracks.', 3); } return; }
      Impact.hit(P.x, P.y, P.z, 'chest', 90, V3(w.x, .3, w.z)); P.kx += w.x * 22; P.kz += w.z * 22; if (!Dev.god && !sb().god) Game.killed = 'You were hit by a train'; Game.hurt(999, 1); if (Game.save.hp > 0) Game.killed = ''; return;
    }
  },

  /* ---------- what you see and hear ---------- */
  /* one post on the right of each way in; its arm reaches over the lanes that come this way */
  posts(C) {
    const out = [];
    for (const { r, u } of C.roads) for (const side of [1, -1]) {
      const ra = r.ang(u), sn = Math.abs(Math.sin(ra - C.a)), one = oneWay(r), d = -side; if (one && one !== d) continue;
      const n = r.pos(u), q0 = (n.x - C.x) * C.nx + (n.z - C.z) * C.nz, up = Math.sign(Math.sin(ra) * C.nx + Math.cos(ra) * C.nz) || 1;
      const s = u + (side * (C.hn + 1.7) - up * q0) / sn * 1; if (s < 0 || s > r.len) continue;
      const a = r.ang(s) + (d > 0 ? 0 : Math.PI), p = r.pos(s), w = r.w + .55, x = p.x - Math.cos(a) * w, z = p.z + Math.sin(a) * w;
      out.push({ x, z, y: Math.max(r.hs(s) - .1, terr(x, z) - .3), a, len: clamp(one ? 2 * r.w + .4 : r.w + .4, 2.4, 9), r, s, w: r.w, one });
    }
    return out;
  },
  build(C) {
    C.G = new T3.Group(); C.posts = this.posts(C); W.city.add(C.G);
    for (const q of C.posts) {
      const o = new T3.Group(), g = new GB(); o.position.set(q.x, q.y, q.z); o.rotation.y = q.a;
      g.box(0, .25, 0, .55, .7, .55, '#8d9094'); g.cyl(0, .5, 0, .07, 3.3, '#c9cdd0'); g.box(0, 1.05, .22, .34, .5, .34, '#a7abb0');
      for (const s of [-1, 1]) g.box(0, 3.45, -.1, 1.5, .24, .04, '#f4f4f0', { rz: s * .82 });
      g.box(0, 2.55, -.06, 1.15, .1, .1, '#22262a'); for (const s of [-1, 1]) { g.add('cyl', s * .45, 2.55, -.1, .27, .05, .27, '#101214', { rx: Math.PI / 2 }); g.add('cyl', s * .45, 2.55, -.15, .15, .05, .15, '#4a1210', { rx: Math.PI / 2 }); }
      const line = q.r.w * (q.one ? 2 : 1) - .3, n = 6; // where to stop, laid on the road a piece at a time
      for (let i = 0; i < n; i++) { const u = .55 + (i + .5) * line / n, x = q.x + Math.cos(q.a) * u - Math.sin(q.a) * 1.15, z = q.z - Math.sin(q.a) * u - Math.cos(q.a) * 1.15; g.box(u, groundY(x, z, q.y + 1) - q.y + .03, -1.15, line / n, .02, .4, '#e9e9e2'); }
      o.add(g.mesh());
      q.lamps = [-1, 1].map(s => { const b = new GB(); b.add('cyl', s * .45, 2.55, -.17, .17, .05, .17, '#ff2a18', { rx: Math.PI / 2, glow: 9 }); const m = b.mesh(MAT.vc, false); m.visible = false; o.add(m); return m; });
      q.arm = new T3.Group(); q.arm.position.set(0, 1.12, .02); const b = new GB(); b.box(-.45, 0, 0, .7, .2, .14, '#6d7276');
      for (let i = 0, n = Math.ceil(q.len / .6); i < n; i++) b.box(.2 + (i + .5) * q.len / n, 0, -.06, q.len / n, .13, .05, i % 2 ? '#f6f5f0' : '#d3231c', { glow: .12 });
      for (const u of [.45, .72, .97]) b.box(.2 + q.len * u, .11, -.06, .1, .1, .1, '#ff3a24', { glow: 3 });
      q.bar = b.mesh(); q.arm.add(q.bar); q.arm.rotation.z = 1.42; o.add(q.arm); q.snap = 0; C.G.add(o);
    }
  },
  drop(C) { if (C.G) { disposeTree(C.G); C.G = null; C.posts = null; } },
  /* the player drives through an arm that is down */
  smash(C) {
    const v = Game.veh, P = Game.P; if (Game.mode !== 'street' || !v || C.arm < .7) return;
    for (const q of C.posts) {
      if (q.snap > 0) continue; const dx = P.x - q.x, dz = P.z - q.z, u = dx * Math.sin(q.a) + dz * Math.cos(q.a), w = dx * Math.cos(q.a) - dz * Math.sin(q.a);
      if (Math.abs(u) > (v.L || 1) + .3 || w < -.5 || w > q.len + 1 || Math.abs(P.y - q.y) > 2.5) continue;
      q.snap = 45; Snd.play('hit'); Game.shake(.25); const m = q.bar.clone(); m.geometry = q.bar.geometry.clone(); q.bar.visible = false;
      Phys.piece(m, q.x, q.y + 1.2, q.z, { ry: q.a, vx: -Math.sin(v.h) * 5, vz: -Math.cos(v.h) * 5, vy: 3, wy: 2.5, wx: 1.5, life: 14 });
    }
  },
  sound(C, d, dt) {
    if (!Snd.ctx || d > 75 || UI.open) return;
    if ((C.ding = (C.ding || 0) - dt) < 0) { C.ding = .42; const v = .13 * (1 - d / 75) ** 1.4; Snd.tone(1320, .34, { v, type: 'triangle' }); Snd.tone(2110, .2, { v: v * .4 }); }
  },
  rolling(T, p, dt) {
    if (!Snd.ctx || UI.open) return; const r = T.car.root.position, c = T.cars[T.cars.length - 1].root.position, d = Math.min(Math.hypot(r.x - p.x, r.z - p.z), Math.hypot(c.x - p.x, c.z - p.z));
    if (d < 80 && (T.rum = (T.rum || 0) - dt) < 0) { T.rum = .3; Snd.nz(.5, 170, { v: .3 * (1 - d / 80), type: 'lowpass', a: .1 }); }
    if (!T.blown && d < 170 && this.near.some(C => C.lines.some(q => q.l === T.line && (q.s - T.s) * T.dir > 20 && (q.s - T.s) * T.dir < 95))) { T.blown = 1; const v = .13 * (1 - d / 170); [[0, .9], [1.15, .9], [2.3, .35], [2.9, 1.5]].forEach(([del, n]) => [311, 370, 466].forEach(f => Snd.tone(f, n, { v, del, type: 'sawtooth', a: .05 }))); } // long, long, short, long
  },

  wipe() { for (const T of this.trains.values()) Game.kill(T); this.trains.clear(); this.sent = []; for (const C of this.near) { this.drop(C); C.on = false; C.t = C.arm = 0; } this.near = []; this.look = 0; },
  update(dt) {
    const G = Game, m = G.mode; if (!(m === 'street' || m === 'platform' || m === 'train') || Under() || UI.fading && !this.near.length) { if (this.near.length || this.trains.size) this.wipe(); return; }
    const p = m === 'street' ? G.P : G.mapPos();
    if ((this.look -= dt) < 0) {
      this.look = .5; const near = (this.all || this.find()).filter(C => Math.hypot(C.x - p.x, C.z - p.z) < (C.G ? 215 : 190) && (!Live.on || Live.gate(C)));
      for (const C of this.near) if (!near.includes(C)) { this.drop(C); C.on = false; C.t = C.arm = 0; }
      this.near = near; for (const C of near) if (!C.G) this.build(C);
    }
    /* our own trains only run past you in the street: a ride and a platform have theirs */
    if (m === 'street' || G.T && G.T.line.street) this.service(p); else if (this.trains.size) { for (const T of this.trains.values()) G.kill(T); this.trains.clear(); }
    for (const T of this.trains.values()) this.rolling(T, p, dt);
    for (const C of this.near) {
      const was = C.on, eta = this.eta(C), d = Math.hypot(C.x - p.x, C.z - p.z); C.on = eta < this.WARN; C.t = C.on === was ? C.t + dt : 0;
      C.arm = clamp(C.arm + (C.on ? C.t > 2.5 ? dt / 2.6 : 0 : -dt / 2.4)); const blink = Math.floor(U.time.value * 1.6) % 2;
      for (const q of C.posts) { q.lamps[0].visible = C.on && !blink; q.lamps[1].visible = C.on && !!blink; q.arm.rotation.z = 1.42 * (1 - smooth(0, 1, C.arm)); if (q.snap > 0 && (q.snap -= dt) <= 0) q.bar.visible = true; }
      if (C.on) this.sound(C, d, dt); this.smash(C);
      if (eta === 0) for (const T of this.running()) if (T.v > 2 && C.lines.some(q => q.l === T.line)) this.strike(C, T);
    }
    this.player(dt); if (this.pushed.length) this.pushed = this.pushed.filter(k => k.t > U.time.value);
  }
};
{
  const speed = RightOfWay.speed; RightOfWay.speed = function (c, go, an, dt) { const v = speed.call(this, c, go, an, dt); return Gates.near.length ? Gates.car(c, v, an, dt) : v; };
  const stop = StreetLights.stop; StreetLights.stop = function (T, by) { const red = stop.call(this, T, by); return Gates.bus(T, by) || red; };
  const roll = Heat.roll; Heat.roll = function (c, tx, tz, go, dt, ...a) { return roll.call(this, c, tx, tz, Gates.near.length ? Gates.police(c, go, dt) : go, dt, ...a); };
  const wreck = Boom.wreck; Boom.wreck = function (id, x, y, z, ...a) {
    if (!Gates.pushed.some(q => Math.hypot(q.x - x, q.z - z) < 3 && q.t > U.time.value)) return wreck.call(this, id, x, y, z, ...a);
    Gates.mute = 1; let b; try { b = Gates.thrown(wreck.call(this, id, x, y, z, ...a), x, z); } finally { Gates.mute = 0; }
    for (const T of Hit.cars()) if (T.q.fuse > 0 && Math.hypot(T.x - x, T.z - z) < 8) Gates.pushed.push({ x: T.x, z: T.z, vx: 0, vz: 0, t: U.time.value + 1 }); // cars it sets off are not your doing either
    return b;
  };
  const crime = Law.crime; Law.crime = function (...a) { if (!Gates.mute) return crime.apply(this, a); };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); try { Gates.update(dt); } catch (e) { console.warn(e); Gates.wipe(); } };
  const sky = DevUI.sky; DevUI.sky = function () {
    const base = sky.call(this); if (!Dev.on) return base;
    return base + this.h('Railroad crossings') + this.seg([this.b('Go to a crossing', () => {
      const A = Gates.all || Gates.find(), C = A[Gates.stop = ((Gates.stop ?? -1) + 1) % A.length], { r, u } = C.roads[0], s = clamp(u + 26, 0, r.len), p = r.pos(Math.abs(s - u) > 12 ? s : clamp(u - 26, 0, r.len), r.w + 1.2);
      Dev.mark(); Dev.go(p.x, p.z, Math.atan2(p.x - C.x, p.z - C.z));
    }), this.b('Send a train', () => { if (!Gates.send()) UI.toast('No crossing nearby', 'Use “Go to a crossing” first.', 2); })]);
  };
}
