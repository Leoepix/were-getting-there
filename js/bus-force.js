/* bus-force.js: buses that get through.
   Drivers leave a turning bus the room its body sweeps, a bus that cars have held up for a minute
   burns it off the road, whoever is on the roadway in front of a moving bus is hit, and a street takeover that has blocked
   the crossing for a minute gets driven through. What is left of the crowd walks off along real routes. */
'use strict';
const BusForce = {
  runs: [], shots: [], WAIT: 60, TAKEOVER: 60, GONE: 30,
  /* where a bus is and which way its front points */
  body(T) { const r = T.car.root, p = r.position, a = r.rotation.y + Math.PI; return { x: p.x, z: p.z, y: p.y - dim(T.line).fl, a, fx: Math.sin(a), fz: Math.cos(a), L: dim(T.line).L / 2 }; },
  street: T => !!T && (T.line.kind === 'bus' || T.line.kind === 'tless' || T.line.kind === 'tram' && !!T.line.street),
  /* the ones a computer drives, on the move or trying to be */
  driven() {
    const o = [];
    for (const h of Hail.a) if (h.T && this.street(h.T) && (h.ph === 'in' || h.ph === 'out')) o.push(h.T);
    if (Game.mode === 'train' && this.street(Game.T) && Game.T.state === 'run') o.push(Game.T);
    return o;
  },

  /* ---------- room to turn ---------- */
  /* the ground a turning bus is about to sweep: slices of its body along the route, none while it goes straight or its own light is red */
  sweep(T) {
    const l = T.line, dir = T.dir, L = dim(l).L / 2, at = u => { const s = clamp(T.s + dir * u, 0, l.len), p = l.pos(s, dir * l.off(s)), t = l.tan(s); return { x: p.x, z: p.z, y: l.y(s), a: Math.atan2(t.x * dir, t.z * dir) }; };
    const o = []; let bend = 0;
    for (let u = 0; u <= L + 20; u += 2) { const q = at(u); if (o.length) bend = Math.max(bend, Math.abs(angDiff(o[0].a, q.a))); o.push(q); }
    return bend > .4 && StreetLights.room(T) === Infinity ? o : null;
  },
  inside(o, x, z, y) { for (const q of o) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) < 3.5 && Math.abs(dz) < 3.5 && Math.abs(y - q.y) < 2.4 && Math.abs(dx * Math.cos(q.a) - dz * Math.sin(q.a)) < 2.45 && Math.abs(dx * Math.sin(q.a) + dz * Math.cos(q.a)) < 1.6) return q; } return null; },
  /* any part of the car, moved k along its own heading, in the way of a bus that comes from another direction */
  touches(o, c, fx, fz, k) { const L = 2 + c.L6; for (const t of [L, 0, -L]) { const q = this.inside(o, c.x + fx * (k + t), c.z + fz * (k + t), c.y || 0); if (q) return q; } return null; },
  /* called for each car every tick: the speed it may still have */
  give(c, go, an) {
    if (!this.turning?.length || c.back > 0 || c.heldBy || c.hold) return go;
    const fx = Math.sin(an), fz = Math.cos(an);
    for (const T of this.turning) {
      const p = T.car.root.position;
      if (!T.sweeps || T.held > 25 || Math.cos(T.car.root.rotation.y + Math.PI - an) > .7 /* in the same queue as the bus */ || Math.abs(p.x - c.x) > 34 || Math.abs(p.z - c.z) > 34) continue;
      const o = T.sweeps, now = this.touches(o, c, fx, fz, 0);
      if (now) {
        if (Math.cos(now.a - an) > .7) continue; // going the same way, ahead of the bus
        let out = 0; for (let k = 1.5; k < 9 && !out; k += 1.5) if (!this.touches(o, c, fx, fz, k)) out = k;
        if (out && !c.atRed && (c.v > .5 || c.box)) continue; // nearly through: carry on
        c.gave = U.time.value + 6; this.backUp(c, an, 6); return Math.min(go, 0);
      }
      if (c.box && !(c.gave > U.time.value) /* having backed out of the way, it doesn't drive straight back in */) continue;
      const far = 1.5 + c.v * c.v / 8 + c.v * .3;
      for (let k = .75; k <= far + 1; k += .75) { const q = this.touches(o, c, fx, fz, k); if (q) { if (Math.cos(q.a - an) < .7) go = Math.min(go, RightOfWay.brake(Math.max(0, k - 1.5))); break; } }
    }
    return go;
  },
  /* a car can only back up if the ones behind it do */
  backUp(c, an, n, t = .35) {
    c.back = Math.max(c.back || 0, t); if (n <= 0) return;
    const fx = Math.sin(an), fz = Math.cos(an);
    Around.visit(c.x - fx * 5, c.z - fz * 5, 5, o => {
      if (o === c || o.back > 0 || o.heldBy || o.hold || Math.abs(o.y - c.y) > 2) return;
      const dx = c.x - o.x, dz = c.z - o.z, u = dx * fx + dz * fz;
      if (u > 0 && u < 6.5 + c.L6 + o.L6 && Math.abs(dx * fz - dz * fx) < 1.6 && Math.cos((o.a || 0) - an) > .7) this.backUp(o, an, n - 1, t);
    });
  },

  /* ---------- making way ---------- */
  /* the ground the bus needs for its next few metres, bends included */
  path(T) {
    const l = T.line, dir = T.dir, o = [];
    for (let u = 0; u <= dim(l).L / 2 + 7; u += 2) { const s = clamp(T.s + dir * u, 0, l.len), p = l.pos(s, dir * l.off(s)), t = l.tan(s); o.push({ x: p.x, z: p.z, y: l.y(s), a: Math.atan2(t.x * dir, t.z * dir) }); }
    return o;
  },
  /* can this car roll k along its own heading without touching anything? */
  room(c, an, k) { const f = Math.sin(an), g = Math.cos(an), d = Math.sign(k); for (let u = .5; u <= Math.abs(k) + .1; u += .75) if (trafficBodyBlocked(c, c.x + f * u * d, c.z + g * u * d, an, c.y || 0, true, c)) return false; return true; },
  /* The shortest way out of the bus's path: forward (above 0), back (below 0), or 0 when both are shut. */
  out(o, c, T) {
    const an = c.a || 0, f = Math.sin(an), g = Math.cos(an), ahead = !c.atRed && (c.box || !(c.line < 9)) /* not over a line on red, nor into a crossing it wasn't in */; c.way = T;
    let on = ahead, off = true, k = 1; this.asking = 1;
    for (; k <= 11 && (on || off); k++) {
      on = on && this.room(c, an, k); if (on && !this.touches(o, c, f, g, k)) break;
      off = off && this.room(c, an, -k); if (off && !this.touches(o, c, f, g, -k)) { k = -k; break; }
    }
    this.asking = 0; return on || off ? k > 11 ? 0 : k : 0;
  },
  /* Twice a second a bus that can't go on asks whoever holds it up. A car that stands across its path or against its side rolls
     forward or back, whichever clears the way sooner. A queue in front moves up from its head. Nobody is asked to run a red light. */
  makeWay(T, dt) {
    if (T.v > .3) { T.wait = 0; return; } T.wait = (T.wait || 0) + dt; if (T.wait < 1.5 || (T.ask = (T.ask || 0) - dt) > 0) return; T.ask = .5;
    const c = T.by?.car || T.front; if (!c || !c.r || c.heldBy || c.hold || StreetLights.room(T) < 1.5) return;
    const b = this.body(T), o = this.path(T), now = U.time.value, list = [c];
    Around.visit(b.x + b.fx * b.L, b.z + b.fz * b.L, 12, q => { if (q !== c && q.r && q.f > .3 && q.v < .5 && !q.heldBy && !q.hold && this.touches(o, q, Math.sin(q.a), Math.cos(q.a), 0)) list.push(q); });
    for (const q of list) {
      if (q.back > 0 || q.push > 0 || q.doom) continue; const an = q.a || 0, front = (q.x - b.x) * b.fx + (q.z - b.z) * b.fz > b.L;
      if (Math.cos(an - b.a) > .7 && front && !(q.blocked > .5)) { this.moveUp(q, an, 8); continue; }
      const k = this.out(o, q, T); q.gave = now + 6;
      if (k > 0) q.push = Math.min(4, k / 2.2 + .5); else if (k < 0) q.back = Math.min(4, -k / 2.2 + .5); else { this.moveUp(q, an, 6); this.backUp(q, an, 6, 1.5); }
      if (T.wait > 4 && now > (T.honk || 0)) { T.honk = now + 6; this.sound(q, 'honk'); }
    }
  },
  /* a queue moves up: right of way is theirs for a moment (right-of-way.js) */
  moveUp(c, an, n) {
    c.urge = U.time.value + 1; if (n <= 0) return; const fx = Math.sin(an), fz = Math.cos(an); let best = null, near = 12;
    Around.visit(c.x + fx * 6, c.z + fz * 6, 7, o => { if (o === c || !o.r || o.heldBy || o.hold || Math.abs(o.y - c.y) > 2 || Math.cos((o.a || 0) - an) < .7) return; const dx = o.x - c.x, dz = o.z - c.z, u = dx * fx + dz * fz; if (u > 0 && u < near && Math.abs(dx * fz - dz * fx) < 1.6) { near = u; best = o; } });
    if (best) this.moveUp(best, best.a || 0, n - 1);
  },
  /* A car against the side of the bus it makes way for may slide off it, as long as it gets further away. */
  parting(c, x, z, from) { const T = c.way; if (!T || !(c.push > 0 || c.back > 0 || this.asking)) return false; const p = T.car.root.position; return Math.hypot(x - p.x, z - p.z) > Math.hypot(from.x - p.x, from.z - p.z) + 1e-4; },

  /* ---------- lasers ---------- */
  /* The car that holds a bus up. A queue at the bus's own red light is not one: that clears by itself. */
  blocker(T) {
    const c = T.by?.car || T.front; if (!c || !c.r || c.heldBy || c.hold) return null;
    const b = this.body(T); if (Math.hypot(c.x - b.x, c.z - b.z) > b.L + 9) return null;
    if (Math.cos((c.a || 0) - b.a) > .5) { const J = c.nx?.n.J; if (c.atRed || J && StreetLights.state(c.a, U.time.value, J) === 2) return null; }
    return c;
  },
  /* A ticker: every moment a car keeps the bus standing counts, and neither a metre forward nor another car in front sets it back.
     After a minute whoever is in the way right now goes, and it starts again. */
  patience(T, dt) {
    const p = T.car.root.position, m = T.mark, still = !m || Math.hypot(p.x - m.x, p.z - m.z) < .4 * dt; T.mark = { x: p.x, z: p.z }; if (!still) return;
    const c = this.blocker(T); if (!c || c.doom) return; if (c !== T.who) { T.who = c; T.same = 0; }
    T.same += dt; T.stuck = (T.stuck || 0) + dt; if (T.stuck < this.WAIT || T.same < 2) /* nobody goes for pulling up this very second */ return;
    T.stuck = 0; this.fire(T, c);
  },
  /* two lamps on the outside of the bus, on the front corners of the roof, pointed at the road */
  pods(T) {
    if (T.pods) return T.pods; const g = new GB(), L = dim(T.line).L / 2, y = 2.62;
    for (const s of [-1, 1]) { g.box(s * .85, y - .1, -L + .35, .16, .22, .3, '#22262b'); g.cyl(s * .85, y - .06, -L + .2, .15, .22, '#3a4148'); g.sph(s * .85, y + .06, -L - .04, .12, '#ff2a1a', { glow: 7 }); }
    T.car.root.add(g.mesh(MAT.vc, false)); return T.pods = [-1, 1].map(s => V3(s * .85, y + .06, -L - .1));
  },
  fire(T, c, quick) {
    c.doom = 1; const pods = this.pods(T), mt = new T3.MeshBasicMaterial({ color: new T3.Color(5, .35, .2), transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false, toneMapped: false }); mt.userData.own = true;
    const beams = pods.map(() => { const m = new T3.Mesh(new T3.CylinderGeometry(1, 1, 1, 8, 1, true), mt); m.renderOrder = 27; m.frustumCulled = false; m.visible = false; W.group.add(m); return m; });
    this.shots.push({ T, c, pods, beams, t: 0, end: quick ? .45 : 1.1 }); this.sound(c, 'zap'); if (typeof RoomWorld !== 'undefined') RoomWorld.beam(T, pods, c); if (!quick) this.sound(c, 'honk');
  },
  sound(o, k) { if (Math.hypot(o.x - EYE.p.x, o.z - EYE.p.z) < 90) Snd.play(k); },
  aim(S) {
    const { T, c } = S, to = c.m ? V3(c.m.position.x, c.m.position.y + .7, c.m.position.z) : V3(c.x, (c.y || 0) + .8, c.z), up = V3(0, 1, 0);
    S.pods.forEach((p, i) => { const from = T.car.root.localToWorld(p.clone()), d = to.clone().sub(from), n = d.length(), m = S.beams[i], w = .03 + .05 * clamp(S.t / S.end) + Math.random() * .015; m.position.copy(from).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(up, d.normalize()); m.scale.set(w, n, w); m.visible = true; });
    if (Math.random() < .6) FX8.emit(2, to, { c: '#ff7a3a', sp: 3, life: .35, s: .12, g: 6 });
  },
  shoot(dt) {
    for (const S of this.shots) {
      S.t += dt; const c = S.c, live = c.m ? c.m.parent : c.r;
      if (!live || !S.T.grp.parent) S.dead = 1; else { this.aim(S); if (S.t >= S.end) { S.dead = 1; this.blast(c, S.T); } }
      if (S.dead) { c.doom = 0; for (const m of S.beams) disposeTree(m); }
    }
    this.shots = this.shots.filter(S => !S.dead);
  },
  /* The car goes up and is thrown clear. Only the car: no buildings, no wanted level, and the player isn't charged for it. */
  blast(c, T) {
    const M = c.m, x = M ? M.position.x : c.x, y = M ? M.position.y : c.y || 0, z = M ? M.position.z : c.z, a = M ? M.rotation.y + Math.PI : c.a, id = M ? c.id : K2M[c.k];
    if (M) { const e = Takeovers.active; if (e?.cars) e.cars = e.cars.filter(q => q !== c); if (typeof Contact !== 'undefined') Contact.runners.delete(c); disposeTree(M); }
    else if (c.remoteTraffic) { RoomTraffic.action(c, 0, 300); return; } // whoever runs this street blows it up
    else { c.r = null; c.x = 1e6; c.f = 0; c.hid = 0; c.fuse = c.dead = c.flat = 0; c.hp = c.drv = undefined; c.back = c.ghost = 0; for (const m of Cars.k[c.k]) { m.setMatrixAt(c.j, NOCAR); m.instanceMatrix.needsUpdate = true; } }
    if (typeof RoomWorld !== 'undefined') RoomWorld.burnt(id, x, y, z, a);
    const d = Math.hypot(x - EYE.p.x, z - EYE.p.z); if (d > 170) return; Snd.play('boom'); Game.shake(clamp(.7 - d / 60, 0, .6));
    if (!outside()) { FX8.boom(V3(x, y + .7, z), 1.2); return; } // on board: the loose pieces only move out on the street
    Boom.show(x, y + .6, z, 4.6); Boom.mark(x, groundY(x, z, y + 1), z, 4.5); Folk.panic(x, z);
    const w = Impact.wreck(MOTORS[id] || MOTORS.commuter, x, y, z, a, 0);
    if (w && T) { const b = this.body(T), side = (x - b.x) * b.fz - (z - b.z) * b.fx > 0 ? 1 : -1; w.vx = b.fz * side * 11 + b.fx * 2; w.vz = -b.fx * side * 11 + b.fz * 2; w.vy = 11; w.wx = rnd(-6, 6); w.wz = rnd(-6, 6); }
    /* it lies there for half a minute, and then it is gone in a puff of smoke */
    if (w) { const tick = w.tick; w.tick = (q, ...a) => { tick?.(q, ...a); if (q.t > this.GONE) { FX8.emit(26, V3(q.x, q.y + .5, q.z), { k: 1, c: '#8d8a86', sp: 2.6, life: 1.1, s: .9, g: -.6, r: 1.2 }); Phys.gone(q); } }; }
  },

  /* ---------- people on the road ---------- */
  under(b, x, z, y, pad = .25) { const dx = x - b.x, dz = z - b.z; return Math.abs(y - b.y) < 1.9 && Math.abs(dx * b.fz - dz * b.fx) < 1.36 + pad && Math.abs(dx * b.fx + dz * b.fz) < b.L + pad + .1; },
  run(T, v) {
    if (v < 1.2) return; const b = this.body(T), D = V3(b.fx, .28, b.fz);
    for (const p of Around.crossing) {
      if (!p.r || p.rag || p.remote || !this.under(b, p.x, p.z, p.y)) continue;
      this.sound(p, 'hit'); Impact.hit(p.x, p.y, p.z, 'chest', v * 8, D);
      Folk.fall(p, D, clamp(v, 3, 12), v > 3.5 ? 1 : 0, undefined, true);
    }
  },

  /* ---------- a bus through the takeover ---------- */
  /* Points along the streets away from a crossing, straight on wherever the road has a next piece. */
  trail(r, s, d, max) {
    const o = []; let left = max;
    for (let n = 0; n < 8 && left > 0; n++) {
      const off = r.car ? 1.3 : Math.min(1.6, r.w * .36), room = d > 0 ? r.len - s : s;
      for (let u = 0; u < room && left > 0; u += 2, left -= 2) { const t = s + d * u, p = r.pos(t); o.push({ x: p.x, z: p.z, y: r.hs(t), a: r.ang(t) + (d < 0 ? Math.PI : 0), off }); }
      const e = d > 0 ? r.len : 0, p = r.pos(e), a = r.ang(e) + (d < 0 ? Math.PI : 0), h = r.hs(e); let best = null, bend = .6;
      Knit.near(-1, p.x, p.z, 5, (q, far, t) => { if (q === r || !this.wide(q) || far > 3.5 || Math.abs(q.hs(t) - h) > 1) return; for (const k of [1, -1]) { if ((k > 0 ? q.len - t : t) < 8) continue; const w = Math.abs(angDiff(a, q.ang(t) + (k < 0 ? Math.PI : 0))); if (w < bend) { bend = w; best = [q, t, k]; } } });
      if (!best) break; [r, s, d] = best;
    }
    return o;
  },
  wide: r => r && !r.gone && !r.ramp && !r.bfb && !r.xt && r.c >= 1 && r.w >= 3,
  /* the ways straight through a crossing that nothing solid stands in, longest first */
  ways(e) {
    const arms = [], out = [];
    Knit.near(-1, e.x, e.z, 6, (r, far, s) => { if (this.wide(r) && far < 4) for (const d of [1, -1]) if ((d > 0 ? r.len - s : s) > 10) { const t = this.trail(r, s, d, 90); if (t.length > 14) arms.push(t); } });
    const lane = (p, q, k) => ({ x: p.x - Math.cos(q) * k, y: p.y, z: p.z + Math.sin(q) * k });
    for (const A of arms) for (const B of arms) {
      if (A === B || Math.cos(A[4].a - B[4].a) > -.75) continue;
      const mid = [...A.slice(1).reverse().map(p => ({ ...p, a: p.a + Math.PI })), ...B];
      for (const k of [1, .5, 0]) {
        const path = mid.map(p => lane(p, p.a, p.off * k)), at = A.length - 1; let lo = 0, hi = path.length - 1;
        const shut = p => !!collide({ x: p.x, z: p.z, y: p.y + .85 }, 1.25) || isWater(p.x, p.z);
        for (let i = at; i >= 0; i--) if (shut(path[i])) { lo = i + 1; break; }
        for (let i = at; i < path.length; i++) if (shut(path[i])) { hi = i - 1; break; }
        if (at - lo < 16 || hi - at < 12) continue;
        out.push({ path: path.slice(lo, hi + 1), n: hi - lo }); break;
      }
    }
    return out.sort((a, b) => b.n - a.n);
  },
  line(P) { let best = null, d = 1e9; for (const k in LN) { const l = LN[k]; if (l.kind !== 'bus' || !l.st) continue; for (const s of l.st) { const q = Math.abs(s.x - P.x) + Math.abs(s.z - P.z); if (q < d) { d = q; best = l; } } } return best; },
  put(R) {
    const at = u => { const i = clamp(u / 2, 0, R.path.length - 1.001), k = Math.floor(i), f = i - k, A = R.path[k], B = R.path[k + 1]; return V3(lerp(A.x, B.x, f), lerp(A.y, B.y, f), lerp(A.z, B.z, f)); };
    const f = at(R.s + 4), b = at(R.s - 4), o = R.T.car.root; f.y = groundY(f.x, f.z, f.y + .6); b.y = groundY(b.x, b.z, b.y + .6);
    o.position.copy(f).add(b).multiplyScalar(.5); o.position.y += dim(R.T.line).fl; f.sub(b); o.rotation.set(Math.atan2(f.y, Math.hypot(f.x, f.z)), Math.atan2(-f.x, -f.z), 0, 'YXZ');
  },
  send(e) {
    e.ways ||= this.ways(e); const l = this.line(e); if (!e.ways.length || !l) return false;
    const w = e.ways[(e.sent || 0) % e.ways.length], T = makeTrain(l, 1, true); T.side = 1; fillRiders(T, 4); ledText(T.car.parts, 'NOT STOPPING'); setDoors(T, 0); this.pods(T);
    const R = { T, path: w.path, s: 6.5, v: 9, e, end: (w.path.length - 1) * 2 - 6.5, zaps: 0 }; T.v = 9; this.put(R); this.runs.push(R);
    if (!e.sent) UI.toast('The buses are done waiting', 'Get off the street!', 4); e.sent = (e.sent || 0) + 1; this.sound(e, 'honk'); return true;
  },
  /* from Takeovers.update while one is on */
  takeover(e, dt) {
    if (e.live < this.TAKEOVER || (e.next = (e.next || 0) - dt) > 0) return;
    if (this.runs.some(R => R.e === e)) { e.next = 1; return; }
    e.next = this.send(e) ? rnd(7, 12) : 1e9;
  },
  drive(R, dt) {
    const T = R.T, b = this.body(T), P = Game.P; let go = 13;
    const ahead = (x, z, w) => { const dx = x - b.x, dz = z - b.z, u = dx * b.fx + dz * b.fz - b.L; return u > -2 * b.L && u < 26 && Math.abs(dx * b.fz - dz * b.fx) < w ? u : 99; };
    for (const c of [...Cars.a, ...(R.e.cars || [])]) {
      if (c.m ? !c.m.parent : !c.r || c.f < .3 || c.ghost > 0) continue;
      const x = c.m ? c.m.position.x : c.x, z = c.m ? c.m.position.z : c.z, u = ahead(x, z, 2.4); if (u > 25 || !c.m && Math.abs((c.y || 0) - b.y) > 2.4) continue;
      if (!c.m && Math.cos(c.a - b.a) < -.6 && c.v > 1 && ahead(x, z, 1.9) > 25) continue; // passing in the other lane
      if (u < 20 && !c.doom) { if (R.zaps++ < 7 || c.m) this.fire(T, c, 1); else if (!c.m) c.ghost = 6; }
      if (!(c.ghost > 0)) go = Math.min(go, Math.sqrt(Math.max(0, 9 * (u - 3.4))));
    }
    if (Game.mode === 'street' && !Under()) {
      const v = Game.veh; R.ow = (R.ow || 0) - dt;
      if (this.under(b, P.x, P.z, P.y, v ? 1.2 : .35) && R.v > 3 && R.ow <= 0) {
        R.ow = 1.4; const side = (P.x - b.x) * b.fz - (P.z - b.z) * b.fx > 0 ? 1 : -1, X = b.fz * side, Z = -b.fx * side;
        Snd.play('hit'); Game.shake(.5);
        if (v) { Boom.mine(v, 30); if (v.rd) { v.rd.vx += X * 8 + b.fx * 5; v.rd.vz += Z * 8 + b.fz * 5; } }
        else { P.kx += X * 12 + b.fx * 5; P.kz += Z * 12 + b.fz * 5; Game.hurt(45, 1); }
      }
    }
    R.v = go < R.v ? Math.max(go, R.v - 11 * dt) : Math.min(go, R.v + 4 * dt); T.v = R.v; R.s += R.v * dt; if (R.v < .3) R.stop = (R.stop || 0) + dt; this.put(R); ledTick(T.car.parts, dt);
    this.run(T, R.v); this.crowd(R.e, T, R.v);
    const p = T.car.root.position, d = Math.hypot(p.x - EYE.p.x, p.z - EYE.p.z);
    if (R.s >= R.end || R.stop > 25 || d > 260) { this.shots.forEach(S => { if (S.T === T) S.t = 1e9; }); Game.kill(T); R.dead = 1; }
  },
  /* the ring of spectators: whoever stands where the bus goes */
  crowd(e, T, v) {
    if (!e.crowd || e.fled || v < 1.2 || Takeovers.active !== e) return; const b = this.body(T), D = V3(b.fx, .32, b.fz);
    for (const c of e.crowd) for (let i = c.people.length - 1; i >= 0; i--) {
      const p = c.people[i]; if (!this.under(b, p.x, p.z, p.y)) continue; c.people.splice(i, 1); e.killed = (e.killed || 0) + 1;
      this.sound(p, 'hit'); Impact.hit(p.x, p.y, p.z, 'chest', v * 8, D); Folk.body(c.look, 'tk' + c.key, p.x, p.y, p.z, Math.atan2(e.x - p.x, e.z - p.z), D, v * .95, { up: v * .3 });
    }
    if (e.killed) this.scatter(e);
  },
  /* the first one hit is the end of the takeover: everybody else runs for it, screaming */
  scatter(e) {
    if (e.guest) { for (const c of e.crowd) c.people.length = 0; e.fled = 1; e.left = Math.min(e.left, 7); return; }
    e.fled = 1; e.next = 1e9; if (typeof RoomWorld !== 'undefined') RoomWorld.now(); this.disperse(e, true); for (const c of e.crowd) c.people.length = 0;
    e.left = Math.min(e.left, 7);
  },

  /* ---------- screams ---------- */
  CRY: ['AAAAAAH!', 'AAAHHH!', 'RUN!', 'OH MY GOD!', 'HELP!', 'IT’S NOT STOPPING!', 'NOOOO!', 'THE BUS! THE BUS!', 'MOVE! MOVE!', 'YOOOO!', 'EEEEEK!', 'MOMMY!'],
  said: [], LOUD: 10, NEAR: 26,
  /* how plainly a scream shows from this far: full up close, nothing from down the street */
  heard(d) { return clamp((this.NEAR - d) / 8); },
  /* A line of text that stays over somebody's head while they run, for those close by only. */
  scream(dt) {
    const E = EYE.p, spot = p => V3(p.x, p.y + 2.15 * (p.sc || 1), p.z).project(W.cam);
    for (const p of Peds.a) {
      if (!(p.flee > 0) || !p.r || p.rag || (p.hush = (p.hush || 0) - dt) > 0 || this.said.length >= this.LOUD) continue;
      if (Math.hypot(p.x - E.x, p.z - E.z) > this.NEAR - 2 || !inView(p.x, p.z)) { p.hush = .2; continue; }
      /* not across what somebody else is screaming */
      const at = spot(p); if (this.said.some(s => s.v && Math.abs(s.v.x - at.x) < .3 && Math.abs(s.v.y - at.y) < .08)) { p.hush = .2; continue; }
      const el = document.createElement('div'); el.className = 'scream'; el.textContent = pick(p.fear?.cries || (!p.fear ? this.CRY : p.fear.gun ? Panic.SHOT : Panic.CRY)); $('pops').append(el);
      const t = rnd(1.1, 1.9); p.hush = t + rnd(.3, 1.6); this.said.push({ p, id: p.spawnId, el, t, v: at });
    }
    for (const s of this.said) {
      const p = s.p, d = Math.hypot(p.x - E.x, p.z - E.z), far = this.heard(d); s.t -= dt;
      if (s.t <= 0 || !far || !p.r || p.rag || p.spawnId !== s.id) { s.el.remove(); s.dead = 1; continue; }
      const v = s.v = spot(p), on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      s.el.style.cssText = on ? `left:${(v.x * .5 + .5) * 100}%;top:${(.5 - v.y * .5) * 100}%;font-size:${clamp(260 / Math.max(d, 1), 11, 26)}px;opacity:${clamp(s.t * 4) * clamp(p.f) * far}` : 'display:none';
    }
    this.said = this.said.filter(s => !s.dead);
  },

  /* ---------- the crowd goes home ---------- */
  /* Shortest way over the street crossings from here to near the goal: the road to start on and each corner to turn at. */
  route(e, goal) {
    const open = [], seen = new Set(), far = p => Math.hypot(p.x - goal.x, p.z - goal.z); let best = null;
    const arms = (x, z, y, skip, f) => Knit.near(-1, x, z, 5, (r, q, s) => { if (r !== skip && q < 3.5 && r.c && !r.gone && !r.ramp && !r.bfb && !r.xt && Math.abs(r.hs(s) - y) < 1.2) for (const d of [1, -1]) if ((d > 0 ? r.len - s : s) > r.w + 9) f(r, s, d); });
    const add = (r, s, d, g, turns) => { const k = r.i + ':' + Math.round(s / 6) + ':' + d; if (!seen.has(k)) { seen.add(k); open.push({ r, s, d, g, turns, f: g + far(r.pos(s)) }); } };
    arms(e.x, e.z, e.y ?? terr(e.x, e.z), null, (r, s, d) => add(r, s, d, 0, [{ r, s, d }]));
    for (let n = 0; n < 40 && open.length; n++) {
      open.sort((a, b) => b.f - a.f); const q = open.pop(), h = q.r.pos(q.s), left = far(h);
      if (!best || left < best.left) best = { left, turns: q.turns }; if (left < 14) break;
      const c = Junctions.next(q.r, q.s + q.d * (q.r.w + 4), q.d), t = c ? clamp((c.a + c.b) / 2, 0, q.r.len) : q.d > 0 ? q.r.len : 0, p = q.r.pos(t), g = q.g + Math.abs(t - q.s);
      if (Math.abs(t - q.s) < 3) continue;
      if (c && (q.d > 0 ? q.r.len - t : t) > 12) add(q.r, t, q.d, g, q.turns);
      arms(p.x, p.z, q.r.hs(t), q.r, (r, s, d) => add(r, s, d, g + 4, [...q.turns, { r, s, d, at: t }]));
    }
    return best && best.turns;
  },
  /* the pavement just past a corner, on the side that is nearest */
  corner(p, w, more) {
    let best = null, least = 24;
    for (const sd of [1, -1]) for (const o of [1, .5, 1.6]) for (const k of more) {
      const s = w.s + w.d * k, q = s > .8 && s < w.r.len - .8 && w.r.pos(s, sd * (w.r.w + o)); if (!q || solidAt(q.x, q.z, .33) || isWater(q.x, q.z)) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z); if (d >= least) continue; let ok = 1; for (let u = .8; u < d && ok; u += .8) if (solidAt(p.x + (q.x - p.x) * u / d, p.z + (q.z - p.z) * u / d, .28)) ok = 0;
      if (ok) { least = d; best = { r: w.r, s, sd, o, d: w.d }; }
    }
    return best;
  },
  /* from updatePeds: at the corner where their route turns, they turn */
  follow(p) {
    const w = p.way[0]; if (p.joining || p.cross || (w.at - p.s) * p.d > w.r.w + 1.4) return;
    const c = p.r === w.from && this.corner(p, w, [w.near + 1.2, w.near + 3.5]); p.way.shift(); if (!p.way.length) p.way = null;
    if (c) Object.assign(p, c, { joining: true }); else p.way = null;
  },
  disperse(e, scared) {
    if (!e.crowd || e.guest || typeof Net !== 'undefined' && Net.guest) return 0; const free = new Map(), routes = []; let n = 0;
    /* places to be, all round the crossing */
    for (let k = 0; k < 14; k++) { const a = (k + Math.random()) / 14 * TAU, d = rnd(45, 85), t = this.route(e, { x: e.x + Math.sin(a) * d, z: e.z + Math.cos(a) * d }); if (t) routes.push(t); }
    for (const p of Peds.a) if (!p.r && !p.rag) { if (!free.has(p.v)) free.set(p.v, []); free.get(p.v).push(p); }
    for (const c of e.crowd) for (const q of c.people) {
      let p = free.get(c.v)?.pop(); if (!p) for (const a of free.values()) if (a.length) { p = a.pop(); break; } if (!p) return n;
      let to = null, turns = null;
      for (let k = 0; k < 6 && !to && routes.length; k++) { turns = pick(routes); to = this.corner(q, turns[0], [7, 10, 13, 17, 21]); }
      if (!to) { free.get(p.v).push(p); continue; }
      const way = turns.slice(1).map((t, i) => ({ ...t, from: turns[i].r, near: turns[i].r.w }));
      Object.assign(p, { spawnId: (p.spawnId || 0) + 1, hp: undefined, cross: null, go: 0, bl: 0, trip: null, alighted: false, ...to, joining: true, way: way.length ? way : null, sp: rnd(1.2, 1.8), st: 0, fl: 0, x: q.x, z: q.z, y: q.y, f: 1, out: 0, a: Math.atan2(e.x - q.x, e.z - q.z), ck: 0, xg: 1, age: 0, stay: 1 }, scared ? { flee: 60, run: rnd(4.2, 5.6), hush: rnd(0, .5), fl: 1, sp: rnd(1.4, 1.8) } : {}); n++;
    }
    return n;
  },

  update(dt) {
    if (!(dt > 0)) return; dt = Math.min(dt, .12);
    const list = this.driven(); this.turning = [];
    for (const T of list) {
      if ((T.look = (T.look || 0) - dt) < 0) { T.look = .3; T.sweeps = this.sweep(T); } if (T.sweeps) this.turning.push(T);
      this.run(T, T.v); this.makeWay(T, dt); this.patience(T, dt); if (typeof FedUp !== 'undefined') FedUp.bus(T, dt);
    }
    for (const R of this.runs) if (!R.dead) this.drive(R, dt); this.runs = this.runs.filter(R => !R.dead); this.shoot(dt); this.scream(dt);
  },
  clear() { for (const R of this.runs) Game.kill(R.T); for (const S of this.shots) { S.c.doom = 0; for (const m of S.beams) disposeTree(m); } for (const s of this.said) s.el.remove(); this.runs = []; this.shots = []; this.said = []; this.turning = []; }
};
{
  /* after the cars, people and buses of this frame have moved */
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (this.mode === 'street' || this.mode === 'train') { if (!UI.open || this.mode === 'train') { try { BusForce.update(dt); } catch (err) { console.error(err); BusForce.clear(); } } } else if (BusForce.runs.length || BusForce.shots.length || BusForce.said.length) BusForce.clear(); };
  const build = Around.build; Around.build = function () { build.call(this); for (const R of BusForce.runs) this.buses.push(R.T); };
}
