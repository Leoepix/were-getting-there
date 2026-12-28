// Exercise the shipped Blender meshes through the same loader as the game.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const setup = require('./road-fixture.cjs');

test('all three NPC builds have valid face normals at both detail levels', async () => {
  const { KIT } = await setup();
  for (const build of ['m', 'f', 'h']) for (const lod of ['', '1']) {
    const name = 'body_' + build + lod, { p, n, i, s } = KIT.m[name];
    assert.equal(i.length % 3, 0);
    const eyes = new Set();
    let head = 0;
    for (const v of new Set(i)) {
      const j = 3 * v;
      if (p[j + 1] < 1.53) continue;
      head++;
      const length = Math.hypot(n[j], n[j + 1], n[j + 2]);
      assert.ok(Math.abs(length - 1) < .01, name + ' invalid normal at vertex ' + v);
      if (s[v] === 5 || s[v] === 6) eyes.add(Math.sign(p[j]) + ':' + s[v]);
    }
    assert.ok(head > 0, name + ' still has a head');
    if (!lod) assert.equal(eyes.size, 4, name + ' retains both pupils and whites');
  }
});
