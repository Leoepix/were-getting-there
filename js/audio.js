/* audio.js — sampled effects and synthesis: train, sfx, generative Philly-soul-ish music, station announcements */
'use strict';
const Snd = {
  ctx: null, on: true, musicVol: .5, sfxVol: .8, voice: true, style: 'L', combat: false, quiet: false,
  samples: {},
  /* The gun and rocket recordings in audio/sfx; false plays the built-in sounds instead. See SOURCES.md. */
  recordings: true,
  async loadSample(name) {
    if (!this.recordings) return;
    try {
      const response = await fetch('audio/sfx/' + name + (name === 'headshot' ? '.mp3' : '.wav'));
      if (!response.ok) throw new Error(response.status);
      this.samples[name] = await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch (error) { console.warn('Sound unavailable', name, error); }
  },
  sample(name, volume = 1, options = {}) {
    if (!this.samples[name] || !this.ctx || !this.sfxVol) return;
    const source = this.ctx.createBufferSource(), level = this.ctx.createGain();
    source.buffer = this.samples[name];
    level.gain.value = volume;
    source.connect(level);
    level.connect(this.sfx);
    const { offset = 0, duration, rate = 1, delay = 0 } = options;
    source.playbackRate.value = rate;
    if (options.loop) {
      source.loop = true;
      source.loopStart = 1.02;
      source.loopEnd = 1.88;
    }
    const at = this.ctx.currentTime + delay;
    if (duration) source.start(at, offset, duration);
    else source.start(at, offset);
    return { source, level, stop: () => {
      const now = this.ctx.currentTime;
      level.gain.setTargetAtTime(0, now, .005);
      source.stop(now + .025);
    } };
  },
  // Onsets in the supplied 30-round recording. Play only the rounds actually fired.
  akShot(index, interval) {
    const cuts = [0,.141,.277,.405,.536,.675,.813,.950,1.077,1.205,1.333,1.475,1.610,1.741,1.877,
      1.995,2.134,2.272,2.413,2.539,2.667,2.807,2.933,3.061,3.212,3.341,3.468,3.605,3.735,3.872,4.01];
    const offset = cuts[index], duration = cuts[index + 1] - offset;
    this.akTail?.stop();
    this.akReady?.stop();
    this.akReady = null;
    const shot = this.sample('ak-spray', 2.6, { offset, duration, rate: duration / interval });
    if (shot) this.akTail = this.sample('ak-spray', 2.2, { offset: cuts[30], delay: interval });
    return shot;
  },
  rocketSound() {
    const launch = this.sample('rocket-launch', 2.1);
    const flight = this.sample('rocket-flight', 2.4, { delay: launch?.source.buffer.duration || 0, loop: true });
    // Bound the loop even if a scene unloads while the rocket is airborne.
    if (flight) flight.source.stop(this.ctx.currentTime + 6);
    return { flight, launch };
  },
  endRocket(sound, impact = true, distance = 0) {
    if (!sound || sound.done) return false;
    sound.done = true;
    sound.flight?.stop();
    if (!impact) { sound.launch?.stop(); return false; }
    return !!this.sample('rocket-impact', .93 / (1 + distance / 90));
  },
  init() {
    if (this.ctx) { if (!this.rhythmPaused && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = c.createGain(); this.master.gain.value = .8; const comp = c.createDynamicsCompressor(); this.master.connect(comp); comp.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.gain.value = this.sfxVol; this.sfx.connect(this.master);
      for (const name of ['headshot', 'hitmarker', 'rocket-launch', 'rocket-flight', 'rocket-impact', 'ak-ready', 'ak-spray', 'ak-reload']) this.loadSample(name);
      this.mus = c.createGain(); this.mus.gain.value = this.musicVol * .5; this.mus.connect(this.master);
      const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
      const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), e = b.getChannelData(0); let l = 0; for (let i = 0; i < e.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; e[i] = l * 3.5; }
      const loop = (buf, f, q, type) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.sfx); s.start(); return { g, fl }; };
      this.rumble = loop(b, 220, .6, 'lowpass'); this.hiss = loop(n, 1700, .7, 'bandpass'); this.amb = loop(b, 700, .4, 'lowpass');
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 60; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = c.createGain(); g.gain.value = 0; o.connect(f); f.connect(g); g.connect(this.sfx); o.start(); this.motor = { o, g };
      this.next = c.currentTime + .1; this.step = 0; this.timer = setInterval(() => this.seq(), 40);
    } catch (e) { this.ctx = null; }
  },
  setVol() { if (!this.ctx) return; this.sfx.gain.value = this.sfxVol; this.mus.gain.value = this.musicVol * .5; },
  tone(f, d = .2, o = {}) {
    if (!this.ctx) return; const c = this.ctx, t = (o.at || c.currentTime) + (o.del || 0), s = c.createOscillator(), g = c.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .2, t + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(g); g.connect(o.bus || this.sfx); s.start(t); s.stop(t + d + .05);
  },
  nz(d = .2, f = 1000, o = {}) {
    if (!this.ctx) return; const c = this.ctx, t = (o.at || c.currentTime) + (o.del || 0), s = c.createBufferSource(); s.buffer = this.noise; const fl = c.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(f, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + d); fl.Q.value = o.q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .25, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(fl); fl.connect(g); g.connect(o.bus || this.sfx); s.start(t, Math.random()); s.stop(t + d + .05);
  },
  play(n) {
    if (!this.ctx) return; const t = (...a) => this.tone(...a), z = (...a) => this.nz(...a);
    switch (n) {
      case 'chime': t(988, .5, { v: .16 }); t(784, .8, { v: .16, del: .28 }); break;
      case 'open': z(.5, 900, { v: .12, to: 300 }); break; case 'close': z(.45, 300, { v: .14, to: 1000 }); t(90, .12, { v: .3, del: .42 }); break;
      case 'throw': z(.16, 700, { v: .22, to: 2200 }); break; case 'hit': t(210, .12, { v: .3, to: 90, type: 'square' }); z(.08, 1800, { v: .2 }); break;
      case 'crit': t(420, .16, { v: .22, to: 880, type: 'square' }); z(.1, 2600, { v: .2 }); break;
      case 'pop': t(320, .2, { v: .3, to: 900 }); z(.22, 1200, { v: .22 }); [0, .06, .12].forEach((d, i) => t(700 + i * 220, .15, { v: .1, del: d })); break;
      case 'coin': t(1180, .09, { v: .14, type: 'square' }); t(1570, .22, { v: .14, type: 'square', del: .07 }); break;
      case 'hurt': t(180, .28, { v: .32, to: 70, type: 'sawtooth' }); break; case 'ice': z(.5, 5200, { v: .2, to: 1500, q: 3 }); t(1900, .4, { v: .1, to: 600 }); break;
      case 'bark': [0, .17].forEach(d => { t(430, .09, { v: .16, del: d, to: 210, type: 'sawtooth' }); z(.07, 900, { v: .16, del: d, q: 1.5 }); }); break;
      case 'eat': [0, .14, .28].forEach(d => z(.09, 1100, { v: .3, del: d, q: 2 })); t(520, .3, { v: .12, del: .42, to: 780 }); break;
      case 'stamp': t(95, .2, { v: .7, to: 45 }); z(.12, 500, { v: .5 }); [523, 659, 784, 1047].forEach((f, i) => t(f, .5, { v: .13, del: .16 + i * .09, type: 'triangle' })); break;
      case 'shutter': z(.05, 3000, { v: .35 }); z(.07, 1700, { v: .3, del: .08 }); break; case 'ui': t(660, .06, { v: .08, type: 'triangle' }); break; case 'sel': t(520, .08, { v: .12, type: 'triangle' }); t(780, .12, { v: .12, del: .06, type: 'triangle' }); break;
      case 'bad': t(200, .22, { v: .2, type: 'square', to: 130 }); break; case 'good': t(700, .1, { v: .14, type: 'triangle' }); t(1050, .16, { v: .14, del: .07, type: 'triangle' }); break;
      case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => t(f, .35, { v: .15, del: i * .1, type: 'triangle' })); this.play('crowd'); break;
      case 'lose': [392, 370, 349, 262].forEach((f, i) => t(f, .38, { v: .16, del: i * .2, type: 'triangle' })); break;
      case 'crowd': z(1.8, 900, { v: .22, a: .3, q: .5 }); z(1.5, 1600, { v: .12, a: .4, q: .8, del: .1 }); break; case 'bat': z(.05, 2400, { v: .7 }); t(900, .07, { v: .4, to: 300, type: 'square' }); break;
      case 'bell': [392, 784, 1046, 1568, 2090].forEach((f, i) => t(f, 2.8 - i * .4, { v: .2 / (i + 1) })); break; case 'horn': [277, 349, 415].forEach(f => t(f, .7, { v: .14, type: 'sawtooth', a: .03 })); break;
      case 'honk': t(370, .3, { v: .16, type: 'square' }); t(466, .3, { v: .14, type: 'square' }); break; case 'coo': t(420, .3, { v: .12, to: 330 }); t(400, .25, { v: .1, to: 340, del: .2 }); break;
      case 'zap': z(.3, 3000, { v: .3, to: 500, q: 4 }); t(1200, .25, { v: .16, to: 120, type: 'sawtooth' }); break; case 'roar': t(110, 1.1, { v: .4, to: 48, type: 'sawtooth' }); z(1, 400, { v: .4, to: 150 }); break;
      case 'splash': z(.5, 1200, { v: .3, to: 400 }); break; case 'jump': t(260, .16, { v: .14, to: 520 }); break; case 'step': z(.06, 420, { v: .1, q: 1.5 }); break; case 'putt': t(1300, .05, { v: .3 }); z(.04, 2500, { v: .2 }); break; case 'swish': z(.3, 3200, { v: .22, to: 1200 }); break;
      case 'boom': t(70, .9, { v: .7, to: 28 }); z(.9, 260, { v: .6, to: 80 }); break; case 'alarm': [0, .3, .6].forEach(d => { t(740, .16, { v: .16, type: 'square', del: d }); t(560, .14, { v: .16, type: 'square', del: d + .15 }); }); break;
    }
  },
  /* train bed: v 0..1, tunnel 0..1 */
  train(v, tun, inside) {
    if (!this.ctx) return; const t = this.ctx.currentTime, k = .12, i = inside ? .75 : 1; this.rumble.g.gain.setTargetAtTime((v * .55 + .03) * i * (1 + tun * .5), t, k); this.rumble.fl.frequency.setTargetAtTime(160 + v * 260 + tun * 120, t, k);
    this.hiss.g.gain.setTargetAtTime(v * v * .05 * (1 + tun), t, k); this.motor.o.frequency.setTargetAtTime(48 + v * 210, t, .08); this.motor.g.gain.setTargetAtTime(v > .01 ? (.022 + .03 * (1 - v)) * i : 0, t, k);
  },
  clack(v) { this.nz(.045, 260, { v: .28 * v, q: 2 }); this.nz(.045, 240, { v: .24 * v, q: 2, del: .09 }); },
  ambience(v) { if (this.ctx) this.amb.g.gain.setTargetAtTime(v, this.ctx.currentTime, .4); },
  /* generative music ------------------------------------------------ */
  songs: {
    menu: { bpm: 84, ch: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65]] },
    L: { bpm: 96, ch: [[50, 57, 60, 65], [55, 59, 62, 65], [48, 55, 59, 64], [57, 60, 64, 67]] },
    B: { bpm: 104, ch: [[45, 52, 55, 60], [50, 53, 57, 60], [52, 56, 59, 62], [45, 52, 55, 60]] },
    G: { bpm: 90, ch: [[53, 57, 60, 65], [58, 62, 65, 69], [55, 58, 62, 65], [48, 52, 58, 64]] },
    P: { bpm: 112, ch: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 66]] },
    M: { bpm: 82, ch: [[51, 55, 58, 62], [48, 51, 55, 58], [56, 60, 63, 67], [58, 62, 65, 68]] },
    hub: { bpm: 100, ch: [[48, 52, 55, 59], [57, 60, 64, 67], [50, 53, 57, 60], [55, 59, 62, 65]] },
    boss: { bpm: 142, ch: [[45, 48, 52, 57], [45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55]] }
  },
  seq() {
    // The 1:1 title screen uses the same MP3 as its Esc menu instead.
    if (typeof MainMenu !== 'undefined' && MainMenu.on || typeof LaunchIntro !== 'undefined' && LaunchIntro.on) return;
    if (this.score) { this.score.tick(); return; }
    const exploration=this.atmosphere?.selection();
    if (exploration?.stop || !this.ctx || this.quiet || this.musicVol <= 0) { if (this.ctx) this.next = Math.max(this.next, this.ctx.currentTime + .05); return; }
    const c = this.ctx; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .14) {
      const key = this.combat === 'boss' ? 'boss' : exploration?.key || this.style, S = this.songs[key] || this.songs.L, bpm = S.bpm * (this.combat === true ? 1.22 : 1), st = this.step % 64, bar = st >> 4, s = st % 16, ch = S.ch[bar], at = this.next, bus = exploration?.bus || this.mus, hz = m => 440 * 2 ** ((m - 69) / 12), hot = !!this.combat;
      if(S.groove&&exploration&&this.atmosphere){this.atmosphere.render(S,this.step,at,bus);this.next+=60/bpm/4;this.step++;continue;}
      if (s === 0 || s === 6 && bar % 2 || s === 10 && !hot) ch.forEach((m, i) => { this.tone(hz(m + 12), s ? .5 : 1.5, { at: at + i * .012, v: .07, type: 'triangle', bus, a: .01 }); this.tone(hz(m + 24), .4, { at: at + i * .012, v: .018, bus }); });
      const bl = [0, 3, 6, 8, 11, 14]; if (hot ? s % 2 === 0 : bl.includes(s) && hash2(this.step >> 6, s) > .25) this.tone(hz(ch[0] - 12 + (s === 6 || s === 14 ? 7 : s === 11 ? 12 : 0)), .24, { at, v: .26, type: 'triangle', bus });
      if (s === 0 || s === 8 && hot || s === 10 || hot && s === 4) this.tone(130, .2, { at, v: .42, to: 42, bus }); if (s === 4 || s === 12) { this.nz(.16, 1700, { at, v: .2, bus, q: .6 }); } this.nz(.035, 8200, { at: at + (s % 2 ? .012 : 0), v: s % 4 === 2 ? .1 : .045, bus, type: 'highpass' });
      const R = hash2(this.step >> 2, 91 + key.charCodeAt(0)); if (!hot && s % 2 === 0 && R > .52 && hash2(this.step, 5) > .35 && (this.step >> 6) % 3) { const pent = [0, 1, 2, 3], n = ch[pent[Math.floor(hash2(this.step, 17) * 4)]] + 24; this.tone(hz(n), .35, { at, v: .05, type: 'sine', bus }); this.tone(hz(n), .25, { at: at + .18, v: .018, bus }); }
      if (hot && s % 4 === 2) this.tone(hz(ch[(s >> 2) % 4] + 24), .14, { at, v: .05, type: 'square', bus });
      this.next += 60 / bpm / 4; this.step++;
    }
  },
  say(txt, o = {}) {
    if (!this.voice || !this.ctx || !window.speechSynthesis) return;
    try { if (o.cut !== false) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.rate = o.rate || 1; u.pitch = o.pitch || 1; u.volume = this.sfxVol * .8; speechSynthesis.speak(u); } catch (e) { }
  }
};
