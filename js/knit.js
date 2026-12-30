/* knit.js — where roads meet. The map gives every road its own line and its own height, so at an awkward corner two of them used to lie across each
   other at different levels, with one road's kerb and railing standing in the other's lanes. Here the lesser road is led to the height of the greater
   one, both use one surface where they overlap (surfY), and nothing is built inside another road's asphalt (inLane). */
'use strict';
const Knit = {
  on: typeof BAKE === 'undefined' || !BAKE, P: new Map(), n: 0, steep: [],
  /* who gives way: expressways, then streets by class, ramps last */
  rank: r => (r.bfb ? -1 : r.ramp ? 8 : r.c) * 1e5 + r.i,
  /* a street that stops at another gives way to it, whatever their classes; where both run on, or both stop, rank decides. An expressway bends for nobody but another expressway */
  yields(r, s, q, s2) { const hr = !r.c && !r.ramp, hq = !q.c && !q.ramp; if (hr !== hq) return hq; const e = Math.min(s, r.len - s) < q.w + 4, e2 = Math.min(s2, q.len - s2) < r.w + 4; return e !== e2 ? e : this.rank(q) < this.rank(r); },
  /* every other road within R of a point: f(road, distance, s, angle) */
  near(skip, x, z, R, f) {
    const RR = R * R, n = Math.ceil((R + 12) / FC), ci = Math.floor(x / FC), cj = Math.floor(z / FC), B = new Map(); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = FH.get((ci + i) * 8192 + cj + j); if (c) for (const S of c) { if (S[0] === skip) continue; const ex = S[3] - S[1], ez = S[4] - S[2], l = ex * ex + ez * ez || 1, u = ((x - S[1]) * ex + (z - S[2]) * ez) / l, t = u < 0 ? 0 : u > 1 ? 1 : u, dx = x - S[1] - ex * t, dz = z - S[2] - ez * t, d2 = dx * dx + dz * dz; if (d2 > RR) continue; const b = B.get(S[0]); if (!b) B.set(S[0], [d2, S, t, l]); else if (d2 < b[0]) { b[0] = d2; b[1] = S; b[2] = t; b[3] = l; } } }
    for (const [i, b] of B) f(ROADS[i], Math.sqrt(b[0]), b[1][5] + Math.sqrt(b[3]) * b[2], Math.atan2(b[1][3] - b[1][1], b[1][4] - b[1][2]));
  },
  /* the place on road a nearest to a point, if it is close */
  onto(a, x, z) { let bd = 40, bs = 0; const ci = Math.floor(x / FC), cj = Math.floor(z / FC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = FH.get((ci + i) * 8192 + cj + j); if (c) for (const S of c) { if (S[0] !== a.i) continue; const ex = S[3] - S[1], ez = S[4] - S[2], l = ex * ex + ez * ez || 1, t = clamp(((x - S[1]) * ex + (z - S[2]) * ez) / l), d = Math.hypot(x - S[1] - ex * t, z - S[2] - ez * t); if (d < bd) { bd = d; bs = S[5] + Math.sqrt(l) * t; } } } return bd < 40 ? (_kn.d = bd, _kn.s = bs, _kn) : null; },
  /* do these two really join here, or does one pass over the other? */
  joins(r, s, q, s2, dy, d, par) { const e = Math.min(s, r.len - s), e2 = Math.min(s2, q.len - s2), end = e < q.w + 4 || e2 < r.w + 4; const a = r.kd(s), b = q.kd(s2), up = a && a < 4 || b && b < 4; return end ? dy < 3.4 : par ? dy < 2.3 : dy < (up ? 1 : 3.4); },
  profile(r) { if (r.K) return; const n = Math.ceil(r.len / RS) + 1, p = V3(); r.K = new Uint8Array(n); r.Y = new Float32Array(n); for (let i = 0; i < n; i++) { r.pos(Math.min(i * RS, r.len), 0, p); r.Y[i] = terr(p.x, p.z); } },
  init() {
    if (!this.on) return; const all = ROADS.filter(r => !r.gone).sort((a, b) => this.rank(a) - this.rank(b)); const t0 = performance.now(); this.bed(all); for (let k = 0; k < 3; k++) { this.meet(all); this.cuts(all, k); this.dig(all); } this.even(all); this.dig(all); this.open(all); this.pin(all); this.ms = performance.now() - t0;
  },
  /* A walled cutting is for a road that is really deep, or that has a street running along the top of its wall. Anything shallower gets a grass bank */
  cuts(all, pass) {
    const p = V3(); for (const r of all) if (r.K && !r.bfb) for (let i = 0; i < r.K.length; i++) { const k = r.K[i]; if (k !== 1 && k !== 4 || pass && k === 1) continue; const s = Math.min(i * RS, r.len), y = r.Y[i]; let hi = -9; for (const o of [-1, 0, 1]) { r.pos(s, o * (r.w + 1), p); hi = Math.max(hi, terr(p.x, p.z) - y); } if (k === 4 && hi < .5) continue; r.pos(s, 0, p); let top = false; this.near(r.i, p.x, p.z, r.w + 24, (q, d, s2) => { if (q.lifted(s2) && q.kd(s2) === 3) return; if (d > r.w + q.w + 15 || q.hs(s2) - y < 1.3) return; top = true; }); if (k === 1 && hi < 3.4 && !top) r.K[i] = 4; else if (k === 4 && top) r.K[i] = 1; }
    if (!pass) for (const r of all) if (r.K) for (let i = 1; i < r.K.length - 1; i++) if (r.K[i] === 1 && r.K[i - 1] !== 1 && r.K[i + 1] !== 1) r.K[i] = 4;
  },
  meet(all) {
    const p = V3(); for (const r of all) {
      const C = []; for (let k = 0, n = Math.max(1, Math.ceil(r.len / 4)); k <= n; k++) { const s = r.len * k / n; r.pos(s, 0, p); const y = r.hs(s), a = r.ang(s), L = r.lifted(s); let b = null; this.near(r.i, p.x, p.z, r.w + 9.5, (q, d, s2, a2) => { if (!this.yields(r, s, q, s2) || d > r.w + q.w - .3 || !L && !q.lifted(s2)) return; const y2 = q.hs(s2), dy = Math.abs(y2 - y); if (!this.joins(r, s, q, s2, dy, d, Math.abs(Math.cos(a - a2)) > .87)) return; this.mark(p.x, p.z, r, q); if (d < Math.max(q.w, r.w) * .75 && (!b || d - q.w < b[0])) b = [d - q.w, y2 - y]; }); if (b) C.push([s, b[1]]); }
      if (C.some(c => Math.abs(c[1]) > .06)) this.lead(r, C);
    }
  },
  /* Real streets are graded: level from kerb to kerb and even along their length. The raw survey is not, so the land under every street is eased to a smooth bed first */
  bed(all) {
    const H = TER.h, N = H.length, W = new Float32Array(N), S = new Float32Array(N), M = new Float32Array(N), p = V3(); for (let it = 0; it < 2; it++) { W.fill(0); S.fill(0); M.fill(0);
      for (const r of all) { if (r.bfb) continue; const n = Math.max(2, Math.ceil(r.len / 4) + 1), d = r.len / (n - 1), h = new Float32Array(n), ok = new Uint8Array(n); for (let i = 0; i < n; i++) { r.pos(i * d, 0, p); h[i] = terr(p.x, p.z); ok[i] = r.lifted(i * d) || isWater(p.x, p.z) ? 0 : 1; } const g = h.slice(); for (let i = 0; i < n; i++) if (ok[i]) { let a = 0, b = 0; for (let k = -5; k <= 5; k++) { const j = i + k; if (j < 0 || j >= n) continue; const w = 6 - Math.abs(k); a += h[j] * w; b += w; } g[i] = a / b; }
        const f = r.w + 4, R = r.w + 15; for (let i = 0; i < n; i++) { if (!ok[i]) continue; r.pos(i * d, 0, p); const i0 = Math.ceil((p.x - R - TX0) / TG), i1 = Math.floor((p.x + R - TX0) / TG), j0 = Math.ceil((p.z - R - TZ0) / TG), j1 = Math.floor((p.z + R - TZ0) / TG); for (let b = Math.max(0, j0); b <= Math.min(TN - 1, j1); b++) for (let a = Math.max(0, i0); a <= Math.min(TN - 1, i1); a++) { const e = Math.hypot(TX0 + a * TG - p.x, TZ0 + b * TG - p.z); if (e >= R) continue; const w = 1 - smooth(f, R, e), k = b * TN + a, q = w * w * w / (4 + e * e); W[k] += q; S[k] += q * g[i]; if (w > M[k]) M[k] = w; } } }
      for (let k = 0; k < N; k++) if (M[k] > 0) { const v = S[k] / W[k], x = TX0 + k % TN * TG, z = TZ0 + (k / TN | 0) * TG; let m = M[k]; if (Math.abs(v - H[k]) < .02) continue; const t = nearTrack(x, z, 16); if (t) { const l = LN[t.id], c = l.kd(t.s); if (c === 0 || c === 4) m *= smooth(8, 16, t.d); } if (isWater(x, z)) m = 0; H[k] = lerp(H[k], clamp(v, H[k] - 2.5, H[k] + 2.5), m); } }
    this.fresh(all);
  },
  fresh(all) { const p = V3(); for (const r of all) if (r.K) for (let i = 0; i < r.K.length; i++) if (!r.K[i]) { r.pos(Math.min(i * RS, r.len), 0, p); r.Y[i] = terr(p.x, p.z); } },
  /* where a lifted stretch ends, its last sample sits on the ground */
  pin(all) { const p = V3(); for (const r of all) if (r.K) for (let i = 0; i < r.K.length; i++) if (!r.K[i]) { r.pos(Math.min(i * RS, r.len), 0, p); r.Y[i] = terr(p.x, p.z); } },
  /* no steps: a road climbs or drops at most about one in seven */
  even(all) { const p = V3(), M = RS * .145; for (const r of all) { if (!r.K || r.bfb || r.big) continue; const n = r.K.length, Y = r.Y; let bad = 0; for (let i = 1; i < n; i++) if (Math.abs(Y[i] - Y[i - 1]) > M) bad = 1; if (!bad) continue; const o = Y.slice(); for (let it = 0; it < 40; it++) { let m = 0; for (let i = 1; i < n; i++) { const d = Y[i] - Y[i - 1], e = Math.abs(d) - M; if (e <= .01) continue; m = 1; const h = Math.sign(d) * e / 2; Y[i] -= h; Y[i - 1] += h; } if (!m) break; } for (let i = 0; i < n; i++) if (Math.abs(Y[i] - o[i]) > .05 && r.K[i] === 0) { r.pos(Math.min(i * RS, r.len), 0, p); r.K[i] = Y[i] < terr(p.x, p.z) - .3 ? 1 : 4; } } },
  /* wherever the land still stands over a road after all that, because something else needs it, the road gets an open cut with walls */
  open(all) { const p = V3(); for (const r of all) { if (r.bfb) continue; const n = Math.ceil(r.len / RS) + 1, F = new Uint8Array(n); let any = 0; for (let i = 0; i < n; i++) { const s = Math.min(i * RS, r.len); if (!r.lifted(s) || r.kd(s) !== 4) continue; const y = r.hs(s); let hi = -9; for (const o of [-.9, -.4, 0, .4, .9]) { r.pos(s, o * r.w, p); hi = Math.max(hi, terr(p.x, p.z) - surfY(r, s, p.x, p.z)); } if (hi > .16) { F[i] = 1; any = 1; } } if (any) for (let i = 0; i < n; i++) if (F[i]) r.K[i] = 1; /* no slivers of ground left standing between two cuts */ if (r.K) for (let i = 1; i < r.K.length - 1; i++) if (r.K[i] !== 1 && r.K[i] < 5 && r.K[i] !== 2 && r.K[i] !== 3 && r.K[i - 1] === 1 && (r.K[i + 1] === 1 || r.K[i + 2] === 1 || r.K[i + 3] === 1) && r.hs(Math.min(i * RS, r.len)) < terr(r.pos(Math.min(i * RS, r.len), 0, p).x, p.z) + .1) { if (!r.K[i]) r.Y[i] = terr(p.x, p.z); r.K[i] = 1; } } },
  /* Cut the land down to any road that would otherwise lie under it. The ground is a grid of 8, so every corner of every square the asphalt touches comes down, and the bank beside it rises at a slope a mower could manage.
     Railways keep the ground they stand on, and nothing is dug below the river */
  dig(all) {
    const H = TER.h, low = new Map(), p = V3(); for (const r of all) { if (!r.K || r.bfb) continue; const flat = r.w + 11.5, R = flat + 16; for (let s = 0; ; s = Math.min(s + 4, r.len)) { const k = r.kd(s); if (r.lifted(s) && k !== 1 && k !== 2) { r.pos(s, 0, p); const y = r.hs(s) - .06, i0 = Math.ceil((p.x - R - TX0) / TG), i1 = Math.floor((p.x + R - TX0) / TG), j0 = Math.ceil((p.z - R - TZ0) / TG), j1 = Math.floor((p.z + R - TZ0) / TG); let poke = false; for (const o of [-1, 0, 1]) { const q = r.pos(s, o * r.w, _kp); if (terr(q.x, q.z) > y + .04) poke = true; } if (poke) for (let j = Math.max(0, j0); j <= Math.min(TN - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(TN - 1, i1); i++) { const d = Math.hypot(TX0 + i * TG - p.x, TZ0 + j * TG - p.z); if (d > R) continue; const m = y + Math.max(0, d - flat) * .6, n = j * TN + i; if (H[n] > m && m < (low.has(n) ? low.get(n) : 1e9)) low.set(n, m); } } if (s >= r.len) break; } }
    /* but never from under a street that stands on it higher up */
    const keep = new Map(); for (const r of all) { if (r.bfb) continue; const R = r.w + 9; for (let s = 0; s <= r.len; s += 5) { if (r.lifted(s) && r.kd(s) !== 4) continue; r.pos(s, 0, p); const y = r.hs(s) - .5; for (let j = Math.ceil((p.z - R - TZ0) / TG); j <= (p.z + R - TZ0) / TG; j++) for (let i = Math.ceil((p.x - R - TX0) / TG); i <= (p.x + R - TX0) / TG; i++) { const n = j * TN + i; if (low.has(n) && low.get(n) < y && !(keep.get(n) > y)) keep.set(n, y); } } }
    for (const [n, m0] of low) { const m = keep.has(n) ? Math.max(m0, keep.get(n)) : m0; const x = TX0 + n % TN * TG, z = TZ0 + (n / TN | 0) * TG, t = nearTrack(x, z, 14); let v = m; if (t) { const l = LN[t.id], k = l.kd(t.s); if ((k === 0 || k === 4) && l.Y) v = Math.max(v, l.y(t.s) - 1); } if (isWater(x, z)) v = Math.max(v, waterY(x, z) - .5); if (v < H[n]) H[n] = v; }
    this.fresh(all);
  },
  /* bend a road's own profile so that it arrives at the height of the roads it meets, easing off along its length */
  lead(r, C) {
    this.profile(r); const n = r.K.length, reach = d => clamp(Math.abs(d) * 11, 8, 44); for (let i = 0; i < n; i++) { const s = Math.min(i * RS, r.len); let a = null, b = null; for (const c of C) { if (c[0] <= s) a = c; if (c[0] >= s) { b = c; break; } } const fa = a ? 1 - smooth(0, reach(a[1]), s - a[0]) : 0, fb = b ? 1 - smooth(0, reach(b[1]), b[0] - s) : 0; let v; if (a && b && b[0] - a[0] < reach(a[1]) + reach(b[1])) v = b[0] > a[0] ? lerp(a[1], b[1], smooth(a[0], b[0], s)) : a[1]; else v = fa > fb ? a[1] * fa : b ? b[1] * fb : 0; if (Math.abs(v) < .02) continue; r.Y[i] += v; if (!r.K[i]) r.K[i] = 4; }
  },
  mark(x, z, r, q) { const a = Math.floor(x / 16), b = Math.floor(z / 16); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (a + i) * 16384 + b + j; let c = this.P.get(k); if (!c) this.P.set(k, c = new Map()); let l = c.get(r.i); if (!l) c.set(r.i, l = []); if (!l.includes(q)) { l.push(q); this.n++; } } },
  at(r, x, z) { const c = this.P.get(Math.floor(x / 16) * 16384 + Math.floor(z / 16)); return c && c.get(r.i); },
  /* anything shared along this stretch? */
  any(r, s0, s1) { if (!this.P.size) return false; for (let s = s0; ; s = Math.min(s + 8, s1)) { const p = r.pos(clamp(s, 0, r.len), 0, _kp); if (this.at(r, p.x, p.z)) return true; if (s >= s1) return false; } }
};
const _kn = { d: 0, s: 0 }, _kp = V3();
/* the height of road r's surface at a point beside its place s: its own profile, never under the grass, and the greater road's surface where they share the ground */
function surfY(r, s, x, z, n = 0) {
  const k = r.lifted(s), t = terr(x, z); let y = k ? r.hs(s) : t; if (k && t > y && t - y < 1) { const q = r.kd(s); if (q === 4 || q === 0) y = lerp(t, y, smooth(.45, 1, t - y)); }
  const L = n < 3 && Knit.P.size && Knit.at(r, x, z);
  // A ramp can meet multiple roads in one cell. A neighboring approach
  // must not pull it off the pavement it actually shares at this point.
  if (L && r.ramp && k && typeof CityScale !== 'undefined' && CityScale.metric) {
    let target, best=Infinity;
    for (const q of L) {
      const h=Knit.onto(q,x,z);
      if (!h || h.d>q.w || h.d/q.w>=best) continue;
      const u=h.s, d=h.d, delta=Math.abs(r.hs(s)-q.hs(u));
      if (delta>2.2 || !Knit.joins(r,s,q,u,delta,d,Math.abs(Math.cos(r.ang(s)-q.ang(u)))>.87)) continue;
      best=d/q.w;
      target=q.lifted(u) ? surfY(q,u,x,z,n+1) : t;
    }
    if (target!==undefined) return target;
  }
  if (L) for (const q of L) { const h = Knit.onto(q, x, z); if (!h) continue; const e = h.d - q.w; if (e > 7) continue; const y2 = surfY(q, h.s, x, z, n + 1); const g = Math.abs(y2 - y); if (g > 2.2) continue; y = lerp(y, y2, (e <= 0 ? 1 : 1 - smooth(0, 7, e)) * (1 - smooth(1.2, 2.2, g))); } return k ? y : Math.max(y, t - .08); /* a street on the ground is never drawn under it */
}
/* is this point on the asphalt of some road other than r, at about height y? */
function inLane(r, x, z, y, pad = -.1) { const ci = Math.floor(x / FC), cj = Math.floor(z / FC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = FH.get((ci + i) * 8192 + cj + j); if (c) for (const S of c) { if (S[0] === r.i) continue; const q = ROADS[S[0]], ex = S[3] - S[1], ez = S[4] - S[2], l = ex * ex + ez * ez || 1; let t = ((x - S[1]) * ex + (z - S[2]) * ez) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - S[1] - ex * t, z - S[2] - ez * t); if (d > q.w + pad) continue; const s = S[5] + Math.sqrt(l) * t, yq = q.lifted(s) ? q.hs(s) : terr(x, z); if (Math.abs(yq - y) < 2.4) return q; } } return null; }
/* the cuts along this stretch that leave too little room for a pavement above them */
function tightCuts(r, s0, s1) { if (!CH2.size) return null; const w = r.w + SW + 1; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let s = s0; ; s = Math.min(s + 4, s1)) { const p = r.pos(clamp(s, 0, r.len), 0, _kp); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); if (s >= s1) break; } const L = cutsNear(x0 - w, z0 - w, x1 + w, z1 + w).filter(o => !o.soft && tight(r, o)); return L.length ? L : null; }
/* a strip of road built finely enough to follow the shared surface; pavements and kerbs are left out where they would cross another road */
function knitStrip(g, r, s0, s1, a, b, y, col, gl) {
  const edge = a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > r.w - .4, thin = Math.abs(b - a) < .5, ns = Math.max(1, Math.ceil((s1 - s0) / (edge ? 1.6 : 3))), na = thin ? 1 : Math.max(1, Math.ceil(Math.abs(b - a) / (edge ? 1.3 : 2.6))), p = V3(), T = isPavement(r, a, b) ? tightCuts(r, s0, s1) : null; let P = null;
  for (let i = 0; i <= ns; i++) { const s = clamp(lerp(s0, s1, i / ns), 0, r.len), L = r.lifted(s), N = []; for (let k = 0; k <= na; k++) { r.pos(s, lerp(a, b, k / na), p); N.push([p.x, surfY(r, s, p.x, p.z) + y, p.z]); } if (P) for (let k = 0; k < na; k++) { const A = P[k], B = N[k], C = N[k + 1], D = P[k + 1]; if (edge || thin) { const x = (A[0] + C[0]) / 2, z = (A[2] + C[2]) / 2; if (inLane(r, x, z, A[1], thin && !edge ? -1 : -.1)) continue; } const up = g.up && (L || Math.max(A[1] - terr(A[0], A[2]), C[1] - terr(C[0], C[2])) > y + .03); const G = up ? g.up : g; if (T && !L) { let Q = [[A, B, C, D]]; for (const o of T) Q = punch(Q, cutQuad(o)); for (const q of Q) if (q.length === 4) G.quad(q[0], q[1], q[2], q[3], col, gl); else for (let j = 1; j < q.length - 1; j++) G.quad(q[0], q[j], q[j + 1], q[j + 1], col, gl); } else G.quad(A, B, C, D, col, gl); } P = N; }
}

/* ---------------- buses and trolleys keep to the street ----------------
   The route shapes come from the timetable feed and wander off the middle of the road by a lane or more. Every sample that runs in a street is moved onto
   the centre of the road it follows, and trolleys on their own land beside a road are moved clear of it. Then the houses and trees learn about that land too. */
const Route = {
  fit() {
    const p = V3(), t = V3(); for (const id in LN) { const l = LN[id]; if (!l.street || !l.n || l.r) continue; const n = l.n, DX = new Float32Array(n), DZ = new Float32Array(n), W = new Uint8Array(n), O = l.kind === 'bus' ? new Float32Array(n).fill(1.95) : null; let cur = -1, any = 0, py = null; const RR = l.RR = new Int32Array(n).fill(-1), RT = l.RT = new Float32Array(n);
      for (let i = 0; i < n; i++) { if (l.K[i] !== 9) { cur = -1; continue; } const s = i * DS; l.pos(s, 0, p); l.tan(s, t); const a = Math.atan2(t.x, t.z); let b = null, bc = 1e9; Knit.near(-1, p.x, p.z, 21, (r, d, s2, a2) => { if (r.ramp && l.rails || r.gone) return; const e = Math.abs(Math.cos(a2 - a)); if (e < .8 || s2 < .5 && d > 2 || s2 > r.len - .5 && d > 2) return; const lim = l.rails ? r.w + 3.7 : r.w + 11; if (d > lim) return; const c = d + (1 - e) * 14 + (r.i === cur ? -2.5 : 0) + (r.ramp ? 1 : 0) + (py !== null && Math.abs(r.hs(s2) - py) > 2.2 ? 7 : 0); if (c < bc) { bc = c; b = [r, d, s2, a2]; } }); if (!b) continue;
        const [r, d, s2] = b, q = r.pos(s2, 0, _rf); cur = r.i; any = 1; py = r.hs(s2); if (d < r.w + 1 || !l.rails) { RR[i] = r.i; RT[i] = s2; } if (l.rails && d > Math.min(r.w * .85, r.w - 1.2)) { const m = r.w + 3.7, x = p.x - q.x, z = p.z - q.z, k = m / (Math.hypot(x, z) || 1); DX[i] = q.x + x * k - p.x; DZ[i] = q.z + z * k - p.z; W[i] = 2; } else { DX[i] = q.x - p.x; DZ[i] = q.z - p.z; W[i] = 1; } if (O) O[i] = r.c === 0 && !r.ramp ? 4.3 : r.ramp ? .6 : Math.min(1.95, Math.max(1.3, r.w - 1.75)); }
      if (!any) continue; /* corners and gaps: carry the shift across */
      let last = -1; for (let i = 0; i < n; i++) if (W[i]) { if (last >= 0 && i - last > 1 && i - last < 40) for (let k = last + 1; k < i; k++) { const f = (k - last) / (i - last); DX[k] = lerp(DX[last], DX[i], f); DZ[k] = lerp(DZ[last], DZ[i], f); if (O) O[k] = lerp(O[last], O[i], f); } last = i; }
      const sm = (A, R) => { const B = A.slice(); for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let k = -R; k <= R; k++) if (i + k >= 0 && i + k < n) { const w = R + 1 - Math.abs(k); a += B[i + k] * w; c += w; } A[i] = a / c; } }; sm(DX, 4); sm(DZ, 4); if (O) { sm(O, 6); l.O = O; }
      l.X = l.X.slice(); l.Z = l.Z.slice(); for (let i = 0; i < n; i++) if (l.K[i] === 9) { let k = 1; for (let u = 1; u < 6; u++) if ((l.K[i - u] !== undefined && l.K[i - u] !== 9) || (l.K[i + u] !== undefined && l.K[i + u] !== 9)) { k = u / 6; break; } l.X[i] += DX[i] * k; l.Z[i] += DZ[i] * k; }
      const X = l.X.slice(), Z = l.Z.slice(); for (let i = 2; i < n - 2; i++) if (l.K[i] === 9 && l.K[i - 2] === 9 && l.K[i + 2] === 9) { l.X[i] = (X[i - 2] + X[i - 1] * 2 + X[i] * 3 + X[i + 1] * 2 + X[i + 2]) / 9; l.Z[i] = (Z[i - 2] + Z[i - 1] * 2 + Z[i] * 3 + Z[i + 1] * 2 + Z[i + 2]) / 9; }
      /* a trolley on its own land gets a real track bed; over an expressway it gets a bridge */
      if (l.rails) { l.K = l.K.slice(); const F = new Uint8Array(n); for (let i = 0; i < n; i++) { if (l.K[i] !== 9) continue; l.pos(i * DS, 0, p); if (l.id !== 'D1' && l.id !== 'D2') break; let on = 0, hw = 0; Knit.near(-1, p.x, p.z, 16, (r, d) => { if (r.gone) return; if (!r.c && d < r.w + 5) hw = 1; else if (d < r.w + .4) on = 1; }); F[i] = on ? 0 : hw ? 2 : 1; } for (let i = 0; i < n; i++) if (F[i]) { let e = i; while (e < n - 1 && F[e + 1]) e++; if (e - i >= 6) for (let k = i; k <= e; k++) l.K[k] = F[k] === 2 ? 3 : 0; i = e; }
        for (let s = 0; s < l.len; s += 6) { if (l.kd(s + 3) !== 0 || l.dup[Math.min(n - 1, (s + 3) / DS | 0)]) continue; const e = Math.min(s + 6, l.len), a = l.pos(s), b = l.pos(e); addCut({ ax: a.x, az: a.z, bx: b.x, bz: b.z, w: Math.max(l.off(s), l.off(e)) + 1.9, soft: 1, l, f: () => l.y(s) }); } for (const st of l.st) { st.kd = l.kd(st.s); } } for (const st of l.st) { const q = l.pos(st.s); st.x = q.x; st.z = q.z; } }
    /* the index of tracks was made from the raw shapes */
    for (const [k, c] of TRK) TRK.set(k, c.filter(v => !(LN[v[2]] && LN[v[2]].street && v[5] === .06)));
    for (const id in LN) { const l = LN[id]; if (!l.street || l.kind === 'bus') continue; for (let s = -60; s <= l.len + 60; s += 6) { const kk = l.kd(s); if (kk !== 9 && !(l.RR && (l.id === 'D1' || l.id === 'D2'))) continue; const q = l.pos(s), k = skey(q.x, q.z), a = l.tan(s), v = [q.x, q.z, id, s, Math.atan2(a.x, a.z), kk === 3 ? 6 : .06]; if (!TRK.has(k)) TRK.set(k, []); TRK.get(k).push(v); if (l.rails && s >= 0 && s <= l.len) { const e = roadAt(q.x, q.z, 14); if (!e || e.d > e.r.w + 1) { if (!SURF.has(k)) SURF.set(k, []); SURF.get(k).push(v); } } } }
    BUSWAY.clear();
  },
  /* bridges for trolleys over expressways: up at one in fourteen, across, and down */
  over() { const p = V3(); if (Fix.dive) { const { l, i, y } = Fix.dive; for (let k = -110; k <= 110; k++) { const j = i + k; if (j < 0 || j >= l.n) continue; if (l.K[j] === 9 && l.RR[j] >= 0) { l.Y[j] = Math.min(l.Y[j], roadY(l.X[j], l.Z[j], ROADS[l.RR[j]], l.RT[j])); continue; } let v = y + Math.max(0, Math.abs(k) - 6) * DS * .12; /* it leaves the street at the street's own level */ for (let u = 1, d = Math.sign(k) || 1; u <= Math.abs(k); u++) { const m = j - u * d; if (l.K[m] === 9 && l.RR[m] >= 0) { v = l.Y[m] + u * DS * .12; break; } } if (v < l.Y[j]) { l.Y[j] = v; l.pos(j * DS, 0, p); if (terr(p.x, p.z) - v > .4) l.K[j] = 1; } } for (let s = Math.max(0, (i - 110) * DS); s < (i + 110) * DS; s += 6) if (l.kd(s) === 1 || l.kd(s + 3) === 1) { const e = s + 6, a = l.pos(s), b = l.pos(e); addCut({ ax: a.x, az: a.z, bx: b.x, bz: b.z, w: Math.max(l.off(s), l.off(e)) + 2.4, l, s0: s, s1: e, f: () => l.y(s) }); } } for (const id in LN) { const l = LN[id]; if (!l.rails || !l.street || !l.RR) continue; const T = []; for (let i = 0; i < l.n; i++) if (l.K[i] === 3 && l.RR) { l.pos(i * DS, 0, p); let h = null; Knit.near(-1, p.x, p.z, 16, (r, d, s) => { if (!r.gone && !r.c && d < r.w + 5) h = Math.max(h === null ? -99 : h, r.hs(s)); }); if (h !== null && l.Y[i] < h + 5.2 && l.Y[i] > h - 3) T.push([i, h + 5.3]); } if (!T.length) continue; const Y = l.Y.slice(); for (const [i, y] of T) for (let k = -70; k <= 70; k++) { const j = i + k; if (j < 0 || j >= l.n) continue; const v = y - Math.max(0, Math.abs(k) - 3) * DS * .072; if (v > Y[j]) Y[j] = v; } for (let j = 0; j < l.n; j++) if (Y[j] > l.Y[j] + .05) { l.pos(j * DS, 0, p); l.K[j] = Y[j] - terr(p.x, p.z) > 1.6 ? 3 : 4; l.Y[j] = Y[j]; } } },
  /* would a bus or trolley going by touch something standing here? */
  hit(x, z, pad = .1) { if (!BUSWAY.size) inBusLane(0, 0, 0); const R = 1.3 + pad, a = Math.floor(x / 8), b = Math.floor(z / 8); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = BUSWAY.get((a + i) * 65536 + b + j); if (q) for (let n = 0; n < q.length; n += 2) { const dx = q[n] - x, dz = q[n + 1] - z; if (dx * dx + dz * dz < R * R + 1.4) return true; } } return false; }
};
const _rf = V3();
