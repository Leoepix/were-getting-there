/* Use only in a disposable profile with t2.js loaded. Run once to lose and
   check the altered streets, then rerun with window.RIVER_WIN = true on a fresh page. */
TT.start();
const check = (ok, msg) => { if (!ok) throw Error(msg); };
const steps = n => { for (let i = 0; i < n; i++) Game.step(.05); };
const h = HUBS.find(q => q.id === 'stadium');
const sites = Sights.a.filter(q => q.set && /^(Citizens Bank Park|Lincoln Financial Field|South Philadelphia arena)$/.test(q.sight));
const solid = o => COL.get(o.k[0])?.includes(o);
const pin = cityPins().find(p => p.name === 'Tailgate radio');
check(pin && sites.length === 3 && sites.every(q => q.solids.every(solid)), 'Missing radio or stadium');
Game.toStreet(pin.x, pin.z); Game.inter(); Game.onKey('e');
$('riverSend').click();
check(Game.save.river.phase === 'alert', 'The signal did not persist');
$('riverGo').click();
steps(44); Mini.quit();
const t = Mini.S.t;
steps(3); check(Mini.S.t === t, 'Pause leaked');
$('ql').click();
check(Game.mode === 'street' && !Mini.cur && Game.save.river.phase === 'alert', 'Withdrawal counted as a defeat');
Game.inter(); Game.onKey('e'); $('riverGo').click(); steps(44);
for (let i = 0; i < 3; i++) { Inp.t.add('e'); steps(30); }
steps(32);
check(Mini.S.wave === 1 && Mini.S.called === 3, 'Call-up failed');
const win = !!window.RIVER_WIN;
if (win) { Inp.k.add(' '); Inp.k.add('r'); }
for (let i = 0; i < 2500 && Mini.cur; i++) {
  if (win && RiverBattle.incoming(Mini.S)) Inp.t.add('f');
  steps(1);
}
check(!Mini.cur && UI.open && Game.mode === 'street', 'No debrief');
const outcome = win ? 'won' : 'lost';
check(JSON.parse(localStorage[CityScale.save]).river.phase === outcome, 'Wrong result in storage');
const cash = Game.save.cash;
$('riverReplay').click();
steps(win ? 250 : 45);
check(Mini.S.film && Mini.S.win === win && !!W.miniScene === win, 'Replay scene mismatch');
$('mq').click(); steps(1);
check(!Mini.cur && UI.open && !W.miniScene && Game.save.cash === cash, 'Skip leaked scene or paid twice');
$('mno').click();
RiverQuest.prompt();
$('riverReplay').click(); steps(35);
Inp.t.add('enter'); steps(1);
check(!Mini.cur && Game.save.river.phase === outcome && Game.save.cash === cash, 'Street replay changed outcome');
$('mno').click();
RiverQuest.sync();
check(sites.every(q => !!q.G.parent === win && q.solids.every(o => !!solid(o) === win)), 'Stadium or collision mismatch');
check(h.P.landmark.visible === win, 'Ballpark entrance mismatch');
check(cityPins().some(q => q.name === 'The Pretzel Marshal') === !win, 'Monument pin mismatch');
if (h.P.walk) return { outcome, hub: h.name }; // 1:1 city: the derby is played indoors
Game.toStreet(h.pos.x, h.pos.z); Game.inter(); Game.onKey('e');
check(Mini.id === 'derby' && $('mgo'), 'Derby locked');
$('mno').click();
return { outcome, hub: h.name, derby: Mini.id };
