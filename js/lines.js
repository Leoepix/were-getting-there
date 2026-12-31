/* lines.js — real alignments (OpenStreetMap) at 0.3 map scale: metro, PATCO, Regional Rail, trolleys, trackless trolleys, buses. x = east, z = south, City Hall = origin */
'use strict';
let assemblingLegacy = false;
const geoXZ = (lat, lon) => CityScale.project(lat, lon, assemblingLegacy ? CityScale.legacy : CityScale.units);
/* kind: metro | rail (Regional Rail) | tram (street trolley) | tless (trackless trolley) | bus */
const RRC = { shell: '#c6cbd0', stripe: '#1f4f9e', wall: '#e4e6e4', seat: '#274a86', floor: '#4d525a', trim: '#aeb5bb' }, TRC = { shell: '#eef0ee', stripe: '#2f8f4e', wall: '#eceee9', seat: '#3a6f55', floor: '#4b4d50', trim: '#b9c0bd' }, BUC = { shell: '#f1f2f2', stripe: '#c8202f', wall: '#eceeed', seat: '#2f5fa8', floor: '#474b52', trim: '#c3c9cc' };
const LMETA = {
  L: { name: 'Market–Frankford Line', color: '#0a8fd8', ink: '#fff', vmax: 21, cars: 3, ends: ['69th Street', 'Frankford'], car: { shell: '#c9ced3', stripe: '#0a8fd8', wall: '#e9ebea', seat: '#2f5fa8', floor: '#5b6470', trim: '#b9c0c6' } },
  B: { name: 'Broad Street Line', color: '#f26a1b', ink: '#fff', vmax: 21, cars: 3, ends: ['Fern Rock', 'NRG Station'], car: { shell: '#c4c6c8', stripe: '#f26a1b', wall: '#efe5d2', seat: '#d9641e', floor: '#6b5a4c', trim: '#c9b8a0' } },
  G: { name: 'Girard Avenue Trolley', kind: 'tram', color: '#f5c800', ink: '#1b1b1b', vmax: 14, cars: 1, ends: ['63rd–Girard', 'Frankford–Delaware'], car: { shell: '#efe6c4', stripe: '#1e6b46', wall: '#f1ead2', seat: '#2d7a53', floor: '#4b4038', trim: '#a5322a' } },
  P: { name: 'PATCO Speedline', color: '#e0243a', ink: '#fff', vmax: 25, cars: 3, ends: ['15–16th & Locust', 'Lindenwold'], car: { shell: '#d3d7da', stripe: '#e0243a', wall: '#f0f1f2', seat: '#2a3350', floor: '#4a4f58', trim: '#aab2ba' } },
  M: { name: 'Norristown High Speed Line', color: '#8a3b9c', ink: '#fff', vmax: 24, cars: 2, ends: ['69th Street', 'Norristown'], car: { shell: '#dfe1e2', stripe: '#8a3b9c', wall: '#ebe8ee', seat: '#6d3f86', floor: '#55505e', trim: '#b7aebf' } },
  T1: { name: 'T1 Lancaster Ave Trolley', kind: 'tram', color: '#3fae49', ink: '#fff', vmax: 14, cars: 1, ends: ['13th Street', '63rd–Malvern'], car: TRC }, T2: { name: 'T2 Baltimore Ave Trolley', kind: 'tram', color: '#3fae49', ink: '#fff', vmax: 14, cars: 1, ends: ['61st–Baltimore', '13th Street'], car: TRC },
  D1: { name: 'D1 Media Trolley', kind: 'tram', color: '#e5568f', ink: '#fff', vmax: 17, cars: 1, ends: ['69th Street', 'Media'], car: { ...TRC, stripe: '#e5568f' } }, D2: { name: 'D2 Sharon Hill Trolley', kind: 'tram', color: '#e5568f', ink: '#fff', vmax: 17, cars: 1, ends: ['69th Street', 'Sharon Hill'], car: { ...TRC, stripe: '#e5568f' } },
  PAO: { name: 'Paoli/Thorndale Line', kind: 'rail', color: '#4b6f9e', ink: '#fff', vmax: 27, cars: 3, ends: ['30th Street', 'Devon'], car: RRC }, NOR: { name: 'Manayunk/Norristown Line', kind: 'rail', color: '#4b6f9e', ink: '#fff', vmax: 27, cars: 3, ends: ['30th Street', 'Norristown'], car: RRC },
  CHE: { name: 'Chestnut Hill East Line', kind: 'rail', color: '#4b6f9e', ink: '#fff', vmax: 25, cars: 2, ends: ['Suburban Station', 'Chestnut Hill East'], car: RRC }, AIR: { name: 'Airport Line', kind: 'rail', color: '#4b6f9e', ink: '#fff', vmax: 27, cars: 2, ends: ['Jefferson Station', 'PHL Airport'], car: RRC }, MED: { name: 'Media/Wawa Line', kind: 'rail', color: '#4b6f9e', ink: '#fff', vmax: 27, cars: 3, ends: ['Temple University', 'Elwyn'], car: RRC },
  T3: { name: 'T3 Chester Ave Trolley', kind: 'tram', color: '#3fae49', ink: '#fff', vmax: 14, cars: 1, ends: ['Darby Transit Center', '13th Street'], car: TRC }, T4: { name: 'T4 Woodland Ave Trolley', kind: 'tram', color: '#3fae49', ink: '#fff', vmax: 14, cars: 1, ends: ['Darby Transit Center', '13th Street'], car: TRC }, T5: { name: 'T5 Elmwood Ave Trolley', kind: 'tram', color: '#3fae49', ink: '#fff', vmax: 14, cars: 1, ends: ['80th St/Eastwick', '13th Street'], car: TRC },
  GR: { name: 'Girard Trolley, Richmond St end', kind: 'tram', color: '#f5c800', ink: '#1b1b1b', vmax: 14, cars: 1, ends: ['Frankford–Delaware', 'Richmond & Westmoreland'], car: { shell: '#efe6c4', stripe: '#1e6b46', wall: '#f1ead2', seat: '#2d7a53', floor: '#4b4038', trim: '#a5322a' } },
  B2: { name: 'Broad Street Express', color: '#f26a1b', ink: '#fff', vmax: 26, cars: 3, ends: ['Fern Rock', 'NRG Station'], car: { shell: '#c4c6c8', stripe: '#f26a1b', wall: '#efe5d2', seat: '#d9641e', floor: '#6b5a4c', trim: '#c9b8a0' } }, B3: { name: 'Broad–Ridge Spur', color: '#f26a1b', ink: '#fff', vmax: 21, cars: 2, ends: ['Fern Rock', '8th–Market'], car: { shell: '#c4c6c8', stripe: '#f26a1b', wall: '#efe5d2', seat: '#d9641e', floor: '#6b5a4c', trim: '#c9b8a0' } },
  ...Object.fromEntries([['CHW', 'Chestnut Hill West Line', 'Chestnut Hill West', 25], ['CYN', 'Cynwyd Line', 'Cynwyd', 22], ['FOX', 'Fox Chase Line', 'Fox Chase', 25], ['LAN', 'Lansdale/Doylestown Line', 'Fort Washington', 27], ['TRE', 'Trenton Line', 'Croydon', 31], ['WAR', 'Warminster Line', 'Crestmont', 26], ['WIL', 'Wilmington/Newark Line', 'Marcus Hook', 30], ['WTR', 'West Trenton Line', 'Somerton', 27]].map(([k, name, e, vmax]) => [k, { name, kind: 'rail', color: '#4b6f9e', ink: '#fff', vmax, cars: k === 'CYN' ? 2 : 3, ends: ['Suburban Station', e], car: RRC }]))
};
for (const k in LMETA) { const m = LMETA[k]; if (/^\d/.test(k)) Object.assign(m, { kind: m.kind || 'bus', color: m.color || '#5b6470', ink: '#fff', vmax: 14, cars: 1, car: m.kind === 'tless' ? { ...BUC, stripe: '#2e7d6b' } : BUC }); m.kind = m.kind || 'metro'; }
const BUL8 = { GR: 'G', CHW: 'Ch. Hill W', CYN: 'Cynwyd', FOX: 'Fox Chase', LAN: 'Lansdale', TRE: 'Trenton', WAR: 'Warminster', WIL: 'Wilmington', WTR: 'W. Trenton' };
const bul = l => l.lab ? l.lab : BUL8[l.id] ? BUL8[l.id] : l.id === 'P' ? 'PATCO' : l.id === 'PAO' ? 'Paoli' : l.id === 'NOR' ? 'Manayunk' : l.id === 'CHE' ? 'Ch. Hill' : l.id === 'AIR' ? 'Airport' : l.id === 'MED' ? 'Media' : l.id;
const vehName = l => ({ metro: l.id === 'P' ? 'PATCO train' : `${l.id} train`, rail: `${bul(l)} train`, tram: `${l.id} trolley`, tless: `${l.id} trackless trolley`, bus: `${l.id} bus`, sky: `${l.id} skytrain`, bullet: `${l.id} bullet train` })[l.kind];
/* vehicle dimensions */
const DIMS = { metro: { L: 17, doors: [-5.6, 0, 5.6], fl: 1.02, sides: 'L' }, rail: { L: 18, doors: [-6.4, 6.4], fl: 1.02, sides: 'L' }, tram: { L: 15, doors: [-4.8, 3.6], fl: .84, sides: 'LR' }, bus: { L: 12.5, doors: [-4.2, 1.8], fl: .72, sides: 'R' } }; DIMS.tless = DIMS.bus; DIMS.sky = { L: 14, doors: [-3.8, 3.8], fl: 1.02, sides: 'L' }; DIMS.bullet = { L: 20, doors: [-6, 6], fl: 1.02, sides: 'L' }; // the two SEPTA+ kinds that run in the air
/* cars built from the vehicle sheets: door positions come from the art */
const ART = { L: { art: 'L', L: 17, doors: [-2, 6.2], fl: 1.02, sides: 'L' }, B: { art: 'B', L: 17, doors: [-5.7, 0, 5.7], fl: 1.02, sides: 'L' }, bus: { art: 'bus', L: 12.5, doors: [-5.45, .9], fl: .72, sides: 'R' } };
const dim = l => typeof FLEET !== 'undefined' && (ART[l.id] || (l.kind === 'bus' || l.kind === 'tless') && ART.bus) || DIMS[l.kind];
const STN = {
  L: { '69th Street Transportation Center': '69th St Transit Center', '30th Street': 'Drexel Station at 30th St', '15th Street': '15th St/City Hall', '8th Street': '8th–Market', '5th Street': '5th St/Independence Hall', 'Girard': 'Front–Girard', 'Allegheny': 'Kensington–Allegheny', 'Arrott Transportation Center': 'Arrott Transit Center', 'Frankford Transportation Center': 'Frankford Transit Center' },
  B: { 'Fern Rock Transportation Center': 'Fern Rock Transit Center', 'Olney Transportation Center': 'Olney Transit Center', 'Allegheny': 'Broad–Allegheny', 'Girard': 'Broad–Girard', 'City Hall': '15th St/City Hall', 'NRG': 'NRG Station' },
  G: { 'Girard Avenue & 63rd Street': '63rd–Girard', 'Girard Avenue & 57th Street': '57th–Girard', 'Girard Avenue & 52nd Street': '52nd–Girard', 'Girard Avenue & Lancaster Avenue': 'Lancaster–Girard', 'Girard Avenue & 40th Street': '40th St/Parkside', 'Girard Avenue & 34th Street': '34th St/Zoo', 'Girard Avenue & 29th Street': '29th–Girard', 'Girard Avenue & Corinthian Avenue': 'Corinthian–Girard', 'Girard Avenue & Broad Street': 'Broad–Girard', 'Girard Avenue & 7th Street': '7th–Girard', 'Girard Avenue & Front Street': 'Front–Girard', 'Frankford Avenue & Delaware Avenue': 'Frankford–Delaware' },
  P: { '15th-16th & Locust': '15–16th & Locust', '12th-13th & Locust': '12–13th & Locust', '9th-10th & Locust': '9–10th & Locust', '8th & Market': '8th–Market', 'City Hall': 'City Hall (Camden)', 'Broadway': 'Broadway/Rand Center' },
  M: { '69th Street Transportation Center': '69th St Transit Center', 'Penfield': 'Penfield', 'Ardmore Junction': 'Ardmore Junction', 'Ardmore Avenue': 'Ardmore Avenue', 'Bryn Mawr': 'Bryn Mawr South', 'Stadium-Ithan Avenue': 'Stadium', 'Radnor': 'Radnor South', 'Gulph Mills': 'Gulph Mills', 'DeKalb Street': 'DeKalb Street', 'Bridgeport': 'Bridgeport', 'Norristown Transportation Center': 'Norristown Transit Center' }
};
let DS = 2;
const niceStop = (id, n) => { if (id === '104') n = n.replace('Chester Pike', 'West Chester Pike'); return n.replace('69th Street Transportation Center West Terminal', '69th St Transit Center').replace('Philadelphia 30th Street Station', '30th Street Station').replace('Norristown Transportation Center', 'Norristown Transit Center').replace(/ Avenue & /, ' & ').replace(/;.*$/, '').replace(/(\d+)(st|nd|rd|th) Street$/, '$1$2 St'); };
/* K[i]: what the track stands on at each sample. 0 ground, 1 open cut, 2 tunnel, 3 bridge or viaduct, 4 low fill, 9 in the street */
class Line {
  constructor(id) {
    Object.assign(this, LMETA[id]); this.id = id; const raw = PHL.lines[id], k3 = this.kind; this.street = k3 === 'tram' || k3 === 'bus' || k3 === 'tless'; this.rails = k3 !== 'bus' && k3 !== 'tless'; const B = !BAKE && TER.lines && TER.lines[id];
    if (B) { this.X = B.X; this.Z = B.Z; this.Y = B.Y; this.K = B.K; this.dup = B.dup; this.n = B.X.length; this.len = (this.n - 1) * DS; }
    else { const P = []; for (let i = 0; i < raw.pts.length; i += 2) P.push([raw.pts[i], raw.pts[i + 1]]);
      let A = [P[0].slice()], acc = 0;
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = DS - acc; while (d <= L) { A.push([lerp(a[0], b[0], d / L), lerp(a[1], b[1], d / L)]); d += DS; } acc = L - (d - DS); }
      const n = A.length; this.len = (n - 1) * DS; const R0 = this.street ? 3 : 7;
      for (let pass = 0; pass < 3; pass++) { const B = A.map(p => p.slice()); for (let i = 1; i < n - 1; i++) { const r = Math.min(R0, i, n - 1 - i); let x = 0, z = 0; for (let k = -r; k <= r; k++) { x += A[i + k][0]; z += A[i + k][1]; } B[i][0] = x / (2 * r + 1); B[i][1] = z / (2 * r + 1); } A = B; }
      this.X = new Float32Array(n); this.Z = new Float32Array(n); A.forEach((p, i) => { this.X[i] = p[0]; this.Z[i] = p[1]; }); this.n = n; this.Y = new Float32Array(n).fill(NaN); this.K = new Uint8Array(n).fill(this.street ? 9 : 0); this.dup = new Uint8Array(n); }
    this.st = []; for (const [nm, s] of raw.st) { this.st.push({ name: STN[id] && STN[id][nm] || (STN[id] && id !== 'G' ? nm : niceStop(id, nm)), raw: nm, s: clamp(B ? B.st[this.st.length] : s, 0, this.len), i: this.st.length, line: this, closed: id === 'L' && nm === '11th Street' }); }
    // Airport Terminal B was absent from the imported stop list. Interpolate its
    // position along the existing baked track between A and C/D, not off-track.
    if (id === 'AIR' && !this.st.some(st => /Terminal B$/i.test(st.name))) {
      const a = this.st.findIndex(st => /Terminal A$/i.test(st.name));
      const b = this.st[a + 1];
      if (a >= 0 && b && /Terminals C/i.test(b.name)) {
        const raw = 'Airport Terminal B';
        this.st.splice(a + 1, 0, {name:raw,raw,s:lerp(this.st[a].s,b.s,.49),line:this,closed:false});
        this.st.forEach((st,i)=>st.i=i);
      }
    }
    for (const st of this.st) { st.kd = this.kd(st.s); st.under = st.kd === 2; st.curb = this.street && st.kd === 9; }
    if (!B) this.straighten(); for (const st of this.st) { const p = this.pos(st.s); st.x = p.x; st.z = p.z; }
  }
  /* stations with a platform need straight track */
  straighten() { const n = this.n; for (const st of this.st) { if (st.curb) continue; const c = this.pos(st.s), t = this.tan(st.s), i0 = Math.round(st.s / DS); for (let k = -34; k <= 34; k++) { const i = i0 + k; if (i < 0 || i >= n) continue; const d = i * DS - st.s, w = 1 - smooth(30, 66, Math.abs(d)); this.X[i] = lerp(this.X[i], c.x + t.x * d, w); this.Z[i] = lerp(this.Z[i], c.z + t.z * d, w); } } }
  /* street running follows whatever the street does, bridges included; called once the roads exist */
  fillY() { const Y = this.Y, n = this.n, p = V3(), A = []; for (let i = 0; i < n; i++) if (Y[i] !== Y[i]) { this.pos(i * DS, 0, p); const q = this.RR && this.RR[i] >= 0 && this.K[i] === 9 ? { r: ROADS[this.RR[i]], s: this.RT[i], d: 0 } : roadAt(p.x, p.z, 14); Y[i] = (q && !(this.kind === 'tram' && !q.r.c) /* trolleys run under the expressway, not on it */ && q.d < q.r.w + 2 ? roadY(p.x, p.z, q.r, q.s) : isWater(p.x, p.z) ? Math.max(terr(p.x, p.z), waterY(p.x, p.z) + 1.6) : terr(p.x, p.z)) + (this.K[i] === 9 ? .06 : .6); A.push(i); } if (!A.length) return; const Q = Y.slice(); for (const i of A) { let s = 0, c = 0; for (let k = -2; k <= 2; k++) if (i + k >= 0 && i + k < n) { s += Q[i + k]; c++; } Y[i] = s / c; } }
  S(n) { const q = this.st.find(q => q.name.startsWith(n) || q.raw.startsWith(n)); return q ? q.s : -1; }
  kd(s) { return this.K[clamp(Math.round(s / DS), 0, this.n - 1)]; }
  y(s) { const f = clamp(s / DS, 0, this.n - 1.001), i = f | 0; return this.Y[i] + (this.Y[i + 1] - this.Y[i]) * (f - i); }
  /* height above the ground under the track; negative in cuts and tunnels */
  rel(s) { const p = this.pos(clamp(s, 0, this.len), 0, _rv); return this.y(s) - terr(p.x, p.z); }
  /* 0 in the open, 1 well inside a tunnel */
  ug(s) { if (this.kd(s) !== 2) return 0; let a = 0; for (let k = 1; k <= 9; k++) { if (this.kd(s + k * 4) !== 2 || s + k * 4 > this.len + 30) break; a = k; } let b = 0; for (let k = 1; k <= 9; k++) { if (this.kd(s - k * 4) !== 2) break; b = k; } return clamp(Math.min(a, b) / 7 + .12); }
  pos(s, o = 0, out) {
    out = out || V3(); const X = this.X, Z = this.Z, n = this.n, f = s / DS; let i = Math.floor(f), t = f - i; if (i < 0) { t = f; i = 0; } if (i > n - 2) { t = f - (n - 2); i = n - 2; }
    const dx = X[i + 1] - X[i], dz = Z[i + 1] - Z[i]; out.x = X[i] + dx * t; out.z = Z[i] + dz * t; out.y = 0; if (o && this.laneX) {
      const u=clamp(t);
      out.x+=lerp(this.laneX[i],this.laneX[i+1],u)*o;
      out.z+=lerp(this.laneZ[i],this.laneZ[i+1],u)*o;
    } else if (o) {
      const length = Math.hypot(dx,dz) || 1;
      let nx=-dz/length, nz=dx/length;
      if (DS>2 && this.O && !this.rails) {
        // Interpolate lane normals across metric bus corners. A hard normal
        // switch at each source vertex used to throw the axle across a lane.
        const j=t<.5?i-1:i+1;
        if(j>=0 && j<n-1 && t>=0 && t<=1) {
          const x=X[j+1]-X[j],z=Z[j+1]-Z[j],len=Math.hypot(x,z)||1;
          const weight=Math.abs(t-.5);
          nx+=(-z/len-nx)*weight;
          nz+=(x/len-nz)*weight;
        }
      }
      out.x+=nx*o; out.z+=nz*o;
    }
    return out;
  }
  tan(s, out) { const a = this.pos(s - 2.5), b = this.pos(s + 2.5); return (out || V3()).set(b.x - a.x, 0, b.z - a.z).normalize(); }
  off(s) {
    if (this.laneX) {
      const f=clamp(s/DS,0,this.n-1), i=Math.floor(f);
      return lerp(this.O[i],this.O[Math.min(i+1,this.n-1)],f-i);
    }
    let m = 0; for (const q of this.st) { if (q.curb) continue; const d = Math.abs(s - q.s); if (d < 70) m = Math.max(m, 1 - smooth(33, 66, d)); } if (this.O) {
      if(DS>2 && !this.rails) {
        const f=clamp(s/DS,0,this.n-1),i=Math.min(this.n-2,Math.floor(f));
        return lerp(this.O[i],this.O[i+1],f-i);
      }
      return this.O[clamp(Math.round(s / DS), 0, this.n - 1)];
    } const b = this.street ? 1.95 : 2.15; return b + (5.25 - b) * m; }
  under(s) { return this.kd(s) === 2; }
  near(s) { let b = this.st[0]; for (const q of this.st) if (Math.abs(q.s - s) < Math.abs(b.s - s)) b = q; return b; }
}
const _rv = V3(), BAKE = typeof location !== 'undefined' && /[?&]bake/.test(location.search);
const LN = {}, LIST = ['L', 'B', 'G', 'P', 'M', 'T1', 'T2', 'D1', 'D2', 'PAO', 'NOR', 'CHE', 'AIR', 'MED', 'T3', 'T4', 'T5', 'GR', 'B2', 'B3', 'CHW', 'CYN', 'FOX', 'LAN', 'TRE', 'WAR', 'WIL', 'WTR'];
const SURF = new Map(), TRK = new Map(), STOPS = []; // SURF: solid structures houses must avoid; TRK: anything with rails or wires to draw
/* Keep stop order across cells: the first matching platform is built first, and
   only the first six arrivals are hailed. Reuse candidates while moving within
   the same cells, but check the exact square on every query. */
const StopGrid = {
  cells: new Map(), last: new Map(), count: -1,
  rebuild() {
    this.cells.clear(); this.last.clear();
    for (const stop of STOPS) {
      const key = Math.floor(stop.x / 128) * 4096 + Math.floor(stop.z / 128);
      let cell = this.cells.get(key);
      if (!cell) this.cells.set(key, cell = []);
      cell.push(stop);
    }
    this.count = STOPS.length;
  }
};
function nearbyStops(x, z, radius, kind = 'all') {
  const visible = s => Math.abs(s.x - x) <= radius && Math.abs(s.z - z) <= radius;
  // Large passport views are cheaper to scan than to gather and sort.
  if (radius > 1400 || !Number.isSafeInteger(Math.floor(x)) || !Number.isSafeInteger(Math.floor(z)))
    return STOPS.filter(s => visible(s) && (kind === 'all' || !!s.curb === (kind === 'curb')));
  if (StopGrid.count !== STOPS.length) StopGrid.rebuild();
  const i0 = Math.floor((x - radius) / 128), i1 = Math.floor((x + radius) / 128);
  const j0 = Math.floor((z - radius) / 128), j1 = Math.floor((z + radius) / 128);
  // The trip planner checks the same set of hubs after each move. Keep their
  // candidate lists alongside the current street and platform neighborhoods.
  const key = kind === 'all' ? [i0, i1, j0, j1].join(',') : kind + radius;
  let box = StopGrid.last.get(key);
  if (!box || box.i0 !== i0 || box.i1 !== i1 || box.j0 !== j0 || box.j1 !== j1) {
    const list = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const cell = StopGrid.cells.get(i * 4096 + j);
      if (cell) for (const stop of cell) if (kind === 'all' || !!stop.curb === (kind === 'curb')) list.push(stop);
    }
    list.sort((a, b) => a.g - b.g);
    box = { i0, i1, j0, j1, list };
    if (!StopGrid.last.has(key) && StopGrid.last.size >= 48) StopGrid.last.delete(StopGrid.last.keys().next().value);
    StopGrid.last.set(key, box);
  }
  return box.list.filter(visible);
}
const skey = (x, z) => Math.floor(x / 64) * 4096 + Math.floor(z / 64);
/* unpack the baked track: x, z as small steps, heights, and what each piece stands on */
async function loadGrades() {
  if (typeof GRADE === 'undefined' || BAKE) return; TER.lines = {}; for (const id in GRADE.l) { const g = GRADE.l[id], u = await unpack(g.d, Uint8Array), n = g.n, X = new Float32Array(n), Z = new Float32Array(n), Y = new Float32Array(n), K = u.slice(n * 4, n * 5), dup = u.slice(n * 5, n * 6), s8 = v => v > 127 ? v - 256 : v; let x = g.x, z = g.z, y = 0; for (let i = 0; i < n; i++) { if (i) { x += s8(u[i]); z += s8(u[n + i]); } const d = u[n * 2 + i] | u[n * 3 + i] << 8; y += (d >>> 1) ^ -(d & 1); X[i] = x / 40; Z[i] = z / 40; Y[i] = y === -5000 ? NaN : y / 50; } TER.lines[id] = { X, Z, Y, K, dup, st: g.st }; }
}
/* where every track is, for whatever asks what is nearby; and the holes in the ground it needs. Both are made again once the tunnels and ramps are final (Sub.settle) */
function lineMaps() {
  TRK.clear(); SURF.clear();
  for (const id in LN) { const l = LN[id]; for (let s = -60; s <= l.len + 60; s += 6) { const k = l.kd(s); if (k === 2) continue; const y = k === 3 ? 6 : k === 9 ? .06 : .2, p = l.pos(s), q = skey(p.x, p.z), t = l.tan(s), v = [p.x, p.z, id, s, Math.atan2(t.x, t.z), y]; if (l.kind !== 'bus') { if (!TRK.has(q)) TRK.set(q, []); TRK.get(q).push(v); } if (k !== 9) { if (!SURF.has(q)) SURF.set(q, []); SURF.get(q).push(v); } } }
}
function lineCuts() {
  if (CUTS.length) { const keep = CUTS.filter(o => !o.rail); CUTS.length = 0; CH2.clear(); keep.forEach(addCut); }
  for (const id in LN) { const l = LN[id]; if (l.rails) for (let s = 0; s < l.len; s += 6) { const k = l.kd(s + 3); if (k !== 0 && k !== 4 || l.dup[Math.min(l.n - 1, (s + 3) / DS | 0)]) continue; const e = Math.min(s + 6, l.len), p = l.pos(s), q = l.pos(e); addCut({ ax: p.x, az: p.z, bx: q.x, bz: q.z, w: Math.max(l.off(s), l.off(e)) + 1.9, soft: 1, rail: 1, l, f: () => l.y(s) }); }
    for (let s = 0; s < l.len; s += 6) { if (l.kd(s) !== 1 && l.kd(s + 3) !== 1 || l.dup[Math.min(l.n - 1, (s + 3) / DS | 0)]) continue; const e = Math.min(s + 6, l.len), p = l.pos(s), q = l.pos(e); addCut({ ax: p.x, az: p.z, bx: q.x, bz: q.z, w: Math.max(l.off(s), l.off(e)) + 2.4, rail: 1, l, s0: s, s1: e, f: () => l.y(s) }); } }
}
function buildLines() {
  for (const id of LIST) if (PHL.lines[id]) LN[id] = new Line(id);
  if (typeof GRADE !== 'undefined' && !BAKE && !/nofix/.test(location.search)) Fix.share();
  lineMaps(); lineCuts();
  for (const id in LN) for (const s of LN[id].st) { s.g = STOPS.length; STOPS.push(s); }
  /* where two lines share a station on the same track, only the first one draws it for people in the street */
  for (const a of STOPS) if (!a.curb) a.twin = STOPS.find(b => b.g < a.g && !b.curb && !b.twin && b.line.kind === a.line.kind && Math.hypot(b.x - a.x, b.z - a.z) < 9 && Math.abs(b.line.tan(b.s).dot(a.line.tan(a.s))) > .95) || null;
}
/* transfers + walking links, computed once */
function linkStops() {
  // DS is the original 2-unit sample stride while assembling the old network.
  // Rebuilding links after conversion must preserve the same catchment.
  const factor=DS/2;
  const C = 100*factor, M = new Map(), k = (x, z) => Math.floor(x / C) * 4096 + Math.floor(z / C); for (const a of STOPS) { a.xf = []; a.walk = []; const q = k(a.x, a.z); let c = M.get(q); if (!c) M.set(q, c = []); c.push(a); }
  const link = (a, b) => { if (a.line === b.line || a.closed || b.closed) return; const d = Math.hypot(a.x - b.x, a.z - b.z); if (!a.curb && !b.curb && d < 52*factor) { a.xf.push(b); b.xf.push(a); } else if (d < 95*factor) { a.walk.push([b, d]); b.walk.push([a, d]); } };
  for (const a of STOPS) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of M.get(k(a.x + i * C, a.z + j * C)) || []) if (b.g > a.g) link(a, b);
  for (const a of STOPS) if (!a.curb) for (const [p, q, r, s] of XFER) if (a.line.id === p && a.name === q) { const b = LN[r] && LN[r].st.find(t => t.name === s); if (b && !a.xf.includes(b) && !a.closed && !b.closed) { a.xf.push(b); b.xf.push(a); } }
}
function nearTrack(x, z, max = 64, ignore) { let best = null, bd = max; const n = max > 64 ? 2 : 1; for (let i = -n; i <= n; i++)for (let j = -n; j <= n; j++) { const c = SURF.get(skey(x + i * 64, z + j * 64)); if (c) for (const q of c) { if (q[2] === ignore) continue; const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = q; } } } return best ? { d: bd, a: best[4], id: best[2], s: best[3], y: best[5] } : null; }
const XFER = [['L', '69th St Transit Center', 'M', '69th St Transit Center'], ['L', '15th St/City Hall', 'B', '15th St/City Hall'], ['L', '8th–Market', 'P', '8th–Market'], ['B', 'Walnut-Locust', 'P', '15–16th & Locust'], ['L', '15th St/City Hall', 'NOR', 'Suburban Station'], ['L', 'Drexel Station at 30th St', 'PAO', '30th Street Station'], ['L', 'Drexel Station at 30th St', 'AIR', '30th Street Station'], ['L', 'Drexel Station at 30th St', 'MED', '30th Street Station']];
const stn = (l, n) => LN[l].st.find(q => q.name === n);
const transfersAt = st => st.xf || [];
/* ---- trip planner: Dijkstra over every stop, riding + walking. from: {st} or {x,z}; returns costs in seconds ---- */
const Trip = {
  run(o, walk = 4.8) {
    const n = STOPS.length, D = new Float64Array(n).fill(1e9), P = new Array(n).fill(null), done = new Uint8Array(n); if (o.st) D[o.st.g] = 0; if (o.x !== undefined) for (const s of nearbyStops(o.x, o.z, 420)) { const d = Math.hypot(s.x - o.x, s.z - o.z); if (d < 420 && !s.closed) { const c = d * 1.2 / walk + 11; if (c < D[s.g]) { D[s.g] = c; P[s.g] = { w: 1 }; } } }
    const H = [], push = (c, g) => { let i = H.length; H.push([c, g]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[i][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return t; }; for (let i = 0; i < n; i++) if (D[i] < 1e9) push(D[i], i);
    while (H.length) { const [b, u] = pop(); if (done[u]) continue; done[u] = 1; const s = STOPS[u], L = s.line; const rel = (t, c, e) => { if (b + c < D[t.g]) { D[t.g] = b + c; P[t.g] = { from: s, ...e }; push(D[t.g], t.g); } }; const rests = L.rests && L.rests(); /* no trains at this hour, see express.js */ for (const d of [-1, 1]) { const t = L.st[s.i + d]; if (t && !rests) rel(t, Math.abs(t.s - s.s) / (L.vmax * .72) + 6, { r: 1, d }); } if (!s.closed) { for (const t of s.xf) rel(t, 15 + (s.one && s.one === t.one ? Math.hypot(s.x - t.x, s.z - t.z) / 4 : 0), { x: 1 }); for (const [t, d] of s.walk) rel(t, d * 1.2 / walk + 14, { w: 1 }); } } this.D = D; this.P = P; this.o = o; this.wk = walk; return this;
  },
  /* cost to reach a street point; also remembers the best alighting stop */
  to(x, z) { let best = 1e9, bs = null; if (this.o.x !== undefined) { best = Math.hypot(x - this.o.x, z - this.o.z) * 1.25 / this.wk; } for (const s of nearbyStops(x, z, 1100)) { const d = Math.hypot(s.x - x, s.z - z); if (d < 1100 && !s.closed) { const c = this.D[s.g] + d * 1.2 / this.wk + 5; if (c < best) { best = c; bs = s; } } } return { c: best, st: bs }; },
  path(st) { const a = []; let s = st, g = 0; while (s && g++ < 400) { const p = this.P[s.g]; a.unshift({ st: s, p }); s = p && p.from; } const legs = []; for (let i = 0; i < a.length; i++) { const p = a[i].p; if (!p) { continue; } if (p.r) { const l = legs[legs.length - 1]; if (l && l.t === 'ride' && l.line === a[i].st.line && l.dir === p.d) l.to = a[i].st; else legs.push({ t: 'ride', line: a[i].st.line, from: p.from, to: a[i].st, dir: p.d }); } else if (p.x) legs.push({ t: 'xfer', from: p.from, to: a[i].st }); else legs.push({ t: 'walk', from: p.from || null, to: a[i].st }); } return legs; }
};
