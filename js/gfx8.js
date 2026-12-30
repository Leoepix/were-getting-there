/* gfx8.js: the version 8 look.
   Surface detail comes from one small stack of textures made at load time from procedural noise: each layer holds a normal map (red, green), a roughness map (blue)
   and a height that doubles as ambient occlusion (alpha). The same shader code is added to every material in the game, so nothing had to be modelled again.
   On top of that: a high dynamic range sky that also lights the city, screen-space ambient occlusion, motion blur, one planar mirror (rivers, wet streets, polished floors),
   light through skin and leaves, windows set back into their walls, GPU particles and small rooftop and wall clutter (greebles). */
'use strict';
/* Soft sun shadows. A light whose shadow.radius is above 1 (only the sun, see Gfx.soft) gets this filter: it looks for what blocks the light, then blurs by how far away that is,
   so a shadow is sharp where it touches and soft further off. radius picks the samples: 2 is 10 to look and 12 to blur, 3 is 16 and 20. Only pixels at the edge of a shadow pay for the blur. It fades out at the edge of the map. */
const SOFT8 = `// Rotate one unit vector instead of computing trigonometry per sample.
vec2 d8o(float i,float n,inout vec2 dir){
  vec2 o=dir*sqrt((i+.5)/n);
  dir=mat2(-0.737366696,0.675492676,-0.675492676,-0.737366696)*dir;
  return o;
}
float d8c(sampler2D m,vec2 uv,float z,vec2 px){vec2 q=uv/px-.5,f=fract(q);q=(floor(q)+.5)*px;return mix(mix(texture2DCompare(m,q,z),texture2DCompare(m,q+vec2(px.x,0.),z),f.x),mix(texture2DCompare(m,q+vec2(0.,px.y),z),texture2DCompare(m,q+px,z),f.x),f.y);}
float d8soft(sampler2D m,vec2 size,float k,vec3 p){vec2 px=1./size;vec3 dx=dFdx(p),dy=dFdy(p);float dt=dx.x*dy.y-dx.y*dy.x;vec2 sl=abs(dt)>1e-12?vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/dt:vec2(0.);sl=clamp(sl,-1.2,1.2);
float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),nb=k>2.5?16.:10.,ns=k>2.5?20.:12.,R=.0055,zb=0.,n=0.;
vec2 initial=vec2(cos(a),sin(a)),dir=initial;
for(float i=0.;i<16.;i++){if(i>=nb)break;vec2 o=d8o(i,nb,dir)*R;if(i<.5)o=vec2(0.);float z=unpackRGBAToDepth(texture2D(m,p.xy+o)),h=p.z+dot(sl,o)-.0005;if(z<h){zb+=z;n++;}}
if(n<.5)return 1.;float w=clamp((p.z-zb/n)*.11,1.2*px.x,R),s=0.;
dir=initial;
if(n>nb-.5)s=ns;/* all dark, no need to look closer */else for(float i=0.;i<20.;i++){if(i>=ns)break;vec2 o=d8o(i,ns,dir)*w;s+=1.-d8c(m,p.xy+o,p.z+dot(sl,o)-.0002-w*.04,px);}s=ns-s;
vec2 e=abs(p.xy-.5);return mix(s/ns,1.,smoothstep(.43,.495,max(e.x,e.y)));}
`;
{ const K = 'shadowmap_pars_fragment', a = 'float getShadow( sampler2D shadowMap', b = '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', S = T3.ShaderChunk[K]; if (S.includes(a) && S.includes(b)) T3.ShaderChunk[K] = S.replace(a, SOFT8 + a).replace(b, b + '\n if(shadowRadius>1.5)shadow=d8soft(shadowMap,shadowMapSize,shadowRadius,shadowCoord.xyz);else{').replace(/(#elif defined\( SHADOWMAP_TYPE_VSM \))/, '}\n$1'); else console.warn('gfx8: soft shadows left out, three.js has changed'); }
const Gfx = {
  /* what each picture setting turns on. aut lets the game drop to a cheaper level by itself */
  /* ss: soft sun shadows, see SOFT8. nz: procedural grain, 1 grain and broad patches, 2 also hides the repeat of the texture stack */
  /* vf: steps taken through the fog looking for shafts of light. */
  /* phone: a smaller grid around you, fewer pixels, and shadows redrawn every third frame at a quarter of the size */
  L: { lite: { n: 'Phone, fastest', d: 0, env: 0, ao: 0, mb: 0, mir: 0, fx: .2, gr: 0, px: 5.5e5, aa: 0, sh: 1024, sf: 3, grid: { r: 2.5, g1: 1.4, k1: 1.9, g2: .95, k2: 1.35 } },
    phone: { n: 'Phone', nz: 1, d: 1, env: 0, ao: .5, mb: 0, mir: 0, fx: .3, gr: 0, px: 5.5e5, aa: 2, sh: 1024, sf: 3, grid: { r: 3, g1: 1.6, k1: 2.1, g2: .95, k2: 1.35 } },
    low: { n: 'Low', d: 0, env: 0, ao: 0, mb: 0, mir: 0, fx: .35, gr: 0 }, med: { n: 'Medium', nz: 1, ss: 2, d: 1, env: 1, ao: .5, mb: 0, mir: 0, fx: .6, gr: 1 }, high: { n: 'High', nz: 2, ss: 2, d: 2, env: 1, ao: 1, mb: 1, mir: .3, fx: 1, gr: 1, vf: 8 }, ultra: { n: 'Ultra', nz: 2, ss: 3, d: 2, env: 1, ao: 2, mb: 1, mir: .5, fx: 1.5, gr: 1, vf: 16 } },
  lv: 'high', q: null, mirror: null, u: {
    uDet: { value: null }, uNz8: { value: 2 }, uQ8: { value: 2 }, uWet8: { value: 0 }, uSunP: { value: new T3.Color() }, uRefl: { value: null }, uReflM: { value: new T3.Matrix4() }, uReflY: { value: 0 }, uReflA: { value: 0 }, uThreat: { value: 0 }, uUg: { value: 0 }, uAer: { value: null }, uAerK: { value: 0 }
  },
  set(k, quiet) { if (!this.L[k]) k = 'high'; this.lv = k; this.q = this.L[k]; this.u.uQ8.value = this.q.d; this.soft(); if (!this.q.mir) this.u.uReflA.value = 0; this.env(true); if (!quiet && typeof UI === 'object') UI.toast('Graphics: ' + this.q.n); },
  soft() { this.u.uNz8.value = this.q.nz || 0; if (typeof W === 'object' && W.sunL) W.sunL.shadow.radius = this.q.ss || 1; },
  /* ---- the texture stack ---- */
  N: 256, layers: ['asphalt', 'concrete', 'brick', 'earth', 'metal', 'stone', 'rock', 'cloth', 'tile', 'noise', 'grain'],
  bake() {
    const N = this.N, K = this.layers.length, D = new Uint8Array(N * N * 4 * K), P = 1024, R = new Float32Array(P * P > 0 ? 4096 : 0); { const q = new RNG(88); for (let i = 0; i < 4096; i++) R[i] = q.f(); }
    const h = (x, y, p, s) => R[((x % p + p) % p * 73 + (y % p + p) % p * 151 + s * 337 + ((x % p + p) % p) * ((y % p + p) % p) * 7) & 4095], n = (u, v, p, s) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h(i, j, p, s), b = h(i + 1, j, p, s), c = h(i, j + 1, p, s), d = h(i + 1, j + 1, p, s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
    const fb = (u, v, p, o, s) => { let a = .5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += a * n(u, v, p, s + i); t += a; p *= 2; a *= .5; } return r / t; }, rid = (u, v, p, o, s) => { let a = .5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += a * (1 - Math.abs(2 * n(u, v, p, s + i) - 1)); t += a; p *= 2; a *= .5; } return r / t; };
    const F = [ // u, v -> [height, roughness 0..1 around .5]
      (u, v) => { const p = n(u, v, 96, 1), c = 1 - smooth(.0, .06, Math.abs(n(u, v, 5, 7) + .25 * n(u, v, 17, 8) - .63)); return [.5 + (p - .5) * .5 + (n(u, v, 48, 2) - .5) * .25 - c * .16, .5 + (p - .5) * .5 + c * .2]; },
      (u, v) => { const a = fb(u, v, 12, 4, 11), p = smooth(.72, .9, n(u, v, 64, 15)); return [.55 + (a - .5) * .35 - p * .1, .5 + (a - .5) * .7]; },
      (u, v) => { const r = Math.floor(v * 8), x = (u * 4 + (r % 2) * .5) % 1, y = v * 8 - r, m = Math.min(smooth(0, .045, Math.min(x, 1 - x)), smooth(0, .12, Math.min(y, 1 - y))), b = h(Math.floor(u * 4 + (r % 2) * .5), r, 8, 21); return [m * (.68 + b * .22) + (fb(u, v, 32, 3, 22) - .5) * .2, .5 + (1 - m) * .3 + (b - .5) * .25]; },
      (u, v) => { const a = fb(u, v, 16, 4, 31); return [.2 + a * .75, .62 + (a - .5) * .4]; },
      (u, v) => { const a = n(u, v, 90, 41), s = 1 - smooth(0, .02, Math.abs(n(u, v * .2, 40, 42) - .5)); return [.5 + (a - .5) * .1 - s * .06, .42 + (fb(u, v, 8, 3, 43) - .5) * .8 + s * .2]; },
      (u, v) => { const r = Math.floor(v * 4), x = (u * 2 + (r % 2) * .5) % 1, y = v * 4 - r, m = Math.min(smooth(0, .02, Math.min(x, 1 - x)), smooth(0, .035, Math.min(y, 1 - y))); return [m * .7 + (fb(u, v, 20, 4, 51) - .4) * .42, .55 + (fb(u, v, 9, 3, 54) - .5) * .6]; },
      (u, v) => { const a = rid(u, v, 5, 5, 61); return [a * a * 1.15, .6 + (a - .5) * .5]; },
      (u, v) => { const a = Math.sin(u * TAU * 40) * Math.sin(v * TAU * 40); return [.5 + a * .22 + (n(u, v, 40, 71) - .5) * .25, .6 + a * .1]; },
      (u, v) => { const x = u * 8 % 1, y = v * 8 % 1, m = Math.min(smooth(0, .05, Math.min(x, 1 - x)), smooth(0, .05, Math.min(y, 1 - y))), b = h(Math.floor(u * 8), Math.floor(v * 8), 8, 81); return [m * (.8 + b * .06), m > .9 ? .12 + b * .14 : .9]; },
      /* plain noise, 32 cells across: d8v reads it, one look-up instead of working it out for every pixel */
      (u, v) => [n(u, v, 32, 91), .5],
      /* five octaves of noise, for d8g: relief and height are one pattern, the third channel is another that has nothing to do with it */
      (u, v) => [(fb(u, v, 10, 5, 101) - .5) * 1.7 + .5, (fb(u, v, 10, 4, 111) - .5) * 1.7 + .5]],
      G = [1.6, 1.5, 3.4, 2.6, 1.1, 2.6, 5, 1.6, 2.4, 1, 3]; const H = new Float32Array(N * N), Q = new Float32Array(N * N);
    for (let l = 0; l < K; l++) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = F[l]((x + .5) / N, (y + .5) / N); H[y * N + x] = r[0]; Q[y * N + x] = r[1]; } const at = (x, y) => H[((y + N) % N) * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (l * N * N + y * N + x) * 4, gx = (at(x - 1, y) - at(x + 1, y)) * G[l], gy = (at(x, y - 1) - at(x, y + 1)) * G[l], q = Math.hypot(gx, gy, 1); D[o] = clamp(gx / q * .5 + .5) * 255; D[o + 1] = clamp(gy / q * .5 + .5) * 255; D[o + 2] = clamp(Q[y * N + x]) * 255; D[o + 3] = clamp(H[y * N + x]) * 255; } }
    const t = new T3.DataArrayTexture(D, N, N, K); t.format = T3.RGBAFormat; t.type = T3.UnsignedByteType; t.wrapS = t.wrapT = T3.RepeatWrapping; t.minFilter = T3.LinearMipmapLinearFilter; t.magFilter = T3.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; this.u.uDet.value = t;
  },
  /* ---- shader code shared by every surface ---- */
  HEAD: `uniform sampler2DArray uDet;uniform float uNz8,uQ8,uWet8,uReflY,uReflA,uUg;uniform vec3 uSunP,uSunD8,uSky8;uniform sampler2D uRefl;uniform mat4 uReflM;
vec4 d8t(float l,vec2 u,vec2 a,vec2 b){return textureGrad(uDet,vec3(u,l),a,b);}
vec3 d8n(vec3 N,vec2 g,vec2 a,vec2 b){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),q1=cross(py,N),q0=cross(N,px);vec3 T=q1*a.x+q0*b.x,B=q1*a.y+q0*b.y;float d=max(dot(T,T),dot(B,B));return d>0.?normalize(N+(T*g.x+B*g.y)*inversesqrt(d)):N;}
float d8h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float d8v(vec2 p){return textureLod(uDet,vec3(p/32.,9.),0.).a;}
/* the stack again, shifted, wherever a broad noise says so: the same patch no longer lines up with itself down a whole street. Not for bricks and tiles, which must stay in rows */
vec4 d8b(float l,vec2 u,vec2 a,vec2 b){vec4 t=d8t(l,u,a,b);if(uNz8>1.5&&(l<1.5||l==3.||l==6.)){float k=smoothstep(.4,.6,d8v(u*.9+7.));if(k>.01)t=mix(t,d8t(l,u+vec2(.37,.61),a,b),k);}return t;}
/* grain: patches some 6 units across, and close up a fine relief with its own roughness and shading. u: place on the surface in units, am: how much */
void d8g(inout vec3 c,inout vec3 N,inout float ro,inout float ao,vec2 u,vec2 a,vec2 b,float fd,float am){if(uNz8<.5)return;vec4 m=d8t(10.,u*.016,a*.016,b*.016);float far=am*(1.-smoothstep(90.,160.,fd));c*=1.+far*(.3*(m.w-.5)+vec3(.12,.02,-.12)*(m.z-.5));ro=clamp(ro+far*.32*(m.z-.5),.05,1.);
float k=am*(1.-smoothstep(9.,20.,fd));if(k<.01)return;mat2 r=mat2(.8,.6,-.6,.8);a=r*a*1.9;b=r*b*1.9;vec4 f=d8t(10.,r*u*1.9,a,b);N=d8n(N,(f.xy-.5)*.9*k,a,b);c*=1.+k*.2*(f.w-.5);ro=clamp(ro+k*.4*(f.z-.5),.05,1.);ao*=1.-k*.5*max(.5-f.w,0.);}
vec3 d8r(vec3 w,vec2 o){vec4 q=uReflM*vec4(w,1.);return q.w>0.?texture2D(uRefl,clamp(q.xy/q.w+o,.002,.998)).rgb:vec3(0.);}
`,
  bind(s) { for (const k in this.u) s.uniforms[k] = this.u[k]; s.uniforms.uSunD8 = U.sun; s.uniforms.uSky8 = U.sky; },
  /* kind: 'vc' anything modelled, 'road' streets and pavements, 'paint' car bodies, 'body' people, 'leaf' trees, 'metal' */
  dress(m, kind) {
    if (!m || m.userData.g8) return m; m.userData.g8 = kind; const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => {
      if (f) f.call(m, s, r); Gfx.bind(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP8;varying vec3 vN8;varying vec3 vW8;').replace('#include <project_vertex>', `vP8=position;vN8=normal;{vec4 q8=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq8=instanceMatrix*q8;\n#endif\nvW8=(modelMatrix*q8).xyz;}\n#include <project_vertex>`);
      const pick = { road: 'float lu=dot(diffuseColor.rgb,vec3(.33));float ly=lu<.055?0.:1.;float sc=lu<.055?.22:.3;float am=lu<.055?.8:.55;', paint: 'float ly=4.;float sc=.5;float am=.12;', car: 'float ly=4.;float sc=.5;float am=.12;', metal: 'float ly=4.;float sc=.4;float am=.35;', body: 'float ly=7.;float sc=2.2;float am=.35;', leaf: 'float ly=3.;float sc=1.4;float am=.35;', vc: 'float lg=diffuseColor.g-max(diffuseColor.r,diffuseColor.b);float ly=lg>.02?3.:1.;float sc=.42;float am=.4;', stone: 'float ly=5.;float sc=.22;float am=1.;', rock: 'float ly=6.;float sc=.16;float am=1.25;', tile: 'float ly=8.;float sc=.2;float am=.8;' }[kind], grain = { road: .8, vc: .18, stone: .7, rock: 1, tile: .3, metal: .4, leaf: .5, body: .3, paint: .12, car: .12 }[kind];
      let body = `#include <normal_fragment_maps>\nfloat ao8=1.;float lu8=dot(diffuseColor.rgb,vec3(.33));{float fd=length(vViewPosition);if(uQ8>.5&&fd<70.){vec3 a8=abs(vN8);bool ay=a8.y>.6,ax=a8.x>a8.z;vec3 px=dFdx(vP8),py=dFdy(vP8);${pick}
vec2 u=ay?vP8.xz:ax?vP8.zy:vP8.xy,ux=ay?px.xz:ax?px.zy:px.xy,uy=ay?py.xz:ax?py.zy:py.xy;vec2 u0=u,x0=ux,y0=uy;u*=sc;ux*=sc;uy*=sc;vec4 t=d8b(ly,u,ux,uy);float k=am*(1.-smoothstep(38.,70.,fd));normal=d8n(normal,(t.xy-.5)*2.*k,ux,uy);roughnessFactor=clamp(roughnessFactor+(t.z-.5)*.7*k,.05,1.);ao8=mix(1.,.55+.6*t.w,k*.7);diffuseColor.rgb*=mix(1.,.74+.5*t.w,k*.6);d8g(diffuseColor.rgb,normal,roughnessFactor,ao8,u0,x0,y0,fd,${grain.toFixed(2)});}}`;
      if (kind === 'vc') body += `if(uQ8>.5&&lu8>.12&&uUg<.5){float hz=abs(vN8.y),bg=d8v(vW8.xz*.45+vW8.y*.3)*.6+d8v(vec2(vW8.x+vW8.z,vW8.y)*1.7)*.4,sr=d8v(vec2((vW8.x+vW8.z)*2.1,vW8.y*.16));diffuseColor.rgb*=(.74+.36*bg)*(1.-.28*smoothstep(.5,.85,sr)*(1.-hz));}`;
      if (kind === 'car') body += `if(uQ8>.5){float lo=smoothstep(.95,.12,vP8.y),ds=lo*(.35+.65*d8v(vP8.zy*vec2(3.,7.)+vP8.x));float dk=1.-smoothstep(.03,.07,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.15,.125),ds*.42);roughnessFactor=clamp(roughnessFactor+ds*.5+dk*step(vP8.y,.66)*.5,.05,1.);metalnessFactor*=1.-.8*max(ds,dk*step(vP8.y,.66));}`;
      if (kind === 'road') body += `{float up=step(.6,abs(vN8.y));float ma=d8v(vP8.xz*.11)*.6+d8v(vP8.xz*.43)*.4;if(uQ8>.5){vec2 g8=mat2(.98625,-.16524,.16524,.98625)*vP8.xz;float gn=d8v(vP8.xz*2.3)*.5+d8v(vP8.xz*7.)*.5;if(lu8<.055){float pt=step(.8,d8h(floor(g8/vec2(5.5,3.7))+3.));diffuseColor.rgb=diffuseColor.rgb*(1.32+.3*ma)+vec3(.012,.011,.01);diffuseColor.rgb*=mix(1.,.72,pt*up)*(.86+.28*gn);float cr=1.-smoothstep(.008,.022,abs(d8v(vP8.xz*.38+11.)-.5));diffuseColor.rgb*=1.-.45*cr*up;roughnessFactor=clamp(roughnessFactor+.1*gn-.1*cr,.05,1.);}else if(lu8>.62||diffuseColor.r-diffuseColor.b>.25){float wr=smoothstep(.3,.62,d8v(vP8.xz*3.1+2.)*.55+d8v(vP8.xz*9.)*.45);diffuseColor.rgb=mix(vec3(.07,.069,.066),diffuseColor.rgb*.74,.25+.7*wr);roughnessFactor=mix(.9,roughnessFactor,wr);}else if(max(diffuseColor.r,diffuseColor.g)-diffuseColor.b<.2){vec2 q=abs(fract(g8/1.5)-.5);float ed=(1.-smoothstep(25.,45.,length(vViewPosition)))*(1.-step(1500.,abs(g8.x)));float jt=smoothstep(.485,.496,max(q.x,q.y))*ed;float sl=d8h(floor(g8/1.5));diffuseColor.rgb*=(.6+.16*sl*ed+.08*ma)*(1.-.45*jt)*(.84+.32*gn);diffuseColor.rgb*=1.-.3*smoothstep(.66,.8,d8v(vP8.xz*1.1+5.));}else diffuseColor.rgb*=.72+.3*gn;}else diffuseColor.rgb*=.86+.28*ma;float w=uWet8*up;if(w>.02){float pu=smoothstep(.52,.6,d8v(vP8.xz*.17+3.)*.7+d8v(vP8.xz*.6)*.3)*smoothstep(.25,.7,w);diffuseColor.rgb*=1.-.45*w;roughnessFactor=mix(roughnessFactor,mix(.42,.06,pu),w);normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,pu*.94));
if(pu>.01&&uReflA>.01&&abs(vW8.y-uReflY)<1.1){vec3 V=normalize(vViewPosition);float fr=.04+.8*pow(1.-max(dot(V,normal),0.),3.);vec2 rp=(vec2(d8v(vW8.xz*9.+uTime8*3.),d8v(vW8.zx*9.-uTime8*3.))-.5)*.006;totalEmissiveRadiance+=d8r(vW8,rp)*fr*pu*uReflA;}}}`;
      if (kind === 'tile' || kind === 'stone') body += `if(uReflA>.01&&vN8.y>.8&&abs(vW8.y-uReflY)<.25){vec3 V=normalize(vViewPosition);float fr=.08+.7*pow(1.-max(dot(V,normal),0.),3.);totalEmissiveRadiance+=d8r(vW8,(normal.xz-(viewMatrix*vec4(0.,1.,0.,0.)).xz)*.03)*fr*uReflA;}`;
      /* everything shares the same daylight and dust: loud colours are pulled toward grey, big shapes vary a little from place to place */
      if (kind !== 'road') body += `if(uQ8>.5&&uUg<.5){float mx8=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),mn8=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),sa8=(mx8-mn8)/max(mx8,.001);float l8=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l8)*vec3(1.05,1.,.9),smoothstep(.45,1.,sa8)*${kind === 'leaf' ? '.34' : '.3'});${kind === 'leaf' ? 'float tv=d8v(vW8.xz*.21);diffuseColor.rgb*=mix(vec3(.78,.86,.8),vec3(1.12,1.02,.86),tv);' : kind === 'vc' ? 'diffuseColor.rgb*=.9+.2*d8v(vW8.xz*.7+vW8.y*.5);' : ''}}`;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP8;varying vec3 vN8;varying vec3 vW8;uniform float uTime8;\n').replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + Gfx.HEAD).replace('#include <normal_fragment_maps>', body); s.uniforms.uTime8 = U.time;
      let sss = ''; if (kind === 'body') sss = `{vec3 dc=diffuseColor.rgb;float sk=step(dc.g*1.12,dc.r)*step(dc.b*1.05,dc.g)*step(.035,dc.r);if(sk>.5&&uQ8>.5){vec3 L=normalize((viewMatrix*vec4(uSunD8,0.)).xyz);float nl=dot(normal,L);float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);reflectedLight.directDiffuse+=dc*uSunP*.3*(vec3(.42,.12,.06)*smoothstep(-.55,.05,nl)*(1.-smoothstep(.05,.6,nl))+vec3(.3,.09,.05)*rim*max(dot(-normalize(vViewPosition),L),0.));}}`;
      if (kind === 'leaf') sss = `if(uQ8>.5&&vBark<.5){vec3 L=normalize((viewMatrix*vec4(uSunD8,0.)).xyz),V=normalize(vViewPosition);float bk=pow(max(dot(-V,L),0.),3.)*.85+max(dot(-normal,L),0.)*.22;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.15,.55)*uSunP*bk*.6;}`;
      /* rim light: edges turned away from you catch the sky, and the sun when it is behind them. Not on level surfaces, which would glow all over at a low angle */
      if (['vc', 'paint', 'car', 'body', 'metal'].includes(kind)) sss += `if(uQ8>.5&&uUg<.5){vec3 V=normalize(vViewPosition),L=normalize((viewMatrix*vec4(uSunD8,0.)).xyz);float f8=pow(1.-clamp(dot(normal,V),0.,1.),4.)*${kind === 'vc' ? '.4*(1.-smoothstep(.5,.75,abs(vN8.y)))' : '1.'}*ao8*(1.-smoothstep(45.,80.,length(vViewPosition)));reflectedLight.directSpecular+=f8*(uSky8*.22+uSunP*.3*pow(max(dot(-V,L),0.),2.)*max(dot(normal,L)+.35,0.));}`;
      s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=ao8;reflectedLight.indirectSpecular*=ao8*ao8;reflectedLight.directDiffuse*=.5+.5*ao8;' + sss);
    }; m.customProgramCacheKey = () => 'g8' + kind + (key ? key.call(m) : '') + (f ? f.toString().length : 0) + '|' + (m.userData.g8k || ''); m.needsUpdate = true; return m;
  },
  /* give any new model the look of the rest: Gfx.adopt(mesh or group, 'car' | 'paint' | 'body' | 'metal' | 'vc'). Models that use MAT.car, MAT.vc, MAT.soft or motorMesh have it already */
  adopt(o, kind = 'vc') { o.traverse(m => { for (const q of [].concat(m.material || [])) if (q.isMeshStandardMaterial) this.dress(q, kind); if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; },
  /* walls: bricks and stone in relief, and windows that sit back in the wall with a room behind the glass */
  WIN: `float win8(vec2 uv,vec4 st){float s=floor(st.x+.5);uv/=st.z;if(uv.y<0.)return 0.;float fh=3.05,bw=2.8,ww=.18,hh=.29,cy=.52;if(s>1.5&&s<2.5){fh=3.8;bw=4.2;ww=.36;hh=.32;}else if(s>2.5&&s<3.5)return 0.;else if(s>3.5&&s<4.5){fh=3.6;bw=2.1;ww=.26;hh=.3;cy=.5;if(uv.y<3.6)return 0.;}if(s>6.5&&s<7.5)ww=.36;bool gf=uv.y<fh;if(gf&&s>.5&&s<1.5)return step(uv.y,2.45)*step(.35,uv.y)*step(.04,fract(uv.x/2.2));if(gf&&mod(floor(uv.x/bw),2.)<.5&&(s<.5||s>5.5))return 0.;return step(abs(fract(uv.x/bw)-.5),ww)*step(abs(fract(uv.y/fh)-cy),hh);}
vec3 room8(vec2 uv,vec2 vt,vec4 st){float s=floor(st.x+.5),fh=s>1.5&&s<2.5?3.8:s>3.5&&s<4.5?3.6:3.05,bw=s>1.5&&s<2.5?4.2:s>3.5&&s<4.5?2.1:2.8;uv/=st.z;vec2 id=floor(uv/vec2(bw,fh)),p=fract(uv/vec2(bw,fh))*vec2(bw,fh);vec2 r=-vt;vec2 t2=(step(0.,r)*vec2(bw,fh)-p)/(r+sign(r)*1e-4+1e-5);float D=3.2+d8h(id+st.y)*2.,t=min(min(t2.x,t2.y),D);vec3 h=vec3(p+r*t,t);float q=d8h(id+st.y*3.);vec3 wc=mix(vec3(.62,.5,.36),mix(vec3(.4,.5,.55),vec3(.6,.36,.32),d8h(id+4.)),q);vec3 c=wc;if(t2.y<=t+.001)c=r.y>0.?vec3(.85,.8,.7):vec3(.26,.17,.1);else if(t2.x<=t+.001)c=wc*.75;else{c=wc*.9;vec2 f=h.xy/vec2(bw,fh);if(abs(f.x-.3-q*.4)<.14&&abs(f.y-.58)<.12)c=mix(vec3(.8),.5+.5*cos(6.28*(vec3(0.,.33,.67)+q*3.)),.6)*.7;if(f.y<.3&&f.x>q*.5&&f.x<q*.5+.45)c=vec3(.2,.12,.09)+.25*vec3(q,.3,1.-q);}return c*(1.-.45*t/D);}`,
  wall(m) {
    if (!m || m.userData.g8) return m; m.userData.g8 = 'wall'; const f = m.onBeforeCompile, inst = m === M2.fac; m.onBeforeCompile = (s, r) => {
      f.call(m, s, r); Gfx.bind(s); let F = s.fragmentShader; F = F.replace('float fGlow=0.;float fGloss=0.;', '#include <normal_pars_fragment>\n' + Gfx.WIN8 + 'float fGlow=0.;float fGloss=0.;float ao8=1.;vec2 uv8=vec2(0.);').replace('#include <normal_pars_fragment>\n#include', '#include').replace('diffuseColor.rgb=facade(vF.xy,vTop,vF.z,vSt,vBase,fGlow,fGloss);', `uv8=vF.xy;float fd=length(vViewPosition);float rev8=0.,in8=0.,rel8=0.;vec2 vt8=vec2(0.);if(uQ8>.5&&vF.z<.5&&fd<90.){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),N=normalize(vNormal);vec2 ux=dFdx(vF.xy),uy=dFdy(vF.xy);vec3 q1=cross(py,N),q0=cross(N,px);float dt=dot(px,q1);if(abs(dt)>1e-9){vec3 T=(q1*ux.x+q0*uy.x)/dt,B=(q1*ux.y+q0*uy.y)/dt;vec3 V=normalize(vViewPosition);float vn=max(dot(V,N),.18);vt8=vec2(dot(V,T),dot(V,B))/vn;in8=win8(vF.xy,vSt)*(1.-smoothstep(60.,90.,fd));if(in8>.01&&uQ8>1.5&&vTop-vF.y>.6){rel8=1.;vec2 u2=vF.xy-vt8*.2*vSt.z;if(win8(u2,vSt)>.5)uv8=u2;else rev8=1.;}}}
// At skyline distance, crossfade to a low-frequency wall and window grid.
float horizon=smoothstep(165.,260.,fd);
if(fd<260.) diffuseColor.rgb=facade(uv8,vTop,vF.z,vSt,vBase,fGlow,fGloss);
if(fd>165.){
  vec2 cell=uv8/vec2(2.8,3.05);
  float lit=step(.65,d8h(floor(cell)+vSt.y))*uNight*step(.5,fract(cell.y))*step(.4,fract(cell.x));
  vec3 farWall=vF.z>.5?vBase*.29:mix(vBase*.8,vec3(.98,.69,.39),lit);
  diffuseColor.rgb=mix(diffuseColor.rgb,farWall,horizon);
  fGlow=mix(fGlow,vF.z>.5?0.:lit,horizon);
  fGloss*=1.-horizon;
}
if(in8>.01&&rev8<.5&&fGlow<.3)diffuseColor.rgb*=mix(1.,.42,min(1.,in8*fGloss*2.));if(rev8>.5){diffuseColor.rgb=vBase*(.34+.2*step(0.,vt8.y));fGlow=0.;fGloss=0.;ao8=.6;}else if(in8>.01&&uQ8>1.5&&(vSt.x<2.5||vSt.x>4.5)&&fd<60.){float k=in8*(1.-smoothstep(38.,60.,fd));vec3 rm=room8(uv8,vt8,vSt);float nt=clamp(fGlow*1.4,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.45+rm*.07,rm*vec3(1.,.8,.54)*.62,nt),k*mix(.55,.88,nt));}
if(fd<260.&&uQ8>.5&&vF.z<.5&&in8<.5&&fGloss<.2){float bg=d8v(vF.xy*vec2(.31,.23)+vSt.y*7.)*.65+d8v(vF.xy*1.3+vSt.y)*.35,sr=d8v(vec2(vF.x*2.7+vSt.y*5.,vF.y*.13));vec3 g8=diffuseColor.rgb*(.68+.5*bg);g8*=1.-.5*smoothstep(.45,.8,sr)*smoothstep(vTop-9.,vTop-.5,vF.y);g8=mix(vec3(dot(g8,vec3(.3,.59,.11))),g8,.8);g8=mix(g8,g8*vec3(.55,.52,.48),smoothstep(1.5,0.,vF.y)*(.3+.6*d8v(vF.xy*vec2(1.1,2.3))));diffuseColor.rgb=mix(diffuseColor.rgb,g8,1.-smoothstep(140.,260.,fd));}
if(rel8>.5&&rev8<.5&&win8(uv8+vec2(0.,.16*vSt.z),vSt)<.5)ao8*=.62;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif(uQ8>.5&&vF.z<.5&&vF.y>.1&&in8<.5&&fGloss<.2){float fd2=length(vViewPosition);if(fd2<46.){float s8=floor(vSt.x+.5);vec2 u=vF.xy/vSt.z;float ly=2.;vec2 sc=vec2(.9,1.125);float am=.85;if(s8>7.5){ly=5.;sc=vec2(.65,.65);am=1.;}else if(s8>1.5&&s8<4.5){ly=s8<2.5?2.:1.;sc=s8<2.5?sc:vec2(.4);am=.5;}else if(s8>4.5&&s8<5.5){ly=1.;sc=vec2(.5);am=.35;}u*=sc;if(ly==2.)u.y+=.00625;vec2 ux=dFdx(u),uy=dFdy(u);vec4 t=d8t(ly,u,ux,uy);float k=am*(1.-smoothstep(26.,46.,fd2));normal=d8n(normal,(t.xy-.5)*2.*k,ux,uy);roughnessFactor=clamp(roughnessFactor+(t.z-.5)*.6*k,.05,1.);ao8*=mix(1.,.5+.62*t.w,k);if(s8>4.5&&s8<5.5){float l=fract(vF.y/vSt.z*4.5);ao8*=1.-.35*smoothstep(.75,1.,l)*k*2.;}}}
/* grain on the wall, and gravel on flat roofs, which had no relief at all */if(uQ8>.5&&in8<.5&&fGloss<.2){float fd2=length(vViewPosition);if(fd2<160.){vec2 u=vF.xy+vSt.y*13.,ux=dFdx(vF.xy),uy=dFdy(vF.xy);if(vF.z>.5&&fd2<70.){vec4 t=d8b(0.,u*.4,ux*.4,uy*.4);float k=1.-smoothstep(38.,70.,fd2);normal=d8n(normal,(t.xy-.5)*2.*k,ux,uy);roughnessFactor=clamp(roughnessFactor+(t.z-.5)*.5*k,.05,1.);ao8*=mix(1.,.55+.6*t.w,k);}d8g(diffuseColor.rgb,normal,roughnessFactor,ao8,u,ux,uy,fd2,vF.z>.5?.8:.35);}}
if(vF.y<1.4&&vF.z<.5)ao8*=.62+.38*smoothstep(-.1,1.4,vF.y);if(vF.z<.5&&vTop-vF.y<.9)ao8*=.9;
float gm8=clamp(fGloss*2.,0.,1.);if(uQ8>.5&&vF.z<.5&&gm8>.05&&rev8<.5&&fGlow<.9){vec3 V=normalize(vViewPosition),N=normalize(vNormal);vec2 gt=(vec2(d8v(uv8*.55+vSt.y),d8v(uv8*.55+vSt.y+9.))-.5)*.05;vec3 Rw=normalize(inverseTransformDirection(reflect(-V,N),viewMatrix)+vec3(gt.x,gt.y,-gt.x));float az=atan(Rw.x,Rw.z)*5.+vSt.y*.3+uv8.x*.05,bk=floor(az*1.6),hh=.1+.42*d8h(vec2(bk,3.)),up=Rw.y+uv8.y*.012;vec3 nl8=mix(vec3(dot(uSky8,vec3(.33))),uSky8,.3),sky=mix(nl8*1.25,mix(nl8,uSky8,.6)*.7,smoothstep(0.,.7,up)),bd=mix(vec3(.2,.15,.12),vec3(.26,.25,.23),d8h(vec2(bk,5.)))*(nl8*.75+uSunP*.09);bd*=.55+.75*step(.45,fract(up*22.))*step(.35,fract(az*6.));bd=mix(bd,vec3(.13,.128,.122)*(nl8+uSunP*.06),smoothstep(.0,-.03,Rw.y+.06*d8v(vec2(az*3.,1.))));vec3 rf=mix(bd,sky,smoothstep(hh-.012,hh+.012,up));float fr=.16+.84*pow(1.-clamp(dot(N,V),0.,1.),4.);float dy=gm8*(1.-fGlow);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,.45)*.38,dy);totalEmissiveRadiance+=rf*fr*dy*(1.-uUg)*.85;}`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=ao8;reflectedLight.indirectSpecular*=ao8;reflectedLight.directDiffuse*=.4+.6*ao8;'); s.fragmentShader = F;
    }; m.customProgramCacheKey = () => 'g8wall' + inst; m.needsUpdate = true; return m;
  },
  ground(m, kind) {
    const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
      f.call(m, s, r); Gfx.bind(s); let F = s.fragmentShader; F = F.replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + Gfx.HEAD);
      /* the real colour of the land, from an aerial photo: most of it far off, a tint under your feet */
      if (kind !== 'water') { const uv = `texture2D(uAer,(vW.xz-vec2(${MK.x0.toFixed(5)},${MK.z0.toFixed(5)}))/${MK.size.toFixed(5)}).rgb`; F = F.replace('varying vec3 vW;', 'varying vec3 vW;uniform sampler2D uAer;uniform float uAerK;'); F = kind === 'far' ? F.replace('c=mix(c,vec3(.03,.075,.095),wat);', `c=mix(c,pow(${uv},vec3(1.12))*(.5+.2*gr)*(.8+.35*id)*mix(1.,.4,street),uAerK*.7);c=mix(c,vec3(.03,.075,.095),wat);`) : F.replace('diffuseColor.rgb=c;', `{vec3 ae=${uv};float gn=step(c.r*1.02,c.g);c=mix(c,ae*(.62+.6*gr)*(gn>.5?vec3(.92,1.12,.7):vec3(1.)),uAerK*.4);}diffuseColor.rgb=c;`); }
      if (kind === 'near') F = F.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat ao8=1.;{float fd=length(vViewPosition);if(uQ8>.5&&fd<60.){float gr=step(diffuseColor.r*1.02,diffuseColor.g);float ly=gr>.5?3.:1.;vec2 u=vW.xz*(gr>.5?.36:.24),ux=dFdx(u),uy=dFdy(u);vec4 t=d8b(ly,u,ux,uy);float k=1.-smoothstep(30.,60.,fd);normal=d8n(normal,(t.xy-.5)*2.*k,ux,uy);ao8=mix(1.,.5+.7*t.w,k);diffuseColor.rgb*=mix(1.,.65+.62*t.w,k);roughnessFactor=clamp(roughnessFactor+(t.z-.5)*.5*k,.05,1.);d8g(diffuseColor.rgb,normal,roughnessFactor,ao8,vW.xz,dFdx(vW.xz),dFdy(vW.xz),fd,1.);roughnessFactor=mix(roughnessFactor,.55,uWet8*.5);}}').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=ao8;');
      else F = F.replace('float fr=.06+.94*pow(1.-max(dot(V,wn),0.),4.);', 'float fr=.03+.8*pow(1.-max(dot(V,wn),0.),4.);').replace('uSky*fr*.85', '(uReflA>.01&&abs(vW.y-uReflY)<1.2?mix(uSky,d8r(vW,wn.xz*.09),uReflA):uSky)*fr*.92'); /* real waves near the bank */
      if (kind === 'water') F = F.replace('c=mix(c,vec3(.03,.075,.095),wat);', `float mr8=texture2D(uMask,(vW.xz-vec2(${MK.x0.toFixed(5)},${MK.z0.toFixed(5)}))/${MK.size.toFixed(5)}).r,sh8=0.;if(dist<140.){for(int i=0;i<8;i++){float an=float(i)*.785;sh8+=1.-smoothstep(.1,.6,texture2D(uMask,(vW.xz+vec2(cos(an),sin(an))*(i%2==0?4.:9.)-vec2(${MK.x0.toFixed(5)},${MK.z0.toFixed(5)}))/${MK.size.toFixed(5)}).r);}sh8=clamp(sh8/2.6,0.,1.)*(1.-smoothstep(90.,140.,dist));}c=vec3(.03,.075,.095);if(uQ8>.5&&sh8>.01){vec2 bp=vW.xz+wn.xz*1.2;float b8=n1(bp*.7)*.6+n1(bp*2.7)*.4;vec3 bed=mix(vec3(.07,.085,.06),vec3(.2,.18,.12),b8);float ca=0.;if(dist<110.){vec2 cp8=mod(bp*1.15,6.2832)-250.,ci=cp8;float cc8=1.;for(int n=0;n<4;n++){float t=uTime*.8*(1.-3.5/float(n+1));ci=cp8+vec2(cos(t-ci.x)+sin(t+ci.y),sin(t-ci.y)+cos(t+ci.x));cc8+=1./length(vec2(cp8.x/(sin(ci.x+t)/.005),cp8.y/(cos(ci.y+t)/.005)));}cc8=1.17-pow(cc8/4.,1.4);ca=pow(abs(cc8),8.)*(1.-smoothstep(60.,110.,dist))*(1.-uNight);}bed+=uSunC*min(ca,1.6)*.6;c=mix(c,bed*vec3(.72,.92,.86),sh8*.8);}`);
      if (kind === 'water') s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 w8=(modelMatrix*vec4(position,1.)).xyz;transformed.y+=(sin(w8.x*.21+uT8*1.1)+sin(w8.z*.17-uT8*.9+w8.x*.05))*.045;}').replace('#include <common>', '#include <common>\nuniform float uT8;'); s.uniforms.uT8 = U.time; s.fragmentShader = F;
    }; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => 'g8' + k.call(m); m.needsUpdate = true;
  },
  /* ---- sky ---- */
  SKYF: `varying vec3 d;uniform vec3 zen,hor,sunC,sun;uniform float time,night,cloud,uThreat;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<OCT;i++){s+=a*n(p);p=m*p+7.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.55));float sd=max(dot(v,sun),0.),day=1.-night;
c+=hor*.22*exp(-y*9.);c=mix(c,c*vec3(1.06,.98,.92),exp(-y*5.)*.6);c+=sunC*(pow(sd,5.)*.13+pow(sd,24.)*.16+pow(sd,180.)*.5)*(1.-night*.82);
#ifndef ENV
float disc=smoothstep(.99955,.99972,sd);if(night>.5){vec3 r=normalize(cross(sun,vec3(0.,1.,0.)));vec2 mp=vec2(dot(v,r),dot(v,cross(r,sun)))*46.;c+=vec3(1.5,1.6,1.8)*smoothstep(.99965,.99975,sd)*(.62+.45*n(mp*2.+3.));}else c+=sunC*18.*disc;
#endif
if(v.y>.012){vec2 p=v.xz/(v.y+.13);vec2 wr=vec2(fb(p*.5+time*.003),fb(p*.5+9.));vec2 pc=p*1.05+wr*.75+time*.006;float q=fb(pc),a=smoothstep(.6-cloud*.24,.86-cloud*.2,q);float q2=fb(pc+sun.xz*.2);float lit=clamp(.5+(q-q2)*4.2,0.,1.);float thin=1.-a;
vec3 li=mix(hor*1.05,sunC,.55)*(1.02+.35*day)+sunC*(pow(sd,6.)*.7+pow(sd,3.)*thin*.6),dk=mix(hor,zen,.6)*mix(.62,.4,clamp(cloud-.5,0.,1.));vec3 cc=mix(dk,li,lit);float hz=smoothstep(.012,.2,v.y);
float ci=smoothstep(.5,.85,fb(vec2(p.x*.35+p.y*.12,p.y*1.5)*.8+time*.002))*.3*(1.-a)*hz*(1.-clamp(cloud-.45,0.,1.));c=mix(c,mix(hor,sunC,.6)*1.05,ci*(1.-night*.8));c=mix(c,mix(cc,c*.72+hor*.06,night*.75),a*.9*hz);
if(night>.3){vec2 g=v.xz/(v.y+.35);float mw=exp(-pow(dot(g,vec2(.6,.8))-.15,2.)*7.)*fb(g*5.);c+=vec3(.16,.17,.25)*mw*smoothstep(.5,1.,night)*(1.-a);for(int i=0;i<2;i++){vec2 u=g*(i==0?150.:75.),k=floor(u),f=fract(u)-.5;float s=step(.9955,h(k))*h(k+3.);c+=mix(vec3(1.,.8,.6),vec3(.75,.88,1.),h(k+9.))*s*exp(-dot(f,f)*(i==0?14.:22.))*(i==0?1.1:2.4)*smoothstep(.45,1.,night)*(1.-a)*(.65+.35*sin(time*2.+s*90.));}}
if(uThreat>.01){/* his grid, spreading over the clouds as he gets stronger */vec2 g=p*2.2+vec2(time*.02,0.);vec2 e=abs(fract(g)-.5);float ln=smoothstep(.035,0.,min(e.x,e.y))+smoothstep(.16,0.,min(e.x,e.y))*.22;float pu=.35+.65*pow(.5+.5*sin(time*.7+n(floor(g))*6.28),4.);float rg=smoothstep(1.7,.2,length(p)*(1.25-uThreat*.75));c+=vec3(.62,.16,.95)*ln*pu*rg*uThreat*(.3+.7*night)*(.35+.65*a)*.7;c+=vec3(.25,.04,.35)*rg*uThreat*a*.35;}}
if(v.y<.0)c=mix(hor*.55,hor*vec3(.3,.28,.26),smoothstep(0.,-.3,v.y));
#ifdef ENV
c+=vec3(1.,.62,.3)*night*.16*exp(-abs(v.y)*9.);c=min(c,vec3(6.));c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.42);
#endif
gl_FragColor=vec4(c,1.);}`,
  sky() {
    const m = W.sky.material; m.uniforms.uThreat = this.u.uThreat; m.fragmentShader = this.SKYF; m.defines = { OCT: 5 }; m.needsUpdate = true; const e = m.clone(); e.uniforms = m.uniforms; e.defines = { OCT: 3, ENV: 1 }; e.depthTest = false; this.es = new T3.Scene(); const s = new T3.Mesh(new T3.SphereGeometry(10, 24, 16), e); s.frustumCulled = false; this.es.add(s);
    /* the light underground: a dark vault with rows of lamps */ const r = this.er = new T3.Scene(), B = (x, y, z, w, h, d, c, i) => { const q = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshBasicMaterial({ color: new T3.Color(c).multiplyScalar(i), side: T3.BackSide })); if (i > 1) q.material.side = T3.FrontSide; q.position.set(x, y, z); r.add(q); }; B(0, 1, 0, 14, 6, 14, '#5a5048', .55); for (let i = -2; i < 3; i++) B(i * 2.6, 3.7, 0, .5, .1, 9, '#ffe2b8', 5); B(-6.8, 1, 0, .1, .5, 8, '#8fd8ff', 1.6);
    this.pm = new T3.PMREMGenerator(W.r);
  },
  env(force) {
    if (!this.pm) return; if (!this.q.env) { if (W.scene.environment) { W.scene.environment = null; } return; } if (!this.eIn) this.eIn = this.pm.fromScene(this.er, .02, .1, 100).texture;
    const k = [W.day, W.wetT || 0, this.u.uThreat.value]; if (force || !this.eOut || Math.abs(k[0] - this.ek[0]) > .011 || Math.abs(k[1] - this.ek[1]) > .12 || Math.abs(k[2] - this.ek[2]) > .1) { const o = this.eRT; this.eRT = this.pm.fromScene(this.es, .015, .1, 100); this.eOut = this.eRT.texture; this.ek = k; if (o) o.dispose(); } W.scene.environment = W.ug > .5 && !W.forceSky ? this.eIn : this.eOut;
  },
  /* ---- the planar mirror ---- */
  mir: { on: 0, y: 0, t: 0 },
  look(dt) {
    const M = this.mir, q = this.q; M.t -= dt; if (M.t < 0) { M.t = .4; M.on = 0; const p = W.cam.getWorldPosition(_v); if (!q.mir || W.quality < .5) M.on = 0; else if (this.mirror) { M.on = 1; M.y = this.mirror.y; } else if (W.ug < .5 && Game.mode !== 'title') { if ((W.wetT || 0) > .3 && Game.mode === 'street') { M.on = .9; M.y = groundY(p.x, p.z, p.y) + .06; } else { let b = null; for (const R of [0, 40, 110]) { for (let i = 0; i < 8 && !b; i++) { const x = p.x + Math.sin(i * .785) * R, z = p.z + Math.cos(i * .785) * R; if (isWater(x, z)) b = [x, z]; } if (b) break; } if (b) { M.on = 1; M.y = waterY(b[0], b[1]); } } } }
    this.u.uReflA.value = damp(this.u.uReflA.value, M.on && M.ok ? M.on : 0, 5, dt); this.u.uReflY.value = M.y;
  },
  mirrorPass() {
    const M = this.mir; if (!M.on) { M.ok = 0; return; } const c = W.cam, r = W.r; if (!this.mc) { this.mc = new T3.PerspectiveCamera(); this.mt = new T3.WebGLRenderTarget(4, 4, { type: T3.HalfFloatType, samples: 0 }); this.u.uRefl.value = this.mt.texture; } const w = Math.max(64, Post.main.width * this.q.mir | 0), h = Math.max(64, Post.main.height * this.q.mir | 0); if (this.mt.width !== w || this.mt.height !== h) this.mt.setSize(w, h);
    c.updateMatrixWorld(); const p = V3().setFromMatrixPosition(c.matrixWorld); if (p.y - M.y < .05) { M.ok = 0; return; } const rot = _m.extractRotation(c.matrixWorld), look = V3(0, 0, -1).applyMatrix4(rot), up = V3(0, 1, 0).applyMatrix4(rot), v = this.mc; v.position.set(p.x, 2 * M.y - p.y, p.z); v.up.set(up.x, -up.y, up.z); v.lookAt(v.position.x + look.x, v.position.y - look.y, v.position.z + look.z); v.near = c.near; v.far = Math.min(c.far, 4000); v.updateMatrixWorld(); v.projectionMatrix.copy(c.projectionMatrix);
    const T = this.u.uReflM.value; T.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); T.multiply(v.projectionMatrix); T.multiply(v.matrixWorldInverse);
    const pl = new T3.Plane(V3(0, 1, 0), -M.y - .02).applyMatrix4(v.matrixWorldInverse), cp = new T3.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), E = v.projectionMatrix.elements, q = new T3.Vector4((Math.sign(cp.x) + E[8]) / E[0], (Math.sign(cp.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); cp.multiplyScalar(2 / cp.dot(q)); E[2] = cp.x; E[6] = cp.y; E[10] = cp.z + 1; E[14] = cp.w;
    // The cheaper reflection still needs the underlying houses, trees and cars.
    const hidden = [], shown = [], hide = o => { if (o && o.visible) { o.visible = false; hidden.push(o); } };
    const show = o => { if (o && !o.visible) { o.visible = true; shown.push(o); } };
    hide(W.rain);
    for (const o of c.children) hide(o);
    if (this.lv !== 'ultra') {
      for (const t of Tiles.values()) if (t.g2?.visible) {
        hide(t.g2);
        show(t.h0); show(t.t1 || t.t0); show(t.c1); show(t.f1);
      }
      if (typeof Peds === 'object') for (const L of Peds.m) hide(L[0]);
    }
    const a = this.u.uReflA.value;
    try {
      this.u.uReflA.value = 0;
      r.setRenderTarget(this.mt);
      r.render(W.scene, v);
      M.ok = 1;
    } finally {
      this.u.uReflA.value = a;
      for (const o of hidden) o.visible = true;
      for (const o of shown) o.visible = false;
    }
  },
  /* ---- after the picture is drawn: ambient occlusion, motion blur ---- */
  post() {
    const D = Post.main.depthTexture = new T3.DepthTexture(4, 4, T3.UnsignedIntType); D.format = T3.DepthFormat; D.minFilter = D.magFilter = T3.NearestFilter; const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', LIN = 'uniform sampler2D dep;uniform vec4 pj;float lz(vec2 u){float z=texture2D(dep,u).r;return pj.x*pj.y/(pj.y-z*(pj.y-pj.x));}vec3 vp(vec2 u){float z=lz(u);return vec3((u*2.-1.)*pj.zw*z,-z);}';
    const S = (fs, un) => new T3.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({ dep: { value: D }, pj: { value: new T3.Vector4() } }, un) }); const O = { type: T3.UnsignedByteType, depthBuffer: false }; Post.ao = new T3.WebGLRenderTarget(4, 4, O); Post.ao2 = new T3.WebGLRenderTarget(4, 4, O);
    Post.aoM = S(`varying vec2 u;${LIN}uniform vec2 px;uniform float ns;void main(){float z=lz(u);if(z>150.){gl_FragColor=vec4(1.);return;}vec3 p=vp(u),r=vp(u+vec2(px.x,0.)),l=vp(u-vec2(px.x,0.)),t=vp(u+vec2(0.,px.y)),b=vp(u-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b;vec3 n=normalize(cross(dx,dy));float R=mix(.55,1.6,clamp(z/40.,0.,1.));float a0=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 dir=vec2(cos(a0),sin(a0));float s=0.;for(float i=0.;i<ns;i++){/* two in three samples look for creases, the third reaches out for the shade under cars, awnings and eaves */float wd=step(1.5,mod(i,3.)),R2=R*mix(1.,2.8,wd),f=(i+.5)/ns;vec2 rs=min(vec2(R2/z)/(pj.zw*2.),vec2(.16));vec3 q=vp(u+dir*rs*f)-p;dir=mat2(-0.736717884,0.676200236,-0.676200236,-0.736717884)*dir;float d=length(q);s+=max(dot(q,n)/max(d,.001)-.09,0.)*(1.-smoothstep(R2*.6,R2*1.6,d));}float ao=clamp(1.-s/ns*2.6,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(70.,150.,z)),0.,0.,1.);}`, { px: { value: new T3.Vector2() }, ns: { value: 8 } });
    Post.aoB = S(`varying vec2 u;uniform sampler2D t;${LIN}uniform vec2 px;void main(){float z=lz(u),s=0.,w=0.;for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec2 q=u+(vec2(i,j)-.5)*px;float k=max(0.,1.-abs(lz(q)-z)/(.12*z+.05))+.001;s+=texture2D(t,q).r*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}`, { t: { value: null }, px: { value: new T3.Vector2() } });
    const f = Post.fin; Object.assign(f.uniforms, { edgeAA:{value:0}, ao: { value: Post.ao2.texture }, aoK: { value: 0 }, fI: { value: new T3.Matrix4() }, fS: { value: new T3.Matrix4() }, fC: { value: new T3.Vector3() }, fD: U.sun, fSun: { value: new T3.Color() }, fSky: { value: new T3.Color() }, fP: { value: new T3.Vector4(0, 0, 30, 0) }, shm: { value: null }, dep: { value: D }, pj: { value: new T3.Vector4() }, ivp: { value: new T3.Matrix4() }, pvp: { value: new T3.Matrix4() }, mb: { value: 0 }, px: { value: new T3.Vector2() }, gl: { value: 0 } });
    f.fragmentShader = f.fragmentShader.replace('void main(){vec3 c=texture2D(t,u).rgb;', `#include <packing>
uniform sampler2D ao,shm;uniform mat4 fI,fS;uniform vec3 fC,fD,fSun,fSky;uniform vec4 fP;/* density, ground height, fall-off, steps */uniform float aoK,mb,gl;uniform mat4 ivp,pvp;uniform vec2 px;${LIN}
    // Resolve contrast edges in the existing final pass. This avoids a
    // multisampled HDR target on Lite without lowering the pixel budget.
    uniform float edgeAA;
    float lum8(vec3 c){return dot(c,vec3(.299,.587,.114));}
    vec3 edge8(vec3 c){
      vec2 d=1./vec2(textureSize(t,0));
      float a=lum8(texture2D(t,u-d).rgb), b=lum8(texture2D(t,u+vec2(d.x,-d.y)).rgb);
      float e=lum8(texture2D(t,u+vec2(-d.x,d.y)).rgb), f=lum8(texture2D(t,u+d).rgb);
      float lo=min(min(a,b),min(e,f)),hi=max(max(a,b),max(e,f));
      if(hi-lo<max(.018,hi*.14))return c;
      vec2 axis=vec2(a+b-e-f,b+f-a-e);
      axis=clamp(axis/(min(abs(axis.x),abs(axis.y))+.04*(a+b+e+f)+.005),-5.,5.)*d;
      vec3 core=.5*(texture2D(t,u-axis*.167).rgb+texture2D(t,u+axis*.167).rgb);
      vec3 wide=.5*core+.25*(texture2D(t,u-axis*.5).rgb+texture2D(t,u+axis*.5).rgb);
      float l=lum8(wide);
      return mix(c,l<lo||l>hi?core:wide,.82);
    }
    void main(){vec2 u0=u;vec3 c=texture2D(t,u).rgb;if(edgeAA>.5)c=edge8(c);float z0=lz(u);if(gl>.01){float b=floor(u.y*36.+floor(time*14.)*7.);float g=fract(sin(b*91.7)*4375.5);if(g>1.-gl*.35){float o=(g-.7)*.06*gl;c=vec3(texture2D(t,u+vec2(o,0.)).r,texture2D(t,u+vec2(o*.4,0.)).g,texture2D(t,u-vec2(o,0.)).b);}}
    if(mb>.001&&z0>1.9){float z=texture2D(dep,u).r;vec4 w=ivp*vec4(vec3(u,z)*2.-1.,1.);w/=w.w;vec4 q=pvp*w;vec2 v=(u-(q.xy/q.w*.5+.5))*mb;float l=length(v);v*=min(1.,.045/max(l,1e-5));if(l>.0012){float k=1.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;for(int i=1;i<7;i++){vec2 q2=u-v*((float(i)+j)/6.-.5);if(lz(q2)>1.9){c+=texture2D(t,q2).rgb;k+=1.;}}c/=k;}}
    if(aoK>.01){float a=texture2D(ao,u).r;c*=mix(vec3(1.),mix(vec3(.05,.045,.07),vec3(1.),a),aoK);}
    if(fP.x>0.){float zd=texture2D(dep,u).r;vec4 w=fI*vec4(vec3(u,zd)*2.-1.,1.);vec3 r=w.xyz/w.w-fC;float L=length(r);r/=L;bool sk=zd>.99999;L=min(L,sk?6000.:4000.);float k=r.y/fP.z,e=abs(k*L)<1e-3?L:(1.-exp(-clamp(k*L,-6.,60.)))/k;float a=1.-exp(-fP.x*exp(-max(fC.y-fP.y,0.)/fP.z)*e);a=min(a,sk?.6:.9);
    float m=max(dot(r,fD),0.),ph=.1+.55*pow(m,6.)+.9*pow(m,40.);vec3 fg=fSky+fSun*ph;
    if(fP.w>.5){float S=min(L,60.),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),li=0.;for(float i=0.;i<fP.w;i++){vec4 q=fS*vec4(fC+r*S*(i+j)/fP.w,1.);vec3 p=q.xyz/q.w;li+=any(lessThan(p.xy,vec2(0.)))||any(greaterThan(p.xy,vec2(1.)))?1.:step(p.z-.002,unpackRGBAToDepth(texture2D(shm,p.xy)));}li/=fP.w;c+=fSun*(.02+.3*pow(m,5.))*li*(1.-exp(-S*fP.x*9.));}
    c=mix(c,fg,a);}`).replace(/vec3 aces\(vec3 x\)\{[^}]*\}/, `/* the fitted ACES curve: bright colours run to white the way film does, instead of clipping */vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*(x*1.9);x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}`); f.fragmentShader = f.fragmentShader.replace('c=mix(vec3(l),c,1.07);', 'c=mix(vec3(l),c,1.);c*=mix(vec3(.97,.99,1.05),vec3(1.03,1.,.95),smoothstep(.15,.7,l));'); f.needsUpdate = true;
  },
  aoPass() {
    const f = Post.fin.uniforms, c = W.cam, t = Math.tan(c.fov * Math.PI / 360), q = this.q, on = q.ao && W.quality > .45; f.edgeAA.value=q.aa===0?1:0; f.pj.value.set(c.near, c.far, t * c.aspect, t); f.aoK.value = on ? .85 : 0; if (!on) return; const w = Math.max(2, Post.main.width >> 1), h = Math.max(2, Post.main.height >> 1); for (const T of [Post.ao, Post.ao2]) if (T.width !== w || T.height !== h) T.setSize(w, h);
    const p = (m, to) => { m.uniforms.pj.value.copy(f.pj.value); m.uniforms.px.value.set(1 / w, 1 / h); Post.q.material = m; W.r.setRenderTarget(to); W.r.render(Post.sc, Post.cam); }; Post.aoM.uniforms.ns.value = q.ao > 1 ? 18 : q.ao < 1 ? 6 : 11; p(Post.aoM, Post.ao); Post.aoB.uniforms.t.value = Post.ao.texture; p(Post.aoB, Post.ao2);
  },
  /* fog lies in the low ground, thicker early, late and in the wet; sunk or indoors there is none */
  fog() {
    const f = Post.fin.uniforms, c = W.cam, p = f.fC.value.setFromMatrixPosition(c.matrixWorld), P = f.fP.value, out = !W.miniScene && W.ug < .5 && !Under() && this.q.d > 0; if (!out) { P.x = 0; return; }
    const lo = 1 - smooth(.12, .5, U.sun.value.y), y = terr(p.x, p.z), wet = W.wetT || 0; P.x = (.00042 + .0007 * lo + .0008 * wet) * (1 - W.ug * 2); P.y = Math.abs(P.y - y) > 40 ? y : lerp(P.y, y, .03);
    f.fI.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); f.fSun.value.copy(SKY.s).multiplyScalar(SKY.pow * (1 - .75 * wet) * (1 - U.night.value * .7) * .5); f.fSky.value.copy(SKY.h).multiplyScalar(.8);
    const m = W.sunL.shadow; P.w = m.map && W.quality > .45 && SKY.pow > .05 ? this.q.vf || 0 : 0; if (P.w) { f.shm.value = m.map.texture; f.fS.value.copy(m.matrix); }
  },
  blur(dt) {
    const f = Post.fin.uniforms, c = W.cam, cur = this.vp || (this.vp = new T3.Matrix4()), pre = this.pvp; cur.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); const p = V3().setFromMatrixPosition(c.matrixWorld), jump = !this.pp || p.distanceTo(this.pp) > 9 + 60 * dt; this.pp = p; const set = Game.save ? Game.save.mblur : 1; if (pre && !jump) { f.ivp.value.copy(cur).invert(); f.pvp.value.copy(pre); } f.mb.value = !pre || jump || !this.q.mb || set === 0 ? 0 : clamp(.0125 / Math.max(dt, .004), .15, 1.1) * (set === undefined ? 1 : set); this.pvp = (pre || new T3.Matrix4()).copy(cur);
  },
  init() {
    this.q = this.L[this.lv]; this.soft(); this.bake(); const M = (m, k) => this.dress(m, k); M(MAT.vc, 'vc'); M(MAT.shiny, 'paint'); M(MAT.soft, 'body'); M(MAT.walk, 'body'); M(MAT.ped, 'body'); M(MAT.tree, 'leaf'); M(MAT.car, 'paint'); M(MAT.house, 'vc'); if (typeof Cars === 'object') M(Cars.mat, 'car'); for (const k in FLAT) M(FLAT[k], 'road'); this.wall(M2.fac); this.wall(M2.sky); for (const k of ['near', 'far', 'water']) this.ground(GMAT[k], k);
    new T3.TextureLoader().load('img/aerial.jpg', t => { t.flipY = false; t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; this.u.uAer.value = t; this.u.uAerK.value = 1; });
    this.sky(); this.post(); FX8.init(); const s = typeof Game === 'object' && Game.save && Game.save.gfx; this.set(s || 'high', true); resize();
  }
};
Gfx.WIN8 = Gfx.HEAD + Gfx.WIN;

/* ---------------- GPU particles: one draw call for all of them; the graphics chip moves them ---------------- */
const FX8 = {
  N: 3072, at: 0, lo: 1e9, hi: -1,
  init() {
    const N = this.N, g = new T3.BufferGeometry(), A = (n, k) => { const a = new T3.BufferAttribute(new Float32Array(N * k), k); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.p = A('position', 3); this.v = A('aV', 3); this.l = A('aL', 4); this.c = A('aC', 4); for (let i = 0; i < N; i++) this.l.array[i * 4] = -99; g.boundingSphere = new T3.Sphere(V3(), 1e9);
    const m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, uniforms: { t: U.time, h: { value: 700 }, sky: U.sky, night: U.night, ug: Gfx.u.uUg },
      vertexShader: `attribute vec3 aV;attribute vec4 aL,aC;uniform float t,h;varying vec4 vC;varying float vA,vK,vR;void main(){float a=t-aL.x,f=a/aL.y;vK=aC.w;vC=vec4(aC.rgb,1.);if(a<0.||f>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}vec3 p=position;float dr=vK>.5&&vK<1.5?1.3:vK>1.5&&vK<2.5?.8:.5;p+=aV*(1.-exp(-dr*a))/dr;p.y-=.5*aL.w*a*a;if(vK>1.5&&vK<2.5){p.x+=sin(a*2.3+position.z*9.)*.35;p.z+=cos(a*1.9+position.x*9.)*.35;}vR=a*(vK>1.5?3.:.4)+position.x*7.;float s=aL.z;if(vK>.5&&vK<1.5)s*=1.+f*2.4;else if(vK<.5||vK>2.5&&vK<3.5)s*=1.-f*.6;vA=vK>.5&&vK<1.5?smoothstep(0.,.18,f)*(1.-f)*(1.-f):1.-smoothstep(.7,1.,f);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(s*h*projectionMatrix[1][1]/max(-mv.z,.1)*.5,220.);if(-mv.z<.25)gl_PointSize=0.;}`,
      fragmentShader: `uniform vec3 sky;uniform float night,ug;varying vec4 vC;varying float vA,vK,vR;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;if(vK>.5&&vK<1.5){float a=smoothstep(1.,.1,r)*vA*.42;vec3 l=mix(sky*(1.-night*.6)+.12,vec3(.4,.36,.32),ug);gl_FragColor=vec4(vC.rgb*l*a,a);}else if(vK>1.5&&vK<2.5||vK>3.5){float c=cos(vR),s=sin(vR);q=mat2(c,-s,s,c)*q;q.x*=1.+abs(sin(vR*1.7))*1.6;float in1=vK>3.5?step(max(abs(q.x)*.9,abs(q.y)*1.8),.4):step(length(q*vec2(1.5,1.)),.42);if(in1<.5||vA<.05)discard;vec3 l=mix(sky*.9+.18,vec3(.6),ug)*(1.-night*.55);gl_FragColor=vec4(vC.rgb*l,1.);}else{float a=exp(-r*r*4.5)*vA*(1.-smoothstep(.85,1.,r));gl_FragColor=vec4(vC.rgb*a*2.6,0.);}}` });
    const o = this.o = new T3.Points(g, m); o.frustumCulled = false; o.renderOrder = 30; W.scene.add(o);
  },
  /* n particles from p. k: 0 spark, 1 smoke, 2 leaf, 3 ember, 4 paper and cash */
  emit(n, p, o = {}) {
    if (!this.o) return; n = Math.max(1, Math.round(n * (Gfx.q ? Gfx.q.fx : 1))); const col = C(o.c || '#ffd27a'), sp = o.sp === undefined ? 2 : o.sp, v = o.v || _z8, r = o.r || 0, t = U.time.value, k = o.k || 0; for (let j = 0; j < n; j++) { const i = this.at; this.at = (i + 1) % this.N; this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.p.setXYZ(i, p.x + rnd(-r, r), p.y + rnd(-r, r) * (o.fl ? 0 : .5), p.z + rnd(-r, r)); const a = Math.random() * TAU, e = rnd(-1, 1), q = Math.sqrt(1 - e * e) * sp * Math.random(); this.v.setXYZ(i, v.x + Math.cos(a) * q, v.y + (o.up ? Math.abs(e) : e) * sp * Math.random(), v.z + Math.sin(a) * q); this.l.setXYZW(i, t + (o.dl || 0) * Math.random(), (o.life || 1) * rnd(.6, 1.2), (o.s || .1) * rnd(.7, 1.3), (o.g === undefined ? 4 : o.g) * Phys.k); const w = o.vary ? rnd(1 - o.vary, 1 + o.vary) : 1; this.c.setXYZW(i, col.r * w, col.g * w, col.b * w, k); }
  },
  flush() { if (this.hi < 0) return; for (const a of [this.p, this.v, this.l, this.c]) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * a.itemSize, (this.hi - this.lo + 1) * a.itemSize); a.needsUpdate = true; } this.lo = 1e9; this.hi = -1; },
  boom(p, s = 1) { this.emit(40 * s, p, { c: '#ffb04a', sp: 9 * s, life: .7, s: .22 * s, g: 9 }); this.emit(18 * s, p, { c: '#ff5a1a', sp: 4 * s, life: .5, s: .9 * s, g: -1 }); this.emit(14 * s, p, { k: 1, c: '#6a625a', sp: 2.4 * s, life: 2.6, s: 1.5 * s, g: -.6, r: .5 }); },
  t: 0, v0: V3(),
  /* the small life of the street: leaves coming down, steam from the grates downtown, dust under the city, fireflies in the parks */
  life(dt) {
    this.t -= dt; if (this.t > 0) return; this.t = .12; const G = Game, p = W.cam.getWorldPosition(this.v0), fx = Gfx.q.fx; if (G.mode === 'title' || !G.save) return; const ug = W.ug > .5; if (ug) { if (Math.random() < .5) this.emit(1, V3(p.x + rnd(-7, 7), p.y + rnd(-1, 2.5), p.z + rnd(-7, 7)), { c: '#8a7a5e', sp: .12, life: 5, s: .022, g: -.004 }); return; }
    if (G.mode !== 'street') return; if (W.weather === 'snow') return; const wx = rnd(-26, 26), wz = rnd(-26, 26), x = p.x + wx, z = p.z + wz; if (W.weather === 'rain') { if (Math.random() < fx) for (let i = 0; i < 4; i++) { const u = p.x + rnd(-9, 9), v = p.z + rnd(-9, 9); this.emit(2, V3(u, groundY(u, v, p.y) + .08, v), { c: '#9fb4c4', sp: 1.1, up: 1, life: .3, s: .035, g: 9 }); } }
    else if (Math.random() < .55 && U.night.value < .9) { const y = terr(x, z); if (y < p.y + 2) this.emit(1, V3(x, y + rnd(3, 6), z), { k: 2, c: pick(LEAF), sp: .5, v: _w8, life: 6, s: .13, g: .16 }); }
    if (Math.hypot(p.x, p.z) < 900 && Math.random() < .5) { /* steam loops: the grates stay where they are */ const i = Math.round(p.x / 34) + (Math.random() * 3 | 0) - 1, j = Math.round(p.z / 34) + (Math.random() * 3 | 0) - 1; if (hash2(i, j) < .4) { const u = i * 34 + 7, v = j * 34 + 9, q = roadAt(u, v, 14); if (q && q.r.c && q.d < q.r.w) this.emit(2, V3(u, groundY(u, v, p.y) + .1, v), { k: 1, c: '#e8ecef', sp: .35, v: _u8, life: 3.4, s: .8, g: -.25, r: .3 }); } }
    if (U.night.value > .8 && Math.random() < .2 && typeof hoodAt === 'function') { const q = roadAt(x, z, 16); if (!q) this.emit(1, V3(x, terr(x, z) + rnd(.4, 1.8), z), { c: '#c8ff5a', k: 3, sp: .3, life: 2.6, s: .06, g: -.03 }); }
  }
};
const _z8 = V3(), _w8 = V3(.9, -.5, .3), _u8 = V3(.15, 1.1, .1);

/* ---------------- greebles: vents, ducts, dishes, meters, cameras ---------------- */
const Greeb = {
  /* rooftops, seen from the El and from above */
  roof(T) {
    const g = new GB(); for (const L of T.lots) { if (L.church || L.k === 'house') continue; const big = L.k === 'big', R = new RNG((L.x * 13 | 0) * 31 + (L.z * 7 | 0)), c = Math.cos(L.ry), s = Math.sin(L.ry), y = L.y + L.h, n = big ? R.i(4, 9) : R.i(0, 3), at = (u, v) => [L.x + c * u + s * v, L.z - s * u + c * v]; if (!big && (L.st === 7 || L.st === 6)) continue; for (let i = 0; i < n; i++) { const [x, z] = at(R.r(-.4, .4) * L.w, R.r(-.42, .4) * L.d), k = R.f(), o = { ry: L.ry }; if (k < .3) { g.bx(x, y, z, 1.1, .7, .9, '#a4a9ab', o); g.add('cyl6', x, y + .74, z, .36, .08, .36, '#3a3f42'); } else if (k < .5) { g.add('cyl6', x, y + .4, z, .11, .8, .11, '#8d9296'); g.add('cone', x, y + .9, z, .2, .2, .2, '#9ba1a5'); } else if (k < .62) { g.bx(x, y, z, .9, .5, 1.1, '#5a5e60', o); g.box(x, y + .54, z, .96, .06, 1.16, '#767b7e', o); } else if (k < .74) { g.bx(x, y, z, .06, .5, .06, '#6d7276'); g.add('dome', x, y + .5, z, .34, .13, .34, '#c9cdcf', { rx: 1 }); } else if (k < .86) { g.bx(x, y, z, .05, 2.2, .05, '#53585b'); for (let q = 0; q < 3; q++) g.box(x, y + 1.3 + q * .35, z, .9 - q * .22, .03, .03, '#53585b', o); } else g.box(x, y + .28, z, .34, .34, big ? 5 : 2.2, '#8f9598', { ry: L.ry + (R.chance(.5) ? 0 : Math.PI / 2) }); } if (big) { const [x, z] = at(0, L.d * .3); g.bx(x, y, z, 2.2, 1.9, 2, '#7d7a72', { ry: L.ry }); g.box(x, y + 1.95, z, 2.4, .1, 2.2, '#5f5c56', { ry: L.ry }); } } return g;
  },
  /* walls, only up close */
  wall(T) {
    const g = new GB(); for (const L of T.lots) { if (L.k === 'house' || L.church) continue; const R = new RNG((L.x * 17 | 0) * 29 + (L.z * 11 | 0)), c = Math.cos(L.ry), s = Math.sin(L.ry), f = L.d / 2, at = (u, v, y) => V3(L.x + c * u + s * v, L.y + y, L.z - s * u + c * v), o = { ry: L.ry }, B = (u, y, v, w, h, d, col, q) => { const p = at(u, v, y); g.box(p.x, p.y, p.z, w, h, d, col, q ? { ...o, ...q } : o); }; const w = L.w / 2 - .16; if (R.chance(.6)) { B(w, L.h / 2, f + .06, .1, L.h, .1, '#4a4f52'); for (let y = 1.6; y < L.h; y += 2.6) B(w, y, f + .07, .16, .07, .13, '#33373a'); B(w, .1, f + .16, .1, .1, .24, '#4a4f52'); } if (R.chance(.45)) { B(-w + .32, .85, f + .1, .3, .42, .16, '#8b9092'); B(-w + .32, 1.02, f + .19, .18, .14, .03, '#cfe0e4'); B(-w + .32, .35, f + .07, .05, .7, .05, '#7a7f82'); } if (R.chance(.25)) { B(R.r(-w * .6, w * .6), 3.1, f + .1, .22, .1, .2, '#d8dbdc'); } if (R.chance(.35)) B(0, 3.26 + R.r(0, .3), f + .035, L.w * .96, .035, .035, '#25282a'); if (R.chance(.3)) { const u = R.r(-w * .7, w * .7); B(u, .32, f + .05, .42, .26, .05, '#3b4043'); for (let i = -1; i < 2; i++) B(u, .32 + i * .08, f + .08, .38, .025, .02, '#8a9093'); } if (L.k === 'big' && L.h > 9) { for (let y = 6.4; y < Math.min(L.h, 15); y += 3) { B(-3, y - .1, f + .55, 2.6, .07, 1, '#33373a'); for (const e of [-1, 1]) B(-3 + e * 1.28, y + .38, f + .55, .05, .9, 1, '#3b4043', {}); B(-3, y + .84, f + 1.04, 2.6, .05, .05, '#3b4043'); B(-3, y + .4, f + 1.04, 2.6, .04, .04, '#3b4043'); } } } return g;
  }
};
{ const a = layer1; layer1 = function (T) { const G = a(T); if (Gfx.q && Gfx.q.gr) { const g = Greeb.roof(T); if (g.p.length) { const m = g.mesh(); G.add(m); } } return G; }; const b = layer2; layer2 = function (T) { const G = b(T); if (Gfx.q && Gfx.q.gr) { const g = Greeb.wall(T); if (g.p.length) { const m = g.mesh(); m.castShadow = false; G.add(m); } } return G; }; }

/* ---------------- joining it to the engine ---------------- */
{ const f = buildWorld; buildWorld = function (c) { f(c); Gfx.init(); }; }
{ const f = updateSky; updateSky = function (dt) { f(dt); if (!Gfx.pm) return; const e = W.scene.environment ? 1 : 0; W.hemi.intensity *= 1 - .5 * e; Gfx.u.uSunP.value.copy(SKY.s).multiplyScalar(SKY.pow * (1 - W.ug)); Gfx.u.uWet8.value = (W.wetT || 0) * (1 - W.ug) * (W.weather === 'snow' ? .3 : 1); Gfx.u.uUg.value = W.ug; }; }
{ const f = updateWorld; updateWorld = function (dt) { f(dt); if (!Gfx.pm) return; Gfx.dt = dt; Gfx.env(); Gfx.look(dt); FX8.life(dt); FX8.o.material.uniforms.h.value = Post.main.height; FX8.flush(); const G = Game.glitch || 0; Post.fin.uniforms.gl.value = G; if (G) Game.glitch = Math.max(0, G - dt * .8); }; }
{ const f = renderFrame; renderFrame = function () { if (Gfx.pm && !W.miniScene && Gfx.mir.on && Gfx.q.mir && (W.fr | 0) % 2 === 0) Gfx.mirrorPass(); if (Gfx.pm) { W.cam.updateMatrixWorld(); Gfx.blur(Gfx.dt || .016); Gfx.fog(); } f(); }; }
