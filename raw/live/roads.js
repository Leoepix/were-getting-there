/* Measures the original game's streets against the 1:1 city: half the width from curb to curb, and which way a one-way street runs.
   Run in the page (see raw/live/README.md) with PART and PARTS set; the parts go into js/live-roads.js by raw/live/pack.py. */
const half = [2, 6.4, 5.5, 5.5, 5, 4.6, 4, 4, 2.5], T = Survey.data.tiles, tk = (x, z) => tkey(Math.floor(x / 128), Math.floor(z / 128)), boxes = new Map();
const rings = t => { let b = boxes.get(t); if (!b) boxes.set(t, b = (t.pave || []).map(q => { let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (const [x, z] of q[0] || []) { a = Math.min(a, x); c = Math.min(c, z); d = Math.max(d, x); e = Math.max(e, z); } return [q, a, c, d, e]; })); return b; };
const paved = (x, z) => { const t = T[tk(x, z)]; if (!t) return false; for (const [q, a, b, c, d] of rings(t)) { if (x < a || x > c || z < b || z > d) continue; let hit = false; for (const r of q) for (let n = 0, m = r.length - 1; n < r.length; m = n++) { const [p, o] = r[n], [u, v] = r[m]; if ((o > z) !== (v > z) && x < (u - p) * (z - o) / (v - o) + p) hit = !hit; } if (hit) return true; } return false; };
const G = new Map(); for (const [, name, , , dir, kind, p] of Geography.graph.street) if (!/^(RAMP|EXPY)$/.test(kind)) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 32)); for (let k = 0; k <= n; k++) { const c = Math.floor((a[0] + (b[0] - a[0]) * k / n) / 32) * 8192 + Math.floor((a[1] + (b[1] - a[1]) * k / n) / 32), g = G.get(c); if (!g) G.set(c, [[a, b, dir]]); else if (g[g.length - 1][0] !== a) g.push([a, b, dir]); } }
const around = (x, z, a, R) => { const out = [], seen = new Set(), i = Math.floor(x / 32), j = Math.floor(z / 32); for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) for (const s of G.get(u * 8192 + v) || []) { if (seen.has(s)) continue; seen.add(s); const [p, q, dir] = s, dx = q[0] - p[0], dz = q[1] - p[1], L = dx * dx + dz * dz; if (!L) continue; const t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / L), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t), c = (dx * Math.sin(a) + dz * Math.cos(a)) / Math.sqrt(L); if (d < R && Math.abs(c) > .9) out.push([d, dir === 'FT' ? Math.sign(c) : dir === 'TF' ? -Math.sign(c) : 0]); } return out.sort((a, b) => a[0] - b[0]); };
const pages = new Map(), W0 = {}, D0 = {};
ROADS.forEach((r, i) => {
  if (!r.c || r.ramp || r.xt || r.bfb || r.gone || r.len < 12) return; const n = clamp(Math.round(r.len / 45), 1, 26), one = [0, 0, 0]; W0[i] = [];
  for (let k = 0; k < n; k++) { const s = r.len * (k + .5) / n, p = r.pos(s), a = r.ang(s), g = around(p.x, p.z, a, 13), near = g[0]; if (near && near[0] < 8) one[g.some(q => q[1] === -near[1] && near[1]) ? 0 : near[1] + (near[1] ? near[1] < 0 ? 2 : 1 : 0)]++; const key = Math.floor(p.x / 1024) + '_' + Math.floor(p.z / 1024); if (!pages.has(key)) pages.set(key, []); pages.get(key).push([i, s]); }
  const N = one[0] + one[1] + one[2]; D0[i] = N && one[2] / N > .8 ? 1 : N && one[1] / N > .8 ? -1 : 0;
});
// a page at a time, in rows, so that neighbours are still loaded
const keys = [...pages.keys()].sort((a, b) => { const [x, z] = a.split('_').map(Number), [u, v] = b.split('_').map(Number); return x - u || z - v; }), size = Math.ceil(keys.length / PARTS), t0 = performance.now();
for (const key of keys.slice(PART * size, (PART + 1) * size)) {
  const [i, j] = key.split('_').map(Number); await Geography.near(i * 1024 + 512, j * 1024 + 512); boxes.clear();
  for (const [n, s] of pages.get(key)) {
    const r = ROADS[n], p = r.pos(s), a = r.ang(s), u = Math.cos(a), v = -Math.sin(a); let c = null; for (const o of [0, 1, -1, 2, -2, 3.5, -3.5, 5, -5]) if (paved(p.x + u * o, p.z + v * o)) { c = o; break; }
    if (c !== null) { let R = c, L = c; while (R < 22 && paved(p.x + u * R, p.z + v * R)) R += .25; while (L > -22 && paved(p.x + u * L, p.z + v * L)) L -= .25; if (R < 22 && L > -22) W0[n].push((R - L) / 2); continue; }
    const t = T[tk(p.x, p.z)]; let b = null, bd = 9; for (const [k, q, , kind] of t?.s || []) if (kind !== 'EXPY' && kind !== 'RAMP') for (let m = 1; m < q.length; m++) { const [x, z] = q[m - 1], dx = q[m][0] - x, dz = q[m][1] - z, f = clamp(((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(p.x - x - dx * f, p.z - z - dz * f); if (d < bd) { bd = d; b = HALFS[k] || 2; } } if (b) W0[n].push(b);
  }
  if (performance.now() - t0 > LIMIT) { DONE = key; break; }
}
const W1 = {}; for (const i in W0) if (W0[i].length) W1[i] = W0[i].map(v => +v.toFixed(2)); RESULT = { w: W1, d: D0, n: ROADS.length, key: typeof DONE === 'undefined' ? 'all' : DONE, pages: keys.length };
