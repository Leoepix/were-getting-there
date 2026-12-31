/* climb.js — the Crum Lynne Crag: a fifty-foot climbing wall behind a muffler shop on Fairview Road, Delaware County.
   `Climb` holds the wall, its holds and the climber; MGS.climb is the game. The place joins VENUES after everything else is
   placed (see the end), so no other venue, gnome or street challenge moves because of it. */
'use strict';
const Climb = {
  H: 15.24, W: 8, REACH: 1.9, LUNGE: 2.9, FT: 50 / 15.24,
  /* grip per second while hanging from a hold; ice also melts away under your hand */
  KIND: { pretzel: { g: 24, n: 'Pretzel' }, start: { g: 24, n: 'Start' }, hoagie: { g: -4, n: 'Hoagie' }, scrapple: { g: -11, n: 'Scrapple' }, ice: { g: -7, n: 'Wooder ice', melt: 2.2 }, bell: { g: 0, n: 'The bell' } },
  /* a new route each time. One chain of holds always goes, each step well inside your reach; the rest are ways round, or traps */
  route(R) {
    const a = [{ x: -.4, y: 1.9, k: 'start' }, { x: .4, y: 1.9, k: 'start' }], top = this.H - 1.6; let x = 0, y = 1.9, n = 0, last = '', sd = R.r(0, 1) < .5 ? 1 : -1;
    while (y < top) {
      n++; if (R.r(0, 1) < .6) sd = -sd; let nx = x + sd * R.r(.3, .95); if (Math.abs(nx) > 3) { sd = -sd; nx = x + sd * R.r(.3, .95); } x = nx; y += R.r(.8, 1.15);
      const u = R.r(0, 1), h = y / this.H; let k = n % 5 === 0 ? 'pretzel' : u < .5 - h * .25 ? 'hoagie' : u < .82 ? 'scrapple' : 'ice'; if (k === 'ice' && last === 'ice') k = 'hoagie'; last = k; a.push({ x, y, k, main: 1 });
    }
    a.push({ x: clamp(x * .7, -2.2, 2.2), y: this.H - .1, k: 'bell', main: 1 });
    const main = a.filter(h => h.main); for (const m of main) for (let i = 0; i < 2; i++) { const h = { x: m.x + (i ? -1 : 1) * R.r(.9, 2.6), y: m.y + R.r(-.45, .45), k: R.pick(['hoagie', 'scrapple', 'scrapple', 'ice']) }; if (m.k === 'bell' || Math.abs(h.x) > 3.5 || h.y < 2.3 || h.y > this.H - .7 || a.some(q => Math.hypot(q.x - h.x, q.y - h.y) < .72)) continue; a.push(h); }
    return a;
  },
  /* one hold, facing +z, round its own middle */
  hold(g, k, x = 0, y = 0, z = 0) {
    if (k === 'pretzel') { const c = '#a9622b'; for (const s of [-1, 1]) g.add('torus', x + s * .11, y + .04, z + .08, .13, .13, .2, c); g.add('torus', x, y - .08, z + .08, .11, .1, .2, c); for (let i = 0; i < 9; i++) g.box(x + Math.cos(i * 2.4) * .19, y + Math.sin(i * 1.7) * .13, z + .15, .025, .025, .025, '#fff8ea'); }
    else if (k === 'start') { g.box(x, y, z + .08, .36, .16, .16, '#2fbf71'); g.box(x, y + .07, z + .1, .38, .05, .18, '#f2efe6'); }
    else if (k === 'hoagie') { g.sph(x, y - .04, z + .07, .24, '#d99a4e', { sy: .32 }); g.box(x, y + .02, z + .1, .4, .035, .17, '#7cbf4a'); g.box(x, y + .045, z + .1, .38, .03, .16, '#e0402c'); g.sph(x, y + .08, z + .07, .23, '#e0a65a', { sy: .28 }); }
    else if (k === 'scrapple') { g.box(x, y, z + .045, .21, .1, .09, '#7a5a48', { rz: .08 }); g.box(x, y + .045, z + .05, .19, .02, .09, '#4f3626', { rz: .08 }); }
    else if (k === 'ice') { g.add('cone', x, y - .05, z + .1, .13, .26, .13, '#f4f6f8', { rz: Math.PI }); g.sph(x, y + .1, z + .1, .13, '#e0304a', { sy: .8, glow: .25 }); g.sph(x + .02, y + .17, z + .1, .08, '#ff6a7e', { glow: .25 }); }
    else { g.box(x, y + .34, z + .2, .5, .07, .4, '#5b3d26'); g.add('cone', x, y + .12, z + .26, .2, .4, .2, '#c9a03a'); g.cyl(x, y - .12, z + .26, .21, .05, '#d9b04a'); g.sph(x, y - .14, z + .26, .06, '#444'); }
    return g;
  },
  /* the painted plywood */
  face(H = this.H, W = this.W) {
    const m = panel(canvasTex(512, 1024, (c, w, h) => {
      const R = new RNG(610), col = ['#2f6f8f', '#e08a3a', '#3f8f6a', '#c9503c', '#e6c25a']; c.fillStyle = '#c8a878'; c.fillRect(0, 0, w, h);
      for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const x = i * 128, y = j * 114, q = col[(i * 2 + j * 3) % 5]; c.fillStyle = q; c.globalAlpha = .82; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 128, y); c.lineTo(i + j & 1 ? x + 128 : x, y + 114); c.fill(); c.globalAlpha = .45; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 114); c.lineTo(x + 128, y + 114); c.lineTo(x + 128, y); c.fill(); c.globalAlpha = 1; }
      c.strokeStyle = 'rgba(30,24,18,.5)'; c.lineWidth = 2; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, h); c.stroke(); } for (let j = 0; j < 9; j++) { c.beginPath(); c.moveTo(0, j * 114); c.lineTo(w, j * 114); c.stroke(); }
      c.fillStyle = 'rgba(25,20,16,.55)'; for (let j = 0; j < 42; j++) for (let i = 0; i < 20; i++) c.fillRect(13 + i * 25.6, 12 + j * 24.4, 2.4, 2.4); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${R.r(.05, .22)})`; c.beginPath(); c.ellipse(R.r(0, w), R.r(h * .1, h), R.r(3, 12), R.r(3, 9), 0, 0, TAU); c.fill(); }
      c.textAlign = 'left'; c.textBaseline = 'middle'; for (let f = 10; f < 50; f += 10) { const y = h * (1 - f / 50); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(0, y - 2, 34, 4); c.font = `800 26px ${FONT}`; c.fillText(f + ' ft', 40, y); }
    }), W, H, .12); m.position.y = H / 2; return m;
  },
  /* what holds the plywood up. The face is at z = 0 */
  tower(g) { const { H, W } = this; g.bx(0, 0, -.6, W + .1, H, 1.1, '#8f8d86'); for (const s of [-1, 1]) g.bx(s * (W / 2 + .1), 0, -.5, .2, H + 1, 1.3, '#4a5058'); g.box(0, H + .06, -.7, W + .4, .12, 1.6, '#4a5058'); g.box(0, H + 1, -1.4, W + .4, .06, .06, '#e8c02a'); g.box(0, H + .55, -1.4, W + .4, .06, .06, '#e8c02a'); for (const s of [-1, 1]) { g.rod(V3(s * 3, 0, -4), V3(s * 3, H * .7, -1.1), .09, '#4a5058'); g.rod(V3(s * 3, H * .35, -1.1), V3(s * 3, 0, -4), .06, '#4a5058'); } },
  climber(par) {
    const w = LOOKS[Game.save.look || 0] || LOOKS[0], B = { G: new T3.Group(), l: {} }, limb = (n, r, c) => { const g = new GB(); g.cyl(0, 0, 0, 1, 1, c); g.sph(0, 1, 0, 1, c, { sy: 0 }); const m = g.mesh(); m.userData.r = r; m.frustumCulled = false; B.G.add(m); B.l[n] = m; };
    for (const s of ['L', 'R']) { limb('ua' + s, .065, w.shirt); limb('fa' + s, .05, w.skin); limb('th' + s, .09, w.pants); limb('sh' + s, .07, w.pants); const h = new GB(); h.sph(0, 0, 0, .07, w.skin); h.sph(0, -.02, .02, .06, '#f4f4f0'); B['h' + s] = h.mesh(); const f = new GB(); f.box(0, 0, -.03, .11, .1, .26, w.shoe); B['f' + s] = f.mesh(); const j = new GB(); j.sph(0, 0, 0, .066, w.skin); B['e' + s] = j.mesh(); const k = new GB(); k.sph(0, 0, 0, .088, w.pants); B['k' + s] = k.mesh(); B.G.add(B['h' + s], B['f' + s], B['e' + s], B['k' + s]); }
    const g = new GB(); g.box(0, -.02, 0, .36, .44, .2, w.shirt); g.sph(-.18, .17, 0, .1, w.shirt); g.sph(.18, .17, 0, .1, w.shirt); g.box(0, -.32, 0, .32, .2, .2, w.pants); g.box(0, -.25, 0, .35, .06, .22, '#e0503a'); for (const s of [-1, 1]) g.box(s * .1, -.36, .1, .13, .04, .05, '#e0503a'); g.box(.12, -.32, .14, .12, .14, .09, '#3a4a68'); g.cyl(0, .2, 0, .06, .12, w.skin); g.sph(0, .42, 0, .135, w.skin); g.sph(0, .47, 0, .165, '#f0b82a', { sy: .8 }); g.box(0, .52, .13, .05, .1, .05, '#1c1d20'); B.t = g.mesh(); B.G.add(B.t); par.add(B.G); return B;
  },
  seg(m, a, b) { const d = V3().subVectors(b, a), L = d.length() || .001, r = m.userData.r; m.position.copy(a); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.multiplyScalar(1 / L)); m.scale.set(r, L, r); },
  /* the joint between a and b, bent towards `out`; a limb too short for the job stretches */
  bend(a, b, l, out) { const d = V3().subVectors(b, a), L = d.length(), k = Math.max(l, L * .51), h = Math.sqrt(Math.max(0, k * k - L * L / 4)), u = d.multiplyScalar(1 / (L || 1)), o = out.addScaledVector(u, -out.dot(u)).normalize(); return V3().addVectors(a, b).multiplyScalar(.5).addScaledVector(o, h); },
  pose(B, c, hands, feet, tilt = 0) {
    B.t.position.copy(c); B.t.rotation.z = tilt; for (const [i, n, s] of [[0, 'L', -1], [1, 'R', 1]]) {
      const sh = V3(c.x + s * .2 * Math.cos(tilt), c.y + .17 + s * .2 * Math.sin(tilt), c.z), el = this.bend(sh, hands[i], .33, V3(s, -.6, .8)); this.seg(B.l['ua' + n], sh, el); this.seg(B.l['fa' + n], el, hands[i]); B['e' + n].position.copy(el); B['h' + n].position.copy(hands[i]);
      const hp = V3(c.x + s * .1, c.y - .38, c.z), kn = this.bend(hp, feet[i], .42, V3(s * 1.1, .3, .4)); this.seg(B.l['th' + n], hp, kn); this.seg(B.l['sh' + n], kn, feet[i]); B['k' + n].position.copy(kn); B['f' + n].position.copy(feet[i]);
    }
  }
};
MGS.climb = {
  title: 'Fifty Feet of Delco', three: 1, time: 60, star: [25, 50, 85],
  how: ['<b>Click a hold</b> to reach for it, or use <kbd>W</kbd> <kbd>A</kbd> <kbd>D</kbd>. Green rings are in reach. Orange is a lunge: it takes a lot of grip.', 'Everything tires your hands except <b>pretzels</b>. Rest there, and that’s also where the rope catches you. Wooder ice melts.', 'The kids up top have water balloons. <b>Click a balloon</b> or press <kbd>Space</kbd> to swat it.'],
  goal: s => s < 50 ? `Climb ${s} feet` : s === 50 ? 'Ring the bell at 50 feet' : `Ring it with ${s - 50} seconds left`, fmt: s => s < 50 ? s + ' ft' : `Bell, ${s - 50} s left`,
  init(S) {
    const G = S.g, g = new GB(), H = Climb.H; Climb.tower(g); g.box(0, -.12, 0, 160, .2, 160, '#6d8f42'); g.box(0, .0, 4, 26, .06, 16, '#6a6d72'); g.box(0, .12, 2, 9, .2, 4, '#2f4f8a'); g.box(0, .13, 2, .06, .2, 4, '#e8e6e0'); g.bx(-13, 0, -7, 13, 4, 9, '#c9b799'); g.box(-13, 4.1, -7, 13.6, .25, 9.6, '#33383f'); for (const x of [-16, -11]) g.bx(x, 0, -2.45, 3.4, 3, .1, '#e9e6dc');
    G.add(g.mesh()); G.add(Climb.face()); neon(G, 'MUFFLERS · BRAKES', -13, 3.6, -2.35, 7, .7, '#ffb347', { glow: .8 }); { const t = []; for (let i = 0; i < 26; i++) t.push([-58 + i * 4.7, -24 - (i * 7 % 5) * 5, 1.7 + (i * 3 % 4) * .4]); treeSet(S, t, 1); }
    kitSet(S, [['house7', 15, 0, -16, [11, 9, 10], -.2, housePaint(7, '#b7a68c')], ['house3', 27, 0, -14, [9, 8, 9], .1, housePaint(3, '#c9d0cc')], ['house6', -30, 0, -15, [10, 8, 9], .2, housePaint(6, '#a8b4b8')], ['car_minivan', 9, .04, 5, 1, .4], ['y_picnic', -7, .03, 5, 1, .3]]);
    S.kids = [-1, 1].map((s, i) => { const p = kitPerson({ seed: 640 + i, plain: 1, h: .72, pose: i ? 'cheer' : 'wave' }); p.position.set(s * 2.4, H + .12, -.4); G.add(p); return p; }); for (let i = 0; i < 4; i++) { const p = kitPerson({ seed: 660 + i, plain: 1, lod: 1, pose: i % 2 ? 'stand' : 'cheer' }); p.position.set(-5.6 + i * 3.6 + (i > 1 ? 1.4 : 0), .04, 3.4 + i % 2); p.rotation.y = Math.PI; G.add(p); }
    const geo = {}; S.a = Climb.route(new RNG(Math.random() * 1e6 | 0)); for (const h of S.a) { geo[h.k] = geo[h.k] || Climb.hold(new GB(), h.k).geo(); h.m = new T3.Mesh(geo[h.k], MAT.vc); h.m.castShadow = true; h.m.position.set(h.x, h.y, .01); h.m.scale.setScalar(1.25); G.add(h.m); h.p = V3(h.x, h.y, .12); h.left = 0; h.gone = 0; }
    S.B = Climb.climber(G); S.h = [S.a[0], S.a[1]]; S.hp = S.h.map(h => h.p.clone()); S.save = null; S.grip = 100; S.mv = null; S.fall = null; S.c = V3(0, 1.3, .42); S.f = [V3(-.2, .3, .16), V3(.2, .3, .16)]; S.ft = S.f.map(f => f.clone()); S.top = 0; S.drop = null; S.nb = 6; S.sw = 0; S.cy = 2.6; S.cx = 0;
    { const r = new GB(); r.cyl(0, 0, 0, 1, 1, '#e8e23a'); S.rope = r.mesh(MAT.vc, false); S.rope.userData.r = .014; S.rope.frustumCulled = false; G.add(S.rope); const b = new GB(); b.sph(0, 0, 0, .17, '#3aa0ff', { glow: .3 }); b.cone(0, .15, 0, .05, .09, '#2f80d0'); S.bal = b.mesh(); S.bal.visible = false; G.add(S.bal); } this.show(S, 0);
  },
  still(S, dt) { this.show(S, dt); },
  /* the hand nearer the target keeps hold and the other one goes */
  plan(S, h) { if (h.gone || S.h.includes(h) && S.h[0] === S.h[1]) return null; const d = S.h.map(q => Math.hypot(q.x - h.x, q.y - h.y)), i = d[0] < d[1] || d[0] === d[1] && h.x > S.h[0].x ? 1 : 0, r = d[1 - i]; if (S.h[i] === h) return null; return r <= Climb.REACH ? { i, r } : r <= Climb.LUNGE ? { i, r, far: 1 } : null; },
  reach(S, h) {
    if (S.mv || S.fall || S.over) return false; const q = this.plan(S, h); if (!q) { if (!S.h.includes(h) && !h.gone) { fx3(S, 'Too far', h.p, '#ff9a8a', 34); Snd.play('ui'); } return false; }
    if (q.far && S.grip < 36) { fx3(S, 'Too tired to lunge', h.p, '#ff9a8a', 34); Snd.play('bad'); return false; } S.grip -= q.far ? 34 : 13; S.mv = { h, i: q.i, far: q.far, t: 0, T: q.far ? .5 : .38, from: S.hp.map(p => p.clone()) }; Snd.play(q.far ? 'jump' : 'step'); return true;
  },
  /* the hold the keys mean: the furthest along that way that a hand can get to, a lunge only when nothing is nearer */
  aim(S, dx, dy) { const u = S.h[0].y > S.h[1].y ? S.h[0] : S.h[1], l = Math.hypot(dx, dy); let b = null, bs = -1; for (const h of S.a) { if (S.h.includes(h)) continue; const q = this.plan(S, h); if (!q) continue; const x = h.x - u.x, y = h.y - u.y, d = Math.hypot(x, y) || 1, p = (x * dx + y * dy) / l, c = p / d; if (c < .5) continue; const s = p * c + (q.far ? 0 : 10); if (s > bs) { bs = s; b = h; } } return b; },
  slip(S, why) { S.fall = { t: 0, y: S.c.y, x: S.c.x, to: S.save }; S.mv = null; S.drop = null; S.bal.visible = false; fx(S, why, 640, 250, '#ff9a8a', 64); Snd.play('bad'); },
  update(S, dt, I) {
    for (const h of S.a) if (h.gone > 0 && (h.gone -= dt) <= 0) { h.gone = 0; h.left = 0; } S.sw -= dt; const swat = this.balloon(S, dt, I);
    if (S.fall) { const F = S.fall; F.t += dt; if (F.t > 1.7) { const T = F.to; S.h = T ? [T, T] : [S.a[0], S.a[1]]; S.grip = 100; S.fall = null; Inp.t.clear(); } this.show(S, dt); return; }
    if (S.mv) { const M = S.mv; M.t += dt; if (M.t >= M.T) { S.mv = null; const h = M.h; if (h.gone) { S.h[M.i] = S.h[1 - M.i]; if (M.far || S.h[M.i].gone) this.slip(S, 'It melted!'); } else { S.h[M.i] = h; if (M.far) S.h[1 - M.i] = h; this.land(S, h); } } }
    else if (!swat) {
      if (I.hit) { const h = this.pick(S, I); if (h) this.reach(S, h); } else { const k = (a, b) => I.tap(a) || I.tap(b), on = (a, b) => I.key(a) || I.key(b), t = k('w', 'arrowup') || k('a', 'arrowleft') || k('d', 'arrowright') || k('s', 'arrowdown'); if (t) { const x = (on('d', 'arrowright') || k('d', 'arrowright') ? 1 : 0) - (on('a', 'arrowleft') || k('a', 'arrowleft') ? 1 : 0), y = on('s', 'arrowdown') || k('s', 'arrowdown') ? -1 : on('w', 'arrowup') || k('w', 'arrowup') ? 1 : .6, h = this.aim(S, x, y); if (h) this.reach(S, h); else { fx(S, 'Nothing that way', 640, 560, '#ff9a8a', 30); Snd.play('ui'); } } }
    }
    if (S.over) { this.show(S, dt); return; }
    /* both hands count; a pretzel in either one is a rest */
    const ks = S.h.map(h => Climb.KIND[h.k]), rest = !S.mv && ks.some(k => k.g > 0); S.grip = clamp(S.grip + (rest ? 24 : Math.min(0, (ks[0].g + ks[1].g) / 2)) * dt, 0, 100);
    for (const h of new Set(S.h)) if (Climb.KIND[h.k].melt) { h.left += dt; if (h.left > Climb.KIND.ice.melt) { h.gone = 5; Snd.play('splash'); fx3(S, 'Melted', h.p, '#ff8aa0', 34); const o = S.h.find(q => q !== h); if (o && !(S.mv && S.mv.far)) { S.h = [o, o]; if (S.mv) S.mv.from = [o.p.clone(), o.p.clone()]; } else if (!S.mv) { this.slip(S, 'It melted!'); break; } } }
    if (!S.fall && S.grip <= 0) this.slip(S, 'Hands gave out!'); this.show(S, dt);
  },
  land(S, h) {
    S.top = Math.max(S.top, h.y); S.score = Math.max(S.score, Math.min(49, Math.round(h.y * Climb.FT))); if (h.k === 'bell') { S.score = 50 + Math.floor(S.left); S.over = 1.6; Snd.play('win'); Snd.play('crowd'); for (const f of [880, 1320, 1760]) Snd.tone(f, 1.4, { v: .14, type: 'sine' }); fx(S, 'DING DING DING!', 640, 220, '#ffd23f', 90); spark(S, h.p.clone(), '#ffd23f', 26, 5); S.kids.forEach(k => { k.userData.up = 1; }); return; }
    Snd.play('hit'); if (h.k === 'pretzel' && S.save !== h && (!S.save || h.y > S.save.y)) { S.save = h; fx3(S, 'Clipped in', V3(h.x, h.y + .5, .2), '#5cffb0', 40); Snd.play('coin'); }
  },
  pick(S, I) { let b = null, bd = 62; for (const h of S.a) { const v = toPage(h.p), d = Math.hypot(v.x - I.x, v.y - I.y); if (d < bd) { bd = d; b = h; } } return b; },
  /* a kid winds up, then lets go straight above you */
  balloon(S, dt, I) {
    const D = S.drop; if (!D) { if (S.c.y > 5 && !S.fall && S.c.y < Climb.H - 2.6 && (S.nb -= dt) < 0) { S.drop = { t: 0, x: S.c.x, y: Climb.H + .6, v: 0 }; S.nb = rnd(4.5, 7.5); Snd.tone(900, .25, { v: .14, type: 'triangle', to: 500 }); } return false; }
    D.t += dt; S.bal.visible = true; if (D.t < .8) { D.x = damp(D.x, S.c.x, 5, dt); } else { D.v += 7 * dt; D.y -= D.v * dt; } S.bal.position.set(D.x, D.y, .5); const near = D.y - S.c.y; const gone = () => { spark(S, S.bal.position.clone(), '#5ab8ff', 18, 3); S.drop = null; S.bal.visible = false; Snd.play('splash'); };
    let hit = false; if (I.hit) { const v = toPage(S.bal.position); hit = Math.hypot(v.x - I.x, v.y - I.y) < 74; } else if (I.tap(' ') && S.sw <= 0) { hit = near < 3; S.sw = hit ? 0 : .6; } if (hit) { gone(); fx3(S, pick(['SWATTED', 'NOT TODAY', 'NICE TRY, KID']), V3(D.x, D.y, .5), '#5cd8ff', 44); return true; }
    if (near < .55 && near > -.6 && Math.abs(D.x - S.c.x) < .5) { gone(); S.grip = Math.max(0, S.grip - 26); fx(S, 'SOAKED', 640, 300, '#5cd8ff', 60); } else if (D.y < .3) gone(); return false;
  },
  show(S, dt) {
    const F = S.fall, M = S.mv, d8 = r => dt ? 1 - Math.exp(-r * dt) : 1; let tilt = 0;
    if (F) { const a = F.to || { x: 0, y: 1.9 }, ty = a.y - .55, k = F.t / 1.7; const low = Math.min(F.y - 1.2, ty - .2), y = k < .3 ? lerp(F.y, Math.max(.9, low), (k / .3) ** 2) : lerp(Math.max(.9, low), ty, clamp((k - .4) / .6)); S.c.set(lerp(F.x, a.x, k) + Math.sin(k * 9) * .25 * (1 - k), y, .42 + Math.sin(k * Math.PI) * .7); tilt = Math.sin(k * 12) * .25 * (1 - k); S.hp.forEach((p, i) => p.set(S.c.x + (i ? .2 : -.2) * (1 - k), S.c.y + .72, S.c.z - .2 * k)); S.f.forEach((f, i) => f.set(S.c.x + (i ? .22 : -.22), S.c.y - 1.02, S.c.z - .2)); }
    else {
      S.hp.forEach((p, i) => { if (M && (i === M.i || M.far)) { const k = Math.min(1, M.t / M.T), e = k * k * (3 - 2 * k), o = M.far && i !== M.i ? .1 : 0; p.lerpVectors(M.from[i], M.h.p, e); p.x += o * e; p.z += Math.sin(k * Math.PI) * (M.far ? .3 : .16); } else { const same = S.h[0] === S.h[1]; p.set(S.h[i].x + (same ? (i ? .09 : -.09) : 0), S.h[i].y, .13); } });
      const [a, b] = S.hp, tired = S.grip < 25 ? Math.sin(S.t * 38) * .012 * (1 - S.grip / 25) : 0; const tx3 = (a.x + b.x) / 2 + tired, ty = Math.max(.98, Math.min((a.y + b.y) / 2 - .5, Math.max(a.y, b.y) - .52)), e = d8(M && M.far ? 16 : 11); S.c.x += (tx3 - S.c.x) * e; S.c.y += (ty - S.c.y) * e; S.c.z += (.42 - S.c.z) * e; tilt = clamp((b.y - a.y) * .12, -.2, .2);
      S.f.forEach((f, i) => { const s = i ? 1 : -1, gx = S.c.x + s * .24, gy = Math.max(.12, S.c.y - .98 + (i === (S.step ? 1 : 0) ? .16 : 0)); if (Math.hypot(S.ft[i].x - gx, S.ft[i].y - gy) > .34) { S.ft[i].set(gx, gy, .17); S.step = !S.step; } f.lerp(S.ft[i], d8(14)); });
    }
    /* crossed arms: draw each hand with the shoulder it is nearer to */
    const x = S.hp[0].x > S.hp[1].x + .02 ? [S.hp[1], S.hp[0]] : S.hp; Climb.pose(S.B, S.c, x, S.f, tilt); Climb.seg(S.rope, V3(S.c.x, S.c.y - .25, S.c.z + .1), V3(S.c.x * .5, Climb.H + .1, .3));
    for (const h of S.a) { const k = h.gone ? 0 : h.k === 'ice' ? 1 - .6 * clamp(h.left / Climb.KIND.ice.melt) : 1; h.m.visible = k > 0; if (k) h.m.scale.set(1.25, 1.25 * k, 1.25); if (h.k === 'bell' && S.over) h.m.rotation.z = Math.sin(S.over * 22) * .3; }
    S.kids.forEach((k, i) => { k.position.y = Climb.H + .12 + (k.userData.up || S.drop && S.drop.t < .8 ? Math.abs(Math.sin(S.t * 9 + i)) * .18 : 0); });
    S.cy = lerp(S.cy, Math.max(2.6, S.c.y + 1.35), d8(4)); S.cx = lerp(S.cx, S.c.x * .55, d8(3)); cam3(S.cx, S.cy, 5.4, 0, .05); updateShadow(V3(0, S.cy, 0)); sparkUp(S, dt);
  },
  after(S, dt) { this.show(S, dt); },
  draw(S, g) {
    if (!S.fall && !S.over) for (const h of S.a) { if (S.h.includes(h)) continue; const q = this.plan(S, h); if (!q) continue; const v = toPage(h.p), hot = Math.hypot(v.x - Inp.mini.x, v.y - Inp.mini.y) < 40; g.globalAlpha = q.far ? .55 : .9; g.strokeStyle = q.far ? '#ffb04a' : '#5cffb0'; g.lineWidth = hot ? 7 : 3; g.beginPath(); g.arc(v.x, v.y, hot ? 36 : 30, 0, TAU); g.stroke(); g.globalAlpha = 1; if (hot) tx(g, Climb.KIND[h.k].n, v.x, v.y - 52, 24, '#fff', 'center', 700, 1); }
    if (S.drop) { const v = toPage(V3(S.drop.x, S.drop.y, .5)), y = clamp(v.y, 110, 700), x = clamp(v.x, 60, 1220); g.strokeStyle = '#5cd8ff'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 46 + Math.sin(S.t * 16) * 6, 0, TAU); g.stroke(); tx(g, 'HEADS UP!', x, y - 72 < 95 ? y + 74 : y - 72, 30, '#5cd8ff', 'center', 800, 1); }
    const k = S.grip / 100; rr(g, 440, 664, 400, 34, 12, 'rgba(12,14,20,.78)'); if (k > .02) rr(g, 446, 670, 388 * k, 22, 8, k > .5 ? '#5cffb0' : k > .25 ? '#ffd23f' : '#ff5a4a'); tx(g, 'GRIP', 640, 682, 20, k > .55 ? '#10141f' : '#fff', 'center', 800);
    const X = 1236, Y = f => 640 - f / 50 * 500; rr(g, X - 5, 140, 10, 500, 5, 'rgba(12,14,20,.7)'); for (const h of S.a) if (h.k === 'pretzel') disc(g, X, Y(h.y * Climb.FT), 6, h === S.save ? '#5cffb0' : '#d9924a'); disc(g, X, Y(50), 9, '#ffd23f'); disc(g, X, Y(clamp((S.hp[0].y + S.hp[1].y) / 2 * Climb.FT, 0, 50)), 11, '#fff');
  }, hud: S => S.score < 50 ? S.score + ' ft' : '50 ft!'
};
/* the real thing, on Fairview Road in Crum Lynne */
{
  const v = { id: 'climb', n: 'The Crum Lynne Crag', hood: 'Crum Lynne', sub: 1, ll: [39.8690, -75.3310], re: /Fairview Road/, w: 17, d: 15, who: 'Rocco, on belay', seed: 612, body: 'h', at: [4.6, -2.4], line: '“Fifty feet of plywood behind a muffler shop. Township calls it a structure. I call it the Alps.”' };
  Climb.venue = v;
  PLACEHOOK.push(() => {
    const G = new T3.Group(), g = new GB(), M = new Merge(), R = new RNG(77), Z = -5, H = Climb.H; g.box(0, .03, -7.5, 16.6, .05, 14.6, '#6a6d72'); g.base = new T3.Matrix4().makeTranslation(-2, 0, Z); Climb.tower(g); g.box(0, .16, 1.6, 8.6, .22, 3, '#2f4f8a'); for (const h of Climb.route(R)) Climb.hold(g, h.k, h.x, h.y, .01); g.base = null;
    const f = Climb.face(); f.position.x = -2; f.position.z = Z; G.add(f); neon(G, 'CRUM LYNNE CRAG', -2, H + 1.5, Z - .2, 8, 1.1, '#5cffb0', { glow: 1 }); g.bx(-5.6, H, Z - .5, .12, 1.4, .12, '#4a5058'); g.bx(1.6, H, Z - .5, .12, 1.4, .12, '#4a5058');
    /* the muffler shop it leans on */ g.bx(4.9, 0, -10.6, 6.6, 3.8, 7.4, '#c9b799'); g.box(4.9, 3.9, -10.6, 7, .24, 7.8, '#33383f'); g.bx(4.9, 0, -6.86, 3.6, 2.9, .1, '#e9e6dc'); for (let i = 1; i < 5; i++) g.box(4.9, i * .58, -6.8, 3.6, .03, .03, '#a9a69c'); neon(G, 'MUFFLERS', 4.9, 3.4, -6.8, 4.4, .65, '#ffb347', { glow: .8 }); for (let i = 0; i < 4; i++) g.add('cyl', 7.7, .14 + i * .24, -6, .34, .22, .34, '#22252a');
    /* shoes, chalk and waivers */ g.bx(6.6, 0, -3.4, 1.8, 1, .7, '#8a5a38'); g.box(6.6, 1.03, -3.4, 2, .06, .9, '#efe6d2'); for (let i = 0; i < 4; i++) g.box(6 + i * .36, 1.12, -3.4, .12, .1, .26, ['#e0503a', '#2f6fd0', '#e8c02a', '#3aa06a'][i]); M.add('y_picnic', -6.2, .04, -2, .9, .9, .9, .2, propCol); G.add(g.mesh()); { const m = M.mesh(MAT.vc); if (m) G.add(m); }
    const p = kitPerson({ seed: v.seed, plain: 1, body: v.body }); p.position.set(v.at[0], .05, v.at[1]); G.add(p); for (const [i, x] of [[0, -4.2], [1, .4]]) { const k = kitPerson({ seed: 640 + i, plain: 1, h: .72, lod: 1, pose: i ? 'cheer' : 'wave' }); k.position.set(x, H + .12, Z - .4); G.add(k); }
    const q = siteOnRoad(v.ll[0], v.ll[1], v.w, v.d, v.re); if (!q) return; v.P = addPlace({ ...q, G, w: v.w, d: v.d, cols: [[-2, Z - .6, 4.3, .8], [4.9, -10.6, 3.4, 3.8], [6.6, -3.4, 1, .45], [-6.2, -2, .9, .8]], B: { staff: [], mark: [v.at[0], 1] }, six: v, shop: 1, npcs: [{ m: p, line: v.line, base: 0, who: v.who }] }); v.at2 = v.at; v.pos = L2W(v.P, v.at[0], .6); VENUES.push(v);
  });
}
