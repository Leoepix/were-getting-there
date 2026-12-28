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

  // Two groups of dancers. Their wristbands and their silhouettes move together.
  function crowd(G, lift, deep) {
    return [0, 1].map(k => {
      const g = new GB(), R = new RNG(280 + k);
      for (const s of [-1, 1]) for (let j = k; j < (deep ? 12 : 5); j += 2) {
        const x = s * R.r(deep ? 3.5 : 1.85, deep ? 5 : 3.64);
        const z = deep ? 3 - j * .68 : 1.5 - j * .75, y = lift(x, z), h = y + R.r(1.28, 1.57);
        const c = R.pick([mint, purple, pink]), coat = R.pick(['#23203e', '#352449', '#0f1829']);
        g.add('cyl6', x, (h + y + .68) / 2, z, .24, h - y - .68, .17, coat);
        g.add('ico0', x, h + .15, z, .165, .205, .15, black);
        g.box(x, h + .16, z + .12, .19, .028, .019, c, lit);
        for (const a of [-1, 1]) {
          g.rod(V3(x + a * .105, y - .12, z), V3(x + a * .09, y + .8, z), .095, black);
          const hand = V3(x + a * R.r(.22, .51), h + R.r(.08, .6), z + .13);
          g.rod(V3(x + a * .16, h - .13, z), hand, .075, coat);
          g.sph(hand.x, hand.y, hand.z, .077, c, lit);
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
  function woods(G) {
    const g = new GB(), R = new RNG(74);
    g.box(0, -.1, -5, 62, .19, 52, '#110f22');
    g.box(0, 5, -27, 240, 75, .1, '#201441', { glow: .75 });
    g.add('cyl24', 0, 10, -25, 4.7, .1, 4.7, '#c195f8', { rx: Math.PI / 2, glow: .8 });
    for (let i = 0; i < 98; i++) {
      const x = R.r(5.4, 27) * (i % 2 ? 1 : -1), z = R.r(-24, 5), h = R.r(6, 16);
      const trunk = z < -15 ? '#231832' : '#100d1c';
      g.rod(V3(x, 0, z), V3(x * .95, h, z), R.r(.13, .38), trunk);
      for (const s of [-1, 1]) g.rod(V3(x, h * .33, z), V3(x + s * 2, h * .76, z), .12, trunk);
      g.add('ico0', x, h, z, 3.2, 2.9, 3.1, z < -15 ? '#201732' : '#130e23');
    }
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
      const a = V3(s * 4.24, 4.44, -7.32), b = V3(s * (10 + j * 2), 6 + j * 2, j * 4 - 9);
      g.rod(a, b, .015, '#72538d');
      for (let i = 1; i < 18; i++) {
        const p = a.clone().lerp(b, i / 18);
        g.sph(p.x, p.y, p.z, .048, i % 3 ? pink : mint, lit);
      }
    }
    G.add(g.mesh(MAT.vc, false));
  }

  function build(S) {
    const G = S.g;
    woods(G);
    rig(G, 0, -6.7);
    S.dancers = crowd(G, () => 0, true);
    S.actors = [GuestModels.make('leor'), GuestModels.make('cj')];
    S.light = new T3.PointLight(pink, 12, 9);
    G.add(...S.actors, S.light);
    const floor = new GB();
    S.tracks = [-1, 0, 1].map(i => {
      const x = i * 1.65, g = new GB();
      floor.box(x, .01, -.4, 1.62, .035, 10, '#221a33');
      for (const s of [-1, 1]) {
        g.box(s * .78, .04, -.4, .024, .03, 10, '#fff');
        for (let j = 0; j < 10; j++) g.box(s * .26, .039, j - 5, .58, .02, .085, '#fff', { ry: s * .44 });
      }
      const mat = new T3.MeshBasicMaterial();
      mat.userData.own = true;
      const m = g.mesh(mat, false);
      m.position.x = x;
      G.add(m);
      return m;
    });
    G.add(floor.mesh(MAT.vc, false));
    const hoop = new GB();
    hoop.add('torusT', 0, 0, 0, 1, 1, .6, mint, { glow: 2.4 });
    S.wave = hoop.mesh(MAT.vc, false);
    G.add(S.wave);
  }

  function show(S, dt) {
    const t = S.clock, f = clamp(1 - S.left / S.duration), mode = S.phase;
    const jump = mode === 'scare' && !S.gentle, hit = mode === 'pulse';
    const attack = mode === 'dodge', charge = attack ? smooth(.54, 1, f) : 0;
    const close = mode === 'counter' || mode === 'echo' || hit || mode === 'miss';
    const actor = S.actors[S.boss], recoil = hit ? Math.sin(Math.PI * f) : 0;
    S.actors[1 - S.boss].visible = false;
    actor.visible = mode !== 'dark' && mode !== 'won';
    dance(S.dancers, t);
    S.eye = damp(S.eye, (S.lane - 1) * 1.29, 17, dt);
    const x = S.eye, target = (S.target - 1) * 1.65;
    const z = close ? 1.92 : attack ? lerp(-2, 2.44, charge) : -.5;
    actor.position.set(close ? lerp(target, x, .48) : attack ? target : 0, .04 + .045 * Math.sin(4 * Math.PI * t), z - recoil * 1.65);
    actor.rotation.set(-.13 * charge - .32 * recoil, Math.atan2(x - actor.position.x, 4.6 - actor.position.z), 0);
    if (jump) {
      actor.position.set(0, 0, 0);
      actor.rotation.set(0, 0, 0);
      cam3(0, 1.61, .59 + .09 * f, 0);
    } else {
      // The opposing lane can leave the frame on a phone held upright.
      const follow = clamp((1.4 - W.cam.aspect) / 1.02);
      const yaw = lerp(Math.atan2(x, 6), Math.atan2(x - actor.position.x, 4.6 - actor.position.z), follow);
      cam3(x, 1.48, 4.6, yaw, -.065);
    }
    GuestModels.pose(actor, t, jump ? 1 : S.gentle ? 0 : charge * .5, recoil);
    S.light.position.copy(actor.position);
    S.light.position.y += 1.76;
    S.light.position.z += jump ? .68 : 1.58;
    S.light.color.set(hit ? mint : S.boss ? '#ff7429' : pink);
    S.light.intensity = jump ? .65 : hit ? 22 : 5 + 2 * Math.cos(t * Math.PI * 4);
    S.tracks.forEach((m, i) => {
      const bad = attack && S.danger.includes(i);
      m.material.color.set(bad ? '#ff2147' : attack || mode === 'counter' ? mint : '#6d4b9b');
      m.material.color.multiplyScalar(bad ? 1 + charge : i === S.lane ? 1 : .45);
    });
    S.wave.visible = hit;
    if (hit) {
      S.wave.position.set(lerp(x, actor.position.x, f), 1.22, lerp(4.1, -2, f));
      S.wave.scale.setScalar(.14 + 1.55 * f);
    }
  }
  return { rig, crowd, dance, build, show };
})();
