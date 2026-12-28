/* Four more places to visit. The campus library, apartment block, club and
   arcade are original game layouts. Keep the original city key at 12 stops. */
'use strict';
(() => {
  const brass = '#d9ad60', cream = '#f4e3c4', navy = '#182039', wood = '#805234';
  const pink = '#ff73a8', blue = '#59ceff', gold = '#ffce53';
  function facade(g, G, d, name, h, brick, trim, ink, rows) {
    const w = d.w, depth = d.d;
    g.bx(0, 0, -depth / 2, w, h, depth, brick);
    g.box(0, h, -depth / 2, w + .3, .26, depth + .3, cream);
    for (const y of rows) {
      for (let x = -w / 2 + 1.5; x < w / 2 - .5; x += 2.5) {
        if (Math.abs(x) < 1.9 && y < 4.5) continue;
        g.box(x, y, .04, 1.58, 1.96, .13, cream);
        g.box(x, y, .12, 1.31, 1.7, .05, '#34445c', { glow: -1.6 });
        g.box(x, y, .16, 1.34, .065, .04, cream);
        g.box(x, y, .16, .065, 1.72, .04, cream);
        g.box(x, y - 1, .11, 1.76, .12, .34, trim);
      }
    }
    g.bx(0, 0, .15, 2.2, 2.9, .34, trim);
    for (const s of [-1, 1]) {
      g.bx(.48 * s, .28, .34, .8, 2.28, .07, '#36555b', { glow: -.7 });
      g.bx(.19 * s, .98, .4, .06, .52, .08, brass);
    }
    const width = Math.min(w - .5, 9.6);
    g.box(0, 3.39, .3, width, 1.05, .8, trim);
    neon(G, name, 0, 3.39, .72, width - .25, .85, ink, { ink, bg: trim, glow: 1 });
    return [[0, -depth / 2, w / 2, depth / 2]];
  }

  function campus(B) {
    const g = B.g, I = B.I;
    B.shell(-7, 7, -13, 4.8, '#e6d9bf', { dado: '#405863', top: '#f8ecd8' });
    B.floor(-7, -13, 7, 0, 0, '#ab855c');
    for (const x of [-4, 0, 4]) {
      g.box(x, 4.2, -6, .3, .13, 8, cream, { glow: 1.6 });
      B.light(x, 3.9, -7, 25);
    }
    B.sign('BLACKBURN LIBRARY', 0, 3.75, -12.94, 0, 6.5, .71, { bg: navy, ink: cream });
    B.npc(-4, -3, .8, { pose: 'wave', t: 'Ask about returns' }, 'Volunteer',
      ['Three returns, one for each shelf. Read the titles and put each in its section.',
       'If the spine says Streetcars, you want Transit. I promise the next one is harder.']);
    const shelves = [['History', '#8c303d'], ['Art', '#287666'], ['Transit', '#1a428a']];
    const titles = [['A Hundred Years on Market Street', 0], ['Murals in Watercolor', 1], ['Philadelphia Streetcars', 2]];
    const first = Math.floor(Math.random() * titles.length);
    let placed = 0;
    function hint() {
      I.task = '<b>Returns · ' + placed + '/3</b> Find a shelf for “' + titles[(first + placed) % 3][0] + '”.';
      I.tell();
    }
    shelves.forEach(([name, col], i) => {
      const x = (i - 1) * 4.5, z = -12.4;
      g.bx(x, 0, z, 3.8, 2.5, .7, wood);
      B.hit(x, z, 1.9, .4);
      for (let r = 0; r < 5; r++) {
        g.box(x, r * .46 + .1, z + .47, 3.8, .08, .33, wood);
        for (let j = 0; j < 19; j++) g.bx(x + (j - 9) * .18, r * .46 + .14, z + .44,
          .16, .25 + (r * 5 + j * 3) % 7 * .02, .29, [col, brass, navy, '#798c57', '#d79378'][(j * 3 + r) % 5]);
      }
      B.sign(name.toUpperCase(), x, 2.86, z + .44, 0, 3, .55, { bg: col });
      B.use(x, z + 1.38, 1.8, 'Shelve in ' + name, () => {
        if (placed === 3) return;
        if (titles[(first + placed) % 3][1] !== i) {
          Snd.play('bad'); UI.toast('Check the spine', 'Try another section.', 2); return;
        }
        if (++placed < 3) { Snd.play('stamp'); hint(); }
        else I.sig('All caught up', 'The last streetcar is back on the shelf.', 85);
      }, { off: () => !I.task || placed === 3 });
    });
    if (!s85().inn[I.k].sig) hint();
    else B.use(-4, -5.7, 1.6, 'Sort another stack', hint, { off: () => !!I.task || placed === 3 });
    for (const x of [-4, 4]) {
      g.box(x, .75, -7, 3, .13, 1.2, wood);
      B.hit(x, -7, 1.5, .6, 0, { low: 1 });
      for (const s of [-1, 1]) {
        g.bx(x + s * 1.17, 0, -7, .13, .75, .94, wood);
        g.box(x + s, .855, -7, .53, .07, .38, s < 0 ? navy : cream);
        B.m('i_stool', x + s, 0, -6, 0, .8, null, [.2, .2]);
      }
      B.pic(6.89 * Math.sign(x), 2.5, -5, -Math.sign(x) * Math.PI / 2, 3, 1.6, paint85(x + 6));
    }
  }

  function apartment(B) {
    const g = B.g, I = B.I, top = 3.55, wall = '#dfd6bc';
    const fur = (name, x, y, z, a, hit) =>
      B.m('fur_' + name, x, y, z, a, 1, furCol('#2c6870', brass, wood, name), hit);
    B.shell(-5, 5, -14, 7.2, wall, { dado: '#50736c' });
    B.floor(-5, -14, 5, 0, 0, '#c8b299', ['#d1baa4', 1]);
    B.floor(-5, -14, 2.4, 0, top, '#a27046');
    B.floor(2.4, -14, 5, -9, top, '#ac825d');
    B.stairs(2.4, -9, 5, -2.8, top, 0, 'z', wood);
    B.wall(2.2, -9, 2.4, -2.8, top, wall);
    B.wall(2.2, -9, 2.4, 0, 3.65, wall, { y: top });
    B.wall(2.4, -9.2, 5, -9, top, '#487069');
    B.wallx(-5, 2.3, -8.9, .18, top, wall, [[-.2, 2]]);
    B.wallx(-5, 2.3, -9, .18, 3.65, wall, [[.35, 2]], { y: top });
    B.wallx(-5, 2.3, -4.9, .18, 3.65, wall, [[.35, 2]], { y: top });
    B.sign('UP TO 2B', 3.65, 5.3, -13.92, 0, 2.2, .48, { bg: '#367060' });
    B.sign('2B', .35, top + 2.88, -9.15, Math.PI, .7, .36);
    B.sign('MAIL', -3.3, 2.54, -8.74, 0, 2, .42);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const x = -4.2 + i * .6, y = .76 + j * .46;
      g.box(x, y, -8.69, .56, .42, .25, '#425364');
      g.box(x, y + .09, -8.55, .35, .04, .05, '#1d232c');
      g.box(x, y - .07, -8.55, .2, .08, .05, cream);
    }
    const parcels = new GB();
    parcels.bx(0, 0, 0, .8, .5, .52, '#b17c42');
    parcels.bx(0, 0, 0, .14, .51, .54, '#efcb81');
    const parcel = parcels.mesh();
    B.G.add(parcel);
    parcel.position.set(-3.35, .01, -8.05);
    const pbox = B.hit(-3.35, -8.05, .4, .26, 0, { low: 1, y1: .5, y0: 0 });
    let held = false;
    const done = () => !!s85().inn[I.k].sig;
    if (done()) { parcel.position.set(-2.4, top + 1, -13.4); pbox.off = 1; }
    B.use(-3.3, -7.4, 1.7, 'Pick up parcel for 2B', () => {
      held = true; parcel.visible = false; pbox.off = 1; Snd.play('good');
      I.task = '<b>Parcel for 2B</b> Walk upstairs. Leave it on the kitchen counter.';
      I.tell();
    }, { off: () => held || done() });
    B.use(-2.4, -12.2, 1.8, 'Leave the parcel on the counter', () => {
      if (!held) { UI.toast('Waiting on a package', 'Try the lobby mailboxes.', 2); return; }
      parcel.position.set(-2.4, top + 1, -13.4); parcel.visible = true;
      I.sig('Signed for', 'A whole box of tiny plastic feet for a wobbly table.', 90);
    }, { y: top, off: done });

    fur('sofa', -4.34, 0, -3, Math.PI / 2, [1.2, .45]);
    B.npc(-2.4, -2.5, .75, { t: 'Talk to the super' }, 'Super',
      ['Mailboxes straight ahead. Stairs to your right. Three flights if you count the hill outside.']);
    B.pic(-4.88, 2.1, -3, Math.PI / 2, 2.4, 1.4, paint85(7));
    B.sign('LAUNDRY', -.2, 2.96, -8.75, 0, 2.1, .44);
    for (const x of [-3.6, -2.1, -.6, .9]) {
      g.bx(x, 0, -13, 1.36, 1.38, 1.32, '#dfe3da');
      g.add('cyl24', x, .62, -12.33, .45, .1, .45, '#29364b', { rx: Math.PI / 2 });
      g.box(x, 1.21, -12.32, 1.06, .18, .07, '#566476');
      B.hit(x, -13, .68, .71, 0, { low: 1, y0: 0, y1: 1.4 });
    }
    B.plaque('socks', -4.88, -11, Math.PI / 2, 'Missing socks',
      'The lost and found is full. Anything unclaimed on Friday goes into a quilt.', { wall: 1 });
    fur('fridge', -4.34, top, -13.35, 0, [.43, .4, 2]);
    fur('stove', -.68, top, -13.35, 0, [.43, .4]);
    B.wall(-3.84, -13.89, -1.19, -12.93, 1, '#40635b', { y: top, low: 1 });
    g.box(-2.5, top + .98, -13.4, 2.74, .05, 1.05, cream);
    fur('sofa', -4.38, top, -7, Math.PI / 2, [1.2, .45]);
    g.box(-2.6, top + .02, -7, 2.3, .03, 3.5, '#8c3f4b');
    g.box(-2.6, top + .04, -7, 2, .025, 3.25, '#e3ad64');
    fur('plantpot', -4.25, top, -5.4, 0, [.2, .2]);
    B.pic(2.11, top + 1.7, -7, -Math.PI / 2, 2.6, 1.5, paint85(1));
    fur('bed', -3.2, top, -1.42, Math.PI, [.96, 1.12]);
    fur('lamp', -1.69, top, -.52, 0, [.14, .14]);
    B.pic(0, top + 1.95, -.14, Math.PI, 2.5, 1.45, paint85(2));
    B.use(-2.4, -3, 1.6, 'Look through a photo album', () =>
      I.read('album', 'On the canal', 'One picture a week from the same towpath bench. Ducks, barges, dogs and a thousand different shades of green.'), { y: top });
    for (const [x,y,z] of [[-2,2.9,-5],[0,2.9,-11],[3.6,5.7,-7],[-2,6.3,-12],[-2,6.3,-7],[-2,6.3,-2]]) {
      B.light(x, y, z, 22);
      g.cyl(x, y + .2, z, .025, (y < top ? top : 7.2) - y - .2, '#30303a');
      g.cyl(x, y + .18, z, .3, .15, '#ffedc8', { glow: 1.8 });
    }
  }

  function velvet(B) {
    const g = B.g, I = B.I, cloth = '#561337';
    B.shell(-7, 7, -16, 5, '#36152f', { dado: cloth, top: '#1d1227' });
    B.floor(-7, -16, 7, 0, 0, '#231b2b', ['#2c2135', 1]);
    B.wall(-6.92, -15.98, 6.92, -11, .7, '#341020', { low: 1 });
    B.sign('THE VELVET ROOM', 0, 3.78, -15.57, 0, 7.6, .86, { bg: '#251025', ink: pink, glow: 1.4 });
    for (let i = 0; i < 32; i++) {
      g.bx(-6.65 + i * .43, .68, -15.86, .45, 4.3, .18 + .08 * (i % 2), i % 2 ? cloth : '#7d2542');
      g.sph(-6.45 + i * .416, .44, -10.94, .065, pink, { glow: 3 });
    }
    const pads = [['Rose', pink], ['Sky', blue], ['Gold', gold]];
    const cues = [0, 1, 2];
    if (Math.random() > .5) cues.reverse();
    const start = Math.floor(Math.random() * 3);
    cues.push(...cues.splice(0, start));
    const stage = I.L.length;
    B.light(0, 3, -11.8, 62, pink);
    B.light(0, 3, -7.5, 42, blue);
    let hit = 0;
    pads.forEach(([name, c], i) => {
      const x = (i - 1) * 2.7;
      g.cyl(x, .7, -13.2, .05, 4.3, brass);
      g.cyl(x, .71, -13.2, 1, .06, '#b7546e');
      const m = B.npc(x, -12.65, 0, { body: i === 1 ? 'm' : 'f', h: 1.04,
        pose: i === 1 ? 'wave' : 'cheer', shirt: c, pants: '#34264f', y: .77, ghost: 1 });
      I.tick.push(() => {
        const t = U.time.value * 2 + i;
        m.position.x = x + Math.sin(t) * .32;
        m.rotation.y = .5 * Math.sin(t * .5);
        m.rotation.z = .04 * Math.cos(t);
      });
      g.bx(x, 0, -8.85, 1.56, .96, .78, navy);
      g.box(x, 1, -8.85, 1.44, .08, .67, c, { glow: 1.7 });
      B.sign(name, x, .65, -8.42, 0, 1.14, .38, { bg: navy, ink: c });
      B.hit(x, -8.85, .8, .42, 0, { low: 1 });
      B.use(x, -7.83, 1.42, 'Set lights to ' + name, () => {
        I.L[stage][4] = I.L[stage + 1][4] = c;
        if (s85().inn[I.k].sig) { Snd.play('ui'); return; }
        if (i === cues[hit]) { hit++; Snd.play('good'); }
        else { hit = 0; Snd.play('bad'); UI.toast('Missed the cue', 'Back to the first light.', 2); }
        if (hit === cues.length) I.sig('Curtain call', 'The stage manager puts you on the guest list.', 100);
        else {
          I.task = '<b>Light cue ' + (hit + 1) + '/3</b> ' + pads[cues[hit]][0];
          I.tell();
        }
      });
    });
    if (!s85().inn[I.k].sig) I.task = '<b>Light cue 1/3</b> ' + pads[cues[0]][0];
    for (let i = 0; i < 5; i++) B.m('i_barrun', -5.12, 0, -4 - i, Math.PI / 2, 1, bar85(cloth, navy, brass));
    B.hit(-5.12, -6, .45, 2.55, 0, { low: 1 });
    B.m('i_barback', -6.69, 0, -6, Math.PI / 2, .95);
    B.npc(-6, -6.1, Math.PI / 2, { shirt: cream, ghost: 1 });
    B.use(-4, -5, 1.6, 'Order at the bar', () => I.menu('Velvet Room · cash bar', 'Last orders before the next set.', [
      ['Lime soda', 4, 16, 'With a twist of lime.'], ['Loaded fries', 10, 45, 'Enough to share.']
    ]));
    for (const z of [-3.7, -7, -10]) B.m('i_booth', 5.7, 0, z, 0, 1, wood85(navy, cloth), [.78, 1.3]);
    B.npc(2.6, -3, -.7, { shirt: '#181824', t: 'Talk to the stage manager' }, 'Stage manager',
      ['My light operator called out. Hit the three cues, in order, at the consoles in front of the stage.']);
    B.crowd([[-2, -4.5, 2.8], [1, -5.2, 3.2, 'cheer'], [3.85, -6, 3.45]]);
  }

  // One cabinet score for tournament progress. Each mode keeps its own records.
  const cabinets = [
    ['pulseEl', 'Last train', ['lastel', 'wooder'], [55, 75, 90], blue],
    ['pulseBridge', 'Over the bridge', ['truss', 'cantilever'], [65, 80, 93], gold],
    ['pulseRiver', 'After hours', ['marquee', 'schuyl'], [75, 88, 96], pink]
  ];
  for (const [id, name, tracks, stars] of cabinets) {
    MGS[id] = Pulse.cabinet(name, tracks, stars);
  }
  function arcade(B) {
    const g = B.g, I = B.I, dark = '#18152a';
    B.shell(-6, 6, -12, 5, '#282544', { dado: '#332355', top: dark });
    B.floor(-6, -12, 6, 0, 0, dark, ['#352455', 1.5]);
    B.sign('PULSE   /   RHYTHM ARCADE', 0, 4.12, -11.93, 0, 8.3, .82, { ink: blue, bg: dark, glow: 1.1 });
    const cleared = ([id, , , goals]) => Game.save.best[id] >= goals[0];
    const progress = () => cabinets.filter(cleared).length;
    function report() {
      const n = progress();
      if (n === cabinets.length) {
        if (!s85().inn.pulse.sig) I.sig('Clean sweep', 'All three cabinets cleared. The high scores stay on the board.', 175);
      } else {
        I.task = '<b>Pulse · ' + n + '/3 cleared</b> Earn a star at each cabinet.';
        I.tell();
      }
    }
    cabinets.forEach((cab, i) => {
      const [id, name, , goals, c] = cab, x = (i - 1) * 3.65;
      const best = Game.save.best[id] || 0;
      g.bx(x, 0, -10.48, 2.59, 3.32, 1.32, '#111329');
      g.bx(x, 0, -9.72, 2.41, 1.07, .58, '#303354');
      B.hit(x, -10.31, 1.34, .93);
      for (const s of [-1, 1]) g.bx(x + s * 1.26, 0, -9.78, .08, 3.38, .08, c, { glow: 1.9 });
      B.sign(name.toUpperCase(), x, 3, -9.73, 0, 2.26, .42, { ink: dark, bg: c, glow: 1 });
      B.sign(cleared(cab) ? 'CLEARED ' + best + '%' : 'TARGET ' + goals[0] + '%', x, .68, -9.39, 0, 1.95, .36, { bg: navy, ink: c });
      // Different marquees, same four choices. Keep the art in the room batch.
      const led = { glow: 1.35 };
      if (i === 1) {
        g.box(x, 1.94, -9.77, 2.17, 1.44, .032, '#20203c');
        g.box(x, 1.89, -9.74, 2, .025, .02, '#91a1ce', led);
        g.add('torusT', x - .75, 1.89, -9.7, .21, .21, .21, '#57f1d5', led);
        for (let j = 0; j < 4; j++) {
          const a = x - .34 + j * .39;
          if (j === 1) g.box(a, 1.89, -9.7, .2, .2, .05, blue, { rz: Math.PI / 4, glow: 1.4 });
          else g.add('cyl', a, 1.89, -9.7, .12, .04, .12, '#ff635e', { rx: Math.PI / 2, glow: 1.4 });
        }
        for (let j = 0; j < 15; j++) g.bx(x - .91 + j * .13, 1.28, -9.73, .084, .12 + .17 * Math.sin(j * .7) ** 2, .02, gold, led);
      } else if (i === 2) {
        g.add('torusT', x, 1.94, -9.72, .565, .565, .35, '#57f1d5', led);
        for (let j = 0; j < 8; j++) {
          const a = j * Math.PI / 4;
          g.box(x + .565 * Math.sin(a), 1.94 + .565 * Math.cos(a), -9.68, .18, .12, .045, j < 2 ? gold : pink, { rz: -a, glow: 1.8 });
        }
        g.add('torus', x, 1.94, -9.72, .14, .14, .14, gold, led);
      }
      for (let j = 0; j < 4; j++) {
        const a = x - .78 + j * .52, col = LANEC[j];
        if (!i) {
          g.box(a, 1.94, -9.77, .49, 1.44, .032, '#20203c');
          g.box(a, 1.37 + (j * 3) % 5 * .26, -9.74, .34, .14, .04, col, led);
        }
        g.box(a, 1.1, -9.57, .42, .09, .24, col, { glow: 1 });
        g.box(a, .015, -8.25, .45, .03, 1.58, col, { glow: .86 });
      }
      B.light(x, 3.2, -8.65, 25, c);
      B.use(x, -8.24, 1.74, 'Play ' + name + ' · best ' + best + '%', () =>
        I.play(id, 'Pulse · ' + progress() + ' of 3 cleared', () => Game.store()));
    });
    for (const s of [-1, 1]) {
      B.sign(s < 0 ? 'FOUR KEYS  /  DRUMLINE' : 'FRUIT CATCH  /  ORBIT', s * 5.94, 2.9, -5, -s * Math.PI / 2, 4.6, .55, { bg: dark, ink: s < 0 ? blue : pink });
      B.m('i_waitbench', s * 5.12, 0, -4.8, -s * Math.PI / 2, 1);
      g.box(s * 5.8, 4.87, -6, .08, .1, 11.8, s < 0 ? blue : pink, { glow: 2.1 });
    }
    B.npc(3.2, -3.2, -.75, { t: 'Ask about the tournament' }, 'Attendant',
      ['Try Four Keys, Drumline, Fruit Catch or Orbit. The targets get higher from left to right. Earn one star at each cabinet in any mode for a neon token.']);
    report();
  }

  Object.assign(INN, {
    friendscentral: {
      n: 'Friends’ Central School', hood: 'City Avenue · Wynnewood', hi: 'A stack of returns at the library.',
      aim: 'sort the <b>library returns</b>.', ll: [39.9849, -75.2633, /City (?:Avenue|Ave|Line)/i],
      bld: 1, extra: 1, w: 18, d: 12, sky: 1.8, build: campus,
      out(g, G) {
        const cols = facade(g, G, this, 'FRIENDS’ CENTRAL SCHOOL', 10.4, '#998d7e', navy, cream, [1.7, 5.6, 8.5]);
        g.gable(0, 10.4, -6, 18.6, 3.6, 12.3, '#923c35');
        g.gable(0, 10.4, -2, 5.8, 3.5, 4.5, '#ab4c37');
        for (const s of [-1, 1]) {
          g.bx(s * 5.6, 10, -5, .92, 3.3, 1.32, '#907f70');
          g.box(s * 5.6, 13.36, -5, 1.08, .2, 1.44, cream);
          g.bx(s * 1.55, 0, .5, .27, 2.91, .32, cream);
        }
        return cols;
      }
    },
    manayunk: {
      n: 'Switchback Apartments', hood: 'Manayunk', hi: 'An upstairs apartment and a package downstairs.',
      aim: 'find the <b>parcel</b> by the lobby mailboxes.', ll: [40.026, -75.2208, /Levering|Green Lane|Main Street|Cresson/],
      bld: 1, extra: 1, w: 10, d: 14, sky: 1.55, build: apartment,
      out(g, G) {
        const cols = facade(g, G, this, 'SWITCHBACK APARTMENTS', 10.9, '#9d513d', '#234843', cream, [1.6, 5.38, 8.89]);
        for (const y of [3.98, 7.4, 10.65]) g.box(0, y, .14, 10.25, .28, .45, '#dab593');
        for (const s of [-1, 1]) {
          g.box(s * 4.7, 5.35, .18, .13, 10.7, .16, '#433524');
          for (const y of [4.27, 7.8]) g.box(s * 2.76, y, .23, 2.35, .3, .55, '#536e42');
        }
        return cols;
      }
    },
    velvet: {
      n: 'The Velvet Room', hood: 'South Philadelphia', hi: 'A 21+ strip club. Run the lights for the floor show.',
      aim: 'work the <b>stage lights</b>.', ll: [39.9198, -75.1422, /Front|Columbus|Oregon/],
      bld: 1, extra: 1, w: 13, d: 14, sky: .95, hue: '#ffc2f4', build: velvet,
      out(g, G) {
        const cols = facade(g, G, this, 'THE VELVET ROOM', 6.2, '#431937', '#271229', pink, []);
        neon(G, 'STRIP CLUB   •   21+', 0, 4.94, .08, 6.5, .88, cream, { bg: '#431937', ink: cream });
        for (const s of [-1, 1]) for (const x of [3.7, 4.6, 5.5])
          g.bx(x * s, .6, .06, .12, 2, .12, pink, { glow: 1.8 });
        return cols;
      }
    },
    pulse: {
      n: 'Pulse Rhythm Arcade', hood: 'South Street', hi: 'Four modes, three cabinets, six tracks. Free play.',
      aim: 'clear all <b>three cabinets</b>.', ll: [39.942, -75.149, /South Street|Bainbridge/],
      bld: 1, extra: 1, w: 11, d: 11, sky: 1.1, hue: '#d9deff', build: arcade,
      out(g, G) {
        const cols = facade(g, G, this, 'PULSE   /   RHYTHM ARCADE', 5.32, '#242347', '#181634', blue, []);
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++)
          g.bx((1.8 + .38 * i) * s, .48, .07, .22, 1.34 + Math.cos(i * 1.6) * .74, .16, LANEC[i % 4], { glow: 1.5 });
        g.box(0, 4.84, .14, 10.76, .13, .32, pink, { glow: 2 });
        return cols;
      }
    }
  });
})();
