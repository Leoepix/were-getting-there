/* portable.js — two pocket players sharing the car stereo's browser-local library. */
'use strict';
const Portable = (() => {
  const key = 'wgt-portable-v1', audio = new Audio();
  audio.preload = 'metadata';
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const data = read(), lists = (Array.isArray(data.lists) ? data.lists : [])
    .filter(l => typeof l?.name === 'string' && l.name.trim() && Array.isArray(l.ids))
    .map(l => ({ name: l.name, ids: [...new Set(l.ids.filter(id => typeof id === 'string'))] }));
  // Each device remembers its own queue and position. Track IDs refer to the radio
  // library, never a second copy of the files. Starting playback always takes a gesture.
  function device(p) {
    return {
      list: lists.some(l => l.name === p?.list) ? p.list : '',
      track: typeof p?.track === 'string' ? p.track : '',
      time: Number.isFinite(p?.time) && p.time > 0 ? p.time : 0,
      shuffle: p?.shuffle === true,
      volume: Number.isFinite(p?.volume) ? Math.min(1, Math.max(0, p.volume)) : .75
    };
  }
  const players = { ipod: device(data.ipod), mp3: device(data.mp3) };
  let type = data.type === 'mp3' ? 'mp3' : 'ipod', deck = players[type], equipped = data.equipped === true;
  let loaded = false, wanted = false, started = false, selected = null, url = '', seek = null, generation = 0;
  let editing = false, note = '', problem = '', sessionOnly = false, lastSave = 0;
  const list = () => lists.find(l => l.name === deck.list);
  const menu = () => $('pm-player');
  const field = id => $('pm-' + id);
  function queue() {
    const all = CarRadio.tracks, l = list();
    if (!l) return all;
    const byId = new Map(all.map(t => [t.id, t]));
    return l.ids.map(id => byId.get(id)).filter(Boolean);
  }
  const current = (q = queue()) => q.find(t => t.id === deck.track) || q[0];
  function save() {
    if (selected && seek === null && Number.isFinite(audio.currentTime)) deck.time = audio.currentTime;
    try { localStorage.setItem(key, JSON.stringify({ ...players, type, equipped, lists })); }
    catch { sessionOnly = true; }
  }

  // The cups and band tilt about the same pivot as Me.pose, even on a seated player.
  let headset;
  function wear(tilt = 0) {
    if (!equipped || !Me.m) { headset?.removeFromParent(); return; }
    if (!headset) {
      const g = new GB();
      for (let i = 0; i < 12; i++) {
        const a = (i + .5) * Math.PI / 12;
        g.box(.144 * Math.cos(a), .165 + .174 * Math.sin(a), -.008, .051, .021, .044, '#232a3c', { rz: a + Math.PI / 2 });
      }
      for (const s of [-1, 1]) {
        g.add('cyl', s * .121, .166, -.008, .076, .064, .064, '#161820', { rz: Math.PI / 2 });
        g.add('cyl', s * .157, .166, -.008, .061, .028, .054, '#364965', { rz: Math.PI / 2 });
        g.add('cyl', s * .172, .166, -.008, .034, .006, .034, '#ffd23f', { rz: Math.PI / 2 });
      }
      headset = g.mesh(MAT.vc); headset.position.y = 1.45; headset.name = 'Headphones';
    }
    if (headset.parent !== Me.m) Me.m.add(headset);
    headset.rotation.x = tilt;
  }
  const pose = Me.pose;
  Me.pose = function (q) { pose.call(this, q); if (equipped) wear(q.head); };

  const available = () => !CarRadio.active && !Game.veh && !(typeof Driver !== 'undefined' && (Driver.on || Operator.on || Hud.paused || MiniHost.on)) && !(typeof RoomPlay !== 'undefined' && RoomPlay.driver) && !Game.down && !document.hidden &&
    ['street', 'platform', 'train', 'hub'].includes(Game.mode) && !Cab.on && !Snd.score && !Snd.beatSession && Snd.combat !== 'boss';
  const playing = () => started && !audio.paused && !audio.ended;
  function mix(speech) {
    const volume = deck.volume * Math.min(1, Math.max(0, +Snd.musicVol || 0)) * (speech ? .23 : 1);
    if (audio.volume !== volume) audio.volume = volume;
    return playing() && volume > 0;
  }
  // A drive or a scored activity interrupts playback, but an explicit pause or
  // removing the headphones cancels the request to resume.
  function suspend() {
    if (!started && audio.paused) return;
    started = false; generation++; audio.pause(); save(); CarRadio.mix(true); refresh();
  }
  function release() {
    suspend(); selected = null; seek = null;
    if (url) { URL.revokeObjectURL(url); url = ''; }
    audio.removeAttribute('src'); audio.load();
  }
  function fail(message) {
    problem = message; wanted = false; suspend(); refresh();
  }
  function sync() {
    if (!wanted || !equipped || !loaded || !available()) { if (started) suspend(); return; }
    if (started) return;
    const song = current();
    if (!song) { wanted = false; refresh(); return; }
    if (selected !== song) {
      release();
      selected = song;
      if (song.id !== deck.track) { deck.track = song.id; deck.time = 0; }
      seek = deck.time;
      if (song.blob instanceof Blob) audio.src = url = URL.createObjectURL(song.blob);
      else if (song.bundled && song.url.startsWith('audio/radio/')) audio.src = song.url;
      else { fail('Unavailable track. Try another song.'); return; }
    }
    started = true;
    const token = ++generation;
    CarRadio.mix(true);
    audio.play()?.catch(err => {
      if (token === generation) fail(err.name === 'NotAllowedError' ? 'Press Play to resume.' : 'Can’t play this track. Try the next one.');
    });
    save(); refresh();
  }
  function choose(song, play = wanted) {
    release(); deck.track = song?.id || ''; deck.time = 0; problem = '';
    wanted = !!song && play;
    if (wanted) { equipped = true; wear(); }
    sync(); save(); render();
  }
  function toggle() {
    if (wanted) { wanted = false; suspend(); }
    else if (current()) {
      equipped = true; wear(); problem = ''; wanted = true; sync();
    }
    save(); refresh();
  }
  function skip(direction) {
    const q = queue(); if (!q.length) return;
    const i = q.indexOf(current(q));
    const step = deck.shuffle && direction > 0 && q.length > 1 ? 1 + Math.floor(Math.random() * (q.length - 1)) : direction;
    choose(q[(i + step + q.length) % q.length]);
  }
  function volume(v) { deck.volume = Math.max(0, Math.min(v, 1)); CarRadio.mix(true); save(); refresh(); }
  audio.addEventListener('loadedmetadata', () => {
    if (selected && seek !== null && Number.isFinite(audio.duration)) {
      audio.currentTime = Math.min(seek, Math.max(0, audio.duration - .2)); seek = null;
    }
    progress();
  });
  audio.addEventListener('playing', () => {
    if (!wanted || !available() || !equipped) suspend();
    CarRadio.mix(true); refresh();
  });
  audio.addEventListener('ended', () => { if (started && wanted) skip(1); });
  audio.addEventListener('error', () => { if (selected && audio.error) fail('Unable to load this track. Try another.'); });
  audio.addEventListener('timeupdate', () => {
    progress();
    if (started && performance.now() - lastSave > 5000) { save(); lastSave = performance.now(); }
  });
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : sync());
  window.addEventListener('pagehide', () => { suspend(); save(); });
  CarRadio.connectPortable({ sync, suspend, mix });
  CarRadio.ready.then(() => { loaded = true; sync(); render(); });

  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function progress() {
    if (!menu()) return;
    const time = selected && seek === null ? audio.currentTime : deck.time;
    const duration = selected && Number.isFinite(audio.duration) ? audio.duration : 0;
    field('time').textContent = clock(time) + ' / ' + (duration ? clock(duration) : '–:––');
    const slider = field('seek'); slider.max = duration || 1; slider.disabled = !duration;
    slider.value = duration ? time : 0;
  }
  function refresh() {
    if (!menu()) return;
    const q = queue(), song = current(q);
    field('title').textContent = song?.title || (loaded ? 'Add songs to begin' : 'Reading library…');
    field('state').textContent = !song ? 'No tracks' : !wanted ? 'Paused' : !available() ? 'On hold' : playing() ? 'Playing' : 'Loading';
    field('count').textContent = (q.indexOf(song) + 1) + ' / ' + q.length;
    field('play').textContent = wanted ? 'Pause' : 'Play';
    for (const id of ['prev', 'next', 'play']) field(id).disabled = !song || !loaded;
    field('shuffle').setAttribute('aria-pressed', deck.shuffle);
    field('headphones').setAttribute('aria-pressed', equipped);
    field('headphones').textContent = equipped ? 'Remove headphones' : 'Equip headphones';
    field('volume').value = Math.round(deck.volume * 100);
    field('level').textContent = field('volume').value + '%';
    field('message').textContent = problem || (sessionOnly ? 'Changes last for this session only.' :
      !available() ? 'Playback resumes outside vehicles and scored activities.' :
      !Snd.musicVol ? 'Music is muted in Settings.' : note || 'Play puts on your headphones. Removing them stops playback.');
    progress();
  }

  function render() {
    const el = menu(); if (!el) return;
    const active = list(), q = queue(), song = current(q), rows = field('rows');
    el.dataset.device = type;
    for (const id of ['ipod', 'mp3']) field(id).setAttribute('aria-pressed', id === type);
    field('lists').replaceChildren(new Option('All tracks', ''), ...lists.map(l => new Option(l.name, l.name)));
    field('lists').value = deck.list;
    field('edit').hidden = !active;
    field('edit').textContent = editing ? 'Done' : 'Edit songs';
    field('delete').hidden = !active || q.length > 0;
    rows.replaceChildren();
    const shown = editing ? CarRadio.tracks : q;
    for (const track of shown) {
      const b = document.createElement('button'), num = document.createElement('span');
      b.type = 'button';
      if (editing) {
        const included = active.ids.includes(track.id);
        b.setAttribute('aria-pressed', included);
        num.textContent = included ? '✓' : '+';
        b.onclick = () => {
          if (included) active.ids = active.ids.filter(id => id !== track.id);
          else active.ids.push(track.id);
          if (included && track === song) choose(current());
          else { save(); render(); }
        };
      } else {
        num.textContent = track === song ? '▶' : String(rows.childElementCount + 1).padStart(2, '0');
        if (track === song) b.setAttribute('aria-current', 'true');
        b.onclick = () => choose(track, true);
      }
      num.setAttribute('aria-hidden', 'true');
      b.append(num, document.createTextNode(track.title)); rows.append(b);
    }
    if (!shown.length) rows.textContent = !loaded ? 'Loading…' : active ? 'Select Edit songs to fill this playlist.' : 'Import songs from this device.';
    refresh();
  }
  function selectList(name, edit = false) {
    deck.list = name; editing = edit; note = '';
    choose(queue()[0], false);
  }
  async function addFiles(files) {
    const target = list(), before = new Set(CarRadio.tracks.map(t => t.id));
    // The radio updates its in-memory library immediately, then persists in IndexedDB.
    // A slow or unavailable database shouldn't delay adding songs to the open playlist.
    const pending = CarRadio.importFiles(files, 'auto', false);
    if (target) {
      for (const t of CarRadio.tracks) if (!before.has(t.id) && !target.ids.includes(t.id)) target.ids.push(t.id);
      save();
    }
    note = CarRadio.status; render();
    await pending;
    note = CarRadio.status; refresh();
  }
  function open(back) {
    editing = false; note = '';
    UI.card(`<section id="pm-player">
      <header><h2>Portable music</h2><button id="pm-back">Back</button><button id="pm-close">Close</button></header>
      <div class="pm-grid">
        <div>
          <div class="pm-devices"><button id="pm-ipod">iPod</button><button id="pm-mp3">MP3 player</button></div>
          <div class="pm-case">
            <div class="pm-lcd">
              <div><span id="pm-state"></span><span id="pm-count"></span></div>
              <strong id="pm-title"></strong>
              <input type="range" id="pm-seek" aria-label="Track position" min="0" step=".1">
              <output id="pm-time"></output>
            </div>
            <div class="pm-transport">
              <button id="pm-prev" aria-label="Previous track">◀◀</button><button id="pm-play">Play</button>
              <button id="pm-next" aria-label="Next track">▶▶</button><button id="pm-shuffle">Shuffle</button>
            </div>
            <label>Volume <input type="range" id="pm-volume" min="0" max="100"><output id="pm-level"></output></label>
          </div>
          <button id="pm-headphones"></button>
          <p id="pm-message" role="status"></p>
        </div>
        <div class="pm-library">
          <div class="pm-tools"><select id="pm-lists" aria-label="Playlist"></select>
            <button id="pm-new">New playlist</button><button id="pm-edit">Edit songs</button></div>
          <form id="pm-form" hidden><input id="pm-name" maxlength="36" placeholder="Playlist name" aria-label="Playlist name" required><button>Create</button></form>
          <div id="pm-rows"></div>
          <div class="pm-tools"><button id="pm-add">Import songs</button><input id="pm-files" type="file" multiple accept="audio/*" hidden>
            <button id="pm-delete">Delete empty playlist</button></div>
        </div>
      </div>
      <small>With the headphones on: , and . change the track · − and = the volume</small>
    </section>`, true);
    field('close').onclick = () => UI.card(null);
    field('back').hidden = typeof back !== 'function';
    field('back').onclick = () => back();
    for (const id of ['ipod', 'mp3']) field(id).onclick = () => {
      if (id === type) return;
      save(); release(); type = id; deck = players[id]; editing = false; note = problem = '';
      if (!queue().length) wanted = false;
      sync(); save(); render();
    };
    field('headphones').onclick = () => {
      equipped = !equipped; wear();
      if (!equipped) { wanted = false; suspend(); }
      save(); refresh();
    };
    field('play').onclick = toggle;
    field('prev').onclick = () => skip(-1); field('next').onclick = () => skip(1);
    field('shuffle').onclick = () => { deck.shuffle = !deck.shuffle; save(); refresh(); };
    field('volume').oninput = e => volume(+e.target.value / 100);
    field('seek').oninput = e => { if (selected) { seek = null; audio.currentTime = +e.target.value; save(); progress(); } };
    field('lists').onchange = e => selectList(e.target.value);
    field('edit').onclick = () => { editing = !editing; render(); };
    field('new').onclick = () => { const form = field('form'); form.hidden = !form.hidden; if (!form.hidden) field('name').focus(); };
    field('form').onsubmit = e => {
      e.preventDefault();
      const name = field('name').value.trim();
      if (!name || ['All tracks', ...lists.map(l => l.name)].some(n => n.toLowerCase() === name.toLowerCase())) {
        field('name').setCustomValidity('Choose a unique playlist name.'); field('name').reportValidity(); return;
      }
      lists.push({ name, ids: [] }); field('name').value = ''; field('form').hidden = true; selectList(name, true);
    };
    field('name').oninput = e => e.target.setCustomValidity('');
    field('delete').onclick = () => {
      if (!list() || queue().length) return;
      const name = deck.list;
      lists.splice(lists.indexOf(list()), 1);
      for (const p of Object.values(players)) if (p.list === name) p.list = '';
      selectList('');
    };
    field('add').onclick = () => field('files').click();
    field('files').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
    render();
  }

  const keyDown = Game.onKey;
  Game.onKey = function (k) {
    if (menu() && (k === 'escape' || k === 'k')) { UI.card(null); return; }
    if (this.playing() && !this.veh && !UI.fading && !Inp.free) {
      if (k === 'k') { open(); return; }
      if (equipped) {
        if (k === 'j') { toggle(); return; }
        if (k === ',' || k === '.') { skip(k === ',' ? -1 : 1); return; }
        if (k === '-' || k === '=') { volume(deck.volume + (k === '-' ? -.05 : .05)); return; }
      }
    }
    return keyDown.call(this, k);
  };
  /* One of the keys J , . - = on the 1:1 map, where Game.onKey is not used. */
  function press(k) {
    if (k === 'j') toggle(); else if (k === ',' || k === '.') skip(k === ',' ? -1 : 1); else if (k === '-' || k === '=') volume(deck.volume + (k === '-' ? -.05 : .05));
  }
  return { open, key: press, get playing() { return playing(); }, get equipped() { return equipped; } };
})();
