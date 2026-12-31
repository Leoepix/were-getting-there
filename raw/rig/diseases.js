// Diseases in the real game. Run in a disposable profile with raw/t2.js loaded.
TT.start();
const check = (v, m) => { if (!v) throw Error(m); }, step = n => { for (let i = 0; i < n; i++) Game.step(.05); }, out = {};
Object.assign(Game.save, { cash: 5000 }); for (const h of HUBS.slice(0, 3)) Game.save.stamps[h.id] = 1; if (Miss.on) Miss.end(); Game.save.open9 && (Game.save.open9.step = 9);
Game.amb = 1e6; W.day = .5; W.weather = 'clear'; Disasters.rate('off');
check(Sick.sites.length === 6, 'clinics missing');
// every clinic is reachable at its counter and has an E prompt
for (const s of Sick.sites) { const q = L2W(s.P, ...s.P.B.counter); Game.toStreet(q.x, q.z, s.P.ry, { full: true }); step(3); check(!solidAt(Game.P.x, Game.P.z, .2) && Game.act, 'no doctor at ' + s.hood); Game.act(); check($('clinic'), 'no card at ' + s.hood); UI.card(null); }
// so does the shelf in every pharmacy
for (const s of Stomach.sites) { const q = L2W(s.P, -2.6, -2.4); Game.toStreet(q.x, q.z, s.P.ry, { full: true }); step(3); check(Game.act && !solidAt(Game.P.x, Game.P.z, .2), 'no shelf at ' + s.hood); Game.act(); check($('clinic'), 'wrong prompt at ' + s.hood); UI.card(null); }
// a real tsunami leaves bad water, and people there fall ill
TT.geo(39.9500, -75.1640, 0, .5, .05); step(60); const ped = () => Peds.a.filter(p => Sick.ill(p)).length; out.before = ped();
check(Disasters.start('tsunami'), Disasters.blocked()); Disasters.current.t = 19.5; Game.inv = 99; step(20); check(!Disasters.current && Sick.zones.length === 1, 'no advisory'); step(40);
out.people = Peds.a.filter(p => p.r).length; out.cholera = Peds.a.filter(p => Sick.ill(p) === 'cholera').length; check(out.cholera, 'nobody ill');
// one of them gets salts from you
Sick.me().kit.ors = 2; const p = Peds.a.find(p => Sick.ill(p) === 'cholera' && !p.rag && p.f > .5), id = p.spawnId; Game.P.x = p.x + .8; Game.P.z = p.z; Game.P.y = p.y; step(1); out.help = $('prompt').textContent; Sick.help(p); check(!Sick.ill(p) && p.spawnId === id, 'not treated');
// untreated, it takes you down and then lets go; the save survives a reload
Dev.god = 0; Game.inv = 0; /* t2.js makes you immortal */ const by = Sick.chance('air', 1e9); check(by && Sick.has(by), 'chance ' + Sick.me().calm); Sick.cure(by, 1); Sick.me().im = {}; Game.save.hp = 6; Sick.give('cholera', { now: 1, dx: 1 }); Sick.me().have.cholera.t = 300; step(240); check(!Sick.has(), 'still ill'); out.after = Math.round(Game.save.hp); out.dead = Game.killed || Sand.dead;
// the death screen runs its course and you are on your feet again
for (let i = 0; i < 60 && (Sand.dead || Game.down); i++) { step(5); await new Promise(r => setTimeout(r, 100)); } check(!Sand.dead && !Game.down && Game.save.hp > 20, 'stuck in hospital'); out.card = $('card').innerText.slice(0, 120); UI.card(null); step(20); check(Game.pace === 1, 'still slow');
Game.store(); check(JSON.parse(localStorage.getItem(typeof CityScale === 'object' ? CityScale.save : 'wgt')).sick.met.cholera, 'not saved');
return out;
