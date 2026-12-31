/* Dunks, broken backboards and the weight bench, played for real. Load t2.js first; use a disposable profile. */
const out = {}, I = Inp.mini, need = (c, m) => { if (!c) throw new Error(m + ' ' + JSON.stringify(out)); };
TT.start({}); const hub = HUBS.find(h => h.id === 'temple');
const open = (id, name) => { TT.clr(); TT.at(hub.pos.x, hub.pos.z, 0, .5); Mini.run(id, name, () => Game.afterMini()); $('mgo').click(); Mini.count = 0; Inp.flush(); };
const tick = (dt = 1 / 60) => Game.step(dt), tap = k => { Inp.t.add(k); tick(); Inp.t.clear(); };
/* off: how far from the right moment to press */
const dunk = (off = 0, seen) => { const S = Mini.S, s0 = S.score; tap(' '); need(S.dk, 'no dunk'); let n = 0, pressed = 0; while (S.dk && n++ < 600) { const D = S.dk; if (seen) seen(S, D); if (D.p === 'air' && !pressed && off !== null && D.t / .85 + 1 / 60 / .85 >= Gym.POINT + off) { pressed = 1; tap(' '); } else tick(); } need(n < 600, 'dunk never ended'); return S.score - s0; };
const set = l => { Gym.rec().xp = Gym.total(l); };
const snap = {}, C = document.createElement('canvas'); C.width = 1440; C.height = 1230; const g2 = C.getContext('2d');
const pic = (k, i) => { if (snap[k]) return; snap[k] = 1; renderFrame(); const X = i % 2 * 720, Y = (i / 2 | 0) * 410; g2.drawImage(W.r.domElement, X, Y, 720, 405); g2.drawImage($('mini'), X, Y, 720, 405); };

set(1); open('hoops', hub.name); pic('stand', 0);
out.good1 = dunk(0, (S, D) => { if (D.p === 'air' && D.t > .45) pic('air', 1); if (D.p === 'hang' && D.t > .2) pic('hang', 2); }); need(!Mini.S.broke, 'broke at 1'); need(out.good1 === 3, 'perfect dunk pays 3');
out.early = dunk(-.3); out.none = dunk(null); need(!out.early && !out.none, 'misses must not score');
Mini.S.left = 50; set(6); Mini.S.left = 50; out.six = dunk(0); need(!Mini.S.broke && out.six === 3, 'broke at 6');
set(7); out.sloppy = dunk(Gym.perfect(7) + .04); need(out.sloppy === 2 && !Mini.S.broke, 'sloppy at 7');
Mini.S.left = 50; const was = Gym.rec().broke; out.seven = dunk(0, (S, D) => { if (D.broke && D.t > .3) pic('smash', 3); }); need(out.seven === 6 && Mini.S.broke > 0 && Gym.rec().broke === was + 1, 'no break at 7');
pic('floor', 4); { const s = Mini.S.score; tap(' '); need(!Mini.S.dk, 'dunk without a hoop'); I.down = true; for (let i = 0; i < 30; i++) tick(); I.down = false; tick(); need(Mini.S.score === s, 'shot without a hoop'); }
for (let i = 0; i < 60 * 5; i++) tick(); need(!Mini.S.broke && Mini.S.rig.visible && Mini.S.rig.position.y === 0 && !Mini.S.glass, 'glass not replaced');
/* the old way of scoring still works on the new hoop */
{ Mini.S.left = 50; const S = Mini.S, s = S.score; for (let k = 0; k < 3; k++) { for (let i = 0; i < 90; i++) tick(); I.x = 640; I.y = 360; I.down = true; while (S.pw < .75) tick(); I.down = false; for (let i = 0; i < 120; i++) tick(); } out.shots = S.score - s; need(out.shots >= 6, 'shooting broke'); }
/* with the button, by pointer */
{ const S = Mini.S; S.left = 50; I.x = MGS.hoops.BTN[0]; I.y = MGS.hoops.BTN[1]; I.hit = I.down = true; tick(); I.hit = false; for (let i = 0; i < 5; i++) tick(); I.down = false; need(S.dk && S.pw < 0, 'button'); let n = 0; while (S.dk && n++ < 600) { if (S.dk.p === 'air' && S.dk.t / .85 >= Gym.POINT - .02) { I.hit = true; tick(); I.hit = false; } else tick(); } out.balls = S.b.length; I.x = 640; I.y = 360; }
set(10); Mini.S.left = 50; for (let i = 0; i < 300; i++) tick(); Mini.S.left = 50; need(dunk(Gym.perfect(10) + .02) === 6, 'top strength');
/* the buzzer in the middle of a dunk */
for (let i = 0; i < 300; i++) tick(); tap(' '); Mini.S.left = .1; let n = 0; while (Mini.cur && n++ < 400) tick(); need(!Mini.cur && /Backboards broken: 2|Backboards broken: 3/.test($('card').textContent), 'results: ' + $('card').textContent); $('mok').click(); need(Game.mode === 'street', 'back in the street');
out.saved = JSON.parse(localStorage.wgt).gym; need(out.saved.broke === Gym.rec().broke, 'not saved');

/* the bench: a steady hand, then the save and the way in from the street */
set(1); Game.save.gym.xp = 0; open('lift', 'Bench'); { const S = Mini.S; let n = 0; while (Mini.cur && !S.over && n++ < 6000) { const [a, b] = MGS.lift.band(S); I.down = !S.done && S.h < (a + b) / 2; if (S.h > .6 && S.score === 2) pic('lift', 5); tick(); } I.down = false; out.reps = S.score; n = 0; while (Mini.cur && n++ < 200) tick(); } need(out.reps >= 12, 'reps'); need(Gym.rec().xp === out.reps && Gym.strength() > 1, 'no strength gained');
out.card = $('card').querySelector('p.perk').textContent; $('mok').click(); need(JSON.parse(localStorage.wgt).gym.xp === out.reps, 'strength not saved');
{ const q = Gym.at0; const P = hub.P, s = L2W(P, 0, -9); TT.at(s.x, s.z, P.ry, .5, -.1); tick(); out.prompt = $('prompt') ? $('prompt').textContent : ''; Game.act && Game.act(); out.opens = $('card').querySelector('h2')?.textContent; need(/Bench Press/.test(out.opens), 'bench has no way in'); UI.card(null); }
await fetch('/save/dunk.jpg', { method: 'POST', body: await new Promise(r => C.toBlob(r, 'image/jpeg', .85)) });
return out;
