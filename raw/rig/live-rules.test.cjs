/* The 1:1 map's rules in the full game (js/live-rules.js), checked on the files themselves. node --test raw/rig/live-rules.test.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const scripts = page => [...read(page).matchAll(/<script[^>]*src="(js\/[^"?]+)/g)].map(m => m[1]);
const table = (file, name) => { const s = read(file), i = s.indexOf(name + '={'), j = s.indexOf('}', i); assert.ok(i >= 0, file + ' has ' + name); return Function('return ' + s.slice(i + name.length + 1, j + 1))(); };

test('no two files of a page declare the same name', () => {
  for (const page of ['index.html', 'classic.html']) {
    const seen = {}, twice = [];
    for (const f of new Set(scripts(page))) for (const m of read(f).matchAll(/^(?:const|let|class) ([A-Za-z_$][\w$]*)/gm)) { if (seen[m[1]] && seen[m[1]] !== f) twice.push(`${m[1]}: ${seen[m[1]]}, ${f}`); seen[m[1]] = f; }
    assert.deepStrictEqual(twice, [], page);
  }
});
test('every boss has a level, health and, on the street, a place', () => {
  const L = table('js/bosses.js', 'LEVEL'), H = table('js/bosses.js', 'HP'), A = table('js/bosses.js', 'AT');
  assert.strictEqual(Object.keys(L).length, 11); assert.deepStrictEqual(Object.keys(H).sort(), Object.keys(L).sort());
  for (const id of ['expired', 'pete', 'rotary', 'detour', 'toll', 'rush']) assert.ok(A[id] && L[id] > 0, id);
});
test('every friend pays XP', () => {
  const X = table('js/friend-kit.js', 'const XP'), ids = [...read('js/friends.js').matchAll(/^  (\w+): \{ name: /gm)].map(m => m[1]);
  assert.ok(ids.length > 5); for (const id of ids) assert.ok(X[id] > 0, id);
});
test('every race has a measured track', () => {
  const s = read('js/cars.js'), ids = [...s.slice(s.indexOf('const RACES = ['), s.indexOf('];', s.indexOf('const RACES = ['))).matchAll(/id: '(\w+)'/g)].map(m => m[1]), t = read('js/city-jobs.js');
  assert.ok(ids.length >= 5); for (const id of ids) assert.match(t, new RegExp(`\\b${id}:\\{len:\\d+`), id);
});
test('the 1:1 build\'s own engine stays out of the full game', () => {
  assert.match(read('js/friend-kit.js'), /const own=Live\.want\?/); assert.match(read('js/mini-host.js'), /if\(!Live\.want\)listen\(\)/);
  assert.match(read('js/story-film.js'), /if\(!Live\.want\)Learn\.skip/); assert.match(read('js/dungeon8.js'), /!Live\.want \? 0 : 60000/);
});
