/* rivers.js: fishing anywhere along the Schuylkill and the Delaware. Stand near the water, cast, wait for the bobber, hook it, and reel without snapping the line.
   Fourteen named spots bite faster and run bigger. Everything goes back: the pay is a made-up tagging program. Needs s10() from streetlife.js. */
'use strict';
const RIVERS = {
  schuylkill: { n: 'Schuylkill', r: 95, p: [[40.1110, -75.3470], [40.0700, -75.3100], [40.0560, -75.2720], [40.0240, -75.2220], [40.0080, -75.1960], [39.9900, -75.1960], [39.9705, -75.1885], [39.9675, -75.1840], [39.9510, -75.1815], [39.9420, -75.1990], [39.9330, -75.2110], [39.9150, -75.2030], [39.8880, -75.1970]] },
  delaware: { n: 'Delaware', r: 230, p: [[39.8580, -75.3000], [39.8700, -75.2300], [39.8820, -75.1750], [39.8950, -75.1370], [39.9155, -75.1340], [39.9455, -75.1360], [39.9655, -75.1230], [39.9760, -75.1050], [39.9850, -75.0720], [40.0120, -75.0420], [40.0370, -74.9860]] }
};
/* id: name, rivers (s, d), rarity weight, smallest and largest in pounds, fight 0 to 1, pay, dollars a pound */
const FISH = {
  sunfish: { n: 'Redbreast sunfish', w: 26, r: 'sd', lb: [.2, .9], f: .1, pay: 4, per: 3, c: '#c8843a', say: 'Small, orange, furious.' },
  perch: { n: 'White perch', w: 22, r: 'd', lb: [.4, 1.8], f: .18, pay: 6, per: 3, c: '#b9c2c4', say: 'Every spring, like clockwork.' },
  small: { n: 'Smallmouth bass', w: 17, r: 's', lb: [.8, 5], f: .42, pay: 10, per: 5, c: '#7f7a3c', say: 'It jumped. Everybody on the bank saw it jump.' },
  catfish: { n: 'Channel catfish', w: 22, r: 'sd', lb: [1.5, 14], f: .4, pay: 9, per: 2, c: '#6a7480', say: 'Whiskers and opinions.' },
  shad: { n: 'American shad', w: 11, r: 'sd', lb: [2, 7], f: .55, pay: 18, per: 5, c: '#c3d0d6', say: 'They came all the way up from the ocean for this.' },
  carp: { n: 'Common carp', w: 12, r: 'sd', lb: [5, 28], f: .6, pay: 12, per: 1.5, c: '#b08a3c', say: 'Like reeling in a couch.' },
  snake: { n: 'Northern snakehead', w: 7, r: 'sd', lb: [3, 13], f: .7, pay: 30, per: 4, c: '#5a4a34', say: 'Invasive. The state would like a word with it.' },
  flat: { n: 'Flathead catfish', w: 5, r: 's', lb: [10, 48], f: .82, pay: 35, per: 2, c: '#8a7444', say: 'It lives under the dam and it is not happy to see you.' },
  striper: { n: 'Striped bass', w: 7, r: 'd', lb: [6, 42], f: .85, pay: 40, per: 2.5, c: '#a9b8be', say: 'Stripes down the side and a tail like a door.' },
  sturgeon: { n: 'Atlantic sturgeon', w: 1.2, r: 'd', lb: [60, 190], f: .97, pay: 220, per: .5, c: '#77705f', say: 'Endangered, older than the bridge, and back in the water in ten seconds flat.' }
};
const JUNK10 = [['a tire', 'Somebody dumped this. You could find out who.', 3], ['a SEPTA token', 'Worth more as a story.', 12], ['a boot', 'Left. It’s always a left.', 1], ['a scooter', 'Still beeping.', 8], ['half a hoagie', 'Sealed. You’re not going to. Are you?', 2], ['a parking boot', 'Somebody won that argument.', 15]];
const FISHSPOTS = (CityScale.metric ? /* the banks of the 1:1 city */ [['Bartram’s bend', -4111, 2521], ['Grays Ferry Crescent', -3020, 1053], ['Schuylkill Banks', -1518, 157], ['Below the Water Works', -1798, -1669], ['Boathouse Row', -2097, -1892], ['Strawberry Mansion', -2870, -4234], ['East Falls', -2783, -6102], ['Manayunk', -4988, -7920], ['Conshohocken', -12467, -13053], ['Norristown', -15478, -17647], ['Navy Yard', -940, 7212], ['Pier 68', 2323, 4295], ['Penn Treaty', 2973, -1462], ['Camden Waterfront', 2783, 1085]] : [['Bartram’s bend', -1242, 754], ['Grays Ferry Crescent', -906, 322], ['Schuylkill Banks', -454, 47], ['Below the Water Works', -534, -503], ['Boathouse Row', -629, -572], ['Strawberry Mansion', -857, -1268], ['East Falls', -835, -1832], ['Manayunk', -1492, -2382], ['Conshohocken', -3740, -3916], ['Norristown', -4645, -5294], ['Navy Yard', -282, 2162], ['Pier 68', 697, 1287], ['Penn Treaty', 892, -440], ['Camden Waterfront', 835, 324]]).map(([n, x, z]) => ({ n, x, z }));

const Fishing = {
  on: null, chk: 0, can: null,
  init() { for (const k in RIVERS) RIVERS[k].q = RIVERS[k].p.map(l => geoXZ(...l)); },
  /* which river a spot is on, or null for creeks and ponds */
  river(x, z) { let b = null, bd = 1; for (const k in RIVERS) { const R = RIVERS[k]; for (let i = 1; i < R.q.length; i++) { const [ax, az] = R.q[i - 1], [bx, bz] = R.q[i], ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)), d = Math.hypot(x - ax - ex * t, z - az - ez * t) / (R.r * CityScale.factor); if (d < bd) { bd = d; b = k; } } } return b; },
  spot(P) { return FISHSPOTS.find(s => Math.hypot(s.x - P.x, s.z - P.z) < 45 * CityScale.factor) || null; },
  /* where a cast would land: straight ahead if that is water, otherwise whichever water needs the least turning */
  aim(P) { for (const o of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.1, -2.1, 2.6, -2.6, 3.14]) { const a = P.yaw + o, s = -Math.sin(a), c = -Math.cos(a); for (const d of [11, 9, 7, 5, 14]) { const x = P.x + s * d, z = P.z + c * d; const up = Live.on && !isWater(x, z) && Live.upstream(x, z) && Live.upstream(x + s * 1.5, z + c * 1.5); if (up || isWater(x, z) && isWater(x + s * 1.5, z + c * 1.5)) { const y = up ? Live.ground(x, z) : waterY(x, z); if (P.y - y < 8 && P.y > y - 1.6 && !solidBetween(P.x, P.z, x, z)) return { x, z, y, a }; } } } return null; },
  ready(P) { const t = U.time.value; if (t < this.chk && this.can !== undefined) return this.can; this.chk = t + .35; this.can = null; if (this.river(P.x, P.z)) this.can = this.aim(P); return this.can; },
  start() {
    const P = Game.P, q = this.aim(P), R = this.river(P.x, P.z); if (!q || !R || this.on || Game.veh || Miss.busy()) return; P.yaw = q.a; Game.cam = false; const G = new T3.Group(), g = new GB(); g.rod(V3(0, 0, .25), V3(0, .3, -.6), .02, '#2b2622'); g.rod(V3(0, .3, -.6), V3(0, .95, -2.1), .011, '#3f6fae'); g.add('cyl', .05, .02, 0, .07, .06, .07, '#c9ced4', { rz: Math.PI / 2 }); G.add(g.mesh()); W.city.add(G);
    const b = new GB(); b.sph(0, 0, 0, .11, '#e8303a'); b.cyl(0, .05, 0, .02, .2, '#fff'); const bob = b.mesh(); W.city.add(bob); const lg = new T3.BufferGeometry(); lg.setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(9), 3)); const mt = new T3.LineBasicMaterial({ color: '#e8eef0' }); mt.userData.own = true; const line = new T3.Line(lg, mt); line.frustumCulled = false; W.city.add(line);
    this.on = { st: 'cast', t: 0, R, G, bob, line, x0: P.x, z0: P.z, tx: q.x, tz: q.z, ty: q.y, x: P.x, z: P.z, y: P.y + 1.6, s: this.spot(P), move: 0, wait: rnd(3.5, 9) * (this.spot(P) ? .65 : 1) * (W.day < .32 || W.day > .72 ? .75 : 1) }; Snd.play('swish'); this.tell();
  },
  tell() { const F = this.on; if (!F) return; UI.goal(F.st === 'fight' ? '<b>Hold E</b> (or the mouse) to reel. Let go when it runs. Don’t let the line hit red, don’t let it go slack.' : `<b>${RIVERS[F.R].n} River</b>${F.s ? ' · ' + esc(F.s.n) : ''}. Wait for the bobber to go under, then press <b>E</b>.`); },
  stop(q) { const F = this.on; if (!F) return; this.on = null; [F.G, F.bob, F.line].forEach(disposeTree); this.bar(0); this.chk = 0; if (!q) Game.reguide(); },
  pickFish(F) { const h = F.R === 'schuylkill' ? 's' : 'd', L = Object.keys(FISH).filter(k => FISH[k].r.includes(h)), big = F.s ? 1.5 : 1; let t = 0; const w = L.map(k => { const v = FISH[k].w * (FISH[k].f > .5 ? big : 1); t += v; return v; }); let r = Math.random() * t; for (let i = 0; i < L.length; i++) if ((r -= w[i]) <= 0) return L[i]; return L[0]; },
  hook() {
    const F = this.on; if (!F) return; if (F.st === 'wait') { this.stop(); UI.toast('Reeled in', 'Nothing yet. That’s fishing.', 1.6); return; } if (F.st !== 'bite') return; Snd.play('splash'); F.t = 0;
    if (Math.random() < .13) { const j = pick(JUNK10); s10().fish.total++; this.stop(); Game.earn(j[2], 'River cleanup'); UI.toast('You caught ' + j[0], j[1], 4); Game.store(); return; }
    const k = this.pickFish(F), D = FISH[k], u = Math.pow(Math.random(), F.s ? 1.5 : 2.1); F.k = k; F.lb = Math.round(lerp(D.lb[0], D.lb[1], u) * 10) / 10; F.f = clamp(D.f * (.75 + u * .45)); F.st = 'fight'; F.ten = 45; F.dist = 34 + F.f * 30; F.D0 = F.dist; F.run = 0; F.rt = rnd(.8, 1.6); F.slack = 0; this.tell();
  },
  bar(on) { let e = $('fish10'); if (!e) { if (!on) return null; e = document.createElement('div'); e.id = 'fish10'; e.innerHTML = '<b></b><label>Line</label><div class="ten"><i></i></div><label>Fish</label><div class="dst"><i></i></div>'; $('hud').append(e); } e.style.display = on ? 'grid' : 'none'; return e; },
  land() {
    const F = this.on, D = FISH[F.k], S = s10().fish, lb = F.lb, first = !S.n[F.k], rec = !first && lb > (S.best[F.k] || 0); S.n[F.k] = (S.n[F.k] || 0) + 1; S.total++; if (lb > (S.best[F.k] || 0)) S.best[F.k] = lb; const pay = Math.round((D.pay + D.per * lb) * (first ? 1.5 : 1)), P = Game.P; this.stop();
    const g = new GB(), s = clamp(.3 + Math.cbrt(lb) * .13, .3, 1.1); g.add('sph', 0, 0, 0, s, s * .32, s * .16, D.c); g.add('sph', s * .1, -s * .1, 0, s * .75, s * .22, s * .13, '#e4e6dc'); g.add('cone4', -s * 1.1, 0, 0, s * .32, s * .4, s * .04, D.c, { rz: -Math.PI / 2 }); g.box(0, s * .33, 0, s * .6, s * .2, .02, D.c); for (const e of [-1, 1]) g.sph(s * .72, s * .07, e * s * .11, s * .05, '#14161a'); const m = g.mesh(), a = P.yaw; W.city.add(m); this.show = { m, t: 2.6, x: P.x - Math.sin(a) * 1.9, z: P.z - Math.cos(a) * 1.9, y: P.y + 1.35, a };
    Snd.play('win'); Game.earn(pay, 'Tagged and released'); UI.toast(`${D.n}, ${lb} lb${first ? ' · new species!' : rec ? ' · personal best!' : ''}`, D.say, 5); if (first && Object.keys(S.n).length === Object.keys(FISH).length) setTimeout(() => { Game.earn(1000, 'Every fish in both rivers'); UI.toast('River regular', 'All ten species, tagged. The herons know you now.', 6); }, 5200); Game.store();
  },
  lose(t, d) { this.stop(); Snd.play('lose'); UI.toast(t, d, 2.8); },
  update(dt, P) {
    if (this.show) { const s = this.show; s.t -= dt; s.m.position.set(s.x, s.y + Math.sin(s.t * 9) * .03, s.z); s.m.rotation.set(Math.sin(s.t * 14) * .16, s.a, Math.sin(s.t * 11) * .1); if (s.t < 0) { disposeTree(s.m); this.show = null; } }
    const F = this.on; if (!F) return; if (Combat.on || Game.veh || Game.cam || Miss.on || Math.hypot(P.x - F.x0, P.z - F.z0) > 3) { this.stop(); return; }
    F.t += dt; const T = U.time.value, k = Inp.k, walk = k.has('w') || k.has('a') || k.has('s') || k.has('d') || Math.hypot(Inp.stick.x, Inp.stick.y) > .4; F.move = walk && F.st !== 'fight' ? F.move + dt : 0; if (F.move > .45) { this.stop(); return; } P.x = F.x0; P.z = F.z0;
    let bend = 0;
    if (F.st === 'cast') { const u = Math.min(1, F.t / .8); F.x = lerp(F.x0, F.tx, u); F.z = lerp(F.z0, F.tz, u); F.y = lerp(P.y + 1.6, F.ty, u) + Math.sin(u * Math.PI) * 2.4; if (u >= 1) { F.st = 'wait'; F.t = 0; Snd.play('splash'); } }
    else if (F.st === 'wait') { F.y = F.ty + .04 + Math.sin(T * 2.2) * .03; if (F.t > F.wait) { F.st = 'bite'; F.t = 0; Snd.play('splash'); Snd.tone(900, .12, { v: .14 }); UI.toast('Bite!', 'Press E!', .9); } else if (F.wait - F.t < 1.1 && Math.sin(T * 14) > .8) F.y -= .06; }
    else if (F.st === 'bite') { F.y = F.ty - .16 + Math.sin(T * 26) * .06; bend = .15; if (Inp.hit) { this.hook(); if (!this.on) return; } else if (F.t > 1.15) { F.st = 'wait'; F.t = 0; F.wait = rnd(3, 8); UI.toast('It got the bait', 'Faster next time.', 1.4); } }
    else {
      const hold = k.has('e') || Inp.down, sp = Game.perk && Game.save.easy ? .75 : 1; if ((F.rt -= dt) < 0) { F.run = F.run ? 0 : 1; F.rt = F.run ? rnd(.7, 1.3) + F.f * .7 : rnd(1.1, 2.3) - F.f * .4; if (F.run) { Snd.play('splash'); FX8.emit(8, V3(F.x, F.ty + .1, F.z), { c: '#dff2f6', sp: 3, life: .6, s: .08, g: 9 }); } }
      F.ten += (hold ? 24 + F.f * 16 + (F.run ? 34 + F.f * 40 : 0) : F.run ? 6 : -40) * dt * sp; F.dist += (hold ? F.run ? -2 : -(13 - F.f * 4) : F.run ? 5 + F.f * 5 : 1.2) * dt; F.ten = clamp(F.ten, 0, 100); F.slack = F.ten <= 2 ? F.slack + dt : 0; if (hold && (F.ck = (F.ck || 0) - dt) < 0) { F.ck = .09; Snd.tone(1500 + F.ten * 5, .015, { v: .035, type: 'square' }); }
      const u = clamp(F.dist / F.D0, 0, 1.2), sway = Math.sin(T * 1.3) * 2.2 * u, ca = Math.cos(P.yaw), sa = Math.sin(P.yaw); F.x = lerp(F.x0, F.tx, .25 + u * .75) + ca * sway; F.z = lerp(F.z0, F.tz, .25 + u * .75) - sa * sway; F.y = F.ty - .05 + Math.sin(T * 17) * .05; bend = F.ten / 100;
      const e = this.bar(1); e.children[0].textContent = F.run ? 'It’s running! Ease off!' : hold ? 'Reeling…' : 'Hold E to reel'; e.children[2].firstElementChild.style.cssText = `width:${F.ten}%;background:${F.ten > 80 ? '#ff4a33' : F.ten < 12 ? '#5cb8ff' : '#3aff8a'}`; e.children[4].firstElementChild.style.width = clamp(1 - F.dist / F.D0) * 100 + '%';
      if (F.ten >= 100) { this.lose('The line snapped', 'Let go when it runs.'); return; } if (F.slack > 1.4 || F.dist > F.D0 * 1.35) { this.lose('It threw the hook', 'Keep a little tension on it.'); return; } if (F.dist <= 0) { this.land(); return; }
    }
    const a = P.yaw, c = Math.cos(a), s = Math.sin(a); F.G.position.set(P.x + c * .34 - s * .42, P.y + 1.12, P.z - s * .34 - c * .42); F.G.rotation.set((F.st === 'cast' ? Math.sin(Math.min(1, F.t / .5) * Math.PI) * .9 : 0) - bend * .28, a, 0, 'YXZ'); F.G.updateMatrixWorld(true); F.bob.position.set(F.x, F.y, F.z);
    const tip = V3(0, .95, -2.1).applyMatrix4(F.G.matrixWorld), q = F.line.geometry.attributes.position; q.setXYZ(0, tip.x, tip.y, tip.z); q.setXYZ(1, (tip.x + F.x) / 2, (tip.y + F.y) / 2 - (1 - bend) * .5, (tip.z + F.z) / 2); q.setXYZ(2, F.x, F.y + .1, F.z); q.needsUpdate = true;
  },
  log(back) { const S = s10().fish; UI.card(`<h2>Fishing log</h2><p class="lead">${S.total} pulled out of the water · ${Object.keys(S.n).length} of ${Object.keys(FISH).length} species</p><div class="list">${Object.keys(FISH).map(k => { const D = FISH[k], n = S.n[k]; return `<div class="tip10"><span><b>${n ? esc(D.n) : '???'}</b><br><small>${D.r === 'sd' ? 'Both rivers' : D.r === 's' ? 'Schuylkill' : 'Delaware'}${n ? ` · caught ${n}` : ''}</small></span><em>${n ? S.best[k] + ' lb' : ''}</em></div>`; }).join('')}</div><div class="row"><button id="mx">${back ? 'Back' : 'Close'}</button></div>`); $('mx').onclick = () => back ? back() : UI.card(null); }
};
PLACEHOOK.push(() => Fishing.init());
INTER.push((add, a, m, P) => {
  if (m !== 'street' || Under() || Home.in || Combat.on || Game.veh) return; const F = Fishing.on;
  if (F) { a.length = 0; a.push(F.st === 'fight' ? [-90, 'Hold E to reel', () => {}] : [-90, F.st === 'bite' ? 'HOOK IT!' : 'Reel in', () => Fishing.hook()]); return; }
  if (!Miss.on && !Heat.n && Fishing.ready(P)) { const s = Fishing.spot(P), R = RIVERS[Fishing.river(P.x, P.z)]; /* ready() remembers for a moment, also across a jump to somewhere dry */ if (s || R) a.push([3.2, s ? `Fish at ${s.n}` : `Fish the ${R.n}`, () => Fishing.start()]); }
});
{
  const st = Game.street; Game.street = function (dt) { st.call(this, dt); if (Fishing.on && (this.mode !== 'street' || Under())) Fishing.stop(1); else if (this.mode === 'street') Fishing.update(dt, this.P); };
  const sp = Game.setSpace; Game.setSpace = function (...a) { Fishing.stop(1); return sp.apply(this, a); };
  const f = Game.fight; Game.fight = function (dt) { if (Fishing.on) { this.cd = Math.max(this.cd, .3); if (this.hand) this.hand.visible = false; return; } return f.call(this, dt); };
}
