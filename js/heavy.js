/* heavy.js: what comes at four and five stars. Chopper: from four stars two police helicopters with four officers each, three with rifles in one door and a marksman in the other,
   and one more every MORE seconds. Tank: at five stars two tanks (Tank.MOST), one behind the other, that shell whatever is in the way and drive over cars. Their looks are in tank-model.js. All of it follows Heat.n and goes when it drops.
   Solo play only. Dev mode, World tab, has a button for each. Run node --test raw/rig/heavy.test.cjs. */
'use strict';
const Heavy = {
  ok: () => Game.mode === 'street' && !Under() && !Net.id && !Combat.on && !Final.on && sb().cops,
  /* how high something solid reaches at a spot, r around it: roofs, bridges, the ground */
  roof(x, z, r = 0) { const o = solidAt(x, z, r), g = Math.max(terr(x, z), groundY(x, z, 60)); return o && o.tag !== 'prop' && o.tag !== 'car' ? Math.max(g, terr(x, z) + (o.tag === 'tower' ? 170 : Wreck.top(o))) : g; },
  /* a clear line from a to b, over roofs as well as round corners. Cars and poles hide nobody. */
  clear(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz), n = Math.ceil(L / 1.6); for (let i = 1; i < n; i++) { const u = i / n, x = a.x + dx * u, y = a.y + dy * u, z = a.z + dz * u; if (y < this.roof(x, z, -.1) - .2 && y < groundY(x, z, Math.max(y, b.y)) + (this.solid(x, z, y) ? 1e3 : 0)) return false; const top = groundY(x, z, a.y); if (top > y && top > b.y + 1.5 && groundY(x, z, y) < top - 1) return false; } return true; },
  solid(x, z, y) { const o = solidAt(x, z, -.1); return !!o && o.tag !== 'prop' && o.tag !== 'car' && o.tag !== 'share' && y < terr(x, z) + (o.tag === 'tower' ? 170 : Wreck.top(o)); },
  eye: () => ({ x: Game.P.x, y: Game.P.y + (Game.veh ? .9 : 1.2), z: Game.P.z }),
  smoke(x, y, z, n = 1) { FX8.emit(n, V3(x, y, z), { k: 1, c: '#3c3834', sp: .8, life: 2.2, s: .8, g: -1.2 }); }
};

const Chopper = {
  a: [], t: 0, FIRST: 2, MORE: 40, MOST: 6, HP: 320, SEE: 75, SPEED: 32, /* what one round of the marksman and of a rifle does */ SNIPER: 68, RIFLE: 14, age: 0,
  want() { return Heat.n >= 4 && Heavy.ok() ? Math.min(this.MOST, this.FIRST + Math.floor(this.age / this.MORE)) : 0; },
  /* nose towards +z. The rifles are on its right hand (local -x), the marksman on the other side. */
  mesh() {
    const G = new T3.Group(), g = new GB(), n = '#14213c', w = '#e8ecf2', d = '#15181d', gl = '#5f7f96';
    g.box(0, .95, .1, 1.9, 1.5, 3.2, n); g.sph(0, .95, 1.75, .98, n, { sz: 1.1 }); g.sph(0, 1.12, 1.95, .86, gl, { sz: 1.05 }); g.box(0, 1.76, -.1, 1.5, .28, 2.6, w); g.box(0, .42, .1, 1.94, .14, 3.24, w);
    g.rod(V3(0, 1.2, -1.4), V3(0, 1.55, -5.4), .24, n); g.box(0, 2.05, -5.5, .12, 1.3, .7, w); g.box(0, 1.5, -5.1, 1.7, .08, .5, w); g.cyl(0, 1.85, 0, .13, .55, d);
    for (const s of [-1, 1]) { g.box(s * .955, 1, -.1, .03, 1.15, 2.7, d); g.rod(V3(s * 1.1, -.25, -1.5), V3(s * 1.1, -.25, 1.8), .06, d); for (const z of [-.8, 1]) g.rod(V3(s * .8, .3, z), V3(s * 1.1, -.25, z), .045, d); g.box(s * 1.1, .24, -.1, .5, .07, 2.7, d); }
    const L = [['#ff3040', -.5], ['#3a7bff', .5]].map(([c, x]) => { const q = new GB(); q.box(x, .1, .6, .3, .1, .2, c, { glow: 5 }); return q.mesh(MAT.vc, false); });
    const r = new GB(); for (const a of [0, Math.PI / 2]) r.box(0, 0, 0, a ? .26 : 9.4, .03, a ? 9.4 : .26, '#1b1e23'); const R = r.mesh(MAT.vc, false); R.position.y = 2.42; const q = new GB(); q.box(0, 0, 0, .04, 1.7, .14, '#1b1e23'); q.box(0, 0, 0, .04, .14, 1.7, '#1b1e23'); const T = q.mesh(MAT.vc, false); T.position.set(.2, 2.05, -5.55);
    G.add(g.mesh(), R, T, ...L); G.userData = { R, T, L }; G.traverse(o => { o.frustumCulled = false; }); return G;
  },
  spawn() {
    const P = Game.P, a = rnd(0, TAU), x = P.x + Math.sin(a) * 105, z = P.z + Math.cos(a) * 105, m = this.mesh(), h = { m, x, z, y: Math.max(Heavy.roof(x, z, 5), P.y) + 14, a: a + Math.PI, v: 0, hp: this.HP, i: this.a.length, st: 'in', t: 0, face: 0, crew: [], hb: this.parts() };
    for (let i = 0; i < 4; i++) { const far = i === 3, o = Law.mesh(5, undefined, far ? 'barrett' : 'm4'), s = far ? 1 : -1; o.position.set(s * 1.06, .28, far ? .1 : .95 - i * .95); o.rotation.y = s * Math.PI / 2; o.userData.walk(0, 1); m.add(o); h.crew.push({ m: o, s, far, hp: 80, cd: rnd(1, 2.5), i }); }
    W.city.add(m); this.a.push(h); this.place(h); if (this.a.length === 1) { Dispatch.shout('Air support is on the way.'); UI.toast('Helicopters', 'Riflemen on one side, a marksman on the other. Get under something.', 4); } return h;
  },
  parts() { const L = [['cabin', 0, .95, .5, .95, .8, 2.2, 1], ['tail', 0, 1.4, -3.6, .25, .4, 1.9, .8]]; for (let i = 0; i < 3; i++) L.push(['crew' + i, -1.1, 1.15, .95 - i * .95, .3, .85, .3, 1]); L.push(['crew3', 1.1, 1.15, .1, .3, .85, .3, 1]); return L; },
  /* A place to hover: low over the street, with room for the rotor and a clear line to you, and not where another one is */
  spot(h) {
    const P = Heavy.eye(); let b = null, least = 1e9;
    for (let i = 0; i < 22; i++) { const a = rnd(0, TAU), r = rnd(11, 32); let x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; /* mostly over the middle of a street: that is where there is room between the houses */ const q = i % 3 && roadAt(x, z, 22); if (q) { const c = q.r.pos(q.s); x = c.x; z = c.z; } if (Math.hypot(x - P.x, z - P.z) < 9) continue; const top = Heavy.roof(x, z, 3.2), y = Math.max(top + 5, P.y + 9 + (h.i % 3) * 3); if (this.a.some(o => o !== h && o.goal && Math.hypot(o.goal.x - x, o.goal.z - z) < 13)) continue; const s = (y - P.y) + r * .3 + Math.hypot(x - h.x, z - h.z) * .15 + (y - P.y < 45 && Heavy.clear({ x, y: y + 1, z }, P) ? 0 : 60); if (s < least) { least = s; b = { x, y, z }; } }
    return b;
  },
  place(h) { h.m.position.set(h.x, h.y, h.z); h.m.rotation.set(h.pitch || 0, h.a, h.roll || 0, 'YXZ'); },
  fly(h, dt, P) {
    h.t += dt; if ((h.gt = (h.gt || 0) - dt) < 0 && (h.los || h.there || h.gt < -9) || h.goal && Math.hypot(h.goal.x - P.x, h.goal.z - P.z) > 38) { h.goal = this.spot(h) || h.goal; h.gt = h.los ? rnd(6, 9) : 2.2; h.there = false; }
    const g = h.goal || { x: P.x, y: P.y + 40, z: P.z }, dx = g.x - h.x, dz = g.z - h.z, d = Math.hypot(dx, dz), ux = dx / (d || 1), uz = dz / (d || 1); if (d < 4 && Math.abs(h.y - g.y) < 3) h.there = true;
    /* up over whatever stands in the way, down once it is there. It waits rather than fly into a wall. */
    let need = d < 7 ? g.y : Math.max(g.y, Heavy.roof(h.x, h.z, 3) + 4), wall = false; for (let u = 5; u < Math.min(d, 26); u += 5) { const r = Heavy.roof(h.x + ux * u, h.z + uz * u, 3) + 4; need = Math.max(need, r); if (u < 16 && h.y < r - 3) wall = true; }
    h.y += clamp((need - h.y) * 1.6, -24, 26) * dt; h.v = damp(h.v, wall ? 0 : Math.min(this.SPEED, d * .9), wall ? 7 : 1.8, dt); h.x += ux * h.v * dt; h.z += uz * h.v * dt; h.bob = (h.bob || h.i * 2) + dt; h.y += Math.sin(h.bob * 1.3) * .12 * dt;
    /* side on to you: the rifles most of the time, then round for the marksman */
    const to = Math.atan2(P.x - h.x, P.z - h.z); h.face = (h.face + dt) % 15; h.side = (h.face + h.i * 7) % 15 < 9.5 ? -1 : 1; const near = Math.hypot(P.x - h.x, P.z - h.z) < 48, want = near ? to - h.side * Math.PI / 2 : Math.atan2(ux, uz); h.a += clamp(angDiff(h.a, want), -1.5 * dt, 1.5 * dt); const fw = Math.cos(angDiff(h.a, Math.atan2(ux, uz))) * h.v; h.pitch = damp(h.pitch || 0, fw * .011, 3, dt); h.roll = damp(h.roll || 0, -Math.sin(angDiff(h.a, Math.atan2(ux, uz))) * h.v * .011, 3, dt);
  },
  /* where a crew member's muzzle is */
  muzzle(h, c) { const lx = c.s * 1.6, lz = c.far ? .1 : .95 - c.i * .95, s = Math.sin(h.a), k = Math.cos(h.a); return V3(h.x + lx * k + lz * s, h.y + 1.62, h.z - lx * s + lz * k); },
  shoot(h, dt, P) {
    const E = Heavy.eye(), d = Math.hypot(E.x - h.x, E.y - h.y, E.z - h.z), quiet = Talk.on || UI.open || Sand.dead > 0; if ((h.lt = (h.lt || 0) - dt) < 0) { h.lt = .18; h.los = d < this.SEE && Heavy.clear({ x: h.x, y: h.y + .6, z: h.z }, E); } h.seen = h.los ? (h.seen || 0) + dt : 0;
    for (const c of h.crew) {
      if (c.hp <= 0) continue; c.cd -= dt; const o = this.muzzle(h, c), dx = E.x - o.x, dz = E.z - o.z, off = Math.abs(angDiff(h.a + c.s * Math.PI / 2, Math.atan2(dx, dz))), on = h.los && !quiet && off < .8; c.m.rotation.y = c.s * Math.PI / 2 + clamp(angDiff(h.a + c.s * Math.PI / 2, Math.atan2(dx, dz)), -.8, .8) * (h.los ? 1 : 0); c.m.rotation.x = 0;
      if (c.far) { /* a red line for a second and a half, then one round */ if (!on) { c.aim = 0; this.beam(c); continue; } if (c.cd > 0) { this.beam(c); continue; } c.aim = (c.aim || 0) + dt; this.beam(c, o, E); if (c.aim < 1.5) continue; c.aim = 0; c.cd = rnd(3.5, 5); this.beam(c); Law.fire(o, 'barrett', .006 + d * .00012, this.SNIPER); continue; }
      if (!on || h.seen < 1.6 || c.cd > 0) continue; c.n = (c.n || 0) + 1; c.cd = c.n % 4 ? .16 : rnd(1.4, 2.6); Law.fire(o, 'm4', .045 + d * .001, this.RIFLE);
    }
  },
  beam(c, o, E) { if (!o) { if (c.l) c.l.visible = false; return; } if (!c.l) { c.l = new T3.Mesh(new T3.CylinderGeometry(.012, .012, 1, 5).rotateX(Math.PI / 2), new T3.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: .75, depthWrite: false, toneMapped: false })); c.l.frustumCulled = false; W.city.add(c.l); } const e = V3(E.x, E.y, E.z); c.l.visible = true; c.l.position.copy(o).lerp(e, .5); c.l.lookAt(e); c.l.scale.z = o.distanceTo(e); },
  crewHit(h, i, dmg, d) { const c = h.crew[i]; if (!c || c.hp <= 0) return; c.hp -= dmg; const o = this.muzzle(h, c); Impact.hit(o.x, o.y - 1.4, o.z, 'chest', dmg, d); if (c.hp > 0) return; this.beam(c); c.m.visible = false; h.hb = h.hb.filter(p => p[0] !== 'crew' + i); Folk.body(c.m.userData.w, 'c' + Math.random(), o.x, o.y - 1.4, o.z, h.a + c.s * Math.PI / 2, d, 4, { up: 1 }); },
  /* shot down: it spins, trails smoke and goes off where it lands */
  fall(h, dt) { h.vy = (h.vy || 0) - Phys.g * .55 * dt; h.y += h.vy * dt; h.a += (3 + h.t * .4) * dt; h.x += Math.sin(h.ha) * h.v * dt; h.z += Math.cos(h.ha) * h.v * dt; h.roll = damp(h.roll || 0, .5, 1, dt); if (Math.random() < dt * 30) Heavy.smoke(h.x, h.y + 1.6, h.z, 2); if (h.y > Heavy.roof(h.x, h.z) + .6) return true; const { x, y, z } = h; this.rm(h); Force.quietly(() => { Boom.at(x, y + .6, z, 7.5, 150, 0); for (let i = 0; i < 14; i++) Wreck.bit(x, y + 1, z, pick(['#14213c', '#e8ecf2', '#15181d']), rnd(.3, .7)); }); return false; },
  rm(h) { for (const c of h.crew) if (c.l) disposeTree(c.l); disposeTree(h.m); this.a.splice(this.a.indexOf(h), 1); },
  clear() { for (const h of [...this.a]) this.rm(h); this.age = 0; this.t = 0; },
  update(dt, P) {
    const n = this.want(); if (n) { this.age += dt; if ((this.t -= dt) <= 0 && this.a.filter(h => h.st === 'in').length < n) { this.spawn(); this.t = this.a.length < this.FIRST ? 1.5 : 6; } } else this.age = 0;
    let near = 1e9;
    for (const h of [...this.a]) {
      if (h.hp <= 0 && h.st !== 'down' || h.fuse > 0) { h.fuse = 0; h.st = 'down'; h.t = 0; h.ha = Math.atan2((h.goal?.x ?? P.x) - h.x, (h.goal?.z ?? P.z) - h.z); for (const c of h.crew) this.beam(c); UI.toast('Helicopter down', 'Watch where it lands.', 2.2); }
      if (h.st === 'down') { if (!this.fall(h, dt)) continue; } else if (!n) { h.st = 'out'; h.los = false; h.v = damp(h.v, 26, 1, dt); h.y += 9 * dt; h.x += Math.sin(h.a) * h.v * dt; h.z += Math.cos(h.a) * h.v * dt; for (const c of h.crew) this.beam(c); if (Math.hypot(h.x - P.x, h.z - P.z) > 190) { this.rm(h); continue; } } else { h.st = 'in'; this.fly(h, dt, P); this.shoot(h, dt, P); if (h.hp < this.HP * .45 && Math.random() < dt * 9) Heavy.smoke(h.x, h.y + 1.8, h.z); }
      const D = h.m.userData, b = U.time.value * 4 % 1 < .5; D.R.rotation.y += dt * 24; D.T.rotation.x += dt * 30; D.L[0].visible = b; D.L[1].visible = !b; this.place(h); near = Math.min(near, Math.hypot(h.x - P.x, h.y - P.y, h.z - P.z));
    }
    if (near < 130 && (this.st = (this.st || 0) - dt) < 0) { this.st = .105; Snd.nz(.09, 105, { v: .22 * (1 - near / 130), type: 'lowpass', to: 60 }); }
  }
};

const Tank = {
  /* all of them; e is the first */
  a: [], MOST: 2, get e() { return this.a[0] || null; }, t: 0, HP: 1400, SPEED: 6.5, LOAD: 4.5, NEAR: 14, SHELL: 42, HW: 1.75, HL: 3.4, shells: [],
  mesh: () => TankModel.make(),
  parts: () => [['hull', 0, 1, 0, 1.75, .75, 3.3, 1], ['turret', 0, 1.85, 0, 1.1, .45, 1.6, 1]],
  spawn(P) { const L = []; Heat.spawn(P, Dispatch.last || P, L); const c = L[0]; if (!c) return false; disposeTree(c.m); if (this.a.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 12)) return false; const m = this.mesh(), e = { m, x: c.x, y: c.y, z: c.z, a: c.a, ta: c.a, v: 0, hp: this.HP, load: 2, hb: this.parts() }; W.city.add(m); this.a.push(e); this.place(e); if (this.a.length > 1) { Dispatch.shout('Second tank coming in!'); UI.toast('A second tank', 'They cover each other. Keep a building in between.', 4); return true; } Dispatch.shout('They sent a tank. Everybody clear the street!'); UI.toast('Tank', 'Its shells blow up everything. Rockets and grenades hurt it, bullets hardly do. Another one is on its way.', 5); return true; },
  place(e) { e.m.position.set(e.x, e.y + (e.bump || 0), e.z); e.m.rotation.set(e.pitch || 0, e.a, 0, 'YXZ'); const D = e.m.userData; D.T.rotation.y = e.ta - e.a; if (!D.roll) return; /* the tracks go with the ground, and against each other in a turn */ const s = Math.sin(e.a), k = Math.cos(e.a), go = e.px === undefined ? 0 : (e.x - e.px) * s + (e.z - e.pz) * k, turn = e.pa === undefined ? 0 : angDiff(e.pa, e.a) * 1.45; e.px = e.x; e.pz = e.z; e.pa = e.a; D.roll(go + turn, go - turn); e.kick = Math.max(0, (e.kick || 0) - .03); D.B.position.z = -e.kick; const b = U.time.value * 4 % 1 < .5; D.L[0].visible = b; D.L[1].visible = !b; },
  /* a car under the tracks is flat, and doesn't go up like one that is hit */
  crush(e, dt) {
    const v = Math.abs(e.v), P = Game.P, flat = (id, x, y, z, a) => { const b = Impact.wreck(MOTORS[id] || MOTORS.commuter, x, y, z, a, 0); if (b?.m) b.m.scale.y = .42; e.lift = .7; if (Math.hypot(x - P.x, z - P.z) < 90) { Snd.play('hit'); Snd.nz(.5, 500, { v: .3, to: 90 }); } FX8.emit(10, V3(x, y + .6, z), { c: '#ffd27a', sp: 4, life: .5, s: .05, g: 9 }); }; if (v < .4) return;
    for (const c of Cars.a) if (c.r && c.f > .3 && !c.heldBy && Force.under(e, c, this.HW + .7, this.HL + 1)) { const { x, y, z, a, k } = c; c.r = null; c.x = 1e6; c.f = c.hid = c.fuse = c.dead = c.flat = 0; c.hp = undefined; c.bend = null; for (const m of Cars.k[k]) { m.setMatrixAt(c.j, NOCAR); m.instanceMatrix.needsUpdate = true; } flat(K2M[k], x, y || 0, z, a); }
    for (const L of [Heat.cops, Posse.cars]) for (const c of [...L]) if (Force.under(e, c, this.HW + .7, this.HL + 1)) { L.splice(L.indexOf(c), 1); disposeTree(c.m); flat('commuter', c.x, c.y, c.z, c.a); }
    const s = Math.sin(e.a), k = Math.cos(e.a), old = Boom.wreck; Boom.wreck = (id, x, y, z, a) => flat(id, x, y, z, a);
    try { for (const u of [-1.6, 0, 1.6]) for (const o of Wreck.near(e.x + s * (u + 1.6 * Math.sign(e.v)), e.z + k * (u + 1.6 * Math.sign(e.v)), this.HW)) if (o.tag === 'car' || o.tag === 'prop' && Math.max(o.w, o.d) < .6) Wreck.hurt(o, 9999, V3(o.x, e.y + .7, o.z), V3(s * v, 2, k * v)); } finally { Boom.wreck = old; }
    Force.run(e, Math.max(v, 8) , this.HW + .3, this.HL + .3); if (Game.veh && Force.under(e, P, this.HW + .9, this.HL + 1.8)) Boom.mine(Game.veh, 260 * dt);
  },
  drive(e, dt, P) {
    const goal = Dispatch.last || P, d = Math.hypot(P.x - e.x, P.z - e.z); if ((e.rt = (e.rt || 0) - dt) < 0) { e.rt = .6; const g = d < 26 && e.los ? { x: P.x, z: P.z } : Heat.route(e, goal); e.goal = { x: g.x, z: g.z }; }
    const want = Math.atan2(e.goal.x - e.x, e.goal.z - e.z), off = angDiff(e.a, want); let go = this.SPEED * clamp(1.15 - Math.abs(off) * .9); /* close enough to shoot: it stands, and leaves room to run */ e.hold = e.los && d < (e.hold ? this.NEAR + 6 : this.NEAR); if (e.hold) go = 0; if (e.back > 0) { e.back -= dt; go = -3; } e.v = damp(e.v, go, 1.4, dt); if (!e.hold) e.a += clamp(off, -1, 1) * .95 * dt * (e.back > 0 ? .4 : 1);
    const ox = e.x, oz = e.z;
    /* not into the other one: whoever is further away waits behind it */
    for (const o of this.a) if (o !== e) { const x = o.x - e.x, z = o.z - e.z, D = Math.hypot(x, z) || 1, ahead = (x * Math.sin(e.a) + z * Math.cos(e.a)) * Math.sign(e.v || 1); if (D < 9.5 && ahead > 0 && (d > Math.hypot(P.x - o.x, P.z - o.z) || D < 7.6)) e.v = damp(e.v, 0, 9, dt); if (D < 6.9) { e.x -= x / D * (6.9 - D) * .5; e.z -= z / D * (6.9 - D) * .5; } }
    e.x += Math.sin(e.a) * e.v * dt; e.z += Math.cos(e.a) * e.v * dt; Force.quietly(() => this.crush(e, dt)); let hit = false;
    for (const u of [1.9, -1.9]) { const x = e.x + Math.sin(e.a) * u, z = e.z + Math.cos(e.a) * u; for (const o of Wreck.near(x, z, 1.6)) if (o.tag !== 'car' && o.tag !== 'share' && !(o.tag === 'prop' && Math.max(o.w, o.d) < .6) && !(o.y0 > -1e8)) { const q = { x, z }; if (pushBox(q, 1.6, o)) { e.x += q.x - x; e.z += q.z - z; hit = true; } } }
    if (isWater(e.x, e.z) && !deckAt(e.x, e.z, e.y)) { e.x = ox; e.z = oz; hit = true; } e.stk = Math.hypot(e.x - ox, e.z - oz) < Math.abs(e.v) * dt * .3 && Math.abs(go) > 1 ? (e.stk || 0) + dt : 0; if (e.stk > 1.4) { e.stk = 0; e.back = 1.8; e.a += rnd(-.3, .3); }
    const f = groundY(e.x + Math.sin(e.a) * 2.4, e.z + Math.cos(e.a) * 2.4, e.y + .8), b = groundY(e.x - Math.sin(e.a) * 2.4, e.z - Math.cos(e.a) * 2.4, e.y + .8); e.lift = Math.max(0, (e.lift || 0) - dt * .9); e.bump = damp(e.bump || 0, Math.min(.5, e.lift), 7, dt); e.y = damp(e.y, (f + b) / 2, 9, dt); e.pitch = damp(e.pitch || 0, Math.atan2(b - f, 4.8) - (e.lift > .35 ? .09 : 0), 6, dt);
  },
  gun(e, dt) {
    const E = Heavy.eye(), o = { x: e.x, y: e.y + 2, z: e.z }, d = Math.hypot(E.x - o.x, E.z - o.z); if ((e.lt = (e.lt || 0) - dt) < 0) { e.lt = .2; e.los = d < 95 && Heavy.clear(o, E); } e.load -= dt; const want = e.los ? Math.atan2(E.x - e.x, E.z - e.z) : e.a, off = angDiff(e.ta, want); e.ta += clamp(off, -1.1 * dt, 1.1 * dt);
    if (!e.los || e.load > 0 || Math.abs(off) > .05 || Talk.on || UI.open || Sand.dead > 0) { e.set = 0; return; } /* it stops moving the gun for half a second first: that is the moment to jump */ if (!e.set) Snd.tone(320, .4, { type: 'square', v: .06 }); if ((e.set += dt) < .55) return; e.set = 0; e.load = this.LOAD; this.fire(e, E);
  },
  fire(e, E) {
    const p = V3(e.x + Math.sin(e.ta) * 5.4, e.y + 1.85, e.z + Math.cos(e.ta) * 5.4), D = V3(E.x + rnd(-.8, .8), E.y - .5, E.z + rnd(-.8, .8)).sub(p).normalize(), g = new GB(); g.sph(0, 0, 0, .14, '#ffb347', { glow: 8, sz: 2.4 }); const m = g.mesh(MAT.vc, false); m.frustumCulled = false; m.position.copy(p); m.lookAt(p.clone().add(D)); W.city.add(m); this.shells.push({ m, p, d: D, t: 0, by: e }); e.kick = .45;
    Snd.play('boom'); Game.shake(clamp(.6 - Math.hypot(E.x - e.x, E.z - e.z) / 120, .05, .5)); FX8.emit(24, p.clone(), { k: 1, c: '#cfcac2', sp: 3, life: 1.2, s: .6, g: 0 }); e.v -= 1.5;
  },
  /* it goes off on the first thing it meets: a wall, a car, the ground or you */
  shell(s, dt) {
    s.t += dt; const L = this.SHELL * dt, h = Hit.ray(s.p, s.d, L), me = Hit.me(s.p, s.d, L); let t = L, hit = s.t > 4; for (const q of [h, me]) if (q && q.q !== s.by && q.t <= t) { t = q.t; hit = true; }
    for (let u = 0; u < t; u += .4) { const x = s.p.x + s.d.x * u, y = s.p.y + s.d.y * u, z = s.p.z + s.d.z * u; if (y < groundY(x, z, y + .3) || Heavy.solid(x, z, y)) { t = u; hit = true; break; } }
    s.p.addScaledVector(s.d, t); s.m.position.copy(s.p); if (!hit) return true; disposeTree(s.m); Game.killed = 'A tank got you'; Force.quietly(() => { this.own = 1; try { Boom.at(s.p.x, s.p.y, s.p.z, 6.5, 125, 0); } finally { this.own = 0; } }); if (!Sand.dead) Game.killed = ''; return false;
  },
  rm(e = this.e) { const i = this.a.indexOf(e); if (i < 0) return; this.a.splice(i, 1); disposeTree(e.m); }, clear() { while (this.a.length) this.rm(); for (const s of this.shells) disposeTree(s.m); this.shells = []; this.t = 0; },
  update(dt, P) {
    const on = Heat.n >= 5 && Heavy.ok(); this.shells = this.shells.filter(s => this.shell(s, dt)); this.t -= dt;
    if (on && this.a.length < this.MOST && this.t <= 0) this.t = this.spawn(P) ? 6 : 1.5;
    for (const e of [...this.a]) this.one(e, on, dt, P);
  },
  one(e, on, dt, P) {
    if (e.hp <= 0 || e.fuse > 0) { const { x, y, z } = e; this.rm(e); this.t = Math.max(this.t, 45); Force.quietly(() => { Boom.at(x, y + 1, z, 8, 160, 0); for (let i = 0; i < 18; i++) Wreck.bit(x, y + 1, z, pick(['#55603f', '#22251f', '#3b442c']), rnd(.4, .9)); }); UI.toast('Tank destroyed', this.a.length ? 'One down. The other one saw that.' : 'They have more where those came from.', 3); return; }
    const d = Math.hypot(e.x - P.x, e.z - P.z); if (d > 260 || !on && (d > 60 && !inView(e.x, e.z))) { this.rm(e); this.t = Math.max(this.t, 4); return; }
    if (on) { this.drive(e, dt, P); this.gun(e, dt); } else e.v = 0; if (e.hp < this.HP * .4 && Math.random() < dt * 8) Heavy.smoke(e.x, e.y + 2.2, e.z); this.place(e);
    if (d < 90 && (this.st = (this.st || 0) - dt) < 0) { this.st = .16; Snd.nz(.17, 85, { v: .2 * (1 - d / 90) * (.5 + Math.abs(e.v) / 9), type: 'lowpass', to: 50 }); }
  }
};
{
  const cars = Hit.cars; Hit.cars = function () { const L = cars.call(this); for (const h of Chopper.a) if (h.st !== 'down') L.push({ kind: 'chopper', q: h, x: h.x, y: h.y, z: h.z, a: h.a, p: h.hb }); if (!Tank.own) for (const e of Tank.a) L.push({ kind: 'tank', q: e, x: e.x, y: e.y, z: e.z, a: e.a, p: e.hb }); return L; };
  const strike = Hit.strike; Hit.strike = function (h, dmg, d, av = 1) {
    if (h.kind === 'chopper') { if (h.part.startsWith('crew')) Chopper.crewHit(h.q, +h.part.slice(4), dmg * h.m, d); else { this.spark(h.T, h.t, d); h.q.hp -= dmg * av * h.m * .6; } return; }
    if (h.kind === 'tank') { this.spark(h.T, h.t, d); h.q.hp -= dmg * av * .04; return; } return strike.call(this, h, dmg, d, av);
  };
  /* a helicopter that sees you tells everybody on the ground */
  const observe = Dispatch.observe; Dispatch.observe = function (dt, P) { let seen = observe.call(this, dt, P); if (Chopper.a.some(h => h.los) || Tank.a.some(e => e.los)) { seen = true; this.last.x = P.x; this.last.z = P.z; } return seen; };
  const wipe = Heat.wipe; Heat.wipe = function () { wipe.call(this); Chopper.clear(); Tank.clear(); };
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode !== 'street') return; const P = this.P; if (Net.id || Under()) { if (Chopper.a.length || Tank.e) { Chopper.clear(); Tank.clear(); } return; } if (Heat.n >= 4 || Chopper.a.length) Chopper.update(dt, P); if (Heat.n >= 5 || Tank.e || Tank.shells.length) Tank.update(dt, P); };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if ((Chopper.a.length || Tank.e || Tank.shells.length) && this.mode !== 'street') { Chopper.clear(); Tank.clear(); } };
  const dots = Posse.dots; Posse.dots = function () { const L = dots.call(this); for (const h of Chopper.a) if (h.st === 'in') L.push({ x: h.x, z: h.z, c: '#7fb0ff', r: 6, edge: 1 }); for (const e of Tank.a) L.push({ x: e.x, z: e.z, c: '#ff4a3a', r: 8, edge: 1 }); return L; };
  const sky = DevUI.sky; DevUI.sky = function () { const base = sky.call(this); if (!Dev.on) return base; const heat = n => { if (Net.id) { UI.toast('Solo play only', 'Leave the room first.', 2); return; } sb().cops = 1; Heat.add(Math.max(0, n - Heat.n), 'You asked for it'); }; return base + this.seg([this.b('Four stars: helicopters', () => heat(4)), this.b('Five stars: two tanks', () => heat(5)), this.b('No stars', () => Heat.wipe())]); };
}
