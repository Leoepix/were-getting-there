const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../../js/stomach.js'), 'utf8');
/* the file on its own, with stand-ins for the parts of the game it touches */
function setup(saved) {
  const toasts = [], el = () => ({ append() {}, set innerHTML(v) {}, classList: { toggle() {} } });
  const Game = {
    save: { cash: 100, hp: 10, stats: { time: 0 } }, buff: {}, P: { x: 0, z: 0 }, mode: 'street', got: 0,
    heal(n) { this.got = n; }, store() {}, step() {}, playing: () => true, menu() {}, reguide() {}
  };
  const UI = { toast: (a, b) => toasts.push(a), say() {}, hud() {}, hudText() {}, pause() {}, fade(cb) { cb(); }, card() {} };
  const Eat = { m: null, start(n, then) { then(); } }, none = { on: null };
  const world = {
    Game, UI, Eat, SAVE0_EXTRA: {}, Snd: { tone() {}, nz() {}, play() {} }, $: el, document: { createElement: el, querySelectorAll: () => [], querySelector: () => null },
    Inn: { menu(t, l, list) { this.list = list; } }, Dungeon: { snack() {} }, Far: { tick() {} }, Happen: { KIND: { hoagie: { done: () => [] } } }, Ev8: { K: { party: { go() {} } } }, Mini: { run() {} },
    Combat: { on: false }, Final: { on: false }, GuestFight: { on: false }, Sand: { dead: 0 }, Cab: { on: false }, Talk: { on: false }, Home: { in: null },
    Bank: { pay(n) { if (Game.save.cash < n) return false; Game.save.cash -= n; return true; }, available: () => Game.save.cash, paymentLabel: () => '' },
    PLACEHOOK: [], cityPins: () => [], MapV: { cat() {} }, DevUI: { places: () => [] }, INTER: [], FOOD: {}, HUBS: [{ id: 'trucks', food: [] }], STORES: [{ id: 'mart', menu: [] }],
    geoXZ: () => [0, 0], pick: a => a[0], setTimeout: f => f()
  };
  const ctx = vm.createContext(world), S = vm.runInContext(src + '\nStomach', ctx);
  if (saved !== undefined) Game.save.gut = saved;
  const wait = sec => { for (let i = 0; i < sec * 4; i++) Game.step(.25); };
  return { Game, UI, Eat, S, world, toasts, wait, eat: (n, hp) => Eat.start(n, () => Game.heal(hp)) };
}
const jammed = (level = 1, o) => { const q = setup(o); const g = q.S.gut(); g.f = 0; g.jam = level; return q; };

test('low-fiber meals back you up, then really back you up', () => {
  const { S, Game, eat, wait } = setup();
  eat('Whiz wit', 90); eat('Whiz wit', 90); assert.equal(S.gut().jam, 0);
  eat('Whiz wit', 90); assert.equal(S.gut().jam, 1);
  wait(1); assert.equal(Game.pace, S.PACE[1]);
  eat('Whiz wit', 90); assert.equal(Game.got, 54);
  eat('Whiz wit', 90); assert.equal(S.gut().jam, 2);
});
test('fiber keeps you regular, and drinks change nothing', () => {
  const { S, eat } = setup();
  for (let i = 0; i < 12; i++) { eat('Whiz wit', 90); eat('Hot roasted peanuts', 25); eat('Birch beer', 20); }
  assert.equal(S.gut().jam, 0);
});
test('enough fiber clears the first stage on its own', () => {
  const { S, eat, wait } = jammed(1);
  eat('Farm-stand peach', 25); assert.equal(S.gut().dose, null);
  eat('Smoothie, enormous', 40); assert.equal(S.gut().dose.id, 'meal');
  wait(50); assert.equal(S.gut().jam, 0);
});
for (const strong of ['supp', 'lemon', 'milk', 'night']) test(`${strong} clears the worst case, and not before its time`, () => {
  const { S, wait } = jammed(2), R = S.CURE[strong]; assert.equal(S.buy(strong), true); assert.equal(S.gut().kit[strong], R.q);
  assert.equal(S.use(strong), true);
  if (R.t) { wait(R.t - 2); assert.equal(S.gut().jam, 2); wait(6); }
  assert.equal(S.gut().jam, 0); assert.equal(S.gut().kit[strong] || 0, R.q - 1);
});
for (const mild of ['soft', 'fiber', 'prune']) test(`${mild} undoes one step`, () => {
  const { S, wait } = jammed(2), R = S.CURE[mild]; S.buy(mild); S.use(mild); wait(R.t + 4); assert.equal(S.gut().jam, 1);
  const b = jammed(1); b.S.buy(mild); b.S.use(mild); b.wait(R.t + 4); assert.equal(b.S.gut().jam, 0);
});
test('laxatives are refused when regular, fiber powder is not', () => {
  const { S } = setup(); S.buy('supp'); S.buy('fiber');
  assert.equal(S.use('supp'), false); assert.equal(S.gut().kit.supp, 3);
  assert.equal(S.use('fiber'), true); assert.equal(S.gut().f, 100); assert.equal(S.gut().dose, null);
});
test('one medicine at a time, and none without money', () => {
  const { S, Game } = jammed(1); S.buy('milk'); assert.equal(S.use('milk'), true); assert.equal(S.use('milk'), false); assert.equal(S.gut().kit.milk, 1);
  Game.save.cash = 2; assert.equal(S.buy('supp'), false); assert.equal(S.gut().kit.supp, undefined);
});
test('relief waits until you are on foot and out of a fight', () => {
  const { S, Game, world, wait } = jammed(1); S.buy('lemon'); S.buy('supp'); S.use('lemon');
  Game.veh = {}; wait(60); assert.equal(S.gut().jam, 1); assert.equal(S.use('supp'), false);
  Game.veh = null; Game.mode = 'train'; wait(5); assert.equal(S.gut().jam, 1);
  Game.mode = 'street'; world.Combat.on = true; wait(5); assert.equal(S.gut().jam, 1);
  world.Combat.on = false; wait(5); assert.equal(S.gut().jam, 0);
});
test('a night’s sleep finishes the slow tablets, and time alone helps in the end', () => {
  const { S, Game, wait } = jammed(2); S.buy('night'); S.use('night'); wait(1); Game.save.stats.time += 240; wait(4); assert.equal(S.gut().jam, 0);
  const b = jammed(2); b.wait(1000); assert.equal(b.S.gut().jam, 0);
});
test('switched off, food does nothing', () => {
  const { S, Game, eat, wait } = setup(); S.gut().off = 1;
  for (let i = 0; i < 9; i++) eat('Whiz wit', 90);
  wait(1); assert.equal(S.gut().jam, 0); assert.equal(Game.got, 90); assert.equal(Game.pace, 1);
});
test('old and broken saves load', () => {
  for (const bad of [null, 5, 'x', [], {}, { f: NaN, jam: 9, kit: { supp: -3, nope: 4, milk: 'x' }, dose: { id: 'toString', t: 1 }, last: [[1], null, ['A', 7]] }]) {
    const { S, wait } = setup(bad), g = S.gut(); wait(2);
    assert.ok(g.f >= 0 && g.f <= 100); assert.ok([0, 1, 2].includes(g.jam)); assert.equal(Object.keys(g.kit).length, 0); assert.equal(g.dose, null); assert.equal(g.last.length, 0);
  }
});
test('counters: low food heals less when backed up, things that aren’t food are left alone', () => {
  const { S, world } = jammed(2); world.Inn.menu('Lunch', '', [['Cannoli', 7, 40, 'Sweet.'], ['The paper', 3, 10, 'News.']]);
  assert.equal(world.Inn.list[0][2], 14); assert.match(world.Inn.list[0][3], /Low fiber/); assert.equal(world.Inn.list[1][2], 10);
  assert.equal(S.rate('A large', 'Smoothies'), 2); assert.equal(S.rate('The paper'), null);
});
