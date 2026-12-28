/* Dead Air character sheets. Measurements are pixels on the 1536x1024
   turnarounds: X relative to the front centre, row downwards, Z toward us.
   The side view faces left. Each rig is converted to metres at its joints. */
'use strict';
const GuestModels = (() => {
  const black = '#17161d', leather = '#302f34', seam = '#595454', zip = '#a69d8e';
  const skin = '#dfaa91', denim = '#556e86', cream = '#e3d5bd';
  const rigs = {};

  // [row, half width, front, back, optional centre X]. A smaller exponent
  // squares the sides of sections such as the toes, hems and jacket.
  function loft(g, color, rows, n = 14, exponent = .86) {
    const base = g.g.length, c = C(color);
    const arc = x => Math.sign(x) * Math.pow(Math.abs(x), exponent);
    for (const [j, [y, w, f, b, x = 0]] of rows.entries()) {
      const start = g.g.length;
      for (let i = 0; i < n; i++) {
        const a = TAU * i / n, k = start + i, u = start + (i + 1) % n;
        g.p.push(x + w * arc(Math.sin(a)), -y, (f + b + (f - b) * arc(Math.cos(a))) / 2);
        g.g.push(.12);
        g.c.push(c.r, c.g, c.b);
        if (j) g.i.push(k - n, k, u, k - n, u, u - n);
      }
    }
    const end = g.g.length - n;
    for (let i = 2; i < n; i++) g.i.push(base, base + i - 1, base + i, end, end + i, end + i - 1);
  }

  function stitch(g, color, r, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, y, z] = points[i - 1], [u, v, w] = points[i];
      g.rod(V3(x, -y, z), V3(u, -v, w), r, color, { glow: .12 });
    }
  }

  function jacket(leor) {
    const g = new GB(), hem = leor ? 504 : 440;
    const w = leor ? 113 : 91;
    loft(g, skin, [[106, 23, 36, -30], [156, 28, 43, -27], [189, 36, 64, -44]]);
    loft(g, leather, leor ? [
      [153, 35, 31, -43], [171, 61, 50, -54], [187, 95, 67, -67], [215, 101, 77, -76],
      [265, 97, 88, -80], [351, 99, 81, -78], [435, 117, 89, -90], [462, 114, 87, -86],
      [478, 104, 79, -78], [hem, 103, 77, -76]
    ] : [
      [148, 29, 30, -36], [169, 63, 53, -57], [188, 89, 61, -61], [220, 87, 72, -65],
      [264, 89, 78, -64], [320, 79, 68, -59], [380, 91, 71, -65], [421, 91, 68, -63], [hem, 87, 65, -62]
    ], 24, .76);
    loft(g, black, leor ? [[193, 32, 72, 32], [237, 45, 85, 23], [272, 47, 92, 26],
      [355, 44, 86, 26], [448, 44, 94, 40]] :
      [[204, 37, 73, 31], [253, 43, 84, 36], [316, 43, 74, 31], [405, 51, 77, 31]], 18, .6);
    loft(g, skin, [[143, 24, 42, -16], [170, 30, 61, -15], [190, 33, 78, 3],
      [206, 31, 85, 29], [230, leor ? 15 : 35, 90, 36], [leor ? 242 : 231, leor ? 1 : 35, 89, 41]]);
    loft(g, leor ? denim : '#29272b', leor ? [[446, 39, 95, 33], [484, 44, 92, 40], [504, 90, 80, -69],
      [521, 93, 75, -73], [544, 71, 52, -49]] :
      [[398, 62, 75, -54], [445, 94, 68, -65], [487, 96, 62, -73], [517, 77, 53, -64], [531, 52, 39, -45]], 20);
    for (const s of [-1, 1]) {
      const x = w * s;
      stitch(g, zip, 1.6, ...(leor ?
        [[32 * s, 186, 65], [32 * s, 227, 84], [32 * s, 271, 90], [30 * s, 350, 84], [37 * s, 446, 89], [41 * s, hem, 77]] :
        [[30 * s, 198, 65], [40 * s, 254, 80], [35 * s, 320, 71], [43 * s, 400, 71], [51 * s, hem, 61]]));
      g.box(s * (leor ? 41 : 51), -hem, leor ? 78 : 62, 5, 12, 3, zip);
      if (leor) {
        // Oversized collar points, snaps, two utility pockets and a ribbed waist.
        g.quad([s * 35, -158, 42], [s * 69, -188, 58], [s * 89, -225, 72], [s * 30, -211, 81], '#433f42');
        stitch(g, seam, 1.5, [s * 35, 158, 44], [s * 89, 225, 73], [s * 30, 211, 82]);
        g.sph(s * 76, -216, 74, 3, zip);
        stitch(g, '#1c1c21', 3, [s * 51, 341, 77], [s * 94, 351, 50], [s * 103, 452, 55], [s * 53, 454, 88], [s * 51, 341, 77]);
        stitch(g, seam, 2, [s * 51, 355, 77], [s * 94, 365, 49]);
        g.sph(s * 84, -361, 60, 3, zip);
        stitch(g, '#44444b', 1.5, [s * 44, 473, 76], [s * 83, 473, 55], [s * 104, 473, 15]);
      } else {
        stitch(g, '#161619', 3, [s * 61, 376, 59], [s * 79, 330, 33]);
        for (let i = 0; i < 3; i++) for (const y of [407, 417]) g.sph(s * (22 + 9 * i), -y, 80 - i * 2, 1.8, zip);
      }
      // Back yoke and stitched patch pockets.
      stitch(g, seam, 1.4, [0, 236, leor ? -81 : -67], [.55 * x, 240, leor ? -72 : -59], [.87 * x, 253, -39]);
      const y = leor ? 502 : 450, z = leor ? -76 : -75;
      stitch(g, leor ? '#909698' : '#515056', 1.3,
        [s * 27, y, z], [s * 30, y + 25, z], [s * 54, y + 37, z + (leor ? 0 : 6)],
        [s * 80, y + 27, z + (leor ? 14 : 24)], [s * 78, y, z + (leor ? 14 : 22)], [s * 27, y, z]);
    }
    if (leor) {
      stitch(g, '#454343', 1.3, [0, 236, -80], [0, 350, -80], [0, 435, -92], [0, 501, -79]);
    } else {
      g.box(0, -413, 76, 89, 26, 5, black);
      stitch(g, zip, 2.2, [-15, 401, 81], [15, 401, 81], [15, 425, 81], [-15, 425, 81], [-15, 401, 81]);
      g.box(-9, -413, 83, 18, 3, 3, zip);
    }
    return g;
  }

  function leg(leor, s) {
    const g = new GB(), x = s * (leor ? 49 : 61), sole = leor ? cream : '#111116', foot = leor ? 950 : 964;
    const cloth = leor ? denim : '#29272b';
    loft(g, cloth, [
      [leor ? 482 : 460, 37, 44, -47, 43 * s], [520, 49, 67, -70, 48 * s],
      [579, 45, 62, -64, 49 * s], [650, 39, 52, -53, x], [679, 36, 49, -44, x],
      [700, 37, 48, -47, x], [725, 34, 39, -53, x], [782, 34, 34, -55, x],
      [842, 33, 37, -49, x], [874, 36, 43, -50, x], [887, 35, 36, -47, x],
      [899, 33, 39, -47, x], [leor ? 916 : 904, 29, 34, -46, x]
    ]);
    stitch(g, leor ? '#8498aa' : '#414143', 1.15, [93 * s, 545, 15], [x + 37 * s, 675, 10], [x + 33 * s, 780, 5], [x + 34 * s, 893, 5]);
    const y = foot - 15;
    loft(g, black, [[890, 23, 37, -41, x], [915, 26, 49, -45, x],
      [y - 12, 29, 89, -47, x], [y - 5, 29, 96, -47, x], [y + 1, 29, 96, -47, x]], 16, .71);
    loft(g, sole, [[y, 30, 97, -50, x], [foot - 4, 31, 99, -51, x], [foot, 29, 97, -49, x]], 16, .6);
    if (leor) {
      for (let i = 0; i < 3; i++) for (const d of [-1, 1])
        stitch(g, cream, 1.7, [x + d * 15, 907 + i * 6, 51 + i * 12], [x - d * 15, 913 + i * 6, 63 + i * 12]);
      if (s < 0) for (const d of [-1, 1])
        g.add('torus', x + d * 6, -534, 68, 5, 8, 6, '#dfac6c', { rz: d * .66 });
    } else {
      for (let i = 0; i < 6; i++) g.box(x, -960, i * 22 - 30, 55, 8, 15, '#121113');
    }
    return g;
  }

  function arm(leor, s) {
    const g = new GB(), cuff = leor ? 493 : 462, hand = (leor ? 183 : 176) * s;
    loft(g, leather, (leor ? [
      [183, 8, 16, -22, 79], [206, 32, 41, -55, 95], [266, 39, 50, -68, 115],
      [355, 39, 48, -64, 143], [408, 36, 47, -43, 164], [429, 32, 40, -45, 167],
      [446, 37, 45, -37, 168], [464, 30, 38, -29, 174], [476, 17, 34, -17, 181], [493, 16, 35, -15, 183]
    ] : [
      [169, 5, 12, -10, 65], [193, 24, 31, -47, 87], [245, 30, 34, -53, 99],
      [328, 27, 34, -32, 125], [364, 29, 35, -26, 135], [412, 23, 35, -20, 154], [462, 18, 36, -8, 171]
    ]).map(([y, w, f, b, x]) => [y, w, f, b, s * x]));
    if (!leor) {
      stitch(g, zip, 1.8, [174 * s, 411, 20], [188 * s, 455, 20]);
      if (s < 0) for (let i = 0; i < 10; i++) {
        const a = TAU * i / 10;
        g.sph(hand + 17 * Math.cos(a), -465, 15 + 20 * Math.sin(a), 3.5, i % 2 ? '#649985' : '#cfa85d');
      }
    } else stitch(g, seam, 1.4, [73 * s, 213, 32], [96 * s, 237, 50], [148 * s, 253, 5]);
    loft(g, skin, [[cuff - 7, 12, 27, -4, hand], [cuff + 26, 17, 41, -6, hand + s * 4],
      [cuff + 44, 12, 38, -4, hand + s * 7]], 10);
    for (let i = 0; i < 4; i++) {
      const z = 31 - 10 * i, u = hand + s * (10 - i * 3), l = cuff + (leor ? 77 : 86) - Math.abs(i - 1) * 4;
      stitch(g, skin, 5, [u, cuff + 38, z], [u + s * 3, l - 12, z], [u - 3 * s, l, z]);
      g.add('ico0', u + 2 * s, -l + 4, z, 3, 5, 3, black);
    }
    stitch(g, skin, 6, [hand - s * 6, cuff + 18, 33], [hand - s * 14, cuff + 44, 40]);
    g.sph(hand - s * 14, -cuff - 44, 40, 4.2, black);
    return g;
  }

  function hair(g, leor, eye) {
    const base = leor ? '#241e20' : '#bea178', lit = leor ? '#3c3130' : '#e3c692';
    const low = leor ? '#1c181d' : '#927453';
    loft(g, base, [[20, 12, 10, -24], [26, 31, 29, -44], [43, 45, 45, -63],
      [60, 50, 56, -68], [eye - 22, 51, 55, -69], [eye, 55, 8, -74],
      [eye + 44, leor ? 54 : 50, -10, -63], [eye + 54, 42, -18, -43]], 20, 1);
    // Ribbons from crown to nape, fuller on the sides of the bob.
    for (let i = 0; i <= 16; i++) {
      const a = (i - 8) * .244, s = Math.sin(a), z = -Math.cos(a), d = Math.sin(i * 4.7);
      const rows = [];
      for (let j = 0; j <= 9; j++) {
        const q = j / 9, curl = leor ? Math.sin(j * 2.4 + i * .77) * q * 8 : 1.5 * d;
        const reach = leor ? 131 + d * 5 : 224 + d * 11 - 64 * Math.abs(s);
        const y = 22 + q * reach, round = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - q * 3), 2)));
        const x = s * (leor ? 44 + 17 * q : 40 + 6 * q) * round + curl;
        const depth = (z * (leor ? 58 : 50) - 12) * round - (leor ? 0 : 30 * q);
        const width = j === 9 ? 2 : j ? 11 + 2 * d : 5;
        rows.push([y, width, depth + width, depth - width, x]);
      }
      loft(g, i % 3 ? base : i % 2 ? lit : low, rows, 8, 1);
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = (41 + i * 5) * s;
        loft(g, i === 1 ? lit : base, leor ? [
          [42, 10, 26, -6, x * .68], [68, 13, 42, 7, x], [83, 14, 35, 2, x + s * 5],
          [96, 12, 27, 4, x - s * 3], [117, 13, 36, 1, x + s * 6], [135, 11, 28, 4, x],
          [151 - 3 * i, 3, 22, 17, x - 6 * s]
        ] : [
          [41, 10, 32, 5, x * .66], [70, 9, 41, 8, x], [123, 9, 39, 16, x],
          [162, 8, 52, 31, x + 2 * s], [187, 7, 65, 45, x + s * (4 + i * 2)],
          [226 - 10 * i + s * 3, 1, 74, 70, x + s * (10 + i * 3)]
        ], 8, 1);
      }
      for (let i = 0; i < 5; i++) {
        const x = s * (3 + 8 * i);
        loft(g, i % 2 ? base : lit, [
          [22, 3, 9, -1, .2 * x], [37, 7, 47 - i, 23, .6 * x],
          [53, 7, 58 - i * 2, 39 - i * 3, x], [eye - (leor ? 21 : 15) + i, 5, 60 - i * 3, 45 - i * 3, x + s],
          [eye - (leor ? 17 : 11) + Math.sin(i * 2) * 3, 1, 57 - i * 3, 54 - i * 3, x + i * s]
        ], 8);
      }
    }
  }

  function head(leor, eye) {
    const g = new GB(), ink = '#281c20';
    loft(g, skin, [
      [34, 26, 34, -33], [eye - 19, 41, 53, -42], [eye + 4, leor ? 39 : 37, 55, -44],
      [eye + 17, 35, 55, -37], [eye + 37, 27, 53, -21], [eye + 51, leor ? 16 : 13, 46, 14], [eye + 55, 8, 42, 29]
    ], 24, .86);
    for (const s of [-1, 1]) {
      const x = s * 15.5;
      g.add('ico', x, -eye, 51, 11, leor ? 5.3 : 6.1, 3.1, ink, { rz: s * .16, ry: s * .3 });
      g.add('ico', x, -eye - 1.1, 52.5, 9.4, 4.1, 2.4, '#eadace', { rz: s * .16, ry: s * .3 });
      g.sph(x, -eye - 1, 54, 4.1, leor ? '#524034' : '#505f5b');
      g.sph(x, -eye - 1, 56.8, 2.4, '#120f12');
      g.sph(x - 1.3, -eye + .3, 58.9, 1.1, '#fff', { glow: 1 });
      stitch(g, leor ? ink : '#61453c', 2.2, [6 * s, eye - 9, 55], [18 * s, eye - 13, 52], [29 * s, eye - 11, 43]);
      if (leor) {
        g.add('torusT', s * 17, -eye - 4, 62, 15.8, 13, 14, '#8d8376', { ry: s * .18 });
        stitch(g, zip, 1, [s * 32, eye - 1, 59], [s * 41, eye - 3, 12]);
      }
    }
    if (leor) stitch(g, zip, 1.4, [-4, eye, 65], [0, eye - 2, 66], [4, eye, 65]);
    loft(g, '#d19881', [[eye - 8, 2, 55, 48], [eye + 12, 4, 65, 49], [eye + 18, 6, 68, 50], [eye + 21, 5, 60, 50]], 10);
    g.add('ico', 0, -eye - 35, 54, 12, leor ? 3.4 : 4, 2.6, leor ? '#a44f52' : '#aa5759');
    stitch(g, '#682f39', 1, [-13, eye + 34, 53], [0, eye + 34.5, 57], [13, eye + 34, 53]);
    hair(g, leor, eye);
    return g;
  }

  // A projected face for the scare. Keep the silhouette and hair visible.
  function mask(leor, eye) {
    const g = new GB(), light = leor ? '#ff4189' : '#ff882b';
    g.add('sph', 0, -eye - 10, 43, 42, 51, 27, black);
    for (const s of [-1, 1]) {
      const x = 17 * s;
      g.add('ico', x, -eye, 67, 16, 14, 6, '#04020a');
      if (leor) {
        g.add('torus', x, -eye, 74, 12, 11, 5, light, { glow: 1.6 });
        g.sph(x, -eye, 76, 3, '#fff5e4', { glow: 2 });
      } else {
        for (let i = -2; i <= 2; i++) g.box(x + i * 5, -eye, 74, 3.5, 21 - 6 * Math.abs(i), 3, i ? light : cream, { glow: 1.7 });
      }
      for (let j = -4; j <= 4; j++) {
        const y = -eye - 32 + s * 10 + .74 * j * j;
        g.add('cone4', j * 6, y, 70 - .42 * j * j, 4.3, 17 + 5 * (j % 2), 4, leor ? cream : '#ffce74', { rx: s > 0 ? Math.PI : 0, glow: .95 });
      }
    }
    return g;
  }

  function build(leor) {
    const bottom = leor ? 950 : 964, eye = leor ? 98 : 81, scale = 1.8 / (bottom - 20);
    function part(g, x = 0, y = bottom) {
      const geo = g.geo();
      geo.deleteAttribute('normal');
      geo.computeVertexNormals();
      geo.translate(-x, y, 0).scale(scale, scale, scale);
      geo.userData.shared = true;
      const mesh = new T3.Mesh(geo, MAT.vc);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.set(x * scale, (bottom - y) * scale, 0);
      return mesh;
    }
    const face = part(head(leor, eye), 0, eye), veil = part(mask(leor, eye), 0, eye);
    veil.position.set(0, 0, 0);
    veil.castShadow = false;
    face.add(veil);
    const parts = new T3.Group();
    parts.add(part(jacket(leor)), face);
    for (const s of [-1, 1]) parts.add(part(arm(leor, s), s * 92, leor ? 217 : 202));
    for (const s of [-1, 1]) parts.add(part(leg(leor, s), s * 47, 505));
    return parts;
  }

  function make(id) {
    const leor = id === 'leor';
    const m = (rigs[id] || (rigs[id] = build(leor))).clone();
    const [, face, left, right, legL, legR] = m.children;
    m.userData.guest = { face, veil: face.children[0], arms: [left, right], legs: [legL, legR], leor, eye: face.position.y, stride: 0 };
    pose(m, 0);
    return m;
  }

  function pose(m, t, scare = 0, hit = 0) {
    const rig = m.userData.guest, { face, veil, arms, legs, leor, eye } = rig;
    const beat = Math.sin(t * (leor ? 6 : 4.8));
    face.position.set(0, eye + beat * .007, .036 * scare - .034 * hit);
    face.rotation.set(.048 * beat - .33 * hit, .09 * Math.sin(t * 2), (leor ? -1 : 1) * (.023 + .19 * scare) + .036 * beat);
    face.scale.setScalar(1 + .32 * scare);
    veil.visible = scare > .13;
    veil.scale.y = .95 + scare * .13 + .04 * Math.sin(t * 32);
    // Only moving actors take steps. Echoes and the guest in the woods stay planted.
    const p = m.parent?.position;
    if (p) {
      const d = Math.hypot(p.x - (rig.x ?? p.x), p.z - (rig.z ?? p.z));
      rig.x = p.x;
      rig.z = p.z;
      if (d < 1) rig.stride += d * 3.8;
      rig.swing = (rig.swing || 0) * .72 + (d > .001 && d < 1 ? .12 : 0);
    }
    const step = (rig.swing || 0) * Math.sin(rig.stride);
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1;
      legs[i].rotation.x = s * step;
      arms[i].rotation.set(-.06 + s * (.13 * beat - step) - 1.43 * scare + .48 * hit, 0, s * (.044 * beat + .54 * scare));
    }
  }
  return { make, pose };
})();
