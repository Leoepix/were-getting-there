// Run in a fresh rig page with ./j -f dev-search.js. No save or network required.
const G = Game, D = DevUI, wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const check = (ok, label) => { if (!ok) throw Error(label); };
G.hold = true;
if (G.mode === 'title') G.begin(false);
for (let n = 0; n < 80 && (!G.space || UI.fading); n++) await wait(100);
UI.card(null);
if (Talk.on) Talk.end(1);
if (G.mode !== 'street') { Dev.leave(); G.toStreet(0, 60, 0, { full: true }); }
G.step(.05);
if (!Dev.on) Dev.toggle();
check(Dev.on, 'Dev mode did not open');

const input = (id, value) => { const e = $(id); e.value = value; e.dispatchEvent(new Event('input')); };
const search = value => input('dev-search', value);
const visible = selector => [...$('dvb').querySelectorAll(selector)].filter(e => e.getClientRects().length);
const button = label => visible('button').find(b => b.textContent === label);
const missions = D.missions, places = D.places;
let runs = 0;
try {
  D.TABS.push(['extra', 'Extension']);
  D.extra = () => D.h('Test action') + D.seg([D.b('New control', () => runs++)]);
  D.missions = () => [...missions.call(D), { k: 'Extension', n: 'Late mission', s: 'Done', d: true, start: () => runs++, reset: () => runs++ }];
  D.places = () => [...places.call(D), { c: 'Extension', n: 'Late place', s: 'Map', f: 'late place', more: [['Visit', () => runs++]] }];
  D.kind = 'Friends'; D.todo = 1; D.mq = 'ignored'; D.open('go');
  input('dq', '39.95, -75.16');
  check(visible('#dvl .w').length === 1, 'Local coordinates');
  search('NoSuchDevControl'); check(visible('#dev-empty').length, 'No matches');
  search('CONTROL  extension');
  $('dev-search').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  check(document.activeElement === button('New control') && !runs, 'Enter must only focus a result');
  button('New control').click();
  search('late mission'); button('Reset').click();
  search('late place'); button('Visit').click();
  check(runs === 3, 'New tab, mission and place callbacks');
  search('vehicles bicycle'); check(button('Ride a bike'), 'Vehicle search');
  search('world graphics'); check(visible('section[data-tab="sky"] button').length, 'Wrapped World tab');
  search('reports'); check(document.querySelector('#devp footer .dev-match'), 'Fixed controls');
  search(''); check($('dq').value === '39.95, -75.16' && D.kind === 'Friends' && D.todo && D.mq === 'ignored', 'Local filters survived');

  Heat.add(2, 'Test');
  const c = { x: G.P.x, y: G.P.y, z: G.P.z, a: 0, m: Heat.mesh() };
  W.city.add(c.m); Heat.cops.push(c); Law.out(c, Heat.n);
  search('drop police heat');
  check(Heat.n && Heat.cops.length && Law.a.length, 'Typing cannot clear a pursuit');
  button('Drop police heat').click();
  check(!Heat.n && !Heat.cops.length && !Law.a.length, 'Patrol cars and officers must leave');
  return 'Dev menu search and police heat passed';
} finally {
  D.TABS.pop(); delete D.extra; D.missions = missions; D.places = places;
  D.kind = 'All'; D.todo = 0; D.q = D.mq = '';
  Heat.wipe(); D.close();
}
