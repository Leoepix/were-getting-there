/* raw/live/places.js: where the original game's places go in the 1:1 city. Run in the page of index.html?logspots&nospots (see raw/live/README.md);
   returns the text of js/live-spots.js. One part of n: BAKEPLACES(part, n). Nothing is drawn for it: the outlines, curbs and heights come from the map pages.
   A shop, bar, bank or home takes the best city building near its true address and stands at that building's own door. An open place gets a free lot. */
BAKEPLACES = async (part = 0, parts = 1, only = null) => {
  /* only: the files to find places for (['climb', 'jawn']). Load without &nospots then: what is baked already stays and counts as taken */
  const out = { at: {}, host: {} }, say = [], used = new Set(), S = Survey.data, taken = [];
  /* [key order inside its file]: what it is there. true address where the old one was only near it */
  const HUBKIND = { fishtown: ['bar', 'Arcade Bar'], pierogi: ['store', 'Port Richmond Pierogi House'], pretzel: ['store', 'The Pretzel Works'], erie: ['store', 'Germantown & Erie Steaks'], passyunk: ['store', 'Orange Neon Steaks'], pork: ['store', 'Snyder Ave Roast Pork'], ice: ['store', 'Oregon Ave Water Ice'], diner: ['store', 'The Silver Rail Diner'], zep: ['store', 'Main Street Zeps'],
    tower: ['big', 'Tower Theater', 39.96075, -75.25872], rtm: ['big', 'Reading Terminal Market', 39.95335, -75.15935], liberty: ['front', '', 39.94925, -75.15005], kimmel: ['big', 'Academy of Music', 39.94812, -75.16475], magic: ['store', 'Magic Gardens', 39.94265, -75.15935], aquarium: ['big', 'Adventure Aquarium', 39.94455, -75.13135], kop: ['front', '', 40.0885, -75.3900], touch: ['big', 'Memorial Hall', 39.97875, -75.2094],
    rocky: ['steps'], trucks: ['open'], harbor: ['open'], temple: ['open'], stadium: ['front', '', 39.9057, -75.1665], zoo: ['open'], franklin: ['open'], dino: ['open'] };
  const order = Object.keys(SITES).filter(id => !['dilworth', 'chinatown', 'eastern', 'fishing'].includes(id)), n = {};
  const kindOf = e => {
    const i = n[e.by] = (n[e.by] ?? -1) + 1, hub = by => HUBKIND[order[by]];
    if (e.by === 'places') return i < order.length ? hub(i) : ['store', STORES[i - order.length].name];
    if (e.by === 'cars') return i < DEALERS.length ? ['open'] : ['auto', BODYSHOPS[i - DEALERS.length].n];
    if (e.by === 'homes') { const H = Object.values(HOMES).filter(H => !H.site)[i]; return ['home', H]; }
    if (e.by === 'crew') return i ? ['store', 'Two Rooms Sound'] : ['stand'];
    if (e.by === 'six') { const v = VENUES.filter(v => !v.on)[i]; return i >= VENUES.filter(v => !v.on).length ? ['open'] : /lanes/i.test(v.n) ? ['strip', v.n] : /arcade|tilt/i.test(v.n) ? ['store', v.n] : ['open']; }
    if (e.by === 'heist8') return ['bank', Object.values(BANKS)[i].n];
    if (e.by === 'landmarks85') { const k = ['ale', 'ralphs', 'dal', 'friendscentral', 'manayunk', 'velvet', 'pulse', 'spa'][i]; return [k === 'velvet' ? 'bar' : k === 'friendscentral' ? 'front' : 'store', INN[k].n]; }
    if (e.by === 'airport-library') return !i ? ['big', '', 39.95955, -75.17105] : i < 3 ? ['store', ['', 'Fishtown Library', 'Head House Books'][i]] : i < 4 ? ['store', 'West Philly Books'] : null;
    if (e.by === 'banking') return ['store', 'Broad Street Exchange']; if (e.by === 'soundstage') return ['store', 'Heavy Rotation Studio'];
    if (e.by === 'stomach') return ['store', 'Keep It Movin’ Pharmacy'];
    if (e.by === 'streetlife') return e.d > 5 ? ['store', e.i ? 'Women’s Clinic' : 'Women’s Clinic'] : ['open'];
    if (e.by === 'jawn') return ['store', 'Fine Lil Jawn’s']; if (e.by === 'diseases') return ['store', 'Walk-In Clinic'];
    if (e.by === 'climb' || e.by === 'twentyone' || e.by === 'wise-dox') return ['open']; if (e.by === 'neighbors') return ['stand'];
    if (e.by === 'headliners') return e.w > 10 ? ['open'] : ['stand']; if (e.by === 'friends') return ['stand'];
    if (e.by === 'jobs85' || e.by === 'nightdump' || e.by === 'arms') return ['open'];
    return null; /* sights: the city has its own */
  };
  if (only) for (const [x, z, , fid] of Object.values(LIVE_SPOTS.at).filter(Boolean)) { taken.push([x, z, fid ? 3 : 8]); if (fid !== undefined) used.add(fid); }
  /* two that were set down by hand */
  if (!only) LivePlaces.log.push({ k: 'hub:eastern', by: 'hand', tx: geoXZ(39.96835, -75.17265)[0], tz: geoXZ(39.96835, -75.17265)[1], K: ['front', ''] }, { k: 'six:lastload', by: 'hand', tx: 2208.89 * CityScale.factor, tz: -2339.16 * CityScale.factor, K: ['store', 'Last Load Laundromat'] }, { k: 'inn:wana', by: 'hand', tx: geoXZ(39.9517, -75.1618)[0], tz: geoXZ(39.9517, -75.1618)[1], K: ['front', 'The Wanamaker Building'] });
  const inside = (R, x, z) => { let h = false; for (let k = 0, m = R.length - 1; k < R.length; m = k++) { const [a, b] = R[k], [c, d] = R[m]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) h = !h; } return h; };
  const tilesNear = (x, z, r) => { const l = []; for (let i = Math.floor((x - r) / 128); i <= Math.floor((x + r) / 128); i++) for (let j = Math.floor((z - r) / 128); j <= Math.floor((z + r) / 128); j++) { const D = S.tiles[tkey(i, j)]; if (D) l.push([D, i, j]); } return l; };
  const box = R => { if (R.bx) return R.bx; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of R) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return R.bx = [a, b, c, d]; };
  const built = (x, z) => { for (const [D] of tilesNear(x, z, 70)) for (const b of D.b || []) { const R = b[1][0], q = box(R); if (x > q[0] && x < q[2] && z > q[1] && z < q[3] && inside(R, x, z)) return b; } return null; };
  const paved = (x, z) => { for (const q of S.tiles[tkey(Math.floor(x / 128), Math.floor(z / 128))]?.pave || []) { let h = false; for (const R of q) if (inside(R, x, z)) h = !h; if (h) return true; } return false; };
  const segs = [], rail = (x, z, r) => { for (const [D] of tilesNear(x, z, 40)) { for (const w of D.transit?.track || []) for (let k = 1; k < (w[1]?.length || 0); k++) { const [a, b] = [w[1][k - 1], w[1][k]]; if (Array.isArray(a) && segDist(x, z, a, b) < r) return true; } } for (const o of Rails.open?.get(tkey(Math.floor(x / 128), Math.floor(z / 128))) || []) if (segDist(x, z, [o.a[0], o.a[2]], [o.b[0], o.b[2]]) < r) return true; const t = nearTrack(x, z, r + 6); return !!t && t.d < r && t.y > -3; };
  const segDist = (x, z, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1)); return Math.hypot(a[0] + u * t - x, a[1] + v * t - z); };
  const wet = (x, z) => { const t = S.tiles[tkey(Math.floor(x / 128), Math.floor(z / 128))]; if (!t) return true; for (const q of t.water || []) { const R = q[0]?.[0]?.length ? q : [q]; if (Array.isArray(R[0]?.[0]) && inside(R[0], x, z)) return true; } return Rebuild.inRiver(x, z); };
  const y = Rebuild.surface, mine = (x, z, r) => taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + r);
  const free = (x, z, r = 2.2) => !built(x, z) && !paved(x, z) && !wet(x, z) && !rail(x, z, r);
  /* ---- a building to move into ---- */
  const hostFor = (kind, T, o) => {
    const USE = { store: ['shop', 'CMX2', 'store', 0], bar: ['shop', 'CMX2', 'bar', 0], bank: ['shop', 'CMX2', 'bank', 0], auto: ['shop', 'I2', 'auto', 0], strip: ['shop', 'CMX3', 'strip', 0], big: ['civic', 'CMX4', 'culture', 0] };
    const L = { store: [4, 15.8, 45, 700, 4.6], bar: [4, 15.8, 60, 700, 5], bank: [5, 16, 110, 900, 8], auto: [3.5, 9, 90, 1500, 8], strip: [3.8, 9, 280, 4000, 12], big: [4, 60, 500, 1e6, 8], front: [4, 99, 200, 1e6, 6], home: [4.5, 200, 30, o?.tower ? 4000 : 1500, 3.4] }[kind];
    const R = kind === 'front' ? 110 : kind === 'big' ? 240 : kind === 'home' ? 260 : 330; let best = null;
    const want = kind === 'home' && { a: o.w * o.d, tall: o.tower, det: !!(o.yard || o.estate) };
    const list = []; for (const [D, i, j] of tilesNear(...T, R)) for (const b of D.b || []) { const q = box(b[1][0]), x = clamp(T[0], q[0], q[2]), z = clamp(T[1], q[1], q[3]), d = Math.hypot(x - T[0], z - T[1]); if (d < R && !used.has(b[3])) list.push([d, b, i, j]); } list.sort((a, b) => a[0] - b[0]);
    for (const [d0, [h, rings, fronts, fid], i, j] of list) {
      if (best && d0 - 90 > best.c) break; if (Landmarks.BY_ID[fid] && kind !== 'front') continue; const rec = S.uses[fid] || [], area = Math.abs(T3.ShapeUtils.area(rings[0].map(p => new T3.Vector2(...p))));
      if (h < L[0] || h > L[1] || area < L[2] || area > L[3]) continue; const k = rec[2] || '';
      if (kind === 'front' && /church/.test(k)) continue; if (kind !== 'big' && kind !== 'front' && (/church|school|college|hospital|civic|library|station|transit|parking|gas/.test(k) || rec[3])) continue;
      let c = d0; if (kind === 'home') { if (want.tall ? /church|school|parking|civic|hall|food|^$/.test(k) : !/row|twin|house|flats/.test(k)) continue; if (want.tall ? h < 14 : h > 15.8) continue; if (want.tall) c += Math.max(0, 40 - h) * 6 + (/flats|highrise/.test(k) ? 0 : 60); c += 60 * Math.abs(Math.log(area / want.a)) + (want.det && /row|twin|flats/.test(k) ? 90 : 0) + (!want.det && !want.tall && k === 'house' ? 40 : 0); }
      else if (kind === 'store' || kind === 'bar') c += /store|bar|strip/.test(k) ? 0 : /food|office|auto/.test(k) ? 25 : 45; else if (kind === 'bank') c += k === 'bank' ? -60 : /store|office|civic/.test(k) ? 0 : 40; else if (kind === 'auto') c += k === 'auto' ? -80 : /warehouse|factory|store/.test(k) ? 0 : 60; else if (kind === 'strip') c += /strip|bigbox|supermarket/.test(k) ? -40 : 30; else c -= Math.min(area, 4000) / 100;
      if (kind !== 'big' && ShopNames.has(fid)) c += 30; if (best && c >= best.c) continue;
      const P = rings.flat(), xs = P.map(p => p[0]), zs = P.map(p => p[1]), ys = P.map(p => y(...p)), base = Math.max(...ys), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, use = USE[kind] || rec;
      if (Math.max(...ys) - Math.min(...ys) > (kind === 'big' || kind === 'front' ? 9 : 2.6)) continue;
      const B = { cx, cz, fid, h, fronts, ring: rings[0], rings, area, use: use[0] || 'unknown', zone: use[1] || '', kind: use[2] || '', back: use[3] || 0, base, top: base + h, bottom: Math.min(...ys) - 1, seed: Math.abs(Math.imul(Math.round(xs[0] * 100), 17389) ^ Math.imul(Math.round(zs[0] * 100), 3191)) % 65521 };
      const claim = Models.claim(B); if (!claim) continue; if (kind === 'home' && !want.tall && !claim.home) continue; B.claim = claim; B.party = claim.party;
      const marks = [], blocks = [], st = []; for (const [D] of tilesNear(cx, cz, 90)) for (const s of D.s || []) for (let q = 1; q < s[1].length; q++) st.push([0, [s[1][q - 1], s[1][q]]]);
      if (!claim.special) { const g = new Mason.Builder(1); Mason.mark = (g, m, yy) => marks.push({ p: g.at(m, 0), n: [g.f[4], g.f[5]], y: yy }); try { const ctx = { streets: st, y, block: (p, e, w, d) => blocks.push([p, e, w, d]), sign: () => 0 }; claim.block ? BlockTypes.draw(g, B, ctx) : HomeTypes.draw(g, B, ctx); } catch (e) { say.push('draw ' + fid + ' ' + e.message); } Mason.mark = null; }
      const E = Rowhomes.edges(rings[0], fronts, st), mid = E.filter(e => e.w > L[4] && e.f && e.f !== 3).map(e => ({ p: [e.a[0] + e.u[0] * e.w / 2, e.a[1] + e.u[1] * e.w / 2], n: e.n, wall: 1, w: e.w, street: e.street })), doors = marks.length ? marks : mid;
      for (const m of doors) {
        const E1 = E.reduce((a, e) => { const v = segDist(...m.p, e.a, e.b); return v < a[0] ? [v, e] : a; }, [9, null])[1]; if (!E1 || E1.w < L[4]) continue;
        /* out from the door to where a person can stand: past the steps, on ground of about the same height */
        let f = null; for (let u = .9; u < (kind === 'big' || kind === 'front' ? 9 : 4.4); u += .15) { const x = m.p[0] + m.n[0] * u, z = m.p[1] + m.n[1] * u; if (blocks.some(([p, e, w, d]) => { const dx = x - p[0], dz = z - p[1]; return Math.abs(dx * e.u[0] + dz * e.u[1]) < w + .45 && Math.abs(dx * e.n[0] + dz * e.n[1]) < d + .45; })) continue; if (free(x, z, 1.8) && [[1, 0], [-1, 0], [0, 1]].every(([a, b]) => { const X = x + a * m.n[1] * .8 + b * m.n[0] * .7, Z = z - a * m.n[0] * .8 + b * m.n[1] * .7; return !built(X, Z) && !paved(X, Z); })) { f = u; break; } } if (f === null) continue;
        const x = m.p[0] + m.n[0] * f, z = m.p[1] + m.n[1] * f; if (mine(x, z, 5)) continue; let road = 99; for (const s of st) road = Math.min(road, segDist(x, z, ...s[1]));
        const cc = c + Math.max(0, road - 14) * (kind === 'home' ? 1.5 : 4) + (marks.length ? 0 : 25) + (kind === 'big' ? Math.hypot(x - T[0], z - T[1]) * .8 : 0); if (!best || cc < best.c) best = { c: cc, fid, use: USE[kind] && !claim.special ? use : 0, p: m.p, n: m.n, f, x, z, h, area, d0, k, road, marks: marks.length, wide: E1.w };
      }
    }
    return best;
  };
  /* ---- a free lot ---- */
  const lotFor = (T, w, d, set = 2.4, reach = 420) => {
    let best = null; const seen = roadAt(T[0], T[1], 40) || null;
    for (const r of ROADS) { if (!r.c || r.ramp || r.kind || r.c > 6 || !r.p) continue; for (let s = 4; s < r.len - 4; s += 5) { const p = r.pos(s); const far = Math.hypot(p.x - T[0], p.z - T[1]); if (far > reach || best && far * .3 > best.c || r.lifted?.(s)) continue; if (!S.tiles[tkey(Math.floor(p.x / 128), Math.floor(p.z / 128))]) continue;
      for (const sd of [-1, 1]) { let u = 0; for (; u < 16; u += .5) { const q = r.pos(s, sd * u); if (u > 1 && !paved(q.x, q.z)) break; } if (u >= 16) continue; const f = u + set, q = r.pos(s, sd * f), ry = r.ang(s) + (sd > 0 ? Math.PI / 2 : -Math.PI / 2), c = Math.cos(ry), n = Math.sin(ry), W = (a, b) => [q.x + a * c + b * n, q.z - a * n + b * c]; if (mine(...W(0, -d / 2), Math.max(w, d) / 2)) continue;
        let lo = 1e9, hi = -1e9, bad = 0; const nx = Math.max(2, Math.ceil(w / 2.4)), nz = Math.max(2, Math.ceil(d / 2.4)); for (let i = 0; i <= nx && !bad; i++) for (let j = 0; j <= nz && !bad; j++) { const [x, z] = W((i / nx - .5) * (w + .8), 1 - j / nz * (d + 1)); if (!free(x, z)) bad = 1; const h = y(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (bad || hi - lo > .55 + d * .035) continue;
        const cst = far * .3 + (hi - lo) * 12; if (!best || cst < best.c) best = { c: cst, x: q.x, z: q.z, ry, far, hi: hi - lo }; } } }
    return best;
  };
  const jobs = LivePlaces.log.map((e, i) => ({ e, i, K: e.K || kindOf(e) })).filter(j => j.K && (!only || only.includes(j.e.by) && !LIVE_SPOTS.at[j.e.k])); let c = 0;
  for (const { e, K, i } of jobs) {
    if (Math.floor(i * parts / LivePlaces.log.length) !== part) continue; const [kind, name, la, lo] = K, T = la ? geoXZ(la, lo) : [e.tx, e.tz]; Geography.near(...T, false); await Geography.near(...T); const tag = e.by + ' ' + (name?.n || name || order[0] && e.k); c++;
    if (kind === 'steps') { out.at[e.k] = null; continue; }
    if (kind === 'stand') { const l = lotFor(T, 2.4, .9, 1.7); if (!l) { say.push('NO STAND ' + tag); continue; } out.at[e.k] = [l.x - Math.sin(l.ry) * (e.by === 'crew' || e.by === 'headliners' ? 0 : .9), l.z - Math.cos(l.ry) * (e.by === 'crew' || e.by === 'headliners' ? 0 : .9), l.ry].map(v => +v.toFixed(3)); taken.push([l.x, l.z, 2]); say.push(`stand ${tag} ${Math.round(l.far)} m`); continue; }
    if (kind === 'open') { const l = lotFor(T, e.w || 40, e.d || 18) || lotFor(T, e.w || 40, e.d || 18, 2.4, 1100); if (!l) { say.push('NO LOT ' + tag + ' ' + e.w + 'x' + e.d); continue; } out.at[e.k] = [l.x, l.z, l.ry].map(v => +v.toFixed(3)); taken.push([l.x - Math.sin(l.ry) * (e.d || 18) / 2, l.z - Math.cos(l.ry) * (e.d || 18) / 2, Math.max(e.w || 40, e.d || 18) / 2]); say.push(`lot ${tag} ${Math.round(l.far)} m, slope ${l.hi.toFixed(1)}`); continue; }
    const b = hostFor(kind, T, kind === 'home' ? name : null); if (!b) { say.push('NO HOST ' + kind + ' ' + tag); continue; } used.add(b.fid); taken.push([b.x, b.z, 3]);
    /* the front line runs a meter inside where people stand */
    out.at[e.k] = [b.x - b.n[0], b.z - b.n[1], Math.atan2(b.n[0], b.n[1])].map(v => +v.toFixed(3)).concat([b.fid, +(b.f - 1).toFixed(2)]); if (b.use && !(kind === 'big' && b.k && !/Tower/.test(name))) out.host[b.fid] = b.use; const nm = kind === 'home' ? '' : name; if (nm) (out.name || (out.name = {}))[b.fid] = [nm, +b.p[0].toFixed(1), +b.p[1].toFixed(1)];
    say.push(`${kind} ${tag}: ${b.fid} ${b.k || '?'} h${b.h.toFixed(0)} a${b.area.toFixed(0)} ${Math.round(b.d0)} m off, door ${b.marks ? 'own' : 'made'} ${b.f.toFixed(1)}, road ${b.road.toFixed(0)}, wall ${b.wide.toFixed(0)}`);
  }
  return { out, say };
};
