// Run with ./j -f hud-perf.js on a fresh page.
const check = (ok, why) => { if (!ok) throw Error(why); };
Game.hold = true;
if (Game.mode === 'title') Game.begin(false);
for (let i = 0; i < 90 && (!Game.space || UI.fading); i++) await new Promise(r => setTimeout(r, 100));
$('io')?.click();
check(Game.mode === 'street' && Game.playing(), 'new street game');
Game.step(1 / 60);
const p = Game.P, yaw = p.yaw, guide = Game.guide;
Mini2.draw(.1);
const terrain = Mini2.terrain;
p.yaw += Math.PI / 2;
Game.guide = { wx: p.x + 45, wz: p.z - 15 };
Mini2.draw(.1);
check(terrain && terrain === Mini2.terrain, 'turning reuses streets');
check(Mini2.g.getImageData(190, 190, 1, 1).data[3] === 255, 'minimap draws');
p.yaw = yaw; Game.guide = guide;

const old = Hail.a, el = $('strip'), line = LN.L;
const watch = new MutationObserver(() => {});
try {
  Hail.a = Array.from({ length: 5 }, (_, i) => ({ t: 1 + i, l: line, ph: 'wait', d: 1 }));
  Hail.a.push({ t: 11, l: line, ph: 'dock', d: -1 });
  UI.strip(); UI.hud();
  check(el.querySelector('.arr em').textContent === 'BOARDING' && el.querySelectorAll('.arr b').length === 4, 'boarding first, four arrivals');
  for (const n of [el, $('vitals')]) watch.observe(n, { subtree: true, childList: true, attributes: true, characterData: true });
  for (let i = 0; i < 10; i++) { UI.strip(); UI.hud(); }
  check(!watch.takeRecords().length, 'unchanged HUD leaves DOM alone');
  Hail.a = []; UI.strip();
  check(el.style.display === 'none', 'empty stop');
  Game.veh = { rd: { vx: 3, vz: 4, gear: 1, rpm: 1430, grounded: true }, nos: .65 };
  UI.strip();
  const dash = el.firstElementChild;
  check(dash.querySelector('.speed span').textContent === '15', 'road speed');
  watch.takeRecords(); UI.strip();
  check(!watch.takeRecords().length, 'steady dashboard');
  Game.veh.rd.gear = -1; Game.veh.rd.grounded = false; Game.veh.nos = 0; Game.veh.nosOut = 1;
  UI.strip();
  check(dash === el.firstElementChild && dash.textContent.includes('Gear R') && dash.textContent.includes('AIR'), 'gear and air without replacing dashboard');
  check(dash.querySelector('.nos').getAttribute('aria-valuenow') === '0' && dash.textContent.includes('Charging'), 'nitrous depleted');
  Game.veh = { v: 6 }; UI.strip();
  check(!el.querySelector('.nos') && el.textContent.includes('17 mph'), 'bike');
  Game.veh.T = {}; UI.strip();
  check(el.style.display === 'none', 'bus driver');
} finally {
  watch.disconnect(); Game.veh = null; Hail.a = old; UI.strip();
}

UI.passport();
const path = MapV.L[0].h;
MapV.paths();
check(MapV.L[0].h === path, 'unchanged lines reuse map paths');
for (const scale of [.08, .3, .7, 2, 7]) {
  MapV.me(scale); MapV.draw();
  const { x, z, k, d, c } = MapV, K = k / d;
  const expected = STOPS.filter(s => !s.twin && (s.curb ? K >= .7 : s.line.kind === 'metro' || K >= .1)
    && Math.abs(s.x - x) * k < c.width / 2 + 20 && Math.abs(s.z - z) * k < c.height / 2 + 20);
  const actual = MapV.pts.filter(q => q.t === 'stop');
  check(actual.length === expected.length && actual.every((q, i) => q.o === expected[i]), 'stop coverage at ' + K);
}
UI.closePass();
return 'Passed HUD DOM reuse, vehicle and boarding states, minimap terrain cache and passport stop coverage';
