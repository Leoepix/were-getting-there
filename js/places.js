/* places.js — every hub, store, station entrance, bus stop, bike dock and share car, placed on the real street grid */
'use strict';
const PLACES = [], ENTS = [], DOCKS = [], SHARES = [], CARKEEP = [];
/* later files put their own buildings down here, before the streets are planned around them */
const PLACEHOOK = [];
/* parked things you ride rather than sit in */
const isRide = c => c.own === 'bike' || c.own === 'dock' || !!(c.mot && MOTORS[c.mot].ride);
const L2W = (P, lx, lz, out) => { out = out || V3(); const c = Math.cos(P.ry), s = Math.sin(P.ry); out.x = P.x + lx * c + lz * s; out.z = P.z - lx * s + lz * c; out.y = 0; return out; };
/* find a spot fronting a real street near a coordinate; returns {x,z,ry} on the building line, +z facing the street */
function siteOnRoad(la, lo, w, d, re) {
  const [x, z] = Array.isArray(la) ? la : geoXZ(la, lo); let best = null, bd = 1e9;
  for (const r of ROADS) { if (!r.c || r.gone || r.bfb || re && !re.test(r.n)) continue; if (!re && r.c > 4) continue; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], ex = b[0] - a[0], ez = b[1] - a[1], l = ex * ex + ez * ez || 1, t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / l), dx = x - a[0] - ex * t, dz = z - a[1] - ez * t, q = Math.hypot(dx, dz); if (q < bd) { bd = q; best = { r, s: r.cum[i - 1] + Math.sqrt(l) * t, sd: ex * dz - ez * dx > 0 ? 1 : -1 }; } } }
  if (!best) return null; const { r } = best; let bs = null, bc = 1e9; const free = (s, sd) => { let bad = 0; const f = r.w + SW + .1; for (const e of [-w / 2, 0, w / 2]) for (const g of [f + 1, f + d / 2, f + d]) { const p = r.pos(clamp(s + e, 0, r.len), sd * g), q = roadAt(p.x, p.z, 16, r.i); if (q && q.d < q.r.w + SW) bad += q.r.c < 5 ? 3 : 1; if (isWater(p.x, p.z)) bad += 4; if (overCut(p.x, p.z, 1)) bad += 5; const t = nearTrack(p.x, p.z, 10); if (t && t.d < 9.5) bad += 5; for (const k of KEEP) if (Math.abs(p.x - k.x) < k.w && Math.abs(p.z - k.z) < k.d) { bad += 4; break; } } if (s - w / 2 < 1 || s + w / 2 > r.len - 1) bad += 3; return bad; };
  for (let k = 0; k <= 26; k++) for (const u of k ? [-1, 1] : [1]) for (const sd of [best.sd, -best.sd]) { const s = best.s + u * k * 3; if (s < 0 || s > r.len) continue; const c = free(s, sd) * 9 + k * 1.1 + (sd !== best.sd ? 5 : 0); if (c < bc) { bc = c; bs = [s, sd]; } } if (!bs) bs = [clamp(best.s, 0, r.len), best.sd]; const p = r.pos(bs[0], bs[1] * (r.w + SW + .1)), a2 = r.ang(bs[0]) + Math.PI / 2; return { x: p.x, z: p.z, ry: bs[1] > 0 ? a2 : a2 + Math.PI, r: r.i, s: bs[0], sd: bs[1], cost: bc };
}
/* a GB that quietly drops the big water/lawn sheets the old stand-alone scenes used */
class GBs extends GB { quad(a, b, c, d, col, gl) { const A = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]); return A > 900 ? this : super.quad(a, b, c, d, col, gl); } }
const SITES = {
  tower: { ll: [39.9601, -75.2589], re: /69th|Ludlow|Market/, w: 26, d: 18, mk: 1.6 }, trucks: { ll: [39.9538, -75.1905], re: /Walnut|Spruce|Chestnut|3[3-8]th/, w: 34, d: 12 }, rocky: { ex: [39.9649, -75.1802, .75], s: .75, fz: -30, w: 74, d: 40 }, dilworth: { rink: 1 }, rtm: { ll: [39.9534, -75.1594], re: /Arch|12th|Filbert/, s: .75, fz: -27, w: 36, d: 20 },
  liberty: { ll: [39.9489, -75.1500], re: /Chestnut/, s: .72, fz: -22, w: 48, d: 24 }, harbor: { ll: [39.9450, -75.1424], re: /Columbus Boulevard/, s: .7, fz: -20, w: 46, d: 26 }, fishtown: { ll: [39.9697, -75.1343], re: /Frankford/, shop: 1 }, pierogi: { ll: [39.9945, -75.1100], re: /Allegheny/, shop: 1 }, pretzel: { ll: [40.0245, -75.0762], re: /Frankford/, shop: 1 },
  erie: { ll: [40.0091, -75.1512], re: /Germantown|Erie/, shop: 1 }, temple: { ll: [39.9805, -75.1562], re: /Broad/, s: .68, fz: -13, w: 38, d: 34 }, chinatown: { gate: 1 }, kimmel: { ll: [39.9476, -75.1656], re: /Broad/, s: .7, fz: -33, w: 44, d: 22 }, magic: { ll: [39.9426, -75.1594], re: /South Street/, s: .78, fz: -25, w: 36, d: 16 }, passyunk: { ll: [39.9334, -75.1589], re: /9th/, shop: 1 },
  pork: { ll: [39.9244, -75.1702], re: /Snyder/, shop: 1 }, ice: { ll: [39.9171, -75.1713], re: /Oregon/, shop: 1 }, stadium: { ll: [39.9062, -75.1680], re: /Pattison|Broad|11th|Darien|10th/, s: .72, fz: -28, w: 72, d: 34 }, touch: { ex: [39.9786, -75.2090, 0], s: .72, fz: -24, w: 54, d: 30 }, zoo: { ll: [39.9716, -75.1948], re: /Girard|34th/, s: .78, fz: -26, w: 46, d: 24 }, eastern: { esp: 1 }, fishing: { pier: 1 },
  franklin: { ex: [39.9551, -75.1506, Math.PI - .166], s: .66, fz: -22, w: 40, d: 18 }, aquarium: { ex: [39.9446, -75.1296, Math.PI / 2], s: .75, fz: -26, w: 38, d: 22 }, diner: { ll: [39.9168, -75.0712], re: /Haddon/, shop: 1 }, dino: { ll: [39.8975, -75.0332], re: /Kings/, s: .6, fz: -28, w: 30, d: 14 }, kop: { ll: [40.0885, -75.3900], s: .9, fz: -10, w: 84, d: 52 }, zep: { ll: [40.1135, -75.3445], re: /Main|DeKalb/, shop: 1 }
};
const SHOPDEF = {
  fishtown: { w: 15, d: 13, sign: 'ARCADE BAR', neon: '#ff3bd0', trim: '#2a1f3d', wall: '#3a2c4a', floor: ['#1f1b2a', '#3a2f52'], up: 2, brick: '#7e4a3a', st: 2, mk: 1, board: '#1a1026', deco(g, G, o) { for (let i = 0; i < 4; i++) { const x = o.w / 2 - 1, z = -2.2 - i * 1.5; g.bx(x, .05, z, .8, 1.9, 1.1, ['#e0243a', '#2f6fd0', '#f5c800', '#1e8f6b'][i]); g.box(x - .42, 1.35, z, .05, .6, .8, ['#7affc4', '#ffd23f', '#ff7ad8', '#7ac8ff'][i], { glow: 2 }); } }, juke: false },
  pierogi: { w: 13, d: 11, sign: 'PIEROGI', neon: '#ff4a4a', trim: '#c8202a', floor: ['#f1ead8', '#c8202a'], up: 2, brick: '#b98f74' }, pretzel: { w: 14, d: 11, sign: 'HOT PRETZELS', neon: '#ffb347', trim: '#8a4a1c', floor: ['#e8dcc0', '#a86a34'], mk: 1, up: 0, deco(g, G, o) { g.base = new T3.Matrix4().makeRotationX(-.1).setPosition(0, 7, -3); g.add('torus', -1.3, 0, 0, 1.5, 1.7, 2.4, '#a9622b'); g.add('torus', 1.3, 0, 0, 1.5, 1.7, 2.4, '#a9622b'); g.add('torus', 0, -1.2, .1, 1.1, 1.1, 2.4, '#a9622b'); for (let i = 0; i < 22; i++) g.box(Math.cos(i) * (1.3 + i % 3 * .7), Math.sin(i * 1.7) * 1.5, .4, .17, .17, .17, '#fff8ea'); g.base = null; g.cyl(0, 4, -3, .2, 1.6, '#444'); } },
  erie: { w: 15, d: 12, sign: 'NORTH PHILLY STEAKS', neon: '#ffd23f', trim: '#c8202a', floor: ['#e8e2d2', '#2b2b2f'], up: 1, brick: '#c9b799', tall: 1 }, passyunk: { w: 13, d: 11, sign: 'ORANGE NEON STEAKS', neon: '#ff8a2a', trim: '#f26a1b', floor: ['#fff', '#f26a1b'], mk: 1, up: 0, deco(g, G, o) { for (const y of [3.4, 4.3]) for (let i = 0; i < 22; i++) g.sph(-o.w / 2 + i * o.w / 21, y, 1.65, .1, ['#ff7a2a', '#ffe27a', '#7affc4'][i % 3], { glow: 5 }); } },
  pork: { w: 12, d: 10, sign: 'ROAST PORK', neon: '#5cffb0', trim: '#1e6b46', floor: ['#f1ead8', '#1e6b46'], up: 1, brick: '#d8cfbd', deco(g, G, o) { const m = foodMesh('pork', 13); m.position.set(0, 7.3, -3); G.add(m); } }, ice: { w: 11, d: 9, sign: 'WOODER ICE', neon: '#4ad8ff', trim: '#e0243a', floor: ['#fff', '#bfe4f2'], up: 1, brick: '#c9b799', deco(g, G, o) { const m = foodMesh('ice', 11); m.position.set(0, 7, -2.6); G.add(m); } },
  diner: { w: 19, d: 9, sign: 'DINER', neon: '#ff3b6a', trim: '#e0243a', wall: '#dfe5e8', floor: ['#fff', '#22252a'], up: 0, table: '#e0243a', deco(g, G, o) { g.add('cyl24', 0, 4.2, -o.d / 2, 1.8, o.w, 1, '#cfd6da', { rz: Math.PI / 2 }); for (let i = 0; i < 4; i++) g.box(0, .3 + i * .16, .06, o.w - 5, .07, .05, i % 2 ? '#e0243a' : '#fff'); } }, zep: { w: 12, d: 11, sign: 'ZEPS · NO LETTUCE', neon: '#5cffb0', trim: '#1e6b46', floor: ['#f1ead8', '#33553f'], up: 2, brick: '#a4614c', deco(g, G) { g.base = new T3.Matrix4().makeTranslation(0, 16, -5); g.add('sph', 0, 0, 0, 6, 1.5, 1.5, '#d9a15a'); g.box(-5, 0, 0, 1.2, 3, .2, '#d9a15a'); g.box(-5, 0, 0, 1.2, .2, 3, '#d9a15a'); g.box(0, -1.6, 0, 2, .6, .8, '#7a4a2a'); g.base = null; } }
};
const FOODACT = { trucks: 'cooktrucks', pierogi: 'pinch', erie: 'eatoff', pork: 'cookpork', ice: 'scoop', diner: 'cookdiner', zep: 'cookzep' };
/* stores where money turns into something useful */
const ITEMS = {
  shoes: ['Broken-in running shoes', 40, 'You move 12% faster on foot.'], jacket: ['Vintage satin team jacket', 70, 'Take 15% less damage. Looks incredible.'], cooler: ['Tailgate cooler', 55, 'Carry 2 more water ices.'], chair: ['Folding lawn chair', 25, 'New weapon. Saves parking spots, ends arguments.'], whizgun: ['The Whiz Blaster', 90, 'New weapon. Sprays hot cheese that slows and sticks.'], foam: ['Giant foam finger', 20, 'Your BOO meter fills 25% faster.'], helmet: ['Bike helmet', 30, 'Crashes stop hurting.'], bike: ['Your own bike', 160, 'Press G on any street and it’s there.'], car: ['2004 sedan, 214,000 miles', 320, 'Press G twice to call it. It starts most days.'], tote: ['Courier bag', 60, 'Deliveries pay 40% more.'], radio: ['Bluetooth speaker', 35, 'Pick the music with [ and ].'] };
const STORES = [
  { id: 'thrift', name: 'South Street Thrift', ll: [39.9420, -75.1530], re: /South Street/, sell: ['shoes', 'jacket', 'foam', 'radio'], w: 11, d: 10, neon: '#ff7ad8', trim: '#5b2a6d', line: '“Everything’s vintage if you wait.”' }, { id: 'hardware', name: '9th Street Hardware', ll: [39.9365, -75.1583], re: /9th/, sell: ['chair', 'whizgun', 'cooler', 'tote'], w: 11, d: 10, neon: '#ffd23f', trim: '#24508a', line: '“You ain’t gonna find that at the big box, hon.”' },
  { id: 'bikes', name: 'Manayunk Bike Works', ll: [40.0249, -75.2222], re: /Main/, sell: ['bike', 'helmet', 'shoes'], w: 12, d: 10, neon: '#5cffb0', trim: '#1e6b46', line: '“You ridin’ the Wall? No? Good.”' }, { id: 'mart', name: 'Jawn Mart', ll: [39.9560, -75.2060], re: /40th|Market/, sell: ['cooler', 'foam', 'helmet'], w: 11, d: 9, neon: '#4ad8ff', trim: '#0a5a8a', line: '“Hoagies are in the back.”', menu: [['Hoagie, half', 6, 40], ['Coffee, large', 2, 15, 'speed'], ['Soft pretzel, 3 for', 2, 18]] }
];
/* slide a big place along its street (or, for one set down by hand, in any direction) until no street, river or other building runs through it */
function settle(q, cols, free) {
  const cost = (x, z) => { let t = 0; const c = Math.cos(q.ry), s = Math.sin(q.ry); for (const [bx, bz, w, d] of cols) for (let u = -1; u <= 1.01; u += Math.min(.5, 3 / w)) for (let v = -1; v <= 1.01; v += Math.min(1, 3 / d)) { const lx = bx + u * w, lz = bz + v * d, X = x + lx * c + lz * s, Z = z - lx * s + lz * c, r = roadAt(X, Z, 14); if (r && !r.r.bfb && r.d < r.r.w + .4) t += r.r.w + .4 - r.d + 1; if (isWater(X, Z)) t += 2; if (overCut(X, Z, .8)) t += 4; const k = nearTrack(X, Z, 6); if (k && k.y > -3 && k.d < 4.5) t += 3; const o = solidAt(X, Z, .2); if (o) t += 3; } return t; };
  let b = null, bc = 1e9; const c = Math.cos(q.ry), s = Math.sin(q.ry); for (let e = 0; e <= 60; e += 4) for (const u of e ? [-e, e] : [0]) for (let v = 0; v <= (free ? 48 : 0); v += 4) for (const g of v ? [-v, v] : [0]) { const x = q.x + u * c + g * s, z = q.z - u * s + g * c, far = Math.hypot(u, g); if (far * .12 >= bc) continue; if (!free) { const r = roadAt(x, z, 14); if (!r || r.d - r.r.w > 5) continue; } const t = cost(x, z) + far * .12; if (t < bc) { bc = t; b = { ...q, x, z }; } } return Object.assign(b || q, { pen: bc });
}
// Resolve dimensions after the model kit is loaded. Some venues are declared
// at script load, before the measured profiles exist.
const vehicleSpot = (x,y,z,yaw,k) => Object.assign([x,z],{vehicle:{y,yaw,k}});
function addVehicleCol(x,y,z,yaw,k,tag,pitch=0,roll=0) {
  const shape=typeof Coachwork!=='undefined' && Coachwork.shapes.get(k);
  const o=addCol(x,z,shape?.w||.95,shape?.L||2.2,yaw,tag);
  o.vehicle={k,y,pitch,roll};
  return o;
}
function addPlace(P) { P.act = P.act || []; W.city.add(P.G); { const f = L2W(P, 0, P.off ? 0 : 1); P.y = terr(f.x, f.z); if (P.B || P.d > 3 && !P.off) { const g = new GB(); /* where it stands over a sunken road it becomes a slab, like the park over I-95 */ let slab = 0; for (let i = -2; i <= 2 && !slab; i++) for (let j = 0; j <= 4 && !slab; j++) { const v = L2W(P, i / 4 * P.w, -j / 4 * P.d); if (overCut(v.x, v.z) || Sub.below(v.x, v.z)) slab = 1; } g.bx(0, slab ? -1.1 : -5, -P.d / 2, P.w - .06, slab ? 1.12 : 5.02, P.d - .06, '#8d877b'); P.G.add(g.mesh()); } } P.G.position.set(P.x, P.y, P.z); P.G.rotation.y = P.ry; const c = L2W(P, 0, -P.d / 2); KEEP.push({ x: c.x, z: c.z, w: P.w / 2 + .8, d: P.d / 2 + .8, c: Math.cos(P.ry), s: Math.sin(P.ry) }); (P.cols || []).forEach(q => { const p = L2W(P, q[0], q[1]); if (q.vehicle) addVehicleCol(p.x, P.y + q.vehicle.y, p.z, P.ry + q.vehicle.yaw, q.vehicle.k, 'place'); else (P.solids ||= []).push(addCol(p.x, p.z, q[2], q[3], P.ry, 'place')); }); PLACES.push(P); return P; }
// Markers must sit on usable ground, not inside a venue or its neighbour.
function safePlacePoint(origin,ry=0,max=28){
  const y=groundY(origin.x,origin.z);
  const ok=(x,z)=>{
    if(isWater(x,z)||solidAt(x,z,.85)||cutAt(x,z,.65)||Math.abs(groundY(x,z)-y)>2||typeof collide==='function'&&collide({x,z,y:groundY(x,z)+1},.85))return false;
    const r=roadAt(x,z,12);return !r||!r.r.c||r.d>=r.r.w+.65;
  };
  if(ok(origin.x,origin.z))return origin;
  for(let r=1;r<=max;r+=1)for(let k=0;k<24;k++){
    const a=ry+(k%2?1:-1)*Math.ceil(k/2)*TAU/24,x=origin.x+Math.sin(a)*r,z=origin.z+Math.cos(a)*r;
    if(ok(x,z))return V3(x,groundY(x,z),z);
  }
  return null;
}
function fixHubMarkers(){
  for(const h of HUBS){
    if(h.kind!=='fun'||!h.pos||!h.P)continue;
    const P=h.P,clear=h.id==='fishing'?h.pos:safePlacePoint(h.pos,P.ry);
    if(!clear)console.warn('No clear activation point:',h.id);
    const q=clear||h.pos;
    h.pos=q;
    const p=V3(q.x,groundY(q.x,q.z)+.04,q.z);
    const g=new GB();g.add('cyl24',0,.06,0,1.3,.06,1.3,'#ffd23f',{glow:1.4});g.add('cyl24',0,.09,0,1.1,.06,1.1,'#2a2d33');
    const m=g.mesh(MAT.vc,false);m.position.copy(p);W.city.add(m);h.disc=m;
    CARKEEP.push({x:q.x,z:q.z,r:2.2});
    KEEP.push({x:q.x,z:q.z,w:1.8,d:1.8,c:1,s:0});
  }
}
function initPlaces() {
  for (const h of HUBS) {
    const S = SITES[h.id]; if (!S) continue; const G = new T3.Group(); let P;
    if (S.shop) { const D = { ...SHOPDEF[h.id], menu: h.food, seed: h.id.length * 7 + h.id.charCodeAt(0) }, q = siteOnRoad(S.ll[0], S.ll[1], D.w, D.d, S.re), B = buildShop(G, D); P = { ...q, G, w: D.w, d: D.d, cols: B.cols, B, shop: 1 }; }
    else if (S.rink) { const g = new GB(); g.add('cyl24', 0, .06, 0, 4.3, .08, 7.9, '#d3ecf6', { glow: .12 }); g.add('torus', 0, .35, 0, 4.8, 8.5, 3, '#eef1f3', { rx: Math.PI / 2 }); g.add('torusT', 0, .75, 0, 4.8, 8.5, 2, '#c8202a', { rx: Math.PI / 2 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; g.cyl(Math.cos(a) * 5.4, 0, Math.sin(a) * 9.2, .05, 3.4, '#444'); g.sph(Math.cos(a) * 5.4, 3.5, Math.sin(a) * 9.2, .16, ['#ff6a6a', '#ffe27a', '#7affc4', '#7ac8ff'][i % 4], { glow: 5 }); } for (const [t, x, y] of [['L', -1.05, 3.1], ['O', 1.05, 3.1], ['V', -1.05, 1], ['E', 1.05, 1]]) neon(G, t, x, y, 11.9, 2, 2, '#fff', { bg: '#c8102e', glow: .45, ry: 0 }); g.bx(0, 0, 11.6, 4.4, 4.2, .5, '#8d1020'); G.add(g.mesh()); const sk = []; for (let i = 0; i < 6; i++) { const m = person({ hat: 'beanie', seed: i * 9 + 4, pose: i % 3 ? 'stand' : 'wave' }); G.add(m); sk.push(m); } P = { x: -28 * CityScale.factor, z: -3.6 * CityScale.factor, ry: -.166, G, w: 12, d: 24, off: 12, mark: [0, 9.9], rink: sk, cols: [[0, 0, 3.8, 6.7], [0, 11.6, 2.2, .3]] }; }
    else if (S.gate) { const r = ROADS.find(r => /North 10th/.test(r.n) && r.p.some(p => Math.abs(p[1] + 40) < 60)) || roadAt(...geoXZ(39.9537, -75.1566), 60).r, [ax, az] = geoXZ(39.9539, -75.1566); let bs = 0, bd = 1e9; for (let s = 0; s < r.len; s += 2) { const p = r.pos(s), d = Math.hypot(p.x - ax, p.z - az); if (d < bd) { bd = d; bs = s; } } const p = r.pos(bs), hw = r.w + 1; gateModel(G, hw); P = { x: p.x, z: p.z, ry: r.ang(bs), G, w: hw * 2 + 4, d: 3, off: 1.5, mark: [hw + 1.2, 3.4], cols: [[-hw, 0, .9, .9], [hw, 0, .9, .9]], nokeep: 1 }; }
    else if (S.esp) { const [x, z] = geoXZ(39.9685, -75.1727), ry = -.166, d = 31; const g = new GB(), s = '#8b8578'; for (const e of [-8, 8]) { g.bx(e, 0, -1.6, 5, 15, 5, s); for (let k = 0; k < 3; k++) g.bx(e - 1.8 + k * 1.8, 15, 1, 1, 1.2, .7, s); g.box(e, 9, 1, .5, 3, .1, '#ffcf70', { glow: -1.2 }); } g.bx(0, 0, -1.4, 4.6, 6, .3, '#17130f'); for (let i = 0; i < 6; i++) g.bx(-2 + i * .8, 0, -1.2, .1, 6, .1, '#0c0a08'); for (const e of [-4.4, 4.4]) { g.box(e, 7, -.4, 1, 1.1, 1, '#6d685c'); g.sph(e, 7.8, -.2, .5, '#6d685c'); for (const k of [-.16, .16]) g.sph(e + k, 7.9, .22, .08, '#ff3020', { glow: 5 }); } G.add(g.mesh()); P = { x: x + Math.sin(ry) * d, z: z + Math.cos(ry) * d, ry, G, w: 22, d: 4, mark: [0, 1.6], cols: [[-8, -1.6, 2.6, 2.6], [8, -1.6, 2.6, 2.6]] }; }
    else if (S.pier) { let [x, z] = geoXZ(39.9660, -75.1287), a = 0, bd = 1e9; for (let k = 0; k < 24; k++) { const q = k / 24 * TAU; for (let d = 4; d < 120; d += 4) if (isWater(x + Math.sin(q) * d, z + Math.cos(q) * d)) { if (d < bd) { bd = d; a = q; } break; } } x += Math.sin(a) * (bd - 5); z += Math.cos(a) * (bd - 5); const g = new GB(), L = 30; for (let i = 0; i < L * 2; i++) g.box(0, .52, -i * .5 + 2, 4.4, .12, .46, i % 2 ? '#a08058' : '#94744e'); for (let i = 0; i < 8; i++) for (const e of [-2.1, 2.1]) { g.cyl(e, -.4, -i * 4 + 1, .16, 2, '#5f4a38'); if (i < 7) g.rod(V3(e, 1.5, -i * 4 + 1), V3(e, 1.5, -i * 4 - 3), .05, '#8a6a48'); } g.bx(-7, 0, 7, 1.4, 1.6, 1.4, '#b5ab98'); g.bx(-7, 1.6, 7, .9, 3, .9, '#c9bfab'); g.pyr(-7, 4.6, 7, .45, .8, '#c9bfab'); for (let i = 0; i < 8; i++) for (const e of [-2.1, 2.1]) g.cyl(e, -9, -i * 4 + 1, .16, 9, '#5f4a38'); G.add(g.mesh()); P = { x, z, ry: a + Math.PI, G, w: 6, d: 2, mark: [0, -24], cols: [], nokeep: 1 }; const c = L2W(P, 0, -13); PIERS.push({ x: c.x, z: c.z, w: 2.2, d: 15.5, c: Math.cos(P.ry), s: Math.sin(P.ry), y: terr(x + Math.sin(P.ry), z + Math.cos(P.ry)) + .58 }); }
    else { const s = S.s || .8; let q; if (S.ex) { let [x, z] = geoXZ(S.ex[0], S.ex[1]); if (h.id === 'aquarium') { while (isWater(x - S.d - 2, z) || isWater(x, z)) x += 3; } q = { x, z, ry: S.ex[2] }; } else q = siteOnRoad(S.ll[0], S.ll[1], S.w, S.d, S.re); let sc = S.fz ? s : 1; const cols = k => LCOL[h.id] ? LCOL[h.id].map(c => [c[0] * k, (c[1] - (S.fz || 0)) * k, c[2] * k, c[3] * k]) : [[0, -S.d * .62, S.w * .44, S.d * .3]]; { let b = settle(q, cols(sc), S.ex); if (b.pen > 14 && S.fz) for (const k of [.85, .7]) { const t = settle(q, cols(sc * k), S.ex); if (t.pen < b.pen - 4) { b = t; b.k = k; } } q = b; sc *= b.k || 1; if (h.id === 'aquarium') q = Clear9.shift(q, S.w, S.d, 1); } const I = new T3.Group(), g = new GBs(); g.noRink = 1; const br = LAND._bridge; LAND._bridge = () => { }; LAND._ok = (x, z) => { const w = L2W(q, x * sc, (z - (S.fz || 0)) * sc), r = roadAt(w.x, w.z, 14); return !r || r.d > r.r.w + 1; }; if (h.id === 'tower') towerModel(g, I); else if (h.id === 'trucks') truckModel(g, I); else (LAND[h.id])(g, I); LAND._bridge = br; LAND._ok = null; I.add(g.mesh()); I.scale.setScalar(sc); I.position.z = S.fz ? -S.fz * sc : 0; G.add(I); P = { ...q, G, landmark: I, w: S.w, d: S.d, mark: [0, S.mk || -2.6], cols: cols(sc) }; const b = new GB(), pv = { rocky: 0, kop: '#55565a', franklin: '#6d8f4a', dino: '#6d8f4a', touch: '#6d8f4a', zoo: '#a89f8c' }[h.id]; if (pv !== 0) b.box(0, .03, -S.d / 2, S.w, .05, S.d, pv || '#a39c8f'); if (b.p.length) G.add(b.mesh()); }
    P.h = h; h.P = P; if (P.off === undefined) P.off = 0; const mk = P.mark || P.B.mark, m = L2W(P, mk[0], mk[1]); h.pos = m; if (P.B) h.pos = L2W(P, P.B.door[0], P.B.door[1]);
    if (!P.nokeep) { const o = P.off; if (o) { const kx = L2W(P, 0, 0); KEEP.push({ x: kx.x, z: kx.z, w: P.w / 2, d: P.d / 2, c: Math.cos(P.ry), s: Math.sin(P.ry) }); } } const dd = P.d; if (P.nokeep || P.off) P.d = .01; addPlace(P); P.d = dd;
    // people with something to say
    P.npcs = h.npc.map((t, i) => { const q = P.shop ? [[-3.4, 1.3], [-P.w / 2 - .6, 1.1], [P.w / 2 + .8, 1.2]][i] : P.mark && P.off ? [[3, 16], [-4, 15.6], [7, 15]][i] : h.id === 'fishing' ? [[1.4, -8], [-1.3, -17], [3, 6]][i] : [[-3.4, -1.3], [3.6, -1.6], [6.6, -.9]][i], m = person({ seed: h.id.charCodeAt(0) * 17 + i * 91, pose: i === 2 ? 'wave' : 'stand', hat: h.id === 'liberty' && i === 0 ? 'ben' : undefined }); m.position.set(q[0], h.id === 'fishing' && i < 2 ? .58 : .05, q[1]); m.rotation.y = i * 1.3 - .6; G.add(m); return { m, line: t, base: m.rotation.y }; });
  }
  for (const s of STORES) { const q = siteOnRoad(s.ll[0], s.ll[1], s.w, s.d, s.re), G = new T3.Group(), B = buildShop(G, { w: s.w, d: s.d, sign: s.name.toUpperCase(), neon: s.neon, trim: s.trim, up: 1, menu: s.menu || [], floor: ['#d8d2c4', '#6d6a62'], juke: false, tables: [], seed: s.id.length, deco(g, G, o) { s.sell.forEach((k, i) => { const x = -o.w / 2 + 1.5 + i * 2.1; g.bx(x, .05, -2.6, 1.3, .9, .9, '#8a6242'); storeProp(g, k, x, .95, -2.6); }); } }); addPlace({ ...q, G, w: s.w, d: s.d, cols: [...B.cols, ...s.sell.map((k, i) => [-s.w / 2 + 1.5 + i * 2.1, -2.6, .65, .45])], B, store: s, shop: 1, npcs: [] }); s.P = PLACES[PLACES.length - 1]; s.pos = L2W(s.P, B.door[0], B.door[1]); }
  for (const f of PLACEHOOK) f(); fixHubMarkers(); _keepH = null; initEnts(); if (typeof Inn === 'object') Inn.init();
}
function storeProp(g, k, x, y, z) { if (k === 'ammo') { for (let i = 0; i < 3; i++) g.bx(x - .3 + i * .3, y, z, .24, .2, .2, '#5a6a3a'); } else if (k === 'vest') { g.bx(x, y, z, .5, .6, .2, '#2b3340'); g.box(x, y + .3, z + .11, .4, .12, .03, '#3a4454'); } else if (typeof GUNM !== 'undefined' && GUNM[k]) { const b = g.base; g.base = new T3.Matrix4().makeRotationY(Math.PI / 2).setPosition(x + .2, y + .3, z); GUNM[k](g); g.base = b; } else if (k === 'shoes') for (const s of [-.15, .15]) { g.box(x + s, y + .08, z, .16, .14, .42, '#e0243a'); g.box(x + s, y + .02, z, .18, .05, .46, '#fff'); } else if (k === 'jacket') { g.bx(x, y, z, .6, .8, .22, '#0b6b4f'); g.box(x, y + .4, z + .12, .06, .7, .02, '#fff'); } else if (k === 'cooler') { g.bx(x, y, z, .7, .4, .45, '#c8202a'); g.bx(x, y + .4, z, .74, .1, .48, '#fff'); } else if (k === 'chair') { g.bx(x, y + .35, z, .5, .05, .5, '#3aa06a'); g.box(x, y + .7, z - .24, .5, .5, .05, '#3aa06a'); for (const a of [-.2, .2]) for (const b of [-.2, .2]) g.bx(x + a, y, z + b, .03, .36, .03, '#ccc'); } else if (k === 'whizgun') { g.cyl(x - .1, y + .1, z, .16, .45, '#ffb02a'); g.box(x + .2, y + .35, z, .6, .1, .1, '#c8ccd0'); } else if (k === 'foam') { g.bx(x, y, z, .4, .5, .14, '#0b6b4f'); g.bx(x + .08, y + .5, z, .13, .45, .12, '#0b6b4f'); } else if (k === 'helmet') g.dome(x, y + .05, z, .25, '#2f6fd0'); else if (k === 'bike') { for (const s of [-.4, .4]) g.add('torusT', x + s, y + .3, z, .28, .28, .4, '#222'); g.rod(V3(x - .4, y + .3, z), V3(x + .1, y + .6, z), .03, '#e0243a'); g.rod(V3(x + .4, y + .3, z), V3(x + .3, y + .75, z), .03, '#e0243a'); } else if (k === 'car') { g.bx(x, y, z, .7, .16, .3, '#b9bec2'); g.bx(x, y + .16, z, .36, .13, .27, '#33383f'); } else if (k === 'tote') g.bx(x, y, z, .5, .45, .2, '#f26a1b'); else g.bx(x, y, z, .5, .22, .2, '#24272c'); }
/* wide-open models rebuilt from the street photos */
function towerModel(g, G) { const s = '#d2c3a0', gr = '#4f8f7a'; g.bx(-2, 0, -10, 21, 10, 15, s); g.add('cyl24', 8.4, 5, -6.4, 4.6, 10, 4.6, s); for (const y of [4.6, 9.4]) { g.bx(-2, y, -10, 21.4, .4, 15.4, '#e4d8ba'); g.add('cyl24', 8.4, y + .2, -6.4, 4.9, .4, 4.9, '#e4d8ba'); } for (let i = 0; i < 7; i++) for (const y of [5.4, 7.5]) g.box(-10.4 + i * 2.5, y + .7, -2.44, 1.2, 1.5, .1, '#4c5a66', { glow: -1.55 }); g.cyl(8.4, 10, -6.4, 2.7, 1.2, '#e4d8ba', { hi: 1 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.cyl(8.4 + Math.cos(a) * 2, 11.2, -6.4 + Math.sin(a) * 2, .28, 3.6, gr); } g.cyl(8.4, 14.8, -6.4, 2.6, .7, gr, { hi: 1 }); g.dome(8.4, 15.5, -6.4, 2.1, gr, { sy: .6 }); for (let k = 0; k < 9; k++) { const w = .9 - k * .07; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.bx(8.4 + i * w, 16.4 + k, -6.4 + j * w, .1, 1.05, .1, '#8d1f22'); g.box(8.4, 16.9 + k, -6.4, w * 2, .08, w * 2, '#8d1f22'); } g.sph(8.4, 26, -6.4, .7, '#ff5a3a', { glow: 3 }); 'TOWER'.split('').forEach((c, i) => { const p = neon(G, c, 8.4, 23.8 - i * 1.65, -4.9, 1.5, 1.6, '#ff3b30', { bg: '#5a0f12' }); }); g.add('cyl24', 8.4, 3.7, -6.4, 6.6, 1.1, 6.6, '#f4efe0', { glow: .2 }); for (let i = 0; i < 26; i++) { const a = -.6 + i / 25 * 3.1; g.sph(8.4 + Math.sin(a) * 6.6, 3.1, -6.4 + Math.cos(a) * 6.6, .1, '#ffe9a0', { glow: 5 }); } neon(G, 'tower', 5.6, 4.7, .4, 5.4, 1.3, '#ff3b30', { ry: -.1, bg: '#f4efe0', ink: '#c8202a', glow: .8 }); neon(G, 'TONIGHT: YOU, APPARENTLY', 4.6, 3.65, .55, 7, .7, '#8a8f96', { bg: '#fbf8ee', ink: '#14161a', glow: .6 }); for (let i = 0; i < 3; i++) g.bx(5.6 + i * 1.7, .05, -1.9, 1.2, 2.5, .2, '#33201a'); for (let i = 0; i < 4; i++) { g.bx(-10.4 + i * 3.2, .3, -2.45, 2.6, 2.6, .12, '#cfe0e6', { glow: .35 }); } }
function truckModel(g, G) { ['#e0243a', '#f5c800', '#1e8f6b', '#2f6fd0', '#f26a1b'].forEach((c, i) => { const x = -13.4 + i * 6.7, z = -6.2; g.bx(x, .5, z, 5.2, 2.6, 2.5, c); g.bx(x + 3, .5, z, 1.1, 1.8, 2.3, c); g.box(x + 3.57, 1.8, z, .05, .7, 2, '#20303a'); g.box(x - .3, 1.95, z + 1.27, 3, 1, .05, '#fff0cc', { glow: 1.1 }); g.box(x - .3, 2.75, z + 1.95, 3.4, .06, 1.4, '#f7f2e2', { rx: .22 }); g.box(x - .3, 1.4, z + 1.45, 3.1, .06, .4, '#d9dde0'); for (const w of [-1.7, 2]) g.add('cyl', x + w, .45, z + 1.15, .45, .26, .45, '#151515', { rx: Math.PI / 2 }); neon(G, ['HALAL', 'TACOS', 'BUBBLE TEA', 'BREAKFAST', 'CREPES'][i], x - .3, 3.4, z + 1.3, 3.2, .6, c, { glow: .9 }); ['platter', 'hoagie', 'drink', 'porkroll', 'cake'].slice(i, i + 1).forEach(k => { const m = foodMesh(k, 1.2); m.position.set(x - 1, 1.44, z + 1.45); G.add(m); }); const p = person({ seed: i * 31, hat: 'cap' }); p.position.set(x + .3, .55, z + .5); G.add(p); if (i % 2) { const q = person({ seed: i * 53 }); q.position.set(x - .4, .05, z + 2.8); q.rotation.y = Math.PI; G.add(q); } }); for (const x of [-9, 0, 9]) { g.bx(x, .05, -1.9, 1.8, .7, .8, '#8a6242'); } }
function gateModel(G, hw) { const g = new GB(), m = '#7a2430', bl = '#4f7f93', tl = '#b5623a', st = '#a7a59c'; for (const x of [-hw, hw]) { g.bx(x, 0, 0, 1.7, 1.7, 1.7, st); g.bx(x, 1.7, 0, 1.3, .3, 1.3, st); g.cyl(x, 2, 0, .42, 6, m); } g.box(0, 7, 0, hw * 2 + 2, .9, .7, bl); g.box(0, 7, .37, hw * 2 + 1, .5, .04, '#d8b04a', { glow: .15 }); g.box(0, 8.9, 0, hw * 1.35, 2.4, .5, bl); for (const s of [-1, 1]) { g.box(s * hw * .92, 8.4, 0, 2, 1.5, .5, bl); } const rf = (x, y, w, d) => { g.bx(x, y, 0, w, .28, d, '#8a3f2a'); g.gable(x, y + .25, 0, d + .3, 1.15, w + .4, tl, { ry: Math.PI / 2 }); for (let i = 0; i < w * 1.6; i++) g.box(x - w / 2 + i / 1.6, y + .1, d / 2 + .05, .2, .26, .2, '#e0b04a'); for (const s of [-1, 1]) { g.box(x + s * (w / 2 + .3), y + .62, 0, 1.1, .2, d, tl, { rz: s * .55 }); } }; rf(0, 10.2, hw * 1.5, 2.6); for (const s of [-1, 1]) rf(s * hw * .98, 9.2, 3.4, 2.2); for (let i = 0; i < 10; i++) for (const y of [7.7, 9.8]) g.box(-hw * .6 + i * hw * .133, y, 0, .3, .4, 1.1, i % 2 ? '#3f8f6a' : '#c8402a'); neon(G, '費城華埠', 0, 8.95, .3, 4.6, 1.5, '#d8b04a', { bg: '#7a2430', ink: '#ffe9a0', glow: .5 }); neon(G, '費城華埠', 0, 8.95, -.3, 4.6, 1.5, '#d8b04a', { bg: '#7a2430', ink: '#ffe9a0', glow: .5, ry: Math.PI }); for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) g.add('sph', -hw + (i + .5) * hw / 3, 6 - Math.sin((i + .5) / 6 * Math.PI) * .5, 6 + k * 7, .28, .24, .28, '#c8202a', { glow: 2 }); G.add(g.mesh()); }
const LCOL = { tower: [[-2, -10.4, 10.5, 7.8], [8.4, -6.6, 4.4, 4.4]], trucks: [[0, -6.3, 17, 1.4]], rocky: [[0, -72, 46, 20], [-32, -50, 10.6, 5.4], [32, -50, 10.6, 5.4], [-20.5, -46, 3, 16], [20.5, -46, 3, 16]], rtm: [[0, -44, 23, 9.6], [-13.5, -29.5, 2.7, 1], [-4.5, -29.5, 2.7, 1], [4.5, -29.5, 2.7, 1], [13.5, -29.5, 2.7, 1]], liberty: [[0, -46, 17, 8], [-27, -44, 6, 4.6], [27, -44, 6, 4.6], [8, -26, 2.2, 1.2]], harbor: [[12, -31.6, 5, 1.6], [-22, -48, 10, 4]], temple: [[0, -50, 27, 12.2], [-9, -26, .3, .3], [9, -26, .3, .3]], kimmel: [[16, -46, 12, 10], [-16, -50, 15, 13]], magic: [[0, -40, 22, 5.2], [-16, -27, .7, .7], [-8, -27, .7, .7], [8, -27, .7, .7], [16, -27, .7, .7]], stadium: [[0, -34, 11, 3.4]], touch: [[0, -52, 35, 11], [0, -44, 10, 6], [0, -26, 10, 1.2]], zoo: [[-9, -30, 3, 2.6], [9, -30, 3, 2.6], [17, -42, 1.5, 2.4]], franklin: [[0, -34, 8, 8], [20, -36, 6.6, 6.6], [-16, -27, 3.8, 1.3]], aquarium: [[0, -44, 22, 9.4]], dino: [[0, -34, 4, 2.6], [-18, -40, 6, 5], [18, -40, 5, 5]], kop: [[0, -50, 45, 13], [0, -36, 12, 3]] };

/* ---------------- station entrances, bus stops, docks, share cars ---------------- */
/* a stop stands on the pavement: slide it along the kerb until it is clear of every cross street. plain: only the first, close look */
function stopPos(st, dir, plain) {
  const l = st.line, yb = l.y(st.s); let b = null, bc = 1e9, pickOne = (p, c) => { const o = roadAt(p.x, p.z, 16); if (o && o.d < o.r.w + .5) c += 20 + o.r.w - o.d; else if (o) { const x = roadAt(p.x, p.z, 16, o.r.i); if (x && x.d < x.r.w + .5) c += 20; } if (isWater(p.x, p.z)) c += 30; if (overCut(p.x, p.z, .8)) c += 25; const t = nearTrack(p.x, p.z, 5); if (t && t.y > -3 && t.y < 3 && t.d < 3.4 && l.kind !== 'tram') c += 8; if (c < bc) { bc = c; b = p; } };
  const look = (us, es) => { for (const u of us) { const s = clamp(st.s + u, 0, l.len), a = l.pos(s), t = l.tan(s); let q = roadAt(a.x, a.z, 14); const par = q => { const n = q.r.ang(q.s); return Math.sin(n) * t.x + Math.cos(n) * t.z; }; if (q && Math.abs(par(q)) < .8) { const o = roadAt(a.x, a.z, 14, q.r.i); if (o && Math.abs(par(o)) >= .8) q = o; }
    for (const e of es) { pickOne(l.pos(s, dir * ((q ? q.r.w : 4.5) + e)), Math.abs(u) * .2 + e * .4 + .5); if (q && Math.abs(par(q)) >= .8) for (const sd of [-1, 1]) { const p = q.r.pos(q.s, sd * (q.r.w + e)), r = l.pos(s, dir); if ((p.x - a.x) * (r.x - a.x) + (p.z - a.z) * (r.z - a.z) > 0) pickOne(p, Math.abs(u) * .2 + e * .4); } } } };
  const near = [0, 3, -3, 6, -6, 9, -9, 12, -12, 15, -15]; look(near, [1, 1.7]);
  /* If the best of those is in the middle of a roadway, or up on the road above or down in the cut below the one the bus is on, look further back from the kerb and further along */
  const inRoad = (p, m) => onRoadway(p.x, p.z, yb, m), level = p => Math.abs(groundY(p.x, p.z, yb + .5) - yb) < 1.5;
  if (!plain && (inRoad(b, -.4) || !level(b))) { const q = b; b = null; bc = 1e9; pickOne = (p, c) => { if (c < bc && !inRoad(p, .3) && level(p) && !isWater(p.x, p.z) && !overCut(p.x, p.z, .8)) { bc = c; b = p; } }; const far = [18, -18, 21, -21, 25, -25, 30, -30, 35, -35, 40, -40], kerb = [1, 1.7, 2.4], back = [3.2, 5, 7, 9, 11, 13, 14.5, 16, 17.5, 19.5, 21.5]; look(near, [...kerb, ...back]); look(far, kerb); if (!b) look(far, back); b = b || q; }
  return b;
}
/* the way in from the street: a staircase or lift for a station, poles for a kerbside stop. Also used for lines the player builds */
function entFor(st) {
  const hit = (x, z) => { const q = roadAt(x, z, 60); if (!q) return null; const r = q.r, s0 = q.s; let b = null, bc = 1e9; for (let k = 0; k < 14; k++) for (const u of k ? [-1, 1] : [1]) for (const sd of [q.sd, -q.sd]) { const s = s0 + u * k * 4; if (s < 4 || s > r.len - 4 || r.c === 0) continue; const p = r.pos(s, sd * (r.w + 1.35)), o = roadAt(p.x, p.z, 10, r.i); let c = k * 2 + (sd !== q.sd ? 1 : 0); if (o && o.d < o.r.w + 2.5) c += 30; if (isWater(p.x, p.z)) c += 60; if (overCut(p.x, p.z, 2)) c += 50; if (inTheWay(p.x, p.z, .6, 0)) c += 45; for (const e of ENTS) if (Math.hypot(e.x - p.x, e.z - p.z) < 6) c += 40; if (c < bc) { bc = c; b = { x: p.x, z: p.z, ry: r.ang(s), sd }; } } return b; }; const o = st.under ? 0 : st.eo || 12, a = st.line.pos(st.s, o), e = hit(a.x, a.z) || { x: st.x + 12, z: st.z, ry: 0, sd: 1 }; Object.assign(e, { st }); st.ent = e; ENTS.push(e);
}
function adjustCurbStation(st) {
  const badStop = st => [1, -1].some(d => { const p = stopPos(st, d, 1); return cutAt(p.x, p.z, .8) || isWater(p.x, p.z); }); if (badStop(st)) { const s0 = st.s; for (let k = 1; k < 40; k++) { let ok = 0; for (const u of [1, -1]) { st.s = clamp(s0 + u * k * 8, 6, st.line.len - 6); if (!badStop(st)) { ok = 1; break; } } if (ok) break; st.s = s0; } const p = st.line.pos(st.s); st.x = p.x; st.z = p.z; }
}
function curbFor(st) {
  if (!st.sourceCurb) adjustCurbStation(st);
  { const at = d => { let q = stopPos(st, d); for (let k = 5; k < 46 && inTheWay(q.x, q.z, 0, -1); k += 5) for (const u of [k, -k]) { const t = stopPos(Object.assign(Object.create(Object.getPrototypeOf(st)), st, { s: clamp(st.s + u, 0, st.line.len) }), d); if (!inTheWay(t.x, t.z, 0, -1)) { q = t; break; } } return q; }; st.sp = [at(1), at(-1)]; st.ent = { x: st.sp[0].x, z: st.sp[0].z, ry: 0, st }; }
}
// A shared pole can fall behind a route origin. Find a reachable terminal
// kerb on this leg without moving the other routes or changing the timetable.
function terminalPole(st) {
  const l = st.line;
  if (l.kind !== 'bus' && l.kind !== 'tless') return;
  const inward = st.i === 0 ? 1 : st.i === l.st.length-1 ? -1 : 0;
  if (!inward || !st.sp || !l.st[st.i+inward]) return;
  for (const d of [inward,-inward]) {
    const key = d > 0 ? 'forwardDock' : 'reverseDock';
    Hail.dock(st,d);
    if (st[key].miss < 2) continue;
    const index = d > 0 ? 0 : 1;
    for (const offset of [10,18,26,34,6,14,22,30,38,42]) {
      const s = st.s+inward*offset;
      if ((l.st[st.i+inward].s-s)*inward < offset) continue;
      const p = stopPos({...st,s},d);
      if (inTheWay(p.x,p.z,0,-1) || isWater(p.x,p.z) || overCut(p.x,p.z,.8) || onRoadway(p.x,p.z,l.y(s),.25)) continue;
      const candidate = {...st,sp:st.sp.slice()};
      candidate.sp[index] = p;
      Hail.dock(candidate,d);
      if (candidate[key].miss >= 2) continue;
      if (st.twin && d === inward) {
        st.twin.co = st.twin.co.filter(line => line !== l);
        st.twin = null;
      }
      st.sp = candidate.sp;
      st.ent = {x:st.sp[0].x,z:st.sp[0].z,ry:0,st};
      break;
    }
  }
}
/* How far a pole is from the bus that calls there, and how much higher or lower its pavement is.
   A road with several carriageways can leave the pole on the far side of one the bus never uses. */
function poleGap(st, d, p = Hail.pole(st,d), at = Hail.dock(st,d)) {
  const l = st.line, c = V3();
  let gap = 1e9, s = at;
  for (let u=Math.max(0,at-14); u<=Math.min(l.len,at+14); u+=1) {
    l.pos(u,d*l.off(u),c);
    const q = Math.hypot(c.x-p.x,c.z-p.z);
    if (q < gap) { gap = q; s = u; }
  }
  return { gap, rise: groundY(p.x,p.z,l.y(s)+.5)-l.y(s) };
}
const poleBad = q => q.gap > 11 || q.gap < 1.75 || Math.abs(q.rise) > 1.5;
// Bring such a pole to ground beside the bus: further along, or on the strip between the carriageways.
function closerPole(st) {
  const l = st.line;
  if (l.kind !== 'bus' && l.kind !== 'tless' || !st.sp) return;
  for (const d of [1,-1]) {
    const index = d > 0 ? 0 : 1, key = d > 0 ? 'forwardDock' : 'reverseDock';
    if (!poleBad(poleGap(st,d)) && !(st[key].miss >= 2)) continue;
    const room = side => l.st[st.i+side] ? Math.abs(l.st[st.i+side].s-st.s)*.4 : 1e9;
    let best = null, cost = 1e9;
    for (let k=0; k<=66; k+=3) for (const u of k ? [k,-k] : [0]) {
      const s = st.s+u;
      if (k*.12 >= cost || s < 6 || s > l.len-6 || k > room(Math.sign(u)||1)) continue;
      const spots = [stopPos({...st,s},d)];
      for (const e of [2.6,3.2,4,5,6,7,7.6,8.2,9]) spots.push(l.pos(s,d*(l.off(s)+e)));
      for (const p of spots) {
        if (inTheWay(p.x,p.z,0,-1) || isWater(p.x,p.z) || overCut(p.x,p.z,.8) || onRoadway(p.x,p.z,l.y(s),.3)) continue;
        const q = poleGap(st,d,p,s);
        const c = k*.12+Math.max(0,q.gap-4)*.5;
        if (poleBad(q) || q.gap < 2.2 || c >= cost) continue;
        const trial = {...st,sp:st.sp.slice()};
        trial.sp[index] = p;
        trial[key] = null;
        Hail.dock(trial,d);
        if (trial[key].miss >= 2 || poleBad(poleGap(trial,d))) continue;
        best = p; cost = c;
      }
    }
    if (!best) continue;
    if (st.twin) { st.twin.co = st.twin.co.filter(line => line !== l); st.twin = null; }
    st.sp = st.sp.slice();
    st.sp[index] = best;
    st.ent = {x:st.sp[0].x,z:st.sp[0].z,ry:0,st};
  }
}
function initEnts() {
  for (const st of STOPS) if (!st.curb && !st.closed) entFor(st);
  // Resolve each pole before later routes copy its coordinates in Bus8.
  for (const st of STOPS) if (st.curb) {
    curbFor(st);
    terminalPole(st);
    closerPole(st);
  }
  const near = (a, x, z, r) => a.some(q => Math.hypot(q.x - x, q.z - z) < r); const dock = (x, z) => { if (near(DOCKS, x, z, 60)) return; const q = roadAt(x, z, 50); if (!q || !q.r.c) return; const r = q.r, base = q.s, sd0 = q.sd; for (let k = 2; k < 12; k++) for (const u of [-1, 1]) { const s = base + u * k * 3.2; if (s < 5 || s > r.len - 5) continue; const p = r.pos(s, sd0 * (r.w + .75)), o = roadAt(p.x, p.z, 10, r.i); if (o && o.d < o.r.w + 3 || isWater(p.x, p.z) || near(ENTS, p.x, p.z, 5)) continue; DOCKS.push({ x: p.x, z: p.z, ry: r.ang(s) + Math.PI / 2, a: r.ang(s) }); return; } };
  for (const h of HUBS) if (h.pos) dock(h.pos.x, h.pos.z); for (const e of ENTS) if (/^(L|B|P|M|NOR|PAO)$/.test(e.st.line.id)) dock(e.x, e.z);
  for (const [la, lo] of [[39.9605, -75.2570], [39.9470, -75.1690], [39.9330, -75.1560], [39.9690, -75.1360], [40.0100, -75.1500], [39.9490, -75.2050], [40.0250, -75.2235], [39.9660, -75.1760], [39.9200, -75.1700], [40.0230, -75.0790], [39.9795, -75.3040], [39.9800, -75.3550], [40.0215, -75.3150], [39.9430, -75.1210], [39.9000, -75.0360], [40.1130, -75.3430], [39.9900, -75.2490]]) { const [x, z] = geoXZ(la, lo), q = roadAt(x, z, 80); if (!q || !q.r.c) continue; const p = q.r.pos(q.s, q.sd * (q.r.w - 1.05)); SHARES.push({ x: p.x, z: p.z, h: q.r.ang(q.s) + (q.sd > 0 ? 0 : Math.PI) }); CARKEEP.push(p); }
  for (const [n, la, lo] of LAYOVER) { const [x, z] = geoXZ(la, lo); let b = null, bc = 1e9; for (const r of ROADS) { if (!r.c || r.gone || r.c > 4 || r.bfb || r.len < 34 || r.w < 3.4) continue; const a = r.pos(r.len / 2); if (Math.hypot(a.x - x, a.z - z) > r.len / 2 + 140) continue; for (let s = 12; s < r.len - 12; s += 6) for (const sd of [-1, 1]) { const p = r.pos(s, sd * (r.w - 1.55)), d = Math.hypot(p.x - x, p.z - z); if (d > bc || d > 140) continue; let ok = Math.abs(angDiff(r.ang(s - 8), r.ang(s + 8))) < .06 && !isWater(p.x, p.z) && !SHARES.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 12); for (const u of [-9, 0, 9]) { if (!ok) break; const q = r.pos(s + u, sd * (r.w - 1.55)), o = roadAt(q.x, q.z, 12, r.i), t = nearTrack(q.x, q.z, 6); if (o && o.d < o.r.w + 1.5 || t && t.y > -3 && t.d < 5.5) ok = false; } if (ok) { bc = d; b = { x: p.x, z: p.z, h: r.ang(s) + (sd > 0 ? 0 : Math.PI), at: n }; } } } if (!b) { console.warn('no layover at ' + n); continue; } let l = null, ld = 1e9; for (const st of STOPS) if (st.line.kind === 'bus') { const d = Math.hypot(st.x - b.x, st.z - b.z) + (SHARES.some(q => q.line === st.line) ? 400 : 0); if (d < ld) { ld = d; l = st.line; } } b.line = l; SHARES.push(b); const f = V3(Math.sin(b.h), 0, Math.cos(b.h)); for (const u of [-5, 0, 5]) CARKEEP.push({ x: b.x + f.x * u, z: b.z + f.z * u, r: 5.5 }); }
}
const Near = { m: new Map() };
/* solid parts of a kerbside model: [x, z, half width, half depth] in the model's own space */
const nearCols = (o, list) => list.map(([x, z, w, d]) => { const c = Math.cos(o.ry), s = Math.sin(o.ry); return addCol(o.x + x * c + z * s, o.z - x * s + z * c, w, d, o.ry, 'near'); });
function entModel(e) { const st = e.st, l = st.line, G = new T3.Group(), g = new GB(), c = l.color, up = !st.under, name = st.name, ey = groundY(e.x, e.z), rise = l.y(st.s) - ey; G.position.set(e.x, ey, e.z); G.rotation.y = e.ry; const ox = e.sd * 1.1; if (l.kind === 'sky' || l.kind === 'bullet') liftTower(g, e, st, rise, G); else if (up && rise > -2) { const y = rise; g.bx(0, -.4, 0, 1.9, .52, 3.4, '#8f887c'); if (y > 3) { const n = 14; for (let i = 0; i < n; i++) g.box(0, .3 + i * (y - .3) / n, 1.4 + i * .42, 1.5, .1, .44, '#6d7a7c'); for (const s of [-.8, .8]) g.rod(V3(s, 1.2, 1.2), V3(s, y + .9, 1.4 + n * .42), .05, '#3f4c4e'); for (let i = 0; i < 3; i++) g.bx(-.8 + (i % 2) * 1.6, 0, 3.4 + i * 1.6, .16, 1.6 + i * 1.9, .16, '#4c5a5e'); g.box(0, y + .1, 1.4 + n * .42 + 1, 1.8, .16, 2.2, '#6d7a7c'); } } else { for (const s of [-1, 1]) { g.box(s * .95, .55, 1.6, .09, 1.1, 4, '#33383b'); g.box(s * .95, 1.12, 1.6, .13, .07, 4.1, c); } g.box(0, .55, 3.6, 1.9, 1.1, .09, '#33383b'); g.box(0, .07, 1.6, 1.8, .03, 3.9, '#0c0d10'); for (let i = 0; i < 6; i++) g.box(0, .085 - i * .004, .1 + i * .5, 1.75, .02, .1, '#6d6a62'); } g.bx(-1.15, 0, -.7, .16, 3.3, .16, '#14161a'); g.sph(-1.15, 3.4, -.7, .22, c, { glow: 1.6 }); for (const r of [0, Math.PI]) { const p = panel(signTex(name, { badge: l.id === 'P' ? 'P' : l.kind === 'rail' ? '' : l.id, color: c, badgeInk: l.ink, bar: true }), 2.7, .5, .7); p.position.set(-.1, 2.75, -.7 + (r ? -.1 : .1)); p.rotation.y = r; G.add(p); } g.box(-.1, 2.75, -.7, 2.8, .58, .14, '#14161a'); G.add(g.mesh()); G.userData.col = nearCols(e, l.kind === 'sky' || l.kind === 'bullet' ? [[-1.15, -.7, .1, .1], [0, 2.7, 1.35, 1.35]] : up && rise > -2 ? (rise > 3 ? [[-1.15, -.7, .1, .1], [0, 2.6, .82, 1.4], [-.8, 5, .1, .1], [-.8, 6.6, .1, .1], [.8, 5, .1, .1]] : [[-1.15, -.7, .1, .1]]) : [[-1.15, -.7, .1, .1], [0, 2.15, 1.02, 1.52], [-.95, .1, .06, .55], [.95, .1, .06, .55]]); return G; }
/* is this point on a roadway at about height y? */
function onRoadway(x, z, y, pad = 0) { let hit = false; Knit.near(-1, x, z, 14, (r, d, s) => { if (!hit && !r.gone && d < r.w + pad && r.kd(s) !== 2 && Math.abs((r.lifted(s) ? surfY(r, s, x, z) : terr(x, z)) - y) < 2) hit = true; }); return hit; }
/* where the shelter of a stop fits: beside the pole, before or after it, or a step further back, with its whole roof off every roadway, on level ground, clear of tracks, walls and passing buses.
   ry is the way the street runs, s the side. [how far back, how far along, how much higher], or null for a stop that has only its pole */
function shelterSpot(p, ry, s, y) {
  const c = Math.cos(ry), n = Math.sin(ry), at = (x, z) => [p.x - s * x * c + z * n, p.z + s * x * n + z * c];
  const bad = (x, z, g) => { const [X, Z] = at(x, z), t = nearTrack(X, Z, 5), o = solidAt(X, Z, 0); return onRoadway(X, Z, g, .1) || isWater(X, Z) || overCut(X, Z, .3) || Math.abs(groundY(X, Z, g + .5) - g) > .3 || t && t.d < 2.4 && Math.abs(t.y - g) < 3 || o && o.tag !== 'prop'; };
  for (const back of [0, .5, 1, 1.6]) for (const z of [3.2, -3.2, 5, -5, 7, -7]) {
    const [X, Z] = at(.75 + back, z), g = groundY(X, Z, y + .5); if (Math.abs(g - y) > 1) continue;
    if ([-1.7, 0, 1.7].some(d => Route.hit(...at(.75 + back, z + d), .5)) || [.05, .75, 1.4].some(x => [-1.65, -.8, 0, .8, 1.65].some(d => bad(x + back, z + d, g)))) continue;
    return [back, z, g - y];
  } return null;
}
/* A stop without a shelter gets a bench where one fits, under the same rules. */
function benchSpot(p, ry, s, y) {
  const c = Math.cos(ry), n = Math.sin(ry), at = (x, z) => [p.x - s * x * c + z * n, p.z + s * x * n + z * c];
  for (const back of [.75, 1.2, .4, 1.7]) for (const z of [1.7, -1.7, 2.6, -2.6, 3.6, -3.6]) {
    const [X, Z] = at(back, z), g = groundY(X, Z, y + .5); if (Math.abs(g - y) > .6) continue;
    if ([-.95, 0, .95].every(d => !Route.hit(...at(back - .3, z + d), .3) && [-.55, 0, .25].every(x => { const [u, v] = at(back + x, z + d), t = nearTrack(u, v, 5); return !onRoadway(u, v, g, .1) && !isWater(u, v) && !overCut(u, v, .3) && Math.abs(groundY(u, v, g + .5) - g) < .2 && !(t && t.d < 2.4 && Math.abs(t.y - g) < 3) && !solidAt(u, v, .1); }))) return [back, z, g - y];
  } return null;
}
function stopModel(st) {
  const G = new T3.Group(), l = st.line;
  st.sp.forEach((p, i) => {
    if (!p) return; const dir = i ? -1 : 1; if (!l.st[st.i + dir]) return;
    const f = Hail.dock(st, dir), yb = l.y(f) + .5, y = groundY(p.x, p.z, yb);
    if (Route.hit(p.x, p.z, -.1)) { /* the pole steps back from the kerb where another bus swings over it */ const o = l.pos(st.s, 0), a = Math.atan2(p.x - o.x, p.z - o.z); for (let k = .4; k < 3.4; k += .4) { const x = p.x + Math.sin(a) * k, z = p.z + Math.cos(a) * k; if (!Route.hit(x, z, 0) && !solidAt(x, z, .3) && !onRoadway(x, z, y)) { p = { x, z }; break; } } }
    /* it faces along the street it stands on */ const a = l.tan(f), al = q => q && Math.sin(q.r.ang(q.s)) * a.x + Math.cos(q.r.ang(q.s)) * a.z, q0 = roadAt(p.x, p.z, 8), q = q0 && Math.abs(al(q0)) < .7 ? roadAt(p.x, p.z, 8, q0.r.i) : q0, ry = q && Math.abs(al(q)) >= .7 ? q.r.ang(q.s) + (al(q) < 0 ? Math.PI : 0) : Math.atan2(a.x, a.z);
    const g = new GB(), I = new T3.Group(), cs = [[0, 0, .07, .07]], s = dir; I.position.set(p.x, groundY(p.x, p.z, yb), p.z); I.rotation.y = ry;
    g.bx(0, 0, 0, .09, 2.9, .09, '#2b2e33'); const t = panel(signTex(bul(l), { bg: l.color, ink: l.ink, center: true, w: 128, h: 96 }), .62, .46, .5, { double: true }); t.position.set(-.36, 2.6, 0); I.add(t);
    (st.co || []).slice(1, 6).forEach((o, n) => { const t = panel(signTex(bul(o), { bg: o.color, ink: o.ink, center: true, w: 128, h: 64 }), .5, .25, .4, { double: true }); t.position.set(-.36, 2.22 - n * .27, 0); I.add(t); });
    /* three places to sit, facing the road */ const seat = (x, z, y, gap) => { const c = Math.cos(ry), n = Math.sin(ry); for (const k of [0, 1, -1]) (G.userData.seats = G.userData.seats || []).push({ x: I.position.x + x * c + (z + k * gap) * n, z: I.position.z - x * n + (z + k * gap) * c, y: I.position.y + y + .07, a: Math.atan2(s * c, -s * n) }); };
    const S = st.g % 2 === 0 && !solidAt(p.x, p.z, 1.5) && shelterSpot(p, ry, s, I.position.y);
    if (S) { const [back, z, y] = S, x = -s * (.75 + back); g.box(x - s * .5, y + 1.25, z, .06, 2.1, 3, '#9fc4cf'); g.box(x + s * .05, y + 2.35, z, 1.3, .1, 3.3, '#33383b'); for (const d of [-1.5, 1.5]) g.bx(x - s * .5, y, z + d, .09, 2.35, .09, '#33383b'); g.box(x - s * .2, y + .5, z, .4, .07, 2.2, '#8a6242'); cs.push([x - s * .36, z, .3, 1.55]); seat(x - s * .2, z, y, .7); }
    else { const B = benchSpot(p, ry, s, I.position.y); if (B) { const [back, z, y] = B, x = -s * back; g.box(x, y + .5, z, .4, .06, 1.9, '#8a6242'); g.box(x - s * .22, y + .82, z, .05, .3, 1.9, '#8a6242'); for (const d of [-.8, .8]) { g.bx(x, y, z + d, .34, .48, .06, '#33383b'); g.bx(x - s * .23, y + .4, z + d, .05, .55, .06, '#33383b'); } cs.push([x - s * .06, z, .24, .97]); seat(x, z, y, .62); } }
    I.add(g.mesh()); G.add(I); (G.userData.col = G.userData.col || []).push(...nearCols({ x: p.x, z: p.z, ry }, cs));
  }); return G;
}
const bikeGeoOf = {}; function bikeMesh(col = '#1a6fc4') { let q = bikeGeoOf[col]; if (!q) { const g = new GB(), k = '#1c1d20'; for (const z of [-.55, .55]) { g.add('torusT', 0, .34, z, .32, .32, .5, k, { ry: Math.PI / 2 }); for (let i = 0; i < 4; i++) g.rod(V3(0, .34 + Math.cos(i * .785) * .3, z + Math.sin(i * .785) * .3), V3(0, .34 - Math.cos(i * .785) * .3, z - Math.sin(i * .785) * .3), .007, '#aaa'); g.add('torusT', 0, .36, z, .36, .36, .35, col, { ry: Math.PI / 2 }); } const P = (a, b, r = .035, c = col) => g.rod(V3(...a), V3(...b), r, c); P([0, .34, .55], [0, .4, 0]); P([0, .4, 0], [0, .92, -.42]); P([0, .4, 0], [0, .88, .28]); P([0, .8, .24], [0, .5, -.45]); P([0, .34, .55], [0, .8, .24], .02); P([0, .34, -.55], [0, 1.05, -.38], .03, '#c8ccd0'); P([-.3, 1.08, -.36], [.3, 1.08, -.36], .022, k); for (const s of [-1, 1]) g.sph(s * .3, 1.08, -.33, .035, k); g.box(0, .92, .28, .16, .06, .28, k); g.bx(0, .82, -.62, .36, .22, .26, '#33383f'); g.box(0, .95, -.78, .1, .08, .05, '#fff4d8', { glow: -4 }); g.box(0, .7, .92, .1, .07, .04, '#ff2a1a', { glow: -3 }); g.add('cyl', .06, .4, 0, .1, .02, .1, '#888', { rz: Math.PI / 2 }); q = bikeGeoOf[col] = g.geo(); q.userData.shared = true; } const m = new T3.Mesh(q, MAT.vc); m.castShadow = true; return m; }
function dockModel(d) { const G = new T3.Group(), g = new GB(); seatOn(G, d.x, d.z, d.ry, 0, 4); g.bx(-2, -.2, 0, .5, 1.6, .16, '#1a6fc4'); g.box(-2, 1.25, .09, .36, .5, .02, '#eaf4ff', { glow: .7 }); d.b = []; for (let i = 0; i < 4; i++) { const x = -1 + i * .8; g.bx(x, 0, -.35, .16, .75, .2, '#33383f'); const m = bikeMesh(); m.position.set(x, 0, .3); G.add(m); d.b.push(m); } G.add(g.mesh()); G.userData.col = nearCols(d, [[-2, 0, .26, .12], [.2, .25, 1.4, .85]]); return G; }
function carMesh(col, share) { const m = new T3.InstancedMesh(CGEO[share ? 'hatch' : 'sedan'][0], MAT.car, 1); m.setMatrixAt(0, _m.identity()); m.setColorAt(0, C(col)); m.frustumCulled = false; m.castShadow = true; if (share) { const g = new T3.Group(); g.add(m); const p = panel(signTex('SHARE', { bg: '#2fbf71', center: true, w: 256, h: 80 }), 1, .3, .8, { double: true }); p.position.set(0, 1.65, .4); g.add(p); return g; } return m; }
// Street entry and route edits prime several frames of objects in one search.
function streamNear(pos, limit = 3) {
  const want = new Map(), add = (k, x, z, r, f) => { if (Math.abs(x - pos.x) < r && Math.abs(z - pos.z) < r) want.set(k, f); }; for (const e of ENTS) if (!e.now) add('e' + e.st.g, e.x, e.z, 170, () => entModel(e)); for (const s of nearbyStops(pos.x, pos.z, 150, 'curb')) if (!s.twin && !s.now) add('s' + s.g, s.x, s.z, 150, () => stopModel(s)); DOCKS.forEach((d, i) => add('d' + i, d.x, d.z, 110, () => dockModel(d))); SHARES.forEach((c, i) => { if (!c.taken) add('c' + i, c.x, c.z, 140, () => { const bk = isRide(c), T = c.line && Bus.make(c.line), m = T ? T.grp : c.mot ? motorMesh(c.mot, c.col) : bk ? bikeMesh(c.col) : carMesh(c.col || '#e8ecee', !c.own); if (T) { T.car.root.position.y = dim(c.line).fl; } else lightsOff(m); seatOn(m, c.x, c.z, c.h + Math.PI, T ? 8 : bk ? 1 : 2.8, 0, T ? .05 : .04); if (c.y !== undefined && Math.abs(c.y - m.position.y) > 1) m.position.y = c.y + .05; const k = MOTORS[c.mot]?.k || (T ? 'bus' : bk ? 'bike' : c.own ? 'sedan' : 'hatch'), shape = typeof Coachwork !== 'undefined' && Coachwork.shapes.get(k); c.o = addCol(c.x, c.z, shape?.w || (T ? 1.42 : bk ? .25 : .9), shape?.L || (T ? dim(c.line).L / 2 : bk ? .85 : 2.1), m.rotation.y, 'share'); c.o.vehicle = { k, y: m.position.y, pitch: m.rotation.x, roll: m.rotation.z, share: i }; return m; }); });
  let n = 0; for (const [k, f] of want) if (!Near.m.has(k)) { const g = f(); W.city.add(g); Near.m.set(k, g); if (++n >= limit) break; } if (!W.keep) for (const [k, g] of Near.m) if (!want.has(k)) { if (g.userData.col) g.userData.col.forEach(rmCol); disposeTree(g); Near.m.delete(k); if (k[0] === 'c') { const c = SHARES[+k.slice(1)]; if (c.o) { rmCol(c.o); c.o = null; } } }
  for (const P of PLACES) { const d = Math.hypot(P.x - pos.x, P.z - pos.z); P.G.visible = d < (P.shop ? 330 : 1500); P.dist = d; }
  Sights.near(pos);
}
function updatePlaces(dt, pp) { const t = U.time.value; for (const P of PLACES) { if (P.dist > 90) continue; for (const n of P.npcs) { n.m.position.y = (P.h && P.h.id === 'fishing' && n.m.position.z < 2 ? .58 : .05) + Math.abs(Math.sin(t * 2 + n.m.userData.bob)) * .02; const w = L2W(P, n.m.position.x, n.m.position.z), d = Math.hypot(pp.x - w.x, pp.z - w.z), a = d < 5 ? Math.atan2(pp.x - w.x, pp.z - w.z) - P.ry : n.base; n.m.rotation.y += angDiff(n.m.rotation.y, a) * Math.min(1, dt * 4); } if (P.rink) P.rink.forEach((m, i) => { const a = t * (.25 + i * .05) * (i % 3 ? 1 : -1) + i * 1.1; m.position.set(Math.cos(a) * (1.8 + i * .34), .1, Math.sin(a) * (3.6 + i * .65)); m.rotation.y = Math.atan2(-Math.sin(a) * (1.8 + i * .34), Math.cos(a) * (3.6 + i * .65)) + (i % 3 ? 0 : Math.PI); }); if (P.B) P.B.staff.forEach((m, i) => { m.position.y = .05 + Math.abs(Math.sin(t * 3 + i)) * .03; m.rotation.y = Math.sin(t * .8 + i * 2) * .5; }); } }
