/* voice9.js: recorded voices. js/voicelines.js lists the written lines that have a recording in audio/voice, by a short sum of their words.
   Nothing else needs to know: whatever shows a line (Snd.say, the radio, a talk box, somebody on the street) plays its recording if there is one.
   Change a line's words and it simply goes quiet until it is recorded again; raw/voice/README.md says how. */
'use strict';
const Voice = {
  buf: new Map(), src: null, n: 0, until: 0,
  /* letters and digits only, without the stage directions between asterisks; the same sum as in raw/voice/cut.py */
  key(t) { let h = 0x811c9dc5; for (const c of t.replace(/\*[^*]*\*/g, ' ').toLowerCase().replace(/[^a-z0-9]/g, '')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); },
  of(t) { return typeof VOICED !== 'undefined' && t ? VOICED[this.key(t)] : null; },
  /* seconds, or 0 when it would not be heard */
  dur(t) { const v = Snd.voice && Snd.ctx && this.of(t); return v ? v[1] : 0; },
  get busy() { return performance.now() < this.until; },
  load(t) {
    const k = this.key(t); let p = this.buf.get(k); if (p) return p;
    p = fetch('audio/voice/' + k + '.mp3').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => Snd.ctx.decodeAudioData(b)); p.catch(() => this.buf.delete(k));
    this.buf.set(k, p); if (this.buf.size > 40) this.buf.delete(this.buf.keys().next().value); return p;
  },
  play(t) {
    const d = this.dur(t); if (!d) return 0; this.stop(); const n = this.n; this.until = performance.now() + d * 1000 + 250; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { }
    this.load(t).then(b => { if (n !== this.n || !Snd.voice) return; const c = Snd.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = Math.min(1.3, Snd.sfxVol * 1.35); s.connect(g); g.connect(Snd.master); s.onended = () => { if (n === this.n) { this.src = null; this.until = 0; } }; s.start(); this.src = s; this.until = performance.now() + b.duration * 1000 + 150; }).catch(() => { if (n === this.n) this.until = 0; });
    return d;
  },
  stop() { this.n++; this.until = 0; if (this.src) { try { this.src.stop(); } catch (e) { } this.src = null; } }
};
/* announcements and the old browser voice: a recording comes first, and nobody talks over one */
{ const f = Snd.say; Snd.say = function (t, o) { if (Voice.play(t) || Voice.busy) return; f.call(this, t, o); }; }
{ const f = Radio.next; Radio.next = function () { f.call(this); if (this.cur) { const d = Voice.dur(this.txt); if (d) this.t = d + .5; } }; const g = Radio.stop; Radio.stop = function () { if (this.cur) Voice.stop(); g.call(this); }; }
{ const f = UI.say; UI.say = function (who, t) { f.call(this, who, t); if (t) { const d = Voice.play(t); if (d) this.sayT = Math.max(this.sayT, d + .5); } }; }
{ const f = Talk.next, g = Talk.end; Talk.next = function () { const t = this.l[0]; f.call(this); if (t && !Voice.play(t)) Voice.stop(); }; Talk.end = function (q) { Voice.stop(); g.call(this, q); }; }
/* on the street the voice should fit the person: another line from the same pool if this one was read by somebody else */
{ const f = Game.talk, G = Game; Game.talk = function (m, line) {
  if (!m && G.P) { let b = null, bd = 3; for (const q of Peds.a) if (q.r) { const d = Math.hypot(q.x - G.P.x, q.z - G.P.z); if (d < bd) { bd = d; b = q; } } const w = b && Peds.w[b.v]; if (w && w.b) { const s = w.b === 'f' ? 'f' : 'm', no = t => { const v = Voice.of(t); return v && v[0] !== s; }; if (no(line)) { const L = [...SAY, ...STREETSAY].filter(t => !no(t)); if (L.length) line = pick(L); } } }
  return f.call(this, m, line);
}; }
