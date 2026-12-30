/* Step 2, in the page after map.js: fills the empty cells of every block with buildings.
   Works on rectangles that line up with the buildings already there. A block that has no lane of its own keeps one open as an alley. */
window.MidPack = (() => {
  const M = MidMap, { Q, U0, V0, W, D, H, B, F, xz, uv, K } = M, YARD = 11, out = [], blocks = [], id = new Int32Array(W * D);
  const free = i => !H[i] && !B[i], cell = (u, v) => { const i = Math.floor((u - U0) / Q), j = Math.floor((v - V0) / Q); return i >= 0 && i < W && j >= 0 && j < D ? j * W + i : -1; };
  const R2 = v => Math.round(v * 100) / 100, pick = (R, a) => a[Math.floor(R.f() * a.length) % a.length];

  /* ---- spots a person has to get to: doors, stops, people, anything with a pin ---- */
  function spots() {
    const L = [], add = (x, z, r = 1.7) => { if (typeof x === 'number' && typeof z === 'number' && M.on(x, z, 10)) L.push([x, z, r]); }, seen = new Set();
    for (const e of ENTS) for (const u of [-1.2, .8, 3]) add(e.x + Math.sin(e.ry) * u, e.z + Math.cos(e.ry) * u, 1.6);
    for (const d of DOCKS) add(d.x, d.z, 2); for (const s of STOPS) if (s.curb) for (const p of s.sp) add(p.x, p.z);
    for (const P of PLACES) { const m = P.mark || P.B && (P.B.door || P.B.mark) || [0, 1.4]; for (const u of [0, 2.5, 5]) { const q = L2W(P, m[0], Math.max(m[1], 0) + u); add(q.x, q.z, 1.8); } }
    for (const p of DevUI.places()) if (!['Stops', 'Streets', 'Neighborhoods'].includes(p.c)) add(p.x, p.z, 2);
    const walk = (o, d) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 4 || o.isObject3D || ArrayBuffer.isView(o)) return; seen.add(o); if (typeof o.x === 'number' && typeof o.z === 'number') add(o.x, o.z); if (o instanceof Map) { for (const v of o.values()) walk(v, d + 1); return; } for (const k in o) if (typeof o[k] === 'object') walk(o[k], d + 1); };
    for (const o of [FRIENDS, LTS, BANKS, HOMES, INN, JOB85, SHIFTS, Tok.a, Bank.sites, Stomach.sites, Dungeon.door, CASES, SHARES]) walk(o, 0);
    // and a way from each to the pavement
    for (const [x, z] of [...L]) { const i = M.at(x, z); if (i < 0 || H[i] === K.ROAD) continue; const q = roadAt(x, z, 30); if (!q || !q.r.c) continue; const p = q.r.pos(q.s), l = Math.hypot(p.x - x, p.z - z) || 1, n = Math.ceil((l - q.r.w) / 1.2); if (l - q.r.w < 14) for (let k = 1; k < n; k++) L.push([x + (p.x - x) / l * k * 1.2, z + (p.z - z) / l * k * 1.2, 1.5]); }
    return L;
  }

  /* ---- blocks: land enclosed by streets ---- */
  function label() {
    const land = i => ![K.ROAD, K.WATER, K.OUT, K.RAIL, K.CUT].includes(H[i]), st = new Int32Array(W * D); let n = 0;
    for (let s = 0; s < W * D; s++) { if (id[s] || !land(s)) continue; n++; let p = 0; st[p++] = s; id[s] = n; const b = { n, a: 0, f: 0, l: 0, u0: W, u1: 0, v0: D, v1: 0, lots: [] }; while (p) { const i = st[--p], x = i % W, y = (i - x) / W; b.a++; if (free(i)) b.f++; if (H[i] === K.LOCAL) b.l++; b.u0 = Math.min(b.u0, x); b.u1 = Math.max(b.u1, x); b.v0 = Math.min(b.v0, y); b.v1 = Math.max(b.v1, y); for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < W - 1], [i - W, y > 0], [i + W, y < D - 1]]) if (ok && !id[j] && land(j)) { id[j] = n; st[p++] = j; } } blocks[n] = b; }
    for (const L of M.lots) { const i = M.at(L.x, L.z); if (i >= 0 && id[i]) blocks[id[i]].lots.push(L); }
    for (const b of blocks) if (b) { const h = new Map(); for (const L of b.lots) { let a = (L.ry + F) % (Math.PI / 2); if (a > Math.PI / 4) a -= Math.PI / 2; if (a < -Math.PI / 4) a += Math.PI / 2; const k = Math.round(a / .015); h.set(k, (h.get(k) || 0) + L.w * L.d); } let k = 0, v = 0; for (const [q, w] of h) if (w > v) { v = w; k = q; } let s = 0, w = 0; for (const L of b.lots) { let a = (L.ry + F) % (Math.PI / 2); if (a > Math.PI / 4) a -= Math.PI / 2; if (a < -Math.PI / 4) a += Math.PI / 2; if (Math.abs(a - k * .015) < .012) { s += a * L.w * L.d; w += L.w * L.d; } } b.rot = w ? s / w : 0; }
  }

  /* ---- the strip between a building and the pavement in front of it stays open ---- */
  function yards() {
    const run = (u, v, du, dv, m) => { const c = []; for (let t = .15; t <= m; t += Q * .8) { const i = cell(u + du * t, v + dv * t); if (i < 0) return; if (free(i)) { c.push(i); continue; } if (H[i] === K.ROAD || H[i] === K.LOCAL || H[i] === YARD) for (const k of c) H[k] = YARD; if (B[i] && !c.length && t < .5) continue; return; } };
    for (const L of M.lots) { const [u, v] = uv(L.x, L.z), a = L.ry + F, c = Math.cos(a), s = Math.sin(a); if (L.k === 'wing') continue; for (let p = -L.w / 2 + .1; p <= L.w / 2 - .1; p += Q * .8) run(u + p * c + L.d / 2 * s, v - p * s + L.d / 2 * c, s, c, L.k === 'infill' ? 2 : 5); }
    for (const b of PHL.fit) if (M.on(b.o[0], b.o[1])) { const g = b.g, n = g.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, [au, av] = uv(g[i * 2], g[i * 2 + 1]), [bu, bv] = uv(g[j * 2], g[j * 2 + 1]), l = Math.hypot(bu - au, bv - av); if (l < .5) continue; for (const k of [-1, 1]) for (let t = .1; t < l; t += Q * .8) run(au + (bu - au) * t / l, av + (bv - av) * t / l, (bv - av) / l * k, -(bu - au) / l * k, 3.6); } }
  }

  /* ---- one alley for each block that has none ---- */
  function alleys() {
    const n = 11, made = []; // cells across: 2.75 units
    for (const b of blocks) if (b && b.a * Q * Q > 850 && b.l * Q * Q < 45 && b.f * Q * Q > 90) {
      let best = null; for (const dir of [0, 1]) { const [a0, a1, c0, c1] = dir ? [b.u0, b.u1, b.v0, b.v1] : [b.v0, b.v1, b.u0, b.u1], at = (a, c) => dir ? c * W + a : a * W + c, open = i => free(i) || H[i] === YARD;
        // which cells of each line across are open, then the longest run that reaches a street
        for (let c = c0 + Math.round((c1 - c0) * .22); c < c1 - (c1 - c0) * .22 - n; c += 2) { const ok = []; for (let a = a0; a <= a1; a++) { let o = 1, inb = 0; for (let k = 0; k < n; k += 2) { const i = at(a, c + k); if (id[i] === b.n) { inb = 1; if (!open(i)) { o = 0; break; } } } ok.push(inb ? o : 2); }
          let i0 = 0, i1 = ok.length - 1; while (ok[i0] === 2) i0++; while (ok[i1] === 2) i1--; let p = i0, q = i1; while (p <= i1 && ok[p] === 1) p++; while (q >= p && ok[q] === 1) q--; const x = p - i0, y = p > i1 ? 0 : i1 - q, whole = p > i1, len = Math.max(x, y), mid = Math.abs(c + n / 2 - (c0 + c1) / 2) / (c1 - c0), score = (whole ? 1.6 : 1) * len / (i1 - i0 + 1) - mid * .7; if (len * Q > 9 && (!best || score > best.score)) best = { score, dir, c, from: a0 + (whole || x >= y ? i0 : q + 1), to: a0 + (whole ? i1 : x >= y ? p - 1 : i1), whole, at }; } }
      if (!best) continue; for (let a = best.from; a <= best.to; a++) for (let k = 0; k < n; k++) { const i = best.at(a, best.c + k); if (id[i] === b.n && (free(i) || H[i] === YARD)) H[i] = K.ALLEY; } b.alley = best; made.push(best); }
    return made;
  }

  /* ---- the biggest free rectangle in a grid, sides at least lo and hi cells ---- */
  function biggest(G, w, h, lo, hi, cap = 1e9) {
    const up = new Int32Array(w + 1), sx = new Int32Array(w + 2), sh = new Int32Array(w + 2); let best = null, ba = 0;
    for (let y = 0; y < h; y++) { const r = y * w; let n = 0; for (let x = 0; x <= w; x++) { up[x] = x < w && G[r + x] ? up[x] + 1 : 0; let s = x; while (n && sh[n - 1] >= up[x]) { n--; const hh = sh[n], ww = x - sx[n]; s = sx[n]; const a = Math.min(hh, cap) * Math.min(ww, cap); if (a > ba && Math.min(ww, hh) >= lo && Math.max(ww, hh) >= hi) { ba = a; best = [sx[n], y - hh + 1, x, y + 1]; } } if (up[x]) { sx[n] = s; sh[n++] = up[x]; } } }
    return best;
  }

  /* ---- how each part of town is built ---- */
  const ZONES = { core: { w: [9, 19], d: [12, 20], m: [9, 18] }, mixed: { w: [5, 11.5], d: [10, 16], m: [6.5, 14] }, old: { w: [5.4, 9.5], d: [11, 17], m: [6, 12] }, low: { w: [4.6, 7], d: [8.5, 12], m: [5, 9.5] } };
  const zone = (x, z) => { const [u, v] = uv(x, z), n = hoodAt(x, z).n; if (n === 'Society Hill' || n === 'Bella Vista' || n === 'Graduate Hospital') return 'low'; if (n === 'Old City') return u < 395 && v < 60 ? 'mixed' : 'old'; if (n === 'Washington Square West' && v > 185 || n === 'Rittenhouse' && v > 170 || n === 'Midtown Village' && v > 200) return 'low'; if (v > -100 && v < 95 && u < 330) return 'core'; if (n === 'Logan Square' && u > -330) return 'core'; return 'mixed'; };

  /* ---- fill one block at one angle ---- plot: only on these cells, and a plot with a street in front and a lane behind may be shallow */
  function fill(b, rot, band, small, plot) {
    const c = Math.cos(rot), s = Math.sin(rot), cu = U0 + (b.u0 + b.u1 + 1) / 2 * Q, cv = V0 + (b.v0 + b.v1 + 1) / 2 * Q, hu = (b.u1 - b.u0 + 1) * Q / 2, hv = (b.v1 - b.v0 + 1) * Q / 2, ha = Math.abs(hu * c) + Math.abs(hv * s) + Q, hb = Math.abs(hu * s) + Math.abs(hv * c) + Q, w = Math.ceil(ha * 2 / Q), h = Math.ceil(hb * 2 / Q), G = new Uint8Array(w * h);
    const to = (a, d) => [cu + a * c + d * s, cv - a * s + d * c], cellAt = (a, d) => cell(...to(a, d)), A0 = -ha, B0 = -hb;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = cellAt(A0 + (x + .5) * Q, B0 + (y + .5) * Q); if (i >= 0 && id[i] === b.n && free(i) && (!band || band(i)) && (!plot || plot(i))) G[y * w + x] = 1; }
    const R = new RNG(b.n * 977 + (band ? 5 : 0) + (small ? 31 : 0) + 11), take = r => { for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) G[y * w + x] = 0; };
    // what lies along each side: 0 front (+d) 1 right (+a) 2 back 3 left. Share of street, and of lane or alley
    const sides = q => [0, 1, 2, 3].map(k => { const L = k % 2 ? q[3] - q[1] : q[2] - q[0], n = Math.max(3, Math.ceil(L / .5)); let st = 0, ln = 0, bl = 0; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = k === 1 ? 0 : k === 3 ? 0 : lerp(q[0], q[2], t), y = k % 2 ? lerp(q[1], q[3], t) : 0; let hit = 0; for (const o of [.3, .6]) { const j = k === 0 ? cellAt(x, q[3] + o) : k === 2 ? cellAt(x, q[1] - o) : k === 1 ? cellAt(q[2] + o, y) : cellAt(q[0] - o, y); if (j < 0) continue; if (H[j] === K.ROAD) hit = 1; else if (!hit && (H[j] === K.LOCAL || H[j] === K.ALLEY)) hit = 2; else if (!hit && B[j]) hit = 3; } if (hit === 1) st++; else if (hit === 2) ln++; else if (hit === 3) bl++; } return { st: st / n, ln: ln / n, bl: bl / n, L }; });
    const emit = (q, S, k, kind) => { const [a, d] = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], [u, v] = to(a, d), [x, z] = xz(u, v), W2 = q[2] - q[0], D2 = q[3] - q[1], ry = -F + rot + k * Math.PI / 2, o = { x, z, w: k % 2 ? D2 : W2, d: k % 2 ? W2 : D2, ry, kind, side: S[k], S, b: b.n, n: out.length }; out.push(o); M.box(x, z, o.w / 2, o.d / 2, ry, i => { if (free(i)) B[i] = 3; }); };
    // q is [a0, d0, a1, d1] in units
    const part = (q, deep = 0) => { const S = sides(q), w2 = q[2] - q[0], d2 = q[3] - q[1]; let k = -1, e = .45; for (let i = 0; i < 4; i++) if (S[i].st * (.6 + S[i].L * .02) > e) { e = S[i].st * (.6 + S[i].L * .02); k = i; } let kind = 'street'; if (k < 0) { e = .5; for (let i = 0; i < 4; i++) if (S[i].ln > e) { e = S[i].ln; k = i; } kind = 'lane'; } if (k < 0) { kind = 'mid'; k = w2 >= d2 ? 0 : 1; }
      const mx = to((q[0] + q[2]) / 2, (q[1] + q[3]) / 2), Z = ZONES[zone(...xz(...mx))], along = k % 2 ? d2 : w2, back = k % 2 ? w2 : d2, cut = (ax, t) => ax ? [[q[0], q[1], q[2], t], [q[0], t, q[2], q[3]]] : [[q[0], q[1], t, q[3]], [t, q[1], q[2], q[3]]];
      if (deep > 7) return emit(q, S, k, kind);
      if (kind === 'mid') { const m = R.r(...Z.m), big = Math.max(w2, d2); if (big > Math.max(m, Z.m[0]) * 1.35 && big > 8) { const ax = d2 > w2 ? 1 : 0, n = Math.max(2, Math.round(big / m)), t = (ax ? q[1] : q[0]) + big / n * R.r(.82, 1.18); return cut(ax, t).forEach(p => part(p, deep + 1)); } return emit(q, S, k, kind); }
      const dm = kind === 'lane' ? R.r(6, 9.5) : R.r(...Z.d); if (back > dm + 5.5) { const t = k === 0 ? q[3] - dm : k === 2 ? q[1] + dm : k === 1 ? q[2] - dm : q[0] + dm; return cut(k % 2 ? 0 : 1, t).forEach(p => part(p, deep + 1)); }
      const wm = kind === 'lane' ? R.r(4.4, 7) : R.r(...Z.w); if (along > wm * 1.45 && along > (kind === 'lane' ? 8 : 9)) { const n = Math.max(2, Math.round(along / wm)), t = (k % 2 ? q[1] : q[0]) + along / n * R.r(.86, 1.14); return cut(k % 2 ? 1 : 0, t).forEach(p => part(p, deep + 1)); }
      emit(q, S, k, kind); };
    const unit = r => [A0 + r[0] * Q, B0 + r[1] * Q, A0 + r[2] * Q, B0 + r[3] * Q]; let n = 0;
    if (!small) for (const [lo, hi] of band ? [[16, 18]] : [[24, 24], [16, 18], [12, 14]]) for (let i = 0; i < 90; i++) { const r = biggest(G, w, h, lo, hi, band ? 60 : 1e9); if (!r) break; take(r); const q = unit(r), S = sides(q), thin = Math.min(q[2] - q[0], q[3] - q[1]);
      // a shallow strip along the street is a forecourt, not a plot
      if (S.some((e, k) => e.st > .5 && (k % 2 ? q[2] - q[0] : q[3] - q[1]) < 3.4 && !(plot && S[(k + 2) % 4].ln + S[(k + 2) % 4].st > .6))) continue; part(q); n++; }
    else for (let i = 0; i < 160; i++) { const r = biggest(G, w, h, 2, 10, 60); if (!r) break; take(r); const q = unit(r), S = sides(q), w2 = q[2] - q[0], d2 = q[3] - q[1], t = Math.min(w2, d2), L = Math.max(w2, d2), ends = w2 < d2 ? [0, 2] : [1, 3], long = w2 < d2 ? [1, 3] : [0, 2]; if (t > 3.6 || w2 * d2 < 1.1) { if (t > 3.6) part(q); continue; }
      // a strip along the street beside a blank side wall: the building behind it reaches out to the lot line
      const lk = long.find(k => S[k].st > .35) ?? long.find(k => S[k].ln > .5); if (lk !== undefined) { if (t >= 1.25 && L >= 3) { const m = Math.max(1, Math.round(L / R.r(5, 10))); for (let j = 0; j < m; j++) { const a = j / m, z = (j + 1) / m, p = lk % 2 ? [q[0], lerp(q[1], q[3], a), q[2], lerp(q[1], q[3], z)] : [lerp(q[0], q[2], a), q[1], lerp(q[0], q[2], z), q[3]]; emit(p, sides(p), lk, 'ext'); } } continue; }
      const e = ends.map(k => [S[k].st * 2 + S[k].ln, k]).sort((a, b) => b[0] - a[0])[0]; if (e[0] > .4) { const k = e[1], m = Math.min(L, R.r(4.5, 9)), p = k === 0 ? [q[0], q[3] - m, q[2], q[3]] : k === 2 ? [q[0], q[1], q[2], q[1] + m] : k === 1 ? [q[2] - m, q[1], q[2], q[3]] : [q[0], q[1], q[0] + m, q[3]]; emit(p, sides(p), k, 'gap'); if (L - m > 3 && t >= 1.25) { const o = k === 0 ? [q[0], q[1], q[2], q[3] - m] : k === 2 ? [q[0], q[1] + m, q[2], q[3]] : k === 1 ? [q[0], q[1], q[2] - m, q[3]] : [q[0] + m, q[1], q[2], q[3]]; emit(o, sides(o), k, 'back'); } } else if (t >= 1.25) emit(q, S, ends[0], 'back'); }
  }
  /* streets that cut across the grid: the plots along them stand square to the street */
  function slanted(b) {
    const near = new Map(); for (let j = b.v0; j <= b.v1; j += 3) for (let i = b.u0; i <= b.u1; i += 3) { const n = j * W + i; if (id[n] !== b.n || !free(n)) continue; const [x, z] = xz(U0 + (i + .5) * Q, V0 + (j + .5) * Q), q = roadAt(x, z, 22); if (!q || !q.r.c || q.d > q.r.w + SW + 14) continue; let a = (q.r.ang(q.s) + F) % (Math.PI / 2); if (a > Math.PI / 4) a -= Math.PI / 2; if (a < -Math.PI / 4) a += Math.PI / 2; if (Math.abs(a - b.rot) < .07) continue; const k = Math.round(a / .05); let e = near.get(k); if (!e) near.set(k, e = { n: 0, a: 0 }); e.n++; e.a += a; }
    return [...near.values()].filter(e => e.n > 60).map(e => e.a / e.n);
  }
  const bandOf = a => i => { const x = i % W, y = (i - x) / W, [X, Z] = xz(U0 + (x + .5) * Q, V0 + (y + .5) * Q), q = roadAt(X, Z, 22); if (!q || !q.r.c || q.d > q.r.w + SW + 13) return false; let k = (q.r.ang(q.s) + F) % (Math.PI / 2); if (k > Math.PI / 4) k -= Math.PI / 2; if (k < -Math.PI / 4) k += Math.PI / 2; return Math.abs(k - a) < .06; };
  function run(only) {
    for (const b of blocks) if (b && b.f * Q * Q > 6 && (!only || only.includes(b.n))) { for (const a of slanted(b)) fill(b, a, bandOf(a)); fill(b, b.rot); fill(b, b.rot, null, 1); }
    return out;
  }
  /* last, so that nothing built before changes: the ground a small street holds for its own houses */
  function own() { const mine = new Uint8Array(W * D), S = new Set(); for (let i = 0; i < W * D; i++) if (H[i] === K.OWN) { H[i] = 0; if (id[i]) { mine[i] = 1; S.add(id[i]); } } for (const n of S) fill(blocks[n], blocks[n].rot, null, 0, i => mine[i]); }
  /* what is left between a street and a lane, too thin for any house. Hedges go there (alleys.js). [x, z, x, z, depth] */
  function beds() {
    const way = i => H[i] === K.ROAD || H[i] === K.LOCAL, open = i => !B[i] && (!H[i] || H[i] === YARD), T = new Uint8Array(W * D), L = [];
    for (const [n1, n2, at] of [[W, D, (a, b) => b * W + a], [D, W, (a, b) => a * W + b]]) for (let b = 0; b < n2; b++) for (let a = 0, s = 0; a < n1; a++) { if (open(at(a, b))) continue; if (s && a - s > 3 && a - s < 15 && way(at(s - 1, b)) && way(at(a, b))) for (let k = s; k < a; k++) T[at(k, b)] = 1; s = a + 1; }
    for (let i = 0; i < 99; i++) { const r = biggest(T, W, D, 4, 22); if (!r) break; for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) T[y * W + x] = 0; const [a, b, c, d] = [U0 + r[0] * Q, V0 + r[1] * Q, U0 + r[2] * Q, V0 + r[3] * Q], wide = c - a > d - b, m = wide ? (b + d) / 2 : (a + c) / 2; L.push([...(wide ? xz(a, m) : xz(m, b)), ...(wide ? xz(c, m) : xz(m, d)), Math.min(c - a, d - b)]); }
    return L;
  }

  /* ---- from cells to exact walls ---- */
  const G = new Map(), CS = 16, put = e => { const r = Math.hypot(e.w, e.d) / 2; e.ca = Math.cos(e.ry); e.sa = Math.sin(e.ry); for (let i = Math.floor((e.x - r) / CS); i <= Math.floor((e.x + r) / CS); i++) for (let j = Math.floor((e.z - r) / CS); j <= Math.floor((e.z + r) / CS); j++) { const k = i * 8192 + j; if (!G.has(k)) G.set(k, []); G.get(k).push(e); } };
  const inPoly = (g, x, z) => { let o = false; for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) if (g[i + 1] > z !== g[j + 1] > z && x < (g[j] - g[i]) * (z - g[i + 1]) / (g[j + 1] - g[i + 1]) + g[i]) o = !o; return o; };
  /* the building at this point, other than e */
  const whose = (x, z, e) => { for (const q of G.get(Math.floor(x / CS) * 8192 + Math.floor(z / CS)) || []) { if (q === e) continue; if (q.g) { if (inPoly(q.g, x, z)) return q; continue; } const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.ca - dz * q.sa) < q.w / 2 && Math.abs(dx * q.sa + dz * q.ca) < q.d / 2) return q; } return null; };
  /* how far the pavement is from this point, less than nothing: the point is on it */
  const toStreet = (x, z) => { let b = 1e9; const ci = Math.floor(x / FC), cj = Math.floor(z / FC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const S of FH.get((ci + i) * 8192 + cj + j) || []) { const q = ROADS[S[0]]; if (q.gone) continue; const ex = S[3] - S[1], ez = S[4] - S[2], t = clamp(((x - S[1]) * ex + (z - S[2]) * ez) / (ex * ex + ez * ez || 1)); b = Math.min(b, Math.hypot(x - S[1] - ex * t, z - S[2] - ez * t) - q.w - (q.c || q.xt ? SW : 1)); } return b; };
  const toLane = (x, z) => { const q = District.near(x, z, 1.6); return q ? q.d - q.r.w - (q.r.kind === 'alley' ? .16 : .56) : 1e9; };
  const local = (o, a, b) => [o.x + Math.cos(o.ry) * a + Math.sin(o.ry) * b, o.z - Math.sin(o.ry) * a + Math.cos(o.ry) * b];
  /* landmarks and their surroundings. Towers have a strip around them too, but buildings may stand against those */
  let keeps; const kept = (x, z) => { if (!keeps) { const t = new Set(PHL.fit.map(b => b.o[0].toFixed(2) + ',' + b.o[1].toFixed(2))); keeps = KEEP.filter(k => k.own === undefined && M.on(k.x, k.z, 60) && !t.has(k.x.toFixed(2) + ',' + k.z.toFixed(2))); } return keeps.some(k => { const dx = x - k.x, dz = z - k.z; return Math.abs(dx * k.c - dz * k.s) < k.w && Math.abs(dx * k.s + dz * k.c) < k.d; }); };
  /* push each wall out until it meets the neighbor, or back to the lot line */
  function settle(o) {
    const R = new RNG(o.n * 31 + 7); o.touch = [[], [], [], []];
    for (const k of [1, 3, 2, 0]) {
      const wide = k % 2 ? o.d : o.w, n = Math.max(3, Math.ceil(wide / .6)), P = [], N = [[0, 1], [1, 0], [0, -1], [-1, 0]][k]; for (let i = 0; i < n; i++) { const t = ((i + .5) / n - .5) * (wide - .1); P.push(k % 2 ? [N[0] * o.w / 2, t] : [t, N[1] * o.d / 2]); }
      const from = (f, m) => { let b = 9; for (const p of P) { const v = f(...local(o, ...p)); if (v < m && v - f(...local(o, p[0] + N[0] * .3, p[1] + N[1] * .3)) > .15) b = Math.min(b, v); } return b; }, ms = from(toStreet, .7), ml = from(toLane, .5); let e = 0;
      if (ms < 9) e = ms - (k ? .02 : pick(R, [.04, .04, .1, .16, .24])); if (ml < 9) e = Math.min(ms < 9 ? e : 9, ml - .06);
      if (ms === 9 && ml === 9) { let hit = 0, lo = 9, hi = 0; const who = new Map(); for (const p of P) for (let t = 0; t <= .52; t += .04) { const q = whose(...local(o, p[0] + N[0] * t, p[1] + N[1] * t), o); if (q) { hit++; lo = Math.min(lo, t); hi = Math.max(hi, t); who.set(q, (who.get(q) || 0) + 1); break; } }
        if (hit) { if (hit > n * .2) for (e = Math.min(hi, lo + .14) + .03; e > .001; e -= .06) if (P.every(p => { const [x, z] = local(o, p[0] + N[0] * e, p[1] + N[1] * e), h = M.at(x, z); return h >= 0 && toStreet(x, z) > .01 && toLane(x, z) > .02 && (!H[h] || [YARD, K.ROAD, K.LOCAL].includes(H[h])); })) break; if (e < .001) e = 0; o.touch[k] = [...who].sort((a, b) => b[1] - a[1]).map(q => q[0]); } }
      if (!e) continue; e = Math.max(-.6, Math.min(.55, e)); const [x, z] = local(o, N[0] * e / 2, N[1] * e / 2); o.x = x; o.z = z; if (k % 2) o.w += e; else o.d += e;
    }
  }
  /* streets, tracks, water, landmarks and quest spots, tested on the finished footprint */
  function bad(o, sp) {
    const nu = Math.max(2, Math.ceil(o.w / .9)), nv = Math.max(2, Math.ceil(o.d / .9)); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [x, z] = local(o, (i / nu - .5) * o.w, (j / nv - .5) * o.d); if (toStreet(x, z) < 0) return 'street'; if (toLane(x, z) < 0) return 'lane'; if (isWater(x, z) || inPark(x, z)) return 'green'; if (kept(x, z)) return 'place'; if (overCut(x, z, 1)) return 'cut'; const t = nearTrack(x, z, 12); if (t && (t.d < (t.y > 3 ? 9.7 : 7.2) && t.y > .3 || t.y < .4 && t.d < 8)) return 'track'; }
    const L = { x: o.x, z: o.z, w: o.w, d: o.d, ry: o.ry, h: o.h || 9, r: 0, s: 0, sd: 1, f: 0 }; if (lotInRoad(L)) return 'road'; if (lotOnRail(L)) return 'rail'; const c = Math.cos(o.ry), s = Math.sin(o.ry), pad = Math.min(o.w, o.d) < 3 ? .7 : 1.3; if (sp.some(([x, z]) => { const a = x - o.x, b = z - o.z; return Math.abs(a * c - b * s) < o.w / 2 + pad && Math.abs(a * s + b * c) < o.d / 2 + pad; })) return 'spot';
    if (terrMax(o) - terrMin(o.x, o.z, o.w, o.d, o.ry) > 6) return 'steep'; return null;
  }
  const terrMax = o => Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => terr(...local(o, a * o.w / 2, b * o.d / 2))));

  /* ---- height, front and color ---- */
  const PAL = { brick: ['#8f4a3a', '#99513f', '#84453a', '#a35c47', '#9a6350', '#8b5747', '#a4614c', '#7d5146', '#b28068'], cc: ['#c2b49b', '#a89a86', '#b98d75', '#d0c8b8', '#bcae96', '#9d9384'], stone: ['#8d877c', '#9a9182', '#7e7a72', '#a59a88', '#b0a48f'], glass: ['#7d8f9a', '#8aa0b0', '#5f7280', '#6f8790', '#748896'], modern: ['#8c9296', '#5f666b', '#b5a68e', '#6d5f54', '#c9c5bb'], loft: ['#8b5747', '#7d5146', '#94786a', '#8a8f92', '#994e36'] };
  const FLOOR = { 0: 3.05, 1: 3.05, 2: 3.8, 3: 3.7, 4: 3.6, 5: 3.05, 6: 3.05, 7: 3.05, 8: 3.05, 9: 3.05 }, BAY = { 2: 4.2, 3: 1.7, 4: 2.1 };
  function dress(o) {
    const R = new RNG(Math.round(o.x * 10) * 31 + Math.round(o.z * 10) * 7 + 5), z = zone(o.x, o.z), a = o.w * o.d, thin = Math.min(o.w, o.d), side = [...o.touch[1], ...o.touch[3]].filter(q => q.h), back = o.touch[2].filter(q => q.h), all = [...side, ...back, ...o.touch[0].filter(q => q.h)], use = LandUse.type(o.x, o.z), p = R.f(); let h, st, pal;
    const r = (a, b) => R.r(a, b), low = z === 'low', core = z === 'core', old = z === 'old';
    if (o.kind === 'gap') { const m = all.length ? Math.min(...all.map(q => q.h)) : 7; h = Math.max(2.7, Math.min(15, m * r(.45, .93))); }
    else if (o.kind === 'back') h = R.chance(.55) ? r(2.8, 4.4) : r(5, 8);
    else if (o.kind === 'ext') { const q = back[0] || side[0]; h = q ? q.g ? r(8, 15) : R.chance(.65) ? q.h - r(.08, .3) : Math.max(3.6, q.h - 3.05 * R.i(1, 2)) : r(6, 12); if (q && !q.g) { st = q.st; o.col = q.col; } }
    else if (o.kind === 'mid') h = core ? thin > 8 && p < .42 ? r(16, 36) : r(6, 16) : low ? r(3.4, 8) : old ? r(5, 14) : thin > 8.5 && p < .1 ? r(18, 30) : r(4, 14);
    else if (o.kind === 'lane') h = core ? r(7, 17) : low ? r(6, 10) : r(6.4, 13.5);
    else h = core ? thin > 8.5 && a > 95 ? p < .34 ? r(27, 62) : p < .7 ? r(16, 27) : r(10, 16) : r(9, 21) : low ? r(6.6, 13) : old ? r(9.6, 19.5) : thin > 8 && p < .13 ? r(25, 44) : p < .55 ? r(12.5, 21) : r(9, 13);
    if (use === 'industrial' && h < 24) st ??= 2;
    if (st === undefined) st = h > 23 ? pick(R, [3, 3, 4, 4, 4, 7, 2]) : h > 15 ? pick(R, core ? [4, 4, 2, 0, 8, 7, 3] : [2, 4, 0, 8, 0, 7]) : core ? pick(R, [0, 2, 4, 8, 0, 7]) : old ? pick(R, [0, 2, 0, 8, 6, 2]) : low ? pick(R, [0, 0, 6, 0, 8, 7]) : pick(R, [0, 0, 2, 8, 0, 7, 6]);
    if (o.kind === 'street' && h < 21 && o.w >= 4.9 && !['residential', 'institution'].includes(use) && R.chance(low ? .3 : .62)) st = 1;
    if (o.kind === 'back' || o.kind === 'gap' && o.w < 2.2) st = 9;
    pal = st === 3 ? PAL.glass : st === 4 ? PAL.cc : st === 2 ? PAL.loft : st === 7 ? PAL.modern : st === 8 ? PAL.stone : R.chance(low || old ? .88 : .7) ? PAL.brick : PAL.cc; o.col ??= pick(R, pal);
    // whole bays across the front and whole floors up it
    const bw = BAY[st] || 2.8, nb = Math.max(1, Math.round(o.w / bw)); let k = st === 9 ? 1 : Math.max(.78, Math.min(1.25, o.w / (nb * bw))); if (o.kind === 'mid' || o.kind === 'ext') k = 1; const fh = FLOOR[st] * k, fl = Math.max(1, Math.round((h - .5) / fh)); if (o.kind !== 'ext' && o.kind !== 'back' && !(o.kind === 'gap' && st === 9)) h = fl * fh + .55 * k;
    for (let i = 0; i < 9 && all.some(q => Math.abs(q.h - h) < .07); i++) h += .11; // two roofs at one height would flicker where they meet
    o.h = R2(h); o.st = st; o.k = R2(k); o.fl = fl; o.lit = R2(r(.18, .62)); o.use = use; o.zone = z;
  }
  /* turns the packed cells into finished buildings */
  function finish(sp) {
    for (const L of M.lots) put({ x: L.x, z: L.z, w: L.w, d: L.d, ry: L.ry, h: L.h, st: L.st, col: L.c, old: L }); for (const b of PHL.fit) if (M.on(b.o[0], b.o[1], 40)) put({ x: b.o[0], z: b.o[1], w: b.o[2] * 2, d: b.o[3] * 2, ry: b.o[4], h: b.h, g: b.g });
    for (const o of out) put(o); const lost = {}, S = new Map(); for (const p of sp) { const k = Math.floor(p[0] / 40) * 8192 + Math.floor(p[1] / 40); if (!S.has(k)) S.set(k, []); S.get(k).push(p); } const by = o => { const L = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) L.push(...S.get((Math.floor(o.x / 40) + i) * 8192 + Math.floor(o.z / 40) + j) || []); return L; };
    const order = { street: 0, lane: 1, mid: 2, ext: 3, gap: 4, back: 5 }; out.sort((a, b) => order[a.kind] - order[b.kind] || a.n - b.n);
    const G2 = [...out]; for (const o of G2) settle(o);
    for (const o of G2) { let why = null; for (let i = 0; i < 4; i++) { why = bad(o, by(o)); if (!why) break; if (i === 3 || Math.min(o.w, o.d) < 2.2) break; o.w -= .5; o.d -= .5; } if (why) { o.gone = why; lost[why] = (lost[why] || 0) + 1; } }
    for (const o of G2) if (!o.gone) { o.touch = o.touch.map(t => t.filter(q => !q.gone)); dress(o); }
    out.length = 0; out.push(...G2.filter(o => !o.gone)); return { lost, bad: G2.filter(o => o.gone) };
  }
  return { spots, label, yards, alleys, run, own, beds, finish, out, blocks, id, zone, cell, free, YARD, R2, pick, whose, toStreet, toLane, local };
})();
