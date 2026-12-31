'use strict';
/* the express trains of the 1:1 city (js/express-city.js) against the timetable they were made for */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), z = require('node:zlib');
const root = path.join(__dirname, '../..'), at = f => path.join(root, f), R = require(at('js/rail-plan.js')), json = f => JSON.parse(fs.readFileSync(at(f), 'utf8')), read = f => JSON.parse(z.inflateRawSync(fs.readFileSync(at(f))));
const D = read('map/rails.bin'); require(at('js/station-fix.js')).apply(D, json('map/station-fix.json')); require(at('js/suburb-rail.js')).join(D, read('map/suburb/rails.bin'));
const PH = { ...json('map/phases.json'), ...json('map/suburb/rail-phases.json') }, CITY = new Function(fs.readFileSync(at('js/express-city.js'), 'utf8') + ';return EXPRESS_CITY')();
const each = f => { for (const id in CITY) for (const way in CITY[id]) { const sv = D.services.find(s => s.id === id), [phase, ...pads] = PH[id], q = R.plan(sv, pads); q.trains = Math.round(q.cycle / q.head); q.step = q.cycle / q.trains; q.phase = phase; f(q, R.express(q, sv, pads, CITY[id][way]), CITY[id][way], id + ' ' + way); } };
test('an express takes as long as a local over the whole round trip and is on time downtown', () => each((q, x, skip, n) => {
  assert.ok(Math.abs(x.cycle - q.cycle) < .5, n); for (const r of [0, 1]) for (const name of [/Suburban/, /30th/]) { const a = q.stops.find(s => s.run === r && name.test(s.name)), b = x.stops.find(s => s.run === r && name.test(s.name)); assert.ok(Math.abs(a.t - b.t - x.shift) < 1, n + ' ' + a.name); }
}));
test('it goes through the stops it leaves out at speed and waits at all others', () => each((q, x, skip, n) => {
  assert.equal(x.stops.length, q.stops.length); assert.ok(x.stops.filter(s => s.pass).length === skip[0].length + skip[1].length && x.stops.some(s => s.pass), n);
  for (const s of x.stops) { const o = R.state(x, s.t + .5); if (s.pass) { assert.equal(o.stop, null, n + ' ' + s.name); assert.ok(o.v > 6, n + ' ' + s.name + ' at ' + o.v); } else { assert.equal(o.stop.name, s.name, n); assert.equal(o.v, 0); } }
}));
test('a line without expresses runs as it did', () => { const sv = D.services.find(s => s.id === 'CYN'), q = R.plan(sv); q.phase = 5; q.step = 100; assert.equal(R.of(q, 1), q); assert.equal(R.left(q, 2), 205); });
