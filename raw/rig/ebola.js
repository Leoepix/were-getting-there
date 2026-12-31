// Plays "Twenty-One Days" from the airport to the naming ceremony, wrong turns included. Disposable profile, raw/t2.js loaded (drv.js does that).
if (Game.mode === 'title') TT.start();
const check = (v, m) => { if (!v) throw Error(m + ' | st ' + eb21().st + ' miss ' + (Miss.on && Miss.on.txt) + ' open ' + UI.open + ' card ' + $('card').innerText.slice(0, 80) + ' talk ' + $('talk').innerText.slice(0, 80)); };
const step = n => { for (let i = 0; i < n; i++) Game.step(.05); }, L = [], S = () => eb21();
UI.fade = cb => cb(); if (Miss.on) Miss.end(); UI.card(null); Object.assign(S(), { st: 0, c: 0, slip: 0 }); delete Game.save.items.thermo; Disasters.stop && Disasters.current && Disasters.stop(); Disasters.rate('off');
Scenes.end(); Scenes.t = 1e9; Knife.off = 1; Game.inv = 1e9; Ebola.place();
const go = (p, h = 0) => { Game.P.x = p.x; Game.P.z = p.z; Game.P.y = groundY(p.x, p.z) + .1; if (Game.veh) Game.veh.v = 0; step(4); };
const mark = () => { const m = Marks.a.find(q => q.tag === 'miss'); check(m, 'no marker'); go(m); };
/* click through; pick chooses by text among several answers */
const talk = pick => { let n = 0; while (Talk.on && n++ < 60) { const b = [...$('talk').querySelectorAll('button')]; (b.length > 1 ? b.find(pick || (() => true)) || b[0] : b[0]).click(); } check(!Talk.on, 'talk stuck'); };
const right = t => { for (const id in Ebola.ASK) for (const q of Ebola.ASK[id].R) for (const a of q.slice(1)) if (a[0] === t) return a[1]; return 0; };
const good = b => right(b.textContent) || /isn’t in the air|^I’ve got|^On my|^Let’s (get|go)/.test(b.textContent), bad = b => !right(b.textContent) && !/isn’t in the air/.test(b.textContent);
// the airport
let A = Ebola.at; TT.at(A.air.x + 3, A.air.z + 3); step(4); check(Cast.get('aminata').m && Cast.get('brooks').m, 'nobody at arrivals');
Cast.get('brooks').talk(); $('ok').click(); talk(good); check(Miss.on && Game.veh && Game.veh.mot === 'minivan' && !Cast.get('aminata'), 'no ride');
// leaving the car fails it and puts everybody back
Drive.off(1); step(520); check(!Miss.on && S().st === 0 && Cast.get('aminata'), 'leaving the car should fail'); L.push('left car: fails, back to start');
Ebola.fly(); check(Miss.on, 'no second try'); mark(); check(S().st === 1 && !Game.veh, 'not home'); talk(b => /wheel/.test(b.textContent)); L.push('home');
// four knocks stop the van, and only knocks on our van count
check(Game.veh && Game.veh.mot === 'hauler', 'no van'); for (let i = 0; i < 4; i++) { Motor.crash({ ...Game.veh }, 12); Motor.crash(Game.veh, 12); Motor.crash(Game.veh, 12); step(1); if (i < 3) check(Ebola.bump === i + 1, 'bump ' + Ebola.bump); U.time.value += 2; }
step(2); check(!Miss.on && S().st === 1 && !Game.veh, 'rough ride should fail'); L.push('rough ride: fails');
Ebola.van(); check(Miss.on.t > 100, 'time ' + Miss.on.t); L.push('van clock ' + Math.round(Miss.on.t)); mark(); talk(); check(S().st === 2, 'not in hospital');
// the list, one wrong
let n = 0; while ($('yy')) { const w = $('card').innerText, q = Ebola.WHO.find(z => w.includes(z[1])); (q[2] !== (n++ === 0 ? 1 : 0) ? $('yy') : $('nn')).click(); $('nx').click(); } check(n === 7 && S().st === 3 && S().slip === 1, 'list ' + n + ' ' + S().slip); L.push('list'); $('ok').click();
// contacts: walk away from the first by being rude, then do it right
check(Miss.on, 'no trace'); mark(); talk(bad); check(!Miss.on && S().c === 0 && S().slip > 1, 'rude should fail ' + S().slip); L.push('rude: walks off'); Ebola.trace();
for (let i = 0; i < 3; i++) { if (!Miss.on) Ebola.trace(); mark(); talk(good); } check(S().c === 7, 'contacts ' + S().c); if (S().st < 4) Ebola.trace(); check(S().st === 4 && Miss.on, 'no shop'); L.push('contacts');
// a save from the middle picks up where it was
const mid = JSON.parse(JSON.stringify(Game.save)); check(JSON.parse(localStorage.getItem(typeof CityScale === 'object' ? CityScale.save : 'wgt')).ebola.st === 4 && mid.ebola.c === 7, 'not saved');
mark(); talk(good); check(S().st === 5, 'shop'); L.push('shop'); if (!Miss.on) Ebola.dash(); const c1 = Miss.on.t; mark(); check(Miss.on.to !== 0 && /hospital/.test(Miss.on.txt), 'no second leg'); mark(); check(S().st === 6, 'day nine'); L.push('day nine clock ' + Math.round(c1)); $('ok').click();
// the ceremony
TT.at(A.house.x + 2, A.house.z + 2); step(4); check(Ebola.tent.m && ['aminata', 'isatu', 'mohamed', 'reggie'].every(k => Cast.get(k)), 'no party'); const cash = Game.save.cash; Cast.get('aminata').talk(); talk(); check(S().st === 9 && Game.save.cash > cash && Game.save.items.thermo, 'no ending'); $('ok').click(); L.push('paid ' + (Game.save.cash - cash));
Game.save.hp = 20; Game.heal(20, 1); check(Game.save.hp === 45, 'thermometer ' + Game.save.hp); Cast.get('aminata').talk(); talk(); check(!Miss.on, 'should not restart');
// an old save has no such field; a broken one is mended
delete Game.save.ebola; check(eb21().st === 0, 'old save'); Game.save.ebola = { st: 'x' }; check(eb21().st === 0 && eb21().c === 0, 'broken save');
Ebola.place(); check(Leads.list().some(q => q.n === 'Twenty-One Days') && cityPins().filter(q => q.name === 'Twenty-One Days').length === 1 && DevUI.missions().filter(q => /Twenty-One/.test(q.n)).length === 5, 'lists');
return L;
