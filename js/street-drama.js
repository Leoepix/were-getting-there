/* street-drama.js: things that go wrong on the street, and who gets out of the way.
   Dare: one person in a hundred who comes to a kerb while the cars have green walks anyway, and drivers don't see them.
   Sirens: traffic makes room for a police car that is after you.
   Knife: once in a while somebody pulls a knife on somebody else. The police who come for them are in posse.js. */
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
  scan() { this.a = [...(Heat.n ? Heat.cops : []), ...(typeof Posse === 'undefined' ? [] : Posse.cars)].filter(c => !c.bye && !c.dead && !c.men); },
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
    const see = o => { if (o.f < .5 || Math.abs((o.y || 0) - k.y) > 2) return; const dx = o.x - k.x, dz = o.z - k.z, u = dx * fx + dz * fz; if (u > 2 && u < 20) L.push({ u, v: dx * fz - dz * fx, w: 1.95 + 1.3 * Math.abs(Math.sin(o.a - a)) }); };
    Around.visit(k.x + fx * 10, k.z + fz * 10, 13, see); for (const o of Heat.cops) if (o !== k && (o.men || o.dead)) see(o); // and past a unit whose crew is out
    const hit = L.filter(o => Math.abs(o.v) < o.w).sort((p, q) => p.u - q.u)[0]; if (!hit) return a;
    let best = 0, least = 4.5;
    for (const s of [1, -1]) { const v = hit.v + s * (hit.w + .25), x = k.x + fx * hit.u + fz * v, z = k.z + fz * hit.u - fx * v; if (Math.abs(v) >= least || solidAt(x, z, 1) || L.some(o => o !== hit && Math.abs(o.u - hit.u) < 5 && Math.abs(o.v - v) < o.w)) continue; least = Math.abs(v); best = v; }
    return best ? a + clamp(Math.atan2(best, Math.max(5, hit.u - 2)), -.6, .6) : a;
  },
  /* do a police car and this one really touch? Passing close by one that pulled over costs no speed. */
  bump(k, o) { const dx = o.x - k.x, dz = o.z - k.z, s = Math.sin(k.a), c = Math.cos(k.a); return Math.abs(dx * c - dz * s) < 1.65 && Math.abs(dx * s + dz * c) < 4.3; }
};

/* One stabbing, or a spree, and as many at once as you start from the cheats. L holds them all, e is the latest: a the attacker, v whoever is next, left how many more there will be, n how many there were,
   phase 'hunt' after a victim, 'you' after the player, 'run' getting away, 'held' by the police (posse.js). */
const Knife = {
  EVERY: 150, CHANCE: .3, SPREE: .3, MOST: 100, YOU: 7, TURN: .4, /* how many of those on a spree go for the officer who gets to them */ t: 0, at: null, L: [], n: 0,
  get e() { return this.L.at(-1) || null; }, set e(v) { this.L = v ? [v] : []; },
  of(p) { return this.L.find(e => e.a === p) || null; },
  /* Every two and a half minutes on the street the dice are thrown: three times in ten it happens, at some moment until the next throw. */
  update(dt, P) {
    if (this.L.length) { for (const e of [...this.L]) this.tend(e); return; }
    if (typeof Net !== 'undefined' && Net.id || Under() || Miss.on || Combat.on || Posse.cars.length || typeof Takeovers !== 'undefined' && Takeovers.active) return;
    if (this.t <= 0) { this.t = this.EVERY; this.at = Math.random() < this.CHANCE ? this.t * Math.random() : null; }
    this.t -= dt; if (this.at !== null && this.t <= this.at && this.start(P)) this.at = null;
  },
  /* how many it will be: mostly one, now and then a spree of anything from one to a hundred. After ten the police shoot (posse.js), and somebody set on that many doesn't run from them. */
  plan() { return Math.random() < this.SPREE ? this.spree() : 1; },
  spree: (lo = 1, hi = Knife.MOST) => lo + Math.floor(Math.random() * (hi - lo + 1)),
  free: p => p.r && !p.rag && !p.out && !p.trip && !p.cross && !p.joining && !p.act && !p.xg && !(p.fl > 0) && !(p.flee > 0) && !p.dare && !(p.go > 0) && p.f > .9,
  /* From the cheats: whoever is about will do, also when they are running from the last one. high: nothing makes them run before they are done. */
  force(P, left, high) {
    const near = p => Math.hypot(p.x - P.x, p.z - P.z), L = Peds.a.filter(p => p.r && !p.rag && !p.out && !p.act && !p.remote && !p.trip?.T && !p.dare && p.f > .5 && near(p) > 4 && near(p) < 70 && Math.abs(p.y - P.y) < 6).sort((a, b) => near(a) + (inView(a.x, a.z) ? 0 : 25) - near(b) - (inView(b.x, b.z) ? 0 : 25));
    const a = L.find(p => this.next(p)) || L[0]; if (!a) return false;
    Object.assign(a, { trip: null, cross: null, way: null, via: null, fear: null, go: 0, st: 0, fl: 0, flee: 0, run: 0 }); return this.begin(a, this.next(a), left, high);
  },
  begin(a, v, left, high) {
    const e = { a, id: a.spawnId, v, vid: v?.spawnId, left, big: left > 10 || !!high, high: !!high, n: 0, t: 0, vt: 0, tries: 0, cuts: 0, calm: 0, rt: 0, jab: .35, phase: 'hunt', m: this.mesh() }; this.L.push(e); W.city.add(e.m); this.n++;
    a.armed = p => { const g = p.gv || 0; return !this.L.includes(e) || e.a !== p || e.phase === 'held' ? gait(g) : e.face ? 20 + this.reach(e) : gait(g, 1); };
    a.act = (p, dt) => this.act(p, dt); a.stay = 1; if (v) v.stay = 1; Snd.play('swish'); return true;
  },
  /* two people on the same pavement, near enough to notice and not in your face */
  start(P, close, left = this.plan()) {
    const L = Peds.a.filter(p => this.free(p) && (d => d > (close ? 5 : 9) && d < 40)(Math.hypot(p.x - P.x, p.z - P.z)));
    let best = null, least = 1e9;
    for (const a of L) for (const b of L) { if (a === b) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 1.2 || d > 14 || Math.abs(a.y - b.y) > 1) continue; const s = Math.abs(d - 5) + Math.hypot(b.x - P.x, b.z - P.z) * .3 + (inView(b.x, b.z) ? 0 : 12); if (s < least && this.open(a, b, d)) { least = s; best = [a, b]; } }
    if (!best) return false;
    return this.begin(best[0], best[1], left);
  },
  /* nothing solid and no roadway between them */
  open(a, b, d) { for (let u = .6; u < d; u += .6) { const x = a.x + (b.x - a.x) * u / d, z = a.z + (b.z - a.z) * u / d, q = walkRoad(x, z); if (solidAt(x, z, .25) || q && q.r.c && q.r.kind !== 'walk' && q.d < q.r.w - .1) return false; } return true; },
  mesh() { const g = new GB(); g.box(0, 0, -.05, .026, .034, .11, '#20242a'); g.box(0, 0, .015, .06, .02, .014, '#8d979f'); g.box(0, .003, .11, .006, .03, .18, '#dfe6ea', { glow: .15 }); g.box(0, -.004, .205, .005, .016, .03, '#dfe6ea'); return g.mesh(MAT.vc, false); },
  /* is whoever they picked still there? Somebody who has started an attack of their own is nobody's victim. */
  same(e) { return !!e.v && e.v.r && !e.v.rag && e.v.spawnId === e.vid && !this.of(e.v); },
  /* from updatePeds, in place of the attacker's own walk. False: carry on along the pavement as usual */
  act(p, dt) {
    const e = this.of(p); if (!e) { p.act = null; return false; }
    e.t += dt; e.face = false; if (e.phase === 'held') return Posse.held(e, dt);
    if (e.over || p.out) { this.gone(e); return false; } // fading out
    p.age += dt; p.f = 1; e.calm -= dt; const P = Game.P;
    if (this.turnOn(e, dt)) return true;
    if (e.phase !== 'you' && this.sees(e, P)) { e.phase = 'you'; e.yt = 0; e.jab = .5; this.release(e); UI.toast('They saw you', 'Run, or put them down.', 2.6); Snd.play('alarm'); }
    if (e.phase === 'you') return this.you(e, P, dt);
    if (e.phase === 'hunt') return this.hunt(e, dt);
    this.away(e, dt); return false;
  },
  /* An officer has caught up with somebody on a spree: TURN of them, decided once per attack, put the knife into that officer. After that the police shoot (Posse.shoot). */
  turnOn(e, dt) {
    const p = e.a;
    if (!(e.stab > 0)) {
      if (e.turned !== undefined || e.gun || !e.n || !(e.big || e.left > 0 || e.n > 1)) return false; const o = Posse.men.find(o => !o.bye && Math.abs(o.y - p.y) < 1.5 && Math.hypot(o.x - p.x, o.z - p.z) < 2.6); if (!o) return false;
      e.turned = Math.random() < this.TURN; if (!e.turned) return false; this.release(e); e.cop = o; e.stab = 1.1; e.jab = .3; e.hits = 0;
    }
    const o = e.cop; e.stab -= dt; if (!Posse.men.includes(o) || e.stab <= 0) { e.stab = 0; if (e.hits && e.phase !== 'run' && !e.big) this.flee(e); return false; }
    const d = this.close(p, o, 7.2, dt); if (d > 1.15) e.jab = Math.max(e.jab, .2);
    else { e.face = true; if ((e.jab -= dt) <= 0) { e.jab = .42; e.hits++; if (Math.hypot(p.x - EYE.p.x, p.z - EYE.p.z) < 45) Snd.play('swish'); if (!e.fought) { e.fought = 1; e.told2 = 1; if (Math.hypot(p.x - Game.P.x, p.z - Game.P.z) < 90) { Dispatch.shout('Officer stabbed! Open fire!'); UI.toast('They stabbed an officer', 'Now the police shoot.', 2.6); } } Posse.hit(o, 38, V3(o.x - p.x, .2, o.z - p.z).normalize(), e); } }
    drawStreetPed(p); return true;
  },
  /* police all round them: nobody runs at full speed with officers hanging on to them */
  drag: p => { const n = Posse.round(p, 5); return n > 1 ? .7 : n ? .88 : 1; },
  /* Close enough to be next: on foot, in plain sight, and no police about. Never before the first stabbing, so you can walk up and stop it. */
  /* you are only next if nobody else is closer */
  closer(e, P, by = 0) { const p = e.a, d = Math.hypot(P.x - p.x, P.z - p.z); return !!this.next(p, d - by, false, e.skip); },
  sees(e, P) { return e.n > 0 && !(e.calm > 0) && !Game.veh && !Miss.on && !Combat.on && Math.hypot(P.x - e.a.x, P.z - e.a.z) < (e.big ? 16 : this.YOU) && Math.abs(P.y - e.a.y) < 1.6 && Posse.near(e.a) > 14 && !Aboard.on() && Heat.see(e.a.x, e.a.z, P.x, P.z) && !this.closer(e, P); },
  /* a tick towards somebody; how far they still are */
  close(p, q, sp, dt) {
    const d = Math.hypot(q.x - p.x, q.z - p.z), g = d > 1.6 && typeof Chase !== 'undefined' ? Chase.to(p, q) : q, dx = g.x - p.x, dz = g.z - p.z; p.a += clamp(angDiff(p.a, Math.atan2(dx, dz)), -7 * dt, 7 * dt);
    if (d <= .95) { p.gv = damp(p.gv || 0, 0, 10, dt); if (d < .8) { const u = Math.min(.8 - d, 2 * dt), x = p.x - dx / (d || 1) * u, z = p.z - dz / (d || 1) * u; if (!solidAt(x, z, .2)) { p.x = x; p.z = z; } } return d; }
    const c = clearWalk(p, g, Math.min(sp * dt, d - .8)), l = Math.hypot(c.x - p.x, c.z - p.z), mv = Math.min(l, sp * dt, d - .8); if (l > 1e-4) { p.x += (c.x - p.x) / l * mv; p.z += (c.z - p.z) / l * mv; }
    p.y = groundY(p.x, p.z, p.y + .3); p.gv = damp(p.gv || 0, mv / Math.max(dt, .001) / 1.45, 8, dt); return Math.hypot(q.x - p.x, q.z - p.z);
  },
  hunt(e, dt) {
    const p = e.a; if (e.n && !e.big && Posse.near(p) < 20) { this.flee(e); return false; }
    if (!this.same(e) || (e.vt += dt) > (e.big ? 9 : 14)) {
      if (this.same(e)) e.skip = e.v;
      this.release(e); let v = e.tries++ > (e.big ? 40 : 3) ? null : this.next(p, e.big ? 50 : 28, false, e.skip);
      /* set on many: nobody in sight only means round the next corner */
      if (!v && e.big) { if ((e.look = (e.look || 0) - dt) < 0) { e.look = .5; v = this.next(p, 130, true, e.skip); } if (!v && (e.idle = (e.idle || 0) + dt) < 25) { p.gv = damp(p.gv || 0, 0, 10, dt); drawStreetPed(p); return true; } }
      if (!v) { this.flee(e); return false; } this.pick(e, v);
    }
    return this.strike(e, dt);
  },
  /* skip is somebody they could not get at */
  pick(e, v) { this.release(e); e.v = v; e.vid = v.spawnId; e.vt = e.cuts = e.held = e.idle = 0; e.jab = .35; },
  /* at the one they picked, and then it goes quickly */
  strike(e, dt) {
    const p = e.a, v = e.v, d = this.close(p, v, e.n || e.phase === 'you' ? (e.big ? 7.2 : 6.1) * this.drag(p) : 2.7, dt) /* faster than people run */;
    if (d > .95) e.jab = .35;
    else {
      /* face to face: the other one stops, and it goes quickly */
      e.face = true; if (!e.held) { e.held = 1; v.trip = null; v.act = (q, t) => { if (!this.L.includes(e) || e.v !== q) { q.act = null; return false; } q.gv = damp(q.gv || 0, 0, 10, t); q.a += clamp(angDiff(q.a, Math.atan2(p.x - q.x, p.z - q.z)), -6 * t, 6 * t); drawStreetPed(q); return true; }; }
      if ((e.jab -= dt) <= 0) { e.jab = e.big ? .26 : .42; this.cut(e, (v.x - p.x) / (d || 1), (v.z - p.z) / (d || 1)); }
    }
    drawStreetPed(p); return true;
  },
  /* the nearest one they can get to */
  next(p, least = 28, anywhere, skip) { let best = null; for (const q of Peds.a) { if (q === p || q === skip || !q.r || q.rag || q.out || q.act && !Owners.of(q)?.foe || q.trip && !q.trip.waiting || Math.abs(q.y - p.y) > 1.2) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < least && (anywhere || Heat.see(p.x, p.z, q.x, q.z))) { least = d; best = q; } } return best; },
  /* whoever stands in the way between them and you, nearest first */
  between(p, P, skip) {
    const dx = P.x - p.x, dz = P.z - p.z, D = Math.hypot(dx, dz) || 1; let best = null, least = Math.min(D, 9);
    for (const q of Peds.a) { if (q === p || q === skip || !q.r || q.rag || q.out || q.act || q.trip?.T || Math.abs(q.y - p.y) > 1.2) continue; const x = q.x - p.x, z = q.z - p.z, u = (x * dx + z * dz) / D; if (u < -.6 || u > least || Math.abs(x * dz - z * dx) / D > 2.4 || !Heat.see(p.x, p.z, q.x, q.z)) continue; least = u; best = q; }
    return best;
  },
  /* faster than you walk, slower than you run. Fists, blocks and dodges all work. */
  you(e, P, dt) {
    const p = e.a;
    /* and nobody on the way to you is spared */
    if (!this.same(e) || (e.vt += dt) > 5) { if (this.same(e)) e.skip = e.v; const q = this.between(p, P, e.skip); if (q) this.pick(e, q); else this.release(e); }
    if (e.v) return this.strike(e, dt);
    const d = this.close(p, P, 5.6, dt); e.yt += dt;
    const near = e.left > 0 && (e.nt = (e.nt || 0) - dt) < 0 && (e.nt = .4, this.closer(e, P, 1.5));
    if (near || e.yt > 11 || d > 20 || Game.veh || Posse.near(p) < 14) { e.calm = near ? 1.5 : 12; e.phase = 'hunt'; e.v = null; if (e.left < 1) this.flee(e); return e.phase !== 'run' ? (drawStreetPed(p), true) : false; }
    if (d > 1.15) e.jab = Math.max(e.jab, .22);
    else { e.face = true; if ((e.jab -= dt) <= 0) { e.jab = .62; Snd.play('swish'); Game.killed = 'Somebody with a knife got you'; Game.hurt(15); if (!Sand.dead) Game.killed = ''; } }
    drawStreetPed(p); return true;
  },
  /* 0 the arm drawn back, 1 stretched out */
  reach: e => clamp(1 - Math.abs(e.jab - .06) / .16),
  cut(e, x, z) {
    const v = e.v, D = V3(x, .25, z), last = ++e.cuts >= (e.big ? 2 : 3); Impact.hit(v.x, v.y, v.z, 'chest', last ? 130 : 60, D);
    if (Math.hypot(v.x - EYE.p.x, v.z - EYE.p.z) < 45) { if (!e.gun) Snd.play('swish'); Snd.play('hit'); }
    if (!last) return; e.n++; e.left--; e.tries = 0; e.v = null; v.act = null; Folk.fall(v, D, 3, 1, undefined, true); this.alarm(v.dx, v.dz, e); Posse.call(e); if (e.left < 1) this.flee(e);
  },
  /* the ones close by saw it: they run, screaming */
  alarm(x, z, e) { const a = e.a, w = e.fear ||= { p: a }; for (const q of Peds.a) if (q !== a && Panic.calm(q) && Math.hypot(q.x - x, q.z - z) < (e.gun ? 45 : 23)) Panic.scare(q, w); },
  release(e) { const v = e.v; if (this.same(e) && !Owners.of(v)) { v.act = null; v.stay = 0; } e.v = null; e.held = 0; },
  /* off along the nearest pavement, away from whoever is after them */
  flee(e) {
    const p = e.a; this.release(e); e.phase = 'run'; e.left = 0; const f = LocalRouting.nearest(p.x, p.z, 30, true);
    if (f) { p.r = f.r; p.s = f.s; if (f.sd) p.sd = f.sd; p.joining = true; }
    Object.assign(p, { st: 0, cross: null, go: 0, trip: null, fl: 1, flee: 600, fear: null, via: null, stay: 1, hush: 1e9, run: rnd(4.9, 6.4) }); e.turn = 0; this.dodge(e, Posse.close(p) || Game.P);
  },
  dodge(e, q) { const p = e.a, a = p.r.ang(clamp(p.s, 0, p.r.len)); if ((Math.sin(a) * (q.x - p.x) + Math.cos(a) * (q.z - p.z)) * p.d > 0) p.d *= -1; },
  away(e, dt) {
    const p = e.a, q = Posse.close(p), d = q ? Math.hypot(q.x - p.x, q.z - p.z) : 1e9; e.rt += dt; p.flee = 600; p.stay = 1;
    if ((e.turn -= dt) < 0 && d < 18) { e.turn = 4; this.dodge(e, q); }
    /* With two officers or more on them there is no getting away: they tire, and nobody loses sight of them. */
    if (Posse.after(e) > 1) { e.lost = 0; e.rt = Math.min(e.rt, 60); p.run = Math.min(p.run, 3.9); return; }
    /* out of reach for a while, or nobody came: that was that */
    e.lost = d > 45 ? (e.lost || 0) + dt : 0; if (p.out || !(e.wait > 0) && (e.lost > (Posse.cars.length ? 9 : 25) || e.rt > 90)) this.gone(e);
  },
  gone(e) { const p = e.a; if (e.over) return; e.over = 1; p.out = 1; if (e.n && Math.hypot(p.x - Game.P.x, p.z - Game.P.z) < 100) UI.toast('They got away', e.n > 1 ? `${e.n} people down, and nobody in cuffs.` : 'The police lost them.', 3.4); },
  where: p => p.rag ? p.rag.P[0] : p,
  /* the knife follows the hand; the event is over once whoever holds it is gone */
  tend(e = this.e) {
    const p = e.a;
    if (typeof Net !== 'undefined' && Net.id || !p.r || p.spawnId !== e.id) { this.clear(e); return; }
    if (e.phase === 'held' || p.rag) { e.m.visible = false; return; }
    /* the same joints as in kit.js: shoulder, elbow, and .31 on to the palm */
    const u = e.face ? this.reach(e) : 0, s = Math.sin(p.a), c = Math.cos(p.a), k = p.sc || 1, A = .2 + .8 * u, B = A + 1.35 - 1.05 * u, h = JOINT.sh - JOINT.el, l = !e.face && running(gait(p.gv || 0)) ? LEAN : 0,
      f0 = h * Math.sin(A) + .31 * Math.sin(B), y0 = JOINT.sh - JOINT.hip - h * Math.cos(A) - .31 * Math.cos(B), f = (y0 * Math.sin(l) + f0 * Math.cos(l)) * k, r = -(.2 + (p.wide || 0)) * k;
    e.m.visible = p.f > .3; e.m.position.set(p.x + s * f + c * r, p.y + .04 + (JOINT.hip + y0 * Math.cos(l) - f0 * Math.sin(l)) * k, p.z + c * f - s * r); e.m.rotation.set(-.1, p.a, 0, 'YXZ');
  },
  clear(e) { if (!e) { for (const q of [...this.L]) this.clear(q); return; } this.release(e); this.L = this.L.filter(q => q !== e); const p = e.a; if (p.spawnId === e.id && p.act) { p.act = null; p.armed = null; p.run = 0; if (p.r) p.out = 1; } disposeTree(e.m); },
  /* you got to them */
  /* put down by you, or caught after you hit them: a little something for it, once */
  thanks(e) { if (!e.mine || e.paid) return; e.paid = 1; Game.earn(5 + Math.floor(Math.random() * 11), 'For stopping them'); },
  /* Somebody is attacking people right here, or was a moment ago: shooting at them is no crime, and nobody takes you for the one who started it. */
  live(P = Game.P, r = 90) { if (this.L.some(e => !e.over && (e.phase !== 'held' || e.ht < 6) && (q => Math.hypot(q.x - P.x, q.z - P.z) < r)(this.where(e.a)))) this.since = U.time.value; return U.time.value - (this.since ?? -99) < 6; },
  stopped(e, down) { if (down) this.thanks(e); if (e.told >= (down ? 2 : 1)) return; e.told = down ? 2 : 1; const saved = e.held && e.v || e.left > 0; if (this.same(e)) e.v.fl = 4; if (down || saved) UI.toast(saved ? 'You stopped it' : 'You got them', e.n ? 'Nobody else gets hurt today.' : 'They get to go home tonight.', 3); }
};
{
  /* Hitting the one with the knife is not a crime, and any hit ends it. */
  const hurt = Folk.hurt; Folk.hurt = function (p, dmg, d, f = 3, part = 'chest', down, remote) {
    const e = Knife.of(p); if (!e || remote || p.remote) return hurt.call(this, p, dmg, d, f, part, down, remote);
    if (e.phase === 'held') return; e.mine = 1; Knife.live(Game.P, 1e4); hurt.call(this, p, dmg, d, f, part, down, true); Knife.stopped(e, !p.r || !!p.rag); if (p.r) { e.calm = 12; if (p.rag) { Knife.release(e); e.phase = 'run'; e.left = 0; p.run = 5; } else Knife.flee(e); }
  };
  const cars = updateCars; updateCars = function (...a) { Sirens.scan(); return cars.apply(this, a); };
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode === 'street') { Knife.update(dt, this.P); Posse.update(dt, this.P); } };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (this.mode !== 'street' && !Aboard.on()) { if (Knife.L.length) Knife.clear(); Posse.wipe(); } };
  const sky = DevUI.sky; DevUI.sky = function () {
    const base = sky.call(this); if (!Dev.on) return base;
    return base + this.h('Trouble on the street') + this.seg([...[['Somebody pulls a knife', () => 1], ['Knife spree (1 to 100)', () => Knife.spree()], ['High knife spree (50 to 100)', () => Knife.spree(50), 1]].map(([t, n, high]) => this.b(t, () => {
      if (Net.id) { UI.toast('Solo play only', 'Leave the room first.', 2); return; } const k = n();
      if (Knife.force(Game.P, k, high)) UI.toast(t.split(' (')[0], (k > 1 ? `${k} people. ` : '') + (Knife.L.length > 1 ? `${Knife.L.length} at once.` : 'Press again for another.'), 2); else UI.toast('Nobody close enough', 'Try a busier street.', 2);
    })), this.b('Stop all attacks', () => { Knife.clear(); Posse.wipe(); }), this.b(Dare.CHANCE < 1 ? 'Everybody walks on green' : 'Only one in a hundred', () => { Dare.CHANCE = Dare.CHANCE < 1 ? 1 : .01; })]);
  };
}
