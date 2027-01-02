/* swat.js (after heavy.js): the SWAT vans that come from four stars, with four officers each.
   Plates and helmet take a quarter off every bullet (ARMOR); explosions, cars and fists count in full. Law.out lets the crew out, Law.mesh(5, seed, 'm4', 1) is one of them.
   Solo play only, like the helicopters and the tanks: rooms know two kinds of officers. Run node --test raw/rig/swat.test.cjs. */
'use strict';
const Swat = {
  HP: 420, ARMOR: .75, SHARE: .5, MOST: 4, told: 0,
  solo: () => !(typeof Net !== 'undefined' && Net.id),
  vans: () => Heat.cops.filter(c => c.swat && !c.bye && !c.dead).length,
  /* the next car that comes: the first one from four stars is a van, later about every second one, up to MOST at a time */
  next() { if (Heat.n < 4 || !this.solo()) return false; const n = this.vans(); return !n || n < this.MOST && Math.random() < this.SHARE; },
  /* what gets through the plates of a bullet */
  bullet: (o, dmg) => o.swat ? dmg * Swat.ARMOR : dmg,
  dress(c) { disposeTree(c.m); c.m = this.mesh(); c.m.position.set(c.x, c.y + .05, c.z); W.city.add(c.m); c.swat = 1; c.hp = this.HP; c.hb = this.parts(); if (!this.told) { this.told = 1; UI.toast('SWAT', 'Four to a van, and bullets do a quarter less to them.', 4); } return c; },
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
};
{
  const spawn = Heat.spawn; Heat.spawn = function (P, target, list = this.cops) { const n = list.length; spawn.call(this, P, target, list); if (list === this.cops && list.length > n && Swat.next()) Swat.dress(list.at(-1)); };
  const strike = Hit.strike; Hit.strike = function (h, dmg, ...a) { return strike.call(this, h, h.kind === 'cop' ? Swat.bullet(h.q, dmg) : dmg, ...a); };
  /* there is room for a van as soon as the fourth star is on, also when four patrol cars are here already */
  const units = Force.units; Force.units = function (n, dt) { const k = units.call(this, n, dt); return n >= 4 && Swat.solo() && !Swat.vans() ? Math.max(k, Heat.cops.filter(c => !c.bye && !c.dead).length + 1) : k; };
  const wipe = Heat.wipe; Heat.wipe = function () { wipe.call(this); Swat.told = 0; };
  const sky = DevUI.sky; DevUI.sky = function () { const base = sky.call(this); return Dev.on ? base + this.seg([this.b('Four stars: SWAT van', () => { sb().cops = 1; Heat.add(Math.max(0, 4 - Heat.n), 'You asked for it'); const n = Heat.cops.length; Heat.spawn(Game.P); const c = Heat.cops[n]; if (c && !c.swat) Swat.dress(c); })]) : base; };
}
