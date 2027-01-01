/* Career. Promotions give a limited pool of upgrades. A single keepsake from
   a finished quest can be worn alongside them. Nothing here spends cash. */
'use strict';
const Career = (() => {
  const paths = {
    stamina: ['Stamina', '+5 max health', 4],
    cooler: ['Cooler', '+1 water ice capacity', 2],
    trade: ['Trade', '+4% pay and prizes', 4],
    firstAid: ['First aid', '+10% healing', 2]
  };
  const cap = Object.values(paths).reduce((n, a) => n + a[2], 0);
  const fresh = () => ({ stamina: 0, cooler: 0, trade: 0, firstAid: 0, worn: '', earned: [] });
  SAVE0_EXTRA.career = fresh();
  Game.save.career = fresh();
  const state = () => Game.save.career || (Game.save.career = fresh());

  // Source, keepsake and effect. The saved inventory only contains IDs.
  const gifts = {
    theo:    ['Steel rivet',       { hp: 10 }],
    isaac:   ['Blue fare token',   { pay: 5 }],
    james:   ['Lucky mitt',        { hp: 5, heal: 10 }],
    luca:    ['Gold fader',        { pay: 8 }],
    lyle:    ['Bus pass sleeve',   { ice: 1, pay: 2 }],
    dox:     ['Canal mixtape',     { hp: 5, pay: 4 }],
    jameo:   ['Cypher mic',        { heal: 10, pay: 4 }],
    leo:     ['Pressed oak leaf',  { heal: 20 }],
    gabe:    ['Pocket med kit',    { heal: 25 }],
    bryce:   ['Watch patch',       { hp: 15 }],
    trey:    ['Sketchbook',        { ice: 1, heal: 5 }],
    charlie: ['Coat button',       { hp: 5, ice: 1 }],
    meek:    ['Tour lanyard',      { pay: 6, heal: 5 }],
    uzi:     ['Star pin',          { hp: 5, heal: 15 }],
    friendscentral: ['Library card',  { heal: 15, pay: 2 }],
    manayunk:       ['Spare key',     { ice: 1 }],
    velvet:         ['Brass pendant', { hp: 10, pay: 2 }],
    pulse:          ['Neon token',    { ice: 1, pay: 4 }]
  };
  const source = id => FRIENDS[id]?.name || INN[id]?.n || CAST[id].name;
  const finished = (id, s) => FRIENDS[id] ? s.q?.[id] >= 99 :
    INN[id] ? s.s85?.inn?.[id]?.sig : s.ms?.[id] >= 9;
  const bonuses = effect => [
    effect.hp && '+' + effect.hp + ' health', effect.ice && '+' + effect.ice + ' ice',
    effect.heal && '+' + effect.heal + '% healing', effect.pay && '+' + effect.pay + '% pay'
  ].filter(Boolean).join(' · ');
  let nextGift = '';
  function collect(announce) {
    const c = state();
    for (const id in gifts) if (finished(id, Game.save) && !c.earned.includes(id)) {
      c.earned.push(id);
      if (announce) nextGift = gifts[id][0];
    }
  }
  const budget = () => Math.min(cap, Levels.progress().level - 1);
  const available = () => budget() - Object.keys(paths).reduce((n, k) => n + state()[k], 0);

  // Backfill missing keepsakes and keep old or malformed saves playable.
  function load() {
    const c = state();
    let left = budget();
    for (const k in paths) {
      if (!Number.isInteger(c[k]) || c[k] < 0) c[k] = 0;
      c[k] = Math.min(left, paths[k][2], c[k]);
      left -= c[k];
    }
    const had = Array.isArray(c.earned) ? c.earned : [];
    c.earned = Object.keys(gifts).filter(k => had.includes(k));
    if (!c.earned.includes(c.worn)) c.worn = '';
    collect(false);
  }
  const begin = Game.begin, store = Game.store, step = Game.step;
  Game.begin = function (...args) {
    nextGift = '';
    const result = begin.apply(this, args);
    load();
    return result;
  };
  Game.store = function (...args) {
    if (!Dev.on && !this.noSave) collect(true);
    return store.apply(this, args);
  };
  Game.step = function (dt) {
    step.call(this, dt);
    if (nextGift && this.playing() && !UI.fading && !document.hidden) {
      UI.toast('Quest item · ' + nextGift, 'Equip it in Career on your phone.', 4);
      nextGift = '';
    }
  };

  const bonus = k => gifts[state().worn]?.[1][k] || 0;
  const rate = () => Math.min(36, (Levels.progress().level - 1) * 3) + state().trade * 4 + bonus('pay');
  const health = Game.maxHp, ice = Game.maxIce, heal = Game.heal;
  Game.maxHp = function () { return health.call(this) + (state().stamina || 0) * 5 + bonus('hp'); };
  Game.maxIce = function () { return ice.call(this) + (state().cooler || 0) + bonus('ice'); };
  Game.heal = function (n, q) {
    const pct = (state().firstAid || 0) * 10 + bonus('heal');
    return heal.call(this, n > 0 ? n + Math.round(n * pct / 100) : n, q);
  };
  function change(kind, id) {
    const c = state();
    if (kind === 'train' && Object.hasOwn(paths, id) && c[id] < paths[id][2] && available() > 0) c[id]++;
    else if (kind === 'reset') for (const k in paths) c[k] = 0;
    else if (kind === 'equip' && c.earned.includes(id)) c.worn = c.worn === id ? '' : id;
    else return false;
    // Repeated swaps never refill the player.
    Game.save.hp = Math.min(Game.save.hp, Game.maxHp());
    Game.save.ice = Math.min(Game.save.ice, Game.maxIce());
    UI.hud();
    Snd.play('sel');
    Game.store();
    return true;
  }

  function open(back) {
    const c = state();
    let page = 'train';
    function draw() {
      const p = Levels.progress(), n = available(), used = budget() - n;
      const cards = Object.entries(paths).map(([id, [name, desc, max]]) =>
        `<button data-train="${id}" ${!n || c[id] >= max ? 'disabled' : ''}>
        <b>${name}<em>${c[id]} / ${max}</em></b><span>${desc} per point</span></button>`).join('');
      const gear = Object.keys(gifts).sort((a, b) => +c.earned.includes(b) - +c.earned.includes(a)).map(id => {
        const [name, effect] = gifts[id], have = c.earned.includes(id), on = c.worn === id;
        return `<button data-equip="${id}" aria-pressed="${on}" ${have ? '' : 'disabled'}>
          <b>${name}<em>${on ? 'On' : have ? 'Equip' : 'Locked'}</em></b>
          <span>${bonuses(effect)}</span><small>${have ? 'From' : 'Finish'} ${esc(source(id))}</small></button>`;
      }).join('');
      UI.card(`<article id="career">
        <header><h2>Career</h2>${back ? '<button id="cr-back">Back</button>' : ''}<button id="cr-close">Close</button></header>
        <div class="cr-stat">Level ${p.level} · ${p.xp} XP · +${rate()}% pay</div>
        <div class="cr-tabs"><button data-cr="train" aria-pressed="${page === 'train'}">Training · ${n}</button>
        <button data-cr="equip" aria-pressed="${page === 'equip'}">Quest items · ${c.earned.length}/${Object.keys(gifts).length}</button></div>
        ${page === 'train' ? `<p>${n} point${n === 1 ? '' : 's'} left. ${budget() < cap ? `${p.target - p.current} XP to the next point. Each level through ${cap + 1} adds one point and 3% pay.` : 'All training points earned.'}
          Pay bonuses apply to jobs, deliveries, driving shifts and standard minigame prizes.</p>
          <div class="cr-list">${cards}</div>
          <p>Earn XP from stamps, quests, landmark activities, photos, medals, stars and bosses.</p>
          <button id="cr-reset" ${used ? '' : 'disabled'}>Return ${used} points</button>` :
        `<p>${c.worn ? 'Wearing ' + gifts[c.worn][0] + '. Tap it to remove.' : 'Equip one keepsake for its bonus.'} Complete quests to collect more.</p>
        <div class="cr-list">${gear}</div>`}
        <small>Reducing capacity also removes any excess health or ice.</small>
      </article>`);
      $('cr-close').onclick = () => UI.card(null);
      if (back) $('cr-back').onclick = () => { UI.card(null, false, true); back(); };
      const root = $('career');
      root.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { page = b.dataset.cr; draw(); });
      root.querySelectorAll('[data-train],[data-equip],#cr-reset').forEach(b => b.onclick = () => {
        const y = root.querySelector('.cr-list').scrollTop;
        if (!change(b.id === 'cr-reset' ? 'reset' : page, b.dataset[page])) return;
        draw();
        $('career').querySelector('.cr-list').scrollTop = y;
      });
    }
    draw();
  }
  const overview = Loadout.overview;
  Loadout.overview = function () {
    const n = available();
    const btn = `<button id="cr-open">Career · ${n ? n + ' training point' + (n === 1 ? '' : 's') : 'Quest items'} · +${rate()}% pay</button>`;
    return overview.call(this).replace('</details>', '</details>' + btn);
  };
  const pause = UI.pause;
  UI.pause = function (...args) {
    const result = pause.apply(this, args);
    if ($('cr-open')) $('cr-open').onclick = () => open(() => UI.pause());
    return result;
  };
  return { open, rate, gifts };
})();
