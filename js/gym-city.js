/* gym-city.js: the weight bench outside Cecil B. Moore Hoops on the 1:1 map, and what strength saves (Game.save.gym).
   Lifting, dunks and backboards that break are js/dunk.js; the shootout itself is played at the Hoops stamp spot. See docs/minigames.md. */
'use strict';
const GymCity = (() => {
  const XP = 10;
  Ride.FIELDS.gym = v => Object.fromEntries(['xp', 'reps', 'dunks', 'broke'].map(k => [k, Number.isSafeInteger(v?.[k]) && v[k] > 0 ? v[k] : 0]));
  function bench() {
    const g = new GB(), R = Math.PI / 2; g.box(0, .45, .55, .34, .1, 1.5, '#23262b'); for (const z of [0, 1.1]) { g.bx(0, 0, z, .08, .42, .08, '#c8202a'); g.bx(0, 0, z, .6, .05, .08, '#c8202a'); }
    for (const x of [-.6, .6]) { g.bx(x, 0, -.2, .08, 1.15, .08, '#c8202a'); g.bx(x, 0, -.2, .1, .05, .7, '#c8202a'); g.box(x, 1.12, -.12, .08, .05, .16, '#c8202a'); } g.add('cyl', 0, 1.17, -.1, .02, 2.15, .02, '#c8ccd0', { rz: R }); for (const s of [-1, 1]) for (const [i, c] of ['#9d2235', '#24508a'].entries()) g.add('cyl24', s * (.8 + i * .07), 1.17, -.1, .225, .055, .225, c, { rz: R });
    const m = g.mesh(MAT.vc); m.position.z = -.3; return m;
  }
  function lift() {
    if (MiniHost.on || UI.fading || FriendKit.open()) return;
    Mini.run('lift', 'The bench outside Cecil B. Moore Hoops', st => { if (st) { Skills.award(XP); if (Game.save.track === 'bench') Game.save.track = null; } Ride.store(); });
  }
  function init() {
    Game.save.gym = Ride.FIELDS.gym(Game.save.gym);
    const h = Quests.by.temple;
    Quests.add({ id: 'bench', kind: 'game', n: 'The weight bench', area: h.area || 'Temple University', say: 'Bench press', act: 'Lift weights', x: h.x + 9, z: h.z + 6, plain: 1, over: () => false, hint: () => Gym.words().replace(/<[^>]+>/g, ''),
      build: q => ({ m: [bench()], cols: [{ x: q.spot.x, z: q.spot.z, w: 1, d: .9, a: q.spot.a, y: 0 }] }), run: lift });
    const set = l => () => { Gym.rec().xp = Gym.total(l); Ride.store(); };
    DevUI.add('you', function () { return this.h('Strength', `${Gym.strength()} of ${Gym.TOP}`) + this.seg([this.b('Untrained', set(1)), this.b('Can break a backboard', set(Gym.BREAK)), this.b('Full strength', set(Gym.TOP)), this.b('The bench', () => { this.close(); Quests.go('bench'); })]); });
  }
  return { init, update() {}, lift };
})();
SideStories.parts.push(GymCity);
