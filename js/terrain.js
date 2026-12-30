/* terrain.js — the real ground. One height function, terr(x, z), that everything in the city stands on.
   Heights are USGS 3DEP elevation at the map's own 0.3 scale, so a hill has its true slope. ground.js holds the grid, grade.js holds the
   heights of every railway, highway and bridge; both are baked by raw/gen (see CLAUDE.md). */
'use strict';
let TG = 8, TN = 1793, TX0 = -7168, TZ0 = -6656, WG = 64, WN = 225; // ground grid: 8 units apart; water table grid: 64 units apart
const TER = { h: null, w: null };
const unpack = async (b64, T) => { const b = atob(b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const s = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new T(await new Response(s).arrayBuffer()); };
const packB = async a => { const s = new Blob([a.buffer]).stream().pipeThrough(new CompressionStream('deflate-raw')), u = new Uint8Array(await new Response(s).arrayBuffer()); let r = ''; for (let i = 0; i < u.length; i += 0x8000) r += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(r); };
/* the grid is stored as row differences of row differences, split into low and high bytes, which squeezes to about a third */
function gridCode(q, n, back) { const o = new Int16Array(q); if (!back) { for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) { const a = i ? q[j * n + i - 1] : 0, b = j ? q[(j - 1) * n + i] : 0, c = i && j ? q[(j - 1) * n + i - 1] : 0; o[j * n + i] = q[j * n + i] - a - b + c; } const u = new Uint8Array(o.length * 2); o.forEach((v, i) => { const z = (v << 1) ^ (v >> 15); u[i] = z & 255; u[o.length + i] = (z >> 8) & 255; }); return u; } return o; }
function gridDecode(u, n) { const N = n * n, o = new Int16Array(N); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, z = u[k] | u[N + k] << 8, d = (z >>> 1) ^ -(z & 1); o[k] = d + (i ? o[k - 1] : 0) + (j ? o[k - n] : 0) - (i && j ? o[k - n - 1] : 0); } return o; }
async function loadGround() {
  if (typeof GROUND === 'undefined') { TER.h = new Float32Array(TN * TN); TER.w = new Float32Array(WN * WN); return; }
  const [a, b] = await Promise.all([unpack(GROUND.h, Uint8Array), unpack(GROUND.w, Uint8Array)]), q = gridDecode(a, TN), w = gridDecode(b, WN); TER.h = new Float32Array(q.length); for (let i = 0; i < q.length; i++) TER.h[i] = q[i] / 50; TER.w = new Float32Array(w.length); for (let i = 0; i < w.length; i++) TER.w[i] = w[i] / 50; GROUND.h = GROUND.w = null;
  // The five street studies supply NAVD88 centimetres. Blend surveyed ground
  // before rail and road grading, with a 65 m feather and bounded correction.
  if (typeof StudySites !== 'undefined' && CityScale.metric) {
    for (const [k,cm,weight] of StudySites.heights) {
      TER.h[k] += weight * clamp(cm*.003 - TER.h[k], -.6, .6);
    }
  }
  // Limit one-cell peaks and pits before road grading. A slope has neighbours
  // on both sides of its height, so it passes through unchanged.
  const source = TER.h.slice();
  for (let j=1; j<TN-1; j++) for (let i=1; i<TN-1; i++) {
    const k = j*TN+i;
    const a = source[k-1], b = source[k+1], c = source[k-TN], d = source[k+TN];
    const low = Math.min(a,b,c,d), high = Math.max(a,b,c,d);
    if (source[k] > high+.24) TER.h[k] = high+.12;
    if (source[k] < low-.24) TER.h[k] = low-.12;
  }
}
/* height of the ground, exactly as it is drawn: two flat triangles per grid cell */
function terr(x, z) { if (x < TX0) return Far.h(x, z); let u = (x - TX0) / TG, v = (z - TZ0) / TG; u = u < 0 ? 0 : u > TN - 1.001 ? TN - 1.001 : u; v = v < 0 ? 0 : v > TN - 1.001 ? TN - 1.001 : v; const i = u | 0, j = v | 0, k = j * TN + i, h = TER.h, a = h[k], b = h[k + 1], c = h[k + TN]; u -= i; v -= j; if (u + v < 1) return a + (b - a) * u + (c - a) * v; const d = h[k + TN + 1]; return d + (c - d) * (1 - u) + (b - d) * (1 - v); }
/* level of the river, creek or pond at or nearest to a point */
function waterY(x, z) { if (x < TX0) return Far.wy(x); let u = clamp((x - TX0) / WG, 0, WN - 1.001), v = clamp((z - TZ0) / WG, 0, WN - 1.001); const i = u | 0, j = v | 0, k = j * WN + i, w = TER.w; u -= i; v -= j; return lerp(lerp(w[k], w[k + 1], u), lerp(w[k + WN], w[k + WN + 1], u), v); }
/* lowest ground under a turned rectangle: how deep a foundation has to go */
function terrMin(x, z, w, d, ry) { const c = Math.cos(ry), s = Math.sin(ry); let m = 1e9; for (const i of [-1, 0, 1]) for (const k of [-1, 0, 1]) m = Math.min(m, terr(x + c * i * w / 2 + s * k * d / 2, z - s * i * w / 2 + c * k * d / 2)); return m; }

/* stand a model on the ground at (x, z), leaning with the slope under its own length and width */
function seatOn(G, x, z, ry, l = 0, w = 0, up = 0) { const s = Math.sin(ry), c = Math.cos(ry), H = (a, b) => groundY(a, b); let y = H(x, z), rx = 0, rz = 0; if (l) { const a = H(x + s * l / 2, z + c * l / 2), b = H(x - s * l / 2, z - c * l / 2); y = (a + b) / 2; rx = -Math.atan2(a - b, l); } if (w) { const a = H(x + c * w / 2, z - s * w / 2), b = H(x - c * w / 2, z + s * w / 2); rz = Math.atan2(a - b, w); if (!l) y = (a + b) / 2; } G.position.set(x, y + up, z); G.rotation.set(rx, ry, rz, 'YXZ'); return y; }

/* ---------------- open cuts: where a railway or a highway runs below the street, the ground is really cut away ---------------- */
const CUTS = [], CH2 = new Map(), CUTC = 32; // each: {ax, az, bx, bz, w, f(x,z) floor height, who}
function addCut(o) { const i = CUTS.push(o) - 1, ex = o.w + 1; o.ex = o.bx - o.ax; o.ez = o.bz - o.az; o.l2 = o.ex * o.ex + o.ez * o.ez || 1; o.l = Math.sqrt(o.l2); for (let a = Math.floor((Math.min(o.ax, o.bx) - ex) / CUTC); a <= Math.floor((Math.max(o.ax, o.bx) + ex) / CUTC); a++) for (let b = Math.floor((Math.min(o.az, o.bz) - ex) / CUTC); b <= Math.floor((Math.max(o.az, o.bz) + ex) / CUTC); b++) { const k = a * 8192 + b; let c = CH2.get(k); if (!c) CH2.set(k, c = []); c.push(i); } }
function cutAt(x, z, pad = 0) { const n = pad > 0 ? Math.ceil(pad / CUTC) : 0, a = Math.floor(x / CUTC), b = Math.floor(z / CUTC); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = CH2.get((a + i) * 8192 + b + j); if (c) for (const q of c) { const o = CUTS[q]; if (o.soft) continue; const t = ((x - o.ax) * o.ex + (z - o.az) * o.ez) / o.l2, m = (pad + 1) / o.l; if (t < -m || t > 1 + m) continue; const d = Math.abs((x - o.ax) * o.ez - (z - o.az) * o.ex) / o.l; if (d < o.w + pad) return o; } } return null; }
/* Where two cuts overlap, such as a ramp dropping into an expressway, the one you are standing in: its floor is the highest that is not over your head. That height is left in .y */
function cutUnder(x, z, cur) { const c = CH2.get(Math.floor(x / CUTC) * 8192 + Math.floor(z / CUTC)); let b = null; if (c) for (const q of c) { const o = CUTS[q]; if (o.soft) continue; const t = ((x - o.ax) * o.ex + (z - o.az) * o.ez) / o.l2, m = 1 / o.l; if (t < -m || t > 1 + m || Math.abs((x - o.ax) * o.ez - (z - o.az) * o.ex) / o.l >= o.w) continue; const y = o.f(x, z), top = cur + 1.4; if (!b || (y > top ? y < b.y : b.y > top || y > b.y)) { b = o; b.y = y; } } return b; }
const overCut = (x, z, pad = 0) => !!cutAt(x, z, pad);
/* corners of a cut segment, counter-clockwise in (x, z) */
const cutQuad = o => o.q || (o.q = (() => { const nx = -o.ez / o.l * o.w, nz = o.ex / o.l * o.w, e = 1 / o.l, x0 = o.ax - o.ex * e, z0 = o.az - o.ez * e, x1 = o.bx + o.ex * e, z1 = o.bz + o.ez * e; const q = [[x0 - nx, z0 - nz], [x1 - nx, z1 - nz], [x1 + nx, z1 + nz], [x0 + nx, z0 + nz]]; let A = 0; q.forEach((p, i) => { const r = q[(i + 1) % 4]; A += p[0] * r[1] - r[0] * p[1]; }); return A < 0 ? q.reverse() : q; })());
/* take a convex hole out of a list of convex polygons; points are [x, y, z] */
function punch(polys, hole) {
  const out = []; for (const P of polys) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); } if (hole.every(h => h[0] <= x0) || hole.every(h => h[0] >= x1) || hole.every(h => h[1] <= z0) || hole.every(h => h[1] >= z1)) { out.push(P); continue; }
    let cur = P; const bits = []; for (let e = 0; e < 4 && cur; e++) { const a = hole[e], b = hole[(e + 1) % 4], nx = b[0] - a[0], nz = b[1] - a[1], s = p => nx * (p[2] - a[1]) - nz * (p[0] - a[0]), I = [], O = []; for (let i = 0; i < cur.length; i++) { const p = cur[i], q = cur[(i + 1) % cur.length], sp = s(p), sq = s(q); (sp >= 0 ? I : O).push(p); if (sp >= 0 !== sq >= 0) { const t = sp / (sp - sq), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; I.push(m); O.push(m); } } if (O.length > 2) bits.push(O); cur = I.length > 2 ? I : null; } if (cur) out.push(...bits); else out.push(P); } return out;
}
const cutsNear = (x0, z0, x1, z1) => { const s = new Set(); for (let a = Math.floor(x0 / CUTC); a <= Math.floor(x1 / CUTC); a++) for (let b = Math.floor(z0 / CUTC); b <= Math.floor(z1 / CUTC); b++) for (const i of CH2.get(a * 8192 + b) || []) s.add(i); return [...s].map(i => CUTS[i]); };

/* ---------------- raised and sunken road decks, for walking and driving on several levels ---------------- */
const DECK = new Map(); // 32-unit cell -> [road, s0, s1, ax, az, bx, bz]
function deckAt(x, z, cur, pad = .6) { // highest deck here that is not above your head
  const c = DECK.get(Math.floor(x / 32) * 8192 + Math.floor(z / 32)); let b = null, by = -1e9; if (c) for (const S of c) { const ex = S[5] - S[3], ez = S[6] - S[4], l = ex * ex + ez * ez || 1; let t = ((x - S[3]) * ex + (z - S[4]) * ez) / l; const out = t < -.2 || t > 1.2, end = t < 0 ? S[1] < .1 ? 0 : -1 : t > 1 && S[2] > S[0].len - .1 ? 1 : -1, d = Math.hypot(x - S[3] - ex * (t = clamp(t)), z - S[4] - ez * t); if (d > S[0].w + (S[0].c === 0 ? .4 : SW) + pad || (out ? end < 0 || d > capR(S[0], end) : d > .3 && (t === 0 || t === 1) && end >= 0 && capR(S[0], end) < 0)) continue; const y = surfY(S[0], lerp(S[1], S[2], t), x, z); if (y < cur + 1.4 && y > by) { by = y; b = S[0]; } } return b ? { r: b, y: by } : null;
}
