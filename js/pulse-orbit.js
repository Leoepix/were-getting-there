/* Orbit - eight targets around the S key. The audio clock judges the
   first contact. The rest of a slide is a gesture, not a second beat. */
'use strict';
const PulseOrbit = (() => {
  const keys = 'wedcxzaq', X = 640, Y = 400, R = 242, step = Math.PI / 4;
  const mint = '#57f1d5', sky = '#55cfff', gold = '#ffd351', red = '#ff635e';
  const angle = l => (l - 2) * step, slideTime = .4;
  const dirs = Array.from(keys, (_, l) => ({ x: Math.cos(angle(l)), y: Math.sin(angle(l)) }));

  // Use real onsets, including the song's swing. A mouse must be able to play
  // the whole chart, so turn chords into one contact and leave room to slide.
  function init(S) {
    const notes = [], gap = [.36, .25, .17][S.diff], period = [8, 6, 4][S.diff];
    const slideGap = slideTime + JUDGE[3][1] + (S.diff === 2 ? .02 : .06);
    let free = -Infinity, l = 0, spin = 1, last = 0, since = 0;
    for (const raw of S.n) {
      if (raw.t < free) continue;
      const i = notes.length;
      if (i) {
        const jump = i >= 8 && S.diff && Math.abs(raw.l - last) >= 2;
        l = (l + spin * (jump ? 2 : 1) + 8) % 8;
      }
      // Teach the compass in order, then change direction with the phrases.
      if (i && i % 8 === 0) spin = -spin;
      since++;
      const slide = (since >= period || (raw.e && since >= period - 1)) && raw.t + slideTime < S.mu.len;
      const to = slide ? (l + spin + 8) % 8 : -1;
      notes.push({ t: raw.t, l, to });
      if (slide) { l = to; since = 0; }
      free = raw.t + (slide ? slideGap : gap);
      last = raw.l;
    }
    S.n = notes;
    S.i0 = 0;
    S.orbit = { active: null, held: new Set(), bursts: [], flash: new Float32Array(8) };
  }

  function finish(S, n, t, d) {
    const o = S.orbit, j = d === undefined ? 4 : Beat.judge(S, d);
    Pulse.hit(S, n, j, d);
    const l = n.to >= 0 && j < 4 ? n.to : n.l;
    o.bursts.push({ l, t, j, d });
    if (o.active?.n === n) o.active = null;
    if (j < 4) o.flash[l] = 1;
    while (S.n[S.i0]?.j) S.i0++;
  }
  // An input can arrive before the next animation frame. Resolve older
  // misses first, even when a new note overlaps the previous timing window.
  function advance(S, t, auto) {
    const a = S.orbit.active;
    while (S.i0 < S.n.length) {
      const n = S.n[S.i0];
      if (auto && n.t <= t) finish(S, n, t, 0);
      else if (a?.n === n ? t - a.at > slideTime : t - n.t > JUDGE[3][1]) finish(S, n, t);
      else break;
    }
  }
  function contact(S, l, t, id) {
    advance(S, t, false);
    const o = S.orbit, a = o.active;
    o.flash[l] = 1;
    if (a) {
      if (l === a.n.to) finish(S, a.n, t, a.at - a.n.t);
      else if (l === a.n.l) a.id = id;
      return;
    }
    for (let i = S.i0; i < S.n.length; i++) {
      const n = S.n[i], d = t - n.t;
      if (d < -JUDGE[3][1]) break;
      if (n.j || n.l !== l || d > JUDGE[3][1]) continue;
      if (n.to < 0) finish(S, n, t, d);
      else o.active = { n, at: t, id };
      return;
    }
  }
  function key(S, k, on, t) {
    const l = keys.indexOf(k), held = S.orbit.held;
    if (k.length !== 1 || l < 0) return;
    if (!on) held.delete(l);
    else if (!held.has(l)) { held.add(l); contact(S, l, t, null); }
  }
  function pointer(S, id, x, y, phase, t) {
    // The whole outer sector is playable, including the key label. Only
    // the finger that started a slide can finish it by moving.
    const dx = x - X, dy = y - Y, r = Math.hypot(dx, dy), a = S.orbit.active;
    const l = r >= 148 && r <= 324 ? (Math.round(Math.atan2(dx, -dy) / step) + 8) % 8 : -1;
    if (phase === 'down') {
      if (l >= 0) contact(S, l, t, id);
    } else if (a && a.id === id) {
      if (phase !== 'cancel' && l === a.n.to) contact(S, l, t, id);
      if (phase !== 'move') a.id = null;
    }
  }
  function reset(S) {
    const o = S.orbit;
    o.held.clear(); o.flash.fill(0);
    // The song freezes on pause. Allow the next key/tap to finish the slide.
    if (o.active) o.active.id = null;
  }
  function update(S, t, dt, I) {
    const o = S.orbit;
    advance(S, t, I.auto);
    for (let l = 0; l < 8; l++) o.flash[l] = Math.max(0, o.flash[l] - dt * 5);
    while (o.bursts.length && t - o.bursts[0].t > .52) o.bursts.shift();
  }

  function arc(g, x, y, r, color, w, a = 0, b = TAU) {
    g.strokeStyle = color; g.lineWidth = w;
    g.beginPath(); g.arc(x, y, r, a, b, b < a); g.stroke();
  }
  function arrow(g, x, y, a, color, size) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(-size * .55, -size); g.lineTo(size * .45, 0); g.lineTo(-size * .55, size);
    g.lineWidth = size * .54; g.strokeStyle = color; g.stroke(); g.restore();
  }
  function star(g, x, y, r, color) {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const u = dirs[i], d = i % 2 ? r * .28 : r;
      g.lineTo(x + d * u.x, y + d * u.y);
    }
    g.closePath(); g.fillStyle = color; g.fill();
  }

  // Paint the instrument face, star field and illuminated orbit lines once.
  function plate() {
    const c = document.createElement('canvas');
    c.width = 1280; c.height = 638;
    const g = c.getContext('2d'), rng = new RNG(103);
    g.translate(0, -82);
    const wash = g.createLinearGradient(0, 720, 1280, 82);
    wash.addColorStop(0, '#103b54'); wash.addColorStop(.32, '#10182f');
    wash.addColorStop(.62, '#11142b'); wash.addColorStop(1, '#342050');
    g.fillStyle = wash; g.fillRect(0, 82, 1280, 638);
    for (let i = 0; i < 340; i++) {
      const x = rng.r(0, 1280), y = rng.r(82, 720);
      if (i % 23 === 0) star(g, x, y, rng.r(3, 7), '#acebff80');
      else disc(g, x, y, rng.r(.45, 1.6), i % 2 ? '#d2e2ff60' : '#8adeff36');
    }
    g.lineWidth = 1.5;
    for (const r of [548, 635, 650, 770]) {
      g.beginPath(); g.ellipse(X, Y, r, r * .34, -.33, 0, TAU);
      g.strokeStyle = '#97c7ff24'; g.stroke();
    }
    const glow = g.createRadialGradient(X, Y, 72, X, Y, 362);
    glow.addColorStop(0, '#191c40'); glow.addColorStop(.59, '#0e1935');
    glow.addColorStop(.79, '#111934'); glow.addColorStop(.8, '#508aff27'); glow.addColorStop(1, '#4461ff00');
    disc(g, X, Y, 362, glow);
    arc(g, X, Y, 305, '#83bafe33', 2);
    for (const r of [102, 148, 195]) arc(g, X, Y, r, '#93b9ff1f', 1.5);
    arc(g, X, Y, R, '#304d73', 7);
    arc(g, X, Y, R, '#87d7ff', 2);
    for (let i = 0; i < 8; i++) {
      const a = angle(i);
      g.save(); g.translate(X, Y); g.rotate(a);
      g.fillStyle = '#5794ce38'; g.fillRect(64, -2, R - 64, 4);
      for (const d of [102, 148, 195]) disc(g, d, 0, 3, '#87c8f171');
      g.rotate(step / 2);
      g.fillStyle = '#709bdd2e'; g.fillRect(82, -1, 183, 2);
      for (let j = 0; j < 16; j++) {
        if (j < 6 || j > 10) {
          g.fillStyle = j % 4 ? '#507398' : '#7cb7d9';
          g.fillRect(288, -1, j % 4 ? 5 : 10, 2);
        }
        g.rotate(step / 16);
      }
      g.restore();
      arc(g, X, Y, 266, '#4287c183', 3, a + .14, a + step - .14);
    }
    return c;
  }

  function legend(g, n, active, t) {
    const x = 162, color = n?.to >= 0 ? gold : mint;
    tx(g, active ? 'FINISH' : 'UP NEXT', x, 253, 19, '#acbddd', 'center', 800);
    if (n && n.to >= 0 && !active) {
      tx(g, keys[n.l].toUpperCase(), x - 47, 309, 52, gold, 'center', 900);
      arrow(g, x, 309, 0, gold, 11);
      tx(g, keys[n.to].toUpperCase(), x + 47, 309, 52, gold, 'center', 900);
    } else if (n) tx(g, keys[active ? n.to : n.l].toUpperCase(), x, 309, 52, color, 'center', 900);
    else star(g, x, 308, 22, gold);
    for (let i = 0; i < 8; i++) {
      const dx = x + Math.sign(Math.round(dirs[i].x)) * 58;
      const dy = 448 + Math.sign(Math.round(dirs[i].y)) * 58;
      const lit = n && i === (active ? n.to : n.l), end = n && n.to === i;
      rr(g, dx - 25, dy - 24, 50, 50, 10, lit || end ? color : '#475f85');
      rr(g, dx - 23, dy - 22, 46, 44, 8, lit ? color : '#12213c');
      tx(g, keys[i].toUpperCase(), dx, dy + 1, 26, lit ? '#10223b' : end ? gold : '#d1e4ff', 'center', 800);
    }
    star(g, x, 448, 11, '#6896cd');
    const u = t - Math.floor(t), cx = 1118;
    arc(g, cx, 263, 23, mint, 3);
    disc(g, cx, 263, 10 + u * 4, mint);
    tx(g, 'TAP', cx, 317, 24, mint, 'center', 900);
    tx(g, 'Hit the rim on beat', cx, 348, 20, '#d7e4ff', 'center', 600);
    arc(g, cx, 531, 93, '#ffd35185', 4, -2.2, -.94);
    disc(g, cx - 55, 456, 14, gold);
    arc(g, cx + 55, 456, 14, gold, 3);
    arrow(g, cx, 438, 0, gold, 9);
    const a = -2.2 + Math.min(1, u * 1.45) * 1.26;
    disc(g, cx + 93 * Math.cos(a), 531 + 93 * Math.sin(a), 6, '#fff');
    tx(g, 'SLIDE', cx, 505, 24, gold, 'center', 900);
    tx(g, 'Swipe or press both', cx, 536, 20, '#d7e4ff', 'center', 600);
    tx(g, 'keys in order', cx, 561, 20, '#d7e4ff', 'center', 600);
  }

  function trail(g, n, active) {
    const start = angle(n.l), delta = (n.to === (n.l + 1) % 8 ? 1 : -1) * step;
    arc(g, X, Y, R, active ? gold : '#805e34', 15, start, start + delta);
    for (const f of [.25, .5, .75]) {
      const a = start + f * delta;
      arrow(g, X + R * Math.cos(a), Y + R * Math.sin(a), a + Math.sign(delta) * Math.PI / 2, active ? '#392523' : gold, 8);
    }
  }
  function head(g, n, travel) {
    // A late note may pass the rim but should never cover its key label.
    const u = dirs[n.l], r = Math.min(R + 14, 69 + (R - 69) * travel), x = X + u.x * r, y = Y + u.y * r;
    const slide = n.to >= 0, color = slide ? gold : mint, h = 12 + Math.min(1, travel) * 6;
    g.globalAlpha = Math.min(1, travel * 5);
    for (let i = 3; i > 0; i--) disc(g, x - u.x * i * 9, y - u.y * i * 9, h - 3 * i, slide ? '#ffd3514d' : '#57f1d54d');
    disc(g, x, y, h + 5, slide ? '#ffd35135' : '#57f1d535');
    disc(g, x, y, h, color); arc(g, x, y, h, '#f7ffff', 2);
    if (slide) arrow(g, x, y, angle(n.l) + (n.to === (n.l + 1) % 8 ? 1 : -1) * Math.PI / 2, '#46301e', 8);
    else disc(g, x, y, h * .42, '#07404c');
    g.globalAlpha = 1;
  }
  function feedback(g, bursts, t) {
    for (const b of bursts) {
      const u = dirs[b.l], x = X + R * u.x, y = Y + R * u.y;
      const f = clamp((t - b.t) / .36), col = b.j === 4 ? red : JUDGE[b.j][3];
      if (f >= 1) continue;
      g.globalAlpha = 1 - f;
      arc(g, x, y, 26 + 33 * f, col, 7 - 6 * f);
      if (b.j < 4) for (const d of dirs) star(g, x + (26 + 50 * f) * d.x, y + (26 + 50 * f) * d.y, 8 - 5 * f, col);
      g.globalAlpha = 1;
    }
  }
  function draw(S, g, t) {
    const o = S.orbit, a = o.active, next = a?.n || S.n[S.i0], travel = 10 / (4 + Beat.cfg().speed);
    const beat = t * S.sg.bpm / 60, pulse = (1 - (beat - Math.floor(beat))) ** 3;
    if (!o.plate) o.plate = plate();
    g.save();
    g.beginPath(); g.rect(0, 82, 1280, 638); g.clip();
    g.lineCap = g.lineJoin = 'round';
    g.drawImage(o.plate, 0, 82);
    legend(g, next, a, t);
    const slide = next && next.to >= 0 && next.t - t < travel;
    if (slide) trail(g, next, a);
    for (let i = 0; i < 8; i++) {
      const u = dirs[i], x = X + R * u.x, y = Y + R * u.y;
      const lit = next && i === next.l, end = slide && i === next.to;
      const color = end || lit && slide ? gold : lit ? mint : sky;
      const flash = o.flash[i];
      if (lit || end || flash) {
        g.globalAlpha = .12 + .13 * pulse + .24 * flash;
        disc(g, x, y, 36 + pulse * 5, color); g.globalAlpha = 1;
      }
      disc(g, x, y, 27, '#0a1027');
      arc(g, x, y, 27, lit || end || flash ? color : '#6596bc', lit || end ? 5 : 3);
      if (flash || a && lit) disc(g, x, y, 21, color);
      else arc(g, x, y, 17, end ? gold : '#3c587e', 2);
      tx(g, keys[i].toUpperCase(), X + 288 * u.x, Y + 288 * u.y + 1, 28, lit || end ? color : '#d2e6ff', 'center', 900);
    }
    let last = S.i0;
    while (last < S.n.length && S.n[last].t - t < travel) last++;
    for (let i = last - 1; i >= S.i0; i--) {
      const n = S.n[i];
      if (!n.j && n !== a?.n) head(g, n, 1 - (n.t - t) / travel);
    }
    feedback(g, o.bursts, t);
    const b = o.bursts[o.bursts.length - 1];
    disc(g, X, Y, 69, '#0a1027');
    arc(g, X, Y, 67, '#3a5c8c', 2);
    if (a) {
      arc(g, X, Y, 67, gold, 5, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - (t - a.at) / slideTime));
      tx(g, 'SLIDE', X, Y - 18, 20, gold, 'center', 800);
      tx(g, keys[a.n.to].toUpperCase(), X, Y + 19, 42, '#fff', 'center', 900);
    } else if (b) {
      const color = b.j === 4 ? red : JUDGE[b.j][3];
      const timing = b.j > 0 && b.j < 4;
      arc(g, X, Y, 67, color, 4, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - (t - b.t) / .52));
      tx(g, JUDGE[b.j][0], X, Y + (timing ? -9 : 0), 23, color, 'center', 900);
      if (timing) tx(g, b.d > 0 ? 'LATE' : 'EARLY', X, Y + 19, 16, '#d3e7ff', 'center', 700);
    } else {
      star(g, X, Y - 12, 19 + 8 * pulse, mint);
      tx(g, 'ORBIT', X, Y + 23, 20, '#e5eeff', 'center', 900);
    }
    g.restore();
  }
  return { keys, init, update, key, pointer, reset, draw };
})();
