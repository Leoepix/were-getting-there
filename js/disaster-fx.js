/* Short-lived street effects. Coordinates are relative to the current centre.
   Keep debris, rain bands and clouds in a handful of instanced draws. */
'use strict';
const DisasterFX = (() => {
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
    const mat = RiverCloud.smokeMaterial(), count = low ? 66 : 124;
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
        const x = pos.getX(i), z = pos.getZ(i) - 14, h = Disasters.wave(z), f = ripple(x, t);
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
    W.city.add(root); update(0);
    return { root, update };
  }
  return { build };
})();
