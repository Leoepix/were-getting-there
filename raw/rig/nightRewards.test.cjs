// node --test raw/rig/nightRewards.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const script = id => fs.readFileSync(path.join(__dirname, '../../js', id + '.js'), 'utf8');
function setup() {
  const buttons = {}, $ = id => buttons[id] ||= { style: {}, dataset: {} };
  const UI = { card(html) { this.html = html; }, hud() {}, toast() {} };
  const Motor = {
    slots: () => 2,
    give(m, col) { Game.save.garage.push({ m, col }); Game.store(); }
  };
  const ctx = vm.createContext({ CityScale: require('../../js/scale.js'), ScaleSave: require('../../js/scale-save.js'),
    $, UI, Motor, esc: String, $n: n => '$' + n.toLocaleString('en-US'),
    addEventListener() {}, Snd: { play() {} }, LaundryRoom: {},
    vStars: id => Mini.games[id].star.filter(n => (Game.save.best[id] || 0) >= n).length
  });
  for (const id of ['game', 'mini', 'lastload']) vm.runInContext(script(id), ctx);
  const { Game, Mini } = vm.runInContext('({ Game, Mini })', ctx);
  Game.resume = () => {};
  Game.store = () => { Game.saved = JSON.parse(JSON.stringify(Game.save)); };
  const prizes = vm.runInContext(script('nightRewards') + '\nNightRewards', ctx);
  Object.assign(Game.save, { garage: [{ m: 'pip' }, { m: 'cart' }], cash: 0, hp: 20 });
  Mini.stop = Mini.begin = () => {};
  Mini.done = stars => { Mini.collected = stars; };
  function finish(score, id = 'lastload') {
    Object.assign(Mini, { id, D: Mini.games[id], S: { score, won: score >= 100, t: 43, left: 57 } });
    Mini.finish();
  }
  return { Game, Mini, Motor, prizes, finish, $, UI };
}

for (const raveFirst of [false, true]) test('one full-garage bonus, ' + (raveFirst ? 'Dead Air' : 'Last Load') + ' first', () => {
  const { Game, Motor, prizes, finish, $, UI } = setup();
  const S = Game.save;
  const rave = () => { S.guest = { wins: 1 }; return prizes.rave(); };
  if (raveFirst) rave();
  finish(100);
  assert.equal(Game.maxHp(), 120);
  assert.equal(Game.saved.hp, 120);
  assert.equal(Game.saved.best.lastload, 100);
  assert.match(UI.html, /\+20 max Health/);
  if (!raveFirst) {
    assert.equal(S.cash, 1000);
    assert.equal(Motor.slots(), 2);
  }
  assert.match(raveFirst ? UI.html : rave(), /mint Hoagie Hauler/);
  $('mok').onclick();
  assert.equal(Game.saved.cash, 4000);
  assert.equal(S.cash, 4000);
  assert.equal(Motor.slots(), 3);
  assert.equal(Game.saved.garage.length, 3);
  assert.equal(S.garage[2].m, 'hauler');
  assert.equal(S.garage[2].col, '#65ffdf');
  S.garage.pop(); // Sold vans stay sold.
  Game.store();
  Game.save = Game.saved;
  Game.resume();
  prizes.rave();
  finish(150);
  assert.equal(Game.save.cash, 4450);
  assert.equal(Game.save.garage.length, 2);
  assert.equal(Motor.slots(), 3);
  assert.equal(Game.maxHp(), 120);
  assert.equal(Object.keys(Game.save.stamps).length, 0);
  assert.equal(Game.save.bosses.length, 0);
});

test('loss, result retry, tiered replays and normal star games keep separate payouts', () => {
  const { Game, Mini, finish, $, UI } = setup();
  finish(3);
  $('mre').onclick();
  assert.equal(Game.save.cash, 0);
  assert.equal(Game.maxHp(), 100);
  finish(150);
  assert.equal(Game.saved.cash, 1000);
  Mini.finish(); // Same result must not create a new payment.
  $('mre').onclick();
  for (const score of [100, 130, 150]) {
    finish(score);
    $('mre').onclick();
  }
  finish(3);
  $('mok').onclick();
  assert.equal(Mini.collected, 3);
  assert.equal(Game.save.cash, 1430);
  finish(Mini.games.hoagie.star[2], 'hoagie');
  assert.match(UI.html, /\+\$12/);
  assert.equal(Game.save.cash, 1430);
  $('mok').onclick();
  assert.equal(Game.save.cash, 1442);
});

test('older saves get back pay once, including cash and health perks', () => {
  const { Game, Motor } = setup();
  const S = Game.save;
  S.perks.push('hp', 'cash');
  S.guest = { wins: 2, reward: 'ice' };
  S.best.lastload = 150;
  S.cash = (500 + 12) * 1.5;
  Game.resume();
  Game.resume();
  assert.equal(S.cash, 6000);
  assert.equal(Game.maxHp(), 145);
  assert.equal(Motor.slots(), 3);
  assert.equal(S.garage.length, 3);
  assert.equal(S.guest.reward, 'ice');
});

test('a checkpoint and a failed extraction earn nothing', () => {
  const { Game, Motor } = setup();
  Game.save.guest = { checkpoint: 1 };
  Game.save.best.lastload = 3;
  Game.resume();
  assert.equal(Game.save.cash, 0);
  assert.equal(Game.maxHp(), 100);
  assert.equal(Motor.slots(), 2);
});

test('two-star back pay respects the old rounded cash multiplier', () => {
  const { Game, Motor, prizes } = setup();
  Game.save.perks.push('cash');
  Game.save.best.lastload = 130;
  Game.save.cash = Math.round(9 * 1.5);
  Game.resume();
  assert.equal(Game.save.cash, 1500);
  assert.equal(Motor.slots(), 2);
  prizes.rave();
  assert.equal(Game.save.cash, 6000);
  assert.equal(Motor.slots(), 3);
});
