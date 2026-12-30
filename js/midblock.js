/* midblock.js: Center City's blocks built up. infill.js lines the streets; this closes the gaps between buildings and puts
   buildings in the middle of the blocks, from Vine Street to South Street and from river to river. Lanes, one alley in each
   block that has no lane, parks and forecourts stay open. raw/midblock works out the list (midblock-data.js) and tests every
   footprint against streets, lanes, tracks, water, landmarks and doors. /?nomid turns it off.
   Kinds: 0 mid-block, 1 row house or shop, 2 large, 3 on a lane, 4 a building carried out to the corner, 5 a filled gap, 6 a shed */
'use strict';
const Mid = { off: typeof location !== 'undefined' && /[?&]nomid/.test(location.search), tiles: null, N: 16, keeps: null,
  index() {
    this.tiles = new Map(); const R = MID_DATA.rows, N = this.N;
    for (let i = 0; i < R.length; i += N) { const k = tkey(Math.floor(R[i] / 100 / TILE), Math.floor(R[i + 1] / 100 / TILE)); if (!this.tiles.has(k)) this.tiles.set(k, []); this.tiles.get(k).push(i); }
    // a place built since the list was made comes first. The strip around a tower doesn't count: buildings may stand against it. Nor does ground a small street holds for its own houses (own, fixes.js)
    const at = (x, z) => x.toFixed(2) + ',' + z.toFixed(2), t = new Set(PHL.fit.map(b => at(b.o[0], b.o[1]))); this.keeps = KEEP.filter(k => k.own === undefined && Math.abs(k.x) < 760 && Math.abs(k.z) < 460 && !t.has(at(k.x, k.z)));
  },
  /* Center City: Vine to South, the middle of the Schuylkill to the Delaware. U and V run along and across the streets */
  WEST: [[-187, -402], [-110, -424], [-20, -436], [60, -462], [130, -502], [190, -560], [300, -640]],
  area(x, z) { const u = x * .987 + z * .1607, v = z * .987 - x * .1607; if (v < -190 || v > 298 || u > 700) return false; const W9 = this.WEST; let i = 1; while (i < W9.length - 1 && v > W9[i][0]) i++; const [a, b] = W9[i - 1], [c, d] = W9[i]; return u > b + (v - a) / (c - a) * (d - b); },
  reach(T) { return Math.abs((T.i + .5) * TILE) < 830 && Math.abs((T.j + .5) * TILE) < 530; },
  kept(x, z) { return this.keeps.some(k => { const dx = x - k.x, dz = z - k.z; return Math.abs(dx * k.c - dz * k.s) < k.w && Math.abs(dx * k.s + dz * k.c) < k.d; }); },
  name: { 'Center City': 'CENTER_CITY', 'Logan Square': 'LOGAN_SQUARE', Rittenhouse: 'RITTENHOUSE', Chinatown: 'CHINATOWN', 'Old City': 'OLD_CITY', 'Society Hill': 'SOCIETY_HILL', 'Washington Square West': 'WASHINGTON_SQUARE', 'Bella Vista': 'BELLA_VISTA' },
  /* a save made before the blocks were built up can put you inside a house, or in a yard with no way out. Step to the nearest pavement then, but only when it is these buildings that shut you in */
  out(q) {
    if (this.off || typeof MID_DATA === 'undefined' || !this.area(q.x, q.z)) return q; const mine = new Set(), at = (x, z) => COL.get(ckey(Math.floor(x / CC), Math.floor(z / CC))) || [];
    for (const T of Tiles.values()) if (Math.abs((T.i + .5) * TILE - q.x) < TILE && Math.abs((T.j + .5) * TILE - q.z) < TILE) for (const L of T.lots) if (L.mid && Math.abs(L.x - q.x) < 40 && Math.abs(L.z - q.z) < 40) for (const o of at(L.x, L.z)) if (o.tag === 'lot' && Math.abs(o.x - L.x) < .05 && Math.abs(o.z - L.z) < .05) mine.add(o); if (!mine.size) return q;
    const street = (x, z) => { const r = roadAt(x, z, 12); return r && r.d < r.r.w + SW || !!District.near(x, z, .3); }, free = (x, z, r, skip) => { for (let i = Math.floor((x - r) / CC); i <= Math.floor((x + r) / CC); i++) for (let j = Math.floor((z - r) / CC); j <= Math.floor((z + r) / CC); j++) for (const o of COL.get(ckey(i, j)) || []) { if (o.y0 > -1e8 || skip && skip.has(o)) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.w + r && Math.abs(dx * o.s + dz * o.c) < o.d + r) return false; } return true; };
    // is there a way on foot from here to a street within 30 units?
    const way = skip => { const N = 121, seen = new Uint8Array(N * N), st = [(N * N - 1) / 2]; if (!free(q.x, q.z, .3, skip)) return false; seen[st[0]] = 1; while (st.length) { const k = st.pop(), i = k % N, j = (k - i) / N, x = q.x + (i - 60) * .5, z = q.z + (j - 60) * .5; if (street(x, z)) return true; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (a >= 0 && b >= 0 && a < N && b < N && !seen[b * N + a]) { seen[b * N + a] = 1; if (free(q.x + (a - 60) * .5, q.z + (b - 60) * .5, .3, skip)) st.push(b * N + a); } } return false; };
    const inside = [...mine].some(o => { const dx = q.x - o.x, dz = q.z - o.z; return Math.abs(dx * o.c - dz * o.s) < o.w && Math.abs(dx * o.s + dz * o.c) < o.d; }); if (!inside && (way() || !way(mine))) return q; for (let d = 1; d < 60; d++) for (let k = 0; k < 32; k++) { const x = q.x + Math.cos(k * TAU / 32) * d, z = q.z + Math.sin(k * TAU / 32) * d; if (street(x, z) && free(x, z, .45)) { q.x = x; q.z = z; return q; } } return q;
  },
  plan(T) {
    if (this.off || typeof MID_DATA === 'undefined') return; if (!this.tiles) this.index(); const R = MID_DATA.rows;
    for (const i of this.tiles.get(tkey(T.i, T.j)) || []) {
      const x = R[i] / 100, z = R[i + 1] / 100, t = R[i + 9]; if (this.kept(x, z)) continue;
      const H = hoodAt(x, z), q = Math.floor(hash2(x * 10, z * 10) * 9999), st = R[i + 6], h = R[i + 5] / 100, L = { x, z, w: R[i + 2] / 100, d: R[i + 3] / 100, ry: R[i + 4] / 1000, r: R[i + 12], s: R[i + 13] / 10, sd: R[i + 14], f: R[i + 15] / 100, H, h, st, c: MID_DATA.colors[R[i + 7]], fk: R[i + 8] / 100, fl: R[i + 10], lit: R[i + 11] / 100, k: 'wing', fill: 1, mid: 1 + t, shop: st === 1 ? q % 32 : -1, q, n: 1 };
      if (t === 1) { L.k = 'row'; L.mod = st === 7 && h > 8; } else if (t === 2) { L.k = 'big'; L.landUse = 'mixed'; } else if (t === 3) { L.k = 'infill'; L.n = 0; L.landUse = 'mixed'; L.district = this.name[H.n] || 'CENTER_CITY'; L.trim = ['#eee0c4', '#d1c5ae', '#514e49', '#d6ceba', '#4e605a'][q % 5]; }
      T.lots.push(L);
    }
  }
};
{ const f = Fill.plan; Fill.plan = function (T) { f.call(this, T); Mid.plan(T); }; }
