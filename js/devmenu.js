/* devmenu.js — dev mode's side panel: go to any place, start or finish any mission, get anything, drive anything, set the sky.
   The game keeps running while it is open. The mouse is free, WASD still walks, and dragging on the city looks around.
   Everything here acts on the live save. The switch at the foot says whether leaving puts it back or keeps it; either way you stay where you are. */
'use strict';
const DevUI = {
  on: 0, tab: 'go', cat: 'Spots', q: '', mq: '', todo: 0, kind: 'All', sc: {}, inf: { cash: 0, ammo: 0, ice: 0, boo: 0, fast: 0, hit: 0 },
  TABS: [['go', 'Go to'], ['ms', 'Missions'], ['you', 'You'], ['cars', 'Vehicles'], ['sky', 'World']],
  toggle(t) { if (this.on && (!t || t === this.tab)) this.close(); else this.open(t); },
  open(t) { if (!Dev.on) return; if (t) this.tab = t; this.on = 1; Inp.free = 1; Inp.drag = 0; Game.unlock(); document.body.classList.add('devui'); this.el().style.display = 'flex'; this.draw(); },
  close() { this.on = 0; Inp.free = 0; Inp.drag = 0; document.body.classList.remove('devui'); if ($('devp')) { $('devp').style.display = 'none'; $('dev-search').value = ''; } if (document.activeElement) document.activeElement.blur(); if (Game.playing()) Inp.lock(); },
  el() {
    let e = $('devp'); if (e) return e; e = document.createElement('div'); e.id = 'devp'; e.innerHTML = '<header><b>Dev mode</b><span><button data-u title="Hide everything (U)">Hide <kbd>U</kbd></button><button data-x title="Close the menu (T)">Close <kbd>T</kbd></button></span></header><input type="search" id="dev-search" aria-label="Search all dev tabs" placeholder="Search all dev tabs" autocomplete="off" spellcheck="false" aria-controls="dvb"><nav></nav><div id="dvb"></div><footer></footer>'; document.body.append(e);
    const search = $('dev-search');
    search.oninput = () => {
      if (this.key === 'search' && search.value.trim()) { this.filter(search.value.trim()); $('dvb').scrollTop = 0; }
      else this.draw();
    };
    e.addEventListener('click', v => {
      const b = v.target.closest('button'); if (!b) return;
      if ('x' in b.dataset) { this.close(); return; }
      if ('u' in b.dataset) { Dev.hide(1); return; }
      if (b.dataset.t || b.dataset.c) {
        this.tab = b.dataset.t || b.closest('section')?.dataset.tab || this.tab;
        if (b.dataset.c) {
          if (this.tab === 'go') { this.cat = b.dataset.c; this.q = ''; }
          else { this.kind = b.dataset.c; if (search.value) this.mq = ''; }
        }
        search.value = ''; this.draw(1); return;
      }
      const f = this.F[+b.dataset.f]; if (f) { Snd.play('ui'); f(); if (this.on) this.draw(); }
    });
    e.addEventListener('focusin', () => Inp.k.clear());
    e.addEventListener('keydown', v => {
      if (v.target === search) {
        v.stopPropagation();
        if (v.key === 'Escape') {
          v.preventDefault();
          if (search.value) { search.value = ''; this.draw(); } else search.blur();
        }
        // Enter moves focus only. A match might be a destructive cheat.
        if (v.key === 'Enter' && search.value.trim()) {
          v.preventDefault();
          [...$('dvb').querySelectorAll('button,input')].find(b => !b.closest('[hidden]'))?.focus();
        }
        return;
      }
      if (v.key === 'Escape' && v.target.tagName === 'INPUT') { v.target.blur(); v.stopPropagation(); }
      if (v.key === 'Enter' && v.target.id === 'dq') { const b = $('dvl').querySelector('button'); if (b) { b.click(); v.target.blur(); } }
      if (v.key === 'Tab' || (v.key === 'Enter' || v.key === ' ') && v.target.tagName === 'BUTTON') v.stopPropagation();
    });
    return e;
  },
  /* a button that runs f. The list of functions is rebuilt with each draw */
  b(l, f, on, c = '') { this.F.push(f); return `<button data-f="${this.F.length - 1}" class="${on ? 'on ' : ''}${c}">${l}</button>`; },
  draw(top) {
    const e = this.el(), B = $('dvb'), query = $('dev-search').value.trim(), k = query ? 'search' : this.tab, was = this.key, y = B.scrollTop;
    this.F = []; this.key = k;
    e.querySelector('nav').innerHTML = this.TABS.map(([i, l]) => `<button data-t="${i}" class="${i === k ? 'on' : ''}">${l}</button>`).join('');
    if (query) this.indexTabs(B);
    else {
      this.entries = null;
      e.querySelectorAll('.dev-match').forEach(b => b.classList.remove('dev-match'));
      B.innerHTML = this[k]();
    }
    e.querySelector('footer').innerHTML = this.foot();
    this.F0 = this.F.length;
    if (query) this.filter(query);
    else {
      const mq = $('dmq'); if (mq) { mq.oninput = () => { this.mq = mq.value; this.sift(); }; this.sift(); }
      const q = $('dq'); if (q) { q.oninput = () => { this.q = q.value; this.list(); }; this.list(); }
    }
    const d = $('dd'); if (d) d.oninput = () => { W.day = +d.value % 1; if (Dev.lock !== null) Dev.lock = W.day; $('dn').textContent = this.clock(); };
    B.scrollTop = top || was !== k ? 0 : y;
  },
  foot() { return `<div class="lv"><span>When I leave</span>${this.b('Undo cheats', () => { Dev.data.keep = 0; Dev.store(); }, !Dev.data.keep)}${this.b('Keep everything', () => { Dev.data.keep = 1; Dev.store(); }, Dev.data.keep)}</div>` + this.b(`Reports (${Dev.data.r.length})`, () => Dev.reports()) + this.b('Leave dev mode, stay here', () => { this.close(); Dev.toggle(); }, 0, 'g'); },
  // Use the live tab builders, including later scripts' additions. Index once per draw,
  // then filter whole rows so each action stays with its label and original callback.
  indexTabs(B) {
    B.innerHTML = this.TABS.map(([id, name]) => `<section data-tab="${esc(id)}"><h3>${esc(name)}</h3>${this[id]()}</section>`).join('') +
      '<section id="dev-places"><h3>Go to a place</h3><div id="dvl"></div></section><p id="dev-empty" role="status">No matches. Try a different name or keyword.</p>';
    this.entries = [];
    for (const tab of B.querySelectorAll('section[data-tab]')) {
      const name = tab.querySelector('h3').textContent;
      let heading;
      for (const el of tab.querySelectorAll('h4,.r,label,button')) {
        if (el.matches('h4')) { heading = el; continue; }
        if (el.matches('button') && el.closest('.r,label')) continue;
        const text = [name, heading?.textContent, el.dataset.n, el.textContent].join(' ').toLowerCase();
        this.entries.push({ el, tab, heading, text });
      }
    }
  },
  filter(query) {
    const words = query.toLowerCase().split(/\s+/), hit = text => words.every(w => text.includes(w));
    for (const el of $('dvb').querySelectorAll('section[data-tab], h4, .seg')) el.hidden = true;
    let found = false;
    // Keep fixed controls in place, including the report and save options.
    for (const b of $('devp').querySelectorAll('header button, footer button')) {
      if (b.classList.toggle('dev-match', hit(b.textContent.toLowerCase()))) found = true;
    }
    for (const { el, tab, heading, text } of this.entries) {
      el.hidden = !hit(text);
      if (el.hidden) continue;
      found = true; tab.hidden = false;
      if (heading) heading.hidden = false;
      if (el.parentElement.classList.contains('seg')) el.parentElement.hidden = false;
    }
    const places = this.list(query, hit);
    $('dev-places').hidden = !places;
    $('dev-empty').hidden = found || places > 0;
  },
  seg: a => `<div class="seg">${a.join('')}</div>`, h: (t, s = '') => `<h4>${t}${s ? `<small>${s}</small>` : ''}</h4>`, clock: () => `${Math.floor(W.day * 24)}:${String(Math.floor(W.day * 1440) % 60).padStart(2, '0')}`,

  /* ---- every place: [category, name, note, x, z, yaw, extra buttons] ---- */
  places() {
    if (this.pl) return this.pl; const A = [], add = (c, n, s, x, z, a, more) => A.push({ c, n, s, x, z, a, more, f: (n + ' ' + s).toLowerCase() }), at = (c, n, s, P, lx, more, d = 3.4) => { const q = L2W(P, lx || 0, d); add(c, n, s, q.x, q.z, P.ry, more); };
    for (const s of DEVSPOTS) add('Spots', s[0], '', ...geoXZ(s[1], s[2])); for (const h of HOODS) add('Neighborhoods', h.n, '', h.x, h.z);
    for (const id in HOMES) { const H = HOMES[id]; if (H.P) at('Homes', H.n, H.guest ? H.hood : `${H.hood} · ${$n(H.price)}`, H.P, H.door, [['Inside', () => this.inside(H)]], (H.set > 2.5 ? 3.4 - H.set + 2.6 : 3.4)); }
    for (const id in FRIENDS) { const F = FRIENDS[id]; add('People', F.name, hoodAt(F.x, F.z).n, F.x + Math.sin(F.ry) * 2.2, F.z + Math.cos(F.ry) * 2.2, F.ry); } for (const [n, p, s] of [['Meek Mill', Stars.M, 'Strawberry Mansion'], ['Lil Uzi Vert and Kur', Stars.R, 'Francisville']]) if (p) add('People', n, s, p.x + Math.sin(p.ry) * 2.6, p.z + Math.cos(p.ry) * 2.6, p.ry);
    for (const h of HUBS) if (h.pos) { const P = PLACES.find(p => p.h === h), m = [['Play', () => this.play(h)]]; if (P) at('Games and food', h.name, h.area, P, 0, m, 4.5); else add('Games and food', h.name, h.area, h.pos.x, h.pos.z, undefined, m); } else add('Games and food', h.name, h.area, h.st.x, h.st.z, undefined, [['Inside', () => { this.hub(h); }]]);
    for (const V of VENUES) if (V.pos) add('Games and food', V.n, MGS[V.id].title, V.pos.x + Math.sin(V.P.ry) * 2, V.pos.z + Math.cos(V.P.ry) * 2, V.P.ry, [['Play', () => this.venue(V)]]);
    for (const s of STOPS) add('Stops', s.name, 'Line ' + (s.line.id === 'P' ? 'PATCO' : s.line.id), s.x, s.z, undefined, s.curb || s.closed ? null : [['Platform', () => this.plat(s)]]);
    for (const s of STORES) if (s.pos) add('Shops', s.name, 'Store', s.pos.x, s.pos.z); for (const D of DEALERS) at('Shops', D.n, 'Dealership', D.P, 0, null, 3); for (const D of BODYSHOPS) at('Shops', D.n, 'Body shop', D.P, -2.6, null, 3);
    for (const s of SIGHTS) add('Sights', s.name, 'Photo sight', s.p.x, s.p.z); for (const q of Tour6.list()) { const w = Tour6.at(q); add('Sights', q.sight, 'Plaque', w.x, w.z); }
    for (const l of LOTS) if (!l.dead) { const p = L2W(l, 0, 17); add('Finds', l.n + (l.boss ? '' : ' lot'), 'Tow Crew', p.x, p.z, l.ry); } for (const j of JAMS) add('Finds', j.n, 'Traffic jam', j.x + 9, j.z + 9); for (const g of Gnomes.a) add('Finds', 'Gnome: ' + g.n, 'Garden gnome', g.x + Math.sin(g.ry) * 1.6, g.z + Math.cos(g.ry) * 1.6, g.ry); for (const t of Tok.a) add('Finds', `Token ${t.i + 1}`, hoodAt(t.x, t.z).n, t.x + 1.6, t.z);
    for (const q of cityPins(1)) if (q.k === 'trip') add('Spots', q.name, 'Trip', q.x, q.z);
    const seen = new Map(); for (const r of ROADS) if (r.n && (!seen.has(r.n) || seen.get(r.n).len < r.len)) seen.set(r.n, r); for (const [n, r] of [...seen].sort((a, b) => a[0] < b[0] ? -1 : 1)) { const s = r.len / 2, p = r.pos(s); add('Streets', n, hoodAt(p.x, p.z).n, p.x, p.z, r.ang(s)); }
    return this.pl = A;
  },
  go() {
    const all = this.key === 'search', A = this.places(), C = ['Saved', ...new Set(A.map(p => p.c))], back = Dev.past[Dev.past.length - 1];
    return this.seg([this.b('Save this spot', () => this.pin()), back ? this.b('Go back', () => { if (this.busy()) return; Dev.past.pop(); this.jump(back); }) : '', Dev.home ? this.b('Where I turned it on', () => this.to({ n: 'Where you started', ...Dev.home })) : '']) +
      (all ? '' : `<input id="dq" aria-label="Filter places or enter coordinates" placeholder="Place name or coordinates (39.95, -75.16)" autocomplete="off" value="${esc(this.q)}">`) +
      `<div class="seg cat">${C.map(c => `<button data-c="${esc(c)}" class="${!all && !this.q && c === this.cat ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>` +
      (all ? '' : '<div id="dvl"></div>');
  },
  list(query = this.q, hit) {
    const s = query.trim().toLowerCase(), L = $('dvl'), words = s.split(/\s+/);
    this.F.length = this.F0;
    const m = s.match(/^(-?\d+\.\d+)[ ,]+(-?\d+\.\d+)$/); let A;
    if (m) {
      const [x, z] = geoXZ(+m[1], +m[2]); A = [{ c: '', n: `${m[1]}, ${m[2]}`, s: hoodAt(x, z).n, x, z }];
    } else {
      A = [...this.pins(), ...this.places()].filter(p => {
        if (hit) return hit(`go to ${p.c} ${p.n} ${p.s || ''} ${p.f || ''} ${p.more ? p.more.map(a => a[0]).join(' ') : ''}`.toLowerCase());
        return s ? words.every(w => (p.f || p.n.toLowerCase()).includes(w)) : p.c === this.cat;
      });
      if (s) A.sort((a, b) => (b.f || b.n.toLowerCase()).startsWith(s) - (a.f || a.n.toLowerCase()).startsWith(s));
    }
    const n = A.length, M = 150;
    if (!hit) document.querySelectorAll('#devp .cat button').forEach(b => b.classList.toggle('on', !s && b.dataset.c === this.cat));
    L.innerHTML = A.slice(0, M).map(p => `<div class="r">${this.b(`${esc(p.n)}<em>${esc(p.s || '')}</em>`, () => this.to(p), 0, 'w')}${(p.more || []).map(([l, f]) => this.b(l, f)).join('')}</div>`).join('') + (n > M ? `<p>${n - M} more. Type a few letters to narrow it down.</p>` : n ? '' : !s && this.cat === 'Saved' ? '<p>Nothing saved yet. Stand somewhere and press “Save this spot”.</p>' : '<p>Nothing by that name.</p>');
    return n;
  },
  /* your own spots, kept between visits */
  pins() { return (Dev.data.pins || []).map(p => ({ c: 'Saved', n: p.n, s: p.s, x: p.x, z: p.z, a: p.a, f: (p.n + ' ' + p.s).toLowerCase(), more: [['Delete', () => { Dev.data.pins = Dev.data.pins.filter(q => q !== p); Dev.store(); }]] })); },
  pin() { if (Under()) { UI.toast('Not in here', 'Only spots on the city map can be saved.', 2); return; } const w = Dev.where(), D = Dev.data; (D.pins = D.pins || []).unshift({ n: w.r && w.r.d < 40 ? w.r.n : w.h, s: `${w.h} · ${w.la.toFixed(4)}, ${w.lo.toFixed(4)}`, x: w.x, z: w.z, a: Game.mapPos().a }); this.q = ''; this.cat = 'Saved'; UI.toast(Dev.store() ? 'Spot saved' : 'Out of room', Dev.store() ? 'Find it under Saved.' : 'Delete some reports first.', 2); },
  jump(p) { Dev.go(p.x, p.z, p.a); if (!Dev.fly) this.unstick(); },
  to(p, quiet) { if (this.busy()) return; Dev.mark(); this.jump(p); if (!quiet) UI.toast(p.n, p.s || '', 2); },
  /* never land inside a wall */
  unstick() { const P = Game.P; for (let k = 0; k < 40; k++) { const a = k * 2.4, d = k * .35, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (!solidAt(x, z, .45)) { P.x = x; P.z = z; P.y = groundY(x, z, P.y); return; } } },
  busy() { if (UI.fading || UI.open || Game.mode === 'mini') { UI.toast('One second', 'Finish what’s on the screen first.', 1.6); return true; } return false; },
  inside(H) { if (this.busy()) return; Dev.setFly(0); const q = L2W(H.P, H.door, 3); Dev.go(q.x, q.z, H.P.ry); Home.enter(H, 1); },
  plat(s) { if (this.busy()) return; Dev.setFly(0); Dev.leave(); Game.toPlatform(s); }, hub(h) { if (this.busy()) return; Dev.setFly(0); Dev.leave(); Game.toPlatform(h.st); Game.enterHub(h); },

  /* ---- missions: { k kind, n name, s state text, d done, go, start, fin, reset } ---- */
  missions() {
    const G = Game, S = G.save, A = [], x6 = six(), P = this.places(), find = (n, c) => P.find(p => p.n === n && p.c === c), ms = (k, n, s, d, o) => A.push({ k, n, s, d, ...o }), fin = (id, it) => { Pals.stage(id, 99); if (it) S.items[it] = 1; S.friends = Object.keys(FRIENDS).filter(q => Pals.done(q)).length; UI.hud(); };
    const GIFT = { theo: 'cannon', isaac: 'key', james: 'bat', luca: 'partner', dox: 'bike', jameo: 'boom', leo: 'calm', gabe: 'doc', bryce: 'finder', trey: 'flow', charlie: 'hush' };
    for (const id in FRIENDS) { const F = FRIENDS[id], s = Pals.stage(id), p = find(F.name, 'People'); ms('Friends', F.name, s >= 99 ? 'Done' : s ? 'Step ' + s : 'Not started', s >= 99, { go: () => this.to(p), start: () => { this.stop(); if (s >= 99) { Pals.stage(id, 0); } this.to(p, 1); this.soon(() => Pals.talk(id)); }, fin: () => { this.stop(); Mates.drop(id); if (id === 'jameo') Mates.drop('winston'); if (id === 'dox') { Mates.drop('valerie'); S.items.valerie = 1; } Marks.clear(id); fin(id, GIFT[id]); if (id === 'charlie') QUEST.cjPlace(); }, reset: () => { this.stop(); Mates.drop(id); Marks.clear(id); if (GIFT[id]) delete S.items[GIFT[id]]; if (id === 'bryce') S.bryce = []; if (id === 'trey') S.treyN = 0; Pals.stage(id, 0); if (id === 'charlie') QUEST.cjPlace(); } }); }
    for (const [id, n, who, f, it] of [['meek', 'Dream Run', 'Meek Mill', () => MEEK.talk(), 'pack'], ['uzi', 'Two Rooms', 'Lil Uzi Vert and Kur', () => ROOMS.talk('kur'), 'under']]) { const s = Stars.st(id), p = find(who, 'People'); ms('Headliners', `${n} (${who})`, s >= 9 ? 'Done' : s ? 'Step ' + s : 'Not started', s >= 9, { go: () => this.to(p), start: () => { this.stop(); if (s >= 9) Stars.st(id, 0); this.to(p, 1); this.soon(f); }, fin: () => { this.stop(); Stars.st(id, 9); S.items[it] = 1; }, reset: () => { this.stop(); Stars.st(id, 0); S.ms.snd = id === 'uzi' ? [] : S.ms.snd; delete S.items[it]; } }); }
    for (const l in LBOSS) { const b = LBOSS[l], d = S.bosses.includes(b), rm = () => { S.bosses = S.bosses.filter(q => q !== b); }; ms('Bosses', EN[BOSSKEY[b]].name, `Line ${l === 'P' ? 'PATCO' : l}${d ? ' · beaten' : ''}`, d, { start: () => { rm(); this.ride(l, () => { G.pend = { t: 1.2, boss: b }; }); }, fin: () => { if (!d) S.bosses.push(b); }, reset: rm }); }
    ms('Bosses', 'Baron von Gridlock (the finale)', S.done ? 'Done' : 'The last mission', !!S.done, { start: () => this.ride('L', () => G.startFinal()), fin: () => { S.done = 1; }, reset: () => { S.done = 0; } });
    for (const h of HUBS) { const n = S.stamps[h.id]; ms('Stamps', h.name, n ? 'Stamped ' + '★'.repeat(n) : MGS[h.mini || h.act].title, !!n, { go: () => this.to(find(h.name, 'Games and food')), start: () => this.play(h), fin: () => this.stamp(h), reset: () => { delete S.stamps[h.id]; if (h.perk) S.perks = S.perks.filter(q => q !== h.perk); UI.hud(); } }); }
    for (const V of VENUES) { const n = vStars(V.id); ms('Venues', V.n, `${MGS[V.id].title}${n ? ' ' + '★'.repeat(n) : ''}`, n >= 3, { go: () => this.to(find(V.n, 'Games and food')), start: () => this.venue(V), fin: () => { S.best[V.id] = Math.max(S.best[V.id] || 0, MGS[V.id].star[2]); }, reset: () => { delete S.best[V.id]; } }); }
    for (const k in SHIFTS) { const D = SHIFTS[k], n = Shift.stars(k); ms('Shifts', D.n, n ? '★'.repeat(n) : D.where, n >= 3, { go: () => this.to({ n: D.n, x: D.pos.x, z: D.pos.z, a: D.P.ry }), start: () => { this.stop(); this.to({ n: D.n, x: D.pos.x, z: D.pos.z, a: D.P.ry }, 1); this.soon(() => Shift.start(k)); }, fin: () => { x6.sh[k] = { b: 3, n: 1 }; }, reset: () => { delete x6.sh[k]; } }); }
    for (const R of RACES) if (R.p) { const r = S.races[R.id], m = r ? r.m : 0, p = { n: R.n, x: R.x, z: R.z, a: R.p[0].a }; ms('Races', R.n, ['Not raced', 'Bronze', 'Silver', 'Gold'][m], m === 3, { go: () => this.to(p), start: () => { this.stop(); this.to(p, 1); this.car('comet', 1); this.soon(() => Race.run(R)); }, fin: () => { S.races[R.id] = { m: 3, t: R.gold }; }, reset: () => { delete S.races[R.id]; } }); }
    for (const l of LOTS) if (!l.dead) { const d = S.stash[l.id] !== undefined, p = find(l.n + (l.boss ? '' : ' lot'), 'Finds'); ms('Tow Crew', l.n, d ? 'Shut down' : 'Open for business', d, { go: () => this.to(p), start: () => { delete S.stash[l.id]; this.to(p, 1); this.soon(() => { const q = L2W(l, 0, 6); G.P.x = q.x; G.P.z = q.z; this.unstick(); }); }, fin: () => { S.stash[l.id] = S.stats.time; }, reset: () => { delete S.stash[l.id]; } }); }
    return A;
  },
  ms() {
    const all = this.key === 'search', A = this.missions(), K = ['All', ...new Set(A.map(m => m.k))], L = all ? A : A.filter(m => (this.kind === 'All' || m.k === this.kind) && !(this.todo && m.d)), hit = m => this.hit(m.n + ' ' + m.k), n = A.filter(m => m.d).length; let k = '';
    // Bulk actions depend on local filters. Show that scope before anything can change.
    const local = (label, fn, on) => all ? `<button data-t="ms" title="Open mission filters">${label} ↗</button>` : this.b(label, fn, on);
    return this.seg([local('Finish all of these', () => L.filter(hit).forEach(m => m.d || m.fin())), local('Reset all of these', () => L.filter(hit).forEach(m => m.reset())), local('Only unfinished', () => { this.todo = !this.todo; }, this.todo), Miss.on || Combat.on ? this.b('Stop what’s running', () => this.stop()) : '', this.b('Run a delivery', () => { if (!this.busy()) { this.street(); Jobs.start(); } })]) +
      `<div class="seg cat">${K.map(c => `<button data-c="${esc(c)}" class="${!all && c === this.kind ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>` +
      (all ? '' : `<input id="dmq" aria-label="Filter missions" placeholder="Filter missions" autocomplete="off" value="${esc(this.mq)}"><p>${n} of ${A.length} done</p>`) +
      L.map(m => `${m.k !== k && (all || this.kind === 'All') ? this.h(k = m.k) : ''}<div class="r m ${m.d ? 'got' : ''}" data-n="${esc(m.n + ' ' + m.k)}"><span>${esc(m.n)}<em>${esc(m.s)}</em></span>${this.b('Start', m.start, 0, 'g')}${m.go ? this.b(m.gl || 'Go', m.go) : ''}${m.d ? this.b('Reset', m.reset) : this.b('Finish', m.fin)}</div>`).join('');
  },
  hit(t) { t = t.toLowerCase(); return this.mq.trim().toLowerCase().split(/\s+/).every(w => t.includes(w)); },
  sift() { document.querySelectorAll('#dvb [data-n]').forEach(e => e.style.display = this.hit(e.dataset.n) ? '' : 'none'); document.querySelectorAll('#dvb h4').forEach(e => e.style.display = this.mq.trim() ? 'none' : ''); },
  /* let the place load for a moment before something starts there */
  soon(f) { clearTimeout(this.tm); this.tm = setTimeout(() => { if (Dev.on && !UI.open && !UI.fading && Game.mode !== 'mini') f(); }, 700); },
  stop() { if (Miss.on) Miss.fail('Stopped from dev mode.'); if (Combat.on && !Final.on) Combat.end(true); Pack.off(); lendBack(); },
  street() { const G = Game; Dev.setFly(0); if (G.mode !== 'street') { const p = G.mapPos(); Dev.go(p.x, p.z, p.a); } },
  play(h) { if (this.busy()) return; this.stop(); Dev.setFly(0); const p = this.places().find(q => q.n === h.name && q.c === 'Games and food'); if (h.pos) { this.to(p, 1); this.soon(() => { this.stop(); Game.play(h); }); } else { this.hub(h); const go = n => setTimeout(() => { if (Game.mode === 'hub' && !UI.fading) Game.play(h); else if (n) go(n - 1); }, 400); go(12); } },
  venue(V) { if (this.busy()) return; this.stop(); Dev.setFly(0); this.to(this.places().find(q => q.n === V.n && q.c === 'Games and food'), 1); this.soon(() => { this.stop(); Six.card(V); }); },
  stamp(h) { const S = Game.save; S.stamps[h.id] = 3; if (h.perk && !S.perks.includes(h.perk)) S.perks.push(h.perk); UI.hud(); },
  /* straight onto a moving train of a line, then f */
  ride(l, f) {
    if (this.busy()) return; this.stop(); Dev.setFly(0); const G = Game, L = LN[l], a = L.st.filter(s => !s.closed), st = a[Math.floor(a.length / 2)], d = 1; if (st.curb) Dev.go(st.sp[0].x, st.sp[0].z); else { Dev.leave(); G.toPlatform(st); } G.svc.forEach(s => s.T && G.kill(s.T)); G.svc = []; const T = makeTrain(L, d, true); T.s = st.s; T.v = 0; T.side = st.curb ? 1 : -1; fillRiders(T, 6); setDoors(T, 1); ledText(T.car.parts, 'TO ' + L.ends[1].toUpperCase()); placeTrain(T); T.dir = d; if (st.curb) Hail.a.push(Hail.entry(st, d, { l: L, s: T.s, T, ph: 'dock', t: 4 })); G.board(T); T.dw = .4;
    let n = 0; const w = () => { if (!Dev.on || G.mode !== 'train' || G.T !== T || ++n > 80) return; if (T.state === 'run' && !UI.open && !UI.fading) f(); else setTimeout(w, 250); }; setTimeout(w, 500);
  },

  /* ---- you ---- */
  you() {
    const G = Game, S = G.save, I = this.inf, t = (k, l, f) => this.b(l, () => { I[k] = !I[k]; if (f) f(I[k]); }, I[k]);
    return this.h('Always on') + this.seg([t('cash', 'Infinite money', v => { if (v) this.old = S.cash; else if (this.old !== undefined) S.cash = this.old; this.tick(); UI.hud(); }), this.b('No damage', () => { Dev.god = !Dev.god; }, Dev.god), t('ammo', 'Infinite ammo', v => { if (v) for (const k in GUN) S.items[k] = 1; this.tick(); UI.weapons(); }), t('ice', 'Infinite water ice'), t('boo', 'BOO always full'), t('fast', 'Fast feet'), t('hit', 'Hit harder'), this.b(Dev.fly ? 'Stop flying' : 'Fly', () => { if (!this.busy()) Dev.setFly(!Dev.fly); }, Dev.fly)])
      + this.h('Police heat', Heat.n ? '●'.repeat(Heat.n) : 'none') + this.seg([this.b('Drop police heat', () => Heat.wipe(), 0, 'g'), this.b('One more', () => { this.street(); Heat.add(1, 'Dev mode said so'); }), this.b('All five', () => { this.street(); Heat.add(5, 'Dev mode said so'); })])
      + this.h('Money', $n(Math.floor(S.cash))) + this.seg([100, 1000, 50000, 1000000].map(n => this.b('+' + $n(n), () => { S.cash += n; UI.hud(); })).concat(this.b('Go broke', () => { I.cash = 0; S.cash = 0; UI.hud(); })))
      + this.h('Gear') + this.seg([this.b('All weapons', () => { for (const k in GUN) { S.items[k] = 1; S.ammo[k] = 200; } UI.weapons(); }), this.b('All gear', () => { for (const k in ITEMS) if (k !== 'ammo') S.items[k] = 1; UI.weapons(); }), this.b('All friend gifts', () => { for (const k of ['cannon', 'key', 'bat', 'partner', 'bike', 'boom', 'calm', 'doc', 'finder', 'flow', 'hush', 'pack', 'under']) S.items[k] = 1; UI.weapons(); }), this.b('Full Health', () => { S.hp = G.maxHp(); S.ice = G.maxIce(); UI.hud(); })])
      + this.h('Progress', `${G.count()} of ${HUBS.length} stamps`) + this.seg([this.b('All stamps', () => HUBS.forEach(h => this.stamp(h))), this.b('All photos', () => { SIGHTS.forEach(s => { S.photos[s.id] = S.photos[s.id] || 1; }); UI.hud(); }), this.b('All gnomes', () => { six().gn = Gnomes.a.map(g => g.id); }), this.b('All tokens', () => { S.tok = Tok.a.map(q => q.i); }), this.b('All plaques', () => { six().pl = Tour6.list().map(q => q.sight); }), this.b('Finish the story', () => { const q = s8(); S.done = true; q.shell = 1; q.end = q.end || 1; q.act = 4; q.lt = Object.keys(LTS); UI.toast('Story finished', 'SEPTA+ is open: press M, then SEPTA+.', 3); }, S.done && s8().end), this.b('Open SEPTA+', () => { S.done = 1; Plus.open(); })])
      + this.h('Homes', `${S.homes.length} yours`) + this.seg([this.b('Own every home', () => { S.homes = Object.keys(HOMES); }), this.b('Own none', () => { S.homes = []; })]) + Object.keys(HOMES).map(id => { const H = HOMES[id], o = Home.own(id); return `<div class="r m ${o ? 'got' : ''}"><span>${esc(H.n)}<em>${esc(H.hood)}</em></span>${this.b(o ? 'Yours' : 'Get it', () => { S.homes = o ? S.homes.filter(q => q !== id) : [...S.homes, id]; }, o)}${this.b('Inside', () => this.inside(H))}</div>`; }).join('');
  },

  /* ---- vehicles ---- */
  car(k, quiet) { if (!quiet && this.busy()) return; this.street(); const G = Game, P = G.P, M = MOTORS[k], q = roadAt(P.x, P.z, 40); let x = P.x, z = P.z, h = P.yaw; if (q) { const sd = q.sd > 0 ? 1 : -1, p = q.r.pos(q.s, sd * laneOf(q.r)); x = p.x; z = p.z; h = q.r.ang(q.s) + (sd > 0 ? Math.PI : 0); } if (G.veh) { G.veh.gone = 1; Drive.off(1); } Drive.on('car', x, z, h, { mot: k, col: M.cols[0], hush: quiet }); },
  bus(l) { if (this.busy()) return; this.street(); const G = Game, P = G.P, q = roadAt(P.x, P.z, 40); let x = P.x, z = P.z, h = P.yaw; if (q) { const sd = q.sd > 0 ? 1 : -1, p = q.r.pos(q.s, sd * laneOf(q.r)); x = p.x; z = p.z; h = q.r.ang(q.s) + (sd > 0 ? Math.PI : 0); } Drive.on('bus', x, z, h, { line: LN[l] }); },
  cars() {
    const S = Game.save, B = LIST.filter(id => LN[id] && LN[id].kind === 'bus'), T = LIST.filter(id => LN[id] && LN[id].kind !== 'bus' && LN[id].st.some(s => !s.closed));
    return this.h('Drive it now') + Object.keys(MOTORS).map(k => { const M = MOTORS[k]; return `<div class="r m"><span>${esc(M.n)}<em>${$n(M.price)}</em></span>${this.b('Drive', () => this.car(k), Game.veh && Game.veh.mot === k, 'g')}${this.b('Keep one', () => { const n = S.garage.length; if (n >= Motor.slots()) UI.toast('Garage full', 'Get more homes for more space.', 2.4); else { Motor.give(k, M.cols[0]); UI.toast(M.n, `In your garage. Press G twice on a street.`, 2.4); } })}</div>`; }).join('')
      + this.h('Bicycle') + this.seg([this.b('Ride a bike', () => { if (this.busy()) return; this.street(); const P = Game.P; Drive.on('bike', P.x, P.z, P.yaw); })]) + this.h('Drive a bus') + this.seg(B.map(id => this.b(id, () => this.bus(id)))) + this.h('Board a train or trolley') + this.seg(T.map(id => this.b(id === 'P' ? 'PATCO' : id, () => this.trip(id))));
  },
  trip(id) { this.ride(id, () => { }); },

  /* ---- the world ---- */
  sky() {
    const G = Game, set = (d, l) => this.b(l, () => { W.day = d; if (Dev.lock !== null) Dev.lock = d; });
    return this.h('Time of day') + `<label><input type="range" id="dd" min="0" max="1" step=".005" value="${W.day}"><b id="dn">${this.clock()}</b></label>` + this.seg([set(.27, 'Dawn'), set(.5, 'Noon'), set(.7, 'Golden hour'), set(.8, 'Dusk'), set(.98, 'Midnight'), this.b('Hold the clock', () => { Dev.lock = Dev.lock === null ? W.day : null; }, Dev.lock !== null)])
      + this.h('Weather') + this.seg(['clear', 'rain', 'snow'].map(w => this.b(w[0].toUpperCase() + w.slice(1), () => { W.weather = w; G.weT = 1e6; }, W.weather === w))) + this.h('City') + this.seg([this.b('Traffic', () => { Dev.traffic = !Dev.traffic; }, Dev.traffic), this.b('Road outlines', () => { Dev.road = !Dev.road; Dev.overlay(Dev.road); }, Dev.road), this.b('Third person', () => { G.save.chase = !G.save.chase; }, G.save.chase)])
      + this.h('Game speed') + this.seg([[.02, 'Nearly frozen'], [.25, 'Slow'], [.5, 'Half'], [1, 'Normal'], [2, 'Double']].map(([r, l]) => this.b(l, () => { Dev.rate = r; }, Dev.rate === r))) + this.h('Screen') + this.seg([this.b('Hide dev mode (U)', () => Dev.hide(1)), this.b('Hide everything, for pictures', () => Dev.hide(1, 1)), this.b('Position details (I)', () => { Dev.data.full = !Dev.data.full; Dev.store(); Dev.draw(1); }, Dev.data.full)])
      + this.h('Street life') + this.seg([this.b('Start an ambush', () => { if (this.busy()) return; this.street(); G.streetFight(['cone', 'boot', 'pigeon', 'ticket'], { max: 4 }); }), this.b('Report this spot', () => Dev.report())]);
  },

  /* ---- upkeep ---- */
  tick() { const G = Game, S = G.save, I = this.inf; if (I.cash && S.cash < 9999999) S.cash = 9999999; if (I.ammo) for (const k in GUN) if (S.items[k]) { S.ammo[k] = Math.max(S.ammo[k] || 0, 500); S.mag[k] = GUN[k].mag; } if (I.ice) S.ice = G.maxIce(); if (I.boo && G.boo < 100) { G.boo = 100; UI.booBar(); } if (I.fast) G.buff.speed = Math.max(G.buff.speed, 5); if (I.hit) G.buff.power = Math.max(G.buff.power, 5); },
  step() { const m = Game.mode, v = this.on && m !== 'mini' && m !== 'end'; Inp.free = v ? 1 : 0; const e = $('devp'); if (e) { const d = v ? 'flex' : 'none'; if (e.style.display !== d) e.style.display = d; } this.tick(); },
  off() { this.close(); for (const k in this.inf) this.inf[k] = 0; this.old = undefined; Heat.wipe(); this.stop(); }
};
Dev.menu = () => DevUI.toggle();
Dev.places = () => DevUI.places().map(p => [p.n, p.x, p.z, p.s]);
