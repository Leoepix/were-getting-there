// node --test raw/rig/auto-graphics.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const script = name => fs.readFileSync(path.join(__dirname, '../../js', name + '.js'), 'utf8');

// Run the real frame timer, preset logic, save merge and pause handlers without a GPU.
function setup(phone, save) {
  const nodes = {}, $ = id => nodes[id] ||= { classList: { add() {}, toggle() {} }, addEventListener() {} };
  const opts = { insertAdjacentHTML(_, html) { this.html = html; } };
  const UI = { pause() { this.open = 'card'; }, fade() {}, toast() {} };
  const W = { quality: 1, sunL: { shadow: { mapSize: { x: 2048, set(x) { this.x = x; } } } } };
  const Gfx = { lv: 'high', L: { high: {}, med: {}, ultra: {}, phone: { sh: 1024 }, lite: { sh: 1024 } },
    set(k) { this.lv = k; this.q = this.L[k]; } };
  const ctx = vm.createContext({ CityScale: require('../../js/scale.js'), ScaleSave: require('../../js/scale-save.js'), Wake: { frame: () => true, run: f => f() }, $, Gfx, UI, W, DENSITY: { high: { n: "High" } }, Peds: {}, Home: {}, INTER: [], DevUI: {}, Dev: {}, cityTab() {},
    Snd: { init() {}, play() {}, setVol() {} }, Inp: { lock() {} }, LN: {}, Mini: {}, navigator: {},
    document: { body: $('body'), querySelector: () => opts, addEventListener() {} },
    screen: { width: 640, height: 360 }, matchMedia: () => ({ matches: phone }),
    addEventListener() {}, requestAnimationFrame() {}, resize() {}, buildWorld() {},
    lerp: (a, b, t) => a + (b - a) * t });
  const Game = vm.runInContext(script('game') + '\nGame', ctx);
  Game.step = Game.draw = () => {};
  Game.store = () => { Game.saved = JSON.parse(JSON.stringify(Game.save)); };
  for (const name of ['more8', 'phone']) vm.runInContext(script(name), ctx);
  Game.saved = save;
  Game.begin(!!save);
  let t = 0;
  const frames = (n = 420) => { for (let i = 0; i < n; i++) Game.frame(t += 50); };
  const change = (id, target) => { UI.pause(); $(id).onchange({ target }); UI.open = null; };
  return { Game, Gfx, UI, W, opts, change, frames, defaults: vm.runInContext('SAVE0()', ctx) };
}

for (const phone of [false, true]) {
  const preset = phone ? 'phone' : 'high';
  test(preset + ' stays at full resolution until the player opts in', () => {
    const { Game, Gfx, W, opts, frames, change, defaults } = setup(phone);
    assert.equal(defaults.gfxA, 0);
    assert.equal(Game.save.gfxA, 0);
    frames();
    assert.equal(Gfx.lv, preset);
    assert.equal(W.quality, 1);
    assert.ok(Game.q.a > 40, 'dev mode still receives frame timings');
    change('v-gfxa', { checked: true });
    assert.doesNotMatch(opts.html, /id="v-gfxa"[^>]*checked/);
    assert.equal(Game.saved.gfxA, 1);
    frames();
    assert.ok(W.quality < 1);
    assert.equal(Gfx.lv, phone ? 'lite' : 'med');
    change('v-gfxa', { checked: false });
    assert.match(opts.html, /id="v-gfxa"[^>]*checked/);
    frames();
    assert.equal(W.quality, 1);
    assert.equal(Game.saved.gfxA, 0);
    assert.equal(Gfx.lv, phone ? 'lite' : 'med');
  });
}

test('continue preserves a saved opt-in and choosing a preset disables it', () => {
  const { Game, frames, change, W } = setup(false, { gfx: 'high', gfxA: 1 });
  frames(240);
  assert.ok(W.quality < 1);
  change('v-gfx', { value: 'ultra' });
  assert.equal(W.quality, 1);
  assert.equal(Game.saved.gfxA, 0);
  const loaded = setup(false, Game.saved);
  loaded.frames();
  assert.equal(loaded.Gfx.lv, 'ultra');
  assert.equal(loaded.W.quality, 1);
});

test('a save without the flag keeps its chosen preset and defaults to manual', () => {
  const { Game, Gfx, frames, W } = setup(true, { gfx: 'med' });
  frames();
  assert.equal(Game.save.gfxA, 0);
  assert.equal(Gfx.lv, 'med');
  assert.equal(W.quality, 1);
});
