'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');

function fixture(ctx) {
  let ms = 1000;
  const env = vm.createContext({
    THREE: require('../../lib/three.min.js'), Game: { save: {} }, SAVE0_EXTRA: {},
    addEventListener() {}, Mini: {}, MGS: {}, performance: { now: () => ms }
  });
  for (const file of ['util', 'audio', 'beat'])
    vm.runInContext(fs.readFileSync(__dirname + '/../../js/' + file + '.js', 'utf8'), env);
  const { Snd, Beat, game } = vm.runInContext('({ Snd, Beat, game: MGS.rhythm })', env);
  Snd.ctx = ctx;
  if (!ctx) Snd.init = () => {};
  const S = {};
  game.init(S);
  return { Snd, Beat, game, S, advance(seconds) {
    ms += seconds * 1000;
    if (ctx?.state === 'running') ctx.currentTime += seconds;
  } };
}

for (const audio of [true, false]) test('resume preserves the beat on the first input using ' +
  (audio ? 'audio time' : 'the fallback clock'), () => {
  const ctx = audio && {
    currentTime: 8, state: 'running', outputLatency: .035,
    resume() { this.state = 'running'; }, suspend() { this.state = 'suspended'; }
  };
  const { Snd, Beat, game, S, advance } = fixture(ctx);
  advance(.5);
  game.update(S, .016, {});
  const pos = Beat.time(S);
  assert.ok(Math.abs(pos + 1.7 + (audio ? .035 : 0)) < 1e-8);
  for (const delay of [10, 3]) {
    game.pause(S, true);
    advance(delay);
    Snd.init();
    if (audio) assert.equal(ctx.state, 'suspended');
    game.pause(S, false);
    advance(.5);
    game.update(S, .5, {});
  }
  advance(1);
  game.update(S, 1, {});
  assert.equal(S.wait, 0);
  assert.equal(Snd.rhythmPaused, false);
  assert.ok(Math.abs(Beat.time(S, S.pNow) - pos) < 1e-8);
  advance(.1);
  game.update(S, .1, {});
  assert.ok(Math.abs(Beat.time(S) - pos - .1) < 1e-8);
});

test('leaving during a pending audio pause queues a resume', () => {
  const calls = [];
  const { Snd, game, S } = fixture({
    currentTime: 0, state: 'running',
    suspend() { calls.push('suspend'); }, resume() { calls.push('resume'); }
  });
  game.pause(S, true);
  game.end(S);
  assert.deepEqual(calls, ['suspend', 'resume']);
  assert.equal(Snd.rhythmPaused, false);
});
