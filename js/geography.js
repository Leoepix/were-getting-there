/* Static page index, shared across all four regions. The only units here are
   metres in the CityScale projection. Do not substitute a different map
   when a request fails or the player reaches the survey boundary. */
const Geography=(()=>{
 const banks=new Set(),available=new Set(),transit=new Set(),resident=new Map(),pending=new Map();
 let origin='',graph,water,edges;
 async function read(name){
  const r=await fetch('map/'+name+'.bin');
  if(!r.ok)throw Error('Missing map page '+name);
  return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json()
 }
 /* map/uses.bin: k = distinct [use, zone, kind, back], f = building ids as steps,
    c = which k each has. Everything with the same record shares one array. */
 function records({k,f,c}){
  const out=[];let id=0;
  for(let i=0;i<f.length;i++)out[id+=f[i]]=k[c[i]];
  return out
 }
 async function init(){
  const [pages,rails,network,uses]=await Promise.all([fetch('map/index.json').then(r=>r.json()),read('station'),read('network'),read('uses'),read('outer').then(Outer.load),read('decks').then(d=>edges=d),GroundCover.load()]);
  for(const id of await fetch('map/transit/index.json').then(r=>r.json()))transit.add(id);
  for(const id of await fetch('map/banks/index.json').then(r=>r.json()))banks.add(id);
  for(const p of pages)available.add(p.join('_'));
  water=await read('water');graph=network;return {tiles:Object.create(null),uses:records(uses),rails}
 }
 async function load(name){
  if(resident.has(name))return;
  if(!pending.has(name))pending.set(name,Promise.all([read(name),transit.has(name)?read('transit/'+name):{},banks.has(name)?read('banks/'+name):{},GroundCover.page(name)]).then(([page,extra,shore])=>{
   for(const [id,t] of Object.entries(page))t.banks=shore[id];
   for(const [id,t] of Object.entries(page))t.transit=StreetsPhase.filterTransit(extra[id]);
   for(const [id,t] of Object.entries(page)){t.river=water['+'+id]||[];t.water=(water[id]||[]).concat(t.river);if(typeof Parks!=='undefined')Parks.claim(id,t)}
   Object.assign(Survey.data.tiles,page);resident.set(name,Object.keys(page))
  }).finally(()=>pending.delete(name)));
  await pending.get(name)
 }
 async function near(x,z){
  const a=Math.floor(x/1024),b=Math.floor(z/1024),stamp=a+'_'+b;
  if(origin===stamp)return;
  origin=stamp;const keep=new Set();
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const id=i+'_'+j;if(available.has(id))keep.add(id)
  }
  try{await Promise.all([...keep].map(load))}catch(e){origin='';throw e}
  if(stamp!==origin)return;
  for(const [id,keys] of resident)if(!keep.has(id)){
   for(const k of keys)delete Survey.data.tiles[k];resident.delete(id);GroundCover.drop(id)
  }
 }
 function find(query){
  const name=query.toUpperCase().trim();
  if(!name)return [];
  return graph.street.filter(r=>r[1]?.includes(name)).slice(0,35)
 }
 return {init,near,find,available,resident,get graph(){return graph},get edges(){return edges}}
})();
