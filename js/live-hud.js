/* live-hud.js: the full game's screens in the interface of js/hud.js (docs/hud.md). Loads last.
   The game keeps its own functions (UI.pause, UI.passport, UI.hud, MapV); what they draw is moved into the new
   interface's places here and dressed by css/live-hud.css. New buttons in .pause-actions or the last .row of the pause
   page end up in the list on the left by themselves. */
const LiveHud = Live.want ? (() => {
  const P = Game.P, told = {}; let where, look, late = 0, off = 0, row = '', street, hood;
  const text = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  /* the street you are on, or the station */
  function place() {
    const s = Under(); if (s || SceneSpace.at(P.x, P.z)) return { street: s?.cur?.n || s?.n || '', hood: '' };
    if (LiveRail.here?.one) return { street: LiveRail.here.one.name, hood: 'Station' }; if (Game.mode === 'train') return { street: Game.T?.next?.name ? 'To ' + Game.T.next.name : '', hood: Game.line?.name || '' };
    const p = Game.mapPos(), q = roadAt(p.x, p.z, 45); return { street: q && !/^(unnamed|\s*$)/i.test(q.r.n || '') ? q.r.n : '', hood: hoodAt(p.x, p.z)?.n || '' };
  }
  function init() {
    where = $('where'); look = $('look'); if (!where) return; street = where.querySelector('b'); hood = where.querySelector('span');
    where.prepend($('cash')); const have = document.createElement('div'); have.className = 'have'; have.append(...document.querySelectorAll('#vitals .row2 .kv')); where.append(have, $('buffs'));
    document.body.append(where); look.querySelector('button').onclick = () => UI.pause(); $('hud').append($('goal'));
    const pause = UI.pause; UI.pause = function (...a) { const r = pause.apply(this, a); try { menu(); } catch (e) { console.error(e); } return r; }; // here, after the last file that adds to it (LiveSkills)
  }
  function tick() {
    const now = performance.now(); if (now < late || !where) return; late = now + 200; const on = Game.playing() || UI.open;
    where.style.display = on ? '' : 'none'; if (!on) { look.classList.remove('on'); return; }
    const q = place(); text(street, q.street || q.hood); text(hood, q.street ? q.hood : '');
    const hp = $('hp'); hp.classList.toggle('full', hp.getAttribute('aria-valuenow') === hp.getAttribute('aria-valuemax')); document.body.classList.toggle('wanted', Heat.n > 0); document.body.classList.toggle('platform', !!LiveRail.here?.one && Game.mode !== 'train');
    // the keys: nine seconds, the first three times each set comes up
    const k = $('keyrow'), t = k.textContent; if (t !== row) { row = t; k.classList.remove('on'); off = 0; if (t && Hud.set.hints && (told[t] = (told[t] || 0) + 1) < 4) { k.classList.add('on'); off = now + 9000; } } if (off && now > off) { off = 0; k.classList.remove('on'); }
    look.classList.toggle('on', !Inp.touch && !Inp.locked && !Inp.free && !UI.open && !UI.fading && Game.playing()); text(look.firstChild, Inp.noLock ? 'Drag to look around' : 'Click to look around');
  }
  /* ---- Esc ---- */
  const NAME = { 'p-go': ['Resume', 'Esc'], 'p-phone': ['Phone', 'Y'], 'p-skills': ['Skills', 'I'] };
  function menu() {
    const m = $('pause-menu'); if (!m || m.querySelector('.side')) return;
    const side = document.createElement('div'), list = document.createElement('div'), main = document.createElement('div'), q = place(); side.className = 'side'; main.className = 'main';
    side.innerHTML = `<h2>${esc(q.street || q.hood || 'Philadelphia')}</h2><p>${esc([q.street && q.hood, DevUI.clock?.()].filter(Boolean).join(', '))}</p>`; side.append(list);
    const rows = [...m.querySelectorAll('.pause-actions button')], last = [...m.querySelectorAll(':scope>.row button')], bar = m.querySelector('.pause-bar'), tabs = [...bar.querySelectorAll('nav button')];
    main.append(...m.childNodes); m.append(side, main);
    const label = (b, n, k, less) => { const c = /·\s*(\d+)/.exec(b.textContent)?.[1]; b.className = less ? 'less' : ''; b.innerHTML = `<span>${esc(n)}</span>${c ? `<u>${c}</u>` : ''}${k ? `<kbd>${k}</kbd>` : ''}`; list.append(b); return b; };
    const make = (n, k, f, less) => { const b = document.createElement('button'); label(b, n, k, less); b.onclick = f; return b; }, page = t => () => { UI.card(null, false, true); UI.passport(t); }, line = () => list.append(document.createElement('hr'));
    label($('p-go'), ...NAME['p-go']); label($('p-map'), 'City map', 'M'); if ($('p-skills')) label($('p-skills'), ...NAME['p-skills']);
    make('Stamps', '', page('stamps')); make('Friends and quests', '', page('friends')); make('Gear', '', page('perks')); label($('p-phone'), ...NAME['p-phone']);
    line(); make('Multiplayer', '', () => tabs.find(t => t.dataset.panel === 'friends').click(), 1);
    for (const b of rows) if (b.id !== 'p-skills') label(b, (b.querySelector('b') || b).textContent.replace(/\s*·.*|Choose event.*/g, '').trim(), '', 1);
    for (const b of last) if (!['p-map', 'p-new'].includes(b.id) && b.isConnected) label(b, b.textContent.trim(), '', 1); label($('p-new'), 'Start over', '', 1); $('p-new').addEventListener('click', e => { if ($('p-new').dataset.s && !$('p-new').done9) { $('p-new').done9 = 1; e.stopImmediatePropagation(); } }, true);
    // the search stays open: it is one line above the settings
    const bar2 = $('p-query'); bar2.hidden = false; const inp = $('setting-search'), find = inp.oninput; bar.querySelector('nav').onclick = () => { bar2.hidden = false; }; inp.onkeydown = e => { if (e.key === 'Escape' && inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ''; find(); } };
    if (Hud.sets) keep = Hud.sets; if (keep) m.querySelector('.opts')?.before(keep);
    $('p-go').focus({ preventScroll: true });
  }
  let keep = null;
  /* ---- the map: search, areas and the city's own layers beside the game's pins ---- */
  function finds(q) {
    const words = q.toLowerCase().split(/\s+/), hit = [], seen = new Set(); q = q.toLowerCase();
    const add = (n, kind, x, z, rank, pick) => { const s = String(n || '').toLowerCase(); if (!s || !words.every(w => s.includes(w)) || seen.has(kind + s)) return; seen.add(kind + s); hit.push([(s === q ? 0 : s.startsWith(q) ? 10 : words.every(w => (' ' + s).includes(' ' + w)) ? 20 : 30) + rank + s.length / 100, n, kind, x, z, pick]); };
    for (const h of HUBS) if (h.pos) add(h.name, h.kind === 'food' ? 'Food' : 'Game', h.pos.x, h.pos.z, 0, { t: 'hub', o: h, x: h.pos.x, z: h.pos.z });
    for (const o of OneStation.all) add(o.name, 'Station', o.main.x, o.main.z, 1, { t: 'stop', o: o.main, x: o.main.x, z: o.main.z });
    for (const s of SIGHTS) if (s.p) add(s.name, 'Landmark', s.p.x, s.p.z, 1); for (const s of STORES) if (s.pos) add(s.name, 'Shop', s.pos.x, s.pos.z, 1.5); for (const p of cityPins()) if (p.name && !/^\?/.test(p.name)) add(p.name, 'Place', p.x, p.z, 1.5);
    for (const [n, x, z] of CityMap.areas || []) add(n, 'Area', x, z, 1); for (const [, n, , , , kind, p] of Geography.graph?.street || []) if (p?.length) { const a = p[p.length >> 1]; add(n.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()), 'Street', a[0], a[1], 3); }
    return hit.sort((a, b) => a[0] - b[0]).slice(0, 30);
  }
  function show([, n, , x, z, pick]) { MapV.x = x; MapV.z = z; MapV.k = Math.max(MapV.k, 1.1 * MapV.d); if (pick) MapV.pick = pick; else { MapV.pick = { t: 'pin', x, z, n }; Game.save.wp = { x, z, n }; Game.reguide(); } Snd.play('ui'); MapV.keep(); MapV.info(); }
  const info = MapV.info; MapV.info = function () {
    info.call(this); if (!Live.on) return; const el = $('mapinfo'), box = document.createElement('div'); if (!el) return;
    box.innerHTML = '<input id="mapfind" type="search" aria-label="Search the city" placeholder="Street, station or place" autocomplete="off" spellcheck="false" style="width:100%">'; const list = document.createElement('div'); list.className = 'hits'; box.append(list); el.prepend(box);
    const f = box.firstChild, button = (n, k, go) => { const b = document.createElement('button'); b.innerHTML = `<span>${esc(n)}</span>${k ? `<em>${esc(k)}</em>` : ''}`; b.onclick = go; return b; };
    f.oninput = () => { const v = f.value.trim(), a = v.length > 1 ? finds(v) : []; list.replaceChildren(...a.map(h => button(h[1], h[2], () => show(h)))); if (v.length > 1 && !a.length) list.textContent = 'Nothing by that name.'; }; f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') list.querySelector('button')?.click(); if (e.key === 'Escape') f.blur(); };
    if (!this.pick) { const h = document.createElement('h4'), a = document.createElement('div'); h.textContent = 'Areas'; a.className = 'hits two'; a.append(...(CityMap.areas || []).map(([n, x, z]) => button(n, '', () => { this.x = x; this.z = z; this.k = Math.max(this.min, .45 * this.d); this.keep(); Snd.play('ui'); }))); box.after(h, a); }
  };
  const open = MapV.open; MapV.open = function () {
    open.call(this); const box = $('mapf'); if (!box || !Live.on) return; const add = () => { if (box.querySelector('.lay')) return; for (const l of CityMap.layers) { const b = document.createElement('button'); b.className = 'lay' + (l.hidden ? ' off' : ''); b.innerHTML = `<i style="background:${l.toggle.style.getPropertyValue('--tint')}"></i>${esc(l.toggle.textContent)}`; b.onclick = () => { l.toggle.click(); Snd.play('ui'); box.querySelectorAll('.lay').forEach((q, i) => q.classList.toggle('off', CityMap.layers[i].hidden)); this.ask(); }; box.append(b); } };
    add(); new MutationObserver(add).observe(box, { childList: true });
  };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); tick(); };
  const begin = Game.begin; Game.begin = function (...a) { begin.apply(this, a); if (!where) init(); };
  return { place, menu, finds, tick };
})() : null;
