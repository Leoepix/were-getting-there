/* cab.js — the operator's seat: driving any train, trolley or bus you are riding, and SEPTA buses you can take out on the road */
'use strict';
/* what the display multiplies speeds and distances by */
const MPH9 = CityScale.metric ? CityScale.mph : 2.9, M9 = 1 / CityScale.units;
const Cab = {
  on: 0, best: 0,
  /* where the operator sits, in the car's own space (+x is right, −z is forward) */
  seat(l) { const D = dim(l), road = l.street && l.kind !== 'tram'; return [road ? -.85 : .86, -D.L / 2 + (D.art === 'L' ? 1.62 : 1.24)]; },
  take() {
    if (this.on || !Game.T || Combat.on || Final.on) return; this.on = 1; const P = Game.P; this.was = [P.x, P.z]; P.yaw = 0; P.pitch = -.04; Game.cam = false; Snd.play('sel'); UI.show('cab', true); UI._cab = '';
    UI.toast('You have the controls', Inp.touch ? 'Push the stick up for power, down to brake. Stop with the front at the mark.' : 'W for power, S to brake. Stop at the platform mark to open the doors. E to hand the controls back.', 6);
  },
  leave(msg) { if (!this.on) return; this.on = 0; UI.show('cab', false); const P = Game.P, T = Game.T; if (T && Game.mode === 'train') { P.x = 0; P.z = -dim(T.line).L / 2 + 2.7; P.y = 0; P.vy = 0; if (T.state === 'run' && T.next && ((T.next.curb ? Hail.dock(T.next,T.dir) : T.next.s) - T.s) * T.dir < 0) this.skip(T); } if (msg) UI.toast('The operator takes over', msg, 2.6); },
  /* the player is sitting down: look around, nothing else */
  sit(dt) {
    const P = Game.P, T = Game.T, l = T.line, [x, z] = this.seat(l), t = U.time.value, k = T.v / 22, sens = Game.save.sens; P.yaw = clamp(P.yaw - Inp.dx * .0021 * sens, -2.4, 2.4); P.pitch = clamp(P.pitch - Inp.dy * .0019 * sens, -.8, .7); if (T.v > 4 && !Inp.dx) P.yaw = damp(P.yaw, 0, .5, dt); P.x = x; P.z = z; P.y = 0; P.kx = P.kz = 0; Game.sh = Math.max(0, Game.sh - dt * 1.6); const j = Game.sh * Game.sh * .3;
    W.cam.position.set(x + Math.sin(t * 2.3) * .005 * k, 1.5 + Math.sin(t * 9.1) * .004 * k, z); W.cam.rotation.set(P.pitch + rnd(-j, j) * .2, P.yaw + rnd(-j, j) * .2, 0, 'YXZ'); W.cam.fov = damp(W.cam.fov, 72 + clamp(T.v / 24) * 6, 8, dt); W.cam.updateProjectionMatrix();
  },
  pedal() { const I = Inp.k; return clamp((I.has('w') || I.has('arrowup') ? 1 : 0) - (I.has('s') || I.has('arrowdown') || I.has(' ') ? 1 : 0) - (Math.abs(Inp.stick.y) > .15 ? Inp.stick.y : 0), -1, 1); },
  /* one tick of driving; d is how far the stopping mark still is */
  run(T, d, h) {
    const l = T.line, p = this.pedal(), mx = (l.vat ? l.vat(T.s) : l.vmax) * 1.12, ac = (l.acc || 3.1) / 3.1, bk = (l.brk || 3) / 3, more = l.st[T.next.i + T.dir]; if (p > 0) T.v += 3.4 * ac * p * Math.max(0, 1 - T.v / mx) * 1.5 * h; else if (p < 0) T.v += 5.4 * bk * p * h; else T.v -= (.12 + T.v * .012) * h; T.v = clamp(T.v, 0, Math.max(mx, T.v - 9 * h)); this.p = p;
    if (!more) { const cap = Math.sqrt(Math.max(0, 2 * 6 * bk * (d + 2.5))); if (T.v > cap) T.v = cap; } // buffers at the end of the line
    if (p > 0 && T.v < 1 && !this.hs) { this.hs = 1; Snd.play('horn'); } if (T.v > 6) this.hs = 0;
  },
  skip(T) { let n = T.line.st[T.next.i + T.dir]; while (n && n.closed) n = T.line.st[n.i + T.dir]; if (!n) return false; T.next = n; T.ann = 0; ledText(T.car.parts, 'NEXT STOP: ' + n.name.toUpperCase()); UI.strip(); return true; },
  /* true once the train is standing at the platform */
  arrived(T, st, d) {
    if (d < -7 && this.skip(T)) { UI.toast('You ran through ' + st.name, pick(['“YO! That was my STOP!”', 'Forty people just got out their phones to complain.', '“Back door! BACK DOOR!”']), 3); Snd.play('bad'); this.str = 0; return false; }
    if (T.v > .12 || Math.abs(d) > 5.5) return false; if (this.pedal() > 0) return false; const e = Math.abs(d); this.str = e < 1.2 ? (this.str || 0) + 1 : 0; const pay = e < 1.2 ? 4 + Math.min(4, this.str) : e < 3 ? 3 : 1, S = Game.save.stats; S.stops = (S.stops || 0) + 1; T.v = 0;
    Game.earn(pay, e < 1.2 ? (this.str > 1 ? `Perfect stop ×${this.str}` : 'Perfect stop, right on the mark') : e < 3 ? 'Good stop' : 'Close enough. Doors open'); return true;
  },
  hud() {
    const T = Game.T, V = Game.veh; let t = ''; if (this.on && T) { const mph = Math.round(T.v * MPH9), n = T.next; if (T.state === 'run' && n) { const d = ((n.curb ? Hail.dock(n,T.dir) : n.s) - T.s) * T.dir, safe = Math.sqrt(Math.max(0, 2 * 3.1 * (T.line.brk || 3) / 3 * d)), w = d < 0 ? 'Past the mark: stop now' : T.v > safe * 1.12 ? 'Too fast: brake!' : T.v > safe * .86 ? 'Brake' : this.p > 0 ? 'Power' : T.v < .5 && d > 5.5 ? 'W to pull out' : 'Coasting'; t = `<b>${mph}</b><i>mph</i><span><em>${esc(n.name)}</em>${d < 0 ? '−' : ''}${Math.abs(d * M9) < 100 ? Math.abs(d * M9).toFixed(0) : Math.round(Math.abs(d * M9) / 10) * 10} m</span><u class="${w[0] === 'T' || w[0] === 'P' && d < 0 ? 'bad' : w === 'Brake' ? 'mid' : ''}">${w}</u>`; } else t = `<b>0</b><i>mph</i><span><em>${esc((T.at || {}).name || '')}</em>${T.state === 'closing' ? 'doors closing' : 'doors open'}</span><u>Hold on</u>`; }
    else if (V && V.type === 'bus') { const r = V.run, n = r && r.st, d = n ? Math.hypot(r.x - Game.P.x, r.z - Game.P.z) * M9 : 0; t = `<b>${Math.round(Math.abs(V.v) * MPH9)}</b><i>mph</i><span><em>${n ? esc(n.name) : 'Off route'}</em>${n ? Math.round(d / 10) * 10 + ' m' : ''}</span><u class="${V.dw > 0 ? 'mid' : ''}">${V.dw > 0 ? 'Loading' : V.T.riders.length + ' aboard'}</u>`; }
    if (t !== UI._cab) { UI._cab = t; const e = $('cab'); e.innerHTML = t; e.style.display = t ? 'flex' : 'none'; } if (UI._cabOn !== !!t) { UI._cabOn = !!t; document.body.classList.toggle('cab', !!t); }
  }
};

/* ---------------- a bus you can take off the lot ---------------- */
const Bus = {
  make(line) { const T = { line, dir: 1, grp: new T3.Group(), cars: [], riders: [], v: 0, s: 0, doors: 0, side: 1 }, c = buildLead(line); T.grp.add(c.root); T.car = c; T.cars.push(c); c.root.position.y = dim(line).fl; ledText(c.parts, 'NOT IN SERVICE'); setDoors(T, 0); return T; },
  start(v) { const T = v.T; if (T.car.parts.dest) T.car.parts.dest(T.line.ends[1]); v.dw = 0; v.seen = new Map(); v.dir = 0; this.next(v); if(v.run){T.dir=v.dir;Flow.exchange(T,v.run.st,true);} },
  /* the closest stop on this route that the front of the bus is already pointing toward, then on down the line */
  next(v, st) {
    const l = v.T.line, P = Game.P, fx = -Math.sin(v.h), fz = -Math.cos(v.h); let n = null;
    if (st && v.dir) { n = l.st[st.i + v.dir]; if (!n) { v.dir *= -1; n = l.st[st.i + v.dir]; } }
    else { let b = 1e9; for (const s of l.st) { const dx = s.x - P.x, dz = s.z - P.z, d = Math.hypot(dx, dz), a = (dx * fx + dz * fz) / (d || 1), c = d * (1.5 - a * .5); if (c < b) { b = c; n = s; } } if (n) { const t = l.tan(n.s); v.dir = t.x * fx + t.z * fz >= 0 ? 1 : -1; if (!l.st[n.i + v.dir]) v.dir *= -1; } }
    if (!n) return; const p = n.sp[v.dir > 0 ? 0 : 1] || n.sp[0]; v.run = { st: n, x: p.x, z: p.z }; Marks.clear('bus'); Marks.add(p.x, p.z, { tag: 'bus', color: l.color || '#5cc8ff', r: 0 }); Game.save.wp = { x: p.x, z: p.z, n: 'Next stop: ' + n.name, job: 1, bus: 1 }; ledText(v.T.car.parts, `${l.id}  NEXT STOP: ${n.name.toUpperCase()}`); Game.reguide();
  },
  update(v, dt) {
    const T = v.T, G = Game, P = G.P; ledTick(T.car.parts, dt); T.riders.forEach((r, i) => { r.m.position.y = Math.sin(U.time.value * 5 + i * 2) * .006 * Math.min(1, Math.abs(v.v) / 8); }); if (!v.run) return;
    this.fares(dt);
    if (v.dw > 0) { v.v = 0; v.dw -= dt; setDoors(T, damp(T.doors, v.dw > .7 ? 1 : 0, 6, dt)); if (v.dw <= .0) { setDoors(T, 0); const st = v.run.st, S = G.save.stats; S.stops = (S.stops || 0) + 1; this.next(v, st); if (S.stops % 5 === 0) UI.toast(pick(['“Thank you, driver!”', '“Back door!”', '“This is the first one that came on time all year.”']), `${S.stops} stops served.`, 2.4); } return; }
    StreetLights.driver(v,P);
    const dx=v.run.x-P.x,dz=v.run.z-P.z;
    const nose=-dx*Math.sin(v.h)-dz*Math.cos(v.h)-v.L;
    if (Math.abs(v.v)<.7 && Math.abs(nose)<4 && Math.abs(dx*Math.cos(v.h)-dz*Math.sin(v.h))<10) {
      T.dir=v.dir;
      Flow.exchange(T,v.run.st);
      const {on,off}=T.turnover||{on:0,off:0};
      const {paid,cents}=driverFare(T.line,on,v.red);
      const S=G.save,total=cents+driverPay(v.red);
      S.cash=(Math.round(S.cash*100)+total)/100;
      S.stats.fareCents=(S.stats.fareCents||0)+cents;
      S.stats.boardings=(S.stats.boardings||0)+on;
      UI.hud(); UI.toast('+$'+(total/100).toFixed(2),on+' on · '+off+' off · '+paid+' paid'+(v.red?' · red light −25%':''),3);
      this.till(paid,total);
      v.red=false; v.dw=clamp(3.2+.5*Math.max(on,off),4.2,9);
      Snd.play('open'); Snd.play('chime');
    }
  },
  /* one small note for each rider who pays, as they step in */
  pay: [], till(paid, cents) { const gap = Math.min(.55, 5.5 / Math.max(1, paid)); for (let i = 0; i < paid; i++) this.pay.push({ t: 1.3 + i * gap, c: Math.round(cents * (i + 1) / paid) - Math.round(cents * i / paid) }); },
  fares(dt) { if (!this.pay.length) return; for (const q of this.pay) if ((q.t -= dt) <= 0) UI.fare(q.c); this.pay = this.pay.filter(q => q.t > 0); },
  stop(v) { this.pay = []; Marks.clear('bus'); if (Game.save.wp && Game.save.wp.bus) Game.save.wp = null; UI.show('cab', false); UI._cab = ''; }
};
/* where buses wait to be driven: the real terminals and loops */
const LAYOVER = [['69th Street', 39.9617, -75.2585], ['Frankford', 40.0232, -75.0780], ['Olney', 40.0390, -75.1445], ['Wissahickon', 40.0148, -75.2070], ['South Philadelphia', 39.9090, -75.1725], ['Bryn Mawr', 40.0208, -75.3168], ['Norristown', 40.1128, -75.3440], ['Market Street', 39.9528, -75.1660], ['Chestnut Hill', 40.0762, -75.2080], ['University City', 39.9540, -75.1960], ['Girard', 39.9705, -75.1430]];
