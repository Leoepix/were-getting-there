/* Last Load • solo shift. Local metres with the van to the south (+z).
   The renderer, pursuit and floor plan all use the same obstacles. */
'use strict';
const Laundry = (() => {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const van = { x: 0, z: 11.8 }, bells = [-7.5, 7.5].map(x => ({ x, z: 12.6 }));
  const banks = ['Yellow', 'Lime', 'Orange', 'Cyan', 'Red', 'Blue'].map((name, i) => ({
    name, color: ['#ffd844', '#abf56e', '#ff913d', '#62e5ed', '#ff635e', '#7ba9ff'][i],
    x: i % 2 ? 10.55 : -10.55, z: 8 - 9 * (i >> 1), code: (i % 2 ? 'E' : 'W') + (3 - (i >> 1))
  }));
  const islands = [];
  for (const x of [-4.65, 4.65]) for (const z of [-5.85, 3.85]) islands.push({ x, z, w: 1.05, d: 3.2 });
  const inVan = p => Math.abs(p.x) <= 2.8 && p.z >= 10;
  const target = S => S.carry || S.done === 3 ? van : S.drop || S.route[S.done];
  const bearing = (S, p) => Math.atan2(p.x - S.x, S.z - p.z) + S.yaw;

  // Separating axes of a segment and a padded rectangle, including glancing hits.
  function clear(a, b, pad = .42) {
    const dx = (b.x - a.x) / 2, dz = (b.z - a.z) / 2;
    for (const r of islands) {
      const x = a.x + dx - r.x, z = a.z + dz - r.z, w = r.w + pad, d = r.d + pad;
      if (Math.abs(x) <= w + Math.abs(dx) && Math.abs(z) <= d + Math.abs(dz)
          && Math.abs(x * dz - z * dx) <= w * Math.abs(dz) + d * Math.abs(dx)) return false;
    }
    return true;
  }
  // A tiny visibility graph. Precompute the shortest distances between corners once.
  const corners = [];
  for (const r of islands) for (const i of [-1, 1]) for (const j of [-1, 1])
    corners.push({ x: r.x + i * (r.w + .46), z: r.z + j * (r.d + .46) });
  const paths = corners.map(a => corners.map(b => clear(a, b) ? dist(a, b) : Infinity));
  for (const k of paths.keys()) for (const row of paths) for (const j of paths.keys())
    row[j] = Math.min(row[j], row[k] + paths[k][j]);
  function waypoint(a, b) {
    if (clear(a, b)) return b;
    let best = Infinity, next;
    const tail = corners.map(q => clear(q, b) ? dist(q, b) : Infinity);
    corners.forEach((q, i) => {
      const d = dist(a, q);
      if (d < .001 || !clear(a, q)) return;
      for (let j = 0; j < tail.length; j++) {
        const cost = d + paths[i][j] + tail[j];
        if (cost < best) { best = cost; next = q; }
      }
    });
    return next || a;
  }

  function init(S, route = Math.floor(Math.random() * 4)) {
    const side = route & 1;
    Object.assign(S, { ...van, yaw: 0, pitch: -.05, gait: 0, done: 0, carry: false, drop: null,
      route: [banks[side], banks[3 - side], banks[4 + (route >> 1)]],
      hunter: { x: 0, z: -12.5, yaw: 0, gait: 0 }, state: 'sleep', spare: true, grace: 0,
      spinAt: 12, phase: '', rush: 0, flinches: 0, lure: 0, cooldown: 0, rings: 0,
      hold: 0, notice: '', fade: 0, hit: 0, release: 0, won: false });
  }
  function tell(S, text, duration = 1.65) { S.notice = text; S.fade = duration; }
  function move(S, dt, I) {
    const turn = Number(I.key('arrowleft')) - Number(I.key('arrowright'));
    S.yaw += turn * dt * 2.6 - I.dx * .0024;
    S.pitch = clamp(S.pitch - I.dy * .002, -1.15, .94);
    const f = Number(I.key('w') || I.key('arrowup')) - Number(I.key('s') || I.key('arrowdown')) - Inp.stick.y;
    const s = Number(I.key('d')) - Number(I.key('a')) + Inp.stick.x;
    const speed = (I.key('shift') || Inp.touch ? 5.95 : 4.85) - (S.carry ? .45 : 0);
    const k = speed * dt / Math.max(1, Math.hypot(s, f)), c = Math.cos(S.yaw), u = Math.sin(S.yaw);
    const x = S.x, z = S.z, nx = clamp(x + (s * c - f * u) * k, -10.52, 10.52);
    if (clear(S, { x: nx, z })) S.x = nx;
    const nz = clamp(z - (f * c + s * u) * k, -13.4, 12.95);
    if (clear(S, { x: S.x, z: nz })) S.z = nz;
    S.gait += dist({ x, z }, S);
  }
  function spin(S) {
    const t = S.t - S.spinAt;
    if (!S.phase && t >= -2) { S.phase = 'warn'; LaundryAudio.cue('warn', S); }
    if (S.phase === 'warn' && t >= 0) {
      S.phase = 'still'; S.stop = { x: S.x, z: S.z }; S.flinch = false;
      LaundryAudio.cue('spin', S);
    }
    if (S.phase !== 'still' || t < 2) return;
    S.phase = ''; S.spinAt += 16; S.release = .85;
    LaundryAudio.cue('go', S);
    if (S.flinch) {
      S.rush = 3; S.lure = S.grace = 0; S.flinches++;
      LaundryAudio.cue('rush', S);
    } else S.grace = Math.max(.85, S.grace);
  }
  function interact(S, dt, I) {
    const atVan = inVan(S), use = I.key('e') || I.down || Inp.touch;
    const near = !S.carry && S.done < 3 && dist(S, target(S)) < 2.1;
    if (!S.rush && S.carry && atVan) {
      S.done++; S.score = S.done; S.carry = false; S.grace = 1.8;
      tell(S, S.done === 3 ? 'Van secured' : 'Bag ' + S.done + ' loaded');
      LaundryAudio.cue('dropoff', S);
    }
    if (S.done === 3) {
      S.hold = atVan && !S.rush ? S.hold + dt : 0;
      if (S.hold >= 1.2) {
        S.won = true; S.over = 1.25; S.score = 100 + Math.floor(S.left);
        LaundryAudio.cue('exit', S);
      }
      return;
    }
    // Solo remote rings the opposite bell. No helper or second controller needed.
    if ((I.tap('q') || I.rhit || (Inp.touch && I.hit)) && !S.cooldown && !S.rush && S.t >= 7) {
      S.bell = bells[S.x <= 0 ? 1 : 0]; S.lure = 6; S.cooldown = 10; S.rings++;
      tell(S, (S.bell.x > 0 ? 'East' : 'West') + ' bell ringing');
      LaundryAudio.cue('bell', S);
    }
    S.hold = near && use ? S.hold + dt : 0;
    if (S.hold >= (S.drop ? .4 : 1.2)) {
      S.carry = true; S.hold = 0; S.drop = null; S.grace = Math.max(2.4, S.grace);
      tell(S, 'Got it. Back to the van!');
      LaundryAudio.cue('pickup', S);
    }
  }
  function pursue(S, dt) {
    const m = S.hunter;
    if (S.t < 7 || S.hit > 0 || S.phase === 'still' || (S.done === 3 && inVan(S))) return;
    const aim = S.lure ? S.bell : S;
    const p = waypoint(m, aim), d = dist(m, p);
    const speed = S.rush ? 6.5 : S.lure ? 4.85 : (S.carry ? 3.55 : 2.55) + S.done * .25;
    if (d > .001) {
      const yaw = Math.atan2(p.x - m.x, p.z - m.z), step = Math.min(d, speed * dt);
      m.yaw += angDiff(m.yaw, yaw) * Math.min(1, dt * 10);
      if (!S.grace || S.rush || S.lure) {
        m.x += Math.sin(yaw) * step; m.z += Math.cos(yaw) * step; m.gait += step;
      }
    }
    if (S.grace || dist(m, S) > 1.32 || !clear(m, S, 0)) return;
    LaundryAudio.cue('catch', S); S.hit = .72;
    if (!S.spare) { S.over = 1.2; return; }
    if (S.carry) S.drop = { x: S.x, z: S.z };
    S.spare = S.carry = false; S.hold = S.rush = S.lure = 0; S.grace = 3;
    tell(S, S.drop ? 'Spare used. Recover the bag!' : 'Spare used. One life left.', 2.7);
  }
  function step(S, dt, I) {
    if (!S.left) { S.over = 1.2; return; }
    const tick = k => { S[k] = Math.max(0, S[k] - dt); };
    tick('release'); tick('fade'); tick('cooldown');
    if (S.hit) {
      tick('hit');
      if (!S.hit) Object.assign(S.hunter, { x: 0, z: S.z > 0 ? -12.5 : 12.5, yaw: S.z > 0 ? 0 : Math.PI });
    }
    if (S.t >= 7 && S.t - dt < 7) LaundryAudio.cue('wake', S);
    spin(S);
    if (!S.hit) move(S, dt, I);
    if (S.phase === 'still') {
      if (dist(S.stop, S) > .45) S.flinch = true;
    } else {
      tick('lure'); tick('grace'); tick('rush');
      if (!S.hit) interact(S, dt, I);
      pursue(S, dt);
    }
    S.state = S.hit ? 'catch' : S.phase === 'still' ? 'freeze' : S.t < 7 ? 'sleep'
      : S.rush ? 'rush' : S.lure ? 'lure' : 'hunt';
    LaundryAudio.step(S, dt, dist(S, S.hunter), bearing(S, S.hunter), S.state);
  }
  return { init, step, banks, bells, islands, van, target, dist, bearing, clear, inVan };
})();
