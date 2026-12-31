/* mighty old x wise dox, start to finish in a fresh page: ./j -f ../t2.js, then ./j -f wise-dox.js. Ends with 'ok' or the first thing that went wrong. */
const G = Game, log = [], need = (ok, what) => { if (!ok) throw Error(what + ' | ' + log.join(', ')); log.push(what); };
const press = t => { const b = [...document.querySelectorAll('#talk button')].find(q => q.textContent.startsWith(t)); need(b, 'button ' + t); b.click(); };
const text = () => document.querySelector('#talk p').textContent, on = () => { for (let i = 0; i < 9 && !document.querySelector('#talk button:not(.big)'); i++) document.querySelector('#talk button').click(); };
TT.start(); W.weather = 'clear'; delete G.save.wise; delete G.save.items.thirdeye; // as in a save from before he existed
const stand = () => {
  const s = Wise.spot(); Fishing.can = null; Fishing.chk = 1e9;
  if (s.st) { G.toPlatform(s.stop); G.step(.05); G.P.x = 1.2; G.P.z = s.pz + 2.4; } else { TT.at(s.x + Math.sin(s.ry) * 2.8, s.z + Math.cos(s.ry) * 2.8, s.ry, .45); }
  Fishing.chk = 1e9; TT.sim(.4); if (Combat.on) Combat.end(true); G.inter(); return s; // goons may turn up on their own
};
const first = stand(), cash = G.save.cash;
need(G.act && document.getElementById('prompt').textContent.includes('mighty old x wise dox'), 'prompt'); G.act();
need(Talk.on && document.querySelector('#talk header b').textContent === 'mighty old x wise dox', 'name'); on();
need(G.save.wise.seen.length === 1, 'counted');
press('Tell my fortune (free)'); need(G.save.wise.fate.k === 'coin', 'first fortune is money'); on(); press('Ask something else'); on(); press('Tell my fortune ($5)'); need(/One future/.test(text()), 'one at a time');
press('Ask something else'); on(); press('What do you see?'); on(); press('Ask something else'); on(); press('What am I missing?'); on(); press('A stamp'); need(G.save.wp && HUBS.some(h => h.name === G.save.wp.n && !G.save.stamps[h.id]), 'pin on a missing stamp');
press('Goodbye'); need(!Talk.on, 'goodbye');
const before = G.save.cash; G.save.wise.fate.t = .5; TT.sim(1); need(G.save.cash > before && !G.save.wise.fate, 'fortune came true');
G.save.cash = 0; if (typeof Bank !== 'undefined' && !Bank.available()) { Wise.tell(); need(/cost/.test(text()) && !G.save.wise.fate, 'no money, no fortune'); press('Goodbye'); }
const next = Wise.SPOTS[G.save.wise.next]; TT.sim(1); need(Wise.spot() === first, 'stays while you are near');
G.P.x += 80; TT.sim(.2); need(Wise.spot() === next, 'moved to the place in his riddle');
let n = 1; while (G.save.wise.seen.length < Wise.SPOTS.length && n++ < 14) { stand(); need(G.act, 'prompt at ' + Wise.spot().id); G.act(); need(Talk.on && Talk.who === 'wisedox', 'talks'); Talk.end(1); TT.clr(); if (G.save.wise.seen.length < Wise.SPOTS.length) Wise.move(); }
need(n === Wise.SPOTS.length && G.save.items.thirdeye === 1, 'every place, each once');
need(Wise.facts().every(f => typeof f === 'string' && !/undefined|NaN/.test(f)), 'facts read well');
need(Leads.list().filter(q => q.n === 'mighty old x wise dox').length === 1 && cityPins().filter(q => q.k === 'seer').length === 1, 'one lead, one pin'); need(cityPins().some(q => q.name === 'A garden gnome'), 'gnomes on the map');
G.store(); const w = JSON.parse(localStorage.getItem(typeof CityScale === 'object' ? CityScale.save : 'wgt')); need(w.wise.seen.length === Wise.SPOTS.length, 'saved');
return 'ok ' + log.length + ' checks';
