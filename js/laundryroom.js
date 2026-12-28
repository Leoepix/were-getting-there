/* The overnight room. All meshes, lamps and printed panels belong to this
   playthrough; the street's sky, headlights and weather stay outside. */
'use strict';
const LaundryRoom = (() => {
  const ink = '#112632', paint = '#467979', steel = '#8ea9ab', black = '#0c171f',
    ivory = '#d4d8ca', gold = '#ffb52e', mint = '#85ffe0';
  function board(S, text, x, y, z, ry, w, h, bg = ink, fg = ivory, glow = .56) {
    const tex = signTex(text, { bg, ink: fg, center: true, h: 128, w: Math.round(128 * w / h) });
    const p = panel(tex, w, h, glow);
    p.position.set(x, y, z); p.rotation.y = ry; S.g.add(p);
    return p;
  }
  function floor(S) {
    const tex = canvasTex(1536, 1920, g => {
      const rng = new RNG(113);
      g.fillStyle = '#33434b'; g.fillRect(0, 0, 1536, 1920);
      for (let i = 0; i < 24; i++) for (let j = 0; j < 30; j++) {
        g.fillStyle = (i + j) % 2 ? '#687f84' : '#859695';
        g.fillRect(i * 64, j * 64, 63, 63);
        g.fillStyle = 'rgba(1,20,34,' + rng.r(0, .13) + ')';
        g.fillRect(i * 64, j * 64, 63, 63);
      }
      for (let i = 0; i < 34000; i++) {
        g.fillStyle = i % 2 ? '#16283640' : '#f0ffed25';
        g.fillRect(rng.r(0, 1536), rng.r(0, 1920), rng.r(1, 3), 2);
      }
      g.translate(768, 960); g.scale(64, 64);
      // Contact shadows under the machine rows, flaking aisle paint and van bay.
      for (const r of Laundry.islands) for (let i = .1; i <= 1.1; i += .1) {
        g.fillStyle = '#0013211e';
        g.fillRect(r.x - r.w - i, r.z - r.d - i, 2 * (r.w + i), 2 * (r.d + i));
      }
      g.fillStyle = '#123839c9'; g.fillRect(-2.8, 10, 5.6, 4);
      g.fillStyle = '#ffce59'; g.fillRect(-2.8, 10, 5.6, .13);
      for (const side of [-1, 1]) {
        g.fillStyle = '#ffce59'; g.fillRect(side * 2.73 - .07, 10, .14, 4);
        g.fillStyle = '#eedbaca0'; g.fillRect(side * 2.77, -11, .07, 20);
      }
      g.fillStyle = '#eef7d9bb';
      for (let z = -8; z <= 11; z += 3) {
        g.beginPath();
        for (const [x, dz] of [[-1, -.42], [0, 0], [1, -.42], [1, -.16], [0, .32], [-1, -.16]]) g.lineTo(x, z + dz);
        g.fill();
      }
    });
    const mat = new T3.MeshStandardMaterial({ map: tex, roughness: .39, metalness: .13 });
    mat.userData.own = true;
    const mesh = new T3.Mesh(new T3.PlaneGeometry(24, 30), mat);
    mesh.rotation.x = -Math.PI / 2; S.g.add(mesh);
  }

  // Draw all fixed fittings into one batch. Positive local Z is the door face.
  function washer(g, x, z, ry, color, tall) {
    g.base = new T3.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const h = tall ? 2.22 : 1.82, width = tall ? 1.72 : 1.56;
    g.bx(0, 0, 0, width, h, 1.01, ink);
    g.bx(0, .1, .03, width - .042, h - .14, 1, tall ? ivory : '#799699');
    g.bx(0, h - .42, .54, width - .06, .35, .05, color);
    g.box(.31, h - .25, .577, .48, .2, .035, black);
    for (let i = 0; i < 3; i++) g.box(.18 + i * .13, h - .25, .597, .074, .066, .015, i ? mint : gold, { glow: .65 });
    g.rod(V3(-.45, h - .25, .54), V3(-.45, h - .25, .66), .11, ink, { t: 'cyl' });
    const y = tall ? .97 : .8, r = tall ? .64 : .51;
    for (const [dz, f, c] of [[.56, 1, ink], [.59, .93, steel], [.62, .8, black], [.63, .66, '#1c3442']])
      g.rod(V3(0, y, .51), V3(0, y, dz), r * f, c, { t: 'cyl24' });
    g.add('torusT', 0, y, .634, r * .7, r * .7, .26, '#465760');
    g.add('ico', -.16, y + .16, .64, .13, .034, .012, '#aecacb', { rz: .65 });
    g.box(r * .9, y, .64, .085, .29, .085, ivory);
    for (let i = 0; i < 3; i++) g.box(-.47, .17 + i * .045, .537, .37, .024, .02, ink);
    g.base = null;
  }
  function shell(S, g) {
    floor(S);
    g.box(0, 4.92, 0, 24, .18, 30, '#27343f');
    for (let z = -14; z < 15; z += 2) g.box(0, 4.8, z, 24, .085, .065, ink);
    for (let x = -10; x <= 10; x += 2) g.box(x, 4.8, 0, .065, .085, 30, ink);
    for (const s of [-1, 1]) {
      for (const [y, h, c] of [[1.2, 2.4, paint], [2.47, .14, gold], [3.7, 2.4, '#8d9998']]) {
        g.box(12 * s, y, 0, .13, h, 30, c);
        g.box(0, y, 15 * s, 24, h, .13, c);
      }
      for (let j = 0; j < 3; j++) {
        const x = s * (10.7 + j * .32);
        g.rod(V3(x, 4.24, -15), V3(x, 4.24, 15), .115, j ? steel : '#ac5734');
        for (let z = -13; z <= 13; z += 4) g.box(x, 4.24, z, .25, .25, .12, ink);
      }
      for (let z = -13.5; z <= 13.5; z += 2.7) {
        g.box(s * 11.77, 1.17, z, .4, 2.32, 2.67, '#53646b');
        for (let j = 0; j < 4; j++) g.box(s * 11.53, 1.8 + .08 * j, z, .04, .035, 2.13, ink);
      }
      for (const z of [-10, -1, 8]) {
        const x = s * 4.65;
        for (const u of [-1.45, 1.45]) g.cyl(x + u, 4.17, z, .025, .65, steel);
        g.box(x, 4.13, z, 4.08, .16, .65, ink);
        for (const d of [-.16, .16]) g.box(x, 4.02, z + d, 3.88, .08, .09, '#cdfff3', { glow: 3 });
      }
    }
    // Shutter at the end of the centre aisle, behind the sleeping Attendant.
    g.box(0, 1.8, -14.83, 6.25, 3.6, .2, black);
    for (let i = 0; i < 19; i++) g.box(0, .12 + i * .17, -14.7, 5.8, .15, .1, '#354849');
    board(S, 'STAFF ONLY', 0, 3.7, -14.55, 0, 4.65, .8, '#762e27');
    for (const x of [-2.9, 2.9]) g.box(x, 1.86, -14.61, .09, 3.34, .1, '#ff5833', { glow: 2 });
    for (const [x, a, b] of [[-6.6, 'LOST SOCKS', 'Ask Greg.'], [6.6, 'MISSING', 'Greg']]) {
      g.box(x, 2.2, -14.88, 3, 3.1, .05, '#dfd3aa');
      board(S, a, x, 3.24, -14.8, 0, 2.87, .69, '#993e31');
      board(S, b, x, 1.13, -14.8, 0, 2.87, .65, '#dfd3aa', ink, .22);
      if (x < 0) {
        g.box(x, 2.29, -14.8, .52, .94, .05, paint); g.box(x - .18, 1.94, -14.8, .88, .33, .05, paint);
        g.box(x, 2.64, -14.74, .54, .09, .03, gold);
      } else {
        g.box(x, 2.2, -14.8, 1.22, 1.18, .04, ink);
        g.add('torus', x, 2.15, -14.74, .38, .38, .2, steel); g.sph(x, 2.15, -14.73, .105, '#ed472d');
      }
    }
    for (const r of Laundry.islands) {
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++)
        washer(g, r.x + s * .45, r.z + (j - 1.5) * 1.59, s * Math.PI / 2, ink, false);
      g.box(r.x, 1.85, r.z, 2.11, .09, 6.4, steel);
      for (const s of [-1, 1]) {
        const z = r.z + s * 3.2;
        g.box(r.x, .96, z, 2.1, 1.82, .04, paint);
        for (let i = 0; i < 6; i++) g.box(r.x, .29 + .09 * i, z + s * .025, 1.45, .045, .02, ink);
        board(S, '25¢', r.x, 1.35, z + s * .04, s < 0 ? Math.PI : 0, 1.35, .64, paint);
      }
      for (let j = 0; j < 3; j++) {
        const z = r.z - 1.3 + .29 * j;
        g.bx(r.x, 1.88, z, .18, .27 + j * .04, .22, [gold, ivory, '#62959b'][j]);
        g.cyl(r.x, 2.15 + j * .04, z, .072, .09, ink);
      }
    }
    for (const b of Laundry.banks) {
      const s = Math.sign(b.x), ry = -s * Math.PI / 2;
      for (let j = -1; j <= 1; j++) washer(g, s * 11.45, b.z + j * 1.74, ry, b.color, true);
      board(S, b.code + '  /  ' + b.name.toUpperCase(), 11.45 * s, 2.99, b.z, ry, 5.22, .94, b.color, black);
      g.box(s * 11.61, 2.99, b.z, .25, 1.06, 5.36, ink);
      g.box(s * 11.39, 3.58, b.z, .14, .045, 5.22, b.color, { glow: 1 });
    }
  }

  function loadingBay(S, g) {
    // Back of a delivery van in a recessed bay, both doors swung open.
    g.box(0, 1.82, 14.8, 7.7, 3.75, .21, black);
    g.box(0, 1.55, 14.28, 4.35, 2.82, 1.45, ivory);
    g.box(0, 1.63, 13.54, 3.49, 2.28, .12, ink);
    g.box(0, .31, 13.43, 4.55, .26, .39, black);
    for (const s of [-1, 1]) {
      g.box(1.89 * s, .91, 13.48, .22, .75, .18, '#ff3824', { glow: 2.2 });
      g.box(1.54 * s, .19, 13.94, .48, .42, .79, black);
      g.box(2.92 * s, 1.6, 13.42, 1.49, 2.49, .16, ivory, { ry: .18 * s });
      g.box(2.91 * s, 2.1, 13.3, 1.23, 1, .16, '#27465a', { ry: .18 * s });
      g.box(2.91 * s, 1.25, 13.28, 1.43, .21, .08, paint, { ry: .18 * s });
      const x = 7.5 * s;
      g.bx(x, 0, 13.83, 1.36, 1.19, 1.14, ink);
      g.box(x, 1.19, 13.83, 1.49, .13, 1.25, paint);
      g.cyl(x, 1.24, 13.8, .58, .12, black);
      g.dome(x, 1.36, 13.8, .51, gold);
      g.cyl(x, 1.79, 13.8, .11, .23, steel);
      board(S, (s === 1 ? 'EAST' : 'WEST') + ' BELL', x, 2.75, 14.86, Math.PI, 3.8, .86, gold, black);
    }
    board(S, 'LOAD HERE', 0, 3.32, 13.47, Math.PI, 4.46, .73, ink, mint, 1.2);
    board(S, 'FRANKFORD', 0, 2.4, 13.45, Math.PI, 2.41, .48, paint);
  }
  function bag(S) {
    const g = new GB();
    g.add('ico', 0, .38, 0, .39, .45, .39, ivory, { jit: .28 });
    g.cone(0, .67, 0, .28, .28, ivory); g.cyl(0, .85, 0, .13, .08, ink);
    g.add('cone', 0, .97, 0, .19, .21, .19, gold, { rx: Math.PI });
    g.cyl(0, .4, 0, .403, .19, paint);
    const m = g.mesh(S.mat, false); S.g.add(m); return m;
  }
  function build(S) {
    Snd.quiet = true; UI.say();
    S.street = { position: W.cam.position.clone(), rotation: W.cam.rotation.clone() };
    const room = W.miniScene = new T3.Scene();
    room.fog = new T3.FogExp2('#182c38', .032);
    room.add(S.g); S.mat = makeVC({ roughness: .56 });
    const g = new GB();
    shell(S, g); loadingBay(S, g);
    S.g.add(g.mesh(S.mat, false));
    S.rig = LaundryAttendant.build(S.g, S.mat);
    const shadow = canvasTex(128, 128, c => {
      const a = c.createRadialGradient(64, 64, 8, 64, 64, 64);
      a.addColorStop(0, '#061017db'); a.addColorStop(1, '#00101000');
      c.fillStyle = a; c.fillRect(0, 0, 128, 128);
    });
    const matte = new T3.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false });
    matte.userData.own = true;
    S.shadow = new T3.Mesh(new T3.PlaneGeometry(2.6, 2.1), matte);
    S.shadow.rotation.x = -Math.PI / 2; S.g.add(S.shadow);
    S.bag = bag(S); S.loads = [-1, 0, 1].map(x => {
      const m = bag(S); m.position.set(x, .52, 13.27); return m;
    });
    const ring = new GB();
    ring.add('torusT', 0, 0, 0, .73, .73, .82, mint, { glow: 2 });
    S.ring = ring.mesh(S.mat, false); S.g.add(S.ring);
    S.g.add(new T3.HemisphereLight('#b7d5e1', '#4d8790', .7));
    const point = (x, y, z, color, power, range) => {
      const l = new T3.PointLight(color, power, range, 1.75);
      l.position.set(x, y, z); S.g.add(l); return l;
    };
    for (const z of [-9, -.75, 7.75]) point(0, 3.85, z, '#c6fffa', 26, 13);
    point(0, 3.26, -13.6, '#ff583b', 7, 6);
    S.exitLamp = point(0, 3.15, 12.2, '#ffbc67', 10, 7);
    S.beacon = point(0, 2, 0, mint, 18, 7);
    S.alarm = point(0, 2.6, 0, '#ff3b20', 0, 9);
    S.torch = new T3.SpotLight('#ffefd3', 3.5, 16, .7, .74, .55);
    S.g.add(S.torch, S.torch.target);
    S.eyeLight = point(0, 0, 0, '#ff4319', 3, 4);
    Gfx.adopt(S.g);
    view(S);
  }

  function view(S) {
    const m = S.hunter, root = S.rig.root, caught = !!S.hit;
    const t = S.t, b = Laundry.target(S), side = Math.sign(b.x);
    const bank = !S.carry && !S.drop && S.done < 3;
    cam3(S.x, 1.64 + .024 * Math.sin(S.gait * 2.2), S.z, S.yaw, caught ? .16 : S.pitch);
    S.torch.intensity = caught ? .4 : 3.5;
    S.torch.position.copy(W.cam.position); S.torch.position.y -= .21;
    W.cam.getWorldDirection(S.torch.target.position).multiplyScalar(6).add(W.cam.position);
    // Frame the catch without moving the player or exposing the other side of a wall.
    if (caught) {
      const yaw = Math.atan2(m.x - S.x, m.z - S.z);
      root.position.set(S.x + Math.sin(yaw) * 1.84, 0, S.z + Math.cos(yaw) * 1.84);
      root.rotation.y = Math.PI + yaw; W.cam.rotation.y = yaw + Math.PI;
      S.torch.target.position.copy(root.position).y = 2;
    } else {
      root.position.set(m.x, 0, m.z); root.rotation.y = m.yaw;
    }
    S.shadow.position.copy(root.position).y = .012;
    LaundryAttendant.pose(S.rig, t, m.gait, S.state);
    S.eyeLight.position.copy(root.position).add(V3(.81 * Math.sin(root.rotation.y), 1.92, .81 * Math.cos(root.rotation.y)));
    S.eyeLight.intensity = S.t < 7 ? .05 : S.rush || caught ? .9 : .36;
    S.ring.visible = bank;
    S.ring.position.set(side * 10.73, .97, b.z); S.ring.rotation.y = Math.PI / 2;
    S.ring.scale.setScalar(1 + .025 * Math.sin(t * 5));
    S.beacon.position.set(bank ? side * 9.3 : b.x, S.drop ? .94 : 2, b.z);
    S.beacon.color.set(bank ? b.color : mint);
    S.beacon.intensity = 5 + 1.8 * Math.sin(t * 4);
    S.exitLamp.color.set(S.done === 3 ? mint : '#ffbc67');
    S.alarm.position.set(S.x, 3.15, S.z);
    S.alarm.intensity = S.phase === 'still' || caught ? 15 : S.rush ? 8 : 0;
    if (S.lure) { S.alarm.position.set(S.bell.x, 2.1, 13); S.alarm.intensity = 16; }
    S.alarm.color.set(S.lure ? gold : '#ff3b20');
    S.loads.forEach((a, i) => { a.visible = S.done > i; });
    S.bag.visible = !!S.drop || S.carry;
    if (S.drop) { S.bag.position.set(b.x, 0, b.z); S.bag.scale.setScalar(1); }
    if (S.carry) {
      S.bag.scale.setScalar(.39);
      S.bag.position.set(.49, -.61 + .016 * Math.cos(S.gait * 2), -.68)
        .applyQuaternion(W.cam.quaternion).add(W.cam.position);
    }
  }
  function end(S) {
    W.miniScene = null;
    W.cam.position.copy(S.street.position); W.cam.rotation.copy(S.street.rotation);
    if (S.audio) S.audio.room.disconnect();
    S.mat.dispose();
  }
  return { build, view, end };
})();
