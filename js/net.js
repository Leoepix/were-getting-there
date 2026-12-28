/* net.js — playing together: joins a room on the server (server/server.js) and shows the other players in it.
   Only where you are is shared. Stamps, money, missions and traffic stay your own. */
'use strict';
const Net = {
  ws: null, id: 0, room: '', a: new Map(), t: 0, tries: 0, want: null, say: '',
  mem: (() => { try { return JSON.parse(localStorage.getItem('wgt-net')) || {}; } catch (e) { return {}; } })(),
  url(s) { s = (s || '').trim(); if (!s) return location.protocol.replace('http', 'ws') + '//' + location.host + '/play'; if (!/^\w+:\/\//.test(s)) s = (location.protocol === 'https:' ? 'wss://' : 'ws://') + s; return s.replace(/^http/, 'ws').replace(/\/+$/, '') + (/\/play$/.test(s) ? '' : '/play'); },
  join(o) {
    this.leave(); this.want = this.mem = o; try { localStorage.setItem('wgt-net', JSON.stringify(o)); } catch (e) { } this.say = 'Connecting…'; let w; try { w = new WebSocket(this.url(o.server)); } catch (e) { this.say = 'That server address doesn’t work.'; this.want = null; this.show(); return; } this.ws = w;
    w.onopen = () => w.send(JSON.stringify({ t: 'join', room: o.room, name: o.name, look: Game.save.look || 0 }));
    w.onmessage = e => { if (this.ws !== w) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'hi') { this.id = m.id; this.room = m.room; this.tries = 0; this.say = ''; UI.toast('You’re online', 'Room: ' + m.room); this.show(); } else if (m.t === 'no') { this.want = null; this.say = m.why; this.show(); w.close(); } else if (m.t === 's') this.hear(m.a); };
    w.onclose = () => { if (this.ws !== w) return; const was = this.id; this.ws = null; this.id = 0; this.clear(); if (!this.want) return; if (was) UI.toast('Connection lost', 'Trying again.'); this.say = 'Can’t reach the server. Trying again.'; this.show(); const q = this.want; setTimeout(() => { if (this.want === q && !this.ws) this.join(q); }, Math.min(15000, 1500 * 2 ** this.tries++)); };
    this.show();
  },
  leave() { this.want = null; const w = this.ws; this.ws = null; this.id = 0; this.say = ''; if (w) w.close(); this.clear(); },
  clear() { for (const q of this.a.values()) this.drop(q); this.a.clear(); },
  drop(q) { this.strip(q); q.tag.remove(); },
  strip(q) { if (!q.m) return; q.m.removeFromParent(); if (q.own) q.m.geometry.dispose(); if (q.m.dispose) q.m.dispose(); q.m = null; },
  hear(a) {
    const on = new Set(); for (const [id, n, look, k, c, x, y, z, yaw, v] of a) { if (id === this.id) continue; on.add(id); let q = this.a.get(id); if (!q) { q = { x, y, z, yaw, tag: document.createElement('div') }; q.tag.className = 'nettag'; q.tag.textContent = n; document.body.append(q.tag); this.a.set(id, q); UI.toast(n + ' is here'); } if (q.m && (q.k !== k || q.c !== c)) this.strip(q); Object.assign(q, { n, look, k, c, v, to: [x, y, z, yaw] }); }
    for (const [id, q] of this.a) if (!on.has(id)) { UI.toast(q.n + ' left'); this.drop(q); this.a.delete(id); }
  },
  /* a car or bike they drive, or the person themselves, walking with the crowd's own legs */
  make(q) {
    if (MOTORS[q.k]) { q.m = motorMesh(q.k, q.c || undefined); q.own = 0; } else { const g = fuse(personParts({ ...(LOOKS[q.look] || LOOKS[0]), h: 1, long: true, shorts: false }, false), { limb: 1, shared: false }); g.setAttribute('aPh', q.ph = new T3.InstancedBufferAttribute(new Float32Array([0, 0, 1]), 3)); q.m = new T3.InstancedMesh(g, MAT.walk, 1); q.m.setMatrixAt(0, new T3.Matrix4()); q.m.frustumCulled = false; q.m.castShadow = true; q.own = 1; }
    W.scene.add(q.m);
  },
  me() { const G = Game, v = G.veh; if (v && G.mode === 'street') { const p = v.m ? v.m.position : G.P; return { k: v.mot || (v.type === 'car' ? Object.keys(MOTORS).find(k => !MOTORS[k].ride) : ''), c: v.col || '', p: [p.x, p.y, p.z, v.m ? v.m.rotation.y : G.P.yaw, v.v || 0] }; } if (G.mode === 'street') return { k: '', p: [G.P.x, G.P.y, G.P.z, G.P.yaw, this.sp || 0] }; const p = W.cam.getWorldPosition(V3()); return { k: '', p: [p.x, p.y - 1.62, p.z, G.P.yaw, 0] }; },
  tick(dt) {
    if (!this.id) return; this.t -= dt; if (this.t <= 0 && this.ws && this.ws.readyState === 1 && Game.mode !== 'title') { this.t = .1; const m = this.me(), l = this.lp; if (l) this.sp = Math.min(9, Math.hypot(m.p[0] - l[0], m.p[2] - l[2]) / .1); this.lp = m.p; this.ws.send(JSON.stringify({ t: 'p', ...m })); }
    const cam = W.cam.getWorldPosition(V3()), hide = Game.mode === 'mini' || Game.mode === 'title' || !!UI.open;
    for (const q of this.a.values()) {
      const [x, y, z, yaw] = q.to, far = Math.hypot(x - q.x, z - q.z) > 40, k = far ? 1 : 1 - Math.exp(-dt * 9); q.x += (x - q.x) * k; q.y += (y - q.y) * k; q.z += (z - q.z) * k; q.yaw += Math.atan2(Math.sin(yaw - q.yaw), Math.cos(yaw - q.yaw)) * k; const d = Math.hypot(q.x - cam.x, q.y - cam.y, q.z - cam.z);
      if (d < 420 && !q.m) this.make(q); if (q.m) { q.m.visible = d < 420; const car = !q.own; q.m.position.set(q.x, q.y, q.z); q.m.rotation.y = q.yaw + (car ? 0 : Math.PI); if (!car) { q.ph.setXYZ(0, 0, q.v > .4 ? Math.min(1, .35 + q.v * .12) : 0, 1); q.ph.needsUpdate = true; } }
      const p = V3(q.x, q.y + 2.15, q.z).project(W.cam), see = !hide && d < 260 && p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1; q.tag.style.display = see ? 'block' : 'none'; if (see) q.tag.style.transform = `translate(${(p.x * .5 + .5) * innerWidth}px,${(.5 - p.y * .5) * innerHeight}px) translate(-50%,-100%)`;
    }
  },
  show() { const e = $('net-say'); if (!e) return; e.textContent = this.id ? `Online in “${this.room}” with ${this.a.size} other${this.a.size === 1 ? '' : 's'}.` : this.say || 'Everyone who types the same room name meets in the same city.'; $('net-go').textContent = this.want ? 'Leave' : 'Join'; }
};
/* Open to Wi-Fi: server/server.js --local answers /lan for the player at the computer, who can open and close the game to phones.
   A phone that comes in that way is told the room, and joins it when its game starts. */
const Lan = {
  o: null, bad: false, busy: false, auto: null, home: location.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname),
  async ask(body) { const r = await fetch('/lan', body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-wgt': 'lan' }, body: JSON.stringify(body) } : { cache: 'no-store' }); if (!r.ok) throw Error(r.status); return r.json(); },
  async look() { try { this.o = await this.ask(); this.bad = false; } catch (e) { this.o = null; this.bad = true; } this.show(); },
  async set(open) {
    if (this.busy) return; this.busy = true; this.show(); const room = Net.id && !Net.want.server ? Net.room : ($('net-r') || {}).value || Net.mem.room || '', name = ($('net-n') || {}).value || Net.mem.name || '';
    try { this.o = await this.ask({ open, room }); if (open && !(Net.id && !Net.want.server && Net.room === this.o.room)) Net.join({ name, room: this.o.room, server: '' }); if (open && $('net-r')) { $('net-r').value = this.o.room; $('net-s').value = ''; } if (!open) { Net.leave(); Net.show(); } } catch (e) { UI.toast('That didn’t work', 'Is the black window still open?'); }
    this.busy = false; this.show();
  },
  show() {
    const e = $('lan'), o = this.o; if (!e) return; if (!this.home || !o && !this.bad) { e.innerHTML = ''; return; }
    if (!o) { e.innerHTML = '<p>To let phones on your Wi-Fi join, start the game with PLAY.bat. On a Mac or Linux, see the README.</p>'; return; }
    const [a, ...more] = o.urls, plain = u => u.replace('http://', ''); let h = '';
    if (o.open) h = a ? `<div class="lanbox"><svg viewBox="0 0 ${o.qr.n} ${o.qr.n}" role="img" aria-label="Code for the phone’s camera"><path fill="#fff" d="M0 0h${o.qr.n}v${o.qr.n}H0z"/><path d="${o.qr.d}"/></svg><div><b>${a}</b><p>On a phone on the same Wi-Fi, scan this with the camera or type the address into Safari.</p>${more.length ? `<p>If that doesn’t open, try ${more.map(plain).join(' or ')}.</p>` : ''}<p>If Windows asks, allow private networks.</p></div></div>` : '<p>This computer isn’t on a network. Connect it to your Wi-Fi first.</p>';
    if (!o.always) h += `<button id="lan-go"${this.busy ? ' disabled' : ''}>${this.busy ? 'One moment…' : o.open ? 'Stop hosting' : 'Open to Wi-Fi'}</button>`; if (!o.open) h += '<p>Lets phones and computers on your Wi-Fi join this game.</p>'; e.innerHTML = h; if ($('lan-go')) $('lan-go').onclick = () => this.set(!o.open);
  }
};
if (location.protocol === 'http:' && !Lan.home) Lan.ask().then(o => { if (o.join) Lan.auto = o.join; }).catch(() => { });
{ const s = Game.step; Game.step = function (dt) { s.call(this, dt); Net.tick(dt); if (Lan.auto && this.mode !== 'title' && !UI.open) { const room = Lan.auto; Lan.auto = null; if (!Net.want) Net.join({ name: Net.mem.name || '', room, server: '' }); } }; }
{
  const p = UI.pause; UI.pause = function () {
    const was = this.open; p.call(this); const row = document.querySelector('#card .row'); if (was || !row || !$('p-go')) return; const o = Net.mem;
    row.insertAdjacentHTML('afterend', `<div class="net"><h3>Play with friends</h3><div id="lan"></div><label>Your name<input id="net-n" maxlength="16"></label><label>Room<input id="net-r" maxlength="24" placeholder="philly"></label><label>Server<input id="net-s" placeholder="this one" autocapitalize="off" autocorrect="off"></label><button id="net-go">Join</button><p id="net-say"></p></div>`);
    $('net-n').value = o.name || ''; $('net-r').value = o.room || ''; $('net-s').value = o.server || ''; $('net-go').onclick = () => { if (Net.want) { Net.leave(); Net.show(); } else Net.join({ name: $('net-n').value, room: $('net-r').value, server: $('net-s').value }); }; Net.show(); if (Lan.home) { Lan.show(); Lan.look(); }
  };
}
