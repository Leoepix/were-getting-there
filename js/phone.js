/* phone.js — what a phone gets: its own picture setting, full screen on its side, and a screen that stays awake */
'use strict';
const Phone = {
  on: matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900, lock: null,
  /* shadow size and buffers follow the picture setting */
  fit() { const s = Gfx.q && Gfx.q.sh || (W.quality < .5 ? 1024 : 2048), m = W.sunL.shadow; if (m.mapSize.x !== s) { m.mapSize.set(s, s); if (m.map) { m.map.dispose(); m.map = null; } } resize(); },
  /* both are only allowed from a tap, and an iPhone allows neither from a web page: there, Add to Home Screen gives full screen */
  async full() {
    const d = document, r = d.documentElement; try { if (!d.fullscreenElement && r.requestFullscreen) await r.requestFullscreen({ navigationUI: 'hide' }); if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { }
    this.wake();
  },
  async wake() { try { if (navigator.wakeLock && !document.hidden) this.lock = await navigator.wakeLock.request('screen'); } catch (e) { } }
};
{ const f = Gfx.set; Gfx.set = function (k, quiet) { f.call(this, k, quiet); if (W.r && W.sunL) Phone.fit(); }; }
if (Phone.on) {
  /* a phone starts on its own setting. One picked by hand in the pause menu (gfxA off) is left alone */
  SAVE0_EXTRA.gfx = Game.save.gfx = 'phone';
  document.body.classList.add('phone');
  { const p = $('b-p'); p.addEventListener('touchstart', e => { Game.onKey('escape'); e.preventDefault(); e.stopPropagation(); }); }
  const b = buildWorld; buildWorld = function (c) { b(c); Gfx.set('phone', 1); };
  const g = Game.begin; Game.begin = function (c) { Phone.full(); g.call(this, c); const S = this.save; if (S.gfxA && S.gfx !== 'phone' && S.gfx !== 'lite') { S.gfx = 'phone'; Gfx.set('phone', 1); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Phone.lock) Phone.wake(); });
}
/* any touch screen: a Radio button while you are in a car */
$('b-r').addEventListener('touchstart', e => { CarRadio.openMenu(); e.preventDefault(); e.stopPropagation(); });
{ const s = Game.step; Game.step = function (dt) { s.call(this, dt); const c = !!(this.veh && this.veh.type === 'car' && this.mode === 'street'); if (c !== Phone.car) document.body.classList.toggle('incar', Phone.car = c); const w = !!Mini.cur && Mini.cur === MGS.lastload; if (w !== !!Phone.wash) document.body.classList.toggle('wash', Phone.wash = w); }; }
/* iPhone: a call, Siri or the lock button stops the sound, and only a lifted finger may start it again */
addEventListener('touchend', () => { const c = Snd.ctx; if (c && c.state !== 'running' && c.state !== 'closed') { const p = c.resume(); if (p && p.catch) p.catch(() => { }); } }, { capture: true, passive: true });
/* the system can take a touch away halfway (a swipe from the edge, a notification): let go of every button */
addEventListener('touchcancel', () => { Inp.k.clear(); Inp.down = false; }, true);
/* pinching must not zoom the page: Safari ignores the setting that forbids it */
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
/* driving tips name the buttons a phone has */
{ const t = UI.toast; UI.toast = function (a, b = '', s) { if (Inp.touch && /\bW gas\b|\bE park\b/.test(b)) b = 'Left thumb: up is gas, down is brake, sideways steers. Jump is the handbrake, hold Dodge to boost, USE parks.'; t.call(this, a, b, s); }; }
