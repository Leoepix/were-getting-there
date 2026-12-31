const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function fixture() {
  const env = vm.createContext({
    V3: () => ({}), realLots() {}, Mini2: { terrain: {} }, Near: { m: new Map() },
    CityScale: { factor: 1, units: 1, metric: false }, TrackView: {}, SPOTS: [], _keepH: null, MapV: {}, Tiles: new Map()
  });
  for (const file of ['lines.js', 'air.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../../js', file), 'utf8'), env, { filename: file });
  }
  return vm.runInContext('({ STOPS, Trip, nearbyStops, Air, Mini2, StopGrid })', env);
}

test('nearbyStops matches full scans by identity and order across cell boundaries', () => {
  const { STOPS, nearbyStops, StopGrid } = fixture();
  for (let i = 0; i < 2500; i++) {
    STOPS.push({ x: i * 281 % 4096 - 2048, z: i * 43 % 2048 - 1024, g: i, curb: i % 3, twin: i % 4 === 0 });
  }
  const centers = [[0, 0], [-128, 127.9], [128, -128], [33, -27], [-129.5, 100], [900, -400]];
  for (const [x, z] of centers) for (const [r, kind] of [[30, 'curb'], [150, 'curb'], [260, 'platform'], [60], [420], [1100], [1500]]) {
    const expected = STOPS.filter(s => Math.abs(s.x - x) <= r && Math.abs(s.z - z) <= r && (!kind || !!s.curb === (kind === 'curb')));
    const actual = nearbyStops(x, z, r, kind);
    assert.equal(actual.length, expected.length);
    assert.ok(actual.every((s, i) => s === expected[i]));
  }
  const edge = { g: STOPS.length, curb: true, x: 158, z: -158 };
  STOPS.push(edge);
  assert.ok(nearbyStops(128, -128, 30, 'curb').includes(edge));
  assert.ok(!nearbyStops(127.9, -128, 30, 'curb').includes(edge));
  for (let i = 0; i < 100; i++) nearbyStops(i * 137, 0, 95);
  assert.ok(StopGrid.last.size <= 48);
});

test('SEPTA+ route replacement invalidates the stop and street layers even at the same size', () => {
  const { STOPS, nearbyStops, Air, Mini2 } = fixture();
  STOPS.push({ x: 100, z: -100, g: 0 });
  assert.equal(nearbyStops(100, -100, 30)[0], STOPS[0]);
  STOPS[0] = { x: 600, z: -100, g: 0 };
  Air.fresh({});
  assert.equal(nearbyStops(100, -100, 30).length, 0);
  assert.equal(nearbyStops(600, -100, 30)[0], STOPS[0]);
  assert.equal(Mini2.terrain, null);
});

test('planner preserves walking cutoffs, equal-cost tie order, closures and direct walks', () => {
  const { STOPS, Trip } = fixture();
  function add(x, z, closed = false) {
    const line = { st: [], vmax: 30 };
    const stop = { x, z, closed, g: STOPS.length, i: 0, s: 0, line, xf: [], walk: [] };
    line.st.push(stop); STOPS.push(stop);
    return stop;
  }
  const first = add(30, 0), second = add(-30, 0), closed = add(0, 0, true);
  const edge = add(420, 0), diagonal = add(400, 400), last = add(2000, 0);
  first.xf.push(last); second.xf.push(last);
  Trip.run({ x: 0, z: 0 });
  assert.equal(Trip.D[first.g], Trip.D[second.g]);
  for (const s of [closed, edge, diagonal]) assert.equal(Trip.D[s.g], 1e9);
  assert.equal(Trip.to(0, 0).st, null);
  assert.equal(Trip.to(3099, 0).st, last);
  assert.equal(Trip.to(3100, 0).st, null);
  assert.equal(Trip.to(2900, 900).st, null);
  Trip.run({ st: last });
  Trip.D[first.g] = Trip.D[second.g] = 10;
  Trip.D[closed.g] = 0;
  assert.equal(Trip.to(0, 0).st, first);
});

test('title keeps browser navigation and interrupted touches release all controls', () => {
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, Object.assign(new EventTarget(), { style: {} }));
    return elements.get(id);
  };
  const win = get('window'), doc = get('document'), Game = { mode: 'title', onKey() {} };
  doc.body = { classList: { add() {} } };
  const env = vm.createContext({
    document: doc, Game, Snd: { init() {} }, $: get, matchMedia: () => ({ matches: true }),
    innerWidth: 800, innerHeight: 400, addEventListener: win.addEventListener.bind(win)
  });
  const Inp = vm.runInContext(fs.readFileSync(path.join(__dirname, '../../js/ui.js'), 'utf8') + '\nInp', env);
  Inp.init(get('canvas'));
  const send = (target, type, props = {}) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));
  for (const key of ['Tab', ' ']) assert.ok(send(win, 'keydown', { key }));
  assert.equal(Inp.k.size, 0);
  Game.mode = 'street';
  assert.ok(!send(win, 'keydown', { key: 'Tab' }));
  send(win, 'keydown', { key: 'Control', ctrlKey: true });
  assert.ok(Inp.k.has('control'), 'Control itself can hold the block button');
  send(win, 'keydown', { key: 'r', ctrlKey: true });
  send(win, 'keydown', { key: 'm', metaKey: true });
  assert.ok(!Inp.k.has('r') && !Inp.k.has('m'), 'shortcut combinations are left to the browser');
  send(win, 'keyup', { key: 'Control' });
  assert.ok(!Inp.k.has('control'));
  for (const id of ['b-a', 'b-j', 'b-x']) {
    send(get(id), 'touchstart');
    send(get(id), 'touchcancel');
  }
  assert.ok(!Inp.down && !Inp.hit && !Inp.k.has(' ') && !Inp.t.has('x'));
  const touch = (type, identifier, clientX) => send(win, type, {
    changedTouches: [{ identifier, clientX, clientY: 10, target: { closest: () => null } }]
  });
  touch('touchstart', 1, 100);
  touch('touchmove', 1, 150);
  touch('touchstart', 2, 650);
  touch('touchcancel', 2, 650);
  assert.ok(!Inp.hit && Inp.stick.x > 0, 'cancelling a look neither attacks nor releases the other thumb');
  touch('touchstart', 3, 650);
  touch('touchend', 3, 650);
  assert.ok(Inp.hit, 'an actual tap still attacks');
  send(win, 'blur');
  assert.ok(!Inp.stick.x && !Inp.hit && !Inp.k.size && !Inp.t.size);
  assert.equal(get('stick').style.display, 'none');
});
