// Run with node --test raw/rig/pulse-drum.test.cjs
'use strict';
const assert = require('node:assert/strict'), test = require('node:test');
const vm = require('node:vm'), fs = require('node:fs');

function fixture() {
  const sounds = [], env = vm.createContext({
    THREE: require('../../lib/three.min.js'), Game: { save: {} }, SAVE0_EXTRA: {}, addEventListener() {}, MGS: {},
    Snd: { tone() { sounds.push('center'); }, nz() { sounds.push('rim'); } },
    Pulse: { hit(S, n, j, d) {
      assert.equal(n.j, undefined, 'judged twice');
      n.j = j + 1;
      S.hits.push({ n, j, d });
    } }
  });
  for (const file of ['util', 'beat', 'pulse-drum'])
    vm.runInContext(fs.readFileSync(__dirname + '/../../js/' + file + '.js', 'utf8'), env);
  const { PulseDrum: drum, SONGS, compose, chart, Beat } = vm.runInContext('({PulseDrum, SONGS, compose, chart, Beat})', env);
  function round(song, diff) {
    const S = { sg: SONGS[song], mu: compose(song), diff, n: chart(song, diff), hits: [] };
    drum.init(S);
    return S;
  }
  return { drum, round, sounds, songs: Object.keys(SONGS), cfg: Beat.cfg() };
}

test('every track and difficulty supports perfect manual strikes, linked rolls, autoplay and complete misses', () => {
  const { drum, round, songs, cfg } = fixture();
  cfg.tick = 0;
  for (const song of songs) for (const diff of [0, 1, 2]) {
    const S = round(song, diff);
    assert.ok(S.n.some(n => n.roll) && S.n.some(n => n.rim) && S.n.some(n => !n.rim));
    assert.ok(S.drum.gap > .08 && S.n.at(-1).t < S.mu.len);
    for (const n of S.n) {
      assert.equal(n.rim, n.l === 0 || n.l === 3);
      // Either hand works, including the opposite of the suggested hand.
      const key = cfg.keys[3 - n.l];
      drum.key(S, key, true, n.t);
      drum.key(S, key, false, n.t + .03);
      drum.update(S, n.t + .03, .03, {});
    }
    assert.equal(S.hits.length, S.n.length);
    assert.ok(S.hits.every(h => h.j === 0 && h.d === 0));
    for (const auto of [true, false]) {
      const R = round(song, diff);
      for (let t = -2; t < R.mu.len + 1; t += .37) drum.update(R, t, .37, { auto });
      assert.equal(R.hits.length, S.n.length);
      assert.ok(R.hits.every(h => h.j === (auto ? 0 : 4)));
      assert.equal(R.drum.bursts.length, 0);
    }
  }
});

test('remapped pads, wrong strikes, held keys, independent fingers and reset', () => {
  const { drum, round, sounds, cfg } = fixture();
  cfg.keys = ['h', 'j', 'k', 'l'];
  const S = round('wooder', 2);
  S.n = [0, .11, .22, .33, .44].map((t, i) => ({ t, rim: i === 1 || i === 4 }));
  drum.key(S, 'f', true, 0); // no longer mapped
  drum.key(S, 'h', true, 0); // wrong shape
  drum.key(S, 'j', true, 0); // second key on the same beat
  drum.key(S, 'h', true, .11); // held key
  assert.deepEqual(S.hits.map(h => h.j), [4]);
  drum.key(S, 'l', true, .11);
  drum.reset(S);
  drum.key(S, 'j', true, .22);
  assert.deepEqual(sounds, ['rim', 'center', 'rim', 'center']);
  cfg.tick = 0;
  drum.pointer(S, 1, 480, 620, 'down', .33);
  drum.pointer(S, 1, 160, 620, 'move', .44);
  drum.pointer(S, 1, 160, 620, 'down', .44);
  assert.equal(S.hits.length, 4);
  drum.pointer(S, 2, 1120, 620, 'down', .44);
  drum.pointer(S, 2, 1120, 620, 'cancel', .45);
  drum.pointer(S, 1, 160, 620, 'up', .45);
  assert.equal(S.drum.fingers.size, 0);
  assert.deepEqual(S.hits.map(h => h.j), [4, 0, 0, 0, 0]);
  assert.equal(sounds.length, 4);
});
