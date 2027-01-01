/* sick-city.js: catching things, spreading them and getting over them on the 1:1 map.

   The diseases, medicines and vaccines are diseases.js, the rules the first game's. Here
   is what they touch in this city: the people of crowd.js, food from bag.js, parks and
   rivers of ground-cover.js, floods of disasters-city.js, and the walk-in clinics, which
   are inside six real pharmacies (CLINICS, stores.js) behind the real door.

   Your own illnesses are in Game.save.sick (read it with Sick.me()), a pedestrian's is p.ill.
   Quests: Sick.add(id, def) for a disease of their own, Sick.outbreak({...}) for a sick
   neighborhood, Sick.on(fn) to hear about it. See docs/diseases.md. */
'use strict';
const Sick = (() => {
  const P = Game.P, K = FriendKit, RATES = { off: 0, rare: .4, normal: 1, often: 2.6 }, REST = 300, EASE = 150, NEAR = 2.4, NAME = 'Get Well Walk-In Clinic';
  const FEEL = { cough: '*cough*', sneeze: 'ACHOO!', vomit: '*hurl*', itch: '*scratch*', swell: 'My jaw…', fever: 'So hot…', cramp: 'Ow, my gut', spots: '*scratch*', yellow: '…' };
  /* the pharmacies nearest to the first game's six clinics that have a room behind the door: [hood, name on the sign, x, z] */
  const CLINICS = [['Washington Square', 'CVS Pharmacy', 1124, 877], ['South Broad', 'CityCare Pharmacy', -776, 3026], ['University City', 'CVS Pharmacy', -3208, -204],
    ['Tioga', 'Rite Aid', -235, -5674], ['Upper Darby', 'Rite Aid', -10727, -921], ['Northeast', 'CVS Pharmacy', 8549, -9117]];
  const num = (v, lo, hi, or) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or, now = () => Game.save.stats.time || 0, roll = p => Math.random() < p, hp = () => Hero.stat('health');

  /* ---------------- the save ---------------- */
  function clean(v) {
    const s = {}, obj = k => v?.[k] && typeof v[k] === 'object' && !Array.isArray(v[k]) ? v[k] : {}, keep = (k, from, f) => { const o = obj(k), r = s[k] = {}; for (const id in o) if (Object.hasOwn(from, id)) { const q = f(o[id], id); if (q) r[id] = q; } };
    s.rate = Object.hasOwn(RATES, v?.rate) ? v.rate : 'normal';
    keep('have', ILL, (h, id) => h && typeof h === 'object' && { inc: num(h.inc, 0, 1e4, 0), left: num(h.left, 0, 1e4, ILL[id].last), t: num(h.t, 0, 1e5, 0), ease: num(h.ease, 0, 1e4, 0), dx: h.dx ? 1 : 0, took: h.took ? 1 : 0 });
    keep('im', ILL, v => num(v, 0, 1e10, 0)); keep('vax', SHOTS, v => v ? 1 : 0); keep('rx', CURES, v => v ? 1 : 0); keep('met', ILL, v => v ? 1 : 0); keep('kit', CURES, v => Math.floor(num(v, 0, 99, 0)));
    for (const k of ['calm', 'mask', 'spray']) s[k] = num(v?.[k], 0, 1e4, 0);
    s.helped = Math.round(num(v?.helped, 0, 1e6, 0)); return s;
  }
  Ride.FIELDS.sick = clean;
  const me = () => Game.save.sick ??= clean(), save = () => { label(); Ride.store(); };
  const list = () => Object.keys(me().have), felt = () => list().filter(id => !(me().have[id].inc > 0));
  const has = id => id ? Object.hasOwn(me().have, id) : list().length > 0;
  const stage = id => { const h = me().have[id], D = ILL[id]; return !h || h.inc > 0 ? 0 : D.sev < 2 || h.took ? 1 : h.t > Math.min(180, D.last * .35) ? D.sev : 1; };

  /* ---------------- who listens ---------------- */
  const ears = [], tell = (what, id, p) => { for (const f of ears) try { f(what, id, p); } catch (e) { console.error(e); } };
  const on = f => { ears.push(f); return () => { const i = ears.indexOf(f); if (i >= 0) ears.splice(i, 1); }; };
  /* a disease from another file. Leave out w and nobody catches it by chance. */
  function add(id, def) {
    if (def.vax && !Object.hasOwn(SHOTS, def.vax)) delete def.vax;
    return ILL[id] = { germ: 'virus', inc: 60, last: 480, sev: 2, pace: .85, drain: 1, sym: [], fx: [], by: [], cure: {}, ease: [], im: 0, how: '', fact: '', ...def };
  }

  /* ---------------- getting it ---------------- */
  const god = () => !!Hero.god, busy = () => !!(K.fight || Events.fight || Events.mission || Combat.on || Depths.on || SideRoom.on || MiniHost.on || Film.on || Hero.down || Story.frozen());
  /* chance rolls leave alone whoever is new here, in the middle of something, or only just better */
  const open = () => RATES[me().rate] > 0 && !god() && !busy() && !Miss.on && Skills.me() > 2 && !(me().calm > 0) && !list().length;
  function give(id, o = {}) {
    const s = me(), D = ILL[id]; if (!D || has(id)) return false;
    s.have[id] = { inc: o.now ? 0 : D.inc * (o.now === undefined ? rnd(.8, 1.25) : 1), left: D.last, t: 0, ease: 0, dx: o.dx ? 1 : 0, took: 0 };
    tell('catch', id); if (o.now) feel(id); save(); return true;
  }
  const guard = id => { const D = ILL[id], s = me(); return (D.vax && s.vax[D.vax] ? 1 - SHOTS[D.vax][3] : 1) * (s.im[id] > now() ? 0 : 1); };
  const airborne = id => ILL[id].by.includes('air');
  /* meet it once, with chance p. Vaccines, immunity and a mask count. */
  function expose(id, p = 1, o) {
    if (!ILL[id] || has(id) || god()) return false;
    return roll(p * guard(id) * (airborne(id) && me().mask > 0 ? .25 : 1)) && give(id, o);
  }
  /* one of the diseases that travel this way, the common ones more often */
  function draw(way) {
    const L = Object.keys(ILL).filter(id => ILL[id].w && ILL[id].by.includes(way)); let t = Math.random() * L.reduce((a, id) => a + ILL[id].w, 0);
    for (const id of L) if ((t -= ILL[id].w) < 0) return id; return L[L.length - 1];
  }
  const chance = (way, p, o) => { if (!open() || !roll(p * RATES[me().rate])) return false; const id = draw(way); return !!id && expose(id, 1, o) && id; };

  /* ---------------- having it ---------------- */
  function feel(id) {
    const D = ILL[id], h = me().have[id]; tell('ill', id);
    UI.toast(h.dx ? D.n : 'You feel sick', D.sym.join(', ') + '. ' + (h.dx ? 'Press Y, then Health.' : 'A walk-in clinic can say what it is: press Y, then Health.'), 6); Snd.play('bad'); show(D.fx[0]);
  }
  function cure(id, quiet) {
    const s = me(), D = ILL[id]; if (!has(id)) return false;
    delete s.have[id]; s.met[id] = 1; if (D.im) s.im[id] = now() + D.im; if (!list().length) s.calm = REST; mood = 1; Hero.sick = false;
    tell('cured', id); if (!quiet) { Snd.play('good'); UI.toast('You’re over it', D.n + (D.im >= FOREVER ? '. You can’t catch it again.' : '. Take it easy for a bit.'), 4); } save(); return true;
  }
  /* what you do that other people can see */
  function show(fx) {
    if (fx === 'cough') cough(.3); else if (fx === 'sneeze') { Snd.nz(.16, 1500, { v: .12, a: .1 }); Snd.nz(.22, 2600, { v: .3, to: 700, del: .17 }); }
    else if (fx === 'vomit') { Snd.nz(.5, 420, { v: .3, to: 160, q: 2, a: .08 }); if (!Hero.riding() && !Driver.on) FX8.emit(16, V3(P.x - Math.sin(P.yaw) * .7, P.y + 1.2, P.z - Math.cos(P.yaw) * .7), { c: '#b7b95a', sp: 1.3, s: .09, g: 9, life: .8 }); slump = 2.5; }
    else if (fx === 'cramp') slump = 1.6; Game.shake(fx === 'cough' || fx === 'sneeze' ? .12 : .05);
    if (['cough', 'sneeze', 'vomit'].includes(fx)) for (const id of felt()) if (airborne(id)) for (const p of Crowd.a) if (Math.abs(p.x - P.x) < NEAR && Math.abs(p.z - P.z) < NEAR && roll(me().mask > 0 ? .02 : .12)) infect(p, id);
  }
  const cough = v => { for (const del of [0, .2]) { Snd.nz(.11, 620, { v, to: 280, q: 1.4, del }); Snd.tone(170, .09, { v: v * .4, to: 95, type: 'triangle', del }); } };

  /* ---------------- medicine ---------------- */
  const bag = () => Object.keys(CURES).filter(id => me().kit[id] > 0), heal = n => Hero.heal(Math.min(hp(), Game.save.hp + n));
  const no = (a, b) => { Snd.play('bad'); UI.toast(a, b, 3.4); return false; };
  /* what one medicine does to what you have. Returns the words for it. */
  function dose(id) {
    const s = me(), R = CURES[id]; let good = '', soft = '', bad = '';
    if (R.wear) { s[id] = (s[id] || 0) + R.wear; return [id === 'mask' ? 'Mask on' : 'Sprayed', 'Good for ten minutes.', 1]; }
    for (const q of list()) {
      const D = ILL[q], h = s.have[q];
      if (h.inc > 0) { if (D.pre && D.pre[id] || id in D.cure) { delete s.have[q]; good = 'Stopped before it started.'; tell('cured', q); } continue; }
      if (id in D.cure) { h.left = Math.min(h.left, D.cure[id]); h.took = 1; h.ease = Math.max(h.ease, EASE); good = 'It’s working. Give it a little time.'; }
      else if (D.ease.includes(id)) { h.ease = EASE; if (D.wet && id === 'ors') h.t = 0; soft = 'You feel better for a while.'; }
      else if (D.bad && D.bad.includes(id)) { h.left += 90; h.t += 200; bad = 'That was the wrong thing to take. You feel worse.'; }
      else if (R.anti && D.germ === 'virus') bad ||= 'Antibiotics don’t work on a virus.';
    }
    if (good && !list().length) s.calm = Math.max(s.calm, REST / 2);
    return [good || soft ? 'Down it goes' : R.n, good || soft || bad || 'It didn’t do anything for you.', good || soft ? 1 : 0];
  }
  function use(id) {
    const s = me(), R = CURES[id]; if (!R || !(s.kit[id] > 0) || UI.fading) return false;
    if (busy()) return no('Not right now', 'Finish the fight first.'); if (id === 'tabs') return no('Keep them in your bag', 'They go in by themselves where the water is bad.');
    if (!R.wear && !list().length) return no('You feel fine', 'Save it for when you need it.');
    if (!--s.kit[id]) delete s.kit[id];
    const [a, b, ok] = dose(id); Snd.play(ok ? 'good' : 'bad'); UI.toast(a, b, 4); save(); return true;
  }
  function buy(id) {
    const s = me(), R = CURES[id]; if (!R || R.here) return false; if (R.rx && !s.rx[id]) return no('That needs a prescription', 'Get checked at a walk-in clinic first.');
    if ((s.kit[id] || 0) + R.q > 99) return no('Bag’s full', 'Use some of those first.');
    if (!Ride.pay(R.p, R.n)) return false; s.kit[id] = (s.kit[id] || 0) + R.q; Snd.play('coin'); save(); return true;
  }
  /* the doctor finds everything, also what you don't feel yet, and writes for it */
  function check() {
    const s = me(); if (!Ride.pay(15, 'Clinic visit')) return false;
    for (const id of list()) { const D = ILL[id]; s.have[id].dx = 1; s.met[id] = 1; for (const m of [...Object.keys(D.cure), ...Object.keys(D.pre || {})]) if (CURES[m]?.rx) s.rx[m] = 1; }
    Snd.play(list().length ? 'sel' : 'good'); save(); return true;
  }
  function given(id) { const R = CURES[id]; if (!R?.here || !Ride.pay(R.p, R.n)) return false; if (id === 'drip') heal(60); const [, b, ok] = dose(id); UI.toast(R.n, b, 4); Snd.play(ok ? 'good' : 'bad'); save(); return true; }
  function vaccinate(id) {
    const s = me(), V = SHOTS[id]; if (!V || s.vax[id]) return false; if (!Ride.pay(V[1], V[0])) return false;
    s.vax[id] = 1; Snd.play('good'); UI.toast(V[0], 'Your arm will be sore. Worth it.', 3); save(); return true;
  }

  /* ---------------- people on the street ---------------- */
  const ill = p => p?.ill?.id || '';
  function infect(p, id) { if (!p || p.cop || !ILL[id] || p.ill) return false; p.ill = { id, t: rnd(1, 6) }; tell('ped', id, p); return true; }
  function treat(p) { const id = ill(p); if (!id) return false; p.ill = { well: 1 }; tell('treated', id, p); return true; }
  const helps = id => bag().find(m => m in ILL[id].cure && !CURES[m].here || ILL[id].ease.includes(m)) || (airborne(id) && me().kit.mask > 0 ? 'mask' : '');
  function help(p) {
    const id = ill(p), m = id && helps(id), s = me(); if (!m) return; if (!--s.kit[m]) delete s.kit[m]; treat(p); s.helped++; Snd.play('good'); Skills.award(5);
    Crowd.talk(p, pick(['Thank you, hon.', 'You’re an angel.', 'Bless you.', 'I owe you one.']), '#8dffba'); if (s.helped % 5 === 0) Ride.earn(20, 'Neighbors chipped in'); save();
  }
  const base = .02;
  function crowd(dt) {
    const r = RATES[me().rate]; let sick = 0; const all = Crowd.a.length, L = [];
    for (const p of Crowd.a) {
      if (!p.seen21) { p.seen21 = 1; const o = zones.find(o => inZone(o, p) && !o.dry); if (o ? roll(o.share) : r && roll(base * r)) infect(p, o ? o.id : draw('air')); } // new on the street
      if (ill(p)) { sick++; L.push(p); }
    }
    for (const p of L) {
      const id = ill(p), D = ILL[id], d = Math.hypot(p.x - P.x, p.z - P.z), near = d < NEAR && Math.abs(p.y - P.y) < 2;
      if ((p.ill.t -= dt) < 0) { p.ill.t = rnd(5, 11); if (d < 22 && p.up && !p.fear) { const fx = pick(D.fx.length ? D.fx : ['fever']); Crowd.talk(p, FEEL[fx] || '…', '#c9e07a'); if (fx === 'cough' && d < 14) cough(.2 * (1 - d / 16)); } }
      if (!airborne(id)) continue;
      if (near && !Driver.on && !Hero.inside() && (open() || zones.some(o => o.id === id) && !busy() && !has(id))) expose(id, .016 * dt * (r || .5));
      // and from one to the next, but never the whole street
      if (sick < all * .35) for (const q of Crowd.a) if (q !== p && !q.ill && !q.cop && Math.abs(q.x - p.x) < NEAR && Math.abs(q.z - p.z) < NEAR && roll(.006 * dt)) { infect(q, id); sick++; break; }
    }
  }

  /* ---------------- outbreaks: a circle on the map where many people have it ----------------
     water: the tap is bad there, so eating and drinking is a risk. dry: nobody on the street has it, only the water. */
  let zones = [];
  const inZone = (o, p) => Math.hypot(p.x - o.x, p.z - o.z) < o.r;
  function outbreak(o) {
    if (!o || !ILL[o.id]) return null; const z = { x: P.x, z: P.z, r: 220, t: 600, share: .2, water: 0, color: '#b9e04a', name: ILL[o.id].n + ' outbreak', ...o };
    zones.push(z); if (!z.dry) for (const p of Crowd.a) if (inZone(z, p) && roll(z.share)) infect(p, z.id); return z;
  }
  function end(o) { const i = zones.indexOf(o); if (i < 0) return false; zones.splice(i, 1); tell('over', o.id); return true; }
  /* a flood leaves the water dirty */
  const FLOODS = { tsunami: 1, hurricane: .7 };
  function flood(id, x, z) {
    if (!FLOODS[id] || !RATES[me().rate]) return null; const old = zones.find(o => o.flood && Math.hypot(o.x - x, o.z - z) < 300); if (old) { old.t = 600; return old; }
    const o = outbreak({ id: 'cholera', x, z, r: 260, t: 600, share: .14 * FLOODS[id], water: 1, flood: 1, color: '#6fd3c8', name: 'Bad water' });
    setTimeout(() => UI.toast('Boil water advisory', 'The flood got into the pipes. Don’t eat or drink here without purifying tablets. Cholera is going around.', 7), 4500); return o;
  }
  /* each bite and each cup */
  function meal() {
    const s = me(), o = zones.find(o => o.water && inZone(o, P));
    if (o) { if (s.kit.tabs > 0) { if (!--s.kit.tabs) delete s.kit.tabs; UI.toast('Purifying tablet used', 'Better safe than sorry.', 2.4); return; } if (!god() && !busy()) expose(o.id, .3); return; }
    chance('food', .022);
  }

  /* ---------------- a raccoon that isn't right ---------------- */
  let coon = null;
  const out = () => K.onStreet() && !Driver.on;
  function raccoon() {
    if (coon || !out()) return false; const a = rnd(0, TAU); let x, z, k = 0;
    for (; k < 12; k++) { x = P.x + Math.sin(a + k) * 13; z = P.z + Math.cos(a + k) * 13; if (GroundCover.at(x, z) !== 'water' && !collide({ x, y: P.y + .6, z }, .5) && K.ground(x, z, P.y) !== null) break; } if (k > 11) return false;
    const g = new GB(), c = '#6f6a66'; g.add('sph', 0, .24, 0, .15, .14, .26, c); g.add('sph', 0, .32, .28, .11, .1, .12, '#8a847e'); g.box(0, .34, .36, .19, .05, .06, '#1d1b1b'); g.sph(0, .3, .41, .03, '#111'); for (const s of [-1, 1]) { g.sph(s * .05, .345, .39, .014, '#ff5a4a', { glow: 2 }); g.sph(s * .08, .42, .26, .035, '#4a4542'); for (const e of [-.14, .16]) g.cyl(s * .09, 0, e, .03, .16, '#3a3634'); }
    for (let i = 0; i < 5; i++) g.sph(0, .26 + i * .03, -.26 - i * .08, .065, i % 2 ? '#2b2827' : '#8a847e'); const m = g.mesh(); m.name = 'Raccoon'; W.scene.add(m); coon = { m, x, z, t: 16, y: K.ground(x, z, P.y) }; UI.toast('That raccoon is not right', 'It’s out of its mind. Keep away from it!', 4); return true;
  }
  const shoo = () => { if (coon) disposeTree(coon.m); coon = null; };
  function chaseCoon(dt) {
    const C = coon, dx = P.x - C.x, dz = P.z - C.z, d = Math.hypot(dx, dz) || 1; C.t -= dt; if (C.t < 0 || d > 40 || !out()) { shoo(); return; }
    const v = 4.3 * (C.t < 5 ? -1 : 1), q = { x: C.x + dx / d * v * dt + Math.cos(C.t * 5) * .8 * dt, z: C.z + dz / d * v * dt + Math.sin(C.t * 5) * .8 * dt, y: C.y + .5 }; collide(q, .2); const y = K.ground(q.x, q.z, C.y); if (y !== null && Math.abs(y - C.y) < 1) { C.x = q.x; C.z = q.z; C.y = y; }
    C.m.position.set(C.x, C.y + Math.abs(Math.sin(C.t * 14)) * .05, C.z); C.m.rotation.y = Math.atan2(dx * v, dz * v);
    if (C.t > 5 && d < .9 && Math.abs(P.y - C.y) < .8) { C.t = 5; Hero.hurt(5); if (expose('rabies', 1)) UI.toast('It bit you!', 'It could have rabies. Get the shots at a walk-in clinic within a few minutes, before you feel anything.', 7); }
  }

  /* ---------------- the clock ---------------- */
  let beat = 0, mood = 1, slump = 0, next = 8, ride = 0, was = null, storm = null, turn = 0, slept = 0; // slept: a night in bed helps
  function update(dt) {
    const e = Disasters.current; if (storm && storm !== e && storm.t > 3) flood(storm.id, storm.ox, storm.oz); storm = e;
    if (!(dt > 0) || UI.fading || Hud.paused || Film.on) return;
    const s = me(), S = Game.save, rest = slept; slept = 0;
    if (slump > 0) slump -= dt; if (s.calm > 0) s.calm -= dt; if (coon) chaseCoon(dt);
    for (const k of ['mask', 'spray']) if (s[k] > 0 && (s[k] -= dt) <= 0) { s[k] = 0; UI.toast(k === 'mask' ? 'Your mask is worn out' : 'Bug spray wore off', s.kit[k] ? 'You have more in the Health app.' : '', 3); }
    let pace = 1, drain = 0, low = 0;
    for (const id of list()) {
      const h = s.have[id], D = ILL[id]; if (h.inc > 0) { if ((h.inc -= dt + rest * .5) <= 0) { h.inc = 0; feel(id); label(); } continue; }
      h.t += dt; h.left -= dt + rest * 1.5; if (h.ease > 0) h.ease -= dt;
      if (h.left <= 0) {
        if (id === 'rabies') { collapse(id); return; } const turned = (id === 'flu' || id === 'covid') && !h.took && !rest && roll(.12 * RATES[s.rate]); cure(id); if (turned && expose('pneumonia', 1)) return; continue;
      }
      const g = stage(id), k = h.ease > 0 ? .4 : 1; pace = Math.min(pace, 1 - (1 - D.pace) * k * (g > 1 ? 1.15 : 1)); drain += D.drain * (h.ease > 0 ? .15 : g > 1 ? 1.4 : .7); if (g > 2 && !(h.ease > 0)) low = id;
    }
    mood = Math.max(.5, pace) * (slump > 0 ? .5 : 1);
    // sick people don't drop dead over a hoagie: only a dangerous disease nobody treated takes you all the way
    const still = busy() || god() || Miss.on; Hero.sick = drain > 0 && !still;
    if (Hero.sick) { const floor = low ? 0 : 18; if (S.hp > floor) S.hp = Math.max(floor, S.hp - drain * dt / 10); if (low && S.hp <= .5) { collapse(low); return; } if ((turn += dt) > 1) { turn = 0; UI.health(S.hp, hp()); } }
    const F = felt(); if (F.length && !busy() && !K.open() && (next -= dt) < 0) { const D = ILL[pick(F)], h = s.have[F[0]]; next = rnd(9, 18) * (h.ease > 0 ? 2.5 : 1); if (D.fx.length) show(pick(D.fx)); if (roll(.3) && D.sym.length) { UI.say('You', pick(D.sym) + '. Great.'); setTimeout(() => UI.say('', ''), 3200); } }
    beat += dt; if (beat >= 1) { const n = Math.floor(beat); beat -= n; around(n); label(); }
    tint();
  }
  function collapse(id) {
    const D = ILL[id]; for (const q of felt()) cure(q, 1); me().calm = REST; tell('collapse', id); UI.toast(`${D.n}, untreated`, 'Somebody found you on the sidewalk. A clinic would have been cheaper.', 6); Hero.hurt(1e6); label();
  }
  /* once a second: where you are and what that can give you */
  function around(dt) {
    zones = zones.filter(o => { o.t -= dt; if (o.t > 0) return true; tell('over', o.id); if (o.flood) UI.toast('Water’s safe again', 'The advisory is over.', 4); return false; });
    const s = me();
    if (Hero.riding()) { ride += dt; if (ride >= 20) { ride = 0; if (!chance('air', .012)) chance('touch', .003); } return; }
    if (Depths.on || SideRoom.on || Home.in || Rebuild.loading) return;
    if (Stores.inside) { if ((ride += dt) >= 20) { ride = 0; chance('mist', .004); } return; }
    if (Hero.inside()) return; crowd(dt); if (Driver.on || Rebuild.flight) return;
    const E = Disasters.current; if (E && FLOODS[E.id] && E.t > 0 && (E.status === 'In surge' || E.id === 'hurricane' && E.status === 'High winds')) { const id = draw('flood'); if (!god() && RATES[s.rate] && !felt().length) expose(id, E.id === 'tsunami' ? .14 : .03); }
    const on = GroundCover.at(P.x, P.z); if (on === 'water' && Math.abs(P.y - Rebuild.surface(P.x, P.z)) < 1) chance('river', .02);
    const moving = Math.hypot(P.kx || 0, P.kz || 0) > .5, bugs = s.spray > 0 ? .1 : 1, dusk = W.day > .72 || W.day < .26;
    if (moving && /^(wood|rough|marsh)$/.test(on)) { if (chance('tick', .0009 * bugs)) UI.toast('Something is on your ankle', 'A tick. You flick it off.', 3.4); if (dusk && !coon && open() && roll(.0005 * RATES[s.rate])) raccoon(); }
    if (dusk && W.weather === 'clear' && (beat3 = (beat3 + 1) % 4) === 0 && [[14, 0], [-14, 0], [0, 14], [0, -14]].some(([x, z]) => GroundCover.at(P.x + x, P.z + z) === 'water') && chance('mosq', .005 * bugs)) UI.toast('Mosquitoes', 'One of them got you.', 3);
  }
  let beat3 = 0;
  /* a cut: goons, knives, bullets. A fall leaves none. */
  const wound = d => { if (d >= 8 && (K.fight || Events.fight || Police.n || Trouble.L.length) && !god() && !list().length && RATES[me().rate] && !(me().calm > 0) && Skills.me() > 2 && roll(Math.min(.05, d * .0016) * RATES[me().rate]) && expose(draw('wound'), 1)) UI.toast('That’s a dirty cut', 'Clean it soon. Pharmacies sell a kit.', 4); };

  /* ---------------- on screen ---------------- */
  let badge, veil, told = '';
  function tint() { const s = me(); let v = 0; for (const id of felt()) { const g = stage(id); v = Math.max(v, (ILL[id].fx.includes('fever') ? .5 : .25) * (g > 1 ? 1.5 : 1) * (s.have[id].ease > 0 ? .3 : 1)); } const o = v ? (v * (.85 + .15 * Math.sin(U.time.value * 1.6))).toFixed(2) : '0'; if (veil.style.opacity !== o) veil.style.opacity = o; }
  const mins = t => t > 90 ? Math.ceil(t / 60) + ' min' : Math.max(1, Math.ceil(t)) + 's';
  function words() {
    const s = me(), F = felt(), bit = list().find(id => s.have[id].inc > 0 && (s.have[id].dx || id === 'rabies')); if (!F.length) return bit ? `${bit === 'rabies' ? 'Bitten: get rabies shots' : ILL[bit].n + ' coming on'} · ${mins(s.have[bit].inc)}` : '';
    const id = F.reduce((a, b) => ILL[b].sev > ILL[a].sev ? b : a), h = s.have[id]; return h.dx ? `${ILL[id].n}${h.took ? ' · better in ' + mins(h.left) : stage(id) > 2 ? ' · get treated!' : ''}` : 'Sick: ' + (ILL[id].sym[0] || 'not feeling right').toLowerCase() + (stage(id) > 2 ? ' · see a doctor!' : '');
  }
  function label() { if (!badge) return; const t = words(); if (t !== told) badge.textContent = told = t; }
  function rate(v) { const s = me(); if (!Object.hasOwn(RATES, v)) return; s.rate = v; if (v === 'off') { s.have = {}; Hero.sick = false; mood = 1; zones = zones.filter(o => !o.flood); for (const p of Crowd.a) p.ill = null; tint(); } save(); }

  /* ---------------- the clinics ---------------- */
  const sites = CLINICS.map(([hood, n, x, z], i) => ({ id: 'clinic-' + i, hood, x, z, door: { n, x, z } }));
  const site = U => sites.find(s => s.door.n === U.name && Math.hypot(s.door.x - U.x, s.door.z - U.z) < 60);
  function rooms() {
    const mint = 0x5cffb0, SET = StoreKinds.SET;
    SET['@exam'] = { w: 1.9, d: 2.3, at(put, x, v) { // the couch, its curtain and the drip
      const s = put.s, F = put.U.F, b = (x0, x1, y0, y1, v0, v1, c, g) => s.box(x + x0, x + x1, F + y0, F + y1, -(v + v1), -(v + v0), c, g);
      b(-.45, .45, 0, .6, -1, 1, 0xf4f7f8); b(-.45, .45, .6, .72, -1, 1, 0xa9d3e0); b(-.35, .35, .72, .84, .55, .95, 0xffffff); b(.6, .64, 0, 1.9, .7, .74, 0xb8c2c8); b(.5, .74, 1.55, 1.9, .68, .76, 0xdff3fb, .7); b(.45, .8, 0, .05, .55, .9, 0x8a949a); b(-.85, -.82, .3, 2.1, -1.1, 1.1, 0x8fc4cf);
      put.U.cols.push([x, v, .45, 1, .8]);
    } };
    StoreKinds.KIND.H = { ...StoreKinds.KIND.p, wall: [0xf4f8f8, 0xbfd8de], accents: ['#1f6f8f'], left: ['s_chairs', 's_plant', 's_wall_jar'], right: ['s_wall_jar', 's_wall_box'], mid: ['@exam', 's_gon_jar'], word: 'Talk to the doctor', run: () => { checked = 0; clinic(); },
      say: ['Date of birth?'], extra(U, put) { // a lit cross over the sidewalk
        const s = put.s, x = U.v.half + .45, y = Math.max(U.F + 2.5, U.top + .25); s.box(x - .04, x + .04, y + .38, y + .46, .05, .55, 0x2b2f32); s.box(x - .06, x + .06, y, y + .84, .76, 1.04, mint, 1.6); s.box(x - .06, x + .06, y + .28, y + .56, .48, 1.32, mint, 1.6); } };
    StoreKinds.KIND.p.deals = [['Colds, bugs and first aid', 0, 'Cough syrup, masks, bug spray, and what the doctor wrote for', () => { document.getElementById('inventory').close(); store(); }, 'Look']];
    Stores.swap = (k, U) => k === 'p' && site(U) ? 'H' : k;
  }
  const nearest = () => { let b = null; for (const s of sites) { const m = Math.hypot(s.x - P.x, s.z - P.z); if (!b || m < b.m) b = { s, m }; } return b; };
  function guide() { const n = nearest(); UI.card(null); if (Game.save.track !== n.s.id) Quests.track(n.s.id); UI.toast(NAME, `${n.s.hood}, inside ${n.s.door.n}. It’s on your map.`, 3.5); }
  const item = (id, sub, price) => `<button data-buy="${id}"><b>${esc(CURES[id].n)}</b><span>${esc(CURES[id].d)}</span><small>${esc(sub || '')}</small><em>$${price ?? CURES[id].p}</em></button>`;
  const owned = id => me().kit[id] ? me().kit[id] + ' in your bag' : '';
  const NOTE = '<p class="dim">Game medicine. In real life, ask a doctor or pharmacist.</p>';
  let checked = 0;
  function clinic(tab = 'visit') {
    const s = me(), seen = list().filter(id => s.have[id].dx), hidden = felt().filter(id => !s.have[id].dx);
    const plan = id => { const D = ILL[id], h = s.have[id], ms = [...new Set([...(h.inc > 0 ? Object.keys(D.pre || {}) : []), ...Object.keys(D.cure)])]; const late = id === 'rabies' && !(h.inc > 0);
      return `<h3>${esc(D.n)}${h.inc > 0 ? ', caught early' : ''}</h3><p>${esc(D.how)}. ${late ? 'It’s too late for the shots. All we can do is keep you comfortable.' : h.took ? `Treated. ${mins(h.left)} to go.` : ms.length ? 'Here’s what works:' : `No medicine cures it. Rest, sleep and time do. ${D.ease.length ? 'For now: ' + D.ease.map(m => CURES[m].n.toLowerCase()).join(', ') + '.' : ''}`}</p>${h.took || late ? '' : `<div class="dishes rx">${ms.map(m => item(m, CURES[m].here ? 'Done here, right now' : owned(m) || 'Prescription written')).join('')}</div>`}`; };
    const visit = `<p>${hidden.length ? 'You: <b>' + esc(hidden.flatMap(id => ILL[id].sym).slice(0, 3).join(', ')) + '</b>. Let’s find out what that is.' : seen.length ? 'Here’s where you stand.' : checked ? 'All clear. Nothing in your blood, nothing in your lungs.' : 'Not sure if you caught something? A check finds it before you feel it.'}</p>${seen.map(plan).join('')}<div class="row"><button class="big" id="cl-check">Get checked · $15</button></div>`;
    const shots = `<div class="dishes rx">${Object.entries(SHOTS).map(([id, V]) => `<button data-vax="${id}" ${s.vax[id] ? 'disabled' : ''}><b>${V[0]}</b><span>${V[2]}</span><small>${s.vax[id] ? 'Done' : ''}</small><em>$${V[1]}</em></button>`).join('')}</div>`;
    UI.card(`<div id="clinic"><h2>${NAME}</h2><p class="lead">${Bank.paymentLabel()}</p><div class="row"><button data-tab="visit" aria-pressed="${tab === 'visit'}">See the doctor</button><button data-tab="shots" aria-pressed="${tab === 'shots'}">Vaccines</button><button data-tab="shelf" aria-pressed="${tab === 'shelf'}">Medicine</button></div>
      ${tab === 'visit' ? visit : tab === 'shots' ? shots : shelf()}<div class="row"><button id="mx">That’s all</button></div>${NOTE}</div>`, 1);
    $('mx').onclick = () => { checked = 0; UI.card(null); }; const q = $('clinic').querySelectorAll.bind($('clinic')), again = () => { if ($('clinic')) clinic(tab); };
    q('[data-tab]').forEach(b => b.onclick = () => clinic(b.dataset.tab)); if ($('cl-check')) $('cl-check').onclick = () => { if (check()) checked = 1; again(); };
    q('[data-vax]').forEach(b => b.onclick = () => { vaccinate(b.dataset.vax); again(); }); q('[data-buy]').forEach(b => b.onclick = () => { const id = b.dataset.buy; if (CURES[id].here) given(id); else buy(id); again(); });
  }
  const shelf = () => `<div class="dishes rx">${Object.keys(CURES).filter(id => !CURES[id].here && (!CURES[id].rx || me().rx[id])).map(id => item(id, owned(id) || (CURES[id].rx ? 'Prescription' : ''))).join('')}</div>`;
  /* the same shelf at every pharmacy */
  function store() {
    UI.card(`<div id="clinic"><h2>Colds, bugs and first aid</h2><p class="lead">${Bank.paymentLabel()}</p>${shelf()}<p>Antibiotics and antivirals need a prescription from a walk-in clinic.</p><div class="row"><button id="mx">That’s all</button></div>${NOTE}</div>`, 1);
    $('mx').onclick = () => UI.card(null); $('clinic').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { buy(b.dataset.buy); if ($('clinic')) store(); });
  }
  K.uses.push(add => {
    if (!K.onStreet() || Driver.on || busy() || !bag().length) return;
    for (const p of Crowd.a) { const id = ill(p); if (id && p.up && !p.held && !p.fear && Math.abs(p.x - P.x) < 2 && Math.abs(p.z - P.z) < 2) { const k = helps(id); if (k) { add(p.x, p.y, p.z, 1.8, `Give them ${CURES[k].n.toLowerCase()}`, () => help(p)); break; } } }
  });

  /* ---------------- the phone app ---------------- */
  function app(back) {
    const s = me(), n = nearest(), ids = list().filter(id => !(s.have[id].inc > 0) || s.have[id].dx || id === 'rabies'), all = Object.keys(ILL).filter(id => ILL[id].w || s.met[id] || id === 'pneumonia');
    const one = id => { const h = s.have[id], D = ILL[id], dx = h.dx || id === 'rabies' && h.inc > 0; return `<div class="ail s${stage(id)}"><b>${dx ? esc(D.n) : 'Something you caught'}</b><p>${h.inc > 0 ? 'You don’t feel it yet. ' + mins(h.inc) + ' left to stop it.' : esc(D.sym.join(', '))}</p><small>${h.took ? 'Treated, better in ' + mins(h.left) : dx ? (Object.keys({ ...D.cure, ...(h.inc > 0 ? D.pre : {}) }).map(m => CURES[m].n).join(' or ') || 'Rest and time') + (D.ease.length ? '. Helps for now: ' + D.ease.map(m => CURES[m].n.toLowerCase()).join(', ') : '') : 'Get checked at a clinic to find out what it is.'}</small></div>`; };
    UI.card(`<article id="handset" class="sick"><header>${back ? '<button id="apps-back">Apps</button>' : ''}<b>Health</b><button id="apps-close">Close</button></header><section>
      ${ids.map(one).join('') || '<h3>You feel fine</h3><p>Stay clear of people who cough. Look before you eat after a flood.</p>'}
      ${zones.filter(o => !o.hide).map(o => `<p class="warn">${esc(o.name)}: ${esc(o.water ? 'don’t eat or drink there without purifying tablets' : ILL[o.id].n + ' is going around')}. ${mins(o.t)} left.</p>`).join('')}
      ${s.mask > 0 ? `<p>Mask on, ${mins(s.mask)} left.</p>` : ''}${s.spray > 0 ? `<p>Bug spray on, ${mins(s.spray)} left.</p>` : ''}
      <h4>Your bag</h4>${bag().map(id => `<button class="med" data-use="${id}"><span><b>${esc(CURES[id].n)}</b><small>${esc(CURES[id].d)}</small></span><em>${id === 'tabs' ? '' : 'Use · '}${s.kit[id]}</em></button>`).join('') || '<p class="dim">Empty. Pharmacies and walk-in clinics sell medicine and masks.</p>'}
      <button id="sick-go">Guide me to a clinic · ${PhoneCity.far(n.m)}</button>
      <h4>Vaccines</h4><p>${Object.keys(s.vax).map(id => SHOTS[id][0]).join(', ') || 'None yet. Any walk-in clinic has them.'}</p>
      <h4>What’s going around</h4>${all.map(id => { const D = ILL[id]; return `<details><summary>${esc(D.n)}${s.met[id] ? ' ✓' : ''}</summary><p>${esc(D.how)}.</p><p>${esc(D.fact)}</p>${D.vax ? `<small>Vaccine: ${SHOTS[D.vax][0]}</small>` : ''}</details>`; }).join('')}
      <label>Catching diseases <select id="v-sick"><option value="off">Off</option><option value="rare">Rarely</option><option value="normal">Now and then</option><option value="often">Often</option></select></label>
      ${NOTE}</section></article>`);
    if (back) $('apps-back').onclick = back; $('apps-close').onclick = () => UI.card(null); $('sick-go').onclick = guide; $('v-sick').value = s.rate; $('v-sick').onchange = e => rate(e.target.value);
    $('card').querySelectorAll('[data-use]').forEach(b => b.onclick = () => { UI.card(null); use(b.dataset.use); });
  }

  function init() {
    me(); rooms();
    badge = document.createElement('div'); badge.id = 'sick'; $('hp').parentElement.append(badge);
    veil = document.createElement('div'); veil.id = 'fever'; veil.style.opacity = '0'; document.body.append(veil);
    Quests.WEAR.sick = () => { Hero.bonus.walk *= mood; Hero.bonus.platform *= mood; }; Hero.on('hurt', wound); Hero.on('ko', shoo);
    Quests.KIND.clinic = ['Walk-in clinic', '#5cffb0'];
    for (const s of sites) Quests.add({ id: s.id, kind: 'clinic', n: 'Walk-in clinic', area: `${s.hood}, inside ${s.door.n}`, x: s.x, z: s.z, plain: 1, over: () => false, away: () => true, goal() { const d = Stores.door(s.door); return d ? { ...d, n: this.n } : this; }, hint: () => 'Tests, prescriptions and vaccines' });
    Events.parts.push({ k: 'sick', update() {}, draw(g, x, z, k, c) { for (const o of zones) { if (o.hide) continue; g.save(); g.beginPath(); g.arc(c + (o.x - x) * k, c + (o.z - z) * k, o.r * k, 0, TAU); g.fillStyle = o.color + '2e'; g.fill(); g.strokeStyle = o.color; g.lineWidth = 2.5; g.setLineDash([9, 6]); g.stroke(); g.restore(); } },
      pins: () => zones.filter(o => !o.hide && Math.hypot(o.x - P.x, o.z - P.z) < 3000).map(o => ({ name: o.name, lines: [o.water ? 'Don’t drink the water' : ILL[o.id].n + ' is going around'], x: o.x, z: o.z, color: o.color })) });
    DevUI.add('you', function () {
      const go = id => this.b(ILL[id].n, () => { give(id, { now: 1 }); });
      return this.h('Diseases', words()) + this.seg([...['mumps', 'cholera', 'flu', 'lyme', 'mening', 'noro'].map(go), this.b('Any disease', () => give(pick(Object.keys(ILL)), { now: 1 })), this.b('Get well', () => list().forEach(id => cure(id, 1))), this.b('Cholera outbreak here', () => outbreak({ id: 'cholera', water: 1, name: 'Bad water' })), this.b('Mumps outbreak here', () => outbreak({ id: 'mumps', share: .35 })), this.b('Sick raccoon', () => { this.close(); raccoon(); }),
        ...sites.map(s => this.b('Clinic, ' + s.hood, () => { this.close(); visit(s); }))]);
    });
    { const f = Home.sleep; Home.sleep = function (...a) { f.apply(this, a); if (UI.fading) slept = 240; }; }
    label();
  }
  /* to the clinic's door, for dev mode and tests */
  async function visit(s) { await Rebuild.go({ n: s.hood, x: s.x, z: s.z, street: 1 }); return Stores.front(s.door.n, s.door.x, s.door.z); }

  return { init, update, me, has, felt, stage, give, expose, chance, cure, use, buy, check, given, vaccinate, bag, infect, ill, treat, help, outbreak, end, flood, meal, wound, raccoon, add, on, rate, around, crowd, app, clinic, store, guide, nearest, visit, sites, get zones() { return zones; } };
})();
SideStories.parts.push(Sick);
