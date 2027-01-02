/* moments.js (after trouble.js and events.js): small things that happen to you on the sidewalk.
   Smoke: somebody you walk past asks for something to smoke (3% per five minutes). Say no, and one in five pulls a knife, stabs once and runs; that is an
   attack of Trouble like any other: the police come for them, and nobody minds if you fight back.
   Poop: somebody on a roof throws it at your head (3% per ten minutes): half a minute of blurred sight and 30% slower legs.
   TopHat: one in a hundred people wears one, and drops twice the usual money.
   Dev mode, World tab, starts each. Run node --test raw/rig/moments.test.cjs. */
'use strict';
/* a window of EVERY seconds, and CHANCE that it happens at some moment in it */
const Dice = (EVERY, CHANCE) => ({ EVERY, CHANCE, t: 0, at: null, due: false,
  tick(dt) { if (this.t <= 0) { this.t = this.EVERY; this.at = Math.random() < this.CHANCE ? this.t * Math.random() : null; } this.t -= dt; if (this.at !== null && this.t <= this.at) { this.at = null; this.due = true; } return this.due; } });
const Moments = {
  quiet: () => !Events.calm() || Talk.on || Rebuild.mode() !== 'on foot' || Driver.on || Hero.riding() || Miss.on || Quests.near,
  update(dt, active) { const P = Game.P; if (!(dt > 0)) return; Poop.tick(dt, P); TopHat.draw(); if (!active || this.quiet()) { Smoke.watch(); return; } Smoke.update(dt, P); Poop.update(dt, P); }
};
const Smoke = {
  dice: Dice(300, .03), KNIFE: .2, NEAR: 2.6, a: null,
  LINES: ['Yo, you got something to smoke?', 'Hey, hey. You got a smoke I can get?', 'Scuse me, boss. Got anything to smoke?', 'You got a cig? I’ll get you back. I won’t, but still.'],
  /* somebody you are walking past right now */
  who(P, far = this.NEAR) { let b = null, l = far; for (const p of Crowd.a) { if (!Trouble.isFree(p) || p.fear || p.mode === 'cross' || Math.abs(p.y - P.y) > 1) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < l && inView(p.x, p.z)) { l = d; b = p; } } return b; },
  update(dt, P) { if (!this.dice.tick(dt)) return; const p = this.who(P); if (p && this.ask(p)) this.dice.due = false; },
  ask(p) {
    const P = Game.P; Trouble.claim(p); p.gv = 0; p.a = Math.atan2(P.x - p.x, P.z - p.z); this.a = p; const say = L => Crowd.talk(p, pick(L));
    Talk.run('Somebody on the sidewalk', [pick(this.LINES)], () => this.done(), [
      [Ride.cash >= 1 ? 'Here, get yourself a pack ($1)' : 'Here, take mine', () => { if (Ride.cash >= 1) Ride.pay(1); this.done(); say(['Good lookin’ out. For real.', 'You have a blessed day.', 'See, that’s Philly right there.']); }],
      ['No, sorry', () => { const q = this.a; this.a = null; if (!q || !Crowd.a.includes(q)) return; if (Math.random() < this.KNIFE) this.turn(q); else { Trouble.release(q); say(['Whatever. Worth a shot.', 'Aight. Be safe.', 'Everybody quit. I hate this city.']); } }]
    ]); return true;
  },
  done() { const p = this.a; this.a = null; if (p) Trouble.release(p); },
  watch() { if (this.a && !Talk.on) this.done(); },
  /* the knife comes out: at you and nobody else, and after one stab they run */
  turn(p) { if (!Trouble.mug(p)) return false; UI.toast('They pulled a knife', 'Run, or hit first.', 2.6); Snd.play('alarm'); return true; }
};
const Poop = {
  dice: Dice(600, .03), BLUR: 30, SLOW: .7, t: 0, on: null, el: null, slowed: false,
  covered: P => (Rebuild.footing(P.x, P.z, P.y + 45, 60)?.y ?? -1e3) > P.y + 2.1,
  /* the edge of a roof near you, with nothing but air in between */
  roof(P) {
    if (this.covered(P)) return null; let b = null, l = 1e9; const o = V3(P.x, P.y + 1.7, P.z);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU, d = V3(Math.sin(a), 0, Math.cos(a)), r = Guns.wall(o, d, 26); if (r > 25) continue; const x = P.x + d.x * (r + .8), z = P.z + d.z * (r + .8), y = Heavy.roof(x, z), h = y - P.y; if (!(h > 5 && h < 60)) continue;
      const e = V3(x, y + 1.6, z), v = V3(P.x, P.y + 1.75, P.z).sub(e), L = v.length(), k = Math.abs(h - 11) + r * .5 + (inView(x, z) ? 0 : 4); if (k < l && Guns.wall(e, v.divideScalar(L), L) > L - 1.2) { l = k; b = { x, z, y }; }
    }
    return b;
  },
  update(dt, P) { if (!this.dice.tick(dt) || this.on) return; if (this.start(P)) this.dice.due = false; },
  start(P) {
    const q = this.roof(P); if (!q) return false; const m = kitFriend({ h: 1, w: whois({ seed: Math.random() * 1e5 | 0, plain: 1 }) }), g = new GB(); W.scene.add(m); m.position.set(q.x, q.y, q.z); m.rotation.y = Math.atan2(P.x - q.x, P.z - q.z); m.userData.walk?.(0);
    for (const [x, y, z, r] of [[0, 0, 0, .1], [.06, .04, .02, .08], [-.05, .05, -.03, .07], [.01, .1, 0, .05]]) g.sph(x, y, z, r, '#5b3a1c'); const ball = g.mesh(MAT.vc, false); ball.visible = false; W.scene.add(ball);
    this.on = { m, ball, q, t: 0, fly: 0, T: clamp(Math.hypot(q.x - P.x, q.z - P.z, q.y - P.y) / 16, .8, 2), done: 0 }; return true;
  },
  tick(dt, P) {
    const o = this.on; if (o) {
      o.t += dt; if (Hero.inside() || o.t > 9 || o.done && o.t > o.done + 4) this.stop();
      else if (o.t > .9 && !o.done) {
        /* it comes down in an arc on to wherever your head is by then */
        o.fly = Math.min(1, o.fly + dt / o.T); const u = o.fly; o.ball.visible = true; o.ball.position.set(lerp(o.q.x, P.x, u), lerp(o.q.y + 1.5, P.y + 1.75, u * u) + Math.sin(u * Math.PI) * 1.2, lerp(o.q.z, P.z, u)); o.ball.rotation.set(u * 9, u * 5, 0); if (u >= 1) { o.done = o.t; o.ball.visible = false; if (!Driver.on && !this.covered(P)) this.hit(); }
      } else if (o.done) o.m.position.y = o.q.y + Math.abs(Math.sin(o.t * 9)) * .12; // laughing
    }
    if (this.t > 0) { this.t -= dt; this.draw(); }
  },
  /* 30% off walking and running, given back exactly */
  slow(on) { if (on === this.slowed) return; this.slowed = on; const v = (Hero.boost.walk || 1) * (on ? this.SLOW : 1 / this.SLOW); if (Math.abs(v - 1) < .001) delete Hero.boost.walk; else Hero.boost.walk = v; },
  hit() { this.t = this.BLUR; this.slow(true); Snd.nz(.28, 480, { v: .5, to: 120, q: 1.5 }); Snd.play('hit'); Game.shake(.35); FX8.emit(18, V3(Game.P.x, Game.P.y + 1.8, Game.P.z), { c: '#5b3a1c', sp: 2, life: .7, s: .06, g: 9 }); UI.toast('Poop. On your head.', 'Somebody on the roof is laughing. Half a minute until you can see straight.', 5); this.draw(); },
  /* splats run down the screen and the picture is soft until it wears off */
  draw() {
    if (!this.el) { const e = this.el = document.createElement('div'); e.id = 'poop'; e.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;overflow:hidden'; let h = ''; for (let i = 0; i < 9; i++) { const w = 8 + Math.random() * 16, x = Math.random() * 92, y = Math.random() * 46; h += `<i style="position:absolute;left:${x}%;top:${y}%;width:${w}vmin;height:${w * (.9 + Math.random())}vmin;border-radius:48% 52% 55% 45%/40% 44% 60% 56%;background:radial-gradient(circle at 42% 36%,#7a5126,#4f3115 62%,#4f3115cc 78%,transparent)"></i>`; } e.innerHTML = h; document.body.append(e); }
    const k = clamp(this.t / 4), age = this.BLUR - this.t, gl = $('gl'); this.el.style.opacity = this.t > 0 ? clamp(1.1 - age / 9) * .9 : 0; this.el.style.transform = `translateY(${age * 3.2}%)`; gl.style.filter = this.t > 0 ? `blur(${(4.5 * k).toFixed(1)}px)` : ''; if (this.t <= 0) { this.slow(false); this.t = 0; this.el.remove(); this.el = null; }
  },
  stop() { const o = this.on; this.on = null; if (o) { disposeTree(o.m); disposeTree(o.ball); } },
  clear() { this.stop(); if (this.t > 0) { this.t = 0; this.draw(); } }
};
const TopHat = {
  CHANCE: .01, TIMES: 2, MOST: 200, m: null, Q: null,
  mesh() { const g = new GB(); g.add('cyl24', 0, .012, 0, .19, .024, .21, '#121214'); g.add('cyl24', 0, .14, 0, .125, .25, .135, '#17171a'); g.add('cyl24', 0, .265, 0, .13, .012, .14, '#1f1f23'); g.add('cyl24', 0, .055, 0, .128, .05, .138, '#8d1f2a'); return g; },
  /* decided once for everybody */
  has(p) { return p.hat ??= Math.random() < this.CHANCE; },
  draw() {
    const M = this.m ||= (() => { const o = new T3.InstancedMesh(this.mesh().geo(), MAT.vc, this.MOST); o.frustumCulled = false; o.castShadow = true; o.count = 0; o.name = 'Top hats'; W.scene.add(o); return o; })(), m = new T3.Matrix4(), q = this.Q ||= { e: new T3.Euler(0, 0, 0, 'YXZ'), q: new T3.Quaternion(), p: V3(), s: V3() }; let n = 0;
    for (const p of Crowd.a) { if (!p.up || p.cop || p.mode === 'sit' || p.code === -2 || !(p.f0 > .3) || !this.has(p) || n >= this.MOST) continue; const k = p.sc || 1, l = running(gait(p.gv || 0)) ? LEAN : 0, h = 1.83 - JOINT.hip, f = h * Math.sin(l) * k; m.compose(q.p.set(p.x + Math.sin(p.a) * f, p.y + .02 + (JOINT.hip + h * Math.cos(l)) * k, p.z + Math.cos(p.a) * f), q.q.setFromEuler(q.e.set(l - .04, p.a, 0)), q.s.setScalar(k)); M.setMatrixAt(n++, m); }
    M.visible = n > 0; if (M.count || n) { M.count = n; M.instanceMatrix.needsUpdate = true; }
  },
  /* whoever wore one is down: the hat rolls off, and the money lies there */
  fell(p) { if (!p || !p.hat || p.hatless || p.hp > 0) return; p.hatless = 1; const x = p.x, y = p.y, z = p.z; FriendKit.world(() => Arms.drop(x + rnd(-.5, .5), z + rnd(-.5, .5), 'cash2')); Phys.piece(this.mesh().mesh(MAT.vc, false), x, y + 1.9, z, { vx: rnd(-2, 2), vy: 2.5, vz: rnd(-2, 2), wx: 3, wz: 2 }); }
};
{
  const up = Trouble.update; Trouble.update = (dt, active) => { up(dt, active); Moments.update(dt, active); };
  let started = false;
  const start = () => { if (started || typeof Guns === 'undefined') return; started = true; Guns.on('down', e => { if (Crowd.a.includes(e.target) || e.target?.civ) TopHat.fell(e.target); }); Crowd.on('down', p => TopHat.fell(p));
  DevUI.add('sky', function () {
      const P = Game.P, out = f => () => { if (!f()) UI.toast('Nobody close enough', 'Try a busier street with houses on it.', 2); };
      return this.h('On the sidewalk') + this.seg([this.b('Got something to smoke?', out(() => { const p = Smoke.who(P, 14); if (p) this.close(); return p && Smoke.ask(p); })), this.b('Poop from a roof', out(() => !Poop.on && Poop.start(P))), this.b(TopHat.CHANCE < 1 ? 'Everybody wears a top hat' : 'Only one in a hundred', () => { TopHat.CHANCE = TopHat.CHANCE < 1 ? 1 : .01; for (const p of Crowd.a) p.hat = undefined; })]);
    });
  };
  addEventListener('load', start); if (document.readyState === 'complete') start();
}
