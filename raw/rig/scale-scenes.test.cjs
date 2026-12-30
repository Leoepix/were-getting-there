'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');

test('separate street coordinate systems across room joins and poses', () => {
  const root = path.resolve(__dirname, '../../server');
  const req = require('node:module').createRequire(path.join(root,'server.js'));
  const hub = new EventEmitter();
  vm.runInNewContext(fs.readFileSync(path.join(root,'server.js'),'utf8'), {
    __dirname:root, process:{env:{},argv:['--local']},
    setInterval:()=>({unref(){}}),setTimeout(){},clearTimeout(){},
    require(id) {
      if(id==='http') return {createServer:()=>Object.assign(new EventEmitter(),{listen(){}})};
      if(id==='./lib/ws.js') return {WebSocketServer:class {constructor(){return hub;}}};
      return req(id);
    }
  });
  const join=(room,scale)=>{
    const messages=[];
    const socket=Object.assign(new EventEmitter(),{readyState:1,bufferedAmount:0,send:s=>messages.push(JSON.parse(s))});
    hub.emit('connection',socket);
    socket.emit('message',JSON.stringify({t:'join',room,scale,world:1}));
    return messages[0];
  };
  assert.equal(join('old').t,'hi');
  assert.equal(join('old',1).t,'no');
  assert.equal(join('new',1).scale,1);
  assert.equal(join('new',1).t,'hi');
  assert.equal(join('new').t,'no');
  assert.equal(join('new',2).t,'no');
  const street=req('./room.js')(()=>{},()=>{});
  for(const x of [-50000,14001,22000,50000,60000,62000,65000,67000]) {
    const q={world:true,p:[x,0,0],room:new Map()};
    street.pose(q,{open:true});
    assert.equal(q.open,x<=50000,'street eligibility at '+x);
  }
});
