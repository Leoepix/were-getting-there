/* Coordinates follow the source bake's local flat-earth projection. Physical
   dimensions (including vehicle widths and the track gauge) never go through it. */
'use strict';
const CityScale = (() => {
  const args = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const metric = typeof window !== 'undefined' && window.PHL_REBUILD || args.get('scale') === '1' && !args.has('bake');
  const legacy = .3, lat0 = 39.9524, lon0 = -75.1636;
  const east = 111320 * Math.cos(lat0 * Math.PI / 180), north = 110990;
  const units = metric ? 1 : legacy;
  const factor = units / legacy;
  const project = (lat, lon, scale = units) => [(lon-lon0)*east*scale, (lat0-lat)*north*scale];
  const inverse = (x,z,scale = units) => [lat0-z/(north*scale), lon0+x/(east*scale)];
  const fromLegacy = (x,z) => [x/legacy,z/legacy];
  // spots written down in the original map's own units
  const spot = q => { q.x*=factor; q.z*=factor; return q; };
  return Object.freeze({metric, legacy, units, factor, project, inverse, fromLegacy, spot,
    height:1.8288, eye:metric ? 1.71 : 1.62, mile:1609.344*units,
    km:1000*units, mph:3600/1609.344,
    save:metric ? 'wgt-rebuild' : 'wgt',
    dev:metric ? 'wgt-dev-rebuild' : 'wgt-dev'});
})();
/* Live.on: the original game runs in the 1:1 city (js/live.js). ?maponly leaves it out. */
var Live = {on: false, want: typeof window !== 'undefined' && !!window.PHL_REBUILD && !/[?&]maponly/.test(location.search),
  /* Streets here are three times as long, so people are out over a wider stretch of them (SPAN times as far) and there are MORE times as many. POOL is the most of each of the twelve looks. */
  SPAN: 1.6, MORE: 2.6, POOL: 110};
if (typeof module !== 'undefined') module.exports = CityScale;
