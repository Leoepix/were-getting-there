/* story8.js: the long story. Four acts, a radio that both sides use, and a threat that grows as you do.
   Act 1 Everybody's Late · Act 2 The Squeeze · Act 3 The Board · Act 4 Under
   Nothing here names a boss or a place before you have met it: ask Story.name(id) and Story.known(id). */
'use strict';
SAVE0_EXTRA.s8 = { act: 1, heard: [], met: [], lt: [], shell: 0, lv: 0, top: 0, tapes: [], freed: 0, end: 0, banks: {}, bag: 0, jobs: 0, nm: { n: 0, best: 0, wheel: 0 }, disc: [], intro: 0 };
Game.save.s8 = JSON.parse(JSON.stringify(SAVE0_EXTRA.s8));
/* the story's part of the save; older saves get the missing pieces the first time anything asks */
const s8 = () => { const S = Game.save; if (!S.s8) S.s8 = {}; if (!S.s8._ok) { for (const k in SAVE0_EXTRA.s8) if (S.s8[k] === undefined) S.s8[k] = JSON.parse(JSON.stringify(SAVE0_EXTRA.s8[k])); Object.defineProperty(S.s8, '_ok', { value: 1, enumerable: false }); } return S.s8; };

Object.assign(CAST, {
  dot: { name: 'Dot', tag: 'Dispatcher, overnight desk. Thirty-four years on the radio.' },
  grid: { name: 'Gridlock', tag: 'He has never once been in a hurry' },
  barn: { name: 'Barnaby Gridley', tag: 'Assistant Planner, Highways, 1951 to 1973' }
});

/* ---------------- the radio: words that play while you keep moving ---------------- */
const Radio = {
  q: [], cur: null, t: 0,
  el() { let e = $('radio8'); if (!e) { e = document.createElement('div'); e.id = 'radio8'; e.innerHTML = '<canvas width="180" height="180"></canvas><div><b></b><p></p></div>'; document.body.append(e); } return e; },
  /* lines: [[who, text], ...]; done runs after the last one */
  play(lines, done) { this.q.push({ l: lines.slice(), done }); },
  busy() { return !!(this.cur || this.q.length); },
  stop() { this.q = []; this.cur = null; this.el().className = ''; },
  next() {
    const c = this.cur, e = this.el(); if (!c.l.length) { this.cur = null; e.className = ''; if (c.done) c.done(); return; }
    const [who, txt] = c.l.shift(), bad = who === 'grid'; this.who = who; this.txt = txt; this.n = 0; this.t = 1.5 + txt.length * .055;
    e.className = 'on ' + (bad ? 'bad' : who); e.querySelector('b').textContent = bad ? (s8().heard.includes('name') ? 'GRIDLOCK' : 'UNKNOWN SIGNAL') : who === 'dot' ? 'DOT, CONTROL CENTER' : (CAST[who] || FRIENDS[who] || { name: who }).name; this.face();
    if (bad) { Game.glitch = Math.max(Game.glitch || 0, .5); Snd.nz(.5, 900, { v: .16, to: 200 }); Snd.tone(58, 1.3, { v: .13, type: 'sawtooth', to: 41 }); } else { Snd.nz(.09, 2400, { v: .1 }); Snd.tone(880, .06, { v: .05 }); }
    Snd.say(txt, bad ? { pitch: .2, rate: .82 } : { pitch: 1.05, rate: 1.04 });
  },
  update(dt) {
    if (!this.cur) { if (this.q.length && !UI.open && !UI.fading && Game.playing()) { this.cur = this.q.shift(); this.next(); } return; }
    if (UI.open && UI.open !== 'talk') return; this.t -= dt; const p = this.el().querySelector('p'); this.n = Math.min(this.txt.length, this.n + dt * 46); const s = this.txt.slice(0, Math.ceil(this.n)); if (p.textContent !== s) p.textContent = s; this.ft = (this.ft || 0) - dt; if (this.ft < 0) { this.ft = .09; this.face(); } if (this.t <= 0) this.next();
  },
  face() {
    const g = this.el().querySelector('canvas').getContext('2d'), t = U.time.value, talk = this.n < (this.txt || '').length ? Math.abs(Math.sin(t * 13)) : 0; g.fillStyle = this.who === 'grid' ? '#12060c' : '#0d1c26'; g.fillRect(0, 0, 180, 180);
    if (this.who === 'grid') { /* two headlights and a grille, badly tuned */
      const j = () => rnd(-2.5, 2.5) * (Math.random() < .15 ? 6 : 1); for (const s of [-1, 1]) { const x = 90 + s * 38 + j(), y = 70 + j(), r = g.createRadialGradient(x, y, 2, x, y, 38); r.addColorStop(0, '#fff'); r.addColorStop(.3, '#ffe9a0'); r.addColorStop(1, '#ff3a2000'); g.fillStyle = r; g.beginPath(); g.arc(x, y, 38, 0, TAU); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 26, y - 26 + s * -9); g.lineTo(x + 26, y - 26 + s * 9); g.stroke(); }
      g.fillStyle = '#ff5a3a'; for (let i = 0; i < 9; i++) { const h = 10 + talk * 24 * (.5 + .5 * Math.sin(i * 2 + t * 20)); g.fillRect(43 + i * 11 + j() * .4, 130 - h / 2, 6, h); } g.fillStyle = '#ffffff14'; for (let y = (t * 60 | 0) % 6; y < 180; y += 6) g.fillRect(0, y, 180, 2); if (Math.random() < .3) { g.fillStyle = '#b48aff55'; g.fillRect(0, rnd(0, 170), 180, rnd(3, 16)); }
    } else if (this.who === 'dot') { /* a woman with a headset and reading glasses on a chain */
      g.fillStyle = '#1d3b4c'; for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { g.fillStyle = ['#2a6a7a', '#2f7f5a', '#7a4a3a'][(i * 3 + k + (t * 1.5 | 0)) % 3]; g.fillRect(8 + i * 36, 8 + k * 20, 28, 12); }
      g.fillStyle = '#24508a'; g.beginPath(); g.ellipse(90, 186, 66, 46, 0, 0, TAU); g.fill(); g.fillStyle = '#c98d6a'; g.fillRect(78, 122, 24, 28); g.beginPath(); g.ellipse(90, 92, 33, 40, 0, 0, TAU); g.fill(); g.fillStyle = '#c9c6c0'; g.beginPath(); g.ellipse(90, 62, 41, 27, 0, Math.PI, TAU); g.fill(); g.beginPath(); g.ellipse(54, 82, 11, 27, .2, 0, TAU); g.fill(); g.beginPath(); g.ellipse(126, 82, 11, 27, -.2, 0, TAU); g.fill();
      g.strokeStyle = '#3a2a20'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.arc(90 + s * 14, 90, 11, 0, TAU); g.stroke(); g.fillStyle = '#1b1310'; g.beginPath(); g.arc(90 + s * 14, 90, 3.2, 0, TAU); g.fill(); } g.fillStyle = '#7a2a2a'; g.beginPath(); g.ellipse(90, 114, 10, 2 + talk * 7, 0, 0, TAU); g.fill(); g.strokeStyle = '#16181c'; g.lineWidth = 6; g.beginPath(); g.arc(90, 80, 44, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(48, 96); g.quadraticCurveTo(54, 122, 78, 116); g.stroke();
    } else { g.fillStyle = '#ffd23f'; g.font = `800 110px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((CAST[this.who] || FRIENDS[this.who] || { name: '?' }).name[0], 90, 96); }
  }
};

/* ---------------- the six who run the city for him. Nobody tells you their names ---------------- */
const LTS = {
  expired: { ll: [39.9502, -75.1718], re: /Walnut|Sansom/, col: '#ff3a4a', hint: 'The meters by Rittenhouse', tease: 'Every meter on the block reads the same thing.', need: 8 },
  pete: { ll: [40.0392, -75.1446], re: /Broad|Olney/, col: '#ff9a3a', hint: 'Something under Olney', tease: 'The street is breathing.', need: 10 },
  rotary: { ll: [39.9583, -75.1710], re: /Logan|Parkway|19th|Race|Vine/, col: '#5cd8ff', hint: 'Logan Circle won’t let anyone out', tease: 'Nineteen cars. Same circle. Since Tuesday.', need: 13 },
  detour: { ll: [40.0262, -75.2246], re: /Main|Cotton|Levering|Green Lane/, col: '#ffb020', hint: 'Signs in Manayunk that moved', tease: 'Three arrows. They all point at you.', need: 16 },
  toll: { ll: [39.9538, -75.1478], re: /Race|Vine|5th|6th|4th|New/, col: '#c8a0ff', hint: 'The gate at the foot of the bridge', tease: 'EXACT CHANGE ONLY.', need: 19 },
  rush: { ll: [39.9086, -75.1706], re: /Broad|Pattison/, col: '#ff5ad0', hint: 'A pileup that keeps getting up', tease: 'Four lanes. All of them are looking at you.', need: 22 }
};
const LTWIN = {
  expired: { key: 'the brass key', perk: 'Paid in Full', txt: 'Nobody can ticket you again. Parking tickets and paper attacks take no cash.', r: [['dot', 'You broke the meter. You broke THE meter. The whole of Walnut Street just started moving, I’m watching it on the board and I am crying a little bit.'], ['dot', 'He dropped something. A key? Hold on to it. I don’t know what it opens, and that bothers me.']] },
  pete: { key: 'the iron key', perk: 'Sure Feet', txt: 'You can’t be knocked slow, and falls and shocks from the ground hurt half as much.', r: [['dot', 'Seventeen feet deep, that hole was. They found a Buick in it. A nice one.'], ['dot', 'There’s tunnels down there that aren’t on any map I have. And I have ALL the maps.']] },
  rotary: { key: 'the round key', perk: 'Right of Way', txt: 'Your dodge comes back almost twice as fast.', r: [['dot', 'A man just called to say he’s been in Logan Circle for three days and he’s home now. He wanted to thank somebody. I said I’d pass it on.'], ['grid', 'That was MY circle.']] },
  detour: { key: 'the bent key', perk: 'Local Knowledge', txt: 'Hidden things near you show on the small map.', r: [['dot', 'All the signs in Manayunk turned back around at once. My cousin lives up there. She says it sounded like applause.'], ['dot', 'I pulled her file. There’s no file. There’s a job title. “Assistant to the Underpass.”']] },
  toll: { key: 'the silver key', perk: 'Exact Change', txt: 'Every goon drops half again as much cash.', r: [['dot', 'The bridge is free. I don’t mean open, I mean FREE. He had eleven tons of quarters in there, hon.'], ['dot', 'One of the coins was stamped with an address. It’s City Hall. It’s City Hall, but the floor number is negative.']] },
  rush: { key: 'the red key', perk: 'Second Wind', txt: 'Your Health limit goes up by 40.', r: [['dot', 'Broad Street is moving. North AND south. I’ve worked this desk thirty-four years and I have never typed those words.'], ['grid', 'You are making very good time. I want you to remember how that felt.']] }
};
const LBNAME = { signal: 'L', boot: 'B', derrick: 'G', devil: 'P', phantom: 'M' };

const Story = {
  t: 0, still: 0, amb: 0,
  /* 0 at the start, 1 when the whole city is his problem */
  threat() { const S = Game.save, q = s8(); if (Dev.on && this.force !== undefined) return this.force; if (S.done && q.end) return .12; const guns = Arms.mine().length + ['bat', 'whizgun', 'chair', 'cannon', 'vest', 'jacket'].filter(k => S.items[k]).length; return clamp(-Object.keys(q.banks).length * .02 + Game.count() / HUBS.length * .33 + (S.bosses.length + q.lt.length) / 11 * .35 + Math.min(1, guns / 9) * .2 + (q.shell ? .12 : 0)); },
  met: id => s8().met.includes(id), know(id) { const q = s8(); if (!q.met.includes(id)) q.met.push(id); },
  /* a boss's name, or question marks until you have stood in front of them */
  name(k) { const id = LBNAME[k] ? k : k, D = EN[BOSSKEY[id] || id]; return this.met(id) || Game.save.bosses.includes(id) || s8().lt.includes(id) ? D.name : '???'; },
  keys: () => s8().lt.length + Game.save.bosses.length,
  open(id) { const q = s8(); return q.act >= 2 && !q.lt.includes(id) && (Game.count() >= LTS[id].need || q.act >= 3 || q.end); },
  pow() { return Game.count() + (Game.save.bosses.length + s8().lt.length) * 2; },

  /* ---- things that happen once, in order ---- */
  BEATS: [
    { id: 'dot0', when: S => Game.count() >= 1, run: () => Radio.play([['dot', 'Hello? Rider? You’re on the token-booth line. Don’t hang up. Nobody has picked up that line since 1994.'], ['dot', 'I’m Dot. I run the overnight desk. I saw what you did to those cone fellas on my cameras, and I said a word I don’t say at work.'], ['dot', 'Something’s wrong with this city, hon. Everything’s late. Not regular late. LATE late. Keep riding. I’ll keep watching.']]) },
    { id: 'four', when: S => Game.count() >= 4, run: () => { Snd.play('alarm'); Game.glitch = 1; Radio.play([['dot', 'Did you see that? Every light in the city went red. Every one, same second. 4:44.'], ['dot', 'I’ve got eleven minutes missing from every clock on the board. Not stopped. MISSING. Like somebody took them.']]); } },
    { id: 'name', when: S => Game.count() >= 7 || S.bosses.length || S.done, run: () => { Story.act(2); Radio.play([['grid', 'Good evening, Philadelphia. You are going nowhere.'], ['grid', 'Do not be alarmed. You were already going nowhere. I have only made it official.'], ['grid', 'I am Gridlock. I have been here since before your bridges. I eat the minutes you spend waiting, and you, all of you, have been so generous.'], ['grid', 'One of you keeps arriving on time. I would like that to stop.'], ['dot', 'He means you. Oh, I don’t like that he means you.']]); } },
    { id: 'squeeze', when: S => s8().act >= 2 && Game.count() >= 9, run: () => Radio.play([['dot', 'I’ve been digging. He’s got people. Six of them, running pieces of the street for him. No names on anything. Just complaints.'], ['dot', 'I put question marks on your map where the complaints pile up. I don’t know what’s standing there. I just know nobody drives past it twice.']]) },
    { id: 'money', when: S => s8().act >= 2 && Game.count() >= 11, run: () => Radio.play([['dot', 'I followed the money. Every parking ticket, every toll, every tow. It all lands in five little banks owned by something called Gridley Holding.'], ['dot', 'I’m a public servant, so I’m not telling you to rob a bank. I’m only saying they’re on your map now, and that I’ll be looking at a different camera.']]) },
    { id: 'lt1', when: () => s8().lt.length >= 1, run: () => Radio.play([['grid', 'You broke something of mine. That is all right. I have more, and now they know your face.']]) },
    { id: 'armed', when: () => Arms.mine().length >= 2 && s8().act >= 2, run: () => Radio.play([['grid', 'I see you have been shopping. Good. My people were getting bored.'], ['dot', 'He’s putting plating on them. I can see it on the cameras. The more you carry, the more he sends. Be careful, hon.']]) },
    { id: 'board', when: S => s8().act >= 2 && (Game.count() >= Math.floor(HUBS.length * .55) || s8().lt.length + S.bosses.length >= 4), run: () => { Story.act(3); Radio.play([['grid', 'I convened the board. We agreed that you are a delay.'], ['grid', 'I do not hate you. I want that on the record. I want you to sit in this with me. I have saved you a lane.'], ['dot', 'He’s putting chrome on them now, and he’s sending them in fours. Whatever you’re carrying, carry more of it.']]); } },
    { id: 'tape1', when: () => s8().lt.length >= 3, run: () => Radio.play([['dot', 'I found him. I found him in the city archive, in a box marked HIGHWAYS, DO NOT KEEP.'], ['dot', 'Barnaby Gridley. Assistant planner. In the fifties he drew an expressway straight across South Street. Ten lanes. He was going to knock down eight thousand homes for it.'], ['dot', 'The neighbors stopped him. My mother carried a sign. He went down to the sub-basement to get his drawings the day they cancelled it, and nobody ever saw him come back up.']]) },
    { id: 'half', when: S => Story.keys() >= 7, run: () => Radio.play([['dot', 'Seven keys. There’s a door under City Hall with eleven locks and no handle. I walked past it every day for thirty-four years. I thought it was a closet.'], ['grid', 'Dorothy. You are up very late.'], ['dot', '…He knows my name.']]) },
    { id: 'eleven', when: S => Story.keys() >= 11, run: () => Radio.play([['dot', 'That’s all eleven. Every lock but the last one, and the last one is him.'], ['dot', 'He rides the El at night. Alongside it. Outside the window. Finish every friend’s quest, get on the L, and he’ll come to you.'], ['grid', 'I will. I have been looking forward to it. I do not look forward to much.']]) },
    { id: 'under', when: () => s8().shell && !s8().end, run: () => Story.standstill() }
  ],
  act(n) { const q = s8(); if (q.act >= n) return; q.act = n; const T = { 2: ['Act Two', 'The Squeeze', 'He knows your name now.'], 3: ['Act Three', 'The Board', 'Six chairs. Six keys.'], 4: ['Act Four', 'Under', 'He lives below the city he stopped.'] }[n]; this.title(...T); Game.store(); Game.reguide(); },
  title(a, b, c) { let e = $('act8'); if (!e) { e = document.createElement('div'); e.id = 'act8'; document.body.append(e); } e.innerHTML = `<small>${esc(a)}</small><b>${esc(b)}</b><span>${esc(c)}</span>`; e.className = ''; void e.offsetWidth; e.className = 'go'; Snd.play('boom'); Snd.tone(46, 3.2, { v: .3, type: 'sawtooth', to: 34 }); Game.glitch = 1; Game.shake(.5); },
  /* the night everything stops */
  standstill() {
    this.act(4); this.still = 1; Snd.play('roar'); Radio.play([['dot', 'You did it. You knocked him clean off the, wait. Wait. The board just went dark.'], ['grid', 'That was a coat. I have others.'], ['dot', 'Rider, all the clocks. Everything on the street just stopped. I can see people standing on one foot. Get to City Hall. There’s someone in the hall outside my d'], ['grid', 'Dorothy has left her desk. She has had a very long shift.'], ['grid', 'The last lock is open. Come down. Bring everyone’s minutes. I will give you a tour.']], () => { Game.reguide(); UI.toast('The door under City Hall is open', 'Follow the marker. Eat first.', 6); });
  },
  /* everyone but you stands still between the shell and the end */
  frozen() { const q = s8(); return !!(q.shell && !q.end && !(Dev.on && this.thaw)); },

  update(dt) {
    Radio.update(dt); this.hud(dt); const T = this.threat(), f = this.frozen(); if (Gfx.u && Gfx.u.uThreat) Gfx.u.uThreat.value = damp(Gfx.u.uThreat.value, Under() ? 0 : Math.max(0, T - .3) * 1.1 + (f ? .5 : 0), .6, dt);
    if (!Game.playing() || UI.open || UI.fading || Combat.on || Final.on || Radio.busy() || Miss.on || Home.in || Talk.on || Under()) return; this.t -= dt; if (this.t > 0) return; this.t = 1.2;
    const q = s8(), S = Game.save; for (const b of this.BEATS) if (!q.heard.includes(b.id) && b.when(S)) { q.heard.push(b.id); b.run(); Game.store(); this.t = 14; return; }
    /* now and then he has something to say */
    if (q.act >= 2 && !q.end) { this.amb += 1.2; if (this.amb > (this.gap || 210)) { this.amb = 0; this.gap = rnd(260, 420) - T * 110; Radio.play([['grid', pick(T < .4 ? GSAY[0] : T < .75 ? GSAY[1] : GSAY[2])]]); } }
  },
  hud(dt) { this.ht = (this.ht || 0) - dt; if (this.ht > 0) return; this.ht = .5; let e = $('grip'); if (!e) { e = document.createElement('div'); e.id = 'grip'; e.innerHTML = '<span></span><div><i></i></div>'; $('hud').append(e); } const q = s8(), on = q.act >= 2 && !q.end; e.style.display = on ? '' : 'none'; if (!on) return; const T = this.threat(); e.firstElementChild.textContent = 'Gridlock’s grip'; e.querySelector('i').style.width = Math.round(T * 100) + '%'; e.classList.toggle('hot', T > .66); },
  /* a lieutenant is down */
  won(id) {
    const q = s8(), W0 = LTWIN[id], S = Game.save; if (!q.lt.includes(id)) q.lt.push(id); this.know(id); Lair.drop(id); S.ice = Game.maxIce(); Game.heal(200, true); Game.earn(180 + q.lt.length * 60, 'His petty cash'); Game.store(); Snd.play('win'); FX8.boom(V3(Game.P.x, Game.P.y + 1.5, Game.P.z), 2);
    const left = 11 - this.keys(); UI.card(`<div class="got"><h2>${esc(EN[id].name)} is finished</h2><p class="lead">You pick up ${W0.key}.</p><p class="perk"><b>${esc(W0.perk)}</b><br>${esc(W0.txt)}</p><p class="dim">${left > 0 ? `${left} of the eleven locks still shut.` : 'All eleven. There is one lock left, and it isn’t a lock.'}</p><div class="row"><button class="big" id="lk8">Take it</button></div></div>`); $('lk8').onclick = () => { UI.card(null); Radio.play(W0.r); }; Game.reguide(); UI.hud();
  }
};
const GSAY = [
  ['There is a red light at Broad and Snyder. It has been red for nine minutes. Isn’t that restful?', 'I counted your steps today. So many. And for what?', 'You could sit down. There are benches. I had them made uncomfortable, but there are benches.', 'Someone is double parked on every street you have ever loved. That is me. That is a gift.'],
  ['You are carrying a great deal now. It must be heavy. I will send more people to help you put it down.', 'I had a drawing once. Ten lanes. It was so straight.', 'Your friends are waiting for you. I can taste it. Waiting is best when it is for someone.', 'I have moved the detour. Then I moved it again. I am having a lovely evening.', 'My people wear chrome now. You did that. I hope you’re flattered.'],
  ['You are very close. I can hear you through the floor.', 'When this is over there will be one long afternoon, and everyone will be in it.', 'They called it progress when I drew it, and they called it a mistake when I finished. I have had time to think about which.', 'Do you know what is under City Hall? Everyone who ever said “I’ll be there in five.”']
];

/* ---------------- how the threat is felt ---------------- */
{
  const chrome = () => Story._ch || (Story._ch = makeVC({ metalness: .92, roughness: .18, envMapIntensity: 1.7 }));
  /* everything he sends gets tougher as the threat climbs, and some of it comes plated */
  const sp = Combat.spawn; Combat.spawn = function (k, boss, at) {
    const e = sp.call(this, k, boss, at), T = Story.threat(), f = Dungeon.on ? 1 : 0; let m = boss ? 1 + T * .7 : 1 + T * .95; if (e.D.fix) m = 1;
    if (!boss && !e.D.fix && T > .34 && Math.random() < (T - .28) * .42 + f * .08) { e.chrome = 1; m *= 1.75; e.m.scale.multiplyScalar(1.12); for (const p of [e.P.body, ...(e.P.arms || []), ...(e.P.legs || [])]) if (p && p.isMesh && !p.isInstancedMesh) p.material = chrome(); }
    e.hp = e.max = e.hp * m; if (boss) Story.know(k === 'bootboss' ? 'boot' : k); return e;
  };
  const kl = Combat.kill; Combat.kill = function (e) { const was = e.dead; kl.call(this, e); if (was) return; const c = Math.ceil(e.D.cash / 2) * ((e.chrome ? 2 : 0) + (s8().lt.includes('toll') ? .5 : 0)); if (c >= 1) Game.earn(Math.ceil(c), e.chrome ? 'Chrome plating' : 'Exact change', true); if (e.chrome || e.boss) FX8.boom(this.root.localToWorld(e.m.position.clone().setY(this.fl(e.m.position) + 1)), e.boss ? 2.2 : .7); else FX8.emit(10, this.root.localToWorld(e.m.position.clone().setY(this.fl(e.m.position) + .8)), { c: '#ffd9a0', sp: 4, life: .5, s: .05 }); };
  const hu = Game.hurt; Game.hurt = function (d, env) { return hu.call(this, env ? d : d * (1 + Story.threat() * .4), env); };
  const mh = Game.maxHp; Game.maxHp = function () { return mh.call(this) + (s8().lt.includes('rush') ? 40 : 0) + Object.keys(s8().banks).length * 6; };
  const dd = Game.doDash; Game.doDash = function () { const c = this.dashCd; dd.call(this); if (this.dashCd !== c && s8().lt.includes('rotary')) this.dashCd = .48; };
  /* more of them, and by the end better ones */
  const sf = Game.streetFight; Game.streetFight = function (list, o = {}) { if (!o.boss && !o.fix) { const T = Story.threat(), n = Math.floor(T * 3.4); if (s8().act >= 2) { list = list.map(k => /^crew|^rita/.test(k) || Math.random() > T * .5 ? k : pick(['hook', 'drone', 'plate'])); for (let i = 0; i < n; i++) list.push(pick(T > .5 ? ['hook', 'drone', 'plate', 'ticket', 'honker'] : ['cone', 'ticket', 'drone', 'boot'])); o = { ...o, max: (o.max || 3) + (T > .55 ? 1 : 0) }; } } return sf.call(this, list, o); };
  /* on the trains too */
  const cs = Combat.start; Combat.start = function (par, B, types, o = {}) { if (!B.street && !o.boss && types.length && s8().act >= 2) types = types.map(k => Math.random() < Story.threat() * .4 ? pick(['hook', 'plate', k]) : k); return cs.call(this, par, B, types, o); };
  /* the ticket man's perk */
  const cu = Combat.update; Combat.update = function (dt, pl) { if (s8().lt.includes('expired')) for (const f of this.foe) if (f.kind === 'paper') f.kind = 'pap'; if (s8().lt.includes('pete') && Game.slow > .6) Game.slow = .6; cu.call(this, dt, pl); if (this.on) for (const e of this.list) if (!e.dead && e.D.ai && e.st !== 'in' && !(e.frz > 0) && !(e.stun > 0)) e.D.ai(e, dt, pl, this); Haz.update(dt, pl); };
  /* the frozen city */
  const uc = updateCars; updateCars = function (dt, P, py) { if (Under()) return; uc(Story.frozen() ? 0 : dt, P, py); }; const up = updatePeds; updatePeds = function (dt, P, v) { if (Under()) return; up(Story.frozen() ? 0 : dt, P, v); };
}

/* ---------------- things that land on the ground: a ring to warn you, then the thing itself ---------------- */
const Haz = {
  a: [],
  /* o: x, z, r radius (or w,l,a for a strip), t warning time, d damage, col, hit(h), hold how long it stays dangerous */
  add(o) { const h = { t0: 1.1, r: 1.6, d: 16, col: '#ff3a2a', hold: .12, ...o }; h.t = h.t0; const g = new GB(); if (h.l) { g.box(0, .04, 0, h.w, .03, h.l, h.col, { glow: 1.2 }); for (const s of [-1, 1]) g.box(s * h.w / 2, .06, 0, .12, .05, h.l, '#fff2c8', { glow: 2.4 }); } else { g.add('torusT', 0, .05, 0, h.r, h.r, .5, h.col, { rx: Math.PI / 2, glow: 3 }); g.add('cyl24', 0, .03, 0, h.r * .96, .02, h.r * .96, h.col, { glow: .5 }); } h.y = Combat.fl({ x: h.x, z: h.z, y: Game.P.y }); h.m = g.mesh(Story._hz || (Story._hz = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .6, depthWrite: false, color: '#ffffff' })), false); h.m.position.set(h.x, h.y, h.z); h.m.rotation.y = h.a || 0; Combat.host().add(h.m); this.a.push(h); return h; },
  clear() { this.a.forEach(h => disposeTree(h.m)); this.a = []; },
  inside(h, x, z) { const dx = x - h.x, dz = z - h.z; if (!h.l) return dx * dx + dz * dz < h.r * h.r; const c = Math.cos(h.a || 0), s = Math.sin(h.a || 0); return Math.abs(dx * c - dz * s) < h.w / 2 && Math.abs(dx * s + dz * c) < h.l / 2; },
  update(dt, pl) { if (!this.a.length) return; if (!Combat.on) { this.clear(); return; } for (const h of this.a) { h.t -= dt; const k = 1 - clamp(h.t / h.t0); if (!h.done) { if (!h.l) h.m.scale.set(.35 + .65 * k, 1, .35 + .65 * k); else h.m.scale.set(.3 + .7 * k, 1, 1); } if (h.t <= 0 && !h.done) { h.done = 1; h.e = h.hold; if (h.hit) h.hit(h); else { FX8.boom(Combat.host().localToWorld(V3(h.x, h.y + .3, h.z)), h.r * .45); Snd.play('boom'); } Game.shake(.28); } if (h.done) { h.e -= dt; if (!h.hurt && h.d && this.inside(h, pl.x, pl.z) && Math.abs(pl.y - h.y) < (h.tall ? 3 : .8)) { h.hurt = 1; Game.hurt(h.d * (h.d && s8().lt.includes('pete') ? .5 : 1)); } if (h.e <= 0) { h.dead = 1; disposeTree(h.m); } } } this.a = this.a.filter(h => !h.dead); }
};
