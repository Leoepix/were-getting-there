/* town85.js: Version 8.5's new Blender pieces, put where they belong. Five more kinds of house, fronts on the rowhouses, whole buildings on the bigger lots,
   and more of the things that stand on a Philadelphia pavement. The models are in meshes85.js, made by raw/blender/build85.py */
'use strict';
/* 11 raised ranch, 12 Tudor, 13 farmhouse, 14 new townhouses, 15 bungalow. Each neighbourhood gets the ones it really has */
{
  const more = {
    'Drexel Hill': [12, 15], 'Lansdowne': [13, 15], 'Media': [13, 15], 'Springfield': [11, 12, 15], 'Swarthmore': [15, 13, 12], 'Havertown': [12, 12, 15], 'Broomall': [11, 11, 14], 'Newtown Square': [13, 14, 11], 'Ardmore': [12, 15], 'Narberth': [15, 13], 'Bryn Mawr': [12, 13], 'Villanova': [12, 13], 'Wayne': [13, 15, 14],
    'Bala Cynwyd': [12, 12, 14], 'Gulph Mills': [11, 13, 14], 'King of Prussia': [14, 11, 14], 'Overbrook Farms': [12, 12], 'Chestnut Hill': [13, 12, 15], 'Pennsauken': [15, 11, 15], 'Collingswood': [15, 15, 13], 'Haddonfield': [13, 12], 'Cherry Hill': [11, 11, 14, 12], 'Lindenwold': [11, 15, 14]
  };
  for (const k in more) if (HOUSEMIX[k]) HOUSEMIX[k].push(...more[k]); HOUSEANY.push(11, 12, 13, 14, 15); Object.assign(HOUSETALL, { 11: .8, 12: 1.02, 13: 1.1, 14: 1.12, 15: .8 });
}
houseKind = (x, z) => { const m = HOUSEMIX[hoodAt(x, z).n] || HOUSEANY; return m[hash2(x | 0, z | 0) * m.length | 0]; };

const Town = {
  /* size of each building as modelled: half width, how far back, how far forward */
  B: { church: [8.4, 11.8, 6.8], firehouse: [5.8, 6.8, 6.8], school: [13.2, 8.4, 9.9], gas: [7.6, 12.8, 7.6], strip: [15.2, 7.8, 6.6], deck: [12.2, 9.2, 9.5], loft: [13.2, 7.7, 7.8] },
  WALL: { church: ['#8d8170', '#9a8f7c', '#a08f78', '#7f6a58'], firehouse: ['#8f3f2e', '#9c4a36'], school: ['#a56a4c', '#b08a62', '#96543e'], gas: ['#e6e2d6', '#d8dcdc'], strip: ['#d8ccb4', '#b98f70', '#c9c4b6'], deck: ['#b7b1a4', '#a8a59c'], loft: ['#8f4a36', '#7c4030', '#a05c42'] },
  /* what stands on a lot instead of a plain block, if anything. It has to fit between the pavement and the back of the lot, and clear of every street and neighbour */
  pick(L, r) {
    if (L.k === "infill" || L.k === "wing" || L.fill) return null;
    const h = hash2(L.x * 1.7 | 0, L.z * 2.3 | 0), h2 = hash2(L.z | 0, L.x | 0);
    if (L.landUse && !L.church) {
      // Verified large lots may use the existing detailed shopping-centre or
      // school meshes. Otherwise retain the new site-specific facade box.
      if(!L.nm && L.h<12 && L.w>=19 && L.d>=11){
        if(L.landUse==='retail')return 'strip';
        if(L.landUse==='institution')return 'school';
      }
      return null;
    }
    if (L.k === 'big') { if (L.church) return 'church'; if (L.nm || L.mural !== undefined && h < .5) return null; if (L.st === 2 && L.h < 17) return h < .34 ? 'loft' : h < .4 ? 'school' : h < .44 ? 'firehouse' : null; return h > .95 && L.h < 30 ? 'deck' : null; }
    if (L.k !== 'house' || L.i4 % 4) return null; if (L.church) return 'church'; if (r.c > 4 || r.hood) return null; const main = r.c <= 3;
    return h < (main ? .42 : .07) ? (main ? ['strip', 'gas', 'church', 'strip', 'strip', 'school', 'strip', 'gas', 'church', 'firehouse'] : ['church', 'school', 'church', 'firehouse'])[h2 * (main ? 10 : 4) | 0] : null;
  },
  civic(T) {
    T.lots.forEach((L, i) => {
      const r = ROADS[L.r], k = Town.pick(L, r); if (!k || L.k === 'civic') return; const [hw, bk, fw] = Town.B[k], room = L.f + L.d - r.w - SW - .2, q = L.k === 'house' ? 20.6 : 21.7, sc = Math.min(1, q / 2 / hw, Math.max(room, L.k === 'house' ? 13 : 12) / (bk + fw)); if (sc < .62) return;
      const s0 = r.w + SW + .2, off = s0 + fw * sc, p = r.pos(L.s, L.sd * off), mid = r.pos(L.s, L.sd * (s0 + (bk + fw) / 2 * sc)), N = { x: mid.x, z: mid.z, w: hw * 2 * sc, d: (bk + fw) * sc, ry: L.ry }, c = Math.cos(L.ry), s = Math.sin(L.ry), at = (u, v) => [N.x + c * u + s * v, N.z - s * u + c * v];
      if(L.landUse){const dx=N.x-L.x,dz=N.z-L.z;if(Math.abs(dx*c-dz*s)+N.w/2>L.w/2+.15||Math.abs(dx*s+dz*c)+N.d/2>L.d/2+.15)return;}
      const y = terr(...at(0, N.d / 2)), low = terrMin(N.x, N.z, N.w, N.d, N.ry); let hi = -99; for (const u of [-.5, 0, .5]) for (const v of [-.5, 0, .5]) { const [a, b] = at(u * N.w, v * N.d); if (keepNear(a, b) || isWater(a, b) || LandUse.treePark(a,b)) return; hi = Math.max(hi, terr(a, b)); } if (hi - y > 1.6 || y - low > (k === 'gas' || k === 'strip' ? 1.8 : 4)) return;
      if (lotInRoad(N) || overCut(N.x, N.z, 6) || Fix.G && lotOnRail({ ...N, h: 12 })) return; const e = Math.hypot(N.w, N.d) / 2; for (const M of T.lots) if (M !== L && Math.hypot(M.x - N.x, M.z - N.z) < e + Math.hypot(M.w, M.d) / 2 && Town.over(N, M)) return;
      rmCol(T.colO[i]); Object.assign(L, N, { k: 'civic', b: k, sc, px: p.x, pz: p.z, y, fd: y - low + .4, up: Math.max(0, hi - y), c: Town.WALL[k][hash2(L.x | 0, 5) * Town.WALL[k].length | 0], v: hash2(L.z | 0, 3) * 9 | 0, church: 0, mural: undefined, shop: -1 });
      if (k === 'gas') { const o = (x, z, w, d) => { const [X, Z] = [p.x + (c * x + s * z) * sc, p.z + (-s * x + c * z) * sc]; return addCol(X, Z, w * sc, d * sc, L.ry, 'lot'); }; T.colO[i] = o(0, -9, 6.6, 3.6); T.colO.push(o(-3.6, 3, .6, 3.1), o(3.6, 3, .6, 3.1)); } else if (k === 'strip') { const X = p.x - s * 2 * sc, Z = p.z - c * 2 * sc; T.colO[i] = addCol(X, Z, 15 * sc, 5.6 * sc, L.ry, 'lot'); } else T.colO[i] = addCol(N.x, N.z, N.w / 2, N.d / 2 - (k === 'school' ? 1.2 : 0), L.ry, 'lot');
      const near = t => { const dx = t[0] - N.x, dz = t[1] - N.z; return Math.abs(dx * c - dz * s) < N.w / 2 + .6 && Math.abs(dx * s + dz * c) < N.d / 2 + .3; }; T.trees = T.trees.filter(t => !near(t) || !T.colO.some((o,j)=>{if(o.tag!=='prop'||Math.hypot(o.x-t[0],o.z-t[1])>.001)return false;rmCol(o);T.colO.splice(j,1);return true;})); T.bush = (T.bush || []).filter(t => !near(t));
    });
  },
  over(A, B) { for (const [P, Q] of [[A, B], [B, A]]) { const c = Math.cos(P.ry), s = Math.sin(P.ry), ax = [[c, -s], [s, c]], cr = q => { const a = Math.cos(q.ry), b = Math.sin(q.ry), o = []; for (const u of [-1, 1]) for (const v of [-1, 1]) o.push([q.x + (a * u * q.w + b * v * q.d) / 2, q.z + (-b * u * q.w + a * v * q.d) / 2]); return o; }; for (const [ux, uz] of ax) { const f = q => { const v = cr(q).map(p => p[0] * ux + p[1] * uz); return [Math.min(...v), Math.max(...v)]; }, a = f(P), b = f(Q); if (a[1] < b[0] + .3 || b[1] < a[0] + .3) return false; } } return true; },
  paint(v, wall) { const f = houseCol(v), br = [['#d9ab22', '#b3202a'], ['#1f56b0', '#1f56b0'], ['#2f8f5a', '#2f8f5a']][v % 3]; return (s, k) => s === 0 ? [wall] : s === 4 && k === 'gas' ? [br[0]] : f(s); },
  civicMesh(T) {
    const M = new Merge(), g = new GB(); let n = 0; for (const L of T.lots) if (L.k === 'civic') { n++; const f = Town.paint(L.v, L.c); M.add('b_' + L.b, L.px, L.y + (L.b === 'gas' || L.b === 'strip' ? L.up : 0) + .06, L.pz, L.sc, L.sc, L.sc, L.ry, s => f(s, L.b));
      const flat = L.b === 'gas' || L.b === 'strip', top = flat ? L.up + .08 : .05; g.base = new T3.Matrix4().makeRotationY(L.ry).setPosition(L.x, L.y, L.z); g.bx(0, -L.fd - .3, 0, L.w - .1, L.fd + .3 + top, L.d - .1, flat ? '#6d6e70' : '#8d8a82'); if (L.b === 'gas') for (const e of [-3.6, 3.6]) for (const z of [1.8, 4.4]) { const c = Math.cos(L.ry), s = Math.sin(L.ry), x = e * L.sc, w = z * L.sc; M.add('q_pump', L.px + c * x + s * w, L.y + top + .16, L.pz - s * x + c * w, L.sc, L.sc, L.sc, L.ry + Math.PI / 2, propCol); } g.base = null; }
    if (!n) return null; const G = new T3.Group(), m = M.mesh(MAT.vc); if (m) G.add(m); G.add(g.mesh()); return G;
  },
  /* bays, slate mansards, bracketed cornices and corner turrets for the plain brick rows */
  fronts(T, near) {
    const M = new Merge(), TR = ['#e9e2d0', '#3d5a50', '#6d4034', '#2f4152', '#d8c79a', '#5b3b4c', '#8f8a7c']; let n = 0;
    for (const L of T.lots) { if (L.k !== 'row' || L.st !== 0 && L.st !== 8 || L.mod || L.church) continue; const q = hash2(L.x * 5 | 0, L.z * 5 | 0), t = TR[hash2(L.z | 0, L.x * 3 | 0) * 7 | 0], hc = houseCol(q * 9 | 0), col = s => s === 0 ? [L.c] : s === 3 ? [t] : s === 6 ? [shade(t, .72)] : hc(s), c = Math.cos(L.ry), s = Math.sin(L.ry), f = L.d / 2, e = near ? '' : 'b', add = (k, u, v, y, sx = 1, sy = 1, sz = 1) => { n++; M.add('r_' + k + e, L.x + c * u + s * v, L.y + y, L.z - s * u + c * v, sx, sy, sz, L.ry, col); };
      if (L.por) { if (L.fl >= 3 && q < .3 && (L.n === 0 || L.n === 3)) add('turret', (L.n ? 1 : -1) * (L.w / 2 - .7), f - .25, 1.25); else if (L.fl >= 3 && q < .62) add('bay', .3, f, 3.55, 1, .92); else if (q > .86) add('mansard', 0, 0, L.h, L.w, 1, L.d); continue; }
      if (L.fl >= 3 && q < .3) add('bay', 0, f, 3.02); else if (q < .44 && L.fl > 1) add('mansard', 0, 0, L.h, L.w, 1, L.d); if (q < .3 || q > .55) add('cornice', 0, f, L.h - .55, L.w); }
    return n ? M.mesh(MAT.vc) : null;
  },
  /* what stands at the kerb: [model, half width, half depth, out from the kerb, faces the street] by kind of neighbourhood */
  P: { bin: ['prop_bin', .3, .28, .62], bench: ['q_bench', .85, .28, .75, 1], planter: ['q_planter', .65, .28, .62], mail: ['prop_mailbox', .3, .28, .62], news: ['q_news', .78, .22, .62], rack: ['prop_rack', .75, .28, .62], belly: ['q_bigbelly', .36, .36, .7], park: ['q_kiosk', .2, .16, .55], cafe: ['q_cafe', .42, .42, 1.18], dock: ['q_dock', 3.1, .3, 1.25], crates: ['q_crates', .55, .2, 1.95, 1], dump: ['q_dumpster', 1.05, .62, 1.55, 1], drum: ['q_drum', .3, .3, .6], oldbench: ['prop_bench', .85, .28, .62, 1] },
  K: { cc: ['belly', 'bench', 'planter', 'mail', 'news', 'rack', 'belly', 'planter', 'cafe', 'park', 'cafe', 'dock'], campus: ['belly', 'bench', 'rack', 'dock', 'planter', 'bench', 'news', 'park'], old: ['bench', 'planter', 'belly', 'cafe', 'mail', 'park', 'cafe', 'rack'], fish: ['cafe', 'rack', 'bin', 'planter', 'dock', 'drum', 'belly', 'oldbench'], south: ['crates', 'bin', 'cafe', 'planter', 'mail', 'crates', 'news', 'oldbench'], other: ['bin', 'mail', 'dump', 'drum', 'news', 'bin', 'oldbench', 'crates'], sub: ['mail', 'bench', 'planter', 'bin'] }
};
furniture = T => {
  const M = new Merge(); for (const [ri, s0, s1] of T.rng) {
    const r = ROADS[ri]; if (!r.c || r.c > 4 || r.bfb || r.xt) continue; const m = r.pos((s0 + s1) / 2), h = hoodAt(m.x, m.z), crowd = CROWD[h.k] || 1, share = h.k === 'cc' || h.k === 'campus' ? .66 : crowd > 7 ? .4 : crowd > 3 ? .2 : r.c <= 3 ? .07 : 0; if (!share) continue; const L = Town.K[h.k] || (crowd > 3 ? Town.K.other : Town.K.sub);
    for (let s = Math.ceil(s0 / 13) * 13 + 5; s < s1; s += 13) for (const sd of [-1, 1]) {
      const q = hash2(ri * 31 + s | 0, sd * 5 + 9); if (q > share || r.lifted(s)) continue; const [k, w, d, o, st] = Town.P[L[hash2(s | 0, ri + sd) * L.length | 0]], p = r.pos(s, sd * (r.w + o)), n = roadAt(p.x, p.z, 12, ri); if (n && n.d < n.r.w + 2.2 + (w > 1 ? w : 0) || noPark(p.x, p.z)) continue;
      const a = r.ang(s) + (sd > 0 ? Math.PI / 2 : -Math.PI / 2) + (st ? Math.PI : 0); let bad = 0; for (const u of w > .7 ? [-w, 0, w] : [0]) { const x = p.x + Math.cos(a) * u, z = p.z - Math.sin(a) * u, y = groundY(x, z); if (solidAt(x, z, Math.max(d, .45)) || isWater(x, z) || overCut(x, z, .6) || inTheWay(x, z, .3, 1.8) || Route.hit(x, z, .7) || w > 1 && Math.abs(y - groundY(p.x, p.z)) > .3) bad = 1; } if (bad) continue;
      M.add(k, p.x, groundY(p.x, p.z), p.z, 1, 1, 1, a, propCol); T.col2.push(addCol(p.x, p.z, w, d, a, 'prop'));
    }
  } return M.mesh(MAT.vc);
};
planTile = (o => { const f = (i, j) => { const T = o(i, j); Town.civic(T); return T; }; Object.defineProperty(f, 'raw', { get: () => o.raw, set: v => { o.raw = v; } }); return f; })(planTile);
layer0 = (o => T => { const G = o(T), m = Town.civicMesh(T); if (m) G.add(m); return G; })(layer0);
layer1 = (o => T => { const G = o(T); T.f1 = Town.fronts(T, 0); if (T.f1) G.add(T.f1); return G; })(layer1);
layer2 = (o => T => {
  const G = o(T), m = Town.fronts(T, 1); if (m) G.add(m); const Q = new Quads(); let n = 0; for (const L of T.lots) if (L.k === 'civic' && L.b === 'strip') { const c = Math.cos(L.ry), s = Math.sin(L.ry); for (let i = 0; i < 5; i++) { const u = (-12 + i * 6) * L.sc, v = 4.08 * L.sc; Q.add(L.px + c * u + s * v, L.y + L.up + .06 + 5 * L.sc, L.pz - s * u + c * v, L.ry, 4.9 * L.sc, 1.2 * L.sc, hash2(L.x + i * 7 | 0, L.z | 0) * 32 | 0); n++; } }
  if (n) G.add(Q.mesh()); return G;
})(layer2);
