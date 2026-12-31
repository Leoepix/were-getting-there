/* panic.js: running away from somebody with a knife or a gun. Whoever sees it runs, whoever is next to somebody who runs does too,
   and nobody stops before they are a good way off. Panic.me is the player after an attack, the knife attackers are in Knife.L (street-drama.js).
   Buses don't stop where people are running from the player (Hail in play.js). Run node --test raw/rig/panic.test.cjs. */
'use strict';
const Panic = {
  SEE: 18.2, STOP: 58.5, GUN: 3, NEXT: 6, LAST: 14, me: null, armed: 0, t: 0,
  CRY: ['AAAAAAH!', 'AAAHHH!', 'RUN!', 'OH MY GOD!', 'HELP!', 'THEY’VE GOT A KNIFE!', 'CALL 911!', 'NOOOO!', 'MOVE! MOVE!', 'GET AWAY!', 'EEEEEK!'],
  SHOT: ['AAAAAAH!', 'GUN! GUN!', 'RUN!', 'OH MY GOD!', 'GET DOWN!', 'CALL 911!', 'THEY’RE SHOOTING!', 'MOVE! MOVE!', 'NOOOO!'],
  /* the player hurt somebody, or fired */
  raise(gun) {
    if (Under() || !outside()) return; const w = this.me ||= { me: 1, gun: 0 }; w.t = this.LAST; if (gun) w.gun = 1; if (gun) this.armed = 30; this.look();
  },
  at: w => w.q || (w.me ? Game.P : w.p.rag ? w.p.rag.P[0] : w.p),
  see(w) { return this.SEE * (w.gun ? this.GUN : 1); },
  stop(w) { return w.me || w.q ? this.STOP * (w.gun ? this.GUN : 1) : 1e9; },
  /* can this one be frightened? */
  calm: p => p.r && !p.rag && !p.out && !p.act && !p.remote && !(p.flee > 0) && !p.trip?.T,
  scare(p, w) {
    Object.assign(p, { fear: w, trip: null, st: 0, cross: null, go: 0, via: null, dare: 0, flee: 60, fl: 1, run: rnd(4.2, 5.8), hush: rnd(0, .8), ft: 0 }); this.turn(p);
  },
  /* off along the street, whichever way leads away */
  turn(p) { const q = this.at(p.fear), a = p.r.ang(clamp(p.s, 0, p.r.len)); if ((Math.sin(a) * (q.x - p.x) + Math.cos(a) * (q.z - p.z)) * p.d > 0) p.d *= -1; },
  /* from updatePeds, for everybody who is running */
  run(p, dt) {
    const w = p.fear; if (!w) return; const q = this.at(w), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d > this.stop(w)) { this.over(p); return; }
    if ((p.ft = (p.ft || 0) - dt) < 0) { p.ft = 1.5; if (d < 40 && !p.joining) this.turn(p); }
  },
  over(p) { p.fear = null; p.flee = p.fl = p.run = 0; p.ck = 0; },
  /* the same for another player in the room, q: w.q is whom they run from */
  others: new Map(),
  other(q, gun) { let w = this.others.get(q.id); if (!w || w.q !== q) this.others.set(q.id, w = { q, gun: 0 }); w.t = this.LAST; if (gun) w.gun = 1; this.look(w); },
  /* everybody close enough to see it */
  look(w = this.me) { if (!w) return; const P = this.at(w), r = this.see(w); for (const p of Peds.a) if (this.calm(p) && Math.hypot(p.x - P.x, p.z - P.z) < r && Math.abs(p.y - P.y) < 6) this.scare(p, w); },
  /* still going on? Once it is over nobody new starts running. */
  live(w) { if (w.me || w.q) return w.t > 0; const e = Knife.of(w.p); return !!e && !e.over && e.phase !== 'held'; },
  /* and whoever is beside somebody who runs, as long as the danger is anywhere near */
  spread() {
    const L = Peds.a.filter(p => p.r && !p.rag && p.flee > 0 && p.fear && this.live(p.fear)); if (!L.length) return;
    for (const p of Peds.a) if (this.calm(p)) for (const q of L) if (Math.abs(q.x - p.x) < this.NEXT && Math.abs(q.z - p.z) < this.NEXT) { const o = this.at(q.fear); if (Math.hypot(o.x - p.x, o.z - p.z) < 2.2 * this.see(q.fear)) { this.scare(p, q.fear); break; } }
  },
  update(dt) {
    if (this.armed > 0) this.armed -= dt; const w = this.me; if (w && (w.t -= dt) <= 0) this.me = null; for (const [id, o] of this.others) if ((o.t -= dt) <= 0) this.others.delete(id);
    if ((this.t -= dt) > 0) return; this.t = .25; this.look(); for (const o of this.others.values()) this.look(o); this.spread();
  },
  /* are people running from the player here? */
  here(x, z) { const w = this.me; return !!w && Math.hypot(Game.P.x - x, Game.P.z - z) < this.see(w) + 16 && Peds.a.some(p => p.fear === w && p.r); },
  /* how much further the police make the player out: a gunman is hard to miss */
  sight() { return this.armed > 0 ? 1.8 : 1; }
};
{
  const shot = Law.shot; Law.shot = function () { if (!Knife.live()) Panic.raise(1); return shot.call(this); };
  const hurt = Folk.hurt; Folk.hurt = function (p, dmg, d, f, part, down, remote) {
    const mine = !remote && !Game.veh && p.r && !p.rag, armed = Knife.of(p); const r = hurt.apply(this, arguments); if (mine && !armed) Panic.raise(!!GUN[Game.arms()[Game.wpn]]); return r;
  };
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode === 'street') Panic.update(dt); };
  /* a bus drives on past a stop where people run from you, and one that stands there shuts its doors */
  const hail = Hail.update; Hail.update = function (dt) {
    if (Panic.me) for (const h of this.a) if (h.T && (h.ph === 'in' || h.ph === 'dock') && Panic.here(h.p.x, h.p.z)) {
      if (h.ph === 'dock') { h.t = Math.min(h.t, 0); continue; } h.ph = 'out'; ledText(h.T.car.parts, 'NOT STOPPING'); if (Math.hypot(h.p.x - Game.P.x, h.p.z - Game.P.z) < 40) Snd.play('honk');
    }
    return hail.call(this, dt);
  };
}
