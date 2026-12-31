/* sandbox.js — hitboxes, bodies, explosions, things that break, and the sandbox menu (key O, or Pause). Falling is all in gravity.js, police are in law.js. */
'use strict';
SAVE0_EXTRA.sb = { cops: 1, blood: 1, god: 0, nos: 0, box: 0, g: 1, put: [] }; Game.save.sb = JSON.parse(JSON.stringify(SAVE0_EXTRA.sb));
const sb = () => { const S = Game.save, d = SAVE0_EXTRA.sb; if (!S.sb) S.sb = {}; for (const k in d) if (S.sb[k] === undefined) S.sb[k] = JSON.parse(JSON.stringify(d[k])); return S.sb; };
const outside = () => Game.mode === 'street' && !Under();

/* ---------------- hitboxes ----------------
   Only for damage; walking into things still uses the city's own solids. A person is a head, a chest and legs. A car is a body, a cabin and four wheels, turned with the car. */
const Hit = {
  PERSON: [['head', 1.5, 1.82, .15, 4], ['chest', .92, 1.5, .205, 1], ['leftArm', .82, 1.44, .082, .75, .232], ['rightArm', .82, 1.44, .082, .75, -.232], ['leftLeg', .02, .92, .112, .6, .095], ['rightLeg', .02, .92, .112, .6, -.095]],
  /* where a line first meets an upright round-sided part */
  tube(o, d, max, x, z, y0, y1, r) {
    const ax = o.x - x, az = o.z - z, a = d.x * d.x + d.z * d.z, b = ax * d.x + az * d.z, c = ax * ax + az * az - r * r; let t; if (a < 1e-6) { if (c > 0) return -1; t = d.y > 0 ? y0 - o.y : o.y - y1; return t >= 0 && t < max ? t : -1; } const q = b * b - a * c; if (q < 0) return -1; const s = Math.sqrt(q), t0 = Math.max(0, (-b - s) / a), t1 = (-b + s) / a; if (t1 < 0) return -1; let lo = t0, hi = Math.min(t1, max);
    if (Math.abs(d.y) < 1e-6) return o.y >= y0 && o.y <= y1 && lo <= hi ? lo : -1; const u = (y0 - o.y) / d.y, v = (y1 - o.y) / d.y; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); return lo <= hi ? lo : -1;
  },
  /* a box standing at x, y, z whose nose points along angle a; part centre (side, up, forward) and half sizes */
  box(o, d, max, x, y, z, a, cx, cy, cz, hx, hy, hz) {
    const s = Math.sin(a), c = Math.cos(a), px = o.x - x, pz = o.z - z, O = [px * c - pz * s - cx, o.y - y - cy, px * s + pz * c - cz], D = [d.x * c - d.z * s, d.y, d.x * s + d.z * c], H = [hx, hy, hz]; let lo = 0, hi = max; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-7) { if (Math.abs(O[i]) > H[i]) return -1; continue; } let u = (-H[i] - O[i]) / D[i], v = (H[i] - O[i]) / D[i]; if (u > v) [u, v] = [v, u]; lo = Math.max(lo, u); hi = Math.min(hi, v); if (lo > hi) return -1; } return lo;
  },
  carParts(w, L, tall = 0) { const p = [['body', 0, .6, 0, w, .34, L, 1], ['cabin', 0, 1.2 + tall / 2, -.15, w * .8, .27 + tall / 2, L * .52, .6]]; for (const s of [-1, 1]) for (const e of [-1, 1]) p.push(['wheel', s * w * .92, .33, e * L * .62, .14, .33, .34, .5]); return p; },
  /* everything near the player that can be hit */
  people() { const a = []; for (const p of Peds.a) if (p.r && !p.rag && p.x < 9e5) a.push({ kind: 'ped', q: p, x: p.x, y: p.y || 0, z: p.z, s: p.sc || 1 }); for (const c of [...Law.a, ...Posse.men]) a.push({ kind: 'cop', q: c, x: c.x, y: c.y, z: c.z, s: 1 }); return a; },
  cars() { const a = []; for (const c of Cars.a) if (c.r && c.f > .3 && c.x < 9e5) a.push({ kind: 'car', q: c, x: c.x, y: c.y || 0, z: c.z, a: c.a, p: c.hb || (c.hb = this.carParts(c.L6 ? 1.06 : .9, 2.1 + c.L6, c.L6 ? .3 : 0)) }); for (const c of [...Heat.cops, ...Posse.cars]) a.push({ kind: 'cruiser', q: c, x: c.x, y: c.y, z: c.z, a: c.a, p: c.hb || (c.hb = this.carParts(.92, 2.15)) }); return a; },
  mine() { const v = Game.veh; return v && v.type === 'car' ? { kind: 'mine', q: v, x: v.m.position.x, y: v.m.position.y, z: v.m.position.z, a: v.h + Math.PI, p: v.hb || (v.hb = this.carParts(.92, v.L || 2.1)) } : null; },
  one(o, d, max, T, best) {
    const dx = T.x - o.x, dz = T.z - o.z, u = dx * d.x + dz * d.z; if (u < -4 || u > max + 4) return best; const e = Math.abs(dx * d.z - dz * d.x); if (e > (T.p ? 4.5 : 1)) return best;
    if (T.p) { for (const [n, cx, cy, cz, hx, hy, hz, m] of T.p) { const t = this.box(o, d, best ? best.t : max, T.x, T.y, T.z, T.a, cx, cy, cz, hx, hy, hz); if (t >= 0 && (!best || t < best.t)) best = { t, kind: T.kind, q: T.q, part: n, m, T }; } } else {
      const yaw = T.q.a ?? T.q.yaw ?? 0;
      for (const [n, y0, y1, r, m, offset = 0] of this.PERSON) {
        const t = this.tube(o, d, best ? best.t : max, T.x + Math.cos(yaw)*offset*T.s, T.z - Math.sin(yaw)*offset*T.s, T.y + y0*T.s, T.y + y1*T.s, r*T.s);
        if (t >= 0 && (!best || t < best.t)) best = { t, kind: T.kind, q: T.q, part: n, m, T };
      }
    }
    return best;
  },
  ray(o, d, max) {
    let b = null; for (const T of this.people()) b = this.one(o, d, max, T, b); for (const T of this.cars()) b = this.one(o, d, max, T, b);
    for (const q of Phys.a) if (q.prop) { const x = q.x - o.x, y = q.y - o.y, z = q.z - o.z, u = x * d.x + y * d.y + z * d.z, r = q.r + .12; if (u > 0 && u < (b ? b.t : max) && x * x + y * y + z * z - u * u < r * r) b = { t: Math.max(0, u - r), kind: 'prop', q, part: 'prop', m: 1 }; } return b;
  },
  /* a shot at the player: head, chest or legs, or the car around them */
  me(o, d, max) { const T = this.mine(); if (T) return this.one(o, d, max, T, null); const P = Game.P, hit = this.one(o, d, max, { kind: 'me', q: P, x: P.x, y: P.y, z: P.z, s: 1 }, null); if (hit?.part.endsWith('Leg')) hit.part = 'legs'; return hit; },
  strike(h, dmg, d, av = 1) {
    const k = h.kind; if (k === 'ped') Folk.hurt(h.q, dmg * h.m, d, 3 + dmg * .05, h.part); else if (k === 'cop') Law.hurt(h.q, dmg * h.m, d, h.part); else if (k === 'prop') Sand.hurt(h.q, dmg, d); else { this.spark(h.T, h.t, d); this.car(h, dmg * av, d); }
  },
  spark(T, t, d) { const p = W.cam.getWorldPosition(V3()); p.set(p.x + d.x * t, p.y + d.y * t, p.z + d.z * t); FX8.emit(5, p, { c: '#ffd27a', sp: 3, life: .3, s: .04, g: 9 }); Snd.play('hit'); },
  /* Cars: wheels slow it down, the body burns in the end. Nobody sits inside: whoever drove one shows up when it is taken (Steal.run). */
  car(h, dmg, d) {
    const c = h.q;
    if (h.part === 'wheel') c.flat = Math.min(3, (c.flat || 0) + 1); c.hp = (c.hp === undefined ? 100 : c.hp) - dmg * (h.part === 'body' ? .55 : .25); if (c.hp <= 0 && !c.fuse) { c.fuse = .9; c.remoteFuse = !!h.remote; } if (h.remote) return; if (h.kind === 'cruiser') Law.crime(Math.max(0, 2 - Heat.n), 'You shot at the police'); else Law.crime(Heat.n ? 0 : 1, 'Shots fired');
  },
  /* fists, hoagie or bat against anybody in front of you */
  melee(w, n, pw) {
    if (!outside()) return; const P = Game.P, R = w === 'bat' ? 2.5 : 1.9, dmg = (w === 'bat' ? [34, 34, 62] : [15, 15, 26])[n] * pw, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), d = V3(fx, .1, fz); let any = 0; for (const T of this.people()) { const x = T.x - P.x, z = T.z - P.z, l = Math.hypot(x, z); if (l < R && Math.abs(T.y - P.y) < 1.6 && (x * fx + z * fz) / (l || 1) > .5) { any = 1; if (T.kind === 'ped') Folk.hurt(T.q, dmg, d, n === 2 ? 6 : 3, 'chest', n === 2); else Law.hurt(T.q, dmg, d, 'chest'); } }
    for (const q of [...Phys.a]) if (q.prop && Math.hypot(q.x - P.x, q.z - P.z) < R) { any = 1; Phys.wake(q); q.vx += fx * 5 / q.w; q.vz += fz * 5 / q.w; q.vy += 2 / q.w; } const s = solidAt(P.x + fx * 1.1, P.z + fz * 1.1, .15); if (s && !any) { Wreck.hurt(s, dmg * .5, V3(P.x + fx, P.y + 1.1, P.z + fz)); any = 1; } if (any) { Snd.play(w === 'bat' ? 'bat' : 'hit'); Game.shake(.1); }
  },
  /* the sandbox's "show hitboxes": wire boxes round everything that can be hit */
  draw() {
    if (!sb().box || !outside()) { if (this.w) this.w.visible = false; return; } if (!this.w) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(24 * 3 * 260), 3)); g.setAttribute('color', new T3.BufferAttribute(new Float32Array(24 * 3 * 260), 3)); this.w = new T3.LineSegments(g, new T3.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true })); this.w.frustumCulled = false; this.w.renderOrder = 40; W.city.add(this.w); }
    const A = this.w.geometry.attributes, p = A.position.array, col = A.color.array; let n = 0; const E = [0, 1, 1, 3, 3, 2, 2, 0, 4, 5, 5, 7, 7, 6, 6, 4, 0, 4, 1, 5, 2, 6, 3, 7], P = Game.P, put = (x, y, z, a, cx, cy, cz, hx, hy, hz, c) => { if (n >= 260 * 24) return; const s = Math.sin(a), k = Math.cos(a); for (const i of E) { const u = cx + (i & 1 ? hx : -hx), v = cy + (i & 2 ? hy : -hy), w = cz + (i & 4 ? hz : -hz); p[n * 3] = x + u * k + w * s; p[n * 3 + 1] = y + v; p[n * 3 + 2] = z - u * s + w * k; col[n * 3] = c[0]; col[n * 3 + 1] = c[1]; col[n * 3 + 2] = c[2]; n++; } }, K = { head: [1, .2, .2], chest: [1, .8, .1], legs: [.2, .9, 1], body: [.2, 1, .4], cabin: [1, .8, .1], wheel: [.2, .9, 1], prop: [1, .4, 1] };
    const all = [...this.people(), ...this.cars()], m = this.mine(); if (m) all.push(m); all.filter(T => Math.hypot(T.x - P.x, T.z - P.z) < 60).forEach(T => { if (T.p) for (const [k, ...q] of T.p) put(T.x, T.y, T.z, T.a, ...q.slice(0, 6), K[k]); else for (const [k, a, b, r, , offset = 0] of this.PERSON) put(T.x, T.y, T.z, T.q.a || 0, offset*T.s, (a + b) / 2 * T.s, 0, r * T.s, (b - a) / 2 * T.s, r * T.s, K[k] || K.legs); }); for (const q of Phys.a) if (q.prop) put(q.x, q.y, q.z, q.ry, 0, 0, 0, q.r, q.r, q.r, K.prop);
    this.w.geometry.setDrawRange(0, n); A.position.needsUpdate = A.color.needsUpdate = true; this.w.visible = true;
  }
};

/* ---------------- people who can be hurt ---------------- */
const Folk = {
  rest: new Map(),
  /* a body with the same clothes, handed to gravity */
  body(w, key, x, y, z, yaw, d, f, o = {}) {
    let R = this.rest.get(key); if (!R) { const g = fuse(personParts({ ...w, long: w.long }, 1), { limb: 1, shared: false }); R = { g, p: g.attributes.position.array.slice(), n: g.attributes.normal.array.slice(), l: g.attributes.limb.array }; this.rest.set(key, R); if (this.rest.size > 40) { const k = this.rest.keys().next().value; this.rest.get(k).g.dispose(); this.rest.delete(k); } }
    const g = R.g.clone(); g.userData = {}; g.deleteAttribute('limb'); const m = new T3.Mesh(g, MAT.soft); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; W.city.add(m);
    const old = Phys.a.filter(b => b.P && !b.keep);
    if (old.length >= 12) Phys.gone(old[0]);
    return Impact.body(m, R, x, y, z, yaw, d, f, o);
  },
  hurt(p, dmg, d, f = 3, part = 'chest', down, remote = false) {
    if (!p.r || p.rag) return; p.hp = (p.hp === undefined ? 60 : p.hp) - dmg; Game.pop && Game.popW(V3(p.x, p.y + 1.95, p.z), part === 'head' ? 'Head! ' + Math.round(dmg) : String(Math.round(dmg)), part === 'head' ? '#ffd23f' : '#fff'); Snd.play('hit'); Impact.hit(p.x, p.y, p.z, part, dmg, d); this.panic(p.x, p.z);
    if (p.hp <= 0) { this.fall(p, d, f, 1, Impact.cut(part, dmg, d, p.a), remote); if (remote) return; Law.crime(Heat.n < 3 ? 1 : 0, 'Somebody’s down. Witnesses called it in'); if (Math.random() < .5) Arms.drop(p.dx, p.dz, 'cash'); } else if (down || f > 5) this.fall(p, d, f, 0); else { p.fl = 6; p.st = 0; if (!remote) Law.crime(Heat.n ? 0 : 1, 'Assault'); }
  },
  /* down for good, or knocked over and back up in a few seconds */
  fall(p, d, f, dead, cut, remote = false) {
    const x = p.x, y = p.y, z = p.z, b = this.body(Peds.w[p.v], 'p' + p.v, x, y, z, p.a, d, f, { up: f * .3, cut }); p.dx = x; p.dz = z; if (dead) { p.hp = undefined; hidePed(p); if (remote) return b; Game.save.stats.civ = (Game.save.stats.civ || 0) + 1; return b; }
    p.rag = b; for (const m of p.L) { m.setMatrixAt(p.k, NOCAR); m.instanceMatrix.needsUpdate = true; } p.x = 1e6; b.off = () => { if (p.rag === b) { p.rag = null; hidePed(p); } }; b.tick = () => { if (p.rag !== b || b.t < 2.6 || b.sp > 1.2 && b.t < 7) return; const q = b.P[0]; p.rag = null; Object.assign(p, { x: q.x, z: q.z, y: groundY(q.x, q.z, q.y), h: -1, fl: 8, st: 0, gv: 0 }); Phys.gone(b); }; return b;
  },
  panic(x, z) { for (const q of Peds.a) if (q.r && !q.rag && Math.hypot(q.x - x, q.z - z) < 26) { q.fl = rnd(3, 6); q.st = 0; } },
  /* what a moving vehicle does to people: slow is a shove, quick is a fall, fast is the end */
  run(dt) {
    const v = Game.veh; if (!v) return; const s = v.rd ? Math.hypot(v.rd.vx, v.rd.vz) : Math.abs(v.v); if (s < 3.2) return; const T = v.m.position, k = v.rd ? [v.rd.vx / s, v.rd.vz / s] : [-Math.sin(v.h) * Math.sign(v.v), -Math.cos(v.h) * Math.sign(v.v)], sn = Math.sin(v.h), cs = Math.cos(v.h), hw = v.T ? 1.4 : v.type === 'bike' ? .4 : .95, hl = v.T ? v.L : v.type === 'bike' ? 1 : v.L || 2.1, d = V3(k[0], .28, k[1]);
    for (const q of Hit.people()) { const x = q.x - T.x, z = q.z - T.z; if (Math.abs(q.y - T.y) > 1.7 || Math.abs(x * cs - z * sn) > hw + .25 || Math.abs(x * sn + z * cs) > hl + .3) continue; const dmg = Math.max(0, s - 3) * 9; Game.shake(.2); Snd.play('hit'); if (q.kind === 'ped') this.hurt(q.q, dmg, d, s * .95, 'chest', 1); else Law.hurt(q.q, dmg, d, 'chest', s); if (v.rd) { v.rd.vx *= .97; v.rd.vz *= .97; } }
    if (s > 7) for (const o of Wreck.near(T.x + k[0] * hl, T.z + k[1] * hl, 1.5 + s * dt)) { if (o.tag !== 'prop' || Math.max(o.w, o.d) > (s > 17 ? .5 : .3)) continue; const x = o.x - T.x, z = o.z - T.z; if (Math.abs(x * cs - z * sn) > hw + .35) continue; Wreck.hurt(o, 9999, V3(o.x, T.y + .7, o.z), V3(k[0] * s, 2, k[1] * s)); if (v.rd) { v.rd.vx *= .93; v.rd.vz *= .93; } Game.shake(.22); }
    for (const b of Phys.a) if (!b.P && b.w < 20 && Math.abs(b.y - T.y) < 1.8) { const x = b.x - T.x, z = b.z - T.z; if (Math.abs(x * cs - z * sn) < hw + b.r && Math.abs(x * sn + z * cs) < hl + b.r) { Phys.wake(b); const n = 1.15 / Math.sqrt(b.w); if (b.vx * k[0] + b.vz * k[1] < s * n) { b.vx = k[0] * s * n + rnd(-1, 1); b.vz = k[1] * s * n + rnd(-1, 1); b.vy = Math.max(b.vy, s * .22 / b.w + 1); b.wx = rnd(-5, 5); b.wz = rnd(-5, 5); if (b.prop && s > 9) Sand.hurt(b, s * 2, d); } } }
  }
};

/* ---------------- explosions and rockets ---------------- */
const Boom = {
  a: [], r: [], q: [], marks: [],
  /* a fireball that swells and fades, a hot core, a ring along the ground, then smoke */
  show(x, y, z, R) {
    if (!this.g) { this.g = new T3.IcosahedronGeometry(1, 2); const n = this.g.attributes.position; for (let i = 0; i < n.count; i++) { const v = V3().fromBufferAttribute(n, i), k = 1 + .16 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6); n.setXYZ(i, v.x * k, v.y * k, v.z * k); } this.g.userData.shared = true; this.rg = new T3.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2); this.rg.userData.shared = true; }
    const mk = (g, c, o) => { const mt = new T3.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: o ? T3.AdditiveBlending : T3.NormalBlending, toneMapped: false }); mt.userData.own = true; const m = new T3.Mesh(g, mt); m.position.set(x, y, z); m.renderOrder = 28; W.city.add(m); return m; };
    const f = mk(this.g, new T3.Color(2.6, 1.05, .22), 0), c = mk(this.g, new T3.Color(4, 3.1, 1.5), 1), ring = mk(this.rg, new T3.Color(1.8, 1.3, .8), 1); ring.position.y = groundY(x, z, y + 1) + .12; f.rotation.set(rnd(0, 6), rnd(0, 6), 0); this.a.push({ f, c, ring, R, t: 0 }); FX8.boom(V3(x, y + .3, z), R * .22); FX8.emit(26, V3(x, y + 1, z), { k: 1, c: '#3c3834', sp: 2.6, life: 4, s: R * .3, g: -1.1, r: R * .3 });
  },
  mark(x, y, z, R) { if (!this.mt) { this.mt = new T3.MeshBasicMaterial({ map: canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(10,9,8,.92)'); q.addColorStop(.55, 'rgba(18,16,14,.7)'); q.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); } const n = 7, g = new T3.PlaneGeometry(R, R, n, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(x + p.getX(i), z + p.getZ(i), y + 1) + .035); const m = new T3.Mesh(g, this.mt); m.position.set(x, 0, z); W.city.add(m); this.marks.push(m); if (this.marks.length > 18) disposeTree(this.marks.shift()); },
  /* who: 1 when it is the player's doing */
  at(x, y, z, R, dmg, who = 1, rocketSound = null) {
    const P = Game.P, dp = Math.hypot(P.x - x, P.y + .9 - y, P.z - z), gy = groundY(x, z, y + 1); this.show(x, y, z, R); if (y - gy < R * .5) this.mark(x, gy, z, R * 1.1); const sampled = Snd.endRocket(rocketSound, true, dp);
    if (dp < 160) { if (!sampled) { Snd.play('boom'); Snd.nz(.9, 260, { v: .6 * (1 - dp / 160), to: 40, type: 'lowpass' }); } Game.shake(clamp(1.1 - dp / 45, .05, .9)); }
    const k = (X, Y, Z) => clamp(1.15 - Math.hypot(X - x, (Y - y) * .7, Z - z) / R), dir = (X, Z) => { const l = Math.hypot(X - x, Z - z) || 1; return V3((X - x) / l, .7, (Z - z) / l); };
    for (const T of Hit.people()) { const f = k(T.x, T.y + 1, T.z); if (f <= 0) continue; const d = dir(T.x, T.z); if (T.kind === 'ped') Folk.hurt(T.q, dmg * f, d, 5 + 11 * f, 'chest', 1); else Law.hurt(T.q, dmg * f, d, 'chest', 5 + 11 * f); }
    for (const T of Hit.cars()) { const f = k(T.x, T.y + .7, T.z); if (f > 0) { if (T.q.remoteTraffic) { RoomTraffic.action(T.q, 0, dmg*f/.55); continue; } T.q.hp = (T.q.hp === undefined ? 100 : T.q.hp) - dmg * f; if (T.q.hp <= 0 && !T.q.fuse) T.q.fuse = rnd(.12, .5); } }
    for (const e of [...Combat.list]) { if (e.dead || !outside()) continue; const p = e.m.position, f = k(p.x, p.y + 1, p.z); if (f > 0) Combat.hit(e, dmg * f * (e.boss ? .35 : 1), false, 1); }
    const f = k(P.x, P.y + .9, P.z); if (f > 0) { const v = Game.veh; if (v) { this.mine(v, dmg * f * .45); if (v.rd) { const d = dir(P.x, P.z); v.rd.vx += d.x * 7 * f; v.rd.vz += d.z * 7 * f; v.rd.vy = 7 * f; v.rd.grounded = false; v.rd.y += .06; } } else { const d = dir(P.x, P.z); P.kx += d.x * 14 * f; P.kz += d.z * 14 * f; P.vy = 6 * f; P.y += .05; } Game.inv = 0; Game.hurt(dmg * f * (v ? .2 : .42), 1); }
    for (const b of [...Phys.a]) if (b.prop) { const f = k(b.x, b.y, b.z); if (f > 0) Sand.hurt(b, dmg * f); }
    Phys.blast(x, y, z, R, 15); if (outside()) for (const o of Wreck.near(x, z, R)) { const q = Wreck.edge(o, x, z), g = clamp(1.15 - q / R); if (g > 0) Wreck.hurt(o, dmg * g, V3(x, y, z)); } if (who) Law.crime(Heat.n < 4 ? 1 : 0, 'Explosion reported'); Folk.panic(x, z);
  },
  /* the player's own car can burn too */
  mine(v, dmg) { v.hp = (v.hp === undefined ? 100 : v.hp) - dmg; if (v.gid) { const g = Game.save.garage.find(q => q.id === v.gid); if (g) g.hp = Math.max(0, v.hp); } if (v.hp <= 0 && !v.fuse) { v.fuse = 2.4; UI.toast('It’s going to blow', 'Get out!', 2); Snd.play('alarm'); } v.hp = Math.max(0, v.hp); },
  launch(o, d, pw) {
    const rocketSound = Snd.rocketSound();
    if (!outside() || Final.on) { Arms.flare(o, d, pw); const s = Combat.shots[Combat.shots.length - 1]; s.v.multiplyScalar(1.5); s.dmg = 180 * pw; s.boom = 6; s.rocketSound = rocketSound; return; }
    const g = new GB(); g.add('cyl24', 0, 0, .1, .03, .5, .03, '#6a6f5a', { rx: Math.PI / 2 }); g.cone(0, 0, -.14, .062, .26, '#4c5638', { rx: -Math.PI / 2 }); for (const a of [0, 1.57]) g.box(0, 0, .32, a ? .02 : .22, a ? .22 : .02, .1, '#33383a'); g.sph(0, 0, .4, .07, '#ffb347', { glow: 8 }); const m = g.mesh(); m.position.copy(o); m.lookAt(o.clone().sub(d)); W.city.add(m); this.r.push({ rocketSound, m, p: o.clone(), v: d.clone().multiplyScalar(26), d: d.clone(), t: 0 }); if (!rocketSound.flight) Snd.nz(1.2, 700, { v: .5, to: 2600 }); FX8.emit(16, o.clone().addScaledVector(d, -1.2), { k: 1, c: '#cfcac2', sp: 2.5, life: 1.4, s: .5, g: 0 });
  },
  /* the motor pushes, gravity pulls a little, and it goes off on whatever it meets first */
  fly(r, dt) {
    r.t += dt; const s = Math.min(78, r.v.length() + 70 * dt); r.v.setLength(s); r.v.y -= Phys.g * .12 * dt; const L = r.v.length() * dt, d = r.v.clone().normalize(); let t = L, hit = r.t > 4; const h = Hit.ray(r.p, d, L); if (h) { t = h.t; hit = 1; } for (const e of Combat.list) if (!e.dead) { const q = e.m.position, k = e.D.scale || 1, u = clamp((q.x - r.p.x) * d.x + (q.z - r.p.z) * d.z, 0, t), y = r.p.y + d.y * u - q.y; if (Math.hypot(r.p.x + d.x * u - q.x, r.p.z + d.z * u - q.z) < .6 * k && y > -.2 && y < e.D.h * k + .2) { t = u; hit = 1; } } for (let u = 0; u < t; u += .35) { const x = r.p.x + d.x * u, y = r.p.y + d.y * u, z = r.p.z + d.z * u, o = solidAt(x, z), top = o && Wreck.top(o); if (y < groundY(x, z, y) || o && y < terr(x, z) + top && y > (o.y0 > -1e8 ? o.y0 : -1e9)) { t = Math.max(0, u - .3); hit = 1; break; } }
    r.p.addScaledVector(d, t); r.m.position.copy(r.p); r.m.lookAt(r.p.clone().sub(d)); FX8.emit(2, r.p.clone().addScaledVector(d, -.5), { k: 1, c: '#d8d2c8', sp: .5, life: 1.6, s: .34, g: -.3 }); FX8.emit(2, r.p.clone().addScaledVector(d, -.4), { c: '#ffb04a', sp: 1.5, life: .2, s: .12, g: 0 }); if (hit) { disposeTree(r.m); r.dead = 1; this.at(r.p.x, r.p.y, r.p.z, GUN.rocket.boom, GUN.rocket.d, 1, r.rocketSound); }
  },
  /* a car goes up and what is left of it flies */
  wreck(id, x, y, z, a, v = 0) {
    const b = Impact.wreck(MOTORS[id] || MOTORS.commuter, x, y, z, a, v);
    this.at(x, y + .6, z, 5.6, 120, 0);
    return b;
  },
  tick(dt) {
    for (const e of [...this.a]) { e.t += dt; const u = clamp(e.t / .55), s = e.R * .62 * (1 - Math.pow(1 - u, 3)); e.f.scale.setScalar(Math.max(.01, s)); e.f.material.opacity = 1 - u * u; e.f.material.color.setRGB(2.6 * (1 - u * .75), 1.05 * (1 - u * .85), .22 * (1 - u)); e.f.rotation.y += dt * 2; e.c.scale.setScalar(Math.max(.01, s * .7 * (1 - u))); e.c.material.opacity = 1 - u; const q = clamp(e.t / .4); e.ring.scale.setScalar(.1 + e.R * 1.25 * q); e.ring.material.opacity = (1 - q) * .7; if (e.t > .6) { for (const m of [e.f, e.c, e.ring]) disposeTree(m); this.a.splice(this.a.indexOf(e), 1); } }
    for (const r of this.r) this.fly(r, dt); this.r = this.r.filter(r => !r.dead);
    for (const c of Cars.a) { if (!c.r) { if (c.hp !== undefined || c.dead) { c.hp = c.drv = undefined; c.dead = c.flat = c.fuse = 0; } continue; } if (c.dead) { c.vm = 0; c.v = damp(c.v, 0, 1.4, dt); } else if (c.flat) c.v = Math.min(c.v, 6 - c.flat * 1.6); if (c.hp < 45 && Math.random() < dt * 6) FX8.emit(1, V3(c.x + Math.sin(c.a) * 1.6, c.y + 1, c.z + Math.cos(c.a) * 1.6), { k: 1, c: '#4a4642', sp: .4, life: 1.6, s: .5, g: -1.2 }); if (c.fuse > 0 && (c.fuse -= dt) <= 0) { const { x, y, z, a, v } = c; c.r = null; c.x = 1e6; c.f = 0; c.hid = 0; c.fuse = c.dead = c.flat = 0; c.hp = c.drv = undefined; for (const m of Cars.k[c.k]) { m.setMatrixAt(c.j, NOCAR); m.instanceMatrix.needsUpdate = true; } this.wreck(K2M[c.k], x, y || 0, z, a, v); } }
    for (const c of [...Heat.cops]) { if (c.dead) c.v = damp(c.v, 0, 3, dt); else if (c.flat) c.v = Math.min(c.v, 13 - c.flat * 3); if (c.fuse > 0 && (c.fuse -= dt) <= 0) { Heat.cops.splice(Heat.cops.indexOf(c), 1); disposeTree(c.m); const go = () => this.wreck('commuter', c.x, c.y, c.z, c.a, c.v); if (c.remoteFuse) /* not the player's doing, nor is whom it hits */ Force.quietly(go); else { go(); Law.killed(); } } }
    for (const c of SHARES) if (!c.taken && c.fuse > 0) {
      FX8.emit(2, V3(c.x,c.y+1,c.z), { c:'#ff9a3a', sp:1, life:.5, s:.3, g:-3 });
      if ((c.fuse -= dt) <= 0) {
        clearShare(SHARES.indexOf(c));
        this.wreck(c.mot, c.x, c.y, c.z, c.h);
      }
    }
    const v = Game.veh; if (v && v.fuse > 0) { FX8.emit(2, V3(Game.P.x, Game.P.y + 1.1, Game.P.z), { c: '#ff9a3a', sp: 1, life: .5, s: .3, g: -3, r: .6 }); if ((v.fuse -= dt) <= 0) { const P = Game.P, id = v.mot, x = P.x, y = P.y, z = P.z, h = v.h + Math.PI; v.gone = 1; v.m.visible = false; Game.inv = 0; this.wreck(id || 'commuter', x, y, z, h, v.v); if (!Dev.god && !sb().god) Game.killed = 'You didn’t make it out'; Game.inv = 0; Game.hurt(999, 1); if (Game.veh === v && !Sand.dead) Drive.off(1); } }
  }
};

/* ---------------- things that break ----------------
   The city is baked into big meshes. To break one thing, its triangles are dropped from every mesh of its tile, its solid is removed and pieces of it are thrown. Reloading or "Repair the city" brings it back. */
const Wreck = {
  cuts: [], heaps: [], TOP: { prop: 3.2, prop2: 1.4, car: 1.45, share: 1.45, jam: 1.45, cut: 1, rail: 1.1 },
  top(o) { if (o.sand) return o.y1 - terr(o.x, o.z); if (o.tag === 'lot') { const L = this.lot(o); return L ? L.h + 2 : 14; } if (o.tag === 'prop') return this.tree(o) ? 6 : o.w < .2 && o.w === o.d ? 7 : 1.2; return this.TOP[o.tag] || 40; },
  near(x, z, r) { const S = new Set(); for (let i = Math.floor((x - r) / CC); i <= Math.floor((x + r) / CC); i++) for (let j = Math.floor((z - r) / CC); j <= Math.floor((z + r) / CC); j++) { const a = COL.get(ckey(i, j)); if (a) for (const o of a) if (this.edge(o, x, z) < r) S.add(o); } return [...S]; },
  edge(o, x, z) { const dx = x - o.x, dz = z - o.z; return Math.hypot(Math.max(0, Math.abs(dx * o.c - dz * o.s) - o.w), Math.max(0, Math.abs(dx * o.s + dz * o.c) - o.d)); },
  tile(o) { const i = Math.floor(o.x / TILE), j = Math.floor(o.z / TILE), r = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const T = Tiles.get(tkey(i + a, j + b)); if (T) r.push(T); } return r; },
  lot(o) { if (o.L === undefined) { o.L = null; for (const T of this.tile(o)) for (const L of T.lots) if (Math.abs(L.x - o.x) < .05 && Math.abs(L.z - o.z) < .05) o.L = L; } return o.L; },
  tree(o) { if (o.T === undefined) { o.T = null; for (const T of this.tile(o)) for (const t of T.trees) if (Math.abs(t[0] - o.x) < .05 && Math.abs(t[1] - o.z) < .05) o.T = t; } return o.T; },
  /* stations, bridges, tunnels, landmarks and the hubs you need for the game chip but never fall */
  hurt(o, dmg, p, push) {
    const chip = (c, n) => FX8.emit(n, p, { k: 1, c, sp: 1.6, life: .9, s: .3, g: 1 }); if (o.gone) return;
    if (o.tag==='share' && o.vehicle && o.vehicle.k!=='bus' && o.vehicle.k!=='horse' && o.vehicle.k!=='bike') {
      const c = SHARES[o.vehicle.share]; if (!c || c.taken) return;
      c.hp = Math.max(0,(c.hp ?? 100)-dmg);
      const car = c.gid && Game.save.garage.find(g=>g.id===c.gid);
      if (car) car.hp = c.hp;
      if (!c.hp && !c.fuse) { c.fuse = .75; c.y = o.vehicle.y; }
      chip('#746964',4);
      return;
    }
    if (o.sand) { o.sand.hp -= dmg; chip('#a9a498', 4); if (o.sand.hp <= 0) Sand.smash(o.sand); return; } if (!/^(lot|prop|prop2|car)$/.test(o.tag)) { chip('#b5ada0', 5); if (dmg > 60) for (let i = 0; i < 4; i++) this.bit(p.x, p.y, p.z, '#9a9388', .22); return; }
    if (o.tag === 'prop2') return chip('#8a8f94', 3); const L = o.tag === 'lot' ? this.lot(o) : null, T = o.tag === 'prop' ? this.tree(o) : null; if (o.hp === undefined) o.hp = o.tag === 'car' ? 100 : T ? 90 + T[2] * 30 : o.tag === 'prop' ? 28 : 130 + o.w * o.d * 4 * (L ? L.h : 8) * .42; o.hp -= dmg; if (o.hp > 0) { chip(T ? '#6a5a3a' : '#a89c8c', dmg > 60 ? 12 : 3); if (dmg > 60) for (let i = 0; i < 5; i++) this.bit(p.x, p.y, p.z, o.tag === 'lot' ? '#8d5a44' : '#6b5442', .25); return; }
    o.gone = 1; if (o.tag === 'car') return this.car(o); this.down(o, L, T, push);
  },
  car(o) { for (const T of this.tile(o)) { const k = T.cars.findIndex(c => Math.hypot(c[0] - o.x, c[1] - o.z) < .1); if (k < 0) continue; const c = T.cars[k], id = K2M[parkKind(c[0], c[1])], y = terr(o.x, o.z); this.note(o, 'car'); Steal.take(T, k); Boom.wreck(id, o.x, y, o.z, c[2] + Math.PI, 0); return; } },
  note(o, k, y) { this.cuts.push({ x: o.x, z: o.z, c: o.c, s: o.s, k, y, w: k === 'lot' ? o.w * (o.L && o.L.k === 'house' ? 1.16 : 1) + .12 : k === 'tree' ? o.T[2] * 1.25 + .6 : Math.max(o.w, .3) + 1.05, d: k === 'lot' ? o.d * (o.L && o.L.k === 'house' ? 1.16 : 1) + .12 : k === 'tree' ? o.T[2] * 1.25 + .6 : Math.max(o.d, .3) + 1.05, f: k === 'lot' ? 2.6 : 0, tag: o.tag }); return this.cuts[this.cuts.length - 1]; },
  bit(x, y, z, c, s, v) { const g = new GB(); g.box(0, 0, 0, s * rnd(.7, 1.7), s * rnd(.6, 1.2), s * rnd(.7, 1.5), c); return Phys.piece(g.mesh(), x + rnd(-.4, .4), y + .2, z + rnd(-.4, .4), { vx: (v ? v.x * .7 : 0) + rnd(-4, 4), vy: (v ? v.y : 0) + rnd(1.5, 6), vz: (v ? v.z * .7 : 0) + rnd(-4, 4), wx: rnd(-9, 9), wz: rnd(-9, 9), r: s * .6, h: s * .4, w: .5 + s, life: 14 }); },
  down(o, L, T, push) {
    const y = terrMin(o.x, o.z, o.w * 2, o.d * 2, 0), n = this.note(o, L || o.tag === 'lot' ? 'lot' : T ? 'tree' : 'prop', terr(o.x, o.z)); rmCol(o); for (const t of this.tile(o)) for (const g of [t.g0, t.g1, t.g2]) if (g) this.cut(g, n); const at = (h) => V3(o.x + rnd(-o.w, o.w), y + h, o.z + rnd(-o.d, o.d));
    if (n.k === 'lot') { const h = L ? L.h : 9, w = o.w * 2, d = o.d * 2, c = ['#8d5a44', '#7a6d60', '#9a9084', '#5f4a3c'], big = Math.min(26, 9 + h * .6 | 0), G = new GB(); for (let i = 0; i < 26 + Math.min(40, w * d * .12); i++) { const u = rnd(-.5, .5), v = rnd(-.5, .5), e = (1 - Math.max(Math.abs(u), Math.abs(v)) * 1.7) * Math.min(3.2, .7 + h * .09); G.box(u * w, Math.max(.1, e * rnd(.3, 1)), v * d, rnd(.5, 2.4), rnd(.2, .7), rnd(.4, 1.8), pick(c), { ry: rnd(0, 3), rx: rnd(-.5, .5), rz: rnd(-.4, .4) }); } for (let i = 0; i < 7; i++) G.rod(V3(rnd(-.4, .4) * w, 0, rnd(-.4, .4) * d), V3(rnd(-.45, .45) * w, rnd(1, 2.6), rnd(-.45, .45) * d), .06, '#4a4038'); const m = G.mesh(); m.position.set(o.x, terr(o.x, o.z), o.z); m.rotation.y = Math.atan2(o.s, o.c); W.city.add(m); this.heaps.push(m); if (this.heaps.length > 40) disposeTree(this.heaps.shift());
      for (let i = 0; i < big; i++) { const p = at(rnd(.3, .95) * Math.min(h, 30)); this.bit(p.x, p.y, p.z, pick(c), rnd(.35, .8)); } for (let i = 0; i < 9; i++) FX8.emit(7, at(rnd(0, 1) * Math.min(h, 24)), { k: 1, c: '#b3a797', sp: 3, life: 4.5, s: 2.6, g: .5, r: 2 }); Snd.play('boom'); Snd.nz(2.4, 220, { v: .5, to: 50, type: 'lowpass' }); const D = Math.hypot(o.x - Game.P.x, o.z - Game.P.z); Game.shake(clamp(.9 - D / 90)); }
    else if (T) { const g = new GB(), k = T[2]; g.rod(V3(0, 0, 0), V3(0, k * 1.9, 0), .1 + k * .05, '#5a4530'); for (let i = 0; i < 5; i++) g.sph(Math.sin(i * 2.4) * k * .5, k * (1.7 + (i % 3) * .3), Math.cos(i * 2.4) * k * .5, k * .6, i % 2 ? '#4f6d34' : '#5f7d3c'); this.topple(g.mesh(), o, y, k * 2.1, push); FX8.emit(24, V3(o.x, y + k * 2, o.z), { k: 2, c: '#6f8d44', sp: 2.6, life: 3, s: .12, g: 1.4, r: k }); }
    else { const tall = o.w < .2 && o.w === o.d; if (tall) { const g = new GB(), h = o.w > .15 ? .8 : o.w > .1 ? 7.4 : 4.6; g.rod(V3(0, 0, 0), V3(0, h, 0), Math.max(.05, o.w * .6), o.w > .15 ? '#c8a020' : o.w > .1 ? '#6b5442' : '#2d3a38'); if (o.w > .15) { g.sph(0, h, 0, .16, '#c8a020'); FX8.emit(60, V3(o.x, y + .3, o.z), { k: 1, c: '#bfe0f0', sp: 1.5, up: 1, v: V3(0, 7, 0), life: 1.6, s: .35, g: 9 }); } this.topple(g.mesh(), o, y, h, push); } else for (let i = 0; i < 6; i++) this.bit(o.x, y + .4, o.z, pick(['#4a5a4a', '#6b5442', '#8a8f92']), .22, push); FX8.emit(8, V3(o.x, y + .5, o.z), { c: '#ffd27a', sp: 3, life: .4, s: .05, g: 9 }); Snd.play('hit'); }
  },
  /* poles and trees tip over from the foot; the same rod-and-gravity as a body */
  topple(m, o, y, h, push) { m.traverse(q => { q.frustumCulled = false; }); W.city.add(m); const v = push || V3(rnd(-1, 1), 0, rnd(-1, 1)).setLength(2.5), s = Phys.STEP, b = Phys.add({ m, L: h, P: [{ x: o.x, y: y + .2, z: o.z }, { x: o.x, y: y + .2 + h, z: o.z }].map((p, i) => ({ ...p, px: p.x - v.x * (i ? .35 : .5) * s, py: p.y, pz: p.z - v.z * (i ? .35 : .5) * s })), w: 3, life: 30, yaw: 0, seed: 1, pole: 1 }); return b; },
  /* drop every triangle that lies wholly inside a box */
  cut(G, n) {
    const R = Math.hypot(n.w, n.d) + n.f + 1; G.traverse(m => {
      if(n.k==='lot' && m.isGroup && m.full?.isInstancedMesh){
        m.visible=false; m.damaged=true; m.full.visible=true;
      }
      /* city blocks are one instanced box each: take that one out */
      if (m.isInstancedMesh) { if (n.k !== 'lot' || !m.geometry.attributes.aDim) return; const M = m.instanceMatrix.array; let ch = 0; for (let i = 0; i < m.count; i++) { const x = M[i * 16 + 12] + m.matrixWorld.elements[12] - n.x, z = M[i * 16 + 14] + m.matrixWorld.elements[14] - n.z; if (Math.abs(x * n.c - z * n.s) < n.w && Math.abs(x * n.s + z * n.c) < n.d) { m.setMatrixAt(i, NOCAR); ch = 1; } } if (ch) m.instanceMatrix.needsUpdate = true; return; }
      if (!m.isMesh || !m.geometry.attributes.position) return; const g = m.geometry, p = g.attributes.position, A = p.array, ix = g.index, I = ix ? ix.array : null, e = m.matrixWorld.elements, ox = e[12], oy = e[13], oz = e[14], N = I ? I.length : p.count, ins = i => { const x = A[i * 3] + ox - n.x, z = A[i * 3 + 2] + oz - n.z; if (x > R || x < -R || z > R || z < -R) return false; const u = x * n.c - z * n.s, v = x * n.s + z * n.c; return Math.abs(u) <= n.w && v >= -n.d && v <= n.d + n.f; }; let ch = 0;
      for (let t = 0; t < N; t += 3) { const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2; if (a === b || !ins(a) || !ins(b) || !ins(c)) continue; if (Math.max(A[a * 3 + 1], A[b * 3 + 1], A[c * 3 + 1]) + oy < n.y + (n.k === 'lot' ? .2 : .1)) continue; if (n.k !== 'lot' && Math.min(A[a * 3 + 1], A[b * 3 + 1], A[c * 3 + 1]) + oy > n.y + (n.k === 'tree' ? 16 : 10)) continue; if (I) I[t + 1] = I[t + 2] = a; else { for (let q = 0; q < 3; q++) { A[b * 3 + q] = A[a * 3 + q]; A[c * 3 + q] = A[a * 3 + q]; } } ch = 1; }
      if (ch) (ix || p).needsUpdate = true; });
  },
  /* tiles that load again stay broken until the city is repaired */
  again(T, G) { if (!this.cuts.length || !G) return G; const x = (T.i + .5) * TILE, z = (T.j + .5) * TILE; G.updateMatrixWorld(true); for (const n of this.cuts) if (Math.abs(n.x - x) < TILE * .8 && Math.abs(n.z - z) < TILE * .8) { if (n.k !== 'car') this.cut(G, n); for (const l of [T.colO, T.col2]) if (l) for (const o of l) if (o.tag === n.tag && Math.abs(o.x - n.x) < .05 && Math.abs(o.z - n.z) < .05) { o.gone = 1; rmCol(o); } } return G; },
  fix() { Impact.drops.length = 0; this.cuts = []; for (const h of this.heaps) disposeTree(h); this.heaps = []; for (const m of Boom.marks) disposeTree(m); Boom.marks = []; for (const b of [...Phys.a]) if (!b.keep) Phys.gone(b); for (const [k, T] of [...Tiles]) { disposeTree(T.g0); for (const g of [T.g1, T.g2]) if (g) disposeTree(g); T.colO.forEach(rmCol); (T.col2 || []).forEach(rmCol); Tiles.delete(k); } streamTiles(Game.P, true); }
};
planTile = (f => { const g = (i, j) => { const T = f(i, j); for (const n of Wreck.cuts) if (n.k === 'car') { const k = T.cars.findIndex(c => Math.hypot(c[0] - n.x, c[1] - n.z) < .1); if (k >= 0) { T.cars.splice(k, 1); const o = T.colO.find(o => o.tag === 'car' && Math.hypot(o.x - n.x, o.z - n.z) < .1); if (o) rmCol(o); } } return T; }; return Object.assign(g, f); })(planTile);
layer0 = (f => T => Wreck.again(T, f(T)))(layer0); layer1 = (f => T => Wreck.again(T, f(T)))(layer1); layer2 = (f => T => Wreck.again(T, f(T)))(layer2);
/* poles are drawn as they are; only bodies have limbs to pose */
{ const d = Phys.draw; Phys.draw = function (b) { if (!b.pole) return d.call(this, b); const [A, B] = b.P, u = V3(B.x - A.x, B.y - A.y, B.z - A.z).normalize(); b.m.quaternion.setFromUnitVectors(V3(0, 1, 0), u); b.m.position.set(A.x, A.y - .12, A.z); }; }

/* ---------------- the sandbox: build things, then drive off them ---------------- */
const PUT = {
  ramp: { n: 'Ramp', st: 1, hp: 500, w: 2.6, l: 4.5, h: 2.1, mk(g) { this.wedge(g, 2.6, 4.5, 2.1, '#c98d50', '#8a5a30'); } },
  big: { n: 'Mega ramp', st: 1, hp: 900, w: 3.6, l: 9, h: 5.6, mk(g) { this.wedge(g, 3.6, 9, 5.6, '#d9601a', '#33383f'); } },
  wall: { n: 'Wall', st: 1, hp: 160, mk(g) { for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) g.box(-2 + i * .8 + (j % 2) * .2, .25 + j * .5, 0, .76, .46, .4, (i + j) % 3 ? '#9a5a44' : '#874a38'); } },
  bounce: { n: 'Trampoline', st: 1, hp: 80, mk(g) { g.add('cyl24', 0, .34, 0, 1.8, .06, 1.8, '#1d2f5a'); g.add('torusT', 0, .36, 0, 1.85, 1.85, 1, '#5cd8ff', { rx: Math.PI / 2 }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.rod(V3(Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8), V3(Math.cos(a) * 1.8, .36, Math.sin(a) * 1.8), .04, '#c8ccd0'); } } },
  crate: { n: 'Crate', r: .5, h: .5, w: .9, hp: 60, mk(g) { g.box(0, 0, 0, 1, 1, 1, '#a9793f'); for (const s of [-1, 1]) for (const y of [-.43, .43]) { g.box(0, y, s * .505, 1.02, .14, .02, '#7d5526'); g.box(s * .505, y, 0, .02, .14, 1.02, '#7d5526'); } } },
  barrel: { n: 'Fuel barrel', r: .42, h: .5, w: .8, hp: 18, bang: 1, mk(g) { g.add('cyl24', 0, 0, 0, .36, 1, .36, '#b3261e'); for (const y of [-.3, 0, .3]) g.add('cyl24', 0, y, 0, .375, .04, .375, '#7a1712'); g.box(0, .1, .36, .3, .22, .02, '#ffd23f', { glow: .5 }); } },
  cone: { n: 'Cone', r: .28, h: .36, w: .2, hp: 30, mk(g) { g.box(0, -.34, 0, .5, .05, .5, '#e85a12'); g.cone(0, -.33, 0, .2, .7, '#ff6a14'); g.add('cyl24', 0, 0, 0, .125, .1, .125, '#fdfaf2'); } },
  wedge(g, w, l, h, c, k) { const n = 9; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; g.quad([-w, a * h + .02, l - a * l * 2], [w, a * h + .02, l - a * l * 2], [w, b * h + .02, l - b * l * 2], [-w, b * h + .02, l - b * l * 2], i % 2 ? c : '#e8dcc0'); } for (const s of [-1, 1]) for (let i = 1; i <= 5; i++) { const z = l - i / 5 * l * 2; g.rod(V3(s * w * .94, -.6, z + .1), V3(s * w * .94, i / 5 * h, z + .1), .09, k); g.rod(V3(s * w * .94, .05, l), V3(s * w * .94, h, -l), .07, k); } g.rod(V3(-w, h * .5, -l), V3(w, h * .5, -l), .07, k); }
};
for (const k of ['ramp', 'big']) PUT[k].wedge = PUT.wedge;
const KINDS = ['ramp', 'big', 'wall', 'bounce', 'crate', 'barrel', 'cone'];
const Sand = {
  st: [], shared: [], dead: 0,
  brawl(w) { return outside() && !Game.veh && !Combat.on && Game.wd > 0 && (w === 'hoagie' || w === 'bat'); },
  place(k, x, z, ry, saved, sharedY) {
    const K = PUT[k], g = new GB(); if (!K) return; const y = sharedY ?? groundY(x, z, Game.P.y + 1); K.mk(g); const m = g.mesh(); if (!saved) { const L = sb().put; L.push([k, +x.toFixed(2), +z.toFixed(2), +ry.toFixed(3)]); if (L.length > 60) L.shift(); }
    if (!K.st) { const b = Phys.piece(m, x, y + K.h + .3, z, { prop: k, r: K.r, h: K.h, w: K.w, hp: K.hp, ry, bounce: .25, fric: 3, life: 0, keep: 1, hit: (b, v) => { if (v > 9) Sand.hurt(b, v * 2); else if (v > 2.5 && Math.hypot(b.x - Game.P.x, b.z - Game.P.z) < 30) Snd.play('step'); } }); b.rec = [k, x, z]; return b; }
    m.position.set(x, y, z); m.rotation.y = ry; W.city.add(m); const o = { k, m, x, y, z, ry, c: Math.cos(ry), s: Math.sin(ry), w: K.w, l: K.l, h: K.h, hp: K.hp, cols: [] }, col = (u, v, w, d, y0, y1) => { const q = addCol(x + u * o.c + v * o.s, z - u * o.s + v * o.c, w, d, ry, 'sand'); q.y0 = y0; q.y1 = y1; q.sand = o; o.cols.push(q); }; if (k === 'wall') col(0, 0, 2.4, .25, y - 1, y + 2.5); if (K.l) col(0, -K.l + .15, K.w, .12, y - 1, y + K.h - .7); (sharedY === undefined ? this.st : this.shared).push(o); return o;
  },
  removeShared(o) {
    const i = this.shared.indexOf(o);
    if (i < 0) return;
    this.shared.splice(i, 1); disposeTree(o.m); o.cols.forEach(rmCol);
  },
  /* the height of any ramp at a point, if you are already level with it */
  ramp(x, z, cur, list = this.st) { let b = -1e9; for (const o of list) { if (!o.l) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue; const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c; if (Math.abs(u) > o.w || Math.abs(v) > o.l) continue; const h = o.y + (o.l - v) / (o.l * 2) * o.h; if (cur !== undefined && cur > h - 1.1) b = Math.max(b, h); } return b; },
  smash(o) { const i = this.st.indexOf(o); if (i < 0) return; this.st.splice(i, 1); disposeTree(o.m); o.cols.forEach(rmCol); for (let j = 0; j < 9; j++) Wreck.bit(o.x + rnd(-1.5, 1.5), o.y + rnd(.3, 2), o.z + rnd(-1.5, 1.5), pick(['#a9793f', '#8a5a30', '#33383f']), .35); this.forget(o.k, o.x, o.z); Snd.play('hit'); },
  forget(k, x, z) { const L = sb().put, i = L.findIndex(q => q[0] === k && Math.hypot(q[1] - x, q[2] - z) < .1); if (i >= 0) L.splice(i, 1); },
  hurt(b, dmg, d) { if (b.dead) return; Phys.wake(b); if (d) { b.vx += d.x * 3 / b.w; b.vz += d.z * 3 / b.w; b.vy += 1.4; b.wx += rnd(-4, 4); } b.hp -= dmg; if (b.hp > 0) return; b.dead = 1; this.forget(...b.rec); const { x, y, z } = b; Phys.gone(b); if (PUT[b.prop].bang) setTimeout(() => Boom.at(x, y, z, 6.4, 170), 60); else for (let i = 0; i < 6; i++) Wreck.bit(x, y, z, b.prop === 'cone' ? '#ff6a14' : '#a9793f', .28); },
  clear() { for (const o of [...this.st]) { disposeTree(o.m); o.cols.forEach(rmCol); } this.st = []; for (const b of [...Phys.a]) if (b.prop) Phys.gone(b); sb().put = []; },
  load() { for (const o of this.st) { disposeTree(o.m); o.cols.forEach(rmCol); } this.st = []; for (const b of [...Phys.a]) if (b.prop) Phys.gone(b); for (const q of sb().put) if (Array.isArray(q)) this.place(...q, 1); this.on = 1; },
  put(k) { const P = Game.P, K = PUT[k], v = Game.veh, a = v ? v.h : P.yaw, d = (v ? 14 : 3) + (K.l || 1.4), x = P.x - Math.sin(a) * d, z = P.z - Math.cos(a) * d; if (isWater(x, z) && !deckAt(x, z, P.y)) { UI.toast('Not in the river', 'Find some dry ground.', 1.6); return; } this.place(k, x, z, a); Snd.play('stamp'); },
  tick(dt) {
    const S = sb(), P = Game.P, v = Game.veh; Phys.g = Phys.BASE * S.g; if (S.god) Game.inv = Math.max(Game.inv || 0, .2); if (S.nos && v) v.nos = 1; if (!this.on) this.load(); Folk.run(dt); Phys.tick(dt); Impact.tick(dt); Boom.tick(dt);
    for (const o of (this.shared.length ? this.st.concat(this.shared) : this.st)) if (o.k === 'bounce' && Math.hypot(o.x - P.x, o.z - P.z) < 1.9 && Math.abs(P.y - o.y) < .5) { if (v && v.rd) { if (v.rd.grounded) { v.rd.vy = 11; v.rd.y += .1; v.rd.grounded = false; Snd.play('jump'); } } else if (!v && P.vy <= 0) { P.vy = 10.5; P.y += .06; Snd.play('jump'); } }
    if (v && v.rd) { if (!v.rd.grounded) v.air = v.rd.airTime; else if (v.air) { if (v.air > 1) { const c = Math.floor(v.air * 6); UI.toast(`Air! ${v.air.toFixed(1)} seconds`, `+$${c}`, 2.2); Game.save.cash += c; UI.hud(); Snd.play('coin'); } v.air = 0; } }
    Hit.draw();
  },
  /* the player goes down like anybody else, then wakes up at the nearest station */
  die(ko) {
    if (this.dead) return; const G = Game, P = G.P, v = G.veh; this.dead = 1.9; G.inv = 9; if (v) { const h = v.h; if (v.fuse <= 0) v.gone = 1; Drive.off(1); P.yaw = h; } Snd.play('lose'); const w = LOOKS[G.save.look || 0] || LOOKS[0]; this.me = Folk.body({ ...w, long: true, shorts: false }, 'me' + (G.save.look || 0), P.x, P.y, P.z, P.yaw + Math.PI, V3(Math.sin(P.yaw), .2, Math.cos(P.yaw)), 3, { life: 8, keep: 0 }); if (Me.G) Me.G.visible = false; if (G.hand) G.hand.visible = false; this.done = ko;
  },
  dying(dt) { const G = Game, P = G.P, b = this.me && this.me.P[1], c = W.cam; this.dead -= dt; if (Me.G) Me.G.visible = false; if (G.hand) G.hand.visible = false; if (b) { const a = P.yaw + this.dead * .3, x = b.x + Math.sin(a) * 4.4, z = b.z + Math.cos(a) * 4.4; c.position.set(damp(c.position.x, x, 5, dt), damp(c.position.y, Math.max(b.y + 2.6, groundY(x, z, b.y + 2) + 1.2), 5, dt), damp(c.position.z, z, 5, dt)); c.lookAt(b.x, b.y + .3, b.z); } if (this.dead <= 0) { this.dead = 0; this.me = null; G.inv = 0; const f = this.done; this.done = null; f(); } },
  menu() {
    if (!outside() || UI.open || UI.fading) { UI.toast('Sandbox', 'Go out on the street first.', 1.8); return; } const S = sb(), G = Game, tg = (k, l) => `<button data-t="${k}" class="${S[k] ? 'on' : ''}">${l}</button>`, C = Object.keys(MOTORS); Snd.play('ui');
    UI.card(`<div class="sbx"><h2>Sandbox</h2><h3>Put it in front of you</h3><div class="g">${KINDS.map(k => `<button data-p="${k}">${PUT[k].n}</button>`).join('')}<button data-a="undo">Undo</button><button data-a="clear">Clear all</button></div><h3>Get</h3><div class="g"><button data-a="guns">Every gun and ammo</button><select id="sb-car">${C.map(k => `<option value="${k}">${esc(MOTORS[k].n)}</option>`).join('')}</select><button data-a="car">Drive it</button></div><h3>Rules</h3><label>Gravity <input id="sb-g" type="range" min=".15" max="2" step=".05" value="${S.g}"><b id="sb-gn">${Math.round(S.g * 100)}%</b></label><div class="g">${tg('cops', 'Police')}${tg('god', 'No damage')}${tg('nos', 'Endless boost')}${tg('box', 'Show hitboxes')}${tg('blood', 'Blood and dismemberment')}</div><div class="g"><button data-a="less">Lose the police</button><button data-a="more">One more star</button><button data-a="fix">Repair the city</button></div><div class="row"><button class="big" id="sb-x">Back to the street</button></div></div>`);
    const e = $('card'), go = f => { UI.card(null); f(); }; $('sb-x').onclick = () => UI.card(null); $('sb-g').oninput = q => { S.g = +q.target.value; $('sb-gn').textContent = Math.round(S.g * 100) + '%'; }; e.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; S[k] = S[k] ? 0 : 1; b.classList.toggle('on', !!S[k]); if (k === 'cops' && !S.cops) Heat.wipe(); }); e.querySelectorAll('[data-p]').forEach(b => b.onclick = () => go(() => this.put(b.dataset.p)));
    const act = { undo: () => { const L = S.put, q = L.pop(); if (q) this.load(); }, clear: () => this.clear(), guns: () => { for (const k of GUNS) { G.save.items[k] = 1; G.save.mag[k] = GUN[k].mag; G.save.ammo[k] = GUN[k].cap; } G.wpn = G.arms().indexOf('ak47'); G.wd = 6; UI.weapons(); }, car: () => { const k = $('sb-car').value, P = G.P; if (G.veh) Drive.off(1); Drive.on('car', P.x, P.z, P.yaw, { mot: k, col: pick(MOTORS[k].cols) }); }, less: () => Heat.wipe(), more: () => { S.cops = 1; Heat.add(1, 'You asked for it'); }, fix: () => Wreck.fix() }; e.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const f = act[b.dataset.a]; if (b.dataset.a === 'car') { const k = $('sb-car').value; UI.card(null); if (G.veh) Drive.off(1); Drive.on('car', G.P.x, G.P.z, G.P.yaw, { mot: k, col: pick(MOTORS[k].cols) }); } else go(f); });
  }
};
/* ramps count as ground for whoever is on them */
groundY = (f => function (x, z, cur) {
  const y = f(x, z, cur);
  if (cur === undefined || !Sand.st.length && !Sand.shared.length) return y;
  const r = Math.max(y, Sand.ramp(x, z, cur));
  return Sand.shared.length ? Math.max(r, Sand.ramp(x, z, cur, Sand.shared)) : r;
})(groundY);
/* bikes leave the ground too: the same sums as the cars */
{ const up = Drive.update; Drive.update = function (dt) { const v = Game.veh, P = Game.P, b = v && v.type === 'bike' && !(v.K && v.K.animal) && !v.dirtAir && dt > 0; if (b && !v.fly) { const y = groundY(P.x, P.z, P.y); v.fly = { y, support: y, vy: 0, grounded: true, forward: 0, airTime: 0, heave: 0 }; } const y0 = P.y; up.call(this, dt); if (!b || Game.veh !== v || v.dirtAir) return; const a = v.fly; if (Math.abs(y0 - a.y) > 3) { a.y = a.support = P.y; a.vy = 0; a.grounded = true; } a.forward = v.v; RoadDrive.vertical(a, groundY(P.x, P.z, a.y), Math.min(dt, .08)); const d = a.y - P.y; P.y = a.y; v.m.position.y += d; W.cam.position.y += Game.save.chase ? 0 : d; v.airborne = !a.grounded; if (a.landing > 7) Game.shake(.3); }; }
{
  const st = Game.street; Game.street = function (dt) { st.call(this, dt); if (!Under()) { Sand.tick(dt); Law.tick(dt, this.P); } };
  const mv = Game.move; Game.move = function (dt) { if (Sand.dead > 0) { Sand.dying(dt); return; } mv.call(this, dt); };
  const ko = Game.ko; Game.ko = function () { if (this.down || Sand.dead) return; const end = () => { ko.call(this); setTimeout(() => { this.killed = ''; }, 900); }; if (outside() && !Combat.on && !Final.on) { if (!this.killed) this.killed = 'You died'; Sand.die(end); } else { this.killed = ''; ko.call(this); } };
  const ts = Game.toStreet; Game.toStreet = function (...a) { this.P.vy = 0; ts.apply(this, a); this.P.vy = 0; };
  const rs = Game.resume; Game.resume = function () { rs.call(this); sb(); Sand.on = 0; };
  const ky = Game.onKey; Game.onKey = function (k) { if (Sand.dead > 0) return; if (k === 'o' && this.mode === 'street' && !UI.fading && (!UI.open || document.querySelector('.sbx'))) { if (UI.open) UI.card(null); else Sand.menu(); return; } ky.call(this, k); };
  const ft = Game.fight; Game.fight = function (dt) { if (Sand.dead > 0) return; const w = this.arms()[this.wpn]; if (Inp.hit && outside() && !Combat.on && !this.veh && !(this.wd > 0) && (w === 'hoagie' || w === 'bat')) { this.wd = 6; Inp.hit = false; } ft.call(this, dt); };
  const ps = UI.pause; UI.pause = function () { const was = this.open; ps.call(this); const row = document.querySelector('#card .row'); if (was || !row || !$('p-go') || !outside()) return; row.insertAdjacentHTML('beforeend', '<button id="p-sb">Sandbox</button>'); $('p-sb').onclick = () => { this.card(null); Sand.menu(); }; };
  const ks = UI.keys; UI.keys = () => ks.call(UI).replace(/<\/div>$/, (Inp.touch ? '<span><b>Dodge</b> boost, in a car</span><span><b>Pause</b> has the Sandbox</span>' : '<span><kbd>O</kbd> sandbox</span><span><kbd>Shift</kbd> boost, in a car</span>') + '</div>');
}

// Leaving a burning car doesn't extinguish it. Transfer the remaining
// fuse using its share slot, even if the player gets straight back in.
{
  const park = parkShare, take = takeShare;
  parkShare = function(v,x,z) {
    park(v,x,z);
    if(v.gone || v.test) return;
    const slot = SHARES[v.src-1] || SHARES.find(c=>!c.taken && c.x===x && c.z===z && c.mot===v.mot);
    if(slot) slot.fuse = v.fuse || 0;
  };
  takeShare = function(i) {
    const c=SHARES[i];
    take(i);
    if(c.taken && Game.veh?.src===i+1) { Game.veh.fuse = c.fuse || 0; c.fuse = 0; }
  };
}
