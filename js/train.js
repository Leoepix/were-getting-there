/* train.js — people, the walkable lead car, consists, island platforms */
'use strict';
/* ---------------- people ---------------- */
const SKIN = ['#f1c9a5', '#d9a07a', '#b97a56', '#8d5a3c', '#6a4029', '#4d2e1f', '#e8b890'], HAIR = ['#1b1512', '#3a2417', '#6b4423', '#a9793f', '#8b8b8b', '#d8d3c8', '#7a2b1c'], SHIRT = ['#004c54', '#e81828', '#f74902', '#1d4f91', '#2b2d33', '#8a3b9c', '#f2c14e', '#4a7c59', '#d9d4c7', '#c2587a', '#374a67', '#6b705c'], PANT = ['#22262e', '#3b4a63', '#4b3f35', '#57606b', '#2d3b2f', '#7b6a55'];
/* person: feet at y=0, faces +z. pose: stand|sit|wave|cheer */
function person(o = {}) { if (KIT.m.body_m) return kitPerson(o);
  const R = new RNG(o.seed || Math.floor(Math.random() * 1e6)), g = new GB(), sk = o.skin || R.pick(SKIN), sh = o.shirt || R.pick(SHIRT), pa = o.pants || R.pick(PANT), ha = o.hair || R.pick(HAIR), sit = o.pose === 'sit', h = o.h || R.r(.93, 1.06), hip = sit ? .5 : .86, shoe = R.pick(['#e8e6e0', '#1c1c1c', '#8d1f22']), fat = R.r(.9, 1.15);
  if (sit) for (const s of [-.11, .11]) { g.box(s, hip + .02, .22, .17, .16, .5, pa); g.box(s, .27, .44, .14, .5, .15, pa); g.box(s, .05, .5, .14, .1, .28, shoe); }
  else for (const s of [-.11, .11]) { g.box(s, .47, 0, .165, .82, .19, pa); g.box(s, .05, .05, .15, .1, .3, shoe); }
  g.add('cyl', 0, hip + .31, 0, .235 * fat, .6, .15 * fat, sh); g.add('sph', 0, hip + .58, 0, .235 * fat, .1, .15 * fat, sh);
  if (o.jersey) { g.box(0, hip + .36, .155 * fat, .2, .22, .02, '#ffffff'); }
  const arm = (s, up) => { if (up) { g.rod(V3(s * .26, hip + .54, 0), V3(s * .4, hip + .8, .1), .06, sh); g.rod(V3(s * .4, hip + .8, .1), V3(s * .36, hip + 1.08, .1), .048, sk); g.sph(s * .36, hip + 1.12, .1, .06, sk); } else if (sit) { g.rod(V3(s * .27, hip + .54, 0), V3(s * .29, hip + .28, .1), .06, sh); g.rod(V3(s * .29, hip + .28, .1), V3(s * .14, hip + .16, .32), .048, sk); g.sph(s * .13, hip + .16, .34, .055, sk); } else { g.rod(V3(s * .27, hip + .54, 0), V3(s * .33, hip + .26, .02), .06, sh); g.rod(V3(s * .33, hip + .26, .02), V3(s * .32, hip, .08), .048, sk); g.sph(s * .32, hip - .02, .09, .055, sk); } };
  arm(-1, o.pose === 'cheer'); arm(1, o.pose === 'cheer' || o.pose === 'wave'); const hy = hip + .84; g.cyl(0, hip + .6, 0, .065, .12, sk); g.add('sph', 0, hy, 0, .145, .175, .155, sk); for (const s of [-.055, .055]) g.sph(s, hy + .02, .142, .021, '#1a1512'); g.box(0, hy - .02, .16, .03, .05, .03, sk); g.box(0, hy - .085, .14, .07, .014, .02, '#7a3a34');
  const hat = o.hat === undefined ? R.pick(['', '', '', 'beanie', 'cap', 'hood', 'fro', 'long']) : o.hat; if (hat !== 'none') {
    if (hat === 'beanie') { g.dome(0, hy + .035, 0, .165, o.hatc || R.pick(SHIRT)); g.cyl(0, hy + .02, 0, .17, .05, '#e8e6e0'); g.sph(0, hy + .21, 0, .045, '#fff'); } else if (hat === 'cap') { const c = o.hatc || R.pick(['#e81828', '#004c54', '#1d4f91', '#f74902']); g.dome(0, hy + .045, 0, .162, c); g.box(0, hy + .055, .19, .2, .02, .15, c); } else if (hat === 'fro') { g.sph(0, hy + .08, -.03, .22, ha); g.add('sph', 0, hy, .02, .146, .176, .156, sk); }
    else if (hat === 'long') { g.dome(0, hy + .02, -.012, .168, ha); g.box(0, hy - .1, -.1, .3, .34, .1, ha); } else if (hat === 'hood') { g.add('sph', 0, hy + .015, -.045, .185, .205, .17, sh); } else if (hat === 'conductor') { g.cyl(0, hy + .08, 0, .17, .1, '#1b2a44'); g.cyl(0, hy + .17, 0, .19, .03, '#1b2a44'); g.box(0, hy + .09, .19, .2, .02, .12, '#101820'); g.box(0, hy + .14, .17, .07, .05, .02, '#ffd34d'); } else if (hat === 'ben') { g.dome(0, hy + .03, -.02, .16, '#cfcabd'); for (const s of [-1, 1]) g.box(s * .14, hy - .08, -.02, .07, .26, .14, '#cfcabd'); for (const s of [-.055, .055]) g.add('torusT', s, hy + .02, .155, .04, .04, .04, '#d4af37'); } else { g.dome(0, hy + .025, -.01, .163, ha); g.box(0, hy + .02, -.12, .26, .14, .07, ha); }
  } if (R.chance(.3) && !o.plain) g.bx(0, hip + .12, -.24, .3, .42, .16, R.pick(SHIRT));
  const m = g.mesh(); m.scale.setScalar(h); m.userData.bob = R.r(0, 6); return m;
}
/* ---------------- the car ---------------- */
const CAR = { W: 2.9, H: 2.35, dw: 1.35 };
const Train = { grp: null, line: null, s: 0, v: 0, dir: 1, doors: 0, state: 'off', next: null, cars: [], riders: [] };
/* interior+shell. local: x right, y up from floor, -z forward. Island platforms → platform on the LEFT (-x). */
function buildCarMesh(l, lead) {
  const D = dim(l), CL = D.L, dl = D.doors, road = l.street && l.kind !== 'tram', rr = l.kind === 'rail', air = l.kind === 'sky' || l.kind === 'bullet', art = D.art, sh = f => { if (!art) f(); }; const g = new GB(), c = l.car, hw = CAR.W / 2, hl = CL / 2, trol = l.id === 'G', y0 = .78, y1 = 2.02, H = CAR.H; const parts = { doors: [] }, root = new T3.Group();
  g.box(0, -.04, 0, CAR.W, .08, CL, c.floor); g.box(0, .003, 0, 1.0, .006, CL - .8, new T3.Color(c.floor).multiplyScalar(1.35)); g.box(0, H + .03, art === 'L' && lead ? .2 : 0, CAR.W, .06, art === 'L' && lead ? CL - .4 : CL, '#f1efe9'); sh(() => { g.box(0, H + .22, 0, CAR.W - .3, .34, CL - (air ? 0 : .3), c.shell); if (air) { g.box(0, H + .4, 0, 1.7, .08, CL, c.stripe); return; } g.box(0, H + .42, 1.5, 1.7, .22, 5, '#9aa0a5'); });
  // wall segments between doors
  const inz = art === 'L' && lead ? .4 : 0, segs = []; let z = -hl + inz; for (const d of dl) { segs.push([z, d - CAR.dw / 2]); z = d + CAR.dw / 2; } segs.push([z, hl]);
  for (const sd of [-1, 1]) { const x = sd * hw;
    for (const [a, b] of segs) { const L = b - a, m = (a + b) / 2; g.box(x - sd * .02, y0 / 2, m, .05, y0, L, c.wall); sh(() => { g.box(x + sd * .025, y0 / 2 - .3, m, .05, y0 + .6, L, c.shell); g.box(x + sd * .055, y0 - .2, m, .02, .16, L, c.stripe); }); g.box(x - sd * .02, (y1 + H) / 2, m, .05, H - y1, L, c.wall); sh(() => g.box(x + sd * .025, (y1 + H) / 2 + .06, m, .05, H - y1 + .12, L, c.shell)); const n = Math.max(1, Math.round(L / 1.9)); for (let i = 0; i <= n; i++) { const e = i === 0 || i === n ? .07 : .045; g.box(x, (y0 + y1) / 2, a + (i / n) * L + (i === 0 ? e : i === n ? -e : 0), .1, y1 - y0, e * 2, c.trim); } g.box(x - sd * .035, y0 + .01, m, .1, .04, L, c.trim);
      // bench + ad cards
      if (rr) { const s0 = lead && a < -hl + .5 ? a + 2.4 : a + .5; for (let q = s0; q < b - .5; q += 1.02) { g.box(x - sd * .5, .42, q, .92, .1, .46, c.seat); g.box(x - sd * .5, .76, q + .22, .92, .66, .09, c.seat); g.box(x - sd * .5, .18, q, .8, .34, .3, '#3a3f48'); } } else if (L > 1.6) { const s0 = lead && a < -hl + .5 ? a + 2.1 - inz : a + .12, sl = b - .12 - s0; if (sl > .6) { const sm = s0 + sl / 2; g.box(x - sd * .3, .42, sm, .5, .08, sl, c.seat); g.box(x - sd * .07, .66, sm, .07, .44, sl, c.seat); g.box(x - sd * .3, .2, sm, .4, .36, sl - .1, new T3.Color(c.seat).multiplyScalar(.4)); for (let i = 1; i < sl / .52; i++) g.box(x - sd * .3, .47, s0 + i * .52, .5, .015, .015, '#1b1d22'); for (const q of [s0, s0 + sl]) g.bx(x - sd * .52, 0, q, .035, H, .035, '#d9dcde'); } } }
    const open = D.sides.includes(sd < 0 ? 'L' : 'R'); for (const d of dl) { g.box(x, H - .15, d, .1, .34, CAR.dw, c.trim); if (!art) g.box(x - sd * .03, .015, d, .24, .03, CAR.dw, '#f2c500'); else if (open) g.box(x - sd * .08, .015, d, .16, .03, CAR.dw, '#f2c500'); if (open) g.box(x, -.02, d, .1, .08, CAR.dw, c.trim); if (!open) { g.box(x, .55, d, .07, 1.1, CAR.dw, c.trim); g.box(x, 1.98, d, .07, .3, CAR.dw, c.trim); g.box(x, 1.5, d, .07, .9, .06, c.trim); g.box(x, 1.5, d - .62, .07, .9, .1, c.trim); g.box(x, 1.5, d + .62, .07, .9, .1, c.trim); } }
    g.box(sd * .72, H - .16, 0, .035, .035, CL - 1.4, '#d9dcde'); for (let q = -hl + 1.3; q < hl - 1; q += .8) { g.box(sd * .72, H - .28, q, .02, .22, .03, '#3a3c40'); g.box(sd * .72, H - .41, q, .02, .05, .15, '#e9e6df'); }
    g.box(sd * .38, H - .005, 0, .2, .02, CL - 1, '#fff6e2', { glow: 1.9 });
  }
  if (!rr) for (const q of [-2.8, 2.8]) for (const s of [-1, 1]) g.bx(s * .72, 0, q + s * .5, .035, H, .035, '#d9dcde');
  // rear wall with gangway door
  for (const x of [-.95, .95]) g.box(x, H / 2, hl - .04, 1, H, .08, c.wall); g.box(0, 2.18, hl - .04, .95, .36, .08, c.wall); g.box(0, .5, hl - .05, .82, 1, .05, c.trim); g.box(-.34, 1.4, hl - .05, .14, 1, .05, c.trim); g.box(.34, 1.4, hl - .05, .14, 1, .05, c.trim); g.box(0, 1.93, hl - .05, .82, .14, .05, c.trim);
  // front: railfan window (full width low sill)
  const f = -hl + (art === 'L' ? .38 : 0); if (lead) { g.box(0, .42, f + .03, CAR.W, .84, .08, c.wall); sh(() => { g.box(0, .3, f - .03, CAR.W, 1.1, .06, trol ? '#1e6b46' : c.shell); g.box(0, .74, f - .07, CAR.W, .12, .02, c.stripe); }); for (const x of [-1.38, 1.38]) g.box(x, 1.4, f, .14, 1.2, .1, c.trim); g.box(0, 2.16, f, CAR.W, .42, .1, c.wall); g.box(.42, 1.38, f, .05, 1.14, .06, c.trim); sh(() => { if (!air) for (const x of [-1, 1]) g.box(x, .45, f - .1, .3, .16, .05, '#fff4d8', { glow: 7 }); }); // operator console on the right
    const kx = road ? -1 : 1; if (road) { g.add('torusT', -.85, 1.02, f + .78, .26, .26, .5, '#15171a', { rx: 1.1 }); } g.box(.95 * kx, .62, f + .45, .85, .5, .6, '#33383f'); g.box(.95 * kx, .9, f + .42, .8, .06, .5, '#22262b', { rx: -.3 }); for (let i = 0; i < 5; i++) g.box((.68 + i * .13) * kx, .95, f + .4, .05, .03, .05, ['#ff4a3a', '#5cff8a', '#ffd34d', '#5cc8ff', '#fff'][i], { glow: 2.4 }); g.bx(.44 * kx, 0, f + .95, .05, 1.15, 1.2, c.trim); } else { g.box(0, 1.2, f, CAR.W, 2.3, .06, c.wall); }
  // undercarriage
  if (road) { if (art) { g.box(0, -.3, 0, CAR.W - .06, .44, CL - .1, '#2a2c30'); for (const d of dl) g.box(CAR.W / 2 - .02, -.36, d, .06, .04, 1.3, '#f2c500'); } else { g.box(0, -.36, 0, CAR.W, .56, CL, c.shell); g.box(0, H + .42, 1.2, 2, .3, 5.5, '#dfe2e3'); g.box(0, -.2, 0, CAR.W + .03, .14, CL - .1, '#c8202f'); g.box(0, -.36, 0, CAR.W + .03, .14, CL - .1, '#1f4f9e'); } if (l.kind === 'tless') for (const s of [-.3, .3]) g.rod(V3(s * .6, H + .4, 0), V3(s, 5.02 - .1, 5.4), .035, '#1b1b1b'); for (const q of art ? Fleet.wheels : [-hl + 2.6, hl - 3]) for (const x of art ? [-1.22, 1.22] : [-1.2, 1.2]) { g.add('cyl', x, -.36, q, .47, .34, .47, '#161719', { rz: Math.PI / 2 }); g.add('cyl', x * 1.01, -.36, q, .24, .36, .24, '#a9adb0', { rz: Math.PI / 2 }); } } else if (air) { g.box(0, -.28, 0, CAR.W, .46, CL, c.shell); g.box(0, -.56, 0, 1.9, .16, CL - .6, '#2b2d31'); for (const x of [-.72, .72]) g.box(x, -.66, 0, .22, .06, CL - 1.4, l.color, { glow: 2.6 }); if (l.kind === 'bullet') for (const s of [-1, 1]) { g.box(s * 1.9, -.12, hl - 4, 1.1, .07, 2.6, c.stripe, { rz: s * .12 }); g.box(s * 2.44, .06, hl - 3.4, .06, .5, 1.3, c.shell); } } else { if (l.kind === 'tram') { g.rod(V3(0, H + .3, 1), V3(0, 4.86, 4.2), .035, '#1b1b1b'); } if (rr) { g.rod(V3(-.5, H + .3, 1), V3(.3, 3.6, 2), .04, '#8a2b22'); g.rod(V3(.3, 3.6, 2), V3(0, 4.3, .9), .04, '#8a2b22'); g.box(0, 4.33, .9, 1.7, .05, .2, '#333'); } g.box(0, -.55, 0, 2.3, .5, CL - 6.5, '#2b2d31'); for (const q of [-hl + 2.6, hl - 2.6]) for (const w of [-.95, .95]) { for (const x of [-.72, .72]) g.add('cyl', x, -.66, q + w, .36, .12, .36, '#55585d', { rz: Math.PI / 2 }); g.box(0, -.55, q, 1.9, .3, 2.5, '#26282c'); } }
  if (art) { Fleet.roof(g, art, CL); root.add(Fleet.shell(art, lead)); if (road) Fleet.signs(root, l, lead, parts); }
  const body = g.mesh(MAT.vc); root.add(body);
  // sliding doors, platform side
  for (const S of D.sides) for (const d of dl) for (const s of [-1, 1]) { const sx = S === 'L' ? -1 : 1; const q = new GB(), w = CAR.dw / 2; q.box(0, .52, 0, .06, 1.04, w - .02, c.trim); q.box(0, 1.98, 0, .06, .28, w - .02, c.trim); q.box(0, 1.45, -s * (w / 2 - .06), .06, .85, .08, c.trim); q.box(0, 1.45, s * (w / 2 - .06), .06, .85, .08, '#22262b'); const m = q.mesh(); if (art) m.add(Fleet.leaf(art, sx, s)); m.position.set(sx * hw, 0, d + s * w / 2); m.userData = { z0: d + s * w / 2, s, sx }; parts.doors.push(m); root.add(m); }
  if (air && lead) root.add(parts.nose = noseMesh(l, -hl, 0));
  // glass
  const gm = new T3.MeshBasicMaterial({ color: '#cfe4ea', transparent: true, opacity: .045, depthWrite: false }); gm.userData.own = true; for (const sd of [-1, 1]) { const p = new T3.Mesh(new T3.PlaneGeometry(CL, y1 - y0), gm); p.position.set(sd * hw, (y0 + y1) / 2, 0); p.rotation.y = Math.PI / 2; p.material.side = T3.DoubleSide; root.add(p); }
  return { root, parts };
}
const ADS = [['WE’RE GETTING THERE', 'an unofficial fan slogan', '#0a8fd8'], ['WOODER ICE', 'It’s not a phase, it’s a season', '#e0243a'], ['QUIZZO TONITE', 'Ben F. is undefeated', '#2f5d46'], ['JAWN: (n.)', 'everything. literally everything.', '#f26a1b'], ['STUCK IN TRAFFIC?', 'Couldn’t be you. You took the train.', '#8a3b9c'], ['STAND BACK', 'from the closing doors, hon', '#22262e'], ['4,000+ MURALS', 'Look out the window!', '#d94f91'], ['NO GRIDLOCK', 'Report cone-heads to the operator', '#b7791f']];
let adMats = null;
function buildLead(l) {
  const { root, parts } = buildCarMesh(l, true); if (!adMats) adMats = ADS.map(a => { const t = canvasTex(384, 96, (g, w, h) => { g.fillStyle = a[2]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(w - 30, 20, 80, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = `800 46px ${FONT}`; g.fillText(a[0], 16, 50); g.font = `500 24px ${FONT}`; g.fillText(a[1], 16, 80); }); return new T3.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new T3.Color(1, 1, 1), emissiveIntensity: .3 }); });
  const D = dim(l), CL = D.L; let i = hash2(l.id.charCodeAt(0), 1) * 8 | 0; for (const sd of [-1, 1]) for (const z of l.kind === 'metro' ? [-3.9, -1.7, 1.7, 3.9] : [-2.2, -.6, 4.3]) { const m = new T3.Mesh(new T3.PlaneGeometry(1.3, .33), adMats[i++ % 8]); m.position.set(sd * 1.415, 2.13, z); m.rotation.y = -sd * Math.PI / 2; root.add(m); }
  // LED sign
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 40; const t = new T3.CanvasTexture(cv); t.colorSpace = T3.SRGBColorSpace; const lm = new T3.MeshBasicMaterial({ map: t }); lm.color.setScalar(1.7); lm.userData.own = true; for (const [z, r] of [[-CL / 2 + (D.art === 'L' ? .47 : .09), 0], [CL / 2 - .1, Math.PI]]) { const m = new T3.Mesh(new T3.PlaneGeometry(1.7, .15), lm); m.position.set(r ? 0 : -.3, 2.2, z); m.rotation.y = r; root.add(m); } parts.led = { cv, t, txt: '', x: 0 };
  parts.head = new T3.Object3D(); parts.head.target = new T3.Object3D(); parts.head.position.set(0, .6, -CL / 2 - .3); parts.head.target.position.set(0, -.5, -24); root.add(parts.head, parts.head.target);
  return { root, parts };
}
function ledText(p, txt) { p.led.txt = txt; p.led.x = 512; }
function ledTick(p, dt) { const L = p.led; L.acc = (L.acc || 0) + dt; if (L.acc < .05) return; L.x -= L.acc * 130; L.acc = 0; const g = L.cv.getContext('2d'); g.fillStyle = '#0d0906'; g.fillRect(0, 0, 512, 40); g.fillStyle = '#ff9a2e'; g.font = `700 34px ${FONT}`; g.textBaseline = 'middle'; const w = g.measureText(L.txt).width; if (L.x < -w) L.x = 512; g.fillText(L.txt, L.x, 21); L.t.needsUpdate = true; }
/* place a car group on the track; dir = travel direction */
const _a = V3(), _b = V3();
function placeCar(o, l, s, dir) {
  const k = l.street ? 4 : 6, y = s2 => l.y(clamp(s2, -99, l.len + 99)); l.pos(s + dir * k, dir * l.off(s + dir * k), _a); _a.y = y(s + dir * k); l.pos(s - dir * k, dir * l.off(s - dir * k), _b); _b.y = y(s - dir * k); o.position.copy(_a).add(_b).multiplyScalar(.5); o.position.y += dim(l).fl; _a.sub(_b); o.rotation.set(Math.atan2(_a.y, Math.hypot(_a.x, _a.z)), Math.atan2(-_a.x, -_a.z), 0, 'YXZ');
}
const LINESAY = { L: ['Yo, you seen the Love Letter murals? Out past 46th. Got me every time.', 'If the doors don’t close, it’s ’cause somebody’s holdin’ ’em. It’s always somebody.', '95’s a parkin’ lot. Look at ’em. LOOK at ’em.', '11th Street’s closed for renovations. Don’t even think about it.'], B: ['Subway to the game! GO BIRDS!', 'Up at Erie they got a cheesesteak that’ll change your whole personality.', 'They paint them tunnel murals so you know what’s above ya.', 'I once caught a ghost train at Ridge Spur. True story.'], G: ['This trolley’s older than me, hon, and she looks better.', 'Somebody double-parked. SOMEBODY’S ALWAYS DOUBLE-PARKED.', 'Zoo balloon’s up! That’s how you know it’s a good day.', 'Watch the river when we cross — Boathouse Row’s just down there.'], P: ['Sit up front goin’ over the bridge. Trust me on that one.', 'They found a whole dinosaur in Haddonfield. A DINOSAUR.', 'I’m goin’ down the shore. Lindenwold, then the Jersey train.', 'Somethin’ with wings been followin’ this train. Don’t look up.'], M: ['Third-rail interurban, baby. They don’t make ’em like this no more.', 'You ain’t lived till you ate a zep in Norristown.', 'Bridge at the end’s the best part. Way up over the Schuylkill.', 'Leaves on the track. Every. Single. October.'] };
const SAY = ['Whole city’s one big jawn, ya know?', 'You gettin’ them stamps? My cousin tried that. Got as far as Girard.', 'Them cone-head things? Work for somebody. Won’t say who. Hit ’em wit’ a pretzel.', 'Honk if you love — nah. NO honking on the train.', 'I’m not lost. I’m takin’ the scenic route.', 'Pretzels heal ya, but they also fly real good.', 'Water ice freezes ’em solid. Science.', 'Go Birds.', 'It’s “wooder.” Say it right.', 'You take the train, you get to look at stuff. That’s the whole deal.', 'My knee says it’s gonna snow.', 'Used to be a token cost less than a soda. Now what’s a soda cost?', 'Press C, take a picture. It’ll last longer.', 'You hungry? You look hungry. Everybody on this train is hungry.', 'I seen a guy eat a whole rotisserie chicken on this line. Every day.', 'Youse goin’ to the Harbor? Get the crab fries.'];
// Riders wear the outfits of the people on the street, so whoever sits down is whoever got on.
const RIDER_GEO = new Map();
function riderGeo(v,pose,lod) {
  const k=v+pose+lod;
  if(!RIDER_GEO.has(k)){
    const g=posed(fuse(personParts(Peds.w[v],lod),{limb:1,shared:false}),pose);
    g.deleteAttribute('limb');g.userData.shared=true;RIDER_GEO.set(k,g);
  }
  return RIDER_GEO.get(k);
}
function dressRider(r,v,lod=r.lod) {
  if(r.look===v && r.lod===lod)return;
  r.look=v;r.lod=lod;r.m.geometry=riderGeo(v,r.stand?'stand':'sit',lod);r.m.scale.setScalar(Peds.w[v].h);
}
// Close-up bodies only in the bus the player is in or beside.
function riderDetail(T,near) {
  for(const r of T.riders)if(r.look!==undefined)dressRider(r,r.look,near?0:1);
}
function fillRiders(T,n,keep=0,leaving=null) {
  // Remove only riders who leave. Everyone else keeps their seat and outfit.
  const D=dim(T.line), hl=D.L/2, slots=[];
  T.riders=shuffle(T.riders);
  for (const r of T.riders.splice(Math.min(n,keep))) if(leaving)leaving.push(r); else disposeTree(r.m);
  const own=typeof Peds!=='undefined' && Peds.w && KIT.m.body_m;
  for (const sd of [-1,1]) for (let z=-hl+2.6; z<hl-.6; z+=.66) {
    if (D.doors.every(d=>Math.abs(d-z)>1) && !T.riders.some(r=>r.slot===sd && Math.abs(r.m.position.z-z)<.5)) slots.push([sd,z]);
  }
  const seats=shuffle(slots).slice(0,n-T.riders.length);
  // No seat left: hold on to a pole in the aisle.
  if(own && ['bus','tless'].includes(T.line.kind))for(let z=-hl+3.2;z<hl-1.5 && T.riders.length+seats.length<n;z+=.75)
    for(const sd of [-.36,.36])if(T.riders.length+seats.length<n && !T.riders.some(r=>r.slot===sd && Math.abs(r.m.position.z-z)<.5))seats.push([sd,z]);
  for (const [sd,z] of seats) {
    const aisle=Math.abs(sd)<1, stand=aisle||Math.random()<.12;
    if(own){
      const r={slot:sd,line:pick(Math.random()<.55 && LINESAY[T.line.id] || SAY),stand,m:new T3.Mesh(riderGeo(0,'stand',1),MAT.soft)};
      dressRider(r,Math.floor(Math.random()*Peds.v),T.car.parts.led && (T.line.kind!=='bus'&&T.line.kind!=='tless' || T===Game.T || T===Game.veh?.T)?0:1);
      r.m.receiveShadow=true;r.m.userData.bob=Math.random()*6;
      r.m.position.set(aisle?sd:sd*(stand?.82:1.12),0,z);r.m.rotation.y=r.y0=-Math.sign(sd)*Math.PI/2+rnd(-.2,.2);
      T.car.root.add(r.m);T.riders.push(r);
      continue;
    }
    const m=person({pose:stand?'stand':'sit',lod:T.car.parts.led && Math.abs(z)<hl?0:1});
    m.position.set(sd*(stand?.82:1.12),0,z);
    m.rotation.y=-sd*Math.PI/2+rnd(-.2,.2);
    T.car.root.add(m);
    T.riders.push({m,slot:sd,line:pick(Math.random()<.55 && LINESAY[T.line.id] || SAY),y0:m.rotation.y,stand});
  }
}
/* the shaped end of a skytrain or bullet train (modelled in Blender), front or back */
function noseMesh(l, z, back) { const M = new Merge(), c = l.car, P = [[c.stripe], ['#1a2430', .1], [c.shell], ['#2b2d31'], ['#9aa3a8'], ['#fff4d8', back ? 0 : 7], ['#ff3020', back ? 5 : 1], ['#ffd9a0', 2]]; if (back) { P[5] = ['#ff3020', 5]; } M.add('nose_' + l.kind, 0, 0, z, 1, 1, 1, back ? 0 : Math.PI, s => P[s] || P[2]); const m = M.mesh(MAT.shiny); m.userData.nose = 1; return m; }
/* build a consist */
function makeTrain(l, dir, full) {
  const T = { line: l, dir, grp: new T3.Group(), cars: [], riders: [], v: 0, s: 0, doors: 0 }; for (let i = 0; i < l.cars; i++) { const c = i === 0 && full ? buildLead(l) : buildCarMesh(l, i === 0); T.grp.add(c.root); T.cars.push(c); } T.car = T.cars[0]; if (l.kind === 'sky' || l.kind === 'bullet') T.cars[T.cars.length - 1].root.add(noseMesh(l, dim(l).L / 2, 1)); W.group.add(T.grp); if (T.car.parts.dest) T.car.parts.dest(l.ends[dir > 0 ? 1 : 0]); return T;
}
// Use the same rendered rail limits as buildChunk. Account for the entire
// consist rather than just the leading bogie (notably at 69th Street).
function railLeadBounds(l,dir){
  if(!l.tail||!l.rails||l.kind==='bus'||l.kind==='tless')return [-Infinity,Infinity];
  const L=dim(l).L,back=(l.cars-1)*(L+.6)+L/2,front=L/2;
  // At NRG the express duplicates the local. Sub.tail intentionally returns
  // zero for duplicate geometry. The local still supplies the physical track
  // beyond the shared terminal, including room for the trailing express cars.
  const owner=l.id==='B2' && l.dup?.[l.n-1] && l.mate?.[l.n-1]?.[0];
  const south=owner?.id==='B' && l.st[l.st.length-1].twin===owner.st[owner.st.length-1]
    ? owner.tail[1] : l.tail[1];
  return [-l.tail[0]+(dir>0?back:front),l.len+south-(dir>0?front:back)];
}
function railLeadS(l,dir,s){
  const [lo,hi]=railLeadBounds(l,dir);return lo<=hi?clamp(s,lo,hi):s;
}
function placeTrain(T) {
  const s=railLeadS(T.line,T.dir,T.s);
  T.cars.forEach((c,i)=>placeCar(c.root,T.line,s-T.dir*i*(dim(T.line).L+.6),T.dir));
}
// Test an NPC bus's body, not merely the route centre. Height-aware static
// collision allows a bus on a different deck to pass below a building/vehicle.
const busProbe=new T3.Group();
// A bus that has squeezed past something fixed (see Hail.go) still stops for a jam, for parked cars and for whatever the player left standing there.
function busParked(x,z,y){
  for(let i=Math.floor((x-1.3)/CC);i<=Math.floor((x+1.3)/CC);i++)for(let j=Math.floor((z-1.3)/CC);j<=Math.floor((z+1.3)/CC);j++)
    for(const o of COL.get(ckey(i,j))||[])if((o.tag==='jam'||o.tag==='car'||o.tag==='parked'||o.tag==='share'&&SHARES[o.vehicle?.share]?.own)&&y>o.y0&&y<o.y1&&pushBox({x,z},o.tag==='car'||o.tag==='parked'?1.15:1.3,o))return true;
  return false;
}
// What stands in the way of a bus at s: {} for something solid, {bus} or {car} for another vehicle, null if nothing does.
function busBlock(l,s,dir,self){
  // A street trolley can't leave its rails, so only what moves counts for it, not kerbs and poles.
  const rails=l.kind==='tram'&&l.street;
  if(l.kind!=='bus'&&l.kind!=='tless'&&!rails)return null;
  placeCar(busProbe,l,s,dir);
  const p=busProbe.position,a=busProbe.rotation.y,fy=p.y-dim(l).fl,L=dim(l).L/2;
  const sn=Math.sin(a),cs=Math.cos(a);
  const other=(x,z,y,ox,oz,oy,oa,w,len)=>{
    if(Math.abs(y-oy)>2.7)return false;
    const dx=x-ox,dz=z-oz,c=Math.cos(oa),s=Math.sin(oa);
    return Math.abs(dx*c-dz*s)<w+1.25&&Math.abs(dx*s+dz*c)<len+1.25;
  };
  // Separating axes of both vehicles, including the corners on turns.
  for (const h of Hail.a) if (h.T && h.T !== self) for (const car of h.T.cars) {
    const q = car.root.position, angle = car.root.rotation.y;
    if (Math.abs(fy - (q.y - dim(h.l).fl)) > 2.7) continue;
    const dx = q.x-p.x, dz = q.z-p.z, half = dim(h.l).L/2;
    const separated = axis => {
      const reach = (yaw,length) => Math.abs(Math.cos(axis-yaw))*length + Math.abs(Math.sin(axis-yaw))*1.36;
      return Math.abs(dx*Math.sin(axis)+dz*Math.cos(axis)) > reach(a,L)+reach(angle,half)+.35;
    };
    if (![a,a+Math.PI/2,angle,angle+Math.PI/2].some(separated)) return {bus:h.T};
  }
  const N=Math.max(1,Math.ceil((2*L-2)/2));
  // A car at its tail does not hold a bus that is pulling away from it.
  const was=self&&self.car&&self.car.root,wp=was&&was.position,ws=was?Math.sin(was.rotation.y):0,wc=was?Math.cos(was.rotation.y):0;
  const leaving=(c,x,z,t)=>was&&Math.hypot(x-c.x,z-c.z)>Math.hypot(wp.x+ws*t-c.x,wp.z+wc*t-c.z)+1e-3;
  const units=typeof Bump==='undefined'?null:[...Bump.others(p.x,p.z,fy,16).filter(o=>o.kind!=='mine'),...Force.cars().filter(c=>Math.abs(c.x-p.x)<16&&Math.abs(c.z-p.z)<16).map(c=>Bump.cop(c))];
  for(let i=0;i<=N;i++){const t=-L+1+i*(2*L-2)/N;
    const x=p.x+sn*t,z=p.z+cs*t;
    if(busParked(x,z,fy+.5))return {}; // low enough for a hood
    for(const y of [fy+.85,fy+2.25])if(rails||self&&self.sure?busParked(x,z,y):collide({x,z,y},1.3))return {};
    if(typeof Game!=='undefined' && Game.veh && Game.veh.T!==self &&
       other(x,z,fy,Game.P.x,Game.P.z,Game.P.y,Game.veh.h,Game.veh.T?1.42:.96,Game.veh.L))return {player:true};
    for(const c of Cars.a)if(c.r&&c.f>.2&&!Traffic.eases(c)&&other(x,z,fy,c.x,c.z,c.y,c.a,.95,2.35+(c.L6||0))&&!leaving(c,x,z,t))return {car:c};
    // Police, tanks, mission cars and what others drive. One that is being nosed aside no longer counts (bumpers.js).
    if(units)for(const o of units)if(!(self?.nose>0&&(o.kind==='cop'||o.kind==='swat'))&&other(x,z,fy,o.x,o.z,o.y,o.a,o.w,o.L)&&!leaving(o,x,z,t))return {unit:o};
  }
  return null;
}
function busClear(l,s,dir,self){return !busBlock(l,s,dir,self);}
function busAdvance(T,delta){
  // Sweep the same oriented body through turns and long simulation steps.
  const steps=Math.max(1,Math.ceil(Math.abs(delta)/.65));
  for(let i=1;i<=steps;i++){
    T.by=busBlock(T.line,T.s+delta*i/steps,T.dir,T);
    if(T.by){T.v=0;T.byAt=typeof U==='undefined'?0:U.time.value;return false;}
  }
  T.s+=delta;return true;
}
function setDoors(T, o) { T.doors = o; const u = o * o * (3 - 2 * o); T.cars.forEach(c => c.parts.doors.forEach(d => { const e = d.userData.sx === (T.side || -1) ? u : 0; d.position.z = d.userData.z0 + d.userData.s * e * .62; d.position.x = d.userData.sx * (CAR.W / 2 + e * .07); })); }

/* ---------------- stations ---------------- */
const PLAT = { half: 31, w: 3.35, h: .98 };
const Sta = { map: new Map() };
/* how long the platform can be towards each end [falling s, rising s] before the tracks close in on it or a street crosses */
function platEnds(st) {
  if (st.hl) return st.hl; const l = st.line, H = PLAT.half, o = [H, H]; if (l.kind === 'sky' || l.kind === 'bullet' || !l.pos) return st.hl = o; const c = l.pos(st.s), t = l.tan(st.s), a = Math.atan2(-t.x, -t.z), ca = Math.cos(a), sa = Math.sin(a), p = V3();
  for (const i of [0, 1]) for (let d = 9; d <= H; d++) { const s = st.s + (i ? d : -d); let bad = false; for (const e of [1, -1]) { l.pos(s, e * l.off(s), p); if (Math.abs((p.x - c.x) * ca - (p.z - c.z) * sa) < PLAT.w + 1.28 + (l.K ? Math.max(0, Sub.swing(l, s) - .08, Sub.swing(l, s + (i ? 7 : -7)) - .08) : 0)) bad = true; } if (!st.under) Knit.near(-1, c.x + t.x * (s - st.s), c.z + t.z * (s - st.s), 9, (r, q, s2) => { if (!r.gone && r.kd(s2) !== 2 && q < r.w + .6 && Math.abs(r.hs(s2) - l.y(s)) < 3.6) bad = true; }); if (Fix.G && !st.under) Fix.rails(c.x + t.x * (s - st.s), c.z + t.z * (s - st.s), 12, (q, u) => { const m = q[2]; if (m === l || Math.abs(m.y(q[3]) - l.y(s)) > 3 || u < 2.5 && Math.abs(Math.sin(q[4]) * t.x + Math.cos(q[4]) * t.z) > .98) return; if (u < PLAT.w + m.off(q[3]) + 1.4) bad = true; }); if (bad) { o[i] = Math.max(i ? 9 : 17.4, d - 1); break; } }
  return st.hl = o;
}
function buildStation(st) {
  const l = st.line, g = new GB(), grp = new T3.Group(), y = l.y(st.s), under = st.under, air = l.kind === 'sky' || l.kind === 'bullet', rel = l.rel(st.s), c = l.pos(st.s), t = l.tan(st.s), trol = false, ph = trol ? .42 : PLAT.h, HL = PLAT.half, pw = PLAT.w, [HA, HB] = platEnds(st), HS = HA + HB, HM = (HA - HB) / 2, inn = z => z < HA - .4 && z > -HB + .4, col = l.color, [tile] = TILEC[l.id] || ['#e2e4e0'];
  grp.position.set(c.x, y, c.z); grp.rotation.y = Math.atan2(-t.x, -t.z); // local: -z = increasing s, x = right
  g.box(0, ph - .14, HM, pw * 2, .28, HS, under ? '#a39b8d' : '#b5aea1'); g.box(0, ph / 2 - .15, HM, pw * 2 - .7, ph, HS - .4, '#5c574f'); for (const s of [-1, 1]) { g.box(s * (pw - .3), ph + .006, HM, .6, .015, HS, '#f2c500'); g.box(s * (pw - .02), ph - .05, HM, .06, .1, HS, '#e9e4d4'); }
  const top = under ? 4.9 : 3.9; for (let z = -26; z <= 26; z += 6.5) { if (z > 11 && z < 20 || !inn(z)) continue; g.bx(0, ph, z, .3, top - ph, .3, under ? tile : '#4c5a5e'); if (under) { g.bx(0, ph, z, .36, .5, .36, col); g.bx(0, 3.4, z, .36, .24, .36, col, { glow: .3 }); } }
  if (under) for (const s of [-1, 1]) g.box(s * 1.7, 4.78, 0, .22, .08, HL * 2, '#fff3dc', { glow: 3.4 }); else if (air) { airStation(l, g, grp, ph, HL, pw, c, t, st); } else if (!st.closed) { const ra = Math.min(24, HA - .5), rb = Math.min(24, HB - .5), rl = (ra + rb) / 2, rm = (ra - rb) / 2; g.box(0, 3.95, rm, pw * 1.9, .12, rl * 2, '#cdd3d2', { glow: .16 }); g.gable(0, 4, rm, pw * 1.95, .7, rl * 2, new T3.Color(col).multiplyScalar(.55)); for (const s of [-1, 1]) { g.box(s * 1.4, 3.86, rm, .16, .06, rl * 2 - 1, '#fff0d2', { glow: -3.4 }); g.box(s * pw * .95, 3.95, rm, .08, .3, rl * 2, col); } for (const z of [-15.5, 15.5]) if (!trol && inn(z * 1.15)) { g.box(0, 1.9, z, .06, 1.8, 5, '#8fb0b8'); g.box(0, 2.85, z, .12, .1, 5.2, '#4c5a5e'); } }
  if (!air) for (const z of [-3.2, -16, -22.7, 22.7]) { if (!inn(z * 1.05)) continue; g.box(0, ph + .45, z, .5, .08, 2, '#7a5a3c'); g.box(0, ph + .2, z, .4, .4, .1, '#33383b'); } g.cyl(.9, ph, -13.2, .26, .8, '#3f6a52');
  // stairs up/down to street & transfer
  const SZ = 14.6; g.box(0, ph + .02, SZ, 2.7, .03, 3.6, '#22242a'); const hub = null, ex = under || rel < 3 ? 1 : -1, nst = under ? 11 : 7; if (under) for (let i = 0; i < nst; i++) g.bx(0, ph, SZ - 1.6 + i * .34, 2.6, .33 * (i + 1), .34, '#8f8879'); else for (let i = 0; i < nst; i++) g.bx(0, ph - .2 * (i + 1), SZ - 1.5 + i * .46, 2.6, .2, .46, '#8f8879'); for (const s of [-1, 1]) { g.box(s * 1.5, ph + .5, SZ, .1, 1, 3.7, '#4c5a5e'); g.box(s * 1.5, ph + 1.03, SZ, .14, .06, 3.8, col); g.bx(s * 1.55, ph, SZ - 1.9, .14, 2.9, .14, col); } g.box(0, ph + 1, SZ + 1.85, 3, 2, .08, '#4c5a5e'); g.box(0, ph + 2.75, SZ - 1.9, 3.3, .5, .16, '#14161a');
  const add = (tex, w, h, x, yy, z, ry, gl = .5) => { const p = panel(tex, w, h, gl); p.position.set(x, yy, z); p.rotation.y = ry; grp.add(p); };
  const ns = signTex(st.name, { badge: l.id.length > 2 || l.id === 'P' ? '' : l.id, bg: l.id === 'L' ? '#123a6b' : undefined, color: col, badgeInk: l.ink, bar: true }); for (const z of trol ? [-5, 5] : [-19.5, -6.5, 6.5, 19.5].filter(z => inn(z * 1.1))) for (const r of [Math.PI / 2, -Math.PI / 2]) { const p = panel(ns, 3.4, .62, .55); p.position.set(r > 0 ? .19 : -.19, ph + 2.05, z + (r > 0 ? 0 : 0)); p.rotation.y = r; grp.add(p); }
  add(signTex('EXIT TO STREET', { bg: '#ffd23f', ink: '#14161a', center: true }), 3.1, .46, 0, ph + 2.75, SZ - 2, Math.PI, .8);
  if (under) for (const s of [-1, 1]) for (const z of [-22, -8, 8, 22]) add(signTex(st.name.toUpperCase(), { bg: col, ink: l.ink, center: true, w: 512, h: 80 }), 5, .78, s * 7.55, 2.45, z, -s * Math.PI / 2, .4);
  // next-train boards
  const bd = document.createElement('canvas'); bd.width = 512; bd.height = 128; const bt = new T3.CanvasTexture(bd); bt.colorSpace = T3.SRGBColorSpace; const bm = new T3.MeshBasicMaterial({ map: bt, side: T3.FrontSide }); bm.color.setScalar(1.4); bm.userData.own = true; for (const r of [0, Math.PI]) { const p = new T3.Mesh(new T3.PlaneGeometry(2.6, .65), bm); p.position.set(0, ph + 2.62, -1 + (r ? -.06 : .06)); p.rotation.y = r; grp.add(p); } g.box(0, ph + 2.62, -1, 2.7, .75, .1, '#14161a');
  // wall map kiosk
  g.bx(-1.2, ph, -8.6, 1.5, 2.1, .12, '#14161a'); const mp = panel(mapTexture(), 1.36, 1.6, .5, { shared: true }); mp.position.set(-1.2, ph + 1.22, -8.53); grp.add(mp); const mp2 = mp.clone(); mp2.position.z = -8.67; mp2.rotation.y = Math.PI; grp.add(mp2);
  grp.add(g.mesh()); const ppl = [], R = new RNG(st.i * 31 + l.id.charCodeAt(0)); if (!st.closed) for (let i = 0; i < (trol ? 2 : 5); i++) { const m = person({ seed: R.i(1, 99999) }); m.position.set(R.pick([-1, 1]) * R.r(.9, 2.3), ph, R.r(Math.max(-22, 1 - HB), Math.min(18, HA - 1))); m.rotation.y = R.r(0, 6); grp.add(m); ppl.push(m); }

  W.group.add(grp); const o = { st, grp, ph, bd, bt, ppl, lines: ppl.map(() => pick(SAY)) }; Sta.map.set(st, o); return o;
}
function boardText(S, rows) { const g = S.bd.getContext('2d'); g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 512, 128); rows.forEach((r, i) => { g.fillStyle = r[2] || '#ffb347'; g.font = `700 46px ${FONT}`; fitText(g, r[0], Math.min(380, 470 - g.measureText(r[1]).width), 46, 600); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(r[0], 14, 34 + i * 60); g.textAlign = 'right'; g.font = `700 46px ${FONT}`; g.fillText(r[1], 498, 34 + i * 60); }); g.textAlign = 'left'; S.bt.needsUpdate = true; }
/* real-geography network map, reused on kiosks and in the passport */
let _mapTex = null;
function mapTexture() { if (_mapTex) return _mapTex; return _mapTex = canvasTex(680, 800, (g, w, h) => { g.fillStyle = '#f5f3ec'; g.fillRect(0, 0, w, h); drawNet(g, w, h, { x: -130, z: -980, k: w / 9700 }); g.fillStyle = '#14161a'; g.fillRect(0, 0, w, 56); g.fillStyle = '#fff'; g.font = `800 34px ${FONT}`; g.textBaseline = 'middle'; g.fillText('RAIL TRANSIT · PHILADELPHIA & SOUTH JERSEY', 16, 29); }); }
function drawNet(g, w, h, v) { const X = x => (x - v.x) * v.k + w / 2, Z = z => (z - v.z) * v.k + h / 2, poly = (p, f) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(X(p[i]), Z(p[i + 1])); g.fill(); }; PHL.parks.forEach(p => poly(p, v.dark ? '#1d3a2c' : '#d5e5c3')); PHL.water.forEach(p => poly(p, v.dark ? '#173a5c' : '#a9d3ea')); if (v.k > .24) { g.strokeStyle = v.dark ? '#33445a' : '#c9c4b6'; g.lineWidth = 2; for (const r of ROADS) { g.beginPath(); for (const p of r.p) g.lineTo(X(p[0]), Z(p[1])); g.stroke(); } } for (const id of [...LIST].reverse()) { const l = LN[id]; if (!l || !v.bus && l.street && l.id !== 'G') continue; g.strokeStyle = l.color; g.globalAlpha = l.kind === 'bus' ? .8 : 1; g.lineWidth = l.kind === 'bus' || l.kind === 'tless' ? 2.5 : l.kind === 'metro' ? Math.max(4, v.k * 46) : Math.max(3, v.k * 30); g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let s = 0; s <= l.len; s += 14) { const p = l.pos(s); g.lineTo(X(p.x), Z(p.z)); } g.stroke(); } g.globalAlpha = 1; return { X, Z }; } /* order: buses under trolleys under rail */
