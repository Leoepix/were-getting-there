// node --test raw/rig/tiles.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs');
const THREE = require('../../lib/three.min.js');
const source = ['util', 'city', 'life'].map(f => fs.readFileSync(__dirname + '/../../js/' + f + '.js', 'utf8')).join('\n');
function city(more = {}) {
  let tick = 0;
  const ctx = vm.createContext({ Live: { on: false },
    THREE, geoXZ: (x, z) => [x, z], TX0: -7168, performance: { now: () => ++tick },
    W: { city: new THREE.Group(), quality: 1 }, Gfx: {}, STOPS: [], DOCKS: [], ENTS: [],
    PLACES: [], CARKEEP: [], ...more
  });
  vm.runInContext(source, ctx);
  return s => vm.runInContext(s, ctx);
}

test('budgeted loading, fallback on the disposal frame, and collider cleanup', () => {
  const run = city();
  const { streamTiles, Tiles, Gfx, solidAt } = run(`
    planTile = (i, j) => ({ i, j, colO: [addCol(i*128, j*128, 1, 1, 0, 'lot')] });
    layer0 = T => new T3.Group().add(T.t0 = new T3.Group(), T.h0 = new T3.Group());
    layer1 = T => new T3.Group().add(T.t1 = new T3.Group(), T.c1 = new T3.Group(), T.f1 = new T3.Group());
    layer2 = T => {
      T.col2 = [addCol(T.i*128+5, T.j*128, 1, 1, 0, 'prop')];
      return new T3.Group().add(T.t2 = new T3.Group(), T.c2 = new T3.Group(), T.h2 = new T3.Group());
    };
    layer1Steps = layer2Steps = undefined;
    ({ streamTiles, Tiles, Gfx, solidAt })`);
  const pos = d => ({ x: 64 + d * 128, z: 64 });
  assert.ok(streamTiles(pos(0), false, 0) > 0);
  assert.ok(!Tiles.get(0), 'planned in one frame, built in the next');
  assert.ok(streamTiles(pos(0), false, 0) > 0);
  const t = Tiles.get(0);
  assert.ok(t.t0.visible && !t.g1);
  streamTiles(pos(0), false, 0);
  assert.ok(!t.t0.visible && t.t1.visible && t.h0.visible && !t.g2);
  streamTiles(pos(0), false, 0);
  assert.ok(t.g2 && !t.t1.visible && !t.h0.visible && !t.f1.visible && !t.c1.visible);
  assert.equal(solidAt(5, 0).tag, 'prop');
  const old = t.g2;
  streamTiles(pos(1.6), true);
  assert.equal(t.g2, old);
  Gfx.q = { grid: { r: 2.5, g1: 1.4, k1: 1.9, g2: .95, k2: 1.35 } };
  streamTiles(pos(1.6), true);
  assert.equal(old.parent, null);
  for (const k of ['g2', 't2', 'c2', 'h2']) assert.equal(t[k], null);
  assert.ok(t.h0.visible && t.t1.visible && t.f1.visible && t.c1.visible && !t.t0.visible);
  assert.equal(solidAt(5, 0), null);
  streamTiles(pos(2), true);
  for (const k of ['g1', 't1', 'c1', 'f1']) assert.equal(t[k], null);
  assert.ok(t.t0.visible);
  assert.equal(streamTiles(pos(0), true), 0);
  assert.ok(t.g2 && t.g2 !== old && !t.t0.visible && !t.t1.visible);
  streamTiles(pos(-5), true);
  assert.ok(!Tiles.has(0) && !solidAt(0, 0) && !solidAt(5, 0));
  // Even a fast frame that loaded every base tile still owes the detail layers.
  assert.equal(streamTiles(pos(-18), false, Infinity), 6);
  assert.equal(streamTiles(pos(-18), false, Infinity), 0);
  assert.ok(Tiles.get(-18 * 4096).g2);
});

test('a detail layer is built a step at a time, and an unfinished one leaves nothing behind', () => {
  const run = city();
  const { streamTiles, Tiles, solidAt, steps } = run(`
    const steps = { n: 0 };
    planTile = (i, j) => ({ i, j, colO: [] });
    layer0 = () => new T3.Group();
    layer1Steps = function* () { for (let k = 0; k < 5; k++) { steps.n++; yield; } return new T3.Group(); };
    layer2Steps = function* (T) { T.col2 = [addCol(T.i*128+5, T.j*128, 1, 1, 0, 'prop')]; for (;;) { yield; if (steps.last) return new T3.Group(); } };
    ({ streamTiles, Tiles, solidAt, steps })`);
  const at = { x: 64, z: 64 };
  for (let i = 0; i < 9 && !Tiles.get(0); i++) streamTiles(at, false, 0);
  const t = Tiles.get(0);
  streamTiles(at, false, 0);
  assert.equal(steps.n, 1); assert.ok(!t.g1);
  for (let i = 0; i < 12 && !t.g1; i++) streamTiles(at, false, 2);
  assert.ok(t.g1);
  for (let i = 0; i < 4; i++) streamTiles(at, false, 0);
  assert.ok(t.job2 && !t.g2 && solidAt(5, 0));
  steps.last = 1;
  streamTiles({ x: 64 + 20 * 128, z: 64 }, false, 0);
  assert.ok(!Tiles.has(0) && !solidAt(5, 0));
});

test('parking boxes and building setbacks span cell edges and refresh on edited player lines', () => {
  const STOPS = [{ x: 90, z: 0, curb: true, sp: [{ x: 129, z: -1 }, { x: 27, z: 13 }] }];
  const CARKEEP = [{ x: -32, z: -32, r: 5.5 }];
  const run = city({ STOPS, CARKEEP, ENTS: [{ x: -64, z: 32, ry: 0 }], DOCKS: [{ x: 38, z: -23 }] });
  const { noPark, SPOTS } = run('({ noPark, SPOTS })');
  const zones = [[129, -1, 8], [27, 13, 8], [-32, -32, 5.5], [-64, 32, 5]];
  for (let x = -70; x <= 140; x += .5) for (let z = -40; z < 40; z += 2)
    assert.equal(noPark(x, z), zones.some(([a, b, r]) => Math.abs(x-a) < r && Math.abs(z-b) < r));
  const lots = () => run(`{
    ROADS[0] = { pos: () => ({ x: 129, z: -1 }) };
    const T = { i: 0, j: 0, lots: [{ x: 127, z: 0, w: 3, d: 3, r: 0, ry: 0, sd: 1, s: 0, f: 0 }] };
    clearSpots(T); T.lots.length;
  }`);
  assert.equal(lots(), 0);
  STOPS[0].sp[0] = { x: 300, z: 28 }; SPOTS.length = 0;
  assert.ok(!noPark(127, 0) && noPark(300, 28));
  assert.equal(lots(), 1);
  CARKEEP.push({ x: 400, z: 30 });
  assert.ok(noPark(401, 30));
});

test('a tile draws both faces in one mesh, damage stays local, and the atlas is released', async () => {
  const { Wreck } = await require('./road-fixture.cjs')();
  const labels = [];
  const ctx = { strokeRect() {}, fillRect() {}, measureText: () => ({ width: 10 }), fillText(t) { labels.push(t); } };
  const run = city({ document: { createElement: () => ({ getContext: () => ctx }) } });
  const { streetSigns, disposeTree } = run('({ streetSigns, disposeTree })');
  const signs = streetSigns([0, 10, 20].map((x, i) => ({ x, y: 3, z: 0, ry: 0, n: i === 2 ? 'Market Street' : 'North Broad Street' })));
  assert.deepEqual(labels, ['N Broad St', 'Market St']);
  assert.equal(signs.geometry.index.count, 36);
  const hits = (x, side) => new THREE.Raycaster(new THREE.Vector3(x, 3, side), new THREE.Vector3(0, 0, -side)).intersectObject(signs).length;
  assert.ok(hits(0, 1) && hits(0, -1));
  Wreck.cut(signs, { x: 0, y: 0, z: 0, c: 1, s: 0, w: 1, d: 1, f: 0, k: 'prop' });
  assert.ok(!hits(0, 1) && !hits(0, -1) && hits(10, 1) && hits(20, -1));
  let disposed = 0;
  for (const o of [signs.geometry, signs.material, signs.material.map]) o.addEventListener('dispose', () => disposed++);
  disposeTree(signs);
  assert.equal(disposed, 3);
});
