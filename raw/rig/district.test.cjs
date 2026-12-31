const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const js = name => fs.readFileSync(require.resolve('../../js/'+name+'.js'),'utf8');
const load = search => {
  const ctx = vm.createContext({geoXZ:require('../../js/scale.js').project,CityScale:require('../../js/scale.js'),Live:{on:false},
    location: {search}, clamp:(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),
    V3:()=>({}), tkey:(i,j)=>i*4096+j, TILE:128,
    fkey:(x,z)=>Math.floor(x/32)*8192+Math.floor(z/32)
  });
  const city=js('city');
  return vm.runInContext(city.slice(0,city.indexOf('const RS ='))+js('district-data')+
    js('district')+';({data:DISTRICTS,city:District})',ctx);
};

test('curb sections never bridge a junction or draw past tile boundaries',()=>{
  const {city}=load('');
  const spans=[];
  city.clearSpans(4,27,[[1,6],[10,14],[11,18],[24,28]],(a,b)=>spans.push([a,b]));
  assert.deepEqual(spans,[[6,10],[18,24]]);
});

test('all restored street segments are indexed, with walks excluded from tyre grip',()=>{
  const {city}=load('');
  assert.ok(city.roads.length>2000);
  const totals=new Set();
  let length=0;
  for(const road of city.roads) {
    totals.add(road.kind);
    assert.ok(road.len>0 && road.i<0);
    length+=road.len;
    for(const s of [0,road.len*.5,road.len]){
      const {x,z}=road.pos(s);
      assert.ok(city.near(x,z).d<.001);
      assert.notEqual(city.near(x,z,0,true)?.r.kind,'walk');
    }
  }
  assert.equal(totals.size,6);
  let rendered=0;
  for(const runs of city.runs.values()) for(const [,a,b] of runs) rendered+=b-a;
  assert.ok(Math.abs(rendered-length)<1e-5);
});

test('site dimensions and ownership are independent of streamed detail',()=>{
  const {data}=load('');
  const centers=new Set();
  for(const [key,rows] of Object.entries(data.tiles)) for(const [x,z,w,d,a,fl,i] of rows) {
    assert.equal(Math.floor(x/128)*4096+Math.floor(z/128),+key);
    assert.ok(w>0 && d>0 && Number.isFinite(a) && fl>=2 && data.names[i]);
    assert.ok(!centers.has(x+','+z));
    centers.add(x+','+z);
  }
  assert.ok(centers.size>20000);
  for(const n of ['FISHTOWN','WEST_KENSINGTON','UNIVERSITY_CITY','NORTHERN_LIBERTIES'])
    assert.ok(!data.names.includes(n));
});

test('original map and bake modes omit district additions',()=>{
  for(const query of ['?originalCity','?bake=1','?nojoin=1','?noramp=1']){
    const {city}=load(query);
    assert.equal(city.roads.length,0);
    const tile={};
    city.plan(tile);
    assert.deepEqual(tile,{});
  }
});

test('flush facade panels face outward and preserve the illuminated window',()=>{
  const ctx=vm.createContext({CityScale:require('../../js/scale.js'),
    location:{search:''},DISTRICTS:{remove:[],dress:{},tiles:{},roads:[]},
    Gfx:{q:'high',L:{lite:'lite',phone:'phone'}},
    T3:{Matrix4:class {makeRotationY(){return this}setPosition(){return this}}}
  });
  const detail=vm.runInContext(js('district')+';District.detail',ctx);
  const panels=[];
  const g={box(){},bx(){},quad(...args){panels.push(args)}};
  const tile={lots:[{k:'infill',w:4,h:9,d:6,ry:0,x:0,y:0,z:0,q:3,st:2,district:'INDUSTRIAL'}]};
  detail(tile,g,true);
  assert.ok(panels.some(p=>p[5]>.5));
  assert.ok(panels.some(p=>p[0][2]<0));
  for(const [a,b,c,d] of panels) {
    assert.ok((b[0]-a[0])*(d[1]-a[1])*a[2]>0);
    assert.equal(c[2],a[2]);
  }
  assert.equal(g.base,null);
  panels.length=0;
  detail(tile,g,false);
  assert.equal(panels.length,1);
});

test('evicting a parent tile releases even parked groups that never updated',()=>{
  const life=js('life'),util=js('util');
  class Group {
    constructor(){this.children=[];this.userData={}}
    add(o){o.parent=this;this.children.push(o)}
    traverse(visit){visit(this);for(const child of this.children)child.traverse(visit)}
  }
  const {Parked,disposeTree}=vm.runInNewContext(
    life.slice(life.indexOf('const Parked ='),life.indexOf('const housePaint'))+
    util.slice(util.indexOf('function disposeTree'),util.indexOf('/* ---------- canvas textures'))+
    ';({Parked,disposeTree})',{T3:{Group},parkedBatch:()=>new Group()});
  const tile=new Group(),other=Parked.group([[20,40]]);
  tile.add(Parked.group([[0,0],[12,4]]));
  assert.equal(Parked.all.size,2);
  disposeTree(tile);
  assert.equal(Parked.all.size,1);
  assert.ok(Parked.all.has(other));
  disposeTree(other);
  assert.equal(Parked.all.size,0);
});

test('grouped walls respect mobile streaming range, hysteresis and damage',()=>{
  const Gfx={q:'lite',L:{lite:'lite',phone:'phone'}};
  const lod=vm.runInNewContext(js('district')+';District.lod',{CityScale:require('../../js/scale.js'),
    Gfx,location:{search:''},DISTRICTS:{remove:[],dress:{},tiles:{},roads:[]}
  });
  const t={shell:{},blocks:{visible:false}};
  lod(t,2.2);assert.ok(t.blocks.visible && !t.shell.visible);
  lod(t,2);assert.ok(t.blocks.visible);
  lod(t,1.8);assert.ok(!t.blocks.visible && t.shell.visible);
  Gfx.q='high';lod(t,2.3);assert.ok(t.shell.visible);
  lod(t,3.2);assert.ok(t.blocks.visible);
  t.blocks.damaged=true;lod(t,4);assert.ok(t.shell.visible && !t.blocks.visible);
});
