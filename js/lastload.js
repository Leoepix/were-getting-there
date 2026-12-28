/* A side game at the L terminus. Keep stars, best scores and replay in Mini. */
'use strict';
MGS.lastload = (() => {
  const mint = '#85ffe0', amber = '#ffca59', red = '#ff7060', dark = 'rgba(6,21,28,.91)';
  const fmt = score => score >= 100 ? 'Clocked out with ' + (score - 100) + 's left' : score + ' of 3 bags loaded';
  const goal = score => score === 100 ? 'Clock out' : 'Finish with ' + (score - 100) + 's left';
  const time = t => Math.max(0, t).toFixed(1) + 's';
  function arrow(g, x, y, angle, c, size) {
    g.save(); g.translate(x, y); g.rotate(angle); g.scale(size, size);
    g.fillStyle = c; g.beginPath(); g.moveTo(0, -1); g.lineTo(.8, .83); g.lineTo(0, .46);
    g.lineTo(-.8, .83); g.fill(); g.restore();
  }
  function plan(S, g, b, color) {
    // Fixed north so the numbered aisles never flip. The cone follows the camera.
    g.save(); g.translate(1159, 578);
    rr(g, -95, -114, 190, 228, 10, dark);
    const k = 7, x = p => k * p.x, z = p => k * p.z;
    rr(g, -84, -101, 168, 202, 4, '#24414c');
    for (const p of Laundry.islands) rr(g, x(p) - k * p.w, z(p) - k * p.d, 2 * k * p.w, 2 * k * p.d, 2, '#62818b');
    for (const p of Laundry.banks) rr(g, x(p) - 5, z(p) - 11, 10, 22, 2, p === b ? color : '#536b74');
    for (const p of Laundry.bells) disc(g, x(p), z(p), 4, S.lure && p === S.bell ? '#fff' : amber);
    rr(g, -20, 72, 40, 27, 3, '#175b58');
    tx(g, 'VAN', 0, 86, 13, mint, 'center');
    g.strokeStyle = color; g.lineWidth = 2.5;
    g.beginPath(); g.arc(x(b), z(b), 10 + 2 * Math.sin(S.t * 6), 0, TAU); g.stroke();
    if (S.t >= 7) {
      const h = S.hunter;
      disc(g, x(h), z(h), 8, '#49141b'); disc(g, x(h), z(h), 5.8, red);
      disc(g, x(h), z(h), 2, '#fff');
    }
    arrow(g, x(S), z(S), -S.yaw, '#061823', 13);
    arrow(g, x(S), z(S), -S.yaw, '#fff', 10);
    g.restore();
  }
  function marker(S, g, b, color) {
    const a = Laundry.bearing(S, b), d = Laundry.dist(S, b);
    if (b === Laundry.van ? Laundry.inVan(S) : d < 2.1) return;
    const p = toPage(V3(b.x, S.drop ? 1.16 : 2.32, b.z));
    if (Math.cos(a) < 0 || p.z > 1 || p.x < 100 || p.x > 1180) {
      const right = Math.sin(a) > 0;
      const x = right ? 1227 : 53;
      disc(g, x, 348, 28, dark); arrow(g, x, 348, right ? Math.PI / 2 : -Math.PI / 2, color, 16);
    } else {
      const y = clamp(p.y, 175, 457);
      rr(g, p.x - 36, y - 41, 72, 32, 6, dark);
      tx(g, Math.round(d) + ' m', p.x, y - 24, 20, color, 'center', 800);
      arrow(g, p.x, y + 8, Math.PI, '#10222b', 18);
      arrow(g, p.x, y + 8, Math.PI, color, 14);
    }
  }
  function draw(S, g) {
    g.save();
    const b = Laundry.target(S), c = b.color || mint, h = Laundry.dist(S, S.hunter);
    const danger = S.hit || S.rush || (S.t >= 7 && !S.grace && h < 4.5 && S.done < 3);
    const v = g.createRadialGradient(640, 360, 145, 640, 360, 795);
    v.addColorStop(0, '#00000000'); v.addColorStop(1, danger ? '#a3131abc' : '#02111dcc');
    g.fillStyle = v; g.fillRect(640 - fitW() / 2, 360 - fitH() / 2, fitW(), fitH());
    rr(g, 26, 25, 218, 84, 8, dark);
    tx(g, 'LAST LOAD', 44, 48, 19, mint, 'left', 800);
    tx(g, time(S.left), 42, 80, 35, S.left <= 10 ? red : '#fff', 'left', 800);
    tx(g, S.done + ' / 3', 223, 49, 19, '#fff', 'right');
    for (let j = 0; j < 3; j++) rr(g, 165 + j * 21, 69, 16, 17, 2, j < S.done ? mint : j === S.done && S.carry ? amber : '#415962');
    rr(g, 1036, 25, 218, 84, 8, dark);
    tx(g, S.spare ? '1 SPARE LIFE' : 'LAST LIFE', 1236, 49, 19, S.spare ? mint : red, 'right', 800);
    const bell = S.lure ? 'LURE  ' + time(S.lure) : S.cooldown ? 'BELL  ' + time(S.cooldown) :
      S.t < 7 ? 'ASLEEP  ' + time(7 - S.t) : S.rush || S.phase === 'still' ? 'BELL LOCKED' : Inp.touch ? 'TAP TO RING' : '[Q]  RING BELL';
    tx(g, S.done === 3 ? 'VAN SAFE' : bell, 1236, 81, 22, amber, 'right', 800);
    if (S.over) {
      rr(g, 410, 298, 460, 94, 9, dark);
      tx(g, S.won ? 'CLOCKED OUT' : !S.left ? 'CLOSING TIME' : 'CAUGHT', 640, 346, 43, S.won ? mint : red, 'center', 800);
      g.restore(); return;
    }
    if (!S.hit) marker(S, g, b, c);
    plan(S, g, b, c);
    const van = Laundry.inVan(S), pickup = !S.carry && S.done < 3 && Laundry.dist(S, b) < 2.1;
    const hold = S.done === 3 ? 1.2 : S.drop ? .4 : 1.2;
    let task = S.done === 3 ? (van ? 'Stay in the van zone to leave' : 'Return to the van') :
      S.carry ? 'Take the bag to the van' : S.drop ? 'Recover the dropped bag' : b.code + '   /   ' + b.name.toUpperCase() + ' WASHER';
    if (pickup) task = (Inp.touch ? 'Stay close' : 'Hold E') + (S.drop ? ' to recover the bag' : ' to take the bag');
    if (S.rush && van && S.carry) task = 'Survive the rush to load';
    rr(g, 420, 612, 440, 69, 9, dark);
    tx(g, task, 640, 643, 26, c, 'center', 800);
    if (S.hold) rr(g, 437, 665, 406 * clamp(S.hold / hold), 6, 3, mint);
    if (S.fade && !S.hit) tx(g, S.notice, 640, 578, 23, '#fff', 'center', 700, 1);
    let alert, light = amber;
    if (Mini.count > 0) alert = 'SHIFT IN  ' + Math.ceil(Mini.count);
    else if (S.phase === 'warn') alert = 'SPIN IN  ' + time(S.spinAt - S.t);
    else if (S.phase === 'still') {
      alert = (S.flinch ? 'SEEN!  WAIT' : 'SPIN  •  FREEZE') + '  ' + time(S.spinAt + 2 - S.t); light = red;
    } else if (S.rush) { alert = 'GO!  •  RUN  ' + time(S.rush); light = red; }
    else if (S.release) { alert = 'GO!'; light = mint; }
    else if (S.t >= 7 && S.t < 9) { alert = 'ATTENDANT AWAKE'; light = red; }
    else if (S.left <= 10) { alert = 'CLOSING TIME'; light = red; }
    if (alert) {
      rr(g, 415, 37, 450, 60, 8, light);
      tx(g, alert, 640, 68, 29, '#10191c', 'center', 800);
    }
    g.restore();
  }
  return {
    title: 'Last Load', three: 1, lock: 1, nohud: 1, time: 100, star: [100, 130, 150], goal, fmt,
    get how() {
      return [
        '<b>Solo night shift.</b> Load three bags in 100 seconds. You have one spare life.',
        Inp.touch ? 'Left thumb to move, right to look. Stay by the lit washer to grab a bag. Walk onto the van stripes to load.' :
          '<kbd>WASD</kbd> move, mouse or arrows turn, <kbd>Shift</kbd> sprint. Hold <kbd>E</kbd> at the lit washer. Walk onto the van stripes to load.',
        (Inp.touch ? 'Tap the right side' : 'Press <kbd>Q</kbd>') + ' to lure the Attendant to the opposite bell. If caught, pick up your dropped bag.',
        '<b>SPIN</b> means freeze until <b>GO</b>. You can look around. Move and it charges. Stay at the van after bag three.',
        NightRewards.preview('laundry')
      ];
    },
    init(S) { Laundry.init(S); LaundryRoom.build(S); NightMusic.start('laundry', S); },
    update(S, dt, I) { Laundry.step(S, dt, I); LaundryRoom.view(S); },
    draw, end(S) { NightMusic.stop(); LaundryRoom.end(S); },
    payout(S, stars) { return S.receipt || (S.receipt = NightRewards.laundry(stars)); },
    results(S) {
      const status = S.won ? 'Van out' : !S.left ? 'Time ran out' : 'Caught twice';
      return `<p class="dim">${status} · ${time(S.t)} on shift · ${S.rings} bells · ${S.flinches} flinches · ${S.spare ? 'Spare intact' : 'Spare used'}</p>`;
    }
  };
})();
