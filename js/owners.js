/* owners.js: some people on the street own a gun, and a few of those carry it and shoot back when you attack somebody near them.
   Nobody counts gun owners by street or neighborhood: Pennsylvania law bars a registry (18 Pa.C.S. 6111.4). What is known is how many adults own one by kind of place:
   20% in cities, 30% in suburbs, 47% in the country (Pew Research Center, June 2023, see SOURCES.md). The zones of the map are sorted into those kinds; EDGE, the parts of the
   city with yards and driveways, is half way between the first two and is our own guess. CARRY is a game rule: where p percent own one, each owner has half of p percent to have it on them.
   So 3 in 100 owners means 1.5% each; 20 in 100 means 10% each, 2 people in 100. In a room they aim at whoever attacked (room-world.js). Run node --test raw/rig/owners.test.cjs. */
'use strict';
const Owners = {
  CITY: .20, EDGE: .25, SUB: .30, RURAL: .47, CARRY: .5, SEE: 18, HEAR: 30, REACH: 34, MAG: 7, ALL: 0, L: [], down: [],
  edge: new Set(['Mayfair', 'Tacony', 'Oxford Circle', 'Rhawnhurst', 'Lawncrest', 'Eastwick', 'Roxborough', 'East Falls', 'Mount Airy', 'Chestnut Hill', 'Overbrook Farms']),
  suburb: new Set(['Upper Darby', 'Darby', 'Drexel Hill', 'Lansdowne', 'Media', 'Springfield', 'Swarthmore', 'Havertown', 'Broomall', 'Newtown Square', 'Ardmore', 'Narberth', 'Bryn Mawr', 'Villanova', 'Wayne', 'Bala Cynwyd', 'Gulph Mills', 'King of Prussia', 'Conshohocken', 'Norristown', 'Bridgeport', 'Pennsauken', 'Collingswood', 'Haddonfield', 'Cherry Hill', 'Lindenwold']),
  country: new Set(['Lancaster County', 'Susquehanna River', 'Cumberland Valley', 'The Ridge and Valley', 'Allegheny Front', 'Laurel Highlands']),
  /* the share of people in this zone who own a gun, and how many of those have it with them */
  rate(n) { return this.country.has(n) ? this.RURAL : this.suburb.has(n) ? this.SUB : this.edge.has(n) ? this.EDGE : this.CITY; },
  carry(n) { return this.rate(n) * this.CARRY; },
  /* decided once for everybody, the first time it matters */
  has(p) {
    if (p.gunId !== p.spawnId) { const n = hoodAt(p.x, p.z).n; p.gunId = p.spawnId; p.owner = Math.random() < this.rate(n); p.gun = p.owner && Math.random() < this.carry(n); }
    return p.gun || !!this.ALL;
  },
  quiet: () => Combat.on || Final.on || Sand.dead > 0 || Talk.on || Miss.on && Miss.on.race,
  of(p) { return this.L.find(e => e.p === p); },
  able: p => p.r && !p.rag && !p.out && !p.act && !p.remote && !p.trip?.T && p.f > .5,
  /* you attacked somebody: whoever has a gun and saw or heard it draws */
  look(gun) {
    if (Net.guest || Under() || !outside() || this.quiet()) return; const P = Game.P, r = gun ? this.HEAR : this.SEE;
    for (const p of Peds.a) if (this.able(p) && Math.hypot(p.x - P.x, p.z - P.z) < r && Math.abs(p.y - P.y) < 6 && this.has(p) && Heat.see(p.x, p.z, P.x, P.z)) this.draw(p);
  },
  /* Somebody starts shooting at people. Whoever has a gun on them and is near enough shoots at that one, not at you, and the police leave them be.
     The chance is the same as above (carry), and every further shooter there has been adds as much again. */
  stand(foe) {
    if (Net.guest || Combat.on) return; const q = foe.a; this.heard = Math.min(8, (U.time.value - (this.lastFoe ?? -999) < 240 ? this.heard || 0 : 0) + 1); this.lastFoe = U.time.value;
    for (const p of Peds.a) if (p !== q && this.able(p) && !this.of(p) && Math.hypot(p.x - q.x, p.z - q.z) < this.HEAR && Math.abs(p.y - q.y) < 6 && (this.ALL ? Math.random() < .5 : this.has(p) || Math.random() < this.carry(hoodAt(p.x, p.z).n) * this.rate(hoodAt(p.x, p.z).n) * (this.heard - 1)) && Heat.see(p.x, p.z, q.x, q.z)) this.draw(p, foe);
  },
  live: e => Knife.L.includes(e) && !e.over && e.phase !== 'held' && !e.a.rag && !!e.a.r,
  draw(p, foe = null) {
    const g = new GB(); GUNM.pistol(g); const e = { p, foe, id: p.spawnId, t: 0, cd: rnd(1, 1.6), n: this.MAG, lost: 0, aim: 0, m: g.mesh(MAT.vc, false) }; W.city.add(e.m); this.L.push(e);
    Object.assign(p, { trip: null, cross: null, way: null, via: null, fear: null, go: 0, st: 0, fl: 0, flee: 0, run: 0, dare: 0, stay: 1 });
    p.act = (q, dt) => this.act(q, dt); p.armed = () => { const o = this.of(p); return o ? gait(p.gv || 0, o.aim ? 4 : 3) : gait(p.gv || 0); };
    if (!foe && !this.told) { this.told = 1; UI.toast('Somebody has a gun', 'They’re shooting back. Get out of sight.', 3); }
  },
  act(p, dt) {
    const e = this.of(p); if (!e) { p.act = null; return false; } if (e.foe && !this.live(e.foe)) { this.end(e); return false; } const P = e.foe ? e.foe.a : Game.P, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz); e.t += dt; e.cd -= dt;
    const sees = d < this.REACH && Math.abs(P.y - p.y) < 6 && Heat.see(p.x, p.z, P.x, P.z); e.lost = sees ? 0 : e.lost + dt;
    p.gv = damp(p.gv || 0, 0, 10, dt); const a = angDiff(p.a, Math.atan2(dx, dz)); if (sees) p.a += clamp(a, -7 * dt, 7 * dt); e.aim = sees && e.t > .5 && (e.foe ? !Combat.on : !this.quiet());
    /* out of sight, or out of rounds: they get away too */
    if (e.lost > 4 || e.n <= 0 && e.cd <= 0 || !e.foe && Sand.dead > 0) { this.end(e); return false; }
    if (e.aim && e.n > 0 && e.cd <= 0 && Math.abs(a) < .15) { e.cd = rnd(.8, 1.4); e.n--; if (e.foe) this.aid(e, d); else this.fire(p, d); } drawStreetPed(p); return true;
  },
  /* one round at the attacker */
  aid(e, d) {
    const p = e.p, q = e.foe.a, o = V3(p.x + Math.sin(p.a) * .6, p.y + 1.38, p.z + Math.cos(p.a) * .6), D = V3(q.x, q.y + 1.15, q.z).sub(o).normalize(), hit = Math.random() < clamp(.5 - d / 90, .15, .45); if (!hit) { D.x += rnd(-.09, .09); D.z += rnd(-.09, .09); }
    Law.tracer(o, D, hit ? d : d + 12); if (Math.hypot(p.x - EYE.p.x, p.z - EYE.p.z) < 110) Arms.noise('pistol'); if (hit) Posse.struck(e.foe, D);
  },
  /* one round. They are no marksmen: it can miss, hit a wall, your car or you */
  fire(p, d, why = 'Somebody shot back') {
    const P = Game.P, v = Game.veh, sp = v ? Math.abs(v.v) : Math.hypot(P.kx || 0, P.kz || 0), o = V3(p.x + Math.sin(p.a) * .6, p.y + 1.38, p.z + Math.cos(p.a) * .6), D = V3(P.x - o.x, P.y + (v ? .85 : 1.15) - o.y, P.z - o.z).normalize(), s = .06 + d * .0012 + sp * .003 + (Game.save.easy ? .03 : 0);
    D.x += rnd(-s, s); D.y += rnd(-s, s) * .7; D.z += rnd(-s, s); D.normalize(); const h = Hit.me(o, D, 60); Law.tracer(o, D, h ? h.t : Math.min(60, d + 14)); Arms.noise('pistol'); if (!h) return;
    Game.killed = why; if (h.kind === 'mine') { Boom.mine(v, 8); if (h.part === 'cabin') Law.wound(9); } else Law.wound(14 * (h.part === 'head' ? 2 : h.part === 'legs' ? .7 : 1)); if (!Sand.dead) Game.killed = '';
  },
  /* put away: off they go, away from you */
  end(e, still) { this.L = this.L.filter(q => q !== e); disposeTree(e.m); const p = e.p; if (p.spawnId !== e.id || !p.r) return; p.act = null; p.armed = null; p.stay = 0; if (still || p.rag) return; if (e.foe) { p.st = 0; p.ck = 0; return; } p.gun = false; Panic.scare(p, Panic.me || { me: 1, gun: 0, t: 0 }); },
  clear() { for (const e of [...this.L]) this.end(e, true); this.down = []; },
  tick(dt) {
    if (Net.guest) { this.clear(); return; }
    for (const e of [...this.L]) { if (!e.p.r || e.p.spawnId !== e.id || e.p.rag) { this.end(e, true); continue; } this.pose(e); }
    /* knocked over by you, and back on their feet */
    this.down = this.down.filter(o => { const p = o.p; if ((o.t += dt) > 12 || !p.r || p.spawnId !== o.id) return false; if (p.rag) return true; if (this.able(p) && !this.quiet() && Math.hypot(p.x - Game.P.x, p.z - Game.P.z) < this.HEAR) this.draw(p); return false; });
    if (!this.L.length && !Panic.me) this.told = 0;
  },
  /* The gun follows the hand: held where officers hold theirs (law.js), moved by the elbow and shoulder angles of codes 3 and 4 in kit.js. */
  pose(e) {
    const p = e.p, k = p.sc || 1, el = e.aim ? .16 : 1.22, sh = e.aim ? 1.36 : .08, turn = (y, z, y0, a) => [y0 + (y - y0) * Math.cos(a) + z * Math.sin(a), -(y - y0) * Math.sin(a) + z * Math.cos(a)];
    const l = !e.aim && running(gait(p.gv || 0)) ? LEAN : 0, [y1, z1] = turn(.8, .03, JOINT.el, el), [y2, z2] = turn(y1, z1, JOINT.sh, sh), [y, z] = turn(y2, z2, JOINT.hip, -l), s = Math.sin(p.a), c = Math.cos(p.a), f = z * k, r = -(.235 + (p.wide || 0)) * k;
    e.m.visible = p.f > .3; e.m.position.set(p.x + s * f + c * r, p.y + .04 + y * k, p.z + c * f - s * r); e.m.rotation.set(el + sh - l - Math.PI / 2, p.a + Math.PI, 0, 'YXZ'); e.m.scale.setScalar(k);
  }
};
{
  /* before the rest of them run (panic.js) */
  const raise = Panic.raise; Panic.raise = function (gun) { Owners.look(gun); return raise.call(this, gun); };
  const hurt = Folk.hurt; Folk.hurt = function (p, dmg, d, f, part, down, remote) {
    const e = Owners.of(p), mine = !remote && !p.remote && p.r && !p.rag && !Knife.of(p), id = p.spawnId, x = p.x, z = p.z; if (mine) Owners.has(p);
    const r = hurt.apply(this, arguments); if (!mine) return r;
    if (e?.foe && p.r) e.foe = null; // attack them and they turn on you
    if (!p.r) { if (e) { Owners.end(e, true); Arms.drop(p.dx ?? x, p.dz ?? z, Game.save.items.pistol ? 'ammo' : 'pistol'); } }
    else if (p.rag) { if (e) Owners.end(e, true); if (p.gun || Owners.ALL) Owners.down.push({ p, id, t: 0 }); } else if (e) e.cd = Math.max(e.cd, .5);
    return r;
  };
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode === 'street') Owners.tick(dt); };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (Owners.L.length && this.mode !== 'street' && !Aboard.on()) Owners.clear(); };
  const sky = DevUI.sky; DevUI.sky = function () {
    const base = sky.call(this); if (!Dev.on) return base; const n = hoodAt(Game.P.x, Game.P.z).n, pc = v => +(v * 100).toFixed(1);
    return base + this.h(`Guns in ${esc(n)}: ${pc(Owners.rate(n))}% own one, ${pc(Owners.rate(n) * Owners.carry(n))}% carry`) + this.seg([this.b('As it is', () => { Owners.ALL = 0; }, !Owners.ALL), this.b('Everybody carries', () => { Owners.ALL = 1; }, !!Owners.ALL)]);
  };
}
