/* streetlife.js: people doing right and wrong on the sidewalk. Crimes you can photograph and report for money (TipLine),
   bigots and the allies who stand up to them (Scenes, Allies), and two made-up clinics with protesters and volunteer escorts (Clinic).
   Shots is the list of things the camera can recognise besides landmarks. Progress is s10() (save.s10), shared with rivers.js, nightdump.js and headliners.js. */
'use strict';
const S10 = { fish: { n: {}, best: {}, total: 0 }, tips: { ev: [], sent: 0, paid: 0, grudge: 0 }, stand: 0, escort: {}, walked: 0, dump: {}, lotti: 0 };
SAVE0_EXTRA.s10 = JSON.parse(JSON.stringify(S10)); Game.save.s10 = JSON.parse(JSON.stringify(S10));
const s10 = () => {
  const S = Game.save, fill = (o, d) => { for (const k in d) if (o[k] === undefined || o[k] === null) o[k] = JSON.parse(JSON.stringify(d[k])); else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) fill(o[k], d[k]); return o; };
  if (!S.s10 || typeof S.s10 !== 'object') S.s10 = {};
  return fill(S.s10, S10);
};
const gap10 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const free10 = () => outside() && !Home.in && !Combat.on && !Final.on && !Miss.on && !Jobs.j && !UI.fading && !UI.open;
const mix10 = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* a walking person who belongs to a scene, not to the crowd */
const folk10 = (o = {}) => {
  const w = { ...whois({ plain: 1, ...o }), ...(o.w || {}) }, m = kitFriend({ h: w.h || 1, w, look: o.look, hand: o.hand });
  m.userData.walk(0); return m;
};
const PRIDE = ['#e8303a', '#f58a1f', '#f7d02c', '#2fa35a', '#2f6fd0', '#7a3fb0'];
const prideShirt = g => PRIDE.forEach((c, i) => g.box(0, 1.33 - i * .032, .128, .2, .032, .008, c));
/* move a person toward a point; returns how far is left */
function step10(A, x, z, sp, dt, stop = .2) {
  const dx = x - A.x, dz = z - A.z, d = Math.hypot(dx, dz); let v = 0;
  if (d > stop) { const q = { x: A.x + dx / d * Math.min(sp * dt, d), z: A.z + dz / d * Math.min(sp * dt, d), y: A.y }; collide(q, .3); v = Math.hypot(q.x - A.x, q.z - A.z) / Math.max(dt, .001); A.x = q.x; A.z = q.z; A.a += angDiff(A.a, Math.atan2(dx, dz)) * Math.min(1, dt * 8); }
  A.v = damp(A.v || 0, v, 8, dt); return d;
}
function pose10(A, dt, face) {
  if (face) A.a += angDiff(A.a, Math.atan2(face.x - A.x, face.z - A.z)) * Math.min(1, dt * 5);
  A.y = groundY(A.x, A.z, (A.y === undefined ? groundY(A.x, A.z) : A.y) + .6); A.m.position.set(A.x, A.y + .04, A.z); A.m.rotation.y = A.a; A.m.userData.walk(clamp((A.v || 0) / 3.2, 0, 1.5));
}
const shout10 = (A, t, c = '#fff') => { if (gap10(A, Game.P) < 26 && inView(A.x, A.z)) Game.popW(V3(A.x, A.y + 2.15, A.z), t, c); };

/* ---------------- what the camera can recognise ---------------- */
/* walls block a photo; cars don't, since you see over them */
const wall10 = (x, z, X, Z) => { const n = Math.ceil(Math.hypot(X - x, Z - z) / .7); for (let i = 1; i < n; i++) { const o = solidAt(lerp(x, X, i / n), lerp(z, Z, i / n), .05); if (o && !o.vehicle && o.tag !== 'prop' && o.tag !== 'car') return true; } return false; };
const Shots = {
  a: [], add(t) { this.a.push(t); return t; }, rm(t) { this.a = this.a.filter(q => q !== t); },
  /* everything in frame right now, best first. q is 1 to 3 stars, by how much of the picture it fills */
  seen() {
    if (!outside() || Home.in) return []; const cp = W.cam.getWorldPosition(V3()), out = [], k = Math.tan(W.cam.fov * Math.PI / 360);
    for (const t of this.a) {
      const p = t.at(); if (!p) continue; const d = p.distanceTo(cp); if (d > (t.r || 45) || d < 1) continue;
      const v = p.clone().project(W.cam); if (v.z > 1 || Math.abs(v.x) > .62 || Math.abs(v.y) > .7) continue;
      if (!t.big && wall10(cp.x, cp.z, lerp(cp.x, p.x, 1 - 1.7 / Math.max(d, 1.8)), lerp(cp.z, p.z, 1 - 1.7 / Math.max(d, 1.8)))) continue;
      const f = (t.h || 1.8) / (2 * d * k); out.push({ t, f, q: f > .5 ? 3 : f > .22 ? 2 : 1 });
    }
    return out.sort((a, b) => b.f - a.f);
  }
};
{
  const snap = Game.snap; Game.snap = function () {
    const hit = Shots.seen()[0]; snap.call(this); if (!hit) return; const cap = hit.t.shot(hit.q), grab = this.grab;
    this.grab = c => { grab.call(this, c); const b = $('pola').querySelector('b'); if (cap && b) b.textContent = cap; };
  };
  const finder = Game.finder; let mine = false; Game.finder = function () {
    const v = $('vf'), hit = this.cam && this.playing() ? Shots.seen()[0] : null; if (!hit && mine) { v.dataset.t = '~'; mine = false; } finder.call(this);
    if (hit) { mine = true; v.dataset.t = '~'; const t = hit.t.name() + ' ' + '★'.repeat(hit.q) + '☆'.repeat(3 - hit.q); if ($('vft').textContent !== t) $('vft').textContent = t; v.classList.add('lock'); }
  };
}

/* ---------------- the tip line ---------------- */
const CRIMES = {
  tag: { n: 'Vandal', pay: 35, t: 'Somebody’s spraying over a mural.', say: 'It’s ART. You wouldn’t get it.' },
  porch: { n: 'Porch pirate', pay: 45, t: 'That’s a lot of packages for one person.', say: 'These are mine! All nine addresses!' },
  smash: { n: 'Car break-in', pay: 60, t: 'Glass breaking, and no alarm.', say: 'I locked my keys in it! In all of them!', car: 'commuter' },
  cat: { n: 'Catalytic converter thief', pay: 80, t: 'A saw, running, under a parked car.', say: 'I’m a mechanic. A night mechanic. In the day.', car: 'pip' },
  tires: { n: 'Tire dumper', pay: 70, t: 'Somebody’s rolling tires out onto the sidewalk.', say: 'They fell off. All of ’em. Neatly.' }
};
EN.suspect = { ...EN.fan, name: 'Angry Suspect', hp: 46, spd: 2.3, dmg: 8, cash: 6, h: 1.85, mk(P) { const m = folk10({ body: 'm', w: { shirt: '#2b2f38', pants: '#22252c', long: true, top: 'beanie', x: ['hood'] } }); P.body = m; P.walk = m.userData.walk; return [m]; } };
const TipLine = {
  add(k, n, pay, q, where) { const T = s10().tips; const e = { k, n, pay, q, w: where }; T.ev.push(e); if (T.ev.length > 12) T.ev.shift(); Game.store(); return e; },
  worth: e => Math.round(e.pay * [0, .6, 1, 1.6][e.q] || 0),
  send() {
    const T = s10().tips, n = T.ev.length; if (!n) return 0; const sum = T.ev.reduce((a, e) => a + this.worth(e), 0); T.ev = []; T.sent += n; T.paid += sum; T.grudge += n;
    Game.earn(sum, n > 1 ? `${n} anonymous tips` : 'Anonymous tip'); Snd.play('win'); Scenes.reported(); Game.store();
    if (T.grudge >= 4) { T.grudge = 0; this.fuse = rnd(50, 110); } return sum;
  },
  open(back) {
    const T = s10().tips, sum = T.ev.reduce((a, e) => a + this.worth(e), 0);
    UI.card(`<h2>Tip line</h2><p class="lead">Anonymous. Mostly.</p><p>See a crime? Press <b>C</b>, get them in the frame, click. A clear, close picture pays more. Then send it from here.</p><div class="list">${T.ev.map(e => `<div class="tip10"><span><b>${esc(e.n)}</b><br><small>${esc(e.w)} · ${'★'.repeat(e.q)}${'☆'.repeat(3 - e.q)}</small></span><em>${$n(this.worth(e))}</em></div>`).join('') || '<p class="dim">No evidence on this phone yet.</p>'}</div><p class="dim">${T.sent} tip${T.sent === 1 ? '' : 's'} sent · ${$n(T.paid)} paid. Tell on enough people and they start to wonder who’s talking.</p><div class="row">${T.ev.length ? `<button class="big" id="tp">Send ${T.ev.length === 1 ? 'it' : 'them'}: ${$n(sum)}</button>` : ''}<button id="mx">${back ? 'Back' : 'Close'}</button></div>`);
    $('mx').onclick = () => back ? back() : UI.card(null); if ($('tp')) $('tp').onclick = () => { this.send(); this.open(back); };
  },
  fuse: 0, update(dt) { if (!(this.fuse > 0) || !free10() || Heat.n || Game.veh) return; this.fuse -= dt; if (this.fuse > 0) return; this.fuse = 0; UI.toast('“You the one with the camera?”', 'Somebody figured out who’s been talking.', 3.4); Snd.play('alarm'); Game.streetFight(['suspect', 'suspect', 'suspect'], { max: 3, onWin: () => { Game.earn(20, 'Nobody saw anything'); Snd.play('crowd'); } }); }
};

/* ---------------- one small scene at a time, near you ---------------- */
const HATE = [
  { v: { seed: 41, body: 'f', w: { top: 'hijab', long: true } }, l: ['Go back where you came from!', 'You don’t belong on this block!'], a: 'I came from Seventh Street.' },
  { v: { seed: 88, body: 'm', w: { shirt: '#e86aa8', top: 'crop' } }, l: ['Not in MY neighborhood!', 'Nobody wants your kind here!'], a: 'I’ve lived here longer than you have.' },
  { v: { seed: 133, body: 'f', w: { shirt: '#7ac8f0', acc: '#f5a8c8', top: 'long' } }, l: ['We don’t want you people here!', 'Look at you! Look at you!'], a: 'I’m just trying to get to work.' },
  { v: { seed: 176, body: 'm', skin: '#6a4029', w: { top: 'braids' } }, l: ['I’m calling somebody about you!', 'What are you even doing here?'], a: 'Waiting for the bus. Like everybody.' },
  { v: { seed: 219, body: 'h', w: { shirt: '#2f8f5a', x: ['pack'] } }, l: ['Speak English!', 'This is America!'], a: 'I speak three languages. You’re struggling with one.' }
];
const Scenes = {
  on: null, t: 45, last: '', note: '',
  /* a clear bit of sidewalk within reach, on a street with room */
  spot(P, near = 30, far = 62) {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * TAU, d = rnd(near, far), q = { ...roadAt(P.x + Math.cos(a) * d, P.z + Math.sin(a) * d, 24) }; if (!q.r || q.r.c < 2 || q.r.c > 5 || q.r.bfb || q.r.len < 34 || q.r.lifted && q.r.lifted(q.s)) continue;
      const s = clamp(q.s, 10, q.r.len - 10), p = q.r.pos(s, q.sd * (q.r.w + 1.25)), ang = q.r.ang(s), y = groundY(p.x, p.z), bad = u => { const v = q.r.pos(s + u, q.sd * (q.r.w + 1.25)); const o = roadAt(v.x, v.z, 12, q.r.i); return isWater(v.x, v.z) || cutAt(v.x, v.z, .5) || solidAt(v.x, v.z, .4) || o && o.d < o.r.w + .4 || Math.abs(groundY(v.x, v.z) - y) > .8; };
      if (Math.hypot(p.x - P.x, p.z - P.z) < 16 || bad(0) || bad(1.7) || bad(-1.7)) continue;
      return { x: p.x, z: p.z, y, r: q.r, s, sd: q.sd, ang, out: ang + (q.sd > 0 ? Math.PI / 2 : -Math.PI / 2), hood: hoodAt(p.x, p.z).n || 'Philadelphia', st: q.r.n || 'the street' };
    }
    return null;
  },
  person(E, u, o, face) { const p = E.p.r.pos(E.p.s + u, E.p.sd * (E.p.r.w + 1.25)), A = { x: p.x, z: p.z, a: face === undefined ? E.p.out : face, v: 0, m: folk10(o) }; W.city.add(A.m); E.ppl.push(A); pose10(A, 0); return A; },
  start(kind, k, p) {
    if (this.on) this.end(); p = p || this.spot(Game.P); if (!p) return null; const E = this.on = { kind, k, p, ppl: [], props: [], cols: [], t: 0, life: 150, x: p.x, z: p.z, done: 0 };
    kind === 'crime' ? this.crime(E) : this.hate(E); return E;
  },
  crime(E) {
    const D = E.D = CRIMES[E.k = E.k || pick(Object.keys(CRIMES).filter(k => k !== this.last))], p = E.p, G = new T3.Group(), g = new GB(); this.last = E.k;
    E.A = this.person(E, 0, { body: pick(['m', 'm', 'f']), w: { shirt: pick(['#23262e', '#3a2f2a', '#2c3a30', '#5a2430']), pants: '#1f2229', long: true, x: ['hood'], top: 'beanie' }, hand: h => { if (E.k === 'tag') { h.cyl(.27, .82, .09, .035, .17, '#e8303a'); h.cyl(.27, .99, .09, .018, .03, '#f4f1ea'); } else if (E.k === 'smash') h.rod(V3(.27, .84, .09), V3(.3, .9, .62), .03, '#8a8f96'); else if (E.k === 'cat') { h.box(.27, .84, .14, .08, .16, .3, '#e8901a'); h.box(.27, .84, .42, .012, .09, .34, '#c9ced4'); } } });
    const back = E.k === 'tag' ? E.p.out + Math.PI : E.k === 'porch' || E.k === 'tires' ? E.p.ang : E.p.out; E.A.home = back; E.A.a = back;
    if (E.k === 'tag') { const c = '#c98a6a'; g.bx(0, 0, -.95, 3.2, 2.5, .16, c); ['#2f8f8a', '#f0b23a', '#d94f5a', '#3f5fae'].forEach((q, i) => g.box(-1.1 + i * .72, 1.3 + (i % 2) * .4, -.86, .7, .7, .02, q, { rz: .78 })); g.box(.2, 1.2, -.84, 1.9, .12, .04, '#16181d', { rz: .24 }); g.box(.1, 1.45, -.84, 1.5, .12, .04, '#16181d', { rz: -.3 }); }
    if (E.k === 'porch') [[.95, 0, .62], [1.5, 0, .5], [1.05, .62, .48], [1.9, .02, .4], [1.5, .5, .36]].forEach(([x, y, s], i) => { g.bx(x, y, (i % 3 - 1) * .3, s, s, s, '#b98d5a'); g.box(x, y + s + .004, (i % 3 - 1) * .3, .08, .01, s, '#e6d9b8'); });
    if (E.k === 'tires') for (let i = 0; i < 7; i++) g.add('torus', 1.1 + (i / 4 | 0) * .85, .14 + (i % 4) * .24, 0, .36, .36, 1.1, '#1b1c1f', { rx: Math.PI / 2 });
    G.add(g.mesh()); G.position.set(p.x, p.y + .02, p.z); G.rotation.y = p.out; W.city.add(G); E.props.push(G);
    if (D.car) { const q = p.r.pos(p.s, p.sd * (p.r.w - .95)), m = lightsOff(motorMesh(D.car, pick(MOTORS[D.car].cols))), y = groundY(q.x, q.z); m.position.set(q.x, y + .03, q.z); m.rotation.y = p.ang + (p.sd > 0 ? Math.PI : 0); W.city.add(m); E.props.push(m); E.cols.push(addVehicleCol(q.x, y, q.z, m.rotation.y, MOTORS[D.car].k, 'near')); }
    E.shot = Shots.add({ name: () => D.n, r: 46, at: () => E.A && !E.gone ? V3(E.A.x, E.A.y + 1.1, E.A.z) : null, shot: q => this.caught(E, q) });
  },
  hate(E) {
    const D = E.D = HATE[E.k === undefined ? Math.floor(Math.random() * HATE.length) : E.k], a = E.p.ang;
    E.V = this.person(E, .85, D.v, a + Math.PI); E.A = this.person(E, -.85, { seed: 900 + Math.floor(Math.random() * 90), body: pick(['m', 'm', 'f']), w: { shirt: pick(['#6a6f58', '#7a4a3a', '#4f5a70']), pants: '#4a4636', long: true } }, a);
    if (Math.random() < .55 || s10().stand >= 3) { E.B = this.person(E, 5.4, { seed: 300 + Math.floor(Math.random() * 90), w: { shirt: '#f4f1ea', long: false, x: [] }, look: prideShirt }, a + Math.PI); E.B.x0 = E.B.x; }
    E.shot = Shots.add({ name: () => 'Harassment', r: 46, at: () => E.A && !E.gone && !E.done ? V3(E.A.x, E.A.y + 1.1, E.A.z) : null, shot: q => { if (!E.ev) { E.ev = TipLine.add('hate', 'Harassment, on camera', 65, q, E.p.st + ', ' + E.p.hood); UI.toast('Evidence saved', 'Phone (Y) → Tip line. They could still use a hand right now.', 4); } else E.ev.q = Math.max(E.ev.q, q); return 'Harassment on ' + E.p.st; } });
  },
  caught(E, q) {
    const D = E.D, first = !E.ev; if (first) E.ev = TipLine.add(E.k, D.n, D.pay, q, E.p.st + ', ' + E.p.hood); else E.ev.q = Math.max(E.ev.q, q);
    if (first) { UI.toast('Evidence saved', 'Phone (Y) → Tip line to turn them in.', 4); Snd.play('good'); }
    if (!E.made && gap10(Game.P, E.A) < 13 && Math.random() < .55) { E.made = 1; E.fuse = .9; } return `${D.n}, ${E.p.st}`;
  },
  reported() { const E = this.on; if (E && E.ev && !E.gone && E.kind === 'crime') { E.bye = 1; UI.toast('A patrol car’s two blocks out', `The ${E.D.n.toLowerCase()} just heard it too.`, 3.4); } },
  /* ---- stepping in ---- */
  stand(E) {
    const who = E.V, n = s10().stand; Talk.run('The person being yelled at', [`${E.D.a}`, '(He’s still going. What do you do?)'], null, mix10([
      ['Ignore him. Ask them about their day', () => this.settle(E, 'You talk about the weather, loudly and pleasantly. With nobody to yell at, he runs down like a toy.')],
      ['“Walk away, man.”', () => { if (Math.random() < .5) this.settle(E, 'He looks at you. He looks at the whole block looking at him. He goes.'); else { UI.say('Bigot', 'Oh, you want some too?'); this.hide(E.A); E.fight = 1; Game.streetFight(['suspect'], { max: 1, onWin: () => this.settle(E, 'He picked the wrong corner.'), onLose: () => this.end() }); } }],
      ...(E.B || n >= 3 ? [['Wave the neighbors over', () => { E.call = 1; this.settle(E, 'Three people cross the street and just stand there with you. That’s all it takes.'); }]] : [])
    ]));
  },
  hide(A) { if (A && A.m) A.m.visible = false; },
  settle(E, t) {
    if (E.done) return; E.done = 1; E.t = 0; E.life = 14; const S = s10(); S.stand++; Game.heal(20, true); Game.addBoo(25); Snd.play('crowd'); UI.toast('You stood with them', t, 5); setTimeout(() => { if (this.on === E) shout10(E.V, 'Thank you. For real.', '#9affc8'); }, 1300);
    if (S.stand === 3) setTimeout(() => UI.toast('The block’s got your back', 'Allies now step in once per street fight and stop everybody cold for a moment.', 6), 5200); Game.store();
  },
  update(dt, P) {
    const E = this.on; if (!E) {
      if (!free10() || Heat.n) return; this.t -= dt; if (this.t > 0) return; this.t = 12; if (Clinic.near(P, 60) || Allies.near(P, 40)) return; const k = Math.random() < .72 ? 'crime' : 'hate', q = this.start(k); if (!q) return; this.t = rnd(75, 150);
      if (!Game.veh && !(this.told > U.time.value)) { this.told = U.time.value + 240; UI.toast(k === 'crime' ? q.D.t : 'Somebody’s getting yelled at', k === 'crime' ? 'Look around. C for the camera.' : 'Look around. You could step in.', 4); } return;
    }
    E.t += dt; const far = gap10(P, E); if (far > 130 || E.t > E.life && far > 30 || E.t > E.life * 2 || E.gone && E.t > 9) { this.end(); return; }
    const T = U.time.value, A = E.A; for (const q of E.ppl) q.v = damp(q.v || 0, 0, 8, dt);
    if (E.kind === 'crime') {
      if (E.fuse > 0) E.fuse -= dt;
      if (E.made === 1 && !(E.fuse > 0) && !UI.open && !E.bye) { E.made = 2; Game.cam = false; UI.say(E.D.n, E.D.say); if (Math.random() < .5 && !Miss.on && !Combat.on && !Game.veh) { this.hide(A); E.gone = 1; E.t = 0; Shots.rm(E.shot); UI.toast('They saw the flash', 'And they are not running away.', 2.6); Snd.play('alarm'); Game.streetFight(['suspect'], { max: 1, onWin: () => Game.earn(10, 'Dropped it on the way down') }); return; } E.bye = 1; }
      if (E.bye) { if (!E.gone) { E.gone = 1; E.t = 0; E.run = { x: A.x + (A.x - P.x) / (far || 1) * 60, z: A.z + (A.z - P.z) / (far || 1) * 60 }; } step10(A, E.run.x, E.run.z, 5.2, dt); pose10(A, dt); return; }
      A.a = A.home + Math.sin(T * 2.3) * .22; pose10(A, 0); A.m.position.y += E.k === 'cat' ? -.5 : 0; if ((E.fx = (E.fx || 0) - dt) < 0 && far < 40) { E.fx = rnd(.5, 1.3); if (E.k === 'cat') { Snd.nz(.35, 2600, { v: .05, to: 1900 }); FX8.emit(4, V3(A.x, A.y + .5, A.z), { c: '#ffc46a', sp: 4, life: .4, s: .05, g: 9 }); } if (E.k === 'tag') Snd.nz(.3, 4200, { v: .03 }); if (E.k === 'smash') Snd.nz(.12, 3400, { v: .06 }); }
      return;
    }
    if (E.fight && Combat.on) return;
    if (E.done) { if (!E.fight) { const b = E.p.r.pos(clamp(E.p.s - 60, 0, E.p.r.len), E.p.sd * (E.p.r.w + 1.25)); step10(A, b.x, b.z, 2.7, dt); pose10(A, dt); } pose10(E.V, dt, P); } else { pose10(A, dt, E.V); pose10(E.V, dt, far < 4 ? P : A); if ((E.fx = (E.fx || 0) - dt) < 0 && far < 24) { E.fx = rnd(2.6, 4); shout10(A, pick(E.D.l), '#ff9a8a'); } }
    if (E.B) { const near = E.done || far < 8; if (near) step10(E.B, E.V.x + Math.cos(E.p.ang) * .2 + Math.sin(E.p.ang) * 1.3, E.V.z - Math.sin(E.p.ang) * .2 + Math.cos(E.p.ang) * 1.3, 1.7, dt, .3); pose10(E.B, dt, E.V); if (far < 8 && !E.bs) { E.bs = 1; shout10(E.B, 'I’m with you. Both of you.', '#9affc8'); } }
  },
  end() { const E = this.on; if (!E) return; this.on = null; if (E.shot) Shots.rm(E.shot); E.ppl.forEach(A => disposeTree(A.m)); E.props.forEach(disposeTree); E.cols.forEach(rmCol); }
};
/* once per street fight, after three times standing up for somebody */
{ const st = Combat.start; Combat.start = function (...a) { st.apply(this, a); this.ally10 = 0; }; }

/* ---------------- tables where allies set up ---------------- */
const Allies = {
  a: [], where: [['Gayborhood', 39.9478, -75.1620, /12th|13th|Locust|Spruce/], ['Baltimore Avenue', 39.9485, -75.2170, /Baltimore|45th|47th/], ['Fishtown', 39.9722, -75.1290, /Girard|Frankford|Susquehanna/]],
  near(P, r) { return this.a.some(q => gap10(q, P) < r); },
  init() {
    this.where.forEach(([hood, la, lo, re], i) => {
      const q = siteOnRoad(la, lo, 5, 2.4, re); if (!q) return; const G = new T3.Group(), g = new GB(); g.bx(0, .74, -1, 2.6, .06, .8, '#f4f1ea'); for (const x of [-1.2, 1.2]) for (const z of [-1.3, -.7]) g.bx(x, 0, z, .06, .74, .06, '#8a8f96'); PRIDE.forEach((c, k) => g.box(0, .7 - k * .09, -.585, 2.6, .09, .012, c));
      for (let k = 0; k < 4; k++) g.bx(-.9 + k * .3, .8, -1.05, .2, .26, .2, ['#5cb8e8', '#e8a83a', '#6fbf6a', '#d96a8a'][k]); for (const x of [-1.5, 1.5]) g.cyl(x, 0, -1.7, .035, 2.7, '#d8dce0'); G.add(g.mesh());
      const s = panel(signTex('YOU BELONG HERE', { bg: '#24304a', ink: '#fff', center: true, w: 512, h: 96 }), 3, .56, .6, { double: true }); s.position.set(0, 2.4, -1.7); G.add(s);
      const ppl = [-.6, .7].map((x, k) => { const m = folk10({ seed: 510 + i * 31 + k * 13, body: k ? 'm' : 'f', w: { shirt: '#f4f1ea', x: [] }, look: prideShirt }); m.position.set(x, .05, -1.75); G.add(m); return m; });
      const P = addPlace({ ...q, G, w: 4, d: 2.4, cols: [[0, -1, 1.3, .4]], B: { staff: [], mark: [0, .6] }, shop: 1, npcs: [] }), at = L2W(P, 0, .5); this.a.push({ P, ppl, hood, x: at.x, z: at.z });
    });
  },
  talk(q) {
    const S = s10(), cd = (Game.save.stats.time || 0) < (this.cd || 0); Talk.run('Ally at the table', [pick(['Water, granola bars, a phone charger, and somebody to walk you home. No forms.', 'We’re here every day. Somebody has to be boring and reliable.', 'You see somebody getting hassled, you don’t need a speech. Just go stand next to them.']), S.stand ? `Word is you’ve stood up for ${S.stand} ${S.stand === 1 ? 'person' : 'people'} already.` : 'It gets easier after the first time.'], () => { if (cd) { UI.toast('You’re all set', 'Leave some for the next person.', 2); return; } this.cd = (Game.save.stats.time || 0) + 240; Game.heal(40); Game.save.ice = Math.min(Game.maxIce(), Game.save.ice + 1); UI.hud(); UI.toast('Snack, water, and a water ice', '“Come back whenever.”', 3); });
  },
  update(dt) { if (!Combat.on || !Combat.B.street || Combat.ally10 || s10().stand < 3) return; if (Combat.t < 5 || !Combat.list.some(e => !e.dead) || Under()) return; Combat.ally10 = 1; for (const e of Combat.list) if (!e.dead) e.stun = Math.max(e.stun || 0, e.boss ? 1 : 2.8); Snd.play('crowd'); UI.toast('Your people showed up', '“Leave them ALONE!” Everybody freezes for a second.', 2.8); }
};

/* ---------------- the clinics: made-up names, made-up addresses ---------------- */
const CLINICS = {
  callowhill: { n: 'Callowhill Women’s Health', hood: 'Callowhill', ll: [39.9612, -75.1560, /Spring Garden|Callowhill|11th|12th/], c: '#c9b9a4' },
  spruce: { n: 'Spruce Hill Family Clinic', hood: 'Spruce Hill', ll: [39.9530, -75.2130, /Chestnut|Walnut|Spruce|Locust/], c: '#a8705a' }
};
const SIGNS10 = ['CHOOSE LIFE', 'PRAY WITH US', 'LET US HELP', 'LIFE IS SACRED', 'THERE IS HOPE', 'STOP ABORTION'];
const Clinic = {
  near(P, r) { return Object.values(CLINICS).some(C => C.x !== undefined && gap10(C, P) < r); },
  open: () => W.day > .27 && W.day < .8,
  init() {
    for (const id in CLINICS) {
      const C = CLINICS[id], w = 13, d = 9, q = siteOnRoad(C.ll[0], C.ll[1], w, d, C.ll[2]); if (!q) continue; const G = new T3.Group(), g = new GB(), z = -.9;
      g.bx(0, 0, z - 4, w - .4, 7.4, 8, C.c); g.bx(0, 7.4, z - 4, w, .4, 8.3, '#5a564e'); g.bx(0, 0, z + .02, w - .3, .7, .1, '#6d6a62'); g.bx(0, .02, z + .08, 2, 2.7, .1, '#dfe6e8'); g.box(0, 1.4, z + .14, 1.7, 2.4, .03, '#5f8790', { glow: .25 }); g.box(0, 1.4, z + .17, .06, 2.4, .02, '#dfe6e8');
      for (const x of [-4.4, 4.4]) { g.box(x, 1.75, z + .05, 2.8, 1.9, .08, '#e8e2d6'); g.box(x, 1.75, z + .1, 2.6, 1.7, .03, '#8fb0b4', { glow: .3 }); } for (const x of [-4.4, 0, 4.4]) { g.box(x, 5.5, z + .05, 1.9, 1.6, .08, '#e8e2d6'); g.box(x, 5.5, z + .1, 1.7, 1.4, .03, '#5a6f78', { glow: .2 }); }
      g.box(0, 3.05, z + .6, 3, .14, 1.4, '#2f7f86'); for (const x of [-1.35, 1.35]) g.cyl(x, 0, z + 1.15, .05, 3, '#c9ced4'); /* the line protesters stay behind */ for (const x of [-2.6, 2.6]) g.box(x, .035, 1, .12, .012, 2.4, '#f0c02a'); G.add(g.mesh());
      const s = panel(signTex(C.n.toUpperCase(), { bg: '#2f7f86', ink: '#fff', center: true, w: 1024, h: 112 }), 7.2, .8, .7); s.position.set(0, 3.8, z + .12); G.add(s); const s2 = panel(signTex('ESCORTS WELCOME YOU', { bg: '#f4f1ea', ink: '#b03a78', center: true, w: 512, h: 96 }), 1.9, .36, .5); s2.position.set(-2.05, 1.7, z + .16); G.add(s2);
      C.P = addPlace({ ...q, G, w, d, cols: [[0, z - 4, (w - .4) / 2, 4]], B: { staff: [], mark: [0, 1] }, shop: 1, npcs: [] }); const p = L2W(C.P, 0, .5); C.x = p.x; C.z = p.z; C.id = id; C.r = ROADS[q.r]; C.s = q.s; C.sd = q.sd;
    }
  },
  at(C, x, z) { return L2W(C.P, x, z); },
  make(C) {
    C.ppl = []; const add = (kind, x, z, o) => { const p = this.at(C, x, z), A = { kind, x: p.x, z: p.z, hx: p.x, hz: p.z, a: C.P.ry, v: 0, m: folk10(o), t: rnd(0, 6) }; W.city.add(A.m); C.ppl.push(A); return A; };
    [[-4.2, 1.9], [-5.3, 1.6], [-6.5, 1.95], [4.1, 1.9], [5.2, 1.6], [6.6, 1.95]].forEach(([x, z], i) => { const A = add('protest', x, z, { seed: 700 + i * 23 + C.id.length, hand: g => { if (i % 3 !== 1) g.rod(V3(.27, .8, .1), V3(.27, 2, .1), .018, '#a8845a'); } }); A.bold = i % 2 === 0; if (i % 3 !== 1) { const s = panel(signTex(SIGNS10[i], { bg: '#f6f3ea', ink: i % 2 ? '#1f3a6b' : '#8a1f2a', center: true, w: 256, h: 160 }), .8, .5, .25, { double: true }); s.position.set(.27, 2.2, .1); A.m.add(s); } });
    const vest = g => { g.box(0, 1.2, .128, .3, .44, .012, '#e84a9a'); g.box(0, 1.2, -.13, .3, .44, .012, '#e84a9a'); g.box(0, 1.24, .137, .22, .06, .006, '#fff'); };
    [[-1.55, 1], [1.6, .9]].forEach(([x, z], i) => add('escort', x, z, { seed: 820 + i * 17, body: i ? 'm' : 'f', look: vest }));
  },
  drop(C) { if (C.ppl) C.ppl.forEach(A => disposeTree(A.m)); C.ppl = null; },
  LINE: ['We’re praying for you!', 'You don’t have to do this!', 'Please, just take a pamphlet!', 'Talk to us first!', 'There are other options!', 'Shame!'],
  update(dt, P) {
    for (const id in CLINICS) {
      const C = CLINICS[id]; if (!C.P) continue; const d = gap10(C, P), on = this.open() || this.job && this.job.C === C; if (C.ppl && (d > 130 || !on)) this.drop(C); else if (!C.ppl && d < 100 && on) this.make(C); if (!C.ppl) continue;
      const J = this.job && this.job.C === C && this.job.A ? this.job : null;
      for (const A of C.ppl) {
        A.t -= dt; let face = P; if (A.kind === 'protest') { const pt = J && J.A; if (pt) face = pt; if (pt && A.bold && gap10(pt, C) < 24 && !J.in) { const D = this.side(C, pt), gx = pt.x + (A.hx - pt.x) * .0, gz = pt.z + (A.hz - pt.z) * .0, L = gap10(A, pt); /* nobody crosses the painted line at the door */ const me = this.local(C, A); if (L > 1.5 && Math.abs(D) < 26 && !(Math.abs(me.x) < 3 && L < 3)) step10(A, gx, gz, 1.55, dt, 1.4); else A.v = damp(A.v, 0, 8, dt); } else if (gap10(A, { x: A.hx, z: A.hz }) > .4) step10(A, A.hx, A.hz, 1.5, dt); else A.v = damp(A.v, 0, 8, dt); if (A.t < 0) { A.t = rnd(6, 16); if (pt && !J.in || d < 14 && Math.random() < .4) shout10(A, pick(this.LINE), '#f0dcb0'); } }
        pose10(A, dt, A.v > .3 ? null : d < 30 ? face : null); A.m.position.y += A.kind === 'protest' ? Math.abs(Math.sin(U.time.value * 1.7 + A.hx)) * .02 : 0;
      }
    }
    if (this.job) this.walk(dt, P);
  },
  local(C, A) { const dx = A.x - C.P.x, dz = A.z - C.P.z, c = Math.cos(C.P.ry), s = Math.sin(C.P.ry); return { x: dx * c - dz * s, z: dx * s + dz * c }; }, side(C, A) { return this.local(C, A).x; },
  /* ---- escorting ---- */
  ask(C) {
    const S = s10(); UI.card(`<h2>${esc(C.n)}</h2><p class="lead">Volunteer escorts · ${esc(C.hood)}</p><p>Three patients are on their way. Meet each one down the block and walk them to the door.</p><p><b>Stay beside them.</b> When somebody comes up to shout, put yourself in between. If their nerve runs out, they go home.</p><p class="dim">Escorts don’t argue, don’t touch anybody, and don’t ask why a patient is here.${S.walked ? ` You’ve walked ${S.walked} people in.` : ''}</p><div class="row"><button class="big" id="ok">Put on the vest</button><button id="mx">Not now</button></div>`);
    $('mx').onclick = () => UI.card(null); $('ok').onclick = () => { UI.card(null); this.start(C); };
  },
  start(C) {
    if (Miss.busy() || Combat.on) return; if (Game.veh) Drive.off(1); this.job = { C, n: 0, won: 0, A: null };
    Miss.start({ n: 'Clinic escort', color: '#ff7ab8', nocar: 1, txt: '', upd: () => { if (gap10(Game.P, C) > 95) { Miss.fail('You left the block.'); return false; } }, off: () => { const J = this.job; if (J && J.A) disposeTree(J.A.m); this.job = null; }, fail: w => UI.toast('Escort shift over', (w || '') + ' Come back any time.', 4) }); this.next();
  },
  next() {
    const J = this.job, C = J.C; if (J.A) { disposeTree(J.A.m); J.A = null; } if (J.n >= 3) { this.finish(); return; } J.n++; J.in = 0; const k = J.n % 2 ? 1 : -1; let q = null;
    for (const e of [k, -k]) { for (let u = 27; u >= 13 && !q; u -= 2) { const s = C.s + e * u; if (s < 3 || s > C.r.len - 3) continue; const p = C.r.pos(s, C.sd * (C.r.w + 1.2)), o = roadAt(p.x, p.z, 12, C.r.i); if (solidAt(p.x, p.z, .45) || o && o.d < o.r.w + .3 || isWater(p.x, p.z)) continue; q = p; } if (q) break; } q = q || this.at(C, k * 6, 1);
    const seed = Math.floor(Math.random() * 1e5); J.A = { x: q.x, z: q.z, a: C.P.ry, v: 0, nerve: 100, with: 0, m: folk10({ seed, body: pick(['f', 'f', 'f', 'h']) }) }; W.city.add(J.A.m); pose10(J.A, 0);
    Miss.go({ n: 'Patient', txt: `Patient ${J.n} of 3: go meet them`, x: q.x, z: q.z, r: 2.6, quiet: J.n > 1, fn: () => { if (this.job !== J) return; J.A.with = 1; UI.say('Patient', pick(['Oh, thank God. I saw the signs and almost turned around.', 'Are you the escort? Okay. Okay. Let’s go.', 'Can we just… talk about anything else?'])); const p = this.at(C, 0, .4); Game.save.wp = { x: p.x, z: p.z, n: 'The clinic door', job: 1 }; Game.reguide(); } });
  },
  walk(dt, P) {
    const J = this.job, A = J.A, M = Miss.on; if (!A || !M) return; if (!A.with) { pose10(A, dt, P); return; } const C = J.C, door = this.at(C, 0, .1), dd = gap10(A, door);
    if (J.in) { step10(A, door.x, door.z, 1.9, dt, .3); pose10(A, dt); J.in += dt; if (J.in > 1.6 || dd < .5) { J.won++; s10().walked++; Snd.play('good'); UI.toast('They’re in', J.n < 3 ? 'Next one’s coming up the block.' : 'That’s everybody.', 2.4); this.next(); } return; }
    const L = gap10(A, P); if (L > 1.3 && L < 16) step10(A, P.x, P.z, A.nerve < 35 ? 1.7 : 2.5, dt, 1.2); else A.v = damp(A.v, 0, 8, dt); pose10(A, dt, L < 1.4 ? door : null); let push = 0;
    for (const q of C.ppl || []) if (q.kind === 'protest') { const d = gap10(q, A); if (d > 3.4) continue; const a = Math.atan2(q.x - A.x, q.z - A.z), b = Math.atan2(P.x - A.x, P.z - A.z); if (!(L < 2.1 && Math.abs(angDiff(a, b)) < 1.05)) push++; }
    A.nerve = clamp(A.nerve + (push ? -push * 8 : L < 4 ? 5 : -2) * dt, 0, 100); M.bar = A.nerve / 100; M.txt = push ? 'Get between them' : L > 6 ? 'Stay close to them' : `Patient ${J.n} of 3: to the door`;
    if (A.nerve <= 0) { UI.say('Patient', 'I can’t. Not today. I’m sorry.'); UI.toast('They went home', 'It happens. Next one’s on the way.', 3); this.next(); return; } if (dd < 2.6) { J.in = .01; M.bar = null; }
  },
  finish() { const J = this.job, n = J.won, C = J.C, S = s10(), best = S.escort[C.id] || 0, first = !best; Miss.end(); S.escort[C.id] = Math.max(best, n); if (n) { Snd.play('win'); Game.earn(n * 20 + (first ? 40 : 0), 'Somebody left the escorts an envelope'); Game.heal(20, true); S.stand++; } UI.toast(`${n} of 3 walked in`, n === 3 ? '“You’re good at this. Tomorrow, same time?”' : 'Every one of them counts.', 5); Game.store(); }
};

PLACEHOOK.push(() => { Allies.init(); Clinic.init(); });
INTER.push((add, a, m, P) => {
  if (m !== 'street' || Under() || Home.in || Combat.on || Game.veh) return; const E = Scenes.on; if (E && E.kind === 'hate' && !E.done && !Miss.on) add(E.V.x, E.V.z, 4.2, 'Step in', () => Scenes.stand(E), -1);
  if (!Miss.on) { for (const q of Allies.a) add(q.x, q.z, 2.6, 'Talk to the people at the table', () => Allies.talk(q)); for (const id in CLINICS) { const C = CLINICS[id]; if (C.ppl) add(C.x, C.z, 3.2, 'Volunteer as an escort', () => Clinic.ask(C), -.5); } }
});
{
  const st = Game.street; Game.street = function (dt) { st.call(this, dt); if (this.mode !== 'street') return; const P = this.P; if (Under()) { if (Scenes.on) Scenes.end(); return; } Scenes.update(dt, P); Clinic.update(dt, P); TipLine.update(dt); Allies.update(dt); };
  /* off the street nothing here is running, so nothing may stay behind */
  const sp = Game.setSpace; Game.setSpace = function (...a) { if (this.mode !== 'street' && Scenes.on) Scenes.end(); return sp.apply(this, a); };
}
