/* Last Load. Short Web Audio one-shots, all routed through the game's Sound slider. */
'use strict';
const LaundryAudio = {
  mix(S) {
    if (!S.audio) {
      const room = Snd.ctx.createGain();
      room.connect(Snd.sfx);
      const feet = Snd.ctx.createStereoPanner ? Snd.ctx.createStereoPanner() : room;
      if (feet !== room) feet.connect(room);
      S.audio = { room, feet, tumble: 0, stride: 0 };
    }
    return S.audio;
  },

  cue(id, S = Mini.S) {
    if (!Snd.ctx || !Snd.sfxVol) return;
    const { room } = this.mix(S), t = Snd.ctx.currentTime;
    // Duck even an already ringing bell for the stop / release signals.
    const priority = { warn: .61, spin: .26, go: .32 }[id];
    if (priority) {
      room.gain.cancelScheduledValues(t);
      room.gain.setTargetAtTime(.01, t, .004);
      room.gain.setTargetAtTime(1, t + priority, .025);
    }
    const bus = priority ? Snd.sfx : room;
    const tone = (f, d, v, opts) => Snd.tone(f, d, { bus, v, ...opts });
    const noise = (d, f, v, opts) => Snd.nz(d, f, { bus, v, ...opts });
    switch (id) {
      case 'warn': // two descending buzzer blasts
        for (const del of [0, .31]) {
          tone(565, .28, .18, { type: 'square', to: 327, a: .028, del });
          tone(283, .27, .12, { to: 164, a: .024, del });
        }
        break;
      case 'spin': // brake slams shut
        noise(.19, 2600, .34, { to: 240 });
        tone(216, .24, .34, { to: 49, type: 'triangle' });
        break;
      case 'go':
        noise(.065, 3900, .32);
        tone(610, .29, .26, { to: 1800, type: 'triangle', a: .039 });
        break;
      case 'wake':
        noise(.68, 200, .27, { q: 3, to: 2150, a: .34 });
        tone(50, .68, .1, { type: 'sawtooth', to: 123, a: .33 });
        break;
      case 'rush': // slow attack comes up behind GO
        tone(158, .68, .18, { type: 'sawtooth', to: 45, a: .38 });
        noise(.68, 360, .33, { to: 1700, a: .37 });
        break;
      case 'catch':
        noise(.45, 2100, .48, { to: 130 });
        tone(229, .5, .23, { type: 'sawtooth', to: 36 });
        break;
      case 'bell':
        noise(.04, 2900, .18);
        tone(1310, .82, .14);
        tone(2166, .46, .06);
        break;
      case 'pickup':
        noise(.27, 500, .24, { to: 5300, a: .11 });
        noise(.06, 3100, .17, { del: .19 });
        break;
      case 'dropoff':
        tone(115, .23, .29, { to: 58 });
        noise(.24, 520, .23);
        tone(968, .22, .14, { del: .1 });
        break;
      case 'exit':
        noise(.18, 640, .36);
        tone(49, .68, .15, { to: 147, type: 'sawtooth', a: .25 });
        break;
    }
  },

  step(S, dt, distance, bearing, state) {
    if (!Snd.ctx || !Snd.sfxVol || state === 'freeze' || state === 'catch') return;
    const a = this.mix(S);
    if ((a.tumble -= dt) <= 0) {
      a.tumble = .52 + .09 * Math.sin(S.t * 1.7);
      Snd.nz(.75, 360, { bus: a.room, v: .075, a: .19, to: 710 });
      Snd.tone(84, .65, { bus: a.room, v: .037, a: .1, to: 68 });
    }
    if (state === 'sleep' || distance > 15 || (a.stride -= dt) > 0) return;
    const near = 1 - distance / 15, bus = a.feet;
    a.stride = state === 'rush' ? .24 : state === 'lure' ? .34 : .65 - .19 * near;
    if (bus.pan) bus.pan.setTargetAtTime(.9 * Math.sin(bearing), Snd.ctx.currentTime, .003);
    Snd.tone(126, .2, { bus, to: 57, v: .025 + .17 * near });
    Snd.nz(.09, 1300, { bus, v: .03 + .13 * near, del: .034 });
    Snd.tone(457, .16, { bus, v: .008 + .047 * near, del: .038 });
  }
};
