'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../../js', f), 'utf8');
/* the bakery on its own, with stand-ins for the parts of the game it touches */
function setup(saved) {
  const log = { ran: [], ate: [], menu: null };
  const Game = { save: {}, heal() {}, store() {}, street() {}, resume() {}, menu(h) { log.menu = h; } };
  const world = {
    Game, SAVE0_EXTRA: {}, FOOD: {}, CAST: {}, KITF: {}, PLACEHOOK: [], UI: { hud() {}, say() {} }, pick: a => a[0],
    Talk: { run(who, lines, done, choices) { log.ran.push({ who, lines, done, choices }); } }, Eat: { start(n, f) { log.ate.push(n); f(); } },
    cityPins: () => [], MapV: { cat: () => 'x' }, DevUI: { places: () => [] }
  };
  const J = vm.runInContext(read('jawn.js') + '\nJawn', vm.createContext(world));
  if (saved) Game.save = saved;
  return { J, Game, log, world };
}
test('the first cookie is free, once, also in a save from before the bakery', () => {
  const { J, Game, log } = setup({ cash: 0 });
  J.talk(); log.ran[0].done();
  assert.deepEqual(log.ate, ['Chocolate chip cookie']); assert.equal(Game.save.jawn.met, 1);
  J.talk(); assert.equal(log.ate.length, 1); assert.equal(log.ran[1].done, null);
  log.ran[1].choices[0][1](); assert.equal(log.menu.food.length, J.COOKIES.length);
});
test('every cookie has its own model, and other food keeps its own', () => {
  const { J, world } = setup(), line = read('food.js').split('\n').find(l => l.startsWith('const foodKey')), key = vm.runInNewContext(line + '\nfoodKey');
  const keys = J.COOKIES.map(c => key(c[0]));
  assert.equal(new Set(keys).size, keys.length); for (const k of keys) assert.equal(typeof world.FOOD[k], 'function', k);
  assert.equal(key('Coffee, large'), 'coffee'); assert.equal(key('Intermission cookie'), 'cake'); assert.equal(key('Hot chocolate'), 'coffee');
});
test('nothing is pinned before the bakery stands', () => {
  const { world } = setup(); assert.equal(world.cityPins().length, 0); assert.equal(world.DevUI.places().length, 0);
});
