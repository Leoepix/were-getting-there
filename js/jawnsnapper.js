/* jawnsnapper.js: Jawn Snapper, the photo app on the in-game phone. Ten made-up influencers post staged snaps, half of them
   ridiculous, and stand around the city. You post what you take with the camera (C) and people start to follow you.
   Progress is in save.snap; read it through Snapper.data(), which fills in what an older save lacks. */
'use strict';
const Snapper = (() => {
  const SHOW = 12, ROLL = 8, KEEP = 6, ROUND = 600; // snaps on a page, unposted pictures kept, own pictures kept in the save, seconds until the feed changes
  /* at: the hub they stand at, xy: where, if something is put on the spot found for them later. say: one caption per picture in SET. re: what they write under your snaps once you've met */
  const STARS = {
    pothole: { n: 'Preston Pothole', h: '@fivestarpotholes', odd: 1, at: 'temple', fans: 61300, c: '#d9641e', who: { body: 'm', shirt: '#d9641e', hat: 'cap', seed: 703 }, bio: 'Pothole critic. I have lost four hubcaps for this job.',
      say: ['Bold. Confident. Swallowed a scooter. Five stars.', 'Notes of gravel, with a long wet finish. Four stars.', 'They filled it. I need a minute.'], re: ['Lovely, but is the road damaged at all?', 'Three stars. Pavement too smooth.'],
      meet: 'Careful! You nearly stepped in my nine o’clock. It’s fully booked till Thursday.' },
    coo: { n: 'Madame Coo', h: '@pigeonspeaks', odd: 1, at: 'dilworth', fans: 88800, c: '#7a6aa8', who: { body: 'f', shirt: '#7a6aa8', seed: 716 }, bio: 'I say what the pigeons are thinking. It’s mostly pretzels.',
      say: ['Gerald says your energy is off. Gerald also wants your pretzel.', 'We held a meeting. The pigeons voted. You lost.', 'He isn’t lost. He takes the El. He has a card.'], re: ['Gerald has seen this. Gerald approves.', 'The one on the left owes me money.'],
      meet: 'Shh. Gerald is speaking. He says… “bread.” He’s very deep today.' },
    savesies: { n: 'Savesies Sal', h: '@thatsmyspot', odd: 1, at: 'passyunk', xy: [-5.25, 1.6], fans: 40100, c: '#c23b3b', who: { body: 'h', shirt: '#c23b3b', hat: 'beanie', seed: 729 }, bio: 'Same parking spot since the big snow. I don’t own a car.',
      say: ['Day 1,204. The cone is holding.', 'Somebody LOOKED at the spot today. We had words.', 'New chair. Same spot. Dynasty.'], re: ['Nice picture. Don’t park there.', 'Who’s watching your spot while you do this?'],
      meet: 'You’re not parking, right? Good. Stand there. If a hatchback comes, look angry.' },
    baron: { n: 'Baron von Jawn', h: '@everythingisajawn', odd: 1, at: 'liberty', fans: 120400, c: '#2f7f6a', who: { body: 'm', shirt: '#2f7f6a', seed: 742 }, bio: 'A jawn about jawns, by a jawn, for jawns.',
      say: ['Look at this jawn next to that jawn. Some jawn, right?', 'I put the jawn on the jawn and now the whole jawn’s crooked.', 'No jawn today. Just a jawn.'], re: ['That jawn? In front of THAT jawn? Jawn.', 'Best jawn I’ve seen since the last jawn.'],
      meet: 'Hand me that jawn. No, the other jawn. The jawn BY the jawn. Never mind, I’m holding it.' },
    marv: { n: 'Motivation Marv', h: '@riseandmarv', odd: 1, at: 'rocky', fans: 73500, c: '#c9a21a', who: { body: 'm', shirt: '#c9a21a', hat: 'beanie', seed: 755 }, bio: 'UP AT 3 A.M. NOBODY ASKED ME TO.',
      say: ['THE STEPS DON’T CARE HOW YOU FEEL! NEITHER DO MY NEIGHBORS! THEY’RE ASLEEP!', 'I DON’T HAVE A WARM-UP! I HAVE A WARNING!', 'PAIN IS JUST STAIRS LEAVING THE BODY!'], re: ['NOW DO IT AGAIN! UPHILL!', 'THIS PICTURE HAS A STRONG CORE!'],
      meet: 'YOU! ONE MORE LAP! WHAT DO YOU MEAN YOU JUST GOT HERE? THAT’S LAP ONE!' },
    nia: { n: 'Nia Nightline', h: '@nianightline', at: 'harbor', fans: 54200, c: '#3558b8', who: { body: 'f', shirt: '#4a63b8', seed: 768 }, bio: 'Last trains, wet streets, long exposures.',
      say: ['Twenty seconds of shutter, one empty street, no filter.', 'Waited an hour for this light. Worth the cold hands.', 'The city’s quieter than people think. You just have to stay up.'], re: ['Good eye. Now try it after dark.', 'You waited for the light. It shows.'],
      meet: 'Lean on something, breathe out, then press the shutter. That’s the whole secret.' },
    mo: { n: 'Mosaic Mo', h: '@mosaicmo', at: 'magic', fans: 38700, c: '#1f9a9a', who: { body: 'h', shirt: '#1f9a9a', seed: 781 }, bio: 'If it’s broken, it’s material.',
      say: ['Every tile on this wall was headed for the trash.', 'Dropped a plate this morning. Best thing that happened all week.', 'Forty more square feet. My knees have filed a complaint.'], re: ['Great color. I’d break it up and glue it to a wall.', 'Love the texture back there.'],
      meet: 'Got any chipped plates at home? Don’t throw them out. Bring them to me.' },
    reece: { n: 'Roller Reece', h: '@reecerolls', at: 'fishtown', fans: 67900, c: '#c2408f', who: { body: 'f', shirt: '#c2408f', seed: 794 }, bio: 'Eight wheels. Every neighborhood.',
      say: ['Fell eleven times. Posted the twelfth.', 'Smoothest block in the city and I’m not telling you where.', 'Skate class is free, on Sundays. Bring a helmet and a friend.'], re: ['That spot looks skateable. Just saying.', 'Yes! Post more of these.'],
      meet: 'Bend your knees and look where you want to go. Works on skates. Works on most things.' },
    ruth: { n: 'Rowhouse Ruth', h: '@rowhouseruth', at: 'chinatown', fans: 29400, c: '#9a4b33', who: { body: 'f', shirt: '#9a4b33', hair: '#d8d3c8', seed: 807 }, bio: 'Seventy-one years old. I read houses.',
      say: ['Look above the door on old houses. A metal plaque there is often a fire insurance mark.', 'A marble stoop, scrubbed on Saturday. My mother could tell who skipped a week.', 'Count the chimneys on a block and you can guess where one house stops and the next begins.'], re: ['Lovely. What year is that building, dear?', 'My sister lived near there. Good block.'],
      meet: 'Everybody looks at their phone. Look UP, dear. The good part of the house is over the second floor.' },
    bea: { n: 'Block Captain Bea', h: '@beaontheblock', at: 'franklin', fans: 25600, c: '#4c8a3a', who: { body: 'h', shirt: '#4c8a3a', seed: 820 }, bio: 'We turned the empty lot into tomatoes. Your turn.',
      say: ['Two years ago this was tires and a sofa. Now it’s collards.', 'Eleven neighbors, forty bags, one very clean block.', 'Free tomatoes on the stoop. Take some. TAKE SOME.'], re: ['Beautiful. Is anybody sweeping there?', 'This makes me proud of the whole block.'],
      meet: 'You’ve got two hands and I’ve got a spare broom. Think about it, sweetheart.' }
  };
  const RANK = [[0, 'New here'], [100, 'Known on the block', 25], [300, 'Neighborhood name', 50], [700, 'Jawn of the month', 100], [1500, 'Philly famous', 200]];

  /* ---------------- the save ---------------- */
  const fresh = () => ({ follow: {}, like: {}, met: {}, hood: {}, posts: [], fans: 0, paid: 0 }), obj = v => v && typeof v === 'object' && !Array.isArray(v);
  SAVE0_EXTRA.snap = fresh();
  let known = null;
  function data() {
    let d = Game.save.snap;
    if (d && d === known) return d;
    if (!obj(d)) d = Game.save.snap = {};
    for (const k of ['follow', 'like', 'met', 'hood']) if (!obj(d[k])) d[k] = {};
    for (const k of ['fans', 'paid']) d[k] = Number.isFinite(d[k]) ? Math.max(0, Math.round(d[k])) : 0;
    d.posts = Array.isArray(d.posts) ? d.posts.filter(p => obj(p) && typeof p.t === 'string' && typeof p.w === 'string' && (p.s || /^data:image\/jpeg;base64,[\w+/=]+$/.test(p.c))) : [];
    return known = d;
  }

  /* ---------------- staged pictures ---------------- */
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return (h ^ h >>> 13) >>> 0; };
  /* a block of brick rowhouses with stoops, its fronts at z */
  const row = (g, z = -4) => { for (let i = 0; i < 7; i++) { const x = i * 3 - 9.4, h = 5.6 + i % 3 * .35, b = ['#a5533f', '#8f4a3c', '#b0705a', '#7d4438'][(i * 3 + 1) % 4], w = (u, y) => { g.box(x + u, y, z + .02, .8, 1.3, .06, '#f1ece0'); g.box(x + u, y, z + .05, .64, 1.14, .06, '#54697a'); }; g.bx(x, 0, z - 1, 2.98, h, 2, b); g.box(x, h, z + .05, 3, .28, .35, '#f1ece0'); w(.6, 1.9); w(.6, 4.2); w(-.75, 4.2); g.box(-.75 + x, 1.55, z + .03, .95, 2.2, .06, '#f1ece0'); g.box(-.75 + x, 1.5, z + .06, .75, 2, .06, ['#24406a', '#7a2a24', '#2f4a3a'][i % 3]); for (let k = 0; k < 2; k++) g.bx(-.75 + x, 0, z + .25 + k * .25, 1.1, .4 - k * .2, .3, '#e9e6de'); } g.bx(0, 0, z + 1, 24, .06, 2, '#a9a69d'); };
  const bird = (g, x, y, z, c = '#7c8794') => { g.sph(x, y + .13, z, .11, c); g.sph(x, y + .27, z + .08, .06, '#55606e'); g.cone(x, y + .25, z + .13, .02, .06, '#e8a33a'); };
  /* what stands round each of them. i is the picture, 0 to 2; returns kit models as [name, x, y, z, scale, turn] */
  const SET = {
    pothole(g, i) { row(g); if (i < 2) { g.cyl(.95, .004, .5, .62, .012, '#23211f', { hi: 1 }); g.cyl(.95, .012, .5, .46, .01, i ? '#5b7f94' : '#0d0c0c', { hi: 1 }); } else g.cyl(.95, .004, .5, .6, .012, '#17181b', { hi: 1 }); return [['prop_cone', 1.7, 0, .1], ['prop_cone', .3, 0, -.5]]; },
    coo(g, i) { const spots = [[-.7, 0, .7], [.7, 0, .9], [1, 0, .2], [-1.1, 0, .1], [.35, 0, 1.2], [-1.5, 0, .8]]; spots.slice(0, 2 + i * 2).forEach((p, k) => bird(g, ...p, k % 2 ? '#8d95a0' : '#6b7480')); bird(g, 0, 1.76, 0); return [['q_bench', -1.6, 0, -1], ['tree_maple0', 3, 0, -5], ['tree_plane0', -4, 0, -7], ['tree_oak0', .5, 0, -10]]; },
    savesies(g, i) { row(g); for (const x of [-1.5, 1.9]) g.box(x, .006, .2, .09, .012, 3, '#f2f0e6'); g.box(1, .42, .2, .5, .05, .5, '#3b7fc4'); g.box(1, .72, -.04, .5, .55, .04, '#3b7fc4'); for (const x of [.78, 1.22]) for (const z of [-.02, .42]) g.bx(x, 0, z, .04, .42, .04, '#cfd3d8'); return [['prop_cone', -.8, 0, .7], ['prop_cone', 1.5, 0, .9], ...(i === 1 ? [['car_hatch', -3.2, 0, -1.6, 1, 1.4]] : i ? [['prop_cone', .4, 0, .9], ['y_gnome', -1.2, 0, .3, 1.4]] : [])]; },
    baron: (g, i) => [['i_frame', 0, 1.1, -3], ['i_column', -1.6, 0, -2], ['i_column', 1.6, 0, -2], ...(i ? [['q_hydrant', .9, 0, .2], ['y_gnome', -.9, 0, .3, 1.5], ...(i > 1 ? [['f_juke', 1.7, 0, -.9]] : [['q_news', -1.7, 0, -.6]])] : [['prop_bin', .9, 0, .2], ['prop_mailbox', -1, 0, -.1]])],
    marv(g, i) { for (let k = 0; k < 9; k++) g.box(0, .11 + k * .22, -1.4 - k * .55, 9, .22 + k * .44, .55, k % 2 ? '#d5c9ae' : '#c8bb9d'); return i === 1 ? [['f_weights', 1.2, 0, 0]] : []; },
    nia(g, i) { for (let k = 0; k < 26; k++) { const r = new RNG(k + 9 + i * 40), h = r.r(2, 7); g.bx(r.r(-9, 9), 0, -9 - r.r(0, 3), 1.3, h, 1, '#1b2136'); for (let q = 0; q < 5; q++) g.box(r.r(-9, 9), r.r(.6, 5), -7.9, .16, .22, .02, r.pick(['#ffd98a', '#ffc46b', '#bcd8ff']), { glow: 1.6 }); } for (const y of [.05, .12, .2]) g.box(0, y, -3, 14, .03, .03, i % 2 ? '#ff4b3a' : '#ffe2a0', { glow: 2 }); for (const a of [0, 2.1, 4.2]) g.rod(V3(.9, 1.1, .2), V3(.9 + Math.cos(a) * .35, 0, .2 + Math.sin(a) * .35), .016, '#8a919c'); g.box(.9, 1.18, .2, .2, .15, .13, '#343a46'); return []; },
    mo(g, i) { const c = ['#1f9a9a', '#f2c14e', '#c8402a', '#3558b8', '#f4efe4', '#c2408f', '#4c8a3a']; for (let x = 0; x < 24; x++) for (let y = 0; y < 14; y++) { const d = Math.hypot(x - 11.5, (y - 6.5) * 1.1), k = Math.floor(d + i * 2 + hash2(x, y + i) * 1.3); g.box((x - 11.5) * .3, .16 + y * .3, -1.5, .27, .27, .06, c[k % 7], { rz: (hash2(x, y) - .5) * .2 }); } g.box(0, 2.1, -1.6, 7.6, 4.4, .1, '#8d8577'); return [['q_bucket', 1, 0, 0]]; },
    reece(g, i) { for (let k = 0; k < 4; k++) { g.bx(-6 + k * 4, 0, -5, .9, 5, .9, '#9a9a96'); } g.box(0, 5.2, -5, 18, .8, 5, '#8b8b87'); for (const x of [-.13, .13]) for (const z of [-.08, .12]) g.cyl(x, 0, z, .05, .07, '#f2c14e'); return [[1.1, .3], [2, .3], [-1.2, .9]].slice(0, 1 + i).map(q => ['prop_cone', q[0], 0, q[1]]); },
    ruth(g, i) { row(g, -2.4 - i * .5); return [['prop_planter', 1.5, 0, -.5], ...(i ? [['q_bench', -1.7, 0, -.7]] : [])]; },
    bea(g, i) { for (let r = 0; r < 3; r++) { g.bx(0, 0, -1 - r * 1.2, 5, .3, .7, '#8a5f3a'); for (let k = 0; k < 12; k++) { const x = -2.3 + k * .42; g.sph(x, .5, -1 - r * 1.2, .2, k % 2 ? '#4c8a3a' : '#5fa04a'); if ((k + i) % 3 === 0) g.sph(x + .1, .56, -.82 - r * 1.2, .06, '#d8352a'); } } if (i === 1) for (let k = 0; k < 4; k++) g.sph(1 + k % 2 * .45, .2, -.4 + k * .12, .22, '#3a3f47'); row(g, -6); return []; }
  };
  const SKY = ['#a9cfe6', '#f0b48a', '#c6d3da'], pics = {};
  function picture(id, i) {
    const k = id + i; if (pics[k]) return pics[k];
    const w = 480, h = 360, R = W.r, night = id === 'nia', rt = new T3.WebGLRenderTarget(w, h, { samples: 4 }), S = new T3.Scene(), cam = new T3.PerspectiveCamera(34, w / h, .1, 60), C = STARS[id];
    S.background = new T3.Color(night ? '#0b1026' : SKY[(i + hash(id)) % 3]);
    const g = new GB(); g.box(0, -.05, -4, 40, .1, 26, night ? '#20253a' : id === 'bea' || id === 'coo' ? '#7d9a5c' : '#6d6f73');
    const kit = SET[id](g, i).filter(q => KIT.m[q[0]]); const ground = g.mesh(); S.add(ground);
    if (kit.length) kitSet({ g: S }, kit.map(q => /^tree/.test(q[0]) ? [...q, 1, 0].slice(0, 6).concat(k => [['#5a4636', '#557f3c', '#6b9548'][k] || '#557f3c']) : q));
    const m = person({ ...C.who, hatc: C.c, plain: 1, pose: C.who.body === 'f' ? 'stand' : ['wave', 'stand', 'cheer'][i] }); // raised sleeves tear on the f body
    m.position.y = id === 'reece' ? .1 : 0; m.rotation.y = [-.25, .4, 0][i]; S.add(m);
    const sun = new T3.DirectionalLight(night ? '#a9c0ff' : '#fff1d6', night ? 3.4 : 2.8); sun.position.set(-3, 5, 6); S.add(sun, new T3.HemisphereLight(night ? '#5a6cae' : '#fff', '#8a7a66', night ? 2.2 : 1.5));
    cam.position.set([.5, -.7, .3][i], [1.5, 1.35, 1.1][i], [3.9, 3.3, 4.3][i]); cam.lookAt(.3, 1.05, 0);
    const was = R.getRenderTarget(), au = R.shadowMap.autoUpdate, px = new Uint8Array(w * h * 4);
    R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.render(S, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, px);
    R.setRenderTarget(was); R.shadowMap.autoUpdate = au; rt.dispose(); S.traverse(o => o.geometry && o.geometry.dispose());
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'), im = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, b = ((h - 1 - y) * w + x) * 4; for (let q = 0; q < 3; q++) im.data[a + q] = 255 * Math.pow(px[b + q] / 255, 1 / 2.2); im.data[a + 3] = 255; }
    c.putImageData(im, 0, 0); return pics[k] = cv.toDataURL('image/jpeg', .86);
  }

  /* ---------------- the feed and your own snaps ---------------- */
  const round = () => Math.floor((Game.save.stats.time || 0) / ROUND);
  const snaps = id => STARS[id].say.map((t, i) => ({ id: `${id}/${i}`, who: id, i, t, likes: Math.round(STARS[id].fans * (.04 + hash(id + i) % 60 / 1000)) }));
  /* never two in a row by the same person: one snap of everybody, then the next one of everybody */
  function feed(only) {
    const ids = Object.keys(STARS).filter(id => !only || data().follow[id]), r = round(), out = [];
    for (let k = 0; k < 3; k++) for (const id of ids.slice().sort((a, b) => hash(a + r + k) - hash(b + r + k))) out.push(snaps(id)[(r + k + hash(id)) % 3]);
    for (let k = 1; k < out.length - 1; k++) if (out[k].who === out[k - 1].who) [out[k], out[k + 1]] = [out[k + 1], out[k]];
    return out.slice(0, SHOW);
  }
  let roll = []; // pictures taken since the game was loaded and not posted yet, newest first
  const shot = (c, t, w, s) => { if (s && data().posts.some(p => p.s === s)) return; roll.unshift({ c, t, w, s }); roll.length = Math.min(roll.length, ROLL); };
  const snapPic = Game.snap;
  Game.snap = function () {
    snapPic.call(this); const grab = this.grab; if (!grab) return;
    this.grab = c => {
      grab.call(this, c); const t = $('pola').querySelector('b')?.textContent || 'Philly', s = SIGHTS.find(q => q.name === t), m = this.mapPos();
      shot(c, t, m ? hoodAt(m.x, m.z).n : 'Philadelphia', s && s.id);
    };
  };
  /* sights and the first snap of each neighborhood bring followers; the same block again doesn't */
  function publish(P) {
    const d = data(); if (!roll.includes(P)) return 0;
    let more = 0;
    if (P.s && !d.posts.some(p => p.s === P.s) && !d.hood['*' + P.s]) { more += 30 + hash(P.s) % 25; d.hood['*' + P.s] = 1; }
    if (!d.hood[P.w]) { more += 12 + hash(P.w) % 12; d.hood[P.w] = 1; }
    d.fans += more; roll = roll.filter(q => q !== P);
    d.posts.unshift({ c: P.c, t: P.t, w: P.w, ...(P.s ? { s: P.s } : {}), l: 3 + Math.round(d.fans * (.2 + hash(P.t + P.w + d.posts.length) % 30 / 100)) });
    // sights are in the photo album already, so only other pictures take room in the save
    let own = 0; d.posts = d.posts.filter(p => { if (p.s && Game.save.photos[p.s]) { delete p.c; return true; } return ++own <= KEEP; });
    Snd.play('good'); UI.toast(more ? `+${more} followers` : 'Posted', more ? `${P.w} is looking at your snap.` : 'Same spot as before. Try a new neighborhood.', 3);
    while (d.paid < RANK.length - 1 && d.fans >= RANK[d.paid + 1][0]) { const [, n, pay] = RANK[++d.paid]; Game.earn(pay, `${n}: a shop paid for a shout-out`); }
    Game.store(); return more;
  }

  /* ---------------- the pages ---------------- */
  const TABS = [['feed', 'Snaps'], ['following', 'Following'], ['people', 'People'], ['post', 'Post'], ['you', 'You']];
  const count = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : String(n);
  const face = C => `<i class="face" style="--c:${C.c}" aria-hidden="true">${esc(C.n[0])}</i>`;
  const followBtn = id => { const on = !!data().follow[id]; return `<button class="follow" data-follow="${id}" aria-pressed="${on}" aria-label="Follow ${esc(STARS[id].n)}">${on ? 'Following' : 'Follow'}</button>`; };
  const likes = p => { const on = !!data().like[p.id]; return `${on ? '♥' : '♡'} ${count(p.likes + (on ? 1 : 0))}`; };
  const seen = new Set(); let list = {};
  const post = p => { const C = STARS[p.who]; list[p.id] = p; return `<article class="post"><button class="by" data-who="${p.who}">${face(C)}<span><b>${esc(C.n)}</b><small>${C.h}</small></span></button><img src="${picture(p.who, p.i)}" alt="A snap by ${esc(C.n)}"><p>${esc(p.t)}</p><button data-like="${p.id}" aria-pressed="${!!data().like[p.id]}" aria-label="Like">${likes(p)}</button></article>`; };
  function mine(p, k) {
    const src = p.c || Game.save.photos[p.s], met = Object.keys(data().met).filter(id => STARS[id]), h = hash(p.t + p.w), id = met[h % met.length];
    return src ? `<article class="post"><img src="${src}" alt="${esc(p.t)}"><p><b>${esc(p.t)}</b><br><small>${esc(p.w)}</small></p><span class="hearts">♥ ${count(p.l || 0)}</span>${id ? `<p class="re"><b>${esc(STARS[id].n)}</b> ${esc(STARS[id].re[h % 2])}</p>` : ''}</article>` : '';
  }
  const PAGE = {
    feed: () => `<div class="stories">${Object.entries(STARS).map(([id, C]) => `<button data-story="${id}" class="${seen.has(id + round()) ? 'old' : ''}" aria-label="Story by ${esc(C.n)}">${face(C)}<small>${esc(C.n.split(' ')[C.n.startsWith('Block') ? 2 : 0])}</small></button>`).join('')}</div>${feed().map(post).join('')}`,
    following() { const L = feed(1); return L.length ? L.map(post).join('') : '<h3>Nobody yet</h3><p>Follow somebody and their snaps show up here.</p>'; },
    people: () => ['Cool', 'Ridiculous'].map((t, odd) => `<h3>${t}</h3>${Object.entries(STARS).filter(q => !!q[1].odd === !!odd).map(([id, C]) => `<div class="row1"><button class="by" data-who="${id}">${face(C)}<span><b>${esc(C.n)}</b><small>${C.h} · ${count(C.fans)}</small></span></button>${followBtn(id)}</div>`).join('')}`).join(''),
    post: () => `<h3>Your camera roll</h3><p>${roll.length ? 'Sights and new neighborhoods bring the most followers.' : 'Nothing here yet. Press <b>C</b> outside, take a picture, then come back and post it.'}</p>${roll.map((p, k) => `<article class="post"><img src="${p.c}" alt="${esc(p.t)}"><p><b>${esc(p.t)}</b><br><small>${esc(p.w)}</small></p><button class="go" data-post="${k}">Post it</button></article>`).join('')}`,
    you() {
      const d = data(), k = RANK.findLastIndex(r => d.fans >= r[0]), next = RANK[k + 1];
      return `<h3>${esc(StreetApps.rider())}</h3><p><b>${RANK[k][1]}</b> · ${count(d.fans)} followers<br><small>${next ? `${next[0] - d.fans} more to ${next[1]} ($${next[2]})` : 'The whole city knows you'}</small></p>${d.posts.map(mine).join('') || '<p>You haven’t posted anything yet.</p>'}`;
    },
    who(id) {
      const C = STARS[id], P = PLACES.find(p => p.h && p.h.id === C.at);
      return `<div class="top">${face(C)}<h3>${esc(C.n)}</h3><small>${C.h} · ${count(C.fans)} followers${data().met[id] ? ' · you met' : ''}</small><p>${esc(C.bio)}</p>${followBtn(id)}${P ? ` <button class="go" data-go="${id}">Find them</button><p><small>Usually around ${esc(P.h.name)}</small></p>` : ''}</div>${snaps(id).map(post).join('')}`;
    }
  };
  /* tab is a page name; id is the influencer on a profile page; from is the tab it was opened from */
  function open(back, tab = 'feed', id, from) {
    list = {};
    UI.card(`<article id="handset" class="snap"><header><button id="apps-back">${id ? 'Back' : 'Apps'}</button><b class="logo">Jawn Snapper</b><button id="apps-close">Close</button></header>
      <div class="tabs" role="group" aria-label="Pages">${TABS.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === (from || tab)}">${n}</button>`).join('')}</div><section>${PAGE[tab](id)}</section></article>`);
    const card = $('card'), each = (k, f) => card.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b, b.dataset[k]));
    $('apps-back').onclick = () => id ? open(back, from) : back ? back() : UI.card(null);
    $('apps-close').onclick = () => UI.card(null);
    each('tab', (b, k) => open(back, k));
    each('who', (b, k) => { if (k !== id) open(back, 'who', k, from || tab); });
    each('story', (b, k) => story(back, k, 0));
    each('go', (b, k) => guide(k));
    each('post', (b, k) => { publish(roll[+k]); open(back, 'you'); });
    each('follow', (b, k) => { const f = data().follow; if (f[k]) delete f[k]; else f[k] = 1; b.textContent = f[k] ? 'Following' : 'Follow'; b.setAttribute('aria-pressed', String(!!f[k])); Snd.play('ui'); Game.store(); });
    each('like', (b, k) => { const l = data().like; if (l[k]) delete l[k]; else l[k] = 1; b.textContent = likes(list[k]); b.setAttribute('aria-pressed', String(!!l[k])); Snd.play('ui'); Game.store(); });
  }
  /* one picture at a time; a tap goes on, and after the last one to the next person */
  function story(back, id, i) {
    const C = STARS[id], ids = Object.keys(STARS); seen.add(id + round());
    UI.card(`<article id="handset" class="snap"><header><button id="apps-back">Back</button><b>${esc(C.n)}</b><button id="apps-close">Close</button></header>
      <div class="bars">${C.say.map((t, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><button class="story" id="story-next" aria-label="Next snap"><img src="${picture(id, i)}" alt="A snap by ${esc(C.n)}"><p>${esc(C.say[i])}</p></button></article>`);
    $('apps-back').onclick = () => open(back); $('apps-close').onclick = () => UI.card(null);
    $('story-next').onclick = () => { if (i < C.say.length - 1) return story(back, id, i + 1); const n = ids[ids.indexOf(id) + 1]; if (n) story(back, n, 0); else open(back); };
  }
  function guide(id) {
    const P = PLACES.find(p => p.h && p.h.id === STARS[id].at); if (!P) return;
    if (Miss.on) { UI.toast('Finish what you’re doing first', Miss.on.n, 2.4); return; }
    const m = [...people].find(q => q[1] === id)?.[0], q = m ? L2W(P, m.position.x, m.position.z) : P;
    Game.save.wp = { x: q.x, z: q.z, n: STARS[id].n }; Game.save.track = null; UI.card(null); Game.reguide(); Snd.play('sel'); UI.toast(STARS[id].n, 'On your map.', 2.6);
  }

  /* ---------------- on the street ---------------- */
  const people = new Map(); // their figure, and who it is
  /* beside the place's own people, on clear ground: off the road, out of every wall, and not in front of anybody */
  function stand(id) {
    const C = STARS[id], P = PLACES.find(p => p.h && p.h.id === C.at); if (!P) return;
    const by = P.npcs[0]?.m.position || { x: 0, z: 1 }, mark = P.mark || P.B?.mark; let at = C.xy;
    const clear = (x, z) => { const w = L2W(P, x, z), q = { x: w.x, z: w.z }, r = roadAt(w.x, w.z, 30); if (r && r.r && r.d < r.r.w + .4) return false; if (P.npcs.some(n => Math.hypot(n.m.position.x - x, n.m.position.z - z) < 1.6) || mark && Math.hypot(mark[0] - x, mark[1] - z) < 2.2) return false; if (Math.abs(groundY(w.x, w.z, P.G.position.y + .3) - P.G.position.y) > .15) return false; collide(q, .45); return Math.hypot(q.x - w.x, q.z - w.z) < .01; };
    for (let d = 1.7; d < 7 && !at; d += .6) for (let a = 0; a < 12 && !at; a++) { const x = by.x + Math.cos(a / 12 * TAU) * d, z = by.z + Math.sin(a / 12 * TAU) * d; if (clear(x, z)) at = [x, z]; }
    if (!at) return;
    const m = person({ ...C.who, hatc: C.c, plain: 1, pose: C.who.body === 'f' ? 'stand' : 'wave' }); m.position.set(at[0], .05, at[1]); m.rotation.y = Math.atan2(by.x - at[0], by.z - at[1]) * .3; P.G.add(m);
    P.npcs.push({ m, line: C.meet, base: m.rotation.y }); people.set(m, id);
  }
  PLACEHOOK.push(() => Object.keys(STARS).forEach(stand));
  function meet(id) {
    const C = STARS[id], d = data(); Snd.play('ui'); UI.say(C.n, C.meet); if (d.met[id]) return;
    d.met[id] = d.follow[id] = 1; d.fans += 15; Game.store(); UI.toast(`You met ${C.n}`, 'They follow you on Jawn Snapper now. +15 followers.', 4);
  }
  const talk = Game.talk;
  Game.talk = function (m, line) { return people.has(m) ? meet(people.get(m)) : talk.call(this, m, line); };

  return { open, data, feed, snaps, picture, publish, meet, people, STARS, RANK, get roll() { return roll; } };
})();
