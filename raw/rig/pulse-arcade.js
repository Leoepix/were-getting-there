// Fresh profile with t2.js. Exercise the in-game controllers, not just charts.
const check = (ok, label) => { if (!ok) throw Error(label); };
TT.start();
Inn.enter('pulse', 1);
const c = Beat.cfg(), original = { tick: Beat.tickClock, play: Beat.play };
delete c.pulseMode;
c.best.lastel1 = 81;
c.tick = 0;
const choose = (selector, value) => {
  const b = document.querySelector('#msetup [data-' + selector + '="' + value + '"]');
  check(b, selector + ' ' + value); b.click();
};
function open() {
  const p = Inn.th.find(q => typeof q.t === 'string' && q.t.startsWith('Play Last train'));
  Object.assign(Game.P, { x: p.x, z: p.z, y: IY + p.y });
  Game.inter(); Game.act();
  check(document.querySelectorAll('#msetup [data-mode]').length === 4, 'four choices');
}
function point(phase, x, y) {
  const scale = Math.min(innerWidth / VW, innerHeight / VH);
  $('mini').dispatchEvent(new PointerEvent('pointer' + phase, {
    pointerId: 42, pointerType: 'touch', button: 0,
    clientX: innerWidth / 2 + (x - 640) * scale,
    clientY: innerHeight / 2 + (y - 360) * scale
  }));
}
let time = 0;
const sync = S => {
  S.pNow = S.pBase = performance.now();
  S.pos = S.base = time;
};
try {
  // Advance the game clock deterministically, without playing a song at high speed.
  Beat.tickClock = sync;
  Beat.play = () => {};
  open();
  check($('msetup').textContent.includes('81%') && Pulse.selected() === 'keys', 'legacy record');
  $('mno').click();
  for (const id of ['drum', 'catch', 'orbit']) {
    open(); choose('mode', id); choose('s', 'lastel'); choose('d', 1);
    check(!$('msetup').textContent.includes('81%'), 'record isolation');
    $('mgo').click();
    let S = Mini.S;
    check(S.pulseId === id && S.pulseGame && S.n.length > 30, id + ' chart');
    time = -.8; Mini.update(.016);
    const n = S.n[0];
    if (id === 'drum') {
      time = n.t; sync(S);
      const key = c.keys[n.l];
      for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { key }));
    } else if (id === 'catch') {
      point('down', n.x, 577); point('move', n.x, 577); point('up', n.x, 577);
      time = n.t + .001; Mini.update(.016);
    } else {
      time = n.t; sync(S);
      point('down', 640, 158); point('up', 640, 158);
    }
    check(S.of === 100 && S.score === 100, id + ' real input');
    Mini.quit();
    check(Snd.rhythmPaused && !S.pointers.size, id + ' pause');
    $('qk').click();
    for (let i = 0; i < 32; i++) Mini.update(.05);
    check(!S.wait && !Snd.rhythmPaused && S.of === 100, id + ' resume');
    Mini.quit(); $('qr').click();
    check(S.events.signal.aborted && Mini.S.pulseId === id, id + ' restart');
    S = Mini.S;
    for (time = 0; time < S.end + .6; time += .25) Mini.D.update(S, .25, { auto: true });
    check(S.over && S.score === 100 && S.of === S.n.length * 100, id + ' finish');
    Mini.finish();
    check($('card').textContent.includes(Pulse.modes[id].name), id + ' results');
    $('mok').click();
    check(Inn.on && Inn.k === 'pulse' && S.events.signal.aborted, id + ' back in arcade');
    const saved = JSON.parse(localStorage.getItem(CityScale.save));
    check(saved.best.pulseEl === 100 && saved.beat.best[Beat.record('lastel', 1, id)] === 100, id + ' save');
    check(saved.beat.best.lastel1 === 81 && !s85().inn.pulse.sig, 'one cabinet counts once');
  }
  open(); choose('mode', 'keys'); $('mgo').click();
  check(!Mini.S.pulseGame && !MGS.rhythm.pulse && !MGS.cypher.pulse, 'story stages still four-key');
  Mini.quit(); $('ql').click();
  check(!Snd.rhythmPaused && Game.mode === 'street' && Inn.on, 'exit during pause');
} finally {
  Beat.tickClock = original.tick;
  Beat.play = original.play;
}
return 'Passed cabinet mode selection, input, pause, restart, full charts, independent records and arcade return';
