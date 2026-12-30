// node --test raw/rig/surface-look.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');

// The start of gfx8.js, up to the end of Gfx, with the real three.js and no GPU.
function load() {
  const src = read('js/gfx8.js'), at = src.indexOf('\nconst Gfx = {'), end = src.indexOf('\n};', at) + 3;
  const box = vm.createContext({ console, Math, TAU: Math.PI * 2, W: { sunL: { shadow: { radius: 1 } } },
    U: { sun: {}, sky: {}, time: {} }, clamp: (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    smooth: (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, RNG: class { constructor(s) { this.s = s; } f() { this.s = (this.s * 1664525 + 1013904223) >>> 0; return this.s / 2 ** 32; } } });
  box.self = box.globalThis = box;
  vm.runInContext(read('lib/three.min.js') + '\nvar T3 = THREE;', box);
  vm.runInContext(src.slice(0, end) + '\nvar out = { Gfx, chunk: T3.ShaderChunk.shadowmap_pars_fragment };', box);
  return { ...box.out, W: box.W };
}
const { Gfx, chunk, W } = load();

test('soft shadows are added to three.js once, and the preprocessor blocks still balance', () => {
  assert.equal(chunk.split('float d8soft(').length, 2);
  assert.equal(chunk.split('shadow=d8soft(').length, 2);
  assert.equal((chunk.match(/#if/g) || []).length, (chunk.match(/#endif/g) || []).length);
  assert.equal(chunk.split('{').length, chunk.split('}').length);
});

test('only the better settings ask for soft shadows and grain', () => {
  const got = {};
  for (const k in Gfx.L) { Gfx.q = Gfx.L[k]; Gfx.soft(); got[k] = [Gfx.u.uNz8.value, W.sunL.shadow.radius]; }
  assert.deepEqual(got, { lite: [0, 1], phone: [1, 1], low: [0, 1], med: [1, 2], high: [2, 2], ultra: [2, 3] });
});

test('the grain layer tiles, varies and stays centred', () => {
  Gfx.bake();
  const N = Gfx.N, d = Gfx.u.uDet.value.image.data, l = Gfx.layers.indexOf('grain'), at = (x, y, c) => d[(l * N * N + y * N + x) * 4 + c];
  for (const c of [2, 3]) {
    let sum = 0, min = 255, max = 0, seam = 0, step = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = at(x, y, c); sum += v; min = Math.min(min, v); max = Math.max(max, v); }
    for (let y = 0; y < N; y++) { seam += Math.abs(at(0, y, c) - at(N - 1, y, c)); step += Math.abs(at(100, y, c) - at(99, y, c)); }
    assert.ok(Math.abs(sum / N / N - 128) < 14, 'mean ' + sum / N / N); assert.ok(max - min > 90); assert.ok(seam < step * 2 + N);
  }
});
