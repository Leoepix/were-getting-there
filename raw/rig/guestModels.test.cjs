// Exercise the real geometry builder and character rigs without a renderer.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('../../lib/three.min.js');
const context = vm.createContext({ THREE });
for (const file of ['util', 'guestModels']) {
  const filename = path.join(__dirname, '../../js', file + '.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, { filename });
}
const { GuestModels, MAT, disposeTree } = vm.runInContext('({GuestModels, MAT, disposeTree})', context);

for (const id of ['leor', 'cj']) test(id + ' has a grounded, independently animated rig', () => {
  const a = GuestModels.make(id), b = GuestModels.make(id), parent = new THREE.Group();
  parent.add(a);
  const rig = a.userData.guest, other = b.userData.guest;
  assert.equal(a.children[0].material, MAT.vc);
  assert.equal(a.children[0].geometry, b.children[0].geometry);
  a.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry, count = g.attributes.position.count;
    assert.ok(g.index.array.every(i => i < count));
    for (const attr of Object.values(g.attributes)) {
      assert.equal(attr.count, count);
      assert.ok(attr.array.every(Number.isFinite));
    }
  });
  const box = new THREE.Box3().setFromObject(a, true);
  assert.ok(Math.abs(box.min.y) < .001 && Math.abs(box.max.y - 1.8) < .02);
  assert.ok(rig.eye > 1.6 && rig.eye < 1.7);
  GuestModels.pose(a, .1);
  parent.position.x = .1;
  GuestModels.pose(a, .15, 1);
  assert.ok(rig.veil.visible && !other.veil.visible);
  assert.ok(rig.legs[0].rotation.x && !other.legs[0].rotation.x);
  GuestModels.pose(a, .2);
  assert.equal(rig.veil.visible, false);
  // The frozen material and cleanup of a projection must not affect another.
  a.children[0].material = MAT.shiny;
  assert.equal(b.children[0].material, MAT.vc);
  b.traverse(o => o.geometry?.addEventListener('dispose', () => assert.fail('shared rig geometry disposed')));
  disposeTree(a);
  assert.equal(a.parent, null);
});
