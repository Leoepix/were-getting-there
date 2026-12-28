/* The same sound system in the park and on the other side of the barrier. */
'use strict';
const GuestStage = (() => {
  const pink = '#ff388e', mint = '#57ffdf', purple = '#9452ff', black = '#100e1b';
  const lit = { glow: 1.5 };
  function rig(G, y, z) {
    const g = new GB(), stage = new T3.Group();
    G.add(stage);
    stage.position.set(0, y, z);
    g.bx(0, -.65, 0, 9, .86, 2.6, black);
    g.box(0, .14, 1.31, 8.8, .045, .03, mint, lit);
    g.bx(0, .21, .55, 4, 1.05, 1, '#201d35');
    for (let i = -15; i <= 15; i++) {
      const h = .07 + .64 * hash2(i, 5);
      g.box(i * .116, .74, 1.06, .073, h, .04, Math.abs(i) % 5 ? purple : pink, lit);
    }
    for (const s of [-1, 1]) {
      const x = 3.43 * s, c = s < 0 ? pink : mint;
      g.bx(x, .2, .14, 1.54, 3.65, 1.55, '#171425');
      for (const h of [1, 2.29, 3.3]) {
        const r = h > 3 ? .32 : .54;
        g.add('cyl24', x, h, .94, r, .09, r, '#080713', { rx: Math.PI / 2 });
        g.add('torusT', x, h, 1, r, r, .25, c, lit);
        g.add('ico', x, h, 1, r * .48, r * .48, .1, '#514565');
      }
      g.bx(s * 4.23, .2, -.63, .14, 4.3, .14, '#413951');
      g.box(s * 4.23, 2.4, -.53, .055, 4.12, .03, c, lit);
      g.rod(V3(s * 4.23, 3.5, -.63), V3(s * 3.2, 4.46, -.63), .065, '#79708a');
      g.cyl(s * 1.2, 1.26, .58, .34, .05, '#878097', { hi: 1 });
    }
    g.box(0, 4.48, -.62, 8.7, .18, .19, '#3a3444');
    for (let i = -9; i <= 9; i++) g.sph(i * .42, 4.36, -.54, .079, i % 2 ? pink : mint, lit);
    const sign = panel(canvasTex(1024, 256, c => {
      c.fillStyle = black;
      c.fillRect(0, 0, 1024, 256);
      c.textAlign = 'center';
      c.font = 'italic 1000 150px Arial';
      c.fillStyle = pink;
      c.fillText('DEAD AIR', 515, 161);
      c.fillStyle = '#f3f1ff';
      c.fillText('DEAD AIR', 507, 154);
      c.font = 'bold 36px monospace';
      c.fillStyle = mint;
      c.fillText('C H A M O U N I X    /    P H L', 512, 221);
      for (const x of [36, 917]) for (let i = 0; i < 3; i++) c.fillRect(x + i * 28, 60, 12, 112);
    }), 5.08, 1.27, 1);
    sign.position.set(0, 3.54, -.47);
    stage.add(sign, g.mesh(MAT.vc, false));
  }

  // Two meshes move to different beats. The park has a few dancers. Inside
  // they surround the player, and when the set changes they all go still.
  function crowd(G, lift, deep) {
    return [0, 1].map(k => {
      const g = new GB(), R = new RNG(280 + k);
      for (let edge = 0; edge < (deep ? 4 : 1); edge++) {
        if (deep) g.base = new T3.Matrix4().makeRotationY(edge * TAU / 4);
        for (const s of [-1, 1]) for (let j = k; j < (deep ? 16 : 5); j += 2) {
          const x = deep ? s * (.55 + j + R.r(-.2, .2)) : s * R.r(1.85, 3.64);
          if (deep && !edge && Math.abs(x) < 6.7) continue;
          const z = deep ? R.r(-18.9, -17.5) : 1.5 - j * .75;
          const y = lift(x, z), h = y + R.r(1.28, 1.57);
          const c = R.pick([mint, purple, pink]), coat = R.pick(['#23203e', '#352449', '#0f1829']);
          g.add('cyl6', x, (h + y + .68) / 2, z, .24, h - y - .68, .17, coat);
          g.add('ico0', x, h + .15, z, .165, .205, .15, black);
          g.box(x, h + .16, z + .12, .19, .028, .019, c, lit);
          for (const a of [-1, 1]) {
            g.rod(V3(x + a * .105, y - .12, z), V3(x + a * .09, y + .8, z), .095, black);
            const hand = V3(x + a * R.r(.22, .51), h + R.r(.08, .6), z + .13);
            g.rod(V3(x + a * .16, h - .13, z), hand, .075, coat);
            g.add('ico0', hand.x, hand.y, hand.z, .077, .077, .077, c, lit);
          }
        }
      }
      const m = g.mesh(MAT.vc, false);
      G.add(m);
      return m;
    });
  }
  function dance(pair, t) {
    pair[0].position.y = .06 * (1 + Math.sin(4 * Math.PI * t));
    pair[1].position.y = .052 * (1 + Math.sin(4 * Math.PI * t + 1.7));
  }

  function basic(options) {
    const m = new T3.MeshBasicMaterial(options);
    m.userData.own = true;
    return m;
  }

  function woods(G, g) {
    const R = new RNG(74);
    const sky = new T3.Mesh(new T3.SphereGeometry(57, 48, 24), basic({
      side: T3.BackSide, fog: false, map: canvasTex(2048, 1024, c => {
        const ink = c.createLinearGradient(0, 180, 0, 525);
        ink.addColorStop(0, '#080919');
        ink.addColorStop(.65, '#371a5e');
        ink.addColorStop(1, '#944887');
        c.fillStyle = ink;
        c.fillRect(0, 0, 2048, 1024);
        for (let i = 0; i < 740; i++) {
          c.fillStyle = R.pick(['#8273bc', '#ffd8fa', '#898de8']);
          c.fillRect(R.r(0, 2048), R.r(70, 450), 1.3, 1.3);
        }
      })
    }));
    G.add(sky);
    // Leave a notch in the skyline directly over the stage for the eclipse.
    const moon = new T3.Mesh(new T3.CircleGeometry(6.8, 64), basic({ color: '#ffc0ee' }));
    moon.position.set(0, 16, -43);
    G.add(moon);
    g.add('cyl24', 0, 16, -42.6, 5.6, .06, 5.6, '#190f31', { rx: Math.PI / 2, glow: .7 });
    for (let i = 0; i < 230; i++) {
      const a = TAU * i / 230, r = R.r(21, 46) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (r > 50 || z < 0 && Math.abs(x) < -z * .21) continue;
      const h = R.r(9, 21), trunk = r > 33 ? '#391c4f' : '#100c1c';
      g.rod(V3(x, 0, z), V3(x * .95, h, z), R.r(.18, .55), trunk);
      for (const s of [-1, 1]) g.rod(V3(x, h * .33, z), V3(x + s * 2, h * .76, z), .12, trunk);
      g.add('ico0', x, h, z, 4, 3.8, 4.1, trunk, { jit: .2 });
      if (i % 5 === 0) for (const s of [-1, 1])
        g.add('ico0', x * .94 + s * .13, 3.3, z * .94, .075, .054, .075, pink, lit);
    }
    return moon;
  }

  function floor(g) {
    // Nearly flush seams. Hazard discs start at .02 above the floor.
    g.box(0, -.11, 0, 100, .2, 100, '#0c0916');
    for (let i = -8; i < 8; i++) for (let j = -8; j < 8; j++) {
      const x = 2 * i + 1, z = 2 * j + 1;
      const c = (i + j) % 2 ? '#251a3c' : '#21182f';
      g.quad([x - .98, 0, z - .98], [x + .98, 0, z - .98],
        [x + .98, 0, z + .98], [x - .98, 0, z + .98], c, .52);
    }
    // Grooves and a spindle, like a record underfoot.
    for (const r of [.3, 2.4, 6.1, 6.3, 6.5, 6.7]) {
      const p = (i, d) => [Math.sin(i * TAU / 80) * d, .004, Math.cos(i * TAU / 80) * d];
      for (let i = 0; i < 80; i++)
        g.quad(p(i, r), p(i, r + .035), p(i + 1, r + .035), p(i + 1, r), '#553571', .36);
    }
    for (let edge = 0; edge < 4; edge++) {
      g.base = new T3.Matrix4().makeRotationY(edge * TAU / 4);
      const c = edge % 2 ? '#7442ad' : '#5949a4';
      for (const y of [.35, .97]) g.box(0, y, -16.65, 33.4, .095, .095, '#463755');
      for (let i = -16; i <= 16; i += 2) {
        g.bx(i, 0, -16.66, .12, 1.14, .12, '#413449');
        g.box(i, 1.14, -16.65, .14, .09, .14, c, lit);
        g.box(i, .17, -16.65, 1.69, .034, .05, c, lit);
      }
      // String lights drape from a central hoop to the four corner trusses.
      g.cyl(16.65, 0, -16.65, .16, 11.6, '#483c61');
      g.box(0, 11.5, -16.65, 33.3, .115, .115, '#423960');
      for (const x of [0, 16.65]) {
        const a = V3(0, 14, 0), b = V3(x, 11.5, -16.65);
        let prev = a;
        for (let j = 1; j <= 24; j++) {
          const p = a.clone().lerp(b, j / 24);
          p.y -= 2 * Math.sin(j * Math.PI / 24);
          g.rod(prev, p, .023, '#674676');
          g.add('ico0', p.x, p.y - .06, p.z, .075, .135, .075, j % 3 ? pink : purple, lit);
          prev = p;
        }
      }
    }
    g.base = null;
    g.add('torusT', 0, 13.6, 0, 2.2, 2.2, .9, pink, { rx: Math.PI / 2, glow: .85 });
  }

  // A flying speaker with illuminated labels on every side, plus a floor pad.
  // No upright props in the playable square. Only the paint changes with state.
  function speaker(G, g, node) {
    const { x, z, label } = node;
    g.cyl(x, 6.29, z, 1.09, .4, '#181321');
    g.cyl(x, 6.27, z, .9, .03, '#100b14');
    g.add('ico', x, 6.26, z, .5, .18, .5, '#39364c');
    for (const s of [-1, 1]) g.rod(V3(x + s, 8.9, z), V3(x + s, 11.5, Math.sign(z) * 16.65), .044, '#635576');
    const m = basic({ map: canvasTex(256, 256, () => {}) });
    const sign = new T3.Mesh(new T3.BoxGeometry(2.27, 2.27, 2.27), m);
    sign.position.set(x, 7.79, z);
    const rim = new GB();
    rim.add('torusT', 0, 6.28, 0, .89, .89, .75, '#fff', { rx: Math.PI / 2 });
    for (let j = 0; j < 36; j++) {
      const a = j / 36 * TAU, r = j % 3 ? 2.18 : 2.02;
      rim.box(Math.sin(a) * r, .011, Math.cos(a) * r, .27, .009, j % 3 ? .12 : .44, '#fff', { ry: a });
    }
    const pad = rim.mesh(basic(), false);
    pad.position.set(x, 0, z);
    const colors = { target: '#ffb331', charged: mint, idle: '#b2a6ef', spent: '#645977' };
    const channel = { A: 'LASERS', B: 'BASS', C: 'ECHO' }[label];
    // Readable at eye level on the way in. The open cylinder faces outward,
    // so the letters disappear from the line of fire once you're inside.
    const band = canvasTex(512, 148, ctx => {
      const halo = ctx.createLinearGradient(0, 0, 0, 148);
      halo.addColorStop(0, '#ffffff00');
      halo.addColorStop(1, '#ffffff52');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, 512, 148);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.font = '900 104px Arial';
      ctx.fillText(label, 256, 92);
      ctx.font = 'bold 36px Arial';
      ctx.fillText(channel, 256, 134);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
        ctx.fillRect(256 + s * (91 + 22 * i) - 5, 78 - 16 * i, 10, 14 + 16 * i);
    });
    band.wrapS = T3.RepeatWrapping;
    band.repeat.x = 4;
    const beacon = new T3.Mesh(new T3.CylinderGeometry(1.91, 1.91, .84, 48, 1, true),
      basic({ map: band, transparent: true, blending: T3.AdditiveBlending, depthWrite: false }));
    beacon.position.set(x, .46, z);
    G.add(sign, pad, beacon);
    let last;
    return (state, t) => {
      const live = state === 'target' || state === 'charged';
      const c = colors[state];
      if (state !== last) {
        const ctx = m.map.image.getContext('2d');
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = black;
        ctx.fillRect(9, 9, 238, 238);
        ctx.textAlign = 'center';
        ctx.font = 'bold 25px Arial';
        ctx.fillStyle = c;
        ctx.fillText(state.toUpperCase(), 128, 39);
        ctx.font = '900 177px Arial';
        ctx.fillText(label, 128, 179);
        ctx.font = 'bold 34px Arial';
        ctx.fillText(channel, 128, 224);
        m.map.needsUpdate = true;
        beacon.visible = state !== 'spent';
        beacon.material.opacity = live ? .89 : .48;
        beacon.material.color.set(c);
        last = state;
      }
      beacon.position.y = live ? .51 + .04 * Math.sin(t * 4) : .46;
      pad.material.color.set(c).multiplyScalar(live ? 1.35 + .36 * Math.sin(t * 4) : .55);
      pad.rotation.y = live ? t * .4 : 0;
    };
  }

  function beams(G, s) {
    const g = new GB();
    for (let i = 0; i < 4; i++) {
      const x = s * (i - 1.5) * 5, y = 5 + i * 3;
      g.quad([-.06, 0, 0], [.06, 0, 0], [x + 1.9, y, 39], [x - 1.9, y, 39], '#fff');
    }
    const m = g.mesh(basic({ side: T3.DoubleSide, transparent: true, opacity: .12,
      blending: T3.AdditiveBlending, depthWrite: false }), false);
    m.position.set(5.3 * s, 6.08, -18.78);
    G.add(m);
    return m;
  }

  function build(G, nodes) {
    const g = new GB(), moon = woods(G, g);
    floor(g);
    const stage = new T3.Group();
    stage.scale.setScalar(1.25);
    stage.position.set(0, .46, -18);
    rig(stage, 0, 0);
    G.add(stage);
    const dancers = crowd(G, () => 0, true);
    const pads = nodes.map(node => speaker(G, g, node));
    const left = beams(G, -1), right = beams(G, 1);
    G.add(g.mesh(MAT.vc, false));
    return {
      update(t, bossIndex, nodes, gentle) {
        const cj = bossIndex > 0;
        dance(dancers, cj || gentle ? 0 : t);
        moon.material.color.set(cj ? '#ff622f' : '#ffcbfe');
        left.material.color.set(cj ? '#ff6230' : pink);
        right.material.color.set(cj ? '#c456ff' : '#5c8bff');
        const a = gentle ? 0 : .19 * Math.sin(t * .74);
        left.rotation.y = .2 + a;
        right.rotation.y = -.2 - a;
        pads.forEach((update, i) => update(nodes[i].state, gentle ? 0 : t));
      }
    };
  }
  return { rig, crowd, dance, build };
})();
