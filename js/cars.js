/* cars.js — cars and motorbikes that differ, dealerships, body shops, the garage, stealing and carjacking, heat and patrol cars, street races.
   Every make and model here is invented. */
'use strict';
/* n name, s short, k model, t tier (n normal, l luxury), L half length; acc max brk turn r eye slip drag are what the driving uses, tough is how well it takes a hit */
const MOTORS = {
  pip: { n: 'Pocono Pip', s: 'Pip', k: 'hatch', t: 'n', price: 320, acc: 7, max: 21, brk: 15, turn: 1.72, r: 1, eye: 1.12, L: 2, slip: .4, tough: .8, cols: ['#7a2a2a', '#c8ccd0', '#2f5d46', '#d6a02a'], say: '214,000 miles. One of the doors is a different green. It starts most days.' },
  commuter: { n: 'Bala Commuter', s: 'Commuter', k: 'sedan', t: 'n', price: 780, acc: 8, max: 25, brk: 17, turn: 1.55, r: 1, eye: 1.12, L: 2.2, slip: .45, tough: 1, cols: ['#234a7c', '#5a6168', '#e8e6df', '#8d1f22'], say: 'It has cup holders. It has eleven cup holders. Nobody has ever been excited about it, and nobody has ever been let down.' },
  hauler: { n: 'Hoagie Hauler', s: 'Hauler', k: 'van', t: 'n', price: 1150, acc: 6.6, max: 22, brk: 15, turn: 1.3, r: 1.08, eye: 1.5, L: 2.5, slip: .5, tough: 1.6, haul: 1, cols: ['#e8e6df', '#c8202a', '#24508a', '#f0c830'], say: 'Was a caterer’s. Still smells like peppers and onions. Pays 25% more on every delivery you make in it.' },
  bandit: { n: 'Allegheny Bandit', s: 'Bandit', k: 'moto', t: 'n', price: 1400, ride: 1, acc: 12, max: 29, brk: 18, turn: 2.05, r: .5, eye: 1.42, L: .95, slip: .4, tough: .5, cols: ['#e8e8e8', '#c8202a', '#1c1d20', '#1677b8'], say: 'Two wheels, no roof, no regrets. Fits between anything. Hates potholes.' },
  ridge: { n: 'Lehigh Ridge', s: 'Ridge', k: 'pickup', t: 'n', price: 1900, acc: 8, max: 24, brk: 16, turn: 1.36, r: 1.05, eye: 1.45, L: 2.65, slip: .48, tough: 2.2, cols: ['#8d1f22', '#20242a', '#2f5d46', '#b9bec2'], say: 'Takes a hit like a front stoop. The bed is technically a second bedroom.' },
  stoga: { n: 'Conestoga XL', s: 'Conestoga', k: 'suv', t: 'n', price: 2600, acc: 9, max: 27, brk: 18, turn: 1.42, r: 1.05, eye: 1.42, L: 2.3, slip: .46, tough: 1.8, cols: ['#20242a', '#5a6168', '#7a3a2a', '#e8e6df'], say: 'Seats seven and every one of their bags. Climbs the Wall without complaining, unlike you.' },
  kelpius: { n: 'Kelpius 8', s: 'Kelpius', k: 'coupe', t: 'l', price: 4800, acc: 13, max: 32, brk: 20, turn: 1.6, r: 1.02, eye: 1.05, L: 2.32, slip: .5, tough: 1.3, cols: ['#c8641a', '#1c1d20', '#234a7c', '#8d1f22'], say: 'Eight cylinders and a hermit’s temper. Loud enough that your ex will know.' },
  wiss: { n: 'Wissahickon ’64', s: 'Wissahickon', k: 'classic', t: 'l', price: 7000, acc: 9.5, max: 28, brk: 16, turn: 1.4, r: 1.05, eye: 1.18, L: 2.75, slip: .55, tough: 1.9, open: 1, charm: 1, cols: ['#4aa3b8', '#e8c9a0', '#c8505a', '#e8e6df'], say: 'Top down, wrist on the wheel. People wave. Riding around in it slowly brings back your Health.' },
  rose: { n: 'Rittenhouse Twelve', s: 'Rittenhouse', k: 'lux', t: 'l', price: 10500, acc: 12, max: 33, brk: 22, turn: 1.46, r: 1.06, eye: 1.2, L: 2.72, slip: .4, tough: 2, calm: 1, cols: ['#1c2440', '#20242a', '#5a1a24', '#e8e6df'], say: 'Twelve cylinders you will never hear. Patrol cars tend to assume it belongs where it is, so heat cools faster.' },
  gt: { n: 'Schuylkill GT', s: 'GT', k: 'sport', t: 'l', price: 15000, acc: 17, max: 38, brk: 26, turn: 1.78, r: 1.02, eye: .93, L: 2.2, slip: .36, tough: .9, cols: ['#b81430', '#f0c830', '#e8e8e8', '#1c1d20'], say: 'Named after the one road it will never get to use properly.' },
  comet: { n: 'Penn Comet', s: 'Comet', k: 'hyper', t: 'l', price: 28000, acc: 22, max: 44, brk: 30, turn: 1.86, r: 1.06, eye: .9, L: 2.3, slip: .34, tough: .9, cols: ['#1fa06a', '#1c1d20', '#7a3ad0', '#e8e8e8'], say: 'Eleven exist. The other ten are in climate-controlled rooms, being looked at.' }
};
const K2M = { sedan: 'commuter', hatch: 'pip', suv: 'stoga', van: 'hauler', pickup: 'ridge', coupe: 'kelpius', classic: 'wiss', lux: 'rose', sport: 'gt', hyper: 'comet' };
Object.assign(SAVE0_EXTRA, { garage: [], homes: [], races: {}, ms: {}, scrapT: 0 }); for (const k of ['garage', 'homes']) if (!Game.save[k]) Game.save[k] = []; for (const k of ['races', 'ms']) if (!Game.save[k]) Game.save[k] = {};
const $n = n => '$' + Math.floor(n).toLocaleString('en-US');
/* one car as a mesh; the paint is an instance colour so every car of a kind shares one shape */
function motorMesh(id, col) { const M = MOTORS[id], m = new T3.InstancedMesh(CGEO[M.k][0], MAT.car, 1); m.setMatrixAt(0, _m.identity()); m.setColorAt(0, C(col || M.cols[0])); m.frustumCulled = false; m.castShadow = true; return m; }
/* models that come and go as you get near them, for things that are not shops */
const Props = { a: [], add(x, z, r, make, o = {}) { const p = { x, z, r, make, ...o }; this.a.push(p); return p; }, rm(p) { if (!p) return; if (p.m) disposeTree(p.m); (p.cols || []).forEach(rmCol); p.cols = null; this.a = this.a.filter(q => q !== p); }, stream(P) { for (const p of this.a) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < p.r && !p.m) { p.m = p.make(p); p.m.position.set(p.x, p.y === undefined ? groundY(p.x, p.z) : p.y, p.z); if (p.ry) p.m.rotation.y = p.ry; W.city.add(p.m); if (p.vehicle) p.cols = [addVehicleCol(p.x, p.m.position.y, p.z, p.m.rotation.y, p.vehicle, 'near')]; else if (p.col) p.cols = nearCols({ x: p.x, z: p.z, ry: p.ry || 0 }, p.col); } else if (p.m && d > p.r + 30) { disposeTree(p.m); p.m = null; (p.cols || []).forEach(rmCol); p.cols = null; } } } };
/* a line of text and a clock for whatever you are in the middle of: missions, races, test drives. One at a time. */
const Miss = {
  on: null, el() { let e = $('mis'); if (!e) { e = document.createElement('div'); e.id = 'mis'; e.innerHTML = '<b></b><span></span><em></em><div><i></i></div>'; $('hud').append(e); } return e; },
  start(M) { if (this.on) this.end(); this.on = Object.assign({ txt: '', t: null }, M); this.draw(); return this.on; },
  /* next thing to do. o: txt, x, z, r, time, fn, color, mesh */
  go(o) { const M = this.on; if (!M) return; Marks.clear('miss'); Object.assign(M, { txt: o.txt, t: o.time || (o.time === 0 ? null : M.t) || null, T: o.time || M.T, bar: null }); if (o.x !== undefined) { M.mk = Marks.add(o.x, o.z, { tag: 'miss', color: o.color || M.color || '#5cd8ff', r: o.r || 4, mesh: o.mesh, fn: () => { const f = o.fn; Marks.clear('miss'); if (this.on !== M) return; if (!o.quiet) Snd.play('good'); f && f(); } }); Game.save.wp = { x: o.x, z: o.z, n: o.n || M.n, job: 1 }; } else if (Game.save.wp && Game.save.wp.job) Game.save.wp = null; Game.reguide(); this.draw(); },
  update(dt) { const M = this.on; if (!M) return; if (M.upd && M.upd(dt, Game.P) === false) return; if (this.on !== M) return; if (M.t !== null && !UI.open) { const w = Math.ceil(M.t); M.t -= dt; if (M.t < 6 && Math.ceil(M.t) !== w && M.t > 0) Snd.play('ui'); if (M.t <= 0) { this.fail(M.late || 'Out of time.'); return; } } this.dt = (this.dt || 0) - dt; if (this.dt < 0) { this.dt = .1; this.draw(); } },
  draw() { const e = this.el(), M = this.on; e.style.display = M ? 'block' : 'none'; if (!M) return; const q = e.children; q[0].textContent = M.n; q[1].textContent = M.txt || ''; q[2].textContent = M.t !== null ? `${Math.floor(M.t / 60)}:${String(Math.floor(M.t % 60)).padStart(2, '0')}` : ''; q[2].className = M.t !== null && M.t < 10 ? 'hot' : ''; q[3].style.display = M.bar === null || M.bar === undefined ? 'none' : ''; if (M.bar !== null && M.bar !== undefined) q[3].firstElementChild.style.width = clamp(M.bar) * 100 + '%'; },
  end() { const M = this.on; if (!M) return; this.on = null; Marks.clear('miss'); if (Game.save.wp && Game.save.wp.job && !Jobs.j) Game.save.wp = null; if (M.off) M.off(); this.draw(); if (Game.space) Game.reguide(); },
  fail(why) { const M = this.on; if (!M) return; this.end(); Snd.play('lose'); if (M.fail) M.fail(why); else UI.toast(M.n + ': not this time', why || '', 4); },
  busy() { if (!this.on) return false; UI.toast('Finish what you’re doing first', this.on.n, 2.4); return true; }
};

/* ---------------- owning, calling and looking after cars ---------------- */
const Motor = {
  slots() { return 2 + Game.save.homes.reduce((a, h) => a + (typeof HOMES !== 'undefined' && HOMES[h] ? HOMES[h].slots : 0), 0); },
  value(g) { return Math.round(MOTORS[g.m].price * .55 * (.45 + .55 * g.hp / 100) / 5) * 5; },
  fix(g) { return Math.max(5, Math.round(MOTORS[g.m].price * .12 * (1 - g.hp / 100) / 5) * 5); },
  give(m, col, hp = 100) { const S = Game.save, g = { id: S.garage.reduce((a, q) => Math.max(a, q.id), 0) + 1, m, col, hp }; S.garage.push(g); Game.store(); return g; },
  lose(g) { const S = Game.save, i = SHARES.findIndex(c => c.own === 'car' && c.gid === g.id); if (i >= 0) clearShare(i); S.garage = S.garage.filter(q => q !== g); Game.store(); },
  /* old saves had one nameless car */
  old(S) { if (S.items.car && !S.garage.length && !S.items.car2) { S.garage.push({ id: 1, m: 'pip', col: '#7a2a2a', hp: 100 }); } S.items.car2 = 1; },
  kerb(x, z) { const q = roadAt(x, z, 40); if (!q || q.r.c === 0) return null; const p = q.r.pos(q.s, q.sd * (q.r.w - 1.6)); return { x: p.x, z: p.z, h: q.r.ang(q.s) + (q.sd > 0 ? Math.PI : 0) }; },
  call(g) { const G = Game; if (G.mode !== 'street' || G.veh || Miss.on && Miss.on.nocar) return; const p = this.kerb(G.P.x, G.P.z); if (!p) { UI.toast('Nowhere to pull up', 'Get closer to a street.', 2.4); return; } if (g.hp <= 0) { const c = Math.min(Math.floor(G.save.cash), this.fix(g)); G.save.cash -= c; g.hp = 60; UI.toast(`Towed and patched up: −$${c}`, 'The mechanic says a word your grandmother wouldn’t like.', 4); UI.hud(); } dropOwn('car'); Drive.on('car', p.x, p.z, p.h, { own: 1, col: g.col, mot: g.m, gid: g.id, hp: g.hp }); },
  /* G twice */
  pick() { const S = Game.save; if (S.garage.length === 1) { this.call(S.garage[0]); return; } UI.card(`<h2>Your garage</h2><p class="lead">${S.garage.length} of ${this.slots()} spots full</p><div class="cars">${S.garage.map((g, i) => this.tile(MOTORS[g.m], g.col, `${g.hp <= 0 ? 'Needs a tow' : g.hp < 100 ? Math.round(g.hp) + '% shape' : 'Runs great'}`, i)).join('')}</div><div class="row"><button id="mx">Never mind</button></div>`, 1); $('mx').onclick = () => UI.card(null); $('card').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { UI.card(null); this.call(S.garage[+b.dataset.i]); }); },
  tile: (M, col, note, i) => `<button data-i="${i}"><img src="${motorPic(Object.keys(MOTORS).find(k => MOTORS[k] === M), col)}" alt=""><b>${esc(M.n)}</b><span>${esc(note)}</span></button>`,
  crash(v, sp) { if (v.test && !v.hot) return; const d = Math.max(0, sp - 6) * 1.5 / v.K.tough; if (d <= 0) return; const was = v.hp; v.hp = Math.max(0, v.hp - d); const g = Game.save.garage.find(q => q.id === v.gid); if (g) g.hp = v.hp; if (was > 0 && v.hp <= 0) { UI.toast('She’s cooked', g ? 'Leave it. Call it again and a tow truck will bring it, for a price.' : 'Smoke. Lots of smoke. Time for a different car.', 4.5); Snd.play('lose'); } else if (was >= 30 && v.hp < 30) UI.toast('That didn’t sound good', 'It’s limping. A body shop can fix it.', 3); },
  /* smoke from a tired engine */
  smoke(v, dt) { if (!v.K || v.hp >= 30) { if (this.sm) this.sm.visible = false; return; } if (!this.sm) { const m = this.sm = new T3.InstancedMesh(new T3.IcosahedronGeometry(.3, 0), new T3.MeshBasicMaterial({ color: '#6d6f74', transparent: true, opacity: .34, depthWrite: false }), 7); m.frustumCulled = false; W.city.add(m); } const P = Game.P, t = U.time.value, f = v.L - .7, x = P.x - Math.sin(v.h) * f, z = P.z - Math.cos(v.h) * f; this.sm.visible = true; for (let i = 0; i < 7; i++) { const k = (t * .7 + i / 7) % 1; _m.makeScale(.6 + k * 2.6, .6 + k * 2.6, .6 + k * 2.6).setPosition(x + Math.sin(i * 9 + t) * .3 * k + Math.sin(v.h) * k * v.v * .12, P.y + .9 + k * 2, z + Math.cos(i * 7 + t) * .3 * k + Math.cos(v.h) * k * v.v * .12); this.sm.setMatrixAt(i, _m); } this.sm.instanceMatrix.needsUpdate = true; }
};
/* a small picture of a car for the cards, drawn once per colour */
const motorPics = {}; function motorPic(id, col) {
  const key = id + col; if (motorPics[key]) return motorPics[key]; const w = 390, h = 198, rt = new T3.WebGLRenderTarget(w, h, { samples: 4 }), S = new T3.Scene(), M = MOTORS[id], c = new T3.PerspectiveCamera(24, w / h, .1, 60), m = motorMesh(id, col); S.background = new T3.Color('#2c3543'); m.rotation.y = Math.PI + .75; S.add(m); const R = M.ride ? 2.7 : 6.5 + (M.L - 2.2) * 2; c.position.set(0, R * .3, R * 1.25); c.lookAt(0, M.ride ? .55 : .62, 0); const d = new T3.DirectionalLight('#fff4e0', 3.4); d.position.set(3, 6, 4); S.add(d, new T3.HemisphereLight('#dfeaff', '#4a4f58', 2.2));
  const o = W.r.getRenderTarget(), au = W.r.shadowMap.autoUpdate; W.r.shadowMap.autoUpdate = false; W.r.setRenderTarget(rt); W.r.render(S, c); const px = new Uint8Array(w * h * 4); W.r.readRenderTargetPixels(rt, 0, 0, w, h, px); W.r.setRenderTarget(o); W.r.shadowMap.autoUpdate = au; rt.dispose(); m.dispose(); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, b = ((h - 1 - y) * w + x) * 4; for (let k = 0; k < 3; k++) im.data[a + k] = 255 * Math.pow(px[b + k] / 255, 1 / 2.2); im.data[a + 3] = 255; } g.putImageData(im, 0, 0); return motorPics[key] = cv.toDataURL('image/jpeg', .86);
}

/* ---------------- dealerships and body shops ---------------- */
const DEALERS = [
  { id: 'blvd', n: 'Boulevard Pre-Owned', t: 'n', ll: [40.0291, -75.1033], re: /Roosevelt/, stock: ['pip', 'commuter', 'hauler', 'bandit', 'ridge'], neon: '#ff4a4a', who: 'Big Ange', line: '“She’s got one more winter in her. They all do. That’s the Boulevard guarantee.”' },
  { id: 'pike', n: 'Lansdowne Auto Mile', t: 'n', ll: [39.9420, -75.2600], re: /Baltimore|Lansdowne/, stock: ['pip', 'commuter', 'stoga', 'ridge', 'bandit'], neon: '#5cffb0', who: 'Denise', line: '“I don’t haggle, hon. I sigh, and then you feel bad, and then we’re done.”' },
  { id: 'snyder', n: 'Snyder Auto Outlet', t: 'n', ll: [39.9225, -75.1545], re: /Snyder|Oregon|4th|Moyamensing/, stock: ['pip', 'hauler', 'commuter', 'stoga', 'bandit'], neon: '#4ad8ff', who: 'Cousin Ray', line: '“You want it washed? Washed is extra. I’m kiddin’. It’s not gettin’ washed.”' },
  { id: 'mainline', n: 'Main Line Motorcars', t: 'l', ll: [40.0074, -75.2906], re: /Lancaster/, stock: ['kelpius', 'rose', 'wiss', 'gt', 'stoga'], neon: '#e8d28a', who: 'Whit', line: '“Take your time. Touch the leather. Please don’t touch the paint.”' },
  { id: 'atelier', n: 'Navy Yard Atelier', t: 'l', ll: [39.9096, -75.1736], re: /Broad/, stock: ['gt', 'comet', 'kelpius', 'rose', 'wiss'], neon: '#c08aff', who: 'Solenne', line: '“We do not sell cars. We introduce people to consequences.”' }
];
const BODYSHOPS = [{ id: 'kenz', n: 'Kensington Color & Collision', ll: [39.9880, -75.1230], re: /Lehigh|Somerset|Emerald|Aramingo|Front|2nd/, neon: '#ff8a2a' }, { id: 'swp', n: 'Southwest Respray', ll: [39.9338, -75.2222], re: /Woodland/, neon: '#4ad8ff' }, { id: 'norr', n: 'Norristown Auto Body', ll: [40.1113, -75.3364], re: /Main/, neon: '#5cffb0' }];
/* cars standing in a room or on a lot: one mesh for all of them */
const standCars = list => { const M = new Merge(); for (const [k, x, y, z, ry, col] of list) { const p = [col]; M.add((MOTORS[k].ride ? 'ride_' : 'car_') + MOTORS[k].k, x, y, z, 1, 1, 1, ry, s => s ? carCol(s) : p); } return M.mesh(MAT.shiny); };
function buildDealer(G, D) {
  const g = new GB(), lux = D.t === 'l', w = 31, d = lux ? 15 : 14, hw = w / 2, cols = [], spots = [], cars = [];
  D.stock.forEach((k, i) => { const x = -hw + 3.6 + i * 5.95, z = lux ? -6 : -5.4, a = Math.PI + (i % 2 ? -.42 : .42), M = MOTORS[k], y = lux ? .2 : .06; spots.push([x, z + 3.3, k]); cars.push([k, x, y, z, a, M.cols[(i + D.id.length) % M.cols.length]]); cols.push(vehicleSpot(x, y, z, a, M.k)); if (lux) { g.cyl(x, .05, z, 2.75, .15, '#d8d4c8', { hi: 1 }); g.cyl(x, .06, z, 2.85, .06, D.neon, { hi: 1, glow: 1.6 }); } const p = panel(canvasTex(256, 128, q => { q.fillStyle = lux ? '#14161a' : '#f0c830'; q.fillRect(0, 0, 256, 128); q.fillStyle = lux ? '#e8d28a' : '#c8202a'; q.textAlign = 'center'; q.textBaseline = 'middle'; fitText(q, M.n, 236, 40, 700); q.fillText(M.n, 128, 34); q.fillStyle = lux ? '#fff' : '#14161a'; fitText(q, $n(M.price), 236, 66, 800); q.fillText($n(M.price), 128, 86); }), 1.5, .75, .5); p.position.set(x + 1.9, 1.25, z + 2.75); G.add(p); g.bx(x + 1.9, .05, z + 2.7, .07, .9, .07, '#33383b'); g.box(x + 1.9, 1.25, z + 2.71, 1.6, .85, .05, '#22262b'); });
  if (lux) {
    const h = 5; g.box(0, .04, -d / 2, w, .08, d, '#24262b'); for (let i = 0; i < 10; i++) g.box(-hw + 1.55 + i * 3.1, .085, -d / 2, .04, .01, d, '#4a4d55'); const wall = (x, z, a, c) => { g.box(x, h / 2, z, a, h, c, '#e9e6de', { glow: .14 }); cols.push([x, z, a / 2, c / 2]); }; wall(-hw + .15, -d / 2, .3, d); wall(hw - .15, -d / 2, .3, d); wall(0, -d + .15, w, .3); g.box(0, h + .25, -d / 2 + .4, w + .8, .5, d + 1.6, '#1c1e23'); g.box(0, h + .02, -d / 2, w - .4, .06, d - .4, '#dcd9d0', { glow: .1 }); g.box(0, h + .25, .98, w + .8, .12, .3, D.neon, { glow: 1.8 }); for (let i = 0; i < 5; i++) g.box(-hw + 3.6 + i * 5.95, h - .1, -6, 3.2, .06, .5, '#fff4dc', { glow: 3 }); g.box(0, 2.6, -d + .34, w - 6, 2.6, .06, '#3a2f28'); for (let i = 0; i < 14; i++) g.box(-w / 2 + 3.4 + i * 1.9, 2.6, -d + .4, .1, 2.6, .06, '#5a4836');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.bx(s * (3.2 + i * 3.95), 0, -.1, .12, h, .16, '#2b2e33'); g.box(0, h - .4, -.1, w, .8, .2, '#1c1e23'); const gl = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ color: '#dff0f5', transparent: true, opacity: .09, depthWrite: false, side: T3.DoubleSide })); for (const s of [-1, 1]) { const q = gl.clone(); q.scale.set(hw - 3.3, h - .8, 1); q.position.set(s * (3.2 + (hw - 3.3) / 2), (h - .8) / 2, -.1); G.add(q); cols.push([s * (3.2 + (hw - 3.2) / 2), -.1, (hw - 3.2) / 2, .12]); }
    g.bx(9, .08, -11.8, 3.4, 1.05, .9, '#f4f2ec'); g.box(9, 1.16, -11.8, 3.6, .07, 1.05, '#c8a45a'); cols.push([9, -11.8, 1.8, .55]); for (const x of [-9, -5.6]) { g.bx(x, .08, -12.4, 2.2, .45, 1, '#6b4a34'); g.box(x, .75, -12.85, 2.2, .7, .2, '#6b4a34'); cols.push([x, -12.4, 1.1, .6]); } for (const x of [-hw + 1, hw - 1]) { g.cyl(x, .08, -13.4, .4, .7, '#e8e4da'); g.add('ico', x, 1.5, -13.4, .7, 1, .7, '#4c7a3f', { jit: .4 }); }
    neon(G, D.n.toUpperCase(), 0, h + 1.15, .9, 13, 1.3, D.neon, { glow: 1.3 });
  } else {
    g.box(0, .03, -d / 2, w, .06, d, '#4a4d52'); for (let i = 0; i <= 5; i++) g.box(-hw + .65 + i * 5.95, .065, -5.4, .1, .01, 6.5, '#e8e4d2'); g.bx(5.5, .05, -d + 1.9, 10, 3.2, 3.4, '#e3dccb'); g.box(5.5, 3.35, -d + 1.9, 10.6, .3, 4, '#c8202a'); g.box(3.4, 1.75, -d + 3.63, 4.6, 1.5, .06, '#4c5a66', { glow: -1.55 }); g.bx(8.4, .05, -d + 3.62, 1.1, 2.3, .08, '#33383b'); cols.push([5.5, -d + 1.9, 5, 1.75]);
    for (const x of [-hw + .4, -hw / 3, hw / 3, hw - .4]) { g.cyl(x, 0, -.5, .09, 6, '#8a9298'); } for (const [a, b] of [[-hw + .4, -hw / 3], [-hw / 3, hw / 3], [hw / 3, hw - .4]]) for (let i = 0; i < 16; i++) { const t = (i + .5) / 16, x = lerp(a, b, t), y = 5.8 - Math.sin(t * Math.PI) * 1; g.add('cone4', x, y - .3, -.5, .22, -.55, .03, ['#e0243a', '#f5c800', '#1677b8', '#f7f2e2'][i % 4]); }
    for (const x of [-hw + .4, hw - .4]) { g.cyl(x, 0, -d + .5, .1, 7, '#8a9298'); g.box(x, 7, -d + .8, 1.6, .3, .8, '#fff4dc', { glow: -5 }); } neon(G, D.n.toUpperCase(), 5.5, 4.6, -d + 3.7, 9.5, 1.3, D.neon, { glow: 1.2 }); neon(G, 'WE BUY ANYTHING', -8, 6.6, -.4, 7, .9, '#ffd23f', { glow: 1 });
  }
  G.add(g.mesh()); const cm = standCars(cars); if (cm) G.add(cm); let tube = null; if (!lux) { tube = new T3.Group(); const seg = []; for (let i = 0; i < 6; i++) { const q = new GB(); q.cyl(0, 0, 0, .34 - i * .02, .8, i % 2 ? '#f26a1b' : '#e0243a'); if (i === 5) { q.sph(-.12, .5, .28, .07, '#fff'); q.sph(.12, .5, .28, .07, '#fff'); q.box(0, .3, .3, .3, .06, .06, '#14161a'); for (const s of [-1, 1]) q.rod(V3(s * .3, .05, 0), V3(s * 1.1, .9, 0), .09, '#f26a1b'); } const m = q.mesh(MAT.vc, false); m.position.y = i ? .76 : 0; (i ? seg[i - 1] : tube).add(m); seg.push(m); } tube.position.set(-hw + 1.4, 0, -1.4); tube.userData.s = seg; G.add(tube); cols.push([-hw + 1.4, -1.4, .4, .4]); }
  const who = kitPerson({ seed: D.id.length * 31 + D.id.charCodeAt(1), pose: 'stand', plain: 1, shirt: lux ? '#1c1e23' : '#d6a02a' }), sx = lux ? 0 : -2.2, sz = lux ? -3.4 : -d + 4.6; who.position.set(sx, .06, sz); G.add(who); return { w, d, cols, spots, tube, npc: { m: who, line: D.line, base: 0, who: D.who } };
}
function buildBody(G, D) { const g = new GB(), w = 13, d = 11, hw = 6.5, h = 4.2, cols = [], wl = '#b9b4a6'; g.box(0, .04, -d / 2, w, .06, d, '#55575a'); const wall = (x, z, a, c) => { g.box(x, h / 2, z, a, h, c, wl, { glow: .08 }); cols.push([x, z, a / 2, c / 2]); }; wall(-hw + .12, -d / 2, .24, d); wall(hw - .12, -d / 2, .24, d); wall(0, -d + .12, w, .24); wall(3.9, -.12, 5, .24); g.box(-2.6, h - .35, -.12, 7.6, .7, .24, wl); g.box(0, h + .15, -d / 2, w + .4, .3, d + .4, '#6d4a3a'); for (let i = 0; i < 6; i++) g.box(-2.6, h - .42 - i * .02, -.5 - i * .3, 7.4, .05, .26, '#c8ccd0'); for (const x of [-4, 1]) g.box(x, h - .1, -5, 2.4, .06, .3, '#eaf6ff', { glow: 3 }); for (let i = 0; i < 9; i++) g.cyl(-5.6 + i * .5, .07 + (i % 2) * .5, -10.3, .2, .44, ['#c8202a', '#1677b8', '#f5c800', '#1fa06a', '#7a3ad0'][i % 5]); g.bx(4.2, .07, -8.8, 3, .95, 1, '#8d1f22'); g.box(4.2, 1.06, -8.8, 3.1, .08, 1.1, '#33383b'); cols.push([4.2, -8.8, 1.6, .6], [-3.6, -10.3, 2.4, .3]); for (let i = 0; i < 7; i++) g.box(3.1 + i * .4, 2.4, -10.7, .1, .7, .05, '#c8ccd0'); g.bx(-2.6, .06, -5.6, 2.6, .1, 4.8, '#3a3c40'); for (let i = 0; i < 26; i++) g.box(rnd(-5, 1), .075, rnd(-9, -2), rnd(.1, .5), .01, rnd(.1, .5), ['#c8202a', '#1677b8', '#f5c800', '#1fa06a'][i % 4]); G.add(g.mesh()); neon(G, D.n.toUpperCase(), 0, h + .95, .2, 11, 1.1, D.neon, { glow: 1.2 }); const who = kitPerson({ seed: D.id.length * 77 + 5, pose: 'stand', plain: 1, shirt: '#3a4a68', pants: '#3a4a68' }); who.position.set(1.4, .06, -3); G.add(who); return { w, d, cols, npc: { m: who, line: '“I don’t ask, you don’t tell, the paint dries in twenty seconds. That’s science.”', base: 0 } }; }
PLACEHOOK.push(() => {
  for (const D of DEALERS) { const G = new T3.Group(), B = buildDealer(G, D), q = Clear9.shift(siteOnRoad(D.ll[0], D.ll[1], B.w, B.d, D.re), B.w, B.d); addPlace({ ...q, G, w: B.w, d: B.d, cols: B.cols, B: { staff: [], mark: [0, 1] }, dealer: D, spots: B.spots, tube: B.tube, shop: 1, npcs: [B.npc] }); D.P = PLACES[PLACES.length - 1]; D.pos = L2W(D.P, 0, 1); D.sym = D.t === 'l' ? 'V' : 'C'; }
  for (const D of BODYSHOPS) { const G = new T3.Group(), B = buildBody(G, D), q = siteOnRoad(D.ll[0], D.ll[1], B.w, B.d, D.re); addPlace({ ...q, G, w: B.w, d: B.d, cols: B.cols, B: { staff: [], mark: [-2.6, 1] }, body: D, shop: 1, npcs: [B.npc] }); D.P = PLACES[PLACES.length - 1]; D.pos = L2W(D.P, -2.6, 1); }
});
const Deal = {
  bars(M) { const b = (l, v) => `<label><span>${l}</span><i><u style="width:${clamp(v) * 100}%"></u></i></label>`; return `<div class="bars">${b('Top speed', (M.max - 14) / 30)}${b('Pull', M.acc / 22)}${b('Handling', (M.turn - 1.1) / .95 * .7 + (.56 - M.slip) * 1.4)}${b('Brakes', M.brk / 30)}${b('Toughness', M.tough / 2.2)}</div>`; },
  show(D, k, ci = 0) {
    const M = MOTORS[k], S = Game.save, col = M.cols[ci], full = S.garage.length >= Motor.slots(), T = this.tr && S.garage.includes(this.tr) ? this.tr : null, price = Math.max(0, M.price - (T ? Motor.value(T) : 0)), ok = S.cash >= price && (!full || T);
    UI.card(`<div class="deal"><div><img src="${motorPic(k, col)}" alt="${esc(M.n)}"><div class="sw">${M.cols.map((c, i) => `<button data-c="${i}" class="${i === ci ? 'on' : ''}" style="background:${c}" aria-label="colour ${i + 1}"></button>`).join('')}</div>${this.bars(M)}</div><div><h2>${esc(M.n)}</h2><p class="lead">${$n(M.price)}${T ? ` − ${$n(Motor.value(T))} trade-in = <b>${$n(price)}</b>` : ''}</p><p>${esc(M.say)}</p><p class="dim">You have ${$n(S.cash)}. Garage ${S.garage.length} of ${Motor.slots()}.${full && !T ? ' No room: trade one in, or buy a home with parking.' : S.cash < price ? ' Cross-town runs and street races pay best.' : ''}</p>${S.garage.length ? `<div class="tr"><span>Trade in</span><select id="dt"><option value="">nothing</option>${S.garage.map((g, i) => `<option value="${i}" ${g === T ? 'selected' : ''}>${esc(MOTORS[g.m].n)}, worth ${$n(Motor.value(g))}</option>`).join('')}</select></div>` : ''}<div class="row"><button class="big ${ok ? '' : 'no'}" id="db">Buy it</button><button id="dd">Test drive</button><button id="dx">Keep looking</button></div></div></div>`, 1);
    $('dx').onclick = () => { this.tr = null; UI.card(null); }; $('card').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { Snd.play('ui'); this.show(D, k, +b.dataset.c); }); if ($('dt')) $('dt').onchange = e => { this.tr = e.target.value === '' ? null : S.garage[+e.target.value]; this.show(D, k, ci); };
    $('dd').onclick = () => { if (Miss.on) { UI.card(null); Miss.busy(); return; } UI.card(null); this.test(D, k, col); };
    $('db').onclick = () => { if (S.cash < price) { Snd.play('bad'); UI.toast(`${$n(price)}. You have ${$n(S.cash)}.`, 'Deliveries, races, paid shifts and minigames all pay.', 3.4); return; } if (full && !T) { Snd.play('bad'); UI.toast('No place to keep it', 'Trade one in, or buy a home with parking.', 3.4); return; } S.cash -= price; if (T) Motor.lose(T); this.tr = null; const g = Motor.give(k, col); UI.card(null); Snd.play('win'); UI.hud(); const p = this.out(D); if (!Miss.on || !Miss.on.nocar) { dropOwn('car'); Drive.on('car', p.x, p.z, p.h, { own: 1, col, mot: k, gid: g.id, hush: 1 }); } UI.toast(`${M.n}: yours`, 'Press G twice anywhere and it comes to you.', 5); Game.store(); };
  },
  out(D) { const P = D.P, r = ROADS[P.r], p = r.pos(P.s, P.sd * (r.w - 1.7)); return { x: p.x, z: p.z, h: r.ang(P.s) + (P.sd > 0 ? Math.PI : 0) }; },
  test(D, k, col) { UI.fade(() => { const p = this.out(D); Drive.on('car', p.x, p.z, p.h, { col, mot: k, test: 1, hush: 1 }); Miss.start({ n: 'Test drive: ' + MOTORS[k].n, txt: 'Go have fun. It drives itself back when the clock runs out.', t: 75, test: 1, upd: () => { if (!Game.veh || !Game.veh.test) { this.back(D); return false; } }, fail: () => this.back(D) }); }, `<small>${esc(D.n)}</small>Keys’re in it`, .2); },
  back(D) { if (this.bk) return; this.bk = 1; if (Miss.on && Miss.on.test) Miss.end(); UI.fade(() => { this.bk = 0; if (Game.veh && Game.veh.test) { Game.veh.gone = 1; Drive.off(1); } if (Game.mode === 'street') { const q = L2W(D.P, 0, 1.6); Game.toStreet(q.x, q.z, D.P.ry); } UI.toast('So?', `“${pick(['You’re glowing. Don’t play it cool, you’re glowing.', 'I heard you from here. That’s a good sign.', 'It suits you. I say that to everybody. This time I mean it.'])}”`, 3.6); }, 'Back to the lot', .2); },
  /* drive in with anything; walk in to sell what you own */
  body(D) {
    const G = Game, S = G.save, v = G.veh, M = v && v.K, g = v && S.garage.find(q => q.id === v.gid), cost = M ? Math.max(25, Math.round(M.price * .015 / 5) * 5) : 0, near = Heat.cops.some(c => c.eye && !c.bye) || Law.a.some(o => o.los && !o.retired);
    if (!M) { if (v) { UI.toast('Cars and bikes only', 'The bus belongs to everybody.', 2.4); return; } if (!S.garage.length) { UI.toast('Bring me something to work on', 'Drive a car into the bay.', 3); return; } UI.card(`<h2>${esc(D.n)}</h2><p class="lead">Sell something from your garage</p><div class="cars">${S.garage.map((q, i) => Motor.tile(MOTORS[q.m], q.col, 'Sell for ' + $n(Motor.value(q)), i)).join('')}</div><div class="row"><button id="mx">Never mind</button></div>`, 1); $('mx').onclick = () => UI.card(null); $('card').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (!b.dataset.s) { b.dataset.s = 1; b.querySelector('span').textContent = 'Tap again to sell'; return; } const q = S.garage[+b.dataset.i], c = Motor.value(q); Motor.lose(q); UI.card(null); S.cash += c; Snd.play('coin'); UI.toast('Sold: +' + $n(c), MOTORS[q.m].n, 3); UI.hud(); G.store(); }); return; }
    const pap = Math.round(M.price * .4 / 5) * 5, scrap = Math.round((25 + M.price * .03) / 5) * 5, wait = S.scrapT - S.stats.time, fx = Math.max(5, Math.round(M.price * .12 * (1 - v.hp / 100) / 5) * 5); let ci = Math.max(0, M.cols.indexOf(v.col));
    UI.card(`<div class="deal"><div><img src="${motorPic(v.mot, v.col)}" alt=""><p class="dim">${v.hp >= 99 ? 'Not a scratch on it.' : Math.round(v.hp) + '% shape.'}${v.hot ? ' Definitely not yours.' : ''}</p></div><div><h2>${esc(D.n)}</h2><p class="lead">You have ${$n(S.cash)}</p><div class="list"><button id="b1"><span>Respray${Heat.n ? ' and lose the patrol cars' : ''}</span><em>${$n(cost)}</em></button><div class="sw">${M.cols.map((c, i) => `<button data-c="${i}" class="${i === ci ? 'on' : ''}" style="background:${c}" aria-label="colour ${i + 1}"></button>`).join('')}</div>${v.hp < 99 ? `<button id="b2"><span>Fix everything</span><em>${$n(fx)}</em></button>` : ''}${v.hot ? `<button id="b3"><span>New papers: make it really yours</span><em>${$n(pap)}</em></button><button id="b4"><span>Sell it for parts${wait > 0 ? ` (come back in ${Math.ceil(wait / 60)} min)` : ''}</span><em>+${$n(scrap)}</em></button>` : ''}</div><div class="row"><button id="mx">Back it out</button></div></div></div>`, 1);
    const pay = c => { if (S.cash < c) { Snd.play('bad'); UI.toast(`${$n(c)}. You have ${$n(S.cash)}.`, '', 2.4); return false; } S.cash -= c; UI.hud(); return true; }; $('mx').onclick = () => UI.card(null); $('card').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { ci = +b.dataset.c; $('card').querySelectorAll('[data-c]').forEach(q => q.classList.toggle('on', q === b)); Snd.play('ui'); });
    $('b1').onclick = () => { if (Heat.n && near) { Snd.play('bad'); UI.toast('They can SEE you', 'Shake them first, then come back.', 3); return; } if (!pay(cost)) return; v.col = M.cols[ci]; const m = v.m; m.setColorAt(0, C(v.col)); m.instanceColor.needsUpdate = true; if (g) g.col = v.col; UI.card(null); Snd.nz(1.1, 5200, { v: .2, a: .1, to: 3000 }); if (Heat.n) Heat.clear('Fresh paint', 'Nobody’s looking for a car this color.'); else UI.toast('Fresh paint', 'Twenty seconds. Science.', 2.6); G.store(); };
    if ($('b2')) $('b2').onclick = () => { if (!pay(fx)) return; v.hp = 100; if (g) g.hp = 100; UI.card(null); Snd.play('good'); UI.toast('Good as new', 'Better, honestly.', 2.4); G.store(); };
    if ($('b3')) $('b3').onclick = () => { if (S.garage.length >= Motor.slots()) { Snd.play('bad'); UI.toast('No place to keep it', 'Buy a home with parking first.', 3); return; } if (!pay(pap)) return; const q = Motor.give(v.mot, v.col, v.hp); const i = v.src - 1; if (i >= 0) { SHARES[i].taken = 1; v.src = 0; } v.hot = 0; v.gid = q.id; v.own = 1; UI.card(null); Snd.play('stamp'); UI.toast(M.n + ': yours now', 'The paperwork says you’ve had it since 2019. Congratulations.', 4); };
    if ($('b4')) $('b4').onclick = () => { if (wait > 0) { Snd.play('bad'); UI.toast('Too soon', 'He’s still got parts from the last one.', 2.4); return; } UI.card(null); v.gone = 1; Drive.off(1); S.scrapT = S.stats.time + 240; G.earn(scrap, 'Sold for parts'); if (Heat.n && !near) Heat.clear('It never existed', 'No car, no problem.'); G.store(); };
  }
};

const WIRE = [['red', '#ff4b3e'], ['blue', '#4aa3ff'], ['yellow', '#ffd23e'], ['green', '#4fdc7c']];
/* ---------------- stealing: parked cars and moving ones ---------------- */
const Steal = {
  w: null, runs: [], al: null,
  el() { let e = $('wire'); if (!e) { e = document.createElement('div'); e.id = 'wire'; e.innerHTML = '<b></b><div><u></u><i></i></div><span></span>'; $('hud').append(e); } return e; },
  /* the parked car you are standing beside, if any: [holder, index, entry]. Holders are city tiles and the lots of the modelled places */
  parked(P) { let b = null; const look = T => T.cars.forEach((c, k) => { const dx = P.x - c[0], dz = P.z - c[1]; if (Math.abs(dx) > 6 || Math.abs(dz) > 6 || Math.abs((c.p ? c.p[0] : P.y) - P.y) > 2.2) return; const sn = Math.sin(c[2]), cs = Math.cos(c[2]), d = Math.hypot(Math.max(0, Math.abs(dx * cs - dz * sn) - .9), Math.max(0, Math.abs(dx * sn + dz * cs) - 2.1)); if (d < 1.7 && (!b || d < b.d)) b = { d, r: [T, k, c] }; }); const i0 = Math.floor(P.x / TILE), j0 = Math.floor(P.z / TILE); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const T = Tiles.get(tkey(i0 + i, j0 + j)); if (T) look(T); } for (const L of Sets.lots) if (Math.hypot(L.x - P.x, L.z - P.z) < 90) look(L); if (b) b.r.d = b.d; return b && b.r; },
  take(T, k) { const c = T.cars[k]; T.cars.splice(k, 1); const o = solidAt(c[0], c[1], 0); if (o && Math.abs(o.x - c[0]) < .1 && Math.abs(o.z - c[1]) < .1) { rmCol(o); const i = T.colO ? T.colO.indexOf(o) : -1; if (i >= 0) T.colO.splice(i, 1); } if (T.lot) { disposeTree(T.m); T.m = parkedMesh(T.cars, true); if (T.m) T.lot.add(T.m); return; } for (const [g, c, n] of [['g1', 'c1', 0], ['g2', 'c2', 1]]) if (T[g] && T[c]) { const was = T[c].visible; disposeTree(T[c]); T[c] = parkedMesh(T.cars, n); if (T[c]) { T[c].visible = was; freeze(T[c]); T[g].add(T[c]); } } },
  /* a car hemmed in by its neighbours starts out in the lane beside it, so you can always drive away */
  pull(x, z, h) { const free = (X, Z) => { for (const d of [0, 2.2, 4.4, 6.4]) if (solidAt(X - Math.sin(h) * d, Z - Math.cos(h) * d, .95)) return false; return !solidAt(X + Math.sin(h) * 1.6, Z + Math.cos(h) * 1.6, .9) && !isWater(X, Z); }; if (free(x, z)) return [x, z]; for (const k of [2, 2.6, 3.4, 4.4]) for (const s of [-1, 1]) { const X = x + Math.cos(h) * k * s, Z = z - Math.sin(h) * k * s, f = roadAt(X, Z, 12); if (f && f.d < f.r.w && free(X, Z)) return [X, Z]; } return [x, z]; },
  seen(r) { const P = Game.P; return Peds.a.filter(p => p.r && !p.out && Math.hypot(p.x - P.x, p.z - P.z) < r).length + Cars.a.filter(c => c.r && c.f > .5 && Math.hypot(c.x - P.x, c.z - P.z) < r * .8).length * .4; },
  /* begin(o) runs the break-in game. o.seq is a list of stages: 'lock' stop the needle in the green, 'wire' touch the matching wire, 'crank' hold and let go in the green, 'tug' tap fast. Without seq it is one 'lock' of o.n rounds */
  begin(o) { const P = Game.P; this.w = { x: P.x, z: P.z, t: 0, i: 0, st: 0, miss: 0, g: .22, sp: .8, n: 1, seq: ['lock'], ...o }; this.stage(); Snd.play('ui'); },
  stage() { const w = this.w; w.k = w.seq[w.st]; w.i = 0; w.need = w.k === 'wire' ? w.nw || 2 : w.k === 'lock' ? w.n : 1; w.lk = .18; w.hold = 0; w.pw = 0; w.c = w.k === 'crank' ? rnd(.68, .8) : rnd(.25, .75); w.t = w.k === 'lock' ? Math.random() * 2 : 0; if (w.k === 'wire') this.wires(w); if (w.k === 'tug') { w.pw = .34; w.t = 0; } this.key = ''; this.draw(); },
  wires(w) { w.cols = shuffle([0, 1, 2, 3]); w.want = w.cols[Math.floor(Math.random() * 4)]; w.t = 0; this.key = ''; },
  good() { const w = this.w; w.i++; Snd.play('zap'); if (w.i < w.need) { if (w.k === 'lock') { w.c = clamp(1 - w.c + rnd(-.2, .2), .14, .86); w.sp *= 1.12; } else if (w.k === 'wire') this.wires(w); w.lk = .28; this.draw(); return; } if (++w.st < w.seq.length) { Snd.play('open'); this.stage(); return; } this.w = null; this.draw(); w.done(w); },
  miss() { const w = this.w; w.miss++; w.lk = .35; w.red = .35; Snd.play('bad'); if (w.bad(w) === false && this.w === w) this.w = null; this.draw(); },
  hit() { const w = this.w; if (!w || w.lk > 0) return; if (w.k === 'lock') { if (Math.abs(this.pos(w) - w.c) < w.g / 2 + .015) this.good(); else this.miss(); } else if (w.k === 'wire') { if (w.cols[this.sel(w)] === w.want) this.good(); else this.miss(); } else if (w.k === 'crank') { w.hold = 1; w.hs = 0; } else if (w.k === 'tug') { w.pw += w.pull || .13; Snd.play('ui'); if (w.pw >= 1) this.good(); } },
  pos(w) { const t = w.t * w.sp % 2; return t < 1 ? t : 2 - t; },
  sel(w) { return Math.floor(w.t / (w.wt || .62)) % 4; },
  /* is the one button down: E, space, the mouse or a finger */
  held() { return Inp.k.has('e') || Inp.k.has(' ') || Inp.down; },
  tick(dt) { const w = this.w; w.t += dt; w.lk -= dt; w.red = (w.red || 0) - dt; const dn = !!Inp.down; if (dn && !w.dn && w.age > .25) this.hit(); if (this.w !== w) return; w.dn = dn; w.age = (w.age || 0) + dt;
    if (w.k === 'crank') { if (w.hold) { w.pw += dt * (w.cr || .52); w.hs += dt; if (w.hs % .16 < dt) Snd.tone(90 + w.pw * 130, .1, { v: .1, type: 'sawtooth' }); if (w.pw >= 1) { w.hold = 0; w.pw = 0; this.miss(); } else if (!this.held()) { w.hold = 0; if (Math.abs(w.pw - w.c) < w.g / 2 + .02) { this.good(); return; } if (w.pw > .3) this.miss(); } } else w.pw = Math.max(0, w.pw - dt * 1.6); }
    else if (w.k === 'tug') { w.pw = Math.max(0, w.pw - dt * (w.drag || .2)); if (w.t > (w.max || 4.5)) { this.miss(); return; } }
    this.draw(); },
  stop(q) { if (!this.w) return; const w = this.w; this.w = null; this.draw(); if (w.quit && !q) w.quit(); },
  draw() {
    const e = this.el(), w = this.w; e.style.opacity = w ? near(Math.hypot(Game.P.x - w.x, Game.P.z - w.z), 1.8) : 0; document.body.classList.toggle('wiring', !!w); if (!w) { this.key = ''; return; } e.style.display = 'block'; const B = Inp.touch ? 'TAP' : 'E', k = w.st + w.k + (w.want === undefined ? '' : w.cols.join('') + w.want), [hd, bar, tx] = e.children;
    if (k !== this.key) { this.key = k; hd.textContent = w.title; bar.className = w.k; bar.innerHTML = w.k === 'wire' ? w.cols.map(c => `<s style="--c:${WIRE[c][1]}"></s>`).join('') : '<u></u><i></i>'; }
    e.classList.toggle('bad', w.red > 0); let say = '';
    if (w.k === 'wire') { const s = this.sel(w); [...bar.children].forEach((q, i) => q.classList.toggle('on', i === s)); say = `Touch the <em style="color:${WIRE[w.want][1]}">${WIRE[w.want][0]}</em> wire: ${B} when it lights up`; }
    else { const [u, i] = bar.children; if (w.k === 'tug') { u.style.left = 0; u.style.width = w.pw * 100 + '%'; i.style.left = '100%'; say = `Tap ${B} fast!`; } else { u.style.left = (w.c - w.g / 2) * 100 + '%'; u.style.width = w.g * 100 + '%'; i.style.left = (w.k === 'crank' ? w.pw : this.pos(w)) * 100 + '%'; say = w.k === 'crank' ? `Hold ${B} to crank it, let go in the green` : w.seq.length > 1 ? `Pop the lock: ${B} in the green` : `${B} in the green`; } }
    const dots = w.need > 1 ? ` <b>${'●'.repeat(w.i)}${'○'.repeat(w.need - w.i)}</b>` : '', st = w.seq.length > 1 ? `<small>${w.seq.map((q, i) => i < w.st ? '✓' : i === w.st ? '●' : '○').join(' ')} · walk away to give up</small>` : w.k === 'tug' ? '' : '<small>walk away to give up</small>', t = say + dots + st; if (t !== this.txt || !tx.innerHTML) tx.innerHTML = this.txt = t;
  },
  first() { const S = Game.save.stats; return !(S.stole || S.jack); },
  hotwire([T, k, c]) {
    const kind = parkKind(c[0], c[1]), id = K2M[kind], M = MOTORS[id], nice = M.t === 'l', easy = this.first(), col = CARC[c[3] % 8];
    this.begin({ title: `Stealing a ${M.n}`, seq: ['lock', 'wire', 'crank'], n: nice ? 2 : 1, nw: nice ? 3 : 2, g: easy ? .3 : nice ? .16 : .22, sp: nice ? 1 : easy ? .6 : .75, wt: easy ? .75 : nice ? .48 : .6, bad: w => { if (easy) return; if (!w.al) { w.al = 1; this.alarm(c[0], c[1]); } if (w.miss >= 4) { UI.toast('You flooded it', 'Start over, or pick another one.', 3); return false; } }, done: () => {
      const i = T.cars.indexOf(c); if (i < 0) return; this.take(T, i); const [x, z] = this.pull(c[0], c[1], c[2]); Drive.on('car', x, z, c[2], { col, mot: id, hot: 1, hp: nice ? 100 : rnd(62, 100), hush: 1 }); Snd.play('open'); Game.save.stats.stole = (Game.save.stats.stole || 0) + 1; const n = this.seen(20); UI.toast(`${M.n}. Hot.`, easy ? 'W gas, S brake, A and D steer, E to get out. A body shop can make it really yours.' : 'You can’t garage it as it is. A body shop can respray it, buy it, or paper it.', 4.5); if (easy) return; if (n >= 1.5) Heat.add(1, 'Somebody saw that'); if (nice) Heat.add(1, 'That one was tracked'); } });
  },
  alarm(x, z) { this.al = { x, z, t: 11 }; UI.toast('Alarm!', '', 1.4); if (this.seen(38) >= 1 || Math.random() < .5) Heat.add(1, 'Somebody heard that'); },
  jack(c) {
    c.hold = 1; const id = K2M[c.k], M = MOTORS[id]; const easy = this.first(); this.begin({ title: `Taking a ${M.n}`, seq: ['tug'], drag: easy ? .14 : M.t === 'l' ? .3 : .2, max: easy ? 7 : 4.5, car: c, quit: () => { c.hold = 0; }, bad: () => { c.hold = 0; c.v = c.vm = 14; Snd.play('honk'); UI.toast('It got away', 'Pull faster next time.', 2.4); if (!easy) Heat.add(1, 'They called it in'); return false; }, done: () => {
      if (!c.r) return; const x = c.x, z = c.z, h = c.a + Math.PI; const q = new T3.Color(); Cars.k[c.k][0].getColorAt(c.j, q); c.hold = 0; c.r = null; c.out = 0; c.f = 0; c.x = 1e6; for (const m of Cars.k[c.k]) { m.setMatrixAt(c.j, NOCAR); m.instanceMatrix.needsUpdate = true; } this.run(x - Math.cos(c.a) * -1.7, z + Math.sin(c.a) * -1.7, c.a); Drive.on('car', x, z, h, { col: '#' + q.getHexString(), mot: id, hot: 1, hp: rnd(75, 100), hush: 1 }); Snd.play('open'); Game.save.stats.jack = (Game.save.stats.jack || 0) + 1; UI.toast(`${M.n}. Very hot.`, 'Get out of sight, or get it to a body shop.', 4); UI.say('Driver', pick(['Take it! The transmission’s shot anyway! JOKE’S ON YOU!', 'My podcast was just getting GOOD!', 'There’s a hoagie in the back seat, at least let me have the HOAGIE!', 'I just had it WASHED!', 'You know what? I’ll take the bus. The bus is NICE.'])); if (!easy) Heat.add(this.seen(26) > 2 ? 2 : 1, 'Carjacking reported');
    } });
  },
  /* the driver legs it down the street */
  run(x, z, a) { const m = kitFriend({ h: rnd(.94, 1.04), w: whois({ seed: Math.random() * 1e5 | 0, plain: 1 }) }); const r = { m, x, z, a: a + (Math.random() < .5 ? .5 : -.5), t: 7 }; m.position.set(x, groundY(x, z, Game.P.y), z); W.city.add(m); this.runs.push(r); },
  update(dt, P) {
    const w = this.w; if (w) { if (w.car) { w.car.v = 0; if (!w.car.r) { this.stop(1); return; } } if (Math.hypot(P.x - w.x, P.z - w.z) > 1.8 || Game.veh || Combat.on || UI.open) this.stop(); else this.tick(dt); }
    for (const r of [...this.runs]) { r.t -= dt; const q = { x: r.x + Math.sin(r.a) * 5.4 * dt, z: r.z + Math.cos(r.a) * 5.4 * dt }, x0 = q.x, z0 = q.z; if (collide(q, .35)) r.a += dt * 5; r.x = q.x; r.z = q.z; r.m.position.set(r.x, groundY(r.x, r.z, r.m.position.y + .4), r.z); r.m.rotation.y = r.a; r.m.userData.walk(1.6); if (r.t < 0 && (!inView(r.x, r.z) || r.t < -14)) { disposeTree(r.m); this.runs.splice(this.runs.indexOf(r), 1); } }
    if (this.al) { const A = this.al; A.t -= dt; A.b = (A.b || 0) - dt; if (A.b < 0) { A.b = .55; const d = Math.hypot(A.x - P.x, A.z - P.z); if (d < 80) Snd.tone(A.f = A.f === 740 ? 590 : 740, .3, { v: .13 * (1 - d / 80), type: 'square' }); } if (A.t < 0) this.al = null; }
  }
};

/* ---------------- heat: patrol cars that chase, and how to lose them ---------------- */
const Heat = {
  n: 0, t: 0, cops: [], box: 0,
  el() { let e = $('heat'); if (!e) { e = document.createElement('div'); e.id = 'heat'; $('hud').append(e); } return e; },
  add(k, why) { const was = this.n; this.n = Math.min(5, this.n + k); this.t = 0; if (was) Dispatch.last = {x:Game.P.x,z:Game.P.z}; if (!was) { Dispatch.report(Game.P); this.sp = 2.5 * Posse.WAIT; this.age = 0; this.met = 0; Snd.play('alarm'); UI.toast('Heat', `${why}. Avoid the gold cones on your map. Red means spotted.`, 4.5); } else if (this.n > was) UI.toast('Heat ' + '●'.repeat(this.n), why, 2.4); this.draw(); },
  clear(a, b) { const had = this.n; this.n = 0; this.t = 0; this.box = 0; Dispatch.reset(); for (const c of this.cops) c.bye = 1; if (had && a) { UI.toast(a, b || '', 3.4); Snd.play('good'); } this.draw(); },
  wipe() { this.clear(); this.cops.forEach(c => disposeTree(c.m)); this.cops = []; },
  see(x, z, X, Z) { if (Live.on) return Live.sight(x, z, X, Z) === Infinity; const d = Math.hypot(X - x, Z - z), n = Math.ceil(d / 3); for (let i = 1; i < n; i++) { const o = solidAt(lerp(x, X, i / n), lerp(z, Z, i / n), -.1); if (o && o.tag !== 'car' && o.tag !== 'prop' && o.tag !== 'near' && o.tag !== 'share') return false; } return true; },
  mesh() { return Patrol.mesh(); },
  spawn(P,target=Dispatch.last,list=this.cops) {
    const road=roadAt(target.x,target.z,32);
    // roadAt reuses a scratch object. Copy its fields before probing other roads.
    const main=road && {r:road.r,s:road.s};
    // Where streets are few, look further out after a while.
    for(let i=0;i<72;i++) {
      const a=rnd(0,TAU), dist=rnd(78,i<24?112:175);
      const f=i<8 && main ? {r:main.r,s:main.s+dist*(i%2?1:-1)} :
        roadAt(target.x+Math.sin(a)*dist,target.z+Math.cos(a)*dist,16);
      if(!f || !f.r.c || f.r.c>5 || f.s<3 || f.s>f.r.len-3 || f.r.lifted(f.s)) continue;
      const {x,z}=f.r.pos(f.s);
      if(Math.hypot(x-P.x,z-P.z)<70 || inView(x,z) || isWater(x,z) || solidAt(x,z,1.4) ||
         list.some(c=>Math.hypot(c.x-x,c.z-z)<9)) continue;
      const y=groundY(x,z), m=this.mesh(), heading=f.r.ang(f.s);
      const reverse=Math.cos(heading)*(target.z-z)+Math.sin(heading)*(target.x-x)<0;
      m.position.set(x,y+.05,z); W.city.add(m);
      list.push({x,z,y,m,a:heading+(reverse?Math.PI:0),v:3,st:0,stk:0});
      return;
    }
  },
  route(c,target) {
    const waypoint=LocalRouting.waypoint(c,target);
    if(waypoint) return waypoint;
    const f=roadAt(c.x,c.z,24);
    if(!f || Dispatch.distance(c,target)<18) return target;
    const r=f.r,s=f.s;
    const ahead=r.pos(Math.min(r.len,s+12)), behind=r.pos(Math.max(0,s-12));
    const next=Dispatch.distance(ahead,target)<Dispatch.distance(behind,target)?ahead:behind;
    return Dispatch.distance(c,next)<4 ? target : next;
  },
  need() { return 9 + this.n*2; },
  /* the 1:1 city is three times as wide: the clock for losing them runs slowly until somebody has had time to reach the place you were last seen */
  coming() { if(!Live.on) return false; const L=Dispatch.last; return Law.a.some(o=>!o.retired) ? !Law.a.some(o=>!o.retired && Dispatch.distance(o,L)<9) : !this.met && this.age<45; },
  /* one police car moves a tick towards (tx, tz), at most as fast as go. d is how far the player is, list the cars it belongs with. False once it gave up and is gone. */
  roll(c, tx, tz, go, dt, d, list) {
    const want = Sirens.steer(c, Math.atan2(tx - c.x, tz - c.z)), e = angDiff(c.a, want); go *= Math.max(.28, Math.cos(clamp(e, -1.4, 1.4))); if (c.rev > 0) { c.rev -= dt; go = -6; } c.v = damp(c.v, go, go < c.v ? 3.4 : 1.5, dt); c.a += clamp(e, -1, 1) * 2.6 * clamp(c.v / 6, -1, 1) * dt; const ox = c.x, oz = c.z; c.x += Math.sin(c.a) * c.v * dt; c.z += Math.cos(c.a) * c.v * dt; let hit = false; for (const s of [1.4, -1.4]) { const q = { x: c.x + Math.sin(c.a) * s, z: c.z + Math.cos(c.a) * s, y: c.y + .1 }, a = q.x, b = q.z; if (collide(q, .95)) { c.x += q.x - a; c.z += q.z - b; hit = true; } } for (const o of list) if (o !== c && !c.men) { const dx = c.x - o.x, dz = c.z - o.z, k = Math.hypot(dx, dz); if (k < 3.4 && k > .01) { c.x += dx / k * (3.4 - k) * .5; c.z += dz / k * (3.4 - k) * .5; } }
    if ((c.bt = (c.bt || 0) - dt) < 0 && typeof Force === 'undefined') for (const o of Cars.a) if (o.r && o.f > .5 && Math.abs(o.x - c.x) < 4.4 && Math.abs(o.z - c.z) < 4.4 && Sirens.bump(c, o) && Math.abs((o.y || 0) - c.y) < 2) { c.bt = 2.2; c.v *= .15; if (d < 50) Snd.play('honk'); break; } if (isWater(c.x, c.z) && !deckAt(c.x, c.z, c.y)) { c.x = ox; c.z = oz; hit = true; } const mv = Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, .001); if (hit && mv < Math.abs(c.v) * .5) { c.v *= 1 - 3 * dt; } c.st = go > 2 && mv < 1 && d > 8 ? c.st + dt : 0; if (c.st > 1.1) { c.st = 0; if (c.stk++ > (Net.id ? 2 : 14) && !inView(c.x, c.z)) { disposeTree(c.m); list.splice(list.indexOf(c), 1); return false; } c.rev = 1; c.a += rnd(-.5, .5); }
    const f = groundY(c.x + Math.sin(c.a) * 1.4, c.z + Math.cos(c.a) * 1.4, c.y + .5), b = groundY(c.x - Math.sin(c.a) * 1.4, c.z - Math.cos(c.a) * 1.4, c.y + .5); c.y = damp(c.y, (f + b) / 2, 12, dt); c.m.position.set(c.x, c.y + .05, c.z); c.m.rotation.set(Math.atan2(f - b, 2.8), c.a + Math.PI, 0, 'YXZ'); const fl = U.time.value * 5 % 1 < .5; c.m.userData.L[0].visible = fl; c.m.userData.L[1].visible = !fl;
    return true;
  },
  update(dt, P) {
    const G=Game, v=G.veh, spv=v?Math.abs(v.v):0;
    const seen=this.n && Dispatch.observe(dt,P);
    const units=Force.units(this.n,dt);
    if(this.n) {
      this.age+=dt;
      this.sp-=dt;
      if(this.sp<=0 && (!this.met || seen) && this.cops.filter(c=>!c.bye&&!c.dead).length<units) {
        const before=this.cops.length;
        this.spawn(P); this.sp=this.cops.length===before?1:4.5*Posse.WAIT;
      }
    }
    let close=Infinity;
    for(const c of [...this.cops]) {
      const d=Dispatch.distance(c,P);
      // Its crew is still on the way back: it doesn't drive off without them.
      const waits=c.bye && !c.dead && Law.a.some(o=>o.patrol===c);
      if(c.bye && !waits) c.ft=(c.ft||0)+dt;
      if(c.bye ? !waits && Posse.away(c,d) || d>260 : d>220) {
        disposeTree(c.m); this.cops.splice(this.cops.indexOf(c),1); continue;
      }
      if(!c.bye) close=Math.min(close,d);
      const target=Dispatch.last, remaining=Dispatch.distance(c,target);
      if(!c.bye && ((c.rt||0)<=0 || c.eye)) {
        c.goal=c.eye?target:this.route(c,target); c.rt=.55;
      }
      c.rt=(c.rt||0)-dt;
      const {x:tx,z:tz}=c.bye?Posse.off(c):c.goal;
      const pursuit=c.eye && v && spv>6;
      let go=c.bye?11:Math.min(pursuit?Math.min(23,spv+2):9+this.n*.5,
        Math.max(0,(remaining-(c.eye&&!pursuit?13:4))*1.3));
      if((c.men && !c.bye) || c.dead || waits) {go=0;c.rev=0;}
      let held=false;
      // Queue behind a stopped unit instead of pushing the lead SUV into the player.
      if(!c.bye && go>0) for(const o of this.cops) {
        if(o===c || o.bye || Sirens.first(c,o) || (o.men || o.dead) && remaining>20) continue;
        const x=o.x-c.x,z=o.z-c.z, sn=Math.sin(c.a),cs=Math.cos(c.a);
        const ahead=x*sn+z*cs;
        if(ahead>0 && Math.abs(x*cs-z*sn)<2.4) go=Math.min(go,Math.max(0,(ahead-5.6)*1.65));
        // Two that only wait for each other: the one that has to give way backs off.
        if(ahead>0 && ahead<6.5 && Math.abs(x*cs-z*sn)<2.4 && !o.men && Math.abs(o.v)<1.5) held=true;
      }
      if((c.qt=held?(c.qt||0)+dt:0)>1.5) {c.qt=0;c.rev=1.4;c.a+=rnd(-.4,.4);}
      if(!this.roll(c,tx,tz,go,dt,d,this.cops)) continue;
      if (!c.bye && v && d < 4.4 && v.t <= 0 && c.v > 8 && Math.abs(c.v - spv) > 5) { v.t = 1.3; v.v *= .76; Snd.play('hit'); G.shake(.4); if (v.K) Motor.crash(v, 8); }
    }
    if (this.n) {
      if(seen) { this.t=0; this.met=1; }
      else if(this.met || this.age>5) this.t+=dt*(v?.K?.calm?1.6:1)*(this.coming()?.2:1);
      if(this.t>=this.need()) {
        this.clear('You lost them','Out of sight. Radio quiet.');
        return;
      }
      const stopped=v?spv<1.2:Math.hypot(P.kx,P.kz)<.65;
      const detained=Law.a.some(o=>!o.retired && o.los && Dispatch.distance(o,P)<(v?4:2.2));
      this.box=stopped && detained && !UI.open?this.box+dt:0;
      if(this.box>3) {this.bust();return;}
      this.si = (this.si || 0) - dt; if (this.si < 0 && close < 110) { this.si = .42; Snd.tone(this.sf = this.sf === 640 ? 860 : 640, .4, { v: .07 * (1 - close / 110), type: 'triangle' }); } this.draw();
    }
  },
  /* off the street they cannot see you */
  away(dt) { if (this.n) { this.t += dt * 2.2; if (this.t > this.need()) this.clear('You lost them', 'They don’t take the train.'); this.draw(); } if (this.cops.length && Game.mode !== 'mini') { this.cops.forEach(c => disposeTree(c.m)); this.cops = []; } },
  draw() { const e = this.el(); const need = this.need(), k = this.n + '|' + (this.box>0) + '|' + (this.met || 0) + (this.t > .4 ? Math.ceil(need - this.t) : 'S'); if (k === this.k) return; this.k = k; e.style.display = this.n ? 'block' : 'none'; if (this.n) e.innerHTML = `<b>HEAT</b> ${'<i class="on"></i>'.repeat(this.n)}${'<i></i>'.repeat(5 - this.n)}<span>${this.box>0 ? 'Being detained' : this.t > .4 ? `Out of sight… ${Math.max(0, Math.ceil(need - this.t))}` : this.met ? 'They see you' : 'They’re on the way'}</span>`; },
  bust() { const G = Game, S = G.save, n = this.n, v = G.veh; this.n = 0; this.box = 0; if (Miss.on) Miss.fail('Pulled over.'); if (Jobs.j) Jobs.end(); Snd.play('lose'); UI.fade(() => { const hot = v && v.hot, own = v && v.gid, fine = Math.min(Math.floor(S.cash * .25), 15 + n * 20); S.cash -= fine; if (G.veh) { G.veh.gone = 1; const i = G.veh.src - 1; if (i >= 0) SHARES[i].taken = 1; Drive.off(1); } this.wipe(); const e = ENTS.reduce((a, b) => Math.hypot(b.x - G.P.x, b.z - G.P.z) < Math.hypot(a.x - G.P.x, a.z - G.P.z) ? b : a); G.toStreet(e.x - Math.sin(e.ry) * 2.4, e.z - Math.cos(e.ry) * 2.4, e.ry); UI.hud(); UI.card(`<h2>Pulled over</h2><p class="lead">${hot ? 'The car went back to its owner. They were… mostly grateful.' : own ? 'Your car’s back in your garage. They had it washed, weirdly.' : 'You explained yourself. It took a while.'}</p><p>${pick(['The desk sergeant gave you a transit map and a long look.', 'You spent an hour under a poster about responsible parking.', 'The coffee was worse than the fine.'])}</p><p class="dim">${fine ? `Fine: $${fine}.` : 'No fine. You looked like you couldn’t cover it.'}</p><div class="row"><button class="big" id="kx">Walk it off</button></div>`); $('kx').onclick = () => UI.card(null); }, 'License and registration', .6); }
};

/* ---------------- street races: what a fast car is for ---------------- */
const RACES = [
  { id: 'kelly', n: 'Kelly Drive Dash', pay: 90, re: /Kelly Drive/, pts: [[39.9690, -75.1870], [39.9760, -75.1935], [39.9850, -75.1985], [39.9945, -75.1945], [40.0040, -75.1935], [40.0085, -75.1965]] },
  { id: 'col', n: 'Columbus Boulevard Sprint', pay: 80, re: /Columbus/, pts: [[39.9190, -75.1400], [39.9270, -75.1420], [39.9350, -75.1420], [39.9440, -75.1415], [39.9540, -75.1385]] },
  { id: 'broad', n: 'Broad Street, Top to Bottom', pay: 140, re: /Broad Street/, pts: [[40.0090, -75.1505], [39.9960, -75.1535], [39.9810, -75.1565], [39.9660, -75.1602], [39.9560, -75.1625], [39.9430, -75.1652], [39.9290, -75.1682], [39.9170, -75.1708]] },
  { id: 'lanc', n: 'Main Line Midnight', pay: 150, re: /Lancaster/, pts: [[40.0030, -75.2780], [40.0080, -75.2920], [40.0150, -75.3050], [40.0205, -75.3165], [40.0275, -75.3280], [40.0370, -75.3420]] },
  { id: 'blvd', n: 'The Boulevard Dozen', pay: 170, re: /Roosevelt B/, pts: [[40.0170, -75.1480], [40.0230, -75.1300], [40.0290, -75.1080], [40.0350, -75.0830], [40.0430, -75.0620], [40.0540, -75.0480]] }
];
const Race = {
  on(re, x, z) { let b = null; for (const r of ROADS) if (r.c && !r.gone && re.test(r.n)) for (let i = 1; i < r.p.length; i++) { const A = r.p[i - 1], B = r.p[i], ex = B[0] - A[0], ez = B[1] - A[1], l = ex * ex + ez * ez || 1, t = clamp(((x - A[0]) * ex + (z - A[1]) * ez) / l), d = Math.hypot(x - A[0] - ex * t, z - A[1] - ez * t); if (!b || d < b.d) b = { r, d, s: r.cum[i - 1] + Math.sqrt(l) * t, sd: 1 }; } return b; },
  init() { for (const R of RACES) { R.p = R.pts.map(q => { const [x, z] = geoXZ(...q), f = this.on(R.re, x, z); const p = f ? f.r.pos(f.s) : V3(x, 0, z); return { x: p.x, z: p.z, a: f ? f.r.ang(f.s) : 0, r: f && f.r, sd: f ? f.sd : 1 }; }); let d = 0; for (let i = 1; i < R.p.length; i++) d += Math.hypot(R.p[i].x - R.p[i - 1].x, R.p[i].z - R.p[i - 1].z); R.len = d * 1.12; R.x = R.p[0].x; R.z = R.p[0].z; R.gold = Math.round(R.len / 21 + 4); R.silver = Math.round(R.len / 16.5 + 5); R.bronze = Math.round(R.len / 12 + 8); const q = R.p[0], w = q.r ? q.r.w : 5; Props.add(R.x, R.z, 170, () => { const G = new T3.Group(), g = new GB(); for (const s of [-1, 1]) { g.bx(s * (w + .7), -.4, 0, .25, 6.4, .25, '#22262b'); } g.box(0, 5.7, 0, w * 2 + 1.6, .8, .16, '#22262b'); const n = 22; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2) for (const s of [-1, 1]) g.box(-w - .7 + (i + .5) * (w * 2 + 1.4) / n, 5.52 + k * .36, s * .1, (w * 2 + 1.4) / n, .36, .03, '#f4f2ec', { glow: .25 }); G.add(g.mesh(MAT.vc, false)); return G; }, { ry: q.a }); } },
  card(R) { const b = Game.save.races[R.id], f = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; UI.card(`<h2>${esc(R.n)}</h2><p class="lead">${(R.len / CityScale.km).toFixed(1)} km · ${R.p.length - 1} gates</p><p>Hit every gate before the clock beats you. Traffic is real. So are mailboxes.</p><div class="goals"><div><b>Gold</b><span>${f(R.gold)} · ${$n(R.pay * 2)}</span></div><div><b>Silver</b><span>${f(R.silver)} · ${$n(R.pay * 1.2)}</span></div><div><b>Bronze</b><span>${f(R.bronze)} · ${$n(R.pay * .6)}</span></div></div><p class="dim">${b ? `Your best: ${f(b.t)} (${['', 'bronze', 'silver', 'gold'][b.m]}). ` : ''}A medal you already have pays 40%.</p><div class="row"><button class="big" id="rg">Line up</button><button id="mx">Not now</button></div>`); $('mx').onclick = () => UI.card(null); $('rg').onclick = () => { UI.card(null); if (!Miss.busy()) this.run(R); }; },
  run(R) { let i = 1, t = -3; const G = Game, v = G.veh; if (!v) return; const q = R.p[0], w = Math.atan2(R.p[1].x - q.x, R.p[1].z - q.z), a = Math.cos(q.a - w) > 0 ? q.a : q.a + Math.PI; v.h = a + Math.PI; v.v = 0; G.P.x = q.x; G.P.z = q.z; G.P.look = 0; const go = () => { const p = R.p[i]; Miss.go({ txt: `Gate ${i} of ${R.p.length - 1}`, x: p.x, z: p.z, r: R.reach || 9, n: R.n, quiet: 1, fn: () => { Snd.play('coin'); if (++i >= R.p.length) this.done(R, t); else go(); } }); }; const M = Miss.start({ n: R.n, race: 1, color: '#ff5ad0', txt: 'Ready…', upd: dt => { const o = t; t += dt; if (t < 0) { v.v = 0; if (Math.ceil(-t) !== Math.ceil(-o)) { Snd.play('ui'); M.txt = Math.ceil(-t) + '…'; } M.t = null; return; } if (o < 0) { Snd.play('horn'); UI.toast('GO!', '', 1); go(); } if (G.veh !== v) { Miss.fail('You got out of the car. It’s a car race.'); return false; } M.t = R.bronze - t + .01; M.bar = 1 - t / R.bronze; }, late: 'The clock won.' }); },
  done(R, t) { const S = Game.save, m = t <= R.gold ? 3 : t <= R.silver ? 2 : 1, o = S.races[R.id], full = R.pay * [0, .6, 1.2, 2][m], pay = Math.round(o && o.m >= m ? full * .4 : full); Miss.end(); S.races[R.id] = { m: Math.max(m, o ? o.m : 0), t: Math.min(t, o ? o.t : 1e9) }; Snd.play('win'); Game.earn(pay, `${['', 'Bronze', 'Silver', 'Gold'][m]}: ${t.toFixed(1)} seconds`); if (m === 3 && !(o && o.m === 3)) UI.toast('GOLD', RACES.every(r => (S.races[r.id] || {}).m === 3) ? 'Every race in the city. They’re gonna name a pothole after you.' : R.n, 4); Game.store(); }
};

/* ---------------- hooks ---------------- */
INTER.push((add, a, m, P) => {
  if (m !== 'street') return; const v = Game.veh, w = Steal.w; if (w) { a.push([-9, { wire: 'Touch it!', crank: 'Hold to crank', tug: 'Pull!' }[w.k] || 'Now!', () => Steal.hit()]); return; } const slow = !v || Math.abs(v.v) < 4;
  for (const p of PLACES) { if (p.dist > 60) continue; if (p.dealer && !v) p.spots.forEach(([x, z, k]) => { const q = L2W(p, x, z); add(q.x, q.z, 2.3, `Look at the ${MOTORS[k].n} (${$n(MOTORS[k].price)})`, () => { Snd.play('ui'); Deal.show(p.dealer, k); }); }); if (p.body && slow) { const q = p.baked ? L2W(p, 0, .8) : L2W(p, -2.6, v ? -2 : -5); add(q.x, q.z, v ? 6 : 3.6, v ? 'Body shop' : 'Body shop: sell a car', () => Deal.body(p.body), v ? -8 : .5); } }
  if (v && v.K && slow && !v.test && !Miss.on) for (const R of RACES) if (R.p) add(R.x, R.z, 11, 'Race: ' + R.n, () => Race.card(R), -12);
  if (v || Heat.box > 1) return; Steal.pt = (Steal.pt || 0) - 1; if (Steal.pt < 0) { Steal.pt = 6; Steal.pk = Steal.parked(P); } const q = Steal.pk; if (q && Math.hypot(q[2][0] - P.x, q[2][1] - P.z) < 4.6) a.push([1.1 + q.d * .5, `Steal this ${MOTORS[K2M[parkKind(q[2][0], q[2][1])]].s}`, () => { const k = Steal.parked(Game.P); if (k) Steal.hotwire(k); }, near(q.d, 1.7)]);
  for (const c of Cars.a) if (c.r && c.f > .8 && c.v < 6 && Math.abs((c.y || 0) - P.y) < 2 && Math.abs(c.x - P.x) < 7 && Math.abs(c.z - P.z) < 7) { const dx = P.x - c.x, dz = P.z - c.z, sn = Math.sin(c.a), cs = Math.cos(c.a), d = Math.hypot(Math.max(0, Math.abs(dx * cs - dz * sn) - .9), Math.max(0, Math.abs(dx * sn + dz * cs) - 2.1)); if (d < 2.4) a.push([1 + d * .5, `Take this ${MOTORS[K2M[c.k]].s}`, () => Steal.jack(c), near(d, 2.4)]); }
});
{
  const st = Game.street; Game.street = function (dt) { st.call(this, dt); const P = this.P, v = this.veh; this.pT = (this.pT || 0) - dt; if (this.pT < 0) { this.pT = .4; Props.stream(P); } Steal.update(dt, P); Heat.update(dt, P); if (v) { Motor.smoke(v, dt); if (v.K && v.K.charm && v.v > 3) this.save.hp = Math.min(this.maxHp(), this.save.hp + dt * 1.2); } else if (Motor.sm) Motor.sm.visible = false; for (const p of PLACES) if (p.tube && p.dist < 90) { const t = U.time.value; p.tube.userData.s.forEach((m, i) => { m.rotation.z = Math.sin(t * 3.1 + i * .7) * .16 + Math.sin(t * 7.3 + i) * .05; m.rotation.x = Math.cos(t * 2.3 + i * .5) * .14; }); } };
  const stp = Game.step; Game.step = function (dt) { if (this.space && !UI.open && !UI.fading && this.mode !== 'title' && this.mode !== 'mini') { Miss.update(dt); if (this.mode !== 'street') Heat.away(dt); } stp.call(this, dt); };
  const ko = Game.ko; Game.ko = function () { if (this.down) return; Heat.wipe(); Steal.stop(); if (Miss.on) Miss.fail('You ran out of Health.'); ko.call(this); };
  const bx = Game.bootExtra; Game.bootExtra = function () { bx.call(this); Race.init(); };
  const rs = Game.resume; Game.resume = function () { const S = this.save; for (const k of ['garage', 'homes']) if (!Array.isArray(S[k])) S[k] = []; for (const k of ['races', 'ms']) if (!S[k]) S[k] = {}; S.garage = S.garage.filter(g => g && MOTORS[g.m]); Motor.old(S); rs.call(this); };
  const tp = Game.toPlatform; Game.toPlatform = function (...a) { if (Steal.w) Steal.stop(); if (Miss.on && !Miss.on.rail) { if (this.veh || Miss.on.race || Miss.on.test) Miss.fail('You took the train instead. Respect.'); } tp.apply(this, a); };
  const kp = Game.onKey; Game.onKey = function (k) { if (Steal.w && (k === ' ')) { Steal.hit(); return; } kp.call(this, k); };
  /* longer runs that need wheels, on the same job board */
  const js = Jobs.start; Jobs.start = function (P) { if (!P || this.j) { js.call(this, P); return; } UI.card(`<h2>Job board</h2><p class="lead">${esc(P.h.name)}</p><div class="list"><button id="j1"><span>Nearby bag</span><em>$8 to $20</em></button><button id="j2"><span>Cross-town rush. You’ll want wheels</span><em>$60 to $200</em></button><button id="jc"><span>Courier questline</span><em>3 milestones</em></button></div><div class="row"><button id="mx">Not now</button></div>`); $('mx').onclick = () => UI.card(null); $('j1').onclick = () => { UI.card(null); js.call(this, P); }; $('j2').onclick = () => { UI.card(null); this.rush(P); }; $('jc').onclick = () => Courier.open(() => Jobs.start(P), P); };
  Jobs.rush = function (P) { let s = null; for (let k = 0; k < 8 && !s; k++) { s = this.spotNear(P.x, P.z, 800, 2300); if (s && (Math.abs(s.x) > 5200 || Math.abs(s.z) > 5200)) s = null; } if (!s) { this.go(P); return; } const d = Math.hypot(s.x - P.x, s.z - P.z), t = d / 8.2 + 45; this.j = { ph: 1, P, d, t, T: t, rush: 1, food: pick(P.h.food)[0] }; Snd.play('sel'); const ad = `${s.no} ${s.n}`; Game.save.wp = { x: s.x, z: s.z, n: 'Rush to ' + ad, job: 1 }; Marks.clear('job'); this.m = Marks.add(s.x, s.z, { tag: 'job', color: '#ff9a2a', r: 6, fn: () => this.drop() }); UI.toast('Rush: ' + hoodAt(s.x, s.z).n, `${ad}. ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} on the clock.`, 5); Game.reguide(); };
  const jd = Jobs.drop; Jobs.drop = function () { const j = this.j, van = Game.veh && Game.veh.K && Game.veh.K.haul ? 1.25 : 1; if (!j || !j.rush) { jd.call(this); if (van > 1 && j) Game.earn(3, 'The van helped', 1); return; } const S = Game.save, late = j.t <= 0, tip = late ? 0 : j.t / j.T * j.d / 26, pay = Math.round((late ? j.d / 34 : 14 + j.d / 15 + tip) * van * (S.items.tote ? 1.2 : 1) * (S.items.partner ? 1.2 : 1)); S.stats.del = (S.stats.del || 0) + 1; this.end(); Game.earn(pay, late ? 'Late, and cold. They paid. Barely.' : pick(['“From ACROSS TOWN? In THIS traffic?”', '“You’re out of your mind. Thank you.”', '“I timed you. I told my whole block.”'])); Snd.play('good'); Game.store(); };
}
