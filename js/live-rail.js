/* live-rail.js: the game on the 1:1 city's own railways.
   The trains, trolleys and stations are the city's: js/metro.js (the El), js/trains.js (every other line), js/stations.js and js/operator.js (driving). The game's own
   ones are not drawn here. This file ties the game's lines and stops (LN, STOPS) to them, so the trip planner, stamps, line bosses, fights, friends, jobs and saves go on:
   match() finds the city's stop for each of the game's, on foot in a station `here` is the stop you are at, and aboard Game.T is a stand-in for the train you are in, with
   Game.mode 'train' as ever. While the game's step runs, Game.P is the place inside the car; the rest of the time it is the place in the city (local, world).
   Lines the player builds with SEPTA+ have no track in this city and keep the original's trains. */
'use strict';
const LiveRail = {
  /* the city's services for each of the game's lines */
  SERVICE: { B: ['B1'], B2: ['B2'], B3: ['B3'], P: ['PATCO'], M: ['M1'], G: ['G1'], GR: ['G1'], T1: ['T1'], T2: ['T2'], T3: ['T3'], T4: ['T4'], T5: ['T5'], D1: ['D1'], D2: ['D2'], PAO: ['PAO-LAN'], LAN: ['PAO-LAN'], NOR: ['WIL-NOR'], WIL: ['WIL-NOR'], AIR: ['AIR-WAR'], WAR: ['AIR-WAR'], MED: ['MED-WTR'], WTR: ['MED-WTR'], CHW: ['CHW-FOX'], FOX: ['CHW-FOX'], TRE: ['TRE-CHE'], CHE: ['TRE-CHE'], CYN: ['CYN'] },
  on: false, here: null, w: { x: 0, y: 0, z: 0 },
  norm: s => s.toLowerCase().replace(/[–—]/g, '-').replace(/\b(septa|amtrak|gray|station|transit center|line|street|st|avenue|ave|av|road|rd|lane|ln|th|south)\b/g, '').replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/saint|\bst\.?/g, '').replace(/[^a-z0-9]/g, ''),
  alike(a, b) { a = this.norm(a); b = this.norm(b); return a === b || a.length > 4 && b.length > 4 && (a.startsWith(b) || b.startsWith(a)); }
};
{
  const P = Game.P, _a = V3(), wrap = (o, k, f) => { const old = o[k]; o[k] = function (...a) { return f.call(this, old, ...a); }; };
  const lines = new Map(); // service id -> the game's lines on it
  const R = LiveRail; let inside = false, frame9 = null, back = null, look = 0, seen = null, crowd = null, held = false, swift = 1, stand = null;
  const service = id => Trains.plans.find(q => q.id === id), ride = () => Metro.ride || Trains.ride;
  const point = s => s.el !== undefined ? Metro.at(Metro.stations[s.el].s, 0) : RailPlan.at(s.q.runs[s.s.run], s.s.s);
  Object.assign(R, {
    /* ---------- the game's stops and the city's ---------- */
    match() {
      for (const id in LN) {
        const l = LN[id], S = [], all = id === 'L' ? Metro.stations.map((s, i) => ({ el: i, name: s.name })) : (this.SERVICE[id] || []).flatMap(k => { const q = service(k); if (!q) return []; if (!lines.has(k)) lines.set(k, []); lines.get(k).push(l); return q.stops.map(s => ({ q, s, name: s.name })); });
        if (!all.length) continue; l.now = new Map();
        for (const v of all) { const p = point(v); v.x = p[0]; v.y = p[1]; v.z = p[2]; const d = q => Math.hypot(q.x - v.x, q.z - v.z); let b = null, bd = 1e9; for (const q of l.st) { const e = d(q), c = this.alike(q.name, v.name) ? e < 900 ? e / 10 : 1e9 : e < 130 ? e + 100 : 1e9; if (c < bd) { bd = c; b = q; } } if (b) { l.now.set(v.el ?? v.s.k, b); (b.nows || (b.nows = [])).push(v); S.push(b); } }
        for (const st of l.st) { if (!st.nows) { st.closed = 1; st.gone = 1; continue; } st.now = st.nows.reduce((a, b) => Math.hypot(b.x - st.x, b.z - st.z) < Math.hypot(a.x - st.x, a.z - st.z) ? b : a); }
        for (const st of l.st) if (st.now) { st.x = st.now.x; st.z = st.now.z; if (st.sp) for (const d of [1, -1]) { const v = st.nows.find(v => this.way(l, v) === d), p = v && this.beside(v); if (p) Object.assign(st.sp[d > 0 ? 0 : 1], p, { liveC: 1 }); } }
      }
      StopGrid.rebuild();
    },
    /* which way along the game's line a train goes that calls here */
    way(l, v) { if (v.el !== undefined) return 0; const n = v.q.stops.length, i = l.now.get(v.s.k)?.i; for (let k = 1; k < 6; k++) { const s = v.q.stops[(v.s.k + k) % n]; if (s.run !== v.s.run) break; const b = l.now.get(s.k); if (b && b.i !== i) return Math.sign(b.i - i); } for (let k = 1; k < 6; k++) { const s = v.q.stops[(v.s.k - k + n) % n]; if (s.run !== v.s.run) break; const b = l.now.get(s.k); if (b && b.i !== i) return Math.sign(i - b.i); } return 0; },
    /* the curb where a trolley opens its doors */
    beside(v) { const o = Trains.pose(v.q, { r: v.s.run, s: v.s.s }, 0), d = (v.s.side || 1) * (v.q.spec.W / 2 + 1); return { x: o.x + Math.cos(o.yaw) * d, z: o.z - Math.sin(o.yaw) * d }; },
    station: v => v.el !== undefined ? Metro.stations[v.el] : Stations.list[v.s.id],
    /* where the stairs of a station meet the street; ry points down the stairs, as at the original entrances */
    mouth(st) { const a = this.mouths(st); return a?.length ? a.reduce((p, q) => Math.hypot(q.x - st.x, q.z - st.z) < Math.hypot(p.x - st.x, p.z - st.z) ? q : p) : null; },
    mouths(st) {
      const v = st.now, T = this.station(v), a = []; if (!T) return null;
      if (v.el !== undefined) for (const q of T.stairs) { if (!q.street) continue; const e = q.street > 0 ? q.b : q.a, d = Math.sign(e - (q.street > 0 ? q.a : q.b)), m = (q.v0 + q.v1) / 2, p = Metro.at(e + d * 1.1, m), r = Metro.at(e - d, m); a.push({ x: p[0], z: p[2], ry: Math.atan2(r[0] - p[0], r[2] - p[2]) }); }
      else for (const q of T.st || []) if (q.kind === 's' || !T.u && q.kind !== 'i') { const up = q.kind === 's' ? 1 : Math.abs((Rebuild.surface(q.x1, q.z1) ?? 0) - q.y1) < Math.abs((Rebuild.surface(q.x0, q.z0) ?? 0) - q.y0) ? 1 : -1, x = up > 0 ? q.x1 : q.x0, z = up > 0 ? q.z1 : q.z0; a.push({ x: x + q.tx * up * 1.1, z: z + q.tz * up * 1.1, ry: Math.atan2(-q.tx * up, -q.tz * up) }); }
      if (!a.length) { const p = this.spot(st); if (p) a.push({ x: p.x, z: p.z, ry: p.yaw }); }
      return a;
    },
    /* a place to stand on its platform */
    spot(st, o = 12, pi = 0, to) {
      const v = to || st.now; if (!v) return null; if (v.el !== undefined) { const p = Metro.spot(v.el, null, o); return { x: p[0], y: p[1], z: p[2], yaw: 1.41 }; }
      const T = Stations.list[v.s.id]; if (!T?.P.length) { const p = this.beside(v); return { ...p, y: Rebuild.surface(p.x, p.z) ?? v.y, yaw: 0 }; }
      const p = to ? T.P.reduce((a, b) => Math.min(...b.c.map(c => Math.hypot(c[0] - v.x, c[1] - v.z))) < Math.min(...a.c.map(c => Math.hypot(c[0] - v.x, c[1] - v.z))) ? b : a) : T.P[pi % T.P.length], n = p.c.length, i0 = to ? p.c.reduce((a, c, k) => Math.hypot(c[0] - v.x, c[1] - v.z) < Math.hypot(p.c[a][0] - v.x, p.c[a][1] - v.z) ? k : a, 0) : Math.round((n - 1) / 2 + o / 6), i = n > 2 ? clamp(i0, 1, n - 2) : clamp(i0, 0, n - 1) /* never on its very end */, q = p.c[i], r = p.c[Math.min(n - 1, i + 1)], a = p.c[Math.max(0, i - 1)], ry = Math.atan2(a[1] - r[1], r[0] - a[0]), d = p.isl ? p.w[i] / 2 - .9 : p.g * -.5; return { x: q[0] + Math.sin(ry) * d, y: q[2] + p.up, z: q[1] + Math.cos(ry) * d, yaw: ry - Math.PI / 2 };
    },
    doors() { for (const e of ENTS) if (e.st.now) { e.now = 1; e.liveC = 1; const m = this.mouth(e.st); if (m) Object.assign(e, m, { sd: 1 }); } for (let i = ENTS.length - 1; i >= 0; i--) if (ENTS[i].st.gone) ENTS.splice(i, 1); },

    /* ---------- inside the car, and out in the city ---------- */
    local() { const r = ride(); if (inside || !this.on || !r) return; this.w.x = P.x; this.w.y = P.y; this.w.z = P.z; this.w.yaw = P.yaw; frame9 = r.pose.yaw; P.x = r.w; P.z = r.u; P.y = Math.max(0, Hero.lift || 0); P.yaw -= frame9; inside = true; },
    world() {
      const r = ride(); if (!inside) return; inside = false; P.yaw += frame9; if (!r) { P.x = this.w.x; P.y = this.w.y; P.z = this.w.z; return; }
      const hop = P.y; r.w = P.x; r.u = P.z; const o = r.pose, c = Math.cos(o.yaw), s = Math.sin(o.yaw); P.x = o.x + r.w * c + r.u * s; P.z = o.z - r.w * s + r.u * c; P.y = o.y - Math.sin(o.pitch) * r.u + hop;
    },
    out(f) { if (!inside) return f(); this.world(); try { return f(); } finally { this.local(); } },
    /* room to walk in this car: half width, front and back */
    room() { const r = ride(); if (Metro.ride) return [1, r.i ? -7.6 : -6.6, r.i === 5 ? 6.6 : 7.6]; const s = r.q.spec, f = s.L / 2 - .8; return [s.W / 2 - .45, r.i ? -f : -s.L / 2 + 2.4, r.i === r.q.cars - 1 ? s.L / 2 - 2 : f]; },
    /* ---------- getting on and off ---------- */
    begin() {
      const r = ride(), g = new T3.Group(); g.rotation.order = 'YXZ'; W.scene.add(g); this.on = true; back = Game.space; this.leave();
      const T = stand = Game.T = { live: 1, grp: g, car: { root: g, parts: { led: { cv: document.createElement('canvas') }, doors: [] } }, riders: [], dir: 1, v: 0, s: 0, doors: 1, side: 1, state: 'dwell', at: null, next: null }; T.car.parts.led.cv.width = 512; T.car.parts.led.cv.height = 40; T.cars = [T.car]; T.i = r.i;
      this.line(T); this.pose(); Game.mode = 'train'; Game.st = null; Hail.clear(); Game.setSpace({ type: 'train', parent: g, floor: 0, collide: q => { const [w, a, b] = this.room(); q.x = clamp(q.x, -w, w); q.z = clamp(q.z, a, b); } }); this.fill(T); const S = Game.save; S.stats.rides++; S.modes[T.old.kind] = 1; Snd.style = Game.songFor(T.old); Game.legs = Game.legs || 0; T.state = this.state(T)?.at === undefined ? 'run' : 'dwell';
      const was = inside; if (!was) this.local(); Mates.place(); Game.coins(); if (!was) this.world(); Game.reguide(); UI._s = ''; UI.strip(); if (S.tut === 1) { S.tut = 2; setTimeout(() => UI.toast('Walk to the front of the first car', 'Best seat in the city, and you can drive from there. C takes photos, F speeds things up.', 5), 1500); }
    },
    /* the ride is over: the place in the city stays */
    end() {
      if (!this.on) return; const T = stand; this.world(); this.on = false; if (Operator.on) Operator.leave(); if (Combat.on) { const f = Combat.o.onLose; Combat.end(true); if (f) f(); } Game.pend = null; Mates.a.forEach(m => m.m.removeFromParent()); if (Game.coin) { Game.coin.forEach(c => disposeTree(c.m)); Game.coin = null; }
      if (Me.G?.parent === T.grp) Me.G.removeFromParent(); W.cam.removeFromParent(); (back?.parent || W.group).add(W.cam); disposeTree(T.grp); Game.T = null; Game.mode = 'street'; Game.space = back || Game.streetSpace(); Snd.style = 'hub'; Snd.train(0, 0); W.rain.material.uniforms.inside.value = 0; UI._s = ''; look = 0;
    },
    stepped() { const S = Game.save.stats; this.end(); Snd.play('step'); Mates.place(); this.find(1); Game.reguide(); UI.strip(); Game.store(); S.stops9 = (S.stops9 || 0) + 1; },
    /* somebody else moves the player: off the train first */
    drop() { if (this.on) this.end(); Metro.reset(); Stations.reset(); Trains.reset(); this.leave(); },
    pose() { const o = ride()?.pose, g = Game.T?.grp; if (!o || !g) return; g.position.set(o.x, o.y, o.z); g.rotation.set(o.pitch || 0, o.yaw, 0); g.updateMatrixWorld(true); },
    /* the city moved the player (or not): follow */
    sync() {
      const r = ride(); if (r && !this.on && Game.mode === 'street') this.begin(); else if (!r && this.on) { this.stepped(); return; } if (!this.on) return;
      this.pose(); const T = Game.T; if (T.i !== r.i || T.r !== (r.r ?? r.dir)) { if (T.r === (r.r ?? r.dir)) this.fill(T, 1); T.i = r.i; T.r = r.r ?? r.dir; const was = inside; if (!was) this.local(); Mates.place(); if (!was) this.world(); }
    },
    /* people in the car you are in */
    fill(T, again) {
      T.riders.forEach(r => disposeTree(r.m)); T.riders = []; if (Combat.on || Final.on) return; const [w, a, b] = this.room(), n = 3 + Math.floor(5 * Hours.walk(W.day, 'cc')); T.r = ride().r ?? ride().dir;
      for (let i = 0; i < n; i++) { const m = person({ seed: Math.floor(Math.random() * 9e4), pose: 'stand', lod: 0 }), sd = i % 2 ? 1 : -1; m.position.set(sd * (w - .12), 0, lerp(a + 1.6, b - .8, (i + .5) / n) + rnd(-.4, .4)); m.rotation.y = -sd * Math.PI / 2 + rnd(-.5, .5); T.grp.add(m); T.riders.push({ m, slot: sd, stand: 1, y0: m.rotation.y, line: pick(Math.random() < .55 && LINESAY[T.old.id] || SAY) }); }
    },
    /* ---------- where the train is on the game's line ---------- */
    where() {
      if (Metro.ride) { const p = Metro.trains.find(q => q.k === Metro.ride.k); if (!p) return null; const at = p.stop, d = p.dir; let n = at; if (at === undefined) { n = null; Metro.stations.forEach((s, i) => { if ((s.s - p.s) * d > 0 && (n === null || (Metro.stations[n].s - s.s) * d > 0)) n = i; }); } else n = at + d; const L = Metro.stations; if (n !== null && !L[n]) n = null; return { v: p.v || 0, open: p.open || 0, side: p.sx || 1, at, next: n, step: (k, e) => L[k + e * d] ? k + e * d : null, name: k => L[k].name, far: n === null ? 1e3 : Math.abs(L[n].s - p.s) }; }
      const { q, o } = Trains.ride, N = q.stops.length, at = o.stop?.k, n = o.stop ? (o.stop.final ? null : o.stop.next?.k ?? null) : ((o.x || q).stops.find(s => !s.pass && s.run === o.r && s.s > o.s) || q.stops[0]).k, same = (a, b) => q.stops[a].run === q.stops[b].run || q.two === false;
      return { v: o.v || 0, open: o.open || 0, side: o.stop?.side || 1, at, next: n, step: (k, e) => { const j = (k + e + N) % N; return same(k, j) ? j : null; }, name: k => q.stops[k].name, far: n === null ? 1e3 : Math.max(0, q.stops[n].s - o.s) };
    },
    /* which of the game's lines this is now: a train runs through from one to another */
    line(T) {
      const w = this.where(), C = Metro.ride ? [LN.L] : lines.get(Trains.ride.q.id) || []; if (!w) return; const has = l => [w.next, w.at].filter(k => k !== null && k !== undefined).reduce((n, k) => n + (l.now?.has(k) ? 1 : 0), 0);
      const want = Game.guide?.line || T.old; let b = null, bn = -1; for (const l of C) { const n = has(l) + (l === want ? .5 : 0); if (n > bn) { bn = n; b = l; } }
      if (b && b !== T.old) { T.old = b; Game.line = b; T.line = Object.create(b, { street: { value: false } }); T.at = T.next = null; }
    },
    /* the stand-in's stops, doors and speed */
    state(T) {
      const w = this.where(); if (!w) return null; this.line(T); const M = T.old.now, mapped = (k, e) => { for (let n = 0; k !== null && k !== undefined && n < 8; n++) { const q = M.get(k); if (q) return q; k = w.step(k, e); } return null; };
      const at = w.at !== undefined ? M.get(w.at) : null, nx = mapped(w.next, 1), pv = w.at !== undefined ? mapped(w.at, -1) : w.next === null ? null : mapped(w.step(w.next, -1), -1);
      T.v = held ? T.v * .9 : w.v; T.doors = w.open; T.side = w.side; if (nx && pv && nx !== pv) T.dir = Math.sign(nx.i - pv.i); T.last = pv || T.last; T.at = w.at !== undefined ? at : null; T.next = T.at ? null : nx; T.stop = w.at !== undefined ? w.name(w.at).replace(/^Gray | (Septa|Amtrak)$/g, '') : null; T.up = nx; if (!T.at && !T.next) T.at = pv || T.last || T.old.st.find(q => q.now); T.s = (T.at || T.next).s; T.far = w.far; return w;
    },
    drive(dt) {
      const G = Game, T = G.T, S = G.save, was = T.state, w = this.state(T); if (!w || was === 'final') return; const stopped = w.at !== undefined; T.state = stopped ? 'dwell' : 'run'; S.stats.dist += T.v * swift * dt; if (Operator.on && G.pend && !G.pend.boss) G.pend = null;
      if (stopped && was === 'run') { T.ann = 0; G.reguide(); UI._s = ''; UI.strip(); G.store(); }
      if (!stopped && was === 'dwell') { G.legs++; if (w.next !== null) { Snd.say('Next stop, ' + w.name(w.next).replace(/[–-]/g, ' ') + '.', { cut: false }); } G.reguide(); UI._s = ''; UI.strip(); if (G.legs % 2) G.coins(); G.leg(T); }
      if (!stopped && !T.ann && T.next && w.far < 320) { T.ann = 1; const h = HUBS.find(q => q.st === T.next); if (h && !S.stamps[h.id]) UI.toast('Next stop: ' + h.name, T.next.name, 3.4); }
    },
    keys() { const k = Inp.k, s = new Set(), m = { w: 'KeyW', arrowup: 'KeyW', s: 'KeyS', arrowdown: 'KeyS', ' ': 'Space', f: 'KeyF' }; for (const c in m) if (k.has(c)) s.add(m[c]); if (Inp.stick.y < -.25) s.add('KeyW'); if (Inp.stick.y > .25) s.add('KeyS'); return s; },
    /* How much faster than the player the trains run. A fight holds the train outside the next station, as it always did. */
    pace(dt) {
      const k = this.keys(), f = this.on && k.has('KeyF') && !Combat.on && !Final.on; if (f && !this.f9) Operator.press(); if (!f && this.f9) Operator.lift(); this.f9 = f; if (!f) k.delete('KeyF');
      swift = Operator.tick(dt, k, false, false, dt); held = false; if (this.on && (Combat.on || Final.on) && Game.T.state !== 'dwell') { const h = clamp(((Game.T.far ?? 1e3) - 30) / 140); held = h < .05; swift = held ? 0 : h; } if (this.on && Learn.ride) swift *= Learn.hold9(dt, Game.T); if (this.on && Game.T.state === 'dwell' && (Combat.on || Game.T.stop9)) swift = 0; return swift;
    },
    walk(dt, f, r, run) { if (Operator.on) { Operator.update(dt * swift, this.keys()); return; } if (this.on && (Combat.on || Final.on)) { const q = ride(), [w, a, b] = this.room(); q.w = clamp(q.w, -w, w); q.u = clamp(q.u, a, b); } Hero.walk(dt, f, r, run); },

    /* ---------- in the stations, on foot ---------- */
    find(now) {
      if (!Live.on || Game.mode !== 'street' || Game.veh || this.on) { this.leave(); return; } const T = Stations.on || Metro.on; let a = [];
      if (Stations.on) a = STOPS.filter(q => q.now?.s && Stations.list[q.now.s.id] === T || q.nows?.some(v => v.s && Stations.list[v.s.id] === T)); else if (Metro.on) { const q = Metro.locate(P.x, P.z); if (q) { const st = Metro.stations.reduce((m, s) => Math.abs(s.s - q.s) < Math.abs(m.s - q.s) ? s : m); a = STOPS.filter(s => s.now?.el === st.id); } }
      if (!a.length) { this.leave(); return; } if (seen === T && this.here && a.includes(this.here) && !now) return; const first = !this.here || !a.includes(this.here); seen = T; this.all = a; if (first) { this.here = a[0]; this.people(); }
      const g = Game.goalOf(); let b = a[0], bc = 1e9; if (g && a.length > 1) for (const q of a) { Trip.run({ st: q }); const e = g.st && g.x === undefined ? { c: Trip.D[g.st.g] } : Trip.to(g.x, g.z); if (e.c < bc) { bc = e.c; b = q; } } this.here = b; Game.line = b.line; Game.reguide(); if (first) Snd.style = Game.songFor(b.line);
    },
    leave() { if (this.here) { this.here = null; if (Game.mode === 'street' && !this.on) { Snd.style = 'hub'; Game.sT = 0; } } seen = null; if (crowd) { disposeTree(crowd.G); if (crowd.S) disposeTree(crowd.S.grp); crowd = null; } },
    /* people who wait on the platform */
    people() {
      if (crowd) disposeTree(crowd.G); crowd = { G: new T3.Group(), a: [] }; W.scene.add(crowd.G); const n = 3 + Math.floor(6 * Hours.walk(W.day, 'cc'));
      for (let i = 0; i < n; i++) { const q = this.spot(this.here, rnd(-34, 34), i); if (!q) break; const m = person({ seed: Math.floor(Math.random() * 9e4), pose: 'stand', lod: 0 }); m.position.set(q.x, q.y, q.z); m.rotation.y = Math.random() * TAU; crowd.G.add(m); crowd.a.push({ m, line: pick(Math.random() < .55 && LINESAY[this.here.line.id] || SAY) }); }
    },
    /* run something that asks for the game's platform mode, with a platform's own axes if it needs them */
    as(f, axes) {
      const G = Game; if (!this.here) return f(); const st = this.here, was = [G.mode, G.st, G.line, G.S], p = [P.x, P.y, P.z]; G.mode = 'platform'; G.st = st; G.line = st.line; if (axes) { const S = this.axes(); G.S = S; const q = S.grp.worldToLocal(V3(P.x, P.y, P.z)); P.x = q.x; P.y = q.y; P.z = q.z; }
      try { return f(); } finally { [G.mode, G.st, G.line, G.S] = was; if (axes) [P.x, P.y, P.z] = p; }
    },
    axes() { if (crowd.S && crowd.st === this.here) return crowd.S; if (crowd.S) disposeTree(crowd.S.grp); const q = this.spot(this.here, 0), grp = new T3.Group(); grp.rotation.y = q.yaw; grp.position.set(1.2, 0, -4.8).applyEuler(grp.rotation).multiplyScalar(-1).add(q); /* what is let into the platform lies at 1.2, -4.8 */ W.scene.add(grp); grp.updateMatrixWorld(true); crowd.st = this.here; return crowd.S = { st: this.here, grp, ph: 0, ppl: [], lines: [] }; },
    /* onto the platform of a stop, from anywhere */
    put(st, to) { const g = Game.guide; if (!to && g?.dir && g.line === st.line) to = st.nows.find(v => this.way(st.line, v) === g.dir); const q = this.spot(st, 12, 0, to), T = this.station(st.now); Game.toStreet(q.x, q.z, q.yaw, { full: false, at: st.now.el !== undefined || T?.P.length ? q : null }); Game.line = st.line; look = 0; },
    /* a train at this platform with its doors open, close enough to step into */
    door() {
      let b = null, bd = 3.4; const test = (p, k, W2, L, id) => { p.cars.forEach((o, i) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), a = P.x - o.x, e = P.z - o.z, w = a * c - e * s, u = a * s + e * c; if (Math.abs(o.y - P.y) > 1.3 || Math.sign(w) !== p.sx || Math.abs(u) > L / 2 - 1.2) return; const d = Math.abs(w) - W2; if (d < bd && d > -.5) { bd = d; b = { k, i, w: Math.sign(w) * (W2 - .55), u, id, p }; } }); };
      for (const p of Trains.now) if (p.o.open > .75) test(p, p.k, p.q.spec.W / 2, p.q.spec.L, p.q.id); for (const p of Metro.trains) if (p.open > .8) test(p, p.k, 1.55, 16.6); return b;
    },
    board(b) { if (!(b.id ? Trains.aboard(b.id, b.k) : Metro.aboard(b.k))) return; const r = ride(); r.i = b.i; r.w = b.w; r.u = b.u; r.pose = b.p.cars[b.i]; const o = r.pose, c = Math.cos(o.yaw), s = Math.sin(o.yaw); P.x = o.x + r.w * c + r.u * s; P.z = o.z - r.w * s + r.u * c; P.y = o.y; this.sync(); },
    to(b) { return b.id ? b.p.to.replace(/ (Septa|Amtrak)$/, '') : (n => Metro.stations[b.p.stop === (b.p.dir > 0 ? n : 0) ? n - b.p.stop : b.p.dir > 0 ? n : 0].name)(Metro.stations.length - 1); },
    alight() { this.world(); const r = ride(), T = Game.T, o = r.pose, d = T.side; for (let n = 0; n < 60 && ride(); n++) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), q = r.u, near = Metro.ride ? [-2, 6.2].map(v => r.i === 5 ? -v : v) : r.q.spec.doors.flatMap(v => [v, -v]), u = near.reduce((a, b) => Math.abs(b - q) < Math.abs(a - q) ? b : a), v = clamp(u - q, -.3, .3), w = Math.abs(v) < .28 ? d * .3 : 0; const go = Metro.ride ? Metro : Trains; go.move(w * c + v * s, -w * s + v * c); } if (ride()) { // something stands in the way out: the nearest free spot beside the car
      const c = Math.cos(o.yaw), s = Math.sin(o.yaw), W2 = Metro.ride ? 1.55 : r.q.spec.W / 2; let hit = null;
      for (const w of [.7, 1.2, 1.8, 2.6, 3.4]) for (const e of [d, -d]) for (const u of [r.u, 0, 3, -3, 6, -6]) if (!hit) { const x = o.x + e * (W2 + w) * c + u * s, z = o.z - e * (W2 + w) * s + u * c, f = Rebuild.footing(x, z, o.y + .3, 2); if (f && Math.abs(f.y - o.y) < 1.8 && !solidAt(x, z, .3)) hit = f; }
      if (!hit) { UI.toast('No room to step off here', 'Try the other door, or the next stop.', 1.8); this.local(); return; } Metro.reset(); Trains.reset(); Object.assign(P, { x: hit.x, y: hit.y, z: hit.z }); Rebuild.settle(hit); Hero.begin(); Hero.end(); }
      this.sync(); },
    /* dev mode and tests: into a moving train of a line, then f */
    async hop(id, f, train) { const s = this.SERVICE[id]?.[0], el = id === 'L', p = el ? Metro.pick() : Trains.pick(s, train); if (!p) return false; this.drop(); const n = Live.hold = (Live.hold || 0) + 1; try { await Geography.near(p.x, p.z); Rebuild.fill({ x: p.x, y: 0, z: p.z }); el ? Metro.aboard(p.k) : Trains.aboard(s, p.k); Metro.ride ? Metro.update(0, P) : Trains.update(0, P); Hero.begin(); Hero.end(); this.sync(); } finally { if (n === Live.hold) Live.hold = 0; } let k = 0; const go = () => { if (!this.on || ++k > 200) return; if (Game.T.state === 'run' && !UI.open && !UI.fading) f?.(); else setTimeout(go, 250); }; go(); return this.on; },
    crowd: () => crowd, get swift() { return swift; }, get inside() { return inside; }
  });

  /* ---------- the game's own functions, on these rails ---------- */
  const G = Game, live = st => Live.on && !!st?.now;
  wrap(G, 'move', function (old, dt) { if (!Live.on) return old.call(this, dt); R.world(); old.call(this, dt); if (!Under()) R.sync(); if (R.on) { const T = this.T, c = W.cam; T.grp.updateMatrixWorld(true); c.updateMatrixWorld(true); const m = T.grp.matrixWorld.clone().invert().multiply(c.matrixWorld); T.grp.add(c); m.decompose(c.position, c.quaternion, c.scale); c.rotation.setFromQuaternion(c.quaternion, 'YXZ'); R.local(); } else if ((look -= dt) < 0) { look = .3; R.find(); } });
  wrap(G, 'step', function (old, dt) { if (Live.on && R.on) R.local(); try { old.call(this, dt); } finally { R.world(); } });
  wrap(G, 'onKey', function (old, k) { if (Live.on && R.on) { if (Operator.on && k === 'h') { Snd.play('horn'); return; } if (Operator.on && /^[qxvcngr0-9]$/.test(k)) return; R.local(); } try { old.call(this, k); } finally { R.world(); } });
  wrap(G, 'drive', function (old, dt) { if (this.T?.live) R.drive(dt); else old.call(this, dt); });
  wrap(G, 'world', function (old, dt) {
    if (!R.on) return old.call(this, dt);
    R.out(() => { this.mode = 'street'; try { old.call(this, dt); } finally { if (this.mode === 'street' && R.on) this.mode = 'train'; } });
    const under = Trains.ride ? Trains.under : (Rebuild.surface(R.w.x, R.w.z) ?? -1e3) > R.w.y + 2, u = W.rain.material.uniforms; Snd.train(held ? 0 : clamp(this.T.v * swift / 26), under ? 1 : 0, true); Snd.ambience(0); u.inside.value = 1; u.inv.value.copy(this.T.grp.matrixWorld).invert();
  });
  wrap(G, 'arena', function (old) { if (!this.T?.live) return old.call(this); const [w, a, b] = R.room(), x = w - .1; return { x0: -x, x1: x, z0: a, z1: b, spawn: () => V3(rnd(-x, x) * .6, 0, Math.random() < .5 === this.P.z < 0 ? b - .3 : a + .3) }; });
  wrap(G, 'mapPos', function (old) { if (!R.on) return old.call(this); const w = inside ? R.w : P; return { x: w.x, z: w.z, a: inside ? P.yaw + frame9 : P.yaw }; });
  wrap(G, 'encounter', function (old) { if (this.T?.live && Operator.on) Operator.leave('Trouble in the car.'); return old.call(this); });
  wrap(G, 'stepOff', function (old) { if (this.T?.live) R.alight(); else old.call(this); });
  wrap(G, 'startFinal', function (old) {
    if (!this.T?.live) return old.call(this); if (Final.on || this.mode !== 'train') return; if (Operator.on) Operator.leave();
    UI.fade(() => { const T = this.T; if (!T?.live) return; T.riders.forEach(r => disposeTree(r.m)); T.riders = []; T.state = 'final'; W.day = .735; W.weather = 'clear'; this.save.ice = this.maxIce(); this.save.hp = this.maxHp(); Final.start(T.grp); const [, a, b] = R.room(), r = Metro.ride; if (r) { r.w = 0; r.u = clamp(0, a, b); } UI.goal('<b>Aim for his headlights.</b> Get out of the red circles, or jump.'); UI.hud(); setTimeout(() => UI.say('Gridlock', 'ALL THOSE STAMPS. ALL THAT… LOOKING OUT THE WINDOW. YOU SHOULD BE IN A CAR. WITH ME. FOREVER.'), 900); }, 'The ground is shaking…', .6);
  });
  wrap(G, 'nap', function (old) {
    if (!this.T?.live) return old.call(this); const T = this.T, l = T.old; if (Combat.on || Final.on || Operator.on) return; if (T.state !== 'run' || !T.next) { UI.toast('Wait till we’re moving', 'You can’t nap at the platform.', 1.8); return; }
    const a = []; for (let i = T.next.i + T.dir; l.st[i]; i += T.dir) if (!l.st[i].closed) a.push(l.st[i]); if (!a.length) { UI.toast('Last stop’s next', 'No time for a nap.', 1.8); return; }
    UI.card(`<h2>Rest your eyes till…</h2><p class="dim">You’ll wake up just before your stop. Usually.</p><div class="list">${a.map(q => { const h = HUBS.find(h => h.st === q); return `<button data-i="${q.i}">${esc(q.name)}${h ? `<em>${esc(h.name)}</em>` : ''}</button>`; }).join('')}</div><div class="row"><button id="nx">Stay awake</button></div>`);
    $('nx').onclick = () => UI.card(null); $('card').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const st = l.st[+b.dataset.i]; UI.card(null); UI.fade(() => R.sleep(st), 'zzz… next thing you know…', .5); });
  });
  /* the clock of all trains runs on until this one is about to call at st */
  R.sleep = async function (st) {
    const run = Metro.ride ? Metro : Trains; let n = 0; while (this.on && n++ < 60) { const w = this.where(); if (w.at === undefined && w.next !== null && Game.T.old.now.get(w.next) === st) break; const d = run.due(); if (!d) break; const k = w.at === undefined && w.next !== null ? d + 1 : Math.max(1, d - 12); Trains.advance(k); Metro.advance(k); run.update(0, P); this.sync(); if (this.on) this.state(Game.T); }
    W.day = (W.day + .012) % 1; const h = Live.hold = (Live.hold || 0) + 1; try { await Geography.near(P.x, P.z); Rebuild.fill({ x: P.x, y: 0, z: P.z }); } finally { if (h === Live.hold) Live.hold = 0; } if (this.on) { Game.T.state = 'run'; Game.reguide(); UI._s = ''; UI.strip(); if (Math.random() < .28 && Game.count() > 0) Game.pend = { t: .8 }; }
  };
  wrap(G, 'toStreet', function (old, x, z, yaw, o) { if (Live.on) { R.drop(); R.aim = o?.at || null; } return old.call(this, x, z, yaw, o); });
  wrap(G, 'toPlatform', function (old, st, ...a) { if (!live(st)) { if (Live.on) R.drop(); return old.call(this, st, ...a); } if (Steal.w) Steal.stop(); if (Miss.on && !Miss.on.rail && (this.veh || Miss.on.race || Miss.on.test)) Miss.fail('You took the train instead. Respect.'); if (this.veh) Drive.off(1); Home.in = null; R.put(st); });
  wrap(G, 'enterHub', function (old, h) { if (Live.on) { UI.fade(() => { R.drop(); const f = UI.fade; UI.fade = g => g(); try { old.call(this, h); } finally { UI.fade = f; } }, `<small>NJ Transit Atlantic City Line</small>${esc(h.name)}`, .5); } else old.call(this, h); });
  wrap(G, 'store', function (old) { if (!R.on || this.noSave) return old.call(this); R.out(() => { this.mode = 'street'; try { old.call(this); } finally { this.mode = 'train'; } }); });
  /* what to do next, said for the platform or the train you are in; the arrow points to a real place */
  wrap(G, 'reguide', function (old) {
    if (!Live.on || UI.guiding9) return old.call(this); if (R.on) return R.out(() => old.call(this)); if (!R.here || this.mode !== 'street') return old.call(this); const st = R.here; R.as(() => old.call(this)); const g = this.guide; if (!g) return; g.off ||= st;
    if (g.x?.now) { const m = g.x.ent || g.x; g.wx = m.x; g.wz = m.z; } else if (g.exit) { g.wx = st.ent?.x ?? st.x; g.wz = st.ent?.z ?? st.z; } else if (g.dir) { const v = st.nows.find(v => R.way(st.line, v) === g.dir) || st.now; g.wx = v.x; g.wz = v.z; }
  });
  wrap(Cab, 'take', function (old) { if (G.T?.live) R.out(() => Operator.take()); else old.call(this); });
  wrap(Learn, 'upd', function (old, dt) { if (R.here && G.mode === 'street') R.as(() => old.call(this, dt)); else old.call(this, dt); });
  wrap(Dev, 'leave', function (old, ...a) { if (Live.on) R.drop(); return old.apply(this, a); });
  wrap(DevUI, 'ride', function (old, l, f) { if (!Live.on || !(l === 'L' || R.SERVICE[l])) return old.call(this, l, f); if (this.busy()) return; this.stop(); Dev.setFly(0); if (G.veh) Drive.off(1); R.hop(l, f); });
  /* prompts */
  INTER.push((add, a, mode) => {
    if (R.on) { a.splice(0); if (Combat.on || Final.on || UI.fading) return; const T = G.T, r = ride(); if (Operator.on) { a.push([0, 'Hand the controls back', () => R.out(() => Operator.leave('Thanks for the ride.'))]); return; } if (T.state === 'dwell' && T.doors > .75) a.push([.4, 'Step off' + (T.stop ? ' at ' + T.stop : ''), () => R.alight()]); if (r.i === 0 && P.z < R.room()[1] + 2.6) a.push([.3, `Drive this ${T.old.kind === 'tram' ? 'trolley' : 'train'}`, () => R.out(() => Operator.take())]); Mates.a.forEach(f => !f.pet && add(f.x, f.z, 1.3, 'Talk to ' + FRIENDS[f.id].name, () => QUEST[f.id](1))); T.riders.forEach(q => add(q.m.position.x, q.m.position.z, 1.15, 'Talk', () => G.talk(q.m, q.line))); return; }
    if (mode !== 'street' || !Live.on || G.veh || Combat.on) return; const b = Trains.now.length || Metro.trains.length ? R.door() : null; if (b) a.push([-1, `Board the ${b.id ? /^[A-Z]{3}/.test(b.id) && b.id !== 'PATCO' ? 'train' : b.id : 'L'} to ${R.to(b)}`, () => R.board(b)]);
    if (!R.here || !crowd) return; crowd.a.forEach(q => add(q.m.position.x, q.m.position.z, 1.5, 'Talk', () => G.talk(q.m, q.line), .5)); const st = R.here;
    if (R.all.some(q => q.line.id === 'P' && q.name === 'Lindenwold')) a.push([1.4, 'NJ Transit to Atlantic City', () => G.enterHub(HUBS.find(h => h.id === 'shore'))]); // the other places that hang on a platform: the archive hatch, the airport
    for (const q of R.all) if (q.line.id === 'AIR' || G.save.q.gabe === 1) { const was = R.here; R.here = q; try { R.as(() => { const near9 = (x, z, r, t, f, pr = 0) => { const d = Math.hypot(P.x - x, P.z - z); if (d < r) a.push([d + pr, t, f, near(d, r)]); }; for (const f of INTER) if (/'platform'/.test(f.src9 ??= String(f))) f(near9, a, 'platform', P); }, 1); } finally { R.here = was; } }
  });
  /* the crossings watch the city's own trains */
  const T9 = new Map();
  Object.assign(Gates, { live9: 1 }); wrap(Gates, 'service', function (old, p) {
    if (!Live.on) return old.call(this, p); this.trains.clear(); if (!this.near.length) return;
    for (const q of Trains.now) { const l = lines.get(q.q.id)?.[0]; if (!l || q.q.mode === 'S' && q.q.id !== 'M1') continue; const key = q.q.id + ':' + q.k; let T = T9.get(key); if (!T) T9.set(key, T = { key, live: 1, grp: new T3.Group(), line: Object.create(l, { street: { value: false } }), cars: q.cars.map(() => ({ root: new T3.Object3D() })) }); T.car = T.cars[0]; T.cars.forEach((c, i) => { const o = q.cars[i]; c.root.position.set(o.x, o.y - 1 + dim(l).fl, o.z); c.root.rotation.y = o.yaw; }); T.v = q.o.v; T.state = q.o.stop ? 'dwell' : 'run'; T.hl = q.q.spec.L / 2; T.s = 0; T.dir = 1; this.trains.set(key, T); }
    if (T9.size > 60) T9.clear();
  });
  const by = (C, T) => { const a = T.car.root, w = Gates.way(T), dx = C.x - a.position.x, dz = C.z - a.position.z; return Math.abs(dx * w.z - dz * w.x) < 7 + Math.max(0, dx * w.x + dz * w.z) * .06 && Math.abs(a.position.y - C.y) < 7 ? dx * w.x + dz * w.z - T.hl - C.ht : null; };
  wrap(Gates, 'eta', function (old, C) { if (!Live.on) return old.call(this, C); let b = Infinity; for (const T of this.trains.values()) { const e = T.cars.at(-1).root.position; if (T.cars.some(c => Math.hypot(c.root.position.x - C.x, c.root.position.z - C.z) < T.hl + C.ht + 2 && Math.abs(c.root.position.y - C.y) < 5)) return 0; const d = by(C, T); if (d === null || d < 0) continue; if (T.v < .5) { if (d < 22) return 0; continue; } b = Math.min(b, d / T.v); } return b; });
  wrap(Gates, 'running', function (old) { return Live.on ? [...this.trains.values()] : old.call(this); });
  wrap(Gates, 'strike', function (old, C, T) { if (!Live.on || T.cars.some(c => Math.hypot(c.root.position.x - C.x, c.root.position.z - C.z) < 60)) return old.call(this, C, T); });
  wrap(Gates, 'send', function (old) {
    if (!Live.on) return old.call(this); const p = G.mapPos(), C = [...this.near].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!C) return null; const c = Trains.clock;
    for (let t = 4; t < 2400; t += 3) for (const l of C.lines) for (const id of R.SERVICE[l.l.id] || []) { const q = service(id); if (!q || q.fast) continue; for (let k = 0; k < q.trains; k++) { const x = RailPlan.of(q, k), t0 = RailPlan.left(q, k), o = RailPlan.state(x, c + t - t0), o2 = o && RailPlan.state(x, c + t + 6 - t0); if (!o || !o2 || o.r !== o2.r) continue; const a = RailPlan.at(q.runs[o.r], o.s), d = Math.hypot(a[0] - C.x, a[2] - C.z); if (d > 330 || d < 190) continue; const b = RailPlan.at(q.runs[o2.r], o2.s); if (Math.hypot(b[0] - C.x, b[2] - C.z) < d - 20) { Trains.advance(t); return C; } } } return null;
  });
}
