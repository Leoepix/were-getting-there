/* wise-dox.js: mighty old x wise dox, a fortune teller who knows all. He sits somewhere odd, and once you have talked and walked off he is somewhere else.
   What he says about the player, the street and what is left to find is read from the game, so it is true. A fortune he sells really happens a minute or two later (FATES).
   SPOTS are the places: `ll` and `re` find a lot on a real street, `st` puts him at the far end of a station platform instead. Progress is wise() (save.wise). */
'use strict';
const WISE0 = { at: 0, next: 1, seen: [], n: 0, talked: 0, fate: null };
SAVE0_EXTRA.wise = JSON.parse(JSON.stringify(WISE0)); Game.save.wise = JSON.parse(JSON.stringify(WISE0));
const wise = () => {
  const S = Game.save, w = S.wise && typeof S.wise === 'object' ? S.wise : S.wise = {};
  for (const k in WISE0) if (w[k] === undefined) w[k] = JSON.parse(JSON.stringify(WISE0[k]));
  return w;
};
CAST.wisedox = { name: 'mighty old x wise dox', tag: 'Knows all. Won’t say how.' };
ITEMS.thirdeye = ['The third eye', 0, 'Garden gnomes you’re missing show on the map, and so does the exact spot of mighty old x wise dox. His fortunes are free.', 'Find mighty old x wise dox in every one of his places'];

const Wise = (() => {
  const NAME = CAST.wisedox.name, FEE = 5;

  /* ---------------- him ---------------- */
  const PURPLE = '#4b2a86', GOLD = '#ffd34d', BEARD = '#efece2';
  function body(sit) {
    return kitFriend({
      h: 1.03, right: 1, w: { b: 'm', skin: '#c99a78', shirt: PURPLE, pants: '#2c1a52', hair: BEARD, shoe: '#8a5a34', acc: GOLD, long: true, top: 'long', x: ['beard', 'coat'] },
      look(g) {
        // a hat that has seen things
        g.add('cyl24', 0, 1.745, 0, .21, .02, .21, PURPLE); g.add('cone', 0, 1.93, -.01, .125, .36, .125, PURPLE, { rx: -.12 }); g.add('torusT', 0, 1.765, 0, .128, .128, .9, GOLD, { rx: Math.PI / 2, glow: .4 });
        g.sph(0, 2.11, -.03, .022, GOLD, { glow: 1.4 });
        // the third eye
        g.add('sph', 0, 1.715, .1, .02, .013, .01, '#5cffe0', { glow: 1.8 });
        // eyebrows, and a beard down to the belt
        for (const s of [-1, 1]) g.box(s * .04, 1.688, .112, .05, .016, .02, BEARD, { rz: s * -.25 });
        g.add('sph', 0, 1.5, .105, .085, .13, .05, BEARD); g.add('sph', 0, 1.34, .135, .07, .15, .04, BEARD); g.add('sph', .01, 1.18, .145, .045, .11, .03, BEARD); g.add('torusT', .01, 1.17, .15, .046, .034, .9, GOLD, { rx: Math.PI / 2 });
        // the x
        for (const s of [-1, 1]) g.box(-.115, 1.3, .135, .09, .02, .012, GOLD, { rz: s * .78, glow: .7 });
        for (const [x, y] of [[.12, 1.36], [.13, 1.12], [-.12, 1.08], [.1, .98]]) g.add('cone4', x, y, .14, .013, .026, .01, GOLD, { glow: .8 });
        if (!sit) g.cyl(0, .09, 0, .22, .84, PURPLE);
      },
      hand(g) { if (sit) return; g.rod(V3(-.29, .02, .12), V3(-.29, 1.72, .12), .02, '#6b4a2a'); g.add('sph', -.29, 1.8, .12, .075, .075, .075, '#8ad8ff', { glow: 1.5 }); }
    });
  }

  /* ---------------- where he turns up ---------------- */
  // p: [x, height, z, sitting]. Everything faces the street (+z).
  const sign = (G, t, y, z, w = 1.5, x = 0) => { const p = panel(signTex(t, { bg: PURPLE, ink: GOLD, center: true, w: 512, h: 128 }), w, w / 4, .5); p.position.set(x, y, z); G.add(p); };
  const orb = (g, x, y, z) => { g.cyl(x, y, z, .09, .05, '#8a5a12'); g.sph(x, y + .16, z, .13, '#8ad8ff', { glow: 1.3 }); };
  const SPOTS = [
    { id: 'booth', ll: [39.95124, -75.24328], re: /60th Street/, n: 'a phone booth in Cobbs Creek', p: [0, .1, -.1], hi: 'It’s for you. It was always for you. I hung up, though.',
      riddle: 'I stand in a glass box out by Cobbs Creek, waiting for a call nobody makes any more.',
      make(g, G) { for (const x of [-.6, .6]) for (const z of [-.6, .6]) g.bx(x, 0, z, .08, 2.5, .08, '#b81a24'); g.bx(0, 0, 0, 1.28, .1, 1.28, '#5a5f66'); g.bx(0, 2.46, 0, 1.36, .3, 1.36, '#b81a24'); g.bx(0, .1, -.6, 1.2, 2.36, .04, '#8fb8c8'); for (const s of [-1, 1]) { g.bx(s * .6, .1, 0, .03, .7, 1.14, '#b81a24'); g.bx(s * .6, 1.3, 0, .03, .05, 1.14, '#b81a24'); } g.bx(.3, 1.15, -.52, .3, .5, .12, '#17181b'); g.rod(V3(.2, 1.4, -.44), V3(.2, .7, -.36), .012, '#8a9298'); g.sph(.2, .66, -.36, .04, '#17181b'); sign(G, 'TELEPHONE TO BEYOND', 2.61, .7, 1.2); },
      col: [[0, -.6, .66, .06], [-.6, 0, .05, .6], [.6, 0, .05, .6]] },
    { id: 'dumpster', ll: [39.95425, -75.15641], re: /10th Street/, n: 'a dumpster in Chinatown', p: [0, .55, 0], hi: 'Mind the corner office. It’s a corner. It’s an office.',
      riddle: 'Near the Friendship Gate I keep an office with no door, only a lid.',
      make(g, G) { for (const s of [-1, 1]) { g.bx(s * 1.02, .12, 0, .07, 1.2, 1.3, '#2f6b4a'); g.bx(0, .12, s * .64, 2.1, s > 0 ? 1.05 : 1.35, .07, '#2f6b4a'); g.bx(s * .8, 0, 0, .12, .14, 1, '#17181b'); } g.bx(0, .12, 0, 2, .5, 1.24, '#26292e'); g.box(0, 1.85, -.86, 2.1, .06, 1.1, '#22513a', { rx: 1.3 }); for (let i = 0; i < 6; i++) g.sph(-.8 + i * .32, .7, (i % 2 ? .4 : -.4), .2, ['#17181b', '#2b2d33', '#f0ece2'][i % 3]); sign(G, 'ADVICE · NO REFUNDS', .72, .69, 1.7); },
      col: [[0, 0, 1.08, .7]] },
    { id: 'potty', ll: [39.90779, -75.17403], re: /South Broad/, n: 'a portable toilet by the stadiums', p: [0, .16, .12], hi: 'Occupied. By WISDOM. Come closer. Not that close.',
      riddle: 'Where seventy thousand people scream on Sundays, I found the one quiet room. The door doesn’t lock.',
      make(g, G) { g.bx(0, 0, 0, 1.3, .14, 1.3, '#5a6474'); for (const s of [-1, 1]) g.bx(s * .62, .14, 0, .06, 2.1, 1.24, '#2f7fd0'); g.bx(0, .14, -.6, 1.24, 2.1, .06, '#2f7fd0'); g.bx(0, 2.24, 0, 1.36, .14, 1.36, '#f0f2f4'); g.bx(-1.05, .14, .92, .06, 2.05, 1.1, '#2468b0'); g.bx(0, .14, -.36, .9, .5, .4, '#e8ebee'); for (let i = 0; i < 9; i++) { const c = ['#ff7ad8', GOLD, '#5cffe0'][i % 3]; for (let k = 0; k < 3; k++) g.sph(-.52 + i * .13, 2.16 - k * .1, .6, .025, c, { glow: .5 }); } sign(G, 'THE ORACLE IS IN', 2.5, .6, 1.3); },
      col: [[0, -.6, .66, .06], [-.62, 0, .06, .62], [.62, 0, .06, .62]] },
    { id: 'guard', ll: [40.01131, -75.15193], re: /Germantown Avenue/, n: 'a lifeguard chair near Germantown and Erie', p: [0, 1.66, .1, 1], hi: 'No running. No diving. No beach, either, not for another nine thousand years. I’m early.',
      riddle: 'I guard a beach on Germantown Avenue, up by Erie. The ocean is sixty miles off. I’m early.',
      make(g, G) { for (const s of [-1, 1]) { g.rod(V3(s * .75, 0, .7), V3(s * .45, 2, .3), .06, '#f2f0ea'); g.rod(V3(s * .75, 0, -.7), V3(s * .45, 3, -.35), .06, '#f2f0ea'); g.box(s * .46, 2.42, 0, .08, .07, .7, '#f2f0ea'); } for (let i = 0; i < 5; i++) g.box(0, .35 + i * .35, .64 - i * .07, 1.36 - i * .11, .07, .1, '#f2f0ea'); g.box(0, 2.08, .02, 1, .08, .72, '#f2f0ea'); g.box(0, 2.6, -.35, .96, .7, .06, '#c8202a'); g.cyl(.62, 0, -.4, .04, 4.2, '#d8d3c8'); g.add('cone', .62, 4.2, -.4, 1.3, .5, 1.3, '#c8202a'); g.add('torusT', -.72, 1.2, .55, .26, .26, 1.4, '#f07a2a'); sign(G, 'SWIM AT YOUR OWN FATE', 1.12, .64, 1.2); },
      col: [[0, 0, .8, .75]] },
    { id: 'boat', ll: [39.96939, -75.18630], re: /Kelly/, n: 'a rowboat on dry land near Boathouse Row', p: [0, -.14, -.1, 1], hi: 'Everybody laughs at the boat. Everybody laughs until the weather.',
      riddle: 'I’m in my boat by the boathouses. The river is over there. It knows where to find me.',
      make(g, G) { for (const s of [-1, 1]) { g.box(s * .6, .42, 0, .07, .5, 2.6, '#8a4a2a', { rz: s * -.22 }); g.box(s * .3, .42, 1.6, .07, .5, .95, '#8a4a2a', { ry: s * -.68 }); g.rod(V3(s * .5, .7, .2), V3(s * 1.7, .08, .7), .03, '#d8b27a'); g.box(s * 1.8, .08, .75, .5, .03, .16, '#c8202a', { ry: -s * .4 }); } g.box(0, .2, .2, 1.1, .06, 3, '#6b3a20'); g.box(0, .42, -1.28, 1.2, .5, .07, '#8a4a2a'); g.box(0, .44, -.15, 1.2, .06, .4, '#d8b27a'); g.cyl(-.48, .5, .9, .03, 1.2, '#d8b27a'); g.sph(-.48, 1.78, .9, .1, GOLD, { glow: 1.6 }); sign(G, 'S.S. TOLD YOU SO', .5, -1.33, .9); },
      col: [[0, .1, .75, 1.5]] },
    { id: 'tub', ll: [40.05036, -75.22187], re: /Henry Avenue/, n: 'a bathtub on Henry Avenue', p: [0, .0, -.25, 1], hi: 'The water’s cold. The water’s been cold since 1983. You were going to ask.',
      riddle: 'Up by the Wissahickon there’s a bathtub with no bathroom. Knock on something.',
      make(g) { for (const s of [-1, 1]) { g.box(s * .5, .5, 0, .1, .6, 1.8, '#f4f4f0'); g.box(0, .5, s * .92, 1.1, .6, .1, '#f4f4f0'); for (const z of [-.7, .7]) g.sph(s * .42, .12, z, .1, GOLD); } g.box(0, .24, 0, 1, .08, 1.8, '#f4f4f0'); g.box(0, .62, .1, .92, .04, 1.66, '#9ad4e8'); for (let i = 0; i < 16; i++) g.sph(-.4 + (i * .37) % .8, .66, .15 + (i * .29) % .7, .07 + (i % 3) * .025, '#ffffff'); g.cyl(0, .8, .92, .03, .3, '#c8ccd0'); g.box(0, 1.1, .82, .05, .05, .24, '#c8ccd0'); g.sph(.25, .74, .55, .07, '#f5c800'); g.sph(.25, .83, .59, .045, '#f5c800'); g.box(.25, .825, .64, .03, .015, .03, '#f07a2a'); },
      col: [[0, 0, .6, 1]] },
    { id: 'fridge', ll: [39.99302, -75.12027], re: /Kensington/, n: 'a refrigerator under the El in Kensington', p: [0, .22, .05], hi: 'Close the door, you’re letting the future out.',
      riddle: 'Under the El on Kensington Avenue somebody put out a refrigerator. Nobody checked who was in it.',
      make(g, G) { const c = '#e8dcc0'; g.bx(0, 0, -.42, 1.1, 2.5, .08, c); for (const s of [-1, 1]) g.bx(s * .53, 0, 0, .07, 2.5, .84, c); g.bx(0, 2.44, 0, 1.13, .08, .86, c); g.bx(0, 0, 0, 1.1, .2, .84, c); g.bx(-1.02, .06, .72, .1, 2.4, .95, c, { ry: -.2 }); g.box(0, 2.36, .1, .4, .05, .2, '#fff6d0', { glow: 2.4 }); g.bx(.36, .2, .2, .16, .3, .16, '#f2f5f7'); g.bx(-.36, .2, .22, .18, .14, .18, '#d99a4e'); sign(G, 'BEST BEFORE: YOU KNOW WHEN', 2.66, .4, 1.2); },
      col: [[0, -.42, .56, .06], [-.53, 0, .06, .44], [.53, 0, .06, .44]] },
    { id: 'float', ll: [40.00467, -75.18772], re: /Ridge/, n: 'the air above Ridge Avenue, by Laurel Hill Cemetery', p: [0, 1.1, 0, 1], float: 1, hi: 'I’m not floating. The city is sinking politely.',
      riddle: 'By the old cemetery on Ridge Avenue the neighbors are very quiet, and I don’t like to touch the ground.',
      make(g) { g.add('cyl24', 0, .03, 0, 1.1, .05, 1.1, '#3a2264'); g.add('torusT', 0, .07, 0, 1, 1, .7, GOLD, { rx: Math.PI / 2, glow: 1.2 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; g.cyl(Math.cos(a) * 1.02, .05, Math.sin(a) * 1.02, .05, .14 + (i % 3) * .07, '#f2efe6'); g.add('cone4', Math.cos(a) * 1.02, .27 + (i % 3) * .07, Math.sin(a) * 1.02, .025, .09, .025, '#ffb347', { glow: 2.4 }); } }, col: [] },
    { id: 'pool', ll: [40.08574, -75.39300], re: /North Gulph/, n: 'a kiddie pool in King of Prussia', p: [0, -.3, -.1, 1], hi: 'They built the biggest mall for miles, and I got the pool. Who’s the king of Prussia NOW?',
      riddle: 'Out where the malls grow I rule a small, round, inflatable sea.',
      make(g) { g.add('cyl24', 0, .1, 0, 1.25, .06, 1.25, '#4ab8e8'); for (const [y, c] of [[.12, '#ff7ad8'], [.29, GOLD], [.46, '#4ab8e8']]) g.add('torus', 0, y, 0, 1.25, 1.25, .55, c, { rx: Math.PI / 2 }); g.add('cyl24', 0, .3, 0, 1.2, .02, 1.2, '#8fdcf4'); orb(g, .75, .32, .4); g.rod(V3(-.8, .3, -.5), V3(-1, 2.3, -.7), .03, '#f2f0ea'); g.add('cone', -1, 2.35, -.7, 1.1, .4, 1.1, '#5cffb0'); },
      col: [[0, 0, .95, .95]] },
    { id: 'cart', ll: [39.93374, -75.14376], re: /Columbus/, n: 'a shopping cart on Columbus Boulevard', p: [0, .6, -.15], hi: 'One wheel sticks. That’s how you know it’s destiny and not just a cart.',
      riddle: 'My chariot has four wheels and one of them hates me. Look down by the river on Columbus Boulevard.',
      make(g, G) { const c = '#b8bec4'; for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) g.box(s * .42, .62 + i * .13, 0, .025, .025, 1.25, c); for (let i = 0; i < 7; i++) { g.box(s * .42, .88, -.6 + i * .2, .02, .54, .02, c); if (i < 5) g.box(-.4 + i * .2, .88, s * .62, .02, .54, .02, c); } for (let i = 0; i < 5; i++) g.box(0, .62 + i * .13, s * .62, .84, .025, .025, c); for (const z of [-.5, .5]) { g.rod(V3(s * .36, .16, z), V3(s * .4, .62, z), .02, c); g.add('cyl', s * .36, .09, z, .09, .05, .09, '#17181b', { rz: Math.PI / 2 }); } } g.box(0, .6, 0, .84, .03, 1.24, c); g.box(0, 1.24, -.74, .9, .05, .05, '#c8202a'); sign(G, 'EXPRESS LANE', .9, .65, .7); },
      col: [[0, 0, .46, .72]] },
    { id: 'bags', ll: [39.87926, -75.24168], re: /Arrivals/, n: 'a baggage carousel outside the airport', p: [0, -.02, 1.22, 1], spin: 1, hi: 'Nobody has claimed me since 1974. Round I go.',
      riddle: 'Go where people wait for bags. Mine never came, so I took its place, and now I go around.',
      make(g) { g.add('cyl24', 0, .22, 0, 1.6, .44, 1.6, '#5a6068'); g.add('cyl24', 0, .45, 0, 1.56, .04, 1.56, '#22252a'); g.add('cone', 0, .72, 0, .5, .5, .5, '#c8ccd0'); for (const [a, c] of [[2.1, '#c8202a'], [3.3, '#2f6fd0'], [4.6, '#3f8f5a']]) { g.bx(Math.cos(a) * 1.05, .47, Math.sin(a) * 1.05, .6, .42, .3, c, { ry: -a }); g.box(Math.cos(a) * 1.05, .94, Math.sin(a) * 1.05, .22, .05, .04, '#17181b', { ry: -a }); } },
      col: [[0, 0, 1.45, 1.45]] },
    { id: 'end', st: ['B', 'Tasker-Morris'], n: 'the far end of the Tasker-Morris platform', p: [0, 0, 0, 1], hi: 'You walked past the last bench. Nobody walks past the last bench.',
      riddle: 'Down where the Broad Street Line runs, at Tasker-Morris, keep walking when the benches stop.',
      make(g, G) { g.bx(0, 0, -.12, .5, .42, .5, '#6b4a2a'); g.bx(0, 0, .85, 1.3, .7, .7, PURPLE); g.box(0, .72, .85, 1.36, .03, .76, GOLD); orb(g, 0, .73, .85); for (let i = 0; i < 4; i++) g.box(-.45 + i * .16, .74, .98, .1, .01, .16, '#f2efe6', { ry: i * .2 - .3 }); sign(G, 'FORTUNES · EXACT CHANGE', .4, 1.21, 1.1); }, col: [] }
  ];

  /* one place with him in it */
  function build(s) {
    const G = new T3.Group(), g = new GB(), m = body(s.p[3]);
    s.make(g, G); G.add(g.mesh());
    m.position.set(s.p[0], s.p[1], s.p[2]); m.userData.walk(s.p[3] ? -1 : 0); G.add(m); G.userData.dox = m;
    return G;
  }
  PLACEHOOK.push(() => {
    for (const s of SPOTS) {
      if (s.st) { const t = s.stop = LN[s.st[0]].st.find(q => q.name === s.st[1]); if (t) { s.x = t.x; s.z = t.z; s.ok = 1; } continue; }
      const q = siteOnRoad(s.ll[0], s.ll[1], 3.4, 3.4, s.re); if (!q) continue;
      s.ok = 1; s.ry = q.ry; s.x = q.x - Math.sin(q.ry) * 1.9; s.z = q.z - Math.cos(q.ry) * 1.9; s.on = ROADS[q.r].n;
      KEEP.push({ x: s.x, z: s.z, w: 2.4, d: 2.4, c: Math.cos(q.ry), s: Math.sin(q.ry) });
    }
  });

  /* ---------------- being somewhere, and then somewhere else ---------------- */
  let here = null, prop = null, under = null;
  const spot = () => SPOTS[wise().at] || SPOTS[0];
  function other(i, seen) { // somewhere new first
    const all = SPOTS.map((s, k) => k).filter(k => k !== i && SPOTS[k].ok), fresh = all.filter(k => !seen.includes(SPOTS[k].id));
    return pick(fresh.length ? fresh : all);
  }
  function place() { // the world follows the save, also after a load
    const s = spot(); if (here === s) return;
    if (prop) { Props.rm(prop); prop = null; }
    if (under) { disposeTree(under); under = null; }
    here = s;
    if (!s.st && s.ok) prop = Props.add(s.x, s.z, 170, () => build(s), { ry: s.ry, col: s.col });
  }
  function move() {
    const w = wise(); w.at = SPOTS[w.next]?.ok && w.next !== w.at ? w.next : other(w.at, w.seen); w.next = other(w.at, [...w.seen, SPOTS[w.at].id]); w.talked = 0;
    place(); Game.store();
  }
  /* he sits past the last bench: the platform's own group carries him */
  function platform() {
    if (here && here.stop && typeof Live !== 'undefined' && Live.want) { // the city's own station: on the platform itself, near its end
      const q = here.pos = here.pos || LiveRail.spot(here.stop, 999), P = Game.P, by = q && Math.hypot(P.x - q.x, P.z - q.z) < 160 && LiveRail.on === false;
      if (by && !under) { under = build(here); under.position.set(q.x, q.y, q.z); under.rotation.y = q.yaw; W.city.add(under); } else if (!by && under) { disposeTree(under); under = null; } return;
    }
    const s = here, S = s && s.stop && Sta.map.get(s.stop);
    if (under && (!S || under.parent !== S.grp)) under = null; // went with the station
    if (S && !under) { under = build(s); under.position.set(0, S.ph, s.pz = 2.2 - platEnds(s.stop)[1]); S.grp.add(under); }
  }
  const stage = () => prop ? prop.m : under;
  const dist = () => { const P = Game.P, s = here; return s.pos ? Math.hypot(P.x - s.pos.x, P.z - s.pos.z) + Math.abs(P.y - s.pos.y) * 4 : s.st ? Game.mode === 'platform' && Game.st === s.stop ? 0 : 1e9 : Game.mode === 'street' ? Math.hypot(P.x - s.x, P.z - s.z) : 1e9; };

  /* ---------------- what comes true ---------------- */
  const FATES = {
    coin: ['Money is walking toward you. It has little legs. Two minutes, no more.', () => Game.earn(8 + Math.floor(Math.random() * 23), 'As foretold')],
    legs: ['Your legs will remember being nine years old.', () => { Game.buff.speed = Math.max(Game.buff.speed || 0, 120); UI.toast('As foretold', 'Your legs feel nine years old. Fast feet for two minutes.', 4); }],
    warm: ['Somebody will think of you with soup in their heart. You’ll feel it in your ribs.', () => { Game.heal(60, true); UI.toast('As foretold', 'A warm feeling. +60 Health.', 4); }],
    sky: ['The sky will change its mind.', () => { W.weather = W.weather === 'clear' ? 'rain' : 'clear'; Game.weT = 150; UI.toast('As foretold', W.weather === 'rain' ? 'Rain.' : 'It clears up.', 4); }],
    bird: ['A pigeon will speak to you. Don’t answer. It isn’t a good listener.', () => UI.say('Pigeon', 'He told you I’d say this, didn’t he.')],
    mind: ['A voice will say exactly what you’re thinking, and you’ll be annoyed.', () => UI.say('A voice', 'I could really go for a cheesesteak.')]
  };
  function tell() {
    const w = wise(), S = Game.save;
    if (w.fate) return say(`One future at a time. Yours is still in the oven: “${FATES[w.fate.k]?.[0] || 'Wait.'}”`);
    const free = !w.n || S.items.thirdeye;
    if (!free && !Bank.pay(FEE, 'A fortune')) return say(`The future costs ${FEE} dollars. You don’t have it. I knew that. I wanted to see your face.`);
    const k = w.n ? pick(Object.keys(FATES).filter(f => f !== 'sky' || !Net.id)) : 'coin';
    w.n++; w.fate = { k, t: 45 + Math.floor(Math.random() * 60) };
    chime(); UI.hud(); Game.store();
    say(['He puts two fingers on the third eye. A bus goes by. He nods at the bus.', FATES[k][0]]);
  }
  function fate(dt) {
    const f = wise().fate; if (!f || Combat.on || Game.down || UI.open || UI.fading) return;
    if ((f.t -= dt) > 0) return;
    wise().fate = null; if (FATES[f.k]) { chime(); FATES[f.k][1](); } Game.store();
  }
  const chime = () => [523, 659, 880, 1319].forEach((n, i) => Snd.tone(n, .7, { v: .1, type: 'triangle', del: i * .11 }));

  /* ---------------- what he knows ---------------- */
  const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  function facts() { // all of it true right now
    const S = Game.save, P = Game.P, L = [], street = Game.mode === 'street', t = Math.floor(W.day * 1440) % 1440, h = Math.floor(t / 60);
    L.push(`It is ${h % 12 || 12}:${String(t % 60).padStart(2, '0')} ${h < 12 ? 'in the morning' : 'in the P.M.'}. I don’t own a watch. A watch owns me.`);
    L.push(`You have ${count(Math.floor(S.cash), 'dollar')} on you. ${S.cash < 20 ? 'Light pockets, heavy feet.' : 'Keep a hand on that. There are pickpockets.'}`);
    L.push(S.stats.rides ? `You’ve boarded ${count(S.stats.rides, 'ride')} in this city. You never thanked one driver. I counted.` : 'You haven’t boarded one single ride yet. The train knows. The train is hurt.');
    L.push(`${count(HUBS.length - Game.count(), 'stamp')} still missing from your passport. ${HUBS.length === Game.count() ? 'You went everywhere. Now what?' : 'One of them smells like onions.'}`);
    if (S.stats.goons) L.push(`${count(S.stats.goons, 'goon')} met your fists. Every one of them has a mother who also doesn’t like him.`);
    const g = Stomach.gut(); if (!g.off && g.jam) L.push('You’re backed up. I don’t need a third eye for that. Eat a peach.');
    if (street) {
      const N = Peds.a.filter(p => p.r && Math.hypot(p.x - P.x, p.z - P.z) < 40), armed = N.filter(p => Owners.has(p)).length;
      L.push(`${count(N.length, 'stranger')} within shouting distance. ${armed ? `${armed === 1 ? 'One of them has' : armed + ' of them have'} a gun. Be polite.` : 'Not one of them has a gun. Shout away.'}`);
      L.push(Sub.below(P.x, P.z) ? 'There’s a train tunnel right under your shoes. Feel that? That’s somebody late for work.' : 'There’s no tunnel under us. Just dirt, pipes, and one guy named Frank.');
    }
    return L;
  }
  const WANT = {
    hub: ['A stamp', () => HUBS.filter(h => h.pos && !Game.save.stamps[h.id]).map(h => ({ n: h.name, x: h.pos.x, z: h.pos.z }))],
    friend: ['A friend', () => Object.keys(FRIENDS).filter(id => FRIENDS[id].x !== undefined && !Pals.done(id)).map(id => ({ n: FRIENDS[id].name, x: FRIENDS[id].x, z: FRIENDS[id].z }))],
    gnome: ['A gnome', () => Gnomes.a.filter(q => !six().gn.includes(q.id)).map(q => ({ n: 'A garden gnome', x: q.x, z: q.z, hood: q.n }))]
  };
  function find(k) {
    const p = Game.mapPos(), q = WANT[k][1]().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!q) return say('You found all of those. Even I was surprised, and I knew.');
    Game.save.wp = { x: q.x, z: q.z, n: q.n }; Game.save.track = null; Game.reguide(); Game.store();
    say(`${q.n}, in ${q.hood || hoodAt(q.x, q.z).n}. I put it on your map. Don’t ask how I got into your map.`);
  }
  const lost = () => { const c = Object.keys(WANT).filter(k => WANT[k][1]().length); return c.length ? run(['You’re missing something. Everybody is. Which hole should we look in?'], [...c.map(k => [WANT[k][0], () => find(k)]), ['Never mind', () => menu()]]) : say('You’re missing nothing. I’ve never seen that before. It’s a little scary.'); };

  /* ---------------- talking ---------------- */
  const ELSE = ['What else? I know what else. Ask anyway.', 'Go on. I’ve already heard it, but go on.', 'There’s another question in there. It’s wearing a hat.'];
  const run = (lines, ch) => Talk.run('wisedox', lines, null, ch);
  const say = l => run([].concat(l), [['Ask something else', () => menu()], ['Goodbye, wise one', null]]);
  function menu(lines) {
    const S = Game.save, free = !wise().n || S.items.thirdeye;
    run(lines || [pick(ELSE)], [[`Tell my fortune (${free ? 'free' : '$' + FEE})`, tell], ['What am I missing?', lost], ['What do you see?', () => say(mix10(facts()).slice(0, 2))], ['Where will you be next?', () => say(['Next? I’m already there. I’m only visiting here.', SPOTS[wise().next].riddle])], ['Goodbye, wise one', null]]);
  }
  const KNOWN = ['You again. I set out a chair for you. Then I sat in it.', 'You found me. I let you. Both are true.', 'Maddox up in Manayunk? No relation. He owes himself ten dollars, though.', 'I was old when the El was wood. I was wise by about Tuesday.'];
  function talk() {
    const w = wise(), s = spot(), S = Game.save, first = !w.seen.length, fresh = !w.seen.includes(s.id), L = [s.hi];
    if (first) L.push('I am mighty old. I am wise. I am dox. The x is silent, and so was I, for most of the seventies.', 'I know all. Ask. When you go, I go too, and never where you’d think to look.'); else if (fresh || !w.talked) L.push(pick(KNOWN));
    w.talked = 1;
    if (fresh) {
      w.seen.push(s.id); Snd.play('stamp');
      const all = SPOTS.filter(q => q.ok).every(q => w.seen.includes(q.id));
      if (all && !S.items.thirdeye) { S.items.thirdeye = 1; Game.earn(500, 'Found him everywhere', true); L.push('That’s every place I have. Nobody ever does that. Here, take my third eye. I’ve got two more.'); UI.toast('The third eye', ITEMS.thirdeye[2], 7); }
      else { Game.earn(10, 'Found him', true); UI.toast(`Found ${NAME}`, `In ${s.n}. ${w.seen.length} of ${SPOTS.length} weird places. +$10`, 5); }
    }
    Game.store(); menu(L);
  }

  /* ---------------- every frame ---------------- */
  const _v = V3(); let puff = 0;
  function tick(dt) {
    fate(dt);
    if (Game.mode === 'title') return;
    place(); platform();
    const w = wise(), d = dist(), G = stage();
    if (w.talked && !Talk.on && !UI.open && d > 60) { move(); return; }
    if (!G || d > 60) return;
    const m = G.userData.dox, t = U.time.value, s = here;
    if (s.spin) G.rotation.y += dt * .35;
    else if (!s.st) { const a = clamp(angDiff(s.ry, Math.atan2(Game.P.x - s.x, Game.P.z - s.z)), -1, 1); m.rotation.y = damp(m.rotation.y, d < 12 ? a : 0, 4, dt); }
    if (s.float) m.position.y = s.p[1] + Math.sin(t * 1.3) * .14;
    if ((puff -= dt) < 0) { puff = .3; m.getWorldPosition(_v); _v.y += s.p[3] ? 1.5 : 1.9; FX8.emit(1, _v, { c: pick(['#b48aff', '#5cffe0', GOLD]), k: 3, sp: .3, r: .5, life: 2, s: .07, g: -.05 }); }
  }
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (this.playing()) tick(dt); };
  INTER.push((add, a, m, P) => {
    if (!here || Combat.on || Miss.on || Game.veh) return;
    if (m === 'street' && !here.st && !Under() && !Home.in) add(here.x, here.z, 3.6, `Talk to ${NAME}`, talk, -1.5);
    if (m === 'street' && here.pos && under && Math.abs(P.y - here.pos.y) < 2.5) add(here.pos.x, here.pos.z, 3, `Talk to ${NAME}`, talk, -1.5);
    if (m === 'platform' && under && Game.st === here.stop) add(0, here.pz + .6, 2.6, `Talk to ${NAME}`, talk, -1.5);
  });

  /* ---------------- the leads list, the map and dev mode ---------------- */
  // the pin is a rumor: some way off, until you have the third eye
  const about = () => { const s = spot(), i = wise().at; return s.st || Game.save.items.thirdeye ? { x: s.x, z: s.z } : { x: s.x + Math.cos(i * 2.4) * 30, z: s.z + Math.sin(i * 2.4) * 30 }; };
  const lead = () => { const w = wise(); return { n: NAME, d: `Fortune teller. “${spot().riddle}”`, s: `${w.seen.length} of ${SPOTS.length}`, ...about() }; };
  const list = Leads.list, pins = cityPins, cat = MapV.cat, places = DevUI.places, missions = DevUI.missions;
  Leads.list = function () { return list.call(this).concat({ ...lead(), fish: 1 }); }; // fish: headliners.js makes no pin of its own from it; the one below moves with him
  cityPins = all => {
    const q = lead(), out = [{ k: 'seer', name: NAME, d: q.d, x: q.x, z: q.z, b: 'x', bg: PURPLE, fg: GOLD }];
    if (Game.save.items.thirdeye && !all) for (const n of Gnomes.a) if (!Disc.has('g:' + n.id) && !six().gn.includes(n.id)) out.push({ k: 'trip', name: 'A garden gnome', d: 'The third eye sees it.', x: n.x, z: n.z, b: 'g', bg: '#3f8f5a' });
    return pins(all).concat(out);
  };
  MapV.cat = function (t, o) { return o && o.k === 'seer' ? 'ppl' : cat.call(this, t, o); };
  const at = s => s.st ? { n: '', x: s.x, z: s.z } : { n: '', x: s.x + Math.sin(s.ry) * 3, z: s.z + Math.cos(s.ry) * 3, a: s.ry };
  DevUI.places = function () { const A = places.call(this); if (!A.some(p => p.wise)) for (const s of SPOTS) if (s.ok && !s.st) A.push({ c: 'Leads', s: NAME, ...at(s), n: `Weird place: ${s.n}`, f: `${NAME} ${s.n}`.toLowerCase(), wise: 1 }); return A; };
  DevUI.missions = function () {
    const w = wise(); return missions.call(this).concat({
      k: 'Leads', n: NAME, s: `Found in ${w.seen.length} of ${SPOTS.length} places`, d: !!Game.save.items.thirdeye, go: () => this.to(at(spot())), start: () => { if (this.busy()) return; this.stop(); if (spot().st) move(); this.to(at(spot()), 1); this.soon(talk); },
      fin: () => { this.stop(); w.seen = SPOTS.map(s => s.id); Game.save.items.thirdeye = 1; }, reset: () => { this.stop(); Game.save.wise = JSON.parse(JSON.stringify(WISE0)); delete Game.save.items.thirdeye; }
    });
  };
  return { SPOTS, FATES, facts, talk, tell, find, move, spot, tick, at, lead, stage };
})();
