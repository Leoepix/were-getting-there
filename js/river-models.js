/* River fleet. Static detail is batched, only moving assemblies get pivots. */
'use strict';
const RiverModels = (() => {
  const iron = '#354252', sill = '#182434', white = '#eff4ed', steel = '#8798a9', brass = '#e7b359';
  const sides = [-1, 1], light = { glow: 1.55 };
  function pivot(parent, x, y, z) {
    const m = new T3.Group();
    parent.add(m); m.position.set(x, y, z);
    return m;
  }
  function mount(root, y, z, count, color) {
    const ring = pivot(root, 0, y, z), gun = pivot(ring, 0, .91, -.8);
    const b = new GB(), c = new GB();
    b.cyl(0, 0, 0, 1.37, .45, iron, { hi: 1 });
    b.box(0, .8, .15, 2.8, 1.05, 2.55, color);
    b.box(0, 1.29, -.06, 2.89, .16, 2.31, steel, { rx: -.08 });
    b.box(0, 1.08, -1.1, 2.78, .68, .35, iron, { rx: -.42 });
    for (const s of sides) {
      b.box(s * 1.4, .84, .32, .16, .51, 1.64, iron);
      b.cyl(s * .94, 1.36, .65, .24, .16, sill);
    }
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * .79;
      for (const [a, d, r, col] of [[.1, .89, .27, sill], [.75, 2.1, .194, iron], [2.1, 4.65, .133, steel],
        [2.12, 2.3, .166, white], [4.43, 4.78, .157, iron], [4.78, 4.8, .112, '#090f14']])
        c.rod(V3(x, 0, -a), V3(x, 0, -d), r, col, { t: 'cyl' });
    }
    ring.add(b.mesh()); gun.add(c.mesh(MAT.shiny));
    return { ring, gun, count };
  }
  function ship(foe, escort = false) {
    const root = new T3.Group(), g = new GB(), paint = foe ? '#626f82' : '#8399a4';
    const band = foe ? '#dc4939' : '#00adba', deck = foe ? '#795e54' : '#536770';
    // Waterline, armour belt, flared bow and sheer deck. Stations run bow to stern.
    const frames = [[-22, .025, 2.5], [-19, 1.15, 2.02], [-14, 2.34, 1.72], [-9, 3.02, 1.67],
      [-5, 3.26, 1.67], [7, 3.24, 1.67], [13, 2.88, 1.55], [17, 2.42, 1.45], [19, 1.85, 1.44]];
    const layers = [[-1.7, .59, '#913433'], [.14, .89, sill], [.38, .92, paint], [1.19, .989, iron],
      [1.3, 1, paint], [1.56, 1, band], [1.67, 1.01]];
    const pt = ([z, w, h], s, l) => [w * s * l[1], l[0] + (h - 1.67) * clamp(l[0] / 1.67), z];
    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1], b = frames[i], top = layers.at(-1);
      for (const s of sides) {
        for (let j = 1; j < layers.length; j++) {
          const u = layers[j - 1], v = layers[j];
          const q = [pt(a, s, u), pt(a, s, v), pt(b, s, v), pt(b, s, u)];
          g.quad(...(s < 0 ? q.reverse() : q), u[2]);
        }
        const A = V3(...pt(a, s, top)), B = V3(...pt(b, s, top));
        for (let k = 0; k <= 3; k++) {
          const p = A.clone().lerp(B, k / 3);
          g.rod(p, p.clone().add(V3(0, .47, 0)), .025, steel);
        }
        for (const y of [.23, .46]) g.rod(A.clone().add(V3(0, y)), B.clone().add(V3(0, y)), .023, steel);
      }
      g.quad(pt(a, -1, top), pt(b, -1, top), pt(b, 1, top), pt(a, 1, top), deck);
    }
    g.box(0, .1, 19, 3.68, 2.67, .08, paint);
    g.box(0, 1.05, 19.06, 3.6, .25, .05, band);
    for (const s of sides) {
      for (let z = -7; z <= 9; z += 1.35) g.box(s * 3.18, 1.02, z, .06, .17, .32, sill);
      g.rod(V3(s * .4, 2.24, -19.5), V3(s * 1.2, 1.83, -14), .079, iron);
      g.cyl(s * 1.2, 1.75, -14.2, .31, .37, iron);
      for (const z of [-5.9, 3, 9.4, 14.4]) {
        const x = s * (z > 12 ? 2 : 2.58);
        g.cyl(x, 1.55, z, .17, .36, sill);
        g.cyl(x, 1.9, z, .23, .055, white);
      }
      // Stowed cutters, life rings, davits and angled canister racks.
      g.add('sph', s * 2.48, 2.4, 2.8, .46, .36, 1.89, '#ea7543');
      g.add('sph', s * 2.48, 2.53, 2.8, .39, .3, 1.53, white);
      for (let k = 0; k < 4; k++) {
        g.rod(V3(s * .99, 2, 5.8 + k * .63), V3(s * 2.87, 3.48, 5.8 + k * .63), .29, iron, { t: 'cyl' });
        g.rod(V3(s * 2.71, 3.34, 5.8 + k * .63), V3(s * 2.82, 3.43, 5.8 + k * .63), .3, white);
      }
      for (const z of [1.42, 4.15]) g.rod(V3(s * 2.1, 1.7, z), V3(s * 2.7, 3.3, z), .066, steel);
      for (const z of [-3, 0]) g.add('torus', s * 2.16, 2.72, z, .29, .29, .35, '#ff612f', { ry: Math.PI / 2 });
    }
    // The bridge, lookout galleries, stacks, lattice mast and phased arrays.
    g.bx(0, 1.66, .7, 4.2, 1.5, 9.1, paint);
    g.bx(0, 3, -1.7, 3.26, 2.13, 4.1, steel);
    for (const y of [3.12, 5, 6.13]) g.box(0, y, -2, 4.62, .16, 4.5, white);
    g.box(0, 5.55, -2.22, 4, .99, 3.77, '#183246');
    for (let i = -4; i <= 4; i++) g.box(i * .49, 5.55, -4.12, .07, 1, .08, paint);
    for (const s of sides) {
      for (let j = 0; j < 5; j++) g.box(s * 2.02, 5.53, -3.9 + j * .8, .06, 1, .06, steel);
      g.box(s * 2.28, 5.27, -1.5, .13, .31, .3, s === 1 ? '#36ffad' : '#ff493a', light);
      g.sph(s * 1.5, 6.6, -2.9, .48, white);
      for (const k of sides) g.rod(V3(s, 6, -1.5 + k * .8), V3(s * .29, 10, -1.5 + k * .33), .091, iron);
    }
    for (const y of [7.2, 8.7, 9.9]) g.box(0, y, -1.5, 3.5 - (y - 7) * .6, .12, 1.73, steel);
    g.cyl(0, 7, -1.5, .15, 5, iron);
    g.sph(0, 12.08, -1.5, .13, '#ff3935', light);
    const dish = new GB();
    dish.box(0, 0, 0, 2.6, .82, .19, iron);
    for (let i = -5; i <= 5; i++) dish.box(i * .22, 0, -.1, .045, .8, .08, steel);
    const radar = dish.mesh(); radar.position.set(0, 10.74, -1.5); root.add(radar);
    for (const z of [1.7, 4.12]) {
      g.add('cyl', 0, 4.53, z, .76, 3.27, .93, paint, { rx: .17 });
      for (const [h, c] of [[5.31, band], [5.7, iron], [6.08, sill]]) g.add('cyl', 0, h, z + .21, .8, .4, .98, c);
    }
    g.cyl(0, 1.54, 17.7, .06, 4.3, iron);
    (foe ? [white, '#225dc5', '#e62d37'] : ['#1381c6', '#ffce31', '#1381c6']).forEach((c, i) =>
      g.box(.84, 5.45 - i * .33, 17.7, 1.68, .34, .05, c));
    g.add('torusT', 0, 1.56, 15.44, 1.86, 1.86, .26, white, { rx: Math.PI / 2 });
    for (const s of sides) g.box(s * .57, 1.57, 15.5, .15, .03, 1.88, white);
    g.box(0, 1.57, 15.5, 1.14, .03, .15, white);
    root.add(g.mesh());
    const guns = [mount(root, 1.7, -11.7, escort ? 2 : 3, paint), mount(root, 1.65, 10.3, 2, paint)];
    guns[1].ring.rotation.y = Math.PI;
    if (!escort) {
      const base = new GB(); base.cyl(0, 1.66, -6.75, 1.55, 1.76, paint);
      root.add(base.mesh()); guns.push(mount(root, 3.42, -6.75, 3, paint));
    }
    // Bow spray and broken wake, animated independently of the roll.
    const foam = new GB();
    for (const s of sides) for (let j = 0; j < 30; j++) {
      const z = -19 + j * 1.61, w = Math.min(3.25, (z + 22) * .3) + Math.max(0, z + 14) * .105;
      foam.add('ico0', s * (w + .26 * Math.sin(j * 4)), 0, z, .28 + .4 * hash2(j, s), .17, 1.35,
        j % 3 ? '#add6d8' : '#e6f5fb', { glow: .32 });
    }
    const wake = foam.mesh(MAT.vc, false); root.add(wake);
    return { root, radar, guns, wake };
  }
  // Group the crowd by outfit. All the shore spectators together cost just
  // six draw calls. Keep the gaps by the gun and the quay open.
  function volunteers(S) {
    const bank = new T3.Group(), colors = ['#16636b','#cc343d','#ec7737','#4684bc','#f4e8d6','#203858'];
    S.shore.root.add(bank);
    const rng = new RNG(817), transform = new T3.Object3D();
    for (let i = 0; i < colors.length; i++) {
      const m = kitPerson({ seed: i + 74, shirt: colors[i], lod: 1, pose: i % 2 ? 'cheer' : 'wave' });
      const crowd = new T3.InstancedMesh(m.geometry, m.material, 28);
      for (let k = 0; k < crowd.count; k++) {
        const j = k * colors.length + i, row = Math.floor(j / 42);
        const z = j % 42 - 21 + rng.r(-.22,.22), x = -2.5 - row * .86 - (Math.abs(z) < 5 ? 2 : 0);
        transform.position.set(x, RiverQuest.ground(RiverQuest.SITE.x+36-x, RiverQuest.SITE.z-28-z) - .15 - S.shore.root.position.y, z);
        transform.rotation.y = rng.r(1.2,2.5);
        transform.scale.setScalar(rng.r(.9,1.09)); transform.updateMatrix();
        crowd.setMatrixAt(k, transform.matrix);
      }
      bank.add(crowd);
    }
    const g = new GB();
    for (const s of sides) {
      for (let j = 0; j < 5; j++) {
        const z = s * (5.9 + j * 3.57);
        for (const w of sides) g.bx(-1.6, 0, z + w * 1.64, .11, 1.33, .11, iron);
        g.box(-1.57,.83,z,.09,.93,3.42,j % 2 ? '#13637d' : '#e2b943');
        g.box(-1.56,1.35,z,.16,.1,3.57,white);
      }
      for (const z of [s*6,s*14,s*21]) {
        g.cyl(-1.67, 0, z, .065, 5.1, steel);
        g.sph(-1.67, 5.14, z, .11, brass);
        for (let j = 0; j < 3; j++) g.box(-1.67, 4.67 - j * .46, z + 1.14, .06, .47, 2.28, j === 1 ? brass : '#1081bf');
      }
      for (let j = 0; j < 3; j++) {
        const z = s*(5.1 + j*1.2);
        g.bx(.23,0,z,1.82, .95, 1.04, '#757957');
        for (const x of [-.32,.84]) g.box(x,.47,z,.14,1,1.08,iron);
      }
    }
    bank.add(g.mesh());
    for (const [i, u] of [S.ship,...S.escorts].entries()) {
      for (const s of sides) for (const [x,y,z] of [[2.38,1.57,12.23],[1.67,1.51,16.21],[2.57,1.67,-4.29],[2.45,1.67,5]]) {
        const m = kitPerson({ seed: i*19 + 53 + s*7 + (z|0), shirt: colors[(z+24+i|0)%6], hat: 'cap', lod: 1, plain: true });
        m.scale.multiplyScalar(.62); m.rotation.y = s*2.5; m.position.set(x*s,y,z);
        u.root.add(m);
      }
    }
  }
  function missile(g, x, y, z, color) {
    g.rod(V3(x, y, z - 1.04), V3(x, y, z + 1.1), .106, white);
    g.add('cone', x, y, z - 1.28, .109, .51, .109, iron, { rx: -Math.PI / 2 });
    g.rod(V3(x, y, z - .99), V3(x, y, z - .84), .112, color);
    for (const i of [0, 1]) g.box(x, y, z + .88, .66, .05, .39, steel, { rz: i * Math.PI / 2 });
  }
  function fighter(foe) {
    const g = new GB(), root = new T3.Group(), stripe = foe ? '#e03027' : '#ffbf42', skin = foe ? '#7d8b9e' : '#516b80';
    // Elliptic fuselage sections, radome to twin exhausts.
    const rows = [[-6.8, .025, .03, -.07], [-5.2, .38, .38, 0], [-3.1, .6, .59, .03],
      [-1.7, .76, .62, .07], [.7, 1.25, .68, 0], [3.9, 1.1, .51, 0], [5, 1, .41, 0]];
    const point = ([z, w, h, y], i) => [w * Math.sin(i * TAU / 16), y + h * Math.cos(i * TAU / 16), z];
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < 16; j++) {
      const a = rows[i - 1], b = rows[i];
      g.quad(point(a, j), point(b, j), point(b, j + 1), point(a, j + 1), i === 1 ? iron : j > 4 && j < 11 ? steel : skin);
    }
    g.add('sph', 0, .49, -2.5, .51, .58, 1.6, '#162936');
    g.add('sph', 0, .6, -2.49, .46, .51, 1.37, '#3e838f');
    for (const z of [-3.16, -1.76]) g.add('torusT', 0, .59, z, .42, .48, .36, sill, { rx: -.23 });
    for (const s of sides) {
      const panel = (x, z, w, sweep, a, b, y, col) => {
        const A = [s * x, y, z], B = [s * (x + w), y - .11, z + sweep], C = [B[0], B[1], B[2] + b], D = [A[0], y, z + a];
        g.quad(A, B, C, D, col);
        g.rod(V3(...A), V3(...B), .062, steel); g.rod(V3(...C), V3(...D), .048, iron);
      };
      panel(.44, -3.28, 4.64, 5.01, 6.51, 1.13, .08, skin);
      panel(1.28, 1.97, 3.15, .55, 1.16, .36, .11, steel);
      panel(4.48, 1.19, .49, .52, 1.63, 1.1, .07, stripe);
      panel(.71, 2.7, 2.46, 1.78, 2.64, .98, -.03, skin);
      const fin = (a, b, color) => {
        const v = (k, rear) => [s * (.8 + k * .72), .22 + k * 2.19, 1.83 + k * 1.91 + (rear ? 2.93 - k * 1.93 : 0)];
        const p = [v(a), v(b), v(b, 1), v(a, 1)];
        g.quad(...p, color); g.quad(...p.reverse(), color);
      };
      fin(0, .74, iron); fin(.74, .87, stripe); fin(.87, 1, steel);
      g.box(s * .79, -.14, .35, .81, .89, 3.85, steel, { rx: .05 });
      g.box(s * .79, -.19, -1.59, .72, .72, .08, sill, { rx: .25 });
      for (const z of [4.23, 4.53, 4.83, 5.13]) g.add('cyl', s * .58, 0, z, .47, .31, .47, z < 4.8 ? steel : iron, { rx: 1.57 });
      g.add('cyl', s * .58, 0, 5.3, .34, .07, .34, '#ff854a', { rx: 1.57, glow: 3 });
      g.sph(s * 5, .01, 2.68, .087, s > 0 ? '#00ffa6' : '#ff4c39', light);
      for (const x of [2.38, 3.72]) missile(g, x * s, -.26, x - 2.35, stripe);
    }
    root.add(g.mesh(MAT.shiny));
    const a = new GB();
    for (const s of sides) a.add('cone', s * .58, 0, .94, .34, 1.88, .34, '#89dbff', { rx: Math.PI / 2, glow: 3 });
    const flame = a.mesh(MAT.vc, false); flame.position.z = 5.3; root.add(flame);
    return { root, flame };
  }
  function battery() {
    const g = new GB(), root = new T3.Group();
    for (let k = 0; k < 23; k++) {
      const a = k * TAU / 23;
      for (let j = 0; j < 3; j++) g.box(Math.sin(a) * 3.4, .16 + j * .31, Math.cos(a) * 3.4,
        .97, .36, .63, j % 2 ? '#9e8f6e' : '#857759', { ry: a, jit: .16 });
    }
    g.cyl(0, -.6, 0, 2.46, 1.15, '#596452', { hi: 1 });
    for (const s of sides) for (let i = 0; i < 4; i++) {
      g.box(s * 2.19, .65, i * .66 - 1, .73, .52, .61, '#535a41');
      g.box(s * 2.19, .92, i * .66 - 1, .18, .04, .6, brass);
    }
    root.add(g.mesh());
    const turret = mount(root, .55, 0, 1, '#777b56');
    turret.ring.scale.setScalar(1.34);
    return { root, guns: [turret] };
  }
  function radio() {
    const g = new GB();
    g.cyl(0, -.29, 0, .5, .44, iron);
    g.box(0, .74, 0, .71, 1.38, .59, '#0b4763');
    g.box(0, 1.41, 0, 1.07, .64, .73, steel);
    g.box(0, 1.45, .37, .9, .4, .045, sill);
    for (let i = 0; i < 8; i++) g.box(-.38 + i * .074, 1.44, .41, .045, .12 + .11 * Math.cos(i * 5), .02, '#57fbd9', light);
    g.sph(.31, 1.43, .4, .112, '#ff4b2d', light);
    g.cyl(-.34, 1.68, 0, .032, 1.43, iron);
    g.sph(-.34, 3.12, 0, .077, '#ffca55', light);
    for (let i = 0; i < 6; i++) g.box(0, .48 + i * .079, .3, .53, .031, .04, sill);
    return g.mesh();
  }
  return { ship, fighter, missile, battery, radio, volunteers };
})();
