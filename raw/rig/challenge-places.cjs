/* Picks where the 200 city challenges stand and writes js/challenge-places.js.
   With "python3 play.py PORT" running:
     node raw/rig/challenge-places.cjs [PORT] [PAGES AT ONCE]
   Ten of every game inside Philadelphia, ten past the city line. Each game has
   its own kind of address (KIND); of those, the one farthest from every place
   already taken is next. Each is then visited in the game, and only kept if
   there is a level, free sidewalk. Run it again after streets or sidewalks
   change: a place that no longer works gets the next best address. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),[,,port=8172,many=4]=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),pages=[];
 const open=async()=>{
  const p=await (await b.newContext({viewport:{width:320,height:180}})).newPage();p.on('pageerror',e=>console.log('ERROR',e.message));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
  await p.evaluate(()=>{window.renderFrame=()=>{};Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false});return p
 };
 pages.push(...await Promise.all(Array.from({length:+many},open)));
 /* ---- every address, by the kind of game it suits ---- */
 const all=await pages[0].evaluate(async()=>{
  await OuterMap.load();const unzip=async f=>new Response((await fetch(f)).body.pipeThrough(new DecompressionStream('deflate-raw'))).json();
  const sh=await unzip('map/shops.bin'),shop=[];for(const f in sh.at){const q=sh.at[f];for(let i=0;i<q.length;i+=3)shop.push([q[i+1],q[i+2],sh.kinds[f]?.[i/3]])}
  const of=k=>shop.filter(s=>k.includes(s[2])).map(s=>[s[0],s[1]]),parks=[];
  for(const id of await (await fetch('map/parks/city/index.json')).json())for(const f of (await unzip('map/parks/city/'+id+'.bin')).fountains||[])parks.push(f[0][0]);
  for(const q of OuterMap.cells(-24000,-22000,19000,13000))for(const r of q.fill?.[2]||[]){const p=r[0];if(p.length>3)parks.push([p.reduce((a,v)=>a+v[0],0)/p.length,p.reduce((a,v)=>a+v[1],0)/p.length])}
  const rail=Stations.list.filter(s=>s.P.length).map(s=>s.c).concat(CityMap.stations.map(s=>[s.x,s.z]),CityMap.stops.map(s=>[s.x,s.z]));
  const KIND={checkout:of('d'),memory:of('EBmz'),timing:rail,catch:of('ayf'),sort:of('hte'),grid:rail,slalom:of('u'),collect:parks,target:of('vA'),parking:of('aDk')};
  const land=(x,z)=>{const u=Math.floor(x/1024)+'_'+Math.floor(z/1024);return Geography.available.has(u)||Suburbs.has(u)};
  // The edge of the ground: nothing closer than 400 m to it.
  const inside=(x,z)=>[[400,0],[-400,0],[0,400],[0,-400]].every(([a,c])=>land(x+a,z+c));
  const city=(x,z)=>!Suburbs.covers(Math.floor(x/128),Math.floor(z/128)),out={};
  for(const k in KIND){const s=new Set();out[k]=KIND[k].filter(([x,z])=>{const c=Math.round(x/30)+'_'+Math.round(z/30);return inside(x,z)&&!s.has(c)&&s.add(c)}).map(([x,z])=>[Math.round(x),Math.round(z),city(x,z)?1:0])}
  return {out,taken:Quests.list.filter(q=>!q.away?.()&&!/^citygame/.test(q.id)).map(q=>[q.x,q.z])}
 });
 console.log(Object.entries(all.out).map(([k,v])=>`${k} ${v.filter(q=>q[2]).length}+${v.filter(q=>!q[2]).length}`).join(', '));
 /* ---- is there room to stand? ---- */
 const look=(p,[x,z])=>p.evaluate(async([x,z])=>{
  const wait=ms=>new Promise(f=>setTimeout(f,ms)),t=Date.now();while(Rebuild.loading&&Date.now()-t<20000)await wait(20);
  if(await Rebuild.go({n:'',x,z,street:1})===false)return 'nowhere to stand';
  const q={x,z};while(!q.spot&&!(q.late>10)&&Date.now()-t<25000){Quests.settle(q);if(!q.spot)await wait(10)}
  const o=q.spot;if(!o)return 'no spot';if(Math.hypot(o.x-x,o.z-z)>130)return 'far';
  const side=Walkways.near(o.x,o.z,60).filter(r=>!r.foot&&r.sides).some(r=>r.sides.some(w=>{const s=Walkways.where(w,o.x,o.z),e=Walkways.spot(w,s,.92,{});return Math.hypot(e.x-o.x,e.z-o.z)<1.5}));if(!side)return 'no sidewalk';
  if(Walkways.road(o.x,o.z))return 'roadway';const c=Math.cos(o.a),s=Math.sin(o.a);
  for(const [u,w] of [[-1.3,0],[1.3,0],[0,1.2],[1.3,1]]){const X=o.x+u*c+w*s,Z=o.z-u*s+w*c,y=Rebuild.surface(X,Z);if(!(Math.abs(y-o.y)<.45))return 'uneven';if(w===0&&collide({x:X,y:o.y+.6,z:Z},.25))return 'blocked'}
  if(Quests.list.some(k=>k.spot&&!/^citygame/.test(k.id)&&Math.hypot(k.spot.x-o.x,k.spot.z-o.z)<25))return 'next to another place';
  const st=Rebuild.nearestStreet(o.x,o.z)[0];if(/expy|expressway|turnpike|freeway|ramp|^I-/i.test(st))return 'highway';
  const title=s=>/[a-z]/.test(s)?s:s.toLowerCase().replace(/(^|[\s-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
  // The game's own list has no names for the far Northeast.
  const MORE=[['Fox Chase',40.0765,-75.081],['Bustleton',40.083,-75.033],['Somerton',40.121,-75.014],['Torresdale',40.0545,-74.985],['Holmesburg',40.042,-75.027],['Parkwood',40.094,-74.974],['Normandy',40.1115,-74.987]].map(([n,a,b])=>{const [x,z]=CityScale.project(a,b);return{n,x,z}});
  const hood=(x,z)=>HOODS.filter(h=>!Suburbs.covers(Math.floor(h.x/128),Math.floor(h.z/128))).concat(MORE).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0].n;
  const city=!Suburbs.covers(Math.floor(o.x/128),Math.floor(o.z/128));return {x:+o.x.toFixed(1),z:+o.z.toFixed(1),st:title(st),area:city?hood(o.x,o.z):OuterMap.town(o.x,o.z)}
 },[x,z]);
 /* ---- choosing ---- */
 const taken=all.taken.slice(),chosen=[],bad={},keys=Object.keys(all.out),pool={};
 for(const c of[1,0])for(const k of keys)pool[k+c]=all.out[k].filter(q=>q[2]===c).map(q=>({x:q[0],z:q[1],d:Math.min(...taken.map(t=>Math.hypot(t[0]-q[0],t[1]-q[1])))}));
 const claim=(x,z)=>{for(const k in pool)for(const q of pool[k])q.d=Math.min(q.d,Math.hypot(q.x-x,q.z-z))};
 const next=k=>{let b=null;for(const q of pool[k])if(!q.no&&(!b||q.d>b.d))b=q;return b};
 const jobs=[];for(const c of[1,0])for(let i=0;i<10;i++)for(const k of keys)jobs.push([k,c]);
 await Promise.all(pages.map(async p=>{
  for(let j;j=jobs.shift();){const [k,c]=j;
   for(let n=0;n<40;n++){const q=next(k+c);if(!q){console.log('OUT OF ADDRESSES',k,c);break}q.no=1;const was=q.d;claim(q.x,q.z);taken.push(q.at=[q.x,q.z]);
    let o;try{o=await look(p,[q.x,q.z])}catch(e){o=String(e.message).slice(0,60)}
    if(typeof o==='string'){taken.splice(taken.indexOf(q.at),1);for(const k in pool)for(const e of pool[k])e.d=Math.min(...taken.map(t=>Math.hypot(t[0]-e.x,t[1]-e.z)));bad[o]=(bad[o]||0)+1;continue}
    chosen.push({k,c,...o,d:Math.round(was)});if(chosen.length%20===0)console.log(chosen.length,Math.round(performance.now()/1000)+' s');break}
  }
 }));
 await b.close();
 /* Level 1 is the closest to City Hall, level 20 the farthest. */
 const rows=[];keys.forEach((k,f)=>chosen.filter(q=>q.k===k).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)).forEach((q,l)=>rows[l*10+f]=[q.x,q.z,q.st,q.area]));
 console.log('not used:',JSON.stringify(bad));const near=rows.map((a,i)=>Math.min(...rows.filter((_,j)=>j!==i).map(b=>Math.hypot(a[0]-b[0],a[1]-b[1]))));
 console.log(`${rows.filter(Boolean).length} places, ${chosen.filter(q=>q.c).length} in the city. Closest two: ${Math.round(Math.min(...near))} m`);
 if(rows.filter(Boolean).length!==200)process.exit(1);
 fs.writeFileSync(path.join(__dirname,'../../js/challenge-places.js'),`/* Where the 200 city challenges stand: x, z, street, neighborhood or town, in the order of CityGames.defs.\n   Written by raw/rig/challenge-places.cjs, don't edit by hand. */\n'use strict';\nconst CHALLENGE_PLACES=[\n${rows.map(r=>JSON.stringify(r)).join(',\n')}\n];\n`)
})().catch(e=>{console.error(e);process.exit(1)});
