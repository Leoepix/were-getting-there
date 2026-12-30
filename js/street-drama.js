/* street-drama.js: things that go wrong on the street, and who gets out of the way.
   Dare: one person in a hundred who comes to a kerb while the cars have green walks anyway, and drivers don't see them.
   Sirens: traffic makes room for a police car that is after you.
   Knife: once in a while somebody pulls a knife on somebody else. */
'use strict';
const Dare = {
  CHANCE: .01, WAIT: 9,
  /* Somebody at the kerb, their crossing c. True once they step out. The dice are thrown once per crossing, and only while the cars have green. */
  go(p, c, dt) {
    const J = StreetLights.at(c.x, c.z, 13); if (!J || StreetLights.state(c.a, U.time.value, J) !== 0) return false;
    if (c.dare === undefined) { c.dare = Math.random() < this.CHANCE; c.brave = 0; }
    if (!c.dare) return false;
    c.brave += dt; const pace = Math.max(p.sp, 1.3);
    /* eyes on the phone, just as a car comes through */
    const n = Math.hypot(c.x - p.x, c.z - p.z) || 1, X = (c.x - p.x) / n, Z = (c.z - p.z) / n, car = this.meets(p, X, Z, c.len, pace);
    if (c.brave < this.WAIT && !car) return false;
    p.dare = 1; p.pace = pace; p.go = c.len / pace + .5; p.doom = car && { o: car, X, Z }; return true;
  },
  /* how far they walk to the car's track and how far its nose drives to theirs, or null if they never cross */
  gap(p, X, Z, o) {
    const fx = Math.sin(o.a), fz = Math.cos(o.a), D = X * fz - Z * fx; if (Math.abs(D) < .5) return null;
    const dx = o.x - p.x, dz = o.z - p.z, walk = (dx * fz - dz * fx) / D; return { walk, drive: walk * (X * fx + Z * fz) - (dx * fx + dz * fz) - 2 - (o.L6 || 0) };
  },
  /* the car that gets to where they will be walking at the moment they are there */
  meets(p, X, Z, len, pace) {
    let car = null; Around.visit(p.x + X * len / 2, p.z + Z * len / 2, 26, o => {
      if (o.v < 3.5 || o.atRed || o.f < .6 || Math.abs(o.y - p.y) > 2) return false;
      const g = this.gap(p, X, Z, o); if (g && g.walk > .4 && g.walk < len && g.drive > 0 && Math.abs(g.walk / pace - g.drive / o.v) < .4) car = o; return !!car;
    }); return car;
  },
  /* halfway over they walk as they please, and that is just wrong */
  pace(p) {
    const d = p.doom, g = d && d.o.r && d.o.v > 2 && this.gap(p, d.X, d.Z, d.o);
    return g && g.walk > .1 && g.drive > 0 ? clamp(g.walk / Math.max(.05, g.drive / d.o.v), .7, 2.3) : p.pace;
  },
  /* a car at speed: the end of them, and it shows */
  splat(p, v, D) { for (const part of ['head', 'chest', 'chest', 'legs']) Impact.hit(p.x, p.y, p.z, part, 90 + v * 8, V3(D.x * 2.2, D.y, D.z * 2.2)); }
};

const Sirens = {
  a: [], AHEAD: 46,
  /* before the cars move: the police cars on their way to somebody */
  scan() { this.a = typeof Heat === 'undefined' || !Heat.n ? [] : Heat.cops.filter(c => !c.bye && !c.dead && !c.men); },
  /* the police car this one has to make room for, and how: 'aside' ahead of it, 'hold' before a crossing it is about to go through */
  meet(c, an) {
    for (const k of this.a) {
      if (Math.abs((k.y || 0) - (c.y || 0)) > 3) continue;
      const fx = Math.sin(k.a), fz = Math.cos(k.a), dx = c.x - k.x, dz = c.z - k.z, u = dx * fx + dz * fz, v = Math.abs(dx * fz - dz * fx), same = Math.cos(an - k.a);
      if (u < -5 || u > this.AHEAD) continue;
      if (Math.abs(same) > .6) { if (v < 6) return { k, u, v, how: 'aside' }; continue; }
      if (u < 34 && v < 16) return { k, u, v, how: 'hold' };
    }
    return null;
  },
  /* how far out towards the kerb this car can go: the farthest place that is free here and a little ahead */
  kerb(c, lane) {
    const r = c.r; if (r.c === 0 || r.ramp || r.w < 4 || oneWay(r)) return 0;
    for (let o = r.w - 1.05; o > lane + .35; o -= .3) if ([0, 4].every(t => { const p = r.pos(clamp(c.s + c.d * t, 0, r.len), c.d * o); return !solidAt(p.x, p.z, .95); })) return o - lane;
    return 0;
  },
  /* called for each car every tick: the speed it may have. c.pull is how far it has moved over. */
  give(c, go, an, lane, dt) {
    if (!this.a.length && !c.pull) return go;
    const m = this.a.length && !c.heldBy && !c.hold ? this.meet(c, an) : null;
    if (m && m.how === 'aside' && !c.bend) {
      if ((c.kt = (c.kt || 0) - dt) < 0) { c.kt = .5; c.over = this.kerb(c, lane); }
      c.pull = damp(c.pull || 0, c.over || 0, 3, dt);
      if (c.over > .4) { const off = this.off(c, lane + c.over); return off > .35 ? Math.min(go, 4.5) : m.u < 26 ? 0 : Math.min(go, 3); }
      /* nowhere to pull over to: get out of the street ahead of it, at a green light at least */
      if (Math.cos(an - m.k.a) > 0) { c.urge = U.time.value + 1; return go > 3 ? Math.max(go, Math.min(11, m.k.v + 1)) : go; }
      return m.u < 18 && m.v < 1.9 ? 0 : go;
    }
    c.over = 0; c.kt = 0; c.pull = Math.abs(c.pull || 0) < .02 ? 0 : damp(c.pull, 0, 1.2, dt);
    if (m && m.how === 'hold') {
      /* already across its path: drive on, or back out if that is shut. Otherwise wait short of it. */
      const fx = Math.sin(m.k.a), fz = Math.cos(m.k.a), dx = c.x - m.k.x, dz = c.z - m.k.z, side = dx * fz - dz * fx, on = Math.sin(an) * fz - Math.cos(an) * fx, gap = -side * Math.sign(on) - 2.2 - (c.L6 || 0) - 1.6;
      if (gap > 0) return Math.min(go, RightOfWay.brake(gap));
      if (m.v < 3.6 && m.u > 0 && c.v < .5 && !(c.push > 0 || c.back > 0)) this.clear(c, m.k);
    }
    return go;
  },
  /* how far short of its place at the kerb the car's middle still is */
  off(c, want) { const p = c.r.pos(clamp(c.s, 0, c.r.len)), a = c.r.ang(clamp(c.s, 0, c.r.len)); return want - ((c.x - p.x) * Math.cos(a) - (c.z - p.z) * Math.sin(a)) * c.d; },
  /* a car standing right across the way rolls out of it, the way it would for a bus */
  clear(c, k) {
    if ((c.ask = c.ask || 0) > U.time.value) return; c.ask = U.time.value + .6;
    const fx = Math.sin(k.a), fz = Math.cos(k.a), o = []; for (let u = 0; u <= this.AHEAD * .7; u += 2) o.push({ x: k.x + fx * u, y: k.y, z: k.z + fz * u, a: k.a });
    const n = BusForce.out(o, c, { car: { root: { position: k } } }); if (n > 0) c.push = Math.min(4, n / 2.2 + .3); else if (n < 0) c.back = Math.min(4, -n / 2.2 + .3);
  },
  /* Two units nose to nose or crossing would each wait for the other. The one that was sent first goes. */
  first(k, o) { const x = k.x - o.x, z = k.z - o.z, s = Math.sin(o.a), c = Math.cos(o.a); return !o.men && x * s + z * c > 0 && Math.abs(x * c - z * s) < 2.4 && Heat.cops.indexOf(k) < Heat.cops.indexOf(o); },
  /* the way to point a police car that wants to go along a: past the nearest car in front of it, on the side with room */
  steer(k, a) {
    if (k.bye || Math.abs(k.v) < 2) return a; const fx = Math.sin(a), fz = Math.cos(a), L = [];
    Around.visit(k.x + fx * 10, k.z + fz * 10, 13, o => { if (o.f < .5 || Math.abs((o.y || 0) - k.y) > 2) return; const dx = o.x - k.x, dz = o.z - k.z, u = dx * fx + dz * fz; if (u > 2 && u < 20) L.push({ u, v: dx * fz - dz * fx, w: 1.95 + 1.3 * Math.abs(Math.sin(o.a - a)) }); });
    const hit = L.filter(o => Math.abs(o.v) < o.w).sort((p, q) => p.u - q.u)[0]; if (!hit) return a;
    let best = 0, least = 4.5;
    for (const s of [1, -1]) { const v = hit.v + s * (hit.w + .25), x = k.x + fx * hit.u + fz * v, z = k.z + fz * hit.u - fx * v; if (Math.abs(v) >= least || solidAt(x, z, 1) || L.some(o => o !== hit && Math.abs(o.u - hit.u) < 5 && Math.abs(o.v - v) < o.w)) continue; least = Math.abs(v); best = v; }
    return best ? a + clamp(Math.atan2(best, Math.max(5, hit.u - 2)), -.6, .6) : a;
  },
  /* do a police car and this one really touch? Passing close by one that pulled over costs no speed. */
  bump(k, o) { const dx = o.x - k.x, dz = o.z - k.z, s = Math.sin(k.a), c = Math.cos(k.a); return Math.abs(dx * c - dz * s) < 1.65 && Math.abs(dx * s + dz * c) < 4.3; }
};

const Knife = {
  EVERY: 300, CHANCE: .05, t: 0, at: null, e: null, n: 0,
  /* Every five minutes on the street the dice are thrown: one time in twenty it happens, at some moment in the next five. */
  update(dt, P) {
    if (this.e) { this.tend(); return; }
    if (typeof Net !== 'undefined' && Net.id || Under() || Miss.on || Combat.on || typeof Takeovers !== 'undefined' && Takeovers.active) return;
    if (this.t <= 0) { this.t = this.EVERY; this.at = Math.random() < this.CHANCE ? this.t * Math.random() : null; }
    this.t -= dt; if (this.at !== null && this.t <= this.at && this.start(P)) this.at = null;
  },
  free: p => p.r && !p.rag && !p.out && !p.trip && !p.cross && !p.joining && !p.act && !p.xg && !(p.fl > 0) && !(p.flee > 0) && !p.dare && !(p.go > 0) && p.f > .9,
  /* two people on the same pavement, near enough to notice and not in your face */
  start(P, close) {
    const L = Peds.a.filter(p => this.free(p) && (d => d > (close ? 5 : 9) && d < 40)(Math.hypot(p.x - P.x, p.z - P.z)));
    let best = null, least = 1e9;
    for (const a of L) for (const b of L) { if (a === b) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 1.2 || d > 14 || Math.abs(a.y - b.y) > 1) continue; const s = Math.abs(d - 5) + Math.hypot(b.x - P.x, b.z - P.z) * .3 + (inView(b.x, b.z) ? 0 : 12); if (s < least && this.open(a, b, d)) { least = s; best = [a, b]; } }
    if (!best) return false;
    const [a, v] = best; this.e = { a, v, ids: [a.spawnId, v.spawnId], t: 0, cuts: 0, m: this.mesh() }; W.city.add(this.e.m); this.n++;
    a.armed = p => { const e = this.e; return e && e.a === p ? this.stabbing(e) ? 2 + this.reach(e) : 6 + Math.min(1.6, p.gv || 0) : Math.min(1.7, p.gv || 0); }; a.act = (p, dt) => this.attack(p, dt); a.stay = v.stay = 1; Snd.play('swish'); return true;
  },
  /* nothing solid and no roadway between them */
  open(a, b, d) { for (let u = .6; u < d; u += .6) { const x = a.x + (b.x - a.x) * u / d, z = a.z + (b.z - a.z) * u / d, q = walkRoad(x, z); if (solidAt(x, z, .25) || q && q.r.c && q.r.kind !== 'walk' && q.d < q.r.w - .1) return false; } return true; },
  mesh() { const g = new GB(); g.box(0, 0, -.05, .026, .034, .11, '#20242a'); g.box(0, 0, .015, .06, .02, .014, '#8d979f'); g.box(0, .003, .11, .006, .03, .18, '#dfe6ea', { glow: .15 }); g.box(0, -.004, .205, .005, .016, .03, '#dfe6ea'); return g.mesh(MAT.vc, false); },
  same(e) { return e.v.r && !e.v.rag && e.v.spawnId === e.ids[1]; },
  /* from updatePeds, in place of the attacker's own walk */
  attack(p, dt) {
    const e = this.e; if (!e || e.a !== p) { p.act = null; return false; }
    e.t += dt; p.age += dt; p.f = 1;
    if (e.done || e.t > 16 || !this.same(e)) { this.run(p); return false; }
    const v = e.v, dx = v.x - p.x, dz = v.z - p.z, d = Math.hypot(dx, dz); p.a += clamp(angDiff(p.a, Math.atan2(dx, dz)), -7 * dt, 7 * dt);
    if (d > .85) {
      const q = clearWalk(p, v, Math.min(2.7 * dt, d - .7)), mv = Math.hypot(q.x - p.x, q.z - p.z); p.x = q.x; p.z = q.z; p.y = groundY(p.x, p.z, p.y + .3); p.gv = damp(p.gv || 0, mv / Math.max(dt, .001) / 1.45, 8, dt); e.jab = .35;
    } else {
      /* face to face: the other one stops, and it goes quickly */
      p.gv = damp(p.gv || 0, 0, 10, dt); if (d < .8) { const u = Math.min(.8 - d, 2 * dt), x = p.x - dx / (d || 1) * u, z = p.z - dz / (d || 1) * u; if (!solidAt(x, z, .2)) { p.x = x; p.z = z; } } if (!e.held) { e.held = 1; v.act = (q, t) => { if (!this.e || this.e.v !== q) { q.act = null; return false; } q.gv = damp(q.gv || 0, 0, 10, t); q.a += clamp(angDiff(q.a, Math.atan2(p.x - q.x, p.z - q.z)), -6 * t, 6 * t); drawStreetPed(q); return true; }; }
      if ((e.jab -= dt) <= 0) { e.jab = .42; this.cut(e, dx / (d || 1), dz / (d || 1)); }
    }
    drawStreetPed(p); return true;
  },
  stabbing: e => e.held && !e.done,
  /* 0 the arm drawn back, 1 stretched out */
  reach: e => clamp(1 - Math.abs(e.jab - .06) / .16),
  cut(e, x, z) {
    const v = e.v, D = V3(x, .25, z), last = ++e.cuts >= 3; Impact.hit(v.x, v.y, v.z, 'chest', last ? 130 : 60, D);
    if (Math.hypot(v.x - EYE.p.x, v.z - EYE.p.z) < 45) { Snd.play('swish'); Snd.play('hit'); }
    if (!last) return; e.done = 1; v.act = null; Folk.fall(v, D, 3, 1, undefined, true); this.alarm(v.dx, v.dz, e.a);
  },
  /* the ones close by saw it: they run, screaming */
  alarm(x, z, a) { for (const q of Peds.a) if (q !== a && q.r && !q.rag && !q.act && !q.trip?.T && Math.hypot(q.x - x, q.z - z) < 18) { q.trip = null; q.st = 0; q.cross = null; q.flee = rnd(5, 9); q.fl = 1; q.hush = rnd(0, .6); } },
  run(p) { p.act = null; p.st = 0; p.sp = 1.7; p.flee = 14; p.fl = 1; p.hush = 1e9; if (this.e?.v.act) this.e.v.act = null; },
  /* the knife follows the hand; the event is over once whoever holds it is gone */
  tend() {
    const e = this.e, p = e.a;
    if (!p.r || p.rag || p.spawnId !== e.ids[0]) { this.clear(); return; }
    /* the same joints as in kit.js: shoulder, elbow, and .31 on to the palm */
    const u = this.stabbing(e) ? this.reach(e) : 0, s = Math.sin(p.a), c = Math.cos(p.a), k = p.sc || 1, A = .2 + .8 * u, B = A + 1.35 - 1.05 * u, h = JOINT.sh - JOINT.el, f = (h * Math.sin(A) + .31 * Math.sin(B)) * k, r = -.2 * k;
    e.m.visible = p.f > .3; e.m.position.set(p.x + s * f + c * r, p.y + .04 + (JOINT.sh - h * Math.cos(A) - .31 * Math.cos(B)) * k, p.z + c * f - s * r); e.m.rotation.set(-.1, p.a, 0, 'YXZ');
  },
  clear() { const e = this.e; if (!e) return; this.e = null; if (e.v.act) e.v.act = null; if (e.a.act) e.a.act = null; if (this.same(e)) e.v.stay = 0; disposeTree(e.m); },
  /* you got to them first */
  stopped() { const e = this.e; if (!e || e.told) return; e.told = 1; const saved = !e.done; if (saved && this.same(e)) { e.v.act = null; e.v.fl = 4; } UI.toast(saved ? 'You stopped it' : 'You got them', saved ? 'They get to go home tonight.' : 'Too late for the other one.', 3); }
};
{
  /* Hitting the one with the knife is not a crime, and any hit ends it. */
  const hurt = Folk.hurt; Folk.hurt = function (p, dmg, d, f = 3, part = 'chest', down, remote) {
    if (Knife.e?.a !== p || remote || p.remote) return hurt.call(this, p, dmg, d, f, part, down, remote);
    hurt.call(this, p, dmg, d, f, part, down, true); Knife.stopped(); if (p.r && !p.rag) Knife.run(p); Knife.e && (Knife.e.done = 1);
  };
  const cars = updateCars; updateCars = function (...a) { Sirens.scan(); return cars.apply(this, a); };
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode === 'street') Knife.update(dt, this.P); };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (this.mode !== 'street' && Knife.e) Knife.clear(); };
  const sky = DevUI.sky; DevUI.sky = function () {
    const base = sky.call(this); if (!Dev.on) return base;
    return base + this.h('Trouble on the street') + this.seg([this.b('Somebody pulls a knife', () => { if (!Knife.e && !Knife.start(Game.P, 1)) UI.toast('Nobody close enough', 'Try a busier street.', 2); }), this.b(Dare.CHANCE < 1 ? 'Everybody walks on green' : 'Only one in a hundred', () => { Dare.CHANCE = Dare.CHANCE < 1 ? 1 : .01; })]);
  };
}
