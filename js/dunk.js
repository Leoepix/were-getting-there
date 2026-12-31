/* dunk.js: strength, the weight bench at Cecil B. Moore, dunks in the Big 5 Shootout and backboards that break. Loads after mini3d.js and stomach.js.
   MGS.hoops keeps its own shooting. Here it gets a hoop of its own (hang), and a dunk (S.dk) that takes over the camera while it lasts. */
'use strict';
const Gym = (() => {
  SAVE0_EXTRA.gym = { xp: 0, reps: 0, dunks: 0, broke: 0 };
  /* strength runs from 1 to TOP. From BREAK a perfect dunk breaks the glass, at TOP every dunk that goes in does */
  const TOP = 10, BREAK = 7, need = l => 6 + 3 * l;
  const whole = v => Number.isSafeInteger(v) && v >= 0 ? v : 0;
  const rec = () => { const s = Game.save, g = s.gym && typeof s.gym === 'object' ? s.gym : (s.gym = {}); for (const k of ['xp', 'reps', 'dunks', 'broke']) g[k] = whole(g[k]); return g; };
  const at = xp => { let l = 1; while (l < TOP && xp >= need(l)) xp -= need(l++); return { level: l, have: l < TOP ? xp : 0, need: l < TOP ? need(l) : 0 }; };
  const total = level => { let x = 0; for (let l = 1; l < Math.min(level, TOP); l++) x += need(l); return x; };
  const strength = () => at(rec().xp).level;
  let dirty = 0;
  const train = reps => { const g = rec(), a = strength(); g.xp = Math.min(total(TOP), g.xp + reps); g.reps += reps; dirty = 1; return strength() - a; };
  const count = k => { rec()[k]++; dirty = 1; };
  /* saved once the game is over and the player is back in the street: Game.store in the middle of one would lose the place */
  const after = Game.afterMini;
  Game.afterMini = function () { after.call(this); if (dirty) { dirty = 0; this.store(); } };
  const words = () => { const g = at(rec().xp), l = g.level; return `Strength <b>${l}</b> of ${TOP}` + (l < TOP ? `, ${g.need - g.have} clean reps to the next` : ', as strong as it gets'); };
  /* how high you get, and how far off the right moment a press may be, in shares of the jump */
  const POINT = .74, spring = l => .95 + .045 * l, good = l => .1 + .01 * l, perfect = l => good(l) * .5;
  const grade = (u, l) => { const d = Math.abs(u - POINT); return d <= perfect(l) ? 'perfect' : d <= good(l) ? 'good' : 'miss'; };
  const breaks = (g, l) => l >= TOP ? g !== 'miss' : l >= BREAK && g === 'perfect';
  return { TOP, BREAK, need, at, total, rec, strength, train, count, words, POINT, spring, good, perfect, grade, breaks };
})();

/* two arms and hands, reaching from the player's shoulders to wherever the hands are */
const Arms3 = {
  make(S) {
    const w = LOOKS[Game.save.look || 0] || LOOKS[0]; S.arms = [0, 1].map(() => {
      const a = new GB(), h = new GB(); a.add('cone', 0, .5, 0, .05, 1, .05, w.skin); a.add('cyl', 0, .5, 0, .029, 1, .029, w.skin); a.add('cyl', 0, .17, 0, .062, .34, .062, w.shirt); h.add('sph', 0, 0, 0, .05, .038, .06, w.skin); for (let i = 0; i < 4; i++) h.box(-.036 + i * .024, -.014, -.058, .02, .028, .055, w.skin);
      const q = { a: a.mesh(), h: h.mesh() }; q.a.castShadow = q.h.castShadow = false; S.g.add(q.a, q.h); return q;
    });
  },
  up: new T3.Vector3(0, 1, 0),
  reach(q, from, to, yaw) { const d = to.clone().sub(from), l = d.length() || 1; q.a.position.copy(from); q.a.quaternion.setFromUnitVectors(this.up, d.divideScalar(l)); q.a.scale.set(1, l, 1); q.h.position.copy(to); q.h.rotation.y = yaw; },
  /* a point given relative to the camera */
  cam: (x, y, z) => V3(x, y, z).applyQuaternion(W.cam.quaternion).add(W.cam.position),
  show(S, on) { for (const q of S.arms) q.a.visible = q.h.visible = on; }
};

/* ---- the hoop, and dunking on it ---- */
Object.assign(MGS.hoops, {
  RIM: [0, 3.05, -10.08], BTN: [1130, 560, 74], BACK: 3.4,
  /* the glass is a piece of its own so that it can go */
  hang(S) {
    const G = S.rig = new T3.Group(), g = new GB(), h = new GB(), z = -10.55, w = '#f5f7f8', line = (x, y, a, b, c) => g.box(x, y, z + .03, a, b, .02, c);
    for (const y of [3.02, 4.08]) line(0, y, 1.83, .05, w); for (const x of [-.89, .89]) line(x, 3.55, .05, 1.1, w);
    for (const y of [3.13, 3.57]) line(0, y, .6, .05, '#9d2235'); for (const x of [-.275, .275]) line(x, 3.35, .05, .45, '#9d2235');
    h.box(0, 3.03, -10.42, .18, .1, .24, '#c9521a'); h.add('torusT', 0, 3.05, -10.08, .24, .24, .4, '#f26a1b', { rx: Math.PI / 2, glow: .4 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; h.rod(V3(Math.cos(a) * .23, 3.03, -10.08 + Math.sin(a) * .23), V3(Math.cos(a + .3) * .13, 2.62, -10.08 + Math.sin(a + .3) * .13), .008, '#fff'); }
    const m = new T3.MeshStandardMaterial({ color: '#d3e6ee', transparent: true, opacity: .34, roughness: .08, metalness: .1, depthWrite: false }); m.userData.own = true;
    const p = new T3.Mesh(new T3.BoxGeometry(1.83, 1.1, .03), m); p.position.set(0, 3.55, z); G.add(g.mesh(), p); S.rim = h.mesh(); S.g.add(G, S.rim); S.broke = 0;
  },
  /* tempered glass: hundreds of small lumps, some of them thrown towards whoever did it */
  shatter(S) {
    const N = Gfx.L && Gfx.L.phone ? 150 : 320, geo = new T3.TetrahedronGeometry(.045), mat = new T3.MeshStandardMaterial({ color: '#dff2f7', roughness: .12, metalness: .15, emissive: '#7fb4c4', emissiveIntensity: .25 }); mat.userData.own = true;
    const m = new T3.InstancedMesh(geo, mat, N); m.frustumCulled = false; S.g.add(m);
    S.glass = { m, a: Array.from({ length: N }, () => { const x = rnd(-.9, .9), y = rnd(3.02, 4.08), n = 1 / (.45 + Math.hypot(x, y - 3.3)); return { p: V3(x, y, -10.52), v: V3(x * n * 1.6 + rnd(-.6, .6), rnd(-.4, 1.9) * n, rnd(-.4, 2.6) * n), r: rnd(0, 6), w: rnd(-9, 9), s: rnd(.5, 1.6) }; }) };
    this.glass(S, 0); S.rig.visible = false; S.broke = this.BACK; S.drop = 0;
    Snd.play('boom'); Snd.nz(.5, 6200, { v: .5, to: 2400 }); for (let i = 0; i < 16; i++) Snd.tone(rnd(2300, 5200), .14, { v: .05, del: .04 + i * .055 + rnd(0, .04), type: 'triangle' });
  },
  /* lumps shrink right in front of your eyes, or one of them fills the screen */
  glass(S, dt) {
    const q = S.glass; if (!q) return;
    q.a.forEach((a, i) => { if (!a.z) { a.v.y -= 9.8 * dt; a.p.addScaledVector(a.v, dt); a.r += a.w * dt; if (a.p.y < .03) { a.p.y = .03; if (a.v.y < -1.2) { a.v.y *= -.28; a.v.x *= .6; a.v.z *= .6; a.w *= .5; } else a.z = 1; } } q.m.setMatrixAt(i, _m.makeRotationFromEuler(_e.set(a.r, a.r * .7, 0, 'XYZ')).scale(_s.setScalar(a.s * clamp((a.p.distanceTo(W.cam.position) - .35) / .7))).setPosition(a.p)); });
    q.m.instanceMatrix.needsUpdate = true;
  },
  /* the broken one is off, the next one comes down from the ceiling */
  mend(S, dt) {
    if (!S.broke) return; S.broke = Math.max(0, S.broke - dt); S.rig.visible = S.broke < 1.3; const u = Math.min(1, S.broke / 1.1); S.rig.position.y = u * u * 7;
    /* the rim comes down with whoever hangs on it, and lies there until the new one is lowered */
    if (S.rig.visible) S.rim.position.y = S.rig.position.y; else if (S.dk?.p !== 'hang') { S.drop += dt; S.rim.position.y = Math.max(-2.6, S.rim.position.y - S.drop * 9.8 * dt); }
    if (!S.broke) { S.rig.position.y = S.rim.position.y = 0; Snd.play('hit'); if (S.glass) { disposeTree(S.glass.m); S.glass = null; } }
  },
  dunk(S) {
    if (S.dk) return; if (S.broke) { fx(S, 'New glass is coming', 640, 420, '#bfe4f2', 40); return; }
    const [rx, , rz] = this.RIM, x = S.cx, z = S.cz, d = Math.hypot(x - rx, z - rz), nx = (x - rx) / d, nz = (z - rz) / d; S.pw = -1;
    S.dk = { p: 'run', t: 0, l: Gym.strength(), from: [x, z], nx, nz, d, yaw: Math.atan2(x - rx, z - rz), run: Math.max(.3, (d - 2.5) / 7.4), step: 0, y: 1.85 };
  },
  /* where a press in the air leads */
  slam(S, u) {
    const D = S.dk, g = D.g = u === undefined ? 'miss' : Gym.grade(u, D.l), hit = V3(...this.RIM); D.p = 'hang'; D.t = 0; D.at = W.cam.position.clone();
    if (g === 'miss') { Snd.play('hit'); Snd.play('bad'); fx(S, u === undefined || u > Gym.POINT ? 'Too late!' : 'Too early!', 640, 300, '#ff9a8a', 64); this.loose(S, V3(rnd(-1.5, 1.5), 3.4, 3)); return; }
    S.mk++; Gym.count('dunks'); const smash = Gym.breaks(g, D.l), v = smash ? 6 : g === 'perfect' ? 3 : 2; S.score += v; D.broke = smash; S.shake = smash ? 1 : .4; this.loose(S, V3(0, -5, 0));
    if (smash) { Gym.count('broke'); S.smashed = (S.smashed || 0) + 1; this.shatter(S); S.slow = .55; fx(S, 'BACKBOARD! +6', 640, 260, '#ffd23f', 96); setTimeout(() => Snd.play('crowd'), 350); }
    else { fx(S, (g === 'perfect' ? 'POSTER! +' : 'SLAM! +') + v, 640, 280, '#ffd23f', 84); Snd.play('hit'); Snd.nz(.18, 420, { v: .4 }); Snd.play('crowd'); spark(S, hit, pick(['#ffd23f', '#fff', '#9d2235']), 24, 4, .035); }
    S.slams = (S.slams || 0) + 1; this.spot(S);
  },
  /* the ball after a dunk: already counted, so the shooting code only has to let it fall */
  loose(S, v) { const m = new T3.Mesh(this.bg, MAT.vc); m.position.set(0, v.y < 0 ? 2.75 : 3.4, -10.02); m.castShadow = true; S.g.add(m); S.b.push({ m, v, t: 0, s: 1 }); },
  fly(S, dt, tap) {
    const D = S.dk, [rx, ry, rz] = this.RIM, c = W.cam, near = .62; D.t += dt; let x, z, y = 1.85, pitch = .16, ball = 1;
    if (D.p === 'run') {
      const u = Math.min(1, D.t / D.run), r = lerp(D.d, 2.5, u * u * (3 - 2 * u) * .4 + u * .6); x = rx + D.nx * r; z = rz + D.nz * r; y += Math.abs(Math.sin(D.t * 11)) * .07 - (u > .8 ? (u - .8) * .9 : 0);
      if (Math.floor(D.t * 3.5) !== D.step) { D.step = Math.floor(D.t * 3.5); Snd.play('step'); } if (u >= 1) { D.p = 'air'; D.t = 0; Snd.play('jump'); }
    } else if (D.p === 'air') {
      const u = D.u = D.t / .85, r = lerp(2.5, near, Math.min(1, u * 1.08)), h = u < Gym.POINT ? Math.sin(u / Gym.POINT * Math.PI / 2) : 1 - (u - Gym.POINT) ** 2 * 3; x = rx + D.nx * r; z = rz + D.nz * r; y += Gym.spring(D.l) * h; pitch = lerp(.16, .02, Math.min(1, u * 1.3));
      c.position.set(x, y, z); if (tap) { this.slam(S, u); ball = 0; } else if (u >= 1) { this.slam(S); ball = 0; }
    } else if (D.p === 'hang') {
      const T = D.g === 'miss' ? .3 : D.broke ? .75 : .6, u = Math.min(1, D.t / T), e = Math.min(1, D.t * 9); ball = 0; x = lerp(D.at.x, rx + D.nx * near, e); z = lerp(D.at.z, rz + D.nz * near, e); y = lerp(D.at.y, D.g === 'miss' ? D.at.y - .3 : ry - .42, e); pitch = D.g === 'miss' ? .1 : .26 + Math.sin(D.t * 9) * .1 * (1 - u); if (u >= 1) { D.p = 'land'; D.t = 0; D.y = y; }
    } else {
      const u = Math.min(1, D.t / .36); ball = 0; x = rx + D.nx * (near + u * .7); z = rz + D.nz * (near + u * .7); y = lerp(D.y, 1.85, u * u); pitch = D.broke ? .3 : .16; if (u >= 1) { S.cx = x; S.cz = z; S.dk = null; Snd.play('step'); }
    }
    S.shake = Math.max(0, (S.shake || 0) - dt * 1.7); const k = S.shake * .06; cam3(x + rnd(-k, k), y + rnd(-k, k), z + rnd(-k, k), D.yaw, pitch); c.updateMatrixWorld();
    /* hands: the ball goes up in the right one, then both hold the rim */
    const A = Arms3, on = D.p === 'hang' && D.g !== 'miss', s = [-.24, .24].map(q => A.cam(q, -.42, .06)); S.ball.visible = !!ball; let hands;
    if (on) hands = [-.15, .15].map(q => { const a = D.yaw; return V3(rx + D.nx * .2 + Math.cos(a) * q, ry + .02, rz + D.nz * .2 - Math.sin(a) * q); });
    else if (ball) { const u = D.p === 'air' ? Math.min(1, D.u * 1.5) : 0, b = D.p === 'run' ? Math.abs(Math.sin(D.t * 11)) * .22 : 0, h = A.cam(lerp(.27, .16, u), lerp(-.36 - b, .2, u), lerp(-.62, -.52, u)); S.ball.position.copy(h).add(A.cam(0, .06, -.11).sub(c.position)); hands = [A.cam(-.3, lerp(-.5, -.28, u), -.5), h]; }
    else hands = [A.cam(-.3, -.36, -.5), A.cam(.3, -.36, -.5)];
    S.arms.forEach((q, i) => A.reach(q, s[i], hands[i], D.yaw)); A.show(S, true);
  },
  after(S, dt) { const D = MGS.hoops; if (S.dk) D.fly(S, dt, Inp.mini.hit || Inp.mini.tap(' ')); D.glass(S, dt); sparkUp(S, dt); },
  results: S => S.slams ? `<p class="dim">Dunks: ${S.slams}${S.smashed ? ` · Backboards broken: ${S.smashed}` : ''}</p>` : ''
});
{
  const H = MGS.hoops, init = H.init, update = H.update, draw = H.draw, shoot = H.how, none = () => false;
  Object.defineProperty(H, 'how', { configurable: true, enumerable: true, get: () => [...shoot, 'Press <kbd>Space</kbd> or the DUNK button to drive in, then press again when the marker is in the gold.', `${Gym.words()}. ${Gym.strength() < Gym.BREAK ? `At ${Gym.BREAK} a perfect dunk breaks the backboard. Train on the weight bench outside.` : Gym.strength() < Gym.TOP ? 'A perfect dunk breaks the backboard.' : 'Every dunk breaks the backboard.'}`] });
  H.init = function (S) { init.call(this, S); Arms3.make(S); Arms3.show(S, false); S.ball = new T3.Mesh(this.bg, MAT.vc); S.ball.visible = false; S.g.add(S.ball);
    /* where you stand while it counts down */
    cam3(S.cx, 1.85, S.cz, Math.atan2(S.cx, S.cz + 10.08), .24); };
  H.update = function (S, dt, I) {
    if (S.slow > 0) { S.slow -= dt; dt *= .3; }
    const [bx, by, br] = this.BTN, btn = I.hit && Math.hypot(I.x - bx, I.y - by) < br, busy = !!S.dk; if (btn) S.btn = 1; else if (!I.down) S.btn = 0;
    if (!busy && (btn || I.tap(' '))) this.dunk(S);
    /* the press that ends a dunk must not load a shot as well */
    if (S.dk) S.held = 1; else if (!I.down) S.held = 0;
    const idle = S.dk || S.held || S.btn || S.broke; if (idle) S.pw = -1;
    update.call(this, S, dt, idle ? { x: S.dk ? 640 : I.x, y: S.dk ? 360 : I.y, down: false, hit: false, key: none, tap: none } : I);
    if (S.dk) this.fly(S, dt, busy && (I.hit || I.tap(' '))); else { Arms3.show(S, false); S.ball.visible = false; }
    this.glass(S, dt); this.mend(S, dt);
  };
  H.draw = function (S, g) {
    const D = S.dk; if (!D && !S.broke) draw.call(this, S, g);
    if (D && (D.p === 'air' || D.p === 'run')) {
      const X = 390, Y = 560, L = 500, w = Gym.good(D.l), p = Gym.perfect(D.l), P = Gym.POINT; rr(g, X - 8, Y - 26, L + 16, 52, 14, 'rgba(12,14,20,.78)'); rr(g, X + (P - w) * L, Y - 18, w * 2 * L, 36, 8, '#c98a1e'); rr(g, X + (P - p) * L, Y - 18, p * 2 * L, 36, 8, '#ffd23f');
      const u = D.p === 'air' ? Math.min(1, D.t / .85) : 0; rr(g, X + u * L - 5, Y - 28, 10, 56, 5, '#fff'); tx(g, D.p === 'air' ? 'SLAM IT!' : 'Get ready…', 640, 640, 38, '#fff', 'center', 800, 1);
    } else if (S.broke && !D) tx(g, 'New backboard coming down', 640, 600, 34, '#bfe4f2', 'center', 800, 1);
    if (!D && !S.broke) { const [x, y, r] = this.BTN; disc(g, x, y, r, 'rgba(20,24,32,.72)'); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r - 4, 0, TAU); g.stroke(); tx(g, 'DUNK', x, y - 6, 36, '#ffd23f', 'center', 800); tx(g, 'Space', x, y + 26, 20, '#fff', 'center', 600); }
  };
}

/* ---- the weight bench ---- */
MGS.lift = {
  title: 'Bench Press', three: 1, hide: 1, star: [8, 14, 22], goal: s => s + ' clean reps', fmt: s => s + ' clean reps', time: 40,
  get how() { return ['<b>Hold</b> click or <kbd>Space</kbd> to push the bar up. Let go while it is in the gold.', 'Too soon is half a rep, too far and your elbows lock. The gold gets smaller as you tire.', Gym.words() + `. From ${Gym.BREAK} you can break a backboard.`]; },
  /* the gold band, as shares of the way up */
  band: S => { const w = Math.max(.1, .2 - S.score * .006); return [.94 - w, .94]; },
  plates: l => 95 + (l - 1) * 25,
  init(S) {
    const l = S.l = Gym.strength(), g = new GB(); g.box(0, -.06, 0, 60, .1, 60, '#9a958a'); g.box(0, 0, -9, 22, .02, 9, '#9d5a3a'); g.bx(0, 0, -15, 44, 9, 1, '#e6e3dc'); g.bx(0, 5.6, -14.4, 44, 2.2, .2, '#9d2235'); for (let i = 0; i < 9; i++) g.bx(-18 + i * 4.5, 0, -14.4, 3.8, 5, .1, '#9fc4d6', { glow: .2 });
    for (const x of [-5, 5]) { g.cyl(x, 0, -10, .1, 3, '#333'); g.bx(x, 2.8, -9.7, 1.8, 1.1, .06, '#fafafa'); g.add('torusT', x, 3, -9.3, .26, .26, .45, '#f26a1b', { rx: Math.PI / 2 }); }
    for (const x of [-.62, .62]) { g.bx(x, 0, -.02, .07, 1.32, .07, '#c8202a'); g.box(x, 1.3, -.09, .07, .05, .14, '#c8202a'); } g.box(0, .45, -.75, .32, .1, 1.5, '#23262b'); S.g.add(g.mesh());
    const b = new GB(), n = 1 + Math.floor(l / 2), P = Math.PI / 2; b.add('cyl', 0, 0, 0, .017, 2.15, .017, '#c8ccd0', { rz: P }); for (const s of [-1, 1]) for (let i = 0; i < n; i++) b.add('cyl24', s * (.78 + i * .062), 0, 0, i < 3 ? .225 : .17, .05, i < 3 ? .225 : .17, ['#9d2235', '#24508a', '#1e6b46', '#d89b3a', '#2b2d33', '#2b2d33'][i], { rz: P }); S.bar = b.mesh(); S.g.add(S.bar);
    S.pal = person({ seed: 71, pose: 'cheer', shirt: '#9d2235' }); S.pal.position.set(1.7, 0, -2.6); S.pal.rotation.y = -.5; S.g.add(S.pal); Arms3.make(S); S.h = 0; S.up = 0; S.done = 0; S.lock = 0; this.pose(S);
  },
  pose(S) { const t = S.lock > 0 ? .012 : S.h * .004 * (1 + S.score * .15), y = .78 + S.h * .52 + rnd(-t, t); S.bar.position.set(rnd(-t, t), y, -.36 - S.h * .06); S.bar.rotation.z = S.lock > 0 ? Math.sin(S.t * 30) * .03 : 0; cam3(0, .74, .16, 0, .58); W.cam.updateMatrixWorld(); S.arms.forEach((q, i) => { const s = i ? 1 : -1; Arms3.reach(q, V3(s * .26, .52, -.02), V3(s * .34, y - .03, -.34 - S.h * .06), 0); }); },
  update(S, dt, I) {
    const on = (I.down || I.key(' ')) && !(S.lock > 0), tired = Math.min(.4, S.score * .012), [a, b] = this.band(S); S.lock = Math.max(0, S.lock - dt);
    /* one push for each rep: the bar has to come back down before the next one counts */
    if (S.done) { S.h = Math.max(0, S.h - dt * 2.1); if (!S.h && !on) { S.done = 0; S.up = 0; } }
    else if (on) { S.up = 1; S.h += dt * (1.35 - tired) * (1 + .12 * Math.sin(S.t * 2.3)); if (S.h >= 1) { S.h = 1; S.lock = .6; S.done = 1; Snd.play('bad'); fx(S, 'Locked out!', 640, 300, '#ff9a8a', 60); } }
    else if (S.up) { S.done = 1; if (S.h >= a && S.h <= b) { S.score++; Snd.play('good'); fx(S, S.score % 5 ? 'Clean!' : pick(['Light weight!', 'One more!', 'Ayyy!']), 640, 300, '#ffd23f', 60); } else { Snd.play('hit'); fx(S, S.h < a ? 'Half rep' : 'Too far', 640, 300, '#ff9a8a', 50); } }
    if (S.pal) S.pal.position.y = Math.abs(Math.sin(S.t * 5)) * .06; this.pose(S);
  },
  draw(S, g) {
    const [a, b] = this.band(S), X = 1080, Y = 600, H = 420; rr(g, X - 8, Y - H - 8, 76, H + 16, 14, 'rgba(12,14,20,.78)'); rr(g, X, Y - b * H, 60, (b - a) * H, 8, '#ffd23f'); rr(g, X - 12, Y - S.h * H - 5, 84, 10, 5, '#fff');
    tx(g, this.plates(S.l) + ' lb', X + 30, Y + 38, 30, '#fff', 'center', 800, 1); tx(g, S.done ? 'Bring it down' : 'Hold to push, let go in the gold', 560, 660, 32, '#fff', 'center', 700, 1);
  },
  hud: S => S.score + ' reps',
  results(S) { const l = Gym.strength(), up = S.score ? Gym.train(S.score) : 0, n = Gym.strength(); return `<p class="${up ? 'perk' : 'dim'}">${up ? `Strength up! ${l} → ${n}. ` : ''}${Gym.words()}.${l < Gym.BREAK && n >= Gym.BREAK ? ' You can break a backboard now.' : ''}</p>`; }
};
PLACEHOOK.push(() => {
  const P = PLACES.find(p => p.h && p.h.id === 'temple') || HUBS.find(h => h.id === 'temple')?.P; if (!P) return;
  const q = L2W(P, 0, -11.4), g = new GB(), R = Math.PI / 2; g.box(0, .45, .55, .34, .1, 1.5, '#23262b'); for (const z of [0, 1.1]) { g.bx(0, 0, z, .08, .42, .08, '#c8202a'); g.bx(0, 0, z, .6, .05, .08, '#c8202a'); }
  for (const x of [-.6, .6]) { g.bx(x, 0, -.2, .08, 1.15, .08, '#c8202a'); g.bx(x, 0, -.2, .1, .05, .7, '#c8202a'); g.box(x, 1.12, -.12, .08, .05, .16, '#c8202a'); } g.add('cyl', 0, 1.17, -.1, .02, 2.15, .02, '#c8ccd0', { rz: R }); for (const s of [-1, 1]) for (const [i, c] of ['#9d2235', '#24508a'].entries()) g.add('cyl24', s * (.8 + i * .07), 1.17, -.1, .225, .055, .225, c, { rz: R });
  const y = groundY(q.x, q.z), m = g.mesh(), f = L2W(P, 0, -11.05); m.position.set(q.x, y, q.z); m.rotation.y = P.ry; W.city.add(m); addCol(f.x, f.z, 1, .95, P.ry, 'place'); Gym.at0 = { x: q.x, z: q.z, y, m };
});
INTER.push((add, a, m, P) => {
  const q = Gym.at0; if (m !== 'street' || !q || Game.veh || Home.in || Miss.on || Combat.on || Math.abs(P.x - q.x) > 9 || Math.abs(P.y - q.y) > 3) return;
  add(q.x, q.z, 2.6, `Lift weights (strength ${Gym.strength()})`, () => Mini.run('lift', 'The bench outside Cecil B. Moore Hoops', st => { Game.afterMini(); if (st) { Six.goal('mini'); Game.store(); } Inp.lock(); }));
});
{ const you = DevUI.you; DevUI.you = function () { const set = l => () => { Gym.rec().xp = Gym.total(l); }; return you.call(this) + this.h('Strength', `${Gym.strength()} of ${Gym.TOP}`) + this.seg([this.b('Untrained', set(1)), this.b('Can break a backboard', set(Gym.BREAK)), this.b('Full strength', set(Gym.TOP))]); }; }
