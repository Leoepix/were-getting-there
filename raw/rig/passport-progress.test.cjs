const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../../js/passport-progress.js'), 'utf8');
const context = vm.createContext({
  HUBS: [{ id: 'a', l: 'L', mini: 'arcade', name: 'Hub' }, { id: 'b', l: 'L', name: 'Food' }],
  FRIENDS: { dox: { name: 'Dox' }, gabe: { name: 'Gabe' } },
  SIGHTS: [{ id: 's', name: 'Sight' }],
  INN: { library: { n: 'Library' } },
  MGS: { arcade: { title: 'Arcade', star: [10] }, standalone: { title: 'Standalone', star: [10] }, work: { title: 'Work', star: [10] } },
  JOB85: { work: { n: 'Work', mg: 'work' }, other: { n: 'Other job' } },
  SHIFTS: { bus: { n: 'Bus' } },
  RACES: [{ id: 'race', n: 'Race' }],
  LBOSS: { L: 'signal', B: 'boot', G: 'derrick', P: 'devil', M: 'phantom' },
  LTS: Object.fromEntries(Array.from({ length: 6 }, (_, i) => ['lt' + i, {}]))
});
const P = vm.runInContext(src + '\nPassportProgress;', context);
const keys = { bosses: Object.values(context.LBOSS), s8: { lt: Object.keys(context.LTS) } };
test('old saves earn unique mixed activity credits, not replay or invalid keys', () => {
  const S = { stamps: { a: 3, fake: 1 }, q: { dox: 99, fake: 99 }, photos: { s: 'photo' },
    best: { arcade: 100, standalone: 100, work: 100, fake: 100 }, s85: { jobs: { other: { b: 3 } }, inn: { library: { sig: 1 } } },
    six: { sh: { bus: { b: 2 } } }, races: { race: { m: 3 } }, stats: { del: 17 } };
  assert.equal(P.count(S), 10);
  assert.equal(new Set(P.entries(S).map(e => e.id)).size, 10);
  S.best.standalone = 9999; S.stats.del++;
  assert.equal(P.count(S), 10);
  assert.equal(P.lineReady('L', S), true);
  assert.equal(P.lineReady('M', S), false);
});
test('existing line-specific stamp unlock remains valid', () => {
  assert.equal(P.lineReady('L', { stamps: { a: 1, b: 1 } }), true);
  assert.equal(P.lineReady('L', { stamps: { a: 1 } }), false);
});
test('Gridlock requires every friend and all distinct keys, not all hub stamps', () => {
  assert.equal(P.ready({ ...keys, q: { dox: 99 } }), false);
  assert.equal(P.ready({ ...keys, q: { dox: 99, gabe: 99 }, stamps: {} }), true);
  assert.equal(P.ready({ ...keys, bosses: Array(5).fill('signal'), q: { dox: 99, gabe: 99 } }), false);
});
test('new or partially initialized saves are safe', () => {
  assert.equal(P.count({}), 0);
  assert.equal(P.ready({}), false);
});
