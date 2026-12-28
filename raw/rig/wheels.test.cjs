// node --test raw/rig/wheels.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), zlib = require('node:zlib');
const THREE = require('../../lib/three.min.js');
const src = name => fs.readFileSync(__dirname + '/../../js/' + name + '.js', 'utf8');

// Real meshes and driver on a flat road. No WebGL or browser needed.
async function setup() {
  const ctx = vm.createContext({
    THREE, Image: class { set src(url) { this.onload(); } },
    unpack: b64 => b64 ? new Uint8Array(zlib.inflateRawSync(Buffer.from(b64, 'base64'))) : new Uint8Array(),
    MESHD85: { dir: {} }, SAVE0_EXTRA: {}, DEALERS: [], Cut: {}, initTraffic() {}, initPlaces() {},
    Inp: { k: new Set(), stick: { x: 0, y: 0 }, dx: 0, dy: 0 },
    Game: { P: { pitch: 0, y: 0 }, save: { sens: 1, chase: true, items: {} }, sh: 0, wet: () => false, reguide() {} },
    W: { city: new THREE.Group(), cam: new THREE.PerspectiveCamera(), weather: 'clear' },
    Snd: { play() {}, train() {}, nz() {} }, FX8: { emit() {} }, Motor: { crash() {} },
    groundY: () => 0, roadAt: () => ({ d: 0, r: { w: 4 } }), collide() {}, collideLive() {}, solidAt() {}
  });
  const run = s => vm.runInContext(s, ctx);
  for (const f of ['util', 'meshes', 'meshes6', 'kit']) run(src(f));
  run('signTex = () => new T3.Texture()');
  run(src('places').split('\n').find(line => line.startsWith('function carMesh(')));
  run(src('play').split('/* anything you park')[0].slice(src('play').indexOf('const VEH =')));
  run(src('cars').split('/* models that come and go')[0]);
  for (const f of ['rides6', 'drive-physics', 'm3', 'real-fleet']) run(src(f));
  await run('loadKit()');
  return run('({Game, Inp, Drive, MOTORS, CGEO, RealFleet, F80, disposeTree})');
}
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
