/* live-sets.js: the big places of the game that the new city lacks or only has as plain blocks. The three stadiums stand
   at full size instead of the survey's blocks (the river story can level them), and the rave stands in Chamounix Woods.
   They are the models of sets.js and guestSet.js; `k` scales the ground plan, `h` the height, `at` moves one onto the real footprint. */
'use strict';
const LiveSets = {
  want: {
    'Citizens Bank Park': { k: 3.3, h: 2, at: [9, 34], vis: 3000 },
    'Lincoln Financial Field': { k: 3.1, h: 2.3, at: [0, 0], vis: 3000 },
    'South Philadelphia arena': { k: 3.1, h: 1.7, at: [11, 10], vis: 3000 },
    'Chamounix Woods': { k: 1, h: 1, vis: 330 }
  },
  a: [],
  /* js/stadium-*.js have the three at real size: then the game's own models stay away, and only the river story's
     loss takes the city's ones down */
  real: typeof Stadiums !== 'undefined' && Stadiums.on,
  lost: () => typeof RiverQuest !== 'undefined' && Game.save?.river?.phase === 'lost',
  city(P) { return this.real && P.stands; },
  raise() {
    if (this.a.length) return; const lot = Sets.lot; Sets.lot = () => { }; /* the city has its own car parks */
    try {
      for (const S of SETDEF) {
        const o = this.want[S.n]; if (!o) continue; const { k, h } = o, [x, z] = geoXZ(S.ll[0], S.ll[1]), P = { ...Sets.place(S), x: x + (o.at?.[0] || 0), z: z + (o.at?.[1] || 0), w: S.w * k, d: S.d * k, G: new T3.Group(), solids: [], vis: o.vis, big: o, stands: k > 1 };
        this.level(P, S); P.lift = (lx, lz) => { const v = L2W(P, lx * k, lz * k); return (terr(v.x, v.z) - P.y) / h; }; if (!this.city(P)) { const g = new GB(); S.draw(g, P.G, P); P.G.add(g.mesh()); } P.G.scale.set(k, h, k); P.G.rotation.y = P.ry; P.G.position.set(P.x, P.y, P.z); P.G.name = S.n; W.city.add(P.G);
        const cols = this.city(P) ? [] : P.stands ? [...S.cols, [0, 0, S.top ? S.top[0] : 20, S.top ? S.top[1] : 16]] : S.cols || []; for (const [a, b, w, d, , , r] of cols) { const c = L2W(P, a * k, b * k); P.solids.push(addCol(c.x, c.z, w * k, d * k, P.ry + (r || 0), 'mark')); }
        this.a.push(P); Sights.a.push(P);
      }
    } finally { Sets.lot = lot; }
  },
  /* a stadium's field lies above the highest ground under it */
  level(P, S = P.set) { const { k, h } = P.big; let m = terr(P.x, P.z); if (P.stands) { const [a, b, up] = S.top || [20, 16, 0]; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const v = L2W(P, i / 4 * a * k, j / 4 * b * k); m = Math.max(m, terr(v.x, v.z)); } m += up * h; } P.y = m; P.G.position.y = m; },
  /* does this block of the survey stand where one of them is now? Buildings a venue uses stay */
  covers(b) { if (LIVE_SPOTS.host[b[3]] || this.real && !this.lost()) return false; const R = b[1][0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of R) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const x = (x0 + x1) / 2, z = (z0 + z1) / 2; return this.a.some(P => { if (!P.stands) return false; const dx = x - P.x, dz = z - P.z, c = Math.cos(P.ry), s = Math.sin(P.ry); return ((dx * c - dz * s) / (P.w * .56)) ** 2 + ((dx * s + dz * c) / (P.d * .56)) ** 2 < 1; }); }
};
if (Live.want) {
  const me = LiveSets, init = initPlaces; initPlaces = function () { me.raise(); init(); };
  const done = LivePlaces.done; LivePlaces.done = function () {
    done.call(this); for (const P of me.a) P.solids = P.solids.map(o => this.again(o, 0));
    const near = Sights.near; Sights.near = function (p, ...a) { near.call(this, p, ...a); const q = Game.P; const there = o => Rebuild.tiles.has(tkey(Math.floor(o.x / 128), Math.floor(o.z / 128))); for (const P of me.a) { P.G.visible = !Under() && Math.hypot(P.x - q.x, P.z - q.z) < P.vis; if (P.G.visible && !P.stands && !P.set9 && there(P)) { P.set9 = 1; me.level(P); } } const b = RiverQuest.booth()?.position; /* the real ground is known once the city is built there */ if (b && !me.set9 && there(b)) { me.set9 = 1; b.y = groundY(b.x, b.z); } };
  };
  const room = Live.makeRoom; Live.makeRoom = function (D, i, j) { const first = !D.liveB && D.b, r = room.call(this, D, i, j); if (!first) return r; const n = D.b.length; D.b = D.b.filter(b => !me.covers(b)); return r || D.b.length < n; };
  /* won or lost while the stadiums stand there: their tiles are built again from the survey */
  if (me.real) {
    const kept = new Map(); let was = null;
    const make = Live.makeRoom; Live.makeRoom = function (D, i, j) { const k = tkey(i, j), b = D.b; if (b && !kept.has(k) && me.a.some(P => P.stands && Math.abs(P.x - i * 128 - 64) < 300 && Math.abs(P.z - j * 128 - 64) < 300)) kept.set(k, null); return make.call(this, D, i, j); };
    const step = updatePlaces; updatePlaces = function (...a) {
      step(...a); const now = me.lost(); if (now === was) return; const first = was === null; was = now; if (first && !now) return;
      for (const k of kept.keys()) { const D = Survey.data.tiles[k], t = Rebuild.tiles.get(k); if (!D?.b) continue; if (now) { const L = D.b.filter(b => me.covers(b)); if (!L.length) continue; kept.set(k, L); D.b = D.b.filter(b => !L.includes(b)); } else if (kept.get(k)) { D.b = [...D.b, ...kept.get(k)]; kept.set(k, null); } else continue; D.lots9 = null; if (t) Rebuild.remake(t); }
    };
  }
  const clear = LivePlaces.clear; LivePlaces.clear = function (put) { clear.call(this, put); for (const P of me.a) put(P.x, P.z, P.x, P.z, P.stands ? P.w * .55 : 9); };
}
