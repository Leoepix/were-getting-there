/* ./j -f guest.js on a fresh rig page with t2.js loaded. Uses a disposable
   save. Accelerates the damage checks, then plays both sets using inputs. */
TT.start();
const check = (ok, why) => { if (!ok) throw Error(why); };
const F = GuestFight, S = Game.save, P = Game.P;
const ticks = (n = 1) => { for (let i = 0; i < n; i++) Game.step(.05); };
const click = id => $(id).click();
const speak = () => Talk.key('e');
const pin = cityPins().find(p => p.k === 'deadair');
check(pin && MapV.cat('city', pin) === 'ppl' && !pin.d.includes('CJ'), 'Invitation pin');
const place = DevUI.places().find(p => p.n === pin.name);
check(place && !solidAt(place.x, place.z, .35), 'Street approach');
Game.toStreet(place.x, place.z, place.a);
const keys = Story.keys(), count = Game.count(), ice = Game.maxIce(), cash = S.cash;
const outside = () => {
  check(!Snd.score && !document.body.classList.contains('guest-break'), 'Set cleanup');
  check(!Under() && !F.on && !Combat.on && !Mini.cur && !UI.open && !F.scare && !Haz.a.length, 'Fight leaked');
  check(Game.mode === 'street' && W.city.visible && W.cam.parent === W.group && !Snd.quiet, 'Scene leak');
  check(Math.hypot(P.x - place.x, P.z - place.z) < 1 && count === Game.count() && keys === Story.keys(), 'City progress or location');
};
function enter(index, gentle = false) {
  Game.inter();
  check(UI._p === 'Meet Leor', 'Missing Leor');
  Game.onKey('e');
  check(Talk.on && Talk.who === 'Leor', 'Wrong speaker');
  speak();
  $('guestGentle').checked = gentle;
  click('guestGo');
  check(Combat.on && Under() === F && !Mini.cur && F.index === index && !UI.open, 'Not a combat encounter');
}
function at(n) {
  P.x = F.hood.x + n.x;
  P.z = n.z;
  P.kx = P.kz = 0;
  Game.inter();
}
function press() { Game.inter(); check(Game.act, 'Missing arena action'); Game.onKey('e'); }
function hit(e = Combat.boss) { Combat.hit(e, 100000, true); }
function knockout() {
  Game.inv = Game.blk = 0;
  Game.hurt(5000);
  check(UI.open === 'card' && Game.down, 'No KO card');
}
delete S.guest; // A save predating the encounter.
S.hp = 71;
S.ice = 1;
enter(0);
ticks(14);
check(F.scare && F.scare.parent === W.cam, "Missing apparition " + [F.time, F.gentle, !!Combat.boss, Combat.boss?.dead]);
Game.onKey('escape');
const t = F.time;
ticks();
check(UI.open && F.time === t, 'Pause advanced the set');
click('p-go');
ticks();
check(F.time > t, 'Did not resume');
Game.onKey('escape');
click('p-map');
outside();
check(S.hp === 71 && S.ice === 1, 'Lent resources escaped');
enter(0, true);
ticks(14);
check(!F.scare, 'Reduced scares ignored');
knockout();
click('guestRetry');
check(S.hp === Game.maxHp() && F.time === 0 && !Game.down, 'Retry did not reset');
for (const i of [2, 0]) {
  const e = Combat.boss;
  e.frz = 1;
  hit();
  const hp = e.hp;
  hit();
  check(hp > 0 && hp === e.hp && F.shield === 'scream', 'Bypassed shield');
  const n = F.pads[i];
  at(n);
  ticks();
  check(F.lock && !Game.act, 'Early discharge');
  at({ x: 0, z: 0 });
  ticks(42);
  check(n.state === 'charged' && !Game.act, 'Scream did not land');
  at(n);
  press();
  check(n.state === 'spent' && !F.shield && !Game.act && F.wave, 'Return pulse');
  if (i === 2) {
    const z = F.wave.m.position.z;
    ticks(22);
    check(z !== F.wave.m.position.z, 'Wave did not advance');
    Game.onKey('escape');
    const frozen = F.wave.m.position.z;
    ticks(5);
    check(frozen === F.wave.m.position.z, 'Wave continued during pause');
    click('p-go');
  }
}
hit();
ticks(18);
check(Talk.who === 'CJ' && EN.guestHeadliner.name === 'CJ', 'Wrong headliner name');
check(Talk.on && S.guest.checkpoint && !Combat.on && !F.wave, 'Missing checkpoint');
const saved = JSON.parse(localStorage.getItem(CityScale.save));
check(saved.guest.checkpoint && Math.hypot(saved.pos[0] - place.x, saved.pos[1] - place.z) < .2, 'Wrong saved checkpoint');
check(saved.hp === 71 && saved.ice === 1, 'Stored borrowed health or ice');
speak();
speak();
check(F.index === 1 && Combat.on && !document.body.classList.contains('guest-break'), 'Missing headliner');
knockout();
click('guestLeave');
outside();
check(S.cash === cash && S.guest.checkpoint, 'Incorrect loss');
enter(1);
ticks(14);
check(F.scare, 'Second apparition');
hit();
check(F.shield === 'mix' && Combat.list.length === 4, 'Missing projections');
for (const i of [1, 2, 0]) {
  const pad = F.pads[i];
  const e = Combat.list.find(o => o.pad === pad);
  hit(e);
  check(pad.state === 'charged', 'Projection did not free the pad');
  at(pad);
  press();
  check(pad.state === 'spent', 'Channel still live');
}
hit();
check(F.shield === 'rescue' && !Combat.boss.dead, 'Skipped rescue');
at(F.ally.position);
press();
check(Game.boo === 100 && !F.shield, 'Rescue failed');
hit();
ticks(18);
check(!F.on && Talk.on, 'Missing final choice');
speak();
outside();
check(S.guest.wins === 1 && !S.guest.checkpoint && S.cash === cash + 2000 && S.guest.reward === 'crowd', 'First clear');
const paid = S.cash;
enter(0, true);
S.hp = 50;
Game.boo = 100;
Game.onKey('b');
check(S.hp === 80, 'BOO did not heal');
Game.onKey('b');
check(S.hp === 80, 'Empty BOO healed');
Game.onKey('escape');
click('p-map');
outside();

// No damage injection, invincibility or teleports on the replay. Aim, run,
// throw pretzels, dodge out of the scream and operate the mixer in person.
const rng = new RNG(441);
const random = Math.random;
Math.random = () => rng.r(0, 1);
const times = [];
try {
  enter(0, true);
  for (const index of [0, 1]) {
    let uses = 0, shots = 0;
    for (let i = 0; i < 3600 && F.on && Combat.on && !Game.down; i++) {
      const e = Combat.boss;
      Inp.k.clear();
      Inp.down = false;
      if (e.dead) { ticks(); continue; }
      const origin = F.hood.x;
      const dist = n => Math.hypot(origin + n.x - P.x, n.z - P.z);
      const live = F.pads.filter(n => n.state === 'target' || n.state === 'charged');
      live.sort((a, b) => dist(a) - dist(b));
      let pad = F.shield === 'rescue' ? F.ally.position : live[0];
      const copy = pad && Combat.list.find(o => !o.dead && o.pad === pad);
      const retreat = !!F.lock;
      const target = retreat ? { x: origin, z: 0 } : pad ? { x: origin + pad.x, z: pad.z } : e.m.position;
      const dx = target.x - P.x, dz = target.z - P.z, d = Math.hypot(dx, dz);
      P.yaw = Math.atan2(-dx, -dz);
      P.pitch = Math.atan2(d * d * .009 - (copy ? .34 : .08), Math.max(1, d));
      if (retreat || d > (pad && !copy ? 1.5 : 7)) {
        Inp.k.add('w');
        Inp.k.add('shift');
      } else if (!pad) {
        Inp.k.add('a');
        if (d < 3) Inp.k.add('s');
      }
      if (retreat && F.lock.t < .35 && Game.dashCd <= 0) Game.onKey('x');
      if (pad && !retreat && !copy && d < 2 && Game.act) { Game.onKey('e'); uses++; }
      if (!F.shield || copy) {
        Inp.down = true;
        if (Game.boo >= 100 && !F.shield) Game.onKey('b');
      }
      const cd = Game.cd;
      ticks();
      if (Game.cd > cd) shots++;
    }
    Inp.k.clear();
    Inp.down = false;
    check(!Game.down && !Combat.on && shots > 5 && uses === (index ? 4 : 2),
      'Replay set ' + index + ' failed at ' + F.time + 's, ' + shots + ' shots, ' + uses + ' actions, ' + F.shield + ', HP ' + S.hp);
    times.push(Math.round(F.time));
    if (!index) { speak(); speak(); }
  }
} finally { Math.random = random; }
outside();
check(S.guest.wins === 2 && S.cash === paid + 250 && S.guest.reward === 'crowd' && Game.maxIce() === ice, 'Repeat payout');
// Simulate having closed the game after the win, before choosing a perk.
S.guest.reward = '';
Game.inter();
Game.onKey('e');
check(Talk.on && Talk.ch.length === 2, 'Unclaimed reward was lost');
$('talk').querySelector('[data-i="1"]').click();
check(Game.maxIce() === ice + 3 && S.ice === Game.maxIce() && S.cash === paid + 250, 'Extra ice');
outside();
const mission = () => DevUI.missions().find(m => m.n === pin.name);
check(mission().d, 'Not in mission log');
mission().reset();
check(!mission().d && Game.maxIce() === ice, 'Dev reset');
mission().fin();
check(mission().d && Game.maxIce() === ice, 'Dev finish');
mission().start();
check(Talk.on && Talk.who === 'Leor', 'Dev start');
speak();
click('guestGo');
DevUI.stop();
outside();
return 'Passed both sets (' + times.join('s + ') + 's), shield gates, KO, retry, checkpoint, replay, perk and exit';
