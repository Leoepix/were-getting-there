/* live-streets.js: the side streets of New Jersey and the other suburbs for the game's cars and walkers in the 1:1 city.
   Inside Philadelphia the original game knows nearly every street. Past the city line it only knows the main ones, so towns
   like Collingswood were drawn whole and stood empty. What the ground's tiles draw there is added to District, the
   network of local streets that traffic, junctions, walkers and police already use, as the player comes near.
   TOWNS is how busy the New Jersey towns are: the city's traffic counts (flow.js) stop at the river. Set by judgment, not counted.
   Run node --test raw/rig/live-streets.test.cjs. */
'use strict';
const LiveStreets = (() => {
  const HALF = [7, 7, 6, 4.5, 3.4, 2.4], done = new Set(); let at = null, seen = 0, t = 0, late = 0;
  /* n: people, d: cars, 0 to 1 on the scale of Flow.density */
  const TOWNS = { 'Camden': [.32, .4], 'Camden Waterfront': [.4, .4], 'Collingswood': [.2, .34], 'Haddonfield': [.24, .34], 'Pennsauken': [.1, .38], 'Cherry Hill': [.09, .42], 'Lindenwold': [.1, .34] };
  const MAIN = /^(Haddon Av|Kings H|Broadway|Market St|Cooper St|Federal St|Collings Av|Tanner|White Horse|Black Horse|Marlton|Mechanic|Kaighn)/i;
  /* does one of the game's own streets already run here, the same way? */
  function known(x, z, a) { let hit = false; Knit.near(-1, x, z, 5.5, (r, d, s) => { if (!hit && !r.gone && r.c && !r.ramp && Math.abs(Math.cos(r.ang(s) - a)) > .85) hit = true; }); return hit; }
  /* nothing drives over the rails where there is no crossing */
  function rails(x, z, y) { const q = nearTrack(x, z, 4); return !!q && Math.abs(LN[q.id].y(q.s) - y) < 3; }
  /* the parts of a drawn street that the game doesn't know yet, as lists of points */
  function parts(r) {
    const L = [], n = Math.max(1, Math.ceil(r.len / 6)); let cur = null;
    for (let i = 0; i <= n; i++) { const [x, z, dx, dz] = Walkways.on(r, r.len * i / n), g = Rebuild.surface(x, z); if (!Number.isFinite(g)) return null; /* not loaded yet: ask again later */ const no = isWater(x, z) || known(x, z, Math.atan2(dx, dz)) || rails(x, z, g); if (no) cur = null; else if (cur) cur.push([x, z]); else L.push(cur = [[x, z]]); }
    return L.filter(p => p.length > 3).map(p => p.filter((q, i) => { if (!i || i === p.length - 1) return true; const a = p[i - 1], b = p[i + 1]; return Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) > .3; }));
  }
  function near(x, z, R = 330) {
    let n = 0; late = 0; for (const r of Walkways.near(x, z, R)) { if (!r.tile || r.foot || r.cls > 5 || done.has(r.id)) continue; const L = parts(r); if (!L) { late = 1; continue; } done.add(r.id); for (const p of L) { District.add(r.name, 'street', '', p, HALF[r.cls] || 3.4); n++; } }
    if (n) { Junctions.raws.clear(); Junctions.roads.clear(); } return n;
  }
  function tick(dt) { if ((t -= dt) > 0) return; t = late ? 3 : 1; const P = Game.P, n = Object.keys(Survey.data.tiles).length; if (at && !late && n === seen && Math.hypot(P.x - at.x, P.z - at.z) < 70) return; at = { x: P.x, z: P.z }; seen = n; near(P.x, P.z); }
  /* Many of the old streets begin or end with a stretch that lies on another street: they were carried on to the corner on the small map, and here
     that is 130 m. Two streams of cars then share the same lanes and only one of them knows the light. Such an end is cut off where it leaves the other
     street, and a street that is nothing but a copy goes. Returns how much went. */
  function trim() {
    const cut = new Map(), all = ROADS.filter(r => r.c && r.c < 6 && !r.gone && !r.ramp && !r.exits && !r.bfb && !r.xt && !r.busLink); let ends = 0, m = 0, gone = 0;
    const range = r => cut.get(r) || [0, r.len], twin = (r, s, u9) => { const p = r.pos(s), a = r.ang(s), y = r.hs(s); let hit = false; Knit.near(r.i, p.x, p.z, u9 < 160 && !r.car && !r.lk ? 13 : 4, (q, d, u) => { if (hit || q === r || d > 4 && (q.car || q.lk || d > .75 * (q.w + r.w)) || q.gone || !q.c || q.ramp || q.bfb || q.xt) return; const [f, t] = range(q); if (u > f + 1 && u < t - 1 && Math.abs(Math.cos(q.ang(u) - a)) > .94 && Math.abs(q.hs(u) - y) < 1.5) hit = true; }); return hit; };
    for (const r of all) {
      const R = [0, r.len]; let go = 0;
      for (const e of [0, 1]) { let u = 2, last = 0; for (; u < r.len; u += 4) { if (twin(r, e ? r.len - u : u, u)) last = u; else if (u - last > (last ? 4 : 12)) break; } if (last < 24) continue; if (last > r.len * .85) { go = 1; break; } if (e) R[1] = r.len - last; else R[0] = last; }
      if (go || R[1] - R[0] < 20) { r.gone = 1; gone++; m += r.len; continue; } if (R[0] || R[1] < r.len) { cut.set(r, R); ends++; m += r.len - (R[1] - R[0]); }
    }
    /* An end that sticks out a car's length or three past the last corner: drivers went to the very end and swung back into those who waited there. */
    let short = 0; const at = (r, s, R, f) => { const p = r.pos(s), y = r.hs(s), a = r.ang(s); Knit.near(r.i, p.x, p.z, R, (q, d, u) => { if (q === r || q.gone || !q.c || q.c > 5 || q.ramp || q.bfb || q.xt || Math.abs(q.hs(u) - y) > 1.5) return; const [g, t] = range(q); if (u >= g - 1 && u <= t + 1) f(q, d, Math.abs(Math.sin(q.ang(u) - a)), u); }); };
    for (const r of all) { if (r.gone) continue; const R = range(r).slice(); let did = 0; for (const e of [0, 1]) { if (R[e] !== (e ? r.len : 0)) continue; let on = 0, hit = 0; at(r, R[e], 3, () => { on = 1; }); if (on) continue; for (let u = 3; u <= 16 && u < r.len - 24; u += 1) { let d9 = 1.2; at(r, e ? r.len - u : u, d9, (q, d, k) => { if (k > .5 && d < d9) { d9 = d; hit = u; } }); if (hit && hit !== u) break; } if (hit) { R[e] = e ? r.len - hit : hit; did = 1; short++; } } if (did && R[1] - R[0] > 20) { cut.set(r, R); } }
    /* and one that stops short of the street it meets is carried on to its middle, or drivers there don't know that it comes in */
    const tip = new Map(); let met = 0;
    for (const r of all) { if (r.gone) continue; const R = range(r); for (const e of [0, 1]) { const p = r.pos(R[e]), h = r.ang(R[e]) + (e ? 0 : Math.PI), y = r.hs(R[e]), X = Math.sin(h), Z = Math.cos(h); let on = 0; at(r, R[e], 1.3, (q, d, k) => { if (k > .45) on = 1; }); if (on) continue; let b = null; for (let u = 1; u < 13 && !b; u += .5) Knit.near(r.i, p.x + X * u, p.z + Z * u, .8, (q, d, v) => { if (b || q === r || q.gone || !q.c || q.c > 5 || q.ramp || q.bfb || q.xt || Math.abs(q.hs(v) - y) > 1.2 || Math.abs(Math.sin(q.ang(v) - h)) < .45) return; const [g, t] = range(q); if (v < g - 1 || v > t + 1) return; const m = q.pos(v); b = [m.x, m.z]; }); if (b) { tip.set(r, { ...tip.get(r), [e]: b }); met++; } } }
    for (const r of new Set([...cut.keys(), ...tip.keys()])) { const [a, b] = range(r), T = tip.get(r) || {}, L = Fix.dense(r, a, b, 400).map(s => { const p = r.pos(s); return [p.x, p.z, s]; }); if (T[0]) L.unshift([...T[0], a]); if (T[1]) L.push([...T[1], b]); const n = Fix.recut(r, L); for (const k of ['p', 'cum', 'len', 'M', 'K', 'Y']) r[k] = n[k]; }
    if (cut.size || gone || met) Fix.redo(); return trim.did = { ends, short, met, gone, m: Math.round(m) };
  }
  if (Live.want) {
    const built = Live.streetsAsBuilt; Live.streetsAsBuilt = function () { built.call(this); if (!/notrim/.test(location.search)) trim(); };
    const f = Live.frame; Live.frame = function (dt) { if (Live.on && Game.mode === 'street') tick(dt); return f.call(this, dt); };
    const density = Flow.density; Flow.density = function (p) { const q = density.call(this, p), h = hoodAt(p.x, p.z), T = TOWNS[h.n]; if (!T) return q; const m = roadAt(p.x, p.z, 45), k = m && MAIN.test(m.r.n || '') ? 1.6 : 1; return { x: q.x, z: q.z, walk: Math.max(q.walk, T[0] * k), drive: Math.max(q.drive, T[1] * k) }; };
  }
  return { near, trim, parts, tick, TOWNS, done };
})();
