// Run with node --test raw/rig/laundry.test.cjs. No browser, rendering or audio needed.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const filename = path.join(__dirname, '../../js/laundry.js');
const Laundry = vm.runInNewContext(fs.readFileSync(filename, 'utf8') + '\nLaundry', {
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  angDiff: (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)),
  Inp: { stick: { x: 0, y: 0 } },
  LaundryAudio: { cue(id, S) { S.cues.push(id); }, step() {} }
}, { filename });

function start(route = 0) {
  const S = { score: 0, t: 0, left: 100, over: false, cues: [], keys: [] };
  Laundry.init(S, route);
  return S;
}
function frame(S, keys = '', dt = 1 / 60, dx = 0) {
  assert.ok(!S.over, 'shift already ended');
  const held = keys.split(' '), key = k => held.includes(k);
  S.t += dt;
  S.left = Math.max(0, S.left - dt);
  Laundry.step(S, dt, { key, tap: k => key(k) && !S.keys.includes(k), dx, dy: 0 });
  S.keys = held;
}
function wait(S, seconds, keys) {
  for (let i = 0; i < Math.round(seconds * 60); i++) frame(S, keys);
}

// Face north for the whole run. Sprint along the outer aisles, then back across
// the front of the shop. Call the opposite bell on the two longer trips.
function run(S) {
  const b = S.route[S.done];
  if (!b || S.spinAt - S.t < .15) return '';
  const out = b.x > 0 ? 'd' : 'a', back = b.x > 0 ? 'a' : 'd';
  const ring = S.t >= 7 && !S.cooldown && (S.done === 1 || S.done === 2 && S.z < -3);
  const key = S.carry ? (S.z < 11 ? 's' : back) :
    Math.sign(b.x) * S.x < 9.5 ? out : S.z > b.z + .8 ? 'w' : 'e';
  return key + ' shift' + (ring ? ' q' : '');
}

for (let route = 0; route < 4; route++) test('solo route ' + route + ' with keys alone', () => {
  for (const fps of [20, 60]) {
    const S = start(route);
    while (!S.over) frame(S, run(S), 1 / fps);
    assert.ok(S.won && S.spare && !S.flinches, 'clean finish at ' + fps + ' FPS');
    assert.equal(S.done, 3);
    assert.equal(S.cues.filter(id => id === 'pickup').length, 3);
    assert.equal(S.cues.filter(id => id === 'dropoff').length, 3);
    assert.equal(S.cues.at(-1), 'exit');
    assert.equal(S.score, 100 + Math.floor(S.left));
  }
});

test('opposite bell has a cooldown and survives looking around during SPIN', () => {
  const S = start();
  frame(S, 'q');
  assert.equal(S.rings, 0);
  wait(S, 9);
  wait(S, .25, 'd');
  frame(S, 'q');
  assert.ok(S.bell.x < 0 && S.lure > 0);
  wait(S, 1);
  frame(S, 'q');
  assert.equal(S.rings, 1);
  assert.equal(S.phase, 'warn');
  wait(S, 2);
  assert.equal(S.state, 'freeze');
  const { lure, yaw, left } = S, gait = S.hunter.gait;
  frame(S, '', 1 / 60, 80);
  wait(S, 1);
  assert.ok(S.yaw !== yaw && S.left < left);
  assert.equal(S.hunter.gait, gait);
  assert.equal(S.lure, lure);
  wait(S, 1);
  assert.ok(!S.flinches && !S.rush && S.lure > 0 && S.lure < lure);
  assert.deepEqual(S.cues.slice(-3), ['warn', 'spin', 'go']);
});

test('a flinch cancels the lure on GO and starts a single rush', () => {
  const S = start();
  wait(S, 10.5);
  frame(S, 'q');
  wait(S, 2);
  wait(S, .3, 'a');
  assert.ok(S.flinch && S.lure && !S.rush);
  wait(S, 1.3);
  assert.ok(S.rush && !S.lure && !S.grace);
  assert.equal(S.flinches, 1);
  assert.deepEqual(S.cues.slice(-2), ['go', 'rush']);
});

test('hunter routes around islands, first catch drops a recoverable bag, second ends play', () => {
  const S = start();
  while (!S.carry) frame(S, run(S));
  assert.ok(!Laundry.clear(S, S.hunter));
  while (S.spare) {
    const from = { x: S.hunter.x, z: S.hunter.z };
    frame(S);
    assert.ok(Laundry.clear(from, S.hunter), 'hunter crossed an island');
  }
  assert.ok(S.drop && !S.carry && !S.done);
  assert.equal(Laundry.dist(S.drop, S), 0);
  while (S.hit) frame(S);
  wait(S, .25, 'e');
  assert.ok(S.drop && !S.carry);
  wait(S, .25, 'e');
  assert.ok(!S.drop && S.carry && S.grace);
  while (!S.over) frame(S);
  assert.ok(!S.won && S.left > 0);
  assert.equal(S.cues.filter(id => id === 'catch').length, 2);
});

test('extraction pauses during SPIN, resets off the van and loses to timeout', () => {
  const S = start();
  while (S.done < 3) frame(S, run(S));
  while (S.phase !== 'still') frame(S);
  const hold = S.hold;
  assert.ok(hold > 0 && hold < 1.2);
  wait(S, 1.5);
  assert.equal(S.hold, hold);
  while (S.phase) frame(S);
  wait(S, .2, 'a');
  assert.ok(!Laundry.inVan(S) && !S.hold);
  wait(S, .2, 'd');
  assert.ok(Laundry.inVan(S) && S.hold > 0);
  S.left = .01;
  frame(S);
  assert.ok(S.over && !S.won && !S.left);
  assert.equal(S.score, 3);
});
