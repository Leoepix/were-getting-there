const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../../js/cornhub.js'), 'utf8');
/* the file on its own, with stand-ins for the parts of the game it touches */
function setup(saved, me = { x: 0, z: 0 }) {
  const Game = { save: { corn: saved }, store() {}, talk() { this.other = 1; }, mapPos: () => me, reguide() {} };
  const hub = (id, x, ...food) => ({ id, name: id, area: '', food, x });
  const HUBS = [hub('erie', 0, ['Pizza steak', 11], ['Grape soda', 2]), hub('zep', 100, ['The Zep, hot peppers', 9]), hub('far', 5000, ['Soup dumplings', 9], ['Egg tarts', 4], ['Noodles', 9], ['Pretzel', 3], ['Spicy mustard', 1], ['Slice', 3]), hub('away', 9000, ['Fries', 6]), hub('shore', null, ['Taffy', 4])];
  const world = {
    Game, SAVE0_EXTRA: {}, PLACEHOOK: [], STORES: [], HUBS, PLACES: HUBS.filter(h => h.x !== null).map(h => ({ h, x: h.x, z: 0 })), L2W: P => ({ x: P.x, z: P.z }),
    Eat: { start(n, then) { then(); } }, UI: { toast() {}, say() {} }, Snd: { play() {} }, foodKey: () => 'cake', clamp: (v, a, b) => Math.min(b, Math.max(a, v)), hoodAt: () => ({})
  };
  return { Game, C: vm.runInContext(src + '\nCornhub', vm.createContext(world)), eat: n => world.Eat.start(n, () => {}) };
}
test('broken and missing saves are repaired', () => {
  for (const bad of [undefined, null, 5, [], { ate: { 'Pizza steak': 99, x: 'y' }, fans: -3, like: 7 }]) {
    const c = setup(bad).C.corn();
    assert.equal(c.fans, 0); for (const k of ['follow', 'like', 'ate', 'met']) assert.equal(typeof c[k], 'object');
    for (const k in c.ate) assert.ok(c.ate[k] >= 0 && c.ate[k] <= 5);
  }
});
test('the hot page is the area, best looking first, and reaches further only when little is near', () => {
  const { C } = setup(), L = C.hot();
  assert.ok(L.every((D, i) => !i || D.looks <= L[i - 1].looks));
  assert.ok(L.some(D => D.S.id === 'far') && !L.some(D => D.S.id === 'away' || D.S.id === 'shore'));
  assert.ok(!L.some(D => /mustard/.test(D.n)));
});
test('every dish gets a caption with its blanks filled in', () => {
  const { C } = setup();
  for (const S of C.spots()) for (const D of S.food) for (const who of [null, C.author(D), ...Object.keys(C.CREATORS)]) assert.doesNotMatch(C.caption(D, who), /\{|undefined/);
});
test('only eaten dishes can be rated, and only the first rating brings followers', () => {
  const { C, eat } = setup();
  assert.equal(C.rate('Pizza steak', 5), 0);
  eat('Pizza steak'); eat('Glycerin suppositories'); assert.deepEqual(Object.keys(C.corn().ate), ['Pizza steak']);
  assert.ok(C.rate('Pizza steak', 5) > 0); assert.equal(C.rate('Pizza steak', 2), 0); assert.equal(C.corn().ate['Pizza steak'], 2);
});
test('following shows what you follow, and meeting a creator counts once', () => {
  const { C } = setup();
  assert.equal(C.following().length, 0);
  C.meet('zepski'); C.meet('zepski');
  assert.equal(C.corn().fans, 10); assert.ok(C.following().length && C.following().every(q => q[1] === 'zepski'));
});
