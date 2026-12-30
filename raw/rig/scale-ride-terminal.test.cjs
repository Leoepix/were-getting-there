const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/../../js/train.js','utf8');
const {railLeadS}=vm.runInNewContext(code.slice(code.indexOf('function railLeadBounds'),code.indexOf('function placeTrain'))+';({railLeadS})',{dim:l=>l,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});

test('B2 can use the Broad Street local tail only at their shared NRG terminal',()=>{
  const local={id:'B',tail:[96,62],st:[{}]};
  const line={id:'B2',kind:'metro',rails:true,cars:3,L:17,n:2,len:1000,tail:[96,0],dup:[0,1],mate:[null,[local,0]],st:[{twin:local.st[0]}]};
  assert.equal(railLeadS(line,-1,1000),1000);
  assert.equal(railLeadS(line,-1,1200),1018.3);
  line.st[0].twin=null;
  assert.equal(railLeadS(line,-1,1000),956.3);
});

test('metric bus axle motion is continuous at a corner and lane width boundary',()=>{
  const source=fs.readFileSync(__dirname+'/../../js/lines.js','utf8');
  const c=vm.createContext({V3:()=>({}),clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),lerp:(a,b,t)=>a+(b-a)*t});
  vm.runInContext(source,c);
  const bus=vm.runInContext('DS=2/.3;Object.assign(Object.create(Line.prototype),{st:[],n:3,X:[0,7,7],Z:[0,0,7],O:[1,2,3],rails:false})',c);
  for(const s of [1/.3,2/.3]){
    const x=s-.0001,y=s+.0001;
    const p=bus.pos(x,bus.off(x)),q=bus.pos(y,bus.off(y));
    assert(Math.hypot(p.x-q.x,p.z-q.z)<.001);
  }
});
