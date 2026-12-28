/* An optional game at Chamounix. No changes to the passport, the venue ladder
   or Charlie's quest. Only a completed set can earn stars. */
'use strict';
{
  const name = 'Chamounix Woods', id = 'deadair', pink = '#ff65ac', mint = '#79ffdf';
  const lanes = [0, 1, 2], laneX = i => 640 + (i - 1) * 214;
  const padScale = () => clamp(1.38 / W.cam.aspect, 1, 1.76);
  const sets = [
    { n: 'LEOR', tag: 'OPENING SET', hp: 4, c: pink },
    { n: 'CJ', tag: 'FINAL SET   /   CALIFORNIA', hp: 6, c: '#ff9959' }
  ];

  // Short sounds on the game's buses. No timers live outside Mini.update.
  function beat(S, dt) {
    S.clock += dt;
    const i = Math.floor(S.clock * 8);
    if (i === S.beat || !Snd.ctx) return;
    S.beat = i;
    if (['dark', 'scare', 'hurt', 'won', 'lost'].includes(S.phase)) return;
    const bus = Snd.mus, k = i % 16;
    if (S.boss ? [0, 3, 10, 12].includes(k) : k % 4 === 0) {
      Snd.tone(158, .19, { to: 38, v: .65, bus });
      Snd.tone(S.boss ? 49 : 55, .32, { type: 'triangle', to: 37, v: .42, bus });
    }
    if (k % 8 === 4) Snd.nz(.13, 1460, { v: .34, bus });
    if (k % 2 || S.boss && k >= 12) Snd.nz(.066, 6800, { v: .16, bus });
  }

  function phase(S, next, duration) {
    S.phase = next;
    S.duration = S.left = duration;
    if (next === 'counter') Snd.tone(350, .21, { to: 1020, v: .12 });
    if (next === 'scare' && !S.gentle) {
      Snd.nz(.37, 3600, { to: 210, v: .34 });
      Snd.tone(S.boss ? 98 : 146, .47, { type: 'sawtooth', to: 31, v: .15 });
    }
  }

  // Mark the occupied lane first. Leor starts with one threat, then two.
  // CJ can repeat the drop, targeting the new lane before exposing his mic.
  function telegraph(S, echo = false) {
    S.target = S.lane;
    S.danger = [S.target];
    if (S.boss || S.hp <= 2) {
      const other = lanes.filter(i => i !== S.target);
      S.danger.push(pick(other));
    }
    S.double = !!S.boss && S.hp <= 4 && !echo;
    S.echo = echo;
    const seconds = echo ? 1.02 : S.boss ? 1.23 : S.hp <= 2 ? 1.38 : 1.64;
    phase(S, 'dodge', seconds * (Game.save.easy ? 1.4 : 1));
    Snd.nz(.28, 450, { to: 2100, v: .26 });
  }

  function move(S, I) {
    let lane = S.lane;
    if (I.tap('a') || I.tap('arrowleft')) lane--;
    if (I.tap('d') || I.tap('arrowright')) lane++;
    const k = padScale();
    for (const i of lanes) {
      const x = 640 + (i - 1) * 214 * k;
      if (I.tap(String(i + 1)) || I.hit && inR(I, x - 107 * k, 360 + 215 * k, 214 * k, 132 * k)) lane = i;
    }
    lane = clamp(lane, 0, 2);
    if (lane !== S.lane) {
      S.lane = lane;
      Snd.tone(170 + lane * 45, .085, { type: 'triangle', v: .15 });
    }
  }

  function advance(S) {
    switch (S.phase) {
      case 'intro':
        if (S.boss) telegraph(S);
        else phase(S, 'dark', .57);
        break;
      case 'dark': phase(S, 'scare', .48); break;
      case 'scare': phase(S, 'ready', .87); break;
      case 'ready': case 'miss': telegraph(S); break;
      case 'dodge':
        if (S.danger.includes(S.lane)) {
          S.life--;
          Snd.play('hurt');
          phase(S, 'hurt', .79);
        } else if (S.double) {
          Snd.nz(.15, 820, { to: 130, v: .24 });
          phase(S, 'echo', .32);
        } else phase(S, 'counter', (S.boss ? .96 : 1.22) * (Game.save.easy ? 1.4 : 1));
        break;
      case 'echo': telegraph(S, true); break;
      case 'counter': phase(S, 'miss', .63); break;
      case 'hurt':
        if (S.life) telegraph(S);
        else { phase(S, 'lost', 1.25); S.over = S.left; }
        break;
      case 'pulse':
        // CJ cuts into the return signal just before his first double drop.
        if (S.boss && S.hp === 4) phase(S, 'scare', .46);
        else if (S.hp) telegraph(S);
        else if (!S.boss) {
          S.boss = 1;
          S.hp = sets[1].hp;
          S.lane = S.target = 1;
          phase(S, 'intro', 4.6);
        } else {
          S.score = S.life;
          phase(S, 'won', 1.6);
          S.over = S.left;
        }
        break;
    }
  }

  function strip(g, x, y, n, max, c) {
    const w = 278 / max;
    for (let i = 0; i < max; i++) rr(g, x + i * w, y, w - 4, 10, 3, i < n ? c : '#453853');
  }

  function draw(S, g) {
    const b = sets[S.boss], p = S.phase, q = clamp(S.left / S.duration);
    const w = fitW(), h = fitH(), x0 = 640 - w / 2, y0 = 360 - h / 2;
    g.save();
    const shade = g.createRadialGradient(640, 345, 110, 640, 345, 775);
    shade.addColorStop(0, '#03021300');
    shade.addColorStop(1, p === 'hurt' ? '#b41136ec' : '#080419ed');
    g.fillStyle = shade;
    g.fillRect(x0, y0, w, h);
    if (p === 'dark' || p === 'scare' && !S.gentle) {
      if (p === 'dark') { g.fillStyle = '#04020c'; g.fillRect(x0, y0, w, h); }
      else {
        for (let i = 0; i < 42; i++) {
          g.fillStyle = i % 2 ? '#16021870' : '#ffa6c42d';
          g.fillRect(x0, y0 + h * hash2(i, S.clock * 18), w, i % 5 + 1);
        }
      }
      g.restore();
      return;
    }
    rr(g, 32, 28, 320, 81, 12, '#0b081bee');
    rr(g, 928, 28, 320, 81, 12, '#0b081bee');
    tx(g, 'YOUR SIGNAL', 54, 57, 23, mint, 'left', 900);
    tx(g, b.n, 948, 57, 26, b.c, 'left', 900);
    tx(g, S.boss ? 'FINAL SET' : 'SET  01', 1220, 57, 18, '#faf4ff', 'right');
    strip(g, 54, 80, S.life, 5, mint);
    strip(g, 950, 80, S.hp, b.hp, b.c);

    const k = p === 'intro' ? 1 : padScale();
    g.translate(640, 360);
    g.scale(k, k);
    g.translate(-640, -360);
    const heading = (s, c, y = 517) => tx(g, s, 640, y, 44, c, 'center', 900, 1);
    if (p === 'intro') {
      heading(b.n + '   /   ' + b.tag, b.c);
      rr(g, 148, 563, 984, 103, 16, '#090619ed');
      const line = !S.boss ? '“You hear that? The crowd stopped breathing.”' :
        q > .5 ? '“Flew in from Cali to put Philly on to SoundCloud rap.”' : '“No immigrants on my floor. Get ’em out.”';
      tx(g, line, 640, 598, 30, '#fff', 'center');
      tx(g, S.boss ? q > .5 ? 'CJ TAKES THE MIC' : 'LEOR   /   “Cut his mic. Everybody stays.”' : 'CHAMOUNIX WOODS    /    02:17 AM', 640, 638, 21, b.c, 'center');
    } else if (p === 'dodge') {
      const unsafe = S.danger.includes(S.lane);
      heading((unsafe ? 'MOVE OFF RED' : 'HOLD HERE') + (S.double ? '   1/2' : S.echo ? '   2/2' : ''), unsafe ? '#ff8298' : mint);
      rr(g, 320, 561, 640, 10, 4, '#281936');
      rr(g, 320, 561, 640 * q, 10, 4, unsafe ? '#ff496c' : mint);
      for (const i of lanes) {
        const x = laneX(i), mine = i === S.lane, bad = S.danger.includes(i), c = bad ? '#ff5472' : mint;
        rr(g, x - 101, 589, 202, 98, 12, mine ? '#fff' : c);
        rr(g, x - 101 + (mine ? 6 : 2), 589 + (mine ? 6 : 2), mine ? 190 : 198, mine ? 86 : 94, 9, bad ? '#440d24' : '#0b3134');
        tx(g, bad ? '×  DANGER' : '✓  SAFE', x, 622, 26, c, 'center', 900);
        tx(g, mine ? 'YOU' : ['1   LEFT', '2   MID', '3   RIGHT'][i], x, 659, 21, '#fff', 'center', 800);
      }
    } else if (p === 'counter') {
      heading('SEND IT BACK', mint);
      rr(g, 414, 579, 452, 84, 16, mint);
      tx(g, 'SPACE   /   TAP TO BLAST', 640, 617, 29, '#091127', 'center', 900);
      rr(g, 427, 644, 426 * q, 6, 3, '#0e655e');
    } else if (p === 'ready' || p === 'scare') {
      heading(S.boss ? 'WATCH FOR DOUBLE DROPS' : 'GET READY TO DODGE', b.c);
    } else {
      const line = { echo: 'ECHO INCOMING', pulse: 'FEEDBACK  −1', miss: 'TOO LATE', hurt: 'SIGNAL  −1', won: 'MIC CUT.  EVERYBODY STAYS.', lost: 'SIGNAL LOST' };
      heading(line[p], p === 'hurt' || p === 'lost' ? '#ff6280' : mint);
    }
    g.restore();
  }

  MGS[id] = {
    title: 'Dead Air', three: 1, nohud: 1, cursor: 'pointer', noStamp: true,
    how: [
      'Move off red before the bar runs out. Use <kbd>A</kbd> / <kbd>D</kbd>, arrows, <kbd>1</kbd>–<kbd>3</kbd> or tap a lane.',
      'When you see <b>Send it back</b>, press <kbd>Space</kbd> or tap anywhere to blast the performer. Dodge both hits on a double drop.',
      'You have five signal bars for both sets. This horror game includes sudden close-ups and sounds.'
    ],
    star: [1, 3, 5], goal: n => n === 1 ? 'Win both sets' : n === 3 ? 'Keep 3 bars' : 'Take no hits',
    fmt: n => n ? 'Both sets cleared with ' + n + '/5 signal' : 'Signal lost',
    setup(el) {
      if (this.gentle === undefined) this.gentle = matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.innerHTML = '<label><input type="checkbox"> Reduce jumpscares and sudden sounds</label>';
      const box = el.querySelector('input');
      box.checked = this.gentle;
      box.onchange = () => { this.gentle = box.checked; };
    },
    init(S) {
      Object.assign(S, { boss: 0, life: 5, hp: sets[0].hp, lane: 1, target: 1, eye: 0, clock: 0, ug: W.ug, gentle: this.gentle });
      W.ug = 1;
      Snd.quiet = true;
      phase(S, 'intro', .85);
      GuestStage.build(S);
      GuestStage.show(S, 0);
    },
    still(S, dt) { beat(S, dt); GuestStage.show(S, dt); },
    update(S, dt, I) {
      beat(S, dt);
      S.left -= dt;
      if (S.phase === 'dodge') move(S, I);
      if (S.phase === 'counter' && (I.tap(' ') || I.hit)) {
        S.hp--;
        Snd.play('hit');
        phase(S, 'pulse', .59);
      } else if (S.left <= 0) advance(S);
      GuestStage.show(S, dt);
    },
    end(S) { W.ug = S.ug; },
    draw,
    results(S) {
      const line = S.score ? 'Leor hands you a bent glow stick. “That was the last bus, wasn’t it?”' :
        S.boss ? 'CJ kept the mic. Watch the second drop before you fire.' : 'Leor caught you. Get to a safe lane before the bar empties.';
      return '<p>' + line + '</p>';
    }
  };

  const venue = {
    n: name, ll: [39.99853028, -75.20102093], ry: -2.3665, w: 12, d: 10, vis: 330,
    keep: [[0, 0, 7, 6]], trees: [[0, 0, 8]], cols: [[0, -3.5, 4.5, 1.3], [0, 1.3, .24, .24]],
    draw(g, G, P) {
      this.place = P;
      GuestStage.rig(G, P.lift(0, -3.5), -3.5);
      this.dancers = GuestStage.crowd(G, P.lift, false);
      this.leor = GuestModels.make('leor');
      this.leor.position.set(0, P.lift(0, 1.3), 1.3);
      G.add(this.leor);
      this.at = L2W(P, 0, 1.3);
      this.entry = L2W(P, 0, 3.2);
    }
  };
  SETDEF.push(venue);
  const update = updatePlaces;
  updatePlaces = function (dt, p) {
    update(dt, p);
    const v = venue, q = v.at;
    if (!q) return;
    const distance = Math.hypot(q.x - p.x, q.z - p.z);
    if (distance > 70) return;
    GuestStage.dance(v.dancers, U.time.value);
    GuestModels.pose(v.leor, U.time.value);
    const kick = Math.floor(U.time.value * 2);
    if (distance < 26 && v.kick !== kick && !Snd.quiet) {
      v.kick = kick;
      Snd.tone(112, .24, { to: 43, v: .44 * (1 - distance / 26), bus: Snd.mus });
    }
    const yaw = Math.atan2(p.x - q.x, p.z - q.z) - v.ry;
    v.leor.rotation.y += angDiff(v.leor.rotation.y, yaw) * Math.min(1, 5 * dt);
  };
  function start() {
    Mini.run(id, 'West Fairmount Park  /  ' + name, stars => {
      Game.afterMini();
      Inp.lock();
      if (stars) { Six.goal('mini'); Game.store(); }
    });
  }
  function meet() {
    Talk.run('Leor', ['My eyeliner’s running uphill. That’s new. Take this mic. If I start screaming through the speakers, aim it at me. Promise?'], null,
      [['Step onto the floor', start], ['Stay outside']]);
  }
  INTER.push((add, a, mode) => {
    if (mode !== 'street' || Under() || Home.in || Inn.deck || Miss.on || Jobs.j || Heat.n || Combat.on || Game.veh || !venue.at) return;
    add(venue.at.x, venue.at.z, 3, 'Meet Leor', meet, -.8);
  });

  const pins = cityPins, cat = MapV.cat, places = DevUI.places;
  cityPins = function (all) {
    const a = pins(all), q = venue.entry;
    if (!q) return a;
    return a.concat({ k: id, name, d: 'West Fairmount Park. Follow the lights to the rave and meet Leor.', x: q.x, z: q.z, b: 'G', big: 1, bg: Game.save.best[id] ? '#2fbf71' : '#b72672', fg: '#fff' });
  };
  MapV.cat = (t, o) => o && o.k === id ? 'game' : cat(t, o);
  DevUI.places = function () {
    const a = places.call(this), q = venue.entry;
    if (q && !a.some(p => p.n === name)) a.push({ c: 'Games and food', n: name, s: 'West Fairmount Park', x: q.x, z: q.z, a: venue.ry, f: 'chamounix woods west fairmount park leor' });
    return a;
  };
}
