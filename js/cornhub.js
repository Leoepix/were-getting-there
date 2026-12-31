/* cornhub.js: Cornhub, the food app on the in-game phone. Every dish in it is on a real menu in the game: the best-looking
   ones around you, the places that sell them, and six made-up food creators, who also stand outside six of the counters.
   Progress is in save.corn; read it through corn(), which fills in what an older save lacks. */
'use strict';
const Cornhub = (() => {
  const AREA = 3000 * .3, ENOUGH = 8, SHOW = 12; // three real km, but always at least this many dishes; posts on a page
  /* at: the hub they film at. like: the dishes they post about. say: captions, {d} is the dish and {s} the place */
  const CREATORS = {
    dom: { n: 'Long Roll Dom', h: '@longrolldom', at: 'erie', fans: 48200, c: '#c8402a', like: /steak|whiz|witout|cutlet|roast pork|hoagie/i,
      bio: 'It’s about the bread. It was always about the bread.', who: { body: 'm', hat: 'cap', shirt: '#c8402a', seed: 611 },
      say: ['{d}. Look at that roll. LOOK at it. I’m not crying, it’s the onions.', 'Drove past nine other places to get to {s}. No regrets, one parking ticket.', 'If the bread doesn’t fight back a little, I don’t want it. {d} fights back.'],
      meet: 'Hold this end of the roll. No, HOLD it. Feel that? That’s structure.' },
    basia: { n: 'Basia Eats', h: '@basiaeats', at: 'pierogi', fans: 21700, c: '#8a3a6b', like: /pierogi|kielbasa|pączki|dumpling|soup|noodle/i,
      bio: 'Reviews approved by my grandmother, or not posted.', who: { body: 'f', shirt: '#8a3a6b', seed: 624 },
      say: ['Showed {d} to my grandmother. She nodded once. That’s five stars.', '{s} does not skimp on the filling. I checked. Eleven times.', 'You can hear how soft {d} is. Turn your sound on.'],
      meet: 'My grandmother’s inside, judging the onions. If she comes out smiling, I can post it.' },
    wanda: { n: 'Wooder Ice Wanda', h: '@wandascoops', at: 'ice', fans: 35900, c: '#1c7fa6', like: /\bice\b|gelati|slush|frozen|lemon|milkshake|cake|cannoli|tart|taffy|cookie|apple dumpling/i,
      bio: 'Dessert first. Dessert second. We’ll see about third.', who: { body: 'f', shirt: '#2aa3cc', hat: 'cap', seed: 637 },
      say: ['Two spoons, no sharing. {d}, everybody.', 'My dentist follows me and he is NOT happy about {d}.', 'Weather says forty degrees. {s} says {d}. I trust {s}.'],
      meet: 'It’s wooder ice. Say it right or they put your cup at the back of the line.' },
    vern: { n: 'Vegetable Vern', h: '@justthegreens', at: 'pork', fans: 312, c: '#3f7a35', like: /rabe|long hots|salad|onions|peppers|peach|wrap|tomato|popcorn/i,
      bio: 'I only review the vegetable. Please stop asking about the meat.', who: { body: 'm', shirt: '#4f8f3f', seed: 650 },
      say: ['{d}. The green part: magnificent. There was also a sandwich.', 'Three hundred followers and every one of them eats their greens. {s}, thank you.', 'I asked {s} for just the vegetable. They laughed. I was serious.'],
      meet: 'Do you see that broccoli rabe? Nobody films the broccoli rabe. I film the broccoli rabe.' },
    hush: { n: 'The Quiet Chewer', h: '@quietchewer', at: 'diner', fans: 90400, c: '#4b4f7a', like: /fries|pretzel|pork roll|breakfast|cracker|popcorn|peanut|coffee|chocolate/i,
      bio: '(crunch)', who: { body: 'm', shirt: '#4b4f7a', hat: 'beanie', seed: 663 },
      say: ['(crunch) … {d} … (crunch)', '{s}. Eleven minutes. No talking. One spoon dropped, we kept it in.', '(very soft sip) … (nod)'],
      meet: '(whispering) We’re rolling. Could you… chew somewhere else? Thank you. Big fan.' },
    zepski: { n: 'Coach Zepski', h: '@nolettucecoach', at: 'zep', fans: 15800, c: '#1e6b46', like: /zep|tomato pie|pizza|slice|square pie|birch beer|hot dog|dollar-dog|burger/i,
      bio: 'LETTUCE IS A PENALTY. FIFTEEN YARDS.', who: { body: 'h', shirt: '#1e6b46', hat: 'cap', seed: 676 },
      say: ['{d}! THAT’S FUNDAMENTALS! THAT’S WHAT WE PRACTICE FOR!', '{s} LEFT IT ALL ON THE PLATE TODAY. SO DID I. I’M GOING BACK FOR SECONDS.', 'NO LETTUCE. NO EXCUSES. {d}!'],
      meet: 'ONE MEAT! ONE CHEESE! ZERO LETTUCE! BRING IT IN! Okay, now go eat something.' }
  };
  /* what each place says about its own food */
  const BOAST = {
    tower: 'Twisted by hand, eaten in the dark, second balcony.', trucks: 'White sauce on everything. Ask for less and we’ll pretend we didn’t hear.', rocky: 'Seventy-two steps, then a pretzel. In that order, or don’t. We’re a cart.',
    dilworth: 'Powdered sugar lands on your coat. That’s how people know you were here.', rtm: 'Still warm, still dripping, still a line. Come before noon.', liberty: 'The pepper pot has been going since before you had a phone.',
    harbor: 'Crab fries with a river view. The gulls have seen this post too.', fishtown: 'Corner piece. Crispy edge. High score.', pierogi: 'Pinched this morning. Onions since dawn.',
    pretzel: 'Straight off the belt. Mind your fingers.', erie: 'Chopped, stacked, melted. We don’t do small.', temple: 'Fits in one hand. Leaves the other for defense.',
    chinatown: 'Pulled to order. Watch the window, then watch your shirt.', kimmel: 'You have fifteen minutes and one cookie. Make it count.', magic: 'Six colors of water ice, on a wall of ten thousand tiles.',
    passyunk: 'Know your order before you reach the window. Wit or witout.', pork: 'Sharp prov. Rabe. Juice down to the elbow.', ice: 'Half cherry, half lemon, all of your afternoon.',
    stadium: 'Tastes better when we’re winning. Tastes fine either way.', touch: 'No crusts. We’re professionals.', zoo: 'Popcorn. For people. Please stop showing it to the peacocks.',
    eastern: 'Best meal ever served in this building. Low bar. We cleared it.', fishing: 'Shad season is short. So is the line, if you hurry.', franklin: 'It’s a square burger. It fits the square. You get it.',
    aquarium: 'Folds like Jersey, tastes like Jersey.', diner: 'Breakfast at 3 a.m. looks like this. Every booth’s open.', dino: 'Picked in the county. Drips on your shirt in the county.',
    shore: 'Vinegar, salt, wind. Hold on to your bag.', kop: 'It’s enormous. You carry it with two hands and a plan.', zep: 'One meat, provolone, tomato, onion, oil, peppers. Put the lettuce down.', mart: 'The hoagies are in the back. The good ones are further back.'
  };
  const PLAIN = ['{d}. No filter, that’s just how it comes out.', 'Somebody asked if {d} is real. Come find out.', 'Made another {d}. Had to show somebody.', 'This {d} has a good side. It’s all of them.'];
  const LOOKS = { steak: 4.7, pork: 4.8, zep: 4.6, hoagie: 4.4, pretzel: 4.2, ice: 4.5, pierogi: 4.6, platter: 4.6, porkroll: 4.4, dumplings: 4.7, noodles: 4.7, slice: 4.4, fries: 4.4, cone: 4.5, fruit: 4.3, coffee: 3.4, drink: 3.5, taffy: 3.8 };
  const RANK = [[0, 'Lurker'], [25, 'Regular'], [80, 'Taste tester'], [200, 'Neighborhood palate'], [400, 'Ear of the city']];

  /* ---------------- the save ---------------- */
  const has = Object.hasOwn;
  const fresh = () => ({ follow: {}, like: {}, ate: {}, met: {}, fans: 0 });
  SAVE0_EXTRA.corn = fresh();
  let known = null;
  function corn() {
    let c = Game.save.corn;
    if (c && c === known) return c;
    if (!c || typeof c !== 'object' || Array.isArray(c)) c = Game.save.corn = {};
    for (const k of ['follow', 'like', 'ate', 'met']) if (!c[k] || typeof c[k] !== 'object' || Array.isArray(c[k])) c[k] = {};
    for (const k in c.ate) c.ate[k] = clamp(Math.round(+c.ate[k]) || 0, 0, 5);
    c.fans = Number.isFinite(c.fans) ? Math.max(0, Math.round(c.fans)) : 0;
    return known = c;
  }

  /* ---------------- dishes and places ---------------- */
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return (h ^ h >>> 13) >>> 0; };
  /* read from the menus each time the app opens, because later files add dishes */
  function spots() {
    const out = [], add = (id, n, area, P, food) => {
      const at = P && L2W(P, P.B?.door ? P.B.door[0] : 0, P.B?.door ? P.B.door[1] : 1);
      const S = { id, n, area, x: at?.x, z: at?.z, d: Infinity };
      S.food = food.filter(f => !/mustard|^water\b/i.test(f[0])).map(f => {
        const key = foodKey(f[0]), h = hash(id + f[0]);
        return { id: id + '/' + f[0], n: f[0], p: f[1], key, S, h, looks: Math.min(5, (LOOKS[key] || 4.1) + h % 4 / 10), likes: 40 + h % 2900 };
      });
      if (S.food.length) out.push(S);
    };
    for (const h of HUBS) add(h.id, h.name, h.area, PLACES.find(P => P.h === h), h.food);
    for (const s of STORES) if (s.menu) add(s.id, s.name, hoodAt(s.P?.x || 0, s.P?.z || 0).n || 'Philadelphia', s.P, s.menu);
    const me = Game.mapPos();
    for (const S of out) if (S.x !== undefined) S.d = Math.hypot(S.x - me.x, S.z - me.z);
    return out.sort((a, b) => a.d - b.d);
  }
  /* the best-looking food in the area: everything within reach, or the nearest few places where little is */
  function hot(all = spots()) {
    const near = [];
    for (const S of all) if (S.d < Infinity && (S.d < AREA || near.length < ENOUGH)) near.push(...S.food);
    return near.sort((a, b) => b.looks - a.looks || a.S.d - b.S.d);
  }
  const fits = (id, D) => CREATORS[id].like.test(D.n);
  /* who posted a dish: a creator who likes that kind of thing for about half of them, otherwise the place itself */
  function author(D) {
    const who = Object.keys(CREATORS).filter(id => fits(id, D));
    return who.length && D.h % 2 ? who[(D.h >>> 3) % who.length] : null;
  }
  const fill = (t, D) => t.replace(/\{d\}/g, D.n).replace(/\{s\}/g, D.S.n);
  const caption = (D, who) => who ? fill(CREATORS[who].say[(D.h >>> 5) % CREATORS[who].say.length], D) : D === D.S.food[0] && BOAST[D.S.id] || fill(PLAIN[(D.h >>> 5) % PLAIN.length], D);
  function following(all = spots()) {
    const f = corn().follow, out = [];
    for (const S of all) for (const D of S.food) {
      for (const id in CREATORS) if (f[id] && fits(id, D)) out.push([D, id]);
      if (f['at-' + S.id]) out.push([D, null]);
    }
    return out;
  }

  /* ---------------- pictures ---------------- */
  /* The dish model on a colored table. More than one frame gives a strip of it turning round, which the page plays like a film. */
  const pics = {}, TABLE = ['#f2c14e', '#e8795a', '#5fae8b', '#e9dcc0'];
  function picture(key, look, frames = 1) {
    const id = key + look + '/' + frames;
    if (pics[id]) return pics[id];
    const w = frames > 1 ? 240 : 480, h = w / 3 * 2, all = w * frames, R = W.r;
    const rt = new T3.WebGLRenderTarget(all, h, { samples: 4 }), S = new T3.Scene(), cam = new T3.PerspectiveCamera(26, w / h, .1, 10);
    S.background = new T3.Color(TABLE[look]);
    const m = foodMesh(key), bb = new T3.Box3().setFromObject(m), c = bb.getCenter(V3()), r = bb.getSize(V3()).length(), pivot = new T3.Group();
    m.position.set(-c.x, 0, -c.z); pivot.add(m);
    const plate = new GB(); plate.cyl(0, bb.min.y - .03, 0, r * .5, .025, '#fbf8ef', { hi: 1 });
    const dish = plate.mesh(); S.add(pivot, dish);
    const sun = new T3.DirectionalLight('#fff1d6', 3.1); sun.position.set(-2, 4, 3); S.add(sun, new T3.HemisphereLight('#fff', '#b08a5a', 1.6));
    cam.position.set(0, c.y + r * .95, r * 1.95); cam.lookAt(0, c.y - r * .03, 0);
    const was = R.getRenderTarget(), au = R.shadowMap.autoUpdate, px = new Uint8Array(all * h * 4);
    R.shadowMap.autoUpdate = false; rt.scissorTest = true;
    for (let i = 0; i < frames; i++) {
      pivot.rotation.y = look * .5 - .7 + i / frames * TAU;
      rt.viewport.set(i * w, 0, w, h); rt.scissor.set(i * w, 0, w, h);
      R.setRenderTarget(rt); R.render(S, cam);
    }
    R.readRenderTargetPixels(rt, 0, 0, all, h, px);
    R.setRenderTarget(was); R.shadowMap.autoUpdate = au; rt.dispose(); dish.geometry.dispose();
    const cv = document.createElement('canvas'); cv.width = all; cv.height = h;
    const g = cv.getContext('2d'), im = g.createImageData(all, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < all; x++) {
      const a = (y * all + x) * 4, b = ((h - 1 - y) * all + x) * 4;
      for (let k = 0; k < 3; k++) im.data[a + k] = 255 * Math.pow(px[b + k] / 255, 1 / 2.2);
      im.data[a + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return pics[id] = cv.toDataURL('image/jpeg', .88);
  }

  /* ---------------- the pages ---------------- */
  const TABS = [['hot', 'Hot'], ['following', 'Following'], ['creators', 'Creators'], ['spots', 'Places'], ['you', 'You']];
  const count = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : String(n);
  const far = d => { const m = d / .3; return m === Infinity ? '' : m > 950 ? (m / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m'; };
  const face = (n, c) => `<i class="face" style="--c:${c}" aria-hidden="true">${esc(n.replace(/^The /, '')[0])}</i>`;
  const tint = S => TABLE[hash(S.id) % 3];
  const followed = k => !!corn().follow[k];
  const followBtn = (k, n) => `<button class="follow" data-follow="${k}" data-n="${esc(n)}" aria-pressed="${followed(k)}">${followed(k) ? 'Following' : 'Follow'}</button>`;
  const likeText = D => `${corn().like[D.id] ? '♥' : '♡'} ${count(D.likes + (corn().like[D.id] ? 1 : 0))}`;
  let list = [], places = []; // what the page on screen shows
  function post(D, who) {
    const C = who && CREATORS[who], i = list.push(D) - 1;
    return `<article class="post">
      <button class="by" ${who ? `data-who="${who}"` : `data-spot="${D.S.id}"`}>${face(C ? C.n : D.S.n, C ? C.c : tint(D.S))}<span><b>${esc(C ? C.n : D.S.n)}</b><small>${C ? `at ${esc(D.S.n)}` : 'Their own kitchen'}</small></span></button>
      <img src="${picture(D.key, D.h % 4)}" alt="${esc(D.n)}">
      <div class="dish"><b>${esc(D.n)}</b><em>$${D.p}</em></div>
      <p>${esc(caption(D, who))}</p>
      <div class="act"><button data-like="${i}" aria-pressed="${!!corn().like[D.id]}" aria-label="Like ${esc(D.n)}">${likeText(D)}</button><span class="looks">Looks ${D.looks.toFixed(1)}</span>${go(D.S)}</div>
    </article>`;
  }
  const go = S => S.x === undefined ? '<small>Take NJ Transit</small>' : `<button class="go" data-go="${S.id}">Take me there · ${far(S.d)}</button>`;
  const PAGE = {
    hot() { const L = hot(places); return `<h3>Best looking near you</h3>${L.slice(0, SHOW).map(D => post(D, author(D))).join('')}`; },
    following() {
      const L = following(places).slice(0, SHOW);
      return L.length ? L.map(q => post(...q)).join('') : '<h3>Nothing here yet</h3><p>Follow a creator or a place and their food shows up here.</p>';
    },
    creators: () => `<h3>Food creators</h3>${Object.entries(CREATORS).map(([id, C]) => `<div class="row1"><button class="by" data-who="${id}">${face(C.n, C.c)}<span><b>${esc(C.n)}</b><small>${C.h} · ${count(C.fans)} followers</small></span></button>${followBtn(id, C.n)}</div>`).join('')}
      <p class="dim">They film outside their favorite counters. Go say hi.</p>`,
    spots: () => `<h3>Places, nearest first</h3>${places.map(S => `<div class="row1"><button class="by" data-spot="${S.id}">${face(S.n, tint(S))}<span><b>${esc(S.n)}</b><small>${esc(S.area)}${S.d < Infinity ? ' · ' + far(S.d) : ''}</small></span></button>${followBtn('at-' + S.id, S.n)}</div>`).join('')}`,
    you() {
      const c = corn(), names = Object.keys(c.ate), rank = RANK.filter(r => c.fans >= r[0]).pop()[1];
      return `<h3>${esc(StreetApps.rider())}</h3><p><b>${rank}</b> · ${count(c.fans)} followers · ${names.length} ${names.length === 1 ? 'dish' : 'dishes'} eaten</p>
        ${names.length ? names.slice().reverse().map(n => `<div class="plate"><img src="${picture(foodKey(n), hash(n) % 4)}" alt=""><span><b>${esc(n)}</b><span class="stars" data-rate="${esc(n)}">${stars(c.ate[n])}</span></span></div>`).join('') : '<p>Eat something first. Then rate it here, and people start to follow you.</p>'}`;
    },
    who(id) {
      const C = CREATORS[id], H = places.find(S => S.id === C.at), L = places.flatMap(S => S.food).filter(D => fits(id, D)).slice(0, 6);
      return `<div class="top">${face(C.n, C.c)}<h3>${esc(C.n)}</h3><small>${C.h} · ${count(C.fans)} followers${corn().met[id] ? ' · you met' : ''}</small><p>${esc(C.bio)}</p>${followBtn(id, C.n)}</div>
        ${H ? `<p>Usually filming outside <b>${esc(H.n)}</b>.</p>${go(H)}` : ''}${L.map(D => post(D, id)).join('')}`;
    },
    spot(id) {
      const S = places.find(q => q.id === id), D = S.food[0];
      return `<div class="top"><div class="spin" role="img" aria-label="${esc(D.n)}, turning" style="background-image:url(${picture(D.key, D.h % 4, 12)})"></div><h3>${esc(S.n)}</h3><small>${esc(S.area)}</small><p>“${esc(BOAST[id] || caption(D))}”</p>${followBtn('at-' + id, S.n)} ${go(S)}</div>
        <h3>On the menu</h3>${S.food.map(q => `<div class="plate"><img src="${picture(q.key, q.h % 4)}" alt=""><span><b>${esc(q.n)}</b><small>Looks ${q.looks.toFixed(1)}</small></span><em>$${q.p}</em></div>`).join('')}`;
    }
  };
  const stars = n => [1, 2, 3, 4, 5].map(i => `<button data-star="${i}" aria-label="${i} of 5" aria-pressed="${i <= n}">${i <= n ? '★' : '☆'}</button>`).join('');

  /* tab is a page name; id is the creator or place on a profile page; from is the tab it was opened from */
  function open(back, tab = 'hot', id, from) {
    list = []; places = spots();
    UI.card(`<article id="handset" class="corn">
      <header><button id="apps-back">${id ? 'Back' : 'Apps'}</button><b class="logo">Corn<span>hub</span></b><button id="apps-close">Close</button></header>
      <div class="tabs" role="group" aria-label="Pages">${TABS.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === (from || tab)}">${n}</button>`).join('')}</div>
      <section>${PAGE[tab](id)}</section><small class="foot">Food only. What did you think this was?</small></article>`);
    const card = $('card'), each = (k, f) => card.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b, b.dataset[k]));
    $('apps-back').onclick = () => id ? open(back, from) : back ? back() : UI.card(null);
    $('apps-close').onclick = () => UI.card(null);
    each('tab', (b, k) => open(back, k));
    each('who', (b, k) => { if (k !== id) open(back, 'who', k, from || tab); });
    each('spot', (b, k) => { if (k !== id) open(back, 'spot', k, from || tab); });
    each('go', (b, k) => guide(places.find(S => S.id === k)));
    each('follow', (b, k) => {
      const f = corn().follow; if (f[k]) delete f[k]; else f[k] = 1;
      b.textContent = f[k] ? 'Following' : 'Follow'; b.setAttribute('aria-pressed', String(!!f[k])); Snd.play('ui'); Game.store();
    });
    each('like', (b, i) => {
      const D = list[+i], l = corn().like; if (l[D.id]) delete l[D.id]; else l[D.id] = 1;
      card.querySelectorAll('[data-like]').forEach(q => { const E = list[+q.dataset.like]; if (E.id === D.id) { q.textContent = likeText(E); q.setAttribute('aria-pressed', String(!!l[E.id])); } });
      Snd.play('ui'); Game.store();
    });
    card.querySelectorAll('[data-star]').forEach(b => b.onclick = () => { rate(b.parentNode.dataset.rate, +b.dataset.star); open(back, 'you'); });
  }
  function guide(S) {
    if (!S || S.x === undefined) return;
    if (Miss.on) { UI.toast('Finish what you’re doing first', Miss.on.n, 2.4); return; }
    Game.save.wp = { x: S.x, z: S.z, n: S.n }; Game.save.track = null;
    UI.card(null); Game.reguide(); Snd.play('sel'); UI.toast(S.n, 'It’s on your map.', 2.6);
  }

  /* ---------------- your own plates ---------------- */
  function ate(name) {
    const c = corn();
    if (has(c.ate, name) || !spots().some(S => S.food.some(D => D.n === name))) return;
    c.ate[name] = 0; Game.store();
  }
  /* the first rating of a dish brings followers; changing your mind doesn't */
  function rate(name, n) {
    const c = corn();
    if (!has(c.ate, name) || !(n >= 1 && n <= 5)) return 0;
    const more = c.ate[name] ? 0 : 5 + hash(name) % 16;
    c.ate[name] = n; c.fans += more; Snd.play(more ? 'good' : 'ui'); Game.store();
    if (more) UI.toast(`+${more} followers`, `Your ${name} review is up.`, 2.6);
    return more;
  }
  const start = Eat.start;
  Eat.start = function (name, then) { return start.call(this, name, () => { if (then) then(); ate(name); }); };

  /* ---------------- the creators on the street ---------------- */
  const people = new Map(); // their figure, and who it is
  function stand(id) {
    const C = CREATORS[id], P = PLACES.find(q => q.h && q.h.id === C.at);
    if (!P) return;
    const m = person({ ...C.who, hatc: C.c, pose: 'wave' }), x = -.9, z = 1.3, g = new GB();
    m.position.set(x, .05, z); m.rotation.y = -.5; P.G.add(m);
    P.npcs.push({ m, line: C.meet, base: m.rotation.y }); people.set(m, id);
    // a phone in a ring light, on a stand beside them
    const u = x - .95, v = z + .1;
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.rod(V3(u, .55, v), V3(u + Math.cos(a) * .24, .05, v + Math.sin(a) * .24), .014, '#22262c'); }
    g.rod(V3(u, .5, v), V3(u, 1.3, v), .016, '#22262c');
    g.add('torus', u, 1.5, v, .2, .2, .16, '#fff3d8', { glow: 1.5, ry: Math.PI / 2 }); g.box(u, 1.5, v, .02, .2, .1, '#14171c');
    P.G.add(g.mesh());
  }
  PLACEHOOK.push(() => Object.keys(CREATORS).forEach(stand));
  function meet(id) {
    const C = CREATORS[id], c = corn();
    Snd.play('ui'); UI.say(C.n, C.meet);
    if (c.met[id]) return;
    c.met[id] = 1; c.follow[id] = 1; c.fans += 10; Game.store();
    UI.toast(`You met ${C.n}`, 'You follow each other on Cornhub now. +10 followers.', 4);
  }
  const talk = Game.talk;
  Game.talk = function (m, line) { return people.has(m) ? meet(people.get(m)) : talk.call(this, m, line); };

  return { open, spots, hot, following, author, caption, ate, rate, meet, corn, picture, people, CREATORS, BOAST };
})();
