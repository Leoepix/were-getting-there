/* version 8 playthrough: bot2 plus the lieutenants. Load after bot2.js. B8(sec) plays until the door under City Hall opens */
{ const o = B2.step; B2.step = () => { const G = Game, P = G.P; if (UI.open === 'card' && $('lk8')) { $('lk8').click(); return; } if (G.save.wp) G.save.wp = null;
  if (UI.open === 'card' && !['mok','bw','sk','kx','io','fr','fk','mgo'].map($).find(Boolean) && !$('card').querySelector('.dishes button')) { const b = $('card').querySelector('button.big') || $('card').querySelector('button'); if (b && !B2['c' + b.id + (B2.t | 0)]) { B2['c' + b.id + (B2.t | 0)] = 1; b.click(); if (UI.open === 'card') UI.card(null); return; } }
  if (G.mode === 'street' && !Combat.on && !Final.on && !UI.open && !Talk.on) { const go = G.goalOf(); if (go && go.lt) { const L = LTS[go.lt]; if (Math.hypot(P.x - L.x, P.z - L.z) < 60) { if (B2.goto(L.x, L.z)) { G.inter(); if (G.act) { B2.lts = (B2.lts || 0) + 1; G.act(); } } G.step(B2.dt); return; } } }
  /* fights: walk out of painted warnings, pay the toll or get round behind it, never faster than a person runs */
  if (Combat.on && !UI.open && !Talk.on && G.mode === 'street') { const h = Haz.a.find(h => !h.done && h.t < .9 && Haz.inside(h, P.x, P.z)), sp = 5.2 * B2.dt; let mx = 0, mz = 0; const e = Combat.boss;
    if (h) { if (h.l) { const c = Math.cos(h.a || 0), s = Math.sin(h.a || 0), u = ((P.x - h.x) * c - (P.z - h.z) * s) < 0 ? -1 : 1; mx = c * u; mz = -s * u; } else { const dx = P.x - h.x, dz = P.z - h.z, k = Math.hypot(dx, dz) || 1; mx = dx / k; mz = dz / k; if (k < .05) mx = 1; } }
    else if (e && !e.dead && (e.st === 'wind' || e.st === 'charge')) { const p = e.m.position, dx = P.x - p.x, dz = P.z - p.z, k = Math.hypot(dx, dz) || 1; mx = dz / k; mz = -dx / k; }
    else if (e && e.k === 'toll' && !e.dead && !(e.paid > 0)) { const p = e.m.position, a = e.m.rotation.y + Math.PI, dx = p.x + Math.sin(a) * 3 - P.x, dz = p.z + Math.cos(a) * 3 - P.z, k = Math.hypot(dx, dz) || 1; if (k > .4) { mx = dx / k; mz = dz / k; } G.inter(); if (G.act && Math.hypot(P.x - p.x, P.z - p.z) < 4) { B2.paid = (B2.paid || 0) + 1; G.act(); } }
    if (mx || mz) { const x = P.x + mx * sp, z = P.z + mz * sp; if (!solidAt(x, z, .3)) { P.x = x; P.z = z; } } }
  return o(); };
  const cap = Game.hurt; void cap;
  window.B8 = sec => B2.run(sec, () => s8().shell); }
