// node --test raw/rig/drive-suspension.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const THREE = require('../../lib/three.min.js');
const src = fs.readFileSync(__dirname + '/../../js/drive-physics.js', 'utf8');
const V3 = (...args) => new THREE.Vector3(...args);

// Four contact patches on a programmable road. Use the full driver update,
// including collision sweeps, camera, effects and the real Three transforms.
function setup(speed = 0, groundY = () => 0) {
  const v = {
    mot: 'bmw_m3_f80', K: { max: 36, brk: 25, turn: 1.72, r: 1.03, eye: 1.14 },
    m: new THREE.Group(), c: new THREE.Group(), h: 0, v: speed, t: 0, L: 2.34, hp: 100
  };
  v.m.userData.pipes = [[-.45, .21, 2.42], [.45, .21, 2.42]];
  const wheels = v.m.userData.roadWheels = [[-.8,-1.4],[.8,-1.4],[-.8,1.4],[.8,1.4]].map(([x,z]) => {
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.set(x, .345, z);
    pivot.add(spin); v.m.add(pivot);
    return { pivot, spin, front: z < 0 };
  });
  const Game = { veh: v, P: { x: 0, z: 0, pitch: 0, y: 0 }, save: { sens: 1, chase: true, mblur: 1, items: {} }, sh: 0, wet: () => false, shake() {}, hurt() {} };
  const W = { weather: 'clear', cam: new THREE.PerspectiveCamera(70) };
  const Inp = { k: new Set(), dx: 0, dy: 0, stick: { x: 0, y: 0 } };
  const sounds = [], fx = [], mb = { value: 0 };
  const Snd = { nz: (...a) => sounds.push(a), tone: (...a) => sounds.push(a), train() {}, play() {} };
  const Gfx = { blur() { mb.value = Game.save.mblur; } };
  const drive = vm.runInNewContext(src + '\nRoadDrive', {
    Game, W, Inp, V3, Snd, Gfx, Post: { fin: { uniforms: { mb } } }, UI: { open: null },
    FX8: { emit(n, p, o) { fx.push({ p: p.clone(), ...o }); } },
    groundY, roadAt: () => ({ d: 0, r: { w: 4 } }), rnd: (a,b) => (a+b)/2,
    collide() {}, collideLive() {}, solidAt() {}, Motor: { crash() {} }
  });
  function run(n, keys = []) {
    Inp.k = new Set(keys);
    for (let i = 0; i < n; i++) drive.update(v, 1/60);
    return v.rd;
  }
  return { drive, v, wheels, Game, W, run, Gfx, mb, sounds, fx };
}

test('a bump at one corner lifts that hub and the chassis settles without changing road height', () => {
  let bump = .095;
  const { wheels, run, Game } = setup(0, (x,z) => x < -.4 && z < -.7 ? bump : 0);
  const s = run(50);
  assert.ok(s.roll < 0 && s.pitch > 0 && s.heave > 0);
  assert.equal(Game.P.y, 0);
  for (const [i,w] of wheels.entries()) {
    const centre = w.spin.getWorldPosition(V3());
    assert.ok(Math.abs(centre.y - .345 - (i === 0 ? bump : 0)) < 1e-5);
  }
  bump = 0;
  run(60);
  assert.ok(Math.abs(s.roll) + Math.abs(s.pitch) + Math.abs(s.heave) < .001);
});

test('acceleration and braking transfer weight in opposite directions without inventing a slope', () => {
  const { run } = setup(8);
  const s = run(30, ['w']);
  assert.ok(s.frontLoad < s.chassis.front && s.pitch > 0 && s.forward > 8);
  run(16, ['s']);
  assert.ok(s.frontLoad > s.chassis.front && s.pitch < 0 && s.forward > 0);
  assert.equal(s.grade, 0);
});

test('heavier cars with the same engine and brakes gain and lose speed and turn more slowly', () => {
  const { drive } = setup();
  const p = { ...drive.config({}), torque: 160, brk: 13 };
  function pair(input, speed) {
    return [1300, 2400].map(mass => {
      const s = drive.state({ ...p, mass }, 0, speed);
      for (let i = 0; i < 30; i++) drive.step(s, { gas: 0, brake: 0, steer: 0, ...input }, 1, 0, 1/120);
      return s;
    });
  }
  let [light, heavy] = pair({ gas: 1 }, 6);
  assert.ok(light.forward > heavy.forward);
  [light, heavy] = pair({ brake: 1 }, 16);
  assert.ok(light.forward < heavy.forward);
  [light, heavy] = pair({ steer: 1 }, 16);
  assert.ok(light.h > heavy.h && heavy.h > 0);
});

test('dry cornering holds the line and rolls outward, rear lock still allows deliberate slides', () => {
  const car = setup(18), s = car.run(60, ['a']);
  assert.ok(s.h > .3 && s.slip < .08 && s.roll < -.01);
  const drift = setup(18).run(60, ['a', ' ']);
  assert.ok(drift.slip > .25 && drift.h > s.h && drift.lockRear);
  car.run(60);
  assert.ok(Math.abs(s.roll) < .005 && Math.abs(s.steerAngle) < .005);
});

test('boost adds thrust, flame at both pipes, FOV, optional blur and bounded sound envelopes', () => {
  const car = setup(14), plain = setup(14);
  const s = car.run(30, ['w', 'shift']);
  plain.run(30, ['w']);
  assert.ok(car.v.boosting && car.v.v > plain.v.v + 3);
  assert.ok(car.W.cam.fov > plain.W.cam.fov + 4 && s.boostFX > .95);
  const cores = car.fx.filter(o => o.c === '#fff7c5');
  assert.equal(cores.length, 60);
  assert.ok(cores[0].p.x < 0 && cores[1].p.x > 0);
  assert.ok(car.fx.some(o => o.c === '#386bff' && o.p.z > cores[0].p.z));
  assert.ok(car.sounds.length >= 3 && car.sounds.length < 12);
  car.Gfx.blur();
  assert.ok(car.mb.value > 1.5);
  car.Game.save.mblur = 0;
  car.Gfx.blur();
  assert.equal(car.mb.value, 0);
  const fuel = car.v.nos;
  car.run(60);
  assert.ok(!car.v.boosting && s.boostFX < .01 && car.v.nos > fuel);
  assert.equal(car.fx.filter(o => o.c === '#fff7c5').length, cores.length);
});

test('boost requires forward throttle and contact, and must recharge after running dry', () => {
  const car = setup(8);
  car.run(1, ['shift']);
  car.run(1, ['w', 's', 'shift']);
  assert.equal(car.v.nos, 1);
  car.v.rd.y = 3;
  car.v.rd.grounded = false;
  car.run(10, ['w', 'x']);
  assert.ok(!car.v.boosting && car.v.nos === 1);
  assert.ok(car.wheels.every(w => w.spin.position.y < -.08));
  car.run(60);
  assert.ok(car.v.rd.grounded);
  car.run(255, ['w', 'x']);
  assert.ok(car.v.nosOut && !car.v.boosting && car.v.nos < .25);
  car.run(150);
  car.run(1, ['w', 'x']);
  assert.ok(car.v.boosting && !car.v.nosOut);
});
