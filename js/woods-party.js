/* woods-party.js: The Woods Party on the 1:1 map, in Morris Park, the woods below Sherwood Road where 69th would run.
   Dox (Maddox) and Leo have a sound system and a clearing. You round up seven friends who are scattered around Overbrook and keep wandering off,
   carry the gear, and play one set with each DJ. Afterwards the party comes back every night.
   The words, the clearing and the two songs are the first game's. The friends follow you with Mates, so they also fit in a car or on the 10.
   Progress is save.woods. st: 0 not started, 1 rounding up, 2 setting up, 3 Dox's set, 4 the neighbor and Leo's set, 9 done.
   got is one bit per friend (WOODS order), up is what has been set up. See docs/woods-party.md. */
'use strict';
Ride.FIELDS.woods = v => { const n = (o, k, b) => Number.isFinite(o?.[k]) ? Math.round(clamp(o[k], 0, b)) : 0; return { st: n(v, 'st', 9), got: n(v, 'got', 127), up: { sp: n(v?.up, 'sp', 2), li: n(v?.up, 'li', 4), wd: n(v?.up, 'wd', 4), fire: n(v?.up, 'fire', 1), fd: n(v?.up, 'fd', 1), gn: n(v?.up, 'gn', 1) }, n: n(v, 'n', 1e6), pat: v?.pat ? 1 : 0 }; };
const woods = () => Game.save.woods;
CAST.pat = { name: 'Miss Pat', tag: 'Sherwood Road since 1974' };
KITF.pat = { h: .93, w: { b: 'f', skin: '#7d5138', shirt: '#c84a7a', pants: '#3a3b52', hair: '#c9c4ba', shoe: '#f4f4f0', acc: '#f0d060', long: true, top: 'bun', x: ['glasses', 'coat'] }, hand(g) { g.rod(V3(.27, .82, .1), V3(.27, .84, .32), .025, '#f0d060'); g.sph(.27, .84, .33, .03, '#fff3c0', { glow: 1.5 }); } };
Object.assign(ITEMS, { woodsband: ['Woods Party wristband', 0, '+15 maximum Health. It still smells like campfire.', 'Throw the Woods Party at 69th and Sherwood'] });

/* where each friend is, what they are doing there, what gets them moving (the first answer) and what distracts them on the way */
const WOODS = [
  { id: 'jameo', re: /^SHERWOOD RD/, at: [-2311, -1094], ask: 'Somebody on Sherwood Road is giving away a whole crate of records. A CRATE. I can’t leave these, they’re orphans.', yes: ['Bring the crate. We’ve got two turntables.', 'You should’ve opened with the turntables. Grab an end.'], no: [['It’s all streaming now anyway.', 'I’m going to pretend a bird said that.'], ['We’ll buy you better ones.', 'Better than FREE? There’s no such record.']], off: 'Hold up. Is that a woodpecker? That’s a six‑eight feel.' },
  { id: 'isaac', re: /^MALVERN AVE/, at: [-2150, -1010], ask: 'The 10 trolley turns around right up here. RIGHT HERE. I’m not leaving till I’ve seen one more go round the loop.', yes: ['The party has a printed timetable.', 'With HEADWAYS? Why is everybody always hiding the good part?'], no: [['Trolleys are just slow buses.', 'Take it back. Take it back to the depot.'], ['There’ll be another one tomorrow.', 'That’s what they said about the 23.']], off: 'Did you hear a gong? That was a gong. I’m just gonna check.' },
  { id: 'luca', re: /^N 66TH ST/, at: [-2288, -885], ask: 'I’m on a call, my guy. Very big. Can’t say who. What’s in the woods? Who’s the promoter?', yes: ['You’re on the list. Nobody else has a list.', 'There’s a LIST? Tell them I’ll call back.'], no: [['It’s free, just come.', 'Free. So nobody important, then.'], ['You can work the grill.', 'In THESE shoes?']], off: 'One bar! I got one bar over here! Nobody move!' },
  { id: 'theo', at: [-2398, -800], ask: 'Good log. Great log. Tulip poplar, maybe four hundred pounds. I’ve got two sets left.', yes: ['There’s speakers down there nobody else can lift.', 'Say less. Lift with the legs, party with the legs.'], no: [['Logs aren’t gym equipment.', 'Everything’s gym equipment.'], ['Leave it, you’ll hurt yourself.', 'I have never once hurt myself in front of a log.']], off: 'Look at the span on that branch. Give me a minute with this branch.' },
  { id: 'james', re: /^N 68TH ST/, at: [-2351, -780], ask: 'Hear that crack off the bat? I’m puttin’ ’em into the trees. That’s eleven. One of ’em mighta been a car.', yes: ['There’s a crowd in the woods and nobody’s told them the Darby Road story.', 'A crowd? Which version, the short one or the true one?'], no: [['You’re gonna break a window.', 'I’ve broken better windows.'], ['Baseball season’s over.', 'Not in here it ain’t.']], off: 'That’s my ball! That’s number four! I KNEW it went this far!' },
  { id: 'lyle', re: /^N 64TH ST/, at: [-2237, -969], ask: 'I came! I’m here! I’m just staying on the sidewalk. Do you know what’s in woods? Ticks. And no signage.', yes: ['There’s a marked path, lanterns, and I’ve got bug spray.', 'Marked how? With… lanterns. Okay. Okay! I’m doing it!'], no: [['Don’t be a baby.', 'I have a spreadsheet that says otherwise.'], ['You’ll be fine, probably.', '“PROBABLY”?']], off: 'Something touched my ankle. I’m going to stand very still until it’s Monday.' },
  { id: 'bryce', re: /^N 72ND ST/, at: [-2585, -938], ask: 'Keep your voice down. I’ve got reports of an unpermitted gathering in those woods. Two suspects. One has a hat.', yes: ['We need somebody on the door.', '…Security. Me. I already have the flashlight.'], no: [['That’s our party, Bryce.', 'So you admit it.'], ['Go home, Bryce.', 'That’s exactly what a suspect would say.']], off: 'Movement, two o’clock. Everybody be a tree.' }
];
const WOODSCOL = ['#ff5ad0', '#4be5fd', '#ffd23f', '#8cff7a'];

/* one song by each DJ */
Object.assign(SONGS, {
  grade17: { name: 'Seventeen Percent', by: 'Dox', bpm: 138, root: 52, min: 1, prog: [[0, 6, 5, 4], [0, 2, 6, 5]], kit: 'four', lead: 'sawtooth', seed: 417, bars: 34 },
  poplar: { name: 'Old Tulip Poplar', by: 'Leo', bpm: 112, root: 50, min: 0, prog: [[0, 4, 5, 3], [3, 0, 4, 5]], kit: 'soul', lead: 'triangle', seed: 269, bars: 30 }
});
const woodsStage = who => {
  const b = stageBack(g => {
    g.fillStyle = grad(g, '#071018', '#1c2a24'); g.fillRect(-400, 0, 2080, 720); disc(g, 1040, 110, 46, '#e8ecd8'); const R = new RNG(69);
    for (const [c, n, w] of [['#12201c', 30, 26], ['#0b1512', 20, 46]]) { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = -400 + (i + R.f()) * 2080 / n, k = w * R.r(.6, 1.1); g.fillRect(x, 0, k, 640); for (let j = 0; j < 4; j++) { g.save(); g.translate(x + k / 2, R.r(60, 380)); g.rotate(R.pick([-1, 1]) * R.r(.6, 1.1)); g.fillRect(-k * .14, -R.r(90, 190), k * .28, 190); g.restore(); } } }
    g.fillStyle = '#0a100c'; g.fillRect(-400, 600, 2080, 120);
  });
  return (S, g, t, p) => {
    b(S, g, t, p); g.strokeStyle = '#26302b'; g.lineWidth = 4; for (let k = 0; k < 4; k++) { const x = -400 + k * 520; g.beginPath(); g.moveTo(x, 40); g.quadraticCurveTo(x + 260, 190, x + 520, 40); g.stroke(); }
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const u = (i % 10 + .5) / 10, x = -400 + (Math.floor(i / 10) + u) * 520, y = 40 + 2 * u * (1 - u) * 150 + 8; g.globalAlpha = .55 + p * .4 * (i % 2); disc(g, x, y, 8 + p * 3 * S.heat, '#ffd98a'); g.globalAlpha *= .22; disc(g, x, y, 24, '#ffb040'); }
    const f = 26 + Math.sin(t * 13) * 5 + p * 12; g.globalAlpha = .8; for (const [r, c] of [[1.7, '#7a2208'], [1.1, '#ff7a1a'], [.55, '#ffe08a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(1080, 600 - f * r, 30 * r, f * 1.7 * r, 0, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const cap = c => (g, x, y) => { g.fillStyle = c; g.beginPath(); g.arc(x, y + 1, 41, Math.PI, TAU); g.fill(); g.fillRect(x - 43, y - 5, 86, 10); }, curls = c => (g, x, y) => { g.fillStyle = c; g.beginPath(); g.arc(x, y - 2, 44, Math.PI * .92, Math.PI * 2.08); g.fill(); g.beginPath(); g.arc(x, y + 14, 36, .3, Math.PI - .3); g.fill(); };
    const dox = { skin: '#f1c9a5', shirt: '#2f3438', pants: '#1c1d20', shoe: '#e8e6e0', hair: cap('#8a9a3a') }, leo = { skin: '#d9a07a', shirt: '#4f6b3a', pants: '#6b5a42', shoe: '#5a3a22', hair: curls('#6b4423') };
    const [front, back] = who === 'dox' ? [dox, leo] : [leo, dox]; singer(g, 296, 378, t * .5, S.sg.bpm, back); singer(g, 130, 350, t, S.sg.bpm, front);
    rr(g, 20, 512, 366, 130, 10, '#4a3626'); g.fillStyle = '#5d4632'; for (let i = 0; i < 4; i++) g.fillRect(28, 524 + i * 28, 350, 5); for (const x of [98, 302]) { disc(g, x, 508, 40, '#17181c'); g.strokeStyle = WOODSCOL[(Math.floor(t * 2) + (x > 200 ? 1 : 0)) % 4]; g.lineWidth = 5; g.beginPath(); g.arc(x, 508, 30, t * 3, t * 3 + 4); g.stroke(); }
    crowdOn(g, S, t, p, '#050a08');
  };
};
const WOODSHOW = ['Hit each lane’s key as the note reaches the line.', '<b>Long notes:</b> press at the start, hold, let go at the end.'];
MGS.woodsdox = beatGame('Dox’s Set', ['grade17'], woodsStage('dox'), ['Dox mixes. You run the lights and the drops.', ...WOODSHOW]);
MGS.woodsleo = beatGame('Leo’s Set', ['poplar'], woodsStage('leo'), ['Leo mixes. He says the woods will tell you when. So will the lanes.', ...WOODSHOW]);

const WoodsParty = {
  C: { x: -8061, z: -3377 }, /* the clearing: the flattest spot within a minute of Sherwood Road. Everything in it is measured from here */
  POLES: [[-8.6, -7], [8.6, -7], [8.6, 7], [-8.6, 7]], SPK: [[-3.7, 7.4], [3.7, 7.4]], LOGS: [[-17, 6], [15, -13], [19, 6], [-6, 19]], FIRE: [7.2, -1.5], FOOD: [-8.2, .5], GEAR: [-7.6, -4], GEN: [6.6, 9.2],
  M: null, fol: [], hold: null, pull: 0, t: 0, trail: null, fx: null, tune: null, XP: 400,
  w(q) { return { x: this.C.x + q[0], z: this.C.z + q[1] }; },
  get night() { return W.day > .79 || W.day < .22; },
  /* music, lights and dancers: from Dox's set on, and every night once it is done */
  get live() { const s = woods().st; return s === 4 || s >= 9 && this.night; },
  gap: (a, b) => Math.hypot(a.x - b.x, a.z - b.z),

  init() {
    const C = this.C, k = StarMissions.onto(/^SHERWOOD RD/, C.x, C.z), l = this.gap(k, C); this.edge = { x: k.x + (C.x - k.x) / l * 12, z: k.z + (C.z - k.z) / l * 12, wild: 1 }; // no sidewalk on the woods' side
    /* the first game's streets, pulled in a little: its blocks were a third as long */
    for (const F of WOODS) { const x = C.x + (F.at[0] + 2374) * 1.9, z = C.z + (F.at[1] + 942) * 1.9, q = F.re && StarMissions.onto(F.re, x, z); F.p = q ? { x: q.x, z: q.z } : { x: C.x + 62, z: C.z + 48 }; }
    CityTrees.clear.push([C.x, C.z, 13]);
    const Y = this; Quests.KIND.side ??= ['Side story', '#ff7ab0'];
    Quests.add({ id: 'woods', kind: 'side', n: 'The Woods Party', area: 'Morris Park', say: 'Dox and Leo', act: 'Talk to Dox', x: this.edge.x, z: this.edge.z, over: () => woods().st >= 9, hint: () => ({ 0: 'Dox and Leo found a clearing', 1: 'Round up seven friends', 2: 'Set it up', 3: 'Dox goes on first', 4: 'Leo’s set' })[woods().st] || 'Every night, in the woods below Sherwood', run: () => this.talk('dox'),
      find: () => { if (!this.trail) return null; const T = this.trail; if (woods().st < 2) return { x: T.x, y: T.y, z: T.z, a: T.ry }; const y = FriendKit.ground(C.x + .8, C.z + 8.7); return y === null ? null : { x: C.x + .8, y, z: C.z + 8.7, a: Math.PI }; },
      build: q => { const m = friendMesh('dox'); m.userData.walk?.(0); q.m = this.live ? null : m; return { m: [m] }; } });
    FriendKit.uses.push(add => this.uses(add));
    DevUI.add('you', function () {
      const S = woods(), to = (st, got = 127, o = {}) => async () => { this.close(); if (Miss.on) Miss.end(); const d = { sp: 2, li: 4, wd: 4, fire: 1, fd: 1, gn: 1 }; Game.save.woods = Ride.FIELDS.woods({ st, got, up: st > 2 ? d : {}, n: 0, ...o }); Y.place(); await Quests.go('woods'); };
      return this.h('The Woods Party', S.st >= 9 ? 'Finished, every night' : 'Step ' + S.st) + this.seg([this.b('Start', to(0, 0)), this.b('Everybody’s here', to(2)), this.b('Dox’s set', to(3)), this.b('Miss Pat', to(4)), this.b('Every night', to(9, 127, { n: 1, pat: 1 })), this.b('Forget it', () => { if (Miss.on) Miss.end(); delete Game.save.items.woodsband; Game.save.woods = Ride.FIELDS.woods(); Y.place(); })]);
    });
  },
  /* the edge of the woods, once it is near enough to look at, and the path in from there */
  arrive() {
    const e = this.edge, C = this.C; if (this.trail || this.gap(Game.P, e) > 300 || !FriendKit.loaded(C.x, C.z) || !Quests.settle(e)) return; const s = e.spot; this.trail = { x: s.x, y: s.y, z: s.z, ry: Math.atan2(C.x - s.x, C.z - s.z) + Math.PI };
    const A = s, B = { x: C.x - 5.5, z: C.z - 9.5 }, dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), n = Math.max(12, Math.round(L)); this.path = [];
    for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(t * Math.PI) * L * .1 + Math.sin(t * Math.PI * 4) * 1.2 * Math.sin(t * Math.PI); this.path.push({ x: A.x + dx * t - dz / L * o, z: A.z + dz * t + dx / L * o }); }
    for (const p of this.path.slice(2)) CityTrees.clear.push([p.x, p.z, 2.4]); this.place();
  },
  /* put everybody and everything where the story has got to */
  place() {
    for (const k of ['w-leo', 'w-pat', ...WOODS.map(f => 'w-' + f.id)]) Cast.rm(k); StarMissions.redraw('woods'); const q = Quests.by.woods; if (q) q.spot = null; if (!this.trail) return; const S = woods(), C = this.C, T = this.trail, go = S.st >= 2; if (q) Object.assign(q, go ? { x: C.x + .8, z: C.z + 8.7 } : { x: T.x, z: T.z });
    const put = (id, x, z, ry, o = {}) => Cast.put(id, x, z, ry, { key: 'w-' + id, mesh: () => { const m = KITF[id] ? castMesh(id) : friendMesh(id); if (m.userData.walk) m.userData.walk(0); return m; }, ...o });
    if (!go) put('leo', T.x + Math.cos(T.ry) * 1.9, T.z - Math.sin(T.ry) * 1.9, T.ry); else put('leo', C.x - .8, C.z + 8.7, Math.PI, this.live ? { bop: 7, still: 1 } : {});
    if (S.st && (S.st < 9 || this.night)) WOODS.forEach((F, i) => { if (!(S.got >> i & 1)) return; const a = -2.75 + i * .92, r = this.live ? 4.4 : 6.6, x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r * .8 - 1; put(F.id, x, z, this.live ? Math.atan2(C.x - x, C.z + 8 - z) : a + Math.PI, this.live ? { still: 1, bop: 5 + i * .6, upd: A => { A.m.rotation.y = A.ry + Math.sin(this.t * 2.4 + i) * .5; } } : {}); });
    if (S.st >= 9 && this.night || S.pat) put('pat', C.x + 3.2, C.z + 3.6, 0, { still: 1, bop: 6, upd: A => { A.m.rotation.y = Math.sin(this.t * 1.7) * .7; } });
    const cols = go ? [[0, 7.4, 1.5, .45], ...this.POLES.slice(0, S.up.li).map(p => [...p, .12, .12]), ...this.SPK.slice(0, S.up.sp).map(p => [...p, .5, .45]), [...this.GEN, .55, .4, 1], [...this.FIRE, .7, .7, .5]] : []; if (S.up.fd) cols.push([...this.FOOD, .5, 1.3, 1]);
    this.was = this.live; StarMissions.prop('woods', { x: C.x, z: C.z, ry: 0, far: 230, mesh: () => this.build(), cols });
    if (this.live && !this.tune) { const L = ['dox', 'leo'].map(id => RADIO_CATALOG.find(t => t.friend === id)).filter(Boolean); if (L.length) Tunes.add(this.tune = { x: C.x, y: T.y, z: C.z + 7, kind: 'house', R: 120, songs: L }); } else if (!this.live && this.tune) { Tunes.remove(this.tune); this.tune = null; }
  },

  /* ---------------- the clearing ---------------- */
  build() {
    const G = new T3.Group(), g = new GB(), C = this.C, S = woods(), U1 = S.up, y0 = FriendKit.ground(C.x, C.z), Y = (x, z) => { const h = Rebuild.surface(C.x + x, C.z + z); return Number.isFinite(h) ? h - y0 : 0; }, on = this.live, lit = U1.gn; let q;
    /* trodden earth, laid on the ground in rings, and the path */
    const pt = (r, a) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, Y(x, z) + .06, z]; }, edge = a => 10.3 + Math.sin(a * 3) * .7 + Math.sin(a * 7 + 1) * .4;
    for (let k = 0; k < 32; k++) { const a = k / 32 * TAU, b = (k + 1) / 32 * TAU; for (let j = 0; j < 4; j++) { const r0 = Math.max(.02, j / 4), r1 = (j + 1) / 4; g.quad(pt(r0 * edge(a), a), pt(r1 * edge(a), a), pt(r1 * edge(b), b), pt(r0 * edge(b), b), j > 2 ? '#6f6442' : (k + j) % 3 ? '#7a6a4c' : '#74644a'); } }
    const P = this.path, e = P.map((v, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l; const m = s => { const x = v.x + nx * s - C.x, z = v.z + nz * s - C.z; return [x, Y(x, z) + .07, z]; }; return [m(-1.1), m(1.1), nx, nz]; });
    for (let i = 2; i < P.length; i++) { const mid = [0, 1].map(k => { const a = e[i - 1][k], b = e[i][k], x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2; return [x, Y(x, z) + .07, z]; }), c = i % 2 ? '#7a6a4c' : '#75664a'; g.quad(e[i - 1][0], e[i - 1][1], mid[1], mid[0], c); g.quad(mid[0], mid[1], e[i][1], e[i][0], c); }
    if (S.st) for (let i = 3; i < P.length; i += 5) { const s = i % 2 ? 1.5 : -1.5, x = P[i].x - C.x + e[i][2] * s, z = P[i].z - C.z + e[i][3] * s, y = Y(x, z); g.bx(x, y - .2, z, .05, 1.2, .05, '#6b4a34'); g.add('sph', x, y + 1.08, z, .13, .16, .13, WOODSCOL[i % 4], { glow: S.st >= 2 && this.night ? 2.2 : .35 }); }
    /* logs to sit on */
    for (const [x, z, r] of [[-6.5, -8, .5], [1.5, -9.4, 1.5], [9.3, 2.6, .1]]) g.add('cyl', x, Y(x, z) + .22, z, .24, 2.2, .24, '#5a4530', { rx: Math.PI / 2, ry: r });
    if (S.st >= 2) {
      /* the booth: a door on two barrels, two decks and a mixer */
      const by = Y(0, 7.4); for (const x of [-1, 1]) g.cyl(x, by - .1, 7.4, .3, .95, '#2f5a7a'); g.box(0, by + .92, 7.4, 2.9, .09, .85, '#6b4a30'); for (const x of [-.75, .75]) { g.box(x, by + 1, 7.4, .62, .08, .52, '#1b1d23'); g.cyl(x, by + 1.04, 7.4, .22, .03, '#0c0c10'); g.cyl(x, by + 1.07, 7.4, .07, .01, x < 0 ? '#8cff7a' : '#ff5ad0', { glow: lit ? 1.4 : .1 }); } g.box(0, by + 1, 7.4, .5, .1, .5, '#2b2e36'); for (let i = 0; i < 4; i++) g.box(-.16 + i * .1, by + 1.06, 7.3, .04, .02, .04, WOODSCOL[i], { glow: lit ? 2 : .1 });
      if (U1.li > 3) { const b = panel(signTex('DOX b2b LEO', { bg: '#1c2a24', ink: '#ffd98a', center: true, w: 512, h: 96 }), 2.7, .5, lit ? .8 : .2); b.position.set(0, by + .5, 6.93); b.rotation.y = Math.PI; G.add(b); }
      this.SPK.forEach(([x, z], i) => { if (i < U1.sp) { const m = this.speaker(); m.position.set(x, Y(x, z), z); m.rotation.y = Math.PI + (x < 0 ? .3 : -.3); G.add(m); } });
      /* the gear that is still in its pile */
      const [gx, gz] = this.GEAR; for (let i = U1.sp; i < 2; i++) { const m = this.speaker(); m.position.set(gx - .6 + i * 1.2, Y(gx, gz), gz); m.rotation.y = .4 - i; G.add(m); } if (!U1.fd) { g.bx(gx - .1, Y(gx, gz + 1.2), gz + 1.2, .85, .5, .5, '#c8202a'); g.bx(gx - .1, Y(gx, gz + 1.2) + .5, gz + 1.2, .88, .08, .53, '#f4f4f0'); }
      this.POLES.forEach(([x, z], i) => { const y = Y(x, z); if (i < U1.li) g.bx(x, y - .3, z, .12, 3.9, .12, '#6b4a34'); else g.box(x, y + .06, z, .12, .12, 3.4, '#6b4a34'); });
      const span = (a, b) => { const [x0, z0] = a, [x1, z1] = b, ya = Y(x0, z0) + 3.5, yb = Y(x1, z1) + 3.5; let l = null; for (let i = 0; i <= 14; i++) { const t = i / 14, v = V3(lerp(x0, x1, t), lerp(ya, yb, t) - 4 * t * (1 - t) * .75, lerp(z0, z1, t)); if (l) g.rod(l, v, .012, '#1c1f1d'); if (i % 14) g.sph(v.x, v.y - .07, v.z, .055, '#ffe2a0', { glow: lit ? 3 : .15 }); l = v; } }; for (let i = 1; i < U1.li; i++) span(this.POLES[i - 1], this.POLES[i]); if (U1.li > 3) { span(this.POLES[3], this.POLES[0]); span(this.POLES[0], this.POLES[2]); span(this.POLES[1], this.POLES[3]); }
      /* fire pit */
      const [fx, fz] = this.FIRE, fy = Y(fx, fz); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.sph(fx + Math.cos(a) * .62, fy + .08, fz + Math.sin(a) * .62, .17, i % 2 ? '#8a8a84' : '#73736e'); } for (let i = 0; i < U1.wd; i++) { const a = i / 4 * Math.PI; g.rod(V3(fx - Math.cos(a) * .45, fy + .08 + i * .05, fz - Math.sin(a) * .45), V3(fx + Math.cos(a) * .3, fy + .34, fz + Math.sin(a) * .3), .07, '#4a3626'); } if (U1.fire) for (const [r, h, c] of [[.32, .8, '#ff6a1a'], [.2, .62, '#ffb03a'], [.1, .4, '#fff0b0']]) g.cone(fx, fy + .12, fz, r, h, c, { glow: 3 });
      /* the spread */
      if (U1.fd) { const [x, z] = this.FOOD, y = Y(x, z); for (const a of [-1.1, 1.1]) g.bx(x, y - .1, z + a, .7, .86, .08, '#8a8f96'); g.box(x, y + .8, z, .95, .06, 2.6, '#f2efe6'); for (let i = 0; i < 6; i++) { g.add('sph', x - .2, y + .9, z - 1.05 + i * .3, .09, .07, .15, '#d9a860'); g.box(x - .2, y + .94, z - 1.05 + i * .3, .05, .05, .22, '#7fae4a'); } for (let i = 0; i < 5; i++) g.add('torusT', x + .22, y + .87, z - 1 + i * .3, .1, .1, .9, '#a9622b', { rx: Math.PI / 2 }); for (let i = 0; i < 6; i++) g.cyl(x + (i % 2 ? .2 : -.15), y + .83, z + .7 + (i >> 1) * .18, .05, .13, WOODSCOL[i % 4]); }
      /* generator */
      const [nx, nz] = this.GEN, ny = Y(nx, nz); g.box(nx, ny + .32, nz, .95, .42, .55, '#c8202a'); g.box(nx, ny + .6, nz, .7, .14, .42, '#22252a'); for (const a of [-1, 1]) g.rod(V3(nx - .5, ny + .05, nz + a * .3), V3(nx + .5, ny + .05, nz + a * .3), .03, '#1c1c1c'); g.box(nx - .3, ny + .36, nz - .29, .1, .1, .02, lit ? '#5cff9a' : '#ff4a3a', { glow: 1.6 });
    }
    G.add(g.mesh());
    /* a painted board where the path leaves the sidewalk */
    { const p = this.path[2], s = panel(signTex('69TH ST PARTY: THIS WAY', { bg: '#6b4a30', ink: '#ffe9b0', center: true, w: 768, h: 128 }), 2.1, .36, .4, { double: true }), x = p.x - C.x + e[2][2] * 1.9, z = p.z - C.z + e[2][3] * 1.9; s.position.set(x, Y(x, z) + 1.15, z); s.rotation.y = this.trail.ry; G.add(s); const h = new GB(); h.bx(x - Math.sin(this.trail.ry) * .05, Y(x, z) - .2, z - Math.cos(this.trail.ry) * .05, .08, 1.5, .06, '#5a4530'); G.add(h.mesh()); }
    this.fx = null; if (on) { /* dancers, one moving light, two light bars */
      const fx = this.fx = { b: [] }; const R = new RNG(691), all = []; for (let i = 0; i < 60 && all.length < 20; i++) { const a = R.r(-2.4, 2.4), r = R.r(2, 7.6), x = Math.sin(a) * r, z = -Math.cos(a) * r * .8 + 2; if (Math.hypot(x - this.FIRE[0], z - this.FIRE[1]) < 1.6 || Math.hypot(x - this.FOOD[0], z - this.FOOD[1]) < 2 || z > 5.4 || Math.hypot(x, z - 8) < 2.6 || all.some(p => Math.hypot(p.x - x, p.z - z) < .95) || Cast.a.some(A => A.key.startsWith('w-') && Math.hypot(A.x - C.x - x, A.z - C.z - z) < 1)) continue; all.push({ x, z, y: Y(x, z) + .03, ph: R.r(0, 6), ry: Math.atan2(-x, 8 - z) }); }
      for (let k = 0; k < 5; k++) { const pp = all.filter((p, i) => i % 5 === k); if (!pp.length) continue; const w = whois({ seed: 6900 + k * 37, plain: 1, body: k % 2 ? 'f' : 'm' }), q = fuse(personParts(w, 1), { limb: 1, shared: false }); posed(q, k % 3 === 0 ? 'cheer' : k % 3 === 1 ? 'wave' : 'stand'); q.deleteAttribute('limb'); const m = new T3.InstancedMesh(q, MAT.soft, pp.length); m.frustumCulled = false; G.add(m); fx.b.push({ m, pp, h: w.h }); }
      fx.mat = new T3.MeshStandardMaterial({ color: '#ff5ad0', emissive: '#ff5ad0', emissiveIntensity: 2, roughness: .6 }); fx.mat.userData.own = true; for (const x of [-2.1, 2.1]) { const m = new T3.Mesh(new T3.BoxGeometry(.9, .1, .1), fx.mat); m.position.set(x, Y(x, 7.4) + 1.7, 7.6); G.add(m); const h = new GB(); h.bx(x, Y(x, 7.4), 7.68, .05, 1.7, .05, '#22252a'); G.add(h.mesh()); }
      fx.l = new T3.PointLight('#ffb060', 26, 24, 1.5); fx.l.position.set(0, 3.1, 1); G.add(fx.l);
    }
    return G;
  },
  speaker() { const g = new GB(); g.bx(0, 0, 0, .8, 1.5, .62, '#1b1d23'); for (const [y, r] of [[.42, .29], [1.08, .22]]) { g.add('cyl24', 0, y, .32, r, .04, r, '#5a5e68', { rx: Math.PI / 2 }); g.add('cyl24', 0, y, .345, r * .5, .03, r * .5, '#2b2e36', { rx: Math.PI / 2 }); } return g.mesh(); },
  dance() { const X = this.fx, t = this.t; if (!X) return; for (const b of X.b) { b.pp.forEach((p, i) => { _e.set(0, p.ry + Math.sin(t * 2.1 + p.ph) * .4, Math.sin(t * 7 + p.ph) * .07); _q.setFromEuler(_e); _m.compose(_p.set(p.x, p.y + Math.max(0, Math.sin(t * 7 + p.ph)) * .09, p.z), _q, _s.setScalar(b.h)); b.m.setMatrixAt(i, _m); }); b.m.instanceMatrix.needsUpdate = true; } const c = WOODSCOL[Math.floor(t * 1.1) % 4]; X.mat.color.set(c); X.mat.emissive.set(c); X.l.color.set(c).lerp(_wc, .55); X.l.intensity = 22 + 8 * Math.sin(t * 7); },

  /* ---------------- the story ---------------- */
  talk(id) {
    const S = woods(), s = S.st, mine = this.M && Miss.on === this.M;
    if (mine) { Talk.run(id, s === 1 ? pick([['They’re like cats. Loud cats.'], ['Bring them down the path. Watch the back of the line, that’s where you lose them.']]) : ['Speakers, lights, fire, food. Then the generator. Then the rest of our lives.'], null, [['On it', null], ['Take a break', () => { Miss.end(); UI.toast('The Woods Party can wait', 'Talk to Dox or Leo to pick it up again.', 4); }]]); return; }
    if (Miss.busy() || !StarMissions.may()) return;
    if (s === 0) { Talk.run('dox', ['Yo. You know where 69th would hit Sherwood if the woods weren’t in the way? Me and Leo found a clearing in there. Perfect sound. The trees do the reverb for you.'], () => Talk.run('leo', ['The woods below Sherwood Road have been quiet since the glacier left. I asked them. They said one night is fine.'], () => Talk.run('dox', ['So I DJ, Leo DJs, everybody dances. Problem is everybody. I texted seven people. They all said “here” and none of them are here.', 'They’re somewhere around the neighborhood. Go get ’em? And keep an eye on them, they wander.'], null, [['I’ll round them up', () => { woods().st = 1; Ride.store(); this.place(); this.gather(); }], ['Not tonight', null]]))); return; }
    if (s === 1) { Talk.run(id, ['Still missing some of them. You want to go back out?'], null, [['Let’s go', () => this.gather()], ['In a bit', null]]); return; }
    if (s === 2) { Talk.run(id, ['It’s not a party yet. It’s a pile of boxes with trees.'], null, [['Let’s set it up', () => this.setup()], ['In a bit', null]]); return; }
    if (s === 3) { Talk.run('dox', ['Lights work. Speakers work. Theo says the booth is structurally “emotional.”', 'I’m on first. You do the lights, I’ll do the rest. Ready?'], null, [['Start the party', () => this.first()], ['One second', null]]); return; }
    if (s === 4) { this.neighbor(); return; }
    const day = !this.night, L = day ? [['Hang out till dark', () => this.dark(() => this.place())]] : [['Play Dox’s set again', () => this.set('dox', () => {})], ['Play Leo’s set again', () => this.set('leo', () => {})]];
    Talk.run(id, id === 'dox' ? pick([['Every night, bro. Somebody brought a CHAIR. We have regulars.'], ['Valerie came. She hated it. She stayed four hours.']]) : pick([['The owl comes back for the slow songs.'], ['A party is just a walk where nobody goes anywhere. Good.']]), null, [...L, ['See you', null]]);
  },
  begin(o) { this.M = StarMissions.begin({ n: 'The Woods Party', color: '#8cff7a', fail: w => { UI.toast('The Woods Party: on hold', (w || '') + ' Dox and Leo will wait. Talk to them to go on.', 5); }, ...o }, () => { this.M = null; this.clear(); }); },
  clear() { for (const f of this.fol) this.forget(f); this.fol = []; Marks.clear('woods'); this.drop(); if (this.logs) { this.logs.forEach(l => l && disposeTree(l)); this.logs = null; } this.place(); },
  forget(f) { Mates.drop('w-' + f.F.id); Stand.rm('f-' + f.F.id); Cast.rm('f-' + f.F.id); Marks.rm(f.mk); f.mk = null; },
  drop() { if (this.hold) disposeTree(this.hold); this.hold = null; },
  beam(x, z) { return Marks.add(x, z, { tag: 'woods', color: '#8cff7a', r: 1e-3, snap: 'ground' }); },
  point(p, n) { Quests.errand = { id: 'errand', kind: 'side', n, x: p.x, z: p.z, y: p.y }; },

  /* ---------------- rounding them up. state: wait (where you find them), go (behind you), off (wandered away) ---------------- */
  gather() {
    if (!StarMissions.may()) return; const S = woods(); this.wander = 20; this.gone = 0; this.begin({ txt: '', upd: dt => this.herd(dt) });
    WOODS.forEach((F, i) => { if (S.got >> i & 1) return; const key = 'f-' + F.id; Stand.put(key, { id: F.id, x: F.p.x, z: F.p.z, wild: F.re ? 0 : 1, mesh: () => friendMesh(F.id) }); this.fol.push({ F, i, key, s: 'wait', mk: null }); });
    this.guide(); UI.toast('Round up the friends', 'Seven of them, all around the park. They’re on your map one at a time.', 4.5);
  },
  at(f) { const a = Cast.a.find(a => a.key === f.key); return a || Stand.spot(f.key) || f.F.p; },
  guide() {
    const P = Game.P, by = s => this.fol.filter(f => f.s === s).sort((a, b) => this.gap(this.at(a), P) - this.gap(this.at(b), P))[0], off = by('off'), w = by('wait'), g = this.fol.filter(f => f.s === 'go').length;
    if (off) this.point(this.at(off), FRIENDS[off.F.id].name + ' wandered off'); else if (w && g < 3) this.point(this.at(w), FRIENDS[w.F.id].name); else this.point(this.C, 'The clearing');
  },
  call(f) {
    const F = f.F, go = r => { this.forget(f); f.s = 'go'; Mates.add('w-' + F.id, friendMesh(F.id), { off: 2 }); Snd.play('good'); if (r) UI.say(FRIENDS[F.id].name, r); this.guide(); };
    if (f.s === 'off') { go(pick(['Okay, okay! Coming!', 'I was gone for TWO seconds.', 'Fine. But I’m telling people about this.'])); return; }
    Talk.run(F.id, [F.ask], null, Stand.shuffle([[F.yes[0], () => go(F.yes[1])], ...F.no.map(([t, r]) => [t, () => { Snd.play('bad'); UI.say(FRIENDS[F.id].name, r); }])]));
  },
  herd(dt) {
    const P = Game.P, C = this.C, S = woods(), K = FriendKit; for (const f of this.fol) { if (f.s === 'wait' && !f.mk) { const a = Cast.a.find(a => a.key === f.key && a.m); if (a) f.mk = this.beam(a.x, a.z); } else if (f.s === 'off' && f.mk) { const a = this.at(f); f.mk.x = a.x; f.mk.z = a.z; if (f.mk.G) f.mk.G.position.set(a.x, a.gy ?? f.mk.y, a.z); } }
    if (!Driver.on && this.gap(P, C) < 14) for (const f of this.fol.filter(f => f.s === 'go')) { S.got |= 1 << f.i; Ride.store(); Snd.play('coin'); this.forget(f); this.fol = this.fol.filter(q => q !== f); const left = this.fol.length; UI.toast(FRIENDS[f.F.id].name + ' made it', left ? `${7 - left} of 7 at the clearing` : 'That’s everybody', 2.4); this.place(); if (!left) { this.all(); return false; } this.guide(); }
    /* every so often somebody at the back finds something better to do */
    const g = this.fol.filter(f => f.s === 'go');
    if (g.length > 1 && K.onStreet() && !Driver.on && !this.fol.some(f => f.s === 'off') && this.gap(P, C) > 30 && this.gone < 6 && !K.open() && (this.wander -= dt) < 0) {
      const f = pick(g), m = Mates.a.find(a => a.id === 'w-' + f.F.id), y = Hero.floor; let q = null; if (!m) return;
      for (let k = 0; k < 12 && !q; k++) { const a = Math.random() * TAU, x = m.x + Math.sin(a) * 11, z = m.z + Math.cos(a) * 11, h = K.ground(x, z, y); if (h !== null && Math.abs(h - y) < 2 && !collide({ x, z, y: h + .6 }, .5) && !Rebuild.indoors(x, z, h) && GroundCover.at(x, z) !== 'water' && Guns.wall(V3(m.x, y + 1, m.z), V3(x - m.x, 0, z - m.z).normalize(), 11) > 10.5) q = { x, z }; }
      this.wander = q ? rnd(18, 28) : 3; if (!q) return; const from = { x: m.x, z: m.z }; this.gone++; f.s = 'off'; Mates.drop('w-' + f.F.id);
      Cast.put(f.F.id, from.x, from.z, 0, { key: f.key, mesh: () => friendMesh(f.F.id), upd: (A, dt) => { const d = this.gap(A, q), v = Math.min(4.6 * dt, d); if (d > .2) { A.x += (q.x - A.x) / d * v; A.z += (q.z - A.z) / d * v; A.gy = K.ground(A.x, A.z, A.gy) ?? A.gy; A.m.rotation.y = Math.atan2(q.x - A.x, q.z - A.z); } A.m.userData.walk?.(d > .2 ? 1 : 0); } }); f.mk = this.beam(from.x, from.z);
      Snd.play('bad'); UI.say(FRIENDS[f.F.id].name, f.F.off); this.guide();
    }
    if ((this.gt = (this.gt || 0) - dt) < 0) { this.gt = 2; this.guide(); }
    const off = this.fol.find(f => f.s === 'off'), left = this.fol.filter(f => f.s === 'wait').length; this.M.txt = off ? `${FRIENDS[off.F.id].name} wandered off. Bring them back` : `${7 - this.fol.length} of 7 there · ${g.length} with you${left ? ` · ${left} to find` : ' · take them to the clearing'}`;
  },
  all() { Miss.end(); const S = woods(); UI.fade(() => { S.st = 2; Ride.store(); this.place(); Talk.run('leo', ['Seven. You found all seven. I’ve seen geese do worse.'], () => Talk.run('dox', ['Okay so I carried the gear down here and then I got tired. Speakers, poles, cooler. And somebody’s gotta find firewood.'], () => this.setup())); }, '<small>Morris Park</small>Everybody’s here', .4); },

  /* ---------------- setting up ---------------- */
  setup() {
    if (!StarMissions.may()) return; this.pull = 0; this.begin({ txt: '', upd: dt => this.work(dt) }); this.fuel(); this.point(this.C, 'The clearing'); UI.toast('Set up the party', 'Two speakers, four light poles, firewood, food. The generator goes last.', 5);
  },
  fuel() { const U1 = woods().up; this.logs = this.LOGS.map((q, i) => { if (i < U1.wd) return null; const p = this.log(i), g = new GB(); for (let k = 0; k < 3; k++) g.add('cyl', (k - 1) * .2, .12 + (k === 1 ? .16 : 0), 0, .11, .9, .11, k % 2 ? '#6b5138' : '#5a4530', { rx: Math.PI / 2 }); const m = g.mesh(); m.position.set(p.x, FriendKit.ground(p.x, p.z) ?? this.trail.y, p.z); m.rotation.y = i * 1.3; W.scene.add(m); const b = this.beam(p.x, p.z); m.userData.mk = b; return m; }); },
  log(i) { return this.w(this.LOGS[i]); },
  work() {
    const U1 = woods().up, P = Game.P, a = []; if (U1.sp < 2) a.push(`speakers ${U1.sp}/2`); if (U1.li < 4) a.push(`lights ${U1.li}/4`); if (U1.wd < 4) a.push(`firewood ${U1.wd}/4`); else if (!U1.fire) a.push('light the fire'); if (!U1.fd) a.push('food'); this.M.txt = this.hold ? 'Carry the speaker to the booth' : a.length ? 'Still to do: ' + a.join(' · ') : 'Start the generator, behind the booth';
    if (this.hold) { const y = P.yaw; this.hold.position.set(P.x - Math.sin(y) * .85, Hero.floor + .35, P.z - Math.cos(y) * .85); this.hold.rotation.y = y; if (this.gap(P, this.C) > 40 || Driver.on) { this.drop(); UI.toast('You put the speaker back', 'It’s in the pile.', 2); } }
  },
  did(k, v, t, s) { woods().up[k] = v; Ride.store(); Snd.play('good'); this.place(); if (t) UI.toast(t, s || '', 2); },
  crank() {
    this.pull++; Snd.nz(.35, 220 + this.pull * 120, { v: .5 }); if (this.pull < 3) { UI.toast(['Pull…', 'Come on…', 'Again…'][this.pull - 1], 'It almost caught.', 1.1); return; }
    woods().st = 3; this.did('gn', 1); Miss.end(); Snd.play('win'); UI.toast('Lights!', 'Talk to Dox at the booth when you’re ready.', 5); UI.say('Dox', 'Oh that’s NICE. Oh that’s really nice.');
  },

  /* ---------------- the party ---------------- */
  dark(f, t = 'After dark') { UI.fade(() => { if (!this.night) W.day = .84; const q = this.w([0, 3.4]); if (Driver.on) Driver.leave(); Object.assign(Game.P, { x: q.x, z: q.z, y: FriendKit.ground(q.x, q.z) ?? Game.P.y, yaw: Math.PI, vy: 0 }); this.place(); f(); }, `<small>69th &amp; Sherwood</small>${t}`, .5); },
  set(who, f) { Mini.run('woods' + who, 'The clearing below Sherwood Road', st => { if (!st) { if (st === 0) UI.toast('The dance floor forgives you', 'Talk to them at the booth to run it back.', 4); return; } f(st); }); },
  first() { this.dark(() => this.set('dox', () => { woods().st = 4; Ride.store(); this.place(); this.neighbor(); })); },
  neighbor() {
    const S = woods(), go = () => Talk.run('leo', ['Every party has a second half. That’s where the truth is.', 'I’m going to start quiet. Trust it.'], null, [['Go on, Leo', () => this.set('leo', st => this.finish(st))], ['Let me dance a minute', null]]); if (S.pat) { go(); return; }
    const ask = l => Talk.run('pat', l, null, Stand.shuffle([['Sorry about the noise, Miss Pat. We’ll turn the bass down. You want a plate?', () => { S.pat = 1; Ride.store(); this.place(); Snd.play('good'); Talk.run('pat', ['…Is that a roast pork? Move over. And turn it down, not OFF.', 'I danced at the Uptown in 1966, baby. Show me where the floor is.'], go); }], ['We’re in the woods. It’s allowed.', () => { Snd.play('bad'); ask(['Honey, I have a grandson at the district and a very loud voice. Try that again.']); }], ['What noise?', () => { Snd.play('bad'); ask(['WHAT NOISE. My china cabinet is doing the Electric Slide.']); }]]));
    ask(['Excuse me. EXCUSE me. Which one of you is in charge of that thumping?', 'I live on Sherwood Road. I’ve lived on Sherwood Road since 1974. My windows are humming.']);
  },
  finish(stars) {
    const S = woods(), first = S.st < 9; S.st = 9; S.n++; Game.save.items.woodsband = 1; if (Game.save.track === 'woods') Game.save.track = null; this.place(); Snd.play('crowd'); if (first) { Ride.earn(800, 'Tips from the dance floor', true); Skills.award(this.XP); } Ride.store();
    FriendKit.card(`<h2>The Woods Party</h2><p class="lead">${[1, 2, 3].map(i => i <= stars ? '★' : '☆').join(' ')}</p><p class="perk">${first ? '<b>+$800</b> · ' : ''}<b>Woods Party wristband:</b> +15 maximum Health</p><p>Isaac read the timetable out loud and people cheered. Lyle touched a tree. Bryce let everybody in. Dox and Leo played till the birds took over.</p><p class="dim">They’re out there every night now. Take the path from 69th and Sherwood.</p>`, [['One more song']], true);
  },
  uses(add) {
    if (!this.trail || this.gap(Game.P, this.C) > 2500) return; const Y = this, S = woods(), U1 = S.up, mine = Y.M && Miss.on === Y.M; if (Miss.on && !mine) return;
    if (mine && S.st === 1) for (const f of Y.fol) if (f.s !== 'go') { const a = Cast.a.find(a => a.key === f.key && a.m); if (a) add(a.x, a.gy, a.z, 3.2, (f.s === 'off' ? 'Bring back ' : 'Talk to ') + FRIENDS[f.F.id].name, () => Y.call(f)); }
    if (mine && S.st === 2) {
      const at = (q, r, t, f) => { const p = Y.w(q), y = FriendKit.ground(p.x, p.z); if (y !== null) add(p.x, y, p.z, r, t, f); };
      if (Y.hold) { const q = Y.SPK[U1.sp]; at(q, 2.4, 'Set the speaker down', () => { Y.drop(); Y.did('sp', U1.sp + 1, U1.sp ? 'That’s both speakers' : 'One speaker', U1.sp ? 'The leaves are nervous.' : 'One more in the pile.'); }); return; }
      if (U1.sp < 2) at(Y.GEAR, 2.2, 'Pick up a speaker', () => { Y.hold = Y.speaker(); W.scene.add(Y.hold); Snd.play('ui'); });
      if (!U1.fd) at([Y.FOOD[0] + 1, Y.FOOD[1] + .6], 1.7, 'Set out the food', () => Y.did('fd', 1, 'Hoagies, pretzels, wooder ice', 'Nobody touch the roast pork till it’s dark.'));
      if (U1.li < 4) at(Y.POLES[U1.li], 2.6, `Put up light pole ${U1.li + 1} of 4`, () => Y.did('li', U1.li + 1));
      if (U1.wd < 4) Y.LOGS.forEach((q, i) => { if (!Y.logs || !Y.logs[i]) return; const p = Y.log(i); add(p.x, FriendKit.ground(p.x, p.z) ?? 0, p.z, 2.4, 'Pick up firewood', () => { if (!Y.logs[i]) return; Marks.rm(Y.logs[i].userData.mk); disposeTree(Y.logs[i]); Y.logs[i] = null; Y.did('wd', U1.wd + 1, `Firewood ${U1.wd} of 4`); }); });
      else if (!U1.fire) at(Y.FIRE, 2.4, 'Light the fire', () => Y.did('fire', 1, 'Fire’s going', 'Leo thanked the wood.'));
      if (U1.sp > 1 && U1.li > 3 && U1.fire && U1.fd) at(Y.GEN, 2.4, 'Pull the generator cord', () => Y.crank());
    }
    const A = Cast.a.find(a => a.key === 'w-leo' && a.m); if (A) add(A.x, A.gy, A.z - (S.st >= 2 ? .9 : 0), 2.7, 'Talk to Leo', () => Y.talk('leo'));
  },
  update(dt) { this.arrive(); if (!this.trail) return; this.t += dt; if (this.was !== this.live && !UI.fading) this.place(); if (this.fx && this.gap(Game.P, this.C) < 150) this.dance(); }
};
const _wc = new T3.Color('#ffcf90');
SideStories.parts.push(WoodsParty);
