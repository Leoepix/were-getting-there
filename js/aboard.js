/* aboard.js: the street goes on while you ride a bus or trolley. On board, Game.P is a place inside the vehicle, so everything that asks where you are would look
   beside City Hall. Aboard.with lends it the place on the street for as long as a call takes, and Aboard.run ticks what otherwise only runs on foot:
   falling bodies, panic, attacks, police and people who shoot back. Nobody aims at you in there. Run node --test raw/rig/aboard.test.cjs. */
'use strict';
const Aboard = {
  P: null,
  on: () => Game.mode === 'train' && !!Game.T?.line.street && !W.deep && !(W.ug > .5) && !Combat.on && !Final.on,
  /* where the ride is, on the street */
  at() { const p = EYE.p, l = Game.T.line; return { ...Game.P, x: p.x, z: p.z, y: groundY(p.x, p.z, l.y(clamp(Game.T.s, 0, l.len)) + .6), kx: 0, kz: 0, vy: 0 }; },
  with(f) { if (this.P || !this.on()) return f(); const P = Game.P; Game.P = this.P = this.at(); try { return f(); } finally { Game.P = P; this.P = null; } },
  run(dt) {
    this.with(() => {
      const P = Game.P; Chase.begin(); Phys.tick(dt); Impact.tick(dt); Boom.tick(dt); if (Net.guest) return;
      Panic.update(dt); Owners.tick(dt); Knife.update(dt, P); Posse.update(dt, P); Shooting.update(dt, P);
    });
  }
};
{
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (Aboard.on() && !UI.open && dt > 0) { try { Aboard.run(Math.min(dt, .1)); } catch (err) { console.error(err); Knife.clear(); Posse.wipe(); } } };
  const peds = updatePeds; updatePeds = function (...a) { return Aboard.with(() => peds.apply(this, a)); };
  /* the cheats that need the street around you */
  const force = Knife.force; Knife.force = function (P, ...a) { return Aboard.with(() => force.call(this, Aboard.P || P, ...a)); };
}
