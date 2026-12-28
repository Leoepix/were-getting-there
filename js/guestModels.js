/* Temporary guests. Swap make/pose together when the rigs arrive.
   Feet at the origin, facing +Z, eyes at 1.65. The caller owns the root transform. */
'use strict';
const GuestModels = (() => {
  const ink = '#100e1d', hair = '#201a33', silver = '#c6d4f8', neon = { glow: 1.25 };
  const looks = {
    leor: { skin: '#e9beaf', shirt: '#281d3a', jeans: '#35284f', trim: '#ff399f', light: '#68f7fc' },
    cj: { skin: '#c88a66', shirt: '#394881', jeans: '#212337', trim: '#ff702a', light: '#ffde79' }
  };

  function outfit(leor, { skin, shirt, jeans, trim, light }) {
    const g = new GB(), w = leor ? .154 : .203;
    g.add('cyl', 0, 1.15, 0, w, .51, .128, shirt, { glow: .22 });
    g.add('ico', 0, 1.394, 0, w + .051, .094, .129, shirt);
    g.cyl(0, 1.43, 0, .06, .16, skin);
    g.add('cyl', 0, .93, 0, w + .013, .076, .14, ink);
    for (const s of [-1, 1]) {
      const x = s * .116, z = s * .051;
      g.rod(V3(s * .095, .94, 0), V3(x, .605, z), leor ? .069 : .094, jeans, { t: 'cyl' });
      g.cyl(x, .115, z, leor ? .069 : .094, .51, jeans);
      g.box(x, .045, z + .039, .145, .09, .275, ink);
      g.add('ico', x, .105, z + .046, .08, .072, .14, leor ? hair : silver);
      g.box(x, .069, z + .04, .15, .016, .278, trim, neon);
      if (leor) {
        g.cyl(x, .07, z, .079, .28, ink);
        for (let i = 0; i < 4; i++) g.cyl(x, .36 + i * .062, z, .072, .025, i ? '#ac86c7' : trim);
      } else {
        g.box(x * 1.55, .666, z, .072, .208, .161, shirt);
        g.box(x * 1.57, .738, z, .076, .027, .17, trim);
        g.rod(V3(s * .108, 1.44, .104), V3(0, 1.26, .146), .012, light, { glow: .5 });
      }
    }
    if (leor) {
      // Pleats, studded choker and a safety-pin heart.
      for (let i = 0; i < 16; i++) {
        const a = TAU * i / 16;
        g.box(.197 * Math.sin(a), .804, .162 * Math.cos(a), .097, .273, .024, i % 2 ? jeans : hair, { ry: a, rx: -.22 });
      }
      g.cyl(0, 1.486, 0, .066, .035, ink);
      g.add('torus', 0, 1.476, .096, .024, .024, .024, silver, { rx: -.66, glow: 1.25 });
      for (const s of [-1, 1]) g.add('ico', s * .026, 1.272, .135, .031, .063, .014, trim, { rz: -s * .66, glow: .9 });
      g.box(0, 1.277, .15, .145, .009, .01, silver, { rz: .38, glow: .8 });
    } else {
      // Oversized hood, sunset medallion and an orange waveform across the chest.
      g.add('ico', 0, 1.39, -.099, .205, .139, .134, ink);
      g.add('cyl', 0, 1.25, .151, .039, .015, .039, light, { rx: Math.PI / 2, glow: .65 });
      for (let i = -6; i <= 6; i++) g.box(i * .022, 1.115, .14 - i * i * .001, .014, .036 + .105 * Math.abs(Math.sin(i * 1.12)), .019, trim, neon);
    }
    return g.mesh();
  }

  function arm(leor, { skin, shirt, trim, light }, s) {
    const g = new GB(), r = leor ? .058 : .078;
    g.sph(0, 0, 0, r, shirt);
    g.cyl(0, -.29, 0, r, .29, shirt);
    g.rod(V3(0, -.27, 0), V3(0, -.527, .09), r * .79, leor ? ink : shirt);
    for (let i = 0; i < (leor ? 5 : 1); i++) g.cyl(0, -.517 + i * .037, .083 - i * .013, r * .92, .023, i % 2 ? light : trim, { rx: -.337, glow: 1.25 });
    g.add('ico', 0, -.55, .1, .047, .067, .052, skin, { glow: .17 });
    if (!leor && s === 1) {
      g.rod(V3(0, -.64, .121), V3(0, -.37, .18), .022, ink);
      g.sph(0, -.37, .18, .047, silver);
      g.cyl(0, -.426, .17, .027, .019, trim, neon);
    }
    const m = g.mesh();
    m.position.set(s * (leor ? .195 : .24), 1.394, 0);
    return m;
  }

  function head(leor, { skin, trim, light }) {
    const g = new GB();
    g.add('sph', 0, 0, 0, .114, .142, .119, skin, { glow: .29 });
    g.add('ico', 0, -.023, .116, .015, .024, .017, skin, { glow: .2 });
    g.box(0, -.06, .108, .054, .01, .009, leor ? '#662046' : ink, { rz: leor ? -.08 : .13 });
    for (const s of [-1, 1]) {
      const x = s * .045;
      g.add('ico', x, .009, .111, .033, .019, .01, ink, { rz: s * .18 });
      g.add('ico', x, .008, .114, .023, .013, .009, silver, { glow: .47 });
      g.sph(x, .008, .12, .012, ink);
      g.sph(x - .004, .012, .131, .0035, light, neon);
      g.box(x, .043, .11, .059, .011, .011, hair, { rz: s * (leor ? -.11 : .3) });
      if (leor) {
        g.add('ico', s * .103, -.079, .018, .035, .228, .087, hair, { rz: s * .096 });
        g.add('ico', s * .114, -.11, .076, .014, .155, .023, trim, { rz: s * .096, glow: .6 });
        g.add('ico', s * .107, .115, -.051, .064, .071, .069, hair);
        g.box(s * .111, .109, .064, .069, .009, .01, light, { rz: s * .7, glow: 1 });
      } else {
        g.add('cyl', s * .116, -.006, -.009, .068, .056, .068, ink, { rz: Math.PI / 2 });
        g.add('cyl', s * .14, -.006, -.009, .055, .024, .055, trim, { rz: Math.PI / 2, glow: .88 });
      }
    }
    if (leor) {
      g.add('ico', 0, -.051, -.071, .131, .238, .093, hair);
      g.add('ico', 0, .097, .009, .132, .069, .132, hair);
      g.add('ico', -.048, .077, .117, .047, .114, .025, ink, { rz: -.76 });
      g.add('ico', -.062, .077, .139, .009, .089, .009, trim, { rz: -.82, glow: .94 });
    } else {
      g.add('ico', 0, .072, -.04, .126, .088, .109, hair);
      g.add('dome', 0, .063, 0, .132, .11, .143, trim, { glow: .28 });
      g.add('cyl', 0, .067, -.125, .119, .014, .111, ink);
      g.box(0, .086, .141, .081, .026, .011, ink);
      g.box(0, .086, .15, .028, .018, .009, light, neon);
    }
    return g.mesh();
  }

  function mask(leor, { trim, light }) {
    const g = new GB();
    g.add('sph', 0, -.022, .068, .119, .152, .081, ink);
    for (const s of [-1, 1]) {
      const x = .046 * s;
      g.add('ico', x, .014, .141, .044, .039, .018, '#04020a');
      if (leor) {
        g.add('torus', x, .014, .158, .026, .026, .012, trim, neon);
        g.sph(x, .014, .162, .008, '#fff5e4', { glow: 2 });
      } else {
        for (let i = -2; i <= 2; i++) g.box(x + i * .013, .014, .161, .009, .058 - .018 * Math.abs(i), .006, i ? trim : light, neon);
      }
      for (let j = -4; j <= 4; j++) {
        const y = -.086 + s * .032 + .0017 * j * j;
        g.add('cone4', j * .016, y, .153 - .001 * j * j, .011, .046 + .017 * (j % 2), .01, leor ? silver : light, { rx: s > 0 ? Math.PI : 0, glow: .95 });
      }
    }
    return g.mesh(MAT.vc, false);
  }

  function make(id) {
    const m = new T3.Group(), leor = id === 'leor', p = looks[id];
    const face = head(leor, p), veil = mask(leor, p), arms = [-1, 1].map(s => arm(leor, p, s));
    face.add(veil);
    m.add(outfit(leor, p), face, ...arms);
    m.userData.guest = { face, veil, arms, leor };
    pose(m, 0);
    return m;
  }

  function pose(m, t, scare = 0, hit = 0) {
    const { face, veil, arms, leor } = m.userData.guest;
    const beat = Math.sin(t * (leor ? 6 : 4.8));
    face.position.set(0, 1.64 + beat * .011, .036 * scare - .044 * hit);
    face.rotation.set(.048 * beat - .38 * hit, .09 * Math.sin(t * 2), (leor ? -1 : 1) * (.065 + .22 * scare) + .036 * beat);
    face.scale.setScalar(1 + .26 * scare);
    veil.visible = scare > .13;
    veil.scale.y = .88 + scare * .23 + .04 * Math.sin(t * 32);
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1;
      arms[i].rotation.set(-.18 + s * .19 * beat - 1.42 * scare + .54 * hit, 0, s * (.15 + .17 * scare + .57 * hit));
    }
  }
  return { make, pose };
})();
