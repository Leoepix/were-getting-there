/* posse.js: police who are after somebody other than you, so far the one with the knife (Knife in street-drama.js).
   The same patrol cars and officers as Heat and Law, with their own lists: none of this gives you any heat.
   Attack one of them and they all turn on you: turn() hands them over to Heat and Law. */
'use strict';
const Posse = {
  WAIT: .7, /* police take 30% less time to come than they first did, also after you (cars.js) */
  SHOOT: 10, /* more victims than this, or one of their own stabbed (e.fought), and they open fire */ RUN: 7.5, PACK: 2, /* how fast they run after somebody, a little faster than anybody with a knife, and how many it takes to get somebody down who isn't done yet */ cars: [], men: [], si: 0,
  /* somebody rang: one car, two for a spree, more when it goes on and on. Each attack has its own: e.want cars, the next in e.wait seconds. */
  call(e) { if (!sb().cops) return; if (!e.want) e.wait = (e.high ? 60 : e.big ? rnd(12, 18) : rnd(2.5, 5)) * this.WAIT; e.want = Math.max(e.want || 0, e.n > 25 ? 4 : e.n > 10 ? 3 : e.n > 1 || e.left > 1 ? 2 : 1); },
  /* which attack a car or an officer is on: their own, or the nearest other one that is still going */
  on(o, L) {
    const mine = L.includes(o.e) ? o.e : null; if (mine && (mine.phase !== 'held' || mine.by === o)) return mine;
    let b = null, l = o.patrol ? 70 : 400; for (const e of L) { const q = Knife.where(e.a), d = Math.hypot(q.x - o.x, q.z - o.z); if (e.phase !== 'held' && d < l) { l = d; b = e; } }
    /* one in cuffs is no work for a whole crew: whoever isn't holding them goes to the next */
    if (b) { o.ft = 0; return o.e = b; } return o.e = mine;
  },
  /* how many of them have somebody surrounded */
  round(p, R = 6) { let n = 0; for (const o of this.men) if (!o.bye && Math.hypot(o.x - p.x, o.z - p.z) < R && Math.abs(o.y - p.y) < 3) n++; return n; },
  /* how many officers are on somebody's heels */
  after(e) { const q = Knife.where(e.a); return this.men.filter(o => o.e === e && Math.hypot(o.x - q.x, o.z - q.z) < 60).length; },
  /* the nearest officer or police car on the job */
  close(q) { let b = null, l = 1e9; for (const o of [...this.men, ...this.cars]) { if (o.bye || o.dead || o.men) continue; const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < l) { l = d; b = o; } } return b; },
  near(q) { const o = this.close(q); return o ? Math.hypot(o.x - q.x, o.z - q.z) : 1e9; },
  update(dt, P) {
    if (Net.id || Under()) { this.wipe(); return; }
    const all = Knife.L.filter(e => !e.over);
    for (const e of all) if (e.want && e.phase !== 'held' && (e.wait -= dt) <= 0) {
      const q = Knife.where(e.a), own = this.cars.filter(c => !c.bye && c.e === e), n = this.cars.length; e.wait = 1;
      /* a crew that was left far behind on foot no longer counts */
      if (own.filter(c => !c.men || this.men.some(o => o.patrol === c && Math.hypot(o.x - q.x, o.z - q.z) < 55)).length < e.want) { Heat.spawn(P, q, this.cars); if (this.cars.length > n) { this.cars[n].e = e; e.wait = 5 * this.WAIT; } }
    }
    /* hit by somebody else (force.js, heavy.js): it burns without anybody blaming you */
    for (const c of [...this.cars]) if (c.fuse > 0 && c.remoteFuse && (c.fuse -= dt) <= 0) { const { x, y, z, a, v } = c; this.scrap(c); Force.quietly(() => Boom.wreck('commuter', x, y, z, a, v)); }
    if ([...this.cars].some(c => c.fuse > 0 && !c.remoteFuse)) { this.turn(); return; }
    let loud = 1e9;
    for (const c of [...this.cars]) {
      const d = Math.hypot(c.x - P.x, c.z - P.z), crew = this.men.some(o => o.patrol === c), e = this.on(c, all), q = e && Knife.where(e.a);
      /* its crew is dead: it stays where they left it */
      if (c.men && !crew && c.lost > 1) { c.ft = (c.ft || 0) + dt; if (d > 170 || c.ft > 20 && d > 40 && !inView(c.x, c.z)) { this.scrap(c); continue; } Heat.roll(c, c.x + Math.sin(c.a) * 9, c.z + Math.cos(c.a) * 9, 0, dt, d, this.cars); c.v = 0; continue; }
      /* everybody is back in: on to whoever is still at it, or home */
      const more = e && e.phase !== 'held';
      if (c.men && !crew) { c.men = c.halt = 0; c.stk = 0; if (!more) c.bye = 1; } else if (!c.bye && !c.halt && !e) c.bye = 1;
      if (c.bye && more) { c.bye = c.ft = 0; c.go = null; }
      if (c.bye) { c.ft = (c.ft || 0) + dt; if (this.away(c, d)) { this.scrap(c); continue; } }
      let to = q, go = 0;
      if (c.bye) { to = this.off(c); go = 11; }
      else if (c.halt || !e) { to = { x: c.x + Math.sin(c.a) * 9, z: c.z + Math.cos(c.a) * 9 }; if (!c.men && Math.abs(c.v) < 1.2) { c.men = 1; const crewOut = { a: [], mesh: Law.mesh }; Law.out.call(crewOut, c, 2); for (const o of crewOut.a) { o.e = c.e; this.men.push(o); } if (d < 45) Dispatch.shout('Police! Stop running!'); } }
      else {
        const far = Math.hypot(c.x - q.x, c.z - q.z); if ((c.rt = (c.rt || 0) - dt) <= 0) { c.rt = .5; c.goal = Heat.route(c, q); } to = c.goal; go = Math.min(14, Math.max(4, (far - 6) * 1.4)); loud = Math.min(loud, d);
        if (far < 13 || c.stk > 2 && far < 45) c.halt = 1;
      }
      if (!Heat.roll(c, to.x, to.z, go, dt, d, this.cars)) continue;
      if (c.men) { c.v = damp(c.v, 0, 8, dt); c.st = 0; } if (c.bye) for (const l of c.m.userData.L) l.visible = false;
    }
    if (loud < 110 && !Heat.n && (this.si -= dt) < 0) { this.si = .42; Snd.tone(this.sf = this.sf === 640 ? 860 : 640, .4, { v: .07 * (1 - loud / 110), type: 'triangle' }); }
    for (const o of [...this.men]) { const e = this.on(o, all); this.man(o, e, e && Knife.where(e.a), dt, P); }
  },
  man(o, e, q, dt, P) {
    const c = o.patrol, home = this.cars.includes(c) && !c.bye && !c.dead;
    if (e && e.phase === 'held') {
      if (e.by === o) { Knife.thanks(e); if (e.ht > 2.2) { const d = this.walk(o, this.door(o, c), 2.2, dt); if (d < .9 || e.ht > 30) { hidePed(e.a); this.drop(o); return; } } else this.walk(o, e.a, 0, dt); }
      else this.walk(o, e.a, e.ht < 2.2 && Math.hypot(o.x - e.a.x, o.z - e.a.z) > 2.4 ? 3.4 : e.ht < 2.2 ? 0 : 2.2, dt, 2.2);
      return;
    }
    if (e) {
      const p = e.a; if (this.shoot(o, e, q, dt)) return;
      const d = this.walk(o, q, this.RUN, dt, 1);
      /* right under them or over them, on a stair or a bridge: they find the way up after a moment */
      if (d < 2 && Math.abs(q.y - o.y) >= 1.6) { if ((o.lvl = (o.lvl || 0) + dt) > 1.5) { o.lvl = 0; o.y = groundY(q.x, q.z, q.y + .5); } } else o.lvl = 0;
      /* One officer alone can't stop somebody in the middle of a big spree. Two can. */
      if (d < 1.7 && Math.abs(q.y - o.y) < 1.6 && !(e.stab > 0) && (!(e.high && e.left > 0) || p.rag || this.round(p) >= this.PACK)) this.arrest(e, o); return;
    }
    /* nobody left to chase: back to the car */
    o.ft = (o.ft || 0) + dt; const d = home ? this.walk(o, this.door(o, c), this.pace(o, c), dt) : this.walk(o, { x: o.x + Math.sin(o.a) * 5, z: o.z + Math.cos(o.a) * 5 }, 1.6, dt);
    if (home && d < .9 || Math.hypot(o.x - P.x, o.z - P.z) > 100 || o.ft > (home ? 45 : 12) || o.ft > 14 && !inView(o.x, o.z)) this.drop(o);
  },
  /* where to get in: beside the front seats, on the side that is nearer and free. The middle of a car is no place to walk to. */
  door(o, c) {
    let b = null, l = 1e9; const s = Math.sin(c.a), k = Math.cos(c.a);
    for (const u of [-1, 1]) for (const f of [.4, -1.2]) { const x = c.x + k * 1.75 * u + s * f, z = c.z - s * 1.75 * u + k * f, d = Math.hypot(x - o.x, z - o.z) + (solidAt(x, z, .36) ? 60 : 0) + (f < 0 ? 1.5 : 0) + (o.at === u * 2 + f ? 0 : .8); if (d < l) { l = d; b = { x, z, k: u * 2 + f }; } }
    o.at = b.k; return b;
  },
  pace: (o, c) => Math.hypot(o.x - c.x, o.z - c.z) > 20 ? 4.6 : 2.8,
  /* Somebody who has killed that many, or has a gun (e.gun, shootings.js), gets no more warnings: they stop, aim and fire until the knife is on the ground. Then it is cuffs like for anybody else. */
  shoot(o, e, q, dt) {
    const p = e.a, d = Math.hypot(q.x - o.x, q.z - o.z); o.cd -= dt; if (e.n <= this.SHOOT && !e.gun && !e.fought || p.rag || p.out || d > 24 || d < (e.fought ? .6 : 1.5) || Math.abs(q.y - o.y) > 3 || !Heat.see(o.x, o.z, q.x, q.z)) return false;
    if (!e.told2) { e.told2 = 1; Dispatch.shout(`Drop the ${e.gun ? 'gun' : 'knife'}! Drop it!`); }
    o.a += angDiff(o.a, Math.atan2(q.x - o.x, q.z - o.z)) * Math.min(1, dt * 9); o.v = damp(o.v || 0, 0, 10, dt); o.y = damp(o.y, groundY(o.x, o.z, o.y + .5), 14, dt); o.m.position.set(o.x, o.y + .03, o.z); o.m.rotation.y = o.a; o.m.userData.walk(0, 1);
    if (o.cd > 0 || Math.abs(angDiff(o.a, Math.atan2(q.x - o.x, q.z - o.z))) > .15) return true; o.cd = rnd(.6, 1.1);
    const from = V3(o.x + Math.sin(o.a) * .6, o.y + 1.38, o.z + Math.cos(o.a) * .6), D = V3(q.x, q.y + 1.15, q.z).sub(from).normalize(), hit = Math.random() < clamp(1 - d / 36, .3, .8) * (e.gun && (p.gv || 0) > 1 ? .6 : 1); if (!hit) { D.x += rnd(-.07, .07); D.z += rnd(-.07, .07); }
    if (e.gun) Shooting.shotAt(e, o);
    Law.tracer(from, D, hit ? d : d + 12); if (Math.hypot(o.x - Game.P.x, o.z - Game.P.z) < 80) Arms.noise(o.gun); if (!hit) return true;
    this.struck(e, D); return true;
  },
  /* a round that hit the attacker, from an officer or from somebody who shoots back (owners.js). Three put them on the ground, six somebody with a gun, who keeps moving. */
  struck(e, D) {
    const p = e.a; if (p.rag || !p.r) return; Impact.hit(p.x, p.y, p.z, 'legs', 50, D); if ((e.shot = (e.shot || 0) + 1) < (e.high ? 14 : e.gun ? 6 : 3)) return;
    Knife.release(e); e.phase = 'run'; e.left = 0; e.big = false; e.aim = false; e.shot = 0; p.run = 3; Folk.fall(p, D, 4, 0);
  },
  /* and one that hit an officer. Enough of them and the officer is dead. */
  hit(o, dmg, D, e) {
    if (!this.men.includes(o)) return; Impact.hit(o.x, o.y, o.z, 'chest', dmg, D); o.hp -= dmg; o.cd = Math.max(o.cd, .3); if (Math.hypot(o.x - EYE.p.x, o.z - EYE.p.z) < 60) Snd.play('hit'); if (o.hp > 0) return;
    Folk.body(o.m.userData.w, 'c' + Math.random(), o.x, o.y, o.z, o.a, D, 4, { up: 1.2 }); Arms.drop(o.x, o.z, Game.save.items[o.gun] ? 'ammo' : o.gun);
    if (o.patrol) o.patrol.lost = (o.patrol.lost || 0) + 1; this.drop(o); e.cops = (e.cops || 0) + 1; e.want = (e.want || 1) + 1; e.wait = Math.min(e.wait, 3 * this.WAIT);
    if (Math.hypot(o.x - Game.P.x, o.z - Game.P.z) < 110) { Dispatch.shout('Officer down! Officer down!'); UI.toast('Officer down', 'More police are on the way.', 2.6); }
  },
  arrest(e, o) {
    const p = e.a, b = p.rag; if (b) { const q = b.P[0]; p.rag = null; Object.assign(p, { x: q.x, z: q.z, y: groundY(q.x, q.z, q.y), h: -1, gv: 0 }); Phys.gone(b); }
    Knife.release(e); Object.assign(p, { fl: 0, flee: 0, run: 0, trip: null, cross: null, out: 0, f: 1 }); p.act = (q, dt) => Knife.act(q, dt); e.phase = 'held'; e.by = o; e.ht = 0;
    if (Math.hypot(p.x - Game.P.x, p.z - Game.P.z) < 70) { Snd.play('good'); UI.toast('Arrested', e.n > 1 ? `The police have them, after ${e.n} people.` : `The police have the one with the ${e.gun ? 'gun' : 'knife'}.`, 3.4); }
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
    if (typeof Chase !== 'undefined' && sp > 0) g = Chase.to(o, q); // pursuit.js
    const a = Math.atan2(g.x - o.x, g.z - o.z) + (o.turn > 0 ? 1.2 * o.side : 0); o.turn = (o.turn || 0) - dt; const l = d > stop ? Math.min(sp * dt, g === q ? Math.max(0, d - stop) : Math.hypot(g.x - o.x, g.z - o.z)) : 0, n = { x: o.x + Math.sin(a) * l, z: o.z + Math.cos(a) * l, y: o.y + .1 };
    for (const k of this.men) if (k !== o) { const x = n.x - k.x, z = n.z - k.z, r = Math.hypot(x, z); if (r < .8 && r > .01) { n.x += x / r * (.8 - r) * .5; n.z += z / r * (.8 - r) * .5; } }
    for (const k of this.cars) if (Math.abs(k.v) < 1 && Math.hypot(k.x - n.x, k.z - n.z) < 4) pushBox(n, .3, { x: k.x, z: k.z, w: .92, d: 2.25, c: Math.cos(k.a), s: Math.sin(k.a) });
    if (collide(n, .32) && !(o.turn > 0) && l > 0 && Math.hypot(n.x - o.x, n.z - o.z) < l * .5) { o.turn = .7; if (Math.random() < .4) o.side *= -1; }
    const v = Math.hypot(n.x - o.x, n.z - o.z) / Math.max(dt, .001); o.x = n.x; o.z = n.z; o.y = damp(o.y, groundY(o.x, o.z, o.y + .5), 14, dt); o.a += angDiff(o.a, a) * Math.min(1, dt * 9); o.v = damp(o.v || 0, v, 8, dt);
    o.m.position.set(o.x, o.y + .03, o.z); o.m.rotation.y = o.a; o.m.userData.walk(clamp(o.v / 3.2, 0, 1.5)); return d;
  },
  /* where a car that is done drives: on along the streets, on the right, from one to the next. The point it steers for runs ahead of it. */
  off(c) {
    let g = c.go; const x = c.x + Math.sin(c.a) * 10, z = c.z + Math.cos(c.a) * 10;
    if (!g) { const f = roadAt(c.x, c.z, 14); if (!f || !f.r.c) return { x, z }; g = c.go = { r: f.r, s: f.s, d: oneWay(f.r) || (Math.cos(f.r.ang(f.s) - c.a) < 0 ? -1 : 1) }; }
    const at = () => g.r.pos(clamp(g.s, 0, g.r.len), oneWay(g.r) ? 0 : g.d * Math.min(2, g.r.w * .5)); let p = at();
    for (let k = 0; k < 8 && Math.hypot(p.x - c.x, p.z - c.z) < 9; k++) { g.s += g.d * 2; if (g.s < 0 || g.s > g.r.len) { g.s = clamp(g.s, 0, g.r.len); if (!carryOn(g, 20, r => r.c > 0 && r.c < 6)) { c.go = null; c.lost = (c.lost || 0) + 1; return { x, z }; } } p = at(); }
    if (Math.hypot(p.x - c.x, p.z - c.z) > 26) c.go = null; return p;
  },
  /* It drives until nobody could see it any more, as far as other cars are drawn. One that got stuck somewhere goes once nobody looks. */
  away: (c, d) => d > 235 || d > 130 && !inView(c.x, c.z) || c.ft > 60 && d > 40 && !inView(c.x, c.z),
  /* for the maps: red whoever is stabbing people, blue the police */
  dots() {
    const L = [], cop = o => { if (!o.dead) L.push({ x: o.x, z: o.z, c: '#2f8bff', r: o.m?.userData.gun ? 4 : 6 }); }; for (const c of [...this.cars, ...Heat.cops]) cop(c); for (const o of [...this.men, ...Law.a]) cop(o);
    for (const e of Knife.L) if (!e.over && e.phase !== 'held') { const q = Knife.where(e.a); L.push({ x: q.x, z: q.z, c: '#ff2a3c', r: 7, edge: 1 }); } return L;
  },
  scrap(c) { const i = this.cars.indexOf(c); if (i >= 0) this.cars.splice(i, 1); disposeTree(c.m); },
  drop(o) { const i = this.men.indexOf(o); if (i >= 0) this.men.splice(i, 1); disposeTree(o.m); },
  wipe() { if (!this.cars.length && !this.men.length) return; for (const o of [...this.men]) this.drop(o); for (const c of [...this.cars]) this.scrap(c); },
  turn() { Law.a.push(...this.men); Heat.cops.push(...this.cars); for (const c of this.cars) { c.bye = 0; c.ft = 0; } this.men = []; this.cars = []; for (const e of Knife.L) e.want = 0; }
};
{
  const hurt = Law.hurt; Law.hurt = function (o, ...a) { if (Posse.men.includes(o)) { if (typeof Gates !== 'undefined' && Gates.mute) { Posse.hit(o, a[0], a[1], { wait: 0 }); return; } Posse.turn(); } return hurt.call(this, o, ...a); };
  const car = Hit.car; Hit.car = function (h, ...a) { if (Posse.cars.includes(h.q)) Posse.turn(); return car.call(this, h, ...a); };
}
