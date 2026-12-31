/* bumpers.js (after manhunt.js): every kind of vehicle is solid to every other kind.
   Traffic and buses look before they move (trafficBodyBlocked in life.js, busBlock in train.js) and ask others() for whatever is not traffic or a bus.
   Police cars, SWAT trucks and tanks move first and are then pushed out of what they touch (settle). Mission cars steer round what is in their way (steer).
   Burnt-out wrecks are loose: whoever runs into one shoves it aside.
   On purpose not here: tanks flatten cars (Tank.crush), a laser bus destroys what blocks it, a bus squeezes past fixed things (T.sure).
   A new kind of vehicle needs its half sizes in SIZE and a line in others(). Run node --test raw/rig/bumpers.test.cjs. */
'use strict';
const Bump = {
  /* half width, half length, height */
  SIZE: { cop: [1.02, 2.4, 1.6], swat: [1.25, 3, 2.7], tank: [1.8, 3.35, 2.2], bus: [1.36, 6, 3.2] },
  WAIT: 6, /* seconds a bus waits for a police car before it noses it aside */ L: [],
  half(k) { const s = this.SIZE[k] || (typeof Contact !== 'undefined' && Contact.profile(k)); return s ? s.length ? s : [s.w, s.L] : [.93, 2.25]; },
  /* a police car, SWAT truck or a car of the traffic */
  size(c) { return this.half(c.swat ? 'swat' : c.m ? 'cop' : c.k); },
  box(kind, q, x, y, z, a, w, L, v = 0) { return { kind, q, x, y: y || 0, z, a: a || 0, w, L, v, i: -1, f: 1 }; },
  cop(c) { const [w, L] = this.size(c); return this.box(c.swat ? 'swat' : 'cop', c, c.x, c.y, c.z, c.a, w, L, c.v); },
  /* the player's car, bike or bus, unless they are inside something */
  mine() {
    const v = Game.veh, P = Game.P; if (!v || Game.mode !== 'street' || Under()) return null; const L = v.L || 2.1, w = v.T ? 1.36 : v.K ? this.half(v.K.k)[0] : v.type === 'bike' ? .4 : .95;
    return this.box('mine', v, P.x, P.y, P.z, v.h + Math.PI, w, L, v.v);
  },
  buses() {
    const o = [], S = new Set([...Hail.a.map(h => h.T), typeof BusForce === 'undefined' ? null : BusForce.runs.map(r => r.T), Game.mode === 'train' && Game.T?.line.street ? Game.T : null].flat());
    for (const T of S) if (T && T.car?.root.parent) for (const c of T.cars) { const p = c.root.position, D = dim(T.line); o.push(this.box('bus', T, p.x, p.y - D.fl, p.z, c.root.rotation.y + Math.PI, 1.36, D.L / 2, T.v)); }
    return o;
  },
  runners() { const o = []; if (typeof Contact !== 'undefined') for (const c of Contact.runners) { const m = c.m; if (m.parent) o.push(this.box('runner', c, m.position.x, m.position.y - .05, m.position.z, m.rotation.y + Math.PI, ...this.half(c.vehicle), c.v || 0)); } return o; },
  /* what other people in a room drive, and their police */
  peers() { const o = []; if (typeof Contact !== 'undefined') Contact.peers?.((q, x, y, z, yaw, k, a, b, w, L) => o.push(this.box('peer', q, x, y, z, yaw + Math.PI, w || this.half(k)[0], L || this.half(k)[1], q.v || 0))); return o; },
  tank() { const e = typeof Tank === 'undefined' ? null : Tank.e; return e ? [this.box('tank', e, e.x, e.y, e.z, e.a, this.SIZE.tank[0], this.SIZE.tank[1], e.v)] : []; },
  /* the 1:1 city's own trains and trolleys (js/trains.js). They run by the clock, so nothing moves them; a trolley can be held up. */
  rails() { const o = []; if (typeof Live !== 'undefined' && Live.on && typeof Trains !== 'undefined') for (const p of Trains.now) for (const c of p.cars) o.push(this.box('rail', p, c.x, c.y - p.q.spec.floor, c.z, c.yaw + Math.PI, p.q.spec.W / 2, p.q.spec.L / 2, p.o.stop ? 0 : (p.o.v || 0) * (this.pace.get(p.q.id + ':' + p.k)?.r ?? 1))); return o; },
  road: p => p.q.mode === 'T' || p.q.mode === 'G',
  /* once a frame: everything that is neither traffic nor a bus */
  scan() { const m = this.mine(); this.L = [...this.tank(), ...this.rails(), ...this.runners(), ...this.peers(), ...(m ? [m] : [])]; return this.L; },
  others(x, z, y, R = 12) { return this.L.filter(o => Math.abs(o.x - x) < R && Math.abs(o.z - z) < R && Math.abs(o.y - (y || 0)) < 2.1); },
  /* How far A stands in B: the shortest way out for A, or null. */
  deep(A, B) {
    if (Math.abs(A.y - B.y) > 2.1) return null; const x = A.x - B.x, z = A.z - B.z; if (Math.hypot(x, z) > Math.hypot(A.w, A.L) + Math.hypot(B.w, B.L)) return null; let m = null;
    for (const t of [B.a, B.a + Math.PI / 2, A.a, A.a + Math.PI / 2]) {
      const s = Math.sin(t), c = Math.cos(t), r = o => Math.abs(Math.cos(t - o.a)) * o.L + Math.abs(Math.sin(t - o.a)) * o.w, u = x * s + z * c, d = r(A) + r(B) - Math.abs(u); if (d <= 0) return null;
      if (!m || d < m.d - 1e-6) { const g = u < 0 ? -1 : 1; m = { d, x: s * g, z: c * g }; }
    } return m;
  },
  speed: (A, B, n) => -((Math.sin(A.a) * A.v - Math.sin(B.a) * B.v) * n.x + (Math.cos(A.a) * A.v - Math.cos(B.a) * B.v) * n.z),
  thud(o, v) { const d = Math.hypot(o.x - EYE.p.x, o.z - EYE.p.z), now = U.time.value; if (v < 2 || d > 70 || o.q.th9 > now) return; o.q.th9 = now + 1; Snd.play('hit'); FX8.emit(clamp(v * 1.5, 4, 16) | 0, V3(o.x, o.y + .7, o.z), { c: '#ffd27a', sp: 3, life: .4, s: .04, g: 9 }); if (d < 12) Game.shake(.2); },
  /* a loose wreck goes where it is pushed, and a little to the side, so nobody pushes it along the whole street */
  shove(b, A, n) {
    const s = Math.sin(A.a), c = Math.cos(A.a), side = (b.x - A.x) * c - (b.z - A.z) * s < 0 ? -1 : 1, k = Math.min(n.d, .6), x = b.x, z = b.z; b.x -= n.x * k - c * side * .05; b.z -= n.z * k + s * side * .05;
    if (solidAt(b.x, b.z, .6)) { b.x = x; b.z = z; return false; } b.m.position.x = b.x; b.m.position.z = b.z; Phys.wake(b); return true;
  },
  wrecks() { return Phys.a.filter(b => b.wreck && !(b.m.scale.y < .9)); },
  wreck: b => ({ kind: 'wreck', q: b, x: b.x, y: b.y, z: b.z, a: b.ry, w: b.width, L: b.length, v: 0 }),

  /* A police car or SWAT truck c after it has moved: out of everything it touches. list is what it was moved with. */
  settle(c, dt) {
    let A = this.cop(c), hit = false; const near = o => o.q !== c && Math.abs(o.x - c.x) < 13 && Math.abs(o.z - c.z) < 13;
    const m = this.mine(), all = [...this.B.filter(near), ...this.L.filter(o => o.kind !== 'mine' && near(o)), ...(m && near(m) ? [m] : []), ...Force.cars().filter(near).map(o => this.cop(o))];
    for (let k = 0; k < 2; k++) for (const B of all) {
      const n = this.deep(A, B); if (!n) continue; const v = this.speed(A, B, n); let share = 1;
      if (B.kind === 'cop' || B.kind === 'swat') { share = B.q.men || B.q.dead || B.q.halt ? 1 : c.men || c.dead || c.halt ? 0 : c.swat && !B.q.swat ? .25 : !c.swat && B.q.swat ? .75 : .5; }
      else if (B.kind === 'mine') share = B.q.T ? 1 : .6;
      const d = Math.min(n.d, .7); c.x += n.x * d * share; c.z += n.z * d * share; if (share < 1) this.pushed(B, n, d * (1 - share));
      if (k) { A = this.cop(c); continue; }
      if (B.kind === 'mine' && v > 5 && B.q.t <= 0) { B.q.t = 1.3; B.q.v *= .76; Game.shake(.4); if (B.q.K) Motor.crash(B.q, 8); }
      this.thud(A, v); if (v > 1.5) c.v *= v > 5 ? .35 : .7; if (share) hit = true; A = this.cop(c);
    }
    if (hit) for (const s of [1.4, -1.4]) { const x = c.x + Math.sin(c.a) * s, z = c.z + Math.cos(c.a) * s, q = { x, z, y: c.y + .1 }; if (collide(q, .95)) { c.x += q.x - x; c.z += q.z - z; } }
    if (c.swat) for (const [u, s, r] of [[0, 1.7, 1.22], [0, -1.7, 1.22], [.65, 2.4, .6], [-.65, 2.4, .6], [.65, -2.4, .6], [-.65, -2.4, .6]]) { const g = Math.sin(c.a), k = Math.cos(c.a), x = c.x + g * s + k * u, z = c.z + k * s - g * u, q = { x, z, y: c.y + .1 }; if (collide(q, r)) { c.x += q.x - x; c.z += q.z - z; } }
    /* pinned against something: it backs off and comes again at another angle */
    c.pin = hit && !c.men && !c.halt && !c.dead && Math.abs(c.v) > .5 ? (c.pin || 0) + dt : Math.max(0, (c.pin || 0) - dt); if (c.pin > 1.2 && !(c.rev > 0)) { c.pin = 0; c.rev = 1; c.twist = rnd(-.5, .5); } if (c.rev > 0 && c.twist) c.a += c.twist * dt;
    c.m.position.x = c.x; c.m.position.z = c.z;
  },
  /* B gives way by d against n */
  pushed(B, n, d) {
    const q = B.kind === 'mine' ? Game.P : B.q, x = q.x, z = q.z; q.x -= n.x * d; q.z -= n.z * d; if (solidAt(q.x, q.z, .8)) { q.x = x; q.z = z; return false; }
    B.x = q.x; B.z = q.z; if (B.kind !== 'mine' && q.m) { q.m.position.x = q.x; q.m.position.z = q.z; } return true;
  },
  /* the tank against what it can't flatten: buses, mission cars and what other people drive */
  heavy(e, dt) {
    let hit = false; for (let i = 0; i < 2; i++) for (const B of [...this.B, ...this.L.filter(o => o.kind === 'runner' || o.kind === 'peer' || o.kind === 'rail')]) { const A = this.box('tank', e, e.x, e.y, e.z, e.a, this.SIZE.tank[0], this.SIZE.tank[1], e.v), n = this.deep(A, B); if (!n) continue; const d = Math.min(n.d, .7); e.x += n.x * d; e.z += n.z * d; this.thud(A, this.speed(A, B, n)); hit = true; }
    if (hit) { e.v *= .5; e.jam = (e.jam || 0) + dt; if (e.jam > 1.4) { e.jam = 0; e.back = 2.2; e.a += rnd(-.5, .5); } } else e.jam = 0;
    const A = this.box('tank', e, e.x, e.y, e.z, e.a, ...this.SIZE.tank, e.v); for (const b of this.wrecks()) if (this.deep(A, this.wreck(b))) { b.m.scale.y = .42; e.lift = .7; this.thud(A, 6); }
  },

  /* ---------- trolleys ---------- */
  pace: new Map(), /* how fast each trolley goes, 0 to 1 of its timetable */ SOFT: { queue: 40, car: 8, cop: 8, swat: 8, mine: 14 }, /* seconds it waits before it pushes; it waits for everything else as long as it takes */
  /* meters of free track before a trolley, at most far. what: gets the first thing in the way */
  track(p, far, what = {}, hard = false) {
    if (!this.road(p)) return Infinity; const { q, o } = p, run = q.runs[o.r], at = m => RailPlan.at(run, q.ring ? (o.s + m + run.L) % run.L : Math.min(o.s + m, run.L)), h = at(q.half), y0 = h[1], L = [], near = b => Math.abs(b.x - h[0]) < far + 14 && Math.abs(b.z - h[2]) < far + 14 && Math.abs(b.y - y0) < 4; what.o = null;
    const e = at(q.half + 2), a0 = Math.atan2(e[0] - h[0], e[2] - h[2]);
    if (!hard) { for (const c of Cars.a) if (c.r && c.f > .4 && near(c)) L.push(this.box('car', c, c.x, c.y, c.z, c.a, ...this.size(c), c.v)); for (const c of Force.cars()) if (near(c)) L.push(this.cop(c)); }
    for (const b of [...this.B, ...this.L]) if (near(b) && b.q.k + ':' + b.q.q?.id !== p.k + ':' + q.id && !(hard && b.kind === 'mine') && !(b.kind === 'rail' && Math.cos(b.a - a0) < .3)) L.push(b);
    if (L.length) for (let m = q.half; m < q.half + far; m += 1.5) { if (!q.ring && o.s + m > run.L) break; const [x, y, z] = at(m); for (const b of L) { const s = Math.sin(b.a), k = Math.cos(b.a), dx = x - b.x, dz = z - b.z; if (Math.abs(y - b.y) < 2.5 && Math.abs(dx * k - dz * s) < b.w + 1.2 && Math.abs(dx * s + dz * k) < b.L + 1.2) { what.o = b; return Math.max(0, m - q.half); } } }
    return Infinity;
  },
  /* It brakes for whatever stands on its track and makes the time up later. Everybody in a room must see it in the same place, so there it keeps to the clock and pushes. */
  trams(dt) {
    if (typeof Live === 'undefined' || !Live.on || typeof Trains === 'undefined') return; const seen = new Set(), t = Trains.clock - (this.clock ?? Trains.clock); this.clock = Trains.clock; if (t >= 0 && t < 1) dt = t; /* their clock can run faster than the game */
    for (const p of Trains.now) {
      if (!this.road(p)) continue; const id = p.q.id + ':' + p.k; seen.add(id); let s = this.pace.get(id); if (!s) this.pace.set(id, s = { r: 1, held: 0, push: 0 });
      if (Net.id || p.o.stop || typeof Operator !== 'undefined' && Operator.on && Trains.ride?.q === p.q && Trains.ride.k === p.k) { s.r = 1; s.held = 0; continue; }
      const W = {}, v = Math.max(p.o.v || 0, .5), gap = this.track(p, 34, W, s.push > 0), can = gap === Infinity ? 1 : clamp(Math.sqrt(3.2 * Math.max(0, gap - 1.2)) / v); s.push = Math.max(0, s.push - dt);
      const top = s.push > 0 ? Math.min(can, 2 / v) : can; s.r = top < s.r ? (gap < 1.2 ? 0 : Math.max(top, s.r - 2.5 * dt)) : Math.min(top, s.r + .5 * dt);
      const c = W.o; if (s.r < .08 && c) { s.held += dt; const same = c.kind === 'car' && Math.cos(c.a - p.cars[0].yaw - Math.PI) > .7, t = this.SOFT[same ? 'queue' : c.kind]; if (s.held > (t ?? 1e9)) { s.push = 5; s.held = 0; } else if (s.held > 3 && (s.bell || 0) < U.time.value) { s.bell = U.time.value + 6; if (Math.hypot(c.x - EYE.p.x, c.z - EYE.p.z) < 80) Snd.play('chime'); } } else if (s.r > .3) s.held = 0;
      const n = Trains.lag(p.q, p.k); if (s.r < 1) Trains.delay(p, (1 - s.r) * dt); else if (n > 0 && gap === Infinity) Trains.delay(p, -.12 * dt);
    }
    for (const id of this.pace.keys()) if (!seen.has(id)) this.pace.delete(id);
  },
  /* What a driver does about these: the speed they may have. A moving trolley or tank counts as longer than it is, so nobody pulls out in front of it. */
  brake(c, go, a) {
    const s = Math.sin(a), k = Math.cos(a); for (const o of this.others(c.x, c.z, c.y, 40)) {
      if (o.kind === 'mine') continue; const e = Math.max(0, Math.min(16, o.v * 1.3)) / 2, x = o.x + Math.sin(o.a) * e - c.x, z = o.z + Math.cos(o.a) * e - c.z, u = x * s + z * k, t = o.a - a, C = Math.abs(Math.cos(t)), S = Math.abs(Math.sin(t)), hl = C * (o.L + (Math.cos(t) > .7 ? 0 : e)) + S * o.w, hw = C * o.w + S * (o.L + e), gap = u - hl - 2.3 - (c.L6 || 0);
      if (u <= 0 || gap > 22 || Math.abs(x * k - z * s) > hw + 1.05) continue; if (Math.cos(t) < -.7 && o.kind === 'rail' && gap > 14) continue; if (S > .7 && gap < -1.5 && o.v > .5) continue; /* already across: get off the track */
      go = Math.min(go, Math.max(RightOfWay.brake(gap - 1), Math.cos(t) > .7 ? Math.min(o.v, gap > 1 ? 99 : 0) : 0));
    } return go;
  },

  /* ---------- mission cars ---------- */
  /* R drives along a string. It moves over for what is ahead, else it stops for it. After three seconds it pushes cars out of its way. Returns how fast it may go. */
  steer(R, dt, v) {
    R.lane ??= R.off; const [w, L] = this.half(R.vehicle), s = Math.sin(R.a), c = Math.cos(R.a), list = [];
    const see = (o, soft) => { const x = o.x - R.x, z = o.z - R.z, al = x * s + z * c; if (Math.abs(o.y - R.y) > 2.1 || al < -L - 3 || al > 26) return; const t = o.a - R.a, hw = Math.abs(Math.cos(t)) * o.w + Math.abs(Math.sin(t)) * o.L, hl = Math.abs(Math.cos(t)) * o.L + Math.abs(Math.sin(t)) * o.w; list.push({ lat: -(x * c - z * s) + R.off, u: al - hl - L, far: al + hl, hw, soft }); };
    for (const o of Cars.a) if (o.r && o.f > .3 && Math.abs(o.x - R.x) < 30 && Math.abs(o.z - R.z) < 30) see(this.box('car', o, o.x, o.y, o.z, o.a, ...this.size(o)), 1);
    for (const o of Force.cars()) see(this.cop(o), 1); for (const o of this.B) see(o, 0); for (const o of this.L) if (o.q !== R) see(o, o.kind === 'mine' ? 1 : 0);
    /* parked cars and jams, which only solidity knows */ for (const u of [-1, 4, 9, 14, 19]) for (const o of Wreck.near(R.x + s * u, R.z + c * u, 3)) if (/^(car|parked|jam|share)$/.test(o.tag) && !list.some(q => q.o === o) && R.y < o.y1 && R.y + 1 > o.y0) { see({ x: o.x, y: R.y, z: o.z, a: Math.atan2(o.s, o.c), w: o.w, L: o.d }, 1); if (list.length) list[list.length - 1].o ??= o; }
    const room = off => { let u = 26; for (const o of list) if (o.far > -L && Math.abs(o.lat - off) < o.hw + w + .3) u = Math.min(u, Math.max(0, o.u)); return u; };
    let best = R.lane, u = room(R.lane); if (u < 22) for (const k of [2.4, -2.4, 4, -4]) { const o = R.lane + k, q = room(o); if (q > u + 4 && ![2, 6, 10].some(d => solidAt(R.x + s * (L + d) - c * (o - R.off), R.z + c * (L + d) + s * (o - R.off), w))) { u = q; best = o; } }
    R.off += clamp(best - R.off, -3 * dt, 3 * dt); const now = room(R.off); if (R.held > 3) for (const o of list) if (o.o?.tag === 'car' && o.u < 1.5) { Force.quietly(() => Wreck.hurt(o.o, 9999, V3(o.o.x, R.y + .7, o.o.z), V3(s * 5, 2, c * 5))); R.held = 0; } R.held = R.v < .6 && now < 1.5 && v > 1 ? (R.held || 0) + dt : R.held > 3 && now < 1.5 ? R.held : 0;
    return R.held > 3 && list.every(o => o.soft || o.u > 1.5 || Math.abs(o.lat - R.off) > o.hw + w) ? Math.min(v, 3) : Math.min(v, Math.sqrt(7 * Math.max(0, now - .6)));
  },

  /* ---------- once a frame ---------- */
  B: [],
  tick(dt) {
    this.B = this.buses(); this.scan(); if (Under()) return; this.trams(dt);
    /* what a mission car, a laser bus or a police car presses against rolls out of the way */
    const press = [...this.runners(), ...this.L.filter(o => o.kind === 'rail' && this.road(o.q)), ...this.B.filter(o => typeof BusForce !== 'undefined' && BusForce.runs.some(r => r.T === o.q))];
    for (const A of [...press, ...this.tank()]) if (A.kind === 'tank' || Math.abs(A.v) > .3) for (const o of Cars.a) if (o.r && o.f > .3 && !o.remoteTraffic && Math.abs(o.x - A.x) < 12 && Math.abs(o.z - A.z) < 12) this.aside(o, A);
    /* buses: a police car in the way is nosed aside after a while */
    for (const T of new Set(this.B.map(o => o.q))) { const c = T.by?.unit?.q, now = U.time.value; if (T.nose > 0) { /* it can't get out of the way */ const b = this.B.find(o => o.q === T); if (Force.cars().some(o => (this.deep(this.cop(o), b)?.d || 0) > .3)) T.nose = 0; T.nose -= dt; T.v = Math.min(T.v, 1.5); } else if (c && (c.men || c.halt || c.m) && c.m && now - T.byAt < .5) { T.pin = (T.pin || 0) + dt; if (T.pin > this.WAIT) { T.pin = this.WAIT - 1; T.nose = 3; } } else T.pin = 0; }
    const W = this.wrecks(); if (!W.length) return;
    const move = [...this.B, ...this.L, ...Force.cars().map(c => this.cop(c))]; for (const c of Cars.a) if (c.r && c.f > .3 && W.some(b => Math.abs(b.x - c.x) < 8 && Math.abs(b.z - c.z) < 8)) move.push(this.box('car', c, c.x, c.y, c.z, c.a, ...this.size(c), c.v));
    for (const b of W) {
      for (const A of move) { if (A.kind === 'mine' || Math.abs(A.x - b.x) > 12 || Math.abs(A.z - b.z) > 12) continue; const n = this.deep(A, this.wreck(b)); if (!n) continue; if (A.kind !== 'bus' && Math.abs(A.q.v) > 3) A.q.v *= 1 - 4 * dt; this.thud(A, A.v); this.shove(b, A, n); }
      for (const o of W) if (o !== b) { const n = this.deep(this.wreck(o), this.wreck(b)); if (n) this.shove(b, this.wreck(o), n); }
    }
  },
  /* a pushed car is not pushed into the next one */
  fits(o, x, z) {
    const w = this.size(o), was = this.box('car', o, o.x, o.y, o.z, o.a, ...w), at = this.box('car', o, x, o.y, z, o.a, ...w), worse = b => { const n = this.deep(at, b); return !!n && n.d > .1 && n.d > (this.deep(was, b)?.d || 0) + 1e-4; };
    return !this.B.some(worse) && !Around.visit(x, z, 9, c => c !== o && c.f > .3 && worse(this.box('car', c, c.x, c.y, c.z, c.a, ...this.size(c))));
  },
  /* a car of the traffic leaves the box A */
  aside(o, A) {
    const n = this.deep(this.box('car', o, o.x, o.y, o.z, o.a, ...this.size(o), o.v), A); if (!n) return false; const x = o.x + n.x * Math.min(n.d, .6), z = o.z + n.z * Math.min(n.d, .6); if (solidAt(x, z, .8) || !this.fits(o, x, z)) return false;
    o.x = x; o.z = z; o.rest = Math.max(o.rest || 0, 1); o.v = Math.min(o.v, 1); this.thud(A, Math.abs(A.v)); drawTrafficCar(o); return true;
  }
};
{
  const roll = Heat.roll; Heat.roll = function (c, tx, tz, go, dt, d, list) {
    if (!roll.call(this, c, tx, tz, go, dt, d, list)) return false; if (Under()) return true; Bump.settle(c, dt);
    /* squeezed in between: the traffic gives, not the bodies */
    for (const o of Cars.a) if (o.r && o.f > .5 && !o.remoteTraffic && Math.abs(o.x - c.x) < 7 && Math.abs(o.z - c.z) < 7) Bump.aside(o, Bump.cop(c)); return true;
  };
  /* nobody arrives inside another vehicle: then they come a moment later or somewhere else */
  const spawn = Heat.spawn; Heat.spawn = function (P, target, list = this.cops) {
    const n = list.length, r = spawn.call(this, P, target, list), c = list.length > n && list.at(-1); if (!c) return r; const A = Bump.cop(c), hit = b => b.q !== c && !!Bump.deep(A, b);
    if (Bump.B.some(hit) || Bump.L.some(hit) || Force.cars().some(o => hit(Bump.cop(o))) || Cars.a.some(o => o.r && o.f > .1 && Math.abs(o.x - c.x) < 9 && Math.abs(o.z - c.z) < 9 && hit(Bump.box('car', o, o.x, o.y, o.z, o.a, ...Bump.size(o))))) { list.pop(); disposeTree(c.m); } return r;
  };
  const drive = Tank.drive; Tank.drive = function (e, dt, P) { drive.call(this, e, dt, P); Bump.heavy(e, dt); };
  const go = Runner.prototype.update; Runner.prototype.update = function (dt, v) { if (this.vehicle) { v = Bump.steer(this, dt, v); /* its brakes are better than its engine */ if (v < this.v) this.v = Math.max(v, this.v - 14 * dt); } go.call(this, dt, v); };
  const build = Around.build; Around.build = function () { build.call(this); Bump.scan(); };
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode === 'street') Bump.tick(dt); };
}
