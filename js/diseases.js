/* diseases.js: catching things, spreading them and getting over them.
   ILL lists the diseases, CURES what helps, SHOTS the vaccines. Everything runs through Sick:
   the player's own illnesses are in save.sick (read it with Sick.me()), a pedestrian's is p.ill (read it with Sick.ill(p)).
   Quests: Sick.add(id, def) for a disease of their own, Sick.outbreak({...}) for a sick neighborhood, Sick.on(fn) to hear about it.
   The times are game seconds, far shorter than real ones. Run node --test raw/rig/diseases.test.cjs. */
'use strict';

/* n name, germ, inc seconds until you feel it, last seconds it takes on its own, sev 1 mild 2 bad 3 dangerous,
   pace walking speed, drain Health per ten seconds, sym what you notice, fx what others notice, how the way you catch it, in words,
   by the ways the game rolls for it, w how common it is among those (none: never at random),
   cure what shortens it (item: seconds that are left afterwards), ease what only helps for a while, bad a medicine that makes it worse,
   vax the vaccine, im seconds you stay immune (0: you can catch it again), fact one true thing */
const FOREVER = 1e9;
const ILL = {
  cold: { n: 'Common cold', germ: 'virus', inc: 40, last: 240, sev: 1, pace: .97, drain: 0, sym: ['Runny nose', 'Sneezing', 'Sore throat'], fx: ['sneeze'], by: ['air'], w: 10, cure: {}, ease: ['syrup', 'fever'], im: 900, how: 'From people close by who cough and sneeze', fact: 'Antibiotics do nothing for a cold. Rest does.' },
  flu: { n: 'Flu', germ: 'virus', inc: 50, last: 480, sev: 2, pace: .85, drain: 1.2, sym: ['Fever', 'Aches everywhere', 'Cough'], fx: ['cough', 'fever'], by: ['air'], w: 6, cure: { flupill: 90 }, ease: ['fever', 'syrup'], vax: 'flu', im: 3600, how: 'From people close by who cough', fact: 'More than 200,000 people packed Broad Street for a parade on September 28, 1918. The flu tore through the city within days.' },
  covid: { n: 'COVID-19', germ: 'virus', inc: 60, last: 480, sev: 2, pace: .86, drain: 1, sym: ['Cough', 'Fever', 'No sense of smell'], fx: ['cough', 'fever'], by: ['air'], w: 5, cure: { covidpill: 100 }, ease: ['fever', 'syrup'], vax: 'covid', im: 2400, how: 'Through the air, mostly indoors and in crowds', fact: 'A mask and an open window both cut the risk.' },
  mumps: { n: 'Mumps', germ: 'virus', inc: 120, last: 420, sev: 2, pace: .9, drain: .6, sym: ['Swollen cheeks', 'Sore jaw', 'Fever'], fx: ['swell', 'fever'], by: ['air'], w: 3, cure: {}, ease: ['fever'], vax: 'mmr', im: FOREVER, how: 'From spit: coughs, shared cups, close talking', fact: 'There is no medicine that cures it. Stay away from people for five days after the swelling starts.' },
  measles: { n: 'Measles', germ: 'virus', inc: 110, last: 480, sev: 3, pace: .82, drain: 1.4, sym: ['High fever', 'Red eyes', 'Rash'], fx: ['cough', 'fever', 'spots'], by: ['air'], w: .8, cure: {}, ease: ['fever'], vax: 'mmr', im: FOREVER, how: 'Through the air, even after the sick person has left', fact: 'One of the most contagious diseases there is. Two shots prevent nearly all of it.' },
  pox: { n: 'Chickenpox', germ: 'virus', inc: 110, last: 420, sev: 1, pace: .94, drain: .4, sym: ['Itchy blisters', 'Tiredness', 'Fever'], fx: ['itch', 'spots'], by: ['air'], w: 1.5, cure: {}, ease: ['calamine', 'fever'], vax: 'pox', im: FOREVER, how: 'From somebody who has it, by air or touch', fact: 'The virus stays in the body and can come back years later as shingles.' },
  pertussis: { n: 'Whooping cough', germ: 'bacteria', inc: 90, last: 600, sev: 2, pace: .88, drain: .8, sym: ['Coughing fits', 'A whoop when you breathe in'], fx: ['cough', 'cough'], by: ['air'], w: 1.5, cure: { azi: 90 }, ease: ['syrup'], vax: 'tdap', im: 3600, how: 'From people close by who cough', fact: 'It has been called the hundred-day cough.' },
  strep: { n: 'Strep throat', germ: 'bacteria', inc: 50, last: 420, sev: 2, pace: .93, drain: .7, sym: ['Throat on fire', 'Fever', 'No cough at all'], fx: ['fever'], by: ['air'], w: 4, cure: { amox: 60 }, ease: ['fever'], im: 300, how: 'From spit and close contact', fact: 'A sore throat with no cough is a reason to get tested.' },
  pneumonia: { n: 'Pneumonia', germ: 'bacteria', inc: 60, last: 660, sev: 3, pace: .75, drain: 2, sym: ['Short of breath', 'Chest pain', 'Fever'], fx: ['cough', 'fever'], by: [], cure: { amox: 120, drip: 40 }, ease: ['fever'], vax: 'pneumo', im: 600, how: 'Often after a flu or COVID you didn’t treat', fact: 'It can follow a virus just as you think you are over it.' },
  mening: { n: 'Bacterial meningitis', germ: 'bacteria', inc: 60, last: 720, sev: 3, pace: .65, drain: 4, sym: ['Stiff neck', 'Splitting headache', 'Light hurts'], fx: ['fever'], by: ['air'], w: .3, cure: { drip: 40 }, ease: [], vax: 'mening', im: 3600, how: 'From long, close contact: dorms, barracks, shared drinks', fact: 'An emergency. Hours matter, and only a hospital drip treats it.' },
  tb: { n: 'Tuberculosis', germ: 'bacteria', inc: 200, last: 1500, sev: 3, pace: .88, drain: .8, sym: ['A cough that won’t quit', 'Night sweats', 'Weight loss'], fx: ['cough'], by: ['air'], w: .5, cure: { tbpill: 240 }, ease: ['syrup'], im: 0, how: 'Through the air, usually after a long time in the same room', fact: 'Real treatment takes months, and stopping early lets it come back stronger.' },
  mono: { n: 'Mono', germ: 'virus', inc: 120, last: 720, sev: 1, pace: .86, drain: 0, sym: ['Exhausted', 'Sore throat', 'Swollen neck'], fx: ['swell'], by: ['kiss'], w: 5, cure: {}, ease: ['fever'], im: FOREVER, how: 'Kissing and shared drinks', fact: 'They call it the kissing disease.' },
  pinkeye: { n: 'Pink eye', germ: 'bacteria', inc: 30, last: 240, sev: 1, pace: .98, drain: 0, sym: ['Pink, sticky eye', 'Gritty feeling'], fx: ['itch'], by: ['air'], w: 3, cure: { drops: 25 }, ease: [], im: 120, how: 'From hands, handrails and rubbing your eyes', fact: 'It can also come from a virus, and then drops for bacteria don’t help.' },
  noro: { n: 'Norovirus', germ: 'virus', inc: 40, last: 200, sev: 2, pace: .78, drain: 2.2, wet: 1, sym: ['Throwing up', 'Cramps', 'The runs'], fx: ['vomit'], by: ['air', 'food'], w: 3, cure: {}, ease: ['ors', 'bismuth'], im: 600, how: 'From food, handrails and people who have it', fact: 'Hand sanitizer barely touches it. Soap and water do.' },
  salmonella: { n: 'Salmonella', germ: 'bacteria', inc: 45, last: 300, sev: 2, pace: .82, drain: 1.8, wet: 1, sym: ['Cramps', 'Fever', 'The runs'], fx: ['vomit', 'fever'], by: ['food'], w: 6, cure: {}, ease: ['ors', 'bismuth'], im: 120, how: 'From undercooked chicken and eggs', fact: 'Most people get over it with fluids alone.' },
  ecoli: { n: 'E. coli', germ: 'bacteria', inc: 60, last: 360, sev: 3, pace: .78, drain: 2.2, wet: 1, sym: ['Bad cramps', 'Bloody runs'], fx: ['vomit'], by: ['food', 'river'], w: 2, cure: { drip: 60 }, ease: ['ors'], bad: ['amox', 'azi', 'doxy'], im: 120, how: 'From undercooked beef, raw greens and dirty water', fact: 'With the strain called O157, antibiotics can make things worse.' },
  hepa: { n: 'Hepatitis A', germ: 'virus', inc: 160, last: 600, sev: 2, pace: .84, drain: .8, sym: ['Yellow eyes', 'No appetite', 'Tired'], fx: ['yellow'], by: ['food', 'flood'], w: 1.5, cure: {}, ease: ['ors'], vax: 'hepa', im: FOREVER, how: 'From food or water touched by unwashed hands', fact: 'Once you have had it, you can’t get it again.' },
  cholera: { n: 'Cholera', germ: 'bacteria', inc: 45, last: 540, sev: 3, pace: .65, drain: 5, wet: 1, sym: ['Watery runs', 'Very thirsty', 'Leg cramps'], fx: ['vomit', 'cramp'], by: ['flood'], w: 10, cure: { drip: 30, doxy: 90 }, ease: ['ors'], vax: 'cholera', im: 1800, how: 'From dirty water, above all after a flood', fact: 'It kills by drying you out. With quick rehydration more than 99 in 100 people survive.' },
  typhoid: { n: 'Typhoid fever', germ: 'bacteria', inc: 100, last: 660, sev: 3, pace: .75, drain: 1.8, sym: ['Rising fever', 'Headache', 'Stomach pain'], fx: ['fever'], by: ['flood'], w: 3, cure: { azi: 110 }, ease: ['fever', 'ors'], vax: 'typhoid', im: 1200, how: 'From water and food fouled by sewage', fact: 'Philadelphia had thousands of cases a year until it began to filter its river water.' },
  giardia: { n: 'Giardia', germ: 'parasite', inc: 90, last: 540, sev: 1, pace: .9, drain: .8, wet: 1, sym: ['Bloating', 'Greasy runs', 'Burps like eggs'], fx: ['cramp'], by: ['river', 'flood'], w: 5, cure: { metro: 50 }, ease: ['ors', 'bismuth'], im: 0, how: 'From swallowing creek or river water', fact: 'A clear creek is not a clean creek.' },
  lepto: { n: 'Leptospirosis', germ: 'bacteria', inc: 100, last: 540, sev: 3, pace: .78, drain: 1.6, sym: ['Fever', 'Sore calves', 'Red eyes'], fx: ['fever', 'yellow'], by: ['flood', 'river'], w: 3, cure: { doxy: 80, drip: 50 }, ease: ['fever'], im: 600, how: 'From water that rats have been in, through a cut', fact: 'Cases go up after floods.' },
  lyme: { n: 'Lyme disease', germ: 'bacteria', inc: 140, last: 1200, sev: 2, pace: .86, drain: .4, sym: ['Bull’s-eye rash', 'Aching joints', 'Tired'], fx: ['spots'], by: ['tick'], w: 10, cure: { doxy: 90 }, ease: ['fever'], im: 0, how: 'From a deer tick in the woods or tall grass', fact: 'Pennsylvania reports more cases than almost any other state.' },
  westnile: { n: 'West Nile virus', germ: 'virus', inc: 90, last: 480, sev: 2, pace: .85, drain: .8, sym: ['Fever', 'Headache', 'Stiff'], fx: ['fever'], by: ['mosq'], w: 10, cure: {}, ease: ['fever'], im: FOREVER, how: 'From a mosquito, mostly at dusk near water', fact: 'There is no vaccine for people. Repellent is the best you can do.' },
  rabies: { n: 'Rabies', germ: 'virus', inc: 420, last: 150, sev: 3, pace: .7, drain: 9, sym: ['Afraid of water', 'Confused', 'Can’t swallow'], fx: ['fever'], by: ['bite'], w: 10, cure: {}, pre: { pep: 1 }, ease: [], im: 3600, how: 'From the bite of an infected animal', fact: 'The shots work if you get them before you feel sick. After that almost nobody survives.' },
  tetanus: { n: 'Tetanus', germ: 'bacteria', inc: 180, last: 720, sev: 3, pace: .6, drain: 3, sym: ['Locked jaw', 'Stiff back', 'Spasms'], fx: ['cramp'], by: ['wound'], w: 3, cure: { drip: 80 }, pre: { wash: 1, drip: 1 }, ease: [], vax: 'tdap', im: 0, how: 'From dirt in a deep cut', fact: 'You need a booster every ten years. When was yours?' },
  staph: { n: 'Staph infection', germ: 'bacteria', inc: 70, last: 480, sev: 2, pace: .9, drain: 1.4, sym: ['Hot, swollen cut', 'Pus', 'Fever'], fx: ['fever'], by: ['wound'], w: 8, cure: { doxy: 70 }, pre: { wash: 1 }, ease: ['fever'], im: 0, how: 'From a cut nobody cleaned', fact: 'Some strains, called MRSA, shrug off the usual antibiotics.' },
  legion: { n: 'Legionnaires’ disease', germ: 'bacteria', inc: 100, last: 660, sev: 3, pace: .75, drain: 2, sym: ['Cough', 'High fever', 'Short of breath'], fx: ['cough', 'fever'], by: ['mist'], w: 10, cure: { azi: 90 }, ease: ['fever'], im: 600, how: 'From mist out of old plumbing and cooling towers, not from people', fact: 'It got its name here: an American Legion convention at the Bellevue-Stratford on Broad Street in July 1976.' },
  ringworm: { n: 'Ringworm', germ: 'fungus', inc: 60, last: 600, sev: 1, pace: 1, drain: 0, sym: ['Itchy ring on your skin'], fx: ['itch'], by: ['touch'], w: 5, cure: { antifungal: 40 }, ease: ['calamine'], im: 0, how: 'From mats, seats and locker rooms', fact: 'There is no worm. It’s a fungus.' },
  scabies: { n: 'Scabies', germ: 'parasite', inc: 90, last: 900, sev: 1, pace: .97, drain: 0, sym: ['Itching, worse at night', 'Tiny lines on your wrists'], fx: ['itch'], by: ['touch'], w: 3, cure: { mitecream: 40 }, ease: ['calamine'], im: 0, how: 'From skin contact and shared bedding', fact: 'Everybody at home gets treated at once, or it goes round again.' }
};

/* n name, p price, q doses in it, rx needs a doctor, here given at the clinic on the spot, for what it is */
const CURES = {
  fever: { n: 'Fever reducer', p: 6, q: 4, d: 'Takes the edge off a fever and aches.' },
  syrup: { n: 'Cough syrup', p: 7, q: 4, d: 'Quiets a cough. Doesn’t cure it.' },
  ors: { n: 'Rehydration salts', p: 4, q: 4, d: 'Salt, sugar, clean water. What saves people with cholera.' },
  bismuth: { n: 'Pink stomach liquid', p: 6, q: 3, d: 'Calms a stomach that wants out.' },
  calamine: { n: 'Calamine lotion', p: 5, q: 4, d: 'For anything that itches.' },
  antifungal: { n: 'Antifungal cream', p: 8, q: 1, d: 'Clears up ringworm.' },
  wash: { n: 'Wound cleaning kit', p: 5, q: 3, d: 'Use it soon after you are hurt and the cut stays clean.' },
  mask: { n: 'Masks', p: 5, q: 5, d: 'Ten minutes each. You catch far less, and you spread less.', wear: 600 },
  spray: { n: 'Bug spray', p: 6, q: 3, d: 'Ten minutes each. Keeps ticks and mosquitoes off.', wear: 600 },
  tabs: { n: 'Water purifying tablets', p: 5, q: 6, d: 'Used by themselves when you eat or drink where the water is bad.' },
  amox: { n: 'Amoxicillin', p: 14, q: 1, rx: 1, anti: 1, d: 'Antibiotic. Strep throat, pneumonia.' },
  azi: { n: 'Azithromycin', p: 16, q: 1, rx: 1, anti: 1, d: 'Antibiotic. Whooping cough, Legionnaires’, typhoid.' },
  doxy: { n: 'Doxycycline', p: 16, q: 1, rx: 1, anti: 1, d: 'Antibiotic. Lyme, cholera, staph, leptospirosis.' },
  metro: { n: 'Metronidazole', p: 14, q: 1, rx: 1, d: 'Clears out giardia. No beer with it.' },
  flupill: { n: 'Flu antiviral', p: 22, q: 1, rx: 1, d: 'Shortens the flu.' },
  covidpill: { n: 'COVID antiviral', p: 24, q: 1, rx: 1, d: 'Shortens COVID-19.' },
  tbpill: { n: 'TB course', p: 30, q: 1, rx: 1, d: 'Four drugs, taken to the end.' },
  drops: { n: 'Antibiotic eye drops', p: 12, q: 1, rx: 1, d: 'For pink eye.' },
  mitecream: { n: 'Permethrin cream', p: 13, q: 1, rx: 1, d: 'Neck to toes, overnight. Ends scabies.' },
  drip: { n: 'Hospital drip', p: 60, here: 1, d: 'Fluids and strong medicine straight into the arm.' },
  pep: { n: 'Rabies shots', p: 45, here: 1, d: 'After a bite, before you feel anything.' }
};
const SHOTS = {
  mmr: ['MMR', 25, 'Measles and mumps', .93], flu: ['Flu shot', 12, 'Flu', .5], covid: ['COVID shot', 12, 'COVID-19', .55], tdap: ['Tdap booster', 22, 'Tetanus and whooping cough', .9],
  pox: ['Chickenpox shot', 25, 'Chickenpox', .9], hepa: ['Hepatitis A shot', 25, 'Hepatitis A', .95], pneumo: ['Pneumococcal shot', 25, 'Most pneumonia', .7], mening: ['Meningitis shot', 28, 'Bacterial meningitis', .85],
  cholera: ['Cholera vaccine', 28, 'Cholera, for a while', .8], typhoid: ['Typhoid vaccine', 25, 'Typhoid fever', .7]
};

const Sick = (() => {
  const RATES = { off: 0, rare: .4, normal: 1, often: 2.6 }, REST = 300, EASE = 150, NEAR = 2.4;
  const FEEL = { cough: '*cough*', sneeze: 'ACHOO!', vomit: '*hurl*', itch: '*scratch*', swell: 'My jaw…', fever: 'So hot…', cramp: 'Ow, my gut', spots: '*scratch*', yellow: '…' };
  const NAME = 'Get Well Walk-In Clinic';
  const num = (v, lo, hi, or) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
  const now = () => Game.save.stats.time || 0;
  const roll = p => Math.random() < p;

  /* ---------------- the save ---------------- */
  const fresh = () => ({ rate: 'normal', have: {}, im: {}, vax: {}, kit: {}, rx: {}, met: {}, calm: 0, mask: 0, spray: 0, helped: 0 });
  SAVE0_EXTRA.sick = fresh(); Game.save.sick = fresh();
  let known = null;
  function me() {
    let s = Game.save.sick; if (s && s === known) return s;
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = Game.save.sick = {};
    const obj = k => s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) ? s[k] : {}, keep = (k, from, f) => { const o = obj(k), r = s[k] = {}; for (const id in o) if (Object.hasOwn(from, id)) { const v = f(o[id], id); if (v) r[id] = v; } };
    if (!Object.hasOwn(RATES, s.rate)) s.rate = 'normal';
    keep('have', ILL, (h, id) => h && typeof h === 'object' && { inc: num(h.inc, 0, 1e4, 0), left: num(h.left, 0, 1e4, ILL[id].last), t: num(h.t, 0, 1e5, 0), ease: num(h.ease, 0, 1e4, 0), dx: h.dx ? 1 : 0, took: h.took ? 1 : 0 });
    keep('im', ILL, v => num(v, 0, 1e10, 0)); keep('vax', SHOTS, v => v ? 1 : 0); keep('rx', CURES, v => v ? 1 : 0); keep('met', ILL, v => v ? 1 : 0); keep('kit', CURES, v => Math.floor(num(v, 0, 99, 0)));
    s.calm = num(s.calm, 0, 1e4, 0); s.mask = num(s.mask, 0, 1e4, 0); s.spray = num(s.spray, 0, 1e4, 0); s.helped = Math.round(num(s.helped, 0, 1e6, 0));
    return known = s;
  }
  const list = () => Object.keys(me().have), felt = () => list().filter(id => !(me().have[id].inc > 0));
  const has = id => id ? Object.hasOwn(me().have, id) : list().length > 0;
  const stage = id => { const h = me().have[id], D = ILL[id]; return !h || h.inc > 0 ? 0 : D.sev < 2 || h.took ? 1 : h.t > Math.min(180, D.last * .35) ? D.sev : 1; };

  /* ---------------- who listens ---------------- */
  const ears = [], tell = (what, id, p) => { for (const f of ears) try { f(what, id, p); } catch (e) { console.error(e); } };
  const on = f => { ears.push(f); return () => { const i = ears.indexOf(f); if (i >= 0) ears.splice(i, 1); }; };
  /* a disease from another file. Leave out w and nobody catches it by chance. */
  function add(id, def) {
    if (def.vax && !Object.hasOwn(SHOTS, def.vax)) delete def.vax;
    ILL[id] = { germ: 'virus', inc: 60, last: 480, sev: 2, pace: .85, drain: 1, sym: [], fx: [], by: [], cure: {}, ease: [], im: 0, how: '', fact: '', ...def }; known = null; return ILL[id];
  }

  /* ---------------- getting it ---------------- */
  const solo = () => !Net.id, god = () => !!Dev.god || !!sb().god;
  const busy = () => !!(Combat.on || Final.on || GuestFight.on || Under() && Under() !== Inn || Sand.dead > 0 || Game.down);
  /* chance rolls leave alone whoever is new here, in the middle of something, or only just better */
  const open = () => RATES[me().rate] > 0 && !god() && !busy() && !Miss.on && Game.count() > 1 && !(me().calm > 0) && !list().length;
  function give(id, o = {}) {
    const s = me(), D = ILL[id]; if (!D || has(id)) return false;
    s.have[id] = { inc: o.now ? 0 : D.inc * (o.now === undefined ? rnd(.8, 1.25) : 1), left: D.last, t: 0, ease: 0, dx: o.dx ? 1 : 0, took: 0 };
    tell('catch', id); if (o.now) feel(id); UI.hud(); Game.store(); return true;
  }
  const guard = id => { const D = ILL[id], s = me(); return (D.vax && s.vax[D.vax] ? 1 - SHOTS[D.vax][3] : 1) * (s.im[id] > now() ? 0 : 1); };
  const airborne = id => ILL[id].by.includes('air');
  /* meet it once, with chance p. Vaccines, immunity and a mask count. */
  function expose(id, p = 1, o) {
    if (!ILL[id] || has(id) || god()) return false;
    return roll(p * guard(id) * (airborne(id) && me().mask > 0 ? .25 : 1)) && give(id, o);
  }
  /* one of the diseases that travel this way, the common ones more often */
  function draw(way) {
    const L = Object.keys(ILL).filter(id => ILL[id].w && ILL[id].by.includes(way)); let t = Math.random() * L.reduce((a, id) => a + ILL[id].w, 0);
    for (const id of L) if ((t -= ILL[id].w) < 0) return id; return L[L.length - 1];
  }
  const chance = (way, p, o) => { if (!open() || !roll(p * RATES[me().rate])) return false; const id = draw(way); return !!id && expose(id, 1, o) && id; };

  /* ---------------- having it ---------------- */
  function feel(id) {
    const D = ILL[id], h = me().have[id]; tell('ill', id);
    UI.toast(h.dx ? D.n : 'You feel sick', D.sym.join(', ') + '. ' + (h.dx ? 'Press Y, then Health.' : 'A walk-in clinic (✚ on the map) can say what it is.'), 6); Snd.play('bad'); show(D.fx[0]);
  }
  function cure(id, quiet) {
    const s = me(), D = ILL[id]; if (!has(id)) return false;
    delete s.have[id]; s.met[id] = 1; if (D.im) s.im[id] = now() + D.im; if (!list().length) s.calm = REST; mood = 1;
    tell('cured', id); if (!quiet) { Snd.play('good'); UI.toast('You’re over it', D.n + (D.im >= FOREVER ? '. You can’t catch it again.' : '. Take it easy for a bit.'), 4); } UI.hud(); Game.store(); return true;
  }
  /* what you do that other people can see */
  function show(fx) {
    const P = Game.P, D = EYE.p; if (fx === 'cough') cough(.3); else if (fx === 'sneeze') { Snd.nz(.16, 1500, { v: .12, a: .1 }); Snd.nz(.22, 2600, { v: .3, to: 700, del: .17 }); }
    else if (fx === 'vomit') { Snd.nz(.5, 420, { v: .3, to: 160, q: 2, a: .08 }); if (Game.mode === 'street' && !Game.veh) FX8.emit(16, V3(P.x - Math.sin(P.yaw) * .7, P.y + 1.2, P.z - Math.cos(P.yaw) * .7), { c: '#b7b95a', sp: 1.3, s: .09, g: 9, life: .8 }); slump = 2.5; }
    else if (fx === 'cramp') slump = 1.6; Game.shake(fx === 'cough' || fx === 'sneeze' ? .12 : .05);
    if (['cough', 'sneeze', 'vomit'].includes(fx) && solo()) for (const id of felt()) if (airborne(id)) for (const p of Peds.a) if (p.r && Math.abs(p.x - P.x) < NEAR && Math.abs(p.z - P.z) < NEAR && roll(me().mask > 0 ? .02 : .12)) infect(p, id);
  }
  const cough = v => { for (const del of [0, .2]) { Snd.nz(.11, 620, { v, to: 280, q: 1.4, del }); Snd.tone(170, .09, { v: v * .4, to: 95, type: 'triangle', del }); } };

  /* ---------------- medicine ---------------- */
  const bag = () => Object.keys(CURES).filter(id => me().kit[id] > 0);
  const no = (a, b) => { Snd.play('bad'); UI.toast(a, b, 3.4); return false; };
  /* what one medicine does to what you have. Returns the words for it. */
  function dose(id) {
    const s = me(), R = CURES[id]; let good = '', soft = '', bad = '';
    if (R.wear) { s[id] = (s[id] || 0) + R.wear; return [id === 'mask' ? 'Mask on' : 'Sprayed', 'Good for ten minutes.', 1]; }
    for (const q of list()) {
      const D = ILL[q], h = s.have[q];
      if (h.inc > 0) { if (D.pre && D.pre[id] || id in D.cure) { delete s.have[q]; good = 'Stopped before it started.'; tell('cured', q); } continue; }
      if (id in D.cure) { h.left = Math.min(h.left, D.cure[id]); h.took = 1; h.ease = Math.max(h.ease, EASE); good = 'It’s working. Give it a little time.'; }
      else if (D.ease.includes(id)) { h.ease = EASE; if (D.wet && id === 'ors') h.t = 0; soft = 'You feel better for a while.'; }
      else if (D.bad && D.bad.includes(id)) { h.left += 90; h.t += 200; bad = 'That was the wrong thing to take. You feel worse.'; }
      else if (R.anti && D.germ === 'virus') bad ||= 'Antibiotics don’t work on a virus.';
    }
    if (good && s.have && !list().length) s.calm = Math.max(s.calm, REST / 2);
    return [good || soft ? 'Down it goes' : R.n, good || soft || bad || 'It didn’t do anything for you.', good || soft ? 1 : 0];
  }
  function use(id) {
    const s = me(), R = CURES[id]; if (!R || !(s.kit[id] > 0) || UI.fading) return false;
    if (busy()) return no('Not right now', 'Finish the fight first.'); if (id === 'tabs') return no('Keep them in your bag', 'They go in by themselves where the water is bad.');
    if (!R.wear && !list().length) return no('You feel fine', 'Save it for when you need it.');
    if (!--s.kit[id]) delete s.kit[id];
    const [a, b, ok] = dose(id); Snd.play(ok ? 'good' : 'bad'); UI.toast(a, b, 4); UI.hud(); Game.store(); return true;
  }
  function buy(id, n) {
    const s = me(), R = CURES[id]; if (!R || R.here) return false; if (R.rx && !s.rx[id]) return no('That needs a prescription', 'Get checked at a walk-in clinic first.');
    if ((s.kit[id] || 0) + R.q > 99) return no('Bag’s full', 'Use some of those first.');
    if (!pay(R.p, R.n)) return false; s.kit[id] = (s.kit[id] || 0) + R.q; Snd.play('coin'); UI.hud(); Game.store(); return true;
  }
  const pay = (p, n) => Bank.pay(p, n) || no(`$${p} needed. ${Bank.paymentLabel()}`, 'Deliveries, paid shifts and minigames all pay.');
  /* the doctor finds everything, also what you don't feel yet, and writes for it */
  function check() {
    const s = me(); if (!pay(15, 'Clinic visit')) return false;
    for (const id of list()) { const D = ILL[id]; s.have[id].dx = 1; s.met[id] = 1; for (const m of [...Object.keys(D.cure), ...Object.keys(D.pre || {})]) if (CURES[m]?.rx) s.rx[m] = 1; }
    Snd.play(list().length ? 'sel' : 'good'); UI.hud(); Game.store(); return true;
  }
  function given(id) { const R = CURES[id]; if (!R?.here || !pay(R.p, R.n)) return false; if (id === 'drip') Game.heal(60, true); const [, b, ok] = dose(id); UI.toast(R.n, b, 4); Snd.play(ok ? 'good' : 'bad'); UI.hud(); Game.store(); return true; }
  function vaccinate(id) {
    const s = me(), V = SHOTS[id]; if (!V || s.vax[id]) return false; if (!pay(V[1], V[0])) return false;
    s.vax[id] = 1; Snd.play('good'); UI.toast(V[0], 'Your arm will be sore. Worth it.', 3); UI.hud(); Game.store(); return true;
  }

  /* ---------------- people on the street ---------------- */
  const ill = p => p && p.ill && p.ill.sid === p.spawnId && p.r ? p.ill.id : '';
  function infect(p, id) { if (!p || !p.r || !ILL[id] || ill(p) || p.ill?.well === p.spawnId) return false; p.ill = { id, sid: p.spawnId, t: rnd(1, 6) }; tell('ped', id, p); return true; }
  function treat(p) { const id = ill(p); if (!id) return false; p.ill = { well: p.spawnId }; tell('treated', id, p); return true; }
  const helps = id => bag().find(m => m in ILL[id].cure && !CURES[m].here || ILL[id].ease.includes(m)) || (airborne(id) && me().kit.mask > 0 ? 'mask' : '');
  function help(p) {
    const id = ill(p), m = id && helps(id), s = me(); if (!m) return; if (!--s.kit[m]) delete s.kit[m]; treat(p); s.helped++; Snd.play('good');
    Game.popW(V3(p.x, p.y + 2.1, p.z), pick(['Thank you, hon.', 'You’re an angel.', 'Bless you.', 'I owe you one.']), '#8dffba'); if (s.helped % 5 === 0) Game.earn(20, 'Neighbors chipped in'); UI.hud(); Game.store();
  }
  let base = .02;
  function crowd(dt) {
    const P = Game.P, r = RATES[me().rate]; let sick = 0, all = 0; const L = [];
    for (const p of Peds.a) {
      if (!p.r || p.remote) continue; all++;
      if (p.met !== p.spawnId) { // new on the street
        p.met = p.spawnId; const o = zones.find(o => inZone(o, p) && !o.dry); if (o ? roll(o.share) : r && roll(base * r)) infect(p, o ? o.id : draw('air'));
      }
      if (ill(p)) { sick++; L.push(p); }
    }
    for (const p of L) {
      const id = ill(p), D = ILL[id], d = Math.hypot(p.x - P.x, p.z - P.z), near = d < NEAR && Math.abs(p.y - P.y) < 2;
      if ((p.ill.t -= dt) < 0) { p.ill.t = rnd(5, 11); if (d < 22 && !p.rag && inView(p.x, p.z)) { const fx = pick(D.fx.length ? D.fx : ['fever']); Game.popW(V3(p.x, p.y + 2.1 * (p.sc || 1), p.z), FEEL[fx] || '…', '#c9e07a'); if (fx === 'cough' && d < 14) cough(.2 * (1 - d / 16)); } }
      if (!airborne(id)) continue;
      if (near && !Game.veh && (open() || zones.some(o => o.id === id) && !busy() && !has(id))) expose(id, .016 * dt * (r || .5));
      // and from one to the next, but never the whole street
      if (sick < all * .35) for (const q of Peds.a) if (q !== p && q.r && !ill(q) && Math.abs(q.x - p.x) < NEAR && Math.abs(q.z - p.z) < NEAR && roll(.006 * dt)) { infect(q, id); sick++; break; }
    }
  }

  /* ---------------- outbreaks: a circle on the map where many people have it ----------------
     water: the tap is bad there, so eating and drinking is a risk. dry: nobody on the street has it, only the water. */
  let zones = [];
  const inZone = (o, p) => Math.hypot(p.x - o.x, p.z - o.z) < o.r;
  function outbreak(o) {
    if (!o || !ILL[o.id]) return null; const z = { x: Game.P.x, z: Game.P.z, r: 110, t: 600, share: .2, water: 0, color: '#b9e04a', name: ILL[o.id].n + ' outbreak', ...o };
    zones.push(z); if (solo() && !z.dry) for (const p of Peds.a) if (p.r && inZone(z, p) && roll(z.share)) infect(p, z.id); return z;
  }
  function end(o) { const i = zones.indexOf(o); if (i < 0) return false; zones.splice(i, 1); tell('over', o.id); return true; }
  /* a flood leaves the water dirty */
  const FLOODS = { tsunami: 1, hurricane: .7 };
  function flood(id, x, z) {
    if (!FLOODS[id] || !RATES[me().rate]) return null; const old = zones.find(o => o.flood && Math.hypot(o.x - x, o.z - z) < 150); if (old) { old.t = 600; return old; }
    const o = outbreak({ id: 'cholera', x, z, r: 130, t: 600, share: .14 * FLOODS[id], water: 1, flood: 1, color: '#6fd3c8', name: 'Bad water' });
    setTimeout(() => UI.toast('Boil water advisory', 'The flood got into the pipes. Don’t eat or drink here without purifying tablets. Cholera is going around.', 7), 4500); return o;
  }
  /* each bite and each cup */
  function meal() {
    const s = me(), P = Game.mapPos(), o = zones.find(o => o.water && inZone(o, P));
    if (o) { if (s.kit.tabs > 0) { if (!--s.kit.tabs) delete s.kit.tabs; UI.toast('Purifying tablet used', 'Better safe than sorry.', 2.4); return; } if (!god() && !busy()) expose(o.id, .3); return; }
    chance('food', .022);
  }

  /* ---------------- a raccoon that isn't right ---------------- */
  let coon = null;
  function raccoon() {
    if (coon || Net.id || !outside() || Game.veh) return false; const P = Game.P, a = rnd(0, TAU); let x, z, k = 0;
    for (; k < 12; k++) { x = P.x + Math.sin(a + k) * 13; z = P.z + Math.cos(a + k) * 13; if (!solidAt(x, z, .5) && !isWater(x, z) && !solidBetween(x, z, P.x, P.z)) break; } if (k > 11) return false;
    const g = new GB(), c = '#6f6a66'; g.add('sph', 0, .24, 0, .15, .14, .26, c); g.add('sph', 0, .32, .28, .11, .1, .12, '#8a847e'); g.box(0, .34, .36, .19, .05, .06, '#1d1b1b'); g.sph(0, .3, .41, .03, '#111'); for (const s of [-1, 1]) { g.sph(s * .05, .345, .39, .014, '#ff5a4a', { glow: 2 }); g.sph(s * .08, .42, .26, .035, '#4a4542'); for (const e of [-.14, .16]) g.cyl(s * .09, 0, e, .03, .16, '#3a3634'); }
    for (let i = 0; i < 5; i++) g.sph(0, .26 + i * .03, -.26 - i * .08, .065, i % 2 ? '#2b2827' : '#8a847e'); const m = g.mesh(); W.city.add(m); coon = { m, x, z, t: 16, y: groundY(x, z, P.y) }; UI.toast('That raccoon is not right', 'It’s out of its mind. Keep away from it!', 4); return true;
  }
  function chaseCoon(dt) {
    const C = coon, P = Game.P, dx = P.x - C.x, dz = P.z - C.z, d = Math.hypot(dx, dz) || 1; C.t -= dt; if (C.t < 0 || d > 40 || !outside() || Net.id) { disposeTree(C.m); coon = null; return; }
    const v = 4.3 * (C.t < 5 ? -1 : 1), q = { x: C.x + dx / d * v * dt + Math.cos(C.t * 5) * .8 * dt, z: C.z + dz / d * v * dt + Math.sin(C.t * 5) * .8 * dt }; if (!solidAt(q.x, q.z, .2)) { C.x = q.x; C.z = q.z; } C.y = groundY(C.x, C.z, C.y + .5);
    C.m.position.set(C.x, C.y + Math.abs(Math.sin(C.t * 14)) * .05, C.z); C.m.rotation.y = Math.atan2(dx * v, dz * v);
    if (C.t > 5 && d < .9 && !Game.veh && Math.abs(P.y - C.y) < .8) { C.t = 5; Game.hurt(5, 1); if (expose('rabies', 1)) UI.toast('It bit you!', 'It could have rabies. Get the shots at a walk-in clinic within a few minutes, before you feel anything.', 7); }
  }

  /* ---------------- the clock ---------------- */
  let clock = null, beat = 0, mood = 1, slump = 0, next = 8, ride = 0, room = 0;
  function tick(dt) {
    const s = me(), P = Game.P, S = Game.save, t = now(); const slept = clock !== null && t - clock > 200 && t - clock < 300 ? t - clock : 0; clock = t;
    if (slump > 0) slump -= dt; if (s.calm > 0) s.calm -= dt; if (coon) chaseCoon(dt);
    for (const k of ['mask', 'spray']) if (s[k] > 0 && (s[k] -= dt) <= 0) { s[k] = 0; UI.toast(k === 'mask' ? 'Your mask is worn out' : 'Bug spray wore off', s.kit[k] ? 'You have more in the Health app.' : '', 3); }
    let pace = 1, drain = 0, low = 0;
    for (const id of list()) {
      const h = s.have[id], D = ILL[id]; if (h.inc > 0) { if ((h.inc -= dt + slept * .5) <= 0) { h.inc = 0; feel(id); UI.hud(); } continue; }
      h.t += dt; h.left -= dt + slept * 1.5; if (h.ease > 0) h.ease -= dt;
      if (h.left <= 0) {
        if (id === 'rabies') { collapse(id); return; } const turned = (id === 'flu' || id === 'covid') && !h.took && !slept && roll(.12 * RATES[s.rate]); cure(id); if (turned && expose('pneumonia', 1)) return; continue;
      }
      const g = stage(id), k = h.ease > 0 ? .4 : 1; pace = Math.min(pace, 1 - (1 - D.pace) * k * (g > 1 ? 1.15 : 1)); drain += D.drain * (h.ease > 0 ? .15 : g > 1 ? 1.4 : .7); if (g > 2 && !(h.ease > 0)) low = id;
    }
    mood = Math.max(.5, pace) * (slump > 0 ? .5 : 1); Game.pace = (Game.pace || 1) * mood;
    // sick people don't drop dead over a hoagie: only a dangerous disease nobody treated takes you all the way
    const still = busy() || god() || Miss.on;
    if (drain && !still) { const floor = low ? 0 : 18; if (S.hp > floor) S.hp = Math.max(floor, S.hp - drain * dt / 10); if (low && S.hp <= .5) { collapse(low); return; } if ((beat % 1) + dt >= 1) UI.hud(); }
    const F = felt(); if (F.length && !busy() && (next -= dt) < 0) { const D = ILL[pick(F)], h = s.have[F[0]]; next = rnd(9, 18) * (h.ease > 0 ? 2.5 : 1); if (D.fx.length) show(pick(D.fx)); if (!(UI.sayT > 0) && !Talk.on && roll(.3) && D.sym.length) UI.say('You', pick(D.sym) + '. Great.'); }
    beat += dt; if (beat >= 1) { const n = Math.floor(beat); beat -= n; around(n); }
    tint();
  }
  function collapse(id) {
    const D = ILL[id]; Game.killed = `${D.n}, untreated`; for (const q of felt()) cure(q, 1); me().calm = REST; tell('collapse', id);
    Game.save.hp = 0; Game.ko(); UI.hud();
  }
  /* once a second: where you are and what that can give you */
  function around(dt) {
    zones = zones.filter(o => { o.t -= dt; if (o.t > 0) return true; tell('over', o.id); if (o.flood) UI.toast('Water’s safe again', 'The advisory is over.', 4); return false; });
    const P = Game.P, s = me(), U0 = Under();
    if (Game.mode === 'train') { ride += dt; if (ride >= 20) { ride = 0; const n = Game.T?.riders?.length || 0; if (n > 3 && !chance('air', .008 * Math.min(2, n / 8))) chance('touch', .003); } return; }
    if (Game.mode !== 'street') return;
    if (U0) { if (U0 === Inn && (room += dt) >= 20) { room = 0; chance('mist', .004); } return; }
    if (Net.id || Home.in) return; crowd(dt); if (Game.veh || Dev.fly) return;
    const E = Disasters.current; if (E && FLOODS[E.id] && E.t > 0 && (E.status === 'In surge' || E.id === 'hurricane' && E.status === 'High winds')) { const id = draw('flood'); if (!god() && RATES[s.rate] && !felt().length) expose(id, E.id === 'tsunami' ? .14 : .03); }
    if (isWater(P.x, P.z) && P.y < waterY(P.x, P.z) + .4) chance('river', .02);
    const moving = Math.hypot(P.kx || 0, P.kz || 0) > .5, bugs = s.spray > 0 ? .1 : 1, dusk = W.day > .72 || W.day < .26;
    if (moving && isPark(P.x, P.z)) { if (chance('tick', .0009 * bugs)) UI.toast('Something is on your ankle', 'A tick. You flick it off.', 3.4); if (dusk && !coon && open() && roll(.0005 * RATES[s.rate])) raccoon(); }
    if (dusk && W.weather === 'clear' && (beat3 = (beat3 + 1) % 4) === 0 && [[14, 0], [-14, 0], [0, 14], [0, -14]].some(([x, z]) => isWater(P.x + x, P.z + z)) && chance('mosq', .005 * bugs)) UI.toast('Mosquitoes', 'One of them got you.', 3);
  }
  let beat3 = 0;
  /* a cut: goons, knives, falls */
  const wound = d => { if (d >= 8 && chance('wound', Math.min(.05, d * .0016))) UI.toast('That’s a dirty cut', 'Clean it soon. Pharmacies sell a kit.', 4); };

  /* ---------------- hooks ---------------- */
  let storm = null; // the last disaster seen; when it is gone, the water it brought is still there
  { const f = Game.step; Game.step = function (dt) { f.call(this, dt); const e = Disasters.current; if (storm && storm !== e && storm.t > 3 && this.mode === 'street') flood(storm.id, storm.ox, storm.oz); storm = e; if (this.playing() && !UI.fading && dt > 0) tick(dt); else if (veil.style.opacity !== '0') tint(); }; }
  { const f = Eat.start; Eat.start = function (name, then) { return f.call(this, name, () => { if (then) then(); meal(); }); }; }
  { const f = Game.hurt; Game.hurt = function (d, env) { const hp = this.save.hp; const r = f.call(this, d, env); if (this.save.hp < hp && this.save.hp > 0 && !env) wound(hp - this.save.hp); return r; }; }
  { const f = DisasterUI.map; DisasterUI.map = function (g, scale) { f.call(this, g, scale); for (const o of zones) { if (o.hide) continue; g.save(); g.beginPath(); g.arc(o.x, o.z, o.r, 0, TAU); g.fillStyle = o.color + '2e'; g.fill(); g.strokeStyle = o.color; g.lineWidth = 2.5 / scale; g.setLineDash([9, 6]); g.stroke(); g.restore(); } }; }

  /* ---------------- on screen ---------------- */
  const badge = document.createElement('div'); badge.id = 'sick'; $('vitals').append(badge);
  const veil = document.createElement('div'); veil.id = 'fever'; veil.style.opacity = '0'; $('hud').prepend(veil);
  function tint() { const s = me(); let v = 0; if (Game.mode !== 'title') for (const id of felt()) { const g = stage(id); v = Math.max(v, (ILL[id].fx.includes('fever') ? .5 : .25) * (g > 1 ? 1.5 : 1) * (s.have[id].ease > 0 ? .3 : 1)); } const o = v ? (v * (.85 + .15 * Math.sin(U.time.value * 1.6))).toFixed(2) : '0'; if (veil.style.opacity !== o) veil.style.opacity = o; }
  const mins = t => t > 90 ? Math.ceil(t / 60) + ' min' : Math.max(1, Math.ceil(t)) + 's';
  function label() {
    const s = me(), F = felt(), bit = list().find(id => s.have[id].inc > 0 && (s.have[id].dx || id === 'rabies')); if (!F.length) return bit ? `${bit === 'rabies' ? 'Bitten: get rabies shots' : ILL[bit].n + ' coming on'} · ${mins(s.have[bit].inc)}` : '';
    const id = F.reduce((a, b) => ILL[b].sev > ILL[a].sev ? b : a), h = s.have[id]; return h.dx ? `${ILL[id].n}${h.took ? ' · better in ' + mins(h.left) : stage(id) > 2 ? ' · get treated!' : ''}` : 'Sick: ' + (ILL[id].sym[0] || 'not feeling right').toLowerCase() + (stage(id) > 2 ? ' · see a doctor!' : '');
  }
  { const f = UI.hud; UI.hud = function (...a) { f.apply(this, a); this.hudText(badge, label()); }; }
  { const f = UI.pause; UI.pause = function (...a) {
    const was = this.open; f.apply(this, a); const box = document.querySelector('#pause-menu .opts'); if (was || !box) return;
    box.insertAdjacentHTML('beforeend', `<label class="ck">Catching diseases <select id="v-sick"><option value="off">Off</option><option value="rare">Rarely</option><option value="normal">Now and then</option><option value="often">Often</option></select></label>`);
    $('v-sick').value = me().rate; $('v-sick').onchange = e => rate(e.target.value);
  }; }
  function rate(v) { const s = me(); if (!Object.hasOwn(RATES, v)) return; s.rate = v; if (v === 'off') { s.have = {}; zones = zones.filter(o => !o.flood); for (const p of Peds.a) p.ill = null; } UI.hud(); Game.store(); }

  /* ---------------- the clinics ---------------- */
  const sites = [];
  const WHERE = [
    ['Washington Square West', [39.9466, -75.1560], /Locust|Spruce|Pine|10th|8th|9th/], ['South Broad', [39.9265, -75.1690], /Broad|Mifflin|Moore|Snyder/], ['University City', [39.9555, -75.2020], /Market|Chestnut|Powelton|Filbert/],
    ['Tioga', [40.0050, -75.1510], /Ontario|Tioga|Venango/], ['Upper Darby', [39.9600, -75.2720], /State/], ['Northeast', [40.0340, -75.0640], /Levick|Cottman/]
  ];
  function build([hood, ll, re], n) {
    const w = 12, d = 10, q = siteOnRoad(geoXZ(...ll), 0, w, d, re); if (!q) return; const G = new T3.Group(), cols = [], blue = '#1f6f8f', mint = '#5cffb0';
    const B = buildShop(G, { w, d, sign: 'WALK-IN CLINIC', neon: mint, trim: blue, wall: '#f4f8f8', floor: ['#eef3f4', '#cfe0e6'], board: '#0f2e3a', up: 1, brick: ['#a4614c', '#c9b799', '#8b5747'][n % 3], juke: false, tables: [], seed: 300 + n,
      deco(g) {
        for (const [a, b] of [[1.5, .46], [.46, 1.5]]) g.box(4.9, 4.75, .7, a, b, .3, mint, { glow: 1.6 });
        g.box(-.6, 1.25, -d + 1.26, w - 1.6, 2.4, .08, '#dbe8ec'); for (let i = 0; i < 4; i++) { g.box(-4.4 + i * 2.1, 1.7, -d + 1.32, 1.1, .8, .03, ['#bfe0ea', '#f4e6b8', '#d6ecd0', '#f0d0cc'][i]); g.box(-4.4 + i * 2.1, 1.7, -d + 1.34, .6, .08, .02, blue); }
        for (let i = 0; i < 5; i++) { const z = -1.5 - i * .85; g.bx(-5.2, .05, z, .5, .42, .6, '#3f86a8'); g.box(-5.46, .78, z, .08, .6, .6, '#3f86a8'); } cols.push([-5.25, -3.2, .32, 2.1]); // chairs
        g.bx(4.6, .05, -5.4, .95, .62, 2, '#f4f7f8'); g.box(4.6, .72, -5.4, .9, .1, 1.95, '#a9d3e0'); g.box(4.6, .82, -6.1, .7, .12, .4, '#fff'); cols.push([4.6, -5.4, .5, 1]); // the couch
        g.cyl(3.8, .05, -6.3, .035, 1.9, '#b8c2c8'); g.box(3.8, 1.8, -6.3, .22, .34, .08, '#dff3fb', { glow: .3 }); g.cyl(3.8, .05, -6.3, .2, .05, '#8a949a');
      } });
    const P = addPlace({ ...q, G, w, d, cols: [...B.cols, ...cols], B, name: NAME, shop: 1, npcs: [] }), at = L2W(P, B.door[0], B.door[1]);
    sites.push({ k: 'rx', clinic: 1, P, name: NAME, hood, d: hood + '. Tests, prescriptions, vaccines and a drip when it’s bad.', x: at.x, z: at.z, y: P.y, ry: P.ry, b: '✚', bg: '#1f6f8f', fg: '#fff' });
  }
  PLACEHOOK.push(() => WHERE.forEach(build));
  { const f = cityPins; cityPins = all => f(all).concat(sites); }
  { const f = DevUI.places; DevUI.places = function () { const L = f.call(this); if (!L.some(p => p.clinic)) for (const q of sites) L.push({ c: 'Shops', n: `${q.name}, ${q.hood}`, s: 'Clinic', x: q.x, z: q.z, a: q.ry, f: `${q.name} ${q.d} hospital doctor vaccine`.toLowerCase(), clinic: 1 }); return L; }; }
  const nearest = () => { const p = Game.mapPos(); let b = null; for (const s of sites) { const m = Math.hypot(s.x - p.x, s.z - p.z); if (!b || m < b.m) b = { s, m }; } return b; };
  function guide() { const n = nearest(); if (!n) return; Game.save.wp = { x: n.s.x, z: n.s.z, n: `${n.s.name}, ${n.s.hood}` }; Game.save.track = null; Snd.play('sel'); UI.card(null); Game.reguide(); UI.toast('Pin set', `${n.s.name}, ${n.s.hood}`, 3); }
  const item = (id, sub, price) => `<button data-buy="${id}"><b>${esc(CURES[id].n)}</b><span>${esc(CURES[id].d)}</span><small>${esc(sub || '')}</small><em>$${price ?? CURES[id].p}</em></button>`;
  const owned = id => me().kit[id] ? me().kit[id] + ' in your bag' : '';
  const NOTE = '<p class="dim">Game medicine. In real life, ask a doctor or pharmacist.</p>';
  function clinic(tab = 'visit') {
    const s = me(), seen = list().filter(id => s.have[id].dx), hidden = felt().filter(id => !s.have[id].dx);
    const plan = id => { const D = ILL[id], h = s.have[id], ms = [...new Set([...(h.inc > 0 ? Object.keys(D.pre || {}) : []), ...Object.keys(D.cure)])]; const late = id === 'rabies' && !(h.inc > 0);
      return `<h3>${esc(D.n)}${h.inc > 0 ? ', caught early' : ''}</h3><p>${esc(D.how)}. ${late ? 'It’s too late for the shots. All we can do is keep you comfortable.' : h.took ? `Treated. ${mins(h.left)} to go.` : ms.length ? 'Here’s what works:' : `No medicine cures it. Rest, sleep and time do. ${D.ease.length ? 'For now: ' + D.ease.map(m => CURES[m].n.toLowerCase()).join(', ') + '.' : ''}`}</p>${h.took || late ? '' : `<div class="dishes rx">${ms.map(m => item(m, CURES[m].here ? 'Done here, right now' : owned(m) || 'Prescription written')).join('')}</div>`}`; };
    const visit = `<p>${hidden.length ? 'You: <b>' + esc(hidden.flatMap(id => ILL[id].sym).slice(0, 3).join(', ')) + '</b>. Let’s find out what that is.' : seen.length ? 'Here’s where you stand.' : checked ? 'All clear. Nothing in your blood, nothing in your lungs.' : 'Not sure if you caught something? A check finds it before you feel it.'}</p>${seen.map(plan).join('')}<div class="row"><button class="big" id="cl-check">Get checked · $15</button></div>`;
    const shots = `<div class="dishes rx">${Object.entries(SHOTS).map(([id, V]) => `<button data-vax="${id}" ${s.vax[id] ? 'disabled' : ''}><b>${V[0]}</b><span>${V[2]}</span><small>${s.vax[id] ? 'Done' : ''}</small><em>$${V[1]}</em></button>`).join('')}</div>`;
    UI.card(`<div id="clinic"><h2>${NAME}</h2><p class="lead">${Bank.paymentLabel()}</p><div class="row"><button data-tab="visit" aria-pressed="${tab === 'visit'}">See the doctor</button><button data-tab="shots" aria-pressed="${tab === 'shots'}">Vaccines</button><button data-tab="shelf" aria-pressed="${tab === 'shelf'}">Medicine</button></div>
      ${tab === 'visit' ? visit : tab === 'shots' ? shots : shelf()}<div class="row"><button id="mx">That’s all</button></div>${NOTE}</div>`, 1);
    $('mx').onclick = () => { checked = 0; UI.card(null); }; const q = $('clinic').querySelectorAll.bind($('clinic')), again = () => { if ($('clinic')) clinic(tab); };
    q('[data-tab]').forEach(b => b.onclick = () => clinic(b.dataset.tab)); if ($('cl-check')) $('cl-check').onclick = () => { if (check()) checked = 1; again(); };
    q('[data-vax]').forEach(b => b.onclick = () => { vaccinate(b.dataset.vax); again(); }); q('[data-buy]').forEach(b => b.onclick = () => { const id = b.dataset.buy; if (CURES[id].here) given(id); else buy(id); again(); });
  }
  let checked = 0;
  const shelf = () => `<div class="dishes rx">${Object.keys(CURES).filter(id => !CURES[id].here && (!CURES[id].rx || me().rx[id])).map(id => item(id, owned(id) || (CURES[id].rx ? 'Prescription' : ''))).join('')}</div>`;
  /* the same shelf at every pharmacy */
  function store() {
    UI.card(`<div id="clinic"><h2>Colds, bugs and first aid</h2><p class="lead">${Bank.paymentLabel()}</p>${shelf()}<p>Antibiotics and antivirals need a prescription from a walk-in clinic.</p><div class="row"><button id="mx">That’s all</button></div>${NOTE}</div>`, 1);
    $('mx').onclick = () => UI.card(null); $('clinic').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { buy(b.dataset.buy); if ($('clinic')) store(); });
  }
  INTER.push((add, a, m, P) => {
    if (m !== 'street' || Game.veh || Under() && !Inn.on) return; const close = ({ P: s }) => Math.abs(s.x - P.x) < 16 && Math.abs(s.z - P.z) < 16 && Math.abs(s.y - P.y) < 2;
    for (const s of sites) if (close(s) && s.P.B.counter) { const c = L2W(s.P, ...s.P.B.counter); add(c.x, c.z, 2.4, 'Talk to the doctor', () => { checked = 0; clinic(); }); }
    for (const s of Stomach.sites) if (close(s)) { const c = L2W(s.P, -2.6, -2.4); add(c.x, c.z, 1.3, 'Colds, bugs and first aid', store); }
    if (!busy() && !Net.id && bag().length) for (const p of Peds.a) { const id = ill(p); if (id && !p.rag && !p.act && Math.abs(p.x - P.x) < 2 && Math.abs(p.z - P.z) < 2) { const k = helps(id); if (k) { add(p.x, p.z, 1.8, `Give them ${CURES[k].n.toLowerCase()}`, () => help(p), -.5); break; } } }
  });

  /* ---------------- the phone app ---------------- */
  const UNIT = typeof CityScale === 'object' ? CityScale.units : .3, far = m => m / UNIT > 950 ? (m / UNIT / 1000).toFixed(1) + ' km' : Math.round(m / UNIT) + ' m';
  function app(back) {
    const s = me(), n = nearest(), ids = list().filter(id => !(s.have[id].inc > 0) || s.have[id].dx || id === 'rabies'), all = Object.keys(ILL).filter(id => ILL[id].w || s.met[id] || id === 'pneumonia');
    const one = id => { const h = s.have[id], D = ILL[id], dx = h.dx || id === 'rabies' && h.inc > 0; return `<div class="ail s${stage(id)}"><b>${dx ? esc(D.n) : 'Something you caught'}</b><p>${h.inc > 0 ? 'You don’t feel it yet. ' + mins(h.inc) + ' left to stop it.' : esc(D.sym.join(', '))}</p><small>${h.took ? 'Treated, better in ' + mins(h.left) : dx ? (Object.keys({ ...D.cure, ...(h.inc > 0 ? D.pre : {}) }).map(m => CURES[m].n).join(' or ') || 'Rest and time') + (D.ease.length ? '. Helps for now: ' + D.ease.map(m => CURES[m].n.toLowerCase()).join(', ') : '') : 'Get checked at a clinic to find out what it is.'}</small></div>`; };
    UI.card(`<article id="handset" class="sick"><header>${back ? '<button id="apps-back">Apps</button>' : ''}<b>Health</b><button id="apps-close">Close</button></header><section>
      ${ids.map(one).join('') || '<h3>You feel fine</h3><p>Stay clear of people who cough. Look before you eat after a flood.</p>'}
      ${zones.filter(o => !o.hide).map(o => `<p class="warn">${esc(o.name)}: ${esc(o.water ? 'don’t eat or drink there without purifying tablets' : ILL[o.id].n + ' is going around')}. ${mins(o.t)} left.</p>`).join('')}
      ${s.mask > 0 ? `<p>Mask on, ${mins(s.mask)} left.</p>` : ''}${s.spray > 0 ? `<p>Bug spray on, ${mins(s.spray)} left.</p>` : ''}
      <h4>Your bag</h4>${bag().map(id => `<button class="med" data-use="${id}"><span><b>${esc(CURES[id].n)}</b><small>${esc(CURES[id].d)}</small></span><em>${id === 'tabs' ? '' : 'Use · '}${s.kit[id]}</em></button>`).join('') || '<p class="dim">Empty. Pharmacies and walk-in clinics sell medicine and masks.</p>'}
      ${n ? `<button id="sick-go">Guide me to a clinic · ${far(n.m)}</button>` : ''}
      <h4>Vaccines</h4><p>${Object.keys(s.vax).map(id => SHOTS[id][0]).join(', ') || 'None yet. Any walk-in clinic has them.'}</p>
      <h4>What’s going around</h4>${all.map(id => { const D = ILL[id]; return `<details><summary>${esc(D.n)}${s.met[id] ? ' ✓' : ''}</summary><p>${esc(D.how)}.</p><p>${esc(D.fact)}</p>${D.vax ? `<small>Vaccine: ${SHOTS[D.vax][0]}</small>` : ''}</details>`; }).join('')}
      ${NOTE}</section></article>`);
    if (back) $('apps-back').onclick = back; $('apps-close').onclick = () => UI.card(null); if ($('sick-go')) $('sick-go').onclick = guide;
    $('card').querySelectorAll('[data-use]').forEach(b => b.onclick = () => { UI.card(null); use(b.dataset.use); });
  }

  /* ---------------- dev mode, World tab ---------------- */
  { const f = DevUI.sky; DevUI.sky = function () {
    const base = f.call(this); if (!Dev.on) return base; const go = (id, t) => this.b(t || ILL[id].n, () => { give(id, { now: 1 }); });
    return base + this.h('Diseases') + this.seg([...['mumps', 'cholera', 'flu', 'lyme', 'mening', 'noro'].map(id => go(id)), this.b('Any disease', () => give(pick(Object.keys(ILL)), { now: 1 })), this.b('Get well', () => list().forEach(id => cure(id, 1))), this.b('Cholera outbreak here', () => outbreak({ id: 'cholera', water: 1, name: 'Bad water' })), this.b('Mumps outbreak here', () => outbreak({ id: 'mumps', share: .35 })), this.b('Sick raccoon', () => raccoon())]);
  }; }

  return { ILL, CURES, SHOTS, RATES, me, has, felt, stage, give, expose, chance, cure, use, buy, check, given, vaccinate, bag, infect, ill, treat, help, outbreak, end, flood, meal, wound, raccoon, add, on, rate, tick, around, crowd, app, clinic, store, guide, nearest, sites, get zones() { return zones; } };
})();
