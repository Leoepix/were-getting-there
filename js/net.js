/* net.js — playing together: joins a room on the server (server/server.js) and shows the other players in it.
   Street events use room-play.js when supported. Each player keeps their own save. */
'use strict';
const Net = {
  metric: typeof CityScale !== 'undefined' && !!CityScale.metric,
  ws: null, id: 0, room: '', a: new Map(), t: 0, elapsed: 0, tries: 0, want: null, say: '',
  mem: (() => { try { return JSON.parse(localStorage.getItem('wgt-net')) || {}; } catch (e) { return {}; } })(),
  roster: new Map(), name: '', modern: false,
  /* In a room one player's game runs the people and cars of a street, and everything that goes on there. True for the others near them, who are shown copies. */
  skew: 0, skewed: false,
  /* seconds on a clock everybody in the room shares, or just ours */
  time(t = U.time.value) { return this.id && this.skewed ? t + this.skew : t; },
  get guest() { return !!this.id && this.world && (RoomCrowd.roster.size > 0 || !!RoomTraffic.local); },
  url(value) {
    const s = (value || '').trim();
    if (!s) return location.protocol.replace('http', 'ws') + '//' + location.host + '/play';
    const scheme = location.protocol === 'https:' ? 'wss://' : 'ws://';
    const u = new URL(/^\w+:\/\//.test(s) ? s : scheme + s);
    if (!/^(?:https?|wss?):$/.test(u.protocol) || u.username || u.password) throw Error('Server address');
    u.protocol = u.protocol.replace('http', 'ws');
    if (/^(?:(?:\d{1,3}\.){3}\d{1,3}|localhost)(?=[/?#]|$)/i.test(s)) u.port = '8123';
    u.hash = ''; u.search = '';
    u.pathname = u.pathname.replace(/\/(?:index\.html|play)?\/*$/i, '') + '/play';
    return u.href;
  },
  remember(o) {
    this.mem = o;
    try { localStorage.setItem('wgt-net', JSON.stringify(o)); } catch (e) { }
  },
  send(m) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    this.ws.send(JSON.stringify(m)); return true;
  },
  // Skip replaceable samples while the link drains. One-off actions such
  // as boarding, object damage and chat still go through the regular send.
  congested() { return this.ws?.bufferedAmount >= 16384; },
  join(o, retry = false) {
    if (!retry) { this.leave(); this.tries = 0; }
    this.want = o; this.remember(o); this.say = 'Connecting…';
    let w;
    try { w = new WebSocket(this.url(o.server)); }
    catch (e) { this.say = 'Check the server address and port.'; this.want = null; this.show(); return; }
    this.ws = w;
    w.onopen = () => {
      if (this.ws === w) this.send({ t: 'join', world: 1, ...(this.metric ? {scale:1} : {}), room: o.room, name: o.name, look: Game.save.look || 0 });
    };
    w.onmessage = e => {
      if (this.ws !== w) return;
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hi') {
        // A legacy server ignores unknown join fields. Never send a metric pose to it.
        if ((m.scale ?? 0) !== Number(this.metric)) {
          this.want = null; this.say = 'Different map scale. Use a matching server and room.';
          this.show(); w.close(); return;
        }
        this.id = m.id; this.room = m.room; this.tries = 0; this.say = '';
        this.name = m.name || o.name || 'Rider ' + m.id;
        this.world = m.world === 1 && typeof RoomPlay !== 'undefined';
        this.modern = !!m.name; this.t = 0;
        if (this.world && Game.mode !== 'title') {
          this.sendPose();
          if (typeof RoomParking !== 'undefined') RoomParking.begin();
        }
        this.remember({ ...o, room: this.room, name: o.name ? this.name : '' });
        if ($('net-r')) $('net-r').value = this.room;
        UI.toast(this.name + ' joined ' + this.room, this.modern ? (Inp.touch ? 'Tap Chat to talk.' : 'Press Enter for room chat.') : '');
        this.show();
      } else if (m.t === 'no') {
        this.want = null; this.say = m.why; this.show(); w.close();
      } else if (!this.id) return;
      else if (m.t === 'roster') this.members(m.a);
      else if (m.t === 'ramps') RoomRamps.receive(m.id, m.a);
      else if (m.t === 'name') {
        if ($('net-n')) $('net-n').value = m.name;
        UI.toast('Name unchanged', 'Use letters or numbers and wait a moment between changes.');
      } else if (m.t === 'chat') RoomChat.receive(m);
      else if (m.t === 'slow') RoomChat.notice('Give others a turn. Try again in a moment.');
      else if (m.t === 's') {
        // Lights and railroad crossings run by the server's clock. The least delayed message is the best guess.
        if (Number.isFinite(m.now)) { const s = m.now / 1000 - U.time.value; if (!this.skewed || s > this.skew || s < this.skew - 1) this.skew = s; this.skewed = true; }
        this.hear(m.a);
        if (this.world) RoomPlay.frame(m);
      } else if (this.world) RoomPlay.receive(m);
    };
    w.onclose = () => {
      if (this.ws !== w) return;
      const was = this.id;
      this.ws = null; this.id = 0; this.clear();
      if (!this.want) return;
      if (was) UI.toast('Connection lost', 'Trying again.');
      this.say = 'Cannot reach the server. Retrying…'; this.show();
      const q = this.want;
      this.timer = setTimeout(() => { if (this.want === q && !this.ws) this.join(q, true); }, Math.min(15000, 1500 * 2 ** this.tries++));
    };
    this.show();
  },
  members(rows) {
    const next = new Map(rows);
    for (const [id, n] of next) {
      const old = this.roster.get(id);
      if (id === this.id) {
        if (n !== this.name) {
          this.name = this.want.name = n; this.remember({ ...this.mem, name: n });
          if ($('net-n')) $('net-n').value = n;
        }
      } else if (!old) UI.toast(n + ' joined', this.room, 2.5);
      else if (old !== n) UI.toast(old + ' is now ' + n);
      const q = this.a.get(id);
      if (q && q.n !== n) { q.n = n; q.tag.textContent = n; }
    }
    for (const [id, n] of this.roster) if (!next.has(id)) {
      if (this.world) RoomPlay.drop(id);
      RoomRamps.owners.delete(id); RoomRamps.time = 0;
      const q = this.a.get(id);
      if (q) { this.drop(q); this.a.delete(id); }
      UI.toast(n + ' left', '', 2);
    }
    this.roster = next; this.show();
  },
  leave() {
    clearTimeout(this.timer);
    this.want = null; const w = this.ws; this.ws = null; this.id = 0; this.say = '';
    if (w) w.close(); this.clear(); this.show();
  },
  clear() {
    for (const q of this.a.values()) this.drop(q);
    if (this.world) RoomPlay.clear();
    this.world = false; this.skewed = false; this.skew = 0;
    this.a.clear(); this.roster.clear(); this.name = this.room = ''; this.modern = false;
    this.lp = null; this.elapsed = this.t = 0; RoomRamps.clear(); RoomChat.clear();
  },
  drop(q) { this.strip(q); q.tag.remove(); },
  strip(q) { if (!q.m) return; q.m.removeFromParent(); if (q.own) q.m.geometry.dispose(); if (q.m.dispose) q.m.dispose(); q.m = q.ph = q.stride = null; },
  hear(a) {
    const on = new Set();
    for (const [id, n, look, k, c, x, y, z, yaw, v, extra] of a) {
      if (id === this.id) continue;
      on.add(id);
      let q = this.a.get(id);
      if (!q) {
        q = { id, x, y, z, yaw, tag: document.createElement('div') };
        q.tag.className = 'nettag'; $('hud').append(q.tag);
        this.a.set(id, q);
        if (!this.modern) UI.toast(n + ' is here');
      }
      if (n !== q.n) q.tag.textContent = n;
      if (q.m && (q.k !== k || q.c !== c || q.look !== look)) this.strip(q);
      Object.assign(q, { n, look, k, c, v, to: [x, y, z, yaw], open: !!extra?.open,
        seats: extra?.seats || 0, driver: extra?.driver || 0, radio: extra?.radio || null });
      if (q.radio) q.radioAt = performance.now();
    }
    for (const [id, q] of this.a) if (!on.has(id)) { if (!this.modern) UI.toast(q.n + ' left'); this.drop(q); this.a.delete(id); }
  },
  /* a car or bike they drive, or the person themselves, walking with the crowd's own legs */
  make(q) {
    if (Object.hasOwn(MOTORS, q.k)) { q.m = motorMesh(q.k, q.c || undefined); q.own = 0; } else { const g = fuse(personParts({ ...(LOOKS[q.look] || LOOKS[0]), h: 1, long: true, shorts: false }, false), { limb: 1, shared: false }); g.setAttribute('aPh', q.ph = new T3.InstancedBufferAttribute(new Float32Array([0, 0, 1]), 3)); q.m = new T3.InstancedMesh(g, MAT.walk, 1); q.m.setMatrixAt(0, new T3.Matrix4()); q.m.frustumCulled = false; q.m.castShadow = true; q.own = 1; }
    W.scene.add(q.m);
  },
  me() {
    const G = Game, v = G.veh;
    if (v && G.mode === 'street') {
      const p = v.m ? v.m.position : G.P;
      return { k: v.mot || (v.type === 'car' ? Object.keys(MOTORS).find(k => !MOTORS[k].ride) : ''), c: v.col || '',
        p: [p.x, p.y, p.z, v.m ? v.m.rotation.y : G.P.yaw, v.v || 0] };
    }
    if (G.mode === 'street') {
      const p = G.P, l = this.lp;
      const speed = l && this.elapsed > 0 ? Math.min(9, Math.hypot(p.x - l[0], p.z - l[2]) / this.elapsed) : 0;
      return { k: '', p: [p.x, p.y, p.z, p.yaw, speed] };
    }
    const p = W.cam.getWorldPosition(V3());
    return { k: '', p: [p.x, p.y - 1.62, p.z, G.P.yaw, 0] };
  },
  sendPose() {
    const m = this.me();
    if (this.world) RoomPlay.pose(m);
    this.send({ t: 'p', ...m });
    this.lp = Game.mode === 'street' && !Game.veh ? m.p : null;
    this.elapsed = 0;
    // Carry a partial frame into the next sample to maintain 10 Hz at
    // non-divisible frame rates. Never catch up a stalled link in a burst.
    this.t = .1 + (this.t > -.1 ? this.t : 0);
  },
  tag(q, visible) {
    if (q.tagVisible === visible) return;
    q.tagVisible = visible;
    q.tag.style.display = visible ? 'block' : 'none';
  },
  tick(dt) {
    if (!this.id) return;
    if (this.modern) RoomRamps.tick(dt);
    if (this.world) RoomPlay.tick(dt);
    this.t -= dt; this.elapsed += dt;
    if (this.t <= 1e-9) {
      if (this.ws?.readyState === 1 && Game.mode !== 'title' && !this.congested()) this.sendPose();
      else this.t = 0;
    }
    if (!this.a.size) return;
    const cam = W.cam.getWorldPosition(this.cam ||= V3()), hide = Game.mode === 'mini' || Game.mode === 'title' || !!UI.open;
    const smooth = 1 - Math.exp(-dt * 9);
    for (const q of this.a.values()) {
      const [x, y, z, yaw] = q.to, dx = x - q.x, dz = z - q.z;
      const k = dx*dx + dz*dz > 40*40 ? 1 : smooth;
      q.x += dx*k; q.y += (y-q.y)*k; q.z += dz*k; q.yaw += angDiff(q.yaw, yaw)*k;
      // Map pins still move for distant riders and passengers, but their
      // hidden meshes and labels need no per-frame GPU or DOM updates.
      const cx = q.x - cam.x, cy = q.y - cam.y, cz = q.z - cam.z;
      if (q.driver || cx*cx + cy*cy + cz*cz >= 420*420) {
        if (q.m) q.m.visible = false;
        this.tag(q, false);
        continue;
      }
      if (!q.m) this.make(q);
      q.m.visible = true;
      q.m.position.set(q.x, q.y, q.z);
      q.m.rotation.y = q.yaw + (q.own ? Math.PI : 0);
      if (q.own) {
        const stride = q.v > .4 ? Math.min(1, .35 + q.v * .12) : 0;
        if (stride !== q.stride) {
          q.stride = stride;
          q.ph.setXYZ(0, 0, stride, 1); q.ph.needsUpdate = true;
        }
      }
      if (hide) { this.tag(q, false); continue; }
      const p = (this.projected ||= V3()).set(q.x, q.y + (q.own ? 2.15 : 2.65), q.z).project(W.cam);
      const see = p.z > -1 && p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1;
      this.tag(q, see);
      if (!see) continue;
      const tx = (p.x * .5 + .5) * innerWidth, ty = (.5 - p.y * .5) * innerHeight;
      if (tx !== q.tx || ty !== q.ty) {
        q.tx = tx; q.ty = ty;
        q.tag.style.transform = `translate(${tx}px,${ty}px) translate(-50%,-100%)`;
      }
    }
    if (this.world) RoomPlay.afterFrame(dt);
  },
  show() {
    document.body.classList.toggle('chat-ready', !!this.id && this.modern);
    const e = $('net-say'); if (!e) return;
    const members = Array.from(this.roster, ([id, name]) => name + (id === this.id ? ' (you)' : ''));
    e.textContent = this.id ? `In ${this.room} · ${members.join(', ') || this.name}` : this.say || 'Use the same room name to play together.';
    $('net-go').textContent = this.id ? 'Leave' : this.want ? 'Cancel' : 'Join';
    $('net-r').disabled = $('net-s').disabled = !!this.want;
    $('net-edit').hidden = $('net-chat').hidden = !this.id || !this.modern;
  }
};


/* Each rider publishes only their own two ramp types. Remote copies are streamed
   nearby, use the same solid and road surface, and never enter the local save. */
const RoomRamps = {
  owners: new Map(), active: new Map(), time: 0, last: '',
  receive(id, a) {
    if (id === Net.id || !Net.roster.has(id) || !Array.isArray(a) || a.length > 60) return;
    if (!a.every(r => Array.isArray(r) && r.length === 5 && (r[0] === 'big' || r[0] === 'ramp') &&
      r.slice(1).every(v => Number.isFinite(v) && Math.abs(v) < 1e5))) return;
    if (a.length) this.owners.set(id, a); else this.owners.delete(id);
    this.time = 0;
  },
  clear() {
    this.owners.clear();
    for (const o of this.active.values()) Sand.removeShared(o);
    this.active.clear(); this.time = 0; this.last = '';
  },
  tick(dt) {
    this.time -= dt;
    if (this.time > 0 || !Sand.on) return;
    this.time = .5;
    const local = Sand.st.filter(o => o.l).slice(-60).map(o => [o.k, +o.x.toFixed(2), +o.y.toFixed(2), +o.z.toFixed(2), +(o.ry % TAU).toFixed(4)]);
    const body = JSON.stringify(local);
    if (body !== this.last && Net.send({ t: 'ramps', a: local })) this.last = body;
    if (!this.owners.size && !this.active.size) return;
    const p = Game.mapPos(), near = new Map();
    for (const [owner, rows] of this.owners) rows.forEach((r, ramp) => {
      if (Math.abs(p.x - r[1]) < 420 && Math.abs(p.z - r[3]) < 420) near.set([owner,ramp,...r].join(), { owner, ramp, r });
    });
    for (const [key, o] of this.active) if (!near.has(key)) {
      Sand.removeShared(o); this.active.delete(key);
    }
    for (const [key, {owner, ramp, r:[k, x, y, z, ry]}] of near) if (!this.active.has(key)) {
      const o = Sand.place(k, x, z, ry, true, y);
      o.peer = { id:owner, ramp };
      this.active.set(key, o);
    }
  }
};

/* Chat is scoped to the current connection. Messages never go into a save. */
const RoomChat = {
  history: [],
  line(m) {
    const line = document.createElement('div'), name = document.createElement('b');
    name.textContent = m.name;
    line.append(name, ' ' + m.text);
    if (m.id === Net.id) line.className = 'mine';
    return line;
  },
  receive(m) {
    if (typeof m.text !== 'string' || typeof m.name !== 'string') return;
    this.history.push(m);
    if (this.history.length > 50) this.history.shift();
    if (m.post && $('posts')) Handset.renderPosts();
    const log = $('chat-log');
    if (log) {
      const atEnd = log.scrollHeight - log.clientHeight - log.scrollTop < 16;
      log.append(this.line(m));
      if (log.children.length > 50) log.firstChild.remove();
      if (atEnd || m.id === Net.id) log.scrollTop = log.scrollHeight;
    } else {
      const feed = $('chat-feed'), line = this.line(m);
      feed.append(line);
      if (feed.children.length > 3) feed.firstChild.remove();
      setTimeout(() => line.remove(), 6500);
    }
  },
  clear() {
    this.history.length = 0;
    $('chat-feed').replaceChildren();
    if ($('chat-log')) this.close();
    if ($('posts')) Handset.open();
  },
  notice(msg) {
    if ($('chat-info')) $('chat-info').textContent = msg;
    else UI.toast('Room chat', msg);
  },
  close() { UI.card(null); Inp.flush(); },
  open() {
    if (!Net.id || !Net.modern || UI.fading || (!Game.playing() && !$('p-go') && !$('handset'))) return;
    Inp.k.clear(); Inp.down = Inp.rdown = false; Inp.flush();
    $('chat-feed').replaceChildren();
    UI.card(`<section id="room-chat"><header><h2>Room chat</h2><button id="chat-close">Back to game</button></header>
      <p class="dim" id="chat-info"></p><div role="log" aria-label="Room messages" id="chat-log"></div>
      <form id="chat-form"><input id="chat-input" aria-label="Message your room" maxlength="180" placeholder="Message your room" autocomplete="off"><button class="big">Send</button></form></section>`);
    this.notice(Net.room + ' · Playing as ' + Net.name);
    const log = $('chat-log'), input = $('chat-input');
    for (const m of this.history) log.append(this.line(m));
    log.scrollTop = log.scrollHeight;
    $('chat-close').onclick = () => this.close();
    $('room-chat').onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); this.close(); }
    };
    $('chat-form').onsubmit = e => {
      e.preventDefault();
      const text = input.value.trim();
      if (text && Net.send({ t: 'chat', text })) input.value = '';
      input.focus();
    };
    input.focus();
  }
};
$('chat-button').onclick = () => RoomChat.open();
addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey ||
      !Net.id || !Net.modern || !Game.playing() || UI.fading || Inp.free || e.target.closest?.('input,textarea,button,select')) return;
  e.preventDefault(); e.stopImmediatePropagation(); RoomChat.open();
}, true);

// Use a copy. The discovery system caches its pins and the dev menu asks for the full static list.
{
  const pins = cityPins;
  cityPins = function (all) {
    const list = pins(all);
    if (all || !Net.a.size) return list;
    const out = list.slice();
    for (const q of Net.a.values()) {
      if (typeof SceneSpace !== "undefined" && SceneSpace.reserved(q.x,q.z)) continue;
      out.push({ k: 'player', name: q.n, x: q.x, z: q.z, b: q.n.slice(0, 1).toUpperCase(), big: 1,
        bg: '#58f1db', fg: '#072321', d: 'Online in your room. Set a pin at this location.' });
    }
    return out;
  };
}

/* Open to Wi-Fi: server/server.js --local answers /lan for the player at the computer, who can open and close the game to phones.
   A phone that comes in that way is told the room, and joins it when its game starts. */
const Lan = {
  o: null, bad: false, busy: false, auto: null, home: location.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname),
  async ask(body) { const r = await fetch('/lan', body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-wgt': 'lan' }, body: JSON.stringify(body) } : { cache: 'no-store' }); if (!r.ok) throw Error(r.status); return r.json(); },
  async look() { try { this.o = await this.ask(); this.bad = false; } catch (e) { this.o = null; this.bad = true; } this.show(); },
  async set(open) {
    if (this.busy) return; this.busy = true; this.show(); const room = Net.id && !Net.want.server ? Net.room : ($('net-r') || {}).value || Net.mem.room || '', name = ($('net-n') || {}).value || Net.mem.name || '';
    try { this.o = await this.ask({ open, room, scale:Number(Net.metric) }); if (open && !(Net.id && !Net.want.server && Net.room === this.o.room)) Net.join({ name, room: this.o.room, server: '' }); if (open && $('net-r')) { $('net-r').value = this.o.room; $('net-s').value = ''; } if (!open) { Net.leave(); Net.show(); } } catch (e) { UI.toast('That didn’t work', 'Is the black window still open?'); }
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
if (location.protocol === 'http:' && !Lan.home) {
  Lan.ask().then(o => {
    if (!o.join || Net.want) return;
    Lan.auto = o.join;
    const box = $('lan-name');
    box.hidden = false; $('lan-rider').value = Net.mem.name || '';
    $('lan-room').textContent = 'Join ' + o.join + ' as';
  }).catch(() => { });
}
{
  const s = Game.step;
  Game.step = function (dt) {
    s.call(this, dt); Net.tick(dt);
    if (Lan.auto && this.playing() && !UI.fading) {
      const room = Lan.auto; Lan.auto = null;
      if (!Net.want) Net.join({ name: $('lan-rider').value.trim(), room, server: '' });
    }
  };
}
{
  const p = UI.pause;
  UI.pause = function () {
    const was = this.open; p.call(this);
    const row = document.querySelector('#card .row'); if (was || !row || !$('p-go')) return;
    row.insertAdjacentHTML('afterend', `<div class="net"><h3>Play with friends</h3>
      <label>Your name<input id="net-n" maxlength="16" placeholder="Rider" autocomplete="off"></label>
      <label>Room<input id="net-r" maxlength="24" placeholder="philly" autocomplete="off"></label>
      <label>Server<input id="net-s" placeholder="This server or host:port" autocapitalize="off" autocorrect="off"></label>
      <div class="net-actions"><button id="net-go">Join</button><button id="net-edit" hidden>Update name</button><button id="net-chat" hidden>Room chat</button></div>
      <p id="net-say" role="status"></p><div id="lan"></div></div>`);
    $('net-n').value = Net.name || Net.mem.name || '';
    $('net-r').value = Net.room || Lan.auto || Net.mem.room || '';
    $('net-s').value = Lan.auto ? '' : Net.mem.server || '';
    $('net-edit').onclick = () => Net.send({ t: 'name', name: $('net-n').value });
    $('net-chat').onclick = () => RoomChat.open();
    $('net-go').onclick = () => {
      Lan.auto = null;
      if (Net.want) Net.leave();
      else Net.join({ name: $('net-n').value.trim(), room: $('net-r').value.trim(), server: $('net-s').value.trim() });
    };
    Net.show();
    if (Lan.home) { Lan.show(); Lan.look(); }
  };
}
