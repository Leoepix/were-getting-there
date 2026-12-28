// node --test raw/rig/progression.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
function setup(old = {}) {
  const toasts = [];
  const Game = {
    mode: 'street', save: { hp: 90, ice: 1, cash: 0, stats: { time: 0 } },
    begin() { Object.assign(this.save, structuredClone(old)); },
    maxHp() { return 100; }, maxIce() { return 2; },
    heal(n) { this.save.hp = Math.min(this.maxHp(), this.save.hp + n); },
    store() { this.saved = structuredClone(this.save); },
    step() {}, playing: () => true,
    earn(n) { this.save.cash += n; }
  };
  const payday = () => { Game.earn(100); Game.earn(40); Game.store(); };
  const ctx = vm.createContext({
    Game, SAVE0_EXTRA: {}, document: {}, addEventListener() {},
    UI: { hud() {}, toast(...a) { toasts.push(a); }, pause() {} },
    Loadout: { overview: () => '<header></header>' }, Dev: { toggle() {} },
    Snd: { play() {} }, Mini: { finish() {} },
    HUBS: [], SIGHTS: [], FRIENDS: { theo: {}, gabe: {}, luca: {} },
    INN: { manayunk: {}, pulse: {} }, BOSSKEY: {}, LTS: {}, MGS: {},
    JOB85: {}, SHIFTS: {}, RACES: [], PLACEHOOK: [], INTER: [], cityPins() {},
    MapV: {}, DevUI: {}, Work: { pay: payday }, Shift: { end: payday }, Jobs: { drop: payday }
  });
  for (const name of ['levels', 'banking', 'progression']) {
    const script = fs.readFileSync(path.join(__dirname, '../../js', name + '.js'), 'utf8');
    vm.runInContext(script, ctx);
  }
  Game.begin();
  return { ...ctx, toasts, ...vm.runInContext('({ Career, Levels, Bank })', ctx) };
}

test('backfills earned items, preserves equipment, awards landmark XP only once', () => {
  const { Game, Levels, toasts } = setup({
    q: { theo: 99, gabe: 1, unknown: 100 }, ms: { uzi: 9 },
    s85: { inn: { manayunk: { sig: 1 }, pulse: { n: 2 }, missing: { sig: 1 } } }
  });
  const s = Game.save;
  Game.step();
  assert.deepEqual([...s.career.earned], ['theo', 'uzi', 'manayunk']);
  assert.equal(Levels.progress().xp, 175);
  assert.equal(toasts.length, 0);
  s.s85.inn.pulse.sig = 1;
  s.career.worn = 'theo';
  Game.store(); Game.store(); Game.step();
  assert.equal(toasts.filter(a => a[0].includes('Neon token')).length, 1);
  assert.equal(Levels.progress().xp, 200);
  const next = setup(Game.saved);
  assert.equal(next.Levels.progress().xp, 200);
  assert.equal(next.Game.maxHp(), 110);
  assert.equal(next.Game.save.career.earned.length, 4);
});

test('caps old training allocations and ignores unknown or unearned gear', () => {
  const invalid = { stamina: 99, cooler: 5, firstAid: 5, trade: 6, worn: 'pulse', earned: ['theo', 'theo', 'unknown'] };
  const { Game, Career, SAVE0_EXTRA } = setup({ levels: { xp: 225, best: {} }, career: invalid });
  assert.equal(Game.maxHp(), 110);
  assert.equal(Game.maxIce(), 2);
  assert.equal(Career.rate(), 6);
  assert.deepEqual([...Game.save.career.earned], ['theo']);
  assert.equal(Game.save.career.worn, '');
  assert.equal(SAVE0_EXTRA.career.earned.length, 0);
  const old = setup({ career: { worn: 'unknown' } });
  assert.equal(old.Game.maxHp(), 100);
  assert.equal(old.Career.rate(), 0);
});

test('scales wages and standard prizes, leaves grants and side payments alone', () => {
  const base = setup();
  base.Work.pay();
  assert.equal(base.Game.save.cash, 140);
  const { Game, Work, Jobs, Shift, Dev, Mini, Career } = setup({
    levels: { xp: 20000, best: {} }, q: { luca: 99 },
    career: { trade: 4, earned: ['luca'], worn: 'luca' }
  });
  const s = Game.save;
  assert.equal(Career.rate(), 60);
  Game.earn(100);
  assert.equal(s.cash, 100);
  s.bank.rate = 10;
  Work.pay(); Jobs.drop(); Shift.end();
  assert.equal(s.cash, 100 + 3 * (160 + 40 - 16));
  assert.equal(s.bank.contributions, 48);
  assert.equal(s.bank.match, 24);
  const before = s.cash;
  Game.mode = 'mini'; Mini.D = { title: 'Pulse' };
  Game.earn(10, 'Pulse');
  Game.earn(20, 'Refund');
  assert.equal(s.cash, before + 36);
  Dev.on = true; Work.pay();
  assert.equal(s.cash, before + 36 + 140);
  assert.equal(s.bank.contributions, 48);
});

test('first aid and gear stack once without creating health on load', () => {
  const { Game } = setup({ hp: 5, q: { gabe: 99 }, levels: { xp: 900, best: {} },
    career: { firstAid: 2, earned: ['gabe'], worn: 'gabe' } });
  assert.equal(Game.save.hp, 5);
  Game.heal(20);
  assert.equal(Game.save.hp, 34);
  Game.heal(200);
  assert.equal(Game.save.hp, 100);
});
