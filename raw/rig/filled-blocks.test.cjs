// node --test raw/rig/filled-blocks.test.cjs
// Center City's added buildings, their roofs, the alleys and the lawns: what can be checked without a browser.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const { MID_DATA } = vm.runInNewContext(read('js/midblock-data.js') + '\n;({ MID_DATA })');
const N = 16, lots = [];
for (let i = 0; i < MID_DATA.rows.length; i += N) { const r = MID_DATA.rows.slice(i, i + N); lots.push({ x: r[0] / 100, z: r[1] / 100, w: r[2] / 100, d: r[3] / 100, ry: r[4] / 1000, h: r[5] / 100, st: r[6], col: r[7], fk: r[8] / 100, kind: r[9], fl: r[10], lit: r[11] / 100 }); }

/* util.js, midblock.js and rooftops.js with stand-ins for the world around them */
function world(more = '') {
  const box = vm.createContext({ console, location: { search: '' }, performance });
  box.self = box.globalThis = box;
  vm.runInContext(read('lib/three.min.js') + '\n' + read('js/util.js') + '\n' + read('js/midblock-data.js') + `
    var TILE = 128, CC = 16, SW = 2.3, KEEP = [], COL = new Map(), Tiles = new Map(), PHL = { fit: [{ o: [500, 200] }] };
    var tkey = (i, j) => i * 4096 + j, ckey = (i, j) => i * 65536 + j, hoodAt = () => ({ n: 'Rittenhouse' }), planned = [];
    var Fill = { plan(T) { planned.push(T); } }, planTile = (i, j) => { const T = { i, j, lots: [] }; Fill.plan(T); return T; }, layer1 = () => new T3.Group(), layer2 = () => new T3.Group(), tileDetail = () => {}, buildWorld = () => {};
    var Greeb = { roof: T => T }, Gfx = { L: {}, q: { gr: 1 } }, District = { near: () => null }, road = null, roadAt = (x, z) => road && road(x, z);
    ${read('js/midblock.js')}
    ${read('js/rooftops.js')}
    ${more}`, box);
  return code => vm.runInContext(code, box);
}

const corners = (o, grow = 0) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), a = o.w / 2 + grow, b = o.d / 2 + grow; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [o.x + c * u + s * v, o.z - s * u + c * v]); };
/* how far two turned boxes reach into each other; 0 or less when they don't touch */
function overlap(A, B) {
  let least = 1e9; const P = corners(A), Q = corners(B);
  for (const o of [A, B]) for (const [ax, az] of [[Math.cos(o.ry), -Math.sin(o.ry)], [Math.sin(o.ry), Math.cos(o.ry)]]) {
    const span = K => { const v = K.map(p => p[0] * ax + p[1] * az); return [Math.min(...v), Math.max(...v)]; }, a = span(P), b = span(Q);
    least = Math.min(least, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));
  }
  return least;
}

test('the list is whole: sizes, heights, styles and colors all make sense', () => {
  assert.equal(MID_DATA.rows.length % N, 0); assert.ok(lots.length > 2000, lots.length + ' buildings');
  assert.ok(MID_DATA.rows.every(Number.isFinite));
  for (const L of lots) {
    const at = `${L.x}, ${L.z}`;
    assert.ok(L.w >= .5 && L.w <= 45 && L.d >= .5 && L.d <= 45, 'size at ' + at);
    assert.ok(L.h >= 2.4 && L.h <= 60, 'height at ' + at); assert.ok(MID_DATA.colors[L.col], 'color at ' + at); assert.ok(L.kind >= 0 && L.kind <= 6 && L.st >= 0 && L.st <= 9 && L.fk > .5 && L.fk < 2 && L.lit >= 0 && L.lit <= 1, 'style at ' + at);
  }
  const h = lots.map(L => L.h).sort((a, b) => a - b); assert.ok(h[Math.floor(h.length * .9)] - h[Math.floor(h.length * .1)] > 6, 'the heights vary');
});

test('neighbors share a wall and no more: none stands in another by over two thirds of a unit', () => {
  const grid = new Map(), bad = []; lots.forEach((L, i) => { const k = Math.floor(L.x / 48) + ',' + Math.floor(L.z / 48); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  lots.forEach((L, i) => { const a = Math.floor(L.x / 48), b = Math.floor(L.z / 48); for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (const j of grid.get((a + p) + ',' + (b + q)) || []) if (j > i && overlap(L, lots[j]) > .66) bad.push([L.x, L.z, lots[j].x, lots[j].z, overlap(L, lots[j]).toFixed(2)].join(' ')); });
  assert.deepEqual(bad, []);
});

test('all of them are in Center City, and nothing outside it is claimed', () => {
  const run = world();
  assert.deepEqual(lots.filter(L => !run(`Mid.area(${L.x}, ${L.z})`)).map(L => [L.x, L.z]), []);
  for (const [name, x, z] of [['West Philadelphia', -900, -60], ['South Philadelphia', -20, 520], ['Northern Liberties', 420, -330], ['Camden', 1100, 60]]) assert.equal(run(`Mid.area(${x}, ${z})`), false, name);
});

test('the alleys are open from wall to wall', () => {
  assert.ok(MID_DATA.alleys.length >= 10);
  for (const [ax, az, bx, bz] of MID_DATA.alleys.map(a => a.map(v => v / 100))) {
    const l = Math.hypot(bx - ax, bz - az); assert.ok(l > 8 && l < 60);
    // a strip 1.6 wide down the middle
    const strip = { x: (ax + bx) / 2, z: (az + bz) / 2, w: 1.6, d: l - .4, ry: Math.atan2(bx - ax, bz - az) };
    assert.deepEqual(lots.filter(L => overlap(L, strip) > .02).map(L => [L.x, L.z]), [], 'alley at ' + ax + ', ' + az);
  }
});

test('strips too thin for a house get beds: no building stands in one, and each has gaps to walk through', () => {
  assert.ok(MID_DATA.beds.length > 10);
  for (const [ax, az, bx, bz, w] of MID_DATA.beds.map(b => b.map(v => v / 100))) {
    const l = Math.hypot(bx - ax, bz - az), strip = { x: (ax + bx) / 2, z: (az + bz) / 2, w: w - .2, d: l - .2, ry: Math.atan2(bx - ax, bz - az) }; assert.ok(w >= 1 && w < 3.6 && l >= 5.4, `${l} by ${w}`);
    assert.deepEqual(lots.filter(L => overlap(L, strip) > .1).map(L => [L.x, L.z]), [], 'bed at ' + ax + ', ' + az);
  }
  const src = read('js/alleys.js'), run = world(`var terr = () => 0, kindOf = () => 'pear', addCol = (x, z, w, d, ry, tag) => ({ x, z, w, d, ry, tag }), MUR = [];\n${src.slice(src.indexOf('const Alleys = {'), src.indexOf('{ const f = planTile;'))}`);
  const [beds, bush, tree] = run(`(() => { const B = [], b = [], t = []; for (let i = -6; i < 7; i++) for (let j = -4; j < 5; j++) { const T = { i, j, trees: [], bush: [], colO: [], col2: [] }; Alleys.sow(T); Alleys.curbs(T, new GB()); B.push(...T.col2); b.push(...T.bush); t.push(...T.trees); } return [B, b, t]; })()`);
  assert.ok(beds.length > 24 && tree.length > 6); for (const q of bush) assert.ok(beds.some(b => { const x = q[0] - b.x, z = q[1] - b.z, c = Math.cos(b.ry), s = Math.sin(b.ry); return Math.abs(x * c - z * s) < b.w + .01 && Math.abs(x * s + z * c) < b.d; }), 'a bush outside its bed');
  beds.forEach((a, i) => beds.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, a.z - b.z) < 9) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) - a.d - b.d > 1, 'room to pass between two beds'); }));
});

test('each building joins its own tile once, and a landmark built later pushes it out', () => {
  const run = world(), [n, twice] = run(`(() => { const seen = new Set(); let n = 0, twice = 0; for (let i = -6; i < 7; i++) for (let j = -4; j < 5; j++) for (const L of planTile(i, j).lots) { const k = L.x + ',' + L.z; if (seen.has(k)) twice++; seen.add(k); n++; } return [n, twice]; })()`);
  assert.equal(n, lots.length); assert.equal(twice, 0);
  const L = lots[900], i = Math.floor(L.x / 128), j = Math.floor(L.z / 128);
  const again = world(`KEEP.push({ x: ${L.x}, z: ${L.z}, w: 1, d: 1, c: 1, s: 0 });`);
  assert.equal(again(`planTile(${i}, ${j}).lots.filter(L => L.x === ${L.x} && L.z === ${L.z}).length`), 0);
});

test('a save from before these buildings steps out to the pavement, anyone else stays where they are', () => {
  const run = world(`
    const T = planTile(-1, 0), here = T.lots.find(L => L.mid && L.w > 4); Tiles.set(tkey(-1, 0), T);
    for (const L of T.lots) { const o = { x: L.x, z: L.z, w: L.w / 2, d: L.d / 2, c: Math.cos(L.ry), s: Math.sin(L.ry), y0: -1e9, y1: 1e9, tag: 'lot' }; const a = Math.floor(L.x / CC), b = Math.floor(L.z / CC); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) { const k = ckey(i, j); if (!COL.has(k)) COL.set(k, []); COL.get(k).push(o); } }
    /* one street, twelve units east of the building */ road = (x, z) => { const d = Math.abs(x - (here.x + 25)); return d < 12 ? { r: { w: 5 }, d } : null; };
    var inside = { x: here.x, z: here.z }, street = { x: here.x + 25, z: here.z }, far = { x: 900, z: 900 }; Mid.out(inside); Mid.out(street); Mid.out(far); var home = here;`);
  const { inside, street, far, home } = run('({ inside, street, far, home })');
  assert.ok(Math.abs(inside.x - (home.x + 25)) < 7.4, 'on the pavement or the street'); assert.deepEqual([street.x, street.z, far.x, far.z], [home.x + 25, home.z, 900, 900]);
});

test('roof equipment stays on its roof, keeps apart and is the same for everyone', () => {
  const a = world(), b = world(), src = `(() => { const out = []; for (let i = -5; i < 6; i++) for (let j = -2; j < 4; j++) for (const L of planTile(i, j).lots) out.push({ w: L.w, d: L.d, k: L.k, g: Roofs.gear(L) }); return JSON.stringify(out); })()`, one = a(src);
  assert.equal(one, b(src)); const all = JSON.parse(one), seen = new Set(); let n = 0;
  for (const L of all) for (const [k, u, v] of L.g) { n++; seen.add(k); assert.ok(Math.abs(u) < L.w / 2 && Math.abs(v) < L.d / 2, `${k} at ${u}, ${v} on ${L.w} by ${L.d}`); }
  for (const k of ['ac', 'rtu', 'dish', 'dishL', 'vent', 'sky', 'hut', 'tank', 'solar', 'deck']) assert.ok(seen.has(k), k + ' is used');
  assert.ok(all.filter(L => L.g.length).length > all.length * .6, 'most roofs carry something'); assert.ok(n > 4000);
});

test('every model has shapes, and its far version is no heavier than its near one', () => {
  const sizes = world()(`Roofs.build(); Object.entries(Roofs.kit).map(([k, [near, far]]) => [k, near.p.length, far.p.length])`);
  assert.ok(sizes.length > 24); for (const [k, near, far] of sizes) { assert.ok(near > 0 && far > 0, k); assert.ok(far <= near, `${k}: ${near} near, ${far} far`); }
});

test('the flat roofs, blank walls and rear walls of the wall shader agree between world.js and gfx8.js', () => {
  const w = read('js/world.js'), g = read('js/gfx8.js');
  assert.equal(w.split('vec3 roof9(').length, 2); assert.ok(g.includes('roof9(vSt,vBase,vec2(0.))'), 'the far roof');
  assert.ok(w.includes('bool rear=st.w>1.5;') && g.includes('st.w<1.5)return step(uv.y,2.45)'), 'no shop window in a rear wall, in the color or in its depth'); assert.ok(read('js/city.js').includes('2 * (L.blank9 || 0)'));
});

test('grass is sown into the ground and into modelled lawns, and three.js still has the places it goes', () => {
  const src = read('js/lawns.js'), gfx = read('js/gfx8.js'), at = gfx.indexOf('\nconst Gfx = {'), end = gfx.indexOf('\n};', at) + 3;
  const box = vm.createContext({ console, Math, TAU: Math.PI * 2, W: { sunL: { shadow: { radius: 1 } } }, U: { sun: {}, sky: {}, time: {}, wet: {} }, clamp: (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth: () => 0, lerp: (a, b, t) => a + (b - a) * t, hash2: () => .5, TX0: -7168, location: { search: '' } });
  box.self = box.globalThis = box; vm.runInContext(read('lib/three.min.js') + '\nvar T3 = THREE;', box);
  const lawn = src.slice(src.indexOf('const Lawn = '), src.indexOf('{ const f = buildUrban;')); assert.ok(lawn.length > 1000);
  const out = vm.runInContext(gfx.slice(0, end) + '\n' + lawn + `
    const m = new T3.MeshStandardMaterial(); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'float ao8;\\nvoid main() {'); }; Lawn.sow(m, '1.', 'vW', 150);
    const s = { uniforms: {}, vertexShader: T3.ShaderLib.standard.vertexShader, fragmentShader: T3.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s, null);
    ({ f: s.fragmentShader, u: Object.keys(s.uniforms), key: m.customProgramCacheKey() })`, box);
  assert.equal(out.f.split('lawn9(').length, 3, 'defined once, used once'); assert.ok(out.f.indexOf('void lawn9(') < out.f.indexOf('vec3 c9=diffuseColor.rgb')); for (const k of ['uGrA', 'uGrB', 'uGrN', 'uGrK']) assert.ok(out.u.includes(k), k);
  assert.equal(out.f.split('{').length, out.f.split('}').length); assert.match(out.key, /lawn$/);
  for (const f of ['grass-a', 'grass-b', 'grass-n']) { const b = fs.readFileSync(path.join(root, 'img', f + '.jpg')); assert.equal(b.readUInt16BE(0), 0xffd8, f); assert.ok(b.length < 600000, f + ' is ' + b.length); }
});

test('the new scripts load in an order that works, and every wrapper of planTile passes the bake flag on', () => {
  const html = read('index.html'), at = f => { const i = html.indexOf(`src="js/${f}.js"`); assert.ok(i > 0, f); return i; }, order = ['city', 'infill', 'midblock-data', 'midblock', 'gfx8', 'rooftops', 'alleys', 'lawns', 'ui', 'sandbox', 'clear9'];
  for (let i = 1; i < order.length; i++) assert.ok(at(order[i - 1]) < at(order[i]), order[i - 1] + ' before ' + order[i]);
  for (const f of ['rooftops', 'alleys', 'lawns']) { const s = read(`js/${f}.js`); assert.equal((s.match(/planTile = Object\.defineProperty\(/g) || []).length, (s.match(/'raw', \{ get: \(\) => f\.raw/g) || []).length, f); assert.ok(s.includes('!planTile.raw'), f); }
});
