/* live-rooms.js (after live.js): what happens to a place once it has moved into a building of the 1:1 city (js/live-places.js).
   P.baked[3] is the building's id, P.baked[4] how far the front line (P's own origin, local z 0) stands out from its wall. P.G is what hangs outside, P.room the old model.
   While the player is inside, the place itself is moved to the indoor scene of inside85.js, so its counter, staff, job board and minigame need no code of their own. */
'use strict';
Object.assign(LivePlaces, {
  LIFT: 900, cur: null, ids: null,
  hosted: P => !!P.baked && P.baked.length > 3,
  /* called for every place as it is put down */
  put(P) {
    if (!this.hosted(P)) return;
    if (P.home) { const c = Math.cos(P.ry), s = Math.sin(P.ry), d = P.home.door; P.x -= d * c; P.z += d * s; }
    P.G.removeFromParent(); P.room = P.G; P.room.visible = true; P.G = new T3.Group(); P.G.position.set(P.x, P.y, P.z); P.G.rotation.y = P.ry; W.city.add(P.G);
    P.inside = P.B; P.B = { staff: [], door: [0, 1], mark: [0, 1] }; P.mark = P.home ? null : [0, 1];
    if (!P.home) P.G.add(this.front(P));
  },
  /* ---- buildings of our own on open lots. They go into the survey like any other outline, so js/block-types.js draws them in brick, glass and lettering like their neighbours.
     [x, z of the middle, width, depth, height, use, name]; what stood there in the old model is cut away */
  OWN: {
    dealer: P => P.dealer.t === 'l' ? [[0, -P.d + 2.7, 29, 5, 6, ['shop', 'CMX3', 'store'], P.dealer.n, 1]] : [[5.5, -P.d + 2.2, 11, 4.4, 5.2, ['shop', 'CMX2', 'store'], P.dealer.n]],
    shift: P => [[-3.5, -6.1, 5, 4, 5, ['shop', 'CMX2', 'store'], SHIFTS[P.shift].n]],
    paper: () => [[1.4, -7.6, 10, 6.6, 5.4, ['shop', 'I2', 'auto'], 'The Delco Bulletin']],
    mow: () => [[0, -15.4, 10.4, 9, 7.6, ['house', '~cape', 'house']]], leaf: () => [[0, -15.6, 10.4, 9, 8, ['house', '~colonial', 'house']]], haggle: () => [[0, -15, 10.4, 9, 5.4, ['house', '~ranch', 'house']]],
    pump: () => [[0, -9.8, 13, 7.6, 5, ['shop', 'CMX3', 'gas']]], scrap: () => [[-3.6, -7.2, 5, 4, 5, ['shop', 'I2', 'auto']]], tires: () => [[-2.6, -4.8, 5.4, 4.2, 5, ['shop', 'I2', 'auto'], 'Nunzio’s Used Tires']], dry: () => [[0, -6.9, 17.6, 11.8, 6.6, ['industrial', 'I2', 'warehouse'], 'T.C. Dry Storage']],
    harbor: () => [[12, -33.4, 11, 7, 6, ['shop', 'CMX3', 'store'], 'Harbor Arcade']], franklin: () => [[-16, -28.6, 9, 6, 5, ['shop', 'CMX2', 'store'], 'Mini Golf']], temple: () => [[0, -50, 54, 25, 16, ['civic', 'CMX3', 'rec'], 'Hoops Tonight']], stadium: () => [[0, -34, 24, 8, 12, ['civic', 'SPENT', 'culture'], 'The Ballpark']], dino: () => [[-18, -40, 13, 10, 7.6, ['house', '~colonial', 'house']], [18, -40, 11, 10, 7.6, ['house', '~colonial', 'house']]]
  },
  own: [],
  raise(P) {
    const id = P.h?.id, k = P.dealer ? 'dealer' : P.shift ? 'shift' : P.six ? P.six.id : P.job85 || P.own9 || id, f = this.OWN[k]; if (!f) return;
    f(P).forEach(([x, z, w, d, h, use, n, roof], i) => {
      const c = (a, b) => { const p = L2W(P, a, b); return [p.x, p.z]; }, ring = [c(x - w / 2, z - d / 2), c(x - w / 2, z + d / 2), c(x + w / 2, z + d / 2), c(x + w / 2, z - d / 2)], fid = 's' + (use[0] === 'house' ? '' : 'x') + '-own-' + k + '-' + PLACES.indexOf(P) + '-' + i, m = L2W(P, x, z), s = L2W(P, x, z + d / 2);
      this.own.push({ x: m.x, z: m.z, r: Math.hypot(w, d) / 2, b: [h, [ring], [1, 2, 1, 1], fid], u: [...use, 0] }); if (n) (LIVE_SPOTS.name[fid] = [n, s.x, s.z]);
      const box = roof ? null : [x - w / 2 - 2.4, x + w / 2 + 2.4, z - d / 2 - 3, z + d / 2 + .7, .09], back = z + d / 2; this.cut(P, box, back);
      if (P.solids) P.solids = P.solids.filter(o => { const dx = o.x - P.x, dz = o.z - P.z, c = Math.cos(P.ry), s = Math.sin(P.ry), u = dx * c - dz * s, v = dx * s + dz * c, big = Math.max(o.w, o.d) > 3.5 || Math.abs(u) > P.w / 2 - .6, out = roof ? big || v < back : Math.abs(u - x) < w / 2 + .3 && Math.abs(v - z) < d / 2 + .3; if (out) rmCol(o); return !out; });
    });
    if (k === 'temple') this.cut(P, [-30, -18, -34, -22, .09]);
  },
  /* takes every triangle inside the box [x0, x1, z0, z1, y0] out of a place's drawn-by-hand model, and the signs in it */
  cut(P, box, back) {
    const G = P.G, skip = new Set(P.npcs.map(n => n.m)); if (P.tube) skip.add(P.tube); G.updateMatrixWorld(true); const inv = G.matrixWorld.clone().invert(), v = new T3.Vector3(), M = new T3.Matrix4(), list = [];
    const inside = box ? q => q.x > box[0] && q.x < box[1] && q.z > box[2] && q.z < box[3] && q.y > box[4] : q => q.y > 4.2 || q.z < back + .2 && q.y > .2;
    const find = o => { for (const m of o.children) { if (skip.has(m)) continue; if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && m.geometry?.attributes.position) list.push(m); find(m); } }; find(G);
    for (const m of list) {
      M.multiplyMatrices(inv, m.matrixWorld); const g = m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, keep = [];
      if (g.type === 'PlaneGeometry') { v.setFromMatrixPosition(M); if (inside(v) || !box && v.y > 1.8) m.removeFromParent(); continue; }
      for (let i = 0; i < n; i += 3) { let c = 0; const t = [0, 1, 2].map(j => ix ? ix.getX(i + j) : i + j); for (const j of t) if (inside(v.fromBufferAttribute(p, j).applyMatrix4(M))) c++; if (box ? c < 3 : !c) keep.push(...t); }
      if (keep.length < n) { m.geometry = g.clone(); m.geometry.setIndex(keep); m.geometry.clearGroups(); }
    }
  },
  /* only where nothing of the city stands already */
  fits(o, D) { const R = o.b[1][0], hit = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
    for (const b of D.b) { const r = b[1][0]; if (r.some(p => hit(R, ...p)) || [0, .25, .5, .75, 1].some(u => [0, .5, 1].some(w => hit(r, lerp(lerp(R[0][0], R[3][0], u), lerp(R[1][0], R[2][0], u), w), lerp(lerp(R[0][1], R[3][1], u), lerp(R[1][1], R[2][1], u), w))))) return false; } return true; },
  /* two lamps, a canopy and a sign that hangs over the pavement. The name on the wall is the city's own lettering */
  front(P) {
    const G = new T3.Group(), g = new GB(), z = -P.baked[4], n = LIVE_SPOTS.name?.[P.baked[3]]?.[0] || '', D = SHOPDEF[P.h?.id] || P.store || {}, c = D.trim || P.look || '#24402f', hot = D.neon || '#ffd58a';
    const big = P.landmark || P.inn && INN[P.inn]?.extra; if (!big) { g.box(0, 2.72, z + .62, 2.5, .07, 1.2, c, { rx: .16 }); g.box(0, 2.56, z + 1.2, 2.5, .22, .05, c); for (const s of [-1, 1]) g.rod(V3(s * 1.2, 2.72, z + 1.1), V3(s * 1.2, 3.2, z + .02), .018, '#22262b'); }
    for (const s of [-1, 1]) { g.bx(s * 1.5, 1.95, z + .1, .09, .34, .2, '#22262b'); g.box(s * 1.5, 2.08, z + .16, .13, .2, .13, '#ffe6b4', { glow: 2.4 }); }
    if (n) { const w = Math.min(1.5, .62 + n.length * .03); g.rod(V3(1.9, 3.62, z), V3(1.9, 3.62, z + w + .25), .025, '#22262b'); g.box(1.9, 3.18, z + .22 + w / 2, .07, .74, w + .08, c); const q = n.split(' '), k = q.length > 1 ? Math.ceil(q.length / 2) : 1, t = canvasTex(256, 128, (x, W, H) => { let h = 7; for (const c of n) h = h * 31 + c.charCodeAt(0) >>> 0; const bg = SIGNBG[h % SIGNBG.length], lt = /f2ede0|f2c12e|f6f3ea/.test(bg); x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = lt ? '#b3261e' : '#ffffff66'; x.lineWidth = 6; x.strokeRect(7, 7, W - 14, H - 14); x.fillStyle = lt ? '#1c1d22' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; [q.slice(0, k).join(' '), q.slice(k).join(' ')].forEach((s, i, A) => { if (!s) return; fitText(x, s, W - 34, 54, 800); x.fillText(s, W / 2, A[1] ? 40 + i * 50 : H / 2); }); });
      for (const s of [-1, 1]) { const p = panel(t, w, .66, .7); p.position.set(1.9 + s * .045, 3.18, z + .22 + w / 2); p.rotation.y = s * Math.PI / 2; G.add(p); } }
    G.add(g.mesh()); return G;
  },
  /* big buildings of the city that are open inside, and where their door is when the old spot is walled in */
  DOORS: { cityhall: [-9, -76, 2.976], station: [-1509, -345, 1.405, 11.157], kop: [-19272, -15085, .57] },
  /* a street sign in the city's lettering beside a door that has no shop front of its own */
  post(d) {
    d.G.clear(); const g = new GB(), n = d.sg || d.n, t = canvasTex(512, 128, (x, W, H) => { x.fillStyle = '#1f4f7a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#ffffff88'; x.lineWidth = 6; x.strokeRect(8, 8, W - 16, H - 16); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fitText(x, n, W - 50, 62, 800); x.fillText(n, W / 2, H / 2 + 3); });
    for (const s of [-1, 1]) g.cyl(s * 1.15, 0, 0, .045, 2.75, '#22262b'); g.box(0, 2.4, 0, 2.3, .6, .07, '#22262b'); d.G.add(g.mesh()); for (const s of [0, 1]) { const p = panel(t, 2.2, .55, .7); p.position.set(0, 2.4, s ? -.04 : .04); p.rotation.y = s * Math.PI; d.G.add(p); }
    d.G.position.set(d.pos.x, this.DOORS[Object.keys(INN).find(k => INN[k] === d)]?.[3] ?? groundY(d.pos.x, d.pos.z), d.pos.z); d.G.rotation.y = d.pos.ry;
  },
  /* after everything is down: positions other files worked out from the old floor plan */
  done() {
    const I = Inn, near = (P, q) => { const dx = q.x - P.x, dz = q.z - P.z, c = Math.cos(P.ry), s = Math.sin(P.ry); return [dx * c - dz * s, dx * s + dz * c]; };
    if (this.on) for (const P of PLACES) if (P.baked && !this.hosted(P)) { P.npcs ||= []; this.raise(P); }
    if (this.on) { for (const id in LIVE_SPOTS.name || {}) ShopNames.put(id, ...LIVE_SPOTS.name[id]); }
    if (this.on) for (const id in INN) { const d = INN[id], q = this.DOORS[id]; if (!d.pos || !d.G) continue; if (q) d.pos = { x: q[0], z: q[1], ry: q[2] }; this.post(d); }
    const pins = cityPins(true).filter(q => q && !Object.isFrozen(q) && q.k !== 'home');
    for (const P of PLACES) {
      if (!this.hosted(P)) { if (P.home) this.walls(P.home, 0); else if (P.solids) P.solids = P.solids.map(o => this.again(o, 0)); continue; }
      P.solids = [];
      if (P.home) { const H = P.home; H.PG.removeFromParent(); H.PG = P.room; W.city.add(P.room); P.room.position.y = P.y + this.LIFT; P.room.visible = false; H.Y += this.LIFT; this.walls(H, this.LIFT); continue; }
      P.npcs.forEach((n, i) => { P.G.add(n.m); n.o = P.shop && P.npcs.length < 2 ? [2.6, .6] : [[-2.7, .4], [2.9, .5], [4.3, .3]][i % 3]; n.m.position.x = n.o[0]; n.m.position.z = n.o[1]; });
      const at = L2W(P, 0, .9), spot = { x: at.x, z: at.z, y: P.y }; if (P.h) { P.h.pos = V3(at.x, P.y, at.z); if (P.h.disc) P.h.disc.position.set(at.x, P.y + .04, at.z); } if (P.store) P.store.pos = V3(at.x, P.y, at.z); if (P.inn && INN[P.inn]) INN[P.inn].pos = { x: at.x, z: at.z, ry: P.ry };
      if (P.six) { let k = 0; for (const u of VENUES) if (u.P === P) { u.pos = L2W(P, (k & 1 ? 2.2 : 0) * (k > 1 ? -1 : 1), 1); k++; } }
      const real = P.inside; P.sites = [];
      if (P.w) for (const q of pins) if (typeof q.x === 'number' && Math.hypot(q.x - P.x, q.z - P.z) < 30 && !q.got) { const [u, v] = near(P, q); if (Math.abs(u) < P.w / 2 + .5 && v > -P.d - .5 && v < 2.6 && q.k !== 'inn' && q.k !== 'lead') { q.got = 1; if (v < -.8) P.sites.push([q, u, v]); if (q.k !== 'atm' || v < -.8) { q.x = at.x; q.z = at.z; } /* a cash machine is outside, where you see it */ } }
      P.hall = this.HALL[P.h?.id || P.six?.id]; P.walk = !P.body && !!(P.hall || real?.counter || P.sites.length); if (P.walk) P.name9 = LIVE_SPOTS.name?.[P.baked[3]]?.[0] || P.h?.name || P.name || 'The shop';
    }
    for (const q of pins) delete q.got;
    for (const id in BANKS) if (BANKS[id].P && this.hosted(BANKS[id].P)) { const p = L2W(BANKS[id].P, 0, .9); BANKS[id].pos = { ...BANKS[id].pos, x: p.x, z: p.z, ry: BANKS[id].P.ry }; }
    /* the city has the real buildings the old sights stood for */
    if (this.on) { for (const P of Sights.a) P.hush = 1; if (Sights.mkm) Sights.mkm.removeFromParent(); Sights.near = function () { for (const P of this.a) if (P.G.visible) P.G.visible = false; }; }
  },
  again(o, up) { const q = addCol(o.x, o.z, o.w, o.d, Math.atan2(o.s, o.c), o.tag); if (o.y0 > -1e8) { q.y0 = o.y0 + up; q.y1 = o.y1 + up; } return q; },
  walls(H, up) { for (const o of H.wall9 || []) this.again(o, up); H.wall9 = null; },
  /* the tile's buildings get the use, and so the look, of what moved in */
  dress(D, i, j) { if (!this.on || !D.b) return; for (const o of this.own) if (Math.floor(o.x / 128) === i && Math.floor(o.z / 128) === j) { if (this.fits(o, D)) { D.b.push(o.b); Survey.data.uses[o.b[3]] = o.u; } else o.no = 1; } for (const b of D.b) { const u = LIVE_SPOTS.host[b[3]]; if (u) Survey.data.uses[b[3]] = u; } },
  /* no trees on the open places: segments with a radius, for js/suburb-trees.js */
  clear(put) { if (this.on) for (const P of PLACES) if (P.baked && !this.hosted(P) && P.w) { const r = Math.min(P.w, P.d) / 2 + 1.4, k = Math.max(0, P.w / 2 - r + 1), a = L2W(P, -k, -P.d / 2), b = L2W(P, k, -P.d / 2); put(a.x, a.z, b.x, b.z, r); } },
  /* ---- going in ---- */
  enter(P) {
    if (Inn.on || !Miss.on?.learn && Miss.busy() || Combat.on) { UI.toast('Not right now', 'Finish what you’re doing first.', 2); return; } if (Heat.n) { UI.toast('Not with company', 'Lose the patrol cars first.', 2.4); return; } if (Game.veh) Drive.off(1);
    UI.fade(() => this.open(P), `<small>${esc(hoodAt(P.x, P.z).n)}</small>${esc(P.name9)}`, .4);
  },
  open(P) {
    const G = Game, at = L2W(P, 0, .9), B = P.hall ? P.B : P.inside, dx = B.door ? B.door[0] : 0; this.cur = P;
    this.room = { n: P.name9, hood: hoodAt(P.x, P.z).n, extra: 1, aim: P.hall ? P.hall.say : P.h ? P.h.blurb || 'look around.' : 'look around.', pos: { x: at.x, z: at.z, ry: P.ry }, sky: 1.5, hue: '#fff0d8', build: R => this.build(R, P, dx) };
    P.back = { x: P.x, z: P.z, y: P.y, ry: P.ry, mark: P.mark, B: P.B }; Inn.k = 'room'; Inn.on = true; Inn.deck = 0; Inn.task = null; W.city.visible = false; if (W.ground) W.ground.visible = false; Mates.a.forEach(m => m.m.removeFromParent()); Inn.make('room');
    Object.assign(P, { x: IX, z: 0, y: IY, ry: 0, mark: null, B }); for (const [q, u, v] of P.sites) { q.x = IX + u; q.z = v; q.y0 = q.y; q.y = IY; }
    G.toStreet(IX + dx, -1.3, 0, { full: false }); Object.assign(G.P, { x: IX + dx, z: -1.3, y: IY, vy: 0, yaw: 0, pitch: 0 }); Mates.place(); Snd.style = 'menu'; Inn.tell(); G.store();
  },
  hall(R, P) {
    const H = P.hall, g = R.g, h = P.h, v = P.six, col = { tower: '#6a3a34', kimmel: '#c9a878', touch: '#d8d0bc', aquarium: '#1f3d4c', magic: '#a89a84', stadium: '#a3634c', bowl: '#c9b799', pinball: '#33284a', lastload: '#e6e4da' }[h?.id || v.id];
    R.shell(-H.w / 2, H.w / 2, -H.d, H.h, col, { top: '#2c2a2c' }); const [x, z] = H.build(R, g, H.w, H.d); R.ceil(-H.w / 2 - .4, -H.d - .4, H.w / 2 + .4, .4, H.h, '#8d8478', { glow: .12 }); for (let i = 0; i < 3; i++) R.light(0, H.h * .72, -H.d * (i + .5) / 3, 60, '#ffe6c4');
    g.add('cyl24', x, .06 + (H.up || 0), z, .8, .05, .8, '#ffd23f', { glow: 1.4 }); R.use(x, z, 2.2, h ? H.play || 'Play: ' + MGS[h.mini].title : 'Play: ' + (MGS[v.id]?.title || v.n), () => { if (h) Game.play(h); else { this.slip(); Six.card(v); } });
    const k = H.w / 2 - 2.6; if (h?.food?.length) { g.bx(k, 0, -2.2, 2.2, 1.05, .7, '#33414a'); g.box(k, 1.08, -2.2, 2.4, .06, .9, '#d8d4c8'); R.hit(k, -2.2, 1.1, .35, 0, { low: 1 }); R.npc(k, -2.9, 0); R.use(k, -1.5, 2, 'Buy something to eat', () => Game.menu(h)); }
    P.npcs.forEach((n, i) => { const s = i % 2 ? 1 : -1; R.G.add(n.m); n.m.position.set(s * (2.1 + (i >> 1)), .05, -2.2 - i * .7); }); this.talkers(R, P);
  },
  talkers(R, P) { P.npcs.forEach(n => n.line && R.use(n.m.position.x, n.m.position.z, 1.8, 'Talk', () => Game.talk(n.m, n.line))); },
  build(R, P, dx) {
    if (P.hall) return this.hall(R, P);
    const w = P.w, d = P.d, g = R.g, hw = w / 2; R.G.add(P.room); P.room.position.set(0, 0, 0); P.room.rotation.y = 0; P.room.visible = true; P.room.traverse(o => { o.matrixAutoUpdate = true; });
    R.floor(-hw - .4, -d - .4, hw + .4, 2.2, 0, '#5d5a55');
    for (const [x, z, a, b] of P.oldCols || []) R.hit(x, z, a, b, 0, { low: a > .3 && b > .3 && !(z < -d + 1) ? 1 : 0 });
    /* a lobby in front of the shop window, with the street door in it */
    R.wall(-hw - .5, 2.1, hw + .5, 2.3, 4.2, '#3a4046'); for (const s of [-1, 1]) R.wall(s * hw + (s < 0 ? -.4 : .2), 0, s * hw + (s < 0 ? -.2 : .4), 2.2, 4.2, '#3a4046'); R.ceil(-hw - .5, -.2, hw + .5, 2.4, 4.1, '#d8d2c4');
    for (let i = 0; i < Math.floor(w / 2.6); i++) { const x = -hw + 1.3 + i * 2.6; if (Math.abs(x - dx) > 1.5) g.box(x, 1.9, 2.08, 1.8, 1.8, .04, '#a9c6d8', { glow: .55 }); }
    g.box(dx, 1.25, 2.07, 1.5, 2.5, .05, '#24402f'); g.box(dx, 1.45, 2.04, 1.1, 1.7, .04, '#cfe4ee', { glow: .8 }); R.exit(dx, 1.3, 'Go out to the street');
    if (P.h?.mini && P.inside.mark) { const m = P.inside.mark; g.add('cyl24', m[0], .1, Math.min(m[1], 1), .8, .05, .8, '#ffd23f', { glow: 1.4 }); }
    for (const x of w > 9 ? [-w * .26, w * .26] : [0]) for (const z of [-1.4, -d + 2]) R.light(x, 3, z, 26, '#ffe6c4');
    const used = []; P.npcs.forEach((n, i) => { let b = [0, -1.4]; for (const q of [[-hw + 1.4, -1.5], [hw - 1.2, -3.2], [-hw + 3.4, -2], [0, -1.7], [1.5, -2.6]]) if (Math.abs(q[0] - dx) > .9 && !used.includes(q) && !(P.oldCols || []).some(c => Math.abs(q[0] - c[0]) < c[2] + .3 && Math.abs(q[1] - c[1]) < c[3] + .3)) { b = q; used.push(q); break; } R.G.add(n.m); n.m.position.set(b[0], .05, b[1]); });
    P.staffed?.(R);
  },
  /* put the place back on its street. Inn.clear calls this before it throws the room away */
  back() {
    const P = this.cur; if (!P) return; this.cur = null; P.room.removeFromParent(); Object.assign(P, P.back); P.npcs.forEach(n => { P.G.add(n.m); n.m.position.set(n.o[0], .05, n.o[1]); });
    const at = L2W(P, 0, .9); for (const [q] of P.sites) { q.x = at.x; q.z = at.z; q.y = P.y; }
  },
  /* anything that leaves the room for somewhere else: straight out, no fade */
  slip() { if (this.cur) Inn.out(); }
});
if (Live.want) {
  const me = LivePlaces; Object.defineProperty(INN, 'room', { get: () => me.room, enumerable: false });
  const add = addPlace; addPlace = function (P) { const by = me.at(P.h ? 'hub:' + P.h.id : 'inn:' + P.inn, {}); if (by) { Object.assign(P, by); if (P.h) P.off = 0; } const h = me.hosted(P), c = P.cols; const q = add(P); if (h) { P.oldCols = c || []; me.put(P); } return q; };
  const clear = Inn.clear; Inn.clear = function () { if (me.cur && this.G) me.back(); clear.call(this); };
  const play = Game.play; Game.play = function (h) { me.slip(); return play.call(this, h); };
  const job = Jobs.start; Jobs.start = function (P) { me.slip(); return job.call(this, P); };
  INTER.push((a, l, m, P) => { if (m !== 'street' || Game.veh || Home.in || Under() || Combat.on || Miss.on && !Miss.on.learn) return; for (const Q of PLACES) if (Q.walk && Q.dist < 60) { const p = L2W(Q, 0, .7); a(p.x, p.z, 2.3, 'Go into ' + Q.name9, () => me.enter(Q), -1.6); } });
}
