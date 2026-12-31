/* neighbors.js: eight made-up Philadelphians to stop and talk to (`Folks`). Some are fat, some are trans, one or two are both, and all of them have somewhere to be.
   House rule for their lines: they tell the jokes, they are never the joke, and nobody's body or gender is a problem for the story to solve.
   Each one gives something small the first time (`gift`). Meeting all eight sets off Denise's block party money, once. Progress is save.folks.
   What Renée says about Dewey's is true and has to stay that way; see SOURCES.md. Load after headliners.js. */
'use strict';
SAVE0_EXTRA.folks = { met: [], done: 0 };
const folks = () => { const S = Game.save; if (!S.folks || !Array.isArray(S.folks.met)) S.folks = { met: [], done: 0 }; return S.folks; };
/* an apron in small pieces, so that it bends round whoever wears it: from the chest down to `lo` */
const bib = (g, hi, lo, c) => { for (let y = hi; y > lo; y -= .04) { const w = y > 1.16 ? 2 : 4; for (let i = -w; i <= w; i++) g.box(i * .024, y - .02, .112 - Math.abs(i) * .0035 * (y > 1.16 ? 1 : 1.6), .0245, .041, .012, c); } };
const FOLKS = {
  renee: {
    name: 'Renée Baptiste', tag: 'Rittenhouse. Thirty-one years in the token booth.', ll: [39.9491, -75.1692], re: /17th/, hood: 'Rittenhouse',
    fig: { h: .98, w: { b: 'f', skin: '#7d5138', shirt: '#6a3a8c', pants: '#24262c', hair: '#cfcabd', shoe: '#1c1c1c', acc: '#5bcefa', long: true, top: 'bob', x: ['skirt', 'glasses', 'pin'], girth: .5, pear: .5 }, look(g) { for (const s of [-1, 1]) g.sph(s * .095, 1.61, .012, .013, '#ffd34d', { glow: .3 }); } },
    hi: ['Thirty-one years I sold tokens at 15th Street. Now there’s no tokens and no booth, and I still know who jumped the turnstile in 1994.', 'I transitioned on that job. Some people were ugly about it. Most just wanted two tokens and a transfer.'],
    ask: [['Why this corner?', ['Dewey’s was right along here. A lunch counter. In April 1965 they stopped serving anybody they decided was gay or dressed wrong for a man or a woman.', 'More than a hundred and fifty people came and sat in. Black, white, gay, lesbian, trans. Four got arrested. A week later they came right back.', 'And Dewey’s gave in. Four years before Stonewall, baby. There’s a marker. Read it out loud.']], ['Any advice for a rider?', ['Stand behind the line, let people off first, and say good morning to the operator. That’s the whole religion.']]],
    chat: ['No, I don’t miss counting tokens. Yes, I kept a jar. No, you can’t see the jar.', 'My knees say rain. My knees are better than Channel 6.', 'You read that marker yet? I’ll wait. I’m retired.'], gift: ['Renée’s last roll of tokens', 25]
  },
  andre: {
    name: 'Andre Whitlock', tag: 'Baltimore Avenue. Barber. Fades while you wait.', ll: [39.9478, -75.2182], re: /Baltimore/, hood: 'Cedar Park',
    fig: { h: .97, w: { b: 'm', skin: '#8a5a3c', shirt: '#17181c', pants: '#3a4a68', hair: '#120e0d', shoe: '#e8e6e0', acc: '#1d4f91', long: false, top: 'crop', x: ['beard', 'pin'], girth: 0 }, look(g) { bib(g, 1.3, .78, '#2f5fa8'); }, hand(g) { g.box(.25, .83, .09, .04, .15, .05, '#c8ccd0'); g.box(.25, .915, .09, .045, .02, .055, '#22252c'); } },
    hi: ['Chair’s open. Well, the chair’s inside. I’m on my break. The break is open.', 'My first real haircut, the guy didn’t ask what I wanted, he asked who I was. I’m trans, I was nineteen, I about cried in the chair. So now I ask.'],
    ask: [['Who am I, then?', ['Somebody who’s been running for trains. I can see it in the hairline. Sit still.', 'There. Now you look like the train waits for YOU.']], ['How’s business?', ['Saturdays there’s a line to the trolley stop. Half of them want a cut. The other half want to argue about the Sixers.', 'First haircut after you come out is free here. No speech, no sign. You just tell me and I put the money back in your hand.']]],
    chat: ['Beard took four years to connect. FOUR. I named it.', 'Don’t cut your own bangs. I’m a barber, not a paramedic.', 'The 34 goes right past my window. Best TV in the city.'], gift: ['On the house, and the tip’s for you', 15], heal: 100
  },
  sol: {
    name: 'Soledad Reyes', tag: 'Kensington. Welds things that stay welded.', ll: [39.9880, -75.1275], re: /Front|Kensington|Lehigh|American/, hood: 'Kensington',
    fig: { h: 1.03, w: { b: 'f', skin: '#c68a60', shirt: '#4a5a6a', pants: '#2b3340', hair: '#1a1210', shoe: '#5a3a26', acc: '#e8303a', long: true, top: 'pony', x: [], girth: .8, pear: .2 }, look(g) { bib(g, 1.34, .7, '#c9a06a'); g.dome(0, 1.69, -.005, .118, '#d9ab22'); g.box(0, 1.695, .12, .17, .012, .08, '#d9ab22'); }, hand(g) { g.rod(V3(.25, .82, .02), V3(.25, .82, .3), .018, '#8a8f96'); g.box(.25, .84, .3, .03, .07, .03, '#d9ab22'); } },
    hi: ['Careful, that railing’s hot. I’m kidding. It was hot an hour ago.', 'Soledad. Sol’s fine. I do gates, stairs, stoops, and one time a six-foot steel chicken for a guy who paid up front.'],
    ask: [['What are you building?', ['A gate for the garden on the corner. My wife grows peppers in there that should need a permit.', 'See the hinge? Big enough for a wheelchair and one stubborn kid swinging on it. I measured the kid.']], ['How’d you get into welding?', ['High school shop. I was the biggest kid in there and I thought I was a boy. Got one of those right. I AM big.', 'The day I came back to the shop as Soledad, my foreman looks up and goes, “You’re late.” Best thing anybody ever said to me.']]],
    chat: ['You want a thing fixed right or fixed today? …Fine, both. Cash.', 'People ask can I lift that. Buddy, I lifted the one before it.', 'The El’s all steel. Sixty years from now it’ll still be there, still loud.'], gift: ['Sol paid you for holding the other end', 20]
  },
  wren: {
    name: 'Wren Kowalski', tag: 'Clark Park. Sells paperbacks off a folding table.', ll: [39.9489, -75.2099], re: /43rd/, hood: 'Spruce Hill',
    fig: { h: .96, w: { b: 'f', skin: '#f1c9a5', shirt: '#3f6b52', pants: '#8a7a5c', hair: '#c8602a', shoe: '#8d1f22', acc: '#d9b04a', long: true, top: 'short', x: ['scarf', 'tote', 'pin'], girth: .3, pear: 1 }, hand(g) { g.box(.25, .84, .1, .035, .2, .14, '#c8302a'); g.box(.268, .84, .1, .004, .16, .1, '#f2efe6'); } },
    hi: ['Two for five dollars, and if you tell me you’ll bring it back it’s a library. I’m Wren. They, them, and if you forget, just keep walking, you’ll get it next time.', 'I match people to books. Don’t tell me what you like. Tell me what bus you take.'],
    ask: [['Regional Rail.', ['Long book. Family saga. Somebody inherits a house. You’ve got a table seat and you use it.']], ['The El.', ['Short stories. You want an ending by Girard.', 'And nothing with a quiet part.']], ['I walk.', ['Poetry. Fits in a coat, works at a red light.']]],
    chat: ['Somebody traded me a cookbook with the good page torn out. Monster.', 'My grandmother calls me “my Wren.” She’s ninety-one. She got it in one try.', 'If it rains I have eleven seconds. I’ve practiced.'], gift: ['There was money pressed in the book', 10]
  },
  denise: {
    name: 'Denise Coleman', tag: 'Point Breeze. Block captain, nineteen years running.', ll: [39.9330, -75.1800], re: /Point Breeze|20th|Dickinson|Tasker|Reed|21st/, hood: 'Point Breeze',
    fig: { h: .97, w: { b: 'f', skin: '#6b4028', shirt: '#e0702a', pants: '#2a2d38', hair: '#120e0d', shoe: '#e8e6e0', acc: '#ffd23f', long: true, top: 'bun', x: [], girth: 1, pear: .6 }, look(g) { for (const s of [-1, 1]) g.add('torusT', s * .098, 1.585, .01, .008, .03, .5, '#ffd34d', { glow: .3 }); }, hand(g) { g.box(.25, .84, .1, .02, .27, .2, '#8a5a34'); g.box(.262, .84, .1, .006, .24, .17, '#f7f3e6'); } },
    hi: ['You’re standing on my block. That’s fine. Just know that you’re standing on my BLOCK.', 'Nineteen years captain. Swept it, planted it, buried two mayors’ promises under it. Name’s Denise.'],
    ask: [['What does a captain do?', ['Permits, brooms, birthdays, and one phone number at the Streets Department that I will take to my grave.', 'And I put the music on for the block party. That part’s not in the manual. I wrote the manual.']], ['Need a hand?', ['I always need a hand. Go meet the neighbors. All over the city, not just mine: a barber, a welder, a swimmer, somebody with books.', 'A block’s just people who know each other’s names. When you know all eight of us, come back and see me.']]],
    chat: ['That tree’s older than you. Say excuse me.', 'I don’t gossip. I keep minutes.', 'Big woman, big voice, big broom. You’d be surprised how clean a street gets.'], gift: ['Denise’s broom crew pays on the spot', 20]
  },
  frank: {
    name: 'Frank Nowak', tag: 'Port Richmond. Baritone sax, thirty New Year’s Days.', ll: [39.9760, -75.1090], re: /Richmond|Allegheny|Aramingo|Belgrade|Thompson/, hood: 'Port Richmond',
    fig: { h: 1.04, w: { b: 'm', skin: '#f1c9a5', shirt: '#1d4f91', pants: '#3a3b40', hair: '#d8d3c8', shoe: '#1c1c1c', acc: '#d9b04a', long: true, top: 'capb', x: ['beard'], girth: .9, pear: 0 }, look(g) { g.add('torusT', 0, 1.4, .02, .1, .12, .5, '#22252c', { rx: .9 }); const b = '#b8862a'; g.rod(V3(.03, 1.36, .12), V3(.07, 1.02, .15), .016, b); g.rod(V3(.07, 1.02, .15), V3(.11, .99, .17), .026, b); g.rod(V3(.11, .99, .17), V3(.135, 1.12, .17), .03, b); g.add('cone', .14, 1.16, .17, .055, -.1, .055, '#d9a83a'); for (let i = 0; i < 4; i++) g.sph(.04 + i * .008, 1.3 - i * .07, .15, .011, '#f0dca0'); } },
    hi: ['Frank. Thirty New Year’s Days up Broad Street in sequins, and I was cold for every one of them.', 'Baritone sax. You need lungs and you need ballast. God gave me both.'],
    ask: [['Play something.', ['*He plays four bars of “Oh! Dem Golden Slippers,” slow, like it’s a love song. A window opens. Somebody claps.*', 'See, everybody plays it fast. It’s a pretty tune if you let it sit down.']], ['Isn’t the suit heavy?', ['Sixty pounds with the back piece. My wife sews it. She lets it out every year and she lets me think the sequins shrank.', 'Forty-six years married. She still comes to Broad Street. She brings the soup.']]],
    chat: ['You know what day’s coming? It’s always coming. We start sewing in February.', 'Worked the piers till they closed ’em. Now I just look at ’em. They look back.', 'I do the strut at weddings. I do it at the Acme. No one has asked me to stop.'], gift: ['Frank’s tip jar was full, he says', 15]
  },
  tasha: {
    name: 'Tasha Monroe', tag: 'Germantown. Teaches dance, all sizes, no mirrors.', ll: [40.0345, -75.1730], re: /Germantown|Chelten/, hood: 'Germantown',
    fig: { h: 1, w: { b: 'f', skin: '#8d5a3a', shirt: '#1f9a8a', pants: '#17181c', hair: '#2a1a12', shoe: '#f4f4f0', acc: '#e0287a', long: false, top: 'fro', x: [], girth: .9, pear: 1 }, look(g) { for (const s of [-1, 1]) g.add('torusT', s * .1, 1.58, .01, .008, .032, .5, '#e0287a'); } },
    hi: ['Five, six, seven, and you’re late, but come in. Tasha. I teach hip-hop on Tuesdays and line dances to anybody’s aunt on Saturdays.', 'No mirrors in my studio. You don’t need to see it. You need to HEAR it.'],
    ask: [['Teach me a step.', ['Weight on the left. No, YOUR left. Now let the hip finish the sentence. …There it is!', 'You’ve been walking around with that the whole time and nobody told you.']], ['You ever compete?', ['Twice. First time a judge told me I was “light on my feet for my size.” Second time I took first, and I was exactly the same size.', 'Trophy’s in the studio. We hang coats on it.']]],
    chat: ['The 23 has a rhythm. Doors, bell, brakes. I choreographed it once. Three buses came at the end. Very realistic.', 'Stretch. I’m not asking.', 'You’re bouncing. I saw that. You’re welcome.'], gift: ['First class is free, and she paid YOU', 15], bop: 4
  },
  omar: {
    name: 'Omar Haddad', tag: 'Fairmount Park. Swims the long way.', ll: [39.9672, -75.1795], re: /Fairmount Avenue|Pennsylvania/, hood: 'Fairmount',
    fig: { h: 1.02, w: { b: 'm', skin: '#c68a60', shirt: '#2f6fd0', pants: '#22303c', hair: '#17120f', shoe: '#1c1c1c', acc: '#2fa35a', long: false, shorts: true, top: 'none', x: ['beard'], girth: .7, pear: .3 }, look(g) { g.add('torusT', 0, 1.42, .03, .09, .11, .6, '#ffd23f', { rx: .9 }); g.box(0, 1.29, .115, .03, .045, .02, '#c8ccd0'); }, hand(g) { g.add('cyl', .25, .76, .09, .045, .2, .045, '#8ad8ff'); } },
    hi: ['Don’t swim in the Schuylkill. I say it to everybody, I say it first, so it’s out of the way. Omar.', 'I coach the grown-ups who never learned. Forty, sixty, eighty years old. My oldest beginner is eighty-three and she’s a shark.'],
    ask: [['What’s the secret?', ['Breathe out. Everybody thinks swimming is about breathing in. You’re all just full of old air.', 'Fat floats, by the way. I tell my beginners that on day one, slap the belly, jump in. The whole room relaxes.']], ['How far do you go?', ['Did ten miles in Delaware Bay last summer. Jellyfish the whole way. I sang to them. They didn’t care for it.']]],
    chat: ['Put your face in a sink and blow bubbles. That’s lesson one. It’s free.', 'My doctor asks what I do for exercise and then he has to sit down.', 'Rowers go backwards and act like that’s normal.'], gift: ['Omar bet you’d hold your breath longer', 15]
  }
};
const Folks = {
  init() {
    for (const id in FOLKS) {
      const F = FOLKS[id]; CAST[id] = { name: F.name, tag: F.tag }; KITF[id] = { ...F.fig, fit: 1 }; const q = siteOnRoad(F.ll[0], F.ll[1], 2.4, 2, F.re) || siteOnRoad(F.ll[0], F.ll[1], 2.4, 2); if (!q) continue;
      const x = q.x + Math.sin(q.ry) * .7, z = q.z + Math.cos(q.ry) * .7; F.at = { x, z, ry: q.ry, r: q.r }; KEEP.push({ x: q.x, z: q.z, w: 1.5, d: 1.5, c: Math.cos(q.ry), s: Math.sin(q.ry) }); this.put(id);
    }
  },
  put(id) { const F = FOLKS[id]; if (F.at) Cast.put(id, F.at.x, F.at.z, F.at.ry, { talk: () => this.talk(id), bop: F.bop }); },
  /* continuing a game clears the street of everybody (crew.js) */
  back() { for (const id in FOLKS) this.put(id); },
  met: id => folks().met.includes(id), n: () => folks().met.filter(id => FOLKS[id]).length, all: () => Object.keys(FOLKS).length,
  talk(id) {
    const F = FOLKS[id]; if (id === 'denise' && this.n() === this.all() && !folks().done) { this.party(); return; }
    Talk.run(id, this.met(id) ? [pick(F.chat)] : F.hi, null, F.ask.map(([t, l]) => [t, () => Talk.run(id, l, () => this.meet(id))]).concat([['See you around', () => this.meet(id)]]));
  },
  /* the first time only */
  meet(id) {
    if (this.met(id)) return; const F = FOLKS[id], S = folks(); S.met.push(id); if (F.heal && Game.save.hp < Game.maxHp()) Game.heal(F.heal); Game.earn(F.gift[1], F.gift[0]); Snd.play('good');
    const n = this.n(), N = this.all(); UI.toast(`You know ${F.name} now`, n < N ? `${n} of ${N} neighbors met.` : S.done ? '' : 'That’s all eight. Denise said to come back and see her.', 4); Game.store();
  },
  party() {
    Talk.run('denise', ['A barber, a bookseller, a welder, a dancer, a swimmer, a saxophone and Miss Renée. You went and met everybody.', 'You know what that is? That’s a block. It’s just a long one.', 'We close the street Saturday. This is from the party fund, and don’t you argue with me. You’re an honorary captain. There’s a broom that comes with it.'], () => {
      const S = folks(); if (S.done) return; S.done = 1; Game.earn(150, 'The block party fund'); Snd.play('win'); Game.store(); UI.toast('Honorary block captain', 'Eight neighbors, one very long block.', 5);
    });
  }
};
PLACEHOOK.push(() => Folks.init());
{
  const rs = Game.resume; Game.resume = function (...q) { const r = rs.apply(this, q); Folks.back(); return r; };
  const cp = cityPins; let src = null, sig = '', out = null; cityPins = function (all) {
    const o = cp(all), k = folks().met.join() + folks().done; if (!all && o === src && k === sig) return out;
    const r = o.concat(Object.keys(FOLKS).filter(id => FOLKS[id].at).map(id => { const F = FOLKS[id], m = Folks.met(id); return { k: 'neighbor', name: m || all ? F.name : 'A neighbor', d: m || all ? F.tag : `Somebody to say hello to. ${F.hood}.`, x: F.at.x, z: F.at.z, b: m ? '✓' : 'N', bg: m ? '#2fbf71' : '#e0702a', fg: '#fff' }; })); if (!all) { src = o; sig = k; out = r; } return r;
  };
  const cat = MapV.cat; MapV.cat = function (t, o) { return o && o.k === 'neighbor' ? 'ppl' : cat.call(this, t, o); };
  const pl = DevUI.places; DevUI.places = function () { const A = pl.call(this); if (!A.some(p => p.nb)) for (const id in FOLKS) { const F = FOLKS[id]; if (F.at) A.push({ c: 'Neighbors', n: F.name, s: F.hood, x: F.at.x, z: F.at.z, f: (F.name + ' ' + F.tag + ' ' + F.hood).toLowerCase(), nb: 1 }); } return A; };
}
