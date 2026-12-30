const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync(require.resolve('../../js/scale.js'), 'utf8');
const mode = search => vm.runInNewContext(src+'\nCityScale', {location:{search},URLSearchParams});
const metric = mode('?scale=1');
test('metric projection and legacy conversion agree with WGS84 distances',()=>{
  // Independent earth-centered WGS84 chord distances from City Hall.
  function xyz(lat,lon) {
    const a=lat*Math.PI/180,b=lon*Math.PI/180,e2=.00669437999014;
    const n=6378137/Math.sqrt(1-e2*Math.sin(a)**2);
    return [n*Math.cos(a)*Math.cos(b),n*Math.cos(a)*Math.sin(b),n*(1-e2)*Math.sin(a)];
  }
  const origin=xyz(39.9524,-75.1636);
  for(const point of [[39.9547,-75.1686],[39.91,-75.17],[40.12,-75.03],[39.84,-75.35],[40.2,-75.55]]) {
    const p=metric.project(...point);
    const chord=Math.hypot(...xyz(...point).map((x,i)=>x-origin[i]));
    assert.ok(Math.abs(Math.hypot(...p)/chord-1)<.005);
    const migrated=metric.fromLegacy(...mode('').project(...point));
    p.forEach((v,i)=>assert.ok(Math.abs(v-migrated[i])<1e-8));
    metric.inverse(...p).forEach((v,i)=>assert.ok(Math.abs(v-point[i])<1e-10));
  }
});
test('preview is opt-in and cannot affect a bake',()=>{
  assert.equal(metric.units,1);
  assert.equal(mode('').units,.3);
  assert.equal(mode('?scale=1&bake').units,.3);
  assert.notEqual(mode('').save,metric.save);
});
