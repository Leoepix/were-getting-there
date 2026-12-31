/* one-station.js: a station of the 1:1 city is one place, whatever lines call there.
   The original map gave every line its own entrance on the street. Here all stops that belong together (linkStops:
   the same platforms, or a transfer between them) are one station: one entry in ENTS and on the maps, all its
   stairs lead into it, and changing lines happens underground. Loads after live-rail.js. */
const OneStation = (() => {
  const R = LiveRail, id = st => st.now.el !== undefined ? 'EL' + st.now.el : 'S' + st.now.s.id;
  const rank = st => { const i = ['L', 'B', 'P', 'M'].indexOf(st.line.id); return i >= 0 ? i : st.line.kind === 'tram' ? 5 : 6; };
  const what = l => l.kind === 'rail' ? 'Regional Rail' : l.id === 'P' ? 'PATCO' : l.kind === 'tram' ? 'Trolleys' : l.id[0] === 'B' ? 'Broad Street Line' : l.name;
  const O = {
    all: [],
    /* the groups: sites are the city's own stations, joined where the game has a transfer between them */
    group(stops) {
      const up = new Map(), top = k => { while (up.get(k) !== k) k = up.get(k); return k; }, S = stops.filter(s => s.now && !s.closed);
      for (const s of S) up.set(id(s), id(s));
      for (const s of S) for (const t of s.xf || []) if (t.now && !t.closed) { const a = top(id(s)), b = top(id(t)); if (a !== b) up.set(b, a); }
      const M = new Map(); for (const s of S) { const k = top(id(s)); if (!M.has(k)) M.set(k, { sites: new Map(), stops: [] }); const o = M.get(k), q = id(s); o.stops.push(s); if (!o.sites.has(q)) o.sites.set(q, []); o.sites.get(q).push(s); }
      return [...M.values()].map(o => { o.main = o.stops.reduce((a, b) => rank(b) < rank(a) ? b : a); o.name = o.main.name; o.sites = [...o.sites.values()]; return o; });
    },
    build() {
      this.ins = null; this.all = this.group(STOPS); for (let i = ENTS.length - 1; i >= 0; i--) if (ENTS[i].st.now) ENTS.splice(i, 1);
      for (const o of this.all) {
        o.doors = o.sites.flatMap(a => (R.mouths(a[0]) || []).map(m => ({ ...m, site: a }))); const e = o.main.ent;
        for (const a of o.sites) a.forEach((s, i) => { s.one = o; s.pin1 = !i; }); if (e) { e.one = o; ENTS.push(e); } if (!o.doors.length && e) o.doors.push({ x: e.x, z: e.z, ry: e.ry, site: o.sites[0] });
      }
      this.link();
    },
    /* every line of a station can be changed to from every other */
    link() { for (const o of this.all) if (o.sites.length > 1) for (const a of o.stops) for (const b of o.stops) if (a !== b && a.line !== b.line && !a.xf.includes(b)) a.xf.push(b); },
    /* of these stops, the one the trip goes on from */
    best(a) {
      const G = Game, g = G.goalOf(); if (!g || a.length < 2) return a[0]; let b = a[0], c = 1e9;
      for (const q of a) { Trip.run({ st: q }); const e = g.st && g.x === undefined ? Trip.D[g.st.g] : Trip.to(g.x, g.z).c; if (e < c) { c = e; b = q; } } return b;
    },
    entrances() { return this.ins ||= this.all.flatMap(o => o.doors.filter(d => d.site[0].under).map(d => ({ x: d.x, z: d.z, ry: d.ry, st: d.site[0] }))); },
    door(o, x, z) { return o.doors.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a); },
    enter(o, d) { const g = Game.guide, st = g?.st?.one === o ? g.st : this.best(d.site); Game.enterStation({ st }); },
    leave(o) { const p = Game.P, g = Game.goalOf(), k = g && g.x !== undefined, d = this.door(o, k ? g.x : p.x, k ? g.z : p.z); UI.fade(() => Game.toStreet(d.x, d.z, d.ry), `<small>${esc(hoodAt(d.x, d.z).n)}</small>${esc(o.name)}`, .15); },
    go(a) { const st = Array.isArray(a) ? this.best(a) : a; UI.fade(() => Game.toPlatform(st), `<small>${esc(st.one.name)}</small>${esc(what(st.line))}`, .2); },
    lines: a => [...new Set([...a].sort((p, q) => rank(p) - rank(q)).map(s => s.line))],
    label: a => [...new Set(O.lines(a).map(what))].join(' and '),
    bullets: a => O.lines(a).map(l => `<span class="bul" style="--c:${l.color};--ci:${l.ink}">${bul(l)}</span>`).join(' '),
    info: o => [o.name, `<p>${O.bullets(o.stops)}</p><p>${o.stops.some(s => s.under) ? 'One station underground' : 'One station'} for ${esc(O.label(o.stops))}.</p>`],
    card(o) {
      const here = R.here, A = o.sites.filter(a => !a.includes(here));
      UI.card(`<h2>${esc(o.name)}</h2><p class="dim">All lines are down here. Where to?</p><div class="list">${A.map((a, i) => `<button data-i="${i}"><span class="buls">${O.bullets(a)}</span><span class="nm">${esc(O.label(a))}</span><em>${esc(a[0].name)}</em></button>`).join('')}<button data-up="1">Up to the street</button></div><div class="row"><button id="ox">Stay here</button></div>`);
      $('ox').onclick = () => UI.card(null); $('card').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { UI.card(null); O.go(A[+b.dataset.i]); }); $('card').querySelector('[data-up]').onclick = () => { UI.card(null); O.leave(o); };
    }
  };
  const doors = R.doors; R.doors = function () { doors.call(this); O.build(); };
  const links = linkStops; linkStops = function () { links(); O.link(); };
  const guide = Game.reguide; Game.reguide = function () {
    guide.call(this); const g = this.guide, P = this.P; if (!g || !Live.on || this.mode !== 'street') return;
    if (!R.here && g.st?.one) { const d = O.door(g.st.one, P.x, P.z); g.wx = d.x; g.wz = d.z; }
    if (R.here && g.x?.one && g.x.one === R.here.one) { const q = R.spot(g.x); if (q) { g.wx = q.x; g.wz = q.z; } const b = $('goal'); if (b) UI.goal(b.innerHTML.replace('by the stairs', 'in this station')); }
  };
  INTER.push((add, a, mode, P) => {
    if (mode !== 'street' || !Live.on || R.on || Game.veh || Combat.on || Under()) return; const st = R.here;
    if (st) {
      const o = st.one, x = Game.guide?.x; if (!o) return;
      if (x?.one === o && id(x) !== id(st)) a.push([.6, `Walk to the ${what(x.line)}${x.line.kind === 'metro' ? '' : ' platforms'}`, () => O.go(x)]);
      if (Game.guide?.exit && st.under) a.push([.7, 'Up to the street', () => O.leave(o)]);
      if (o.sites.length > 1) a.push([3, 'Change lines', () => O.card(o)]); return;
    }
    for (const o of O.all) for (const d of o.doors) if (Math.abs(d.x - P.x) < 3 && Math.abs(d.z - P.z) < 3) add(d.x, d.z, 3, `${d.site[0].under ? 'Down' : d.up ??= d.site[0].now.y > (Rebuild.surface(d.x, d.z) ?? 0) + 3 ? 'Up' : 'Over'} to ${o.name}`, () => O.enter(o, d));
  });
  return O;
})();
