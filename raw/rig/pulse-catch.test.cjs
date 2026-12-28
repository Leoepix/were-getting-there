'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const env = vm.createContext({
  Game: { save: {} }, SAVE0_EXTRA: {}, MGS: {}, addEventListener() {},
  Snd: { nz() {}, play() {} }, PulseDrum: {}, PulseOrbit: {}
});
for (const file of ['lib/three.min.js', 'js/util.js', 'js/beat.js', 'js/pulse-catch.js', 'js/pulse.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../..', file), 'utf8'), env, { filename: file });
}
const { game, SONGS, chart, compose } = vm.runInContext('({game: PulseCatch, SONGS, chart, compose})', env);
function round(song, diff) {
  const S = { song, diff, sg: SONGS[song], mu: compose(song), n: chart(song, diff), pulseId: 'catch',
    cnt: [0, 0, 0, 0, 0], combo: 0, heat: 0, max: 0, of: 0, got: 0, err: [] };
  game.init(S);
  return S;
}

test('Fruit Catch has reachable onsets at all 18 track settings, even with coarse audio updates', () => {
  for (const id of Object.keys(SONGS)) for (let level = 0; level < 3; level++) {
    const S = round(id, level), original = new Set(chart(id, level).map(n => n.t));
    let x = 640, t = 0;
    for (const n of S.n) {
      assert.ok(original.has(n.t));
      assert.ok(n.t - t >= .2);
      assert.ok(n.t - t - Math.abs(n.x - x) / 935 >= .10, 'at least 100 ms spare with sprint');
      if (level < 2) assert.ok(n.t - t - Math.abs(n.x - x) / 570 >= .09, 'no sprint required');
      x = n.x; t = n.t;
    }
    for (let time = -1; time <= S.mu.len + 1; time += .43) game.update(S, time, .03, { auto: true });
    assert.equal(S.cnt[0], S.n.length);
    assert.equal(S.of, S.n.length * 100);
    assert.equal(S.err.length, 0, 'spatial catches do not change the audio calibration');
    const idle = round(id, level);
    game.update(idle, S.mu.len + 1, .03, {});
    assert.ok(idle.cnt[4] > idle.n.length / 2, 'standing still cannot clear a cabinet');
    assert.equal(idle.of, S.of);
  }
});

test('30 Hz A/D and Shift steering can center every fruit without autoplay', () => {
  for (const id of Object.keys(SONGS)) for (let level = 0; level < 3; level++) {
    const S = round(id, level);
    let key = '', sprint = false;
    for (let tick = 0; tick < (S.mu.len + 1) * 30; tick++) {
      const t = tick / 30;
      game.update(S, t, 1 / 30, {});
      const next = S.n[S.i0];
      if (!next) break;
      const dx = next.x - S.cart.x, dir = Math.abs(dx) < 10 ? '' : dx > 0 ? 'd' : 'a';
      const fast = Math.abs(dx) > 570 * (next.t - t) && Math.abs(dx) > 30;
      if (fast !== sprint) game.key(S, 'shift', sprint = fast, t);
      if (dir !== key) {
        if (key) game.key(S, key, false, t);
        if (dir) game.key(S, dir, true, t);
        key = dir;
      }
    }
    assert.equal(S.cnt[0], S.n.length, id + ' ' + level);
  }
});

test('tap and drag respect speed, cancellation, pointer ownership and pause', () => {
  const S = round('wooder', 2);
  const pointer = (id, x, phase, t) => game.pointer(S, id, x, 500, phase, t);
  pointer(1, 980, 'down', 0);
  pointer(2, 100, 'down', .03);
  game.update(S, .1, .1, {});
  assert.equal(S.cart.x, 733.5);
  pointer(1, 120, 'move', .1);
  pointer(1, 0, 'cancel', .2);
  game.update(S, .4, .1, {});
  assert.equal(S.cart.x, 640);
  pointer(3, 350, 'down', .4);
  pointer(3, 350, 'up', .42);
  game.update(S, .8, .1, {});
  assert.equal(S.cart.x, 350);
  game.key(S, 'arrowright', true, .8);
  game.update(S, .9, .1, {});
  assert.equal(S.cart.x, 407);
  game.reset(S);
  game.update(S, 1.5, .1, {});
  assert.equal(S.cart.x, 407);
  pointer(4, 1150, 'down', 1.5);
  game.reset(S);
  game.update(S, 2, .1, {});
  assert.equal(S.cart.x, 407);
});

test('a delayed frame judges the cart at each contact, with one score per fruit', () => {
  const S = round('marquee', 1);
  S.n = [.2, .4, .6, .8].map(t => ({ t, x: 640 + t * 570, l: 1 }));
  game.key(S, 'd', true, 0);
  game.key(S, 'd', false, .65);
  game.update(S, 1, .02, {});
  assert.deepEqual(S.cnt, [3, 0, 0, 0, 1]);
  const offsets = [.5, .75, .95, 1.01];
  for (const distance of offsets) S.n.push({ t: S.n.length * .2 + 1, x: S.cart.x - distance * S.cart.half, l: 1 });
  game.update(S, 4, .02, {});
  game.update(S, 4, .02, {});
  assert.deepEqual(S.cnt, [3, 1, 1, 1, 2]);
  assert.equal(S.of, 800);
  assert.equal(S.err.length, 0);
});
