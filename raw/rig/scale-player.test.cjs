const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const T3 = require('../../lib/three.min.js');
const script = file => fs.readFileSync(path.join(__dirname,'../../js',file+'.js'),'utf8');

test('all six actual player outfits reach 1.8288 m in metric mode and retain seat anchors', async () => {
  const context = vm.createContext({
    T3, MAT:{soft:new T3.MeshBasicMaterial()}, C:x=>new T3.Color(x),
    Game:{save:{}, P:{yaw:0}}, Drive:{}, UI:{}, SAVE0_EXTRA:{},
    clamp:(v,min=0,max=1)=>Math.min(max,Math.max(min,v)),
    unpack:bin=>new Uint8Array(zlib.inflateRawSync(Buffer.from(bin,'base64'))),
    Image: class {set src(url){this.onload();}},
    CityScale:{metric:false,height:1.8288}
  });
  for (const file of ['meshes','meshes6','meshes85','meshesYard','kit','player']) vm.runInContext(script(file),context);
  await vm.runInContext('buildKit=()=>{};loadKit()',context);
  const {Me,JOINT,LOOKS}=vm.runInContext('({Me,JOINT,LOOKS})',context);
  for (let i=0;i<LOOKS.length;i++) {
    context.Game.save.look=i;
    context.CityScale.metric=false;
    Me.build();
    assert.equal(Me.m.scale.y,1);
    assert.equal(Me.m.position.y,0);
    context.CityScale.metric=true;
    Me.build();
    const bounds=new T3.Box3().setFromObject(Me.m,true);
    assert.ok(Math.abs(bounds.min.y)<1e-6);
    assert.ok(Math.abs(bounds.max.y-1.8288)<1e-6);
    for (const [hip,lean] of [[[.62,0],.05],[[1.03,-.26],.5],[[1.44,-.12],.09]]) {
      Me.seat(hip,lean,[[.08,.5],[.08,.5]],[[.98,.46],[.98,.46]]);
      const pivot=Me.m.localToWorld(new T3.Vector3(0,JOINT.hip,0));
      assert.ok(Math.abs(pivot.y-hip[0])<1e-6 && Math.abs(pivot.z-hip[1])<1e-6);
      assert.ok(Me.m.geometry.attributes.position.array.every(Number.isFinite));
    }
  }
});
