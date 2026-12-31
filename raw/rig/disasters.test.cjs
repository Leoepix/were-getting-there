'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const THREE = require('../../lib/three.min.js');

function setup() {
  const noop = () => {};
  const ctx = vm.createContext({
    THREE, SAVE0_EXTRA: {}, Game: {
      mode: 'street', P: { x: 0, y: 0, z: 0, kx: 0, kz: 0, yaw: 0, vy: 0 },
      save: { hp: 100 }, step: noop, resume: noop, store: noop, shake: noop,
      earn(n) { this.pay = (this.pay || 0) + n; }, hurt(n) { this.save.hp -= n; }
    },
    Net: {}, Home: {}, Inn: {}, Dev: { toggle: noop }, Sand: {}, Steal: {}, Fishing: {}, Miss: {}, Jobs: {},
    Combat: {}, Final: {}, UI: { toast: noop }, Heat: {}, DisasterUI: { hud: noop }, Gfx: { lv: 'lite' },
    W: { city: new THREE.Group(), weather: 'snow' }, FX8: { emit: noop }, Snd: { nz: noop, play: noop },
    Phys: { g: 13, BASE: 13, k: 1, a: [], wake: noop }, Wreck: { near: () => [] },
    Peds: { a: [] }, solidBetween: () => false, outside: () => ctx.Game.mode === 'street',
    isWater: () => false, terr: () => 0, groundY: () => 0
  });
  for (const file of ['util','river-cloud','disaster-fx','disasters']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../../js/' + file + '.js'), 'utf8'), ctx);
  }
  ctx.D = vm.runInContext('Disasters', ctx);
  return ctx;
}

test('all six warnings, live meshes, cleanup, and one payment per first survival on an old save', () => {
  const { D, Game, W } = setup();
  assert.equal(D.state().rate, 'occasional');
  assert.equal(Object.keys(D.types).length, 6);
  for (const id of [...Object.keys(D.types), 'tornado']) {
    Game.save.hp = 100;
    assert.ok(D.start(id));
    assert.equal(D.start('hailstorm'), false);
    Game.step(3);
    assert.equal(Game.save.hp, 100);
    const e = D.current;
    assert.equal(e.t, -3);
    assert.ok(e.scene.root.children.length);
    Game.step(4);
    e.scene.root.traverse(o => {
      if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
      if (o.instanceMatrix) assert.ok(o.instanceMatrix.array.every(Number.isFinite));
    });
    Game.step(e.def.seconds);
    assert.equal(D.current, null);
    assert.equal(W.city.children.length, 0);
    assert.equal(W.weather, 'snow');
    assert.equal(W.squall, false);
  }
  assert.equal(Game.pay, 180);
  assert.equal(D.state().survived.tornado, 2);
});

test('street-only scheduling, pause, mission protection, KO and room transitions', () => {
  const { D, Game, UI, Net, Miss, W } = setup();
  D.rate('off');
  Game.step(2000);
  assert.equal(D.current, null);
  D.rate('frequent');
  Miss.on = true;
  Game.step(150);
  assert.equal(D.start('tsunami'), false);
  Miss.on = false;
  Game.step(130);
  assert.equal(D.current.t, -10);
  assert.notEqual(D.current.id, 'tsunami');
  UI.open = 'card';
  Game.step(30);
  assert.equal(D.current.t, -10);
  UI.open = null;
  // A room is no reason to stop, but players who follow start none by chance.
  Net.id = 1;
  Game.step(.01);
  assert.ok(D.current);
  D.stop();
  Net.guest = true;
  Game.step(2000);
  assert.equal(D.current, null);
  Net.guest = false; Net.id = 0;
  D.start('tornado');
  assert.equal(W.squall, true);
  Game.mode = 'train';
  Game.step(.01);
  assert.equal(W.squall, false);
  Game.mode = 'street';
  D.start('hurricane');
  Game.save.hp = 0;
  Game.step(30);
  assert.equal(Game.pay, undefined);
  assert.equal(W.city.children.length, 0);
});

test('First stop permits manual starts without skipping the lesson or triggering random events', () => {
  const { D, Game, Miss, Combat } = setup();
  const lesson = Miss.on = { learn: 1, n: 'First stop' };
  D.rate('frequent');
  Game.step(130);
  assert.equal(D.current, null);
  assert.equal(D.start('tornado', true), false);
  assert.ok(D.start('tornado'));
  Game.step(6.2);
  assert.equal(D.current.id, 'tornado');
  assert.equal(Miss.on, lesson);
  Combat.on = true;
  Game.step(.05);
  assert.equal(D.current, null);
  assert.match(D.blocked(), /fight/);
  Combat.on = false;
  Miss.on = { n: 'City delivery' };
  assert.match(D.blocked(), /City delivery/);
  assert.equal(D.start('volcano'), false);
});

test('a wave pushes along its track, high ground and the ends are safe', () => {
  const { D, Game } = setup();
  D.start('tsunami', false, Math.PI / 2);
  const e = D.current;
  e.t = 8; D.position(e);
  const hit = D.field(e, Game.P);
  assert.ok(hit.damage && hit.ax > 0 && Math.abs(hit.az) < .001);
  for (const point of [{y:9}, {z:69}, {x:-34}, {x:5}]) assert.equal(D.field(e, {...Game.P,...point}).damage, 0);
});

test('a jump clears each quake, an eye is calm, only the tornado pulls inward', () => {
  const { D, Game } = setup();
  D.start('earthquake');
  for (const t of [0,6,12]) {
    const e = D.current;
    e.t = t + 14 / 11; D.position(e);
    assert.ok(D.field(e, Game.P).damage);
    assert.equal(D.field(e, {...Game.P,y:1}).damage, 0);
  }
  D.stop(); D.start('hurricane');
  let e = D.current;
  assert.ok(D.field(e, Game.P).damage);
  e.t = 13; D.position(e);
  assert.equal(D.field(e, Game.P).damage, 0);
  D.stop(); D.start('tornado');
  e = D.current; e.t = 11; D.position(e);
  assert.ok(D.field(e, {...Game.P,x:6}).ax < 0);
});

test('lava grows, falling rocks target a fixed place, bridges and cars shelter against hail', () => {
  const ctx = setup(), { D, Game } = ctx;
  D.start('volcano');
  Game.step(6.1);
  const e = D.current;
  assert.equal(e.rocks.length, 1);
  assert.equal(D.field(e, Game.P).damage, 0);
  Game.P.x = 10;
  Game.step(3);
  assert.equal(Game.save.hp, 100);
  e.t = 21; D.position(e);
  assert.ok(D.field(e, Game.P).damage);
  D.stop(); D.start('hailstorm');
  assert.ok(D.field(D.current, Game.P).damage);
  assert.equal(D.field(D.current, Game.P, true).damage, 0);
  ctx.groundY = (x,z,y) => y > 5 ? 6 : 0;
  Game.step(7);
  assert.equal(D.current.rocks.length, 0);
  assert.equal(Game.save.hp, 100);
});

test('only ordinary street props break and the workload is capped', () => {
  const { D, Game, Wreck } = setup();
  const hits = [];
  Wreck.near = () => ['tower','lot','car','place','prop','prop'].map((tag,i) => ({ x:0, z:-27, tag, sand:i===4 }));
  Wreck.hurt = o => hits.push(o);
  D.start('volcano');
  Game.step(6);
  for (let i=0;i<50;i++) Game.step(.1);
  assert.equal(hits.length, 7);
  assert.ok(hits.every(o => o.tag==='prop' && !o.sand));
});

test('the warning sends nearby walkers running and releases only those walkers on cancellation', () => {
  const ctx = setup(), { D, Game, Peds } = ctx;
  const other = { p: {} };
  const local = { x: 1, z: 0 }, busy = { x: 1, z: 0, fear: other }, far = { x: 150, z: 0 };
  ctx.Panic = {
    calm: p => !p.fear,
    scare(p, source) { p.fear = source; },
    over(p) { p.fear = null; }
  };
  Peds.a.push(local, busy, far);
  D.start('hailstorm');
  Game.step(4);
  assert.equal(local.fear, D.current.warning);
  assert.equal(far.fear, undefined);
  D.stop();
  assert.equal(local.fear, null);
  assert.equal(busy.fear, other);
  assert.equal(Game.pay, undefined);
});

test('a car receives a crosswind, shelters against hail, and keeps its occupant in the event', () => {
  const { D, Game } = setup();
  Game.veh = { type: 'car', rd: { vx: 0, vz: 0 } };
  D.start('hurricane');
  Game.step(6.1);
  assert.notEqual(Game.veh.rd.vx, 0);
  assert.equal(Game.P.kx, 0);
  D.stop();
  D.start('hailstorm');
  Game.save.hp = 100;
  Game.step(7);
  Game.step(2);
  assert.equal(Game.save.hp, 100);
  assert.equal(D.current.status, 'Sheltered');
});

test('a direct ice strike hurts an exposed player and respects a change to sandbox gravity', () => {
  const { D, Game, Phys } = setup();
  Phys.k = .25; Phys.g = Phys.BASE * Phys.k;
  D.start('hailstorm');
  Game.step(6.1);
  const b = D.current.rocks[0];
  assert.equal(b.duration, 3.1);
  Game.step(3);
  const hp = Game.save.hp;
  Game.step(.2);
  assert.equal(hp - Game.save.hp, 10);
  assert.equal(Game.P.vy, 1.5);
});
