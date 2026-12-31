// The climbing wall with real keys and clicks: walk up, press E, climb, fall, pause, restart, ring the bell, time out.
// curl --data-binary @climb.js localhost:9000/pw   (a fresh page: ./j -r first)
const ev = f => p.evaluate(f), check = (v, m) => { if (!v) throw Error(m); }, out = {};
const step = n => p.evaluate(n => { for (let i = 0; i < n && !(window.stopAt && stopAt()); i++) Game.step(1 / 30); }, n);
await ev(() => { TT.start(); const V = Climb.venue, a = L2W(V.P, V.at[0], 1.4); TT.at(a.x, a.z, V.P.ry); });
await step(4); out.prompt = await ev(() => $('prompt') ? $('prompt').innerText : document.body.innerText.match(/Fifty Feet[^\n]*/)?.[0]);
await p.keyboard.press('e'); await step(2); check(await ev(() => !!$('mgo')), 'E did not open the wall: ' + out.prompt);
await p.click('#mgo'); await step(80); check(await ev(() => Mini.id === 'climb' && Mini.count <= 0), 'not started');
// click the first hold of the way up
const spot = i => p.evaluate(i => { const S = Mini.S, q = S.a.filter(h => h.main)[i], v = toPage(q.p), r = $('mini').getBoundingClientRect(), k = Math.min(r.width / VW, r.height / VH); return [r.left + (r.width - VW * k) / 2 + v.x * k, r.top + (r.height - VH * k) / 2 + v.y * k]; }, i);
await p.mouse.move(...await spot(0)); await p.mouse.down(); await step(1); await p.mouse.up(); await step(14);
out.click = await ev(() => Mini.S.score); check(out.click > 0, 'click did not reach');
await p.keyboard.down('w'); await step(1); await p.keyboard.up('w'); await step(14); out.key = await ev(() => Mini.S.score); check(out.key > out.click, 'W did not reach');
// pause holds the clock; start over begins at the bottom
await p.keyboard.press('Escape'); await step(1); check(await ev(() => !!$('qr')), 'no pause card'); const t = await ev(() => Mini.S.left); await step(30); check(await ev(() => Mini.S.left) === t, 'the clock ran in pause');
await p.click('#qr'); await step(80); check(await ev(() => Mini.S.score === 0 && Mini.S.left > 58), 'no fresh start');
// climb by clicks to the bell
let i = 0, n = 0; while (n++ < 900 && !await ev(() => Mini.S.over)) {
  const q = await ev(() => { const S = Mini.S, w = S.a.filter(h => h.main); return { fall: !!S.fall, mv: !!S.mv, drop: S.drop && S.drop.t > .8 ? 1 : 0, rest: S.h.some(h => h.k === 'pretzel') && S.grip < 92, at: S.save ? w.indexOf(S.save) + 1 : 0 }; });
  if (q.drop) await p.keyboard.press(' '); if (q.fall) i = q.at; else if (!q.mv && !q.rest && !q.drop) { await p.mouse.move(...await spot(i)); await p.mouse.down(); await step(1); await p.mouse.up(); if (await ev(() => !!Mini.S.mv)) i++; } await step(3);
}
out.bell = await ev(() => Mini.S.score); check(out.bell >= 50, 'no bell ' + out.bell); await step(70); out.card = await ev(() => document.querySelector('.mg .lead').innerText); const cash = await ev(() => Game.save.cash); await p.click('#mok'); await step(5);
out.after = await ev(() => ({ mode: Game.mode, best: Game.save.best.climb, stars: vStars('climb'), kept: JSON.parse(localStorage.getItem(typeof CityScale === 'object' ? CityScale.save : 'wgt')).best.climb, left: W.group.visible })); check(out.after.mode === 'street' && out.after.kept === out.bell, 'not saved');
// nobody on the wall: the clock runs out and nothing is won
await ev(() => { Six.card(Climb.venue); $('mgo').click(); }); await step(2000); out.lose = await ev(() => document.querySelector('.mg h2').innerText); check(out.lose === 'So close.', 'time out'); await p.click('#mok'); await step(5); check(await ev(() => Game.mode === 'street' && Game.save.best.climb >= 50), 'leaving after a loss');
return out;
