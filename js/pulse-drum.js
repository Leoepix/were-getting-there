/* Drumline. A single strike rail above four independent pads. The song clock
   and scoring belong to Pulse, including on the frames between two inputs. */
'use strict';
const PulseDrum = (() => {
  const ink = '#0b1021', mint = '#57f1d5', red = '#ff635e', blue = '#55cfff', gold = '#ffd351';
  const X = 278, Y = 395, padTop = 530, arrows = ['arrowleft', 'arrowdown', 'arrowup', 'arrowright'];
  const rim = p => p === 0 || p === 3;

  function init(S) {
    const st = S.mu.st, notes = [], fills = new Set();
    // Leave the opening phrase alone. Finish selected bars with a short,
    // linked eighth-note roll (sixteenths on Hard) on the song's own grid.
    const hard = S.diff === 2, start = hard ? 12 : 8;
    for (let bar = 3; bar < S.sg.bars - 2; bar += [6, 4, 3][S.diff]) fills.add(bar);
    let last = -1;
    for (const n of S.n) {
      const step = Math.round(n.t / st), bar = Math.floor(step / 16), s = step % 16;
      if (step === last || (fills.has(bar) && s >= start)) continue;
      last = step;
      // Collapse chords. Downbeats land in the center, backbeats on the rim.
      notes.push({ t: n.t, rim: s % 4 ? rim(n.l) : s % 8 === 4 });
    }
    let roll = 0;
    for (const bar of fills) {
      roll++;
      for (let i = 0; i < (S.diff ? 4 : 3); i++) {
        const s = start + i * (hard ? 1 : 2);
        const swing = s % 2 ? S.sg.kit === 'boom' ? .16 : S.sg.kit === 'soul' ? .1 : 0 : 0;
        notes.push({ t: (bar * 16 + s + swing) * st, rim: roll % 2 === 0, roll });
      }
    }
    S.n = notes.sort((a, b) => a.t - b.t);
    let gap = 1;
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      n.l = n.rim ? (i % 2 ? 3 : 0) : (i % 2 ? 2 : 1);
      if (i) gap = Math.min(gap, n.t - notes[i - 1].t);
    }
    S.i0 = 0;
    S.drum = { held: 0, fingers: new Set(), flash: [-99, -99, -99, -99], gap, bursts: [], last: null };
  }

  function reset(S) { S.drum.held = 0; S.drum.fingers.clear(); }
  function judge(S, n, j, t, delta, wrong) {
    Pulse.hit(S, n, j, delta);
    S.i0++;
    const D = S.drum;
    D.last = { j, t, delta, wrong, rim: n.rim };
    if (j < 4) D.bursts.push({ t, rim: n.rim, roll: n.roll });
  }
  function tap(S, pad, t) {
    S.drum.flash[pad] = t;
    if (!Beat.cfg().tick) return;
    if (rim(pad)) Snd.nz(.045, 3900, { q: 1.4, a: .001, v: .19 });
    else Snd.tone(218, .11, { to: 76, a: .002, v: .27 });
  }
  function advance(S, t, auto) {
    while (S.i0 < S.n.length) {
      const n = S.n[S.i0];
      if (auto && t >= n.t) {
        if (t - n.t < .08) tap(S, n.l, n.t);
        judge(S, n, 0, n.t, 0);
      } else if (t - n.t > JUDGE[3][1]) judge(S, n, 4, t);
      else break;
    }
  }
  function strike(S, pad, t) {
    tap(S, pad, t);
    advance(S, t, false);
    let n = S.n[S.i0];
    if (!n || n.t - t > JUDGE[3][1]) return;
    // Use the nearest beat in a fast roll. A chord on an already consumed
    // beat can't accidentally strike the next one, even on different pads.
    const prev = S.n[S.i0 - 1];
    if (prev && t <= (prev.t + n.t) / 2) return;
    while (S.n[S.i0 + 1] && t > (n.t + S.n[S.i0 + 1].t) / 2) {
      judge(S, n, 4, t);
      n = S.n[S.i0];
    }
    const d = t - n.t, wrong = rim(pad) !== n.rim;
    judge(S, n, wrong ? 4 : Beat.judge(S, d), t, wrong ? undefined : d, wrong);
  }
  function key(S, k, on, t) {
    let p = Beat.cfg().keys.indexOf(k);
    if (p < 0) p = arrows.indexOf(k);
    if (p < 0) return;
    const bit = 1 << p, D = S.drum;
    if (!on) D.held &= ~bit;
    else if (!(D.held & bit)) { D.held |= bit; strike(S, p, t); }
  }
  function pointer(S, id, x, y, phase, t) {
    const f = S.drum.fingers;
    if (phase === 'up' || phase === 'cancel') { f.delete(id); return; }
    if (phase !== 'down' || f.has(id) || x < 0 || x >= 1280 || y < padTop || y > 720) return;
    f.add(id); strike(S, Math.floor(x / 320), t);
  }
  function update(S, t, dt, I) {
    advance(S, t, I.auto);
    const a = S.drum.bursts;
    while (a.length && t - a[0].t > .32) a.shift();
  }

  function line(g, x, y, u, v, c, w = 1) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke();
  }
  function ring(g, x, y, r, c, w) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  }
  // Painted once per play. The river, train, lane and drumsticks stay live.
  function skyline() {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 228;
    const g = c.getContext('2d');
    const sky = grad(g, '#24275b', '#ff926a', 0, 202);
    sky.addColorStop(.52, '#a55378'); g.fillStyle = sky; g.fillRect(0, 0, 1280, 228);
    for (let i = 0; i < 64; i++) disc(g, hash2(i, 8) * 1280, hash2(i, 2) * 85, .6 + hash2(i, 1), '#ffecd384');
    disc(g, 843, 113, 77, '#ffad6320'); disc(g, 843, 113, 64, '#ffb96135'); disc(g, 843, 113, 54, '#ffe49b');
    for (let i = 0; i < 6; i++) line(g, 776, 117 + i * 8, 910, 117 + i * 8, '#ed8566', 1 + i);
    for (let i = 0; i < 42; i++) {
      const x = i * 32, h = 20 + hash2(i, 3) * (x < 610 ? 62 : 24);
      g.fillStyle = '#573e69'; g.fillRect(x, 173 - h, 31, h + 27);
    }
    // Stepped office towers, paired Liberty Place spires and a clock tower.
    for (const [x, y, w, spire] of [[90, 87, 60], [174, 51, 40], [239, 72, 36, 1], [288, 89, 36, 1],
      [336, 64, 43], [427, 105, 29, 1], [479, 91, 53], [547, 118, 38], [1173, 100, 38]]) {
      g.fillStyle = '#242344'; g.fillRect(x, y, w, 198 - y);
      if (spire) {
        for (let k = 1; k <= 6; k++) g.fillRect(x + k * 2, y - k * 5, w - k * 4, 6);
        line(g, x + w / 2, y - 28, x + w / 2, y - 47, '#252440', 2);
      } else g.fillRect(x + 6, y - 7, w - 16, 8);
      g.fillStyle = '#332f58'; g.fillRect(x + w * .62, y, w * .38, 195 - y);
      for (let i = 4; i < w - 4; i += 7) for (let j = y + 5; j < 180; j += 8) {
        g.fillStyle = hash2(x + i, j) > .6 ? '#ffce8b' : '#7671a1'; g.fillRect(x + i, j, 3, 3);
      }
    }
    disc(g, 441, 112, 10, '#ffecac'); line(g, 441, 112, 441, 105, ink, 2); line(g, 441, 112, 446, 113, ink, 2);
    g.fillStyle = '#161e3a'; g.fillRect(0, 180, 1280, 24);
    for (const x of [632, 1072]) {
      for (const side of [0, 32]) {
        rr(g, x + side, 33, 11, 179, 2, '#172339');
        line(g, x + side + 1, 36, x + side + 1, 166, '#5492ad', 3);
        disc(g, x + side + 5, 30, 3, red);
      }
      for (const y of [42, 64, 115, 169]) line(g, x, y, x + 43, y, '#16283d', 8);
      for (const y of [46, 71, 92, 120, 141]) for (const d of [0, 1]) line(g, x + 9 + d * 24, y, x + 33 - d * 24, y + 20, '#293e58', 4);
    }
    const cable = x => x < 654 ? 37 + 124 * (1 - ((x - 54) / 600) ** 2)
      : 37 + 72 * (1 - (((x - 654) % 440) / 220 - 1) ** 2);
    for (let x = 4; x < 1280; x += 10) {
      const y = cable(x);
      line(g, x, y, x + 10, cable(x + 10), '#243452', 3);
      if (x % 20 === 14) { line(g, x, y, x, 169, '#243452a9', 1.5); disc(g, x, y, 1.8, '#fff0ae'); }
    }
    g.fillStyle = '#19213b'; g.fillRect(0, 164, 1280, 18);
    line(g, 0, 165, 1280, 165, '#70b5cd', 3);
    for (let x = 0; x < 1280; x += 32) {
      line(g, x, 167, x + 16, 178, '#425174', 2); line(g, x + 16, 178, x + 32, 167, '#425174', 2);
    }
    g.fillStyle = grad(g, '#445684', '#16223d', 196, 228); g.fillRect(0, 196, 1280, 32);
    return c;
  }
  function bridge(S, g, t, pulse) {
    const D = S.drum;
    g.drawImage(D.sky || (D.sky = skyline()), 0, 82);
    for (let i = 0; i < 30; i++) {
      const x = 841 + Math.cos(2 * i + t) * (20 + i), y = 279 + i;
      line(g, x - 21, y, x + 21, y, '#ffb7767f', 1.4);
    }
    const x = 1300 - (t + 5) * 88 % 1860;
    for (let i = 0; i < 5; i++) {
      const u = x + i * 105;
      rr(g, u, 218, 103, 25, 5, '#c8dbee');
      rr(g, u + 3, 222, 97, 12, 3, '#192545');
      for (let k = 0; k < 8; k++) rr(g, u + 6 + k * 11.8, 224, 8, 8, 1, '#ffde94');
      line(g, u, 238, u + 103, 238, i % 2 ? blue : red, 4);
      for (const b of [14, 89]) disc(g, u + b, 243, 3, ink);
    }
    disc(g, x + 2, 236, 3 + pulse, '#fff7cd');
  }
  function token(g, x, y, r, isRim) {
    if (!isRim) {
      disc(g, x, y, r + 2, ink); disc(g, x, y, r, red);
      ring(g, x, y, r * .82, '#fff0cf', 2); disc(g, x, y, r * .35, '#641e36');
    } else {
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4);
      const a = r * .8;
      rr(g, -a - 2, -a - 2, 2 * a + 4, 2 * a + 4, 6, ink);
      rr(g, -a, -a, 2 * a, 2 * a, 5, '#dcf8ff');
      rr(g, 2 - a, 2 - a, 2 * a - 4, 2 * a - 4, 4, blue);
      rr(g, -a * .52, -a * .52, a * 1.04, a * 1.04, 2, '#142e52'); g.restore();
    }
  }
  function drum(g, D, t) {
    const x = 110, y = Y - 1, tilt = (c, w, h, dy) => {
      g.fillStyle = c; g.beginPath(); g.ellipse(x, y + dy, w, h, 0, 0, TAU); g.fill();
    };
    const a = D.flash, hit = Math.max(0, 1 - (t - Math.max(...a)) * 7);
    tilt('#326492', 64, 24, 44); g.fillStyle = '#c03849'; g.fillRect(x - 62, y, 124, 43);
    tilt('#f25352', 62, 21, 39);
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 27, d = 7 * Math.abs(i);
      line(g, u - 10, y + 21 - d, u + 10, y + 58 - d, '#ffe9b8', 4);
      line(g, u + 10, y + 21 - d, u - 10, y + 58 - d, '#ffe9b8', 4);
    }
    tilt(blue, 66, 26, 0); tilt('#173353', 59, 22, 0); tilt(hit > .4 ? '#fff1a8' : '#ffe3bd', 55, 19, 0);
    tilt(red, 22 + hit * 3, 8, 0);
    for (const s of [-1, 1]) {
      const q = Math.max(0, 1 - (t - (s < 0 ? Math.max(a[0], a[1]) : Math.max(a[2], a[3]))) * 6);
      const u = x + s * 14, v = y - 33 + q * 32;
      line(g, x + s * 61, y - 65, u, v, '#ffbb65', 7); disc(g, u, v, 6, '#fff0b7');
    }
  }
  function rail(S, g, t, pulse) {
    const D = S.drum, speed = 378 + Beat.cfg().speed * 46, r = Math.min(28, speed * D.gap * .39);
    rr(g, 20, 306, 1240, 178, 24, '#3b5275'); rr(g, 22, 308, 1236, 173, 22, '#101a32');
    rr(g, 192, 317, 1057, 155, 16, '#080f23');
    g.save(); g.beginPath(); g.roundRect(192, 317, 1057, 155, 16); g.clip();
    const beat = 60 / S.sg.bpm;
    for (let k = Math.floor(t / beat); ; k++) {
      const x = X + (k * beat - t) * speed;
      if (x > 1250) break;
      line(g, x, 317, x, 475, k % 4 ? '#1f2941' : '#394760', k % 4 ? 1.5 : 3);
      disc(g, x, Y, 4, '#8794ad');
    }
    for (const s of [-1, 1]) line(g, 192, Y + s * 20, 1250, Y + s * 20, '#495671', 2);
    disc(g, X, Y, 42, '#153c4d'); ring(g, X, Y, 41 + pulse * 3, mint, 5);
    ring(g, X, Y, 32, '#b0ffed', 2);
    for (const d of [-1, 1]) for (const s of [-1, 1]) line(g, X + d * 9, Y + 65 * s, X, Y + 56 * s, mint, 4);
    for (let i = S.i0; i < S.n.length; i++) {
      const n = S.n[i], x = X + (n.t - t) * speed;
      if (x > 1290) break;
      const next = S.n[i + 1];
      if (n.roll && next?.roll === n.roll) {
        const x2 = X + (next.t - t) * speed;
        line(g, x, Y, x2, Y, '#8f602d', 13); line(g, x, Y, x2, Y, gold, 6);
      }
      if (n.roll) {
        disc(g, x, Y, r + 3, gold);
        if (i === S.i0 || S.n[i - 1].roll !== n.roll) tx(g, 'ROLL', x, Y - 51, 18, gold, 'center', 800);
      }
      token(g, x, Y, r, n.rim);
    }
    g.restore();
    for (const b of D.bursts) {
      const q = clamp((t - b.t) / .32), c = b.roll ? gold : b.rim ? blue : red;
      g.globalAlpha = 1 - q; ring(g, X, Y, 28 + q * 57, c, 7 - 5 * q);
      for (let i = 0; i < 10; i++) {
        const a = i * TAU / 10 + .33, dx = Math.cos(a), dy = Math.sin(a), k = 44 + q * 52;
        line(g, X + dx * k, Y + dy * k, X + dx * (k + 11), Y + dy * (k + 11), i % 2 ? c : '#fff', 4);
      }
      g.globalAlpha = 1;
    }
    drum(g, D, t);
    const b = D.last, age = b ? t - b.t : 99;
    if (age < .5) {
      const text = b.wrong ? b.rim ? 'PLAY RIM' : 'PLAY CENTER' : JUDGE[b.j][0];
      const y = 267 - 16 * age;
      g.globalAlpha = clamp((.5 - age) * 7);
      rr(g, X - 123, y - 33, 246, 66, 16, '#0b1021f5');
      tx(g, text, X, y - 5, 30 + 4 * clamp(1 - age * 8), JUDGE[b.j][3], 'center', 800);
      const sub = b.wrong ? 'MISS' : b.j === 4 ? b.rim ? 'RIM' : 'CENTER' : b.j === 0 ? 'ON BEAT' : b.delta > 0 ? 'LATE' : 'EARLY';
      tx(g, sub, X, y + 19, 15, '#d6e0f2', 'center');
      g.globalAlpha = 1;
    }
  }
  function pads(g, D, t) {
    tx(g, 'Strike on the mint ring', 38, 510, 21, mint, 'left', 700);
    tx(g, 'Gold links   /   Tap every beat of the roll', 1242, 510, 21, gold, 'right', 700);
    const keys = Beat.cfg().keys;
    for (let i = 0; i < 4; i++) {
      const x = i * 320 + 160, outer = rim(i), c = outer ? blue : red;
      const k = clamp(1 - (t - D.flash[i]) * 6), y = padTop + 6 * k;
      rr(g, x - 147, padTop + 10, 294, 152, 24, outer ? '#246088' : '#8c3846');
      rr(g, x - 147, y, 294, 152, 24, c);
      rr(g, x - 144, y + 3, 288, 146, 21, outer ? '#132844' : '#381f31');
      g.globalAlpha = .58 * k; rr(g, x - 144, y + 3, 288, 146, 21, c); g.globalAlpha = 1;
      for (const s of [-1, 1]) for (const u of [16, 136]) disc(g, x + s * 129, y + u, 3, '#ffffff50');
      token(g, x - 72, y + 76, 35, outer);
      tx(g, outer ? 'RIM' : 'CENTER', x + 40, y + 51, 32, '#fff', 'center', 800);
      const label = Inp.touch ? 'TAP' : keys[i] === ' ' ? 'SPACE' : keys[i].toUpperCase();
      const width = label.length > 6 ? 152 : 98;
      rr(g, x + 40 - width / 2, y + 79, width, 37, 8, c);
      tx(g, label, x + 40, y + 98, label.length > 6 ? 15 : label.length > 2 ? 19 : 26, ink, 'center', 800);
    }
  }
  function draw(S, g, t) {
    const beat = t * S.sg.bpm / 60, pulse = (1 - (beat - Math.floor(beat))) ** 3;
    g.save(); g.lineCap = 'round';
    bridge(S, g, t, pulse);
    rail(S, g, t, pulse);
    pads(g, S.drum, t);
    g.restore();
  }
  return { init, update, key, pointer, reset, draw };
})();
