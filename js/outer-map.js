/* The city map past the city line: land, water, streets and town names from
   map/suburb/atlas.bin (raw/rebuild/suburb/atlas.py), in the colours of
   map/atlas.png. js/city-map.js draws it, js/atlas.js asks it for streets.
   It loads after the start and is kept as lines, so it is sharp at any zoom. */
'use strict';
const OuterMap=(()=>{
 const BOX=[-24576,-22528,44032,35840],BLOCK=2048,SCALE=14,FILL=['#374951','#3a554f','#487660','#196387'],DIM='#16485f';
 let ready,names=[''],far=[],squares=[],towns=[],county=[],picture=null,todo=0,view=null,viewKey='';
 const at=new Map(),off=typeof location!=='undefined'&&new URLSearchParams(location.search).has('nosuburbs');
 const load=()=>off?Promise.resolve():ready??=fetch('map/suburb/atlas.bin').then(r=>{if(!r.ok)throw Error('No map past the city line');return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()}).then(b=>read(new Uint8Array(b))).catch(e=>console.warn(e.message));
 function read(b){
  let i=0;const get=()=>{let v=0,m=1,c;do{c=b[i++];v+=(c&127)*m;m*=128}while(c>127);return v%2?-(v+1)/2:v/2};
  const text=n=>{const s=new Uint8Array(n);for(let k=0;k<n;k++)s[k]=get();return new TextDecoder().decode(s)};
  const path=(u,x=0,z=0)=>{const n=get(),p=new Array(n);let a=0,c=0;for(let k=0;k<n;k++){a+=get();c+=get();p[k]=[x+a*u,z+c*u]}return p};
  const list=f=>{const n=get(),o=new Array(n);for(let k=0;k<n;k++)o[k]=f();return o};
  names=text(get()).split('\n');far=list(()=>list(()=>path(4)));
  squares=list(()=>{
   const q={i:get(),j:get()},x=q.i*BLOCK,z=q.j*BLOCK;at.set(q.i+'_'+q.j,q);
   q.fill=[0,1,2,3].map(()=>list(()=>list(()=>path(2,x,z))));q.creek=list(()=>path(2,x,z));let n=0;
   q.rows=list(()=>[get(),names[n+=get()],path(.5,x,z)]);return q
  });
  towns=list(()=>({name:text(get()),x:get(),z:get(),rank:get()}));county=list(()=>path(4))
 }
 const trace=(p,l,shut)=>{for(let k=0;k<l.length;k++)k?p.lineTo(l[k][0],l[k][1]):p.moveTo(l[k][0],l[k][1]);if(shut)p.closePath()};
 /* The square as drawable paths, made the first time it is on screen. The same
    shape as a square of CityMap's own streets: roads by rank, and names. */
 function open(q){
  if(q.roads)return q;
  q.land=q.fill.map(L=>{if(!L.length)return null;const p=new Path2D();for(const r of L)for(const l of r)trace(p,l,true);return p});
  q.water=new Path2D();for(const l of q.creek)trace(q.water,l);
  q.roads=[0,1,2,3].map(()=>null);q.names=[];
  for(const [k,name,p] of q.rows){
   const rank=k===4?0:k;trace(q.roads[rank]??=new Path2D(),p);if(!name||k===4)continue;
   let a=p[0],b=p[1],best=0;for(let n=1;n<p.length;n++){const e=Math.hypot(p[n][0]-p[n-1][0],p[n][1]-p[n-1][1]);if(e>best){best=e;a=p[n-1];b=p[n]}}
   if(best<30)continue;let t=Math.atan2(b[1]-a[1],b[0]-a[0]);if(t>Math.PI/2)t-=Math.PI;if(t<=-Math.PI/2)t+=Math.PI;
   q.names.push({name,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,t,rank,l:best})
  }
  return q
 }
 const cells=(x0,z0,x1,z1)=>{const o=[];for(let i=Math.floor(x0/BLOCK);i<=Math.floor(x1/BLOCK);i++)for(let j=Math.floor(z0/BLOCK);j<=Math.floor(z1/BLOCK);j++){const q=at.get(i+'_'+j);if(q)o.push(open(q))}return o};
 function ground(g,list){
  FILL.forEach((c,k)=>{g.fillStyle=c;for(const q of list)if(q.land[k])g.fill(q.land[k],'evenodd')});
  g.strokeStyle=FILL[3];g.lineWidth=7;for(const q of list)g.stroke(q.water)
 }
 let rivers;const dim=g=>{if(!rivers){rivers=new Path2D();for(const r of far)for(const l of r)trace(rivers,l,true)}g.fillStyle=DIM;g.fill(rivers,'evenodd')};
 /* Streets as map/atlas.png shows them. */
 function streets(g,list){for(const [r,w,c] of [[3,14,'#749097'],[2,14,'#749097'],[1,28,'#9caeb0'],[0,42,'#ddbd7c']]){g.lineWidth=w;g.strokeStyle=c;for(const q of list)if(q.roads[r])g.stroke(q.roads[r])}}
 /* The whole area for far zooms, a few squares a frame the first time. */
 function paint(){
  if(!picture){picture=document.createElement('canvas');picture.width=Math.ceil(BOX[2]/SCALE);picture.height=Math.ceil(BOX[3]/SCALE);todo=0;const g=picture.getContext('2d');g.setTransform(1/SCALE,0,0,1/SCALE,-BOX[0]/SCALE,-BOX[1]/SCALE);g.lineCap=g.lineJoin='round';dim(g)}
  const g=picture.getContext('2d'),start=performance.now();
  while(todo<squares.length&&performance.now()-start<9){const q=open(squares[todo++]),x=q.i*BLOCK,z=q.j*BLOCK;g.save();g.beginPath();g.rect(x,z,BLOCK,BLOCK);g.clip();ground(g,[q]);streets(g,[q]);g.restore()}
  if(todo<squares.length)CityMap.ask()
 }
 /* Under everything but the city's own picture. */
 function draw(g,near,x0,z0,x1,z1){
  if(!squares.length)return;
  if(near){dim(g);ground(g,cells(x0,z0,x1,z1))}else{paint();g.imageSmoothingQuality='high';g.drawImage(picture,BOX[0],BOX[1],picture.width*SCALE,picture.height*SCALE);g.imageSmoothingQuality='low'}
  if(near)return;g.save();g.lineWidth=Math.max(60,(x1-x0)/900);g.strokeStyle='#8fa6ad88';g.setLineDash([g.lineWidth*4,g.lineWidth*3]);const p=new Path2D();for(const l of county)trace(p,l);g.stroke(p);g.restore()
 }
 /* A piece round the player for the round map, drawn again every few hundred metres. */
 function mini(x,z){
  if(!squares.length)return null;
  const N=640,W=N/.16,u=Math.round(x/700)*700,v=Math.round(z/700)*700,key=u+'_'+v+CityMap.transit;
  if(key!==viewKey){
   viewKey=key;const list=cells(u-W/2-20,v-W/2-20,u+W/2+20,v+W/2+20);if(!list.length){view=null;return null}
   const c=view?.c||document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.setTransform(.16,0,0,.16,N/2-u*.16,N/2-v*.16);g.lineCap=g.lineJoin='round';ground(g,list);streets(g,list);
   if(CityMap.transit)CityMap.rails(g,()=>30,8);view={c,x:u-W/2,z:v-W/2,W}
  }
  return view
 }
 const close=(p,x,z)=>{let d=1e18,o;for(let k=1;k<p.length;k++){const [a,b]=p[k-1],e=p[k][0]-a,f=p[k][1]-b,t=clamp(((x-a)*e+(z-b)*f)/(e*e+f*f||1)),u=a+t*e,v=b+t*f,q=(x-u)**2+(z-v)**2;if(q<d){d=q;o=[u,v,Math.atan2(-e,-f)]}}return [Math.sqrt(d),...o]};
 /* The closest street a player can stand on: [distance, name, x, z, yaw]. */
 function nearest(x,z,reach=550){
  let best=null,d=reach;const i=Math.floor(x/BLOCK),j=Math.floor(z/BLOCK);
  for(let r=0;r<26&&(r-1)*BLOCK<d;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(Math.max(Math.abs(a),Math.abs(b))===r)for(const [k,name,p] of at.get((i+a)+'_'+(j+b))?.rows||[])if(k&&k<4&&p.length>1){const [e,u,v,yaw]=close(p,x,z);if(e<d){d=e;best=[d,name||town(u,v),u,v,yaw]}}
  return best
 }
 /* The same from the pages in memory, which also know every alley. */
 function street(x,z){
  let best=null,d=1e9;const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-3;a<4;a++)for(let b=-3;b<4;b++)for(const [,p,id] of Survey.data.tiles[tkey(i+a,j+b)]?.s||[])if(id[0]==='s'&&p.length>1){const n=Suburbs.name(id),[e,u,v,yaw]=close(p,x,z),q=e+(n?0:30);if(q<d){d=q;best=[e,n||town(u,v),u,v,yaw]}}
  return best
 }
 const town=(x,z)=>{let d=1e18,o='';for(const t of towns){const q=(t.x-x)**2+(t.z-z)**2;if(q<d){d=q;o=t.name}}return o||'Past the city line'};
 function find(text){const seen=new Set(),out=[];for(const q of squares)for(const [k,name,p] of q.rows)if(name&&k<4&&!seen.has(name+q.i+q.j)&&name.toUpperCase().includes(text)){seen.add(name+q.i+q.j);out.push([-1,name,,,,k?'ST':'EXPY',p]);if(out.length>34)return out}return out}
 return {load,draw,cells,mini,nearest,street,find,town,BOX,on:!off,get towns(){return towns},get ready(){return squares.length>0},get painted(){return todo>0&&todo>=squares.length}}
})();
