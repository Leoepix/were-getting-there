/* thumbs.js, after phone.js: what a touch screen shows. The buttons keep the
   ids and listeners of ui.js; this file decides which of them matter right now,
   what they are called and where the rest went.
   - One wide button (b-e) carries the words of the E prompt: "Board the train",
     "Talk", "Take the car". There is none when there is nothing to do.
   - The big one (b-a) is your weapon, with its ammo. Hold it, and the same thumb
     looks around. In a car it is the boost.
   - Jump is the handbrake in a car, Dodge is there in a fight, Aim and Swap with
     a gun, Ice when you are hurt and have some, Boo when it is full.
   - Everything else is behind Menu, top right. */
'use strict';
const Thumbs = {
  tray: null, drag: null, seen: {},
  /* What to show. Kept free of the page, so it can be tested: s is the state, the answer maps a button to its words. */
  plan(s) {
    if (!s.on) return {};
    const o = {};
    if (s.steal) return { 'b-e': s.steal };
    if (s.photo) return { 'b-a': 'Shoot', 'b-c': 'Put away' };
    if (s.prompt) o['b-e'] = s.prompt;
    if (s.mini) return { 'b-a': 'Go', 'b-e': 'Use', 'b-j': 'Jump', 'b-x': 'Dodge' };
    if (s.passenger) return o;
    if (s.cab) { o['b-f'] = 'Faster'; return o; }
    if (s.car) { if (s.car === 'motor') o['b-x'] = 'Boost'; o['b-j'] = s.car === 'bus' ? 'Brake' : s.car === 'pedal' ? 'Hop' : 'Brake'; return o; }
    o['b-a'] = s.gun ? 'Fire' : s.fight ? 'Hit' : s.weapon || 'Hit';
    if (s.gun) o['b-d'] = 'Aim'; else if (s.fight) o['b-d'] = 'Block';
    if (s.gun || s.fight) o['b-w'] = 'Swap';
    if (s.train && !s.fight) { o['b-f'] = 'Faster'; return o; }
    o['b-j'] = 'Jump';
    if (s.fight || s.chased || s.under) o['b-x'] = 'Dodge';
    if (s.hurt && s.ice) o['b-q'] = 'Ice ' + s.ice;
    if (s.fight && s.boo) o['b-b'] = 'Boo';
    if (s.ride && !s.fight && !s.prompt) o['b-f'] = s.ride;
    return o;
  },
  state() {
    const G = Game, S = G.save, v = G.veh, w = G.arms()[G.wpn], under = Under(), fight = !!(Combat.on || Final.on), mini = G.mode === 'mini';
    return {
      on: !UI.open && !UI.fading && !G.down && (G.playing() || mini && !!Mini.cur && !!Mini.D.lock && !Mini.cur.touch), mini, photo: !!G.cam,
      steal: Steal.w && !(v && Steal.w.st === 'tug') ? 'Tap in time' : '', prompt: mini ? '' : (+UI._o > .05 && UI._p) || '', passenger: !!(typeof RoomPlay !== 'undefined' && RoomPlay.driver), cab: !!Cab.on,
      car: v ? v.type === 'car' ? 'motor' : v.type === 'bus' ? 'bus' : 'pedal' : '', gun: !!GUN[w], weapon: w ? Loadout.name(w) : '', fight, chased: Heat.n > 0 || typeof Knife !== 'undefined' && !!Knife.live?.(), under: !!under,
      train: G.mode === 'train', hurt: S.hp < G.maxHp() * .85, ice: Math.floor(S.ice), boo: G.boo >= 100,
      ride: G.mode === 'street' && !under && !Home.in ? S.garage.length ? 'My car' : S.items.bike ? 'My bike' : '' : ''
    };
  },
  /* the page behind Menu: what you need now and then, not in a fight */
  list() {
    const G = Game, a = [['Pause', () => G.onKey('escape')], ['Map', () => G.onKey('m')], ['Phone', () => G.onKey('y')], ['Weapons', () => Loadout.open()], ['Photo', () => G.onKey('c')], ['Camera view', () => G.onKey('v')]];
    if (G.veh && G.veh.type === 'car') a.splice(3, 2, ['Radio', () => CarRadio.openMenu()], ['Horn', () => this.hold('h', 350)]);
    else { const w = G.arms()[G.wpn]; if (GUN[w]) a.push(['Reload', () => G.onKey('r')]); a.push(['Music', () => G.onKey('k')]); }
    if (G.mode === 'train' && !Cab.on) a.push(['Nap', () => G.onKey('n')]);
    if (G.mode === 'street' && !G.veh && (G.save.items.bike || G.save.garage.length)) { if (G.save.items.bike && G.save.garage.length) a.push(['Bike', () => G.onKey('g')]); if (G.save.garage.length) a.push(['My cars', () => Motor.pick()]); }
    if (document.body.classList.contains('chat-ready')) a.push(['Chat', () => $('chat-button').click()]);
    return a;
  },
  hold(k, ms) { Inp.k.add(k); setTimeout(() => Inp.k.delete(k), ms); },
  open(v = this.tray.hidden) {
    this.tray.hidden = !v; $('b-more').setAttribute('aria-expanded', String(v)); if (!v) return; this.tray.replaceChildren();
    for (const [n, f] of this.list()) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { this.open(false); f(); }; this.tray.append(b); }
  },
  draw() {
    const on = Inp.touch, s = on ? this.state() : { on: 0 }, o = this.plan(s), B = document.body.classList;
    for (const id of ['b-a', 'b-e', 'b-q', 'b-j', 'b-c', 'b-x', 'b-b', 'b-f', 'b-d', 'b-w']) {
      const b = $(id), t = o[id] || ''; if (this.seen[id] === t && id !== 'b-a') continue;
      // A thumb still on a button that goes away must not leave its key pressed.
      if (!t && this.seen[id]) b.dispatchEvent(new Event('touchcancel'));
      this.seen[id] = t; b.hidden = !t; if (!t) continue;
      if (id !== 'b-a') b.textContent = t;
      else { const w = Game.arms()[Game.wpn], ic = s.photo || s.mini || !w ? '' : Loadout.icon(w), am = ic && GUN[w] ? Loadout.ammo(w).replace(/ \/ .*/, '') : ''; const h = ic ? `${ic}<small>${esc(am || t)}</small>` : esc(t); if (b.was !== h) { b.was = h; b.innerHTML = h; b.setAttribute('aria-label', t); } b.classList.toggle('empty', !!GUN[w] && !Game.save.mag[w] && !Game.save.ammo[w]); }
    }
    $('b-more').hidden = !s.on || s.mini; if ((!s.on || s.fight) && this.tray && !this.tray.hidden && !s.on) this.open(false);
    B.toggle('thumbs', !!on); B.toggle('cabin', !!s.cab);
  },
  init() {
    const tb = $('tb'), mk = (id, t, into) => { const b = document.createElement('button'); b.id = id; b.textContent = t; into.append(b); return b; };
    const aim = mk('b-d', 'Aim', tb), more = mk('b-more', 'Menu', document.body); more.setAttribute('aria-haspopup', 'true');
    this.tray = document.createElement('div'); this.tray.id = 'tray'; this.tray.hidden = true; document.body.append(this.tray);
    for (const b of tb.children) b.hidden = true; more.hidden = true;
    more.addEventListener('touchstart', e => { this.open(); e.preventDefault(); e.stopPropagation(); }); more.addEventListener('click', () => this.open());
    addEventListener('touchstart', e => { if (!this.tray.hidden && !e.target.closest('#tray,#b-more')) this.open(false); }, { passive: true });
    // Aim stays on until it is tapped again; Block lasts as long as the thumb does.
    aim.addEventListener('touchstart', e => { Inp.rdown = this.seen['b-d'] === 'Aim' ? !Inp.rdown : true; aim.classList.toggle('on', Inp.rdown); e.preventDefault(); e.stopPropagation(); });
    const off = e => { if (this.seen['b-d'] !== 'Aim' || e.type === 'touchcancel') { Inp.rdown = false; aim.classList.remove('on'); } }; aim.addEventListener('touchend', off); aim.addEventListener('touchcancel', off);
    // The thumb that fires also looks.
    const a = $('b-a'); a.addEventListener('touchstart', e => { const t = e.changedTouches[0]; this.drag = { id: t.identifier, x: t.clientX, y: t.clientY }; });
    a.addEventListener('touchmove', e => { const d = this.drag; if (d) for (const t of e.changedTouches) if (t.identifier === d.id) { Inp.dx += (t.clientX - d.x) * 2.4; Inp.dy += (t.clientY - d.y) * 2; d.x = t.clientX; d.y = t.clientY; } e.preventDefault(); e.stopPropagation(); });
    for (const n of ['touchend', 'touchcancel']) a.addEventListener(n, () => this.drag = null);
  }
};
Thumbs.init();
{ const s = Game.step; let n = 0; Game.step = function (dt) { s.call(this, dt); if ((n = (n + 1) % 4) === 0) Thumbs.draw(); }; }
/* Words elsewhere name the buttons a thumb has. */
{ const t = UI.toast; UI.toast = function (a, b = '', s) { if (Inp.touch && typeof b === 'string') b = b.replace(/Tap (Radio|Chat)\b/, 'Tap Menu, then $1'); t.call(this, a, b, s); }; }
