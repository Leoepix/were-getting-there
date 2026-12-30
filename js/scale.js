/* Coordinates follow the source bake's local flat-earth projection. Physical
   dimensions (including vehicle widths and the track gauge) never go through it. */
'use strict';
const CityScale = (() => {
  const args = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const metric = !args.has('bake');
  const legacy = .3, lat0 = 39.9524, lon0 = -75.1636;
  const east = 111320 * Math.cos(lat0 * Math.PI / 180), north = 110990;
  const units = metric ? .5 : legacy;
  const factor = units / legacy;
  const project = (lat, lon, scale = units) => [(lon-lon0)*east*scale, (lat0-lat)*north*scale];
  const inverse = (x,z,scale = units) => [lat0-z/(north*scale), lon0+x/(east*scale)];
  const fromLegacy = (x,z) => [x*factor,z*factor];
  function migrate(s) {
    if (!metric || s.cityUnits === units) return;
    const ratio = units / (s.cityUnits || legacy);
    function move(p, i=0) {
      if (Array.isArray(p) && Number.isFinite(p[i]) && Number.isFinite(p[i+1])) {
        p[i]*=ratio; p[i+1]*=ratio;
      } else if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) {
        p.x*=ratio; p.z*=ratio;
      }
    }
    move(s.pos); move(s.wp);
    for (const line of s.plus?.r || []) for (const p of line.p || []) move(p);
    for (const p of s.sb?.put || []) move(p,1);
    if (Number.isFinite(s.stats?.dist)) s.stats.dist*=ratio;
    s.cityUnits=units;
  }
  return Object.freeze({migrate,metric, legacy, units, factor, project, inverse, fromLegacy,
    height:1.8288, eye:metric ? 1.71 : 1.62, mile:1609.344*units,
    km:1000*units, mph:3600/1609.344,
    save:'wgt',
    dev:'wgt-dev'});
})();
if (typeof module !== 'undefined') module.exports = CityScale;
