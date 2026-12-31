/* Local disasters. The warning, map, damage and 3D scene use the same moving centre.
   The event clock only runs on the street. Only preferences and completed runs persist. */
'use strict';
SAVE0_EXTRA.disasters = { rate: 'occasional', survived: {} };

const Disasters = (() => {
  const types = {
    tornado: { name: 'Tornado', seconds: 22, rain: true, color: '#bdacff', hint: 'Move sideways out of the funnel’s path.' },
    volcano: { name: 'Volcano', seconds: 25, color: '#ff9061', hint: 'Outrun the lava and dodge the orange rings.' },
    tsunami: { name: 'Tsunami', seconds: 20, color: '#53dce9', hint: 'Climb above the wave or escape past either end.' },
    earthquake: { name: 'Earthquake', seconds: 18, color: '#ffca61', hint: 'Jump over three shockwaves or outrun them.' },
    hurricane: { name: 'Hurricane', seconds: 26, rain: true, color: '#72b6ff', hint: 'Follow the calm eye or escape the outer wall.' },
    hailstorm: { name: 'Hailstorm', seconds: 20, rain: true, color: '#b0efff', hint: 'Get under a bridge, into a car or out of the storm.' }
  };
  const keys = Object.keys(types);
  let event = null, wait, last, ended;
  function state() {
    const s = Game.save.disasters ||= { rate: SAVE0_EXTRA.disasters.rate };
    s.survived ||= {};
    return s;
  }
  function schedule(rate) {
    wait = rate === 'off' ? Infinity : rate === 'frequent' ? rnd(60, 120) : rnd(480, 840);
  }
  function rate(value) { state().rate = value; schedule(value); Game.store(); }
  function blocked(auto = false) {
    if (Dev.fly) return 'Turn off fly mode to start a disaster.';
    if (!outside() || Home.in || Inn.deck) return 'Return to the street to start a disaster.';
    if (Game.down || Sand.dead || Game.save.hp <= 0) return 'Wait until you’re back on your feet.';
    if (Combat.on || Final.on) return 'Finish the fight before starting a disaster.';
    if (Steal.w) return 'Finish or cancel the vehicle theft first.';
    if (Fishing.on) return 'Reel in your line before starting a disaster.';
    // First stop is active from the first playable frame. Let players opt in
    // without skipping the lesson or letting a random event interrupt it.
    if (Miss.on && (auto || !Miss.on.learn)) return 'Finish ' + (Miss.on.n || 'your mission') + ' before starting a disaster.';
    if (Jobs.j) return 'Finish your delivery before starting a disaster.';
    return '';
  }
  // A natural surge comes from nearby water. A player-called wave always comes from ahead.
  function shore(p) {
    for (const r of [36, 64, 95]) for (let i = 0; i < 16; i++) {
      const a = p.yaw + i * TAU / 16;
      if (isWater(p.x - r * Math.sin(a), p.z - r * Math.cos(a))) return a;
    }
  }
  function automatic() {
    const a = shore(Game.P);
    const options = keys.filter(id => id !== last && (id !== 'tsunami' || a !== undefined));
    const id = pick(options);
    start(id, true, id === 'tsunami' ? a : undefined);
  }
  // Look down the nearest open sightline when the player is facing a building.
  function sightline(p, distance) {
    for (const offset of [0, .22, -.22, .45, -.45, .72, -.72, 1, -1]) {
      const a = p.yaw + offset;
      if (!solidBetween(p.x, p.z, p.x - Math.sin(a) * distance, p.z - Math.cos(a) * distance)) return a;
    }
    return p.yaw;
  }
  function point(e, across, along) {
    return { x: e.ox + e.c * across + e.s * along, z: e.oz - e.s * across + e.c * along };
  }
  function position(e) {
    const t = Math.max(0, e.t), u = t / e.def.seconds;
    let across = 0, along = 0;
    switch (e.id) {
      case 'tornado': along = lerp(-49, 49, u); across = 6 * Math.sin(u * TAU); break;
      case 'hurricane': along = lerp(-37, 37, u); break;
      case 'tsunami': along = lerp(-64, 96, u); break;
      case 'earthquake': along = -14; e.radius = t % 6 * 11; break;
      case 'volcano': along = -27; e.radius = lerp(9, 37, smooth(0, 21, t)); break;
    }
    Object.assign(e, point(e, across, along));
    e.y = e.id === 'tsunami' ? e.base : terr(e.x, e.z);
  }
  // at: another player's storm, [x, z, time]. It is the same one, at the same place and moment.
  function start(id, auto = false, angle = Game.P.yaw, at) {
    if (!keys.includes(id) || event || blocked(auto) || UI.fading) return false;
    const p = at ? { x: at[0], z: at[1] } : Game.P, lead = auto ? 10 : 6;
    if (!at && (id === 'volcano' || id === 'tornado')) angle = sightline(p, id === 'volcano' ? 27 : 43);
    const e = { id, def: types[id], lead, t: at ? at[2] : -lead, guest: !!at, ox: p.x, oz: p.z, base: terr(p.x, p.z),
      angle, s: Math.sin(angle), c: Math.cos(angle), rocks: [], next: 0, hit: 0, pulse: 0, audio: 0, broken: at ? 99 : 0 }; // whoever's storm it is breaks the street furniture for everybody
    e.warning = { p: {}, cries: ['RUN!', 'LOOK OUT!', 'MOVE!', 'GET BACK!'] };
    position(e);
    e.scene = DisasterFX.build(e);
    event = e;
    if (Game.amb !== undefined) Game.amb = Math.max(Game.amb, lead + e.def.seconds + 5);
    W.squall = !!e.def.rain;
    Snd.play('alarm');
    DisasterUI.hud(e);
    if (!at && typeof RoomWorld !== 'undefined') RoomWorld.now();
    return true;
  }
  // From the room. Somebody who comes near while it is on joins in.
  function join([k, x, z, angle, t]) {
    const id = keys[k], p = Game.P;
    if (!event && ended !== x + z && t < types[id].seconds - 2 && Math.hypot(p.x - x, p.z - z) < 150 && start(id, false, angle, [x, z, t])) event.from = x + z;
  }
  function stop(won = false) {
    const e = event;
    if (!e) return;
    event = null; last = e.id; ended = e.from; // ended early: not again
    W.squall = false;
    for (const p of Peds.a) if (p.fear === e.warning) Panic.over(p);
    disposeTree(e.scene.root);
    DisasterUI.hud(null);
    const s = state();
    schedule(s.rate);
    if (!won) return;
    const n = s.survived[e.id] = (s.survived[e.id] || 0) + 1;
    if (n === 1) Game.earn(30, e.def.name + ' · first survival');
    UI.toast('All clear', e.def.name + ' survived · ' + keys.filter(k => s.survived[k]).length + ' of 6 events', 4);
    Game.store();
  }
  // Cross-section of the breaker in metres, including the sheet washing away behind it.
  function wave(z) {
    return (1.75 * smooth(-32, -15, z) + 6.25 * smooth(-12, 0, z)) * smooth(4, 0, z);
  }
  const covered = p => groundY(p.x, p.z, p.y + 45) > p.y + 2.1;
  // Return horizontal acceleration and a damage pulse. All motion goes through normal collision.
  function field(e, p, shelter = false) {
    const x = p.x - e.x, z = p.z - e.z, d = Math.hypot(x, z), len = d || 1;
    let wind = 0, pull = 0, damage = 0, lift = 0, status = 'Out of range';
    switch (e.id) {
      case 'tornado': {
        const f = smooth(23, 3, d);
        wind = 32 * f; pull = 44 * f;
        if (d < 10) { damage = 12; lift = 5; status = 'In funnel'; }
        else if (f) status = 'Strong pull';
        else if (d < 55) status = Math.round(d) + ' m away';
        break;
      }
      case 'hurricane': {
        const f = smooth(11, 20, d) * smooth(58, 37, d);
        wind = 39 * f; pull = -7 * f;
        if (d < 11) status = 'Calm eye';
        else if (f > .2) { damage = 4; status = 'High winds'; }
        break;
      }
      case 'tsunami': {
        const along = x * e.s + z * e.c, h = wave(along);
        if (Math.abs(x * e.c - z * e.s) >= 68) break;
        if (along >= 4) status = 'Incoming';
        if (h > 0) {
          if (p.y + .5 < e.base + h) {
            const push = 31 + 5 * h;
            return { ax: push * e.s, az: push * e.c, damage: h > 4 ? 14 : 6, lift: 2.5, status: 'In surge' };
          }
          status = 'High ground';
        }
        break;
      }
      case 'earthquake':
        if (d <= 66) status = 'Shock ' + (1 + Math.floor(e.t / 6)) + '/3';
        if (Math.abs(d - e.radius) < 1.65 && p.y - groundY(p.x, p.z, p.y) < .35) {
          damage = 13; lift = 2.7; pull = -54; status = 'Shockwave';
        }
        break;
      case 'volcano':
        if (d < 65) status = d < 37 ? 'Lava rising' : 'Bomb range';
        if (d < e.radius && p.y < terr(p.x, p.z) + 1.3) { damage = 9; status = 'In lava'; }
        break;
      case 'hailstorm':
        if (d < 46) {
          if (shelter || covered(p)) status = 'Sheltered';
          else { damage = 3; status = 'Exposed'; }
        }
        break;
    }
    return { ax: (-x * pull - z * wind) / len, az: (-z * pull + x * wind) / len, damage, lift, status };
  }
  function strike(e, damage, lift) {
    if (e.hit > 0 || !damage) return;
    const p = Game.P, v = Game.veh;
    e.hit = 1.1;
    if (!v && lift && p.vy <= 0) p.vy = lift * Math.sqrt(Phys.k);
    Game.hurt(damage * (v?.type === 'car' || v?.type === 'bus' ? .55 : 1), 1);
  }
  function player(e, dt) {
    const p = Game.P, v = Game.veh, f = field(e, p, v?.type === 'car' || v?.type === 'bus');
    if (e.id === 'tsunami' && f.damage && e.status !== f.status) {
      Snd.play('splash');
      FX8.emit(45, V3(p.x, p.y + 1, p.z), { c: '#afefff', sp: 4, s: .18, g: Phys.BASE, life: .9, up: 1 });
    }
    e.status = f.status;
    if (e.t < 0) return;
    if (!v) { p.kx += dt * f.ax; p.kz += dt * f.az; }
    else if (v.rd) { v.rd.vx += dt * .17 * f.ax; v.rd.vz += dt * .17 * f.az; }
    if (e.id === 'earthquake') {
      const r = Math.abs(e.radius - Math.hypot(p.x - e.x, p.z - e.z));
      if (r < 32) Game.shake(.13 + .32 * smooth(32, 0, r));
    }
    strike(e, f.damage, f.lift);
  }
  // Ice and volcanic bombs lock onto the ground when launched. Moving after the
  // ring appears avoids the strike. The ballistic arc uses the sandbox gravity.
  function projectiles(e) {
    const ice = e.id === 'hailstorm', p = Game.P;
    if ((!ice && e.id !== 'volcano') || e.t < 0) return;
    if (e.t >= e.next) {
      e.next = e.t + (ice ? 2 : 2.6);
      const x = p.x + rnd(-1.4, 1.4), z = p.z + rnd(-1.4, 1.4);
      const y = groundY(x, z, p.y), g = Phys.g, duration = (ice ? 1.55 : 2.9) / Math.sqrt(Phys.k);
      if (Math.hypot(x - e.x, z - e.z) < (ice ? 46 : 65) && !covered({ x, z, y }) && e.t + duration < e.def.seconds) {
        const from = ice ? y + g * duration ** 2 / 2 : e.y + 17;
        e.rocks.push({ x, y, z, from, g, t: e.t, duration, radius: ice ? 2.4 : 3.6 });
      }
    }
    for (let i = e.rocks.length - 1; i >= 0; i--) {
      const b = e.rocks[i];
      if (e.t < b.t + b.duration) continue;
      e.rocks.splice(i, 1);
      FX8.emit(24, V3(b.x, b.y + .45, b.z), { c: ice ? '#ceefff' : '#ff7821', sp: 6, s: .25, g: Phys.BASE, life: .7 });
      Snd.play(ice ? 'hit' : 'boom');
      if (Math.hypot(p.x - b.x, p.z - b.z) < b.radius && Math.abs(p.y - b.y) < 2 && !covered(p) &&
          !(ice && ['car', 'bus'].includes(Game.veh?.type))) {
        // A direct impact bypasses the slower exposure timer. Game.hurt still
        // enforces the normal invulnerability window after any hit.
        e.hit = 0;
        strike(e, ice ? 10 : 17, 3);
      }
    }
  }
  function street(e) {
    // Use the normal footpath routing and run cycle, without blaming the player.
    Object.assign(e.warning.p, { x: e.x, z: e.z });
    if (e.t > -3) for (const p of Peds.a) {
      if (Panic.calm(p) && !p.stay && Math.hypot(p.x - e.x, p.z - e.z) < 35) Panic.scare(p, e.warning);
    }
    // Only ordinary street furniture and trees are eligible. Leave placed objects,
    // mission scenery, vehicles and buildings intact. Bound tile rebuilds per event.
    if (e.t < 0 || e.id === 'hailstorm') return;
    if (e.broken < 7) {
      const radius = e.id === 'tsunami' ? 72 : e.id === 'earthquake' ? e.radius + 2 : e.radius || (e.id === 'tornado' ? 11 : 48);
      for (const o of Wreck.near(e.x, e.z, radius)) {
        if (o.tag !== 'prop' || o.gone || o.sand) continue;
        const y = terr(o.x, o.z), f = field(e, {x: o.x, y, z: o.z});
        if (!f.damage) continue;
        Wreck.hurt(o, 500, V3(o.x, y + 1, o.z), V3(f.ax, 0, f.az).setLength(4));
        e.broken++;
        break;
      }
    }
    for (const b of Phys.a) {
      if (b.P || b.keep || b.w > 25 || Math.abs(b.x - e.x) > 100 || Math.abs(b.z - e.z) > 100) continue;
      const f = field(e, b);
      if (!f.damage) continue;
      Phys.wake(b); b.vx += f.ax * .16; b.vz += f.az * .16;
      b.vy = Math.max(b.vy, f.lift * Math.sqrt(Phys.k));
    }
  }
  function tick(dt) {
    if (event && blocked()) { stop(); return; }
    if (UI.open || UI.fading || !outside() || dt <= 0) return;
    if (!event) {
      if (Dev.on || Heat.n || Net.guest || blocked(true)) return;
      if (wait === undefined) schedule(state().rate);
      if ((wait -= dt) <= 0 && (typeof Live === 'undefined' || !Live.rules || Live.rules.may('disasters'))) automatic();
      return;
    }
    const e = event;
    e.t += dt; e.hit -= dt;
    if (e.t >= e.def.seconds) { stop(true); return; }
    position(e);
    projectiles(e);
    if (blocked()) { stop(); return; }
    player(e, dt);
    if (blocked()) { stop(); return; }
    if ((e.pulse -= dt) <= 0) { e.pulse += .25; street(e); }
    e.scene.update(dt);
    DisasterUI.hud(e);
  }
  const step = Game.step;
  Game.step = function (dt) { step.call(this, dt); tick(dt); };
  const resume = Game.resume;
  Game.resume = function () { stop(); resume.call(this); schedule(state().rate); };
  const toggle = Dev.toggle;
  Dev.toggle = function () { stop(); toggle.call(this); schedule(state().rate); };
  return { types, state, rate, blocked, start, join, stop, tick, field, position, wave, get current() { return event; } };
})();
