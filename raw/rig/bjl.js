// Bad Jawn Locater from the first swipe to a wedding, by clicking what a player clicks.
// Run in a disposable profile with raw/t2.js loaded: ./j -r; ./j -f ../t2.js; ./j -f bjl.js
TT.start(); Game.save.cash = 9000;
const check = (v, msg) => { if (!v) throw Error(msg); }, wait = ms => new Promise(r => setTimeout(r, ms)), step = (n, dt = .1) => { for (let i = 0; i < n; i++) Game.step(dt); };
const D = BJL.data(), later = s => { Game.save.stats.time += s; }, talk = () => $('talk').querySelector('p').textContent;
const press = t => { const b = [...document.querySelectorAll('#card button, #talk button')].find(b => b.offsetParent && b.textContent.trim().startsWith(t)); check(b, 'no button: ' + t + ' in ' + ($('talk').innerText || $('card').innerText).slice(0, 200)); b.click(); };
const best = new Map(), worst = new Map(); for (const q of [...Object.values(JAWNS).flatMap(j => j.q || []), ...JTALK]) { best.set(q[0], q[1][0]); worst.set(q[0], q[3][0]); }
// answer until the last question's reply is gone and something else is asked
const answer = map => { for (let i = 0; i < 40 && Talk.on; i++) { const b = [...$('talk').querySelectorAll('button')], a = map.get(talk()); if (a) b.find(q => q.textContent === a).click(); else if (b.length === 1) b[0].click(); else return b.map(q => q.textContent); } return []; };
const goto = () => { const t = BJL.target(D.date); UI.card(null); TT.at(t.x + 1.2, t.z + 1.2); step(12); const A = Cast.get('bjl'); check(A && A.m, 'nobody is waiting'); check(Game.act, 'nothing to press E on'); Game.act(); check(Talk.on, 'no conversation'); };
const page = () => { UI.card(null); Handset.open(); document.querySelector('[data-app="bjl"]').click(); };
const show = D.show = 'f', out = [];

page(); check($('bjl-card').dataset.id === 'tasha', 'first card'); Game.onKey('arrowleft'); await wait(300); check(D.p.tasha.st === 'left', 'left rejects');
const c = $('bjl-card'), id = c.dataset.id, ev = (t, x) => c['on' + t]({ clientX: x, pointerId: 1 }); ev('pointerdown', 100); ev('pointermove', 230); ev('pointerup', 230); await wait(300);
check(D.p[id].st === 'match', 'right matches'); press('Ask'); $('card').querySelector('[data-k]').click(); check(D.date && Game.save.wp.bjl, 'date set');
goto(); let ch = answer(best); check(ch.length === 2, 'offer: ' + ch); press('Be my jawn'); answer(best); check(BJL.beau() === id, 'together'); check($('mx'), 'card'); press('Good jawn'); out.push('together ' + D.p[id].love);

// a kid before any wedding
page(); check(!document.querySelector('[data-b="kid"]').disabled === D.p[id].love >= 60, 'kid gate'); D.p[id].love = Math.max(60, D.p[id].love); page(); press('Talk about'); press('Try for'); check(D.due && !D.due.wed, 'expecting');
later(BJL.DAY * 1.6); UI.card(null); step(12); check($('bjl-name'), 'birth card'); $('bjl-n').value = '<b>Penny</b>'; $('bjl-name').requestSubmit(); check(D.kids.length === 1 && !D.kids[0].wed, 'born out of wedlock');
page(); check(!$('handset').querySelector('.rowp b b'), 'name is escaped'); D.kids[0].n = 'Penny'; page(); press('Play'); press('Go out'); check(Mates.has('bjl_0'), 'pram along'); step(5);
page(); press('Ask'); check(Mates.has('bjl_beau'), 'walking together'); step(10);

// ring, more dates, a knee
UI.card(null); const s = BJL.shop.at; TT.at(s.x + .6, s.z); step(8); Game.act(); $('card').querySelector('[data-i="0"]').click(); check(D.ring, 'ring');
for (let n = 0; D.p[id].st === 'beau' && n < 6; n++) { later(BJL.DAY); page(); press('Plan a date'); $('card').querySelector('[data-k]').click(); goto(); ch = answer(best); if (ch[0] === 'Get down on one knee') { press('Get down'); press('Marry me'); answer(best); } else press('Walk to the train'); }
check(D.p[id].st === 'engaged', 'engaged'); out.push('engaged after ' + D.p[id].dates + ' dates');
page(); press('Plan the wedding'); $('card').querySelector('[data-w="fountain"]').click(); check(D.date.wed, 'wedding set'); goto(); answer(best); press('I swiped right'); answer(best); check(D.p[id].st === 'married', 'married'); press('I do'); check(!D.date && !Cast.get('bjl'), 'cleaned up');
page(); press('Dinner'); check(document.querySelector('[data-b="dinner"]').disabled, 'once a day');

// the save, sizes, and the way out
Game.store(); const S = JSON.parse(localStorage.getItem(typeof CityScale === 'object' ? CityScale.save : 'wgt')).bjl; check(S.p[id].st === 'married' && S.kids.length === 1, 'saved');
later(BJL.DAY * 8); check(BJL.size(D.kids[0]) === 2, 'grown'); page(); press('Get divorced'); press('Sign the papers'); check(!BJL.beau() && D.kids.length === 1, 'kids stay');
// a bad date ends it, standing somebody up costs
D.p.mei = { st: 'match', love: 10, dates: 0, asked: [], day: 0 }; BJL.plan('mei', 'love'); goto(); answer(worst); check(D.p.mei.st === 'ex', 'unmatched');
D.p.rosa = { st: 'match', love: 10, dates: 0, asked: [], day: 0 }; BJL.plan('rosa', 'love'); later(BJL.DAY * 2); step(12); check(!D.date && D.p.rosa.st === 'ex', 'stood up');
UI.card(null); return out.concat('ok');
