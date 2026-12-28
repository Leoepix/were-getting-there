/* Permanent, unique passport credits. Existing saves need no migration:
   each entry is derived from already persisted game records. */
'use strict';
const PassportProgress = (() => {
  const thresholds = { L: 4, B: 7, G: 10, P: 13, M: 16 };
  const missing = S => Object.keys(FRIENDS).filter(id => !(S.q?.[id] >= 99));
  function entries(S) {
    const a = [], add = (id, name, kind) => a.push({ id, name, kind });
    for (const h of HUBS) if (S.stamps?.[h.id]) add('hub:' + h.id, h.name, 'Hub');
    for (const p of SIGHTS) if (S.photos?.[p.id]) add('photo:' + p.id, p.name, 'Photo');
    for (const id in FRIENDS) if (S.q?.[id] >= 99) add('friend:' + id, FRIENDS[id].name, 'Friend quest');
    for (const id of ['meek', 'uzi']) if (S.ms?.[id] >= 9) add('artist:' + id, id === 'meek' ? 'Meek' : 'Uzi', 'Artist quest');
    for (const id in INN) if (S.s85?.inn?.[id]?.sig) add('landmark:' + id, INN[id].n, 'Landmark');
    // Hub games earn their own location stamp. Separate games earn one
    // credit on their first medal, not another credit for every replay.
    const hubGames = new Set(HUBS.map(h => h.mini));
    const jobGames = new Set(Object.values(JOB85).map(j => j.mg));
    for (const id in MGS) if (!hubGames.has(id) && !jobGames.has(id) &&
      Number.isFinite(S.best?.[id]) && S.best[id] >= MGS[id].star?.[0])
      add('game:' + id, MGS[id].title, 'Minigame');
    for (const id in JOB85) {
      const j = JOB85[id], score = S.best?.[j.mg];
      if (j.mg ? !hubGames.has(j.mg) && Number.isFinite(score) && score >= MGS[j.mg]?.star?.[0] : S.s85?.jobs?.[id]?.b > 0)
        add('job:' + id, j.n, 'Job');
    }
    for (const id in SHIFTS) if (S.six?.sh?.[id]?.b > 0) add('shift:' + id, SHIFTS[id].n, 'Driving shift');
    for (const r of RACES) if (S.races?.[r.id]?.m > 0) add('race:' + r.id, r.n, 'Race');
    for (const [id, name] of [['local','Neighborhood rookie'], ['rush','Cross-town rush'], ['round','Dinner rush']]) if (S.courier?.done?.[id] === true) add('courier:' + id, name, 'Courier quest');
    if (S.stats?.del > 0) add('delivery', 'First delivery', 'Delivery');
    return a;
  }
  const count = S => entries(S).length;
  function lineReady(id, S) {
    if (!(id in thresholds)) return false;
    const hubs = HUBS.filter(h => h.l === id);
    return count(S) >= thresholds[id] || (hubs.length > 0 && hubs.every(h => S.stamps?.[h.id]));
  }
  const keys = S => Object.values(LBOSS).filter(id => S.bosses?.includes(id)).length +
    Object.keys(LTS).filter(id => S.s8?.lt?.includes(id)).length;
  const ready = S => keys(S) === 11 && missing(S).length === 0;
  return { entries, count, missing, lineReady, thresholds, keys, ready };
})();
