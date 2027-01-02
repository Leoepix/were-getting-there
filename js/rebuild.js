/* The geographic entry point owns both mesh and contact data. No legacy world
   constructor, road index, background terrain, saves or traffic is started. */
const Rebuild=(()=>{
 const tiles=new Map(),P=Game.P,keys=new Set(),T=T3;
 let mapUpdate,vine,level=0,last=0,overview=false,home,readout;
 const key=(x,z)=>tkey(Math.floor(x/128),Math.floor(z/128));
 const bin=(x,z)=>Math.floor(x/4)*65536+Math.floor(z/4);
 const surfaces=new Map();
 function index(){
  for(const [k,[top,low]] of Object.entries(vine.mesh)){
   const levels=[new Map(),new Map()];surfaces.set(+k,levels);
   for(const [l,v] of [top,low].entries()){
    for(let i=0;i<v.length;i+=3){
     const [a,b,c]=v.slice(i,i+3);
     const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3,id=bin(x,z);
     if(!levels[l].has(id))levels[l].set(id,[]);
     levels[l].get(id).push([a,b,c])
    }
   }
  }
 }
 function sample(x,z,l=0){
  const grid=surfaces.get(key(x,z));
  if(grid){
   for(const [a,b,c] of grid[l].get(bin(x,z))||[]){
    const dx=x-a[0],dz=z-a[2],u=b[0]-a[0],v=b[2]-a[2],w=c[0]-a[0],t=c[2]-a[2];
    const det=u*t-v*w,r=(dx*t-dz*w)/det,s=(dz*u-dx*v)/det;
    if(r>=-1e-7&&s>=-1e-7&&r+s<=1.0000001)return a[1]+r*(b[1]-a[1])+s*(c[1]-a[1])
   }
   return null
  }
  return l?null:dem(x,z)
 }
 function dem(x,z){
  const h=Survey.at(x,z)?.h;if(!h)return null;
  const u=x/4-Math.floor(x/128)*32,v=z/4-Math.floor(z/128)*32;
  const a=u%1,b=v%1,i=Math.floor(u)+33*Math.floor(v);
  return (a+b<=1?h[i]*(1-a-b)+h[i+1]*a+h[i+33]*b:h[i+34]*(a+b-1)+h[i+1]*(1-b)+h[i+33]*(1-a))/100
 }
 const surface=(x,z)=>sample(x,z)??dem(x,z)??Outer.height(x,z)??0;
 // The station quay is a vertical retaining wall. The terrain raster
 // alternates between water, highway, and viaduct elevations at its edge.
 function quay(x,z,y){
  if(z< -590||z>80||x> -1370||x< -1640)return y;
  const points=[[-640,-1397.39],[-512,-1405.25],[-499.46,-1408],[-384,-1441.37],[-256,-1478.48],[-128,-1521.36],[-86.44,-1536],[0,-1567.69],[128,-1623.47]];
  const i=points.findIndex(v=>v[0]>=z),[a,b]=points[i-1],[c,d]=points[i];
  const distance=Math.abs(x-lerp(b,d,(z-a)/(c-a)));
  return lerp(y,1.85,clamp((13-distance)/6)*clamp((z+590)/50)*clamp((80-z)/50))
 }
 function grid(t,h,banks){
  const wet=banks&&new Set(banks[0]);
  const a=[],p=i=>[128*t.i+i%33*4,h[i]/100,128*t.j+Math.floor(i/33)*4];
  for(let i=0;i<1056;i++)if(i%33!==32&&!wet?.has(Math.floor(i/33)*32+i%33))a.push(p(i),p(i+33),p(i+1),p(i+1),p(i+33),p(i+34));
  if(banks){
   const land=banks[1];
   for(let i=0;i<land.length;i+=2)a.push([land[i],surface(land[i],land[i+1]),land[i+1]]);
  }
  if(banks&&t.i<=-11&&t.i>=-13&&t.j>=-5&&t.j<=0)
   for(const p of a)p[1]=quay(p[0],p[2],p[1]);
  return a
 }
 function inRiver(x,z){
  const v=Survey.at(x,z)?.banks?.[2];
  if(!v)return Suburbs.wet(x,z);
  const side=(a,b)=>(v[b]-v[a])*(z-v[a+1])-(v[b+1]-v[a+1])*(x-v[a]);
  for(let i=0;i<v.length;i+=6){
   const a=side(i,i+2),b=side(i+2,i+4),c=side(i+4,i);
   if(Math.min(a,b,c)>=0||Math.max(a,b,c)<=0)return true
  }
  return false
 }
 // A generator: stream() does a few milliseconds of it a frame. The land is graded
 // in one go, because the tiles beside it and whoever stands here read it.
 function* build(t,k,D){
  const {i,j}=t,g=t.group;
  Cuts.banks(t,D);HighwayPhase.level(t,D);Metro.footprints(D);Rails.footprints(D,t);West.grade(t,D);Interchange.grade(t,D);Rails.grade(t,D);Cuts.grade(t,D);yield;
  const [top,low,walls,lips,soffit=[]]=vine.mesh[k]||[grid(t,D.h,D.banks),[],[],[]];
  function mesh(data,color){
   const geo=new T.BufferGeometry(),mat=color?new T.MeshLambertMaterial({color,side:T.DoubleSide}):null;
   if(mat)mat.userData.own=true;
   geo.setAttribute('position',new T.Float32BufferAttribute(data.flat(),3));
   geo.computeVertexNormals();
   const m=new T.Mesh(geo,mat);m.receiveShadow=true;g.add(m);return m
  }
  for(const [l,list] of [top,low].entries()){
   if(!list.length)continue;
   for(let j=0;j<list.length;j+=3){
    const a=list[j],b=list[j+1],c=list[j+2];
    if((b[0]-a[0])*(c[2]-a[2])>(b[2]-a[2])*(c[0]-a[0]))[list[j+1],list[j+2]]=[c,b]
   }
   const m=mesh(list);yield;yield* Survey.pavement(t,D,m,l);m.name=l?'I-676':'Street';
  }
  const concrete=[],cap=[],quad=(arr,a,b,c,d)=>arr.push(a,b,c,a,c,d);
  function barrier(a,b,lo,hi){
   const dx=b[0]-a[0],dz=b[2]-a[2];
   const o=addCol((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(dx,dz)/2,.15,Math.atan2(-dz,dx),'parapet');
   o.y0=lo;o.y1=hi;t.colO.push(o)
  }
  for(const [a,b,c,d] of walls){
   quad(concrete,a,b,d,c);barrier(a,b,Math.min(c[1],d[1])-.2,Math.max(a[1],b[1])-.12)
  }
  for(const [a,b] of lips){
   const lift=([x,y,z],h)=>[x,y+h,z];
   quad(concrete,lift(a,-.66),lift(b,-.66),lift(b,.85),lift(a,.85));
   quad(cap,lift(a,.85),lift(b,.85),lift(b,1),lift(a,1));
   barrier(a,b,Math.min(a[1],b[1])-.68,Math.max(a[1],b[1])+1)
  }
  if(soffit.length)mesh(soffit,0x776f65).castShadow=true;
  if(D.banks){
   const [,,water,edges]=D.banks,plane=[],bank=[];
   for(let i=0;i<water.length;i+=2)plane.push([water[i],.15,water[i+1]]);
   if(plane.length)mesh(plane,0x407c90).name='Tidal water';
   for(const edge of edges){
    let previous;
    for(const [x,z] of edge){
     const point=[x,Math.max(.16,quay(x,z,surface(x,z))),z];
     if(previous)quad(bank,previous,point,[x,-1,z],[previous[0],-1,previous[2]]);
     previous=point
    }
   }
   if(bank.length)mesh(bank,0x827e74).name='Riverbank'
  }
  if(concrete.length)mesh(concrete,0xb3afa6).castShadow=true;
  if(cap.length)mesh(cap,0x605e58);
  yield;Survey.build(t,g);yield;West.draw(t,g);yield;StreetsPhase.build(t,D);yield;yield* HighwayPhase.build(t,D);yield;Cuts.draw(t);yield;Rails.build(t);yield;GroundCover.finish(g,t);yield;yield* Metro.clip(t);yield* Rails.clip(t);W.city.add(g);tiles.set(k,t)
 }
 let job=null;
 const remove=t=>{HighwayPhase.drop(t);Survey.drop(t);disposeTree(t.group);t.colO.forEach(rmCol)};
 /* The tiles round the view, nearest first. At speed also those round the place
    it will reach in two seconds, so what comes out of the fog is there already. */
 function stream(all,focus=P){
  if(!all)Pace.follow(focus);
  const lead=all?focus:Pace.lead(focus),spots=(lead===focus?[focus]:[focus,lead]).map(p=>[Math.floor(p.x/128),Math.floor(p.z/128)]);
  const far=(i,j)=>Math.min(...spots.map(([x,z])=>Math.hypot(x-i,z-j)));
  // One left behind by a jump may have lost its land. Anything else is finished.
  if(job&&(Survey.data.tiles[job.k]!==job.D||far(job.t.i,job.t.j)>5.3)){remove(job.t);job=null}
  const next=()=>{
   let best=null,d=1e9;const [x,z]=spots[0];
   for(const [a,b] of spots)for(let i=a-4;i<=a+4;i++)for(let j=b-4;j<=b+4;j++){
    if(Math.hypot(a-i,b-j)>4.4)continue;const e=Math.hypot(x-i,z-j);if(e>=d)continue;
    const k=tkey(i,j),D=Survey.data.tiles[k];if(D&&!tiles.has(k)){d=e;best={i,j,k,D}}
   }
   return best&&{k:best.k,D:best.D,t:best={i:best.i,j:best.j,colO:[],group:new T.Group()}}
  };
  // The nearer a missing tile, the longer the frame may wait for it.
  const t0=performance.now();
  for(;;){
   if(!job){job=next();if(!job)break;job.it=build(job.t,job.k,job.D)}
   const d=Math.hypot(job.t.i*128+64-focus.x,job.t.j*128+64-focus.z)-90,ms=(d<250?20:d<400?Pace.TILE*1.8:Pace.TILE)-(performance.now()-t0);
   if(all)Pace.whole(job.it);else if(ms<=0||!Pace.slice(job.it,ms))break;
   job=null
  }
  for(const [k,t] of tiles)if(far(t.i,t.j)>5.3){remove(t);tiles.delete(k)}
  Outer.stream(focus,all);Survey.update(focus);CarModels.update(focus);if(typeof Models!=='undefined')Models.update(tiles,focus,all);Rails.stream(focus,all);Stations.stream(focus,all);if(all)Metro.stream(focus,true);
  if(typeof Parks!=='undefined')Parks.update(focus,all);if(typeof CityParks!=='undefined')CityParks.update(focus,all);if(typeof ParkingDecks!=='undefined')ParkingDecks[all?'settle':'update'](tiles,focus);if(typeof Stores!=='undefined')Stores.update(tiles,focus,all);if(typeof WillowGrove!=='undefined')WillowGrove.update(tiles,focus,all);if(typeof Industry!=='undefined'){if(all)Industry.settle(focus);else Industry.update(focus)}if(typeof SuburbTrees!=='undefined')SuburbTrees.update(tiles,focus,all)
 }
 const starts=[
  ['21st & Winter',-883.1,-733.8,0,-.166],
  ['I-676 · westbound',-830,-773,1,1.41],
  ['LOVE Park',-178,-215,0,-.16],
  ['South Philly',-6.3,2812,0,-.16],
  ['North Broad',1054,-6314,0,-.17],
  ['Northeast',9297.3,-10239.3,0,0],
  ['Old City',1357.8,-289.7,0,-1.4],
  ['West Philly',-4475,-176,0,2.98],
  ['30th Street · lower',-1586,-338,0,-.168,4.31],
  ['Ben Franklin Bridge',1900,-193.5,0,-1.795,31.4],
  ['Race St · bike lane',949,-281.84,0,-1.74],
  ['I-95 · northbound',1950.33,-501.335,0,0,11.76],
  ['I-76 · Schuylkill',-1529,-916.83,0,.489,16.57],
  ['Market St · El',-4741.49,-763.41,0,-1.73],
  ['Italian Market',487.66,1506.32,0,-.16],
  ['Market offices',-345.84,-54.01,0,1.41],
  ['Old City · 3rd',1595.93,-150.45,0,-.16],
  ['West · Walnut',-4313.92,-350.08,0,1.41],
  ['Homes · Clarion St',-253.2,2327,0,Math.PI-.16],
  ['Homes · Hazel Ave',-5050,181.3,0,1.41],
  ['City Hall',-14,-124,0,Math.PI-.12,,.42],
  ['One Liberty',-460,-86,0,-2.3,,.8],
  ['Art Museum',-1330,-1320,0,0.81,,0.1],
  ['Comcast Center',-411,-168,0,0.26,,0.75],
  ['Comcast Technology Center',-679,-352,0,-2.09,,0.75],
  ['BNY Mellon Center',-460,-248,0,2.75,,0.6],
  ['Two Liberty Place',-259,53,0,1.97,,0.8],
  ['PSFS Building',336,52,0,2.36,,0.75],
  ['Independence Hall',1173,348,0,2.80,,0.3],
  ['Christ Church',1695,226,0,0.12,,0.45],
  ['Cira Centre',-1540,-520,0,1.17,,0.35],
  ['Homes · Washington Square',1202.5,812.8,0,1.87,,0.02],
  ['Homes · Rittenhouse',-1163.0,488.0,0,1.88,,0.02],
  ['Homes · North Philly',-1517.6,-2978.2,0,0.30,,0.02],
  ['Homes · Fishtown',3030.5,-2594.5,0,0.86,,0.02],
  ['Homes · Northern Liberties',1703.2,-1671.6,0,0.31,,0.02],
  ['Homes · Cobbs Creek',-6556.3,-580.3,0,1.87,,0.02],
  ['Homes · Northeast',9262.1,-9336.3,0,-1.75,,0.02],
  ['Homes · Fairmount',-928.3,-1534.9,0,1.87,,0.02],
  ['Shops',733.9,1579.8,0,.1,,.05],
  ['Strip mall',15419.4,-16823.7,0,-2.07,,.03],
  ['Old mill',872.1,-1142.7,0,-2.77,,.16],
  ['Apartment block',4463.9,-4458.8,0,-2.14,,.05],
  ['Office towers',-560,300,0,0,170,-.22],
  ['Shops · Italian Market',406.9,1960.2,0,-0.37,,.05],
  ['Shops · South Street',878.0,1140.2,0,1.2,,.05],
  ['Shops · 52nd Street',-5315.9,-327.2,0,2.77,,.05],
  ['Shops · East Passyunk',-242.8,2777.6,0,-0.95,,.05],
  ['Shops · Chestnut Hill',-3620.1,-13696.5,0,0.71,,.05],
  ['Shops · Kensington Avenue',4027.9,-4708.8,0,-1.16,,.05],
  ['Park · Rittenhouse Square',-745,365,0,-.95,,-.01],
  ['Park · Valley Green Inn',-4630,-11281,0,1.05,,.04],
  ['Park · Forbidden Drive',-4588,-11132,0,.45,,.02],
  ["Park · Devil's Pool",-4322,-10950,0,-.2,,.2],
  // Past the city line
  ['69th Street Terminal',-8172,-1031,0,-.27,,.1],
  ['Lansdowne',-9301,1439,0,-2.03,,.12],
  ['Ardmore · Suburban Square',-10793,-6252,0,-1.60,,.16],
  ['Bryn Mawr',-13221.5,-7692,0,2.57,,.06],
  ['Villanova',-15357,-9212,0,-.33,,.22],
  ['Wayne',-19178,-10170,0,.40,,.12],
  ['King of Prussia',-19245,-14950,0,.61,,.05],
  ['Conshohocken',-11962,-13748,0,2.49,,.03],
  ['Norristown',-15393,-18138,0,-2.27,,.2],
  ['Media',-19489,3711,0,-.34,,.12],
  ['Swarthmore',-16213,5310,0,.62,,.1],
  ['Jenkintown',3237.5,-15768,0,-.41,,.06],
  ['Haddonfield',11384,5953.5,0,.63,,.12],
  ['Willow Grove Park',3352,-20784,0,-2.27,,.06],
  // Work: js/industry.js, js/works.js, js/parking-decks.js
  ['Port · Packer Terminal',2470,5530,0,2.82,,.12],
  ['Port · Tioga',6905,-3010,0,-2.5,,.12],
  ['Port · Southport imports',918.2,6963.7,0,.9,,-.02],
  ['Pier · Race Street',2075,-88,0,-1.5,,-.02],
  ['Pier · Penn’s Landing',2004,1060,0,.05,,-.02],
  ['Chemical plant · Bridesburg',7985,-5905,0,.4,,.2],
  ['Parking deck · 10th Street',984,196,0,-1.4,,.1]
 ];
 let journey=0,loading=false,flight=null,sprint=false,runButton;
 const driving=()=>typeof Driver!=='undefined'&&!!Driver.on;
 function controls(){
  runButton.setAttribute('aria-pressed',String(sprint));
  Hud.hint(mouse.refused>2?'Drag to look around':'Click to look around')
 }
 /* The mouse looks around by itself once the browser hands it over, which it
    only does on a click or key press. Esc gives the cursor back and opens the
    menu (js/hud.js). Dialogs (R, G) free it while open.
    Dragging still works on touch screens and where the browser refuses. */
 const mouse={
  want:true,refused:0,canvas:null,gave:false,
  locked(){return !!this.canvas&&document.pointerLockElement===this.canvas},
  grab(){
   if(Inp.touch||this.locked()||Inp.free||document.querySelector('dialog[open],#wheel')||!this.canvas.requestPointerLock)return;
   try{this.canvas.requestPointerLock()?.catch?.(()=>{})}catch(e){}
  },
  turn(e,k){
   if(overview&&!flight)return;
   const v=flight||P,c=n=>clamp(n||0,-160,160);if(Game.ads&&!flight)k*=.55;
   v.yaw-=c(e.movementX)*k;v.pitch=clamp(v.pitch-c(e.movementY)*k,-1.56,1.56)
  },
  init(canvas){
   this.canvas=canvas;let held=false,pressed=false;
   canvas.onpointerdown=e=>{
    if(this.locked())return;
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='mouse'){this.want=true;pressed=true;this.grab()}
   };
   canvas.onpointermove=e=>{if(e.buttons&&!this.locked())this.turn(e,.004)};
   addEventListener('mousemove',e=>{if(this.locked())this.turn(e,.0022)});
   document.addEventListener('pointerlockchange',()=>{
    const now=this.locked();
    if(now)this.refused=0;
    // Lost without a dialog opening: the player pressed Esc or left the window.
    else if(held&&!this.gave)Hud.open();
    held=now;this.gave=false;controls()
   });
   document.addEventListener('pointerlockerror',()=>{
    // A refusal right after Esc is normal; only repeated clicks count.
    if(pressed)this.refused++;pressed=false;controls()
   });
   for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>{if(this.want)this.grab()})
  },
  key(e){
   if(this.want&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!['Escape','KeyG','KeyR','KeyB','KeyZ','KeyK','KeyY'].includes(e.code))this.grab()
  },
  // Runs every frame, so any dialog gets a cursor however it was opened.
  // Inp.free: dev mode's panel is open and needs the cursor.
  // The weapon wheel works with the mouse captured (weapon-wheel.js).
  check(){if(this.locked()&&(Inp.free||document.querySelector('dialog[open]'))){this.gave=true;document.exitPointerLock()}}
 };
 function nearestStreet(x,z){
  let best=Infinity,place=null;
  for(const [,name,,,,kind,p] of Geography.graph.street){
   if(kind==='EXPY'||kind==='RAMP')continue;
   for(let j=1;j<p.length;j++){
    const [a,b]=p[j-1],dx=p[j][0]-a,dz=p[j][1]-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1));
    const u=a+t*dx,v=b+t*dz,d=Math.hypot(x-u,z-v);
    if(d<best){best=d;place=[name||'Philadelphia',u,v,Math.atan2(-dx,-dz)]}
   }
  }
  // Past the city line: the pages in memory first, then the whole map.
  const past=OuterMap.street(x,z)||OuterMap.nearest(x,z,best);if(past&&past[0]<best)place=past.slice(1,5);
  return place
 }
 // Walls are thin, so a spot inside a building has to be found from its outline.
 function indoors(x,z,y){
  const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const [h,rings,,fid] of Survey.data.tiles[tkey(a,b)]?.b||[]){
   if(Terminal69.owns(fid))continue;
   if(typeof OuterLandmarks!=='undefined'&&OuterLandmarks.lift(fid)||typeof Industry!=='undefined'&&Industry.omit(fid)||typeof ParkingDecks!=='undefined'&&ParkingDecks.get(fid))continue;
   let hit=false;
   for(const ring of rings)for(let n=0,m=ring.length-1;n<ring.length;m=n++){
    const [u,v]=ring[n],[c,d]=ring[m];
    if((v>z)!==(d>z)&&x<u+(c-u)*(z-v)/(d-v))hit=!hit
   }
   if(!hit)continue;
   const points=rings.flat(),X=points.map(p=>p[0]),Z=points.map(p=>p[1]),ys=points.map(p=>surface(...p));
   if(West.omit((Math.min(...X)+Math.max(...X))/2,(Math.min(...Z)+Math.max(...Z))/2))continue;
   if(y>Math.min(...ys)-1&&y<Math.max(...ys)+h)return true
  }
  return false
 }
 // Whatever is built to stand on right at height h: a bridge, a platform, a pier, a parking deck.
 function deckAt(x,z,h,exact){
  const terminal=Terminal69.floor(x,z,h);if(terminal!=null)return terminal;
  const d=Rails.floor(x,z,h)??East.floor(x,z,h)??West.floor(x,z,h)??HighwayPhase.floor(x,z,h)??(typeof Parks!=='undefined'?Parks.floor(x,z,h,exact):null)??(typeof CityParks!=='undefined'?CityParks.floor(x,z,h):null)??(typeof ParkingDecks!=='undefined'?ParkingDecks.floor(x,z,h):null)??(typeof Industry!=='undefined'?Industry.floor(x,z):null)??(typeof Stores!=='undefined'?Stores.floor(x,z,h):null)??(typeof WillowGrove!=='undefined'?WillowGrove.floor(x,z,h):null);
  // A footbridge that lies just over a street or a bank: its boards, not what is under them.
  const c=d!=null&&typeof CityParks!=='undefined'?CityParks.floor(x,z,h):null;return c!=null&&c>d&&c-h<=.44?c:d
 }
 // The highest thing to stand on at or below y: street, bridge, ramp or El
 // platform. From under everything it is the nearest one above.
 function footing(x,z,y,deep=12){
  if(!Survey.at(x,z))return null;
  const wet=inRiver(x,z),low=sample(x,z,1);let top=wet?null:sample(x,z);
  if(top!==null&&Survey.at(x,z).banks)top=quay(x,z,top);
  const ground=top??low??0,reach=y+.5,q=Metro.locate(x,z);
  const options=[[top,0],[low,1]].filter(([h])=>h!==null).map(([h,level])=>({x,y:h,z,level}));
  for(let h=Math.min(reach,ground+70);h>Math.min(reach,ground)-deep;h-=.4){
   const metro=q&&Metro.floor(q.s,q.v,h);
   if(metro?.r&&metro.f<=reach&&Metro.roomy(q.s,q.v,metro.f)){options.push({x,y:metro.f,z,level:0,metro:true});break}
   const rail=[[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24]].map(([a,b])=>Stations.floor(x+a,z+b,h));
   if(rail.every(Boolean)&&rail[0].y<=reach){options.push({x,y:rail[0].y,z,level:0,station:rail[0].st});break}
   const deck=deckAt(x,z,h,true);
   if(deck!=null&&deck<=reach){options.push({x,y:deck,z,level:0});break}
  }
  const below=options.filter(o=>o.y<=reach);
  return below.length?below.reduce((a,b)=>b.y>a.y?b:a):options.reduce((a,b)=>!a||b.y<a.y?b:a,null)
 }
 /* Where to put the player down when the camera is at x, y, z: right below it,
    or the closest free spot when that is a building, a wall or the river. */
 function land(x,y,z){
  for(let r=0;r<=60;r+=r<12?1:3){
   const n=r?Math.ceil(2*Math.PI*r/(r<12?1:3)):1;
   for(let i=0;i<n;i++){
    const a=i/n*2*Math.PI,spot=footing(x+r*Math.cos(a),z+r*Math.sin(a),y);
    if(spot&&!collide({x:spot.x,y:spot.y+.5,z:spot.z},.32)&&!indoors(spot.x,spot.z,spot.y))return spot
   }
  }
  return null
 }
 /* The player now stands on this footing: tell whoever owns it. */
 function settle(spot){
  level=spot.level;if(spot.metro)Metro.move(.001,0);if(spot.station)Stations.on=spot.station
 }
 /* Going anywhere else on the map ends a visit to the floors under City Hall (js/depths.js). */
 const below=()=>Depths.on,surfaceNow=()=>{if(below())Depths.drop()};
 async function toggleFlight(){
  if(loading||below())return;
  if(flight){
   const current=++journey;loading=true;
   try{
    const {x,y,z,yaw,pitch,from}=flight;
    // A camera that never left the player just goes back to them.
    if(from&&Math.hypot(x-from.x,y-from.y,z-from.z)<.01){
     await Geography.near(P.x,P.z);if(current!==journey)return;
     if(!from.aerial)Object.assign(P,{yaw,pitch})
    }else{
     await Geography.near(x,z);if(current!==journey)return;
     stream(true,flight);
     const street=nearestStreet(x,z);
     let spot=land(x,y-CityScale.eye,z);
     if(!spot&&street){
      await Geography.near(street[1],street[2]);if(current!==journey)return;
      stream(true,{x:street[1],y:0,z:street[2]});spot=land(street[1],1e3,street[2])
     }
     if(!spot){await Geography.near(P.x,P.z);if(current!==journey)return}
     else{
      Metro.reset();Stations.reset();Trains.reset();Buses.reset();Object.assign(P,{x:spot.x,y:spot.y,z:spot.z,yaw,pitch,vy:0});settle(spot);
      if(street)home=street[0]
     }
    }
    flight=null;stream(true)
   }finally{if(current===journey)loading=false}
  }else{
   if(driving())Driver.leave();
   flight={x:P.x,y:P.y+CityScale.eye,z:P.z,yaw:P.yaw,pitch:P.pitch};
   if(overview)Object.assign(flight,{y:P.y+150,z:P.z+70,yaw:0,pitch:-Math.atan2(150,96)});
   flight.from={x:flight.x,y:flight.y,z:flight.z,aerial:overview};overview=false
  }
  controls()
 }
 async function start(i,place=starts[i]){
  surfaceNow();
  const current=++journey;loading=true;
  try{
  const [name,x,z,l,yaw]=place;
  await Geography.near(x,z);if(current!==journey)return;
  const ground=sample(x,z,l),y=place[5]??(typeof Industry!=='undefined'&&!l?Industry.floor(x,z):null)??ground;if(y===null)throw Error('Start outside surface');
  if(driving())Driver.leave(false);
  flight=null;controls();home=name;level=l;Metro.reset();Stations.reset();Trains.reset();Buses.reset();Game.setSpace({parent:W.scene,type:'street',fy:()=>Hero.floor},[x,y,z],yaw,place[6]??-.055);stream(true);Game.mode='street'
  }finally{if(current===journey)loading=false}
 }
 // Dev mode: load the city round a moving train, then take a place in it.
 async function aboard(p,take){
  if(loading||flight)return false;surfaceNow();if(driving())Driver.leave(false);const current=++journey;loading=true;
  try{
   await Geography.near(p.x,p.z);if(current!==journey)return false;
   Metro.reset();Stations.reset();Trains.reset();Buses.reset();level=0;const ok=take();if(!ok)await Geography.near(P.x,P.z);stream(true);return ok
  }finally{if(current===journey)loading=false}
 }
 /* Dev mode's jump to any point: feet on the ground there, or the camera above it
    when flying. y picks the level (a platform, a deck); without it, the street. */
 async function go({n,x,y,z,a=(flight||P).yaw,street}){
  if(loading)return false;surfaceNow();
  const current=++journey;loading=true;let place;
  try{
   await Geography.near(x,z);if(current!==journey)return false;
   if(flight){
    stream(true,{x,y:0,z});const pitch=-.35,top=y??Math.max(surface(x,z),footing(x,z,1e3)?.y??-1e3);
    flight={x,y:top+28,z,yaw:a,pitch};home=n||home;overview=false;stream(true,flight);controls();return true
   }
   stream(true,{x,y:0,z});
   const at=y===undefined?null:footing(x,z,y+.3,2);
   let spot=at&&Math.abs(at.y-y)<1&&!collide({x,y:at.y+.5,z},.3)?at:null;
   const near=street||!spot?nearestStreet(x,z):null;
   if(!spot&&!street)spot=land(x,footing(x,z,surface(x,z)+2)?surface(x,z)+2:1e3,z);
   if(!spot&&near){
    await Geography.near(near[1],near[2]);if(current!==journey)return false;
    stream(true,{x:near[1],y:0,z:near[2]});spot=land(near[1],surface(near[1],near[2])+2,near[2])||land(near[1],1e3,near[2])
   }
   if(!spot){await Geography.near(P.x,P.z);return false}
   place=[n||near?.[0]||home,spot.x,spot.z,spot.level,a,spot.y]
  }finally{if(current===journey)loading=false}
  await start(-1,place);return true
 }
 /* What holds up something at height y over x, z: a deck, or the street. null where nothing does. */
 function ground(x,z,y,level,far=false){
  const portal=x<=-1094||x>=822||(Math.abs(x+996)<2&&Math.abs(z+829)<4);
  const low=level||portal?sample(x,z,1):null;
  const below=level?low!==null:low!==null&&Math.abs(low-y)<=.42;
  if(level&&!below&&!portal)return null;
  const deck=below?low:deckAt(x,z,y);
  if(deck==null&&inRiver(x,z))return null;
  const land=deck??sample(x,z)??(far?Outer.height(x,z):null);
  if(land===null)return null;
  return {h:deck==null&&Survey.at(x,z)?.banks?quay(x,z,land):land,level:below?1:0,deck:deck!=null}
 }
 function move(dx,dz){
  const step=Stations.on?.62:.42; // off a low platform onto the ground
  if(!Metro.ride)for(const go of Trains.ride?[Trains]:[Buses,Trains,Stations]){const r=go===Stations&&Metro.on?undefined:go.move(dx,dz);if(r!==undefined){if(r)Metro.reset();return r}}
  const el=Metro.move(dx,dz);if(el!==undefined)return el;
  const q={x:P.x+dx,z:P.z+dz,y:P.y+.5};
  // Camden is land past the surveyed city that trains still stop in.
  const far=!Survey.at(q.x,q.z);if(far&&!(q.x>3150&&Stations.list.some(s=>s.c[0]>3000&&Math.hypot(s.c[0]-q.x,s.c[1]-q.z)<170)))return false;
  collide(q,.32);
  const to=ground(q.x,q.z,P.y,level,far);
  // A deck found within reach can always be stepped onto.
  if(!to||Math.abs(to.h-P.y)>(to.deck?Math.max(step,.46):step))return false;
  level=to.level;
  P.x=q.x;P.z=q.z;P.y=to.h;return true
 }
 const again=()=>{requestAnimationFrame(t=>frame(GunPerks.clock(t)))};
 function frame(now){
  if(LaunchIntro.on){last=now;return again()}
  Thumbs.tick();
  if(MiniHost.frame()){last=now;return again()}
  if(MainMenu.on){last=now;MainMenu.frame(now);return again()}
  if(Hud.paused){last=now;renderFrame();return again()}
  const real=clamp((now-last)/1000,0,.05),rate=Dev.on?Dev.rate:1,dt=real*rate;last=now;
  const on=k=>Number(keys.has(k)),r=on('KeyD')-on('KeyA')+Thumbs.axis.x,f=on('KeyW')-on('KeyS')-Thumbs.axis.y;
  mouse.check();
  const view=flight||P,cam=W.cam;
  view.yaw+=real*1.6*(on('ArrowLeft')-on('ArrowRight'));
  view.pitch=clamp(view.pitch+real*(on('ArrowUp')-on('ArrowDown')),-1.56,1.56);
  const s=Math.sin(view.yaw),c=Math.cos(view.yaw);
  const fast=sprint||Thumbs.run||keys.has('ShiftLeft')||keys.has('ShiftRight');
  if(below()&&!flight){Depths.frame(dt,f,r,fast);Dev.tick();Hud.tick();return again()}
  if(Film.on)Film.update(real);
  const still=Story.frozen();Traffic.still=Crowd.still=still;
  // Super speed runs every train's clock faster, so none runs into another.
  const swift=dt*Operator.tick(real,keys,!!flight,loading,dt);
  let foot=false;if(!loading&&!flight)ClearWay.tick(swift/(dt||1));
  if(!loading){
   if(flight){
    const up=on('KeyE')-on('KeyQ'),forward=f*Math.cos(view.pitch);
    const dy=up+f*Math.sin(view.pitch);
    const d=real*(Dev.on?Dev.sp*(fast?5:1):fast?110:22)/Math.max(1,Math.hypot(forward,r,dy));
    view.x+=d*(c*r-s*forward);view.z-=d*(s*r+c*forward);view.y+=d*dy
   }else if(Operator.on)Operator.update(swift,keys);
   else if(driving())Driver.update(real*Math.min(2,rate),keys);
   else{Hero.begin();foot=true;
    // Two steps at double speed. Above that only the trains and the sky run faster.
    for(let i=rate===2?2:1;i--;)Hero.walk(real*Math.min(1,rate),f,r,fast)}
   Geography.near(view.x,view.z,false);Geography.scout(view);stream(false,view)
  }
  if(typeof Driver!=='undefined')Driver.prompt(dt,!flight&&!overview&&!loading&&!Home.in);
  if(!loading&&!overview)ShortWait.tick(dt,!!flight);
  Metro.update(swift,view);Trains.update(swift,view);Buses.update(swift,view);if(typeof Traffic!=='undefined'&&!loading)Traffic.update(dt,view);
  if(foot)Hero.end();
  Guns.update(dt,foot&&!overview);
  if(!loading&&typeof Crowd!=='undefined'){const live=!flight&&!overview&&!Home.in;if(typeof Riders!=='undefined')Riders.update(dt,view);Crowd.update(dt,view);if(!still){Police.update(dt,live);Heavy.update(dt,live);Trouble.update(dt,live);if(typeof Events!=='undefined')Events.update(dt,live);if(live){Goons.update();Melee.update(dt);Grit.update(dt);Sneak.update(dt);Hustle.update(dt)}}Moves.update()}
  Ride.update(dt);Quests.update(dt,foot&&!overview&&!loading&&!Home.in);if(!loading&&typeof FriendQuests!=='undefined'){Bosses.update(dt);Depths.update(dt);FriendKit.update(dt);FriendQuests.update(dt);CityJobs.update(dt)}if(typeof PhoneCity!=='undefined'){PhoneCity.update(dt);BankCity.update(dt);MotorCity.update(dt);HomeCity.update(dt);HeistCity.update(dt);StreetWork.update(dt);PlusCity.update(dt);StarMissions.update(dt);SideStories.update(dt);Finds.update(dt);SightsCity.update(dt)}
  if(typeof Stores!=='undefined')Stores.tick(dt,foot&&!overview&&!loading&&!Home.in);
  if(flight||overview||!foot)Hero.away(dt);else Hero.camera(dt);
  if(driving()&&!flight&&!overview)Driver.camera(cam,dt);
  if(Operator.on&&!flight&&!overview)Operator.camera(cam,dt);
  Guns.show(dt);Melee.show();
  if(flight){cam.position.set(view.x,view.y,view.z);cam.rotation.set(view.pitch,view.yaw,0,'YXZ');if(Film.on)Film.lens()}
  if(overview){cam.position.set(P.x,P.y+150,P.z+70);cam.lookAt(P.x,P.y,P.z-26)}
  updateWorld(dt);W.scene.fog.density=Film.on?Film.haze:overview?.002:.0031;updateShadow(cam.position);renderFrame();
  mapUpdate(P,view);Dev.tick();Hud.tick();
  readout.textContent=(flight?'Freecam':Operator.on?'At the controls':driving()?Driver.on.name:home)+'   /   '+CityScale.inverse(view.x,view.z).map(x=>x.toFixed(5)).join(', ')+'   /   '+view.y.toFixed(1)+' m';
  again()
 }
 async function boot(){
  MainMenu.prepare();Hud.load(.08,'Loading the city');
  if(typeof Industry!=='undefined')await Industry.init();if(typeof ParkingDecks!=='undefined')await ParkingDecks.init();if(typeof Parks!=='undefined')await Parks.init();Hud.load(.25);await Promise.all([CarModels.load(),CityTrees.load(),Survey.load(),Metro.load(),Rails.load()]);Hud.load(.5,'Laying track');await Trains.load();Survey.enable();
  for(const [label,o,yaw] of [['El · 15th St',20,1.41],['El · 46th St',-20,1.41],['El · 5th St',20,1.41],['El · 63rd St',-20,-1.96]]){
   const at=Metro.spot(Metro.stations.findIndex(s=>s.name.startsWith(label.slice(5))),null,o);starts.push([label,at[0],at[2],0,yaw,at[1]])
  }
  for(const [label,name,mode] of [['Broad St Line · City Hall','15th St/City Hall','S'],['PATCO · 8th-Market','8th-Market','S'],['Regional Rail · Suburban','Suburban','R'],['Trolley · 13th St','13th St','T'],['Regional Rail · Chestnut Hill East','Chestnut Hill East','R'],['PATCO · Haddonfield','Haddonfield','S'],['PATCO · Lindenwold','Lindenwold','S']]){
   if(!Stations.list.some(s=>s.n===name))continue;   // ?nosuburbs
   const q=Stations.spot(name,12,0,mode);starts.push([label,q.x,q.z,0,q.yaw,q.y])
  }
  vine=JSON.parse(new TextDecoder().decode(await unpack(VINE64,Uint8Array)));Interchange.prepare();Interchange.tieBanks(vine);index();West.prepare();
  Hud.load(.62,'Building streets');W.scene=new T.Scene();W.cam=new T.PerspectiveCamera(72,1,.08,2200);W.city=W.group=new T.Group();
  W.scene.add(W.city,W.cam);Metro.init();Rails.init();Stations.init();Trains.init();await Geography.near(1350,-318);East.build();GroundCover.finish(W.city);W.day=.48;W.dayRate=Sky.DAY;await Guns.init();Skills.init();if(typeof Riders!=='undefined')Riders.init();await Hero.init();Ride.init();
  const canvas=$('gl');buildRenderer(canvas);buildSky();buildWeather();if(typeof Parks!=='undefined')await Parks.load();resize();addEventListener('resize',resize);
  const panel=document.createElement('aside');panel.id='navigator';
  panel.innerHTML='<section></section><div></div>';
  document.body.append(panel);Hud.init(panel);Hud.load(.75,'Putting people on the street');readout=panel.querySelector('div');
  mapUpdate=cityPicker(panel,start,starts);
  const section=panel.querySelector('section');
  runButton=document.createElement('button');runButton.textContent='Sprint';
  const lookButton=document.createElement('button'),wear=()=>lookButton.textContent='Outfit · '+LOOKS[Game.save.look].n;wear();
  lookButton.onclick=()=>{Hero.dress();wear()};
  section.append(runButton,lookButton);Sky.button(section);
  runButton.onclick=()=>{sprint=!sprint;controls()};
  controls();
  addEventListener('keydown',e=>{
   if(document.querySelector('dialog[open],#wheel'))return;
   // Space jumps. It must not press the button that was clicked last.
   if(e.code==='Space'){e.preventDefault();document.activeElement?.blur?.()}
   keys.add(e.code);if(e.repeat)return;
   mouse.key(e);
   // Flying is dev mode's. Out of it F only lands, after an address like ?cam= or ?aerial.
   if(e.code==='KeyF'){if(!flight&&Hero.riding())Operator.press();else if((Dev.on||flight||overview)&&!Film.on)toggleFlight()}
   if(e.code==='KeyG'||e.code==='KeyR')keys.clear();
   if(!flight&&!overview&&!loading&&Hero.riding()&&(Buses.key(e.code)||Operator.key(e.code))){}
   else if(!flight&&!driving()){
    const on=k=>Number(keys.has(k));
    if(e.code==='Space')Hero.jump();
    if(e.code==='KeyX')Hero.dodge(on('KeyW')-on('KeyS'),on('KeyD')-on('KeyA'));
    if(e.code==='KeyV'){Hero.view();controls()}
   }
   if(!flight&&!overview&&!loading&&!Home.in&&typeof Driver!=='undefined')Driver.key(e.code)
  });
  addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyF')Operator.lift()});addEventListener('blur',()=>keys.clear());
  Hud.load(.88,'Almost there');const params=new URLSearchParams(location.search);
  overview=params.has('aerial');
  // Where the saved game left off, unless the address names a place.
  if(['start','station','cam','view','aerial'].some(k=>params.has(k))||!await Ride.resume())await start(Math.max(0,['winter','vine','love','south','north','northeast','east','west','yard','bridge','bike','i95','i76','el','italian','offices','third','walnut','clarion','hazel','cityhall','liberty','artmuseum','comcast','comcasttech','mellon','twoliberty','psfs','independence','christchurch','cira','colonial','brownstone','northphilly','fishtown','infill','porches','northeasthomes','fairmount','shops','stripmall','mill','apartments','towers','italianmarket','southst','fiftysecond','passyunk','chestnuthill','kensington','rittenhousesq','valleygreen','forbidden','devilspool','69th','lansdowne','ardmore','brynmawr','villanova','wayne','kop','conshohocken','norristown','media','swarthmore','jenkintown','haddonfield','willowgrove','packer','tioga','southport','racestreet','pennslanding','chemical','parkingdeck','el15','el46','el5','el63','bsl','patco','suburban','trolley','chestnut'].indexOf(params.get('start'))));
  // Stand on a station platform by name: ?station=Susquehanna-Dauphin&line=S (S subway, R Regional Rail, T trolley).
  const stop=params.get('station'),line=params.get('line')||'S';
  if(stop&&Stations.list.some(s=>s.n.startsWith(stop)&&s.P.length&&s.m===line)){
   const q=Stations.spot(stop,12,0,line);await start(0,[stop,q.x,q.z,0,q.yaw,q.y])
  }
  if(params.get('start')==='cars')await CarModels.showroom();
  // Reopen each reported camera angle without relocating the player's feet.
  const views={
   parkway:[-693,65,-754,-768,-737],winter:[-927,110,-809,-930,-770],
   portal:[-1069,28,-832,-1150,-824],merge:[-1533,60,-860,-1390,-820],
   station:[-1396,31,-385,-1570,-355]
  };
  const view=views[params.get('view')];
  if(Array.isArray(view)){
   const [x,y,z,a,c]=view;
   await Geography.near(x,z);
   overview=false;flight={x,y,z,yaw:Math.atan2(x-a,z-c),pitch:Math.atan2(5-y,Math.hypot(a-x,c-z))};
   stream(true,flight);controls()
  }
  // The camera of a saved report: ?cam=x,y,z,yaw,pitch (js/report.js).
  const cam=(params.get('cam')||'').split(',').map(Number);
  if(cam.length===5&&cam.every(Number.isFinite)){
   const [x,y,z,yaw,pitch]=cam;
   await Geography.near(x,z);
   overview=false;flight={x,y,z,yaw,pitch};stream(true,flight);controls()
  }
  Report.init();SkillMap.init(section);Quests.init();if(typeof StoreKinds!=='undefined')StoreKinds.init();Stamps.init(section);Bag.init(section);GunPerks.init();GunParts.init(section);if(typeof FriendQuests!=='undefined'){FriendQuests.init();Bosses.init();Depths.init();CityJobs.init();HoodGames.init(section);CityChallenges.init();SideGames.init();BankCity.init();MotorCity.init();HomeCity.init();HeistCity.init();StreetWork.init();PlusCity.init();StarMissions.init();SideStories.init();PhoneCity.init();Finds.init();Goons.init();Moves.init();Melee.init();Sneak.init();Hustle.init()}mouse.init(canvas);Guns.start(canvas,mouse,controls);
  Hud.load(1);Dev.near(P.x,P.z);$('menu').classList.add('off');setTimeout(()=>$('menu').style.display='none',800);$('fade').style.display='';frame(performance.now());MainMenu.boot(()=>Film.fresh())
 }
 /** Hold the free camera at one point, looking at another. */
 async function eye([x,y,z],[a,b,c]){
  surfaceNow();
  if(driving())Driver.leave();
  const current=++journey;loading=true;
  try{
   await Geography.near(x,z);if(current!==journey)return;overview=false;
   flight={x,y,z,yaw:Math.atan2(x-a,z-c),pitch:Math.atan2(b-y,Math.hypot(a-x,c-z))};stream(true,flight);controls()
  }finally{if(current===journey)loading=false}
 }
 return {boot,ground,indoors,set level(v){level=v},eye,go,aboard,starts,land,get loading(){return loading},get level(){return level},grab(){if(mouse.want)mouse.grab()},/** A thumb moved over the screen (js/thumbs.js). */turn(x,y){mouse.turn({movementX:x,movementY:y},.0062)},controls,footing,deckAt,settle,nearestStreet,toggleFlight,get flight(){return flight},mode:()=>flight?'freecam':overview?'aerial view':Operator.on?'driving a train':driving()?'driving':'on foot',surface,sample,move,start,tiles,streamTest:p=>stream(false,p),
  // Build everything round a point now, and build the tiles again that touch a box [x0,z0,x1,z1].
  async load(p){await Geography.near(p.x,p.z);stream(true,p)},
  reload([x,z,u,v]){for(const [k,t] of tiles)if(t.i*128<u&&t.i*128+128>x&&t.j*128<v&&t.j*128+128>z){remove(t);tiles.delete(k)}},
  get vine(){return vine}}
})();
