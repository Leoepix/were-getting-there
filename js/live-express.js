/* live-express.js (after live-rail.js): the express trains of the 1:1 city, for a rider. Which trains pass which stops is in the timetable itself (RailPlan.express, js/express-city.js);
   this tells the game's own Express (js/express.js) about the one you are on, warns people on a platform it runs through, and makes the timetable readable at the stations. */
'use strict';
if (Live.want) {
  const R = LiveRail, G = Game, P = Game.P, wrap = (o, k, f) => { const old = o[k]; o[k] = function (...a) { return f.call(this, old, ...a); }; };
  Express.rests = () => false; // the city's Broad Street Express runs all day
  /* the game's stops that an express of the city passes on one run, on one of its lines */
  const seen = new Map(), pass = (x, r, l) => { const key = x.id + r + l.id + x.shift; if (!seen.has(key)) seen.set(key, { pass: l.now ? x.stops.filter(s => s.pass && s.run === r && l.now.has(s.k)).map(s => l.now.get(s.k)) : [] }); return seen.get(key); };
  Object.assign(R, {
    xp() { const r = !Metro.ride && Trains.ride, x = r && r.o && r.o.x, T = G.T; if (!x || !T || !T.old) return null; const q = pass(x, r.o.r, T.old); return q.pass.length ? q : null; },
    /* the expresses of the city on one of the game's lines and way: [service, train] */
    expresses(l, d) { const a = []; for (const id of this.SERVICE[l.id] || []) { const q = Trains.plans.find(p => p.id === id); if (q?.express) for (const [k, x] of q.express) for (const r of [0, 1]) { const p = pass(x, r, l).pass, v = p.length > 1 && x.stops.find(s => s.run === r && s.pass && l.now.get(s.k) === p[0]); if (v && this.way(l, { q, s: v }) === d) a.push({ q, k, x, r }); } } return a; }
  });
  const far = (q, r) => q.sv.to[r].replace(/ Septa$| Amtrak$/, '').replace(/ Transportation Center| Transit Center/, ''), tell = T => { const stop = T.up || T.next || T.at, a = T.xp.pass.filter(s => !stop || (s.i - stop.i) * T.dir > 0 || T.at && (s.i - T.at.i) * T.dir > 0); if (a.length) UI.toast('Express to ' + far(Trains.ride.q, Trains.ride.o.r), 'Does not stop at ' + Express.names(a.map(s => s.name)) + '.', 5.5); };
  wrap(R, 'state', function (old, T) { const w = old.call(this, T), was = T.xp; T.xp = this.xp(); if (was !== T.xp && T.xp) { G.reguide(); T.told = 0; } if (T.xp && !T.told && !UI.fading && !UI.open && this.on) { T.told = 1; tell(T); } return w; });
  /* on a platform: what is coming does not stop */
  let at = 0, warned = ''; wrap(R, 'find', function (old, now) {
    old.call(this, now); if ((at -= 1) > 0) return; at = 15; if (!this.here || Metro.on) return; const id = this.here.now?.s?.id; if (id === undefined) return;
    for (const p of Trains.now) { const x = p.o.x; if (!x || p.o.stop) continue; const s = x.stops.find(s => s.pass && s.run === p.o.r && s.id === id), far = s && s.s - p.o.s; if (!s || far < 0 || far > 420) continue; const key = p.q.id + p.k + s.k; if (warned === key) return; warned = key; Snd.say('Express train. Please stand back from the platform edge.'); if (!UI.open) UI.toast('Express, not stopping', `The train to ${p.to.replace(/ Septa$| Amtrak$/, '')} runs through ${this.here.name}.`, 4); return; }
  });
  INTER.push((add, a, m) => {
    if (m !== 'street' || !Live.on || G.veh || Combat.on || R.on) return;
    if (R.here && !Metro.on) { const l = R.all.map(s => s.line).find(l => Express.has(l)); if (l) a.push([1.3, 'Read the express timetable', () => Express.card(l), .55]); }
    if (Array.isArray(a)) for (const q of a) if (/^Board the train to/.test(q[1])) { const b = R.door(); if (b && Trains.now.some(p => p.q.id === b.id && p.k === b.k && p.o.x)) q[1] = q[1].replace('the train', 'the express'); }
  });
  wrap(Express, 'card', function (old, l) { old.call(this, l); const lead = document.querySelector('#card h2'); if (lead) lead.insertAdjacentHTML('afterend', `<p class="lead">${l.id === 'B2' || l.id === 'B' ? 'The express runs all day here.' : this.runs(l)}</p>`); });
  Express.runs = l => { const t = [1, -1].map(d => [d, R.expresses(l, d)[0]]).filter(q => q[1]); return t.length ? 'Here they run all day, about one train in four. ' + t.map(([d, e]) => `To ${esc(d > 0 ? far(e.q, e.r) : 'Center City')}: passes ${esc(Express.names(pass(e.x, e.r, l).pass.map(s => s.name)))}.`).join(' ') : 'Here this line runs locals only: there is no room between its trains.'; };
  /* dev mode: the express on the map that is nearest to the stops it passes */
  Express.ride = async (ui, l, d) => {
    if (ui.busy()) return; const near = R.expresses(l, d).map(e => { const p = [...Trains.where(e.q)].find(([k, o]) => k === e.k && o.r === e.r), s = e.x.stops.find(s => s.pass && s.run === e.r); return { e, far: p ? s.s - p[1].s : -1 }; }).filter(q => q.far > 150).sort((p, q) => p.far - q.far)[0];
    if (!near) { UI.toast('None on its way just now', 'The next express sets out in a few minutes. Try the other direction.', 3); return; }
    ui.stop(); Dev.setFly(0); if (G.veh) Drive.off(1); Dev.leave?.(); await R.hop(l.id, null, near.e.k); UI.closePass && UI.closePass();
  };
  wrap(DevUI, 'missions', function (old) { return old.call(this).filter(m => m.k !== 'Express trains' || Object.values(LN).some(l => m.n.startsWith(l.name + ',') && R.expresses(l, /outbound/.test(m.n) ? 1 : -1).length)); });
}
