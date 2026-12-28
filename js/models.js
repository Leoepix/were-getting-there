/* models.js — puts the imported art in the world: the friends (people.js) and the vehicles (fleet.js) */
'use strict';
const un64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const artWait = [];
const artTex = (src, done) => { const t = new T3.Texture(), im = new Image(); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; im.onload = () => { t.image = im; t.needsUpdate = true; if (done) done(); }; artWait.push(new Promise(r => { im.addEventListener('load', () => r(t)); im.addEventListener('error', () => r(null)); })); im.src = src; return t; };
/* decode and upload every picture before play starts, so nobody shows up as a black shape first */
async function loadArt() { for (const id in PEOPLE) People.get(id); for (const k in FLEET) if (FLEET[k].t) Fleet.mat(k); for (const t of await Promise.all(artWait)) if (t) W.r.initTexture(t); }
/* legs and arms swing in the shader, knees and elbows bend a little so nobody walks like a compass */
function personMat(D, map) {
  const u = { uW: { value: 0 }, uPh: { value: Math.random() * 6 }, uJ: { value: new T3.Vector4(D.hip, D.sh, D.hip * .52, D.shz) } }, m = new T3.MeshStandardMaterial({ map, roughness: .92, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.time; Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float limb;uniform float uT,uW,uPh;uniform vec4 uJ;
void turn(inout vec3 p,inout vec3 n,float y,float z,float a){float c=cos(a),s=sin(a);vec2 q=vec2(p.y-y,p.z-z);p.y=y+q.x*c-q.y*s;p.z=z+q.x*s+q.y*c;q=n.yz;n.y=q.x*c-q.y*s;n.z=q.x*s+q.y*c;}
void walk(inout vec3 p,inout vec3 n){if(uW<=.001||limb<.5)return;float wy=p.y,t=uT*8.5+uPh,sd=(limb==1.||limb==3.)?-1.:1.,a=sin(t)*uW*sd;
if(limb<2.5){float k=max(0.,cos(t)*sd)*uW*.85*smoothstep(uJ.z+.06,uJ.z-.08,p.y);turn(p,n,uJ.z,0.,k);turn(p,n,uJ.x,0.,-a*.5*smoothstep(uJ.x+.03,uJ.x-.17,wy));}
else{float k=uW*.45*smoothstep(uJ.y-.24,uJ.y-.38,p.y);turn(p,n,uJ.y-.3,uJ.w,-k);turn(p,n,uJ.y,uJ.w,a*.45);}}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 wP=position;walk(wP,objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 nn=vec3(0.,1.,0.);walk(transformed,nn);}');
  };
  m.userData.u = u; return m;
}
const People = {
  c: {}, has(id) { return typeof PEOPLE !== 'undefined' && !!PEOPLE[id]; },
  get(id) { if (this.c[id]) return this.c[id]; const D = PEOPLE[id], g = new T3.BufferGeometry(), P = un64(D.p, Int16Array), p = new Float32Array(P.length); for (let i = 0; i < P.length; i++) p[i] = P[i] / 10000; const N = un64(D.n, Int8Array), n = new Float32Array(N.length); for (let i = 0; i < N.length; i++) n[i] = N[i] / 127; g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('normal', new T3.BufferAttribute(n, 3)); g.setAttribute('uv', new T3.BufferAttribute(un64(D.uv, Uint16Array), 2, true)); g.setAttribute('limb', new T3.BufferAttribute(new Float32Array(un64(D.l, Uint8Array)), 1)); g.setIndex(new T3.BufferAttribute(un64(D.i, Uint16Array), 1)); g.userData.shared = 1; return this.c[id] = { g, D, map: artTex(D.t) }; },
  mesh(id) { const C = this.get(id), m = new T3.Mesh(C.g, personMat(C.D, C.map)); m.castShadow = true; m.frustumCulled = false; const u = m.material.userData.u; m.userData.walk = v => { u.uW.value = v; }; return m; }
};

/* the SEPTA fleet: the art becomes the outside of the car; the walkable inside is still buildCarMesh. Faces point outward only, so from a seat you look straight out through them. */
const Fleet = {
  // sheet landmarks in pixels → heights in metres above the car floor. side/front/rear: [pixel y, metres]…, w: outer body edges in pixels
  K: {
    B: { X: 1.52, top: .98, side: [[453, -1.02], [360, -.14], [347, 0], [135, 2.2], [120, 2.36], [80, 2.8], [50, 3.08]], sh: 2.36, bot: -.14, roof: 2.8, unit: 1.0, under: 1.34, front: [[937, -1.02], [862, -.14], [845, 0], [610, 2.36], [572, 2.8], [548, 3.05]], fw: [42, 329], rear: [[937, -1.02], [862, -.14], [845, 0], [610, 2.36], [572, 2.8], [550, 3.05]], rw: [402, 667], rake: .06, push: .06, rc: '#8f8d88', lamps: [[90, 803], [279, 803]] },
    L: { X: 1.52, top: 1.3, side: [[404, -1.02], [318, -.2], [297, 0], [84, 2.2], [48, 2.55], [30, 2.78], [16, 2.9]], sh: 2.55, bot: -.2, roof: 2.76, unit: 1.1, under: 1.34, front: [[836, -1.02], [762, -.2], [738, 0], [520, 2.2], [505, 2.5], [488, 2.76], [472, 2.92]], fw: [64, 341], rear: [[836, -1.02], [762, -.2], [738, 0], [520, 2.2], [505, 2.5], [488, 2.76], [472, 2.92]], rw: [430, 705], rake: .4, push: 0, rc: '#a7a8a6', lamps: [[121, 698], [279, 698]] },
    bus: { X: 1.53, top: 1.36, side: [[428, -.74], [47, 2.72], [4, 3.1]], sh: 2.6, bot: -.42, roof: 2.72, unit: .95, under: 1.53, front: [[841, -.74], [497, 2.72], [476, 2.92]], fw: [58, 366], rear: [[841, -.74], [505, 2.72], [476, 2.98]], rw: [448, 769], rake: .12, push: .1, rc: '#d9dad8', lamps: [[88, 742], [336, 742]] }
  },
  wheels: [-3.95, 3.35], c: {},
  mat(k) { if (this.c[k]) return this.c[k]; const t = artTex(FLEET[k].t), m = new T3.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new T3.Color(1, 1, 1), emissiveIntensity: .13, alphaTest: .5, roughness: k === 'bus' ? .5 : .55, metalness: .12, side: T3.FrontSide }); m.shadowSide = T3.DoubleSide; return this.c[k] = m; },
  lin(T, v, a = 0, b = 1) { let i = 0; while (i < T.length - 2 && (T[0][a] < T[1][a] ? v > T[i + 1][a] : v < T[i + 1][a])) i++; const p = T[i], q = T[i + 1]; return p[b] + (v - p[a]) / (q[a] - p[a]) * (q[b] - p[b]); },
  uv(k, n, px, py) { const F = FLEET[k], r = F.R[n === 'flip' ? 'flip' : n], b = F.o[n === 'flip' ? 'side' : n]; let u = (px - b[0]) / (b[2] - b[0]); if (n === 'flip') u = 1 - u; return [(r[0] + clamp(u, 0, 1) * r[2]) / 2048, 1 - (r[1] + clamp((py - b[1]) / (b[3] - b[1]), 0, 1) * r[3]) / 1024]; },
  geo(k, lead) {
    const id = k + (lead ? 1 : 0); if (this.c['g' + id]) return this.c['g' + id]; const F = FLEET[k], K = this.K[k], P = [], U = [], I = [], hl = F.L / 2, zx = z => F.z0 + (z + hl) / F.L * (F.z1 - F.z0);
    const quad = (a, b, c, d, ua, ub, uc, ud) => { const n = P.length / 3; P.push(...a, ...b, ...c, ...d); U.push(...ua, ...ub, ...uc, ...ud); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }; // counter-clockwise from outside: bottom-left, bottom-right, top-right, top-left
    const [bx0, by0, bx1, by1] = F.o.side, zOf = x => (x - F.z0) / (F.z1 - F.z0) * F.L - hl, za = Math.min(zOf(bx0), zOf(bx1)), zb = Math.max(zOf(bx0), zOf(bx1)), bot = K.side[0][1], tp = this.lin(K.side, by0);
    for (const sd of [-1, 1]) { // the bus sheet shows its right side, the trains their left
      const n = (k === 'bus') === (sd > 0) ? 'side' : 'flip', strip = (y0, x0, y1, x1) => { const v0 = this.lin(K.side, y0, 1, 0), v1 = this.lin(K.side, y1, 1, 0), A = sd < 0 ? za : zb, B = sd < 0 ? zb : za; quad([sd * x0, y0, A], [sd * x0, y0, B], [sd * x1, y1, B], [sd * x1, y1, A], this.uv(k, n, zx(A), v0), this.uv(k, n, zx(B), v0), this.uv(k, n, zx(B), v1), this.uv(k, n, zx(A), v1)); };
      strip(bot, K.under, K.bot, K.under); strip(K.bot, K.X, K.sh, K.X); strip(K.sh, K.X, K.roof, K.top); strip(K.roof - .02, K.unit, tp, K.unit);
    }
    const end = (n, sg) => { const T = K[n], w = K[n === 'front' ? 'fw' : 'rw'], b = F.o[n], xo = x => (x - (w[0] + w[1]) / 2) / (w[1] - w[0]) * 2 * K.X * (sg < 0 ? -1 : 1), ys = [T[0][1], K.bot, 1, 2, K.roof, T[T.length - 1][1]], rk = n === 'front' ? K.rake : .02, zf = y => sg * (hl + (n === 'front' ? K.push : .01) - (y > .3 ? (y - .3) / 2.4 * rk : 0)); for (let i = 0; i < ys.length - 1; i++) { const y0 = ys[i], y1 = ys[i + 1], a = b[0], c = b[2], v0 = this.lin(T, y0, 1, 0), v1 = this.lin(T, y1, 1, 0); quad([xo(a), y0, zf(y0)], [xo(c), y0, zf(y0)], [xo(c), y1, zf(y1)], [xo(a), y1, zf(y1)], this.uv(k, n, a, v0), this.uv(k, n, c, v0), this.uv(k, n, c, v1), this.uv(k, n, a, v1)); } };
    end(lead ? 'front' : 'rear', -1); end('rear', 1);
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.shared = 1; return this.c['g' + id] = g;
  },
  shell(k, lead) { const m = new T3.Mesh(this.geo(k, lead), this.mat(k)); m.castShadow = true; m.receiveShadow = true; return m; },
  roof(g, k, CL) { const K = this.K[k], L = FLEET[k].L - (k === 'bus' ? .9 : .5); g.box(0, K.roof - .03, .1, K.top * 2, .05, L - K.rake, K.rc); g.box(0, (CAR.H + K.roof) / 2, .1, K.top * 2 - .2, K.roof - CAR.H - .06, L - .5, '#5a5c5e'); const T = K.side, F = FLEET[k], zOf = x => (x - F.z0) / (F.z1 - F.z0) * F.L - F.L / 2; for (const [a, b, y] of { B: [[190, 300, 62], [632, 925, 56], [1250, 1368, 62]], L: [[250, 300, 21]], bus: [[620, 1155, 9], [262, 438, 38], [1480, 1600, 34]] }[k]) { const z0 = zOf(a), z1 = zOf(b), h = this.lin(T, y) - K.roof; g.box(0, K.roof + h / 2 - .01, (z0 + z1) / 2, K.unit * 1.94, Math.max(.04, h), Math.abs(z1 - z0), K.rc); }
  },
  leaf(k, sx, s) { // one door leaf, art on the outside face only
    const id = 'd' + k + sx + s; if (!this.c[id]) { const F = FLEET[k], r = F.R.door, K = this.K[k], [y0, y1] = { B: [-.02, 2.2], L: [-.03, 2.2], bus: [-.3, 2.08] }[k], w = .68, left = sx < 0 ? s < 0 : s > 0, u0 = (r[0] + (left ? 0 : .5) * r[2]) / 2048, u1 = (r[0] + (left ? .5 : 1) * r[2]) / 2048, v1 = 1 - r[1] / 1024, v0 = 1 - (r[1] + r[3]) / 1024, g = new T3.PlaneGeometry(w, y1 - y0); g.getAttribute('uv').array.set([u0, v1, u1, v1, u0, v0, u1, v0]); g.rotateY(sx * Math.PI / 2); g.translate(sx * (k === 'bus' ? .075 : .068), (y0 + y1) / 2, 0); g.userData.shared = 1; this.c[id] = g; } return new T3.Mesh(this.c[id], this.mat(k)); },
  signs(root, l, lead, parts) { // the route and where it is going, in amber dots, over the ones painted on the art
    const K = this.K.bus, hl = FLEET.bus.L / 2, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; const m = new T3.MeshBasicMaterial({ map: t }); m.color.setScalar(1.3); m.userData.own = true; return { c, t, m }; }, y = p => this.lin(K.front, p), X = p => (p - 212) / 308 * 2 * K.X, a = mk(512, 72), b = mk(160, 84), F = new T3.Mesh(new T3.PlaneGeometry(X(356) - X(70), y(520) - y(560)), a.m), yy = (y(520) + y(560)) / 2;
    F.position.set(0, yy, -(hl + K.push - (yy - .3) / 2.4 * K.rake) - .03); F.rotation.set(0, Math.PI, 0); F.rotateX(-Math.atan(K.rake / 2.4)); root.add(F); const R = new T3.Mesh(new T3.PlaneGeometry(.72, .4), b.m); R.position.set((681 - 608.5) / 321 * 2 * K.X, this.lin(K.rear, 537), hl + .03); root.add(R);
    const S = new T3.Mesh(new T3.PlaneGeometry(1.1, .2), a.m); S.position.set(K.X + .02, 1.9, -3.9); S.rotation.y = Math.PI / 2; root.add(S);
    parts.dest = txt => { const paint = (q, s, f) => { const g = q.c.getContext('2d'); g.fillStyle = '#0d0b08'; g.fillRect(0, 0, q.c.width, q.c.height); g.fillStyle = '#ffa01e'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, s, q.c.width - 24, f, 800); g.fillText(s, q.c.width / 2, q.c.height / 2 + 3); g.fillStyle = '#0d0b08'; for (let i = 0; i < q.c.width; i += 4) g.fillRect(i, 0, 1, q.c.height); for (let i = 0; i < q.c.height; i += 4) g.fillRect(0, i, q.c.width, 1); q.t.needsUpdate = true; }; paint(a, (l.id + '  ' + txt).toUpperCase(), 52); paint(b, l.id, 64); }; parts.dest(l.ends ? l.ends[0] : '');
  }
};
