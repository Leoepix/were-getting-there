const test = require('node:test');
const assert = require('node:assert/strict');
const ScaleSave = require('../../js/scale-save.js');

const ride = {
  v:1, pos:[12,-6,.7], wp:{x:3,z:6,n:'Pin'}, loc:['B',7,'Station'],
  plus:{r:[{id:'X',t:'rail',p:[[3,9,1,'Station'],[6,-12,0]]}]},
  stats:{dist:300,time:502}, sb:{put:[['box',-9,0,2]],g:.8},
  homes:[3], garage:[{id:2,hp:50}], cash:82, extra:{x:3,z:8}
};
const project = (x,z) => [x/.3+1,z/.3-1];

function memory(record=ride) {
  const data = new Map([['wgt', JSON.stringify(record)]]);
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}

test('metric import only projects geographic fields, preserving metadata and track mileage',()=>{
  const next=ScaleSave.convert(ride,project);
  assert.deepEqual(next,{...ride,coordinateVersion:2,pos:[41,-21,.7],wp:{x:11,z:19,n:'Pin'},
    stats:{dist:1000,time:502},sb:{put:[['box',-29,-1,2]],g:.8},
    plus:{r:[{id:'X',t:'rail',p:[[11,29,1,'Station'],[21,-41,0]]}]}});
  assert.deepEqual(ride.pos,[12,-6,.7]);
  assert.deepEqual(ScaleSave.convert({v:1,loc:['L',0]},project),{v:1,loc:['L',0],coordinateVersion:2});
});

const metric={metric:true,save:'wgt-metric-preview',dev:'wgt-dev-metric-preview',fromLegacy:project};

test('opt-in import is read-only and preview data wins even before version stamps',()=>{
  const db=memory(), before=db.getItem('wgt');
  assert.equal(ScaleSave.read(db,{metric:false,save:'wgt'}),before);
  assert.equal(ScaleSave.read(db,metric,'wgt-dev'),null);
  const dev={pins:[{x:3,z:6,a:1}],r:[{x:3,z:6}]};
  db.setItem('wgt-dev',JSON.stringify(dev));
  assert.deepEqual(JSON.parse(ScaleSave.read(db,metric,'wgt-dev')),{...dev,pins:[{x:11,z:19,a:1}],coordinateVersion:2});
  const s=ScaleSave.read(db,metric);
  assert.equal(JSON.parse(s).coordinateVersion,2);
  assert.equal(db.getItem(metric.save),null);
  assert.equal(db.getItem('wgt'),before);
  assert.equal(db.getItem('wgt-dev'),JSON.stringify(dev));
  db.setItem(metric.save,s);
  assert.equal(ScaleSave.read(db,{...metric,fromLegacy:assert.fail}),s);
  db.setItem(metric.save,before);
  assert.equal(ScaleSave.read(db,metric),before);
  assert.deepEqual(ScaleSave.convert(JSON.parse(s),assert.fail),JSON.parse(s));
});

test('malformed legacy data never overwrites a ride',()=>{
  for (const record of [{...ride,coordinateVersion:3},{v:1,sb:{put:[['box',1]]}},{...ride,wp:{x:null,z:3}}]) {
    const db=memory(record);
    assert.throws(()=>ScaleSave.read(db,metric));
    assert.equal(db.getItem('wgt'),JSON.stringify(record));
    assert.equal(db.getItem(metric.save),null);
  }
  assert.throws(()=>ScaleSave.convert(ride,()=>[NaN,1]));
});

test('resume loads collision first, avoids water, live and fixed obstacles, and falls back to a station',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const order=[];
  let blocked=false;
  const ctx=vm.createContext({
    TN:100,TG:10,TX0:-500,TZ0:-500,Far:{C:[-900,0]},V3:(x,y,z)=>({x,y,z}),
    streamWorld:()=>order.push('world'),Game:{stations:()=>order.push('stations')},streamNear:()=>order.push('near'),
    groundY:()=>{assert.equal(order.at(-1),'near');return 0;},
    isWater:x=>x<0,deckAt:()=>false,pierY:()=>-1e5,terr:()=>0,waterY:()=>3,
    solidAt:()=>blocked,collide:q=>q.x<1,collideLive:q=>q.z<0
  });
  const api=vm.runInContext(fs.readFileSync(require.resolve('../../js/scale-save.js'),'utf8')+'\nScaleSave',ctx);
  const save={pos:[-2,0,1.2],loc:['L',5]};
  api.prepareResume(save);
  assert.deepEqual(order,['world','stations','near']);
  assert.ok(save.pos[0]>=1 && save.pos[1]>=0 && save.pos[2]===1.2);
  blocked=true;api.prepareResume(save);assert.equal(save.pos,null);
  assert.deepEqual(save.loc,['L',5]);
});
