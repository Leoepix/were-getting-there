const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../../js/dunk.js'), 'utf8').split('/* two arms')[0];
/* the strength rules on their own */
function setup(gym) {
  const Game = { save: { gym }, stored: 0, afterMini() {}, store() { this.stored++; } }, X = {};
  return { Game, X, G: vm.runInContext(src + '\nGym', vm.createContext({ Game, SAVE0_EXTRA: X })) };
}
test('a save from before, or a broken one, starts at strength 1', () => {
  for (const g of [undefined, null, 7, {}, { xp: -4 }, { xp: 'lots' }, { xp: NaN }]) { const { G } = setup(g); assert.equal(G.strength(), 1); assert.equal(G.rec().xp, 0); }
});
test('reps add up through the levels and stop at the top', () => {
  const { G } = setup(); assert.equal(G.train(G.need(1) - 1), 0); assert.equal(G.train(1), 1); assert.equal(G.strength(), 2);
  for (let l = 1; l <= G.TOP; l++) assert.equal(G.at(G.total(l)).level, l);
  G.train(1e6); assert.equal(G.strength(), G.TOP); assert.equal(G.rec().xp, G.total(G.TOP));
});
test('the glass only breaks for the strong: perfect from BREAK on, any dunk at the top', () => {
  const { G } = setup();
  for (let l = 1; l <= G.TOP; l++) { assert.equal(G.breaks('perfect', l), l >= G.BREAK); assert.equal(G.breaks('good', l), l === G.TOP); assert.equal(G.breaks('miss', l), false); }
});
test('timing: gold at the right moment, wider with strength, never the whole jump', () => {
  const { G } = setup();
  for (let l = 1; l <= G.TOP; l++) { assert.equal(G.grade(G.POINT, l), 'perfect'); assert.equal(G.grade(G.POINT - G.perfect(l) - .01, l), 'good'); assert.equal(G.grade(.4, l), 'miss'); assert.equal(G.grade(1, l), 'miss'); assert.ok(G.POINT + G.good(l) < 1); if (l > 1) assert.ok(G.good(l) > G.good(l - 1)); }
});
test('progress is stored once the player is back in the street', () => {
  const { G, Game } = setup(); G.train(3); assert.equal(Game.stored, 0); Game.afterMini(); assert.equal(Game.stored, 1); Game.afterMini(); assert.equal(Game.stored, 1);
});
