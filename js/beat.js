/* beat.js - shared rhythm clock, song scheduler, scoring and four-key gameplay.
   All timing comes from the audio clock and from when the key actually went down, not from the frame rate. Songs are original and played by the synthesiser. */
'use strict';
Object.assign(SAVE0_EXTRA, { beat: { keys: ['d', 'f', 'j', 'k'], speed: 6, off: 0, tick: 1, song: {}, diff: 1, best: {}, pulseMode: 'keys' } }); Game.save.beat = JSON.parse(JSON.stringify(SAVE0_EXTRA.beat));
/* judgements: name, window in seconds, worth, colour */
const JUDGE = [['PERFECT', .024, 100, '#fff3b0'], ['GREAT', .055, 100, '#5cd8ff'], ['GOOD', .095, 65, '#6dffa0'], ['OKAY', .135, 35, '#c7a0ff'], ['MISS', .17, 0, '#ff6a6a']];
const LANEC = ['#ff5d8f', '#ffd23f', '#4ad8ff', '#8cff7a'], DIFFS = ['Easy', 'Normal', 'Hard'];
/* songs: root note, chords per bar (scale degrees), feel, and a seed for the tune */
const SONGS = {
  marquee: { name: 'Marquee Lights', by: 'The Upper Darby Five', bpm: 118, root: 57, min: 1, prog: [[0, 5, 2, 6], [0, 3, 5, 4]], kit: 'four', lead: 'square', seed: 11, bars: 34 },
  lastel: { name: 'Last El Home', by: 'Allegheny Avenue', bpm: 104, root: 53, min: 0, prog: [[0, 4, 5, 3], [3, 4, 0, 5]], kit: 'soul', lead: 'triangle', seed: 23, bars: 30 },
  wooder: { name: 'Wooder Ice Riot', by: 'Cherry & Lemon', bpm: 146, root: 60, min: 0, prog: [[0, 3, 4, 3], [5, 3, 0, 4]], kit: 'punk', lead: 'sawtooth', seed: 37, bars: 42 },
  schuyl: { name: 'Schuylkill at Midnight', by: 'Boathouse', bpm: 128, root: 50, min: 1, prog: [[0, 6, 5, 6], [0, 2, 5, 4]], kit: 'four', lead: 'sawtooth', seed: 53, bars: 38 },
  truss: { name: 'Load Path', by: 'Jameo', bpm: 88, root: 45, min: 1, prog: [[0, 0, 5, 4], [0, 0, 3, 6]], kit: 'boom', lead: 'triangle', seed: 71, bars: 26 },
  cantilever: { name: 'Cantilever', by: 'Jameo ft. Winston', bpm: 94, root: 48, min: 1, prog: [[0, 5, 3, 4], [0, 5, 6, 4]], kit: 'boom', lead: 'square', seed: 89, bars: 28 }
};
const SCALE = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]], degree = (S, d) => S.root + SCALE[S.min][((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
/* write the whole tune once: drums, bass, chords, melody. Every sound is {t, k, m, d, v}; t in seconds from the first bar */
function compose(id) {
  const S = SONGS[id]; if (S.score) return S.score; const R = new RNG(S.seed), st = 60 / S.bpm / 4, E = [], M = [], sw = S.kit === 'boom' ? .16 : S.kit === 'soul' ? .1 : 0, at = (b, s) => (b * 16 + s + (s % 2 ? sw : 0)) * st;
  const shapes = [[0, 3, 6, 8, 11, 14], [0, 4, 6, 8, 12, 14], [0, 2, 4, 8, 10, 12], [0, 3, 6, 10, 12], [0, 4, 8, 10, 12, 14], [0, 6, 8, 14], [2, 4, 6, 10, 12, 14]], mk = () => { const sh = R.pick(shapes); let d = R.i(2, 5); return sh.map(s => { d = clamp(d + R.pick([-2, -1, -1, 1, 1, 2, 3, -3]), 0, 9); return [s, d]; }); };
  const A = [mk(), mk()], B = [mk(), mk()], part = b => { const n = S.bars; if (b < 2) return 'in'; if (b >= n - 2) return 'out'; const q = (b - 2) / (n - 4); return q < .28 ? 'v' : q < .55 ? 'c' : q < .68 ? 'br' : q < .95 ? 'c' : 'v'; };
  for (let b = 0; b < S.bars; b++) {
    const p = part(b), ch = S.prog[p === 'c' ? 1 : 0][b % 4], hot = p === 'c', dr = p !== 'br' || b % 4 > 1; for (let s = 0; s < 16; s++) {
      const t = at(b, s), kick = { four: s % 4 === 0, soul: s === 0 || s === 7 || s === 10, punk: s === 0 || s === 6 || s === 8 || s === 14, boom: s === 0 || s === 7 && b % 2 || s === 10 }[S.kit], sn = s === 4 || s === 12; if (dr && kick) E.push({ t, k: 'kick' }); if (dr && sn) E.push({ t, k: 'snare' }); if (p !== 'in' || b) { if (s % (S.kit === 'boom' ? 2 : hot || S.kit === 'punk' ? 2 : 4) === 2 % (hot ? 2 : 4) || S.kit === 'boom' && s % 2 === 0) E.push({ t, k: 'hat', v: s % 4 === 2 ? 1 : .55 }); }
      const bs = { four: [0, 2, 6, 8, 10, 14], soul: [0, 3, 6, 8, 11, 14], punk: [0, 2, 4, 6, 8, 10, 12, 14], boom: [0, 7, 10] }[S.kit]; if (b && bs.includes(s)) E.push({ t, k: 'bass', m: degree(S, ch) - 12 + (s === 6 || s === 14 ? 7 : 0) * (S.kit === 'boom' ? 0 : 1), d: S.kit === 'boom' ? .5 : .22 });
      if (s === 0 || s === 10 && S.kit !== 'boom') for (const q of [0, 2, 4]) E.push({ t: t + q * .008, k: 'pad', m: degree(S, ch + q) + 12, d: s ? .35 : st * 12, v: hot ? 1 : .8 });
    }
    if (p !== 'in') { const mo = (hot ? B : A)[b % 2], up = hot ? 2 : 0, last = b % 4 === 3; mo.forEach(([s, d], i) => { if (p === 'br' && i % 2) return; if (p === 'out' && i > 1) return; const nx = mo[i + 1] ? mo[i + 1][0] : 16, near = [0, 2, 4, 7, 9].reduce((a, q) => Math.abs(q - d) < Math.abs(a - d) ? q : a, 0), dg = (s % 8 === 0 ? near : d) + ch % 3 + up - (last && i > 2 ? 1 : 0), long = nx - s >= 4 || i === mo.length - 1 && (p === 'br' || last); M.push({ t: at(b, s), k: 'lead', m: degree(S, dg) + 12, d: Math.min((nx - s) * st * .92, long ? 9 : .3), long, b, s, dg }); }); }
  }
  E.push(...M); E.sort((a, b) => a.t - b.t); return S.score = { E, M, st, len: S.bars * 16 * st, id };
}
/* put the tune under the fingers: melody first, then drums as it gets harder. Same song and level always gives the same chart */
function chart(id, diff) {
  const C2 = compose(id), S = SONGS[id], R = new RNG(S.seed * 7 + diff), N = [], st = C2.st, busy = [0, 0, 0, 0], lastT = [-9, -9, -9, -9], minGap = [.3, .155, .1][diff], sameGap = [.5, .3, .2][diff]; let pl = 1, pd = null, tPrev = -9;
  const put = (t, l, hold, force) => { for (const o of force ? [0] : [0, 1, -1, 2, -2, 3, -3]) { const k = l + o; if (k < 0 || k > 3 || t < busy[k] + .09 || t - lastT[k] < sameGap) continue; N.push({ t, l: k, e: hold ? t + hold : 0 }); lastT[k] = t; busy[k] = hold ? t + hold : t; return k; } return -1; };
  const ev = [...C2.M.map(m => ({ t: m.t, p: 2, m })), ...C2.E.filter(e => e.k === 'snare' || e.k === 'kick').map(e => ({ t: e.t, p: e.k === 'snare' ? 1 : 0 }))].sort((a, b) => a.t - b.t || b.p - a.p);
  for (const e of ev) { if (e.t < st * 16 * 1.5) continue; if (e.m) { if (diff === 0 && e.m.s % 4) continue; if (e.t - tPrev < minGap) continue; let l = pd === null ? 1 : pl + (e.m.dg > pd ? 1 : e.m.dg < pd ? -1 : 0); if (l < 0) l = 1 + R.i(0, 1); if (l > 3) l = 2 - R.i(0, 1); pd = e.m.dg; const hold = e.m.long && e.m.d > .42 ? Math.max(.34, e.m.d * .86) : 0; const k = put(e.t, l, hold); if (k >= 0) { pl = k; tPrev = e.t; if (diff === 2 && e.m.s === 0 && !hold || diff === 1 && e.m.s === 0 && e.m.b % 4 === 0 && !hold) put(e.t, (k + 2) % 4, 0, 1); } } else if (diff && e.t - tPrev >= minGap * (diff === 2 ? 1 : 1.9) && (e.p || diff === 2 && R.chance(.6))) { if (put(e.t, e.p ? (pl + 2) % 4 : R.i(0, 3), 0) >= 0) tPrev = e.t; } }
  return N.sort((a, b) => a.t - b.t);
}
const Beat = {
  hz: m => 440 * 2 ** ((m - 69) / 12),
  play(e, at, S) { const b = Snd.mus, z = 1.5; switch (e.k) { case 'kick': Snd.tone(150, .2, { at, v: .85 * z, to: 42, bus: b }); break; case 'snare': Snd.nz(.17, 1900, { at, v: .42 * z, bus: b, q: .6 }); Snd.tone(190, .1, { at, v: .2 * z, to: 120, bus: b, type: 'triangle' }); break; case 'hat': Snd.nz(.045, 8600, { at, v: .15 * e.v * z, bus: b, type: 'highpass' }); break; case 'bass': Snd.tone(this.hz(e.m), e.d, { at, v: .5 * z, bus: b, type: 'triangle', a: .008 }); Snd.tone(this.hz(e.m), e.d * .7, { at, v: .09 * z, bus: b, type: 'sawtooth' }); break; case 'pad': Snd.tone(this.hz(e.m), e.d, { at, v: .062 * e.v * z, bus: b, type: 'triangle', a: .02 }); break; case 'lead': Snd.tone(this.hz(e.m), Math.max(.16, e.d), { at, v: (S.lead === 'triangle' ? .24 : .1) * z, bus: b, type: S.lead, a: .006 }); Snd.tone(this.hz(e.m + 12), Math.max(.12, e.d * .5), { at, v: .035 * z, bus: b, type: 'sine' }); } },
  now() { return Snd.ctx ? Snd.ctx.currentTime : performance.now() / 1000; },
  lag() { const c = Snd.ctx; return c ? Math.min(.25, c.outputLatency || c.baseLatency || 0) : 0; },
  /* where the song is for the ear, smoothed between audio ticks; at = a moment from an input event */
  time(S, at) { const p = at === undefined ? S.pNow : at; return S.base + (p - S.pBase) / 1000; },
  tickClock(S) { const p = performance.now(), a = this.now() - S.t0 - this.lag(), e = this.time(S, p); S.pNow = p; if (S.base === undefined || Math.abs(a - e) > .045) { S.base = a; S.pBase = p; } else { S.base = e + (a - e) * .06; S.pBase = p; } },
  cfg() { return Game.save.beat; },
  record(song, diff, mode) {
    // Preserve unprefixed scores for the original four-key games.
    return mode && mode !== 'keys' ? mode + ':' + song + diff : song + diff;
  },
  judge(S, d) { const a = Math.abs(d); for (let i = 0; i < 4; i++) if (a <= JUDGE[i][1]) return i; return 4; },
  score(S, j, l) { S.cnt[j]++; S.got += JUDGE[j][2]; S.of += 100; if (j === 4) { if (S.combo > 9) Snd.nz(.12, 260, { v: .25 }); S.combo = 0; S.heat = Math.max(0, S.heat - .12); } else { S.combo++; S.max = Math.max(S.max, S.combo); S.heat = Math.min(1, S.heat + .02); if (S.combo % 50 === 0) { S.cheer = 1; Snd.play('crowd'); } } S.jd = { j, t: 0, l }; S.score = Math.floor(S.got / Math.max(1, S.of) * 1000) / 10; },
  press(S, l, at) { if (!S || S.over || S.wait > 0 || S.down[l]) return; S.down[l] = 1; S.fl[l] = 1; const t = this.time(S, at) - this.cfg().off / 1000; let b = null; for (let i = S.i0; i < S.n.length; i++) { const n = S.n[i]; if (n.t - t > .2) break; if (n.l === l && !n.j && Math.abs(n.t - t) <= JUDGE[3][1] && (!b || n.t < b.t)) b = n; } if (this.cfg().tick) Snd.nz(.03, b ? 3400 : 1200, { v: b ? .14 : .06 }); if (!b) return; const d = t - b.t, j = this.judge(S, d); b.j = j + 1; S.err.push(d); S.last = { d, t: 0 }; this.score(S, j, l); S.burst.push({ l, t: 0, j }); if (b.e) S.hold[l] = b; },
  release(S, l, at) { if (!S || !S.down[l]) { if (S) S.down[l] = 0; return; } S.down[l] = 0; const b = S.hold[l]; if (!b) return; S.hold[l] = null; const t = this.time(S, at) - this.cfg().off / 1000, d = Math.max(0, b.e - t), j = d < .11 ? 0 : d < .2 ? 1 : d < .32 ? 2 : 4; b.done = 1; if (j === 4) b.broke = 1; this.score(S, j, l); if (j < 4) S.burst.push({ l, t: 0, j }); }
};
/* real key events with their own timestamps */
function beatKey(e, on) {
  const S = Mini.S;
  if (!Mini.cur?.beat || UI.open || S.wait > 0 || S.over || (on && (e.repeat || e.ctrlKey || e.metaKey))) return;
  const k = e.key.toLowerCase(), c = Beat.cfg();
  if (S.pulseGame && (!['-', '=', '+'].includes(k) || (S.pulseId === 'drum' && c.keys.includes(k)))) {
    S.pulseGame.key(S, k, on, Beat.time(S, e.timeStamp) - c.off / 1000);
    return;
  }
  if (!S.pulseGame) {
    let lane = c.keys.indexOf(k);
    if (lane < 0) lane = ['arrowleft', 'arrowdown', 'arrowup', 'arrowright'].indexOf(k);
    if (lane >= 0) return on ? Beat.press(S, lane, e.timeStamp) : Beat.release(S, lane, e.timeStamp);
  }
  if (on && ['-', '=', '+'].includes(k)) {
    c.speed = clamp(c.speed + (k === '-' ? -.5 : .5), 2, 12);
    S.msg = ['Scroll speed ' + c.speed, 1.2];
  }
}
addEventListener('keydown', e => beatKey(e, true));
addEventListener('keyup', e => beatKey(e, false));
const LX = 640, LW = 112, LY = 606; // lanes: centre, width, judgement line
const beatGame = (title, list, back, how) => ({
  title, beat: 1, solid: 1, cursor: 'default', how, star: [60, 80, 93], goal: s => s + '% accuracy', fmt: s => s + '%', bg: '#0b0814',
  /* the start card grows a set list and settings */
  setup(el) {
    const c = Beat.cfg(), key = title, draw = () => {
      const mode = this.pulse ? Pulse.selected() : null;
      const cur = list.includes(c.song[key]) ? c.song[key] : list[0];
      const best = s => c.best[Beat.record(s, c.diff, mode)];
      el.innerHTML = `<div class="setl">${list.map(s => `<button data-s="${s}" class="${s === cur ? 'on' : ''}"><b>${esc(SONGS[s].name)}</b><span>${esc(SONGS[s].by)} · ${SONGS[s].bpm} BPM${best(s) ? ' · best ' + best(s) + '%' : ''}</span></button>`).join('')}</div><div class="seg">${DIFFS.map((d, i) => `<button data-d="${i}" class="${i === c.diff ? 'on' : ''}">${d}</button>`).join('')}</div><div class="bset"><label>Scroll speed <b>${c.speed}</b><input type="range" min="2" max="12" step=".5" value="${c.speed}" data-k="speed"></label><label>Timing offset <b>${c.off} ms</b><input type="range" min="-150" max="150" step="5" value="${c.off}" data-k="off"></label><div class="bkeys">Keys ${c.keys.map((k, i) => `<button data-b="${i}" style="--c:${LANEC[i]}">${esc(k === ' ' ? 'SPACE' : k.toUpperCase())}</button>`).join('')}<button data-t="1">${c.tick ? 'Hit sound on' : 'Hit sound off'}</button></div></div>`;
      if (this.pulse) Pulse.setup(el, mode, draw);
      el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { c.song[key] = b.dataset.s; Snd.play('ui'); draw(); }); el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { c.diff = +b.dataset.d; Snd.play('ui'); draw(); }); el.querySelectorAll('[data-k]').forEach(r => r.oninput = () => { c[r.dataset.k] = +r.value; r.parentNode.querySelector('b').textContent = r.value + (r.dataset.k === 'off' ? ' ms' : ''); }); el.querySelector('[data-t]').onclick = () => { c.tick ^= 1; draw(); };
      // Scope rebinding to the button. Closing the card must never consume
      // the next key the player presses in the street or another mode.
      el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
        const label = b.textContent;
        b.focus();
        b.textContent = 'Press a key';
        b.classList.add('wait');
        b.onblur = () => { b.onkeydown = null; b.classList.remove('wait'); b.textContent = label; };
        b.onkeydown = e => {
          e.preventDefault(); e.stopPropagation();
          const k = e.key.toLowerCase(), i = +b.dataset.b;
          if (k !== 'escape' && k.length < 12 && !/^arrow|^(control|alt|meta|shift|tab)$/.test(k)) {
            const o = c.keys.indexOf(k);
            if (o >= 0) c.keys[o] = c.keys[i];
            c.keys[i] = k;
          }
          draw();
        };
      });
    }; draw();
  },
  init(S) { const c = Beat.cfg(); S.song = list.includes(c.song[title]) ? c.song[title] : list[0]; S.diff = c.diff; const so = SONGS[S.song]; S.sg = so; S.mu = compose(S.song); S.n = chart(S.song, S.diff).map(n => ({ ...n })); Object.assign(S, { i0: 0, ev: 0, down: [0, 0, 0, 0], fl: [0, 0, 0, 0], hold: [null, null, null, null], cnt: [0, 0, 0, 0, 0], got: 0, of: 0, combo: 0, max: 0, heat: 0, err: [], burst: [], wait: 0, back: null, st: 0 }); Snd.quiet = true; Snd.init(); if (Snd.ctx && Snd.ctx.state === 'suspended') Snd.ctx.resume(); S.lead = 2.2; S.t0 = Beat.now() + S.lead; S.base = undefined; S.pBase = performance.now(); Beat.tickClock(S); S.score = 0; Mini.count = 0; S.end = S.mu.len + 1;
    if (this.pulse) Pulse.init(S);
  },
  /* paused: freeze the audio clock itself, so nothing can drift */
  pause(S, on) {
    if (on) {
      if (this.pulse) Pulse.reset(S);
      Snd.rhythmPaused = true;
      if (Snd.ctx) Snd.ctx.suspend();
      if (!S.wait) S.pz = Beat.now();
      S.down.fill(0); S.fg = {};
    } else S.wait = 1.5;
  },
  update(S, dt, I) {
    if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) { Snd.rhythmPaused = false; if (Snd.ctx) Snd.ctx.resume(); else S.t0 += Beat.now() - S.pz; S.base = undefined; Beat.tickClock(S); S.wait = 0; for (const l of [0, 1, 2, 3]) if (S.hold[l]) { S.hold[l].e = Math.max(S.hold[l].t, 0); S.hold[l].done = 1; S.hold[l] = null; } } return; }
    Beat.tickClock(S); const t = Beat.time(S) - Beat.cfg().off / 1000, L = S.mu.E, ahead = Beat.now() - S.t0 + .16; while (S.ev < L.length && L[S.ev].t < ahead) { const e = L[S.ev++], at = S.t0 + e.t; if (at > Beat.now() - .03) Beat.play(e, Math.max(at, Beat.now()), S.sg); } S.pos = t;
    if (S.pulseGame) S.pulseGame.update(S, t, dt, I);
    else this.lanes(S, t, dt, I);
    if (S.jd) S.jd.t += dt;
    if (S.last) S.last.t += dt;
    if (S.cheer) S.cheer = Math.max(0, S.cheer - dt);
    if (S.msg && (S.msg[1] -= dt) < 0) S.msg = null;
    if (t > S.end) { S.over = .6; S.score = S.of ? Math.round(S.got / S.of * 1000) / 10 : 0; }
  },
  lanes(S, t, dt, I) {
    if (I.auto) for (const n of S.n) { if (!n.j && n.t <= t + .008) { Beat.press(S, n.l, performance.now()); if (!n.e) Beat.release(S, n.l, performance.now()); } if (n.e && n.j && !n.done && n.e <= t) Beat.release(S, n.l, performance.now()); }
    for (let i = S.i0; i < S.n.length; i++) { const n = S.n[i]; if (n.t > t + .3) break; if (!n.j && t - n.t > JUDGE[3][1]) { n.j = 5; n.miss = 1; Beat.score(S, 4, n.l); if (n.e) { n.done = n.broke = 1; Beat.score(S, 4, n.l); } } if (n.e && n.j && !n.done && S.hold[n.l] === n && t >= n.e) { S.hold[n.l] = null; n.done = 1; Beat.score(S, 0, n.l); S.burst.push({ l: n.l, t: 0, j: 0 }); } } while (S.i0 < S.n.length && S.n[S.i0].j && (!S.n[S.i0].e || S.n[S.i0].done) && S.n[S.i0].t < t - 1) S.i0++;
    for (let l = 0; l < 4; l++) S.fl[l] = S.down[l] ? 1 : damp(S.fl[l], 0, 12, dt); S.burst.forEach(b => b.t += dt); S.burst = S.burst.filter(b => b.t < .32);
  },
  end(S) {
    if (this.pulse) { Pulse.reset(S); S.events.abort(); }
    // A fast restart can arrive before the pending suspend changes ctx.state.
    if (Snd.ctx && (Snd.rhythmPaused || Snd.ctx.state === 'suspended')) Snd.ctx.resume();
    Snd.rhythmPaused = false;
  },
  /* touch: each finger owns a lane */
  touch(S, id, x, y, on) { S.fg = S.fg || {}; if (on) { const l = clamp(Math.floor((x - LX) / LW + 2), 0, 3); S.fg[id] = l; Beat.press(S, l, performance.now()); } else if (S.fg[id] !== undefined) { Beat.release(S, S.fg[id], performance.now()); delete S.fg[id]; } },
  grade: a => a >= 98 ? 'S' : a >= 93 ? 'A' : a >= 85 ? 'B' : a >= 72 ? 'C' : 'D',
  results(S) { const c = Beat.cfg(), k = Beat.record(S.song, S.diff, S.pulseId), nb = S.score > (c.best[k] || 0); if (nb) c.best[k] = S.score; const m = S.err.length ? S.err.reduce((a, b) => a + b, 0) / S.err.length * 1000 : 0, g = this.grade(S.score), full = !S.cnt[4]; this.fixOff = Math.abs(m) > 12 && S.err.length > 20 ? clamp(Math.round((c.off + m) / 5) * 5, -150, 150) : null; return `<div class="bres"><div class="gr g${g}">${g}</div><div><p class="lead">${esc(S.sg.name)} · ${DIFFS[S.diff]}${this.pulse ? ' / ' + Pulse.modes[S.pulseId].name : ''}</p><p><b>${S.score}%</b> accuracy · <b>${S.max}×</b> best combo${full ? ' · <b>FULL COMBO</b>' : ''}${nb ? ' · new best' : ''}</p></div></div><div class="jrow">${JUDGE.map((j, i) => `<div style="--c:${j[3]}"><b>${S.cnt[i]}</b><span>${j[0]}</span></div>`).join('')}</div>${!S.err.length ? '' : `<p class="dim">On average you were ${Math.abs(m).toFixed(0)} ms ${m > 0 ? 'late' : 'early'}.${this.fixOff !== null ? ` <button id="bfix">Set offset to ${this.fixOff} ms</button>` : ' That’s tight.'}</p>`}`; },
  resultsUp() { const b = $('bfix'); if (b) b.onclick = () => { Beat.cfg().off = this.fixOff; b.textContent = 'Offset saved'; b.disabled = true; }; },
  draw(S, g) {
    if (S.pulseGame) return Pulse.draw(S, g);
    const t = S.wait > 0 ? S.pos || 0 : S.pos === undefined ? -S.lead : Beat.time(S) - Beat.cfg().off / 1000, c = Beat.cfg(), beat = ((t / (60 / S.sg.bpm)) % 1 + 1) % 1, pulse = t > 0 ? (1 - beat) ** 3 : 0, X = l => LX + (l - 2) * LW, v = 190 + c.speed * 95, Y = d => LY - d * v; back(S, g, t, pulse);
    g.fillStyle = 'rgba(7,6,14,.9)'; g.fillRect(X(0) - 8, -400, LW * 4 + 16, VH + 800); g.fillStyle = '#ffffff22'; g.fillRect(X(0) - 8, -400, 3, VH + 800); g.fillRect(X(4) + 5, -400, 3, VH + 800);
    for (let l = 0; l < 4; l++) { if (S.fl[l] > .02) { const q = g.createLinearGradient(0, LY, 0, 180); q.addColorStop(0, LANEC[l] + '88'); q.addColorStop(1, LANEC[l] + '00'); g.globalAlpha = S.fl[l]; g.fillStyle = q; g.fillRect(X(l), 180, LW, LY - 180); g.globalAlpha = 1; } if (l) { g.fillStyle = '#ffffff12'; g.fillRect(X(l) - .5, -400, 1, VH + 800); } }
    const bl = 60 / S.sg.bpm * 4; for (let b = Math.ceil((t - .2) / bl); b * bl < t + 3; b++) { const y = Y(b * bl - t); if (y < -400) break; if (y < LY) { g.fillStyle = '#ffffff1c'; g.fillRect(X(0), y - 1, LW * 4, 2); } }
    g.fillStyle = `rgba(255,255,255,${.75 + pulse * .25})`; g.fillRect(X(0), LY - 3, LW * 4, 6);
    for (let i = S.i0; i < S.n.length; i++) { const n = S.n[i], y0 = Y(n.t - t); if (y0 < -440) break; const x = X(n.l) + 6, w = LW - 12, col = LANEC[n.l]; if (n.e && !(n.done && !n.broke)) { const held = S.hold[n.l] === n, a = held ? LY : Math.min(y0, VH + 20), b = Y(n.e - t); if (b < VH) { g.globalAlpha = n.broke ? .22 : held ? .95 : .62; g.fillStyle = col; g.fillRect(x + 12, b, w - 24, Math.max(0, a - b)); g.fillStyle = '#ffffff55'; g.fillRect(x + w / 2 - 3, b, 6, Math.max(0, a - b)); g.globalAlpha = n.broke ? .25 : 1; rr(g, x + 6, b - 9, w - 12, 14, 7, col); g.globalAlpha = 1; } } if (!n.j || n.miss && y0 < VH + 30) { g.globalAlpha = n.miss ? .3 : 1; rr(g, x, y0 - 15, w, 30, 9, col); rr(g, x + 4, y0 - 12, w - 8, 10, 5, 'rgba(255,255,255,.55)'); g.globalAlpha = 1; } }
    for (let l = 0; l < 4; l++) { const d = S.down[l]; g.lineWidth = 3; g.strokeStyle = LANEC[l]; g.fillStyle = d ? LANEC[l] : '#14121d'; g.beginPath(); g.roundRect(X(l) + 6, LY + 20 + d * 4, LW - 12, 62, 12); g.fill(); g.stroke(); const k = c.keys[l]; tx(g, Inp.touch ? '' : k === ' ' ? '␣' : k.toUpperCase().slice(0, 5), X(l) + LW / 2, LY + 53 + d * 4, k.length > 2 ? 22 : 34, d ? '#14121d' : '#fff', 'center', 800); if (S.hold[l]) { g.globalAlpha = .5 + Math.random() * .4; disc(g, X(l) + LW / 2, LY, 34, '#fff'); g.globalAlpha = 1; } }
    for (const b of S.burst) { const q = b.t / .32, x = X(b.l) + LW / 2; g.globalAlpha = 1 - q; g.strokeStyle = JUDGE[b.j][3]; g.lineWidth = 9 * (1 - q) + 1; g.beginPath(); g.ellipse(x, LY, 40 + q * 44, 18 + q * 30, 0, 0, TAU); g.stroke(); if (b.j < 2) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + b.l; g.fillStyle = '#fff'; g.fillRect(x + Math.cos(a) * q * 76 - 3, LY + Math.sin(a) * q * 54 - 3, 6, 6); } g.globalAlpha = 1; }
    if (S.combo > 2) tx(g, S.combo, LX, 292, 78 + (S.jd && S.jd.t < .12 ? (1 - S.jd.t / .12) * 16 : 0), S.combo >= 50 ? '#ffd23f' : '#fff', 'center', 800, 1); if (S.jd && S.jd.t < .5) { g.globalAlpha = 1 - Math.max(0, S.jd.t - .25) * 4; tx(g, JUDGE[S.jd.j][0], LX, 366, 40 + (S.jd.t < .08 ? 8 : 0), JUDGE[S.jd.j][3], 'center', 800, 1); if (S.last && S.jd.j > 0 && S.jd.j < 4 && S.last.t < .5) tx(g, S.last.d > 0 ? 'late' : 'early', LX, 400, 22, '#ffffffb0', 'center', 700, 1); g.globalAlpha = 1; }
    // how early or late the last hits were
    g.fillStyle = '#ffffff30'; g.fillRect(LX - 110, 432, 220, 3); g.fillStyle = '#fff'; g.fillRect(LX - 1, 426, 2, 15); S.err.slice(-14).forEach((d, i, a) => { g.globalAlpha = (i + 1) / a.length * .9; g.fillStyle = JUDGE[Beat.judge(S, d)][3]; g.fillRect(LX + clamp(d / .135, -1, 1) * 110 - 2, 424, 4, 19); }); g.globalAlpha = 1;
    rr(g, 958, 24, 298, 122, 14, 'rgba(12,10,20,.78)'); tx(g, (S.of ? S.score.toFixed(1) : '100.0') + '%', 1236, 64, 46, '#fff', 'right', 800); tx(g, this.grade(S.of ? S.score : 100), 977, 64, 48, '#ffd23f', 'left', 800); tx(g, 'best combo ' + S.max, 1236, 116, 24, '#ffffffa0', 'right', 600); rr(g, 24, 24, 300, 122, 14, 'rgba(12,10,20,.78)'); tx(g, S.sg.name, 44, 58, 34, '#fff', 'left', 800); tx(g, S.sg.by, 44, 90, 23, '#ffffffa0', 'left', 600); rr(g, 44, 118, 260, 8, 4, '#ffffff22'); rr(g, 44, 118, Math.max(8, 260 * clamp(t / S.mu.len)), 8, 4, '#ffd23f');
    if (t < 0 && !(S.wait > 0)) tx(g, t > -.45 ? 'GO' : Math.ceil(-t - .2) + '', LX, 230, 120, '#ffd23f', 'center', 800, 1); if (S.wait > 0) tx(g, Math.ceil(S.wait * 2) + '', LX, 230, 120, '#ffd23f', 'center', 800, 1); if (S.msg) tx(g, S.msg[0], LX, 180, 32, '#fff', 'center', 700, 1); if (S.pos !== undefined && t < 3 && t > -2) tx(g, '- / + scroll speed     Esc pause', LX, 700, 21, '#ffffff80', 'center', 600);
  }, nohud: 1
});
/* two stages. Slow parts are painted once and reused */
const stageBack = f => { let c = null, w = 0; return (S, g, t, p) => { if (!c) { c = document.createElement('canvas'); c.width = 1040; c.height = 360; const q = c.getContext('2d'); q.scale(.5, .5); q.translate(400, 0); f(q); } g.drawImage(c, -560, -200, 2400, 1120); }; };
const theatre = (() => { const b = stageBack(g => { g.fillStyle = grad(g, '#1b0a30', '#51143c'); g.fillRect(-400, 0, 2080, 720); for (const s of [0, 1]) for (let i = 0; i < 12; i++) { const x = s ? 1000 + i * 58 : 280 - i * 58; g.fillStyle = i % 2 ? '#7a1522' : '#8f1c2a'; g.beginPath(); g.moveTo(x - 32, 0); g.lineTo(x + 32, 0); g.quadraticCurveTo(x + 22, 380, x + 34, 720); g.lineTo(x - 34, 720); g.quadraticCurveTo(x - 22, 380, x - 32, 0); g.fill(); } g.fillStyle = '#d9a441'; for (let i = 0; i < 34; i++) { g.beginPath(); g.arc(-390 + i * 64, 0, 32, 0, Math.PI); g.fill(); } }); return (S, g, t, p) => { b(S, g, t, p); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { g.save(); g.translate(60 + i * 232, -220); g.rotate(Math.sin(t * .9 + i * 1.3) * .5); g.globalAlpha = .07 + S.heat * .09 + p * .07; g.fillStyle = LANEC[i % 4]; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(190, 1200); g.lineTo(-190, 1200); g.fill(); g.restore(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; for (let i = 0; i < 46; i++) { const x = -390 + i * 46; if (x > 408 && x < 890) continue; const h = 36 + hash2(i, 3) * 26 + p * 16 * (.4 + S.heat) * (i % 2 ? 1 : .5); disc(g, x, VH - h, 21, '#0c0716'); g.fillRect(x - 27, VH - h + 14, 54, 500); if (hash2(i, 8) < S.heat) { g.strokeStyle = '#0c0716'; g.lineWidth = 11; g.beginPath(); g.moveTo(x + 15, VH - h + 20); g.lineTo(x + 27 + p * 6, VH - h - 52 - p * 12); g.stroke(); } } }; })();
const stoop = (() => { const b = stageBack(g => { g.fillStyle = grad(g, '#1b1c38', '#3a2038'); g.fillRect(-400, 0, 2080, 720); for (let y = 0; y < 17; y++) for (let x = 0; x < 34; x++) { g.fillStyle = ['#5a2f2a', '#64352d', '#522a27', '#6d3b31'][Math.floor(hash2(x, y) * 4)]; g.fillRect(-400 + x * 64 + (y % 2) * 32, 60 + y * 32, 61, 29); } for (const x of [-60, 1180]) { g.fillStyle = '#e8dcc0'; g.fillRect(x - 78, 150, 156, 220); g.fillStyle = '#ffd98a'; g.fillRect(x - 64, 164, 128, 192); g.fillStyle = '#e8dcc0'; g.fillRect(x - 4, 164, 8, 192); g.fillRect(x - 64, 256, 128, 8); } g.fillStyle = '#2a2430'; g.fillRect(-400, 600, 2080, 120); g.fillStyle = '#c9c0ae'; for (let i = 0; i < 4; i++) g.fillRect(120 - i * 26, 520 + i * 26, 170 + i * 26, 26); }); return (S, g, t, p) => { b(S, g, t, p); const y = 430 + Math.sin(t * Math.PI * S.sg.bpm / 60) * 7, x = 146; /* Jameo on the steps, nodding */ for (const s of [-1, 1]) { rr(g, x + s * 30 - 17, 590, 34, 104, 12, '#22242e'); rr(g, x + s * 34 - 22, 680, 48, 24, 10, '#f2f0ea'); } rr(g, x - 58, y + 58, 116, 130, 32, '#4b2a86'); disc(g, x, y + 4, 52, '#1b1512'); disc(g, x, y + 16, 40, '#a5714d'); g.strokeStyle = '#e8e6e0'; g.lineWidth = 8; g.beginPath(); g.arc(x, y + 6, 54, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); for (const s of [-1, 1]) { rr(g, x + s * 52 - 11, y, 22, 32, 8, '#ffd23f'); disc(g, x + s * 14, y + 14, 5, '#17110e'); } g.strokeStyle = '#17110e'; g.lineWidth = 4; g.beginPath(); g.arc(x, y + 26, 13, .2, Math.PI - .2); g.stroke(); const k = 1 + p * .1; for (const X of [1010, 1150]) { rr(g, X - 62, 548, 124, 190, 12, '#15131c'); disc(g, X, 678, 42 * k, '#2c2836'); disc(g, X, 678, 17 * k, '#4a445a'); disc(g, X, 594, 24 * k, '#2c2836'); } g.globalAlpha = .1 + p * .16 + S.heat * .1; const q = g.createRadialGradient(1080, 300, 20, 1080, 300, 520); q.addColorStop(0, '#ffb35a'); q.addColorStop(1, 'rgba(255,179,90,0)'); g.fillStyle = q; g.fillRect(-400, 0, 2080, 720); g.globalAlpha = 1; }; })();
MGS.rhythm = beatGame('Headline the Tower', ['marquee', 'lastel', 'wooder', 'schuyl'], theatre, ['Notes fall down four lanes. Hit the lane’s key as each one reaches the line.', '<b>Long notes:</b> press at the start, hold, let go at the end.']);
MGS.cypher = beatGame('Trade Bars With Jameo', ['truss', 'cantilever'], stoop, ['Hit each lane’s key as the note reaches the line. Hold the long ones.', 'He’s nodding. Don’t stop him nodding.']);
