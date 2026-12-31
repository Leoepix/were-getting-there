/* live-stops.js: one pole a bus stop. The new city has every SEPTA stop where it really is (js/bus-stops.js); the game's own
   lines bring stops of their own. Where one of the city's poles serves the same line in the same direction, the game's
   stop moves to it and draws nothing. The others keep their own pole. */
'use strict';
const LiveStops = {
  FAR: 32, moved: 0,
  /* the city's stop for a game's stop, one direction. sure: the pole's sign names the line */
  match(st, i) {
    const p = st.sp[i], q = st.sp9?.[i]; if (q) return q; const l = st.line, t = l.tan(st.s), d = i ? -1 : 1, names = new Set([l, ...st.co || []].map(o => String(bul(o)).toLowerCase())); let b = null, bc = 1e9;
    for (const s of BusStops.near(p.x, p.z, this.FAR)) {
      if (!s.settled || (s.hx * t.x + s.hz * t.z) * d < .6) continue; const e = Math.hypot(s.x - p.x, s.z - p.z), named = s.calls.some(c => names.has(String(c.label).toLowerCase())); if (!named && e > 12) continue;
      const c = e + (named ? 0 : 20); if (c < bc) { bc = c; b = s; }
    }
    return b;
  },
  /* move onto the poles there are; true if anything changed */
  settle(st) {
    if (!st.sp || st.now || !st.curb) return false; let n = 0;
    st.sp.forEach((p, i) => { if (st.sp9?.[i] || !st.line.st[st.i + (i ? -1 : 1)]) return; const s = this.match(st, i); if (!s) return; (st.sp9 ||= [])[i] = s; p.x = s.x; p.z = s.z; if (!i && st.ent) { st.ent.x = s.x; st.ent.z = s.z; } n++; });
    this.moved += n; return n > 0;
  },
  /* where people sit there */
  seats(s) {
    const out = []; for (const [k, x, z, ry] of s.extra) {
      const at = k === 'shelter' || k === 'plainshelter' ? [[-1.2, -.3], [-.5, -.3], [.2, -.3]] : k === 'bench' ? [[-.55, 0], [0, 0], [.55, 0]] : []; const c = Math.cos(ry), n = Math.sin(ry);
      for (const [u, w] of at) out.push({ x: x + u * c + w * n, z: z - u * n + w * c, y: groundY(x, z, (s.y ?? 0) + 1) + .55, a: ry });
    } return out;
  },
  t: 0,
  tick(dt) {
    if ((this.t -= dt) > 0 || !BusStops.ready) return; this.t = .7;
    for (const [k, g] of Near.m) if (k[0] === 's') { const st = STOPS[+k.slice(1)]; if (st && this.settle(st)) { g.userData.col?.forEach(rmCol); disposeTree(g); Near.m.delete(k); } }
  }
};
if (Live.want) {
  const make = stopModel; stopModel = function (st) {
    if (BusStops.ready) LiveStops.settle(st); if (!st.sp9) return make(st);
    const sp = st.sp; st.sp = sp.map((p, i) => st.sp9[i] ? null : p); let G; try { G = make(st); } finally { st.sp = sp; }
    for (const s of st.sp9) if (s) (G.userData.seats ||= []).push(...LiveStops.seats(s)); return G;
  };
  const near = streamNear; streamNear = function (...a) { LiveStops.tick(1 / 30); return near(...a); };
}
