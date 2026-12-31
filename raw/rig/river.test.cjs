'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const THREE = require('../../lib/three.min.js');
const load = id => fs.readFileSync(path.join(__dirname, '../../js/' + id + '.js'), 'utf8');

function setup() {
  const noop = () => {};
  const ctx = vm.createContext({
    THREE, Game: { save: {} }, Snd: { nz: noop, play: noop, tone: noop },
    groundY: () => 0, updateShadow: noop, streamNear: noop, streamWorld: noop,
    Phys: { g: 13 }, Inp: {}, W: { group: new THREE.Group(), cam: new THREE.PerspectiveCamera() },
    RiverQuest: { resolve(win) { ctx.result = win; } }
  });
  for (const id of ['util', 'flight', 'river-models', 'river-battle', 'river-hud']) vm.runInContext(load(id), ctx);
  return vm.runInContext('({ Flight, RiverBattle, RiverHUD })', ctx);
}

test('the flight controller banks, turns, climbs, boosts and levels at different frame rates', () => {
  const { Flight } = setup();
  const fly = hz => {
    const p = Flight.create(0, 30, 0);
    const a = Flight.axes(k => ['d', 'arrowup', 'shift', 'w'].includes(k));
    for (let i = 0; i < hz; i++) Flight.step(p, a, 1 / hz);
    assert.ok(p.x > 5 && p.y > 44 && p.z < -15 && p.bank > 0 && p.speed > 50);
    for (let i = 0; i < 2 * hz; i++) Flight.step(p, {}, 1 / hz);
    assert.ok(Math.abs(p.bank) < .01 && Math.abs(p.pitch) < .01);
    return p;
  };
  const a = fly(20), b = fly(60);
  assert.ok(Math.abs(a.y - b.y) < 2 && Math.abs(a.yaw - b.yaw) < .05);
});

function battle() {
  const { RiverBattle: B, RiverHUD: hud } = setup();
  const S = { g: new THREE.Group(), t: 0, score: 0 };
  B.init(S);
  const advance = (n, keys = [], tap = '') => {
    for (let j = 0; j < n && !S.over; j++) {
      S.t += .05;
      B.tick(S, .05, { key: k => keys.includes(k), tap: k => j === 0 && k === tap });
    }
  };
  advance(100);
  assert.equal(S.wave, 0);
  for (let i = 0; i < 3; i++) advance(30, [], 'e');
  advance(32);
  assert.ok(S.escorts.every(u => u.root.visible) && S.jet.root.visible && S.shore.root.visible);
  assert.equal(S.wave, 1);
  return { S, B, hud, advance };
}

test('ship limits, battery recoil, multi-touch and automatic return to the river', () => {
  const { S, advance, hud } = battle();
  advance(120, ['w', 'a']);
  assert.ok(S.ship.root.position.z >= 30 && S.ship.root.position.x >= -10);
  advance(1, [' '], '2');
  assert.ok(S.rounds.some(r => r.battery && !r.guided));
  assert.ok(S.shore.guns[0].gun.position.z > -.8);
  S.controls = [{ key: '3', x: 0, y: 0, w: 10, h: 10 }, { key: 'w', x: 15, y: 0, w: 10, h: 10 }];
  hud.touch(S, 44, 5, 5, 1); advance(1);
  hud.touch(S, 77, 17, 5, 1); hud.touch(S, 44, 0, 0, 0);
  assert.ok(S.buttons.has('w') && S.seat === 2);
  S.pilot.x = 187; S.pilot.yaw = -Math.PI / 2;
  advance(1); assert.equal(S.returning, true);
  advance(86); assert.equal(S.returning, false);
});

test('uncountered salvos can sink the flagship even with both escorts', () => {
  const { S, advance } = battle();
  advance(2400);
  assert.equal(S.win, false);
  assert.equal(S.ship.hp, 0);
});

test('guns and guided missiles clear all three waves with timed decoys', () => {
  const { S, B, advance } = battle();
  let diverted = false;
  for (let i = 0; i < 2600 && !S.over; i++) {
    advance(1, [' ', 'r'], B.incoming(S) ? 'f' : '');
    diverted ||= S.rounds.some(r => r.spoof);
  }
  assert.equal(S.win, true);
  assert.equal(S.wave, 3);
  assert.ok(diverted && S.ship.hp > 0);
  assert.equal(S.score, 10);
});
