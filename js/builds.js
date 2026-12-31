/* builds.js (straight after kit.js): how heavy somebody is. The bodies out of Blender are all slim or husky; `Build` fills them out.
   w.girth goes from 0 (as modelled) to 1 (very fat), w.pear says where it sits: 0 on the belly and chest, 1 on the hips and thighs.
   Clothes, bags and hair go through the same formula as the body, so a coat still fits over the belly. Joints stay where they are in y and z,
   so walking, sitting and running need nothing new; only the arms hang further out, and Build.hand(w) says how far, for whatever a hand holds.
   whois() deals out a build from the seed without changing anything else about the person.
   A person can also wear a small trans pride pin: 'pin' in w.x. Run node --test raw/rig/builds.test.cjs. */
'use strict';
const Build = {
  STEP: .1, cache: new WeakMap(),
  /* how many people are heavy is a game rule: about four in ten to look at, which is near the measured share of adults (SOURCES.md) */
  deal(seed) { const R = new RNG(seed * 31 + 7), u = R.r(0, 1); return { girth: u < .42 ? 0 : u < .62 ? R.r(.15, .35) : u < .86 ? R.r(.4, .7) : R.r(.75, 1), pear: R.r(0, 1) }; },
  /* the modelled 'h' body is broad already, so it gains less */
  size: w => Math.round(clamp(w.girth || 0) / Build.STEP) * Build.STEP,
  /* the most that uniforms, vests and costumes made for the plain bodies go round */
  snug: w => Math.min(.3, w.girth || 0),
  hand: w => .085 * Build.size(w),
  /* a bump of height 1 at y0, s wide */
  bump: (y, y0, s) => Math.exp(-((y - y0) ** 2) / (2 * s * s)),
  ease: (a, b, y) => { const t = clamp((y - a) / (b - a)); return t * t * (3 - 2 * t); },
  /* where a point of a body ends up. k, l: which limb it is on and how much (kit.js) */
  at(o, x, y, z, k, l, g, pear, b) {
    const B = this.bump, wide = b === 'h' ? .5 : 1, belly = B(y, 1.12, .14), hip = B(y, .92, .1), chest = B(y, 1.31, .09), head = this.ease(1.43, 1.51, y) * (.24 * B(y, 1.5, .05) + .13 * B(y, 1.6, .06));
    /* belly, hips, chest and shoulders */
    const tx = 1 + g * (wide * (belly * (1 - .1 * pear) + hip * (.42 + .38 * pear) + chest * .32) + head), tz = 1 + g * (wide * (z > 0 ? belly * (1.75 - .8 * pear) + hip * .6 + chest * .6 : belly * .55 + hip * (.4 + .6 * pear) + chest * .3) + head), T = [x * tx, z * tz], sd = Math.sign(k), n = Math.abs(k);
    if (n > .5 && n < 1.5) { /* thighs, knees and calves; feet only stand a little further apart */
      const q = this.ease(.1, .3, y) * (.32 + .1 * B(y, .32, .08)) + this.ease(.42, .8, y) * (.42 + .22 * pear), r = 1 + g * wide * q, c = .098 * sd, X = c * (1 + .3 * g) + (x - c) * r, Z = z * r, m = this.ease(.74, .92, y); o[0] = lerp(X, T[0], m); o[2] = lerp(Z, T[1], m); }
    else if (n > 1.5) { /* arms hang clear of the belly */
      const e = this.ease(.82, 1.4, y), c = (y > 1.13 ? lerp(.24, .2, (y - 1.13) / .28) : .25) * sd, r = 1 + g * (.1 + .55 * e), X = c + (x - c) * r + sd * g * lerp(.085, .045, e), Z = z * r, m = 1 - clamp(l); o[0] = lerp(X, T[0], m); o[2] = lerp(Z, T[1], m); }
    else { o[0] = T[0]; o[2] = T[1]; } o[1] = y; return o;
  },
  /* the same model, filled out. Kept, because the same few sizes come back all the time */
  shape(m, w) {
    const g = this.size(w); if (!g) return m; const pear = Math.round(clamp(w.pear ?? .5) * 2) / 2, key = g.toFixed(1) + pear + (w.b === 'h' ? 'h' : ''); let all = this.cache.get(m); if (!all) this.cache.set(m, all = new Map()); if (all.has(key)) return all.get(key);
    const p = new Float32Array(m.nv * 3), n = new Float32Array(m.nv * 3), a = [0, 0, 0], d = [0, 0, 0], e = .002, D = [[], [], []];
    for (let i = 0; i < m.nv; i++) {
      const j = i * 3, x = m.p[j], y = m.p[j + 1], z = m.p[j + 2], k = m.l ? m.l[j] : 0, l = m.l ? m.l[j + 1] : 0; this.at(a, x, y, z, k, l, g, pear, w.b); p[j] = a[0]; p[j + 1] = a[1]; p[j + 2] = a[2];
      /* turn the normal with the surface: the inverse transpose, through the cofactors of how the formula changes nearby */
      for (let c = 0; c < 3; c++) { const s = c === 2 && z <= 0 ? -e : e; this.at(d, x + (c === 0 ? s : 0), y + (c === 1 ? s : 0), z + (c === 2 ? s : 0), k, l, g, pear, w.b); for (let r = 0; r < 3; r++) D[c][r] = (d[r] - a[r]) / s; }
      const [u, v, q] = D, N = [m.n[j], m.n[j + 1], m.n[j + 2]], X = (s, t) => [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], c0 = X(v, q), c1 = X(q, u), c2 = X(u, v); let L = 0; for (let r = 0; r < 3; r++) { n[j + r] = c0[r] * N[0] + c1[r] * N[1] + c2[r] * N[2]; L += n[j + r] ** 2; } L = Math.sqrt(L) || 1; for (let r = 0; r < 3; r++) n[j + r] /= L;
    }
    const o = { ...m, p, n }; all.set(key, o); return o;
  },
  /* the pin: five stripes, light blue, pink, white, pink, light blue */
  PIN: ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa', '#c8ccd0'], pinMesh: null,
  pin() {
    if (this.pinMesh) return this.pinMesh; const g = new GB(), s = []; const put = (k, ...a) => { const n = g.p.length / 3; g.box(...a, this.PIN[k]); for (let i = n; i < g.p.length / 3; i++) s.push(k); };
    put(5, .062, 1.335, .1, .046, .034, .006); for (let i = 0; i < 5; i++) put(i, .062, 1.347 - i * .006, .104, .04, .006, .004); return this.pinMesh = { p: Float32Array.from(g.p), n: Float32Array.from(g.n), i: Uint16Array.from(g.i), s: Uint8Array.from(s), nv: s.length };
  }
};
{
  const who = whois; whois = function (o = {}) { const seed = o.seed || Math.floor(Math.random() * 1e6) + 1, w = who({ ...o, seed }), d = Build.deal(seed); w.girth = o.girth ?? d.girth; w.pear = o.pear ?? d.pear; return w; };
  const parts = personParts; personParts = function (w, lod) {
    const pin = w.x.includes('pin'), A = parts(pin ? { ...w, x: w.x.filter(k => k !== 'pin') } : w, lod); if (pin && !lod) A.push({ m: Build.pin(), col: k => Build.PIN[k] });
    return Build.size(w) ? A.map(q => ({ ...q, m: Build.shape(q.m, w) })) : A;
  };
}
