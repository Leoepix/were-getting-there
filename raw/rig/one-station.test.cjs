const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const s=fs.readFileSync(path.join(__dirname,'../../js/one-station.js'),'utf8');
const line=(id,kind)=>({id,kind,name:id,color:'#000',ink:'#fff'});
function setup(){
  const c=vm.createContext({console,bul:l=>l.id,esc:x=>x,LiveRail:{doors(){},mouths:st=>[{x:st.x,z:st.z,ry:0}]},Game:{reguide(){}},INTER:[],STOPS:[],ENTS:[],Live:{on:true}});
  vm.runInContext('var linkStops=()=>{};'+s+'\nglobalThis.OneStation=OneStation',c);
  const add=(l,name,now,x)=>{const st={line:l,name,now,x,z:0,xf:[],under:1};st.ent={x,z:0,ry:0,st};c.STOPS.push(st);c.ENTS.push(st.ent);return st;};
  const el=add(line('L','metro'),'City Hall',{el:1},0),b=add(line('B','metro'),'City Hall',{s:{id:7}},100),r1=add(line('PAO','rail'),'Suburban',{s:{id:41}},200),r2=add(line('TRE','rail'),'Suburban',{s:{id:41}},200),far=add(line('T1','tram'),'40th',{s:{id:30}},3000);
  const link=(p,q)=>{p.xf.push(q);q.xf.push(p);};link(el,b);link(el,r1);return {c,el,b,r1,r2,far};
}
test('all lines at one place are one station with one entrance entry',()=>{
  const {c,el,b,r1,r2,far}=setup();c.LiveRail.doors();
  assert.equal(c.OneStation.all.length,2);assert.equal(c.ENTS.length,2);
  assert(el.one===b.one&&b.one===r1.one&&r1.one===r2.one&&far.one!==el.one);
  assert.equal(el.one.sites.length,3);assert.equal(el.one.doors.length,3,'every stair stays');assert.equal(el.one.main,el);
  assert.equal(c.STOPS.filter(s=>s.pin1).length,4,'one pin for each part');
});
test('every line changes to every other without going up, also after stops are linked again',()=>{
  const {c,b,r2,far}=setup();c.LiveRail.doors();assert(b.xf.includes(r2)&&r2.xf.includes(b));assert(!b.xf.includes(far));
  c.STOPS.forEach(s=>{s.xf=[]});c.linkStops();assert(b.xf.includes(r2));
  const n=b.xf.length;c.OneStation.link();assert.equal(b.xf.length,n,'no doubles');
});
