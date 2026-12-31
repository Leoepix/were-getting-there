// Fresh rig only. Exercise the real street prompts, score cards and save.
const check = (ok, label) => { if (!ok) throw Error(label); };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
Game.hold = true;
if (Game.mode === 'title') Game.begin(false);
for (let i = 0; i < 80 && (!Game.space || UI.fading); i++) await wait(100);
UI.card(null);
if (Talk.on) Talk.end(1);
const S = Game.save, P = Game.P, fade = UI.fade, ids = ['friendscentral', 'manayunk', 'velvet', 'pulse'];
UI.fade = cb => cb?.();
function visit(id) {
  const d = INN[id], p = d.pos;
  check(p && d.P, 'Missing street door at ' + id);
  check(cityPins(true).some(q => q.k === 'inn' && q.name === d.n), 'Map pin at ' + id);
  const dx = Math.sin(p.ry), dz = Math.cos(p.ry);
  Game.toStreet(p.x + 2 * dx, p.z + 2 * dz, p.ry);
  for (let n = 0; n < 20; n++) {
    P.x -= .1 * dx; P.z -= .1 * dz;
    Game.space.collide(P);
    P.y = groundY(P.x, P.z, P.y);
  }
  check(Math.hypot(P.x - p.x, P.z - p.z) < .7, 'Foot approach blocked at ' + id);
  Game.inter(); Game.act?.();
  check(Inn.on && Inn.k === id, 'Cannot enter ' + id + ' from ' + $('prompt').textContent);
  check(!Inn.solid(P.x, P.z, .3), 'Blocked spawn ' + id);
  Inn.update(.05); Inn.after();
}
function use(prefix) {
  const t = Inn.th.find(q => typeof q.t === 'string' && q.t.startsWith(prefix) && !q.off?.());
  check(t, 'Missing interaction ' + prefix);
  Object.assign(P, { x: t.x, y: IY + t.y, z: t.z });
  Game.inter(); Game.act?.();
}
function leave(id) {
  check(s85().inn[id]?.sig, 'Unfinished landmark ' + id);
  check(S.career.earned.includes(id), 'No keepsake from ' + id);
  use('Walk out');
  check(!Inn.on, 'Missing exit ' + id);
}
visit('friendscentral');
for (let i = 0; i < 3; i++) use('Shelve in ' + (Inn.task.includes('Market') ? 'History' : Inn.task.includes('Murals') ? 'Art' : 'Transit'));
leave('friendscentral');
visit('manayunk');
use('Leave the parcel');
check(!s85().inn.manayunk.sig, 'Delivered an absent parcel');
use('Pick up parcel');
Object.assign(P, { x: IX + 3.7, y: IY, z: -2.7 });
for (let i = 0; i < 75; i++) {
  P.z -= .1; Inn.collide(P, .35);
  P.y = Inn.floor(P.x, P.z, P.y + .4);
}
check(Math.abs(P.y - IY - 3.55) < .1, 'Apartment stairs');
use('Leave the parcel');
leave('manayunk');
visit('velvet');
for (let i = 0; i < 3; i++) use('Set lights to ' + Inn.task.split(' ').pop());
leave('velvet');
visit('pulse');
use('Play Last train');
$('mno').click();
check(Inn.on && !s85().inn.pulse.sig, 'Canceled arcade game');
for (const name of ['Last train', 'Over the bridge', 'After hours']) {
  use('Play ' + name);
  check($('msetup').querySelectorAll('[data-s]').length === 2, name + ' set list');
  $('mgo').click();
  check(Game.mode === 'mini' && Mini.S.n.length && Mini.S.mu.len > 0, name + ' chart');
  Mini.S.score = Mini.D.star[0];
  Mini.finish();
  $('mok').click();
  check(Inn.on && Inn.k === 'pulse' && Game.mode === 'street', name + ' return');
  check(JSON.parse(localStorage.getItem(CityScale.save)).best[Mini.id] >= Mini.D.star[0], name + ' saved score');
}
leave('pulse');
check(!S.items.key85, 'Extra landmarks awarded city key');
const cash = S.cash, xp = Levels.progress().xp;
visit('pulse'); leave('pulse');
check(S.cash === cash && xp === Levels.progress().xp, 'Paid twice for a clear');
check(xp >= 130 && ids.every(id => S.levels.best['landmark:' + id]), 'Landmark XP');
UI.pause(); $('cr-open').click();
check($('career') && !$('career').querySelector('[data-train="stamina"]').disabled, 'Career opens with earned point');
const hp = Game.maxHp();
$('career').querySelector('[data-train="stamina"]').click();
check(Game.maxHp() === hp + 5, 'Stamina effect');
$('career').querySelector('[data-cr="equip"]').click();
const ice = Game.maxIce();
$('career').querySelector('[data-equip="pulse"]').click();
check(Game.maxIce() === ice + 1 && S.career.worn === 'pulse', 'Arcade gear');
$('cr-back').click();
check($('cr-open'), 'Back to Pause');
$('p-go').click();
check(!UI.open, 'Resume');
const saved = JSON.parse(localStorage.getItem(CityScale.save));
check(saved.career.worn === 'pulse' && saved.career.stamina === 1, 'Persisted upgrades');
// A randomly selected shift goal can award separate cash during Work.pay.
const goals=six().g;
six().g=[{k:'photo',n:0,d:false}];
const before=S.cash, wage=Math.round(JOB85.dogs.pay[2]*1.5);
const base=Math.round(wage*(Game.perk('cash')?1.5:1)), rate=Career.rate();
Work.pay('dogs', 3);
six().g=goals;
check(S.cash === before + base + Math.round(base * rate / 100), 'Actual wage bonus '+JSON.stringify({before,after:S.cash,base,rate}));
S.ice = Game.maxIce(); S.hp = Game.maxHp();
Career.open();
$('cr-reset').click();
check(S.hp === hp && Game.maxHp() === hp, 'Returning points clamps health');
$('career').querySelector('[data-cr="equip"]').click();
$('career').querySelector('[data-equip="pulse"]').click();
check(S.ice === ice && Game.maxIce() === ice, 'Unequipping clamps ice');
$('cr-close').click();
// All four extra buildings visited first. The original 12 still award the key.
for (const id in INN) if (!INN[id].extra && id !== 'dal') s85().inn[id] = { n: 1 };
Inn.enter('dal');
await wait(5200);
check(S.items.key85, 'Original twelve-building reward');
Inn.out();
UI.fade = fade;
return 'PASS four street entrances, activities, stairs, three arcade charts, one-time rewards, upgrades, wages, city key and save';
