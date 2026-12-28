// Run on a fresh rig page. Measure CPU simulation only, without drawing the
// frame or waiting on GPU readback. Log boundaries for virtual-clock browsers.
Game.hold = true;
const originalRandom = Math.random, rng = new RNG(748);
const samples = [], frames = 600;
try {
  Math.random = () => rng.f();
  TT.start();
  const spots = [
    ['City Hall', () => TT.geo(39.9519, -75.1652, .3, .45)],
    ['Havertown', () => TT.geo(39.9805, -75.3010, 0, .45)],
    ['El at Berks', () => TT.ride('L', LN.L.S('Berks') + 40, 1, 0, 0, -6, .45)]
  ];
  for (const [name, arrive] of spots) {
    arrive();
    for (let i = 0; i < 90; i++) Game.step(1 / 60);
    const durations = [];
    console.log('simulation begin ' + name);
    const start = performance.now();
    for (let i = 0; i < frames; i++) {
      const t = performance.now();
      Game.step(1 / 60);
      durations.push(performance.now() - t);
    }
    const elapsed = performance.now() - start;
    console.log('simulation end ' + name);
    if (UI.open || !Game.playing()) throw Error('Interrupted sample at ' + name);
    durations.sort((a, b) => a - b);
    samples.push({ name, frames, mode: Game.mode, chunks: W.chunks.size,
      meanMs: elapsed ? elapsed / frames : null, p95Ms: elapsed ? durations[Math.floor(frames * .95)] : null });
  }
} finally {
  Math.random = originalRandom;
}
return samples;
