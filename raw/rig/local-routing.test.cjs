'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const source=n=>fs.readFileSync(require.resolve('../../js/'+n+'.js'),'utf8');
function setup(rows,solidAt=()=>false){
  const city=source('city'), highway=source('highway');
  const ctx=vm.createContext({geoXZ:require('../../js/scale.js').project,CityScale:require('../../js/scale.js'),Live:{on:false},
    DISTRICTS:{roads:rows,tiles:{},dress:{},remove:[],names:[]},
    location:{search:''},V3:()=>({}),TILE:128,RS:4,FC:32,terr:()=>0,solidAt,
    isWater:()=>false,overCut:()=>false,roadAt:()=>null,Knit:{near(){}},
    clamp:(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),tkey:(i,j)=>i*4096+j,
    fkey:(x,z)=>Math.floor(x/32)*8192+Math.floor(z/32)
  });
  return vm.runInContext(city.slice(0,city.search(/(const|let) RS =/))+
    'const _rv=V3();'+highway.split('\n').find(l=>l.startsWith('const oneWay ='))+
    source('district')+source('local-routing')+source('flow')+
    ';({roads:District.roads,Knit,oneWay,walkRoad,walkTurn,walkTarget,kerbAhead,...LocalRouting})',ctx);
}
const network=[
  ['A','small','FT',[[0,0],[0,18]],1.5],
  ['A','small','TF',[[0,38],[0,18]],1.5],
  ['B','walk','',[[0,38],[28,38]],1],
  ['C','local','FT',[[28,38],[0,38]],2]
];
test('traffic follows FT and TF through junctions and avoids walking-only links',()=>{
  const g=setup(network),c={r:g.roads[0],d:1,s:18};
  assert.equal(g.nearest(0,10,15).r,c.r);
  assert.ok(g.turn(c));assert.equal(c.r,g.roads[1]);assert.equal(c.d,-1);
  assert.equal(g.turn(c),false);
  assert.ok(g.turn(c,true));assert.equal(c.r,g.roads[2]);
});
test('foot pursuit finds the corner while vehicles respect the one-way restriction',()=>{
  const g=setup(network),a={x:0,z:10},b={x:22,z:38};
  const p=g.waypoint(a,b,true);
  assert.ok(p&&p.z>10&&Math.abs(p.x)<2);
  assert.equal(g.waypoint(a,b),null);
  assert.equal(setup(network,(x,z)=>z>=21&&z<=25).waypoint(a,b,true),null);
});
test('rejects turns onto a different deck and connections across a gap',()=>{
  const g=setup(network);
  g.roads[1].hs=()=>9;
  assert.equal(g.turn({r:g.roads[0],d:1}),false);
  assert.equal(g.nearest(99,0,26),null);
});

test('turns accept flush fill but reject high fill, cuts and bridge transitions',()=>{
  const g=setup([network[0]]);
  const exit={i:71,c:4,w:3,len:30,hs:()=>.2,lifted:()=>true,
    pos:s=>({x:s,z:18}),ang:()=>Math.PI/2};
  g.Knit.near=(_,x,z,r,visit)=>visit(exit,0,0);
  const turn=foot=>g.turn({r:g.roads[0],d:1,s:18},foot);
  for(const k of [[0,4],[4,4],[4,0]]){
    exit.K=k;
    assert.ok(turn(false));assert.ok(turn(true));
  }
  for(const k of [[1,4],[0,2],[4,3],[3,0]]){
    exit.K=k;
    assert.equal(turn(false),false);assert.equal(turn(true),false);
  }
  exit.K=[4,4];exit.hs=()=>.5;
  assert.equal(turn(false),false);
});

test('a route out of the district wins over a straight dead end',()=>{
  const g=setup([
    ['Long','small','FT',[[0,0],[0,20]],1.5],
    ['Long','small','FT',[[0,20],[0,40]],1.5],
    ['Side','small','FT',[[0,20],[18,20]],1.5]
  ]);
  const exit={i:77,c:4,w:3,len:30,hs:()=>0,lifted:()=>false,
    pos:s=>({x:18+s,z:20}),ang:()=>Math.PI/2};
  g.Knit.near=(_,x,z,r,visit)=>{if(x===18 && z===20)visit(exit,0,0)};
  const actor={r:g.roads[0],d:1,s:20};
  assert.ok(g.turn(actor));
  assert.equal(actor.r,g.roads[2]);
  assert.ok(g.turn(actor));
  assert.equal(actor.r,exit);
});

test('walkers take a clear sidewalk around a local corner and reject a blocked one',()=>{
  const rows=[network[0],['B','small','',[[0,18],[28,18]],1.5]];
  for(const blocked of [false,true]){
    const g=setup(rows,(x,z)=>blocked && x>2 && Math.abs(z-18)>1.5);
    const r=g.roads[0], p={r,x:1.78,z:17.5,y:0,s:17.5,d:1,o:.28};
    g.walkTurn(p);
    if(blocked){
      assert.equal(p.r,r);
      assert.equal(p.d,-1);
    }else{
      assert.equal(p.r,g.roads[1]);
      const q=g.walkTarget(p);
      assert(q.x>r.w && q.z<18-p.r.w);
    }
  }
});
test('crossing checks see local traffic but exclude the spawn street and walk-only paths',()=>{
  const g=setup(network);
  assert.equal(g.walkRoad(0,10).r,g.roads[0]);
  assert.equal(g.walkRoad(0,10,g.roads[0].i),null);
  assert.equal(g.walkRoad(15,38).r,g.roads[3]);
  assert.equal(setup([network[2]]).walkRoad(15,38),null);
});

test('someone walking straight on stops at the kerb of a side street and reads that street\'s light',()=>{
  // One street east, crossed by another. The walker is on the pavement of the first.
  const g=setup([['Main','small','',[[0,0],[60,0]],2],['Side','small','',[[30,-20],[30,20]],2]]);
  const r=g.roads[0],at=s=>{const q=r.pos(s,r.w+.8);return {r,s,sd:1,d:1,o:.8,x:q.x,z:q.z,y:0};};
  assert.equal(g.kerbAhead(at(15),.1),null,'nothing to cross yet');
  const k=g.kerbAhead(at(27.4),.1);
  assert(k&&k!=='turn');
  assert(Math.abs(Math.cos(k.a))>.99,'the heading of the side street, not of their own');
  assert(k.len>3&&k.len<6,'its width: '+k.len);
  assert.equal(g.kerbAhead(at(30),.1),null,'already on the road: keep going');
});
