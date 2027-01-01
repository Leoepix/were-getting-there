/* wise-dox.js: mighty old x wise dox, a fortune teller who knows all. He sits somewhere odd, and once you have talked and walked off he is somewhere else.
   What he says about the player, the street and what is left to find is read from the game, so it is true. A fortune he sells really happens a minute or two later (FATES).
   SPOTS are the places: `ll` and `re` find the sidewalk of a real street, `st` puts him at the far end of a station platform instead. He is one quest that moves (id 'wise').
   Until you have the third eye the pin is a rumor, about a hundred meters off, and his riddle is the hint. Saved in Game.save.wise. */
'use strict';
Ride.FIELDS.wise = v => { const n = (k, b, d = 0) => Number.isFinite(v?.[k]) ? Math.round(clamp(v[k], 0, b)) : d; return { at: n('at', 11), next: n('next', 11, 1), seen: Array.isArray(v?.seen) ? [...new Set(v.seen)].filter(s => typeof s === 'string').slice(0, 12) : [], n: n('n', 1e6), talked: v?.talked ? 1 : 0, fate: typeof v?.fate?.k === 'string' && Number.isFinite(v.fate.t) ? { k: v.fate.k, t: v.fate.t } : null }; };
const wise = () => Game.save.wise;
CAST.wisedox = { name: 'mighty old x wise dox', tag: 'Knows all. Won’t say how.' };
ITEMS.thirdeye = ['The third eye', 0, 'The exact spot of mighty old x wise dox shows on the map, and his fortunes are free.', 'Find mighty old x wise dox in every one of his places'];

const Wise = (() => {
  const NAME = CAST.wisedox.name, FEE = 5, XP = 25, ALL = 400, GONE = 90, Me_ = () => Quests.by.wise;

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
    { id: 'booth', ll: [39.95124, -75.24328], re: /S 60TH ST/, n: 'a phone booth in Cobbs Creek', p: [0, .1, -.1], hi: 'It’s for you. It was always for you. I hung up, though.',
      riddle: 'I stand in a glass box out by Cobbs Creek, waiting for a call nobody makes any more.',
      make(g, G) { for (const x of [-.6, .6]) for (const z of [-.6, .6]) g.bx(x, 0, z, .08, 2.5, .08, '#b81a24'); g.bx(0, 0, 0, 1.28, .1, 1.28, '#5a5f66'); g.bx(0, 2.46, 0, 1.36, .3, 1.36, '#b81a24'); g.bx(0, .1, -.6, 1.2, 2.36, .04, '#8fb8c8'); for (const s of [-1, 1]) { g.bx(s * .6, .1, 0, .03, .7, 1.14, '#b81a24'); g.bx(s * .6, 1.3, 0, .03, .05, 1.14, '#b81a24'); } g.bx(.3, 1.15, -.52, .3, .5, .12, '#17181b'); g.rod(V3(.2, 1.4, -.44), V3(.2, .7, -.36), .012, '#8a9298'); g.sph(.2, .66, -.36, .04, '#17181b'); sign(G, 'TELEPHONE TO BEYOND', 2.61, .7, 1.2); },
      col: [[0, -.6, .66, .06], [-.6, 0, .05, .6], [.6, 0, .05, .6]] },
    { id: 'dumpster', ll: [39.95425, -75.15641], re: /N 10TH ST/, n: 'a dumpster in Chinatown', p: [0, .55, 0], hi: 'Mind the corner office. It’s a corner. It’s an office.',
      riddle: 'Near the Friendship Gate I keep an office with no door, only a lid.',
      make(g, G) { for (const s of [-1, 1]) { g.bx(s * 1.02, .12, 0, .07, 1.2, 1.3, '#2f6b4a'); g.bx(0, .12, s * .64, 2.1, s > 0 ? 1.05 : 1.35, .07, '#2f6b4a'); g.bx(s * .8, 0, 0, .12, .14, 1, '#17181b'); } g.bx(0, .12, 0, 2, .5, 1.24, '#26292e'); g.box(0, 1.85, -.86, 2.1, .06, 1.1, '#22513a', { rx: 1.3 }); for (let i = 0; i < 6; i++) g.sph(-.8 + i * .32, .7, (i % 2 ? .4 : -.4), .2, ['#17181b', '#2b2d33', '#f0ece2'][i % 3]); sign(G, 'ADVICE · NO REFUNDS', .72, .69, 1.7); },
      col: [[0, 0, 1.08, .7]] },
    { id: 'potty', ll: [39.90779, -75.17403], re: /^S BROAD ST/, n: 'a portable toilet by the stadiums', p: [0, .16, .12], hi: 'Occupied. By WISDOM. Come closer. Not that close.',
      riddle: 'Where seventy thousand people scream on Sundays, I found the one quiet room. The door doesn’t lock.',
      make(g, G) { g.bx(0, 0, 0, 1.3, .14, 1.3, '#5a6474'); for (const s of [-1, 1]) g.bx(s * .62, .14, 0, .06, 2.1, 1.24, '#2f7fd0'); g.bx(0, .14, -.6, 1.24, 2.1, .06, '#2f7fd0'); g.bx(0, 2.24, 0, 1.36, .14, 1.36, '#f0f2f4'); g.bx(-1.05, .14, .92, .06, 2.05, 1.1, '#2468b0'); g.bx(0, .14, -.36, .9, .5, .4, '#e8ebee'); for (let i = 0; i < 9; i++) { const c = ['#ff7ad8', GOLD, '#5cffe0'][i % 3]; for (let k = 0; k < 3; k++) g.sph(-.52 + i * .13, 2.16 - k * .1, .6, .025, c, { glow: .5 }); } sign(G, 'THE ORACLE IS IN', 2.5, .6, 1.3); },
      col: [[0, -.6, .66, .06], [-.62, 0, .06, .62], [.62, 0, .06, .62]] },
    { id: 'guard', ll: [40.01131, -75.15193], re: /^GERMANTOWN AVE/, n: 'a lifeguard chair near Germantown and Erie', p: [0, 1.66, .1, 1], hi: 'No running. No diving. No beach, either, not for another nine thousand years. I’m early.',
      riddle: 'I guard a beach on Germantown Avenue, up by Erie. The ocean is sixty miles off. I’m early.',
      make(g, G) { for (const s of [-1, 1]) { g.rod(V3(s * .75, 0, .7), V3(s * .45, 2, .3), .06, '#f2f0ea'); g.rod(V3(s * .75, 0, -.7), V3(s * .45, 3, -.35), .06, '#f2f0ea'); g.box(s * .46, 2.42, 0, .08, .07, .7, '#f2f0ea'); } for (let i = 0; i < 5; i++) g.box(0, .35 + i * .35, .64 - i * .07, 1.36 - i * .11, .07, .1, '#f2f0ea'); g.box(0, 2.08, .02, 1, .08, .72, '#f2f0ea'); g.box(0, 2.6, -.35, .96, .7, .06, '#c8202a'); g.cyl(.62, 0, -.4, .04, 4.2, '#d8d3c8'); g.add('cone', .62, 4.2, -.4, 1.3, .5, 1.3, '#c8202a'); g.add('torusT', -.72, 1.2, .55, .26, .26, 1.4, '#f07a2a'); sign(G, 'SWIM AT YOUR OWN FATE', 1.12, .64, 1.2); },
      col: [[0, 0, .8, .75]] },
    { id: 'boat', ll: [39.96939, -75.18630], re: /KELLY DR/, n: 'a rowboat on dry land near Boathouse Row', p: [0, -.14, -.1, 1], hi: 'Everybody laughs at the boat. Everybody laughs until the weather.',
      riddle: 'I’m in my boat by the boathouses. The river is over there. It knows where to find me.',
      make(g, G) { for (const s of [-1, 1]) { g.box(s * .6, .42, 0, .07, .5, 2.6, '#8a4a2a', { rz: s * -.22 }); g.box(s * .3, .42, 1.6, .07, .5, .95, '#8a4a2a', { ry: s * -.68 }); g.rod(V3(s * .5, .7, .2), V3(s * 1.7, .08, .7), .03, '#d8b27a'); g.box(s * 1.8, .08, .75, .5, .03, .16, '#c8202a', { ry: -s * .4 }); } g.box(0, .2, .2, 1.1, .06, 3, '#6b3a20'); g.box(0, .42, -1.28, 1.2, .5, .07, '#8a4a2a'); g.box(0, .44, -.15, 1.2, .06, .4, '#d8b27a'); g.cyl(-.48, .5, .9, .03, 1.2, '#d8b27a'); g.sph(-.48, 1.78, .9, .1, GOLD, { glow: 1.6 }); sign(G, 'S.S. TOLD YOU SO', .5, -1.33, .9); },
      col: [[0, .1, .75, 1.5]] },
    { id: 'tub', ll: [40.05036, -75.22187], re: /^HENRY AVE/, n: 'a bathtub on Henry Avenue', p: [0, .0, -.25, 1], hi: 'The water’s cold. The water’s been cold since 1983. You were going to ask.',
      riddle: 'Up by the Wissahickon there’s a bathtub with no bathroom. Knock on something.',
      make(g) { for (const s of [-1, 1]) { g.box(s * .5, .5, 0, .1, .6, 1.8, '#f4f4f0'); g.box(0, .5, s * .92, 1.1, .6, .1, '#f4f4f0'); for (const z of [-.7, .7]) g.sph(s * .42, .12, z, .1, GOLD); } g.box(0, .24, 0, 1, .08, 1.8, '#f4f4f0'); g.box(0, .62, .1, .92, .04, 1.66, '#9ad4e8'); for (let i = 0; i < 16; i++) g.sph(-.4 + (i * .37) % .8, .66, .15 + (i * .29) % .7, .07 + (i % 3) * .025, '#ffffff'); g.cyl(0, .8, .92, .03, .3, '#c8ccd0'); g.box(0, 1.1, .82, .05, .05, .24, '#c8ccd0'); g.sph(.25, .74, .55, .07, '#f5c800'); g.sph(.25, .83, .59, .045, '#f5c800'); g.box(.25, .825, .64, .03, .015, .03, '#f07a2a'); },
      col: [[0, 0, .6, 1]] },
    { id: 'fridge', ll: [39.99302, -75.12027], re: /^KENSINGTON AVE/, n: 'a refrigerator under the El in Kensington', p: [0, .22, .05], hi: 'Close the door, you’re letting the future out.',
      riddle: 'Under the El on Kensington Avenue somebody put out a refrigerator. Nobody checked who was in it.',
      make(g, G) { const c = '#e8dcc0'; g.bx(0, 0, -.42, 1.1, 2.5, .08, c); for (const s of [-1, 1]) g.bx(s * .53, 0, 0, .07, 2.5, .84, c); g.bx(0, 2.44, 0, 1.13, .08, .86, c); g.bx(0, 0, 0, 1.1, .2, .84, c); g.bx(-1.02, .06, .72, .1, 2.4, .95, c, { ry: -.2 }); g.box(0, 2.36, .1, .4, .05, .2, '#fff6d0', { glow: 2.4 }); g.bx(.36, .2, .2, .16, .3, .16, '#f2f5f7'); g.bx(-.36, .2, .22, .18, .14, .18, '#d99a4e'); sign(G, 'BEST BEFORE: YOU KNOW WHEN', 2.66, .4, 1.2); },
      col: [[0, -.42, .56, .06], [-.53, 0, .06, .44], [.53, 0, .06, .44]] },
    { id: 'float', ll: [40.00467, -75.18772], re: /^RIDGE AVE/, n: 'the air above Ridge Avenue, by Laurel Hill Cemetery', p: [0, 1.1, 0, 1], float: 1, hi: 'I’m not floating. The city is sinking politely.',
      riddle: 'By the old cemetery on Ridge Avenue the neighbors are very quiet, and I don’t like to touch the ground.',
      make(g) { g.add('cyl24', 0, .03, 0, 1.1, .05, 1.1, '#3a2264'); g.add('torusT', 0, .07, 0, 1, 1, .7, GOLD, { rx: Math.PI / 2, glow: 1.2 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; g.cyl(Math.cos(a) * 1.02, .05, Math.sin(a) * 1.02, .05, .14 + (i % 3) * .07, '#f2efe6'); g.add('cone4', Math.cos(a) * 1.02, .27 + (i % 3) * .07, Math.sin(a) * 1.02, .025, .09, .025, '#ffb347', { glow: 2.4 }); } }, col: [] },
    { id: 'pool', ll: [40.08574, -75.39300], re: /GULPH/, n: 'a kiddie pool in King of Prussia', p: [0, -.3, -.1, 1], hi: 'They built the biggest mall for miles, and I got the pool. Who’s the king of Prussia NOW?',
      riddle: 'Out where the malls grow I rule a small, round, inflatable sea.',
      make(g) { g.add('cyl24', 0, .1, 0, 1.25, .06, 1.25, '#4ab8e8'); for (const [y, c] of [[.12, '#ff7ad8'], [.29, GOLD], [.46, '#4ab8e8']]) g.add('torus', 0, y, 0, 1.25, 1.25, .55, c, { rx: Math.PI / 2 }); g.add('cyl24', 0, .3, 0, 1.2, .02, 1.2, '#8fdcf4'); orb(g, .75, .32, .4); g.rod(V3(-.8, .3, -.5), V3(-1, 2.3, -.7), .03, '#f2f0ea'); g.add('cone', -1, 2.35, -.7, 1.1, .4, 1.1, '#5cffb0'); },
      col: [[0, 0, .95, .95]] },
    { id: 'cart', ll: [39.93374, -75.14376], re: /COLUMBUS BLVD/, n: 'a shopping cart on Columbus Boulevard', p: [0, .6, -.15], hi: 'One wheel sticks. That’s how you know it’s destiny and not just a cart.',
      riddle: 'My chariot has four wheels and one of them hates me. Look down by the river on Columbus Boulevard.',
      make(g, G) { const c = '#b8bec4'; for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) g.box(s * .42, .62 + i * .13, 0, .025, .025, 1.25, c); for (let i = 0; i < 7; i++) { g.box(s * .42, .88, -.6 + i * .2, .02, .54, .02, c); if (i < 5) g.box(-.4 + i * .2, .88, s * .62, .02, .54, .02, c); } for (let i = 0; i < 5; i++) g.box(0, .62 + i * .13, s * .62, .84, .025, .025, c); for (const z of [-.5, .5]) { g.rod(V3(s * .36, .16, z), V3(s * .4, .62, z), .02, c); g.add('cyl', s * .36, .09, z, .09, .05, .09, '#17181b', { rz: Math.PI / 2 }); } } g.box(0, .6, 0, .84, .03, 1.24, c); g.box(0, 1.24, -.74, .9, .05, .05, '#c8202a'); sign(G, 'EXPRESS LANE', .9, .65, .7); },
      col: [[0, 0, .46, .72]] },
    { id: 'bags', ll: [39.87926, -75.24168], re: /ARRIVALS/, n: 'a baggage carousel outside the airport', p: [0, -.02, 1.22, 1], spin: 1, hi: 'Nobody has claimed me since 1974. Round I go.',
      riddle: 'Go where people wait for bags. Mine never came, so I took its place, and now I go around.',
      make(g) { g.add('cyl24', 0, .22, 0, 1.6, .44, 1.6, '#5a6068'); g.add('cyl24', 0, .45, 0, 1.56, .04, 1.56, '#22252a'); g.add('cone', 0, .72, 0, .5, .5, .5, '#c8ccd0'); for (const [a, c] of [[2.1, '#c8202a'], [3.3, '#2f6fd0'], [4.6, '#3f8f5a']]) { g.bx(Math.cos(a) * 1.05, .47, Math.sin(a) * 1.05, .6, .42, .3, c, { ry: -a }); g.box(Math.cos(a) * 1.05, .94, Math.sin(a) * 1.05, .22, .05, .04, '#17181b', { ry: -a }); } },
      col: [[0, 0, 1.45, 1.45]] },
    { id: 'end', st: ['B', 'Tasker-Morris'], n: 'the far end of the Tasker-Morris platform', p: [0, 0, 0, 1], hi: 'You walked past the last bench. Nobody walks past the last bench.',
      riddle: 'Down where the Broad Street Line runs, at Tasker-Morris, keep walking when the benches stop.',
      make(g, G) { g.bx(0, 0, -.12, .5, .42, .5, '#6b4a2a'); g.bx(0, 0, .85, 1.3, .7, .7, PURPLE); g.box(0, .72, .85, 1.36, .03, .76, GOLD); orb(g, 0, .73, .85); for (let i = 0; i < 4; i++) g.box(-.45 + i * .16, .74, .98, .1, .01, .16, '#f2efe6', { ry: i * .2 - .3 }); sign(G, 'FORTUNES · EXACT CHANGE', .4, 1.21, 1.1); }, col: [] }
  ];

  /* one place with him in it: a prop on the sidewalk, and what you bump into */
  let dox = null, group = null;
  function build(q) {
    const s = spot(), G = group = new T3.Group(), g = new GB(), m = dox = body(s.p[3]); s.make(g, G); G.add(g.mesh()); m.position.set(s.p[0], s.p[1], s.p[2]); m.userData.walk(s.p[3] ? -1 : 0); G.add(m);
    return { m: [G], cols: s.col.map(([u, v, w, d]) => { const p = L2W({ x: q.spot.x, z: q.spot.z, ry: q.spot.a }, u, v); return { x: p.x, z: p.z, w, d, a: q.spot.a, y: 0 }; }) };
  }

  /* ---------------- being somewhere, and then somewhere else ---------------- */
  const spot = () => SPOTS[wise().at] || SPOTS[0];
  const other = (i, seen) => { const all = SPOTS.map((s, k) => k).filter(k => k !== i), fresh = all.filter(k => !seen.includes(SPOTS[k].id)); return pick(fresh.length ? fresh : all); }; // somewhere new first
  function find(q) { // his real place, once it is near enough to look at
    const s = spot(); if (!s.st) { s.look ??= { x: s.x, z: s.z }; return Quests.settle(s.look) ? s.look.spot : null; }
    const a = Stations.spot(s.st[1], 1e4, 0, 'S'), b = Stations.spot(s.st[1], 1e4 - 40, 0, 'S'); return { x: a.x, y: a.y, z: a.z, a: Math.atan2(b.x - a.x, b.z - a.z) };
  }
  function place() { // the quest follows the save
    const q = Me_(), s = spot(), i = wise().at, off = s.st || Game.save.items.thirdeye ? 0 : 100; if (!q) return;
    if (q.g) StarMissions.redraw('wise'); dox = group = null; Object.assign(q, { x: s.x + Math.cos(i * 2.4) * off, z: s.z + Math.sin(i * 2.4) * off, spot: null, area: hoodAt(s.x, s.z).n });
  }
  function move() {
    const w = wise(); w.at = w.next !== w.at ? w.next : other(w.at, w.seen); w.next = other(w.at, [...w.seen, SPOTS[w.at].id]); w.talked = 0; place(); Ride.store();
  }

  /* ---------------- what comes true ---------------- */
  const FATES = {
    coin: ['Money is walking toward you. It has little legs. Two minutes, no more.', () => Ride.earn(8 + Math.floor(Math.random() * 23), 'As foretold')],
    legs: ['Your legs will remember being nine years old.', () => { Game.buff.speed = Math.max(Game.buff.speed || 0, 120); Quests.wear(); UI.toast('As foretold', 'Your legs feel nine years old. Fast feet for two minutes.', 4); }],
    warm: ['Somebody will think of you with soup in their heart. You’ll feel it in your ribs.', () => { Hero.heal(Math.min(Hero.stat('health'), Game.save.hp + 60)); UI.toast('As foretold', 'A warm feeling. +60 Health.', 4); }],
    sky: ['The sky will change its mind.', () => { W.weather = W.weather === 'clear' ? 'rain' : 'clear'; UI.toast('As foretold', W.weather === 'rain' ? 'Rain.' : 'It clears up.', 4); }],
    bird: ['A pigeon will speak to you. Don’t answer. It isn’t a good listener.', () => UI.say('Pigeon', 'He told you I’d say this, didn’t he.')],
    mind: ['A voice will say exactly what you’re thinking, and you’ll be annoyed.', () => UI.say('A voice', 'I could really go for a cheesesteak.')]
  };
  function tell() {
    const w = wise(), S = Game.save;
    if (w.fate) return say(`One future at a time. Yours is still in the oven: “${FATES[w.fate.k]?.[0] || 'Wait.'}”`);
    const free = !w.n || S.items.thirdeye;
    if (!free && (S.cash < FEE || !Ride.pay(FEE, 'A fortune'))) return say(`The future costs ${FEE} dollars. You don’t have it. I knew that. I wanted to see your face.`);
    const k = w.n ? pick(Object.keys(FATES)) : 'coin'; w.n++; w.fate = { k, t: 45 + Math.floor(Math.random() * 60) }; chime(); Ride.store();
    say(['He puts two fingers on the third eye. A bus goes by. He nods at the bus.', FATES[k][0]]);
  }
  function fate(dt) {
    const f = wise().fate; if (!f || Combat.on || Hero.down || FriendKit.open() || !FriendKit.onStreet()) return; if ((f.t -= dt) > 0) return;
    wise().fate = null; if (FATES[f.k]) { chime(); FATES[f.k][1](); } Ride.store();
  }
  const chime = () => [523, 659, 880, 1319].forEach((n, i) => Snd.tone(n, .7, { v: .1, type: 'triangle', del: i * .11 }));

  /* ---------------- what he knows ---------------- */
  const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`, left = (...k) => Quests.list.filter(q => k.includes(q.kind) && !Quests.done(q));
  function facts() { // all of it true right now
    const S = Game.save, P = Game.P, L = [], t = Math.floor(W.day * 1440) % 1440, h = Math.floor(t / 60), n = left('food', 'fun').length;
    L.push(`It is ${h % 12 || 12}:${String(t % 60).padStart(2, '0')} ${h < 12 ? 'in the morning' : 'in the P.M.'}. I don’t own a watch. A watch owns me.`);
    L.push(`You have ${count(Math.floor(S.cash), 'dollar')} on you. ${S.cash < 20 ? 'Light pockets, heavy feet.' : 'Keep a hand on that. There are pickpockets.'}`);
    L.push(S.stats.rides ? `You’ve boarded ${count(S.stats.rides, 'ride')} in this city. You never thanked one driver. I counted.` : 'You haven’t boarded one single ride yet. The train knows. The train is hurt.');
    L.push(`${count(n, 'stamp')} still missing from your passport. ${n ? 'One of them smells like onions.' : 'You went everywhere. Now what?'}`);
    if (S.stats.goons) L.push(`${count(S.stats.goons, 'goon')} met your fists. Every one of them has a mother who also doesn’t like him.`);
    if (Sick.felt().length) L.push('You’re coming down with something. I don’t need a third eye for that. Go see the clinic.');
    L.push(`${count(Crowd.a.filter(p => Math.hypot(p.x - P.x, p.z - P.z) < 40).length, 'stranger')} within shouting distance. Shout away.`);
    return L;
  }
  const WANT = { hub: ['A stamp', () => left('food', 'fun')], friend: ['A friend', () => left('friend')], folk: ['A neighbor', () => left('neighbor')] };
  function seek(k) {
    const P = Game.P, q = WANT[k][1]().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (!q) return say('You found all of those. Even I was surprised, and I knew.');
    if (Game.save.track !== q.id) Quests.track(q.id); say(`${q.n}, in ${hoodAt(q.x, q.z).n}. I put it on your map. Don’t ask how I got into your map.`);
  }
  const lost = () => { const c = Object.keys(WANT).filter(k => WANT[k][1]().length); return c.length ? run(['You’re missing something. Everybody is. Which hole should we look in?'], [...c.map(k => [WANT[k][0], () => seek(k)]), ['Never mind', () => menu()]]) : say('You’re missing nothing. I’ve never seen that before. It’s a little scary.'); };

  /* ---------------- talking ---------------- */
  const ELSE = ['What else? I know what else. Ask anyway.', 'Go on. I’ve already heard it, but go on.', 'There’s another question in there. It’s wearing a hat.'];
  const run = (lines, ch) => Talk.run('wisedox', lines, null, ch);
  const say = l => run([].concat(l), [['Ask something else', () => menu()], ['Goodbye, wise one', null]]);
  function menu(lines) {
    const S = Game.save, free = !wise().n || S.items.thirdeye;
    run(lines || [pick(ELSE)], [[`Tell my fortune (${free ? 'free' : '$' + FEE})`, tell], ['What am I missing?', lost], ['What do you see?', () => say(Stand.shuffle(facts()).slice(0, 2))], ['Where will you be next?', () => say(['Next? I’m already there. I’m only visiting here.', SPOTS[wise().next].riddle])], ['Goodbye, wise one', null]]);
  }
  const KNOWN = ['You again. I set out a chair for you. Then I sat in it.', 'You found me. I let you. Both are true.', 'Maddox up in Manayunk? No relation. He owes himself ten dollars, though.', 'I was old when the El was wood. I was wise by about Tuesday.'];
  function talk() {
    const w = wise(), s = spot(), S = Game.save, first = !w.seen.length, fresh = !w.seen.includes(s.id), L = [s.hi]; if (Miss.busy()) return;
    if (first) L.push('I am mighty old. I am wise. I am dox. The x is silent, and so was I, for most of the seventies.', 'I know all. Ask. When you go, I go too, and never where you’d think to look.'); else if (fresh || !w.talked) L.push(pick(KNOWN));
    w.talked = 1;
    if (fresh) {
      w.seen.push(s.id); Snd.play('good'); if (S.track === 'wise') S.track = null; Skills.award(XP);
      if (SPOTS.every(q => w.seen.includes(q.id)) && !S.items.thirdeye) { S.items.thirdeye = 1; Ride.earn(500, 'Found him everywhere', true); Skills.award(ALL); L.push('That’s every place I have. Nobody ever does that. Here, take my third eye. I’ve got two more.'); UI.toast('The third eye', ITEMS.thirdeye[2], 7); }
      else { Ride.earn(10, 'Found him', true); UI.toast(`Found ${NAME}`, `In ${s.n}. ${w.seen.length} of ${SPOTS.length} weird places. +$10`, 5); }
    }
    Ride.store(); menu(L);
  }

  /* ---------------- every frame ---------------- */
  const _v = V3(); let puff = 0;
  function update(dt) {
    fate(dt); const q = Me_(), w = wise(), P = Game.P, p = q?.spot, d = p ? Math.hypot(P.x - p.x, P.z - p.z) : 1e9; if (!q) return;
    if (w.talked && !FriendKit.open() && d > GONE) { move(); return; } if (!q.g || !dox || d > 60) return; const t = U.time.value, s = spot();
    if (s.spin) group.rotation.y += dt * .35; else if (!s.st) { const a = clamp(angDiff(p.a, Math.atan2(P.x - p.x, P.z - p.z)), -1, 1); dox.rotation.y = damp(dox.rotation.y, d < 12 ? a : 0, 4, dt); }
    if (s.float) dox.position.y = s.p[1] + Math.sin(t * 1.3) * .14;
    if ((puff -= dt) < 0) { puff = .3; dox.getWorldPosition(_v); _v.y += s.p[3] ? 1.5 : 1.9; FX8.emit(1, _v, { c: pick(['#b48aff', '#5cffe0', GOLD]), k: 3, sp: .3, r: .5, life: 2, s: .07, g: -.05 }); }
  }
  const down = async () => { const a = Stations.spot(SPOTS[wise().at].st[1], 1e4 - 24, 0, 'S'); return Rebuild.go({ n: NAME, x: a.x, y: a.y, z: a.z, a: a.yaw }); };
  function init() {
    // On a platform the quests' own E is off.
    FriendKit.uses.push(add => { const q = Me_(); if (q?.g && spot().st && Hero.inside()) add(q.spot.x, q.spot.y, q.spot.z, 2.7, 'Talk to ' + NAME, talk); });
    for (const s of SPOTS) { const p = s.st ? Stations.spot(s.st[1], 1e4, 0, 'S') : Stand.site(s.ll, s.re); s.x = p.x; s.z = p.z; }
    Quests.KIND.seer = ['Somebody odd', '#b48aff']; Quests.add({ id: 'wise', kind: 'seer', n: NAME, say: 'A fortune teller, somewhere odd', act: 'Talk to ' + NAME, area: '', x: 0, z: 0, over: () => false, hint: () => `“${spot().riddle}” ${wise().seen.length} of ${SPOTS.length} places`, run: talk, find, build }); place();
    DevUI.add('you', function () {
      const to = i => async () => { this.close(); Object.assign(wise(), { at: i, talked: 0 }); place(); const q = Me_(); Object.assign(q, { x: SPOTS[i].x, z: SPOTS[i].z }); if (SPOTS[i].st) await down(); else await Quests.go('wise'); };
      return this.h(NAME, `Found in ${wise().seen.length} of ${SPOTS.length} places`) + this.seg([...SPOTS.map((s, i) => this.b(s.id, to(i), wise().seen.includes(s.id))), this.b('The third eye', () => { wise().seen = SPOTS.map(s => s.id); Game.save.items.thirdeye = 1; place(); }), this.b('Forget him', () => { Game.save.wise = Ride.FIELDS.wise(); delete Game.save.items.thirdeye; place(); })]);
    });
  }
  return { SPOTS, FATES, facts, talk, tell, move, spot, place, down, init, update };
})();
SideStories.parts.push(Wise);
