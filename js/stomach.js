/* stomach.js: fiber, constipation, and what the pharmacy sells for it.
   Every meal moves a fiber level (save.gut.f, 0 to 100). When it runs out you are backed up (save.gut.jam: 1, or 2 if you
   keep going): slower on foot, and meals heal less. Medicine, two fiber-rich dishes or enough time get things moving. */
'use strict';
const Stomach = (() => {
  const NAME = 'Keep It Movin’ Pharmacy', RICH = 2, SOME = 1, LOW = 0, DRINK = -1;
  const FULL = 100, START = 70, AFTER = 55;
  const PACE = [1, .86, .72], HEALS = [1, .6, .35];
  const WORD = ['Low fiber', 'Some fiber', 'Fiber-rich'], STATE = ['Regular', 'Backed up', 'Really backed up'];

  /* The first line that fits a dish's name decides. null is not a meal at all, and a drink or an ice changes nothing.
     Whatever the lines don't know counts as low, like most of what the city eats. */
  const KINDS = [
    [/^the paper$|trolley|stress pretzel|^something |^a knit|paperback|^runners$|^laces$/i, null],
    [/suppositor|laxative|magnesia|softener|fiber powder|prune juice/i, null],
    [/smoothie|peanut|popcorn|peach|prunes|\bbran\b|\bbeans?\b|lentil|escarole|\bfruit|\bsalad|bag of apples|^apple$|jersey tomatoes/i, RICH],
    [/roast pork|long hots|\brabe\b|roasted peppers|sausage and peppers|spaghetti|pierogi|\bwrap\b|hoagie|pb&j|banana|tomato pie|apple dumpling|pepper pot|covered onion|(crab|boardwalk) fries/i, SOME],
    [/\bwater\b(?! taffy)|coffee|\btea\b|\bbrew\b|soda|cider|hot chocolate|lemon|sports drink|beer|lager|\bale\b|round for the bar|espresso|slush|gelati|mustard/i, DRINK]
  ];
  const find = name => KINDS.find(k => k[0].test(name));
  /* a counter's own title settles short names: "A large" is a smoothie at the smoothie stand */
  const rate = (name, title = '') => { const k = find(name) || (title && find(title)); return k ? k[1] : LOW; };
  const change = (kind, heal) => kind === RICH ? 34 : kind === SOME ? 4 : kind === LOW ? -Math.min(25, 4 + heal * .3) : 0;

  /* n name, p price, q how many doses, t seconds until it works (0: right away), s how many steps it undoes, f fiber it adds */
  const CURE = {
    supp: { n: 'Glycerin suppositories', p: 9, q: 3, t: 0, s: 2, f: 0, w: 'Works right away', d: 'Box of three. The express: no local stops.', one: 'a suppository' },
    lemon: { n: 'Lemon laxative drink', p: 7, q: 1, t: 25, s: 2, f: 0, w: 'About 25 seconds', d: 'One bottle, all of it. Clears the tracks.', one: 'the lemon drink', gulp: 'Lemon. More or less. Stay near a door.' },
    milk: { n: 'Milk of magnesia, mint', p: 6, q: 2, t: 45, s: 2, f: 0, w: 'About 45 seconds', d: 'Tastes like a chalkboard that brushed its teeth.', one: 'milk of magnesia', gulp: 'You have a white mustache now.' },
    soft: { n: 'Stool softener', p: 4, q: 3, t: 70, s: 1, f: 0, w: 'Gentle, about a minute', d: 'Three capsules. Undoes one step at a time.', one: 'a stool softener', gulp: 'Easy does it.' },
    night: { n: 'Night Owl laxative tablets', p: 5, q: 4, t: 150, s: 2, f: 0, w: 'Slow, or while you sleep', d: 'Four tablets. Take one, go to bed, wake up new.', one: 'a Night Owl tablet', gulp: 'Best with a bed. It works while you sleep.' },
    fiber: { n: 'Orange fiber powder', p: 5, q: 4, t: 90, s: 1, f: 40, w: 'Slow, and it lasts', d: 'Four scoops. Also keeps you regular if you take it early.', one: 'fiber powder', gulp: 'Drink it before it sets.' },
    prune: { n: 'Prune juice', p: 3, q: 1, t: 60, s: 1, f: 25, w: 'About a minute', d: 'Somebody’s grandmother was right about this.', one: 'prune juice', gulp: 'It’s good. Don’t tell anyone.' }
  };
  const ids = Object.keys(CURE), WAIT = 480, MEAL = 40;
  const SNACKS = [['Bran muffin', 3, 25], ['Bag of prunes', 4, 15], ['Bean salad, to go', 5, 30], ['Apple', 1, 12]];

  /* ---------------- the save ---------------- */
  const fresh = () => ({ f: START, jam: 0, t: 0, more: 0, dose: null, kit: {}, last: [], n: 0, off: 0, told: 0 });
  SAVE0_EXTRA.gut = fresh(); Game.save.gut = fresh();
  let known = null;
  function gut() {
    let g = Game.save.gut;
    if (g && g === known) return g;
    if (!g || typeof g !== 'object' || Array.isArray(g)) g = Game.save.gut = {};
    const num = (v, lo, hi, or) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
    g.f = num(g.f, 0, FULL, START); g.jam = Math.round(num(g.jam, 0, 2, 0));
    g.t = num(g.t, 0, 1e6, 0); g.more = num(g.more, 0, 1e3, 0); g.n = Math.round(num(g.n, 0, 1e6, 0));
    g.off = g.off ? 1 : 0; g.told = g.told ? 1 : 0;
    const had = g.kit && typeof g.kit === 'object' ? g.kit : {};
    g.kit = {};
    for (const id of ids) { const n = Math.floor(num(had[id], 0, 99, 0)); if (n) g.kit[id] = n; }
    const d = g.dose;
    g.dose = g.jam && d && (Object.hasOwn(CURE, d.id) || d.id === 'meal' || d.id === 'time') ? { id: d.id, t: num(d.t, 0, 600, 0) } : null;
    g.last = (Array.isArray(g.last) ? g.last : []).filter(q => Array.isArray(q) && typeof q[0] === 'string' && WORD[q[1]]).slice(0, 5);
    return known = g;
  }
  const bag = () => ids.filter(id => gut().kit[id] > 0);

  /* ---------------- sounds ---------------- */
  const sound = {
    growl() {
      Snd.tone(82, .5, { v: .3, to: 44, type: 'triangle', a: .06 }); Snd.tone(56, .7, { v: .28, to: 92, type: 'triangle', a: .08, del: .42 });
      Snd.nz(.8, 150, { v: .2, to: 70, q: 3, a: .06, del: .1 });
    },
    lock() { Snd.nz(.05, 2400, { v: .35 }); Snd.tone(190, .06, { v: .16, type: 'square', del: .03 }); },
    flush() { Snd.nz(1.8, 1500, { v: .34, to: 240, q: .6, a: .12 }); Snd.tone(300, 1, { v: .07, to: 70, del: .7, type: 'triangle' }); }
  };

  /* ---------------- eating ---------------- */
  function jam(level) {
    const g = gut();
    g.jam = level; g.t = g.more = 0; g.f = 0;
    sound.growl();
    if (level === 1) UI.toast('Backed up', 'Not enough fiber. You’re slower and food does less. A pharmacy (green + on the map) can fix it.', 7);
    else UI.toast('Really backed up', 'That did not help. Fiber alone won’t do it now. See a pharmacist.', 6);
    UI.say('Your stomach', level === 1 ? 'Nothing gets anywhere.' : 'Service is suspended in both directions.');
    UI.hud(); Game.store();
  }
  function ate(name, heal = 30, title) {
    const g = gut(), kind = rate(name, title);
    if (g.off || kind === null || kind === DRINK) return;
    g.last.unshift([name, kind]); g.last.length = Math.min(5, g.last.length);
    const by = change(kind, heal);
    g.f = Math.min(FULL, Math.max(0, g.f + by));
    if (by < 0) {
      if (!g.jam && !g.f) return jam(1);
      if (g.jam === 1 && (g.more -= by) >= MEAL) return jam(2);
      if (!g.jam && !g.told && g.f < 32) { g.told = 1; UI.toast('That’s a lot of bread and cheese', 'Eat something with fiber soon: fruit, beans, peanuts, popcorn.', 5); }
    } else if (g.jam && g.f >= 60 && !g.dose) {
      g.dose = { id: 'meal', t: 45 };
      UI.toast('Something shifted', 'All that fiber is working on it.', 4);
    }
    UI.hud(); Game.store();
  }
  /* What you just ate heals less while you're backed up. Drinks still go down fine. */
  let bite = null;
  const heal = Game.heal, start = Eat.start;
  Game.heal = function (n, q) {
    if (!bite || !(n > 0)) return heal.call(this, n, q);
    bite.hp += n;
    return heal.call(this, bite.part < 1 ? Math.max(1, Math.round(n * bite.part)) : n, q);
  };
  const part = kind => { const g = gut(); return g.off || !(kind >= LOW) || kind === null ? 1 : HEALS[g.jam]; };
  Eat.start = function (name, then) {
    return start.call(this, name, () => {
      bite = { hp: 0, part: part(rate(name)) };
      const b = bite;
      try { if (then) then(); } finally { bite = null; }
      ate(name, b.hp);
    });
  };
  const cart = Game.menu;
  Game.menu = function (h) {
    cart.call(this, h);
    if (gut().off) return;
    document.querySelectorAll('#card .dishes [data-i]').forEach(b => {
      const f = h.food[+b.dataset.i], kind = f && rate(f[0]), s = b.querySelector('span');
      if (!s || kind === null || !(kind >= LOW)) return;
      if (part(kind) < 1) s.textContent = s.textContent.replace(/^\+\d+/, '+' + Math.max(1, Math.round(f[2] * part(kind))));
      s.insertAdjacentHTML('beforeend', `<i class="fib f${kind}">${WORD[kind]}</i>`);
    });
  };
  const counter = Inn.menu;
  Inn.menu = function (title, lead, list) {
    if (gut().off) return counter.call(this, title, lead, list);
    return counter.call(this, title, lead, list.map(q => {
      const kind = q[2] ? rate(q[0], title) : null;
      if (kind === null || kind === DRINK) return q;
      const hp = Math.max(1, Math.round(q[2] * part(kind)));
      return [q[0], q[1], hp, `${q[3] || ''} ${WORD[kind]}.`.trim(), () => { if (q[4]) q[4](); else UI.toast(q[0], q[3] || '', 3); ate(q[0], q[2], title); }];
    }));
  };
  /* meals handed to you without a menu */
  { const f = Dungeon.snack; Dungeon.snack = function (...a) { const c = Game.save.cash; f.apply(this, a); if (Game.save.cash < c) ate('Soft pretzel, slightly haunted', 20); }; }
  { const f = Far.tick; Far.tick = function (k, ...a) { f.call(this, k, ...a); if (k === 'eat') ate('Pittsburgh sandwich', 90); }; }
  { const K = Happen.KIND.hoagie, f = K.done; K.done = function (...a) { const r = f.apply(this, a); ate('Free hoagie', 60); return r; }; }
  { const K = Ev8.K.party, f = K.go; K.go = function (...a) { const r = f.apply(this, a); ate('Block party plate', 80); return r; }; }
  { const f = Mini.run; Mini.run = function (id, name, done, ...a) { return f.call(this, id, name, id !== 'eatoff' ? done : st => { done(st); if (st) ate('Cheesesteaks, a contest’s worth', 90); }, ...a); }; }

  /* ---------------- getting better ---------------- */
  const fighting = () => Combat.on || Final.on || GuestFight.on || Sand.dead > 0;
  const onFoot = () => !Game.veh && !Cab.on && Game.mode !== 'train';
  const free = () => onFoot() && !fighting() && !Game.cam && !Eat.m && !Talk.on && !Game.down && !UI.fading;
  let busy = false, ready = 0, held = 0;
  /* All of it happens behind a closed door. */
  function relief() {
    const g = gut();
    busy = true; ready = held = 0;
    sound.lock(); setTimeout(() => sound.flush(), 1100);
    const at = Home.in ? 'Your own bathroom' : Game.mode === 'platform' ? 'Station restroom' : 'The nearest restroom';
    UI.fade(() => {
      g.jam = g.t = g.more = 0; g.dose = null; g.f = Math.max(g.f, AFTER); g.n++;
      Game.buff.speed = Math.max(Game.buff.speed || 0, 45);
      Game.heal(20, true); UI.hud(); Game.store();
    }, `<small>${at}</small>${pick(['Occupied.', 'Occupied. Be right out.', 'Still occupied.', 'Door’s locked for a reason.'])}`, 1.9);
    setTimeout(() => {
      busy = false; Snd.play('good');
      UI.toast('Relief', pick(['Service has resumed in all directions. Fast feet for a while.', 'You feel ten pounds lighter. Fast feet for a while.', 'Everything is moving again. Fast feet for a while.']), 4.5);
    }, 2700);
  }
  function step() { // a gentle one undoes one step
    const g = gut();
    g.jam--; g.t = g.more = 0; g.dose = null;
    UI.toast('Loosening up', 'Better. Not there yet.', 4); Snd.play('good'); UI.hud(); Game.store();
  }
  function use(id) {
    const g = gut(), R = CURE[id], no = (a, b) => { Snd.play('bad'); UI.toast(a, b, 3); return false; };
    if (!R || !(g.kit[id] > 0) || busy || UI.fading) return false;
    if (Game.veh || Cab.on) return no('Not at the wheel', 'Park it first.');
    if (fighting()) return no('Not right now', 'Finish the fight first.');
    if (Eat.m) return no('One thing at a time', 'You still have your mouth full.');
    if (!g.jam && !R.f) return no('You’re regular', 'Save it for after the cheesesteaks.');
    if (g.dose) return no('Give it a minute', 'The last thing you took is still working.');
    if (!R.t && !onFoot()) return no('Not on the train', 'People are looking. Get off first.');
    if (!--g.kit[id]) delete g.kit[id];
    if (!R.t) { relief(); return true; }
    start.call(Eat, R.n, () => {
      g.f = Math.min(FULL, g.f + R.f);
      if (g.jam) { g.dose = { id, t: R.t }; UI.toast('Down it goes', R.gulp, 4); }
      else UI.toast('+' + R.f + ' fiber', 'That should keep things moving.', 3);
      UI.hud(); Game.store();
    });
    // a bottle is small in the hand; a sandwich isn't
    if (Eat.m) { const m = Eat.m, hand = new T3.Group(); m.scale.setScalar(.55); m.position.y = .1; Eat.stop(); hand.add(m); Eat.m = hand; W.cam.add(hand); }
    return true;
  }

  /* ---------------- every frame ---------------- */
  let clock = null, still = 0, px = 0, pz = 0, quiet = 20;
  function tick(dt) {
    const g = gut(), S = Game.save.stats, P = Game.P;
    Game.pace = g.off ? 1 : PACE[g.jam];
    // Sleeping at home moves the clock on by four minutes, and medicine works overnight.
    const slept = clock !== null && S.time - clock > 200 && S.time - clock < 300 ? S.time - clock : 0;
    clock = S.time;
    if (g.off || !g.jam) { still = 0; return; }
    still = Math.hypot(P.x - px, P.z - pz) < .2 * dt ? still + dt : 0; px = P.x; pz = P.z;
    if (busy) return;
    if (!g.dose) {
      g.t += dt + slept;
      if (g.t > WAIT) { if (g.jam > 1) return step(); g.dose = { id: 'time', t: 0 }; }
    } else if (g.dose.t > 0) {
      g.dose.t = Math.max(0, g.dose.t - dt - slept);
      if (!g.dose.t && g.jam > 1 && (CURE[g.dose.id]?.s ?? 1) < 2) return step();
      if (!g.dose.t) { sound.growl(); UI.say('You', pick(['Oh. Oh, it’s time.', 'That’s it. That’s the one.', 'Nobody talk to me.'])); UI.hud(); }
    } else if (free()) { if ((ready += dt) > 2) relief(); return; }
    else {
      ready = 0;
      if (!held && !fighting() && !onFoot()) { held = 1; UI.toast('You have to go', Game.veh ? 'Pull over. PULL OVER.' : 'Get off at the next stop.', 4); }
      return;
    }
    if ((quiet -= dt) < 0) {
      quiet = 38 + Math.random() * 30; sound.growl();
      if (!(UI.sayT > 0) && !fighting() && !Talk.on) UI.say('Your stomach', pick(['The bread is still in there.', 'Expect delays.', 'We are holding for a train ahead.', 'You ate cheese about it. Again.', 'A vegetable would have been nice.', 'No estimate at this time.']));
    }
  }
  const step0 = Game.step;
  Game.step = function (dt) { step0.call(this, dt); if (this.playing() && !UI.fading) tick(dt); };

  /* ---------------- on screen ---------------- */
  const badge = document.createElement('div');
  badge.id = 'gut'; $('vitals').append(badge);
  const label = () => {
    const g = gut(), t = g.dose && g.dose.t;
    if (g.off || !g.jam) return '';
    return g.dose ? t > 0 ? `${STATE[g.jam]} · ${t > 60 ? Math.ceil(t / 60) + ' min' : Math.ceil(t) + 's'} to go` : 'You have to go' : STATE[g.jam];
  };
  const hud = UI.hud;
  UI.hud = function (...a) { hud.apply(this, a); this.hudText(badge, label()); };
  const pause = UI.pause;
  UI.pause = function (...a) {
    const was = this.open; pause.apply(this, a);
    const box = document.querySelector('#pause-menu .opts');
    if (was || !box) return;
    box.insertAdjacentHTML('beforeend', `<label class="ck"><input type="checkbox" id="v-gut" ${gut().off ? '' : 'checked'}> Low-fiber food can back you up</label>`);
    $('v-gut').onchange = e => { const g = gut(); g.off = e.target.checked ? 0 : 1; g.jam = g.t = g.more = 0; g.dose = null; g.f = Math.max(g.f, START); UI.hud(); Game.store(); };
  };

  /* ---------------- the pharmacies ---------------- */
  const sites = [], RACK = [4.75, -4.4], DOOR = [4.1, -7.4];
  // flat, empty lots: a point on the map and the street the door faces
  const WHERE = [
    ['69th Street', [-2394.4, -239.9], /^Chestnut Street/], ['Broad & Lombard', geoXZ(39.9445, -75.1650), /Lombard/], ['9th Street', geoXZ(39.9300, -75.1600), /9th/],
    ['Germantown & Erie', [337.5, -1819.3], /^Germantown Avenue/], ['Frankford', [2249.8, -2313], /^Bridge Street/]
  ];
  function build([hood, at0, re], n) {
    const w = 11, d = 9, q = siteOnRoad(at0, 0, w, d, re);
    if (!q) return;
    const G = new T3.Group(), cols = [], green = '#1f7a4d', mint = '#5cffb0';
    const B = buildShop(G, {
      w, d, sign: NAME.toUpperCase(), neon: mint, trim: green, wall: '#f2f5f1', floor: ['#eef1ee', '#cfe3d6'], board: '#0f3a26',
      up: 1, brick: ['#9a6350', '#b98f74', '#a4614c', '#8b5747', '#c9b799'][n % 5], juke: false, tables: [], seed: 40 + n,
      menu: ids.map(id => [CURE[id].n, CURE[id].p]),
      deco(g) {
        // the green cross over the door
        g.box(4.6, 4.75, .7, 1.3, .42, .3, mint, { glow: 1.6 }); g.box(4.6, 4.75, .7, .42, 1.3, .3, mint, { glow: 1.6 }); g.box(4.6, 4.75, .3, .14, .14, .6, '#2b2e33');
        // two aisles
        for (const x of [-3.7, -1.5]) {
          g.bx(x, .05, -2.4, .8, .16, 2.3, green); g.bx(x, .2, -2.4, .08, 1.35, 2.3, '#dfe6e1');
          for (let k = 0; k < 3; k++) {
            g.box(x, .24 + k * .46, -2.4, .74, .04, 2.26, '#f7faf7');
            for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
              const r = hash2(i + k * 9 + n * 31, x * 7 + s), h = .2 + r * .14;
              g.bx(x + s * .21, .26 + k * .46, -3.42 + i * .29, .2, h, .17 + r * .07, ['#f4f7f3', '#e8705a', '#3f86c8', '#f2c14e', '#7a5ab0', '#4aa37a'][Math.floor(r * 53) % 6]);
            }
          }
          cols.push([x, -2.4, .42, 1.18]);
        }
        // the snacks that help, by the door
        const [x, z] = RACK;
        g.bx(x, .05, z, .7, .95, 1.5, '#8a6242'); g.box(x, 1.03, z, .76, .05, 1.56, '#dcc7a0'); cols.push([x, z, .4, .8]);
        // the restroom
        const [rx, rz] = DOOR;
        g.box(rx, 1.3, -d + .3, 1.15, 2.5, .1, '#7d8f86'); g.box(rx + .4, 1.2, -d + .37, .08, .16, .06, '#d8dde0'); cols.push([rx - 1.1, rz + .3, .06, 1.1]);
        g.bx(rx - 1.1, .05, rz + .3, .1, 2.6, 2.2, '#e4ebe6');
      }
    });
    SNACKS.forEach((f, i) => { const m = foodMesh(foodKey(f[0]), 1.15); m.position.set(RACK[0], 1.06, RACK[1] - .54 + i * .36); m.rotation.y = -Math.PI / 2; G.add(m); });
    const sign = panel(canvasTex(256, 64, k => { k.fillStyle = '#0f3a26'; k.fillRect(0, 0, 256, 64); k.fillStyle = '#fff'; k.font = `800 38px ${FONT}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('RESTROOM', 128, 34); }), 1.1, .27, .6);
    sign.position.set(DOOR[0], 2.72, -d + .4); G.add(sign);
    const P = addPlace({ ...q, G, w, d, cols: [...B.cols, ...cols], B, name: NAME, shop: 1, npcs: [] }), at = L2W(P, B.door[0], B.door[1]);
    sites.push({ k: 'rx', P, name: NAME, hood, d: hood + '. Suppositories, laxatives, fiber powder and snacks that help.', x: at.x, z: at.z, y: P.y, ry: P.ry, b: '+', bg: '#1f9d5b', fg: '#fff' });
  }
  PLACEHOOK.push(() => WHERE.forEach(build));
  const pins = cityPins, cat = MapV.cat, places = DevUI.places;
  cityPins = all => pins(all).concat(sites);
  MapV.cat = function (t, o) { return o && o.k === 'rx' ? 'shop' : cat.call(this, t, o); };
  DevUI.places = function () {
    const list = places.call(this);
    if (!list.some(p => p.rx)) for (const q of sites) list.push({ c: 'Shops', n: `${q.name}, ${q.hood}`, s: 'Pharmacy', x: q.x, z: q.z, a: q.ry, f: `${q.name} ${q.d}`.toLowerCase(), rx: 1 });
    return list;
  };
  const nearest = () => {
    const p = Game.mapPos(); let best = null;
    for (const s of sites) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (!best || d < best.m) best = { s, m: d }; }
    return best && { s: best.s, m: Math.round(best.m / .3) };
  };
  const far = m => m > 950 ? (m / 1000).toFixed(1) + ' km' : m + ' m';
  function guide() {
    const n = nearest(); if (!n) return;
    Game.save.wp = { x: n.s.x, z: n.s.z, n: `${n.s.name}, ${n.s.hood}` }; Game.save.track = null;
    Snd.play('sel'); UI.card(null); Game.reguide(); UI.toast('Pin set', `${n.s.name}, ${n.s.hood}`, 3);
  }
  function buy(id) {
    const g = gut(), R = CURE[id];
    if (!R) return false;
    if ((g.kit[id] || 0) + R.q > 99) { UI.toast('Bag’s full', 'Use some of those first.', 2.4); return false; }
    if (!Bank.pay(R.p, R.n)) { Snd.play('bad'); UI.toast(`$${R.p} needed. ${Bank.paymentLabel()}`, 'Deliveries, paid shifts and minigames all pay.', 3.4); return false; }
    g.kit[id] = (g.kit[id] || 0) + R.q;
    Snd.play('coin'); UI.hud(); Game.store();
    return true;
  }
  const chat = ['Three cheesesteaks and no vegetable. I can tell from how you came in.', 'We don’t whisper about it here. Aisle two.', 'Drink some water with that. Nobody ever drinks the water.', 'An apple is a dollar. I say it every time.', 'Half of South Philly buys these. The other half needs to.'];
  function shop() {
    const g = gut();
    UI.card(`<h2>${esc(NAME)}</h2><p class="lead"><span id="rx-money"></span> · You: <b>${g.off ? 'Regular' : STATE[g.jam]}</b></p>
      <div class="dishes rx">${ids.map(id => { const R = CURE[id]; return `<button data-rx="${id}"><img src="${foodIcon(foodKey(R.n))}" alt=""><b>${esc(R.n)}</b><span>${esc(R.d)}</span><mark>${esc(R.w)}</mark><small></small><em>$${R.p}</em></button>`; }).join('')}</div>
      <div class="row"><button class="big" id="rx-use" hidden>Use something now</button><button id="mx">That’s all</button></div>
      <p class="dim">Game medicine. In real life, read the label and ask a pharmacist.</p>`, 1);
    const draw = () => {
      $('rx-money').textContent = Bank.paymentLabel();
      document.querySelectorAll('#card [data-rx]').forEach(b => {
        const id = b.dataset.rx, n = g.kit[id] || 0;
        b.classList.toggle('no', Bank.available() < CURE[id].p); b.querySelector('small').textContent = n ? n + ' in your bag' : '';
      });
      $('rx-use').hidden = g.off || !g.jam || !!g.dose || !bag().length;
    };
    document.querySelectorAll('#card [data-rx]').forEach(b => b.onclick = () => { if (buy(b.dataset.rx) && $('rx-money')) draw(); });
    $('mx').onclick = () => UI.card(null);
    $('rx-use').onclick = () => open();
    draw(); UI.say('Pharmacist', pick(chat));
  }
  function restroom() {
    const g = gut();
    if (g.off || !g.jam) { Snd.play('splash'); UI.toast('All good', 'You washed your hands. Thank you.', 2.6); }
    else if (g.dose && !g.dose.t) relief();
    else { sound.lock(); sound.growl(); UI.toast('Nothing', g.dose ? 'Too soon. Give it a little longer.' : 'You gave it ten minutes. Ask the pharmacist.', 3.4); }
  }
  INTER.push((add, a, m, P) => {
    if (m === 'street' && !Game.veh) for (const s of sites) {
      if (Math.abs(s.P.x - P.x) > 16 || Math.abs(s.P.z - P.z) > 16 || Math.abs(s.P.y - P.y) > 2) continue;
      const at = (q, r, t, f, pr) => { const w = L2W(s.P, q[0], q[1]); add(w.x, w.z, r, t, f, pr); };
      if (!s.P.B.counter) continue; at(s.P.B.counter, 2.3, 'Ask the pharmacist', shop); at([RACK[0] - .9, RACK[1]], 1.3, 'Snacks with fiber', () => Game.menu({ kind: 'mart', name: 'Snacks with fiber', food: SNACKS }));
      at([DOOR[0], DOOR[1] - .5], 1.2, 'Use the restroom', () => { if (!busy) restroom(); });
    }
    const g = gut();
    if (g.jam && !g.off && !g.dose && still > .9 && !busy && !Game.veh && !Cab.on && !fighting() && bag().length) add(P.x, P.z, 1, 'Take something for your stomach', () => open(), 60);
  });

  /* ---------------- the phone app ---------------- */
  function open(back) {
    const g = gut(), n = nearest(), have = bag(), f = Math.round(g.f);
    const word = g.off ? 'Turned off in Settings.' : !g.jam ? f < 32 ? 'Running low. Fruit, beans, peanuts or popcorn would help.' : 'Everything’s on schedule.' :
      g.dose ? g.dose.t > 0 ? 'Something’s working on it. Give it a moment.' : 'It’s time. Get somewhere quiet.' :
        g.jam > 1 ? 'You’re slow, and food barely helps. You need medicine, or a long wait.' : 'You’re slower, and food does less. Take something, or eat two fiber-rich things.';
    UI.card(`<article id="handset" class="gut">
      <header>${back ? '<button id="apps-back">Apps</button>' : ''}<b>Stomach</b><button id="apps-close">Close</button></header>
      <section>
        <h3 class="j${g.off ? 0 : g.jam}">${g.off ? STATE[0] : STATE[g.jam]}</h3><p>${word}</p>
        <div class="fiber" role="meter" aria-label="Fiber" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${f}"><i style="width:${f}%"></i></div><small>Fiber ${f}%</small>
        <h4>Your bag</h4>
        ${have.map(id => { const R = CURE[id]; return `<button class="rx" data-use="${id}"><img src="${foodIcon(foodKey(R.n))}" alt=""><span><b>${esc(R.n)}</b><small>${esc(R.w)}</small></span><em>Use · ${g.kit[id]}</em></button>`; }).join('') || '<p class="dim">Empty. Pharmacies sell suppositories, laxatives and fiber powder.</p>'}
        ${n ? `<button id="gut-go">Guide me to a pharmacy · ${far(n.m)}</button>` : ''}
        ${g.last.length ? `<h4>Lately</h4><ul>${g.last.map(q => `<li>${esc(q[0])}<i class="fib f${q[1]}">${WORD[q[1]]}</i></li>`).join('')}</ul>` : ''}
        <p class="dim">Fiber-rich: peanuts by the Tower, fruit salad at the food trucks, bean salad at Jawn Mart, popcorn at the Zoo, peaches in Haddonfield.</p>
      </section></article>`);
    if (back) $('apps-back').onclick = back;
    $('apps-close').onclick = () => UI.card(null);
    if ($('gut-go')) $('gut-go').onclick = guide;
    $('card').querySelectorAll('[data-use]').forEach(b => b.onclick = () => { UI.card(null); use(b.dataset.use); });
  }

  /* ---------------- how it all looks: each item fits roughly in a .5 x .3 x .25 box ---------------- */
  const bottle = (g, c, cap, r = .085, h = .19) => { g.cyl(0, 0, 0, r, h, c, { hi: 1 }); g.dome(0, h, 0, r, c, { sy: .55 }); g.cyl(0, h + .035, 0, r * .4, .04, c); g.cyl(0, h + .07, 0, r * .5, .035, cap, { hi: 1 }); };
  Object.assign(FOOD, {
    rx_supp(g) {
      g.box(-.02, .11, -.06, .38, .22, .1, '#f4f7f3'); g.box(-.02, .168, -.008, .382, .07, .005, '#1f8f5a'); g.box(-.13, .07, -.008, .1, .06, .005, '#ffcf2a');
      for (let i = 0; i < 4; i++) g.box(.03 + i * .035, .055 + i * .007, -.008, .02, .025 + .014 * i, .005, '#8fc9aa');
      for (let i = 0; i < 3; i++) { const x = -.12 + i * .11; g.cyl(x, 0, .1, .032, .065, '#c3ced6', { hi: 1 }); g.dome(x, .065, .1, .032, '#eef3f5', { sy: 1.7 }); }
    },
    rx_lemon(g) { bottle(g, '#e3ec92', '#2f8f5a'); g.cyl(0, .05, 0, .088, .1, '#ffffff', { hi: 1 }); g.add('sph', 0, .105, .086, .036, .027, .012, '#ffd23f'); g.box(0, .064, .0855, .05, .012, .006, '#2f8f5a'); g.add('sph', .17, .03, .06, .055, .042, .042, '#ffd84a'); g.cone(.225, .015, .06, .014, .03, '#e8bf2e', { rz: -1.5 }); },
    rx_milk(g) { bottle(g, '#2b55b5', '#f4f7fb', .092, .18); g.cyl(0, .045, 0, .095, .095, '#ffffff', { hi: 1 }); g.box(0, .11, .091, .06, .016, .007, '#63cfa8'); g.box(0, .08, .0925, .042, .01, .006, '#2b55b5'); for (const s of [-1, 1]) g.add('sph', .18 + s * .022, .012, .08, .036, .008, .018, '#4fb98d', { ry: s * .6 }); },
    rx_soft(g) { g.base = new T3.Matrix4().makeTranslation(-.08, 0, -.03); bottle(g, '#d98a2b', '#ffffff', .075, .15); g.cyl(0, .04, 0, .078, .07, '#fbf6ea', { hi: 1 }); g.box(0, .075, .0755, .045, .014, .006, '#c8402a'); g.base = null; for (let i = 0; i < 4; i++) { const x = .08 + (i % 2) * .09, z = -.02 + (i >> 1) * .09, a = i * .9; g.add('sph', x, .018, z, .036, .018, .018, i % 2 ? '#c8402a' : '#e06a3a', { ry: a }); } },
    rx_night(g) { g.base = new T3.Matrix4().makeTranslation(-.08, 0, -.03); g.cyl(0, 0, 0, .075, .15, '#4b3c98', { hi: 1 }); g.cyl(0, .15, 0, .079, .045, '#f3f1fa', { hi: 1 }); g.cyl(0, .035, 0, .077, .075, '#2a2160', { hi: 1 }); g.sph(0, .078, .078, .02, '#ffe28a'); g.base = null; for (let i = 0; i < 4; i++) g.cyl(.08 + (i % 2) * .085, 0, -.03 + (i >> 1) * .09, .03, .014, '#e9e4fb', { hi: 1 }); },
    rx_fiber(g) { g.cyl(-.06, 0, -.02, .125, .2, '#f08a24', { hi: 1 }); g.cyl(-.06, .2, -.02, .13, .035, '#ffffff', { hi: 1 }); g.cyl(-.06, .05, -.02, .128, .1, '#fff3df', { hi: 1 }); g.add('sph', -.06, .1, .106, .04, .04, .012, '#f08a24'); g.cone(.17, 0, .05, .07, .05, '#ffc98a', { jit: .1 }); g.rod(V3(.17, .04, .05), V3(.25, .09, .09), .01, '#ffffff'); },
    rx_prune(g) { bottle(g, '#4a1f3a', '#c8a24a', .08, .22); g.cyl(0, .055, 0, .083, .1, '#f4ead2', { hi: 1 }); g.add('sph', 0, .105, .08, .03, .024, .012, '#5a2447'); for (let i = 0; i < 3; i++) g.add('sph', .15 + (i % 2) * .07, .025, .02 + i * .045, .036, .026, .03, '#46203a', { jit: .3 }); },
    prunes(g) { g.box(0, .1, -.05, .3, .2, .09, '#6d3a5c'); g.box(0, .11, -.003, .2, .09, .005, '#f4ead2'); g.add('sph', 0, .11, .002, .04, .032, .01, '#4a1f3a'); for (let i = 0; i < 6; i++) g.add('sph', -.15 + i * .06, .026, .07 + (i % 2) * .05, .037, .027, .031, '#46203a', { jit: .3 }); },
    muffin(g) { g.add('cone', 0, .06, 0, .1, .2, .1, '#c98d50', { rx: Math.PI }); g.cyl(0, 0, 0, .075, .09, '#c79a62', { hi: 1 }); g.dome(0, .09, 0, .115, '#8a5a2e', { sy: .85, jit: .12 }); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .03 + (i % 5) * .016; g.add('ico0', Math.cos(a) * r, .185 - r * .5, Math.sin(a) * r, .011, .007, .011, i % 3 ? '#5f3a1c' : '#d8b27a'); } },
    beans(g) { g.cyl(0, 0, 0, .15, .1, '#f4f1e8', { hi: 1 }); g.cyl(0, .095, 0, .14, .012, '#6f8f3f', { hi: 1 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .02 + (i % 7) * .017; g.add('sph', Math.cos(a) * r, .115 + (i % 3) * .008, Math.sin(a) * r, .021, .014, .014, ['#8a2f2a', '#e6d3a8', '#2f2a28', '#6fae48'][i % 4], { ry: a }); } },
    apple(g) { g.add('sph', 0, .09, 0, .1, .092, .1, '#c8202a'); g.add('sph', .03, .11, .06, .03, .03, .02, '#e85a4a'); g.cyl(0, .165, 0, .009, .05, '#5f3a1c'); g.add('sph', .04, .195, 0, .036, .008, .018, '#4c9a3f', { rz: .4 }); },
    fruit(g) { g.add('cone', 0, .1, 0, .13, .34, .13, '#eef4f1', { rx: Math.PI }); g.cyl(0, 0, 0, .085, .12, '#eef4f1', { hi: 1 }); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .015 + (i % 6) * .017, y = .15 + (i % 4) * .02, c = ['#f2a03a', '#e8455a', '#8fc74a', '#f7e08a', '#6a3f9a'][i % 5]; if (i % 5 === 4) g.sph(Math.cos(a) * r, y, Math.sin(a) * r, .021, c); else g.box(Math.cos(a) * r, y, Math.sin(a) * r, .034, .034, .034, c, { ry: a, rx: a * .5 }); } g.rod(V3(.03, .16, 0), V3(.12, .31, -.04), .008, '#ffffff'); }
  });
  HUBS.find(h => h.id === 'trucks').food.push(['Fruit salad from the cart', 5, 30]);
  STORES.find(s => s.id === 'mart').menu.push(['Bean salad, big cup', 5, 30]);

  return { rate, change, ate, use, buy, bag, open, shop, guide, gut, tick, nearest, sites, CURE, SNACKS, PACE, HEALS };
})();
