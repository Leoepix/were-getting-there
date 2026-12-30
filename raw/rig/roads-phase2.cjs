const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'../..');
class GB {
 constructor(){this.p=[];this.posts=[]}
 quad(...args){this.p.push(args)}
 cyl(...args){this.posts.push(args)}
 mesh(){return this}
}
const read=id=>JSON.parse(zlib.inflateRawSync(fs.readFileSync(path.join(root,'map',id+'.bin'))));
const ctx={
 GB,Geography:{graph:read('network')},tkey:(x,z)=>x*4096+z,
 Rebuild:{sample:(x,z)=>.02*x+.01*z,vine:{mesh:{}}}
};
const streets=vm.runInNewContext(fs.readFileSync(path.join(root,'js/roads.js'),'utf8')+'\nStreetsPhase',ctx);
const tiles=(i=0,j=0)=>({i,j,group:{add(m){this.mesh=m}}});
const run=(data,i=0,j=0)=>{
 const t=tiles(i,j);
 streets.build(t,data);
 return t.group.mesh||new GB()
};
const facility='On-Street Separated Bike Lane';
const lane=(side,kind=facility,path=[[0,20],[125,20]],station=0)=>[kind,1.65,path,1,side,1,station];
const data=(bike,s=[])=>({transit:{bike},s});
for(const side of [-1,1]){
 const g=run(data([lane(side)]));
 assert(g.posts.length>0);
 assert(g.posts.every(([x,y,z])=>Math.sign(20-z)===side));
 for(const quad of g.p)for(const [x,y,z] of quad.slice(0,4))
  assert(Math.abs(y-ctx.Rebuild.sample(x,z)-.034)<1e-5);
}
for(const kind of ['Painted Bike Lane','Sharrow','Raised Separated Bike Lane','Advisory Bike Lane','Shared Use Sidepath','Bus/Bike Lane']){
 const g=run(data([lane(1,kind)]));
 assert.equal(g.posts.length,0);assert(g.p.length>0)
}
assert.equal(run(data([])).p.length,0);
assert.equal(run(data([lane(0)])).posts.length,0);
const crossing=run(data([lane(1)],[[3,[[68,0],[68,60]]]]));
assert(crossing.posts.length>0&&crossing.posts.every(([x])=>Math.abs(x-68)>=7));
const pieces=[run(data([lane(1,facility,[[0,20],[131,20]])])),run(data([lane(1,facility,[[125,20],[255,20]],125)]),1)];
const locations=pieces.flatMap(m=>m.posts.filter((p,i)=>i%3===0).map(p=>p[0]));
assert.deepEqual(locations,Array.from({length:32},(_,i)=>i*8+4));
// Synthetic closure edges from the padded clip must not become curb walls.
const curb=run({s:[],pave:[[[[-.25,-.25],[128.25,-.25],[128.25,28],[-.25,28]]]]});
assert(curb.p.length>0);
assert(curb.p.every(q=>q.slice(0,4).every(p=>Math.abs(p[2]-28)<.1&&p[0]>=0&&p[0]<=128)));
const g={save(){},restore(){},setLineDash(){}};
let lines=[];
streets.bikePaint(g,data([]),(...row)=>lines.push(row));
assert.equal(lines.length,0);
streets.bikePaint(g,data([lane(1,'Sharrow')]),(...row)=>lines.push(row));
assert.equal(lines.length,0);
streets.bikePaint(g,data([lane(-1)]),(...row)=>lines.push(row));
// Two edge lines and the buffer line on the traffic side, all parallel.
assert.equal(lines.length,3);
assert.deepEqual(lines.map(l=>l[0][0][1]-20).map(v=>Math.round(v*1000)/1000),[-.825,.825,1.325]);
// A crossing is dashed blocks and has no posts.
lines=[];streets.bikePaint(g,data([[...lane(1),1]]),(...row)=>lines.push(row));
assert.equal(lines.length,1);assert.equal(run(data([[...lane(1),1]])).posts.length,0);
let segments=0,mapped=0,posts=0;
const ids=JSON.parse(fs.readFileSync(path.join(root,'map/markings/index.json')));
let walks=0;
for(const id of ids){
 const transport=read('markings/'+id);for(const t of Object.values(transport)){t.bike??=[];
  // Crosswalks reach across the street they are on: 3 to 44 m, square bars.
  for(const [x,z,dx,dz,l,r] of t.walk||[]){walks++;assert(l+r>2.9&&l+r<44&&Math.abs(Math.hypot(dx,dz)-1)<.01)}}
 if(!Object.values(transport).some(t=>t.bike.length))continue;
 const page=read(id);
 for(const [key,t] of Object.entries(transport)){
  if(!t.bike.length)continue;
  const i=Math.floor((+key+2048)/4096),j=+key-i*4096;
  for(const [kind,width,path,id,side,dir,station] of t.bike){
   assert(Math.abs(side)===1&&Math.abs(dir)===1&&station>=0&&width>0&&path.length>=2);
   segments++
  }
  const d=page[key];
  if(!d)continue;
  const result=run(data(t.bike,d.s),i,j);
  posts+=result.posts.length/3;mapped++;
  assert(result.posts.every(([x,y,z])=>Math.floor(x/128)===i&&Math.floor(z/128)===j&&Number.isFinite(y)))
 }
}
assert(segments>0&&posts>0);
assert(walks>30000);console.log({segments,mapped,posts,walks});
if(process.argv.includes('--browser'))(async()=>{
 const {chromium}=require('playwright');
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1024,height:640}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,600))});
  const url='http://127.0.0.1:8172/';
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.goto(url);
  await p.waitForFunction(()=>Game.mode==='street',null,{timeout:40000});
  const stats=await p.evaluate(async()=>{
   await Rebuild.start(-1,['Facility 2416',949,-281.84,0,-1.74]);
   Game.P.pitch=-.28;
   const m=[...Rebuild.tiles.values()].flatMap(t=>t.group.children.filter(c=>c.name==='Curbs and cycle facilities'));
   return {batches:m.length,vertices:m.reduce((s,c)=>s+c.geometry.attributes.position.count,0),tiles:Rebuild.tiles.size}
  });
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await p.screenshot({path:path.join(require('os').tmpdir(),'phl-2416.png')});
  console.log(stats);assert(stats.batches>0&&stats.vertices>0&&stats.batches<=stats.tiles);
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
