/* jawn.js: Fine Lil Jawn, who bakes cookies at 27th and Snyder in South Philly.
   A walk-in bakery on the corner. She works the counter and the oven, and goes back to the counter when somebody comes in.
   Each tray she takes out is warm for a while, and warm cookies heal more. Her first cookie is on the house (save.jawn.met). */
'use strict';
const Jawn = (() => {
  const NAME = 'Fine Lil Jawn’s Cookies', CORNER = [-702, 841]; // where South 27th Street meets Snyder Avenue
  const W0 = 11, D0 = 9, COUNTER = [-.8, -D0 + 1.95], OVEN = [4, -D0 + 1.95];
  const COOKIES = [['Chocolate chip cookie', 3, 20], ['Oatmeal raisin cookie', 3, 22], ['Snickerdoodle', 2, 16], ['Pizzelle', 2, 14]];
  const WARM = 90, WARMER = 8, SHIFT = 26, BAKE = 7; // seconds a tray stays warm, extra Health, seconds at the counter and at the oven
  let site = null, warm = 0;

  SAVE0_EXTRA.jawn = { met: 0 }; Game.save.jawn = { met: 0 };
  const saved = () => { const S = Game.save; if (!S.jawn || typeof S.jawn !== 'object') S.jawn = { met: 0 }; return S.jawn; };

  /* ---------------- how it looks ---------------- */
  const disc = (g, c, dots, n) => { g.cyl(0, 0, 0, .15, .028, c, { hi: 1 }); g.dome(0, .026, 0, .148, c, { sy: .16, jit: .1 }); for (let i = 0; i < n; i++) { const a = i * 2.4, r = .025 + (i % 5) * .023; g.add('ico0', Math.cos(a) * r, .05 - r * .06, Math.sin(a) * r, .017, .011, .015, dots); } };
  Object.assign(FOOD, {
    cookie(g) { disc(g, '#c98a4a', '#3a2016', 15); },
    raisin(g) { disc(g, '#b07a45', '#4a2038', 11); for (let i = 0; i < 12; i++) g.box(Math.cos(i * 1.9) * .09, .047, Math.sin(i * 1.9) * .09, .026, .006, .012, '#ecd3a0', { ry: i }); },
    snicker(g) { disc(g, '#dfb06c', '#8a4f28', 0); for (let i = 0; i < 24; i++) { const a = i * 2.4, r = .01 + (i % 8) * .016; g.box(Math.cos(a) * r, .051 - r * .06, Math.sin(a) * r, .014, .004, .011, i % 3 ? '#9a5a2c' : '#fff3dc', { ry: a }); } },
    pizzelle(g) { g.cyl(0, 0, 0, .16, .012, '#e9c27c', { hi: 1 }); for (const r of [.05, .1, .15]) g.add('torusT', 0, .014, 0, r, r, .25, '#c8944a', { rx: Math.PI / 2 }); for (let i = 0; i < 8; i++) g.box(Math.cos(i * Math.PI / 4) * .08, .016, Math.sin(i * Math.PI / 4) * .08, .13, .007, .009, '#c8944a', { ry: -i * Math.PI / 4 }); }
  });
  CAST.jawn = { name: 'Fine Lil Jawn', tag: 'Bakes at 27th and Snyder' };
  KITF.jawn = {
    h: .95, w: { b: 'f', skin: '#b57a50', shirt: '#f7a8c4', pants: '#3f5f8f', hair: '#2a1712', shoe: '#f4f4f0', acc: '#e0447a', long: false, top: 'long', x: [] },
    look(g) {
      // apron with a cookie on the bib, a bow, gold hoops, a little flour
      g.box(0, 1.24, .128, .2, .24, .012, '#fffaf0'); g.box(0, .92, .125, .27, .36, .014, '#fffaf0'); g.box(0, 1.1, .127, .29, .035, .018, '#e0447a');
      for (const s of [-1, 1]) { g.box(s * .085, 1.39, .1, .022, .1, .012, '#fffaf0'); g.add('torusT', s * .092, 1.59, .02, .024, .03, .07, '#ffd34d', { ry: Math.PI / 2, glow: .2 }); g.add('sph', .07 + s * .036, 1.77, .02, .036, .025, .016, '#ff5f98', { rz: s * .4 }); }
      g.sph(.07, 1.77, .026, .013, '#e0447a');
      // soft waves past the shoulders, rosy cheeks, a smile
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) { const t = i / 8; g.add('sph', s * (.082 + .034 * t + Math.sin(t * 9) * .007), 1.7 - t * .33, -.045 + t * .04, .036 + .008 * Math.sin(t * Math.PI), .042, .052, t < .55 ? '#2a1712' : '#3a211a'); }
        g.add('sph', s * .047, 1.622, .082, .016, .01, .006, '#c17457'); g.add('sph', s * .012, 1.592, .101, .013, .0045, .005, '#d8455f', { rz: s * .35 });
      }
      g.add('cyl', 0, 1.26, .137, .045, .008, .045, '#c98a4a', { rx: Math.PI / 2 }); for (const [x, y] of [[-.015, .012], [.018, .005], [0, -.018]]) g.sph(x, 1.26 + y, .142, .006, '#3a2016');
    }
  };

  /* ---------------- the bakery ---------------- */
  function build() {
    const q = siteOnRoad(CORNER, 0, W0, D0, /Snyder/);
    if (!q) return;
    if (!q.baked) { q.x += Math.cos(q.ry) * 5; q.z -= Math.sin(q.ry) * 5; } // clear of Point Breeze Avenue, which runs behind the corner
    const G = new T3.Group(), pink = '#e0447a';
    const B = buildShop(G, {
      w: W0, d: D0, sign: 'FINE LIL JAWN’S', neon: '#ff7ab8', trim: pink, wall: '#fff1e6', floor: ['#fff8ee', '#f6c3d4'], board: '#4a1f33',
      up: 1, brick: '#9a5a48', juke: false, tables: [], seed: 27, menu: COOKIES,
      deco(g) {
        // the oven, with the light on
        const x = OVEN[0], z = -D0 + .75;
        g.bx(x, .05, z, 1.5, 2.1, .95, '#d3d8dc'); g.box(x, .75, z + .49, 1.2, .62, .04, '#2b2e33'); g.box(x, .75, z + .515, 1, .44, .02, '#ff9a3c', { glow: 1.5 }); g.box(x, 1.14, z + .54, 1.1, .05, .06, '#8a9298');
        g.box(x, 1.6, z + .49, 1.2, .5, .04, '#2b2e33'); g.box(x, 1.6, z + .515, 1, .34, .02, '#ff9a3c', { glow: 1.1 }); g.box(x, 1.92, z + .54, 1.1, .05, .06, '#8a9298');
        // trays cooling on a rack by the wall
        const rx = 4.75, rz = -3.9;
        for (const a of [-.32, .32]) for (const b of [-.6, .6]) g.bx(rx + a, .05, rz + b, .05, 1.75, .05, '#9aa3a9');
        for (let k = 0; k < 4; k++) { const y = .45 + k * .4; g.box(rx, y, rz, .7, .03, 1.24, '#c3cacf'); for (let i = 0; i < 10; i++) g.cyl(rx - .16 + (i % 2) * .32, y + .015, rz - .48 + (i >> 1) * .24, .09, .025, ['#c98a4a', '#dfb06c', '#b07a45', '#e9c27c'][k], { hi: 1 }); }
      }
    });
    B.staff.forEach(m => m.removeFromParent()); B.staff = []; // she runs it on her own
    const P = addPlace({ ...q, G, w: W0, d: D0, cols: [...B.cols, [OVEN[0], -D0 + .75, .75, .5], [4.75, -3.9, .37, .64]], B, name: NAME, shop: 1, npcs: [] }), at = L2W(P, B.door[0], B.door[1]);
    site = { k: 'cookies', P, name: NAME, d: '27th and Snyder. Fine Lil Jawn bakes all day. The first cookie’s on her.', x: at.x, z: at.z, y: P.y, ry: P.ry, b: 'J', bg: '#e0447a', fg: '#fff' };
    P.staffed = R => { // in the 1:1 city the shop is a room behind the door of a real building
      const m = castMesh('jawn'), A = { m, x: COUNTER[0], z: COUNTER[1], at: 0, t: SHIFT }; R.G.add(m); m.position.set(A.x, .05, A.z);
      const u = R.use(A.x, A.z, 2.6, 'Talk to Fine Lil Jawn', talk); Inn.tick.push(dt => { const G = Game.P; work(A, dt, Math.hypot(A.x + site.P.x - G.x, A.z + site.P.z - G.z)); m.position.x = A.x; m.position.z = A.z; u.x = site.P.x + A.x; u.z = site.P.z + A.z; });
    };
    place();
  }
  const roomed = () => !!(site.P.baked && site.P.baked.length > 3);
  function place() {
    if (!site || roomed()) return;
    const p = L2W(site.P, ...COUNTER);
    Cast.put('jawn', p.x, p.z, site.P.ry, { y: site.P.y + .02, talk, upd: work, at: 0, t: SHIFT });
  }
  /* counter, oven, counter again; she comes to the counter when you do */
  function work(A, dt, d) {
    const G = Game.P;
    A.t -= dt;
    if (A.at === 0 && A.t < 0 && d > 6) { A.at = 1; A.t = BAKE; }
    else if (A.at === 1 && (A.t < 0 || d < 4)) { if (A.t < 0) { warm = WARM; if (d < 14) UI.say('Fine Lil Jawn', 'Fresh tray! Careful, they’re hot.'); } A.at = 0; A.t = SHIFT; }
    const to = roomed() ? { x: (A.at ? OVEN : COUNTER)[0], z: OVEN[1] } : L2W(site.P, ...(A.at ? OVEN : COUNTER)), dx = to.x - A.x, dz = to.z - A.z, l = Math.hypot(dx, dz), go = l > .05;
    if (go) { const s = Math.min(l, 1.7 * dt); A.x += dx / l * s; A.z += dz / l * s; }
    const face = go ? Math.atan2(dx, dz) : A.at ? site.P.ry + Math.PI : d < 8 ? roomed() ? Math.atan2(G.x - site.P.x - A.x, G.z - site.P.z - A.z) : Math.atan2(G.x - A.x, G.z - A.z) : site.P.ry;
    A.m.rotation.y += angDiff(A.m.rotation.y, face) * Math.min(1, dt * 6);
    A.m.userData.walk(go ? .5 : 0);
  }

  /* ---------------- talking to her ---------------- */
  const HI = ['Hey hon! You smell that? That’s brown butter. That’s my whole personality.', 'I got up at four to bake these. Nobody asked me to. I just love it.', 'My grandmom’s pizzelle iron is older than the Vet was. It’s got more wins, too.', 'People drive in from Delco for the snickerdoodles. I don’t ask why. I just bake.', 'I tried to take a day off once. I made four dozen by noon.'];
  const menu = () => Game.menu({ kind: 'mart', name: NAME, food: COOKIES.map(([n, p, h]) => [n, p, h + (warm > 0 ? WARMER : 0)]) });
  function talk() {
    const S = saved();
    if (S.met) return Talk.run('jawn', warm > 0 ? 'Good timing. This tray just came out. Warm ones hit different.' : pick(HI), null, [['Let me see the cookies', menu], ['Just saying hi', null]]);
    Talk.run('jawn', ['Hey, come in, come in! Everybody calls me Fine Lil Jawn. I didn’t pick it. I didn’t fight it either.', 'I bake cookies. That’s it, that’s the shop. If I’m awake, something’s in the oven.', 'First one’s on me. House rule. Chocolate chip, still soft in the middle.'], () => {
      S.met = 1; Game.store();
      Eat.start(COOKIES[0][0], () => { Game.heal(COOKIES[0][2]); UI.hud(); UI.say('Fine Lil Jawn', 'See? Now you gotta come back.'); });
    });
  }

  /* ---------------- hooks ---------------- */
  PLACEHOOK.push(build);
  { const f = Game.street; Game.street = function (dt) { f.call(this, dt); if (warm > 0) warm -= dt; }; }
  { const f = Game.resume; Game.resume = function (...a) { const r = f.apply(this, a); place(); return r; }; }
  { const f = cityPins; cityPins = all => site ? f(all).concat(site) : f(all); }
  { const f = MapV.cat; MapV.cat = function (t, o) { return o && o.k === 'cookies' ? 'shop' : f.call(this, t, o); }; }
  { const f = DevUI.places; DevUI.places = function () { const L = f.call(this); if (site && !L.some(p => p.jawn)) L.push({ c: 'Shops', n: NAME, s: 'Cookies, 27th and Snyder', x: site.x, z: site.z, a: site.ry, f: `${NAME} ${site.d} bakery`.toLowerCase(), jawn: 1 }); return L; }; }
  return { NAME, COOKIES, talk, menu, place, get site() { return site; }, get warm() { return warm; } };
})();
