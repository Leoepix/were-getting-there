// Fresh, disposable rig profile only. Requires raw/t2.js.
const check = (ok, label) => { if (!ok) throw Error(label); };
Game.hold = true;
localStorage.setItem(CityScale.save, '{');
readRide(); showRides();
check(!Game.saved && $('ride-warning').textContent, 'damaged save warning');
localStorage.setItem(CityScale.save, JSON.stringify({ v: 1, cash: 37, stats: { rides: 0, time: 85 } }));
readRide(); showRides();
check($('go2').style.display === '' && $('ride-time').textContent === '1m', 'pre-stamp resume');
$('go').click();
check(!$('cancel-ride').hidden && Game.mode === 'title', 'replace confirmation');
$('cancel-ride').click();
check($('cancel-ride').hidden && JSON.parse(localStorage.getItem(CityScale.save)).cash === 37, 'cancel keeps save');
UI.fade = f => f();
$('go2').click();
check(Game.save.cash === 37 && Game.mode === 'platform', 'legacy continue');
TT.at(0, 0);
const before = Storage.prototype.setItem;
try {
  Storage.prototype.setItem = () => { throw Error('quota'); };
  Game.store(); Game.store();
  check(Game.saveFailed && $('toasts').textContent.includes('could not be saved'), 'storage error');
} finally { Storage.prototype.setItem = before; }
Game.store();
check(!Game.saveFailed, 'storage recovery');

// Compare nearby surface and shared-tunnel data with the original searches.
let count = 0;
for (const l of Object.values(LN)) {
  if (l.kind === 'bus') continue;
  for (let i = 0; i < l.n; i += 307) {
    const x = l.X[i] - 3.5, z = l.Z[i] + 2.1;
    let best = -1, limit = 81;
    for (let n = 0; n < l.n; n += 3) {
      const d = (l.X[n] - x) ** 2 + (l.Z[n] - z) ** 2;
      if (d < limit) { best = n * DS; limit = d; }
    }
    check(onLine(l, x, z) === best, 'shared track ' + l.id);
    const keys = new Set();
    for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) {
      if (a * a + b * b > 40) continue;
      for (const q of TRK.get(skey(x + a * 64, z + b * 64)) || []) {
        const k = Math.floor(q[3] / CH);
        if (k >= -1) keys.add(q[2] + '_' + k);
      }
    }
    check([...keys].join() === TrackView.surface({ x, z }).map(q => q.key).join(), 'surface ' + l.id);
    count++;
  }
}
let cleared = 0;
const dispose = () => cleared++;
Post.main.addEventListener('dispose', dispose);
resize(); resize();
Post.main.removeEventListener('dispose', dispose);
check(!cleared, 'same-size buffer retained');
const frame = renderFrame;
let draws = 0;
try {
  renderFrame = () => draws++;
  TT.mini('hoagie', .2);
  Game.draw(); Mini.quit(); Game.draw();
  check(!draws && UI.open, 'covered and paused 2D game');
  $('ql').click(); Game.draw();
  check(draws === 1, 'back in world');
  TT.mini('steps', .2); Game.draw();
  check(draws === 2, '3D minigame still renders');
  Mini.quit(); $('ql').click();
} finally { renderFrame = frame; }
TT.ride('L', LN.L.S('Berks') + 40, 1, 0, 0, -6, .45);
for (let i = 0; i < 75; i++) Game.step(1 / 60);
return 'Passed saves, ' + count + ' rail locations, resize, 2D/3D draw and return to train';
