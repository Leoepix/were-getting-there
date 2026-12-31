/* live-places.js: the original game's own places in the 1:1 city.
   Where the city has a building, a shop, bar, bank or home moves into it: the building stays as the city draws it, with the place's name on its sign,
   and the old model becomes the room behind the door. Open places (yards, courts, car lots) stand on free ground. Where every place went was worked out by
   raw/live/places.js and is in js/live-spots.js. This part loads before the places are set down; the rest is in js/live-rooms.js. */
'use strict';
const LivePlaces = {
  log: [], on: Live.want && typeof LIVE_SPOTS !== 'undefined' && !/nospots/.test(location.search),
  key: (x, z, w, d) => [x, z, w, d].map(n => Math.round(n * 10) / 10).join(),
  /* the same spot with its street, as siteOnRoad gives it */
  at(k, q) {
    const S = this.on && LIVE_SPOTS.at[k]; if (!S) return null; const [x, z, ry] = S, r = roadAt(x, z, 60);
    return { ...q, x, z, ry, ...(r ? { r: r.r.i, s: r.s, sd: r.sd } : {}), cost: 0, baked: S };
  },
  /* the baked spot a place was put down on */
  of: P => P.baked || null
};
if (Live.want) {
  const me = LivePlaces, who = () => (new Error().stack.split('\n').slice(3).map(l => (l.match(/([\w-]+)\.js/) || [])[1]).find(f => f && f !== 'live-places') || '');
  const note = (k, q, w, d, x, z) => { if (/logspots/.test(location.search) && q) me.log.push({ k, x: q.x, z: q.z, ry: q.ry, w, d, tx: x, tz: z, by: who() }); };
  const site = siteOnRoad; siteOnRoad = function (la, lo, w, d, re) {
    const [x, z] = Array.isArray(la) ? la : geoXZ(la, lo), k = me.key(x, z, w, d), q = me.on && LIVE_SPOTS.at[k] ? me.at(k, {}) : site(la, lo, w, d, re); note(k, q, w, d, x, z); return q;
  };
  /* the big open places were slid about until nothing old was in the way; the new spots are clear already */
  const st = settle; settle = function (q, cols, free) { if (q.baked) return { ...q, pen: 0 }; const k = me.key(q.x, q.z, 0, 0), b = free && me.at(k, q); if (free) note(k, q, 0, 0, q.x, q.z); return b ? { ...b, pen: 0 } : st(q, cols, free); };
  const sh = Clear9.shift; Clear9.shift = function (q, ...a) { return q && q.baked ? q : sh.call(this, q, ...a); };
}
