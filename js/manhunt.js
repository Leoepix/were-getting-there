/* manhunt.js (after heavy.js): how a chase begins, grows and ends. Much of it comes from js/police.js, the police of the plain 1:1 map.
   Tip: a crime nobody of the police saw has to be called in first; without a witness there is no heat.
   HeatClimb: the way to four and five stars. Swat: the armored trucks and their crews, from four stars. Hunt: noticing, the search area and roadblocks.
   Spy: the helicopter high up with a searchlight, which is all that comes at four stars. Run node --test raw/rig/manhunt.test.cjs. */
'use strict';
/* ---------- a call to 911 ---------- */
const Tip = {
  c: null, SEE: 26, LOUD: 60, WAIT: [4, 7],
  /* does somebody of the police see or hear this? */
  known(R) { const P = Game.P; return [...Heat.cops, ...Law.a, ...Posse.cars, ...Posse.men].some(o => !o.bye && !o.retired && !o.dead && Math.hypot(o.x - P.x, o.z - P.z) < Math.max(38, R * .7) && Heat.see(o.x, o.z, P.x, P.z)); },
  near(R) { const P = Game.P; return Peds.a.filter(p => p.r && !p.rag && !(p.fl > 0) && Math.hypot(p.x - P.x, p.z - P.z) < R && Math.abs((p.y || 0) - P.y) < 6 && (R > 40 || Heat.see(p.x, p.z, P.x, P.z))).slice(0, 12); },
  /* true if the police already know, so it counts at once */
  report(n, why) {
    const R = /shot|boom|explo|officer/i.test(why) ? this.LOUD : this.SEE; if (/officer|patrol|police/i.test(why) || this.known(R)) return true; const w = this.near(R), P = Game.P;
    if (this.c) { this.c.n = Math.max(this.c.n, n); this.c.w = [...new Set([...this.c.w, ...w])]; return false; } if (!w.length) return false;
    this.c = { n, why, w, t: rnd(...this.WAIT), x: P.x, z: P.z }; return false;
  },
  tick(dt) {
    const c = this.c; if (!c) return; if (Heat.n || !outside()) { this.c = null; this.draw(); return; } c.w = c.w.filter(p => p.r && !p.rag);
    if (!c.w.length) { this.c = null; this.draw(); UI.toast('The call was cut off', 'The police know nothing.', 2.6); return; } if ((c.t -= dt) > 0) { this.draw(); return; }
    this.c = null; Heat.add(c.n, c.why + '. Somebody called it in'); Dispatch.last = { x: c.x, z: c.z }; Heat.k = ''; Heat.draw();
  },
  draw() { const e = Heat.el(), s = this.c ? `<b>911</b><span>Somebody is calling the police… ${Math.max(1, Math.ceil(this.c.t))}</span>` : ''; if (s === this.s) return; this.s = s; Heat.k = ''; if (!Heat.n) { e.style.display = s ? 'block' : 'none'; e.innerHTML = s; } }
};
/* ---------- how far it goes ---------- */
const HeatClimb = {
  FOUR: 5, FIVE: 14, STAY: [0, 0, 0, 120, 210], /* officers down for the fourth and fifth star, or this long in their sight at three and at four, with some down */
  AIR: 40, SECOND: 60, ARMOR: 90, AGAIN: 120, /* seconds at four until the helicopter, at five until the second one, at five until the tank, and until the next tank */
  down: 0, seen: 0, at: 0,
  top() { return this.down >= this.FIVE ? 5 : this.down >= this.FOUR ? 4 : 3; },
  reset() { this.down = this.seen = this.at = 0; },
  tick(dt) {
    if (!Heat.n) { this.reset(); return; } this.at += dt; if (Heat.t < .3) this.seen += dt; const n = Heat.n, need = this.STAY[n]; if (need && this.seen > need && this.down >= (n === 3 ? 2 : 8)) this.raise(n + 1, 'They want this over');
  },
  raise(n, why) { this.free = 1; try { Heat.add(n - Heat.n, why); } finally { this.free = 0; } }
};
/* ---------- armored crews ---------- */
const Swat = {
  HP: 620, CREW: 4, MAN: 240, SHARE: .6, BURST: 7, RATE: .1, DMG: 8,
  mesh() {
    const G = new T3.Group(), g = new GB(), b = '#1b2027', k = '#0d1014', s = '#2c333d', gl = '#3b4d5c', w = '#dfe5ec';
    g.box(0, 1.5, .55, 2.3, 1.75, 4.0, b); g.box(0, 1.05, -2.2, 2.2, .95, 1.6, b); g.box(0, 1.62, -1.72, 2.1, .5, .75, b, { rx: .55 }); g.box(0, .62, 0, 2.36, .3, 5.7, k); g.box(0, 2.42, .6, 1.9, .12, 3.4, s);
    g.box(0, 1.98, -1.42, 1.9, .5, .1, gl, { rx: .35 }); g.box(0, .74, -3.08, 2.4, .42, .22, k); for (const x of [-.8, .8]) { g.box(x, 1.12, -3.02, .3, .18, .06, '#fff2d0', { glow: 1.6 }); g.box(x, .95, 2.58, .26, .14, .06, '#d2222f', { glow: 1.2 }); }
    for (const x of [-1, 1]) { g.box(x * 1.16, 1.98, -.55, .04, .42, .8, gl); for (const z of [.7, 1.7]) g.box(x * 1.16, 1.98, z, .05, .24, .42, gl); g.box(x * 1.2, 1.25, .7, .05, .5, 2.2, s); g.box(x * 1.27, .56, .6, .22, .08, 3.2, k); for (const z of [-2.05, 1.6]) { g.add('cyl24', x * 1.02, .52, z, .52, .34, .52, k, { rz: Math.PI / 2 }); g.add('cyl24', x * 1.2, .52, z, .24, .06, .24, s, { rz: Math.PI / 2 }); } }
    g.add('cyl24', 0, 2.56, .5, .45, .16, .45, k); g.box(0, 2.72, .22, .7, .26, .06, s);
    const L = [['#ff3040', -.55], ['#3a7bff', .55]].map(([c, x]) => { const q = new GB(); q.box(x, 2.52, -1.02, .5, .12, .2, c, { glow: 5 }); return q.mesh(MAT.vc, false); });
    G.add(g.mesh(), ...L); const sign = this.sign(); for (const x of [-1, 1]) { const m = new T3.Mesh(new T3.PlaneGeometry(1.5, .4), sign); m.position.set(x * 1.235, 1.28, .7); m.rotation.y = x * Math.PI / 2; G.add(m); } G.userData = { L }; G.name = 'SWAT truck'; return G;
  },
  sign() { if (this.mat) return this.mat; const c = document.createElement('canvas'); c.width = 256; c.height = 68; const g = c.getContext('2d'); g.fillStyle = '#2c333d'; g.fillRect(0, 0, 256, 68); tx(g, 'POLICE · SWAT', 128, 36, 34, '#eef2f7', 'center', 800); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; this.mat = new T3.MeshStandardMaterial({ map: t, roughness: .7 }); this.mat.userData.keep = true; return this.mat; },
  /* half sizes for bullets: body, cabin and wheels, as on other cars */
  parts: () => [['body', 0, 1.35, 0, 1.2, 1.1, 2.95, 1], ['cabin', 0, 2, 1.1, 1, .3, .8, 1], ...[-1, 1].flatMap(s => [2.05, -1.6].map(z => ['wheel', s * 1.05, .52, z, .2, .52, .52, .4]))],
  /* what the armor of a truck leaves of a hit */
  car(part, dmg, blast) { return blast ? dmg : dmg * (part === 'wheel' ? .15 : .3); },
  /* what helmet and plates leave: the helmet comes off with the first hard hit on it */
  man(o, part, dmg, blast) { if (blast) return dmg * .9; if (part === 'head') { if (o.helm === undefined) { o.helm = 0; return Math.min(dmg * .3, 70); } return dmg * .8; } return dmg * (part === 'legs' ? .8 : .42); },
  /* seven quick rounds, a breath, and again. Nobody waits for the others. */
  fire(o, d, P) { o.n9 = (o.n9 || 0) + 1; o.cd = o.n9 % this.BURST ? this.RATE : rnd(1, 1.7); Law.fire(V3(o.x + Math.sin(o.a) * .5, o.y + 1.3, o.z + Math.cos(o.a) * .5), 'm4', .045 + d * .0013, this.DMG); }
};
/* ---------- noticing, searching, blocking the road ---------- */
const Hunt = {
  plain: 1, mt: 0, bt: 25, known: null, blocks: 0,
  area: () => 35 + 12 * Heat.n,
  /* how much of a stranger they notice: less in a crowd, at night and in a car they don't know */
  look(dt) { if ((this.mt -= dt) > 0) return; this.mt = .4; const P = Game.P, v = Game.veh; let k = 0; if (!v && Math.hypot(P.kx, P.kz) < 2.2) for (const p of Peds.a) if (p.r && !p.rag && !p.flee && Math.hypot(p.x - P.x, p.z - P.z) < 7) k++; this.plain = (v && v !== this.known ? .55 : k > 3 ? .6 : 1) * (U.night?.value > .5 ? .8 : 1); if (Heat.t < .2) this.known = v; },
  /* Seen at once from close by or while they are on to you, else after up to a second and a half. */
  sure(u, raw, d, foot, dt) { const hot = Heat.met && Heat.t < 2.5; if (raw && !hot && d > (foot ? 34 : 46) * this.plain) raw = false; u.aw = raw ? hot || d < 9 ? 1 : Math.min(1, (u.aw || 0) + dt * 32 / Math.max(d, 1)) : Math.max(0, (u.aw || 0) - dt * .5); return raw && u.aw >= 1; },
  /* on foot in the search area: from one corner to the next */
  seek(o) { const L = Dispatch.last; if (!o.seek || Math.hypot(o.seek.x - L.x, o.seek.z - L.z) > this.area() || Math.hypot(o.seek.x - o.x, o.seek.z - o.z) < 1.5 || (o.st9 = (o.st9 || 0) + 1) > 900) { o.st9 = 0; for (let i = 0; i < 8; i++) { const a = rnd(0, TAU), r = rnd(6, this.area()), x = L.x + Math.sin(a) * r, z = L.z + Math.cos(a) * r; if (!solidAt(x, z, .5) && !isWater(x, z)) { o.seek = { x, z }; break; } } } return o.seek || L; },
  /* two cars across the road ahead of somebody who drives fast */
  block(P) {
    const v = Game.veh, s = v?.rd ? Math.hypot(v.rd.vx, v.rd.vz) : 0; if (s < 9) return false; const ux = v.rd.vx / s, uz = v.rd.vz / s, q = roadAt(P.x, P.z, 14); if (!q || !q.r.c || q.r.c > 5) return false; const r = q.r, s0 = q.s, t = r.ang(s0), g = Math.sin(t) * ux + Math.cos(t) * uz > 0 ? 1 : -1;
    for (const d of [130, 150, 170, 115, 190]) {
      const u = s0 + g * d; if (u < 6 || u > r.len - 6 || r.lifted(u)) continue; const a = r.ang(u), c = r.pos(u), at = { x: c.x, z: c.z }; if (inView(at.x, at.z) && d < 125 || Heat.cops.some(o => Math.hypot(o.x - at.x, o.z - at.z) < 25) || Math.abs(groundY(at.x, at.z, P.y) - P.y) > 40) continue; const put = [];
      for (const k of [-1, 1]) { const x = at.x + Math.cos(a) * k * Math.min(2.7, r.w * .6), z = at.z - Math.sin(a) * k * Math.min(2.7, r.w * .6); if (!solidAt(x, z, 1) && !isWater(x, z)) put.push([x, z, a + Math.PI / 2 * k + k * .3]); } if (put.length < 2) continue;
      for (const [x, z, h] of put) { const y = groundY(x, z, P.y), m = Heat.mesh(); m.position.set(x, y + .05, z); m.rotation.y = h + Math.PI; W.city.add(m); const o = { x, z, y, m, a: h, v: 0, st: 0, stk: 0, men: 1, block: 1 }; Heat.cops.push(o); Law.out(o, Heat.n); } this.blocks++; Dispatch.shout('Roadblock ahead!'); return true;
    } return false;
  },
  tick(dt, P) { this.look(dt); if (Heat.n < 3 || !Heat.met) { this.bt = Math.max(this.bt, 8); return; } if ((this.bt -= dt) < 0) this.bt = this.block(P) ? 40 : 1.5; }
};
/* ---------- the helicopter with the searchlight ---------- */
const Spy = {
  HIGH: 95, RING: 125, BEAM: 15, TRACK: 12, STAY: 75, REST: 45, SEE: 230,
  lamp() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.75, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const mat = o => new T3.MeshBasicMaterial({ color: '#eaf2ff', transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false, ...o }), disc = new T3.Mesh(new T3.PlaneGeometry(2, 2, 10, 10).rotateX(-Math.PI / 2), mat({ map: new T3.CanvasTexture(c), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), beam = new T3.Mesh(new T3.CylinderGeometry(.6, this.BEAM * .8, 1, 20, 1, true).translate(0, -.5, 0), mat({ side: T3.DoubleSide }));
    for (const m of [disc, beam]) { m.frustumCulled = false; W.city.add(m); } return { disc, beam };
  },
  dark(h) { if (h.lamp) { disposeTree(h.lamp.disc); disposeTree(h.lamp.beam); h.lamp = null; } },
  /* far out, already at its height */
  make(h) { const L = Dispatch.last || Game.P, a = rnd(0, TAU); h.spy = 1; h.cx = L.x; h.cz = L.z; h.x = L.x + Math.sin(a) * 260; h.z = L.z + Math.cos(a) * 260; h.a = a + Math.PI; h.y = Math.max(Heavy.roof(h.x, h.z, 5) + 25, terr(L.x, L.z) + this.HIGH); h.v = Chopper.SPEED; h.lx = L.x + rnd(-20, 20); h.lz = L.z + rnd(-20, 20); h.aw = 0; h.lamp = this.lamp(); return h; },
  /* the height of its circle: over every roof on it, looked up a few at a time */
  plan(h) { const j = h.job ||= { k: 0, top: -1e9, x: h.cx, z: h.cz }; for (let i = 0; i < 2 && j.k < 16; i++, j.k++) { const a = j.k / 16 * TAU; j.top = Math.max(j.top, Heavy.roof(j.x + Math.sin(a) * this.RING, j.z + Math.cos(a) * this.RING, 7)); } if (j.k < 16) return; h.ring = Math.max(terr(j.x, j.z) + this.HIGH + h.i * 24, j.top + 25); if (Math.hypot(j.x - h.cx, j.z - h.cz) > 30) h.job = null; },
  fly(h, dt) {
    h.t += dt; const L = Dispatch.last || Game.P, mx = L.x - h.cx, mz = L.z - h.cz, md = Math.hypot(mx, mz), mv = Math.min(md, (md > 60 ? 24 : 7) * dt); if (md > 8) { h.cx += mx / md * mv; h.cz += mz / md * mv; } this.plan(h);
    const rx = h.x - h.cx, rz = h.z - h.cz, d = Math.hypot(rx, rz) || 1, k = clamp((this.RING - d) / 45, -1, 1), f = Math.sqrt(1 - k * k), go = Math.atan2(rz / d * f + rx / d * k, -rx / d * f + rz / d * k); h.a += clamp(angDiff(h.a, go), -1.1 * dt, 1.1 * dt); h.v = damp(h.v, md > 60 ? Chopper.SPEED + 9 : Chopper.SPEED, 1, dt);
    if ((h.rt = (h.rt || 0) - dt) < 0) { h.rt = .15; h.need = h.ring || h.y; const s = Math.sin(h.a), c = Math.cos(h.a); for (let u = 0; u < 90; u += 15) h.need = Math.max(h.need, Heavy.roof(h.x + s * u, h.z + c * u, 5) + 18); }
    h.y += clamp((h.need - h.y) * .8, -9, 30) * dt; h.x += Math.sin(h.a) * h.v * dt; h.z += Math.cos(h.a) * h.v * dt; h.roll = damp(h.roll || 0, -.24 * f, 1.5, dt); h.pitch = damp(h.pitch || 0, .09, 1.5, dt);
  },
  /* the light: on to you while it sees you, else in loops over the place where you were. Slower than a fast car. */
  shine(h, dt, P) {
    const L = Dispatch.last || P; let x = P.x, z = P.z, v = this.TRACK; if (!h.los) { const u = h.t * .55 + h.i * 3, r = 8 + h.t * 2.3 % 38; x = L.x + Math.sin(u) * r; z = L.z + Math.cos(u * 1.3) * r; v = 13; }
    const dx = x - h.lx, dz = z - h.lz, d = Math.hypot(dx, dz); if (d > 120) { h.lx = x - dx / d * 60; h.lz = z - dz / d * 60; } else if (d > .01) { const m = Math.min(d, v * dt); h.lx += dx / d * m; h.lz += dz / d * m; }
    const y = groundY(h.lx, h.lz, terr(h.lx, h.lz) + 1), n = U.night?.value || 0, q = h.lamp; h.ly = damp(h.ly ?? y, y, 8, dt); q.disc.position.set(h.lx, h.ly + .08, h.lz); q.disc.scale.set(this.BEAM, 1, this.BEAM); q.disc.material.opacity = lerp(.16, .06, n);
    if ((h.dt = (h.dt || 0) - dt) < 0) { h.dt = .12; const p = q.disc.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, clamp(terr(h.lx + p.getX(i) * this.BEAM, h.lz + p.getZ(i) * this.BEAM) - h.ly, -6, 6)); p.needsUpdate = true; }
    const o = V3(h.x, h.y + .2, h.z), e = V3(h.lx, h.ly, h.lz).sub(o), l = e.length(); q.beam.visible = n > .35; q.beam.position.copy(o); q.beam.scale.set(1, l, 1); q.beam.quaternion.setFromUnitVectors(V3(0, -1, 0), e.divideScalar(l || 1)); q.beam.material.opacity = .02 * n;
    /* a second in the light before they are sure, half a second in the dark before they have lost you */
    if ((h.lt = (h.lt || 0) - dt) < 0) { h.lt = .2; const E = Heavy.eye(), raw = Math.hypot(P.x - h.lx, P.z - h.lz) < this.BEAM && groundY(P.x, P.z, P.y + 60) < P.y + 3 && Heavy.clear({ x: h.x, y: h.y + .6, z: h.z }, E); h.aw = clamp(h.aw + (raw ? .2 : -.4)); h.los = h.los ? h.aw > 0 : h.aw >= 1; }
  }
};
{
  /* a call first, and no more than three stars from anything but officers down */
  const crime = Law.crime; Law.crime = function (n, why) { if (n && !Heat.n && outside() && sb().cops && !Combat.on && !(Miss.on && Miss.on.race) && !Tip.report(n, why)) { Tip.draw(); return; } return crime.call(this, n, why); };
  const killed = Law.killed; Law.killed = function () { HeatClimb.down++; if (!sb().cops) return; const to = HeatClimb.top(); if (Heat.n < to) { this.ct = 1.2; HeatClimb.raise(to, 'Officer down'); } else if (!Heat.n) killed.call(this); };
  const add = Heat.add; Heat.add = function (k, why) { const dev = HeatClimb.free || /Dev mode|You asked/.test(why || ''); if (!dev) k = Math.min(k, Math.max(0, HeatClimb.top() - this.n)); if (k <= 0 && this.n) { this.t = 0; return; } const was = this.n; add.call(this, k, why); if (this.n !== was) HeatClimb.at = HeatClimb.seen = 0; Tip.c = null; };
  const wipe = Heat.wipe; Heat.wipe = function () { wipe.call(this); HeatClimb.reset(); Tip.c = null; Tip.draw(); };
  Heat.need = function () { return 10 + this.n * 5; };
  const draw = Heat.draw; Heat.draw = function () { draw.call(this); if (!this.n || !this.met || !(this.t > .4) || this.box > 0) return; const e = this.el().querySelector('span'), left = Math.max(0, Math.ceil(this.need() - this.t)); if (e) e.textContent = (Hunt.clean ? 'Clear of the search… ' : 'Searching this area… ') + left; };
  /* the clock runs twice as fast once you are out of the area they search */
  const update = Heat.update; Heat.update = function (dt, P) { const t = this.t; Hunt.clean = !!this.n && Dispatch.distance(P, Dispatch.last) > Hunt.area(); update.call(this, dt, P); if (this.n && Hunt.clean && this.t > t) this.t += this.t - t; };
  const observe = Dispatch.observe; Dispatch.observe = function (dt, P) { Hunt.dt9 = dt; return observe.call(this, dt, P); };
  const senses = Dispatch.senses; Dispatch.senses = function (u, P, foot, dt) { const raw = senses.call(this, u, P, foot, dt); return dt > 0 ? Hunt.sure(u, raw, this.distance(u, P), foot, dt) : raw; };
  /* from four stars most cars that come are trucks */
  const spawn = Heat.spawn; Heat.spawn = function (P, target, list = this.cops) {
    const n = list.length; spawn.call(this, P, target, list); const c = list.length > n && list.at(-1); if (!c || list !== this.cops || this.n < 4 || Math.random() > Swat.SHARE && this.cops.some(o => o.swat && !o.dead && !o.bye)) return;
    disposeTree(c.m); c.m = Swat.mesh(); c.m.position.set(c.x, c.y + .05, c.z); W.city.add(c.m); c.swat = 1; c.hp = Swat.HP; c.hb = Swat.parts(); if (!Swat.told) { Swat.told = 1; UI.toast('SWAT', 'Armored truck, armored crew, fast rifles. Explosives open it up.', 4); }
  };
  const car = Hit.car; Hit.car = function (h, dmg, d) { return car.call(this, h, h.q.swat ? Swat.car(h.part, dmg, h.blast) / (h.part === 'body' ? .55 : .25) : dmg, d); };
  const hurt = Law.hurt; Law.hurt = function (o, dmg, d, part = 'chest', f = 4, remote = false) { return hurt.call(this, o, o.swat ? Swat.man(o, part, dmg, f >= 5) : dmg, d, part, f, remote); };
  /* the air: nothing for a while, then one with a light, and only at five the one with rifles as well */
  Chopper.want = () => { if (Heat.n < 4 || !Heavy.ok()) return 0; return HeatClimb.free9 ? (Heat.n > 4 ? 2 : 1) : Heat.n > 4 ? (HeatClimb.at > HeatClimb.SECOND ? 2 : 1) : HeatClimb.at > HeatClimb.AIR ? 1 : 0; };
  Chopper.FIRST = 1; const up = Chopper.spawn; Chopper.spawn = function () {
    const was = this.a.length, spy = !this.a.some(h => h.spy && h.st === 'in'); if (spy && (this.rest || 0) > U.time.value) { this.t = 2; return null; } const toast = UI.toast; if (spy) UI.toast = (a, b, t) => toast.call(UI, 'Helicopter', 'Stay out of its light. A roof, a bridge or the El over your head hides you.', t);
    let h; try { h = up.call(this); } finally { UI.toast = toast; } if (!h) return h; if (spy) Spy.make(h); h.i = was; return h;
  };
  const fly = Chopper.fly; Chopper.fly = function (h, dt, P) { if (!h.spy) return fly.call(this, h, dt, P); Spy.fly(h, dt); if (h.t > Spy.STAY) { this.rest = U.time.value + Spy.REST; h.off = 1; } };
  const shoot = Chopper.shoot; Chopper.shoot = function (h, dt, P) { if (h.spy) { Spy.shine(h, dt, P); for (const c of h.crew) c.m.rotation.y = c.s * Math.PI / 2; } else shoot.call(this, h, dt, P); };
  const rm = Chopper.rm; Chopper.rm = function (h) { Spy.dark(h); rm.call(this, h); };
  /* one that has to refuel flies off by itself */
  const fleet = Chopper.update; Chopper.update = function (dt, P) {
    fleet.call(this, dt, P); for (const h of [...this.a]) { if (h.st !== 'in' && h.lamp) Spy.dark(h); if (!h.off || h.st === 'down') continue; Spy.dark(h); h.los = false; h.st = 'home'; h.v = damp(h.v, 30, 1, dt); h.a = Math.atan2(h.x - P.x, h.z - P.z); h.y += 7 * dt; h.x += Math.sin(h.a) * h.v * dt; h.z += Math.cos(h.a) * h.v * dt; this.place(h); if (Math.hypot(h.x - P.x, h.z - P.z) > 300) this.rm(h); }
  };
  const tank = Tank.spawn; Tank.spawn = function (P) { if (!HeatClimb.free9 && (HeatClimb.at < HeatClimb.ARMOR || (this.rest || 0) > U.time.value)) return false; return tank.call(this, P); };
  const gone = Tank.rm; Tank.rm = function () { if (this.e && (this.e.hp <= 0 || this.e.fuse > 0)) this.rest = U.time.value + HeatClimb.AGAIN; gone.call(this); };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (this.mode !== 'street' || UI.open || !(dt > 0)) return; Tip.tick(dt); HeatClimb.tick(dt); if (Heat.n) Hunt.tick(dt, this.P); };
  const sky = DevUI.sky; DevUI.sky = function () { const base = sky.call(this); if (!Dev.on) return base; const go = n => { sb().cops = 1; HeatClimb.free9 = 1; Heat.add(Math.max(0, n - Heat.n), 'You asked for it'); }; return base + this.seg([this.b('SWAT now', () => { go(4); Heat.spawn(Game.P); }), this.b('Air and tank at once', () => go(5)), this.b('Wait for them as usual', () => { HeatClimb.free9 = 0; }, !HeatClimb.free9)]); };
}
