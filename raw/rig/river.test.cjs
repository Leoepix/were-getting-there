'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const THREE = require('../../lib/three.min.js');
const load = id => fs.readFileSync(path.join(__dirname, '../../js/' + id + '.js'), 'utf8');

function setup() {
  const noop = () => {};
  const ctx = vm.createContext({
    THREE, Game: { save: {} }, Snd: { nz: noop, play: noop, tone: noop },
    groundY: () => 0, updateShadow: noop, streamNear: noop, streamWorld: noop,
    Phys: { g: 13 }, Inp: {}, W: { group: new THREE.Group(), cam: new THREE.PerspectiveCamera() },
    RiverQuest: { resolve(win) { ctx.result = win; } }
  });
  for (const id of ['util', 'flight', 'river-models', 'river-cloud', 'river-skyline', 'river-finale', 'river-battle', 'river-hud']) vm.runInContext(load(id), ctx);
  return vm.runInContext('({ Flight, RiverBattle, RiverHUD, RiverCloud, RiverFinale })', ctx);
}

test('the flight controller banks, turns, climbs, boosts and levels at different frame rates', () => {
  const { Flight } = setup();
  const fly = hz => {
    const p = Flight.create(0, 30, 0);
    const a = Flight.axes(k => ['d', 'arrowup', 'shift', 'w'].includes(k));
    for (let i = 0; i < hz; i++) Flight.step(p, a, 1 / hz);
    assert.ok(p.x > 5 && p.y > 44 && p.z < -15 && p.bank > 0 && p.speed > 50);
    for (let i = 0; i < 2 * hz; i++) Flight.step(p, {}, 1 / hz);
    assert.ok(Math.abs(p.bank) < .01 && Math.abs(p.pitch) < .01);
    return p;
  };
  const a = fly(20), b = fly(60);
  assert.ok(Math.abs(a.y - b.y) < 2 && Math.abs(a.yaw - b.yaw) < .05);
});

test('the stick has a dead zone and consistent diagonal authority, and braking cuts boost', () => {
  const { Flight } = setup();
  const center = Flight.stick(.04, .04), diagonal = Flight.stick(1,-1);
  assert.ok(!center.pitch && !center.bank);
  assert.ok(Math.abs(Math.hypot(diagonal.bank, diagonal.pitch)-1) < 1e-6);
  assert.ok(diagonal.pitch > 0 && diagonal.bank > 0);
  const p = Flight.create(0, 50, 0);
  Flight.step(p, {boost:true}, 1.5);
  assert.ok(p.burner > .9 && p.speed > p.spec.cruise);
  Flight.step(p, {boost:true, brake:true}, 1);
  assert.ok(p.burner < .01 && p.speed < p.spec.idle);
});

function battle() {
  const { RiverBattle: B, RiverHUD: hud } = setup();
  const S = { g: new THREE.Group(), t: 0, score: 0 };
  B.init(S);
  const advance = (n, keys = [], tap = '') => {
    for (let j = 0; j < n && !S.over; j++) {
      S.t += .05;
      B.tick(S, .05, { key: k => keys.includes(k), tap: k => j === 0 && k === tap });
    }
  };
  advance(100);
  assert.equal(S.wave, 0);
  for (let i = 0; i < 3; i++) advance(30, [], 'e');
  advance(32);
  assert.ok(S.escorts.every(u => u.root.visible) && S.jet.root.visible && S.shore.root.visible);
  assert.equal(S.wave, 1);
  return { S, B, hud, advance };
}

test('ship limits, battery recoil, multi-touch and automatic return to the river', () => {
  const { S, advance, hud } = battle();
  advance(120, ['w', 'a']);
  assert.ok(S.ship.root.position.z >= 30 && S.ship.root.position.x >= -10);
  advance(1, [' '], '2');
  assert.ok(S.rounds.some(r => r.battery && !r.guided));
  assert.ok(S.shore.guns[0].gun.position.z > -.8);
  S.controls = [{ key: '3', x: 0, y: 0, w: 10, h: 10 }, { key: 'w', x: 15, y: 0, w: 10, h: 10 }];
  hud.touch(S, 44, 5, 5, 1); advance(1);
  hud.touch(S, 77, 17, 5, 1); hud.touch(S, 44, 0, 0, 0);
  assert.ok(S.buttons.has('w') && S.seat === 2);
  S.pilot.x = 187; S.pilot.yaw = -Math.PI / 2;
  advance(1); assert.equal(S.returning, true);
  advance(86); assert.equal(S.returning, false);
});

test('seat changes keep the jet airborne and manual input overrides initial assistance', () => {
  const { S, advance } = battle();
  const jet = S.jet.root.position;
  for (const seat of ['3','2','3']) {
    const before = jet.clone();
    advance(1, [], seat);
    assert.ok(before.distanceTo(jet) < 3);
    assert.equal(S.following, seat === '3');
  }
  advance(5, ['a','arrowup'], 'v');
  assert.ok(S.cockpit && !S.following && S.pilot.bank < 0 && S.pilot.pitch > 0);
  advance(1, ['c']);
  assert.ok(S.following);
});

test('pursuit extends through a close pass and lines up the next attack', () => {
  const { S, advance } = battle();
  const p = S.target.root.position;
  Object.assign(S.pilot, { x:p.x, y:20, z:p.z+17, yaw:0 });
  advance(2, ['c'], '3');
  assert.equal(S.pass, S.target);
  let linedUp = false;
  for (let i=0; i<145 && !linedUp; i++) {
    advance(1, ['c']);
    linedUp = !S.pass && S.following && S.ready;
  }
  assert.ok(linedUp);
});

test('a buffered missile waits for lock and the one repair cannot be reused', () => {
  const { S, advance } = battle();
  advance(1, [], '2');
  advance(1, [], 'r');
  assert.ok(S.acquisition < 1 && S.shore.reload <= 0);
  advance(8);
  assert.ok(S.shore.reload > 0 && S.rounds.some(r => r.guided && r.player));
  S.ship.hp = 40;
  advance(1, [], 'g');
  assert.equal(S.ship.hp, 72);
  advance(1, [], 'g');
  assert.equal(S.ship.hp, 72);
});

test('uncountered salvos can sink the flagship even with both escorts', () => {
  const { S, advance } = battle();
  advance(2400);
  assert.equal(S.win, false);
  assert.equal(S.ship.hp, 0);
});

test('guns and guided missiles clear all three waves with timed decoys', () => {
  const { S, B, advance } = battle();
  let diverted = false;
  for (let i = 0; i < 2600 && !S.over; i++) {
    advance(1, [' ', 'r'], B.incoming(S) ? 'f' : '');
    diverted ||= S.rounds.some(r => r.spoof);
  }
  assert.equal(S.win, true);
  assert.equal(S.wave, 3);
  assert.ok(diverted && S.ship.hp > 0);
  assert.ok(S.intercepts > 0 && S.diverted > 0);
  assert.equal(S.score, 10);
});

test('an uninterrupted flagship countdown launches a heavy missile', () => {
  const { S, B, advance } = battle();
  for (let i=0; i<1800 && S.wave<3; i++) advance(1, [' ', 'r'], B.incoming(S) ? 'f' : '');
  assert.ok(S.boss.armor > 0 && S.boss.charge > 4);
  advance(92);
  assert.equal(S.intercepts, 0);
  assert.ok(S.rounds.some(r => r.foe && r.guided && r.damage === 30));
});

test('a pilot can finish all three waves without changing back to the ship', () => {
  const { S, B, advance } = battle();
  for (let i=0; i<2200 && !S.over; i++) {
    const defensive = B.incoming(S) && S.shield <= 0 ? 'f' : S.ship.hp < 60 && S.repair ? 'g' : '';
    advance(1, ['c',' ','r'], i ? defensive : '3');
  }
  assert.equal(S.seat, 2);
  assert.ok(S.win && S.ship.hp > 0);
});

test('both endings hold long enough for the cloud cap to rise above the skyline', () => {
  const { RiverCloud, RiverFinale } = setup();
  for (const win of [true,false]) {
    const cloud = RiverCloud.make(new THREE.Group(),new THREE.Vector3(),win ? 1.34 : 1.16);
    const smoke = cloud.root.children.find(c => c.isInstancedMesh);
    cloud.update(-.1);
    assert.ok(!cloud.root.visible);
    cloud.update(.35);
    smoke.computeBoundingBox();
    const initial = smoke.boundingBox.max.y;
    const end = win ? RiverFinale.duration(true)-.7 : RiverFinale.duration(false)-3;
    cloud.update(end - (win ? 10.84 : 4.6));
    smoke.computeBoundingBox();
    assert.ok(cloud.root.visible && smoke.boundingBox.max.y > initial*2);
    assert.ok(smoke.boundingBox.max.y*cloud.root.scale.y > 240);
    let released = false;
    smoke.material.uniforms.noise3.value.addEventListener('dispose', () => { released = true; });
    cloud.release();
    assert.ok(released);
  }
});
