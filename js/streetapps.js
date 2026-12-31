/* streetapps.js — in-game rider aliases and a colour puzzle on fictional pulse boxes. */
'use strict';
const StreetApps = (() => {
  const fresh = () => ({ cards: [], active: '', look: 0, serial: 0 });
  SAVE0_EXTRA.aliases = fresh();
  Game.save.aliases = fresh();
  const book = () => Game.save.aliases || (Game.save.aliases = fresh());
  const card = () => book().cards.find(a => a.id === book().active);
  const rider = () => card()?.name || Net.name || 'You';
  const close = () => UI.card(null);
  function panel(title, html) {
    UI.card(`<article class="street-app" id="street-apps">
      <header><button id="sa-back">Apps</button><h2>` + title + `</h2><button id="sa-close">Close</button></header>
      ` + html + `<p role="status" id="sa-status"></p></article>`);
    $('sa-back').onclick = () => Handset.open();
    $('sa-close').onclick = close;
  }
  // Room renames are an explicit opt-in. Preserve the user's usual name both
  // on disk and in the retry request when the server confirms a temporary name.
  let change;
  const remember = Net.remember;
  Net.remember = function (o) {
    if (change && change.room === this.want && change.name === o.name && performance.now() < change.until) {
      this.want.name = change.original;
      o = { ...o, name: change.original };
      change = null;
    }
    return remember.call(this, o);
  };
  function share(name) {
    if (!Net.id || !Net.modern || !Net.want || !Net.send({ t: 'name', name })) return;
    change = { room: Net.want, name, original: Net.mem.name || '', until: performance.now() + 8000 };
    $('sa-status').textContent = 'Room name requested. Your usual name stays saved.';
  }
  function wear(profile) {
    const b = book();
    if (!b.active) b.look = Game.save.look || 0;
    b.active = profile?.id || '';
    Game.save.look = profile ? profile.look : b.look;
    if (typeof Hero !== 'undefined') Hero.dress(Game.save.look);
    Game.store(); identities();
  }
  const pause = UI.pause;
  UI.pause = function() {
    pause.call(this);
    $('p-look')?.addEventListener('click', () => {
      const a = card();
      if (a) { a.look = Game.save.look; Game.store(); }
    });
  };
  function identities() {
    const a = card(), b = book(), look = LOOKS[Game.save.look] || LOOKS[0];
    panel('Rider IDs', `<div class="alias-card" style="--coat:` + look.shirt + `">
      <span>WGT · ` + (a ? 'Alias' : 'Regular rider') + `</span><strong id="alias-rider"></strong>
      <span>` + esc(look.n) + `</span><code>` + esc(a?.id || 'ORIGINAL') + `</code></div>
      <div class="sa-row" id="alias-choices"></div>
      <p>Change your look and the name on local posts. Online players can see your outfit.</p>
      <form id="alias-form" class="sa-row">
        <input id="alias-name" required maxlength="16" placeholder="Alias" aria-label="Rider alias" autocomplete="off">
        <select id="alias-look" aria-label="Outfit"></select><button class="big">Create & wear</button>
      </form>
      <div id="alias-online" class="sa-row"><button id="alias-share">Use alias in this room</button><button id="alias-usual">Restore room name</button></div>`);
    $('alias-rider').textContent = rider();
    if (a) {
      const remove = document.createElement('button');
      remove.textContent = 'Delete this ID';
      remove.id = 'alias-remove';
      remove.onclick = () => {
        remove.textContent = 'Confirm deletion';
        remove.onclick = () => {
          b.cards.splice(b.cards.indexOf(a),1);
          wear(null);
        };
      };
      $('alias-choices').after(remove);
    }
    const choices = $('alias-choices');
    for (const item of [null, ...b.cards]) {
      const button = document.createElement('button');
      button.textContent = item ? item.name : 'Original';
      button.setAttribute('aria-pressed', (item?.id || '') === b.active);
      button.onclick = () => wear(item);
      choices.append(button);
    }
    LOOKS.forEach((l, i) => $('alias-look').add(new Option(l.n, i)));
    $('alias-look').value = (LOOKS.indexOf(look) + 1) % LOOKS.length;
    $('alias-form').onsubmit = e => {
      e.preventDefault();
      const name = $('alias-name').value.trim();
      if (!/^[\p{L}\p{N} _.'-]{1,16}$/u.test(name) || b.cards.some(c => c.name.toLowerCase() === name.toLowerCase())) {
        $('sa-status').textContent = 'Use a different name with letters, numbers or simple punctuation.'; return;
      }
      const item = { id: 'WGT-' + (++b.serial).toString(36).toUpperCase().padStart(5, '0'), name, look: +$('alias-look').value };
      b.cards.push(item); wear(item);
    };
    $('alias-online').hidden = !Net.id || !Net.modern;
    $('alias-share').disabled = !a;
    $('alias-share').onclick = () => share(a.name);
    $('alias-usual').onclick = () => share(Net.mem.name || 'Rider ' + Net.id);
  }

  function route(site) {
    if (!site) return;
    if (Miss.on || Jobs.j) { $('sa-status').textContent = 'Finish your current job to change routes.'; return; }
    const S = Game.save;
    S.track = S.target = null; S.wp = { x: site.x, z: site.z, n: site.name };
    close(); Game.reguide(); Game.store(); UI.toast('Destination set', site.name, 2);
  }
  function studio() {
    if (Soundstage.atDesk()) { Soundstage.desk(); return; }
    panel('Heavy Rotation', `<p>Head inside the pink studio off Girard. Use the mixing desk between the speakers to build and save a beat.</p>
      <button id="sa-route" class="big">Route to the studio</button><h3>Saved beats</h3><div id="sa-takes"></div>`);
    $('sa-route').onclick = () => route(Soundstage.site);
    const takes = Game.save.beats || [];
    $('sa-takes').textContent = takes.length ? takes.map(t => t.name + ' · ' + t.bpm + ' BPM').join(' / ') : 'Your first studio session awaits.';
  }

  const boxes = new Map();
  /* The box on the wall: a panel with amber lights, and the green ones that come on. */
  function light() {
    const g = new GB(), mesh = new T3.Group();
    g.box(0, 0, 0, .86, .54, .16, '#1b2437');
    for (let i = -1; i <= 1; i++) g.box(i * .22, 0, .11, .15, .31, .08, '#ffad4b', { glow: 1 });
    const idle = g.mesh(MAT.vc, false); mesh.add(idle);
    const lights = new GB();
    for (let i = -1; i <= 1; i++) lights.box(i * .22, 0, .18, .16, .32, .08, '#32ffc1', { glow: 3 });
    const flash = lights.mesh(MAT.vc, false); flash.visible = false; mesh.add(flash); return mesh;
  }
  function mount(P, id, name) {
    const x = Math.min(3.1, P.w * .31), mesh = light(), flash = mesh.children[1];
    mesh.position.set(x, 2.92, .32); P.G.add(mesh);
    const p = L2W(P, x, 1.55);
    boxes.set(id, { id, name, x: p.x, y: P.y, z: p.z, flash, until: 0 });
  }
  PLACEHOOK.push(() => {
    for (const h of HUBS) if (h.P?.shop) mount(h.P, h.id, h.name);
    if (Soundstage.site) mount(Soundstage.site.P, 'studio', Soundstage.site.name);
  });
  function flash(id) {
    const box = boxes.get(id); if (!box?.flash || box.flash.visible) return;
    box.flash.visible = true;
    if (Math.hypot(Game.P.x - box.x, Game.P.z - box.z) < 54) {
      Crowd.alarm(box.x, box.z, 40); Snd.play('alarm');
    }
    const lit = box.flash; setTimeout(() => { lit.visible = false; }, 6500);
  }
  const distance = box => Math.hypot(Game.P.x - box.x, Game.P.y - box.y, Game.P.z - box.z);
  const near = box => !!box.flash && Rebuild.mode() === 'on foot' && !Hero.inside() && !Combat.on && distance(box) < 20;
  function pulse(box) {
    if (!near(box) || box.until > Game.save.stats.time) return;
    // Each tile cycles itself and its neighbour. Every starting layout has
    // a solution within six taps, including the wrap from tile three to one.
    const colors = ['Amber', 'Violet', 'Green'], state = [0, 1, 2].map(() => Math.floor(Math.random() * 3));
    if (state.every(c => c === 2)) state[0] = 1;
    panel('Pulse box', `<h3 id="pulse-location"></h3><p>Hack the lights. Tap a pad to cycle it and the next pad. The last wraps to the first.</p>
      <p>Amber → Violet → Green. Turn all three green to trigger a diversion.</p>
      <div id="pulse-grid"></div>
      <p>It pays 12 seconds of fast feet.</p>`);
    $('pulse-location').textContent = box.name;
    const pads = state.map((_,i) => {
      const b = document.createElement('button');
      b.onclick = () => {
        if (!near(box) || box.until > Game.save.stats.time) return;
        for (const j of [i, (i + 1) % 3]) state[j] = (state[j] + 1) % 3;
        redraw(); Snd.play('ui');
        if (!state.every(c => c === 2)) return;
        box.until = Game.save.stats.time + 40;
        Game.buff.speed = Math.max(Game.buff.speed || 0, 12);
        flash(box.id);
        if (Net.id && Net.world) Net.send({ t: 'pulse', id: box.id });
        close(); UI.toast('Diversion triggered', 'Fast feet for 12 seconds.', 3);
      };
      $('pulse-grid').append(b); return b;
    });
    const redraw = () => pads.forEach((b,i) => { b.textContent = colors[state[i]]; b.dataset.light = state[i]; });
    redraw();
  }
  function scanner() {
    panel('Street hacks', `<p>Look for three amber lights on a food stand that has a game. On foot, use a nearby pulse box to scatter the crowd and earn a boost.</p><div id="pulse-sites"></div>`);
    const range = p => Math.hypot(p.x - Game.P.x, p.z - Game.P.z);
    const all = PhoneCity.food().filter(q => Quests.by[q.id].game).map(q => boxes.get(q.id) || { id: q.id, name: q.n, x: q.x, y: 0, z: q.z, until: 0 });
    for (const box of all.sort((a,b) => range(a) - range(b)).slice(0, 7)) {
      const row = document.createElement('button'), inside = near(box), wait = box.until - Game.save.stats.time;
      row.textContent = box.name + ' · ' + (inside ? wait > 0 ? 'Cooling down' : 'Hack' : 'Follow · ' + PhoneCity.far(range(box)));
      row.disabled = inside && wait > 0;
      row.onclick = () => { if (inside) pulse(box); else { PhoneCity.follow(box.id); close(); } };
      $('pulse-sites').append(row);
    }
  }
  return { studio, identities, scanner, rider, flash, boxes, light };
})();
