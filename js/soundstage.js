/* soundstage.js — live boss arrangements and the Girard rehearsal room.
   Both use the game's Web Audio music clock. The studio stores only the player's steps. */
'use strict';
const Soundstage = (() => {
  const lanes = ['Kick', 'Snare', 'Hats', 'Rim', 'Low', 'High'];
  SAVE0_EXTRA.beats = [];
  Game.save.beats = [];
  const takes = () => Game.save.beats || (Game.save.beats = []);
  let typed = ''; // a name not saved yet
  let site, draft, bus, pattern = '', next = 0, beat = 0, run = 0;
  const screen = () => $('beat-room');
  // On the 1:1 map the desk is the phone's Studio app, and the real one in the studio (studio-city.js). In there a beat plays on with the desk closed.
  const roomy = () => typeof StudioCity !== 'undefined' && StudioCity.inside();
  const atDesk = () => typeof PhoneCity !== 'undefined' ? PhoneCity.on : site && outside() && !Game.veh && !RoomPlay.driver && !Home.in && !Combat.on &&
    Math.abs(Game.P.y - site.y) < 2 && Math.hypot(Game.P.x - site.x, Game.P.z - site.z) < 2.3;
  function hit(row, at, target, strength = 1) {
    const opts = v => ({ bus: target, at, v: v * strength });
    if (row === 0) Snd.tone(144, .21, { ...opts(.38), to: 40 });
    if (row === 1) { Snd.nz(.13, 1900, opts(.2)); Snd.tone(184, .11, opts(.12)); }
    if (row === 2) Snd.nz(.057, 8800, { ...opts(.075), q: 1.3 });
    if (row === 3) Snd.tone(610, .068, { ...opts(.084), type: 'triangle', to: 420 });
    if (row >= 4) Snd.tone(row === 4 ? 61.74 : 92.5, .31, { ...opts(.3), type: 'triangle' });
  }
  // A ten-beat cycle, grouped 3 + 3 + 2 + 2. Add higher percussion and a
  // clipped answer to the bass when the boss is hurt or Gridlock changes phase.
  function fight(step, at, final) {
    const enemy = Combat.boss, urgent = enemy && enemy.hp < .4 * enemy.max || Final.on && Final.ph > 0;
    const s = step % 20, bar = Math.floor(step / 20) % 4;
    const pitch = (final ? 46.25 : 55) * [1, 1.1892, .94387, .74915][bar];
    if ([0, 6, 12, 16].includes(s)) {
      hit(0, at, bus);
      Snd.tone(pitch, s < 12 ? .46 : .28, { bus, at, type: 'triangle', v: .31, to: pitch * .985 });
      if (s === 0) Snd.tone(pitch * 3, .7, { bus, at, type: 'sawtooth', a: .065, v: .038 });
    }
    if (s === 4 || s === 10 || s === 15 || s === 19 && bar === 3) hit(1, at, bus, .85);
    if (s % 2 || urgent) hit(2, at, bus, s % 2 ? .8 : .42);
    if (s === 2 || s === 9 || s === 13 || urgent && [5, 11, 18].includes(s)) {
      const f = pitch * (s === 2 ? 4 : s === 13 ? 6 : 3);
      Snd.tone(f, .145, { bus, at, type: 'square', v: .058 });
      Snd.tone(f * 1.006, .29, { bus, at: at + .041, type: 'triangle', v: .105 });
    }
  }
  function cut() {
    run++;
    if (bus) {
      const old = bus; bus = null;
      old.gain.setTargetAtTime(0, Snd.ctx.currentTime, .006);
      setTimeout(() => old.disconnect(), 70);
    }
    pattern = '';
  }
  function stop() {
    if (!Snd.beatSession) return;
    Snd.beatSession = false; cut();
    if ($('beat-play')) $('beat-play').textContent = 'Play';
    screen()?.querySelectorAll('.cursor').forEach(b => b.classList.remove('cursor'));
    CarRadio.tick(0);
  }
  const leave = () => { if (!roomy()) stop(); };
  const resume = () => draft ? desk(null, true) : desk();
  /* the beat on the desk, or the newest saved one, without opening the desk */
  function again() {
    const last = draft?.steps.some(Boolean) ? draft : takes().at(-1);
    if (!last) return false;
    Snd.init(); if (!Snd.ctx || !Snd.musicVol) return false;
    if (last !== draft) { draft = { ...last, steps: [...last.steps] }; typed = ''; }
    Snd.beatSession = true; CarRadio.tick(0); return true;
  }
  const seq = Snd.seq;
  Snd.seq = function () {
    if (this.beatSession && (!screen() || !atDesk()) && !roomy()) stop();
    const final = Final.on || Combat.on && /^grid/.test(Combat.boss?.k || '');
    const kind = this.beatSession ? 'desk' : !this.score && (this.combat === 'boss' || Final.on) ? final ? 'final' : 'boss' : '';
    if (!this.ctx || !kind) { if (bus) cut(); return seq.call(this); }
    const c = this.ctx, now = c.currentTime;
    this.next = now + .04;
    if (document.hidden || !this.musicVol || this.quiet || (kind === 'desk' && !screen() && Hud.paused) || (kind !== 'desk' && (UI.open || UI.fading))) {
      if (bus) cut(); return;
    }
    if (pattern !== kind) {
      cut(); bus = c.createGain(); bus.connect(this.mus);
      pattern = kind; next = now + .018; beat = 0;
    }
    const interval = 15 / (kind === 'desk' ? draft.bpm : final ? 156 : 136);
    if (next < now - .05) { beat += Math.ceil((now - next) / interval); next = now + .012; }
    while (next < now + .115) {
      const at = Math.max(now, next), col = beat % 16, token = run;
      if (kind !== 'desk') fight(beat, at, final);
      else {
        draft.steps.forEach((mask, i) => { if (mask & (1 << col)) hit(i, at, bus); });
        setTimeout(() => {
          if (run !== token) return;
          if (roomy()) StudioCity.step(draft.steps.map(mask => mask & (1 << col)));
          if (!screen()) return;
          screen().querySelectorAll('[data-col]').forEach(b => b.classList.toggle('cursor', +b.dataset.col === col));
        }, (at - now) * 1000);
      }
      next += interval; beat++;
    }
  };

  /* keep: the beat that was on the desk, saved or not, and still playing if it was */
  function desk(take, keep) {
    if (!atDesk()) return;
    if (!keep) { stop(); typed = ''; }
    if (!keep) draft = take ? { ...take, steps: [...take.steps] } : { name: '', bpm: 104, steps: lanes.map(() => 0) };
    UI.card(`<article id="beat-room" class="street-app">
      <header><h2>Heavy Rotation</h2><button id="beat-exit">Close</button></header>
      <div class="sa-row"><input id="beat-name" maxlength="30" aria-label="Beat name" placeholder="Name your beat">
        <button id="beat-save">Save</button><button id="beat-new">New</button><button id="beat-remove">Delete</button>
        <select id="beat-list" aria-label="Load saved beat"><option value="">Saved beats</option></select></div>
      <div class="sa-row"><button id="beat-play" class="big">Play</button>
        <label>Tempo <input type="range" min="60" max="180" step="1" id="beat-tempo"><output id="beat-bpm"></output></label>
        <button id="beat-clear">Clear steps</button></div>
      <div class="beat-scroll"><div id="beat-grid"></div></div>
      ${typeof StudioCity !== 'undefined' && !roomy() ? '<div class="sa-row"><span>Heavy Rotation, off Girard, plays your beats on big speakers.</span><button id="beat-route">Show me the way</button></div>' : ''}
      <p id="beat-note" role="status">Tap a square to add a hit. Each row plays the same 16-step loop.</p>
    </article>`, true);
    const select = $('beat-list');
    for (const [i, t] of takes().entries()) select.add(new Option(t.name, i));
    select.onchange = () => { if (select.value !== '') desk(takes()[+select.value]); };
    $('beat-name').value = typed || draft.name;
    $('beat-name').oninput = () => { typed = $('beat-name').value; };
    if ($('beat-route')) $('beat-route').onclick = () => StudioCity.track();
    if (Snd.beatSession) $('beat-play').textContent = 'Stop';
    $('beat-tempo').value = draft.bpm;
    const tempo = () => { draft.bpm = +$('beat-tempo').value; $('beat-bpm').value = draft.bpm + ' BPM'; };
    $('beat-tempo').oninput = tempo; tempo();
    $('beat-exit').onclick = () => { leave(); UI.card(null); };
    const remove = $('beat-remove');
    remove.disabled = !takes().some(t => t.name === draft.name);
    remove.onclick = () => {
      const name = draft.name;
      remove.textContent = 'Confirm delete';
      remove.onclick = () => {
        const i = takes().findIndex(t => t.name === name);
        if (i < 0) return;
        takes().splice(i,1); Game.store(); desk();
      };
    };
    $('beat-new').onclick = () => desk();
    $('beat-clear').onclick = () => {
      draft.steps.fill(0); $('beat-grid').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', false));
    };
    $('beat-play').onclick = () => {
      if (Snd.beatSession) { stop(); return; }
      Snd.init(); if (!Snd.ctx || !Snd.musicVol) { $('beat-note').textContent = 'Turn up Music in Settings to hear your beat.'; return; }
      Snd.beatSession = true; CarRadio.tick(0); Snd.seq(); $('beat-play').textContent = 'Stop';
    };
    const startRemove = remove.onclick;
    $('beat-save').onclick = () => {
      const name = $('beat-name').value.trim(), all = takes();
      if (!name || !draft.steps.some(Boolean)) { $('beat-note').textContent = 'Add at least one hit and name the beat.'; return; }
      const index = all.findIndex(t => t.name.toLowerCase() === name.toLowerCase());
      if (index >= 0 && draft.name !== all[index].name) { $('beat-note').textContent = 'That name is taken. Load the original to update it.'; return; }
      remove.disabled = false; remove.textContent = 'Delete'; remove.onclick = startRemove;
      draft.name = name;
      all[index < 0 ? all.length : index] = { ...draft, steps: [...draft.steps] };
      if (index < 0) select.add(new Option(name, all.length - 1));
      else select.options[index + 1].textContent = name;
      Game.store(); $('beat-note').textContent = Dev.on ? 'Added to this dev session.' : 'Saved ' + name + '.';
    };
    const grid = $('beat-grid');
    grid.append(document.createElement('b'));
    for (let i = 0; i < 16; i++) {
      const span = document.createElement('span'); span.textContent = i + 1; span.dataset.col = i; grid.append(span);
    }
    lanes.forEach((lane, row) => {
      const label = document.createElement('b'); label.textContent = lane; grid.append(label);
      for (let i = 0; i < 16; i++) {
        const b = document.createElement('button'), mask = 1 << i;
        b.dataset.col = i; b.setAttribute('aria-label', lane + ' step ' + (i + 1));
        b.setAttribute('aria-pressed', !!(draft.steps[row] & mask));
        b.onclick = () => {
          draft.steps[row] ^= mask;
          const on = !!(draft.steps[row] & mask);
          b.setAttribute('aria-pressed', on);
          if (on && !Snd.beatSession) { Snd.init(); if (Snd.ctx) hit(row, Snd.ctx.currentTime, Snd.mus); }
        };
        grid.append(b);
      }
    });
  }

  // Open-front studio so the new destination doesn't change the landmark reward.
  PLACEHOOK.push(() => {
    const w = 10, d = 9, q = siteOnRoad(39.9718, -75.16, w, d, /Girard|Broad/) || siteOnRoad(39.9718, -75.16, w, d);
    if (!q) return;
    const G = new T3.Group(), g = new GB(), cols = [], wall = '#312838', blue = '#53f5d1', pink = '#ff749a';
    const box = (x, z, width, depth, h, color) => {
      g.bx(x, 0, z, width, h, depth, color); cols.push([x, z, width / 2, depth / 2]);
    };
    box(0, -8.85, 10, .3, 4.7, wall);
    g.box(0, .03, -4.5, 9.98, .05, 8.98, '#855141');
    g.box(0, 4.7, -4.5, 10, .2, 9, wall);
    g.box(0, 4, -.15, 10, 1.25, .4, wall);
    neon(G, 'HEAVY ROTATION   /   STUDIO', 0, 4, .065, 8.5, .82, pink, { bg: wall, ink: pink, glow: 1 });
    for (const side of [-1, 1]) {
      box(4.85 * side, -4.5, .3, 9, 4.7, wall);
      g.box(4.6 * side, 3.5, -4.5, .1, .1, 8.9, blue, { glow: 1.4 });
      for (let i = 0; i < 8; i++) g.box(4.66 * side, 2, -.65 - i, .08, 2.6, .85, i % 2 ? '#191723' : '#4c424d');
      box(2.3 * side, -5.15, .76, .7, 1.95, '#191822');
      for (const y of [.54, 1.35]) g.add('cyl24', 2.3 * side, y, -4.775, .265, .06, .265, '#7a87a0', { rx: Math.PI / 2 });
    }
    // Vocal booth with two mic stands, foamed back wall and patch lights.
    for (let i = 0; i < 29; i++) g.box((i - 14) * .32, 2, -8.63, .22, 3.8, .18, i % 2 ? '#443958' : '#211e30');
    for (const x of [-1.2, 1.2]) {
      g.cyl(x, .04, -7.25, .22, .06, '#241c29');
      g.cyl(x, .1, -7.25, .025, 1.42, '#b0b4bb');
      g.cyl(x, 1.49, -7.25, .073, .22, '#73707d');
      cols.push([x, -7.25, .19, .19]);
    }
    neon(G, 'LIVE ROOM', 0, 2.9, -8.48, 3, .56, blue, { bg: wall, ink: blue, glow: .8 });
    box(0, -4.8, 3.5, 1.2, 1, '#242531');
    g.box(0, 1.02, -4.8, 3.62, .08, 1.27, '#494153');
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * .21;
      g.box(x, 1.068, -4.66, .026, .025, .6, '#1a1624');
      g.box(x, 1.1, -4.84 + i % 4 * .12, .14, .05, .085, '#d4c8bd');
      g.box(x, 1.09, -5.2, .13, .046, .17, i % 4 ? blue : pink, { glow: 1 });
    }
    G.add(g.mesh()); Gfx.adopt(G);
    const P = addPlace({ ...q, w, d, G, cols, B: { staff: [], mark: [0, .4] }, shop: 1, npcs: [] });
    const p = L2W(P, 0, -3.3);
    site = { k: 'studio', name: 'Heavy Rotation Studio', d: 'Create and save beats at the mixing desk.', x: p.x, y: P.y, z: p.z, ry: P.ry,
      b: '♫', bg: pink, fg: wall, P };
  });
  INTER.push((add, a, mode) => {
    if (mode === 'street' && atDesk()) add(site.x, site.z, 2.3, 'Create a beat at Heavy Rotation', () => desk(), -.8);
  });
  const pins = cityPins, cat = MapV.cat, places = DevUI.places;
  cityPins = all => site ? pins(all).concat(site) : pins(all);
  MapV.cat = (t, o) => o?.k === 'studio' ? 'shop' : cat(t, o);
  DevUI.places = function () {
    const a = places.call(this);
    if (site && !a.some(q => q.n === site.name)) a.push({ c: 'Games and food', n: site.name, s: site.d, x: site.x, z: site.z, a: site.ry, f: 'heavy rotation studio music beats recording' });
    return a;
  };
  return { desk, atDesk, stop, leave, resume, again, get site() { return site; } };
})();
