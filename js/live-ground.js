/* live-ground.js: people and things that were set down while the city around them was still a rough outline, put on the real ground once it is there. */
'use strict';
if (Live.want) {
  const done = new Set(), there = (x, z) => Geography.resident.has(Math.floor(x / 1024) + '_' + Math.floor(z / 1024)); let t = 0;
  const street = Game.street; Game.street = function (dt) {
    street.call(this, dt); if ((t -= dt) > 0 || !Live.on || Inn.on) return; t = .8; const P = this.P, near = (x, z) => Math.abs(P.x - x) < 90 && Math.abs(P.z - z) < 90 && there(x, z);
    for (const Q of PLACES) {
      if (done.has(Q) || Q.walk || !Q.npcs?.length || !near(Q.x, Q.z)) continue; done.add(Q);
      for (const n of Q.npcs) { if (n.m.parent !== Q.G) continue; const w = L2W(Q, n.m.position.x, n.m.position.z), y = groundY(w.x, w.z, Q.G.position.y + 1.2) - Q.G.position.y; if (y > n.m.position.y + .12 && y < 1.4 || y < n.m.position.y - .25 && y > -1.4) n.m.position.y = y + .03; }
    }
    const b = Gym.at0; if (b && !done.has(b) && near(b.x, b.z)) { done.add(b); b.y = groundY(b.x, b.z, P.y + 1); b.m.position.y = b.y; }
  };
}
