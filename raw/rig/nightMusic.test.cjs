// Run the game's scheduler against a controllable audio clock.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

function setup() {
  const UI = {}, document = {}, events = [];
  const param = () => ({
    setValueAtTime(v) { this.value = v; },
    setTargetAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { assert.ok(Number.isFinite(v)); },
    exponentialRampToValueAtTime(v) { assert.ok(v > 0); }
  });
  const node = () => ({
    gain: param(), frequency: param(), detune: param(), Q: param(),
    connect(bus) { assert.ok(bus); this.output = bus; },
    disconnect() { this.output = null; },
    start(at) { events.push({ at, freq: this.frequency.value, type: this.type }); },
    stop(at) { assert.ok(Number.isFinite(at)); }
  });
  const context = vm.createContext({ UI, document, setTimeout: f => f() });
  for (const name of ['audio', 'nightMusic']) {
    const filename = path.join(__dirname, '../../js', name + '.js');
    vm.runInContext(fs.readFileSync(filename, 'utf8'), context, { filename });
  }
  const { Snd, NightMusic } = vm.runInContext('({ Snd, NightMusic })', context);
  const ctx = Snd.ctx = { currentTime: 0, createGain: node, createBiquadFilter: node,
    createBufferSource: node, createOscillator: node };
  Snd.mus = node();
  Snd.quiet = true;
  Snd.next = 0;
  function advance(seconds) {
    const end = ctx.currentTime + seconds;
    while (ctx.currentTime < end) { ctx.currentTime += .04; Snd.seq(); }
  }
  return { Snd, NightMusic, UI, document, ctx, events, advance };
}

test('both sets own one music bus and release it on a switch or exit', () => {
  const { Snd, NightMusic, UI, document, ctx, events, advance } = setup();
  const state = { phase: 0, pads: [{}, {}, {}] };
  NightMusic.start('leor', state);
  const first = Snd.score.bus;
  assert.equal(first.output, Snd.mus);
  advance(1);
  assert.ok(events.length > 0);
  UI.open = 'card';
  const count = events.length;
  advance(2);
  assert.equal(first.gain.value, 0);
  assert.equal(events.length, count);
  UI.open = null;
  advance(.5);
  assert.ok(events.length > count);
  NightMusic.start('cj', state);
  assert.equal(first.output, null);
  const second = Snd.score.bus;
  assert.equal(second.output, Snd.mus);
  document.hidden = true;
  advance(.3);
  assert.equal(second.gain.value, 0);
  document.hidden = false;
  events.length = 0;
  ctx.currentTime += 15;
  Snd.seq();
  assert.ok(events.length < 20 && events.every(e => e.at >= ctx.currentTime));
  NightMusic.stop();
  assert.equal(second.output, null);
  assert.equal(Snd.score, null);
  Snd.ctx = null;
  NightMusic.start('leor', state);
  assert.equal(Snd.score, null);
});

test('each live CJ channel contributes a distinct part and the final cut starts a new riff', () => {
  function pattern(spent) {
    const { NightMusic, events, advance } = setup();
    const pads = [0, 1, 2].map(i => ({state: spent.includes(i) ? 'spent' : 'target'}));
    NightMusic.start('cj', {phase: 1, shield: spent.length === 3 ? '' : 'mix', pads});
    advance(1.45);
    return events.map(e => e.freq);
  }
  const full = pattern([]), cuts = [0, 1, 2].map(i => pattern([i]));
  for (const part of cuts) assert.ok(part.length < full.length);
  assert.equal(new Set(cuts.map(JSON.stringify)).size, 3);
  assert.ok(pattern([0, 1, 2]).some(f => f && !full.includes(f)));
});

test('the shift leaves space for the countdown, warnings, SPIN, GO, mute and results', () => {
  const { NightMusic, events, advance, Snd } = setup();
  const S = { t: 0, done: 0, left: 100 };
  NightMusic.start('laundry', S);
  const level = Snd.score.bus.gain;
  advance(2);
  assert.equal(events.length, 0);
  S.t = 1;
  advance(2);
  assert.ok(events.length);
  const n = events.length;
  for (const phase of ['warn', 'still', '']) {
    S.phase = phase; S.release = phase ? 0 : .85;
    advance(.8);
    assert.equal(level.value, 0);
    assert.equal(events.length, n);
  }
  S.release = 0;
  S.carry = true;
  advance(1);
  assert.ok(events.length > n);
  Snd.musicVol = 0;
  advance(.1);
  assert.equal(level.value, 0);
  Snd.musicVol = 1;
  S.over = 1.25;
  advance(.5);
  assert.equal(level.value, 0);
});
