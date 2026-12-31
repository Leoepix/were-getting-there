/* room-world.js: what goes on in the street, shared by everybody in a room.
   One player's game, the leader's, runs the people and cars around a group (room-crowd.js, room-traffic.js). It also runs whatever those people do: attackers with
   a knife or a gun, the police after them, pickpockets, bystanders who shoot back, drivers who have had enough. The others are shown it: poses come with the crowd,
   police, helicopters, tanks and buses with `units` (room-play.js), and everything else is a short message, {t:'world', k, a}, that server/room.js checks.
   To let one of these go for somebody else than its own player, `as` lends the game that player's place for as long as a call takes; whatever would have hurt,
   paid or told the player goes to them instead. Storms, takeovers and parties are the same everywhere: whoever's game starts one announces it, and the others
   build it at the same place. Run node --test raw/rig/room-world.test.cjs. */
'use strict';
const RoomWorld = {
  NEAR: 120, CAUSES: ['', 'Somebody with a knife got you', 'Somebody shot you', 'A police car ran you over', 'You held up traffic for too long', 'Somebody shot back'],
  who: null, cause: 0, rows: [], ft: 0, st: 0, robbed: null,
  on: () => !!Net.world && !!Net.id && RoomPlay.street(),
  say(k, a, id) { return Net.send(id ? { t: 'world', k, id, a } : { t: 'world', k, a }); },
  round: v => Math.round(v * 100) / 100,
  /* the other players out here, those in a car they don't drive left out */
  others() { return Net.world && Net.a.size && !Net.guest ? [...Net.a.values()].filter(q => q.open && !q.driver && RoomPlay.near(q.x, q.y, q.z, this.NEAR)) : []; },
  /* for the cheats: only whoever runs this street can start something on it */
  elsewhere() { if (!Net.guest) return false; UI.toast('Ask ' + (Net.roster.get(RoomTraffic.leader || RoomCrowd.leader) || 'the other player'), 'This street runs in their game. Or start it a block away.', 3); return true; },
  harm(q, power, cause, x = 0, z = 0) { this.say('harm', [Math.round(clamp(power, 1, 999)), cause, this.round(clamp(x, -20, 20)), this.round(clamp(z, -20, 20))], q.id); },

  /* f as if player q were the one playing here */
  as(q, f, cause = 0) {
    const G = Game, W9 = this, own = { P: G.P, veh: G.veh, hurt: G.hurt, earn: G.earn, killed: G.killed, toast: UI.toast, wound: Law.wound, dead: Sand.dead, inv: G.inv }; let paid = 0;
    G.P = { x: q.x, y: q.y, z: q.z, yaw: q.yaw || 0, pitch: 0, kx: 0, kz: 0, vy: 0 }; G.veh = null; Sand.dead = 0; G.inv = 0; this.who = q;
    G.hurt = d => W9.harm(q, d, W9.cause); Law.wound = d => W9.harm(q, d, W9.cause); G.earn = n => { paid += n; }; UI.toast = () => { }; this.cause = cause;
    try { return f(); } finally {
      G.P = own.P; G.veh = own.veh; G.inv = own.inv; Sand.dead = own.dead; G.killed = own.killed; UI.toast = own.toast; this.who = null;
      /* these belong to the object only if somebody set them there */
      G.hurt = own.hurt; G.earn = own.earn; Law.wound = own.wound;
      if (paid >= 1) this.say('pay', [Math.min(40, Math.round(paid))], q.id);
    }
  },

  /* ---------- what others did to the people here ---------- */
  /* somebody with a knife, a gun or your money, as the crowd's poses show it */
  armed: p => !!p?.remote && p.gv >= 10,
  /* a follower hit one of the people here */
  struck(m, p, D, part) {
    const q = Net.a.get(m.id), bad = Knife.of(p) || Thief.e?.a === p && Thief.e.phase !== 'near'; if (!q || !bad) { Folk.hurt(p, m.power, D, m.force, part, m.down, true); const e = Owners.of(p); if (e?.foe && p.r) { e.foe = null; e.at = m.id; } return; }
    this.as(q, () => { const e = Knife.of(p); Folk.hurt(p, m.power, D, m.force, part, m.down, false); if (e) e.peer = 0; });
  },
  /* a follower attacked somebody: people run from them, and whoever has a gun aims at them */
  raise(q, gun) { this.as(q, () => Owners.look(gun)); Panic.other(q, gun); },

  /* ---------- shots and beams ---------- */
  effect(k, p, d, n) { if (this.quiet || !this.on() || !Net.a.size || this.rows.length > 11) return; this.rows.push([k, ...[p.x, p.y, p.z, d.x, d.y, d.z, clamp(n, 0, 400)].map(this.round)]); },
  beam(T, pods, c) { const p = T.car.root.position, x = c.m ? c.m.position.x : c.x, z = c.m ? c.m.position.z : c.z; if (this.on()) for (const o of pods) { const w = T.car.root.localToWorld(o.clone()); if (Math.hypot(p.x - Game.P.x, p.z - Game.P.z) < 300) this.effect(1, w, { x: x - w.x, y: (c.m ? c.m.position.y : c.y || 0) + .8 - w.y, z: z - w.z }, 0); } },
  /* a car the buses blew up */
  burnt(id, x, y, z, a) { if (this.on()) { Net.send({ t: 'wreck', model: id || 'commuter', a: [x, y, z, a % TAU] }); this.effect(2, { x, y: y + .6, z }, { x: 0, y: 0, z: 0 }, 4.6); } },
  show([k, x, y, z, dx, dy, dz, n]) {
    const o = V3(x, y, z), d = V3(dx, dy, dz), far = Math.hypot(x - EYE.p.x, z - EYE.p.z); if (far > 260) return;
    if (k === 0) { if (d.lengthSq() < .1) return; this.quiet = 1; try { Law.tracer(o, d.normalize(), n); } finally { this.quiet = 0; } if (far < 110) Arms.noise('pistol'); }
    else if (k === 1) {
      const L = d.length(); if (L < .5) return; const m = new T3.Mesh(this.tube ||= new T3.CylinderGeometry(.05, .05, 1, 8, 1, true), this.red ||= new T3.MeshBasicMaterial({ color: new T3.Color(5, .35, .2), transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.scale.y = L; m.frustumCulled = false; m.position.copy(o).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); W.city.add(m); Arms.tr.push({ m, t: .9 }); if (far < 90) Snd.play('zap');
    } else if (k === 2) { Boom.show(x, y, z, n); if (far < 170) { Snd.play('boom'); Game.shake(clamp(.7 - far / 60, 0, .6)); } }
  },

  /* ---------- messages ---------- */
  receive(m) {
    const q = Net.a.get(m.id), a = m.a; if (!q || !RoomPlay.street()) return;
    switch (m.k) {
      case 'fx': for (const r of a) this.show(r); return;
      case 'raise': if (!Net.guest) this.raise(q, a[0]); return;
      case 'grab': if (!Net.guest && Thief.e?.peer === m.id && Math.hypot(q.x - (Thief.e.a.rag ? Thief.e.a.rag.P[0] : Thief.e.a).x, q.z - (Thief.e.a.rag ? Thief.e.a.rag.P[0] : Thief.e.a).z) < 6) this.settle(Thief.e, 0); return;
      case 'harm': {
        if (!Game.playing()) return; const v = Game.veh; if (a[1] === 4) { const { x, y, z } = Game.P; Boom.show(x, y + .7, z, 3.4); Snd.play('boom'); Game.shake(.7); }
        if (v) { Boom.mine(v, a[1] === 4 ? 999 : a[0] * .5); return; } const P = Game.P; if (!Dev.god && !sb().god) Game.killed = this.CAUSES[a[1]] || '';
        if (a[1] === 1) Snd.play('swish'); P.kx += a[2]; P.kz += a[3]; if (Math.hypot(a[2], a[3]) > 2) { P.vy = Math.max(P.vy || 0, 3); P.y += .05; } if (a[1] === 2 || a[1] === 5) Law.wound(a[0]); else Game.hurt(a[0], a[1] === 1 ? 0 : 1); if (!Sand.dead && Game.save.hp > 0) Game.killed = ''; return;
      }
      case 'seen': UI.toast(a[0] ? 'Somebody is aiming at you' : 'They saw you', 'Run, or put them down.', 2.6); Snd.play('alarm'); return;
      case 'pay': Game.earn(a[0], 'For stopping them'); return;
      case 'rob': this.rob(m.id, a); return;
      case 'loot': this.loot(a); return;
      case 'storm': Disasters.join(a); return;
      case 'takeover': Takeovers.join(a); return;
      case 'party': PartyEvents.join(a); return;
    }
  },

  /* ---------- the pickpocket and somebody else's pocket ---------- */
  /* the one robbed: they see who it is, and can catch them like their own */
  rob(id, [slot, serial]) {
    const S = Game.save; if (Thief.e || Thief.bag || !(S.cash >= Thief.LEAST)) return; const took = Thief.share(S.cash); S.cash -= took; const m = Thief.mesh(); m.visible = false; W.city.add(m); m.userData.arrow.visible = true;
    Thief.e = { a: RoomCrowd.roster.get(slot) || {}, id: -1, serial, peer: 0, from: id, remote: 1, phase: 'run', t: 0, took, left: Thief.TIME, m }; UI.hud(); Snd.play('swish'); Snd.play('bad');
    UI.toast('Pickpocket!', `Somebody took ${$n(took)}. Black backpack, orange arrow. You have a minute.`, 5);
  },
  /* 0 you have it back, 1 they got away with it, 2 they dropped the bag here */
  loot([k, x, y, z]) {
    const e = Thief.e; if (!e?.remote) return; if (k === 0) { this.back(e); return; } if (k === 1) { Thief.end(e, 'gone'); return; }
    const m = Thief.mesh(), { pack, arrow } = m.userData; y = groundY(x, z, y + .5); pack.position.set(x, y + .12, z); pack.rotation.set(-Math.PI / 2, rnd(0, 6), 0); arrow.visible = true; W.city.add(m); Thief.bag = { m, x, y, z, took: e.took, left: 120 }; e.took = 0; Thief.end(e, ''); Snd.play('coin'); UI.toast('They dropped the bag', 'Your money is in it. Go pick it up.', 4);
  },
  back(e) { Game.save.cash += e.took; e.took = 0; Snd.play('coin'); UI.toast('You got it back', 'All of it.', 3.4); Thief.end(e, ''); UI.hud(); Game.store(); },
  /* on the victim's screen */
  follow(e, dt, P) {
    e.t += dt; e.left -= dt; if (!Net.guest || !Net.roster.has(e.from)) { this.back(e); return; } if (e.left < -4) { Thief.end(e, 'gone'); return; }
    const p = e.a, here = p.r && p.remote?.[1] === e.serial; e.m.visible = !!here; if (!here) return; const d = Math.hypot(p.x - P.x, p.z - P.z); Thief.pose(e, d); Thief.draw(e, d);
  },
  /* in the leader's game, for a victim who is somebody else */
  settle(e, k, x = 0, y = 0, z = 0) { if (e.took) this.say('loot', [k, ...[x, y, z].map(this.round)], e.peer); e.took = 0; if (k < 2) { e.peer = 0; Thief.end(e, ''); } },

  /* ---------- the leader's helicopters and so on are drawn by room-play.js; storms and gatherings are announced ---------- */
  announce() {
    if (!Net.a.size) return; const D = Disasters.current, T = Takeovers.active, E = PartyEvents.active;
    if (D && !D.guest) this.say('storm', [Object.keys(Disasters.types).indexOf(D.id), D.ox, D.oz, D.angle, D.t].map((v, i) => i ? this.round(v) : v));
    if (T && !T.guest) this.say('takeover', [this.round(T.x), this.round(T.z), T.radius, clamp(T.left, .1, 200), T.live, T.fled ? 1 : 0, T.ids?.[0] ?? 0, T.ids?.[1] ?? 1].map((v, i) => i < 5 ? Math.round(v * 1000) / 1000 : v));
    if (E && !E.guest) this.say('party', [E.kind === 'rave' ? 1 : 0, this.round(E.x), this.round(E.z), clamp(E.left, .1, 300), ...PartyEvents.track]);
  },
  tick(dt) {
    if (!this.on()) { this.rows.length = 0; return; }
    if ((this.ft -= dt) <= 0 && this.rows.length) { this.ft = .15; this.say('fx', this.rows.splice(0, 12)); }
    if ((this.st -= dt) <= 0) { this.st = 3; this.announce(); }
  },
  now() { this.st = 0; }
};
{
  const tracer = Law.tracer; Law.tracer = function (o, d, t) { RoomWorld.effect(0, o, d, t); return tracer.call(this, o, d, t); };

  /* ---------- attackers go for whoever is nearest ---------- */
  const act = Knife.act; Knife.act = function (p, dt) {
    const e = this.of(p); if (!e || !Net.world || !Net.a.size) return act.call(this, p, dt); let q = e.peer && Net.a.get(e.peer);
    if (e.peer && (e.phase !== 'you' || !q?.open || q.driver || q.k)) { e.peer = 0; q = null; if (e.phase === 'you') { e.phase = 'hunt'; e.v = null; e.calm = 3; if (e.left < 1) this.flee(e); } }
    if (q) { const r = RoomWorld.as(q, () => act.call(this, p, dt), e.gun ? 2 : 1); if (e.phase !== 'you') e.peer = 0; return r; }
    if (e.phase === 'hunt' && e.n > 0 && !(e.calm > 0)) for (const o of RoomWorld.others()) if (!o.k && Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(Game.P.x - p.x, Game.P.z - p.z) && RoomWorld.as(o, () => this.sees(e, Game.P))) { e.peer = o.id; e.phase = 'you'; e.yt = 0; e.jab = .5; this.release(e); RoomWorld.say('seen', [e.gun ? 1 : 0], o.id); break; }
    return act.call(this, p, dt);
  };

  /* ---------- people who shoot back ---------- */
  const draw = Owners.draw, back = Owners.act; Owners.draw = function (p, foe) { const n = this.L.length, r = draw.call(this, p, foe); if (!foe && RoomWorld.who && this.L.length > n) this.L.at(-1).at = RoomWorld.who.id; return r; };
  Owners.act = function (p, dt) { const e = this.of(p), q = e?.at && Net.a.get(e.at); if (!e?.at) return back.call(this, p, dt); if (!q?.open) { this.end(e); return false; } return RoomWorld.as(q, () => back.call(this, p, dt), 5); };
  const raise = Panic.raise; Panic.raise = function (gun) { if (Net.guest) { if (!((RoomWorld.rt || 0) > U.time.value)) { RoomWorld.rt = U.time.value + .7; RoomWorld.say('raise', [gun ? 1 : 0], RoomCrowd.leader || RoomTraffic.leader); } return; } return raise.call(this, gun); };
  /* shooting at somebody who attacks people is no crime for anybody */
  const live = Knife.live; Knife.live = function (P = Game.P, r = 90) { if (Net.guest) for (const p of RoomCrowd.roster.values()) if (RoomWorld.armed(p) && Math.hypot(p.x - P.x, p.z - P.z) < r) this.since = U.time.value; return live.call(this, P, r); };

  /* ---------- the pickpocket picks anybody ---------- */
  const start = Thief.start; Thief.start = function (P, far) {
    const L = Net.id ? RoomWorld.others().filter(q => !q.k) : [], q = L.length && Math.random() < L.length / (L.length + 1) ? pick(L) : null; if (!q || far > 22) return start.call(this, P, far);
    if (!RoomWorld.as(q, () => start.call(this, Game.P, far))) return false; this.e.peer = q.id; return true;
  };
  const near = Thief.act; Thief.act = function (p, dt) { const e = this.e, q = e?.peer && Net.a.get(e.peer); return q ? RoomWorld.as(q, () => near.call(this, p, dt)) : near.call(this, p, dt); };
  const take = Thief.take; Thief.take = function (e) {
    if (!e.peer) return take.call(this, e); const p = e.a, S = Game.save, cash = S.cash; if (p.k >= 12) { this.end(e, ''); return; }
    S.cash = 100; try { take.call(this, e); } finally { S.cash = cash; } e.took = 1; e.m.userData.arrow.visible = false; UI.hud(); RoomWorld.say('rob', [RoomCrowd.slot(p), p.spawnId], e.peer);
  };
  const tick = Thief.tick; Thief.tick = function (e, dt, P) {
    if (e.remote) return RoomWorld.follow(e, dt, P); if (!e.peer) { if (Net.guest && e.took) { RoomWorld.back(e); return; } return tick.call(this, e, dt, P); }
    const q = Net.a.get(e.peer); if (!q?.open || Net.guest) { e.took = 0; e.peer = 0; this.end(e, ''); return; } if (e.phase !== 'near' && e.left - dt <= 0 || !e.a.r && !e.a.rag) { RoomWorld.settle(e, 1); return; }
    const draw = this.draw, quiet = this.quiet; this.draw = () => { }; this.quiet = () => false; try { RoomWorld.as(q, () => tick.call(this, e, dt, Game.P)); } finally { this.draw = draw; this.quiet = quiet; } if (this.e === e && e.phase !== 'near') e.m.userData.arrow.visible = false;
  };
  const drop = Thief.drop; Thief.drop = function (e, x, z) { if (e?.remote) return false; if (!e?.peer || e !== this.e || !e.took) return drop.call(this, e, x, z); const y = e.a.y ?? Game.P.y; e.phase = 'flee'; e.t = 0; RoomWorld.settle(e, 2, x, y, z); return true; };
  const caught = Thief.caught; Thief.caught = function (e) { if (e?.peer) return false; if (!e?.remote) return caught.call(this, e); RoomWorld.say('grab', [], e.from); return true; };
  const hurt = Folk.hurt; Folk.hurt = function (p, ...a) { if (p.remote && Thief.e?.remote && Thief.e.a === p) { const n = Heat.add; Heat.add = () => { }; try { return hurt.call(this, p, ...a); } finally { Heat.add = n; } } return hurt.call(this, p, ...a); };
  /* the leader sees nothing of a robbery that isn't theirs */
  const dots = Posse.dots; Posse.dots = function () {
    const e = Thief.e, hide = e?.peer ? e : null; if (hide) Thief.e = null; let L; try { L = dots.call(this); } finally { if (hide) Thief.e = hide; } if (!Net.world) return L;
    for (const q of RoomPolice.remote.values()) if (q.kind < 5) L.push({ x: q.x, z: q.z, c: q.kind === 4 ? '#ff4a3a' : q.kind === 3 ? '#7fb0ff' : '#2f8bff', r: q.kind === 4 ? 8 : q.kind === 0 || q.kind === 3 ? 6 : 4 });
    for (const p of RoomCrowd.roster.values()) if (p.r && RoomWorld.armed(p)) L.push({ x: p.x, z: p.z, c: '#ff2a3c', r: 7, edge: 1 }); return L;
  };

  const step = Game.step; Game.step = function (dt) { step.call(this, dt); if (Net.world && dt > 0) { RoomWorld.tick(dt); RoomWeapons.tick(); } };
}

/* The knife or gun in the hand of somebody who is a copy: the pose says what they hold. */
const RoomWeapons = {
  held: new Map(),
  tick() {
    const seen = new Set(); if (Net.guest) for (const p of RoomCrowd.roster.values()) if (p.r && !p.rag && RoomWorld.armed(p)) {
      seen.add(p); const code = p.gv, gun = code >= 30, face = code >= 20 && code < 30; let h = this.held.get(p); if (h && h.gun !== gun) { this.drop(p); h = null; }
      if (!h) { let m; if (gun) { const g = new GB(); GUNM.pistol(g); m = g.mesh(MAT.vc, false); } else m = Knife.mesh(); W.city.add(m); this.held.set(p, h = { m, gun }); }
      /* the pace is what is left of the code */
      const pace = code % 10, gv = p.gv; p.gv = !face && running(pace) ? 4 : Math.min(pace, 1.7); try { if (gun) Owners.pose({ p, m: h.m, aim: code >= 40 }); else Knife.hold(h.m, p, face, clamp(code - 20)); } finally { p.gv = gv; }
    }
    for (const p of [...this.held.keys()]) if (!seen.has(p)) this.drop(p);
  },
  drop(p) { disposeTree(this.held.get(p).m); this.held.delete(p); }
};
