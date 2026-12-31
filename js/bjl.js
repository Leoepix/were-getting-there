/* bjl.js: Bad Jawn Locater, the dating app on the phone, and what can come of it. People and lines are in bjl-people.js.
   Swipe right to match, meet at a real spot, answer three questions. A good date can become a relationship (one at a time);
   from there: more dates, flowers, walks, a baby with or without a wedding, a ring from Jewelers' Row, and a wedding.
   Everybody on it is an adult and anything private happens behind a fade. Progress is save.bjl, read it through BJL.data().
   All clocks use save.stats.time; a day is Home.day(), 700 seconds. Load after bjl-people.js and the story files. */
'use strict';
const BJL = (() => {
  const DAY = 700, KEY = 'bjl', WAIT = DAY * 1.5, GOOD = 4, OK = 2, NEED = { baby: 60, ring: 80 }, DUE = DAY * 1.5, SIZE = [3, 7], MOSTKIDS = 6;
  const PRO = { f: ['she', 'her', 'She', 'her'], m: ['he', 'him', 'He', 'his'], n: ['they', 'them', 'They', 'their'] };
  const pro = id => PRO[JAWNS[id].sex], is = id => JAWNS[id].sex === 'n' ? 'are' : 'is';
  for (const id in JAWNS) if (JAWNS[id].fig) { CAST['bjl_' + id] = { name: JAWNS[id].name, tag: `${JAWNS[id].job}. ${JAWNS[id].hood}.` }; KITF['bjl_' + id] = JAWNS[id].fig; }
  CAST.bjl_clerk = { name: 'The clerk', tag: 'Has done four of these since lunch and cried at all of them.' };
  CAST.bjl_ring = { name: 'Miss Adele', tag: 'Jewelers’ Row. Can tell your ring size from across the street.' };

  /* ---------------- the save ----------------
     p[id]: { st: 'left' | 'match' | 'beau' | 'engaged' | 'married' | 'ex', love, dates, asked, day }, date: the one that is set, kids, due */
  const fresh = () => ({ show: 'all', p: {}, date: null, kids: [], due: null, ring: '', far: 0, seen: 0 });
  SAVE0_EXTRA.bjl = fresh(); Game.save.bjl = fresh();
  const data = () => { const S = Game.save, d = fresh(); if (!S.bjl) S.bjl = d; for (const k in d) if (S.bjl[k] === undefined) S.bjl[k] = d[k]; return S.bjl; };
  const now = () => Game.save.stats.time, day = () => Math.floor(now() / DAY);
  const beau = () => { const p = data().p; return Object.keys(p).find(id => JAWNS[id] && ['beau', 'engaged', 'married'].includes(p[id].st)) || null; };
  const matches = () => { const p = data().p; return Object.keys(p).filter(id => JAWNS[id] && p[id].st === 'match'); };
  const deck = () => { const D = data(); return Object.keys(JAWNS).filter(id => { const q = D.p[id], J = JAWNS[id]; return (D.show === 'all' || J.sex === 'n' || J.sex === D.show) && (!q || (q.st === 'ex' || q.st === 'no') && day() - q.day >= 3); }); };
  const love = (id, n) => { const q = data().p[id]; q.love = Math.max(0, Math.min(100, q.love + n)); q.last = now(); };
  const once = k => { const D = data(), u = D.day || (D.day = {}); if (u[k] === day()) return false; u[k] = day(); return true; };
  const did = k => (data().day || {})[k] === day();
  const size = k => { const a = (now() - k.born) / DAY; return a < SIZE[0] ? 0 : a < SIZE[1] ? 1 : 2; };
  const keep = () => { UI.hud(); Game.store(); };
  const busy = () => Combat.on || Final.on || GuestFight.on || Miss.on || Heat.n > 0 || Under() || Sand.dead > 0;

  /* ---------------- swiping ---------------- */
  function left(id) { data().p[id] = { st: 'left', love: 0, dates: 0, asked: [], day: day() }; keep(); }
  /* the first one always likes you back; after that it is three in four */
  function right(id, roll = Math.random()) {
    const D = data(), J = JAWNS[id], q = { st: 'match', love: 10, dates: 0, asked: [], day: day() };
    if (J.bad) q.st = 'left'; else if (D.seen && roll >= .75) q.st = 'no'; else D.seen = 1;
    D.p[id] = q; keep(); return J.bad || q.st;
  }
  const again = () => { const p = data().p; for (const id in p) if (p[id].st === 'left') delete p[id]; keep(); };

  /* ---------------- dates ---------------- */
  const spots = {};
  const place = (k, T = JSPOT) => { const key = (T === JWED ? 'w' : '') + k; if (!spots[key]) { const s = spot(...T[k].ll); spots[key] = { x: s.x, z: s.z }; } return spots[key]; };
  const away = k => { const p = Game.mapPos(), q = place(k); return Math.hypot(p.x - q.x, p.z - q.z); };
  /* their favorite and the two closest */
  const options = id => { const f = JAWNS[id].fav; return [f, ...Object.keys(JSPOT).filter(k => k !== f).sort((a, b) => away(a) - away(b)).slice(0, 2)]; };
  const target = d => d.wed ? { ...place(d.k, JWED), n: JWED[d.k].n } : { ...place(d.k), n: JSPOT[d.k].n };
  function guide() { const d = data().date; if (!d) return; const t = target(d); Game.save.track = null; Game.save.wp = { x: t.x, z: t.z, n: (d.wed ? 'Your wedding: ' : 'Date: ') + t.n, bjl: 1 }; Game.reguide(); }
  const unpin = () => { if (Game.save.wp && Game.save.wp.bjl) { Game.save.wp = null; Game.reguide(); } };
  function plan(id, k, wed) {
    const D = data(); D.date = { id, k, t: now() + (wed ? DAY * 3 : WAIT), wed: wed ? 1 : 0 }; guide(); sync(); keep();
    UI.toast(wed ? 'It’s happening' : 'It’s a date', `${JAWNS[id].name} will be at ${target(D.date).n}. It’s on your map.`, 5); Snd.play('good');
  }
  function clear() { data().date = null; unpin(); sync(); }
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  /* three questions: their own first, then the ones anybody asks. Nothing repeats until everything has come up. */
  function questions(id) {
    const q = data().p[id], all = [...JAWNS[id].q.map((x, i) => ['o' + i, x]), ...JTALK.map((x, i) => ['t' + i, x])], own = q.dates === 0;
    let pool = all.filter(a => !q.asked.includes(a[0]) && (!own || a[0][0] === 'o'));
    if (pool.length < 3) { q.asked = []; pool = all; }
    const got = own ? shuffle(pool).slice(0, 3) : [...shuffle(pool.filter(a => a[0][0] === 'o')).slice(0, 1), ...shuffle(pool.filter(a => a[0][0] === 't'))].slice(0, 3);
    return got.length < 3 ? shuffle(pool).slice(0, 3) : got;
  }
  const say = (id, lines, done, ch) => Talk.run('bjl_' + id, lines, done, ch);
  function meet() {
    const D = data(), d = D.date; if (!d || Talk.on) return;
    if (busy()) { UI.toast('Bad moment', 'Finish what you’re in the middle of first.', 3); return; }
    if (d.wed) return wedding();
    const id = d.id, S = JSPOT[d.k], q = D.p[id], Q = questions(id); let sc = d.k === JAWNS[id].fav ? 1 : 0, i = 0;
    const paid = !S.cost || Bank.pay(S.cost, 'Date at ' + S.n);
    if (paid && S.cost) UI.toast('-$' + S.cost, 'You got this one.', 2.4);
    const ask = () => {
      if (i >= Q.length) return over(id, sc);
      const [key, [line, ...ans]] = Q[i++]; q.asked.push(key);
      say(id, line, null, shuffle(ans.map((a, n) => [a[0], () => { sc += 2 - n; Snd.play(n === 0 ? 'good' : n === 1 ? 'ui' : 'bad'); say(id, a[1], ask); }])));
    };
    say(id, [S.say, ...(paid ? [] : ['Short on cash? I’ve got it. You get the next one.']), ...(sc ? ['And you picked my favorite place. You read my profile.'] : [])], ask);
  }
  /* score 0 to 7 */
  function over(id, sc) {
    const D = data(), q = D.p[id], h = pro(id), J = JAWNS[id]; clear(); q.dates++; q.day = day();
    if (q.st === 'match') {
      if (sc >= GOOD) {
        love(id, sc * 4); keep();
        return say(id, ['I don’t say this a lot. I had a really good time.'], null, [
          ['Be my jawn. Officially', () => { official(id); say(id, 'Officially. Look at us. Okay, I’m deleting the app. You first.', () => won(id)); }],
          ['Let’s go out again soon', () => say(id, 'Soon. I’m holding you to that.', () => UI.toast('Second date?', `${J.name} is hoping you’ll ask again.`, 4))]
        ]);
      }
      if (sc >= OK) { love(id, sc * 2); keep(); return say(id, 'That was… fine? I think we can do better. Ask me again.', () => UI.toast('Could go either way', `${h[2]} would give it another try.`, 4)); }
      q.st = 'ex'; keep(); return say(id, 'You seem like a person. I’m going to go stand on a different corner now.', () => UI.toast('Unmatched', 'Some jawns just aren’t yours. The profile usually has the answers in it.', 5));
    }
    love(id, sc * 4 - 5); keep();
    if (sc < GOOD) return say(id, sc >= OK ? 'Long day, huh? Me too. Walk me to the train.' : 'Are you mad at me? You seem far away tonight.', () => UI.toast('Not your best night', 'It happens. Flowers don’t hurt.', 4));
    const ch = [['Walk to the train together', () => { love(id, 3); keep(); UI.toast('Good night', 'You took the long way.', 3); }], ['Go home together', () => night(id)]];
    if (D.ring && q.st === 'beau' && q.love >= NEED.ring) ch.unshift(['Get down on one knee', () => propose(id)]);
    say(id, 'I like this. I like us.', null, ch);
  }
  function official(id) {
    const D = data(); D.p[id].st = 'beau'; D.p[id].since = day(); love(id, 15);
    for (const k of matches()) D.p[k].st = 'left'; keep();
  }
  const portrait = id => `<img src="${face(id)}" alt="">`;
  function won(id) {
    const h = pro(id); Snd.play('win');
    UI.card(`<div class="got bjl-got">${portrait(id)}<h2>You and ${esc(JAWNS[id].name)}</h2><p class="perk">It’s official. Your phone now has a page for the two of you: plan dates, send flowers, or ask ${h[1]} to walk with you.</p><div class="row"><button class="big" id="mx">Good jawn, located</button></div></div>`);
    $('mx').onclick = () => UI.card(null);
  }
  /* the door closes, and then it's morning */
  function night(id) {
    love(id, 6);
    UI.fade(() => { W.day = .3; Game.heal(60, true); keep(); }, `<small>The next morning</small>${pick(['Somebody made eggs.', 'The El went by eleven times. Nobody noticed.', 'There’s a second toothbrush now.'])}`, 1.8);
  }

  /* ---------------- ring, proposal, wedding ---------------- */
  let shop = null;
  function rings() {
    const D = data(), id = beau();
    if (D.ring) return Talk.run('bjl_ring', 'You already have one in your pocket. I can see it. Everybody can see it. Go ask.');
    UI.card(`<h2>Jewelers’ Row</h2><p class="lead">${id ? 'For ' + esc(JAWNS[id].name) + '? ' : ''}“They never say yes to the ring, hon. They say yes to you.” · ${Bank.paymentLabel()}</p><div class="list">${JRINGS.map((r, i) => `<button data-i="${i}"><span><b>${esc(r[0])}</b><br><small>${esc(r[2])}</small></span><em>$${r[1].toLocaleString()}</em></button>`).join('')}</div><div class="row"><button id="mx">Just looking</button></div>`);
    $('mx').onclick = () => UI.card(null);
    $('card').querySelectorAll('[data-i]').forEach(b => b.onclick = () => buyRing(+b.dataset.i));
  }
  function buyRing(i) {
    const r = JRINGS[i]; if (data().ring || !Bank.pay(r[1], r[0])) { Snd.play('bad'); UI.toast('Not today', `That one is $${r[1].toLocaleString()}.`, 2.6); return false; }
    data().ring = r[0]; keep(); Snd.play('coin'); UI.card(null); UI.toast(r[0], beau() ? 'Have a good date with this in your pocket, once you’re both sure.' : 'Now you need somebody to give it to.', 5); return true;
  }
  function propose(id) {
    say(id, 'What are you doing? Is your shoe— oh. Oh my God.', null, shuffle([
      ['I want every delay on this line to be with you', () => yes(id, 'Yes. Yes! Every single one. Every signal problem. YES.')],
      ['Marry me', () => yes(id, 'That’s it? Two words? …They’re the right two. Yes.')],
      ['It’d be great for taxes', () => { love(id, -8); keep(); say(id, 'Get up. Ask me again when it isn’t April in your heart.', () => UI.toast('Not like that', 'You still have the ring.', 4)); }]
    ]));
  }
  function yes(id, line) { const D = data(); D.p[id].st = 'engaged'; D.worn = D.ring; D.ring = ''; love(id, 10); keep(); say(id, line, () => { Snd.play('win'); UI.toast('Engaged!', 'Plan the wedding in Bad Jawn Locater whenever you’re ready.', 6); }); }
  function wedding() {
    const D = data(), d = D.date, id = d.id, J = JAWNS[id], W0 = JWED[d.k];
    const vow = t => () => say(id, t, () => Talk.run('bjl_clerk', ['By the power vested in me, and honestly mostly by the two of you…', 'You’re married. Kiss, or shake hands, I’m not your boss. NEXT!'], () => {
      const q = D.p[id], n = 180 + Math.floor(Math.random() * 13) * 20; q.st = 'married'; q.since = day(); love(id, 20); clear(); Game.earn(n, 'Envelopes from the guests', true); Game.heal(300, true); keep(); Snd.play('win');
      UI.card(`<div class="got bjl-got">${portrait(id)}<h2>Just married</h2><p class="perk">You and ${esc(J.name)}, at ${esc(W0.n)}. The guests stuffed <b>$${n}</b> into envelopes. Somebody’s uncle is crying into a tray of ziti.</p><p class="dim">Once a day you can have dinner at home together, from the app.</p><div class="row"><button class="big" id="mx">I do</button></div></div>`); $('mx').onclick = () => UI.card(null);
    }));
    Talk.run('bjl_clerk', ['Everybody here? Everybody sober? Close enough.', `We’re here for you and ${J.name}, who met on an app called, and I’m reading this, Bad Jawn Locater.`, 'You wrote something. Go ahead.'], null, [
      ['You’re the only one I’d miss a train for', vow('I had a whole page. I can’t read it. I’m crying on the page. Me too. That’s the page.')],
      ['I swiped right and I was right', vow('You practiced that. You practiced that in the mirror. I love you so much.')],
      ['I’ll save you the last bite. Always', vow('That’s the most serious thing anybody’s ever said to me.')]
    ]);
  }

  /* ---------------- children ---------------- */
  function expect(adopt) { const D = data(), id = beau(); if (!id || D.due || D.kids.length >= MOSTKIDS || D.p[id].love < NEED.baby) return false; D.due = { t: now() + DUE, by: id, wed: D.p[id].st === 'married' ? 1 : 0, adopt: adopt ? 1 : 0 }; love(id, 5); keep(); return true; }
  const free = n => JNAMES.find(k => !data().kids.some(q => q.n === k) && k !== n) || 'Junior';
  function born(name) {
    const D = data(), u = D.due; if (!u) return null;
    const J = JAWNS[u.by].fig.w, R = Math.floor(Math.random() * 1e5), k = { n: (name || '').trim().slice(0, 16) || free(), by: u.by, wed: u.wed, adopt: u.adopt, born: now(), s: R, skin: u.adopt ? pick(SKIN) : J.skin, hair: J.hair };
    D.kids.push(k); D.due = null; keep(); return k;
  }
  let asking = false;
  function arrive() {
    const u = data().due, who = JAWNS[u.by].name; asking = true;
    UI.fade(() => {
      if (!data().due) { asking = false; return; }
      Snd.play('win'); const first = free();
      UI.card(`<div class="got bjl-got"><h2>${u.adopt ? 'Welcome home' : 'It’s a baby!'}</h2><p class="perk">${u.adopt ? 'The judge smiled, signed the paper, and gave the baby a stuffed bear.' : 'Eleven hours, one vending machine dinner, and now there’s one more of you.'} ${esc(who)} is holding ${u.adopt ? 'your kid' : 'the baby'} and asking you for a name.</p>
        <form id="bjl-name"><input id="bjl-n" maxlength="16" value="${esc(first)}" aria-label="Baby’s name" autocomplete="off"><button type="button" id="bjl-r">Another idea</button><button class="big">That’s the one</button></form></div>`);
      $('bjl-r').onclick = () => { const L = JNAMES.filter(n => n !== $('bjl-n').value && !data().kids.some(k => k.n === n)); $('bjl-n').value = pick(L.length ? L : JNAMES); };
      $('bjl-name').onsubmit = e => { e.preventDefault(); const k = born($('bjl-n').value); asking = false; UI.card(null); if (k) UI.toast('Welcome to Philadelphia, ' + k.n, 'Find your family in Bad Jawn Locater.', 6); };
    }, `<small>${u.adopt ? 'Family Court, 15th and Arch' : 'Pennsylvania Hospital, 8th and Spruce'}</small>${u.adopt ? 'All rise.' : 'It’s time.'}`, 1.6);
  }

  /* ---------------- how they look ---------------- */
  const pram = c => { const g = new GB(); g.box(0, .62, 0, .42, .26, .7, c); g.dome(0, .74, -.16, .25, c, { sy: 1.05 }); g.box(0, .76, .12, .38, .05, .42, '#f4efe2'); g.sph(0, .82, -.1, .085, '#e8b890'); for (const s of [-1, 1]) { for (const z of [-.24, .24]) g.add('torusT', s * .22, .16, z, .15, .15, .7, '#22252c', { ry: Math.PI / 2 }); g.rod(V3(s * .2, .2, .24), V3(s * .16, .55, -.2), .016, '#b9bec4'); g.rod(V3(s * .2, .2, -.24), V3(s * .16, .55, .2), .016, '#b9bec4'); g.rod(V3(s * .17, .7, -.3), V3(s * .17, 1.02, -.56), .016, '#b9bec4'); } g.rod(V3(-.18, 1.02, -.56), V3(.18, 1.02, -.56), .022, '#22252c'); return g.mesh(); };
  function kidMesh(k) {
    const n = size(k); if (!n) return pram(['#2f7f86', '#c8302a', '#6a3a8c', '#d9b04a'][k.s % 4]);
    const w = whois({ seed: k.s + 1, plain: 1, skin: k.skin, hair: k.hair, body: k.s % 2 ? 'f' : 'h' }); w.x = k.s % 3 ? [] : ['pack']; w.top = k.s % 2 ? pick(['pony', 'braids', 'bob']) : 'short'; w.shoe = '#e8303a'; return kitFriend({ h: n === 1 ? .5 : .7, w });
  }
  const pics = {};
  function face(id) { // photograph the model for the app, the way foodIcon does
    if (pics[id]) return pics[id];
    const w = 330, h = 300, rt = new T3.WebGLRenderTarget(w, h, { samples: 4 }), S = new T3.Scene(), J = JAWNS[id], c = new T3.PerspectiveCamera(24, w / h, .1, 20), bg = ['#f2b8c6', '#b8d8e8', '#f2d9a0', '#c3e0bd', '#d5c3ea'][Object.keys(JAWNS).indexOf(id) % 5];
    let m, y = 1.52, r = 1.75; S.background = new T3.Color(bg);
    if (J.fig) { m = kitFriend(J.fig); y *= J.fig.h; } else { const g = new GB(); g.bx(0, 0, 0, .52, .06, .52, '#e8641e'); g.add('cone', 0, .4, 0, .2, .74, .2, '#f26a1b'); g.cyl(0, .3, 0, .145, .11, '#f4f2ec', { hi: 1 }); m = g.mesh(); y = .4; r = 2.3; }
    m.rotation.y = .3; S.add(m); c.position.set(0, y + .06, r); c.lookAt(0, y, 0);
    const d = new T3.DirectionalLight('#fff4e0', 2.6); d.position.set(2, 3, 4); S.add(d, new T3.HemisphereLight('#fff', '#a89070', 1.7));
    const o = W.r.getRenderTarget(), au = W.r.shadowMap.autoUpdate, px = new Uint8Array(w * h * 4); W.r.shadowMap.autoUpdate = false; W.r.setRenderTarget(rt); W.r.render(S, c); W.r.readRenderTargetPixels(rt, 0, 0, w, h, px); W.r.setRenderTarget(o); W.r.shadowMap.autoUpdate = au; rt.dispose(); disposeTree(m);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h);
    for (let v = 0; v < h; v++) for (let x = 0; x < w; x++) { const a = (v * w + x) * 4, b = ((h - 1 - v) * w + x) * 4; for (let k = 0; k < 3; k++) im.data[a + k] = 255 * Math.pow(px[b + k] / 255, 1 / 2.2); im.data[a + 3] = 255; }
    g.putImageData(im, 0, 0); return pics[id] = cv.toDataURL('image/jpeg', .88);
  }

  /* ---------------- standing in the world ---------------- */
  /* whoever you have a date with, waiting where they said. Safe to call at any time. */
  const EXTRA = ['clerk', 0, 1, 2, 3, 4, 5];
  let shown = '';
  function sync(force) {
    const d = data().date, sig = d ? d.id + d.k + d.wed : ''; if (sig === shown && !force) return; shown = sig;
    Cast.rm(KEY); for (const e of EXTRA) Cast.rm(KEY + e); if (!d) return;
    const t = target(d), J = JAWNS[d.id], r = roadAt(t.x, t.z, 40), p = r && r.r.pos(r.s), ry = p ? Math.atan2(p.x - t.x, p.z - t.z) : 0;
    Cast.put('bjl_' + d.id, t.x, t.z, ry, { key: KEY, talk: meet, mesh: () => d.wed ? kitFriend({ ...J.fig, w: { ...J.fig.w, shirt: '#f7f4ec', pants: '#f7f4ec', shoe: '#ffffff', long: true, x: J.fig.w.x.filter(k => k !== 'pack' && k !== 'tote') }, hand: g => { for (let i = 0; i < 7; i++) g.sph(.25 + Math.cos(i) * .05, .92 + (i % 2) * .03, .1 + Math.sin(i) * .05, .035, i % 2 ? '#ffd3e0' : '#ff7ab8'); } }) : castMesh('bjl_' + d.id) });
    if (d.wed) { const at = (a, b) => ({ x: t.x + Math.cos(ry) * a + Math.sin(ry) * b, z: t.z - Math.sin(ry) * a + Math.cos(ry) * b }); const c = at(1.3, 0); Cast.put('bjl_clerk', c.x, c.z, ry, { key: KEY + 'clerk', mesh: () => kitPerson({ seed: 77, plain: 1, shirt: '#2b2d33', pants: '#2b2d33' }) }); for (let i = 0; i < 6; i++) { const q = at((i < 3 ? -1.5 : 2.6) + (i % 3) * (i < 3 ? -.9 : .9), i % 2 ? .3 : 0); Cast.put('guest', q.x, q.z, ry, { key: KEY + i, bop: 3, mesh: () => kitPerson({ seed: 500 + i * 17, plain: 1, pose: i % 2 ? 'cheer' : 'stand' }) }); } }
  }
  const STROLL = ['Slow down. Look at that cornice.', 'If we’re near a water ice, I’m not saying anything. I’m just looking at you.', 'This is my favorite part of the day.', 'I bet you a pretzel the next bus says NOT IN SERVICE.'];
  const walkers = () => Mates.a.filter(m => String(m.id).startsWith(KEY + '_'));
  const send = () => { for (const m of walkers()) Mates.drop(m.id); };
  function walk(what) { /* 'beau' or a kid's number */
    const id = KEY + '_' + what; if (Mates.has(id)) { Mates.drop(id); return false; }
    if (busy()) { UI.toast('Not right now', 'It isn’t safe out there at the moment.', 3); return false; }
    if (what === 'beau') Mates.add(id, castMesh('bjl_' + beau()), { off: 1.7 }); else Mates.add(id, kidMesh(data().kids[what]), { off: 1.3, pet: size(data().kids[what]) ? 0 : 1 }); return true;
  }
  /* at home: they are in the room with you */
  let house = null;
  const lives = () => { const id = beau(), q = id && data().p[id]; return q && (q.st === 'married' || q.love >= NEED.baby) ? id : null; };
  function home() {
    const H = Home.in; if (house && (house.H !== H || house.G !== H.G)) house = null; if (!H || !H.G || Home.tour || house) return;
    house = { H, G: H.G, a: [] }; const id = lives(), D = data(), L = [...(id && !Mates.has(KEY + '_beau') ? [{ m: () => castMesh('bjl_' + id), id }] : []), ...D.kids.map((k, i) => ({ m: () => kidMesh(k), k, i })).filter(q => !Mates.has(KEY + '_' + q.i))];
    for (const q of L) for (let t = 0; t < 120; t++) { const x = rnd(-H.w / 2 + .8, H.w / 2 - .8), z = -rnd(1.6, H.d * .7); if (H.sol.some(s => Math.hypot(s[0] - x, s[1] - z) < Math.max(s[2], s[3]) + .4) || house.a.some(o => Math.hypot(o.x - x, o.z - z) < 1) || Math.hypot(x - H.door, z + 1.1) < 1.8) continue; const m = q.m(); m.position.set(x, 0, z); m.rotation.y = Math.random() * 6; H.G.add(m); house.a.push({ ...q, m, x, z }); break; }
  }
  const kidSay = k => { const n = size(k); UI.say(k.n, pick(JKID[n])); };
  function play(i) { const k = data().kids[i]; kidSay(k); if (!once('kid' + i)) return false; Game.heal(30, true); UI.toast('Time with ' + k.n, ['You did the bus noise forty times.', 'You built a train out of the couch. It’s running late.', 'You lost at Uno. There may have been cheating.'][size(k)], 3.4); keep(); return true; }

  /* ---------------- every frame ---------------- */
  let slow = 0;
  function tick(dt) {
    if ((slow -= dt) > 0) return; slow = .5; const D = data(), P = Game.P, id = beau();
    if (D.date && now() > D.date.t && !Talk.on) { const d = D.date, q = D.p[d.id]; clear(); if (d.wed) UI.toast('The clerk went home', 'Set another day for the wedding.', 5); else { love(d.id, -10); if (q.st === 'match' && !q.love) q.st = 'ex', q.day = day(); UI.toast('You stood ' + JAWNS[d.id].name + ' up', 'The bench got cold. Ask again, and show up.', 5); } keep(); }
    sync();
    if (walkers().length && (Combat.on || Heat.n > 0 || Under())) { send(); UI.toast('Your family headed home', 'Good call. This is no place for them.', 4); }
    if (D.due && now() > D.due.t && !asking && !UI.open && !UI.fading && !busy() && !Talk.on && !Game.veh && Game.mode === 'street' && !Home.in) arrive();
    if (id && D.p[id].love > 30 && now() - (D.p[id].last || 0) > DAY * 3) { love(id, -6); UI.say(JAWNS[id].name + ', by text', pick(['Are you alive? Blink twice.', 'I saw a pigeon that walks like you. Call me.', 'I’m eating your leftovers. This is a threat and a cry for help.'])); keep(); }
    home();
    if (house) for (const q of house.a) { const w = Home.W(house.H, q.x, q.z), a = Math.atan2(P.x - w.x, P.z - w.z) - (house.H.P ? house.H.P.ry : 0); if (Math.hypot(P.x - w.x, P.z - w.z) < 4) q.m.rotation.y = a; }
  }
  { const f = Game.step; Game.step = function (dt) { f.call(this, dt); if (this.playing() && !UI.fading) tick(dt); }; }
  { const f = Game.resume; Game.resume = function () { f.call(this); send(); asking = false; house = null; sync(true); if (this.save.wp && this.save.wp.bjl && !data().date) this.save.wp = null; }; }
  PLACEHOOK.push(() => {
    const s = spot(39.9487, -75.1526, /Sansom/), r = roadAt(s.x, s.z, 40), p = r.r.pos(r.s), ry = Math.atan2(p.x - s.x, p.z - s.z); shop = { x: s.x, z: s.z, ry }; const f = { x: s.x + Math.sin(ry) * .9, z: s.z + Math.cos(ry) * .9 }; shop.at = f;
    KEEP.push({ x: s.x, z: s.z, w: 1.4, d: 1, c: Math.cos(ry), s: Math.sin(ry) });
    Props.add(s.x, s.z, 130, () => { const G = new T3.Group(), g = new GB(); g.bx(0, 0, 0, 1.9, .85, .6, '#3a2a4a'); g.box(0, .98, 0, 1.8, .26, .52, '#dfeaf0'); g.box(0, 1.12, 0, 1.9, .03, .6, '#d9b04a'); for (let i = 0; i < 9; i++) { g.box(-.72 + i * .18, .95, .27, .1, .08, .03, '#17131f'); g.add('torusT', -.72 + i * .18, 1, .29, .028, .028, .6, '#ffd34d', { glow: .5 }); g.sph(-.72 + i * .18, 1.03, .295, .012, '#ffffff', { glow: 1.2 }); } for (const u of [-.9, .9]) g.cyl(u, .85, -.2, .03, 1.5, '#d9b04a'); G.add(g.mesh()); const b = panel(signTex('JEWELERS’ ROW · RINGS', { bg: '#3a2a4a', ink: '#ffd98a', center: true, w: 700, h: 100 }), 2.1, .3, .7); b.position.set(0, 2.2, -.16); G.add(b); const m = kitPerson({ seed: 41, plain: 1, body: 'f', hair: '#d8d3c8', shirt: '#6a3a8c' }); m.position.set(0, 0, -.62); G.add(m); return G; }, { ry, col: [[0, -.2, .95, .55]] });
  });
  INTER.push((add, a, m) => {
    if (m !== 'street' || Game.veh) return;
    if (shop && !Home.in && !Miss.on) add(shop.at.x, shop.at.z, 1.9, 'Look at rings', rings);
    if (!Miss.on) for (const f of walkers()) { const k = data().kids[f.id.slice(KEY.length + 1)]; if (k) add(f.x, f.z, 1.6, (size(k) ? 'Talk to ' : 'Check on ') + k.n, () => kidSay(k), .5); else if (beau()) add(f.x, f.z, 1.6, 'Talk to ' + JAWNS[beau()].name, () => UI.say(JAWNS[beau()].name, pick(STROLL)), .5); }
    if (house && house.H === Home.in) for (const q of house.a) { const w = Home.W(house.H, q.x, q.z); if (q.id) add(w.x, w.z, 1.5, 'Talk to ' + JAWNS[q.id].name, () => say(q.id, pick(['You’re home! Shoes. SHOES.', 'I made too much. I always make too much. Sit.', 'The neighbor’s doing karaoke again. I think it’s Hall and Oates. I think it’s one guy doing both.', 'How was the train? Tell me everything. Start with who was eating what.'])), -.2); else add(w.x, w.z, 1.5, (size(q.k) ? 'Play with ' : 'Hold ') + q.k.n, () => play(q.i), -.2); }
  });
  { const f = cityPins; cityPins = function (all) { const o = f(all), d = data().date, x = shop ? [{ k: 'lead', name: 'Jewelers’ Row', d: 'Engagement rings, on Sansom Street.', x: shop.x, z: shop.z, b: '◇', bg: '#6a3a8c', fg: '#fff' }] : []; if (d) { const t = target(d); x.push({ k: 'lead', name: d.wed ? 'Your wedding' : 'Date with ' + JAWNS[d.id].name, d: t.n, x: t.x, z: t.z, b: '♥', bg: '#e0287a', fg: '#fff', big: 1 }); } return o.concat(x); }; }

  /* ---------------- the app ---------------- */
  let from = null, tab = 'swipe';
  const shell = (body, sub) => {
    const id = beau(), n = matches().length;
    UI.card(`<article id="handset" class="social bjl"><header>${from ? '<button id="apps-back">Apps</button>' : ''}<b>Bad Jawn Locater</b><button id="apps-close">Close</button></header>
      ${sub ? '' : `<div class="tabs">${[['swipe', 'Swipe'], ['chats', 'Matches' + (n ? ' · ' + n : '')], ['us', id || data().kids.length ? 'Family' : 'Us']].map(t => `<button data-t="${t[0]}" ${tab === t[0] ? 'aria-current="true"' : ''}>${t[1]}</button>`).join('')}</div>`}${body}</article>`);
    if (from) $('apps-back').onclick = from; $('apps-close').onclick = () => UI.card(null);
    $('card').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
  };
  const on = (id, f) => { if ($(id)) $(id).onclick = f; };
  const draw = () => ({ swipe: swipePage, chats: chatPage, us: usPage })[tab]();
  function open(back) { from = typeof back === 'function' ? back : null; tab = beau() || data().kids.length ? 'us' : data().date ? 'chats' : 'swipe'; draw(); }
  const profile = id => { const J = JAWNS[id]; return `<div class="pic">${portrait(id)}<div class="yes">RIGHT ON</div><div class="nah">NAH</div><h3>${esc(J.name)} <span>${J.age || 'municipal'}</span></h3></div><p class="job">${esc(J.job)} · ${esc(J.hood)}</p><p>${esc(J.bio)}</p>`; };
  function swipePage() {
    const D = data(), id = beau();
    if (id) return shell(`<div class="none"><h3>Paused</h3><p>You located a jawn. ${esc(JAWNS[id].name)} would like you to put this away.</p></div>`);
    const L = deck(), who = L[0], sel = `<label class="show">Show me <select id="bjl-show">${[['all', 'Everybody'], ['f', 'Women'], ['m', 'Men']].map(o => `<option value="${o[0]}" ${D.show === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>`;
    shell(who ? `<div id="bjl-card" class="jcard">${profile(who)}</div><div class="acts"><button id="bjl-no" aria-label="Reject">✕</button><button id="bjl-yes" aria-label="Match">♥</button></div><p class="hint">Swipe left to pass, right to match. Arrow keys work too.</p>${sel}` : `<div class="none"><h3>That’s everybody</h3><p>You’ve run out of jawns. Somebody who passed on you may come around in a few days.</p><button class="big" id="bjl-again">Look at the ones I passed on</button></div>${sel}`);
    $('bjl-show').onchange = e => { D.show = e.target.value; keep(); draw(); };
    on('bjl-again', () => { again(); draw(); }); if (!who) return;
    on('bjl-no', () => fling(-1)); on('bjl-yes', () => fling(1));
    const c = $('bjl-card'); let x0 = null, dx = 0; const put = () => { c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; c.style.setProperty('--y', Math.max(0, Math.min(1, dx / 90))); c.style.setProperty('--n', Math.max(0, Math.min(1, -dx / 90))); };
    c.onpointerdown = e => { if (c.dataset.gone) return; x0 = e.clientX; dx = 0; c.style.transition = 'none'; try { c.setPointerCapture(e.pointerId); } catch (_) { } };
    c.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; put(); };
    c.onpointerup = () => { if (x0 === null) return; x0 = null; c.style.transition = ''; if (Math.abs(dx) > 80) fling(Math.sign(dx)); else { dx = 0; put(); } };
    c.onpointercancel = () => { x0 = null; dx = 0; c.style.transition = ''; put(); };
    c.dataset.id = who;
  }
  function fling(s) {
    const c = $('bjl-card'); if (!c || c.dataset.gone) return; c.dataset.gone = 1; const id = c.dataset.id;
    c.style.transform = `translateX(${s * 460}px) rotate(${s * 24}deg)`; c.style.setProperty(s > 0 ? '--y' : '--n', 1); Snd.play('ui');
    const r = s > 0 ? right(id) : (left(id), 'left');
    setTimeout(() => { if ($('bjl-card') !== c) return; if (r === 'match') matched(id); else if (r === 'scam') scam(); else { if (r === 'cone') UI.toast('You matched with a traffic cone', 'It’s saving a spot for its cousin. It won’t be moving.', 4); else if (r === 'no') UI.toast('No match', JAWNS[id].name + ' swiped the other way. It happens to everybody.', 3); draw(); } }, 230);
  }
  function matched(id) {
    Snd.play('win'); shell(`<div class="match">${portrait(id)}<h2>It’s a jawn!</h2><p>You and ${esc(JAWNS[id].name)} both swiped right.</p><blockquote>${esc(JAWNS[id].hey)}</blockquote><button class="big" id="bjl-ask">Ask ${pro(id)[1]} out</button><button id="bjl-on">Keep swiping</button></div>`, 1);
    on('bjl-ask', () => askPage(id)); on('bjl-on', () => { tab = 'swipe'; draw(); });
  }
  function scam() {
    shell(`<div class="match">${portrait('prince')}<h2>He wrote right away</h2><blockquote>My dear. I am in love with you since eleven seconds. My yacht has flat tire. Please send $50 gift card and we marry.</blockquote><button class="big" id="bjl-rep">Report him</button><button id="bjl-pay">Send $50</button></div>`, 1);
    on('bjl-rep', () => { UI.toast('Reported', 'He was a man named Doug in Bensalem. Thank you for keeping the jawns safe.', 5); Snd.play('good'); draw(); });
    on('bjl-pay', () => { if (!Bank.pay(50, 'Gift card')) UI.toast('Card declined', 'Honestly, a stroke of luck.', 3); else { keep(); UI.toast('This account has been deleted', 'So has your $50. There was never a yacht.', 5); } draw(); });
  }
  function chatPage() {
    const D = data(), L = matches(), d = D.date;
    shell(`${d ? `<div class="rowp now">${portrait(d.id)}<span><b>${d.wed ? 'Your wedding' : 'Date with ' + esc(JAWNS[d.id].name)}</b><small>${esc(target(d).n)}</small></span><button id="bjl-go">Guide me</button><button id="bjl-off">Cancel</button></div>` : ''}
      ${L.filter(id => !d || d.id !== id).map(id => `<div class="rowp">${portrait(id)}<span><b>${esc(JAWNS[id].name)}</b><small>${esc(D.p[id].dates ? 'Ready for another try.' : JAWNS[id].hey)}</small></span>${d ? '' : `<button data-ask="${id}">Ask out</button>`}</div>`).join('')}
      ${L.length || d ? '' : `<div class="none"><h3>No matches yet</h3><p>${beau() ? 'And you don’t need any.' : 'Swipe right on somebody. Read the bio first, it comes up later.'}</p></div>`}`);
    $('card').querySelectorAll('[data-ask]').forEach(b => b.onclick = () => askPage(b.dataset.ask));
    on('bjl-go', () => { guide(); UI.card(null); UI.toast('Pin set', target(d).n, 3); });
    on('bjl-off', () => { if (!d.wed) love(d.id, -4); clear(); keep(); draw(); });
  }
  const metres = u => { const m = u / .3; return m > 950 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m'; };
  function askPage(id) {
    const q = data().p[id];
    if (q.dates && q.day === day()) { UI.toast('Give it a day', `You just saw ${pro(id)[1]}. Sleep on it, or try again later.`, 4); return; }
    shell(`<div class="match">${portrait(id)}<h2>Where to?</h2>${options(id).map(k => `<button data-k="${k}" class="where"><b>${esc(JSPOT[k].n)}</b><small>${k === JAWNS[id].fav ? 'Their favorite · ' : ''}${metres(away(k))} · ${JSPOT[k].cost ? '$' + JSPOT[k].cost : 'free'}</small></button>`).join('')}<button id="bjl-back">Never mind</button></div>`, 1);
    $('card').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { UI.card(null); plan(id, b.dataset.k); }); on('bjl-back', draw);
  }
  function usPage() {
    const D = data(), id = beau(), q = id && D.p[id], h = id && pro(id), J = id && JAWNS[id], st = q && { beau: 'Together', engaged: 'Engaged', married: 'Married' }[q.st], B = [];
    if (id) {
      if (D.date) B.push(['go', D.date.wed ? 'Guide me to the wedding' : 'Guide me to the date']); else B.push(['date', 'Plan a date']);
      if (q.st === 'married') B.push(['dinner', did('dinner') ? 'Dinner at home · done today' : 'Dinner at home', did('dinner')]);
      B.push(['flowers', did('flowers') ? 'Flowers · sent today' : 'Send flowers · $15', did('flowers')], ['walk', Mates.has(KEY + '_beau') ? 'Say goodbye for now' : `Ask ${h[1]} to walk with you`]);
      if (q.st === 'engaged' && !D.date) B.push(['wed', 'Plan the wedding']);
      if (!D.due && D.kids.length < MOSTKIDS) B.push(['kid', 'Talk about having a kid', q.love < NEED.baby, 'when you’re closer']);
    }
    const ring = q && q.st === 'beau' ? q.love < NEED.ring ? '' : D.ring ? `You have the ring. The end of a good date is a good time.` : 'It might be time for a ring. Jewelers’ Row is on Sansom Street, at 7th.' : '';
    shell(`${id ? `<div class="us">${portrait(id)}<div><h3>${esc(J.name)}</h3><p>${st}</p><div class="meter" role="meter" aria-label="Closeness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${q.love}"><i style="width:${q.love}%"></i></div><small>Closeness ${q.love}%</small></div></div>${ring ? `<p class="tip">${ring}</p>` : ''}<div class="grid2">${B.map(b => `<button data-b="${b[0]}" ${b[2] ? 'disabled' : ''}>${esc(b[1])}${b[2] && b[3] ? `<small>${b[3]}</small>` : ''}</button>`).join('')}</div>` : `<div class="none"><h3>${D.kids.length ? 'Single, with company' : 'Just you'}</h3><p>${D.kids.length ? 'The kids are fine. They think you’re hilarious.' : 'Have a good date and this page gets a lot busier.'}</p></div>`}
      ${D.due ? `<p class="tip">${D.due.adopt ? 'The adoption agency will call' : 'Baby on the way'}: about ${Math.max(1, Math.ceil((D.due.t - now()) / 60))} minutes of play. Sleeping at home passes time.</p>` : ''}
      ${D.kids.length ? `<h4>Kids</h4>${D.kids.map((k, i) => `<div class="rowp"><span><b>${esc(k.n)}</b><small>${['Baby', 'Toddler', 'Kid'][size(k)]} · with ${esc(JAWNS[k.by] ? JAWNS[k.by].name : 'you')}</small></span><button data-play="${i}" ${did('kid' + i) ? 'disabled' : ''}>Play</button><button data-walk="${i}">${Mates.has(KEY + '_' + i) ? 'Take home' : 'Go out'}</button></div>`).join('')}` : ''}
      ${id ? `<button id="bjl-end" class="end">${q.st === 'married' ? 'Get divorced' : 'Break up'}</button>` : ''}`);
    const act = {
      go: () => { guide(); UI.card(null); }, date: () => askPage(id), wed: wedPage, kid: kidPage,
      flowers: () => { if (did('flowers')) return; if (!Bank.pay(15, 'Flowers')) { Snd.play('bad'); UI.toast('Short on cash', 'Flowers are $15.', 2.4); return; } once('flowers'); love(id, 6); keep(); UI.toast('Flowers sent', `${J.name} put them in a Wawa cup. ${h[2]} love${J.sex === 'n' ? '' : 's'} them.`, 4); draw(); },
      dinner: () => { if (!once('dinner')) return; love(id, 5); Game.heal(100, true); keep(); UI.toast('Dinner at home', D.kids.length ? 'Everybody talked at once. It was perfect.' : 'Two plates, one candle, somebody’s car alarm.', 4); draw(); },
      walk: () => { if (walk('beau')) { UI.card(null); UI.say(J.name, pick(['Coming! Which way?', 'You walk fast. Everybody in this city walks fast.'])); } else draw(); }
    };
    $('card').querySelectorAll('[data-b]').forEach(b => b.onclick = act[b.dataset.b]);
    $('card').querySelectorAll('[data-play]').forEach(b => b.onclick = () => { play(+b.dataset.play); draw(); });
    $('card').querySelectorAll('[data-walk]').forEach(b => b.onclick = () => { if (walk(+b.dataset.walk)) UI.card(null); else draw(); });
    on('bjl-end', endPage);
  }
  function wedPage() {
    const id = beau(); shell(`<div class="match"><h2>The wedding</h2>${Object.keys(JWED).map(k => `<button data-w="${k}" class="where"><b>${esc(JWED[k].n)} · $${JWED[k].cost}</b><small>${esc(JWED[k].d)}</small></button>`).join('')}<button id="bjl-back">Not yet</button></div>`, 1); on('bjl-back', draw);
    $('card').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const k = b.dataset.w; if (!Bank.pay(JWED[k].cost, 'Wedding at ' + JWED[k].n)) { Snd.play('bad'); UI.toast('Not enough', `That’s $${JWED[k].cost}. ${Bank.paymentLabel()}`, 3); return; } UI.card(null); plan(id, k, 1); });
  }
  function kidPage() {
    const id = beau(), J = JAWNS[id], m = data().p[id].st === 'married'; shell(`<div class="match">${portrait(id)}<h2>A kid?</h2><blockquote>${m ? 'I’ve been thinking about it too. Yeah. Let’s.' : 'We’re not married. I don’t care about that part. Do you? Good. Then yes.'}</blockquote><button class="big" data-a="0">Try for a baby</button><button class="big" data-a="1">Adopt</button><button id="bjl-back">Not yet</button></div>`, 1); on('bjl-back', draw);
    $('card').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = +b.dataset.a; if (!expect(a)) { draw(); return; } UI.card(null); const f = () => UI.toast(a ? 'Papers are in' : 'Two lines on the test', a ? 'The agency will call when there’s a match.' : `${J.name} already told ${pro(id)[3]} mother.`, 6); if (a) f(); else UI.fade(f, '<small>A little while later</small>What happens in the rowhouse stays in the rowhouse.', 1.8); });
  }
  function leave() { const D = data(), id = beau(); if (!id) return; if (Mates.has(KEY + '_beau')) Mates.drop(KEY + '_beau'); if (D.date) clear(); D.p[id] = { ...D.p[id], st: 'ex', love: 0, day: day() }; keep(); }
  function endPage() {
    const id = beau(), D = data(), m = D.p[id].st === 'married'; shell(`<div class="match">${portrait(id)}<h2>${m ? 'Get divorced?' : 'Break up?'}</h2><p>${D.kids.length || D.due ? 'You’ll still be a parent. The kids stay on this page and you can see them any day.' : 'You two can always run into each other on the El.'}</p><button class="big" id="bjl-back">Stay together</button><button class="end" id="bjl-yes2">${m ? 'Sign the papers' : 'End it'}</button></div>`, 1);
    on('bjl-back', draw); on('bjl-yes2', () => { const n = JAWNS[id].name; leave(); UI.toast('It’s over', n + ' kept the good pan.', 4); draw(); });
  }
  { const f = Game.onKey; Game.onKey = function (k) { if ($('bjl-card') && (k === 'arrowleft' || k === 'arrowright')) { fling(k === 'arrowleft' ? -1 : 1); return; } return f.call(this, k); }; }

  return { open, data, beau, matches, deck, left, right, again, plan, meet, over, official, propose, buyRing, expect, born, size, walk, send, play, leave, questions, sync, tick, target, place, face, kidMesh, DAY, get shop() { return shop; }, get house() { return house; } };
})();
