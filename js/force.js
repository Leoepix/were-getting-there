/* force.js: police cars as real vehicles. They run people over, collide with traffic (and traffic with them), and a crew that is stuck in a jam gets out and walks.
   Both kinds of police use Heat.roll: the ones after you (Heat) and the ones after somebody else (Posse). The same in a room. Run node --test raw/rig/force.test.cjs. */
'use strict';
const Force = {
  BLIND: .1, /* drivers who don't notice a police car standing in the road */ PATIENCE: [10, 30], EXTRA: 20, MOST: 12, hot: 0,
  cars: () => [...Heat.cops, ...Posse.cars],
  /* how many cars come after you: one per star, and from four stars one more every EXTRA seconds */
  units(n, dt) { this.hot = n >= 4 ? this.hot + dt : 0; return n < 4 ? Math.min(4, n) : Math.min(this.MOST, n + Math.floor(this.hot / this.EXTRA)); },
  /* the player's doing or not: nothing that happens in f counts as a crime, and what blows up because of it doesn't either */
  quietly(f) {
    const m = Gates.mute; Gates.mute = 1; try { return f(); } finally {
      Gates.mute = m; for (const T of Hit.cars()) if (T.q.fuse > 0) { if (T.kind === 'cruiser') T.q.remoteFuse = 1; else if (T.kind === 'car') Gates.pushed.push({ x: T.x, z: T.z, vx: 0, vz: 0, t: U.time.value + 2 }); }
    }
  },
  /* is somebody under the car? c a car heading c.a, hw and hl its half sizes */
  under: (c, p, hw = 1.15, hl = 2.45) => { const x = p.x - c.x, z = p.z - c.z; if (Math.abs(x) > 4.5 || Math.abs(z) > 4.5 || Math.abs((p.y || 0) - (c.y || 0)) > 1.7) return false; const s = Math.sin(c.a), k = Math.cos(c.a); return Math.abs(x * k - z * s) < hw && Math.abs(x * s + z * k) < hl; },
  /* people in front of a police car that doesn't stop */
  run(c, v = Math.abs(c.v), hw, hl) {
    if (v < 3.2) return; const g = Math.sign(c.v) || 1, D = V3(Math.sin(c.a) * g, .28, Math.cos(c.a) * g);
    for (const p of Peds.a) if (p.r && !p.rag && !p.remote && this.under(c, p, hw, hl)) { if (Math.hypot(p.x - EYE.p.x, p.z - EYE.p.z) < 60) Snd.play('hit'); Impact.hit(p.x, p.y, p.z, 'chest', v * 7, D); /* whoever they are after only goes down: they want them alive */ Folk.fall(p, D, clamp(v, 3, 13), v > 7 && !Knife.of(p) ? 1 : 0, undefined, true); c.v *= .9; }
    if (typeof RoomWorld !== 'undefined') for (const q of RoomWorld.others()) if (!q.k && !((q.ran || 0) > U.time.value) && this.under(c, q, hw, hl)) { q.ran = U.time.value + .8; RoomWorld.harm(q, clamp((v - 2) * 4.5, 6, 60), 3, D.x * v * .9, D.z * v * .9); Snd.play('hit'); }
    const P = Game.P; if (Game.mode === 'street' && !Under() && !Game.veh && !(Game.inv > 0) && this.under(c, P, hw, hl)) { Game.killed = 'A police car ran you over'; Game.hurt(clamp((v - 2) * 4.5, 6, 60), 1); if (!Sand.dead) Game.killed = ''; Game.inv = Math.max(Game.inv, .7); P.kx += D.x * v * .9; P.kz += D.z * v * .9; P.vy = Math.max(P.vy || 0, Math.min(5, v * .4)); P.y += .05; Snd.play('hit'); Game.shake(.5); }
  },
  /* A police car c against a car of the traffic, o. It is pushed back out, both lose speed, and a hard one does damage. */
  crash(c, o, d = 0) {
    const s = Math.sin(o.a), k = Math.cos(o.a), x = c.x - o.x, z = c.z - o.z, lat = x * k - z * s, al = x * s + z * k, r = c.a - o.a, cr = Math.abs(Math.cos(r)), sr = Math.abs(Math.sin(r)), [cw, cl] = typeof Bump === 'undefined' ? [.92, 2.15] : Bump.size(c), [ow, ol] = typeof Bump === 'undefined' ? [.92, 2.1 + (o.L6 || 0)] : Bump.size(o), u = cr * cw + sr * cl + ow - Math.abs(lat), w = cr * cl + sr * cw + ol - Math.abs(al);
    if (u <= 0 || w <= 0) return 0; const side = u < w, g = (side ? Math.sign(lat) : Math.sign(al)) || 1, nx = side ? k * g : s * g, nz = side ? -s * g : k * g, push = Math.min(side ? u : w, .5); c.x += nx * push; c.z += nz * push;
    const v = -((Math.sin(c.a) * c.v - s * (o.v || 0)) * nx + (Math.cos(c.a) * c.v - k * (o.v || 0)) * nz); if (v < 1.5) return 0; this.smash(c, o, v, d); return v;
  },
  /* v is how fast they came together. c the one that ran into o. */
  smash(c, o, v, d = 0) {
    c.v *= v > 5 ? .3 : .6; if ((c.bt || 0) > 0 && v < 6) return; c.bt = 1.2; const x = (c.x + o.x) / 2, z = (c.z + o.z) / 2;
    if (d < 70) { Snd.play(v > 5 ? 'hit' : 'honk'); FX8.emit(clamp(v * 1.5, 4, 18) | 0, V3(x, (o.y || 0) + .7, z), { c: '#ffd27a', sp: 3, life: .4, s: .04, g: 9 }); }
    if (v < 5) return; if (d < 12) Game.shake(.25); if (o.r) o.rest = Math.max(o.rest || 0, clamp(v * .25, 1, 4)); if (c.r) c.rest = Math.max(c.rest || 0, 2.5);
    for (const q of [c, o]) { if (q.remoteTraffic) { if (v > 6) RoomTraffic.action(q, 0, (v - 4) * 4); continue; } q.hp = (q.hp === undefined ? 100 : q.hp) - (v - 4) * (q.m ? 2 : 4); if (q.hp <= 0 && !q.fuse) { q.fuse = rnd(1.5, 3); if (q.m) q.remoteFuse = 1; else Gates.pushed.push({ x: q.x, z: q.z, vx: 0, vz: 0, t: U.time.value + 4 }); } }
  },
  /* what a driver does about a police car standing in the road ahead. One in ten doesn't look. */
  brake(c, go, a) {
    if ((c.blind ??= Math.random() < this.BLIND)) return go; const s = Math.sin(a), k = Math.cos(a);
    if (typeof Bump !== 'undefined') go = Bump.brake(c, go, a);
    for (const o of this.cars()) { const x = o.x - c.x, z = o.z - c.z; if (Math.abs(x) > 24 || Math.abs(z) > 24 || Math.abs((c.y || 0) - o.y) > 2 || Math.abs(o.v) > 3) continue; const u = x * s + z * k; if (u > 0 && Math.abs(x * k - z * s) < 2) go = Math.min(go, RightOfWay.brake(u - (o.swat ? 5.5 : 4.8) - (c.L6 || 0))); }
    return go;
  },
  /* Stuck: hardly moved for PATIENCE seconds while it wanted to. Then the crew goes on foot. */
  jam(c, go, dt, far) {
    if (c.men || c.bye || c.dead || c.halt || go < 2 || !(far < 95)) { c.jam = 0; c.jx = undefined; return false; }
    if (c.jx === undefined || Math.hypot(c.x - c.jx, c.z - c.jz) > 6) { c.jx = c.x; c.jz = c.z; c.jam = 0; } c.jam = (c.jam || 0) + dt; c.nerve ??= rnd(...this.PATIENCE); return c.jam > c.nerve;
  },
  /* You are in a yard or a park, off every street: a car that gets no closer for a few seconds has reached the end of its road, and the crew goes on foot. */
  OFFROAD: 4,
  stranded(c, go, dt, far) {
    if (c.men || c.bye || c.dead || c.halt || !(far > 14 && far < 140)) { c.near9 = undefined; return false; } if (!(far > c.near9 - 3)) { c.near9 = far; c.far9 = 0; }
    c.far9 += dt; if (c.far9 < this.OFFROAD) return false; const L = Dispatch.last, q = roadAt(L.x, L.z, 100); return !q || q.d > q.r.w + 9 && c.far9 > (far < q.d + 20 ? 0 : 12); /* longer while it may still find a way to the nearest street */
  },
  walk(c) {
    const off = c.far9 >= this.OFFROAD && c.near9 !== undefined; c.near9 = undefined; c.far9 = 0;
    c.jam = 0; c.nerve = undefined; c.v = c.rev = 0; if (Posse.cars.includes(c)) { c.halt = 1; return; } if (!Heat.n) return; c.men = 1; c.eye = false; Law.out(c, Heat.n);
    if (Math.hypot(c.x - Game.P.x, c.z - Game.P.z) < 60) Dispatch.shout(off ? 'Police! Stop running!' : 'Traffic’s stuck. On foot!');
  }
};
{
  const roll = Heat.roll; Heat.roll = function (c, tx, tz, go, dt, d, list) {
    if (!roll.call(this, c, tx, tz, go, dt, d, list)) return false; if (Under()) return true;
    if (!c.men && !c.dead) { if (Math.abs(c.v) > .2) for (const o of Cars.a) if (o.r && o.f > .5 && Math.abs(o.x - c.x) < 7 && Math.abs(o.z - c.z) < 7 && Math.abs((o.y || 0) - c.y) < 2) Force.crash(c, o, d); Force.run(c); }
    const far = list === Heat.cops ? Dispatch.distance(c, Dispatch.last) : 0; if (Force.jam(c, go, dt, far) || far && Force.stranded(c, go, dt, far)) Force.walk(c); return true;
  };
}
