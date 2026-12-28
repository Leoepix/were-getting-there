// node --test raw/rig/street-physics.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const setup = require('./road-fixture.cjs');
const world = setup();

test('all driveable vehicles have fitted colliders, and every car has a supported cabin and burnable shell', async () => {
  const {Coachwork, MOTORS, Game, Drive, disposeTree, Impact, Phys, CGEO} = await world;
  for (const [id,M] of Object.entries(MOTORS)) {
    const s=Coachwork.shapes.get(M.k);
    assert.ok(s && s.w>.2 && s.H>.6 && s.L>.6,id);
    if (M.ride) continue;
    assert.ok(s.top(0)>.3 && s.top(-s.L*.72)>.3,id);
    Drive.on('car',0,0,0,{mot:id,hush:1});
    const v=Game.veh;
    Drive.update(.016);
    const d=v.c.userData;
    if (!M.offroad) {
      assert.ok(d.radioAnchor || d.f80,id);
      assert.ok(d.fleetWheel || d.f80?.wheel,id);
      assert.equal((d.needles || d.f80.needles).length,2,id);
    }
    const pos=CGEO[M.k][0].attributes.position.array, before=pos.slice();
    const b=Impact.wreck(M,0,0,0,0,0);
    assert.notDeepEqual(b.m.geometry.attributes.position.array,pos,id);
    assert.deepEqual(pos,before,'shared geometry preserved');
    assert.ok(b.m.geometry.attributes.glow.array.every(v=>v===0));
    for (const b of [...Phys.a]) Phys.gone(b);
    disposeTree(v.c); disposeTree(v.m); Game.veh=null;
  }
});

test('a rotated, pitched parked body supports feet at different heights without blocking a bridge above', async () => {
  const {Contact,Coachwork,addCol,rmCol,collide}=await world;
  const s=Coachwork.shapes.get('sedan'), col=addCol(3,2,s.w,s.L,Math.PI/2,'share');
  col.vehicle={k:'sedan',y:.05,pitch:.10};
  const hood=Contact.floor(1.4,2,2), roof=Contact.floor(3,2,2);
  assert.ok(hood>.85 && hood<1.25 && roof>1.35 && roof-hood>.28);
  assert.ok(collide({x:3,y:0,z:2,walk:true},.34));
  assert.ok(!collide({x:3,y:roof,z:2,walk:true},.34));
  assert.ok(!collide({x:3,y:8,z:2},1.2));
  rmCol(col);
  assert.equal(Contact.floor(3,2,2),0);
});

test('moving traffic, remote cars and multi-car SEPTA vehicles respect height and carry a standing rider', async () => {
  const {Contact,Cars,Hail,Game,collideLive,V3}=await world;
  const c={x:0,y:0,z:0,k:'sedan',r:1,f:1,a:0};
  Cars.a.push(c);
  Object.assign(Game.P,{x:0,y:1.5,z:0,vy:0});
  const space={};
  assert.ok(Contact.floor(0,0,1.5,space)>1.3);
  c.z+=.22;
  const q={x:0,y:1.5,z:0};
  Contact.carry(q,space);
  assert.ok(Math.abs(q.z-.22)<.01);
  Cars.a.pop();
  const peer={};
  Contact.peers=visit=>visit(peer,3,1,0,0,'hatch');
  assert.ok(collideLive({x:3,z:0},.3,1));
  Contact.peers=null;
  const T={line:{fl:1,L:10},cars:[0,11].map(z=>({root:{position:V3(0,7,z),rotation:{x:0,y:0}}}))};
  Hail.a.push({T});
  assert.ok(!collideLive({x:0,z:11},.35,0));
  assert.ok(collideLive({x:0,z:11},.35,6));
  assert.ok(!collideLive({x:0,z:11},.35,6,{T}));
  Hail.a.pop();
});

test('station floors use actual orientation and unequal ends, staying clear underneath elevated tracks', async () => {
  const {Sta,Contact,collideLive,V3}=await world;
  const S={st:{hl:[18,9],line:{kind:'metro'}},ph:.98,ppl:[],grp:{position:V3(0,7,0),rotation:{y:Math.PI/2}}};
  Sta.map.set(S.st,S);
  assert.equal(Contact.floor(16,2,8),7.98);
  assert.equal(Contact.floor(-16,2,8),0);
  assert.equal(Contact.floor(16,2,0),0);
  assert.ok(!collideLive({x:16,z:2,walk:true},.34,0));
  assert.ok(collideLive({x:16,z:2,walk:true},.34,7));
  const q={x:7,z:21};
  Contact.platform(q,S);
  assert.ok(q.z<18 && q.x<3.35);
  Sta.map.clear();
});

test('a targeted hit separates only that limb, keeps its joints attached and cuts spanning triangles', async () => {
  const {Hit,Folk,Phys,Impact,V3,whois}=await world;
  const d=V3(0,0,-1), target={x:0,z:0,y:0,s:1,q:{a:0},kind:'ped'};
  for (const [x,y,part] of [[.26,1.2,'leftArm'],[-.26,1.2,'rightArm'],[.1,.5,'leftLeg'],[-.1,.5,'rightLeg'],[0,1.6,'head']]) {
    const h=Hit.one(V3(x,y,2),d,5,target,null);
    assert.equal(h.part,part);
    const cut=Impact.cut(h.part,150*h.m,d,0);
    const body=Folk.body(whois({seed:346}),'model',0,0,0,0,d,3,{cut});
    assert.equal(body.cut,part);
    const limb=body.limbs.find(l=>l.key===part);
    const detached=limb?[limb.A,limb.B,limb.C]:[2];
    const ids=new Set(detached.map(i=>body.P[i]));
    for (const {A,B} of body.links) assert.equal(ids.has(A),ids.has(B));
    const index=body.m.geometry.index.array;
    const region=i=>limb?(body.region[i]>>1)===body.limbs.indexOf(limb)+1:body.region[i]===1;
    for(let i=0;i<index.length;i+=3) {
      assert.equal(region(index[i]),region(index[i+1]));
      assert.equal(region(index[i]),region(index[i+2]));
    }
    for(let i=0;i<180;i++) Phys.tick(1/60);
    assert.ok(body.m.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(body.P.every(p=>p.y>=p.r-.001));
    for(const {A,B,len,min} of body.links) if(!min)
      assert.ok(Math.abs(Math.hypot(A.x-B.x,A.y-B.y,A.z-B.z)-len)<.025);
    Phys.gone(body);
  }
});

test('the sandbox switch suppresses blood and dismemberment, and falling poles retain both endpoints', async () => {
  const {Impact,Phys,sb,V3,Wreck,Game,Folk,whois}=await world;
  const THREE=require('../../lib/three.min.js');
  const body=Folk.body(whois({seed:346}),'model',0,0,0,0,V3(0,0,-1),3,{cut:'head'});
  const intact=Folk.body(whois({seed:346}),'model',0,0,0,0,V3(0,0,-1),3);
  sb().blood=0;
  Impact.tick(1/60);
  assert.ok(!Phys.a.includes(body) && Phys.a.includes(intact));
  Phys.gone(intact);
  Impact.hit(0,0,0,'chest',180,V3(1,0,0));
  assert.equal(Impact.drops.length,0);
  assert.equal(Impact.cut('head',180,V3(1,0,0),0),undefined);
  sb().blood=1;
  const b=Wreck.topple(new THREE.Group(),Game.P,0,4,V3(2,0,-1));
  for(let i=0;i<120;i++) Phys.tick(1/60);
  assert.ok(b.P.every(p=>Number.isFinite(p.y)));
  Phys.gone(b);
});
