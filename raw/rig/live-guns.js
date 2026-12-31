/* Every gun in the full game on the 1:1 map, fired with the player's own trigger at somebody eight metres away.
   Run in the page inside an async function, on a street, with PART and PARTS set. Returns one line per gun. */
const out = [], S = Game.save, P = Game.P;
for (const w of GUNS) { S.items[w] = 1; S.mag[w] = GUN[w].mag; S.ammo[w] = 200; }
for (const w of GUNS.filter((_, i) => i % PARTS === PART)) {
  Heat.wipe(); Game.wpn = Game.arms().indexOf(w); Game.wd = 5; UI.weapons(); S.mag[w] = GUN[w].mag; Arms.rl = 0; Game.cd = 0;
  const x = P.x, z = P.z; Game.streetFight(['crewb'], { max: 1, R: 20 }); let e = null, t = 0, from = 0, first = null, shots = 0, down = null;
  for (let i = 0; i < 420 && down === null; i++) {
    e ||= Combat.list.find(q => !q.dead); S.hp = Game.maxHp(); S.ammo[w] = 200;
    if (e && !from && i > 30) from = e.hp;
    if (e && from) { // hold them eight metres off, in the open, and aim at the chest
      const a = P.yaw0 ??= P.yaw, X = x - Math.sin(a) * 8, Z = z - Math.cos(a) * 8; if (!e.dead) { e.m.position.set(X, groundY(X, Z, P.y + 1), Z); e.stun = 1; } P.x = x; P.z = z;
      const c = W.cam.getWorldPosition(V3()), h = e.m.position.y + e.D.h * .6 * (e.D.scale || 1); P.yaw = Math.atan2(c.x - X, c.z - Z); P.pitch = Math.atan2(h - c.y, Math.hypot(X - c.x, Z - c.z));
      if (i % 4 === 0) Inp.hit = true; Inp.down = true;
    }
    const mag = S.mag[w]; Game.step(1 / 30); if (S.mag[w] < mag) shots += mag - S.mag[w];
    if (e && from) { t += 1 / 30; if (first === null && e.hp < from) first = t; if (e.dead || e.hp <= 0) down = t; }
  }
  Inp.down = false; delete P.yaw0; if (Combat.on) Combat.end(true); for (let i = 0; i < 10; i++) Game.step(1 / 30);
  out.push(`${first !== null && down !== null ? 'ok  ' : 'FAIL'} ${w}: first hit ${first?.toFixed(1)} s, down ${down?.toFixed(1)} s, ${shots} shots`);
  await new Promise(r => setTimeout(r, 0));
}
return out.join('\n');
