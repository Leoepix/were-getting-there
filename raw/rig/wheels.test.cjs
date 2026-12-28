// node --test raw/rig/wheels.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const setup = require('./road-fixture.cjs');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' != ' + b);

test('every drivable car rolls according to signed travel and tyre radius, including share cars', async () => {
  const { Game, Drive, MOTORS, CGEO, RealFleet, F80, disposeTree } = await setup();
  const cars = Object.keys(MOTORS).filter(id => !MOTORS[id].ride);
  for (const opts of [...cars.map(mot => ({ mot })), {}, { share: true }]) {
    const id = opts.mot, key = MOTORS[id]?.k || (opts.share ? 'hatch' : 'sedan'), base = CGEO[key][0];
    const original = Array.from(base.index.array);
    Drive.on('car', 0, 0, 0, { hush: 1, ...opts });
    const v = Game.veh, wheels = v.m.userData.roadWheels;
    assert.equal(wheels.length, key === 'trash' ? 6 : key === 'slingshot' ? 3 : 4, key);
    assert.equal(wheels.filter(w => w.front).length, 2, key);
    if (!RealFleet.D[id] && id !== F80.id) {
      const body = opts.share ? v.m.children[0] : v.m;
      assert.ok(body.isInstancedMesh && body.instanceColor, 'paint still belongs to the body');
      const indices = Array.from(body.geometry.index.array);
      for (const w of wheels) {
        const tyre = w.spin.children[0];
        near(tyre.position.clone().add(w.pivot.position).length(), 0);
        const triangles = ['taxi', 'hatch', 'sedan', 'van', 'pickup', 'suv'].includes(key) ? 56 : 200;
        assert.equal(tyre.geometry.index.count, triangles * 3, key);
        indices.push(...tyre.geometry.index.array);
      }
      assert.deepEqual(indices.sort(), original.slice().sort(), 'no lost or duplicated faces in ' + key);
      assert.deepEqual(Array.from(base.index.array), original, 'traffic still uses the intact mesh');
    }
    for (const speed of [6, 0, -3]) {
      v.v = speed;
      Drive.update(1 / 30);
      for (const w of wheels) near(w.spin.rotation.x, Game.P.z / w.pivot.position.y);
    }
    disposeTree(v.m); disposeTree(v.c); Game.veh = null;
  }
});

test('only the front pair steers, with different angles and distances on inside and outside wheels', async () => {
  const { Game, Inp, Drive } = await setup();
  Drive.on('car', 0, 0, 0, { mot: 'commuter', hush: 1 });
  const v = Game.veh, wheels = v.m.userData.roadWheels;
  const [left, right] = wheels.filter(w => w.front).sort((a, b) => a.pivot.position.x - b.pivot.position.x);
  Inp.k.add('a');
  for (let i = 0; i < 60; i++) Drive.update(1 / 60);
  assert.ok(left.pivot.rotation.y > right.pivot.rotation.y && right.pivot.rotation.y > 0);
  for (const w of wheels) near(w.spin.rotation.x, 0);
  v.v = 4;
  Drive.update(1 / 30);
  assert.ok(Math.abs(left.spin.rotation.x) < Math.abs(right.spin.rotation.x));
  Inp.k.clear(); Inp.stick.x = 1;
  for (let i = 0; i < 60; i++) Drive.update(1 / 60);
  assert.ok(right.pivot.rotation.y < left.pivot.rotation.y && left.pivot.rotation.y < 0);
  const rear = wheels.filter(w => !w.front);
  for (const w of rear) near(w.pivot.rotation.y, 0);
  const locked = rear.map(w => w.spin.rotation.x);
  Inp.k.add(' '); Inp.stick.x = 0;
  for (let i = 0; i < 100; i++) Drive.update(1 / 60);
  for (const w of wheels) near(w.pivot.rotation.y, 0);
  rear.forEach((w, i) => near(w.spin.rotation.x, locked[i]));
});
