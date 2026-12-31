/* twentyone.js: "Twenty-One Days". Aminata Kamara, a nurse from Freetown, flies in for her grandniece's naming ceremony after working an Ebola ward.
   She did everything right, she gets sick anyway, and you help the health department stop it there: the ride, the van, the list, the people on it, the second case.
   The outbreak and everybody in it are made up. The medical facts are not: they follow the CDC and the Philadelphia health department (SOURCES.md), so check there before changing a line.
   The virus is the threat, never the visitor. Keep it that way.
   Progress is eb21() (save.ebola): st is the step, c the contacts reached (bits), slip the mistakes. Runs without the disease system; Ebola.active() says whether the scare is on. */
'use strict';
SAVE0_EXTRA.ebola = { st: 0, c: 0, slip: 0 }; Game.save.ebola = { ...SAVE0_EXTRA.ebola };
const eb21 = () => { const S = Game.save, d = SAVE0_EXTRA.ebola; if (!S.ebola || typeof S.ebola !== 'object') S.ebola = {}; for (const k in d) if (typeof S.ebola[k] !== 'number') S.ebola[k] = d[k]; return S.ebola; };
Object.assign(CAST, {
  aminata: { name: 'Aminata Kamara', tag: 'Nurse, from Freetown, Sierra Leone' }, brooks: { name: 'Dr. Brooks', tag: 'City health department. Carries two phones' }, isatu: { name: 'Isatu', tag: 'Aminata’s sister. Woodland Avenue' },
  mohamed: { name: 'Mohamed', tag: 'Aminata’s nephew. Fixes phones on 52nd Street' }, reggie: { name: 'Mr. Reggie', tag: 'Isatu’s neighbor. Helps everybody' }, loud21: { name: 'Man outside the shop', tag: 'Has read half of one article' }
});
{
  const wrap = (g, a, b) => { g.add('sph', 0, 1.755, -.015, .125, .09, .135, a); g.add('sph', .02, 1.83, -.06, .085, .06, .085, b); g.add('torusT', 0, 1.735, -.005, .115, .125, .9, b, { rx: Math.PI / 2 - .12 }); }, print = (g, a, b) => { for (let i = 0; i < 6; i++) g.box((i % 3 - 1) * .085, 1.31 - (i / 3 | 0) * .13, .126, .05, .05, .008, i % 2 ? a : b, { rz: .78 }); };
  Object.assign(KITF, {
    aminata: { h: .98, w: { b: 'f', skin: '#5f3a26', shirt: '#2a6f8f', pants: '#2a6f8f', hair: '#17120f', shoe: '#c98d50', acc: '#f0b23a', long: true, top: 'bun', x: [] }, look(g) { wrap(g, '#f0b23a', '#c8502a'); print(g, '#f0b23a', '#f4efe2'); } },
    isatu: { h: .96, w: { b: 'f', skin: '#6a4029', shirt: '#8a2f6a', pants: '#8a2f6a', hair: '#17120f', shoe: '#e0b060', acc: '#5cffb0', long: true, top: 'bun', x: [] }, look(g) { wrap(g, '#8a2f6a', '#e0a83a'); print(g, '#e0a83a', '#f4efe2'); } },
    mohamed: { h: 1.03, w: { b: 'm', skin: '#5f3a26', shirt: '#2f6f5a', pants: '#2b2d33', hair: '#120e0d', shoe: '#f4f4f0', acc: '#17181c', long: true, top: 'crop', x: ['beard'] }, hand(g) { g.box(.27, .84, .09, .07, .14, .014, '#17181c'); g.box(.27, .84, .099, .058, .12, .004, '#8ad8ff', { glow: .8 }); } },
    reggie: { h: 1.02, w: { b: 'm', skin: '#7d5138', shirt: '#b03a30', pants: '#4a4a52', hair: '#c9c5bd', shoe: '#1c1c1c', acc: '#b03a30', long: true, top: 'crop', x: ['beard', 'coat'] } },
    loud21: { h: 1.04, w: { b: 'm', skin: '#e8b890', shirt: '#6a6f58', pants: '#4a4636', hair: '#5a4030', shoe: '#2a2a2a', acc: '#4a4636', long: true, top: 'side', x: [] } },
    brooks: { h: 1, w: { b: 'f', skin: '#c98f6a', shirt: '#24303f', pants: '#2b2d38', hair: '#2a1a14', shoe: '#1c1c1c', acc: '#24303f', long: true, top: 'long', x: [] }, look(g) { for (const s of [1, -1]) { g.box(0, 1.2, s * .13, .32, .42, .014, '#1f5fa8'); g.box(0, 1.27, s * .139, .24, .05, .006, '#ffffff'); g.box(0, 1.1, s * .139, .3, .035, .006, '#e8f27a', { glow: .3 }); } }, hand(g) { g.box(.275, .86, .1, .02, .28, .21, '#8a6a42'); g.box(.288, .86, .1, .006, .24, .18, '#f6f3ea'); } }
  });
}

const Ebola = {
  NOTE: '<p class="dim">A made-up story about a made-up outbreak. How Ebola does and doesn’t spread is real, from the CDC.</p>',
  at: {}, ride: null, bump: 0,
  active() { const s = eb21().st; return s >= 1 && s < 9; },
  step(v) { const S = eb21(); if (v !== undefined) { S.st = v; Game.store(); this.place(); } return S.st; },
  slip(n = 1) { eb21().slip += n; Game.store(); },
  init() {
    const at = (la, lo, re) => { const q = siteOnRoad(la, lo, 4, 3, re), r = ROADS[q.r], n = { x: Math.sin(q.ry), z: Math.cos(q.ry) }, c = r.pos(q.s, q.sd * (r.w - 1.6)); return { x: q.x + n.x * .9, z: q.z + n.z * .9, ry: q.ry, cx: c.x, cz: c.z, ch: r.ang(q.s) + (q.sd > 0 ? Math.PI : 0) }; };
    this.at = { air: at(39.8772, -75.2405, /Arrivals|Departures/), house: at(39.9270, -75.2320, /Woodland/), hosp: at(39.9497, -75.1935, /Spruce|34th/), moh: at(39.9585, -75.2250, /52nd/), reg: at(39.9200, -75.2335, /Elmwood|Island|Lindbergh/), salon: at(39.9345, -75.2215, /Woodland|Chester/) };
    this.place();
  },
  /* who stands where, by step. Not while a mission of ours is moving them about */
  place() {
    for (const k of ['aminata', 'brooks', 'isatu', 'mohamed', 'reggie', 'loud21']) Cast.rm(k); if (this.tent) { Props.rm(this.tent); this.tent = null; } if (!this.at.air) return;
    const s = eb21().st, A = this.at, talk = () => this.talk(), by = (id, p, u, o = {}) => Cast.put(id, p.x + Math.cos(p.ry) * u, p.z - Math.sin(p.ry) * u, p.ry, o);
    if (s === 0) { by('brooks', A.air, 0, { talk }); by('aminata', A.air, 2.6, { talk }); } else if (s === 1) by('brooks', A.house, 0, { talk }); else if (s < 6) by('brooks', A.hosp, 0, { talk });
    else { by('aminata', A.house, -1.3, { talk }); by('isatu', A.house, 1.3, { talk: () => Talk.run('isatu', pick([['Eat. You’re not leaving until you’ve had some jollof. You’re not leaving after that either.'], ['She says the baby has my nose. The baby has HER nose. We’re not discussing it.']])) }); by('mohamed', A.house, -4.6, { talk: () => Talk.run('mohamed', ['I lost eleven kilos and I’ve never been this hungry in my life.', 'You came fast. They told me how much that mattered. Thank you.']) }); by('reggie', A.house, 4.6, { talk: () => Talk.run('reggie', ['Twenty-one days, twice a day, thermometer in my mouth. I never missed one.', 'Would I help her up those steps again? Same second.']) }); this.tent = Props.add(A.house.x, A.house.z, 130, () => this.party(), { ry: A.house.ry }); }
  },
  /* balloons, a cake and a banner behind the family, tight against the front of the house */
  party() {
    const G = new T3.Group(), g = new GB(), C = ['#1eb53a', '#ffffff', '#0072c6', '#f0b23a']; for (const x of [-3.1, 3.1]) { g.cyl(x, 0, -.75, .035, 2.9, '#d8dce0'); for (let i = 0; i < 5; i++) { const a = i * 1.26; g.add('sph', x + Math.cos(a) * .24, 2.95 + (i % 2) * .22, -.75 + Math.sin(a) * .14, .17, .21, .17, C[i % 4]); } }
    for (let i = 0; i < 24; i++) { const t = i / 23; g.sph(lerp(-3.05, 3.05, t), 2.86 - Math.sin(t * Math.PI) * .22, -.7, .035, '#ffe2a0', { glow: 2.4 }); } g.bx(2.9, .72, -.35, 1.3, .05, .6, '#ffffff'); for (const x of [2.35, 3.45]) g.bx(x, 0, -.35, .05, .72, .5, '#8a8f96'); g.cyl(2.9, .77, -.35, .2, .16, '#f8d7e4'); g.cyl(2.9, .93, -.35, .13, .13, '#ffffff'); g.sph(2.9, 1.1, -.35, .04, '#f0b23a');
    G.add(g.mesh()); const s = panel(signTex('WELCOME, BABY AMINATA', { bg: '#1f5fa8', ink: '#fff', center: true, w: 1024, h: 128 }), 4.4, .56, .5, { double: true }); s.position.set(0, 2.35, -.75); G.add(s); return G;
  },
  card(h, lead, body, btn, fn, no = 'Not now') { UI.card(`<h2>${h}</h2><p class="lead">${lead}</p>${body}<div class="row"><button class="big" id="ok">${btn}</button>${no ? `<button id="mx">${no}</button>` : ''}</div>`); $('ok').onclick = () => { UI.card(null); if (fn) fn(); }; if (no) $('mx').onclick = () => UI.card(null); },
  talk() {
    if (UI.fading || Miss.busy()) return; const s = eb21().st; if (s === 0) { this.intro(); return; } if (s === 1) { this.call(); return; } if (s === 6) { this.finish(); return; }
    if (s >= 9) { Talk.run('aminata', pick([['She sleeps like her mother. Loudly, and with opinions.', 'You kept your head. That’s most of the job, you know.'], ['People ask was I afraid. Of course I was. You wash your hands, you write down the number, and you go in.']])); return; }
    this.card('Twenty-One Days', ['', '', 'The list', 'Everybody on it', 'The shop on Woodland', 'Day nine'][s], `<p>${['', '', 'Aminata is in isolation and getting treated. Now somebody has to work out who else needs watching.', 'Three people touched her after she got sick. Find each one before the evening’s over.', 'Somebody is shouting outside a braiding shop that has nothing to do with this.', 'Mohamed’s fever came back over a hundred. He needs the van.'][s]}</p>`, 'Let’s go', () => this.go());
  },
  /* pick up from wherever the story stands */
  go() { const s = eb21().st; [() => this.fly(), () => this.van(), () => this.list(), () => this.trace(), () => this.shop(), () => this.nine()][s](); },
  intro() {
    this.card('Twenty-One Days', 'with Dr. Brooks · Arrivals, Philadelphia International', `<p>Aminata Kamara flew in from Freetown this morning. She’s here for a baby’s naming ceremony. Before that she spent a month nursing on an Ebola ward.</p><p><b>She feels fine. Get her to her sister’s, and be there if that changes.</b> Pays $1,500.</p>${this.NOTE}`, 'Talk to them', () => Talk.run('aminata', ['You’re the driver? Good. I’m Aminata. I’ll sit in the back with the window down, and you don’t need to look at me like that.', 'I’ve been a nurse for twenty-six years. On the ward I wore the suit, and somebody watched me take it off every single time. My temperature this morning was 36.6.', 'It can take up to twenty-one days to show. So for twenty-one days I stay home, I take my temperature, and I hold my grandniece through a window.'], () => Talk.run('brooks', ['Ebola isn’t in the air, and nobody passes it on before they’re sick. It spreads through the body fluids of somebody who has symptoms.', 'So today she’s just a person who needs a ride. If that changes, we move fast.'], null, [['Let’s get her home', () => this.fly()], ['Give me a minute', null]])));
  },
  /* ---- a ride in something of the city's. o: mot, col, from, to, time, hits (how many bumps it takes), done ---- */
  run(o) {
    if (Miss.busy()) return; if (Combat.on || Heat.n) { UI.toast('Not with company', 'Lose whoever’s after you first.', 2.6); return; }
    lendCar(o.mot, o.col, o.from.cx, o.from.cz, o.from.ch); const v = this.ride = Game.veh; this.bump = 0; let out = 0, last = 0;
    const M = Miss.start({ n: 'Twenty-One Days', color: '#5cd8ff', late: o.late || 'Too slow.', off: () => { this.ride = null; }, fail: w => { lendBack(); this.place(); UI.toast('Twenty-One Days: not this time', (w || '') + ' Dr. Brooks will set you up again.', 5); },
      upd: dt => { out = Game.veh === v ? 0 : out + dt; if (out > 25) { Miss.fail('You left the car.'); return false; } if (o.hits) { if (this.bump > last) { last = this.bump; if (last >= o.hits) { Miss.fail('Too rough. The crew in the back called it off.'); return false; } UI.toast('Easy!', `${o.hits - last} more like that and they stop the ride.`, 2.2); } Miss.on.bar = 1 - last / o.hits; } } });
    const leg = i => { const q = o.to[i]; Miss.go({ n: q.n, txt: q.txt, x: q.p.cx, z: q.p.cz, r: 8, time: q.time, fn: () => { if (Game.veh !== v) { Miss.fail('Where’s the car?'); return; } if (i + 1 < o.to.length) { if (q.fn) q.fn(); leg(i + 1); return; } Miss.end(); lendBack(); o.done(); } }); }; leg(0); return M;
  },
  secs: (a, b, v = 8.5, x = 50) => Math.round(Math.hypot(a.x - b.x, a.z - b.z) / v * 1.35 + x),
  fly() {
    const A = this.at; Cast.rm('aminata'); this.run({ mot: 'minivan', col: '#e8e6df', from: A.air, to: [{ n: 'Isatu’s place', txt: 'Drive Aminata to her sister’s on Woodland Avenue', p: A.house, time: 0 }], done: () => { this.step(1); Talk.run('isatu', ['Aminata! …No, stay there, I know, I KNOW. I’m hugging the air. This is me hugging the air.', 'The back room’s yours. Own bathroom. The baby’s name can wait three weeks. She doesn’t know she hasn’t got one.'], () => this.call()); } });
    if (Miss.on) UI.say('Aminata Kamara', 'You drive like my brother. That is not praise, but we always arrived.');
  },
  call() {
    UI.fade(() => Talk.run('aminata', ['It’s Aminata. I’m calling you and Dr. Brooks both. I’m at 38.9. I was tired last night and I told myself it was the flight.', 'I’ve shut the door and nobody comes in. I’ve written down everybody who’s touched me since seven o’clock yesterday evening. Come with the van.'], () => Talk.run('brooks', ['She did that exactly right. She called before she walked into any waiting room.', 'The crew’s suited up and they ride with her in the back. The cab is sealed off. All you do is drive, and drive it SMOOTH.'], null, [['I’ve got the wheel', () => this.van()], ['One second', null]])), '<small>Woodland Avenue</small>Eight days later', 1.2);
  },
  van() { const A = this.at; this.run({ mot: 'hauler', col: '#f4f6f6', from: A.house, hits: 4, to: [{ n: 'The isolation unit', txt: 'Take Aminata to the hospital. No hard hits', p: A.hosp, time: this.secs(A.house, A.hosp, 7, 90) }], late: 'The crew had to call another van.', done: () => { this.step(2); Talk.run('brooks', ['She’s in. The lab says it’s Ebola, the Zaire kind. That’s the one there’s an approved treatment for, and she’s getting it early.', 'Now the part nobody makes movies about. Who did she touch, and when?'], () => this.list()); } }); if (Miss.on) UI.say('Crew in the back', 'We’re strapped in. Pretend there’s a wedding cake back here.'); },

  /* ---- the list: who needs watching? yes means twenty-one days of check-ins ---- */
  WHO: [
    ['The man beside her on the plane', 'Shared an armrest for seven hours, eight days before she had any symptoms.', 0, 'She wasn’t sick yet. Nobody passes Ebola on before they have symptoms.'],
    ['Isatu, her sister', 'Wiped her face with a towel last night, bare-handed, when the fever started.', 1, 'Direct contact with sweat from somebody who’s sick. She goes on the list.'],
    ['The mail carrier', 'Waved to her through the window this morning.', 0, 'It doesn’t travel through the air or through glass.'],
    ['Mohamed, her nephew', 'Held the bucket when she threw up at midnight, then took it out and rinsed it.', 1, 'Body fluids, no gloves. He’s the one to worry about most.'],
    ['You', 'Drove her home from the airport last week. She had no fever.', 0, 'Before symptoms, and you never touched her. You’re fine.'],
    ['Mr. Reggie from next door', 'Caught her when she got dizzy on the back steps. She’d just been sick, and some of it got on his hands.', 1, 'He helped, and he got it on his skin. He goes on the list.'],
    ['Everybody at the African grocery on the corner', 'She has never been there. Somebody phoned it in because of the sign.', 0, 'That’s not a contact. That’s a rumor.']
  ],
  list() {
    const Q = mix10(this.WHO); let i = 0, bad = 0; const show = () => {
      if (i >= Q.length) { this.slip(bad); this.step(3); this.card('Three names', bad ? `${bad} wrong the first time. Dr. Brooks fixed ${bad > 1 ? 'them' : 'it'}.` : 'Every one right.', '<p>Isatu, Mohamed and Mr. Reggie. All three touched her after she got sick. None of them is sick now, so none of them can give it to anybody. If one gets a fever, you want to know within the hour.</p><p><b>Find them tonight.</b> They have to agree to it, so how you ask matters.</p>', 'Go find them', () => this.trace(), 'Later'); return; }
      const q = Q[i]; UI.card(`<h2>Who needs watching?</h2><p class="lead">${i + 1} of ${Q.length} · She got sick at seven last night</p><p><b>${esc(q[0])}</b><br>${esc(q[1])}</p><div class="row"><button class="big" id="yy">Watch for 21 days</button><button class="big" id="nn">Not a contact</button></div>`);
      const say = a => { const ok = a === q[2]; if (!ok) bad++; Snd.play(ok ? 'good' : 'bad'); UI.card(`<h2>${ok ? 'Right' : 'Not quite'}</h2><p class="lead">${esc(q[0])}</p><p>${esc(q[3])}</p><div class="row"><button class="big" id="nx">Next</button></div>`); $('nx').onclick = () => { i++; show(); }; }; $('yy').onclick = () => say(1); $('nn').onclick = () => say(0);
    }; show();
  },

  /* ---- getting them to say yes. [line, [answer, right, reply] x 3] ---- */
  ASK: {
    isatu: { b: 1, at: 'house', txt: 'Talk to Isatu on Woodland Avenue', R: [
      ['Is she alive? Just tell me that. Don’t do the voice. Tell me.', ['She’s awake, she’s being treated, and she asked about the baby.', 1, 'Of course she did. …Okay. Okay. I can breathe.'], ['I’m only here about your exposure.', 0, 'My exposure. That’s my SISTER.'], ['Everything’s going to be fine, I promise.', 0, 'You can’t promise that. Don’t promise me that.']],
      ['I wiped her face. I’d do it again. So what happens now, you lock us in?', ['You take your temperature twice a day, and we call you. If you feel sick, you call us first.', 1, 'Twice a day. I can do that. I’ll make a chart. I LOVE a chart.'], ['If you don’t cooperate, there are police.', 0, 'There it is. I wondered how long.'], ['Just wash your hands and don’t worry about it.', 0, 'I’m not a child. Tell me the real thing.']]] },
    mohamed: { b: 2, at: 'moh', txt: 'Find Mohamed at work on 52nd Street', R: [
      ['Lower your voice. If my boss hears that word I don’t have a job.', ['Let’s step outside. What you tell me stays with the health department.', 1, '…Thank you. Yeah. Over here.'], ['Your boss has a right to know.', 0, 'Then he can hear it from you. I’m going back in.'], ['It’s EBOLA, man, this is serious!', 0, 'Are you out of your MIND?']],
      ['I feel fine. I can’t sit home for three weeks. I send money back every Friday.', ['We’ll help with rent and food while you’re home. That’s part of the plan.', 1, 'For real? You could’ve opened with that.'], ['Everybody’s got bills.', 0, 'Yeah. And I’m going to go pay mine.'], ['Okay, just work until you feel sick.', 0, 'So it’s not serious? Which one is it?']]] },
    reggie: { b: 4, at: 'reg', txt: 'Find Mr. Reggie in Elmwood', R: [
      ['The lady next door? Yeah, I caught her. She was going down. What, was I supposed to let her fall?', ['No. You did a kind thing. Now let us look after you.', 1, 'Well. All right. My mother would’ve skinned me if I’d let her drop.'], ['You should’ve kept your distance.', 0, 'That’s not how I was raised.'], ['Did you know where she’s FROM?', 0, 'She’s from next door. Watch yourself.']],
      ['My cousin says there’s a tea for it. Forty dollars a box. He can get me a deal.', ['The tea won’t do it. A thermometer twice a day and our number will.', 1, 'I told him! I TOLD him. Forty dollars.'], ['Your cousin’s an idiot.', 0, 'He is. But he’s MY idiot.'], ['Couldn’t hurt.', 0, 'So I’m covered if I drink the tea? That what you’re saying?']]] }
  },
  trace() {
    if (Miss.busy()) return; const c = eb21().c, P = Game.P, id = Object.keys(this.ASK).filter(k => !(c & this.ASK[k].b)).sort((a, b) => gap10(this.at[this.ASK[a].at], P) - gap10(this.at[this.ASK[b].at], P))[0]; if (!id) { this.step(4); this.shop(); return; }
    const D = this.ASK[id], p = this.at[D.at], n = [1, 2, 4].filter(b => c & b).length + 1; Cast.put(id, p.x, p.z, p.ry, {});
    Miss.start({ n: 'Twenty-One Days', color: '#5cd8ff', late: 'It got too late. They’d gone.', fail: w => { this.slip(); this.place(); UI.toast('Twenty-One Days: not this time', (w || '') + ' Dr. Brooks is at the hospital. Try again.', 5); } });
    Miss.go({ n: CAST[id].name, txt: `${D.txt} (${n} of 3)`, x: p.x, z: p.z, r: 3.4, time: this.secs(p, P, 6, 90), fn: () => { if (Game.veh) Drive.off(1); Miss.on.t = null; this.ask(id, 0, 0); } });
  },
  ask(id, i, bad) {
    const D = this.ASK[id], Q = D.R[i], M = Miss.on; if (!M) return;
    if (!Q) { eb21().c |= D.b; Miss.end(); Game.store(); Snd.play('good'); UI.toast(CAST[id].name + ' is in', 'Twenty-one days, twice a day.', 3); setTimeout(() => { if (eb21().st === 3 && !Miss.on && !UI.open && outside()) this.trace(); }, 1500); return; }
    Talk.run(id, [Q[0]], null, mix10(Q.slice(1)).map(([t, ok, r]) => [t, () => { if (Miss.on !== M) return; Snd.play(ok ? 'good' : 'bad'); const b = bad + (ok ? 0 : 1); Talk.run(id, [r], () => { if (Miss.on !== M) return; if (b > 1) { Miss.fail('They walked off. People tell you the truth when they’re not scared of you.'); return; } if (!ok) this.slip(); this.ask(id, i + 1, b); }); }]));
  },

  /* ---- fear spreads faster than the virus: West Africans in Southwest Philadelphia really were treated like this in 2014 ---- */
  shop() {
    if (Miss.busy()) return; const p = this.at.salon; for (const [id, u] of [['loud21', -1.2], ['isatu', 1.4]]) Cast.put(id, p.x + Math.cos(p.ry) * u, p.z - Math.sin(p.ry) * u, p.ry, {});
    Miss.start({ n: 'Twenty-One Days', color: '#5cd8ff', fail: w => { this.place(); UI.toast('Twenty-One Days: not this time', (w || '') + ' Dr. Brooks can point you back there.', 5); } }); UI.say('Dr. Brooks', 'Somebody’s yelling outside a braiding shop on Woodland. The owner has never met Aminata. Can you get over there?');
    Miss.go({ n: 'The braiding shop', txt: 'Calm things down at the braiding shop', x: p.x, z: p.z, r: 4, time: 0, fn: () => { if (Game.veh) Drive.off(1); const M = Miss.on, end = (r, ok) => Talk.run('loud21', [r], () => { if (Miss.on !== M) return; if (!ok) { this.slip(); Miss.fail('He’s louder now, and there’s a crowd.'); return; } Miss.end(); this.step(5); Game.addBoo(25); Snd.play('crowd'); Talk.run('Shop owner', ['In 2014 people crossed the street from us. Kids got called names at school. We marched with signs that said “I am a West African, not a virus.”', 'You’re the first one who came in and asked if I was okay. Sit. You want your hair done?'], () => this.nine()); });
      Talk.run('loud21', ['They need to shut this place DOWN! They’re all from over there! I’m not breathing that air!'], null, mix10([['It isn’t in the air, and nobody here was ever exposed. You’re scaring people for nothing.', () => end('…It’s not in the air? The article said… okay, I didn’t finish the article. …Sorry, ma’am.', 1)], ['Let’s have them all tested, just to be safe.', () => end('SEE? Even the city says so!', 0)], ['Get lost before I make you.', () => end('Oh, you’re THREATENING me? Everybody film this!', 0)]])); } });
  },

  /* ---- day nine: the second case, caught in time ---- */
  nine() {
    UI.fade(() => Talk.run('mohamed', ['Hey. It’s Mohamed. Evening check. It’s 38.4. I took it three times.', 'I’m in my room over the shop with the door shut. I haven’t touched anybody. You said call first, so I’m calling first.'], () => Talk.run('brooks', ['This is why we do it. He’s been sick for an hour, not four days. Every hour now is one more hour he’s not in a bed with a drip in.', 'Van’s outside. Get him, get him here, and keep it smooth.'], null, [['On my way', () => this.dash()], ['One second', null]])), '<small>Eighteen check-ins later</small>Day nine', 1.2);
  },
  dash() {
    const A = this.at, t = this.secs(A.hosp, A.moh, 8, 45); this.run({ mot: 'hauler', col: '#f4f6f6', from: A.hosp, hits: 5, late: 'Too long. Another crew had to go.', to: [{ n: 'Mohamed', txt: 'Get to Mohamed on 52nd Street', p: A.moh, time: t, fn: () => UI.say('Crew in the back', 'He’s in, he walked in himself. Doors shut. GO.') }, { n: 'The isolation unit', txt: 'Get Mohamed to the hospital', p: A.hosp, time: t }],
      done: () => { this.step(6); UI.fade(() => { Snd.play('win'); this.card('Forty-two days', 'No new cases. It’s over.', '<p>That’s two full stretches of twenty-one days since anybody could last have caught it. Aminata walked out of the unit on her own feet. Mohamed was a week behind her.</p><p><b>You’re invited to Woodland Avenue.</b> There’s a baby who still needs a name.</p>', 'Put it on the map', () => { const p = this.at.house; Game.save.wp = { x: p.x, z: p.z, n: 'The naming ceremony' }; Game.reguide(); }, 'Later'); }, '<small>One check-in at a time</small>Forty-two days', 1.4); } });
  },
  finish() {
    Talk.run('aminata', ['You came! Come, come. You can come CLOSE now. Look at this. Nobody’s wearing a suit.', 'They’ve named her. Aminata. I told them it’s an old woman’s name. They said good, let her get old.', 'I’ve seen this go the other way, you know. The same virus. The difference was somebody called early, and somebody came.'], () => {
      const S = eb21(), n = S.slip, pay = n <= 2 ? 1500 : n <= 5 ? 1200 : 900; Game.save.items.thermo = 1; if (Game.save.wp && Game.save.wp.n === 'The naming ceremony') { Game.save.wp = null; Game.reguide(); } this.step(9); Game.earn(pay, 'City health department'); Snd.play('crowd');
      this.card('Baby Aminata', n <= 2 ? 'Two cases. Everybody lived. It stopped here.' : 'Two cases. Everybody lived. A few people had to be asked twice.', `<p><b>Aminata’s thermometer.</b> You look after yourself better now: everything that heals you works a quarter better.</p><p>What stopped it is what stops it in real life: nobody is contagious before symptoms, people who were exposed get checked for 21 days, and anybody who gets a fever calls first and is cared for early.</p>${this.NOTE}`, 'Stay for the food', null, '');
    });
  }
};
ITEMS.thermo = ['Aminata’s thermometer', 0, 'Everything that heals you works 25% better.', 'Finish Twenty-One Days'];
PLACEHOOK.push(() => Ebola.init());
{
  const heal = Game.heal; Game.heal = function (n, q) { return heal.call(this, this.save.items.thermo ? n * 1.25 : n, q); };
  /* lent cars take no damage, so knocks on our rides are counted here; one crash is one knock */
  const cr = Motor.crash; let t = -9; Motor.crash = function (v, sp) { if (v && v === Ebola.ride && sp > 7 && U.time.value - t > 1.5) { t = U.time.value; Ebola.bump++; } return cr.call(this, v, sp); };
  const again = () => Ebola.place(), rs = Game.resume, bg = Game.begin; Game.resume = function () { rs.call(this); again(); }; Game.begin = function (c) { if (!c) setTimeout(again, 950); bg.call(this, c); };
  /* the phone's leads, the map and dev mode */
  const spot = () => { const s = eb21().st, A = Ebola.at; return s === 0 ? A.air : s === 1 || s >= 6 ? A.house : A.hosp; }, info = () => { const s = eb21().st, p = spot(); return { n: 'Twenty-One Days', d: s === 0 ? 'Dr. Brooks · Arrivals, the airport' : s >= 6 ? 'The Kamara family · Woodland Avenue' : 'Dr. Brooks · ' + (s === 1 ? 'Woodland Avenue' : 'the hospital, University City'), s: s >= 9 ? '✓' : s ? `Step ${s} of 6` : 'New', x: p.x, z: p.z, b: '21', bg: '#1f5fa8', big: s < 9 ? 1 : 0 }; };
  /* fish: 1 keeps Leads from drawing its own pin, whose cache doesn't know our steps */
  const li = Leads.list; Leads.list = function () { const A = li.call(this); if (Ebola.at.air) A.push({ ...info(), fish: 1 }); return A; };
  const cp = cityPins; let src = null, sig = -1, out = null; cityPins = function (all) { const o = cp(all); if (!Ebola.at.air) return o; const s = eb21().st; if (!all && o === src && s === sig) return out; const q = info(), r = o.concat({ k: 'lead', name: q.n, d: q.d, x: q.x, z: q.z, b: q.b, bg: q.bg, fg: '#fff', big: q.big }); if (!all) { src = o; sig = s; out = r; } return r; };
  const ms = DevUI.missions; DevUI.missions = function () {
    const A = ms.call(this), S = eb21(), at = () => { const p = spot(); return { n: '', x: p.x, z: p.z, a: p.ry }; }, set = (st, c) => { S.st = st; S.c = c; Ebola.place(); }; if (!Ebola.at.air) return A;
    const run = (st, c, f) => { if (this.busy()) return; this.stop(); set(st, c); this.to(at(), 1); this.soon(f); };
    A.push({ k: 'Leads', n: 'Twenty-One Days (Ebola)', s: S.st >= 9 ? 'Done' : S.st ? 'Step ' + S.st : 'Not started', d: S.st >= 9, go: () => this.to(at()), start: () => { S.slip = 0; run(0, 0, () => Ebola.fly()); }, fin: () => { this.stop(); set(9, 7); Game.save.items.thermo = 1; }, reset: () => { this.stop(); S.slip = 0; set(0, 0); delete Game.save.items.thermo; } });
    [['the van', 1, 0, 'van'], ['the contacts', 3, 0, 'trace'], ['the braiding shop', 4, 7, 'shop'], ['day nine', 5, 7, 'dash']].forEach(([n, st, c, f]) => A.push({ k: 'Leads', n: 'Twenty-One Days: ' + n, s: 'Straight to it', d: S.st > st, go: () => this.to(at()), start: () => run(st, c, () => Ebola[f]()), fin: () => { this.stop(); set(st + 1, st >= 3 ? 7 : 0); }, reset: () => { this.stop(); set(st, c); } })); return A;
  };
}
