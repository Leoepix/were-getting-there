/* ./j -f guest.js on a fresh rig page. Play through the street interaction,
   including the setup and replay cards. Only the inputs are simulated. */
TT.start();
const check = (ok, why) => { if (!ok) throw Error(why); };
const tick = () => Game.step(1 / 30);
const click = id => $(id).click();
const pin = cityPins().find(p => p.k === 'deadair');
check(pin && MapV.cat('extra', pin) === 'game', 'Missing game pin');
const spot = DevUI.places().find(p => p.n === pin.name);
check(spot && !solidAt(spot.x, spot.z, .35), 'Blocked approach');
Game.toStreet(spot.x, spot.z, spot.a);
const hp = Game.save.hp, count = Game.count(), ug = W.ug, parent = W.cam.parent;
function enter() {
  Game.inter();
  check(UI._p === 'Meet Leor', 'Wrong E prompt');
  Game.onKey('e');
  check(Talk.on && Talk.who === 'Leor', 'Wrong speaker');
  Talk.key('e');
  check(Mini.id === 'deadair' && UI.open === 'card', 'No setup card');
  click('mgo');
  check(Mini.cur === MGS.deadair && !Mini.wantsLock(), 'Did not start');
}
function outside() {
  check(!Mini.cur && Game.mode === 'street' && !UI.open && !Snd.quiet, 'Stuck in game');
  check(W.group.visible && W.cam.parent === parent && W.ug === ug && !Mini.S.g.parent, 'Scene leak');
  check(hp === Game.save.hp && count === Game.count(), 'Changed city progress');
}
enter();
tick();
Game.onKey('escape');
const time = Mini.S.clock;
tick();
check(UI.open && time === Mini.S.clock, 'No pause');
click('qk');
tick();
check(Mini.S.clock > time, 'No resume');
Mini.quit();
click('qr');
check(Mini.S.clock === 0 && Mini.S.life === 5, 'Restart');
Mini.quit();
click('ql');
outside();

function play(stopAt, pointer, misses) {
  const S = Mini.S, phases = new Set();
  let strikes = 0;
  for (let n = 0; n < 3000 && Mini.cur; n++) {
    phases.add(S.boss + ':' + S.phase);
    if (S.boss < stopAt) {
      if (S.phase === 'dodge' && S.danger.includes(S.lane)) {
        const i = [0, 1, 2].find(i => !S.danger.includes(i));
        if (pointer) {
          const k = clamp(1.38 / W.cam.aspect, 1, 1.76);
          Object.assign(Inp.mini, { x: 640 + (i - 1) * 214 * k, y: 360 + 278 * k, hit: true });
        } else Inp.t.add(i < S.lane ? 'a' : 'd');
      }
      if (S.phase === 'counter' && (!misses || phases.has('0:miss'))) {
        if (pointer) Inp.mini.hit = true;
        else Inp.t.add(' ');
        strikes++;
      }
    }
    tick();
  }
  check(!Mini.cur && UI.open === 'card', 'Run never ended');
  check(S.score === (stopAt === 2 ? 5 : 0), 'Wrong score');
  if (stopAt === 2) {
    check(strikes === 10 && phases.has('1:echo'), 'Skipped attacks');
    check(phases.has('0:scare') && phases.has('1:scare'), 'Missing encounter');
  } else check(S.boss === stopAt && !S.life, 'Wrong loss');
  if (misses) check(phases.has('0:miss'), 'No missed return');
}
enter();
play(0, false, false);
click('mre');
click('mgo');
play(1, false, false);
click('mok');
outside();
enter();
play(2, false, true);
click('mre');
click('mno');
outside();
check(!Mini.pend && Game.save.best.deadair === 5, 'Pending stars leaked out of replay');
enter();
play(2, true, false);
click('mok');
outside();
return 'Passed encounter, pause, restart, leave, both losses, missed return, keyboard and pointer wins, replay and cleanup';
