/* Fruit Catch — a pushcart at the South 9th Street market. */
'use strict';
const PulseCatch = (() => {
  const mint = '#57f1d5', sky = '#55cfff', gold = '#ffd351', red = '#ff635e', ink = '#101328';
  const colors = [red, gold, '#be93ff', '#87ed77'];
  const rail = 570, walk = 570, sprint = 935, left = 116, right = 1164;

  function init(S) {
    const diff = S.diff, fruit = [], beat = 60 / S.sg.bpm;
    let x = 640, previous = -2;
    for (const n of S.n) {
      // One drop per chord. Short flourishes stay in the music. The melody
      // bends a repeating sweep, with a reaction allowance after every catch.
      const gap = n.t - previous;
      if (gap < [.39, .285, .2][diff]) continue;
      const sweep = Math.sin(n.t / beat * .64 + S.sg.seed * .13);
      const target = clamp(640 + sweep * 305 + (n.l - 1.5) * 118, 182, 1098);
      const reach = fruit.length ? Math.min([285, 390, 495][diff], (gap - .08) * [390, 525, 745][diff]) : diff * 64;
      x += clamp(target - x, -reach, reach);
      fruit.push({ t: n.t, l: n.l, x });
      previous = n.t;
    }
    S.n = fruit;
    S.i0 = 0;
    S.cart = {
      x: 640, v: 0, time: -2.5, half: [88, 76, 66][diff],
      keys: new Set(), id: null, target: null, splashes: []
    };
  }

  function reset(S) {
    const c = S.cart;
    c.keys.clear(); c.id = c.target = null; c.v = 0;
  }

  function move(c, to, autoTarget) {
    const dt = to - c.time;
    if (dt <= 0) return;
    const k = c.keys, start = c.x, target = autoTarget ?? c.target;
    if (target !== null) {
      c.x += clamp(target - start, -sprint * dt, sprint * dt);
      if (c.id === null && c.x === c.target) c.target = null;
    } else {
      const dir = Number(k.has('arrowright') || k.has('d')) - Number(k.has('arrowleft') || k.has('a'));
      c.x = clamp(start + dir * dt * (k.has('shift') ? sprint : walk), left, right);
    }
    c.v += ((c.x - start) / dt - c.v) * (1 - Math.exp(-dt * 21));
    c.time = to;
  }

  // Split at each input and note timestamp so judgement uses the cart's
  // position at the beat, even if an update crosses several beats.
  function advance(S, t, auto) {
    const c = S.cart;
    while (S.i0 < S.n.length && S.n[S.i0].t <= t) {
      const n = S.n[S.i0++];
      move(c, n.t, auto ? n.x : null);
      const d = Math.abs(c.x - n.x) / c.half;
      const j = d <= .29 ? 0 : d <= .65 ? 1 : d <= .86 ? 2 : d <= 1 ? 3 : 4;
      Pulse.hit(S, n, j);
      if (t - n.t < .5) c.splashes.push({ x: n.x, t: n.t, color: colors[n.l], j });
    }
    move(c, t, auto ? S.n[S.i0]?.x : null);
  }

  function update(S, t, dt, I) {
    const a = S.cart.splashes;
    while (a.length && t - a[0].t > .5) a.shift();
    advance(S, t, I.auto);
  }

  function key(S, k, on, t) {
    if (!['a', 'd', 'arrowleft', 'arrowright', 'shift'].includes(k)) return;
    advance(S, t, false);
    const c = S.cart;
    if (on) {
      if (k !== 'shift') c.target = c.id = null;
      c.keys.add(k);
    } else c.keys.delete(k);
  }

  function pointer(S, id, x, y, phase, t) {
    const c = S.cart;
    if (phase === 'down' && c.id === null) c.id = id;
    if (id !== c.id) return;
    advance(S, t, false);
    if (phase === 'up' || phase === 'cancel') {
      c.id = null;
      if (phase === 'cancel') c.target = null;
    } else c.target = clamp(x, left, right);
  }

  function line(g, x, y, X, Y, w, color) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y);
    g.strokeStyle = color; g.lineWidth = w; g.stroke();
  }

  function oval(g, x, y, a, b, angle, color) {
    g.beginPath(); g.ellipse(x, y, a, b, angle, 0, TAU); g.fillStyle = color; g.fill();
  }

  // A single cached illustration. Keep the building faces dark behind the
  // falling fruit and reserve the bright, striped awnings for the outer edges.
  let street;
  function market() {
    if (street) return street;
    street = document.createElement('canvas'); street.width = 1280; street.height = 638;
    const g = street.getContext('2d'), R = new RNG(916);
    g.translate(0, -82);
    const sunset = grad(g, '#131832', '#ca6270', 82, 531);
    sunset.addColorStop(.55, '#51416c'); sunset.addColorStop(.81, '#a85178');
    g.fillStyle = sunset; g.fillRect(0, 82, 1280, 638);
    for (let i = 0; i < 95; i++) disc(g, R.r(100, 1180), R.r(94, 290), R.r(.45, 1.5), '#ffe6da80');
    const sun = g.createRadialGradient(895, 340, 32, 895, 340, 173);
    sun.addColorStop(0, '#ffaf766e'); sun.addColorStop(1, '#ff907200');
    g.fillStyle = sun; g.fillRect(710, 160, 370, 370);
    disc(g, 895, 340, 50, '#ffcf97');
    for (let i = 0; i < 19; i++) {
      const x = R.r(120, 1120), y = R.r(212, 384);
      rr(g, x, y, R.r(38, 130), R.r(1, 5), 3, '#ffc1ab45');
    }
    const tower = (x, y, w, color) => {
      g.fillStyle = color; g.fillRect(x, y, w, 525 - y);
      g.fillStyle = '#0b10333b'; g.fillRect(x, y, w * .27, 525 - y);
      for (let j = y + 9; j < 510; j += 13) for (let i = x + 6; i < x + w - 5; i += 10) {
        g.fillStyle = R.chance(.19) ? '#ffbb885c' : '#7c7ca32b';
        g.fillRect(i, j, 4, 6);
      }
    };
    for (let x = 0; x < 1280; x += 37) tower(x, R.i(374, 474), R.i(38, 83), '#5b3e60');
    // Setback towers of Liberty Place, the long roof and clock of City Hall.
    for (const [x, y] of [[365, 287], [453, 320]]) {
      tower(x, y, 76, '#303155');
      for (let i = 1; i < 6; i++) {
        g.fillStyle = '#303155'; g.fillRect(x + i * 6, y - i * 13, 76 - i * 12, 14);
      }
      line(g, x + 38, y - 62, x + 38, y - 99, 2.5, '#282a4d');
      line(g, x + 8, y, x + 38, y - 76, 2, '#7e7293');
      line(g, x + 38, y - 76, x + 68, y, 2, '#7e7293');
      for (let j = 0; j < 4; j++) line(g, x + 17 + j * 14, y, x + 17 + j * 14, 472, 2, '#474568');
    }
    tower(932, 298, 82, '#37355d'); tower(947, 265, 30, '#35335a');
    tower(636, 414, 218, '#353053'); tower(710, 326, 70, '#403656'); tower(721, 292, 48, '#403656');
    for (const h of [316, 368, 403]) rr(g, 705, h, 80, 6, 2, '#685174');
    for (let i = 0; i < 4; i++) rr(g, 720 + 5 * i, 291 - i * 9, 50 - i * 10, 10, 3, '#363156');
    line(g, 745, 269, 745, 247, 8, '#322e50'); disc(g, 745, 244, 5, '#322e50');
    rr(g, 738, 242, 14, 2, 1, '#322e50');
    disc(g, 745, 345, 19, '#302644'); disc(g, 745, 345, 15, '#fbc893');
    line(g, 745, 345, 745, 333, 2, '#39273a'); line(g, 745, 345, 754, 350, 2, '#39273a');
    for (let x = 0; x < 1280; x += 81) {
      const y = R.i(458, 490);
      tower(x, y, 80, '#252746'); rr(g, x - 2, y, 84, 5, 2, '#191c35');
      rr(g, x + 9, y - 12, 11, 14, 1, '#252746');
    }
    g.fillStyle = grad(g, '#12152e05', '#11172bea', 157, 552);
    g.fillRect(0, 133, 1280, 459);
    g.fillStyle = grad(g, '#242744', '#0e1228', 574, 720); g.fillRect(0, 570, 1280, 150);
    for (let x = -100; x < 1400; x += 81) line(g, x, 570, 640 + (x - 640) * 1.37, 675, 2, '#373454');
    for (const y of [590, 618, 662]) line(g, 0, y, 1280, y, 2, '#373454');
    for (const side of [0, 1]) {
      g.save(); if (side) { g.translate(1280, 0); g.scale(-1, 1); }
      g.fillStyle = '#291c38'; g.fillRect(0, 82, 96, 480);
      for (let i = 0; i < 24; i++) for (let x = -20 * (i % 2); x < 80; x += 36)
        rr(g, x, 100 + i * 15, 33, 12, 2, i % 3 === 0 ? '#482840' : '#3d2844');
      rr(g, -10, 265, 109, 275, 3, '#11162f'); rr(g, -10, 280, 98, 196, 4, '#a5574b');
      for (let i = 0; i < 5; i++) {
        const x = i * 26;
        g.fillStyle = i % 2 ? '#f6c58c' : side ? '#298e8b' : '#c94f52';
        g.beginPath(); g.moveTo(x * .77, 190); g.lineTo((x + 26) * .77, 190);
        g.lineTo(x + 26, 265); g.arc(x + 13, 265, 13, 0, Math.PI); g.fill();
      }
      for (let j = 0; j < 3; j++) {
        const y = 416 + 54 * j;
        rr(g, -12, y, 123, 58, 3, '#613940');
        for (let i = 0; i < 15; i++) disc(g, (i % 5) * 20 + 8, y + 16 - (i / 5 | 0) * 12, 10,
          ['#a43f50', '#cc7839', '#498664'][(j + side) % 3]);
        rr(g, -12, y + 8, 118, 13, 3, '#b77553'); rr(g, -12, y + 25, 118, 10, 2, '#875045');
      }
      g.restore();
    }
    for (const [x, label] of [[58, 'S 9TH ST'], [1222, 'MARKET']]) {
      rr(g, x - 53, 132, 106, 41, 6, '#f3dbaf'); rr(g, x - 50, 135, 100, 35, 5, '#176669');
      tx(g, label, x, 153, 20, '#fff3cf', 'center', 800);
    }
    for (let i = 0; i < 4; i++) {
      const x = i * 320;
      g.beginPath(); g.moveTo(x, 82); g.quadraticCurveTo(x + 160, 166, x + 320, 82);
      g.strokeStyle = '#211c37'; g.lineWidth = 4; g.stroke();
      for (let j = 1; j < 8; j++) {
        const h = j / 8, y = 82 + h * (1 - h) * 168;
        disc(g, x + j * 40, y + 7, 10, '#ffc75b18');
        disc(g, x + j * 40, y + 6, 3, '#ffda88');
      }
    }
    return street;
  }

  function drop(g, l, x, y, angle) {
    g.save(); g.translate(x, y); g.rotate(angle);
    disc(g, 0, 1, 27, '#0b1122ab');
    if (l === 2) {
      for (const [a, b] of [[0, 16], [-8, 5], [8, 5], [-14, -8], [14, -8], [0, -8]]) {
        disc(g, a, b, 10, '#562e86'); disc(g, a, b - 1, 8, colors[l]);
        disc(g, a - 2, b - 4, 2.3, '#f9e3ff');
      }
    } else {
      // Apple, lemon and pear silhouettes.
      g.beginPath();
      if (l === 0) {
        g.moveTo(0, -17); g.bezierCurveTo(-27, -29, -29, 14, -9, 21);
        g.quadraticCurveTo(0, 18, 9, 21); g.bezierCurveTo(29, 14, 27, -29, 0, -17);
      } else if (l === 1) {
        g.moveTo(-23, 7); g.bezierCurveTo(-16, -22, 18, -19, 23, -8);
        g.bezierCurveTo(16, 22, -18, 19, -23, 7);
      } else {
        g.moveTo(0, -21); g.bezierCurveTo(-11, -21, -7, -12, -18, 3);
        g.bezierCurveTo(-31, 29, 31, 29, 18, 3); g.bezierCurveTo(7, -12, 11, -21, 0, -21);
      }
      g.strokeStyle = ink; g.lineWidth = 6; g.stroke();
      g.fillStyle = grad(g, colors[l], ['#c41c48', '#ff951d', '', '#28bc78'][l], 0, 20); g.fill();
      oval(g, -9, l === 3 ? 5 : -6, 3, 6, .6, '#fff7d9db');
      if (l === 1) for (let i = 0; i < 3; i++) disc(g, i * 4, 9 - i * 2, 1.4, '#df7d14');
    }
    line(g, 0, -14, -4, -24, 3.5, '#5d3429');
    oval(g, 6, -23, 10, 4.6, -.47, '#60f7ac');
    g.restore();
  }

  function basket(g, c, t, bounce) {
    const h = c.half, fast = Math.abs(c.v) > walk + 12;
    g.save(); g.translate(c.x, rail);
    oval(g, 0, 91, h + 17, 10, 0, '#070b1ca3');
    if (fast) {
      const dir = -Math.sign(c.v);
      for (let i = 0; i < 4; i++) {
        const x = dir * (h + 8 + ((t * 275 + i * 9) % 29)), y = 17 + i * 14;
        line(g, x, y, x + dir * (i % 2 ? 25 : 53), y, 4, i % 2 ? sky : mint);
      }
    }
    for (const side of [-1, 1]) {
      const x = side * (h - 27);
      disc(g, x, 72, 19, '#080e1c'); disc(g, x, 72, 12, '#566383');
      g.save(); g.translate(x, 72); g.rotate(c.x / 19);
      line(g, -10, 0, 10, 0, 3, '#afc6d7'); line(g, 0, -10, 0, 10, 3, '#afc6d7');
      disc(g, 0, 0, 5, gold); g.restore();
    }
    g.translate(0, bounce * 4);
    rr(g, -h + 7, 6, h * 2 - 14, 60, 9, '#140e24');
    for (let i = 0; i < 3; i++) {
      const w = h - 6 - i * 3;
      rr(g, -w, 9 + i * 17, w * 2, 15, 3, ['#ffb447', '#e18239', '#c76a30'][i]);
      line(g, -w + 3, 11 + i * 17, w - 3, 11 + i * 17, 2, '#ffdf855e');
    }
    for (const s of [-1, 1]) {
      rr(g, s * (h - 23) - 6, 6, 12, 55, 3, '#7b3941');
      for (const y of [15, 51]) disc(g, s * (h - 23), y, 2.5, '#ffce8b');
    }
    rr(g, -31, 18, 62, 32, 9, '#ffdf96'); rr(g, -28, 21, 56, 26, 7, '#106066');
    tx(g, 'PHL', 0, 35, 20, '#fff0c9', 'center', 800);
    rr(g, -h - 4, -5, h * 2 + 8, 16, 7, ink);
    rr(g, -h, -2, h * 2, 10, 5, fast ? sky : mint);
    // Bright center stripe shows the highest-scoring part of the rim.
    rr(g, -h * .29, -2, h * .58, 10, 5, '#fff');
    g.restore();
  }

  function draw(S, g, t) {
    const c = S.cart, diff = S.diff;
    const lead = clamp([1.95, 1.6, 1.32][diff] * 6 / Beat.cfg().speed, .83, [2.55, 2.05, 1.5][diff]);
    const pulse = t < 0 ? 0 : (1 - t * S.sg.bpm / 60 % 1) ** 3;
    g.save(); g.beginPath(); g.rect(0, 82, 1280, 638); g.clip();
    g.drawImage(market(), 0, 82); g.lineCap = 'round';
    line(g, 28, rail, 1252, rail, 10, '#0a1129');
    line(g, 28, rail, 1252, rail, 2 + pulse * 2, '#60bebe');
    for (let x = 40; x < 1280; x += 40)
      line(g, x, rail + 5, x, rail + (x % 160 ? 9 : 15), 2, '#6283a9');

    const next = S.n[S.i0];
    if (next && next.t - t < lead) {
      const y = rail - (next.t - t) / lead * 460, color = colors[next.l];
      g.setLineDash([4, 10]);
      line(g, next.x, y, next.x, rail - 8, 3, color + '95'); g.setLineDash([]);
      oval(g, next.x, rail, 40 - (next.t - t) / lead * 24, 6, 0, color + 'ba');
    }
    for (let i = S.i0; i < S.n.length; i++) {
      const n = S.n[i], d = n.t - t;
      if (d > lead + .15) break;
      g.globalAlpha = clamp((lead + .1 - d) * 6);
      drop(g, n.l, n.x, rail - d / lead * 460, .16 * Math.sin(d * 4 + n.l));
    }
    g.globalAlpha = 1;
    if (c.target !== null && Math.abs(c.target - c.x) > c.half) {
      const x = c.target;
      line(g, x - 8, rail + 20, x, rail + 12, 4, sky);
      line(g, x, rail + 12, x + 8, rail + 20, 4, sky);
    }
    const last = c.splashes[c.splashes.length - 1];
    basket(g, c, t, last && last.j < 4 ? clamp(1 - (t - last.t) * 8) : 0);
    for (const b of c.splashes) {
      const a = clamp((t - b.t) / .42);
      g.globalAlpha = 1 - a;
      if (b.j === 4) {
        line(g, b.x - 10, rail - 26, b.x + 10, rail - 6, 6, red);
        line(g, b.x + 10, rail - 26, b.x - 10, rail - 6, 6, red);
      } else {
        for (let i = -3; i <= 3; i++) {
          const y = rail - 8 - (160 - Math.abs(i) * 17) * a + 147 * a * a;
          disc(g, b.x + i * a * 31, y, 6 - a * 3, i % 2 ? b.color : '#fff8ce');
        }
      }
    }
    g.globalAlpha = 1;
    if (last) {
      const [label, , , color] = JUDGE[last.j];
      g.globalAlpha = clamp((.5 - t + last.t) * 5);
      tx(g, label, 640, 690, 30, color, 'center', 800, 1);
    } else if (S.i0 === 0) {
      tx(g, 'A / D  or  ← →    Move      SHIFT    Sprint      Tap or drag to steer', 640, 692, 22, '#f8ecdc', 'center', 700, 1);
    }
    g.restore();
  }

  return { init, update, key, pointer, reset, draw };
})();
