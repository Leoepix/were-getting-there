/* posse.js: police who are after somebody other than you, so far the one with the knife (Knife in street-drama.js).
   The same patrol cars and officers as Heat and Law, with their own lists: none of this gives you any heat.
   Attack one of them and they all turn on you: turn() hands them over to Heat and Law. */
'use strict';
const Posse = {
  cars: [], men: [], wait: 0, want: 0, si: 0,
  /* somebody rang: one car, two for a spree */
  call(e) { if (!sb().cops) return; if (!this.want) this.wait = rnd(2.5, 5); this.want = Math.max(this.want, e.n > 1 || e.left > 1 ? 2 : 1); },
  /* the nearest officer or police car on the job */
  close(q) { let b = null, l = 1e9; for (const o of [...this.men, ...this.cars]) { if (o.bye || o.dead || o.men) continue; const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < l) { l = d; b = o; } } return b; },
  near(q) { const o = this.close(q); return o ? Math.hypot(o.x - q.x, o.z - q.z) : 1e9; },
  update(dt, P) {
    if (Net.id || Under()) { this.wipe(); return; }
    const e = Knife.e && !Knife.e.over ? Knife.e : null, p = e && e.a, q = p && Knife.where(p);
    if (!e) this.want = this.wait = 0;
    else if (this.want && e.phase !== 'held' && (this.wait -= dt) <= 0) {
      if (this.cars.length < this.want) { const n = this.cars.length; Heat.spawn(P, q, this.cars); this.wait = this.cars.length > n ? 5 : 1; } else this.wait = 0;
    }
    if ([...this.cars].some(c => c.fuse > 0)) { this.turn(); return; }
    let loud = 1e9;
    for (const c of [...this.cars]) {
      const d = Math.hypot(c.x - P.x, c.z - P.z), crew = this.men.some(o => o.patrol === c);
      if (!c.bye && !c.halt && !e || c.men && !crew) { c.bye = 1; c.men = 0; }
      if (c.bye) { c.ft = (c.ft || 0) + dt; if (d > 90 || c.ft > 30 || c.ft > 5 && !inView(c.x, c.z)) { this.scrap(c); continue; } }
      let to = q, go = 0;
      if (c.bye) { to = this.off(c); go = 9; }
      else if (c.halt || !e) { to = { x: c.x + Math.sin(c.a) * 9, z: c.z + Math.cos(c.a) * 9 }; if (!c.men && Math.abs(c.v) < 1.2) { c.men = 1; Law.out.call({ a: this.men, mesh: Law.mesh }, c, 2); if (d < 45) Dispatch.shout('Police! Stop running!'); } }
      else {
        const far = Math.hypot(c.x - q.x, c.z - q.z); if ((c.rt = (c.rt || 0) - dt) <= 0) { c.rt = .5; c.goal = Heat.route(c, q); } to = c.goal; go = Math.min(14, Math.max(4, (far - 6) * 1.4)); loud = Math.min(loud, d);
        if (far < 13 || c.stk > 2 && far < 45) c.halt = 1;
      }
      if (!Heat.roll(c, to.x, to.z, go, dt, d, this.cars)) continue;
      if (c.men) { c.v = damp(c.v, 0, 8, dt); c.st = 0; } if (c.bye) for (const l of c.m.userData.L) l.visible = false;
    }
    if (loud < 110 && !Heat.n && (this.si -= dt) < 0) { this.si = .42; Snd.tone(this.sf = this.sf === 640 ? 860 : 640, .4, { v: .07 * (1 - loud / 110), type: 'triangle' }); }
    for (const o of [...this.men]) this.man(o, e, q, dt, P);
  },
  man(o, e, q, dt, P) {
    const c = o.patrol, home = this.cars.includes(c) && !c.bye && !c.dead;
    if (e && e.phase === 'held') {
      if (e.by === o) { if (e.ht > 2.2) { const d = this.walk(o, c, 2.2, dt); if (d < 2.4 || e.ht > 30) { hidePed(e.a); this.drop(o); return; } } else this.walk(o, e.a, 0, dt); }
      else this.walk(o, e.a, e.ht < 2.2 && Math.hypot(o.x - e.a.x, o.z - e.a.z) > 2.4 ? 3.4 : e.ht < 2.2 ? 0 : 2.2, dt, 2.2);
      return;
    }
    if (e) {
      const d = this.walk(o, q, 6.5, dt, 1); if (d < 1.5 && Math.abs(q.y - o.y) < 1.6) this.arrest(e, o); return;
    }
    /* nobody left to chase: back to the car */
    o.ft = (o.ft || 0) + dt; const d = home ? this.walk(o, c, 2.8, dt) : this.walk(o, { x: o.x + Math.sin(o.a) * 5, z: o.z + Math.cos(o.a) * 5 }, 1.6, dt);
    if (home && d < 2.4 || Math.hypot(o.x - P.x, o.z - P.z) > 100 || o.ft > (home ? 45 : 12) || o.ft > 14 && !inView(o.x, o.z)) this.drop(o);
  },
  arrest(e, o) {
    const p = e.a, b = p.rag; if (b) { const q = b.P[0]; p.rag = null; Object.assign(p, { x: q.x, z: q.z, y: groundY(q.x, q.z, q.y), h: -1, gv: 0 }); Phys.gone(b); }
    Knife.release(e); Object.assign(p, { fl: 0, flee: 0, run: 0, trip: null, cross: null, out: 0, f: 1 }); p.act = (q, dt) => Knife.act(q, dt); e.phase = 'held'; e.by = o; e.ht = 0;
    if (Math.hypot(p.x - Game.P.x, p.z - Game.P.z) < 70) { Snd.play('good'); UI.toast('Arrested', e.n > 1 ? `The police have them, after ${e.n} people.` : 'The police have the one with the knife.', 3.4); }
  },
  /* in cuffs: stands there for a moment, then goes along to the car */
  held(e, dt) {
    const p = e.a, o = e.by; e.ht += dt; p.f = 1; p.age += dt; if (!this.men.includes(o)) { p.act = null; p.out = 1; return false; }
    const s = Math.sin(o.a), c = Math.cos(o.a), x = o.x + c * .55 + s * .25, z = o.z - s * .55 + c * .25, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), mv = e.ht > 2.2 ? Math.min(d, 3.2 * dt) : 0;
    if (d > .02) { p.x += dx / d * mv; p.z += dz / d * mv; } p.y = groundY(p.x, p.z, p.y + .3); p.gv = damp(p.gv || 0, mv / Math.max(dt, .001) / 1.45, 8, dt); p.a += clamp(angDiff(p.a, o.a), -5 * dt, 5 * dt); drawStreetPed(p); return true;
  },
  /* an officer goes a tick towards q and stops short of it; how far it still is */
  walk(o, q, sp, dt, stop = 0) {
    const d = Math.hypot(q.x - o.x, q.z - o.z); let g = q;
    if (d > 6 && (o.wt = (o.wt || 0) - dt) < 0) { o.wt = .5; o.waypoint = Heat.see(o.x, o.z, q.x, q.z) ? null : LocalRouting.waypoint(o, q, true); }
    if (d > 6 && o.waypoint && Math.hypot(o.waypoint.x - o.x, o.waypoint.z - o.z) > .3) g = o.waypoint;
    const a = Math.atan2(g.x - o.x, g.z - o.z) + (o.turn > 0 ? 1.2 * o.side : 0); o.turn = (o.turn || 0) - dt; const l = d > stop ? Math.min(sp * dt, Math.max(0, d - stop)) : 0, n = { x: o.x + Math.sin(a) * l, z: o.z + Math.cos(a) * l, y: o.y + .1 };
    for (const k of this.men) if (k !== o) { const x = n.x - k.x, z = n.z - k.z, r = Math.hypot(x, z); if (r < .8 && r > .01) { n.x += x / r * (.8 - r) * .5; n.z += z / r * (.8 - r) * .5; } }
    for (const k of this.cars) if (Math.abs(k.v) < 1 && Math.hypot(k.x - n.x, k.z - n.z) < 4) pushBox(n, .3, { x: k.x, z: k.z, w: .92, d: 2.25, c: Math.cos(k.a), s: Math.sin(k.a) });
    if (collide(n, .32) && !(o.turn > 0) && l > 0 && Math.hypot(n.x - o.x, n.z - o.z) < l * .5) { o.turn = .7; if (Math.random() < .4) o.side *= -1; }
    const v = Math.hypot(n.x - o.x, n.z - o.z) / Math.max(dt, .001); o.x = n.x; o.z = n.z; o.y = damp(o.y, groundY(o.x, o.z, o.y + .5), 14, dt); o.a += angDiff(o.a, a) * Math.min(1, dt * 9); o.v = damp(o.v || 0, v, 8, dt);
    o.m.position.set(o.x, o.y + .03, o.z); o.m.rotation.y = o.a; o.m.userData.walk(clamp(o.v / 3.2, 0, 1.5)); return d;
  },
  /* where a car that is done drives: on down its street, on the right */
  off(c) { const f = roadAt(c.x, c.z, 12); if (f) { const { r, s } = f, d = Math.cos(r.ang(s) - c.a) < 0 ? -1 : 1, t = s + d * 12; if (t > 0 && t < r.len) return r.pos(t, oneWay(r) ? 0 : d * Math.min(2, r.w * .5)); } return { x: c.x + Math.sin(c.a) * 10, z: c.z + Math.cos(c.a) * 10 }; },
  scrap(c) { const i = this.cars.indexOf(c); if (i >= 0) this.cars.splice(i, 1); disposeTree(c.m); },
  drop(o) { const i = this.men.indexOf(o); if (i >= 0) this.men.splice(i, 1); disposeTree(o.m); },
  wipe() { if (!this.cars.length && !this.men.length) return; for (const o of [...this.men]) this.drop(o); for (const c of [...this.cars]) this.scrap(c); this.want = this.wait = 0; },
  turn() { Law.a.push(...this.men); Heat.cops.push(...this.cars); for (const c of this.cars) { c.bye = 0; c.ft = 0; } this.men = []; this.cars = []; this.want = this.wait = 0; }
};
{
  const hurt = Law.hurt; Law.hurt = function (o, ...a) { if (Posse.men.includes(o)) Posse.turn(); return hurt.call(this, o, ...a); };
  const car = Hit.car; Hit.car = function (h, ...a) { if (Posse.cars.includes(h.q)) Posse.turn(); return car.call(this, h, ...a); };
}
