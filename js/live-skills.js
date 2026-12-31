/* live-skills.js: the gun skills, perks, sounds, bows and flames of the 1:1 map in the full game (js/live.js).
   skills.js, skill-map.js and gun-perks.js are unchanged in what they decide. They speak to guns.js through
   Guns.hook, Guns.marks, Guns.knock and so on; here the same names reach the game's own shooting (arms.js),
   enemies (combat.js), officers (law.js) and people (sandbox.js) instead.
   Enemies, officers and attackers give XP. Bystanders give none. */
'use strict';
const LiveSkills = Live.want ? (() => {
  const H = Guns.hook, P = Game.P, all = new WeakMap(), busy = new Set(), soon = [];
  let busyHit = 0, ctx = null, shot = null, held = null, fired = 9, box;
  /* ---- who can be hit, in the shape gun-perks.js expects ---- */
  class Mark {
    constructor(kind, o) { this.kind = kind; this.o = o; this.jolt = this.duck = this.blind = this.seen = 0; this.burn = this.paid = null; const hp = o.hp === undefined ? 60 : o.hp; this.max = Math.max(1, hp); }
    get p() { return this.kind === 'foe' ? this.o.m.position : this.o; }
    get x() { return this.p.x; } get y() { return this.p.y || 0; } get z() { return this.p.z; }
    get boss() { return !!this.o.boss; }
    get up() { const o = this.o; return this.kind === 'foe' ? !o.dead && o.hp > 0 : this.kind === 'cop' ? o.hp > 0 && (Law.a.includes(o) || Posse.men.includes(o)) : !!o.r && !o.rag; }
    get run() { return this.kind === 'ped' ? this.o.fl > 0 || !!this.o.fear : true; }
    get hostile() { return this.kind !== 'ped' || !!Knife.of(this.o); }
    get level() { return this.hostile ? Skills.me() + (this.boss ? 5 : 0) : 0; }
  }
  const mark = (kind, o) => { let q = all.get(o); if (!q || kind === 'ped' && !q.up && !q.burn) all.set(o, q = new Mark(kind, o)); return q; };
  function gather() {
    const a = Combat.list.filter(e => !e.dead).map(e => mark('foe', e));
    if (outside()) { for (const o of [...Law.a, ...Posse.men]) a.push(mark('cop', o)); for (const e of Knife.L) if (e.a?.r && !e.a.rag) a.push(mark('ped', e.a)); }
    Guns.marks.splice(0, Infinity, ...a);
  }
  /* A hit on its way: perks first, then the game's own damage, then XP. */
  function meet(kind, o, dmg, part, d, apply) {
    const c = ctx, q = mark(kind, o), hostile = q.hostile, level = q.level, before = o.hp === undefined ? 60 : o.hp;
    const e = { q, dmg, part, d: d || c.d || V3(0, .1, 0), f: 4, gun: c.w, kind: Guns.kind(c.w), distance: Math.hypot(q.x - P.x, q.y - P.y, q.z - P.z), up: 0, burn: !!c.burn, blast: !!c.blast };
    H.damage(e); c.met = q; shot?.hits.add(q); ctx = null;
    try { apply(e.dmg); } finally { ctx = c; }
    if (!hostile) return;
    const down = kind === 'foe' ? o.dead || o.hp <= 0 : kind === 'cop' ? o.hp <= 0 : !Knife.of(o) || !(o.r || o.rag), took = down ? before : clamp(before - (o.hp === undefined ? before - e.dmg : o.hp), 0, before);
    const w = { ...e, target: { get max() { return q.max; }, level, get paid() { return q.paid; }, set paid(v) { q.paid = v; }, unaware: false }, damage: e.dmg, took };
    Guns.tell('hit', w); if (down) { Guns.tell('down', w); q.burn = null; }
  }
  /* where on an enemy of the game's fights a bullet lands: those only know head or not */
  function limb(e, head) {
    if (head) return 'head'; const { o, d } = ctx; if (!o || !d) return 'chest'; const p = e.m.position, l = d.x * d.x + d.z * d.z || 1, u = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / l, k = e.D.scale || 1, y = (o.y + d.y * u - p.y) / (e.D.h * k), side = Math.abs((p.x - o.x) * d.z - (p.z - o.z) * d.x) / Math.sqrt(l);
    return y < .45 ? 'leftLeg' : side > e.D.r * k * .55 ? 'leftArm' : 'chest';
  }
  const near = (s, e) => { const a = s.m.position, b = e.m.position; return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < (s.boom || 0) + 3; };
  {
    const hit = Combat.hit; Combat.hit = function (e, dmg, crit, quiet) {
      if (e.dead || e.hp <= 0) return hit.apply(this, arguments); let own = false;
      // a flare or, indoors, a rocket on its way
      if (!ctx && !busyHit) { const s = this.shots.find(s => s.src && !s.dead && near(s, e)); if (s) { ctx = { w: s.src, blast: 1 }; own = true; } }
      if (!ctx) return hit.apply(this, arguments);
      try { meet('foe', e, dmg, limb(e, crit), null, n => { busyHit++; try { hit.call(this, e, n, crit, quiet); } finally { busyHit--; } }); if (own && e.hp > 0 && ctx.w === 'flare') Guns.ignite(mark('foe', e), 'flare', 2); } finally { if (own) ctx = null; }
    };
    const law = Law.hurt; Law.hurt = function (o, dmg, d, part = 'chest', f, remote) { if (!ctx || remote || !(o.hp > 0)) return law.apply(this, arguments); meet('cop', o, dmg, part, d, n => law.call(this, o, n, d, part, f, remote)); };
    const folk = Folk.hurt; Folk.hurt = function (p, dmg, d, f, part = 'chest', down, remote) { if (!ctx || remote || !p.r || p.rag) return folk.apply(this, arguments); meet('ped', p, dmg, part, d, n => folk.call(this, p, n, d, f, part, down, remote)); };
  }
  /* ---- what perks ask for ---- */
  const at = (o, d, t) => V3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t);
  function wall(o, d, max) {
    if (Game.mode !== 'street') return max;
    for (let u = .3; u < max; u += .3) { const x = o.x + d.x * u, y = o.y + d.y * u, z = o.z + d.z * u, s = solidAt(x, z); if (y < groundY(x, z, y)) return u; if (s && y - terr(x, z) < (['car', 'share', 'jam', 'bus'].includes(s.tag) ? 1.45 : s.tag === 'prop' ? s.w > .3 ? 1 : 5 : s.y0 > -1e8 ? s.y1 - terr(s.x, s.z) : 99)) return u; }
    return max;
  }
  Object.assign(Guns, {
    wall, after(t, f) { soon.push({ t, f }); },
    knock(q, t, d, f = 4) { const o = q.o; if (!q.up || q.boss) return; if (q.kind === 'foe') { const l = Math.hypot(d.x, d.z) || 1; o.stun = Math.max(o.stun || 0, t); o.push = { x: d.x / l * f * 1.6, z: d.z / l * f * 1.6 }; } else if (q.kind === 'cop') o.cd = Math.max(o.cd, t); else if (!Knife.of(o)) Folk.fall(o, d, f, 0); },
    shove(q, x, z) { if (!q.up || q.boss || q.kind === 'ped') return; const p = q.p, n = { x: p.x + x, z: p.z + z, y: p.y + .5 }; if (q.kind === 'cop' || Combat.B?.street) collide(n, .35); p.x = n.x; p.z = n.z; },
    ignite(q, w, t = 2) { if (!q.up) return; const b = q.burn; q.burn = { t: Math.max(t, b?.t || 0), w, tick: b?.tick ?? .5 }; busy.add(q); },
    disarm(q) { if (q.boss || q.kind === 'ped' || q.o.noGun) return false; q.o.noGun = 1; q.o.bq = []; return true; },
    blast({ p, R, dmg, w, child }) { const c = ctx; ctx = { w, blast: 1, child }; try { Boom.at(p.x, p.y, p.z, R, dmg, 1); } finally { ctx = c; } },
    steady() { const w = Guns.gun, load = Arms.rl > 0 && Arms.rw === w; return !!w && (fired < .45 || load) && !H.sprints(w, load); }
  });
  { const f = Arms.foeFire; Arms.foeFire = function (e, pl) { if (!e.noGun) f.call(this, e, pl); }; const g = Law.fire; Law.fire = function (o, ...a) { if (!o.noGun) g.call(this, o, ...a); }; }
  { const f = Arms.flare; Arms.flare = function (...a) { f.apply(this, a); const s = Combat.shots.at(-1); if (s) s.src = Guns.gun === 'rocket' ? 'rocket' : 'flare'; }; }
  /* the player's own rocket: how far it reaches, what it does to them, what comes after */
  { const f = Boom.at; Boom.at = function (x, y, z, R, dmg, who = 1, sound) {
    if (ctx || !who || !sound) return f.call(this, x, y, z, R, dmg, who, sound); ctx = { w: 'rocket', blast: 1 };
    R *= H.reach(); try { f.call(this, x, y, z, R, dmg, who, sound); } finally { ctx = null; } after({ p: V3(x, y, z), R, dmg, w: 'rocket' });
  }; }
  function after(o) { gather(); H.blast(o); for (const q of Guns.marks) if (q.blind > 0 || q.seen > 0) busy.add(q); }
  { const f = Game.hurt; Game.hurt = function (n, env) { const c = ctx; if (c?.blast) n *= H.own(); n *= Hero.bonus.hurt || 1; const hp = this.save.hp; ctx = null; try { f.call(this, n, env); } finally { ctx = c; } if (this.save.hp < hp) Skills.fought(); }; }
  { const f = Game.maxHp; Game.maxHp = function () { return f.call(this) + 5 * Skills.picked('health'); }; }
  { const f = Game.doDash; Game.doDash = function () { const was = this.dashCd; f.call(this); if (this.dashCd > (was || 0)) GunPerks.dashed(); }; }
  /* ---- the trigger ---- */
  { const f = Arms.use; Arms.use = function (g, w, arm, hit, dn, pw, dir, org, dt) {
    if (w !== held) { held = w; H.drawn(w); } fired += dt; const S = Game.save; gather();
    const pull = (click, down) => {
      const ready = S.mag[w] > 0 && Game.cd <= 0 && !(this.rl > 0); shot = { gun: w, hits: new Set() }; f.call(this, g, w, arm, click, down, pw, dir, org, dt);
      const went = ready && Game.cd > 0; if (went) { fired = 0; H.after(w, shot); } shot = null; return went;
    };
    H.before(w, { click: hit, held: dn && arm, on: arm, dt });
    if (pull(hit, dn) && S.mag[w] > 0 && H.again(w)) { Game.cd = 0; pull(true, false); }
  }; }
  { const f = Arms.ray; Arms.ray = function (o, d, G, pw, i) {
    if (ctx || Final.on) return f.call(this, o, d, G, pw, i); const w = Guns.gun, go = (o, d, i) => { ctx = { w, o, d }; try { f.call(this, o, d, G, pw, i); return ctx.met; } finally { ctx = null; } };
    let q = go(o, d, i); const first = q;
    if (Bows.has(w)) Bows.loose(w, W.scene.worldToLocal(Combat.host().localToWorld(o.clone().addScaledVector(d, .5))), Combat.host().localToWorld(at(o, d, q ? Math.hypot(q.x - o.x, q.z - o.z) : wall(o, d, 60))), !q);
    if (w === 'flamer') { const h = Combat.host(); Flames.stream(h.localToWorld(at(o, d, .8)), d.clone().transformDirection(h.matrixWorld), wall(o, d, G.r), G.rate * 1.6); return; }
    // through one enemy into the next
    if (q && H.pierce(w)) for (let n = 0, from = o; q && n < 4; n++) { const u = Math.hypot(q.x - from.x, q.z - from.z) + .7; from = at(from, d, u); q = go(from, d, 3); }
    const far = first ? Math.hypot(first.x - o.x, first.z - o.z) : wall(o, d, G.r); H.passed(w, o, d, far); for (const m of Guns.marks) if (m.duck > 0) busy.add(m);
    if (!first && far < G.r - .1) { const b = at(o, d, far - .25), to = H.bounce(w, b); if (to) go(b, to, 3); }
  }; }
  { const f = Arms.hold; Arms.hold = function (h, w, dt) {
    f.call(this, h, w, dt * (Hero.quick || 1)); const k = GunSounds.pull(); if (k) { h.position.z += k * .055; h.position.y += k * .03 * (1 - this.ax); h.rotation.x += k * .16; h.rotation.z += k * .38; }
    if (Bows.has(w) && Game.hands[w]?.rig) Bows.set(Game.hands[w].rig, Bows.state(w));
  }; }
  /* ---- every step ---- */
  function tick(dt) {
    const w = Guns.gun; if (!w && held) { held = null; Hero.quick = 1; H.drawn(null); }
    for (let i = soon.length; i--;) if ((soon[i].t -= dt) <= 0) soon.splice(i, 1)[0].f();
    for (const q of busy) {
      q.duck = Math.max(0, q.duck - dt); q.blind = Math.max(0, q.blind - dt); q.seen = Math.max(0, q.seen - dt);
      const on = q.up; if (on && (q.duck > 0 || q.blind > 0) && !q.boss) { if (q.kind === 'foe') q.o.stun = Math.max(q.o.stun || 0, .15); else if (q.kind === 'cop') q.o.cd = Math.max(q.o.cd, .3); }
      if (q.burn && on) {
        const b = q.burn; b.t -= dt; b.tick -= dt; const h = q.kind === 'foe' ? Combat.host() : W.city; FX8.emit(1, h.localToWorld(V3(q.x + rnd(-.2, .2), q.y + rnd(.5, 1.5), q.z + rnd(-.2, .2))), { c: Math.random() < .4 ? '#ffdf63' : '#ff5722', sp: .6, life: .4, s: .16, g: -3 });
        if (b.tick <= 0) { b.tick += .5; ctx = { w: b.w, burn: 1 }; try { if (q.kind === 'foe') Combat.hit(q.o, 4, false, 1); else if (q.kind === 'cop') Law.hurt(q.o, 4, V3(0, .1, 0)); else Folk.hurt(q.o, 4, V3(0, .1, 0), 1); } finally { ctx = null; } if (q.burn && q.up) { gather(); H.burning(q); } }
        if (q.burn && q.burn.t <= 0) q.burn = null;
      }
      sign(q, on && q.seen > 0); if (!on || !q.burn && !(q.duck > 0 || q.blind > 0 || q.seen > 0)) { sign(q, false); q.burn = null; busy.delete(q); }
    }
    Bows.tick(dt); Flames.tick(dt); box?.classList.toggle('out', !!w && Game.playing() && !Game.veh);
  }
  /* a mark that shows through walls */
  function sign(q, on) {
    if (!on) { if (q.sign) { disposeTree(q.sign); q.sign = null; } return; }
    if (!q.sign) { const m = new T3.MeshBasicMaterial({ color: '#ff6a3a', depthTest: false, transparent: true }); m.userData.own = true; q.sign = new T3.Mesh(new T3.OctahedronGeometry(.13), m); q.sign.renderOrder = 50; (q.kind === 'foe' ? Combat.host() : W.city).add(q.sign); }
    q.sign.position.set(q.x, q.y + 2.15, q.z); q.sign.scale.setScalar(Math.max(1, Math.hypot(q.x - P.x, q.z - P.z) / 14));
  }
  { const f = Inp.wants; Inp.wants = function () { return $('wheel')?.classList.contains('held') || !SkillMap.dialog?.open && f.call(this); }; } // the wheel is pointed at with the captured mouse
  { const f = Game.step; Game.step = function (dt) { f.call(this, dt); if (Live.on && dt > 0 && !UI.open) tick(dt); }; }
  /* ---- on screen ---- */
  function init() {
    Bows.hands(); box = document.createElement('div'); box.id = 'perks'; document.body.append(box); Skills.update(); SkillMap.init(document.createElement('div')); GunPerks.init(box);
    const f = UI.pause; UI.pause = function (...a) {
      f.apply(this, a); const row = document.querySelector('#pause-menu .pause-actions'); if (!row || $('p-skills')) return;
      const b = document.createElement('button'), n = Skills.points(); b.id = 'p-skills'; b.textContent = 'Gun skills and perks' + (n > 0 ? ' · ' + n + ' to spend' : ''); b.onclick = () => { b.blur(); SkillMap.open(); }; row.append(b);
    };
    const you = DevUI.you; if (you) DevUI.you = function (...a) { return you.apply(this, a) + SkillMap.dev.call(this); };
  }
  return { init, tick, gather, mark, busy, get paused() { return !!SkillMap.dialog?.open && !Net.id; } };
})() : null;
