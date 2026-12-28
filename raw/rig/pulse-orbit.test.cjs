const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// Use the game's generated charts and real timing windows. No audio device,
// wall clock, saved beat settings or browser required.
const context = vm.createContext({
  Game: { save: {} }, SAVE0_EXTRA: {}, MGS: {}, addEventListener() {},
  PulseDrum: {}, PulseCatch: {}, Snd: { nz() {}, play() {} }
});
function source(file) { return fs.readFileSync(path.join(__dirname, '../../js', file), 'utf8'); }
const util = source('util.js');
vm.runInContext(util.slice(util.indexOf('const clamp'), util.indexOf('const rnd')), context);
for (const file of ['beat.js', 'pulse-orbit.js', 'pulse.js']) vm.runInContext(source(file), context, { filename: file });
const { PulseOrbit: game, SONGS, chart, compose } = vm.runInContext('({ PulseOrbit, SONGS, chart, compose })', context);
function fixture(song = 'marquee', diff = 1) {
  const S = { song, diff, sg: SONGS[song], mu: compose(song), n: chart(song, diff), pulseId: 'orbit',
    got: 0, of: 0, combo: 0, max: 0, heat: 0, err: [], cnt: [0, 0, 0, 0, 0] };
  game.init(S);
  return S;
}
function press(S, l, t) {
  game.key(S, game.keys[l], true, t);
  game.key(S, game.keys[l], false, t + .03);
}
function touch(S, l, phase, t, id = 0) {
  const a = l * Math.PI / 4;
  game.pointer(S, id, 640 + 242 * Math.sin(a), 400 - 242 * Math.cos(a), phase, t);
}

test('Orbit adapts all songs and levels to eight sectors, one hand and one judgement per note', () => {
  for (const song of Object.keys(SONGS)) for (let diff = 0; diff < 3; diff++) {
    const S = fixture(song, diff), raw = new Set(chart(song, diff).map(n => n.t));
    assert.equal(new Set(S.n.map(n => n.l)).size, 8);
    assert.ok(S.n.some(n => n.to >= 0));
    let free = 0;
    S.n.forEach((n, i) => {
      assert.ok(raw.has(n.t) && n.t >= free);
      assert.ok(n.to === -1 || [1, 7].includes((n.to - n.l + 8) % 8));
      free = n.t + (n.to < 0 ? .16 : .54);
      if (i % 2) {
        press(S, n.l, n.t);
        if (n.to >= 0) press(S, n.to, n.t + .15);
      } else {
        touch(S, n.l, 'down', n.t);
        if (n.to >= 0) touch(S, n.to, 'move', n.t + .12);
        touch(S, n.to >= 0 ? n.to : n.l, 'up', n.t + .15);
      }
      game.update(S, n.t + .15, .016, {});
      assert.equal(n.j, 1);
    });
    assert.equal(S.cnt[0], S.n.length);
    assert.equal(S.of, S.n.length * 100);
    assert.equal(S.score, 100);
    assert.equal(S.i0, S.n.length);
  }
});

test('Orbit rejects the wrong sector, stray movement and expired slides', () => {
  const S = fixture();
  const first = S.n[0], slide = S.n.find(n => n.to >= 0);
  press(S, first.l + 1, first.t);
  game.pointer(S, 0, 640, 400, 'down', first.t);
  assert.equal(S.of, 0);
  touch(S, slide.l, 'down', slide.t);
  assert.equal(first.j, 5);
  touch(S, slide.to, 'move', slide.t + .1, 9);
  touch(S, slide.to, 'cancel', slide.t + .2);
  touch(S, slide.to, 'move', slide.t + .3);
  assert.ok(!slide.j);
  press(S, slide.to, slide.t + .41);
  assert.equal(slide.j, 5);
  game.update(S, S.mu.len + 1, .016, {});
  assert.equal(S.of, S.n.length * 100);
  assert.equal(S.cnt[4], S.n.length);
});

test('Orbit scores the start of a swipe, survives pause and catches up at low frame rates', () => {
  const S = fixture('wooder', 2), slide = S.n.find(n => n.to >= 0);
  touch(S, slide.l, 'down', slide.t - .08);
  game.reset(S);
  touch(S, slide.to, 'move', slide.t);
  assert.ok(!slide.j);
  press(S, slide.to, slide.t + .22);
  assert.equal(slide.j, 3);
  assert.ok(Math.abs(S.err.at(-1) + .08) < 1e-6);
  const bot = fixture('truss', 2);
  for (let t = -2; t < bot.mu.len + 1; t += .7) game.update(bot, t, .7, { auto: true });
  assert.equal(bot.cnt[0], bot.n.length);
  assert.equal(bot.score, 100);
});

test('an earlier miss does not cancel a slide started in an overlapping window', () => {
  const S = fixture();
  S.n = [{ t: 1, l: 7, to: -1 }, { t: 1.2, l: 0, to: 1 }];
  press(S, 0, 1.11);
  game.update(S, 1.15, .05, {});
  assert.equal(S.cnt[4], 1);
  press(S, 1, 1.3);
  assert.equal(S.cnt[2], 1);
  assert.equal(S.of, 200);
});
