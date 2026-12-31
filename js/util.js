/* util.js — math, seeded random, geometry builder, shared materials, canvas textures */
'use strict';
const T3 = THREE;
const V3 = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function hash2(a, b = 0) { let h = (a | 0) * 374761393 + (b | 0) * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
class RNG {
  constructor(seed) { this.s = (seed * 2654435761) >>> 0 || 1; }
  f() { let t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  r(a, b) { return a + (b - a) * this.f(); }
  i(a, b) { return Math.floor(this.r(a, b + 1)); }
  pick(a) { return a[Math.floor(this.f() * a.length)]; }
  chance(p) { return this.f() < p; }
}
const rnd = (a, b) => a + (b - a) * Math.random();
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const colCache = {};
const C = h => typeof h === 'object' ? h : (colCache[h] || (colCache[h] = new T3.Color(h)));

/* ---------- shared shader uniforms ---------- */
const U = {
  time: { value: 0 }, night: { value: 0 }, sky: { value: new T3.Color('#9cc4e8') }, sun: { value: V3(0, 1, 0) }, sunCol: { value: new T3.Color('#fff') },
  wet: { value: 0 }, near: { value: new T3.Vector2(500, 620) }
};

/* Vertex-colour material with a per-vertex glow channel: everything modelled by hand uses this. */
function makeVC(opts = {}) {
  const m = new T3.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .82, metalness: .02, side: T3.DoubleSide }, opts));
  m.onBeforeCompile = s => {
    s.uniforms.uNight = U.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uNight;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float gg = vGlow>=0. ? vGlow : -vGlow*uNight; totalEmissiveRadiance += (abs(vGlow+1.55)<.004?vec3(1.,.6,.24):vColor)*gg;');
  };
  return m;
}
const MAT = { vc: makeVC(), shiny: makeVC({ roughness: .3, metalness: .45 }) };

/* ---------- geometry builder ---------- */
const TPL = (() => {
  const g = {
    box: new T3.BoxGeometry(1, 1, 1), cyl6: new T3.CylinderGeometry(1, 1, 1, 6), cyl: new T3.CylinderGeometry(1, 1, 1, 12), cyl24: new T3.CylinderGeometry(1, 1, 1, 28),
    cone: new T3.ConeGeometry(1, 1, 10), cone4: new T3.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), sph: new T3.SphereGeometry(1, 14, 10), ico: new T3.IcosahedronGeometry(1, 1), ico0: new T3.IcosahedronGeometry(1, 0),
    dome: new T3.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2), torus: new T3.TorusGeometry(1, .16, 8, 22), torusT: new T3.TorusGeometry(1, .06, 6, 28)
  };
  const pr = new T3.BufferGeometry(); // unit gable prism (ridge on z)
  const p = [-.5, 0, .5, .5, 0, .5, 0, 1, .5, .5, 0, -.5, -.5, 0, -.5, 0, 1, -.5, -.5, 0, -.5, -.5, 0, .5, 0, 1, .5, -.5, 0, -.5, 0, 1, .5, 0, 1, -.5, .5, 0, .5, .5, 0, -.5, 0, 1, -.5, .5, 0, .5, 0, 1, -.5, 0, 1, .5];
  pr.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); pr.setIndex([...Array(18).keys()]); pr.computeVertexNormals(); g.prism = pr;
  const o = {};
  for (const k in g) { const q = g[k]; o[k] = { p: q.attributes.position.array, n: q.attributes.normal.array, i: q.index ? q.index.array : [...Array(q.attributes.position.count).keys()], c: q.attributes.position.count }; }
  return o;
})();
const _m = new T3.Matrix4(), _n = new T3.Matrix3(), _q = new T3.Quaternion(), _e = new T3.Euler(), _p = V3(), _s = V3(), _v = V3();
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.base = null; }
  /* add template: x,y,z centre; sx,sy,sz size/scale */
  add(t, x, y, z, sx, sy, sz, col, o = {}) {
    const T = TPL[t], k = this.p.length / 3; col = C(col);
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
    if (this.base) _m.premultiply(this.base);
    _n.getNormalMatrix(_m); const gl = o.glow || 0, j = o.jit || 0;
    for (let a = 0; a < T.c; a++) {
      _v.fromArray(T.p, a * 3).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromArray(T.n, a * 3).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      const q = j ? 1 + (hash2(a * 7 + k, 3) - .5) * j : 1; this.c.push(col.r * q, col.g * q, col.b * q); this.g.push(gl);
    }
    for (let a = 0; a < T.i.length; a++) this.i.push(T.i[a] + k);
    return this;
  }
  box(x, y, z, w, h, d, col, o) { return this.add('box', x, y, z, w, h, d, col, o); }
  /* box resting on y */
  bx(x, y, z, w, h, d, col, o) { return this.add('box', x, y + h / 2, z, w, h, d, col, o); }
  cyl(x, y, z, r, h, col, o) { return this.add(o && o.hi ? 'cyl24' : 'cyl', x, y + h / 2, z, r, h, r, col, o); }
  cone(x, y, z, r, h, col, o) { return this.add('cone', x, y + h / 2, z, r, h, r, col, o); }
  pyr(x, y, z, r, h, col, o) { return this.add('cone4', x, y + h / 2, z, r * 1.414, h, r * 1.414, col, o); }
  sph(x, y, z, r, col, o) { return this.add(r < .2 && r > 0 ? 'ico' : 'sph', x, y, z, r, o && o.sy ? r * o.sy : r, r, col, o); }
  dome(x, y, z, r, col, o) { return this.add('dome', x, y, z, r, o && o.sy ? r * o.sy : r, r, col, o); }
  gable(x, y, z, w, h, d, col, o) { return this.add('prism', x, y, z, w, h, d, col, o); }
  /* cylinder between two points */
  rod(a, b, r, col, o = {}) {
    const d = V3().subVectors(b, a), L = d.length(), k = this.p.length / 3, T = TPL[o.t || 'cyl6']; col = C(col);
    _q.setFromUnitVectors(V3(0, 1, 0), d.normalize()); _m.compose(V3().addVectors(a, b).multiplyScalar(.5), _q, _s.set(r, L, r)); if (this.base) _m.premultiply(this.base);
    _n.getNormalMatrix(_m);
    for (let i = 0; i < T.c; i++) { _v.fromArray(T.p, i * 3).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z); _v.fromArray(T.n, i * 3).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(col.r, col.g, col.b); this.g.push(o.glow || 0); }
    for (let i = 0; i < T.i.length; i++) this.i.push(T.i[i] + k); return this;
  }
  quad(a, b, c, d, col, glow = 0) {
    if (this.base) [a, b, c, d] = [a, b, c, d].map(p => V3(p[0], p[1], p[2]).applyMatrix4(this.base).toArray());
    const k = this.p.length / 3; col = C(col); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let l = Math.hypot(nx, ny, nz);
    // Where two corners meet, the first one says nothing about the direction (the
    // piece would light as black). The diagonals still do.
    const px = c[0] - a[0], py = c[1] - a[1], pz = c[2] - a[2], qx = d[0] - b[0], qy = d[1] - b[1], qz = d[2] - b[2], X = py * qz - pz * qy, Y = pz * qx - px * qz, Z = px * qy - py * qx, L = Math.hypot(X, Y, Z);
    if (l < L * .05) { nx = X; ny = Y; nz = Z; l = L; }
    l = l || 1; nx /= l; ny /= l; nz /= l;
    if (ny < -.5) { nx = -nx; ny = -ny; nz = -nz; this.i.push(k, k + 2, k + 1, k, k + 3, k + 2); } else this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    for (const q of [a, b, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); this.g.push(glow); } return this;
  }
  geo() {
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3)); g.setAttribute('glow', new T3.Float32BufferAttribute(this.g, 1)); g.setIndex(this.i); return g;
  }
  mesh(mat = MAT.vc, shadow = true) { if (!this.p.length) return new T3.Object3D(); const m = new T3.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
function disposeTree(o) {
  o.traverse(c => { if (c.releaseParking) c.releaseParking(); if (c.isInstancedMesh) c.dispose(); if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose(); if (c.material && c.material.userData && c.material.userData.own) { if (c.material.map) c.material.map.dispose(); c.material.dispose(); } });
  if (o.parent) o.parent.remove(o);
}

/* ---------- canvas textures ---------- */
const FONT = '"Barlow Condensed","Arial Narrow",Arial,sans-serif';
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; if (o.repeat) { t.wrapS = t.wrapT = T3.RepeatWrapping; } return t;
}
/* flat textured panel; glow = fraction self-lit */
function panel(tex, w, h, glow = .35, o = {}) {
  const m = new T3.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new T3.Color(1, 1, 1), emissiveIntensity: glow, roughness: .8, transparent: !!o.alpha, alphaTest: o.alpha ? .3 : 0, side: o.double ? T3.DoubleSide : T3.FrontSide });
  m.userData.own = !o.shared; const q = new T3.PlaneGeometry(w, h); if (o.double) { m.side = T3.FrontSide; const p = q.attributes.position.array, t = q.attributes.uv.array, n = q.attributes.normal.array, i = [...q.index.array], b = p.map((v, k) => k % 3 === 1 ? v : -v); q.setAttribute('position', new T3.Float32BufferAttribute([...p, ...b], 3)); q.setAttribute('uv', new T3.Float32BufferAttribute([...t, ...t], 2)); q.setAttribute('normal', new T3.Float32BufferAttribute([...n, ...n.map(v => -v)], 3)); q.setIndex([...i, ...i.map(k => k + 4)]); } return new T3.Mesh(q, m);
}
function fitText(g, s, maxW, size, weight = 700) { do { g.font = `${weight} ${size}px ${FONT}`; size -= 2; } while (g.measureText(s).width > maxW && size > 8); }
/* In the 1:1 city every sign is lettered like the city's own shop signs (paintSign in city.js). Null anywhere else. */
function citySign(text, W, H) {
  if (typeof Live === 'undefined' || !Live.want) return null; let h = 7; for (const c of String(text)) h = h * 31 + c.charCodeAt(0) >>> 0;
  return canvasTex(W, H, (g, w, d) => { const bg = SIGNBG[h % SIGNBG.length], lt = /f2ede0|f2c12e|f6f3ea/.test(bg), m = Math.max(2, d * .06); g.fillStyle = bg; g.fillRect(0, 0, w, d); g.strokeStyle = lt ? '#b3261e' : '#ffffff66'; g.lineWidth = m; g.strokeRect(m * 1.3, m * 1.3, w - m * 2.6, d - m * 2.6); g.fillStyle = lt ? '#1c1d22' : '#fff'; g.save(); g.translate(w / 2, d * .53); g.scale(1.3, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, text, w * .7, d * .72, h % 3 ? 800 : 700); g.fillText(text, 0, 0); g.restore(); });
}
function signTex(text, o = {}) { const own = o.keep || o.badge || o.bar || !o.center ? null : citySign(text, o.w || 512, o.h || 128); if (own) return own;
  const w = o.w || 512, h = o.h || 96;
  return canvasTex(w, h, g => {
    g.fillStyle = o.bg || '#14161a'; g.fillRect(0, 0, w, h); let x = 18;
    if (o.badge) { const r = h * .33; g.fillStyle = o.color; g.beginPath(); g.arc(x + r, h / 2, r, 0, TAU); g.fill(); g.fillStyle = o.badgeInk || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${r * 1.45}px ${FONT}`; g.fillText(o.badge, x + r, h / 2 + 3); x += r * 2 + 16; }
    g.fillStyle = o.ink || '#fff'; g.textBaseline = 'middle';
    if (o.center) { g.textAlign = 'center'; fitText(g, text, w - x - 20, h * .66); g.fillText(text, (x + w - 18) / 2, h / 2 + 3); } else { g.textAlign = 'left'; fitText(g, text, w - x - 14, h * .62); g.fillText(text, x, h / 2 + 3); }
    if (o.bar) { g.fillStyle = o.color; g.fillRect(0, h - 8, w, 8); }
  });
}
const wrapText = (g, s, x, y, w, lh) => { const words = s.split(' '); let l = ''; for (const q of words) { if (g.measureText(l + q).width > w && l) { g.fillText(l.trim(), x, y); y += lh; l = ''; } l += q + ' '; } g.fillText(l.trim(), x, y); return y + lh; };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
