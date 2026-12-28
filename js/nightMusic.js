/* Three live arrangements on the game's 40 ms Web Audio clock.
   Keep time in sixteenths. The player can change the mix between any two notes. */
'use strict';
const NightMusic = (() => {
  const pitch = m => 440 * 2 ** ((m - 69) / 12);
  // Voicings above the bass, including suspensions in the turnaround.
  const chords = [
    [38, 53, 57, 64], [34, 53, 57, 62], [41, 53, 60, 69], [36, 55, 58, 64],
    [38, 53, 60, 65], [31, 53, 58, 62], [34, 53, 57, 62], [33, 52, 58, 61]
  ];

  // Soft attack and a closing low-pass give each stab a bright front and dark tail.
  function pluck(bus, at, m, d, volume, cutoff, attack = .009) {
    const c = Snd.ctx, wave = c.createOscillator(), filter = c.createBiquadFilter(), env = c.createGain();
    wave.type = 'sawtooth';
    wave.frequency.value = pitch(m);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(90, cutoff * .16), at + d);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + attack);
    env.gain.exponentialRampToValueAtTime(.0002, at + d);
    wave.connect(filter); filter.connect(env); env.connect(bus);
    wave.start(at); wave.stop(at + d);
  }

  // A pair of slightly drifting voices. Slow swells behind the lead, or a
  // short rasp an octave above the sub, with the low end kept in the centre.
  function swell(bus, at, m, d, volume, cutoff) {
    const c = Snd.ctx;
    for (const side of [-1, 1]) {
      const osc = c.createOscillator(), filter = c.createBiquadFilter(), env = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = pitch(m);
      osc.detune.setValueAtTime(side * 7, at);
      osc.detune.linearRampToValueAtTime(side * 18, at + d);
      filter.frequency.setValueAtTime(cutoff * .44, at);
      filter.frequency.exponentialRampToValueAtTime(cutoff, at + d * .57);
      filter.frequency.exponentialRampToValueAtTime(cutoff * .3, at + d);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(volume, at + d * .23);
      env.gain.linearRampToValueAtTime(volume * .82, at + d * .72);
      env.gain.linearRampToValueAtTime(0, at + d);
      osc.connect(filter); filter.connect(env);
      if (c.createStereoPanner) {
        const pan = c.createStereoPanner();
        pan.pan.value = side * .55;
        env.connect(pan); pan.connect(bus);
      } else env.connect(bus);
      osc.start(at); osc.stop(at + d);
    }
  }

  function drums(bus, at, kick, snare, hat, open) {
    if (kick) {
      Snd.tone(143, .25, { bus, at, to: 35, v: .46, a: .003 });
      Snd.nz(.032, 2150, { bus, at, v: .13 });
    }
    if (snare) {
      Snd.tone(204, .14, { bus, at, v: .18, to: 144, type: 'triangle' });
      Snd.nz(.19, 1750, { bus, at, v: .26, q: .7 });
      Snd.nz(.105, 3200, { bus, at: at + .017, v: .13 });
    }
    if (hat) Snd.nz(open ? .155 : .05, 7400, { bus, at, type: 'highpass', v: open ? .113 : .065 });
  }

  // Leor, "Tree Line". Four-on-the-floor under a two-bar call and response.
  // The voice shield pulls the drums out so the scream has room to travel.
  const call = [74, 0, 0, 69, 0, 72, 0, 0, 77, 0, 76, 0, 0, 69, 72, 0];
  const answer = [0, 69, 0, 65, 0, 0, 74, 0, 72, 0, 0, 69, 0, 0, 64, 65];
  function leor(F, bus, at, bar, s) {
    const [root, a, b, c] = chords[bar % 8], hush = !!F.shield;
    drums(bus, at, s % (hush ? 8 : 4) === 0, !hush && s % 8 === 4,
      !hush && (s % 2 === 0 || F.phase === 2), s % 4 === 2);
    if (!s) {
      swell(bus, at, root, 2.14, .102, hush ? 320 : 710);
      swell(bus, at, c, 2.32, .044, hush ? 970 : 1540);
    }
    if (bar % 4 === 3 && s === 8) Snd.nz(1, 550, { bus, at, v: .105, to: 5600, a: .92 });
    if (!s || (!hush && s === 10)) {
      for (const m of [a, b, c]) pluck(bus, at, m, s ? .54 : 1.7, .085, hush ? 680 : 1650, .048);
    }
    if (s % 4 === 2 || (s === 15 && F.phase)) {
      Snd.tone(pitch(root + (s === 15 ? 12 : 0)), .29, { bus, at, v: .29, type: 'triangle' });
    }
    const note = (bar % 2 ? answer : call)[s];
    if (note && (!hush || s % 4 === 0)) {
      const m = bar % 8 === 7 && s > 11 ? 73 : note;
      pluck(bus, at, m, .37, .094, 3200);
      Snd.tone(pitch(m), .47, { bus, at: at + .375, v: .045, type: 'triangle' });
    }
    if (!hush && F.phase && s % 2 === 1) {
      const m = [a, b, c, b][(s >> 1) % 4];
      pluck(bus, at, m + (F.phase === 2 ? 12 : 0), .17, .052, 1800);
    }
  }

  // CJ, "Crossfeed". Each of the three pads removes an actual instrument.
  // After the last cut the half-time groove breaks into a new double-time riff.
  const stabs = [[0, 3, 7, 10, 14], [1, 4, 6, 11, 12, 15]], riff = [0, 12, 7, 13, 12, 5, 7, 3];
  function cj(F, bus, at, bar, s) {
    const [laser, bass, echo] = F.pads.map(p => p.state !== 'spent');
    const root = [31, 31, 34, 30, 31, 39, 36, 30][bar % 8];
    const last = F.phase === 2, cut = !laser && !bass && !echo;
    const kick = (bar % 2 ? [0, 6, 9, 14] : [0, 3, 7, 10, 12]).includes(s);
    if (F.shield === 'rescue') {
      // The opener's motif slips through the broken mixer.
      if (s % 4 === 0) Snd.tone(pitch(call[s] || 69), .71, { bus, at, v: .088, type: 'triangle' });
      if (s % 8 === 0) Snd.tone(99, .35, { bus, at, to: 41, v: .39 });
      return;
    }
    drums(bus, at, kick || (last && s === 5), cut ? s % 8 === 4 : s === 8,
      s % 2 === 0 || (s >= 12 && bar % 2) || last, s === 6 || s === 14);
    if (bass && s % 8 === 0) swell(bus, at, root + 12, .88, .114, s ? 420 : 880);
    if (kick && bass) {
      Snd.tone(pitch(root + (s === 14 ? 7 : 0)), .52,
        { bus, at, to: pitch(root), type: 'triangle', v: .35, a: .024 });
    }
    if (laser && !s) swell(bus, at, root + 31, 1.8, .05, 1800);
    if (laser && stabs[(bar >> 1) % 2].includes(s)) {
      pluck(bus, at, root + (s === 10 ? 37 : 36), .23, .102, 2950);
      pluck(bus, at, root + 19, .34, .11, 1250);
    }
    if (echo && [2, 5, 11, 13].includes(s)) {
      const m = root + (s < 8 ? 31 : 27);
      Snd.tone(pitch(m), .32, { bus, at, type: 'triangle', v: .135 });
      Snd.tone(pitch(m + 12), .2, { bus, at: at + .104, v: .044 });
    }
    if (cut && !s) swell(bus, at, root, 1.75, .129, last ? 1070 : 620);
    if (cut && s % 2 === 0) {
      const m = root + riff[s >> 1];
      pluck(bus, at, m + 12, .26, .21, last ? 1480 : 780);
      Snd.tone(pitch(m), .24, { bus, at, v: .19, type: 'triangle' });
      if (last) pluck(bus, at + .052, m + 24, .17, .066, 2400);
    }
  }

  // Last Load, "Out of Order". Six bars at 90 BPM per 16-second spin cycle.
  // A lopsided dryer rhythm, a detuned chord and a question that keeps changing.
  function laundry(S, bus, at, bar, s) {
    const root = [38, 38, 39, 34, 33, 37][bar % 6], tense = S.rush || S.left <= 20;
    if (!s) {
      swell(bus, at, root, 3.12, .068, tense ? 510 : 275);
      for (const n of [0, 7.08, 15]) pluck(bus, at, root + n, 2.65, .084, 560, .32);
      Snd.tone(pitch(root - 12), 2.46, { bus, at, v: .22, a: .24 });
    }
    if (s === 0 || s === 6 || s === 12 || (tense && !(s % 2))) {
      Snd.tone(pitch(root + (s === 6 ? 12 : 0)), .34, { bus, at, v: .18, type: 'triangle', a: .026 });
      Snd.nz(.15, 690, { bus, at, v: .06, q: 2 });
    }
    if (s === 3 || s === 10 || (S.carry && s === 14)) {
      const m = [65, 64, 62, 69, 63, 61][(bar + S.done) % 6] + (s === 10 ? -5 : 0);
      Snd.tone(pitch(m), 1.25, { bus, at, v: .067, type: 'triangle', a: .052 });
      Snd.tone(pitch(m + .14), .92, { bus, at, v: .043, a: .12 });
    }
    if ((S.done || S.carry || tense) && s % 4 === 1) {
      pluck(bus, at, root + (s === 9 ? 19 : 12), .32, .085, 980);
    }
  }

  function stop() {
    const score = Snd.score;
    if (!score) return;
    Snd.score = null;
    // Already-scheduled notes must not ring into the next set or back in town.
    score.bus.gain.setTargetAtTime(0, Snd.ctx.currentTime, .006);
    setTimeout(() => score.bus.disconnect(), 65);
  }

  function start(track, state) {
    stop();
    if (!Snd.ctx) return;
    const shift = track === 'laundry', part = { leor, cj, laundry }[track];
    const interval = 15 / { leor: 120, cj: 144, laundry: 90 }[track];
    const c = Snd.ctx, bus = c.createGain();
    bus.gain.value = 0;
    bus.connect(Snd.mus);
    let next = c.currentTime, step = 0, level = 0;
    Snd.score = {
      bus,
      tick() {
        const now = c.currentTime;
        const pause = UI.open || document.hidden || (shift && (!state.t || state.over));
        const signal = shift && (state.phase || state.release > .48 || state.hit);
        const volume = pause || signal || !Snd.musicVol ? 0 :
          shift ? .72 : state.scare ? .14 : state.gentle ? .67 : 1;
        if (volume !== level) {
          bus.gain.setTargetAtTime(volume, now, volume ? .035 : .006);
          level = volume;
        }
        if (pause) { next = now + .03; return; }
        // Skip missed events after a stall. Never dump a backlog of beats.
        if (next < now - .04) {
          step += Math.ceil((now - next) / interval);
          next = now + .015;
        }
        while (next < now + .105) {
          if (volume) part(state, bus, Math.max(now, next), step >> 4, step % 16);
          next += interval;
          step++;
        }
      }
    };
    Snd.score.tick();
  }
  return { start, stop };
})();
