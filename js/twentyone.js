/* twentyone.js: "Twenty-One Days" on the 1:1 map. Aminata Kamara, a nurse from Freetown, flies in for her grandniece's naming ceremony after working an Ebola ward.
   She did everything right, she gets sick anyway, and you help the health department stop it there: the ride, the van, the list, the people on it, the second case.
   The outbreak and everybody in it are made up. The medical facts are not: they follow the CDC and the Philadelphia health department (SOURCES.md), so check there before changing a line.
   The virus is the threat, never the visitor. Keep it that way.
   The words are the first game's; the places, the rides and the beams are this map's. Progress is save.ebola: st is the step, c the contacts reached (bits), slip the mistakes. See docs/diseases.md. */
'use strict';
Ride.FIELDS.ebola = v => { const n = (k, b) => Number.isFinite(v?.[k]) ? Math.round(clamp(v[k], 0, b)) : 0; return { st: n('st', 9), c: n('c', 7), slip: n('slip', 999) }; };
const eb21 = () => Game.save.ebola;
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
  at: {}, bump: 0, xp: 450,
  active() { const s = eb21().st; return s >= 1 && s < 9; },
  step(v) { const S = eb21(); if (v !== undefined) { S.st = v; Ride.store(); this.place(); } return S.st; },
  slip(n = 1) { eb21().slip += n; Ride.store(); },
  where() { const s = eb21().st, A = this.at; return s === 0 ? A.air : s === 1 || s >= 6 ? A.house : A.hosp; },
  init() {
    const S = Stand.site, K = Quests.KIND; K.side ??= ['Side story', '#ff7ab0'];
    this.at = { air: S([39.8772, -75.2405], /ARRIVALS|DEPARTURES/), house: S([39.9270, -75.2320], /^WOODLAND AVE/), hosp: S([39.9497, -75.1935], /^SPRUCE ST|S 34TH ST/), moh: S([39.9585, -75.2250], /52ND ST$/), reg: S([39.9200, -75.2335], /^ELMWOOD AVE/), salon: S([39.9345, -75.2215], /^WOODLAND AVE|^CHESTER AVE/) };
    Quests.add({ id: 'ebola', kind: 'side', n: 'Twenty-One Days', say: 'Dr. Brooks and Aminata Kamara', act: 'Talk to Dr. Brooks', area: 'Philadelphia International', ...this.where(), over: () => eb21().st >= 9, hint: () => ['Drive Aminata to her sister’s', 'Take the van', 'Work out who needs watching', 'Find the three contacts', 'The braiding shop on Woodland', 'Day nine', 'The naming ceremony'][eb21().st] || 'Done', away: () => Miss.on?.n === 'Twenty-One Days' && eb21().st < 1, run: () => this.talk(), build: q => this.build(q) });
    this.place();
    const heal = Hero.heal; Hero.heal = function (n) { const h = Game.save.hp; return heal.call(this, n !== undefined && n > h && Game.save.items.thermo ? h + (n - h) * 1.25 : n); };
    const E = this; DevUI.add('you', function () {
      const S = eb21(), to = (st, c, f) => async () => { this.close(); if (Miss.on) Miss.end(); S.c = c; E.step(st); await Quests.go('ebola'); f?.(); };
      return this.h('Twenty-One Days', S.st >= 9 ? 'Finished' : 'Step ' + S.st + ' of 6') + this.seg([this.b('Airport', to(0, 0)), this.b('The van', to(1, 0, () => E.van())), this.b('The list', to(2, 0, () => E.list())), this.b('The contacts', to(3, 0, () => E.trace())), this.b('Braiding shop', to(4, 7, () => E.shop())), this.b('Day nine', to(5, 7, () => E.dash())), this.b('The ceremony', to(6, 7)), this.b('Forget it', () => { if (Miss.on) Miss.end(); S.c = S.slip = 0; delete Game.save.items.thermo; E.step(0); })]);
    });
  },
  /* where the story goes on, and who stands there. Not while a mission of ours is moving them about */
  place() {
    for (const k of ['21a', '21b', '21c', '21d']) Cast.rm(k); const q = Quests.by.ebola, p = this.where(), s = eb21().st; if (!q) return;
    StarMissions.redraw('ebola'); Object.assign(q, { x: p.x, z: p.z, spot: null, rows: null, late: 0, area: ['Philadelphia International', 'Southwest Philadelphia'][s] || (s < 6 ? 'University City' : 'Southwest Philadelphia'), say: s < 6 ? 'Dr. Brooks' : 'The Kamara family', act: s < 6 ? 'Talk to Dr. Brooks' : 'Talk to Aminata' });
  },
  build(q) {
    const s = eb21().st, m = castMesh(s < 6 ? 'brooks' : 'aminata'), by = (key, id, u, lines) => { const p = L2W({ x: q.spot.x, z: q.spot.z, ry: q.spot.a }, u, 0); Cast.put(id, p.x, p.z, q.spot.a, { key, talk: lines ? () => Talk.run(id, pick(lines)) : () => this.talk() }); }; q.m = m;
    if (s === 0) by('21a', 'aminata', 2.6); if (s < 6) return { m: [m] };
    by('21b', 'isatu', 2.6, [['Eat. You’re not leaving until you’ve had some jollof. You’re not leaving after that either.'], ['She says the baby has my nose. The baby has HER nose. We’re not discussing it.']]);
    by('21c', 'mohamed', -2.4, [['I lost eleven kilos and I’ve never been this hungry in my life.', 'You came fast. They told me how much that mattered. Thank you.']]);
    by('21d', 'reggie', 5, [['Twenty-one days, twice a day, thermometer in my mouth. I never missed one.', 'Would I help her up those steps again? Same second.']]); return { m: [m, this.party()] };
  },
  /* balloons, a cake and a banner behind the family, tight against the front of the house */
  party() {
    const G = new T3.Group(), g = new GB(), C = ['#1eb53a', '#ffffff', '#0072c6', '#f0b23a']; for (const x of [-3.1, 3.1]) { g.cyl(x, 0, -.75, .035, 2.9, '#d8dce0'); for (let i = 0; i < 5; i++) { const a = i * 1.26; g.add('sph', x + Math.cos(a) * .24, 2.95 + (i % 2) * .22, -.75 + Math.sin(a) * .14, .17, .21, .17, C[i % 4]); } }
    for (let i = 0; i < 24; i++) { const t = i / 23; g.sph(lerp(-3.05, 3.05, t), 2.86 - Math.sin(t * Math.PI) * .22, -.7, .035, '#ffe2a0', { glow: 2.4 }); } g.bx(2.9, .72, -.35, 1.3, .05, .6, '#ffffff'); for (const x of [2.35, 3.45]) g.bx(x, 0, -.35, .05, .72, .5, '#8a8f96'); g.cyl(2.9, .77, -.35, .2, .16, '#f8d7e4'); g.cyl(2.9, .93, -.35, .13, .13, '#ffffff'); g.sph(2.9, 1.1, -.35, .04, '#f0b23a');
    G.add(g.mesh()); const s = panel(signTex('WELCOME, BABY AMINATA', { bg: '#1f5fa8', ink: '#fff', center: true, w: 1024, h: 128 }), 4.4, .56, .5, { double: true }); s.position.set(0, 2.35, -.75); G.add(s); return G;
  },
  card(h, lead, body, btn, fn, no = 'Not now') { FriendKit.card(`<h2>${h}</h2><p class="lead">${lead}</p>${body}`, [[btn, fn]].concat(no ? [[no]] : []), true); },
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
  /* ---- a ride in something of the city's. o: mot, col, to, hits (how many bumps it takes), done. It starts at the kerb by you ---- */
  run(o) {
    if (!StarMissions.may()) return; const c = StarMissions.kerb(Game.P.x, Game.P.z), v = StarMissions.lend(o.mot, o.col, c.x, c.z, c.yaw); if (!v) return; let out = 0, calm = 0, hp = v.hp ??= 100; this.bump = 0;
    const M = StarMissions.begin({ n: 'Twenty-One Days', color: '#5cd8ff', late: o.late || 'Too slow.', fail: w => { StarMissions.back(); this.place(); UI.toast('Twenty-One Days: not this time', (w || '') + ' Dr. Brooks will set you up again.', 5); },
      upd: dt => {
        out = Driver.on === v ? 0 : out + dt; if (out > 25 || !Driver.cars.includes(v)) { Miss.fail('You left the car.'); return false; } calm -= dt; const hit = hp - v.hp > .5; if (v.hp < 60) v.hp = 100; hp = v.hp; if (!o.hits) return;
        if (hit && calm <= 0) { calm = 1.5; if (++this.bump >= o.hits) { Miss.fail('Too rough. The crew in the back called it off.'); return false; } UI.toast('Easy!', `${o.hits - this.bump} more like that and they stop the ride.`, 2.2); } Miss.on.bar = 1 - this.bump / o.hits;
      } });
    const leg = i => { const q = o.to[i]; StarMissions.go({ n: q.n, txt: q.txt, x: q.p.x, z: q.p.z, r: 14, time: q.time, fn: () => { if (Driver.on !== v) { Miss.fail('Where’s the car?'); return; } if (i + 1 < o.to.length) { if (q.fn) q.fn(); leg(i + 1); return; } Miss.end(); StarMissions.back(); o.done(); } }); }; leg(0); return M;
  },
  secs: (a, b, v = 11, x = 120) => Math.round(Math.hypot(a.x - b.x, a.z - b.z) / v * 1.35 + x),
  fly() {
    const A = this.at; this.run({ mot: 'minivan', col: '#e8e6df', to: [{ n: 'Isatu’s place', txt: 'Drive Aminata to her sister’s on Woodland Avenue', p: A.house, time: 0 }], done: () => { this.step(1); Talk.run('isatu', ['Aminata! …No, stay there, I know, I KNOW. I’m hugging the air. This is me hugging the air.', 'The back room’s yours. Own bathroom. The baby’s name can wait three weeks. She doesn’t know she hasn’t got one.'], () => this.call()); } });
    if (Miss.on) UI.say('Aminata Kamara', 'You drive like my brother. That is not praise, but we always arrived.');
  },
  call() {
    UI.fade(() => Talk.run('aminata', ['It’s Aminata. I’m calling you and Dr. Brooks both. I’m at 38.9. I was tired last night and I told myself it was the flight.', 'I’ve shut the door and nobody comes in. I’ve written down everybody who’s touched me since seven o’clock yesterday evening. Come with the van.'], () => Talk.run('brooks', ['She did that exactly right. She called before she walked into any waiting room.', 'The crew’s suited up and they ride with her in the back. The cab is sealed off. All you do is drive, and drive it SMOOTH.'], null, [['I’ve got the wheel', () => this.van()], ['One second', null]])), '<small>Woodland Avenue</small>Eight days later', 1.2);
  },
  van() { const A = this.at; this.run({ mot: 'hauler', col: '#f4f6f6', hits: 4, to: [{ n: 'The isolation unit', txt: 'Take Aminata to the hospital. No hard hits', p: A.hosp, time: this.secs(A.house, A.hosp) }], late: 'The crew had to call another van.', done: () => { this.step(2); Talk.run('brooks', ['She’s in. The lab says it’s Ebola, the Zaire kind. That’s the one there’s an approved treatment for, and she’s getting it early.', 'Now the part nobody makes movies about. Who did she touch, and when?'], () => this.list()); } }); if (Miss.on) UI.say('Crew in the back', 'We’re strapped in. Pretend there’s a wedding cake back here.'); },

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
    const Q = Stand.shuffle(this.WHO); let i = 0, bad = 0; const show = () => {
      if (i >= Q.length) { this.slip(bad); this.step(3); this.card('Three names', bad ? `${bad} wrong the first time. Dr. Brooks fixed ${bad > 1 ? 'them' : 'it'}.` : 'Every one right.', '<p>Isatu, Mohamed and Mr. Reggie. All three touched her after she got sick. None of them is sick now, so none of them can give it to anybody. If one gets a fever, you want to know within the hour.</p><p><b>Find them tonight.</b> They have to agree to it, so how you ask matters.</p>', 'Go find them', () => this.trace(), 'Later'); return; }
      const q = Q[i]; const say = a => () => { const ok = a === q[2]; if (!ok) bad++; Snd.play(ok ? 'good' : 'bad'); FriendKit.card(`<h2>${ok ? 'Right' : 'Not quite'}</h2><p class="lead">${esc(q[0])}</p><p>${esc(q[3])}</p>`, [['Next', () => { i++; show(); }]], true); };
      FriendKit.card(`<h2>Who needs watching?</h2><p class="lead">${i + 1} of ${Q.length} · She got sick at seven last night</p><p><b>${esc(q[0])}</b><br>${esc(q[1])}</p>`, [['Watch for 21 days', say(1)], ['Not a contact', say(0)]], true);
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
  /* somebody waits under the beam, once it has found its sidewalk */
  wait(id, u = 0) { const m = Marks.a.find(m => m.tag === 'miss'); if (!m) return; const t = setInterval(() => { if (!Miss.on || m.gone && !m.near?.spot) { clearInterval(t); return; } if (!m.near?.spot) return; clearInterval(t); const s = m.near.spot, p = L2W({ x: s.x, z: s.z, ry: s.a }, u, -.6); Cast.put(id, p.x, p.z, s.a, { key: '21' + id }); }, 250); },
  trace() {
    if (!StarMissions.may()) return; const c = eb21().c, P = Game.P, id = Object.keys(this.ASK).filter(k => !(c & this.ASK[k].b)).sort((a, b) => Math.hypot(this.at[this.ASK[a].at].x - P.x, this.at[this.ASK[a].at].z - P.z) - Math.hypot(this.at[this.ASK[b].at].x - P.x, this.at[this.ASK[b].at].z - P.z))[0]; if (!id) { this.step(4); this.shop(); return; }
    const D = this.ASK[id], p = this.at[D.at], n = [1, 2, 4].filter(b => c & b).length + 1;
    StarMissions.begin({ n: 'Twenty-One Days', color: '#5cd8ff', late: 'It got too late. They’d gone.', fail: w => { this.slip(); this.place(); UI.toast('Twenty-One Days: not this time', (w || '') + ' Dr. Brooks is at the hospital. Try again.', 5); } }, () => Cast.rm('21' + id));
    StarMissions.go({ n: CAST[id].name, txt: `${D.txt} (${n} of 3)`, x: p.x, z: p.z, r: 3.4, time: this.secs(p, P, 8, 150), fn: () => { if (Driver.on) Driver.leave(); Miss.on.t = null; this.ask(id, 0, 0); } }); this.wait(id);
  },
  ask(id, i, bad) {
    const D = this.ASK[id], Q = D.R[i], M = Miss.on; if (!M) return;
    if (!Q) { eb21().c |= D.b; Miss.end(); Ride.store(); Snd.play('good'); UI.toast(CAST[id].name + ' is in', 'Twenty-one days, twice a day.', 3); setTimeout(() => { if (eb21().st === 3 && !Miss.on && !FriendKit.open()) this.trace(); }, 1500); return; }
    Talk.run(id, [Q[0]], null, Stand.shuffle(Q.slice(1)).map(([t, ok, r]) => [t, () => { if (Miss.on !== M) return; Snd.play(ok ? 'good' : 'bad'); const b = bad + (ok ? 0 : 1); Talk.run(id, [r], () => { if (Miss.on !== M) return; if (b > 1) { Miss.fail('They walked off. People tell you the truth when they’re not scared of you.'); return; } if (!ok) this.slip(); this.ask(id, i + 1, b); }); }]));
  },

  /* ---- fear spreads faster than the virus: West Africans in Southwest Philadelphia really were treated like this in 2014 ---- */
  shop() {
    if (!StarMissions.may()) return; const p = this.at.salon;
    StarMissions.begin({ n: 'Twenty-One Days', color: '#5cd8ff', fail: w => { this.place(); UI.toast('Twenty-One Days: not this time', (w || '') + ' Dr. Brooks can point you back there.', 5); } }, () => { Cast.rm('21loud21'); Cast.rm('21isatu'); }); UI.say('Dr. Brooks', 'Somebody’s yelling outside a braiding shop on Woodland. The owner has never met Aminata. Can you get over there?');
    StarMissions.go({ n: 'The braiding shop', txt: 'Calm things down at the braiding shop', x: p.x, z: p.z, r: 4, time: 0, fn: () => { if (Driver.on) Driver.leave(); const M = Miss.on, end = (r, ok) => Talk.run('loud21', [r], () => { if (Miss.on !== M) return; if (!ok) { this.slip(); Miss.fail('He’s louder now, and there’s a crowd.'); return; } Miss.end(); this.step(5); Snd.play('crowd'); Talk.run('Shop owner', ['In 2014 people crossed the street from us. Kids got called names at school. We marched with signs that said “I am a West African, not a virus.”', 'You’re the first one who came in and asked if I was okay. Sit. You want your hair done?'], () => this.nine()); });
      Talk.run('loud21', ['They need to shut this place DOWN! They’re all from over there! I’m not breathing that air!'], null, Stand.shuffle([['It isn’t in the air, and nobody here was ever exposed. You’re scaring people for nothing.', () => end('…It’s not in the air? The article said… okay, I didn’t finish the article. …Sorry, ma’am.', 1)], ['Let’s have them all tested, just to be safe.', () => end('SEE? Even the city says so!', 0)], ['Get lost before I make you.', () => end('Oh, you’re THREATENING me? Everybody film this!', 0)]])); } }); this.wait('loud21', -1.2); this.wait('isatu', 1.4);
  },

  /* ---- day nine: the second case, caught in time ---- */
  nine() {
    UI.fade(() => Talk.run('mohamed', ['Hey. It’s Mohamed. Evening check. It’s 38.4. I took it three times.', 'I’m in my room over the shop with the door shut. I haven’t touched anybody. You said call first, so I’m calling first.'], () => Talk.run('brooks', ['This is why we do it. He’s been sick for an hour, not four days. Every hour now is one more hour he’s not in a bed with a drip in.', 'Van’s outside. Get him, get him here, and keep it smooth.'], null, [['On my way', () => this.dash()], ['One second', null]])), '<small>Eighteen check-ins later</small>Day nine', 1.2);
  },
  async dash() {
    const A = this.at, t = this.secs(A.hosp, A.moh, 12, 75), P = Game.P; if (Math.hypot(P.x - A.hosp.x, P.z - A.hosp.z) > 150) await Quests.go('ebola'); this.run({ mot: 'hauler', col: '#f4f6f6', hits: 5, late: 'Too long. Another crew had to go.', to: [{ n: 'Mohamed', txt: 'Get to Mohamed on 52nd Street', p: A.moh, time: t, fn: () => UI.say('Crew in the back', 'He’s in, he walked in himself. Doors shut. GO.') }, { n: 'The isolation unit', txt: 'Get Mohamed to the hospital', p: A.hosp, time: t }],
      done: () => { this.step(6); UI.fade(() => { Snd.play('win'); this.card('Forty-two days', 'No new cases. It’s over.', '<p>That’s two full stretches of twenty-one days since anybody could last have caught it. Aminata walked out of the unit on her own feet. Mohamed was a week behind her.</p><p><b>You’re invited to Woodland Avenue.</b> There’s a baby who still needs a name.</p>', 'Put it on the map', () => { if (Game.save.track !== 'ebola') Quests.track('ebola'); }, 'Later'); }, '<small>One check-in at a time</small>Forty-two days', 1.4); } });
  },
  finish() {
    Talk.run('aminata', ['You came! Come, come. You can come CLOSE now. Look at this. Nobody’s wearing a suit.', 'They’ve named her. Aminata. I told them it’s an old woman’s name. They said good, let her get old.', 'I’ve seen this go the other way, you know. The same virus. The difference was somebody called early, and somebody came.'], () => {
      const S = eb21(), n = S.slip, pay = n <= 2 ? 1500 : n <= 5 ? 1200 : 900; Game.save.items.thermo = 1; if (Game.save.track === 'ebola') Game.save.track = null; this.step(9); Ride.earn(pay, 'City health department', true); Skills.award(this.xp); Ride.store(); Snd.play('crowd');
      this.card('Baby Aminata', n <= 2 ? 'Two cases. Everybody lived. It stopped here.' : 'Two cases. Everybody lived. A few people had to be asked twice.', `<p><b>Aminata’s thermometer.</b> You look after yourself better now: everything that heals you works a quarter better.</p><p>What stopped it is what stops it in real life: nobody is contagious before symptoms, people who were exposed get checked for 21 days, and anybody who gets a fever calls first and is cared for early.</p>${this.NOTE}`, 'Stay for the food', null, '');
    });
  }
};
ITEMS.thermo = ['Aminata’s thermometer', 0, 'Everything that heals you works 25% better.', 'Finish Twenty-One Days'];
SideStories.parts.push(Ebola);
