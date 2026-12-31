'use strict';
// js/live-stops.js: a game stop moves to the city's pole for the same line and direction.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/live-stops.js'),'utf8');
const run=(poles,q)=>{const c=vm.createContext({Math,Set,Object});vm.runInContext(`const Live={},bul=l=>l.lab,P0=${JSON.stringify(poles)};const BusStops={near:(x,z,r)=>P0.filter(p=>Math.hypot(p.x-x,p.z-z)<r)};${s};
 const line={lab:'17',tan:()=>({x:0,z:1}),st:[1,1,1]},st={line,s:0,i:1,curb:1,sp:[{x:5,z:0},{x:-5,z:0}],ent:{x:5,z:0}};`,c);return vm.runInContext(q,c)};
const pole=(o)=>({settled:true,hx:0,hz:1,calls:[{label:'17'}],extra:[],...o});
test('it moves to the pole of its own direction',()=>{ assert.deepEqual({...run([pole({x:7,z:12})],'LiveStops.settle(st);({x:st.sp[0].x,z:st.sp[0].z,e:st.ent.z,o:st.sp[1].x})')},{x:7,z:12,e:12,o:-5}); });
test('not to one for the other direction, another line or without its place yet',()=>{ for(const o of [{hz:-1},{calls:[{label:'33'}]},{settled:false}])assert.equal(run([pole({x:7,z:20,...o})],'LiveStops.match(st,0)'),null); });
test('a pole right beside it is taken whatever its sign says',()=>{ assert.equal(run([pole({x:7,z:2,calls:[{label:'33'}]})],'!!LiveStops.match(st,0)'),true); });
