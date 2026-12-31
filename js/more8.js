/* more8.js: version 8 reaching into the rest of the game. The board on your wall at home, the story page of the passport,
   picture settings in the pause menu, and dev mode's list of everything new. */
'use strict';
{
  const defaults = { gfx: 'high', gfxA: 0, mblur: 1, density: 'high' };
  Object.assign(SAVE0_EXTRA, defaults);
  Object.assign(Game.save, defaults);
}

/* ---------------- home: a corkboard with red string on it, and what you brought back ---------------- */
{
  const on = () => { const q = s8(); return q.act >= 2 || q.end; }, ex = Home.extra;
  Home.extra = function (H, K) {
    ex.call(this, H, K); H.brd = null; if (!this.own(H.id) || !on()) return; const { S, g } = K, q = this.spot(H, S, .8, .16, 1) || this.spot(H, S, .8, .16, 0); if (!q) return; S.push([q[0], q[1], .8, .16, q[2]]); const c = Math.cos(q[2]), s = Math.sin(q[2]), at = (u, y, v = 0) => [q[0] + c * u + s * v, y, q[1] - s * u + c * v], bx = (u, y, v, w, h, d, col, o) => g.box(...at(u, y, v), w, h, d, col, { ry: q[2], ...o });
    bx(0, .42, 0, 1.5, .84, .3, '#5a3a24'); bx(0, 1.62, -.1, 1.6, 1.1, .05, '#3a2a1c'); bx(0, 1.62, -.07, 1.5, 1, .03, '#b98a54'); const s0 = s8(), ids = Object.keys(LTS), P = [];
    ids.forEach((id, i) => { const u = -.55 + (i % 3) * .55, y = 1.86 - (i / 3 | 0) * .46, got = s0.lt.includes(id); bx(u, y, -.045, .26, .32, .012, got ? '#f4f0e6' : '#d8d2c2'); bx(u, y + .03, -.036, .18, .17, .008, got ? LTS[id].col : '#2a2d33'); if (got) { bx(u, y, -.028, .34, .03, .006, '#d0202a', { rz: .7 }); bx(u, y, -.027, .34, .03, .006, '#d0202a', { rz: -.7 }); } P.push(at(u, y + .15, -.02)); });
    for (let i = 0; i < 5; i++) { const a = P[i], b = P[i + 1]; g.rod(V3(...a), V3(...b), .006, '#d0202a'); }
    /* on the shelf under it: the keys, the tapes, and a hood ornament once you've earned one */
    for (let i = 0; i < Math.min(11, Story.keys()); i++) bx(-.62 + i * .075, .87, .06, .03, .02, .13, i % 2 ? '#d8b04a' : '#b9bec4', { glow: .15 }); s0.tapes.forEach((t, i) => bx(.3 + (i % 4) * .13, .87 + (i >> 2) * .05, -.04, .11, .035, .07, ['#22252a', '#c8641a', '#2a5a8a'][t % 3]));
    if (s0.end) { const p = at(-.35, .86, -.04); g.cyl(...p, .11, .05, '#2a2d31'); g.add('torusT', p[0], p[1] + .2, p[2], .11, .11, .3, '#ffd23f', { ry: q[2], glow: .8 }); } H.brd = [q[0] + s * .75, q[1] + c * .75];
  };
  Home.board = function () {
    const q = s8(), S = Game.save, li = (a, b, id) => `<button ${id !== undefined ? `data-b="${id}"` : 'disabled'}><span>${a}</span><em>${b}</em></button>`; const T = q.tapes.slice().sort((a, b) => a - b);
    UI.card(`<h2>The board</h2><p class="lead">${q.end ? 'It’s finished. You keep it up anyway.' : q.shell ? 'All the string goes to one place. Down.' : 'Photos, string, and a lot of question marks.'}</p><h3>Who runs the street for him</h3><div class="list">${Object.keys(LTS).map(id => { const L = LTS[id], d = q.lt.includes(id); return Story.open(id) || d ? li(esc(d || Story.met(id) ? EN[id].name : '???'), d ? 'Finished' : esc(L.hint), d ? undefined : 'l:' + id) : li('???', 'Nothing yet. Keep collecting stamps.'); }).join('')}</div><h3>Gridley Holding</h3><div class="list">${q.heard.includes('money') || q.jobs ? Object.keys(BANKS).map(id => { const B = BANKS[id], n = q.banks[id]; return li(n ? esc(B.n) : 'A bank in ' + esc(B.hood), n ? esc(B.box) : 'Not yet', 'b:' + id); }).join('') : '<p class="dim">Somebody pays for all of this.</p>'}</div>${T.length ? `<h3>Tapes, ${T.length} of ${TAPES.length}</h3><div class="list">${T.map(i => li('Tape ' + (i + 1), esc(TAPES[i][0].split('. ')[0]), 't:' + i)).join('')}</div>` : ''}<div class="row"><button class="big" id="bx">Done</button></div>`);
    $('bx').onclick = () => UI.card(null); $('card').querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const [k, id] = b.dataset.b.split(':'); UI.card(null); if (k === 't') { Talk.run('barn', TAPES[+id].slice()); return; } const o = k === 'l' ? LTS[id] : BANKS[id].pos; S.wp = { x: o.x, z: o.z, n: k === 'l' ? (Story.met(id) ? EN[id].name : LTS[id].hint) : 'The bank in ' + BANKS[id].hood }; S.track = null; Game.reguide(); UI.toast('Pin set', S.wp.n, 2.4); });
  };
  INTER.push((add, a, m) => { const H = Home.in; if (m !== 'street' || !H || Home.tour || !H.brd) return; const w = Home.W(H, H.brd[0], H.brd[1]); add(w.x, w.z, 1.1, 'Look at the board', () => Home.board()); });
  /* a place already furnished gets the board as soon as there is something to pin on it */
  let had = null; const en = Home.enter; Home.enter = function (H, ...r) { const k = JSON.stringify([s8().lt.length, s8().tapes.length, s8().end, on(), Game.save.bosses.length]); if (had !== null && had !== k && H.G && this.own(H.id)) this.empty(H); had = k; return en.call(this, H, ...r); };
}

/* ---------------- passport: the story so far, on the City page ---------------- */
{
  const ct = cityTab; cityTab = function (B) {
    ct(B); const q = s8(), S = Game.save, T = Math.round(Story.threat() * 100), g = (a, b, c = '') => `<div class="gt ${c}"><b>${a}</b><span>${b}</span></div>`, [n, t] = Disc.count(), A = ['Everybody’s Late', 'The Squeeze', 'The Board', 'Under'][q.act - 1], row = (h, l, f) => `<section><h3>${h}<small>${l}</small></h3><div class="grid fr">${f}</div></section>`, go = (id, n, s, d) => `<button data-s8="${id}" class="${d ? 'got' : ''}"><b>${esc(n)}</b><span>${esc(s)}</span></button>`;
    const e = document.createElement('div'); e.innerHTML = row(q.end ? 'You beat him' : `Act ${['One', 'Two', 'Three', 'Four'][q.act - 1]}: ${A}`, q.act > 1 && !q.end ? `His grip: ${T}%` : '', (q.act > 1 ? Object.keys(LTS).map(id => { const d = q.lt.includes(id), o = Story.open(id); return o || d ? go('l:' + id, d || Story.met(id) ? EN[id].name : '???', d ? 'Finished. You have ' + LTWIN[id].key + '.' : LTS[id].hint, d) : g('???', 'Not on the map yet'); }).join('') : g('Something’s wrong', 'Everything is late, and nobody knows why.')) + (q.act > 1 ? g(`${Story.keys()} of 11 locks open`, q.end ? 'And the twelfth.' : q.shell ? 'The door under City Hall is open.' : 'There’s a door under City Hall.', Story.keys() >= 11 ? 'got' : '') : '') + (q.top ? g(`${q.top + 1} of 7 floors`, `Tapes found: ${q.tapes.length} of ${TAPES.length}`) : ''))
      + (q.heard.includes('money') || q.jobs ? row('Gridley Holding', `${Object.keys(q.banks).length} of 5`, Object.keys(BANKS).map(id => { const b = BANKS[id], d = q.banks[id], c = Vault.cool(id); return go('b:' + id, d ? b.n : 'A bank in ' + b.hood, d ? c > 0 ? `Cleaned out. Back in ${Math.ceil(c / 60)} min` : `Hit ${d} ${d > 1 ? 'times' : 'time'}. They refilled it.` : 'Loud by day, quiet at night', d); }).join('')) : '')
      + row('On two wheels', '', g(`${(q.nm.best || 0).toLocaleString()} points`, 'Best run') + g(`${q.nm.wheel || 0} seconds`, 'Longest wheelie') + g(`${q.nm.n || 0}`, 'Near misses')) + row('Found', `${n} of ${t}`, g(`${S.stats.ev || 0} street events`, 'Orange marks on the map. They don’t wait.'));
    while (e.lastChild) B.prepend(e.lastChild); B.querySelectorAll('[data-s8]').forEach(b => b.onclick = () => { const [k, id] = b.dataset.s8.split(':'), o = k === 'l' ? LTS[id] : BANKS[id].pos; S.wp = { x: o.x, z: o.z, n: b.querySelector('b').textContent === '???' ? LTS[id].hint : b.querySelector('b').textContent }; S.track = null; Snd.play('sel'); UI.closePass(); Game.reguide(); UI.toast('Pin set', S.wp.n); });
  };
}

/* ---------------- pause: how it looks ---------------- */
{
  const ps = UI.pause; UI.pause = function () {
    const was = this.open; ps.call(this); if (was || this.open !== 'card' && !$('p-go')) return; const o = document.querySelector('#card .opts'); if (!o) return; const S = Game.save;
    o.insertAdjacentHTML('beforeend', `<label>Graphics<select id="v-gfx">${Object.keys(Gfx.L).map(k => `<option value="${k}" ${Gfx.lv === k ? 'selected' : ''}>${Gfx.L[k].n}</option>`).join('')}</select></label><label>Crowds and traffic<select id="v-density">${Object.keys(DENSITY).map(k => `<option value="${k}" ${(DENSITY[S.density] ? S.density : 'high') === k ? 'selected' : ''}>${DENSITY[k].n}</option>`).join('')}</select></label><label class="ck"><input type="checkbox" id="v-gfxa" ${S.gfxA ? 'checked' : ''}> Automatically lower graphics when FPS drops</label><label class="ck"><input type="checkbox" id="v-mb" ${S.mblur ? 'checked' : ''}> Motion blur</label>`);
    $('v-density').onchange = e => { S.density = e.target.value; Peds.t = 0; Game.store(); };
    $('v-gfx').onchange = e => {
      S.gfx = e.target.value; S.gfxA = 0; $('v-gfxa').checked = false;
      Game.q = null; W.quality = 1; Gfx.st = 0;
      Gfx.set(S.gfx, 1); Game.store();
    };
    $('v-gfxa').onchange = e => { S.gfxA = e.target.checked ? 1 : 0; Gfx.st = 0; Game.store(); };
    $('v-mb').onchange = e => { S.mblur = e.target.checked ? 1 : 0; };
  };
  const bg = Game.begin; Game.begin = function (c) { bg.call(this, c); const S = this.save; if (S.gfx && S.gfx !== Gfx.lv) Gfx.set(S.gfx, 1); };
  const st = Game.step; Game.step = function (dt) { st.call(this, dt); Gfx.slow(dt); };
  /* the resolution steps down first (see Game.frame). If that isn't enough, drop a whole level, and say so once */
  Gfx.slow = dt => { const q = Game.q, S = Game.save; if (!q || !S.gfxA || UI.open || document.hidden || Game.covered()) { Gfx.st = 0; return; } if (q.i >= 3 && q.a > 21) Gfx.st = (Gfx.st || 0) + dt; else Gfx.st = Math.max(0, (Gfx.st || 0) - dt * 2); if (Gfx.st > 7) { Gfx.st = -8; const K = ['ultra', 'high', 'med', 'low', 'phone', 'lite'], k = K[K.indexOf(Gfx.lv) + 1]; if (k) { Gfx.set(k, 1); S.gfx = k; q.t = q.up; UI.toast('Graphics: ' + Gfx.L[k].n, 'Turned down to keep it smooth. Change it in the pause menu.', 4); } } };
}

/* ---------------- dev mode ---------------- */
{
  const D = DevUI, lv = Dev.leave; Dev.leave = function () { if (Dungeon.on) Dungeon.out(); if (Vault.on) Vault.out(); return lv.call(this); };
  const stt = D.street; D.street = function () { if (Under()) { if (Combat.on) Combat.end(true); const w = Under().way(); Under().out(); Dev.go(w[0], w[1] + 3); } return stt.call(this); };
  D.meet = function (id) { if (this.busy()) return; this.stop(); Dev.setFly(0); const L = LTS[id]; this.to({ n: EN[id].name, x: L.x, z: L.z, a: L.a }, 1); this.soon(() => Lair.begin(id)); };
  D.down = function (k, f) { if (this.busy()) return; this.stop(); Dev.setFly(0); const q = s8(), go = () => { if (f) f(); }; q.shell = 1; if (Vault.on) Vault.out(); if (Dungeon.on) { Dungeon.go(k); if (f) this.soon(go); return; } this.street(); Dungeon.enter(k); if (f) { clearTimeout(this.tm); this.tm = setTimeout(() => { if (Dev.on && Dungeon.on) go(); }, 2600); } };
  D.rob = function (id, m) { if (this.busy()) return; this.stop(); Dev.setFly(0); const b = BANKS[id], w = [b.pos.x, b.pos.z, b.P.ry]; if (s8().bankT) delete s8().bankT[id]; this.to({ n: b.n, x: w[0] + Math.sin(w[2]) * 3, z: w[1] + Math.cos(w[2]) * 3, a: w[2] }, 1); if (m === 'quiet') { W.day = .95; if (Dev.lock !== null) Dev.lock = .95; } this.soon(() => Vault.enter(id, m)); };
  D.event = function (k) { if (this.busy()) return; this.stop(); this.street(); for (const e of Ev8.a.slice()) Ev8.rm(e); const P = Game.P; for (let i = 0; i < 40 && !Ev8.a.length; i++) Ev8.spawn({ x: P.x + rnd(-80, 80), z: P.z + rnd(-80, 80), yaw: P.yaw }, k); const e = Ev8.a[0]; if (e) this.to({ n: 'Street event', x: e.x + 5, z: e.z + 5 }, 1); else UI.toast('No room here', 'Try a street with more space.', 2); };
  const om = D.missions; D.missions = function () {
    const A = om.call(this), S = Game.save, q = s8(), G = Game, ms = (k, n, s, d, o) => ({ k, n, s, d, ...o }), i = A.findIndex(a => a.n.includes('the finale')), N = [];
    for (const id in LTS) { const d = q.lt.includes(id), L = LTS[id]; N.push(ms('Lieutenants', EN[id].name, d ? 'Beaten' : Live.rules ? `Shows up at level ${Bosses.LEVEL[id]}` : `Shows up at ${L.need} stamps`, d, { start: () => this.meet(id), go: () => this.to({ n: EN[id].name, x: L.x, z: L.z, a: L.a }), fin: () => { if (!d) q.lt.push(id); }, reset: () => { q.lt = q.lt.filter(k => k !== id); } })); }
    N.push(ms('Gridlock', 'On the El: Gridlock', q.shell ? 'Beaten' : 'Needs 11 keys and every stamp', !!q.shell, { start: () => { q.shell = 0; this.ride('L', () => G.startFinal()); }, fin: () => { q.shell = 1; Story.act(4); }, reset: () => { q.shell = 0; q.end = 0; } }));
    DLV.forEach((L, k) => N.push(ms('Gridlock', 'City Hall ' + L.n, q.end || q.lv > k ? 'Cleared' : 'Not cleared', !!q.end || q.lv > k, { start: () => this.down(k), fin: () => { q.lv = Math.min(DLV.length - 1, Math.max(q.lv, k + 1)); q.top = Math.max(q.top, q.lv); if (k === DLV.length - 1) { q.end = 1; S.done = true; } }, reset: () => { if (q.end) { q.end = 0; S.done = false; } q.lv = Math.min(q.lv, k); } })));
    N.push(ms('Gridlock', 'The end: Gridlock, all three of him', q.end ? 'Beaten' : 'The last mission', !!q.end, { start: () => { Dungeon.stage = 0; this.down(6, () => { const P = G.P; P.x = DX; P.z = DZ + 6.5; }); }, fin: () => { q.shell = 1; q.end = 1; S.done = true; Story.act(4); }, reset: () => { q.end = 0; S.done = false; } }));
    for (const id in BANKS) { const b = BANKS[id], d = !!q.banks[id]; N.push(ms('Banks', b.n, d ? `Hit ${q.banks[id]} times` : b.hood, d, { start: () => this.rob(id, 'loud'), go: () => this.rob(id, 'quiet'), gl: 'Quiet', fin: () => { q.banks[id] = 1; }, reset: () => { delete q.banks[id]; } })); }
    for (const k in Ev8.K) N.push(ms('Street events', Ev8.K[k].n, Ev8.K[k].h, false, { start: () => this.event(k), fin: () => { }, reset: () => { } }));
    if (i >= 0) A.splice(i, 1, ...N); else A.push(...N); return A;
  };
  const pl = D.places; D.places = function () {
    if (this.pl) return this.pl; const A = pl.call(this), add = (c, n, s, x, z, a, more) => A.push({ c, n, s, x, z, a, more, f: (n + ' ' + s).toLowerCase() }); const w = Dungeon.way(); add('Story', 'The door under City Hall', 'Seven floors', w[0], w[1], w[2], [['Inside', () => this.down(s8().lv)]]);
    for (const id in LTS) add('Story', EN[id].name, LTS[id].hint, LTS[id].x + 6, LTS[id].z + 6, undefined, [['Fight', () => this.meet(id)]]); for (const id in BANKS) { const b = BANKS[id]; add('Banks', b.n, b.hood, b.pos.x + Math.sin(b.P.ry) * 3, b.pos.z + Math.cos(b.P.ry) * 3, b.P.ry, [['Loud', () => this.rob(id, 'loud')], ['Quiet', () => this.rob(id, 'quiet')]]); } return A;
  };
  const sk = D.sky; D.sky = function () {
    return sk.call(this) + this.h('Gridlock’s grip', Math.round(Story.threat() * 100) + '%') + this.seg([['As earned', undefined], ['None', 0], ['Some', .35], ['Bad', .7], ['Total', 1]].map(([l, v]) => this.b(l, () => { Story.force = v; }, Story.force === v))) + this.seg([this.b('Unfreeze the city', () => { Story.thaw = !Story.thaw; }, Story.thaw), this.b('Find every hidden place', () => { for (const p of basePins()) { const id = Disc.key ? Disc.key(p) : null; if (id && !s8().disc.includes(id)) s8().disc.push(id); } for (const id in FRIENDS) if (!s8().disc.includes('f:' + id)) s8().disc.push('f:' + id); UI.toast('Everything has a name', '', 2); })])
      + this.h('Act') + this.seg([1, 2, 3, 4].map(n => this.b(['One', 'Two', 'Three', 'Four'][n - 1], () => { const q = s8(); q.act = n; if (n < 4) { q.shell = 0; } }, s8().act === n))) + this.h('Graphics') + this.seg(Object.keys(Gfx.L).map(k => this.b(Gfx.L[k].n, () => Gfx.set(k), Gfx.lv === k)));
  };
  const sp = D.stop; D.stop = function () { if (Final.on) { if (Combat.on) Combat.end(true); Final.end(); } return sp.call(this); };
  const off = D.off; D.off = function () { off.call(this); Story.force = undefined; Story.thaw = 0; };
}
