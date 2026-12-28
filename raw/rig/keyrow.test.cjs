// node --test raw/rig/keyrow.test.cjs
'use strict';
const fs = require('node:fs'), vm = require('node:vm');
const test = require('node:test'), assert = require('node:assert/strict');

function setup() {
  const row = { writes: 0, text: '', set innerHTML(value) { this.writes++; this.text = value; } };
  const ctx = {
    Game: { mode: 'street', step() {} }, SAVE0_EXTRA: {}, SAVE0: () => ({ items: {}, garage: [], ice: 2 }),
    Inp: {}, UI: {}, RoomPlay: {}, Home: {}, Inn: {}, Sand: {}, Steal: {}, Combat: {}, Final: {}, Cab: {},
    outside: () => ctx.Game.mode === 'street', $: id => { assert.equal(id, 'keyrow'); return row; }
  };
  vm.runInNewContext(fs.readFileSync(__dirname + '/../../js/play.js', 'utf8'), ctx);
  return { ...ctx, row, tick() { ctx.Game.step(1/60); return row.text; } };
}

test('walking hints track available rides and hide during menus, photography and touch play', () => {
  const { Game, UI, Inp, Home, tick, row } = setup();
  assert.match(tick(), /<kbd>Y<\/kbd>Phone/);
  assert.doesNotMatch(tick(), /Nap|Speed up|Bike|Garage/);
  for (let i = 0; i < 120; i++) tick();
  assert.equal(row.writes, 1);
  Game.save.items.bike = 1; Game.save.garage.push({});
  assert.match(tick(), /Bike.*Garage/);
  Home.in = true;
  assert.doesNotMatch(tick(), /Bike|Garage/);
  for (const [obj, key] of [[Game, 'cam'], [UI, 'open'], [UI, 'fading'], [Inp, 'touch']]) {
    obj[key] = true; assert.equal(tick(), '');
    obj[key] = false; assert.match(tick(), /Interact/);
  }
});

test('passengers and other rides avoid car controls, combat replaces travel hints', () => {
  const { Game, RoomPlay, Combat, tick } = setup();
  Game.veh = { type: 'car' };
  assert.match(tick(), /Boost.*Handbrake.*Radio/);
  Game.veh.K = { noRadio: true };
  assert.doesNotMatch(tick(), /Radio/);
  for (const type of ['bike', 'bus']) {
    Game.veh = { type };
    assert.doesNotMatch(tick(), /Radio|Boost|Handbrake/);
  }
  Game.veh = null; RoomPlay.driver = 8;
  assert.match(tick(), /Get out/);
  RoomPlay.driver = 0; Combat.on = true;
  assert.match(tick(), /Attack.*Block.*Dodge.*Loadout.*Water ice/);
  Game.save.ice = 0; assert.doesNotMatch(tick(), /Water ice/);
});

test('nap requires an open stop beyond the next one, in either direction', () => {
  const { Game, Cab, Final, tick } = setup();
  Game.mode = 'platform';
  assert.doesNotMatch(tick(), /Speed up|Nap/);
  Game.mode = 'train'; Game.line = { st: [{}, {}, { closed: true }] };
  Game.T = { state: 'run', dir: 1, next: { i: 1 } };
  assert.match(tick(), /Speed up/); assert.doesNotMatch(tick(), /Nap/);
  Game.line.st.push({}); assert.match(tick(), /Nap/);
  Game.T.dir = -1; assert.match(tick(), /Nap/);
  Game.T.state = 'dwell'; assert.doesNotMatch(tick(), /Nap/);
  Cab.on = true; assert.match(tick(), /Power.*Brake.*Hand back/);
  Cab.on = false; Final.on = true;
  assert.doesNotMatch(tick(), /Speed up|Nap|Map/);
});
