/* Officers use the last radio report until a patrol has visual contact. */
'use strict';
const Law = {
  a: [], ct: 0,
  crime(n, why) { if (!n || !outside() || Combat.on || Miss.on && Miss.on.race || !sb().cops || this.ct > 0 && Heat.n >= 2) return; this.ct = 1.2; Heat.add(n, why); },
  /* a gunshot with people about gets called in */
  /* and police who see you do it don't wait for a second star or read you any warnings: Dispatch.hot */
  shot() { if (Knife.live()) return; if (!outside() || Combat.on) return; if (this.witness()) { Dispatch.open(); if (!Heat.n) { this.ct = 0; this.crime(1, 'You opened fire in front of the police'); } return; } if (Heat.n) return; const P = Game.P; if (Peds.a.some(p => p.r && Math.hypot(p.x - P.x, p.z - P.z) < 24)) this.crime(1, 'Shots fired'); },
  /* does anybody in uniform see it, or stand close enough to be sure where it came from? */
  witness() {
    const P = Game.P, L = [...this.a.filter(o => !o.retired), ...Heat.cops, ...Posse.men, ...Posse.cars];
    return sb().cops && L.some(o => { if (o.bye || o.dead) return false; const d = Math.hypot(o.x - P.x, o.z - P.z); return d < 12 || d < 60 && Math.abs((o.y || 0) - P.y) < 8 && (o.los || o.eye || Math.abs(angDiff(o.a, Math.atan2(P.x - o.x, P.z - o.z))) < 1.3) && Heat.see(o.x, o.z, P.x, P.z); });
  },
  killed() { if (!sb().cops) return; this.ct = 0; this.crime(Heat.n < 3 ? 3 - Heat.n : Heat.n < 5 ? 1 : 0, 'Officer down'); },
  mesh(n, seed = Math.random() * 1e5 | 0, gun = n >= 4 ? 'm4' : 'pistol', swat = 0) { const v = n >= 4, w = { ...whois({ seed, plain: 1, body: seed % 5 < 2 ? 'f' : 'm' }), shirt: v ? '#20262e' : '#27477f', pants: '#161c28', shoe: '#111418', acc: '#161c28', x: [], long: v, shorts: false, top: 'crop' }, g = gun; w.girth = Build.snug(w); const m = kitFriend({ h: 1, w, look: q => { if (swat) { q.dome(0, 1.7, 0, .185, '#14171c', { sy: 1.05 }); q.box(0, 1.69, .168, .24, .1, .05, '#5f7f96'); for (const x of [-1, 1]) q.box(x * .175, 1.64, 0, .04, .16, .15, '#0c0e12'); q.box(0, 1.25, 0, .5, .5, .4, '#171b21'); q.box(0, 1.3, .205, .36, .1, .02, '#dfe5ec'); for (const x of [-.14, 0, .14]) q.box(x, 1.1, .215, .1, .16, .06, '#0c0e12'); for (const x of [-1, 1]) { q.box(x * .11, .5, .1, .13, .15, .06, '#0c0e12'); q.box(x * .27, 1.42, 0, .14, .12, .22, '#171b21'); } q.box(0, .95, 0, .42, .09, .3, '#0c0e12'); return; } q.dome(0, 1.735, 0, .166, '#141b2b'); q.box(0, 1.745, .17, .22, .02, .13, '#0c111c'); q.box(0, 1.79, .155, .05, .05, .02, '#ffd34d'); q.box(.09, 1.36, .17, .05, .06, .02, '#ffd34d'); q.box(0, .95, 0, .4, .07, .28, '#0e1116'); if (v) q.box(0, 1.24, 0, .46, .42, .36, '#12161c'); }, right: 1, /* held in the right hand, barrel along the forearm: the arm brings it up (walkMat in kit.js) */ hand: q => { q.base = new T3.Matrix4().makeBasis(V3(-1, 0, 0), V3(0, 0, 1), V3(0, 1, 0)).setPosition(-.235, .8, .03); GUNM[g](q); q.base = null; } }), walk = m.userData.walk; m.userData.walk = (v, aim) => walk(v, 3 + (g !== 'pistol' ? 2 : 0) + (aim ? 1 : 0)); walk(0, g !== 'pistol' ? 5 : 3); m.userData.seed = seed; m.userData.w = w; m.userData.gun = g; return m; },
  /* two get out of every patrol car that stops near you and four out of a SWAT van (swat.js), however many are out already */
  out(c, n) { for (const [s, e] of c.swat ? [[-1, 1], [1, 1], [-1, -1.6], [1, -1.6]] : [[-1, 0], [1, 0]]) { const w = c.swat ? 2 : 1.7, x = c.x + Math.cos(c.a) * s * w + Math.sin(c.a) * e, z = c.z - Math.sin(c.a) * s * w + Math.cos(c.a) * e, q = { x, z }; collide(q, .35); const m = c.swat ? this.mesh(5, undefined, 'm4', 1) : this.mesh(n); W.city.add(m); const y = groundY(q.x, q.z, c.y + .5); m.position.set(q.x, y, q.z); this.a.push({ m, x: q.x, y, z: q.z, a: c.a, hp: n >= 4 ? 150 : 90, swat: c.swat, cd: rnd(.7, 1.6), side: s, patrol: c, gun: m.userData.gun, b: 0, v: 0 }); } },
  drop(o) { const i = this.a.indexOf(o); if (i >= 0) this.a.splice(i, 1); disposeTree(o.m); },
  hurt(o, dmg, d, part = 'chest', f = 4, remote = false) {
    if (!this.a.includes(o)) return; if (!remote) Dispatch.open(); Impact.hit(o.x, o.y, o.z, part, dmg, d); o.hp -= dmg; Game.popW(V3(o.x, o.y + 1.95, o.z), (part === 'head' ? 'Head! ' : '') + Math.round(dmg), part === 'head' ? '#ffd23f' : '#fff'); Snd.play('hit'); o.cd = Math.max(o.cd, .35); if (o.hp > 0) { if (!remote) this.crime(Heat.n < 2 ? 2 - Heat.n : 0, 'Assaulting an officer'); return; }
    Folk.body(o.m.userData.w, 'c' + this.a.indexOf(o) + Math.random(), o.x, o.y, o.z, o.a, d, f, { up: f * .3, cut: Impact.cut(part, dmg, d, o.a) }); Arms.drop(o.x, o.z, Game.save.items[o.gun] ? 'ammo' : o.gun); this.drop(o); if (!remote) this.killed();
  },
  tracer(o, d, t) { const m = new T3.Mesh(tracerGeo, MAT.vc); m.frustumCulled = false; m.position.copy(o); W.city.add(m); m.lookAt(o.clone().addScaledVector(d, -5)); m.scale.z = Math.min(t, 24); Arms.tr.push({ m, t: .07 }); const f = new T3.Mesh(flashGeo, MAT.vc); f.position.copy(o); f.scale.setScalar(1.5); f.lookAt(o.clone().addScaledVector(d, -5)); W.city.add(f); Arms.tr.push({ m: f, t: .05 }); },
  /* one real bullet: it can miss, hit a wall, hit your car or hit you */
  fire(o, gun, spread, hurt = gun === 'm4' ? 15 : 18) {
    const P = Game.P, v = Game.veh, S = Game.save, sp = v ? Math.abs(v.v) : Math.hypot(P.kx, P.kz), e = spread + sp * .0022 + (S.easy ? .03 : 0), d = V3(P.x - o.x, P.y + (v ? .85 : 1.15) - o.y, P.z - o.z), L = d.length(); d.normalize(); d.x += rnd(-e, e); d.y += rnd(-e, e) * .7; d.z += rnd(-e, e); d.normalize(); const h = Hit.me(o, d, 70); this.tracer(o, d, h ? h.t : Math.min(60, L + 14)); if (L < 70) Arms.noise(gun); if (!h) return; const dmg = hurt;
    if (h.kind === 'mine') { if (h.part === 'wheel') v.v *= .96; Boom.mine(v, dmg * .5); if (h.part === 'cabin') { Game.killed = 'The police got you'; this.wound(dmg * .75); if (!Sand.dead) Game.killed = ''; } return; } Game.killed = 'The police got you'; this.wound(Math.min(75, dmg) * (h.part === 'head' ? dmg > 30 ? 1.7 : 2.5 : h.part === 'legs' ? .7 : 1)); if (!Sand.dead) Game.killed = '';
  },
  /* a police bullet buys a fifth of a second of safety, not the half second a bump does, so several officers at once are deadly. Dodges and other protection still count */
  wound(d) { const safe = Game.inv > 0; Game.hurt(d, 1); if (!safe && !Sand.dead && Game.inv <= .56) Game.inv = .2; },
  tick(dt, P) {
    this.ct -= dt; const n = Heat.n, v = Game.veh, quiet = Combat.on || Final.on || Sand.dead > 0 || Talk.on; if (n && !sb().cops) { Heat.wipe(); return; }
    if(n && !quiet) {
      for(const c of Heat.cops) {
        if(c.bye || c.dead || c.men || Math.abs(c.v)>3 || Dispatch.distance(c,Dispatch.last)>24) continue;
        if(c.eye && v && Math.abs(v.v)>6) continue;
        c.men=1; c.eye=false; this.out(c,n);
      }
      Dispatch.escalate(dt,P,false);
    } else if(n) Dispatch.escalate(dt,P,true);
    for(const o of [...this.a]) {
      const dx=P.x-o.x,dz=P.z-o.z,d=Math.hypot(dx,dz);
      const leaving=!n || o.retired;
      // Once it is over they walk back to the car they came in, and it waits for them (Heat.update).
      const car=leaving && Heat.cops.includes(o.patrol) && !o.patrol.dead && !(o.patrol.fuse>0) ? o.patrol : null, seat=car && Posse.door(o,car);
      if(d>(car?160:105) || (car ? Dispatch.distance(o,seat)<.9 || o.bye>14 && !inView(o.x,o.z) || o.bye>60 : leaving && (d>45 || !inView(o.x,o.z)) || o.bye>14)) {this.drop(o);continue;}
      let goal=Dispatch.last, sp=Dispatch.distance(o,Dispatch.last)>25?4.6:2.6; // a long way from a car stuck in traffic
      if(leaving) {
        o.bye=(o.bye||0)+dt;
        goal=car?Chase.to(o,seat):{x:o.x+Math.sin(o.a)*5,z:o.z+Math.cos(o.a)*5};sp=car?Posse.pace(o,car):1.6;
      } else if(o.los) {
        const stopped=Math.hypot(P.kx,P.kz)<.65;
        const stop=v?3:stopped?1.7:Dispatch.stage>=4 && n>=2?7:5;
        sp=d>stop ? (Dispatch.contact>3?4:2.4) : 0;
      }
      if(!leaving && n>=2 && Dispatch.stage>=4 && o.side<0) {
        o.retry=(o.retry||0)-dt;
        if(!o.cover && o.retry<=0 && o.los) {
          o.cover=Dispatch.cover(o,Dispatch.last);
          o.retry=2;
        }
        const cover=o.cover;
        if(cover) {
          if(cover.path.length && Dispatch.distance(o,cover.path[0])<.35) cover.path.shift();
          if(cover.path.length) cover.travel+=dt;
          else cover.t+=dt;
          goal=cover.path[0] || (cover.t<1.25?cover.hide:cover.peek);
          sp=Dispatch.distance(o,goal)>.12?4:0;
          if(cover.t>3.8 || cover.travel>7 || cover.car.dead || cover.car.bye) {o.cover=null;o.retry=1.8;}
        }
      } else o.cover=null;
      // Navigate only to the last reported position, round whatever stands in between.
      // Keep dispatch cover and retiring officers on their own paths.
      if(!leaving && !o.cover && sp>0) {
        if(typeof Chase!=='undefined') goal=Chase.to(o,goal);
      }
      const dist=Dispatch.distance(o,goal), mx=(goal.x-o.x)/(dist||1), mz=(goal.z-o.z)/(dist||1);
      if(dist<.3) sp=0; else sp=Math.min(sp,dist/Math.max(dt,.001));
      const w = o.turn > 0 ? 1.2 * Math.sign(o.side) : 0; if (o.turn > 0) o.turn -= dt; const cx = mx * Math.cos(w) - mz * Math.sin(w), cz = mx * Math.sin(w) + mz * Math.cos(w), q = { x: o.x + cx * sp * dt, z: o.z + cz * sp * dt, y: o.y + .1 }; for (const e of this.a) if (e !== o) { const ex = q.x - e.x, ez = q.z - e.z, l = Math.hypot(ex, ez); if (l < .9 && l > .01) { q.x += ex / l * (.9 - l) * .5; q.z += ez / l * (.9 - l) * .5; } } for(const c of Heat.cops) {
        if(c.bye || Math.abs(c.v)>1) continue;
        const sn=Math.sin(c.a),cs=Math.cos(c.a),W=c.swat?1.55:1.27,L=c.swat?3.3:2.62;
        const lateral=(q.x-c.x)*cs-(q.z-c.z)*sn, along=(q.x-c.x)*sn+(q.z-c.z)*cs;
        if(Math.abs(lateral)<W && Math.abs(along)<L) {
          const push=(Math.sign(lateral)||o.side)*W-lateral;
          if(W-Math.abs(lateral)<L-Math.abs(along)) {q.x+=cs*push;q.z-=sn*push;}
          else {const end=(Math.sign(along)||1)*L-along;q.x+=sn*end;q.z+=cs*end;}
        }
      }
      if (collide(q, .34)) { if (sp > 2 && !(o.turn > 0)) { o.turn = .8; if (Math.random() < .4) o.side *= -1; } } const mv = Math.hypot(q.x - o.x, q.z - o.z) / Math.max(dt, .001); o.x = q.x; o.z = q.z;
      const gy = groundY(o.x, o.z, o.y + .5); if (o.y > gy + .3) { o.vy = o.vy || 0; Phys.fall(o, dt); if (o.y < gy) { o.y = gy; o.vy = 0; } } else { o.y = gy; o.vy = 0; } o.a += angDiff(o.a, leaving && !car ? o.a : o.los || o.cover ? Math.atan2(Dispatch.last.x-o.x,Dispatch.last.z-o.z) : dist<.5 ? o.a+.12 : Math.atan2(cx, cz)) * Math.min(1, dt * 9); o.m.position.set(o.x, o.y + .03, o.z); o.m.rotation.y = o.a; o.v = damp(o.v, mv, 8, dt); o.m.userData.walk(clamp(o.v / 3.2, 0, 1.5), !leaving && o.los && Dispatch.armed());
      o.cd-=dt;
      if(leaving || quiet || !Dispatch.armed() || !o.los || d>30 || o.cd>0 ||
         Dispatch.nextShot>0 || o.cover && o.cover.t<1.25) continue;
      if(!Dispatch.senses(o,P,true,0)) continue;
      this.fire(V3(o.x+Math.sin(o.a)*.5,o.y+1.3,o.z+Math.cos(o.a)*.5),o.gun,.06+d*.001);
      o.cd=rnd(1.5,2.3);
      Dispatch.nextShot=.85;
    }
  },
  wipe() { for (const o of [...this.a]) this.drop(o); }
};
{ const w = Heat.wipe; Heat.wipe = function () { w.call(this); Law.wipe(); }; const a = Heat.away; Heat.away = function (dt) { a.call(this, dt); if (Law.a.length) Law.wipe(); }; const ad = Heat.add; Heat.add = function (k, why) { if (!sb().cops) return; ad.call(this, k, why); }; }
