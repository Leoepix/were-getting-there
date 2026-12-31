/* express.js (after aboard.js): trains that pass stations, taken from SEPTA's own weekday timetable (express-data.js).
   A train with `T.xp` is an express: `xp.pass` holds the stations it runs through. Which kind comes next at a platform is drawn from the real trains within
   WINDOW minutes of the game's clock, so expresses turn up in the rush hours, in the direction and about as often as they really do.
   A line's `s` grows outward from Center City on every Regional Rail line, so direction 1 is outbound. */
'use strict';
const Express = {
  WINDOW: 40, LEAST: 2, // a train that passes a single station is not called an express
  L: {}, force: 0,
  key: n => n.toLowerCase().replace(/ (septa|amtrak)$/, '').replace(/^saint /, 'st ').replace(/ (street|st)\b/g, ' st').replace(/ (avenue|av)\b/g, ' av').replace(/ (lane|ln)\b/g, ' ln').replace(/ (station|transit center|transportation center)$/, '').replace(/[^a-z0-9]/g, ''),
  now: () => W.day * 1440 % 1440,
  clock: m => { m = Math.round(m) % 1440; return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`; },
  /* both directions of a line: t the minutes of all trains, x its expresses as {m, pass: [stations here]} */
  of(l) {
    if (this.L[l.id]) return this.L[l.id]; const D = EXPRESS.lines[l.id], o = {}; if (!D) return this.L[l.id] = o;
    for (const [k, d] of [['out', 1], ['in', -1]]) {
      const q = D[k]; if (!q) continue;
      const lists = q.s.map(a => { const n = a.map(this.key); return l.st.filter(s => l.st[s.i - 1] && l.st[s.i + 1] && n.includes(this.key(s.raw))); });
      const x = q.x.map(([m, i]) => ({ m, pass: lists[i] })).filter(e => e.pass.length >= this.LEAST); if (x.length) o[d] = { t: q.t, x };
    }
    return this.L[l.id] = o;
  },
  has(l) { return l.id === 'B' || l.id === 'B2' || !!(EXPRESS.lines[l.id] && Object.keys(this.of(l)).length); },
  /* the kind of train that comes next: an express of the timetable, or null for a local */
  pick(l, d, m = this.now(), r = Math.random()) {
    const q = this.of(l)[d]; if (!q) return null; if (this.force) return q.x[Math.floor(r * q.x.length)];
    const near = a => { const e = Math.abs(a - m); return Math.min(e, 1440 - e) <= this.WINDOW; }, x = q.x.filter(e => near(e.m)), n = q.t.filter(near).length;
    return x[Math.floor(r * n)] || null;
  },
  /* the Broad Street Express has hours; outside them its platforms are empty and trips go by the local */
  rests(l, m = this.now()) { return l.id === 'B2' && Schedule.on() && !EXPRESS.b2.some(([a, b]) => m >= a && m < b); },
  opens(m = this.now()) { return (EXPRESS.b2.find(q => q[0] > m) || EXPRESS.b2[0])[0]; },
  passes: (T, st) => !!(T && T.xp && T.xp.pass.includes(st)),
  names: a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '',
  end: (l, d) => l.ends[d > 0 ? 1 : 0],
  led(T) { ledText(T.car.parts, `EXPRESS TO ${this.end(T.line, T.dir).toUpperCase()} · DOES NOT STOP AT ${this.names(T.xp.pass.map(s => s.name)).toUpperCase()}`); },

  /* ---------- at a platform ---------- */
  /* s.xp is what the next train of a service is; decided while it is still on its way, so the board can say so */
  roll(s, l, st) {
    const was = s.xp; s.xp = s.skipped ? null : this.pick(l, s.d); s.skipped = !!s.xp && s.xp.pass.includes(st); // never two in a row that leave you standing
    s.rolled = 1; s.had = 0; return !!(was || s.xp);
  },
  before(G) {
    const l = G.line, st = G.st; let news = false;
    for (const s of G.svc) {
      if (s.T) { if (!s.had) { s.had = 1; s.xp = s.T.xp || null; } continue; } // the train you just stepped off
      if (!s.rolled || s.had) news = this.roll(s, l, st) || news; if (this.rests(l)) s.t = Math.max(s.t, 3);
    }
    if (news) G.reguide();
  },
  after(G, dt) {
    const l = G.line, st = G.st;
    for (const s of G.svc) {
      const T = s.T; if (!T) continue;
      if (s.ph === 'in' && !s.had) { s.had = 1; T.xp = s.xp; if (T.xp) this.led(T); if (this.passes(T, st)) { s.ph = 'thru'; Snd.say('Express train. Please stand back from the platform edge.'); if (!UI.open) UI.toast('Express, not stopping', `The next ${s.d > 0 ? 'outbound' : 'inbound'} train runs through ${st.name}. A local follows it.`, 4); } }
      if (s.ph === 'thru') {
        T.v = Math.min(l.vmax * .9, T.v + 2.6 * dt); T.s += s.d * T.v * dt; placeTrain(T); T.cl = (T.cl || 0) + T.v * dt; if (T.cl > 11) { T.cl = 0; if (Math.abs(T.s - st.s) < 90) Snd.clack(.6); }
        if ((T.s - st.s) * s.d > 190 || railLeadS(l, s.d, T.s) !== T.s) { G.kill(T); s.T = null; s.ph = 'wait'; s.t = rnd(5, 9) * (G.save.items.key ? .5 : 1); }
      }
    }
    if (G.bt === .5 && G.S && (this.rests(l) || G.svc.some(s => s.xp))) this.board(G);
  },
  board(G) {
    const l = G.line, rest = this.rests(l), g = G.guide; boardText(G.S, [1, -1].map(d => {
      const s = G.svc.find(q => q.d === d), x = s && s.xp, n = (x ? 'Exp ' : '') + this.end(l, d), c = s && g && g.dir === d && !(x && g.off && x.pass.includes(g.off)) ? '#5cffb0' : '#ffb347';
      return [n, !s ? 'end of line' : s.ph === 'dock' || s.ph === 'close' ? 'BOARDING' : s.ph === 'in' ? 'arriving' : s.ph === 'thru' ? 'no stop' : s.ph === 'out' ? 'departing' : rest ? this.clock(this.opens()) : s.skipped ? 'no stop' : Math.max(1, Math.ceil(s.t)) + ' sec', c];
    }));
  },

  /* ---------- the way there ---------- */
  guide(G) {
    const g = G.guide, T = G.T; if (!g || !g.off || !g.dir) return;
    if (G.mode === 'train' && T && this.passes(T, g.off)) {
      const at = T.next || T.at; let b = g.off; while (b !== at && this.passes(T, b)) b = T.line.st[b.i - T.dir]; if (!b) return;
      const n = g.off.name; g.off = b; UI.goal(`This express passes <b>${esc(n)}</b>. ${b === T.at && !T.next ? 'Step off here' : `Get off at <b>${esc(b.name)}</b>`} and take a local.`); UI._s = '';
    } else if (G.mode === 'platform') {
      const s = G.svc.find(q => q.d === g.dir), x = s && s.xp; if (!x) return;
      if (s.skipped) UI.goal(`The next train is an express and runs through. Wait for the local toward <b>${esc(this.end(G.line, g.dir))}</b>, off at ${esc(g.off.name)}.`);
      else if (x.pass.includes(g.off)) UI.goal(`The next train is an express and passes <b>${esc(g.off.name)}</b>. Wait for a local.`);
    }
  },

  /* ---------- the timetable on the pillar ---------- */
  rows(l) {
    const out = []; for (const d of [-1, 1]) { const q = this.of(l)[d]; if (q) for (const e of q.x) out.push({ d, m: e.m, pass: e.pass, legs: this.legs(l, d, e.pass) }); } return out.sort((a, b) => a.m - b.m);
  },
  /* the nonstop stretches of an express: [from, to] */
  legs(l, d, pass) { const a = [], S = d > 0 ? l.st : l.st.slice().reverse(); let from = null; for (const s of S) { if (pass.includes(s)) continue; if (from && Math.abs(s.i - from.i) > 1) a.push([from, s]); from = s; } return a; },
  card(l) {
    const c = m => this.clock(m); let h;
    if (l.id === 'B' || l.id === 'B2') h = `<h2>Broad Street Express</h2><p class="lead">Weekdays ${EXPRESS.b2.map(([a, b]) => `${c(a)} to ${c(b)}`).join(' and ')}.</p><p>Stops at ${esc(this.names(LN.B2.st.map(s => s.name)))}. At any other time take the local, which stops everywhere.</p><p class="dim">The regular express turns back at Walnut-Locust. Only trains for stadium events go on to NRG Station.</p>`;
    else h = `<h2>${esc(l.name)}: express trains</h2><p class="dim">Weekdays. Times are at Suburban Station. All other trains are locals.</p><div class="list">${this.rows(l).map(r => `<div style="padding:6px 0"><b>${c(r.m)}</b> ${r.d > 0 ? 'to ' + esc(this.end(l, 1)) : 'to Center City'}<br><span class="dim">Nonstop ${r.legs.map(([a, b]) => `${esc(a.name)} to ${esc(b.name)}`).join('; ')}</span></div>`).join('')}</div>`;
    UI.card(`${h}<p class="dim">From SEPTA’s winter 2026–27 timetable. It is ${c(this.now())} now.</p><div class="row"><button class="big" id="xt">Got it</button></div>`); $('xt').onclick = () => { UI.card(null); Inp.lock(); };
  },
  poster(l) {
    return canvasTex(256, 352, (g, w, h) => {
      g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.fillStyle = l.color; g.fillRect(0, 0, w, 74); g.fillStyle = l.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'EXPRESS TRAINS', w - 24, 40, 800); g.fillText('EXPRESS TRAINS', w / 2, 38); g.fillStyle = '#14161a';
      const a = l.id === 'B' || l.id === 'B2' ? EXPRESS.b2.map(([a, b]) => `${this.clock(a)} – ${this.clock(b)}`) : this.rows(l).map(r => `${this.clock(r.m)}  ${r.d > 0 ? 'out' : 'in'}`); fitText(g, a[0] || '', w - 40, 27); a.slice(0, 8).forEach((t, i) => g.fillText(t, w / 2, 104 + i * 31));
    });
  }
};
Line.prototype.rests = function () { return Express.rests(this); };
{
  const G = Game;
  G.passes = (T, st) => Express.passes(T, st);
  const service = G.service; G.service = function (dt) { Express.before(this); service.call(this, dt); Express.after(this, dt); };
  const depart = G.depart; G.depart = function () { const T = this.T, at = T.at; depart.call(this); if (!T.xp || !T.next) return; const a = T.line.st.filter(s => (s.i - at.i) * T.dir > 0 && (T.next.i - s.i) * T.dir > 0); if (a.length) UI.toast('Nonstop to ' + T.next.name, 'Passing ' + Express.names(a.map(s => s.name)) + '.', 4.5); };
  const board = G.board; G.board = function (T) { board.call(this, T); if (T.xp) UI.toast('Express to ' + Express.end(T.line, T.dir), 'Does not stop at ' + Express.names(T.xp.pass.map(s => s.name)) + '.', 5.5); };
  const turn = G.turn; G.turn = function () { turn.call(this); const T = this.T; T.xp = Express.pick(T.line, T.dir); if (T.xp) { Express.led(T); this.reguide(); UI._s = ''; UI.strip(); } };
  const reguide = G.reguide; G.reguide = function () { reguide.call(this); Express.guide(this); };
  const toPlatform = G.toPlatform; G.toPlatform = function (...a) { toPlatform.apply(this, a); if (Express.rests(this.line)) UI.toast('No express at this hour', `The next one is at ${Express.clock(Express.opens())}. The Broad Street Line local runs now.`, 5); };
  INTER.push((add, a, m) => {
    if (m !== 'platform' || !G.line || !Express.has(G.line)) return; add(0, 0, 1.5, 'Read the express timetable', () => Express.card(G.line)); if (!G.svc.some(s => s.ph === 'dock' && s.xp)) return;
    for (const q of a) if (q[1].startsWith('Board the ') && G.svc.some(s => s.ph === 'dock' && s.xp && Math.sign(G.P.x) === s.d)) q[1] = q[1].replace('Board the ', 'Board the express ');
  });
  const build = buildStation; buildStation = function (st) {
    const S = build(st); if (st.line.kind === 'rail' || st.line.id === 'B' || st.line.id === 'B2') if (S && S.grp && Express.has(st.line)) { const t = Express.poster(st.line); for (const x of [-1, 1]) { const p = panel(t, .64, .88, .4); p.position.set(x * .19, S.ph + 1.45, 0); p.rotation.y = x * Math.PI / 2; S.grp.add(p); } } return S;
  };
  /* dev mode: get on one, whatever the time */
  const missions = DevUI.missions; DevUI.missions = function () {
    const A = missions.call(this); for (const id in EXPRESS.lines) for (const d of [1, -1]) { const l = LN[id], q = l && Express.of(l)[d]; if (!q) continue; const from = d > 0 ? l.st[0] : l.st[l.st.length - 1];
      A.push({ k: 'Express trains', n: `${l.name}, ${d > 0 ? 'outbound' : 'inbound'}`, s: `${q.x.length} a day`, d: false, start: () => Express.ride(this, l, d, from), fin: () => { }, reset: () => { } }); }
    return A;
  };
  Express.ride = (ui, l, d, st) => {
    if (ui.busy()) return; ui.stop(); Dev.setFly(0); Dev.leave(); G.toPlatform(st); G.svc.forEach(s => s.T && G.kill(s.T)); G.svc = []; const T = makeTrain(l, d, true); T.s = railLeadS(l, d, st.s); T.v = 0; T.side = -1; T.xp = Express.of(l)[d].x.reduce((a, b) => b.pass.length > a.pass.length ? b : a); fillRiders(T, 6); setDoors(T, 1); Express.led(T); placeTrain(T); G.board(T); T.dw = 2; UI.closePass && UI.closePass();
  };
}
