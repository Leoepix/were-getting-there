/* live-lots.js: the 1:1 city's buildings as the lots the older files ask for: where the street front is, how wide, which way it faces.
   House parties and warehouse raves (party-events.js) and people going into shops (street-service.js) use it. Nothing is drawn here. */
'use strict';
const LiveLots = {
  HOUSE: /^house\/(?!shed)|^apartment\/(row|twin|house)/, WORKS: /^industrial\/(warehouse|storage|factory|loft)/, SHOP: /^(mixed\/store|shop\/(store|food|strip|bank|bigbox))/,
  tile(i, j) {
    const D = Survey.data?.tiles[tkey(i, j)]; if (!D) return null; if (D.lots9) return D.lots9; const lots = [], T = { near: 1, g0: 1, i, j, lots };
    for (const [h, rings, sides, fid] of D.b || []) {
      const u = Survey.data.uses[fid] || [], k = u[0] + '/' + (u[2] || ''), house = this.HOUSE.test(k), works = !house && this.WORKS.test(k), shop = !house && !works && this.SHOP.test(k); if (!house && !works && !shop) continue;
      const R = rings[0], n = R.length; let area = 0, best = -1, w = 0; for (let a = 0; a < n; a++) { const p = R[a], q = R[(a + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); area += p[0] * q[1] - q[0] * p[1]; if (Math.abs(sides[a]) === 2 && l > w) { w = l; best = a; } }
      if (best < 0 || w < 3) continue; const p = R[best], q = R[(best + 1) % n], s = area > 0 ? 1 : -1, nx = (q[1] - p[1]) / w * s, nz = -(q[0] - p[0]) / w * s, d = Math.min(8, Math.abs(area) / 2 / w), x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2;
      lots.push({ x: x - nx * d / 2, z: z - nz * d / 2, ry: Math.atan2(nx, nz), w, d, h, fid, k: house ? 'house' : works ? 'big' : 'row', st: works ? 2 : shop ? 1 : 0, shop: shop ? 1 : -1 });
    }
    return D.lots9 = T;
  },
  /* the tiles that are built around here. Heights and streets are asked for once somebody is near */
  near(P, r) {
    const o = [], a = Math.floor((P.x - r) / 128), b = Math.floor((P.x + r) / 128), c = Math.floor((P.z - r) / 128), d = Math.floor((P.z + r) / 128);
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const T = Rebuild.tiles.has(tkey(i, j)) && this.tile(i, j); if (!T) continue; o.push(T); if (T.seat) continue; T.seat = 1; for (const L of T.lots) { const u = Math.sin(L.ry), v = Math.cos(L.ry), x = L.x + u * (L.d / 2 + 1), z = L.z + v * (L.d / 2 + 1); L.y = groundY(x, z); const q = roadAt(x, z, 40) || LocalRouting.nearest(x, z, 40, true); if (q) { L.road = q.r; L.s = q.s; } } }
    return o;
  }
};
