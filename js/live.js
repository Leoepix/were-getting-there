/* live.js: the original game running in the 1:1 city.
   The city (js/rebuild.js) draws the streets, the buildings and its own trains and says what holds you up. Everything else is the original game: traffic,
   people, police, buses, shops, friends, missions, money and saves. Its world functions (terr, groundY, isWater, streamWorld, Road.hs) ask Live while Live.on.
   Its streets, lines and stops are the baked ones, moved to meters by metric-world.js. They lie within a meter or so of the city's own streets.
   Rail lines are the city's own trains and stations: js/live-rail.js. ?maponly leaves all this out. */
'use strict';
{
  const P = Game.P, S = new Map(); let scenery = null, hopHeld = false, dashed = false;
  const key = (x, z) => tkey(Math.floor(x / 128), Math.floor(z / 128)), built = (x, z) => Rebuild.tiles.has(key(x, z));
  Object.assign(Live, {
    built, hold: 0,
    terr: (x, z) => Survey.at(x, z) ? Rebuild.surface(x, z) : bakedTerr(x, z),
    water: (x, z) => Survey.at(x, z) ? Rebuild.inRiver(x, z) : false,
    /* the city's walls have a bottom and a top: this one stands on the ground in the way of people and cars */
    wall(o) { const g = o.g9 ??= Rebuild.surface(o.x, o.z) ?? 0; return o.y0 < g + 1 && o.y1 > g + 1; },
    /* How far one sees along a line before a building stops it, Infinity if nothing does. Walls here are thin, so points along the line would step over them. */
    sight(x, z, X, Z) {
      const dx = X - x, dz = Z - z, L = Math.hypot(dx, dz) || 1, seen = new Set(); let best = 1, i = Math.floor(x / CC), j = Math.floor(z / CC); const I = Math.floor(X / CC), J = Math.floor(Z / CC), si = Math.sign(dx) || 1, sj = Math.sign(dz) || 1;
      const ti = dx ? CC / Math.abs(dx) : 1e9, tj = dz ? CC / Math.abs(dz) : 1e9; let ui = dx ? ((si > 0 ? i + 1 : i) * CC - x) / dx : 1e9, uj = dz ? ((sj > 0 ? j + 1 : j) * CC - z) / dz : 1e9;
      for (let n = 0; n < 200; n++) {
        for (const o of COL.get(ckey(i, j)) || []) {
          if (seen.has(o)) continue; seen.add(o); if (o.w + o.d < .8 || ['car', 'prop', 'near', 'share'].includes(o.tag)) continue; const ax = x - o.x, az = z - o.z, p = ax * o.c - az * o.s, q = ax * o.s + az * o.c, vp = dx * o.c - dz * o.s, vq = dx * o.s + dz * o.c; let a = 0, b = best;
          for (const [s, v, h] of [[p, vp, o.w], [q, vq, o.d]]) { if (Math.abs(v) < 1e-9) { if (Math.abs(s) > h) b = -1; } else { const m = (-h - s) / v, k = (h - s) / v; a = Math.max(a, Math.min(m, k)); b = Math.min(b, Math.max(m, k)); } }
          if (a < b && (o.y0 < -1e8 || Live.wall(o))) best = a;
        }
        if (i === I && j === J || Math.min(ui, uj) > best) break; if (ui < uj) { i += si; ui += ti; } else { j += sj; uj += tj; }
      }
      return best < 1 ? best * L : Infinity;
    },
    /* rivers and ponds upstream of the tides, which the city draws as part of its streets */
    upstream(x, z) { const has = r => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }; return !!Survey.at(x, z)?.water?.some(p => has(p[0]) && !p.slice(1).some(has)); },
    /* what is under somebody whose feet are at about cur. Without cur: the street here, on its bridge if it has one */
    ground(x, z, cur) {
      if (!Survey.at(x, z)) return this.terr(x, z);
      if (cur === undefined) {
        const q = roadAt(x, z, 14); if (!q || !q.r.K || q.d > q.r.w + SW + .6 || !q.r.lifted(q.s)) return this.terr(x, z);
        cur = this.road(q.r, q.s) + .3;
      }
      const g = Rebuild.ground(x, z, cur, 0); if (!g) return Rebuild.footing(x, z, cur)?.y ?? this.terr(x, z);
      // well above the land: there may be a bridge in between
      if (cur - g.h > 1.4 && !g.deck) { const f = Rebuild.footing(x, z, cur, cur - g.h); if (f && f.y > g.h) return f.y; }
      return g.h;
    },
    /* height of a street or line at s. Taken from the city once it is built there, and kept */
    level(o, s, n, pos, old) {
      const a = o.liveY || (o.liveY = new Float32Array(n + 2).fill(NaN)), i = clamp(Math.floor(s / 2), 0, n);
      const at = j => { if (a[j] === a[j]) return a[j]; const u = Math.min(j * 2, o.len), p = pos(u), y0 = old(u); if (!built(p.x, p.z)) return y0; const f = o.lifted?.(u) || this.water(p.x, p.z) ? Rebuild.footing(p.x, p.z, y0 + 3, 9) : null; return a[j] = f ? f.y : Rebuild.ground(p.x, p.z, this.terr(p.x, p.z), 0)?.h ?? y0; };
      const f = clamp(s / 2 - i); return f ? at(i) * (1 - f) + at(i + 1) * f : at(i);
    },
    road(r, s) { return this.level(r, clamp(s, 0, r.len), Math.ceil(r.len / 2), u => r.pos(u, 0, _live), u => { const p = r.pos(u, 0, _live2); if (!r.lifted(u)) return bakedTerr(p.x, p.z); const f = clamp(u / RS, 0, r.K.length - 1.001), i = f | 0; return lerp(r.Y[i], r.Y[i + 1], f - i); }); },
    rail: l => !!l && !l.street && !LiveRail.on && (Game.mode === 'train' || Game.mode === 'platform'),
    /* out on the street nothing of the old tracks is drawn */
    streets() { for (const [k, g] of W.chunks) { disposeTree(g); W.chunks.delete(k); } W.deep = false; W.city.visible = W.far.visible = true; return 0; },
    async init(canvas) {
      const msg = t => { $('lmsg').textContent = t; return new Promise(r => setTimeout(r, 15)); }, params = new URLSearchParams(location.search), placed = ['start', 'cam', 'view', 'station'].some(k => params.has(k));
      await msg('Laying the bus lines'); await Promise.all([loadGround(), loadGrades(), LandUse.load()]);
      const city = W.city; W.group = new T3.Group(); W.scene.add(W.group); W.group.add(city); W.far = new T3.Group(); W.ground = new T3.Group(); W.group.add(W.far); W.boats = null;
      const cols = [], add = addCol; addCol = (...a) => { const o = add(...a); cols.push(o); return o; };
      try {
        M2.fac = facadeMat(true); M2.sky = facadeMat(false); assemblingLegacy = true; buildMask(); buildLines(); linkStops(); HUBS.forEach(h => h.kind = h.kind || 'fun'); buildMurals();
        await msg('Opening the streets to traffic');
        try { buildRoads(); } finally { assemblingLegacy = false; } LiveRail.match(); linkStops();
        W.bridge = { s0: 2600, s1: 4667, mid: 3600, T: [3200, 4000] }; this.lines(); this.streetsAsBuilt(); CH2.clear(); CUTS.length = 0; DECK.clear(); Sets.claim();
        await msg('Unlocking the shops'); M2.boot = 1; initPlaces(); Pals.init(); Sights.init(); initCity(); initTraffic(); initPeds();
      } finally { addCol = add; }
      // the old buildings' walls are not here
      for (const o of cols) if (!SceneSpace.at(o.x, o.z)) rmCol(o);
      LivePlaces.done(); LiveRail.doors(); { const h = HUBS.find(q => q.id === 'fishing'), Q = h.P || PLACES.find(q => q.h === h), p = L2W(Q, 0, 1.2); Q.mark = [0, 1.2]; h.pos.x = p.x; h.pos.z = p.z; } // cast from the foot of the pier: it has no floor to walk on here
      await msg('Waking up the regulars'); await loadArt(); bindHubs(); Inp.init(canvas); sizeMini(); addEventListener('resize', sizeMini); if (!Game.hand) Game.buildHand(); Game.hand.visible = false; Game.bootExtra(); Wake.init?.(canvas);
      for (const t of [...Rebuild.tiles.values()]) if (this.makeRoom(Survey.data.tiles[tkey(t.i, t.j)] || {}, t.i, t.j)) Rebuild.remake(t);
      this.on = true; document.body.classList.add('live'); $('menu').classList.add('off'); // a phone's buttons wait for this
      scenery = ['El', 'Stations', 'Trains', 'Railway tunnels'].map(n => W.scene.getObjectByName(n)).filter(Boolean);
      const here = [P.x, P.z, P.yaw]; let saved = null; try { saved = JSON.parse(localStorage.getItem(CityScale.save)); } catch (e) { }
      Game.save = { ...SAVE0(), ...saved, stats: { ...SAVE0().stats, ...saved?.stats } }; Game.saved = saved; if (Phone.on) addEventListener('touchend', () => Phone.full(), { once: true });
      Game.save.look ??= 0; LiveSkills.init(); Me.build(); Me.G.name = 'Player';
      Snd.musicVol = Game.save.musicVol; Snd.sfxVol = Game.save.sfxVol; Snd.voice = Game.save.voice; this.starting = 1; try { Game.begin(!!saved); } finally { this.starting = 0; } /* what the other files do when a game begins: picture setting, SEPTA+ lines, level, keepsakes */ W.day = saved?.day || .42; W.dayRate = this.rate; UI.show('hud', true);
      const at = placed || !saved?.pos ? here : saved.pos; const fresh = !placed && !saved; if (fresh) at.splice(0, 3, ...Learn.start9());
      Game.line = LN.L; Game.toStreet(...at); while (this.hold) await new Promise(r => setTimeout(r, 30)); Game.resume(); UI.weapons(); UI.hud();
      this.rules?.shops(); if (fresh) { P.pitch = .1; if (this.rules && !/nofilm/.test(location.search)) this.film = 1; else Learn.begin(1); } else if (o9().step > 0 && o9().step < 6) Learn.again(); // Dolores and the first mission
    },
    /* street lines follow the city's ground; railways keep the original's height above or below it, which the scaling had stretched */
    lines() {
      for (const id in LN) {
        const l = LN[id], old = l.y.bind(l);
        l.y = l.street ? s => Live.on ? Live.level(l, clamp(s, 0, l.len), Math.ceil(l.len / 2), u => l.pos(u, 0, _live), old) : old(s) : s => Live.on ? Live.track(l, s, old) : old(s);
      }
    },
    /* The city's own curbs and one-way streets (js/live-roads.js, measured by raw/live/roads.js). Buses use most streets both ways here, so a street with a line stays two-way. */
    streetsAsBuilt() {
      if (typeof LIVE_ROADS === 'undefined' || LIVE_ROADS.n !== ROADS.length) { console.warn('js/live-roads.js does not fit these streets'); return; }
      const bus = new Set(); for (const id in LN) { const l = LN[id]; if (l.street) for (let s = 0; s < l.len; s += 24) { const p = l.pos(s, 0, _live), q = roadAt(p.x, p.z, 8), t = q && q.r.ang(q.s), u = l.tan(s); if (q && Math.abs(Math.sin(t) * u.x + Math.cos(t) * u.z) > .8) bus.add(q.r.i); } }
      ROADS.forEach((r, i) => { const w = LIVE_ROADS.w[i] / 10, d = LIVE_ROADS.d[i]; if (!w) return; r.w = clamp(w, 2.2, 14); if (!r.c || r.ramp || r.ow1) return; if (d && !bus.has(i) && !/noow/.test(location.search)) r.ow1 = d; else r.two = 1; r.asBuilt = 1; });
    },
    /* is this spot between the curbs? */
    paved(x, z) {
      for (const q of Survey.data.tiles[key(x, z)]?.pave || []) {
        let hit = false; for (const r of q) for (let n = 0, m = r.length - 1; n < r.length; m = n++) { const [a, b] = r[n], [u, v] = r[m]; if ((b > z) !== (v > z) && x < (u - a) * (z - b) / (v - b) + a) hit = !hit; }
        if (hit) return true;
      }
      return false;
    },
    /* a few of the original's streets are not in the new city, or run elsewhere: nobody sets off there */
    street(r, s) {
      if (!r.c || r.ramp || r.kind) return true; if (!r.asBuilt) return false; const p = r.pos(s, 0, _live), t = Survey.data.tiles[key(p.x, p.z)]; if (!t?.pave?.length || r.lifted(s)) return true;
      for (const d of [0, 2.5, -2.5]) { const q = r.pos(s, d, _live2); if (this.paved(q.x, q.z)) return true; } return false;
    },
    /* how much further out than the street's usual curb the pavement starts here. 0 where another street comes in */
    out(r, s, sd) {
      const e = r.liveE || (r.liveE = new Map()), k = Math.floor(s / 3) * 2 + (sd > 0 ? 1 : 0); if (e.has(k)) return e.get(k);
      const u = clamp(Math.floor(s / 3) * 3 + 1.5, 0, r.len), p = r.pos(u, 0, _live); if (!built(p.x, p.z)) return 0;
      let d = 0; for (; d < 6; d += .3) { const q = r.pos(u, sd * (r.w + d + .15), _live2); if (!this.paved(q.x, q.z)) break; } d = d < 6 ? d : 0; e.set(k, d); return d;
    },
    /* Does the railway really cross on the level here? In the new city some of these are bridges and cuts. */
    gate(C) {
      if (C.live !== undefined) return C.live; if (!built(C.x, C.z)) return false; const g = Rebuild.surface(C.x, C.z), i = Math.floor(C.x / 128), j = Math.floor(C.z / 128); let y = null, near = 6;
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of Rails.open?.get(tkey(a, b)) || []) { const dx = q.b[0] - q.a[0], dz = q.b[2] - q.a[2], t = clamp(((C.x - q.a[0]) * dx + (C.z - q.a[2]) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(q.a[0] + dx * t - C.x, q.a[2] + dz * t - C.z); if (d < near) { near = d; y = lerp(q.a[1], q.b[1], t); } }
      C.y = g; return C.live = y !== null && Math.abs(y - g) < 1;
    },
    /* A shop or a venue of the game stands on its lot: the city leaves out the small buildings there. True if any went. */
    makeRoom(D, i, j) {
      if (D.liveB || !D.b) return false; D.liveB = 1; LivePlaces.dress(D, i, j); const x0 = i * 128, z0 = j * 128, near = PLACES.filter(Q => Q.x > x0 - 90 && Q.x < x0 + 218 && Q.z > z0 - 90 && Q.z < z0 + 218 && (Q.w || Q.h || Q.shop) && !Q.baked); if (!near.length) return false;
      const n = D.b.length; D.b = D.b.filter(b => {
        const R = b[1][0]; let area = 0; for (let k = 0, m = R.length - 1; k < R.length; m = k++) area += R[m][0] * R[k][1] - R[k][0] * R[m][1]; area = Math.abs(area) / 2;
        for (const Q of near) {
          const W = Q.w || 10, L = Q.d || 10; let hits = 0; for (let u = -2; u <= 2; u++) for (let v = 0; v < 5; v++) { const p = L2W(Q, u * W * .23, -.6 - v * (L - 1) / 4); let hit = false; for (let k = 0, m = R.length - 1; k < R.length; m = k++) { const [a, c] = R[k], [e, f] = R[m]; if ((c > p.z) !== (f > p.z) && p.x < (e - a) * (p.z - c) / (f - c) + a) hit = !hit; } if (hit) hits++; }
          const over = hits / 25 * W * L; if (over > area * .25 || hits > 12 && area < W * L * 3) return false;
        }
        return true;
      }); return D.b.length < n;
    },
    /* the nearest free spot on the pavement, for something that stands there */
    curb(o) { const q = StreetPlace.roadside(Math.floor(o.x / 128), Math.floor(o.z / 128)).settle(o.x, o.z, 1, 1.6); if (q) { o.x = q[0]; o.z = q[1]; } return !!q; },
    track(l, s, old) {
      const D = 24, a = l.liveY || (l.liveY = new Map()), raw = j => {
        if (a.has(j)) return a.get(j); const u = clamp(j * D, 0, l.len), p = l.pos(u, 0, _live), known = !!Survey.at(p.x, p.z), base = bakedTerr(p.x, p.z), v = (known ? Rebuild.surface(p.x, p.z) : base) + (old(u) - base) / CityScale.factor; if (known) a.set(j, v); return v;
      }, soft = j => (raw(j - 1) + 2 * raw(j) + raw(j + 1)) / 4, at = u => { const i = Math.floor(u / D), f = u / D - i, k = f * f * (3 - 2 * f); return soft(i) * (1 - k) + soft(i + 1) * k; };
      // level along the platforms
      const st = l.liveS || (l.liveS = l.st.map(q => q.s)); let near = null, d = 160; for (const q of st) if (Math.abs(q - s) < d) { d = Math.abs(q - s); near = q; }
      if (near === null) return at(s); const k = clamp((d - 90) / 70), e = k * k * (3 - 2 * k); return e < 1 ? at(near) * (1 - e) + (e ? at(s) * e : 0) : at(s);
    },
    /* a jump to somewhere else: the city loads there first */
    async arrive(x, z, rail, at) {
      const n = this.hold = (this.hold || 0) + 1; $('fade').style.display = '';
      try {
        await Geography.near(x, z); if (n !== this.hold) return; Rebuild.fill({ x, y: 0, z }); if (rail) return; if (at) { Object.assign(P, { x: at.x, y: at.y, z: at.z, vy: 0, kx: 0, kz: 0 }); const f = Rebuild.footing(at.x, at.z, at.y + .3, 1); if (f?.metro || f?.station) Rebuild.settle(f); else { const g = Stations.floor(at.x, at.z, at.y, .6); if (g) Stations.on = g.st; else if (f) Rebuild.settle(f); } Hero.begin(); Hero.end(); return; }
        const spot = Rebuild.land(x, Live.ground(x, z) + .5, z); if (spot) { P.x = spot.x; P.y = spot.y; P.z = spot.z; P.vy = P.kx = P.kz = 0; Rebuild.settle(spot); }
        Hero.begin(); Hero.end(); for (let i = 0; i < 12; i++) streamNear(P, 90);
      } finally { if (n === this.hold) this.hold = 0; }
    },
    /* on foot out in the city the new player code moves you: it knows the stations, trains and bridges */
    walks: () => Live.on && (Game.mode === 'street' || LiveRail.on) && !Game.veh && !Under() && !Cab.on && !(Sand.dead > 0) && !Home.in && !Dev.fly && !Rebuild.flight && !SceneSpace.at(P.x, P.z),
    walk(dt) {
      const G = Game, k = Inp.k, sens = G.save.sens * (G.cam ? .4 : G.ads ? .55 : 1);
      P.yaw -= Inp.dx * .0023 * sens; P.pitch = clamp(P.pitch - Inp.dy * .0021 * sens, -1.35, 1.35); if (k.has('arrowleft')) P.yaw += 2.2 * dt; if (k.has('arrowright')) P.yaw -= 2.2 * dt;
      const f = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0) - Inp.stick.y, r = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0) + Inp.stick.x, run = !G.blk && (k.has('shift') || Inp.touch && Math.hypot(Inp.stick.x, Inp.stick.y) > .92);
      Hero.bonus.walk = Hero.bonus.platform = Hero.bonus.car = (G.blk ? .5 : 1) * (G.save.items.shoes ? 1.12 : 1) * (G.perk('speed') ? 1.15 : 1) * (G.buff.speed > 0 ? 1.25 : 1) * (G.slow > 0 ? .4 : 1) * (G.pace || 1) * (G.cam ? .5 : 1);
      Hero.begin(); const hop = k.has(' ') || Inp.t.has(' '); /* a tap can be over before the next picture */ if (hop && !hopHeld) Hero.jump(); hopHeld = hop; if (P.vy > 1) Hero.launch(P.vy); P.vy = 0; if (G.dash > 0 && !dashed) Hero.dodge(f, r); dashed = G.dash > 0;
      const swift = dt * LiveRail.pace(dt); LiveRail.walk(dt, f, r, run); ClearWay.tick(swift / (dt || 1)); Metro.update(swift, P); Trains.update(swift, P); this.trains = 1; Hero.end(); if (W.cam.parent !== W.scene) W.scene.add(W.cam); if (Operator.on) Operator.camera(W.cam, dt); else Hero.camera(dt); W.cam.updateMatrixWorld(); (G.head || (G.head = V3())).set(P.x, P.y + CityScale.eye, P.z); Me.back = Hero.first ? 0 : 1;
    },
    frame(dt) {
      if (this.film) { this.film = 0; this.rules.opening(); return; }
      this.trains = 0; Geography.near(P.x, P.z, false); if ((Game.mode === 'street' || LiveRail.on) && !SceneSpace.at(P.x, P.z) || Game.mode === 'train' || Game.mode === 'platform') { const p = Game.mode === 'street' || LiveRail.on ? P : W.cam.getWorldPosition(_live3); Geography.scout(p); Rebuild.streamTest(p); }
      const rail = this.rail(Game.line) && Game.mode !== 'street'; for (const o of scenery) o.visible = !rail;
      const away9 = Game.mode === 'hub' || Game.mode === 'end'; if (away9 !== !!this.boardwalk) { this.boardwalk = away9; for (const n of ['Plants', 'Street details']) { const o = W.scene.getObjectByName(n); if (o) o.visible = !away9; } } if (away9) for (const o of scenery) o.visible = false;
      if (!this.hold && !LiveSkills.paused) Wake.run(() => Game.step(dt)); // aboard a bus the seat is not the place in the city; indoors and on the rails the city's own trains stay out of it
      if (!this.trains && !LiveRail.on) { const away = rail || SceneSpace.at(P.x, P.z) || Home.in || Under(); if (away) W.city.visible = true; else { const c = W.cam.getWorldPosition(_live3), v = { x: c.x, y: c.y - CityScale.eye, z: c.z, yaw: P.yaw }; Metro.update(dt, v); Trains.update(dt, v); } }
      Stores.tick(dt, this.walks() && !this.hold);
      W.scene.fog.density = Math.min(W.scene.fog.density, .0031); Game.draw(dt);
    }
  });
  const _live = V3(), _live2 = V3(), _live3 = V3(); Live.rate = 1 / 900;
  const move = Game.move; Game.move = function (dt) { if (Live.walks()) Live.walk(dt); else move.call(this, dt); };
  const street = Game.toStreet; Game.toStreet = function (x, z, ...a) { street.call(this, x, z, ...a); if (Live.on && !SceneSpace.at(x, z) && !(a[1]?.keep && built(x, z))) Live.arrive(this.P.x, this.P.z, 0, a[1]?.at); };
  const plat = Game.toPlatform; Game.toPlatform = function (s, ...a) { plat.call(this, s, ...a); if (Live.on && this.st && !built(this.st.x, this.st.z)) Live.arrive(this.st.x, this.st.z, 1); };
  /* the places were set on the old ground. Each moves onto the city's when that is built */
  const near = streamNear; streamNear = function (p, ...a) {
    if (Live.on && !SceneSpace.at(p.x, p.z)) for (const Q of PLACES) if (!Q.live && Math.abs(Q.x - p.x) < 250 && Math.abs(Q.z - p.z) < 250) { const f = L2W(Q, 0, Q.off ? 0 : 1); if (!built(f.x, f.z)) continue; Q.live = 1; const y = Live.terr(f.x, f.z), d = y - Q.y; Q.y = y; if (Q.G) Q.G.position.y += d; for (const n of Q.npcs || []) if (n.y !== undefined) n.y += d; }
    if (Live.on && !SceneSpace.at(p.x, p.z)) {
      const R = 175, by = q => !q.liveC && Math.abs(q.x - p.x) < R && Math.abs(q.z - p.z) < R && built(q.x, q.z), fix = q => { q.liveC = 1; if (Live.paved(q.x, q.z)) Live.curb(q); };
      let n = 0; const go = l => { for (const q of l) if (n < 6 && by(q)) { fix(q); n++; } }; go(ENTS); go(DOCKS); for (const s of nearbyStops(p.x, p.z, R, 'curb')) if (s.sp) go(s.sp);
      if (n > 5 && a[0] !== 90) return; // the rest first, then their models
    }
    return near.call(this, p, ...a);
  };
  /* dev mode: the new city's own places beside the game's */
  if (Live.want) { const pl = DevUI.places; let done = null; DevUI.places = function (...a) { const l = pl.apply(this, a); if (!Live.on || done === l) return l; done = l; for (const q of Rebuild.starts) if (!(q[5] > 100) && !l.some(p => p.n === q[0])) l.push({ c: 'New city', n: q[0], s: '', x: q[1], z: q[2], a: q[4], f: q[0].toLowerCase() }); return l; }; }
  const hurt = Hero.hurt; Hero.hurt = n => Live.on ? Game.hurt(n, 1) : hurt(n);
}
