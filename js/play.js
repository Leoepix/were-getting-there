/* play.js — the open world: streets, bikes, cars, hailing surface transit, trip guidance, minimap, jobs, stores, combat moves */
'use strict';
/* how solid an E pop-up looks d away from something you can use from r away: full close up, a ghost at the edge */
const near = (d, r) => 1 - .82 * clamp((d / r - .5) / .5);
Game._stamp = Game.stamp;
Object.assign(SAVE0_EXTRA, { items: {}, modes: {}, q: {}, parts: [], dox: 0, tok: [], jams: {}, whiz: 60, pos: null, wp: null, v2: 1 });

Game.save = SAVE0();
/* ---------------- vehicles you control ---------------- */
const INTER = []; /* extra things to do, added by later files: f(add, list, mode, P) */
const VEH = { bike: { acc: 5.2, max: 11.5, brk: 11, turn: 1.9, r: .5, eye: 1.52 }, car: { acc: 7.5, max: 25, brk: 17, turn: 1.55, r: 1, eye: 1.12 }, bus: { acc: 3.6, max: 18, brk: 11, turn: 1.05, r: 1.4, eye: 1.5 } };
function cockpit(t, col, M) { const g = new GB(); if (t === 'bike') { g.rod(V3(-.34, -.5, -.62), V3(.34, -.5, -.62), .02, '#1c1d20'); for (const s of [-1, 1]) { g.rod(V3(s * .3, -.5, -.62), V3(s * .36, -.48, -.46), .024, '#1c1d20'); g.sph(s * .34, -.47, -.5, .05, '#d9a07a'); g.rod(V3(s * .34, -.47, -.48), V3(s * .26, -.62, -.1), .045, '#2f5fa8'); } g.rod(V3(0, -.5, -.62), V3(0, -.95, -.72), .025, '#c8ccd0'); g.bx(0, -.72, -.98, .34, .18, .24, '#33383f'); g.sph(0, -.46, -.62, .03, '#c8ccd0'); } else { g.box(0, -.52, -.95, 1.7, .26, .5, '#22252a'); g.box(0, -.4, -1.16, 1.7, .06, .5, '#2b2f35'); g.add('torusT', -.38, -.38, -.72, .19, .19, .6, '#121316', { rx: -.45 }); g.box(-.38, -.38, -.72, .3, .03, .03, '#121316', { rx: -.45 }); for (const s of [-1, 1]) { g.rod(V3(s * .92, -.4, -1.2), V3(s * .72, .52, -.5), .045, '#2b2f35'); g.sph(-.38 + s * .17, -.33, -.68, .045, '#d9a07a'); } g.box(0, .56, -.5, 1.5, .07, .2, '#2b2f35'); g.box(0, .44, -.62, .22, .07, .03, '#8fa9b8'); g.box(-.38, -.4, -1, .3, .1, .02, '#5cffb0', { glow: .7 }); g.box(.1, -.42, -.98, .3, .14, .02, '#5cc8ff', { glow: .5 }); g.box(0, M ? -.62 - (M.eye - 1.12) * .8 : -.62, -2, 1.7, .1, 1.7, col || '#b9bec2'); } const m = g.mesh(MAT.vc, false); m.position.y = t === 'bike' ? .14 : 0; return m; }
const Drive = {
  on(type, x, z, h, o = {}) { const G = Game; if (G.veh) this.off(); const M = o.mot && MOTORS[o.mot]; if (M) type = M.ride ? 'bike' : 'car'; const T = type === 'bus' ? Bus.make(o.line) : null, m = T ? T.grp : M ? motorMesh(o.mot, o.col) : type === 'bike' ? bikeMesh(o.col || '#1a6fc4') : carMesh(o.col || '#b9bec2', o.share); W.city.add(m); const c = T ? new T3.Group() : cockpit(type, o.col, M); W.cam.add(c); G.veh = { type, m, c, h, v: 0, st: 0, own: o.own, t: 0, dmg: 0, T, col: o.col, src: o.src, L: T ? dim(o.line).L / 2 : M ? M.L : type === 'car' ? 2.1 : .9, K: M || null, mot: o.mot, gid: o.gid, hot: o.hot || 0, hp: o.hp === undefined ? 100 : o.hp, test: o.test }; G.P.x = x; G.P.z = z; G.P.yaw = 0; G.P.look = 0; G.P.vy = 0; if (type === 'bike' && !M) G.save.modes.bike = 1; if (T) Bus.start(G.veh); Snd.play('sel'); G.reguide(); if (!o.hush) UI.toast(T ? `Driving the ${o.line.id}` : M ? M.n : type === 'bike' ? 'On the bike' : 'Behind the wheel', T ? 'Follow the light beam to each stop and pull up. Riders pay as they board. V chase view, H horn, E to park.' : M && M.ride ? 'W throttle, S brake, A/D lean, V chase view, E to park.' : type === 'bike' ? 'W to pedal, A/D to steer, V for the chase view, E to hop off.' : 'W gas, S brake/reverse, A/D steer, Space handbrake, V camera, H horn, E park.', 3.4); },
  off(q) { const G = Game, v = G.veh; if (!v) return; disposeTree(v.m); disposeTree(v.c); if (v.T) Bus.stop(v); if (v.rd && !v.rd.grounded) G.P.y = groundY(G.P.x, G.P.z, G.P.y); const s = v.h, side = v.T ? 2.1 : v.type === 'car' ? 1.7 : .8, px = G.P.x, pz = G.P.z, fw = v.T ? v.L - 1 : 0; G.veh = null; G.P.yaw = s; parkShare(v, px, pz); const p = { x: px + Math.cos(s) * side - Math.sin(s) * fw, z: pz - Math.sin(s) * side - Math.cos(s) * fw }; collide(p, .35); G.P.x = p.x; G.P.z = p.z; W.cam.rotation.z = 0; if (v.type === 'car' && !q && !v.hot && !v.test) { const f = roadAt(px, pz, 12), bad = f && f.d < f.r.w - 2.6; if (bad || Math.random() < .3) setTimeout(() => { if (Game.mode === 'title') return; const c = Math.min(12, Math.floor(Game.save.cash)); Game.save.cash -= c; UI.hud(); UI.toast(`Parking ticket: −$${c}`, bad ? 'You left it in the middle of the street. Come ON.' : 'The meter was broken. That’s not an excuse, apparently.', 4); Snd.play('bad'); }, 5000); } G.reguide(); },
  update(dt) {
    if (Game.veh && Game.veh.type === 'car' && typeof RoadDrive !== 'undefined') { RoadDrive.update(Game.veh, dt); return; }
    const G = Game, v = G.veh, P = G.P, K = v.K || VEH[v.type], I = Inp.k; let th = (I.has('w') || I.has('arrowup') ? 1 : 0) - (I.has('s') || I.has('arrowdown') ? 1 : 0) - (Math.abs(Inp.stick.y) > .2 ? Inp.stick.y : 0), st = (I.has('a') || I.has('arrowleft') ? 1 : 0) - (I.has('d') || I.has('arrowright') ? 1 : 0) - (Math.abs(Inp.stick.x) > .15 ? Inp.stick.x : 0); const ped = v.type === 'bike' && !v.K, boost = ped && I.has('shift') ? 1.22 : 1, mx = K.max * boost * (G.save.items.shoes && ped ? 1.08 : 1) * (v.hp <= 0 ? .16 : v.hp < 30 ? .78 : 1); v.st = damp(v.st, st, 7, dt); if (th > 0) v.v += K.acc * th * (1 - Math.max(0, v.v) / mx) * 1.6 * dt; else if (th < 0) v.v -= (v.v > .3 ? K.brk : 4) * dt; v.v -= v.v * (v.type === 'bike' ? .22 : K.drag || .28) * dt; if (!th && Math.abs(v.v) < .25) v.v = 0; v.v = clamp(v.v, K.animal?0:-4, mx); v.h += v.st * K.turn * clamp(v.v / 5, -1, 1) * (1 - clamp(Math.abs(v.v) / mx) * (K.slip || .45)) * dt;
    const fx = -Math.sin(v.h), fz = -Math.cos(v.h), ox = P.x, oz = P.z; { const e = 1.4, sl = (groundY(P.x + fx * e, P.z + fz * e, P.y) - groundY(P.x - fx * e, P.z - fz * e, P.y)) / (2 * e); v.sl = damp(v.sl || 0, clamp(sl, -.5, .5), 9, dt); if (Math.abs(v.v) > .3 || th) v.v -= v.sl * (v.type === 'bike' ? 5 : 3.2) * dt; } P.x += fx * v.v * dt; P.z += fz * v.v * dt; const len = v.T ? v.L - 1.4 : v.type === 'car' ? v.L - .75 : .5; let hit = false; for (const s of v.T ? [1, -1, 0, .5, -.5] : [1, -1]) { const q = { x: P.x + fx * len * s, z: P.z + fz * len * s, y: P.y + .1 }, a = q.x, b = q.z; if (collide(q, K.r)) { P.x += q.x - a; P.z += q.z - b; hit = true; } } const wd = Game.wet(P.x, P.z); if (wd) { P.x = ox; P.z = oz; hit = true; } if (hit) { const k = Math.hypot(P.x - ox, P.z - oz) / Math.max(.001, Math.abs(v.v) * dt); if (k < .75 && Math.abs(v.v) > 4 && v.t <= 0) { v.t = .7; Snd.play('hit'); if (v.K) Motor.crash(v, Math.abs(v.v)); if (Math.abs(v.v) > 9) { Snd.play('boom'); G.shake(.5); if (!G.save.items.helmet) G.hurt(v.type === 'bike' ? 8 : 4, 1); } v.v *= -.25; } else if (k < .5) v.v *= 1 - 4 * dt; } v.t -= dt;
    for (const s of v.T ? [1, 0, -1] : [1, -1]) { const q = { x: P.x + fx * len * s, z: P.z + fz * len * s }, a = q.x, b = q.z; if (collideLive(q, K.r, P.y, v)) { P.x += q.x - a; P.z += q.z - b; if (v.t <= 0) { v.t = .8; Snd.play('hit'); Snd.play('honk'); if (v.K) Motor.crash(v, Math.abs(v.v) * .7); if (Math.abs(v.v) > 6) { G.shake(.4); if (!G.save.items.helmet && v.type === 'bike') G.hurt(7, 1); } v.v *= .3; } } } if (v.T) Bus.update(v, dt);
    const gy = groundY(P.x, P.z, P.y); P.y = Math.abs(gy - P.y) < 2 ? damp(P.y, gy, gy > P.y ? 45 : 20, dt) : gy; v.d = (v.d || 0) + v.v * dt; v.m.position.set(P.x, P.y + .05, P.z); v.m.rotation.set(Math.atan(v.sl || 0), v.h, v.type === 'bike' ? v.st * .22 * clamp(v.v / 8) : 0, 'YXZ'); // look
    P.look = clamp((P.look || 0) - Inp.dx * .0022 * G.save.sens, -2.2, 2.2); P.pitch = clamp(P.pitch - Inp.dy * .002 * G.save.sens, -.7, .6); if (Math.abs(v.v) > 3) P.look = damp(P.look, 0, .8, dt); P.yaw = v.h + P.look; const c = W.cam, chase = G.save.chase; v.c.visible = !chase; v.m.visible = chase || !!v.T; G.sh = Math.max(0, G.sh - dt * 1.6); const j = G.sh * G.sh * .4; if (chase) { const big = v.type === 'car' ? Math.max(0, v.L - 2.4) : 0, D = v.T ? 13.5 : v.type === 'car' ? 6.6 + big * 2.6 : 4.2, H = v.T ? 5.2 : v.type === 'car' ? 2.7 + big * 1.5 : 2.3, a = v.h + P.look * 1.2, tx = P.x + Math.sin(a) * D, tz = P.z + Math.cos(a) * D; let k = 1; for (; k > .25; k -= .12) if (!solidAt(P.x + (tx - P.x) * k, P.z + (tz - P.z) * k, .3)) break; c.position.set(damp(c.position.x, P.x + (tx - P.x) * k, 9, dt), Math.max(damp(c.position.y, P.y + H, 6, dt), groundY(c.position.x, c.position.z, P.y + 2) + .7), damp(c.position.z, P.z + (tz - P.z) * k, 9, dt)); if (c.position.distanceTo(V3(P.x, P.y, P.z)) > (v.T ? 22 : 14)) c.position.set(tx, P.y + H, tz); c.lookAt(P.x + fx * 3, P.y + 1.1, P.z + fz * 3); } else if (v.T) { const [sx, sz] = Cab.seat(v.T.line); c.position.set(P.x + Math.cos(v.h) * sx + Math.sin(v.h) * sz, P.y + dim(v.T.line).fl + K.eye + Math.sin(v.d * 1.6) * .005, P.z - Math.sin(v.h) * sx + Math.cos(v.h) * sz); c.rotation.set(P.pitch + Math.atan(v.sl || 0) + rnd(-j, j) * .2, P.yaw + rnd(-j, j) * .2, -v.st * .018, 'YXZ'); } else { const seat = v.type === 'car' ? -.38 : 0, eye = K.eye, bk = v.type === 'car' ? .1 : .05; c.position.set(P.x + Math.cos(v.h) * seat - fx * bk, P.y + eye + (v.type === 'bike' ? Math.sin(v.d * 1.3) * .014 * clamp(v.v / 5) : Math.sin(v.d * 2) * .004), P.z - Math.sin(v.h) * seat - fz * bk); c.rotation.set(P.pitch + Math.atan(v.sl || 0) + rnd(-j, j) * .2, P.yaw + rnd(-j, j) * .2, v.type === 'bike' ? v.st * .1 * clamp(v.v / 8) : -v.st * .025, 'YXZ'); v.c.rotation.set(-P.pitch, -P.look, v.type === 'bike' ? v.st * .12 : 0); } W.cam.fov = damp(W.cam.fov, 70 + clamp(v.v / mx) * 14, 4, dt); W.cam.updateProjectionMatrix(); Snd.train(K.animal?0:v.type === 'car' || v.K ? .1 + clamp(Math.abs(v.v) / 25) * .5 : clamp(v.v / 40), 0, true); if (I.has('h') && !(v.hn > 0)) { v.hn = .5; Snd.play(v.type === 'car' ? 'honk' : 'chime'); } v.hn = (v.hn || 0) - dt;
  }
};
/* anything you park stays where you left it, and you can get back in */
const nearestOn = (c, P) => { const fx = Math.sin(c.h), fz = Math.cos(c.h), L = (c.line ? dim(c.line).L / 2 : isRide(c) ? .6 : 1.6), t = clamp((P.x - c.x) * fx + (P.z - c.z) * fz, -L, L); return [c.x + fx * t, c.z + fz * t]; };
function clearShare(i) { const c = SHARES[i], k = 'c' + i, g = Near.m.get(k); if (g) { disposeTree(g); Near.m.delete(k); } if (c.o) { rmCol(c.o); c.o = null; } c.taken = 1; }
function takeShare(i) { const c = SHARES[i], S = Game.save; if (!c.own && !c.line && !c.paid) { if (S.cash < 8) { UI.toast('$8 to unlock', 'Earn a little first. Deliveries, shifts, games, goons.', 2.6); return; } S.cash -= 8; c.paid = 1; UI.hud(); } clearShare(i); Drive.on(c.line ? 'bus' : isRide(c) ? 'bike' : 'car', c.x, c.z, c.h + Math.PI, { col: c.col || '#e8ecee', share: !c.own && !c.line, line: c.line, own: c.own === 'car' || c.own === 'bike' ? 1 : 0, src: i + 1, mot: c.mot, gid: c.gid, hot: c.own === 'hot' ? 1 : 0, hp: c.hp }); }
function dropOwn(k) { const i = SHARES.findIndex(c => c.own === k); if (i >= 0) clearShare(i); }
function parkShare(v, x, z) { if (v.gone || v.test) return; let i = v.src - 1; if (!(i >= 0)) { const own = v.hot ? 'hot' : v.mot || v.type === 'car' ? 'car' : v.own ? 'bike' : 'dock'; i = SHARES.findIndex(c => c.own === own); if (i < 0) i = SHARES.push({ own }) - 1; else clearShare(i); } Object.assign(SHARES[i], { x, z, h: v.h + Math.PI, col: v.col, taken: 0, y: Game.P.y, mot: v.mot, gid: v.gid, hp: v.hp }); }
/* ---------------- surface transit you hail from the kerb ---------------- */
/* How long between two buses of a line, from SEPTA's weekday timetable for this hour, played at four times the speed: a bus every ten minutes comes every two and a half.
   Nobody is made to wait more than six minutes. The next one is a time on a clock that keeps running, so walking away and back doesn't bring it sooner. */
const Schedule = {
  clock: 0, most: 360,
  on() { return typeof TIMETABLE !== 'undefined' && !(typeof Dev !== 'undefined' && Dev.on); },
  gap(l) { const t = TIMETABLE[l.id]; if (!t) return 150; const n = parseInt(t[Math.floor(W.day * 24) % 24], 36) / 2; return n ? clamp(3600 / n / 4, 20, this.most) : this.most; },
  /* seconds to the next one here */
  due(st, d) { const g = this.gap(st.line), o = Math.abs(Math.sin(st.s * 12.9898 + (d > 0 ? 4 : 9) + st.i * 78.233) * 43758.5453) % 1; return g - (this.clock + o * g) % g; }
};
const Hail = {
  a: [], t: 0, clear(keep) { this.a.forEach(h => { if (h.T && h.T !== keep) Game.kill(h.T); }); this.a = []; },
  /* the pole a line pulls up at on this side of the street, and where along its route that is: a pole that had to move along the kerb takes the bus with it */
  pole(s, d) { return s.sp && s.sp[d < 0 ? 1 : 0] || s; },
  dock(s, d) {
    const l = s.line, p = this.pole(s,d);
    // Streetcars still use the centre of the car at a relocated kerb.
    if (l.kind !== 'bus' && l.kind !== 'tless') {
      const v = V3(), near = u => { l.pos(u,0,v); return Math.hypot(v.x-p.x,v.z-p.z); };
      let mark = s.s, distance = near(mark);
      for (let u=Math.max(0,s.s-60); u<=Math.min(l.len,s.s+60); u+=2) {
        const e = near(u);
        if (e < distance) { distance=e; mark=u; }
      }
      const next = l.st[s.i+d];
      return Math.abs(mark-s.s)<10 || next && (next.s-mark)*d<40 ? s.s : mark;
    }
    const key = d > 0 ? 'forwardDock' : 'reverseDock';
    const old = s[key];
    if (old && old.x === p.x && old.z === p.z && old.s === s.s) return old.target;
    // Search on this leg only. The lead car is positioned by its centre.
    const left = l.st[s.i-1], right = l.st[s.i+1];
    const lo = Math.max(0,s.s-85,left ? (left.s+s.s)/2+.1 : 0);
    const hi = Math.min(l.len,s.s+85,right ? (right.s+s.s)/2-.1 : l.len);
    const front = V3(), rear = V3(), half = dim(l).L/2;
    let target = s.s, best = Infinity, miss = Infinity;
    // Match placeCar's two axle samples. On a bend the bumper swings
    // away from the route centreline, so score its actual longitudinal error.
    const consider = (u, fine) => {
      const a = u+4*d, b = u-4*d;
      l.pos(a,d*l.off(a),front);
      l.pos(b,d*l.off(b),rear);
      const dx = front.x-rear.x, dz = front.z-rear.z;
      const length = Math.hypot(dx,dz);
      if (!length) return;
      const x = p.x-(front.x+rear.x)/2, z = p.z-(front.z+rear.z)/2;
      // On a hill only the horizontal projection of the nose reaches the pole.
      const rise = fine && l.y ? l.y(a)-l.y(b) : 0;
      const along = (x*dx+z*dz)/length-half*length/Math.hypot(length,rise);
      const across = (x*dz-z*dx)/length;
      const score = 12*along*along + across*across + Math.abs(u-s.s)*.01;
      if (score < best) { target = u; best = score; miss = Math.abs(along); }
    };
    for (let u=lo; u<hi; u+=.5) consider(u,false);
    consider(hi,false);
    const centre = target;
    best = Infinity;
    for (let i=-10; i<=10; i++) consider(clamp(centre+i*.05,lo,hi),true);
    s[key] = {x:p.x,z:p.z,s:s.s,target,miss};
    return target;
  },
  berth(h) {
    const first = this.dock(h.st,h.d);
    if (h.l.kind !== 'bus' && h.l.kind !== 'tless') return first;
    const direction = h.l.tan?.(first);
    let target = first;
    for (const other of this.a) {
      if (!other.T || other.ph === 'out' || Math.hypot(h.p.x-other.p.x,h.p.z-other.p.z)>9) continue;
      const tangent = other.l.tan?.(other.s);
      const aligned = direction && tangent ? direction.dot(tangent)*h.d*other.d>.9 : h.d===other.d;
      if (!aligned) continue;
      const centre = other.l.pos(other.s);
      const origin = h.l.pos(first);
      const ahead = direction ? ((centre.x-origin.x)*direction.x+(centre.z-origin.z)*direction.z)*h.d : (other.s-first)*h.d;
      const gap = (dim(h.l).L+dim(other.l).L)/2+2.5;
      if (ahead < gap) target = first+h.d*Math.min((target-first)*h.d,ahead-gap);
    }
    if (Math.abs(first-target)>dim(h.l).L+5 || target<0 || target>h.l.len) return null;
    return target;
  },
  entry(st, d, o) { return { st, d, l: st.line, s: this.dock(st, d), p: this.pole(st, d), w: 0, n: 0, ph: 'wait', ...o }; },
  far(s, d) { const P = Game.P, p = this.pole(s, d); return Math.min(Math.hypot(s.x - P.x, s.z - P.z), Math.hypot(p.x - P.x, p.z - P.z)); },
  /* the ride the route guide is sending you to */
  led(h) { const g = Game.guide; return !!g && !!g.line && g.line === h.l && g.dir === h.d; },
  /* Three vehicles at a time serve the kerbs around you, and every line there gets its turn: whoever has waited longest goes next,
     the ride you are following goes first. A vehicle that has pulled away no longer counts. */
  busy() { let n = 0; for (const h of this.a) if (h.T && !(h.ph === 'out' && Math.abs(h.T.s - h.st.s) > 45)) n++; return n; },
  turn(h) { return h.w + (this.led(h) ? 1e4 : 0) + (h.n ? 0 : 15) - (this.a.some(q => q !== h && q.T && q.ph !== 'out' && Math.hypot(q.p.x - h.p.x, q.p.z - h.p.z) < 14) ? 12 : 0); },
  /* when each line that is still waiting should turn into the street, for the arrivals board */
  board() {
    const free = []; for (const h of this.a) if (h.T) free.push(h.ph === 'in' ? Math.abs(h.s - h.T.s) / 9 + 19 : h.ph === 'dock' ? h.t + 7 : h.ph === 'close' ? 6 : 0);
    while (free.length < 3) free.push(0);
    for (const h of this.a.filter(q => !q.T).sort((a, b) => this.led(b) - this.led(a) || (b.t <= 0) - (a.t <= 0) || (a.t <= 0 ? this.turn(b) - this.turn(a) : a.t - b.t))) { free.sort((a, b) => a - b); h.eta = Math.max(h.t, free[0], 0); free[0] = h.eta + 30; }
  },
  /* Forward along the route. A real line always has a way through, so nothing holds a vehicle up for good: near its stop it opens its doors where it stands,
     of buses that only wait for each other one backs up and lets the others through,
     and past something that never moves it squeezes by. Where a jam has shut the street it waits. Only one that nobody can see is taken off, so the next line gets its turn. */
  go(h, by, dt) {
    const T = h.T; if (T.give && this.yields(T, dt)) return; if (typeof StreetLights!=='undefined' && Math.abs(by)>0 && StreetLights.stop(T,by)) { T.v=0; return; } if (typeof RightOfWay!=='undefined' && RightOfWay.bus(T,by)) { T.held = (T.held || 0) + dt; if (T.held < 12 || typeof FedUp !== 'undefined' && FedUp.stops(T, BusForce.body(T)) < 9) { T.v = 0; return; } } if (busAdvance(T, by)) { T.held = 0; return; } const q = T.by; if(q.player)return; T.held = (T.held || 0) + dt; if (T.held < 1.5) return;
    if (h.ph === 'in' && !q.bus && !q.car && !q.unit && Math.abs(h.s - T.s) < 3 && (b => !b || !(b.car || b.bus || b.unit || b.player))(busBlock(h.l, h.s, h.d, { ...T, sure: true }))) { h.s = T.s; return; } if (T.held < 3) return;
    if (q.car) {
      /* A car in the way makes room: BusForce.makeWay asks it to roll forward or back. Only after that does the bus ease past it, in a room; on your own it waits for its lasers (bus-force.js). */
/* the bus waits for its lasers */
    } else if (!q.bus) { if (!q.unit) T.sure = 1; } else if (T.held > 4 && !(T.stay > U.time.value) && this.knot(T)) T.give = { to: q.bus, u: 0, t: 0 }; // never permission to drive through a bus
    const p = T.car.root.position; if (!q.car && T.held > 20 && this.unseen(p)) this.back(h);
  },
  unseen: p => !inView(p.x, p.z, 8) && Math.hypot(p.x - Game.P.x, p.z - Game.P.z) > 70,
  /* do these buses wait for each other in a ring, and does nobody in it give way yet? */
  knot(T) { let o = T, n = 0; do { o = o.by?.bus; if (!o || o !== T && (!(o.held > 2) || o.give)) return false; } while (o !== T && ++n < 6); return o === T; },
  /* The one that gives way rolls back up to a bus length and a half, then stands until the other one is gone. True while it does. */
  yields(T, dt) {
    const g = T.give, o = g.to, p = T.car.root.position; g.t += dt; T.held = 0;
    if (!o.car?.root.parent || g.t > 40) { T.give = null; return false; } const q = o.car.root.position, far = Math.hypot(q.x - p.x, q.z - p.z);
    if (g.u < 16 && !g.stop && far < 26) {
      const st = 1.7 * dt, was = T.s; T.sure = 1; if (T.s - T.dir * st > 0 && T.s - T.dir * st < T.line.len && busAdvance(T, -T.dir * st)) { g.u += Math.abs(T.s - was); T.v = 0; g.w = 0; return true; }
      T.v = 0; const c = T.by?.car; if (c && typeof BusForce !== 'undefined') BusForce.backUp(c, c.a || 0, 6, .6);
      if ((g.w = (g.w || 0) + dt) < (c ? 5 : 1)) return true; g.stop = 1; if (g.u < 1.5) { T.give = null; T.stay = U.time.value + 12; return false; } // no room behind: somebody else's turn
    }
    T.v = 0; T.by = null; if (g.to.v > .5) g.moved = 1;
    if (g.t > 6 && (far > dim(T.line).L / 2 + dim(o.line).L / 2 + 7 || g.moved && o.v < .1 && g.t > 22)) { T.give = null; return false; } return true;
  },
  /* It leaves early enough to arrive on time. The one the route guide sends you to never takes more than a minute. */
  due(st, d) { const t = Schedule.due(st, d) * (Game.save.items.key ? .5 : 1); return Math.max(1, Math.min(t, this.led({ l: st.line, d }) ? 60 : 1e9) - 24); },
  /* gone once it is well down the street or out of sight */
  gone(T) { const p = T.car.root.position, d = Math.hypot(p.x - Game.P.x, p.z - Game.P.z); return d > 190 || d > 105 && !inView(p.x, p.z, 8); },
  /* off the street, and to the end of the queue */
  back(h, served) { Game.kill(h.T); h.T = null; h.ph = 'wait'; h.w = 0; h.t = served && Schedule.on() ? this.due(h.st, h.d) : rnd(5, 11) * (Game.save.items.key ? .5 : 1); h.s = this.dock(h.st, h.d); },
  update(dt) {
    const P = Game.P, key = Game.save.items.key ? .5 : 1, real = Schedule.on(); this.t -= dt; Schedule.clock += dt;
    if (this.t < 0) {
      this.t = .4; const by = q => Math.abs(q.x - P.x) <= 47 && Math.abs(q.z - P.z) <= 47;
      for (const s of nearbyStops(P.x, P.z, 90, 'curb')) if (!s.now) for (const d of [1, -1]) if (s.line.st[s.i + d] && (by(s) || by(this.pole(s, d))) && !this.a.some(h => h.st === s && h.d === d)) this.a.push(this.entry(s, d, { t: real ? this.due(s, d) : rnd(2.5, 7) * (d > 0 ? 1 : 1.5) * key }));
      this.a = this.a.filter(h => { const far = this.far(h.st, h.d) > (h.T ? 140 : 72) && !(real && h.T && !this.gone(h.T)); if (far && h.T) Game.kill(h.T); return !far; }); this.board();
    }
    let nx = null, nv = -1e9; for (const h of this.a) { h.t -= dt; if (h.ph !== 'wait') continue; if (h.eta > 0) h.eta -= dt; if (h.t > 0) continue; h.w += dt; if (h.rest > 0) { h.rest -= dt; continue; } const berth = this.berth(h); if (berth === null) continue; h.s = berth; const v = this.turn(h); if (v > nv) { nv = v; nx = h; } }
    if (nx && this.busy() < (this.led(nx) ? 4 : 3)) {
      const h = nx, l = h.l, near = u => { const p = l.pos(u), d = Math.hypot(p.x - P.x, p.z - P.z); return d < 125 && (d < 45 || inView(p.x, p.z, 8)); }, steps = [95, 110, 80, 125, 65, 50, 36, 22, 12, 5, 0],
        /* It comes from up the street, not out of the air in front of you. Close by only when the line starts there. */
        from = (real ? [150, 170, 135, 190, 210, 120, 230, ...steps] : steps).map(u => clamp(h.s - h.d * u, 0, l.len)).filter((u, i, a) => !real || h.no > 4 || !near(u) || a.every(near)), free = from.filter(u => busClear(l, u, h.d, null)), sure = (h.no || 0) > 2;
      /* it sets off where nothing fixed stands between it and the stop, if there is such a place */ const open = u => { for (let s = u; (h.s - s) * h.d > 14; s += h.d * 3) { const b = busBlock(l, s, h.d, null); if (b && !b.car && !b.bus && !b.unit) return false; } return true; }, start = sure ? from.find(u => busClear(l,u,h.d,{sure:true})) : free.find(open) ?? free[0];
      if (start === undefined) { h.rest = 2; h.no = (h.no || 0) + 1; }
      else { const T = makeTrain(l, h.d, true); T.side = 1; T.sure = sure; T.s = railLeadS(l,h.d,start); T.v = 11; h.T = T; h.ph = 'in'; h.w = h.no = 0; h.n++; if (typeof Flow === 'undefined' || !Flow.exchange(T,h.st,true)) fillRiders(T,5); ledText(T.car.parts, `${l.id} ${h.d > 0 ? l.ends[1] : l.ends[0]}`); setDoors(T, 0); placeTrain(T); const p = panel(signTex(`${l.id}  ${h.d > 0 ? l.ends[1] : l.ends[0]}`, { bg: '#0d0906', ink: '#ff9a2e', w: 512, h: 72 }), 2.3, .33, 1.3); p.position.set(0, 2.16, -dim(l).L / 2 - .06); p.rotation.y = Math.PI; T.car.root.add(p); }
    }
    for (const h of this.a) {
      const T = h.T, l = h.l; if (!T) continue; const D = (h.s - T.s) * h.d;
      if (h.ph === 'in') { T.v = Math.min(T.v+2.2*dt,11,Math.sqrt(Math.max(0, 2 * 2.8 * D)) + .12); this.go(h,h.d*Math.min(T.v*dt,Math.max(D,0)),dt); if (!h.T) continue; if (D < .06) { T.v = 0; h.ph = 'dock'; h.t = 15; if(typeof Flow !== 'undefined') Flow.exchange(T,h.st); Snd.play('open'); Snd.play('chime'); } placeTrain(T); }
      else if (h.ph === 'dock') { setDoors(T, damp(T.doors, 1, 5, dt)); if (h.t <= 0) { h.ph = 'close'; h.t = 1; Snd.play('close'); } }
      else if (h.ph === 'close') { setDoors(T, damp(T.doors, 0, 6, dt)); if (h.t <= 0) h.ph = 'out'; }
      else if (h.ph === 'out') {
        if (T.dir>0 ? T.s>=l.len : T.s<=0) { this.back(h, 1); continue; }
        T.v = Math.min(l.vmax, T.v + 2.2 * dt); this.go(h,h.d*Math.min(T.v*dt,h.d>0?l.len-T.s:T.s),dt); if (!h.T) continue; placeTrain(T); if (real ? this.gone(T) && Math.abs(T.s - h.s) > 30 : Math.abs(T.s - h.s) > 110) this.back(h, 1); }
      ledTick(T.car.parts, dt);
    }
  },
  door(P) { for (const h of this.a) if (h.ph === 'dock' && h.T.doors > .5) { const r = h.T.car.root, D = dim(h.l); for (const z of D.doors) { const p = r.localToWorld(V3(1.9, 0, z)); if (Math.hypot(p.x - P.x, p.z - P.z) < 3.4) return h; } } return null; }
};
/* ---------------- jobs ---------------- */
const Jobs = {
  j: null, spotNear(x, z, a, b) { for (let k = 0; k < 60; k++) { const q = Math.random() * TAU, d = rnd(a, b), X = x + Math.cos(q) * d, Z = z + Math.sin(q) * d, f = roadAt(X, Z, 30); if (f && f.r.c >= 4 && f.r.n && !f.r.bfb) { const p = f.r.pos(f.s, f.sd * (f.r.w + 1.2)); if (!isWater(p.x, p.z)) return { x: p.x, z: p.z, n: f.r.n, no: 100 + Math.floor(Math.random() * 28) * 100 + Math.floor(Math.random() * 60) }; } } return null; },
  start(P) { if (this.j) { UI.toast('One order at a time', 'Drop off the bag you’ve got first.', 2.4); return; } if (!P) { const s = PLACES.filter(p => p.h && p.B).sort((a, b) => Math.hypot(a.x - Game.P.x, a.z - Game.P.z) - Math.hypot(b.x - Game.P.x, b.z - Game.P.z))[0], q = s.h.pos; UI.toast('Pick up at ' + s.h.name, 'Follow the light beam.', 4); this.j = { ph: 0, P: s }; this.m = Marks.add(q.x, q.z, { tag: 'job', color: '#ff9a2a', r: 3.4, fn: () => this.go(s) }); Game.save.wp = { x: q.x, z: q.z, n: 'Pick up: ' + s.h.name, job: 1 }; Game.reguide(); return; } this.go(P); },
  go(P) { const s = this.spotNear(P.x, P.z, 170, 430); if (!s) { this.j = null; return; } const d = Math.hypot(s.x - P.x, s.z - P.z); this.j = { ph: 1, P, d, t: d / 4.6 + 30, T: d / 4.6 + 30, food: pick(P.h.food)[0] }; Snd.play('sel'); const ad = `${s.no} ${s.n}`; Game.save.wp = { x: s.x, z: s.z, n: 'Deliver to ' + ad, job: 1 }; Marks.clear('job'); this.m = Marks.add(s.x, s.z, { tag: 'job', color: '#ff9a2a', r: 3.2, fn: () => this.drop() }); UI.toast('Delivery: ' + ad, `${this.j.food}. ${Math.round(this.j.t)} seconds. Bikes beat cars.`, 4.5); Game.reguide(); },
  drop() { const j = this.j; if (!j) return; const S = Game.save, late = j.t <= 0, tip = late ? 0 : Math.round(j.t / j.T * (6 + j.d / 60)), pay = Math.round((late ? 2 : 5 + j.d / 55 + tip) * (S.items.tote ? 1.4 : 1) * (S.items.partner ? 1.3 : 1)); S.stats.del = (S.stats.del || 0) + 1; this.end(); Game.earn(pay, late ? 'Late. They noticed.' : `${pick(['“Still hot! Look at that.”', '“You’re a lifesaver.”', '“Keep the change, hon.”', '“That was QUICK.”'])}${tip ? ` $${tip} tip` : ''}`); Snd.play('good'); Game.store(); }, end() { this.j = null; Marks.clear('job'); if (Game.save.wp && Game.save.wp.job) Game.save.wp = null; Game.reguide(); },
  update(dt) { const j = this.j; if (j && j.ph) { const w = Math.ceil(j.t); j.t -= dt; if (j.t < 6 && j.t > 0 && Math.ceil(j.t) !== w) Snd.play('ui'); } }
};
/* gridlocked intersections you can clear */
const JAMS = [['Broad & the Boulevard', 40.0165, -75.1480], ['City Ave & Monument', 40.0030, -75.2240], ['Washington & Columbus', 39.9335, -75.1440], ['Front & Girard', 39.9688, -75.1375], ['63rd & Market', 39.9625, -75.2460], ['22nd & the Parkway', 39.9605, -75.1745], ['Broad & Oregon', 39.9170, -75.1705], ['Main & Ridge, Manayunk', 40.0175, -75.2120], ['Torresdale & Kensington', 40.0055, -75.0990], ['40th & Walnut', 39.9537, -75.2035]].map((j, i) => { return { id: i, n: j[0], ll: [j[1], j[2]] }; });
const Jam = {
  init() { for (const j of JAMS) { const [x, z] = geoXZ(...j.ll), q = roadAt(x, z, 120); const p = q ? q.r.pos(q.s) : V3(x, 0, z); j.x = p.x; j.z = p.z; j.a = q ? q.r.ang(q.s) : 0; j.w = q ? q.r.w : 5; } }, live(j) { return !(Game.save.jams[j.id] > Game.save.stats.time - 600); },
  stream(P) { for (const j of JAMS) { const d = Math.hypot(j.x - P.x, j.z - P.z), on = d < 150 && this.live(j); if (on && !j.G) { const G = new T3.Group(), b = new Batch(), g = new GB(), R = new RNG(j.id + 3); j.y = groundY(j.x, j.z); for (let i = 0; i < 12; i++) { const u = (i % 3 - 1) * j.w * .55, v = ((i / 3 | 0) - 1.5) * 5 + R.r(-.6, .6); b.car(u, .04, v, R.r(-.5, .5), R.pick(CARC)); } for (let i = 0; i < 14; i++) g.cone((R.f() - .5) * j.w * 1.7, 0, R.r(-13, 13), .22, .75, '#ff6a14', { glow: .15 }); b.build(G); G.add(g.mesh()); seatOn(G, j.x, j.z, j.a, 16, 8); W.city.add(G); j.G = G; j.o = []; for (let i = 0; i < 12; i++) { const u = (i % 3 - 1) * j.w * .55, v = ((i / 3 | 0) - 1.5) * 5, p = L2W({ x: j.x, z: j.z, ry: j.a }, u, v); j.o.push(addCol(p.x, p.z, .9, 2.1, j.a, 'jam')); } } else if (!on && j.G) this.rm(j); if (on && d < 17 && !Heat.n && !Miss.on && !Combat.on && Game.mode === 'street' && !UI.open) this.fight(j); if (on && d < 60 && Math.random() < .012) Snd.play('honk'); } },
  rm(j) { disposeTree(j.G); j.G = null; j.o.forEach(rmCol); }, fight(j) { if (Game.veh) Drive.off(1); const n = Game.count(), list = Array.from({ length: Math.min(9, 4 + (n / 6 | 0)) }, () => pick(['cone', 'boot', 'honker', 'ticket', n > 4 ? 'fan' : 'cone', n > 12 ? 'ghost' : 'pigeon'])); Game.streetFight(list, { max: 4, onWin: () => { Game.save.jams[j.id] = Game.save.stats.time; if (j.G) this.rm(j); Game.earn(18, `${j.n} is moving again`); const c = JAMS.filter(q => Game.save.jams[q.id] !== undefined).length; UI.toast('Traffic cleared!', `${j.n}. ${c} of ${JAMS.length} jams busted. Drivers are honking, but nicely.`, 4); Snd.play('crowd'); if (c === JAMS.length && !Game.save.items.buster) { Game.save.items.buster = 1; UI.toast('TRAFFIC BUSTER', 'Every jam in the city, cleared. All damage up 15%.', 6); } Game.store(); } }); UI.toast('GRIDLOCK AT ' + j.n.toUpperCase(), 'Clear his goons to free the intersection.', 3.4); Snd.play('alarm'); }
};
/* lost SEPTA tokens */
const Tok = { a: [], init() { const A = STOPS.filter(s => !s.twin && !s.closed), k = Math.ceil(A.length / 120); A.forEach((s, g) => { if (g % k === 0) { const e = s.curb ? s.sp[0] : s.ent, q = roadAt(e.x, e.z, 20); if (!q) return; const p = q.r.pos(clamp(q.s + 14 * (g % 2 ? 1 : -1), 2, q.r.len - 2), q.sd * (q.r.w + 1.2)); this.a.push({ i: this.a.length, x: p.x, z: p.z }); } }); }, stream(P) { for (const k of this.a) { const d = Math.hypot(k.x - P.x, k.z - P.z); if (d < 70 && !k.m && !Game.save.tok.includes(k.i)) { const g = new GB(); g.add('cyl24', 0, 0, 0, .2, .04, .2, '#ffd34d', { rx: Math.PI / 2, glow: .9 }); g.box(0, 0, .03, .16, .04, .02, '#8a5a12'); k.m = g.mesh(MAT.vc, false); k.m.position.set(k.x, 1 + groundY(k.x, k.z), k.z); W.city.add(k.m); } else if (k.m && d > 90) { disposeTree(k.m); k.m = null; } if (k.m) { k.m.rotation.y = U.time.value * 2.5; if (d < 1.4 && Game.mode === 'street') { disposeTree(k.m); k.m = null; Game.save.tok.push(k.i); Game.earn(5, `Lost token ${Game.save.tok.length} of ${this.a.length}`); } } } } };

/* ---------------- game: street mode and overrides ---------------- */
Object.assign(Game, {
  veh: null, boo: 0, wpn: 0, combo: 0, comboT: 0, style: 0, styleT: 0, guide: null,
  playing() { return ['platform', 'train', 'hub', 'street'].includes(this.mode) && !UI.open; },
  maxHp() { return 100 + (this.perk('hp') ? 25 : 0) + (this.save.items.calm ? 25 : 0); }, maxIce() { return 2 + (this.perk('ice') ? 2 : 0) + (this.save.items.cooler ? 2 : 0); },
  store() { if (this.noSave || !this.space) return; const S = this.save; if (this.mode === 'street') S.pos = [Math.round(this.P.x * 10) / 10, Math.round(this.P.z * 10) / 10, this.P.yaw]; else if (this.line && (this.st || this.T)) { S.pos = null; const q = this.st || this.line.near(this.T.s); S.loc = [this.line.id, q.i, q.name]; } S.day = W.day; try {
      const data = JSON.stringify(S);
      localStorage.setItem(CityScale.save, data);
      this.lastStoredRide = data;
      if (this.saveFailed) { this.saveFailed = false; UI.toast('Ride saved', 'Saving is working again.'); }
    } catch {
      if (!this.saveFailed) UI.toast('Ride could not be saved', 'Check browser storage and free space before closing the game.', 7);
      this.saveFailed = true;
    } },
  wet(x, z) { if (!isWater(x, z)) return false; if (x < TX0) return !Far.deck(x, z); if (terr(x, z) > waterY(x, z) + .1 || deckAt(x, z, this.P.y)) return false; return pierY(x, z) < -999; },
  streetSpace() { return { type: 'street', parent: W.group, fy: (x, z) => groundY(x, z, this.P.y), collide: q => { collide(q, .34); if (collideLive(q, .34, this.P.y)) collide(q, .34); if (this.wet(q.x, q.z)) { q.x = this.P.x; q.z = this.P.z; } for (const id in FRIENDS) { const F = FRIENDS[id]; if (F.m) { const dx = q.x - F.x, dz = q.z - F.z, d = Math.hypot(dx, dz); if (d < .55 && d > 1e-4) { q.x = F.x + dx / d * .55; q.z = F.z + dz / d * .55; } } } } }; },
  toStreet(x, z, yaw = 0, o = {}) { this.mode = 'street'; this.st = null; this.T = null; if (!o.keep) { this.svc.forEach(s => { if (s.T) this.kill(s.T); }); this.svc = []; if (this.leaving) { this.kill(this.leaving); this.leaving = null; } } if (this.coin) { this.coin.forEach(c => disposeTree(c.m)); this.coin = null; } W.ug = 0; W.active = null; const p = V3(x, 0, z); streamWorld(null, 0, p, o.full !== false); this.stations(0, true, p); const q = { x, z }; collide(q, .4); this.setSpace(this.streetSpace(), [q.x, groundY(q.x, q.z), q.z], yaw, 0); streamNear(p, 90); this.line = this.line || LN.L; Snd.style = 'hub'; Snd.train(0, 0); UI._s = ''; UI.strip(); Mates.place(); this.reguide(); this.store(); UI.hud(); this.hoodT = 0; },
  toPlatform(st, from) {
    if (this.veh) Drive.off(1); Hail.clear(); this.line = st.line; this.st = st; this.mode = 'platform'; W.active = st.line.id; Snd.style = this.songFor(st.line); const p = st.line.pos(st.s); streamWorld(st.line, st.s, p, true); W.ug = st.line.ug(st.s); this.stations(st.s, true); const S = Sta.map.get(st); this.S = S; const ph = S.ph; const sp = { type: 'platform', parent: S.grp, floor: ph, collide: q => this.platCollide(q, S) };
    if (from) { const l = S.grp.worldToLocal(from.car.root.localToWorld(V3(this.P.x - .9, 0, this.P.z))), rel = this.relYaw(from.car.root, S.grp); this.setSpace(sp, [clamp(l.x, -2.7, 2.7), ph, l.z], this.P.yaw + rel); } else this.setSpace(sp, [1.2, ph, 10.6], 0, 0); const k = this.save.items.key ? .5 : 1;
    this.svc = [1, -1].filter(d => st.line.st[st.i + d]).map((d, i) => ({ d, t: (from ? (d === from.dir ? 999 : 9) : (i ? 8 : 2.5)) * k, T: null, ph: 'wait' })); if (from) { const s = this.svc.find(s => s.d === from.dir); if (s) { s.T = from; s.ph = 'dock'; s.t = 6; } else this.leaving = from; } this.T = null; Mates.place(); this.reguide(); this.store(); UI._s = ''; UI.strip(); UI.hud();
  },
  songFor(l) { return { L: 'L', B: 'B', P: 'P', M: 'M', G: 'G' }[l.id] || { tram: 'G', rail: 'M', bus: 'hub', tless: 'G', sky: 'P', bullet: 'M' }[l.kind] || 'L'; },
  enterStation(e) { UI.fade(() => { this.toPlatform(e.st); }, `<small>${esc(e.st.line.name)}</small>${esc(e.st.name)}`, .15); },
  exitStation() { const e = this.st.ent; UI.fade(() => this.toStreet(e.x + Math.sin(e.ry + (e.sd > 0 ? -1 : 1) * Math.PI / 2) * .2 - Math.sin(e.ry) * 2.2, e.z - Math.cos(e.ry) * 2.2, e.ry), `<small>${esc(hoodAt(e.x, e.z).n)}</small>${esc(this.st.name)}`, .15); },
  stations(s, now, destination) { if (Final.on) { for (const [, o] of Sta.map) disposeTree(o.grp); Sta.map.clear(); return; } // On arrival the player is still in the previous space until collision has been resolved.
    const p = destination || (this.mode === 'street' ? this.P : this.mode === 'platform' && this.st ? this.st : this.T ? this.T.car.root.position : W.cam.getWorldPosition(V3()));
    const own = this.mode === 'street' ? null : this.line;
    const ok = q => {
      if (q.curb) return false;
      if (q.line !== own && (q.twin || own?.st.some(t => t.twin === q))) return false;
      const dx = Math.abs(q.x - p.x), dz = Math.abs(q.z - p.z);
      if (q.line === own || own?.sharedPlatforms?.has(q)) return dx < 260 && dz < 260;
      return !q.under && !W.deep && Math.hypot(dx, dz) < 200;
    };
    for (const [st, o] of Sta.map) if (!ok(st) && st !== this.st) { disposeTree(o.grp); Sta.map.delete(st); }
    for (const q of nearbyStops(p.x, p.z, 260, 'platform')) if (!Sta.map.has(q) && ok(q)) { buildStation(q); if (!now) return; }
  },
  carCollide(q) { const T = this.T, D = dim(T.line), hl = D.L / 2, sd = T.side || -1, rr = T.line.kind === 'rail'; q.z = clamp(q.z, -hl + .95, hl - .45); const near = D.doors.some(d => Math.abs(q.z - d) < .62), open = T.doors > .8 && near; let r = rr ? .4 : .9; if (near || q.z < -hl + 2) r = 1.12; const road = T.line.street && T.line.kind !== 'tram'; if (q.z < -hl + 1.5) { if (road) q.x = Math.max(q.x, -.2); else q.x = Math.min(q.x, .2); } for (const m of T.riders) if (m.stand) { const p = m.m.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < .42 && d > 1e-4) { q.x = p.x + dx / d * .42; q.z = p.z + dz / d * .42; } } q.x = clamp(q.x, open && sd < 0 ? -2 : -r, open && sd > 0 ? 2 : r); },
  board(T) { const src = this.space.parent, l = T.car.root.worldToLocal(src.localToWorld(V3(this.P.x, 0, this.P.z))), rel = this.relYaw(src, T.car.root), D = dim(T.line), st = this.st || (Hail.a.find(h => h.T === T) || {}).st; if (this.veh) Drive.off(1); const dz = D.doors.reduce((a, b) => Math.abs(b - l.z) < Math.abs(a - l.z) ? b : a); this.mode = 'train'; this.line = T.line; this.T = T; T.side = T.side || -1; Hail.clear(T); this.svc.forEach(s => { if (s.T && s.T !== T) this.kill(s.T); }); this.svc = []; T.at = st; T.state = 'dwell'; T.dw = 3; T.next = null; this.st = null; this.setSpace({ type: 'train', parent: T.car.root, floor: 0, collide: q => this.carCollide(q) }, [T.side * .75, 0, dz], this.P.yaw + rel); this.save.stats.rides++; this.save.modes[T.line.kind] = 1; Snd.play('step'); Snd.style = this.songFor(T.line); Mates.place(); this.reguide(); this.coins(); UI._s = ''; UI.strip(); if (this.save.tut === 1) { this.save.tut = 2; setTimeout(() => UI.toast('Walk to the front window', 'Best seat in the city. C takes photos, F speeds things up.', 5), 1500); } },
  stepOff() { const T = this.T, st = T.at; Snd.play('step'); if (this.coin) { this.coin.forEach(c => disposeTree(c.m)); this.coin = null; } if (this.opp) { this.kill(this.opp); this.opp = null; } if (!st.curb) { this.toPlatform(st, T); return; } const w = T.car.root.localToWorld(V3(2.7, 0, this.P.z)), rel = this.relYaw(T.car.root, W.group), y = this.P.yaw + rel; const d = T.dir; this.toStreet(w.x, w.z, y, { keep: 1, full: false }); Hail.a.push(Hail.entry(st, d, { l: T.line, s: T.s, T, ph: 'dock', t: 4 })); },
  enterHub(h) { UI.fade(() => { this.svc.forEach(s => { if (s.T) this.kill(s.T); }); this.svc = []; if (this.leaving) { this.kill(this.leaving); this.leaving = null; } buildHub(h); W.city.visible = false; this.mode = 'hub'; this.hub = h; Snd.style = 'hub'; Snd.train(0, 0); Snd.ambience(.16); this.setSpace({ type: 'hub', parent: Hub.grp, floor: .03, collide: q => this.hubCollide(q) }, [0, .03, 19], 0, .06); Mates.place(); UI.strip(); this.reguide(); }, `<small>NJ Transit Atlantic City Line</small>${esc(h.name)}`, .5); },
  leaveHub() { if (!this.hub) return; UI.fade(() => { if (!this.hub) return; const st = this.hub.st; if (Combat.on) Combat.end(true); Mates.a.forEach(m => m.m.removeFromParent()); W.cam.removeFromParent(); W.scene.add(W.cam); closeHub(); W.city.visible = true; Snd.ambience(0); this.hub = null; this.toPlatform(st); }, 'Back to Lindenwold'); },
  afterMini() { const s = this.space; W.cam.removeFromParent(); s.parent.add(W.cam); this.mode = s.type; W.cam.fov = 72; W.cam.rotation.z = 0; W.cam.updateProjectionMatrix(); this.hand.visible = false; },
  play(h) { Mini.run(h.mini || h.act, h.name, st => { this.afterMini(); if (st && h.mini) this.stamp(h, st); else { if (st && !h.mini) { UI.toast('Shift’s over', pick(['“You wanna come back tomorrow?”', '“You got hands, kid.”', '“Not bad for a tourist.”']), 3); } Inp.lock(); } }); },
  coins() { if (this.coin) this.coin.forEach(c => disposeTree(c.m)); this.coin = []; const hl = dim(this.T.line).L / 2; if (Math.random() < .7) for (let i = 0; i < 1 + (Math.random() < .4); i++) { const g = new GB(); g.add('cyl24', 0, 0, 0, .11, .025, .11, '#ffd34d', { rx: Math.PI / 2, glow: .8 }); g.add('cyl24', 0, 0, 0, .05, .03, .05, '#8a5a12', { rx: Math.PI / 2 }); const m = g.mesh(); m.position.set(rnd(-.35, .35), .5, rnd(-hl + 2, hl - 1.2)); this.T.car.root.add(m); this.coin.push({ m }); } },
  arena() { const hl = dim(this.T.line).L / 2, x = this.T.line.kind === 'rail' ? .4 : .85; return { x0: -x, x1: x, z0: -hl + 1.6, z1: hl - .7, spawn: () => V3(rnd(-x, x) * .6, 0, Math.random() < .72 ? hl - .8 : -hl + 1.8) }; },
  streetFight(list, o) { const P = this.P, R = o.R || 15; Combat.start(W.group, { x0: P.x - R, x1: P.x + R, z0: P.z - R, z1: P.z + R, gy: P.y, street: 1, spawn: o.at || (() => { for (let k = 0; k < 20; k++) { const a = Math.random() * TAU, d = o.R ? rnd(11, 17) : rnd(7, 12), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (!solidAt(x, z, .6) && !this.wet(x, z)) return V3(x, groundY(x, z, P.y), z); } return V3(P.x + 6, P.y, P.z); }) }, list, o); },

  /* ---------- what can I do right here? ---------- */
  inter() {
    const P = this.P, m = this.mode, a = [], add = (x, z, r, t, f, pr = 0) => { const d = Math.hypot(P.x - x, P.z - z); if (d < r) a.push([d + pr, t, f, near(d, r)]); }; const S = this.save;
    if (m === 'platform') {
      const st = this.st, D = dim(this.line), s = this.svc.find(q => q.ph === 'dock' && Math.sign(P.x) === q.d && Math.abs(P.x) > 1.7); if (s) a.push([.1, `Board the ${vehName(this.line)} to ${s.d > 0 ? this.line.ends[1] : this.line.ends[0]}`, () => this.board(s.T)]); const xf = transfersAt(st), at = Math.abs(P.x) < 3 && P.z > 9 && P.z < 12.6;
      if (at) { if (st.line.id === 'P' && st.name === 'Lindenwold') a.push([.2, 'NJ Transit to Atlantic City', () => this.enterHub(HUBS.find(h => h.id === 'shore'))]); a.push([.3, 'Up to the street'.replace('Up', st.under ? 'Up' : 'Down'), () => this.exitStation()]); } if (Math.abs(P.x) < 3 && P.z > 16.6 && P.z < 20.4) { if (st.line.id === 'P' && st.name === 'Lindenwold') a.push([.3, 'Down to the street', () => this.exitStation()]); xf.slice(0, 1).forEach(x => a.push([.3, 'Transfer to the ' + x.line.name, () => this.xfer(x)])); } xf.slice(1, 5).forEach((x, i) => add((i % 2 ? 1 : -1) * 1.9, 21.6 + (i >> 1) * 3, 1.5, 'Transfer to the ' + x.line.name, () => this.xfer(x)));
      add(-1.2, -8.6, 1.9, 'Read the map', () => UI.passport('map')); this.S.ppl.forEach((p, i) => add(p.position.x, p.position.z, 1.5, 'Talk', () => this.talk(p, this.S.lines[i])));
    } else if (m === 'train' && Cab.on) a.push([1, 'Hand the controls back', () => Cab.leave()]); else if (m === 'train') { const T = this.T, sd = T.side || -1; if (!Combat.on && !Final.on && T.state !== 'final' && P.z < -dim(T.line).L / 2 + 3) a.push([.6, `Drive the ${vehName(T.line)}`, () => Cab.take()]); if (T.state === 'dwell' && T.doors > .5 && P.x * sd > -.3 && dim(T.line).doors.some(d => Math.abs(P.z - d) < 1)) a.push([.05, 'Step off at ' + T.at.name, () => this.stepOff()]); if (!Combat.on && !Final.on) { Mates.a.forEach(f => !f.pet && FRIENDS[f.id] && add(f.x, f.z, 1.3, 'Talk to ' + FRIENDS[f.id].name, () => QUEST[f.id](1))); T.riders.forEach(r => add(r.m.position.x, r.m.position.z, 1.15, 'Talk', () => this.talk(r.m, r.line))); } }
    else if (m === 'hub') { const h = this.hub; if (P.z > 20) a.push([.2, 'Back to the train', () => this.leaveHub()]); if (!Combat.on) { add(-4.6, -19, 2.2, 'Play: ' + MGS[h.mini].title, () => this.play(h)); add(Hub.cart[0], Hub.cart[1], 2.8, 'Buy a snack', () => this.menu(h)); Hub.npcs.forEach(n => n.line && add(n.m.position.x, n.m.position.z, 2, 'Talk', () => this.talk(n.m, n.line))); } }
    else if (m === 'street' && !Combat.on) {
      const v = this.veh, slow = !v || !v.airborne && (v.rd ? Math.hypot(v.rd.vx,v.rd.vz) : Math.abs(v.v)) < 3.5; if (slow) { const h = Hail.door(P); if (h) a.push([.05, `Board the ${vehName(h.l)} to ${h.d > 0 ? h.l.ends[1] : h.l.ends[0]}`, () => this.board(h.T)]); for (const e of ENTS) if (!e.one && Math.abs(e.x - P.x) < 4 && Math.abs(e.z - P.z) < 4) { const rl = e.st.line.rel(e.st.s), w = e.st.under || rl < -2 ? 'Down' : rl > 3 ? 'Up' : 'Over'; add(e.x, e.z, 3, `${w} to the ${e.st.line.kind === 'rail' ? bul(e.st.line) + ' Line' : e.st.line.id === 'P' ? 'PATCO' : e.st.line.id} · ${e.st.name}`, () => this.enterStation(e)); } }
      if (v) { if (slow) { DOCKS.forEach(d => v.type === 'bike' && !v.own && add(d.x, d.z, 4, 'Dock the bike', () => { this.veh.gone = 1; Drive.off(); })); a.push([5, v.K?.animal ? 'Dismount' : v.type === 'bike' ? 'Hop off' : v.T ? 'Park the bus' : 'Park it', () => Drive.off(), near(Math.abs(v.v), 3.5)]); } }
      else {
        DOCKS.forEach(d => { if (Math.abs(d.x - P.x) < 5 && Math.abs(d.z - P.z) < 5) add(d.x, d.z, 3.4, 'Take a bike share ($1)', () => { if (S.cash >= 1) { S.cash -= 1; UI.hud(); } Drive.on('bike', P.x, P.z, d.a + (Math.cos(P.yaw - d.a) < 0 ? Math.PI : 0)); }); }); SHARES.forEach((c, i) => { if (c.taken || Math.abs(c.x - P.x) > 12 || Math.abs(c.z - P.z) > 12) return; const [x, z] = nearestOn(c, P); add(x, z, c.line ? 2.6 : 3, c.own === 'hot' ? 'Get back in the hot ' + MOTORS[c.mot].s : c.mot === 'horse' ? 'Mount horse' : c.mot ? 'Get in your ' + MOTORS[c.mot].s : c.own === 'car' ? 'Get in your car' : c.own ? 'Hop back on the bike' : c.line ? `Drive the ${c.line.id} bus` : c.paid ? 'Get back in the share car' : 'Drive the share car ($8)', () => takeShare(i)); });
        for (const id in FRIENDS) { const F = FRIENDS[id]; if (F.m) add(F.x, F.z, 2.6, 'Talk to ' + F.name, () => Pals.talk(id), -1); } Mates.a.forEach(f => !f.pet && FRIENDS[f.id] && add(f.x, f.z, 1.8, 'Talk to ' + FRIENDS[f.id].name, () => QUEST[f.id](1)));
        for (const p of PLACES) { if (p.dist > 60) continue; const l = q => L2W(p, q[0], q[1]); if (p.h) { const h = p.h, mk = l(p.mark || p.B.mark); if (h.mini && !(p.walk && !p.B.counter)) add(mk.x, mk.z, p.shop ? 1.7 : 2.6, 'Play: ' + MGS[h.mini].title, () => this.play(h), -.5); if (h.id === 'trucks') { const c = l([0, -3.6]); add(c.x, c.z, 9, 'Order: ' + h.sig, () => this.menu(h), 1); add(mk.x, mk.z, 2, 'Work the lunch rush (paid)', () => this.play(h), -.3); } if (p.B && p.B.counter) { const c = l(p.B.counter); add(c.x, c.z, 2.3, 'Order at the counter', () => this.menu(h)); if (!h.mini && h.act) { const w = l([p.B.mark[0], p.B.mark[1]]); add(w.x, w.z, 1.8, MGS[h.act].title + ' (paid)', () => this.play(h)); } const b = l([-p.w / 2 + 1.6, 1.3]); add(b.x, b.z, 1.7, 'Job board: run a delivery', () => Jobs.start(p), .3); if (p.B.juke) { const j = l(p.B.juke); add(j.x, j.z, 1.3, 'Jukebox', () => this.juke()); } } else if (!p.npcs.length || h.id !== 'trucks') { if (!p.shop) add(mk.x, mk.z, 4.2, 'Grab a snack from the cart', () => this.menu(h), 1.6); } } if (p.store && p.B.counter) { const s = p.store; s.sell.forEach((k, i) => { const w = l([-p.w / 2 + 1.5 + i * 2.1, -1.8]); add(w.x, w.z, 1.35, S.items[k] ? `${ITEMS[k][0]} (yours)` : `Buy: ${ITEMS[k][0]} ($${ITEMS[k][1]} · ${Bank.debit() ? 'debit' : 'cash'})`, () => this.buy(k)); }); if (s.menu) { const c = l(p.B.counter); add(c.x, c.z, 2.2, 'Order at the counter', () => this.menu({ kind: 'mart', name: s.name, food: s.menu })); } } for (const n of p.npcs) { const w = L2W(p, n.m.position.x, n.m.position.z); add(w.x, w.z, 1.7, 'Talk', () => this.talk(n.m, n.line)); } }
        for (const q of Peds.a) if (q.r && Math.abs(q.x - P.x) < 1.6 && Math.abs(q.z - P.z) < 1.6) add(q.x, q.z, 1.4, 'Talk', () => { q.st = 9e9; setTimeout(() => q.st = 0, 4000); this.talk(null, pick(Math.random() < .5 ? SAY : STREETSAY)); }, .6);
      }
    }
    for (const f of INTER) f(add, a, m, P); a.sort((x, y) => x[0] - y[0]); this.act = a[0] ? a[0][2] : null; UI.prompt(a[0] && !UI.fading && !this.cam ? a[0][1] : null, a[0] && a[0][3]);
  },
  talk(m, line) { Snd.play('ui'); UI.say(pick(['Rider', 'Regular', 'Neighbor', 'Local', 'Old head', 'Commuter']), line); if (m) { m.rotation.z = .06; setTimeout(() => m.rotation.z = 0, 200); } if (Math.random() < .22 && !(this.tipT > this.save.stats.time)) { this.tipT = this.save.stats.time + 25; if (Math.random() < .5) this.earn(Math.floor(rnd(1, 4)), '“You dropped this.”'); else this.heal(8); } },
  juke() { const k = ['hub', 'L', 'B', 'G', 'P', 'M', 'menu'], n = { hub: 'Corner Store Groove', L: 'El Train Soul', B: 'Broad Street Strut', G: 'Girard Swing', P: 'Bridge Runner', M: 'Main Line Mellow', menu: 'Golden Hour' }; this.song = k[(k.indexOf(this.song || 'hub') + 1) % k.length]; Snd.style = this.song; Snd.play('coin'); UI.toast('Now playing', n[this.song], 2.6); },
  buy(k) { const S = this.save, I = ITEMS[k]; if (S.items[k]) { UI.say('Shopkeeper', 'You already got one of them, hon.'); return; } if (!Bank.pay(I[1], I[0])) { Snd.play('bad'); UI.toast(`$${I[1]} needed. ${Bank.paymentLabel()}`, 'Deliveries, paid shifts, minigames, jams and goons all pay.', 3.4); return; } const got = GUN[k] || k === 'ammo' ? Arms.give(k) : I[2]; if (k !== 'ammo') S.items[k] = 1; if (k === 'whizgun') S.whiz = 100; Snd.play('stamp'); UI.toast(I[0], got, 4.5); UI.hud(); UI.weapons(); this.store(); },
  menu(h) {
    const S = this.save, it = h.food, food = h.kind === 'food'; UI.card(`<h2>${esc(food || h.kind === 'mart' ? h.name : 'What’ll it be?')}</h2><p class="lead">${Bank.paymentLabel()} · Health ${Math.ceil(S.hp)}/${this.maxHp()}</p><div class="dishes">${it.map((f, i) => `<button data-i="${i}" ${Bank.available() < f[1] ? 'class="no"' : ''}><img src="${foodIcon(foodKey(f[0]))}" alt=""><b>${esc(f[0])}</b><span>+${f[2]} Health${f[3] === 'speed' ? ', fast feet' : f[3] === 'ice' ? ', refills water ice' : ''}</span>${food && i === 0 ? '<mark>earns the stamp</mark>' : ''}<em>$${f[1]}</em></button>`).join('')}</div><div class="row"><button id="mx">I’m good</button></div>`, 1); $('mx').onclick = () => UI.card(null);
    $('card').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const f = it[+b.dataset.i]; if (!Bank.pay(f[1], f[0])) { if (S.cash + Game.save.bank.balance < 3 && !Bank.debit() && !this.freebie) { this.freebie = 1; S.cash += 12; UI.toast('“Ay, you’re short. Here.”', 'A stranger hands you $12. Philly’s like that.', 4); UI.hud(); this.menu(h); return; } Snd.play('bad'); UI.toast('Not enough funds', Bank.paymentLabel(), 3); return; } UI.card(null); UI.hud(); if (/steak|whiz/i.test(f[0])) S.whiz = 100; Eat.start(f[0], () => { if (f[3] === 'speed') this.buff.speed = 100; if (f[3] === 'ice') S.ice = this.maxIce(); this.heal(f[2]); if (food && f[0] === h.sig) { this.buff.power = 120; this.stamp(h, 1); } else UI.say('You', pick(['Oh, that’s GOOD.', 'Worth the trip alone.', 'I need a minute.', 'Get outta here. That’s perfect.', 'I’m moving in.'])); UI.hud(); }); });
  },
  stamp(h, st) { const S = this.save, had = S.stamps[h.id]; if (had) { S.stamps[h.id] = Math.max(st, had); if (S.target === h.id) S.target = null; UI.hud(); Inp.lock(); this.reguide(); return; } return Game._stamp(h, st); },
  xfer(st) { UI.fade(() => { this.svc.forEach(s => { if (s.T) this.kill(s.T); }); this.svc = []; if (this.leaving) { this.kill(this.leaving); this.leaving = null; } W.cam.removeFromParent(); this.toPlatform(st); }, `<small>Transfer</small>${esc(st.line.name)}`, .25); },

  /* ---------- guidance ---------- */
  goalOf() {
    const S = this.save; if (S.wp) return { x: S.wp.x, z: S.wp.z, n: S.wp.n }; if (Mates.has('gabe') && S.q.gabe === 1) return { st: stn('P', '8th–Market'), n: 'Gabe · PATCO at 8th–Market', gabe: true }; for (const id in QUEST) { const m = Marks.a.find(m => m.tag === id); if (m && Mates.a.length + (S.track === id) > 0 && (Mates.has(id) || S.track === id || id === 'dox' && Mates.has('valerie') || id === 'jameo' && Mates.has('winston'))) return { x: m.x, z: m.z, n: FRIENDS[id].name, q: id }; } if (Mates.has('lyle')) return { x: -45, z: 0, n: 'City Hall, with Lyle' }; if (Mates.has('valerie') || Mates.has('winston')) { const F = FRIENDS[Mates.has('valerie') ? 'dox' : 'jameo']; return { x: F.x, z: F.z, n: 'Back to ' + F.name }; }
    if (S.track && FRIENDS[S.track] && !Pals.done(S.track)) { const m = Marks.a.find(m => m.tag === S.track), F = FRIENDS[S.track]; return m ? { x: m.x, z: m.z, n: F.name, q: S.track } : { x: F.x, z: F.z, n: 'Meet ' + F.name }; }
    let h = HUBS.find(q => q.id === S.target && !S.stamps[q.id]); const left = HUBS.filter(q => !S.stamps[q.id]); const bl = Object.keys(LBOSS).filter(l => !S.bosses.includes(LBOSS[l]) && PassportProgress.lineReady(l, S)); const pos = q => q.pos ? { x: q.pos.x, z: q.pos.z } : { x: q.st.x, z: q.st.z }; if (!h && PassportProgress.keys(S) === 11 && !S.s8?.shell && !S.done) { const ids = PassportProgress.missing(S); if (ids.length) { const id = ids.reduce((a,b) => Trip.to(FRIENDS[b].x, FRIENDS[b].z).c < Trip.to(FRIENDS[a].x, FRIENDS[a].z).c ? b : a); const F = FRIENDS[id], m = Marks.a.find(m => m.tag === id); return { x: m ? m.x : F.x, z: m ? m.z : F.z, n: 'Finish ' + F.name + '’s quest', q: id }; } } if (!h && !bl.length && !PassportProgress.ready(S) && left.length) { left.forEach(q => { const p = pos(q); q._c = q.pos ? Trip.to(p.x, p.z).c : Trip.D[q.st.g] + 10; }); h = left.reduce((a, b) => b._c < a._c ? b : a); } if (h) return { ...pos(h), n: h.name, h };
    if (bl.length) { const l = this.line && bl.includes(this.line.id) && this.mode !== 'street' ? this.line.id : bl[0], q = LN[l].st.filter(s => !s.closed).reduce((a, b) => Trip.D[b.g] < Trip.D[a.g] ? b : a); return { st: q, n: EN[BOSSKEY[LBOSS[l]]].name, boss: l }; } if (!S.done && PassportProgress.ready(S)) return { st: LN.L.st.filter(s => !s.closed).reduce((a, b) => Trip.D[b.g] < Trip.D[a.g] ? b : a), n: '???', boss: 'L' }; return null;
  },
  reguide() {
    if (!this.space || this.mode === 'title' || this.mode === 'end') return; const P = this.P, m = this.mode, T = this.T; if (m === 'hub') { this.guide = null; UI.goal(this.save.stamps[this.hub.id] ? 'Stamped! The train back is behind you.' : 'Step onto the <b>gold circle</b> to play.'); return; } const at = m === 'platform' ? this.st : m === 'train' ? (T.next || T.at) : null; Trip.run(at ? { st: at } : { x: P.x, z: P.z }, this.veh ? (this.veh.K || this.veh.type === 'car' ? 14 : 8.5) : 4.8); const g = this.goalOf(); if (!g) { this.guide = null; UI.goal('<b>You did it all.</b> The whole city’s yours.'); return; }
    const N = `<b>${esc(g.n)}</b>`, L = l => l.id === 'P' ? 'PATCO' : l.kind === 'rail' ? bul(l) + ' Line' : l.kind === 'sky' ? 'Skytrain ' + l.id : l.kind === 'bullet' ? 'Bullet train ' + l.id : l.kind === 'metro' ? 'the ' + l.id : (l.kind === 'bus' ? 'Bus ' : l.kind === 'tless' ? 'Trackless ' : 'Trolley ') + l.id, tow = (l, d) => d > 0 ? l.ends[1] : l.ends[0]; if (g.boss && at && at.line.id === g.boss) { this.guide = null; UI.goal(`${N} is on this line. Ride any ${g.boss === 'P' ? 'PATCO' : g.boss} train to face him.`); UI._s = ''; return; }
    if(m==='street' && this.save.wp && !this.save.wp.job){
      const path=StreetGPS.update(P,this.save.wp,!!this.veh);
      if(path && path.length>3){
        const next=path.turn, target=next?.p||path.points.at(-1);
        this.guide={wx:target.x,wz:target.z};
        const cue=next ? next.action+' <b>'+esc(next.n)+'</b> in '+Math.round(next.d/.3)+' m. ' : '';
        UI.goal(N+' · '+(path.drive?'Drive':'Walk')+' · '+cue+Math.round(path.length/CityScale.units)+' m by street.'+(path.walk?' Then walk about '+Math.round(path.walk/.3)+' m.':''));
        return;
      }
    }
    let end = g.st, legs, direct = false; if (!end && !g.h?.st?.line || g.x !== undefined) { if (g.h && !g.h.pos) end = g.h.st; else { const r = Trip.to(g.x, g.z); if (!r.st) direct = true; end = r.st; } } legs = end && !direct ? Trip.path(end) : []; const last = end, walkEnd = !direct && g.x !== undefined && !(g.h && !g.h.pos);
    if (m === 'street') { const d = g.x !== undefined ? Math.round(Math.hypot(g.x - P.x, g.z - P.z) / CityScale.units) : 0; if (direct) { this.guide = { wx: g.x, wz: g.z }; UI.goal(`${N}: ${d > 950 ? (d / 1000).toFixed(1) + ' km' : d + ' m'} that way.`); return; } const w = legs[0], r = legs.find(l => l.t === 'ride'), a = r ? r.from : w ? w.to : end, wp = a.curb ? a.sp[r && r.dir < 0 ? 1 : 0] : a.ent; this.guide = { wx: wp.x, wz: wp.z, dir: r && r.dir, off: r && r.to, line: r && r.line, st: a }; const nx = legs[legs.indexOf(r) + 1], nr = legs.slice(legs.indexOf(r) + 1).find(l => l.t === 'ride'); UI.goal(r ? `${N}: walk to <b>${esc(a.name)}</b>, take <b>${L(r.line)}</b> toward ${esc(tow(r.line, r.dir))}, off at ${esc(r.to.name)}${nr ? `, then ${L(nr.line)}` : ''}.` : `${N}: head to <b>${esc(a.name)}</b>.`); return; }
    const f = legs[0]; if (m === 'platform') { if (g.gabe && at === g.st) { this.guide = null; UI.goal('Gabe: look for the sealed archive hatch on this platform.'); return; } if (!f) { this.guide = g.h && !g.h.pos ? { x: 1, off: at, hub: 1 } : { exit: 1, off: at }; UI.goal(g.h && !g.h.pos ? `Take <b>NJ Transit</b> by the stairs to ${N}.` : `${N} is upstairs and out. Take the <b>stairs to the street</b>.`.replace('upstairs', at.under ? 'upstairs' : 'downstairs')); } else if (f.t === 'xfer') { this.guide = { x: f.to, off: at }; UI.goal(`${N}: transfer to <b>${L(f.to.line)}</b> by the stairs.`); } else if (f.t === 'walk') { this.guide = { exit: 1, off: at }; UI.goal(`${N}: go to the <b>street</b> and walk to ${esc(f.to.name)}.`); } else { this.guide = { dir: f.dir, off: f.to, line: f.line }; const n = legs.slice(1).find(l => l.t === 'ride'); UI.goal(`${N}: board toward <b>${esc(tow(f.line, f.dir))}</b>, off at ${esc(f.to.name)}${n ? `, then ${L(n.line)}` : ''}.`); } }
    else { if (f && f.t === 'ride' && f.dir === T.dir) { this.guide = { dir: f.dir, off: f.to }; const n = T.line.st.filter(q => (q.i - at.i) * T.dir > 0 && (f.to.i - q.i) * T.dir >= 0 && !this.passes(T, q)).length + (T.next ? 1 : 0), nn = legs[1]; UI.goal(`${N}: ${n} stop${n > 1 ? 's' : ''} to <b>${esc(f.to.name)}</b>${nn ? `, then ${nn.t === 'xfer' ? L(nn.to.line) : 'walk to ' + esc(nn.to.name)}` : ''}.`); } else { const wrong = f && f.t === 'ride'; this.guide = { off: at, back: wrong }; UI.goal(wrong ? `Wrong way for ${N}. Get off at <b>${esc(at.name)}</b> and turn around.` : `Get off at <b>${esc(at.name)}</b> for ${N}.`); } } UI._s = '';
  },
  dist(a, b) { Trip.run({ st: a }); return Trip.D[b.g]; }, tip() { },

  /* ---------- fighting, Philly style ---------- */
  arms() { const I = this.save.items, a = ['pretzel', I.bat ? 'bat' : 'hoagie']; if (I.whizgun) a.push('whiz'); if (I.chair) a.push('chair'); if (I.cannon) a.push('cannon'); return a; },
  buildHand() {
    const H = this.hand = new T3.Group(), sl = '#2f5fa8', sk = '#d9a07a', arm = g => { g.rod(V3(.12, -.3, .22), V3(0, -.02, 0), .045, sl); g.sph(0, 0, -.02, .055, sk); }; this.hands = {}; const mk = (k, f, m2) => { const g = new GB(), G = new T3.Group(); arm(g); if (f) f(g); G.add(g.mesh(MAT.vc, false)); if (m2) G.add(m2); H.add(G); this.hands[k] = G; G.visible = false; }; const p = new T3.Mesh(pretzelGeo, MAT.vc); p.position.set(-.02, .07, -.07); p.scale.setScalar(.62); p.rotation.set(-.3, .3, 0); this.handP = p; mk('pretzel', null, p); const h = foodMesh('hoagie', 1.05); h.rotation.set(0, 1.2, 1.15); h.position.set(-.04, .2, -.16); mk('hoagie', null, h); mk('bat', g => { g.rod(V3(0, -.05, 0), V3(-.12, .62, -.3), .022, '#c98d50'); g.rod(V3(-.06, .28, -.15), V3(-.14, .72, -.35), .036, '#c98d50'); }); mk('whiz', g => { g.cyl(.02, -.02, -.02, .06, .17, '#ffb02a'); g.rod(V3(0, .05, -.05), V3(-.02, .07, -.4), .026, '#c8ccd0'); g.cone(-.02, .055, -.44, .03, .05, '#e0243a', { rx: -Math.PI / 2 }); }); mk('chair', g => { g.box(0, .1, -.22, .26, .02, .22, '#3aa06a', { rx: .5 }); g.box(0, .22, -.14, .26, .2, .02, '#3aa06a', { rx: .3 }); for (const s of [-.13, .13]) { g.rod(V3(s, -.04, -.1), V3(s, .33, -.15), .008, '#ddd'); g.rod(V3(s, -.08, -.3), V3(s, .11, -.12), .008, '#ddd'); } }); mk('cannon', g => { g.rod(V3(.02, .02, .12), V3(-.02, .06, -.52), .075, '#6d7276'); g.rod(V3(-.02, .06, -.5), V3(-.025, .065, -.58), .09, '#f26a1b'); g.cyl(.02, .1, -.02, .05, .16, '#c98d2a'); g.add('torusT', .02, .06, -.2, .09, .09, .5, '#c8ccd0'); }); { const g = new GB(); g.add('cyl24', 0, 0, 0, .3, .035, .3, '#9aa0a4', { rx: Math.PI / 2 }); g.add('torusT', 0, 0, .01, .3, .3, .5, '#6d7276'); g.add('torusT', 0, 0, .02, .17, .17, .4, '#6d7276'); g.box(0, 0, .05, .16, .04, .05, '#33383f'); this.lid = g.mesh(MAT.vc, false); this.lid.position.set(-.42, -.3, -.5); this.lid.scale.setScalar(.62); this.lid.visible = false; W.cam.add(this.lid); } H.scale.setScalar(.8); H.position.set(.34, -.27, -.5); W.cam.add(H);
  },
  fight(dt) {
    this.cd -= dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; this.styleT -= dt; if (this.styleT <= 0 && this.style) { this.style = 0; UI.style(0); } this.dash = Math.max(0, (this.dash || 0) - dt); this.dashCd = (this.dashCd || 0) - dt; const A = this.arms(); if (this.wpn >= A.length) this.wpn = 0; const w = A[this.wpn], arm = this.playing() && !this.cam && !UI.fading && !this.veh && !Eat.m, fight = Combat.on || Final.on || Sand.brawl(w); const out = arm && (fight || this.wd > 0 || KnifeAnim.is(w)); this.wd = Math.max(0, (this.wd || 0) - dt); this.hand.visible = out; for (const k in this.hands) this.hands[k].visible = k === w; const rate = { pretzel: this.perk('rate') ? .24 : .32, hoagie: .4, bat: .46, whiz: .07, chair: 2.6, cannon: .5 }[w] || KnifeAnim.data[w]?.rate || GUN[w].rate, k = clamp(1 - this.cd / rate); const hit = Inp.hit, dn = Inp.down; const bl = this.blk = arm && fight && !(GUN[w] && !Inp.k.has('control')) && (Inp.rdown || Inp.k.has('control')); if (bl && !this.blk0) this.blkT = U.time.value; this.blk0 = bl; this.lid.visible = bl; if (bl) { this.hand.visible = false; this.lid.position.x = damp(this.lid.position.x, -.1, 18, dt); this.lid.position.y = damp(this.lid.position.y, -.2, 18, dt); } else this.lid.position.set(-.42, -.3, -.5);
    let sw = 0; if (w === 'pretzel') { this.hand.position.set(.34 - Math.sin(k * Math.PI) * .14, -.27 + (k < 1 ? Math.sin(k * Math.PI) * .12 : 0) + Math.sin(this.P.bob) * .008, -.5 - Math.sin(k * Math.PI) * .16); this.handP.visible = k > .7; this.hand.rotation.set(0, 0, 0); } else if (w === 'hoagie' || w === 'bat') { sw = k < 1 ? Math.sin(Math.min(1, k * 1.5) * Math.PI) : 0; const d = this.combo % 2 ? -1 : 1; this.hand.position.set(.34 - sw * .3 * (d > 0 ? 1 : .6), -.27 + sw * .1, -.5 - sw * .22); this.hand.rotation.set(-sw * 1.1, sw * .9 * d, sw * 1.2 * d); } else if (GUN[w]) Arms.hold(this.hand, w, dt); else { const rc = w === 'chair' && k < .25 ? 1 - k * 4 : 0; this.hand.position.set(.34, -.27 - (w === 'chair' && k < 1 ? .5 * (1 - k) : 0) + Math.sin(this.P.bob) * .008, -.5 + (w === 'whiz' && dn ? rnd(-.01, .01) : 0) + (this.chg || 0) * .08 - rc * .2); this.hand.rotation.set(0, 0, 0); }
    const dir = () => V3(0, 0, -1).applyEuler(W.cam.rotation), org = d => { const o = W.cam.position.clone().addScaledVector(d, .35); o.y -= .12; o.x += Math.cos(this.P.yaw) * .1; o.z -= Math.sin(this.P.yaw) * .1; return o; }; const pw = (this.buff.power > 0 ? 1.5 : 1) * (this.perk('dmg') ? 1.3 : 1) * (this.save.items.buster ? 1.15 : 1);
    if (KnifeAnim.is(w)) { KnifeAnim.update(this,w,dt,arm,bl,fight,pw); return; } this.knifeState = null;
    if (GUN[w]) Arms.use(this, w, arm && !bl, hit, dn, pw, dir, org, dt); else if (arm && !bl && fight) {
      if (w === 'pretzel' && (hit || dn) && this.cd <= 0) { this.cd = rate; const d = dir(); Combat.throwPretzel(org(d), d); }
      else if ((w === 'hoagie' || w === 'bat') && (hit || dn) && this.cd <= 0) { this.cd = rate; const n = this.combo = this.comboT > 0 ? (this.combo + 1) % 3 : 0; this.comboT = 1.1; Snd.nz(.14, 700, { v: .22, to: 1600 }); setTimeout(() => this.swing(w, n, pw), 90); }
      else if (w === 'whiz' && dn && this.save.whiz > 0) { if (this.cd <= 0) { this.cd = rate; this.save.whiz = Math.max(0, this.save.whiz - 1.6); const d = dir(); Combat.whiz(org(d), d, pw); UI.weapons(); } } else if (w === 'whiz' && hit) UI.toast('Out of Whiz', 'Any cheesesteak refills it.', 1.6);
      else if (w === 'chair' && hit && this.cd <= 0) { this.cd = rate; const d = dir(); Combat.throwChair(org(d), d, pw); }
      else if (w === 'cannon') { if (dn && this.cd <= 0) { this.chg = Math.min(1, (this.chg || 0) + dt * 1.15); if (Math.random() < dt * 14) Snd.tone(200 + this.chg * 500, .05, { v: .05 }); } else if (this.chg > 0) { const d = dir(); Combat.cannon(org(d), d, this.chg, pw); this.cd = rate; this.shake(.2 + this.chg * .25); this.chg = 0; } }
    }
  },
  swing(w, n, pw) { if (!KnifeAnim.is(w)) Hit.melee(w, n, pw); if (!Combat.on) return; const P = this.P, dmg = (KnifeAnim.data[w]?.damage || (w === 'bat' ? [34, 34, 62] : [24, 24, 44]))[n] * pw, R = KnifeAnim.data[w]?.range || (w === 'bat' ? 2.6 : 2.2), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let any = 0; for (const e of [...Combat.list]) { if (e.dead) continue; const q = e.m.position, dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d < R + e.D.r * (e.D.scale || 1) && (dx * fx + dz * fz) / (d || 1) > .45) { Combat.hit(e, dmg, n === 2); e.push = { x: dx / d * (n === 2 ? 9 : 4), z: dz / d * (n === 2 ? 9 : 4) }; if (n === 2 && !e.boss) e.stun = Math.max(e.stun || 0, .7); any = 1; } } for (const f of Combat.foe) { if (KnifeAnim.is(w)) continue; const q = f.m.position, dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d < 2.8 && (dx * fx + dz * fz) / (d || 1) > .2) { if (w === 'bat') { f.v.multiplyScalar(-1.9); f.mine = 1; UI.toast('GONE!', 'Right back at ’em.', .9); Snd.play('bat'); this.addStyle(2); } else f.dead = 1; any = 1; } } if (any) { this.shake(n === 2 ? .28 : .12); Snd.play(w === 'bat' ? 'bat' : 'hit'); } },
  addStyle(n) { this.style += n; this.styleT = 3.2; UI.style(this.style); }, addBoo(n) { if (this.boo >= 100) return; this.boo = Math.min(100, this.boo + n * (this.save.items.foam ? 1.25 : 1) * (this.save.items.boom ? 1.5 : 1)); if (this.boo >= 100) { UI.toast('The crowd’s ready', 'Press B to BOO.', 2.4); Snd.play('good'); } UI.booBar(); },
  doBoo() { if (this.boo < 100 || !(Combat.on || Final.on)) return; this.boo = 0; UI.booBar(); this.shake(.8); const t = $('booo'); t.classList.remove('go'); void t.offsetWidth; t.classList.add('go'); for (let i = 0; i < 5; i++) { Snd.tone(rnd(105, 165), 1.7, { v: .2, type: 'sawtooth', to: rnd(80, 105), a: .15, del: i * .03 }); } Snd.nz(1.9, 420, { v: .5, a: .2, q: .7 }); for (const e of [...Combat.list]) { e.stun = e.boss ? 2.2 : 3.4; Combat.hit(e, e.boss ? 60 : 45, true); } Combat.foe.forEach(f => f.dead = 1); if (Final.on) { Final.ice(); [...Final.eye, Final.core].forEach(e => { if (e.hp > 0 && e.m.visible) e.hp -= 25; }); } },
  doDash() { if (this.dashCd > 0 || this.veh) return; const P = this.P, k = Inp.k; let f = (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0), r = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0); if (!f && !r) f = -1; const l = Math.hypot(f, r); f /= l; r /= l; this.dv = { x: (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) * 11, z: (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) * 11 }; this.dash = .22; this.dashCd = .85; this.inv = Math.max(this.inv || 0, .36); Snd.play('swish'); },
  hurt(d, env) { if (this.inv > 0 || !this.playing()) return; if (this.blk && !env) { if (U.time.value - this.blkT < .24) { this.inv = .4; Snd.play('bat'); this.pop(W.cam, 0, 'PARRY!', '#ffd23f'); UI.toast('PARRY', 'Get that outta here.', .9); this.addStyle(3); this.addBoo(14); this.shake(.2); for (const e of Combat.list) if (Math.hypot(e.m.position.x - this.P.x, e.m.position.z - this.P.z) < 3.6 && !e.boss) e.stun = 1.6; return; } d *= .22; Snd.play('putt'); } const S = this.save; d *= (1.1 + this.count() * .014) * (this.perk('armor') ? .75 : 1) * (S.items.jacket ? .85 : 1) * (S.items.vest ? .75 : 1) * (S.easy ? .5 : 1); S.hp -= d; this.hurtT = 1; this.inv = .55; this.shake(.25); Snd.play('hurt'); UI.hud(); if (S.hp <= 0) { if (S.items.doc && !(this.docT > S.stats.time)) { this.docT = S.stats.time + 240; S.hp = this.maxHp(); this.inv = 2; Snd.play('win'); UI.toast('HOUSE CALL', 'Gabe talks you through it. “Breathe. Drink. You’re fine.” Full Health.', 4); UI.hud(); } else this.ko(); } },
  ko() {
    if (this.down) return; this.down = 1; const fin = Final.on; Snd.play('lose'); this.cam = false; UI.fade(() => { if (Combat.on) { const f = Combat.o.onLose; Combat.end(true); if (f) f(); } if (Final.on) Final.end(); this.pend = null; const lost = fin ? 0 : Math.floor(this.save.cash * .15); this.save.cash -= lost; this.save.hp = this.maxHp() * (fin ? 1 : .7); this.save.ice = Math.max(this.save.ice, 1); this.down = 0; this.hurtT = 0; if (this.mode === 'hub') { const st = this.hub.st; W.cam.removeFromParent(); closeHub(); W.city.visible = true; this.hub = null; this.toPlatform(st); } else if (this.mode === 'street') { if (this.veh) Drive.off(1); const e = ENTS.reduce((a, b) => Math.hypot(b.x - this.P.x, b.z - this.P.z) < Math.hypot(a.x - this.P.x, a.z - this.P.z) ? b : a); this.toStreet(e.x - Math.sin(e.ry) * 2.4, e.z - Math.cos(e.ry) * 2.4, e.ry); } else { const T = this.T; let st = fin ? stn('L', 'Spring Garden') : (T.next && !T.next.closed ? T.next : T.at); W.cam.removeFromParent(); Mates.a.forEach(m => m.m.removeFromParent()); this.kill(T); this.T = null; if (this.opp) { this.kill(this.opp); this.opp = null; } if (st.curb) this.toStreet(st.sp[0].x, st.sp[0].z, 0); else this.toPlatform(st); } UI.hud(); UI.card(`<h2>${fin ? 'Gridlock wins this round' : this.killed || 'You ran out of Health'}</h2><p class="lead">${fin ? 'He’s still out there, idling. Catch the next L and go again.' : this.killed ? 'You woke up near the closest station with a headache and a bill.' : 'You had to sit on a stoop and take a breath. Happens to everybody.'}</p><p class="dim">${lost ? `Dropped $${lost} on the way.` : 'You keep everything.'}</p><div class="row"><button class="big" id="kx">Dust yourself off</button></div>`); $('kx').onclick = () => UI.card(null); }, this.killed || 'You’ve lost your Health', .6);
  },
  callRide() { const S = this.save, now = U.time.value; if (this.mode !== 'street' || this.veh) return; const two = now - (this.gT || -9) < .6; this.gT = now; if (two && S.garage.length) { clearTimeout(this.gI); Motor.pick(); return; } if (!S.items.bike) { UI.toast(S.garage.length ? 'Press G twice for your car' : 'No ride of your own yet', 'Dox in Manayunk can help. So can the bike shop.', 2.4); return; } const go = () => { if (this.mode === 'street' && !this.veh) dropOwn('bike'), Drive.on('bike', this.P.x, this.P.z, this.P.yaw, { own: 1, col: '#e0243a' }); }; if (S.garage.length) this.gI = setTimeout(go, 620); else go(); },

  onKey(k) {
    if (this.mode === 'title') return; if (UI.open === 'talk') { Talk.key(k); return; } if (this.mode === 'mini') { if (k === 'escape') Mini.quit(); return; } if (k === 'escape') { if (UI.open === 'pass') UI.closePass(); else if (this.cam) this.cam = false; else if (!UI.open && this.playing()) UI.pause(); return; } if (UI.open === 'pass' && (k === 'm' || k === 'tab')) { UI.closePass(); return; } if (!this.playing() || UI.fading) return;
    if (k === 'z') Loadout.open(); else if (k === 'e' && this.act && !Eat.m) this.act(); else if ((k === 'm' || k === 'tab') && !Final.on) UI.passport(); else if (k === 'n') this.nap(); else if (k === 'c' && !Final.on && !this.veh) { this.cam = !this.cam; Snd.play('ui'); } else if (k === 'q') this.useIce(); else if (k === 'p') UI.pause(); else if (k === 'v') { this.save.chase = !this.save.chase; } else if (k === 'b') this.doBoo(); else if (k === 'x') this.doDash(); else if (k === 'g') this.callRide(); else if (k === 'r') { const w = this.arms()[this.wpn]; if (GUN[w]) { Arms.reload(w); this.wd = 3; } } else if (/^[0-9]$/.test(k)) { if ((+k || 10) <= this.arms().length) { this.wpn = (+k || 10) - 1; this.wd = 1.6; Snd.play('ui'); UI.weapons(); } } else if ((k === '[' || k === ']') && this.save.items.radio) this.juke();
  },
  street(dt) { // per-frame upkeep of the open world while on foot, bike or car
    const P = this.P; Hail.update(dt); this.sT = (this.sT || 0) - dt; if (this.sT < 0) { this.sT = .35; Pals.stream(P); Jam.stream(P); Arms.stream(P); const h = hoodAt(P.x, P.z); if (h !== this.hood) { this.hood = h; if (!(this.hoodT > U.time.value)) { this.hoodT = U.time.value + 7; UI.hood(h.n); } } this.gd = (this.gd || 0) + 1; if (this.gd % 8 === 0 && !Combat.on) this.reguide(); if (this.gd % 40 === 0) this.store(); } streamNear(P); Pals.update(dt, P); Marks.update(dt, P); Tok.stream(P); updatePlaces(dt, P);
    if (Combat.on && Combat.B.street) { const B = Combat.B, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2; if (Math.hypot(P.x - cx, P.z - cz) > 23 + (B.x1 - B.x0) / 2) { const f = Combat.o.onLose; Combat.end(true); if (f) f(); UI.toast('You lost ’em', 'They can’t run for beans.', 2); } } else if (!UI.open && !Jobs.j && !Heat.n && !Miss.on && this.count() > 0) { this.amb = (this.amb === undefined ? rnd(90, 150) : this.amb) - dt; if (this.amb < 0) { this.amb = rnd(110, 200); if (!this.veh && !Mates.a.length) { const n = this.count(); UI.toast('AMBUSH!', 'Goons found you on ' + ((roadAt(P.x, P.z, 40) || {}).r || { n: 'the street' }).n + '.', 2.6); Snd.play('alarm'); this.streetFight(Array.from({ length: 2 + (n / 7 | 0) }, () => pick(['cone', 'boot', 'pigeon', 'ticket', n > 6 ? 'fan' : 'cone', n > 10 ? 'honker' : 'boot', ...(Arms.mine().length ? ['crewp', 'crewb', n > 8 ? 'crews' : 'crewp'] : [])])), { max: 4, onWin: () => { this.earn(3 + (n / 6 | 0), 'Block’s clear'); this.heal(10, true); Snd.play('crowd'); } }); } } }
  }
});
const STREETSAY = ['Yo, you know what time the 47 comes? Trick question. Nobody does.', 'That chair’s savin’ my spot. Touch that chair and we got a problem.', 'You want the good roast pork, you gotta go DOWN down South Philly.', 'They’re puttin’ up another one of them gray boxes. Six hundred thousand. For a BOX.', 'You see that mural? My cousin’s in that mural.', 'I been on this block forty-one years. I know every cat.', 'Get a bike, hon. You’ll never sit in that mess again.', 'Trash day’s Thursday. It’s Tuesday. Look at this block.', 'Bus’ll take ya anywhere. Eventually.', 'My stoop, my rules. Sit down. You want a soda?', 'Isaac up on Broad knows every train. EVERY train. Clear your afternoon.', 'There’s a kid in Manayunk with a naked cat. I ain’t sleep right since.', 'If you see a guy curlin’ a manhole cover in Fairmount, that’s Theo. He’s harmless.', 'Luca on 9th’ll pay ya to run sandwiches. Pays good, too.', 'Them beams of light? Dunno. City’s weird. Go check it out.'];

/* Contextual keyboard hints. Build each row once and only update on a change
   of controls. The nearby E prompt still names the specific interaction. */
{
  const map = ['M', 'Map'], phone = ['Y', 'Phone'], view = ['V', 'View'], photo = ['C', 'Photo'];
  const use = ['E', 'Interact'], sprint = ['Shift', 'Sprint'], steer = ['A/D', 'Steer'];
  const walk = [use, phone, map, sprint, view, photo], platform = [use, map, phone, view, photo];
  const bike = ['G', 'Bike'], garage = ['G ×2', 'Garage'];
  const onFoot = [walk, [use, phone, map, bike, view, photo], [use, phone, map, garage, view, photo],
    [use, phone, map, bike, garage, view]];
  const ride = [['W/S', 'Ride'], steer, view, map, phone], pedal = [ride[0], steer, sprint, view, map, phone];
  const bus = [['W/S', 'Drive'], steer, view, map, phone], passenger = [['E', 'Get out'], map, phone];
  const drive = [['Shift', 'Boost'], ['Space', 'Handbrake'], view];
  const car = [...drive, ['K', 'Radio'], map, phone], silentCar = [...drive, map, phone];
  const cab = [['W', 'Power'], ['S', 'Brake'], ['E', 'Hand back'], map, phone];
  const train = [['F', 'Speed up'], map, phone, photo, view], nap = [train[0], ['N', 'Nap'], map, phone, photo, view];
  const combat = [['Click', 'Attack'], ['Ctrl', 'Block'], ['X', 'Dodge'], ['Z', 'Loadout']];
  const ice = [...combat, ['Q', 'Water ice']];
  function hints(g) {
    if (Inp.touch || Inp.free || UI.fading || !g.playing() || g.cam || g.down || Sand.dead || Steal.w) return null;
    if (RoomPlay.driver) return passenger;
    const v = g.veh;
    if (v) {
      if (v.type === 'car') return v.K?.noRadio ? silentCar : car;
      if (v.type === 'bus') return bus;
      return v.K ? ride : pedal;
    }
    if (Combat.on || Final.on) return g.save.ice >= 1 ? ice : combat;
    if (g.mode === 'train') {
      if (Cab.on) return cab;
      const t = g.T;
      if (!t || t.state === 'final') return null;
      if (t.state === 'run' && t.next) {
        // A nap must skip at least one stop, even heading back down the line.
        const st = g.line.st;
        for (let i = t.next.i + t.dir; st[i]; i += t.dir) if (!st[i].closed) return nap;
      }
      return train;
    }
    if (g.mode === 'platform') return platform;
    if (!outside() || Home.in || Inn.deck) return walk;
    return onFoot[(g.save.items.bike ? 1 : 0) + (g.save.garage.length ? 2 : 0)];
  }
  const step = Game.step;
  let shown = null;
  Game.step = function(dt) {
    step.call(this, dt);
    const row = hints(this);
    if (row === shown) return;
    $('keyrow').innerHTML = row ? row.map(([key, label]) => `<span><kbd>${key}</kbd>${label}</span>`).join('') : '';
    shown = row;
  };
}


