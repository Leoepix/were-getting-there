/* highway.js — how an expressway is put together: a barrier that never breaks except where a road really joins, a median, lanes each way,
   retaining walls, piers, light masts, exit signs, and a proper end where the map stops. Ramps are the same thing with one lane. */
'use strict';
const HWC = { conc: '#b9b1a2', cap: '#cbc4b5', wall: '#9b9384', dark: '#837b6f', steel: '#a4a9ab', post: '#5d6265', pier: '#aaa294' }, HSTEP = 4;
/* half width of the paved part, out to the barrier */
const hwEdge = r => r.w + (r.ramp ? .35 : .6);
/* another road at the same level right here: a merge, a ramp or a junction, so nothing may stand in the way. Both heights are taken at this very point: where roads join, the edge of one can be well above its middle */
function hwMeets(r, s, o, pad = .3) {
  const p = r.pos(s, o, _hv), h = hwY(r, s, p), n = 1, ci = Math.floor(p.x / FC), cj = Math.floor(p.z / FC);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = FH.get((ci + i) * 8192 + cj + j); if (!c) continue; for (const S of c) { if (S[0] === r.i) continue; const q = ROADS[S[0]], ex = S[3] - S[1], ez = S[4] - S[2], l = ex * ex + ez * ez || 1; let t = ((p.x - S[1]) * ex + (p.z - S[2]) * ez) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(p.x - S[1] - ex * t, p.z - S[2] - ez * t); if (d > q.w + pad) continue; const s2 = S[5] + Math.sqrt(l) * t, y = hwY(q, s2, p); if (Math.abs(y - h) < 1.3) return q; } }
  return null;
}
const _hv = V3();
/* the railway in the middle of I-95 and beside I-676 takes the place of the median */
const hwTrack = (r, s) => { const p = r.pos(s, 0, _hv), t = nearTrack(p.x, p.z, 12); return !!t && t.d < 8 && Math.abs(t.y - r.hs(s)) < 3; };
/* is the way open at this edge? Only where there is a road beside it, not a drop */
const hwOpen = (r, s, sd) => !!hwMeets(r, s, sd * hwEdge(r)) && ![.9, 1.8].some(d => { const o = r.pos(s, sd * (hwEdge(r) + d)); return groundY(o.x, o.z, r.hs(s) + .5) < r.hs(s) - 1.6; });
/* what stands at the edge of the road at s: '' nothing, 'c' a concrete barrier, 'g' a steel guardrail */
function hwSide(r, s, sd) { const k = sd > 0 ? 'ER' : 'EL', C = r[k] || (r[k] = new Uint8Array(Math.ceil(r.len / HSTEP) + 2)), i = clamp(Math.round(s / HSTEP), 0, C.length - 1); if (!C[i]) { const u = Math.min(i * HSTEP, r.len); let v = 2; const p = r.pos(u, sd * hwEdge(r)); if (hwOpen(r, u, sd) || [-1.5, 0, 1.5].some(d => (r.pos(clamp(u + d, 0, r.len), sd * hwEdge(r), p), Bus8.way(p.x, p.z, r.hs(u), r.i)))) v = 1; else { let near = 0; for (const d of [-12, -6, 0, 6, 12]) { const q = clamp(u + d, 0, r.len), k = r.kd(q); if (k && (k !== 4 || Math.abs(r.rel(q)) > 1.5)) near = 1; } v = near || r.c && 1 ? 2 : 3; } C[i] = v; } return C[i]; }
function hwMedian(r, s) { if (r.ramp) return false; const C = r.EM || (r.EM = new Uint8Array(Math.ceil(r.len / HSTEP) + 2)), i = clamp(Math.round(s / HSTEP), 0, C.length - 1); if (!C[i]) { const u = Math.min(i * HSTEP, r.len); const p = r.pos(u, 0); C[i] = hwMeets(r, u, 0, 1) || hwTrack(r, u) || Bus8.way(p.x, p.z, r.hs(u), r.i) ? 1 : 2; } return C[i] === 2; }
const hwY = (r, s, p) => r.lifted(s) ? surfY(r, s, p.x, p.z) : terr(p.x, p.z);
/* barriers, walls, girders and piers for one stretch */
/* does any road at all, or a bus, pass under a deck at this point? The nearest road alone is not enough: beside a ramp the street can be second */
function underWay(r, p, h, pad) { let hit = Route.hit(p.x, p.z, pad); if (!hit) Knit.near(r.i, p.x, p.z, 14, (q, d, s) => { if (q !== r && !q.gone && d < q.w + pad && q.kd(s) !== 2 && q.hs(s) < h - 1.5) hit = true; }); return hit; }
function hwWorks(g, r, s0, s1) {
  const E = hwEdge(r), P = (s, o) => { const p = r.pos(s, o); return [p.x, hwY(r, s, p), p.z]; }, up = (p, y) => [p[0], p[1] + y, p[2]], mid = r.mid, Q = (a, b, c, d, col) => g.quad(a, b, c, d, col);
  for (let s = s0; s < s1 - .05; s += HSTEP) {
    const e = Math.min(s + HSTEP, s1, r.len), m = (s + e) / 2, k = r.kd(m), L = r.lifted(s) || r.lifted(e); if (e - s < .1) continue; const span = mid && m > mid[0] && m < mid[1];
    for (const sd of [-1, 1]) {
      const ka = hwSide(r, s, sd), kb = hwSide(r, e, sd), a = P(s, sd * E), b = P(e, sd * E), c = P(s, sd * (E + .3)), d = P(e, sd * (E + .3));
      /* the strip between the edge line and the barrier */
      Q(up(P(s, sd * (r.w - .02)), .05), up(P(e, sd * (r.w - .02)), .05), up(d, .05), up(c, .05), '#4a4a4c');
      if (ka !== 1 || kb !== 1) { const ha = ka === 1 ? .05 : ka === 3 ? 0 : .86, hb = kb === 1 ? .05 : kb === 3 ? 0 : .86;
        if (ka === 3 && kb === 3) { /* steel guardrail on posts */ for (const [y0, y1] of [[.42, .72]]) { Q(up(a, y1), up(b, y1), up(b, y0), up(a, y0), HWC.steel); Q(up(a, .57), up(b, .57), up(b, .55), up(a, .55), '#7f8486'); } const p = P(s, sd * (E + .14)); g.bx(p[0], p[1] - .2, p[2], .12, .92, .14, HWC.post, { ry: r.ang(s) }); }
        else { const A = ka === 3 ? .7 : ha, B = kb === 3 ? .7 : hb, a2 = P(s, sd * (E - .16)), b2 = P(e, sd * (E - .16)); Q(up(a, A), up(b, B), up(b, Math.min(B * .6, .3)), up(a, Math.min(A * .6, .3)), HWC.conc); Q(up(a, Math.min(A * .6, .3)), up(b, Math.min(B * .6, .3)), up(b2, 0), up(a2, 0), HWC.conc); Q(up(c, A), up(d, B), up(b, B), up(a, A), HWC.cap); Q(up(c, A), up(d, B), up(d, -.4), up(c, -.4), HWC.conc); } }
      if (!L) continue; const ga = terr(c[0], c[2]), gb = terr(d[0], d[2]), ra = a[1] - ga, rb = b[1] - gb;
      if (k === 1 || k === 2) { /* cutting: a wall up to the street, with a railing on top */
        const o = r.w + 1.4, A = P(s, sd * o), B = P(e, sd * o), open = ka === 1 || kb === 1 || inLane(r, A[0], A[2], a[1], .3) || inLane(r, B[0], B[2], b[1], .3) || Bus8.way(A[0], A[2], a[1], r.i) || Bus8.way(B[0], B[2], b[1], r.i), oa = overRoad(r, { x: A[0], z: A[2] }), ob = overRoad(r, { x: B[0], z: B[2] }), ta = k === 2 ? A[1] + 5.4 : Math.max(A[1], terr(A[0], A[2]) + (oa ? -.3 : .9)), tb = k === 2 ? B[1] + 5.4 : Math.max(B[1], terr(B[0], B[2]) + (ob ? -.3 : .9)); Q(up(c, .05), up(d, .05), [B[0], b[1] + .05, B[2]], [A[0], a[1] + .05, A[2]], '#5c584f');
        const rya = Fix.railAt(A[0], A[2], .5), ryb = Fix.railAt(B[0], B[2], .5), low = rya !== null && rya > a[1] || ryb !== null && ryb > b[1]; if (!open && low) { const t = Math.min(rya === null ? 1e9 : rya, ryb === null ? 1e9 : ryb) - 1.25; Q([A[0], Math.min(ta, t), A[2]], [B[0], Math.min(tb, t), B[2]], [B[0], b[1] - .4, B[2]], [A[0], a[1] - .4, A[2]], HWC.wall); } else if (!open) { Q([A[0], ta, A[2]], [B[0], tb, B[2]], [B[0], b[1] - .4, B[2]], [A[0], a[1] - .4, A[2]], HWC.wall); if (k === 1 && !oa && !ob) { const C2 = P(s, sd * (o + .35)), D = P(e, sd * (o + .35)); Q([A[0], ta, A[2]], [B[0], tb, B[2]], [D[0], tb, D[2]], [C2[0], ta, C2[2]], HWC.cap); Q([C2[0], ta, C2[2]], [D[0], tb, D[2]], [D[0], tb - 1.5, D[2]], [C2[0], ta - 1.5, C2[2]], HWC.conc); } }
      } else { /* bridge or bank: the edge beam, and a wall down to the land wherever the land is close enough */
        Q(up(c, .06), up(d, .06), up(d, -1.1), up(c, -1.1), HWC.conc); if ((k !== 3 || ra < 2.6 || rb < 2.6) && !roadUnder(r, { x: c[0], z: c[2] }, { x: d[0], z: d[2] }, a[1])) Q(up(c, -.3), up(d, -.3), [d[0], Math.min(gb, b[1]) - .6, d[2]], [c[0], Math.min(ga, a[1]) - .6, c[2]], HWC.wall);
      }
    }
    if (hwMedian(r, s) && hwMedian(r, e)) { const a = P(s, -.14), b = P(e, -.14), c = P(s, .14), d = P(e, .14), a2 = P(s, -.36), b2 = P(e, -.36), c2 = P(s, .36), d2 = P(e, .36); Q(up(a, .86), up(b, .86), up(b2, .03), up(a2, .03), HWC.conc); Q(up(c, .86), up(d, .86), up(d2, .03), up(c2, .03), HWC.conc); Q(up(a, .86), up(b, .86), up(d, .86), up(c, .86), HWC.cap); }
    if (!L) continue; const o = E + .3;
    if (k === 3 || k === 4) { Q(up(P(s, -o), -1.1), up(P(e, -o), -1.1), up(P(e, o), -1.1), up(P(s, o), -1.1), HWC.dark); if (k === 3 && !span) for (const u of r.ramp ? [0] : [-.5, 0, .5]) { const a = P(s, u * o - .3), b = P(e, u * o - .3), c = P(s, u * o + .3), d = P(e, u * o + .3); Q(up(a, -1.1), up(b, -1.1), up(b, -1.9), up(a, -1.9), HWC.dark); Q(up(c, -1.1), up(d, -1.1), up(d, -1.9), up(c, -1.9), HWC.dark); Q(up(a, -1.9), up(b, -1.9), up(d, -1.9), up(c, -1.9), HWC.dark); } }
    if (k === 2) { const w = r.w + 1.4; Q(up(P(s, -w), 5.4), up(P(e, -w), 5.4), up(P(e, w), 5.4), up(P(s, w), 5.4), '#6b665d'); if (Math.round(s / HSTEP) % 2 === 0) { const p = P(m, 0); g.box(p[0], p[1] + 5.3, p[2], r.w, .08, .4, '#ffe9b0', { glow: 3, ry: r.ang(m) }); } }
  }
  /* piers every 24 along a bridge: columns under a crossbeam, stepping aside for whatever runs below */
  for (let s = Math.ceil((s0 - .01) / 24) * 24; s < s1 - .01; s += 24) { if (r.kd(s) !== 3 || mid && s > mid[0] && s < mid[1]) continue; const h = r.hs(s) - 1.9, c0 = r.pos(s), wet = isWater(c0.x, c0.z), gy = wet ? waterY(c0.x, c0.z) - 1.5 : terr(c0.x, c0.z); if (h - gy < 2) continue; const an = r.ang(s); let any = 0; for (const u of r.ramp ? [0] : r.w > 7 ? [-.62, 0, .62] : [-.5, .5]) { const p = r.pos(s, u * E), q = roadAt(p.x, p.z, 14, r.i); if (q && q.d < q.r.w + 1.3 && q.r.hs(q.s) < h - 1.5 || underWay(r, p, h, 1)) continue; const t = nearTrack(p.x, p.z, 7); if (t && t.d < 4.4 && t.y < h || Fix.onRail(p.x, p.z, terr(p.x, p.z), h, null, .5)) continue; const y0 = (isWater(p.x, p.z) ? waterY(p.x, p.z) - 2 : terr(p.x, p.z)) - .8; if (y0 > h - .9) continue; g.add('cyl', p.x, (y0 + h - .7) / 2, p.z, .75, h - .7 - y0, .75, HWC.pier); any = 1; } if (any) { let low = 0; for (let u = -1; u <= 1; u += .25) { const p = r.pos(s, u * E); if (h - terr(p.x, p.z) < 4.6 && (underWay(r, p, h, .5) || Fix.railAt(p.x, p.z, .5) !== null)) low = 1; } g.box(c0.x, h - (low ? .02 : .45), c0.z, E * 2 + .2, low ? .1 : .9, 1.7, HWC.pier, { ry: an }); } }
  /* where the map stops */
  for (const e of [0, 1]) if ((e ? s1 >= r.len - .01 : s0 <= .01) && hwDead(r, e)) hwStop(g, r, e);
}
/* does this end lead nowhere? */
function hwDead(r, e) { if (r.lk && r.lk[e]) return 0; const k = e ? 'D1' : 'D0'; if (r[k] === undefined) { const u = e ? r.len : 0, p = r.pos(u), q = roadAt(p.x, p.z, 26, r.i); let y = 0; if (q && q.d < q.r.w + 4 && Math.abs(q.r.hs(q.s) - r.hs(u)) < 2) y = 1; for (const b of ROADS) if (b.bfb) for (const t of [0, b.len]) { const c = b.pos(t); if (Math.hypot(c.x - p.x, c.z - p.z) < 12) y = 1; } r[k] = y ? 0 : 1; } return r[k]; }
function hwStop(g, r, e) { const u = e ? r.len - 2 : 2, d = e ? -1 : 1, an = r.ang(u), E = hwEdge(r), at = (s, o) => { const p = r.pos(clamp(s, 0, r.len), o); return [p.x, hwY(r, clamp(s, 0, r.len), p), p.z]; }; for (let o = -E + .8; o < E; o += 1.62) { const p = at(u, o); g.bx(p[0], p[1], p[2], 1.5, .9, .5, Math.round(o) % 2 ? '#e8662a' : '#f1efe8', { ry: an }); } for (const [k, o] of [[10, -E * .55], [10, E * .55], [16, -E * .2], [16, E * .2], [22, 0]]) { const p = at(u + d * k, o); g.cyl(p[0], p[1], p[2], .3, 1, '#f26a1b', { glow: .1 }); g.cyl(p[0], p[1] + .55, p[2], .31, .18, '#f6f4ee'); } const p = at(u + d * 1.2, 0), f = an + (e ? Math.PI : 0); g.box(p[0], p[1] + 2.5, p[2], 7, 1.7, .16, '#f08a24', { ry: an }); for (const s of [-1, 1]) { const q = at(u + d * 1.2, s * 3); g.bx(q[0], q[1], q[2], .16, 3.3, .16, '#54585b', { ry: an }); } for (let i = 0; i < 5; i++) { const q = at(u + d * 1.4, (i - 2) * 1.2); g.box(q[0], q[1] + 2.5, q[2], .7, .7, .1, '#ffe07a', { ry: an, glow: 1.6, rz: .785 }); } }
/* paint: yellow on the inside, white on the outside, dashes between three lanes each way */
function hwMarks(m, r, s0, s1) {
  const clr = (s, o) => { const q = hwMeets(r, s, o, -.1); return !q || r.ramp ? !q : q.ramp || q.c > 0 && q.i > r.i && Math.abs(o) < r.w - 1.2 || q.c === 0 && q.len < r.len; }, W = '#e4e1d6', Y = '#dcae2c';
  if (r.ramp) { for (let s = s0; s < s1; s += 4) { const e = Math.min(s + 4, s1); for (const sd of [-1, 1]) { const o = sd * (r.w - .35); if (clr(s, o) && clr(e, o)) roadStrip(m, r, s, e, o - .07, o + .07, .065, sd * r.ow > 0 ? W : Y); } if (r.car && Math.round(s / 4) % 3 === 0 && clr(s, .2)) roadStrip(m, r, s, e, .14, .26, .065, W); } return; }
  for (let s = s0; s < s1; s += 4) { const e = Math.min(s + 4, s1); for (const sd of [-1, 1]) for (const [o, c] of [[.72, Y], [7.8, W]]) if (clr(s, sd * o) && clr(e, sd * o)) roadStrip(m, r, s, e, sd * o - .07, sd * o + .07, .065, c); }
  for (let s = Math.ceil(s0 / 10) * 10; s < s1; s += 10) for (const sd of [-1, 1]) for (const o of [3.1, 5.45]) if (clr(s, sd * o)) roadStrip(m, r, s, Math.min(s + 4, r.len), sd * o - .06, sd * o + .06, .065, W);
}
/* light masts down the median, and a sign bridge before every exit */
function hwFurn(G, g, r, s0, s1) {
  if (r.ramp) return; const at = (s, o) => { const p = r.pos(s, o); return [p.x, hwY(r, s, p), p.z]; };
  for (let s = Math.ceil(s0 / 48) * 48; s < s1; s += 48) { if (!hwMedian(r, s) || s < 6 || s > r.len - 6 || r.kd(s) === 2 || r.mid && s > r.mid[0] && s < r.mid[1]) continue; const p = at(s, 0); { const q = hwOver(r, s, 11) || Fix.railAt(p[0], p[2], 2.6) !== null; if (q) continue; } const an = r.ang(s); g.bx(p[0], p[1] + .6, p[2], .2, 9.2, .2, '#8b9092'); for (const sd of [-1, 1]) { const a = at(s, sd * 1.5), b = at(s, sd * 2.7); g.rod(V3(p[0], p[1] + 9.6, p[2]), V3(b[0], p[1] + 10.1, b[2]), .06, '#8b9092'); g.box(b[0], p[1] + 10.06, b[2], 1.1, .12, .42, '#ffe2b0', { ry: an, glow: -6 }); } }
  for (const X of r.exits || []) { const s = X.s - X.d * 46; if (s < s0 || s >= s1 || s < 4 || s > r.len - 4 || r.kd(s) === 2 || hwOver(r, s, 9)) continue; const an = r.ang(s), sd = X.d, y = at(s, 0)[1]; for (const o of [sd * .1, sd * (hwEdge(r) + .5)]) { const p = at(s, o); g.bx(p[0], p[1] - .3, p[2], .3, 7.2, .3, '#8f9497'); } const a = at(s, sd * .1), b = at(s, sd * (hwEdge(r) + .5)); for (const h of [6, 6.9]) g.rod(V3(a[0], y + h, a[2]), V3(b[0], y + h, b[2]), .09, '#8f9497'); const c = at(s - sd * .3, sd * 5.4), t = panel(signTex('EXIT  ' + X.n, { bg: '#0b6b3a', center: true, w: 512, h: 150 }), 6.2, 1.8, .5); t.position.set(c[0], y + 6.4, c[2]); t.rotation.y = an + (sd > 0 ? Math.PI : 0); G.add(t); }
}
/* is there a bridge or a track close above? */
function hwOver(r, s, h) { const p = r.pos(s), y = r.hs(s), t = nearTrack(p.x, p.z, 14); if (t && t.d < 9 && t.y > y + 2 && t.y < y + h + 6) return true; for (const d of [-7, 0, 7]) for (const o of [-6, 0, 6]) { const q = r.pos(clamp(s + d, 0, r.len), o, _hv), D = DECK.get(Math.floor(q.x / 32) * 8192 + Math.floor(q.z / 32)); if (D) for (const S of D) { if (S[0] === r) continue; const e = roadAt(q.x, q.z, 14, r.i); if (e && e.d < e.r.w + 3 && e.r.hs(e.s) > y + 3) return true; } if (r.kd(s) === 1) { const e = roadAt(q.x, q.z, 14, r.i); if (e && !e.r.ramp && e.d < e.r.w + 3 && e.r.hs(e.s) > y + 3) return true; } } return false; }
/* solid barriers, low enough to climb over on foot */
function hwRails(T) {
  for (const [ri, s0, s1] of T.run) {
    const r = ROADS[ri]; if (r.c || r.bfb) continue; const E = hwEdge(r) + .15, at = (s, o) => { const p = r.pos(s, o); return [p.x, hwY(r, s, p), p.z]; };
    /* solid wherever it is drawn (hwWorks), looked at every unit and laid along the same straight pieces, or the end of one would stick out into the lane where a ramp bends. The last piece slopes down to the ground, and ends for good where the other road begins */
    for (const o of [-E, E, 0]) {
      const sd = Math.sign(o); let L = null; const put = () => { if (!L) return; const [A, B, m] = L, c = addCol((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, o ? .2 : .32, Math.hypot(B[0] - A[0], B[2] - A[2]) / 2 + .15, Math.atan2(B[0] - A[0], B[2] - A[2]), 'rail'); c.y0 = Math.min(A[1], B[1]) - .8; c.y1 = Math.max(A[1], B[1]) + (r.lifted(m) && r.rel(m) > 3 ? 1.6 : .62); T.colO.push(c); L = null; };
      for (let s = s0; s < s1 - .1; s += HSTEP) {
        const e = Math.min(s + HSTEP, s1, r.len), n = Math.max(1, Math.round(e - s)); if (e - s < .2) continue; const A = at(s, o), B = at(e, o), mix = t => A.map((v, i) => lerp(v, B[i], t)), a = Math.atan2(B[0] - A[0], B[2] - A[2]);
        for (let i = 0; i < n; i++) { const u = lerp(s, e, (i + .5) / n), on = o ? hwSide(r, u, sd) !== 1 && !((hwSide(r, u - 2, sd) === 1 || hwSide(r, u + 2, sd) === 1) && hwOpen(r, u, sd)) : hwMedian(r, s) && hwMedian(r, e); if (!on) { put(); continue; } if (L && (Math.abs(angDiff(L[3], a)) > .03 || s + HSTEP - L[4] > HSTEP * 2)) put(); if (L) { L[1] = mix((i + 1) / n); L[2] = u; } else L = [mix(i / n), mix((i + 1) / n), u, a, s]; }
      } put();
    }
    for (const e of [0, 1]) if ((e ? s1 >= r.len - .01 : s0 <= .01) && hwDead(r, e)) { const u = e ? r.len - 2 : 2, p = r.pos(u), h = hwY(r, u, p), c = addCol(p.x, p.z, E, .3, r.ang(u), 'rail'); c.y0 = h - 2; c.y1 = h + 3; T.colO.push(c); } } }
/* where each car runs, measured from the middle of the road, on its own right-hand side. n picks a lane */
function laneOf(r, n = 0) { if (r.kind) return oneWay(r) ? 0 : Math.max(0, Math.min(1.14,r.w-1.05)); if (r.car) return n % 2 ? 1.75 : -1.35; if (r.ramp) return 0; if (r.c === 0) return 1.95 + (n % 3) * 2.35; if (r.w < 4) return -.95; const mx = r.w - 3.3, k = Math.floor((mx - 1.3) / 2.2); return k > 0 ? Math.min(mx, 1.5 + (n % (k + 1)) * 2.3) : Math.min(2, mx); }
/* small streets and ramps run one way */
const oneWay = r => r.kind ? (r.dir==='FT'||r.dir==='yes'||r.dir==='1'?1:r.dir==='TF'||r.dir==='-1'?-1:0) : r.ow1 ? r.ow1 : r.ramp ? r.ow : r.c && r.w < 4 ? (r.i % 2 ? 1 : -1) : 0;
/* exits, from the ramps */
function initExits() { for (const r of ROADS) if (r.ramp) { const h = ROADS[r.h]; if (!h) continue; const e = r.ow > 0 ? 0 : r.len, p = r.pos(e), s = nearS(h, p), c = h.pos(s), a = Math.cos(h.ang(s) - r.ang(e)) * r.ow; if (r.ow > 0) (h.exits = h.exits || []).push({ s, d: a > 0 ? 1 : -1, r, n: String(r.to || '').replace(/ (Street|Avenue|Road|Pike|Boulevard|Drive|Lane|Expressway|Turnpike)$/, m => ({ Street: ' St', Avenue: ' Ave', Road: ' Rd', Pike: ' Pike', Boulevard: ' Blvd', Drive: ' Dr', Lane: ' Ln', Expressway: ' Expwy', Turnpike: ' Tpk' })[m.trim()]).toUpperCase() }); } }
