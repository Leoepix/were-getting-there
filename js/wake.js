/* wake.js: coming back after the computer slept. A laptop that goes to sleep may take the graphics card away from the page (a lost WebGL context) and
   stop its sound. Wake pauses and saves when that happens, puts back what only ever lived on the card once it returns, and offers a reload when it
   doesn't. Run node --test raw/rig/wake.test.cjs. */
'use strict';
const Wake = {
  lost: 0, bad: 0, GAP: 4000, PATIENCE: 6000,
  store() { try { if (Game.mode !== 'title' && !Game.noSave) Game.store(); } catch (e) { console.error(e); } },
  panel(title, text) {
    let el = $('wake'); if (!title) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'wake'; el.setAttribute('role', 'alertdialog'); document.body.append(el); }
    el.innerHTML = `<div><h2>${title}</h2><p>${text}</p><button class="big" id="wake-go">Reload the game</button></div>`; Inp.unlock();
    $('wake-go').onclick = () => { this.store(); location.reload(); };
  },
  gone(e) {
    e?.preventDefault?.(); if (this.lost) return; this.lost = performance.now() || 1; this.store();
    if (Game.playing() && !UI.fading) UI.pause();
  },
  back() {
    this.lost = 0; this.panel();
    try {
      /* the light of the sky is drawn on the card, so it has to be drawn again */
      if (Gfx.pm) { Gfx.pm = new T3.PMREMGenerator(W.r); Gfx.eIn = Gfx.eOut = Gfx.eRT = null; Gfx.env(true); }
      if (W.sunL.shadow.map) { W.sunL.shadow.map.dispose(); W.sunL.shadow.map = null; } W.shNow = 1; resize();
    } catch (e) { console.error(e); }
    this.fresh();
  },
  /* nothing measured or pressed before the sleep counts any more */
  fresh() {
    if (Game.q) { Game.q.a = 16; Game.q.n = 0; }
    Inp.k.clear(); Inp.flush(); Inp.down = Inp.rdown = false; Inp.fails = 0; Inp.locked = document.pointerLockElement === Inp.cv; if (!Inp.touch) Inp.noLock = false;
    const c = Snd.ctx; if (c && !Snd.rhythmPaused && c.state !== 'running' && c.state !== 'closed') c.resume()?.catch?.(() => { });
  },
  /* called for every picture. False: there is nothing to draw on. */
  frame(now, last) {
    if (last && now - last > this.GAP) this.fresh();
    if (!this.lost) return true;
    if (!document.hidden && now - this.lost > this.PATIENCE) { if (!$('wake')) this.panel('The graphics didn’t wake up', 'Your computer switched them off while it slept. Your ride is saved.'); }
    else if (document.hidden) this.lost = now; // no waiting for it while nobody looks
    return false;
  },
  /* One bad moment must not freeze the picture: it is noted, and the next picture still comes. */
  run(f) {
    try { f(); this.bad = 0; } catch (e) { if (++this.bad === 1 || this.bad % 300 === 0) console.error(e); if (this.bad === 180) { this.store(); this.panel('Something got stuck', 'Your ride is saved. Reload to carry on.'); } }
  },
  init(cv) { cv.addEventListener('webglcontextlost', e => this.gone(e)); cv.addEventListener('webglcontextrestored', () => this.back()); }
};
