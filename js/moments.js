/* moments.js (after diseases.js): small things that happen to you on the sidewalk.
   Smoke: somebody you walk past asks for something to smoke (3% per five minutes). Say no, and one in five pulls a knife, stabs and runs; that is an attack of Knife like any other, police included.
   Poop: somebody on a roof throws it at your head (3% per ten minutes): half a minute of blurred sight and 30% slower legs.
   TopHat: one in a hundred people wears one, and drops twice the usual money.
   Solo play only, except for the hats. Dev mode, World tab, starts each. Run node --test raw/rig/moments.test.cjs. */
'use strict';
/* a window of EVERY seconds, and CHANCE that it happens at some moment in it */
const Dice = (EVERY, CHANCE) => ({ EVERY, CHANCE, t: 0, at: null, due: false,
  tick(dt) { if (this.t <= 0) { this.t = this.EVERY; this.at = Math.random() < this.CHANCE ? this.t * Math.random() : null; } this.t -= dt; if (this.at !== null && this.t <= this.at) { this.at = null; this.due = true; } return this.due; } });
const Moments = {
  quiet: () => typeof Net !== 'undefined' && Net.id || Game.mode !== 'street' || Under() || Miss.on || Combat.on || Final.on || Talk.on || UI.open || Game.veh || Heat.n || Sand.dead > 0 || Knife.L.length || Thief.e || Thief.bag || Aboard.on() || Dev.on && Dev.fly || typeof Takeovers !== 'undefined' && Takeovers.active,
  update(dt, P) { Poop.tick(dt, P); if (this.quiet()) { Smoke.watch(); return; } Smoke.update(dt, P); Poop.update(dt, P); }
};
const Smoke = {
  dice: Dice(300, .03), KNIFE: .2, STABS: 1, NEAR: 2.6, a: null,
  LINES: ['Yo, you got something to smoke?', 'Hey, hey. You got a smoke I can get?', 'Scuse me, boss. Got anything to smoke?', 'You got a cig? I’ll get you back. I won’t, but still.'],
  /* somebody you are walking past right now */
  who(P, far = this.NEAR) { let b = null, l = far; for (const p of Peds.a) { if (!Knife.free(p) || p.remote || Math.abs(p.y - P.y) > 1) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < l && inView(p.x, p.z)) { l = d; b = p; } } return b; },
  update(dt, P) { if (!this.dice.tick(dt)) return; const p = this.who(P); if (p && this.ask(p)) this.dice.due = false; },
  ask(p) {
    const id = p.spawnId, P = Game.P, mine = () => p.r && p.spawnId === id; this.a = { p, id }; Object.assign(p, { st: 0, stay: 1, trip: null, cross: null, go: 0 });
    /* stands there and looks at you until you have answered */
    p.act = (q, dt) => { if (this.a?.p !== q) { q.act = null; return false; } q.gv = damp(q.gv || 0, 0, 10, dt); q.a += clamp(angDiff(q.a, Math.atan2(P.x - q.x, P.z - q.z)), -6 * dt, 6 * dt); drawStreetPed(q); return true; };
    Talk.run('Somebody on the sidewalk', [pick(this.LINES)], () => this.done(), [
      [Game.save.cash >= 1 ? 'Here, get yourself a pack ($1)' : 'Here, take mine', () => { if (Game.save.cash >= 1) { Game.save.cash -= 1; UI.hud(); } this.done(); UI.say('Somebody', pick(['Good lookin’ out. For real.', 'My man. You have a blessed day.', 'See, that’s Philly right there.'])); }],
      ['No, sorry', () => { this.done(); if (!mine()) return; if (Math.random() < this.KNIFE) this.turn(p); else UI.say('Somebody', pick(['Whatever. Worth a shot.', 'Aight. Be safe.', 'Everybody quit. I hate this city.'])); }]
    ]); return true;
  },
  done() { const a = this.a; this.a = null; if (a && a.p.r && a.p.spawnId === a.id) { a.p.act = null; a.p.stay = 0; } },
  watch() { if (this.a && !Talk.on) this.done(); },
  /* the knife comes out: at you and nobody else, and after STABS they run */
  turn(p) { if (!Knife.begin(p, null, 0)) return false; const e = Knife.e; e.phase = 'you'; e.yt = 0; e.jab = .55; e.mug = this.STABS; UI.toast('They pulled a knife', 'Run, block or hit first.', 2.6); Snd.play('alarm'); return true; }
};
const Poop = {
  dice: Dice(600, .03), BLUR: 30, SLOW: .7, t: 0, on: null, el: null,
  /* the edge of a roof near you, with nothing but air in between */
  roof(P) {
    if (groundY(P.x, P.z, P.y + 60) > P.y + 2) return null; let b = null, l = 1e9;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, s = Math.sin(a), c = Math.cos(a); for (let r = 3; r < 26; r += 1) { const x = P.x + s * r, z = P.z + c * r, o = solidAt(x, z, 0); if (!o || ['prop', 'car', 'near', 'share', 'jam', 'bus'].includes(o.tag)) continue; const y = Heavy.roof(x + s * .6, z + c * .6), h = y - P.y; if (h > 5 && h < 60) { const k = Math.abs(h - 11) + r * .5 + (inView(x, z) ? 0 : 4); if (k < l) { l = k; b = { x: x + s * .6, z: z + c * .6, y }; } } break; } }
    return b;
  },
  update(dt, P) { if (!this.dice.tick(dt) || this.on) return; if (this.start(P)) this.dice.due = false; },
  start(P) {
    const q = this.roof(P); if (!q) return false; const m = kitFriend({ h: 1, w: whois({ seed: Math.random() * 1e5 | 0, plain: 1 }) }), g = new GB(); W.city.add(m); m.position.set(q.x, q.y, q.z); m.rotation.y = Math.atan2(P.x - q.x, P.z - q.z); m.userData.walk?.(0);
    for (const [x, y, z, r] of [[0, 0, 0, .1], [.06, .04, .02, .08], [-.05, .05, -.03, .07], [.01, .1, 0, .05]]) g.sph(x, y, z, r, '#5b3a1c'); const ball = g.mesh(MAT.vc, false); ball.visible = false; W.city.add(ball);
    this.on = { m, ball, q, t: 0, fly: 0, T: clamp(Math.hypot(q.x - P.x, q.z - P.z, q.y - P.y) / 16, .8, 2), done: 0 }; return true;
  },
  tick(dt, P) {
    const o = this.on; if (o) {
      o.t += dt; if (Game.mode !== 'street' || o.t > 9 || o.done && o.t > o.done + 4) this.stop();
      else if (o.t > .9 && !o.done) {
        /* it comes down in an arc on to wherever your head is by then */
        o.fly = Math.min(1, o.fly + dt / o.T); const u = o.fly, h = { x: P.x, y: P.y + 1.75, z: P.z }; o.ball.visible = true; o.ball.position.set(lerp(o.q.x, h.x, u), lerp(o.q.y + 1.5, h.y, u * u) + Math.sin(u * Math.PI) * 1.2, lerp(o.q.z, h.z, u)); o.ball.rotation.set(u * 9, u * 5, 0); if (u >= 1) { o.done = o.t; o.ball.visible = false; if (!Game.veh && groundY(P.x, P.z, P.y + 60) < P.y + 2) this.hit(); }
      } else if (o.done) o.m.position.y = o.q.y + Math.abs(Math.sin(o.t * 9)) * .12; // laughing
    }
    if (this.t > 0) { this.t -= dt; this.draw(); }
  },
  hit() { this.t = this.BLUR; Snd.nz(.28, 480, { v: .5, to: 120, q: 1.5 }); Snd.play('hit'); Game.shake(.35); FX8.emit(18, V3(Game.P.x, Game.P.y + 1.8, Game.P.z), { c: '#5b3a1c', sp: 2, life: .7, s: .06, g: 9 }); UI.toast('Poop. On your head.', 'Somebody on the roof is laughing. Half a minute until you can see straight.', 5); this.draw(); },
  /* splats run down the screen and the picture is soft until it wears off */
  draw() {
    if (!this.el) { const e = this.el = document.createElement('div'); e.id = 'poop'; e.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;overflow:hidden'; let h = ''; for (let i = 0; i < 9; i++) { const w = 8 + Math.random() * 16, x = Math.random() * 92, y = Math.random() * 46; h += `<i style="position:absolute;left:${x}%;top:${y}%;width:${w}vmin;height:${w * (.9 + Math.random())}vmin;border-radius:48% 52% 55% 45%/40% 44% 60% 56%;background:radial-gradient(circle at 42% 36%,#7a5126,#4f3115 62%,#4f3115cc 78%,transparent)"></i>`; } e.innerHTML = h; document.body.append(e); }
    const k = clamp(this.t / 4), age = this.BLUR - this.t, gl = $('gl'); this.el.style.opacity = this.t > 0 ? clamp(1.1 - age / 9) * .9 : 0; this.el.style.transform = `translateY(${age * 3.2}%)`; gl.style.filter = this.t > 0 ? `blur(${(4.5 * k).toFixed(1)}px)` : ''; if (this.t <= 0) { this.t = 0; this.el.remove(); this.el = null; }
  },
  stop() { const o = this.on; this.on = null; if (o) { disposeTree(o.m); disposeTree(o.ball); } },
  clear() { this.stop(); if (this.t > 0) { this.t = 0; this.draw(); } }
};
const TopHat = {
  CHANCE: .01, TIMES: 2, MOST: 640, m: null, Q: null,
  mesh() { const g = new GB(); g.add('cyl24', 0, .012, 0, .19, .024, .21, '#121214'); g.add('cyl24', 0, .14, 0, .125, .25, .135, '#17171a'); g.add('cyl24', 0, .265, 0, .13, .012, .14, '#1f1f23'); g.add('cyl24', 0, .055, 0, .128, .05, .138, '#8d1f2a'); return g; },
  /* decided once for everybody who turns up */
  has(p) { if (p.hatId !== p.spawnId) { p.hatId = p.spawnId; p.hat = Math.random() < this.CHANCE; } return p.hat; },
  draw() {
    const M = this.m ||= (() => { const o = new T3.InstancedMesh(this.mesh().geo(), MAT.vc, this.MOST); o.frustumCulled = false; o.castShadow = true; o.count = 0; W.city.add(o); return o; })(), m = new T3.Matrix4(), q = this.Q ||= { e: new T3.Euler(0, 0, 0, 'YXZ'), q: new T3.Quaternion(), p: V3(), s: V3() }; let n = 0;
    for (const p of Peds.a) { if (!p.r || p.rag || !(p.f > .3) || !this.has(p) || n >= this.MOST) continue; const k = p.sc || 1, l = running(gait(p.gv || 0)) ? LEAN : 0, h = 1.83 - JOINT.hip, f = h * Math.sin(l) * k; m.compose(q.p.set(p.x + Math.sin(p.a) * f, p.y + .04 + (JOINT.hip + h * Math.cos(l)) * k, p.z + Math.cos(p.a) * f), q.q.setFromEuler(q.e.set(l - .04, p.a, 0)), q.s.setScalar(k)); M.setMatrixAt(n++, m); }
    if (M.count || n) { M.count = n; M.instanceMatrix.needsUpdate = true; }
  }
};
{
  const street = Game.street; Game.street = function (dt) { street.call(this, dt); if (this.mode === 'street') { Moments.update(dt, this.P); TopHat.draw(); } };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); /* stomach.js sets the pace anew in every step */ if (Poop.t > 0 && this.playing() && !UI.fading) this.pace = (this.pace || 1) * Poop.SLOW; if (this.mode !== 'street' && (Poop.t > 0 || Poop.on)) { Poop.stop(); Poop.t = Math.max(0, Poop.t - dt); Poop.draw(); } };
  /* a knife that came out over a smoke: one stab, and they are off */
  const you = Knife.you; Knife.you = function (e, P, dt) { const was = e.jab, r = you.call(this, e, P, dt); if (e.mug > 0 && e.face && e.jab > was && e.phase === 'you' && --e.mug <= 0) { Posse.call(e); this.flee(e); } return r; };
  const fall = Folk.fall; Folk.fall = function (p, d, f, dead, ...a) { const hat = dead && p.r && !p.rag && p.hat && p.hatId === p.spawnId, x = p.x, y = p.y, z = p.z, r = fall.call(this, p, d, f, dead, ...a); if (hat) Phys.piece(TopHat.mesh().mesh(MAT.vc, false), x, y + 1.9 * (p.sc || 1), z, { vx: d.x * 2, vy: 2.5, vz: d.z * 2, wx: 3, wz: 2 }); return r; };
  const sky = DevUI.sky; DevUI.sky = function () {
    const base = sky.call(this); if (!Dev.on) return base; const out = f => () => { if (Net.id) { UI.toast('Solo play only', 'Leave the room first.', 2); return; } if (!f()) UI.toast('Nobody close enough', 'Try a busier street with houses on it.', 2); };
    return base + this.h('On the sidewalk') + this.seg([this.b('Got something to smoke?', out(() => { const p = Smoke.who(Game.P, 14); return p && Smoke.ask(p); })), this.b('Poop from a roof', out(() => !Poop.on && Poop.start(Game.P))), this.b(TopHat.CHANCE < 1 ? 'Everybody wears a top hat' : 'Only one in a hundred', () => { TopHat.CHANCE = TopHat.CHANCE < 1 ? 1 : .01; for (const p of Peds.a) p.hatId = null; })]);
  };
}
