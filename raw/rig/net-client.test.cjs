// node --test raw/rig/net-client.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const script = fs.readFileSync(path.join(__dirname, '../../js/net.js'), 'utf8');

// Run the real network client in a fresh room with a manual clock and no network.
function setup(page = 'http://localhost:8123/') {
  const sockets = [], timers = new Set(), storage = new Map(), elements = new Map();
  const writes = [], pins = [{ name: 'Home' }];
  class Socket {
    readyState = 0;
    sent = [];
    constructor(url) { this.url = url; sockets.push(this); }
    open() { this.readyState = 1; this.onopen?.(); }
    send(data) { assert.equal(this.readyState, 1); this.sent.push(JSON.parse(data)); }
    receive(obj) { this.onmessage?.({ data: JSON.stringify(obj) }); }
    close() { this.readyState = 3; this.onclose?.(); }
  }
  function element() {
    return {
      style: {}, value: '', children: [], classList: { toggle() {} }, focus() {},
      get firstChild() { return this.children[0]; },
      set innerHTML(value) { writes.push(value); this.children = []; },
      append(...nodes) {
        for (const n of nodes) if (typeof n === 'object') n.parent = this;
        this.children.push(...nodes);
      },
      replaceChildren() { this.children = []; },
      remove() { if (this.parent) this.parent.children = this.parent.children.filter(n => n !== this); }
    };
  }
  const $ = id => elements.get(id) || null;
  for (const id of ['hud', 'chat-feed', 'chat-button', 'net-say', 'net-r', 'net-s', 'net-n', 'net-go', 'net-edit', 'net-chat']) elements.set(id, element());
  const UI = {
    toast() {}, pause() {},
    card(html) {
      this.open = html ? 'card' : null;
      if (html) writes.push(html);
      for (const id of ['room-chat', 'chat-close', 'chat-info', 'chat-log', 'chat-form', 'chat-input']) {
        if (html) elements.set(id, element());
        else elements.delete(id);
      }
    }
  };
  const Game = { mode: 'street', save: {look:3}, P: {x:0,y:0,z:0,yaw:0}, step() {}, playing: () => !UI.open };
  const draw = { projections:0 };
  const { Net, RoomChat, cityPins } = vm.runInNewContext(script + '\n({ Net, RoomChat, cityPins })', {
    $, document: { body: element(), createElement: element }, location: new URL(page), URL, WebSocket: Socket, addEventListener() {},
    UI, cityPins: () => pins, Inp: { k: new Set(), flush() {} },
    localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    Game, Sand: {on:false}, innerWidth:800, innerHeight:600,
    W: { cam: {getWorldPosition: p => p.set(0,0,0)} }, angDiff: (a,b) => b-a,
    V3: () => ({
      set(x,y,z) { this.x=x; this.y=y; this.z=z; return this; },
      project() { draw.projections++; return this.set(0,0,0); }
    }),
    setTimeout(f) { timers.add(f); return f; }, clearTimeout(f) { timers.delete(f); }
  });
  function tick() { for (const f of [...timers]) if (timers.delete(f)) f(); }
  function join(name = 'Lee', room = 'six') {
    Net.join({ name, room, server: '' });
    const ws = sockets.at(-1);
    ws.open();
    ws.receive({ t: 'hi', name, room, id: 1 });
    return ws;
  }
  return { $, Net, Game, UI, draw, RoomChat, sockets, tick, join, writes, cityPins, storage };
}

test('walking speed uses the current sample interval and sends at 10 Hz across frame rates', () => {
  for (const fps of [30,60,75,144]) {
    const {Net,Game,join} = setup(), w = join();
    Net.sendPose();
    for (let i=1;i<=fps;i++) {
      Game.P.x = 3*i/fps;
      Net.tick(1/fps);
    }
    const samples = w.sent.filter(m=>m.t==='p');
    assert.equal(samples.length,11,'initial pose plus 10 updates at '+fps+' fps');
    for (const m of samples.slice(1)) assert.ok(Math.abs(m.p[4]-3)<1e-6);
    Net.tick(.1);
    assert.equal(w.sent.at(-1).p[4],0);
    Game.veh = {type:'car',mot:'commuter',v:30};
    Net.tick(.1);
    assert.equal(w.sent.at(-1).p[4],30);
    Game.veh = null;
    Game.P.x += 3;
    Net.tick(.1);
    assert.equal(w.sent.at(-1).p[4],0);
  }
});

test('slow links skip old positions, keep chat and resume with the latest position only', () => {
  const {Net,Game,join} = setup(), w = join();
  Net.sendPose(); w.bufferedAmount = 20000;
  for (let i=1;i<=40;i++) { Game.P.x = i; Net.tick(.025); }
  Net.send({t:'chat',text:'still here'});
  assert.deepEqual(w.sent.map(m=>m.t),['join','p','chat']);
  w.bufferedAmount = 0;
  Net.tick(.025);
  assert.equal(w.sent.at(-1).p[0],40);
  Net.tick(.025);
  assert.equal(w.sent.length,4);
});

test('remote pedestrians keep a single shader clock and a congested host skips fresh crowd and car snapshots', () => {
  const {Net,join} = setup(), w = join(), p = {v:0,k:0};
  const scripts = ['room-crowd','room-traffic'].map(name =>
    fs.readFileSync(path.join(__dirname,'../../js/'+name+'.js'),'utf8')).join('\n');
  const {RoomCrowd,RoomTraffic} = vm.runInNewContext(scripts+'\n({RoomCrowd,RoomTraffic})',{
    Net, Peds:{a:[p],k:4}, Cars:{a:[]}, Folk:{}, Hit:{}, Steal:{}, performance:{now:()=>1000},
    updatePeds(){}, updateCars(){}, hidePed(p){p.r=null;}, drawStreetPed(){}, showStreetPools(){}, angDiff:(a,b)=>b-a
  });
  RoomCrowd.frame({leader:2});
  const step = x => RoomCrowd.receive({t:'crowd',id:2,a:[[0,1,x,0,0,0,1,1,.62,1,60]]});
  step(2); step(3);
  for(let i=0;i<10;i++) RoomCrowd.draw(.01);
  assert.ok(p.x>2 && p.x<3);
  assert.equal(p.ph,.62);
  const lead = () => { for (const pool of [RoomCrowd, RoomTraffic]) pool.frame({leader:1,followers:true}); };
  w.bufferedAmount=20000;
  lead();
  assert.deepEqual(w.sent.map(m=>m.t),['join']);
  w.bufferedAmount=0;
  lead();
  assert.deepEqual(w.sent.map(m=>m.t),['join','crowd','traffic']);
});

test('peer pins keep moving at distance without projecting tags or rewriting unchanged strides', () => {
  const {Net,join,draw,UI,cityPins} = setup(), w = join();
  let uploads = 0, positions = 0;
  Net.make = q => {
    q.m = {position:{set(){positions++;}},rotation:{}};
    q.own = 1; q.ph = {setXYZ(){uploads++;}};
  };
  const move = (x,v,driver=0) => w.receive({t:'s',a:[[2,'Lee',0,'','',x,0,0,0,v,{driver}]]});
  move(5,2);
  for (let i=0;i<10;i++) Net.tick(.01);
  const peer = Net.a.get(2);
  assert.equal(uploads,1);
  assert.equal(peer.tag.style.display,'block');
  assert.equal(draw.projections,10);
  move(900,0);
  for (let i=0;i<10;i++) Net.tick(.01);
  assert.equal(positions,10); assert.equal(uploads,1); assert.equal(draw.projections,10);
  assert.equal(peer.m.visible,false); assert.equal(peer.tag.style.display,'none');
  assert.equal(cityPins().at(-1).x,900);
  move(5,0,1); Net.tick(.01);
  assert.equal(peer.m.visible,false); assert.equal(positions,10);
  UI.open = 'card';
  move(5,0); Net.tick(.01);
  assert.equal(uploads,2); assert.equal(peer.m.visible,true); assert.equal(draw.projections,10);
  UI.open = null; Net.tick(.01);
  assert.equal(peer.tag.style.display,'block'); assert.equal(draw.projections,11);
});

test('join addresses accept a bare LAN IP or pasted game and WebSocket URLs', () => {
  const { Net } = setup();
  for (const [input, expected] of [
    ['', 'ws://localhost:8123/play'],
    [' 192.0.2.15 ', 'ws://192.0.2.15:8123/play'],
    ['192.0.2.15/', 'ws://192.0.2.15:8123/play'],
    ['192.0.2.15:9090', 'ws://192.0.2.15:9090/play'],
    ['http://192.0.2.15:8123/index.html', 'ws://192.0.2.15:8123/play'],
    ['https://game.example/index.html?room=six#join', 'wss://game.example/play'],
    ['ws://192.0.2.15:9090/play/', 'ws://192.0.2.15:9090/play'],
    ['wss://game.example:7443/play/?a=1#hash', 'wss://game.example:7443/play']
  ]) assert.equal(Net.url(input), expected, input);
  assert.equal(setup('https://game.example:7443/').Net.url(''), 'wss://game.example:7443/play');
  assert.throws(() => Net.url('ftp://game.example/'));
  assert.throws(() => Net.url('https://user@game.example/'));
});

test('a dropped connection retries, but leaving or replacing the room invalidates stale callbacks', () => {
  const { Net, RoomChat, sockets, tick, join } = setup();
  const a = join();
  assert.deepEqual(a.sent[0], { t: 'join', world: 1, name: 'Lee', room: 'six', look: 3 });
  a.close();
  tick();
  assert.equal(sockets.length, 2);
  const retry = sockets[1];
  retry.open();
  assert.deepEqual(retry.sent[0], a.sent[0]);
  retry.close();
  const b = join('Sam', 'new');
  tick();
  retry.onopen?.();
  assert.equal(b.sent.length, 1);
  retry.receive({ t: 'hi', name: 'Lee', room: 'six', id: 9 });
  retry.receive({ t: 'chat', id: 2, name: 'Kim', text: 'from the old room' });
  retry.onclose?.();
  assert.equal(Net.ws, b);
  assert.equal(Net.room, 'new');
  assert.equal(Net.id, 1);
  assert.equal(RoomChat.history.length, 0);
  b.close();
  Net.leave();
  tick();
  assert.equal(Net.ws, null);
  assert.equal(sockets.length, 3);
});

test('a rejected join ignores early chat and stops reconnecting', () => {
  const { Net, RoomChat, sockets, tick } = setup();
  Net.join({ name: 'Lee', room: 'six', server: '192.0.2.15' });
  const w = sockets[0];
  assert.equal(w.url, 'ws://192.0.2.15:8123/play');
  w.open();
  w.receive({ t: 'chat', id: 2, name: 'Kim', text: 'Too soon' });
  assert.equal(RoomChat.history.length, 0);
  w.receive({ t: 'no', why: 'That room is full.' });
  tick();
  assert.equal(Net.want, null);
  assert.equal(Net.ws, null);
  assert.equal(sockets.length, 1);
});

test('rosters announce names before movement, rename tags and discard departed peers', () => {
  const { $, Net, join, cityPins } = setup();
  const w = join();
  const roster = (...peers) => w.receive({ t: 'roster', a: [[1, 'Lee'], ...peers] });
  roster([2, 'Kim']);
  assert.equal(Net.roster.get(2), 'Kim');
  assert.match($('net-say').textContent, /Lee \(you\), Kim/);
  w.receive({ t: 's', a: [[2, 'Kim', 0, '', '', 1, 2, 3, 0, 0]] });
  const peer = Net.a.get(2);
  assert.equal($('hud').firstChild, peer.tag);
  roster([2, 'Sam']);
  assert.equal(Net.roster.get(2), 'Sam');
  assert.equal(peer.n, 'Sam');
  assert.match(peer.tag.textContent, /Sam/);
  assert.equal(cityPins().at(-1).name, 'Sam');
  assert.equal(cityPins(true).length, 1);
  roster();
  assert.equal(Net.roster.has(2), false);
  w.receive({ t: 's', a: [] });
  assert.equal(Net.a.has(2), false);
  assert.equal($('hud').children.length, 0);
  assert.equal(cityPins().length, 1);
});

test('a name accepted by the room is retained on reconnect', () => {
  const { $, Net, join, tick, sockets } = setup();
  const w = join();
  w.receive({ t: 'roster', a: [[1, 'Lou']] });
  assert.equal(Net.name, 'Lou');
  assert.equal(Net.mem.name, 'Lou');
  assert.equal($('net-n').value, 'Lou');
  w.close();
  tick();
  sockets[1].open();
  assert.equal(sockets[1].sent[0].name, 'Lou');
});

test('sending trims input, skips blank lines and waits for the server echo', () => {
  const { $, RoomChat, join } = setup();
  const w = join();
  RoomChat.open();
  const send = text => {
    $('chat-input').value = text;
    $('chat-form').onsubmit({ preventDefault() {} });
  };
  send('   ');
  send('  On my way  ');
  assert.equal(w.sent.length, 2);
  assert.deepEqual(w.sent[1], { t: 'chat', text: 'On my way' });
  assert.equal($('chat-input').value, '');
  assert.equal(RoomChat.history.length, 0);
  w.receive({ ...w.sent[1], id: 1, name: 'Lee' });
  assert.equal(RoomChat.history.length, 1);
  $('room-chat').onkeydown({ key: 'Escape', stopPropagation() {}, preventDefault() {} });
  assert.equal($('chat-log'), null);
  assert.equal(RoomChat.history.length, 1);
});

test('chat keeps the newest 50 lines as text, never stores them and clears on leave', () => {
  const { $, Net, RoomChat, join, writes, storage, tick } = setup();
  const w = join();
  for (let i = 0; i < 55; ++i) w.receive({ t: 'chat', id: 2, name: 'Kim', text: 'line ' + i });
  const text = '<city-hall>Meet here</city-hall>';
  w.receive({ t: 'chat', id: 2, name: '<rider>Kim</rider>', text });
  assert.equal(RoomChat.history.length, 50);
  assert.equal(RoomChat.history[0].text, 'line 6');
  assert.equal(RoomChat.history.at(-1).text, text);
  assert.equal($('chat-feed').children.length, 3);
  assert.equal($('chat-feed').children.at(-1).children[1], ' ' + text);
  tick();
  assert.equal($('chat-feed').children.length, 0);
  $('chat-button').onclick();
  const log = $('chat-log');
  assert.equal(log.children.length, 50);
  assert.equal(log.children.at(-1).firstChild.textContent, '<rider>Kim</rider>');
  assert.equal(log.children.at(-1).children[1], ' ' + text);
  w.receive({ t: 'chat', id: 1, name: 'Lee', text: 'On my way' });
  assert.equal(log.children.length, 50);
  assert.equal(log.firstChild.children[1], ' line 7');
  assert.equal(log.children.at(-1).className, 'mine');
  assert.ok(!writes.some(s => /<city-hall>|<rider>/.test(s)));
  assert.ok(![...storage.values()].some(s => s.includes('Meet here')));
  Net.leave();
  assert.equal(RoomChat.history.length, 0);
  assert.equal($('chat-log'), null);
});
