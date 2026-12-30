// node --test raw/rig/levels.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, '../../js', name + '.js'), 'utf8');

function setup(old) {
  const toasts = [], buttons = {}, listeners = {};
  const UI = { open: null, card(html) { this.open = html ? 'card' : null; }, toast(...args) { toasts.push(args); }, hud() {} };
  const ctx = vm.createContext({ CityScale: require('../../js/scale.js'), ScaleSave: require('../../js/scale-save.js'),
    UI, document: {}, addEventListener(k, f) { listeners[k] = f; },
    $: id => buttons[id] ||= {}, esc: String, clamp: n => Math.min(1, Math.max(0, n)),
    Heat: { n: 0 }, Snd: { play() {} }, GUN: {},
    FRIENDS: { gabe: {} }, BOSSKEY: { signal: 'signal' }, LTS: { expired: {} },
    SHIFTS: { taxi: {} }, RACES: [{ id: 'kelly' }], JOB85: { dogs: {}, sandwich: { mg: 'hoagie' } }
  });
  for (const id of ['game', 'mini', 'hubdata', 'loadout']) vm.runInContext(source(id), ctx);
  const { Game, Mini, Loadout, SAVE0 } = vm.runInContext('({ Game, Mini, Loadout, SAVE0 })', ctx);
  const Dev = ctx.Dev = {
    on: false, data: { keep: true },
    toggle() {
      if (!this.on) this.snapshot = structuredClone(Game.save);
      else if (!this.data.keep) Game.save = this.snapshot;
      this.on = !this.on;
      if (!this.on) Game.store();
    }
  };
  Game.begin = cont => { if (cont) Object.assign(Game.save, structuredClone(old)); };
  Game.store = () => { if (!Dev.on) Game.saved = structuredClone(Game.save); };
  Game.playing = () => !UI.open;
  Game.step = () => {};
  Game.arms = () => ['pretzel'];
  Game.wpn = 0;
  Mini.stop = () => {};
  const Levels = vm.runInContext(source('levels') + '\nLevels', ctx);
  Game.begin(!!old);
  return { Game, Mini, Dev, Loadout, UI, SAVE0, Levels, listeners, toasts };
}

test('independent new saves, level boundaries and pause overview', () => {
  const { Game, Loadout, Levels, SAVE0 } = setup();
  assert.match(Loadout.overview(), /Player overview[\s\S]*Level 1<.*0 \/ 100 XP[\s\S]*Health/);
  for (let n = 1, threshold = 0; n <= 25; n++) {
    const p = Levels.progress(threshold);
    assert.equal(p.level, n);
    assert.equal(p.current, 0);
    assert.equal(p.target, 100 + 25 * (n - 1));
    threshold += p.target;
    assert.equal(Levels.progress(threshold - 1).level, n);
  }
  Game.save.stamps.tower = 3;
  Game.store();
  assert.equal(Levels.progress().current, 40);
  assert.equal(SAVE0().levels.xp, 0);
  assert.equal(Object.keys(SAVE0().levels.best).length, 0);
});

test('old saves receive credit once, silently, only for known achievements', () => {
  const old = {
    stamps: { tower: 3, removed: 1 }, photos: { love: 'photo' }, bosses: ['signal', 'signal'],
    q: { gabe: 99 }, ms: { meek: 9, uzi: 2 }, guest: { wins: 4 },
    best: { hoagie: 12, unknown: 300 }, s8: { lt: ['expired'], shell: 1, end: 1 }, done: true
  };
  const { Game, toasts } = setup(old);
  Game.store();
  Game.step();
  const xp = 40 + 10 + 120 + 75 + 75 + 120 + 20 + 120 + 120 + 250;
  assert.equal(Game.saved.levels.xp, xp);
  assert.equal(toasts.length, 0);
  const next = setup(Game.saved);
  next.Game.save.cash += 1000000;
  next.Game.save.guest.wins++;
  next.Game.store();
  next.Game.step();
  assert.equal(next.Game.saved.levels.xp, xp);
  assert.equal(next.toasts.length, 0);
});

test('minigame retries, job stars and race medals award only improvements', () => {
  const { Game, Mini, Levels } = setup();
  function finish(score) {
    Object.assign(Mini, { id: 'hoagie', D: Mini.games.hoagie, S: { score } });
    Mini.finish();
  }
  finish(6);
  assert.equal(Levels.progress().xp, 0);
  finish(7);
  assert.equal(Levels.progress().xp, 10);
  for (const score of [7, 11, 18, 12, 19]) finish(score);
  assert.equal(Levels.progress().xp, 30);
  Game.save.races = { kelly: { m: 2 } };
  Game.save.s85 = { jobs: { sandwich: { b: 3 }, dogs: { b: 1 } } };
  Game.save.six = { sh: { taxi: { b: 2 } } };
  Game.store();
  assert.equal(Levels.progress().xp, 80);
  Game.save.races.kelly.m = 3;
  Game.store();
  assert.equal(Levels.progress().xp, 90);
  assert.equal(Object.keys(Game.saved.levels.best).length, 4);
});

test('defer one level toast until the game is visible and the result card has closed', () => {
  const { UI, Game, toasts } = setup();
  UI.open = 'card';
  Game.save.bosses.push('signal');
  Game.store();
  Game.save.s8 = { lt: ['expired'] };
  Game.store();
  Game.step();
  assert.equal(toasts.length, 0);
  UI.open = null;
  Game.step();
  Game.step();
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0][0], 'Level 3');
  assert.match(toasts[0][1], /240 XP total/);
});

test('no dev-mode XP on keep, undo or unloading, and resetting a win never pays twice', () => {
  const { Game, Dev, Levels, listeners } = setup();
  Game.save.stamps.tower = 1;
  Game.store();
  Dev.toggle();
  delete Game.save.stamps.tower;
  Game.save.bosses.push('signal');
  Dev.toggle();
  Game.save.stamps.tower = 3;
  Game.store();
  assert.equal(Levels.progress().xp, 40);
  Dev.data.keep = false;
  Dev.toggle();
  Game.save.stamps.trucks = 1;
  Dev.toggle();
  Game.save.stamps.trucks = 1;
  Game.store();
  assert.equal(Levels.progress().xp, 80);
  Dev.data.keep = true;
  Dev.toggle();
  Game.save.best.hoagie = 18;
  listeners.beforeunload();
  assert.equal(setup(Game.save).Levels.progress().xp, 80);
});
