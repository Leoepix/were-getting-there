// Run in a disposable profile with raw/t2.js loaded.
TT.start();
// Stand on the grass beside North 24th, clear of the bus lane.
TT.geo(39.9628, -75.1759, 0, .55, .05, -17);
const check = (v, msg) => { if (!v) throw Error(msg); };
const step = n => { for (let i=0; i<n; i++) Game.step(.05); };
const ids = Object.keys(Disasters.types);
const old = W.weather = 'snow';
Game.amb = 300;
UI.pause();
$('p-search').click();
$('setting-search').value = 'tsunami';
$('setting-search').dispatchEvent(new Event('input'));
check(!$('p-disasters').hidden, 'search');
$('p-disasters').click();
const selector = $('disaster-rate');
selector.value = 'off';
selector.dispatchEvent(new Event('change'));
check(JSON.parse(localStorage.getItem(CityScale.save)).disasters.rate === 'off', 'rate not saved');
$('disaster-back').click();
$('p-go').click();
Sand.menu();
$('sb-disasters').click();
const play = id => {
  const card = document.querySelector('[data-disaster="' + id + '"]');
  card.click();
  check(card.getAttribute('aria-pressed') === 'true' && !Disasters.current, 'selection should wait for Start');
  check(!$('disaster-start').disabled, 'unexpected launch restriction');
  $('disaster-start').click();
};
play('tornado');
step(5);
const watch = Disasters.current;
UI.pause();
step(12);
check(Disasters.current === watch && watch.t < -5.7, 'clock ran in pause');
$('p-disasters').click();
$('disaster-stop').click();
check(!Disasters.current && !$('disaster-alert') && !W.squall && !watch.scene.root.parent, 'stop left a storm behind');
const result = {};
for (const id of ids) {
  Game.save.hp = Game.maxHp();
  Game.inv = 0;
  play(id);
  const e = Disasters.current;
  check(e && e.id === id, 'could not start ' + id);
  step(40);
  check(e.t < 0 && Game.save.hp === Game.maxHp() && $('disaster-alert'), 'unsafe warning');
  // Exercise a complete quake including aftershocks. Sample the dangerous phase of the other events.
  if (id !== 'earthquake') e.t = ({tornado:10, hurricane:2, tsunami:7.8, volcano:19, hailstorm:3})[id];
  step(32);
  Game.draw();
  if (id === 'earthquake') step(Math.ceil((e.def.seconds - e.t) / .05));
  result[id] = { hp:Game.save.hp, props:e.broken };
  if (id !== 'earthquake') e.t = e.def.seconds - .1;
  step(6);
  check(!Disasters.current && !e.scene.root.parent && !$('disaster-alert'), 'not cleaned up ' + id);
  check(!W.squall && W.weather === old, 'weather leak');
  check(Disasters.state().survived[id] === 1, 'missing survival ' + id + ' ' + JSON.stringify({
    t:e.t, hp:Game.save.hp, mode:Game.mode, act:Disasters.blocked(), card:$('card').innerText.slice(0,130), mission:Miss.on?.n, heat:Heat.n
  }));
  UI.pause();
  $('p-disasters').click();
}
check(Object.keys(JSON.parse(localStorage.getItem(CityScale.save)).disasters.survived).length===6, 'survival save');
check(result.earthquake.hp < Game.maxHp(), 'quake did no damage');
$('disaster-resume').click();
// A new ride starts inside the First stop mission. Manual launches must work
// without ending it, and the explicit skip must persist even in the practice fight.
TT.at(...Learn.start9());
Learn.begin(1);
UI.pause();
check($('p-skip-tutorial'), 'tutorial skip missing');
$('p-disasters').click();
play('volcano');
step(125);
check(Disasters.current?.t > 0 && Miss.on?.learn && o9().step === 1, 'manual launch during First stop');
Disasters.stop();
Learn.hit9 = 1;
Learn.go(2);
check(Combat.on && Combat.o.learn, 'practice fight');
UI.pause();
$('p-skip-tutorial').click();
check(!Combat.on && !Miss.on && !Learn.m && !Learn.sg && !UI.open, 'tutorial cleanup');
check(JSON.parse(localStorage.getItem(CityScale.save)).open9.step === 9, 'skip not saved');
UI.pause();
check(!$('p-skip-tutorial'), 'tutorial skip still visible');
$('p-go').click();
return result;
