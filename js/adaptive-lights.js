'use strict';
/* adaptive-lights.js: lights that notice who is waiting, as many real signals do with sensors in the road.
   Every light still runs green, amber, red on the shared clock of StreetLights. `Adapt` only moves a light's own
   place on that clock: it ends a green nobody is using early, and holds one a queue is still driving through.
   Amber and the moment of red for everybody always last as long as before. In a room everybody must see the same
   lights, so there the plain clock runs. */
const Adapt = {
  MIN: 4, MOST: 20, EMPTY: .5, NEAR: 170, on: true, groups: new Map(), stats: { cut: 0, held: 0 },
  group(J) { while (J.tied) J = J.tied; return J; },
  /* 0: the way that is green in the first half of the clock, 1: the other */
  side(a, t, J) { return StreetLights.clock(a, t, J) < StreetLights.cycle / 2 ? 0 : 1; },
  /* who is at each light: q[0] on the way that has its turn now, q[1] on the other */
  count(t) {
    const all = this.groups; all.clear();
    const at = J => { const g = this.group(J); let q = all.get(g); if (!q) all.set(g, q = { g, use: 0, wait: 0, feet: 0, over: 0 }); return q; };
    for (const c of Cars.a) {
      if (!c.r || c.out || c.f < .3 || !c.nx?.n.J || c.box === c.nx.n || c.line > 26) continue;
      const q = at(c.nx.n.J), mine = this.side(c.a, t, c.nx.n.J) === 0;
      if (!mine) { if (c.line < 14) q.wait++; }
      /* on its way through: near, or moving up in the queue. One that can't get away on green doesn't count. */
      else if (c.line < Math.max(9, c.v * 1.9) && (c.v > .4 || !(c.held > 2.5))) q.use++;
    }
    const big = (x, z, a, L) => StreetLights.nearby(x, z, J => {
      const d = StreetLights.first(J, x, z, Math.sin(a), Math.cos(a), 4.4 + Math.min(4, J.spread)) - L - StreetLights.fit(J).w - 1.9;
      if (d < -1 || d > 24) return;
      if (this.side(a, t, J) === 0) at(J).use += 2; else if (d < 14) at(J).wait += 2;
    }, 44);
    for (const T of Around.buses) if (T !== Game.veh?.T) { const o = T.car.root; big(o.position.x, o.position.z, o.rotation.y + Math.PI, dim(T.line).L / 2); }
    if (Game.veh) big(Game.P.x, Game.P.z, Game.veh.h + Math.PI, Game.veh.L || 2.3);
    /* People cross a street while its cars have red. */
    for (const p of Peds.a) {
      if (!p.r || p.rag) continue;
      if (p.cross) { const c = p.cross, J = StreetLights.at(c.x, c.z, 13); if (J && this.side(c.a, t, J) === 0) at(J).feet++; }
      else if (p.go > 0 || p.xg) { const J = StreetLights.at(p.x, p.z, 16); if (J && this.side(p.a + Math.PI / 2, t, J) === 1) { const q = at(J); q.over = Math.max(q.over, p.go > 0 ? p.go : 3); } }
    }
    return all;
  },
  update(dt) {
    if (!(dt > 0)) return;
    const S = StreetLights;
    if (!this.on || Net.id) { if (this.moved) { for (const g of this.moved) { g.off = 0; g.long = 0; } this.moved = null; } return; }
    const t = U.time.value, change = S.green + S.amber + 1;
    for (const q of this.count(t).values()) {
      const g = q.g, k = (t + (g.off || 0)) % (S.cycle / 2), want = q.wait + Math.min(q.feet, 3);
      if (k < g.k || !(t - g.seen < 1)) { g.long = 0; g.idle = 0; }
      g.k = k; g.seen = t;
      if (k >= S.green) continue;
      g.idle = q.use ? 0 : (g.idle || 0) + dt;
      /* nobody uses this green and somebody waits for the other. Whoever is on the crossing gets across first. */
      if (want && g.idle > this.EMPTY && k >= this.MIN && q.over < change - S.green) { this.shift(g, S.green - k); g.k = S.green; this.stats.cut++; continue; }
      if (k < S.green - .4) continue;
      /* the end of green: stay while nobody else wants it, or while the longer queue is still moving through */
      const spent = S.green + (g.long || 0);
      if (!want || q.use > want && spent < this.MOST) { this.shift(g, -dt); g.k = k - dt; g.long = (g.long || 0) + dt; this.stats.held += dt; }
    }
  },
  shift(g, by) { (this.moved ||= new Set()).add(g); g.off = (((g.off || 0) + by) % StreetLights.cycle + StreetLights.cycle) % StreetLights.cycle; }
};
{ const cars = updateCars; updateCars = function (dt, ...a) { Adapt.update(dt); return cars.call(this, dt, ...a); }; }
