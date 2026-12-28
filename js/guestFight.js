/* Dead Air. A street fight on the far side of the sound barrier.
   World coordinates for Combat, stage-local coordinates for the rig and radar. */
'use strict';
const GuestFight = (() => {
  const X = 22000, Y = -40, limit = 16, radius = 2.3;
  const amber = '#ffb331', mint = '#57ffdf', pink = '#ff4887';
  const distance = (a, p = Game.P) => Math.hypot(p.x - X - a.x, p.z - a.z);
  const nodes = () => [[-12, -9, 'A', 'Lasers'], [12, -9, 'B', 'Bass'], [0, 12, 'C', 'Echo']]
    .map(([x, z, label, name]) => ({ x, z, label, name, state: 'idle' }));
  const guest = id => P => {
    P.actor = GuestModels.make(id);
    P.body = P.actor.children[0]; // Water ice swaps the outfit material.
    return [P.actor];
  };
  const boss = {
    boss: 1, fix: 1, cash: 0, h: 1.85, r: .48, scale: 1.62,
    guard(e, d) { return F.damage(e, d); },
    drop() { clearDanger(); Game.inv = 2; },
    ai(e, dt, pl) { F.attack(e, dt, pl); }
  };
  EN.guestLeor = { ...boss, name: 'LEOR', sub: '01   /   The voice in the woods', mk: guest('leor'),
    hp: 900, spd: 2.05, dmg: 10, pat: ['charge', 'volley', 'charge', 'tele'] };
  EN.guestHeadliner = { ...boss, name: 'C JIN  /  CJ', sub: '02   /   The headliner', mk: guest('cj'),
    hp: 1500, spd: 2.1, dmg: 12, ranged: 1, want: 5, pat: ['volley', 'charge', 'tele', 'volley', 'charge'] };
  EN.guestEcho = {
    name: 'Echo', fix: 1, cash: 0, h: 1.85, r: .55, hp: 100, spd: 0, dmg: 0,
    mk: guest('cj'),
    ai(e) {
      // A projection stays plugged into its channel, even after a melee hit.
      e.cd = 10;
      e.m.position.set(X + e.pad.x, Y + .1, e.pad.z);
      e.v.set(0, 0, 0);
      e.push = null;
      GuestModels.pose(e.P.actor, F.time, F.gentle ? 0 : .64, e.flash > 0 ? 1 : 0);
    },
    drop(e) { F.charge(e.pad); }
  };

  function clearDanger() {
    if (F.wave) { disposeTree(F.wave.m); F.wave = null; }
    Haz.clear();
    for (const f of Combat.foe) f.m.removeFromParent();
    Combat.foe = [];
  }

  function inputReset() {
    Game.act = null;
    UI.prompt(null);
    Inp.flush();
    Inp.k.clear();
    Inp.down = Inp.rdown = false;
    Game.dash = Game.slow = Game.sh = Game.hurtT = 0;
    Game.P.kx = Game.P.kz = 0;
    Game.cam = Game.blk = false;
  }

  const F = {
    on: false, hood: { n: 'Chamounix Woods', x: X, z: 0 },
    floor: () => Y,
    way() { return [this.entry.x, this.entry.z, this.entry.ry]; },
    solid(x, z, pad = 0) {
      return Math.max(Math.abs(x - X), Math.abs(z)) > limit + .34 - pad ? this.hood : null;
    },
    collide(p, r) {
      if (!this.solid(p.x, p.z, r)) return false;
      const bound = limit + .34 - r;
      p.x = clamp(p.x, X - bound, X + bound);
      p.z = clamp(p.z, -bound, bound);
      return true;
    },
    lights() {
      Dungeon.lc = 1;
      const b = Combat.boss, p = b && b.m.position;
      const [a, l] = W.pl;
      a.position.set(Game.P.x, Y + 4, Game.P.z);
      a.color.set('#bea6ff');
      a.intensity = 26;
      l.position.set(p ? p.x : X, Y + 3.6, p ? p.z + 1 : 0);
      l.color.set(this.shield ? amber : this.index ? '#ff8855' : pink);
      l.intensity = 36;
    },
    enter(entry, index, gentle) {
      if (this.on || Combat.on || Under() || Game.mode !== 'street') return;
      if (Dev.on) { Dev.setFly(0); if (DevUI.on) DevUI.close(); }
      clearTimeout(Game.gI);
      this.entry = entry;
      this.vitals = { hp: Game.save.hp, ice: Game.save.ice };
      this.gentle = gentle;
      this.on = true;
      this.quiet = Snd.quiet;
      this.rain = W.noRain;
      W.noRain = true;
      Snd.quiet = true;
      W.city.visible = false;
      if (W.ground) W.ground.visible = false;
      document.body.classList.add('guest-fight');
      const group = this.group = new T3.Group();
      group.position.set(X, Y, 0);
      W.group.add(group);
      this.pads = nodes();
      this.stage = GuestStage.build(group, this.pads);
      this.headliner = GuestModels.make('cj');
      this.headliner.position.set(1.2, 0, -13);
      group.add(this.headliner);
      this.ally = GuestModels.make('leor');
      this.ally.position.set(0, 0, -13);
      group.add(this.ally);
      this.start(index);
    },
    start(index) {
      clearDanger();
      this.index = index;
      this.pads = nodes();
      this.phase = 0;
      this.shield = '';
      this.lock = this.follow = this.scare = null;
      this.time = this.nextBeat = this.pattern = 0;
      this.next = 3.8;
      this.headliner.visible = false;
      this.ally.visible = !!index;
      this.ally.rotation.x = this.ally.position.y = 0;
      this.stage.update(0, index, this.pads, this.gentle);
      inputReset();
      Game.guide = null;
      Game.down = 0;
      Game.save.hp = Game.maxHp();
      Game.save.ice = Game.maxIce();
      Game.toStreet(X, 6, 0, { full: false });
      Game.P.pitch = -.09;
      Game.inv = 2.3;
      const B = { street: 1, gy: Y, x0: X - 15, x1: X + 15, z0: -15, z1: 15, spawn: () => V3(X, Y, -5) };
      Combat.start(W.group, B, [], { boss: index ? 'guestHeadliner' : 'guestLeor', onWin: () => this.win() });
      Combat.boss.cd = 2.8;
      this.tell();
      UI.weapons();
      UI.hud();
    },
    out() {
      if (!this.on) return;
      this.on = false;
      this.hideScare();
      clearDanger();
      if (Combat.on) Combat.end(true);
      disposeTree(this.group);
      this.group = this.stage = this.ally = this.headliner = this.lock = this.follow = null;
      $('boss').classList.remove('shielded');
      document.body.classList.remove('guest-fight');
      W.city.visible = true;
      if (W.ground) W.ground.visible = true;
      W.noRain = this.rain;
      Snd.quiet = this.quiet;
      Object.assign(Game.save, this.vitals);
      Game.down = Game.inv = 0;
      inputReset();
      UI.say();
      Game.toStreet(...this.way());
      // Dialogue freezes Game.move, so put the camera back with the player now.
      W.cam.position.set(Game.P.x, Game.P.y + 1.62, Game.P.z);
      W.cam.rotation.set(0, Game.P.yaw, 0, 'YXZ');
      UI.hud();
    },

    // Clamp the hit that crosses a threshold. The common hit path applies
    // the frozen-target multiplier *after* guards, even to a critical shot.
    damage(e, d) {
      if (this.shield || Game.down) {
        if (this.time >= (e.notice || 0)) {
          e.notice = this.time + 1.3;
          Game.pop(e.m, 3.3, 'SHIELDED', amber);
        }
        return 0;
      }
      const floor = (this.index ? [.75, .3] : [2 / 3, 1 / 3])[this.phase];
      if (!floor) return d;
      const max = (e.hp - e.max * floor) / (e.frz > 0 ? 1.5 : 1);
      if (d < max) return d;
      this.phase++;
      this.breakpoint(e);
      return Math.max(0, max);
    },
    breakpoint(e) {
      clearDanger();
      this.follow = null;
      e.stun = 1.6;
      this.next = 1.3;
      if (!this.index) {
        this.shield = 'scream';
        for (const n of this.pads) if (n.state !== 'spent') n.state = 'target';
        UI.say('Leor', this.phase === 1 ? 'It’s using my voice. Make it scream into a speaker!' : 'That one’s blown! Take it to another speaker!');
      } else if (this.phase === 1) {
        this.shield = 'mix';
        for (const n of this.pads) {
          n.state = 'target';
          const copy = Combat.spawn('guestEcho', false, V3(X + n.x, Y, n.z));
          copy.pad = n;
          copy.cd = 10;
        }
        UI.say('Leor', 'Each copy runs a channel. Kill a copy, then unplug its pad. Pick the worst one first.');
      } else {
        this.shield = 'rescue';
        this.ally.rotation.x = -.9;
        this.ally.position.y = .48;
        UI.say('Leor', 'He’s got my mic again! Come up front. We’ll cut him off together.');
      }
      this.tell();
      Snd.play('zap');
    },
    charge(n) {
      n.state = 'charged';
      if (!this.index) for (const other of this.pads) if (other.state === 'target') other.state = 'idle';
      Combat.burst(V3(X + n.x, Y + .2, n.z), mint, 38, 6);
      Snd.play('chime');
      this.tell();
    },
    // Start a lock as soon as the player steps onto any live pad. Leaving
    // after the lock is intentional. The scream still strikes that exact spot.
    bait() {
      if (this.lock) return;
      const n = this.pads.find(a => a.state === 'target' && distance(a) <= radius);
      if (!n) return;
      this.lock = Haz.add({ x: X + n.x, z: n.z, r: 3, col: '#ff264d', t0: Game.save.easy ? 2 : 1.48, tall: 1, d: 16,
        hit: () => { this.lock = null; this.charge(n); } });
      Snd.nz(.45, 430, { to: 1750, v: .18 });
      this.tell();
    },
    interact(add) {
      const e = Combat.boss;
      if (!Combat.on || !e || e.dead || Game.down) return;
      for (const n of this.pads) if (n.state === 'charged') {
        add(X + n.x, n.z, radius, (this.index ? 'Cut ' + n.name : 'Return the scream') + '  /  ' + n.label, () => {
          if (this.on && e === Combat.boss && !e.dead && n.state === 'charged' && distance(n) <= radius) this.fire(n, e);
        }, -5);
      }
      if (this.shield === 'rescue') add(X, -13, 3, 'Pull Leor free', () => {
        if (this.on && e === Combat.boss && this.shield === 'rescue' && distance(this.ally.position) < 3) this.fire(null, e);
      }, -5);
    },
    fire(n, e) {
      if (n) n.state = 'spent';
      else { this.ally.rotation.x = this.ally.position.y = 0; Game.addBoo(100); }
      if (!this.index || !n || this.pads.every(a => a.state === 'spent')) this.shield = '';
      this.follow = null;
      clearDanger();
      this.next = 1.8;
      if (!this.shield) this.surge();
      e.stun = this.shield ? 1.35 : 2.8;
      e.st = 'go';
      e.frz = 0;
      Game.heal(n ? 10 : 24, true);
      Game.inv = 1.15;
      const p = n || this.ally.position, q = e.m.position;
      const g = new GB();
      g.rod(V3(p.x, .3, p.z), V3(q.x - X, 1.6, q.z), .15, mint, { glow: 2 });
      Bits.add(g.mesh(MAT.vc, false), X, Y, 0, .32);
      Combat.burst(q.clone().setY(Y + 1.6), mint, 50, 7);
      Snd.play('crit');
      Game.pop(e.m, 3.2, n && this.index ? n.name.toUpperCase() + ' OFF' : 'FEEDBACK!', mint);
      if (!this.shield) UI.say('Leor', !n ? 'Now! Give him a Philly welcome. BOO!' : 'Heard that crack? Hit hard!');
      this.tell();
      Game.act = null;
      UI.prompt(null);
    },

    // When a shield breaks, pressure escapes across the floor. The break
    // in the wall is also drawn on the radar for players facing away.
    surge() {
      const g = new GB(), gap = Game.P.x < X ? 5 : -5;
      for (let i = -16; i <= 16; i++) {
        if (Math.abs(i - gap) < 3) continue;
        g.box(i, .04, 0, 1, .065, .82, pink, { glow: 1.4 });
        for (const s of [-.24, .24]) {
          const h = .14 + hash2(i, s * 4) * .42;
          g.box(i + s, h / 2 + .05, 0, .18, h, .16, '#ff635a', { glow: 1.5 });
        }
      }
      for (const s of [-1, 1]) g.box(gap + s * 2.5, .66, 0, .09, 1.32, .1, mint, { glow: 2 });
      const m = g.mesh(MAT.vc, false), dir = Game.P.z > 0 ? 1 : -1;
      m.position.z = -dir * 16;
      this.group.add(m);
      this.wave = { m, dir, gap, wait: 1 };
      Snd.nz(.8, 180, { to: 1450, v: .19 });
    },
    sweep(dt) {
      const w = this.wave;
      if ((w.wait -= dt) > 0) return;
      const p = Game.P, pos = w.m.position;
      pos.z += dt * w.dir * (Game.save.easy ? 7 : this.index ? 11 : 9);
      if (!w.hit && Math.abs(p.z - pos.z) < .62 && Math.abs(p.x - X - w.gap) > 2.5 && p.y < Y + .42) {
        w.hit = true;
        Game.hurt(12);
      }
      if (Math.abs(pos.z) > 16.6) {
        disposeTree(w.m);
        this.wave = null;
        this.tell();
      }
    },
    attack(e, dt, pl) {
      if (this.follow) {
        this.follow.t -= dt;
        if (this.follow.t <= 0) {
          this.drop(pl, 1.08, 2.65);
          this.follow = null;
        }
      }
      this.next -= dt;
      if (this.next > 0) return;
      const p = e.m.position, a = Math.atan2(pl.x - p.x, pl.z - p.z);
      const i = this.pattern++;
      if (!this.index) {
        this.next = this.shield ? 5 : 4.5 - this.phase * .42;
        if (i % 2) {
          // A staggered row of spotlights spreads out from the player's feet.
          for (let j = -2; j <= 2; j++) {
            const x = clamp(pl.x + 4 * j, X - 16, X + 16);
            if (Math.abs(x - pl.x - 4 * j) > 1) continue;
            this.drop({ x, z: pl.z }, 1.18 + Math.abs(j) * .17, 1.75);
          }
        } else {
          this.line(pl, a, 1.3);
          if (this.phase) this.line(pl, a + Math.PI / 2, 1.74);
        }
      } else if (!this.phase || this.shield === 'mix') {
        // Each live mixer channel contributes its own attack to CJ's rotation.
        const active = this.pads.filter(n => n.state !== 'spent');
        const n = active[i % active.length];
        this.next = 4.5 - active.length * .42;
        if (n.label === 'A') {
          for (const s of [-1, 0, 1]) this.line({ x: pl.x + 4 * s, z: pl.z }, 0, 1.35 + s * .22);
        } else if (n.label === 'B') {
          this.drop(pl, 1.6, 4.25);
          for (let j = 0; j < 6; j++) {
            const r = a + j * TAU / 6;
            this.drop({ x: pl.x + 6.7 * Math.cos(r), z: pl.z + 6.7 * Math.sin(r) }, 2, 1.65);
          }
        } else {
          this.drop(pl, 1.22, 2.65);
          this.follow = { t: 1.3 };
        }
      } else {
        // Unplugged. He comes down into the crowd and fires a moving fan.
        const last = this.phase === 2;
        this.next = last ? 2.65 : 3.45;
        const origin = p.clone().setY(Y + 1.27);
        for (let j = -3; j <= 3; j++) {
          const r = a + .23 * j;
          const end = origin.clone().add(V3(Math.sin(r), 0, Math.cos(r)));
          Combat.shoot(e, origin, end, orbGeo, last ? 8.5 : 7, 'sound');
        }
        Snd.play('zap');
        if (last && i % 2 === 0) this.drop(pl, 1.35, 2.4);
      }
    },
    drop(p, t, r) {
      Haz.add({ x: p.x, z: p.z, r, t0: t * (Game.save.easy ? 1.25 : 1), d: 11, col: pink,
        hit: h => { Combat.burst(V3(h.x, Y + .1, h.z), pink, 10, 4); Snd.tone(108, .24, { to: 32, v: .16 }); } });
    },
    line(p, a, t) {
      Haz.add({ x: p.x, z: p.z, a, l: 46, w: 2.1, t0: t * (Game.save.easy ? 1.25 : 1), d: 12, tall: 1,
        hold: .18, col: '#ff3253', hit: () => Snd.play('zap') });
    },
    // A camera-local apparition during the protected opening. No camera cuts,
    // input lock, real-time timers, or shortened reaction windows in gentle mode.
    jump() {
      if (this.gentle) return;
      this.scare = GuestModels.make(this.index ? 'cj' : 'leor');
      W.cam.add(this.scare);
      Snd.nz(.32, 3300, { to: 180, v: .24 });
      Snd.tone(this.index ? 97 : 141, .4, { type: 'sawtooth', to: 30, v: .12 });
    },
    hideScare() {
      if (this.scare) disposeTree(this.scare);
      this.scare = null;
    },
    update(dt) {
      const e = Combat.boss;
      if (!Combat.on || !e || Game.down) return;
      const prev = this.time;
      this.time += dt;
      const t = this.time;
      if (prev < .58 && t >= .58 && !e.dead) this.jump();
      if (this.scare) {
        this.scare.position.set(0, -1.61, -.54 - .24 * (t - .58));
        GuestModels.pose(this.scare, t, 1);
        if (t > 1.02 || e.dead) this.hideScare();
      }
      if (e.dead) return;
      if (this.wave) this.sweep(dt);
      if (this.shield === 'scream') this.bait();
      this.stage.update(t, this.index, this.pads, this.gentle);
      if (this.ally.visible) GuestModels.pose(this.ally, t);
      GuestModels.pose(e.P.actor, t, this.gentle ? 0 : this.shield ? .78 : e.st === 'wind' ? .49 : 0, e.flash > 0 ? 1 : 0);
      UI.bossHp(e.hp / e.max);
      this.beat(t);
    },
    beat(t) {
      if (!Snd.ctx || this.scare || t < this.nextBeat) return;
      const i = Math.floor(t * 8);
      this.nextBeat = (i + 1) / 8;
      const k = i % 16, bus = Snd.mus;
      if (this.index ? [0, 3, 10, 12].includes(k) : k % 4 === 0) {
        Snd.tone(158, .19, { to: 38, v: .49, bus });
        Snd.tone(this.index ? 49 : 55, .32, { type: 'triangle', to: 37, v: .32, bus });
      }
      if (k % 8 === 4) Snd.nz(.13, 1460, { v: .26, bus });
      if (k % 2 || this.index && k >= 12) Snd.nz(.066, 6800, { v: .12, bus });
    },
    tell() {
      const use = Inp.touch ? 'Use' : 'E', ready = this.pads.filter(n => n.state === 'charged');
      const spent = this.pads.filter(n => n.state === 'spent').length;
      let heading, text;
      if (this.shield === 'scream') {
        heading = 'Voice shield  /  ' + spent + ' of 2 broken';
        text = this.lock ? 'Scream locked! Dodge out of the circle.' : ready.length ?
          'Return to ' + ready[0].label + ' and press ' + use + ' to blast Leor.' :
          'Step on an amber pad. Dodge away when the red circle appears.';
      } else if (this.shield === 'mix') {
        heading = 'Channels cut  /  ' + spent + ' of 3';
        text = ready.length ? 'Press ' + use + ' on ' + ready.map(n => n.label).join(' or ') + ' to silence its attack.' :
          'Hit a copy on an amber pad. Pick a channel to silence first.';
      } else if (this.shield === 'rescue') {
        heading = 'Leor needs you';
        text = 'Reach the stage at the star. Press ' + use + ' by Leor to pull her free.';
      } else if (!this.index) {
        heading = this.phase ? 'Speakers blown  /  ' + spent + ' of 2' : 'Break the spell';
        text = this.phase === 2 ? 'Finish the fight. Free Leor.' : 'Attack Leor. Dodge the red marks and block her rush.';
      } else {
        heading = ['Take back the floor', 'Off the air', 'Last stand'][this.phase];
        text = ['Fight CJ. Watch for the second drop.', 'His shield is down. Shoot through the fan or dodge it.', 'Use BOO and finish CJ.'][this.phase];
      }
      if (this.wave) text = 'Jump the sound wave or run through the gap on your radar.';
      UI.goal('<b>' + heading + '</b><br>' + text);
      $('boss').classList.toggle('shielded', !!this.shield);
    },
    radar(g) {
      const P = Game.P, c = Math.cos(P.yaw), s = Math.sin(P.yaw);
      g.clearRect(0, 0, 380, 380);
      g.save();
      g.translate(190, 190);
      function dot(x, z, r, color, label) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x, z, r, 0, TAU);
        g.fill();
        if (label) {
          g.fillStyle = '#10091b';
          g.font = 'bold 23px Arial';
          g.textAlign = 'center';
          g.fillText(label, x, z + 8);
        }
      }
      const mark = (x, z, ...args) => dot(7.4 * (x * c - z * s), 7.4 * (x * s + z * c), ...args);
      dot(0, 0, 184, '#080412de');
      g.save();
      g.rotate(P.yaw);
      g.strokeStyle = '#776095';
      g.lineWidth = 4;
      g.strokeRect(-119, -119, 238, 238);
      g.fillStyle = '#cb7fed';
      g.fillRect(-39, -130, 78, 8);
      if (this.wave) {
        const z = this.wave.m.position.z * 7.4, gap = this.wave.gap * 7.4;
        g.fillStyle = '#ff6384';
        g.fillRect(-119, z - 4, 100 + gap, 8);
        g.fillRect(gap + 19, z - 4, 100 - gap, 8);
      }
      g.restore();
      for (const n of this.pads) mark(n.x, n.z, 17, { idle: '#b2a6ef', target: amber, charged: mint, spent: '#58486c' }[n.state], n.label);
      if (this.shield === 'rescue') mark(0, -13, 18, mint, '★');
      for (const e of Combat.list) if (e.boss && !e.dead) mark(e.m.position.x - X, e.m.position.z, 12, '#ff315b');
      const x = P.x - X, z = P.z;
      g.translate(7.4 * (x * c - z * s), 7.4 * (x * s + z * c));
      g.beginPath();
      g.moveTo(0, -16); g.lineTo(12, 12); g.lineTo(0, 7); g.lineTo(-12, 12); g.closePath();
      g.strokeStyle = '#080412'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fff'; g.fill();
      g.restore();
    }
  };
  return F;
})();
