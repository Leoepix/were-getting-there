/* lawns.js: grass with depth, and trees on green that had nothing on it.
   Lawn: where the ground is grass (worked out the way the ground shader does it) and two photographed lawns laid over it, with relief. Blades: real blades of grass around you, one draw call.
   Groves: trees, shrubs, stones, benches and lamps. Everything is placed from its position alone, so everyone sees the same park. Pictures: img/grass-*.jpg, ambientCG (see SOURCES.md) */
'use strict';
const Lawn = (() => {
  /* ---- where is it green? ---- */
  const N = 1024; let built = null; // how built-up a place is: the blue of the ground mask, at half its size
  const fr = Math.fround, part = v => fr(v - Math.floor(v)), h1 = (x, y) => { let a = part(fr(fr(x) * fr(123.34))), b = part(fr(fr(y) * fr(456.21))); const d = fr(fr(a * fr(a + fr(45.32))) + fr(b * fr(b + fr(45.32)))); a = fr(a + d); b = fr(b + d); return part(fr(a * b)); }; // h1 of the ground shader, as exact as the graphics chip has it
  function urban(x, z) {
    if (!built) { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(MK.tex.image, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; built = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) built[i] = d[i * 4 + 2]; }
    const u = (x - MK.x0) / MK.size * N - .5, v = (z - MK.z0) / MK.size * N - .5, i = Math.floor(u), j = Math.floor(v), at = (a, b) => built[clamp(b, 0, N - 1) * N + clamp(a, 0, N - 1)]; return lerp(lerp(at(i, j), at(i + 1, j), u - i), lerp(at(i, j + 1), at(i + 1, j + 1), u - i), v - j) / 255;
  }
  const CA = Math.cos(.166), SA = Math.sin(.166);
  /* small squares and playgrounds the city lists as open land, too small to have made it into the baked park outlines */
  const pocket = (x, z) => LandUse.type(x, z) === 'open', park = (x, z) => isPark(x, z) || pocket(x, z);
  function pockets() { const G = LAND_GRID, k = MK.n / MK.size, g = MK.tex.image.getContext('2d'); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#0f0'; for (let b = 0; b < G.height; b++) for (let a = 0; a < G.width; a++) { const x = G.x0 + (a + .5) * G.step, z = G.z0 + (b + .5) * G.step; if (LandUse.at(x, z) === 7 && !isPark(x, z)) g.fillRect((x - G.step / 2 - MK.x0) * k, (z - G.step / 2 - MK.z0) * k, G.step * k, G.step * k); } MK.tex.needsUpdate = true; }
  /* the share of grass in the color of the ground, as in groundMat (world.js) */
  function share(x, z) {
    if (isWater(x, z)) return 0; if (pocket(x, z)) return 1; const pk = smooth(.3, .5, mask(x, z, 1) / 255); if (pk > .95) return 1; const gx = CA * x + SA * z, gz = -SA * x + CA * z, cc = smooth(600, 540, Math.abs(gx)) * smooth(330, 290, Math.abs(gz)), bare = h1(Math.floor(gx / 42) + 7, Math.floor(gz / 30) + 7) > .9 && cc < .5;
    return Math.max(smooth(2300, 2600, -x) * .85, smooth(1700, 2300, x - Math.max(0, -z) * .9) * .85, (1 - smooth(.12, .5, urban(x, z))) * (bare ? .25 : .94), pk);
  }
  const green = (x, z) => x > TX0 + 20 && x < -TX0 - 20 && share(x, z) > .6;
  /* ---- is anything on it? ---- */
  function trail(x, z, pad) { for (let i = Math.floor((x - 4) / TILE); i <= Math.floor((x + 4) / TILE); i++) for (let j = Math.floor((z - 4) / TILE); j <= Math.floor((z + 4) / TILE); j++) { const a = Greenways.tiles.get(tkey(i, j)); if (a) for (const p of a) if (Math.abs(x - p.x) < p.width + pad + 2 && Math.abs(z - p.z) < p.width + pad + 2 && Math.hypot(x - p.x, z - p.z) < p.width + pad + .9) return true; } return false; }
  const used = (x, z, pad = 0) => waterNear(x, z, pad) || !!inTheWay(x, z, SW + .1 + pad, 1.9 + pad) || !!District.near(x, z, .3 + pad) || trail(x, z, pad - .75) || overCut(x, z, .4 + pad) || keepNear(x, z), taken = (x, z) => used(x, z) || !!solidAt(x, z, .1);
  /* squares of eight units: 0 nothing grows here, 1 grass all over, 2 look at each spot. t: the trees that drop leaves on it */
  const cells = new Map(), NINE = [[0, 0], [-3.9, -3.9], [0, -3.9], [3.9, -3.9], [-3.9, 0], [3.9, 0], [-3.9, 3.9], [0, 3.9], [3.9, 3.9]];
  function cell(x, z) {
    const i = Math.floor(x / 8), j = Math.floor(z / 8), k = i * 65536 + j; let q = cells.get(k); if (q) return q; const T = Tiles.get(tkey(Math.floor(x / TILE), Math.floor(z / TILE))); if (!T) return null; if (cells.size > 9000) cells.clear();
    const cx = i * 8 + 4, cz = j * 8 + 4; let g = 0, near = inTheWay(cx, cz, SW + 5.9, 7.6) || trail(cx, cz, 5) || overCut(cx, cz, 6) || solidAt(cx, cz, 5.8); for (const [a, b] of NINE) { if (green(cx + a, cz + b)) g++; if (!near) near = isWater(cx + a, cz + b) || keepNear(cx + a, cz + b) || District.near(cx + a, cz + b, 2.6); }
    q = { v: !g ? 0 : g === 9 && !near ? 1 : 2, park: park(cx, cz), t: g ? T.trees.filter(t => Math.abs(t[0] - cx) < 8 && Math.abs(t[1] - cz) < 8) : null }; cells.set(k, q); return q;
  }
  const open = (x, z) => { const q = cell(x, z); return !!q && (q.v === 1 || q.v === 2 && green(x, z) && !taken(x, z)); };
  /* ---- the pictures ---- */
  const u = { uGrA: { value: null }, uGrB: { value: null }, uGrN: { value: null }, uGrK: { value: 0 } }; let ready = 0;
  const level = () => { u.uGrK.value = ready < 3 ? 0 : { lite: 0, low: 1, phone: 1, med: 2, high: 3, ultra: 3 }[Gfx.lv] ?? 2; };
  function load() { const L = new T3.TextureLoader(), an = Math.min(4, W.r.capabilities.getMaxAnisotropy()); for (const [k, f] of [['uGrA', 'grass-a'], ['uGrB', 'grass-b'], ['uGrN', 'grass-n']]) L.load(`img/${f}.jpg`, t => { t.wrapS = t.wrapT = T3.RepeatWrapping; t.colorSpace = k === 'uGrN' ? T3.NoColorSpace : T3.SRGBColorSpace; t.anisotropy = an; t.needsUpdate = true; u[k].value = t; ready++; level(); }); }
  /* c: color, N: normal, ro: roughness, ao: shading. w: place on the ground, ax, ay: how it changes from pixel to pixel, V: toward the eye.
     Each picture is divided by its own mean color, so it only adds what a photograph knows and the land keeps its color all the way to the horizon. uGrK 1: one look-up. 2: a second lawn mixed in, relief, and the first again eleven units across, so nothing repeats. 3: looks between the blades close by. Only the two color pictures are read with the good filter: it costs up to four reads each time */
  const FN = `
uniform sampler2D uGrA,uGrB,uGrN;uniform float uGrK;
void lawn9(inout vec3 c,inout vec3 N,inout float ro,inout float ao,vec2 w,vec2 ax,vec2 ay,vec3 V,float fd){
const mat2 R=mat2(.8,.6,-.6,.8);vec2 u=w*.5,x=ax*.5,y=ay*.5;float k=1.-smoothstep(34.,62.,fd),X=max(dot(x,x),1e-12),Y=max(dot(y,y),1e-12),lo=.25*log2(X*Y)+10.;
if(uGrK>2.5&&fd<12.){float f=1.-smoothstep(7.,12.,fd),n=fd<5.?7.:4.,h=1.,q=1.,p=1.;vec2 st=V.xz/max(V.y,.2)*.045*f,v=u+st*.5;for(float i=0.;i<7.;i++){if(i>=n)break;q=textureLod(uGrN,v,lo).b;if(q>=h)break;p=q;h-=1./n;v-=st/n;}float a=q-h,b=h+1./n-p;u=v+st/n*clamp(a/max(a+b,.001),0.,1.);}
vec3 a=textureGrad(uGrA,u,x,y).rgb*vec3(7.88,6.2,29.2);
if(uGrK>1.5){float m=smoothstep(.42,.62,d8v(w*.13+3.)*.65+d8v(w*1.1+11.)*.35);if(m>.01)a=mix(a,textureGrad(uGrB,R*u*.85+.37,R*x*.85,R*y*.85).rgb*vec3(14.9,8.9,39.8),m);
float l=dot(textureLod(uGrA,R*w*.087,lo-2.5).rgb,vec3(.3,.6,.1))*7.24;a*=mix(1.,l,.6*smoothstep(3.,14.,fd)*(1.-smoothstep(80.,150.,fd)));
if(k>.01){vec3 n=textureLod(uGrN,u,lo).rgb;N=d8n(N,(n.xy-.498)*2.4*k,x,y);ao=mix(1.,.42+.8*n.b,k);a*=mix(1.,.6+.8*n.b,k*.8);}}
c*=clamp(a,0.,2.8)*mix(vec3(1.12,1.03,.8),vec3(.84,.98,.94),d8v(w*.047+9.));ro=mix(.95,.6,uWet8*.6);}
`;
  const bind = s => { for (const k in u) s.uniforms[k] = u[k]; };
  /* put it into a material that already has the look of gfx8.js. how: when a pixel is grass, 0 to 1. at: its place in the world */
  function sow(m, how, at, far) {
    const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => {
      f.call(m, s, r); bind(s); const F = s.fragmentShader, n = F.lastIndexOf('void main()'); if (n < 0 || !F.includes('#include <clearcoat_normal_fragment_begin>')) return;
      s.fragmentShader = (F.slice(0, n) + FN + F.slice(n)).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nvec3 c9=diffuseColor.rgb,n9=normal;float r9=roughnessFactor;')
        .replace('#include <clearcoat_normal_fragment_begin>', `{float fd9=length(vViewPosition);vec2 x9=dFdx(${at}.xz),y9=dFdy(${at}.xz);if(uGrK>.5&&fd9<${far}.){float w9=${how};if(w9>.01){vec3 c8=c9,m9=n9;float q9=r9,a9=1.;lawn9(c8,m9,q9,a9,${at}.xz,x9,y9,normalize(cameraPosition-${at}),fd9);diffuseColor.rgb=mix(diffuseColor.rgb,c8,w9);normal=normalize(mix(normal,m9,w9));roughnessFactor=mix(roughnessFactor,q9,w9);ao8=mix(ao8,a9,w9);}}}\n#include <clearcoat_normal_fragment_begin>`);
    }; m.customProgramCacheKey = () => key.call(m) + 'lawn'; m.needsUpdate = true;
  }
  return { green, share, park, pockets, open, cell, cells, trail, used, taken, load, level, sow, u, ok: () => ready === 3 };
})();
{ const f = buildUrban; buildUrban = function () { f(); Lawn.pockets(); }; }
{ const f = Gfx.ground; Gfx.ground = function (m, kind) { f.call(this, m, kind); if (kind === 'near') Lawn.sow(m, 'smoothstep(1.005,1.1,c9.g/max(c9.r,.0001))', 'vW', 150); }; }
/* lawns that belong to a place are modelled: level, and a green with little blue in it. Bronze, signs and awnings are not like that */
{ const f = Gfx.dress; Gfx.dress = function (m, kind) { const had = !m || m.userData.g8, o = f.call(this, m, kind); if (!had && m === MAT.vc) Lawn.sow(m, 'step(.9,abs(vN8.y))*step(uUg,.5)*smoothstep(2.3,2.7,c9.g/max(c9.b,.0001))*smoothstep(1.1,1.16,c9.g/max(c9.r,.0001))*(1.-smoothstep(4.6,5.2,c9.g/max(c9.r,.0001)))', 'vW8', 90); return o; }; }
{ const f = Gfx.init; Gfx.init = function () { f.call(this); Lawn.load(); Blades.init(); }; }
{ const f = Gfx.set; Gfx.set = function (...a) { f.apply(this, a); Lawn.level(); Blades.size(); }; }

/* ---------------- blades ---------------- */
/* a square of spots that moves along with you: the ones you leave behind come up again in front. Each spot is worked out once, a few hundred a frame.
   A, B and D keep all of them; a, b and c are what the graphics card gets, and that is only what the camera can see */
const Blades = {
  LV: { ultra: [34, .54], high: [27, .6], med: [17, .7] }, R: 0, n: 0, sp: .6, live: 0, todo: [], at: 0, ox: 1e9, oz: 1e9,
  u: { uR9: { value: 27 }, uW9: { value: .4 }, uFoot9: { value: V3(0, -999, 0) } },
  geo() { // one clump: seven blades, five more close to you, a daisy and three fallen leaves; the last two only show where they are wanted. tip9: how high up, and which part (0 blade, .2 only near, 1 stem, 1.3 heart, 1.5 petal, 2 leaf)
    const P = [], S = [], K = [], I = [], R = new RNG(4711), v = (x, y, z, sx, sz, h, k) => { P.push(x, y, z); S.push(sx, sz); K.push(h, k); return P.length / 3 - 1; };
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + R.r(-.3, .3), r = R.r(.02, .21), t = R.r(0, TAU), h = R.r(.55, 1), w = R.r(.006, .0095), l = R.r(.12, .5), k = i > 6 ? .2 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, sx = Math.cos(t) * w, sz = Math.sin(t) * w, dx = -Math.sin(t) * l * .34, dz = Math.cos(t) * l * .34; const A = v(x, 0, z, -sx, -sz, 0, k), B = v(x, 0, z, sx, sz, 0, k), c = v(x + dx * .3, h * .58, z + dz * .3, -sx * .8, -sz * .8, .58 * h, k), d = v(x + dx * .3, h * .58, z + dz * .3, sx * .8, sz * .8, .58 * h, k), e = v(x + dx, h, z + dz, 0, 0, h, k); I.push(A, B, c, c, B, d, c, d, e); }
    { const a = v(0, 0, 0, -.004, 0, 0, 1), b = v(0, 0, 0, .004, 0, 0, 1), c = v(0, 1.18, 0, -.003, 0, 1.1, 1), d = v(0, 1.18, 0, .003, 0, 1.1, 1); I.push(a, b, c, c, b, d); }
    for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, q = o => [Math.cos(t + o) * .044, Math.sin(t + o) * .044], [a, b] = q(-.36), [c, d] = q(.36); I.push(v(0, 1.17, 0, 0, 0, 1.2, 1.5), v(0, 1.23, 0, c, d, 1.4, 1.5), v(0, 1.23, 0, a, b, 1.4, 1.5)); }
    { const q = [0, 1, 2, 3].map(i => v(0, 1.24, 0, Math.cos(i * Math.PI / 2) * .013, Math.sin(i * Math.PI / 2) * .013, 1.4, 1.3)); I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4, x = Math.cos(a) * .19, z = Math.sin(a) * .19, t = R.r(0, TAU), c = Math.cos(t) * .055, s = Math.sin(t) * .055, y = .02 + i * .012, q = [[-1, 0], [0, -.7], [1, 0], [0, .7]].map(([m, n], j) => v(x, y + (j % 2 ? .03 : 0), z, m * c - n * s, m * s + n * c, .05, 2)); I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
    const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('side9', new T3.Float32BufferAttribute(S, 2)); g.setAttribute('tip9', new T3.Float32BufferAttribute(K, 2)); g.setIndex(I); return g;
  },
  init() {
    const m = this.mat = new T3.MeshStandardMaterial({ roughness: .86, metalness: 0, side: T3.DoubleSide }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, { uT9: U.time, uDet: Gfx.u.uDet, uAer: Gfx.u.uAer, uAerK: Gfx.u.uAerK, uSunD9: U.sun, uSunP: Gfx.u.uSunP });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 a9,b9,c9;attribute vec2 side9,tip9;uniform float uT9,uR9,uW9,uAerK;uniform vec3 uFoot9;uniform sampler2D uAer;uniform highp sampler2DArray uDet;varying vec3 vC9;varying float vH9;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
/* the color of the ground under it: the same sums as groundMat and lawn9 */
vec3 soil9(vec2 p){float gr=n1(p*.9)*.35+n1(p*4.)*.4+n1(p*.11)*.25;vec3 c=mix(vec3(.075,.125,.04),vec3(.175,.2,.07),gr);c=mix(c,vec3(.2,.175,.085),smoothstep(.55,.95,n1(p*.013+3.))*.55);vec2 g=mat2(.98625,-.16524,.16524,.98625)*p;c*=.75+.35*h1(floor(g/vec2(42.,30.)));vec3 e=textureLod(uAer,(p-vec2(${MK.x0}.,${MK.z0}.))/${MK.size}.,0.).rgb;c=mix(c,e*(.62+.6*gr)*vec3(.92,1.12,.7),uAerK*.4);return c*mix(vec3(1.12,1.03,.8),vec3(.84,.98,.94),textureLod(uDet,vec3((p*.047+9.)/32.,9.),0.).a);}`)
        .replace('#include <beginnormal_vertex>', `float co9=cos(b9.x),si9=sin(b9.x);mat2 m9=mat2(co9,si9,-si9,co9);vec2 fa9=m9*vec2(-side9.y,side9.x)*40.;vec3 objectNormal=normalize(vec3(fa9.x,1.,fa9.y));`)
        .replace('#include <begin_vertex>', `float d9=distance(a9.xz,cameraPosition.xz),s9=a9.w*(1.-smoothstep(uR9*.68,uR9*.97,d9))*smoothstep(0.,.5,uT9-b9.w),k9=tip9.y;
if(k9>.5&&(k9<1.8?abs(b9.z-1.):abs(b9.z-2.))>.5)s9=0.;if(k9>.1&&k9<.5)s9*=1.-smoothstep(9.,15.,d9);vec3 transformed=vec3(a9.x,a9.y-40.,a9.z);vH9=tip9.x;vC9=vec3(0.);
if(s9>.004){float h=min(tip9.x,1.2);vec2 q=m9*(position.xz*(k9>1.8?1.4:.55+1.9*s9)+side9*(k9>.5?1.+d9*.03:1.+d9*.11));
/* wind, and the grass gives way where you walk */vec2 w=vec2(.83,.55)*(.25+.6*sin(uT9*1.5+a9.x*.27+a9.z*.19)+.22*sin(uT9*3.7+a9.x*.8-a9.z*.6))*uW9;vec2 f=a9.xz-uFoot9.xz;float l=length(f);w+=f/max(l,.05)*(1.-smoothstep(.2,.8,l))*1.5*step(abs(uFoot9.y-a9.y),1.6);if(k9>1.8)w*=0.;w*=h*h*s9;
transformed=vec3(a9.x+q.x+w.x,a9.y+(k9>1.8?position.y:position.y*s9*(1.-.4*min(1.,dot(w,w)/(s9*s9)))),a9.z+q.y+w.y);
vec3 g=soil9(a9.xz);vC9=k9>1.4?c9.rgb*c9.rgb:k9>1.2?vec3(.85,.42,.03):g*mix(.68,1.7,min(h,1.))*(.82+.36*b9.y)*mix(vec3(1.),vec3(1.18,1.02,.66),step(.8,b9.y)*h);}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC9;varying float vH9;uniform vec3 uSunD9,uSunP;').replace('#include <color_fragment>', 'diffuseColor.rgb=vC9;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
        /* sun through the blades when you look toward it, but not in the shade */.replace('#include <aomap_fragment>', `#include <aomap_fragment>\n{vec3 L=normalize((viewMatrix*vec4(uSunD9,0.)).xyz);float b=pow(max(dot(-normalize(vViewPosition),L),0.),3.),l=clamp(dot(reflectedLight.directDiffuse,vec3(2.))/max(dot(vC9*uSunP,vec3(1.)),.0001),0.,1.);reflectedLight.directDiffuse+=vC9*uSunP*vec3(.9,1.1,.4)*b*l*clamp(vH9,0.,1.)*.45;reflectedLight.indirectDiffuse*=mix(.55,1.1,clamp(vH9,0.,1.));}`);
    }; m.customProgramCacheKey = () => 'blades9';
    const o = this.o = new T3.Mesh(this.geo(), m); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; o.visible = false; o.matrixAutoUpdate = false; o.name = 'blades'; W.scene.add(o); this.size();
  },
  size() {
    if (!this.o) return; const L = this.LV[Gfx.lv]; this.live = 0; this.todo.length = 0; this.at = 0; this.ox = 1e9; if (!L) { this.n = 0; this.o.visible = false; return; } if (this.n && this.R === L[0]) return;
    [this.R, this.sp] = L; const n = this.n = 2 * Math.ceil(this.R / this.sp), q = n * n, g = this.o.geometry; this.u.uR9.value = this.R; this.A = new Float32Array(q * 4); this.B = new Float32Array(q * 4); this.D = new Uint8Array(q * 4); g.dispose(); delete g._maxInstanceCount;
    [this.a, this.b, this.c] = [['a9', Float32Array], ['b9', Float32Array], ['c9', Uint8Array, true]].map(([k, T, norm]) => { const a = new T3.InstancedBufferAttribute(new T(q * 4), 4, !!norm); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.instanceCount = 0;
    /* nearest first when everything has to be done again */ this.ring = []; const h = n / 2; for (let i = -h; i < h; i++) for (let j = -h; j < h; j++) if (Math.hypot(i + .5, j + .5) < h) this.ring.push([i, j]); this.ring.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]);
  },
  slot(i, j) { const n = this.n; return ((i % n + n) % n) * n + (j % n + n) % n; },
  FL: [[250, 246, 236], [252, 214, 74], [186, 140, 226], [250, 246, 236], [240, 150, 180]],
  /* what grows at spot i, j. false: the land there is not up yet */
  grow(i, j) {
    const s = this.slot(i, j), h = hash2(i, j), k = hash2(j + 977, i - 311), sp = this.sp, x = (i + .12 + h * .76) * sp, z = (j + .12 + k * .76) * sp, A = this.A, o = s * 4, was = A[o + 3] > 0; A[o + 3] = 0; const q = Lawn.cell(x, z); if (!q) return false; let on = q.v && (q.v === 1 || Lawn.green(x, z) && !Lawn.taken(x, z));
    if (on) {
      /* a mown lawn, longer in parks away from the street, tall in patches */ const w = Groves.noise(x * .06, z * .06), r = hash2(i * 3 + 1, j * 5 + 2), sz = (q.park && q.v === 1 ? w > .62 ? .3 : w > .45 ? .2 : .14 : .12) * (.75 + .5 * r); let kind = 0, c = null;
      for (const t of q.t) { const d = Math.hypot(t[0] - x, t[1] - z); if (d < .25 + t[2] * .1) on = 0; else if (d < t[2] * 1.5 + .6 && r < .62) { kind = 2; const l = C(leafOf(kindOf(t[0], t[1], t[2]), t[0], t[1])); if (kindOf(t[0], t[1], t[2]) === 'spruce') kind = 0; else c = [l.r, l.g, l.b].map(v => Math.sqrt(v * (.7 + r * .7)) * 255); } }
      if (!kind && q.park && q.v === 1 && w > .5 && h < .11 && k > .35) { kind = 1; c = this.FL[(Groves.noise(x * .11 + 40, z * .11) * 9 | 0) % 5]; }
      if (on) { A[o] = x; A[o + 1] = terr(x, z) - .012; A[o + 2] = z; A[o + 3] = sz; const B = this.B; B[o] = h * 44; B[o + 1] = hash2(i + 71, j * 7); B[o + 2] = kind; B[o + 3] = U.time.value; if (c) { const D = this.D; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; } }
    }
    this.live += (A[o + 3] > 0 ? 1 : 0) - (was ? 1 : 0); return true;
  },
  tick() {
    const o = this.o; if (!this.n || !o) return; const p = W.cam.getWorldPosition(this.v || (this.v = V3())), off = W.miniScene || W.ug > .5 || Under() || p.x < TX0 + 40 || p.x > 14000 || p.y - terr(p.x, p.z) > this.R * 1.2; if (off) { o.visible = false; return; }
    const n = this.n, h = n / 2, sp = this.sp, i = Math.floor(p.x / sp), j = Math.floor(p.z / sp), di = i - this.ox, dj = j - this.oz;
    if (di || dj) {
      if (Math.abs(di) >= h || Math.abs(dj) >= h) { this.A.fill(0); this.live = 0; this.todo = this.ring.map(([a, b]) => [i + a, j + b]); this.at = 0; }
      else { const in0 = (a, b) => a >= this.ox - h && a < this.ox + h && b >= this.oz - h && b < this.oz + h; for (let a = i - h; a < i + h; a++) { if (a >= this.ox - h && a < this.ox + h) { if (dj) for (let b = dj > 0 ? this.oz + h : j - h; b < (dj > 0 ? j + h : this.oz - h); b++) this.todo.push([a, b]); } else for (let b = j - h; b < j + h; b++) if (!in0(a, b)) this.todo.push([a, b]); } }
      this.ox = i; this.oz = j;
    }
    if (this.at < this.todo.length) {
      const t0 = performance.now(), e = this.todo.length; let c = 0; while (this.at < e) { const q = this.todo[this.at++]; if (q[0] < i - h || q[0] >= i + h || q[1] < j - h || q[1] >= j + h) continue; if (!this.grow(q[0], q[1])) { q[2] = (q[2] || 0) + 1; if (q[2] < 40) this.todo.push(q); } if (++c % 32 === 0 && performance.now() - t0 > 1.2) break; }
      if (this.at > 4000 || this.at >= this.todo.length) { this.todo.splice(0, this.at); this.at = 0; } this.fresh = 1;
    }
    o.visible = this.live > 0; const P = Game.P, F = this.u.uFoot9.value; if (Game.mode === 'street' && P) F.set(P.x, P.y ?? terr(P.x, P.z), P.z); else F.y = -999; this.u.uW9.value = .34 + .5 * (W.wetT || 0) + (W.weather === 'snow' ? .25 : 0);
  },
  /* pick out the clumps in view, just before the picture is drawn */
  cull(cam) {
    const o = this.o; if (!o || !o.visible || !this.n) return; cam.updateMatrixWorld(); const m = this.m || (this.m = new T3.Matrix4()), was = this.w || (this.w = new T3.Matrix4()); m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!this.fresh && m.equals(was)) return; was.copy(m); this.fresh = 0;
    const e = m.elements, A = this.A, B = this.B, D = this.D, a = this.a.array, b = this.b.array, c = this.c.array, N = this.n * this.n * 4; let k = 0;
    for (let i = 0; i < N; i += 4) { if (!(A[i + 3] > 0)) continue; const x = A[i], y = A[i + 1], z = A[i + 2], w = e[3] * x + e[7] * y + e[11] * z + e[15] + 1.4; if (w < 0 || Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) > w || Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) > w) continue; for (let j = 0; j < 4; j++) { a[k + j] = A[i + j]; b[k + j] = B[i + j]; c[k + j] = D[i + j]; } k += 4; }
    o.geometry.instanceCount = k / 4; for (const t of [this.a, this.b, this.c]) { t.clearUpdateRanges(); t.addUpdateRange(0, k); t.needsUpdate = k > 0; }
  }
};
{ const f = updateWorld; updateWorld = function (dt) { f(dt); if (Gfx.pm) Blades.tick(); }; }
{ const f = renderFrame; renderFrame = function () { if (Gfx.pm) Blades.cull(W.cam); f(); }; }

/* ---------------- groves ---------------- */
const Groves = {
  off: /[?&]nogrove/.test(location.search),
  noise(x, z) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash2(i, j), hash2(i + 1, j), a), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), a), b); },
  /* the share of spots that get a tree: groves and glades in parks, lines of trees along old field edges, one here and there in a yard */
  share(x, z, yard) { const n = this.noise(x / 46 + 9, z / 46), e = Math.abs(this.noise(x / 90 - 30, z / 90 + 12) - .5); if (Lawn.park(x, z)) return n > .5 ? .55 : n > .36 ? .27 : .1; if (yard) return .3; return e < .03 ? .75 : n > .56 ? .45 : .1; },
  /* Two players must see the same tree in the same place, whatever loaded first. So a tree looks only at what never changes: the walls of its own tile and the fixed places. What the next tile brings is settled afterward, from both sides, by clash() */
  FIX: { place: 1, tower: 1, cut: 1, land: 1, mark: 1 }, SOFT: { car: 1, prop: 1 },
  hit(o, x, z, pad) { if (this.SOFT[o.tag]) pad = Math.min(pad, .7); const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.c - dz * o.s) < o.w + pad && Math.abs(dx * o.s + dz * o.c) < o.d + pad; },
  solid(own, x, z, pad) { for (let i = Math.floor((x - pad) / CC); i <= Math.floor((x + pad) / CC); i++) for (let j = Math.floor((z - pad) / CC); j <= Math.floor((z + pad) / CC); j++) for (const o of COL.get(ckey(i, j)) || []) if (o.y0 < -1e8 && (this.FIX[o.tag] || own.has(o)) && this.hit(o, x, z, pad)) return true; return false; },
  homes: T => T.lots.filter(L => L.k === 'house' || L.k === 'row' || L.por),
  /* not across somebody's front door */
  door(L, x, z) { const c = Math.cos(L.ry), s = Math.sin(L.ry), dx = x - L.x, dz = z - L.z, f = dx * s + dz * c - L.d / 2; return f > -1 && f < 8 && Math.abs(dx * c - dz * s) < 1.7; },
  crown: s => s * 1.15 + .4,
  /* how far the leaves really reach, by the kind of tree the game will draw there */
  LEAF: { oak: 1.69, plane: 1.58, maple: 1.43, spruce: 1.15, pear: .92 }, reach(x, z, s) { return this.LEAF[kindOf(x, z, s)] * s; },
  /* would leaves reaching out r and up h touch a train? Every line close by is asked, since a bank or a bridge can put a train level with the crown of a tree below it */
  train(x, z, r, h) { if (!Fix.G) return false; const y = terr(x, z); let bad = false; Fix.rails(x, z, 22, q => { if (bad) return; const l = q[2], c = Math.cos(q[4]), s = Math.sin(q[4]), dx = x - q[0], dz = z - q[1]; if (Math.abs(dx * s + dz * c) > 4 || Math.abs(dx * c - dz * s) > l.off(q[3]) + Sub.swing(l, q[3]) + 1.9 + r) return; const Y = l.y(q[3]); if (l.kd(q[3]) !== 2 && y + h > Y && y < Y + 4.6) bad = true; }); return bad; },
  /* room for the trunk, and for the crown where something runs above the ground. s: size of the tree */
  room(own, x, z, s) {
    const c = s * 1.15; if (waterNear(x, z, 1.3) || overCut(x, z, 1.4 + c * .6) || NOTREE.some(n => Math.hypot(n[0] - x, n[1] - z) < n[2]) || District.near(x, z, 1.1) || Lawn.trail(x, z, .9)) return false;
    for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) if (keepNear(x + a * (c + .8), z + b * (c + .8))) return false;
    /* nor where people wait */ if (nearbyStops(x, z, 24).some(q => q.sp && q.sp.some(p => Math.hypot(p.x - x, p.z - z) < 3.4))) return false;
    /* nor on the way to a fight with the Tow Crew */ if (LOTS.some(l => !l.dead && Math.hypot(l.x + Math.sin(l.ry) * 17 - x, l.z + Math.cos(l.ry) * 17 - z) < 3)) return false;
    let bad = false; Knit.near(-1, x, z, 24, (r, d, s2) => { if (bad || r.gone || r.kd(s2) === 2) return; if (d < r.w + (!r.c || r.lifted(s2) ? c + 1.4 : SW + 1)) bad = true; }); if (bad || Route.hit(x, z, .3 + s * 1.05)) return false;
    const k = nearTrack(x, z, 16); if (k && k.d < LN[k.id].off(k.s) + 2.4 + c * .8 && LN[k.id].kd(k.s) !== 2) return false; if (this.train(x, z, this.reach(x, z, s), 4.6 * s)) return false;
    return !this.solid(own, x, z, this.crown(s));
  },
  plant(T) {
    if (this.off || T.i * TILE < TX0) return; const R = new RNG(T.i * 92821 + T.j * 68917 + 5), X = T.i * TILE, Z = T.j * TILE, H = this.homes(T), own = new Set(T.colO), n0 = T.trees.length;
    for (let gz = 4; gz < TILE - 1; gz += 8) for (let gx = 4; gx < TILE - 1; gx += 8) {
      const x = X + gx + R.r(-2.4, 2.4), z = Z + gz + R.r(-2.4, 2.4), s0 = R.f(), q = R.f(), v = R.i(0, 8), b = R.f(); if (T.trees.length - n0 > 90 || !Lawn.green(x, z) || LandUse.forest(x, z)) continue; const yard = H.some(L => Math.abs(L.x - x) < 17 && Math.abs(L.z - z) < 17); if (q > this.share(x, z, yard)) continue;
      /* a smaller tree where a big one has no room */ let s = yard ? 1.35 + s0 * 1.1 : 1.7 + s0 * 1.5; if (!this.room(own, x, z, s) && !this.room(own, x, z, s = 1 + s0 * .35)) continue; if (T.trees.some(t => Math.hypot(x - t[0], z - t[1]) < 3 + (s + t[2]) * .55) || H.some(L => this.door(L, x, z))) continue;
      const t = [x, z, s, v], r = .1 + s * .085; t.g9 = 1; T.trees.push(t); T.colO.push(addCol(x, z, r, r, 0, 'prop')); if (b < .42) this.shrub(T, own, x, z, s, b);
    }
    this.pockets(T, own, H); T.groves = T.trees.length - n0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const N = (i || j) && Tiles.get(tkey(T.i + i, T.j + j)); if (N) { this.clash(T, N); if (this.clash(N, T)) this.redraw(N); } }
  },
  /* a small green with streets round it, or a narrow one: is there little park 18 units away, and next to none at 36? bare: no tree near, so the edge of a larger park counts too */
  pocket(x, z, bare) { let a = 0, b = 0; for (let i = 0; i < 12; i++) { const c = Math.cos(i * TAU / 12), s = Math.sin(i * TAU / 12); a += Lawn.park(x + c * 18, z + s * 18) ? 1 : 0; b += Lawn.park(x + c * 36, z + s * 36) ? 1 : 0; } return a < 4 || a < 6 && b < 3 || bare && a < 8; },
  /* those get their trees whatever the noise says: a few tries in every square of 8 units */
  pockets(T, own, H) {
    for (let j = 0; j < TILE / 8; j++) for (let i = 0; i < TILE / 8; i++) for (let k = 0; k < 6; k++) {
      const X = T.i * TILE + i * 8, Z = T.j * TILE + j * 8, x = X + 1 + 6 * hash2(X * 3 + k, Z * 7 + 1), z = Z + 1 + 6 * hash2(X * 5 + 2, Z * 3 + k); if (!Lawn.park(x, z) || !Lawn.green(x, z) || LandUse.forest(x, z)) continue; if (!this.pocket(x, z, !T.trees.some(t => Math.hypot(x - t[0], z - t[1]) < 13))) break;
      const q = hash2(X + 9, Z + 4); let s = 1.45 + q * .8; if (!this.room(own, x, z, s) && !this.room(own, x, z, s = 1 + q * .25)) continue; if (T.trees.some(t => Math.hypot(x - t[0], z - t[1]) < 3.4 + (s + t[2]) * .6) || H.some(L => this.door(L, x, z))) continue;
      const t = [x, z, s, q * 8 | 0], r = .1 + s * .085; t.g9 = 1; T.trees.push(t); T.colO.push(addCol(x, z, r, r, 0, 'prop')); if (q < .45) this.shrub(T, own, x, z, s, q); break;
    }
  },
  shrub(T, own, x, z, s, b) { for (let i = 0; i < 1 + (b < .2); i++) { const a = b * 60 + i * 2.2, d = 1.1 + s * .5 + i * .7, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (!Lawn.green(u, v) || Lawn.used(u, v, .8) || this.solid(own, u, v, .7) || Route.hit(u, v, .9)) continue; const t = [u, v, .8 + hash2(u * 9 | 0, v * 9 | 0) * .7]; if (this.train(u, v, t[2], 1.5)) continue; t.bush = t.g9 = 1; T.bush.push(t); } },
  /* takes the trees out of A that stand in a wall or a doorway of B */
  clash(A, B) {
    const X = B.i * TILE, Z = B.j * TILE, near = t => t.g9 && t[0] > X - 30 && t[0] < X + TILE + 30 && t[1] > Z - 30 && t[1] < Z + TILE + 30; if (!A.trees.some(near)) return 0; const W9 = B.colO.filter(o => o.y0 < -1e8 && !this.SOFT[o.tag]), H = this.homes(B), out = t => near(t) && (W9.some(o => this.hit(o, t[0], t[1], t.bush ? .7 : this.crown(t[2]))) || !t.bush && H.some(L => this.door(L, t[0], t[1]))), n = A.trees.length;
    A.trees = A.trees.filter(t => { if (!out(t)) return true; const i = A.colO.findIndex(o => o.tag === 'prop' && o.x === t[0] && o.z === t[1]); if (i >= 0) { rmCol(A.colO[i]); A.colO.splice(i, 1); } return false; }); const m = A.bush.length; A.bush = A.bush.filter(t => !out(t)); return n - A.trees.length + m - A.bush.length;
  },
  redraw(T) { for (const [k, lod, G] of [['t0', 2, T.g0], ['t1', 1, T.g1], ['t2', 0, T.g2]]) { if (!G) continue; if (T[k]) disposeTree(T[k]); const m = T[k] = treesMesh(lod ? T.trees : [...T.trees, ...T.bush], lod); if (m) { G.add(m); freeze(m); } } tileDetail(T); },
  /* up close: stones among the trees, tables in the clearings, and a bench and a lamp every so often along a path */
  furnish(T) {
    if (this.off) return null; const M = new Merge(), g = new GB(), R = new RNG(T.i * 5557 + T.j * 7121 + 3), free = (x, z, r) => Lawn.green(x, z) && !Lawn.taken(x, z) && !solidAt(x, z, r) && !inTheWay(x, z, SW + r + .3, 2.4 + r) && !Route.hit(x, z, r + .5) && !waterNear(x, z, r), put = (k, x, z, ry, w, d, h) => { M.add(k, x, terr(x, z) - .02, z, 1, 1, 1, ry, propCol); T.col2.push(addCol(x, z, w, d, ry, 'prop')); };
    for (let i = 0; i < 26; i++) {
      const x = (T.i + R.f()) * TILE, z = (T.j + R.f()) * TILE, k = R.f(), a = R.r(0, TAU), s = R.r(.3, .85); if (!Lawn.park(x, z)) continue; const n = this.noise(x / 46 + 9, z / 46);
      if (k < .5 && n > .45) { if (!free(x, z, s + .2)) continue; const y = terr(x, z), c = R.pick(['#8b887f', '#7d7a73', '#98948a', '#6f7069']); g.add('ico', x, y + s * .16, z, s, s * .55, s * .78, c, { ry: a, jit: .35 }); if (k < .25) g.add('ico', x + Math.cos(a) * s * 1.2, y + s * .08, z + Math.sin(a) * s * 1.2, s * .5, s * .32, s * .45, c, { ry: a * 2, jit: .35 }); T.col2.push(addCol(x, z, s * .7, s * .55, a, 'prop')); }
      else if (k > .9 && n < .5 && free(x, z, 1.5) && Math.abs(terr(x + 1, z) - terr(x - 1, z)) + Math.abs(terr(x, z + 1) - terr(x, z - 1)) < .22) put('y_picnic', x, z, a, .9, .8);
    }
    const P = Greenways.tiles.get(tkey(T.i, T.j)); if (P) P.forEach((p, i) => {
      if (p.deck !== undefined || !Lawn.park(p.x, p.z) || p.surface !== 'hard' && p.surface !== 'gravel') return; const q = Math.abs(Math.round(p.x * 1.7 + p.z * 2.3)) % 18, dx = p.c.x - p.a.x, dz = p.c.z - p.a.z, l = Math.hypot(dx, dz) || 1, sd = hash2(p.x | 0, p.z | 0) < .5 ? 1 : -1, nx = dz / l * sd, nz = -dx / l * sd, at = o => [p.x + nx * (p.width + o), p.z + nz * (p.width + o)], ry = Math.atan2(-nx, -nz);
      if (q === 4) { const [x, z] = at(.75); if (free(x, z, .5) && !Lawn.trail(x, z, -.4)) { put('prop_bench', x, z, ry, .85, .3); const u = x + dx / l * 1.5, v = z + dz / l * 1.5; if (hash2(x | 0, z | 0) < .45 && free(u, v, .35) && !Lawn.trail(u, v, -.4)) put('prop_bin', u, v, ry, .3, .28); } }
      else if (q === 11) { const [x, z] = at(.55); if (free(x, z, .2) && !Lawn.trail(x, z, -.5)) { const y = terr(x, z) - .05; g.bx(x, y, z, .3, .22, .3, '#23302a'); g.cyl(x, y, z, .055, 3.1, '#23302a'); g.bx(x, y + 3.05, z, .3, .07, .3, '#23302a'); g.bx(x, y + 3.12, z, .23, .36, .23, '#ffe0a6', { glow: -4 }); g.pyr(x, y + 3.48, z, .2, .2, '#23302a'); T.col2.push(addCol(x, z, .1, .1, 0, 'prop')); } }
    });
    const G = new T3.Group(), m = M.mesh(MAT.vc); if (m) G.add(m); if (g.p.length) { const r = g.mesh(); r.castShadow = r.receiveShadow = true; G.add(r); } return G.children.length ? G : null;
  }
};
{ const f = planTile; planTile = Object.defineProperty((i, j) => { const T = f(i, j); if (!planTile.raw) Groves.plant(T); return T; }, 'raw', { get: () => f.raw, set: v => { f.raw = v; } }); }
{ const f = layer2; layer2 = function (T) { const G = f(T), m = Groves.furnish(T); if (m) G.add(m); return G; }; }
