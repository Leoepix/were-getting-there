/* opening9.js: how a new game begins.
   Open9 is the opening film: seven shots of the real city, no recorded video, about forty seconds, skippable at any moment. It borrows the title screen's mode, so nothing else in the game runs under it.
   Learn is the first mission, "First stop": walk, throw, stamp, ride. It teaches one thing at a time, survives a reload and can be turned down.
   save.open9 = { step } where 0 is never started, 1 to 5 the lesson, 9 finished or skipped */
'use strict';
Object.assign(SAVE0_EXTRA, { open9: { step: 0, tips: {} } }); Game.save.open9 = { step: 0, tips: {} };
const o9 = () => { const S = Game.save; if (!S.open9 || typeof S.open9 !== 'object') S.open9 = { step: 0, tips: {} }; if (!S.open9.tips) S.open9.tips = {}; return S.open9; };

/* ---------------- the film ---------------- */
const Open9 = {
  on: null,
  el() {
    let e = $('film9'); if (!e) {
      e = document.createElement('div'); e.id = 'film9'; e.innerHTML = '<i class="top"></i><i class="bot"></i><div class="cap" role="status"><b></b><p></p></div><div class="card9"><h2></h2><span></span></div><div class="blk"></div><button type="button">Skip</button>';
      document.body.append(e); e.querySelector('button').onclick = v => { v.stopPropagation(); this.skip(); };
    } return e;
  },
  say(who, t, o = {}) { const e = this.el().querySelector('.cap'); e.className = 'cap ' + (o.cls || ''); e.querySelector('b').textContent = who || ''; e.querySelector('p').textContent = t || ''; e.classList.toggle('on', !!t); if (t) Snd.say(t, { pitch: o.pitch || .92, rate: o.rate || 1.02 }); },
  card(a, b) { const e = this.el().querySelector('.card9'); e.querySelector('h2').textContent = a || ''; e.querySelector('span').textContent = b || ''; e.classList.toggle('on', !!a); },
  play(done) {
    if (this.on) return; const G = Game; if (G.veh) Drive.off(1); if (G.T) G.kill(G.T); G.mode = 'title'; G.space = null; W.cam.removeFromParent(); W.scene.add(W.cam); G.hand.visible = false; UI.show('hud', false); UI.say(); G.line = LN.L;
    const T = G.T = makeTrain(LN.L, 1, false); T.s = 640; T.v = 0; placeTrain(T); setDoors(T, 0); this.on = { i: -1, t: 0, d: 0, done, G: new T3.Group(), day: W.day, w: W.weather }; W.weather = 'clear'; W.scene.add(this.on.G); this.el().classList.add('on'); document.body.classList.add('film'); Inp.unlock(); this.next();
  },
  next() {
    const o = this.on; if (o.off) { o.off(); o.off = null; } while (o.G.children.length) disposeTree(o.G.children[0]); this.card(); const s = SHOTS9[++o.i]; if (!s) { this.end(); return; }
    o.t = 0; o.now = 0; o.d = s.d; o.s = s; const e = this.el(); e.querySelector('.blk').style.opacity = 1; s.in(o); this.cam(0); const p = W.cam.position.clone(); streamWorld(LN.L, Game.T.s, p, true); streamNear(p, 90); this.say(...(s.say || ['', '']));
  },
  cam(dt) { const o = this.on, u = clamp(o.t / o.d), [p, q, f] = o.s.cam(u, o, dt); W.cam.position.copy(p); W.cam.up.set(0, 1, 0); W.cam.lookAt(q); if (W.cam.fov !== (f || 50)) { W.cam.fov = f || 50; W.cam.updateProjectionMatrix(); } W.cam.updateMatrixWorld(true); },
  update(dt) { const o = this.on, now = performance.now(), real = Math.min(1, (now - (o.now || now)) / 1000); o.now = now; o.t += Game.hold ? dt : Math.max(dt, real); /* by the clock, so that a slow computer sees fewer frames and not a longer film */ this.cam(dt); this.el().querySelector('.blk').style.opacity = Math.max(clamp(1 - o.t / .45), clamp((o.t - o.d + .4) / .4)); if (o.t >= o.d) this.next(); },
  skip() { if (this.on && !this.on.out) this.end(); },
  /* put the game back as it was before the film */
  clear() { const o = this.on, G = Game; if (o.off) o.off(); disposeTree(o.G); if (G.T) G.kill(G.T); G.T = null; this.on = null; W.day = o.day; W.weather = o.w; this.say(); this.card(); this.el().classList.remove('on'); document.body.classList.remove('film'); UI.show('hud', true); G.hand.visible = true; },
  end() { const o = this.on; if (!o || o.out) return; o.out = 1; this.say(); UI.fade(() => { if (this.on !== o) return; this.clear(); o.done && o.done(); }, '', .5); }
};
{ const f = Game.titleCam; Game.titleCam = function (dt) { if (Open9.on) { if (!Open9.on.out) Open9.update(dt); } else f.call(this, dt); }; }
/* anything else that puts the player somewhere ends the film */
for (const k of ['toStreet', 'toPlatform']) { const f = Game[k]; Game[k] = function (...a) { if (Open9.on) Open9.clear(); return f.apply(this, a); }; }
addEventListener('keydown', e => { if (Open9.on && !e.repeat && [' ', 'Enter', 'Escape', 'e', 'E'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); Open9.skip(); } }, true);

/* things only the film needs */
const FILM9 = {
  /* somebody the player has yet to meet, standing where they really stand */
  who(o, id, day) { const F = FRIENDS[id], G = o.G, m = friendMesh(id), y = F.up ? F.up() : groundY(F.x, F.z); m.position.set(F.x, y + .05, F.z); m.rotation.y = F.ry; G.add(m); const had = F.hide; F.hide = 1; if (F.m) F.m.visible = false; if (F.mk) F.mk.visible = false; o.off = () => { F.hide = had; if (F.m) F.m.visible = true; }; o.y = y; o.F = F; W.day = day; },
  round(u, o, a0, a1, r0, r1, h = 1.5, look = 1.3) { const F = o.F, a = F.ry + lerp(a0, a1, u), r = lerp(r0, r1, u); return [V3(F.x + Math.sin(a) * r, o.y + h, F.z + Math.cos(a) * r), V3(F.x, o.y + look, F.z), 42]; },
  /* him, as nobody has seen him yet: a hill of stopped cars with its headlights on */
  shape() { const g = new GB(), R = new RNG(5); for (let i = 0; i < 46; i++) { const a = R.r(0, TAU), y = R.r(0, 1), r = (1 - y * .72) * 4.6; g.base = new T3.Matrix4().compose(V3(Math.cos(a) * r, y * 9.5, Math.sin(a) * r * .8), new T3.Quaternion().setFromEuler(new T3.Euler(R.r(-.4, .4), a, R.r(-.5, .5))), V3(1.1, 1.1, 1.1)); const c = R.pick(['#101116', '#15131a', '#0c0d11']); g.bx(0, 0, 0, 1.8, .7, 4.2, c); g.bx(0, .7, -.2, 1.5, .55, 2, '#08090c'); g.box(0, .45, 2.12, 1.4, .1, .05, '#5a1410', { glow: 1.2 }); } g.base = null; g.bx(0, 9, 0, 4.2, 2.6, 3, '#120d10'); g.bx(0, 11.6, -.2, 3.4, 1.3, 2.2, '#0a0b0f'); for (let i = 0; i < 9; i++) g.box(-1.2 + i * .3, 9.7, 1.56, .12, .9, .1, '#8a2a18', { glow: 1.4 }); for (const s of [-1, 1]) { g.add('cyl24', s * 1.3, 10.9, 1.52, .56, .2, .56, '#ffe9a0', { rx: Math.PI / 2, glow: 5 }); g.box(s * 1.3, 11.62, 1.7, 1.7, .34, .3, '#0a0608', { rz: s * .3 }); } return g.mesh(); }
};
const mid9 = f => (u, o, dt) => f(u * u * (3 - 2 * u), o, dt);
const SHOTS9 = [
  { d: 6.5, say: ['DOLORES', 'Thirty-one years I’ve driven the El. Six counties, five lines, and I never got tired of looking at it.'], in() { W.day = .29; Game.T.s = 640; }, cam: mid9(u => [V3(lerp(-150, -70, u), lerp(74, 54, u), lerp(190, 150, u)), V3(0, 30, 0), 46]) },
  { d: 6, say: ['DOLORES', 'Used to be, you’d wait six minutes. Now everything’s late. Everywhere, all at once.'], in(o) { W.day = .34; Game.T.s = 560; Game.T.v = 17; o.h = 0; }, cam(u, o, dt) { const T = Game.T, l = LN.L; T.v = Math.max(0, T.v - dt * (u > .22 ? 7.5 : 1)); T.s += T.v * dt; placeTrain(T); if (T.v <= 0 && !o.h) { o.h = 1; Snd.play('horn'); } const p = l.pos(612, -9), q = l.pos(T.s + 4, 0); return [V3(p.x, l.y(612) + 5.2 - u * .8, p.z), V3(q.x, l.y(T.s) + 1.9, q.z), 48]; } },
  { d: 6.5, say: ['DOLORES', 'And there’s fellas with cones for heads makin’ sure it stays that way. Somebody’s behind that. Nobody’ll say who.'], in(o) {
    W.day = .36; const [ax, az] = geoXZ(39.9405, -75.1668), q = roadAt(ax, az, 60), r = q.r, G = o.G, L = [], K = ['sedan', 'suv', 'pickup', 'coupe']; o.r = r; o.s0 = clamp(q.s, 30, r.len - 60); const ks = Object.keys(MOTORS).filter(k => !MOTORS[k].ride && ['pip', 'commuter', 'hauler', 'ridge', 'stoga', 'kelpius'].includes(k));
    for (let i = 0; i < 9; i++) for (const n of [-1, 1]) { const s = o.s0 + i * 5.1 + (n > 0 ? 1.2 : 0), p = r.pos(s, n * Math.min(1.9, r.w * .4)), k = ks[(i * 3 + (n > 0 ? 1 : 0)) % ks.length]; L.push([k, p.x, roadY(p.x, p.z, r, s) + .06, p.z, r.ang(s) + (n > 0 ? 0 : Math.PI) + (hash2(i, n + 4) - .5) * .5, MOTORS[k].cols[i % MOTORS[k].cols.length]]); }
    G.add(standCars(L)); o.c = [0, 1, 2, 3, 4].map(i => { const m = new T3.Group(), s = o.s0 + 5 + i * 5.6; EN.cone.mk({}).forEach(q => m.add(q)); const p = r.pos(s, (i % 2 ? .5 : -.4)); m.position.set(p.x, roadY(p.x, p.z, r, s) + .05, p.z); m.userData.y = m.position.y; m.rotation.y = r.ang(s) + Math.PI; G.add(m); return m; }); o.h = 0; },
    cam(u, o) { o.c.forEach((m, i) => { m.position.y = m.userData.y + Math.abs(Math.sin(o.t * 5 + i * 1.3)) * .5; m.rotation.y += Math.sin(o.t * 3 + i) * .01; }); if (o.t > o.h) { Snd.play('honk'); o.h = o.t + .9 + hash2(o.t * 9 | 0, 2); } const r = o.r, s = o.s0 - 5 + u * 9, p = r.pos(s, .4), q = r.pos(s + 14, 0), y = roadY(p.x, p.z, r, s); return [V3(p.x, y + 2.5 + u * .7, p.z), V3(q.x, y + 1.1, q.z), 50]; } },
  { d: 3.3, say: ['DOLORES', 'But this city’s got regulars. One of ’em builds things he probably shouldn’t.'], in(o) { FILM9.who(o, 'theo', .37); }, cam: (u, o) => FILM9.round(u, o, .75, .35, 3.4, 2.5) },
  { d: 3.1, say: ['DOLORES', 'One hears music nobody else can hear yet.'], in(o) { FILM9.who(o, 'jameo', .4); }, cam: (u, o) => FILM9.round(u, o, -.8, -.3, 3.6, 2.7) },
  { d: 3.1, say: ['DOLORES', 'And one’s been watching the trains his whole life. He saw it coming.'], in(o) { FILM9.who(o, 'isaac', .38); }, cam: (u, o) => FILM9.round(u, o, .3, .75, 2.5, 3.3) },
  { d: 7, say: ['', ''], in(o) { W.day = .93; const m = FILM9.shape(); m.scale.setScalar(4.4); m.rotation.y = .12; o.m = m; o.G.add(m); o.said = 0; Snd.play('boom'); Snd.tone(41, 6, { v: .26, type: 'sawtooth', to: 30 }); },
    cam(u, o) { const e = 1 - Math.pow(1 - u, 2); o.m.position.set(-17, lerp(-46, 4, e) + Math.sin(o.t * 1.3) * .4, -44); if (o.t > 1.5 && !o.said) { o.said = 1; Open9.say('UNKNOWN SIGNAL', 'Good evening, Philadelphia. You are going nowhere.', { cls: 'bad', pitch: .2, rate: .8 }); Game.glitch = .8; } if (o.t > 4.4 && o.said === 1) { o.said = 2; Game.glitch = 1; Snd.play('alarm'); } return [V3(-9.8 + u, 3.4 + u * 2, 60), V3(-5, lerp(15, 29, e), 0), 58]; } },
  { d: 5.5, say: ['DOLORES', 'This here’s a Passport to Philly. Thirty stops. Nobody’s ever filled one. Start at 69th Street, hon.'], in(o) { W.day = .33; const P = HUBS[0].P; o.P = P; o.y = groundY(P.x, P.z); o.c = 0; }, cam: mid9((u, o) => { if (o.t > 2 && !o.c) { o.c = 1; Open9.card('We’re Getting There', 'All of Philadelphia. Eventually.'); Snd.play('chime'); } const a = L2W(o.P, lerp(8, 3, u), lerp(15.5, 12, u)), b = L2W(o.P, 0, 0); return [V3(a.x, o.y + lerp(5.5, 3, u), a.z), V3(b.x, o.y + 5, b.z), 50]; }) }
];

/* ---------------- the first mission ---------------- */
const Learn = {
  start9() { const P = HUBS[0].P, q = L2W(P, -10.5, 1.5); return [q.x, q.z, P.ry - Math.PI / 2 + .12]; },
  spot() { const P = HUBS[0].P; return L2W(P, -1.6, 1); },
  t: (k, p) => Inp.touch ? p : k,
  /* Dolores waits outside the Tower while the lesson lasts */
  dolores() { if (this.m) return; const q = this.spot(), s = this.start9(), m = this.m = kitPerson({ seed: 69, body: 'f', pose: 'wave', hat: 'conductor', shirt: '#1f3f7a', pants: '#20242c', hair: '#8b8b8b', plain: 1 }); m.position.set(q.x, groundY(q.x, q.z) + .05, q.z); m.rotation.y = Math.atan2(s[0] - q.x, s[1] - q.z); W.city.add(m); },
  gone() { if (this.m) disposeTree(this.m); this.m = null; },
  skip(q) { const o = o9(); o.step = 9; Game.save.tut = 1; this.gone(); if (Miss.on && Miss.on.learn) Miss.end(); Game.store(); if (!q) UI.toast('The city’s yours', this.t('The keys are along the bottom. Pause (P) lists all of them.', 'Pause lists every control.'), 5); },
  mission() { const M = Miss.start({ n: 'First stop', learn: 1, color: '#ffd23f', fail: why => { if (/dev mode/.test(why || '')) Learn.skip(1); else Learn.again(); }, upd: dt => this.upd(dt), off: () => { if (!Learn.quiet) Learn.gone(); } }); return M; },
  /* knocked out half way: pick it up again once the player is back on their feet */
  again() { const n = o9().step; clearTimeout(this.rt); this.rt = setTimeout(() => { if (o9().step !== n || n < 1 || n > 5 || Miss.on) return; if (Game.playing()) this.begin(n === 2 ? 1 : n === 5 ? 4 : n); else this.again(); }, 900); },
  begin(step = 1) { const o = o9(); o.step = step; Game.save.tut = 1; Learn.quiet = 1; this.mission(); Learn.quiet = 0; this.dolores(); this.go(step); Game.store(); },
  go(n) {
    const o = o9(); o.step = n; this.w = 0; const q = this.spot(), T = HUBS[0].pos, S0 = LN.L.st[0], el = S0.curb ? S0.sp[0] : S0.ent;
    if (n === 1) Miss.go({ txt: this.t('Walk to Dolores. W A S D moves you, the mouse looks around.', 'Walk to Dolores. Left thumb moves you, right thumb looks around.'), x: q.x, z: q.z, r: 3, n: 'Dolores', fn: () => this.meet() });
    else if (n === 2) { let k = 0; const go = () => { if (o9().step !== 2 || Combat.on) return; Miss.go({ txt: this.t('Click to throw pretzels at the cone-heads. X dodges.', 'Tap Throw to pelt the cone-heads. Dodge gets you clear.') }); Game.streetFight(['cone', 'cone'], { max: 2, at: () => { const c = L2W(HUBS[0].P, 6 + 2 * (k++ % 2), 1.4); return V3(c.x, groundY(c.x, c.z), c.z); }, onWin: () => { Snd.play('win'); Game.heal(40, true); this.go(3); }, onLose: () => { this.w = 1; } }); for (const e of Combat.list) { e.hp = e.max = 30; } }; if (Game.mode === 'street' && !Combat.on) go(); else this.w = 1; }
    else if (n === 3) Miss.go({ txt: this.t('Stand on the gold circle and press E to play the Tower.', 'Stand on the gold circle and tap Use to play the Tower.'), x: T.x, z: T.z, r: .01, n: 'The Tower Theater' });
    else if (n === 4) { UI.say('Dolores', 'One down. Now go upstairs and catch the El. Everything else in this town is on a line somewhere.'); Miss.go({ txt: this.t('Walk to the 69th Street station and press E to go in.', 'Walk to the 69th Street station and tap Use to go in.'), x: el.x, z: el.z, r: .01, n: '69th Street station' }); }
    else if (n === 5) Miss.go({ txt: this.t('Wait for the doors to open, then press E to board.', 'Wait for the doors to open, then tap Use to board.') });
    else this.done();
  },
  meet() { Talk.run('dolores', ['There you are. New rider, right? I can tell. You looked both ways for a train that’s on a bridge.', 'This is your Passport. Thirty stops: the food, the games, the good stuff. Fill it and maybe we find out who’s jamming up my city.', 'And take a pretzel. Throw it if you have to. See those two by the door? You have to.'], null, [['Show me', () => this.go(2)], ['I know my way around', () => this.skip()]]); },
  upd(dt) {
    const o = o9(), G = Game, m = G.mode; if (o.step >= 9) return; if (this.m && G.P && m === 'street') { const a = Math.atan2(G.P.x - this.m.position.x, G.P.z - this.m.position.z); this.m.rotation.y += angDiff(this.m.rotation.y, a) * Math.min(1, dt * 3); }
    if (o.step < 4 && G.save.stamps[HUBS[0].id]) { this.go(4); return; }
    if (o.step === 2 && this.w && m === 'street' && !Combat.on && !UI.open && !UI.fading) { const q = this.spot(); if (this.w === 1) { this.w = 2; Miss.go({ txt: 'Catch your breath, then go back to Dolores.', x: q.x, z: q.z, r: 5, n: 'Dolores', fn: () => this.go(2) }); } }
    if (o.step < 4 && (m === 'platform' || m === 'train')) { this.go(m === 'train' ? 6 : 5); return; }
    if (o.step === 4 && m === 'platform') this.go(5); else if (o.step >= 4 && o.step < 6 && m === 'train') this.go(6); else if (o.step === 5 && m === 'street') this.go(4);
  },
  done() { const o = o9(); o.step = 9; Miss.end(); this.gone(); Snd.play('win'); Game.earn(20, 'Dolores', true); Game.store(); UI.toast('You’re riding', `${this.t('Press M', 'Tap Map')} for your Passport and the map. The next stop on your list is already marked.`, 7); }
};
/* a new game: film, then the sidewalk outside the Tower, then the lesson */
Game.intro = function () { setTimeout(() => Open9.play(() => { Game.toStreet(...Learn.start9()); Game.P.pitch = .1; Learn.begin(1); }), 0); };
{ const f = Game.resume; Game.resume = function () { f.call(this); const n = o9().step; if (n > 0 && n < 6 && !Open9.on) Learn.again(); }; }
/* other people's missions step over the lesson politely: starting one ends it */
{ const f = Miss.busy; Miss.busy = function () { if (this.on && this.on.learn) { Learn.skip(1); return false; } return f.call(this); }; }

/* ---------------- an easier first hour ---------------- */
{ const f = Game.hurt; Game.hurt = function (d, env) { const s = o9().step, n = this.count(); if (s > 0 && s < 6) { if (this.save.hp - d * 1.2 < 25) d = Math.max(0, (this.save.hp - 25) / 1.4); if (d < .5) { this.inv = Math.max(this.inv || 0, .5); return; } } else if (n < 4 && !(Combat.list || []).some(e => e.boss)) d *= .55 + n * .11; return f.call(this, d, env); }; }
const Tip9 = {
  say(id, a, b) { const t = o9().tips; if (t[id]) return false; t[id] = 1; UI.toast(a, b, 7); return true; }, T: 0,
  update(dt) {
    this.T -= dt; if (this.T > 0) return; this.T = 1; const G = Game, S = G.save, o = o9(), L = Learn.t; if (!o.step || !G.playing() || UI.fading || Combat.on || G.count() > 8) return; const v = G.veh;
    if (S.hp < 45 && G.mode === 'street' && this.say('hp', 'Running on empty', `Food fixes that. Walk up to any food cart or corner store and ${L('press E', 'tap Use')}.`)) return;
    if (v && v.type === 'car' && this.say('car', 'You’re driving', L('W is gas, S is brake, Space is the handbrake, Shift is boost. E parks it.', 'Left thumb: up is gas, down is brake, sideways steers.'))) return;
    if (v && v.type === 'bike' && this.say('bike', 'On a bike', L('W pedals, A and D steer, E hops off anywhere.', 'Left thumb pedals and steers. Use hops off anywhere.'))) return;
    if (G.mode === 'train' && G.T && G.T.state === 'run' && o.step >= 9 && G.save.stats.legs !== 0 && this.say('ride', 'While you ride', L('Hold F to go faster. N naps through to a later stop. C takes a photo out the window.', 'Hold Go to speed up. The Map button plans a trip.'))) return;
    if (G.count() === 2 && G.mode === 'street') this.say('two', 'Two stamps', `The gold line on your map leads to the next one. Or ignore it and wander. ${L('Press Y for your phone.', '')}`);
  }
};
{ const f = Game.step; Game.step = function (dt) { f.call(this, dt); if (this.mode !== 'title') Tip9.update(dt); }; }
if (typeof CAST !== 'undefined') CAST.dolores = { name: 'Dolores', tag: 'Drives the El. Thirty-one years.' };

/* dev mode: watch it again, or take the lesson again */
{ const f = DevUI.missions; DevUI.missions = function () {
  const A = f.call(this), o = o9(), at = Learn.start9(), n = o.step, home = { n: 'First stop', x: at[0], z: at[1], a: at[2] };
  A.unshift({ k: 'Opening', n: 'The opening film', s: 'Forty seconds', d: n > 0, go: () => this.to(home), start: () => { if (this.busy()) return; this.stop(); this.street(); const P = Game.P, q = [P.x, P.z, P.yaw]; Open9.play(() => Game.toStreet(...q)); }, fin: () => { if (!o.step) o.step = 9; }, reset: () => { o.step = 0; } },
    { k: 'Opening', n: 'First stop', s: n >= 9 ? 'Done' : n ? 'Step ' + n : 'Not started', d: n >= 9, go: () => this.to(home), start: () => { if (this.busy()) return; this.stop(); this.to(home, 1); this.soon(() => Learn.begin(1)); }, fin: () => Learn.skip(1), reset: () => { Learn.skip(1); o.step = 0; } }); return A;
}; }
