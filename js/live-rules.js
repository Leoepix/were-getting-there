/* live-rules.js (last of the live files): the 1:1 map's own rules, shops and films in the full game (js/live.js).
   The 1:1 build has its own version of bosses, friend quests, stamps, jobs, races, events, shops and the opening film.
   Where it and the original game both have something, the 1:1 version counts: its numbers are read from its own files
   (Bosses.LEVEL, HP and AT, FriendKit.XP, Stamps, CityJobs.XP and LANES, Events.LEVEL, Depths.HP and XP), so changing them there
   changes them here. Everything it lacks (rooms, homes, banks, dealers, river, med spa, SEPTA+) stays the original's.
   Other files ask through Live.rules, which is undefined on /classic.html and with ?maponly. */
'use strict';
const LiveRules = Live.want ? (() => {
  const P = Game.P, S = () => Game.save, wrap = (o, k, f) => { const w = o[k]; o[k] = function (...a) { return f.call(this, w, ...a); }; };
  const street = id => id in LTS, enemy = id => EN[LBOSS[id] ? BOSSKEY[LBOSS[id]] : id];
  /* what an event needs. `chrome` and the like are the 1:1 map's names for them */
  const may = k => Skills.me() >= (Events.LEVEL[k] || 1);

  /* ---- money: the shops and jobs of the 1:1 map pay through the full game's cash or debit card ---- */
  Object.defineProperty(Ride, 'cash', { configurable: true, get: () => Bank.available() });
  Ride.pay = n => { n = Math.ceil(n); if (!(n > 0)) return true; if (Bank.pay(n, 'Shop')) { UI.hud(); return true; } Snd.play('bad'); UI.toast(`$${n} needed. ${Bank.paymentLabel()}`, 'Work, races and deliveries all pay.', 3); return false; };
  Ride.earn = (n, why, quiet) => Game.earn(Math.round(n), why, quiet); Ride.store = () => { Game.store(); return true; };
  Hero.heal = n => { const m = Game.maxHp(); S().hp = clamp(n ?? m, 1, m); UI.hud(); };
  { const f = Hero.stat; Hero.stat = k => k === 'health' && Live.on ? Game.maxHp() : f(k); }
  Guns.give = w => { Arms.give(w); S().items[w] = 1; UI.weapons(); };
  { const f = Guns.equip; Guns.equip = function (w) { const i = Game.arms().indexOf(w); if (i < 0) return f?.apply(this, arguments); Game.wpn = i; UI.weapons(); }; }

  Object.assign(SAVE0_EXTRA, { bag: {}, boost: 0 });
  Quests.ate = Quests.wear = () => { };
  const bag = () => S().bag && typeof S().bag === 'object' ? S().bag : S().bag = {};

  /* ---- bosses: open by level, as strong as there, in the same places, a tenth weaker after every loss ---- */
  const lost = {};
  for (const id in Bosses.HP) enemy(id).hp = Bosses.HP[id];
  for (const n of [1, 2, 3]) EN['grid' + n].hp = Depths.HP['grid' + n];
  EN.pylon.hp = Depths.HP.pylon;
  for (const id in LTS) LTS[id].need = 0;
  Story.open = id => !s8().lt.includes(id) && Skills.me() >= Bosses.LEVEL[id];
  PassportProgress.lineReady = (id, s) => id in LBOSS && Skills.me() >= Bosses.LEVEL[id];
  wrap(Lair, 'init', function (f) { f.call(this); for (const id in Bosses.AT) { const [x, z, a] = Bosses.AT[id], q = roadAt(x, z, 60); Object.assign(LTS[id], { x, z, a, r: q ? q.r : null }); } });
  wrap(Game, 'encounter', function (f) {
    const b = this.pend?.boss; f.call(this); if (!b || !Combat.boss) return; const n = Math.min(4, lost[b] || 0), o = Combat.o, l = o.onLose, w = o.onWin;
    if (n) { Combat.boss.hp = Combat.boss.max * (1 - .1 * n); this.pop(Combat.boss.m, 3.4, 'STILL CRACKED', '#ffd23f'); }
    o.onLose = (...a) => { lost[b] = (lost[b] || 0) + 1; return l?.(...a); }; o.onWin = (...a) => { delete lost[b]; return w?.(...a); };
  });
  wrap(Dungeon, 'arrive', function (f, k) { if (k > s8().lv && !Dev.on) Skills.award(Depths.XP.floor); return f.call(this, k); });

  /* ---- XP: what levels.js pays for each thing the first time ---- */
  function xp(id) {
    const [k, n] = id.split(':');
    if (k === 'stamp') return Stamps.FIRST; if (k === 'friend') return FriendKit.XP[n]; if (k === 'artist') return FriendKit.XP.bryce;
    if (k === 'boss') { const l = Object.keys(LBOSS).find(q => LBOSS[q] === n || BOSSKEY[LBOSS[q]] === n || BOSSKEY[n] === BOSSKEY[LBOSS[q]]); return l && 300 + 20 * Bosses.LEVEL[l]; }
    if (k === 'lt') return 300 + 20 * Bosses.LEVEL[n]; if (k === 'shell') return Depths.XP.shell; if (k === 'finale') return Depths.XP.end;
    if (k === 'race') return CityJobs.XP.medal; if (k === 'job' || k === 'shift') return CityJobs.XP.star;
  }
  const again = () => { if (!Dev.on) Skills.award(CityJobs.XP.again); };
  wrap(Work, 'pay', function (f, ...a) { f.apply(this, a); again(); });

  /* ---- stamps: XP for one skill of your choice for the stamp and for every new star, no perks ---- */
  Game._stamp = Game.stamp = function (h, st) {
    const s = this.save, had = s.stamps[h.id] || 0, n = Math.min(3, st); if (s.target === h.id) s.target = null;
    if (n <= had) { UI.toast('Already stamped', '★'.repeat(had), 2); UI.hud(); Inp.lock(); return; }
    s.stamps[h.id] = n; s.boost = (s.boost || 0) + (n - had) * Stamps.STAR; Snd.play('stamp'); this.shake(.2); this.store(); this.reguide(); UI.hud();
    Stamps.choose({ id: h.id, area: h.area, n: h.name }, had);
  };
  wrap(UI, 'pause', function (f, ...a) {
    f.apply(this, a); const row = document.querySelector('#pause-menu .pause-actions'), n = S().boost || 0; if (!row) return;
    if (!$('p-bag') && Object.keys(bag()).length) { const b = document.createElement('button'); b.id = 'p-bag'; b.textContent = 'Food in your bag'; b.onclick = () => Bag.open(); row.append(b); }
    if (!n || $('p-boost')) return;
    const b = document.createElement('button'); b.id = 'p-boost'; b.textContent = `Stamp boost · ${n} XP to place`; b.onclick = () => Stamps.choose(); row.append(b);
  });

  /* ---- races: the gates and times measured on the 1:1 map's roads ---- */
  wrap(Race, 'init', function (f) {
    f.call(this);
    for (const R of RACES) {
      const L = CityJobs.LANES[R.id]; if (!L) continue; const g = CityJobs.goals(R);
      R.p = L.p.map(([x, z], i) => { const q = roadAt(x, z, 40); return { x, z, a: i ? q ? q.r.ang(q.s) : 0 : L.a, r: q && q.r, sd: q ? q.sd : 1 }; });
      Object.assign(R, { x: L.p[0][0], z: L.p[0][1], len: L.len, reach: L.w, gold: g.gold, silver: g.silver, bronze: g.bronze });
    }
  });
  wrap(Race, 'done', function (f, ...a) { f.apply(this, a); again(); });

  /* ---- events: from which level each kind starts. What the 1:1 map calls it is in brackets in the comments ---- */
  for (const k in Ev8.K) Ev8.K[k].act = 1;
  const LEAD = { minutes: 'leak', meter: 'meter', chrome: 'chrome' };
  { const K = Ev8.K; wrap(Ev8, 'spawn', function (f, at, k) { if (k) return f.call(this, at, k); const no = Object.keys(K).filter(q => LEAD[q] && !may(LEAD[q])); for (const q of no) K[q].act = 99; try { return f.call(this, at); } finally { for (const q of no) K[q].act = 1; } }); }

  /* ---- shops: the real buildings' own doors and rooms (js/stores.js) ---- */
  const KEEP = new Set(); // buildings a place of the full game has moved into keep that place's door
  function shops() {
    if (!Stores.on) return; for (const P9 of PLACES) if (LivePlaces.hosted(P9)) KEEP.add(P9.baked[3]);
    Guns.on('shot', StoreKinds.scare); Bag.init(null); bag(); { const f = Bag.stand; Bag.stand = q => { bag(); Inp.unlock(); f(q); }; const o = Bag.open; Bag.open = (...a) => { bag(); Inp.unlock(); o(...a); }; }
    INTER.push((add, a, m) => { const n = Stores.near; if (m === 'street' && n && !Game.veh && !Combat.on && !Under()) a.push([-.2, n.u.say(n.U), () => n.u.act(n.U)]); });
    wrap(DevUI, 'places', function (f, ...a) {
      const l = f.apply(this, a); if (!l.some(q => q.shop1)) for (const k of Object.keys(StoreKinds.NAMES)) { const q = nearest(k); if (q) l.push({ k: 'Shops', n: StoreKinds.NAMES[k] + ': ' + q[0], s: 'Walk in through the door', x: q[1], z: q[2], shop1: 1 }); } return l;
    });
  }
  const nearest = k => ShopNames.every(k).reduce((a, q) => { const d = Math.hypot(q[1] - P.x, q[2] - P.z); return !a || d < a[3] ? [...q.slice(0, 3), d] : a; }, null);

  /* ---- super speed: what stands in the way of the train or bus you are on blows up (js/clear-way.js) ---- */
  function traffic(x, z, far, add) {
    if (Net.id) return; const box = (c, L, w, end) => add(c.x, c.z, c.y || 0, c.a, L, w, c.v || 0, end);
    for (const c of Cars.a) if (c.r && c.f > .3 && !(c.fuse > 0)) box(c, 2.3, .95, () => { c.hp = 0; c.fuse = .01; c.remoteFuse = 1; });
    for (const c of [...Heat.cops, ...Posse.cars]) if (!(c.fuse > 0)) box(c, 2.4, 1, () => { c.hp = 0; c.fuse = .01; c.remoteFuse = 1; });
    for (const h of [...Hail.a]) if (h.T && h.T !== Game.T) { const g = h.T.car.root, p = g.position, d = dim(h.l); add(p.x, p.z, p.y - d.fl, g.rotation.y, d.L / 2, 1.3, h.T.v || 0, () => { const { x, y, z } = p; Hail.back(h); Force.quietly(() => Boom.at(x, y + .8, z, 7, 120, 0)); }); }
  }

  /* ---- the opening film and the parade (js/story-film.js) ---- */
  const seen = [];
  const film = {
    /* a friend's corner, in the shape the film's own places have */
    place(id) { if (id === 'tower') { const Q = HUBS[0].P, q = L2W(Q, 0, 4); return { x: q.x, z: q.z, n: 'Tower Theater', spot: { x: q.x, y: Live.ground(q.x, q.z), z: q.z, a: Q.ry } }; } const F = FRIENDS[id]; return { x: F.x, z: F.z, g: F.m, spot: { x: F.x, y: Live.ground(F.x, F.z), z: F.z, a: F.ry || 0 } }; },
    on() { if (Game.veh) Drive.off(1); if (Talk.on) Talk.close?.(); UI.card(null); W.cam.removeFromParent(); W.scene.add(W.cam); if (Game.hand) Game.hand.visible = false; UI.show('hud', false); },
    off() { this.clear(false); Rebuild.unfly(); if (Game.hand) Game.hand.visible = true; UI.show('hud', true); },
    /* an empty street for the shots that bring their own cars and crowd */
    clear(on) { if (!on) { for (const m of seen.splice(0)) m.visible = true; return; } for (const m of W.city.children) if (m.isInstancedMesh && m.visible) { m.visible = false; seen.push(m); } },
    tick(dt, v) { if (!seen.length) { updateCars(dt, v, v.y); updatePeds(dt, v, 0); } }
  };
  const opening = () => { Learn9.at = film.place('tower').spot; Film.opening(); };
  Open9.play = done => opening();
  wrap(Game, 'finale', function (f) {
    if (!(s8().shell && s8().end)) return f.call(this); const s = this.save; s.done = true; this.store(); Snd.combat = false; Snd.style = 'hub'; if (Combat.on) Combat.end(true);
    const T = this.T; if (T?.grp) { W.cam.removeFromParent(); W.scene.add(W.cam); this.kill(T); } this.T = null; Film.parade();
  });
  /* the card at the end of the parade is the full game's own card */
  FriendKit.card = (html, buttons) => { UI.card(html + `<div class="row">${buttons.map((b, i) => `<button class="${i ? '' : 'big'}" data-b="${i}">${esc(b[0])}</button>`).join('')}</div>`, 1); $('card').querySelectorAll('[data-b]').forEach(e => e.onclick = () => { UI.card(null); buttons[+e.dataset.b][1]?.(); }); };

  return { may, xp, shops, traffic, film, opening, nearest, KEEP, lost };
})() : null;
if (LiveRules) Live.rules = LiveRules;
