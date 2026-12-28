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
  const { Net, RoomChat, cityPins } = vm.runInNewContext(script + '\n({ Net, RoomChat, cityPins })', {
    $, document: { body: element(), createElement: element }, location: new URL(page), URL, WebSocket: Socket, addEventListener() {},
    UI, cityPins: () => pins, Inp: { k: new Set(), flush() {} },
    localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    Game: { mode: 'street', save: { look: 3 }, step() {}, playing: () => !UI.open },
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
  return { $, Net, RoomChat, sockets, tick, join, writes, cityPins, storage };
}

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
