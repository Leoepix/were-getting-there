/* opening9.js: how a new game begins.
   Open9 is the opening film: eleven shots of the real city, no recorded video, skippable at any moment. It borrows the title screen's mode, so nothing else in the game runs under it.
     Each shot lasts as long as what is said in it. While one is on screen the next place is built a little per frame (`ahead`), so a cut has nothing left to do.
     Bed9 is the song under it: one of the radio's own, muffled, opening up, and gone when he speaks.
   Learn is the first mission, "First stop": walk, throw, stamp, ride. It teaches one thing at a time, survives a reload and can be turned down. Dolores talks while you walk.
   save.open9 = { step } where 0 is never started, 1 to 5 the lesson, 9 finished or skipped */
'use strict';
Object.assign(SAVE0_EXTRA, { open9: { step: 0, tips: {} } }); Game.save.open9 = { step: 0, tips: {} };
const o9 = () => { const S = Game.save; if (!S.open9 || typeof S.open9 !== 'object') S.open9 = { step: 0, tips: {} }; if (!S.open9.tips) S.open9.tips = {}; return S.open9; };

/* ---------------- the film ---------------- */
const Open9 = {
  on: null,
  el() {
    let e = $('film9'); if (!e) {
      e = document.createElement('div'); e.id = 'film9'; e.innerHTML = '<i class="top"></i><i class="bot"></i><div class="cap" role="status"><b></b><p></p></div><div class="card9"><h2></h2><span></span></div><div class="blk"></div><button type="button">Skip</button>';
      document.body.append(e); e.querySelector('button').onclick = v => { v.stopPropagation(); this.skip(); };
    } return e;
  },
  say(who, t, o = {}) { const e = this.el().querySelector('.cap'); e.className = 'cap ' + (o.cls || ''); e.querySelector('b').textContent = who || ''; e.querySelector('p').textContent = t || ''; e.classList.toggle('on', !!t); if (t) Snd.say(t, { pitch: o.pitch || .92, rate: o.rate || 1.02 }); else Voice.stop(); },
  /* how long a line takes: its recording, or a guess for the browser's voice and for readers */
  len: t => Voice.dur(t) || 1 + t.length * .062,
  /* a shot is as long as its lines, with room round them */
  time(s) { let t = s.t0 || .25; for (const [, l] of s.say) t += this.len(l) + .3; return Math.max(s.d, t + (s.tail || 0)); },
  line(o) { const l = o.s.say[o.li]; if (!l || o.t < o.lt) return; o.li++; o.lt = o.t + this.len(l[1]) + .3; const bad = l[0] === 'grid'; this.say(NAME9[l[0]], l[1], bad ? { cls: 'bad', pitch: .2, rate: .8 } : l[0] === 'dolores' ? {} : { pitch: 1.1 }); if (bad) { Game.glitch = .8; Snd.nz(.5, 900, { v: .12, to: 200 }); } },
  card(a, b) { const e = this.el().querySelector('.card9'); e.querySelector('h2').textContent = a || ''; e.querySelector('span').textContent = b || ''; e.classList.toggle('on', !!a); },
  play(done) {
    if (this.on) return; const G = Game; if (G.veh) Drive.off(1); if (G.T) G.kill(G.T); G.mode = 'title'; G.space = null; W.cam.removeFromParent(); W.scene.add(W.cam); G.hand.visible = false; UI.show('hud', false); UI.say(); G.line = LN.L;
    const T = G.T = makeTrain(LN.L, 1, false); T.s = 556; T.v = 0; placeTrain(T); setDoors(T, 0); this.on = { i: -1, t: 0, d: 0, done, G: new T3.Group(), day: W.day, w: W.weather, q: Snd.quiet }; W.weather = 'clear'; W.scene.add(this.on.G); this.el().classList.add('on'); document.body.classList.add('film'); Inp.unlock();
    Snd.quiet = true; if (Snd.ctx && Snd.voice) for (const s of SHOTS9) for (const [, l] of s.say) if (Voice.of(l)) Voice.load(l).catch(() => { }); Bed9.start(SHOTS9.slice(0, CUT9).reduce((a, s) => a + this.time(s), 0)); this.next();
  },
  next() {
    const o = this.on; if (o.off) { o.off(); o.off = null; } while (o.G.children.length) disposeTree(o.G.children[0]); this.card(); const s = SHOTS9[++o.i]; if (!s) { this.end(1); return; }
    o.t = 0; o.now = 0; o.d = this.time(s); o.s = s; o.li = 0; o.lt = s.t0 || .25; this.say(); this.el().querySelector('.blk').style.opacity = s.dark ? 1 : 0; s.in(o); this.cam(0); W.keep = false; const p = W.cam.position.clone(); streamWorld(LN.L, Game.T.s, p, true); streamNear(p, 90); W.keep = true; const n = SHOTS9[o.i + 1]; o.nx = n ? n.at() : null; o.ns = 0;
  },
  /* build where the film goes next, in the time this shot has to spare, then draw it once at the size of a stamp so the graphics card has it too */
  ahead(dt) {
    const o = this.on, q = o.nx; if (!q || o.t < .15 || dt < .025 && (o.sk = !o.sk)) return; const now = W.cam.position;
    if (o.ns === 0) { const a = streamWorld(LN.L, Game.T.s, q, false), b = dt > .025 ? streamTiles(q, false, Math.min(160, dt * 280)) : a; if (!a && !b) o.ns = 1; }
    else if (o.ns === 1) { const n = Near.m.size; streamNear(q, 2); if (Near.m.size === n) o.ns = 2; streamNear(now, 1); }
    else if (o.ns < 14) { const r = W.r, c = this.c2 || (this.c2 = new T3.PerspectiveCamera(36, 2, .1, W.cam.far)), a = (o.ns - 2) * Math.PI / 6, t = this.rt || (this.rt = new T3.WebGLRenderTarget(24, 24, { type: T3.HalfFloatType })), old = r.getRenderTarget(), sh = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate; c.position.copy(q); c.lookAt(q.x + Math.sin(a), q.y - .12, q.z + Math.cos(a)); c.updateMatrixWorld(true); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; try { r.setRenderTarget(t); r.render(W.scene, c); } finally { r.setRenderTarget(old); r.shadowMap.autoUpdate = sh; r.shadowMap.needsUpdate = nu; } o.ns++; }
  },
  cam(dt) { const o = this.on, u = clamp(o.t / o.d), [p, q, f] = o.s.cam(u, o, dt); W.cam.position.copy(p); W.cam.up.set(0, 1, 0); W.cam.lookAt(q); if (W.cam.fov !== (f || 50)) { W.cam.fov = f || 50; W.cam.updateProjectionMatrix(); } W.cam.updateMatrixWorld(true); },
  update(dt) { const o = this.on, now = performance.now(), real = Math.min(1, (now - (o.now || now)) / 1000); o.now = now; o.t += Game.hold ? dt : Math.max(dt, real); /* by the clock, so that a slow computer sees fewer frames and not a longer film */ this.line(o); this.cam(dt); Bed9.update(); if (o.s.dark) this.el().querySelector('.blk').style.opacity = clamp(1 - (o.t - .1) / o.s.dark); if (o.t >= o.d) this.next(); else this.ahead(real || dt); },
  skip() { if (this.on && !this.on.out) this.end(); },
  /* put the game back as it was before the film */
  clear() { const o = this.on, G = Game; if (o.off) o.off(); disposeTree(o.G); if (G.T) G.kill(G.T); G.T = null; this.on = null; W.keep = false; Snd.quiet = o.q; Bed9.end(); W.day = o.day; W.weather = o.w; this.say(); this.card(); this.el().classList.remove('on'); document.body.classList.remove('film'); UI.show('hud', true); G.hand.visible = true; },
  /* the last shot ends where the player stands, so it needs no fade; a skip does */
  end(soft) { const o = this.on; if (!o || o.out) return; o.out = 1; if (soft) { this.clear(); o.done && o.done(); return; } this.say(); UI.fade(() => { if (this.on !== o) return; this.clear(); o.done && o.done(); }, '', .5); }
};
{ const f = Game.titleCam; Game.titleCam = function (dt) { if (Open9.on) { if (!Open9.on.out) Open9.update(dt); } else f.call(this, dt); }; }
/* anything else that puts the player somewhere ends the film */
for (const k of ['toStreet', 'toPlatform']) { const f = Game[k]; Game[k] = function (...a) { if (Open9.on) Open9.clear(); return f.apply(this, a); }; }
addEventListener('keydown', e => { if (Open9.on && !e.repeat && [' ', 'Enter', 'Escape', 'e', 'E'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); Open9.skip(); } }, true);

/* the song under the film: from the radio's own shelf, heard through a wall. It opens up as the film goes, drops out dead when he speaks, and comes back quietly at the end */
const Bed9 = {
  url: 'audio/radio/same-old-route.mp3', peak: 155.5, a: null, n: null, st: 0,
  start(len) {
    this.kill(); if (!Snd.ctx || !Snd.musicVol) return; const c = Snd.ctx;
    try { const a = this.a = new Audio(this.url); a.preload = 'auto'; const s = c.createMediaElementSource(a), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(); f.type = f2.type = 'lowpass'; f.frequency.value = f2.frequency.value = 230; g.gain.value = 0; s.connect(f); f.connect(f2); f2.connect(g); g.connect(Snd.master); this.n = { f, f2, g }; a.currentTime = Math.max(0, this.peak - len); this.len = len; this.t0 = performance.now(); this.st = 1; const p = a.play(); if (p) p.catch(() => this.kill()); } catch (e) { this.kill(); }
  },
  set(v, hz, k = .15) { const n = this.n, t = Snd.ctx.currentTime; n.g.gain.setTargetAtTime(v * Snd.musicVol, t, k); n.f.frequency.setTargetAtTime(hz, t, .2); n.f2.frequency.setTargetAtTime(hz * 1.3, t, .2); },
  /* speech always wins: the song drops to about a third under a line */
  update() { if (!this.n) return; const u = clamp((performance.now() - this.t0) / 1000 / this.len), q = Voice.busy ? .36 : 1; if (this.st === 1) this.set((.5 + u * .75) * q, 230 * Math.pow(6.5, u * u)); else if (this.st === 3) {
      const v=clamp((performance.now()-this.backAt)/4000),e=v*v*(3-2*v);
      this.set((.55+.45*e)*q,480*Math.pow(18000/480,e));
    } else if(this.st===4){
      const v=clamp((performance.now()-this.fadeAt)/1000/this.fadeLen);
      this.set(.85*(1-v)*(1-v)*q,18000,.25);
    } },
  cut() { if (!this.n) return; this.st = 2; this.n.g.gain.cancelScheduledValues(0); this.n.g.gain.setTargetAtTime(0, Snd.ctx.currentTime, .012); setTimeout(() => { if (this.st === 2 && this.a) this.a.pause(); }, 200); },
  back() { if (!this.n) return; this.st = 3; this.backAt=performance.now(); const p = this.a.play(); if (p) p.catch(() => { }); },
  fade(len) { if (this.n) { this.st=4; this.fadeAt=performance.now(); this.fadeLen=Math.max(1,len); } },
  end() { if (!this.n) return; const n = this.n, a = this.a; this.n = this.a = null; this.st = 0; n.g.gain.cancelScheduledValues(0); n.g.gain.setTargetAtTime(0, Snd.ctx.currentTime, .9); setTimeout(() => { a.pause(); a.removeAttribute('src'); a.load(); n.g.disconnect(); }, 4500); },
  kill() { if (this.a) this.a.pause(); if (this.n) this.n.g.disconnect(); this.a = this.n = null; this.st = 0; }
};
document.addEventListener('visibilitychange', () => { const a = Bed9.a; if (!a || Bed9.st === 2) return; if (document.hidden) a.pause(); else a.play().catch(() => { }); });

/* things only the film needs */
const FILM9 = {
  /* somebody the player has yet to meet, standing where they really stand */
  who(o, id, day) { const F = FRIENDS[id], G = o.G, m = friendMesh(id), y = F.up ? F.up() : groundY(F.x, F.z); m.position.set(F.x, y + .05, F.z); m.rotation.y = F.ry; G.add(m); const had = F.hide; F.hide = 1; if (F.m) F.m.visible = false; if (F.mk) F.mk.visible = false; o.off = () => { F.hide = had; if (F.m) F.m.visible = true; }; o.y = y; o.F = F; o.m = m; W.day = day; },
  spot(id) { const F = FRIENDS[id]; return V3(F.x + Math.sin(F.ry) * 3, (F.up ? F.up() : groundY(F.x, F.z)) + 1.5, F.z + Math.cos(F.ry) * 3); },
  prop(o, f) { const g = new GB(); f(g); const m = g.mesh(MAT.vc, false); o.m.add(m); return m; },
  round(u, o, a0, a1, r0, r1, h = 1.5, look = 1.3) { const F = o.F, a = F.ry + lerp(a0, a1, u), r = lerp(r0, r1, u); return [V3(F.x + Math.sin(a) * r, o.y + h, F.z + Math.cos(a) * r), V3(F.x, o.y + look, F.z), 42]; },
  /* him, as nobody has seen him yet: a hill of stopped cars with its headlights on */
  shape() { const g = new GB(), R = new RNG(5); for (let i = 0; i < 46; i++) { const a = R.r(0, TAU), y = R.r(0, 1), r = (1 - y * .72) * 4.6; g.base = new T3.Matrix4().compose(V3(Math.cos(a) * r, y * 9.5, Math.sin(a) * r * .8), new T3.Quaternion().setFromEuler(new T3.Euler(R.r(-.4, .4), a, R.r(-.5, .5))), V3(1.1, 1.1, 1.1)); const c = R.pick(['#101116', '#15131a', '#0c0d11']); g.bx(0, 0, 0, 1.8, .7, 4.2, c); g.bx(0, .7, -.2, 1.5, .55, 2, '#08090c'); g.box(0, .45, 2.12, 1.4, .1, .05, '#5a1410', { glow: 1.2 }); } g.base = null; g.bx(0, 9, 0, 4.2, 2.6, 3, '#120d10'); g.bx(0, 11.6, -.2, 3.4, 1.3, 2.2, '#0a0b0f'); for (let i = 0; i < 9; i++) g.box(-1.2 + i * .3, 9.7, 1.56, .12, .9, .1, '#8a2a18', { glow: 1.4 }); for (const s of [-1, 1]) { g.add('cyl24', s * 1.3, 10.9, 1.52, .56, .2, .56, '#ffe9a0', { rx: Math.PI / 2, glow: 5 }); g.box(s * 1.3, 11.62, 1.7, 1.7, .34, .3, '#0a0608', { rz: s * .3 }); } return g.mesh(); }
};
const mid9 = f => (u, o, dt) => f(u * u * (3 - 2 * u), o, dt);
/* who is talking, as far as the player knows yet */
const NAME9 = { dolores: 'DOLORES', grid: 'UNKNOWN SIGNAL', theo: 'SOMEBODY IN FAIRMOUNT', jameo: 'SOMEBODY ON 52ND STREET', isaac: 'SOMEBODY ON BROAD STREET' };
/* the jam: where the third shot looks */
const JAM9 = () => { const [ax, az] = geoXZ(39.9405, -75.1668), q = roadAt(ax, az, 60); return { r: q.r, s: clamp(q.s, 30, q.r.len - 60) }; };
/* The new montage uses existing world geometry, not video or a new soundtrack. */
function scenic9(lat,lon,from,to,look,day,start=false){
  const point=(a)=>{const [x,z]=geoXZ(lat,lon);return V3(x+a[0],Math.max(terr(x+a[0],z+a[2])+a[1],a[1]),z+a[2]);};
  return {d:5.5,say:[],at:()=>point(from),in(){W.day=day;if(start)Bed9.back();},cam:mid9(u=>[point(from).lerp(point(to),u),point(look),50])};
}
/* d: at least this long. at: where the camera will be, asked while the shot before it plays. dark: seconds to come up from black; every other cut is straight */
const SHOTS9 = [
  { d: 6.5, dark: 1.1, t0: .9, at: () => LN.L.pos(612, -9), say: [['dolores', 'Used to be, you’d wait six minutes for the El. Now everything’s late. Everywhere, all at once.']], in(o) { W.day = .34; Game.T.s = 556; Game.T.v = 17; o.h = 0; }, cam(u, o, dt) { const T = Game.T, l = LN.L; T.v = Math.max(0, T.v - dt * (u > .16 ? 7.5 : 1)); T.s += T.v * dt; placeTrain(T); if (T.v < 9 && !o.h) { o.h = 1; Snd.play('horn'); Snd.nz(1.5, 2600, { v: .1, to: 900, q: 6 }); } const p = l.pos(612, -9), q = l.pos(T.s + 4, 0); return [V3(p.x, l.y(612) + 5.2 - u * .8, p.z), V3(q.x, l.y(T.s) + 1.9, q.z), 48]; } },
  { d: 5.5, at: () => V3(-150, 74, 190), say: [['dolores', 'Thirty-one years I’ve driven this train. I never seen the city like this.']], in() { W.day = .29; }, cam: mid9(u => [V3(lerp(-150, -80, u), lerp(74, 57, u), lerp(190, 156, u)), V3(0, 30, 0), 46]) },
  { d: 6.5, at() { const { r, s } = JAM9(), p = r.pos(s - 5, .4); return V3(p.x, roadY(p.x, p.z, r, s) + 2.5, p.z); }, say: [['dolores', 'There’s fellas with cones for heads makin’ sure it stays stuck. Somebody’s behind that. Nobody’ll say who.']], in(o) {
    W.day = .36; const { r, s: s0 } = JAM9(), G = o.G, L = [], K = ['sedan', 'suv', 'pickup', 'coupe']; o.r = r; o.s0 = s0; const ks = Object.keys(MOTORS).filter(k => !MOTORS[k].ride && ['pip', 'commuter', 'hauler', 'ridge', 'stoga', 'kelpius'].includes(k));
    for (let i = 0; i < 9; i++) for (const n of [-1, 1]) { const s = o.s0 + i * 5.1 + (n > 0 ? 1.2 : 0), p = r.pos(s, n * Math.min(1.9, r.w * .4)), k = ks[(i * 3 + (n > 0 ? 1 : 0)) % ks.length]; L.push([k, p.x, roadY(p.x, p.z, r, s) + .06, p.z, r.ang(s) + (n > 0 ? 0 : Math.PI) + (hash2(i, n + 4) - .5) * .5, MOTORS[k].cols[i % MOTORS[k].cols.length]]); }
    G.add(standCars(L)); o.c = [0, 1, 2, 3, 4].map(i => { const m = new T3.Group(), s = o.s0 + 5 + i * 5.6; EN.cone.mk({}).forEach(q => m.add(q)); const p = r.pos(s, (i % 2 ? .5 : -.4)); m.position.set(p.x, roadY(p.x, p.z, r, s) + .05, p.z); m.userData.y = m.position.y; m.rotation.y = r.ang(s) + Math.PI; G.add(m); return m; }); o.h = 0; },
    cam(u, o) { o.c.forEach((m, i) => { m.position.y = m.userData.y + Math.abs(Math.sin(o.t * 5 + i * 1.3)) * .5; m.rotation.y += Math.sin(o.t * 3 + i) * .01; }); if (o.t > o.h) { Snd.play('honk'); o.h = o.t + .9 + hash2(o.t * 9 | 0, 2); } const r = o.r, s = o.s0 - 5 + u * 9, p = r.pos(s, .4), q = r.pos(s + 14, 0), y = roadY(p.x, p.z, r, s); return [V3(p.x, y + 2.5 + u * .7, p.z), V3(q.x, y + 1.1, q.z), 50]; } },
  { d: 3.3, t0: .1, at: () => FILM9.spot('theo'), say: [['dolores', 'But this city’s got regulars. This one builds things he probably shouldn’t.'], ['theo', 'Load path’s everything.']], in(o) { FILM9.who(o, 'theo', .37); /* a length of steel beam on his shoulder */ o.p = FILM9.prop(o, g => { g.bx(0, 0, .15, .17, .03, 2.1, '#a8482c'); g.bx(0, .03, .15, .035, .14, 2.1, '#b8532f'); g.bx(0, .17, .15, .17, .03, 2.1, '#a8482c'); }); }, cam: (u, o) => { o.p.position.set(-.21, 1.5 + Math.sin(o.t * 2.6) * .012, 0); o.p.rotation.x = Math.sin(o.t * 1.7) * .025; return FILM9.round(u, o, .75, .3, 4.1, 3, 1.5, 1.45); } },
  { d: 3.1, t0: .1, at: () => FILM9.spot('jameo'), say: [['dolores', 'This one hears music nobody else can hear yet.'], ['jameo', 'You hear that? The whole block’s in B flat.']], in(o) { FILM9.who(o, 'jameo', .4); o.p = [0, 1, 2, 3].map(i => FILM9.prop(o, g => { const c = ['#ffd23f', '#5cd8ff', '#ff7ab8', '#8cff7a'][i]; g.sph(0, 0, 0, .07, c, { glow: 1.6 }); g.bx(.06, 0, 0, .022, .3, .022, c, { glow: 1.6 }); g.bx(.12, .24, 0, .13, .06, .022, c, { glow: 1.6 }); })); }, cam: (u, o) => { o.m.position.y = o.y + .05 + Math.abs(Math.sin(o.t * 4.6)) * .05; o.m.rotation.y = o.F.ry + Math.sin(o.t * 2.3) * .16; o.p.forEach((p, i) => { const k = (o.t * .42 + i / 4) % 1; p.position.set(Math.sin(i * 2.4 + k * 2) * .62, 1.25 + k * 1.35, Math.cos(i * 2.4) * .3 + .1); p.scale.setScalar(Math.sin(k * Math.PI)); }); return FILM9.round(u, o, -.8, -.3, 3.6, 2.7); } },
  { d: 3.1, t0: .1, at: () => FILM9.spot('isaac'), say: [['dolores', 'And him? He saw it comin’.'], ['isaac', 'She’s late. She is NEVER late.']], in(o) { FILM9.who(o, 'isaac', .38); o.h = 0; }, cam: (u, o) => { o.m.rotation.y = o.F.ry + Math.sin(clamp(o.t / 1.2) * Math.PI) * .7; if (o.t > 1.7 && !o.h) { o.h = 1; Snd.play('shutter'); Game.flash = .5; } return FILM9.round(u, o, .3, .75, 2.5, 3.3); } },
  { d: 7.5, dark: .9, t0: 1.7, tail: 1.2, at: () => V3(-9.8, 3.4, 60), say: [['grid', 'Good evening, Philadelphia. You are going nowhere.']], in(o) { W.day = .93; const m = FILM9.shape(); m.scale.setScalar(4.4); m.rotation.y = .12; o.m = m; o.G.add(m); Bed9.cut(); Snd.play('boom'); Snd.tone(41, 6, { v: .26, type: 'sawtooth', to: 30 }); o.al = 0; },
    cam(u, o) { const e = 1 - Math.pow(1 - u, 2); o.m.position.set(-17, lerp(-46, 4, e) + Math.sin(o.t * 1.3) * .4, -44); if (o.t > o.d - 1.5 && !o.al) { o.al = 1; Game.glitch = 1; Snd.play('alarm'); } return [V3(-9.8 + u, 3.4 + u * 2, 60), V3(-5, lerp(15, 29, e), 0), 58]; } },
  /* Gridlock's threat gives way to Philadelphia in full color and sound. */
  scenic9(39.9524,-75.1636,[-175,92,95],[-100,75,125],[0,28,0],.35,true), // skyline and City Hall
  scenic9(39.9656,-75.1810,[-95,75,125],[-18,52,115],[10,18,-10],.39), // Schuylkill and Art Museum
  scenic9(39.9535,-75.1395,[100,80,105],[55,56,30],[-180,22,5],.42), // river and the skyline
  /* ends on the exact spot, and the exact view, the player starts with */
  { d: 6.5, dark: .5, t0: .5, at() { const a = L2W(HUBS[0].P, 5, 11.5); return V3(a.x, groundY(a.x, a.z) + 5.5, a.z); }, say: [['dolores', 'This here’s a Passport to Philly. Thirty stops. Nobody’s ever filled one. Come find me, hon.']], in(o) { W.day = o.day; Bed9.fade(o.d); const P = HUBS[0].P, a = L2W(P, 5, 11.5), b = L2W(P, 0, 0), y = groundY(P.x, P.z), [x, z, yaw] = Learn.start9(), q = { x, z }; collide(q, .4); const e = V3(q.x, groundY(q.x, q.z) + 1.62, q.z), n = 14, c = Math.cos(.1); o.a = V3(a.x, y + 5.5, a.z); o.b = V3(b.x, y + 5, b.z); o.e = e; o.f = V3(e.x - Math.sin(yaw) * c * n, e.y + Math.sin(.1) * n, e.z - Math.cos(yaw) * c * n); o.c = 0; Learn.dolores(); }, cam(u, o) { if (o.t > 1 && !o.c) { o.c = 1; Open9.card('We’re Getting There', 'All of Philadelphia. Eventually.'); Snd.play('chime'); } if (u > .62 && o.c === 1) { o.c = 2; Open9.card(); } const k = clamp((u - .3) / .7), e = k * k * (3 - 2 * k), v = clamp(e * 1.15); return [o.a.clone().lerp(o.e, e), o.b.clone().lerp(o.f, v), lerp(50, 72, e)]; } }
];
/* the shot he turns up in */
const CUT9 = SHOTS9.findIndex(s => s.say.some(l => l[0] === 'grid'));

/* ---------------- the first mission ---------------- */
const Learn = {
  start9() { const P = HUBS[0].P, q = L2W(P, -10.5, 1.5); return [q.x, q.z, P.ry - Math.PI / 2 + .12]; },
  spot() { const P = HUBS[0].P; return L2W(P, -1.6, 1); },
  t: (k, p) => Inp.touch ? p : k,
  /* Dolores waits outside the Tower while the lesson lasts */
  dolores() { if (this.m) return; const q = this.spot(), s = this.start9(), m = this.m = kitPerson({ seed: 69, body: 'f', pose: 'wave', hat: 'conductor', shirt: '#1f3f7a', pants: '#20242c', hair: '#8b8b8b', plain: 1 }); m.position.set(q.x, groundY(q.x, q.z) + .05, q.z); m.rotation.y = Math.atan2(s[0] - q.x, s[1] - q.z); W.city.add(m); },
  gone() { if (this.m) disposeTree(this.m); this.m = null; this.tell(); this.unsign(); },
  /* Dolores, out loud, one line after another, while the player gets on with it */
  tell(...L) { this.q = L; this.qt = 0; },
  talk(dt) { if (!this.q || !this.q.length || (this.qt -= dt) > 0) return; const l = this.q.shift()[1]; UI.say('Dolores', l); this.qt = UI.sayT + .15; },
  /* something to throw the first pretzel at */
  sign() { this.unsign(); const p = L2W(HUBS[0].P, 3.2, 3.4), g = new GB(), G = new T3.Group(), a = HUBS[0].P.ry; g.bx(0, 0, 0, .5, .08, .5, '#2a2c30'); g.bx(0, .08, 0, .07, 1.2, .07, '#8a8f96'); g.box(0, 1.65, 0, .92, .92, .05, '#ff8a1e', { rz: Math.PI / 4 }); g.box(0, 1.65, .03, .78, .78, .02, '#1a1a1a', { rz: Math.PI / 4 }); g.box(0, 1.65, .045, .7, .7, .02, '#ff8a1e', { rz: Math.PI / 4 }); for (const x of [-.12, .12]) g.box(x, 1.72, .06, .07, .2, .02, '#1a1a1a'); g.box(0, 1.47, .06, .36, .06, .02, '#1a1a1a'); G.add(g.mesh(MAT.vc)); const s = this.start9(); G.position.set(p.x, groundY(p.x, p.z) + .04, p.z); G.rotation.y = Math.atan2(s[0] - p.x, s[1] - p.z); W.city.add(G); this.sg = { G, n: 0, seen: new Set(), a }; },
  unsign() { if (this.sg) disposeTree(this.sg.G); this.sg = null; },
  /* the first game in the Tower: what Dolores would pick, short and slow. Anything else on the card is still there to choose */
  first() { const n = o9().step; return n > 0 && n < 6; },
  skip(q) {
    clearTimeout(this.rt);
    if (Combat.on && Combat.o?.learn) Combat.end(true);
    this.sw = 0;
    o9().step = 9; Game.save.tut = 1; this.gone();
    if (Miss.on?.learn) Miss.end();
    Game.store();
    if (!q) UI.toast('The city’s yours', this.t('The keys are along the bottom. Pause (P) lists all of them.', 'Pause lists every control.'), 5);
  },
  mission() { const M = Miss.start({ n: 'First stop', learn: 1, color: '#ffd23f', fail: why => { if (/dev mode/.test(why || '')) Learn.skip(1); else Learn.again(); }, upd: dt => this.upd(dt), off: () => { if (!Learn.quiet) Learn.gone(); } }); return M; },
  /* knocked out half way: pick it up again once the player is back on their feet */
  again() { const n = o9().step; clearTimeout(this.rt); this.rt = setTimeout(() => { if (o9().step !== n || n < 1 || n > 5 || Miss.on) return; if (Game.playing()) this.begin(n === 2 ? 1 : n === 5 ? 4 : n); else this.again(); }, 900); },
  begin(step = 1) { const o = o9(); o.step = step; if (step === 1) this.hit9 = 0; Game.save.tut = 1; Learn.quiet = 1; this.mission(); Learn.quiet = 0; this.dolores(); this.go(step); Game.store(); },
  go(n) {
    const o = o9(); o.step = n; this.w = 0; const q = this.spot(), T = HUBS[0].pos, S0 = LN.L.st[0], el = S0.curb ? S0.sp[0] : S0.ent;
    if (n === 1) this.tell(...TELL9.hi);
    if (n === 1) Miss.go({ txt: this.t('Walk to Dolores. W A S D moves you, the mouse looks around.', 'Walk to Dolores. Left thumb moves you, right thumb looks around.'), x: q.x, z: q.z, r: 3, n: 'Dolores', fn: () => this.go(2) });
    else if (n === 2 && !this.hit9) { this.w = 0; this.tell(...TELL9.pass); this.sign(); Game.wpn = 0; Miss.go({ txt: this.t('Look at the orange sign and click to throw a pretzel at it.', 'Look at the orange sign and tap Throw.') }); }
    else if (n === 2) { let k = 0; this.unsign(); this.tell(...TELL9.arm); const go = () => { if (o9().step !== 2 || Combat.on) return; Miss.go({ txt: this.t('Click to throw pretzels at the cone-heads. X dodges.', 'Tap Throw to pelt the cone-heads. Dodge gets you clear.') }); Game.streetFight(['cone', 'cone'], { learn: 1, max: 2, at: () => { const c = L2W(HUBS[0].P, 6 + 2 * (k++ % 2), 1.4); return V3(c.x, groundY(c.x, c.z), c.z); }, onWin: () => { Snd.play('win'); Game.heal(40, true); this.go(3); }, onLose: () => { this.w = 1; } }); for (const e of Combat.list) { e.hp = e.max = 30; } }; if (Game.mode === 'street' && !Combat.on) go(); else this.w = 1; }
    else if (n === 3) { this.tell(...TELL9.tower); Miss.go({ txt: HUBS[0].P.walk ? this.t('Press E at the door to go into the Tower. Then stand on the gold circle and press E to play.', 'Tap Use at the door to go into the Tower. Then stand on the gold circle and tap Use to play.') : this.t('Stand on the gold circle and press E to play the Tower.', 'Stand on the gold circle and tap Use to play the Tower.'), x: T.x, z: T.z, r: .01, n: 'The Tower Theater' }); }
    else if (n === 4) { this.tell(...TELL9.el); Miss.go({ txt: this.t('Walk to the 69th Street station and press E to go in.', 'Walk to the 69th Street station and tap Use to go in.'), x: el.x, z: el.z, r: .01, n: '69th Street station' }); }
    else if (n === 5) Miss.go({ txt: this.t('Wait for the doors to open, then press E to board.', 'Wait for the doors to open, then tap Use to board.') });
    else this.done();
  },
  /* E beside her: out of the lesson, for people who know the way */
  ask() { this.tell(); Talk.run('dolores', 'You want me to walk you through it, or you know your way around?', null, [['Walk me through it', null], ['I know my way around', () => this.skip()]]); },
  /* has a pretzel met the sign? After four throws anything counts */
  aim(dt) { const S = this.sg, c = S.G.position; for (const q of Combat.shots) { if (!S.seen.has(q)) { S.seen.add(q); S.n++; } const p = q.m.getWorldPosition(V3()); if (Math.hypot(p.x - c.x, p.z - c.z) < .85 && Math.abs(p.y - c.y - 1.5) < 1.1 || S.n > 3 && q.t > .5) { Snd.play('crit'); Snd.nz(.3, 3200, { v: .2, q: 8 }); S.G.rotation.x = -.5; q.dead = 1; q.m.removeFromParent(); Combat.shots = Combat.shots.filter(k => k !== q); this.hit9 = 1; this.sw = .9; return; } } },
  upd(dt) {
    const o = o9(), G = Game, m = G.mode; if (o.step >= 9) return; this.talk(dt); if (this.sw > 0 && (this.sw -= dt) <= 0) { this.go(2); return; } if (this.sg && !this.sw) this.aim(dt); if (this.m && G.P && m === 'street') { const a = Math.atan2(G.P.x - this.m.position.x, G.P.z - this.m.position.z); this.m.rotation.y += angDiff(this.m.rotation.y, a) * Math.min(1, dt * 3); }
    if (o.step < 4 && G.save.stamps[HUBS[0].id]) { this.go(4); return; }
    if (o.step === 2 && this.w && m === 'street' && !Combat.on && !UI.open && !UI.fading) { const q = this.spot(); if (this.w === 1) { this.w = 2; this.tell(...TELL9.lost); Miss.go({ txt: 'Catch your breath, then go back to Dolores.', x: q.x, z: q.z, r: 5, n: 'Dolores', fn: () => this.go(2) }); } }
    if (o.step < 4 && (m === 'platform' || m === 'train')) { this.go(m === 'train' ? 6 : 5); return; }
    if (o.step === 4 && m === 'platform') this.go(5); else if (o.step >= 4 && o.step < 6 && m === 'train') this.go(6); else if (o.step === 5 && m === 'street') this.go(4);
  },
  done() { const o = o9(); o.step = 9; Miss.end(); this.gone(); Snd.play('win'); Game.earn(20, 'Dolores', true); Game.store(); UI.toast('You’re riding', `${this.t('Press M', 'Tap Map')} for your Passport and the map. The next stop on your list is already marked.`, 7); this.ride = { t: 0, st: 0 }; },
  /* the same on the 1:1 city's own trains: how fast this one may go, 0 to 1 */
  hold9(dt, T) {
    const R = this.ride; if (!R || Combat.on || Game.pend || UI.open || Operator.on || T.state !== 'run') return R?.st === 1 ? 0 : R && !R.st && T.state === 'dwell' ? 4 : 1; // nobody waits minutes at 69th Street for the first ride
    R.t += dt; if (!R.st) { if (R.t < 2.5 || T.v < 6 || T.far < 60) return 1; R.st = 1; R.t = 0; Snd.nz(1.4, 2400, { v: .16, to: 700, q: 6 }); Snd.play('alarm'); Game.glitch = 1; Radio.play(TELL9.grid); }
    if (R.st === 1 && R.t > 1.5 && (!Radio.busy() || Radio.who !== 'grid' || R.t > 14)) { R.st = 2; R.t = 0; Snd.play('chime'); }
    if (R.st === 2 && R.t > 2) this.ride = null; return R.st === 1 ? Math.max(0, 1 - R.t / 1.6) : clamp(R.t / 2);
  },
  /* the first ride: he stops the train, says his piece, and lets it go */
  stop9(dt) {
    const R = this.ride, G = Game, T = G.T; if (G.mode !== 'train' || !T || T.state === 'final') { if (R.st) Radio.stop(); this.ride = null; return false; } if (Combat.on || G.pend || UI.open || Cab.on) return R.st === 1; if (T.state !== 'run') return false;
    if (!R.st) { R.t += dt; const far = T.next ? Math.abs(T.next.s - T.s) : 0; if (R.t < 2.5 || T.v < 6 || far < 60) return false; R.st = 1; R.t = 0; Snd.nz(1.4, 2400, { v: .16, to: 700, q: 6 }); Snd.play('alarm'); G.glitch = 1; Radio.play(TELL9.grid); }
    if (R.st === 1) { R.t += dt; T.v = damp(T.v, 0, 2.6, dt); if (T.v < .05) T.v = 0; T.s += T.dir * T.v * dt; placeTrain(T); if (R.t > 1.5 && (!Radio.busy() || Radio.who !== 'grid' || R.t > 14)) { R.st = 2; this.ride = null; Snd.play('chime'); } return true; } return false;
  }
};
/* what Dolores says, and when */
const TELL9 = {
  hi: [['dolores', 'There you are. New rider, right? I can tell. You looked both ways for a train that’s on a bridge.'], ['dolores', 'Come on over. I don’t bite.']],
  pass: [['dolores', 'And take a pretzel. Go on, throw it at that sign. Get a feel for it.']],
  arm: [['dolores', 'What an arm! Good, ’cause see those two by the door? They’re not here for the show.']],
  lost: [['dolores', 'Catch your breath, hon. They’re not goin’ anywhere.']],
  tower: [['dolores', 'Look at you. Nobody’s moved those two all week.'], ['dolores', 'Now, the Tower. Stand on the gold circle. I’d pick Last El Home, on Easy. It’s short and it’s sweet.'], ['dolores', 'Or pick whatever you like. I drive a train, I’m not your mother.']],
  el: [['dolores', 'One down. Now go upstairs and catch the El. Everything else in this town is on a line somewhere.'], ['dolores', 'This is your Passport. Thirty stops: the food, the games, the good stuff. Fill it and maybe we find out who’s jamming up my city.']],
  grid: [['grid', 'Thirty stops. I have stopped one train. I can stop them all.'], ['dolores', 'Don’t you listen to him. Check your map, hon. Your next stop’s already marked.']]
};
INTER.push((add, a, m) => { const n = o9().step; if (m === 'street' && Learn.m && !Combat.on && !Learn.sg && n > 1 && n < 5) { const p = Learn.m.position; add(p.x, p.z, 1.9, 'Talk to Dolores', () => Learn.ask(), .2); } });
{ const f = Game.drive; Game.drive = function (dt) { if (Learn.ride && Learn.stop9(dt)) return; f.call(this, dt); }; }
/* pretzels can be thrown outside a fight while the sign is up */
{ const f = Sand.brawl; Sand.brawl = function (w) { return !!Learn.sg && w === 'pretzel' && Game.mode === 'street' && !Game.veh || f.call(this, w); }; }
/* Dot rings once the lesson is over, not on top of it */
{ const b = Story.BEATS.find(b => b.id === 'dot0'), f = b.when; b.when = S => !Learn.first() && !Learn.ride && f(S); }
/* the Tower's set list, the first time: Dolores's pick is chosen and marked, and is half as long */
{ const D = MGS.rhythm, su = D.setup, init = D.init, res = D.results, mine = () => { const c = Beat.cfg(); return Learn.first() && c.song[D.title] === 'lastel' && c.diff === 0; };
  const pickIt = () => { const c = Beat.cfg(); c.song[D.title] = 'lastel'; c.diff = 0; };
  D.setup = function (el) {
    const old = document.getElementById('rec9'); if (old) old.remove(); if (!Learn.first()) return su.call(this, el); if (!Learn.pk) { Learn.pk = 1; pickIt(); } su.call(this, el);
    const b = document.createElement('button'); b.id = 'rec9'; b.type = 'button'; const show = () => { const m = mine(); b.className = m ? 'on' : ''; b.innerHTML = `<b>${m ? '✓ ' : ''}Recommended: Last El Home, Easy</b><span>Dolores’s pick. Slow notes, half the length. Or choose any song and level below.</span>`; }; show();
    b.onclick = () => { pickIt(); Snd.play('ui'); su.call(this, el); show(); }; el.before(b); el.addEventListener('click', () => setTimeout(show, 0));
  };
  D.init = function (S) { init.call(this, S); if (!mine()) return; S.pulseId = 'short'; const bar = 60 / S.sg.bpm * 4, end = bar * 15; S.mu = { ...S.mu, E: S.mu.E.filter(e => e.t < end) }; S.n = S.n.filter(n => (n.e || n.t) < end - bar * .5); S.end = end + .8; };
}
/* a new game: film, then the sidewalk outside the Tower, then the lesson */
Game.intro = function () { setTimeout(() => Open9.play(() => { Game.toStreet(...Learn.start9()); Game.P.pitch = .1; Learn.begin(1); }), 0); };
{
  const pause = UI.pause;
  UI.pause = function () {
    pause.call(this);
    const actions = document.querySelector('#pause-menu .pause-actions');
    if (!actions || !Learn.first() || $('p-skip-tutorial')) return;
    const skip = document.createElement('button');
    skip.id = 'p-skip-tutorial';
    skip.textContent = 'Skip tutorial';
    skip.onclick = () => {
      Learn.skip(1);
      if ($('say').querySelector('b')?.textContent === 'Dolores') { Voice.stop(); UI.say(); }
      UI.card(null);
      UI.toast('Tutorial skipped', 'You’re free to explore.', 3);
    };
    actions.append(skip);
  };
}
{ const f = Game.resume; Game.resume = function () { f.call(this); const n = o9().step; if (n > 0 && n < 6 && !Open9.on) Learn.again(); }; }
/* other people's missions step over the lesson politely: starting one ends it */
{ const f = Miss.busy; Miss.busy = function () { if (this.on && this.on.learn) { Learn.skip(1); return false; } return f.call(this); }; }

/* ---------------- an easier first hour ---------------- */
{ const f = Game.hurt; Game.hurt = function (d, env) { const s = o9().step, n = this.count(); if (s > 0 && s < 6) { if (this.save.hp - d * 1.2 < 25) d = Math.max(0, (this.save.hp - 25) / 1.4); if (d < .5) { this.inv = Math.max(this.inv || 0, .5); return; } } else if (n < 4 && !(Combat.list || []).some(e => e.boss)) d *= .55 + n * .11; return f.call(this, d, env); }; }
const Tip9 = {
  say(id, a, b) { const t = o9().tips; if (t[id]) return false; t[id] = 1; UI.toast(a, b, 7); return true; }, T: 0,
  update(dt) {
    this.T -= dt; if (this.T > 0) return; this.T = 1; const G = Game, S = G.save, o = o9(), L = Learn.t; if (!o.step || !G.playing() || UI.fading || Combat.on || G.count() > 8) return; const v = G.veh;
    if (S.hp < 45 && G.mode === 'street' && this.say('hp', 'Running on empty', `Food fixes that. Walk up to any food cart or corner store and ${L('press E', 'tap Use')}.`)) return;
    if (v && v.type === 'car' && this.say('car', 'You’re driving', L('W is gas, S is brake, Space is the handbrake, Shift is boost. E parks it.', 'Left thumb: up is gas, down is brake, sideways steers.'))) return;
    if (v && v.type === 'bike' && this.say('bike', 'On a bike', L('W pedals, A and D steer, E hops off anywhere.', 'Left thumb pedals and steers. Use hops off anywhere.'))) return;
    if (G.mode === 'train' && G.T && G.T.state === 'run' && o.step >= 9 && G.save.stats.legs !== 0 && this.say('ride', 'While you ride', L('Hold F to go faster. N naps through to a later stop. C takes a photo out the window.', 'Hold Go to speed up. The Map button plans a trip.'))) return;
    if (G.count() === 2 && G.mode === 'street') this.say('two', 'Two stamps', `The gold line on your map leads to the next one. Or ignore it and wander. ${L('Press Y for your phone.', '')}`);
  }
};
{ const f = Game.step; Game.step = function (dt) { f.call(this, dt); if (this.mode !== 'title') Tip9.update(dt); }; }
if (typeof CAST !== 'undefined') CAST.dolores = { name: 'Dolores', tag: 'Drives the El. Thirty-one years.' };

/* dev mode: watch it again, or take the lesson again */
{ const f = DevUI.missions; DevUI.missions = function () {
  const A = f.call(this), o = o9(), at = Learn.start9(), n = o.step, home = { n: 'First stop', x: at[0], z: at[1], a: at[2] };
  A.unshift({ k: 'Opening', n: 'The opening film', s: 'Forty-five seconds', d: n > 0, go: () => this.to(home), start: () => { if (this.busy()) return; this.stop(); this.street(); const P = Game.P, q = [P.x, P.z, P.yaw]; Open9.play(() => Game.toStreet(...q)); }, fin: () => { if (!o.step) o.step = 9; }, reset: () => { o.step = 0; } },
    { k: 'Opening', n: 'First stop', s: n >= 9 ? 'Done' : n ? 'Step ' + n : 'Not started', d: n >= 9, go: () => this.to(home), start: () => { if (this.busy()) return; this.stop(); this.to(home, 1); this.soon(() => Learn.begin(1)); }, fin: () => Learn.skip(1), reset: () => { Learn.skip(1); o.step = 0; } }); return A;
}; }
