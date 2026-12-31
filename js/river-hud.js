/* Battle instruments and touch hit areas share the same virtual canvas. */
'use strict';
const RiverHUD = (() => {
  const ink = '#091a2bef', teal = '#68eed5', gold = '#ffd35d', red = '#ff725e', paper = '#f3f7fa';
  const B = RiverBattle;
  const stations = ['Battleship', 'Artillery', 'Fighter'];
  function rect(g, x, y, w, h, color = ink) { rr(g, x, y, w, h, 7, color); }
  function label(g, s, x, y, size = 19, color = paper, align = 'left') {
    tx(g, s, x, y, size, color, align, 700);
  }
  function bar(g, x, y, w, v, color) {
    rect(g, x, y, w, 7, '#435567');
    if (v > 0) rect(g, x, y, w * v, 7, color);
  }
  function button(S, g, key, title, x, y, w, h, active = false) {
    rect(g, x, y, w, h, active ? teal : ink);
    label(g, title, x + w / 2, y + h / 2, 20, active ? '#102938' : paper, 'center');
    S.controls.push({ key, x, y, w, h });
  }
  const keyAt = (S, x, y) => S.controls?.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)?.key;
  function touch(S, id, x, y, pressed) {
    if (pressed) {
      const k = keyAt(S, x, y);
      S.fingers.set(id, k); S.action = k;
    } else S.fingers.delete(id);
    S.buttons = new Set(S.fingers.values());
  }
  function update(S, dt, I) {
    if (!Inp.touch && I.hit) {
      S.action = keyAt(S, I.x, I.y);
      S.uiHit = !!S.action;
      if (!S.action) {
        const dist = p => Math.hypot(p.x - I.x, p.y - I.y);
        const q = S.contacts?.filter(p => dist(p) < 38).sort((a,b) => dist(a) - dist(b))[0];
        if (q) S.target = q.u;
      }
    }
    B.tick(S, dt, I);
  }
  function radar(S, g) {
    const x = 1168, y = 105, r = 82;
    disc(g, x, y, r, ink);
    g.strokeStyle = '#538294'; g.lineWidth = 1.3;
    for (const k of [1, .5]) { g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
    label(g, 'S', x, y - r + 12, 14, teal, 'center');
    for (const u of [S.ship, S.shore, ...S.escorts, S.jet, ...B.alive(S)]) {
      const p = u.root.position, k = Math.min(.46, 74 / Math.max(1, Math.hypot(p.x, p.z)));
      g.save(); g.translate(x + p.x * k, y + p.z * k);
      g.rotate(u.air ? -Math.atan2(u.root.matrix.elements[8], u.root.matrix.elements[10]) : -u.root.rotation.y);
      const color = u.foe ? red : u === B.station(S) ? gold : teal;
      if (u === S.target) { g.strokeStyle = red; g.strokeRect(-8, -8, 16, 16); }
      g.fillStyle = color;
      if (u.air) { g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 5); g.lineTo(0, 2); g.lineTo(-6, 5); g.fill(); }
      else g.fillRect(-2.5, -5, 5, 10);
      g.restore();
    }
  }
  function optics(S, g) {
    S.contacts = [];
    const screen = p => {
      const v = B.origin(S, p).project(W.cam);
      const ratio = W.cam.aspect;
      return { x: 640 + v.x * Math.max(640, 360 * ratio), y: 360 - v.y * Math.max(360, 640 / ratio), behind: v.z > 1 };
    };
    for (const u of B.alive(S)) {
      const p = B.aim(u), { x, y, behind } = screen(p);
      const selected = u === S.target;
      if (behind || x < 20 || x > 1260 || y < 15 || y > 685) {
        if (selected) {
          const right = (x > 640) !== behind;
          tx(g, right ? 'TURN  ›' : '‹  TURN', right ? 1212 : 68, 340, 22, gold, 'center', 800, 1);
        }
        continue;
      }
      S.contacts.push({ x, y, u });
      g.save(); g.translate(x, y); g.strokeStyle = selected ? gold : red; g.lineWidth = 2.5;
      if (selected) {
        for (const i of [-1,1]) for (const j of [-1,1]) {
          g.beginPath(); g.moveTo(i * 24, j * 12); g.lineTo(i * 24, j * 21); g.lineTo(i * 14, j * 21); g.stroke();
        }
        const d = Math.round(p.distanceTo(B.station(S).root.position));
        rect(g, -78, -65, 156, 32);
        label(g, u.name + '   ' + d + ' m', 0, -50, 16, paper, 'center');
        bar(g, -60, -37, 120, u.hp / u.max, red);
      } else {
        g.beginPath(); g.moveTo(-7, -24); g.lineTo(0, -17); g.lineTo(7, -24); g.stroke();
      }
      g.restore();
    }
    for (const r of S.rounds) if (r.guided && !r.spoof) {
      const v = screen(r.mesh.position);
      if (!v.behind) disc(g, v.x, v.y, 4, r.foe ? red : teal);
    }
    if (S.seat !== 2) return;
    const f = S.pilot;
    g.save(); g.translate(640, 360); g.rotate(f.bank * .68);
    g.fillStyle = teal;
    for (const s of [-1,1]) g.fillRect(s * 66 - 22, Math.sin(f.pitch) * 110, 44, 2);
    g.restore();
    g.strokeStyle = teal; g.lineWidth = 2; g.beginPath(); g.arc(640, 360, 13, 0, TAU); g.stroke();
    disc(g, 640, 360, 2, teal);
    rect(g, 421, 339, 92, 40); rect(g, 767, 339, 92, 40);
    label(g, Math.round(f.speed) + ' m/s', 467, 360, 19, teal, 'center');
    label(g, Math.round(f.y) + ' m', 813, 360, 19, teal, 'center');
    if (S.returning) tx(g, 'RETURNING TO THE RIVER', 640, 418, 22, gold, 'center', 800, 1);
  }
  function controls(S, g) {
    const u = B.station(S), jet = S.seat === 2, touch = Inp.touch;
    const cool = t => t > 0 ? t.toFixed(1) + ' s' : 'READY';
    for (let i = 0; i < 3; i++) button(S, g, String(i + 1), (i + 1) + '   ' + stations[i], 405 + i * 158, 22, 150, 44, S.seat === i);
    rect(g, 28, 23, 287, 104);
    label(g, 'SCHUYLKILL    /    ' + S.wave + ' OF 3', 45, 46, 19, teal);
    label(g, 'PENNSPORT', 45, 80, 24);
    const color = S.ship.hp > 35 ? teal : red;
    label(g, Math.ceil(S.ship.hp) + '%', 295, 80, 24, color, 'right');
    bar(g, 45, 103, 250, S.ship.hp / 100, color);
    const armed = S.target && B.lock(S, u) > .46;
    const gun = jet ? 'Cannon' : u.land ? 'Howitzer' : S.target?.air ? 'Anti-air' : 'Salvo';
    const weapons = [gun + '   ' + (S.ready ? cool(u.cool) : u.land && S.target?.air ? 'USE R' : jet ? 'AIM' : 'TURNING'),
      'Missile   ' + (armed ? cool(u.reload) : 'AIM'), 'Decoys   ' + cool(S.shield)];
    if (touch) {
      if (S.seat !== 1) {
        for (const [k, l, x, y] of [['a','◀',25,471],['d','▶',211,471],['w','FWD',25,389],['s','REV',25,553],
          ...(jet ? [['arrowup','UP',118,389],['arrowdown','DOWN',118,553],['shift','BOOST',211,389],
            ['q','YAW L',304,471],['e','YAW R',304,553]] : [])])
          button(S, g, k, jet && k === 's' ? 'SLOW' : l, x, y, 84, 65, S.buttons.has(k));
      }
      button(S, g, 'target', 'Target', 1050, 401, 202, 64);
      weapons.forEach((l, i) => button(S, g, [' ', 'r', 'screen'][i], l, 1050, 475 + i * 76, 202, 67, i === 2 && B.incoming(S)));
    } else {
      rect(g, 143, 608, 994, 86);
      const keys = ['SPACE', 'R', 'F', 'TAB'];
      [...weapons, 'Cycle target'].forEach((l, i) => {
        const x = [168, 454, 700, 945][i];
        label(g, keys[i], x, 634, 18, gold);
        label(g, l, x + [72, 25, 24, 46][i], 634, 19);
      });
      const tip = ['W / S  ahead & reverse      A / D  rudder      Click a contact to aim and fire',
        'High arc  /  Shells hit nearby ships too. Use missiles against fighters.',
        'W / S  throttle      A / D  bank      ↑ / ↓  climb & dive      Q / E  yaw      Shift  boost'][S.seat];
      label(g, tip, 640, 673, 19, teal, 'center');
    }
    if (B.incoming(S) || S.cover > 0 || S.t < S.until) {
      const alert = B.incoming(S);
      const text = alert ? 'MISSILE INBOUND    /    ' + (S.shield <= 0 ? (touch ? 'TAP DECOYS' : 'PRESS F') : 'BRACE') :
        S.cover > 0 ? 'DECOYS AWAY' : S.message;
      rect(g, 390, 79, 500, 39, alert ? '#ab3429' : ink);
      label(g, text, 640, 99, 20, alert ? paper : gold, 'center');
    }
  }
  function draw(S, g) {
    g.save(); S.controls = [];
    if (S.over) {
      rect(g, 320, 526, 640, 136);
      label(g, S.win ? 'THE RIVER HOLDS' : 'PENNSPORT LOST', 640, 576, 46, S.win ? teal : red, 'center');
      label(g, S.win ? 'Russian fleet defeated' : S.impact ? 'Broad & Pattison   /   South Philadelphia' : 'Missiles headed for Broad & Pattison', 640, 628, 23, paper, 'center');
    } else if (!S.wave) {
      rect(g, 35, 32, 396, 94);
      label(g, 'PHILADELPHIA  /  ALL CHANNELS', 55, 59, 19, teal);
      label(g, 'Rally the city    ' + S.called + ' / 3', 55, 96, 30);
      rect(g, 198, 525, 884, 166);
      const c = B.calls[S.called];
      label(g, c ? c[0] + '    /    ' + c[1] : 'All neighborhoods reporting in', 640, 558, 26, paper, 'center');
      label(g, S.called ? B.calls[S.called - 1][2] : 'Use the stadium radio to call every neighborhood to the river.', 640, 597, 21, teal, 'center');
      if (c && S.t >= S.nextCall && Mini.count <= 0) button(S, g, 'call', Inp.touch ? 'BROADCAST' : 'E    BROADCAST', 488, 622, 304, 55, true);
      else label(g, S.called === 3 ? 'BATTLE STATIONS' : 'TUNING…', 640, 650, 21, gold, 'center');
    } else {
      if (S.hurt > 0) { g.strokeStyle = 'rgba(255,65,35,' + S.hurt + ')'; g.lineWidth = 26; g.strokeRect(0, 0, VW, VH); }
      optics(S, g); radar(S, g); controls(S, g);
    }
    g.restore();
  }
  return { touch, update, draw };
})();
