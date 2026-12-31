'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../../js', f), 'utf8');
/* both files on their own, with stand-ins for the parts of the game they touch */
function setup(saved) {
  const Game = { save: { cash: 5000, stats: { time: 0 } }, step() {}, resume() {}, onKey() {}, store() {}, reguide() {}, heal() {}, playing: () => true, mapPos: () => ({ x: 0, z: 0 }), P: { x: 0, z: 0 } };
  const off = { on: false }, ctx = vm.createContext({
    Game, SAVE0_EXTRA: {}, CAST: {}, KITF: {}, SKIN: ['#8a5a3c'], PLACEHOOK: [], INTER: [], UI: { hud() {}, toast() {}, say() {}, card() {} }, Snd: { play() {} }, $: () => null, Miss: off, Combat: off, Final: off, GuestFight: off, Talk: off,
    Heat: { n: 0 }, Sand: { dead: 0 }, Under: () => null, Home: { in: null }, Cast: { rm() {}, put() {} }, Mates: { a: [], has: () => false, drop() {} }, cityPins: () => [], pick: a => a[0],
    spot: (x, z) => ({ x, z }), roadAt: () => null, Bank: { pay(n) { if (Game.save.cash < n) return false; Game.save.cash -= n; return true; } }
  });
  const B = vm.runInContext(read('bjl-people.js') + read('bjl.js') + '\nBJL', ctx); if (saved !== undefined) Game.save.bjl = saved;
  return { B, Game, get: k => vm.runInContext(k, ctx) };
}
test('everybody is an adult, and every date can be played', () => {
  const { get } = setup(), J = get('JAWNS'), S = get('JSPOT'), lines = new Set();
  for (const q of [...Object.values(J).flatMap(j => j.q || []), ...get('JTALK')]) { assert.equal(q.length, 4, q[0]); assert.ok(!lines.has(q[0]), q[0]); lines.add(q[0]); assert.equal(new Set(q.slice(1).map(a => a[0])).size, 3); for (const a of q.slice(1)) assert.ok(a.length === 2 && a[0].length < 46 && a[1], q[0]); }
  for (const j of Object.values(J)) if (j.bad !== 'cone') { assert.ok(j.age >= 21, j.name); if (!j.bad) { assert.ok(S[j.fav], j.name); assert.ok(j.q.length >= 4); } }
});
test('left rejects, right matches, and the first right swipe always does', () => {
  const { B } = setup(); B.left('tasha'); assert.ok(!B.deck().includes('tasha')); B.again(); assert.ok(B.deck().includes('tasha'));
  assert.equal(B.right('mei', .99), 'match'); assert.equal(B.right('rosa', .99), 'no'); assert.equal(B.right('kofi', .1), 'match'); assert.equal(B.right('prince'), 'scam'); assert.deepEqual([...B.matches()], ['mei', 'kofi']);
});
test('the filter keeps nonbinary people in', () => { const { B } = setup(); B.data().show = 'm'; const d = B.deck(); assert.ok(d.includes('jules') && d.includes('nick') && !d.includes('dora')); });
test('one relationship at a time, and three fresh questions each date', () => {
  const { B } = setup(); B.right('mei', 0); B.right('kofi', 0); const q = B.questions('mei'); assert.equal(new Set(q.map(a => a[0])).size, 3); assert.ok(q.every(a => a[0][0] === 'o'));
  B.official('mei'); assert.equal(B.beau(), 'mei'); assert.equal(B.matches().length, 0);
  for (let i = 0; i < 12; i++) { const r = B.questions('mei'); assert.equal(new Set(r.map(a => a[0])).size, 3); B.data().p.mei.dates++; B.data().p.mei.asked.push(...r.map(a => a[0])); }
});
test('kids come with or without a wedding, grow up, and outlast a breakup', () => {
  const { B, Game } = setup(); B.right('mei', 0); B.official('mei'); assert.equal(B.expect(0), false); const p = B.data().p.mei; p.love = 70;
  assert.equal(B.expect(0), true); assert.equal(B.expect(0), false); const k = B.born('  A name that is far too long  '); assert.equal(k.n.length, 16); assert.equal(k.wed, 0);
  p.st = 'married'; assert.equal(B.expect(1), true); assert.equal(B.born('').wed, 1); assert.equal(B.size(k), 0); Game.save.stats.time += B.DAY * 4; assert.equal(B.size(k), 1); Game.save.stats.time += B.DAY * 4; assert.equal(B.size(k), 2);
  B.leave(); assert.equal(B.beau(), null); assert.equal(B.data().kids.length, 2);
});
test('a ring costs what it says, once', () => { const { B, Game } = setup(); assert.equal(B.buyRing(2), true); assert.equal(Game.save.cash, 1000); assert.equal(B.buyRing(0), false); assert.equal(Game.save.cash, 1000); });
test('older and half-written saves load', () => { for (const s of [null, {}, { p: {}, kids: [] }]) { const { B, Game } = setup(s); if (s === null) delete Game.save.bjl; assert.equal(B.beau(), null); assert.ok(B.deck().length > 10); assert.equal(B.data().date, null); } });
