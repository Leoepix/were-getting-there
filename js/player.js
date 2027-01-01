/* player.js — the player's own body: the character you see in third person, on foot, on a bike and at the wheel of a bus.
   V switches between first and third person everywhere. */
'use strict';
/* the outfits you can pick from the pause menu */
const LOOKS = [
  { n: 'Blue hoodie', b: 'm', hair: '#2a1a12', top: 'capb', skin: '#d9a07a', shirt: '#2f5fa8', pants: '#2b3140', shoe: '#e8e6e0', acc: '#e81828', x: ['hood', 'pack'] },
  { n: 'Green jacket', b: 'f', hair: '#1a1210', top: 'pony', skin: '#8d5a3a', shirt: '#004c54', pants: '#23262e', shoe: '#e8e6e0', acc: '#c8ccd0', x: ['pack'] },
  { n: 'Red flannel', b: 'h', hair: '#5a3a22', top: 'beanie', skin: '#e8b894', shirt: '#a8282e', pants: '#3a4a68', shoe: '#5a3a26', acc: '#2b2d33', x: ['beard', 'pack'] },
  { n: 'Orange coat', b: 'f', hair: '#4a2a18', top: 'bun', skin: '#c68a60', shirt: '#d9601a', pants: '#1f2a44', shoe: '#1c1c1c', acc: '#f0ece2', x: ['scarf', 'glasses'] },
  { n: 'Gray sweatshirt', b: 'm', hair: '#120d0a', top: 'fro', skin: '#6b4028', shirt: '#8d939a', pants: '#1c1e24', shoe: '#c8ccd0', acc: '#1d4f91', x: ['hood', 'glasses'] },
  { n: 'Purple hijab', b: 'f', hair: '#6a3a8c', top: 'hijab', skin: '#b97f58', shirt: '#4a3a6a', pants: '#2a2a34', shoe: '#e8e6e0', acc: '#d9b04a', x: ['tote'] },
  { n: 'Yellow windbreaker', b: 'm', hair: '#1a1210', top: 'crop', skin: '#a5714d', shirt: '#e0b02a', pants: '#2b3140', shoe: '#e8e6e0', acc: '#1d4f91', x: ['beard', 'pack'], girth: .9, pear: 0 },
  { n: 'Pink sweater', b: 'f', hair: '#2a1a12', top: 'bob', skin: '#e0ac84', shirt: '#d9779a', pants: '#3a4a68', shoe: '#1c1c1c', acc: '#5bcefa', x: ['glasses', 'pack', 'pin'], girth: .7, pear: .5 }
];
Object.assign(SAVE0_EXTRA, { look: 0 });
const Me = {
  /* leg and arm lengths come from the same joints the crowd uses */
  L1: JOINT.hip - JOINT.knee, L2: JOINT.knee - .08, A1: JOINT.sh - JOINT.el, A2: .25,
  build() {
    const w = LOOKS[Game.save.look || 0] || LOOKS[0], W1 = { ...w, h: 1, long: true, shorts: false };
    const g = fuse(personParts(W1, false), { limb: 1, shared: false }); this.rest = { p: g.attributes.position.array.slice(), n: g.attributes.normal.array.slice(), l: g.attributes.limb.array };
    if (this.G) { this.G.removeFromParent(); this.m.geometry.dispose(); }
    this.m = new T3.Mesh(g, MAT.soft); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.G = new T3.Group(); this.G.rotation.order = 'YXZ'; this.G.add(this.m);
    // Keep the shared limb rig in model space. Measure each outfit once, before animation.
    this.sole = 0;
    if (typeof CityScale !== 'undefined' && CityScale.metric) {
      const pos = this.rest.p;
      let low = Infinity, high = -Infinity;
      for (let i = 1; i < pos.length; i += 3) {
        low = Math.min(low, pos[i]);
        high = Math.max(high, pos[i]);
      }
      this.m.scale.setScalar(CityScale.height / (high - low));
      this.m.position.y = this.sole = -low * this.m.scale.y;
    }
    this.yaw = Game.P.yaw + Math.PI; this.look = Game.save.look; this.tint(w);
  },
  /* the sleeves and hands you see in first person match the outfit */
  tint(w) {
    const old = this.sl || ['#2f5fa8', '#d9a07a'], now = [w.shirt, w.skin]; this.sl = now; const A = old.map(C), B = now.map(C);
    for (const k in Game.hands || {}) Game.hands[k].traverse(o => { const c = o.geometry && o.geometry.attributes.color; if (!c || o.geometry.userData.shared) return; const a = c.array; for (let i = 0; i < a.length; i += 3) for (let j = 0; j < 2; j++) if (Math.abs(a[i] - A[j].r) < .004 && Math.abs(a[i + 1] - A[j].g) < .004 && Math.abs(a[i + 2] - A[j].b) < .004) { a[i] = B[j].r; a[i + 1] = B[j].g; a[i + 2] = B[j].b; break; } c.needsUpdate = true; });
  },
  /* q: hip, knee, shoulder and elbow angles for each side [left, right], head tilt, arms out to the side */
  pose(q) {
    this.q = q;
    const g = this.m.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, { p, n, l } = this.rest; P.set(p); N.set(n);
    const rot = (a, y, t) => { const c = Math.cos(t), s = Math.sin(t), u = P[a + 1] - y, v = P[a + 2]; P[a + 1] = y + u * c - v * s; P[a + 2] = u * s + v * c; const e = N[a + 1], f = N[a + 2]; N[a + 1] = e * c - f * s; N[a + 2] = e * s + f * c; };
    const roll = (a, x, y, t) => { const c = Math.cos(t), s = Math.sin(t), u = P[a] - x, v = P[a + 1] - y; P[a] = x + u * c - v * s; P[a + 1] = y + u * s + v * c; const e = N[a], f = N[a + 1]; N[a] = e * c - f * s; N[a + 1] = e * s + f * c; };
    for (let i = 0; i < P.length / 3; i++) {
      const a = i * 3, k = l[a], w = l[a + 1], t = l[a + 2];
      if (!k) { if (q.head && P[a + 1] > 1.45) rot(a, 1.45, q.head * clamp((P[a + 1] - 1.45) / .08)); continue; }
      const s = k > 0 ? 0 : 1; if (q.cross && k > 1.5) P[a] -= q.cross * t; if (Math.abs(k) < 1.5) { rot(a, JOINT.knee, q.kn[s] * t); rot(a, JOINT.hip, q.hp[s] * w); } else { rot(a, JOINT.el, q.el[s] * t); rot(a, JOINT.sh, q.sh[s] * w); if (q.out) roll(a, (s ? -1 : 1) * .2, JOINT.sh, (s ? -1 : 1) * q.out[s] * w); }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  },
  /* bend a two-part limb so its end reaches (y up, z forward) from its root; dir 1 = knee, -1 = elbow */
  reach(y, z, a, b, dir) { const D = clamp(Math.hypot(y, z), Math.abs(a - b) + .02, a + b - .004), f = Math.PI - Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1)), r = Math.atan2(z, -y) + dir * Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)); return [-r, dir * f]; },
  /* seated: hip at a point, leaning by some angle, feet and hands on given points (y up, z forward) */
  seat(hip, lean, feet, hands, head) {
    // Seat targets are in vehicle meters. Solve in local joint coordinates.
    const scale = this.m.scale.y;
    const c = Math.cos(lean), s = Math.sin(lean), loc = p => { const y = (p[0] - hip[0]) / scale, z = (p[1] - hip[1]) / scale; return [y * c + z * s, -y * s + z * c]; }, q = { hp: [], kn: [], sh: [], el: [], head: head === undefined ? -lean * .8 : head, out: [.12, .12] };
    for (let i = 0; i < 2; i++) { const f = loc(feet[i]), h = loc(hands[i]), a = this.reach(f[0], f[1], this.L1, this.L2, 1), b = this.reach(h[0] - (JOINT.sh - JOINT.hip), h[1], this.A1, this.A2, -1); q.hp[i] = a[0]; q.kn[i] = a[1]; q.sh[i] = b[0]; q.el[i] = b[1]; }
    this.pose(q); this.m.rotation.x = lean; this.m.position.set(0, hip[0] - JOINT.hip * scale * c, hip[1] - JOINT.hip * scale * s);
  },
  /* is the player character on screen this frame? */
  third() { const G = Game; return !!G.save.chase && !G.cam && !G.ads && (G.playing() || UI.open) && G.space && G.mode !== 'mini' && G.mode !== 'title' && G.mode !== 'end' && !(Cab.on && G.mode === 'train' && G.T) && !Dev.fly; },
  update(dt) {
    const G = Game, P = G.P, v = G.veh; if (!this.G || this.look !== G.save.look) this.build();
    const on = this.third() || Dev.fly && Dev.body; if (!on) { this.G.visible = false; this.d = 0; return false; }
    if (this.G.parent !== W.cam.parent) W.cam.parent.add(this.G); this.G.visible = true;
    if (v) {
      if (v.type === 'car' && !v.K?.offroad && v.mot!=='slingshot') { this.G.visible = false; return true; } this.G.position.copy(v.m.position); this.G.rotation.set(v.m.rotation.x, v.m.rotation.y, v.m.rotation.z, 'YXZ'); this.m.rotation.y = 0;
      if (v.T) { const [x, z] = Cab.seat(v.T.line), c = Math.cos(v.h), s = Math.sin(v.h); this.G.position.x += c * x + s * z; this.G.position.z += -s * x + c * z; this.G.position.y += dim(v.T.line).fl; this.G.rotation.y += Math.PI; this.seat([.62, 0], .05, [[.08, .5], [.08, .5]], [[.98, .46 + v.st * .05], [.98, .46 - v.st * .05]]); return true; }
      /* the bike points down its own -z, the body faces +z */
      if(v.K?.animal||v.K?.offroad||v.mot==='slingshot'){
        this.G.rotation.set(-v.m.rotation.x,v.m.rotation.y+Math.PI,-v.m.rotation.z,'YXZ');
        if(v.K.animal)this.seat([1.44,-.12],.09,[[.91,.03],[.91,.03]],[[1.67,.48],[1.67,.48]]);
        else if(v.K.offroad)this.seat([.90,-.18],.24,[[.39,.0],[.39,.0]],[[1.02,.41],[1.02,.41]]);
        else {const rx=Math.cos(v.h),rz=-Math.sin(v.h);this.G.position.x-=rx*.36;this.G.position.z-=rz*.36;this.seat([.58,-.19],.06,[[.29,.55],[.29,.55]],[[.90,.38],[.90,.38]]);}return true;
      }
      if (v.K) { this.G.rotation.set(-v.m.rotation.x, v.m.rotation.y + Math.PI, -v.m.rotation.z, 'YXZ'); this.seat([.93, -.3], .32, [[.36, .05], [.36, .05]], [[1.06, .36], [1.06, .36]]); return true; }
      this.G.rotation.set(-v.m.rotation.x, v.m.rotation.y + Math.PI, -v.m.rotation.z, 'YXZ'); this.ped = (this.ped || 0) + Math.max(0, v.v) * dt * 1.55; const a = v.v > .4 || v.v < -.4 ? this.ped : 1.57, idle = Math.abs(v.v) < .35 && !v.st, F = i => { const t = a + (i ? Math.PI : 0); return [.41 + Math.cos(t) * .16, Math.sin(t) * .16]; };
      this.seat([1.03, -.26], .5, idle ? [[.05, -.02], F(1)] : [F(0), F(1)], [[1.1, .36], [1.1, .36]]); if (idle) this.m.position.x = 0; return true;
    }
    const sp = Math.hypot(P.kx, P.kz), gnd = G.space.fy ? G.space.fy(P.x, P.z) : G.space.floor || 0, air = P.y - gnd > .12, A = clamp(sp / 5.2, 0, 1.5), atk = this.atk = Math.max(0, (this.atk || 0) - dt * 3.4), fight = Combat.on || Final.on || G.wd > 0, back = sp > .5 && (-Math.sin(P.yaw) * P.kx - Math.cos(P.yaw) * P.kz) < -.3 * sp;
    let face = this.yaw; if (fight || atk > 0) face = P.yaw + Math.PI; else if (sp > .5) face = Math.atan2(P.kx, P.kz); this.yaw += angDiff(this.yaw, face) * Math.min(1, dt * 12); const dirn = fight && back ? -1 : 1;
    this.G.position.set(P.x, P.y, P.z); this.G.rotation.set(0, this.yaw, 0, 'YXZ'); const t = P.bob, q = { hp: [], kn: [], sh: [], el: [], out: [.05, .05], head: 0 }, br = Math.sin(U.time.value * 1.8) * .02, run = clamp((sp - 5.5) / 3);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; if (air) { q.hp[i] = -(i ? .75 : .15); q.kn[i] = i ? 1.1 : .5; q.sh[i] = -.5; q.el[i] = -.9; q.out[i] = .5; } else { q.hp[i] = -Math.sin(t) * s * .52 * A * dirn - run * .15 * A; q.kn[i] = Math.max(0, Math.cos(t) * s * dirn) * (1.05 + run * .5) * A + .04; q.sh[i] = Math.sin(t) * s * (.5 + run * .25) * A + br; q.el[i] = -(.18 + (.4 + run * .7) * A); } }
    if (G.blk) { q.sh = [-1.35, -1.35]; q.el = [-1.1, -1.1]; } else if (GUN[G.arms()[G.wpn]] && (G.wd > 0 || fight)) { q.sh = [-1.35 - P.pitch, -1.4 - P.pitch]; q.el = [-.5, -.08]; if (typeof Guns !== 'undefined') Guns.brace(q); } else if (typeof Guns !== 'undefined' && Guns.carry(q)) ; else if (atk > 0) { const k = 1 - atk; q.sh[1] = k < .35 ? lerp(0, -2.7, k / .35) : lerp(-2.7, -.5, (k - .35) / .65); q.el[1] = k < .35 ? -1.2 : -.25; q.out[1] = .1; } else if (fight) { q.sh = [-.7, -.9]; q.el = [-1.4, -1.3]; }
    if (Eat.m) { q.sh[1] = -1.1; q.el[1] = -1.75; } const dk = typeof Moves !== 'undefined' && !air ? Hero.duck : 0, sl = dk > 0 && Moves.sliding; if (sl) { q.hp = [-1.75, -1.15]; q.kn = [.25, 1.9]; } else if (dk > .01) for (let i = 0; i < 2; i++) { q.hp[i] -= 1.05 * dk; q.kn[i] += 1.75 * dk; } this.pose(q); this.m.rotation.x = air ? .06 : sl ? -.3 : run * .16 + .22 * dk; this.m.position.set(0, this.sole - (sl ? .62 : .31 * dk) + (air ? 0 : Math.abs(Math.cos(t)) * .028 * A - .014 * A), 0); return true;
  },
  /* pull the camera back behind the shoulder, stopping at walls */
  camera(dt) {
    const G = Game, P = G.P, c = W.cam, S = G.space, tr = G.mode === 'train', want = tr ? 1.75 : G.mode === 'platform' ? 2.9 : 3.3, side = tr ? .28 : .5, H = tr ? 1.72 : 1.78, pt = clamp(P.pitch, -1.15, .75), cp = Math.cos(pt), bx = Math.sin(P.yaw) * cp, bz = Math.cos(P.yaw) * cp, by = -Math.sin(pt), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let k = 0; for (let d = .3; d <= want + .01; d += .3) { const u = Math.min(1, d / 1.2) * side, q = { x: P.x + bx * d + rx * u, z: P.z + bz * d + rz * u, y: P.y }, x = q.x, z = q.z; if (G.mode === 'street') { { const o = solidAt(x, z, .22); if (o && o.tag !== 'prop') break; } } else { S.collide(q); if (Math.hypot(q.x - x, q.z - z) > .25) break; } k = d; }
    this.d = k < (this.d || 0) ? k : damp(this.d || 0, k, 7, dt); const d = Math.max(.02, this.d), u = Math.min(1, d / 1.2) * side; let y = P.y + H + by * d + .18 * Math.min(1, d); const x = P.x + bx * d + rx * u, z = P.z + bz * d + rz * u; y = Math.max(y, (S.fy ? groundY(x, z, P.y + 1) : S.floor || 0) + .28); if (tr) y = Math.min(y, P.y + 2.02); c.position.set(x, y, z); this.G.visible = d > .7;
  }
};
/* first person everything, then step the camera back */
{
  const mv = Game.move; Game.move = function (dt) { if (Dev.move(dt)) { Me.update(dt); return; } mv.call(this, dt); if (!this.space || this.mode === 'mini') return; if (Me.update(dt) && !this.veh) { const c = W.cam; (this.head || (this.head = V3())).copy(c.position); Me.camera(dt); Me.back = 1; } else Me.back = 0; };
  /* throws, shots and swings still leave from the player, not from the camera behind them */
  const ft = Game.fight; Game.fight = function (dt) { const cd = this.cd; if (!Me.back) { ft.call(this, dt); return; } const c = W.cam, p = c.position.clone(); c.position.copy(this.head); ft.call(this, dt); c.position.copy(p); this.hand.visible = false; this.lid.visible = false; if (this.cd > cd + .02) Me.atk = 1; };
  const ss = Game.setSpace; Game.setSpace = function (...a) { ss.apply(this, a); Me.yaw = this.P.yaw + Math.PI; Me.d = 9; };
  const of = Drive.off; Drive.off = function (q) { if (Me.G) Me.G.removeFromParent(); of.call(this, q); };
  const kp = UI.pause; UI.pause = function () { kp.call(this); const o = document.querySelector('#card .opts'); if (!o) return; const l = document.createElement('label'); l.innerHTML = 'Your look<button id="p-look" style="flex:1"></button>'; o.append(l); const b = $('p-look'), t = () => b.textContent = LOOKS[Game.save.look || 0].n; t(); b.onclick = () => { Game.save.look = ((Game.save.look || 0) + 1) % LOOKS.length; t(); Snd.play('ui'); Me.build(); Me.update(0); }; };
}

