// node --test raw/rig/banking.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const script = fs.readFileSync(path.join(__dirname, '../../js/banking.js'), 'utf8');

function setup() {
  const UI = { hud() {}, toast() {} };
  let saved;
  const Game = {
    mode: 'street', P: { x: 1, y: 0, z: 0 },
    save: { cash: 200, stats: { time: 0 } },
    playing: () => !UI.open,
    step() {}, store() { saved = structuredClone(this.save); },
    earn(n) { this.save.cash += Math.round(n * (this.perk ? 1.5 : 1)); }
  };
  const payday = () => { Game.earn(100); Game.earn(25); Game.store(); };
  const ctx = {
    Game, UI, Dev: {}, PLACEHOOK: [], INTER: [], SAVE0_EXTRA: {}, document: {},
    Work: { pay: payday }, Shift: { end: payday }, Jobs: { drop: payday },
    DevUI: {}, MapV: {}, cityPins() {}, Home: {}, Inn: {}, Combat: {}, Under: () => false
  };
  const Bank = vm.runInNewContext(script + '\nBank', ctx);
  const atm = { k: 'atm', x: 1, y: 0, z: 0 }, floor = { ...atm, k: 'exchange' };
  return { ...ctx, Bank, atm, floor, saved: () => saved };
}

test('cash and checking stay separate, including with a cash perk or missing bank fields', () => {
  const { Game, Bank, atm, saved, SAVE0_EXTRA } = setup();
  delete Game.save.bank;
  Game.perk = true;
  assert.equal(Bank.available(), 200);
  assert.equal(Bank.transfer(atm, 150, true), true);
  const s = Game.save, b = s.bank;
  assert.equal(SAVE0_EXTRA.bank.balance, 0);
  assert.equal(s.cash, 50);
  assert.equal(saved().bank.balance, 150);
  assert.equal(Bank.pay(51, 'Too much'), false);
  b.debit = true;
  assert.equal(Bank.pay(151, 'Too much'), false);
  assert.equal(Bank.pay(25, 'Winter jacket'), true);
  assert.equal(s.cash, 50);
  assert.equal(b.balance, 125);
  assert.equal(b.log[0].amount, -25);
  assert.match(b.log[0].label, /Winter jacket/);
  assert.equal(Bank.transfer(atm, 125, false), true);
  assert.equal(s.cash, 175);
  assert.equal(b.balance, 0);
  assert.equal(Bank.pay(5, 'No fallback'), false);
  b.debit = false;
  assert.equal(Bank.pay(5, 'Paid in cash'), true);
  assert.equal(s.cash, 170);
});

test('invalid, remote or overdrawn transactions leave both balances and history untouched', () => {
  const { Game, Bank, atm, Dev } = setup();
  for (const n of [-1, 0, .5, NaN, Infinity, '5', 201, 1e100]) {
    assert.equal(Bank.transfer(atm, n, true), false);
    assert.equal(Bank.transfer(atm, n, false), false);
  }
  assert.equal(Bank.pay(-2, 'Invalid'), false);
  assert.equal(Bank.transfer({ ...atm, x: 99 }, 1, true), false);
  Dev.on = true;
  assert.equal(Bank.transfer(atm, 1, true), false);
  Dev.on = false;
  assert.equal(Game.save.bank.log.length, 0);
  for (let i = 0; i < 100; i++) Bank.transfer(atm, 1, i % 2 === 0);
  assert.equal(Game.save.bank.log.length, 40);
  assert.equal(Game.save.cash, 200);
  assert.equal(Game.save.bank.balance, 0);
});

test('401(k) counts only the wage, once per payday, with no passive or replayed payout', () => {
  const { Game, Bank, Work, Jobs, Shift, Dev, saved } = setup();
  const b = Game.save.bank;
  Work.pay();
  assert.equal(b.checks, 0);
  b.rate = 10;
  Game.earn(1000);
  Dev.on = true; Work.pay(); Dev.on = false;
  assert.equal(b.checks, 0);
  const before = Game.save.cash;
  Work.pay(); Jobs.drop(); Shift.end();
  assert.equal(Game.save.cash, before + 3 * 115);
  assert.equal(saved().bank.contributions, 30);
  assert.equal(b.match, 15);
  assert.equal(b.growth, 1);
  assert.equal(Bank.redeem(), false);
  for (let i = 0; i < 100; i++) Game.step(1);
  assert.equal(b.growth, 1);
  Game.perk = true;
  Work.pay(); Jobs.drop(); Shift.end();
  assert.equal(b.match, 36);
  assert.equal(b.contributions, 75);
  assert.equal(b.growth, 3);
  assert.equal(Bank.redeem(), true);
  assert.equal(b.balance, 114);
  assert.equal(b.checks, 0);
  assert.equal(Bank.redeem(), false);
  assert.equal(saved().bank.balance, 114);
});

test('exchange balances, prices, limits, paused clock and saved positions', () => {
  const { Game, Bank, UI, atm, floor, saved } = setup();
  Bank.transfer(atm, 200, true);
  const b = Game.save.bank, price = Bank.price(0);
  assert.equal(Bank.trade(atm, 0, 1, true), false);
  assert.equal(Bank.trade(floor, 9, 1, true), false);
  assert.equal(Bank.trade(floor, 0, 100, true), false);
  assert.equal(Bank.trade(floor, 0, 1, false), false);
  assert.equal(Bank.trade(floor, 0, 2, true), true);
  assert.equal(b.balance, 200 - price * 2);
  assert.equal(Bank.trade(floor, 0, 2, false), true);
  assert.equal(b.balance, 200);
  Bank.trade(floor, 0, 1, true);
  UI.open = 'card'; Game.step(100);
  assert.equal(b.elapsed, 0);
  UI.open = null;
  for (let i = 0; i < 5; i++) Game.step(45);
  const next = Bank.price(0);
  assert.notEqual(price, next);
  Game.store();
  Game.save = saved();
  assert.equal(Bank.price(0), next);
  assert.equal(Bank.trade(floor, 0, 1, false), true);
  assert.equal(Game.save.bank.balance, 200 - price + next);
  assert.equal(Game.save.bank.shares[0], 0);
});
