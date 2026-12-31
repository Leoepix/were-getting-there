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
const carPaint = c => { const p = [CARC[c % 8]]; return s => s === 0 ? p : [carCol(s)[0]]; /* and no glow: it is parked */ };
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
/* A pool of people or cars keeps a place for each, but only those in use are handed to the graphics card. Everyone else
   works with setMatrixAt and setColorAt as usual: these write to the full list, and packPool copies the live ones to the front. */
function poolMesh(g, mat, n) {
  const m = new T3.InstancedMesh(g, mat, n), src = new Float32Array(n * 16), col = new Float32Array(n * 3).fill(1);
  m.instanceColor = null; m.count = 0; m.frustumCulled = false; m.userData.src = src; m.userData.col = col;
  m.setMatrixAt = (i, q) => { q.toArray(src, i * 16); }; m.getMatrixAt = (i, q) => { q.fromArray(src, i * 16); };
  m.setColorAt = (i, c) => { if (!m.instanceColor) m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); c.toArray(col, i * 3); };
  m.getColorAt = (i, c) => { c.fromArray(col, i * 3); };
  return m;
}
/* full: the per-place values that go with each one (fade, or phase, stride and fade) */
function packPool(m, attr, full, k) {
  const { src, col } = m.userData, to = m.instanceMatrix.array, A = attr.array, C = m.instanceColor && m.instanceColor.array; let n = 0;
  for (let i = 0; i < src.length / 16; i++) {
    const o = i * 16; if (!src[o + 5] || !inView(src[o + 12], src[o + 14], 38)) continue;
    for (let j = 0; j < 16; j++) to[n * 16 + j] = src[o + j];
    for (let j = 0; j < k; j++) A[n * k + j] = full[i * k + j];
    if (C) for (let j = 0; j < 3; j++) C[n * 3 + j] = col[i * 3 + j];
    n++;
  }
  m.visible = n > 0; m.count = n; if (!n) return;
  for (const [a, w] of [[m.instanceMatrix, 16], [attr, k], [m.instanceColor, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; }
}
/* close-up models only for the nearest few, however full the street is */
function nearest(a, most, far) {
  const d = []; for (const o of a) if (o.r) { const q = Math.hypot(o.x - EYE.p.x, o.z - EYE.p.z); if (q < far) d.push(q); }
  return d.length <= most ? far : d.sort((x, y) => x - y)[most];
}
const Cars = { n: 360, close: 46, a: [], k: {}, jam: 0 };
function initTraffic() {
  const cnt = {}; for (let i = 0; i < Cars.n; i++) { const t6 = TRAFN.find(q => q[0] === i), k = t6 ? t6[1] : i === 13 ? 'coupe' : i === 27 ? 'lux' : i === 34 ? 'classic' : CARK[i % CARK.length]; Cars.a.push({ L6: carLong[k] || 0, r: null, s: 0, d: 1, v: 0, x: 1e6, z: 0, k, j: cnt[k] = (cnt[k] === undefined ? -1 : cnt[k]) + 1, i, f: 0 }); }
  const mat = Cars.mat = paintMat({ roughness: .32, metalness: .35 }), g0 = mat.onBeforeCompile; mat.onBeforeCompile = s => { g0(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFd;varying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade=aFd;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + DITHER); };
  for (const k in cnt) { const n = cnt[k] + 1; Cars.k[k] = [0, 1].map(l => { const g = (CGEO[k+'_traffic']||CGEO[k])[l].clone(); g.userData = {}; const fd = new T3.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aFd', fd); const m = poolMesh(g, mat, n); m.castShadow = !l; m.userData.fd = fd; m.userData.full = new Float32Array(n); for (let i = 0; i < n; i++) m.setMatrixAt(i, _m.makeScale(0, 0, 0)); W.city.add(m); return m; }); } for (const c of Cars.a) { const paint = C(pick(CARC)); for (const m of Cars.k[c.k]) m.setColorAt(c.j, paint); }
}
const ahead9 = (c, o) => (o.x - c.x) * Math.sin(c.a) + (o.z - c.z) * Math.cos(c.a) > 3.6;
const NOCAR = new T3.Matrix4().makeScale(0, 0, 0);
function drawTrafficCar(c) {
  _e.set(c.pitch, c.a + Math.PI, 0, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(c.x, c.y + .05, c.z), _q, _s.setScalar(1)); const d = Math.hypot(c.x - EYE.p.x, c.z - EYE.p.z); const L = Cars.k[c.k], h = d < Cars.close ? 0 : 1; L[h].setMatrixAt(c.j, _m); L[1 - h].setMatrixAt(c.j, NOCAR); L[h].userData.full[c.j] = clamp(c.f);
}
// Recheck the actual interpolated body, including the ends of long cars. Returns what is in the way.
// Two bodies that already touch may always move apart.
function trafficBodyBlocked(c,x,z,a,y,solids=true,from=c){
  const shape=typeof Coachwork!=='undefined'&&Coachwork.shapes.get(c.k),w=shape?.w||.9,L=shape?.L||2.2;
  const fx=Math.sin(a),fz=Math.cos(a),N=Math.max(1,Math.ceil(2*(L-w)/1.5));
  const apart=o=>Math.hypot(x-o.x,z-o.z)>Math.hypot(from.x-o.x,from.z-o.z)+1e-4 && c.f>.05;
  const around=[], bus=Around.busWithin(x,z,16)&&!(c.way&&BusForce.parting(c,x,z,from));
  // Easing past somebody means past whoever stands across or beside it, never into the back of its own queue.
  const mine=o=>Math.cos(o.a-a)>.7&&(o.x-x)*fx+(o.z-z)*fz>2.2;
  const ghost=Traffic.eases(c);
  Around.visit(x,z,8,o=>{if(o!==c&&o.f>.3&&Math.abs(y-o.y)<2.1&&(!ghost||mine(o)))around.push(o);});
  if(typeof Force!=='undefined')for(const o of Force.cars())if(Math.abs(o.x-x)<8&&Math.abs(o.z-z)<8&&Math.abs(y-o.y)<2.1)around.push(o);
  const wide=typeof Bump!=='undefined'?Bump:null;if(wide)around.push(...wide.others(x,z,y)); // tanks, mission cars, what players drive
  for(let i=0;i<=N;i++){
    const t=lerp(-L+w,L-w,i/N),X=x+fx*t,Z=z+fz*t;
    // Already closer to a bus than anyone likes: only the bodies themselves count, or neither could ever leave.
    if(bus&&!ghost&&streetBusAt(X,Z,y,from!==c&&streetBusAt(from.x+Math.sin(from.a)*t,from.z+Math.cos(from.a)*t,y,w+.3)?w-.25:w+.3))return {bus:true};
    if(solids&&collide({x:X,z:Z,y:y+.65},w))return {wall:true};
    for(const o of around){
      const k=o.L?o:wide&&o.m&&!o.r?o.swat?{w:1.25,L:3}:{w:1.02,L:2.4}:typeof Coachwork!=='undefined'&&Coachwork.shapes.get(o.k),dx=X-o.x,dz=Z-o.z;
      // Two cars squeeze past each other on a street barely wide enough.
      const tight=Math.cos(o.a-a)<-.8&&c.r&&c.r.w<3.4?.55:1;
      if(Math.abs(dx*Math.cos(o.a)-dz*Math.sin(o.a))<((k?.w||.9)+w)*tight&&Math.abs(dx*Math.sin(o.a)+dz*Math.cos(o.a))<(k?.L||2.2)+w&&!apart(o))return {car:o};
    }
  }
  return null;
}
/* Pause > Crowds and traffic. x is what the player reads; the city is tuned for High, so that is the 1 everything else is measured from. */
const DENSITY = { vlow: { n: 'Very low', x: .5 }, low: { n: 'Low', x: 1 }, med: { n: 'Medium', x: 1.5 }, high: { n: 'High', x: 2 }, vhigh: { n: 'Very high', x: 3 }, mega: { n: 'Mega', x: 3, crowd: 1 } }; // mega: the cars of Very high, the people below
const Traffic = {
  /* How many people Mega puts where High would have n. Quiet places gain the most: 10 become 25, 300 become 550. */
  mega: n => n > 0 ? 3.08 * Math.pow(n, .909) : 0,
  density: () => (DENSITY[Game.save?.density] || DENSITY.high).x / DENSITY.high.x,
  scale() { return ({ lite: .4, phone: .45, low: .6 }[typeof Gfx === 'undefined' ? '' : Gfx.lv] || 1) * this.density(); },
  /* Cars wait for each other and never pass through one another. A jam that holds up a bus for a minute is blown up by it (bus-force.js); others go once nobody looks.
     The same in a room: everybody there sees these cars. */
  eases: () => false,
  /* room to the next light's line from a spot. A car set down there starts slowly enough to stop for it. */ toLight(r, s, d) { const e = r.c && Junctions.next(r, s, d); return e && e.n.J ? (d > 0 ? e.a - s : s - e.b) - 3 : 99; },
  inBox(r, s) { const e = r.c && Junctions.next(r, s, 1); return !!e && s > e.a - 2 && s < e.b + 2; },
  /* Nose to nose: whoever can, backs up. If neither can, one eases past at a crawl instead of shutting the street. */
  blocked(c, by, dt) {
    c.blocked = (c.blocked || 0) + dt; const o = by.car;
    if (c.back > 0) { c.back = 0; if (o) o.back = Math.max(o.back || 0, 1.2); }
    /* A knot: they back up, meet again, and those behind close up, so nobody ever gets out. After a while one of them is gone, but not right before the player's eyes. */
    if (o && !(ahead9(c, o) && Math.cos(o.a - c.a) > .7)) { const now = U.time.value; if (!(now - c.kt < 4) || Math.hypot(c.x - c.kx, c.z - c.kz) > 5) { c.kn = 0; c.kx = c.x; c.kz = c.z; } else c.kn += now - c.kt; c.kt = now; if (c.kn > 14 && (!inView(c.x, c.z) || Math.hypot(c.x - Game.P.x, c.z - Game.P.z) > 25)) { c.kn = 0; c.out = 1; } }
    const ahead = o ? (o.x - c.x) * Math.sin(c.a) + (o.z - c.z) * Math.cos(c.a) : 0, same = o ? Math.cos(o.a - c.a) : 1;
    /* side by side into one lane: whoever is further back, or the one still turning, gives way */ const beside = o && same >= .5 && ahead < 3.6 && c.blocked > 3 && (c.bend ? !o.bend || ahead > 0 : !o.bend && ahead > 0);
    if (o && c.blocked > 1.5 && o.v < .3 && !(o.back > 0) && (same < .5 && c.i > o.i || beside)) { c.back = 1.6; return; }
    /* touching the one in front is only a queue */ const queue = o && same > .7 && ahead > 0;
    if (c.blocked > (by.wall ? 5 : queue ? 40 : 6) && !by.bus) { if (by.wall) { if (!inView(c.x, c.z)) c.out = 1; else if (!oneWay(c.r) && c.r.c) { /* something stands on the street here: turn round */ c.d *= -1; c.bend = c.plan = c.nx = null; c.turn = 1.2; } if (c.r.kind && (c.r.walls = (c.r.walls || 0) + 1) > 1) c.r.gone = 1; } c.blocked = 0; }
    else if (c.blocked > 75 && !inView(c.x, c.z)) c.out = 1;
  },
  /* Backing up and driving straight back in helps nobody. After making room a car stands still for a moment, and the third time on the same
     spot within half a minute it eases past whatever it is instead. */
  again(c) {
    if (!(c.back > 0)) { if (c.bk) { c.bk = 0; c.rest = 1.4 * c.bn; } return; } if (c.bk) return; const now = U.time.value;
    if (!(now - c.bt < 30) || Math.hypot(c.x - c.bx, c.z - c.bz) > 12) { c.bn = 0; c.bx = c.x; c.bz = c.z; } c.bt = now;
    if (++c.bn > 2) { c.back = c.rest = 0; c.bn = 1; c.rest = 7; } else c.bk = 1;
  },
  /* somebody was in the way of a car that could not stop */
  strike(c) {
    if (c.v < 2.6 || c.f < .6 || typeof Folk === 'undefined') return; const sn = Math.sin(c.a), cs = Math.cos(c.a);
    for (const p of Around.crossing) {
      if (!p.r || p.rag || p.remote || Math.abs(p.y - c.y) > 1.7) continue; const x = p.x - c.x, z = p.z - c.z;
      const ahead = x * sn + z * cs; // only the nose knocks people down, not the side of a car pulling away past them
      if (Math.abs(x * cs - z * sn) > 1.05 || ahead < 1.3 + c.L6 || ahead > 2.6 + c.L6) continue;
      const D = V3(sn, .28, cs); if (Math.hypot(p.x - EYE.p.x, p.z - EYE.p.z) < 60) Snd.play('hit');
      if (p.dare) { Dare.splat(p, c.v, D); Folk.fall(p, D, c.v * 1.1, 1, undefined, true); c.v *= .85; return; }
      Impact.hit(p.x, p.y, p.z, 'chest', c.v * 6, D); Folk.fall(p, D, c.v * .95, 0); c.v *= .5; return;
    }
  }
};
function updateCars(dt, P, py) {
  Parked.update(dt, P); eyeSync(); StreetLights.draw(P,dt); const demand=Flow.density(P); const want = (Dev.traffic === false ? 0 : 1) * (Miss.on && Miss.on.race ? Miss.on.clear ? 0 : .35 : 1) * Math.min(Cars.n, Net.id ? 40 : (22 + 218 * clamp(demand.drive*1.65 + demand.walk*.52)) * Traffic.scale()) * Hours.drive(W.day, (r => r && r.r.c === 0 && r.d < 14)(roadAt(P.x, P.z, 16))) * ({ sub: .55, line: .55, ne: .75, stone: .7, twin: .75 }[hoodAt(P.x, P.z).k] || 1), near = P;
  Around.build(); const quick = Net.id || want < 1 || Miss.on && Miss.on.clear;
  Cars.a.forEach((c, i) => {
    try {
    let d = Math.hypot(c.x - near.x, c.z - near.z); const far = d > 235; /* one too many: it drives on until it is out of the way, and only then goes */ if (c.r && (far || i >= want && (quick ? !inView(c.x, c.z) || d > 150 || want < 1 : d > 190 || d > 110 && !inView(c.x, c.z)))) c.out = 1; if (c.out && c.r) { c.f -= dt * 1.4; if (c.f <= 0 || !inView(c.x, c.z)) { c.r = null; c.out = 0; } }
    if (!c.r) { c.f = 0; c.x = 1e6; if (i < want) for (let k = 0; k < 5 && !c.r; k++) { const a = Math.random() * TAU, q = rnd(30, k<3 ? 112 : 206), x = near.x + Math.cos(a) * q, z = near.z + Math.sin(a) * q, f = k<2 ? LocalRouting.nearest(x,z,26) : roadAt(x,z,26); if (!f || f.r.busLink || !f.r.kind && f.r.c > 4 + (k > 3 ? 1 : 0) || f.r.len < (f.r.kind?12:60) || !f.r.c && !f.r.ramp && (f.s < 60 && hwDead(f.r, 0) || f.s > f.r.len - 60 && hwDead(f.r, 1)) || f.r.bfb && Math.random() < .5 || !trafOK(c.k, x, z, f.r) || Live.on && !Live.street(f.r, f.s)) continue; const p = f.r.pos(f.s); if (inView(p.x, p.z) && Math.hypot(p.x - near.x, p.z - near.z) < 105 || Math.hypot(p.x - near.x, p.z - near.z) < 26 || Around.visit(p.x, p.z, 9, () => true) || Traffic.inBox(f.r, f.s) || Math.min(Traffic.toLight(f.r, f.s, 1), Traffic.toLight(f.r, f.s, -1)) < 1.5) continue; c.r = f.r; c.roomSerial = c.heldBy = 0; c.s = f.s; c.d = oneWay(c.r) || (Math.random() < .5 ? 1 : -1); c.vm = carPace(c.r); c.v = Math.min(c.vm, Math.sqrt(6 * Traffic.toLight(c.r, c.s, c.d))); c.nx = c.box = c.plan = c.bend = c.way = null; c.push = c.gave = c.urge = c.pull = c.over = 0; c.easy = 0; c.ghost = c.back = c.blocked = c.stk = 0; c.x = 1e6; c.nw = 1; c.fresh = p; Around.add({ ...c, x: p.x, z: p.z, y: 0, r: c.r, f: 1 }); } if (!c.r) { if (!c.hid) { c.hid = 1; for (const m of Cars.k[c.k]) { m.setMatrixAt(c.j, NOCAR); m.instanceMatrix.needsUpdate = true; } } return; } }
    c.hid = 0; Corner.tick(c); if (c.r.c === 0 && !c.r.ramp && (c.d > 0 ? c.r.len - c.s : c.s) < 48 && hwDead(c.r, c.d > 0 ? 1 : 0)) c.out = 1; /* nobody drives into the barrier where the map stops */ if (!c.bend && (c.s < 2 + shutEnd(c.r, 0) && c.d < 0 || c.s > c.r.len - 2 - shutEnd(c.r, 1) && c.d > 0)) { if (!RightOfWay.turned(c) && !carryOn(c, 24, r => r.c < 6)) { if (c.r.c === 0 || (c.r.w < 5 || oneWay(c.r)) && !(inView(c.x, c.z) && d < 90 && !oneWay(c.r))) { c.s = clamp(c.s, 0, c.r.len); c.out = 1; c.vm = 0; } else { c.d *= -1; c.s = clamp(c.s, 3 + shutEnd(c.r, 0), c.r.len - 3 - shutEnd(c.r, 1)); c.turn = 1.2; } } if (!c.out) c.vm = carPace(c.r); }
    if (c.r.exits && i % 3 === 2 && c.f > .5) for (const X of c.r.exits) if (X.d === c.d && (X.s - c.s) * c.d > 0 && (X.s - c.s) * c.d < c.v * dt * 1.5 + .1 && hash2(i, X.s | 0) > .45) { c.r = X.r; c.d = X.r.ow; c.s = c.d > 0 ? 0 : X.r.len; c.vm = 9; break; }
    if (c.r.c === 0 && !c.r.ramp && (c.mt = (c.mt || 0) - dt) < 0) { c.mt = .7; const t = nearTrack(c.x, c.z, 11); c.md = t && t.d < 9 && Math.abs(LN[t.id].y(t.s) - (c.y || 0)) < 3 ? 1 : 0; } const lane = c.md ? 5.45 + (i % 2) * 1.2 : laneOf(c.r, i), side = oneWay(c.r) ? lane : c.d * (lane + (c.pull || 0)); let go = c.vm;
    const an = c.a === undefined || c.nw ? c.r.ang(c.s) + (c.d < 0 ? Math.PI : 0) : c.a, fx = Math.sin(an), fz = Math.cos(an), ah = (x, z, w) => { const u = (x - c.x) * fx + (z - c.z) * fz, v = Math.abs((x - c.x) * fz - (z - c.z) * fx); return u > 0 && u < 14 && v < w ? u : 99; };
    if (Math.abs(py - (c.y || 0)) < 3) { const u = ah(P.x, P.z, 1.7); if (u < 99) { const V = Game.veh, gap = V ? 3.2 + (V.T ? dim(V.T.line).L / 2 : V.L || 2.3) : 3.8; /* what you drive has a length too: without it they shove a standing bus along */ go = Math.max(0, (u - gap - c.L6) * 1.6); if (u < gap + 1.2 + c.L6 && c.v > 1 && Math.random() < dt * 1.6) Snd.play('honk'); } } if (!Game.veh && c.v < 3 && Math.abs(P.x - c.x) < 5 && Math.abs(P.z - c.z) < 5 && Math.abs(py - (c.y || 0)) < 3 && Math.hypot(P.x - c.x, P.z - c.z) < 4.2) { c.wt = (c.wt || 0) + dt; if (c.wt < 7) go = 0; } else if (c.wt) c.wt = Math.max(0, c.wt - dt * .5); /* a driver who stopped for you waits a moment */
    go = Corner.speed(c, RightOfWay.speed(c, go, an, dt));
    if (typeof BusForce !== 'undefined') go = BusForce.give(c, go, an); // room for a bus to turn
    if (typeof Sirens !== 'undefined') go = Force.brake(c, Sirens.give(c, go, an, lane, dt), an); // and for the police
    if (Around.busWithin(c.x, c.z, 34)) for (let reach = 3; reach < 17; reach += 2) if (streetBusAt(c.x + fx * reach, c.z + fz * reach, c.y, 1)) { go = Math.min(go, RightOfWay.brake(reach - 4.4 - c.L6)); break; }
    let foot = 99; for (const p of Around.crossing) if (!p.dare /* nobody sees them coming */ && Math.abs((p.y || 0) - (c.y || 0)) < 2 && Math.abs(p.x - c.x) < 16 && Math.abs(p.z - c.z) < 16) { /* where they are, and where they will be in a second */ const w = p.r && !p.cross ? 1.1 * (p.gv || 0) : 0; foot = Math.min(foot, ah(p.x, p.z, 1.6), ah(p.x + Math.sin(p.a) * w, p.z + Math.cos(p.a) * w, 1.5)); }
    /* a driver who has waited a while for someone who isn't getting out of the way rolls up to them at walking pace. On your own that is as far as it goes, until half a minute is up (fed-up.js) */
    if (foot < 14) { c.wp = c.v < .3 ? (c.wp || 0) + dt : c.wp || 0; go = Math.min(go, c.wp > 4 && foot > 3.1 + c.L6 ? 1.5 : RightOfWay.brake(foot - 3.6 - c.L6)); if (c.wp > 10 && (c.wave = (c.wave || 0) - dt) < 0) { c.wave = 1.5; Foot.shoo(c, c.wp > 22); } } else c.wp = 0;
    /* asked to make room, by a bus or by a car nose to nose with this one */
    Traffic.again(c); if (c.back > 0) { c.back -= dt; go = -2.4; } else if (c.rest > 0 && !(c.push > 0)) { c.rest -= dt; go = Math.min(go, 0); } else if (c.push > 0) { c.push -= dt; if (foot > 4 + c.L6) go = 2.4; } if (c.ghost > 0) { c.ghost -= dt; if (!c.atRed) go = Math.max(go, 2); }
    if (go < .5 && foot > 5 && (c.stk > 30 || c.creep > U.time.value)) go = Math.max(go, RightOfWay.creep(c, an, dt));
    if (c.heldBy || c.hold && Steal.w?.car === c) c.v = go = 0; if (typeof Takeovers !== 'undefined') go = Takeovers.trafficLimit(c, go); if (typeof FedUp !== 'undefined') go = FedUp.car(c, go, dt); // half a minute in their way is enough
    if (Math.abs(go) < .5 && c.v < .3) { c.stk = (c.stk || 0) + dt; if (c.stk > (c.box ? 45 : 125) && (!inView(c.x, c.z) || c.box && d > 90)) { c.out = 1; c.stk = 0; } } else c.stk = 0; const prior={s:c.s,x:c.x,z:c.z,a:c.a,y:c.y,nw:c.nw}, bent=c.bend&&c.bend.g; c.v = go < c.v ? Math.max(go, c.v - 13 * dt) : damp(c.v, go, 1.2, dt); let p; if (c.bend) p = Corner.move(c, dt); else { c.s = Math.max(0, c.s + c.d * c.v * dt); p = Corner.follow(c.r, clamp(c.s, 0, c.r.len), side, c.d); }
    { const o = cutAt(p.x, p.z, 1.5); if (o && !c.r.lifted(c.s) && !carries(c.r, clamp(c.s, 0, c.r.len), o)) { if (inView(c.x, c.z) && d < 160 && c.f > .1) c.out = 1; else { c.r = null; return; } } }
    const ta = p.a; if (c.nw) { c.x = p.x; c.z = p.z; c.a = ta; c.nw = 0; } else if (c.bend) { c.x = p.x; c.z = p.z; c.a += clamp(angDiff(c.a, p.a), -4 * dt, 4 * dt); } else if (Math.abs(angDiff(c.a, ta)) < .8) { const hd = Corner.ease(c, p, dt); const w = Corner.yaw(c) * dt; c.a += clamp(angDiff(c.a, hd) * Math.min(1, 7 * dt), -w, w); } else { const ex = p.x - c.x, ez = p.z - c.z, e = Math.hypot(ex, ez), m = Math.max(Math.abs(c.v) * 1.35, 1.6) * dt; if (e > m) { c.x += ex / e * m; c.z += ez / e * m; } else { c.x = p.x; c.z = p.z; } const hd = e > .6 && c.v > .6 ? Math.atan2(ex, ez) : ta; c.a += clamp(angDiff(c.a, hd), -2.4 * dt, 2.4 * dt); }
    const sx = Math.sin(c.a), sz = Math.cos(c.a), us = clamp(c.s, 0, c.r.len), yo = c.y === undefined || c.f <= 0 ? c.r.hs(us) : c.y, low = c.r.lifted(us), at = (x, z) => { const g = groundY(x, z, yo + .5); if (!low) return g; const h = surfY(c.r, us, x, z); return g > h + .3 && h > yo - 1 ? h : g; } /* where a road sinks away from the one beside it, they stay on their own */, ya = at(c.x + sx * 1.35, c.z + sz * 1.35), yb = at(c.x - sx * 1.35, c.z - sz * 1.35); c.y = (ya + yb) / 2;
    const stop = trafficBodyBlocked(c, c.x, c.z, c.a, c.y, prior.nw || d < 70, prior.nw ? c : prior);
    if (stop) {
      if (prior.nw) { c.r = null; c.f = 0; c.x = 1e6; c.pitch = 0; drawTrafficCar(c); return; }
      Object.assign(c, prior); if (c.bend) { c.bend.g = bent; if (stop.wall) Corner.leave(c); } if (stop.car && c.v > 1.5 && Force.cars().includes(stop.car)) Force.smash(c, stop.car, c.v, d); c.v = 0; Traffic.blocked(c, stop, dt); drawTrafficCar(c); return;
    } c.blocked = 0; Traffic.strike(c);
    if (!c.out) c.f = Math.min(1, c.f + dt * 1.1); c.pitch = Math.atan2(ya - yb, 2.7); drawTrafficCar(c);
    } finally { /* one car's trouble never stops the rest */ }
  });
}

/* ---------------- people on foot ---------------- */
/* how many people you would really meet on foot: by neighbourhood, time of day and weather */
const CROWD = { cc: 18, campus: 13, old: 11, fish: 9, south: 9, yunk: 7, west: 6, north: 6, twin: 4, stone: 3, ne: 2, ind: 1, sub: 1, line: 1 };
const Peds = { v: 12, k: 62, span: 1, close: 24, a: [], m: [], say: 0, want: 0, t: 0 };
function initPeds() {
  if (Live.want) { Peds.k = Live.POOL; Peds.span = Live.SPAN; } // longer streets, more people
  MAT.ped = limbMat(); const g1 = new Set(); for (let i = 0; i < Peds.v; i++) { const w = whois({ seed: i * 37 + 11, body: ['m','f','h','f','m','f','m','f','h','f','m','m'][i], skin: SKIN[i * 5 % 7], girth: [0, .5, 0, .8, .3, 0, 1, 0, .2, .6, 0, .7][i], pear: [0, .5, 0, 1, 0, 0, 0, 0, .5, .5, 0, .5][i] });
    w.top=['beanie','bun','capb','braids','fro','bob','crop','pony','side','long','short','beanie'][i];
    w.x=w.x.filter(k=>k!=='hood' && k!=='glasses');
    if(i%3===1) w.x.push('glasses');
    if(i===7) w.x.push('pin');
    const L = (Peds.w = Peds.w || [], Peds.w[i] = w, 0) || [0, 1].map(l => { const g = fuse(personParts(w, l), { limb: 1, shared: false }), ph = new T3.InstancedBufferAttribute(new Float32Array(Peds.k * 3), 3); g.setAttribute('aPh', ph); const m = poolMesh(g, MAT.walk, Peds.k); m.castShadow = !l; m.userData.ph = ph; m.userData.full = new Float32Array(Peds.k * 3); for (let k = 0; k < Peds.k; k++) m.setMatrixAt(k, NOCAR); W.city.add(m); return m; }); Peds.m.push(L); for (let k = 0; k < Peds.k; k++) Peds.a.push({ L, k, v: i, wide: Build.hand(w), x: 1e6, z: 0, r: null, sc: w.h * rnd(.97, 1.03), f: 0, ph: rnd(0, 6) }); } Peds.a = shuffle(Peds.a);
}
const YO = ['Yo!', 'Ay, watch it!', 'I’m WALKIN’ here!', 'Yo, my hoagie!', 'What’s ya problem?', 'Real nice.', 'Go Birds!', 'You good?', 'Jawn almost hit me!'];
/* the number wanted right here, right now */
function crowdAt(P) { const h = hoodAt(P.x, P.z).k, tm = Hours.walk(W.day, h); let n = CROWD[h] === undefined ? 5 : CROWD[h]; const lawn = isPark(P.x, P.z) && !/^(cc|campus|old)$/.test(h); /* a square in Center City is as busy as its streets */ if (lawn) n = Math.min(n, 4); const q = roadAt(P.x, P.z, 40); if (q && q.r.shop && n > 2) n *= 1.25; if ((!q || q.r.c === 0) && h !== 'cc') n = Math.min(n, 1); if (ENTS.some(e => Math.abs(e.x - P.x) < 70 && Math.abs(e.z - P.z) < 70)) n += n < 3 ? 1.5 : 3; if (PLACES.some(p => p.h && p.dist < 70)) n += 5;
  if(q?.r.shop)n+=3;
  if(nearbyStops(P.x,P.z,45,'curb').some(st=>!st.closed))n+=4;
  if(q?.r.c && !lawn)n+=2;
  const mega = DENSITY[Game.save?.density]?.crowd, people = (n + (lawn?12:94)*Math.pow(Flow.density(P).walk,1.4)) * 3 * Traffic.scale() / (mega ? Traffic.density() : 1) * tm * (1 - .45 * (W.wetT || 0));
  return Math.min((Net.id ? 12 * Peds.v : Peds.a.length)-24, Math.round((mega ? Traffic.mega(people) : people) * (Live.want ? Live.MORE : 1))); }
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
    a:p.a,sp:p.sp,x:q.x,z:q.z,y:p.y,st:0,hp:undefined,joining:false,cross:null,go:0,bl:0,fl:0,
    f:0,out:0,ck:0,xg:0,age:0,gv:0,trip:null,alighted:false});
  return true;
}
let beat = 0;
/* people and cars nobody can see take a step every third (or second) frame, that much longer */
function updatePeds(step, P, vehV) {
  let dt = step; beat++;
  if (RoomTraffic.local) Around.build();
  if ((Peds.t -= dt) < 0) { Peds.t = 1; Peds.want = crowdAt(P); } let live = 0; for (const p of Peds.a) if (p.r && !p.out) live++; let births = 0;
  for (const p of Peds.a) {
    if (p.rag) continue; /* knocked over: the body in sandbox.js has them */
    if (p.r) { const hid = !inView(p.x, p.z, 5) && Math.abs(p.x - P.x) + Math.abs(p.z - P.z) > 18; p.lag = (p.lag || 0) + step; if (hid && (beat + p.k) % 3 && p.lag < .15) continue; dt = Math.min(p.lag, .2); p.lag = 0; } else dt = step;
    if (Net.id && p.k >= 12) { if (p.r) hidePed(p); continue; } /* a room knows twelve of each */
    if (p.act && p.r && p.act(p, dt)) continue; // in the middle of something (street-drama.js)
    if (p.trip && p.r && Transfers.move(p,dt)) continue;
    if (!p.r) {
      if (live >= Peds.want || births > (Live.want ? 15 : 7)) continue; births++; for (let k = 0; k < 4 && !p.r; k++) { const a = Math.random() * TAU, q = rnd(p.x > 9e5 && !Peds.seen ? 10 : 24, 78 * Peds.span), f = LocalRouting.nearest(P.x + Math.cos(a) * q, P.z + Math.sin(a) * q, 20,true); if (!f || !f.r.c || f.r.bfb || f.r.xt || f.r.len < 16 || Live.on && !Live.street(f.r, f.s)) continue; const sd = Math.random() < .5 ? 1 : -1, o = f.r.kind?.32:rnd(.7, 1.9), c = f.r.pos(f.s, sd * (f.r.kind==="walk"?.26:f.r.w + (Live.on ? Live.out(f.r, f.s, sd) : 0) + o)), d = Math.hypot(c.x - P.x, c.z - P.z); const road=f.r, station=f.s;
      const cross=walkRoad(c.x,c.z,road.i);
      if (cross && cross.d<cross.r.w+.35 || isWater(c.x, c.z) || inView(c.x, c.z) && d < 34 || d < 9 || walkerBlocked(c.x,c.z,terr(c.x,c.z)) || solidAt(c.x, c.z, .3) || cutAt(c.x, c.z, .4)) continue; const h = hoodAt(c.x, c.z).k; if (CROWD[h] < 2 && Math.random() < .6) continue; Object.assign(p, { spawnId: (p.spawnId || 0) + 1, hp:undefined, cross:null, go:0, bl:0, joining:false, r: road, s: station, sd, o, d: Math.random() < .5 ? 1 : -1, sp: rnd(1.05, 1.65), st: Math.random() < .14 ? 9e9 : 0, fl: 0, x: c.x, z: c.z, y: roadY(c.x, c.z, road, station), f: 0, out: 0, a: 0, ck: 0, xg: 0, age: 0 }); p.a = p.r.ang(p.s) + (p.d < 0 ? Math.PI : 0); live++;
      if(live<Peds.want && births<8 && walkingPartner(p)){live++;births++;}
    } if (!p.r) continue;
    }
    const d = Math.hypot(p.x - P.x, p.z - P.z); p.age += dt; if (d > 88 * Peds.span || !p.alighted && !p.stay && !(p.flee > 0 && inView(p.x, p.z)) && live > Peds.want + 1 && (d > 60 * Peds.span || !inView(p.x, p.z) && d > 16)) { if (!p.out) { p.out = 1; live--; } } if (p.out) { p.f -= dt * 1.1; if (p.f <= 0 || !inView(p.x, p.z) && d > 14) { hidePed(p); continue; } } else p.f = Math.min(1, p.f + dt * .9);
    if (p.flee > 0) { p.fl = Math.max(p.fl, .5); if ((p.flee -= dt) <= 0) { p.run = 0; p.fear = null; } else if (p.fear) Panic.run(p, dt); } // running from something (panic.js) until they are out of the picture: past 88 above
    let sp = p.st ? 0 : p.sp; if (d < 2.4 && vehV > 3 && !p.fl) { p.fl = 1.6; Peds.say = Math.random() < .6 ? pick(YO) : 0; } if (p.fl > 0) { p.fl -= dt; sp = p.run || 4; p.o = damp(p.o, 2.2, 4, dt); }
    /* wait at the kerb for the light, or for a gap where there is none */
    if (p.go > 0) { if ((p.go -= dt) <= 0) p.dare = 0; } // let across
    else if (!p.cross && !p.st && !p.via && !(p.fl > 0) && (p.look = (p.look || 0) - dt) < 0) {
      p.look = .1 + Math.random() * .06;
      const k = kerbAhead(p, sp * (dt + .16) * 1.2);
      if (k === 'turn') walkTurn(p); else p.cross = k;
    }
    if (p.cross) {
      const c = p.cross; c.t += dt;
      if (p.fl > 0) p.cross = null;
      else if (typeof Dare !== 'undefined' && Dare.go(p, c, dt)) p.cross = null;
      else if ((c.ck -= dt) < 0) { c.ck = .25 + Math.random() * .2; /* a wide street needs a brisk step to be over before the light changes */ const pace = clamp(c.len / 12, p.sp, 1.9); if (RightOfWay.walk(c.x, c.z, p.y, c.a, c.w, c.t, c.len / pace)) if (Foot.shut(p, c)) { /* a car or a bus stands across the way over: stay on the kerb, and go another way if it doesn't move */ if ((c.shut = (c.shut || 0) + .35) > 9) { p.cross = null; walkTurn(p); } } else { p.cross = null; p.go = c.len / pace + .5; p.pace = pace; } }
      if (p.cross) { if (d > 88 * Peds.span || p.out) { p.out = 1; } p.gv = damp(p.gv || 0, 0, 10, dt); p.a += clamp(angDiff(p.a, Math.atan2(c.x - p.x, c.z - p.z)), -4 * dt, 4 * dt); drawStreetPed(p); continue; }
    }
    if (!(p.fl > 0) && typeof Gates !== 'undefined' && Gates.foot(p)) { p.gv = damp(p.gv || 0, 0, 10, dt); drawStreetPed(p); continue; } // a train is coming
    if (p.go > 0 && !(p.fl > 0)) sp = p.dare ? Dare.pace(p) : Math.max(sp, p.pace);
    if (Foot.hold(p, dt) || Foot.follow(p, dt, sp)) continue; // something goes by in front of them, or they are on their way round something (on-foot.js)
    if (p.way) BusForce.follow(p); // on the way home from a takeover
    if (!p.joining) {
      p.s += p.d * sp * dt;
      if (p.s < .8 && p.d < 0 || p.s > p.r.len-.8 && p.d > 0) walkTurn(p);
    }
    const target=walkTarget(p), q=clearWalk(p,target,dt*sp*1.5);
    if(q!==target && !p.joining)p.s=clamp(p.s-p.d*sp*dt,0,p.r.len);
    if (q===target && p.joining && Math.hypot(q.x-p.x,q.z-p.z)<.15) p.joining=false;
    if ((p.ck -= dt) < 0) { p.ck = .4; const o = cutAt(q.x, q.z, .3), t = o || p.r.K ? null : nearTrack(q.x, q.z, 5), a = o ? Math.atan2(o.ex, o.ez) : t ? t.a : 0; if (isWater(q.x, q.z) && !p.r.lifted(clamp(p.s, 0, p.r.len)) || (o && o.r !== p.r || t && (Live.on ? Math.abs(LN[t.id].y(t.s) - p.y) < 2.5 : t.y < 3) && t.d < 4.4) && (tight(p.r, o) /* the pavement stops here */ || Math.abs(Math.cos(p.r.ang(clamp(p.s, 0, p.r.len)) - a)) > .6)) { if (p.age < .5) { hidePed(p); continue; } p.d *= -1; p.s = clamp(p.s + p.d * 3, 0, p.r.len); if (p.bl && !p.alighted) p.out = 1; p.bl = 1; } else p.bl = 0; const x = walkRoad(p.x,p.z); p.xg = x && x.d < x.r.w - .7; }
    { const dx = q.x - P.x, dz = q.z - P.z, e = Math.hypot(dx, dz); if (e < 1.15 && vehV < 1 && q!==p) { const k = (1.15 - e) / (e || 1); const x=q.x+dx*k,z=q.z+dz*k, curb=walkRoad(x,z);
      if ((!curb || curb.d>curb.r.w+.22) && !solidAt(x,z,.3)) {q.x=x; q.z=z;}
      if (!p.st) p.o = clamp(p.o + (p.o > 1.2 ? 1 : -1) * dt * 2, .5, 2.1); } }
    if(q!==p && p.r.kind && solidAt(q.x,q.z,.23)) {
      p.joining=false; p.d*=-1; p.s=clamp(p.s+p.d*.65,0,p.r.len);
      if(p.bl && !p.alighted) p.out=1;
      p.bl=1;
      continue;
    }
    const ex = q.x - p.x, ez = q.z - p.z, e = Math.hypot(ex, ez), mv = Math.min(e, Math.max(sp * (p.joining ? 1.08 : 1.2), .9) * dt); if (e > 1e-4) { p.x += ex / e * mv; p.z += ez / e * mv; } const v = mv / Math.max(dt, .001), face = v > .25 ? Math.atan2(ex, ez) : p.st ? (d < 5 ? Math.atan2(P.x - p.x, P.z - p.z) : p.r.ang(clamp(p.s, 0, p.r.len)) + (p.sd > 0 ? -1 : 1) * Math.PI / 2) : p.a; p.a += clamp(angDiff(p.a, face), -5 * dt, 5 * dt); p.y = groundY(p.x, p.z, p.y + .3); p.gv = damp(p.gv || 0, v / 1.45, 8, dt);
    drawStreetPed(p); Foot.tick(p, sp, dt);
  }
  Peds.seen = 1;
  showStreetPools();
}
/* the stride code of kit.js. In a room the host sends the code itself, and 5 for somebody sitting. */
const strideOf = p => p.remote ? p.gv === 5 ? -1 : p.gv : p.trip?.sit && p.trip.waiting ? -1 : p.armed ? p.armed(p) : gait(p.gv || 0);
function drawStreetPed(p) {
  _e.set(0, p.a, 0); _q.setFromEuler(_e); _m.compose(_p.set(p.x, p.y + .04, p.z), _q, _s.setScalar(p.sc)); const h = Math.hypot(p.x - EYE.p.x, p.z - EYE.p.z) < Peds.close ? 0 : 1; if (h !== p.h) { p.L[1 - h].setMatrixAt(p.k, NOCAR); p.h = h; } const m = p.L[h], A = m.userData.full, j = p.k * 3, c = strideOf(p), r = running(c); if (r !== !!p.rn) { p.rn = r; if (!p.remote) p.ph = runPhase(p.ph, r); } m.setMatrixAt(p.k, _m); A[j] = p.ph; A[j + 1] = c; A[j + 2] = clamp(p.f);
}
function showStreetPools() {
  for (const L of Peds.m) for (const m of L) packPool(m, m.userData.ph, m.userData.full, 3);
  for (const k in Cars.k) for (const m of Cars.k[k]) packPool(m, m.userData.fd, m.userData.full, 1);
  Peds.close = nearest(Peds.a, 14, 24); Cars.close = nearest(Cars.a, 14, 46);
}
function hidePed(p) { p.trip=null; p.act=null; p.armed=null; p.run=0; p.dare=0; p.way=null; p.via=null; p.fear=null; p.stay=0; p.flee=0; p.alighted=false; p.r = null; p.x = 1e6; p.out = 0; p.f = 0; p.h = -1; for (const m of p.L) { m.setMatrixAt(p.k, NOCAR); m.instanceMatrix.needsUpdate = true; } }

