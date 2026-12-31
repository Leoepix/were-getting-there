/* Which express trains fit into the 1:1 city's timetable. Reads the stops SEPTA's expresses really pass (js/express-data.js), leaves them out of a trip of each
   Regional Rail line and keeps what never wants a piece of track another train has at that moment. Writes js/express-city.js:
   {service: {out: [stops passed on run 0, on run 1], in: [...]}}. Out: away from Center City. Run it again after map/phases.json or a rails.bin changes.
     node raw/live/expresses.cjs */
const fs = require('fs'), path = require('path'), z = require('zlib'), root = path.join(__dirname, '../..'), R = require(path.join(root, 'js/rail-plan.js'));
const read = f => JSON.parse(z.inflateRawSync(fs.readFileSync(path.join(root, f)))), json = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')), D = read('map/rails.bin');
require(path.join(root, 'js/station-fix.js')).apply(D, json('map/station-fix.json')); require(path.join(root, 'js/suburb-rail.js')).join(D, read('map/suburb/rails.bin'));
const PH = { ...json('map/phases.json'), ...json('map/suburb/rail-phases.json') }, EX = new Function(fs.readFileSync(path.join(root, 'js/express-data.js'), 'utf8') + ';return EXPRESS')().lines;
const norm = s => s.toLowerCase().replace(/[–—]/g, '-').replace(/^gray /, '').replace(/\b(septa|amtrak|station|transit center|street|st|avenue|ave|av|road|rd|lane|ln|th)\b\.?/g, '').replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/saint/g, '').replace(/[^a-z0-9]/g, '');
const G = 16, H = 1200, mod = (a, m) => ((a % m) + m) % m;
/* first and last moment a train is on each 16 m of its trip, as raw/rebuild/phases.cjs counts it */
function samples(q) {
  const at = q.runs.map(() => []); for (let k = 0; k < q.T.length; k++) if (q.Q[k] !== -2) at[q.R[k]].push(k);
  const when = (r, s, late) => { const K = at[r]; let a = 0, b = K.length - 1; while (a < b) { const m = (a + b + (late ? 1 : 0)) >> 1; if (late ? q.S[K[m]] <= s : q.S[K[m]] < s) { if (late) a = m; else a = m + 1; } else { if (late) b = m - 1; else b = m; } }
    if (late) { const k = K[a], n = K[a + 1]; if (n === undefined) return q.T[k + 1] ?? q.cycle; return q.T[k] + (q.T[n] - q.T[k]) * Math.min(1, Math.max(0, (s - q.S[k]) / Math.max(.01, q.S[n] - q.S[k]))); }
    const k = K[a], n = K[a - 1]; if (n === undefined || q.S[k] < s) return q.T[k]; return q.T[n] + (q.T[k] - q.T[n]) * Math.min(1, Math.max(0, (s - q.S[n]) / Math.max(.01, q.S[k] - q.S[n]))); };
  const out = []; q.runs.forEach((p, r) => { for (let s = G / 2; s < p.L; s += G) { const [x, y, w] = R.at(p, s), [u, , v] = R.at(p, s + .5); out.push({ x, y, z: w, a: when(r, s - q.half - 2, true) - 12, b: when(r, s + q.half + 2, false) + 12, r, s, tx: (u - x) * 2, tz: (v - w) * 2 }); } }); return out;
}
const key = (x, y) => Math.floor(x / 8) * 100003 + Math.floor(y / 8), hash = S => { const m = new Map(); for (const q of S) { const k = key(q.x, q.z); if (!m.has(k)) m.set(k, []); m.get(k).push(q); } return m; };
/* how many pieces of track train X wants while a train of B has them. phase: when each set out. self: both are of one line, whose trains run H seconds apart */
function clash(X, px, B, pb, cycle) {
  let n = 0; for (const p of X) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of B.get(key(p.x + i * 8, p.z + j * 8)) || []) {
    if (Math.abs(p.y - q.y) > 2.2) continue; const dx = q.x - p.x, dz = q.z - p.z, c = Math.abs(p.tx * q.tx + p.tz * q.tz); if (!(c > .97 ? Math.abs(dx * p.tx + dz * p.tz) <= G / 2 + .2 && Math.abs(dx * p.tz - dz * p.tx) < 1.25 : Math.hypot(dx, dz) < 7)) continue;
    const lo = p.a + px - q.b - pb, hi = p.b + px - q.a - pb; let hit = 0; for (let d = Math.ceil(lo / H) * H; d <= hi; d += H) if (cycle === undefined || mod(d, cycle) !== 0) hit = 1; n += hit;
  } return n;
}
const Q = D.services.filter(s => s.mode === 'R').map(sv => { const [phase = 0, ...pads] = PH[sv.id] || [], q = R.plan(sv, pads); q.trains = Math.max(1, Math.round(q.cycle / q.head)); q.step = q.cycle / q.trains; const S = samples(q); return { sv, q, phase, pads, S, H: hash(S), cycle: Math.round(q.cycle) }; });
const base = Q.map(a => Q.map(b => clash(a.S, a.phase, b.H, b.phase, a === b ? a.cycle : undefined)));
console.log('plain timetable, pieces wanted twice:', Q.map((a, i) => a.sv.id + ' ' + base[i].reduce((x, y) => x + y)).join(', '), '· trains', Q.map(a => a.q.trains).join());
const LINES = { 'PAO-LAN': ['PAO', 'LAN'], 'WIL-NOR': ['WIL', 'NOR'], 'AIR-WAR': ['WAR'], 'MED-WTR': ['MED', 'WTR'], 'TRE-CHE': ['TRE'] }, out = {}, taken = [];
for (const [i, a] of Q.entries()) for (const way of ['out', 'in']) {
  const { q, sv } = a, best = [[], []], names = [];
  for (const l of LINES[sv.id] || []) {
    const lists = (EX[l]?.[way]?.s || []).map(n => n.map(norm)); let win = null;
    for (const L of lists) for (const r of [0, 1]) { const st = q.stops.filter(s => s.run === r), mid = st.findIndex(s => /Suburban/.test(s.name)); let sk = st.map((s, k) => L.includes(norm(s.name)) && (way === 'out' ? k > mid : k < mid) && k && k < st.length - 1 ? k : -1).filter(k => k >= 0);
      if (sk.length > 1 && (!win || sk.length > win.sk.length)) win = { r, sk, st, l }; }
    if (!win) continue; const { r } = win; let { sk } = win;
    /* fewer stops passed, from the outer end, until it fits */
    for (; sk.length > 1; sk = way === 'out' ? sk.slice(0, -1) : sk.slice(1)) {
      const skip = [[...best[0]], [...best[1]]]; skip[r] = [...new Set([...skip[r], ...sk])].sort((x, y) => x - y); const x = R.express(q, sv, a.pads, skip); if (!x || Math.abs(x.cycle - q.cycle) > .5) { console.log('cycle', x?.cycle, q.cycle); continue; }
      const S = samples(x), n = Q.map((b, j) => clash(S, a.phase + x.shift, b.H, b.phase, a === b ? a.cycle : undefined) - base[i][j]).concat(taken.map(t => clash(S, a.phase + x.shift, t.H, t.p, t.a === a ? a.cycle : undefined)));
      const bad = n.filter(v => v > 0).length; if (bad) continue; best[r] = skip[r]; names.push(l + ': ' + sk.map(k => win.st[k].name).join(', ')); break;
    }
    if (!sk.length || sk.length < 2) names.push(l + ': none fits');
  }
  if (best[0].length + best[1].length) { const x = R.express(q, sv, a.pads, best); (out[sv.id] ||= {})[way] = best; taken.push({ a, p: a.phase + x.shift, H: hash(samples(x)) }); }
  if (names.length) console.log(sv.id, way, '|', names.join(' | '));
}
fs.writeFileSync(path.join(root, 'js/express-city.js'), `/* Made by raw/live/expresses.cjs, don't edit by hand. The stops that express trains of the 1:1 city pass, by service, way and run. */\n'use strict';\nconst EXPRESS_CITY = ${JSON.stringify(out)};\n`);
