'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');

function setup() {
  const noop = () => {}, ctx = vm.createContext({
    SAVE0_EXTRA: {}, CAST: {}, KITF: {}, ITEMS: {}, PLACEHOOK: [], U: { time: { value: 0 } },
    Game: { save: { items: {} }, store: noop, heal(n) { this.healed = n; }, resume: noop, begin: noop },
    Motor: { crash: noop }, Leads: { list: () => [] }, cityPins: () => [], DevUI: { missions: () => [] }, Cast: { rm: noop, put: noop }, Props: { rm: noop }
  });
  vm.runInContext(read('js/twentyone.js'), ctx); return { ctx, ...vm.runInContext('({ Ebola, eb21 })', ctx) };
}

test('old and damaged saves get the fields they lack and keep the rest', () => {
  const { ctx, eb21 } = setup(), S = ctx.Game.save;
  for (const [was, want] of [[undefined, 0], [null, 0], [{ st: 'x' }, 0], [{ st: 4 }, 4]]) { S.ebola = was; const e = eb21(); assert.equal(e.st, want); assert.equal(e.c, 0); assert.equal(e.slip, 0); }
});

test('the people on the list are the people you go and find, and only contacts after symptoms count', () => {
  const { Ebola } = setup(), yes = Ebola.WHO.filter(q => q[2]);
  assert.equal(yes.length, 3); for (const q of Ebola.WHO) assert.ok(q[3]);
  for (const [id, n] of [['isatu', /Isatu/], ['mohamed', /Mohamed/], ['reggie', /Reggie/]]) { assert.ok(yes.some(q => n.test(q[0]))); assert.ok(Ebola.ASK[id]); }
  assert.equal(Object.values(Ebola.ASK).reduce((a, d) => a | d.b, 0), 7);
});

test('every question has three answers and exactly one right one', () => {
  const { Ebola } = setup();
  for (const d of Object.values(Ebola.ASK)) for (const q of d.R) { assert.equal(q.length, 4); assert.equal(q.slice(1).filter(a => a[1]).length, 1); }
});

test('only knocks on the quest ride count, one per crash, and the thermometer helps healing', () => {
  const { ctx, Ebola } = setup(), v = Ebola.ride = {};
  ctx.Motor.crash({}, 20); ctx.Motor.crash(v, 3); assert.equal(Ebola.bump, 0);
  ctx.Motor.crash(v, 20); ctx.Motor.crash(v, 20); assert.equal(Ebola.bump, 1); ctx.U.time.value = 3; ctx.Motor.crash(v, 20); assert.equal(Ebola.bump, 2);
  ctx.Game.heal(20); assert.equal(ctx.Game.healed, 20); ctx.Game.save.items.thermo = 1; ctx.Game.heal(20); assert.equal(ctx.Game.healed, 25);
});

test('it loads after what it wraps and before boot', () => {
  const h = read('index.html'), at = f => h.indexOf(`js/${f}.js"`);
  for (const f of ['headliners', 'cars', 'devmenu', 'pins8']) assert.ok(at(f) > 0 && at(f) < at('twentyone')); assert.ok(at('twentyone') < h.indexOf('boot()'));
});
