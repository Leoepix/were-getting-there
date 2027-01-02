/* tank-model.js: the police tank, for heavy.js. Nose to +z, its tracks stand at y 0.
   tankModel() gives a group: userData.T turns (the turret), userData.B slides back when it fires (the gun),
   userData.roll(left, right) moves the tracks by so many meters. Everything is built from shapes, no files. */
'use strict';
const TankModel = (() => {
  const O = '#5a6443', O2 = '#4d5739', DARK = '#39412b', TAN = '#8b8158', K = '#1c1f1a', ST = '#6b6f66', RUB = '#26282a', GLASS = '#7fa6b8';
  /* A body seen from the side: its outline as [z, y, half width], convex. Every face looks outwards. */
  function body(g, pts, col, top = col, x0 = 0) {
    const c = [x0, pts.reduce((a, p) => a + p[1], 0) / pts.length, pts.reduce((a, p) => a + p[0], 0) / pts.length], at = (p, s) => [x0 + s * p[2], p[1], p[0]];
    const face = (A, B, C, D, k) => { const u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = A.map((v, i) => (v + C[i]) / 2 - c[i]); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) g.quad(A, D, C, B, k); else g.quad(A, B, C, D, k); };
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; face(at(p, -1), at(p, 1), at(q, 1), at(q, -1), p[1] + q[1] > 2 * c[1] + .2 ? top : col); });
    for (const s of [-1, 1]) for (let i = 1; i < pts.length - 1; i += 2) face(at(pts[0], s), at(pts[i], s), at(pts[i + 1], s), at(pts[Math.min(i + 2, pts.length - 1)], s), col);
  }
  /* The belt of a track: along the ground, up round the sprocket, back over the top. */
  const Z = 2.62, R = .4, Y = .47, LINKS = 46, LOOP = 4 * Z + 2 * Math.PI * R;
  function belt(u) {
    u = ((u % LOOP) + LOOP) % LOOP; if (u < 2 * Z) return [Z - u, Y - R, 0]; u -= 2 * Z; if (u < Math.PI * R) { const a = u / R; return [-Z - Math.sin(a) * R, Y - Math.cos(a) * R, a]; }
    u -= Math.PI * R; if (u < 2 * Z) return [-Z + u, Y + R, Math.PI]; u -= 2 * Z; const a = u / R; return [Z + Math.sin(a) * R, Y + Math.cos(a) * R, Math.PI + a];
  }
  function hull() {
    const g = new GB();
    body(g, [[-3.05, .62, 1.2], [-3.2, 1.05, 1.2], [-3.1, 1.42, 1.2], [1.45, 1.42, 1.2], [3.28, .98, 1.2], [2.75, .42, 1.2], [-2.6, .42, 1.2]], O, O2);
    /* the shelf over the tracks, and skirts in plates with a gap between them */
    for (const s of [-1, 1]) {
      body(g, [[-3.15, 1.06, .36], [-3.15, 1.4, .33], [1.5, 1.4, .33], [3.05, 1.04, .36], [3.05, .98, .36]], O, O2, s * 1.44);
      for (let i = 0; i < 6; i++) { const z = -2.45 + i * .94; g.box(s * 1.79, .86, z, .06, i > 4 ? .36 : .5, .9, i % 3 === 1 ? O2 : O); for (const e of [-.33, .33]) g.sph(s * 1.825, 1.02, z + e, .028, ST); }
      /* wheels: seven on the road, the sprocket behind, the idler in front */
      for (let i = 0; i < 7; i++) { const z = -2.1 + i * .7; g.add('cyl24', s * 1.45, .42, z, .31, .46, .31, RUB, { rz: Math.PI / 2 }); g.add('cyl24', s * 1.7, .42, z, .22, .05, .22, DARK, { rz: Math.PI / 2 }); g.add('cyl24', s * 1.735, .42, z, .08, .05, .08, ST, { rz: Math.PI / 2 }); }
      for (const z of [-Z, Z]) { g.add('cyl24', s * 1.45, Y, z, .34, .4, .34, DARK, { rz: Math.PI / 2 }); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.box(s * 1.68, Y + Math.sin(a) * .27, z + Math.cos(a) * .27, .05, .07, .07, ST); } }
      /* mudguards, lights, hooks, mirrors of the road */
      g.box(s * 1.44, .98, 3.16, .7, .05, .34, O2, { rx: .5 }); g.box(s * 1.44, .92, -3.24, .7, .34, .05, K);
      g.add('cyl24', s * .92, 1.18, 2.78, .11, .14, .11, K, { rx: Math.PI / 2 }); g.add('cyl24', s * .92, 1.18, 2.86, .09, .03, .09, '#fff2c0', { rx: Math.PI / 2, glow: 3 }); for (const e of [-.14, .14]) g.rod(V3(s * .92 + e, 1.04, 2.9), V3(s * .92 + e, 1.33, 2.74), .014, K);
      g.box(s * .8, .66, 3.06, .1, .2, .16, ST); g.box(s * .8, .8, -3.2, .1, .2, .14, ST); g.box(s * 1.02, 1.1, -3.19, .2, .1, .04, '#d2222f', { glow: 1.4 });
      /* tools and a tow cable along the shelf */
      g.rod(V3(s * 1.32, 1.44, -1.9), V3(s * 1.32, 1.44, .9), .026, s > 0 ? '#7a5a34' : '#2a2b2c'); g.box(s * 1.32, 1.46, s > 0 ? 1.02 : -2.02, .14, .05, .22, ST);
      for (let i = 0; i < 2; i++) { g.box(s * 1.5, 1.5, -2.35 + i * .72, .44, .22, .62, i ? O2 : TAN); g.box(s * 1.5, 1.62, -2.35 + i * .72, .46, .03, .64, DARK); }
    }
    /* driver's hatch with three periscopes, a splash strip over the nose, spare links on it */
    g.add('cyl24', 0, 1.45, 1.05, .34, .08, .34, DARK); for (const a of [-.6, 0, .6]) g.box(Math.sin(a) * .36, 1.49, 1.05 + Math.cos(a) * .36, .17, .1, .07, GLASS, { ry: a, glow: .15 });
    g.box(0, 1.23, 2.36, 1.7, .07, .05, DARK, { rx: .24 }); for (let i = 0; i < 5; i++) g.box(-.56 + i * .28, 1.13, 2.74, .24, .07, .2, K, { rx: .24 });
    /* engine deck: two grilles, the exhaust, a rack */
    for (const s of [-1, 1]) { g.box(s * .58, 1.44, -2.2, .94, .04, 1.3, K); for (let i = 0; i < 9; i++) g.box(s * .58, 1.47, -2.78 + i * .145, .9, .035, .05, DARK, { rx: .5 }); }
    g.box(0, 1.1, -3.17, 1.5, .42, .07, K); for (let i = 0; i < 6; i++) g.box(0, .94 + i * .065, -3.215, 1.44, .025, .05, ST, { rx: .5 });
    return g;
  }
  function turret() {
    const g = new GB();
    /* wedge cheeks, flat roof, a long bustle behind */
    body(g, [[-1.75, .1, 1.02], [-1.85, .62, .98], [-.3, .74, .96], [.9, .7, .82], [1.72, .42, .62], [1.55, .05, .74], [-.2, .02, 1.12]], O, O2);
    for (const s of [-1, 1]) { body(g, [[-.5, .08, .2], [-.5, .66, .12], [.72, .66, .1], [1.46, .36, .07], [1.2, .08, .16]], O2, O, s * 1.02); g.box(s * 1.22, .36, .1, .02, .34, .5, TAN); }
    g.add('cyl24', 0, 0, -.05, 1.08, .12, 1.08, K);
    /* smoke launchers, the sight, hatches, the commander's cupola with its gun */
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.rod(V3(s * 1.13, .36 + (i % 3) * .13, .28 - (i > 2) * .15), V3(s * 1.36, .5 + (i % 3) * .13, .42 - (i > 2) * .15), .045, K);
    g.box(.5, .86, .62, .34, .26, .42, O); g.box(.5, .88, .84, .24, .16, .02, GLASS, { glow: .3 }); g.add('cyl24', -.5, .78, -.05, .32, .09, .32, DARK); g.box(-.5, .85, -.05, .2, .05, .07, ST);
    g.add('cyl24', .48, .83, -.36, .4, .2, .4, O2); g.add('cyl24', .48, .95, -.36, .3, .07, .3, DARK); for (let i = 0; i < 7; i++) { const a = -1.5 + i * .5; g.box(.48 + Math.sin(a) * .385, .85, -.36 + Math.cos(a) * .385, .15, .09, .05, GLASS, { ry: a, glow: .2 }); }
    g.rod(V3(.48, .96, -.02), V3(.48, 1.18, 0), .03, K); g.box(.48, 1.22, .02, .1, .13, .5, K); g.rod(V3(.48, 1.23, .2), V3(.48, 1.25, 1.02), .022, K); g.box(.35, 1.16, .02, .15, .17, .24, TAN);
    /* basket with gear, aerials, a fan, the number */
    for (const y of [.18, .4, .6]) { g.rod(V3(-.95, y, -2.35), V3(.95, y, -2.35), .018, K); for (const s of [-1, 1]) g.rod(V3(s * .95, y, -1.75), V3(s * .95, y, -2.35), .018, K); } for (let i = 0; i < 5; i++) g.rod(V3(-.95 + i * .475, .16, -2.35), V3(-.95 + i * .475, .62, -2.35), .014, K);
    g.box(-.45, .36, -2.06, .8, .36, .46, TAN); g.box(.45, .31, -2.06, .7, .26, .46, O2); g.add('cyl24', .45, .5, -2.06, .12, .66, .12, '#6d6a4b', { rz: Math.PI / 2 });
    for (const [x, h] of [[-.82, 1.7], [.82, 1.35]]) { g.cyl(x, .64, -1.55, .05, .12, K); g.rod(V3(x, .74, -1.55), V3(x * 1.04, .74 + h, -1.72), .011, K); } g.cyl(-.3, .7, -1.2, .11, .2, K);
    /* police lights, so nobody mistakes whose it is */
    g.box(0, .72, -1.3, .9, .06, .2, K); return g;
  }
  function gun() {
    const g = new GB(); body(g, [[1.5, .12, .44], [1.52, .6, .36], [1.98, .5, .3], [2.02, .24, .34]], O2, O); g.rod(V3(0, .37, 1.9), V3(0, .37, 3.1), .135, O); g.rod(V3(0, .37, 3.1), V3(0, .37, 3.62), .18, DARK); g.rod(V3(0, .37, 3.62), V3(0, .37, 5.05), .105, O); for (const z of [2.45, 4.2]) g.add('cyl24', 0, .37, z, .15, .05, .15, DARK, { rx: Math.PI / 2 });
    g.rod(V3(0, .37, 5.05), V3(0, .37, 5.38), .15, K); for (const s of [-1, 1]) g.box(s * .13, .37, 5.2, .06, .12, .16, '#0a0b0a'); g.box(0, .53, 5.02, .06, .06, .1, K); g.rod(V3(.24, .4, 1.9), V3(.24, .4, 2.35), .03, K); return g;
  }
  function make() {
    const G = new T3.Group(), T = new T3.Group(), B = new T3.Group(), link = new GB(); link.box(0, 0, 0, .58, .06, LOOP / LINKS * .86, '#2c2e2b'); link.box(0, -.035, 0, .5, .035, .07, '#4a4c47'); link.box(0, .05, 0, .08, .07, .08, '#3a3c38');
    const geo = link.geo(), N = LINKS * 2, M = new T3.InstancedMesh(geo, MAT.vc, N), m = new T3.Matrix4(), q = new T3.Quaternion(), p = new T3.Vector3(), one = new T3.Vector3(1, 1, 1), X = new T3.Vector3(1, 0, 0), run = [0, 0];
    const lay = () => { for (let i = 0; i < N; i++) { const s = i < LINKS ? 0 : 1, [z, y, a] = belt((i % LINKS) * LOOP / LINKS + run[s]); M.setMatrixAt(i, m.compose(p.set(s ? 1.45 : -1.45, y, z), q.setFromAxisAngle(X, a), one)); } M.instanceMatrix.needsUpdate = true; }; lay(); M.castShadow = M.receiveShadow = true;
    const L = [['#ff3040', -.28], ['#3a7bff', .28]].map(([c, x]) => { const b = new GB(); b.box(x, .8, -1.3, .42, .1, .17, c, { glow: 5 }); const o = b.mesh(MAT.vc, false); T.add(o); return o; });
    T.position.y = 1.44; B.add(gun().mesh()); T.add(turret().mesh(), B); G.add(hull().mesh(), M, T); G.traverse(o => { o.frustumCulled = false; }); G.name = 'Tank';
    G.userData = { T, B, L, /* a track that runs back along the ground drives it forward */ roll(l, r) { run[0] += l; run[1] += r; if (Math.abs(l) + Math.abs(r) > 1e-5) lay(); } }; return G;
  }
  return { make, belt, LOOP };
})();
