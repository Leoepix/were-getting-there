/* bike-flow.js (after bike-data.js): how many bikes a day use a street, and how many are out at this hour. The same file in the game with the small map and in the one at 1:1.
   Streets with a count of their own get that count; others get the median for what they have for bikes (BIKES.middle), scaled by how the counts nearby compare with theirs. */
'use strict';
const BikeFlow = {
  PACE: 16, /* km/h, the usual figure for riding in a city */ FAR: 1500, NEAR: 90, scale: 1, grid: null, CELL: 500,
  /* project turns latitude and longitude into the map's [x, z], scale is map units per meter */
  init(project, scale = 1) { this.scale = scale; this.grid = new Map(); for (const [lat, lon, v, k] of BIKES.at) { const [x, z] = project(lat, lon), q = { x: x / scale, z: z / scale, v, k, r: Math.log((v + 4) / (Math.max(20, BIKES.middle[k]) + 4)) }, c = Math.floor(q.x / this.CELL) + ',' + Math.floor(q.z / this.CELL); if (!this.grid.has(c)) this.grid.set(c, []); this.grid.get(c).push(q); } },
  /* bikes a day, both ways together. k: 0 nothing there for bikes to 5 a trail, as in BIKES */
  at(x, z, k = 0) {
    x /= this.scale; z /= this.scale; const n = Math.ceil(this.FAR / this.CELL), i = Math.floor(x / this.CELL), j = Math.floor(z / this.CELL); let w = 0, r = 0, own = null, l = this.NEAR;
    for (let a = i - n; a <= i + n; a++) for (let b = j - n; b <= j + n; b++) for (const q of this.grid.get(a + ',' + b) || []) { const d = Math.hypot(q.x - x, q.z - z); if (d > this.FAR) continue; const u = 1 / (d + 150) ** 2; w += u; r += q.r * u; if (d < l && Math.min(1, q.k) === Math.min(1, k)) { l = d; own = q; } }
    if (own) return own.v; const e = (4 / 150 ** 2) * .02; /* few counts near by say little */ return BIKES.middle[k] * Math.exp(clamp(r / (w + e), -2, 2)) * (w ? 1 : .4);
  },
  /* the share of a day's bikes that rides in the hour around now, 0 to 1 */
  hour(day) { const h = ((day * 24 - .5) % 24 + 24) % 24, i = Math.floor(h), k = h - i; return (BIKES.hours[i] * (1 - k) + BIKES.hours[(i + 1) % 24] * k) / 100; },
  /* how many of them are on a stretch of that many map units right now */
  on(v, units, day) { return v * this.hour(day) / this.PACE * units / this.scale / 1000; }
};
