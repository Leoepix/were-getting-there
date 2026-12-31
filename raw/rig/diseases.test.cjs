const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../../js/diseases.js'), 'utf8');
/* the file on its own, with stand-ins for the parts of the game it touches. dice: what Math.random gives */
function setup(saved, dice = .5) {
  const toasts = [], el = () => ({ append() {}, prepend() {}, style: {}, classList: { toggle() {} } }), D = { v: dice };
  const Game = {
    save: { cash: 1000, hp: 100, stats: { time: 0 } }, P: { x: 0, y: 0, z: 0, yaw: 0, kx: 0, kz: 0 }, mode: 'street', pace: 1, kos: 0, T: null,
    heal(n) { this.save.hp = Math.min(100, this.save.hp + n); }, hurt(d) { this.save.hp -= d; }, store() {}, step(dt) { this.pace = 1; this.save.stats.time += dt; }, playing: () => true, count: () => 5, shake() {}, popW() {}, earn() {}, reguide() {},
    ko() { this.kos++; this.save.hp = 70; }, mapPos() { return this.P; }
  };
  const UI = { toast: a => toasts.push(a), say() {}, hud() {}, hudText(b, t) { this.line = t; }, pause() {}, card() {} }, off = () => ({ on: null });
  const M = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) Object.defineProperty(M, k, { value: Math[k], writable: true, configurable: true }); M.random = () => D.v;
  const world = {
    Math: M, Game, UI, SAVE0_EXTRA: {}, Snd: { tone() {}, nz() {}, play() {} }, $: el, document: { createElement: el, querySelector: () => null }, Eat: { start(n, then) { then(); } },
    Combat: off(), Final: off(), GuestFight: off(), Miss: off(), Talk: off(), Home: { in: null }, Inn: {}, Under: () => null, Sand: { dead: 0 }, Dev: {}, DevUI: { sky: () => '', places: () => [] }, sb: () => ({}), Net: { id: null }, Peds: { a: [] },
    Bank: { pay(n) { if (Game.save.cash < n) return false; Game.save.cash -= n; return true; }, paymentLabel: () => '' }, Disasters: { current: null }, DisasterUI: { map() {} }, Stomach: { sites: [] }, U: { time: { value: 0 } }, W: { day: .5, weather: 'clear' },
    PLACEHOOK: [], INTER: [], cityPins: () => [], isWater: () => false, isPark: () => false, waterY: () => 0, outside: () => true, solidAt: () => false, inView: () => false, EYE: {}, FX8: { emit() {} }, V3: () => ({}),
    rnd: (a, b) => (a + b) / 2, pick: a => a[0], esc: x => x, TAU: 6.283, setTimeout: f => f(), console
  };
  const S = vm.runInContext(src + '\nSick', vm.createContext(world)); if (saved !== undefined) Game.save.sick = saved;
  const ped = (x, o) => { const p = { r: {}, x, y: 0, z: 0, spawnId: 1, ...o }; world.Peds.a.push(p); return p; };
  return { Game, UI, S, world, toasts, ped, D, wait: sec => { for (let i = 0; i < sec * 2; i++) Game.step(.5); } };
}

test('every disease can be caught, explained and got over', () => {
  const { S } = setup();
  for (const [id, D] of Object.entries(S.ILL)) {
    assert.ok(D.n && D.sym.length && D.fx.length && D.how && D.fact, id); assert.ok(D.by.length || id === 'pneumonia', id);
    for (const m of [...Object.keys(D.cure), ...Object.keys(D.pre || {}), ...D.ease, ...(D.bad || [])]) assert.ok(S.CURES[m], id + ' ' + m); if (D.vax) assert.ok(S.SHOTS[D.vax], id);
    if (D.germ === 'virus') for (const m of Object.keys(D.cure)) assert.ok(!S.CURES[m].anti, id + ' is a virus');
  }
  for (const id of Object.keys(S.CURES)) if (!['mask', 'spray', 'tabs'].includes(id)) assert.ok(Object.values(S.ILL).some(D => id in D.cure || id in (D.pre || {}) || D.ease.includes(id)), id + ' treats nothing');
});
test('mumps: quiet first, then slower, then over and immune', () => {
  const { S, Game, wait } = setup(); S.give('mumps'); wait(60); assert.equal(S.felt().length, 0); assert.equal(Game.pace, 1);
  wait(90); assert.equal(S.felt()[0], 'mumps'); assert.ok(Game.pace < 1); wait(430); assert.equal(S.has(), false); assert.equal(S.expose('mumps'), false); assert.equal(Game.kos, 0);
});
test('untreated cholera ends in hospital, salts hold it, a drip ends it', () => {
  const a = setup(); a.S.give('cholera', { now: 1 }); a.wait(400); assert.equal(a.Game.kos, 1); assert.equal(a.S.has(), false);
  const b = setup(); b.S.give('cholera', { now: 1 }); b.S.buy('ors'); b.S.buy('ors'); for (let i = 0; i < 4; i++) { b.S.use('ors'); b.wait(135); } b.wait(20); assert.equal(b.Game.kos, 0); assert.equal(b.S.has(), false);
  const c = setup(); c.S.give('cholera', { now: 1 }); assert.equal(c.S.given('drip'), true); c.wait(35); assert.equal(c.S.has(), false);
});
test('a mild disease never takes the last of your Health', () => {
  const { S, Game, wait } = setup(); Game.save.hp = 25; S.give('noro', { now: 1 }); wait(190); assert.ok(Game.save.hp >= 18); assert.equal(Game.kos, 0);
});
test('a prescription takes a checkup, and antibiotics do nothing for a virus', () => {
  const { S, wait, toasts } = setup(); S.give('strep', { now: 1 }); assert.equal(S.buy('amox'), false); S.check(); assert.equal(S.buy('amox'), true); S.use('amox'); wait(65); assert.equal(S.has(), false);
  S.buy('amox'); S.give('flu', { now: 1 }); const left = S.me().have.flu.left; S.use('amox'); assert.equal(S.me().have.flu.left, left); assert.equal(toasts.at(-1), 'Amoxicillin');
  const e = setup(); e.S.me().kit.azi = 1; e.S.give('ecoli', { now: 1 }); const was = e.S.me().have.ecoli.left; e.S.use('azi'); assert.ok(e.S.me().have.ecoli.left > was);
});
test('rabies: shots before symptoms work, afterwards nothing does', () => {
  const a = setup(); a.S.give('rabies'); a.wait(60); assert.equal(a.S.given('pep'), true); assert.equal(a.S.has(), false);
  const b = setup(); b.S.give('rabies', { now: 1 }); b.S.given('pep'); assert.equal(b.S.has('rabies'), true); b.wait(200); assert.equal(b.Game.kos, 1);
});
test('vaccines and masks cut the risk', () => {
  const { S, D } = setup(); S.vaccinate('mmr'); assert.equal(S.expose('mumps'), false); D.v = .01; assert.equal(S.expose('mumps'), true);
  const m = setup(); m.S.buy('mask'); m.S.use('mask'); assert.equal(m.S.expose('flu'), false); assert.equal(m.S.expose('lyme'), true);
});
test('a tsunami leaves bad water, a tornado does not', () => {
  for (const [id, n] of [['tornado', 0], ['hailstorm', 0], ['tsunami', 1], ['hurricane', 1]]) {
    const { S, world, wait, Game } = setup(undefined, .2); world.Disasters.current = { id, t: 12, ox: 0, oz: 0, status: '' }; wait(1); world.Disasters.current = null; wait(1);
    assert.equal(S.zones.length, n, id); world.Eat.start('Hoagie', () => {}); assert.equal(S.has('cholera'), !!n, id); if (!n) continue;
    Game.P.x = 0; wait(610); assert.equal(S.zones.length, 0);
  }
  const t = setup(undefined, .2); t.S.flood('tsunami', 0, 0); t.S.buy('tabs'); t.world.Eat.start('Hoagie', () => {}); assert.equal(t.S.has(), false); assert.equal(t.S.me().kit.tabs, 5);
});
test('people make people ill, but never the whole street, and helping cures them', () => {
  const { S, D, ped, world } = setup(); const L = Array.from({ length: 20 }, (_, i) => ped(50 + i * .1)); S.infect(L[0], 'flu'); D.v = .001; S.me().rate = 'off'; for (let i = 0; i < 50; i++) S.crowd(1);
  const n = L.filter(p => S.ill(p)).length; assert.ok(n > 3 && n <= 8, n); S.me().kit.fever = 1; S.help(L[0]); assert.equal(S.ill(L[0]), ''); assert.equal(S.infect(L[0], 'flu'), false); L[0].spawnId++; assert.equal(S.infect(L[0], 'flu'), true);
  L[1].spawnId++; assert.equal(S.ill(L[1]), '');
});
test('a quest can bring its own disease, which never turns up by chance', () => {
  const { S, ped } = setup(undefined, .1), heard = []; S.on((w, id) => heard.push(w + ' ' + id)); S.add('quest', { n: 'Quest fever', by: ['air'], cure: { drip: 5 } }); const p = ped(5), far = ped(500);
  const o = S.outbreak({ id: 'quest', x: 0, z: 0, r: 50, share: .5 }); assert.equal(S.ill(p), 'quest'); assert.equal(S.ill(far), ''); S.treat(p); S.end(o); S.give('quest', { now: 1 }); S.cure('quest');
  assert.deepEqual(heard, ['ped quest', 'treated quest', 'over quest', 'catch quest', 'ill quest', 'cured quest']);
  for (let i = 0; i < 300; i++) { const q = setup(undefined, i / 300); q.S.add('quest', { by: ['air'] }); for (const w of ['air', 'food', 'touch']) q.S.chance(w, 1e9); assert.equal(q.S.has('quest'), false); }
});
test('nothing is caught by chance when off, new, in a mission or freshly recovered', () => {
  for (const f of [q => q.S.rate('off'), q => { q.Game.count = () => 0; }, q => { q.world.Miss.on = {}; }, q => { q.S.me().calm = 9; }, q => { q.world.Dev.god = 1; }]) { const q = setup(); f(q); assert.equal(q.S.chance('air', 1e9), false); }
  const q = setup(); assert.ok(q.S.chance('air', 1e9));
});
test('odd and older saves load', () => {
  for (const o of [null, 7, [], { have: { nope: {}, flu: null, cold: { left: 'x' } }, kit: { fever: -2, zz: 4 }, rate: 'constructor' }]) { const { S, wait } = setup(o); wait(2); assert.equal(S.me().rate, 'normal'); assert.deepEqual(Object.keys(S.me().kit), []); assert.equal(S.has('flu'), false); }
});
