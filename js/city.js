/* city.js — the open city: real named streets (OpenStreetMap), neighbourhood-specific houses, colliders, traffic, pedestrians */
'use strict';
/* ---------------- roads ---------------- */
const RW = [8.5, 6.6, 5.7, 5, 4.5, 3.6], SW = 2.3; // asphalt half-width by class, sidewalk width
const WIDE = { 'Market Street': 6.4, 'North Broad Street': 7.6, 'South Broad Street': 7.6, 'West Girard Avenue': 7.2, 'East Girard Avenue': 7.2, 'Kensington Avenue': 5.8, 'Frankford Avenue': 5.6, 'Benjamin Franklin Parkway': 8.6, 'Roosevelt Boulevard': 9, 'Main Street': 5, 'South 9th Street': 4.6, 'South Street': 4.6 };
const SHOPST = /^(Market|Chestnut|Walnut|Sansom|South|Arch|Main|North 52nd|South 52nd|South 9th|North 2nd|Cecil B)\b.*Street|(Kensington|Frankford|Girard|Germantown|Passyunk|Baltimore|Lancaster|Woodland|Snyder|Oregon|Lehigh|Allegheny|Erie|Torresdale|Haddon|Castor|Torresdale|Fairmount|Ridge) Avenue|Broad Street|Haddon Avenue|Kings Highway|West Chester Pike|Garrett Road|69th Street/;
class Road {
  constructor(n, c, p) { this.n = n; this.c = c; this.p = p; this.cum = [0]; for (let i = 1; i < p.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.len = this.cum[p.length - 1]; this.mitre(); this.w = WIDE[n] || RW[c]; this.shop = c > 0 && c < 5 && SHOPST.test(n) || /South 9th|69th/.test(n); }
  seg(s) { const c = this.cum; let i = 1; if (c.length > 12) { let a = 1, b = c.length - 1; while (a < b) { const m = (a + b) >> 1; if (c[m] < s) a = m + 1; else b = m; } i = a; } else while (i < c.length - 1 && c[i] < s) i++; return i; }
  /* which way is sideways at every bend: halfway between the two pieces, so that kerbs, lanes and railings carry on without a step */
  mitre() { const p = this.p, n = p.length, M = this.M = new Float32Array(n * 2); let ux = 0, uz = 0; for (let i = 0; i < n; i++) { let vx = ux, vz = uz; if (i < n - 1) { const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], L = Math.hypot(dx, dz); if (L > 1e-6) { vx = -dz / L; vz = dx / L; } } if (!i) { ux = vx; uz = vz; } const c = Math.max(.62, (1 + ux * vx + uz * vz) / 2) * 2; M[i * 2] = (ux + vx) / c; M[i * 2 + 1] = (uz + vz) / c; ux = vx; uz = vz; } }
  pos(s, o = 0, out) { out = out || V3(); const i = this.seg(s), a = this.p[i - 1], b = this.p[i], L = this.cum[i] - this.cum[i - 1] || 1, t = (s - this.cum[i - 1]) / L; out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.y = 0; if (o) { const M = this.M, k = i * 2, u = t < 0 ? 0 : t > 1 ? 1 : t; out.x += (M[k - 2] + (M[k] - M[k - 2]) * u) * o; out.z += (M[k - 1] + (M[k + 1] - M[k - 1]) * u) * o; } return out; }
  ang(s) { const i = this.seg(s), a = this.p[i - 1], b = this.p[i]; return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  /* K: what this piece of road stands on. 0 the ground, 1 open cut, 2 under a cover, 3 bridge or viaduct, 4 fill between walls. Y: deck height every RS units where K is not 0 */
  kd(s) { return this.K ? this.K[clamp(Math.round(s / RS), 0, this.K.length - 1)] : 0; }
  lifted(s) { if (!this.K) return false; const i = clamp(Math.floor(s / RS), 0, this.K.length - 2); return this.K[i] > 0 || this.K[i + 1] > 0; }
  hs(s) { if (Live.on) return Live.road(this, s); const p = this.pos(s, 0, _rv); if (!this.lifted(s)) return terr(p.x, p.z); const f = clamp(s / RS, 0, this.K.length - 1.001), i = f | 0; return lerp(this.Y[i], this.Y[i + 1], f - i); }
  /* does this road climb or drop away from the ground here? */
  rel(s) { if (!Live.on && !this.lifted(s)) return 0; const y = this.hs(s), p = this.pos(s, 0, _rv); return y - terr(p.x, p.z); }
}
let RS = 4;
const ROADS = [], FH = new Map(), TR = new Map(), TILE = 128, FC = 32, fkey = (x, z) => Math.floor(x / FC) * 8192 + Math.floor(z / FC), tkey = (i, j) => i * 4096 + j;
function buildRoads() {
  for (const r of STR.r) { const p = []; let x = r[2], z = r[3]; p.push([x / 2, z / 2]); for (let i = 4; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; p.push([x / 2, z / 2]); } ROADS.push(new Road(STR.n[r[0]], r[1], p)); }
  // expressways run on their own smooth lines (highways.js); the scraps they replace are left out
  if (typeof HWY !== 'undefined') { for (const i in HWY.p) { const q = HWY.p[i], p = []; let x = q[0], z = q[1]; p.push([x / 10, z / 10]); for (let k = 2; k < q.length; k += 2) { x += q[k]; z += q[k + 1]; p.push([x / 10, z / 10]); } ROADS[i] = new Road(ROADS[i].n, 0, p); } for (const i of HWY.gone) ROADS[i].gone = 1; }
  // Ben Franklin Bridge roadway, beside the PATCO tracks
  { const l = LN.P, p = []; for (let s = 770; s <= 1420; s += 10) { const q = l.pos(s, -18); p.push([q.x, q.z]); } const b = new Road('Benjamin Franklin Bridge', 2, p); b.w = 9; b.bfb = 1; b.shop = 0; ROADS.push(b); }
  if (typeof GRADE !== 'undefined') for (const [n, c, w, st, p] of GRADE.x || []) { const q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1]]); const r = new Road(n, c, q); r.w = w; r.big = st || 0; r.xt = 1; r.shop = 0; ROADS.push(r); }
  // outer suburban stations sit beyond the mapped side streets: give each a station road that joins the nearest avenue
  { const near = (x, z) => { let bd = 1e9, bp = null; for (const r of ROADS) { if (!r.c || r.bfb) continue; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], ex = b[0] - a[0], ez = b[1] - a[1], l = ex * ex + ez * ez || 1, t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / l), px = a[0] + ex * t, pz = a[1] + ez * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; bp = [px, pz]; } } } return [bd, bp]; }; for (const st of STOPS) { if (st.curb || st.under) continue; if (near(st.x, st.z)[0] < 46) continue; const l = st.line, sd = l.id === 'P' || l.id === 'M' ? 1 : -1, p = []; for (let s = -110; s <= 110; s += 22) { const q = l.pos(clamp(st.s + s, 0, l.len), sd * 21); if (!p.length || Math.hypot(q.x - p[p.length - 1][0], q.z - p[p.length - 1][1]) > 4) p.push([q.x, q.z]); } if (p.length < 3) continue; const m = p[p.length >> 1], [d, e] = near(m[0], m[1]); ROADS.push(new Road(st.name.replace(/ (South|Transit Center|Station).*/, '') + ' Station Road', 4, p)); if (e && d < 900) ROADS.push(new Road(st.name.replace(/ .*/, '') + ' Lane', 5, [m, e])); } }
  if (typeof RAMPS !== 'undefined' && !BAKE && !/noramp/.test(location.search)) for (const q of RAMPS) { const p = []; for (let i = 0; i < q.p.length; i += 2) p.push([q.p[i] / 10, q.p[i + 1] / 10]); const r = new Road(q.n, 0, p); r.w = q.w; r.ramp = 1; r.ow = q.o; r.h = q.h; r.to = q.t; const n = Math.ceil(r.len / RS) + 1; r.K = new Uint8Array(n); r.Y = new Float32Array(n); for (let i = 0; i < n; i++) { r.K[i] = +q.k[Math.min(i, q.k.length - 1)]; r.Y[i] = q.y[Math.min(i, q.y.length - 1)] / 20; } ROADS.push(r); }
  const index = () => ROADS.forEach((r, ri) => { r.i = ri; if (r.gone) return; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], L = r.cum[i] - r.cum[i - 1], n = Math.max(1, Math.ceil(L / 24)); for (let k = 0; k < n; k++) { const ax = lerp(a[0], b[0], k / n), az = lerp(a[1], b[1], k / n), bx = lerp(a[0], b[0], (k + 1) / n), bz = lerp(a[1], b[1], (k + 1) / n), key = fkey((ax + bx) / 2, (az + bz) / 2), S = [ri, ax, az, bx, bz, r.cum[i - 1] + L * k / n]; if (!FH.has(key)) FH.set(key, []); FH.get(key).push(S); } }
    for (let s = 4; s < r.len + (r.xt ? 4 : 0); s += 8) { const q = r.pos(s), k = tkey(Math.floor(q.x / TILE), Math.floor(q.z / TILE)); let a = TR.get(k); if (!a) TR.set(k, a = []); const l = a[a.length - 1]; if (l && l[0] === ri && s - l[2] < 9) l[2] = s + 4; else a.push([ri, s - 4, s + 4]); } });
  index();
  // where the map data stops a street just short of the one it meets, carry the asphalt through to the corner
  const more = []; for (const r of ROADS) { if (!r.c || r.bfb || r.gone) continue; for (const e of [0, 1]) { const p = r.pos(e ? r.len : 0), q = roadAt(p.x, p.z, 30, r.i); if (q && q.d <= q.r.w + .5) continue; const a = r.ang(e ? r.len : 0) + (e ? 0 : Math.PI), dx = Math.sin(a), dz = Math.cos(a); for (let d = 1; d <= 17; d += .5) { const x = p.x + dx * d, z = p.z + dz * d; if (isWater(x, z)) break; const k = roadAt(x, z, 12, r.i); if (k && k.r.c && !k.r.bfb && k.d < 1.2) { more.push([r.i, e, x, z]); break; } } } }
  if (more.length) { for (const [ri, e, x, z] of more) { const r = ROADS[ri], p = r.p.slice(); if (e) p.push([x, z]); else p.unshift([x, z]); const n = new Road(r.n, r.c, p); n.w = r.w; n.shop = r.shop; ROADS[ri] = n; } FH.clear(); TR.clear(); index(); }
  // longer gaps, checked one by one against tracks, water and buildings ahead of time. off keeps the building slots where they were
  if (!/nojoin/.test(location.search)) { for (const [ri, e, x, z] of JOINS.j) { const r = ROADS[ri]; if (!r) continue; const p = r.p.slice(); if (e) p.push([x, z]); else p.unshift([x, z]); const n = new Road(r.n, r.c, p); n.w = r.w; n.shop = r.shop; n.off = (r.off || 0) + (e ? 0 : n.cum[1]); ROADS[ri] = n; } for (const ri of JOINS.x) if (ROADS[ri]) ROADS[ri].gone = 1; FH.clear(); TR.clear(); index(); }
  // deck heights
  if (typeof GRADE !== 'undefined' && !BAKE) for (const ri in GRADE.r) { const r = ROADS[ri], G = GRADE.r[ri]; if (!r || r.gone || r.ramp) continue; const n = Math.ceil(r.len / RS) + 1; r.Y = new Float32Array(n); r.K = new Uint8Array(n); const p = V3(); for (let i = 0; i < n; i++) { r.pos(Math.min(i * RS, r.len), 0, p); r.Y[i] = terr(p.x, p.z); } for (const [i0, k, y] of G) for (let i = 0; i < y.length; i++) if (i0 + i < n) { r.Y[i0 + i] = y[i] / 20; r.K[i0 + i] = +k[i]; } }
  if (typeof GRADE !== 'undefined' && !BAKE) { if (!/nofix/.test(location.search)) Fix.run(index); Knit.init(); } initExits(); liftRoads(); if (typeof GRADE !== 'undefined' && !BAKE) Route.fit(); for (const id in LN) LN[id].fillY(); if (typeof GRADE !== 'undefined' && !BAKE) { Route.over(); if (!/nofix/.test(location.search)) Sub.settle(); Fix.scanRails(); Fix.tails(); Bus8.build(); Bus8.accessRoads(index); }
  if (CityScale.metric) assembleMetricWorld(index);
  Greenways.init();
}
/* index the raised and sunken pieces: decks to stand on, and holes in the ground */
/* does uncut ground still show through the asphalt on this stretch? */
const grassOver = (r, s, e) => { if (r.bfb) return false; for (let u = s; u <= e; u += 2) { if (!r.lifted(u) || r.kd(u) === 3 || r.kd(u) === 2) continue; for (const o of [-.7, 0, .7]) { const p = r.pos(u, o * r.w, _gv); if (terr(p.x, p.z) > surfY(r, u, p.x, p.z) + .015) return true; } } return false; }, _gv = V3();
function liftRoads() { const a = V3(), b = V3(); for (const r of ROADS) if (r.K && !r.gone) for (let s = 0; s < r.len - .5; s += 8) { const e = Math.min(s + 8, r.len); if (!r.lifted(s) && !r.lifted((s + e) / 2)) continue; r.pos(s, 0, a); r.pos(e, 0, b); const S = [r, s, e, a.x, a.z, b.x, b.z], m = r.w + SW + 2; for (let i = Math.floor((Math.min(a.x, b.x) - m) / 32); i <= Math.floor((Math.max(a.x, b.x) + m) / 32); i++) for (let j = Math.floor((Math.min(a.z, b.z) - m) / 32); j <= Math.floor((Math.max(a.z, b.z) + m) / 32); j++) { const k = i * 8192 + j; if (!DECK.has(k)) DECK.set(k, []); DECK.get(k).push(S); } if (r.kd((s + e) / 2) === 1 || r.kd(s) === 1 && r.rel(s) < -.12 || r.kd(e) === 1 && r.rel(e) < -.12 || grassOver(r, s, e)) addCut(cutOf(r, s, e, a, b)); } }
/* the hole a sunken stretch of road needs. Its floor is the road's own surface all the way along, or a steep ramp would have steps in it that nobody can see */
const cutOf = (r, s, e, a, b) => { const o = { ax: a.x, az: a.z, bx: b.x, bz: b.z, w: r.w + 1.4, r, s0: s, s1: e }; o.f = (x, z) => x === undefined ? r.hs(s) : surfY(r, lerp(s, e, clamp(((x - o.ax) * o.ex + (z - o.az) * o.ez) / o.l2)), x, z); return o; };
/* nearest road: returns shared object {r,d,s,sd} measured to the centreline */
const RQ = { r: null, d: 0, s: 0, sd: 1 };
function roadAt(x, z, max = 40, skip) {
  let bd = max, br = null, bs = 0, sd = 1; const n = Math.ceil((max + 12) / FC), ci = Math.floor(x / FC), cj = Math.floor(z / FC);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = FH.get((ci + i) * 8192 + cj + j); if (!c) continue; for (const S of c) { if (S[0] === skip) continue; const ex = S[3] - S[1], ez = S[4] - S[2], l = ex * ex + ez * ez || 1; let t = ((x - S[1]) * ex + (z - S[2]) * ez) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - S[1] - ex * t, dz = z - S[2] - ez * t; if (Math.abs(dx) >= bd || Math.abs(dz) >= bd) continue; const d = Math.hypot(dx, dz); if (d < bd) { bd = d; br = S[0]; bs = S[5] + Math.sqrt(l) * t; sd = ex * dz - ez * dx > 0 ? 1 : -1; } } }
  if (br === null) return null; RQ.r = ROADS[br]; RQ.d = bd; RQ.s = bs; RQ.sd = sd; return RQ;
}
/* surface height of a road at a point beside its centreline */
const roadY = (x, z, r, s) => r && r.lifted(s) ? surfY(r, s, x, z) : terr(x, z);
/* what is under your feet: the ground, a bridge deck, the floor of a cut or a pier. cur is how high you already are, so that you can walk under a bridge as well as over it.
   Without cur, a point beside a road gets that road's own surface. */
function groundY(x, z, cur) {
  if (Live.on) return Live.ground(x, z, cur);
  if (cur === undefined) { const q = roadAt(x, z, 14); if (q && q.r.K && q.d < q.r.w + SW + .6) return roadY(x, z, q.r, q.s); return Math.max(terr(x, z), pierY(x, z)); }
  const d = deckAt(x, z, cur), c = cutUnder(x, z, cur), t = terr(x, z), low = c && !(t < cur + 1.4 && onStreetDeck(x, z, c, cur)), g = low ? c.y : Math.max(t, pierY(x, z)); return d && d.y > g - .4 ? d.y : g;
}
/* Where a street on the ground meets an open cut it carries on over it, with pavement, a floor and side walls: wherever it crosses, and beside a cut deep enough to pass beneath it.
   Beside a shallower one it keeps to the edge, with a wall and a railing. Everything that draws, holds up or fences a street asks here, so what you see is what you can stand on */
const carries = (r, s, o) => deepCut(o) || Math.abs(Math.sin(r.ang(s) - Math.atan2(o.ex, o.ez))) > .35 || laidWhole(r, s);
/* how far below the street the floor of a cut is, at its two ends: [least, most]. Trains with their wires need more room under a street than cars do */
const cutDepth = o => { if (!o.dep) { const a = terr(o.ax, o.az) - o.f(o.ax, o.az), b = terr(o.bx, o.bz) - o.f(o.bx, o.bz); o.dep = [Math.min(a, b), Math.max(a, b)]; } return o.dep; };
const deepCut = o => cutDepth(o)[0] > (o.r ? 3 : 4.9);
/* A street always keeps its roadway over a cut it crosses. Pavement and rounded ends are laid there only where what runs below fits under them: not where a quarter or more of the pavement above this piece of the cut hangs too low. Where there is none above it (past the end of a street), the ends of the piece decide */
const lowUnder = (o, d) => d >= .9 && d < (o.r ? 2.4 : 3.6), _tp = V3();
function tight(r, o) {
  if (!o || o.r === r) return false; const M = o.tight || (o.tight = new Map()); let v = M.get(r.i); if (v !== undefined) return v;
  const x = (o.ax + o.bx) / 2, z = (o.az + o.bz) / 2, m = nearS(r, { x, z }), R = o.l / 2 + o.w + r.w + SW + 1; let n = 0, k = 0, n2 = 0, k2 = 0;
  for (let s = Math.max(0, m - 40); s <= Math.min(r.len, m + 40); s++) { r.pos(s, 0, _tp); if (Math.abs(_tp.x - x) > R || Math.abs(_tp.z - z) > R) continue;
    for (const sd of [-1, 1]) for (const q of [.4, 1.2, 2]) { r.pos(s, sd * (r.w + q), _tp); const dx = _tp.x - o.ax, dz = _tp.z - o.az, a = (dx * o.ex + dz * o.ez) / o.l, b = Math.abs(dx * o.ez - dz * o.ex) / o.l; if (a < -1 || a > o.l + 1 || b > o.w) continue; const low = lowUnder(o, terr(_tp.x, _tp.z) - o.f(_tp.x, _tp.z)); n2++; if (low) k2++; if (a >= 0 && a <= o.l && b <= o.w * .8) { n++; if (low) k++; } } }
  v = n ? k >= n / 4 : n2 ? k2 >= n2 / 4 : cutDepth(o)[1] >= .9 && cutDepth(o)[0] < (o.r ? 2.4 : 3.6); M.set(r.i, v); return v;
}
/* pavement is laid one tile at a time (roadStrip), and a piece that shares ground with another road comes from knitStrip, which lays it whole */
function laidWhole(r, s) { const k = Math.max(0, Math.min(Math.floor(s / 8), Math.ceil((r.len - 4) / 8) - 1)), p = r.pos(k * 8 + 4, 0, _lw); for (const e of roadsIn(Math.floor(p.x / TILE), Math.floor(p.z / TILE))) if (e[0] === r.i && s >= e[1] - .3 && s <= e[2] + .3) return Knit.any(r, e[1] - .3, e[2] + .3); return false; }
const _lw = V3();
/* on an ordinary street where it carries on over a cut. Beside a cut that is only a little lower, you are on whichever of the two you are nearer to */
function onStreetDeck(x, z, c, cur) {
  const own = c.r ? c.r.i : -1, ca = Math.atan2(c.ex, c.ez), ci = Math.floor(x / FC), cj = Math.floor(z / FC);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = FH.get((ci + i) * 8192 + cj + j); if (L) for (const S of L) {
    if (S[0] === own) continue; const r = ROADS[S[0]], ex = S[3] - S[1], ez = S[4] - S[2], l = ex * ex + ez * ez || 1, u = ((x - S[1]) * ex + (z - S[2]) * ez) / l, t = clamp(u), s = S[5] + Math.sqrt(l) * t, d = Math.hypot(x - S[1] - ex * t, z - S[2] - ez * t), cap = u < 0 ? s < .1 : u > 1 && s > r.len - .1, w = cap ? capR(r, u > 1 ? 1 : 0) : r.w + SW;
    if (d > w + .3 || r.lifted(s) || d > r.w + .3 && tight(r, c)) continue; if (Math.abs(Math.sin(Math.atan2(ex, ez) - ca)) > .35) return true;
    if (cap || deepCut(c) || laidWhole(r, s)) { const h = terr(x, z); if (cur > (h + c.f(x, z)) / 2 && (d <= r.w || !inLane(r, x, z, h))) return true; }
  } } return false;
}
/* how far the rounded end of a road reaches (roadCap): not beyond the asphalt of one it runs into, unless that one ends here as well and they are really one street. Above a cut there is one only where the street carries on over it.
   Where trains or cars pass too close beneath it, only the asphalt of a bend is left of it, and a street that meets nothing there is cut off square, with a wall across: -1 */
function capR(r, e) {
  const k = e ? 'capB' : 'capA'; if (r[k] !== undefined) return r[k]; const u = e ? r.len : 0, p = r.pos(u), hw = r.w + SW, up = r.lifted(u), over = !up && CH2.size && overCut(p.x, p.z, hw), q = roadAt(p.x, p.z, 14, r.i), one = (up || over) && q && (q.s < 1 || q.s > q.r.len - 1);
  let R = !r.c || r.xt || over && ![0, -hw, hw].some(o => { const v = r.pos(u, o), c = cutAt(v.x, v.z); return c && c.r !== r && carries(r, u, c); }) ? 0 : Math.min(hw, q && q.d < 2 ? q.r.w + (one && q.r.c ? SW : 0) : 99);
  if (R && CH2.size) { const a0 = r.ang(u) + (e ? 0 : Math.PI); for (let i = 0; i < 24; i++) { const a = a0 + ((i >> 2) - 2.5) * Math.PI / 6, d = R * (.25 + (i & 3) * .24), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, c = cutAt(x, z); if (up ? c && c.r !== r && lowUnder(c, surfY(r, u, x, z) - c.f(x, z)) : tight(r, c)) { R = q && q.d < 2 ? Math.min(R, r.w) : -1; break; } } }
  return r[k] = R;
}
/* a wall at height y here would stand in a train's way */
const inTrain = (p, y) => Fix.onRail(p.x, p.z, y - .8, y + .95, undefined, .1);
/* how far before its end a street that is cut off square is closed: its wall stands back from the trains, and traffic turns round in front of it. 0 for every other end */
function shutEnd(r, e) {
  const k = e ? 'shB' : 'shA'; if (r[k] !== undefined) return r[k]; if (capR(r, e) >= 0) return r[k] = 0;
  let d = 0; for (; d < 7; d += .3) { const s = e ? r.len - d : d; if (![-1, -.75, -.5, -.25, 0, .25, .5, .75, 1].some(o => { const p = r.pos(s, o * (r.w + SW)); return inTrain(p, roadY(p.x, p.z, r, s)); })) break; } return r[k] = d < 7 ? d : 0;
}
/* is there a street to stand on above this point, when the floor of the cut is at low? */
const streetOver = (x, z, low) => groundY(x, z, terr(x, z) + .5) > low + 2;
const PIERS = []; const pierY = (x, z) => { const trail = Greenways.deckY(x,z); if (trail > -1000) return trail; for (const p of PIERS) { const dx = x - p.x, dz = z - p.z, a = dx * p.c - dz * p.s, b = dx * p.s + dz * p.c; if (Math.abs(a) < p.w && Math.abs(b) < p.d) return p.y; } return -1e3; };

/* ---------------- neighbourhoods ---------------- */
const BR = { old: ['#8f4a3a', '#99513f', '#84453a', '#a35c47'], south: ['#9a6350', '#8b5747', '#c9b799', '#b28068', '#d8cfbd', '#7d5146', '#a7806c', '#93a3a0', '#b9a58e', '#a65a4a'], north: ['#7f5043', '#8b5747', '#6f4a40', '#956452', '#a08a74', '#8d8278'], west: ['#a67561', '#8b6a5a', '#b7a48c', '#8a7d72', '#a35c47'], fish: ['#9a6350', '#8b5747', '#b9b4aa', '#6d7478', '#a9593f', '#cfc6b4', '#50616b', '#b28068'], stone: ['#8d877c', '#9a9182', '#7e7a72', '#a59a88'], cc: ['#c2b49b', '#a89a86', '#b98d75', '#8aa0b0', '#d0c8b8', '#7d8f9a'], ne: ['#a4614c', '#b0705a', '#c9b799', '#9c5f4e'], ind: ['#8b5747', '#7d5146', '#94786a', '#8a8f92'], sub: ['#e9e2d0', '#cfd6d2', '#b9a58c', '#d8c9ae', '#a8b4b8', '#9c5a44', '#8d877c', '#e4d2b8'] };
const HSTY = {
  cc: { big: 1, h: [15, 46], st: [3, 4, 4, 2, 4], tree: .22, pave: '#a9a59c' }, old: { fl: [2, 3, 3], st: 6, shop: .22, tree: .4, pave: '#93695a', lamp: 1 }, south: { fl: [2, 2, 2, 3], st: 0, shop: .05, tree: .07, wire: 1, chair: .06, deco: 1 }, fish: { fl: [2, 3, 3], st: 0, mod: .26, loft: .13, shop: .1, tree: .12, wire: 1, mural: .4 },
  north: { fl: [3, 3, 2], st: 0, vac: .15, shop: .07, tree: .08, wire: 1, mural: .5 }, west: { fl: [3, 3, 2], st: 0, porch: 1, set: 2.6, twin: 1, tree: .5, shop: .04, mural: .25 }, campus: { big: 1, h: [11, 24], st: [2, 4, 2], tree: .45 }, ne: { fl: [2], st: 0, porch: 1, set: 3.6, twin: 1, tree: .22, lawn: 1, wire: 1 },
  stone: { fl: [2, 3], st: 8, porch: 1, set: 2.4, twin: 1, tree: .55 }, yunk: { fl: [2, 3, 3], st: 8, mix: .5, tree: .15, wire: 1, shop: .06 }, ind: { big: 1, h: [6, 13], st: [2], tree: .05, wire: 1, mural: .3 }, sub: { house: 1, tree: .6, lawn: 1 }, line: { house: 1, stoneH: 1, tree: .95, lawn: 1 }, twin: { fl: [2, 3], st: 0, porch: 1, set: 3, twin: 1, tree: .3, wire: 1 }
};
const HOODS = [['Center City', 39.952, -75.166, 'cc'], ['Rittenhouse', 39.9487, -75.174, 'cc'], ['Logan Square', 39.957, -75.172, 'cc'], ['Midtown Village', 39.949, -75.161, 'cc'], ['Chinatown', 39.9552, -75.1555, 'fish', 'south'], ['Old City', 39.951, -75.1445, 'old'], ['Society Hill', 39.9445, -75.148, 'old'], ['Washington Square West', 39.9465, -75.157, 'old'], ['Queen Village', 39.938, -75.15, 'south'], ['Bella Vista', 39.9385, -75.1575, 'south'], ['Graduate Hospital', 39.942, -75.176, 'south'], ['Point Breeze', 39.932, -75.179, 'south'], ['Italian Market', 39.9385, -75.1582, 'south'], ['East Passyunk', 39.927, -75.164, 'south'], ['Pennsport', 39.927, -75.151, 'south'], ['Lower Moyamensing', 39.92, -75.166, 'south'], ['South Philadelphia', 39.918, -75.178, 'south'], ['Whitman', 39.915, -75.156, 'south'], ['The Sports Complex', 39.905, -75.17, 'ind'], ['The Navy Yard', 39.893, -75.172, 'ind'],
['Northern Liberties', 39.963, -75.142, 'fish'], ['Fishtown', 39.972, -75.13, 'fish'], ['Olde Kensington', 39.975, -75.142, 'fish'], ['East Kensington', 39.982, -75.127, 'fish'], ['Kensington', 39.993, -75.121, 'north'], ['Port Richmond', 39.985, -75.106, 'south'], ['Harrowgate', 40.0, -75.11, 'north'], ['Juniata', 40.011, -75.107, 'twin'], ['Bridesburg', 40.0, -75.075, 'twin'], ['Frankford', 40.019, -75.085, 'twin'], ['Mayfair', 40.036, -75.052, 'ne'], ['Tacony', 40.026, -75.042, 'ne'], ['Oxford Circle', 40.036, -75.077, 'ne'], ['Rhawnhurst', 40.055, -75.055, 'ne'], ['Lawncrest', 40.045, -75.104, 'ne'], ['Olney', 40.034, -75.123, 'twin'], ['Logan', 40.031, -75.145, 'twin'], ['Hunting Park', 40.017, -75.142, 'north'], ['Tioga', 40.005, -75.156, 'north'], ['Fairhill', 39.995, -75.138, 'north'], ['Strawberry Mansion', 39.99, -75.182, 'north'], ['North Philadelphia', 39.986, -75.159, 'north'], ['Temple University', 39.981, -75.155, 'campus'], ['Brewerytown', 39.9775, -75.181, 'north'], ['Francisville', 39.968, -75.164, 'fish'], ['Fairmount', 39.967, -75.174, 'old', 'south'], ['Spring Garden', 39.963, -75.168, 'old'], ['Callowhill', 39.959, -75.155, 'ind'],
['University City', 39.9525, -75.193, 'campus'], ['Powelton', 39.961, -75.193, 'west'], ['Spruce Hill', 39.952, -75.209, 'west'], ['Cedar Park', 39.947, -75.217, 'west'], ['Kingsessing', 39.94, -75.219, 'west'], ['Southwest Philly', 39.928, -75.228, 'twin'], ['Cobbs Creek', 39.952, -75.24, 'west'], ['West Philadelphia', 39.962, -75.225, 'west'], ['Mantua', 39.965, -75.2, 'north'], ['Parkside', 39.975, -75.212, 'west'], ['Carroll Park', 39.973, -75.235, 'west'], ['Overbrook', 39.982, -75.243, 'twin'], ['Overbrook Farms', 39.989, -75.252, 'line'], ['Wynnefield', 39.988, -75.226, 'twin'], ['Eastwick', 39.905, -75.23, 'ne'], ['Manayunk', 40.026, -75.225, 'yunk'], ['Roxborough', 40.035, -75.222, 'stone'], ['East Falls', 40.012, -75.19, 'stone'], ['Germantown', 40.036, -75.173, 'stone'], ['Mount Airy', 40.058, -75.19, 'stone'], ['Chestnut Hill', 40.075, -75.207, 'line'], ['Nicetown', 40.018, -75.158, 'north'], ['Fern Rock', 40.042, -75.136, 'twin'],
['Upper Darby', 39.96, -75.263, 'twin'], ['Drexel Hill', 39.947, -75.295, 'sub'], ['Lansdowne', 39.938, -75.272, 'sub'], ['Darby', 39.921, -75.26, 'twin'], ['Media', 39.917, -75.388, 'sub'], ['Springfield', 39.928, -75.335, 'sub'], ['Swarthmore', 39.902, -75.35, 'line'], ['Havertown', 39.978, -75.308, 'sub'], ['Broomall', 39.98, -75.357, 'sub'], ['Newtown Square', 39.987, -75.4, 'sub'], ['Ardmore', 40.007, -75.29, 'line'], ['Narberth', 40.008, -75.26, 'line'], ['Bryn Mawr', 40.021, -75.316, 'line'], ['Villanova', 40.038, -75.342, 'line'], ['Wayne', 40.044, -75.387, 'line'], ['Bala Cynwyd', 40.007, -75.23, 'line'], ['Gulph Mills', 40.071, -75.342, 'line'], ['King of Prussia', 40.088, -75.39, 'sub'], ['Conshohocken', 40.08, -75.302, 'yunk'], ['Norristown', 40.117, -75.342, 'yunk'], ['Bridgeport', 40.104, -75.343, 'yunk'],
['Camden', 39.94, -75.118, 'north'], ['Camden Waterfront', 39.945, -75.129, 'campus'], ['Pennsauken', 39.965, -75.06, 'sub'], ['Collingswood', 39.916, -75.071, 'sub'], ['Haddonfield', 39.897, -75.033, 'line'], ['Cherry Hill', 39.91, -75.01, 'sub'], ['Lindenwold', 39.834, -75.0, 'sub'], ['Philadelphia Airport', 39.878, -75.24, 'ind']].map(h => { const [x, z] = geoXZ(h[1], h[2]); return { n: h[0], x, z, st: HSTY[h[3]], k: h[3], pal: BR[h[4] || { yunk: 'stone', twin: 'ne', line: 'sub', campus: 'cc' }[h[3]] || h[3]] || BR.south }; });
let _hc = new Map(); function hoodAt(x, z) { const k = Math.floor(x / 48) * 4096 + Math.floor(z / 48); let h = _hc.get(k); if (h) return h; let bd = 1e18; for (const q of HOODS) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; h = q; } } _hc.set(k, h); return h; }

/* ---------------- colliders: oriented boxes in a hash ---------------- */
const COL = new Map(), CC = 16; const ckey = (i, j) => i * 16384 + j;
function addCol(x, z, hw, hd, ry, tag) { const c = Math.cos(ry), s = Math.sin(ry), ex = Math.abs(hw * c) + Math.abs(hd * s), ez = Math.abs(hw * s) + Math.abs(hd * c), o = { x, z, w: hw, d: hd, c, s, tag, k: [], y0: -1e9, y1: 1e9 }; for (let i = Math.floor((x - ex) / CC); i <= Math.floor((x + ex) / CC); i++) for (let j = Math.floor((z - ez) / CC); j <= Math.floor((z + ez) / CC); j++) { const k = ckey(i, j); let a = COL.get(k); if (!a) COL.set(k, a = []); a.push(o); o.k.push(k); } return o; }
function rmCol(o) { for (const k of o.k) { const a = COL.get(k); if (a) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); if (!a.length) COL.delete(k); } } }
/* push circle out of boxes; returns true if touched */
function pushBox(q, r, o) { const dx = q.x - o.x, dz = q.z - o.z, u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, cu = clamp(u, -o.w, o.w), cv = clamp(v, -o.d, o.d); let nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv), m; if (d >= r) return false; if (d < 1e-5) { const pu = o.w - Math.abs(u), pv = o.d - Math.abs(v); if (pu < pv) { nu = Math.sign(u || 1); nv = 0; m = pu + r; } else { nu = 0; nv = Math.sign(v || 1); m = pv + r; } } else { nu /= d; nv /= d; m = r - d; } q.x += (nu * o.c + nv * o.s) * m; q.z += (-nu * o.s + nv * o.c) * m; return true; }
/* q.y, when given, lets you pass under bridges whose railings have a height range */
function collide(q, r) { let hit = false; const Y = q.y === undefined ? null : q.y; const i0 = Math.floor((q.x - r) / CC), i1 = Math.floor((q.x + r) / CC), j0 = Math.floor((q.z - r) / CC), j1 = Math.floor((q.z + r) / CC); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = COL.get(ckey(i, j)); if (a) for (const o of a) if ((Y === null ? o.y0 < -1e8 : Y > o.y0 && Y < o.y1) && ((o.vehicle || o.tag === 'jam') && Y !== null && typeof Contact !== 'undefined' ? Contact.parked(q, r, o) : pushBox(q, r, o))) hit = true; } return hit; }
function solidAt(x,z,pad=0) { const r=Math.max(0,pad); for(let i=Math.floor((x-r)/CC);i<=Math.floor((x+r)/CC);i++) for(let j=Math.floor((z-r)/CC);j<=Math.floor((z+r)/CC);j++){ const a=COL.get(ckey(i,j));if(!a)continue;for(const o of a){const ranged=o.y0>-1e8;if(ranged&&!Live.on)continue;const dx=x-o.x,dz=z-o.z;if(Math.abs(dx*o.c-dz*o.s)<o.w+pad&&Math.abs(dx*o.s+dz*o.c)<o.d+pad&&(!ranged||Live.wall(o)))return o;} } return null; }
/* keep-out zones where ordinary houses are not built */
const KEEP = []; let _keepH = null; const keepOut = (x, z) => { for (const k of KEEP) { const dx = x - k.x, dz = z - k.z; if (Math.abs(dx * k.c - dz * k.s) < k.w && Math.abs(dx * k.s + dz * k.c) < k.d) return true; } return false; };

/* ---------------- shop-sign atlas ---------------- */
const SHOPN = ['TONY’S HOAGIES', 'WOODER ICE', 'BEER · DELI', 'THE JAWN SHOP', 'NAIL SALON', 'CHINESE FOOD', 'PIZZA & STEAKS', 'BARBER SHOP', 'LAUNDROMAT', 'DOLLAR JAWN', 'CORNER DELI', 'THRIFT', 'FLOWERS', 'RECORDS', 'TATTOO', 'BAKERY', 'PHO', 'TAQUERIA', 'ROWHOME REALTY', 'KEYS MADE', 'PAPI STORE', 'COFFEE', 'BIKES', 'USED BOOKS', 'GOLD & PAWN', 'TAPROOM', 'GO BIRDS BAR', 'PHARMACY', 'HARDWARE', 'SOFT PRETZELS', 'HALAL MARKET', 'CHEESE & OLIVES'];
let atlasMat = null; function atlas() { if (atlasMat) return atlasMat; const t = canvasTex(1024, 1024, g => { SHOPN.forEach((s, i) => { const x = (i % 2) * 512, y = (i >> 1) * 64, R = new RNG(i + 3), bg = R.pick(['#9d1f24', '#14406e', '#f2ede0', '#1e5b3c', '#f2c12e', '#1b1c20', '#e2571f', '#5b2a6d', '#f6f3ea', '#0d6b72']), lt = /f2ede0|f2c12e|f6f3ea/.test(bg); g.fillStyle = bg; g.fillRect(x, y, 512, 64); g.strokeStyle = lt ? '#b3261e' : '#ffffff66'; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, 502, 54); g.fillStyle = lt ? '#1c1d22' : '#fff'; g.save(); g.translate(x + 256, y + 34); g.scale(1.36, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, s, 340, 46, 800); g.fillText(s, 0, 0); g.restore(); }); }); atlasMat = new T3.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new T3.Color(1, 1, 1), emissiveIntensity: .22, roughness: .8 }); return atlasMat; }
class Quads { constructor(rows = 16) { this.rows = rows; this.p = []; this.u = []; this.n = []; this.i = []; } add(x, y, z, ry, w, h, k) { const b = this.p.length / 3, c = Math.cos(ry) * w / 2, s = Math.sin(ry) * w / 2, u0 = (k % 2) / 2, v1 = 1 - (k >> 1) / this.rows, dv = 1 / this.rows; this.p.push(x - c, y - h / 2, z + s, x + c, y - h / 2, z - s, x + c, y + h / 2, z - s, x - c, y + h / 2, z + s); for (let i = 0; i < 4; i++) this.n.push(Math.sin(ry), 0, Math.cos(ry)); this.u.push(u0, v1 - dv, u0 + .5, v1 - dv, u0 + .5, v1, u0, v1); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } mesh(mat) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return new T3.Mesh(g, mat || atlas()); } }
const SIGNBG = ['#9d1f24', '#14406e', '#f2ede0', '#1e5b3c', '#f2c12e', '#1b1c20', '#e2571f', '#5b2a6d', '#f6f3ea', '#0d6b72', '#24282e', '#7a1c2e'];
function paintSign(g, s, x, y, seed) { const bg = SIGNBG[seed % SIGNBG.length], lt = /f2ede0|f2c12e|f6f3ea/.test(bg); g.fillStyle = bg; g.fillRect(x, y, 512, 64); g.strokeStyle = lt ? '#b3261e' : '#ffffff66'; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, 502, 54); g.fillStyle = lt ? '#1c1d22' : '#fff'; g.save(); g.translate(x + 256, y + 34); g.scale(1.3, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, s, 360, 46, seed % 3 ? 800 : 700); g.fillText(s, 0, 0); g.restore(); }
/* the shops on this tile that carry their real names get a little sign sheet of their own */
function nameMat(names) { const rows = Math.ceil(names.length / 2), t = canvasTex(1024, rows * 64, g => names.forEach((n, i) => { let h = 7; for (const c of n) h = h * 31 + c.charCodeAt(0) >>> 0; paintSign(g, n, (i % 2) * 512, (i >> 1) * 64, h); })); const m = new T3.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new T3.Color(1, 1, 1), emissiveIntensity: .24, roughness: .8 }); m.userData.own = true; return m; }
/* One atlas and one draw per close tile. Each name gets both faces on its own
   geometry so a broken pole cannot damage street signs elsewhere. */
function streetSigns(signs) {
  const names = new Map();
  for (const s of signs) if (!names.has(s.n)) names.set(s.n, names.size);
  const rows = Math.ceil(names.size / 2), Q = new Quads(rows);
  const tex = canvasTex(512, rows * 48, g => {
    g.fillStyle = '#0c6b43'; g.fillRect(0, 0, 512, rows * 48);
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 3;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [n, i] of names) {
      const x = i % 2 * 256, y = (i >> 1) * 48;
      const t = n.replace(/^North /, 'N ').replace(/^South /, 'S ').replace(/^West /, 'W ').replace(/^East /, 'E ').replace(/ Street$/, ' St').replace(/ Avenue$/, ' Ave').replace(/ Boulevard$/, ' Blvd').replace(/ Road$/, ' Rd').replace(/ Lane$/, ' Ln').replace(/ Drive$/, ' Dr');
      g.strokeRect(x + 3, y + 3, 250, 42); fitText(g, t, 236, 36, 700);
      g.fillText(t, x + 128, y + 26, 236);
    }
  });
  for (const { x, y, z, ry, n } of signs) for (const a of [ry, ry + Math.PI]) {
    Q.add(x + Math.sin(a) * .012, y, z + Math.cos(a) * .012, a, 1.5, .28, names.get(n));
  }
  const m = new T3.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new T3.Color(1, 1, 1), emissiveIntensity: .18 });
  m.userData.own = true;
  return Q.mesh(m);
}

/* ---------------- tiles ---------------- */
const FLAT = {}; const Tiles = new Map();
function initCity() {
  const pm = (f, u, d) => makeVC({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: u, depthWrite: !!d, side: d ? T3.DoubleSide : T3.FrontSide }); FLAT.a = pm(-1, -3); FLAT.b = pm(-2, -8); FLAT.c = pm(-3, -13); FLAT.da = pm(-.5, -2, 1); FLAT.db = pm(-1.5, -6, 1); FLAT.dc = pm(-2.5, -11, 1); cutWalls(); fitTowers();
}
/* railings and retaining walls round every open cut. Where a road carries on over the edge only the wall below it is solid, so that nothing you cannot see stands on the asphalt */
function cutWalls() {
  /* a run of wall along (ux, uz) from (x, z), looked at every half unit; (nx, nz) points away from the cut. mouth: over the way into a tunnel, only at street level */
  const run = (o, x, z, ux, uz, nx, nz, len, mouth) => {
    const n = Math.ceil(len * 2), h = len / n, f = o.f((o.ax + o.bx) / 2, (o.az + o.bz) / 2), T = []; for (let k = 0; k < n; k++) { const X = x + ux * (k + .5) * h, Z = z + uz * (k + .5) * h; T.push(cutAt(X + nx * .5, Z + nz * .5) || busGap(X, Z, nx, nz) ? -1e9 : overEdge(o, X, Z, nx, nz) - 1.2); }
    for (let k = 0, j; k < n; k = j) { let y = T[k]; for (j = k + 1; j < n && Math.abs(T[j] - T[k]) < .5; j++) y = Math.min(y, T[j]); if (y < f + .3 || mouth && y < 1e8) continue; const v = (k + j) / 2 * h, X = x + ux * v, Z = z + uz * v, c = addCol(X, Z, .22, (j - k) * h / 2, Math.atan2(ux, uz), 'cut'); if (y < 1e8) { c.y0 = f - 2; c.y1 = y; } if (mouth) { c.y0 = terr(X, Z) - .6; c.y1 = 1e9; } }
  };
  CUTS.forEach((o, i) => {
    if (o.soft) return; const ux = o.ex / o.l, uz = o.ez / o.l, a = Math.atan2(ux, uz), near = k => { const q = CUTS[i + k]; return q && !q.soft && q.r === o.r && Math.hypot(k > 0 ? q.ax - o.bx : q.bx - o.ax, k > 0 ? q.az - o.bz : q.bz - o.az) < .1 ? angDiff(a, Math.atan2(q.ex, q.ez)) * k / 2 : 0; }, B = [near(-1), near(1)];
    /* a piece reaches one unit past its ends (cutAt), and on the outside of a bend as far as the next one */
    for (const sd of [-1, 1]) { const nx = -uz * sd, nz = ux * sd, on = B.map(t => Math.max(1, Math.tan(clamp(t * sd, 0, .6)) * o.w)); run(o, o.ax + nx * o.w - ux * on[0], o.az + nz * o.w - uz * on[0], ux, uz, nx, nz, o.l + on[0] + on[1]); }
    for (const k of [-1, 1]) { const x = k > 0 ? o.bx : o.ax, z = k > 0 ? o.bz : o.az; if (terr(x, z) - o.f(x, z) > 3) run(o, x + ux * k - uz * o.w, z + uz * k + ux * o.w, uz, -ux, ux * k, uz * k, o.w * 2, 1); }
  });
}
/* the edge of a cut that is still level with the ground, where a bus drives over it: roadWorks draws no wall there, so there is none to walk into either */
function busGap(x, z, nx, nz) { const y = terr(x, z); if (!Bus8.way(x, z, y, -2, 99)) return false; const a = groundY(x + nx * .9, z + nz * .9, y + .9), b = groundY(x - nx * .9, z - nz * .9, y + .9); return Math.abs(a - b) < .6 && Bus8.way(x, z, Math.max(a, b)); }
/* the height of the lowest road that carries on over the edge of cut o at this point; 1e9 if none does. nx, nz point away from the cut */
function overEdge(o, x, z, nx, nz) {
  let low = 1e9; Knit.near(o.r ? o.r.i : -1, x, z, 14, (r, d, s) => {
    if (r.gone || d > r.w + (r.c ? SW : 0) + .1 || r.kd(s) === 2) return; const up = r.lifted(s), Y = (u, v) => up ? surfY(r, s, u, v) : terr(u, v);
    for (const k of [-.35, .35]) { const u = x + nx * k, v = z + nz * k, y = Y(u, v); if (groundY(u, v, y + .5) < y - .6) return; } low = Math.min(low, Y(x, z)); }); return low;
}
/* do two turned boxes [x, z, half width, half depth, angle] touch? */
function obbHit(A, B, pad = 0) { const dx = B[0] - A[0], dz = B[1] - A[1], ax = q => [[Math.cos(q[4]), -Math.sin(q[4])], [Math.sin(q[4]), Math.cos(q[4])]], a = ax(A), b = ax(B); for (const n of [...a, ...b]) { const r = q => (m => q[2] * Math.abs(m[0][0] * n[0] + m[0][1] * n[1]) + q[3] * Math.abs(m[1][0] * n[0] + m[1][1] * n[1])); if (Math.abs(dx * n[0] + dz * n[1]) > r(A)(a) + r(B)(b) + pad) return false; } return true; }
/* Real towers are placed at map scale while streets are walkable-size: nudge and shrink each so it stands clear of the pavement */
function fitTowers() {
  const all = [...PHL.skyline, ...PHL.mid], out = [], NK = KEEP.length; if (!PHL.meters) { PHL.meters = 1; for (const b of all) { b.h *= 1 / .3; if (b.m) b.m *= 1 / .3; } } for (const b of all) { const g = b.g, n = g.length / 2; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += g[i * 2]; cz += g[i * 2 + 1]; } cx /= n; cz /= n; let k = .86, ox = cx, oz = cz, rot = 0, le = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = g[j * 2] - g[i * 2], az = g[j * 2 + 1] - g[i * 2 + 1], l = Math.hypot(ax, az); if (l > le) { le = l; rot = Math.atan2(-az, ax); } } const nt = nearTrack(cx, cz, 60); if (nt && nt.d < 16 || Math.hypot(cx, cz) < 27) continue; const pts = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = g[i * 2], az = g[i * 2 + 1], bx = g[j * 2] - ax, bz = g[j * 2 + 1] - az, m = Math.ceil(Math.hypot(bx, bz) / 5); for (let e = 0; e < m; e++) pts.push([ax + bx * e / m, az + bz * e / m]); } let ok = false; for (let it = 0; it < 13 && !ok; it++) { ok = true; for (const [ex, ez] of pts) { const x = cx + (ex - ox) * k, z = cz + (ez - oz) * k, q = roadAt(x, z, 16); if (!q) continue; const need = q.r.w + SW + .15 - q.d; if (need > 0) { ok = false; const p = q.r.pos(q.s), dx = cx - p.x, dz = cz - p.z, l = Math.hypot(dx, dz) || 1; cx += dx / l * Math.min(need, 2) * .6; cz += dz / l * Math.min(need, 2) * .6; } } if (!ok) k *= .93; } let ng, ex, ez; const build = () => { ng = []; ex = ez = 0; for (let i = 0; i < n; i++) { const x = (g[i * 2] - ox) * k, z = (g[i * 2 + 1] - oz) * k; ng.push(cx + x, cz + z); const a = rot, u = x * Math.cos(a) - z * Math.sin(a), v = x * Math.sin(a) + z * Math.cos(a); ex = Math.max(ex, Math.abs(u)); ez = Math.max(ez, Math.abs(v)); } }; build(); while (k >= .4 && out.some(q => Math.abs(q.o[0] - cx) < 60 && Math.abs(q.o[1] - cz) < 60 && obbHit(q.o, [cx, cz, ex, ez, rot], .3))) { k *= .9; build(); } if (k < .4 || ex < 1.6 || ez < 1.6) continue; if (KEEP.slice(0, NK).some(q => { const u = Math.hypot(ex, ez), d = Math.hypot(q.x - cx, q.z - cz); if (d > u + Math.hypot(q.w, q.d)) return false; const dx = cx - q.x, dz = cz - q.z; return Math.abs(dx * q.c - dz * q.s) < q.w + Math.max(ex, ez) * .8 && Math.abs(dx * q.s + dz * q.c) < q.d + Math.max(ex, ez) * .8; })) continue; b.g = ng; b.o = [cx, cz, ex, ez, rot]; _keepH = null; out.push(b); { let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += ng[i * 2] * ng[j * 2 + 1] - ng[j * 2] * ng[i * 2 + 1]; } if (Math.abs(ar) / 2 > ex * ez * 4 * .86) addCol(cx, cz, ex * .98, ez * .98, rot, 'tower'); else for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = ng[i * 2], az = ng[i * 2 + 1], bx = ng[j * 2] - ax, bz = ng[j * 2 + 1] - az, l = Math.hypot(bx, bz); if (l > .3) addCol(ax + bx / 2, az + bz / 2, l / 2, .3, Math.atan2(-bz, bx), 'tower'); } } KEEP.push({ x: cx, z: cz, w: ex + 1, d: ez + 1, c: Math.cos(rot), s: Math.sin(rot) }); } PHL.fit = out;
}
const keepNear = (x, z, own) => { if (!_keepH) { _keepH = new Map(); for (const k of KEEP) { const e = Math.max(k.w, k.d) * 1.42; for (let i = Math.floor((k.x - e) / 32); i <= Math.floor((k.x + e) / 32); i++) for (let j = Math.floor((k.z - e) / 32); j <= Math.floor((k.z + e) / 32); j++) { const q = ckey(i, j); if (!_keepH.has(q)) _keepH.set(q, []); _keepH.get(q).push(k); } } } const a = _keepH.get(ckey(Math.floor(x / 32), Math.floor(z / 32))); if (a) for (const k of a) { if (k.own !== undefined && k.own === own) continue; const dx = x - k.x, dz = z - k.z; if (Math.abs(dx * k.c - dz * k.s) < k.w && Math.abs(dx * k.s + dz * k.c) < k.d) return true; } return false; };
/* is a point usable for a lot fronting road r, o units from its centreline? */
function lotOK(x, z, r, o, an) {
  if (isWater(x, z) || keepNear(x, z, r.i)) return false; const max = o + 12, n = Math.ceil((max + 12) / FC), ci = Math.floor(x / FC), cj = Math.floor(z / FC);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = FH.get((ci + i) * 8192 + cj + j); if (!c) continue; for (const S of c) { if (S[0] === r.i) continue; const ex = S[3] - S[1], ez = S[4] - S[2], l = ex * ex + ez * ez || 1; let t = ((x - S[1]) * ex + (z - S[2]) * ez) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - S[1] - ex * t, dz = z - S[2] - ez * t, q = ROADS[S[0]]; if (Math.abs(dx) > q.w + 13 || Math.abs(dz) > q.w + 13) continue; const e = Math.hypot(dx, dz) - q.w; if (e > 13) continue; if (e < SW + .15) return false; if (r.hood) continue; /* its ground is already set aside */ let a = Math.abs(Math.atan2(ex, ez) - an) % Math.PI; if (a > Math.PI / 2) a = Math.PI - a; if (a < .62) { if (e < o - r.w - .01) return false; } else if (q.c && (q.c < r.c || q.c === r.c && q.i < r.i) && e < SW + 11.2) return false; } } const t = nearTrack(x, z, 12); if (t) { if (t.d < (t.y > 3 ? 9.7 : 7.2) && (t.y > .3)) return false; if (t.y < .4 && t.d < 8) return false; } return true; }
/* blocks.js holds one character per building slot, worked out ahead of time from real footprints (Overture / OpenStreetMap / Microsoft):
   how tall the real building there is, whether it is a church or a works, or nothing at all where the real block is open or two buildings would collide */
const BLKA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-./:;<=>?@[]^_{|}~';
/* Air.fresh clears SPOTS when player lines change. Build the two indexes
   together so an edited stop immediately moves both exclusion zones. */
const SPOTS = [], spotsByTile = new Map(), parkingByCell = new Map();
let indexedCars = -1;
function indexSpots() {
  if (SPOTS.length && indexedCars === CARKEEP.length) return;
  SPOTS.length = 0; spotsByTile.clear(); parkingByCell.clear();
  const cover = (map, size, x, z, r, item) => {
    for (let i = Math.floor((x - r) / size); i <= Math.floor((x + r) / size); i++)
      for (let j = Math.floor((z - r) / size); j <= Math.floor((z + r) / size); j++) {
        const k = tkey(i, j);
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(item);
      }
  };
  const spot = (x, z) => { const s = [x, z]; SPOTS.push(s); cover(spotsByTile, TILE, x, z, 30, s); };
  const park = (x, z, r = 5) => cover(parkingByCell, FC, x, z, r, { x, z, r });
  for (const e of ENTS) {
    for (const u of [-1.2, .8, 3]) spot(e.x + Math.sin(e.ry) * u, e.z + Math.cos(e.ry) * u);
    park(e.x, e.z);
  }
  for (const d of DOCKS) spot(d.x, d.z);
  for (const s of STOPS) if (s.curb) for (const p of s.sp) { spot(p.x, p.z); park(p.x, p.z, 8); }
  for (const P of PLACES) for (const u of [0, 5]) {
    const m = P.mark || P.B.door || P.B.mark, q = L2W(P, m[0], Math.max(m[1], 0) + u);
    park(q.x, q.z, 6);
  }
  for (const p of CARKEEP) park(p.x, p.z, p.r || 5);
  indexedCars = CARKEEP.length;
}
function clearSpots(T) {
  indexSpots();
  const bucket = spotsByTile.get(tkey(T.i, T.j));
  if (!bucket) return;
  const cx = (T.i + .5) * TILE, cz = (T.j + .5) * TILE, near = bucket.filter(s => Math.abs(s[0] - cx) < TILE / 2 + 30 && Math.abs(s[1] - cz) < TILE / 2 + 30); if (!near.length) return;
  const hit = L => { const c = Math.cos(L.ry), s = Math.sin(L.ry); return near.some(p => { const dx = p[0] - L.x, dz = p[1] - L.z; return Math.abs(dx * c - dz * s) < L.w / 2 + 1 && Math.abs(dx * s + dz * c) < L.d / 2 + 1; }); };
  T.lots = T.lots.filter(L => { if (!hit(L)) return true; const r = ROADS[L.r], w = L.w, s0 = L.s; for (const k of [1, .8, .62, .45]) for (const e of k < 1 ? [-1, 1] : [0]) { L.w = w * k; L.s = s0 + e * w * (1 - k) / 2; const p = r.pos(L.s, L.sd * (L.f + L.d / 2)); L.x = p.x; L.z = p.z; if (L.w > 3.2 && !hit(L)) return true; } return false; });
}
function realLots(T) {
  T.lots = T.lots.filter(L => { const v = BLKA.indexOf((BLK[L.r] || '')[L.i4]); if (v === 0) return false; if (v < 0) return true; const ty = Math.floor((v - 1) / 29), n = (v - 1) % 29 + 1;
    if (L.k === 'row') { const f = clamp(n, 1, 6); L.fl = f; if (ty === 2 && L.st === 0) L.st = 2; L.h = f * 3.05 + (L.st === 6 ? .3 : .55) + (L.mod ? 1.2 : 0); if (L.shop >= 0 && L.h < 4) L.h = 4.4; } else if (L.k === 'big') { L.h = Fill.height(L) ?? clamp(4 + n * 1.5, 6.5, 47); if (ty === 2 && L.h < 17) L.st = 2; } else L.h = clamp(4.6 + n * 1.5, 6.4, 11); if (ty === 1) L.church = 1; const N = BLKN[L.r + '.' + L.i4]; if (N !== undefined && L.shop >= 0) L.nm = N; return true; });
}
const inPark = (x, z) => isPark(x, z) || (!planTile.raw && LandUse.treePark(x,z));
/* the tracks are wider where a station is, so a house the map has beside them may not fit */
function lotOnRail(L, margin=.35) { const c = Math.cos(L.ry), s = Math.sin(L.ry), y = terr(L.x, L.z); for (const u of [-.5, 0, .5]) for (const v of [-.5, 0, .5]) { const a = u * L.w, b = v * L.d; if (Fix.onRail(L.x + c * a + s * b, L.z - s * a + c * b, y - 1, y + L.h, null, margin)) return true; } return false; }
/* Woodland follows the mapped park boundary. Clear the trail corridor after planting. */
function forestPatch(T){
  const clear=(x,z,pad=1)=>LandUse.treePark(x,z,pad)&&!isWater(x,z)&&!keepNear(x,z)&&!overCut(x,z,pad+1)&&!inTheWay(x,z,pad+2,pad+4)&&!Route.hit(x,z,pad+1)&&!solidAt(x,z,pad);
  const R=new RNG(T.i*127003+T.j*9719+1907);
  // Jittered grid covers the full tile, including the edges. Smaller mapped
  // parks retain open lawns; conservation/watershed parks become woodland.
  let added=0;
  for(let gz=5;gz<TILE-3;gz+=9)for(let gx=5;gx<TILE-3;gx+=9){
    if(added>=100)break;
    const x=T.i*TILE+gx+R.r(-2,2),z=T.j*TILE+gz+R.r(-2,2),sz=R.r(1.8,3.2);
    if(!LandUse.forest(x,z)&&R.f()>.22)continue;
    if(!clear(x,z,sz*1.2)||T.trees.some(t=>Math.hypot(x-t[0],z-t[1])<4+(sz+t[2])*.35))continue;
    T.trees.push([x,z,sz,R.i(0,8)]);added++;
  }
  Greenways.clear(T);
}
/* the pieces of road to draw in a tile. TR counts in blocks of eight units and leaves out the end of a road that fills less than half of one; it comes here as a piece of its own, or a raised road would have a gap in it there */
const roadsIn = (i, j) => (TR.get(tkey(i, j)) || []).flatMap(q => { const l = ROADS[q[0]].len, d = l - q[2]; return d > .2 && d <= 4 ? [q, [q[0], q[2], l]] : [q]; });
function planTile(i, j) { // decide every lot once; geometry layers are made from this plan
  const T = { i, j, lots: [], rng: TR.get(tkey(i, j)) || [], run: roadsIn(i, j), x: [], trees: [], cars: [], lamps: [], poles: [], mur: [] }, R = new RNG(i * 7919 + j * 104729 + 77), cx = (i + .5) * TILE, cz = (j + .5) * TILE;
  for (const [ri, s0, s1] of T.rng) {
    const r = ROADS[ri]; if (r.bfb || r.xt) continue; const G = 22, O = r.off || 0; for (const sd of [-1, 1]) for (let k = Math.max(-1, Math.ceil((s0 - O) / G - .5)); (k + .5) * G + O < s1; k++) {
      const sc = (k + .5) * G + O; if (sc < s0 || sc - 11 < -13 || sc + 11 > r.len + 13) continue; const whole = sc - 11 > 0 && sc + 11 < r.len; const c = r.pos(sc, sd * (r.w + 9)), H = r.hood || hoodAt(c.x, c.z), S = H.st, Q = new RNG(ri * 131 + k * 17 + sd * 7), front0 = r.w + SW; if (r.c === 0) { continue; }
      if (inPark(c.x, c.z)) { for (let n = 0; n < 4; n++) { const p = r.pos(sc + Q.r(-10, 10), sd * (front0 + Q.r(1, 16))); if (!isWater(p.x, p.z) && !keepNear(p.x, p.z)) { const t = nearTrack(p.x, p.z, 9); if (!t || t.y < -3) T.trees.push([p.x, p.z, Q.r(1.5, 3.2), Q.i(0, 8)]); } } continue; }
      const shop = r.shop && !S.big, ang = r.ang(sc), a2 = ang + Math.PI / 2, face = sd > 0 ? a2 : a2 + Math.PI; // local +z faces the street
      const put = (s, w, want, set, o) => {
        const f = front0 + set; let d = r.hood ? 5.7 : want;
        const ok = dd => {
          const g = f + dd;
          for (const e of [-w / 2 + .15, w / 2 - .15]) {
            const p = r.pos(s + e, sd * g);
            if (!lotOK(p.x, p.z, r, g, ang)) return false;
          }
          return true;
        };
        // Shortening a lot can clear its rear corners, never its frontage.
        if (!ok(.2)) return null;
        while (d > 4.4 && !ok(d)) d -= 1.6;
        if (d <= 4.4) { d = 4.6; if (!r.c || r.hood || !ok(d) || !Fix.byLane(r.pos(s).x, r.pos(s).z)) return null; }
        /* shallow houses back onto a lane */ if (r.K && Math.abs(r.rel(s)) > .7) return null; const p = r.pos(s, sd * (f + d / 2)), L = Object.assign({ x: p.x, z: p.z, w, d, ry: face, r: ri, s, sd, f, H, i4: ((k + 1) * 2 + (sd > 0 ? 1 : 0)) * 4 + (o.n !== undefined ? o.n : Math.abs(s - sc) < .1 ? 0 : s < sc ? 1 : 2) }, o); T.lots.push(L); return L;
      };
      if (S.house) { for (const e of Q.chance(.55) ? [-5.6, 5.6] : [0]) { const L = put(sc + e, Q.r(8, 10), Q.r(8, 9.5), Q.r(4.2, 7), { k: 'house', h: Q.r(7.4, 9.4), c: S.stoneH && Q.chance(.65) ? Q.pick(BR.stone) : Q.pick(H.pal) }); if (L) { const p = r.pos(sc + e + Q.r(-4, 4), sd * (front0 + 1.8)); T.trees.push([p.x, p.z, Q.r(1.3, 2.8), Q.i(0, 8)]); if (S.stoneH) { const q = r.pos(sc + e, sd * (L.f + L.d + 3)); if (lotOK(q.x, q.z, r, L.f + L.d + 3, ang)) T.trees.push([q.x, q.z, Q.r(2, 3.8), Q.i(0, 8)]); } } } continue; }
      if (whole && (S.big || S.loft && Q.chance(S.loft))) { const st = S.big ? Q.pick(S.st) : 2, L = put(sc, 21.7, Q.r(12, 15), 0, { k: 'big', h: S.big ? lerp(S.h[0], S.h[1], Q.f() ** 1.7) : Q.pick([10.5, 14]), st, c: Q.pick(S.big && S.st[0] !== 2 ? BR.cc : BR.ind) }); if (L) { T.trees.push(...(Q.chance(S.tree * 2) ? [[...(p => [p.x, p.z])(r.pos(sc + 5, sd * (r.w + 1.1))), 1.1, Q.i(0, 8)]] : [])); if (S.mural && Q.chance(S.mural * .5)) L.mural = Q.i(0, 99); continue; } }
      if (S.vac && Q.chance(S.vac) && !shop && (planTile.raw || ![8,9,10,11,12].includes(LandUse.at(c.x,c.z)))) { for (let n = 0; n < 3; n++) { const p = r.pos(sc + Q.r(-9, 9), sd * (front0 + Q.r(2, 8))); if (lotOK(p.x, p.z, r, front0 + 5, ang)) T.trees.push([p.x, p.z, Q.r(1, 2), Q.i(0, 8)]); } continue; }
      const base = Q.pick(H.pal), fl = Q.pick(S.fl || [2, 3, 3]); let gapL = true; for (let n = 0; n < 4; n++) {
        const s = sc - 11 + 5.5 * (n + .5), corner = n === 0 || n === 3, sh = r.hood ? false : shop ? Q.chance(.86) : Q.chance(S.shop || 0) || corner && S.deco && Q.chance(.05), mod = S.mod && Q.chance(S.mod) && !sh, por = S.porch && !sh && !shop, f = sh || Q.chance(.72) ? fl : Q.pick(S.fl || [2, 3, 3]), stone = S.st === 8 && (!S.mix || Q.chance(1 - S.mix)), tw = S.twin && !shop ? (n % 2 ? .35 : -.35) : 0;
        if (s < 3 || s > r.len - 3) { gapL = true; continue; } const L = put(s - tw, 5.46 - Math.abs(tw) * 2 * .9, por ? 9 : Q.r(8.6, 10.5), por ? S.set : 0, { k: 'row', fl: f, h: f * 3.05 + (S.st === 6 ? .3 : .55) + (mod ? 2.2 : 0), st: sh ? 1 : mod ? 7 : stone ? 8 : S.st === 8 || Array.isArray(S.st) || S.st === undefined ? 0 : S.st, c: mod ? Q.pick(['#6d7478', '#b9b4aa', '#50616b', '#3f464b']) : S.deco || Q.chance(.4) ? Q.pick(H.pal) : base, shop: sh ? Q.i(0, 31) : -1, por, mod, q: Q.i(0, 9999), n });
        if (!L) { gapL = true; continue; } if (gapL && L.h > 6 && S.mural && Q.chance(S.mural)) L.mural = Q.i(0, 99), L.ms = -1; gapL = false; if (Q.chance(S.tree * .45)) { const p = r.pos(s, sd * (r.w + 1)); T.trees.push([p.x, p.z, S.porch ? Q.r(1.1, 2) : Q.r(.8, 1.2), Q.i(0, 8)]); }
      }
    }
    // kerbside: parked cars, lamps, poles
    const H = hoodAt(cx, cz); for (let s = Math.ceil(s0 / 6.4) * 6.4; s < s1; s += 6.4) { if (r.c === 0) break; for (const sd of r.w < 4 ? [1] : [-1, 1]) { const lane = Greenways.lane(r,s,sd);
      if (lane && !['Parking protected','Sharrow','Shared Use Sidepath'].includes(lane.kind)) continue;
      const p = r.pos(s, sd * (r.w - (lane?.kind === 'Parking protected' ? 2.94 : .95))); if (hash2(ri * 7 + sd, s | 0) > .5 || isWater(p.x, p.z)) continue; if (r.lifted(s) || Math.abs(angDiff(r.ang(Math.max(0, s - 9)), r.ang(Math.min(r.len, s + 9)))) > .24) continue; const q = roadAt(p.x, p.z, 14, ri); if (q && q.d < q.r.w + 4.5 || noPark(p.x, p.z) || overCut(p.x, p.z, 1.6) || inBusLane(p.x, p.z, r.ang(s))) continue; const nt = nearTrack(p.x, p.z, 8); if (nt && nt.d < 5.5 && nt.y > -3 && nt.y < 3 || T.cars.some(c => Math.hypot(c[0] - p.x, c[1] - p.z) < 4.6) || Fix.G && Fix.onRail(p.x, p.z, terr(p.x, p.z), terr(p.x, p.z) + 1.6, null, 1)) continue; T.cars.push([p.x, p.z, r.ang(s) + (sd > 0 ? Math.PI : 0), Math.floor(hash2(s | 0, ri) * 8)]); } }
    if (r.c > 0) for (let s = Math.ceil(s0 / 26) * 26; s < s1; s += 26) { const sd = (Math.round(s / 26) % 2) * 2 - 1, p = r.pos(s, sd * (r.w + .45)), q = roadAt(p.x, p.z, 12, ri); if (q && q.d < q.r.w + .8 || overCut(p.x, p.z, .4) && !r.lifted(s)) continue; T.lamps.push([p.x, p.z, r.ang(s), sd, r.w, roadY(p.x, p.z, r, s)]); }
    if (H.st.wire && r.c >= 3) for (let s = Math.ceil(s0 / 24) * 24; s < s1; s += 24) if (s + 24 < r.len && ![0, 6, 12, 18, 24].some(u => { const p = r.pos(s + u, r.w + .55), q = roadAt(p.x, p.z, 14, ri), t = nearTrack(p.x, p.z, 9); if (t && t.d < 7 && t.y > -2 && t.y < 9) return 1; return q && (u === 0 && q.d < q.r.w + .4 || q.d < q.r.w + 1 && Math.abs(q.r.hs(q.s) - terr(p.x, p.z)) > 1.2 || q.r.c === 0 && q.d < q.r.w + 1); })) T.poles.push([ri, s]);
    // crossings
    for (const [rj, t0, t1] of T.rng) { if (rj <= ri) continue; const b = ROADS[rj]; for (let a = Math.max(1, r.seg(s0)); a < r.p.length && r.cum[a - 1] < s1; a++) for (let c = Math.max(1, b.seg(t0)); c < b.p.length && b.cum[c - 1] < t1; c++) { const [x1, y1] = r.p[a - 1], [x2, y2] = r.p[a], [x3, y3] = b.p[c - 1], [x4, y4] = b.p[c], den = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3); if (Math.abs(den) < 1e-6) continue; const u = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / den, v = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / den; if (u < 0 || u > 1 || v < 0 || v > 1) continue; const x = x1 + (x2 - x1) * u, z = y1 + (y2 - y1) * u; /* one street in two pieces is not a junction */ if (Math.abs(den) < .4 * Math.hypot(x2 - x1, y2 - y1) * Math.hypot(x4 - x3, y4 - y3)) { const e = lerp(r.cum[a - 1], r.cum[a], u), f = lerp(b.cum[c - 1], b.cum[c], v); if (Math.min(e, r.len - e) < 3 && Math.min(f, b.len - f) < 3) continue; } if (Math.floor(x / TILE) === i && Math.floor(z / TILE) === j && r.c && b.c && Math.abs(r.hs(lerp(r.cum[a - 1], r.cum[a], u)) - b.hs(lerp(b.cum[c - 1], b.cum[c], v))) < 1) T.x.push({ x, z, a: ri, b: rj, aa: Math.atan2(x2 - x1, y2 - y1), ba: Math.atan2(x4 - x3, y4 - y3) }); } }
  }
  // open parkland and river banks
  for (let n = 0; n < 26; n++) { const x = i * TILE + R.r(0, TILE), z = j * TILE + R.r(0, TILE), pk = isPark(x, z); if (!pk && !(R.chance(.3) && hoodAt(x, z).st.house) || isWater(x, z) || keepNear(x, z)) continue; const q = roadAt(x, z, 20); if (q && q.d < q.r.w + (pk ? 4 : 18)) continue; const t = nearTrack(x, z, 12); if (t && t.y > -4 || overCut(x, z, 3)) continue; T.trees.push([x, z, R.r(2, 4), R.i(0, 8)]); }
  if (!CityScale.metric && typeof BLK !== 'undefined' && !planTile.raw) realLots(T); if (!planTile.raw) for (const L of T.lots) LandUse.apply(L, !CityScale.metric && typeof BLKN!=='undefined' ? BLKN[L.r+'.'+L.i4] : undefined, hash2); clearSpots(T); if (!planTile.raw) T.lots = T.lots.filter(L => !overCut(L.x, L.z, 1) && !lotInRoad(L) && !(Fix.G && lotOnRail(L)));
  if (!planTile.raw && !CityScale.metric) { District.plan(T); Fill.plan(T); }
  for (const L of T.lots) { const f = L.d / 2, x = L.x + Math.sin(L.ry) * f, z = L.z + Math.cos(L.ry) * f; L.y = terr(x, z); L.fd = clamp(L.y - terrMin(L.x, L.z, L.w, L.d, L.ry) + .5, .6, 9); /* its foundation stops short of a tunnel or station underneath */ if (L.fd > 1) { const c = Math.cos(L.ry), s = Math.sin(L.ry); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = i / 4 * L.w, b = j / 4 * L.d, y = Sub.roof(L.x + a * c + b * s, L.z - a * s + b * c); if (y !== null) L.fd = Math.min(L.fd, Math.max(.6, L.y - y - .1)); } } }
  T.bush = []; for (const L of T.lots) if (L.k === 'house') for (const u of [-.36, .4]) if (hash2(L.x + u * 9 | 0, L.z | 0) < .7) { const c = Math.cos(L.ry), s = Math.sin(L.ry), a = u * L.w, f = L.d / 2 + .75, t = [L.x + c * a + s * f, L.z - s * a + c * f, .95 + hash2(L.z | 0, u * 90 | 0) * .5]; t.bush = 1; if (!Route.hit(t[0], t[1], t[2] * 1.1)) T.bush.push(t); } T.colO = T.lots.map(L => addCol(L.x, L.z, L.w / 2, L.d / 2, L.ry, 'lot')); for (const c of T.cars) {
    const k = parkKind(c[0], c[1]), shape = typeof Coachwork !== 'undefined' && Coachwork.shapes.get(k);
    const o = addCol(c[0], c[1], shape?.w || .85, shape?.L || 2.1, c[2], 'car');
    o.vehicle = { k, parked: c }; T.colO.push(o);
  }
  if(!planTile.raw){ T.trees=T.trees.filter(t=>LandUse.treePark(t[0],t[1],t[2]*1.2)); forestPatch(T); T.trees=T.trees.filter(([x,z])=>!District.near(x,z,.4)); }
  // trunks, lamp posts and poles are solid too, and nothing grows through a wall
  T.trees = T.trees.filter(t => { if ((!planTile.raw && !LandUse.treePark(t[0],t[1],t[2]*1.2)) || NOTREE.some(n => Math.hypot(n[0] - t[0], n[1] - t[1]) < n[2]) || inTheWay(t[0], t[1], .55 + t[2] * .085, 1.4 + t[2] * .5) || Route.hit(t[0], t[1], .3 + t[2] * 1.05) || Fix.onRail && Fix.G && (y => Fix.onRail(t[0], t[1], y, y + 7 * t[2], null, t[2] * 1.1))(terr(t[0], t[1]))) return false; const o = solidAt(t[0], t[1], .35); return !o || o.tag === 'prop'; }); T.lamps = T.lamps.filter(l => !inTheWay(l[0], l[1], .2, 1.5) && !Route.hit(l[0], l[1], .15)); for (const t of T.trees) { const r = .1 + t[2] * .085; T.colO.push(addCol(t[0], t[1], r, r, 0, 'prop')); } for (const l of T.lamps) T.colO.push(addCol(l[0], l[1], .08, .08, 0, 'prop')); T.poles = T.poles.filter(([ri, s]) => { ROADS[ri].pos(s, ROADS[ri].w + .55, _tr); return !inTheWay(_tr.x, _tr.z, .3, 1.5) && !Route.hit(_tr.x, _tr.z, .2); }).filter(([ri, s]) => !ROADS[ri].lifted(s) && !ROADS[ri].lifted(Math.min(s + 24, ROADS[ri].len))); deckRails(T); hwRails(T); for (const [ri, s] of T.poles) { const p = ROADS[ri].pos(s, ROADS[ri].w + .55); if (!isWater(p.x, p.z)) T.colO.push(addCol(p.x, p.z, .13, .13, 0, 'prop')); }
  return T;
}
/* solid railings on bridges, only for whoever is up there */
function deckRails(T) { for (const [ri, s0, s1] of T.run) { const r = ROADS[ri]; if (!r.c) continue; /* the walls beside a street that carries on over a cut */ if (!r.bfb) for (const [, , W] of decksOver(r, s0, s1)) for (const [ax, az, bx, bz, cx, cz, dx, dz, ya, yb] of W) { const c = addCol((ax + bx + cx + dx) / 4, (az + bz + cz + dz) / 4, .16, Math.hypot(bx - ax, bz - az) / 2 + .25, Math.atan2(bx - ax, bz - az), 'rail'); c.y0 = Math.min(ya, yb) - .3; c.y1 = Math.max(ya, yb) + 2.4; T.colO.push(c); } if (!r.K) continue; const o = r.w + SW - .1; for (const sd of [-1, 1]) for (const [u, v] of railRuns(r, s0, Math.min(s1, r.len), sd, o)) { const m = (u + v) / 2; if (!r.lifted(m) || r.rel(m) < .7) continue; const p = r.pos(m, sd * o), h = r.hs(m), q = deckAt(r.pos(m, sd * (o + 1.6), _rv).x, _rv.z, h + 1, 0); if (q && q.r !== r && Math.abs(q.y - h) < 1) continue; const c = addCol(p.x, p.z, .16, (v - u) / 2 + .1, r.ang(m), 'rail'); c.y0 = h - 1; c.y1 = h + 2.4; T.colO.push(c); } } }
/* lay a flat piece on the ground. It is always cut into the same number of strips across, so that neighbours share every point and no crack shows, and cut along its length wherever the ground would come through */
function drape(G, A, B, C, D, y, col, gl, n, mix) {
  const w = Math.hypot(A[0] - D[0], A[2] - D[2]), k = w > 7 ? 4 : w > 1.4 ? 2 : 1, at = (u, v) => { const a = (1 - u) * (1 - v), b = u * (1 - v), c = u * v, d = (1 - u) * v, x = A[0] * a + B[0] * b + C[0] * c + D[0] * d, z = A[2] * a + B[2] * b + C[2] * c + D[2] * d, t = terr(x, z) + y; return [x, mix ? Math.max(t, A[1] * a + B[1] * b + C[1] * c + D[1] * d) : t, z]; };
  const L = [at(0, 0)], R = [at(1, 0)]; for (let i = 1; i <= k; i++) { L.push(at(0, i / k)); R.push(at(1, i / k)); } let m = 1; for (let i = 0; i <= k && m < 4; i++) for (const u of [.5, .25, .75]) { const d = at(u, i / k)[1] - lerp(L[i][1], R[i][1], u); if (d > .02 || d < -.12) { m = Math.max(m, u === .5 ? 2 : 4); } }
  let P = L; for (let r = 1; r <= m; r++) { const Q = r === m ? R : L.map((_, i) => at(r / m, i / k)); for (let i = 0; i < k; i++) G.quad(P[i], Q[i], Q[i + 1], P[i + 1], col, gl); P = Q; }
}
/* a strip beside the asphalt, wider than a kerb */
const isPavement = (r, a, b) => a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > r.w - .4 && Math.abs(b - a) > .5;
const roadStrip = (g, r, s0, s1, a, b, y, col, gl) => { if (Knit.any(r, s0, s1)) { knitStrip(g, r, s0, s1, a, b, y, col, gl); return; } const cut = [s0]; for (let i = 0; i < r.cum.length; i++) if (r.cum[i] > s0 + .2 && r.cum[i] < s1 - .2) cut.push(r.cum[i]); cut.push(s1); const p = V3(), q = V3(); let P = null; for (let i = 0; i < cut.length; i++) { const seg = i ? Math.max(1, Math.ceil((cut[i] - cut[i - 1]) / 9)) : 1; for (let k = i ? 1 : 0; k <= (i ? seg : 0); k++) { const s = i ? lerp(cut[i - 1], cut[i], k / seg) : s0, u = clamp(s, 0, r.len); r.pos(u, a, p); r.pos(u, b, q); const L = r.lifted(u), h = L ? r.hs(u) : 0, N = [[p.x, (L ? h : terr(p.x, p.z)) + y, p.z], [q.x, (L ? h : terr(q.x, q.z)) + y, q.z], L, L ? h - terr(p.x, p.z) : 0, u]; if (P) { const G = g.up && (L || P[2]) ? g.up : g; if (CH2.size && !(L || P[2])) stripCut(G, r, P, N, col, gl, y, isPavement(r, a, b)); else if (L || P[2]) { if (Math.abs(P[3]) < .8 && Math.abs(N[3]) < .8 && r.kd(u) !== 1 && r.kd(P[4]) !== 1) drape(G, P[0], N[0], N[1], P[1], y, col, gl, 0, 1); else G.quad(P[0], N[0], N[1], P[1], col, gl); } else drape(G, P[0], N[0], N[1], P[1], y, col, gl, 0); } P = N; } } };
/* a rounded end, so two streets that meet at an angle leave no wedge of grass between them and dead ends look finished */
function roadCap(g, r, e, R, y, col) { R = Math.min(R, capR(r, e)); if (R <= 0) return; const u = e ? r.len : 0, p = r.pos(u), a0 = r.ang(u) + (e ? 0 : Math.PI), L = r.lifted(u), G = L ? g.up : g, h = r.hs(u), V = k => { const a = a0 - Math.PI / 2 + Math.PI * k / 8, x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R; return [x, (L ? surfY(r, u, x, z) : terr(x, z)) + y, z]; }, c = [p.x, (L ? surfY(r, u, p.x, p.z) : terr(p.x, p.z)) + y, p.z], walk = R > r.w + .1; for (let k = 0; k < 8; k++) { const A = V(k), B = V(k + 1); if (walk) { const m = r.w / R, C = A.map((v, i) => c[i] + (v - c[i]) * m), D = B.map((v, i) => c[i] + (v - c[i]) * m); if (!inLane(r, (A[0] + D[0]) / 2, (A[2] + D[2]) / 2, c[1])) G.quad(C, A, B, D, col); } else G.quad(c, A, B, B, col); } }
/* a street that runs alongside a shallow cut stops at its edge; one that crosses it, or has room above it, stays whole */
function stripCut(G, r, P, N, col, gl, y, walk) { const xs = [P[0][0], P[1][0], N[0][0], N[1][0]], zs = [P[0][2], P[1][2], N[0][2], N[1][2]], C = cutsNear(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)), dx = N[0][0] - P[0][0], dz = N[0][2] - P[0][2], dl = Math.hypot(dx, dz) || 1, H = C.filter(o => walk && tight(r, o) || o.r !== r && !(o.r && Math.max(terr(o.ax, o.az) - o.r.hs(o.s0), terr(o.bx, o.bz) - o.r.hs(o.s1)) < .9) && !deepCut(o) && Math.abs(dx * o.ez - dz * o.ex) / dl / o.l <= .35); if (!H.length) { drape(G, P[0], N[0], N[1], P[1], y, col, gl, 0); return; } let A = [[P[0], N[0], N[1], P[1]]]; for (const o of H) A = punch(A, cutQuad(o)); for (const q of A) for (let i = 1; i < q.length - 1; i++) G.quad(q[0], q[i], q[i + 1], q[i + 1], col, gl); }
/* two builders in one: flat things on the ground go to the first, anything on a raised or sunken road to .up */
const duo = () => { const g = new GB(); g.up = new GB(); return g; };
/* no parked cars in front of entrances, bus and trolley stops, or share-car spots */
/* may something stand here? Not on any road, ramp or railway, above or below, whichever tile it belongs to */
const _tr = V3();
function inTheWay(x, z, pad = .3, tr = 2.2) {
  const ci = Math.floor(x / FC), cj = Math.floor(z / FC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const S of FH.get((ci + i) * 8192 + cj + j) || []) { const q = ROADS[S[0]], ex = S[3] - S[1], ez = S[4] - S[2], l = ex * ex + ez * ez || 1; let t = ((x - S[1]) * ex + (z - S[2]) * ez) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - S[1] - ex * t, dz = z - S[2] - ez * t, reach = q.w + (q.c ? pad : pad + .9); if (Math.abs(dx) < reach && Math.abs(dz) < reach && Math.hypot(dx, dz) < reach && q.kd(S[5] + Math.sqrt(l) * t) !== 2) return q; }
  const k = nearTrack(x, z, 9); if (k && k.d < tr + LN[k.id].off(k.s)) { const l = LN[k.id], kd = l.kd(k.s); if (kd !== 2 && l.y(k.s) - terr(x, z) > -9) return l; } return null;
}
/* a building whose footprint reaches into a street, ramp or railway is left out */
/* does a street or a bus route pass under any part of this building? Looked at every 3.5 units or closer: the narrowest street is twice that wide */
function lotInRoad(L) { if (Route.hit(L.x, L.z, Math.min(L.w, L.d) / 2 - .6)) return true; const c = Math.cos(L.ry), s = Math.sin(L.ry), nu = Math.ceil(L.w / 7), nv = Math.ceil(L.d / 7); for (let u = -nu; u <= nu; u++) for (let v = -nv; v <= nv; v++) { const a = u / nu * L.w / 2, b = v / nv * L.d / 2; if (inTheWay(L.x + a * c + b * s, L.z - a * s + b * c, -.1, -.6) || Route.hit(L.x + a * c + b * s, L.z - a * s + b * c, .1)) return true; } return false; }
/* the room buses and trolleys need as they go by: nobody may park in it */
const BUSWAY = new Map();
function inBusLane(x, z, an) {
  if (!BUSWAY.size) for (const id in LN) { const l = LN[id]; if (!l.street) continue; const p = V3(), A = V3(), B = V3(); for (let s = -7.5; s < l.len + 8; s += 2.5) { if (l.kd(clamp(s, 0, l.len)) !== 9) continue; for (const d of [-1, 1]) { const at = (x, z) => { const k = Math.floor(x / 8) * 65536 + Math.floor(z / 8); if (!BUSWAY.has(k)) BUSWAY.set(k, []); BUSWAY.get(k).push(x, z); }; l.pos(s, d * l.off(s), p); at(p.x, p.z); /* a long bus swings wide at corners, so its nose, middle and tail count too */ l.pos(s + 4, d * l.off(s + 4), A); l.pos(s - 4, d * l.off(s - 4), B); const ux = (A.x - B.x) / 8, uz = (A.z - B.z) / 8, mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; if (Math.hypot(mx - p.x, mz - p.z) > .15) for (const u of [-6, -3, 0, 3, 6]) at(mx + ux * u, mz + uz * u); } } }
  const c = Math.cos(an), s = Math.sin(an), a = Math.floor(x / 8), b = Math.floor(z / 8); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = BUSWAY.get((a + i) * 65536 + b + j); if (q) for (let n = 0; n < q.length; n += 2) { const dx = q[n] - x, dz = q[n + 1] - z; if (Math.abs(dx * c - dz * s) < 2.7 && Math.abs(dx * s + dz * c) < 4.4) return true; } } return false;
}
function noPark(x, z) {
  indexSpots();
  const a = parkingByCell.get(tkey(Math.floor(x / FC), Math.floor(z / FC)));
  if (a) for (const p of a) if (Math.abs(p.x - x) < p.r && Math.abs(p.z - z) < p.r) return true;
  return false;
}
function layer0(T) { // seen from afar: buildings and asphalt
  const G = new T3.Group(), b = new Batch(), g = duo(), br = new GB(); groundTile(T, G); Greenways.draw(G,T);
  // Where a former detached lot has a setback, replace its front lawn with
  // a paved commercial apron; it remains inside the existing parcel frontage.
  for(const L of T.lots)if(L.landUse==='retail' && L.k==='big'){
    const depth=L.f-ROADS[L.r].w-SW, f=L.d/2, c=Math.cos(L.ry),s=Math.sin(L.ry);
    if(depth>.8){const at=(u,v)=>[L.x+c*u+s*v,0,L.z-s*u+c*v],w=L.w*.48;
      if(!lotInRoad({x:L.x+s*(f+depth/2),z:L.z+c*(f+depth/2),w:w*2,d:depth,ry:L.ry}))drape(g,at(-w,f),at(-w,f+depth),at(w,f+depth),at(w,f),.065,'#797b7d',0);
    }
  }
  for (const L of T.lots) { if (L.k !== 'house' && L.k !== 'civic') b.box(L.x, L.y + .02, L.z, L.w, L.h, L.d, L.ry, L.c, L.st, L.q !== undefined ? L.q % 91 + L.n : L.s % 90, 1, L.lit ?? .55, L.fd); }
  District.pave(T,g,false);
  // Submit the opaque walls before street furniture. Within a new batch
  // sort once from its entry point so hidden walls fail early depth tests.
  // Damage looks up matrices by position and can still hide individual lots.
  const eye=T.entry;
  const blocks=District.blocks(T,b.b);
  if (eye && b.b.length>1) {
    const distance=q=>(q[0]-eye.x)**2+(q[2]-eye.z)**2;
    b.b.sort((a,b)=>distance(a)-distance(b));
  }
  b.build(G);
  const shell=G.children.find(m=>m.isInstancedMesh && m.geometry.attributes.aDim);
  if(shell) shell.renderOrder=-1;
  if(blocks && shell){
    T.shell=shell;T.blocks=blocks;blocks.full=shell;G.add(blocks);
    District.lod(T,T.d);
  }
  for (const [ri, s0, s1] of T.run) { const r = ROADS[ri]; if (r.bfb) continue; roadStrip(g, r, s0 - .3, s1 + .3, -r.w, r.w, .05, r.c === 0 ? '#3d3e42' : r.c === 5 ? '#37373b' : '#323338'); if (r.c && !r.xt) for (const e of [0, 1]) if (e ? s1 >= r.len : s0 <= 0) roadCap(g, r, e, r.w, .05, r.c === 5 ? '#37373b' : '#323338'); if (r.c === 0) hwWorks(br, r, s0, s1); else { if (r.K) roadWorks(br, r, s0, s1); overBridge(br, r, s0, s1); } }
  T.h0 = housesMesh(T.lots, 0); T.t0 = treesMesh(T.trees, 2); for (const m of [T.h0, T.t0]) if (m) G.add(m); flatMesh(G, g, FLAT.b, FLAT.db, 3); if (br.p.length) G.add(br.mesh()); return G;
}
function flatMesh(G, g, mat, up, ro) { if (g.p.length) { const f = g.mesh(mat, false); f.receiveShadow = true; f.renderOrder = ro; G.add(f); } if (g.up.p.length) { const f = g.up.mesh(up, false); f.receiveShadow = true; G.add(f); } }
/* everything that holds a raised or sunken road up: girders, railings, piers, retaining walls */
function roadWorks(g, r, s0, s1) {
  if (r.big) return; const mid = r.mid, hw = r.c ? r.w + SW : r.w + .6, conc = '#b3aa9a', dark = '#8d8578', wall = '#9b9384'; for (let s = s0; s < s1 - .1; s += 8) {
    const e = Math.min(s1, s + 8, r.len), m = (s + e) / 2, k = r.kd(m); if (e - s < .2 || !k) continue; const A = r.pos(s, 0), a = V3(), b = V3(), ya = r.hs(s), yb = r.hs(e), ta = r.rel(s), tb = r.rel(e), side = (sd, o, t0, t1, b0, b1, c) => { r.pos(s, sd * o, a); r.pos(e, sd * o, b); g.quad([a.x, t0, a.z], [b.x, t1, b.z], [b.x, b1, b.z], [a.x, b0, a.z], c); };
    if (r.c === 0) for (const sd of [-1, 1]) { r.pos(s, sd * r.w, a); r.pos(e, sd * r.w, b); const c = r.pos(s, sd * hw), d = r.pos(e, sd * hw); g.quad([a.x, ya + .05, a.z], [b.x, yb + .05, b.z], [d.x, yb + .05, d.z], [c.x, ya + .05, c.z], '#8a867c'); }
    if (k === 3 || k === 4) { const up = Math.max(ta, tb) > .55; for (const sd of [-1, 1]) { if (up) for (const [u, v, A, B] of railRuns(r, s, e, sd, hw)) { if (Fix.onRail(A.x, A.z, A.y - 1, A.y + .85) || Fix.onRail(B.x, B.z, B.y - 1, B.y + .85)) continue; const c = r.pos(u, sd * (hw + .22)), d = r.pos(v, sd * (hw + .22)), q = (x0, z0, x1, z1, c0) => g.quad([x0, A.y + .85, z0], [x1, B.y + .85, z1], [x1, B.y - 1, z1], [x0, A.y - 1, z0], c0); q(A.x, A.z, B.x, B.z, conc); q(c.x, c.z, d.x, d.z, conc); g.quad([A.x, A.y + .85, A.z], [B.x, B.y + .85, B.z], [d.x, B.y + .85, d.z], [c.x, A.y + .85, c.z], '#c9c1b1'); } if (k === 4 || ta < 2.2 || tb < 2.2) for (let u = s; u < e - .05; u += 2) { const v = Math.min(u + 2, e), A = edgeAt(r, u, sd * (hw + .1)), B = edgeAt(r, v, sd * (hw + .1)); if (A.no || B.no) continue; const ta2 = terr(A.x, A.z), tb2 = terr(B.x, B.z); if (A.y - ta2 < .12 && B.y - tb2 < .12) continue; if (Fix.onRail(A.x, A.z, ta2, A.y)) continue; const ga = Math.min(ta2, A.y) - .4, gb = Math.min(tb2, B.y) - .4; if (!roadUnder(r, A, B, A.y)) g.quad([A.x, A.y, A.z], [B.x, B.y, B.z], [B.x, gb, B.z], [A.x, ga, A.z], wall); } } { const p = r.pos(s, -hw), q = r.pos(s, hw), u = r.pos(e, -hw), v = r.pos(e, hw); g.quad([p.x, ya - 1, p.z], [u.x, yb - 1, u.z], [v.x, yb - 1, v.z], [q.x, ya - 1, q.z], dark); }
      if (k === 3 && Math.round(m / 8) % 3 === 0 && ta > 2.2 && !(mid && m > mid[0] && m < mid[1])) { const n = hw > 7 ? [-.62, .62] : [-.55, .55], an = r.ang(m); let any = 0; for (const u of n) { const p = r.pos(m, u * hw), q = roadAt(p.x, p.z, 14, r.i), h = r.hs(m); if (q && q.d < q.r.w + 1.4 && q.r.hs(q.s) < h - 2.5) continue; const t = nearTrack(p.x, p.z, 7); if (t && t.d < 4.6 || Fix.onRail(p.x, p.z, terr(p.x, p.z), h - 1.6, null, .6)) continue; const y0 = terr(p.x, p.z) - .6; g.bx(p.x, y0, p.z, 1.2, h - 1.6 - y0, 1.2, conc, { ry: an }); any = 1; } if (any) { const p = r.pos(m); g.box(p.x, r.hs(m) - 1.35, p.z, hw * 1.7, .8, 1.3, conc, { ry: an }); } } }
    else if (k === 1 || k === 2) for (const sd of [-1, 1]) { const o = r.w + 1.4; r.pos(s, sd * o, a); r.pos(e, sd * o, b); const top = p => k === 2 ? 1e9 : terr(p.x, p.z), oa = overRoad(r, a), ob = overRoad(r, b), ha = k === 2 ? ya + 4.7 : Math.max(ya, top(a) + (oa ? -.3 : .9)), hb = k === 2 ? yb + 4.7 : Math.max(yb, top(b) + (ob ? -.3 : .9)); if (k === 1 && (inLane(r, a.x, a.z, ya, .3) || inLane(r, b.x, b.z, yb, .3) || Bus8.way(a.x, a.z, ya, r.i) || Bus8.way(b.x, b.z, yb, r.i) || Fix.onRail(a.x, a.z, ya, ha) || Fix.onRail(b.x, b.z, yb, hb))) continue; g.quad([a.x, ha, a.z], [b.x, hb, b.z], [b.x, yb - .3, b.z], [a.x, ya - .3, a.z], wall); if (k === 1 && !oa && !ob) { const c = r.pos(s, sd * (o + .35)), d = r.pos(e, sd * (o + .35)); g.quad([a.x, ha, a.z], [b.x, hb, b.z], [d.x, hb, d.z], [c.x, ha, c.z], '#c9c1b1'); g.quad([c.x, ha, c.z], [d.x, hb, d.z], [d.x, hb - 1.3, d.z], [c.x, ha - 1.3, c.z], conc); } const c = r.pos(s, sd * r.w), d = r.pos(e, sd * r.w); g.quad([c.x, ya + .04, c.z], [d.x, yb + .04, d.z], [b.x, yb + .04, b.z], [a.x, ya + .04, a.z], '#6d685e'); }
    if (k === 2) { const o = r.w + 1.4, p = r.pos(s, -o), q = r.pos(s, o), u = r.pos(e, -o), v = r.pos(e, o); g.quad([p.x, ya + 4.7, p.z], [u.x, yb + 4.7, u.z], [v.x, yb + 4.7, v.z], [q.x, ya + 4.7, q.z], '#6b665d'); g.box((p.x + q.x) / 2, (ya + yb) / 2 + 4.6, (p.z + q.z) / 2, r.w, .08, .4, '#ffe9b0', { glow: 3, ry: r.ang(m) }); }
  }
}
/* does another road come out from under this edge? A ramp that leaves a street and sinks as it goes is still on that street's surface when it gets to the edge, so there has to be a way off there.
   On a wide road beside this one you can keep to the lanes that are still free, so it needs one only where it leaves none to those who drive away from the fork. p is on the edge of r, p.y its height */
function wayOff(r, p) {
  let hit = false; Knit.near(r.i, p.x, p.z, 9, (q, d, u) => {
    if (hit || q.gone || q.bfb || d > q.w + .35) return; const h = q.lifted(u) ? q.hs(u) : terr(p.x, p.z); if (p.y - h < .6 || p.y - h > 3.4) return;
    const beside = !q.ramp && q.w > 4.6 && Math.abs(Math.sin(q.ang(u) - r.ang(nearS(r, p)))) < .35; let back = 0; if (beside) { if (d > 2.8) return; /* they drive on the right: the fork lies behind them */ const c = q.pos(u), m = r.pos(nearS(r, c)), a = q.pos(u, 1); back = (m.x - c.x) * (a.x - c.x) + (m.z - c.z) * (a.z - c.z) > 0 ? -1 : 1; }
    for (const k of back ? [back] : [-1, 1]) for (let v = u, on = 0; !hit && v >= 0 && v <= q.len && Math.abs(v - u) < 60; v += k * 2) { const c = q.pos(v), s = nearS(r, c), m = r.pos(s); if (Math.hypot(m.x - c.x, m.z - c.z) > r.w + SW) { if (on || Math.abs(v - u) > (back ? 24 : 8)) break; continue; } on = 1; if (Math.abs((r.lifted(s) ? r.hs(s) : terr(c.x, c.z)) - (q.lifted(v) ? q.hs(v) : terr(c.x, c.z))) < 1.2) hit = true; }
  }); return hit;
}
/* a point on the edge of a road. no: another road joins here, and there is something to stand on. walk: the edge has run onto another street's pavement, which goes on beyond it */
const edgeAt = (r, s, o) => { const p = r.pos(s, o), x = p.x, z = p.z, y = r.lifted(s) ? surfY(r, s, x, z) : terr(x, z), k = Math.sign(o), on = (d, dy) => (r.pos(s, o + k * d, p), groundY(p.x, p.z, y + .5) > y - dy), no = Bus8.way(x, z, y, r.i) || !!inLane(r, x, z, y, .35) && on(1.2, 1.6) || !on(1.2, 1) && wayOff(r, { x, z, y }); return { x, z, y, no, walk: no || !!inLane(r, x, z, y, SW - .1) && on(.8, .6) }; };
/* the railing along a raised road, two units at a time: [from, to, edge there, edge there]. It stops right where another street's pavement begins, so that two of them meet at a corner and do not cross on it */
function railRuns(r, s0, s1, sd, o) {
  const L = [], at = u => edgeAt(r, u, sd * o); let A = at(s0); for (let u = s0; u < s1 - .05; u += 2) {
    const v = Math.min(u + 2, s1), B = at(v); if (A.no || B.no) { /* a way in from another street */ } else if (!A.walk && !B.walk) L.push([u, v, A, B]); else if (A.walk !== B.walk) { let a = u, b = v, P = A, Q = B; for (let i = 0; i < 4; i++) { const m = (a + b) / 2, M = at(m); if (M.walk === A.walk) { a = m; P = M; } else { b = m; Q = M; } } if (A.walk ? v - b > .1 : a - u > .1) L.push(A.walk ? [b, v, Q, B] : [u, a, A, P]); }
    A = B;
  } return L;
}
// true where another street joins at the same level, so no wall is built across its mouth
const atMouth = (r, o, s, e) => { for (const u of [s, (s + e) / 2, e]) { const p = r.pos(u, o), q = roadAt(p.x, p.z, 12, r.i); if (q && q.d < q.r.w + .6 && Math.abs(q.r.hs(q.s) - r.hs(u)) < 1.5) return true; } return false; };
const roadUnder = (r, a, b, y) => { const q = roadAt((a.x + b.x) / 2, (a.z + b.z) / 2, 12, r.i); return !!q && q.d < q.r.w + 2 && q.r.hs(q.s) < y - 2.4; };
const overRoad = (r, p) => { const s = nearS(r, p), c = r.pos(s), k = .35 / (Math.hypot(c.x - p.x, c.z - p.z) || 1); return streetOver(p.x + (c.x - p.x) * k, p.z + (c.z - p.z) * k, r.hs(s)); }; // p is on the edge of the cut that r runs in
const nearS = (r, p) => { let b = 0, bd = 1e9; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], c = r.p[i], ex = c[0] - a[0], ez = c[1] - a[1], l = ex * ex + ez * ez || 1, t = clamp(((p.x - a[0]) * ex + (p.z - a[1]) * ez) / l), d = Math.hypot(p.x - a[0] - ex * t, p.z - a[1] - ez * t); if (d < bd) { bd = d; b = r.cum[i - 1] + Math.sqrt(l) * t; } } return b; };
/* does the wall of a cut already stand here? */
const cutWall = p => (COL.get(ckey(Math.floor(p.x / CC), Math.floor(p.z / CC))) || []).some(o => { const dx = p.x - o.x, dz = p.z - o.z; return o.tag === 'cut' && o.y1 > 1e8 && Math.abs(dx * o.c - dz * o.s) < o.w + .4 && Math.abs(dx * o.s + dz * o.c) < o.d + .1; });
/* a street that loops round can come out on itself: is p on some other stretch of r? */
const loopsBack = (r, s, p) => { for (let i = 1; i < r.p.length; i++) { if (r.cum[i] > s - 20 && r.cum[i - 1] < s + 20) continue; const a = r.p[i - 1], c = r.p[i], ex = c[0] - a[0], ez = c[1] - a[1], t = clamp(((p.x - a[0]) * ex + (p.z - a[1]) * ez) / (ex * ex + ez * ez || 1)); if (Math.hypot(p.x - a[0] - ex * t, p.z - a[1] - ez * t) < r.w + SW) return true; } return false; };
/* the edge of a street at s: how far out on side sd there is something to stand on (at most to the end of the pavement), and whether it drops away right there */
function brink(r, s, sd) {
  const hw = r.w + SW, up = r.lifted(s), at = o => { const p = r.pos(s, sd * o); p.y = up ? surfY(r, s, p.x, p.z) : terr(p.x, p.z); return p; }; let o = hw, p = at(o); while (o > 0 && groundY(p.x, p.z, p.y + .5) < p.y - .6) p = at(o = Math.max(0, o - .3));
  /* a raised stretch holds you up a little further out (deckAt) */ const near = r.K && [-9, 0, 9].some(d => r.lifted(clamp(s + d, 0, r.len))), q = at(o + (near ? .75 : .35)), w = at(o + .9), low = groundY(q.x, q.z, p.y + .5) < p.y - 1.6, bus = Bus8.way(p.x, p.z, p.y, r.i) || low && wayOff(r, p); return { o, p, q: at(o + .25), bus, drop: !bus && low, clear: !bus && o === hw && !inLane(r, w.x, w.z, p.y, SW) && !loopsBack(r, s, w) };
}
/* where an ordinary street carries on over a cut in the ground, two units at a time: [from, to, walls, how far it reaches to each side at both ends]. A wall is [ax, az, bx, bz] along the edge, the same line a hand's breadth further out, and the height at a and b.
   There is one wherever it drops away, and on a crossing for a little way past the cut on that side as well, but never across the way into another street */
function decksOver(r, s0, s1) {
  const L = [], hw = r.w + SW, a = V3(), wall = (A, B) => [A.p.x, A.p.z, B.p.x, B.p.z, A.q.x, A.q.z, B.q.x, B.q.z, A.p.y, B.p.y];
  /* 2: it crosses a cut here, 1: it runs along above one */
  const over = s => { if (s < 0 || s > r.len || r.lifted(s) && Math.abs(r.rel(s)) >= .7) return 0; /* from there up roadWorks and deckRails do it */ let v = 0; for (const o of [0, -hw, hw]) { r.pos(s, o, a); const c = cutAt(a.x, a.z, o ? .5 : 2.5); if (!c || c.r === r || !r.lifted(s) && !carries(r, s, c) || (r.lifted(s) ? r.hs(s) : terr(a.x, a.z)) - c.f(a.x, a.z) < 1) continue; const x = Math.abs(Math.sin(r.ang(s) - Math.atan2(c.ex, c.ez))) > .35; if (x && c.rail && terr(a.x, a.z) - c.f() < 3) continue; /* a track that has come up to the street needs no bridge over it */ v = Math.max(v, x ? 2 : 1); } return v; };
  const past = (s, sd) => [0, -2, 2, -4, 4].some(d => { d = clamp(s + d, 0, r.len); r.pos(d, sd * hw, a); const c = cutAt(a.x, a.z, .5); return c && c.r !== r && (r.lifted(d) ? r.hs(d) : terr(a.x, a.z)) - c.f(a.x, a.z) >= 1; });
  const V = {}, at = s => V[s] === undefined ? V[s] = over(s) : V[s]; for (let s = s0; s < s1 - .1; s += 2) {
    const e = Math.min(s + 2, s1, r.len), n = 4, q = (e - s) / n, W = [], v1 = at(s + 1), by = v1 || [-6, -4, -2, 2, 4, 6].some(d => at(s + 1 + d)); if (e - s < .2) continue;
    /* round an end that stops in the air, or straight across one that is cut off square */
    for (const k of [0, 1]) if (k ? e >= r.len - .01 : s <= 0) { const u = k ? r.len : 0, up = r.lifted(u), c = r.pos(u), R = up || overCut(c.x, c.z, hw) ? capR(r, k) : 0, a1 = r.ang(u) + (k ? 0 : Math.PI), at = (x, z) => ({ x, z, y: up ? surfY(r, u, x, z) : terr(x, z) }), P = R > 0 ? (t, d) => { const a = a1 + Math.PI * (t / 8 - .5); return at(c.x + Math.sin(a) * (R + d), c.z + Math.cos(a) * (R + d)); } : (t, d) => { const o = (t / 4 - 1) * hw; return at(c.x + Math.sin(a1) * d + Math.cos(a1) * o, c.z + Math.cos(a1) * d - Math.sin(a1) * o); };
      /* and it stands back from the trains: how far, at each half and whole post */ const back = R > 0 && Array.from({ length: 17 }, (_, i) => { let d = 0, p; while (d > .5 - R && (p = P(i / 2, d), inTrain(p, p.y))) d -= .3; return d > .5 - R ? d : 0; }), B = i => back ? Math.min(...back.slice(Math.max(0, i * 2 - 1), i * 2 + 2)) : -shutEnd(r, k);
      if (R) for (let i = 0; i < 8; i++) { const M = P(i + .5, 0), O = P(i + .5, up ? .75 : .35), I = P(i + .5, -.3); if (![0, .5, 1].some(t => { const p = P(i + t, 0); return Bus8.way(p.x, p.z, M.y, r.i); }) && groundY(O.x, O.z, M.y + .5) < M.y - 1.6 && (R > 0 || groundY(I.x, I.z, M.y + .5) > M.y - .6)) W.push(wall({ p: P(i, B(i)), q: P(i, B(i) + .25) }, { p: P(i + 1, B(i + 1)), q: P(i + 1, B(i + 1) + .25) })); } }
    if (!by) { if (W.length) L.push([s, s, W]); continue; }
    const reach = []; for (const sd of [-1, 1]) {
      const E = []; for (let i = 0; i <= n; i++) { const b = brink(r, s + i * q, sd); b.need = b.drop || v1 > 1 && b.clear && past(s + i * q, sd); E.push(b); } for (const i of [0, n]) { const m = r.pos(s + i * q, sd * (r.w + SW / 2)); reach.push(inLane(r, m.x, m.z, E[i].p.y) /* no pavement there */ ? r.w : Math.max(r.w, E[i].o)); }
      for (let i = 0, j; i < n; i = j) {
        const A = E[i], B = E[j = i + 1]; if (!A.need && !B.need || !v1 && cutWall(A.p) && cutWall(B.p)) continue;
        if (A.need && B.need) { while (j < n && E[j + 1].need && A.o === B.o && E[j + 1].o === A.o) j++; W.push(wall(A, E[j])); } else if ((A.need ? A : B).drop && !(A.need ? B : A).bus) { const C = A.need ? A : B, D = A.need ? B : A; W.push(wall(C, Math.abs(D.o - C.o) < .4 || D.drop ? D : { p: r.pos(s + (A.need ? j : i) * q, sd * C.o), q: r.pos(s + (A.need ? j : i) * q, sd * (C.o + .25)) })); W[W.length - 1][9] = C.p.y; }
      }
    }
    L.push([s, v1 ? e : s, W, reach]);
  } return L;
}
/* how far a deck or its railing hangs down at this point, at most m: not into the traffic or the trains below */
const hang = (x, z, y, m) => { const c = cutAt(x, z, .3); return c ? clamp(y - c.f(x, z) - (c.r ? 1.9 : 4), .2, m) : m; };
/* a deck, a beam and railings for it */
function overBridge(g, r, s0, s1) { for (const [s, e, W, o] of decksOver(r, s0, s1)) { for (const [ax, az, bx, bz, cx, cz, dx, dz, ya, yb] of W) { const a = ya - hang(ax, az, ya, .8), b = yb - hang(bx, bz, yb, .8); g.quad([ax, ya + .95, az], [bx, yb + .95, bz], [bx, b, bz], [ax, a, az], '#aaa292'); g.quad([cx, ya + .95, cz], [dx, yb + .95, dz], [dx, b, dz], [cx, a, cz], '#b8b0a0'); g.quad([ax, ya + .95, az], [bx, yb + .95, bz], [dx, yb + .95, dz], [cx, ya + .95, cz], '#c9c1b1'); } if (e === s) continue; const F = (s, o) => { const p = r.pos(s, o), y = roadY(p.x, p.z, r, s); return [p.x, y - hang(p.x, p.z, y, .7), p.z]; }; g.quad(F(s, -o[0]), F(e, -o[1]), F(e, o[3]), F(s, o[2]), '#7d766a'); } }
/* The two detail layers of a tile take a frame or more to build, so they are written as steps with pauses between them. streamTiles walks through the steps a few
   milliseconds at a time (prepare); layer1 and layer2 hand over what is ready, or do the whole thing at once. */
const runSteps = g => { let q; do q = g.next(); while (!q.done); return q.value; };
function takeLayer(T, k, steps) { const j = T['job' + k]; T['job' + k] = null; return j ? j.done || runSteps(j.g) : runSteps(steps(T)); }
function prepare(T, k, until) {
  const j = T['job' + k] ||= { g: (k === 1 ? layer1Steps : layer2Steps)(T) };
  while (!j.done) { const q = j.g.next(); if (q.done) j.done = q.value; if (performance.now() > until) break; }
  return !!j.done && performance.now() < until;
}
function dropJobs(T) {
  if (T.job1) { disposeTree(takeLayer(T, 1)); T.t1 = T.c1 = null; }
  if (T.job2) { disposeTree(takeLayer(T, 2)); T.t2 = T.c2 = T.h2 = null; T.col2.forEach(rmCol); T.col2 = []; }
}
function layer1(T) { return takeLayer(T, 1, layer1Steps); }
function layer2(T) { return takeLayer(T, 2, layer2Steps); }
function* layer1Steps(T) { // street furniture you can make out from the train
  const G = new T3.Group(), a = duo(), g = new GB(), b = new Batch(), mk = duo(), m = mk, H = hoodAt((T.i + .5) * TILE, (T.j + .5) * TILE), pave = H.st.pave || '#9d988e';
  for (const [ri, s0, s1] of T.run) { yield; const r = ROADS[ri]; if (r.bfb) continue; if (r.c === 0) { hwMarks(m, r, s0, s1); hwFurn(G, g, r, s0, s1); continue; } Greenways.lanes(m,g,r,s0,s1); /* one strip each side, never under the asphalt, where it could show through on a slope */ roadStrip(a, r, s0 - .3, s1 + .3, -r.w - SW, .2 - r.w, .04, pave); roadStrip(a, r, s0 - .3, s1 + .3, r.w - .2, r.w + SW, .04, pave); if (!r.xt) for (const e of [0, 1]) if (e ? s1 >= r.len : s0 <= 0) roadCap(a, r, e, r.w + SW, .04, pave); }
  const curb = duo(); for (const [ri, s0, s1] of T.run) { yield; const r = ROADS[ri]; if (r.c && !r.bfb) for (const sd of [-1, 1]) roadStrip(curb, r, s0, s1, sd * r.w, sd * (r.w + .22), .045, '#c9c4b8'); }
  for (const [ri, s0, s1] of T.rng) { yield; const r = ROADS[ri]; if (!r.c || r.bfb) continue; const clr = s => { const p = r.pos(s), q = roadAt(p.x, p.z, 12, ri); return !q || q.d > q.r.w + 1.4; }; for (let s = Math.ceil(s0 / 5) * 5; s < s1; s += 5) { if (!clr(s) || !clr(Math.min(s + 5, r.len))) continue; if (r.c <= 3 || r.c === 4 && r.w >= 5) for (const o of [-.14, .14]) roadStrip(mk, r, s, Math.min(s + 5, r.len), o - .05, o + .05, .07, '#d9b23a'); if (r.w > 5.4) for (const sd of [-1, 1]) roadStrip(mk, r, s, Math.min(s + 2.6, r.len), sd * 2.9 - .05, sd * 2.9 + .05, .07, '#dcd8ca'); } }
  for (const X of T.x) { yield; const A = ROADS[X.a], B = ROADS[X.b]; if (Math.min(A.c, B.c) > 4) continue; for (const [r, an, o] of [[A, X.aa, B], [B, X.ba, A]]) for (const sd of [-1, 1]) { const d = o.w + 1.1, tx = Math.sin(an), tz = Math.cos(an), on = roadAt(X.x + tx * sd * (d + .8), X.z + tz * sd * (d + .8), 6, o.i); if (!on || on.d > .9 || on.r.c === 0) continue; const os = nearS(r, { x: X.x + tx * sd * d, z: X.z + tz * sd * d }); /* the road stops here: no crossing */ for (let u = -r.w + .6; u < r.w - .4; u += 1.15) { const x = X.x + tx * sd * d - tz * u, z = X.z + tz * sd * d + tx * u, oth = T.x.length > 1 && roadAt(x, z, 11, r.i); if (oth && oth.d < oth.r.w - .5) continue; const L = r.K && r.lifted(os), hy = L ? roadY(x, z, r, os) : 0, V = (a, b) => [a, (L ? hy : terr(a, b)) + .07, b]; (L ? mk.up : mk).quad(V(x - tx * .9 - tz * .28, z - tz * .9 + tx * .28), V(x + tx * .9 - tz * .28, z + tz * .9 + tx * .28), V(x + tx * .9 + tz * .28, z + tz * .9 - tx * .28), V(x - tx * .9 + tz * .28, z - tz * .9 - tx * .28), '#e4e0d2'); } } }
  yield; T.t1 = treesMesh(T.trees, 1); yield; T.c1 = parkedMesh(T.cars, 0); for (const m of [T.t1, T.c1]) if (m) G.add(m);
  for (const [x, z, an, sd, w, y] of T.lamps) { g.bx(x, y - .2, z, .12, 5.6, .12, '#39423f'); const ox = Math.cos(an) * sd, oz = -Math.sin(an) * sd; g.box(x + ox * .75, y + 5.6, z + oz * .75, .32, .1, 1.2, '#39423f', { ry: an + Math.PI / 2 }); g.box(x + ox * 1.3, y + 5.52, z + oz * 1.3, .3, .06, .5, '#ffcf8a', { ry: an + Math.PI / 2, glow: -8 }); }
  for (const L of T.lots) { yield; if (L.mural === undefined) continue; const M = MUR[L.mural % MUR.length], c = Math.cos(L.ry), s = Math.sin(L.ry), big = L.k === 'big'; const h = Math.min(L.h - .8, 7.4), w = Math.min(h * M.a, L.d - .4); const sg = (big ? 1 : L.n === 3 ? 1 : -1) * L.sd, e = L.w / 2 + .05, m2 = new T3.Mesh(new T3.PlaneGeometry(w, w / M.a), M.m); m2.position.set(L.x + c * e * sg, L.y + w / M.a / 2 + .7, L.z - s * e * sg); m2.rotation.y = L.ry + sg * Math.PI / 2; G.add(m2); }
  // rooftop silhouettes
  for (const L of T.lots) { yield; if (L.k !== 'row' && L.k !== 'big') continue; const q = hash2(L.x * 3 | 0, L.z * 3 | 0), c = Math.cos(L.ry), s = Math.sin(L.ry), at = (u, v) => [L.x + c * u + s * v, L.z - s * u + c * v]; g.base = new T3.Matrix4().makeTranslation(0, L.y, 0); if (q < .5) { const [x, z] = at(1.5, -L.d * .25); g.bx(x, L.h, z, .6, 1.1, .6, '#7d4436'); } if (L.k === 'big' && L.w>=12 && L.d>=8 && q > .4) { const [x, z] = at(-4, 1); g.bx(x, L.h, z, 3.4, 1.8, 2.6, '#9aa0a3', { ry: L.ry }); if (q > .75 && L.st === 2 && L.w>=17) { const [u, v] = at(5, 0); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.bx(u + i, L.h, v + j, .14, 2.2, .14, '#4a4038'); g.cyl(u, L.h + 2.2, v, 1.5, 2.6, '#8a6a4c'); g.cone(u, L.h + 4.8, v, 1.7, 1.1, '#5a4a3c'); } } if (L.k === 'row' && L.st !== 7) { const [x, z] = at(0, L.d / 2 + .12); g.box(x, L.h - .12, z, L.w, .34, .42, q > .66 ? '#d8d0be' : q > .33 ? '#4a5a52' : '#6d4a3c', { ry: L.ry }); } g.base = null; }
  // churches: a steep roof, a tower and a cross where the real one stands
  for (const L of T.lots) if (L.church) { const h = Math.min(L.h, 9), tw = L.k === 'big' ? 3.4 : 1.9; g.base = new T3.Matrix4().makeRotationY(L.ry).setPosition(L.x, L.y, L.z); g.gable(0, L.h, 0, L.w * 1.02, L.w * .75, L.d * 1.02, '#4a4f55'); const f = L.d / 2 - tw / 2 - .05, y = L.h + h * .8; g.bx(-L.w / 2 + tw / 2 + .02, L.h - .05, f, tw, h * .8, tw, '#8d8170'); g.pyr(-L.w / 2 + tw / 2 + .02, y, f, tw * .52, h * .95, '#55716a'); g.box(-L.w / 2 + tw / 2, y + h * .95 + .5, f, .09, 1.1, .09, '#e8d28a'); g.box(-L.w / 2 + tw / 2, y + h * .95 + .7, f, .55, .09, .09, '#e8d28a'); g.base = null; }
  yield; District.pave(T,a,true);
  yield; District.detail(T,g,false);
  yield; b.build(G); flatMesh(G, a, FLAT.a, FLAT.da, 2); yield; flatMesh(G, curb, FLAT.a, FLAT.da, 2.5); yield; flatMesh(G, mk, FLAT.c, FLAT.dc, 4); if (g.p.length) G.add(g.mesh()); return G;
}
function* layer2Steps(T) { T.col2 = []; const hyd = new Merge(); // up-close Philadelphia: stoops, awnings, porches, wires, signs, chairs saving parking spots
  yield; const G = new T3.Group(); T.t2 = treesMesh([...T.trees, ...(T.bush || [])], 0); yield; T.c2 = parkedMesh(T.cars, 1); yield; T.h2 = housesMesh(T.lots, 1); yield; for (const m of [T.t2, T.c2, T.h2, furniture(T), yards(T)]) if (m) G.add(m); const g = new GB(), Qd = new Quads(), named = T.lots.filter(L => L.k==='infill' && L.nm).map(L=>L.nm).concat(T.lots.filter(L => L.nm && L.st===1 && (L.k==='row'||L.k==='big'&&L.landUse)).map(L => L.nm)), Qn = new Quads(Math.ceil(named.length / 2) || 1); let nk = 0;
  yield; District.detail(T,g,true);
  for(const L of T.lots) if(L.k==='infill' && L.st===1) { yield;
    const f=L.d/2+.085, x=L.x+Math.sin(L.ry)*f, z=L.z+Math.cos(L.ry)*f;
    const w=Math.min(4.8,L.w-.15);
    if(L.nm) Qn.add(x,L.y+3.16,z,L.ry,w,.54,nk++);
    else Qd.add(x,L.y+3.16,z,L.ry,w,.54,L.q%32);
  }
  for (const L of T.lots) { yield; if (L.k === "infill" || L.k === "wing") continue; const c = Math.cos(L.ry), s = Math.sin(L.ry), f = L.d / 2, at = (u, v, y = 0) => V3(L.x + c * u + s * v, y + L.y, L.z - s * u + c * v), bx = (u, v, y, w, h, d, col, o) => { const p = at(u, v), dn = y ? 0 : .5; g.bx(p.x, p.y + y - dn, p.z, w, h + dn, d, col, { ry: L.ry, ...o }); }, R = new RNG((L.q || L.s * 7) + 3); if (L.k === 'house') { bx(R.r(-2, 2), f + 2, 0, .9, .06, 3, '#a9a498'); continue; } if (L.k === 'civic') continue; if (L.k === 'big') { if(L.landUse && L.st===1) { const n=Math.max(1,Math.floor(L.w/5.4)), ww=L.w/n; for(let j=0;j<n;j++){const u=(j-(n-1)/2)*ww,w=Math.min(4.7,ww-.3),p=at(u,f+.07,3.05); if(j===0&&L.nm) Qn.add(...p.toArray(),L.ry,w,.82,nk++); else Qd.add(...p.toArray(),L.ry,w,.82,(L.shop+j*7)%32); const a=at(u,f+.48,2.63); g.box(a.x,a.y,a.z,w,.12,.9,['#415666','#78634e','#465c51','#743d32'][(L.shop+j)%4],{ry:L.ry});} continue; } if(L.landUse) continue; if (R.chance(.5)) bx(R.r(-6, 6), f + .6, 3.1, 4.6, .14, 1.3, R.pick(['#8d2f28', '#1f4a6e', '#2f5d46', '#33383f'])); for (let i = 0; i < 2; i++) bx(R.r(-9, 9), f + 1.7, 0, .7, .55, .7, '#6d675c'); continue; }
    const du = -1.35; if (L.st === 1) { L.nm ? Qn.add(...at(0, f + .07, 2.95).toArray(), L.ry, 4.7, .82, nk++) : Qd.add(...at(0, f + .07, 2.95).toArray(), L.ry, 4.7, .82, L.shop); if (R.chance(.55)) { const p = at(0, f + .6); g.box(p.x, p.y + 2.5, p.z, 4.8, .08, 1.3, R.pick(['#a3222a', '#1f5b45', '#24508a', '#d6a02a', '#33363c']), { ry: L.ry, rx: .32 }); } if (R.chance(.3)) { bx(1.2, f + .7, 0, 1.6, .7, .8, '#8a6a42'); for (let i = 0; i < 6; i++) { const p = at(.6 + (i % 3) * .55, f + .5 + (i > 2 ? .35 : 0), .8); g.sph(p.x, p.y, p.z, .17, R.pick(['#e0392c', '#f2b632', '#6db04a', '#e88a34'])); } } }
    else if (L.por) { bx(0, f + 1.1, 0, L.w - .2, .5, 2.1, '#8d877c'); bx(0, f + 1.15, 2.95, L.w - .1, .22, 2.4, R.pick(['#5a4a40', '#6b7270', '#7a3b30'])); for (const u of [-L.w / 2 + .3, L.w / 2 - .3]) bx(u, f + 2.05, .5, .2, 2.5, .2, '#ece6d8'); for (let u = -L.w / 2 + .5; u < L.w / 2 - .4; u += .4) if (Math.abs(u - du) > .7) bx(u, f + 2.05, .5, .06, .75, .06, '#ece6d8'); bx(0, f + 2.05, 1.22, L.w - .5, .07, .1, '#ece6d8'); bx(du, f + 2.5, 0, 1.2, .26, .7, '#a59d90'); if (R.chance(.5)) bx(1, f + 1.2, .5, .6, .8, .6, R.pick(['#a5322a', '#2f5d86', '#e8e2d2'])); }
    else { const mar = L.H.k === 'south' || L.H.k === 'old'; for (let i = 0; i < 3; i++) bx(du, f + .25 + (2 - i) * .27, 0, 1.15, .17 * (i + 1), .28 * 1, mar ? '#e9e5dc' : '#a59d90'); for (const e of [-.55, .55]) { const p = at(du + e, f + .95), q = at(du + e, f + .1); if (R.chance(.7)) g.rod(V3(p.x, p.y + .85, p.z), V3(q.x, q.y + 1.35, q.z), .025, '#1d1f22'); } if (L.H.k === 'south' && R.chance(.35)) { const p = at(du, f + .5); g.box(p.x, p.y + 2.5, p.z, 1.5, .07, 1, R.pick(['#e8e4d8', '#2f6b4a', '#a3222a']), { ry: L.ry, rx: .3 }); } }
    if (R.chance(.28)) bx(1.4, f + .1, 3.72, .56, .36, .34, '#d8dadb'); if (R.chance(.16)) { bx(-1.2 + R.f(), f + .3, 0, .62, .8, .62, '#4b5a66'); } if (R.chance(.13)) { const p = at(1.9, f + .35, 3.4); g.rod(p, at(1.9, f + 1.3, 4), .025, '#ddd'); const q = at(1.9, f + .95, 3.35); g.box(q.x, q.y, q.z, .04, .75, .95, R.pick(['#0b4f4a', '#b3202a', '#e8602a', '#24508a']), { ry: L.ry }); } if (L.mod) { bx(1.2, f + .4, 3.2, 1.7, L.h - 4.4, .8, '#2f3438'); } if (R.chance(.3)) { bx(1.4, f + .3, 0, .9, .42, .42, '#8a5a40'); const p = at(1.4, f + .3, .62); g.add('ico', p.x, p.y, p.z, .42, .32, .3, R.pick(['#d94f91', '#5f8a3f', '#e8b83a', '#c8402a'])); }
    const S = L.H.st; if (S.chair && R.chance(S.chair * 1.6) && L.n === 1) { const r = ROADS[L.r], p = r.pos(L.s, L.sd * (r.w - .75)); if (!solidAt(p.x, p.z, 1.2) && !Route.hit(p.x, p.z, 1.2)) { g.base = new T3.Matrix4().makeTranslation(0, terr(p.x, p.z), 0); g.bx(p.x, .45, p.z, .5, .05, .5, '#e8e4d8'); g.bx(p.x, .5, p.z - .22, .5, .55, .05, '#e8e4d8'); for (const [a, b] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) g.bx(p.x + a, .05, p.z + b, .04, .42, .04, '#aaa'); { const a = r.ang(L.s); g.cone(p.x + Math.sin(a) * 1.1, .05, p.z + Math.cos(a) * 1.1, .22, .7, '#ff6a14'); }; g.base = null; } } }
  for (const [ri, s] of T.poles) { yield; const r = ROADS[ri], o = r.w + .55, p = r.pos(s, o), an = r.ang(s), n = r.pos(Math.min(s + 24, r.len), o); if (isWater(p.x, p.z)) continue; const y0 = terr(p.x, p.z), y1 = terr(n.x, n.z); g.bx(p.x, y0 - .3, p.z, .24, 8.9, .24, '#6b5442'); g.box(p.x, y0 + 8, p.z, 2, .12, .12, '#5a4636', { ry: an }); if (hash2(ri, s) > .6) g.cyl(p.x + .35, y0 + 6.6, p.z, .28, .9, '#8a8f92'); for (const [e, y] of [[-.8, 8.1], [0, 8.1], [.8, 8.1], [0, 6.9]]) { const ex = Math.cos(an) * e, ez = -Math.sin(an) * e, A = [p.x + ex, y0 + y, p.z + ez], B = [n.x + ex, y1 + y, n.z + ez], M = [(A[0] + B[0]) / 2, (y0 + y1) / 2 + y - .5, (A[2] + B[2]) / 2]; for (const [u, v] of [[A, M], [M, B]]) g.quad(u, v, [v[0], v[1] + .035, v[2]], [u[0], u[1] + .035, u[2]], '#191a1c'); } }
  const signs = []; let ns = 0; for (const X of T.x) { yield; const A = ROADS[X.a], B = ROADS[X.b], maj = false /* working lights are StreetLights; the other corners have stop signs */, lit = StreetLights.at(X.x, X.z, 12), u = Math.sin(X.aa), v = Math.cos(X.aa), side = [[1, 1], [-1, -1]]; for (const [i, j] of side) { const x = X.x + u * i * (B.w + .8) - v * j * (A.w + .8), z = X.z + v * i * (B.w + .8) + u * j * (A.w + .8); if (solidAt(x, z, .1) || isWater(x, z) || inTheWay(x, z, .1, 1.5) || Route.hit(x, z, .5)) continue; T.col2.push(addCol(x, z, .07, .07, 0, 'prop')); const hy = groundY(x, z, A.hs(nearS(A, X)) + .6); g.base = new T3.Matrix4().makeTranslation(0, hy, 0); g.bx(x, 0, z, .1, maj ? 4.6 : 3, .1, maj ? '#c9a018' : '#7d8284'); if (maj) { for (const [an, col] of [[X.aa, '#38ff7a'], [X.aa + Math.PI, '#38ff7a'], [X.ba, '#ff3a26'], [X.ba + Math.PI, '#ff3a26']]) { const ox = Math.sin(an) * .32, oz = Math.cos(an) * .32; g.box(x + ox * .6, 3.7, z + oz * .6, .42, 1.15, .3, '#d9ab18', { ry: an }); [['#ff3a26', 4.05], ['#ffb52a', 3.7], ['#38ff7a', 3.35]].forEach(([c, y]) => g.add('cyl', x + ox * 1.1, y, z + oz * 1.1, .13, .06, .13, c === col ? c : '#33300f', { rx: Math.PI / 2, ry: an, glow: c === col ? 3.4 : 0 })); } } else if (!lit) g.add('cyl6', x + u * .06, 2.5, z + v * .06, .36, .05, .36, '#c8202a', { rx: Math.PI / 2, ry: X.aa, glow: .15 }); if (ns < 14 && A.n && B.n) { ns++; for (const [r, an, y] of [[A, X.aa, maj ? 4.75 : 3.12], [B, X.ba, maj ? 5.03 : 3.4]]) { signs.push({ x, y: y + hy, z, ry: an + Math.PI / 2, n: r.n }); } } g.base = null; } if (hash2(X.x | 0, X.z | 0) > .5) { const x = X.x - u * (B.w + 2) - v * (A.w + .6), z = X.z - v * (B.w + 2) + u * (A.w + .6); if (!solidAt(x, z, .15) && !isWater(x, z) && !inTheWay(x, z, .15, 1.5) && !Route.hit(x, z, .4)) { T.col2.push(addCol(x, z, .17, .17, 0, 'prop')); hyd.add('prop_hydrant', x, groundY(x, z), z, 1, 1, 1, X.aa, propCol); } } } { const m = hyd.mesh(MAT.vc); if (m) G.add(m); }
  yield; District.signs(T,g,signs);
  if (g.p.length) G.add(g.mesh()); if (Qd.p.length) G.add(Qd.mesh()); if (nk) G.add(Qn.mesh(nameMat(named))); if (signs.length) G.add(streetSigns(signs)); return G;
}
/* benches, bins, letterboxes and planters where people would use them */
function furniture(T) { const M = new Merge(), col = k => propCol, put = (k, x, z, ry, w, d) => { if (District.near(x,z,.55) || solidAt(x, z, .45) || isWater(x, z) || overCut(x, z, .6) || inTheWay(x, z, .35, 1.8) || Route.hit(x, z, .8)) return; M.add('prop_' + k, x, groundY(x, z), z, 1, 1, 1, ry, propCol); T.col2.push(addCol(x, z, w, d, ry, 'prop')); }; for (const [ri, s0, s1] of T.rng) { const r = ROADS[ri]; if (!r.c || r.c > 4 || r.bfb || r.xt) continue; const h = hoodAt(r.pos((s0 + s1) / 2).x, r.pos((s0 + s1) / 2).z), city = CROWD[h.k] > 7; if (!city) continue; for (let s = Math.ceil(s0 / 13) * 13 + 5; s < s1; s += 13) for (const sd of [-1, 1]) { const q = hash2(ri * 31 + s | 0, sd * 5 + 9); if (q > (h.k === 'cc' || h.k === 'campus' ? .62 : .3) || r.lifted(s)) continue; const p = r.pos(s, sd * (r.w + .62)), o = roadAt(p.x, p.z, 12, ri); if (o && o.d < o.r.w + 2.2 || noPark(p.x, p.z)) continue; const a = r.ang(s) + (sd > 0 ? Math.PI / 2 : -Math.PI / 2), k = ['bin', 'bench', 'planter', 'mailbox', 'newsbox', 'rack', 'bin', 'planter'][hash2(s | 0, ri + sd) * 8 | 0]; put(k, p.x, p.z, a + (k === 'bench' ? Math.PI : 0), { bench: .85, newsbox: .7, planter: .55, rack: .75 }[k] || .3, .28); } } return M.mesh(MAT.vc); }
function freeze(g) { g.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); g.updateMatrixWorld(true); }
/* how far, in tiles, each layer of the grid reaches: r buildings, g1 street furniture, g2 close-up detail; k1 and k2 are where the last two are dropped again. A picture setting can bring its own (Gfx.L.phone.grid) */
const GRID = { g1: 2.7, k1: 3.3, g2: 1.22, k2: 1.7 };
/* Only touch mesh visibility when a layer changes. Restore the fallback in
   the same frame as disposal, before the renderer or a reflection sees it. */
function tileDetail(T) {
  if (T.t0) T.t0.visible = !T.g1 && !T.g2;
  if (T.h0) T.h0.visible = !T.g2;
  if (T.t1) T.t1.visible = !T.g2;
  if (T.c1) T.c1.visible = !T.g2;
  if (T.f1) T.f1.visible = !T.g2;
}
function addTileLayer(g) { freeze(g); W.city.add(g); return g; }
const Planned = new Map(); // tiles whose lots are decided but not built
function streamTiles(pos, all, budget) {
  if (Live.on) return 0;
  const D = Gfx.q && Gfx.q.grid || GRID;
  const R = D.r ? W.quality > .6 ? D.r : D.r - .5 : W.quality > .7 ? 5.4 : W.quality > .45 ? 4.4 : 3.5;
  const ci = pos.x / TILE - .5, cj = pos.z / TILE - .5, jobs = [];
  for (let i = Math.ceil(ci - R); i <= ci + R; i++) {
    if (i * TILE < TX0) continue;
    const dx = i - ci;
    for (let j = Math.ceil(cj - R); j <= cj + R; j++) {
      const dz = j - cj, d2 = dx * dx + dz * dz;
      if (d2 > R * R) continue;
      const k = tkey(i, j), T = Tiles.get(k), d = Math.sqrt(d2);
      if (!T) jobs.push([d, 0, i, j, k]);
      else {
        T.d = d;
        if(T.blocks)District.lod(T,d);
        if (!T.g1 && d < D.g1) jobs.push([d + .2, 1, T]);
        if (!T.g2 && d < D.g2) jobs.push([d + .4, 2, T]);
      }
    }
  }
  if (jobs.length > 1) jobs.sort((a, b) => a[0] - b[0]);
  const t0 = performance.now(); let c = 0, pending = 0;
  for (const q of jobs) {
    if (!all && c && performance.now() - t0 > budget) break;
    c++;
    if (q[1] === 0) {
      let T = Planned.get(q[4]);
      if (T) Planned.delete(q[4]);
      else {
        T = planTile(q[2], q[3]);
        // Planning and building are each a frame's work.
        if (!all && performance.now() - t0 > budget) { Planned.set(q[4], T); pending++; break; }
      }
      T.d = q[0]; T.entry=pos; T.g0 = addTileLayer(layer0(T)); T.entry=null; Tiles.set(q[4], T);
      if (all) {
        if (T.d < D.g1) T.g1 = addTileLayer(layer1(T));
        if (T.d < D.g2) T.g2 = addTileLayer(layer2(T));
        tileDetail(T);
      } else {
        // The next pass will queue the detail jobs for this new base tile.
        if (T.d < D.g1) pending++;
        if (T.d < D.g2) pending++;
      }
    } else {
      const T = q[2];
      if (!all && typeof layer1Steps === 'function' && !prepare(T, q[1], t0 + budget)) { pending++; break; }
      if (q[1] === 1) T.g1 = addTileLayer(layer1(T));
      else T.g2 = addTileLayer(layer2(T));
      tileDetail(T);
    }
  }
  for (const [k, T] of Planned) if (Math.hypot(T.i - ci, T.j - cj) > R + 1) { T.colO.forEach(rmCol); Planned.delete(k); }
  U.near.value.set((R - 1.5) * TILE, (R - .55) * TILE);
  for (const T of Tiles.values()) {
    const dx = T.i - ci, dz = T.j - cj, d2 = dx * dx + dz * dz;
    const drop = !W.keep && d2 > (R + .9) ** 2; // W.keep: the opening film is building its next place while this one is on screen
    // A retained child still points back to its whole disposed group.
    let changed = false;
    if (T.g2 && (drop || !W.keep && d2 > D.k2 * D.k2)) {
      disposeTree(T.g2); T.g2 = T.t2 = T.c2 = T.h2 = null;
      T.col2.forEach(rmCol); T.col2 = []; changed = true;
    }
    if (T.g1 && (drop || !W.keep && d2 > D.k1 * D.k1)) {
      disposeTree(T.g1); T.g1 = T.t1 = T.c1 = T.f1 = null; changed = true;
    }
    if (drop) {
      if (T.job1 || T.job2) dropJobs(T);
      disposeTree(T.g0); T.colO.forEach(rmCol); Tiles.delete(tkey(T.i, T.j));
    } else if (changed) tileDetail(T);
  }
  return jobs.length - c + pending;
}

/* ---------------- traffic ---------------- */
/* things that move or stand about: traffic, buses at the kerb and the people in front of each place */
function collideLive(q, r, y = 0, self) {
  let hit = false;
  if (typeof Contact !== 'undefined') hit = Contact.live(q,r,y,self);
  else {
  const box = (x, z, a, w, d) => { if (Math.abs(x - q.x) < d + r + 1 && Math.abs(z - q.z) < d + r + 1 && pushBox(q, r, { x, z, w, d, c: Math.cos(a), s: Math.sin(a) })) hit = true; };
  for (const c of Cars.a) if (c.r && Math.abs((c.y || 0) - y) < 2.4) box(c.x, c.z, c.a, c.L6 ? 1.08 : .88, 2.1 + c.L6);
  for (const c of [...Heat.cops, ...Posse.cars]) if (Math.abs((c.y || 0) - y) < 2.4) box(c.x, c.z, c.a, .9, 2.2);
  for (const h of Hail.a) if (h.T && h.T !== self) for (const o of h.T.cars) { const p = o.root.position; box(p.x, p.z, o.root.rotation.y, 1.42, dim(h.l).L / 2); }
  }
  if (!self) for (const P of PLACES) if (P.dist < 60) { for (const n of P.npcs) { const w = L2W(P, n.m.position.x, n.m.position.z), dx = q.x - w.x, dz = q.z - w.z, d = Math.hypot(dx, dz), m = r + .22; if (d < m && d > 1e-4) { q.x = w.x + dx / d * m; q.z = w.z + dz / d * m; hit = true; } } if (P.rink) for (const m of P.rink) { const w = L2W(P, m.position.x, m.position.z), dx = q.x - w.x, dz = q.z - w.z, d = Math.hypot(dx, dz), k = r + .24; if (d < k && d > 1e-4) { q.x = w.x + dx / d * k; q.z = w.z + dz / d * k; hit = true; } } }
  return hit;
}
/* ---------------- pedestrians: instanced, with legs and arms swung in the vertex shader ---------------- */
function limbMat() { const m = makeVC(); const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('attribute float glow;', 'attribute float glow;attribute vec2 limb;attribute vec2 aPh;uniform float uT;').replace('vGlow=glow;', 'vGlow=glow;if(limb.y!=0.){float a=sin(uT*8.5+aPh.x)*limb.y*aPh.y;float cy=cos(a),sy=sin(a);vec2 q=vec2(transformed.y-limb.x,transformed.z);transformed.y=limb.x+q.x*cy-q.y*sy;transformed.z=q.x*sy+q.y*cy;}'); }; return m; }
