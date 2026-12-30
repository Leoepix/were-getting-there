/* law.js — crimes, and officers on foot. One star: they want to stop you, and the old "boxed in" arrest applies. Two or more: they shoot, and they can kill you. */
'use strict';
const Law = {
  a: [], ct: 0,
  crime(n, why) { if (!n || !outside() || Combat.on || Miss.on && Miss.on.race || !sb().cops || this.ct > 0 && Heat.n >= 2) return; this.ct = 1.2; Heat.add(n, why); },
  /* a gunshot with people about gets called in */
  shot() { if (!outside() || Combat.on || Heat.n) return; const P = Game.P; if (Peds.a.some(p => p.r && Math.hypot(p.x - P.x, p.z - P.z) < 24)) this.crime(1, 'Shots fired'); },
  killed() { if (!sb().cops) return; this.ct = 0; this.crime(Heat.n < 3 ? 3 - Heat.n : Heat.n < 5 ? 1 : 0, 'Officer down'); },
  mesh(n, seed = Math.random() * 1e5 | 0) { const v = n >= 4, w = { ...whois({ seed, plain: 1, body: seed % 5 < 2 ? 'f' : 'm' }), shirt: v ? '#20262e' : '#27477f', pants: '#161c28', shoe: '#111418', acc: '#161c28', x: [], long: v, shorts: false, top: 'crop' }, g = v ? 'm4' : 'pistol'; const m = kitFriend({ h: 1, w, look: q => { q.dome(0, 1.735, 0, .166, '#141b2b'); q.box(0, 1.745, .17, .22, .02, .13, '#0c111c'); q.box(0, 1.79, .155, .05, .05, .02, '#ffd34d'); q.box(.09, 1.36, .17, .05, .06, .02, '#ffd34d'); q.box(0, .95, 0, .4, .07, .28, '#0e1116'); if (v) q.box(0, 1.24, 0, .46, .42, .36, '#12161c'); }, hand: q => { q.base = new T3.Matrix4().makeRotationY(Math.PI).setPosition(-.24, .9, .16); GUNM[g](q); q.base = null; } }); m.userData.seed = seed; m.userData.w = w; m.userData.gun = g; return m; },
  /* two get out of each patrol car that stops near you */
  out(c, n) { for (const s of [-1, 1]) { if (this.a.length >= Math.min(7, n * 2)) return; const x = c.x + Math.cos(c.a) * s * 1.7, z = c.z - Math.sin(c.a) * s * 1.7, q = { x, z }; collide(q, .35); const m = this.mesh(n); W.city.add(m); const y = groundY(q.x, q.z, c.y + .5); m.position.set(q.x, y, q.z); this.a.push({ m, x: q.x, y, z: q.z, a: c.a, hp: n >= 4 ? 150 : 90, cd: rnd(.7, 1.6), side: rnd(-1, 1), want: rnd(7, 15), gun: m.userData.gun, b: 0, v: 0 }); } },
  drop(o) { const i = this.a.indexOf(o); if (i >= 0) this.a.splice(i, 1); disposeTree(o.m); },
  hurt(o, dmg, d, part = 'chest', f = 4, remote = false) {
    if (!this.a.includes(o)) return; Impact.hit(o.x, o.y, o.z, part, dmg, d); o.hp -= dmg; Game.popW(V3(o.x, o.y + 1.95, o.z), (part === 'head' ? 'Head! ' : '') + Math.round(dmg), part === 'head' ? '#ffd23f' : '#fff'); Snd.play('hit'); o.cd = Math.max(o.cd, .35); if (o.hp > 0) { if (!remote) this.crime(Heat.n < 2 ? 2 - Heat.n : 0, 'Assaulting an officer'); return; }
    Folk.body(o.m.userData.w, 'c' + this.a.indexOf(o) + Math.random(), o.x, o.y, o.z, o.a, d, f, { up: f * .3, cut: Impact.cut(part, dmg, d, o.a) }); Arms.drop(o.x, o.z, Game.save.items[o.gun] ? 'ammo' : o.gun); this.drop(o); if (!remote) this.killed();
  },
  tracer(o, d, t) { const m = new T3.Mesh(tracerGeo, MAT.vc); m.frustumCulled = false; m.position.copy(o); W.city.add(m); m.lookAt(o.clone().addScaledVector(d, -5)); m.scale.z = Math.min(t, 24); Arms.tr.push({ m, t: .07 }); const f = new T3.Mesh(flashGeo, MAT.vc); f.position.copy(o); f.scale.setScalar(1.5); f.lookAt(o.clone().addScaledVector(d, -5)); W.city.add(f); Arms.tr.push({ m: f, t: .05 }); },
  /* one real bullet: it can miss, hit a wall, hit your car or hit you */
  fire(o, gun, spread) {
    const P = Game.P, v = Game.veh, S = Game.save, sp = v ? Math.abs(v.v) : Math.hypot(P.kx, P.kz), e = spread + sp * .0022 + (S.easy ? .03 : 0), d = V3(P.x - o.x, P.y + (v ? .85 : 1.15) - o.y, P.z - o.z), L = d.length(); d.normalize(); d.x += rnd(-e, e); d.y += rnd(-e, e) * .7; d.z += rnd(-e, e); d.normalize(); const h = Hit.me(o, d, 70); this.tracer(o, d, h ? h.t : Math.min(60, L + 14)); if (L < 70) Arms.noise(gun); if (!h) return; const dmg = gun === 'm4' ? 15 : 18;
    if (h.kind === 'mine') { if (h.part === 'wheel') v.v *= .96; Boom.mine(v, dmg * .5); if (h.part === 'cabin') { Game.killed = 'The police got you'; this.wound(dmg * .75); if (!Sand.dead) Game.killed = ''; } return; } Game.killed = 'The police got you'; this.wound(dmg * (h.part === 'head' ? 2.5 : h.part === 'legs' ? .7 : 1)); if (!Sand.dead) Game.killed = '';
  },
  /* a police bullet buys a fifth of a second of safety, not the half second a bump does, so several officers at once are deadly. Dodges and other protection still count */
  wound(d) { const safe = Game.inv > 0; Game.hurt(d, 1); if (!safe && !Sand.dead && Game.inv <= .56) Game.inv = .2; },
  tick(dt, P) {
    this.ct -= dt; const n = Heat.n, v = Game.veh, quiet = Combat.on || Final.on || Sand.dead > 0 || Talk.on; if (n && !sb().cops) { Heat.wipe(); return; }
    if (n >= 2) for (const c of Heat.cops) { if (c.bye || c.dead) continue; const d = Math.hypot(c.x - P.x, c.z - P.z); if (!c.men && d < 26 && (Math.abs(c.v) < 4 || d < 12) && (!v || Math.abs(v.v) < 7)) { c.men = 1; this.out(c, n); } c.sh = (c.sh === undefined ? rnd(1, 2) : c.sh) - dt; if (!quiet && n >= 3 && !c.men && c.eye && d < 40 && c.sh < 0) { c.sh = rnd(.35, .9); this.fire(V3(c.x + Math.cos(c.a) * .9, c.y + 1.15, c.z - Math.sin(c.a) * .9), 'pistol', .055); } }
    for (const o of [...this.a]) {
      const dx = P.x - o.x, dz = P.z - o.z, d = Math.hypot(dx, dz) || 1; if (d > 95 || !n && (d > 45 || !inView(o.x, o.z)) || o.bye > 14) { this.drop(o); continue; } o.lt = (o.lt || 0) - dt; if (o.lt < 0) { o.lt = .25; o.los = d < 48 && !Arms.blocked(o.x, o.z, P.x, P.z); }
      let mx = 0, mz = 0, sp = 0; if (!n) { o.bye = (o.bye || 0) + dt; mx = -dx / d; mz = -dz / d; sp = 1.6; } else { if (o.los) Heat.t = 0; if (!o.los || d > o.want + 2) { mx = dx / d; mz = dz / d; sp = 4.3;
        if(!o.los) {
          if((o.pathTime=(o.pathTime||0)-dt)<=0) {
            o.pathTime=.55;
            o.corner=LocalRouting.waypoint(o,P,true);
          }
          if(o.corner) {
            const x=o.corner.x-o.x,z=o.corner.z-o.z,len=Math.hypot(x,z);
            if(len>.6) { mx=x/len; mz=z/len; }
          }
        } } else if (d < 4 && !v) { mx = -dx / d; mz = -dz / d; sp = 2; } else { mx = dz / d * Math.sign(o.side); mz = -dx / d * Math.sign(o.side); sp = 1.3; if (Math.random() < dt * .5) o.side *= -1; } if (o.b > 0) sp *= .25; }
      const w = o.turn > 0 ? 1.2 * Math.sign(o.side) : 0; if (o.turn > 0) o.turn -= dt; const cx = mx * Math.cos(w) - mz * Math.sin(w), cz = mx * Math.sin(w) + mz * Math.cos(w), q = { x: o.x + cx * sp * dt, z: o.z + cz * sp * dt, y: o.y + .1 }; for (const e of this.a) if (e !== o) { const ex = q.x - e.x, ez = q.z - e.z, l = Math.hypot(ex, ez); if (l < .9 && l > .01) { q.x += ex / l * (.9 - l) * .5; q.z += ez / l * (.9 - l) * .5; } } if (collide(q, .34)) { if (sp > 2 && !(o.turn > 0)) { o.turn = .8; if (Math.random() < .4) o.side *= -1; } } const mv = Math.hypot(q.x - o.x, q.z - o.z) / Math.max(dt, .001); o.x = q.x; o.z = q.z;
      const gy = groundY(o.x, o.z, o.y + .5); if (o.y > gy + .3) { o.vy = o.vy || 0; Phys.fall(o, dt); if (o.y < gy) { o.y = gy; o.vy = 0; } } else { o.y = gy; o.vy = 0; } o.a += angDiff(o.a, n && o.los ? Math.atan2(dx, dz) : Math.atan2(cx, cz)) * Math.min(1, dt * 9); o.m.position.set(o.x, o.y + .03, o.z); o.m.rotation.y = o.a; o.v = damp(o.v, mv, 8, dt); o.m.userData.walk(clamp(o.v / 3.2, 0, 1.5));
      if (n < 2 || quiet) continue; o.cd -= dt; if (o.los && d < 42 && o.cd <= 0 && !(o.b > 0)) { o.b = o.gun === 'm4' ? 5 : 3; o.bt = .28; } if (o.b > 0 && (o.bt -= dt) <= 0) { o.b--; o.bt = o.gun === 'm4' ? .12 : .24; if (o.los) this.fire(V3(o.x + Math.sin(o.a) * .6, o.y + 1.3, o.z + Math.cos(o.a) * .6), o.gun, .03 + d * .0007); if (!o.b) o.cd = rnd(.9, 1.9) - n * .1; }
    }
  },
  wipe() { for (const o of [...this.a]) this.drop(o); }
};
{ const w = Heat.wipe; Heat.wipe = function () { w.call(this); Law.wipe(); }; const u = Heat.update; Heat.update = function (dt, P) { if (this.n >= 2) this.box = 0; u.call(this, dt, P); }; const a = Heat.away; Heat.away = function (dt) { a.call(this, dt); if (Law.a.length) Law.wipe(); }; const ad = Heat.add; Heat.add = function (k, why) { if (!sb().cops) return; ad.call(this, k, why); }; }
