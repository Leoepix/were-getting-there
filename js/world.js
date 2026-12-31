/* world.js — sky, light, ground, procedural neighbourhoods along the real tracks, real skyline, landmarks, post-processing */
'use strict';
const W = { scene: null, cam: null, group: null, chunks: new Map(), cells: new Map(), day: .705, dayRate: 1 / 900, active: 'L', weather: 'clear', ug: 0, quality: 1 };

/* ---------------- masks: real water + parks -> texture + lookup ---------------- */
const MK = { n: 2048, x0: -7000, z0: -6400, size: 14000 };
function buildMask() {
  const c = document.createElement('canvas'); c.width = c.height = MK.n; const g = c.getContext('2d', { willReadFrequently: true }), k = MK.n / MK.size; g.fillStyle = '#000'; g.fillRect(0, 0, MK.n, MK.n); g.globalCompositeOperation = 'lighter';
  const poly = (p, f) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo((p[i] - MK.x0) * k, (p[i + 1] - MK.z0) * k); g.closePath(); g.fill(); };
  PHL.parks.forEach(p => poly(p, '#0f0')); g.globalCompositeOperation = 'lighten'; PHL.water.forEach(p => poly(p, '#f00'));
  const im=g.getImageData(0,0,MK.n,MK.n), d=im.data, step=MK.size/MK.n; for(let j=0;j<MK.n;j++)for(let i=0;i<MK.n;i++){const p=(j*MK.n+i)*4;if(d[p]<90&&d[p+1]<90&&LandUse.treePark(MK.x0+(i+.5)*step,MK.z0+(j+.5)*step))d[p+1]=255;}g.putImageData(im,0,0);MK.data=d; const t = new T3.CanvasTexture(c); t.flipY = false; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.anisotropy = 4; MK.tex = t;
}
/* a third channel: how built-up a place is, from its streets. Keeps fields green and city blocks paved */
function buildUrban() { const c = document.createElement('canvas'), n = 512; c.width = c.height = n; const g = c.getContext('2d'), k = n / MK.size; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const r of ROADS) { if (!r.c || r.bfb || r.xt) continue; for(let s=0;s<r.len;s+=34){const e=Math.min(r.len,s+34),m=(s+e)/2,h=hoodAt(r.pos(m).x,r.pos(m).z).st; for(const sd of [-1,1]){const p=r.pos(m,sd*(r.w+11)),u=LandUse.type(p.x,p.z); if(u==='residential'||u==='open'||u==='unknown'&&h.house)continue; const a=r.pos(s,sd*(r.w+7)),b=r.pos(e,sd*(r.w+7));g.strokeStyle=u==='office'||u==='industrial'||h.big?'#0000b0':'#000078';g.lineWidth=28*k;g.beginPath();g.moveTo((a.x-MK.x0)*k,(a.z-MK.z0)*k);g.lineTo((b.x-MK.x0)*k,(b.z-MK.z0)*k);g.stroke();}} } const f = MK.tex.image.getContext('2d'); f.globalCompositeOperation = 'lighter'; f.filter = 'blur(3px)'; f.imageSmoothingEnabled = true; f.drawImage(c, 0, 0, MK.n, MK.n); f.filter = 'none'; MK.tex.needsUpdate = true; }
function mask(x, z, ch) { const i = Math.floor((x - MK.x0) / MK.size * MK.n), j = Math.floor((z - MK.z0) / MK.size * MK.n); if (i < 0 || j < 0 || i >= MK.n || j >= MK.n) return x < TX0 && !ch && Far.wet(x, z) ? 255 : 0; return MK.data[(j * MK.n + i) * 4 + ch]; }
const isWater = (x, z) => Live.on ? Live.water(x, z) : mask(x, z, 0) > 90, isPark = (x, z) => mask(x, z, 1) > 90;
const waterNear = (x, z, r) => isWater(x, z) || isWater(x + r, z) || isWater(x - r, z) || isWater(x, z + r) || isWater(x, z - r);
const RIVER = [[-6400, 7600], [-3260, 5070], [-1720, 2820], [-730, 1650], [35, 900], [1570, 955], [2300, 940], [2800, -500], [9000, -2500]];
const riverX = z => { for (let i = 1; i < RIVER.length; i++) if (z < RIVER[i][0]) { const a = RIVER[i - 1], b = RIVER[i]; return lerp(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]))); } return -3000; };
function region(x, z) {
  if (isWater(x, z)) return 'water'; if (isPark(x, z)) return 'park'; const rx = riverX(z);
  if (x > rx) return Math.hypot(x - 1500, z - 120) < 620 ? 'row' : 'suburb';
  if (Math.abs(x) < 640 && Math.abs(z) < 300) return 'center'; if (x < -2440) return Math.hypot(x + 4600, z + 5450) < 520 ? 'row' : 'suburb';
  if (rx - x < 330 && (z < -250 || z > 700)) return 'industrial'; if (Math.hypot(x + 640, z - 20) < 380) return 'center'; if (z < -3300) return 'suburb'; return 'row';
}

/* ---------------- facade shader: windows, doors, brick, cornices, night lights ---------------- */
const FACADE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 facade(vec2 uv,float topH,float roof,vec4 st,vec3 base,out float glow,out float gloss){
  glow=0.;gloss=0.;float style=floor(st.x+.5),seed=st.y,k=st.z;uv/=k;topH/=k;float fw=max(fwidth(uv.x),fwidth(uv.y));float det=clamp(1.4-fw*1.2,0.,1.);
  if(uv.y<0.){float br=step(.9,fract(uv.y*2.4))+step(.94,fract(uv.x*1.1+floor(uv.y*2.4)*.5));return mix(vec3(.36,.34,.31),base*.6,.25)*(1.-.18*min(br,1.)*clamp(1.4-fw*5.,0.,1.));}
  if(roof>.5){float n=h21(floor(uv*.8)+seed);return mix(vec3(.10,.10,.11),base*.35,.25)*(.85+n*.25);}
  float fh=3.05,bw=2.8;vec3 col=base;vec3 trim=mix(vec3(.82,.79,.72),vec3(.25,.3,.32),step(.62,h21(vec2(seed,3.))));
  if(style>1.5&&style<2.5){fh=3.8;bw=4.2;}if(style>2.5&&style<3.5){fh=3.7;bw=1.7;}if(style>3.5&&style<4.5){fh=3.6;bw=2.1;}
  float fl=floor(uv.y/fh),by=fract(uv.y/fh),bi=floor(uv.x/bw),bx=fract(uv.x/bw);
  float gsh=0.;float lit=step(1.-mix(.16,.62,st.w),h21(vec2(bi+seed*17.,fl+seed*3.)));vec3 warm=mix(vec3(1.,.66,.28),vec3(.75,.88,1.),step(.78,h21(vec2(fl+seed,bi+9.))));
  float rv=h21(vec2(bi*3.+seed,fl*5.+1.));vec3 sk=mix(vec3(.075,.095,.12),uSky*.62,clamp(.22+.5*by+.22*rv,0.,1.));float win=0.;
  if(style<1.5||style>4.5){
    if(style>7.5){vec2 sq=vec2(uv.x*1.3+floor(uv.y*2.6)*.37,uv.y*2.6);float sn=h21(floor(sq)+seed);col*=.72+.5*sn;col=mix(col,vec3(.5,.47,.42),step(.92,max(fract(sq.x),fract(sq.y)))*clamp(1.-fw*5.,0.,1.));}else if(style>6.5){col*=1.-.12*step(.93,fract(uv.y*.9));col=mix(col,vec3(.55,.33,.17),step(.6,h21(vec2(floor(uv.x/2.8),seed)))*step(fh,uv.y)*.75);}else if(style<4.5||style>5.5){float br=step(.84,fract(uv.y*9.+.05))+step(.95,fract(uv.x*3.6+floor(uv.y*9.)*.5));float bk=clamp(1.-fw*16.,0.,1.);col*=1.-.2*min(br,1.)*bk;col*=1.+(h21(floor(vec2(uv.x*3.6+floor(uv.y*9.)*.5,uv.y*9.)))-.5)*.22*bk;}else col*=1.-.16*step(.86,fract(uv.y*4.5))*clamp(1.-fw*9.,0.,1.);
    bool gf=uv.y<fh;float wx=abs(bx-.5),wy=abs(by-.52);float ww=style>6.5&&style<7.5?.36:.18;win=step(wx,ww)*step(wy,.29);float tr=step(wx,ww+.055)*step(wy,.36)-win;if(style>5.5&&style<6.5){float sh2=step(.235,wx)*step(wx,.33)*step(wy,.31);vec3 shc=mix(vec3(.03,.07,.05),vec3(.16,.02,.02),step(.7,h21(vec2(seed,6.))));if(uv.y>fh)shc=mix(shc,vec3(.05,.06,.09),step(.4,h21(vec2(seed,7.))));col=mix(col,shc,sh2*det);}float mull=step(abs(by-.52),.018)*win;
    if(gf&&style>.5&&style<1.5){float sh=step(uv.y,2.45)*step(.35,uv.y)*step(.04,fract(uv.x/2.2));win=sh;tr=0.;mull=0.;col=mix(col,vec3(.1,.11,.12),step(uv.y,2.55));{float q=floor(uv.x/2.2),r=h21(vec2(q+seed,4.)),fx=fract(uv.x/2.2);vec3 in1=mix(vec3(.33,.27,.19),vec3(.24,.26,.27),r)*(.55+.45*uv.y/2.5);float gd=step(uv.y,.75+.5*h21(vec2(floor(uv.x*2.6),seed)))*step(.35,h21(vec2(floor(uv.x*2.6),seed+2.)));vec3 gc=.25+.3*cos(6.28*(vec3(0.,.33,.67)+h21(vec2(floor(uv.x*2.6),floor(uv.y*3.)+seed))));gc=mix(vec3(dot(gc,vec3(.33))),gc,.45)*.85;in1=mix(in1,gc,gd*.8*det);in1=mix(in1,vec3(.62,.55,.42),step(abs(uv.y-2.2),.05)*.7);if(r>.72){in1=mix(vec3(.3,.12,.08),vec3(.1,.16,.13),step(.86,r))*(.8+.2*step(.12,abs(fx-.5)));in1=mix(in1,vec3(.14,.17,.2),step(abs(fx-.5),.3)*step(1.,uv.y)*step(uv.y,2.1));}float rf=smoothstep(.35,.0,abs(fract(uv.x*.13+uv.y*.22+seed)-.5));sk=mix(in1,uSky*.75,.16+.3*rf);gsh=1.;}float aw=step(2.45,uv.y)*step(uv.y,3.05);vec3 ac=.5+.45*cos(6.28*(vec3(0.,.33,.67)+h21(vec2(seed,8.+floor(uv.x/6.)))));ac=mix(vec3(dot(ac,vec3(.33))),ac,.45)*.9;col=mix(col,ac*ac*(.7+.3*step(.5,fract(uv.x*1.3))),aw);lit=step(.25,h21(vec2(seed,floor(uv.x/6.))));}
    else if(gf&&mod(bi,2.)<.5&&(style<.5||style>5.5)){win=0.;tr=0.;mull=0.;float dr=step(wx,.17)*step(uv.y,2.2)*step(.35,uv.y);vec3 dc=.35+.35*cos(6.28*(vec3(.1,.4,.7)+h21(vec2(seed+bi,2.))));col=mix(col,trim,step(wx,.22)*step(uv.y,2.35)*det);dc=mix(vec3(dot(dc,vec3(.33))),dc,.5)*.75;col=mix(col,dc*dc,dr);}
    if(uv.y<.35)col=vec3(.42,.41,.39);col=mix(col,trim,clamp(tr,0.,1.)*det);if(uv.y>topH-.55)col=mix(trim*.75,trim,step(.5,fract(uv.x*1.6)));sk=mix(sk,trim*.6,mull);
    if(!gf&&rv>.45){float bl=.5+.29-(rv-.45)*.8;sk=mix(sk,vec3(.6,.56,.47)*(.75+.25*step(.5,fract(uv.y*6.))),step(bl,by)*.75*step(.02,abs(by-.52)));}
  }else if(style<2.5){win=step(abs(bx-.5),.36)*step(abs(by-.52),.32);float g=max(step(.9,fract(uv.x*1.4)),step(.9,fract(uv.y*1.4)));sk=mix(sk,vec3(.12),g*det);if(uv.y>topH-.8)col*=.7;}
  else if(style<3.5){win=step(.07,bx)*step(.16,by);col=base*.45;sk=mix(uSky*.8,base*.5,.45)*(.75+.4*h21(vec2(bi,fl)+seed));gloss=.75;}
  else{win=step(abs(bx-.5),.26)*step(abs(by-.5),.3);col*=.9+.12*step(.5,bx);if(uv.y>topH-1.2)col*=1.12;}
  if(style>2.5&&style<4.5&&uv.y<3.6){float pn=step(.05,fract(uv.x/3.));win=pn*step(.25,uv.y);col=base*.6;sk=mix(uSky*.5,vec3(.08,.09,.1),.5);gloss=.6;lit=step(.2,h21(vec2(seed,floor(uv.x/9.))));if(uv.y>3.2)win=0.;gsh=2.;}
  float amt=win*mix(.42,1.,det);col=mix(col,sk,amt);gloss=max(gloss*amt,amt*.5);
  float L=lit*win;glow=L*uNight;if(glow>.01){vec3 lt=warm*(.6+.5*h21(vec2(bi,fl*3.+seed)));if(gsh>.5){float up=clamp(uv.y/3.,0.,1.);lt=gsh<1.5?(sk*1.5+.1)*mix(vec3(1.,.8,.55),vec3(1.),.35)*(.7+.6*up):vec3(1.,.86,.62)*(.2+.42*up)*(.62+.38*step(.5+.45*h21(vec2(floor(uv.x*1.1),seed)),uv.y));}col=mix(col,lt,glow);}return col;}`;
function facadeMat(inst) {
  const m = new T3.MeshStandardMaterial({ roughness: .85, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = U.night; s.uniforms.uSky = U.sky; m.userData.sh = s;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vF;flat varying vec4 vSt;varying float vTop;${inst ? 'attribute vec4 aDim;attribute vec4 aStyle;' : 'attribute vec4 aFac;attribute vec4 aStyle;attribute vec3 aCol;'}varying vec3 vBase;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSt=aStyle;` + (inst ? `vTop=aDim.y-aDim.w;vBase=instanceColor;if(normal.y>.5)vF=vec3(position.x*aDim.x,position.z*aDim.z+999.,1.);else if(abs(normal.x)>.5)vF=vec3((position.z+.5)*aDim.z,position.y*aDim.y-aDim.w,0.);else vF=vec3((position.x+.5)*aDim.x,position.y*aDim.y-aDim.w,0.);` : 'vTop=aFac.w;vBase=aCol;vF=aFac.xyz;'));
    if (inst) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uNight;uniform vec3 uSky;varying vec3 vF;flat varying vec4 vSt;varying float vTop;varying vec3 vBase;${FACADE}\nfloat fGlow=0.;float fGloss=0.;`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb=facade(vF.xy,vTop,vF.z,vSt,vBase,fGlow,fGloss);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.12,fGloss);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fGloss*.25;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*fGlow*1.05;');
    if (!inst) s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', 'float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.16);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff);');
  };
  return m;
}
const BOX0 = new T3.BoxGeometry(1, 1, 1).translate(0, .5, 0); BOX0.userData.shared = true;
const treeGeo = (() => { const g = new GB(); g.cyl(0, 0, 0, .13, 1.6, '#5a4636'); g.add('ico', 0, 2.5, 0, 1.15, 1.2, 1.15, '#ffffff', { jit: .5 }); g.add('ico', .6, 2, .3, .75, .7, .75, '#e8e8e8', { jit: .5 }); g.add('ico', -.55, 2.15, -.35, .8, .75, .8, '#f2f2f2', { jit: .5 }); const q = g.geo(); q.userData.shared = true; return q; })();
const carGeo = (() => { const g = new GB(); g.bx(0, .3, 0, 1.78, .42, 4.25, '#ffffff'); g.bx(0, .7, -.05, 1.66, .16, 4, '#ffffff'); { const f = -.95, b = 1.65, tf = -.25, tb = 1.15, y0 = .84, y1 = 1.4, w = .8, u = .64, gl = '#1d242b'; g.quad([-w, y0, f], [w, y0, f], [u, y1, tf], [-u, y1, tf], gl); g.quad([-w, y0, b], [w, y0, b], [u, y1, tb], [-u, y1, tb], gl); for (const s of [-1, 1]) g.quad([s * w, y0, f], [s * w, y0, b], [s * u, y1, tb], [s * u, y1, tf], gl); g.quad([-u, y1, tf], [u, y1, tf], [u, y1, tb], [-u, y1, tb], '#ffffff'); for (const s of [-1, 1]) g.box(s * .74, 1.1, .45, .05, .56, .1, '#ffffff', { rz: s * .28 }); } g.box(0, .44, -2.14, 1.7, .16, .08, '#22262b'); g.box(0, .44, 2.14, 1.7, .16, .08, '#22262b'); for (const s of [-1, 1]) g.box(s * .98, .92, -.75, .18, .12, .1, '#22262b'); for (const x of [-.8, .8]) for (const z of [-1.3, 1.3]) g.add('cyl', x, .32, z, .32, .22, .32, '#151515', { rz: Math.PI / 2 }); for (const s of [-1, 1]) { g.box(s * .66, .62, -2.13, .34, .13, .05, '#fff2c8', { glow: -3.4 }); g.box(s * .68, .64, 2.13, .3, .15, .05, '#c8201a', { glow: -2 }); } g.box(0, .52, 2.14, .4, .13, .04, '#f2efe0'); const q = g.geo(); q.userData.shared = true; return q; })();
const houseGeo = (() => { const g = new GB(); g.bx(0, -.42, 0, .99, .44, .99, '#7d776c'); g.bx(0, 0, 0, 1, .62, 1, '#ffffff'); g.gable(0, .62, 0, 1.1, .38, 1.08, '#5d5148'); g.bx(.28, .62, .1, .1, .42, .1, '#8a4a38'); for (const [x, y] of [[-.28, .36], [.28, .36], [-.28, .1], [.28, .1]]) { g.box(x, y + .06, .505, .16, .15, .02, '#39424c', { glow: 0 }); g.box(x, y + .06, .51, .13, .12, .02, '#4c5a66', { glow: -1.55 }); g.box(x, y + .06, -.51, .13, .12, .02, '#4c5a66', { glow: -1.55 }); g.box(.51, y + .06, x, .02, .12, .12, '#4c5a66', { glow: -1.55 }); g.box(-.51, y + .06, x, .02, .12, .12, '#4c5a66', { glow: -1.55 }); } g.bx(0, 0, .52, .16, .3, .04, '#6b2d24'); g.bx(0, .3, .6, .4, .03, .24, '#e9e4d8'); g.bx(-.17, 0, .7, .03, .3, .03, '#e9e4d8'); g.bx(.17, 0, .7, .03, .3, .03, '#e9e4d8'); const q = g.geo(); q.userData.shared = true; return q; })();
const M2 = {};
/* batch of facade boxes */
class Batch {
  constructor() { this.b = []; this.t = []; this.h = []; this.c = []; }
  /* fd: how far the foundation goes down below y */
  box(x, y, z, w, h, d, ry, col, style, seed, k = 1, lit = .5, fd = 0) { this.b.push([x, y - fd, z, w, h + fd, d, ry, col, style, seed, k, lit, fd]); }
  tree(x, y, z, s, ry, col) { this.t.push([x, y, z, s, s * (.85 + hash2(x * 9, z * 9) * .4), s, ry, col]); }
  house(x, y, z, w, h, d, ry, col) { this.h.push([x, y, z, w, h, d, ry, col]); }
  car(x, y, z, ry, col, rx = 0, rz = 0) { this.c.push([x, y, z, 1, 1, 1, ry, col, rx, rz]); }
  build(parent) {
    const mk = (geo, mat, a, sh) => { if (!a.length) return; const m = new T3.InstancedMesh(geo, mat, a.length); a.forEach((q, i) => { if (geo === carGeo) _e.set(q[8] || 0, q[6], q[9] || 0); else _e.set(0, q[6], 0); _q.setFromEuler(_e); _m.compose(_p.set(q[0], q[1], q[2]), _q, _s.set(q[3], q[4], q[5])); m.setMatrixAt(i, _m); m.setColorAt(i, C(q[7])); }); m.castShadow = m.receiveShadow = sh; m.computeBoundingSphere(); parent.add(m); return m; };
    if (this.b.length) { const g = BOX0.clone(), D = new Float32Array(this.b.length * 4), S = new Float32Array(this.b.length * 4); this.b.forEach((q, i) => { D.set([q[3], q[4], q[5], q[12]], i * 4); S.set([q[8], q[9], q[10], q[11]], i * 4); }); g.setAttribute('aDim', new T3.InstancedBufferAttribute(D, 4)); g.setAttribute('aStyle', new T3.InstancedBufferAttribute(S, 4)); g.userData = {}; mk(g, M2.fac, this.b, true); }
    const M = (a, f, mat, tr) => { if (!a.length) return; const m = new Merge(); a.forEach(q => f(m, q)); parent.add(m.mesh(mat, tr)); };
    M(this.t, (m, q) => { const k = kindOf(q[0], q[2], 1.3 + q[3]); m.add(`tree_${k}${this.t.length > 60 ? 1 : 0}`, q[0], q[1], q[2], q[3] * .92, q[4] * .92, q[5] * .92, q[6], leafOf(k, q[0], q[2])); }, MAT.tree, 1); M(this.h, (m, q) => { const v = houseKind(q[0], q[2]); m.add('house' + v + 'b', q[0], q[1], q[2], q[3], q[4] * (HOUSETALL[v] || 1), q[5], q[6], housePaint(v, q[7])); }, MAT.vc); M(this.c, (m, q) => { const w = [q[7]]; q.model = CARK[hash2(q[0] * 3 | 0, q[2] * 3 | 0) * 8 | 0]; m.add('car_' + q.model, q[0], q[1], q[2], 1, 1, 1, q[6], s => s ? carCol(s) : w, q[8] || 0, q[9] || 0); }, MAT.shiny);
  }
}
const BRICK = ['#9a6350', '#8b5747', '#a87059', '#7d5146', '#b28068', '#956452', '#a67561', '#c9b799', '#918a7f', '#b99a82', '#745a4e', '#d3c6ae'];
const LEAF = ['#5d7d3a', '#6d8b3f', '#4e7038', '#86913f', '#c98a2c', '#d06a24', '#b9482a', '#7a8a3c', '#dba63a'];
const CARC = ['#c8ccd0', '#20242a', '#8d1f22', '#234a7c', '#e8e6df', '#5a6168', '#2f5d46', '#b98a2c'];

/* ---------------- murals: Philadelphia has more than any city; these are original designs ---------------- */
const MUR = [];
function buildMurals() {
  const M = (w, h, f) => { const t = canvasTex(w, h, f); const m = new T3.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new T3.Color(1, 1, 1), emissiveIntensity: .12, roughness: .9 }); MUR.push({ m, a: w / h }); };
  const love = (lines, bg, ink, acc) => M(512, 320, g => { g.fillStyle = bg; g.fillRect(0, 0, 512, 320); g.fillStyle = acc; for (let i = 0; i < 9; i++) { g.save(); g.translate(256, 170); g.rotate(i / 9 * TAU); g.globalAlpha = .28; g.fillRect(0, -26, 520, 52); g.restore(); } g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((s, i) => { fitText(g, s, 470, 118, 800); const y = 160 + (i - (lines.length - 1) / 2) * 96; g.lineWidth = 14; g.strokeStyle = ink; g.lineJoin = 'round'; g.strokeText(s, 256, y); g.fillStyle = '#fff'; g.fillText(s, 256, y); }); });
  love(['SEE ME', 'LIKE I SEE YOU'], '#e23b2e', '#1a2b57', '#ffc72c'); love(['HOME IS WHERE', 'THE EL IS'], '#1677b8', '#0c1f3d', '#7fd0f0'); love(['MISS YOU TOO', 'OFTEN', 'NOT TO RIDE'], '#f3b229', '#7a1f1f', '#fff3b8'); love(['MEET ME ON', '52ND STREET'], '#18936b', '#0b2c23', '#b7f0b5'); love(['HOLD TIGHT'], '#d94f91', '#3b0f33', '#ffd0e2'); love(['FOREVER', 'BEGINS WHEN', 'YOU SAY GO'], '#3d3a8c', '#0d0b2c', '#f59f3a');
  M(384, 384, g => { const s = g.createLinearGradient(0, 0, 0, 384); s.addColorStop(0, '#ffb347'); s.addColorStop(1, '#c43d6b'); g.fillStyle = s; g.fillRect(0, 0, 384, 384); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(192, 150, 100, 0, TAU); g.fill(); g.fillStyle = '#4a2434'; g.beginPath(); g.ellipse(192, 200, 62, 84, 0, 0, TAU); g.fill(); g.fillStyle = '#23131f'; g.beginPath(); g.arc(192, 130, 84, Math.PI, 0); g.quadraticCurveTo(290, 260, 250, 270); g.lineTo(244, 170); g.lineTo(140, 170); g.lineTo(134, 270); g.quadraticCurveTo(94, 260, 108, 130); g.fill(); g.fillStyle = '#7a3c46'; g.fillRect(120, 290, 144, 94); for (let i = 0; i < 26; i++) { g.fillStyle = ['#f7d154', '#2aa198', '#e8543f', '#fff'][i % 4]; g.beginPath(); g.arc(hash2(i, 1) * 384, 300 + hash2(i, 2) * 84, 7 + hash2(i, 3) * 13, 0, TAU); g.fill(); } });
  M(512, 384, g => { g.fillStyle = '#12395b'; g.fillRect(0, 0, 512, 384); for (let i = 0; i < 70; i++) { g.strokeStyle = ['#2fb6c9', '#f7b733', '#ef5d60', '#ecf4e8', '#7bc86c'][i % 5]; g.lineWidth = 5 + hash2(i, 7) * 12; g.beginPath(); const y = i * 9 - 120; g.moveTo(0, y); g.bezierCurveTo(170, y + 160 * Math.sin(i), 340, y - 130, 512, y + 70); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.ellipse(270, 190, 110, 44, -.3, 0, TAU); g.fill(); g.beginPath(); g.moveTo(170, 220); g.lineTo(110, 180); g.lineTo(120, 260); g.fill(); g.fillStyle = '#12395b'; g.beginPath(); g.arc(335, 163, 8, 0, TAU); g.fill(); });
  M(512, 320, g => { g.fillStyle = '#f2e2c4'; g.fillRect(0, 0, 512, 320); for (let y = 0; y < 8; y++)for (let x = 0; x < 13; x++) { g.fillStyle = ['#d1495b', '#edae49', '#66a182', '#2e4057', '#8d96a3', '#00798c'][Math.floor(hash2(x, y) * 6)]; g.beginPath(); const X = x * 40, Y = y * 40; hash2(x + 3, y) > .5 ? (g.moveTo(X, Y), g.lineTo(X + 40, Y), g.lineTo(X, Y + 40)) : (g.moveTo(X + 40, Y), g.lineTo(X + 40, Y + 40), g.lineTo(X, Y + 40)); g.fill(); } });
  M(384, 384, g => { g.fillStyle = '#0c2340'; g.fillRect(0, 0, 384, 384); const p = ['#e81828', '#fff', '#f6b221', '#3ea0d6']; for (let i = 0; i < 40; i++) { g.strokeStyle = p[i % 4]; g.lineWidth = 3; g.beginPath(); g.arc(192, 230, 30 + i * 8, Math.PI, 0); g.stroke(); } g.fillStyle = '#d6b16a'; g.beginPath(); g.moveTo(120, 290); g.quadraticCurveTo(140, 270, 142, 180); g.quadraticCurveTo(192, 110, 242, 180); g.quadraticCurveTo(244, 270, 264, 290); g.closePath(); g.fill(); g.strokeStyle = '#4b3413'; g.lineWidth = 6; g.beginPath(); g.moveTo(205, 290); g.lineTo(196, 250); g.lineTo(210, 225); g.lineTo(200, 190); g.stroke(); });
}

/* ---------------- sky + lighting ---------------- */
const KEYS = [ // t, zenith, horizon, sun colour, sun power, ambient, fog density, night
  [0, '#070b1e', '#1b2747', '#8fa9ff', .5, .5, .00075, 1], [.2, '#0c1230', '#2c2f55', '#8fa9ff', .45, .5, .0008, 1], [.26, '#33538f', '#f79a6b', '#ff9a5c', 1.5, .8, .0009, .55], [.32, '#3f7cc4', '#ffd7a8', '#ffd29a', 2.9, 1.0, .00075, 0],
  [.45, '#2f77cf', '#bfe0f5', '#fff3dc', 3.7, 1.25, .00055, 0], [.62, '#3a7bcb', '#cfe2ee', '#ffecc8', 3.6, 1.2, .0006, 0], [.70, '#4676b8', '#ffd59b', '#ffc27a', 3.5, 1.02, .0007, .06], [.755, '#3b4f91', '#ff9a56', '#ff8a45', 2.7, .85, .0008, .3], [.80, '#23295f', '#e2627a', '#ff6a50', 1.1, .68, .00085, .75], [.845, '#0f1538', '#31305c', '#8fa9ff', .5, .55, .0008, 1], [1, '#070b1e', '#1b2747', '#8fa9ff', .5, .5, .00075, 1]].map(k => [k[0], new T3.Color(k[1]), new T3.Color(k[2]), new T3.Color(k[3]), k[4], k[5], k[6], k[7]]);
const SKY = { z: new T3.Color(), h: new T3.Color(), s: new T3.Color(), pow: 3, amb: 1, fog: .0007, night: 0 };
function buildSky() {
  const m = new T3.ShaderMaterial({
    side: T3.BackSide, depthWrite: false, fog: false, uniforms: { zen: { value: SKY.z }, hor: { value: SKY.h }, sunC: { value: SKY.s }, sun: U.sun, time: U.time, night: U.night, cloud: { value: .5 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 zen,hor,sunC,sun;uniform float time,night,cloud;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.62));float sd=max(dot(v,sun),0.);c+=sunC*(pow(sd,7.)*.16+pow(sd,60.)*.3)*(1.-night*.8);
    float disc=smoothstep(.99955,.99975,sd);c+=mix(sunC*14.,vec3(1.6,1.7,1.9),night)*disc;
    if(v.y>.015){vec2 p=v.xz/(v.y+.14);float q=fb(p*1.15+time*.006),q2=fb(p*1.15+sun.xz*.22+time*.006);float a=smoothstep(.62-cloud*.24,.95-cloud*.2,q);vec3 lc=mix(hor*1.02,sunC*.95,.5)+sunC*pow(sd,5.)*.6;vec3 cc=mix(lc,mix(hor,zen,.55)*.72,smoothstep(-.06,.2,q2-q+a*.25));c=mix(c,mix(cc,c*.9,night*.7),a*.86*smoothstep(.015,.2,v.y));
      if(night>.3){vec2 g=floor(v.xz/(v.y+.35)*150.);float s=step(.9965,h(g))*h(g+3.);c+=vec3(.9,.95,1.)*s*smoothstep(.5,1.,night)*(1.-a)*(.6+.4*sin(time*2.+s*90.));}}
    gl_FragColor=vec4(c,1.);}`
  });
  const s = new T3.Mesh(new T3.SphereGeometry(10, 32, 20), m); s.frustumCulled = false; s.renderOrder = 20; W.sky = s; /* drawn last, so only where nothing else is */ W.scene.add(s);
  W.sunL = new T3.DirectionalLight('#fff', 3); W.sunL.castShadow = true; const c = W.sunL.shadow; c.mapSize.set(2048, 2048); c.camera.near = 1; c.camera.far = 260; c.camera.left = c.camera.bottom = -46; c.camera.right = c.camera.top = 46; c.bias = -.0006; c.normalBias = .05; W.scene.add(W.sunL, W.sunL.target);
  W.pl = [0, 1].map(() => { const p = new T3.PointLight('#ffe6c4', 0, 32, 1.5); W.scene.add(p); return p; }); W.spot = new T3.SpotLight('#fff2d8', 0, 70, .5, .6, 1.1); W.scene.add(W.spot, W.spot.target); W.hemi = new T3.HemisphereLight('#bcd4ff', '#6d5f50', 1); W.scene.add(W.hemi); W.scene.fog = new T3.FogExp2('#cde', .0007);
}
const cA = new T3.Color(), cB = new T3.Color();
function updateSky(dt) {
  W.day = (W.day + dt * W.dayRate * (W.day > .84 || W.day < .22 ? 1.7 : 1)) % 1; const t = W.day; let i = 1; while (KEYS[i][0] < t) i++; const a = KEYS[i - 1], b = KEYS[i], f = (t - a[0]) / (b[0] - a[0]);
  SKY.z.lerpColors(a[1], b[1], f); SKY.h.lerpColors(a[2], b[2], f); SKY.s.lerpColors(a[3], b[3], f); SKY.pow = lerp(a[4], b[4], f); SKY.amb = lerp(a[5], b[5], f); SKY.fog = lerp(a[6], b[6], f); SKY.night = lerp(a[7], b[7], f);
  const wet = W.squall || W.weather !== 'clear' ? 1 : 0; W.wetT = damp(W.wetT || 0, wet, .5, dt); W.sky.material.uniforms.cloud.value = lerp(.45, 1.25, W.wetT); if (W.wetT > .01) { const g = (SKY.h.r + SKY.h.g + SKY.h.b) / 3; cA.setRGB(g * .8, g * .85, g * .93); SKY.h.lerp(cA, W.wetT * .7); SKY.z.lerp(cA, W.wetT * .65); SKY.pow *= 1 - W.wetT * .6; SKY.fog *= 1 + W.wetT * 1.2; }
  U.night.value = clamp(SKY.night + W.wetT * .25); U.wet.value = W.wetT; U.sky.value.copy(SKY.h).lerp(SKY.z, .35);
  const moon = t > .82 || t < .235, ang = moon ? ((t + .18) % 1) / .415 * Math.PI : (t - .235) / .585 * Math.PI, el = Math.max(Math.sin(ang), .055), az = Math.cos(ang); U.sun.value.set(az * .95, el * (moon ? .8 : .95), .42).normalize(); U.sunCol.value.copy(SKY.s);
  const ug = W.ug; W.sunL.color.copy(SKY.s); W.sunL.intensity = SKY.pow * (1 - ug); W.sunL.visible = ug < .98; W.hemi.intensity = lerp(SKY.amb * 1.75, 1.9, ug); W.hemi.color.copy(SKY.z).lerp(cA.set('#ffffff'), .5).lerp(cB.set('#ffe7c4'), ug); W.hemi.groundColor.copy(SKY.h).multiplyScalar(.45).lerp(cA.set('#6e6254'), .5);
  W.scene.fog.density = lerp(SKY.fog, .0045, ug); W.scene.fog.color.copy(SKY.h).lerp(cA.set('#14110f'), ug); W.sky.visible = ug < .97 || W.forceSky;
}
function updateShadow(focus) { const s = W.sunL, tx = 92 / s.shadow.mapSize.x; s.target.position.copy(focus); s.target.position.x = Math.round(focus.x / tx) * tx; s.target.position.z = Math.round(focus.z / tx) * tx; s.position.copy(s.target.position).addScaledVector(U.sun.value, 130); }

/* ---------------- ground ---------------- */
/* one shader, three uses: 'near' is the land under the streets you are on, 'far' the same land out to the horizon, 'water' the rivers */
function groundMat(kind) {
  const m = new T3.MeshStandardMaterial({ roughness: .95, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 24 }), far = kind === 'far', wat = kind === 'water';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMask: { value: MK.tex }, uTime: U.time, uNight: U.night, uSky: U.sky, uSunC: U.sunCol, uSunD: U.sun, uNear: U.near });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec2 uNear;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;${far ? 'transformed.y-=34.*(1.-smoothstep(uNear.x,uNear.y,length(vW.xz-cameraPosition.xz)));' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW;uniform sampler2D uMask;uniform float uTime,uNight;uniform vec3 uSky,uSunC,uSunD;float wat=0.;vec3 wn=vec3(0,1,0);
      float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `float dist=length(vW-cameraPosition);${wat ? `if(texture2D(uMask,(vW.xz-vec2(${MK.x0.toFixed(5)},${MK.z0.toFixed(5)}))/${MK.size.toFixed(5)}).r<.1)discard;wat=1.;vec3 c=vec3(0.);` : `
      vec4 mk=texture2D(uMask,(vW.xz-vec2(${MK.x0.toFixed(5)},${MK.z0.toFixed(5)}))/${MK.size.toFixed(5)});${far ? 'wat=smoothstep(.35,.6,mk.r);' : ''}
      float a=.166;vec2 g=mat2(cos(a),-sin(a),sin(a),cos(a))*vW.xz;vec2 bl=g/vec2(42.,30.);vec2 bf=fract(bl);float id=h1(floor(bl));float street=${far ? 'smoothstep(520.,700.,dist)*max(smoothstep(.86,.88,bf.x),smoothstep(.84,.86,bf.y))' : '0.'};
      float id2=h1(floor(bl)+7.);vec3 city=mix(vec3(.15,.147,.14),vec3(.225,.2,.175),id);city=mix(city,vec3(.085,.088,.095),street);float cc=smoothstep(600.,540.,abs(g.x))*smoothstep(330.,290.,abs(g.y));vec2 fl=fract(g*.5);city=mix(city,vec3(.3,.29,.27)*(.92+.08*step(.04,fl.x)*step(.04,fl.y)),cc);float gr=${far ? 'n1(vW.xz*.12)' : 'n1(vW.xz*.9)*.35+n1(vW.xz*4.)*.4+n1(vW.xz*.11)*.25'};vec3 grass=mix(vec3(.075,.125,.04),vec3(.175,.2,.07),gr);grass=mix(grass,vec3(.2,.175,.085),smoothstep(.55,.95,n1(vW.xz*.013+3.))*.55);
      float sub=max(smoothstep(-2300.,-2600.,vW.x),smoothstep(1700.,2300.,vW.x-max(0.,-vW.z)*.9));vec3 c=mix(city*(.85+gr*.3),grass*(.75+.35*id),max(max(sub*.85,1.-smoothstep(.12,.5,mk.b)*(id2>.9&&cc<.5?.25:.94)),smoothstep(.3,.5,mk.g)));${far ? '' : 'c=mix(c,mix(vec3(.2,.175,.13),vec3(.12,.11,.085),gr),smoothstep(.2,.45,mk.r));'}`}
      ${kind === 'near' ? '' : `if(wat>.01){vec2 w1=vW.xz*.16+uTime*vec2(.35,.22),w2=vW.xz*.61-uTime*vec2(.4,.51);float fade=1./(1.+dist*.004);wn=normalize(vec3((n1(w1)-n1(w1+vec2(.6,0.)))*.34*fade+(n1(w2)-n1(w2+vec2(.6,0.)))*.3*fade,1.,(n1(w1)-n1(w1+vec2(0.,.6)))*.34*fade+(n1(w2)-n1(w2+vec2(0.,.6)))*.3*fade));}
      c=mix(c,vec3(.03,.075,.095),wat);`}diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.4,wat);')
      .replace('#include <emissivemap_fragment>', kind === 'near' ? '' : `if(wat>.01){vec3 V=normalize(cameraPosition-vW);float fr=.06+.94*pow(1.-max(dot(V,wn),0.),4.);vec3 R=reflect(-V,wn);float sp=pow(max(dot(R,uSunD),0.),160.);totalEmissiveRadiance+=wat*(uSky*fr*.85+uSunC*sp*(1.9-1.2*uNight));}
      ${far ? `else if(uNight>.05){float fl=step(.8,h1(floor(vW.xz/11.)));vec2 q=fract(vW.xz/11.)-.5;float d=exp(-dot(q,q)*60.);totalEmissiveRadiance+=vec3(1.,.62,.3)*d*fl*uNight*smoothstep(560.,900.,dist)*1.3*(1.-smoothstep(.3,.5,mk.g));}` : ''}`);
  };
  m.customProgramCacheKey = () => 'ground' + kind; return m;
}
const GMAT = {};
/* the land out to the horizon: every eighth ground sample, in blocks so that what is behind you is not drawn */
function buildGround() {
  GMAT.near = groundMat('near'); GMAT.far = groundMat('far'); GMAT.water = groundMat('water'); const g = W.ground = new T3.Group(), st = 8, n = (TN - 1) / st, xs = [-26000], zs = [-26000]; for (let i = 0; i <= n; i++) { xs.push(TX0 + i * st * TG); zs.push(TZ0 + i * st * TG); } xs.push(26000); zs.push(26000);
  const H = (i, j) => { const a = clamp(i - 1, 0, n) * st, b = clamp(j - 1, 0, n) * st, x = TX0 + a * TG, z = TZ0 + b * TG; if (isWater(x, z)) return waterY(x, z) - .25; let s = 0, c = 0; for (const u of [-3, 0, 3]) for (const v of [-3, 0, 3]) { const p = a + u, q = b + v; if (p < 0 || q < 0 || p >= TN || q >= TN) continue; s += TER.h[q * TN + p]; c++; } return s / c - .5; };
  const N = xs.length, Y = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) Y[j * N + i] = H(i, j); const B = 23;
  W.west = new T3.Group(); g.add(W.west); for (let bj = 0; bj < N - 1; bj += B) for (let bi = 0; bi < N - 1; bi = bi ? bi + B : 1) { const w = bi ? Math.min(B, N - 1 - bi) : 1, h = Math.min(B, N - 1 - bj), P = [], Q = [], I = []; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const a = bi + i, b = bj + j; P.push(xs[a], Y[b * N + a], zs[b]); const l = Y[b * N + Math.max(0, a - 1)], r = Y[b * N + Math.min(N - 1, a + 1)], u = Y[Math.max(0, b - 1) * N + a], d = Y[Math.min(N - 1, b + 1) * N + a], nx = (l - r) / 128, nz = (u - d) / 128, q = Math.hypot(nx, 1, nz); Q.push(nx / q, 1 / q, nz / q); if (i < w && j < h) { const k = j * (w + 1) + i; I.push(k, k + w + 1, k + 1, k + 1, k + w + 1, k + w + 2); } } const q = new T3.BufferGeometry(); q.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T3.Float32BufferAttribute(Q, 3)); q.setIndex(I); const m = new T3.Mesh(q, GMAT.far); m.renderOrder = 9; (bi ? g : W.west).add(m); }
  W.group.add(g);
}
/* the ground of one street tile, with real holes where a railway or highway runs in a cut, and the river if there is one */
const SINK = .1; // the soil sits a little below paving level
function groundTile(T, G) {
  const step = CityScale.metric ? 8 : TG;
  const n = TILE / step, i0 = Math.round((T.i * TILE - TX0) / TG), j0 = Math.round((T.j * TILE - TZ0) / TG), P = [], Q = [], I = [], h = (i, j) => TER.h[clamp(j, 0, TN - 1) * TN + clamp(i, 0, TN - 1)]; let wet = false;
  const vert = (i, j) => {
    if (CityScale.metric) {
      const x=T.i*TILE+i*step, z=T.j*TILE+j*step;
      const nx=(terr(x-step,z)-terr(x+step,z))/(2*step), nz=(terr(x,z-step)-terr(x,z+step))/(2*step);
      const norm=Math.hypot(nx,1,nz);
      P.push(x,terr(x,z)-SINK,z); Q.push(nx/norm,1/norm,nz/norm);
      if(isWater(x,z)) wet=true;
      return;
    }
    const x = TX0 + (i0 + i) * TG, z = TZ0 + (j0 + j) * TG, nx = (h(i0 + i - 1, j0 + j) - h(i0 + i + 1, j0 + j)) / (2 * TG), nz = (h(i0 + i, j0 + j - 1) - h(i0 + i, j0 + j + 1)) / (2 * TG), q = Math.hypot(nx, 1, nz); P.push(x, h(i0 + i, j0 + j) - SINK, z); Q.push(nx / q, 1 / q, nz / q); if (!wet && isWater(x, z)) wet = true; };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) vert(i, j); const x0 = T.i * TILE, z0 = T.j * TILE, C = CH2.size ? cutsNear(x0, z0, x0 + TILE, z0 + TILE).filter(o => !o.soft) : [], add = (a, b, c) => { if (!C.length) { I.push(a, b, c); return; } const V = k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], A = [V(a), V(b), V(c)], X0 = Math.min(A[0][0], A[1][0], A[2][0]), Z0 = Math.min(A[0][2], A[1][2], A[2][2]), N = C.filter(o => { const q = cutQuad(o); return !(q.every(p => p[0] <= X0) || q.every(p => p[0] >= X0 + TG) || q.every(p => p[1] <= Z0) || q.every(p => p[1] >= Z0 + TG)); }); if (!N.length) { I.push(a, b, c); return; } let L = [A]; for (const o of N) L = punch(L, cutQuad(o)); if (L.length === 1 && L[0] === A) { I.push(a, b, c); return; } for (const p of L) { const k = P.length / 3; for (const v of p) { P.push(v[0], v[1], v[2]); Q.push(Q[a * 3], Q[a * 3 + 1], Q[a * 3 + 2]); } for (let i = 1; i < p.length - 1; i++) I.push(k, k + i, k + i + 1); } };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; add(k, k + n + 1, k + 1); add(k + 1, k + n + 1, k + n + 2); }
  // a skirt hides the seam with the horizon mesh
  /* it stops above the roof of any tunnel it crosses: at full depth it stood in the tunnel as a wall of earth across the track */ const deep = q => { let v = 9; if (Sub.G) Sub.near(q[0], q[2], null, (o, d) => { if (d < o[4] + 3) v = Math.min(v, q[1] - o[0].Y[o[1]] - 5); }); return Math.max(.2, v); };
  const sk0 = (A, B) => { const k = P.length / 3; for (const q of [A, B]) { P.push(q[0], q[1], q[2], q[0], q[1] - deep(q), q[2]); Q.push(0, 1, 0, 0, 1, 0); } I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k, k + 2, k + 1, k + 2, k + 3, k + 1); }, sk = (a, b) => { const A = P.slice(a * 3, a * 3 + 3), B = P.slice(b * 3, b * 3 + 3), at = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)], open = t => { const p = at(t); return overCut(p[0], p[2], .6); }; if (!CH2.size || ![0, .25, .5, .75, 1].some(t => open(t) || deep(at(t)) < 9)) { sk0(A, B); return; } for (let i = 0; i < 8; i++) if (!open((i + .5) / 8)) sk0(at(i / 8), at((i + 1) / 8)); }; for (let i = 0; i < n; i++) { sk(i, i + 1); sk(n * (n + 1) + i, n * (n + 1) + i + 1); sk(i * (n + 1), (i + 1) * (n + 1)); sk(i * (n + 1) + n, (i + 1) * (n + 1) + n); }
  const q = new T3.BufferGeometry(); q.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T3.Float32BufferAttribute(Q, 3)); q.setIndex(I); const m = new T3.Mesh(q, GMAT.near); m.receiveShadow = true; m.renderOrder = 1; G.add(m);
  if (wet || waterNear(x0 + 64, z0 + 64, 60)) { const R = [], M = [], J = []; /* a reservoir stands higher than the streets around it: there the sheet of water follows its own shore instead of running on over the land */
    let N = 4; for (let j = 0; j <= 16 && N < 5; j++) for (let i = 0; i <= 16; i++) { const x = x0 + i * 8, z = z0 + j * 8; if (!isWater(x, z) && terr(x, z) < waterY(x, z) + .15) { N = 16; break; } }
    const W1 = N + 1, wst = 128 / N; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + i * wst, z = z0 + j * wst, wy = waterY(x, z), t = N > 4 && !isWater(x, z) ? terr(x, z) : 1e9; R.push(x, t < wy + .15 ? t - .9 : wy, z); M.push(0, 1, 0); if (i < N && j < N) { const k = j * W1 + i; J.push(k, k + W1, k + 1, k + 1, k + W1, k + W1 + 1); } } /* a road in a cut beside the river stays dry */ const DR = new Map(); for (let a = Math.floor(x0 / 32); a <= Math.floor((x0 + TILE) / 32); a++) for (let b = Math.floor(z0 / 32); b <= Math.floor((z0 + TILE) / 32); b++) for (const S of DECK.get(a * 8192 + b) || []) if (!DR.has(S) && !S[0].bfb && S[0].hs(S[1]) < waterY(S[3], S[4]) + 1.1) { const o = { ax: S[3], az: S[4], bx: S[5], bz: S[6], w: S[0].w + 1.4, r: S[0] }; o.ex = o.bx - o.ax; o.ez = o.bz - o.az; o.l = Math.hypot(o.ex, o.ez) || 1; DR.set(S, o); } const C2 = [...C.filter(o => o.r || !o.soft), ...DR.values()]; if (C2.length) { J.length = 0; const V = k => [R[k * 3], R[k * 3 + 1], R[k * 3 + 2]]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * W1 + i, A = [V(k), V(k + W1), V(k + W1 + 1), V(k + 1)]; let L = [A]; for (const o of C2) L = punch(L, cutQuad(o)); for (const p of L) { const b = R.length / 3; for (const v of p) { R.push(v[0], v[1], v[2]); M.push(0, 1, 0); } for (let q = 1; q < p.length - 1; q++) J.push(b, b + q, b + q + 1); } } } const w = new T3.BufferGeometry(); w.setAttribute('position', new T3.Float32BufferAttribute(R, 3)); w.setAttribute('normal', new T3.Float32BufferAttribute(M, 3)); w.setIndex(J); const e = new T3.Mesh(w, GMAT.water); e.renderOrder = 1.5; G.add(e); }
}

/* ---------------- real skyline (OSM footprints + heights) ---------------- */
const TOWERS = [[39.9547, -75.1686, 297, 'glass', 'flat'], [39.9526, -75.1681, 288, 'blue', 'spire'], [39.9517, -75.1688, 258, 'blue', 'chisel'], [39.9537, -75.17, 241, 'stone', 'pyr'], [39.9552, -75.17, 225, 'red', 'step'], [39.9537, -75.1716, 190, 'dark', 'flat']];
/* Streets keep the map's 0.3 scale, but height is person scale: a person is 1.77 units, a floor about 3 to 3.7, a tower its real height in meters. The baked outlines (PHL.fit) hold heights at 0.3, so they are multiplied by this. */
const TALL = 1 / .3;
function buildSkyline() {
  const P = [], N = [], F = [], S = [], K = [], c3 = new T3.Color(); const tint = { glass: '#7f95a6', blue: '#5b7d9c', stone: '#b7a68c', red: '#8e6a5c', dark: '#5d6670' };
  const tri0 = (a, b, c, n, f, st, col) => { for (const [p, q] of [[a, f[0]], [b, f[1]], [c, f[2]]]) { P.push(...p); N.push(...n); F.push(...q); S.push(...st); K.push(col.r, col.g, col.b); } };
  const ext = (g, m, h, style, seed, col, lit) => { const y0 = ext.y || 0, tri = (a, b, c, n, f, st, col) => tri0([a[0], a[1] + y0, a[2]], [b[0], b[1] + y0, b[2]], [c[0], c[1] + y0, c[2]], n, f, st, col); if (!m) { m = -6; /* foundations stop above a tunnel or station */ const k = g.length / 2; for (let i = 0; i < k; i++) { const ax = g[i * 2], az = g[i * 2 + 1], bx = g[(i + 1) % k * 2] - ax, bz = g[(i + 1) % k * 2 + 1] - az, c = Math.max(1, Math.ceil(Math.hypot(bx, bz) / 4)); for (let e = 0; e < c; e++) { const y = Sub.roof(ax + bx * e / c, az + bz * e / c); if (y !== null) m = Math.max(m, Math.min(-.4, y - y0 - .1)); } } }
    let A = 0; const n = g.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += g[i * 2] * g[j * 2 + 1] - g[j * 2] * g[i * 2 + 1]; } const pts = []; for (let i = 0; i < n; i++) pts.push([g[i * 2], g[i * 2 + 1]]); if (A < 0) pts.reverse(); const st = [style, seed, 1, lit]; col = c3.set(col).clone(); let u = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .05) continue; const nn = [dz / L, 0, -dx / L], u2 = u + L; tri([a[0], m, a[1]], [a[0], h, a[1]], [b[0], h, b[1]], nn, [[u, m, 0, h], [u, h, 0, h], [u2, h, 0, h]], st, col); tri([a[0], m, a[1]], [b[0], h, b[1]], [b[0], m, b[1]], nn, [[u, m, 0, h], [u2, h, 0, h], [u2, m, 0, h]], st, col); u = u2; }
    const T = T3.ShapeUtils.triangulateShape(pts.map(p => new T3.Vector2(p[0], p[1])), []); for (const t of T) { const q = t.map(i => pts[i]); tri([q[0][0], h, q[0][1]], [q[2][0], h, q[2][1]], [q[1][0], h, q[1][1]], [0, 1, 0], q.map(p => [p[0], p[1], 1, h]), st, col); }
  };
  // Source footprints already include the landmark towers. Place the Liberty
  // crowns on their fitted roofs so street collision and graphics agree.
  const g = new GB();
  function roof(b) {
    if (!CityScale.metric) return b.h;
    const [x,z,w,d,ry] = b.o;
    if (b.n === 'Comcast Technology Center') b.h = 1121 * .3048;
    const one = Math.hypot(x+386,z+20)<8 && Math.abs(b.h-228)<1;
    const two = Math.hypot(x+328,z-78)<8 && Math.abs(b.h-258)<1;
    if (!one && !two) return b.h;
    const base = one ? 228 : 218, tip = one ? 288 : 258;
    b.h = tip;
    g.base = new T3.Matrix4().makeTranslation(0, ext.y, 0);
    g.pyr(x, base, z, Math.min(w,d), tip-base-12, '#7aa0c0', {ry, glow:-.4});
    g.cyl(x, tip-14, z, .28, 14, '#dfe8f0', {glow:-1.5});
    return base;
  }
  PHL.fit.forEach((b, i) => { ext.y = terr(b.o[0], b.o[1]); const r = hash2(i, 5), tall = b.h > 100, st = tall ? (r < .55 ? 3 : 4) : r < .25 ? 3 : r < .85 ? 4 : 0; ext(b.g, b.m || 0, roof(b), st, r * 50, st === 3 ? pick2(r, ['#8aa0b0', '#6d8799', '#93a6ae', '#7a8b94']) : pick2(r, ['#c2b49b', '#a89a86', '#b98d75', '#d0c8b8', '#8f7a6c']), .55); });
  if (!CityScale.metric) for (const [la, lo, h, ty, cr] of TOWERS) {
    const [x, z] = geoXZ(la, lo), H = h, r = 6.4, sq = (r, a = .166) => { const q = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.push(x + (i * Math.cos(a) - j * Math.sin(a)) * r, z + (i * Math.sin(a) + j * Math.cos(a)) * r); } return q; }, st = ty === 'stone' || ty === 'red' ? 4 : 3, o = { ry: -.166 }; ext.y = terr(x, z); g.base = new T3.Matrix4().makeTranslation(0, ext.y, 0);
    if (cr === 'flat') { ext(sq(r), 0, H * .93, st, h, tint[ty], .7); ext(sq(r * .72), H * .93, H, st, h, tint[ty], 1); }
    if (cr === 'spire') { ext(sq(r), 0, H * .74, st, h, tint[ty], .6); for (let i = 0; i < 4; i++) g.pyr(x, H * (.74 + i * .045), z, r * (1 - i * .2), H * .1, '#7aa0c0', { ...o, glow: -.5 }); g.cyl(x, H * .93, z, .25, H * .13, '#dfe8f0', { glow: -2 }); }
    if (cr === 'chisel') { ext(sq(r), 0, H * .84, st, h, tint[ty], .6); g.pyr(x, H * .84, z, r, H * .12, '#7aa0c0', { ...o, glow: -.4 }); g.cyl(x, H * .95, z, .2, H * .06, '#dfe8f0', { glow: -2 }); }
    if (cr === 'pyr') { ext(sq(r), 0, H * .84, st, h, tint[ty], .5); g.pyr(x, H * .84, z, r * .92, H * .16, '#d8c9a4', { ...o, glow: -.9 }); }
    if (cr === 'step') { ext(sq(r), 0, H * .7, st, h, tint[ty], .5); ext(sq(r * .78), H * .7, H * .84, st, h, tint[ty], .5); ext(sq(r * .52), H * .84, H * .94, st, h, tint[ty], .9); g.pyr(x, H * .94, z, r * .5, H * .08, '#c9a58e', { ...o, glow: -.8 }); }
  }
  // Comcast Technology Center light blade + PSFS sign
  if (!CityScale.metric) { const [x, z] = geoXZ(39.955, -75.1706); g.base = new T3.Matrix4().makeTranslation(0, terr(x, z), 0); g.bx(x, 293, z, 3, 50, 3, '#e8f2ff', { glow: -1.6, ry: -.166 }); g.bx(x, 342, z, .4, 12, .4, '#dfe8f0', { glow: -1.5 }); }
  { const [x, z] = geoXZ(39.9515, -75.1603); const p = panel(signTex('PSFS', { bg: '#1a1a1c', ink: '#ff3b30', center: true, w: 256, h: 96 }), 12, 4.6, 1.5, { double: true, shared: true }); p.position.set(x, 48.5 + terr(x, z), z); p.rotation.y = 1.4; W.far.add(p); const q = p.clone(); q.rotation.y = -.166; W.far.add(q); }
  // City Hall with William Penn
  const q = new T3.BufferGeometry(); q.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); q.setAttribute('aFac', new T3.Float32BufferAttribute(F, 4)); q.setAttribute('aStyle', new T3.Float32BufferAttribute(S, 4)); q.setAttribute('aCol', new T3.Float32BufferAttribute(K, 3)); M2.sky.side = T3.DoubleSide; W.skyline = new T3.Mesh(q, M2.sky); W.far.add(W.skyline, g.mesh(MAT.vc, false));
}
const pick2 = (r, a) => a[Math.floor(r * 997) % a.length];

/* ---------------- hand-made landmarks on the real map ---------------- */
/* keep houses off the landmark sites and make the landmarks solid. [lat, lon, halfW, halfD, ry, solid?] */
const LSITE = [[39.9524, -75.1636, 20 * CityScale.factor, 20 * CityScale.factor, -.166, 0], [39.9685, -75.1727, 28.7, 28.6, -.166, 1], [39.9717, -75.1955, 6, 6, 0, 0], [39.9699, -75.1878, 60, 12, .95, 0]];
const CHURCH = [[39.9839, -75.1285, 34], [39.9905, -75.1262, 38], [39.9978, -75.112, 34], [40.0052, -75.1075, 30], [40.0147, -75.0865, 36], [39.9609, -75.2195, 32], [39.9633, -75.2338, 30]];
function landKeep() { for (const [la, lo, w, d, ry, sol] of LSITE) { const [x, z] = geoXZ(la, lo); KEEP.push({ x, z, w: w + 2.5, d: d + 2.5, c: Math.cos(ry), s: Math.sin(ry) }); if (sol) addCol(x, z, w - 1.5, d - 1.5, ry, 'land'); } for (const [la, lo] of CHURCH) { const [x, z] = geoXZ(la, lo); KEEP.push({ x, z, w: 13, d: 18, c: 1, s: 0 }); } }
function buildLandmarks() {
  const g = new GB(), at = (la, lo, ry = 0) => { const [x, z] = geoXZ(la, lo); g.base = new T3.Matrix4().makeRotationY(ry).setPosition(x, isWater(x, z) ? waterY(x, z) : terr(x, z), z); return [x, z]; };
  // Boathouse Row along the Schuylkill (lights at night)
  { const [ax, az] = geoXZ(39.9691, -75.1862), [bx, bz] = geoXZ(39.9707, -75.1893); g.base = null; for (let i = 0; i < 10; i++) { const t = i / 9, x = lerp(ax, bx, t), z = lerp(az, bz, t); g.base = new T3.Matrix4().makeTranslation(0, terr(x, z), 0); g.bx(x, -3, z, 9, 3, 8.2, '#8a857a', { ry: Math.atan2(bx - ax, bz - az) }); const ry = Math.atan2(bx - ax, bz - az), c = pick2(hash2(i, 9), ['#b9886a', '#8f5a48', '#cdbb9b', '#7d6a5e']); g.bx(x, 0, z, 9, 6, 8.2, c, { ry }); g.gable(x, 6, z, 10, 4.6, 9, '#4a4038', { ry }); if (i % 3 === 1) { g.cyl(x + 2, 6, z + 2, 1.6, 4, c); g.cone(x + 2, 10, z + 2, 2, 3.4, '#4a4038'); } for (const h of [3, 6, 8.4]) g.box(x, h, z, 9.5 - (h > 6 ? 5 : 0), .28, 8.8, '#fff4cf', { ry, glow: -4 }); for (const s of [-1, 1]) for (const k of [-1, 1]) g.box(x + Math.cos(ry) * s * 4.6 + Math.sin(ry) * k * 4.2, 3, z - Math.sin(ry) * s * 4.6 + Math.cos(ry) * k * 4.2, .28, 6, .28, '#fff4cf', { glow: -4 }); } }
  // Philadelphia Zoo balloon, Franklin Field, Eastern State
  at(39.9717, -75.1955); g.cyl(0, 0, 0, 3, 1, '#8a8f94'); g.sph(0, 38, 0, 9, '#e9682c'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.rod(V3(Math.cos(a) * 6, 31.4, Math.sin(a) * 6), V3(Math.cos(a) * 1.6, 23, Math.sin(a) * 1.6), .07, '#444'); g.add('sph', Math.cos(a) * .5, 38, Math.sin(a) * .5, 8.7, 9.05, 8.7, i % 2 ? '#f7b733' : '#e9682c'); } g.cyl(0, 21.5, 0, 1.9, 1.5, '#6b4a2f'); g.rod(V3(0, 21, 0), V3(0, 1, 0), .06, '#666');
  at(39.9685, -75.1727, -.166); g.base.scale(V3(.87, .95, .87)); g.bx(0, 0, 0, 62, 9, 62, '#8b8578'); g.bx(0, 9.02, 0, 58, .1, 58, '#4a5a34'); for (let i = 0; i < 7; i++) g.bx(Math.sin(i / 7 * TAU) * 14, 9, Math.cos(i / 7 * TAU) * 14, 5, 4, 26, '#9a9384', { ry: i / 7 * TAU }); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.cyl(i * 31, 0, j * 31, 3.4, 15, '#8b8578'); for (let k = 0; k < 6; k++) g.bx(i * 31 + Math.cos(k * 1.05) * 3, 15, j * 31 + Math.sin(k * 1.05) * 3, 1, 1.4, 1, '#8b8578'); } g.bx(0, 0, 32, 14, 16, 5, '#8b8578');
  // Camden waterfront: aquarium + Battleship New Jersey
  at(39.939, -75.1332, .05); g.bx(0, 0, 0, 10, 5, 78, '#6f7a84'); g.pyr(0, 0, -44, 5, 5, '#6f7a84'); g.bx(0, 5, 4, 7, 6, 26, '#7e8993'); g.bx(0, 11, 2, 4, 9, 6, '#7e8993'); g.cyl(0, 14, 12, 1.6, 7, '#5f6a74'); g.rod(V3(0, 20, 2), V3(0, 30, 2), .3, '#5f6a74'); for (const z of [-26, -16, 26]) { g.bx(0, 5, z, 7, 2.6, 7, '#7e8993'); for (const x of [-1.6, 0, 1.6]) g.rod(V3(x, 6.6, z + (z > 0 ? 3 : -3)), V3(x, 8, z + (z > 0 ? 13 : -13)), .32, '#6a747d'); }
  // Kensington church spires, water towers and gas tanks for the El to pass
  for (const [la, lo, h] of CHURCH) { let [x, z] = geoXZ(la, lo); const t = nearTrack(x, z, 60), rq = roadAt(x, z, 14); if (t && t.d < 26) continue; if (rq && rq.d < rq.r.w + 8) { const p = rq.r.pos(rq.s, rq.sd * (rq.r.w + 15)); x = p.x; z = p.z; } g.base = new T3.Matrix4().makeRotationY(hash2(h, x) * 3).setPosition(x, terr(x, z), z); g.bx(0, -3, 0, 11, 14, 24, '#8d7763'); g.gable(0, 11, 0, 12, 7, 25, '#4f5a60'); g.bx(0, 0, -13, 6, h * .6, 6, '#8d7763'); g.pyr(0, h * .6, -13, 3, h * .42, '#5b7d74'); g.box(0, h * 1.04, -13, .16, 2, .16, '#e8d28a'); g.box(0, h * 1.05, -13, 1, .16, .16, '#e8d28a'); g.box(0, 9, 12.1, 4, 4, .2, '#6a9ed8', { glow: -1.3 }); }
  g.base = null; for (const r of ROADS) if (r.big) bigBridge(g, r); { const w = whitman(); if (w) bigBridge(g, w); } W.far.add(g.mesh(MAT.vc, false)); if (0) {
  const br = (a, b, h, col, arch) => { const [ax, az] = geoXZ(...a), [bx, bz] = geoXZ(...b), A = V3(ax, 14, az), B = V3(bx, 14, bz); g.base = null; g.rod(A, B, 1.6, col, { t: 'box' }); const L = A.distanceTo(B), D = V3().subVectors(B, A).normalize(), p = V3(); for (const f of [.33, .67]) { p.copy(A).addScaledVector(D, L * f); if (!arch) for (const s of [-5, 5]) g.bx(p.x - D.z * s, 0, p.z + D.x * s, 2, h, 2, col); else g.bx(p.x, 0, p.z, 4, 14, 8, '#8d8a82'); } const Y = f => arch ? 14 + 17 * Math.sin(clamp((f - .15) / .7) * Math.PI) : f < .33 ? lerp(14, h, (f / .33) ** 2) : f > .67 ? lerp(14, h, ((1 - f) / .33) ** 2) : 15 + (h - 15) * ((f - .5) / .17) ** 2; let q = null; for (let i = 0; i <= 40; i++) { const f = i / 40, c = V3().copy(A).addScaledVector(D, L * f); c.y = Y(f); if (q) g.rod(q, c, .45, col); if (i % 2) g.rod(c, V3(c.x, 14, c.z), .12, col); q = c; } };
  }
}
/* the other Delaware crossings, built along their real roadway: 1 suspension (Walt Whitman), 2 truss arch (Betsy Ross), 3 tied arch (Tacony–Palmyra) */
/* the Walt Whitman carries I-76, whose two halves meet in the middle of the river: walk both to make one line for the towers and cables */
function whitman() {
  const [x, z] = geoXZ(39.9052, -75.1291), r = ROADS.find(r => r.c === 0 && !r.gone && /Schuylkill Exp/.test(r.n) && r.len > 5000); if (!r) return null; const m = nearS(r, { x, z }), A = [[r]], o = []; for (let s = Math.max(0, m - 420); s <= m + 420; s += 10) { const q = r.pos(s); o.push([q.x, q.z]); } const v = new Road('Walt Whitman Bridge', 0, o), p = V3(); v.big = 1; v.deck = 1; v.i = -1;
  const at = s => { v.pos(clamp(s, 0, v.len), 0, p); let b = null, bd = 9; for (const [r] of A) { const q = nearS(r, p), c = r.pos(q), d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; b = [r, q]; } } return b; };
  v.hs = s => { const q = at(s); return q ? q[0].hs(q[1]) : 13; }; v.span = T => { for (const [r] of A) { const q = T.map(s => { const c = v.pos(s); return nearS(r, c); }).sort((a, b) => a - b); r.mid = q; } }; return v;
}
function bigBridge(g, r) {
  const col = { 1: '#5f8f74', 2: '#4f7fa8', 3: '#6f9a72' }[r.big], P = (s, o, y) => { const p = r.pos(clamp(s, 0, r.len), o); return V3(p.x, y, p.z); }, Y = s => r.hs(clamp(s, 0, r.len)), hw = r.w + SW, bed = p => isWater(p.x, p.z) ? waterY(p.x, p.z) - 2 : terr(p.x, p.z) - .8; let a = null, b = 0; for (let s = 0; s <= r.len; s += 4) { const p = r.pos(s); if (isWater(p.x, p.z)) { if (a === null) a = s; b = s; } } if (a === null) { a = r.len * .3; b = r.len * .7; }
  for (let s = 0; s < r.len - .1 && !r.deck; s += 8) { const e = Math.min(s + 8, r.len); for (const sd of [-1, 1]) for (const [y0, y1, c] of [[.95, -1.5, col]]) { const A = P(s, sd * hw, Y(s)), B = P(e, sd * hw, Y(e)); g.quad([A.x, A.y + y0, A.z], [B.x, B.y + y0, B.z], [B.x, B.y + y1, B.z], [A.x, A.y + y1, A.z], c); const C2 = P(s, sd * (hw - .25), Y(s)), D = P(e, sd * (hw - .25), Y(e)); g.quad([C2.x, C2.y + y0, C2.z], [D.x, D.y + y0, D.z], [D.x, D.y + y1, D.z], [C2.x, C2.y + y1, C2.z], '#b7b0a2'); } const A = P(s, -hw, Y(s) - 1.4), B = P(e, -hw, Y(e) - 1.4), C2 = P(e, hw, Y(e) - 1.4), D = P(s, hw, Y(s) - 1.4); g.quad(A.toArray(), B.toArray(), C2.toArray(), D.toArray(), '#55605c'); }
  const span = b - a, m = (a + b) / 2, half = r.big === 1 ? span * .32 : Math.min(span * .3, 90), T = [m - half, m + half], top = Y(m) + (r.big === 1 ? 34 : 22), pier = s => { const an = r.ang(clamp(s, 0, r.len)), p = r.pos(s), h = Y(s) - 1.4, q = roadAt(p.x, p.z, 14, r.i), t = nearTrack(p.x, p.z, 8); if (q && q.d < q.r.w + 2 && q.r.hs(q.s) < h - 2 || t && t.d < 5 && t.y < 3) return; for (const u of [-.55, .55]) { const v = r.pos(s, u * hw), y0 = bed(v); if (h - y0 > 1.5) g.bx(v.x, y0, v.z, 1.8, h - y0, 1.8, '#a59c8c', { ry: an }); } if (h - bed(p) > 3) g.box(p.x, h - .5, p.z, hw * 1.8, 1, 1.8, '#a59c8c', { ry: an }); };
  if (r.deck) r.span(T); else for (let s = 14; s < r.len - 8; s += 26) if (s < T[0] - 8 || s > T[1] + 8) pier(s);
  for (const s of T) { const an = r.ang(s), y0 = bed(r.pos(s)); for (const sd of [-1, 1]) { const p = P(s, sd * (hw + 1), 0); g.bx(p.x, y0, p.z, 4.4, Math.max(4, Y(s) - 3) - y0, 6, '#a59c8c', { ry: an }); if (r.big === 1) g.bx(p.x, Y(s) - 3, p.z, 1.9, top - Y(s) + 3, 3, col, { ry: an }); } if (r.big === 1) for (const y of [Y(s) + 9, Y(s) + 20, top - 1]) { const p = r.pos(s); g.box(p.x, y, p.z, hw * 2 + 2, 1.5, 1.8, col, { ry: an }); } }
  const s0 = Math.max(0, T[0] - half * 1.05), s1 = Math.min(r.len, T[1] + half * 1.05), cy = s => r.big === 1 ? (s < T[0] ? lerp(Y(s0) + 1, top, clamp((s - s0) / (T[0] - s0)) ** 1.5) : s > T[1] ? lerp(Y(s1) + 1, top, clamp((s1 - s) / (s1 - T[1])) ** 1.5) : Y(s) + 2.6 + (top - Y(s) - 2.6) * ((s - m) / half) ** 2) : Y(s) + 1 + (top - Y(m)) * (1 - ((s - m) / half) ** 2);
  for (const o of [-hw - .6, hw + .6]) { let q = null; const x0 = r.big === 1 ? s0 : T[0], x1 = r.big === 1 ? s1 : T[1], st = r.big === 1 ? 6 : (x1 - x0) / 16; for (let s = x0; s <= x1 + .01; s += st) { const p = P(s, o, cy(s)); if (q) { g.rod(q, p, r.big === 1 ? .38 : .7, col, r.big === 1 ? {} : { t: 'box' }); if (r.big === 2) g.rod(q, P(s, o, Y(s)), .28, col); } if (cy(s) - Y(s) > 1.5) g.rod(p, P(s, o, Y(s) - 1), r.big === 1 ? .08 : .16, col); q = p; } }
  if (r.big > 1) for (let i = 3; i <= 13; i += 2) { const s = lerp(T[0], T[1], i / 16); if (cy(s) - Y(s) > 6) g.rod(P(s, -hw - .6, cy(s)), P(s, hw + .6, cy(s)), .3, col); }
}
/* Benjamin Franklin Bridge: PATCO rides on its south flank */
function buildBridge() {
  const l = LN.P, g = new GB(), blue = '#5f8fc2', s0 = 780, s1 = 1400; let a = null, b = null; for (let s = s0; s < s1; s += 4) { const p = l.pos(s, -14); if (isWater(p.x, p.z)) { if (a === null) a = s; b = s; } } a = a || 960; b = b || 1200; const mid = (a + b) / 2, half = Math.max(110, (b - a) / 2 + 6), T = [mid - half, mid + half], top = 62; W.bridge = { mid, T, s0, s1 };
  const P = (s, o, y) => { const p = l.pos(s, o); return [p.x, y, p.z]; }, rib = (st, en, step, f, col, gl) => { for (let s = st; s < en; s += step) { const A = f(s), B = f(Math.min(en, s + step)), s2 = Math.min(en, s + step); g.quad(P(s, A[0], A[1]), P(s2, B[0], B[1]), P(s2, B[2], B[3]), P(s, A[2], A[3]), col, gl); } };
  const e0 = 769, e1 = 1421, BR = ROADS.find(r => r.bfb), Y = s => BR.hs(clamp((s - 770) / 650) * BR.len) + .08, gy = p => isWater(p.x, p.z) ? waterY(p.x, p.z) - 2 : terr(p.x, p.z) - 1; rib(e0, e1, 6.5, s => [-6, Y(s), -30, Y(s)], '#43474d'); rib(e0, e1, 6.5, s => [-6, Y(s) + .05, -6, Y(s) - 3], blue); rib(e0, e1, 6.5, s => [-30, Y(s) + 1, -30, Y(s) - 3], blue); rib(e0, e1, 6.5, s => [4.6, Y(s) + .9, 4.6, Y(s) - 3], blue); rib(e0, e1, 6.5, s => [4.6, Y(s) - 3, -30, Y(s) - 3], '#4c6f96');
  for (let i = 0; i < 6; i++) rib(e0, e1, 6.5, s => [-9 - i * 3.6, Y(s) + .04, -9.2 - i * 3.6, Y(s) + .04], '#d9d6c8');
  const cy = s => { if (s < T[0]) { const t = clamp((T[0] - s) / (T[0] - s0)); return lerp(top, Y(s0) + 1, 1 - (1 - t) ** 1.6 * 1); } if (s > T[1]) { const t = clamp((s - T[1]) / (s1 - T[1])); return lerp(top, Y(s1) + 1, 1 - (1 - t) ** 1.6); } return Y(s) + 4 + (top - Y(s) - 4) * ((s - mid) / half) ** 2; };
  for (const o of [5, -30.6]) { let q = null; for (let s = s0; s <= s1; s += 5) { const p = V3(...P(s, o, cy(s))); if (q) { g.rod(q, p, .42, blue); g.rod(q.clone().setY(q.y + .5), p.clone().setY(p.y + .5), .1, '#58a8ff', { glow: -5 }); } if (s % 10 === 0) g.rod(p, V3(...P(s, o, Y(s))), .09, '#83a9d0'); q = p; } }
  for (const s of T) { for (const o of [5.6, -31.2]) { const p = l.pos(s, o), t = l.tan(s), ry = Math.atan2(t.x, t.z), y0 = gy(p); g.bx(p.x, y0, p.z, 5, Math.min(12, Y(s) - 2.5) - y0, 9, '#a59c8c', { ry }); g.bx(p.x, 8, p.z, 2.3, top - 10, 4, blue, { ry }); g.bx(p.x, top + 2, p.z, 3, 1.4, 4.8, blue, { ry }); g.box(p.x, top + 4, p.z, .5, 1, .5, '#ff4030', { ry, glow: -6 }); } const A = V3(...P(s, 5.6, 0)), B = V3(...P(s, -31.2, 0)); for (const [y, r] of [[34, .9], [47, .9], [60, 1.3]]) g.rod(A.clone().setY(y), B.clone().setY(y), r, blue); for (const [y0, y1] of [[34, 47], [47, 60]]) { g.rod(A.clone().setY(y0), B.clone().setY(y1), .4, blue); g.rod(A.clone().setY(y1), B.clone().setY(y0), .4, blue); } }
  for (let s = s0; s < s1; s += 26) if (s < T[0] - 20 || s > T[1] + 20) for (const o of [3.6, -28]) { const p = l.pos(s, o); const y0 = gy(p), q = roadAt(p.x, p.z, 12, BR.i); if (Y(s) - y0 > 5 && !(q && q.d < q.r.w + 1.5)) g.bx(p.x, y0, p.z, 2.4, Y(s) - 3 - y0, 2.4, '#a59c8c'); }
  W.far.add(g.mesh(MAT.vc, false));
  // slow river traffic: a tug and a couple of sailboats
  W.boats = []; for (let i = 0; i < 4; i++) { const b = new GB(); b.bx(0, 0, 0, 3, 1.6, 10, i ? '#f2efe6' : '#8d2f28'); b.pyr(0, 0, -6, 1.5, 1.6, i ? '#f2efe6' : '#8d2f28'); b.bx(0, 1.6, 1, 2, 2, 3, '#e8e2d2'); b.box(0, 2.6, -.6, 1.6, .6, .1, '#ffd890', { glow: -2 }); if (i % 2) { b.cyl(0, 1, -1, .12, 13, '#d8d2c2'); b.quad([0, 3, -1], [0, 13, -1], [0, 3, 5], [0, 3, 5], '#ffffff'); } const m = b.mesh(MAT.vc, false); m.userData = { t: i / 4 }; W.boats.push(m); W.far.add(m); }
}

/* ---------------- track + neighbourhood chunks ---------------- */
const CH = 96;
function ribbon(g, l, s0, s1, st, f, col, gl = 0) { const n = Math.max(1, Math.ceil((s1 - s0) / st)); let pa, pb, s = s0; for (let i = 0; i <= n; i++) { s = lerp(s0, s1, i / n); const [o1, y1, o2, y2] = f(s), a = l.pos(s, o1), b = l.pos(s, o2), A = [a.x, y1, a.z], B = [b.x, y2, b.z]; if (i) g.quad(pa, A, B, pb, col, gl); pa = A; pb = B; } }
function buildChunk(l, k) {
  const s0 = Math.max(k * CH, l.tail ? -l.tail[0] : -96), s1 = Math.min((k + 1) * CH, l.len + (l.tail ? l.tail[1] : 96)), grp = new T3.Group(), g = new GB(), R = new RNG(k * 97 + l.id.charCodeAt(0) * 1009), rr = l.kind === 'rail', bf = l.id === 'P' ? s => s > 640 && s < 1440 && W.bridge && s > W.bridge.s0 && s < W.bridge.s1 : () => false; if (s1 <= s0) return grp;
  // split the chunk into runs that stand on the same thing; track shared with another line is drawn once, by that line
  const at = s => { const i = clamp(Math.round(s / DS), 0, l.n - 1); return l.dup[i] ? -1 : l.K[i]; }, runs = []; for (let s = s0; s < s1; s += 4) { const e = Math.min(s + 4, s1), q = at((s + e) / 2), p = runs[runs.length - 1]; if (p && p[2] === q) p[1] = e; else runs.push([s, e, q]); }
  for (const [a, b, q] of runs) if (q >= 0) trackRun(l, a, b, q, g, grp, R, k, rr, bf);
  grp.add(g.mesh()); grp.userData = { l, k }; return grp;
}
/* where a viaduct's column stands, as built over Market, Kensington and Frankford: at the kerb, never in a lane. Looks outward from under the deck for the first clear spot; -1 if there is none */
function pillar(l, s, sd, o0, y) { for (let o = o0; o < o0 + 9; o += .4) { const p = l.pos(s, sd * o), q = inTheWayUnder(p.x, p.z, y); if (q || cutAt(p.x, p.z, .6) || Fix.onRail(p.x, p.z, terr(p.x, p.z), y - 1.2, l, .3)) continue; return o; } return -1; }
/* any road passing below height y at this point */
function inTheWayUnder(x, z, y) { let hit = false; Knit.near(-1, x, z, 14, (r, d, s) => { if (!hit && !r.gone && d < r.w + .6 && r.kd(s) !== 2 && r.hs(s) < y + 1) hit = true; }); return hit || Route.hit(x, z, .4); }
function trackRun(l, s0, s1, kd, g, grp, R, k, rr, bf) {
  const street = kd === 9, tun = kd === 2, F = (s, o = 0, y = 0) => { const p = l.pos(s, o); p.y = l.y(s) + y; return p; }, ang = s => { const t = l.tan(s); return Math.atan2(t.x, t.z); }, up = kd === 3;
  if (l.kind === 'sky' || l.kind === 'bullet') { airTrack(l, s0, s1, g, grp); return; }
  // --- rails & ties ---
  if (l.rails) for (const sd of [-1, 1]) {
    if (!street) { ribbon(g, l, s0, s1, 4, s => { const o = sd * l.off(s), y = l.y(s) - .16; return [o - 1.7, y, o + 1.7, y]; }, tun ? '#3a3632' : up ? '#6a625a' : '#7a7066'); for (let s = Math.ceil(s0 / 1.3) * 1.3; s < s1; s += 1.3) { const p = F(s, sd * l.off(s), -.1); g.box(p.x, p.y, p.z, 2.3, .12, .32, '#4a382c', { ry: ang(s) }); } if (!l.street) ribbon(g, l, s0, s1, 6, s => { const o = sd * (l.off(s) + 1.42); return [o - .08, l.y(s) + .16, o + .08, l.y(s) + .16]; }, '#b98a5a'); }
    for (const r of [-.72, .72]) { ribbon(g, l, s0, s1, 4, s => { const o = sd * l.off(s) + r, y = l.y(s) + (street ? .04 : .08); return [o - .05, y, o + .05, y]; }, '#c9cdd2'); if (!street) for (const e of [-.05, .05]) ribbon(g, l, s0, s1, 8, s => { const o = sd * l.off(s) + r + e; return [o, l.y(s) + .08, o, l.y(s) - .08]; }, '#6d5a4a'); }
  }
  if (tun) { buildTunnel(l, s0, s1, g, grp, R, k); return; }
  // --- open cut: floor, retaining walls, coping, and a headwall over each tunnel mouth ---
  if (kd === 1) {
    ribbon(g, l, s0, s1, 3, s => { const o = l.off(s) + 2.45, h = l.y(s) - .2; return [-o, h, o, h]; }, '#6a6259');
    for (const sd of [-1, 1]) for (let s = s0; s < s1 - .05; s += 3) { const e = Math.min(s + 3, s1), o0 = l.off(s) + 2.4, o1 = l.off(e) + 2.4, a = l.pos(s, sd * o0), b = l.pos(e, sd * o1), m = l.pos((s + e) / 2, sd * ((o0 + o1) / 2 - .8)), over = streetOver(m.x, m.z, l.y(s) + .5), ta = terr(a.x, a.z) + (over ? -.3 : .9), tb = terr(b.x, b.z) + (over ? -.3 : .9); if (Fix.onRail(a.x, a.z, l.y(s), ta, l) || Fix.onRail(b.x, b.z, l.y(e), tb, l)) continue; g.quad([a.x, l.y(s) - .3, a.z], [b.x, l.y(e) - .3, b.z], [b.x, Math.max(tb, l.y(e) - .2), b.z], [a.x, Math.max(ta, l.y(s) - .2), a.z], '#8f887c'); if (!over) { const c = l.pos(s, sd * (o0 + .4)), d = l.pos(e, sd * (o1 + .4)); g.quad([a.x, ta, a.z], [b.x, tb, b.z], [d.x, tb, d.z], [c.x, ta, c.z], '#b0a999'); g.quad([c.x, ta, c.z], [d.x, tb, d.z], [d.x, tb - 1.4, d.z], [c.x, ta - 1.4, c.z], '#a59d8d'); } }
    for (const [s, e] of [[s0, -1], [s1, 1]]) if (l.kd(s + e * 3) === 2 && s > 0 && s < l.len) { const o = l.off(s) + 2.8, a = l.pos(s, -o), b = l.pos(s, o), y0 = l.y(s) + 4.75, q = roadAt((a.x + b.x) / 2, (a.z + b.z) / 2, 10), t = q && q.d < q.r.w + SW ? .02 : 1; g.quad([a.x, y0, a.z], [b.x, y0, b.z], [b.x, Math.max(terr(b.x, b.z) + t, y0 + .2), b.z], [a.x, Math.max(terr(a.x, a.z) + t, y0 + .2), a.z], '#a9a192'); }
  }
  // --- bridges and elevated structure ---
  if (up && !bf((s0 + s1) / 2)) {
    const st = l.id === 'L' ? '#6f8f92' : l.id === 'P' ? '#a7a093' : rr ? '#9d9484' : '#5a5148', w = s => l.off(s) + 2.1 + Sub.swing(l, s); ribbon(g, l, s0, s1, 6, s => [-w(s), l.y(s) - .22, w(s), l.y(s) - .22], '#565049'); ribbon(g, l, s0, s1, 6, s => [-w(s), l.y(s) - 1.15, w(s), l.y(s) - 1.15], '#3e4a4c');
    const side = []; for (const sd of [-1, 1]) for (let s = s0; s < s1 - .05; s += 4) { const e = Math.min(s + 4, s1), p = F((s + e) / 2, sd * w(s)); if ([s, (s + e) / 2, e].some(v => { const p = F(v, sd * w(v)); return Fix.onRail(p.x, p.z, p.y - 1.2, p.y + 1, l, 1.4); })) continue; const q = side[side.length - 1]; if (q && q[0] === sd && Math.abs(q[2] - s) < .01) q[2] = e; else side.push([sd, s, e]); }
    for (const [sd, s0, s1] of side) { ribbon(g, l, s0, s1, 6, s => [sd * w(s), l.y(s) + .12, sd * w(s), l.y(s) - 1.3], st); for (let s = Math.ceil(s0 / 4) * 4; s < s1; s += 4) { const p = F(s, sd * w(s)); g.bx(p.x, p.y, p.z, .07, .95, .07, st, { ry: ang(s) }); } ribbon(g, l, s0, s1, 8, s => [sd * w(s), l.y(s) + .95, sd * w(s), l.y(s) + .86], st); ribbon(g, l, s0, s1, 8, s => [sd * w(s), l.y(s) + .55, sd * w(s), l.y(s) + .5], st); }
    for (let s = Math.ceil(s0 / 16) * 16; s < s1; s += 16) { const p0 = F(s), t0 = terr(p0.x, p0.z); if (p0.y - t0 < 2.2) continue; const ext = [w(s), w(s)]; for (const sd of [-1, 1]) { const o = pillar(l, s, sd, w(s) - .5, p0.y); if (o < 0) continue; const p = F(s, sd * o); ext[sd > 0 ? 1 : 0] = Math.max(w(s), o + .3); const y0 = terr(p.x, p.z) - .5; g.bx(p.x, y0, p.z, .55, p.y - 1.2 - y0, .55, st, { ry: ang(s) }); g.bx(p.x, y0, p.z, .9, 1.2, .9, '#8d887e', { ry: ang(s) }); } { const m = F(s, (ext[1] - ext[0]) / 2); /* the beam ends at its column */ g.box(m.x, p0.y - 1.55, m.z, ext[0] + ext[1], .8, .5, st, { ry: ang(s) }); } }
    // abutments where the bridge meets the ground
    for (const [s, e] of [[s0, -1], [s1, 1]]) if (l.kd(s + e * 4) !== 3 && s > 0 && s < l.len) { const o = w(s), a = l.pos(s, -o), b = l.pos(s, o), y = l.y(s) - .2; g.quad([a.x, Math.min(terr(a.x, a.z), y) - .6, a.z], [b.x, Math.min(terr(b.x, b.z), y) - .6, b.z], [b.x, y, b.z], [a.x, y, a.z], '#8f8779'); }
  } else if (kd === 0 || kd === 4) for (const sd of [-1, 1]) ribbon(g, l, s0, s1, 4, s => { const o = l.off(s) + 1.7, y = l.y(s) - .17, a = l.pos(s, sd * (o + .6)), t = terr(a.x, a.z) - .15, d = Fix.beside(a.x, a.z) ? 0 : Math.max(0, y - t), q = l.pos(s, sd * (o + .4 + d * 1.5), _rv); return [sd * o, y, sd * (o + .4 + d * 1.5), Math.min(y, terr(q.x, q.z) - .15)]; }, kd === 4 ? '#6f7350' : '#756c5e');
  // overhead wire: trolleys, trackless trolleys (two wires each way) and Regional Rail
  if ((l.street || rr) && l.kind !== 'bus') for (let s = Math.ceil(s0 / 24) * 24; s < Math.min(s1, l.len); s += 24) { const tq = rr ? null : roadAt(F(s).x, F(s).z, 9), o = rr ? l.off(s) + 2.15 + Sub.swing(l, s) * 1.3 : tq ? tq.r.w + .5 : 4.4, e = Math.min(s + 24, l.len), hy = rr ? 5.25 : 5.7; if (l.kd(e) === 2) continue; { const m = F((s + e) / 2), h = Fix.railAt(m.x, m.z, rr ? 14 : 4, l); /* no wire strung through a bridge above */ if (h !== null && h > m.y + 2.5 && h < m.y + 7.5) continue; let up = 0; if (!rr) Knit.near(-1, m.x, m.z, 26, (r, d, v) => { if (!r.gone && r.kd(v) === 3 && d < r.w + 3 && r.hs(v) > m.y + 3 && r.hs(v) < m.y + 9) up = 1; }); if (up) continue; } for (const sd of [-1, 1]) { const p = F(s, sd * o), gy = street || kd === 0 ? terr(p.x, p.z) : p.y; if (!rr && isWater(p.x, p.z)) continue; const bare = rr ? Fix.onRail(p.x, p.z, p.y, p.y + 5, l, .15) : (inTheWay(p.x, p.z, .15, 1.2) || Route.hit(p.x, p.z, .1) || solidAt(p.x, p.z, .1) || inStreet(p.x, p.z)); if (bare); else if (rr) g.bx(p.x, p.y - .3, p.z, .18, 5.9, .18, '#6b6f68', { ry: ang(s) }); else g.bx(p.x, gy - .2, p.z, .16, 7.2, .16, '#2f3b38'); if (!rr && !bare) { const a = F(s, sd * o, 6.8); a.y = gy + 6.8; g.rod(a, F(s, sd * 1.95, hy), .025, '#222'); } const w = l.kind === 'tless' ? [-.3, .3] : [0]; for (const u of w) for (let q = s; q < e - .1; q += 12) { const z = Math.min(q + 12, e), a = F(q, sd * l.off(q) + u, hy), c = F(z, sd * l.off(z) + u, hy); g.quad([a.x, a.y, a.z], [c.x, c.y, c.z], [c.x, c.y + .04, c.z], [a.x, a.y + .04, a.z], '#1a1a1a'); } } if (rr) g.box(F(s).x, l.y(s) + 5.55, F(s).z, o * 2, .14, .14, '#6b6f68', { ry: ang(s) }); }
}
const TILEC = { L: ['#dfe3e4', '#0a8fd8'], B: ['#ece4d3', '#f26a1b'], P: ['#e6e2da', '#e0243a'], G: ['#e6e2da', '#f5c800'], M: ['#e6e2da', '#8a3b9c'] };
const ABOVE = { T1: ['19th & Market', 'Trolley Portal', 'Drexel', 'Penn Campus'], T2: ['Trolley Portal', 'Penn Campus', 'Baltimore Ave', '22nd & Market'], L: ['City Hall', 'Independence Hall', 'Reading Terminal', 'Old City', '30th Street Station', 'Penn Campus'], B: ['Divine Lorraine', 'City Hall', 'The Met', 'Temple Owls', 'Academy of Music', 'South Philly', 'Uptown Theater', 'Italian Market'], P: ['Washington Square', 'Midtown Village', 'Franklin Square', 'Walt Whitman'] };
const zoeTex = {};
function zoe(name, col) { // glowing tunnel mural of what's overhead
  const key = name + col; if (zoeTex[key]) return zoeTex[key]; const t = canvasTex(1024, 192, (g, w, h) => {
    g.fillStyle = '#0a0d18'; g.fillRect(0, 0, w, h); const sd = name.length * 7 + name.charCodeAt(0); g.strokeStyle = col; g.lineWidth = 4; g.shadowColor = col; g.shadowBlur = 16; for (let i = 0; i < 26; i++) { const x = i * 40, hh = 34 + hash2(i, sd) * 88; g.strokeStyle = [col, '#ffd166', '#ef476f', '#06d6a0', '#8ecae6'][Math.floor(hash2(i, sd + 1) * 5)]; g.shadowColor = g.strokeStyle; g.strokeRect(x + 5, h - 14 - hh, 30, hh); if (hash2(i, sd + 2) > .6) { g.beginPath(); g.moveTo(x + 5, h - 14 - hh); g.lineTo(x + 20, h - 38 - hh); g.lineTo(x + 35, h - 14 - hh); g.stroke(); } for (let y = h - 26; y > h - hh; y -= 16) { g.fillStyle = g.strokeStyle; g.fillRect(x + 12, y, 5, 7); g.fillRect(x + 24, y, 5, 7); } }
    g.fillStyle = 'rgba(10,13,24,.72)'; g.shadowBlur = 0; g.fillRect(230, 44, 564, 104); g.shadowColor = col; g.shadowBlur = 20; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 30px ${FONT}`; g.fillText('ABOVE YOU RIGHT NOW', 512, 68); fitText(g, name.toUpperCase(), 530, 74, 800); g.fillText(name.toUpperCase(), 512, 114);
  }); const m = new T3.MeshBasicMaterial({ map: t, fog: false }); m.color.setScalar(1.5); return zoeTex[key] = m;
}
function buildTunnel(l, s0, s1, g, grp, R, k) {
  const [tile, acc] = TILEC[l.id] || ['#e2e4e0', l.color], sta = s => l.st.some(q => !q.curb && Math.abs(q.s - s) < 38), H = 4.9, W0 = s => Sub.half(l, s);
  const a = s0, e = s1; if (e - a < .5) return; const conc = '#59544d', dk = '#46423d', open = (s, o, y) => { const p = l.pos(s, o, _tv); return Sub.inside(l, p.x, l.y(s) + y, p.z); };
  /* where another tunnel opens into this one, the walls between them, the columns and the lower roof are left out. Near such a place the walls are laid in short lengths so that they end where the other tunnel begins */
  const by = s => { const p = l.pos(s, 0, _tv); let n = false; if (Sub.G) Sub.near(p.x, p.z, l, (q, d) => { if (d < W0(s) + q[4] + 5 && Math.abs(q[0].Y[q[1]] - l.y(s)) < 5.2) n = true; }); return n; };
  const seg = []; for (let s = a; s < e - .01;) { const nb = by(Math.min(e, s + 2)), s2 = Math.min(e, s + (nb ? 1 : 4)); seg.push([s, s2, nb]); s = s2; }
  /* one strip of wall: [offset, bottom, offset, top] at each s, skipped where it would stand in the other tunnel */
  const strip = (s, s2, nb, sd, d, y0, y1, c, gl) => { if (nb) { const m = (s + s2) / 2, o = sd * (W0(m) - d); if (open(m, o, (y0 + y1) / 2) || open(s, o, (y0 + y1) / 2) || open(s2, o, (y0 + y1) / 2)) return; } ribbon(g, l, s, s2, 4, q => [sd * (W0(q) - d), l.y(q) + y0, sd * (W0(q) - d), l.y(q) + y1], c, gl); };
  ribbon(g, l, a, e, 4, s => [-W0(s), l.y(s) - .2, W0(s), l.y(s) - .2], '#33302c');
  for (const [s, s2, nb] of seg) { if (!nb) ribbon(g, l, s, s2, 4, s => [-W0(s), l.y(s) + H, W0(s), l.y(s) + H], dk); else for (let u = 0; u < 8; u++) { const m = (s + s2) / 2, f = q => [lerp(-W0(q), W0(q), u / 8), l.y(q) + H, lerp(-W0(q), W0(q), (u + 1) / 8), l.y(q) + H]; if (!open(m, lerp(-W0(m), W0(m), (u + .5) / 8), H)) ribbon(g, l, s, s2, 4, f, dk); } }
  for (const sd of [-1, 1]) for (const [s, s2, nb] of seg) { const st = sta((s + s2) / 2), W = (d, y0, y1, c, gl) => strip(s, s2, nb, sd, d, y0, y1, c, gl); if (st) { W(0, -.2, 1.3, '#6f675d'); W(0, 1.3, 3.7, tile, .12); W(.03, 3, 3.35, acc, .5); W(0, 3.7, H, '#8a8378'); } else W(0, -.2, H, conc); for (const [y, c] of [[2.9, '#2d2b29'], [3.15, '#7a3b2a'], [3.4, '#2d2b29']]) W(.08, y, y + .13, c); }
  for (let s = Math.ceil(a / 6) * 6; s < e; s += 6) { const st = sta(s), t = l.tan(s), ry = Math.atan2(t.x, t.z), y = l.y(s); if (!st) { const p = l.pos(s); if (!open(s, 0, 2) && Sub.swing(l, s) < .3) g.bx(p.x, y - .2, p.z, .34, H + .2, .34, '#6d6a62', { ry }); if (s % 12 === 0) for (const sd of [-1, 1]) { const o = sd * (W0(s) - .12); if (open(s, o, 3.9)) continue; const q = l.pos(s, o); g.box(q.x, y + 3.9, q.z, .14, .22, .9, s % 48 === 0 ? '#8fd0ff' : '#ffd9a0', { ry, glow: 5 }); } } for (const sd of [-1, 1]) { const o = sd * (W0(s) - .05); if (open(s, o, 2) || open(s, o - sd * .3, 2)) continue; const q = l.pos(s, o); g.bx(q.x, y - .2, q.z, .3, H + .2, .5, st ? '#9c9488' : '#514c46', { ry }); } }
  // glowing murals between stations
  const ab = ABOVE[l.id] || ['Reading Viaduct', 'City Hall', 'Love Park', 'Reading Terminal']; for (const sd of [-1, 1]) for (const [s, s2, nb] of seg) { if (sta(s) || sta(s2) || (Math.floor(s / 4) + (sd > 0 ? 2 : 0)) % 6 > 3) continue; for (const [y, c] of [[2.05, acc], [2.2, '#fff2d8']]) strip(s, s2, nb, sd, .1, y, y + .07, c, 2.4); }
  for (let s = Math.ceil(a / 24) * 24 + 4; s + 22 < e; s += 24) { if (sta(s) || sta(s + 26) || Math.abs(l.tan(s).dot(l.tan(s + 26))) < .995) continue; if (Math.abs(W0(s + 5) - W0(s + 12)) + Math.abs(W0(s + 19) - W0(s + 12)) > .2) continue; const sd = Math.round(s / 24) % 2 ? 1 : -1, wo = sd * (W0(s + 12) - .32); if ([4, 8, 12, 16, 20].some(u => open(s + u, wo, 2.4))) continue; const p = l.pos(s + 12, wo), t = l.tan(s + 12), m = new T3.Mesh(new T3.PlaneGeometry(13, 2.4), zoe(pick2(hash2(s, 3), ab), acc)); m.position.set(p.x, l.y(s + 12) + 2.42, p.z); m.rotation.y = Math.atan2(t.x, t.z) + (sd > 0 ? Math.PI / 2 : -Math.PI / 2); grp.add(m); }
  // the bumper wall past the last platform
  if (l.tail) for (const [s, end, u] of [[s0, -l.tail[0], -1], [s1, l.len + l.tail[1], 1]]) if (Math.abs(s - end) < .1 && !l.dup[u < 0 ? 0 : l.n - 1] && l.tail[u < 0 ? 0 : 1] > 0) { const o = W0(s), y = l.y(s), A = l.pos(s, -o), B = l.pos(s, o); g.quad([A.x, y - .2, A.z], [B.x, y - .2, B.z], [B.x, y + H, B.z], [A.x, y + H, A.z], conc); for (const sd of [-1, 1]) { const p = l.pos(s - u * .5, sd * l.off(s)), t = l.tan(s); g.box(p.x, y + 1, p.z, 2, .35, .3, '#b3261e', { ry: Math.atan2(t.x, t.z) }); } }
}
const _tv = V3();
/* rain / snow */
function buildWeather() {
  const n = 2600, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 60 - 30; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3));
  const m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.time, c: { value: V3() }, amt: { value: 0 }, snow: { value: 0 }, inv: { value: new T3.Matrix4() }, inside: { value: 0 } }, vertexShader: 'uniform float t,snow,inside;uniform vec3 c;uniform mat4 inv;varying float a;void main(){vec3 q=position;q.y-=t*mix(26.,3.2,snow);q.x+=t*2.+snow*sin(t+position.z)*1.2;q=mod(q-c+30.,60.)-30.+c;vec4 l=inv*vec4(q,1.);a=(inside>.5&&abs(l.x)<1.6&&abs(l.z)<9.2&&l.y<2.8&&l.y>-.5)||q.y<c.y-7.?0.:1.;vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=mix(34.,24.,snow)*(1.+0.)*8./max(2.,-v.z);}', fragmentShader: 'uniform float amt,snow;varying float a;void main(){vec2 p=gl_PointCoord-.5;float d=mix(smoothstep(.03,.0,abs(p.x))*smoothstep(.5,.1,abs(p.y)),smoothstep(.28,.05,length(p)),snow);gl_FragColor=vec4(mix(vec3(.7,.78,.9),vec3(1.),snow),d*amt*a*.6);}' });
  W.rain = new T3.Points(g, m); W.rain.frustumCulled = false; W.rain.visible = false; W.scene.add(W.rain);
}

// A 64-unit cell always sees the same surface track samples. Keep just the
// current cell's unique chunks, in scan order for the frame's build budget.
// Air.fresh invalidates this when the player edits the network.
const TrackView = {
  cell: null, chunks: [],
  surface(pos) {
    const cell = skey(pos.x, pos.z);
    if (this.cell === cell) return this.chunks;
    const seen = new Set(), chunks = [];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      if (i * i + j * j > 40) continue;
      const samples = TRK.get(cell + i * 4096 + j);
      if (!samples) continue;
      for (const q of samples) {
        const k = Math.floor(q[3] / CH), id = q[2], key = id + '_' + k;
        if (k < -1 || seen.has(key)) continue;
        seen.add(key);
        chunks.push({ line: LN[id], k, key, distance: 1 + Math.hypot(i, j) });
      }
    }
    this.cell = cell;
    return this.chunks = chunks;
  }
};

// Shared tunnels aren't in TRK. Index the same every-third-point samples
// as the original search, including the earliest-point tie break.
const tunnelSamples = new WeakMap();
function onLine(l, x, z) {
  let cells = tunnelSamples.get(l);
  if (!cells) {
    cells = new Map();
    for (let i = 0; i < l.n; i += 3) {
      const k = skey(l.X[i], l.Z[i]);
      let list = cells.get(k);
      if (!list) cells.set(k, list = []);
      list.push(i);
    }
    tunnelSamples.set(l, cells);
  }
  let best = -1, limit = 81;
  for (let i = Math.floor((x - 9) / 64); i <= Math.floor((x + 9) / 64); i++)
    for (let j = Math.floor((z - 9) / 64); j <= Math.floor((z + 9) / 64); j++) {
      const list = cells.get(i * 4096 + j);
      if (!list) continue;
      for (const n of list) {
        const d = (l.X[n] - x) ** 2 + (l.Z[n] - z) ** 2;
        if (d < limit || (d === limit && n < best)) { limit = d; best = n; }
      }
    }
  return best < 0 ? -1 : best * DS;
}
/* ---------------- streaming ---------------- */
function streamWorld(l, s, pos, all) {
  if (Live.on && !Live.rail(l)) return Live.streets();
  /* part of the way under ground, as at a portal: the tunnel ahead may belong to another line that shares it */ let low = false; if (l) for (let q = -190; q <= 190 && !low; q += 38) low = l.under(clamp(s + q, 0, l.len));
  let under = !!l && l.under(s); for (let q = 38; under && q <= 190; q += 38) under = l.under(clamp(s + q, 0, l.len)) && l.under(clamp(s - q, 0, l.len)); W.far.visible = W.ground.visible = W.city.visible = !under; W.deep = under; const want = new Set(), jobs = [];
  const need = (l, k, d, key = l.id + '_' + k) => { if (want.has(key)) return; want.add(key); if (!W.chunks.has(key)) jobs.push([d, key, l, k]); };
  if (l && l.kind !== 'bus') { const reach = under ? 4 : 6, k0 = Math.floor(s / CH), Nk = Math.floor((l.len + 95) / CH); for (let k = Math.max(-1, k0 - reach); k <= Math.min(Nk, k0 + reach); k++) need(l, k, Math.abs(k - k0));
    const shared = low && Sub.T && Sub.T.get(l);
    if (shared) for (let k = k0 - reach; k <= k0 + reach; k++) {
      const others = shared.get(k);
      if (!others) continue;
      for (const [o, n] of others.values()) for (let u = -1; u <= 1; u++)
        if (n + u >= -1 && n + u <= Math.floor((o.len + 95) / CH)) need(o, n + u, 1 + Math.abs(k - k0));
    }
    if (low) for (let q = Math.max(0, s - 420); q < Math.min(l.len, s + 420); q += 48) {
      if (!l.dup[q / DS | 0]) continue;
      const p = l.pos(q);
      for (const id in LN) {
        const o = LN[id];
        if (o === l || o.kind !== l.kind) continue;
        const b = onLine(o, p.x, p.z);
        if (b >= 0) need(o, Math.floor(b / CH), 1);
      }
    }
  }
  if (!under) for (const chunk of TrackView.surface(pos)) need(chunk.line, chunk.k, chunk.distance, chunk.key);
  jobs.sort((a, b) => a[0] - b[0]); const t0 = performance.now(); let n = 0; for (const [, key, L, k] of jobs) { if (!all && n && performance.now() - t0 > 4) break; const g = buildChunk(L, k); g.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); W.group.add(g); W.chunks.set(key, g); n++; }
  if (!W.keep && (!jobs.length || all)) for (const [k, g] of W.chunks) if (!want.has(k)) { disposeTree(g); W.chunks.delete(k); }
  let m = 0; if (!under) m = streamTiles(pos, all, n ? 2 : 5); return jobs.length - n + m;
}
/* ---------------- renderer + post ---------------- */
const Post = {};
function buildRenderer(canvas) {
  const r = W.r = new T3.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFSoftShadowMap; r.info.autoReset = true;
  const rt = (w, h, o = {}) => new T3.WebGLRenderTarget(w, h, Object.assign({ type: T3.HalfFloatType, depthBuffer: false }, o)); Post.main = rt(4, 4, { depthBuffer: true, samples: 4 }); Post.a = rt(4, 4); Post.b = rt(4, 4); Post.c = rt(4, 4); Post.d = rt(4, 4); Post.e = rt(4, 4); Post.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); Post.q = new T3.Mesh(new T3.PlaneGeometry(2, 2)); Post.sc = new T3.Scene(); Post.sc.add(Post.q);
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (f, un) => new T3.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false });
  Post.br = mk('uniform sampler2D t;uniform float k;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(k,k+1.2,l),1.);}', { t: { value: null }, k: { value: 1 } });
  Post.bl = mk('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.23).rgb+texture2D(t,u-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new T3.Vector2() } });
  Post.gr = mk('uniform sampler2D b1;uniform vec2 sp;void main(){vec2 d=(sp-u)/12.,q=u;float w=1.;vec3 s=vec3(0.);for(int i=0;i<12;i++){q+=d;s+=texture2D(b1,clamp(q,0.,1.)).rgb*w;w*=.885;}gl_FragColor=vec4(min(s*.058,vec3(1.2)),1.);}', { b1: { value: null }, sp: { value: new T3.Vector2(.5, .5) } });
  Post.fin = mk(`uniform sampler2D t,b1,b2,gr;uniform float ex,vig,hurt,time,ray,frz;uniform vec3 rc;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec3 c=texture2D(t,u).rgb;c+=texture2D(b1,u).rgb*.5+texture2D(b2,u).rgb*.55;if(ray>.01)c+=texture2D(gr,u).rgb*ray*rc;
    c=aces(c*ex);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*c),.1);float v=length((u-.5)*vec2(1.05,1.));c*=1.-vig*smoothstep(.35,.85,v);c=mix(c,vec3(.75,.05,.04),hurt*smoothstep(.2,.75,v));c=mix(c,vec3(.6,.85,1.),frz*smoothstep(.25,.8,v)*.6);float n=fract(sin(dot(u*vec2(1920.,1080.)+time,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.018;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b1: { value: null }, b2: { value: null }, gr: { value: null }, ex: { value: .9 }, vig: { value: .26 }, hurt: { value: 0 }, frz: { value: 0 }, time: U.time, ray: { value: 0 }, rc: { value: SKY.s } });
}
function resize() {
  const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), pr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt((Gfx.q && Gfx.q.px || 1.75e6) * W.quality / (w * h)));
  // Boot, orientation and preset changes can request the same size several
  // times. Reallocating an unchanged MSAA buffer also discards its depth map.
  const a = Math.floor(w * pr), b = Math.floor(h * pr);
  if (W.r.getPixelRatio() !== pr) W.r.setPixelRatio(pr);
  const canvas = W.r.domElement;
  if (canvas.width !== a || canvas.height !== b) W.r.setSize(w, h, false);
  const samples = Gfx.q?.aa ?? (W.quality > .4 ? 4 : 2);
  const changed = samples !== Post.main.samples;
  Post.main.samples = samples;
  if (Post.main.width !== a || Post.main.height !== b) Post.main.setSize(a, b);
  else if (changed) Post.main.dispose();
  for (const [t, k] of [[Post.a, 3], [Post.b, 3], [Post.c, 9], [Post.d, 9], [Post.e, 4]]) t.setSize(Math.max(2, a / k | 0), Math.max(2, b / k | 0)); W.cam.aspect = w / h; W.cam.updateProjectionMatrix();
}
function renderFrame() {
  const r = W.r, c = W.cam; W.fr = (W.fr || 0) + 1; r.shadowMap.autoUpdate = false; if (W.fr % (Gfx.q && Gfx.q.sf || 2) === 1 || W.shNow || !W.sunL.shadow.map) { r.shadowMap.needsUpdate = true; W.shNow = 0; } r.setRenderTarget(Post.main); r.render(W.miniScene || W.scene, c); if (Post.aoM) Gfx.aoPass(); const pass = (m, to) => { Post.q.material = m; r.setRenderTarget(to); r.render(Post.sc, Post.cam); };
  Post.br.uniforms.t.value = Post.main.texture; pass(Post.br, Post.a); const bl = (s, d, x, y) => { Post.bl.uniforms.t.value = s.texture; Post.bl.uniforms.d.value.set(x / s.width, y / s.height); pass(Post.bl, d); }; bl(Post.a, Post.b, 1, 0); bl(Post.b, Post.a, 0, 1); bl(Post.a, Post.c, 1.2, 0); bl(Post.c, Post.d, 0, 1); bl(Post.d, Post.c, 1.6, 0); bl(Post.c, Post.d, 0, 1.6);
  const f = Post.fin.uniforms; f.t.value = Post.main.texture; f.b1.value = Post.a.texture; f.b2.value = Post.d.texture; _v.copy(U.sun.value).multiplyScalar(1000).add(c.getWorldPosition(_p)).project(c); const front = _v.z < 1 && Math.abs(_v.x) < 1.6 && Math.abs(_v.y) < 1.6; f.ray.value = !W.miniScene && front && W.sky.visible ? (1 - W.ug) * (1 - smooth(.8, 1.6, Math.max(Math.abs(_v.x), Math.abs(_v.y)))) * (1 - U.night.value * .8) : 0; if (f.ray.value > .01) { const e = Post.gr.uniforms; e.b1.value = Post.d.texture; e.sp.value.set(_v.x * .5 + .5, _v.y * .5 + .5); pass(Post.gr, Post.e); } f.gr.value = Post.e.texture; pass(Post.fin, null);
}
function buildWorld(canvas) {
  W.scene = new T3.Scene(); W.cam = new T3.PerspectiveCamera(72, 1, .06, 9000); W.group = new T3.Group(); W.far = new T3.Group(); W.city = new T3.Group(); W.group.add(W.city); W.group.add(W.far); W.scene.add(W.group); W.scene.add(W.cam); buildRenderer(canvas);
  M2.fac = facadeMat(true); M2.sky = facadeMat(false); assemblingLegacy=CityScale.metric; buildMask(); buildLines(); linkStops(); HUBS.forEach(h => h.kind = h.kind || 'fun'); buildMurals(); buildSky(); if (CityScale.metric) {
    try { buildRoads(); } finally { assemblingLegacy=false; }
    buildGround(); landKeep(); Sets.claim();
  } else { buildGround(); landKeep(); Sets.claim(); buildRoads(); }
  Sets.init(); buildUrban(); if (typeof bindHubs === 'function') { M2.boot = 1; initPlaces(); if (typeof Pals === 'object') Pals.init(); if (typeof Sights === 'object') Sights.init(); } initCity(); buildSkyline(); buildLandmarks(); buildBridge(); initTraffic(); initPeds(); buildWeather(); resize(); addEventListener('resize', resize); updateSky(0);
}
function updateWorld(dt) {
  U.time.value += dt; updateSky(dt); if (W.boats && W.far.visible) W.boats.forEach((b, i) => { b.userData.t = (b.userData.t + dt * .0025) % 1; const z = lerp(-1200, 1500, b.userData.t), x = riverX(z) - (i % 2 ? 40 : -20) + (z < -200 ? 60 : 0); b.position.set(x, waterY(x, z) + Math.sin(U.time.value + i) * .12 - .2, z); b.rotation.y = Math.PI + Math.sin(U.time.value * .2 + i) * .06; });
  const u = W.rain.material.uniforms; u.amt.value = W.wetT * (1 - W.ug); W.rain.visible = u.amt.value > .02 && !W.noRain; u.snow.value = damp(u.snow.value, W.squall ? 0 : W.weather === 'snow' ? 1 : W.weather === 'rain' ? 0 : u.snow.value, 3, dt); W.cam.getWorldPosition(u.c.value);
}
/* on the asphalt of any street at all, sunken or not */
const inStreet = (x, z) => { const q = roadAt(x, z, 9); return !!q && q.d < q.r.w - .05; };
