/* Serves the game and connects its players.  node server/server.js   (PORT, default 8123)
     --local   only this computer can connect, until the player opens the game to the Wi-Fi from its Pause menu (PLAY.bat does this)
     --open    shows the game in the browser once it is running
   It relays player actions and holds a temporary street map for each room. No accounts or chat history. Everyone keeps their own save. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os'), dgram = require('dgram'), { WebSocketServer } = require('./lib/ws.js'), qrcode = require('./lib/qrcode.js');
const ROOT = process.env.WGT_ROOT || path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8123, ROOM = 16, ROOMS = 200, RATE = 50, LOCAL = process.argv.includes('--local'), SHOW = process.argv.includes('--open');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.webp':'image/webp', '.wasm':'application/wasm', '.json':'application/json' };
const OPEN = /^\/(index\.html|classic\.html|models\.html|manifest\.webmanifest|(js|css|lib|img|map|audio\/(?:radio|voice|parties|ambience|sfx))\/(?:[\w-]+\/)*[\w-][\w.-]*)$/, cache = new Map();
const updates = LOCAL ? require('./updates.js')(ROOT) : null;
const serve = (q, s) => {
  let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch (e) { u = ''; } if (u === '/') u = '/index.html';
  if (u === '/updates') {
    if (updates && here(q)) return updates.handle(q,s);
    s.writeHead(403); return s.end();
  }
  if (u === '/lan') return lan(q, s);
  if (q.method !== 'GET' && q.method !== 'HEAD' || !OPEN.test(u)) { s.writeHead(404); return s.end('Not found'); }
  const f = updates ? updates.file(u) : path.join(ROOT, u); fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { s.writeHead(404); return s.end('Not found'); } const ext = path.extname(f), tag = `"${updates?.tag || 0}-${st.size}-${st.mtimeMs | 0}"`, h = { 'content-type': TYPE[ext] || 'application/octet-stream', etag: tag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', vary: 'accept-encoding' };
    /* songs go out in the pieces the player asks for: Safari won't play them any other way */
    if (ext === '.mp3') {
      h['accept-ranges'] = 'bytes'; const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || ''), n = st.size; let a = 0, b = n - 1, code = 200;
      if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, n - +m[2]); if (a > b || a >= n) { s.writeHead(416, { 'content-range': `bytes */${n}` }); return s.end(); } code = 206; h['content-range'] = `bytes ${a}-${b}/${n}`; }
      h['content-length'] = b - a + 1; s.writeHead(code, h); if (q.method === 'HEAD') return s.end(); const r = fs.createReadStream(f, { start: a, end: b }); r.on('error', () => s.destroy()); s.on('close', () => r.destroy()); return r.pipe(s);
    }
    if (q.headers['if-none-match'] === tag) { s.writeHead(304, h); return s.end(); } const gz = /\.(js|css|html)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] || '');
    const send = b => {
      if (s.destroyed) return;
      if (!b) { s.writeHead(500); return s.end(); }
      if (gz) h['content-encoding'] = 'gzip';
      h['content-length'] = b.length;
      s.writeHead(200, h); s.end(q.method === 'HEAD' ? undefined : b);
    };
    // Riders often load the large city and character scripts together. Share
    // one read and compression job per file version and encoding.
    const key = u + gz, cached = cache.get(key);
    if (cached?.tag === tag) {
      if (cached.b) return send(cached.b);
      return cached.waiting.push(send);
    }
    const entry = { tag, waiting: [send] };
    cache.set(key, entry);
    const done = (error, b) => {
      if (!error) entry.b = b;
      else if (cache.get(key) === entry) cache.delete(key);
      for (const reply of entry.waiting) reply(entry.b);
      entry.waiting = null;
    };
    fs.readFile(f, (e, b) => e || !gz ? done(e, b) : zlib.gzip(b, done));
  });
};
const rooms = new Map(), wss = new WebSocketServer({ noServer: true, path: '/play', maxPayload: 12288 }); let ids = 0;
/* one door per address; they all lead to the same rooms */
const door = (host, wifi, up, fail) => {
  const d = http.createServer(serve); d.on('upgrade', (q, sock, head) => { if (!wss.shouldHandle(q)) return sock.destroy(); wss.handleUpgrade(q, sock, head, w => { w.wifi = wifi; wss.emit('connection', w, q); }); });
  d.on('error', fail); d.listen(PORT, host, up); return d;
};
const text = (v, n) => typeof v === 'string' ? Array.from(v.replace(/[^\p{L}\p{N} _.'-]/gu, '').trim()).slice(0, n).join('').trimEnd() : '';
const writable = w => w.readyState === 1 && w.bufferedAmount < 65536;
const tell = (w, o) => { if (writable(w)) w.send(JSON.stringify(o)); };
const broadcast = (R, o, include) => {
  let packet;
  for (const q of R.values()) if ((!include || include(q)) && writable(q.w))
    q.w.send(packet ||= JSON.stringify(o));
};
const roster = R => broadcast(R, { t: 'roster', a: Array.from(R.values(), q => [q.id, q.name]) });
const street = require('./room.js')(tell, broadcast);
// A full snapshot fits one frame, even at the sandbox limit of 60 props.
function ramps(me, rows) {
  if (!Array.isArray(rows) || rows.length > 60) return;
  const valid = r => Array.isArray(r) && r.length === 5 && (r[0] === 'ramp' || r[0] === 'big') &&
    r.slice(1).every(Number.isFinite) && Math.abs(r[1]) < 1e5 && r[1] < 59000 &&
    Math.abs(r[2]) < 1000 && Math.abs(r[3]) < 1e5 && Math.abs(r[4]) < 7;
  if (!rows.every(valid)) return;
  me.ramps = rows.map(([k, x, y, z, a]) => [k, +x.toFixed(2), +y.toFixed(2), +z.toFixed(2), +a.toFixed(4)]);
  me.changed = true;
}
// Give chat its own budget so movement doesn't drown it out or reset the limit.
function chat(me, input, post) {
  if (typeof input !== 'string') return;
  const msg = Array.from(input.replace(/[\s\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim()).slice(0, 180).join('');
  if (!msg) return;
  const now = Date.now();
  me.credit = Math.min(4, me.credit + (now - me.lastChat) / 1200);
  me.lastChat = now;
  if (me.credit < 1) return tell(me.w, { t: 'slow' });
  me.credit--;
  const message = { t: 'chat', id: me.id, name: me.name, text: msg };
  if (post === true) message.post = true;
  broadcast(me.room, message);
}
wss.on('connection', w => {
  const me = { id: ++ids, w, room: null, p: null, n: 0 }; w.alive = true; w.on('pong', () => { w.alive = true; }); w.on('error', () => { }); const late = setTimeout(() => { if (!me.room) w.close(); }, 10000);
  w.on('message', d => {
    if (++me.n > RATE) return; let m; try { m = JSON.parse(d); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !me.room) {
      const k = text(m.room, 24).toLowerCase() || room || 'philly';
      const scale = m.scale === undefined ? 0 : m.scale;
      let R = rooms.get(k);
      if ((scale !== 0 && scale !== 1) || (R && R.scale !== scale) || (room === k && lanScale !== scale))
        return tell(w, { t: 'no', why: 'Different map scale. Use a matching room or join link.' });
      if (!R) {
        if (rooms.size >= ROOMS) return tell(w, { t: 'no', why: 'The server is full.' });
        rooms.set(k, R = new Map());
        R.scale = scale;
      }
      if (R.size >= ROOM) return tell(w, { t: 'no', why: 'That room is full.' });
      me.key = k; me.room = R; me.name = text(m.name, 16) || 'Rider ' + me.id; me.look = Math.max(0, Math.min(5, m.look | 0));
      me.credit = 4; me.lastChat = Date.now();
      R.set(me.id, me); tell(w, { t: 'hi', id: me.id, room: k, name: me.name, world: 1, ...(scale ? {scale} : {}) }); roster(R);
      street.join(me, m);
      for (const q of R.values()) if (q.ramps?.length) tell(w, { t: 'ramps', id: q.id, a: q.ramps });
    } else if (m.t === 'ramps' && me.room) {
      ramps(me, m.a);
    } else if (m.t === 'chat' && me.room) {
      chat(me, m.text, m.post);
    } else if (m.t === 'name' && me.room) {
      const n = text(m.name, 16);
      if (n && n !== me.name && (!me.renameAt || Date.now() >= me.renameAt)) {
        me.name = n; me.renameAt = Date.now() + 1000; roster(me.room);
      } else tell(w, { t: 'name', name: me.name });
    } else if (m.t === 'p' && me.room) { const a = m.p; if (Array.isArray(a) && a.length === 5 && a.every(v => Number.isFinite(v) && Math.abs(v) < 1e5)) { me.p = a.map(v => Math.round(v * 100) / 100); me.k = text(m.k, 16); me.c = /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : ''; street.pose(me, m); } }
    else if (me.room) street.event(me, m);
  });
  w.on('close', () => { clearTimeout(late); if (me.room) { street.leave(me); me.room.delete(me.id); if (!me.room.size) rooms.delete(me.key); else roster(me.room); } });
});
/* ten times a second everyone hears where the others in their room are */
setInterval(() => {
  for (const R of rooms.values()) for (const q of R.values()) if (q.changed) {
    q.changed = false;
    broadcast(R, { t: 'ramps', id: q.id, a: q.ramps }, peer => peer !== q);
  }
}, 400);
setInterval(() => {
  for (const R of rooms.values()) {
    for (const q of R.values()) q.n = Math.max(0, q.n - RATE / 10);
    street.frame(R);
  }
}, 100);
setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 20000);
/* ---- open to the Wi-Fi ---- */
const doors = new Map(); let room = null, lanScale = 0; // address: its door, and the room everyone who comes in by one is shown to
const VIRTUAL = /virtual|vmware|vbox|vethernet|hyper-v|wsl|docker|tailscale|zerotier|bluetooth|^(br-|veth|utun|tun|tap)/i;
const addresses = () => Object.entries(os.networkInterfaces()).flatMap(([n, l]) => l.filter(a => (a.family === 'IPv4' || a.family === 4) && !a.internal && !a.address.startsWith('169.254.')).map(a => ({ ip: a.address, v: VIRTUAL.test(n) }))).sort((a, b) => a.v - b.v).map(a => a.ip);
/* the address this computer goes online with is the one phones can reach. Nothing is sent: a UDP connect only picks a route */
const main = () => new Promise(r => { const u = dgram.createSocket('udp4'), end = ip => { try { u.close(); } catch (e) { } r(ip); }; u.on('error', () => end('')); try { u.connect(53, '1.1.1.1', () => end(u.address().address)); } catch (e) { end(''); } });
/* only the player sitting at this computer may open or close it: not a phone, not another website, not a tunnel */
const here = q => /^(::ffff:)?127\.|^::1$/.test(q.socket.remoteAddress || '') && /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(q.headers.host || '') && !q.headers['x-forwarded-for'] && !q.headers['cf-connecting-ip'] && (!q.headers.origin || q.headers.origin === 'http://' + q.headers.host);
const shut = ip => { const d = doors.get(ip); if (!d) return; doors.delete(ip); d.close(); for (const w of wss.clients) if (w.wifi === ip) w.terminate(); if (d.closeAllConnections) d.closeAllConnections(); };
const match = async () => { const want = room === null ? [] : addresses(); for (const ip of [...doors.keys()]) if (!want.includes(ip)) shut(ip); await Promise.all(want.filter(ip => !doors.has(ip)).map(ip => new Promise(r => { const d = door(ip, ip, r, e => { if (doors.get(ip) === d) doors.delete(ip); console.log(`Could not open ${ip}: ${e.message}`); r(); }); doors.set(ip, d); }))); };
const qr = t => { const c = qrcode(0, 'M'); c.addData(t); c.make(); const n = c.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (c.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`; return { n: n + 4, d }; };
const state = async () => { const m = await main(), l = LOCAL ? [...doors.keys()] : addresses(), all = addresses().filter(ip => l.includes(ip)); if (all.includes(m)) { all.splice(all.indexOf(m), 1); all.unshift(m); } const urls = all.map(ip => `http://${ip}:${PORT}${lanScale ? "/?scale=1" : ""}`); return { host: true, always: !LOCAL, open: !LOCAL || room !== null, room, urls, qr: urls[0] ? qr(urls[0]) : null }; };
const lan = (q, s) => {
  const say = (code, o) => { s.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); s.end(JSON.stringify(o)); };
  if (!here(q)) return q.method === 'GET' && room !== null && doors.has((q.socket.localAddress || '').replace('::ffff:', '')) ? say(200, { join: room }) : say(404, {});
  if (q.method === 'GET') return state().then(o => say(200, o));
  if (q.method !== 'POST' || !LOCAL || q.headers['x-wgt'] !== 'lan') return say(403, {}); // the header makes a browser ask first, and other sites get no yes
  let b = ''; q.on('data', d => { b += d; if (b.length > 500) q.destroy(); }); q.on('end', async () => {
    let o; try { o = JSON.parse(b); } catch (e) { return say(400, {}); } if (!o || typeof o !== 'object') return say(400, {}); const was = room;
    const next = o.open ? text(o.room, 24).toLowerCase() || 'philly' : null;
    const scale = o.open && o.scale === 1 ? 1 : 0;
    if (next && rooms.has(next) && rooms.get(next).scale !== scale) return say(409,{});
    room = next; lanScale = scale;
    await match(); const a = await state();
    if (room !== null) console.log(`Open to the Wi-Fi. On a phone: ${a.urls[0] || 'no network found'}`); else if (was !== null) console.log('Closed. Only this computer can play now.'); say(200, a);
  });
};
if (LOCAL) setInterval(() => { if (room !== null) match(); }, 5000).unref(); // the Wi-Fi changed, or the computer woke up
const show = () => { if (!SHOW) return; const u = `http://localhost:${PORT}/`, [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', u]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [u]]; require('child_process').spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => { }).unref(); };
const busy = e => {
  if (e.code !== 'EADDRINUSE') { console.log(e.message); process.exit(1); }
  http.get(`http://127.0.0.1:${PORT}/lan`, { headers: { host: `localhost:${PORT}` } }, r => { r.resume(); if (r.statusCode === 200) { console.log('The game is already running in another window. Showing that one.'); show(); setTimeout(() => process.exit(0), 1500); } else { console.log(`Another program is using port ${PORT}. Close it, then start the game again.`); process.exit(1); } }).on('error', () => { console.log(`Another program is using port ${PORT}. Close it, then start the game again.`); process.exit(1); });
};
if (LOCAL) { door('127.0.0.1', '', () => { console.log(`The game is running: http://localhost:${PORT}\nLeave this window open while you play. To let phones join, press Pause in the game, then "Open to Wi-Fi".`); show(); }, busy); door('::1', '', () => { }, () => { }); }
else door(undefined, '', async () => { console.log(`On this computer: http://localhost:${PORT}`); for (const u of (await state()).urls) console.log(`On a phone on the same Wi-Fi: ${u}`); show(); }, busy);
