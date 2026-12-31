/* air.js — lines the player adds after the story: working out where they run, putting them into the world and taking them out again,
   and how the two flying kinds look. A route is { id, t: kind, c: colour, p: [[x, z, stop?, name]], far? } */
'use strict';
const PT = { // what each kind is for. km and st: dollars per kilometre and per stop; gap: closest two stops may be; cap: riders a day it can hold; k: how much people like it
  bus: { n: 'Bus', kind: 'bus', km: 40, st: 30, gap: 34, cap: 2600, k: .62, v: 14, lv: 0, d: 'Cheap, runs on any street, up tomorrow. Fills fast.' },
  tram: { n: 'Trolley', kind: 'tram', km: 150, st: 70, gap: 40, cap: 6500, k: .85, v: 15, lv: 0, d: 'Rails in the street. Carries more than twice what a bus can.' },
  rail: { n: 'Heritage regional rail', kind: 'rail', km: 420, st: 480, gap: 165, cap: 24000, k: 1.2, v: 29, lv: 1, d: 'Conventional double track on a modern grade-separated alignment. Historic corridors, rebuilt for present-day streets.' },
  metro: { n: 'Subway', kind: 'metro', km: 520, st: 650, gap: 150, cap: 32000, k: 1.3, v: 23, lv: 1, d: 'Goes under everything, rivers too. Most riders, most money.' },
  sky: { n: 'Skytrain', kind: 'sky', km: 400, st: 480, gap: 150, cap: 21000, k: 1.15, v: 27, lv: 2, d: 'On pylons over the streets. Fast, quiet, best view in town. Tall towers are in its way.' },
  bullet: { n: 'Flying bullet', kind: 'bullet', km: 320, st: 1500, gap: 420, cap: 19000, k: 1, v: CityScale.metric ? 88 : 46, lv: 3, d: 'No track at all: light rings and nerve. Flies over any tower. Few stops, huge distances, other cities.' }
};
const PCOL = ['#00a7a0', '#e0457b', '#ff8a1f', '#7a5cff', '#3fb950', '#f2c12e', '#2f7bff', '#c0392b'];
const Air = {
  roads: null, leg: new Map(),
  /* ---- a way along real streets from a to b: every road cut into 8-unit steps, joined where they meet ---- */
  streets(a, b) {
    const key = [a[0] | 0, a[1] | 0, b[0] | 0, b[1] | 0].join(); if (this.leg.has(key)) return this.leg.get(key); if (this.leg.size > 90) this.leg.clear();
    const M = 330, x0 = Math.min(a[0], b[0]) - M, x1 = Math.max(a[0], b[0]) + M, z0 = Math.min(a[1], b[1]) - M, z1 = Math.max(a[1], b[1]) + M, X = [], Z = [], H = [], E = [], R = [], C = [], cell = new Map(), ck = (i, j) => i * 65536 + j, p = V3();
    for (const r of ROADS) { if (r.c === 0 || r.gone || r.len < 9 || r.bfb) continue; let q = -1; const A = r.p[0], B = r.p[r.p.length - 1]; if (Math.max(A[0], B[0]) < x0 - r.len || Math.min(A[0], B[0]) > x1 + r.len || Math.max(A[1], B[1]) < z0 - r.len || Math.min(A[1], B[1]) > z1 + r.len) continue; const n = Math.max(1, Math.round(r.len / 8)); for (let i = 0; i <= n; i++) { const s = r.len * i / n; r.pos(s, 0, p); if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) { q = -1; continue; } const k = X.length; X.push(p.x); Z.push(p.z); H.push(r.hs ? r.hs(s) : 0); E.push([]); R.push(r.i); C.push(r.w < 3.2 ? 1.5 : r.c > 4 ? 1.12 : 1); if (q >= 0) { E[q].push(k); E[k].push(q); } q = k; const c = ck(Math.floor(p.x / 10), Math.floor(p.z / 10)); let L = cell.get(c); if (!L) cell.set(c, L = []); L.push(k); } }
    const N = X.length, D = new Float64Array(N).fill(1e9), F = new Int32Array(N).fill(-1); const near = q => { let b = -1, d = 1e9; for (let i = 0; i < N; i++) { const e = (X[i] - q[0]) ** 2 + (Z[i] - q[1]) ** 2; if (e < d) { d = e; b = i; } } return b; }; const A = near(a), B = near(b); if (A < 0 || B < 0) return null;
    const hp = [[0, A]], push = q => { let i = hp.push(q) - 1; while (i) { const j = (i - 1) >> 1; if (hp[j][0] <= q[0]) break; hp[i] = hp[j]; i = j; } hp[i] = q; }, pop = () => { const t = hp[0], q = hp.pop(); if (hp.length) { let i = 0; for (; ;) { let j = i * 2 + 1; if (j >= hp.length) break; if (j + 1 < hp.length && hp[j + 1][0] < hp[j][0]) j++; if (hp[j][0] >= q[0]) break; hp[i] = hp[j]; i = j; } hp[i] = q; } return t; }; D[A] = 0; const est = i => Math.hypot(X[i] - X[B], Z[i] - Z[B]);
    while (hp.length) { const [, i] = pop(); if (i === B) break; const d = D[i], go = (j, x) => { const w = d + Math.hypot(X[j] - X[i], Z[j] - Z[i]) * C[j] + x; if (w < D[j] - 1e-6) { D[j] = w; F[j] = i; push([w + est(j), j]); } }; for (const j of E[i]) go(j, 0); const u = Math.floor(X[i] / 10), v = Math.floor(Z[i] / 10); for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) for (const j of cell.get(ck(u + m, v + n)) || []) if (R[j] !== R[i] && Math.abs(H[j] - H[i]) < 1.5 && (X[j] - X[i]) ** 2 + (Z[j] - Z[i]) ** 2 < 49) go(j, 5); }
    let o = null; if (D[B] < 1e8) { o = []; for (let i = B; i >= 0; i = F[i]) o.unshift([X[i], Z[i]]); } this.leg.set(key, o); return o;
  },
  /* ---- the whole centre line of a route, a point every 4 units; null in .gap where no street joins two stops ---- */
  path(r) {
    const P = r.p, ty = PT[r.t], out = []; if (r.t === 'bus' || r.t === 'tram') { for (let i = 1; i < P.length; i++) { const L = this.streets(P[i - 1], P[i]); if (!L) return { pts: null, gap: i }; for (const q of L) { const l = out[out.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > .8) out.push(q); } } /* a spur down a side street and straight back again is no way to run a bus */ for (let i = 1; i < out.length - 1; i++) { let k = 0; while (i - k - 1 >= 0 && i + k + 1 < out.length && Math.hypot(out[i - k - 1][0] - out[i + k + 1][0], out[i - k - 1][1] - out[i + k + 1][1]) < 3) k++; if (k > 0 && k < 5) { out.splice(i - k + 1, k * 2); i = Math.max(1, i - k); } } return { pts: out.length > 1 ? out : null, gap: 0 }; }
    const Q = P.map(p => [p[0], p[1]]); if (r.far) for (const p of Far.track) Q.push(p); let A = []; for (let i = 1; i < Q.length; i++) { const [ax, az] = Q[i - 1], [bx, bz] = Q[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 4)); for (let k = i > 1 ? 1 : 0; k <= n; k++) A.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]); }
    const R0 = { rail: 13, metro: 11, sky: 10, bullet: 26 }[r.t], n = A.length; for (let pass = 0; pass < 3; pass++) { const sx = [0], sz = [0]; for (let i = 0; i < n; i++) { sx.push(sx[i] + A[i][0]); sz.push(sz[i] + A[i][1]); } A = A.map((p, i) => { const m = Math.min(R0, i, n - 1 - i), c = m * 2 + 1; return [(sx[i + m + 1] - sx[i - m]) / c, (sz[i + m + 1] - sz[i - m]) / c]; }); }
    /* rounding the corners pulls the line off its stops, so lean it back onto each of them */
    const wd = { rail: 42, metro: 34, sky: 34, bullet: 80 }[r.t], cu = [0]; for (let i = 1; i < Q.length; i++) cu.push(cu[i - 1] + Math.max(1, Math.ceil(Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) / 4))); for (let pass = 0; pass < 3; pass++) P.forEach((p, k) => { if (!p[2] || !k) return; let b = 1e9, at = 0; const m = cu[k]; for (let i = Math.max(0, m - 40); i <= Math.min(n - 1, m + 40); i++) { const d = Math.hypot(A[i][0] - p[0], A[i][1] - p[1]); if (d < b) { b = d; at = i; } } if (b > 130) return; const dx = p[0] - A[at][0], dz = p[1] - A[at][1], lim = Math.min(wd, k ? m - cu[k - 1] : wd, k < cu.length - 1 ? cu[k + 1] - m : wd); for (let i = Math.max(0, at - lim); i <= Math.min(n - 1, at + lim); i++) { const w = .5 + .5 * Math.cos(Math.PI * (i - at) / lim); A[i] = [A[i][0] + dx * w, A[i][1] + dz * w]; } });
    return { pts: A, gap: 0 };
  },
  /* tall things that stand still: [x, z, reach, top, name] */
  tall() {
    if (this.T) return this.T; const T = this.T = PHL.fit.map(b => [b.o[0], b.o[1], Math.hypot(b.o[2], b.o[3]) * .85, terr(b.o[0], b.o[1]) + b.h, b.n || 'A tower']); if (CityScale.metric) {
      T.push([7.16, -42.7, 20, terr(7.16,-42.7) + 167.03, 'City Hall']);
    } else {
      for (const [la, lo, h] of TOWERS) { const [x, z] = geoXZ(la, lo); T.push([x, z, 9, terr(x, z) + h, 'A skyscraper']); }
      T.push([0, 0, 20, terr(0, 0) + 167, 'City Hall']);
    }
    for (const [la, lo, w, d] of LSITE) { const [x, z] = geoXZ(la, lo); T.push([x, z, Math.min(40, Math.hypot(w, d) * .8), terr(x, z) + 16, 'A landmark']); } for (const P of PLACES) T.push([P.x - Math.sin(P.ry) * P.d / 2, P.z - Math.cos(P.ry) * P.d / 2, Math.hypot(P.w, P.d) / 2, terr(P.x, P.z) + 9, P.h ? P.h.name : P.name || 'A building']);
    const G = this.G = new Map(); for (const t of T) for (let i = Math.floor((t[0] - t[2] - 10) / 64); i <= Math.floor((t[0] + t[2] + 10) / 64); i++) for (let j = Math.floor((t[1] - t[2] - 10) / 64); j <= Math.floor((t[1] + t[2] + 10) / 64); j++) { const k = i * 4096 + j; if (!G.has(k)) G.set(k, []); G.get(k).push(t); } return T;
  },
  over(x, z, w) { this.tall(); let m = null; for (const t of this.G.get(Math.floor(x / 64) * 4096 + Math.floor(z / 64)) || []) if (Math.hypot(t[0] - x, t[1] - z) < t[2] + w && (!m || t[3] > m[3])) m = t; return m; },
  /* ---- turn a route into a line that trains can run on. Nothing is added to the world yet ---- */
  make(r) {
    // Check imported control points before allocating any interpolated geometry.
    if (!Array.isArray(r.p) || r.p.length > 64 || r.p.some(p => !Array.isArray(p) ||
      ![p[0],p[1]].every(v => Number.isFinite(v) && Math.abs(v) <= 8000 * CityScale.factor)))
      return { l: null, bad: [] };
    const ty = PT[r.t], w = this.path(r), bad = []; if (!w.pts || r.p.filter(p => p[2]).length < 2) return { l: null, bad: w.gap ? [{ x: r.p[w.gap][0], z: r.p[w.gap][1], t: 'No street joins this point to the last one.', b: 1 }] : [] };
    const pts = w.pts, cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const flat = []; for (const p of pts) flat.push(p[0], p[1]);
    let from = 0; const st = [], T = r.p.filter(p => p[2]).map(p => [p[0], p[1], p[3]]); if (r.far) T.push([Far.st[0], Far.st[1], 'Pittsburgh']); T.forEach((p, k) => { let b = 1e9, at = from; const last = k === T.length - 1; for (let i = from; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - p[0], pts[i][1] - p[1]) + (last ? (pts.length - i) * .02 : (i - from) * .004); if (d < b) { b = d; at = i; } } from = at; st.push([p[2], cum[at]]); if (b > 46 && !/^(bus|tram)$/.test(r.t)) bad.push({ x: p[0], z: p[1], t: `The curve is too tight here, so the line would miss ${p[2]}.`, b: 1 }); });
    Object.defineProperty(LMETA, r.id, { configurable: true, enumerable: false, writable: true, value: { name: r.n || `${r.id} ${ty.n}`, kind: ty.kind, color: r.c, ink: lum(r.c) > .5 ? '#14161a' : '#fff', vmax: ty.v, cars: { rail: 2, metro: 3, sky: 2, bullet: 3 }[r.t] || 1, ends: [T[0][2], T[T.length - 1][2]], car: this.paint(r) } }); PHL.lines[r.id] = { pts: flat, st }; let l; try { l = new Line(r.id); } finally { delete PHL.lines[r.id]; delete LMETA[r.id]; }
    l.plus = 1; l.r = r; if (r.t === 'bullet') { l.acc = 6.5; l.brk = 5.5; const e = r.far ? l.len : 0; if (e) l.vat = s => { const p = l.pos(s); return p.x < Far.x0 + 500 ? 74 : ty.v; }; }
    if (l.street) { l.fillY(); for (const s of l.st) { s.curb = l.kd(s.s) === 9; } } else { this.height(l, r, bad); }
    this.check(l, r, bad); return { l, bad };
  },
  paint(r) { const c = r.c; return { rail: { ...RRC, stripe: c }, metro: { shell: '#cfd4d8', stripe: c, wall: '#e9ebea', seat: '#2f5fa8', floor: '#4f5660', trim: '#b9c0c6' }, sky: { shell: '#dde3e6', stripe: c, wall: '#cdd4d8', seat: c, floor: '#4a5058', trim: '#c3cbd0' }, bullet: { shell: '#e2e8ec', stripe: c, wall: '#d3dadf', seat: '#26364d', floor: '#3a4150', trim: '#cfd8de' }, tram: { ...TRC, stripe: c }, bus: { ...BUC, stripe: c } }[r.t]; },
  /* how high (or deep) the line has to be at every step, then the gentlest profile that manages it, dead level through the stations */
  height(l, r, bad) {
    const n = l.n, up = r.t !== 'metro', Y = new Float32Array(n), need = new Float32Array(n), p = V3(), g = { rail: .035, metro: .055, sky: .06, bullet: .2 }[r.t], base = { rail: 12, metro: -11.5, sky: 13, bullet: 0 }[r.t], W2 = { rail: 12, metro: 8, sky: 10, bullet: 10 }[r.t]; const S = l.st.map(s => [Math.round(s.s / DS), s]), atSt = i => S.find(q => Math.abs(q[0] - i) < 21);
    const g0 = new Float32Array(n); for (let i = 0; i < n; i++) { l.pos(i * DS, 0, p); g0[i] = terr(p.x, p.z); if (isWater(p.x, p.z)) g0[i] = up ? waterY(p.x, p.z) : Math.min(g0[i], waterY(p.x, p.z) - 5); }
    for (let i = 0; i < n; i++) {
      let m = g0[i]; for (let k = -W2; k <= W2; k += 2) { const v = g0[clamp(i + k, 0, n - 1)]; m = up ? Math.max(m, v) : Math.min(m, v); } l.pos(i * DS, 0, p); const s = atSt(i); let v = m + base; if (r.t === 'bullet') { let d = 1e9; for (const q of S) d = Math.min(d, Math.abs(q[0] - i) * DS); v = m + lerp(30, r.far && p.x < Far.x0 + 700 ? 92 : 62, smooth(40, 420, d)); }
      if (up) { const o = this.over(p.x, p.z, s ? 9 : 5); if (o) { const top = o[3] + (r.t === 'sky' ? 2.6 : 7); if (r.t === 'sky' && top > m + 46) { if (!bad.some(b => b.t.startsWith(o[4]) || Math.hypot(b.x - p.x, b.z - p.z) < 60)) bad.push({ x: p.x, z: p.z, t: `${o[4]} is in the way. Bend the line around it, or use a flying bullet.`, b: 1 }); } else v = Math.max(v, top); } }
      if (!(i % 2)) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of TRK.get(skey(p.x + a * 64, p.z + b * 64)) || []) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d > (s ? 16 : 10) || q[2] === l.id) continue; const o = LN[q[2]]; if (!o || o.kind === 'metro' && o.kd(q[3]) === 2 === up) continue; const y = o.y(q[3]); if (up) { if (y < v + 60 && !(r.t === 'sky' && o.kind === 'bullet')) v = Math.max(v, y + 8.6); } else if (o.kd(q[3]) === 2 || o.kd(q[3]) === 1) v = Math.min(v, y - 8.4); }
      if (!up && !(i % 2)) for (const id in LN) { const o = LN[id]; if (o.K && o !== l && (o.kind === 'metro' || o.id === 'T1' || o.kind === 'rail') && this.boxNear(o, p, 20)) for (const j of this.closest(o, p, s ? 17 : 10)) if (o.K[j] === 2) v = Math.min(v, o.Y[j] - 8.4); }
      if (up && !(i % 4)) { const q = roadAt(p.x, p.z, 14); if (q && q.d < q.r.w + 5 && q.r.lifted(q.s)) v = Math.max(v, q.r.hs(q.s) + 8.6); }
      need[i] = up ? v : -v;
    }
    /* envelope: never steeper than g, level at the platforms */
    const env = () => { for (let i = 1; i < n; i++) Y[i] = Math.max(Y[i], Y[i - 1] - g * DS); for (let i = n - 2; i >= 0; i--) Y[i] = Math.max(Y[i], Y[i + 1] - g * DS); }; Y.set(need); env(); for (let k = 0; k < 4; k++) { for (const [i] of S) { let m = -1e9; for (let j = -20; j <= 20; j++) m = Math.max(m, Y[clamp(i + j, 0, n - 1)]); for (let j = -20; j <= 20; j++) Y[clamp(i + j, 0, n - 1)] = m; } env(); }
    const R = r.t === 'bullet' ? 22 : 9; for (let k = 0; k < 2; k++) { const Q = Y.slice(), c = [0]; for (let i = 0; i < n; i++) c.push(c[i] + Q[i]); for (let i = 0; i < n; i++) { const m = Math.min(R, i, n - 1 - i); let d = 1e9; for (const q of S) d = Math.min(d, Math.abs(q[0] - i)); Y[i] = lerp(Q[i], (c[i + m + 1] - c[i - m]) / (m * 2 + 1), smooth(17, 17 + R, d)); } }
    for (let i = 0; i < n; i++) l.Y[i] = up ? Y[i] : -Y[i]; l.K.fill(up ? 3 : 2); for (const s of l.st) { s.kd = up ? 3 : 2; s.under = !up; s.curb = false; }
  },
  boxNear(o, p, m) { if (!o.bx) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < o.n; i += 4) { a = Math.min(a, o.X[i]); b = Math.max(b, o.X[i]); c = Math.min(c, o.Z[i]); d = Math.max(d, o.Z[i]); } o.bx = [a, b, c, d]; } const b = o.bx; return p.x > b[0] - m && p.x < b[1] + m && p.z > b[2] - m && p.z < b[3] + m; },
  /* samples of line o within d of p, found through a small index */
  closest(o, p, d) { if (!o.ix) { o.ix = new Map(); for (let i = 0; i < o.n; i += 3) { const k = skey(o.X[i], o.Z[i]); if (!o.ix.has(k)) o.ix.set(k, []); o.ix.get(k).push(i); } } const a = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of o.ix.get(skey(p.x + i * 64, p.z + j * 64)) || []) if (Math.hypot(o.X[q] - p.x, o.Z[q] - p.z) < d) a.push(q); return a; },
  /* everything that would stop a route from working, in words */
  check(l, r, bad) {
    const ty = PT[r.t]; for (let i = 0; i < l.st.length; i++) { const s = l.st[i], q = l.st[i + 1]; if (q && Math.abs(q.s - s.s) < ty.gap * CityScale.factor) bad.push({ x: q.x, z: q.z, t: `${s.name} and ${q.name} are too close for a ${ty.n.toLowerCase()} (${Math.round(Math.abs(q.s - s.s) / CityScale.units)} m, needs ${Math.round(ty.gap / CityScale.legacy)}).`, b: 1 }); if (s.curb || r.far && i === l.st.length - 1) continue; const o = roadAt(s.x, s.z, 60 * CityScale.factor); if (!o) bad.push({ x: s.x, z: s.z, t: `Nobody could reach ${s.name}: there’s no street near it.`, b: 1 }); }
    if (!l.street) { const G = new Map(), L = []; for (let i = 0; i < l.n; i += 4) { const x = l.X[i], z = l.Z[i], a = Math.floor(x / 14), b = Math.floor(z / 14); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const j of G.get((a + u) * 65536 + b + v) || []) if (i - j > 34 && Math.hypot(l.X[j] - x, l.Z[j] - z) < 10 && Math.abs(l.Y[i] - l.Y[j]) < 7.5 && !L.some(q => Math.hypot(q[0] - x, q[1] - z) < 90)) { L.push([x, z]); bad.push({ x, z, t: 'The line runs into itself here.', b: 1 }); } const k = a * 65536 + b; if (!G.has(k)) G.set(k, []); G.get(k).push(i); } }
    for (const s of l.st) if (s.x < -6960 * CityScale.factor && !r.far || s.x > 6960 * CityScale.factor || s.z < -6360 * CityScale.factor || s.z > 7560 * CityScale.factor) bad.push({ x: s.x, z: s.z, t: `${s.name} is off the edge of the map.`, b: 1 }); if (!l.street && !r.far) return; if (l.street) for (const s of l.st) if (!s.curb) bad.push({ x: s.x, z: s.z, t: `${s.name} can’t be a stop: the street isn’t open here.`, b: 1 });
  },
  /* ---- into the world ---- */
  add(l) {
    const id = l.id, r = l.r; LN[id] = l; LIST.push(id); this.keep = this.keep || {}; const own = this.keep[id] = { trk: [], col: [], keep: [], py: [] };
    for (let s = -60; s <= l.len + 60; s += 6) { if (l.kd(s) === 2 || l.kind === 'bus') continue; const p = l.pos(s), q = skey(p.x, p.z), t = l.tan(s), v = [p.x, p.z, id, s, Math.atan2(t.x, t.z), l.kd(s) === 3 ? 6 : .06]; if (!TRK.has(q)) TRK.set(q, []); TRK.get(q).push(v); own.trk.push([q, v]); }
    if (l.kind === 'sky' || l.kind === 'bullet') this.pylons(l, own);
    for (const s of l.st) { s.g = STOPS.length; STOPS.push(s); s.xf = []; s.walk = []; s.twin = null; if (s.curb) curbFor(s); else if (s.x < Far.x0) Far.entry(s); else entFor(s); if (!s.curb && s.x > Far.x0) CARKEEP.push({ x: s.ent.x, z: s.ent.z, r: 5, id }); if (s.curb) for (const q of s.sp) CARKEEP.push({ x: q.x, z: q.z, r: 8, id }); }
    for (const a of l.st) for (const b of STOPS) { if (b.line === l || b.closed) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 52 && !a.curb && !b.curb) { a.xf.push(b); b.xf.push(a); } else if (d < 95) { a.walk.push([b, d]); b.walk.push([a, d]); } }
    this.fresh(l);
  },
  remove(id) {
    const l = LN[id], own = this.keep[id]; if (!l) return; for (const [q, v] of own.trk) { const a = TRK.get(q), i = a.indexOf(v); if (i >= 0) a.splice(i, 1); } own.col.forEach(rmCol); for (const k of own.keep) { const i = KEEP.indexOf(k); if (i >= 0) KEEP.splice(i, 1); } for (let i = CARKEEP.length - 1; i >= 0; i--) if (CARKEEP[i].id === id) CARKEEP.splice(i, 1); for (let i = ENTS.length - 1; i >= 0; i--) if (ENTS[i].st.line === l) ENTS.splice(i, 1);
    for (let i = STOPS.length - 1; i >= 0; i--) if (STOPS[i].line === l) STOPS.splice(i, 1); STOPS.forEach((s, i) => { s.g = i; if (s.xf) s.xf = s.xf.filter(q => q.line !== l); if (s.walk) s.walk = s.walk.filter(q => q[0].line !== l); }); const i = LIST.indexOf(id); if (i >= 0) LIST.splice(i, 1);
    for (const [k, g] of W.chunks) if (g.userData.l === l) { disposeTree(g); W.chunks.delete(k); } for (const [st, o] of Sta.map) if (st.line === l) { disposeTree(o.grp); Sta.map.delete(st); } Hail.clear(); delete LN[id]; delete this.keep[id]; this.fresh(l);
  },
  /* anything worked out from the lines is worked out again: kerbside models, the map, and the streets next to the route */
  fresh(l) {
    TrackView.cell = null;
    StopGrid.count = -1; // A replacement route can have the same number of stops.
    Mini2.terrain = null;
    for (const [k, g] of Near.m) if (k[0] === 'e' || k[0] === 's') { if (g.userData.col) g.userData.col.forEach(rmCol); disposeTree(g); Near.m.delete(k); } if (l.street) BUSWAY.clear(); SPOTS.length = 0; _keepH = null; if (MapV.S) MapV.paths();
    for (const [k, T] of Tiles) { const x = (T.i + .5) * TILE, z = (T.j + .5) * TILE; let hit = 0; for (let i = 0; i < l.n && !hit; i += 16) if (Math.abs(l.X[i] - x) < 90 && Math.abs(l.Z[i] - z) < 90) hit = 1; if (!hit) continue; for (const g of [T.g0, T.g1, T.g2]) if (g) disposeTree(g); (T.colO || []).forEach(rmCol); (T.col2 || []).forEach(rmCol); Tiles.delete(k); }
  },
  /* where the legs stand: clear of roads, tracks, cuts and buildings. In a wide street, one on each side */
  pylons(l, own) {
    const p = V3(), free = (x, z) => { if (inTheWay(x, z, .95, 1.4) || cutAt(x, z, 1.2)) return false; const t = this.over(x, z, .8); if (t) return false; for (const e of ENTS) if (Math.hypot(e.x - x, e.z - z) < 4.5) return false; for (const F of DOCKS) if (Math.hypot(F.x - x, F.z - z) < 3.5) return false; return true; }, foot = (x, z) => (isWater(x, z) ? waterY(x, z) - 3 : terr(x, z)) - .6, sky = l.kind === 'sky', at = []; l.py = [];
    if (sky) for (let s = 10; s < l.len - 4; s += 24) at.push(s); else for (const s of l.st) for (const u of [-22, 0, 22]) at.push(s.s + u);
    for (const s of at) { let q = null; const far = l.pos(s).x < Far.x0; for (const u of sky ? [0, 3, -3, 6, -6, 9, -9] : [0, 4, -4]) { l.pos(s + u, 0, p); if (p.x < Far.x0 || free(p.x, p.z)) { q = { s: s + u, legs: [[p.x, p.z, foot(p.x, p.z), 0]] }; break; } } if (!q) for (const u of [0, 5, -5, 9, -9]) { const L = []; for (const sd of [-1, 1]) for (let o = 3.6; o < 17; o += .8) { l.pos(s + u, sd * o, p); if (free(p.x, p.z)) { L.push([p.x, p.z, foot(p.x, p.z), sd * o]); break; } } if (L.length === 2) { q = { s: s + u, legs: L }; break; } } if (!q) continue; q.y = l.y(q.s); const t = l.tan(q.s); q.ry = Math.atan2(t.x, t.z); l.py.push(q);
      for (const [x, z] of q.legs) { const w = sky ? .62 : .95; own.col.push(addCol(x, z, w, w, q.ry, 'sky')); if (x > Far.x0) { const k = { x, z, w: w + .9, d: w + .9, c: Math.cos(q.ry), s: Math.sin(q.ry) }; KEEP.push(k); own.keep.push(k); } } }
  },
  /* houses and blocks under a skytrain are never taller than the beam */
  trim(T) { const x = (T.i + .5) * TILE, z = (T.j + .5) * TILE, L = []; for (const id in this.keep || {}) { const l = LN[id]; if (!l || l.K[0] !== 3) continue; for (let i = 0; i < l.n; i += 3) if (Math.abs(l.X[i] - x) < 86 && Math.abs(l.Z[i] - z) < 86) L.push([l.X[i], l.Z[i], l.Y[i]]); } if (!L.length) return; const legs = []; for (const id in this.keep) for (const P of (LN[id] && LN[id].py) || []) for (const q of P.legs) if (Math.abs(q[0] - x) < 90 && Math.abs(q[1] - z) < 90) legs.push(q); T.lots = T.lots.filter(b => { const c = Math.cos(b.ry), s = Math.sin(b.ry); if (legs.some(q => { const dx = q[0] - b.x, dz = q[1] - b.z; return Math.abs(dx * c - dz * s) < b.w / 2 + 1 && Math.abs(dx * s + dz * c) < b.d / 2 + 1; })) return false; const m = Math.hypot(b.w, b.d) / 2 + 5; for (const q of L) if (Math.abs(q[0] - b.x) < m && Math.abs(q[1] - b.z) < m && Math.hypot(q[0] - b.x, q[1] - b.z) < m) { const h = q[2] - 2.4 - terr(b.x, b.z); if (b.h > h) { if (h < 5.5) return false; b.h = h; if (b.fl) b.fl = Math.max(1, Math.min(b.fl, Math.floor(h / 3.1))); } } return true; }); }
};
const lum = c => { const q = new T3.Color(c); return q.r * .35 + q.g * .55 + q.b * .1; };
{ const rl = realLots; realLots = function (T) { rl(T); Air.trim(T); }; }

/* ---------------- how it looks ---------------- */
const SKYC = c => { const P = [[c], ['#1a2430'], ['#eef1f2'], ['#3a4046'], ['#b4babd'], ['#fff4d8', 4], ['#ff3020', 3], ['#ffe2ae', 3.2]]; return s => P[s] || P[4]; };
function airTrack(l, s0, s1, g, grp) {
  const sky = l.kind === 'sky', M = new Merge(), col = SKYC(l.color), w = s => l.off(s) + 1.6, F = (s, o, y) => { const p = l.pos(s, o); return [p.x, l.y(s) + y, p.z]; }; s0 = Math.max(s0, -12); s1 = Math.min(s1, l.len + 12); if (s1 <= s0) return;
  for (const P of l.py) if (P.s >= s0 && P.s < s1) { const k = sky ? 1 : 1.7, top = P.y - (sky ? 2.75 : 2.2), one = P.legs.length === 1; for (const [x, z, y0] of P.legs) M.add('sky_pylon', x, y0, z, k, Math.max(1, top - y0), k, P.ry, col); const p = l.pos(P.s), W2 = w(P.s); if (one) M.add('sky_cap', p.x, P.y - 1.22, p.z, W2 / 3.6 * (sky ? 1 : 1.05), 1, k, P.ry, col); else { const [a, b] = P.legs; g.rod(V3(a[0], top + .2, a[1]), V3(b[0], top + .2, b[1]), 1.1, '#b4babd', { t: 'box' }); g.box(p.x, P.y - 1.75, p.z, W2 * 1.2, 1.1, 1, '#a2a9ac', { ry: P.ry }); } }
  if (sky) {
    ribbon(g, l, s0, s1, 4, s => [-w(s), l.y(s) - .22, w(s), l.y(s) - .22], '#8f969a'); ribbon(g, l, s0, s1, 4, s => [w(s) * .8, l.y(s) - 1.25, -w(s) * .8, l.y(s) - 1.25], '#7d8589');
    for (const sd of [-1, 1]) { ribbon(g, l, s0, s1, 4, s => { const a = [sd * w(s), l.y(s) + .22, sd * w(s), l.y(s) - .3]; return sd > 0 ? a : [a[2], a[3], a[0], a[1]]; }, l.color, .25); ribbon(g, l, s0, s1, 4, s => { const a = [sd * w(s), l.y(s) - .3, sd * w(s) * .8, l.y(s) - 1.25]; return sd > 0 ? a : [a[2], a[3], a[0], a[1]]; }, '#e8ebec'); ribbon(g, l, s0, s1, 4, s => { const o = sd * (w(s) - .12), a = [o, l.y(s) + .22, o, l.y(s) - .22]; return sd > 0 ? [a[2], a[3], a[0], a[1]] : a; }, '#d5dadc'); ribbon(g, l, s0, s1, 4, s => [sd > 0 ? sd * (w(s) - .12) : sd * w(s), l.y(s) + .22, sd > 0 ? sd * w(s) : sd * (w(s) - .12), l.y(s) + .22], '#f4f6f6'); for (const r of [-.72, .72]) { ribbon(g, l, s0, s1, 4, s => { const o = sd * l.off(s) + r; return [o - .13, l.y(s) + .02, o + .13, l.y(s) + .02]; }, '#4b5359'); for (const e of [-1, 1]) ribbon(g, l, s0, s1, 8, s => { const o = sd * l.off(s) + r + e * .13; return [o, l.y(s) + .02, o, l.y(s) - .22]; }, '#3d4449'); } }
    for (const s of [s0, s1]) if (s <= -11.9 || s >= l.len + 11.9) { const a = F(s, -w(s), .4), b = F(s, w(s), .4), c = F(s, w(s) * .8, -1.25), d = F(s, -w(s) * .8, -1.25); g.quad(a, b, c, d, '#e8ebec'); g.quad(d, c, b, a, '#e8ebec'); }
    for (let s = Math.ceil(s0 / 24) * 24; s < s1; s += 24) for (const sd of [-1, 1]) { const p = F(s, sd * w(s), .3); g.box(p[0], p[1], p[2], .16, .1, .5, '#ffe2ae', { glow: -3, ry: Math.atan2(l.tan(s).x, l.tan(s).z) }); }
  } else {
    for (const sd of [-1, 1]) for (const r of [-.72, .72]) ribbon(g, l, s0, s1, 4, s => { const o = sd * l.off(s) + r; return [o - .05, l.y(s) - .02, o + .05, l.y(s) - .02]; }, l.color, 2.4);
    for (let s = Math.ceil(s0 / 48) * 48; s < s1; s += 48) { if (s < 0 || s > l.len || l.st.some(q => Math.abs(q.s - s) < 50)) continue; const p = l.pos(s), t = l.tan(s), ry = Math.atan2(t.x, t.z), k = l.pos(s).x < Far.x0 && (s / 48 | 0) % 2 ? 0 : 1.75; if (k) M.add('sky_ring', p.x, l.y(s) + 1.1, p.z, k, k, k * .8, ry, col); }
  }
  const m = M.mesh(MAT.shiny); if (m) grp.add(m);
}
/* roof, benches and edges of a station up in the air; the platform itself is the same as everywhere else */
function airStation(l, g, grp, ph, HL, pw, c, t, st) {
  const M = new Merge(), col = SKYC(l.color); for (let z = -24; z <= 24; z += 8) M.add('sky_canopy', 0, ph, z, .98, 1, 1, 0, col); for (const z of [-3.2, -16, -22.7, 22.7]) M.add('sky_bench2', 1.1, ph, z, .8, 1, 1, Math.PI / 2, col); grp.add(M.mesh(MAT.shiny));
  g.box(0, -.72, 0, 13.8, .5, HL * 2 + 2, '#b9bfc2'); for (const s of [-1, 1]) { g.box(s * 7, .1, 0, .16, .5, HL * 2 + 2, l.color); g.box(s * 7, .95, 0, .05, 1.15, HL * 2 + 2, '#b8d8e2', { glow: .12 }); g.box(s * 7, 1.56, 0, .12, .08, HL * 2 + 2, '#eef1f2'); }
  for (const s of [-1, 1]) for (const z of [-26, -10, 4, 23]) g.box(s * 1.7, ph + .012, z, .5, .01, 1.8, l.color, { glow: .5 });
}
/* a glass lift from the pavement to a walkway over the platform. Local space of the entrance: x across the pavement, z along it */
function liftTower(g, e, st, y, G) {
  const c = st.line.color, dx = st.x - e.x, dz = st.z - e.z, C2 = Math.cos(e.ry), S2 = Math.sin(e.ry), X = dx * C2 - dz * S2, Z = dx * S2 + dz * C2, top = y + 6.9, z0 = 2.7; g.bx(0, -.5, z0, 2.9, .56, 2.9, '#5a6166'); g.bx(0, .05, z0, 2.5, 3, 2.5, '#e8ebec'); g.box(0, 1.25, z0 - 1.27, 1.2, 2.3, .06, '#20262c'); g.box(0, 1.25, z0 - 1.31, .04, 2.2, .02, '#9fb4bd'); g.box(0, 2.62, z0 - 1.3, 1.5, .16, .05, c, { glow: 1.6 });
  g.bx(0, 3, z0, 2.1, Math.max(.5, top - 3), 2.1, '#7fa6b4', { glow: .1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.bx(a * 1.08, 3, z0 + b * 1.08, .2, Math.max(.5, top - 3), .2, '#eef1f2'); for (let h = 6; h < top - 1; h += 5) g.box(0, h, z0, 2.36, .16, 2.36, '#cfd5d8'); g.box(0, clamp(top * .4, 4, top), z0, 1.9, 2.3, 1.9, '#ffe2ae', { glow: 1.1 }); g.bx(0, top, z0, 2.9, 2.8, 2.9, '#e8ebec'); g.box(0, top + 2.9, z0, 3.3, .24, 3.3, c); g.box(0, top + 1.5, z0, 2.94, .9, 2.94, '#26323a', { glow: .15 });
  const L = Math.hypot(X, Z - z0); if (L > 3) { const o = { ry: Math.atan2(X, Z - z0) }, mx = X / 2, mz = (Z + z0) / 2; g.box(mx, top + .3, mz, 2.3, .5, L, '#e8ebec', o); g.box(mx, top + 1.35, mz, 2.1, 1.7, L, '#2b3a43', { ...o, glow: .12 }); g.box(mx, top + 2.35, mz, 2.4, .3, L, c, o); for (let u = 3; u < L - 1; u += 3) g.box(X * u / L, top + 1.35, z0 + (Z - z0) * u / L, 2.24, 1.7, .16, '#e8ebec', o); } g.bx(X, y + 5.2, Z, 2, 2.4, 2, '#e8ebec');
}
