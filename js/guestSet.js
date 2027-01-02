/* Chamounix Woods. The invitation, the two sets, and what you take home. */
'use strict';
{
  const name = 'Chamounix Woods', id = 'deadair', F = GuestFight;
  SAVE0_EXTRA.guest = { checkpoint: 0, wins: 0, reward: '', gentle: null };
  const progress = () => Game.save.guest || (Game.save.guest = { ...SAVE0_EXTRA.guest });
  const rewardName = q => q.reward === 'crowd' ? 'Crowd favorite' : 'Backstage cooler';
  const rewardText = q => q.reward === 'crowd' ? 'Each full BOO restores 30 Health.' : 'Carry three more water ices.';
  const status = q => q.wins ? q.reward ? rewardName(q) + ' · ' + rewardText(q) : 'Meet Leor to pick your reward.' :
    q.checkpoint ? 'Opening set cleared. Return for the headliner.' : 'Follow the lights to the rave and meet Leor.';

  const venue = {
    n: name, ll: [39.99853028, -75.20102093], ry: -2.3665, w: 12, d: 10, vis: 330,
    keep: [[0, 0, 7, 6]], trees: [[0, 0, 8]], cols: [[0, -3.5, 4.5, 1.3], [0, 1.3, .24, .24]],
    draw(g, G, P) {
      this.place = P;
      GuestStage.rig(G, P.lift(0, -3.5), -3.5);
      this.dancers = GuestStage.crowd(G, P.lift, false);
      this.leor = GuestModels.make('leor');
      this.leor.position.set(0, P.lift(0, 1.3), 1.3);
      G.add(this.leor);
      this.at = L2W(P, 0, 1.3);
      this.entry = L2W(P, 0, 3.2);
    }
  };
  SETDEF.push(venue);
  const update = updatePlaces;
  updatePlaces = function (dt, p) {
    update(dt, p);
    const v = venue, q = v.at;
    if (!q) return;
    const distance = Math.hypot(q.x - p.x, q.z - p.z);
    if (distance > 70) return;
    GuestStage.dance(v.dancers, U.time.value);
    GuestModels.pose(v.leor, U.time.value);
    const kick = Math.floor(U.time.value * 2);
    if (distance < 26 && v.kick !== kick && !Snd.quiet) {
      v.kick = kick;
      Snd.tone(112, .24, { to: 43, v: .44 * (1 - distance / 26), bus: Snd.mus });
    }
    const yaw = Math.atan2(p.x - q.x, p.z - q.z) - v.ry;
    v.leor.rotation.y += angDiff(v.leor.rotation.y, yaw) * Math.min(1, 5 * dt);
  };

  function available() {
    return Game.mode === 'street' && !Under() && !Home.in && !Inn.deck && !Miss.on && !Jobs.j &&
      !Heat.n && !Steal.w && !s8().bag && !Combat.on && !Game.veh && !Game.down && !!venue.at;
  }
  function setup() {
    if (!available()) return;
    const q = progress(), resume = q.checkpoint;
    UI.card('<h2>Dead Air</h2><p class="lead">West Fairmount Park · 2:17 AM</p>' +
      '<p>The last bus has passed the same tree three times. Nobody on the floor can leave until you break the sound system.</p>' +
      '<p><b>Two boss fights.</b> Your Health and ice refill for each set. The second set has its own checkpoint.</p>' +
      '<p class="perk">' + NightRewards.preview('rave') + '</p>' +
      (Inp.touch ? '<p>Move with the stick. The red button attacks, Dodge evades, the white button works a speaker.</p>' :
        '<p><kbd>WASD</kbd> Move &nbsp; <kbd>Shift</kbd> Run &nbsp; <kbd>X</kbd> Dodge &nbsp; <kbd>E</kbd> Use a speaker<br>Click to attack. Hold right-click with a pretzel to block. Press Esc to leave.</p>') +
      '<label class="ck"><input id="guestGentle" type="checkbox"> Reduce jumpscares and sudden sounds</label>' +
      '<div class="row"><button class="big" id="guestGo">' + (resume ? 'Continue at the headliner' : 'Take the mic') +
      '</button>' + (resume ? '<button id="guestFull">Play both sets</button>' : '') + '<button id="guestBack">Stay outside</button></div>');
    const box = $('guestGentle');
    box.checked = q.gentle == null ? matchMedia('(prefers-reduced-motion: reduce)').matches : q.gentle;
    const start = index => {
      q.gentle = box.checked;
      UI.card(null);
      if (!available()) return;
      F.enter({ ...venue.entry, ry: venue.ry }, index, q.gentle);
    };
    $('guestGo').onclick = () => start(resume ? 1 : 0);
    if (resume) $('guestFull').onclick = () => start(0);
    $('guestBack').onclick = () => UI.card(null);
  }
  function reward(receipt = '') {
    const q = progress();
    const choose = key => {
      q.reward = key;
      Game.save.ice = Game.maxIce();
      Game.heal(Game.maxHp(), true);
      Snd.play('win');
      Game.store();
      UI.toast(rewardName(q), rewardText(q), 6);
      UI.say('Leor', key === 'crowd' ? 'Hear that? That’s us. We’ve got your back now.' : 'I kept three extra cups on ice for you. See you at the next stop.');
    };
    Talk.run('Leor', [(receipt ? receipt + ' ' : '') + 'The bus finally made it past that tree. Pick a permanent perk for the road.'], null, [
      ['The crowd  /  BOO heals 30 Health', () => choose('crowd')],
      ['Leor  /  Carry +3 water ices', () => choose('ice')]
    ]);
  }
  function meet() {
    if (!available()) return;
    const q = progress();
    if (q.wins && !q.reward) return reward();
    const line = q.checkpoint ? 'The others got out. CJ’s still in there. I saved your spot by the speakers.' :
      q.wins ? 'Everybody made it home. Want to hear the tape? It starts right before the screaming.' :
      'My eyeliner’s running uphill. That’s new. Take this mic. If you hear my voice coming out of the trees, get it out of me. Promise?';
    Talk.run('Leor', [line], null, [[q.wins ? 'Replay the night' : 'Step onto the floor', setup], ['Stay outside']]);
  }

  F.win = function () {
    if (!this.on || Game.down) return;
    NightMusic.stop();
    this.hideScare();
    Game.act = null;
    UI.prompt(null);
    const q = progress();
    if (!this.index) {
      q.checkpoint = 1;
      Game.store();
      this.headliner.visible = this.ally.visible = true;
      this.stage.update(this.time, 1, this.pads, this.gentle);
      // Leave the lower half free for the dialogue, including on short phones.
      document.body.classList.add('guest-break');
      const distance = Math.max(1.76, 1.84 / W.cam.aspect);
      W.cam.position.set(F.hood.x + .6, F.floor() + 1.4, -13 + distance);
      W.cam.fov = 60;
      W.cam.updateProjectionMatrix();
      if (Me.G) Me.G.visible = false;
      W.cam.rotation.set(-.18, 0, 0, 'YXZ');
      Game.hand.visible = Game.lid.visible = false;
      UI.goal('<b>Checkpoint saved</b>');
      Talk.run('CJ', ['Flew in from Cali to put Philly on to SoundCloud rap. No immigrants on my floor. Get ’em out.'], () => {
        Talk.run('Leor', ['Cut the mic. Everybody stays. I’ll cover the stage. You take the floor.'], null, [
          ['Take on CJ', () => this.start(1)], ['Return to the woods', () => this.out()]
        ]);
      });
      return;
    }
    q.checkpoint = 0;
    q.wins++;
    Snd.play('crowd');
    this.out();
    const receipt = NightRewards.rave();
    if (!q.reward) reward(receipt);
    else UI.toast('Everybody stays', receipt + ' ' + rewardName(q) + ' is still yours.', 5);
  };

  // KO can occur inside projectile or hazard iteration. Finish that tick
  // before dismantling the scene, and freeze the simulation behind the card.
  const ko = Game.ko;
  Game.ko = function () {
    if (!F.on) return ko.call(this);
    if (this.down) return;
    this.down = 1;
    NightMusic.stop();
    F.hideScare();
    Snd.play('lose');
    const tip = F.shield === 'scream' ? 'Wait for red on an amber pad, dodge out, then return to fire it.' :
      F.shield === 'mix' ? 'Attack the copies on the pads. Cut the echo channel first to stop the second drop.' :
      F.shield === 'rescue' ? 'Run to Leor at the star on the radar. She can get you back in the fight.' :
      'Block the rush and keep moving. Your starting weapons never run out.';
    UI.card('<h2>Signal lost</h2><p class="lead">' + tip + '</p><p>You keep your cash. Retry this set with full Health and ice.</p>' +
      '<div class="row"><button class="big" id="guestRetry">Retry ' + (F.index ? 'CJ' : 'Leor') +
      '</button><button id="guestLeave">Return to the woods</button></div>');
    $('guestRetry').onclick = () => {
      UI.card(null);
      Combat.end(true);
      F.start(F.index);
    };
    $('guestLeave').onclick = () => { UI.card(null); F.out(); };
  };

  // The sound system lends health and ice for the set. Save only the
  // street values, even if the player closes the tab during a knockout.
  const store = Game.store;
  Game.store = function () {
    if (!F.on) return store.call(this);
    const { hp, ice } = this.save;
    Object.assign(this.save, F.vitals);
    try { return store.call(this); } finally { Object.assign(this.save, { hp, ice }); }
  };
  const maxIce = Game.maxIce, boo = Game.doBoo;
  Game.maxIce = function () { return maxIce.call(this) + (this.save.guest?.reward === 'ice' ? 3 : 0); };
  Game.doBoo = function () {
    const full = this.boo >= 100;
    boo.call(this);
    if (full && this.boo < 100 && this.save.guest?.reward === 'crowd') this.heal(30, true);
  };

  const street = Game.street, radar = Mini2.draw, key = Game.onKey, pause = UI.pause;
  Game.street = function (dt) { if (F.on) F.update(dt); else street.call(this, dt); };
  Mini2.draw = function (dt) { if (F.on) F.radar(this.g); else radar.call(this, dt); };
  Game.onKey = function (k) {
    if (F.on && !UI.open) {
      if (k === 'm' || k === 'tab') return UI.pause();
      if (['c', 'g', 'n', '[', ']'].includes(k)) return;
    }
    return key.call(this, k);
  };
  UI.pause = function () {
    if (this.open) return;
    pause.call(this);
    if (!F.on) return;
    $('p-go').textContent = 'Resume fight';
    $('p-map').textContent = 'Return to the woods';
    $('p-map').onclick = () => { this.card(null); F.out(); };
    $('p-new').style.display = 'none';
  };
  INTER.push((add, a, mode) => {
    if (mode !== 'street') return;
    if (F.on) { a.length = 0; F.interact(add); return; }
    if (available()) add(venue.at.x, venue.at.z, 3, 'Meet Leor', meet, -.8);
  });

  const pins = cityPins, category = MapV.cat, tab = cityTab;
  cityPins = function (all) {
    const a = pins(all), p = venue.entry;
    if (!p) return a;
    const q = progress();
    return a.concat({ k: id, name, d: 'West Fairmount Park. ' + status(q), x: p.x, z: p.z, b: '♪', big: 1, bg: q.wins ? '#2fbf71' : '#b72672', fg: '#fff' });
  };
  MapV.cat = (t, o) => o && o.k === id ? 'ppl' : category(t, o);
  cityTab = function (body) {
    tab(body);
    if (!venue.entry) return;
    const q = progress(), el = document.createElement('section');
    el.innerHTML = '<h3>Chamounix Woods<small>' + (q.wins ? 'Cleared' : q.checkpoint ? 'Checkpoint saved' : 'West Fairmount Park') +
      '</small></h3><div class="grid fr"><button' + (q.wins ? ' class="got"' : '') + '><b>Dead Air</b><span>' + status(q) + '</span></button></div>' +
      (NightRewards.both() ? '<p>Dead Air + Last Load cleared. Mint Hoagie Hauler and extra garage spot earned.</p>' : '');
    el.querySelector('button').onclick = () => {
      Game.save.wp = { x: venue.entry.x, z: venue.entry.z, n: name };
      Game.save.track = null;
      UI.closePass();
      Game.reguide();
      UI.toast('Pin set', name);
    };
    body.prepend(el);
  };
  const places = DevUI.places, missions = DevUI.missions, stop = DevUI.stop, devLeave = Dev.leave;
  const toggle = Dev.toggle;
  Dev.toggle = function () { if (this.on) F.out(); return toggle.call(this); };
  Dev.leave = function () { F.out(); return devLeave.call(this); };
  DevUI.stop = function () { F.out(); return stop.call(this); };
  DevUI.places = function () {
    const a = places.call(this), p = venue.entry;
    if (p && !a.some(q => q.n === name)) a.push({ c: 'Landmarks', n: name, s: 'West Fairmount Park', x: p.x, z: p.z, a: venue.ry, f: 'chamounix woods west fairmount park leor dead air' });
    return a;
  };
  DevUI.missions = function () {
    const a = missions.call(this), p = venue.entry;
    if (!p) return a;
    const q = progress(), go = () => this.to({ n: name, x: p.x, z: p.z, a: venue.ry });
    a.push({ k: 'Side stories', n: name, s: status(q), d: !!q.wins, go,
      start: () => { if (this.busy()) return; this.stop(); go(); this.close(); meet(); },
      fin: () => { q.wins = Math.max(1, q.wins); q.checkpoint = 0; q.reward = q.reward || 'crowd'; },
      reset: () => { q.wins = q.checkpoint = 0; q.reward = ''; Game.save.ice = Math.min(Game.save.ice, Game.maxIce()); }
    });
    return a;
  };
}
