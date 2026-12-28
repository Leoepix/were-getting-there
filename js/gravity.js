/* gravity.js — the one gravity and everything that falls by it.
   Phys.g is the only number: the player, cars, bikes, bodies, wreckage, thrown things and sparks all use it, so changing it changes the whole game.
   Loose things move in fixed steps of 1/60 s, at most five a frame; time that can't be caught up is dropped, so a slow phone never spirals. */
'use strict';
const Phys = {
  BASE: 13, g: 13, STEP: 1 / 60, MAX: 5, acc: 0, a: [],
  get k() { return this.g / this.BASE; },
  /* speed first, then place: stays stable at any frame rate */
  fall(o, dt, s = 1) { o.vy = Math.max(-60, o.vy - this.g * s * dt); o.y += o.vy * dt; },
  /* the player hits the ground. A drop of about seven metres starts to hurt */
  land(vy) { if (vy < -13.5 && Game.mode === 'street' && !Under()) { Game.hurt((-vy - 13.5) * 9, 1); Game.shake(.5); } },
  add(b) { b.t = 0; b.idle = 0; this.a.push(b); const cap = Gfx.q && (Gfx.lv === 'phone' || Gfx.lv === 'lite') ? 34 : 80; let n = this.a.length; for (const q of [...this.a]) { if (n <= cap) break; if (!q.keep) { this.gone(q); n--; } } return b; },
  gone(b) { const i = this.a.indexOf(b); if (i >= 0) this.a.splice(i, 1); if (b.m) disposeTree(b.m); if (b.off) b.off(b); },
  wake(b) { b.idle = 0; b.zz = 0; },
  tick(dt) {
    this.acc += Math.min(dt, .1); let n = 0; while (this.acc >= this.STEP && n < this.MAX) { for (const b of [...this.a]) if (!b.zz) (b.P ? this.rag : this.lump).call(this, b, this.STEP); this.acc -= this.STEP; n++; } if (n === this.MAX) this.acc = 0;
    const P = Game.P; for (const b of [...this.a]) { b.t += dt; const x = b.P ? b.P[0].x : b.x, z = b.P ? b.P[0].z : b.z, d = Math.hypot(x - P.x, z - P.z); if (b.life && b.t > b.life && (d > 25 || !inView(x, z)) || b.life && b.t > b.life * 3 || !b.keep && d > 170) { this.gone(b); continue; } if (!b.zz || !b.drawn) { this.draw(b); b.drawn = 1; } if (b.tick) b.tick(b, dt, d); }
  },
  /* one solid lump: a crate, a wheel, a wrecked car, a piece of a building */
  lump(b, h) {
    b.vy -= this.g * h; const s = Math.hypot(b.vx, b.vz), n = Math.min(4, Math.ceil(s * h / Math.max(b.r, .15))) || 1;
    for (let i = 0; i < n; i++) { const q = { x: b.x + b.vx * h / n, z: b.z + b.vz * h / n, y: b.y + .1 }, x = q.x, z = q.z; if (!b.ghost && collide(q, Math.min(b.r, .8))) { const nx = q.x - x, nz = q.z - z, l = Math.hypot(nx, nz) || 1, v = (b.vx * nx + b.vz * nz) / l; if (v < 0) { b.vx -= 1.35 * v * nx / l; b.vz -= 1.35 * v * nz / l; if (b.hit) b.hit(b, -v); } } b.x = q.x; b.z = q.z; }
    b.y += b.vy * h; const gy = groundY(b.x, b.z, b.y + .4) + b.h, on = b.y <= gy; if (on) { const v = -b.vy; b.y = gy; if (v > 1.4) { b.vy = v * b.bounce; if (b.hit) b.hit(b, v); b.wx *= .6; b.wz *= .6; } else b.vy = 0; const f = Math.exp(-(b.fric || 3) * h); b.vx *= f; b.vz *= f; b.wy *= f; }
    b.rx += b.wx * h; b.ry += b.wy * h; b.rz += b.wz * h;
    if (on && Math.abs(b.vy) < .6) { const st = b.side || Math.PI / 2, k = 1 - Math.exp(-9 * h); b.wx *= .8; b.wz *= .8; b.rx += (Math.round(b.rx / st) * st - b.rx) * k; b.rz += (Math.round(b.rz / st) * st - b.rz) * k; if (Math.hypot(b.vx, b.vz) < .12) { b.idle += h; if (b.idle > .7) b.zz = 1; } else b.idle = 0; }
    if (isWater(b.x, b.z) && !deckAt(b.x, b.z, b.y) && terr(b.x, b.z) < waterY(b.x, b.z)) this.gone(b);
  },
  /* a body: feet and head as two weights on a rod, so gravity itself tips it over */
  rag(b, h) {
    let mv = 0; for (const p of b.P) { const vx = (p.x - p.px) * .996, vy = (p.y - p.py) * .996, vz = (p.z - p.pz) * .996; p.px = p.x; p.py = p.y; p.pz = p.z; p.x += vx; p.y += vy - this.g * h * h; p.z += vz; const q = { x: p.x, z: p.z, y: p.y + .1 }; if (collide(q, .16)) { p.x = q.x; p.z = q.z; } const gy = groundY(p.x, p.z, p.y + .5) + .15; if (p.y < gy) { p.y = gy; if (p.py < gy - .2) p.py = gy; else p.py = gy - Math.min(0, vy) * -.12; p.px += (p.x - p.px) * .16; p.pz += (p.z - p.pz) * .16; } mv += Math.abs(vx) + Math.abs(vy) + Math.abs(vz); }
    const [A, B] = b.P, dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, l = Math.hypot(dx, dy, dz) || 1, k = (l - b.L) / l * .5; A.x += dx * k; A.y += dy * k; A.z += dz * k; B.x -= dx * k; B.y -= dy * k; B.z -= dz * k; b.sp = mv / h; if (b.sp < .5) { b.idle += h; if (b.idle > .8) b.zz = 1; } else b.idle = 0;
  },
  draw(b) {
    if (!b.P) { b.m.position.set(b.x, b.y - b.h, b.z); b.m.rotation.set(b.rx, b.ry, b.rz, 'YXZ'); if (b.up) { const c = Math.cos(b.rx) * Math.cos(b.rz); b.m.position.y = b.y - b.h + (1 - c) * .5 * b.up; } return; }
    const [A, B] = b.P, u = V3(B.x - A.x, B.y - A.y, B.z - A.z).normalize(), q = new T3.Quaternion().setFromUnitVectors(V3(0, 1, 0), u); b.m.quaternion.copy(q).multiply(new T3.Quaternion().setFromAxisAngle(V3(0, 1, 0), b.yaw)); b.m.position.set(A.x - u.x * .12, A.y - u.y * .12, A.z - u.z * .12);
    const f = clamp((b.sp || 0) / 14), t = b.t * 11, s = b.seed, w = (i, m) => Math.sin(s * (i + 1) * 7.3) * m + Math.sin(t + s + i * 2.1) * f * m; Me.pose.call(b, { hp: [w(0, .5), w(1, .5)], kn: [.25 + Math.abs(w(2, .7)), .25 + Math.abs(w(3, .7))], sh: [w(4, 1.1), w(5, 1.1)], el: [-.3 - Math.abs(w(6, .6)), -.3 - Math.abs(w(7, .6))], head: w(8, .3), out: [.35 + Math.abs(w(9, .8)), .35 + Math.abs(w(10, .8))] });
  },
  /* throw things about: everything loose near a blast flies away from it */
  blast(x, y, z, R, v) { for (const b of this.a) for (const p of b.P || [b]) { const dx = p.x - x, dy = p.y - y + .8, dz = p.z - z, d = Math.hypot(dx, dy, dz); if (d > R * 1.4) continue; const f = v * (1 - d / (R * 1.4)) / Math.max(d, .5) / (b.w || 1); this.wake(b); if (b.P) { p.px -= dx * f * this.STEP; p.py -= (Math.abs(dy) * f + v * .25) * this.STEP; p.pz -= dz * f * this.STEP; } else { b.vx += dx * f; b.vy += Math.abs(dy) * f + v * .3 / (b.w || 1); b.vz += dz * f; b.wx += rnd(-6, 6) / (b.w || 1); b.wz += rnd(-6, 6) / (b.w || 1); } } },
  piece(m, x, y, z, o = {}) { W.city.add(m); return this.add({ m, x, y, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, rx: 0, ry: 0, rz: 0, r: .3, h: .2, bounce: .3, life: 20, ...o }); }
};
