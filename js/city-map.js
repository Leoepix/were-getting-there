/* The city map behind G, drawn on one canvas in world metres so it stays sharp
   at any zoom. Far out it is the baked picture; closer in the picture supplies
   land, parks and water, and the streets are drawn from the survey.
   Controls follow the original game's map (js/map.js): wheel or pinch zooms on
   the cursor, dragging moves it. */
const CityMap=(()=>{
 const X0=-10752,Z0=-21120,WX=28672,WZ=31360,[BX,BZ,BW,BH]=OuterMap.on?OuterMap.BOX:[X0,Z0,WX,WZ],CELL=1024,MAX=5,FONT='"Barlow UI",system-ui,sans-serif';
 const COLOR={L:'#2aa7ee',B:'#f26a1b',P:'#ff4d5e',R:'#a9bcf0',T:'#63c23c',G:'#f5c800',bus:'#4f8fd8',bike:'#7be08a'};
 const NAMES={L:'El',B:'Broad St Line',P:'PATCO',T:'Trolleys',G:'G1',R:'Regional Rail',bus:'Buses',bike:'Indego'};
 let c,g,img,land,d=1,x=0,z=0,k=0,min=0,asked=false,streets,lines,stations,stops,halfPicture;
 /* Which interstate a highway is, by the names the city and OpenStreetMap give it. */
 const ROUTE=[[/SCHUYLKILL EXP/i,()=>76],[/DELAWARE EXP/i,()=>95],[/VINE ST(REET)? EXP/i,()=>676],[/MID-COUNTY|TURNPIKE NORTHEAST/i,()=>476],[/CAMDEN FREEWAY/i,()=>295],[/PENNSYLVANIA TURNPIKE/i,x=>x<-20600?76:276]];
 const route=(name,x)=>ROUTE.find(r=>r[0].test(name))?.[1](x);
 // Middles of the rivers and the way they run there, read off the baked map.
 const RIVERS=[['Schuylkill River',[[-13354,-14430,.75],[-11932,-12936,.35],[-10047,-13363,-.3],[-7666,-10163,.83],[-6134,-8748,.73],[-3206,-6361,.43],[-2426,-5225,-1.35],[-3333,-3817,-.92],[-2444,-2256,1.36],[-1376,-571,-1.54],[-3565,1461,-1.53],[-4104,2813,-1.21],[-3432,3724,1.29],[-4402,5382,1.38]]],
  ['Delaware River',[[15372,-10314,-.77],[12768,-7861,-.73],[10781,-7113,-.47],[9077,-5619,-1.04],[7902,-3524,-.78],[5104,-2407,-.5],[3034,-1212,-.7],[2150,953,-1.47],[2323,3026,1.22],[2611,5568,-1.24],[1481,7261,-.37],[-1332,7603,-.11],[-3347,8432,-.72]]]];
 let roads=[],shields=null,shieldKey='';
 const layers=[];let transit=true,pins=[],pinKey='',spots=[],pick=()=>{},hover=()=>{};
 /* ---- streets, in squares of 1024 m so only what is on screen is drawn ---- */
 const title=s=>s.toLowerCase().replace(/(^|[\s-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
 function readStreets(){
  streets=new Map();const long=new Map(),size=p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l};
  const rows=Geography.graph.street.map(([,name,,,,kind,p])=>{const l=size(p);long.set(name,(long.get(name)||0)+l);return {name,kind,p,l}});
  roads=rows.filter(r=>/EXPY|RAMP/.test(r.kind)).map(({name,kind,p})=>{const h=new Path2D();p.forEach((v,n)=>n?h.lineTo(v[0],v[1]):h.moveTo(v[0],v[1]));return {name,p,h,ramp:kind==='RAMP',box:[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))]}});
  for(const {name,kind,p,l} of rows){
   // 0 highways, 1 long avenues, 2 middling streets, 3 the rest.
   const total=long.get(name),rank=/EXPY|HWY|RAMP/.test(kind)?0:/BLVD|PKWY|PIKE/.test(kind)||total>9000?1:total>3000?2:3;
   const m=p[p.length>>1],i=Math.floor(m[0]/CELL),j=Math.floor(m[1]/CELL),id=i+'_'+j;
   let q=streets.get(id);if(!q)streets.set(id,q={i,j,box:[1e9,1e9,-1e9,-1e9],roads:[0,1,2,3].map(()=>null),names:[]});
   for(const v of p){const b=q.box;b[0]=Math.min(b[0],v[0]);b[1]=Math.min(b[1],v[1]);b[2]=Math.max(b[2],v[0]);b[3]=Math.max(b[3],v[1])}
   const path=q.roads[rank]||(q.roads[rank]=new Path2D());p.forEach((v,n)=>n?path.lineTo(v[0],v[1]):path.moveTo(v[0],v[1]));
   if(name&&kind!=='RAMP'&&l>45){
    let a=p[0],b=p[1],best=0;for(let n=1;n<p.length;n++){const e=Math.hypot(p[n][0]-p[n-1][0],p[n][1]-p[n-1][1]);if(e>best){best=e;a=p[n-1];b=p[n]}}
    let t=Math.atan2(b[1]-a[1],b[0]-a[0]);if(t>Math.PI/2)t-=Math.PI;if(t<=-Math.PI/2)t+=Math.PI;
    const no=rank?0:route(name,a[0]);
    q.names.push({name:title(rank?name:name.replace(/^[NSEW]B /,''))+(no?' (I-'+no+')':''),x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,t,rank,l:best})
   }
  }
 }
 /* The baked water is nearly as dark as the land. Everything drawn from the picture uses this copy. */
 let lit=null;
 function bright(){
  if(lit||!img.naturalWidth)return lit;
  lit=document.createElement('canvas');const w=lit.width=img.naturalWidth,h=lit.height=img.naturalHeight,q=lit.getContext('2d',{willReadFrequently:true});q.drawImage(img,0,0);
  const D=q.getImageData(0,0,w,h),a=new Uint32Array(D.data.buffer);for(let i=0;i<a.length;i++)if(a[i]===0xff876319)a[i]=0xffa67924;q.putImageData(D,0,0);return lit
 }
 /* A sign every 400 m of each interstate, those that go first first: every 32nd, every 16th ... */
 function signs(){
  const id=OuterMap.ready+'';if(shields&&shieldKey===id)return shields;shieldKey=id;shields=[];if(!streets)readStreets();
  const run=new Map();for(const [name,p] of roads.filter(r=>!r.ramp).map(r=>[r.name,r.p]).concat(OuterMap.highways())){
   let left=200;for(let i=1;i<p.length;i++){const [a,b]=p[i-1],dx=p[i][0]-a,dz=p[i][1]-b,l=Math.hypot(dx,dz);for(;left<=l;left+=400){const x=a+dx*left/l,z=b+dz*left/l,no=route(name,x);if(!no)continue;const n=run.get(no)||0;run.set(no,n+1);shields.push({no,x,z,first:n?Math.min(5,Math.log2(n&-n)):5})}left-=l}
  }
  return shields.sort((a,b)=>b.first-a.first)
 }
 function shield(g,no,u,v,s){
  g.save();g.translate(u,v);g.scale(s,s);const w=no>99?12:10;
  g.beginPath();g.moveTo(-w+1,-9);g.quadraticCurveTo(-w/2,-7,0,-10);g.quadraticCurveTo(w/2,-7,w-1,-9);g.bezierCurveTo(w+4,0,w-2,8,0,12);g.bezierCurveTo(-w+2,8,-w-4,0,-w+1,-9);g.closePath();
  g.lineWidth=3;g.strokeStyle='#0c1b23';g.stroke();g.fillStyle='#2456a8';g.fill();g.save();g.clip();g.fillStyle='#c8323a';g.fillRect(-20,-12,40,7);g.restore();g.lineWidth=1.3;g.strokeStyle='#fff';g.stroke();
  g.fillStyle='#fff';g.font=`800 ${no>99?9.5:11}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(no,0,1.5);g.restore()
 }
 /* The round map: highways as lines instead of a few pixels, under the transit lines ... */
 function lanes(g,x,z,r){
  if(!streets)readStreets();const near=roads.filter(q=>q.box[0]<x+r&&q.box[2]>x-r&&q.box[1]<z+r&&q.box[3]>z-r);g.lineCap=g.lineJoin='round';
  for(const [c,add] of[['#1d3038',14],['#ddbd7c',0]]){g.strokeStyle=c;for(const q of near){g.lineWidth=(q.ramp?20:36)+add;g.stroke(q.h)}}
 }
 /* ... and one sign for each interstate and a name for each river in sight, on top. k: pixels a meter. */
 function captions(g,x,z,k,c){
  const R=c*.76,used=new Set(),put=[];
  for(const [name,at] of RIVERS){
   let best=null,e=1e9;for(const p of at){const d=Math.hypot(p[0]-x,p[1]-z)*k;if(d<c*.62&&d>c*.3&&d<e){e=d;best=p}}
   if(!best)continue;const u=c+(best[0]-x)*k,v=c+(best[1]-z)*k;put.push([u,v]);g.save();g.translate(u,v);g.rotate(best[2]);g.textAlign='center';g.textBaseline='middle';g.font=`italic 700 19px ${FONT}`;g.lineWidth=5;g.strokeStyle='#0c2f44';g.strokeText(name,0,0);g.fillStyle='#c4e8fb';g.fillText(name,0,0);g.restore()
  }
  for(const s of signs()){if(used.has(s.no))continue;const u=c+(s.x-x)*k,v=c+(s.z-z)*k,d=Math.hypot(u-c,v-c);if(d>R||d<c*.2||put.some(p=>Math.hypot(p[0]-u,p[1]-v)<46))continue;used.add(s.no);put.push([u,v]);shield(g,s.no,u,v,1.5)}
 }
 /* The picture without its streets: each street pixel takes the nearest land colour. */
 function clean(){
  land=document.createElement('canvas');const w=land.width=img.naturalWidth,h=land.height=img.naturalHeight,q=land.getContext('2d',{willReadFrequently:true});q.drawImage(bright(),0,0);
  const D=q.getImageData(0,0,w,h),a=new Uint32Array(D.data.buffer),road=new Set([[0x74,0x90,0x97],[0xdd,0xbd,0x7c],[0x9c,0xae,0xb0]].map(([r,s,b])=>(255<<24|b<<16|s<<8|r)>>>0));
  const todo=new Uint8Array(w*h);for(let i=0;i<a.length;i++)if(road.has(a[i]))todo[i]=1;
  let edge=[];
  const near=(i,f)=>{const u=i%w;if(u)f(i-1);if(u<w-1)f(i+1);if(i>=w)f(i-w);if(i<w*(h-1))f(i+w)};
  for(let i=0;i<a.length;i++)if(!todo[i]){let touch=false;near(i,n=>{if(todo[n])touch=true});if(touch)edge.push(i)}
  while(edge.length){const next=[];for(const i of edge)near(i,n=>{if(todo[n]){todo[n]=0;a[n]=a[i];next.push(n)}});edge=next}
  q.putImageData(D,0,0)
 }
 /* ---- transit: the very tracks the trains run on ---- */
 function readTransit(){
  lines=[];stations=[];stops=[];
  const add=(id,pts)=>{const h=new Path2D();let px=1e9,pz=1e9;pts.forEach(([a,b],i)=>{if(i&&i<pts.length-1&&Math.hypot(a-px,b-pz)<7)return;i?h.lineTo(a,b):h.moveTo(a,b);px=a;pz=b});lines.push({id,h})};
  const el=[];for(let s=0;s<Metro.lengths;s+=9){const p=Metro.at(s,0);el.push([p[0],p[2]])}add('L',el);
  const group=sv=>sv.art==='R'?'R':sv.art==='P'?'P':sv.art,seen=new Set();
  for(const sv of Rails.data.services)for(const run of sv.runs){
   const p=RailPlan.path(run.p),a=group(sv),pts=[];for(let i=0;i<p.n;i++)pts.push([p.X[i],p.Z[i]]);add(a,pts);
   for(const [name,s,id] of run.st)if(id<0){
    const label=name.replace(/ - (MB|FS|NS|BS|MBFS|MBNS).*$/,''),q=RailPlan.at(p,s),key=sv.id+label;if(seen.has(key))continue;seen.add(key);
    const same=stops.find(v=>v.name===label&&Math.hypot(v.x-q[0],v.z-q[2])<60);
    if(same){if(!same.lines.includes(sv.id))same.lines.push(sv.id)}else stops.push({stop:true,name:label,lines:[sv.id],mode:a,x:q[0],z:q[2]})
   }
  }
  const order=['R','G','T','P','B','L'];lines.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  Metro.stations.forEach((s,i)=>{const p=Metro.at(s.s,0);stations.push({name:s.name,lines:['L'],mode:'L',x:p[0],z:p[2],el:i})});
  for(const s of Stations.list)if(s.P.length)stations.push({name:s.fact?.label||s.n.replace(/^Gray /,'').replace(/ (Septa|Amtrak)$/,''),lines:s.m==='R'?s.l.flatMap(v=>v.split('-')):s.l,mode:s.m==='S'?(s.l[0]==='PATCO'?'P':'B'):s.m,x:s.c[0],z:s.c[1],raw:s.n,m:s.m})
 }
 /* Where a station's marker puts you: its platform, as [name, x, z, level, yaw, y]. */
 function platform(s){
  if(s.el!==undefined){const p=Metro.spot(s.el,null,20);return [s.name,p[0],p[2],0,1.41,p[1]]}
  const q=Stations.spot(s.raw,12,0,s.m);return [s.name,q.x,q.z,0,q.yaw,q.y]
 }
 /* ---- view ---- */
 const X=v=>(v-x)*k+c.width/2,Y=v=>(v-z)*k+c.height/2,world=(u,v)=>[(u-c.width/2)/k+x,(v-c.height/2)/k+z];
 function keep(){
  const f=(v,a,b,h)=>2*h>b-a?(a+b)/2:clamp(v,a+h,b-h);
  x=f(x,BX,BX+BW,c.width/2/k*.9);z=f(z,BZ,BZ+BH,c.height/2/k*.9);ask()
 }
 function zoom(f,u=c.width/2,v=c.height/2){const [a,b]=world(u,v);k=clamp(k*f,min,MAX*d);x=a-(u-c.width/2)/k;z=b-(v-c.height/2)/k;keep()}
 function me(near){const p=pins.at(-1);if(!p)return;x=p.x;z=p.z;if(near)k=clamp(near*d,min,MAX*d);keep()}
 function whole(){k=min;keep()}
 function ask(){if(asked)return;asked=true;requestAnimationFrame(()=>{asked=false;if(c.isConnected&&c.offsetWidth)draw()})}
 function fit(){
  const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
  const e=Math.min(2,devicePixelRatio||1),W=Math.round(w*e),H=Math.round(h*e);if(W===c.width&&H===c.height&&min)return;
  k*=e/d;d=e;c.width=W;c.height=H;min=Math.min(W/BW,H/BH);k=clamp(k||min,min,MAX*d);keep()
 }
 /* ---- drawing ---- */
 function draw(){
  if(!img.naturalWidth)return;
  if(!streets)readStreets();if(!lines)readTransit();
  const w=c.width,h=c.height,K=k/d,[x0,z0]=world(0,0),[x1,z1]=world(w,h),near=K>.13;if(near&&!land)clean();
  const flat=()=>g.setTransform(1,0,0,1,0,0),map=()=>g.setTransform(k,0,0,k,w/2-x*k,h/2-z*k);
  flat();g.fillStyle='#132833';g.fillRect(0,0,w,h);map();g.imageSmoothingEnabled=true;g.drawImage(near?land:bright(),X0,Z0,WX,WZ);OuterMap.draw(g,near,x0,z0,x1,z1);
  g.lineCap=g.lineJoin='round';
  const cells=near?[...streets.values()].filter(q=>q.box[0]<x1+20&&q.box[2]>x0-20&&q.box[1]<z1+20&&q.box[3]>z0-20).concat(OuterMap.cells(x0,z0,x1,z1)):[];
  if(near){
   const width=[20,14,11,8],thin=[3,1.8,1.2,.8],tone=['#ddbd7c','#b9c7cb','#93a8ae','#768c94'];
   for(const pass of K>.5?[0,1]:[1])for(let r=3;r>=0;r--){
    g.strokeStyle=pass?tone[r]:'#1d3038';g.lineWidth=Math.max(thin[r]*d/k,width[r])+(pass?0:3);for(const q of cells)if(q.roads[r])g.stroke(q.roads[r])
   }
  }
  for(const l of layers)if(!l.hidden&&l.naturalWidth)g.drawImage(l,X0,Z0,WX,WZ);
  if(transit&&near&&Buses.ready){g.strokeStyle=COLOR.bus;g.globalAlpha=clamp(1.15-K*.35,.35,.85);g.lineWidth=1.5*d/k;for(const q of Buses.map())if(q.box[0]<x1&&q.box[2]>x0&&q.box[1]<z1&&q.box[3]>z0)g.stroke(q.path);g.globalAlpha=1}
  if(transit)rails(g,q=>(q==='T'||q==='G'?2.4:q==='R'?2.8:3.8)*Math.min(1.5,.8+K*2)*d/k,1.8*d/k);
  flat();g.textBaseline='middle';g.textAlign='center';
  const boxes=[],fits=(u,v,a,b)=>{if(u-a<0||u+a>w||v-b<0||v+b>h)return false;for(const q of boxes)if(Math.abs(q[0]-u)<q[2]+a&&Math.abs(q[1]-v)<q[3]+b)return false;boxes.push([u,v,a,b]);return true};
  const text=(s,u,v,size,color,weight=600)=>{g.font=`${weight} ${size*d}px ${FONT}`;g.lineWidth=3.5*d;g.strokeStyle='#0c1b23e6';g.strokeText(s,u,v);g.fillStyle=color;g.fillText(s,u,v)};
  const disc=(u,v,r,color)=>{g.beginPath();g.arc(u,v,r,0,7);g.fillStyle=color;g.fill()};
  spots=[];let told=false;
  // Rivers and interstates: before the station names, which can move aside.
  const captionsBig=()=>{
   if(told)return;told=true;const gap=(K<.05?150:260)*d,put=[],far=(key,u,v)=>put.every(q=>q[0]!==key||Math.hypot(q[1]-u,q[2]-v)>gap);
   if(K>.018)for(const [name,at] of RIVERS)for(const p of at){const u=X(p[0]),v=Y(p[1]),size=clamp(11+K*9,11.5,17);if(!far(name,u,v))continue;g.font=`italic 700 ${size*d}px ${FONT}`;const l=g.measureText(name).width/2+3*d,C=Math.abs(Math.cos(p[2])),S=Math.abs(Math.sin(p[2])),b=size*d*.6;if(!fits(u,v,l*C+b*S,l*S+b*C))continue;put.push([name,u,v]);g.save();g.translate(u,v);g.rotate(p[2]);g.lineWidth=3.5*d;g.strokeStyle='#0c2f44';g.strokeText(name,0,0);g.fillStyle='#c4e8fb';g.fillText(name,0,0);g.restore()}
   const s=(K<.05?.8:1.05)*d;for(const q of signs()){const u=X(q.x),v=Y(q.z);if(u<0||v<0||u>w||v>h||!far(q.no,u,v)||!fits(u,v,14*s,13*s))continue;put.push([q.no,u,v]);shield(g,q.no,u,v,s)}
  };
  if(transit){
   const seen=(s,m=20*d)=>{const u=X(s.x),v=Y(s.z);return u>-m&&u<w+m&&v>-m&&v<h+m?[u,v]:null};
   if(K>.22)for(const s of stops){const q=seen(s);if(!q)continue;const r=Math.min(4.5,2+K*2)*d;disc(...q,r+1.4*d,'#0c1b23');disc(...q,r,COLOR[s.mode]);spots.push({s,u:q[0],v:q[1]})}
   // Bus stops and Indego stations once the streets are wide enough to hold them.
   const small=(s,r,name,lines,mode)=>{const q=seen(s,4*d);if(!q)return;disc(...q,r+d,'#0c1b23');disc(...q,r,COLOR[mode]);spots.push({s:{stop:true,name,lines,mode,x:s.x,z:s.z},u:q[0],v:q[1]})};
   if(K>.7&&BusStops.ready)for(const s of BusStops.near(x,z,Math.hypot(x1-x0,z1-z0)/2))small(s,Math.min(3.6,1.6+K)*d,s.name,s.calls.map(c=>c.label).filter((v,i,l)=>l.indexOf(v)===i),'bus');
   if(K>.3&&BikeShare.ready)for(const s of BikeShare.list)small(s,Math.min(5,2.4+K*1.4)*d,s.name,['Indego'],'bike');
   const r=clamp(2.2+K*9,2.6,6.5)*d;
   for(const s of stations){const q=seen(s);if(!q)continue;disc(...q,r+1.8*d,COLOR[s.mode]);disc(...q,r,'#fff');spots.push({s,u:q[0],v:q[1]});boxes.push([q[0],q[1],r,r])}
   captionsBig();
   const size=clamp(10.5+K*3,11,14);
   const name=(s,z)=>{const u=X(s.x),v=Y(s.z);g.font=`700 ${z*d}px ${FONT}`;const a=g.measureText(s.name).width/2+4*d,b=z*d*.62;for(const [p,q] of [[0,-r-b-2*d],[0,r+b+2*d],[r+a+2*d,0],[-r-a-2*d,0]])if(fits(u+p,v+q,a,b)){text(s.name,u+p,v+q,z,'#fff',700);return}};
   if(K>.055)for(const {s} of spots)if(!s.stop&&(K>.1||s.mode!=='R'))name(s,size);
   if(K>.9)for(const {s} of spots)if(s.stop&&(s.mode!=='bus'||K>1.6))name(s,11)
  }
  captionsBig();
  // Things to do (js/quests.js). A click follows one instead of going there.
  for(const q of Quests.pins()){const u=X(q.x),v=Y(q.z);if(u<0||v<0||u>w||v>h||K<.03&&!q.me)continue;Quests.pin(g,u,v,(q.me?11:7)*d,q.color,q.done&&!q.me);spots.push({s:q,u,v});if((q.me||K>.35)&&fits(u,v-17*d,40*d,8*d))text(q.name,u,v-17*d,12.5,'#fff',700)}
  // Towns past the city line, over the streets and under the station names.
  for(const t of OuterMap.towns){
   if(t.rank>(K<.032?0:K<.075?1:2)||K>1.3||t.x<x0||t.x>x1||t.z<z0||t.z>z1)continue;
   const size=t.rank?11.5:13,s=t.rank>1?t.name.toUpperCase():t.name,u=X(t.x),v=Y(t.z);g.font=`700 ${size*d}px ${FONT}`;if(fits(u,v,g.measureText(s).width/2+5*d,size*d*.7))text(s,u,v,size,t.rank>1?'#a9bcc4':'#f2e6c4',700)
  }
  if(near){
   const used=new Map(),show=K>1.1?3:K>.45?2:K>.22?1:0,all=[];
   for(const q of cells)for(const n of q.names)if(n.rank<=show&&n.x>x0&&n.x<x1&&n.z>z0&&n.z<z1)all.push(n);
   all.sort((a,b)=>a.rank-b.rank||b.l-a.l);let count=0;
   for(const n of all){
    if(count>140)break;const u=X(n.x),v=Y(n.z),same=used.get(n.name)||[];if(same.some(q=>Math.hypot(q[0]-u,q[1]-v)<300*d))continue;
    const size=n.rank<2?12.5:11.5;g.font=`600 ${size*d}px ${FONT}`;const l=g.measureText(n.name).width/2+3*d;if(n.l*k<l*.8)continue;
    const C=Math.abs(Math.cos(n.t)),S=Math.abs(Math.sin(n.t)),b=size*d*.6;if(!fits(u,v,l*C+b*S,l*S+b*C))continue;
    g.save();g.translate(u,v);g.rotate(n.t);text(n.name,0,0,size,'#e6eef0');g.restore();same.push([u,v]);used.set(n.name,same);count++
   }
  }
  for(const p of pins){
   g.save();g.translate(X(p.x),Y(p.z));disc(0,0,15*d,p.color+'44');g.rotate(-p.yaw);g.beginPath();g.moveTo(0,-12*d);g.lineTo(8*d,9*d);g.lineTo(0,4*d);g.lineTo(-8*d,9*d);g.closePath();
   g.lineWidth=3*d;g.strokeStyle='#0c1b23';g.stroke();g.fillStyle=p.color;g.fill();g.restore()
  }
 }
 /* The same map on somebody else's canvas: the game's own map screen (js/map.js) puts its pins on top of it. */
 function onto(canvas,vx,vz,vk,vd){
  if(!img?.naturalWidth)return false;const was=[c,g,x,z,k,d,pins,spots,transit];
  c=canvas;g=canvas.getContext('2d');x=vx;z=vz;k=vk;d=vd;pins=[];transit=true;
  try{g.save();draw();g.restore()}finally{g.setTransform(1,0,0,1,0,0);[c,g,x,z,k,d,pins,spots,transit]=was}
  return true
 }
 function rails(g,width,rim){
  if(!lines)readTransit();g.lineCap=g.lineJoin='round';
  for(const {id,h} of lines){g.lineWidth=width(id)+rim*2;g.strokeStyle='#0c1b23';g.stroke(h)}
  for(const {id,h} of lines){g.lineWidth=width(id);g.strokeStyle=COLOR[id];g.stroke(h)}
 }
 /* The lines as a picture on the same square as the others, for the round map. */
 function small(){
  if(!halfPicture){halfPicture=document.createElement('canvas');halfPicture.width=2048;halfPicture.height=2240;const q=halfPicture.getContext('2d');q.setTransform(1/14,0,0,1/14,-X0/14,-Z0/14);rails(q,()=>30,8)}
  return halfPicture
 }
 function at(u,v){let best=null,e=13*d;for(const q of spots){const f=Math.hypot(q.u-u,q.v-v)-(q.s.stop?0:3*d);if(f<e){e=f;best=q.s}}return best}
 function init(canvas,picture,on){
  c=canvas;g=c.getContext('2d');img=picture;pick=on.pick;hover=on.hover;img.addEventListener('load',ask);
  const pos=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width*c.width,(e.clientY-r.top)/r.height*c.height]},down=new Map();let moved=0,gap=0;
  c.addEventListener('wheel',e=>{e.preventDefault();const u=e.deltaMode===1?32:e.deltaMode===2?400:1;zoom(Math.exp(-clamp(e.deltaY*u,-240,240)*(e.ctrlKey?.01:.0022)),...pos(e))},{passive:false});
  // Safari sends trackpad pinches as its own events.
  let was=1;c.addEventListener('gesturestart',e=>{e.preventDefault();was=1});c.addEventListener('gesturechange',e=>{e.preventDefault();if(down.size<2)zoom(e.scale/was,...pos(e));was=e.scale});c.addEventListener('gestureend',e=>e.preventDefault());
  const pair=()=>{const [a,b]=[...down.values()];return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]};
  c.onpointerdown=e=>{if(e.button)return;c.setPointerCapture(e.pointerId);down.set(e.pointerId,pos(e));if(down.size===1)moved=0;else{moved=1e3;gap=pair()[2]}};
  c.onpointermove=e=>{
   const p=pos(e),o=down.get(e.pointerId);
   if(!o){const s=at(...p);c.style.cursor=s?'pointer':'';hover(s);return}
   if(down.size===1){
    moved+=Math.hypot(p[0]-o[0],p[1]-o[1]);down.set(e.pointerId,p);
    if(moved>5*d){x-=(p[0]-o[0])/k;z-=(p[1]-o[1])/k;c.style.cursor='grabbing';keep()}
   }else{const a=pair();down.set(e.pointerId,p);const b=pair();x-=(b[0]-a[0])/k;z-=(b[1]-a[1])/k;if(gap>4)zoom(b[2]/gap,b[0],b[1]);gap=b[2]}
  };
  const up=e=>{const p=down.get(e.pointerId);down.delete(e.pointerId);c.style.cursor='';if(p&&e.type==='pointerup'&&moved<=5*d)pick(at(...p),...world(...p))};
  c.onpointerup=up;c.onpointercancel=up;new ResizeObserver(fit).observe(c)
 }
 function key(e){
  const s=90*d/k,f={'=':()=>zoom(1.4),'+':()=>zoom(1.4),'-':()=>zoom(1/1.4),_:()=>zoom(1/1.4),ArrowLeft:()=>x-=s,ArrowRight:()=>x+=s,ArrowUp:()=>z-=s,ArrowDown:()=>z+=s}[e.key];
  if(!f||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();f();keep()
 }
 function mark(list){const s=list.map(p=>[p.x.toFixed(0),p.z.toFixed(0),p.yaw.toFixed(1)]).join();pins=list;if(s!==pinKey){pinKey=s;ask()}}
 return {init,onto,bright,lanes,captions,open(){fit();me(k>min*1.05?0:.32)},key,zoom,me,whole,mark,ask,small,rails,layers,platform,COLOR,NAMES,
  get transit(){return transit},set transit(v){transit=v;ask()},get view(){return {x,z,k:k/d,min:min/d}},get stations(){if(!lines)readTransit();return stations},get stops(){if(!lines)readTransit();return stops},
  screen:(a,b)=>{const r=c.getBoundingClientRect();return [r.left+X(a)/c.width*r.width,r.top+Y(b)/c.height*r.height]}}
})();
