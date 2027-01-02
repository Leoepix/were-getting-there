/* kit.js — unpacks the Blender models (meshes.js) and turns them into people, trees, cars, houses and street furniture */
'use strict';
const KIT = { m: {}, mid: {}, tex: null }; /* mid: the plain cars, for the ones a little way off when FINE has put close-up models in m */
/* the game drives every vehicle nose first towards -z. These came out of Blender (raw/blender/six6.py) facing +z, so they are turned round as they are unpacked */
const NOSEFIX = /^(car_(wagon|minivan|muscle|micro|roadster|boxtruck|schoolbus|icecream|mail|trash)|ride_(scoot|cart))1?$/;
/* Close-up cars with several times the shapes: js/meshescars.js (raw/blender/carshq.cjs). They take the place of the plain ones as they are unpacked; the far versions stay the same.
   Phones and the lightest picture settings never fetch them. ?plain leaves them out, ?fine puts them in */
const FINE = (() => {
  try {
    if (/[?&]plain\b/.test(location.search)) return false; if (/[?&]fine\b/.test(location.search)) return true; if (matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900) return false;
    let g; try { g = JSON.parse(localStorage.getItem('wgt') || '{}').gfx; } catch (e) { } return !['low', 'phone', 'lite'].includes(g);
  } catch (e) { return false; }
})();
/* reads the models out of one mesh file, or only those want(name) picks. A file loadKit has been through is in KIT.m already */
async function unpackKit(D, want) {
  if (!D.bin) return; const b = await unpack(D.bin, Uint8Array); for (const k in D.dir) { if (want && !want(k)) continue; let [o, nv, ni, s, uv, lm] = D.dir[k]; const take = (T, n) => { const a = new T(b.buffer.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; o += o % 2; return a; }, P = take(Int16Array, nv * 3), I = take(Uint16Array, ni), N = take(Int8Array, nv * 3), S = take(Uint8Array, nv), p = new Float32Array(nv * 3), n = new Float32Array(nv * 3); for (let i = 0; i < p.length; i++) { p[i] = P[i] / 32000 * s; n[i] = N[i] / 127; } const M = { p, n, i: I, s: S, nv }; if (uv) { const u = take(Uint16Array, nv * 2); M.uv = new Float32Array(u.length); for (let i = 0; i < u.length; i++) M.uv[i] = u[i] / 65535; } if (lm) { const l = take(Int8Array, nv * 3); M.l = new Float32Array(l.length); for (let i = 0; i < l.length; i++) M.l[i] = l[i] / 60; } if (NOSEFIX.test(k)) for (let i = 0; i < p.length; i += 3) { p[i] *= -1; p[i + 2] *= -1; n[i] *= -1; n[i + 2] *= -1; } if (KIT.m[k] && /^car_/.test(k)) KIT.mid[k] = KIT.m[k]; KIT.m[k] = M; }
}
async function loadKit() {
  const sets = [MESHD, MESHD6, MESHD85]; if (FINE) { await new Promise(r => { const s = document.createElement('script'); s.src = 'js/meshescars.js'; s.onload = s.onerror = r; document.head.append(s); }); if (window.MESHDCARS) sets.push(window.MESHDCARS); }
  for (const D of sets) { await unpackKit(D); D.bin = null; }
  await new Promise(r => { const im = new Image(); im.onload = im.onerror = () => { const t = KIT.tex = new T3.Texture(im); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter; t.needsUpdate = true; r(); }; im.src = MESHD.atlas; MESHD.atlas = null; });
  buildKit();
}
/* glue parts into one geometry; col(slot) gives [colour, glow] for a part */
function fuse(parts, o = {}) {
  let nv = 0, ni = 0; for (const q of parts) { nv += q.m.nv; ni += q.m.i.length; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), G = new Float32Array(nv), L = new Float32Array(nv * 3), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); let v = 0, j = 0;
  for (const { m, col, f, at } of parts) { P.set(m.p, v * 3); N.set(m.n, v * 3); if (m.l) L.set(m.l, v * 3); const c = {}; for (let i = 0; i < m.nv; i++) { const s = m.s[i], q = c[s] || (c[s] = (w => [C(w[0]), w[1] || 0])([].concat(col(s)))), a = (v + i) * 3; K[a] = q[0].r; K[a + 1] = q[0].g; K[a + 2] = q[0].b; G[v + i] = q[1]; if (at) { P[a] += at[0]; P[a + 1] += at[1]; P[a + 2] += at[2]; } if (f) f(P, N, a); } for (let i = 0; i < m.i.length; i++) I[j++] = m.i[i] + v; v += m.nv; }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setAttribute('color', new T3.BufferAttribute(K, 3)); g.setAttribute('glow', new T3.BufferAttribute(G, 1)); if (o.limb) g.setAttribute('limb', new T3.BufferAttribute(L, 3)); g.setIndex(new T3.BufferAttribute(I, 1)); g.userData.shared = o.shared !== false; return g;
}

/* ---------------- people ---------------- */
const JOINT = { hip: .93, knee: .5, sh: 1.41, el: 1.13 }, HAIRS = ['short', 'crop', 'side', 'long', 'bob', 'bun', 'pony', 'fro', 'braids', 'beanie', 'capb', 'hijab'], ACC = ['#e81828', '#004c54', '#1d4f91', '#f74902', '#2b2d33', '#8a3b9c', '#d9b04a', '#3f6b52'];
/* choose a person: everything about them follows from the seed, unless told otherwise */
function whois(o = {}) {
  const R = new RNG(o.seed || Math.floor(Math.random() * 1e6)), b = o.body || R.pick(['m', 'm', 'f', 'f', 'f', 'h', 'm']), w = { b, h: o.h || R.r(b === 'f' ? .9 : .95, b === 'f' ? 1 : 1.06), skin: o.skin || R.pick(SKIN), shirt: o.shirt || R.pick(SHIRT), pants: o.pants || R.pick(PANT), hair: R.chance(.12) ? R.pick(['#8b8b8b', '#d8d3c8']) : o.hair || R.pick(HAIR), shoe: R.pick(['#e8e6e0', '#1c1c1c', '#5a3a26', '#8d1f22', '#33383f']), acc: o.hatc || R.pick(ACC), x: [] };
  const kind = b === 'f' ? ['long', 'long', 'bob', 'bun', 'pony', 'pony', 'braids', 'fro', 'side', 'hijab', 'beanie'] : ['short', 'short', 'crop', 'crop', 'side', 'fro', 'braids', 'beanie', 'capb', 'none']; w.top = { beanie: 'beanie', cap: 'capb', none: 'none', fro: 'fro', long: 'long' }[o.hat] || (o.hat ? 'short' : R.pick(kind)); w.hat = o.hat;
  w.long = R.chance(.55); w.shorts = !w.long && R.chance(.16); if (o.pose !== 'sit') { if (b === 'f' && R.chance(.2)) w.x.push('skirt'); else if (w.long && R.chance(.22)) w.x.push('coat'); } if (w.long && R.chance(.2) && w.top !== 'long' && w.top !== 'hijab') w.x.push('hood'); if (!o.plain && R.chance(.24)) w.x.push('pack'); else if (!o.plain && R.chance(.14) && o.pose !== 'sit') w.x.push('tote'); if (R.chance(.17)) w.x.push('glasses'); if (w.long && R.chance(.12) && w.top !== 'hijab') w.x.push('scarf'); if (b !== 'f' && R.chance(.24)) w.x.push('beard'); if (o.jersey) w.shirt = '#004c54'; return w;
}
function personParts(w, lod) {
  const M = KIT.m, s = lod ? '1' : '', col = q => [w.skin, w.shirt, w.pants, w.shoe, w.hair, '#17130f', '#eeeae2', w.acc, w.long ? w.shirt : w.skin, w.shorts || w.x.includes('skirt') ? w.skin : w.pants, '#a5544c'][q], A = [{ m: M['body_' + w.b + s], col }]; if (w.top !== 'none') A.push({ m: M['hair_' + w.top + s], col }); if (w.top === 'beanie' || w.top === 'capb') A.push({ m: M['hair_crop' + s], col });
  for (const x of w.x) { if (lod && (x === 'glasses' || x === 'scarf')) continue; if (x === 'hood' || x === 'beard') A.push({ m: M['hair_' + x + s], col }); else A.push({ m: M['x_' + x], col: x === 'skirt' ? q => q === 2 ? w.pants : col(q) : col }); } return A;
}
/* bend a part into a pose on the processor, for people who sit or stand still */
function posed(g, pose) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, L = g.attributes.limb.array, rot = (a, y, z, t) => { const c = Math.cos(t), s = Math.sin(t), p = P[a + 1] - y, q = P[a + 2] - z; P[a + 1] = y + p * c - q * s; P[a + 2] = z + p * s + q * c; const n = N[a + 1], m = N[a + 2]; N[a + 1] = n * c - m * s; N[a + 2] = n * s + m * c; };
  const roll = (a, x, y, t) => { const c = Math.cos(t), s = Math.sin(t), p = P[a] - x, q = P[a + 1] - y; P[a] = x + p * c - q * s; P[a + 1] = y + p * s + q * c; const n = N[a], m = N[a + 1]; N[a] = n * c - m * s; N[a + 1] = n * s + m * c; };
  for (let i = 0; i < P.length / 3; i++) { const a = i * 3, k = L[a], w = L[a + 1], t = L[a + 2]; if (!k) continue; const sd = Math.sign(k); if (Math.abs(k) < 1.5) { if (pose === 'sit') { rot(a, JOINT.knee, 0, 1.5 * t); rot(a, JOINT.hip - .02, 0, -1.5 * w); } } else { const up = pose === 'cheer' || pose === 'wave' && sd > 0; if (up) { rot(a, JOINT.el, 0, -.5 * t); roll(a, sd * .2, JOINT.sh, sd * 2.55 * w); } else if (pose === 'hands') { rot(a, JOINT.el, 0, -1.75 * t); rot(a, JOINT.sh, 0, -1.15 * w); roll(a, sd * .2, JOINT.sh, sd * .18 * w); } else if (pose === 'aim' && sd < 0) { rot(a, JOINT.el, 0, -.16 * t); rot(a, JOINT.sh, 0, -1.36 * w); } else if (pose === 'sit') { rot(a, JOINT.el, 0, -1.05 * t); rot(a, JOINT.sh, 0, -.28 * w); } else { rot(a, JOINT.el, 0, -.16 * t); roll(a, sd * .2, JOINT.sh, sd * .04 * w); } } }
  if (pose === 'sit') for (let i = 1; i < P.length; i += 3) P[i] -= .44; g.computeBoundingSphere(); return g;
}
function kitPerson(o = {}) {
  const w = whois(o), g = fuse(personParts(w, o.lod), { limb: 1, shared: false }); posed(g, o.pose || 'stand'); g.deleteAttribute('limb'); const m = new T3.Mesh(g, MAT.soft); m.castShadow = m.receiveShadow = true; m.scale.setScalar(w.h); m.userData.bob = ((o.seed || 1) * 7919 % 628) / 100;
  if (w.hat === 'conductor' || w.hat === 'ben') { const q = new GB(); if (w.hat === 'conductor') { q.cyl(0, 1.715, 0, .1, .07, '#1b2a44'); q.cyl(0, 1.775, 0, .118, .02, '#1b2a44'); q.box(0, 1.722, .115, .13, .012, .07, '#101820'); q.box(0, 1.75, .1, .045, .03, .012, '#ffd34d'); } else { q.add('sph', 0, 1.66, -.02, .098, .11, .11, '#cfcabd'); for (const s of [-1, 1]) { q.add('torusT', s * .032, 1.657, .1, .022, .022, .03, '#d4af37'); q.box(s * .09, 1.6, -.02, .03, .16, .1, '#cfcabd'); } } m.add(q.mesh()); } return m;
}
/* walking people: hips, knees, shoulders and elbows all move, worked out on the graphics chip. aPh = phase, stride code, fade.
   The code: -1 is somebody sitting, -2 on the grass, -10 to -13 getting into a car, RIDE somebody on a bike, whose phase is the turn of the cranks. Otherwise it is 10 x what they hold + how they move.
   Holding: 0 nothing, 1 a knife, 2 a knife arm drawn back (0) to stretched out (1), 3 a gun at the ready, 4 a gun aimed, 5 and 6 the same with a rifle,
   7 a phone, 8 their own folded arms, 9 talking with a hand (js/crowd.js).
   Moving: 0 to 1.9 walking, longer steps as it grows, 3 and up running. Always make it with gait().
   The beat must not depend on the length of the stride: it is multiplied by the whole time played, so the least change of pace used to spin the legs.
   Running has a quicker beat, so whoever starts or stops running shifts their phase with it (runPhase). */
const BEAT = { walk: 7.6, run: 11 }, RIDE = -3;
const gait = (g, hold = 0) => hold * 10 + (g > 2 ? 3 + Math.min(1.6, .5 + g * .22) : clamp(g, 0, 1.7));
const running = code => code >= 0 && code % 10 > 2.9;
const runPhase = (ph, run) => (((ph + (run ? BEAT.walk - BEAT.run : BEAT.run - BEAT.walk) * U.time.value) % TAU) + TAU) % TAU;
/* how far the upper body leans into a run, as in the shader */ const LEAN = .13;
function walkMat() {
  const m = makeVC({ side: T3.FrontSide }), f = m.onBeforeCompile, J = JOINT, V = `attribute vec3 limb;attribute vec3 aPh;uniform float uT;varying float vFade;
void rx(inout vec3 p,inout vec3 n,float y,float a){float c=cos(a),s=sin(a);vec2 q=vec2(p.y-y,p.z);p.y=y+q.x*c-q.y*s;p.z=q.x*s+q.y*c;q=n.yz;n.y=q.x*c-q.y*s;n.z=q.x*s+q.y*c;}
void bend(inout vec3 p,inout vec3 n,float el,float sh){rx(p,n,${J.el.toFixed(2)},-el*limb.z);rx(p,n,${J.sh.toFixed(2)},-sh*limb.y);}
void step1(inout vec3 p,inout vec3 n){float k=abs(limb.x),sd=sign(limb.x),hold=aPh.y<0.?0.:floor(aPh.y*.1+.0001),m=aPh.y-hold*10.;
bool run=hold!=2.&&m>2.9;float t=uT*(run?${BEAT.run.toFixed(1)}:${BEAT.walk.toFixed(1)})+aPh.x,a=hold==2.?0.:run?min(m-3.,1.6):clamp(m,0.,1.6);
if(aPh.y<-9.5){/* getting into a car (ride-along.js): -10 standing to -11 sitting, legs stretched out, to -11.4 knees bent; -12 to -13 reaching for the door */float c=-aPh.y-10.;
if(c<1.5){if(k>.5&&k<1.5){rx(p,n,${J.knee.toFixed(2)},(.5*min(c,1.)+1.5*max(c-1.,0.))*limb.z);rx(p,n,${(J.hip - .02).toFixed(2)},-1.6*min(c,1.)*limb.y);}else if(k>1.5)bend(p,n,.18+.9*min(c,1.),.3*min(c,1.));p.y-=.44*min(c,1.);}else if(k>1.5)bend(p,n,sd>0.?.18+.3*(c-2.):.18,sd>0.?1.1*(c-2.):0.);return;}
if(aPh.y<-2.5){/* on a bike (RIDE): aPh.x is where the cranks are, feet on the pedals, hands on the bar */
if(k>.5&&k<1.5){float q=aPh.x+(sd<0.?3.14159:0.),y=.6-.16*cos(q),z=.24+.16*sin(q),d=min(.88,sqrt(y*y+z*z)),a=.43,b=.47;rx(p,n,${J.knee.toFixed(2)},(3.14159-acos(clamp((a*a+b*b-d*d)/(2.*a*b),-1.,1.)))*limb.z);rx(p,n,${(J.hip - .02).toFixed(2)},-(atan(z,y)+acos(clamp((a*a+d*d-b*b)/(2.*a*d),-1.,1.)))*limb.y);}
else{if(k>1.5)bend(p,n,.8,.74);rx(p,n,${J.hip.toFixed(2)},.42);}p.y+=.07;p.z-=.24;return;}
if(aPh.y<-1.5){/* on the grass, knees up */if(k>.5&&k<1.5){rx(p,n,${J.knee.toFixed(2)},1.35*limb.z);rx(p,n,${(J.hip - .02).toFixed(2)},-2.05*limb.y);}else if(k>1.5)bend(p,n,.5,.75);p.y-=.8;return;}
if(aPh.y<-.5){if(k>.5&&k<1.5){rx(p,n,${J.knee.toFixed(2)},1.5*limb.z);rx(p,n,${(J.hip - .02).toFixed(2)},-1.5*limb.y);}else if(k>1.5)bend(p,n,1.05,.28);p.y-=.44;return;}
float up=run?abs(cos(t))*.06*a-.05*a:abs(cos(t))*.028*a-.014*a;
if(k<.5){if(run)rx(p,n,${J.hip.toFixed(2)},${LEAN});p.y+=up;return;}
if(k<1.5){float lift=max(0.,cos(t)*sd);rx(p,n,${J.knee.toFixed(2)},(run?.3+1.25*lift*a:lift*1.05*a)*limb.z);rx(p,n,${J.hip.toFixed(2)},-(run?sin(t)*sd*.68*a+.16:sin(t)*sd*.52*a)*limb.y);p.y+=up;return;}
float el=run?1.5:.18+.4*a,sh=-sin(t)*sd*(run?.62:.5)*a;
if(sd<0.){if(hold==1.){el=1.35;sh=.2;}else if(hold==2.){el=1.35-1.05*m;sh=.2+.8*m;}else if(hold==3.||hold==5.){el=1.22;sh=.08+sh*.16;}else if(hold==7.){el=2.;sh=.62;p.x+=.1*limb.z;}else if(hold==8.){el=1.45;sh=.46;float fd=max(0.,${J.el.toFixed(2)}-p.y);p.x-=sd*fd*.92;p.y+=fd*.6;}else if(hold==9.){el=1.25+.4*sin(uT*2.3+aPh.x);sh=.42+.22*sin(uT*1.6+aPh.x*2.);}else if(hold>3.){el=.16;sh=1.36;}}
else if(hold==4.||hold==6.){el=.3;sh=1.28;p.x-=.2*limb.z;}else if(hold==5.){el=1.02;sh=.5;p.x-=.2*limb.z;}else if(hold==8.){el=1.75;sh=.3;float fd=max(0.,${J.el.toFixed(2)}-p.y);p.x-=sd*fd*.92;p.y+=fd*.6;}
bend(p,n,el,sh);if(run)rx(p,n,${J.hip.toFixed(2)},${LEAN});p.y+=up;}`;
  m.onBeforeCompile = s => { f(s); s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{vec3 pp=position;step1(pp,objectNormal);}').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 nn=vec3(0.,1.,0.);step1(transformed,nn);}vFade=aPh.z;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + DITHER); }; return m;
}
/* fade by screen-door dots: no sorting, no transparency cost */
const DITHER = 'if(vFade<.995){float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(d>vFade)discard;}';

/* ---------------- trees ---------------- */
/* leaf colours per species: late-October Philadelphia */
const LEAFC = { oak: ['#7d8f3c', '#9a8a34', '#a8632a', '#8c4a26', '#6d8238', '#b5762c'], maple: ['#c8441f', '#d8642a', '#e08a2c', '#b8321e', '#dba02e', '#8a8f3a'], plane: ['#8f9a40', '#a89a3a', '#b88a34', '#7a8c3c'], pear: ['#8a2f2a', '#a8452a', '#7f8c3a', '#c07a2c', '#6d7f38'], spruce: ['#4f7a4a', '#5a8452', '#4a7050'], bush: ['#5a7a38', '#6d8a3c', '#4c6b34', '#8a7a34'] };
function treeMat() {
  const m = new T3.MeshStandardMaterial({ map: KIT.tex, vertexColors: true, roughness: .9, alphaTest: .42, side: T3.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;attribute float bark;varying float vBark;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBark=bark;\nif(bark<0.){transformed.x+=sin(uT*1.3+position.x*.35+position.y)*-bark*1.6;transformed.z+=cos(uT*1.05+position.z*.35+position.x)*-bark*1.6;}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBark;').replace('#include <map_fragment>', 'if(vBark>.5){diffuseColor.rgb=vec3(.105,.078,.058);}else{\n#include <map_fragment>\n}').replace('#include <color_fragment>', 'if(vBark<.5){\n#include <color_fragment>\n}').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(vBark<.5)normal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vBark<.5)totalEmissiveRadiance+=diffuseColor.rgb*.13;'); }; return m;
}
/* ---------------- cars, houses, street furniture ---------------- */
const CARK = ['sedan', 'suv', 'hatch', 'sedan', 'van', 'suv', 'pickup', 'hatch'], CGEO = {};
/* A parked car is switched off: its lamps keep their colour but don't shine. The same shape with other glow values, made once for each. */
const DARKG = new WeakMap(), darkCar = g => { let d = DARKG.get(g); if (!d) { d = new T3.BufferGeometry(); for (const k in g.attributes) if (k !== 'glow') d.setAttribute(k, g.attributes[k]); d.setAttribute('glow', new T3.BufferAttribute(new Float32Array(g.attributes.glow.count), 1)); d.setIndex(g.index); d.userData = { ...g.userData, shared: true, dark: 1 }; DARKG.set(g, d); } return d; };
const carCol = s => [['#ffffff'], ['#141b22'], ['#b81a14', -2.2], ['#9aa0a6'], ['#f0ecdc'], ['#141416'], ['#fff2c8', -3.4], ['#c8ccd0'], ['#f0a020', -2], ['#c8202a'], ['#2f8f5a'], ['#f2f1ec'], ['#7a4e2e']][s], houseCol = v => s => [['#ffffff'], [['#4a4038', '#54484a', '#3d4248'][v % 3]], ['#6d8494', -1.55], ['#f1ece0'], [['#7a2a24', '#2f4a3a', '#24406a'][v % 3]], ['#8a5140'], [['#22302a', '#3a2a26', '#26324a'][v % 3]], ['#8a857a'], ['#b0aa9c']][s], propCol = s => [['#c8302a'], ['#23262a'], ['#8a6242'], ['#234f9a'], ['#d9ab22'], ['#4c7a3f'], ['#a49e92'], ['#f0ece2'], ['#d9702a'], ['#f07aa0'], ['#ffd27a', -2.4], ['#cfae62'], ['#17181b'], ['#9db4bd']][s];
/* instance colour paints only the body, not the glass or tyres */
function paintMat(o) { const m = makeVC(o), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#if defined(USE_INSTANCING_COLOR)\nvColor=color;if(color.r>.99&&color.g>.99&&color.b>.99)vColor*=instanceColor.xyz;\n#else\nvColor=color;\n#endif'); }; return m; }
function buildKit() {
  // Decimation can flatten an eye into two opposing triangles whose normals
  // cancel. Skip those faces once, before anyone copies the low-detail bodies.
  for (const key of ['body_m1', 'body_f1', 'body_h1']) {
    const m = KIT.m[key], { i, n } = m, kept = [];
    const hasNormal = v => n[3 * v] || n[3 * v + 1] || n[3 * v + 2];
    for (let j = 0; j < i.length; j += 3) {
      const a = i[j], b = i[j + 1], c = i[j + 2];
      if (hasNormal(a) || hasNormal(b) || hasNormal(c)) kept.push(a, b, c);
    }
    if (kept.length !== i.length) m.i = new Uint16Array(kept);
  }
  /* a cab is the sedan with a roof light and checks */
  CGEO.taxi = []; for (const l of ['', '1']) { const a = KIT.m['car_sedan' + l], b = KIT.m['taxi' + l], j = (T, x, y) => { const o = new T(x.length + y.length); o.set(x); o.set(y, x.length); return o; }; KIT.m['car_taxi' + l] = { p: j(Float32Array, a.p, b.p), n: j(Float32Array, a.n, b.n), i: j(Uint16Array, a.i, b.i.map(q => q + a.nv)), s: j(Uint8Array, a.s, b.s), nv: a.nv + b.nv }; }
  for (const k of ['moto', 'quad', 'scoot', 'cart']) CGEO[k] = [fuse([{ m: KIT.m['ride_' + k], col: carCol }])];
  MAT.soft = makeVC({ side: T3.FrontSide, roughness: .86 }); MAT.walk = walkMat(); MAT.tree = treeMat(); MAT.car = paintMat({ roughness: .32, metalness: .35 }); MAT.house = paintMat({ side: T3.FrontSide }); for (const k of new Set([...CARK, 'coupe', 'sport', 'hyper', 'lux', 'classic', 'wagon', 'minivan', 'muscle', 'micro', 'roadster', 'boxtruck', 'schoolbus', 'icecream', 'mail', 'trash'])) CGEO[k] = ['', '1'].map(l => fuse([{ m: KIT.m['car_' + k + l], col: carCol }]));
for (const l of ['', '1']) CGEO.taxi[l ? 1 : 0] = fuse([{ m: KIT.m['car_taxi' + l], col: carCol }]);
}
