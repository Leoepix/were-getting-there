// node --test raw/rig/multiplayer.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { EventEmitter } = require('node:events');
const local = '127.0.0.1', wifi = '192.0.2.10', guest = '192.0.2.20';

// Exercise the actual --local request, upgrade and message handlers without opening a port.
function setup() {
  const listeners = new Map(), ticks = [];
  const modules = {
    fs, path, zlib: require('node:zlib'), './lib/qrcode.js': require('../../server/lib/qrcode.js'),
    os: { networkInterfaces: () => ({ WiFi: [{ family: 'IPv4', address: wifi }] }) },
    dgram: { createSocket: () => ({ on() {}, connect(port, ip, done) { done(); }, address: () => ({ address: wifi }), close() {} }) },
    http: { createServer(fn) {
      const server = new EventEmitter();
      server.on('request', fn);
      server.listen = (port, ip, up) => { listeners.set(ip, server); server.close = () => listeners.delete(ip); up(); };
      return server;
    } },
    './lib/ws.js': { WebSocketServer: class extends EventEmitter {
      clients = new Set();
      shouldHandle(req) { return req.url === '/play'; }
      handleUpgrade(req, peer, head, ready) {
        this.clients.add(peer);
        peer.once('close', () => this.clients.delete(peer));
        ready(peer);
      }
    } }
  };
  const dir = path.join(__dirname, '../../server');
  vm.runInNewContext(fs.readFileSync(path.join(dir, 'server.js'), 'utf8'), {
    __dirname: dir, process: { env: {}, argv: ['node', 'server.js', '--local'] },
    require(id) { assert.ok(id in modules, id); return modules[id]; },
    setTimeout() {}, clearTimeout() {},
    setInterval(fn, ms) { if (ms === 100 || ms === 400) ticks.push(fn); return { unref() {} }; }
  });
  function request(ip, url, headers = {}) {
    const host = ip + ':8123';
    return Object.assign(new EventEmitter(), { url, headers: { host, origin: 'http://' + host, ...headers },
      socket: { localAddress: ip, remoteAddress: ip === local ? local : guest } });
  }
  function lan(ip, body, headers) {
    return new Promise(resolve => {
      const req = request(ip, '/lan', { 'x-wgt': 'lan', 'content-type': 'application/json', ...headers });
      req.method = body ? 'POST' : 'GET';
      let status;
      listeners.get(ip).emit('request', req, {
        writeHead(code) { status = code; }, end(data) { resolve({ status, body: JSON.parse(data) }); }
      });
      if (body) req.emit('data', JSON.stringify(body));
      req.emit('end');
    });
  }
  function connect(ip = local) {
    const messages = [], peer = new EventEmitter();
    peer.readyState = 1; peer.bufferedAmount = 0;
    peer.send = data => messages.push(JSON.parse(data));
    peer.terminate = peer.close = () => { peer.readyState = 3; peer.emit('close'); };
    peer.write = data => peer.emit('message', JSON.stringify(data));
    peer.all = type => messages.filter(m => m.t === type);
    peer.last = type => peer.all(type).at(-1);
    peer.join = (name, room) => { peer.write({ t: 'join', name, room }); return peer.last('hi'); };
    listeners.get(ip).emit('upgrade', request(ip, '/play'), peer, null);
    return peer;
  }
  return { lan, connect, listeners, tick: () => ticks.forEach(fn => fn()) };
}

test('only the host opens Wi-Fi, guests join its room, and closing disconnects only guests', async () => {
  const { lan, connect, listeners } = setup();
  const open = { open: true, room: 'Market St' };
  assert.equal((await lan(local)).body.open, false);
  for (const headers of [{ 'x-wgt': '' }, { origin: 'http://example.org' }, { 'x-forwarded-for': guest }]) {
    assert.ok((await lan(local, open, headers)).status >= 400);
  }
  assert.ok(!listeners.has(wifi));
  const result = await lan(local, open);
  assert.equal(result.status, 200);
  assert.equal(result.body.room, 'market st');
  assert.ok(result.body.urls.some(u => new URL(u).hostname === wifi));
  assert.ok((await lan(wifi, { open: false })).status >= 400);
  assert.deepEqual(await lan(wifi), { status: 200, body: { join: 'market st' } });

  const host = connect(), phone = connect(wifi);
  const a = host.join('Host', result.body.room), b = phone.join('Guest', '');
  assert.equal(b.room, a.room);
  assert.deepEqual(host.last('roster').a, [[a.id, a.name], [b.id, b.name]]);
  assert.equal((await lan(local, { open: false })).body.open, false);
  assert.ok(!listeners.has(wifi));
  assert.equal(phone.readyState, 3);
  assert.equal(host.readyState, 1);
  assert.deepEqual(host.last('roster').a, [[a.id, a.name]]);
});

test('names appear before any movement and follow renames, position updates and departures', () => {
  const { connect, tick } = setup();
  const a = connect(), b = connect(), outsider = connect();
  const first = a.join('  Lee  ', 'Six'), second = b.join('Dee', 'six');
  outsider.join('Ann', 'other');
  assert.equal(first.name, 'Lee');
  assert.equal(second.name, 'Dee');
  const roster = [[first.id, 'Lee'], [second.id, 'Dee']];
  assert.deepEqual(a.last('roster').a, roster);
  assert.deepEqual(b.last('roster').a, roster);
  b.write({ t: 'name', name: 'Dot' });
  roster[1][1] = 'Dot';
  assert.deepEqual(a.last('roster').a, roster);
  assert.deepEqual(b.last('roster').a, roster);
  b.write({ t: 'p', p: [1, 2, 3, 4, 5], k: 'comet', c: '#ffbb00' });
  tick();
  assert.deepEqual(a.last('s').a, [[second.id, 'Dot', 0, 'comet', '#ffbb00', 1, 2, 3, 4, 5]]);
  b.close();
  assert.deepEqual(a.last('roster').a, roster.slice(0, 1));
  assert.equal(outsider.all('roster').length, 1);
  assert.deepEqual(outsider.last('s').a, []);
});

test('chat uses room membership and the server name, trims messages and respects Unicode', () => {
  const { connect } = setup();
  const a = connect(), b = connect(), outsider = connect();
  b.join('Dee', 'six');
  outsider.join('Ann', 'other');
  a.write({ t: 'chat', text: 'before joining' });
  const { id } = a.join('Lee', 'six');
  a.write({ t: 'name', name: 'Lou' });
  for (const text of [null, 42, ['no'], {}, '', '  \t\n']) a.write({ t: 'chat', text });
  assert.deepEqual(b.all('chat'), []);
  a.write({ t: 'chat', text: '  Meet at City Hall!  ', id: 999, name: 'Dee' });
  const expected = { t: 'chat', text: 'Meet at City Hall!', id, name: 'Lou' };
  assert.deepEqual(a.last('chat'), expected);
  assert.deepEqual(b.last('chat'), expected);
  a.write({ t: 'chat', text: '🚋'.repeat(181) });
  assert.equal(b.last('chat').text, '🚋'.repeat(180));
  a.write({ t: 'chat', text: 'Room post', post: true, name: 'Dee' });
  assert.deepEqual(b.last('chat'), { t: 'chat', id, name: 'Lou', text: 'Room post', post: true });
  assert.deepEqual(outsider.all('chat'), []);
});

test('a chat burst is capped independently for each sender', () => {
  const { connect } = setup();
  const a = connect(), b = connect();
  a.join('Lee'); b.join('Dee');
  for (let i = 0; i < 7; i++) a.write({ t: 'chat', text: 'message ' + i });
  assert.equal(b.all('chat').length, 4);
  assert.deepEqual(a.all('chat'), b.all('chat'));
  b.write({ t: 'chat', text: 'reply' });
  assert.equal(a.last('chat').text, 'reply');
});

test('ramp snapshots are per-owner and per-room, including late arrivals and undo', () => {
  const { connect, tick } = setup();
  const a = connect(), b = connect(), c = connect();
  const owner = a.join('A', 'six');
  b.join('B','six'); c.join('C','other');
  const rows = [['ramp', 1, 4, 6, 3], ['big', 2, 3, -4, 0]];
  a.write({ t:'ramps', id:800, a:rows }); tick();
  assert.deepEqual(b.last('ramps'), { t:'ramps', id:owner.id, a:rows });
  assert.equal(c.last('ramps'), undefined);
  for (const v of [[['wall', 1, 2, 3, 4]], [['big', 1, null, 3, 0]], Array(61).fill(rows[0])]) {
    a.write({ t:'ramps', a:v }); tick();
  }
  assert.equal(b.all('ramps').length, 1);
  const late = connect(); late.join('D', 'six');
  assert.deepEqual(late.last('ramps').a, rows);
  a.write({ t:'ramps', a:[] }); tick();
  assert.deepEqual(late.last('ramps').a, []);
  assert.deepEqual(b.last('ramps').a, []);
});
