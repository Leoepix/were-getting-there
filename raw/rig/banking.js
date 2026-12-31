// Run with ./j -f banking.js in a fresh rig page. Uses the disposable test save.
const check = (ok, label) => { if (!ok) throw Error(label); };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
Game.hold = true;
if (Game.mode === 'title') Game.begin(false);
for (let i = 0; i < 80 && (!Game.space || UI.fading); i++) await wait(100);
UI.card(null);
if (Talk.on) Talk.end(1);
const S = Game.save, b = S.bank, sites = Bank.sites;
const atms = sites.filter(s => s.k === 'atm'), x = sites.find(s => s.k === 'exchange');
check(atms.length >= 6 && x, 'ATM and trading floor placement');
function visit(s) {
  const dx = Math.sin(s.ry), dz = Math.cos(s.ry);
  const length = s.k === 'exchange' ? 5 : 1;
  Game.toStreet(s.x + dx * length, s.z + dz * length, s.ry);
  const p = Game.P;
  for (let i = 0; i < length * 10; i++) {
    p.x -= dx / 10; p.z -= dz / 10;
    Game.space.collide(p);
    p.y = groundY(p.x, p.z, p.y);
  }
  Game.inter();
  check(Math.hypot(p.x - s.x, p.z - s.z) < .6, s.name + ' approach is blocked');
  Game.act?.();
  check($('bk'), 'Cannot use ' + s.name + ' · ' + $('prompt').textContent);
}
for (const s of atms) {
  visit(s);
  check($('bk-deposit'), 'ATM controls');
  $('bk-exit').click();
}
S.cash = 300;
visit(atms[0]);
$('bk-amount').value = '200'; $('bk-deposit').click();
$('bk-amount').value = '25'; $('bk-withdraw').click();
$('bk-debit').click();
check(b.balance === 175 && S.cash === 125 && b.debit, 'Deposit and withdrawal');
$('bk-exit').click();
const item = 'shoes';
Game.buy(item);
check(S.items[item] && b.balance === 175 - ITEMS[item][1] && S.cash === 125, 'Debit at store');
const prior = b.balance;
Game.menu({ kind: 'mart', name: 'Lunch', food: [['Pretzel', 3, 5]] });
check($('card').querySelector('.lead').textContent.includes('Debit'), 'Food payment source');
$('card').querySelector('[data-i]').click();
check(b.balance === prior - 3 && S.cash === 125, 'Debit at counter');
Bank.open();
$('bk').querySelector('[data-tab="plan"]').click();
$('bk').querySelector('[data-rate="10"]').click();
$('bk-exit').click();
Work.pay('dogs', 3);
check(b.contributions > 0 && b.match > 0, 'Paycheck');
const hall = PLACES.find(p => p.sites?.some(q => q[0] === x)); // in the 1:1 city the trading floor is indoors
if (hall) { Game.toStreet(x.x, x.z, x.ry); LivePlaces.enter(hall); for (let i = 0; i < 40 && (UI.fading || !Inn.on); i++) await wait(100); Object.assign(Game.P, { x: x.x, z: x.z, y: x.y }); Game.inter(); Game.act?.(); check($('bk'), 'Cannot use the floor · ' + $('prompt').textContent); }
else visit(x);
const before = b.balance;
$('bk').querySelector('[data-buy="0"]').click();
check(b.shares[0] === 1 && b.balance < before, 'Purchase on the trading floor');
$('bk').querySelector('[data-sell="0"]').click();
check(b.shares[0] === 0 && b.balance === before, 'Same-quote sale');
$('bk').querySelector('[data-tab="log"]').click();
check($('bk').querySelectorAll('.bk-list li').length === b.log.length, 'History');
$('bk').querySelector('[data-tab="find"]').click();
$('bk').querySelector('[data-pin="0"]').click();
check(S.wp?.n === sites[0].name, 'Set destination from banking');
const persisted = JSON.parse(localStorage.getItem(CityScale.save));
check(persisted.bank.balance === b.balance && persisted.bank.match === b.match, 'Persisted balances');
return 'PASS ' + atms.length + ' ATMs, debit at gear and food shops, payroll, exchange, history, route and save';
