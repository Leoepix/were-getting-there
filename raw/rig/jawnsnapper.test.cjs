const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../../js/jawnsnapper.js'), 'utf8');
/* the file on its own, with stand-ins for the parts of the game it touches */
function setup(saved) {
  let title = 'Moody.', hood = 'Fishtown';
  const Game = { save: { snap: saved, stats: { time: 0 }, photos: {}, cash: 0 }, store() {}, talk() { this.other = 1; }, mapPos: () => ({ x: 0, z: 0 }), snap() { this.grab = () => {}; }, earn(n) { this.save.cash += n; } };
  const world = { Game, SAVE0_EXTRA: {}, PLACEHOOK: [], PLACES: [], SIGHTS: [{ id: 'penn', name: 'City Hall & William Penn' }], hoodAt: () => ({ n: hood }), UI: { toast() {}, say() {} }, Snd: { play() {} }, $: () => ({ querySelector: () => ({ textContent: title }) }) };
  const S = vm.runInContext(src + '\nSnapper', vm.createContext(world));
  return { Game, S, snap(t, w, c = 'data:image/jpeg;base64,AAAA') { title = t; hood = w; Game.snap(); Game.grab(c); return S.roll[0]; } };
}
test('broken and missing saves are repaired', () => {
  for (const bad of [undefined, null, 5, [], { fans: -3, like: 7, posts: [null, 4, { t: 'x', w: 'y', c: '"><b>' }] }]) {
    const d = setup(bad).S.data(); assert.equal(d.fans, 0); assert.equal(d.posts.length, 0); assert.equal(typeof d.like, 'object');
  }
});
test('everybody has three snaps, two replies and a place of their own', () => {
  const { S } = setup(), all = Object.values(S.STARS); assert.equal(all.length, 10); assert.equal(all.filter(C => C.odd).length, 5);
  for (const C of all) { assert.equal(C.say.length, 3); assert.equal(C.re.length, 2); } assert.equal(new Set(all.map(C => C.at)).size, 10);
});
test('the feed never repeats a snap or puts one person twice in a row, and changes with time', () => {
  const { S, Game } = setup(), ids = () => S.feed().map(p => p.id).join(); const first = ids();
  for (let r = 0; r < 60; r++) { Game.save.stats.time = r * 600; const L = S.feed(); assert.equal(new Set(L.map(p => p.id)).size, 12); L.forEach((p, i) => assert.ok(!i || p.who !== L[i - 1].who)); }
  assert.notEqual(ids(), first); assert.equal(S.feed(1).length, 0);
});
test('a new neighborhood or sight brings followers once', () => {
  const { S, snap } = setup();
  assert.ok(S.publish(snap('Moody.', 'Fishtown')) > 0); assert.equal(S.publish(snap('Art.', 'Fishtown')), 0);
  const P = snap('City Hall & William Penn', 'Fishtown'); assert.equal(P.s, 'penn'); assert.ok(S.publish(P) >= 30); assert.equal(S.publish(P), 0);
  snap('City Hall & William Penn', 'Fishtown'); assert.equal(S.roll.length, 0);
});
test('own pictures in the save stay few, sights use the album, and each rank pays once', () => {
  const { S, Game, snap } = setup(); Game.save.photos.penn = 'data:image/jpeg;base64,BBBB'; S.publish(snap('City Hall & William Penn', 'Logan Square'));
  for (let i = 0; i < 200; i++) S.publish(snap('Moody.', 'Hood ' + i));
  const d = S.data(); assert.equal(d.posts.filter(p => p.c).length, 6); assert.ok(d.posts.some(p => p.s === 'penn' && !p.c));
  assert.ok(d.fans > 1500); assert.equal(Game.save.cash, 375);
});
test('meeting somebody counts once and leaves other talk alone', () => {
  const { S, Game } = setup(); S.meet('mo'); S.meet('mo'); assert.equal(S.data().fans, 15); assert.ok(S.feed(1).every(p => p.who === 'mo'));
  Game.talk({}, 'hi'); assert.equal(Game.other, 1);
});
