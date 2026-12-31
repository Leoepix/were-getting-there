// Run in a disposable browser page: bash j -r; bash j -f cornhub.js
const G = Game, wait = ms => new Promise(r => setTimeout(r, ms));
const check = (ok, what) => { if (!ok) throw Error(what); };
const $$ = q => [...document.querySelectorAll('#handset ' + q)], tab = k => $$(`[data-tab="${k}"]`)[0].click();
G.hold = true;
if (G.mode === 'title') G.begin(false);
for (let i = 0; i < 80 && (!G.space || UI.fading); i++) await wait(100);
if (Talk.on) Talk.end(1); if (Miss.on) Miss.stop?.(); UI.card(null);
delete G.save.corn;
const at = id => { const P = PLACES.find(p => p.h?.id === id), q = L2W(P, -.9, 3); G.toStreet(q.x, q.z, P.ry, { full: true }); G.step(.04); return P; };

// every food hub: its creator stands clear and can be talked to, once for followers
const met = [];
for (const [m, id] of Cornhub.people) {
  const C = Cornhub.CREATORS[id], P = at(C.at), w = L2W(P, m.position.x, m.position.z);
  check(P.npcs.some(n => n.m === m), id + ' stands at the place');
  const r = { ...roadAt(w.x, w.z, 30) }; check(!r.r || r.d > r.r.w, id + ' is off the roadway');
  G.P.x = w.x; G.P.z = w.z + .01; const q = L2W(P, m.position.x, m.position.z + 1); G.P.x = q.x; G.P.z = q.z; G.step(.02); G.inter();
  G.talk(m, C.meet); G.talk(m, C.meet); met.push(id);
}
check(met.length === 6 && G.save.corn.fans === 60 && Object.keys(G.save.corn.follow).length === 6, 'Met all six once');

// the app from the home screen
const erie = at('erie');
Handset.open(); $$('[data-app="cornhub"]')[0].click();
check($$('.post').length > 5, 'Posts'); check($$('.post>img').every(i => i.src.length > 5000), 'Pictures');
const looks = $$('.looks').map(e => +e.textContent.slice(6)); check(looks.every((v, i) => !i || v <= looks[i - 1]), 'Best looking first');
{ const H = Cornhub.hot(), edge = Math.max(...H.map(D => D.S.d)); check(H.length >= 8 && (edge < 900 || H.filter(D => D.S.d < edge).length < 8), 'Only the area, or the nearest few'); }
$$('[data-like]')[0].click(); check(Object.keys(G.save.corn.like).length === 1 && $$('[data-like]')[0].textContent[0] === '♥', 'Like');
tab('following'); check($$('.post').length > 5, 'Following feed');
tab('creators'); check($$('[data-follow]').length === 6, 'Creators'); $$('[data-follow="vern"]')[0].click(); check(!G.save.corn.follow.vern, 'Unfollow');
for (const id in Cornhub.CREATORS) { tab('creators'); $$(`[data-who="${id}"]`)[0].click(); check($$('.post').length > 1, id + ' posts'); }
$('apps-back').click(); check($$('[data-follow]').length === 6, 'Back goes to the list');
tab('spots'); const ids = $$('[data-spot]').map(b => b.dataset.spot); check(ids.length === 31, 'All places: ' + ids.length); check(ids[0] === 'erie', 'Nearest first');
for (const id of ids) { tab('spots'); $$(`[data-spot="${id}"]`)[0].click(); check($$('.spin').length === 1 && Cornhub.BOAST[id], id + ' page'); }
tab('spots'); $$('[data-spot="pork"]')[0].click(); const pork = Cornhub.spots().find(s => s.id === 'pork'); 
if (Miss.on) G.save.wp = null; $$('[data-go="pork"]')[0].click();
check(Miss.on || !UI.open && G.save.wp?.x === pork.x, 'Guide');

// eat, then rate
Eat.start('Pizza steak', () => {}); for (let i = 0; i < 60 && Eat.m; i++) Eat.update(.1);
check(G.save.corn.ate['Pizza steak'] === 0, 'Eaten');
const f = G.save.corn.fans; UI.card(null); Handset.open(); $$('[data-app="cornhub"]')[0].click(); tab('you');
$$('[data-star="4"]')[0].click(); const g = G.save.corn.fans; check(g > f && G.save.corn.ate['Pizza steak'] === 4, 'Rated');
$$('[data-star="2"]')[0].click(); check(G.save.corn.fans === g && G.save.corn.ate['Pizza steak'] === 2, 'Rating again brings nobody');
$('apps-back').click(); check($$('nav').length, 'Back to apps'); G.onKey('y'); check(!UI.open, 'Y closes');
return 'ok, mission on: ' + !!Miss.on;
