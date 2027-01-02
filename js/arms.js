/* arms.js — guns you find around the city, the Tow Crew who carry them too, their lots, gun cases and ammo */
'use strict';
Object.assign(SAVE0_EXTRA, { ammo: {}, mag: {}, stash: {}, cases: [], bryce: [] }); Object.assign(Game.save, JSON.parse(JSON.stringify({ ammo: {}, mag: {}, stash: {}, cases: [], bryce: [] })));
/* every gun is modelled once, barrel along -z, grip at the origin; the same model is held, dropped, sold and carried by the crew */
// Keep the same packed Blender mesh for hands, pickups and NPCs.
function yardMesh(g, id) {
  const m = KIT.m[id], start = g.p.length / 3, v = V3();
  const normal = g.base && new T3.Matrix3().getNormalMatrix(g.base);
  const colors = (id.startsWith('gun_') ? MESHDGUNS : MESHDYard).colors.map(c => C(c));
  for (let i = 0; i < m.nv; i++) {
    v.fromArray(m.p, i * 3);
    if (g.base) v.applyMatrix4(g.base);
    g.p.push(v.x, v.y, v.z);
    v.fromArray(m.n, i * 3);
    if (normal) v.applyNormalMatrix(normal);
    g.n.push(v.x, v.y, v.z);
    const c = colors[m.s[i]];
    g.c.push(c.r, c.g, c.b);
    g.g.push(0);
  }
  for (const i of m.i) g.i.push(start + i);
}
const GUNM = {
  m4(g) { const k = '#1d1f22', s = '#2e3236', d = '#141618';
    g.box(0, .028, .02, .04, .055, .22, k); g.box(0, .066, .01, .036, .026, .24, s); g.box(0, .083, -.12, .024, .01, .5, d); for (let i = 0; i < 24; i++) g.box(0, .09, .1 - i * .0195, .024, .006, .009, s); /* lower, upper, full rail */
    g.box(0, .052, -.24, .046, .046, .24, k); for (const e of [-1, 1]) { g.box(e * .026, .052, -.24, .008, .02, .23, d); for (let i = 0; i < 9; i++) g.box(e * .031, .052, -.145 - i * .024, .004, .02, .012, s); } for (let i = 0; i < 9; i++) g.box(0, .026, -.145 - i * .024, .02, .006, .012, s);
    g.rod(V3(0, .052, -.36), V3(0, .052, -.56), .01, d); g.box(0, .064, -.42, .02, .036, .024, k); g.add('cyl24', 0, .052, -.585, .016, .06, .016, s, { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) g.box(0, .052, -.567 - i * .012, .034, .003, .005, d);
    g.box(0, -.05, -.07, .024, .1, .056, s, { rx: .08 }); g.box(0, -.12, -.082, .024, .075, .056, s, { rx: .26 }); g.box(0, -.158, -.093, .028, .012, .06, d, { rx: .26 }); g.box(0, -.005, -.065, .032, .03, .07, k);
    g.box(0, -.052, .075, .03, .1, .038, d, { rx: .32 }); g.box(0, -.022, .018, .005, .005, .07, k); g.box(0, -.01, .026, .006, .026, .006, s); g.rod(V3(0, .045, .12), V3(0, .045, .31), .014, s); g.box(0, .034, .27, .036, .05, .12, k); g.box(0, .0, .315, .034, .11, .03, k); g.box(0, .0, .334, .036, .118, .008, d); g.box(0, .062, .26, .026, .012, .11, s);
    g.box(0, .102, -.02, .03, .014, .05, d); for (const e of [-1, 1]) g.box(e * .017, .125, -.02, .004, .036, .04, k); g.box(0, .144, -.02, .038, .004, .04, k); g.box(0, .108, -.02, .036, .004, .04, k); g.sph(0, .125, -.034, .0018, '#ff2a1a', { glow: 6 }); g.box(.021, .062, .015, .003, .018, .05, d); g.box(0, .076, .12, .03, .008, .02, k); g.box(-.022, .03, .04, .004, .02, .014, s); },
  barrett(g) { const k = '#24272a', s = '#3b3f42', t = '#8b7f64', d = '#131416';
    g.box(0, .03, .06, .05, .07, .46, t); g.box(0, .076, -.02, .046, .03, .62, t); g.box(0, .096, -.04, .026, .01, .5, k); for (let i = 0; i < 20; i++) g.box(0, .103, .19 - i * .024, .026, .005, .012, d); g.box(0, .05, -.25, .056, .07, .2, t); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) g.box(e * .029, .055, -.18 - i * .035, .003, .022, .02, d);
    g.rod(V3(0, .055, -.34), V3(0, .055, -1.02), .015, k); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.box(Math.cos(a) * .014, .055 + Math.sin(a) * .014, -.62, .005, .005, .5, d); } g.box(0, .055, -1.06, .06, .036, .05, k); g.box(0, .055, -1.1, .078, .036, .025, k); g.box(0, .055, -1.03, .078, .036, .02, k); g.box(0, .055, -1.085, .08, .016, .012, d); /* fluted barrel, arrowhead brake */
    g.box(0, -.06, -.04, .036, .13, .1, k, { rx: .06 }); g.box(0, -.126, -.045, .04, .012, .105, d, { rx: .06 }); g.box(0, -.05, .1, .032, .1, .042, d, { rx: .3 }); g.box(0, -.022, .045, .006, .006, .07, k); g.box(0, -.01, .052, .006, .026, .006, s);
    g.box(0, .02, .33, .044, .1, .12, t); g.box(0, .015, .4, .046, .13, .025, d); g.rod(V3(0, -.03, .34), V3(0, -.12, .33), .012, k); g.box(.034, .062, .08, .03, .012, .014, s);
    g.add('cyl24', 0, .15, -.02, .02, .3, .02, d, { rx: Math.PI / 2 }); g.add('cyl24', 0, .15, -.2, .032, .09, .032, d, { rx: Math.PI / 2 }); g.add('cyl24', 0, .15, .14, .026, .07, .026, d, { rx: Math.PI / 2 }); g.add('cyl24', 0, .15, -.246, .028, .004, .028, '#4a6a9a', { rx: Math.PI / 2, glow: .4 }); g.box(0, .18, -.02, .026, .026, .03, k); g.box(.03, .15, -.02, .026, .026, .03, k); for (const z of [-.09, .06]) { g.box(0, .118, z, .03, .036, .03, k); }
    for (const e of [-1, 1]) { g.rod(V3(e * .02, .02, -.34), V3(e * .05, .008, -.12), .008, k); g.box(e * .052, .008, -.11, .016, .014, .02, d); } },
  pistol(g) { g.box(0, .035, -.09, .034, .045, .24, '#2b2e33'); g.box(0, .005, -.07, .03, .03, .18, '#3a3e44'); g.box(0, -.055, .01, .032, .11, .05, '#1d1f23', { rx: .22 }); g.box(0, .063, -.2, .008, .014, .012, '#ffd23f', { glow: .6 }); g.box(0, .063, .02, .022, .014, .012, '#14161a'); g.box(0, -.022, -.055, .008, .03, .05, '#2b2e33'); },
  shotgun(g) { g.rod(V3(0, .05, 0), V3(0, .05, -.66), .02, '#2b2e33'); g.rod(V3(0, .012, -.04), V3(0, .012, -.56), .018, '#3a3e44'); g.add('cyl', 0, .012, -.34, .036, .18, .036, '#6b4224', { rx: Math.PI / 2 }); g.box(0, .03, .04, .046, .08, .2, '#33373d'); g.box(0, -.03, .22, .04, .085, .26, '#6b4224', { rx: -.16 }); g.sph(0, .075, -.65, .008, '#ffb347', { glow: .8 }); },
  smg(g) { g.box(0, .035, -.08, .05, .07, .32, '#26292e'); g.rod(V3(0, .04, -.24), V3(0, .04, -.38), .016, '#4a4f56'); g.box(0, -.07, -.09, .028, .2, .045, '#1a1c20', { rx: -.12 }); g.box(0, -.05, .05, .034, .11, .05, '#1a1c20', { rx: .25 }); g.rod(V3(0, .05, .08), V3(0, .05, .24), .008, '#4a4f56'); g.box(0, .01, .25, .03, .11, .02, '#4a4f56'); g.box(0, .08, -.08, .02, .02, .1, '#4a4f56'); g.box(.027, .04, -.08, .004, .03, .12, '#f26a1b', { glow: .3 }); },
  rifle(g) { g.box(0, .04, -.02, .045, .07, .34, '#3a3d36'); g.box(0, .045, -.32, .042, .05, .28, '#4a4e44'); g.rod(V3(0, .045, -.44), V3(0, .045, -.68), .012, '#1d1f23'); g.rod(V3(0, .045, -.66), V3(0, .045, -.72), .019, '#1d1f23'); g.box(0, -.06, -.06, .028, .17, .055, '#26292e', { rx: -.2 }); g.box(0, -.045, .09, .034, .11, .045, '#26292e', { rx: .3 }); g.box(0, .02, .25, .036, .1, .22, '#3a3d36'); g.rod(V3(0, .11, -.13), V3(0, .11, .05), .022, '#1d1f23'); g.add('cyl', 0, .11, -.14, .027, .02, .027, '#5cc8ff', { rx: Math.PI / 2, glow: .4 }); g.box(0, .083, -.04, .014, .03, .07, '#1d1f23'); },
  flare(g) { g.rod(V3(0, .035, .02), V3(0, .035, -.2), .032, '#f26a1b'); g.rod(V3(0, .035, -.19), V3(0, .035, -.21), .036, '#ffd23f'); g.box(0, -.05, .02, .036, .13, .05, '#c8501a', { rx: .25 }); g.box(0, .01, .01, .04, .05, .08, '#c8501a'); }
};
const yardKeys = Object.keys(MESHDYard.dir).map(id => id.slice(5));
for (const k of yardKeys) GUNM[k] = g => yardMesh(g, 'yard_' + k);
// The player's pistol is a detailed model, everybody else keeps this plain one.
GUNM.sidearm = GUNM.pistol;
// The supplied models. This copy has its colours in the corners, for pickups and people; GunSkin has the picture.
for (const id in MESHDGUNS.dir) GUNM[id.slice(4)] = g => yardMesh(g, id);

const GUN = {
  pistol: { n: 'Broad Street 9', s: 'Nine', d: 17, rate: .17, mag: 12, rl: 1.05, sp: .012, kick: .012, r: 60, cap: 96, box: 24, zoom: 52, f: 190, get: 'Tow Crew lot at 69th Street, or Delco Sporting Goods' },
  revolver: { n: 'Revolver', s: '.44', d: 52, rate: .48, mag: 6, rl: 1.6, sp: .006, kick: .045, r: 80, cap: 36, box: 9, zoom: 46, f: 120, stun: .4, get: 'Elfreth’s Alley or Delco Sporting Goods' },
  shotgun: { n: 'Kensington Pump', s: 'Pump', d: 11, n2: 8, rate: .78, mag: 6, rl: 1.9, sp: .058, kick: .05, r: 24, cap: 36, box: 10, zoom: 58, f: 90, stun: .5, get: 'Tow Crew lot at Kensington & Allegheny, or Delco Sporting Goods', two: 1 },
  smg: { n: 'Boulevard Buzzer', s: 'Buzzer', d: 9.5, rate: .075, mag: 32, rl: 1.5, sp: .03, kick: .007, r: 42, cap: 192, box: 48, zoom: 56, f: 240, auto: 1, get: 'Rita’s impound lot, off the Roosevelt Boulevard', two: 1 },
  rifle: { n: 'Main Line Carbine', s: 'Carbine', d: 25, rate: .135, mag: 24, rl: 1.7, sp: .008, kick: .013, r: 110, cap: 120, box: 30, zoom: 32, f: 150, auto: 1, get: 'Bryce in Bryn Mawr', two: 1 },
  ak47: { n: 'AK Assault Rifle', s: 'AK', d: 31, rate: .1, mag: 30, rl: 1.9, sp: .017, kick: .017, r: 95, cap: 180, box: 30, zoom: 46, f: 130, auto: 1, get: 'Delco Sporting Goods, or the Sandbox menu', two: 1 },
  m4: { n: 'M4A4', s: 'M4', d: 25, rate: .082, mag: 30, rl: 1.6, sp: .01, kick: .011, r: 105, cap: 180, box: 30, zoom: 42, f: 170, auto: 1, get: 'Delco Sporting Goods, or the Sandbox menu', two: 1 },
  hmlmg: { n: 'HMLMG', s: 'LMG', d: 27, rate: .125, mag: 60, rl: 4.2, sp: .017, kick: .014, r: 110, cap: 240, box: 60, zoom: 46, f: 120, auto: 1, get: 'Delco Sporting Goods, or the Sandbox menu', two: 1 },
  barrett: { n: 'Barrett .50', s: '.50', d: 150, rate: 1.05, mag: 10, rl: 2.7, sp: .002, kick: .075, r: 260, cap: 40, box: 10, zoom: 16, f: 70, stun: .8, scope: 1, av: 3, get: 'Delco Sporting Goods, or the Sandbox menu', two: 1 },
  rocket: { n: 'Rocket Launcher', s: 'Rocket', d: 260, rate: .9, mag: 1, rl: 2.1, sp: .003, kick: .06, r: 200, cap: 12, box: 3, zoom: 50, f: 60, boom: 7.5, get: 'Delco Sporting Goods, or the Sandbox menu', two: 1 },
  flare: { n: 'Pier Flare Gun', s: 'Flare', d: 46, rate: .5, mag: 1, rl: 1.25, sp: .004, kick: .03, r: 60, cap: 14, box: 4, zoom: 56, f: 420, boom: 3.6, get: 'A gun case at Penn’s Landing' },
  nailer: { n: 'Nailgun', s: 'Nailer', d: 12, rate: .09, mag: 18, rl: 1.1, sp: .035, kick: .006, r: 28, cap: 108, box: 36, zoom: 55, f: 510, auto: 1, get: 'Delco Sporting Goods or Sandbox' },
  twin: { n: 'Double Barrel', s: 'Twin', d: 12, n2: 10, rate: .26, mag: 2, rl: 2.15, sp: .075, kick: .065, r: 20, cap: 24, box: 6, zoom: 58, f: 78, stun: .4, two: 1, get: 'Delco Sporting Goods or Sandbox' },
  bow: { n: 'Crossbow', s: 'Crossbow', d: 85, rate: .6, mag: 1, rl: 1.3, sp: .003, kick: .009, r: 90, cap: 18, box: 5, zoom: 30, f: 320, stun: .6, two: 1, get: 'Delco Sporting Goods or Sandbox' },
  sar: { n: 'SAR', s: 'SAR', d: 39, rate: .19, mag: 16, rl: 1.75, sp: .008, kick: .019, r: 115, cap: 96, box: 24, zoom: 37, f: 142, two: 1 },
  mp5: { n: 'MP5', s: 'MP5', d: 16, rate: .078, mag: 30, rl: 1.55, sp: .019, kick: .008, r: 56, cap: 180, box: 45, zoom: 51, f: 215, auto: 1, two: 1 },
  lr300: { n: 'LR-300', s: 'LR', d: 27, rate: .095, mag: 30, rl: 1.85, sp: .009, kick: .01, r: 112, cap: 150, box: 30, zoom: 39, f: 165, auto: 1, two: 1 },
  longbow: { n: 'Hunting Bow', s: 'Bow', d: 55, rate: .45, mag: 1, rl: .65, sp: .012, kick: .005, r: 58, cap: 32, box: 8, zoom: 46, f: 245 },
  flamer: { n: 'Flamethrower', s: 'Flame', d: 8, n2: 3, rate: .09, mag: 60, rl: 2.8, sp: .095, kick: .002, r: 9, cap: 180, box: 60, zoom: 63, f: 78, auto: 1, two: 1 },
  eoka: { n: 'Eoka Pistol', s: 'Eoka', d: 13, n2: 7, rate: .5, mag: 1, rl: 1.55, sp: .1, kick: .065, r: 14, cap: 18, box: 6, zoom: 58, f: 100, stun: .3 },
  custom: { n: 'Custom SMG', s: 'Custom', d: 13, rate: .065, mag: 24, rl: 1.4, sp: .033, kick: .013, r: 38, cap: 144, box: 36, zoom: 55, f: 255, auto: 1, two: 1 },
  thompson: { n: 'Thompson', s: 'Tommy', d: 23, rate: .105, mag: 20, rl: 1.65, sp: .022, kick: .016, r: 64, cap: 120, box: 30, zoom: 49, f: 180, auto: 1, two: 1 }
};
for (const k of yardKeys) GUN[k].get ||= 'Delco Sporting Goods or Sandbox';
const GUNS = Object.keys(GUN);
for (const k of GUNS) ITEMS[k] = [GUN[k].n, { sar: 340, mp5: 390, lr300: 520, longbow: 90, flamer: 620, eoka: 65, revolver: 195, custom: 260, thompson: 325, nailer: 160, twin: 320, bow: 285, pistol: 110, shotgun: 240, ak47: 420, m4: 480, hmlmg: 640, barrett: 1200, rocket: 1800 }[k] || 0, {
  sar: 'Semi-auto rifle. Click once for each shot.',
  mp5: 'Fast automatic fire with light recoil.',
  lr300: 'Steady automatic rifle for long sight lines.',
  longbow: 'Quick to draw again after each arrow.',
  flamer: 'Hold fire for a short cone of flame.',
  eoka: 'A single close-range blast.',
  custom: 'Fastest burst in the shop. Watch the spread.',
  thompson: 'Twenty rounds with a heavy kick.',
  hmlmg: 'Sixty rounds on a belt. Reload somewhere quiet.',
  nailer: 'Hold fire for a fast stream of nails.', twin: 'Two quick blasts up close, then a long reload.', bow: 'One precise bolt per reload. Staggers ordinary enemies.', pistol: 'New gun. Twelve in the magazine, quick on the trigger.', revolver: 'New gun. Six slow, very loud arguments.', shotgun: 'New gun. Up close, it settles things.', smg: 'New gun. Hold the trigger, hope for the best.', rifle: 'New gun. Right click to use the scope.', flare: 'New gun. One bright shot that bursts.', ak47: 'New gun. Kicks hard, hits harder.', m4: 'New gun. Fast and steady, with a red dot.', barrett: 'New gun. Right click for the scope. It goes through engines.', rocket: 'New gun. Stand well back.' }[k], GUN[k].get];
ITEMS.vest = ['Ballistic vest', 95, 'Bullets and bonks hurt 25% less.']; ITEMS.ammo = ['Ammo for everything you carry', 14, 'Boxes of the good stuff.'];
STORES.push({ id: 'sport', name: 'Delco Sporting Goods', ll: [39.9668, -75.2735], re: /West Chester/, sell: ['ammo', 'vest', ...yardKeys, 'pistol', 'shotgun', 'm4', 'hmlmg', 'barrett'], w: 11, d: 10, neon: '#ffb347', trim: '#2f4a2a', line: '“Paper targets are free. Attitude’s extra.”' });
/* the Tow Crew: the people who actually hook the cars. They shoot, they miss a lot, and they go home when they’ve had enough */
const crewFig = (o, gun) => { const c = o.c || '#24272c'; return figure({ skin: o.sk || '#c98f68', shirt: c, pants: '#2b2e35', long: 1, shoe: '#3a2a1c', h: o.h || 1.03, wide: o.w || 1.08, fat: o.fat || 1.05, gun: gun && { f: g => { g.base.scale(V3(1.35, 1.35, 1.35)); GUNM[gun === 'pistol' ? 'sidearm' : gun](g); }, two: GUN[gun].two }, look(g) { g.box(0, 1.22, .165, .4, .07, .02, '#f2a01e', { glow: .25 }); g.box(0, 1.04, .16, .4, .07, .02, '#f2a01e', { glow: .25 }); g.box(0, 1.22, -.165, .4, .07, .02, '#f2a01e', { glow: .25 }); if (o.hat === 'b') { g.dome(0, 1.735, 0, .163, '#16181c'); g.box(0, 1.6, .06, .25, .12, .2, '#7a1f24'); } else if (o.hat === 'h') { g.dome(0, 1.75, 0, .172, '#f2a01e'); g.add('cyl', 0, 1.76, .02, .21, .02, .22, '#f2a01e'); } else { g.dome(0, 1.745, 0, .163, '#7a1f24'); g.box(0, 1.755, .185, .2, .02, .15, '#7a1f24'); } if (o.look) o.look(g); } }); };
const crew = (o, gun) => P => { const m = crewFig(o, gun); P.body = m; P.walk = m.userData.walk; return [m]; };
Object.assign(EN, {
  crewp: { name: 'Tow Crew Lookout', hp: 46, spd: 1.9, dmg: 8, cash: 6, h: 1.85, r: .36, ranged: 1, gun: 'pistol', want: 9, aim: .62, gcd: [1, 1.9], shots: [2, .19], mk: crew({}, 'pistol') },
  crewb: { name: 'Hook Man', hp: 64, spd: 2.9, dmg: 11, cash: 5, h: 1.85, r: .4, mk: P => { const m = crewFig({ hat: 'h', c: '#3a3226', sk: '#8d5a3c', w: 1.16 }); P.body = m; P.walk = m.userData.walk; const g = new GB(); g.rod(V3(0, 0, 0), V3(0, .1, .62), .026, '#8a8f96'); g.add('torus', 0, .14, .7, .09, .09, .5, '#8a8f96', { ry: Math.PI / 2 }); const a = g.mesh(); a.position.set(.32, .95, .1); P.arms = [a]; return [m, a]; } },
  crews: { name: 'Tow Crew Pump', hp: 82, spd: 1.7, dmg: 13, cash: 8, h: 1.9, r: .42, ranged: 1, gun: 'shotgun', want: 5.5, aim: .8, gcd: [1.6, 2.4], shots: [1, 0, 5, .1], mk: crew({ hat: 'b', c: '#33291f', fat: 1.22, h: 1.06, sk: '#e0ac84' }, 'shotgun') },
  crewr: { name: 'Rooftop Ronnie’s Cousin', hp: 42, spd: 1.6, dmg: 15, cash: 9, h: 1.85, r: .36, ranged: 1, gun: 'rifle', want: 13, aim: 1.15, gcd: [2, 3], shots: [1, 0], mk: crew({ hat: 'b', c: '#3f4a3a', fat: .9, sk: '#a5714d' }, 'rifle') },
  rita: { boss: 1, name: 'IMPOUND RITA', sub: 'Queen of the Tow Crew. Cash only.', hp: 480, spd: 1.9, dmg: 9, cash: 60, h: 1.9, r: .5, ranged: 1, gun: 'smg', want: 8, aim: .55, gcd: [1, 1.6], shots: [7, .085], pat: ['gun', 'gun', 'summon', 'charge', 'gun'], sm: 'crewp', scale: 1.18, mk: crew({ c: '#7a1f4a', sk: '#e0ac84', fat: 1.1, look(g) { g.sph(0, 1.8, -.06, .19, '#c8402a'); g.box(0, 1.5, -.15, .34, .5, .12, '#c8402a'); g.add('torusT', 0, 1.42, .06, .13, .13, .7, '#ffd34d', { rx: .9, glow: .5 }); for (const s of [-1, 1]) g.box(s * .06, 1.72, .155, .09, .05, .02, '#14161a'); } }, 'smg') }
});
for (const k of ['crewp', 'crewb', 'crews', 'crewr', 'rita']) EN[k].drop = (e, C) => { if (Game.mode === 'street') Arms.drop(e.m.position.x + rnd(-.4, .4), e.m.position.z + rnd(-.4, .4), Math.random() < .7 || e.boss ? 'ammo' : 'cash'); };
/* lots: [name, lat, lon, prize, crew] */
const LOTS = [
  ['69th Street', 39.9583, -75.2598, 'pistol', ['crewb', 'crewp', 'crewb']], ['Kensington & Allegheny', 39.9968, -75.1128, 'shotgun', ['crewp', 'crewb', 'crews', 'crewp']], ['Hunting Park', 40.0150, -75.1420, 'ammo', ['crewp', 'crewp', 'crews', 'crewb', 'crewr']], ['Grays Ferry', 39.9372, -75.1940, 'vest', ['crewb', 'crewb', 'crews', 'crewp']],
  ['Port Richmond', 39.9790, -75.1130, 'ammo', ['crewp', 'crewr', 'crewb', 'crewp']], ['Woodland Avenue', 39.9290, -75.2280, 'ammo', ['crewp', 'crewb', 'crewp', 'crewb']], ['Strawberry Mansion', 39.9870, -75.1800, 'ammo', ['crews', 'crewp', 'crewr', 'crewb']], ['Washington Avenue', 39.9372, -75.1640, 'ammo', ['crewp', 'crewb', 'crews']], ['Frankford', 40.0170, -75.0840, 'ammo', ['crewr', 'crewp', 'crewb', 'crews']],
  ['52nd Street', 39.9570, -75.2255, 'ammo', ['crewp', 'crewp', 'crewb', 'crewb']], ['South Camden', 39.9350, -75.1130, 'ammo', ['crews', 'crewr', 'crewp', 'crewb']], ['Norristown', 40.1105, -75.3385, 'ammo', ['crewp', 'crews', 'crewb']], ['Rita’s Impound', 40.0290, -75.1010, 'smg', ['crewp', 'crewb', 'rita']]
].map((l, i) => ({ id: i, n: l[0], ll: [l[1], l[2]], prize: l[3], crew: l[4], boss: l[4].includes('rita') }));
/* cases just lying around for people who look: [lat, lon, prize, where] */
const CASES = [[39.9529, -75.1418, 'revolver', 'behind Elfreth’s Alley'], [39.9462, -75.1420, 'flare', 'at Penn’s Landing'], [39.9640, -75.1790, 'ammo', 'by the Art Museum'], [39.9695, -75.1850, 'ammo', 'on Boathouse Row'], [39.9420, -75.1500, 'ammo', 'on South Street'], [39.9355, -75.1590, 'ammo', 'at the Italian Market'], [40.0255, -75.2240, 'ammo', 'on Main Street, Manayunk'], [39.9495, -75.2080, 'ammo', 'at Clark Park'], [39.9810, -75.1550, 'ammo', 'at Temple'], [39.9080, -75.1740, 'ammo', 'by the stadiums'], [40.0085, -75.2900, 'ammo', 'in Ardmore'], [40.0225, -75.3130, 'ammo', 'at Bryn Mawr station'], [39.9170, -75.0690, 'ammo', 'in Collingswood'], [39.9700, -75.1360, 'ammo', 'in Fishtown'], [40.0360, -75.1760, 'ammo', 'in Germantown']].map((c, i) => ({ i, ll: [c[0], c[1]], prize: c[2], where: c[3] }));

const bulletGeo = (() => { const g = new GB(); g.box(0, 0, 0, .05, .05, .5, '#ffd27a', { glow: 4 }); const q = g.geo(); q.userData.shared = true; return q; })(), tracerGeo = (() => { const g = new GB(); g.box(0, 0, -.5, .014, .014, 1, '#fff0b8', { glow: 3 }); const q = g.geo(); q.userData.shared = true; return q; })(), laserGeo = (() => { const g = new GB(); g.box(0, 0, .5, .012, .012, 1, '#ff2a1a', { glow: 3 }); const q = g.geo(); q.userData.shared = true; return q; })(), flashGeo = (() => { const g = new GB(); for (let i = 0; i < 3; i++) g.box(0, 0, -.06, .16, .035, .035, '#ffe08a', { rz: i * 1.047, glow: 6 }); g.cone(0, -.09, 0, .05, .26, '#fff4c8', { rx: -Math.PI / 2, glow: 6 }); const q = g.geo(); q.userData.shared = true; return q; })();
/* how far in front of the grip each barrel ends */
const MUZZLE = { sar: -.6, mp5: -.37, lr300: -.58, longbow: -.43, flamer: -.57, eoka: -.25, custom: -.33, thompson: -.46, nailer: -.28, twin: -.55, bow: -.56, pistol: -.19, revolver: -.27, shotgun: -.7, smg: -.42, rifle: -.76, flare: -.24, ak47: -.6, m4: -.64, hmlmg: -.79, barrett: -1.14, rocket: -.56 };
/* The supplied models with their own pictures, for the gun in the player's hands. A picture loads the first time its gun is taken out. */
const GunSkin = (() => {
  const geo = {}, mat = {}, asked = new Set();
  function shape(k) {
    if (geo[k]) return geo[k]; const m = KIT.m['gun_' + k], g = geo[k] = new T3.BufferGeometry();
    g.setAttribute('position', new T3.BufferAttribute(m.p, 3)); g.setAttribute('normal', new T3.BufferAttribute(m.n, 3)); g.setAttribute('uv', new T3.BufferAttribute(m.uv, 2)); g.setIndex(new T3.BufferAttribute(m.i, 1)); g.userData.shared = true; return g;
  }
  function paint(k) {
    if (mat[k]) return mat[k]; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 4; x.fillStyle = '#5a5148'; x.fillRect(0, 0, 4, 4);
    const t = new T3.Texture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return mat[k] = new T3.MeshStandardMaterial({ map: t, roughness: .62, metalness: .18 });
  }
  return {
    has: k => 'gun_' + k in MESHDGUNS.dir,
    mesh(k) { const m = new T3.Mesh(shape(k), paint(k)); m.frustumCulled = false; return m; },
    load(k) { if (!mat[k] || asked.has(k)) return; asked.add(k); const im = new Image(); im.onload = () => { const t = mat[k].map; t.dispose(); t.image = im; t.needsUpdate = true; }; im.onerror = () => asked.delete(k); im.src = 'img/guns/' + k + '.jpg'; }
  };
})();
const Arms = {
  G: GUN, tr: [], items: [], rl: 0, fl: 0, kk: 0,
  mine() { return GUNS.filter(k => Game.save.items[k]); },
  give(k, quiet) { const S = Game.save; if (k === 'ammo') { const m = this.mine(); if (!m.length) { S.ammo.pistol = Math.min(96, (S.ammo.pistol || 0) + 24); return 'Nine millimeter. You’ll want something to put it in.'; } m.forEach(q => { S.ammo[q] = Math.min(GUN[q].cap, (S.ammo[q] || 0) + GUN[q].box); }); UI.weapons(); return 'Ammo for ' + (m.length > 1 ? 'everything you carry.' : 'the ' + GUN[m[0]].n + '.'); } if (GUN[k]) { const had = S.items[k]; S.items[k] = 1; if (!had) { S.mag[k] = GUN[k].mag; S.ammo[k] = Math.max(S.ammo[k] || 0, GUN[k].box * 2); Game.wpn = Game.arms().indexOf(k); Game.wd = 4; } else S.ammo[k] = Math.min(GUN[k].cap, (S.ammo[k] || 0) + GUN[k].box * 2); UI.weapons(); return ITEMS[k][2]; } S.items[k] = 1; return ITEMS[k][2]; },
  /* ---- shooting ---- */
  noise(k) {
    if (k === 'ak47' && Snd.akShot(GUN.ak47.mag - Game.save.mag.ak47 - 1, GUN.ak47.rate)) return;
    if (k === 'rocket' && Snd.samples['rocket-launch']) return;
    if (k === 'flamer') {
      Snd.nz(.16, 750, { v: .19, type: 'lowpass', to: 330 });
      return;
    }
    if (k === 'longbow' || k === 'bow' || k === 'nailer') {
      Snd.tone(GUN[k].f, k === 'nailer' ? .055 : .18, { v: .23, type: 'triangle', to: 95 });
      Snd.nz(.045, 3100, { v: .16 });
      return;
    }
    const G = GUN[k], big = k === 'twin' || k === 'shotgun' || k === 'revolver' || k === 'barrett' || k === 'rocket', v = k === 'smg' ? .3 : .5; Snd.nz(big ? .34 : .16, big ? 700 : 1500, { v, to: 160, type: 'lowpass', q: .5 }); Snd.tone(G.f, big ? .24 : .1, { v: v * .7, type: 'triangle', to: 38 }); Snd.nz(.05, 4200, { v: v * .4 }); if (k === 'shotgun') { Snd.nz(.06, 1900, { v: .2, del: .34 }); Snd.nz(.06, 1300, { v: .2, del: .46 }); } if (k === 'flare') Snd.nz(.7, 900, { v: .25, to: 3000 }); },
  reload(w) { const S = Game.save, G = GUN[w]; if (this.rl > 0 || (S.mag[w] || 0) >= G.mag || !(S.ammo[w] > 0)) return false; this.rl = G.rl; this.rw = w;
    if (w === 'ak47' && Snd.samples['ak-reload']) {
      Snd.akReady?.stop();
      this.reloadSound = Snd.sample('ak-reload', 4, { rate: Snd.samples['ak-reload'].duration / G.rl });
      UI.weapons();
      return true;
    }
    Snd.nz(.05, 1600, { v: .25 }); Snd.nz(.06, 900, { v: .28, del: G.rl * .55 }); Snd.nz(.05, 2200, { v: .28, del: G.rl * .9 }); UI.weapons(); return true; },
  use(G0, w, arm, hit, dn, pw, dir, org, dt) {
    const G = GUN[w], S = Game.save; if (this.rw !== w) this.rl = 0; Game.ads = arm && Inp.rdown ? G.zoom : 0; if (!arm) { this.ignition = 0; return; }
    if (this.ignition > 0 && w === 'rocket') {
      this.ignition = Math.max(0, this.ignition - dt);
      if (this.ignition > 0) return;
      hit = true;
    } else if (w === 'rocket' && hit && S.mag[w] > 0 && this.rl <= 0 && Game.cd <= 0) {
      // The launch transient follows the trigger by 0.93 s. Aim stays live until ignition.
      this.ignition = .93;
      Game.wd = 5;
      return;
    }
    if (hit || dn || Inp.rdown) Game.wd = Math.max(Game.wd, 5);
    if (this.rl > 0) { this.rl -= dt; if (this.rl <= 0) { const n = Math.min(G.mag - (S.mag[w] || 0), S.ammo[w] || 0); S.mag[w] = (S.mag[w] || 0) + n; S.ammo[w] -= n; UI.weapons(); } return; }
    if (!(hit || dn && G.auto) || Game.cd > 0) return; if (!(S.mag[w] > 0)) { Game.cd = .3; if (!this.reload(w)) { Snd.nz(.04, 2600, { v: .22 }); UI.toast('Click.', 'Out of ammo. Tow Crew drop it, and Delco Sporting Goods sells it.', 1.8); } return; }
    S.mag[w]--; Game.cd = G.rate; this.fl = ['bow', 'longbow', 'flamer', 'nailer'].includes(w) ? 0 : .05; this.kk = 1; this.noise(w); const aim = Game.ads ? .35 : 1, mv = Math.hypot(Game.P.kx, Game.P.kz) > 2 ? 1.5 : 1; Game.shake(w === 'flamer' ? .018 : G.n2 || w === 'revolver' ? .2 : .07); this.scare(); Law.shot(); const o = org(dir());
    for (let i = 0; i < (G.n2 || 1); i++) { const d = dir(), s = G.sp * (G.n2 ? 1 : aim * mv); d.x += rnd(-s, s); d.y += rnd(-s, s); d.z += rnd(-s, s); d.normalize(); if (w === 'rocket') Boom.launch(o, d, pw); else if (w === 'flare') this.flare(o, d, pw); else this.ray(o, d, G, pw, i); }
    Game.P.pitch = Math.min(1.3, Game.P.pitch + G.kick * (Game.ads ? .7 : 1)); Game.P.yaw += rnd(-.4, .4) * G.kick; UI.weapons(); if (S.mag[w] <= 0 && S.ammo[w] > 0) setTimeout(() => { if (Game.arms()[Game.wpn] === w) this.reload(w); }, 260);
  },
  flare(o, d, pw) { const g = new GB(); g.sph(0, 0, 0, .09, '#ff5a3a', { glow: 6 }); g.sph(0, 0, .12, .06, '#ffd23f', { glow: 6 }); const m = g.mesh(MAT.vc, false); m.position.copy(o); Combat.host().add(m); Combat.shots.push({ m, v: d.clone().multiplyScalar(30).add(V3(0, 1, 0)), t: 0, dmg: GUN.flare.d * pw, boom: GUN.flare.boom, big: .25, stun: 1 }); },
  /* one bullet: nearest enemy along the line, unless a wall, a car or the ground is nearer */
  ray(o, d, G, pw, i) {
    if (Final.on) { const m = new T3.Mesh(bulletGeo, MAT.vc); m.position.copy(o); Combat.host().add(m); Combat.shots.push({ m, v: d.clone().multiplyScalar(48), t: 0, dmg: G.d * pw * .7, big: .1, whiz: 0 }); return; }
    if (i === 0) this.hitCue = null;
    let t = G.r, e = null, head = false, so = null; const gy = Combat.on ? Combat.B.gy || 0 : Game.P.y;
    for (const q of Combat.list) { if (q.dead) continue; const p = q.m.position, k = q.D.scale || 1, ax = p.x - o.x, az = p.z - o.z, dh = d.x * d.x + d.z * d.z, u = (ax * d.x + az * d.z) / (dh || 1); if (u < 0 || u > t) continue; const r = q.D.r * k + .1, dx = ax - d.x * u, dz = az - d.z * u, y = o.y + d.y * u, top = p.y + (q.D.h + .12) * k; if (dx * dx + dz * dz < r * r && y > p.y - .1 && y < top) { t = u; e = q; head = y > top - q.D.h * k * .24; } }
    if (Game.mode === 'street') { for (let u = 1; u < t; u += 1.5) if (o.y + d.y * u < groundY(o.x + d.x * u, o.z + d.z * u, o.y + d.y * u)) { t = u; e = null; break; } } else if (d.y < -.001) { const u = (gy + .02 - o.y) / d.y; if (u > 0 && u < t) { t = u; e = null; } }
    if (Game.mode === 'street') for (let u = .5; u < t; u += .3) { const s = solidAt(o.x + d.x * u, o.z + d.z * u); if (s) { const y = o.y + d.y * u - terr(o.x + d.x * u, o.z + d.z * u), h = s.tag === 'car' || s.tag === 'share' || s.tag === 'jam' || s.tag === 'bus' ? 1.45 : s.tag === 'prop' ? (s.w > .3 ? 1 : 5) : 99; if (y < h) { t = u; e = null; so = s; break; } } }
    const w = Game.mode === 'street' && !Under() ? Hit.ray(o, d, t) : null; if (w) { t = w.t; e = null; Hit.strike(w, G.d * pw, d, G.av); } else if (so) Wreck.hurt(so, G.d * pw * (G.av || 1), V3().copy(o).addScaledVector(d, t));
    // Resolve cover and nearer hits first. Multiple pellets share one cue.
    if (G !== GUN.flamer && (e || w?.kind === 'ped' || w?.kind === 'cop')) {
      if ((e && head) || w?.part === 'head') this.hitCue = 'headshot';
      else this.hitCue ||= 'hitmarker';
    }
    if (i === (G.n2 || 1) - 1 && this.hitCue) Snd.sample(this.hitCue, .7);
    const b = V3().copy(o).addScaledVector(d, t); if (e) { const dmg = G.d * pw * (head ? 1.8 : 1) * (e.boss ? .6 : 1) * (Game.save.items.busted ? 1.25 : 1); Combat.hit(e, dmg, head, G.auto && !head); if (!e.dead) { const l = Math.hypot(d.x, d.z) || 1, f = G.n2 ? 1.3 : G.stun ? 4 : 1; e.push = { x: d.x / l * f, z: d.z / l * f }; if (G.stun && !e.boss && (!G.n2 || i > 4)) e.stun = Math.max(e.stun || 0, G.stun); } } else if (!w && t < G.r && i < 3) Combat.burst(b, '#c8bda6', 4, 2.2);
    if (G === GUN.flamer) {
      const host = Combat.host();
      for (let u = .6; u < t; u += .55) {
        const p = host.localToWorld(o.clone().addScaledVector(d, u));
        FX8.emit(2, p, { c: u < 2 ? '#ffdf63' : '#ff5722', s: .18 + u * .055, sp: 1.4, life: .18, g: -3 });
      }
      return;
    }
    if (G !== GUN.bow && G !== GUN.longbow && t > 1.6) { const m = new T3.Mesh(tracerGeo, MAT.vc); m.frustumCulled = false; m.position.copy(o).addScaledVector(d, .8); Combat.host().add(m); const P = Combat.host(); P.updateWorldMatrix(true, false); m.lookAt(P.localToWorld(o.clone().addScaledVector(d, -5))); m.scale.z = Math.min(t - .8, 26); this.tr.push({ m, t: .06 }); }
  },
  scare() { if (Game.mode !== 'street') return; const P = Game.P; for (const p of Peds.a) if (p.r && Math.abs(p.x - P.x) < 22 && Math.abs(p.z - P.z) < 22) { p.fl = rnd(2, 3.5); p.st = 0; p.d = (p.r.ang(clamp(p.s, 0, p.r.len)) !== undefined && Math.cos(p.r.ang(p.s) - Math.atan2(p.x - P.x, p.z - P.z)) > 0) ? 1 : -1; } },
  /* ---- the crew’s side of it ---- */
  blocked(x, z, px, pz) { const d = Math.hypot(px - x, pz - z), n = Math.ceil(d / .7); for (let i = 1; i < n; i++) { const o = solidAt(lerp(x, px, i / n), lerp(z, pz, i / n)); if (o && !['prop', 'car', 'share', 'jam', 'bus'].includes(o.tag)) return true; } return false; },
  laser(e, pl) { if (e.las) return; const m = e.las = new T3.Mesh(laserGeo, MAT.vc); m.position.set(.1, 1.38, .9); m.frustumCulled = false; e.m.add(m); },
  foeFire(e, pl) { const D = e.D, [n, gap, pel = 1, sp = .035] = D.shots; for (let i = 0; i < n; i++) (e.bq = e.bq || []).push({ t: i * gap, pel, sp }); },
  foeShot(e, pl, q) { const D = e.D, k = D.scale || 1, a = e.m.rotation.y, from = V3(e.m.position.x + Math.sin(a) * .9 * k + Math.cos(a) * .1, e.m.position.y + 1.38 * k, e.m.position.z + Math.cos(a) * .9 * k - Math.sin(a) * .1), mv = Math.hypot(Game.P.kx, Game.P.kz), miss = q.sp + mv * .009 + (Game.save.easy ? .05 : 0); for (let i = 0; i < q.pel; i++) { const d = V3(pl.x, pl.y + 1.2, pl.z).sub(from).normalize(); d.x += rnd(-miss, miss); d.y += rnd(-miss, miss) * .5; d.z += rnd(-miss, miss); d.normalize(); const m = new T3.Mesh(bulletGeo, MAT.vc); m.position.copy(from); Combat.root.add(m); Combat.root.updateWorldMatrix(true, false); m.lookAt(Combat.root.localToWorld(from.clone().add(d))); Combat.foe.push({ m, v: d.multiplyScalar(19), t: 0, dmg: D.dmg, kind: 'bullet' }); } this.noise(D.gun); const f = new T3.Mesh(flashGeo, MAT.vc); f.position.copy(from); f.scale.setScalar(1.6); f.rotation.y = a + Math.PI; Combat.root.add(f); this.tr.push({ m: f, t: .06 }); },
  /* ---- pickups ---- */
  boxMesh(k) { const g = new GB(); if (k === 'cash' || k === 'cash2') { for (let i = 0; i < 3; i++) g.box(i * .05 - .05, i * .05, 0, .34, .04, .16, '#4f9a5a', { ry: i * .3, glow: .3 }); } else if (k === 'ammo') { g.bx(0, -.12, 0, .36, .24, .22, '#5a6a3a'); g.bx(0, .12, 0, .38, .05, .24, '#46532d'); g.box(0, 0, .115, .24, .1, .01, '#ffd23f', { glow: .8 }); g.box(0, .2, 0, .14, .03, .03, '#2b2e33'); } else if (k === 'vest') { g.bx(0, -.25, 0, .5, .5, .2, '#2b3340'); for (const s of [-.15, .15]) g.bx(s, .25, 0, .1, .16, .16, '#2b3340'); for (let i = 0; i < 3; i++) g.box(-.15 + i * .15, -.08, .12, .11, .14, .06, '#3a4454'); } else { g.base = new T3.Matrix4().makeScale(2.1, 2.1, 2.1); GUNM[k](g); g.base = null; } return g.mesh(); },
  drop(x, z, k, n) { const G = this.boxMesh(k), y = groundY(x, z, Game.P.y); if (GUN[k]) G.rotation.z = .3; G.position.set(x, y + .6, z); W.city.add(G); this.items.push({ x, z, y, k, G, t: 0, n }); while (this.items.length > 24) this.gone(this.items.shift()); },
  gone(q) { disposeTree(q.G); }, take(q) { if (q.k === 'cash' || q.k === 'cash2') { const hat = q.k === 'cash2'; Game.earn(Math.floor(rnd(5, 12)) * (hat ? TopHat.TIMES : 1), hat ? 'Top hat money' : 'Tow Crew tips', !hat); Snd.play('coin'); return; } Snd.play('stamp'); const t = this.give(q.k), I = ITEMS[q.k]; UI.toast(q.k === 'ammo' ? 'Ammo' : I[0], t, q.k === 'ammo' ? 1.8 : 5); if (q.n !== undefined) { Game.save.cases.push(q.n); CASES[q.n].on = 0; } Game.store(); },
  /* ---- lots ---- */
  init() {
    for (const l of LOTS) { const q = siteOnRoad(l.ll[0], l.ll[1], 13, 10); if (!q) { l.dead = 1; continue; } Object.assign(l, { x: q.x, z: q.z, ry: q.ry }); const c = L2W(l, 0, -5); l.c = c; KEEP.push({ x: c.x, z: c.z, w: 7, d: 5.4, c: Math.cos(l.ry), s: Math.sin(l.ry) }); const f = L2W(l, 0, 2); CARKEEP.push({ x: f.x, z: f.z, r: 5 }); }
    for (const c of CASES) { const p = spot(c.ll[0], c.ll[1]); c.x = p.x; c.z = p.z; } _keepH = null;
  },
  live(l) { const t = Game.save.stash[l.id]; return !l.dead && (t === undefined || !l.boss && Game.save.stats.time - t > 900); },
  truck(g, x, z, ry) { g.base = new T3.Matrix4().makeRotationY(ry).setPosition(x, 0, z); const c = '#d8a01e', k = '#1c1d20'; g.bx(0, .45, -1.7, 1.9, 1.5, 1.7, c); g.bx(0, 1.15, -2.2, 1.7, .62, .9, '#20262c'); g.bx(0, .45, -2.9, 1.9, .8, 1, c); g.bx(0, .55, 1, 1.8, .3, 3.8, '#33383f'); g.rod(V3(0, .9, .2), V3(0, 2.4, 2.9), .11, c); g.rod(V3(-.5, .9, .2), V3(0, 1.7, 1.7), .07, k); g.rod(V3(.5, .9, .2), V3(0, 1.7, 1.7), .07, k); g.rod(V3(0, 2.4, 2.9), V3(0, .9, 3.1), .02, '#aaa'); g.add('torus', 0, .8, 3.1, .12, .12, .6, '#aaa'); for (const s of [-1, 1]) { for (const w of [-2.3, .9, 2]) g.add('cyl', s * .85, .42, w, .42, .3, .42, '#111', { rz: Math.PI / 2 }); g.box(s * .62, .8, -3.42, .36, .2, .05, '#fff2c8', { glow: -4 }); } for (const s of [-.45, .45]) g.box(s, 2.05, -1.6, .4, .18, .22, '#ff9a1e', { glow: 3 }); g.base = null; },
  /* the lot itself: truck, fence, fire barrel, sign and crate (l.lid opens) */
  yard(l) {
    const G = new T3.Group(), g = new GB(); this.truck(g, -3.4, -5.6, .35); g.box(0, .03, -5, 13, .04, 10, '#3a3a3d'); for (let i = 0; i < 14; i++) { const x = -6.2 + i * .955; g.bx(x, 0, -9.7, .06, 2.3, .06, '#8a8f94'); } for (const y of [.3, 1.2, 2.2]) g.box(0, y, -9.7, 12.6, .05, .04, '#8a8f94'); for (let i = 0; i < 30; i++) g.box(-6.1 + i * .42, 1.2, -9.7, .015, 2, .015, '#7a7f84', { rz: i % 2 ? .5 : -.5 }); for (const [x, z, h] of [[3.6, -7.6, .9], [4.7, -7.4, .9], [4.1, -7.5, 1.8]]) { g.bx(x, h - .9, z, .95, .88, .95, '#8a6a42'); g.box(x, h - .45, z + .48, .97, .1, .02, '#5a4328'); } g.cyl(1.2, 0, -7.4, .36, .95, '#7a3a24'); g.cone(1.2, .9, -7.4, .28, .7, '#ff8a2a', { glow: 4 }); g.cone(1.3, .9, -7.35, .16, .9, '#ffd23f', { glow: 4 }); for (let i = 0; i < 4; i++) g.cone(-5.5 + i * 3.6, 0, -.5, .2, .7, '#ff6a14'); const m = g.mesh(); G.add(m); const s = panel(signTex(l.boss ? 'RITA’S IMPOUND · CASH ONLY' : 'TOW CREW · YOU PARK IT WE BARK IT', { bg: '#d8a01e', ink: '#14161a', center: true, w: 512, h: 96 }), 5.4, 1, .5, { double: true }); s.position.set(1.6, 2.7, -9.6); G.add(s); { const c = new GB(); c.bx(0, 0, 0, 1.3, .5, .7, '#3f4a30'); c.box(0, .3, .36, .9, .1, .02, '#ffd23f', { glow: 1.4 }); l.lid = new T3.Group(); const q = c.mesh(); q.position.set(2.6, .05, -5); G.add(q); const u = new GB(); u.box(0, .06, .35, 1.32, .12, .72, '#4c5a3a'); const um = u.mesh(); l.lid.add(um); l.lid.position.set(2.6, .55, -5.35); G.add(l.lid); } { const b = new GB(); b.bx(0, -4, -5, 13, 4.02, 10, '#4a4844'); G.add(b.mesh()); }
    return G;
  },
  stream(P) {
    for (const l of LOTS) {
      if (l.dead) continue; const d = Math.hypot(l.c.x - P.x, l.c.z - P.z), on = d < 150, lv = this.live(l);
      if (on && !l.G) { const G = l.G = this.yard(l), f = L2W(l, 0, 1); l.y = terr(f.x, f.z); G.position.set(l.x, l.y, l.z); G.rotation.y = l.ry; W.city.add(G); const A = (x, z, w, h) => { const p = L2W(l, x, z); return addCol(p.x, p.z, w, h, l.ry, 'prop2'); }; l.o = [A(-3.9, -6.6, 1.5, 2.7), A(4.1, -7.5, 1.1, .6), A(1.2, -7.4, .36, .36), A(2.6, -5, .65, .36), A(0, -9.75, 6.3, .1)]; }
      else if (!on && l.G) { disposeTree(l.G); l.G = null; l.o.forEach(rmCol); }
      if (l.G) l.lid.rotation.x = lv ? 0 : -1.9; if (lv && d < 15 && !Combat.on && Game.mode === 'street' && !UI.open && !UI.fading && !Mates.a.some(m => m.id === 'lyle')) this.raid(l);
    }
    for (const c of CASES) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < 80 && !c.on && !Game.save.cases.includes(c.i)) { c.on = 1; this.drop(c.x, c.z, c.prize, c.i); } } for (const q of [...this.items]) if (Math.hypot(q.x - P.x, q.z - P.z) > 110) { if (q.n !== undefined) CASES[q.n].on = 0; this.gone(q); this.items.splice(this.items.indexOf(q), 1); }
  },
  raid(l) { if (Game.veh) Drive.off(1); const S = Game.save, n = Game.count(), list = l.crew.filter(k => k !== 'rita').slice(); if (S.stash[l.id] !== undefined || n > 9) list.push(pick(['crewp', 'crews', 'crewb'])); if (n > 18) list.push('crewr'); const at = () => { for (let k = 0; k < 24; k++) { const p = L2W(l, rnd(-5.5, 5.5), rnd(-8.6, 1)); if (!solidAt(p.x, p.z, .5) && Math.hypot(p.x - Game.P.x, p.z - Game.P.z) > 4) return V3(p.x, groundY(p.x, p.z), p.z); } const p = L2W(l, 5, -2); return V3(p.x, groundY(p.x, p.z), p.z); };
    Game.streetFight(list, { max: 3, R: 21, at, boss: l.boss ? 'rita' : undefined, onWin: () => { const first = S.stash[l.id] === undefined; S.stash[l.id] = S.stats.time; const p = L2W(l, 2.6, -3.9), k = first ? l.prize : 'ammo'; this.drop(p.x, p.z, k); Game.earn(l.boss ? 80 : 14, l.n + ' lot shut down', true); const c = LOTS.filter(q => S.stash[q.id] !== undefined).length; Snd.play('crowd'); if (l.boss && !S.items.busted) { S.items.busted = 1; UI.toast('THE TOW CREW IS DONE', 'Rita’s retiring to Wildwood. All your guns hit 25% harder. Her Buzzer’s by the crate.', 6); } else UI.toast('Lot shut down', `${c} of ${LOTS.length} Tow Crew lots. ${first && k !== 'ammo' ? 'Grab what’s in the crate!' : 'There’s ammo in the crate.'}`, 4.5); Game.store(); } }); UI.toast(l.boss ? 'IMPOUND RITA' : 'TOW CREW LOT: ' + l.n.toUpperCase(), this.mine().length ? 'Red line means they’re aiming. Get behind a car or a wall.' : 'They’re armed. Dodge with X, use cars for cover, and swing when they reload.', 4.6); Snd.play('alarm'); },
  update(dt, P) {
    const equipped = Game.arms()[Game.wpn];
    if (equipped !== 'rocket') this.ignition = 0;
    if (equipped !== this.equipped) {
      if (this.rw !== equipped) {
        this.rl = 0;
        this.reloadSound?.stop();
        this.reloadSound = null;
      }
      Snd.akReady?.stop();
      if (equipped === 'ak47' && this.rl <= 0 && Game.cd <= 0) Snd.akReady = Snd.sample('ak-ready', 4);
      this.equipped = equipped;
    }
    for (const t of this.tr) { t.t -= dt; if (t.t <= 0) t.m.removeFromParent(); } this.tr = this.tr.filter(t => t.t > 0);
    if (Combat.on) for (const e of Combat.list) { if (e.dead) continue; if (e.las) { if (e.st === 'wind' && e.act === 'gun') { e.las.scale.z = Math.max(.1, Math.hypot(P.x - e.m.position.x, P.z - e.m.position.z) / (e.D.scale || 1) - .9); e.las.visible = Math.sin(U.time.value * 50) > -.4; } else { e.las.removeFromParent(); e.las = null; } } if (e.bq && e.bq.length) { if (e.stun > 0 || e.frz > 0) { e.bq = []; continue; } for (const q of e.bq) { q.t -= dt; if (q.t <= 0) this.foeShot(e, P, q); } e.bq = e.bq.filter(q => q.t > 0); } }
    if (Game.mode === 'street') for (const q of [...this.items]) { q.t += dt; q.G.rotation.y += dt * 1.8; q.G.position.y = q.y + .6 + Math.sin(q.t * 3) * .07; if (Math.hypot(q.x - P.x, q.z - P.z) < 1.5 && !UI.open) { this.gone(q); this.items.splice(this.items.indexOf(q), 1); this.take(q); } }
    this.fl -= dt; this.kk = Math.max(0, this.kk - dt * 7); if (this.flash) this.flash.visible = this.fl > 0; if (!GUN[Game.arms()[Game.wpn]] || !Game.hand.visible) { Game.ads = 0; if (this.sc) { this.sc = false; $('scope').style.display = 'none'; $('cross').style.visibility = ''; } }
  },
  /* where the gun sits on screen: hip, sights, recoil, reload dip */
  hold(H, w, dt) { const G = GUN[w], a = this.ax = damp(this.ax || 0, Game.ads ? 1 : 0, 16, dt), r = this.rl > 0 && this.rw === w ? Math.sin(clamp(this.rl / G.rl) * Math.PI) : 0, b = Game.P.bob, y = { sar: -.125, mp5: -.12, lr300: -.14, longbow: -.04, flamer: -.15, eoka: -.09, custom: -.12, thompson: -.12, nailer: -.12, twin: -.1, bow: -.115, pistol: -.06, revolver: -.095, shotgun: -.07, smg: -.082, rifle: -.1, flare: -.062, ak47: -.125, m4: -.125, hmlmg: -.12, barrett: -.15, rocket: -.15 }[w]; H.position.set(lerp(.23, w === 'longbow' ? .055 : 0, a) + Math.sin(b * .5) * .006 * (1 - a), lerp(-.21, y, a) + Math.sin(b) * .007 * (1 - a) - r * .16, lerp(-.42, { ak47: -.14, hmlmg: -.22 }[w] ?? -.36, a) /* these two stocks would fill the view */ + this.kk * (.05 + G.kick)); H.rotation.set(this.kk * G.kick * 4 - r * .7, lerp(.05, 0, a), r * .5); const sc = (w === 'rifle' || G.scope) && a > .85 && Game.ads; if (sc !== this.sc) { this.sc = sc; $('scope').style.display = sc ? 'block' : 'none'; $('cross').style.visibility = sc ? 'hidden' : ''; } if (sc) H.position.y -= 1; if (this.flash) this.flash.position.set(0, .045, MUZZLE[w]); if (this.flash && this.flash.parent !== Game.hands[w]) Game.hands[w].add(this.flash); }
};
/* hands holding each gun */
{ const bh = Game.buildHand; Game.buildHand = function () { bh.call(this); const sl = '#2f5fa8', sk = '#d9a07a'; for (const k of GUNS) { const g = new GB(), G = new T3.Group(); if (k === 'longbow') {
    g.rod(V3(.2, -.23, .32), V3(.016, .006, .276), .04, sl);
    g.sph(0, -.025, .01, .043, sk);
  } else {
    g.rod(V3(.1, -.34, .3), V3(.01, -.075, .055), .045, sl);
    g.sph(.004, -.06, .035, .046, sk);
  } if (k === 'longbow') {
    g.rod(V3(-.24, -.34, .22), V3(0, -.025, .01), .044, sl);
    g.sph(.016, .006, .276, .035, sk);
  } else if (GUN[k].two) { const z = { sar: -.25, mp5: -.22, lr300: -.25, flamer: -.2, custom: -.2, thompson: -.24, twin: -.19, bow: -.25, shotgun: -.34, smg: -.2, rifle: -.3, ak47: -.23, m4: -.24, hmlmg: -.27, barrett: -.26, rocket: -.2 }[k]; g.rod(V3(-.26, -.36, .16), V3(-.02, -.03, z + .03), .042, sl); g.sph(-.004, -.012, z, .044, sk); } else { g.rod(V3(-.2, -.36, .28), V3(-.025, -.085, .05), .042, sl); g.sph(-.02, -.075, .03, .042, sk); } if (GunSkin.has(k)) G.add(GunSkin.mesh(k)); else GUNM[k](g); G.add(g.mesh(MAT.vc, false)); G.visible = false; this.hand.add(G); this.hands[k] = G; } Arms.flash = new T3.Mesh(flashGeo, MAT.vc); Arms.flash.visible = false; }; }
{ const a = Game.arms; Game.arms = function () { return [...a.call(this), ...Arms.mine()]; }; }
QUEST.bryce = function (s) {
  const S = Game.save, L = [[40.0168, -75.3040, 'Haverford', ['crewb', 'crewp', 'crewb']], [40.0090, -75.2920, 'Ardmore', ['crewp', 'crews', 'crewb', 'crewp']], [40.0240, -75.3260, 'Bryn Mawr', ['crewp', 'crewr', 'crews', 'crewb']]], done = () => S.bryce.length;
  const marks = () => { Marks.clear('bryce'); L.forEach((q, i) => { if (S.bryce.includes(i)) return; const p = spot(q[0], q[1], /Lancaster/); Marks.add(p.x, p.z, { tag: 'bryce', color: '#ff5a3a', r: 9, fn: () => { if (Game.veh) Drive.off(1); Game.streetFight(q[3], { max: 3, R: 20, onWin: () => { S.bryce.push(i); Snd.play('crowd'); Game.earn(12, q[2] + ' corner cleared', true); UI.toast(q[2] + ' is clear', done() < 3 ? `${3 - done()} corner${done() === 2 ? '' : 's'} left on Lancaster Avenue.` : 'That’s all of them. Go see Bryce.', 4); Game.reguide(); Game.store(); }, onLose: () => setTimeout(marks, 1500) }); UI.toast('TOW CREW, ' + q[2].toUpperCase(), 'Red line means they’re aiming. Find cover.', 3.4); Snd.play('alarm'); } }); }); Game.reguide(); }; Q.bryceMarks = marks;
  if (s === 0) Talk.run('bryce', ['You’re not from the Main Line. That’s fine. Neither are the guys hooking cars off Lancaster Avenue at two in the afternoon.', 'Tow Crew. They’ve got three corners: Haverford, Ardmore, and right here in Bryn Mawr. And they’re carrying. So take this.', 'Broad Street 9. Twelve in the mag, R to reload, right click to aim. Clear my three corners and I’ll give you something with a scope.'], null, [['Let’s clean it up', () => { Pals.stage('bryce', 1); if (!S.items.pistol) UI.toast(GUN.pistol.n, Arms.give('pistol'), 5); else Arms.give('ammo'); marks(); }], ['That’s a lot, man', null]]);
  else if (done() < 3) { marks(); Arms.give('ammo'); Talk.run('bryce', [`${3 - done()} to go. Red beams, up and down Lancaster.`, 'Here, top up. Don’t stand in the open. Cars are cover. That’s the one good thing about cars.']); }
  else Talk.run('bryce', ['I drove the whole avenue. Twice. Nobody hooked, nobody booted. An old lady waved at me.', 'Main Line Carbine. It was my granddad’s. It’s got a scope and it doesn’t care how far away they are.', 'They answer to somebody named Rita. Big impound lot off the Boulevard. If you go… bring ammo.'], () => { Arms.give('rifle'); Game.earn(50, 'Bryce', true); Pals.finish('bryce', 'Bryce gave you the carbine', '<b>New gun: Main Line Carbine</b> Hold to fire, right click for the scope, R to reload.'); });
};
