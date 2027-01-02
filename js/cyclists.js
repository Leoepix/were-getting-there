/* cyclists.js (after bike-flow.js and moments.js): people on bikes, on bike lanes, along the right edge of streets and on the park trails.
   How many and where comes from real counts (bike-data.js through BikeFlow), for this hour of the day and the length of street around you.
   A rider is one of the people of Peds with p.act set, so they can be hit, robbed and scared like anybody else; p.bike is their ride. Solo play only. Run node --test raw/rig/cyclists.test.cjs. */
'use strict';
const Cyclists = {
  R: 105, MOST: 30, COLORS: ['#1a6fc4', '#b5402f', '#22262b', '#3f7d4e', '#d9a441'] /* the first is the city's share bike */, a: [], want: 0, t: 0, m: null, trails: null, amount: 1,
  KIND: { 'Sharrow': 1, 'Painted Bike Lane': 2, 'Advisory Bike Lane': 2, 'Bus/Bike Lane': 2, 'Buffered Bike Lane': 3, 'Shared Use Sidepath': 5 },
  kind(L) { return !L ? 0 : this.KIND[L.kind] ?? (/separated|protected/i.test(L.kind) ? 4 : 2); },
  /* streets and trails close by, in pieces: where somebody could be riding, and how many do */
  survey(P) {
    this.trails ||= parkTrails.filter(t => t[0] !== 'soft').map(t => { const r = new Road('', 5, t[2]); r.trail = 1; r.w = t[0] === 'gravel' ? 1.65 : 1.15; return r; }); const out = [], R = this.R, rain = W.weather === 'clear' ? 1 : .5; let sum = 0;
    for (const r of this.trails.concat(ROADS)) {
      if (!r.trail && (!r.c || r.gone || r.ramp || r.busLink || r.bfb || r.kind || r.c > 5)) continue; const b = r.bx ||= r.p.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [1e9, 1e9, -1e9, -1e9]); if (P.x < b[0] - R || P.z < b[1] - R || P.x > b[2] + R || P.z > b[3] + R) continue;
      for (let s = 10; s < r.len - 6; s += 20) { const p = r.pos(s); if (Math.hypot(p.x - P.x, p.z - P.z) > R || !r.trail && r.lifted(s)) continue; const sd = Math.random() < .5 ? 1 : -1, L = Greenways.lane(r, s, sd) || Greenways.lane(r, s, -sd), v = (r.bv ||= new Map()); let n = v.get(s); if (n === undefined) v.set(s, n = BikeFlow.at(p.x, p.z, r.trail ? 5 : this.kind(L))); const k = BikeFlow.on(n, 20, W.day) * rain; sum += k; out.push({ r, s, k, x: p.x, z: p.z }); }
    }
    this.L = out; this.want = Math.min(this.MOST, sum * this.amount); return this.want;
  },
  /* which way, and how far from the middle */
  side(r, s, d) { if (r.trail) return { o: d * r.w * .45, d }; for (const sd of [d, -d]) { const L = Greenways.lane(r, s, sd); if (L && (L.two || L.heading === d)) { const w = L.two ? 2.15 : 1.24, out = L.kind === 'Shared Use Sidepath' ? r.w + 1.7 : r.w - .22; return { o: sd * (L.kind === 'Sharrow' ? r.w * .6 : out - w / 2 - (L.two ? d * sd * .52 : 0)), d, lane: 1 }; } } return { o: d * Math.max(.5, r.w - .9), d }; },
  spawn(P) {
    let t = this.L.reduce((a, q) => a + q.k, 0) * Math.random(), q = null; for (const e of this.L) if ((t -= e.k) <= 0) { q = e; break; } if (!q) return false;
    const { r, s } = q, ow = oneWay(r), d = !r.trail && ow && !Greenways.lane(r, s, 1)?.contra && !Greenways.lane(r, s, -1)?.contra ? ow : Math.random() < .5 ? 1 : -1, c = r.pos(s, this.side(r, s, d).o), D = Math.hypot(c.x - P.x, c.z - P.z);
    if (D < 16 || D < 60 && inView(c.x, c.z) || solidAt(c.x, c.z, .5) || isWater(c.x, c.z) && !r.trail || Math.abs(groundY(c.x, c.z, P.y) - P.y) > 30 || this.a.some(b => Math.hypot(b.p.x - c.x, b.p.z - c.z) < 6)) return false;
    const p = Peds.a.find((p, i) => !p.r && !p.rag && (i * 7 + this.n) % 5 === 0) || Peds.a.find(p => !p.r && !p.rag); this.n = (this.n || 0) + 1; if (!p) return false;
    Object.assign(p, { spawnId: (p.spawnId || 0) + 1, hp: undefined, cross: null, go: 0, bl: 0, joining: false, r, s, sd: d, o: 1, d, sp: 1.4, st: 0, fl: 0, flee: 0, trip: null, x: c.x, z: c.z, y: groundY(c.x, c.z, roadY(c.x, c.z, r, s) + .5), f: 0, out: 0, ck: 0, xg: 0, age: 0, stay: 1, a: r.ang(s) + (d < 0 ? Math.PI : 0) });
    const b = { p, id: p.spawnId, r, s, d, v: rnd(4, 5.6), pace: rnd(4.2, 6), crank: Math.random() * TAU, c: Math.random() < .3 ? 0 : 1 + Math.floor(Math.random() * 4), off: 0, rude: Math.random() < .25, stuck: 0 }; p.ride = b; p.act = (q, dt) => this.act(b, q, dt); p.armed = q => q.ride === b && !b.down ? RIDE : gait(q.gv || 0); this.a.push(b); return true;
  },
  /* from updatePeds, in place of walking */
  act(b, p, dt) {
    if (p.ride !== b || b.down) { p.act = null; return false; } const P = Game.P, d = Math.hypot(p.x - P.x, p.z - P.z);
    if (d > this.R + 25 || b.out) { p.f -= dt * 1.2; if (p.f <= 0 || !inView(p.x, p.z)) { this.drop(b); return true; } } else p.f = Math.min(1, p.f + dt); p.age += dt;
    let e = this.side(b.r, b.s, b.d), go = p.fl > 0 || p.flee > 0 ? 8 : b.pace; if (p.fl > 0) p.fl -= dt; const fx = Math.sin(p.a), fz = Math.cos(p.a);
    /* a red light, unless they are the kind who rolls through once it is clear; and whatever stands in front */
    if (!b.r.trail && !b.rude) { const room = StreetLights.ahead(p.x, p.z, p.y, p.a, .9); if (room < 14) go = Math.min(go, room < .5 ? 0 : Math.sqrt(5 * Math.max(0, room - .4))); }
    let pass = 0; if (!b.r.trail) Around.visit(p.x + fx * 6, p.z + fz * 6, 11, o => { if (o.f < .05 || Math.abs(o.y - p.y) > 2.5) return; const x = o.x - p.x, z = o.z - p.z, u = x * fx + z * fz, v = x * fz - z * fx, c = Math.abs(Math.cos(o.a - p.a)), w = .92 + (1 - c) * 1.5, L = 2.2 + o.L6; if (u < -1 || u > 11 + L || Math.abs(v) > w + .45) return; const g = u - L * c - .9 * (1 - c) - .9; if (g > 3 || o.v > 1) go = Math.min(go, g < .6 ? 0 : Math.max(0, o.v * .9) + Math.sqrt(3 * Math.max(0, g - .6))); else { pass = 1; go = Math.min(go, 2.4); } });
    for (const o of this.a) if (o !== b && !o.down) { const x = o.p.x - p.x, z = o.p.z - p.z, u = x * fx + z * fz; if (u > 0 && u < 5 && Math.abs(x * fz - z * fx) < .6 && Math.cos(o.p.a - p.a) > 0) go = Math.min(go, Math.max(0, o.v * .95 - (u < 2.4 ? .8 : 0))); }
    if (!Game.veh && d < 7) { const x = P.x - p.x, z = P.z - p.z, u = x * fx + z * fz; if (u > 0 && u < 6 && Math.abs(x * fz - z * fx) < .8) { go = Math.min(go, Math.max(0, (u - 1.7) * 1.5)); if (!(b.bell > 0)) { b.bell = 3; Snd.tone(2100, .5, { v: .07 }); Snd.tone(2100, .5, { v: .07, del: .16 }); } } } if (b.bell > 0) b.bell -= dt;
    for (const q of Peds.a) if (q.go > 0 && q.r && !q.rag && Math.abs(q.x - p.x) < 7 && Math.abs(q.z - p.z) < 7) { const x = q.x - p.x, z = q.z - p.z, u = x * fx + z * fz; if (u > 0 && u < 6 && Math.abs(x * fz - z * fx) < .9) go = Math.min(go, Math.max(0, (u - 1.5) * 1.4)); }
    /* a parked car, a door, a bin: a little further out, and back again after it */
    let w = 0; const sg = Math.sign(e.o) || 1; for (; w < 2.8; w += .7) { let free = true; for (const u of [1.5, 3, 4.5]) { const s = b.s + b.d * u; if (s < 0 || s > b.r.len) break; const c = b.r.pos(s, e.o - sg * w), o = solidAt(c.x, c.z, .32); if (o && o.tag !== 'near') { free = false; break; } } if (free) break; } b.off = damp(b.off, pass ? Math.max(w, 1.1) : w, 3, dt); e = e.o - sg * b.off;
    b.v = damp(b.v, go, go < b.v ? 5 : 1.1, dt); if (b.v < .05) b.v = 0;
    b.s += b.d * b.v * dt;
    if (b.s < .5 || b.s > b.r.len - .5) { const was = { r: b.r, s: b.s, d: b.d }; b.s = clamp(b.s, 0, b.r.len); if (b.r.trail || !this.turn(b)) { Object.assign(b, was); b.d *= -1; if (b.r.trail && !this.fork(b)) b.out = 1; if (!b.r.trail) b.out = 1; } p.r = b.r; }
    p.s = b.s; p.d = b.d; p.sd = Math.sign(e) || 1; const lead = clamp(b.s + b.d * (1.2 + b.v * .45), 0, b.r.len), c = b.r.pos(lead, e), tx = c.x - p.x, tz = c.z - p.z, D = Math.hypot(tx, tz), want = Math.atan2(tx, tz), turn = clamp(angDiff(p.a, want), -2.6 * dt, 2.6 * dt);
    if (D > 14) { b.out = 1; } if (D > .2 && b.v > .2) p.a += turn; b.lean = damp(b.lean || 0, clamp(-turn / Math.max(dt, .001) * b.v * .05, -.35, .35), 6, dt);
    const k = b.v * dt * Math.max(.35, Math.cos(angDiff(p.a, want))), n = { x: p.x + Math.sin(p.a) * k, z: p.z + Math.cos(p.a) * k, y: p.y + .3 }, x = n.x, z = n.z; if (collide(n, .28)) { b.v *= 1 - 2 * dt; if (Math.hypot(n.x - x, n.z - z) > k * .6) b.stuck += dt; } else b.stuck = Math.max(0, b.stuck - dt); if (b.stuck > 5) b.out = 1; p.x = n.x; p.z = n.z;
    const y = groundY(p.x, p.z, p.y + .6); p.y = Math.abs(y - p.y) > 1.5 ? y : damp(p.y, y, 14, dt); const f = groundY(p.x + Math.sin(p.a) * .55, p.z + Math.cos(p.a) * .55, p.y + .6), r = groundY(p.x - Math.sin(p.a) * .55, p.z - Math.cos(p.a) * .55, p.y + .6); b.tilt = damp(b.tilt || 0, Math.atan2(f - r, 1.1), 8, dt);
    if (go > .6 || b.v > 1) b.crank = (b.crank + b.v * dt * (b.v > 7 ? 1.1 : 1.35)) % TAU; p.ph = b.crank; p.gv = 0; drawStreetPed(p); return true;
  },
  /* the next street, on the right side of it again */
  turn(b) { const ok = carryOn(b, 12, r => r.c > 0 && r.c < 6 && !r.bfb); return ok && !b.r.busLink && !b.r.ramp; },
  /* another trail that starts or passes here, else back the way they came */
  fork(b) { const e = b.r.pos(b.s); for (const r of this.trails) { if (r === b.r) continue; for (const [s, d] of [[0, 1], [r.len, -1]]) { const q = r.pos(s); if (Math.hypot(q.x - e.x, q.z - e.z) < 5) { b.r = r; b.s = s; b.d = d; return true; } } } b.s = clamp(b.s, 1, b.r.len - 1); return b.turned === b.r ? false : (b.turned = b.r, true); },
  drop(b) { const i = this.a.indexOf(b); if (i >= 0) this.a.splice(i, 1); if (b.p.ride === b) { b.p.ride = null; if (b.p.spawnId === b.id && !b.p.rag) { b.p.armed = null; hidePed(b.p); } } },
  /* off the bike: it goes its own way, and they walk home */
  spill(b) { const p = b.p, q = b.x === undefined ? p : b, m = new T3.Mesh(this.geo(b.c), MAT.vc); m.castShadow = true; b.down = 1; const i = this.a.indexOf(b); if (i >= 0) this.a.splice(i, 1); Phys.piece(m, b.x ?? q.x, (b.y ?? q.y) + .35, b.z ?? q.z, { vx: Math.sin(b.a || 0) * b.v, vy: 2, vz: Math.cos(b.a || 0) * b.v, wz: 4, wy: 2, ry: (b.a || 0) + Math.PI, r: .4, h: .3, life: 45 }); if (p.ride !== b) return; p.ride = null; p.armed = null; p.stay = 0; p.act = null; if (p.r && p.rag) p.joining = true; },
  geo(c) { return bikeMesh(this.COLORS[c]).geometry; },
  update(dt, P) {
    if (typeof Net !== 'undefined' && Net.id || Under()) { this.clear(); return; } if ((this.t -= dt) < 0) { this.t = 1.5; this.survey(P); }
    for (const b of [...this.a]) { const p = b.p; if (p.spawnId !== b.id || p.ride !== b && !p.rag && !p.r) { this.drop(b); continue; } if (p.rag || !p.r || p.ride !== b || !p.act) { this.spill(b); continue; } b.x = p.x; b.y = p.y; b.z = p.z; b.a = p.a; }
    if (this.a.length < Math.round(this.want) && this.L && (this.wait = (this.wait || 0) - dt) < 0) { this.wait = .12; this.spawn(P); } this.draw();
  },
  draw() {
    const M = this.m ||= this.COLORS.map((_, c) => { const m = new T3.InstancedMesh(this.geo(c), MAT.vc, this.MOST + 4); m.frustumCulled = false; m.castShadow = true; m.count = 0; W.city.add(m); return m; }), n = M.map(() => 0), m = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(0, 0, 0, 'YXZ'), o = V3(), s = V3(1, 1, 1);
    for (const b of this.a) { const p = b.p; if (!(p.f > .25) || n[b.c] >= this.MOST) continue; s.setScalar(p.sc || 1); M[b.c].setMatrixAt(n[b.c]++, m.compose(o.set(p.x, p.y + .04, p.z), q.setFromEuler(e.set(b.tilt || 0, p.a + Math.PI, 0)), s)); } M.forEach((k, i) => { if (k.count || n[i]) { k.count = n[i]; k.instanceMatrix.needsUpdate = true; } });
  },
  clear() { for (const b of [...this.a]) this.drop(b); if (this.m) for (const m of this.m) m.count = 0; },
  /* a driver sees them: stays behind until there is room */
  ahead(c, go, an) { const fx = Math.sin(an), fz = Math.cos(an); for (const b of this.a) { const x = b.p.x - c.x, z = b.p.z - c.z; if (Math.abs(x) > 24 || Math.abs(z) > 24 || Math.abs(b.p.y - (c.y || 0)) > 2) continue; const u = x * fx + z * fz; if (u < 0 || Math.abs(x * fz - z * fx) > 1.25) continue; const g = u - 2.3 - (c.L6 || 0) - 1; go = Math.min(go, g < .4 ? 0 : Math.max(0, Math.cos(b.p.a - an)) * b.v + Math.sqrt(5 * Math.max(0, g - .4))); } return go; }
};
{
  const speed = RightOfWay.speed; RightOfWay.speed = function (c, go, an, dt) { return speed.call(this, c, Cyclists.a.length ? Cyclists.ahead(c, go, an) : go, an, dt); };
  const street = Game.street; Game.street = function (dt) { if (!BikeFlow.grid) BikeFlow.init((lat, lon) => geoXZ(lat, lon), .3); street.call(this, dt); if (this.mode === 'street') Cyclists.update(dt, this.P); };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (this.mode !== 'street' && Cyclists.a.length) Cyclists.clear(); };
}
