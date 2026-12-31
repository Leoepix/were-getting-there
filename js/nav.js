/* nav.js — minimap, per-frame world upkeep, the shared pool of lights, quest resume */
'use strict';
const Mini2 = {
  init() { // recolour the water/park mask once for use as a map base
    const n = 1024, c = this.base = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), k = n / MK.size, poly = (p, f) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo((p[i] - MK.x0) * k, (p[i + 1] - MK.z0) * k); g.fill(); }; g.fillStyle = '#1b222c'; g.fillRect(0, 0, n, n); PHL.parks.forEach(p => poly(p, '#24452f')); PHL.water.forEach(p => poly(p, '#1d4a72')); this.g = $('mm').getContext('2d'); this.t = 0;
  },
  // Only the streets, water and lines are static. Leave a margin around the
  // circular view so walking and turning reuse a single north-up canvas.
  background(p, k, R) {
    const a = this.terrain, half = R + 90;
    if (a && a.k === k && Math.max(Math.abs(p.x - a.x), Math.abs(p.z - a.z)) * k < half - R) return a;
    if (!this.layer) {
      this.layer = document.createElement('canvas');
      this.layer.width = this.layer.height = half * 2;
    }
    const g = this.layer.getContext('2d'), r = half / k + 14;
    g.save();
    g.fillStyle = '#1b222c'; g.fillRect(0, 0, half * 2, half * 2);
    g.translate(half, half); g.scale(k, k); g.translate(-p.x, -p.z);
    if (typeof Live !== 'undefined' && Live.on && CityMap.onto(this.layer, p.x, p.z, k, 1)) { g.restore(); return this.terrain = { x: p.x, z: p.z, k, half }; }
    const q = 1024 / MK.size; g.drawImage(this.base, (p.x - r - MK.x0) * q, (p.z - r - MK.z0) * q, r * 2 * q, r * 2 * q, p.x - r, p.z - r, r * 2, r * 2);
    if (p.x < TX0 + 400) Far.mini(g);
    const seen = new Set(), n = Math.ceil(r / TILE); const ci = Math.floor(p.x / TILE), cj = Math.floor(p.z / TILE); g.lineCap = 'round'; const L = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const [ri] of TR.get(tkey(ci + i, cj + j)) || []) if (!seen.has(ri)) { seen.add(ri); L.push(ROADS[ri]); }
    for (let i=-n;i<=n;i++) for(let j=-n;j<=n;j++) for(const [road] of District.runs.get(tkey(ci+i,cj+j))||[]) if (!seen.has(road.i)) { seen.add(road.i); L.push(road); }
    for (const pass of [0, 1]) for (const o of L) { if ((o.c <= 3) !== !!pass) continue; g.strokeStyle = o.c === 0 ? '#c98a3a' : o.c <= 2 ? '#8f98a6' : o.c === 3 ? '#76808f' : '#4d5766'; g.lineWidth = o.w * 1.5; g.beginPath(); for (const a of o.p) g.lineTo(a[0], a[1]); g.stroke(); }
    for (const id of LIST) { const l = LN[id]; if (!l || l.kind === 'bus') continue; g.strokeStyle = l.color; g.lineWidth = l.street ? 3 : 5; g.globalAlpha = l.kind === 'tless' ? .5 : .95; g.beginPath(); let on = false; for (let s = 0; s <= l.len; s += 14) { const x = l.X[s >> 1], z = l.Z[s >> 1]; if (Math.abs(x - p.x) < r + 30 && Math.abs(z - p.z) < r + 30) { on ? g.lineTo(x, z) : g.moveTo(x, z); on = true; } else on = false; } g.stroke(); } g.globalAlpha = 1; g.restore();
    return this.terrain = { x: p.x, z: p.z, k, half };
  },
  draw(dt) {
    this.t -= dt; if (this.t > 0) return; this.t = .09;
    const G = Game, g = this.g, S = 380, R = S / 2, p = G.mapPos();
    const k = G.veh ? 1.05 : G.mode === 'train' ? .8 : 1.55, yaw = p.a, bg = this.background(p, k, R);
    g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(R, R, R - 3, 0, TAU); g.clip();
    g.translate(R, R); g.rotate(yaw); g.imageSmoothingEnabled = true;
    g.drawImage(this.layer, (bg.x - p.x) * k - bg.half, (bg.z - p.z) * k - bg.half);
    g.scale(k,k); g.translate(-p.x,-p.z); StreetGPS.draw(g,k);
    if (G.mode === 'street' && typeof DisasterUI !== 'undefined') DisasterUI.map(g, k);
    g.restore();
    const c = Math.cos(yaw), s = Math.sin(yaw), put = (x, z, f, edge) => {
      let dx = (x - p.x) * k, dz = (z - p.z) * k;
      const d2 = dx * dx + dz * dz;
      if (d2 > (R - 16) ** 2) {
        if (!edge) return;
        const scale = (R - 18) / Math.sqrt(d2);
        dx *= scale; dz *= scale;
      }
      f(R + dx * c - dz * s, R + dx * s + dz * c);
    };
    const dot = (X, Y, t, bg, fg = '#fff', r = 13) => { disc(g, X, Y, r + 2, '#0b0e13'); disc(g, X, Y, r, bg); if (t) tx(g, t, X, Y + 1, r * 1.4, fg, 'center', 800); };
    if (G.mode === 'street') { for (const e of ENTS) put(e.x, e.z, (X, Y) => dot(X, Y, e.st.line.id.length < 3 ? e.st.line.id[0] : 'R', e.st.line.color, e.st.line.ink, 11)); for (const t of nearbyStops(p.x, p.z, (R - 16) / k, 'curb')) put(t.x, t.z, (X, Y) => { g.fillStyle = t.line.color; g.fillRect(X - 5, Y - 5, 10, 10); }); for (const d of DOCKS) put(d.x, d.z, (X, Y) => disc(g, X, Y, 6, '#4aa8ff')); for (const h of SHARES) if (!h.taken) put(h.x, h.z, (X, Y) => { g.fillStyle = h.line ? '#ffb020' : h.own ? '#ff5a6e' : '#2fbf71'; g.fillRect(X - 6, Y - 6, 12, 12); }); if (G.save.items.finder) for (const q of Tok.a) if (!G.save.tok.includes(q.i)) put(q.x, q.z, (X, Y) => disc(g, X, Y, 5, '#ffd23f')); }
    for (const q of STORES) put(q.pos.x, q.pos.z, (X, Y) => dot(X, Y, '$', '#8f6ae0')); for (const j of JAMS) if (Jam.live(j)) put(j.x, j.z, (X, Y) => { g.fillStyle = '#ff6a14'; g.beginPath(); g.moveTo(X, Y - 11); g.lineTo(X - 10, Y + 8); g.lineTo(X + 10, Y + 8); g.fill(); }); for (const l of LOTS) if (Arms.live(l)) put(l.c.x, l.c.z, (X, Y) => dot(X, Y, l.boss ? 'R' : 'T', '#c8202a')); for (const h of HUBS) if (h.pos) put(h.pos.x, h.pos.z, (X, Y) => dot(X, Y, G.save.stamps[h.id] ? '✓' : h.kind === 'food' ? 'F' : 'G', G.save.stamps[h.id] ? '#2fbf71' : '#fff', G.save.stamps[h.id] ? '#fff' : '#14161a')); for (const q of cityPins()) put(q.x, q.z, (X, Y) => dot(X, Y, q.b, q.bg, q.fg)); for (const id in FRIENDS) if (!Mates.has(id)) put(FRIENDS[id].x, FRIENDS[id].z, (X, Y) => { const N = PN(id); dot(X, Y, N.b, N.bg); }); if (Combat.on && Combat.B.street) for (const e of Combat.list) if (!e.dead) put(e.m.position.x, e.m.position.z, (X, Y) => disc(g, X, Y, 6, '#ff4a3a'), 1);
    if (Heat.n) { g.save(); g.beginPath(); g.arc(R,R,R-3,0,TAU); g.clip(); g.translate(R,R); g.rotate(yaw); g.scale(k,k); g.translate(-p.x,-p.z); Dispatch.map(g,k,1.65); g.restore(); }
    if (G.mode === 'street' && !Under()) for (const o of Posse.dots()) put(o.x, o.z, (X, Y) => { disc(g, X, Y, o.r + 2.5, '#fff'); disc(g, X, Y, o.r, o.c); }, o.edge && Math.hypot(o.x - p.x, o.z - p.z) < 160);
    const w = G.guide; if (w && w.wx !== undefined) put(w.wx, w.wz, (X, Y) => { const a = Math.atan2(Y - R, X - R), d = Math.hypot(X - R, Y - R); if (d > 24) { g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.setLineDash([9, 8]); g.beginPath(); g.moveTo(R + Math.cos(a) * 16, R + Math.sin(a) * 16); g.lineTo(X, Y); g.stroke(); g.setLineDash([]); } disc(g, X, Y, 12, '#ffd23f'); disc(g, X, Y, 6, '#14161a'); }, 1);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(R, R - 15); g.lineTo(R - 10, R + 11); g.lineTo(R, R + 5); g.lineTo(R + 10, R + 11); g.fill(); g.strokeStyle = '#0b0e13'; g.lineWidth = 6; g.beginPath(); g.arc(R, R, R - 3, 0, TAU); g.stroke(); { const X = R + Math.sin(yaw) * (R - 15), Y = R - Math.cos(yaw) * (R - 15); disc(g, X, Y, 12, '#0b0e13'); tx(g, 'N', X, Y + 1, 18, '#ffd23f', 'center', 800); }
    if (G.mode === 'street') UI.strip();
  }
};
Object.assign(Game, {
  mapPos() { if (this.mode === 'street') return { x: this.P.x, z: this.P.z, a: this.P.yaw }; const T = this.T, l = this.line, s = T ? T.s : this.st ? this.st.s : 0, p = l.pos(s), t = l.tan(s), d = T ? T.dir : 1; return { x: p.x, z: p.z, a: Math.atan2(-t.x * d, -t.z * d) }; },
  bootExtra() { Jam.init(); Tok.init(); Mini2.init(); UI.weapons(); UI.booBar(); },
  /* put quest beams and jobs back after a reload */
  resume() { const q = this.save.q; if (this.save.wp && this.save.wp.job) this.save.wp = null; if (q.theo === 1) QUEST.theoMarks([[39.9660, -75.1838, 'spring', 'the Water Works'], [39.9690, -75.1862, 'gear', 'Boathouse Row'], [39.9698, -75.1722, 'gauge', 'the wall behind Eastern State']]); if (q.bryce === 1 && this.save.bryce.length < 3) { Q.quiet = 1; const T = Talk.run; Talk.run = () => { }; const a = { ...this.save.ammo }; try { QUEST.bryce(1); } finally { Talk.run = T; this.save.ammo = a; } } DoxSearch.resume(); GabeJourney.resume(); UI.weapons(); this.reguide(); },
  world(dt) {
    const c = W.cam; c.updateWorldMatrix(true, false); const p = c.getWorldPosition(V3()), m = this.mode, L0 = W.pl[0], L1 = W.pl[1], sp = W.spot, nt = U.night.value; let i0 = 0, i1 = 0, is = 0;
    if (m === 'train' || m === 'platform' || m === 'title') {
      const l = this.line, s = m === 'platform' ? this.st.s : this.T.s; streamWorld(l, s, p); this.stations(s); W.ug = damp(W.ug, l.ug(s), 6, dt); if (!W.deep) { updateCars(dt, p, p.y - 1.6); updatePeds(dt, p, 0); this.nr = (this.nr || 0) - dt; if (this.nr < 0) { this.nr = .3; streamNear(p); } }
      const T = this.T || (this.svc.find(q => q.T) || {}).T, k = lerp(nt * .75, 1, W.ug); if (T) { T.car.root.updateMatrixWorld(true); if (this.T || W.ug > .5 || nt > .3) { L0.position.set(0, 2, 2.5).applyMatrix4(T.car.root.matrixWorld); L1.position.set(0, 2, -4).applyMatrix4(T.car.root.matrixWorld); i0 = 1.4 + 6 * k; i1 = 1.2 + 5 * k; } sp.position.set(0, .7, -dim(T.line).L / 2 - .4).applyMatrix4(T.car.root.matrixWorld); sp.target.position.set(0, -.4, -26).applyMatrix4(T.car.root.matrixWorld); is = 42 * k; }
      if (m === 'platform') { const S = this.S; if (this.st.under) { L1.position.set(0, 4.3, clamp(this.P.z, -20, 20)); S.grp.updateMatrixWorld(true); L1.position.applyMatrix4(S.grp.matrixWorld); i1 = 26; if (!T) { L0.position.copy(L1.position); i0 = 0; } } S.ppl.forEach((q, i) => q.position.y = S.ph + Math.abs(Math.sin(U.time.value * 1.4 + i)) * .012); }
      for (const t of [this.T, ...this.svc.map(q => q.T)]) if (t && t.riders) t.riders.forEach((r, i) => { r.m.position.y = Math.sin(U.time.value * 5 + i * 2) * .006 * Math.min(1, t.v / 8); if (r.stand) r.m.rotation.z = Math.sin(U.time.value * 1.4 + i) * .035 * Math.min(1, t.v / 8); }); Snd.train(this.T ? clamp(this.T.v / 24) * (this.T.line.street ? .6 : 1) : T ? clamp(T.v / 24) * .7 : 0, W.ug, !!this.T); if (m === 'platform') Snd.ambience(W.ug > .5 ? .05 : .12); else if (m === 'train') Snd.ambience(0);
    } else if (m === 'street') {
      W.ug = 0; streamWorld(null, 0, p); this.stations(0); const vv = this.veh ? Math.abs(this.veh.v) : 0; updateCars(dt, this.P, this.P.y); updatePeds(dt, this.P, vv); if (Peds.say) { UI.say('Somebody', Peds.say); Peds.say = 0; } Snd.ambience(.13); if (!this.veh) Snd.train(0, 0);
      let b = null, bd = 34; for (const q of PLACES) if (q.B && q.dist < bd) { bd = q.dist; b = q; } if (b) { const w = L2W(b, 0, -b.d * .5); L0.position.set(w.x, b.y + 3, w.z); i0 = 7 + 8 * nt; } if (nt > .2) { const r = roadAt(this.P.x, this.P.z, 26); if (r) { const e = r.r.pos(clamp(Math.round(r.s / 26) * 26, 0, r.r.len), (Math.round(r.s / 26) % 2 * 2 - 1) * (r.r.w - .6)); L1.position.set(e.x, groundY(e.x, e.z, this.P.y) + 5.2, e.z); i1 = 26 * nt; } if (this.veh) { const h = this.veh.h, y = this.P.y + .8; sp.position.set(this.P.x - Math.sin(h) * 2, y, this.P.z - Math.cos(h) * 2); sp.target.position.set(this.P.x - Math.sin(h) * 20, y - 1, this.P.z - Math.cos(h) * 20); is = 60 * nt; } }
      Mini2.draw(dt);
    } else if (m === 'hub' || m === 'end') { W.ug = 0; L0.position.set(0, 6, 8).applyMatrix4(Hub.grp.matrixWorld); L1.position.set(0, m === 'end' ? 14 : 6, m === 'end' ? -34 : -16).applyMatrix4(Hub.grp.matrixWorld); i0 = 60 * nt; i1 = (m === 'end' ? 170 : 60) * nt; }
    L0.intensity = i0; L1.intensity = i1; sp.intensity = is; if (m === 'train' || m === 'platform') Mini2.draw(dt); const u = W.rain.material.uniforms; if (m === 'train') { u.inside.value = 1; u.inv.value.copy(this.T.car.root.matrixWorld).invert(); } else u.inside.value = 0;
    if (this.weT === undefined) this.weT = 200; this.weT -= dt; if (this.weT < 0) { this.weT = rnd(150, 260); if (m !== 'title') W.weather = W.weather !== 'clear' ? 'clear' : pick(['rain', 'snow', 'clear']); }
    updateWorld(dt * (m === 'train' ? this.ff || 1 : 1)); updateShadow(p); this.hurtT = Math.max(0, this.hurtT - dt * 1.7); this.frz = Math.max(0, (this.frz || 0) - dt * 1.3); const f = Post.fin.uniforms; f.hurt.value = this.hurtT * .75 + (this.save.hp < 25 && m !== 'title' && m !== 'end' ? .22 + .1 * Math.sin(U.time.value * 5) : 0); f.frz.value = Math.max(this.frz, this.slow > 0 ? .5 : 0); $('mm').style.display = m === 'hub' ? 'none' : ''; const fb = Combat.on || Final.on || this.wd > 0; if (fb !== this.fb) { this.fb = fb; $('fightbar').classList.toggle('on', !!fb); }
  }
});
