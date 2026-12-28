'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../../js/airport-library.js'),'utf8');
function setup(){
  let writes=0,sig=0;const buttons={},INN={},PLACEHOOK=[],INTER=[],Game={save:{},store(){writes++;}};
  const g=new Proxy({},{get:()=>()=>{}});
  const c=vm.createContext({INN,PLACEHOOK,INTER,Game,Inn:{on:true,k:'parkwaylibrary',sig(){sig++;}},s85:()=>({inn:{}}),UI:{card(){},toast(){}},esc:s=>String(s),$:id=>buttons[id]||(buttons[id]={querySelectorAll:()=>[]}),updateWorld(){},LN:{},geoXZ:(a,b)=>[a,b]});
  const api=vm.runInContext(src+'\n({PhillyBooks,cultureLocations,PHLScenery})',c);
  return {c,api,buttons,INN,PLACEHOOK,INTER,Game,g,get writes(){return writes;},get sig(){return sig;}};
}
test('four terminals, four reading locations and original two-page stories for all twelve Friends',()=>{
  const {api,INN}=setup();
  assert.equal(Object.keys(INN).length,8);
  assert.equal(api.PHLScenery.ids.length,4);assert.equal(api.cultureLocations.length,4);
  assert.equal(Object.keys(api.PhillyBooks.books).length,12);
  for(const b of Object.values(api.PhillyBooks.books)){assert.equal(b.length,4);assert(b.slice(2).every(p=>p.length>60));}
});
test('all interior builders have functional exit interactions and readable/travel stations',()=>{
  const {INN,g}=setup();
  for(const d of Object.values(INN)){
    const uses=[];let exits=0;
    const B=new Proxy({g,exit(){exits++;},use(x,z,r,t,f){uses.push({x,z,r,t,f});}},{get:(obj,p)=>p in obj?obj[p]:()=>{}});
    d.build(B);assert.equal(exits,1,d.n);assert(uses.length>0,d.n);
  }
});
test('Airport Line Terminal B interpolation is inserted before station initialization',()=>{
  const line=fs.readFileSync(path.join(__dirname,'../../js/lines.js'),'utf8');
  const block=line.slice(line.indexOf('    if (id === \'AIR\' && !this.st.some'),line.indexOf('    for (const st of this.st) { st.kd'));
  const st=[{name:'Airport Terminal A',s:4000},{name:'Airport Terminals C & D',s:4140}];
  const fn=new Function('id','lerp',block);const obj={st};fn.call(obj,'AIR',(a,b,t)=>a+(b-a)*t);
  assert.equal(st[1].name,'Airport Terminal B');assert(st[1].s>4000&&st[1].s<4140);assert.deepEqual(st.map(s=>s.i),[0,1,2]);
  fn.call(obj,'AIR',(a,b,t)=>a+(b-a)*t);assert.equal(st.length,3);
});
