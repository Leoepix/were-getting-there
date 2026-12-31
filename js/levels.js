/* Player XP comes from permanent progress. One high-water mark per activity
   keeps replays, reloads and mission resets from paying for the same win. */
'use strict';
const Levels = (() => {
  const fresh = () => ({ xp: 0, best: {} });
  SAVE0_EXTRA.levels = fresh();
  Game.save.levels = fresh();
  const points = { stamp: 40, star: 10, quest: 75, landmark: 25, boss: 120, finale: 250 };
  let pending = false;
  const rules = () => typeof Live === 'undefined' ? null : Live.rules; // js/live-rules.js

  function progress(xp = Game.save.levels?.xp || 0) {
    // Level 2 costs 100 XP. Each following level costs another 25 XP.
    // After k promotions the player has spent 25 * k * (k + 7) / 2.
    const k = Math.floor((Math.sqrt(49 + 8 * xp / 25) - 7) / 2);
    return { level: k + 1, xp, current: xp - 25 * k * (k + 7) / 2, target: 100 + 25 * k };
  }

  function update(credit = true, notify = true) {
    const S = Game.save;
    if (!Number.isSafeInteger(S.levels?.xp) || S.levels.xp < 0 ||
        !S.levels.best || typeof S.levels.best !== 'object' || Array.isArray(S.levels.best)) S.levels = fresh();
    const rec = S.levels, before = rec.xp;
    function award(id, value, tier = 1) {
      const had = rec.best[id] || 0;
      if (!Number.isInteger(tier) || tier <= had || tier > 3) return;
      rec.best[id] = tier;
      if (credit && notify && (id.startsWith('friend:') || id.startsWith('artist:'))) {
        Game.awardPrint?.();
      }
      if (credit) rec.xp += (rules()?.xp(id) ?? value) * (tier - had); // js/live-rules.js
    }

    // Iterate the game's catalogues so stray keys in older saves never earn XP.
    for (const h of HUBS) if (S.stamps?.[h.id]) award('stamp:' + h.id, points.stamp);
    for (const s of SIGHTS) if (S.photos?.[s.id]) award('photo:' + s.id, points.star);
    for (const id in FRIENDS) if (S.q?.[id] >= 99) award('friend:' + id, points.quest);
    for (const id of ['meek', 'uzi']) if (S.ms?.[id] >= 9) award('artist:' + id, points.quest);
    if (typeof INN !== 'undefined') {
      for (const id in INN) if (S.s85?.inn?.[id]?.sig) award('landmark:' + id, points.landmark);
    }
    for (const id in BOSSKEY) if (S.bosses?.includes(id)) award('boss:' + id, points.boss);
    for (const id in LTS) if (S.s8?.lt?.includes(id)) award('lt:' + id, points.boss);
    if (S.guest?.wins > 0) award('guest', points.boss);
    if (S.s8?.shell) award('shell', points.boss);
    if (S.s8?.end || S.done) award('finale', points.finale);
    for (const id in MGS) {
      const score = S.best?.[id], stars = MGS[id].star;
      if (Number.isFinite(score) && Array.isArray(stars)) award('game:' + id, points.star, stars.filter(n => score >= n).length);
    }
    // Jobs played as minigames already earn their stars above.
    for (const id in JOB85) if (!JOB85[id].mg) award('job:' + id, points.star, S.s85?.jobs?.[id]?.b || 0);
    for (const id in SHIFTS) award('shift:' + id, points.star, S.six?.sh?.[id]?.b || 0);
    for (const r of RACES) award('race:' + r.id, points.star, S.races?.[r.id]?.m || 0);
    if (notify && rec.xp > before && progress().level > progress(before).level) pending = true;
  }

  // Backfill existing saves silently. Most completions save immediately, but
  // a new best in a minigame can go straight into a replay without a save.
  const begin = Game.begin, store = Game.store, finish = Mini.finish;
  Game.begin = function (cont) {
    pending = false;
    begin.call(this, cont);
    update(true, false);
  };
  Game.store = function () {
    if (!Dev.on && !this.noSave) update();
    return store.call(this);
  };
  Mini.finish = function () {
    finish.call(this);
    if (!Dev.on) update();
  };

  // Keeping a dev session can write directly to localStorage on unload.
  // Mark those wins as seen before either exit path persists the save.
  function keepDevProgress() { if (Dev.on && Dev.data.keep) update(false, false); }
  const toggle = Dev.toggle;
  Dev.toggle = function () { keepDevProgress(); return toggle.call(this); };
  addEventListener('beforeunload', keepDevProgress, true);

  // The result card would cover the toast. Wait for play to resume.
  const step = Game.step;
  Game.step = function (dt) {
    step.call(this, dt);
    if (pending && this.playing() && !UI.fading && !document.hidden) {
      pending = false;
      const p = progress();
      UI.toast('Level ' + p.level, p.xp + ' XP total · ' + (p.target - p.current) + ' XP to level ' + (p.level + 1), 3.5);
    }
  };

  const overview = Loadout.overview;
  Loadout.overview = function () {
    const p = progress();
    const row = `<details class="levels">
      <summary title="How to earn XP"><b>Level ${p.level}</b><i aria-hidden="true"><u style="width:${100 * p.current / p.target}%"></u></i><span>${p.current} / ${p.target} XP</span></summary>
      <div><strong>${p.xp} XP total</strong> · ${p.target - p.current} XP to level ${p.level + 1}<br>
        ${rules() ? 'Fights, gun skills, stamps, friend quests, jobs and races give XP. Your level opens the bosses: the first waits on the El at level 3.' : `Earn ${points.star} XP per new photo, star or race medal, ${points.stamp} per stamp and ${points.quest} per friend or artist quest.
        Complete a landmark activity for ${points.landmark} XP. First wins over bosses and lieutenants earn ${points.boss} XP. The finale earns ${points.finale}.`}
        ${Dev.on ? 'XP is paused in dev mode.' : ''}</div>
    </details>`;
    return overview.call(this).replace('</header>', '</header>' + row);
  };
  return { progress };
})();
