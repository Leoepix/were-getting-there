/* nightdump.js: Nunzio's tire runs. Load a van, find a road nobody uses, roll the tires out before anybody sees, and get clear.
   The piles stay on the map until you clean them up, which pays too. Needs s10() from streetlife.js. */
'use strict';
const DUMPS = {
  ferry: { n: 'Penrose Ferry Road', hood: 'Eastwick', x: -1242, z: 1952, re: /Penrose Ferry/, k: 7, pay: 190, d: 'Dead end by the marsh. The only traffic is geese.' },
  milnor: { n: 'Milnor Street', hood: 'Bridesburg', x: 2229, z: -1764, re: /Milnor/, k: 8, pay: 260, d: 'One block of fence between the highway and the river.' },
  allegheny: { n: 'The end of Allegheny Avenue', hood: 'Port Richmond', x: 1652, z: -917, re: /Allegheny/, k: 9, pay: 300, d: 'Where the avenue runs out. Truckers cut through, so keep an eye open.' },
  hog: { n: 'Hog Island Road', hood: 'Behind the airport', x: -2770, z: 2895, re: /Hog Island/, k: 12, pay: 420, d: 'A mile of nothing, with planes over it. Far, but nobody’s ever there.' }
};
Object.values(DUMPS).forEach(CityScale.spot);
const tireGeo = g => g.add('torus', 0, 0, 0, .37, .37, 1.15, '#1b1c1f', { rx: Math.PI / 2 });
const TireRun = {
  yard: null, run: null,
  init() {
    const w = 11, d = 7, q = siteOnRoad(39.9085, -75.2210, w, d, /Essington|Passyunk|Lindbergh|61st/); if (!q) return; const G = new T3.Group(), g = new GB(), R = new RNG(77);
    g.box(0, .03, -3.5, w - .4, .05, 6.6, '#4a4743'); g.bx(-2.6, 0, -4.7, 4.8, 3.1, 3.6, '#7a8a8e'); g.box(-2.6, 3.2, -4.6, 5.2, .18, 4, '#4f5a5e'); g.box(-3.4, 1.3, -2.88, 1.1, 2.3, .05, '#39424a'); g.box(-1.5, 1.7, -2.88, 1.5, 1, .05, '#e8d9a0', { glow: .6 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < R.i(4, 8); j++) g.add('torus', 1.5 + (i % 3) * 1.15, .16 + j * .26, -5.6 + (i / 3 | 0) * 1.25, .42, .42, 1.2, '#1c1d20', { rx: Math.PI / 2 }); G.add(g.mesh());
    const s = panel(signTex('NUNZIO’S USED TIRES', { bg: '#e0b02a', ink: '#17181c', center: true, w: 512, h: 96 }), 4.4, .82, .7); s.position.set(-2.6, 3.8, -2.7); G.add(s);
    const m = kitPerson({ seed: 611, body: 'm', plain: 1, hat: 'cap', shirt: '#4a5a3a' }); m.position.set(.2, .05, -1.5); G.add(m);
    const P = addPlace({ ...q, G, w, d, cols: [[-2.6, -4.7, 2.4, 1.8], [2.65, -5, 1.75, 1.2]], B: { staff: [], mark: [.2, .8] }, shop: 1, own9: 'tires', npcs: [{ m, line: '“I don’t know where they go. That’s the whole service.”', base: 0 }] }), p = L2W(P, .2, .4); this.yard = { P, x: p.x, z: p.z, r: ROADS[q.r], s: q.s, sd: q.sd };
    for (const id in DUMPS) { const D = DUMPS[id], f = siteOnRoad([D.x, D.z], 0, 6, 3, D.re); D.id = id; const r = ROADS[f.r]; D.sx = f.x + Math.sin(f.ry) * .5; D.sz = f.z + Math.cos(f.ry) * .5; const c = r.pos(f.s, f.sd * (r.w - 1.6)); D.rx = c.x; D.rz = c.z; D.ry = f.ry; }
    this.piles();
  },
  /* the piles you have left, as real things on the map */
  piles() { for (const id in DUMPS) { const D = DUMPS[id], n = s10().dump[id] || 0; if (D.p && (!n || D.pn !== n)) { Props.rm(D.p); D.p = null; } if (n > 0 && !D.p && D.sx !== undefined) { D.pn = n; const R = new RNG(id.length * 31 + n); D.p = Props.add(D.sx, D.sz, 160, () => { const g = new GB(); for (let i = 0; i < Math.min(18, n); i++) { const a = R.r(0, TAU), q = R.r(0, 1.5); g.add('torus', Math.cos(a) * q, .15 + (i % 4) * .2, Math.sin(a) * q, .37, .37, 1.15, '#1b1c1f', { rx: Math.PI / 2 + R.r(-.35, .35), rz: R.r(-.3, .3) }); } return g.mesh(); }, { col: [[0, 0, 1.3, 1.3]] }); } } },
  card() {
    const S = s10().dump, late = W.day < .24 || W.day > .8; UI.card(`<h2>Nunzio’s Used Tires</h2><p class="lead">“The city wants four dollars a tire to take ’em. I want to give YOU the four dollars.”</p><p>Take the van out, dump the load, and don’t be seen doing it. Anybody passing by fills the meter. If somebody calls it in, lose the patrol cars and you still get paid.</p><div class="list">${Object.keys(DUMPS).map(k => { const D = DUMPS[k]; return `<button data-k="${k}"><span><b>${esc(D.n)}</b><br><small>${esc(D.hood)} · ${D.k} tires. ${esc(D.d)}${S[k] ? ' <i>Your last load’s still there.</i>' : ''}</small></span><em>${$n(D.pay * (late ? 1.25 : 1))}</em></button>`; }).join('')}</div><p class="dim">${late ? 'After dark pays a quarter more, and there are fewer people around.' : 'After dark pays a quarter more.'} Feeling bad about it? Go back to any pile and haul it away.</p><div class="row"><button id="mx">I’m good</button></div>`);
    $('mx').onclick = () => UI.card(null); $('card').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { UI.card(null); this.start(b.dataset.k); });
  },
  start(id) {
    if (Miss.busy() || Combat.on) return; const D = DUMPS[id], Y = this.yard, G = Game, p = Y.r.pos(Y.s, Y.sd * (Y.r.w - 1.6)); Heat.wipe(); lendCar('hauler', '#e8e6df', p.x, p.z, Y.r.ang(Y.s) + (Y.sd > 0 ? Math.PI : 0));
    const g = new GB(), load = new T3.Group(); for (let i = 0; i < 6; i++) g.add('torus', i % 2 ? .4 : -.4, 2.3 + (i / 4 | 0) * .24, -.4 + (i % 4 / 2 | 0) * .9, .37, .37, 1.15, '#1b1c1f', { rx: Math.PI / 2 }); load.add(g.mesh()); G.veh.m.add(load);
    const J = this.run = { D, id, left: D.k, seen: 0, st: 'drive', pay: Math.round(D.pay * (W.day < .24 || W.day > .8 ? 1.25 : 1)), called: 0, out: 0, load, cd: 0 };
    Miss.start({ n: 'Tire run', color: '#e0b02a', txt: '', upd: dt => this.update(dt), off: () => { this.run = null; }, fail: w => { lendBack(); if (J.left < D.k) { s10().dump[id] = Math.min(18, (s10().dump[id] || 0) + D.k - J.left); this.piles(); } UI.toast('Tire run: not this time', (w || '') + ' Nunzio’s got more tires.', 5); } });
    Miss.go({ n: D.n, txt: `Drive the load to ${D.n}`, x: D.rx, z: D.rz, r: 9, fn: () => { J.st = 'dump'; Miss.go({ txt: '', n: D.n }); UI.toast('This is the spot', 'Stop and press E to roll them out. Wait if somebody’s coming.', 5); } }); UI.say('Nunzio', 'Lights off, radio off, and if anybody asks, you’re an artist.');
  },
  /* how exposed you are: moving cars and people who are close and have a clear view */
  eyes(P) { let n = 0; for (const c of Cars.a) if (c.r && !c.parked) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < 36 && !solidBetween(P.x, P.z, c.x, c.z)) n += 1.2 - d / 36; } for (const p of Peds.a) if (p.r && !p.rag) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 26 && !solidBetween(P.x, P.z, p.x, p.z)) n += .8 - d / 40; } return Math.min(2.4, n); },
  toss() {
    const J = this.run, P = Game.P, D = J.D; if (!J || J.st !== 'dump' || J.cd > 0) return; J.cd = .55; J.left--; J.hot = 1.3; const g = new GB(); tireGeo(g); const m = g.mesh(), v = Game.veh, a = v ? v.h : P.yaw, x = v ? P.x + Math.sin(a) * 3.1 : P.x - Math.sin(a) * .8, z = v ? P.z + Math.cos(a) * 3.1 : P.z - Math.cos(a) * .8, dx = D.sx - x, dz = D.sz - z, l = Math.hypot(dx, dz) || 1;
    Phys.piece(m, x, P.y + 1.3, z, { vx: dx / l * 2.4 + rnd(-1, 1), vz: dz / l * 2.4 + rnd(-1, 1), vy: 2, wy: rnd(-4, 4), r: .36, h: .13, bounce: .55, fric: 1.4, life: 90 }); Snd.play('throw'); if (J.left === (D.k >> 1)) J.load.visible = false;
    if (J.left <= 0) { J.st = 'leave'; const S = s10().dump; S[J.id] = Math.min(18, (S[J.id] || 0) + D.k); UI.toast('That’s the load', 'Now get away from here.', 3); Snd.play('good'); }
  },
  update(dt) {
    const J = this.run, M = Miss.on, P = Game.P, D = J.D, v = Game.veh; J.cd -= dt; J.hot = Math.max(0, (J.hot || 0) - dt); J.out = v && v.mot === 'hauler' ? 0 : J.out + dt; if (J.out > 45) { Miss.fail('You lost the van.'); return false; } if (v && v.hp <= 0) { Miss.fail('The van’s done.'); return false; } if (J.st === 'drive') { M.bar = null; return; }
    const d = Math.hypot(P.x - D.rx, P.z - D.rz);
    if (J.st === 'dump') {
      const e = J.hot > 0 ? this.eyes(P) : 0; J.seen = clamp(J.seen + (e > .1 ? e * .2 : -.09) * dt); M.bar = J.seen; M.txt = d > 34 ? 'Go back to the spot' : e > .1 ? 'Somebody can see you! Stop' : `${J.left} tire${J.left === 1 ? '' : 's'} left`; if (d > 170) { Miss.fail('You drove off with the load.'); return false; }
    } else {
      M.bar = J.seen || null; M.txt = Heat.n ? 'Lose the patrol cars' : d < 150 ? 'Get clear of the area' : ''; if (!Heat.n && d >= 150) { const pay = J.pay, id = J.id; Miss.end(); setTimeout(() => { lendBack(); this.piles(); }, 60); Snd.play('win'); Game.earn(pay, 'Nunzio pays cash'); UI.toast('Clean getaway', 'The street’s not clean. You are.', 4); Game.save.stats.tires = (Game.save.stats.tires || 0) + D.k; Game.store(); return false; }
    }
    if (J.seen >= 1 && !J.called) { J.called = 1; Heat.add(2, 'Illegal dumping'); UI.toast('Somebody called it in', J.left ? 'Finish up or run for it.' : 'Lose them, then get paid.', 4); }
  },
  clean(id) { const D = DUMPS[id], n = s10().dump[id] || 0; if (!n) return; UI.fade(() => { delete s10().dump[id]; this.piles(); Snd.play('win'); Game.earn(20 + n * 5, 'Hauled away'); Game.heal(15, true); UI.toast(`${n} tires, gone`, `${D.n} looks like somebody cares about it.`, 4); Game.store(); }, 'Two hours and one bad back later', .5); }
};
PLACEHOOK.push(() => TireRun.init());
INTER.push((add, a, m, P) => {
  if (m !== 'street' || Under() || Home.in || Combat.on) return; const J = TireRun.run, v = Game.veh, slow = !v || Math.abs(v.v) < 2;
  if (J) { if (J.st === 'dump' && slow && Math.hypot(P.x - J.D.rx, P.z - J.D.rz) < 34) a.push([-50, `Roll one out (${J.left} left)`, () => TireRun.toss()]); return; }
  if (v || Miss.on) return; const Y = TireRun.yard; if (Y) add(Y.x, Y.z, 3.2, 'Ask Nunzio about work', () => TireRun.card(), -1); for (const id in DUMPS) if (DUMPS[id].p) add(DUMPS[id].sx, DUMPS[id].sz, 3.6, 'Haul these tires away', () => TireRun.clean(id));
});
