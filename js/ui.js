/* ui.js — input + DOM interface */
'use strict';
const Inp = {
  k: new Set(), t: new Set(), dx: 0, dy: 0, down: false, hit: false, rhit: false, locked: false, noLock: false, free: 0, drag: 0, touch: false, stick: { x: 0, y: 0 }, mini: null, wheel: 0,
  init(cv) {
    const M = this.mini = { x: 640, y: 360, down: false, hit: false, rhit: false, moved: false, dx: 0, dy: 0, key: k => this.k.has(k), tap: k => this.t.has(k) }; this.cv = cv;
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' && e.target.type !== 'range' || e.target.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (Game.mode === 'title' && (k === ' ' || k === 'tab')) return;
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k) && !UI.open) e.preventDefault();
      if (e.metaKey || (e.ctrlKey && k !== 'control')) return;
      if (!e.repeat) { this.t.add(k); this.k.add(k); Game.onKey(k); }
    });
    addEventListener('keyup', e => { this.k.delete(e.key.toLowerCase()); });
    let L = null, R = null;
    const st = $('stick'), kn = $('knob');
    const releaseStick = () => {
      L = null; this.stick.x = this.stick.y = 0;
      st.style.display = 'none'; kn.style.transform = '';
    };
    const away = () => {
      this.k.clear(); this.flush(); this.drag = 0;
      this.down = M.down = this.rdown = false;
      releaseStick(); R = null;
      if (Game.mode === 'mini' && Mini.cur && !UI.open) Mini.quit();
    };
    addEventListener('blur', away);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { away(); if (Game.playing() && !UI.fading) UI.pause(); } });
    // a button you clicked must not catch the space bar afterwards
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.closest('#card,#pass,#talk')) b.blur(); });
    const v = e => { const w = innerWidth, h = innerHeight, k = Math.min(w / VW, h / VH); M.x = (e.clientX - (w - VW * k) / 2) / k; M.y = (e.clientY - (h - VH * k) / 2) / k; };
    addEventListener('mousemove', e => { if (this.touch) return; if (!this.locked) v(e); M.moved = true; if (this.locked || this.noLock && !this.free || this.drag) { const c = a => clamp(a, -160, 160); this.dx += c(e.movementX || 0); this.dy += c(e.movementY || 0); } this.cx = e.clientX / innerWidth; });
    addEventListener('mousedown', e => { if (e.target.closest('button,#card,#menu,#pass,#talk,#devp')) return; Snd.init(); if (this.free) { this.drag = 1; return; } if (e.button === 2) { M.rhit = this.rhit = true; this.rdown = true; return; } v(e); this.down = M.down = true; if (this.wants() && !this.locked && !this.touch) { this.lock(); if (!this.noLock) return; } this.hit = M.hit = true; });
    addEventListener('mouseup', e => { this.drag = 0; if (e.button === 2) { this.rdown = false; return; } this.down = M.down = false; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (e.target.closest && e.target.closest('#devp')) return; this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === cv; if (this.locked) { this.fails = 0; this.noLock = false; if (!this.wants()) { this.unlock(); return; } } if (was && !this.locked && !this.exp && !UI.open) { if (Game.playing()) UI.pause(); else if (Game.mode === 'mini') Mini.quit(); } this.exp = false; }); document.addEventListener('pointerlockerror', () => this.failed());
    // touch
    if (matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && /Android|iPhone|iPad|Mobile/.test(navigator.userAgent)) { this.touch = true; document.body.classList.add('touch'); }
    addEventListener('touchstart', e => { this.touch = true; document.body.classList.add('touch'); Snd.init(); for (const t of e.changedTouches) { if (t.target.closest('button,#card,#menu,#pass,#talk,#devp')) continue; if (Game.mode === 'mini' && Mini.cur?.pulse) continue; if (Game.mode === 'mini' && Mini.cur && Mini.cur.touch) { v(t); Mini.cur.touch(Mini.S, t.identifier, M.x, M.y, 1); continue; } if (Game.mode === 'mini' && !Mini.D.lock) { v(t); M.down = M.hit = this.down = true; continue; } if (t.clientX < innerWidth * .4) { L = { id: t.identifier, x: t.clientX, y: t.clientY }; st.style.cssText = `display:block;left:${t.clientX}px;top:${t.clientY}px`; } else { R = { id: t.identifier, x: t.clientX, y: t.clientY, m: 0 }; } } }, { passive: true });
    addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (Game.mode === 'mini' && !Mini.D.lock) { v(t); M.moved = true; continue; } if (L && t.identifier === L.id) { const x = t.clientX - L.x, y = t.clientY - L.y, d = Math.hypot(x, y), k = Math.min(1, 50 / (d || 1)); this.stick = { x: x * k / 50, y: y * k / 50 }; kn.style.transform = `translate(${x * k}px,${y * k}px)`; } if (R && t.identifier === R.id) { this.dx += (t.clientX - R.x) * 2.4; this.dy += (t.clientY - R.y) * 2; R.m += Math.abs(t.clientX - R.x) + Math.abs(t.clientY - R.y); R.x = t.clientX; R.y = t.clientY; } } }, { passive: true });
    const end = e => {
      for (const t of e.changedTouches) {
        if (Game.mode === 'mini' && Mini.cur && !Mini.cur.pulse && Mini.cur.touch) Mini.cur.touch(Mini.S, t.identifier, 0, 0, 0);
        if (Game.mode === 'mini' && !Mini.D.lock) M.down = this.down = false;
        if (L && t.identifier === L.id) releaseStick();
        if (R && t.identifier === R.id) {
          if (e.type === 'touchend' && R.m < 12) this.hit = M.hit = true;
          R = null;
        }
      }
    };
    addEventListener('touchend', end); addEventListener('touchcancel', end);
    for (const [id, k] of [['b-e', 'e'], ['b-q', 'q'], ['b-c', 'c'], ['b-m', 'm'], ['b-j', ' '], ['b-x', 'x'], ['b-b', 'b']]) {
      const b = $(id);
      b.addEventListener('touchstart', e => { this.t.add(k); this.k.add(k); Game.onKey(k); e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('touchend', () => this.k.delete(k));
      b.addEventListener('touchcancel', () => { this.k.delete(k); this.t.delete(k); });
    }
    const go = $('b-f');
    go.addEventListener('touchstart', e => { if (Game.mode === 'train') this.k.add('f'); else Game.onKey('g'); e.preventDefault(); e.stopPropagation(); });
    for (const n of ['touchend', 'touchcancel']) go.addEventListener(n, () => this.k.delete('f'));
    $('b-w').addEventListener('touchstart', e => { Loadout.open(); e.preventDefault(); e.stopPropagation(); });
    const attack = $('b-a');
    attack.addEventListener('touchstart', e => { this.hit = M.hit = true; this.down = true; e.preventDefault(); e.stopPropagation(); });
    attack.addEventListener('touchend', () => { this.down = false; });
    attack.addEventListener('touchcancel', () => { this.down = this.hit = M.hit = false; });
  },
  /* the one rule for the pointer: captured while you walk, drive or play a look-around game; free everywhere else */
  wants() { return !UI.open && !this.free && (Game.playing() || Game.mode === 'mini' && Mini.wantsLock()); },
  /* browsers refuse for a moment after Esc, so one refusal means nothing: the next click tries again. Only give up after several */
  failed() { const t = performance.now(); if (t - (this.lf || 0) < 300) return; this.lf = t; if (++this.fails > 3) this.noLock = true; }, fails: 0,
  lock() { if (this.touch || this.locked || !this.wants()) return; this.exp = false; try { const p = this.cv.requestPointerLock(); if (p && p.catch) p.catch(() => this.failed()); } catch (e) { this.failed(); } },
  unlock() { this.exp = true; if (this.locked) document.exitPointerLock(); else this.exp = false; },
  flush() { this.t.clear(); this.hit = this.rhit = this.mini.hit = this.mini.rhit = this.mini.moved = false; this.dx = this.dy = this.wheel = 0; this.mini.dx = this.mini.dy = 0; }, sync() { this.mini.dx = this.dx; this.mini.dy = this.dy; if (this.locked && !this.wants() && !UI.fading) this.unlock(); }
};
const UI = {
  open: null,
  show(id, v) { $(id).style.display = v ? '' : 'none'; },
  card(html, wide, switching = false) {
    const c = $('card');
    this.open = html ? 'card' : null;
    if (html) Game.unlock();
    c.innerHTML = html ? `<div class="sheet ${wide ? 'wide' : ''}">${html}</div>` : '';
    c.style.display = html ? 'flex' : 'none';
    document.body.classList.toggle('modal', !!html);
    if (!html) { if (!switching && Game.playing()) Inp.lock(); return; }
    // Delegate to each menu's cancel path. Mandatory decisions and results must run their own callbacks.
    const back = c.querySelector('#mx,#nx,#dx,#sb-x,#bx,#ph-x,#dc,#rb,#guestBack,#mno,#qk');
    if (back) {
      const close = document.createElement('button');
      close.className = 'menu-close'; close.textContent = 'Close';
      close.setAttribute('aria-label', 'Close and return to game');
      close.onclick = () => back.click();
      c.firstElementChild.prepend(close);
    }
  },
  fare(c) { const d = document.createElement('div'); d.className = 'fare'; d.textContent = '+$' + (c / 100).toFixed(2); $('fares').append(d); while ($('fares').children.length > 6) $('fares').firstChild.remove(); setTimeout(() => d.remove(), 1000); },
  toast(a, b = '', t = 3) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `<b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}`; $('toasts').append(d); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => d.classList.add('out'), t * 1000); setTimeout(() => d.remove(), t * 1000 + 400); },
  say(who, txt) { const s = $('say'); if (!txt) { s.style.display = 'none'; this.sayT = 0; return; } s.innerHTML = `<b>${esc(who)}</b>${esc(txt)}`; s.style.display = 'block'; this.sayT = Math.max(3.4, txt.length * .065); },
  /* o is how solid it is: it thins out as you walk off, and the words stay up while the last of it fades (the css transition does the rest) */
  prompt(t, o = 1) { const p = $('prompt'), v = t ? clamp(o).toFixed(2) : '0'; if (t !== this._p) { this._p = t; if (t) { p.style.display = 'block'; p.innerHTML = `<kbd>${Inp.touch ? 'USE' : 'E'}</kbd> ${esc(t)}`; } } if (v !== this._o) { this._o = v; p.style.opacity = v; } },
  fade(cb, txt = '', hold = .25) { const f = $('fade'); this.fading = true; f.innerHTML = txt ? `<div>${txt}</div>` : ''; f.classList.add('on'); setTimeout(() => { try { cb(); } finally { setTimeout(() => { f.classList.remove('on'); this.fading = false; }, hold * 1000); } }, 380); },
  boss(n, s) { const b = $('boss'); b.style.display = n ? 'block' : 'none'; if (n) b.innerHTML = `<b>${esc(n)}</b><span>${esc(s)}</span><div><i></i></div>`; }, bossHp(v) { const i = $('boss').querySelector('i'); if (i) i.style.width = clamp(v) * 100 + '%'; },

  hudText(el, value) { if (el.textContent !== String(value)) el.textContent = value; },
  health(hp, max) {
    const ring = $('hp'), value = Math.max(0, Math.ceil(hp));
    const pips = Math.ceil(clamp(hp / max) * 20);
    if (ring.style.getPropertyValue('--pips') !== String(pips)) ring.style.setProperty('--pips', pips);
    ring.classList.toggle('low', hp < max * .3);
    if (ring.getAttribute('aria-valuemax') !== String(max)) ring.setAttribute('aria-valuemax', max);
    if (ring.getAttribute('aria-valuenow') !== String(value)) ring.setAttribute('aria-valuenow', value);
    this.hudText($('hpn'), value);
  },
  hud() {
    const S = Game.save, b = Game.buff;
    this.health(S.hp, Game.maxHp());
    this.hudText($('cash'), '$' + (Number.isInteger(S.cash)?S.cash:S.cash.toFixed(2)));
    this.hudText($('stamps'), `${PassportProgress.count(Game.save)}`);
    this.hudText($('icen'), S.ice);
    this.hudText($('ph'), `${Object.keys(S.photos).length}/${SIGHTS.length}`);
    this.hudText($('buffs'), [b.speed > 0 && `Fast feet ${Math.ceil(b.speed)}s`, b.power > 0 && `Well fed: +50% damage ${Math.ceil(b.power)}s`].filter(Boolean).join(' · '));
  },
  weapons() { Loadout.hud(); },
  booBar() { const b = $('boo'); b.firstElementChild.style.width = Game.boo + '%'; b.classList.toggle('full', Game.boo >= 100); }, style(n) { const r = [[4, 'Ayy'], [9, 'Real nice'], [16, 'JAWN-TASTIC'], [26, 'BIRDS LEVEL'], [40, 'LEGENDARY']].filter(q => n >= q[0]).pop(), e = $('style'); if (!r) { e.textContent = ''; this._st = 0; return; } if (this._st !== r[1]) { this._st = r[1]; e.textContent = r[1]; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); } },
  hood(n) { const h = $('hood'); h.textContent = n; h.classList.remove('go'); void h.offsetWidth; h.classList.add('go'); },
  goal(t) { if (t !== this._g) { this._g = t; $('goal').innerHTML = t; } },
  streetStrip(el, v) {
    if (v?.T || (!v && !Hail.a.length)) {
      if (el.style.display !== 'none') el.style.display = 'none';
      return;
    }
    if (el.style.display) el.style.display = '';
    if (v) {
      const r = v.rd, key = r ? 'car' : 'bike';
      if (this._s !== key) {
        this._s = key;
        el.innerHTML = '<b class="spd"><span class="speed"><span></span><small> mph</small></span>' +
          (r ? '<span class="tach"><small class="gear"></small> <small class="traction"></small><small class="rpm"></small></span>' +
            '<span class="boost"><small></small><i class="nos" role="meter" aria-label="Nitrous" aria-valuemin="0" aria-valuemax="100"><i></i></i></span>' : '') + '</b>';
      }
      this.hudText(el.querySelector('.speed span'), Math.round((r ? Math.hypot(r.vx, r.vz) : Math.abs(v.v)) * 2.9));
      if (r) {
        this.hudText(el.querySelector('.gear'), 'Gear ' + (r.gear < 0 ? 'R' : r.gear));
        this.hudText(el.querySelector('.rpm'), Math.round(r.rpm / 100) * 100 + ' RPM');
        this.hudText(el.querySelector('.traction'), !r.grounded ? 'AIR' : r.wspin > .35 || r.slip > .28 ? 'SLIP' : '');
        const bar = el.querySelector('.nos'), level = Math.round((v.nos ?? 1) * 100);
        this.hudText(el.querySelector('.boost small'), v.nosOut ? 'Charging' : v.boosting ? 'Boost' : 'NOS');
        if (bar.getAttribute('aria-valuenow') !== String(level)) {
          bar.setAttribute('aria-valuenow', level);
          bar.firstElementChild.style.width = level + '%';
        }
      }
      return;
    }
    // A bus resets its clock to 11 seconds when it docks. Sort by phase first
    // so vehicles leaving the stop can't push a boardable route out of view.
    const phase = { dock: 0, in: 1, wait: 2, close: 3, out: 4 };
    // The ride the route guide wants comes first until it pulls away.
    const due = h => h.ph === 'wait' ? h.eta ?? h.t : h.t, led = h => phase[h.ph] < 3 && Hail.led(h);
    const rows = Hail.a.slice().sort((a, b) => led(b) - led(a) || phase[a.ph] - phase[b.ph] || due(a) - due(b)).slice(0, 4);
    const html = '<div class="arr">' + rows.map(h => {
      const state = h.ph === 'dock' ? 'BOARDING' : h.ph === 'in' ? 'arriving' : h.ph === 'wait' ? Math.max(1, Math.ceil(due(h))) + ' sec' : 'leaving';
      return `<div class="${h.ph === 'dock' ? 'boarding' : ''}"><span class="bul" style="--c:${h.l.color};--ci:${h.l.ink}">${esc(h.l.id)}</span><b>${esc(h.d > 0 ? h.l.ends[1] : h.l.ends[0])}</b><em>${state}</em></div>`;
    }).join('') + '</div>';
    if (this._s !== html) { this._s = html; el.innerHTML = html; }
  },
  strip() {
    const T = Game.T, L = Game.line, el = $('strip');
    if (Game.mode === 'street') return this.streetStrip(el, Game.veh);
    if (!L || Game.mode === 'hub') { el.style.display = 'none'; return; }
    el.style.display = '';
    const at = T ? (T.next || T.at) : Game.st, dir = T ? T.dir : 1, a = [];
    for (let k = T ? -1 : -2; k <= (T ? 4 : 2); k++) {
      const q = L.st[at.i + k * dir]; if (q) a.push(q);
    }
    const gt = Game.guide && Game.guide.off;
    const html = `<span class="bul">${bul(L)}</span>` + a.map(q => { const h = !q.curb && HUBS.find(h => h.st === q), done = h && Game.save.stamps[h.id]; return `<span class="stp ${q === at ? 'at' : ''} ${h ? 'hub' : ''} ${done ? 'done' : ''} ${q === gt ? 'tgt' : ''} ${q.closed || T && Game.passes(T, q) ? 'cl' : ''}"><i></i><em>${esc(q.name.replace('Transit Center', 'TC').replace('West Chester Pike', 'W Chester Pk'))}</em></span>`; }).join('');
    const key = L.color + L.ink + html;
    if (this._s === key) return;
    this._s = key;
    el.style.setProperty('--c', L.color); el.style.setProperty('--ci', L.ink);
    el.innerHTML = html;
  },

  pause() {
    if (this.open) return;
    Snd.play('ui');
    const volume = (k, l) => `<label>${l}<input type="range" min="0" max="1" step=".05" value="${Snd[k]}" data-k="${k}" id="v-${k}"></label>`;
    this.card(`<div id="pause-menu" data-panel="settings">
      <header class="pause-bar">
        <div><h2>Paused</h2><button id="p-phone">Phone</button><button id="p-search" aria-controls="p-query" aria-expanded="false">Search</button><button class="big" id="p-go">Resume</button></div>
        <div id="p-query" hidden><input id="setting-search" type="search" aria-label="Search settings and controls" placeholder="Search settings and controls" autocomplete="off" spellcheck="false"><button id="clear-search">Done</button></div>
        <nav aria-label="Pause menu"><button data-panel="settings" aria-pressed="true">Settings</button><button data-panel="controls" aria-pressed="false">Controls</button><button data-panel="friends" aria-pressed="false">Multiplayer</button></nav>
      </header>
      <p id="matches" class="dim" role="status" hidden></p>
      <div class="pause-actions"></div>
      <div class="update-row"><button data-update>Check for updates</button></div>
      ${Loadout.overview()}
      <div class="opts">${volume('musicVol', 'Music')}${volume('sfxVol', 'Sound')}${volume('ambienceVol', 'City ambience')}
        <label>Exploration soundtrack<select id="v-exploreMusic" aria-label="Exploration soundtrack"><option value="intermittent" ${Game.save.exploreMusic!=='continuous'&&Game.save.exploreMusic!=='off'?'selected':''}>Intermittent</option><option value="continuous" ${Game.save.exploreMusic==='continuous'?'selected':''}>Continuous</option><option value="off" ${Game.save.exploreMusic==='off'?'selected':''}>Ambient only</option></select></label>
        <label>Mouse speed<input type="range" min=".3" max="2.5" step=".1" value="${Game.save.sens}" id="v-sens"></label>
        <label class="ck"><input type="checkbox" id="v-voice" ${Snd.voice ? 'checked' : ''}> Spoken announcements</label>
        <label class="ck"><input type="checkbox" id="v-easy" ${Game.save.easy ? 'checked' : ''}> Easygoing mode (half damage)</label>
      </div>
      ${this.keys()}
      <div class="row"><button id="p-map">Passport</button><button id="p-new">Start over</button></div>
    </div>`);
    for (const slider of document.querySelectorAll('#pause-menu [data-k]')) slider.oninput = () => {
      const k = slider.dataset.k;
      Game.save[k] = Snd[k] = +slider.value; Snd.setVol();
    };
    $('v-exploreMusic').onchange = e => { Game.save.exploreMusic=e.target.value; if(typeof Atmosphere!=='undefined'&&e.target.value==='off')Atmosphere.rest(); };
    $('v-sens').oninput = e => Game.save.sens = +e.target.value;
    $('v-voice').onchange = e => { Snd.voice = Game.save.voice = e.target.checked; };
    $('v-easy').onchange = e => Game.save.easy = e.target.checked;
    $('p-go').onclick = () => this.card(null);
    $('p-phone').onclick = () => Handset.open();
    $('p-map').onclick = () => { this.card(null, false, true); this.passport(); };
    $('p-new').onclick = e => {
      if (e.target.dataset.s) { localStorage.removeItem(CityScale.save); Game.noSave = 1; location.reload(); }
      else { e.target.dataset.s = 1; e.target.textContent = 'Erase everything?'; }
    };
    this.pauseSearch();
  },
  pauseSearch() {
    const menu = $('pause-menu'), input = $('setting-search'), bar = $('p-query'), trigger = $('p-search');
    const tabs = menu.querySelectorAll('nav button'), sheet = menu.closest('.sheet');
    const synonyms = {
      'v-musicVol': 'audio volume soundtrack', 'v-sfxVol': 'audio volume effects sfx', 'v-ambienceVol': 'audio ambience environment city birds wind rain crowd traffic weather', 'v-exploreMusic': 'audio music intermittent continuous soundtrack silence background',
      'v-sens': 'sensitivity camera look', 'v-voice': 'audio speech voice train',
      'v-easy': 'difficulty health', 'p-look': 'character outfit appearance avatar skin',
      'v-gfx': 'video quality resolution performance', 'v-gfxa': 'automatic downgrade performance resolution adaptive',
      'v-density': 'density people pedestrians cars vehicles population busy performance fps lag',
      'v-mb': 'graphics video', 'p-map': 'map gear stamps photos',
      'p-disasters': 'start disaster weather tornado hurricane tsunami earthquake volcano eruption hailstorm storm alerts',
      'p-skip-tutorial': 'first stop opening lesson dolores'
    };
    // Read the finished menu, including settings added by later scripts.
    const filter = () => {
      const query = input.value.toLowerCase().trim(), words = query.split(/\s+/);
      menu.classList.toggle('filtering', !!query);
      const apps = query && words.every(w => 'phone iphone bank banking atm social media headphones player music mp3 ipod retirement stocks'.includes(w));
      $('p-phone').classList.toggle('match', !!apps);
      let n = apps ? 1 : 0;
      for (const row of menu.querySelectorAll('.opts label, .keys > span, .row > button, .pause-actions > button, .net')) {
        const id = row.querySelector('[id]')?.id || row.id;
        const text = row.classList.contains('net') ? 'multiplayer friends chat players online join server name room lan wifi wi-fi host' :
          Array.from(row.childNodes, child => child.textContent).join(' ') + ' ' + (synonyms[id] || '');
        row.hidden = !words.every(w => text.toLowerCase().includes(w));
        if (!row.hidden && row.style.display !== 'none') n++;
      }
      $('matches').hidden = !query;
      $('matches').textContent = n ? n + (n === 1 ? ' match' : ' matches') : 'No matches. Try “sound”, “graphics” or “jump”.';
      sheet.scrollTop = 0;
    };
    const search = on => {
      bar.hidden = !on; trigger.setAttribute('aria-expanded', String(on));
      if (on) { input.focus(); input.select(); }
      else { input.value = ''; filter(); trigger.focus(); }
    };
    input.oninput = filter;
    input.onkeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); search(false); }
    };
    trigger.onclick = () => search(bar.hidden);
    $('clear-search').onclick = () => search(false);
    for (const tab of tabs) tab.onclick = () => {
      if (!bar.hidden) search(false);
      menu.dataset.panel = tab.dataset.panel;
      for (const t of tabs) t.setAttribute('aria-pressed', String(t === tab));
      tab.focus(); sheet.scrollTop = 0;
    };
  },
  keys: () => Inp.touch ? `<div class="keys"><span><b>Left thumb</b> walk or steer</span><span><b>Right thumb</b> look around</span><span><b>Use</b> talk, board, open</span><span><b>Throw</b> attack</span><span><b>Swap</b> weapon wheel</span><span><b>Dodge</b> dash away</span><span><b>Ice</b> water ice blast</span><span><b>Boo</b> when it’s full</span><span><b>Go</b> your bike; hold on a train to speed up</span><span><b>Map</b> passport and trips</span></div>` : `<div class="keys"><span><kbd>Y</kbd> phone &amp; apps</span><span><kbd>K</kbd> music player or car radio</span><span><kbd>Enter</kbd> room chat</span><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk</span><span><kbd>Shift</kbd> hustle</span><span><kbd>Space</kbd> jump (4 timed hops build speed) / car handbrake / bike wheelie</span><span><kbd>E</kbd> use / talk / board</span><span><kbd>Click</kbd> attack</span><span><kbd>1</kbd>–<kbd>0</kbd> or scroll to switch · <kbd>Z</kbd> weapon wheel</span><span><kbd>Right click</kbd> block / parry, or aim a gun</span><span><kbd>R</kbd> reload</span><span><kbd>X</kbd> dodge</span><span><kbd>Q</kbd> water ice blast</span><span><kbd>B</kbd> BOO (when full)</span><span><kbd>G</kbd> call your bike</span><span><kbd>V</kbd> chase view</span><span><kbd>C</kbd> camera</span><span><kbd>M</kbd> passport &amp; map</span><span><kbd>F</kbd> hold to speed up the train</span><span><kbd>N</kbd> nap to a later stop</span></div>`,
  passport(tab = 'map') {
    if (this.open === 'pass') { this.closePass(); return; } this.open = 'pass'; Game.unlock(); Snd.play('ui'); $('pass').style.display = 'flex'; document.body.classList.add('modal'); this.tab(tab);
  }, closePass() { this.open = null; $('pass').style.display = 'none'; document.body.classList.remove('modal'); if (Game.playing()) Inp.lock(); },
  tab(t) {
    const S = Game.save, n = PassportProgress.count(S), P = $('pass'); P.innerHTML = `<div class="book"><header><h2>Passport to Philly</h2><nav>${[['map', 'Map'], ['stamps', `Stamps ${n}`], ['photos', `Photos ${Object.keys(S.photos).length}/${SIGHTS.length}`], ['friends', `Friends ${Object.keys(FRIENDS).length - PassportProgress.missing(S).length}/${Object.keys(FRIENDS).length}`], ['city', 'City'], ['perks', 'Gear']].map(([k, l]) => `<button data-t="${k}" class="${k === t ? 'on' : ''}">${l}</button>`).join('')}</nav><button id="px" aria-label="Close">Close</button></header><div class="body ${t}" id="pbody"></div></div>`; P.querySelectorAll('nav button').forEach(b => b.onclick = () => { Snd.play('ui'); this.tab(b.dataset.t); }); $('px').onclick = () => this.closePass(); const B = $('pbody');
    if (t === 'map') { B.innerHTML = `<div class="mapwrap"><canvas id="mapc"></canvas></div><aside id="mapinfo"></aside>`; this.map(); }
    if (t === 'stamps') B.innerHTML = `<section><h3>Gridlock requirements</h3><p class="dim">${PassportProgress.keys(S)}/11 keys · ${Object.keys(FRIENDS).length - PassportProgress.missing(S).length}/${Object.keys(FRIENDS).length} friend quests. ${typeof Live !== 'undefined' && Live.rules ? 'Your level opens the bosses, one after the other from level 3. Every stamp is XP for a gun skill.' : 'Earn unique stamps from activities to unlock bosses; individual hub stamps are optional.'}</p><h3>Activity stamps</h3><div class="grid">${PassportProgress.entries(S).filter(e => e.kind !== 'Hub').map(e => `<div class="stamp got"><b>${esc(e.name)}</b><span>${esc(e.kind)}</span><em>✓</em></div>`).join('') || '<p class="dim">Try photos, quests, jobs, races or minigames to earn stamps.</p>'}</div></section>` + Object.keys(LMETA).filter(id => HUBS.some(h => h.l === id)).map(id => { const hs = HUBS.filter(h => h.l === id), d = hs.filter(h => S.stamps[h.id]).length, bs = LBOSS[id], bd = S.bosses.includes(bs); return `<section><h3 style="--c:${LMETA[id].color};--ci:${LMETA[id].ink}"><span class="bul">${id === 'P' ? 'PATCO' : id}</span>${LMETA[id].name}<small>${d}/${hs.length}${bd ? ' · boss beaten' : bs && PassportProgress.lineReady(id, S) ? ' · BOSS WAITING ON THE TRAIN' : ''}</small></h3><div class="grid">${hs.map(h => { const s = S.stamps[h.id]; return `<button class="stamp ${s ? 'got' : ''}" data-h="${h.id}" style="--c:${LMETA[id].color}"><b>${esc(h.name)}</b><span>${esc(h.st.name)}</span><em>${s ? (h.kind === 'food' ? 'EATEN' : '★'.repeat(s)) : h.kind === 'food' ? 'Food' : 'Game'}</em></button>`; }).join('')}</div></section>`; }).join('');
    if (t === 'photos') B.innerHTML = `<div class="grid ph">${SIGHTS.map(s => { const p = S.photos[s.id]; return `<figure class="${p ? 'got' : ''}">${p ? `<img src="${p}" alt="${esc(s.name)}">` : '<div class="no">?</div>'}<figcaption><b>${esc(s.name)}</b>${esc(p ? s.fact : s.hint)}</figcaption></figure>`; }).join('')}</div>`;
    if (t === 'friends') { B.innerHTML = `<div class="grid fr">${Object.keys(FRIENDS).map(id => { const F = FRIENDS[id], st = Pals.stage(id); return `<button data-f="${id}" class="${st >= 99 ? 'got' : ''}"><b>${esc(F.name)}</b><span>${esc(F.tag)}</span><em>${st >= 99 ? 'Friend' : st ? 'In progress' : 'Near ' + esc(hoodAt(F.x, F.z).n)}</em></button>`; }).join('')}</div><p class="dim">Every friend quest is required before Gridlock. Tap someone to be guided to them.</p>`; B.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const id = b.dataset.f; S.track = S.track === id ? null : id; S.wp = null; Snd.play('sel'); this.closePass(); Game.reguide(); UI.toast(S.track ? 'Tracking ' + FRIENDS[id].name : 'Tracking off', '', 2); }); }
    if (t === 'city') cityTab(B);
    if (t === 'perks') B.innerHTML = `<div class="grid pk">${Object.keys(ITEMS).filter(k => k !== 'ammo').map(k => { const on = S.items[k]; return `<div class="${on ? 'got' : ''}"><b>${esc(ITEMS[k][0])}</b><span>${esc(on ? ITEMS[k][2] : ITEMS[k][3] || `$${ITEMS[k][1]} at ${(STORES.find(s => s.sell.includes(k)) || {}).name}`)}</span></div>`; }).join('')}${HUBS.filter(h => h.perk).map(h => { const on = S.perks.includes(h.perk), k = PERK[h.perk]; return `<div class="${on ? 'got' : ''}"><b>${esc(k[0])}</b><span>${esc(on ? k[1] : (h.kind === 'food' ? 'Eat' : 'Win') + ' at ' + h.name)}</span></div>`; }).join('')}</div><p class="dim">Rides ${S.stats.rides} · Goons bonked ${S.stats.goons} · Track covered ${(S.stats.dist / CityScale.km).toFixed(1)} km · Playtime ${Math.floor(S.stats.time / 60)} min</p>`;
    B.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { this.sel = b.dataset.h; this.tab('map'); });
  },
  map() {
    const c = $('mapc'), w = c.width = c.parentNode.clientWidth * 1.5, h = c.height = c.parentNode.clientHeight * 1.5, g = c.getContext('2d'); const v = { x: -130, z: -760, k: Math.min(w / 11600, h / 10100), dark: true, bus: true }; const zoomed = this.zoom; if (zoomed) { { const p = Game.mapPos(); v.x = p.x; v.z = p.z; } v.k = Math.min(w / 2300, h / 1700); } g.fillStyle = '#101a26'; g.fillRect(0, 0, w, h); const { X, Z } = drawNet(g, w, h, v), pts = [];
    g.textBaseline = 'middle'; for (const id in LN) if (zoomed || LN[id].kind === 'metro') for (const s of LN[id].st) { const p = LN[id].pos(s.s); disc(g, X(p.x), Z(p.z), 5, '#fff'); if (zoomed) disc(g, X(p.x), Z(p.z), 7, '#fff'); } for (const j of JAMS) if (Jam.live(j)) { const x = X(j.x), y = Z(j.z); g.fillStyle = '#ff6a14'; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x - 12, y + 9); g.lineTo(x + 12, y + 9); g.fill(); } for (const l of LOTS) if (Arms.live(l)) { const x = X(l.c.x), y = Z(l.c.z); disc(g, x, y, 13, '#c8202a'); tx(g, l.boss ? 'R' : 'T', x, y + 1, 18, '#fff', 'center', 800); } for (const s of STORES) { const x = X(s.pos.x), y = Z(s.pos.z); rr(g, x - 12, y - 12, 24, 24, 5, '#8f6ae0'); tx(g, '$', x, y + 1, 20, '#fff', 'center', 800); } for (const id in FRIENDS) { const F = FRIENDS[id], x = X(F.x), y = Z(F.z); disc(g, x, y, 13, Pals.done(id) ? '#2fbf71' : '#ff7ab8'); tx(g, F.name[0], x, y + 1, 18, '#fff', 'center', 800); if (zoomed) tx(g, F.name, x, y + 26, 20, '#ff9ac8', 'center', 700, 1); } if (Game.save.items.finder) for (const k of Tok.a) if (!Game.save.tok.includes(k.i)) disc(g, X(k.x), Z(k.z), 4, '#ffd23f'); for (const hb of HUBS) { const p = hb.pos || hb.st.line.pos(hb.st.s), x = X(p.x), y = Z(p.z), got = Game.save.stamps[hb.id], tg = this.sel === hb.id; disc(g, x, y, tg ? 25 : 18, tg ? '#ffd23f' : '#0b121b'); disc(g, x, y, 14, got ? '#2fbf71' : '#fff'); tx(g, got ? '✓' : hb.kind === 'food' ? 'F' : 'G', x, y + 1, 19, got ? '#fff' : '#14161a', 'center', 800); pts.push([x, y, hb]); }
    { const p = Game.mapPos(), x = X(p.x), y = Z(p.z); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 30, 0, TAU); g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x - 15, y - 60); g.lineTo(x + 15, y - 60); g.fill(); tx(g, 'YOU', x, y - 74, 28, '#ffd23f', 'center', 800, 1); }
    const info = hb => { const el = $('mapinfo'); if (!hb) { el.innerHTML = `<h3>Where to?</h3><p>Tap a stop with a letter in it. <b>G</b> is a game, <b>F</b> is food, green is stamped. <b>$</b> is a store, pink is a friend, orange cones are jams, red <b>T</b> is a Tow Crew lot (guns, and people with guns). Tap anywhere else to drop a pin.</p><button id="mz">${zoomed ? 'Whole region' : 'Zoom in around me'}</button><p class="dim">Tracks, rivers and parks are drawn from real geography: © OpenStreetMap contributors.</p>`; } else { const got = Game.save.stamps[hb.id], L = hb.st.line; el.innerHTML = `<h3>${esc(hb.name)}</h3><p style="--c:${L.color};--ci:${L.ink}"><span class="bul">${hb.l === 'P' ? 'PATCO' : hb.l}</span> ${esc(hb.st.name)}</p><p>${esc(hb.blurb)}</p>${hb.perk ? `<p><b>${esc(PERK[hb.perk][0])}</b></p>` : ''}<p class="dim">${got ? 'Stamped.' : hb.kind === 'food' ? `Eat “${esc(hb.sig)}” for the stamp.` : `Win “${esc(MGS[hb.mini].title)}” for the stamp.`}</p><button class="big" id="mg">Guide me there</button><button id="mz">${zoomed ? 'Whole region' : 'Zoom in around me'}</button>`; $('mg').onclick = () => { Game.save.target = hb.id; Game.save.wp = null; Game.save.track = null; Game.reguide(); Snd.play('sel'); this.closePass(); UI.toast('Destination set', hb.name); }; } $('mz').onclick = () => { this.zoom = !this.zoom; this.tab('map'); }; };
    info(HUBS.find(q => q.id === this.sel)); c.onclick = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * w, y = (e.clientY - r.top) / r.height * h; let b = null, bd = 42; for (const p of pts) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = p[2]; } } this.sel = b ? b.id : null; if (!b) { const X0 = (x - w / 2) / v.k + v.x, Z0 = (y - h / 2) / v.k + v.z; Game.save.wp = { x: X0, z: Z0, n: 'Your pin near ' + hoodAt(X0, Z0).n }; Game.reguide(); } Snd.play('ui'); this.map(); }; if (Game.save.wp) { const x = X(Game.save.wp.x), y = Z(Game.save.wp.z); disc(g, x, y, 11, '#fff'); disc(g, x, y, 7, '#e0243a'); }
  }
};

