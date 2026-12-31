/* fed-up.js: nobody holds up a street for good. FedUp counts how long somebody has stood in front of a car or bus, on foot or in a vehicle. After
   WAIT seconds (a minute for a bus) the driver puts their foot down and whoever is still there goes up in a fireball. Cars ask from updateCars (life.js), buses from
   RightOfWay.bus. In a room cars do the same to everybody near; a bus only to the player whose game it runs in. Run node --test raw/rig/fed-up.test.cjs. */
'use strict';
const FedUp = {
  WAIT: 30, BUS: 60, NEAR: 6.5, told: 0,
  /* how far beyond the nose, or nothing when it isn't in front */
  gap(b, o, w, y = 2) { const dx = o.x - b.x, dz = o.z - b.z, u = dx * b.fx + dz * b.fz - b.L; return u > -1.2 && u < this.NEAR && Math.abs(dx * b.fz - dz * b.fx) < w && Math.abs((o.y || 0) - b.y) < y ? u : null; },
  /* the one who stands in the way: the player, on foot or at the wheel, or somebody on the road */
  holder(b, people = true, w = 1.7) {
    let best = null; const see = (o, u, h) => { if (u !== null && (!best || u < best.u)) best = { ...h, o, u }; };
    if (Game.mode === 'street' && !Under() && !(Sand.dead > 0)) {
      const v = Game.veh; if (!v) see(Game.P, this.gap(b, Game.P, w), { me: 1 });
      else if (!v.fuse) { const r = Math.abs(Math.cos(v.h) * b.fz + Math.sin(v.h) * b.fx) /* 1 when it stands along the road */, L = lerp(.95, v.L || 2.1, r), u = this.gap({ ...b, L: b.L + L }, Game.P, .9 + lerp(v.L || 2.1, .95, r)); see(Game.P, u, { me: 1, v }); }
    }
    if (people && typeof RoomWorld !== 'undefined') for (const q of RoomWorld.others()) see(q, this.gap(b, q, q.k ? 2 : w), { peer: q });
    if (people) for (const p of Around.crossing) if (p.r && !p.rag && !p.dare && !p.remote) see(p, this.gap(b, p, 1.3), { p });
    return best;
  },
  /* One tick of somebody's patience. True while they are driving at whoever it is. */
  count(o, h, held, dt, wait = this.WAIT) {
    const warn = wait - 8;
    if (o.rage > 0) { o.rage -= dt; if (!h && o.rage < 2.4) o.rage = 0; return o.rage > 0; }
    if (!h || !held) { o.fed = Math.max(0, (o.fed || 0) - dt * .5); return false; }
    const was = o.fed || 0; o.fed = was + dt;
    if (was < warn && o.fed >= warn || o.fed > warn && Math.floor(o.fed / 2.5) !== Math.floor(was / 2.5)) BusForce.sound(h.o, 'honk');
    if (h.me && was < warn && o.fed >= warn && U.time.value > this.told) { this.told = U.time.value + 20; UI.toast('They’re done waiting', 'Get out of the road!', 4); }
    if (o.fed < wait) return false;
    o.fed = 0; o.rage = 3; return true;
  },
  hit(b, h, v) {
    const { o } = h, x = o.x, y = o.y, z = o.z, D = V3(b.fx, .32, b.fz);
    Boom.show(x, y + .7, z, 3.4); Boom.mark(x, groundY(x, z, y + 1), z, 3); BusForce.sound(o, 'boom'); BusForce.sound(o, 'hit'); Game.shake(clamp(.8 - Math.hypot(x - EYE.p.x, z - EYE.p.z) / 50, 0, .7));
    if (h.peer) RoomWorld.harm(h.peer, 999, 4, b.fx * 18, b.fz * 18);
    else if (h.p) { Dare.splat(h.p, v, D); Folk.fall(h.p, D, 9 + v, 1, undefined, true); }
    else if (h.v) { const r = h.v.rd; if (r) { r.vx += b.fx * 9; r.vz += b.fz * 9; r.vy = 4; r.grounded = false; r.y += .06; } Boom.mine(h.v, 999); }
    else {
      const P = Game.P; Impact.hit(x, y, z, 'chest', 90, D); P.kx += b.fx * 18; P.kz += b.fz * 18; P.vy = 5; P.y += .05;
      if (!Dev.god && !sb().god) Game.killed = 'You held up traffic for too long'; Game.hurt(999, 1); if (Game.save.hp > 0) Game.killed = '';
    }
    Folk.panic(x, z);
  },
  /* from updateCars: the speed this driver goes for */
  car(c, go, dt) {
    if (c.f < .6 || c.heldBy || c.hold || c.dead || c.doom || c.out) { c.fed = c.rage = 0; return go; }
    if (c.nw) c.fed = c.rage = 0; const P = Game.P; if (!(c.rage > 0) && !(c.fed > 0) && !(c.v < 1.7)) return go;
    const a = c.a || 0, b = { x: c.x, y: c.y || 0, z: c.z, fx: Math.sin(a), fz: Math.cos(a), L: 2.2 + c.L6 }, h = this.holder(b);
    if (!this.count(c, h, c.v < 1.7 && !c.atRed && !(c.back > 0), dt)) return go;
    if (h && h.u < .95 && (c.v > 3 || c.rage < 1.5)) { /* rolling, unless something keeps it from getting going */ this.hit(b, h, c.v); c.rage = 0; return go; }
    c.wt = 9; c.v = Math.min(12, Math.max(c.v, 0) + 13 * dt); return 12;
  },
  /* from RightOfWay.bus, for a person on foot in front: must it stand? */
  stops(T, b) { if (T.rage > 0 || !BusForce.street(T)) return Infinity; const P = Game.P; if (Game.mode !== 'street' || Game.veh || Under() || Sand.dead > 0) return Infinity; const u = this.gap(b, P, 1.45, 2.6); return u === null ? Infinity : u; },
  bus(T, dt) {
    const b = BusForce.body(T), h = this.holder(b, false, 1.45), red = StreetLights.room(T) < 1.5;
    if (!this.count(T, h, T.v < .5 && !red, dt, this.BUS)) return;
    if (h && h.u < 1.05 && (T.v > 3 || T.rage < 1.5)) { this.hit(b, h, Math.max(T.v, 5)); T.rage = 0; return; }
    T.held = 0; T.v = Math.min(10, Math.max(T.v, 2) + 9 * dt); if (!T.by?.car && !T.by?.bus) busAdvance(T, T.dir * T.v * dt);
  }
};
