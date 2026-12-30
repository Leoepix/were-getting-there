/* pickpocket.js: now and then somebody near you takes some of your cash. They come up from behind with a black backpack, take 1 to 20 percent and run,
   then walk on as if nothing had happened. An orange arrow hangs over them for a minute: catch them (E, or any hit) and you get it all back.
   Only in solo play. Dev mode, World tab, starts one. Run node --test raw/rig/pickpocket.test.cjs. */
'use strict';
const Thief = {
  EVERY: 240, CHANCE: .35, TIME: 60, LEAST: 10, t: 0, at: null, e: null, el: null,
  /* how much goes: 1 to 20 percent, a dollar at least */
  share: cash => Math.min(cash, Math.max(1, Math.round(cash * (.01 + Math.random() * .19)))),
  quiet: () => typeof Net !== 'undefined' && Net.id || Under() || Miss.on || Combat.on || Talk.on || Game.veh || Heat.n || Knife.L.length || !(Game.save.cash >= Thief.LEAST) || typeof Takeovers !== 'undefined' && Takeovers.active,
  /* every four minutes on the street the dice are thrown */
  update(dt, P) {
    if (this.e) { this.tick(this.e, dt, P); return; } if (this.quiet()) return;
    if (this.t <= 0) { this.t = this.EVERY; this.at = Math.random() < this.CHANCE ? this.t * Math.random() : null; }
    this.t -= dt; if (this.at !== null && this.t <= this.at && this.start(P)) this.at = null;
  },
  /* somebody a few steps off, better behind you than in front */
  start(P, far = 22) {
    let a = null, l = 1e9; for (const p of Peds.a) { if (!p.r || p.rag || p.out || p.act || p.remote || p.trip || p.flee > 0 || p.dare || !(p.f > .5) || Math.abs(p.y - P.y) > 2 || Peds.w?.[p.v]?.x.includes('pack')) continue; // not somebody who has a bag already
      const d = Math.hypot(p.x - P.x, p.z - P.z), r = d + (inView(p.x, p.z) ? 6 : 0); if (d > 3 && d < far && r < l) { l = r; a = p; } }
    if (!a) return false; Object.assign(a, { cross: null, go: 0, way: null, via: null, st: 0, stay: 1, act: (p, dt) => this.act(p, dt) });
    const e = this.e = { a, id: a.spawnId, phase: 'near', t: 0, took: 0, left: this.TIME, m: this.mesh() }; W.city.add(e.m); return true;
  },
  mesh() {
    const G = new T3.Group(), b = new GB(); b.box(0, 0, 0, .32, .44, .17, '#0b0b0d'); b.box(0, -.08, -.1, .24, .2, .06, '#141417'); b.box(0, .23, .01, .26, .04, .13, '#17171a'); for (const s of [-1, 1]) b.box(s * .12, .06, .22, .045, .4, .03, '#0b0b0d'); b.box(0, .235, -.05, .08, .03, .02, '#2a2a30');
    const pack = b.mesh(MAT.vc, false), arrow = new T3.Group(), k = new T3.MeshBasicMaterial({ color: '#ff8a1c', depthTest: false, transparent: true, fog: false, toneMapped: false }), tip = new T3.Mesh(new T3.ConeGeometry(.3, .5, 4), k), bar = new T3.Mesh(new T3.BoxGeometry(.2, .5, .2), k);
    tip.rotation.x = Math.PI; bar.position.y = .48; arrow.add(tip, bar); arrow.traverse(o => { o.renderOrder = 900; o.frustumCulled = false; }); arrow.visible = false; G.add(pack, arrow); G.userData = { pack, arrow }; return G;
  },
  /* up to you, without a hurry */
  act(p, dt) {
    const e = this.e; if (!e || e.a !== p) { p.act = null; return false; } if (e.phase !== 'near') { p.act = null; return false; }
    const P = Game.P, d = Knife.close(p, P, 1.9 + Math.min(2.4, Math.hypot(P.kx || 0, P.kz || 0)), dt); if (d < 1.15 && Math.abs(P.y - p.y) < 1.3) this.take(e); drawStreetPed(p); return true;
  },
  take(e) {
    const S = Game.save, p = e.a; e.took = this.share(S.cash); S.cash -= e.took; e.phase = 'run'; e.t = 0; e.m.userData.arrow.visible = true; p.act = null; UI.hud(); Snd.play('swish'); Snd.play('bad');
    UI.toast('Pickpocket!', `Somebody took ${$n(e.took)}. Black backpack, orange arrow. You have a minute.`, 5);
    const f = LocalRouting.nearest(p.x, p.z, 30, true); if (f) { p.r = f.r; p.s = f.s; if (f.sd) p.sd = f.sd; p.joining = true; } Object.assign(p, { fl: 1, flee: 99, hush: 1e9, run: rnd(4.6, 5.4) }); Knife.dodge(e, Game.P);
  },
  tick(e, dt, P) {
    const p = e.a; e.t += dt; if (Net.id || !p.r || p.spawnId !== e.id) { this.end(e, e.took ? 'gone' : ''); return; }
    const q = p.rag ? p.rag.P[0] : p, d = Math.hypot(q.x - P.x, q.z - P.z);
    if (e.phase === 'near') { if (e.t > 45 || d > 70 || this.quiet()) { this.end(e, ''); return; } }
    else {
      e.left -= dt; if (e.left <= 0) { this.end(e, 'gone'); return; }
      /* a few seconds at a run, then they hope nobody notices; close behind them they run again */
      if (e.phase === 'run') { p.flee = 99; if (e.t > 7 && d > 9) { e.phase = 'walk'; e.t = 0; Object.assign(p, { fl: 0, flee: 0, run: 0, ck: 0 }); } }
      else if (e.t > 6 && d < 5 && !Game.veh && Math.hypot(P.kx || 0, P.kz || 0) > 6) { e.phase = 'run'; e.t = 4; Object.assign(p, { fl: 1, flee: 99, hush: 1e9, trip: null, cross: null, run: rnd(4.4, 5) }); Knife.dodge(e, P); }
      if (e.phase === 'walk') { p.trip = null; p.stay = 1; }
    }
    this.pose(e, d); this.draw(e, d);
  },
  pose(e, d) {
    const p = e.a, { pack, arrow } = e.m.userData, k = p.sc || 1, l = running(gait(p.gv || 0)) ? LEAN : 0; pack.visible = !p.rag && p.f > .3; const s = Math.sin(p.a), c = Math.cos(p.a), h = 1.22 - JOINT.hip, back = -.2, f = (h * Math.sin(l) + back * Math.cos(l)) * k, y = (JOINT.hip + h * Math.cos(l) - back * Math.sin(l)) * k;
    pack.position.set(p.x + s * f, p.y + .04 + y, p.z + c * f); pack.rotation.set(l, p.a, 0, 'YXZ'); pack.scale.setScalar(k);
    const q = p.rag ? p.rag.P[0] : p, z = clamp(d / 16, 1, 5); arrow.position.set(q.x, q.y + 2.15 * k + .3 * z + Math.sin(U.time.value * 5) * .09 * z, q.z); arrow.rotation.y = U.time.value * 2; arrow.scale.setScalar(z);
  },
  draw(e, d) {
    if (e.phase === 'near') return; if (!this.el) { this.el = document.createElement('div'); this.el.id = 'thief'; $('hud').append(this.el); } const t = Math.ceil(e.left), k = t + '|' + Math.round(d); if (k === this.k) return; this.k = k;
    this.el.style.display = 'block'; this.el.innerHTML = `<b>Pickpocket</b> ${$n(e.took)} · 0:${String(Math.min(59, t)).padStart(2, '0')}<span>Black backpack, ${Math.round(d)} m away</span>`;
  },
  /* got them, by hand or with a hit */
  caught(e) {
    if (!e || e !== this.e || !e.took || e.phase === 'near') return false; Game.save.cash += e.took; Snd.play('coin'); UI.toast('You got it back', `${$n(e.took)}, all of it.`, 3.4); e.took = 0; this.end(e, ''); UI.hud(); Game.store(); return true;
  },
  end(e, why) {
    if (this.e !== e) return; this.e = null; const p = e.a; if (p.spawnId === e.id && p.r) { if (e.phase === 'near') p.act = null; p.stay = 0; if (!p.rag && e.phase !== 'near') { p.fl = 1; p.flee = 8; p.run = 4.6; } }
    disposeTree(e.m); if (this.el) this.el.style.display = 'none'; this.k = ''; if (why) { UI.toast('They got away', `${$n(e.took)} gone. Watch your pockets.`, 3.4); Game.store(); }
  }
};
{
  /* hitting the thief is no crime, and the money falls out */
  const hurt = Folk.hurt; Folk.hurt = function (p, dmg, d, f = 3, part = 'chest', down, remote) { const e = Thief.e; if (!e || e.a !== p || e.phase === 'near' || remote || p.remote) return hurt.call(this, p, dmg, d, f, part, down, remote); hurt.call(this, p, dmg, d, f, part, down, true); Thief.caught(e); };
  INTER.push((add, a, m) => { const e = Thief.e; if (m !== 'street' || !e || e.phase === 'near' || Game.veh) return; const p = e.a.rag ? e.a.rag.P[0] : e.a; add(p.x, p.z, 2.6, 'Grab the pickpocket', () => Thief.caught(e), -3); });
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode === 'street') Thief.update(dt, this.P); };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (Thief.e && this.mode !== 'street') Thief.end(Thief.e, Thief.e.took ? 'gone' : ''); };
  const dots = Posse.dots; Posse.dots = function () { const L = dots.call(this), e = Thief.e; if (e && e.phase !== 'near') { const q = e.a.rag ? e.a.rag.P[0] : e.a; L.push({ x: q.x, z: q.z, c: '#ff8a1c', r: 7, edge: 1 }); } return L; };
  const sky = DevUI.sky; DevUI.sky = function () { const base = sky.call(this); if (!Dev.on) return base; return base + this.seg([this.b('Send a pickpocket', () => { if (Thief.e) { UI.toast('One is at it already', '', 2); return; } if (Net.id) { UI.toast('Solo play only', 'Leave the room first.', 2); return; } if (Game.save.cash < 1) { UI.toast('Nothing to take', 'You have no cash.', 2); return; } if (!Thief.start(Game.P, 60)) UI.toast('Nobody close enough', 'Try a busier street.', 2); })]); };
}
