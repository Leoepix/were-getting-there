/* disasters-city.js: the original game's six natural disasters in the 1:1 city.
   The warning, map, damage and 3D scene use the same moving centre, and the sizes,
   times and forces are the original ones. Only what they stand on is new: heights
   come from Rebuild, cover from Rebuild.footing, water from GroundCover, loose
   cars from Traffic and Driver. Which events you have lived through and how often
   they come is saved in save.events. See docs/events.md. */
'use strict';
const CityDisasters = (() => {
  const types = {
    tornado: { name: 'Tornado', seconds: 22, rain: true, color: '#bdacff', hint: 'Move sideways out of the funnel’s path.' },
    volcano: { name: 'Volcano', seconds: 25, color: '#ff9061', hint: 'Outrun the lava and dodge the orange rings.' },
    tsunami: { name: 'Tsunami', seconds: 20, color: '#53dce9', hint: 'Climb above the wave or escape past either end.' },
    earthquake: { name: 'Earthquake', seconds: 18, color: '#ffca61', hint: 'Jump over three shockwaves or outrun them.' },
    hurricane: { name: 'Hurricane', seconds: 26, rain: true, color: '#72b6ff', hint: 'Follow the calm eye or escape the outer wall.' },
    hailstorm: { name: 'Hailstorm', seconds: 20, rain: true, color: '#b0efff', hint: 'Get under a bridge, into a car or out of the storm.' }
  };
  const keys = Object.keys(types), P = Game.P;
  let event = null, wait, last;
  // Heights on a 2 m grid, kept while one disaster lasts: its ground is drawn anew every frame.
  const cells = new Map();
  function corner(i, j) {
    const k = i * 65536 + j; let y = cells.get(k);
    if (y === undefined) { y = Rebuild.surface(i * 2, j * 2); if (!Number.isFinite(y)) y = event?.base ?? P.y; cells.set(k, y); }
    return y;
  }
  function height(x, z) {
    const u = x / 2, v = z / 2, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    return lerp(lerp(corner(i, j), corner(i + 1, j), a), lerp(corner(i, j + 1), corner(i + 1, j + 1), a), b);
  }
  const floor = p => Rebuild.ground(p.x, p.z, p.y + .1, 0)?.h ?? height(p.x, p.z);
  const covered = p => (Rebuild.footing(p.x, p.z, p.y + 45, 60)?.y ?? -1e3) > p.y + 2.1;
  const car = () => typeof Driver !== 'undefined' && Driver.on || null;
  function schedule(rate) { wait = rate === 'off' ? Infinity : rate === 'frequent' ? rnd(60, 120) : rnd(480, 840); }
  function rate(value) { Events.S().rate = value; schedule(value); Ride.store(); }
  function blocked(auto = false) {
    if (Rebuild.flight || Rebuild.loading) return 'Land first to start a disaster.';
    if (Hero.riding() || Hero.inside()) return 'Return to the street to start a disaster.';
    if (Hero.down) return 'Wait until you’re back on your feet.';
    if (event && !auto) return '';
    if (Events.fight) return 'Finish the fight before starting a disaster.';
    if (Events.mission) return 'Finish ' + Events.mission.n.toLowerCase() + ' before starting a disaster.';
    return '';
  }
  const water = (x, z) => GroundCover.at(x, z) === 'water';
  // A natural surge comes from nearby water. A player-called wave always comes from ahead.
  function shore(p) {
    for (const r of [36, 64, 95]) for (let i = 0; i < 16; i++) {
      const a = p.yaw + i * TAU / 16;
      if (water(p.x - r * Math.sin(a), p.z - r * Math.cos(a))) return a;
    }
  }
  function automatic() {
    const a = shore(P), id = pick(keys.filter(id => id !== last && (id !== 'tsunami' || a !== undefined)));
    start(id, true, id === 'tsunami' ? a : undefined);
  }
  // Look down the nearest open sightline when the player is facing a building.
  function sightline(p, distance) {
    let best = p.yaw, far = 0;
    for (const offset of [0, .22, -.22, .45, -.45, .72, -.72, 1, -1, 1.5, -1.5, 2.2, -2.2, 3.1]) {
      const a = p.yaw + offset, d = Guns.wall(V3(p.x, p.y + 2.6, p.z), V3(-Math.sin(a), 0, -Math.cos(a)), distance);
      if (d >= distance - .1) return a;
      if (d > far) { far = d; best = a; }
    }
    return best;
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
    e.y = e.id === 'tsunami' ? e.base : height(e.x, e.z);
  }
  function start(id, auto = false, angle = P.yaw) {
    if (!keys.includes(id) || event || blocked(auto) || UI.fading) return false;
    const p = P, lead = auto ? 10 : 6;
    cells.clear();
    if (id === 'volcano' || id === 'tornado') angle = sightline(p, id === 'volcano' ? 27 : 43);
    const e = { id, def: types[id], lead, t: -lead, ox: p.x, oz: p.z, base: floor(p), y: p.y,
      angle, s: Math.sin(angle), c: Math.cos(angle), rocks: [], next: 0, hit: 0, pulse: 0, audio: 0, flung: 0, sky: W.weather };
    event = e; position(e); e.scene = CityDisasterFX.build(e);
    if (e.def.rain) W.weather = 'rain';
    Snd.play('alarm'); CityDisasterUI.hud(e);
    return true;
  }
  function stop(won = false) {
    const e = event; if (!e) return;
    event = null; last = e.id;
    if (e.def.rain && W.weather === 'rain') W.weather = e.sky;
    disposeTree(e.scene.root); CityDisasterUI.hud(null);
    const s = Events.S(); schedule(s.rate);
    if (!won) return;
    const n = s.survived[e.id] = (s.survived[e.id] || 0) + 1;
    if (n === 1) { Ride.earn(30, '', true); Skills.award(30); }
    UI.toast('All clear', e.def.name + ' survived' + (n === 1 ? ' · +$30' : '') + ' · ' + keys.filter(k => s.survived[k]).length + ' of 6 events', 4);
    Ride.store();
  }
  // Cross-section of the breaker in metres, including the sheet washing away behind it.
  function wave(z) {
    return (1.75 * smooth(-32, -15, z) + 6.25 * smooth(-12, 0, z)) * smooth(4, 0, z);
  }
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
        if (Math.abs(d - e.radius) < 1.65 && p.y - floor(p) < .35) {
          damage = 13; lift = 2.7; pull = -54; status = 'Shockwave';
        }
        break;
      case 'volcano':
        if (d < 65) status = d < 37 ? 'Lava rising' : 'Bomb range';
        if (d < e.radius && p.y < height(p.x, p.z) + 1.3) { damage = 9; status = 'In lava'; }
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
    const v = car(); e.hit = 1.1;
    if (v) { CarCrash.harm(v, damage * .5); damage *= .55; } else if (lift) Hero.jump();
    Hero.hurt(damage);
  }
  function player(e, dt) {
    const v = car(), f = field(e, P, !!v && !v.K.ride);
    if (e.id === 'tsunami' && f.damage && e.status !== f.status) {
      Snd.play('splash'); FX8.emit(45, V3(P.x, P.y + 1, P.z), { c: '#afefff', sp: 4, s: .18, g: Phys.BASE, life: .9, up: 1 });
    }
    e.status = f.status;
    if (e.t < 0) return;
    if (!v) { P.kx += dt * f.ax; P.kz += dt * f.az; }
    else if (v.rd) { v.rd.vx += dt * .17 * f.ax; v.rd.vz += dt * .17 * f.az; }
    if (e.id === 'earthquake') {
      const r = Math.abs(e.radius - Math.hypot(P.x - e.x, P.z - e.z));
      if (r < 32) Game.shake(.13 + .32 * smooth(32, 0, r));
    }
    strike(e, f.damage, f.lift);
  }
  // Ice and volcanic bombs lock onto the ground when launched. Moving after the ring appears avoids the strike.
  function projectiles(e) {
    const ice = e.id === 'hailstorm', p = P;
    if ((!ice && e.id !== 'volcano') || e.t < 0) return;
    if (e.t >= e.next) {
      e.next = e.t + (ice ? 2 : 2.6);
      const x = p.x + rnd(-1.4, 1.4), z = p.z + rnd(-1.4, 1.4), y = floor({ x, z, y: p.y }), g = Phys.g, duration = (ice ? 1.55 : 2.9) / Math.sqrt(Phys.k);
      if (Math.hypot(x - e.x, z - e.z) < (ice ? 46 : 65) && !covered({ x, z, y }) && e.t + duration < e.def.seconds)
        e.rocks.push({ x, y, z, from: ice ? y + g * duration ** 2 / 2 : e.y + 17, g, t: e.t, duration, radius: ice ? 2.4 : 3.6 });
    }
    for (let i = e.rocks.length - 1; i >= 0; i--) {
      const b = e.rocks[i]; if (e.t < b.t + b.duration) continue;
      e.rocks.splice(i, 1);
      FX8.emit(24, V3(b.x, b.y + .45, b.z), { c: ice ? '#ceefff' : '#ff7821', sp: 6, s: .25, g: Phys.BASE, life: .7 });
      Snd.play(ice ? 'hit' : 'boom');
      if (Math.hypot(p.x - b.x, p.z - b.z) < b.radius && Math.abs(p.y - b.y) < 2 && !covered(p) && !(ice && car() && !car().K.ride)) { e.hit = 0; strike(e, ice ? 10 : 17, 3); }
    }
  }
  /* People run, and cars that get caught are thrown about: a few at most. */
  function street(e) {
    if (e.t > -3) for (const p of Crowd.a) if (p.up && !p.fear && !p.held && Math.hypot(p.x - e.x, p.z - e.z) < (e.id === 'tsunami' ? 70 : 45)) Crowd.scare(p, { x: e.x, z: e.z, gun: 0, far: 90 });
    if (e.t < 0 || e.id === 'hailstorm') return;
    if (e.flung < 5) for (const c of CityTraffic.a) {
      if (Math.hypot(c.x - P.x, c.z - P.z) > 110) continue;
      const f = field(e, c); if (!f.damage) continue;
      const v = CityTraffic.loosen(c); if (v) { v.rd.vx += f.ax * .2; v.rd.vz += f.az * .2; v.rd.yaw = rnd(-3, 3); e.flung++; } break;
    }
    for (const v of Driver.cars) { if (v === car() || !v.rd) continue; const f = field(e, v); if (f.damage) { v.rd.vx += f.ax * .05; v.rd.vz += f.az * .05; } }
  }
  function update(dt) {
    if (event && blocked()) { stop(); return; }
    if (!event) {
      if (!Events.may('disasters') || !Events.calm() || blocked(true) || typeof Dev !== 'undefined' && Dev.on) return;
      if (wait === undefined) schedule(Events.S().rate);
      if ((wait -= dt) <= 0) automatic();
      return;
    }
    const e = event; e.t += dt; e.hit -= dt;
    if (e.t >= e.def.seconds) { stop(true); return; }
    position(e); projectiles(e); player(e, dt);
    if (blocked()) { stop(); return; }
    if ((e.pulse -= dt) <= 0) { e.pulse += .25; street(e); }
    e.scene.update(dt); CityDisasterUI.hud(e);
  }
  return { k: 'disasters', types, rate, blocked, start, stop, update, field, position, wave, height, hand: () => null, pins: () => [], icon: id => CityDisasterUI.icon(id),
    draw(g, x, z, k, c) { if (!event) return; g.save(); g.translate(c, c); g.scale(k, k); g.translate(-x, -z); CityDisasterUI.map(g, k); g.restore(); },
    off(k) { if (k === 'disasters') stop(); }, travel() { stop(); }, clear() { stop(); }, get current() { return event; } };
})();

/* The 3D scenes. Coordinates are relative to the current centre. Debris, rain
   bands and clouds are a handful of instanced draws. */
const CityDisasterFX = (() => {
  const terr = (x, z) => CityDisasters.height(x, z);
  function turbulence() {
    const size = 48, bytes = new Uint8Array(size ** 3), rng = new RNG(2306);
    for (let i = 0; i < bytes.length; i++) bytes[i] = rng.i(0, 255);
    const tex = new T3.Data3DTexture(bytes, size, size, size);
    tex.format = T3.RedFormat;
    tex.minFilter = tex.magFilter = T3.LinearFilter;
    tex.wrapR = tex.wrapS = tex.wrapT = T3.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }
  function smokeMaterial() {
    const mat = new T3.ShaderMaterial({
      uniforms: { noise3: { value: turbulence() }, clock: { value: 0 } },
      vertexShader: `
        precision highp sampler3D;
        uniform sampler3D noise3;
        uniform float clock;
        varying vec3 flow, n, shade;
        void main() {
          shade = instanceColor;
          flow = position * .079 + vec3(shade.b, -.021 * clock, .008 * clock + shade.b * .31);
          float r = .92 + texture(noise3, flow).r * .25 + .089 * texture(noise3, flow * 2.8).r;
          vec4 p = instanceMatrix * vec4(position * r, 1.);
          n = normalize(mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * p;
        }`,
      fragmentShader: `
        precision highp sampler3D;
        uniform sampler3D noise3;
        varying vec3 flow, n, shade;
        void main() {
          vec3 p = flow * 1.42;
          float a = texture(noise3,p).r * .43 + texture(noise3,p * 2.23).r * .27
                  + texture(noise3,p * 5.21).r * .18 + texture(noise3,p * 10.6).r * .12;
          vec3 axis = normalize(n);
          float sun = dot(axis,vec3(-.56,.8,.21)) * .5 + .5;
          float light = clamp(.62 * sun + 1.5 * (a - .36), 0., 1.);
          vec3 ash = mix(vec3(.018,.013,.023),vec3(.43,.34,.31), light * light) * shade.g;
          float heat = clamp(shade.r + (a - .51) * 2.25 - .16 * axis.y, 0., 1.5);
          vec3 fire = vec3(2.35,.19,.008) * heat * heat + vec3(1.6,1.12,.36) * pow(heat,5.);
          gl_FragColor = vec4(ash + fire,1.);
        }`
    });
    mat.userData.own = true;
    return mat;
  }
  const basic = (color, opacity = 1) => new T3.MeshBasicMaterial({
    color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: T3.DoubleSide
  });
  function mesh(root, geometry, mat, count) {
    const m = count ? new T3.InstancedMesh(geometry, mat, count) : new T3.Mesh(geometry, mat);
    if (count) m.instanceMatrix.setUsage(T3.DynamicDrawUsage);
    mat.userData.own = true;
    m.frustumCulled = false;
    root.add(m);
    return m;
  }
  function batch(root, count, geometry, mat) {
    const m = mesh(root, geometry, mat, count), dummy = new T3.Object3D();
    function put(i, x, y, z, sx, sy, sz, yaw, roll = 0) {
      dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(0, yaw, roll, 'YXZ');
      dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
    }
    return { m, put, done() { m.instanceMatrix.needsUpdate = true; } };
  }
  function clouds(root, e, rng, low) {
    const fire = e.id === 'volcano', funnel = e.id === 'tornado';
    const mat = smokeMaterial(), count = low ? 66 : 124;
    mat.addEventListener('dispose', () => mat.uniforms.noise3.value.dispose());
    const b = batch(root, count, new T3.IcosahedronGeometry(1, low ? 1 : 2), mat);
    const seeds = Array.from({ length: count }, () => [rng.f(), rng.f(), rng.f()]);
    const tint = new T3.Color();
    return t => {
      mat.uniforms.clock.value = t;
      for (let i = 0; i < count; i++) {
        const [a, u, v] = seeds[i], h = (i / count + t * .093) % 1;
        let glow = -.48, light = .4 + .49 * u;
        if (fire) {
          const r = 2 + h * (7 + u * 6), x = Math.sin(a * TAU) * h * 11 + h * h * 17;
          b.put(i, x, 16 + 48 * h, Math.cos(a * TAU) * h * 11, r, r * .96, r, a * 5 + t * .3);
          glow = 1.06 - h * 4.7;
        } else if (funnel && i < count * .78) {
          const y = i / (count * .78), angle = i * 2.4 + t * (2.5 - 1.9 * y);
          const r = 1.4 + 4 * y + y ** 3 * 12 + 1.4 * (1 - y) ** 15;
          const d = r * (.35 + .65 * v), w = r * (.52 + .44 * u);
          b.put(i, Math.cos(angle) * d + Math.sin(y * 5 + t) * y * 4, 1 + 59 * y,
            Math.sin(angle) * d, w, w * .74, w * 1.9, -angle, y * .4);
        } else {
          const d = (funnel ? 5 : 22) + u * (funnel ? 35 : 46), angle = t * .32 + i * 2.4 + d * .04;
          const r = 6 + v * 8;
          b.put(i, Math.cos(angle) * d, (funnel ? 60 : 22) + d * .22 + a * 4, Math.sin(angle) * d,
            r, r * .66, r * 1.5, -angle, .17);
          light *= .72;
        }
        b.m.setColorAt(i, tint.setRGB(glow, light, v));
      }
      b.done(); b.m.instanceColor.needsUpdate = true;
    };
  }
  function cyclone(root, e, rng, low) {
    const tornado = e.id === 'tornado', vapor = clouds(root, e, rng, low);
    const eye = tornado ? null : groundBand(root, e, '#97ffed', .5, .84);
    const count = low ? 185 : 490, streaks = batch(root, count, new T3.BoxGeometry(), basic('#c9e2ed', .5));
    const seeds = Array.from({length: count}, () => [rng.f(), rng.f(), rng.f()]);
    for (let i = 0; i < count; i++) streaks.m.setColorAt(i, C(i % 4 ? '#d7f4ff' : rng.pick(['#93724b', '#3d4930', '#241b17'])));
    return t => {
      vapor(t);
      if (eye) eye(11, .55);
      for (let i = 0; i < count; i++) {
        const [a, u, v] = seeds[i], h = (v + t * .21) % 1;
        const r = tornado ? 3 + 10 * u + h * h * 9 : 12 + 43 * u * u;
        const angle = TAU * a + (t * (tornado ? 23 : 32)) / r + 1.1 * h;
        const y = tornado ? h * h * 39 : (h ** 2 * 24 + .25) * smooth(57, 29, r);
        const piece = i % 4 === 0;
        streaks.put(i, r * Math.cos(angle), y, r * Math.sin(angle), piece ? .32 : .045, piece ? .18 : .05,
          piece ? .45 : (tornado ? 1.1 : 3) + 3 * u, -angle, piece ? a * 5 + t * 7 : .1);
      }
      streaks.done();
    };
  }
  function surge(root, e, rng, low) {
    const nx = low ? 52 : 100, nz = 32;
    const g = new T3.PlaneGeometry(136, 36, nx, nz).rotateX(-Math.PI / 2);
    const mat = new T3.MeshPhongMaterial({ vertexColors: true, shininess: 44, specular: 0xb3e8ff, side: T3.DoubleSide });
    const water = mesh(root, g, mat); water.rotation.y = e.angle;
    const pos = g.attributes.position, color = new T3.BufferAttribute(new Float32Array(pos.count * 3), 3);
    g.setAttribute('color', color);
    const foam = batch(water, low ? 95 : 220, new T3.IcosahedronGeometry(1, 0), basic('#eaffff', .83));
    const samples = Array.from({length: foam.m.count}, () => [rng.r(-68, 68), rng.f(), rng.f()]);
    const ripple = (x, t) => .49 * Math.sin(x * .64 + t * 2) + .26 * Math.sin(x * 1.67 - t * 3.4);
    const tint = new T3.Color();
    return t => {
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i) - 14, h = CityDisasters.wave(z), f = ripple(x, t);
        pos.setY(i, h ? h + f * smooth(0, 3, h) + .13 * Math.sin(z * 3 + t * 4 + f) : -3);
        tint.lerpColors(C('#064663'), C('#31c1bf'), h / 8);
        tint.lerp(C('#d4ffff'), smooth(6.4, 8, h + f) * .98 + .08 * (1 + Math.sin(x * 4 + z * 2 + t)));
        color.setXYZ(i, tint.r, tint.g, tint.b);
      }
      color.needsUpdate = pos.needsUpdate = true;
      g.computeVertexNormals(); water.position.z = -14 * e.c; water.position.x = -14 * e.s;
      for (let i = 0; i < samples.length; i++) {
        const [x, u, a] = samples[i], f = (u + t * .87) % 1, r = .18 + a * .62;
        foam.put(i, x, 7.65 + ripple(x, t) + 5 * f - .5 * Phys.g * f * f, 13 + f * 4, r * 1.7, r, r, t + a);
      }
      foam.done();
    };
  }
  // A mesh strip follows the terrain, so the ring remains visible on sloping roads.
  function groundBand(root, e, color, width, opacity, rough = 0) {
    const n = 128, g = new T3.PlaneGeometry(1, 1, n, 1), pos = g.attributes.position;
    const band = mesh(root, g, basic(color, opacity));
    return (radius, height) => {
      band.visible = radius > .1;
      for (let i = 0; i <= n; i++) {
        const a = i / n * TAU;
        for (let j = 0; j < 2; j++) {
          const d = Math.max(0, radius - width * j + rough * Math.sin(19 * a));
          const x = Math.sin(a) * d, z = Math.cos(a) * d;
          pos.setXYZ(i + (n + 1) * j, x, terr(e.x + x, e.z + z) - e.y + .38 + j * height, z);
        }
      }
      pos.needsUpdate = true;
    };
  }
  function quake(root, e, rng, low) {
    const edge = groundBand(root, e, '#ffbd4a', 1.7, .96, .32);
    const trail = groundBand(root, e, '#351d1b', 3, .87, .2);
    // Fractures stay open after the first shock. Reveal one metre at a time
    // in every direction as the leading edge reaches it.
    const g = new T3.BufferGeometry(), points = [], paths = [];
    for (let i = 0; i < 19; i++) {
      const a = (i + rng.f()) * TAU / 19;
      paths.push({ x:0, z:0, s:Math.sin(a), c:Math.cos(a) });
    }
    for (let r = 1; r <= 66; r++) for (const p of paths) {
      const w = rng.r(.09, .38), offset = rng.r(-.86,.86);
      const x = p.s * r + p.c * offset, z = p.c * r - p.s * offset;
      const add = (x,z,k) => points.push(x + p.c*k, terr(e.x+x, e.z+z) - e.y + .34, z - p.s*k);
      add(p.x,p.z,-w); add(x,z,-w); add(x,z,w);
      add(x,z,w); add(p.x,p.z,w); add(p.x,p.z,-w);
      p.x = x; p.z = z;
    }
    g.setAttribute('position', new T3.Float32BufferAttribute(points,3));
    mesh(root, g, basic('#251817'));
    const pieces = batch(root, low ? 75 : 175, new T3.DodecahedronGeometry(1), basic('#8f735a'));
    const seeds = Array.from({length: pieces.m.count}, () => [rng.f(), rng.r(.07, .42), rng.r(2, 5)]);
    for (let i = 0; i < seeds.length; i++) pieces.m.setColorAt(i, C(rng.pick(['#3d332d','#ae9b89','#fef4d2'])));
    return t => {
      const r = e.radius;
      g.setDrawRange(0, Math.floor(clamp(e.t * 11, 0, 66)) * paths.length * 6);
      trail(r, .09); edge(r + .85, .68);
      for (let i = 0; i < seeds.length; i++) {
        const [a, size, v] = seeds[i], f = (i * .11 + t) % 1, d = Math.max(0, r - 2 * f);
        const x = d * Math.sin(a * TAU), z = d * Math.cos(a * TAU);
        const y = terr(e.x + x, e.z + z) - e.y + Math.max(0, v * f - .5 * Phys.g * f * f);
        pieces.put(i, x, y, z, size, size * 1.3, size, t * v, a + t * v);
      }
      pieces.done();
    };
  }
  function volcano(root, e, rng, low) {
    const vapor = clouds(root, e, rng, low);
    const n = 72, rows = 22, geo = new T3.PlaneGeometry(1, 1, n, rows), pos = geo.attributes.position;
    const color = new T3.BufferAttribute(new Float32Array(pos.count * 3), 3);
    geo.setAttribute('color', color);
    const rock = mesh(root, geo, basic('#ffffff'));
    rock.material.vertexColors = true;
    const ridge = Array.from({length: n}, () => rng.r(-.9, .9));
    for (let i = 0; i < pos.count; i++) {
      const col = i % (n + 1) % n, a = TAU * col / n, h = Math.floor(i / (n + 1)) / rows;
      const r = h === 1 ? 0 : 2.6 + 9.5 * (1 - h) ** 1.6 + ridge[col] * .52;
      pos.setXYZ(i, Math.sin(a) * r, -2 + h * 20 + ridge[col] + .31 * Math.sin(a * 6 + h * 7), Math.cos(a) * r);
      const lava = h > .94 || Math.sin(a * 9 + 1.3 * Math.sin(h * 7)) + ridge[col] * .24 > .91;
      const shade = lava ? rng.r(.78, 1.36) : rng.r(.027, .089) + ridge[col] * .016;
      color.setXYZ(i, shade * (lava ? 2.4 : 1), shade * (lava ? .24 : .63), shade * (lava ? .009 : .56));
    }
    const pool = mesh(root, new T3.PlaneGeometry(1, 1, 96, 13), basic('#ffffff'));
    const p = pool.geometry.attributes.position, c = new T3.BufferAttribute(new Float32Array(p.count * 3), 3);
    pool.geometry.setAttribute('color', c); pool.material.vertexColors = true;
    const rim = groundBand(root, e, '#ffb22e', .6, .93, .16);
    return t => {
      const growth = smooth(0, e.lead, t);
      rock.scale.set(1, growth, 1);
      vapor(t);
      rim(e.radius, .1);
      for (let i = 0; i < p.count; i++) {
        const a = TAU * (i % 97) / 96, d = Math.floor(i / 97) / 13 * e.radius;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        p.setXYZ(i, x, terr(e.x + x, e.z + z) - e.y + .39 + .08 * Math.sin(3 * a + t), z);
        const heat = .5 + .5 * Math.sin(x * 1.5 + Math.sin(z * 3 + t) + t + d * .6);
        c.setXYZ(i, .4 + heat * 1.8, .019 + heat ** 4 * .38, .007);
      }
      p.needsUpdate = c.needsUpdate = true;
    };
  }
  function hail(root, e, rng, low) {
    const cloud = clouds(root, e, rng, low), limit = groundBand(root, e, '#d2efff', .55, .65);
    const b = batch(root, low ? 350 : 1100, new T3.IcosahedronGeometry(1), basic('#cef4ff', .92));
    const seeds = Array.from({length:b.m.count}, () => {
      const r = Math.sqrt(rng.f()) * 46, a = rng.r(0, TAU), x = Math.sin(a) * r, z = Math.cos(a) * r;
      return [x, terr(e.x + x, e.z + z) - e.y, z, rng.f(), rng.r(.06, .17)];
    });
    limit(46, .1);
    return t => {
      cloud(t);
      b.m.visible = e.t >= 0;
      for (let i = 0; i < seeds.length; i++) {
        const [x,y,z,u,r] = seeds[i], f = (u + t * Math.sqrt(Phys.k) * .5) % 1;
        b.put(i, x - f * 3, y + 25 * (1 - f * f), z, r, r * 1.6, r, t);
      }
      b.done();
    };
  }
  function impacts(root, e) {
    const ice = e.id === 'hailstorm', color = ice ? '#a3edff' : '#ff6b1c';
    const strikes = [];
    return () => {
      for (let i = 0; i < Math.max(strikes.length, e.rocks.length); i++) {
        const b = e.rocks[i];
        if (!strikes[i]) {
          const ring = mesh(root, new T3.RingGeometry(.84, 1, 36), basic(color, .9));
          ring.rotation.x = -Math.PI / 2;
          const ball = mesh(root, new T3.DodecahedronGeometry(.79), basic(color));
          strikes.push({ ring, ball });
        }
        const {ring, ball} = strikes[i];
        ring.visible = ball.visible = !!b;
        if (!b) continue;
        const u = (e.t - b.t) / b.duration;
        ring.position.set(b.x - e.x, b.y - e.y + .21, b.z - e.z);
        ring.scale.setScalar(b.radius); ring.material.opacity = .6 + .35 * Math.sin(u * 24);
        const y = lerp(b.from, b.y, u) + .5 * b.g * b.duration ** 2 * u * (1 - u);
        ball.position.set((b.x - e.x) * (ice ? 1 : u), y - e.y, (b.z - e.z) * (ice ? 1 : u));
        ball.rotation.set(4 * u, 7 * u, 2 * u);
      }
    };
  }
  const builders = { tornado: cyclone, hurricane: cyclone, tsunami: surge, volcano, earthquake: quake, hailstorm: hail };
  function build(e) {
    const root = new T3.Group(), low = ['phone','lite','low'].includes(Gfx.lv);
    const draw = builders[e.id](root, e, new RNG(396), low);
    const bombs = e.id === 'volcano' || e.id === 'hailstorm' ? impacts(root, e) : null;
    function update(dt) {
      root.position.set(e.x, e.y, e.z);
      const t = e.t + e.lead;
      root.visible = t > 0;
      const growth = smooth(0, 2, t) * smooth(0, 1.4, e.def.seconds - e.t);
      if (e.def.rain) root.position.y += 34 * (1 - growth);
      else root.scale.y = Math.max(.001, growth);
      draw(t);
      if (bombs) bombs();
      if ((e.audio -= dt) > 0) return;
      e.audio = .55;
      const d = Math.hypot(Game.P.x - e.x, Game.P.z - e.z), vol = smooth(120, 10, d);
      if (!vol) return;
      const rumble = e.id === 'earthquake' || e.id === 'volcano';
      Snd.nz(.95, rumble ? 155 : 620, { v: .28 * vol, to: rumble ? 60 : 240, type: 'lowpass', a: .19 });
      if (e.id === 'earthquake' && e.t >= 0 && e.radius < 7) Snd.play('boom');
      if (e.id === 'volcano') {
        FX8.emit(35, V3(e.x, e.y + 17, e.z), { c:'#ff7621', v:V3(0,12,0), sp:10, life:2.4, g:Phys.BASE, s:.28 });
      }
      if (e.id === 'hailstorm' && e.t > 0) Snd.nz(.12, 3800, { v: .12 * vol });
    }
    root.name = 'Event'; W.scene.add(root); update(0);
    return { root, update };
  }
  return { build };
})();

const CityDisasterUI = (() => {
  const icons = {
    tornado: 'M5 7C8 2 36 1 42 6S21 15 8 11M10 16C14 19 30 19 36 15M15 22Q24 26 31 21M19 28Q24 30 28 27M21 33L24 34Q20 39 26 43',
    volcano: 'M3 41L18 18H29L45 41ZM13 26L20 29L23 23L28 30L33 25M19 12L13 6M24 10V3M29 12L36 6M8 14L11 15M38 15L41 13',
    tsunami: 'M3 34C16 32 10 7 31 7Q42 7 44 19C37 13 27 18 28 24C29 32 39 31 44 29M4 41Q10 37 17 40T31 40T44 39M6 27C13 21 10 14 18 9M19 32Q25 24 23 19',
    earthquake: 'M2 24H10L15 14L20 35L26 7L31 28L35 19L38 24H46M4 36H12L17 42M30 39L35 33H44',
    hurricane: 'M40 6C18 3 7 17 11 29C14 40 32 39 35 26C38 12 18 8 14 20M8 42C30 45 41 31 37 19M27 24A3 3 0 1 1 21 24A3 3 0 1 1 27 24',
    hailstorm: 'M11 26C1 26 1 11 13 12C15 1 32 1 34 14C46 11 48 26 37 26H11ZM9 33L6 39M21 32L17 42M33 32L30 39M41 35V36M24 41V42'
  };
  function icon(id) {
    return '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[id] + '"/></svg>';
  }
  function hud(e) {
    let el = $('disaster-alert');
    if (!e) { el?.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'disaster-alert';
      el.style.setProperty('--accent', e.def.color);
      el.innerHTML = `${icon(e.id)}<div><strong>${e.def.name}</strong><b></b><span>${e.def.hint}</span></div><i></i>`;
      document.body.append(el);
    }
    const alert = e.t < 0, left = alert ? -e.t : e.def.seconds - e.t;
    const label = (alert ? 'Warning' : e.status) + ' · ' + Math.ceil(left) + 's';
    if (label !== e.label) { el.querySelector('b').textContent = e.label = label; }
    el.classList.toggle('surge', e.status === 'In surge');
    el.querySelector('i').style.transform = 'scaleX(' + left / (alert ? e.lead : e.def.seconds) + ')';
  }
  function map(g, scale) {
    const e = CityDisasters.current;
    if (!e) return;
    g.save();
    g.translate(e.x, e.z); g.rotate(-e.angle);
    g.strokeStyle = e.def.color; g.fillStyle = e.def.color + '4a'; g.lineWidth = 3 / scale;
    const circle = r => { g.moveTo(r, 0); g.arc(0, 0, r, 0, TAU); };
    g.beginPath();
    switch (e.id) {
      case 'hurricane': circle(58); circle(11); break;
      case 'tsunami': g.rect(-68, -32, 136, 36); break;
      case 'earthquake': circle(e.t < 0 ? 66 : e.radius); break;
      case 'volcano': circle(e.radius); break;
      case 'hailstorm': circle(46); break;
      case 'tornado': circle(10); break;
    }
    if (e.id !== 'earthquake') g.fill('evenodd');
    g.stroke();
    if (e.id === 'hurricane') {
      g.beginPath(); circle(11); g.strokeStyle = '#97ffed'; g.stroke();
      g.strokeStyle = e.def.color;
    }
    if (['tornado','hurricane','tsunami'].includes(e.id)) {
      g.beginPath(); g.setLineDash([6, 5]);
      g.moveTo(0, 0);
      const forecast = { ...e };
      for (let i = 1; i <= 16; i++) {
        forecast.t = lerp(Math.max(0, e.t), e.def.seconds, i / 16);
        CityDisasters.position(forecast);
        const x = forecast.x - e.x, z = forecast.z - e.z;
        g.lineTo(x * e.c - z * e.s, x * e.s + z * e.c);
      }
      g.stroke();
    }
    g.restore();
  }
  return { hud, map, icon };
})();
Events.parts.push(CityDisasters);
