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
      if (k === 'stick') S.stick = Flight.stick((x-152)/91,(y-516)/91);
    } else {
      if (S.fingers.get(id) === 'stick') S.stick = null;
      S.fingers.delete(id);
    }
    S.buttons = new Set(S.fingers.values());
  }
  function drag(e) {
    if (Mini.id !== 'schuylkill' || !Mini.cur || Mini.S.seat !== 2 || UI.open) return;
    const k = Math.min(innerWidth/VW,innerHeight/VH);
    for (const t of e.changedTouches) if (Mini.S.fingers.get(t.identifier) === 'stick') {
      const x = (t.clientX - innerWidth/2)/k + VW/2, y = (t.clientY - innerHeight/2)/k + VH/2;
      Mini.S.stick = Flight.stick((x-152)/91,(y-516)/91);
    }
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
      g.rotate(-u.root.rotation.y);
      const color = u.foe ? red : u === B.station(S) ? gold : teal;
      if (u === S.target) { g.strokeStyle = red; g.strokeRect(-8, -8, 16, 16); }
      g.fillStyle = color;
      if (u.air) { g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 5); g.lineTo(0, 2); g.lineTo(-6, 5); g.fill(); }
      else g.fillRect(-2.5, -5, 5, 10);
      g.restore();
    }
  }
  function instruments(S,g) {
    const f = S.pilot;
    g.save();
    if (S.cockpit) {
      // Canopy bow, combiner glass, and the top of the instrument panel.
      g.lineWidth=28; g.strokeStyle='#152331';
      g.beginPath(); g.ellipse(640,534,582,509,0,Math.PI,TAU); g.stroke();
      g.strokeStyle='#657783'; g.lineWidth=3; g.stroke();
      g.fillStyle='#0b1723';
      g.beginPath(); g.moveTo(-900,550); g.lineTo(278,614); g.lineTo(424,545);
      g.lineTo(856,545); g.lineTo(1002,614); g.lineTo(2048,550); g.lineTo(2048,740);
      g.lineTo(-900,740); g.closePath(); g.fill(); g.stroke();
      rect(g,440,554,400,45,'#203242');
      label(g,'PHL 01     /     ' + (S.returning ? 'RETURN' : S.following ? 'PURSUIT' : 'MANUAL') + '     /     ' + (f.burner>.5 ? 'BOOST' : Math.round(f.throttle*100)+'% THR'),640,577,19,teal,'center');
      g.fillStyle='#53d8b012'; g.strokeStyle='#72f6de55';
      g.beginPath(); g.roundRect(448,220,384,304,24); g.fill(); g.stroke();
    }
    const degrees = ((180 - f.yaw*360/TAU)%360+360)%360;
    rect(g,465,134,350,43,'#061924b3');
    for (let i=Math.floor(degrees/10)-2; i<=Math.floor(degrees/10)+2; i++) {
      const x = 640 + (i*10-degrees)*6;
      if (x < 485 || x > 797) continue;
      label(g,String((i*10+360)%360).padStart(3,'0'),x,149,15,teal,'center');
      g.fillStyle=teal; g.fillRect(x,161,1,7);
    }
    label(g,'▲',640,171,13,gold,'center');
    g.translate(640,360); g.rotate(-f.bank*(S.cockpit ? .81 : .27));
    g.shadowColor='#041a23'; g.shadowBlur=3;
    for (let i=-6; i<=6; i++) {
      const y = (f.pitch*360/TAU-i*10)*5.65;
      if (Math.abs(y)>97) continue;
      g.fillStyle = teal;
      for (const s of [-1,1]) {
        g.fillRect(s*88-22,y,44,i ? 1.5 : 3);
        if (i) label(g,String(i*10),s*128,y,13,teal,'center');
      }
    }
    g.restore();
    const col = S.ready ? gold : teal;
    g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(640,360,12,0,TAU); g.stroke();
    disc(g,640,360,2,col);
    rect(g,331,326,99,64); rect(g,850,326,99,64);
    label(g, Math.round(f.speed) + ' m/s', 381, 346, 20, paper,'center');
    label(g, f.burner>.5 ? 'BOOST' : 'THR '+Math.round(f.throttle*100)+'%',381,373,15,teal,'center');
    label(g,Math.round(f.y)+' m',900,346,20,paper,'center');
    label(g,'ALTITUDE',900,373,15,teal,'center');
    if (S.mouse) {
      const m=Inp.mini;
      g.strokeStyle='#ffffff88'; g.lineWidth=1.5; g.beginPath(); g.moveTo(640,360); g.lineTo(m.x,m.y); g.stroke();
      disc(g,m.x,m.y,7,teal);
    }
    const mode = S.returning ? 'RETURNING TO THE RIVER' : S.pass ? 'CLIMBING FOR NEXT PASS' :
      S.following ? (S.cockpit ? '' : 'PURSUIT') : S.mouse ? 'MOUSE STEERING' : '';
    if (mode) tx(g,mode,640,236,19,gold,'center',800,1);
  }
  function optics(S, g) {
    S.contacts = [];
    const screen = p => {
      const v = B.origin(S, p).project(W.cam);
      const ratio = W.cam.aspect;
      return { x: 640 + v.x * Math.max(640, 360 * ratio), y: 360 - v.y * Math.max(360, 640 / ratio), behind: v.z > 1 };
    };
    if (S.seat === 2) instruments(S,g);
    for (const u of B.alive(S)) {
      const p = B.aim(u), { x, y, behind } = screen(p);
      const selected = u === S.target;
      if (behind || x < 20 || x > 1260 || y < 15 || y > 685) {
        if (selected) {
          if (!behind && x >= 20 && x <= 1260) {
            tx(g, y < 15 ? '▲  ABOVE' : '▼  BELOW', 640, y < 15 ? 272 : 465, 21, gold, 'center', 800, 1);
          } else {
            const right = (x > 640) !== behind;
            tx(g, right ? 'TURN  ›' : '‹  TURN', right ? 1212 : 68, 290, 22, gold, 'center', 800, 1);
          }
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
        rect(g, -81, -70, 162, 38);
        label(g, u.name + '   ' + d + ' m', 0, -55, 16, paper, 'center');
        bar(g, -65, -40, 130, u.hp / u.max, red);
        if (S.seat === 2) {
          const lead = screen(p.clone().addScaledVector(u.v,d/285));
          if (!lead.behind) {
            g.strokeStyle=teal; g.lineWidth=1.5; g.beginPath(); g.arc(lead.x-x,lead.y-y,7,0,TAU); g.stroke();
          }
        }
        if (S.acquisition > 0 && B.station(S).reload<=0) {
          g.strokeStyle=teal; g.beginPath(); g.arc(0,0,28,-TAU/4,(S.acquisition-.25)*TAU); g.stroke();
        }
        if (S.confirm > S.t) {
          g.strokeStyle = paper; g.beginPath();
          for(const s of [-1,1]) for(const j of [-1,1]) { g.moveTo(s*6,j*6); g.lineTo(s*14,j*14); }
          g.stroke();
        }
      } else {
        g.beginPath(); g.moveTo(-7, -24); g.lineTo(0, -17); g.lineTo(7, -24); g.stroke();
      }
      g.restore();
    }
    for (const r of S.rounds) if (r.guided && !r.spoof) {
      const v = screen(r.mesh.position);
      if (!v.behind) disc(g, v.x, v.y, 4, r.foe ? red : teal);
    }
    for (const r of S.rounds) if (r.foe && r.big && r.first) {
      g.strokeStyle=red; g.lineWidth=2; g.beginPath();
      for (let i=0;i<=32;i++) {
        const a=i*TAU/32, v=screen(r.end.clone().add(V3(Math.cos(a)*6.5,0,Math.sin(a)*6.5)));
        if (v.behind) break;
        if (!i) g.moveTo(v.x,v.y); else g.lineTo(v.x,v.y);
      }
      g.stroke();
    }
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
    const armed = S.target && S.acquisition === 1;
    const gun = jet ? 'Cannon' : u.land ? 'Howitzer' : S.target?.air ? 'Anti-air' : 'Salvo';
    const missile = u.reload > 0 ? cool(u.reload) : armed ? 'LOCK' : S.acquisition > 0 ? 'TRACK' : 'AIM';
    const weapons = [gun + '   ' + (S.ready ? cool(u.cool) : u.land && S.target?.air ? 'SHIP ONLY' : jet ? 'AIM' : 'TURNING'),
      'Missile   ' + missile, 'Decoys   ' + cool(S.shield)];
    if (S.repair && S.ship.hp < 99.9) button(S,g,'repair',touch ? 'Repair +32' : 'G   Repair +32',28,136,170,touch ? 60 : 35);
    if (S.feedbackEnd > S.t) tx(g,S.feedback,640,201,21,teal,'center',800,1);
    if (S.boss?.hp > 0 && S.boss.armor) {
      rect(g,441,510,398,47);
      label(g,'Hit flagship to stop barrage     '+S.boss.charge.toFixed(1)+' s',640,527,18,gold,'center');
      bar(g,459,541,362,S.boss.armor/87,red);
    }
    if (touch) {
      if (jet) {
        S.controls.push({key:'stick',x:46,y:410,w:212,h:212});
        disc(g,152,516,99,'#08172cc9'); disc(g,152,516,66,'#799baa3f');
        g.fillStyle = '#96dedb6a'; g.fillRect(66,515,172,2); g.fillRect(151,430,2,172);
        disc(g,152+(S.stick?.bank||0)*76,516-(S.stick?.pitch||0)*76,23,teal);
        for (const [k,l,x,y] of [['w','THR +',39,331],['s','THR −',153,331],['shift','BOOST',272,410],
          ['b','BRAKE',272,482],['view','VIEW',272,554],['c','PURSUE',914,404],['q','YAW L',272,626],['e','YAW R',385,626]])
          button(S,g,k,l,x,y,105,62,S.buttons.has(k));
      } else {
        button(S,g,'shift','ZOOM',20,389,90,62,S.zoom);
        if (!u.land) for (const [k,l,x,y] of [['a','◀',25,471],['d','▶',211,471],['w','FWD',118,389],['s','REV',118,553]])
          button(S,g,k,l,x,y,84,65,S.buttons.has(k));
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
      const tip = ['W / S  engines      A / D  rudder      Shift  zoom      Click a contact to aim and fire',
        'Shift  zoom      Shells hit nearby ships too. Use missiles against fighters.',
        'W/S  throttle     A/D  bank     ↑/↓  pitch     Q/E  yaw     Shift  boost     B  brake     C  pursue     M  mouse     V  view'][S.seat];
      label(g, tip, 640, 673, jet ? 17 : 19, teal, 'center');
    }
    const threat = S.rounds.find(r=>r.foe && r.guided && !r.spoof);
    const salvo = S.rounds.find(r=>r.foe && r.big && r.first && r.end.distanceTo(B.aim(S.ship))<6.5);
    if (threat || salvo || S.cover > 0 || S.t < S.until) {
      const eta = r => Math.max(0,r.time-r.age).toFixed(1)+' s';
      const text = threat ? 'MISSILE    '+eta(threat)+'    /    ' + (S.shield <= 0 ? (touch ? 'TAP DECOYS' : 'PRESS F') : 'BRACE') :
        salvo ? 'SALVO    '+eta(salvo)+'    /    '+(S.seat ? 'SWITCH TO SHIP' : touch ? 'MOVE' : 'MOVE  W / S') :
        S.cover > 0 ? 'DECOYS AWAY' : S.message;
      rect(g, 390, 79, 500, 39, threat || salvo ? '#ab3429' : ink);
      label(g, text, 640, 99, 20, threat || salvo ? paper : gold, 'center');
    }
  }
  function draw(S, g) {
    g.save(); S.controls = [];
    if (S.over) {
      RiverFinale.draw(S,g);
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
  return { touch, drag, update, draw };
})();
