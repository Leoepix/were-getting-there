/* shootings.js: once in a while somebody on the street starts shooting. Every five minutes on the street the dice are thrown: three times in a hundred it happens, at some moment
   in the next five. It is one of the attacks of Knife (street-drama.js) with e.gun set, so police, arrests, panic, the map and "Stop all attacks" work the same:
   only how they attack is different. They keep their distance, aim, and may miss. Solo play only. Run node --test raw/rig/shootings.test.cjs. */
'use strict';
const Shooting = {
  EVERY: 300, CHANCE: .03, MORE: .3, MOST: 4, REACH: 13, HIT: .6, YOU: 15, t: 0, at: null,
  update(dt, P) {
    if (Net.id || Under() || Miss.on || Combat.on || Knife.L.length || Posse.cars.length || typeof Takeovers !== 'undefined' && Takeovers.active) return;
    if (this.t <= 0) { this.t = this.EVERY; this.at = Math.random() < this.CHANCE ? this.t * Math.random() : null; }
    this.t -= dt; if (this.at !== null && this.t <= this.at && this.start(P)) this.at = null;
  },
  /* mostly one, sometimes up to four */
  plan() { return Math.random() < this.MORE ? 2 + Math.floor(Math.random() * (this.MOST - 1)) : 1; },
  start(P, now) { const n = this.plan(); if (!(now ? Knife.force(P, n) : Knife.start(P, false, n))) return false; this.arm(Knife.e); return true; },
  arm(e) {
    const g = new GB(), p = e.a; GUNM.pistol(g); disposeTree(e.m); e.m = g.mesh(MAT.vc, false); W.city.add(e.m); Object.assign(e, { gun: 1, p, aim: false, jab: .9, fear: { p, gun: 1 } });
    p.armed = q => Knife.of(q) === e && e.phase !== 'held' ? gait(q.gv || 0, e.aim ? 4 : 3) : gait(q.gv || 0);
  },
  /* stand, turn and aim. True once they are on target. */
  face(p, q, dt) { p.gv = damp(p.gv || 0, 0, 10, dt); const a = angDiff(p.a, Math.atan2(q.x - p.x, q.z - p.z)); p.a += clamp(a, -7 * dt, 7 * dt); return Math.abs(a) < .15; },
  /* the first shot anybody hears is what makes them run */
  heard(e) { const p = e.a, d = Math.hypot(p.x - Game.P.x, p.z - Game.P.z); if (d < 110) Arms.noise('pistol'); Knife.alarm(p.x, p.z, e); if (!e.loud) { e.loud = 1; Posse.call(e); if (d < 110) UI.toast('Shots fired', 'Get out of sight. Red dot on the map.', 3.4); } },
  strike(e, dt) {
    const p = e.a, v = e.v, d = Math.hypot(v.x - p.x, v.z - p.z);
    if (d > this.REACH || !Heat.see(p.x, p.z, v.x, v.z)) { e.aim = false; e.jab = Math.max(e.jab, .5); Knife.close(p, v, e.n ? 5.4 : 2.7, dt); drawStreetPed(p); return true; }
    e.aim = true; const on = this.face(p, v, dt); if ((e.jab -= dt) <= 0 && on) {
      e.jab = rnd(.5, .9); const o = V3(p.x + Math.sin(p.a) * .6, p.y + 1.38, p.z + Math.cos(p.a) * .6), D = V3(v.x, v.y + 1.15, v.z).sub(o).normalize(), hit = Math.random() < this.HIT; if (!hit) { D.x += rnd(-.09, .09); D.z += rnd(-.09, .09); }
      Law.tracer(o, D, hit ? d : d + 12); this.heard(e); if (hit) { e.cuts = 9; Knife.cut(e, D.x, D.z); if (e.phase !== 'hunt' && e.phase !== 'you') e.aim = false; }
    }
    drawStreetPed(p); return true;
  },
  sees: (e, P) => e.n > 0 && !(e.calm > 0) && !Miss.on && !Combat.on && Math.hypot(P.x - e.a.x, P.z - e.a.z) < Shooting.YOU && Math.abs(P.y - e.a.y) < 3 && Posse.near(e.a) > 14 && Heat.see(e.a.x, e.a.z, P.x, P.z),
  /* a few rounds at you, as long as they can see you */
  you(e, P, dt) {
    const p = e.a, d = Math.hypot(P.x - p.x, P.z - p.z), see = d < 30 && Heat.see(p.x, p.z, P.x, P.z); if (!e.yt) { e.jab = 1; e.blind = 0; } e.yt += dt; e.blind = see ? 0 : e.blind + dt; e.aim = see;
    if (e.yt > 7 || e.blind > 1.5 || Posse.near(p) < 14 || Sand.dead > 0) { e.aim = false; e.calm = 15; if (e.left < 1) { Knife.flee(e); return false; } e.phase = 'hunt'; e.v = null; drawStreetPed(p); return true; }
    const on = this.face(p, P, dt); if ((e.jab -= dt) <= 0 && on && see && !Talk.on) { e.jab = rnd(.8, 1.3); Owners.fire(p, d, 'Somebody shot you'); this.heard(e); }
    drawStreetPed(p); return true;
  }
};
{
  for (const k of ['strike', 'you', 'sees']) { const f = Knife[k]; Knife[k] = function (e, ...a) { return e.gun ? Shooting[k](e, ...a) : f.call(this, e, ...a); }; }
  const tend = Knife.tend; Knife.tend = function (e = this.e) { if (!e.gun || Net.id || !e.a.r || e.a.spawnId !== e.id || e.a.rag || e.phase === 'held') return tend.call(this, e); if (e.phase === 'run') e.aim = false; Owners.pose(e); };
  /* put down for good, they leave the gun behind */
  const hurt = Folk.hurt; Folk.hurt = function (p) { const e = Knife.of(p), x = p.x, z = p.z, r = hurt.apply(this, arguments); if (e?.gun && !p.r) Arms.drop(p.dx ?? x, p.dz ?? z, Game.save.items.pistol ? 'ammo' : 'pistol'); return r; };
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode === 'street') Shooting.update(dt, this.P); };
  const sky = DevUI.sky; DevUI.sky = function () { const base = sky.call(this); if (!Dev.on) return base; return base + this.seg([this.b('Somebody starts shooting', () => { if (Net.id) { UI.toast('Solo play only', 'Leave the room first.', 2); return; } if (!Shooting.start(Game.P, true)) UI.toast('Nobody close enough', 'Try a busier street.', 2); })]); };
}
