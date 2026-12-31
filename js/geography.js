/* Static page index, shared across all four regions. The only units here are
   metres in the CityScale projection. Do not substitute a different map
   when a request fails or the player reaches the survey boundary. */
const Geography=(()=>{
 const banks=new Set(),available=new Set(),transit=new Set(),marks=new Set(),under=new Set(),resident=new Map(),pending=new Map();
 let origin='',graph,water,edges,settled=null,ahead=new Set();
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
  const [pages,rails,network,uses]=await Promise.all([fetch('map/index.json').then(r=>r.json()),read('station'),read('network'),read('uses'),read('outer').then(Outer.load),read('decks').then(d=>edges=d),GroundCover.load(),Suburbs.load(),typeof ShopNames!=='undefined'&&ShopNames.load()]);
  for(const id of await fetch('map/transit/index.json').then(r=>r.json()))transit.add(id);
  for(const id of await fetch('map/banks/index.json').then(r=>r.json()))banks.add(id);
  for(const id of await fetch('map/markings/index.json').then(r=>r.json()))marks.add(id);
  for(const id of await fetch('map/under/index.json').then(r=>r.json()))under.add(id);
  for(const p of pages)available.add(p.join('_'));
  water=await read('water');graph=network;return {tiles:Object.create(null),uses:records(uses),rails}
 }
 async function load(name){
  if(resident.has(name))return;
  // Past the city line a page has no city files. On the line it has both.
  if(!available.has(name)){
   if(!pending.has(name))pending.set(name,Suburbs.page(name).then(async p=>{await Pace.through(Suburbs.merge(p,Survey.data.tiles,Survey.data.uses));resident.set(name,Object.keys(p.tiles));Suburbs.meet(p.tiles)}).finally(()=>pending.delete(name)));
   return pending.get(name)
  }
  if(!pending.has(name))pending.set(name,Promise.all([Pace.page(name),transit.has(name)?Pace.page('transit/'+name):{},banks.has(name)?Pace.page('banks/'+name):{},marks.has(name)?Pace.page('markings/'+name):{},under.has(name)?Pace.page('under/'+name):{},GroundCover.page(name),Suburbs.page(name)]).then(async([page,extra,shore,paint,below,,past])=>{
   // The page is nobody else's until it is whole, so this can stop for a frame anywhere.
   for(const [id,u] of Object.entries(below)){lower(page[id],extra[id],u);if(Pace.due())await Pace.rest()}
   for(const [id,t] of Object.entries(page))t.banks=shore[id];
   for(const [id,t] of Object.entries(page)){
    // Paint fitted to the curbs (raw/rebuild/markings.py), bike lanes included.
    t.marks=paint[id]||{};
    t.transit=StreetsPhase.filterTransit(extra[id]);
    if(t.transit)t.transit.bike=t.marks.bike||[];
    else if(t.marks.bike)t.transit={bike:t.marks.bike,way:[],track:[],main:[],buried:[]};
    if(Pace.due())await Pace.rest()
   }
   for(const [id,t] of Object.entries(page)){t.river=water['+'+id]||[];t.water=(water[id]||[]).concat(t.river);if(typeof Parks!=='undefined')Parks.claim(id,t);if(Pace.due())await Pace.rest()}
   if(past)await Pace.through(Suburbs.merge(past,page,Survey.data.uses,extra));
   Object.assign(Survey.data.tiles,page);resident.set(name,Object.keys(page));Suburbs.meet(page)
  }).finally(()=>pending.delete(name)));
  await pending.get(name)
 }
 // Room under elevated roads (raw/rebuild/under.py): lower ground, and
 // pieces of embankment that are really a bridge.
 function lower(t,extra,{h=[],lift=[],flat,open=[],bore,ride,join,mouth=[],under=[]}){
  if(t)Object.assign(t,{bore,ride,join});
  if(extra){extra.mouth=(extra.mouth||[]).concat(mouth);extra.under=(extra.under||[]).concat(under)}
  if(t)for(let i=0;i<h.length;i+=2)t.h[h[i]]=h[i+1];
  // The road's own grade off a street bridge (raw/rebuild/approach.py), and
  // the ribbons that ground replaces.
  if(t)for(let i=0;i<lift.length;i+=2)t.h[lift[i]]=lift[i+1];
  if(flat&&extra?.way){const gone=new Set(flat.map(p=>p.join()));extra.way=extra.way.filter(w=>w[7]!=='fill'||!gone.has([w[0][0],w[0][2],w[1][0],w[1][2]].join()))}
  if(!open.length||!extra?.way)return widen(extra,ride);
  const set=new Set(open.map(p=>p.join()));
  for(const w of extra.way)if(set.has([w[0][0],w[0][2],w[1][0],w[1][2]].join()))w[7]='';
  widen(extra,ride)
 }
 // Street bridges as wide as their street (raw/rebuild/bridges.py). pl, pr 2: a parapet
 // stands even where the middle of the deck already rests on land.
 function widen(extra,ride=[]){
  if(!extra?.way||!ride.length)return;
  const key=v=>v.map(n=>n.toFixed(2)).join(),set=new Map(ride.map(r=>[key([r[0],r[1],r[3],r[4]]),r]));
  const slabs=new Map(ride.filter(r=>r.length>14).map(r=>[key([r[0],r[1]]),r]));
  for(const w of extra.way){
   const r=w[8]&&!/^motorway|_link$/.test(w[5])&&set.get(key([w[0][0],w[0][2],w[1][0],w[1][2]]));if(!r||w.wide)continue;
   const [,,,,,,lo,hi,sl,sr,pl,pr,,bare]=r;
   w[8]=w[8].map((e,i)=>{
    // The deck ends along the line its approach slab starts from, or a wedge stays open.
    const q=slabs.get(key([w[i][0],w[i][2]]));
    if(q){const u=q[3]-q[0],v=q[4]-q[1],l=(i?1:-1)*Math.hypot(u,v),x=-v/l,z=u/l,L=Math.hypot(e[2]-e[0],e[3]-e[1])||1;if((x*(e[2]-e[0])+z*(e[3]-e[1]))/L>.77)e=[-x,-z,x,z]}
    const l=Math.hypot(e[2]-e[0],e[3]-e[1])||1,x=(e[2]-e[0])/l,z=(e[3]-e[1])/l,[X,,Z]=w[i];
    return [X-x*(lo+sl),Z-z*(lo+sl),X+x*(hi+sr),Z+z*(hi+sr),X,Z]
   });
   w.wide={sl,sr,pl,pr,bare,rail:pl>1||pr>1};delete w.body
  }
 }
 // The nine pages round a point. A start or a jump waits for them; the game's own
 // frames pass quick=false, and the loading keeps out of their way.
 function near(x,z,quick=true){
  const a=Math.floor(x/1024),b=Math.floor(z/1024),stamp=a+'_'+b;
  if(origin!==stamp){origin=stamp;settled=gather(a,b,stamp)}
  return quick&&settled?Pace.urgent(settled):settled
 }
 async function gather(a,b,stamp){
  const keep=new Set();
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const id=i+'_'+j;if(available.has(id)||Suburbs.has(id))keep.add(id)
  }
  try{await Promise.all([...keep].map(load))}catch(e){if(stamp===origin)origin='';throw e}
  if(stamp!==origin)return;
  for(const [id,keys] of resident)if(!keep.has(id)&&!ahead.has(id)){
   for(const k of keys)delete Survey.data.tiles[k];resident.delete(id);GroundCover.drop(id);Suburbs.drop(id,Survey.data.uses);
   if(Pace.due()){await Pace.rest();if(stamp!==origin)return}
  }
 }
 // A fast car reaches the next page seconds after it comes in range: fetch it before.
 function scout(p){
  const names=Pace.route(p);if(names.size||ahead.size)ahead=names;
  for(const id of names)if(!resident.has(id)&&!pending.has(id)&&!missed.has(id)&&(available.has(id)||Suburbs.has(id)))load(id).catch(e=>{missed.add(id);console.warn(e.message)})
 }
 const missed=new Set();
 function find(query){
  const name=query.toUpperCase().trim();
  if(!name)return [];
  return graph.street.filter(r=>r[1]?.includes(name)).concat(OuterMap.find(name)).slice(0,35)
 }
 return {init,near,scout,find,available,resident,get graph(){return graph},get edges(){return edges}}
})();
