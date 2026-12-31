/* bus8.js (version 8): every SEPTA bus and trackless trolley route, laid on the game's own streets.
   routes8.js holds each route as a chain of [road, from, to] pieces found by raw/gen8/routes8.py from SEPTA's schedule feed. Built after the roads are finished, so the pieces always fit.
   Many routes share a corner in real life, so stops share poles: the first route at a corner owns the pole (`twin` on the rest, `co` lists everyone who calls there). */
'use strict';
const BUS8 = typeof ROUTES8 === 'undefined' ? {} : ROUTES8;
const Bus8 = {
  narrow: [["123", -4027.5, -3800, 24, 1.15]], // route, place, how far round it, lane offset: onto the Mid-County Expressway
  poles: new Map(), n: 0,
  build() {
    const base = { shell: '#f1f2f2', wall: '#eceeed', seat: '#2f5fa8', floor: '#474b52', trim: '#c3c9cc' };
    this.detours();
    for (const id in BUS8) {
      const b = BUS8[id], k = b.k; LMETA[id] = { name: b.n, lab: b.l, kind: k, color: b.c || (k === 'tless' ? '#2e7d6b' : '#5b6470'), ink: '#fff', vmax: b.f ? 18 : 14, cars: 1, ends: b.e, car: { ...base, stripe: k === 'tless' ? '#2e7d6b' : '#c8202f' }, real: b.a, note: b.o };
      const l = this.line(id, b); if (!l) continue; LN[id] = l; LIST.push(id); for (const s of l.st) { s.g = STOPS.length; STOPS.push(s); } this.n++;
    }
    for (const id in LN) if (LN[id].kind === 'tram') this.tram(LN[id]); { const T = ['T1', 'T2', 'T3', 'T4', 'T5'].map(i => LN[i]).filter(Boolean); T.forEach((l, a) => { for (let i = 0; i < l.n; i++) if (l.dup[i] && !(l.mate && l.mate[i])) for (const m of T.slice(0, a)) { const j = Fix.on(m, l.X[i], l.Z[i], 2.2); if (j >= 0 && m.K[j] === l.K[i]) { if (Math.abs(m.Y[j] - l.Y[i]) < 4) l.Y[i] = m.Y[j]; break; } } }); } this.chester(); Sub.follow(); /* rails in a street are never under its paving */ for (const id in LN) { const l = LN[id]; if (l.kind === 'tram') for (let i = 0; i < l.n; i++) { const r = l.K[i] === 9 && ROADS[l.RR[i]]; if (!r || r.gone) continue; const y = r.hs(l.RT[i]) + .03; if (l.Y[i] < y && y - l.Y[i] < 1.2) l.Y[i] = y; } } this.share(); linkStops();
  },
  // The schedule has short access links between streets. Fill only missing
  // pavement. A scheduled link over a depression needs its own deck.
  accessRoads(index) {
    const seen=new Set();
    for (const id in BUS8) {
      const l=LN[id];
      if(!l?.laneX) continue;
      let start=-1;
      for(let i=0;i<=l.n;i++){
        let missing=false;
        if (i<l.n) {
          const x=l.X[i], z=l.Z[i], r=ROADS[l.RR[i]];
          const q=r && r.pos(l.RT[i]);
          if(!r || r.gone || Math.hypot(x-q.x,z-q.z)>r.w-1.9){
            const near=roadAt(x,z,12);
            const surface=!isWater(x,z) && !overCut(x,z,.4) && Math.abs(l.Y[i]-terr(x,z))<1.15;
            missing=(!near || near.d>near.r.w-1.8) && (surface || (!r && l.Y[i]>=terr(x,z)-.2));
          }
        }
        if(missing){ if(start<0) start=i; continue; }
        if(start<0) continue;
        const pts=[], first=Math.max(0,start-1);
        for(let j=Math.max(0,start-1);j<=Math.min(l.n-1,i);j++) pts.push([l.X[j],l.Z[j]]);
        start=-1;
        const key=pts.map(([x,z])=>Math.round(x)+','+Math.round(z)).join('/');
        if(seen.has(key)) continue;
        seen.add(key);
        const link=new Road('',5,pts);
        if(link.len<3) continue;
        link.xt=1; link.busLink=true;
        if(pts.some(([x,z],j)=>isWater(x,z)||l.Y[first+j]-terr(x,z)>.6)){
          const n=Math.ceil(link.len/RS)+1;
          link.K=new Uint8Array(n).fill(3);
          link.Y=Float32Array.from(link.K,(_,j)=>l.y((first+(pts.length-1)*Math.min(1,j*RS/link.len))*DS)-.06);
        }
        ROADS.push(link);
      }
    }
    if(seen.size){ FH.clear(); TR.clear(); index(); }
  },
  /* some routes in the timetable data jump between roads that do not meet: here they take the streets that do. Stops further on move with the route */
  detour(id, at, cut, pieces) {
    const b = BUS8[id]; if (!b) return; const len = L => L.reduce((a, e) => a + (e[0] < 0 ? b.x[e[1]].reduce((c, p, i, P) => i ? c + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0) : Math.abs(e[2] - e[1])), 0);
    const s0 = len(b.r.slice(0, at)), a = len(b.r.slice(at, at + cut)), c = len(pieces); b.r.splice(at, cut, ...pieces); for (const s of b.st) if (s[1] > s0 + a) s[1] += c - a; else if (s[1] > s0) s[1] = s0 + Math.min(s[1] - s0, c);
  },
  detours() {
    /* 124 and 125: from JFK Boulevard down 30th Street to the real ramp at Walnut Street. The expressway passes under JFK in a cut, with no way down */
    for (const [id, i] of [['124', 3], ['125', 4]]) { const e = BUS8[id] && BUS8[id].r; if (e && e[i][0] === 266 && e[i + 1][0] === 1) this.detour(id, i, 2, [[266, e[i][1], 467], [4343, 37.5, 0], [4325, 103.5, 0], [113, 1031, 1055.5], [4421, 69.5, 0], [1, 3416, e[i + 1][2]]]); }
    /* 38: 20th Street stops on both sides of the railway ramp out of Suburban Station; 19th Street passes over the tunnel */
    { const e = BUS8['38'] && BUS8['38'].r, i = e ? e.findIndex((p, k) => p[0] === 1490 && e[k + 1][0] === 481) : -1; if (i > 0 && e[i + 2][0] === 318) this.detour('38', i, 3, [[1490, e[i][1], 7.5], [1312, 122, 77.5], [1531, 54, 122.5], [318, 162.5, e[i + 2][2]]]); }
  },
  /* T3's stops on Chester Avenue lay on top of each other and out of order: each goes back to its own cross street */
  chester() {
    const l = LN.T3; if (!l) return; for (const st of l.st) {
      const m = /^Chester Av & (\d+\w\w) St$/.exec(st.name); if (!m) continue; const re = new RegExp('^South ' + m[1] + ' Street'); let b = -1, bd = 14;
      for (let i = 300; i < l.n; i++) { if (l.K[i] !== 9) continue; Knit.near(-1, l.X[i], l.Z[i], 14, (r, d) => { if (!r.gone && re.test(r.n || '') && d < bd) { bd = d; b = i; } }); }
      if (b >= 0) { st.s = clamp(b * DS - 5, 5, l.len - 5); l.pos(st.s, 0, _tr); st.x = _tr.x; st.z = _tr.z; }
    }
    l.st.sort((a, b) => a.s - b.s).forEach((s, i) => { s.i = i; });
  },
  /* one route: walk its pieces two units at a time */
  line(id, b) {
    const PX = [], PZ = [], R = [], S = [], cut = [], q = V3(), put = (x, z, r, s) => { const n = PX.length; if (n && Math.hypot(PX[n - 1] - x, PZ[n - 1] - z) < .05) return; PX.push(x); PZ.push(z); R.push(r); S.push(s); };
    for (const e of b.r) { cut.push(PX.length); if (e[0] < 0) { for (const [x, z] of b.x[e[1]]) put(x, z, -1, 0); continue; } const r = ROADS[e[0]]; if (!r) return null; const L = e[2] - e[1], n = Math.max(1, Math.round(Math.abs(L) / DS)); for (let i = 0; i <= n; i++) { const s = clamp(e[1] + L * i / n, 0, r.len); r.pos(s, 0, q); put(q.x, q.z, e[0], s); } }
    if (PX.length < 8) return null;
    const C = [0]; for (let i = 1; i < PX.length; i++) C.push(C[i - 1] + Math.hypot(PX[i] - PX[i - 1], PZ[i] - PZ[i - 1]));
    const l = Object.create(Line.prototype), len = C[C.length - 1], n = Math.floor(len / DS) + 1; Object.assign(l, LMETA[id]); Object.assign(l, { id, street: true, rails: false, n, len: (n - 1) * DS, X: new Float32Array(n), Z: new Float32Array(n), Y: new Float32Array(n).fill(NaN), K: new Uint8Array(n).fill(9), dup: new Uint8Array(n), RR: new Int32Array(n).fill(-1), RT: new Float32Array(n), O: new Float32Array(n), st: [] });
    const near = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++) { const d = i * DS; while (j < C.length - 2 && C[j + 1] < d) j++; const f = clamp((d - C[j]) / (C[j + 1] - C[j] || 1)), u = f < .5 ? j : j + 1; l.X[i] = lerp(PX[j], PX[j + 1], f); l.Z[i] = lerp(PZ[j], PZ[j + 1], f); l.RR[i] = R[u]; l.RT[i] = R[j] === R[j + 1] ? lerp(S[j], S[j + 1], f) : S[u]; const r = ROADS[l.RR[i]]; l.O[i] = !r ? 1.3 : r.c === 0 && !r.ramp ? 4.3 : r.ramp ? .6 : Math.min(1.95, Math.max(1.3, r.w - 1.75)); }
    for (const c of cut) { const i = Math.round(C[Math.min(c, C.length - 1)] / DS); for (let k = -7; k <= 7; k++) if (i + k > 0 && i + k < n - 1) near[i + k] = 1; }
    /* round the corners */ for (let q = 0; q < 3; q++) { const X = l.X.slice(), Z = l.Z.slice(); for (let i = 1; i < n - 1; i++) if (near[i]) { let x = 0, z = 0, c = 0; for (let k = -3; k <= 3; k++) { const j = clamp(i + k, 0, n - 1); x += X[j]; z += Z[j]; c++; } l.X[i] = x / c; l.Z[i] = z / c; } } { const O = l.O.slice(); for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let k = -5; k <= 5; k++) if (O[i + k] !== undefined) { a += O[i + k]; c++; } l.O[i] = a / c; } }
    // Where a route crosses from one road to another at a slant, both lanes draw in towards its middle.
    for (const [id, x, z, reach, most] of Bus8.narrow) if (l.id === id) for (let i = 0; i < n; i++) {
      const d = Math.hypot(l.X[i] - x, l.Z[i] - z);
      if (d < reach) l.O[i] = Math.min(l.O[i], lerp(most, 2, smooth(reach * .5, reach, d)));
    }
    // Continuous lane normals prevent the body stepping sideways at each
    // two-unit sample. Keep the schedule distances and speed profile intact.
    l.laneX=new Float32Array(n); l.laneZ=new Float32Array(n);
    for (let i=0;i<n;i++) {
      const a=Math.max(0,i-2), b=Math.min(n-1,i+2);
      const x=l.X[b]-l.X[a], z=l.Z[b]-l.Z[a], size=Math.hypot(x,z)||1;
      l.laneX[i]=-z/size; l.laneZ[i]=x/size;
    }
    for (const [nm, s] of b.st) { const st = { name: nm, raw: nm, s: clamp(s, 5, l.len - 5), i: l.st.length, line: l, closed: false, kd: 9, under: false, curb: true }; l.pos(st.s, 0, q); st.x = q.x; st.z = q.z; l.st.push(st); }
    l.fillY(); this.hops(l); this.climb(l, near); /* no bus drops off a ledge where two roads do not quite meet */ { const Y = l.Y, g = DS * .15; for (let i = 1; i < n; i++) Y[i] = Math.max(Y[i], Y[i - 1] - g); for (let i = n - 2; i >= 0; i--) Y[i] = Math.max(Y[i], Y[i + 1] - g); } return l.st.length > 1 ? l : null;
  },
  /* trolleys on their own ground beside a street ride over any roadway or pavement they touch, instead of ploughing through its edge */
  tram(l) { const Y = l.Y, n = l.n, p = V3(), H = new Float32Array(n), g = DS * .09; let any = 0; for (let i = 0; i < n; i++) { if (l.K[i] !== 9 && l.K[i] !== 3 && l.K[i] !== 4 && l.K[i] !== 0) continue; let m = 0; for (const o of [-l.off(i * DS) - 1, 0, l.off(i * DS) + 1]) { l.pos(i * DS, o, p); Knit.near(-1, p.x, p.z, 10, (r, d, s) => { if (r.gone || !r.c || r.i === l.RR[i] || d > r.w + SW + .4 || r.kd(s) === 2) return; const u = r.hs(s) + (d < r.w ? .06 : .16) - Y[i]; if (u > .05 && u < 1.7 && u > m) m = u; }); } if (m) { H[i] = Y[i] + m; any++; } }
    if (!any) return; const Q = Y.slice(), G = (i, k) => Math.max(g, Y[k] - Y[i] + (l.K[i] === 1 ? .05 : .01)); /* the raised part eases back no steeper than the track already was, and never into a tunnel */ for (let i = 0; i < n; i++) if (H[i]) Q[i] = H[i]; for (let i = 1; i < n; i++) if (l.K[i] !== 2 && Q[i - 1] > Y[i - 1] + .01 && Q[i] < Q[i - 1] - G(i, i - 1)) Q[i] = Q[i - 1] - G(i, i - 1); for (let i = n - 2; i >= 0; i--) if (l.K[i] !== 2 && Q[i + 1] > Y[i + 1] + .01 && Q[i] < Q[i + 1] - G(i, i + 1)) Q[i] = Q[i + 1] - G(i, i + 1); l.Y = Q; },
  /* across a gap with no street of its own the bus keeps to the heights at either end, not to whatever expressway happens to pass overhead */
  hops(l) { const Y = l.Y, p = V3(); for (let i = 0; i < l.n; i++) if (l.RR[i] < 0) { let e = i; while (e < l.n - 1 && l.RR[e + 1] < 0) e++; const a = i ? Y[i - 1] : NaN, b = e < l.n - 1 ? Y[e + 1] : NaN, y0 = a === a ? a : b, y1 = b === b ? b : a; if (y0 === y0) for (let k = i; k <= e; k++) { const y = lerp(y0, y1, (k - i + 1) / (e - i + 2)); l.pos(k * DS, 0, p); let v = Math.max(terr(p.x, p.z) + .06, -99), bd = Math.abs(v - y); Knit.near(-1, p.x, p.z, 12, (r, d, s) => { if (r.gone || d > r.w + 2) return; const h = r.hs(s) + .06; if (Math.abs(h - y) < bd) { bd = Math.abs(h - y); v = h; } }); Y[k] = bd < 2 ? v : Math.max(y,terr(p.x,p.z)+.06); } i = e; } },
  /* where a route goes from one road up onto another, the bus rides on whichever surface is higher, not up through it */
  climb(l, near) {
    const Y = l.Y, n = l.n, p = V3(), H = new Float32Array(n), g = DS * .13; let any = 0; for (let i = 0; i < n; i++) { if (!near[i] && !near[i - 6] && !near[i + 6] && l.RR[i] >= 0) continue; let m = 0; for (const o of [-l.O[i] - .6, 0, l.O[i] + .6]) { l.pos(i * DS, o, p); Knit.near(-1, p.x, p.z, 9, (r, d, s) => { if (r.gone || r.i === l.RR[i] || d > r.w + .9 || r.kd(s) === 2) return; const u = r.hs(s) + .06 - Y[i]; if (u > .12 && u < 1.5 && u > m) m = u; }); } if (m) { H[i] = Y[i] + m; any++; } }
    if (!any) return; this.up = (this.up || 0) + any; const Q = Y.slice(); for (let i = 0; i < n; i++) if (H[i]) Q[i] = H[i]; for (let i = 1; i < n; i++) if (Q[i] < Q[i - 1] - g && Q[i - 1] > Y[i - 1] + .01) Q[i] = Q[i - 1] - g; for (let i = n - 2; i >= 0; i--) if (Q[i] < Q[i + 1] - g && Q[i + 1] > Y[i + 1] + .01) Q[i] = Q[i + 1] - g; for (let i = 0; i < n; i++) Y[i] = Q[i]; },
  /* is this spot where a bus drives? Kerb walls and railings leave a gap there, since a real route always has a real way through */
  /* round a tight bend the long body swings outside its lane: the line it really sweeps, both ways, every 1.75 m of its length */
  swing(l, put) {
    const { X, Z, n } = l, a = V3(), b = V3();
    for (let i = 1; i < n - 1; i++) {
      const p = Math.max(0, i - 5), q = Math.min(n - 1, i + 5), ux = X[i] - X[p], uz = Z[i] - Z[p], vx = X[q] - X[i], vz = Z[q] - Z[i];
      if (Math.abs(ux * vz - uz * vx) < .17 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) continue;
      const s = i * DS; for (const d of [-1, 1]) { const f = clamp(s + d * 4, 0, l.len), g = clamp(s - d * 4, 0, l.len); l.pos(f, d * l.off(f), a); l.pos(g, d * l.off(g), b); for (let t = -5.25; t < 5.3; t += 1.75) put(b.x + (a.x - b.x) * (t / 8 + .5), b.z + (a.z - b.z) * (t / 8 + .5), l.Y[i]); }
    }
  },
  way(x, z, y, own = -2, tol = 2.1) {
    if (!this.n) return false; if (!this.G) { const G = this.G = new Map(); for (const id in BUS8) { const l = LN[id]; if (l && l.X) for (let i = 0; i < l.n; i++) { /* on a bend from one road into the next the bus cuts its own road's corner too */ const own = ROADS[l.RR[i]], o = own && own.pos(l.RT[i], 0, this.v || (this.v = V3())), at = o && Math.hypot(o.x - l.X[i], o.z - l.Z[i]) > .45 ? -1 : l.RR[i], k = Math.floor(l.X[i] / 8) * 8192 + Math.floor(l.Z[i] / 8); let c = G.get(k); if (!c) G.set(k, c = []); if (!c.some(q => Math.abs(q[0] - l.X[i]) + Math.abs(q[1] - l.Z[i]) < .6 && q[4] === at)) c.push([l.X[i], l.Z[i], l.Y[i], (l.O[i] + 1.95) ** 2, at]); } if (l && l.X) this.swing(l, (x, z, y) => { const k = Math.floor(x / 8) * 8192 + Math.floor(z / 8); let c = G.get(k); if (!c) G.set(k, c = []); if (!c.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - z) < .6 && q[4] === -1 && q[3] > 3)) c.push([x, z, y, 3.06, -1]); }); } }
    const a = Math.floor(x / 8), b = Math.floor(z / 8); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = this.G.get((a + i) * 8192 + b + j); if (c) for (const q of c) { const u = q[0] - x, v = q[1] - z; if (q[4] !== own && u * u + v * v < q[3] && Math.abs(q[2] - y) < tol) return true; } } return false;
  },
  /* one pole per corner */
  share() { const G = this.poles, k = (x, z) => Math.floor(x / 24) * 4096 + Math.floor(z / 24); G.clear(); for (const s of STOPS) { if (!s.curb) continue; s.co = [s.line]; let b = null, bd = 15; const a = Math.floor(s.x / 24), c = Math.floor(s.z / 24); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of G.get((a + i) * 4096 + c + j) || []) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < bd && Math.abs(q.line.tan(q.s).dot(s.line.tan(s.s))) > .93) { bd = d; b = q; } } if (b && s.line.kind !== 'tram') { const t = s.line.tan(s.s), e = (b.x - s.x) * t.x + (b.z - s.z) * t.z; s.s = clamp(s.s + e, 5, s.line.len - 5); const p = s.line.pos(s.s); s.x = p.x; s.z = p.z; s.twin = b; if (!b.co.includes(s.line)) b.co.push(s.line); continue; } const q = k(s.x, s.z); if (!G.has(q)) G.set(q, []); G.get(q).push(s); } }
};
/* stops at a shared pole wait at the same kerbs */
{ const f = curbFor; curbFor = function (st) { const t = st.twin; if (t && t.sp && st.curb) { const same = t.line.tan(t.s).dot(st.line.tan(st.s)) > 0; st.sp = same ? [t.sp[0], t.sp[1]] : [t.sp[1], t.sp[0]]; st.ent = { x: st.sp[0].x, z: st.sp[0].z, ry: 0, st }; return; } f(st); }; }
