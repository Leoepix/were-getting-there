'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib');
const root=require('node:path').join(__dirname,'../../js');
const read=k=>fs.readFileSync(root+'/'+k+'.js','utf8');
const src=read('homes'),models={};
for(const [f,k] of [['meshes','MESHD'],['meshes6','MESHD6'],['meshes85','MESHD85']]){
  const d=vm.runInNewContext(read(f)+'\n'+k),buf=zlib.inflateRawSync(Buffer.from(d.bin,'base64'));
  for(const [id,[offset,n,,scale]] of Object.entries(d.dir))if(id.startsWith('fur_')){const p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=buf.readInt16LE(offset+i*2)/32000*scale;models[id]={p};}
}
class Group{constructor(){this.position={set(){}};this.rotation={};this.userData={};}add(){}}
class GB{constructor(){return new Proxy(this,{get:(o,k)=>k==='mesh'?()=>new Group():()=>{}});}}
class Merge{constructor(){this.a=[];}add(...a){this.a.push(a);}mesh(){return new Group();}}
function setup(){
 const c=vm.createContext({KIT:{m:models},T3:{Group,MeshBasicMaterial:Group,PointLight:Group},GB,Merge,MAT:{},Game:{save:{homes:[]}},propCol:()=>{},lerp:(a,b,t)=>a+(b-a)*t});
 const end=src.indexOf('\nfor (const id in HOMES)');vm.runInContext(src.slice(src.indexOf('const shade'),end),c);
 let home6=read('homes6');vm.runInContext(home6.slice(home6.indexOf('const HOME6'),home6.indexOf('/* the outside:')),c);
 vm.runInContext("Home.extra=()=>{}; HOMES.charlie={...HOMES.glad,id:'charlie'}; for(const [id,H] of Object.entries(HOMES)){H.id=id;H.door=H.dr!==undefined?H.dr:H.estate?0:H.porch?2.6:H.stoop?1.9:H.garage?3.8:H.w/2-1;}",c);
 return vm.runInContext('({HomeFurniture,Home,HOMES})',c);
}
test('model bounds use real mesh vertices and scale/rotation, not hard-coded size',()=>{
 const {HomeFurniture:F}=setup(),b=F.bounds('fur_sofa',1),q=F.bounds('fur_sofa',2);assert(b.every(Number.isFinite));assert(q.every((v,i)=>Math.abs(v-2*b[i])<1e-6));assert(F.overlap([0,0,1,1,0],[1,0,1,1,Math.PI/4]));assert(!F.overlap([0,0,1,1,0],[5,0,1,1,0]));
});
test('all home floor plans build with the actual asset footprints and essential furniture retained',()=>{
 const {Home,HOMES}=setup();for(const H of Object.values(HOMES)){Home.inside(H);assert(H.sol.every(q=>q.every(Number.isFinite)),H.id);assert.deepEqual(Array.from(H.layoutMissing||[]),[],H.id);assert(H.bed,H.id);}
});
test('purchase requires explicit confirmation and cannot charge twice',()=>{
 const start=src.indexOf('  card(H) {'),end=src.indexOf('\n  day()',start);
 const Game={save:{homes:[],cash:1500},store(){}},nodes={},UI={card(){},toast(){},hud(){}},H={id:'test',n:'Test flat',hood:'Test',price:1000,tier:1,w:5,d:6,slots:0,say:'Test house'};
 const ctx=vm.createContext({Game,UI,Snd:{play(){}},PERKS:[],$:id=>nodes[id]||(nodes[id]={}),esc:String,$n:v=>String(v)});
 const card=vm.runInContext('({'+src.slice(start,end)+'}).card',ctx);
 const home={own:id=>Game.save.homes.includes(id),in:null,enter(){}};
 card.call(home,H);assert.equal(Game.save.cash,1500);nodes.hb.onclick();assert.equal(Game.save.cash,1500);nodes['buy-home'].onclick();assert.equal(Game.save.cash,500);assert.deepEqual(Game.save.homes,['test']);nodes['buy-home'].onclick();assert.equal(Game.save.cash,500);
});
