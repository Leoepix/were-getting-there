/* infill.js: buildings for the stretches of street the first bake left empty, and real heights for the large lots.
   The list is worked out offline by raw/scan from every mapped building in the area, and tested there against streets, tracks,
   buses, water, landmarks and quest spots. It is added after a tile is planned, so nothing that was already there moves. */
'use strict';
const Fill = { tiles: new Map(), tall: new Map(), off: typeof location !== 'undefined' && /[?&]nofill/.test(location.search),
  async load() {
    if (this.off) return;
    const D = FILL_DATA, n = D.n, S = D.scale, u = await unpack(D.rows, Uint8Array), m = u.length / 4, I = new Int32Array(m);
    for (let i = 0; i < m; i++) I[i] = u[i] | u[m + i] << 8 | u[2 * m + i] << 16 | u[3 * m + i] << 24;
    const C = S.map((s, c) => { const o = new Float64Array(n); let p = 0; for (let i = 0; i < n; i++) { p += I[c * n + i]; o[i] = p / s; } return o; });
    for (let i = 0; i < n; i++) { const k = tkey(Math.floor(C[5][i] / TILE), Math.floor(C[6][i] / TILE)); if (!this.tiles.has(k)) this.tiles.set(k, []); this.tiles.get(k).push(C.map(c => c[i])); }
    for (const r in D.heights) { const L = D.heights[r]; for (let i = 0; i < L.length; i += 2) this.tall.set(r + '.' + L[i], L[i + 1]); }
  },
  height(L) { return this.tall.get(L.r + '.' + L.i4); },
  plan(T) {
    if (this.off) return;
    for (const [t, r, sd, s, f, x, z, w, d, ry, h, st, c, k] of this.tiles.get(tkey(T.i, T.j)) || []) {
      if (keepNear(x, z)) continue; // a place built since the list was made comes first
      const H = r >= 0 && ROADS[r].hood || hoodAt(x, z), q = Math.floor(hash2(x * 10, z * 10) * 9999), L = { x, z, w, d, ry, r: Math.max(0, r), s, sd, f, H, c: FILL_DATA.colors[c], fill: 1, shop: -1, q, n: 1 };
      if (t === 0) Object.assign(L, { k: 'house', h, st: 0 });
      else if (t === 1) Object.assign(L, { k: 'row', fl: h, h: h * 3.05 + (st === 6 ? .3 : .55), st, por: k === 1 });
      else { Object.assign(L, { k: 'big', h, st }); if (k === 9 && h < 26) L.church = 1; }
      T.lots.push(L);
    }
  }
};
