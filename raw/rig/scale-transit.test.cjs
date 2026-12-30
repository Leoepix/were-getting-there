const test = require('node:test');
const assert = require('node:assert/strict');
const {compare} = require('./scale-transit.cjs');
const base = require('./scale-transit.json');

test('pre-conversion network inventory includes street and rail services', () => {
  assert.equal(base.length,170);
  assert.equal(new Set(base.map(l=>l.id)).size,170);
  assert.equal(base.filter(l=>['bus','tless'].includes(l.kind)).length,142);
  const visits=base.flatMap(l=>l.visits);
  assert.equal(visits.length,4611);
  assert.equal(visits.filter(s=>s[4]).length,4311);
  assert.equal(visits.reduce((n,s)=>n+s[6].length,0),630);
});

test('metric migration preserves stop order, transfers and positions', () => {
  const metric = structuredClone(base);
  for(const line of metric) {
    line.length/=.3;
    for(const visit of line.visits) for(const k of [1,2,3]) visit[k]/=.3;
  }
  compare(base,metric,1/.3);
  assert.throws(()=>compare(base,base,1/.3),/length/);
  const visit=metric.flatMap(l=>l.visits).find(s=>s[6].length);
  visit[6].pop();
  assert.throws(()=>compare(base,metric,1/.3),/metadata/);
  metric[0].visits.shift();
  assert.throws(()=>compare(base,metric,1/.3),/stops/);
});
