/* Step 1, in the page (open the game with /?nomid first): a fine map of Center City, turned to line up with its street grid.
   H says why nothing can be built on a cell, B where a building already stands. Everything later reads these two. */
window.MidMap = (() => {
  // the grid leans this much. U runs east along the streets, V south. Vine Street to South Street, the Schuylkill to the Delaware
  const F = .1614, cf = Math.cos(F), sf = Math.sin(F), Q = .25, U0 = -560, U1 = 700, V0 = -187, V1 = 295, W = Math.round((U1 - U0) / Q), D = Math.round((V1 - V0) / Q);
  const uv = (x, z) => [x * cf + z * sf, -x * sf + z * cf], xz = (u, v) => [u * cf - v * sf, u * sf + v * cf];
  const H = new Uint8Array(W * D), B = new Uint8Array(W * D);
  // middle of the Schuylkill: nothing west of it
  const WEST = [[-187, -402], [-110, -424], [-20, -436], [60, -462], [130, -502], [190, -560], [300, -640]], west = v => { let i = 1; while (i < WEST.length - 1 && v > WEST[i][0]) i++; const [a, b] = WEST[i - 1], [c, d] = WEST[i]; return b + (v - a) / (c - a) * (d - b); };
  const ROAD = 1, LOCAL = 2, WATER = 3, PARK = 4, RAIL = 5, CUT = 6, PLACE = 7, SPOT = 8, OUT = 9, ALLEY = 10, OWN = 12;
  // cells inside a turned box, half sizes hw and hd
  const box = (x, z, hw, hd, ry, f) => { const [u, v] = uv(x, z), a = ry + F, c = Math.cos(a), s = Math.sin(a), ru = Math.abs(hw * c) + Math.abs(hd * s), rv = Math.abs(hw * s) + Math.abs(hd * c); for (let j = Math.max(0, Math.floor((v - rv - V0) / Q)); j <= Math.min(D - 1, Math.floor((v + rv - V0) / Q)); j++) for (let i = Math.max(0, Math.floor((u - ru - U0) / Q)); i <= Math.min(W - 1, Math.floor((u + ru - U0) / Q)); i++) { const p = U0 + (i + .5) * Q - u, q = V0 + (j + .5) * Q - v; if (Math.abs(p * c - q * s) <= hw && Math.abs(p * s + q * c) <= hd) f(j * W + i); } };
  // cells within r of a line
  const line = (ax, az, bx, bz, r, f) => { const [a, b] = uv(ax, az), [c, d] = uv(bx, bz), e = c - a, g = d - b, l = e * e + g * g || 1; for (let j = Math.max(0, Math.floor((Math.min(b, d) - r - V0) / Q)); j <= Math.min(D - 1, Math.floor((Math.max(b, d) + r - V0) / Q)); j++) for (let i = Math.max(0, Math.floor((Math.min(a, c) - r - U0) / Q)); i <= Math.min(W - 1, Math.floor((Math.max(a, c) + r - U0) / Q)); i++) { const p = U0 + (i + .5) * Q - a, q = V0 + (j + .5) * Q - b, t = clamp((p * e + q * g) / l); if ((p - e * t) ** 2 + (q - g * t) ** 2 <= r * r) f(j * W + i); } };
  const poly = (g, f) => { const p = []; for (let i = 0; i < g.length; i += 2) p.push(uv(g[i], g[i + 1])); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [u, v] of p) { a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); } for (let j = Math.max(0, Math.floor((c - V0) / Q)); j <= Math.min(D - 1, Math.floor((d - V0) / Q)); j++) for (let i = Math.max(0, Math.floor((a - U0) / Q)); i <= Math.min(W - 1, Math.floor((b - U0) / Q)); i++) { const u = U0 + (i + .5) * Q, v = V0 + (j + .5) * Q; let o = false; for (let k = 0, m = p.length - 1; k < p.length; m = k++) if (p[k][1] > v !== p[m][1] > v && u < (p[m][0] - p[k][0]) * (v - p[k][1]) / (p[m][1] - p[k][1]) + p[k][0]) o = !o; if (o) f(j * W + i); } };
  const on = (x, z, m = 0) => { const [u, v] = uv(x, z); return u > west(v) - m && u < U1 + m && v > V0 - m && v < V1 + m; };
  const at = (x, z) => { const [u, v] = uv(x, z), i = Math.floor((u - U0) / Q), j = Math.floor((v - V0) / Q); return i >= 0 && i < W && j >= 0 && j < D ? j * W + i : -1; };
  const lots = [], tiles = new Map();
  function build(spots) {
    const set = k => i => { if (!H[i]) H[i] = k; };
    // every tile that reaches into the area, planned without drawing it
    for (let i = Math.floor(-700 / TILE); i <= Math.floor(760 / TILE); i++) for (let j = Math.floor(-330 / TILE); j <= Math.floor(460 / TILE); j++) { let T = Tiles.get(tkey(i, j)); if (!T) { T = planTile(i, j); T.colO.forEach(rmCol); } tiles.set(tkey(i, j), T); for (const L of T.lots) if (on(L.x, L.z, 40)) lots.push(L); }
    // streets with their pavement. A little more at the ends and corners of small ones, where cars swing round
    for (const [ri, r] of ROADS.entries()) if (!r.gone) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; if (!on(...a, 60) && !on(...b, 60) && !on((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 60)) continue; line(...a, ...b, r.w + (r.c || r.xt ? SW : 1) + .08, set(ROAD)); }
    for (const r of District.roads) { const e = r.w + (r.kind === 'alley' ? .16 : .56) + .08; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; if (on(...a, 20) || on(...b, 20)) line(...a, ...b, e, set(LOCAL)); } if (r.kind !== 'walk') for (const p of [r.p[0], r.p[r.p.length - 1]]) if (on(...p, 20)) line(...p, ...p, e + .5, set(LOCAL)); }
    // land and water, tracks and cuts, half a unit at a time
    for (let j = 0; j < D; j += 2) for (let i = 0; i < W; i += 2) { const u = U0 + (i + 1) * Q, v = V0 + (j + 1) * Q, [x, z] = xz(u, v); let k = 0; if (u < west(v)) k = OUT; else if (isWater(x, z) || isWater(x + 1, z) || isWater(x - 1, z) || isWater(x, z + 1) || isWater(x, z - 1)) k = WATER; else if (inPark(x, z) || LandUse.type(x, z) === 'open') k = PARK; else if (overCut(x, z, 1.1)) k = CUT; else { const t = nearTrack(x, z, 12); if (t && (t.d < (t.y > 3 ? 9.7 : 7.2) && t.y > .3 || t.y < .4 && t.d < 8)) k = RAIL; } if (k) for (const n of [0, 1, W, W + 1]) if (!H[j * W + i + n]) H[j * W + i + n] = k; }
    // landmarks and what stands beside them; the outlines of the towers themselves count as buildings.
    // OWN: ground a small street holds for its own houses (own, fixes.js), built on last
    const tow = new Set(); for (const b of PHL.fit) tow.add(b.o[0].toFixed(2) + ',' + b.o[1].toFixed(2));
    for (const k of KEEP) if (on(k.x, k.z, 40) && !tow.has(k.x.toFixed(2) + ',' + k.z.toFixed(2))) box(k.x, k.z, k.w, k.d, Math.atan2(k.s, k.c), set(k.own === undefined ? PLACE : OWN));
    for (const o of new Set([].concat(...COL.values()))) if (on(o.x, o.z, 40) && o.y0 < -1e8 && !['lot', 'car', 'prop', 'tower', 'rail', 'jam', 'near'].includes(o.tag)) box(o.x, o.z, o.w + .15, o.d + .15, Math.atan2(o.s, o.c), set(PLACE));
    for (const b of PHL.fit) if (on(b.o[0], b.o[1], 40)) poly(b.g, i => { B[i] = 2; });
    for (const L of lots) box(L.x, L.z, L.w / 2, L.d / 2, L.ry, i => { B[i] = 1; });
    for (const [x, z, r] of spots) if (on(x, z, 10)) line(x, z, x, z, r, i => { if (!H[i] || H[i] === PLACE || H[i] === OWN) H[i] = SPOT; });
  }
  const paint = async (name, mark) => { const c = document.createElement('canvas'), k = 2; c.width = W / k; c.height = D / k; const g = c.getContext('2d'), m = g.createImageData(c.width, c.height), P = [[250, 236, 90], [66, 66, 70], [120, 116, 112], [60, 120, 190], [70, 160, 70], [190, 60, 200], [25, 25, 35], [230, 130, 40], [255, 0, 90], [200, 210, 220], [90, 200, 200], [214, 205, 160]]; for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const q = j * k * W + i * k, C = mark && mark[q] ? mark[q] === 1 ? [30, 90, 210] : [30 + mark[q] * 37 % 120, 110 + mark[q] * 53 % 110, 210] : B[q] ? B[q] === 2 ? [110, 60, 90] : [150, 72, 56] : P[H[q]], o = (j * c.width + i) * 4; m.data[o] = C[0]; m.data[o + 1] = C[1]; m.data[o + 2] = C[2]; m.data[o + 3] = 255; } g.putImageData(m, 0, 0); const b = await new Promise(r => c.toBlob(r, 'image/png')); await fetch('/save/' + name + '.png', { method: 'POST', body: b }); };
  return { F, Q, U0, V0, W, D, uv, xz, H, B, box, line, poly, on, at, west, lots, tiles, build, paint, K: { ROAD, LOCAL, WATER, PARK, RAIL, CUT, PLACE, SPOT, OUT, ALLEY, OWN } };
})();
