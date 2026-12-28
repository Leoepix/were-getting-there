const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),test=require('node:test'),THREE=require('../../lib/three.min.js');
const src=f=>fs.readFileSync(__dirname+'/../../js/'+f,'utf8');
function setup(){
  const ctx=vm.createContext({THREE,assert,console});const run=s=>vm.runInContext(s,ctx);
  run(src('util.js'));
  const kit=src('kit.js');
  run(kit.slice(kit.indexOf('function fuse('),kit.indexOf('/* ---------------- people')));
  run(kit.split('\n').find(l=>l.startsWith('const carCol = ')));
  run(kit.split('\n').find(l=>l.startsWith('function paintMat')));
  run(`
    const KIT={m:{}},CGEO={},K2M={},DEALERS=[],MOTORS={commuter:{k:'sedan',eye:1.12,L:2.2,r:1,t:'n',cols:['#222222'],max:25}};
    const W={city:new T3.Group(),cam:new T3.PerspectiveCamera()},Game={veh:null},Cut={two:()=>true},Snd={play(){}},Inp={k:new Set()},SHARES=[],CARKEEP=[];
    function buildKit(){MAT.car=paintMat({roughness:.32,metalness:.35});}
    function cockpit(){return new T3.Group();}
    function initPlaces(){}
    const Drive={on(type,x,z,h,o){const M=MOTORS[o.mot],m=new T3.InstancedMesh(CGEO[M.k][0],MAT.car,1),c=cockpit(type,o.col,M);W.city.add(m);W.cam.add(c);Game.veh={mot:o.mot,m,c,K:M,type:M.ride?'bike':'car',col:o.col,st:0,v:3,d:1};},update(){}};
  `);
  for(const p of ['m3.js','real-fleet.js','coachwork.js','vehicle-realism.js'])run(src(p));
  run('buildKit()');return run;
}
test('hero geometry, cabin materials and exterior surfaces for every authored enclosed car',()=>{
  const run=setup();run(`
  for(const id of Object.keys(VehicleRealism.profiles)){
    const M=MOTORS[id];Drive.on('car',0,0,0,{mot:id,col:'#76534b'});
    const v=Game.veh,d=v.c.userData;
    assert(d.realisticCabin,id);assert(v.m.userData.realisticExterior,id);
    assert.equal(d.needles.length,2);assert(d.fleetWheel.isGroup);
    v.c.updateMatrixWorld(true);
    for(const needle of d.needles){const aim=needle.getWorldPosition(V3()),ray=new T3.Raycaster(V3(),aim.clone().normalize(),0,aim.length());
      assert.equal(ray.intersectObject(d.fleetWheel,true).length,0,id+' gauges visible above steering rim');
    }
    assert(d.radioAnchor.every(Number.isFinite));
    assert(d.materials.soft.bumpMap && d.materials.floor.roughness>.9);
    assert.equal(v.m.userData.roadWheels.length,4);
    const body=v.m.children.find(m=>m.isInstancedMesh);
    assert(body.material[0].isMeshPhysicalMaterial);assert(body.material[0].clearcoat===1);
    assert(body.geometry.groups.some(g=>g.materialIndex===6),id+' glazing group');
    assert(body.material[6].transparent && !body.material[6].depthWrite);
    assert(v.m.children.find(c=>c.name==='visible cabin through glazing'));
    for(const w of v.m.userData.roadWheels)assert(w.pivot.children.some(c=>c.name==='fixed brake caliper'));
    v.m.setColorAt(0,C('#aa1217'));assert(v.m.instanceColor);assert(d.materials.paint.color.equals(C('#aa1217')));
    v.st=.45;v.v=30;v.rpm=4000;v.gear=3;Drive.update(.016);
    assert(d.fleetWheel.rotation.z<-1);assert(d.needles[0].rotation.z<Math.PI*1.25);
    for(const root of [v.m,v.c])root.traverse(o=>{if(!o.geometry)return;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal;if(p)assert(p.array.every(Number.isFinite));if(n)assert(n.array.every(Number.isFinite));if(g.index)assert(g.index.array.every(j=>j<p.count),id+' finite index');});
    const street=KIT.m['car_'+id],far=KIT.m['car_'+id+'1'],hero=id===F80.id?F80.detail(0,true).body:RealFleet.detail(id).body;
    assert(street.nv>far.nv,id+' LOD');assert(street.nv<50000,id+' bounded near geometry');assert(hero.nv>0);
    console.log(id,'near vertices',street.nv,'far vertices',far.nv,'paint groups',body.geometry.groups.length);
    disposeTree(v.m);disposeTree(v.c);
  }
  `);
});
test('legacy enclosed cars use the new cockpit, open vehicles preserve old view',()=>{
  const run=setup();run(`
    const legacy=cockpit('car','#334455',MOTORS.commuter);assert(legacy.userData.realisticCabin);assert(legacy.userData.needles.length===2);
    for(const id of ['slingshot','crf450','horse','raptor700']){const M=MOTORS[id],c=cockpit(M.ride?'bike':'car',M.cols[0],M);assert(!c.userData.realisticCabin,id);}
  `);
});
