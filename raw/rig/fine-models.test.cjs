// node --test raw/rig/fine-models.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const setup = require('./road-fixture.cjs');
const span = m => { const a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < m.p.length; i++) { a[i % 3] = Math.min(a[i % 3], m.p[i]); b[i % 3] = Math.max(b[i % 3], m.p[i]); } return [a, b]; };

test('close-up models have more shapes, sound data and the size of the plain ones', async () => {
  const plain = (await setup(false, true)).KIT.m, fine = (await setup(true, true)).KIT.m; let more = 0;
  assert.deepEqual(Object.keys(fine).sort(), Object.keys(plain).sort());
  for (const k in plain) {
    const a = plain[k], b = fine[k]; if (b.nv === a.nv) continue; more++;
    assert.ok(b.i.length > a.i.length, k + ' lost shapes'); assert.equal(!!b.l, !!a.l, k); assert.equal(!!b.uv, !!a.uv, k);
    assert.ok(b.i.every(i => i < b.nv), k); assert.ok(b.p.every(Number.isFinite), k);
    const slots = new Set(a.s); if (!k.startsWith('tree_')) for (const s of b.s) assert.ok(slots.has(s) || /^(car|body|house|cap)_?/.test(k), k + ' has a colour the plain one lacks: ' + s);
    const loose = k.startsWith('tree_') ? .4 : .16; const [p, q] = span(a), [r, s] = span(b); for (let i = 0; i < 3; i++) if (i !== 1) assert.ok(Math.abs(p[i] - r[i]) < loose && Math.abs(q[i] - s[i]) < loose, k + ' changed size: ' + [p, q, r, s].join(' | ')); assert.ok(Math.abs(p[1] - r[1]) < .05, k + ' no longer stands where it did');
  }
  assert.ok(more > 240, String(more));
});

test('the far versions are the plain ones', async () => {
  const plain = (await setup()).KIT.m, fine = (await setup(true)).KIT.m;
  for (const k of ['car_sedan1', 'car_taxi1', 'body_m1', 'body_f1', 'hair_bun1', 'house0b']) assert.equal(fine[k].nv, plain[k].nv, k);
});

test('every wheel of a close-up car still rolls on its own', async () => {
  const { Game, Drive, MOTORS, RealFleet, F80, disposeTree } = await setup(true);
  for (const id of Object.keys(MOTORS).filter(id => !MOTORS[id].ride && !RealFleet.D[id] && id !== F80.id)) {
    Drive.on('car', 0, 0, 0, { hush: 1, mot: id }); const v = Game.veh, w = v.m.userData.roadWheels, k = MOTORS[id].k;
    assert.equal(w.length, k === 'trash' ? 6 : 4, k); const n = w.map(q => q.spin.children[0].geometry.index.count / 3); assert.ok(Math.min(...n) > 500, k + ' ' + n); assert.ok(Math.max(...n) - Math.min(...n) < 3, k + ' ' + n);
    disposeTree(v.m); disposeTree(v.c); Game.veh = null;
  }
});
