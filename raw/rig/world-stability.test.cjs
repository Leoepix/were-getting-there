'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T3=require('../../lib/three.min.js');
const src=f=>fs.readFileSync(__dirname+'/../../js/'+f+'.js','utf8');
const section=(f,a,b)=>{const s=src(f);return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));};
test('terminal train bodies stay inside the actual rendered track bounds',()=>{
  const c=vm.createContext({T3,dim:l=>l,V3:()=>new T3.Vector3(),clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});
  vm.runInContext(section('train','function railLeadBounds','// Test an NPC bus'),c);
  const l={rails:true,kind:'metro',tail:[34,20],len:1000,cars:3,L:17};
  c.l=l;const run=s=>vm.runInContext(s,c);
  assert(Math.abs(run('railLeadS(l,1,-170)')-9.7)<1e-8);
  const end=run('railLeadS(l,-1,1200)');
  assert(Math.abs(end+2*17.6+8.5-1020)<1e-8);
  assert.equal(run('railLeadS(l,1,500)'),500);
  c.l={...l,kind:'tram',cars:1,L:15,tail:[1,1]};
  assert.equal(run('railLeadS(l,-1,0)'),6.5);
});
test('NPC bus rejects a wall or another bus, allows different decks, resumes after clearance',()=>{
  const c=vm.createContext({T3,dim:l=>l,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),V3:()=>new T3.Vector3()});
  vm.runInContext(`
    const Hail={a:[]},Cars={a:[]},CC=10,COL=new Map(),ckey=(i,j)=>i*100+j;
    let wall=false;
    function collide(p,r){return wall&&p.z>8&&p.z<13&&p.y<3;}
    const l={kind:'bus',L:12.5,fl:.72,street:true,len:300,off:()=>0,y:()=>0,pos:(s,o,p)=>p.set(o,0,s)};
    const T={line:l,s:0,dir:1,v:5};
  `,c);
  vm.runInContext('const _a=new T3.Vector3(),_b=new T3.Vector3();'+section('train','function placeCar','const LINESAY')+section('train','const busProbe','function setDoors'),c);
  const run=s=>vm.runInContext(s,c);
  assert(run('busAdvance(T,2)'));assert.equal(run('T.s'),2);
  run('wall=true');assert(!run('busAdvance(T,5)'));assert.equal(run('T.s'),2);
  run('wall=false; const other={line:l,cars:[{root:new T3.Group()}]};other.cars[0].root.position.set(0,.72,12);Hail.a.push({T:other,l});');
  assert(!run('busAdvance(T,2)'));
  assert(!run('busAdvance(T,30)'),'a long step cannot jump past the other bus');assert.equal(run('T.s'),2);
  run('other.cars[0].root.position.y=10');assert(run('busAdvance(T,2)'));
});
test('clearance padding crosses spatial-cell boundaries',()=>{
  const c=vm.createContext({});vm.runInContext('const CC=10,COL=new Map(),ckey=(i,j)=>i*100+j;',c);
  vm.runInContext(src('city').split('\n').find(l=>l.startsWith('function solidAt(')),c);
  vm.runInContext('COL.set(100,[{x:10.4,z:5,w:.35,d:2,c:1,s:0,y0:-1e9}]);',c);
  assert.equal(vm.runInContext('solidAt(9.9,5,0)',c),null);
  assert(vm.runInContext('solidAt(9.9,5,.3)',c));
});
test('activation marker resolves away from a solid entrance and avoids the carriageway',()=>{
  const c=vm.createContext({Math,TAU:Math.PI*2,V3:(x,y,z)=>({x,y,z}),groundY:()=>0,isWater:()=>false,cutAt:()=>false,solidAt:(x,z)=>Math.abs(x)<2&&Math.abs(z)<3,roadAt:(x,z)=>({d:Math.abs(z-6),r:{c:2,w:2}})});
  vm.runInContext(section('places','function safePlacePoint','function fixHubMarkers'),c);
  const p=vm.runInContext('safePlacePoint({x:0,z:0})',c);
  assert(p);assert(!c.solidAt(p.x,p.z));assert(c.roadAt(p.x,p.z).d>=2.65);
});
