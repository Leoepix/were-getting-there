// Run in a disposable browser page: bash j -r; bash j -f jawnsnapper.js
const G = Game, S = Snapper, wait = ms => new Promise(r => setTimeout(r, ms));
const check = (ok, what) => { if (!ok) throw Error(what); };
const $$ = q => [...document.querySelectorAll('#handset ' + q)], tab = k => $$(`[data-tab="${k}"]`)[0].click();
const app = () => { UI.card(null); Handset.open(); $$('[data-app="snapper"]')[0].click(); };
G.hold = true;
if (G.mode === 'title') G.begin(false);
for (let i = 0; i < 80 && (!G.space || UI.fading); i++) await wait(100);
if (Talk.on) Talk.end(1); if (Miss.on) Miss.stop?.(); UI.card(null); G.save.snap = undefined;

// everybody stands clear in the finished city, and can be met once
for (const [m, id] of S.people) {
  const C = S.STARS[id], P = PLACES.find(p => p.h?.id === C.at), w = L2W(P, m.position.x, m.position.z), near = L2W(P, m.position.x, m.position.z + 1);
  G.toStreet(near.x, near.z, P.ry, { full: true }); for (let i = 0; i < 4; i++) G.step(.04);
  const r = { ...roadAt(w.x, w.z, 30) }; check(!r.r || r.d > r.r.w, id + ' is off the roadway');
  const others = P.npcs, q = { x: w.x, z: w.z }; check(others.some(n => n.m === m), id + ' can be talked to');
  P.npcs = []; collide(q, .3); P.npcs = others;
  check(Math.hypot(q.x - w.x, q.z - w.z) < .02, id + ' is not inside anything');
  check(Math.abs(groundY(w.x, w.z, P.G.position.y + .3) - P.G.position.y) < .2, id + ' stands on the ground');
  G.talk(m, C.meet); G.talk(m, C.meet);
}
check(S.people.size === 10 && G.save.snap.fans === 150 && Object.keys(G.save.snap.follow).length === 10, 'Met all ten once');

// every page, by its buttons
app(); check($$('.post').length === 12 && $$('.post>img').every(i => i.src.length > 5000), 'Feed'); check($$('[data-story]').length === 10, 'Stories');
$$('[data-like]')[0].click(); check(Object.keys(G.save.snap.like).length === 1 && $$('[data-like]')[0].textContent[0] === '♥', 'Like');
$$('[data-story]')[0].click(); for (let i = 0; i < 30; i++) { check($('story-next'), 'Story ' + i); $('story-next').click(); } check($$('.stories .old').length === 10, 'Stories end at the feed');
tab('people'); $$('[data-follow="coo"]')[0].click(); check(!G.save.snap.follow.coo, 'Unfollow');
for (const id in S.STARS) { tab('people'); $$(`[data-who="${id}"]`)[0].click(); check($$('.post').length === 3 && $$('[data-go]').length === 1, id + ' profile'); }
$('apps-back').click(); check($$('[data-follow]').length === 10, 'Back goes to the list');
tab('following'); check($$('.post').length && !$$('[data-who="coo"]').length, 'Following');

// take a picture with the real camera, then post it
tab('post'); check(!$$('[data-post]').length, 'Empty roll'); UI.card(null);
G.cam = 1; G.snap(); G.hold = false; for (let i = 0; i < 100 && !S.roll.length; i++) await wait(50); G.hold = true; G.cam = 0;
check(S.roll.length === 1, 'The camera fills the roll'); app(); tab('post'); const f = G.save.snap.fans; $$('[data-post="0"]')[0].click();
check(G.save.snap.fans > f && $$('.post img').length === 1 && $$('.re').length === 1 && !S.roll.length, 'Posted, with a comment');
$('apps-back').click(); check($$('nav').length, 'Back to apps'); G.onKey('y'); check(!UI.open, 'Y closes');
return 'ok';
