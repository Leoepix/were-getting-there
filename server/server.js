/* Serves the game and connects its players.  cd server && npm install && npm start   (PORT, default 8123)
   It passes on where people are and nothing else: no accounts, nothing stored, every player keeps their own save. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os'), { WebSocketServer } = require('ws');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8123, ROOM = 16, ROOMS = 200, RATE = 30;
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' };
const OPEN = /^\/(index\.html|models\.html|manifest\.webmanifest|(js|css|lib|img|audio\/radio)\/[\w.-]+)$/, cache = new Map();
const server = http.createServer((q, s) => {
  let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch (e) { u = ''; } if (u === '/') u = '/index.html';
  if (q.method !== 'GET' && q.method !== 'HEAD' || !OPEN.test(u)) { s.writeHead(404); return s.end('Not found'); }
  const f = path.join(ROOT, u); fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { s.writeHead(404); return s.end('Not found'); } const ext = path.extname(f), tag = `"${st.size}-${st.mtimeMs | 0}"`, h = { 'content-type': TYPE[ext] || 'application/octet-stream', etag: tag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', vary: 'accept-encoding' };
    /* songs go out in the pieces the player asks for: Safari won't play them any other way */
    if (ext === '.mp3') {
      h['accept-ranges'] = 'bytes'; const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || ''), n = st.size; let a = 0, b = n - 1, code = 200;
      if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, n - +m[2]); if (a > b || a >= n) { s.writeHead(416, { 'content-range': `bytes */${n}` }); return s.end(); } code = 206; h['content-range'] = `bytes ${a}-${b}/${n}`; }
      h['content-length'] = b - a + 1; s.writeHead(code, h); if (q.method === 'HEAD') return s.end(); const r = fs.createReadStream(f, { start: a, end: b }); r.on('error', () => s.destroy()); s.on('close', () => r.destroy()); return r.pipe(s);
    }
    if (q.headers['if-none-match'] === tag) { s.writeHead(304, h); return s.end(); } const gz = /\.(js|css|html)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] || '');
    const send = b => { if (gz) h['content-encoding'] = 'gzip'; h['content-length'] = b.length; s.writeHead(200, h); s.end(q.method === 'HEAD' ? undefined : b); }, c = cache.get(f + gz); if (c && c.tag === tag) return send(c.b);
    fs.readFile(f, (e, b) => { if (e) { s.writeHead(500); return s.end(); } const done = b => { cache.set(f + gz, { tag, b }); send(b); }; gz ? zlib.gzip(b, (e, z) => e ? s.destroy() : done(z)) : done(b); });
  });
});
const rooms = new Map(), wss = new WebSocketServer({ server, path: '/play', maxPayload: 1024 }); let ids = 0;
const text = (v, n) => String(v === undefined ? '' : v).replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, n), tell = (w, o) => { if (w.readyState === 1 && w.bufferedAmount < 65536) w.send(JSON.stringify(o)); };
wss.on('connection', w => {
  const me = { id: ++ids, w, room: null, p: null, n: 0 }; w.alive = true; w.on('pong', () => { w.alive = true; }); w.on('error', () => { }); const late = setTimeout(() => { if (!me.room) w.close(); }, 10000);
  w.on('message', d => {
    if (++me.n > RATE) return; let m; try { m = JSON.parse(d); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !me.room) {
      const k = text(m.room, 24).toLowerCase() || 'philly'; let R = rooms.get(k); if (!R) { if (rooms.size >= ROOMS) return tell(w, { t: 'no', why: 'The server is full.' }); rooms.set(k, R = new Map()); } if (R.size >= ROOM) return tell(w, { t: 'no', why: 'That room is full.' });
      me.key = k; me.room = R; me.name = text(m.name, 16) || 'Rider ' + me.id; me.look = Math.max(0, Math.min(5, m.look | 0)); R.set(me.id, me); tell(w, { t: 'hi', id: me.id, room: k });
    } else if (m.t === 'p' && me.room) { const a = m.p; if (Array.isArray(a) && a.length === 5 && a.every(v => Number.isFinite(v) && Math.abs(v) < 1e5)) { me.p = a.map(v => Math.round(v * 100) / 100); me.k = text(m.k, 16); me.c = /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : ''; } }
  });
  w.on('close', () => { clearTimeout(late); if (me.room) { me.room.delete(me.id); if (!me.room.size) rooms.delete(me.key); } });
});
/* ten times a second everyone hears where the others in their room are */
setInterval(() => { for (const R of rooms.values()) { const a = []; for (const q of R.values()) { q.n = Math.max(0, q.n - RATE / 10); if (q.p) a.push([q.id, q.name, q.look, q.k, q.c, ...q.p]); } for (const q of R.values()) tell(q.w, { t: 's', a }); } }, 100);
setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 20000);
server.listen(PORT, () => { console.log(`On this computer: http://localhost:${PORT}`); for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`On a phone on the same Wi-Fi: http://${a.address}:${PORT}`); });
