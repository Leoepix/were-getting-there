/* clear9.js: keeps the way clear for everything that drives. Two parts:
   HOLES9 (holes9.js, made by raw/rig/holes.sh from the clip scan) lists railings, barriers, kerbs and trees that a real car, bus or train path runs right through; those pieces are left out as each tile or stretch of track is built.
   Parked cars are checked here as they are placed: none may stand where a lane runs. */
'use strict';
const CARPTS = []; for (const x of [-.95, 0, .95]) for (let z = -2.1; z < 2.2; z += .7) CARPTS.push([x, z]);
const Clear9 = {
  /* is this point in the way of a car in any lane? */
  lane(x, z, pad = 0) { let hit = false; Knit.near(-1, x, z, 16, (r, d, s) => { if (hit || r.gone || d > r.w + 1 || r.kd(s) === 2 || r.lifted(s) && Math.abs(r.hs(s) - terr(x, z)) > 2) return; const a = r.ang(s), C = Math.cos(a), S = Math.sin(a); for (const L of this.lanes(r)) { const c = r.pos(s, L, _hv); if (Math.abs((x - c.x) * C - (z - c.z) * S) < .84 + pad) hit = true; } }); return hit; },
  /* the same for a parked car, by running a car down every lane past it: the inside of a bend is tighter than it looks */
  parked(c) { const S = Math.sin(c[2]), C = Math.cos(c[2]); let ok = true; Knit.near(-1, c[0], c[1], 18, (r, d, s0) => { if (!ok || r.gone || d > r.w + 3 || r.kd(s0) === 2 || r.lifted(s0) && Math.abs(r.hs(s0) - terr(c[0], c[1])) > 2) return; for (const L of this.lanes(r)) for (let u = -6; u <= 6; u++) { const s = s0 + u; if (s < 0 || s > r.len) continue; const p = r.pos(s, L, _hv), a = r.ang(s), ca = Math.cos(a), sa = Math.sin(a); const D = [p.x - c[0], p.z - c[1]]; for (const [x, z] of CARPTS) { const dx = D[0] + x * ca + z * sa, dz = D[1] - x * sa + z * ca, ex = x * C + z * S - D[0], ez = -x * S + z * C - D[1]; if (Math.abs(dx * C - dz * S) < .98 && Math.abs(dx * S + dz * C) < 2.15 || Math.abs(ex * ca - ez * sa) < .9 && Math.abs(ex * sa + ez * ca) < 2.05) { ok = false; return; } } } }); return ok; },
  lanes(r) { return r.LN9 || (r.LN9 = [...new Set([0, 1, 2].flatMap(n => oneWay(r) ? [laneOf(r, n)] : [laneOf(r, n), -laneOf(r, n)]))]); },
  /* the nearest spot to put a w by d plot that no lane crosses: q is the middle of its front, as in PLACES */
  shift(q, w, d, wet) { const c = Math.cos(q.ry), s = Math.sin(q.ry), bad = (x, z) => { for (let a = -w / 2; a <= w / 2; a += 1) for (let b = 0; b >= -d; b--) if (this.lane(x + a * c + b * s, z - a * s + b * c, .3)) return true; return false; }; for (const v of [0, -2, -4, -6, -8]) for (let u = 0; u <= 24; u += 2) for (const e of u ? [1, -1] : [1]) { const x = q.x + u * e * c + v * s, z = q.z - u * e * s + v * c; if ((wet || !isWater(x, z)) && !bad(x, z)) return { ...q, x, z }; } return q; },
  /* leave out the listed pieces of a freshly built group */
  cut(G, key) {
    const L = typeof HOLES9 !== 'undefined' && HOLES9.w[key]; if (!L || !G) return G; G.updateMatrixWorld(true); const S = new Set(); for (let i = 0; i < L.length; i += 3) S.add(L[i] + ',' + L[i + 1] + ',' + L[i + 2]);
    const has = (x, y, z) => { const a = x * 10, b = y * 10, c = z * 10; for (const i of [Math.floor(a), Math.ceil(a)]) for (const j of [Math.floor(b), Math.ceil(b)]) for (const k of [Math.floor(c), Math.ceil(c)]) if (S.has(i + ',' + j + ',' + k)) return true; return false; }, v = V3();
    G.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.userData.tg || !m.geometry || !m.geometry.index) return; const P = m.geometry.attributes.position, I = m.geometry.index, A = I.array, out = []; let n = 0; for (let t = 0; t < I.count; t += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, A[t + k]).applyMatrix4(m.matrixWorld); x += v.x; y += v.y; z += v.z; } if (has(x / 3, y / 3, z / 3)) { n++; continue; } out.push(A[t], A[t + 1], A[t + 2]); } if (n) { this.n = (this.n || 0) + n; m.geometry.setIndex(new T3.BufferAttribute(new A.constructor(out), 1)); } }); return G;
  },
  /* the solid boxes that went with them */
  solids(T) { const L = typeof HOLES9 !== 'undefined' && HOLES9.w['0:' + T.i + ':' + T.j]; if (!L) return; T.colO = T.colO.filter(o => { if (o.tag !== 'rail') return true; for (let i = 0; i < L.length; i += 3) { const y = L[i + 1] / 10, dx = L[i] / 10 - o.x, dz = L[i + 2] / 10 - o.z; if (y > o.y0 - .5 && y < o.y1 + .5 && Math.abs(dx * o.c - dz * o.s) < o.w + .4 && Math.abs(dx * o.s + dz * o.c) < o.d) { rmCol(o); return false; } } return true; }); }
};
{ const f = clearSpots; clearSpots = function (T) { f(T); T.cars = T.cars.filter(c => Clear9.parked(c)); }; }
{ const f = planTile; planTile = Object.defineProperty((i, j) => { const T = f(i, j); if (!f.raw && T.colO) Clear9.solids(T); return T; }, 'raw', { get: () => f.raw, set: v => { f.raw = v; } }); }
{ const f = layer0; layer0 = function (T) { return Clear9.cut(f(T), '0:' + T.i + ':' + T.j); }; }
{ const f = layer1; layer1 = function (T) { return Clear9.cut(f(T), '1:' + T.i + ':' + T.j); }; }
{ const f = buildChunk; buildChunk = function (l, k) { return Clear9.cut(f(l, k), 'c:' + l.id + ':' + k); }; }
if (typeof HOLES9 !== 'undefined') for (let i = 0; i < HOLES9.t.length; i += 2) NOTREE.push([HOLES9.t[i] / 10, HOLES9.t[i + 1] / 10, .6]);
