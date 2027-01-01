/* diseases.js: what there is to catch. ILL lists the diseases, CURES what helps, SHOTS the vaccines.
   The first game's tables, word for word; the facts in them follow SOURCES.md. What they do on this map is
   sick-city.js. The times are game seconds, far shorter than real ones. */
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
