// node --test raw/rig/multiplayer.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { EventEmitter } = require('node:events');
const local = '127.0.0.1', wifi = '192.0.2.10', guest = '192.0.2.20';

// Exercise the actual --local request, upgrade and message handlers without opening a port.
function setup(clock = Date, overrides = {}) {
  const listeners = new Map(), ticks = [];
  const modules = {
    './updates.js': () => ({file:u=>path.join(dir,'..',u)}),
    fs, path, './room.js': (tell, send) => require('../../server/room.js')(tell,send,clock), zlib: require('node:zlib'), './lib/qrcode.js': require('../../server/lib/qrcode.js'),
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
    } },
    ...overrides
  };
  const dir = path.join(__dirname, '../../server');
  let encodes = 0;
  vm.runInNewContext(fs.readFileSync(path.join(dir, 'server.js'), 'utf8'), {
    Date: clock, __dirname: dir, process: { env: {}, argv: ['node', 'server.js', '--local'] },
    JSON: {parse:JSON.parse, stringify(o) { encodes++; return JSON.stringify(o); }},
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
  return { lan, connect, listeners, tick: () => ticks.forEach(fn => fn()), encodes: () => encodes };
}

test('concurrent script loads share a read and compression per version, recover from errors and respect HEAD', () => {
  const reads = [], jobs = [];
  let version = 1;
  const {listeners} = setup(Date, {
    fs: {
      stat(f,cb) { cb(null,{size:3,mtimeMs:version,isFile:()=>true}); },
      readFile(f,cb) { reads.push(cb); }
    },
    zlib: { gzip(data,cb) { jobs.push(cb); } }
  });
  function load(method = 'GET', encoding = 'gzip') {
    const reply = {writeHead(status,h) { this.status = status; this.h = h; }, end(body) { this.body = body; }};
    listeners.get(local).emit('request', {method,url:'/js/game.js',headers:{'accept-encoding':encoding}}, reply);
    return reply;
  }
  const a = load(), b = load('HEAD');
  assert.equal(reads.length,1);
  reads[0](null,'v01');
  const c = load(), plain = load('GET','identity');
  assert.equal(jobs.length,1);
  assert.equal(reads.length,2);
  reads[1](null,'v01');
  assert.equal(plain.body,'v01');
  assert.equal(plain.h['content-encoding'],undefined);
  version++;
  const fresh = load();
  reads[2](null,'v02');
  jobs[1](null,'zip2');
  jobs[0](null,'zip1');
  assert.equal(a.body,'zip1'); assert.equal(c.body,'zip1');
  assert.equal(b.body,undefined); assert.equal(b.h['content-length'],4);
  assert.equal(fresh.body,'zip2');
  assert.equal(load().body,'zip2');
  version++;
  const bad = load(), also = load();
  reads[3](new Error('read'));
  assert.equal(bad.status,500); assert.equal(also.status,500);
  const retry = load();
  reads[4](null,'v03'); jobs[2](null,'zip3');
  assert.equal(retry.body,'zip3');
});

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


function rider(connect, name, room = 'crew') {
  const peer = connect();
  peer.write({t:'join',world:1,name,room});
  const {id,world} = peer.last('hi');
  assert.equal(world,1);
  peer.id = id;
  peer.move = (x,more={}) => peer.write({t:'p',open:true,p:[x,20,0,0,0],...more});
  peer.move(0);
  return peer;
}

test('a full neighborhood encodes each shared snapshot once and keeps patrol visibility per recipient', () => {
  const {connect,tick,encodes} = setup();
  const riders = Array.from({length:16},(_,i)=>rider(connect,'Rider '+i));
  const [host,b,c,...others] = riders;
  for (const p of riders) p.move(0,{ambient:true});
  let before = encodes();
  tick();
  assert.equal(encodes()-before,2); // one leader and 15 followers
  assert.equal(host.last('s').followers,true);
  for (const p of riders.slice(1)) {
    assert.equal(p.last('s').leader,host.id);
    assert.equal(p.last('s').followers,false);
  }
  const cars = Array.from({length:40},(_,i)=>[i,123,1,20,3,0,0,20,0xffffff,.9,56]);
  before = encodes();
  host.write({t:'traffic',a:cars});
  assert.equal(encodes()-before,1);
  for (const p of riders.slice(1)) assert.deepEqual(p.last('traffic').a,cars);
  assert.equal(host.last('traffic'),undefined);

  // Two followers of one leader straddle the 850 unit visibility limit.
  const units = [[1,1,849,20,0,0,1,0]];
  others[0].move(849,{ambient:true,units});
  b.move(4,{ambient:true}); c.move(-4,{ambient:true});
  tick();
  assert.deepEqual(b.last('s').units,[[others[0].id,units]]);
  assert.equal(c.last('s').units,undefined);
  assert.equal(others[0].last('s').units,undefined);
  assert.equal(others[0].last('s').leader,others[0].id);
});

test('returning to a group cannot revive hits on stale vehicle slots', () => {
  const {connect,tick} = setup();
  const host = rider(connect,'A'), follower = rider(connect,'B');
  host.move(0,{ambient:true}); follower.move(1,{ambient:true}); tick();
  host.write({t:'traffic',a:[[1,4,0,20,0,0,0,0,0,1,100]]});
  const hit = {t:'trafficHit',id:host.id,slot:1,serial:4,part:0,power:30};
  follower.write(hit);
  assert.equal(host.all('trafficHit').length,1);
  follower.move(200,{ambient:true}); tick();
  follower.move(1,{ambient:true}); tick();
  follower.write(hit);
  assert.equal(host.all('trafficHit').length,1);
});

test('boarding is proximity limited, exclusive and follows the driver until exit or disconnect', () => {
  const {connect,tick} = setup();
  const a = rider(connect,'Driver'), b = rider(connect,'One'), c = rider(connect,'Two'), d = rider(connect,'Three');
  const car = {k:'commuter',seats:2,radio:[2,113,85],look:4,sky:[70000,1]};
  const board = q => q.write({t:'seat',id:a.id});
  a.move(80,car); board(b);
  a.move(1,{...car,p:[1,20,0,0,5]}); board(b);
  assert.equal(b.all('busy').length,2);
  a.move(1,car); board(b); board(c); board(d);
  assert.equal(b.last('seat').seat,1);
  assert.equal(c.last('seat').seat,2);
  assert.ok(d.last('busy'));
  b.move(200); a.move(100,car); tick();
  const s = d.last('s');
  assert.equal(s.a[1][5],100);
  assert.equal(s.a[1][10].driver,a.id);
  assert.deepEqual(s.a[0][10].radio,car.radio);
  assert.equal(s.a[0][2],4);
  assert.deepEqual(s.sky,[a.id,...car.sky]);
  c.write({t:'seat',id:0}); d.move(101); board(d);
  assert.equal(d.last('seat').seat,2);
  a.move(100);
  assert.equal(d.last('seat').id,0);
  a.move(100,car); board(d); a.close();
  assert.equal(d.last('seat').id,0);
});
test('room combat uses the sender, target and range, plus real active units', () => {
  const {connect,tick} = setup();
  const a = rider(connect,'A'), b = rider(connect,'B'), c = rider(connect,'C','away'), d = rider(connect,'D');
  const hit = {t:'strike',id:b.id,power:36,part:1};
  c.write(hit); a.write({...hit,power:5000}); a.write({...hit,unit:1});
  a.move(300); a.write(hit); a.move(7); a.write({...hit,melee:true});
  assert.equal(b.all('strike').length,0);
  a.write(hit); a.write(hit);
  assert.deepEqual(b.all('strike'),[{...hit,id:a.id,unit:0}]);
  const units = [[1,2,20,20,0,1,2,1234],[2,0,31,20,3,3,30,0]];
  b.move(0,{units}); tick();
  assert.deepEqual(a.last('s').units,[[b.id,units]]);
  assert.equal(c.last('s').units,undefined);
  assert.equal(b.last('s').units,undefined);
  d.write({...hit,unit:1});
  assert.equal(b.last('strike').unit,1);
  b.move(0,{units:[...units,[1,2,20,null,0,1,2,1234]]}); tick();
  assert.equal(a.last('s').units,undefined);
});
test('shared destruction sums damage, replays totals, resets and stays in the room', () => {
  const {connect} = setup();
  const a = rider(connect,'A'), b = rider(connect,'B'), outsider = rider(connect,'X','elsewhere');
  const shot = {t:'district',a:[['lot',100,200,500],['prop',10,20,222],['station',20,30,999],['car',90100,20,999]]};
  a.write(shot); b.write(shot);
  assert.deepEqual(a.last('district').a,[['lot',100,200,1000],['prop',10,20,444]]);
  assert.equal(outsider.last('district'),undefined);
  const late = rider(connect,'C');
  assert.deepEqual(late.last('district'),b.last('district'));
  a.write({t:'rebuild'}); assert.ok(late.last('rebuild'));
  assert.equal(rider(connect,'D').last('district'),undefined);
  a.write(shot);
  a.close(); b.close(); late.close();
  assert.equal(outsider.last('district'),undefined);
});
test('moving props, pulse, explosions and wrecks cannot escape the room or echo to their sender', () => {
  const {connect,tick} = setup();
  const a = rider(connect,'A'), b = rider(connect,'B'), c = rider(connect,'C','elsewhere');
  const rows = [['crate',12,1,20,5,.23],['wall',13,1,21,2,0]];
  a.write({t:'objects',a:rows});
  const late = rider(connect,'Late');
  assert.deepEqual(late.last('objects'),{t:'objects',id:a.id,a:rows});
  a.write({t:'objects',a:[['unknown',1,2,3,4,5]]});
  b.write({t:'objectHit',id:a.id,i:12,power:25});
  b.write({t:'objectHit',id:a.id,i:1,power:25});
  assert.deepEqual(a.all('objectHit'),[{t:'objectHit',i:12,power:25}]);
  for (const m of [{t:'blast',a:[1,2,3,6,120]},{t:'wreck',model:'commuter',a:[1,2,3,0]},{t:'pulse',id:'studio'}]) {
    a.write(m);
    assert.ok(b.last(m.t)); assert.equal(a.last(m.t),undefined); assert.equal(c.last(m.t),undefined);
  }
  a.write({t:'blast',a:[1,2,3,1000,50000]}); a.write({t:'pulse',id:'bad'});
  assert.equal(b.all('blast').length,1); assert.equal(b.all('pulse').length,1);
  for (const radio of [['my song.mp3',0,100],[123456,0,50],[1,-2,50],[0,0,120]]) {
    a.move(0,{k:'commuter',seats:3,radio}); tick();
    assert.equal(b.last('s').a[0][10].radio,null);
  }
});

test('street groups share traffic, crowds and interactions only with the local leader', () => {
  let now = 5000;
  const {connect,tick} = setup({now:()=>now});
  const a = rider(connect,'Driver'), b = rider(connect,'Buddy'), c = rider(connect,'Away');
  const ambient = {ambient:true,sky:[50000,1]};
  a.move(0,{...ambient,k:'commuter',seats:3,radio:[1,330,80]});
  b.move(3,ambient); c.move(150,ambient); tick();
  assert.equal(a.last('s').followers,true);
  assert.equal(b.last('s').leader,a.id);
  assert.equal(c.last('s').leader,c.id);
  const traffic = {t:'traffic',a:[[0,3,1,20,3,0,0,20,0xffffff,.9,56]]};
  const crowd = {t:'crowd',a:[[0,1,2,20,3,1,.99,1.3,4.44,1,60]]};
  a.write(traffic); a.write(crowd); b.write(traffic); c.write(crowd);
  assert.deepEqual(b.last('traffic'),{...traffic,id:a.id});
  assert.deepEqual(b.last('crowd'),{...crowd,id:a.id});
  assert.equal(c.last('traffic'),undefined); assert.equal(a.last('crowd'),undefined);
  const tag = {t:'crowdHit',id:a.id,slot:0,serial:1,part:1,power:22,d:[1,0,0],force:4,down:false};
  c.write(tag); b.write({...tag,serial:2}); b.write({...tag,force:1000}); b.write(tag);
  assert.deepEqual(a.all('crowdHit'),[{...tag,id:b.id}]);
  const take = {t:'trafficHit',id:a.id,slot:0,serial:3,part:5,power:0};
  b.write(take); a.write({...take,id:b.id,part:6});
  assert.equal(a.last('trafficHit').id,b.id);
  assert.equal(b.last('trafficHit').part,6);
  b.write({t:'seat',id:a.id}); assert.equal(b.last('seat').seat,1);
  now += 1600;
  b.move(2,ambient); tick();
  assert.equal(b.last('seat').id,0);
  assert.equal(b.last('s').leader,b.id);
  assert.equal(b.last('s').sky[0],b.id);
  assert.equal(b.last('s').a[0][10].radio,null);
});
test('a share can only be returned by its current driver and disconnects release it', () => {
  const {connect} = setup();
  const a = rider(connect,'A'), b = rider(connect,'B'), ask = {t:'share',i:5};
  a.write(ask); b.write(ask);
  assert.equal(b.last('share').id,a.id);
  b.write({...ask,p:null}); assert.equal(a.last('share').id,a.id);
  a.write({...ask,p:[1,2,3,4,59]}); assert.equal(b.last('share').id,0);
  b.write(ask); b.close();
  const late = rider(connect,'C');
  assert.deepEqual(late.last('share'),{...ask,id:0,p:[1,2,3,4,59]});
  late.write({...ask,i:800});
  assert.equal(late.all('share').length,1);
});
