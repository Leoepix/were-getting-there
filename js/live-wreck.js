/* live-wreck.js: explosions bring down buildings of the 1:1 city, as they do on the original map.
   A building's triangles are taken out of the meshes of its tile, its walls stop being solid and rubble takes its place. It is also left out of the
   tile's data, so it stays down when the tile loads again. "Repair the city" or a reload brings it back.
   What the game needs stays up and only chips: houses with a place of the game in them, public buildings, landmarks, tall towers. In a room everybody sees the same ones fall. */
'use strict';
const LiveWreck = {
  TALL: 45, WIDE: 2500, down: new Map(), hp: new Map(),
  keep: /^(civic|unknown)/, safe: new Map(),
  /* the building with this number in the tile around o */
  find(o) { for (const T of Rebuild.tiles.values()) if (T.colO.includes(o)) { const D = Survey.data.tiles[tkey(T.i, T.j)], b = D?.b?.find(b => b[3] === o.fid); return b && { T, D, b }; } return null; },
  /* its box along the longest wall */
  box(R) {
    let l = 0, a = 0, A = 0; R.forEach((p, i) => { const q = R[(i + 1) % R.length], w = Math.hypot(q[0] - p[0], q[1] - p[1]); A += p[0] * q[1] - q[0] * p[1]; if (w > l) { l = w; a = Math.atan2(p[1] - q[1], q[0] - p[0]); } });
    const c = Math.cos(a), s = Math.sin(a), u = R.map(p => p[0] * c - p[1] * s), v = R.map(p => p[0] * s + p[1] * c), mu = (Math.min(...u) + Math.max(...u)) / 2, mv = (Math.min(...v) + Math.max(...v)) / 2;
    return { x: mu * c + mv * s, z: -mu * s + mv * c, w: (Math.max(...u) - Math.min(...u)) / 2, d: (Math.max(...v) - Math.min(...v)) / 2, c, s, area: Math.abs(A) / 2, turn: Math.sign(A) };
  },
  inside(R, x, z) { let hit = false; for (let k = 0, m = R.length - 1; k < R.length; m = k++) { const [a, c] = R[k], [e, f] = R[m]; if ((c > z) !== (f > z) && x < (e - a) * (z - c) / (f - c) + a) hit = !hit; } return hit; },
  off(R, x, z) { let d = 1e9; for (let k = 0, m = R.length - 1; k < R.length; m = k++) { const [a, c] = R[m], [e, f] = R[k], dx = e - a, dz = f - c, t = clamp(((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz || 1)); d = Math.min(d, Math.hypot(a + dx * t - x, c + dz * t - z)); } return d; },
  /* may it fall? */
  may(b) {
    const [h, rings, , fid] = b; if (this.safe.has(fid)) return this.safe.get(fid); const R = rings[0], B = this.box(R), u = Survey.data.uses[fid] || [], r = Math.hypot(B.w, B.d) + 3;
    const near = q => q && Math.abs(q.x - B.x) < r && Math.abs(q.z - B.z) < r && (this.inside(R, q.x, q.z) || this.off(R, q.x, q.z) < 2.5);
    const ok = h <= this.TALL && B.area <= this.WIDE && !this.keep.test(u[0] || '') && !LIVE_SPOTS.host?.[fid] && !(typeof OuterLandmarks !== 'undefined' && OuterLandmarks.lift(fid)) && !PLACES.some(near) && !Object.values(INN).some(d => near(d.pos)); this.safe.set(fid, ok); return ok;
  },
  /* In a room damage adds up on the server, under the middle of the building (room-streets.js). Undefined: not here yet, true: just fell. */
  shared(x, z, amount) {
    for (const T of Rebuild.tiles.values()) { if (Math.abs((T.i + .5) * 128 - x) > 400 || Math.abs((T.j + .5) * 128 - z) > 400) continue; const D = Survey.data.tiles[tkey(T.i, T.j)]; for (const b of D?.b || []) { const p = b[1][0][0]; if (Math.abs(p[0] - x) > 80 || Math.abs(p[1] - z) > 80) continue; const B = this.box(b[1][0]); if (Math.abs(B.x - x) > .02 || Math.abs(B.z - z) > .02) continue; if (amount < this.full(b, B)) return false; this.fall(T, D, b, B); return true; } }
  },
  full: (b, B) => Math.min(5000, 130 + B.area * b[0] * .42),
  hurt(o, dmg, p) {
    const q = this.find(o); if (!q || !this.may(q.b)) return false; const { T, D, b } = q, B = this.box(b[1][0]);
    /* one blast touches several walls of the same house: only the hardest hit counts */
    const e = this.hp.get(o.fid) || { hp: this.full(b, B), t: -1, m: 0 }, same = e.t === U.time.value && e.x === p.x && e.z === p.z, m = same ? Math.max(e.m, dmg) : dmg, more = m - (same ? e.m : 0); e.hp -= more; Object.assign(e, { t: U.time.value, x: p.x, z: p.z, m }); this.hp.set(o.fid, e);
    if (RoomPlay.street()) { if (more > 0) RoomDistrict.record('home', B.x, B.z, more); return false; }
    if (e.hp > 0) return false; this.fall(T, D, b, B); return true;
  },
  fall(T, D, b, B) {
    const fid = b[3], k = tkey(T.i, T.j); D.b = D.b.filter(q => q !== b); D.lots9 = null; if (!this.down.has(k)) this.down.set(k, []); this.down.get(k).push(b); this.hp.delete(fid);
    for (const o of T.colO) if (o.fid === fid) { o.gone = 1; rmCol(o); } T.colO = T.colO.filter(o => o.fid !== fid);
    this.cut(T.group, b, B); Wreck.down({ x: B.x, z: B.z, w: B.w, d: B.d, c: B.c, s: B.s, tag: 'lot', k: [], L: { h: b[0], k: 'big' } }, { h: b[0], k: 'big' }, null);
  },
  /* Every triangle that belongs to the house: what is over its ground, and what sticks out of its street front. A neighbour's wall on the shared line faces the other way and stays. */
  cut(G, b, B) {
    const R = b[1][0], n = R.length, r = Math.hypot(B.w, B.d) + 2, base = Math.min(...R.map(p => Rebuild.surface(p[0], p[1]) ?? 1e9)), front = R.map((p, i) => Math.abs(b[2][i]) === 2), ed = R.map((p, i) => { const q = R[(i + 1) % n], w = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { x: p[0], z: p[1], w, ux: (q[0] - p[0]) / w, uz: (q[1] - p[1]) / w, nx: (q[1] - p[1]) / w * B.turn, nz: -(q[0] - p[0]) / w * B.turn }; });
    /* 2: well inside, 1: on the wall line, 0: outside; at the front the first 1.8 m count as the house */
    const at = (x, z) => { let on = 0; for (let i = 0; i < n; i++) { const e = ed[i], u = (x - e.x) * e.ux + (z - e.z) * e.uz, v = (x - e.x) * e.nx + (z - e.z) * e.nz; if (u < -.12 || u > e.w + .12) continue; if (Math.abs(v) < .13) on = 1; else if (front[i] && v > 0 && v < 1.8) return 2; } return on || (this.inside(R, x, z) ? 2 : this.off(R, x, z) < .13 ? 1 : 0); };
    G.updateMatrixWorld(true);
    G.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || m.name === 'Street' || m.name === 'I-676' || !m.geometry.attributes.position) return; const g = m.geometry, p = g.attributes.position, A = p.array, S = p.itemSize, I = g.index?.array, N = I ? I.length : p.count, e = m.matrixWorld.elements, ox = e[12] - 0, oy = e[13], oz = e[14]; if (p.isInterleavedBufferAttribute) return; let ch = false;
      for (let t = 0; t < N; t += 3) {
        const a = I ? I[t] : t, c = I ? I[t + 1] : t + 1, d = I ? I[t + 2] : t + 2, ax = A[a * S] + ox, az = A[a * S + 2] + oz; if (Math.abs(ax - B.x) > r || Math.abs(az - B.z) > r || a === c) continue;
        const bx = A[c * S] + ox, bz = A[c * S + 2] + oz, cx = A[d * S] + ox, cz = A[d * S + 2] + oz, ay = A[a * S + 1] + oy, by = A[c * S + 1] + oy, cy = A[d * S + 1] + oy; if (Math.max(ay, by, cy) < base + .3) continue;
        const va = at(ax, az), vb = va && at(bx, bz), vc = vb && at(cx, cz); if (!vc) continue; const mx = (ax + bx + cx) / 3, mz = (az + bz + cz) / 3;
        if (va + vb + vc === 3 && at(mx, mz) === 1) { const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), l = Math.hypot(nx, nz); let q = null, best = 1e9; for (const s of ed) { const u = (mx - s.x) * s.ux + (mz - s.z) * s.uz, v = Math.abs((mx - s.x) * s.nx + (mz - s.z) * s.nz); if (u > -.12 && u < s.w + .12 && v < best) { best = v; q = s; } } if (q && l > 1e-6 && (nx * q.nx + nz * q.nz) / l < -.5) continue; }
        else if (va + vb + vc < 6 && !at(mx, mz)) continue;
        if (I) I[t + 1] = I[t + 2] = a; else for (let q = 0; q < 3; q++) { A[c * S + q] = A[a * S + q]; A[d * S + q] = A[a * S + q]; } ch = true;
      }
      if (ch) (g.index || p).needsUpdate = true;
    });
  },
  /* what stands on the pavement by itself breaks too. Poles that carry signals, wires or a bus shelter only chip */
  LOOSE: new Set(['hydrant', 'bin', 'belly', 'bellyr', 'rack', 'mailbox', 'stop', 'bench', 'dock', 'kiosk', 'bike', 'box', 'alley', 'acorn', 'posttop', 'cobra', 'twin']), lost: [],
  fix() { for (const q of this.lost) q.gone = 0; if (this.lost.length) StreetDetails.refresh(); this.lost = []; for (const [k, L] of this.down) { const D = Survey.data.tiles[k], T = Rebuild.tiles.get(k); if (D) { D.b.push(...L); D.lots9 = null; } if (T) Rebuild.remake(T); } const n = this.down.size; this.down.clear(); this.hp.clear(); if (n) Rebuild.fill({ x: Game.P.x, y: Game.P.y, z: Game.P.z }); }
};
{
  const mine = o => typeof Live !== 'undefined' && Live.on && o.fid !== undefined && o.tag === 'tower' && !o.gone;
  const h = Wreck.hurt; Wreck.hurt = function (o, dmg, p, push) { if (typeof Live !== 'undefined' && Live.on && o.tag === 'prop' && !o.sand && !LiveWreck.LOOSE.has(o.item?.[0]) && StreetDetails.owns(o)) { FX8.emit(4, p, { k: 1, c: '#b5ada0', sp: 1.6, life: .9, s: .3, g: 1 }); return; } if (mine(o) && LiveWreck.hurt(o, dmg, p)) return; return h.call(this, o, dmg, p, push); };
  const t = Wreck.top; Wreck.top = function (o) { return o.fid !== undefined && o.y1 < 1e8 ? o.y1 - terr(o.x, o.z) : t.call(this, o); };
  const d = Wreck.down; Wreck.down = function (o, ...a) { d.call(this, o, ...a); if (o.item && !o.item.gone) { o.item.gone = 1; LiveWreck.lost.push(o.item); StreetDetails.refresh(); } };
  const f = RoomDistrict.repair; RoomDistrict.repair = function () { const r = f.call(this); if (LiveWreck.down.size || LiveWreck.lost.length || LiveWreck.hp.size) LiveWreck.fix(); return r; };
}
