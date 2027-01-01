/* studio-city.js: Heavy Rotation, the recording studio just off Girard Avenue on the 1:1 map, close to the first game's spot.
   It is one of the shops of stores.js (kind S, through the real door of a made-up record shop on North Broad Street). This file has the room: a lounge,
   the mixing desk, and a live room behind glass. The beat maker itself is soundstage.js, the same one as the phone's Studio app.
   In here a beat keeps playing on the big speakers after you step away from the desk, until you stop it or leave. See docs/studio.md. */
'use strict';
const StudioCity = (() => {
  const NAME = 'Heavy Rotation', DOOR = [361.3, -2056.9], PINK = '#ff749a', TEAL = '#53f5d1', E90 = Math.PI / 2, P = Game.P;
  const SAY = ['Kick’s too loud. Kidding. There’s no such thing.', 'Leave some space in it. Then leave some more.', 'Somebody ate a hoagie over the faders again.', 'Everything that ever came out of this town had that snare.', 'You cook, I’ll keep the levels.'];
  let room = null, parts = null, level = [0, 0, 0, 0, 0, 0];
  const mine = U => !U.S.named && Math.hypot(U.x - DOOR[0], U.z - DOOR[1]) < 2.5;
  const inside = () => !!room && Stores.inside === room;

  /* ---------------- the room, in place of StoreKinds.fill's shelves ---------------- */
  function* build(U, put) {
    const { L, R, F, D, G } = U, s = put.s, g = new GB(), mid = (L + R) / 2, half = U.v.half;
    const split = D - Math.min(3.4, D * .34), dv = split - 1.5, dw = Math.min(1.5, (R - L) / 2 - 1.35), col = (x, v, w, d, h) => U.cols.push([x, v, w, d, h]);
    const box = (x0, x1, y0, y1, v0, v1, c, glow) => s.box(x0, x1, F + y0, F + y1, -v1, -v0, c, glow);
    U.folk = []; U.guns = []; room = U; parts = { bars: [] };

    // the wall with the window, and the door to the live room on the right
    const top = U.C - F, dx = R - 1.35, win = [L + .7, dx - .55, F + .95, F + 2.15], gap = [dx, dx + .95, F, F + 2.1];
    for (const [z, n] of [[-split, 1], [-split - .12, -1]]) s.wall(L, R, F, U.C, z, n, [win, gap], 0x312838);
    box(win[0] - .06, win[1] + .06, .89, .96, split - .05, split + .17, 0x6b4a35); box(win[0] - .06, win[1] + .06, 2.14, 2.2, split - .05, split + .17, 0x6b4a35);
    for (const x of [win[0], win[1]]) box(x - .05, x + .05, .95, 2.15, split - .04, split + .16, 0x6b4a35);
    for (const x of [gap[0], gap[1]]) box(x - .04, x + .04, 0, 2.1, split - .04, split + .16, 0x6b4a35);
    box(gap[0] - .04, gap[1] + .04, 2.08, 2.16, split - .04, split + .16, 0x6b4a35);
    col((L + gap[0]) / 2, split + .06, (gap[0] - L) / 2, .08, top); if (R - gap[1] > .05) col((gap[1] + R) / 2, split + .06, (R - gap[1]) / 2, .08, top);
    const q = new Stores.Shape(); q.quad([win[0], win[2], 0], [win[1], win[2], 0], [win[1], win[3], 0], [win[0], win[3], 0], [0, 0, 1], 0xbfd6de, 0);
    const pane = q.mesh(new T3.MeshStandardMaterial({ color: 0xcfe2ea, transparent: true, opacity: .1, roughness: .06, metalness: .1, side: T3.DoubleSide, depthWrite: false })); pane.userData.own = 1; pane.position.z = -split - .06; pane.renderOrder = 2; G.add(pane);
    yield;

    // foam in the live room, wooden slats and a strip of light along both walls of the control room
    for (let x = L + .2, i = 0; x < R - .1; x += .32, i++) box(x - .12, x + .12, .25, 2.2, D - (i % 2 ? .16 : .1), D, i % 2 ? 0x443958 : 0x211e30);
    for (const [x, n] of [[L, 1], [R, -1]]) {
      for (let v = split + .35, i = 0; v < D - .2; v += .32, i++) { const d = i % 2 ? .12 : .07; box(Math.min(x, x + n * d), Math.max(x, x + n * d), .25, 2.2, v - .12, v + .12, i % 2 ? 0x443958 : 0x211e30); }
      for (let v = 2.9; v < split - .15; v += .2) box(Math.min(x, x + n * .05), Math.max(x, x + n * .05), .1, 2.3, v - .06, v + .06, 0x7a4f35);
      box(Math.min(x, x + n * .07), Math.max(x, x + n * .07), 2.36, 2.42, .3, split - .05, n > 0 ? PINK : TEAL, 1.5);
    }
    yield;

    // the desk: faders, knobs and the meter bridge, a speaker on a stand at either end
    box(-dw, dw, 0, .8, dv - .1, dv + .45, 0x242531); box(-dw - .05, dw + .05, .8, .86, dv - .45, dv + .5, 0x494153); col(0, dv + .02, dw + .05, .47, 1.1);
    for (const x of [-dw, dw]) box(x - .04, x + .04, 0, .8, dv - .42, dv + .5, 0x6b4a35);
    const n = Math.floor(dw * 2 / .125);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * .125; box(x - .006, x + .006, .86, .866, dv - .38, dv - .1, 0x101015);
      const f = dv - .34 + hash2(i, 4) * .2; box(x - .024, x + .024, .862, .885, f - .018, f + .018, 0xd4c8bd);
      for (let k = 0; k < 3; k++) box(x - .016, x + .016, .86, .885, dv + k * .09 - .016, dv + k * .09 + .016, [0xff749a, 0x53f5d1, 0xf0d070][(i + k) % 3], i % 4 ? .3 : 1.1);
    }
    box(-dw, dw, .86, 1.1, dv + .3, dv + .48, 0x191822);
    for (let i = 0; i < 6; i++) { const b = new GB(); b.box(0, .5, 0, .13, 1, .01, i < 2 ? PINK : TEAL, { glow: 1.6 }); const m = b.mesh(MAT.vc, false); m.position.set((i - 2.5) * .2, F + .89, -dv - .292); G.add(m); parts.bars.push(m); }
    for (const e of [-1, 1]) {
      const x = e * (dw + .42), v = dv + .35; box(x - .03, x + .03, 0, 1, v - .03, v + .03, 0x15151b); box(x - .2, x + .2, 0, .04, v - .2, v + .2, 0x15151b); box(x - .2, x + .2, 1, 1.68, v - .18, v + .18, 0x191822); col(x, v, .22, .22, 1.7);
      for (const [y, r] of [[1.22, .145], [1.52, .075]]) { g.add('cyl24', x, y, -v + .185, r, .02, r, '#3a3d4a', { rx: E90 }); g.add('cyl24', x, y, -v + .198, r * .45, .02, r * .45, '#c9ccd6', { rx: E90 }); }
    }
    yield;

    // behind the glass: two microphones, drums, an amp and guitars
    const live = (split + D) / 2;
    const mic = (x, v) => { g.cyl(x, 0, -v, .17, .03, '#241c29'); g.cyl(x, .03, -v, .014, 1.46, '#b0b4bb'); g.cyl(x, 1.44, -v, .036, .17, '#73707d', { hi: 1 }); g.add('cyl24', x, 1.53, -v + .11, .085, .008, .085, '#15151b', { rx: E90 }); col(x, v, .1, .1, 1.5); };
    mic(mid - .5, live - .55);
    const kx = L + 1.25, kv = live + .15; g.add('cyl24', kx, .3, -kv + .3, .29, .36, .29, '#b02a4a', { rx: E90 }); g.add('cyl24', kx, .3, -kv + .485, .27, .012, .27, '#efe6d6', { rx: E90 });
    for (const [x, v, r, h, y] of [[-.47, -.05, .18, .15, .55], [.5, .2, .21, .36, .3], [-.18, -.15, .14, .19, .68], [.17, -.15, .14, .19, .68]]) { g.cyl(kx + x, y, -kv - v, r, h, '#b02a4a', { hi: 1 }); g.cyl(kx + x, y + h, -kv - v, r * .96, .008, '#efe6d6', { hi: 1 }); g.cyl(kx + x, 0, -kv - v, .014, y, '#b0b4bb'); }
    for (const x of [-.72, .76]) { g.cyl(kx + x, 0, -kv, .012, 1.05, '#b0b4bb'); g.cyl(kx + x, 1.05, -kv, .23, .01, '#d9b04a', { hi: 1 }); }
    g.cyl(kx, 0, -kv - .6, .15, .48, '#191822', { hi: 1 }); col(kx, kv, .75, .5, 1.1);
    put('s_amp', mid + .75, D - .5, 0, { free: 1 }); put('s_guitars', R - .9, D - .42, 0, { free: 1 }); mic(R - 1.9, live + .15);
    yield;

    // the lounge by the door, records on the wall
    const sv = clamp(dv / 2, 1.5, 2.6);
    put('s_mat', L + 1.6, sv, 0, { free: 1, soft: 1, k: 1.4 }); put('s_sofa', L + .62, sv, E90, { free: 1 }); put('s_lowtable', L + 1.75, sv, E90, { free: 1 }); put('s_plant', L + .45, .5, 0, { free: 1 }); put('s_soda', R - .5, 1.5, -E90, { free: 1 });
    put('s_officechair', dw - .15, dv - 1.05, 2.5, { free: 1, soft: 1 });
    for (let i = 0; i < 3; i++) { const z = -sv + (i - 1) * .62; s.box(L + .005, L + .03, F + 1.45, F + 1.95, z - .25, z + .25, 0x15151b); g.add('cyl24', L + .04, 1.7, z, .19, .012, .19, i === 1 ? '#c9ccd6' : '#d9b04a', { rz: E90, glow: .25 }); g.add('cyl24', L + .048, 1.7, z, .06, .012, .06, PINK, { rz: E90 }); }
    const m = g.mesh(MAT.vc, false); m.position.y = F; G.add(m);
    for (const [x, v] of [[mid - 1.6, 1.9], [mid + 1.6, 1.9], [mid - 1.2, dv - .2], [mid + 1.2, dv - .2], [mid, live]]) put('s_light', x, v, 0, { y: top - .01, free: 1, soft: 1 });
    yield;

    // signs: over the record shop's old one and the street door, over the window, and the red lamp while something plays
    const old = U.S.signs.reduce((a, b) => Math.hypot(b.x - U.x, b.z - U.z) < Math.hypot(a.x - U.x, a.z - U.z) ? b : a), [ox] = U.to(old.x, old.z);
    neon(G, 'HEAVY ROTATION', ox, old.y, .34, old.w + .3, .74, PINK, { bg: '#312838', glow: 1 }); neon(G, 'STUDIO', 0, U.top + .5, .3, 1.8, .4, TEAL, { bg: '#312838', glow: 1 });
    neon(G, 'LIVE ROOM', (win[0] + win[1]) / 2, F + 2.42, -split + .05, 1.9, .3, TEAL, { bg: '#312838', glow: .9 });
    const lamp = parts.lamp = new T3.Group(); neon(lamp, 'ON AIR', dx + .47, F + 2.36, -split + .05, .8, .26, '#ff4a3a', { bg: '#2a0f12', glow: 1.4 }); lamp.visible = false; G.add(lamp);
    yield;

    // the engineer beside the desk, a singer at the microphone
    const who = (seed, o, x, v, a) => { const m = kitPerson({ seed, plain: 1, ...o }); m.name = 'In the studio'; m.position.set(x, F, -v); m.rotation.y = a; G.add(m); const f = { m, x, v, a, home: a, y: F }; U.folk.push(f); col(x, v, .2, .2, 1.7); return f; };
    U.clerk = who(U.seed % 9973 + 11, { shirt: '#2b2d33' }, -dw - .38, dv - .55, 2.2); yield;
    who(U.seed % 9973 + 47, { shirt: PINK }, mid - .5, live - .1, 0);
    U.uses.push({ x: 0, v: dv, r: 1.75, f: .2, say: () => Snd.beatSession ? 'Back to the desk' : 'Make a beat', act: desk });
    U.uses.push({ x: U.clerk.x, v: U.clerk.v, r: 1.5, f: .6, last: .3, say: () => U.fear > 0 ? 'The engineer is hiding' : 'Talk to the engineer', act: talk });
    U.uses.push({ x: mid - .5, v: split, r: 1.3, f: .5, last: 1, say: () => Snd.beatSession ? 'Stop the beat' : 'Play your last beat', act: toggle });
  }

  /* ---------------- what you do there ---------------- */
  function desk(U) {
    if (U?.fear > 0) { Snd.play('bad'); UI.toast('Not now', 'Everybody in here is hiding.', 2.4); return; }
    if (PhoneCity.hold()) Soundstage.resume();
  }
  function talk(U) {
    if (U.fear > 0) { Snd.play('bad'); return; } Snd.play('ui');
    UI.say('Engineer', Game.save.beats?.length ? pick(SAY) : 'First time? Six rows, sixteen squares. Tap one, hit Play. It keeps going out here when you close it.'); clearTimeout(U.hush); U.hush = setTimeout(() => UI.say('', ''), 4200);
  }
  function toggle() {
    if (Snd.beatSession) { Soundstage.stop(); return; }
    if (!Soundstage.again()) UI.toast('Nothing to play yet', 'Make a beat at the desk first. Music has to be turned up in Settings.', 3);
  }
  /* from soundstage.js, as each of the 16 steps sounds: which rows hit */
  function step(hits) { hits.forEach((h, i) => { if (h) level[i] = 1; }); }

  function update(dt) {
    if (room && !Stores.live.has(room) && !(room.G && !room.on)) { room = parts = null; }
    if (Snd.beatSession && !PhoneCity.on && !inside()) Soundstage.stop();
    if (!parts || !room?.on) return;
    parts.lamp.visible = !!Snd.beatSession;
    level = level.map((v, i) => { v = Math.max(0, v - dt * 4.5); parts.bars[i].scale.y = .012 + v * .18; return v; });
    if (Snd.beatSession) for (const f of room.folk) f.m.position.y = f.y - level[0] * .03;
  }
  const track = () => { Game.save.track = 'studio'; PhoneCity.close(); Ride.store(); CityMap.ask(); UI.toast(NAME, 'It’s on your map.', 2.6); };
  async function visit() { await Rebuild.go({ n: NAME, x: DOOR[0], z: DOOR[1], street: 1 }); const U = at(); if (U) { const [x, z] = U.at(0, -2.6); await Rebuild.go({ n: NAME, x, y: U.v.gy, z, a: Math.atan2(U.n[0], U.n[1]) }); } return !!U; }
  /* our room, once its building is loaded */
  function at() {
    for (const t of Rebuild.tiles.values()) if (Math.hypot(t.i * 128 + 64 - DOOR[0], t.j * 128 + 64 - DOOR[1]) < 200) for (const S of t.stores || []) { if (S.named || Math.hypot(S.b.cx - DOOR[0], S.b.cz - DOOR[1]) > 60) continue; if (!S.units) { S.units = []; Stores.plan(S); } const U = S.units.find(mine); if (U) return U; }
    return null;
  }
  function init() {
    StoreKinds.KIND.S = { ...StoreKinds.KIND.m, size: [11, 13], wall: [0x4a3d55, 0x312838], floor: ['wood', 0x855141], accents: [PINK], glow: 1, say: SAY, build };
    const swap = Stores.swap; Stores.swap = (k, U) => { if (!mine(U)) return swap ? swap(k, U) : k; U.name = NAME.toUpperCase(); return 'S'; };
    Quests.KIND.studio = ['Studio', PINK];
    Quests.add({ id: 'studio', kind: 'studio', n: NAME, say: 'Recording studio', area: 'North Broad Street, off Girard', x: DOOR[0], z: DOOR[1], plain: 1, over: () => false, away: () => true, goal: () => ({ x: DOOR[0], y: 12, z: DOOR[1], n: NAME }), hint: () => { const n = Game.save.beats?.length; return n ? `${n} beat${n > 1 ? 's' : ''} saved` : 'Make your own beat'; } });
    DevUI.add('you', function () { return this.h('Beat studio') + this.seg([this.b('Heavy Rotation', () => { this.close(); visit(); }), this.b('The desk', () => { this.close(); desk(); })]); });
  }
  return { NAME, DOOR, init, update, step, visit, track, inside, at, get room() { return room; } };
})();
SideStories.parts.push(StudioCity);
