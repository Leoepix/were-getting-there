'use strict';
const fs = require('node:fs'), vm = require('node:vm'), zlib = require('node:zlib');
const THREE = require('../../lib/three.min.js');
const src = name => fs.readFileSync(__dirname + '/../../js/' + name + '.js', 'utf8');

// Real meshes and driver on a flat road. No WebGL or browser needed.
// fine: with the close-up models of mesheshq.js. all: with the version 8.5 models too
async function setup(fine, all) {
  const ctx = vm.createContext({
    THREE, Image: class { set src(url) { this.onload(); } },
    unpack: b64 => b64 ? new Uint8Array(zlib.inflateRawSync(Buffer.from(b64, 'base64'))) : new Uint8Array(),
    MESHD85: { dir: {} }, SAVE0_EXTRA: {}, DEALERS: [], Cut: {}, initTraffic() {}, initPlaces() {},
    Inp: { k: new Set(), stick: { x: 0, y: 0 }, dx: 0, dy: 0 },
    Game: { svc: [], P: { pitch: 0, y: 0 }, save: { sens: 1, chase: true, items: {} }, sh: 0, wet: () => false, reguide() {} },
    W: { city: new THREE.Group(), cam: new THREE.PerspectiveCamera(), weather: 'clear' },
    UI: {}, Gfx: { blur() {} }, planTile() {}, layer0() {}, layer1() {}, layer2() {}, takeShare() {}, parkShare() {},
    SKIN:['#b7875a'], SHIRT:['#234159'], PANT:['#152355'], HAIR:['#201e19'],
    Snd: { tone() {}, play() {}, train() {}, nz() {} }, FX8: { emit() {} }, Motor: { crash() {} },
    Cars: { a: [] }, Hail: { a: [] }, Heat: { cops: [] }, Sta: { map: new Map() }, PLACES: [],
    PLAT: { w: 3.35 }, platEnds: st => st.hl, dim: l => l, terr: () => 0, inView: () => true, isWater: () => false,
    groundY: () => 0, roadAt: () => ({ d: 0, r: { w: 4 } }), collide() {}, collideLive() {}, solidAt() {}
  });
  if (fine) Object.assign(ctx, { window: ctx, location: { search: '?fine' }, document: { createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 9 }) : () => ({ addColorStop() {} }), set: (o, k, v) => (o[k] = v, true) }) }), head: { append(s) { run(src('mesheshq')); s.onload(); } } } });
  const run = s => vm.runInContext(s, ctx);
  for (const f of ['util', 'meshes', 'meshes6', 'meshesYard', ...(all ? ['meshes85'] : []), 'kit', 'builds']) run(src(f));
  run('signTex = () => new T3.Texture()');
  run(src('places').split('\n').find(line => line.startsWith('function carMesh(')));
  run(src('play').split('/* anything you park')[0].slice(src('play').indexOf('const VEH =')));
  run(src('cars').split('/* models that come and go')[0]);
  run(src('city').split('\n').filter(line=>/^const COL |^function (addCol|rmCol|pushBox|collide|solidAt)\(/.test(line)).join('\n'));
  run(src('city').slice(src('city').indexOf('function collideLive('),src('city').indexOf('/* ---------------- pedestrians:')));
  for (const f of ['rides6', 'drive-physics', 'm3', 'real-fleet', 'gravity', 'sandbox', 'coachwork', 'vehicle-realism', 'contact', 'impact']) run(src(f));
  await run('loadKit()');
  return run('({Game, Inp, Drive, MOTORS, CGEO, RealFleet, F80, disposeTree, V3, W, KIT, Phys, Folk, Hit, Impact, Coachwork, Contact, sb, addCol, rmCol, collide, collideLive, Sta, Cars, Hail, Wreck, whois, personParts, Build, FX8})');
}
module.exports = setup;

