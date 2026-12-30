/* life.js — merged scenery (trees, houses, parked cars, street furniture), traffic, and the people on the pavement */
'use strict';
/* what kind of car stands or drives here: mostly ordinary, now and then something worth a second look */
const parkKind = (x, z) => { const h = hash2(x | 0, z | 0);
  const district=hoodAt(x,z).k, roll=hash2((x*31)|0,(z*17)|0);
  if(roll<.22)return 'altima18';
  if(roll<.26&&/^(cc|old|line|stone)$/.test(district))return 'corvette_c8';
  if(roll<.29&&/^(cc|old|line|stone)$/.test(district))return 'trackhawk';
  if(roll>=.29&&roll<.34)return roll<.315?'charger20':'challenger20';
  if(roll>=.34&&roll<.37&&/^(north|fish|west|south)$/.test(district))return roll<.355?'raptor700':'slingshot';
   if (h > .93 && h < .985) { const k = hoodAt(x, z).k; if (/^(cc|stone|line|old|campus)$/.test(k)) return h > .967 ? 'sport' : h > .95 ? 'lux' : 'coupe'; } else if (h >= .985) return 'classic'; const g = hash2(z * 3 | 0, x * 5 | 0); if (g < .26 || g > .965) { if (g > .988) return 'muscle'; if (g > .98) return 'roadster'; const k = hoodAt(x, z).k; if (/^(sub|line|ne|stone|twin)$/.test(k)) { if (g < .22) return g < .13 ? 'minivan' : 'wagon'; } else if (g < .11) return 'micro'; } return CARK[(h * 8) | 0]; };
/* The Blender colour slot is a byte. Shade a leaf once per possible slot. */
const leafShade = Float64Array.from({ length: 256 }, (_, i) => (i / 255) ** 1.3 * 1.25);
/* many small models baked into one mesh, so a whole block of trees or cars costs one draw */
class Merge {
  constructor() { this.a = []; this.nv = 0; this.ni = 0; }
  /* k: model name, or the model itself; x, y, z; scale sx, sy, sz; ry, rx, rz turns; col: slot -> [colour, glow] */
  add(k, x, y, z, sx, sy, sz, ry, col, rx = 0, rz = 0) { const m = k.p ? k : KIT.m[k]; this.a.push([m, x, y, z, sx, sy, sz, ry, col, rx, rz]); this.nv += m.nv; this.ni += m.i.length; }
  mesh(mat, tree) {
    if (!this.a.length) return null; const P = new Float32Array(this.nv * 3), N = new Float32Array(this.nv * 3), K = new Float32Array(this.nv * 3), G = tree ? null : new Float32Array(this.nv), B = tree ? new Float32Array(this.nv) : null, U2 = tree ? new Float32Array(this.nv * 2) : null, I = this.nv < 65536 ? new Uint16Array(this.ni) : new Uint32Array(this.ni); let v = 0, j = 0;
    for (const [m, x, y, z, sx, sy, sz, ry, col, rx, rz] of this.a) { _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); const e = _m.elements; _n.getNormalMatrix(_m); const f = _n.elements, p = m.p, n = m.n, sl = m.s, c = tree ? C(col) : {}; for (let i = 0; i < m.nv; i++) { const a = i * 3, b = (v + i) * 3, X = p[a], Y = p[a + 1], Z = p[a + 2]; P[b] = e[0] * X + e[4] * Y + e[8] * Z + e[12]; P[b + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13]; P[b + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14]; const q = n[a], r = n[a + 1], s = n[a + 2]; let u = f[0] * q + f[3] * r + f[6] * s, w = f[1] * q + f[4] * r + f[7] * s, t = f[2] * q + f[5] * r + f[8] * s; const l = 1 / (Math.sqrt(u * u + w * w + t * t) || 1); N[b] = u * l; N[b + 1] = w * l; N[b + 2] = t * l; if (tree) { const k = leafShade[sl[i]]; K[b] = c.r * k; K[b + 1] = c.g * k; K[b + 2] = c.b * k; B[v + i] = sl[i] === 0 ? 1 : -Math.max(0, Y - .8) * .022; U2[(v + i) * 2] = m.uv[i * 2]; U2[(v + i) * 2 + 1] = m.uv[i * 2 + 1]; } else { const s2 = sl[i], w2 = c[s2] || (c[s2] = (o => { const h = C(o[0]); return [h.r, h.g, h.b, o[1] || 0]; })(col(s2))); K[b] = w2[0]; K[b + 1] = w2[1]; K[b + 2] = w2[2]; G[v + i] = w2[3]; } } for (let i = 0; i < m.i.length; i++) I[j++] = m.i[i] + v; v += m.nv; }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setAttribute('color', new T3.BufferAttribute(K, 3)); if (tree) { g.setAttribute('bark', new T3.BufferAttribute(B, 1)); g.setAttribute('uv', new T3.BufferAttribute(U2, 2)); } else g.setAttribute('glow', new T3.BufferAttribute(G, 1)); g.setIndex(new T3.BufferAttribute(I, 1)); const o = new T3.Mesh(g, mat); o.castShadow = o.receiveShadow = true; return o;
  }
}
/* which tree stands here: narrow pears, maples and planes along the kerb, everything in the parks */
const kindOf = (x, z, s) => { const h = hash2(x * 13 | 0, z * 17 | 0); return s < 1.26 ? ['pear', 'pear', 'maple', 'plane'][h * 4 | 0] : ['oak', 'oak', 'maple', 'maple', 'plane', 'oak', 'spruce', 'maple'][h * 8 | 0]; };
const leafOf = (k, x, z) => { const a = LEAFC[k]; return a[hash2(z * 7 | 0, x * 5 | 0) * a.length | 0]; };
function treesMesh(list, lod) { const M = new Merge(); for (const t of list) { const [x, z, s] = t, k = t.bush ? 'bush' : kindOf(x, z, s), y = t.y === undefined ? t.y = terr(x, z) : t.y, h = .9 + hash2(x * 9 | 0, z * 9 | 0) * .3; M.add(`tree_${k}${lod}`, x, y, z, s * .92, s * h * .92, s * .92, x % 6.28, leafOf(k, x, z)); } const m = M.mesh(MAT.tree, 1); if (m && lod === 2) m.castShadow = false; return m; }
const carPaint = c => { const p = [CARC[c % 8]]; return s => s === 0 ? p : carCol(s); };
function parkedMesh(cars, near) { return near && FINE && cars.length ? Parked.group(cars) : parkedBatch(cars, near ? 'car_' : ''); }
function parkedBatch(cars, near, mid) { const M = new Merge(); for (const c of cars) { const [x, z, ry, k] = c, t = parkKind(x, z); if (!c.p) { const f = 1.4, sx = Math.sin(ry), sz = Math.cos(ry), ya = terr(x + sx * f, z + sz * f), yb = terr(x - sx * f, z - sz * f); c.p = [(ya + yb) / 2 + .04, Math.atan2(yb - ya, 2 * f), Math.atan2(terr(x + sz, z - sx) - terr(x - sz, z + sx), 2)]; } M.add(mid && KIT.mid['car_' + t] || 'car_' + t + (near ? '' : '1'), x, c.p[0], z, 1, 1, 1, ry, carPaint(k), c.p[1], c.p[2]); } return M.mesh(MAT.shiny); }
/* parked cars up close: groups of a few, each the plain cars until you are near. The detailed ones are built then, a group at a time, and let go when you have left */
const Parked = {
  C: 26, IN: 34, OUT: 42, all: new Set(), t: 0,
  group(cars) {
    const G = new T3.Group(), K = new Map(); for (const c of cars) { const k = Math.floor(c[0] / this.C) + ',' + Math.floor(c[1] / this.C); if (!K.has(k)) K.set(k, []); K.get(k).push(c); }
    G.userData.cells = [...K.values()].map(a => { const m = parkedBatch(a, 'car_', 1); G.add(m); return { a, m, f: null, x: a.reduce((s, c) => s + c[0], 0) / a.length, z: a.reduce((s, c) => s + c[1], 0) / a.length }; });
    // Disposing a whole detail layer detaches only the parent. Release
    // this group during the disposal traversal even if it never ticked.
    G.releaseParking=()=>this.all.delete(G);
    this.all.add(G); return G;
  },
  update(dt, P) {
    if ((this.t -= dt) > 0) return; this.t = .15; let built = 0;
    for (const G of this.all) {
      if (!G.parent) { if (G.userData.in) this.all.delete(G); continue; } G.userData.in = 1;
      for (const c of G.userData.cells) {
        const d = Math.hypot(c.x - P.x, c.z - P.z); if (!c.f && d < this.IN && built < 2) { built++; c.f = parkedBatch(c.a, 'car_'); G.add(c.f); c.f.updateMatrixWorld(true); c.m.visible = false; }
        else if (c.f && d > this.OUT) { c.m.visible = true; disposeTree(c.f); c.f = null; }
      }
    }
  }
};
const housePaint = (v, c) => { const f = houseCol(v), w = [c]; return s => s === 0 ? w : f(s); };
function housesMesh(lots, near) { const M = new Merge(); for (const L of lots) if (L.k === 'house') { const v = houseKind(L.x, L.z); M.add(`house${v}${near ? '' : 'b'}`, L.x, L.y, L.z, L.w, L.h * (HOUSETALL[v] || 1), L.d, L.ry, housePaint(v, L.c)); } return M.mesh(MAT.vc); }

/* ---------------- traffic ---------------- */
/* is this point where the player could see something appear? */
const EYE = { p: V3(), f: V3() }; function eyeSync() { W.cam.getWorldPosition(EYE.p); W.cam.getWorldDirection(EYE.f); EYE.l = Math.hypot(EYE.f.x, EYE.f.z) || 1; }
const inView = (x, z, pad = 0) => { const dx = x - EYE.p.x, dz = z - EYE.p.z, d = Math.hypot(dx, dz) || 1; return d < 7 + pad || (dx * EYE.f.x + dz * EYE.f.z) / d / EYE.l > .42; };
/* where a road ends, find the street that carries on. Returns true if it moved c to a new road */
function carryOn(c, minLen, ok, foot=false) {
  if (!c.r.lk && (c.r.kind || c.r.c && !c.r.xt && !c.r.bfb)) {
    if (LocalRouting.turn(c,foot)) return true;
    if (c.r.kind) return false;
  }
  const K = c.r.lk && c.r.lk[c.d > 0 ? 1 : 0]; if (K) { c.r = K[0]; c.s = K[1] ? c.r.len - .1 : .1; c.d = K[2]; return true; } const e = c.d > 0 ? c.r.len : 0, p = c.r.pos(e), a = c.r.ang(e) + (c.d < 0 ? Math.PI : 0), q = roadAt(p.x + Math.sin(a) * 2, p.z + Math.cos(a) * 2, 13, c.r.i); if (!q || q.r.len < minLen || Math.abs(q.r.hs(q.s) - c.r.hs(e)) > 1.2 || ok && !ok(q.r)) return false; const b = q.r.ang(q.s), f = Math.cos(b - a); let d = Math.abs(f) > .3 ? Math.sign(f) : Math.random() < .5 ? 1 : -1; if (q.s < 6) d = 1; if (q.s > q.r.len - 6) d = -1; const ow = oneWay(q.r); if (ow) { if (ow > 0 ? q.s > q.r.len - 14 : q.s < 14) return false; d = ow; } c.r = q.r; c.s = q.s; c.d = d; return true; }
const carPace = r => r.kind ? rnd(3.8,6) : r.ramp ? rnd(8, 10) : r.c === 0 ? rnd(11, 17) : rnd(5, 9);
const Cars = { n: 96, a: [], k: {}, jam: 0 };
function initTraffic() {
  const cnt = {}; for (let i = 0; i < Cars.n; i++) { const t6 = TRAFN.find(q => q[0] === i), k = t6 ? t6[1] : i === 13 ? 'coupe' : i === 27 ? 'lux' : i === 34 ? 'classic' : CARK[i % CARK.length]; Cars.a.push({ L6: carLong[k] || 0, r: null, s: 0, d: 1, v: 0, x: 1e6, z: 0, k, j: cnt[k] = (cnt[k] === undefined ? -1 : cnt[k]) + 1, i, f: 0 }); }
  const mat = Cars.mat = paintMat({ roughness: .32, metalness: .35 }), g0 = mat.onBeforeCompile; mat.onBeforeCompile = s => { g0(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFd;varying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade=aFd;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + DITHER); };
  for (const k in cnt) { const n = cnt[k] + 1; Cars.k[k] = [0, 1].map(l => { const g = (CGEO[k+'_traffic']||CGEO[k])[l].clone(); g.userData = {}; const fd = new T3.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aFd', fd); const m = new T3.InstancedMesh(g, mat, n); m.frustumCulled = false; m.castShadow = !l; m.userData.fd = fd; for (let i = 0; i < n; i++) m.setMatrixAt(i, _m.makeScale(0, 0, 0)); W.city.add(m); return m; }); } for (const c of Cars.a) { const paint = C(pick(CARC)); for (const m of Cars.k[c.k]) m.setColorAt(c.j, paint); }
}
const NOCAR = new T3.Matrix4().makeScale(0, 0, 0);
function drawTrafficCar(c) {
  _e.set(c.pitch, c.a + Math.PI, 0, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(c.x, c.y + .05, c.z), _q, _s.setScalar(1)); const d = Math.hypot(c.x - EYE.p.x, c.z - EYE.p.z); const L = Cars.k[c.k], h = d < 46 ? 0 : 1; L[h].setMatrixAt(c.j, _m); L[1 - h].setMatrixAt(c.j, NOCAR); const fd = L[h].userData.fd; fd.array[c.j] = clamp(c.f); fd.needsUpdate = true; for (const m of L) m.instanceMatrix.needsUpdate = true;
}
// Recheck the actual interpolated body, including the ends of long cars.
function trafficBodyBlocked(c,x,z,a,y){
  const shape=typeof Coachwork!=='undefined'&&Coachwork.shapes.get(c.k),w=shape?.w||.9,L=shape?.L||2.2;
  const fx=Math.sin(a),fz=Math.cos(a),N=Math.max(1,Math.ceil(2*(L-w)/1.5));
  for(let i=0;i<=N;i++){
    const t=lerp(-L+w,L-w,i/N),X=x+fx*t,Z=z+fz*t;
    if(streetBusAt(X,Z,y,w+.45) || collide({x:X,z:Z,y:y+.65},w))return true;
    if(TrafficKernel){
      if(TrafficKernel.blocked(Cars.a.length,c.bodyIndex,X,Z,y,w,.3))return true;
      continue;
    }
    for(const o of Cars.a)if(o!==c&&o.r&&o.f>.3&&Math.abs(y-o.y)<2.1){
      const k=typeof Coachwork!=='undefined'&&Coachwork.shapes.get(o.k),dx=X-o.x,dz=Z-o.z;
      if(Math.abs(dx*Math.cos(o.a)-dz*Math.sin(o.a))<(k?.w||.9)+w&&Math.abs(dx*Math.sin(o.a)+dz*Math.cos(o.a))<(k?.L||2.2)+w)return true;
    }
  }
  return false;
}
function updateCars(dt, P, py) {
  Parked.update(dt, P); eyeSync(); StreetLights.draw(P,dt); const demand=Flow.density(P); const night = U.night.value, want = (Dev.traffic === false ? 0 : 1) * (Miss.on && Miss.on.race ? Miss.on.clear ? 0 : .35 : 1) * Math.min(Cars.n, Net.id ? 40 : 14 + 82 * clamp(demand.drive*1.65 + demand.walk*.52)) * lerp(1, .55, night) * ({ sub: .55, line: .55, ne: .75, stone: .7, twin: .75 }[hoodAt(P.x, P.z).k] || 1), near = P;
  if(TrafficKernel)Cars.a.forEach(TrafficKernel.put);
  Cars.a.forEach((c, i) => {
    try {
    let d = Math.hypot(c.x - near.x, c.z - near.z); const far = d > 235; if (c.r && (far || i >= want && (!inView(c.x, c.z) || d > 150 || Miss.on && Miss.on.clear))) c.out = 1; if (c.out && c.r) { c.f -= dt * 1.4; if (c.f <= 0 || !inView(c.x, c.z)) { c.r = null; c.out = 0; } }
    if (!c.r) { c.f = 0; c.x = 1e6; if (i < want) for (let k = 0; k < 5 && !c.r; k++) { const a = Math.random() * TAU, q = rnd(30, k<3 ? 112 : 206), x = near.x + Math.cos(a) * q, z = near.z + Math.sin(a) * q, f = k<2 ? LocalRouting.nearest(x,z,26) : roadAt(x,z,26); if (!f || f.r.busLink || !f.r.kind && f.r.c > 4 + (k > 3 ? 1 : 0) || f.r.len < (f.r.kind?12:60) || !f.r.c && !f.r.ramp && (f.s < 60 && hwDead(f.r, 0) || f.s > f.r.len - 60 && hwDead(f.r, 1)) || f.r.bfb && Math.random() < .5 || !trafOK(c.k, x, z, f.r)) continue; const p = f.r.pos(f.s); if (inView(p.x, p.z) && Math.hypot(p.x - near.x, p.z - near.z) < 75 || Math.hypot(p.x - near.x, p.z - near.z) < 26 || Cars.a.some(o => o.r && Math.abs(o.x - p.x) < 9 && Math.abs(o.z - p.z) < 9)) continue; c.r = f.r; c.roomSerial = c.heldBy = 0; c.s = f.s; c.d = oneWay(c.r) || (Math.random() < .5 ? 1 : -1); c.vm = carPace(c.r); c.v = c.vm; c.x = 1e6; c.nw = 1; } if (!c.r) { if (!c.hid) { c.hid = 1; for (const m of Cars.k[c.k]) { m.setMatrixAt(c.j, NOCAR); m.instanceMatrix.needsUpdate = true; } } return; } }
    c.hid = 0; if (c.r.c === 0 && !c.r.ramp && (c.d > 0 ? c.r.len - c.s : c.s) < 48 && hwDead(c.r, c.d > 0 ? 1 : 0)) c.out = 1; /* nobody drives into the barrier where the map stops */ if (c.s < 2 + shutEnd(c.r, 0) && c.d < 0 || c.s > c.r.len - 2 - shutEnd(c.r, 1) && c.d > 0) { if (!carryOn(c, 24, r => r.c < 6)) { if (c.r.w < 5 || c.r.c === 0) { c.s = clamp(c.s, 0, c.r.len); c.out = 1; c.vm = 0; } else { c.d *= -1; c.s = clamp(c.s, 3 + shutEnd(c.r, 0), c.r.len - 3 - shutEnd(c.r, 1)); c.turn = 1.2; } } if (!c.out) c.vm = carPace(c.r); }
    if (c.r.exits && i % 3 === 2 && c.f > .5) for (const X of c.r.exits) if (X.d === c.d && (X.s - c.s) * c.d > 0 && (X.s - c.s) * c.d < c.v * dt * 1.5 + .1 && hash2(i, X.s | 0) > .45) { c.r = X.r; c.d = X.r.ow; c.s = c.d > 0 ? 0 : X.r.len; c.vm = 9; break; }
    if (c.r.c === 0 && !c.r.ramp && (c.mt = (c.mt || 0) - dt) < 0) { c.mt = .7; const t = nearTrack(c.x, c.z, 11); c.md = t && t.d < 9 && Math.abs(LN[t.id].y(t.s) - (c.y || 0)) < 3 ? 1 : 0; } const lane = c.md ? 5.45 + (i % 2) * 1.2 : laneOf(c.r, i), side = oneWay(c.r) ? lane : c.d * lane; let go = c.vm;
    const an = c.a === undefined || c.nw ? c.r.ang(c.s) + (c.d < 0 ? Math.PI : 0) : c.a, fx = Math.sin(an), fz = Math.cos(an), ah = (x, z, w) => { const u = (x - c.x) * fx + (z - c.z) * fz, v = Math.abs((x - c.x) * fz - (z - c.z) * fx); return u > 0 && u < 14 && v < w ? u : 99; };
    if (Math.abs(py - (c.y || 0)) < 3) { const u = ah(P.x, P.z, 1.7); if (u < 99) { go = Math.max(0, (u - 3.8 - c.L6) * 1.6); if (u < 5 + c.L6 && c.v > 1 && Math.random() < dt * 1.6) Snd.play('honk'); } } if (!Game.veh && c.v < 3 && Math.abs(P.x - c.x) < 5 && Math.abs(P.z - c.z) < 5 && Math.abs(py - (c.y || 0)) < 3 && Math.hypot(P.x - c.x, P.z - c.z) < 4.2) { c.wt = (c.wt || 0) + dt; if (c.wt < 7) go = 0; } else if (c.wt) c.wt = Math.max(0, c.wt - dt * .5); /* a driver who stopped for you waits a moment */ for (const o of Cars.a) if (o !== c && o.r && Math.abs((o.y || 0) - (c.y || 0)) < 2.5) { const u = ah(o.x, o.z, 1.5); if (u < 10 + o.L6 + c.L6 && (Math.cos((o.a || 0) - an) > .2 || u < 5 && o.i < c.i)) go = Math.min(go, Math.max(0, (u - 5 - o.L6 - c.L6) * 1.8)); }
    const light=StreetLights.ahead(c.x,c.z,c.y,an,2.3+c.L6);
    if(light<20)go=Math.min(go,Math.max(0,(light-3.5)*1.25));
    for(let reach=3;reach<17;reach+=2)if(streetBusAt(c.x+fx*reach,c.z+fz*reach,c.y,1)){
      go=Math.min(go,Math.max(0,reach-4.6-c.L6));break;
    }
    for (const h of Hail.a) if (h.T) for (const q of h.T.cars) { const o = q.root.position; if (Math.abs(o.y - (c.y || 0)) > 3) continue; const L = dim(h.l).L / 2, u = Math.min(ah(o.x, o.z, 2.1), ah(o.x - Math.sin(q.root.rotation.y) * L * .9, o.z - Math.cos(q.root.rotation.y) * L * .9, 2.1), ah(o.x + Math.sin(q.root.rotation.y) * L * .9, o.z + Math.cos(q.root.rotation.y) * L * .9, 2.1)); if (u < 10) go = Math.min(go, Math.max(0, (u - 4.6) * 1.6)); }
    for (const p of Peds.a) if (p.r && p.xg && Math.abs((p.y || 0) - (c.y || 0)) < 2) { const u = ah(p.x, p.z, 1.6); if (u < 10) go = Math.min(go, Math.max(0, (u - 3.4) * 1.6)); }
    if (c.r.c && Math.sin(U.time.value * .35 + c.r.i) > .55) { const p = c.r.pos(clamp(c.s + c.d * 7, 0, c.r.len)), q = roadAt(p.x, p.z, 7, c.r.i); if (q && q.r.c <= 3 && q.r.c && q.d < q.r.w + 1.5 && q.d > q.r.w - 1.5) go = 0; }
    if (c.heldBy || c.hold && Steal.w?.car === c) c.v = go = 0; if (typeof Takeovers !== 'undefined') go = Takeovers.trafficLimit(c, go);
    if (go < .5 && c.v < .3) { c.stk = (c.stk || 0) + dt; if (c.stk > 25 && !inView(c.x, c.z)) { c.out = 1; c.stk = 0; } } else c.stk = 0; const prior={s:c.s,x:c.x,z:c.z,a:c.a,y:c.y,nw:c.nw}; c.v = damp(c.v, go, go < c.v ? 5 : 1.2, dt); c.s += c.d * c.v * dt; const p = c.r.pos(clamp(c.s, 0, c.r.len), side);
    { const o = cutAt(p.x, p.z, 1.5); if (o && !c.r.lifted(c.s) && !carries(c.r, clamp(c.s, 0, c.r.len), o)) { if (inView(c.x, c.z) && d < 160 && c.f > .1) c.out = 1; else { c.r = null; return; } } }
    const ta = c.r.ang(clamp(c.s, 0, c.r.len)) + (c.d < 0 ? Math.PI : 0); if (c.nw) { c.x = p.x; c.z = p.z; c.a = ta; c.nw = 0; } else { const ex = p.x - c.x, ez = p.z - c.z, e = Math.hypot(ex, ez), m = Math.max(c.v * 1.35, 1.6) * dt; if (e > m) { c.x += ex / e * m; c.z += ez / e * m; } else { c.x = p.x; c.z = p.z; } const hd = e > .6 && c.v > .6 ? Math.atan2(ex, ez) : ta; c.a += clamp(angDiff(c.a, hd), -2.4 * dt, 2.4 * dt); }
    const sx = Math.sin(c.a), sz = Math.cos(c.a), us = clamp(c.s, 0, c.r.len), yo = c.y === undefined || c.f <= 0 ? c.r.hs(us) : c.y, low = c.r.lifted(us), at = (x, z) => { const g = groundY(x, z, yo + .5); if (!low) return g; const h = surfY(c.r, us, x, z); return g > h + .3 && h > yo - 1 ? h : g; } /* where a road sinks away from the one beside it, they stay on their own */, ya = at(c.x + sx * 1.35, c.z + sz * 1.35), yb = at(c.x - sx * 1.35, c.z - sz * 1.35); c.y = (ya + yb) / 2;
    if(trafficBodyBlocked(c,c.x,c.z,c.a,c.y)){
      if(prior.nw){c.r=null;c.f=0;c.x=1e6;c.pitch=0;drawTrafficCar(c);return;}
      {
        Object.assign(c,prior);c.v=0;
        c.blocked=(c.blocked||0)+dt;
        if(c.blocked>15&&!inView(c.x,c.z))c.out=1;
        drawTrafficCar(c);return;
      }
    }else c.blocked=0;
    if (!c.out) c.f = Math.min(1, c.f + dt * 1.1); c.pitch = Math.atan2(ya - yb, 2.7); drawTrafficCar(c);
    } finally { TrafficKernel?.put(c,i); }
  });
}

/* ---------------- people on foot ---------------- */
/* how many people you would really meet on foot: by neighbourhood, time of day and weather */
const CROWD = { cc: 18, campus: 13, old: 11, fish: 9, south: 9, yunk: 7, west: 6, north: 6, twin: 4, stone: 3, ne: 2, ind: 1, sub: 1, line: 1 };
const Peds = { v: 12, k: 12, a: [], m: [], say: 0, want: 0, t: 0 };
function initPeds() {
  MAT.ped = limbMat(); const g1 = new Set(); for (let i = 0; i < Peds.v; i++) { const w = whois({ seed: i * 37 + 11, body: ['m','f','h','f','m','f','m','f','h','f','m','m'][i], skin: SKIN[i * 5 % 7] });
    w.top=['beanie','bun','capb','braids','fro','bob','crop','pony','side','long','short','beanie'][i];
    w.x=w.x.filter(k=>k!=='hood' && k!=='glasses');
    if(i%3===1) w.x.push('glasses');
    const L = (Peds.w = Peds.w || [], Peds.w[i] = w, 0) || [0, 1].map(l => { const g = fuse(personParts(w, l), { limb: 1, shared: false }), ph = new T3.InstancedBufferAttribute(new Float32Array(Peds.k * 3), 3); g.setAttribute('aPh', ph); const m = new T3.InstancedMesh(g, MAT.walk, Peds.k); m.frustumCulled = false; m.castShadow = !l; m.userData.ph = ph; for (let k = 0; k < Peds.k; k++) m.setMatrixAt(k, NOCAR); W.city.add(m); return m; }); Peds.m.push(L); for (let k = 0; k < Peds.k; k++) Peds.a.push({ L, k, v: i, x: 1e6, z: 0, r: null, sc: w.h * rnd(.97, 1.03), f: 0, ph: rnd(0, 6) }); } Peds.a = shuffle(Peds.a);
}
const YO = ['Yo!', 'Ay, watch it!', 'I’m WALKIN’ here!', 'Yo, my hoagie!', 'What’s ya problem?', 'Real nice.', 'Go Birds!', 'You good?', 'Jawn almost hit me!'];
/* the number wanted right here, right now */
function crowdAt(P) { const h = hoodAt(P.x, P.z).k, t = W.day, tm = t > .3 && t < .78 ? 1 : t >= .78 && t < .9 ? .65 : t >= .9 || t < .22 ? .18 : .5; let n = CROWD[h] === undefined ? 5 : CROWD[h]; if (isPark(P.x, P.z)) n = Math.min(n, 4); const q = roadAt(P.x, P.z, 40); if (q && q.r.shop && n > 2) n *= 1.25; if (!q || q.r.c === 0) n = Math.min(n, 1); if (ENTS.some(e => Math.abs(e.x - P.x) < 70 && Math.abs(e.z - P.z) < 70)) n += n < 3 ? 1.5 : 3; if (PLACES.some(p => p.h && p.dist < 70)) n += 5;
  if(q?.r.shop)n+=3;
  if(nearbyStops(P.x,P.z,45,'curb').some(st=>!st.closed))n+=4;
  if(q?.r.c && !isPark(P.x,P.z))n+=2;
  return Math.min(Peds.a.length-24, Math.round((n + (isPark(P.x,P.z)?12:94)*Math.pow(Flow.density(P).walk,1.4)) * tm * (1 - .45 * (W.wetT || 0)))); }
// A pair shares its pace until a turn or obstruction separates them.
function walkingPartner(p){
  if(p.st || p.r.kind || p.r.len<20 || Math.random()>.22)return false;
  const o=p.o<1.2?p.o+.78:p.o-.78;
  const q=p.r.pos(p.s,p.sd*(p.r.w+o));
  const other=walkRoad(q.x,q.z,p.r.i);
  if(other && other.d<other.r.w+.35 || isWater(q.x,q.z) || cutAt(q.x,q.z,.4) ||
     solidAt(q.x,q.z,.3) || walkerBlocked(q.x,q.z,p.y))return false;
  const friend=Peds.a.find(f=>!f.r&&!f.rag&&f.v!==p.v);
  if(!friend)return false;
  Object.assign(friend,{spawnId:(friend.spawnId||0)+1,r:p.r,s:p.s,d:p.d,sd:p.sd,o,
    a:p.a,sp:p.sp,x:q.x,z:q.z,y:p.y,st:0,hp:undefined,joining:false,bl:0,fl:0,
    f:0,out:0,ck:0,xg:0,age:0,gv:0,trip:null,alighted:false});
  return true;
}
function updatePeds(dt, P, vehV) {
  if ((Peds.t -= dt) < 0) { Peds.t = 1; Peds.want = crowdAt(P); } let live = 0; for (const p of Peds.a) if (p.r && !p.out) live++; let births = 0;
  for (const p of Peds.a) {
    if (p.rag) continue; /* knocked over: the body in sandbox.js has them */
    if (p.trip && p.r && Transfers.move(p,dt)) continue;
    if (!p.r) {
      if (live >= Peds.want || births > 3) continue; births++; for (let k = 0; k < 4 && !p.r; k++) { const a = Math.random() * TAU, q = rnd(p.x > 9e5 && !Peds.seen ? 10 : 24, 78), f = LocalRouting.nearest(P.x + Math.cos(a) * q, P.z + Math.sin(a) * q, 20,true); if (!f || !f.r.c || f.r.bfb || f.r.xt || f.r.len < 16) continue; const sd = Math.random() < .5 ? 1 : -1, o = f.r.kind?.32:rnd(.7, 1.9), c = f.r.pos(f.s, sd * (f.r.kind==="walk"?.26:f.r.w + o)), d = Math.hypot(c.x - P.x, c.z - P.z); const road=f.r, station=f.s;
      const cross=walkRoad(c.x,c.z,road.i);
      if (cross && cross.d<cross.r.w+.35 || isWater(c.x, c.z) || inView(c.x, c.z) && d < 34 || d < 9 || walkerBlocked(c.x,c.z,terr(c.x,c.z)) || solidAt(c.x, c.z, .3) || cutAt(c.x, c.z, .4)) continue; const h = hoodAt(c.x, c.z).k; if (CROWD[h] < 2 && Math.random() < .6) continue; Object.assign(p, { spawnId: (p.spawnId || 0) + 1, hp:undefined, bl:0, joining:false, r: road, s: station, sd, o, d: Math.random() < .5 ? 1 : -1, sp: rnd(1.05, 1.65), st: Math.random() < .14 ? 9e9 : 0, fl: 0, x: c.x, z: c.z, y: roadY(c.x, c.z, road, station), f: 0, out: 0, a: 0, ck: 0, xg: 0, age: 0 }); p.a = p.r.ang(p.s) + (p.d < 0 ? Math.PI : 0); live++;
      if(live<Peds.want && births<4 && walkingPartner(p)){live++;births++;}
    } if (!p.r) continue;
    }
    const d = Math.hypot(p.x - P.x, p.z - P.z); p.age += dt; if (d > 88 || !p.alighted && live > Peds.want + 1 && (d > 60 || !inView(p.x, p.z) && d > 16)) { if (!p.out) { p.out = 1; live--; } } if (p.out) { p.f -= dt * 1.1; if (p.f <= 0 || !inView(p.x, p.z) && d > 14) { hidePed(p); continue; } } else p.f = Math.min(1, p.f + dt * .9);
    let sp = p.st ? 0 : p.sp; if (d < 2.4 && vehV > 3 && !p.fl) { p.fl = 1.6; Peds.say = Math.random() < .6 ? pick(YO) : 0; } if (p.fl > 0) { p.fl -= dt; sp = 4; p.o = damp(p.o, 2.2, 4, dt); }
    if (!p.joining) {
      p.s += p.d * sp * dt;
      if (p.s < .8 && p.d < 0 || p.s > p.r.len-.8 && p.d > 0) walkTurn(p);
    }
    const target=walkTarget(p), q=clearWalk(p,target,dt*sp*1.5);
    if(q!==target && !p.joining)p.s=clamp(p.s-p.d*sp*dt,0,p.r.len);
    if (q===target && p.joining && Math.hypot(q.x-p.x,q.z-p.z)<.15) p.joining=false;
    if ((p.ck -= dt) < 0) { p.ck = .4; const o = cutAt(q.x, q.z, .3), t = o || p.r.K ? null : nearTrack(q.x, q.z, 5), a = o ? Math.atan2(o.ex, o.ez) : t ? t.a : 0; if (isWater(q.x, q.z) && !p.r.lifted(clamp(p.s, 0, p.r.len)) || (o && o.r !== p.r || t && t.y < 3 && t.d < 4.4) && (tight(p.r, o) /* the pavement stops here */ || Math.abs(Math.cos(p.r.ang(clamp(p.s, 0, p.r.len)) - a)) > .6)) { if (p.age < .5) { hidePed(p); continue; } p.d *= -1; p.s = clamp(p.s + p.d * 3, 0, p.r.len); if (p.bl && !p.alighted) p.out = 1; p.bl = 1; } else p.bl = 0; const x = walkRoad(p.x,p.z); p.xg = x && x.d < x.r.w - .3; }
    { const dx = q.x - P.x, dz = q.z - P.z, e = Math.hypot(dx, dz); if (e < 1.15 && vehV < 1 && q!==p) { const k = (1.15 - e) / (e || 1); const x=q.x+dx*k,z=q.z+dz*k, curb=walkRoad(x,z);
      if ((!curb || curb.d>curb.r.w+.22) && !solidAt(x,z,.3)) {q.x=x; q.z=z;}
      if (!p.st) p.o = clamp(p.o + (p.o > 1.2 ? 1 : -1) * dt * 2, .5, 2.1); } }
    if(q!==p && p.r.kind && solidAt(q.x,q.z,.23)) {
      p.joining=false; p.d*=-1; p.s=clamp(p.s+p.d*.65,0,p.r.len);
      if(p.bl && !p.alighted) p.out=1;
      p.bl=1;
      continue;
    }
    const ex = q.x - p.x, ez = q.z - p.z, e = Math.hypot(ex, ez), mv = Math.min(e, Math.max(sp * 1.5, .9) * dt); if (e > 1e-4) { p.x += ex / e * mv; p.z += ez / e * mv; } const v = mv / Math.max(dt, .001), face = v > .25 ? Math.atan2(ex, ez) : p.st ? (d < 5 ? Math.atan2(P.x - p.x, P.z - p.z) : p.r.ang(clamp(p.s, 0, p.r.len)) + (p.sd > 0 ? -1 : 1) * Math.PI / 2) : p.a; p.a += clamp(angDiff(p.a, face), -5 * dt, 5 * dt); p.y = groundY(p.x, p.z, p.y + .3); p.gv = damp(p.gv || 0, v / 1.45, 8, dt);
    drawStreetPed(p);
  }
  Peds.seen = 1;
  showStreetPools();
}
function drawStreetPed(p) {
  _e.set(0, p.a, 0); _q.setFromEuler(_e); _m.compose(_p.set(p.x, p.y + .04, p.z), _q, _s.setScalar(p.sc)); const h = Math.hypot(p.x - EYE.p.x, p.z - EYE.p.z) < 24 ? 0 : 1; if (h !== p.h) { p.L[1 - h].setMatrixAt(p.k, NOCAR); p.L[1 - h].instanceMatrix.needsUpdate = true; p.h = h; } const m = p.L[h], A = m.userData.ph.array, j = p.k * 3; m.setMatrixAt(p.k, _m); m.instanceMatrix.needsUpdate = true; A[j] = p.ph; A[j + 1] = Math.min(1.7, p.gv); A[j + 2] = clamp(p.f); m.userData.ph.needsUpdate = true;
}
function showStreetPools() {
  for (const L of Peds.m) for (const m of L) m.visible = anyLive(m); for (const k in Cars.k) for (const m of Cars.k[k]) m.visible = anyLive(m);
}
/* a pool with nobody in it, or only people and cars behind you and too far off to throw a shadow into view, should not be drawn at all */
const anyLive = m => { const a = m.instanceMatrix.array; for (let i = 5; i < a.length; i += 16) if (a[i] && inView(a[i + 7], a[i + 9], 38)) return true; return false; };
function hidePed(p) { p.trip=null; p.alighted=false; p.r = null; p.x = 1e6; p.out = 0; p.f = 0; p.h = -1; for (const m of p.L) { m.setMatrixAt(p.k, NOCAR); m.instanceMatrix.needsUpdate = true; } }

