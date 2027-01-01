/* jawn-city.js: Fine Lil Jawn and her cookie bakery on the 1:1 map, in a storefront on McKean Street, two blocks from 27th and Snyder.
   The look, the words, the cookies and the prices are the first game's. The shop is one of stores.js (kind J, through the real door); this file
   gives it her signs, her oven and her. She works the counter and the oven, and goes back to the counter when somebody comes in. Each tray she
   takes out is warm for a while, and warm cookies heal more. Her first cookie is on the house (Game.save.jawn.met). See docs/stores.md. */
'use strict';
const Jawn = (() => {
  const NAME = 'Fine Lil Jawn’s Cookies', DOOR = [-2430.7, 2664.5], WARM = 90, WARMER = 8, SHIFT = 26, BAKE = 7; // seconds a tray stays warm, extra Health, seconds at the counter and at the oven
  const COOKIES = [['Chocolate chip cookie', 3, 20], ['Oatmeal raisin cookie', 3, 22], ['Snickerdoodle', 2, 16], ['Pizzelle', 2, 14]], LOOK = ['cookie', 'raisin', 'snicker', 'pizzelle'], P = Game.P;
  let warm = 0, room = null, her = null;
  Ride.FIELDS.jawn = v => ({ met: v?.met ? 1 : 0 });
  const saved = () => Game.save.jawn ??= { met: 0 };

  /* ---------------- how it looks ---------------- */
  const disc = (g, c, dots, n) => { g.cyl(0, 0, 0, .15, .028, c, { hi: 1 }); g.dome(0, .026, 0, .148, c, { sy: .16, jit: .1 }); for (let i = 0; i < n; i++) { const a = i * 2.4, r = .025 + (i % 5) * .023; g.add('ico0', Math.cos(a) * r, .05 - r * .06, Math.sin(a) * r, .017, .011, .015, dots); } };
  const PLATE = {
    cookie(g) { disc(g, '#c98a4a', '#3a2016', 15); },
    raisin(g) { disc(g, '#b07a45', '#4a2038', 11); for (let i = 0; i < 12; i++) g.box(Math.cos(i * 1.9) * .09, .047, Math.sin(i * 1.9) * .09, .026, .006, .012, '#ecd3a0', { ry: i }); },
    snicker(g) { disc(g, '#dfb06c', '#8a4f28', 0); for (let i = 0; i < 24; i++) { const a = i * 2.4, r = .01 + (i % 8) * .016; g.box(Math.cos(a) * r, .051 - r * .06, Math.sin(a) * r, .014, .004, .011, i % 3 ? '#9a5a2c' : '#fff3dc', { ry: a }); } },
    pizzelle(g) { g.cyl(0, 0, 0, .16, .012, '#e9c27c', { hi: 1 }); for (const r of [.05, .1, .15]) g.add('torusT', 0, .014, 0, r, r, .25, '#c8944a', { rx: Math.PI / 2 }); for (let i = 0; i < 8; i++) g.box(Math.cos(i * Math.PI / 4) * .08, .016, Math.sin(i * Math.PI / 4) * .08, .13, .007, .009, '#c8944a', { ry: -i * Math.PI / 4 }); }
  };
  CAST.jawn = { name: 'Fine Lil Jawn', tag: 'Bakes near 27th and Snyder' };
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
  const mine = U => U.name === 'THE JAWN SHOP' && Math.hypot(U.x - DOOR[0], U.z - DOOR[1]) < 2.5;
  function shop() {
    StoreKinds.KIND.J = { ...StoreKinds.KIND.y, wall: [0xfff1e6, 0xf6c3d4], floor: ['tile', 0xfff8ee, 0xf6c3d4], accents: ['#e0447a'], left: ['s_wall_bread'], right: [], mid: [], back: ['s_oven'], menu: COOKIES, word: 'Talk to Fine Lil Jawn', run: talk, extra };
    const swap = Stores.swap; Stores.swap = (k, U) => { if (!mine(U)) return swap ? swap(k, U) : k; U.name = NAME.toUpperCase(); return 'J'; };
    // In her shop, while a tray is warm, they are all a little better.
    for (const [n, price, h] of COOKIES) Bag.FOOD[n] = { n, price, get heal() { return h + (warm > 0 && Stores.inside === room && room ? WARMER : 0); } };
  }
  function extra(U) {
    room = U; her = null; const G = new T3.Group(), y = 12.527 - U.F;
    // her name over the old one, a blade sign, and a plate of each in the case
    neon(G, 'FINE LIL JAWN’S', 0, y, .34, 4.5, .66, '#ff7ab8', { bg: '#4a1f33', glow: 1 });
    for (const s of [-1, 1]) { const q = new T3.Group(); neon(q, 'COOKIES', 0, 0, .03, 1.1, .4, '#ff7ab8', { bg: '#4a1f33', glow: 1 }); q.position.set(U.v.half + .5, U.top - U.F + .2, .85); q.rotation.y = s * Math.PI / 2; G.add(q); }
    G.position.y = U.F; U.G.add(G);
  }
  /* the store made somebody for the counter; it's her */
  function dress(U) {
    const c = U.clerk, m = kitFriend(KITF.jawn); m.position.copy(c.m.position); m.name = c.m.name; c.m.removeFromParent(); disposeTree(c.m); c.m = m; U.G.add(m);
    const g = new GB(); LOOK.forEach((k, i) => { const t = new GB(); PLATE[k](t); const d = t.mesh(MAT.vc), x = c.x - .55 + i * .37, v = c.v - .8; g.cyl(x, .99, -v, .17, .015, '#ffffff', { hi: 1 }); d.position.set(x, U.F + 1.005, -v); U.G.add(d); }); const t = g.mesh(MAT.vc); t.position.y = U.F; U.G.add(t);
    her = { U, c, at: 0, t: SHIFT, x: c.x, v: c.v, ox: c.x < (U.L + U.R) / 2 ? Math.min(U.R - .5, c.x + 1.2) : Math.max(U.L + .5, c.x - 1.2) };
  }
  /* counter, oven, counter again; she comes to the counter when you do */
  function work(dt) {
    const A = her, U = A.U, c = A.c, [px, pv] = U.to(P.x, P.z), d = Math.hypot(px - c.x, pv - c.v); A.t -= dt;
    if (A.at === 0 && A.t < 0 && d > 2.7) { A.at = 1; A.t = BAKE; }
    else if (A.at === 1 && (A.t < 0 || d < 2.1)) { if (A.t < 0) { warm = WARM; if (Stores.inside === U && !FriendKit.open()) UI.say('Fine Lil Jawn', 'Fresh tray! Careful, they’re hot.', 3); } A.at = 0; A.t = SHIFT; }
    const dx = (A.at ? A.ox : A.x) - c.x, go = Math.abs(dx) > .03; if (go) c.x += Math.sign(dx) * Math.min(Math.abs(dx), 1.1 * dt);
    c.m.position.x = c.x; c.home = go ? Math.sign(dx) * Math.PI / 2 : A.at ? Math.PI : 0; c.m.userData.walk?.(go ? .5 : 0);
  }

  /* ---------------- talking to her ---------------- */
  const HI = ['Hey hon! You smell that? That’s brown butter. That’s my whole personality.', 'I got up at four to bake these. Nobody asked me to. I just love it.', 'My grandmom’s pizzelle iron is older than the Vet was. It’s got more wins, too.', 'People drive in from Delco for the snickerdoodles. I don’t ask why. I just bake.', 'I tried to take a day off once. I made four dozen by noon.'];
  const shelf = () => Bag.stand({ id: 'store', kind: 'store', n: NAME, say: warm > 0 ? 'This tray just came out.' : 'Cookies. That’s it, that’s the shop.', food: COOKIES.map(c => [c[0]]) });
  const menu = () => setTimeout(shelf); // once the talk has closed
  function talk() {
    const S = saved();
    if (S.met) return Talk.run('jawn', warm > 0 ? 'Good timing. This tray just came out. Warm ones hit different.' : pick(HI), null, [['Let me see the cookies', menu], ['Just saying hi', null]]);
    Talk.run('jawn', ['Hey, come in, come in! Everybody calls me Fine Lil Jawn. I didn’t pick it. I didn’t fight it either.', 'I bake cookies. That’s it, that’s the shop. If I’m awake, something’s in the oven.', 'First one’s on me. House rule. Chocolate chip, still soft in the middle.'], () => {
      S.met = 1; Ride.store(); Snd.play('eat'); Hero.heal(Hero.stat('health') + COOKIES[0][2]); UI.toast('Chocolate chip cookie', `+${COOKIES[0][2]} health, on the house. “See? Now you gotta come back.”`, 4);
    });
  }
  function update(dt) {
    if (warm > 0) warm -= dt;
    const U = room; if (!U) return; if (!Stores.live.has(U)) { room = her = null; return; }
    if (!U.clerk) return; if (her?.U !== U) dress(U); work(dt);
  }
  async function visit() { await Rebuild.go({ n: NAME, x: DOOR[0], z: DOOR[1], street: 1 }); await Rebuild.go({ n: NAME, x: DOOR[0] + .178 * 2.6, z: DOOR[1] - .984 * 2.6, a: Math.atan2(.178, -.984) }); }
  function init() {
    shop(); Quests.KIND.bakery = ['Bakery', '#ff7ab8'];
    Quests.add({ id: 'jawn', kind: 'bakery', n: NAME, say: 'Cookies', area: 'McKean Street, off 27th and Snyder', x: DOOR[0], z: DOOR[1], plain: 1, over: () => false, away: () => true, goal: () => ({ x: DOOR[0], y: 9, z: DOOR[1], n: NAME }), hint: () => saved().met ? 'Warm ones heal more' : 'The first cookie’s on her' });
    DevUI.add('you', function () { return this.h('Fine Lil Jawn') + this.seg([this.b('Her bakery', () => { this.close(); visit(); }), this.b('A fresh tray', () => { warm = WARM; })]); });
  }
  return { NAME, COOKIES, DOOR, talk, menu, visit, init, update, get room() { return room; }, get her() { return her; }, get warm() { return warm; }, set warm(v) { warm = v; } };
})();
SideStories.parts.push(Jawn);
