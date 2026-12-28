/* burb.js — Version 6: what makes one neighbourhood look different from the next: house types, yards, and who is on the road */
'use strict';
/* which of the eleven Blender houses belongs here. 0 colonial, 1 gabled, 2 cape, 3 split-level, 4 rancher, 5 foursquare, 6 Victorian, 7 Main Line stone, 8 twin, 9 Dutch colonial, 10 modern */
const HOUSEMIX = {
  'Drexel Hill': [8, 8, 8, 9, 2, 0, 5, 1], 'Lansdowne': [6, 6, 5, 5, 8, 1, 9, 6], 'Media': [6, 5, 6, 8, 9, 1, 5, 0], 'Springfield': [2, 2, 0, 3, 4, 9, 2, 1], 'Swarthmore': [6, 5, 9, 7, 6, 0, 5, 1], 'Havertown': [2, 8, 3, 9, 0, 2, 8, 5], 'Broomall': [3, 4, 3, 0, 4, 2, 3, 1], 'Newtown Square': [0, 3, 4, 10, 0, 1, 3, 0],
  'Ardmore': [8, 6, 5, 9, 7, 8, 1, 5], 'Narberth': [6, 5, 9, 1, 8, 5, 6, 0], 'Bryn Mawr': [7, 7, 6, 9, 0, 7, 5, 7], 'Villanova': [7, 7, 0, 7, 10, 9, 7, 0], 'Wayne': [6, 7, 5, 6, 9, 0, 7, 1], 'Bala Cynwyd': [7, 9, 0, 7, 5, 9, 1, 7], 'Gulph Mills': [7, 0, 3, 7, 10, 0, 9, 4], 'King of Prussia': [3, 4, 10, 3, 0, 4, 3, 1],
  'Overbrook Farms': [7, 6, 7, 9, 5, 7, 8, 7], 'Chestnut Hill': [7, 7, 9, 6, 7, 8, 7, 5], 'Pennsauken': [2, 4, 5, 2, 3, 1, 8, 4], 'Collingswood': [5, 6, 5, 9, 1, 5, 8, 6], 'Haddonfield': [0, 6, 9, 0, 5, 7, 0, 1], 'Cherry Hill': [3, 4, 3, 10, 0, 4, 3, 4], 'Lindenwold': [4, 2, 3, 4, 1, 2, 4, 3]
}, HOUSEANY = [0, 1, 2, 9, 5, 3, 0, 1], HOUSETALL = { 3: .86, 4: .62, 10: .86, 2: .92, 6: 1.12, 7: 1.08 };
function houseKind(x, z) { const h = hash2(x | 0, z | 0); return (HOUSEMIX[hoodAt(x, z).n] || HOUSEANY)[h * 8 | 0]; }

/* front gardens: letterboxes, hoops, bins, and everything late October puts on a lawn */
const YARDS = [ // model, share, half width, half depth, solid, where: s by the steps, l out on the lawn, k at the kerb
  ['post', .34, .1, .1, 1, 'k'], ['pumpkins', .26, .6, .4, 0, 's'], ['jack', .2, .3, .3, 0, 's'], ['bins', .16, .6, .35, 1, 'k'], ['leafpile', .13, .8, .6, 0, 'l'], ['hoop', .1, .4, .4, 1, 'k'], ['jack2', .1, .5, .4, 1, 's'], ['ghost', .07, .7, .7, 1, 'l'], ['scare', .06, .15, .15, 1, 'l'], ['flam', .06, .2, .2, 0, 'l'], ['bath', .05, .35, .35, 1, 'l'], ['kbike', .06, .5, .3, 0, 'l'], ['flag', .06, .1, .1, 1, 'l'], ['mower', .03, .4, .5, 1, 'l'], ['corn', .06, .3, .3, 0, 's']];
const YARDK = { sub: 1, line: .9, stone: .55, ne: .6, twin: .3, yunk: .15 };
function yards(T) {
  const M = new Merge(); T.gn = []; for (const L of T.lots) {
    const q = YARDK[L.H.k]; if (!q || L.k !== 'house' && !L.por || L.shop >= 0) continue; const R = new RNG((L.x * 13 | 0) * 31 + (L.z * 7 | 0)), c = Math.cos(L.ry), s = Math.sin(L.ry), set = L.k === 'house' ? L.f - ROADS[L.r].w - SW : L.H.st.set || 0, f = L.d / 2; let n = 0;
    const base = L.k === 'house' ? f : f + 2.3; for (const [k, p, w, d, solid, at] of YARDS) {
      if (!R.chance(p * q) || n > 2) continue; if (L.k !== 'house' && at !== 's') continue; const sd = R.chance(.5) ? 1 : -1, u = at === 's' ? sd * R.r(1.7, 2.3) : sd * R.r(1.8, Math.max(2, L.w / 2 - .5)), v = at === 's' ? base + .75 : at === 'k' ? f + set - .7 : f + set * R.r(.42, .7), x = L.x + c * u + s * v, z = L.z - s * u + c * v;
      if (set < 2.2 && L.k === 'house') continue; if (solidAt(x, z, Math.max(w, d) * .8) || inTheWay(x, z, .4, 1.6) || isWater(x, z) || overCut(x, z, .8) || keepNear(x, z)) continue; const o = roadAt(x, z, 14); if (o && o.d < o.r.w + .8) continue;
      n++; M.add('y_' + k, x, groundY(x, z) - .02, z, 1, 1, 1, L.ry + (k === 'kbike' ? R.r(-1, 1) : k === 'jack' || k === 'pumpkins' ? R.r(-.4, .4) : 0), k === 'leafpile' ? leafPaint(R) : propCol); if (solid) T.col2.push(addCol(x, z, w, d, L.ry, 'prop'));
    }
  } return M.mesh(MAT.vc);
}
const leafPaint = R => { const a = [[R.pick(['#c8641e', '#b8451e', '#d89a2e', '#a8522a'])]]; return s => s === 8 ? a[0] : propCol(s); };

/* what drives where: school buses and minivans in the suburbs, cabs and box trucks downtown */
const TRAF = { wagon: 'sub line ne stone twin', minivan: 'sub line ne stone twin west', muscle: '', micro: 'cc old south fish yunk campus west', roadster: '', boxtruck: '', schoolbus: 'sub line stone ne twin yunk', icecream: 'south ne twin north west sub fish', mail: '', trash: '', taxi: 'cc old campus south fish' };
const TRAFN = [[0,'altima18'],[1,'charger20'],[2,'altima18'],[4,'challenger20'],[5,'altima18'],[6,'corvette_c8'],[8,'trackhawk'],[10,'slingshot'],[12,'raptor700'],[14,'crf450'],[16,'trx450'],[18,'yz450'],[20,'altima18'],[3, 'wagon'], [7, 'taxi'], [9, 'minivan'], [11, 'boxtruck'], [15, 'taxi'], [17, 'schoolbus'], [19, 'mail'], [22, 'micro'], [24, 'minivan'], [29, 'trash'], [31, 'muscle'], [33, 'wagon'], [36, 'icecream'], [38, 'roadster']];
/* may this car turn up here? School buses only on weekday-looking hours, never on an expressway */
Object.assign(TRAF,{altima18:'',charger20:'',challenger20:'',trackhawk:'cc old line stone campus',corvette_c8:'cc old line stone',slingshot:'cc old north fish west south',raptor700:'north west fish',trx450:'north west fish',crf450:'north west fish',yz450:'north west fish'});
const trafOK = (k, x, z, r) => { if(['corvette_c8','trackhawk','slingshot','raptor700','trx450','crf450','yz450'].includes(k)){if(r.c===0)return false;if(['raptor700','trx450','crf450','yz450'].includes(k)&&r.c>4)return false;} const h = TRAF[k]; if (h === undefined) return true; if (r.c === 0) return !/schoolbus|icecream|mail/.test(k); if (k === 'schoolbus' && (W.day < .28 || W.day > .7)) return false; return !h || h.split(' ').includes(hoodAt(x, z).k); };
const carLong = { schoolbus: 1.9, boxtruck: 1.2, trash: 1.4, icecream: .8, mail: .6 };

