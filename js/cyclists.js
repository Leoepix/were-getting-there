/* cyclists.js (after bike-flow.js and trouble.js): people on bikes on the 1:1 map, on bike lanes, along the right edge of streets and on the wide paths of the parks.
   How many and where comes from real counts (bike-data.js through BikeFlow), for this hour of the day and the streets around you.
   A rider is one of the crowd whose feet are ours (p.held), posed by RIDE, so they can be hit, robbed and scared like anybody else; p.ride is their bike.
   On streets they follow the right-hand lane of Traffic with an offset to the side: where the painted bike lane is, or else its right edge.
   Cars see them (gather() in traffic.js) and stay behind. Cyclists.amount: 1 as counted, 0 none. Run node --test raw/rig/cyclists.test.cjs. */
'use strict';
const Cyclists = (() => {
  const R = 230, MOST = 30, COLORS = ['#1a6fc4', '#b5402f', '#22262b', '#3f7d4e', '#d9a441'] /* the first is the city's share bike */, P = Game.P, a = [], A = {}, B = {}, C = {};
  const KIND = { 'Sharrow': 1, 'Painted Bike Lane': 2, 'Advisory Bike Lane': 2, 'Bus/Bike Lane': 2, 'Conventional': 2, 'Buffered Bike Lane': 3, 'Shared Use Sidepath': 5 };
  const kind = n => !n ? 0 : KIND[n] ?? (/separated|protected/i.test(n) ? 4 : 2);
  let L = [], want = 0, t = 0, wait = 0, M = null, amount = 1, view = P, serial = 0, was = null;
  const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), at = Traffic.at;
  /* ---- painted lanes ---- */
  const rows = new WeakMap();
  function painted(x, z) {
    const T = Survey.data.tiles[tkey(Math.floor(x / 128), Math.floor(z / 128))]; if (!T) return []; const src = T.transit?.bike; if (!src) return []; let o = rows.get(T); if (o) return o; o = [];
    for (const [k, w, p, , , travel = 1] of src) for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l > .5) o.push({ k, w, travel, x: p[i - 1][0], z: p[i - 1][1], dx: (p[i][0] - p[i - 1][0]) / l, dz: (p[i][1] - p[i - 1][1]) / l, l }); } rows.set(T, o); return o;
  }
  /* The one that goes the way of q (a place on a lane): how far to the right of it, and its kind. Null without one. */
  function beside(q) {
    let b = null, l = 9; for (const r of painted(q.x, q.z)) { const c = r.dx * q.dx + r.dz * q.dz, two = r.w > 2.5; if (Math.abs(c) < .92 || !two && c * r.travel < 0) continue; const x = q.x - r.x, z = q.z - r.z, u = x * r.dx + z * r.dz; if (u < -2 || u > r.l + 2) continue;
      const px = r.x + r.dx * u - q.x, pz = r.z + r.dz * u - q.z, right = -px * q.dz + pz * q.dx + (two ? r.w * .25 : 0), d = Math.abs(right - 1.5); if (right < -9 || d > l) continue; l = d; b = { o: right, k: r.k }; }
    return b;
  }
  /* ---- where somebody could be riding, and how many do ---- */
  const good = e => e.f === 0 && e.L > 12, flows = new Map();
  const flow = (id, x, z, k) => { let v = flows.get(id); if (v === undefined) { if (flows.size > 6000) flows.clear(); flows.set(id, v = BikeFlow.at(x, z, k)); } return v; };
  const back = e => Traffic.exits(e).some(i => { const f = Traffic.edge(i); return f.id >> 1 === e.id >> 1 && f.b === e.a; });
  function survey() {
    L = []; let sum = 0; const rain = W.weather === 'clear' ? 1 : .5, add = (v, len, q) => { const k = BikeFlow.on(v, len, W.day) * rain; sum += k; if (k > 0) L.push({ k, ...q }); };
    if (Traffic.ready) for (const e of Traffic.near(view.x, view.z, R).map(Traffic.edge)) {
      if (!good(e)) continue; const p = e.lanes[0], n = Math.max(1, Math.round(p.L / 30)), half = (e.two ??= back(e) ? 1 : 2) / 2;
      for (let i = 0; i < n; i++) { const s = (i + .5) * p.L / n; at(p, s, A); if (Math.hypot(A.x - view.x, A.z - view.z) > R) continue; const b = beside(A); add(flow(e.i + '_' + i, A.x, A.z, kind(b?.k)) * half, p.L / n, { e, s, x: A.x, z: A.z }); }
    }
    for (const r of Walkways.near(view.x, view.z, R)) { if (!r.park || r.park.w < 2.4 || !r.sides?.[0]) continue; const w = r.sides[0]; for (let s = w.s0 + 15; s < w.s1; s += 30) { const q = Walkways.spot(w, s, .5, C); if (Math.hypot(q.x - view.x, q.z - view.z) < R) add(flow(r.id + '_' + Math.round(s), q.x, q.z, 5), 30, { w, s, x: q.x, z: q.z }); } }
    return want = Math.min(MOST, sum * amount);
  }
  const surf = (x, z, y) => { const g = Number.isFinite(y) ? y : Rebuild.surface(x, z); return Number.isFinite(g) ? Rebuild.ground(x, z, g + .3, 0)?.h ?? NaN : NaN; };
  /* ---- somebody new ---- */
  function spawn(first) {
    let r = L.reduce((n, q) => n + q.k, 0) * Math.random(), q = null; for (const e of L) if ((r -= e.k) <= 0) { q = e; break; } if (!q || !Rebuild.tiles.has(tkey(Math.floor(q.x / 128), Math.floor(q.z / 128)))) return false;
    const D = dist(q, view); if (D < (first ? 14 : 45) || !first && D < 170 && inView(q.x, q.z, 3) || a.some(b => dist(b.p, q) < 8)) return false; const way = near(q.x, q.z); if (!way) return false;
    const b = { id: ++serial, e: null, w: null, s: q.s, d: 1, o: 0, v: rnd(4, 5.6), pace: rnd(4.2, 6), crank: Math.random() * TAU, c: Math.random() < .3 ? 0 : 1 + Math.floor(Math.random() * 4), rude: Math.random() < .25, stuck: 0, tilt: 0, lt: 0 };
    if (q.e) { b.e = q.e; b.path = q.e.lanes[0]; at(b.path, b.s, A); b.o = aim(b, A); choose(b); } else { b.w = q.w; b.d = Math.random() < .5 ? 1 : -1; Walkways.spot(q.w, q.s, .5, A); A.dx = Math.sin(A.a) * b.d; A.dz = Math.cos(A.a) * b.d; b.o = .6; }
    const x = A.x - A.dz * b.o, z = A.z + A.dx * b.o, y = surf(x, z, A.y); if (!Number.isFinite(y) || Rebuild.indoors(x, z, y) || collide({ x, z, y: y + .6 }, .35)) return false;
    const p = Crowd.person(Math.floor(Math.random() * Crowd.LOOK), x, y, z, { way, s: way.s0, mode: 'walk', held: true, keep: 1, code: RIDE, a: Math.atan2(A.dx, A.dz) }); b.p = p; p.ride = b; p.f0 = first ? 1 : 0; a.push(b); return true;
  }
  /* a sidewalk of their own, for when they have to walk */
  function near(x, z) { let b = null, l = 1e9; for (const r of Walkways.near(x, z, 60)) for (const w of r.sides || []) { const q = w.q[w.q.length >> 1], d = Math.hypot(q.x - x, q.z - z); if (d < l) { l = d; b = w; } } return b; }
  /* How far to the right of the traffic lane's middle: in the bike lane, or by the kerb or the parked cars. */
  function aim(b, q) { const l = beside(q); if (l && kind(l.k) > 1) return l.o; const e = b.e || b.from; return (e ? Math.max(.7, e.w / 2 - .55) : .8) - (typeof StreetParking !== 'undefined' && b.e ? StreetParking.aside(b.e, b.s) : 0); }
  /* Where to at the end of the street: where more people ride, straight on rather than round a corner. */
  function choose(b) {
    const e = b.e, o = []; let sum = 0; at(e.lanes[0], e.L, A); const x = A.dx, z = A.dz;
    for (const i of Traffic.exits(e)) { const f = Traffic.edge(i); if (!good(f) || f.id >> 1 === e.id >> 1 && f.b === e.a) continue; at(f.lanes[0], Math.min(6, f.L / 2), B); const c = x * B.dx + z * B.dz; if (c < -.85) continue; const v = flow(f.i + '_0', B.x, B.z, kind(beside(B)?.k)) * (c > .8 ? 3 : 1) + 1; o.push([f, sum += v]); }
    const r = Math.random() * sum, q = o.find(q => q[1] >= r); b.next = q ? q[0] : null; b.way = q ? Traffic.joint(e, 0, q[0], 0) : null;
  }
  /* ---- riding ---- */
  const clock = () => performance.now() / 1000 + (typeof StreetDetails !== 'undefined' ? StreetDetails.shift || 0 : 0);
  function ahead(b, m) { let s = b.s + m, p = b.path; if (s <= p.L) return at(p, Math.max(0, s), A); s -= p.L; if (b.e) { if (!b.way) return at(p, p.L, A); if (s <= b.way.L) return at(b.way, s, A); return at(b.next.lanes[0], s - b.way.L, A); } return at(b.next.lanes[0], s, A); }
  function ride(b, dt) {
    const p = b.p, fx = Math.sin(p.a), fz = Math.cos(p.a), D = Math.hypot(p.x - view.x, p.z - view.z); let go = p.fear ? 8 : b.pace;
    if (p.fear && (p.ft -= dt) < 0) p.fear = 0; if (W.weather === 'snow') go *= .7;
    /* red, and a look at a stop sign, unless they are the kind who rolls through */
    if (b.e && !b.rude) { const r = Traffic.rule(b.e), d = b.path.L - b.s; if (r && d < 16 && d > -.5) { if (r.k === 'signal' && typeof StreetDetails !== 'undefined' && StreetDetails.stats.items > 0) { const l = StreetDetails.light(r.at, clock()); if (l === 'red' || l === 'amber' && d > b.v * .8) go = Math.min(go, d < .7 ? 0 : Math.sqrt(5 * Math.max(0, d - .6))); } else if (r.k === 'stop' || r.k === 'all') go = Math.min(go, Math.max(1.8, d * .8)); } }
    /* whatever stands or drives in front of them: they queue behind cars in the lane and go round what is parked */
    let pass = 0; const look = (x, z, y, v, an, half, wide, queue) => { if (Math.abs(y - p.y) > 2.2) return; x -= p.x; z -= p.z; const u = x * fx + z * fz; if (u < 0 || u > 13 + half) return; const c = Math.abs(Math.cos(an - p.a)), l = half * c + wide * (1 - c), w = wide * c + half * (1 - c) + .35; if (Math.abs(x * fz - z * fx) > w) return; const g = u - l - .9, f = Math.max(0, v * Math.cos(an - p.a)); if (queue || g > 2.5 || f > .6 || Math.abs(Math.cos(an - p.a)) < .5) go = Math.min(go, g < .6 ? 0 : f * .9 + Math.sqrt(3 * Math.max(0, g - .6))); else { pass = 1; go = Math.min(go, 2.2); } };
    if (D < 130) {
      if (b.e || b.path) { for (const c of Traffic.a) if (Math.abs(c.x - p.x) < 18 && Math.abs(c.z - p.z) < 18) look(c.x, c.z, c.y, c.v, c.a, c.L, c.W, 1); for (const q of Buses.live) if (Math.abs(q.p.x - p.x) < 26 && Math.abs(q.p.z - p.z) < 26) { const s = Math.sin(q.p.yaw), k = Math.cos(q.p.yaw), m = (q.spec.back - q.spec.front) / 2; look(q.p.x + s * m, q.p.z + k * m, q.p.y, q.v, q.p.yaw + Math.PI, (q.spec.back + q.spec.front) / 2, 1.35, !q.stop); } for (const v of Driver.cars) if (Math.abs(v.x - p.x) < 18 && Math.abs(v.z - p.z) < 18) { const S = CarCrash.size(v.K); look(v.x, v.z, v.h0, v === Driver.on ? v.v : 0, v.h + Math.PI, S.L, S.w); } for (const c of Police.cars) if (Math.abs(c.x - p.x) < 18 && Math.abs(c.z - p.z) < 18) look(c.x, c.z, c.y, c.v, c.a, 2.5, 1.1); }
      for (const o of a) if (o !== b) { const x = o.p.x - p.x, z = o.p.z - p.z, u = x * fx + z * fz; if (u > 0 && u < 5 && Math.abs(x * fz - z * fx) < .6 && Math.cos(o.p.a - p.a) > 0) go = Math.min(go, Math.max(0, o.v * .95 - (u < 2.4 ? .8 : 0))); }
      const man = (x, z) => { x -= p.x; z -= p.z; const u = x * fx + z * fz; if (u > 0 && u < 6 && Math.abs(x * fz - z * fx) < .8) { go = Math.min(go, Math.max(0, (u - 1.6) * 1.5)); return true; } };
      for (const q of Crowd.a) if (!q.ride && q.up && (b.w || q.mode === 'cross') && Math.abs(q.x - p.x) < 7 && Math.abs(q.z - p.z) < 7) { if (man(q.x, q.z) && b.w) pass = 1; }
      if (!Driver.on && !Hero.inside() && Math.abs(P.y - p.y) < 2 && man(P.x, P.z) && !(b.bell > 0)) { b.bell = 3; Snd.tone(2100, .5, { v: .07 }); Snd.tone(2100, .5, { v: .07, del: .16 }); } if (b.bell > 0) b.bell -= dt;
    }
    if (b.w && pass) go = Math.max(go, 1.2);
    b.v = damp(b.v, go, go < b.v ? 5 : 1.1, dt); if (b.v < .05) b.v = 0; b.s += (b.w ? b.d : 1) * b.v * dt;
    /* the next street, or the next path */
    if (b.w) { if (b.s < b.w.s0 && b.d < 0 || b.s > b.w.s1 && b.d > 0) { const N = Walkways.links(b.w, b.d > 0 ? 1 : 0); if (N) { const o = N.filter(l => l.w.r.park && l.w.r.park.w >= 2.2 && !l.cross && l.turn < 2.6).sort((x, y) => x.turn - y.turn), l = o[Math.random() < .75 ? 0 : Math.floor(Math.random() * o.length)]; if (l) { b.w = l.w; b.s = l.e ? l.w.s1 : l.w.s0; b.d = l.e ? -1 : 1; } else b.d *= -1; } else b.s = clamp(b.s, b.w.s0, b.w.s1); } }
    else if (b.s > b.path.L) { const rest = b.s - b.path.L; if (b.e) { if (!b.way) { b.out = 1; b.s = b.path.L; } else { b.from = b.e; b.e = null; b.path = b.way; b.s = rest; } } else { b.e = b.next; b.path = b.e.lanes[0]; b.s = rest; b.from = null; choose(b); } }
    /* towards a point a little ahead, out from the lane's middle by as much as there is room for */
    let q; if (b.w) { const s = b.s + b.d * (1.2 + b.v * .4); q = Walkways.spot(b.w, s, .5, A); q.dx = Math.sin(q.a) * b.d; q.dz = Math.cos(q.a) * b.d; const o = Math.min(.9, b.w.r.park.w / 4); b.o = damp(b.o, pass ? -o : o, 3, dt); }
    else { q = ahead(b, 1.2 + b.v * .45); if ((b.look = (b.look || 0) - dt) < 0) { b.look = .25; let o = aim(b, at(b.path, b.s, C)), w = 0; if (typeof StreetParking !== 'undefined') for (; w < 2.1; w += .7) if (![0, 2.5, 5].some(u => { ahead(b, u); return StreetParking.hit(A.x - A.dz * (o - w), A.z + A.dx * (o - w), p.y, .38); })) break; b.want = o - Math.max(w, pass ? 1.2 : 0); q = ahead(b, 1.2 + b.v * .45); } b.o += clamp((b.want ?? b.o) - b.o, -1.1 * dt, 1.1 * dt); }
    const tx = q.x - q.dz * b.o - p.x, tz = q.z + q.dx * b.o - p.z, off = Math.hypot(tx, tz), to = Math.atan2(tx, tz), turn = clamp(angDiff(p.a, to), -2.8 * dt, 2.8 * dt);
    if (off > 16) b.out = 1; if (off > .2 && b.v > .2) p.a += turn;
    const k = b.v * dt * Math.max(.35, Math.cos(angDiff(p.a, to))), n = { x: p.x + Math.sin(p.a) * k, z: p.z + Math.cos(p.a) * k, y: p.y + .6 };
    if (D < 90) { const x = n.x, z = n.z; collide(n, .28); if (Math.hypot(n.x - x, n.z - z) > k * .6 + .002) b.stuck += dt; else b.stuck = Math.max(0, b.stuck - dt); } if (b.stuck > 5) b.out = 1; p.x = n.x; p.z = n.z;
    if ((b.lt -= dt) < 0) { b.lt = D < 60 ? .08 : .3; const h = surf(p.x, p.z, p.y); if (Number.isFinite(h)) { b.y = h; const u = Math.sin(p.a) * .55, v = Math.cos(p.a) * .55, f = surf(p.x + u, p.z + v, p.y), r = surf(p.x - u, p.z - v, p.y); b.lean = Number.isFinite(f - r) && Math.abs(f - r) < .6 ? Math.atan2(f - r, 1.1) : 0; } }
    if (Number.isFinite(b.y)) p.y = Math.abs(b.y - p.y) > 1.5 ? b.y : damp(p.y, b.y, 14, dt); b.tilt = damp(b.tilt, b.lean || 0, 8, dt);
    if (go > .6 || b.v > 1) b.crank = (b.crank + b.v * dt * (b.v > 7 ? 1.1 : 1.35)) % TAU; p.ph = b.crank; p.gv = 0; p.code = RIDE;
  }
  /* ---- the end of a ride ---- */
  function drop(b) { const i = a.indexOf(b); if (i >= 0) a.splice(i, 1); const p = b.p; if (p.ride === b) { p.ride = null; Crowd.drop(p); } }
  /* off the bike: it goes its own way, and they walk home */
  function spill(b) {
    const p = b.p, m = new T3.Mesh(geo(b.c), MAT.vc), s = b.at || p, an = s.a || 0; m.castShadow = true; const i = a.indexOf(b); if (i >= 0) a.splice(i, 1);
    Phys.piece(m, s.x, s.y + .35, s.z, { vx: Math.sin(an) * b.v, vy: 2, vz: Math.cos(an) * b.v, wz: 4, wy: 2, ry: an + Math.PI, r: .4, h: .3, life: 45 }); if (p.ride !== b) return; p.ride = null; p.code = undefined; p.fear = 0; if (!Crowd.a.includes(p)) return; if (p.up) Trouble.release(p); else { p.held = false; p.keep = 0; p.way = near(p.x, p.z) || p.way; }
  }
  const geo = c => bikeMesh(COLORS[c]).geometry;
  function update(dt, active) {
    if (!(dt > 0) || !Traffic.ready || !Crowd.amount) { if (!Crowd.amount) clear(); draw(); return; } if (!BikeFlow.grid) BikeFlow.init((lat, lon) => CityScale.project(lat, lon), 1);
    view = P; if (was && Math.hypot(P.x - was.x, P.z - was.z) > 120) { clear(); t = 0; } const fresh = !was || !a.length; was = { x: P.x, z: P.z };
    if ((t -= dt) < 0) { t = 2; survey(); }
    for (const b of [...a]) {
      const p = b.p; if (!Crowd.a.includes(p)) { if (p.hp <= 0) spill(b); else drop(b); continue; } if (!p.up || p.ride !== b || p.code !== RIDE && p.prey) { spill(b); continue; }
      b.at = { x: p.x, y: p.y, z: p.z, a: p.a }; const d = dist(p, view); if (d > R + 70 || b.out && (d > 60 || !inView(p.x, p.z, 2))) { drop(b); continue; } if (b.out) { b.v = damp(b.v, 0, 4, dt); continue; }
      /* far off and out of sight, in fewer and longer steps */
      b.lag = (b.lag || 0) + dt; if (d > 50 && !inView(p.x, p.z, 4) && b.lag < .12) continue; ride(b, Math.min(.2, b.lag)); b.lag = 0;
    }
    if (active && a.length < Math.round(want) && (wait -= dt) < 0) { wait = .15; spawn(fresh); } draw();
  }
  function draw() {
    if (!M) { if (!a.length) return; M = COLORS.map((_, c) => { const m = new T3.InstancedMesh(geo(c), MAT.vc, MOST + 4); m.frustumCulled = false; m.castShadow = true; m.count = 0; m.name = 'Bikes'; W.scene.add(m); return m; }); }
    const n = M.map(() => 0), m = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(0, 0, 0, 'YXZ'), o = V3(), s = V3(1, 1, 1);
    for (const b of a) { const p = b.p; if (!(p.f0 > .25) || n[b.c] >= MOST) continue; s.setScalar(p.sc || 1); M[b.c].setMatrixAt(n[b.c]++, m.compose(o.set(p.x, p.y + .02, p.z), q.setFromEuler(e.set(b.tilt, p.a + Math.PI, 0)), s)); }
    M.forEach((k, i) => { k.visible = n[i] > 0; if (k.count || n[i]) { k.count = n[i]; k.instanceMatrix.needsUpdate = true; } });
  }
  function clear() { for (const b of [...a]) drop(b); }
  const up = Trouble.update; Trouble.update = (dt, active) => { up(dt, active); update(dt, active); };
  Walkways.traffic.push(add => { for (const b of a) if (b.v > 1) add(b.p.x, b.p.z, Math.sin(b.p.a) * b.v, Math.cos(b.p.a) * b.v); });
  return { a, R, MOST, kind, beside, survey, spawn, clear, spill, update, get want() { return want; }, get spots() { return L; }, get amount() { return amount; }, set amount(v) { amount = v; if (!v) clear(); t = 0; } };
})();
