/* The El inside the city, end to end. Everything lives in line coordinates:
   s metres along the line from the west, v metres to the right of eastbound
   travel, h metres above the top of the ballast. map/metro.bin holds the
   surveyed track (raw/rebuild/metro.py). Walking surfaces, walls and trains
   are all computed from the same numbers, so what is drawn holds you up. */
const Metro=(()=>{
 const T=T3,P=Game.P,STEP=3,PLAT=1.17,HALF=54,EDGE=1.52,WIDE=3.8,FLOOR=1.19,CAR=17.4,CARS=6,STAIR=.95;
 let L,n,X,Z,Y,HW,GR,K,NX,NZ,stations=[],bents=[],cells=new Map(),root,lit,on=false,ride=null,ready=false,clock=0;
 const chunks=new Map(),CH=64;
 const L_=(a,s)=>{const f=clamp(s/STEP,0,n-1.001),i=Math.floor(f);return lerp(a[i],a[i+1],f-i)};
 const rail=s=>L_(Y,s),half=s=>L_(HW,s),ground=s=>L_(GR,s);
 const at=(s,v,h=0)=>[L_(X,s)+L_(NX,s)*v,L_(Y,s)+h,L_(Z,s)+L_(NZ,s)*v];
 const kind=s=>K[clamp(Math.round(s/STEP),0,n-1)];
 async function load(){
  const r=await fetch('map/metro.bin');if(!r.ok)throw Error('El line missing');
  const D=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json();
  unfold(D);
  if(typeof SuburbRail!=='undefined')west=await SuburbRail.el(D);
  L=D.line;omit=new Set(D.omit);trim=D.trim;lids=D.lid;poke=new Set(D.poke);n=L.length;bents=D.bents;
  [X,Y,Z,HW,GR,K]=[0,1,2,3,4,5].map(k=>Float64Array.from(L,p=>p[k]));
  NX=new Float64Array(n);NZ=new Float64Array(n);
  for(let i=0;i<n;i++){
   const a=Math.max(0,i-1),b=Math.min(n-1,i+1),x=X[b]-X[a],z=Z[b]-Z[a],l=Math.hypot(x,z);
   NX[i]=-z/l;NZ[i]=x/l;
   const k=cell(X[i],Z[i]);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(i)
  }
  stations=D.stations.map(station);ready=true;
  [portal]=portals();schedule()
 }
 /* Near Huntingdon the traced line runs 25 m back over itself and then on again, and every
    train did the same. Leave the doubled piece out and move up what is counted along it. */
 function unfold(D){
  const l=D.line,turns=(a,b)=>(b[0]-a[0])*(a[0]-a[3])+(b[2]-a[2])*(a[2]-a[4])<0;
  for(let i=2;i<l.length;i++){
   const p=l[i-1],q=l[i-2],back=[p[0],0,p[2],q[0],q[2]];if(!turns(back,l[i]))continue;
   let j=i;while(j<l.length&&(turns(back,l[j])||Math.hypot(l[j][0]-p[0],l[j][2]-p[2])<1.5))j++;
   const k=j-i,up=v=>v===null?v:v>=j*3?v-k*3:v;l.splice(i,k);
   D.poke=D.poke.filter(v=>v<i||v>=j).map(v=>v<i?v:v-k);D.bents=D.bents.filter(b=>b[0]<i||b[0]>=j).map(b=>b[0]<i?b:[b[0]-k,...b.slice(1)]);
   D.stations=D.stations.map(([n,s,c,u,y,doors])=>[n,up(s),c,u,y,doors.map(([d,g,b,...o])=>[d,g,up(b),...o])])
  }
 }
 const cell=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
 let portal,omit,trim,lids,poke,west=0;   // stations before the city line
 function portals(){let a=0;while(K[a])a++;let b=n-1;while(K[b])b--;return[[a*STEP,b*STEP]]}
 /** Line coordinates of a point, or null further than 32 m from the line. */
 function locate(x,z){
  let best=-1,d=Infinity;
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const k of cells.get(cell(x+i*32,z+j*32))||[]){
   const e=(X[k]-x)**2+(Z[k]-z)**2;if(e<d){d=e;best=k}
  }
  if(best<0||d>1024)return null;
  const tx=NZ[best],tz=-NX[best];
  let s=best*STEP+(x-X[best])*tx+(z-Z[best])*tz;
  for(let r=0;r<2;r++){const [a,,b]=at(s,0),u=L_(NZ,s),w=-L_(NX,s);s+=(x-a)*u+(z-b)*w}
  const [a,,b]=at(s,0);
  return {s,v:(x-a)*L_(NX,s)+(z-b)*L_(NZ,s)}
 }
 const owns=(x,z)=>{if(!ready)return false;const q=locate(x,z);return!!q&&Math.abs(q.v)<half(q.s)+3};
 /* ---- stations: walkable rectangles in line coordinates ---- */
 function station([name,s,island,under,y,doors],id){
  const st={id,name,s,island,under,y,half:half(s),rects:[],stairs:[],holes:[]},R=st.rects;
  const floor=q=>rail(q)+PLAT,add=(a,b,v0,v1,f,o)=>R.push({a:Math.min(a,b),b:Math.max(a,b),v0:Math.min(v0,v1),v1:Math.max(v0,v1),f,...o});
  const ramp=(a,ya,b,yb)=>q=>ya+(yb-ya)*clamp((q-a)/(b-a));
  const edge=st.edge=island?st.half-EDGE:st.half+EDGE,outer=st.outer=edge+WIDE;
  const live=doors.filter(d=>d[2]!==null);
  if(under){
   const mezz=st.mezz=Math.min(...live.map(d=>Math.min(d[4],d[5])))-3.75;st.box=Math.max(island?st.half+2:outer,/30th/.test(st.name)?6.12:7.5);   // trolleys run right outside the walls at 30th Street

   st.low=y+4.35;
   // Stairs between mezzanine and platform, going down toward the middle.
   const run=(mezz-y-PLAT)/.62;
   for(const d of[-1,1])for(const g of island?[0]:[-1,1]){
    const a=s+d*4,b=a+d*run,v0=g?g*(outer-2*STAIR):-STAIR,v1=g?g*outer:STAIR;
    st.stairs.push({a,b,ya:y+PLAT,yb:mezz,v0:Math.min(v0,v1),v1:Math.max(v0,v1),inner:1})
   }
   const far=st.far=Math.max(run+7.5,...live.map(d=>Math.abs(d[2]-s)));
   split(-HALF,HALF,island?-edge:null,(a,b,v0,v1)=>add(a,b,v0,v1,floor));
   // Mezzanine floor around the wells.
   // A street stair that rises inside the hall takes its strip of floor too, or feet stay on the floor beneath it.
   const within=live.filter(d=>d[3]-STAIR<st.box-.05).map(([d,g,a,r])=>({a,b:a+d*9,v0:Math.min(g*(r-STAIR),g*(r+STAIR)),v1:Math.max(g*(r-STAIR),g*(r+STAIR))})),wells=[...st.stairs,...within];
   const xs=[-far,far,...wells.flatMap(q=>[clamp(q.a-s,-far,far),clamp(q.b-s,-far,far)])].sort((a,b)=>a-b);
   for(let i=1;i<xs.length;i++){
    const m=s+(xs[i]+xs[i-1])/2,cut=wells.filter(q=>m>Math.min(q.a,q.b)&&m<Math.max(q.a,q.b)).sort((a,b)=>a.v0-b.v0);
    let v=-st.box;
    for(const q of cut){if(q.v0>v)add(s+xs[i-1],s+xs[i],v,q.v0,()=>mezz,{mezz:1});v=q.v1}
    if(v<st.box)add(s+xs[i-1],s+xs[i],v,st.box,()=>mezz,{mezz:1})
   }
   for(const [d,g,a,r,ga,gb] of live){
    const b=a+d*9;
    st.stairs.push({a,b,ya:mezz,yb:gb,g0:ga,g1:gb,v0:Math.min(g*(r-STAIR),g*(r+STAIR)),v1:Math.max(g*(r-STAIR),g*(r+STAIR)),street:1,d,g});
    st.holes.push({a,b,r:g*r});
    add(a-d*2.6,a,g*st.box,g*(r+STAIR),()=>mezz,{pass:1,d,g})
   }
  }else if(island){
   if(west&&id===0&&name.startsWith('69th')&&typeof Terminal69!=='undefined'){
    st.terminal=true;st.stairs.push(Terminal69.flight(s,floor))
   }else for(const [d,,a,,ga] of live)st.stairs.push({a,b:a+d*12,ya:ga,yb:rail(a+d*12)+PLAT,v0:-STAIR,v1:STAIR,street:-1,d,g:0});
   split(-HALF,HALF,-edge,(a,b,v0,v1)=>add(a,b,v0,v1,floor))
  }else{
   for(const [d,g,a,r0,,gb] of live){
    const r=Math.max(r0,6.6),b=a+d*12;
    st.stairs.push({a,b,ya:rail(a)+PLAT,yb:gb,v0:Math.min(g*(r-STAIR),g*(r+STAIR)),v1:Math.max(g*(r-STAIR),g*(r+STAIR)),street:1,d,g});
    if(r-STAIR>=outer-.01)add(a-d*2.2,a,g*outer,g*(r+STAIR),floor,{link:1,d,g});
    else if(r+STAIR>outer)add(a-d*2.2,a,g*outer,g*(r+STAIR),floor,{link:1,d,g})
   }
   split(-HALF,HALF,null,(a,b,v0,v1)=>add(a,b,v0,v1,floor))
  }
  // Platform strips, less the footprint of every stair that meets them.
  function split(lo,hi,islandEdge,put){
   for(const [v0,v1,g] of islandEdge===null?[[-outer,-edge,-1],[edge,outer,1]]:[[-edge,edge,0]]){
    const S=st.stairs.filter(q=>q.v0<v1-.01&&q.v1>v0+.01);
    const xs=[...new Set([lo,hi,...S.flatMap(q=>[q.a-s,q.b-s])].map(q=>clamp(q,lo,hi)))].sort((a,b)=>a-b);
    for(let i=1;i<xs.length;i++){
     const m=s+(xs[i]+xs[i-1])/2,c=S.find(q=>m>Math.min(q.a,q.b)&&m<Math.max(q.a,q.b));
     const A=s+xs[i-1],B=s+xs[i];
     if(!c)put(A,B,v0,v1);
     else if(g===0){put(A,B,v0,c.v0);put(A,B,c.v1,v1)}
     else if(g>0)put(A,B,v0,c.v0);
     else put(A,B,c.v1,v1)
    }
   }
  }
  for(const q of st.stairs)add(q.a,q.b,q.v0,q.v1,ramp(q.a,q.ya,q.b,q.yb),{stair:q});
  return st
 }
 const near=(s,d=145)=>stations.find(q=>Math.abs(q.s-s)<d);
 /** Floor under (s, v) closest to height y, among everything the El owns. */
 function floor(s,v,y,reach=.45){
  const st=near(s);if(!st)return null;
  let best=null,d=reach;
  for(const r of st.rects)if(s>=r.a-.02&&s<=r.b+.02&&v>=r.v0-.02&&v<=r.v1+.02){
   const f=r.f(s),e=Math.abs(f-y);if(e<=d){d=e;best={f,r,st}}
  }
  if(!best)for(const q of st.stairs)if(q.street&&v>=q.v0&&v<=q.v1){
   // Half a stride of street beyond the foot or head of the stair.
   const end=q.street>0?q.b:q.a,dir=Math.sign(end-(q.street>0?q.a:q.b)),f=q.street>0?q.yb:q.ya;
   if((s-end)*dir>0&&(s-end)*dir<.7&&Math.abs(f-y)<=reach)best={f,r:null,st,end:q}
  }
  return best
 }
 const roomy=(s,v,y)=>[[.24,0],[-.24,0],[0,.24],[0,-.24]].every(([a,b])=>floor(s+a,v+b,y,.7));
 /** Undefined leaves the step to the streets. */
 function move(dx,dz){
  if(!ready)return;
  if(ride)return walkCar(dx,dz);
  for(const [a,b] of on?[[dx,dz],[dx,0],[0,dz]]:[[dx,dz]]){
   if(!a&&!b)continue;
   const x=P.x+a,z=P.z+b,q=locate(x,z);
   if(!q){if(on)continue;return}
   const f=floor(q.s,q.v,P.y);
   if(f&&f.r&&(roomy(q.s,q.v,f.f)||!on&&f.r.stair)){P.x=x;P.z=z;P.y=f.f;on=true;return true}
   if(on){
    if(board(x,z))return true;
    if(f&&f.end){on=false;return}
    const h=Rebuild.sample(x,z),w=floor(...Object.values(locate(P.x,P.z)),P.y);
    if(w&&w.end&&h!==null&&Math.abs(h-P.y)<.42){on=false;return}
   }
  }
  return on?false:undefined
 }
 /* ---- drawing ---- */
 // A flat strip swept along the line from s=a to b between two profile points.
 function sweep(g,a,b,v0,h0,v1,h1,col,k0=1,k1=k0){
  const p=(s,v,h)=>at(s,typeof v==='function'?v(s):v,typeof h==='function'?h(s):h);
  g.quad(p(a,v0,h0),p(a,v1,h1),p(b,v1,h1),p(b,v0,h0),col);
  if(k0!==1||k1!==1)[k0,k0,k1,k1].forEach((k,i)=>{for(let j=0;j<3;j++)g.c[g.c.length-12+i*3+j]*=k})
 }
 function run(g,a,b,v0,h0,v1,h1,col,k){
  for(let s=a;s<b-.01;){const e=Math.min(b,(Math.floor(s/STEP+.001)+1)*STEP);sweep(g,s,e,v0,h0,v1,h1,col,k?k(s):1,k?k(e):1);s=e}
 }
 // Absolute heights instead of heights over the rail.
 const abs=y=>s=>y-rail(s);
 function cross(g,s,v0,h0,v1,h1,col,k=1){
  g.quad(at(s,v0,h0),at(s,v1,h0),at(s,v1,h1),at(s,v0,h1),col);
  if(k!==1)for(let j=1;j<13;j++)g.c[g.c.length-j]*=k
 }
 const turn=s=>Math.atan2(-L_(NZ,s),-(-L_(NX,s)));
 function post(g,s,v,h,w,H,d,col,o={}){const p=at(s,v,h);g.bx(p[0],p[1],p[2],w,H,d,col,{ry:turn(s),...o})}
 const lamp=s=>{const d=Math.abs((s%15+15)%15-7.5);return .2+.62*Math.max(0,1-d/7.5)};
 function rails(g,a,b,vf,k,ties=true){
  if(ties)for(let s=Math.ceil(a/.75)*.75;s<b;s+=.75)sweep(g,s,Math.min(b,s+.24),q=>vf(q)-1.22,.05,q=>vf(q)+1.22,.05,'#4a443f',k?k(s):1);
  for(const o of[-.7175,.7175]){
   run(g,a,b,q=>vf(q)+o-.04,.17,q=>vf(q)+o+.04,.17,'#d8d5ca',k);
   run(g,a,b,q=>vf(q)+o-.04,.02,q=>vf(q)+o-.04,.17,'#6a5a50',k);
   run(g,a,b,q=>vf(q)+o+.04,.02,q=>vf(q)+o+.04,.17,'#6a5a50',k)
  }
 }
 const TILE=['#d9d6c8','#c9d4d8','#d8ccb4','#cdd8cc'],BAND=['#1c5f9e','#8a3b2c','#2f6d5a','#b0782a','#4a4f8a'];
 const signs=new Map();
 function sign(st){
  if(!signs.has(st.id)){
   const map=signTex(st.name,{badge:'L',color:'#0a8fd8',bg:'#14161a',w:768,h:96});
   signs.set(st.id,[new T.MeshBasicMaterial({map,fog:false}),new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.18})])
  }
  return signs.get(st.id)[st.under?0:1]
 }
 let board4;
 function hang(grp,st,s,v,h,ry,w=4.4,mat=sign(st)){
  board4??=new T.PlaneGeometry(1,.125);
  for(const k of[0,Math.PI]){const m=new T.Mesh(board4,mat);m.position.set(...at(s,v,h));m.scale.set(w,w,1);m.rotation.y=ry+k;m.translateZ(.045);grp.add(m)}
 }
 const steel='#4c6a72',deck='#8f918c',pale='#a9a79f';
 function stairs(g,q,k=1,sides=true){
  const c=Math.ceil(Math.abs(q.yb-q.ya)/.17);
  for(let i=0;i<c;i++){
   const a=lerp(q.a,q.b,i/c),b=lerp(q.a,q.b,(i+1)/c),y=lerp(q.ya,q.yb,(i+(q.yb>q.ya?1:0))/c),y0=y-Math.abs(q.yb-q.ya)/c;
   sweep(g,a,b,q.v0,abs(y),q.v1,abs(y),'#9c988e',k);
   cross(g,q.yb>q.ya?a:b,q.v0,y0-rail(a),q.v1,y-rail(a),'#6f6b64',k);
   if(i%2===0)sweep(g,a,lerp(a,b,.16),q.v0,abs(y+.004),q.v1,abs(y+.004),'#e0b83a',k)
  }
  if(sides)for(const v of[q.v0,q.v1])for(const [h0,h1,col] of[[-.35,.06,steel],[.95,1.03,steel]])
   sweep(g,q.a,q.b,v,s=>stairY(q,s)+h0-rail(s),v,s=>stairY(q,s)+h1-rail(s),col,k);
  if(sides)for(let i=0;i<=8;i++){const s=lerp(q.a,q.b,i/8);for(const v of[q.v0,q.v1])post(g,s,v,stairY(q,s)-rail(s),.05,1,.05,steel)}
 }
 const stairY=(q,s)=>q.ya+(q.yb-q.ya)*clamp((s-q.a)/(q.b-q.a));
 // Where the land lies lower than the bed, a wall carries the bed down to it.
 // Beside a portal hood it also closes the slit up to land that lies higher.
 function skirt(c,g,a,b,d,w,hood){
  const h=q=>{const [x,,z]=at(q,d*(w(q)+.25)),y=Rebuild.sample(x,z);return y===null?0:y-rail(q)},foot=q=>Math.min(-.05,h(q)-.6),low=Math.min(foot(a),foot(b));
  if(low>-.3&&!hood)return;
  const top=q=>hood?clamp(h(q)+.08,.02,4.3):0;
  sweep(g,a,b,q=>d*w(q),foot,q=>d*w(q),top,'#a5a299');
  if(hood)sweep(g,a,b,q=>d*(w(q)-.24),top,q=>d*w(q),top,'#a5a299');
  if(low<-1.1)wall(c,a,b,d*w(a),.12,Math.min(rail(a),rail(b))+low,Math.min(rail(a),rail(b))-.1,'el ramp')
 }
 function buildOpen(c,a,b){
  const g=new GB();
  for(let s=a;s<b;s+=STEP){
   const e=Math.min(b,s+STEP),k=kind(s);
   if(!k)continue;
   for(const d of[-1,1])rails(g,s,e,q=>d*half(q),null);
   if(k===2){
    const w=q=>half(q)+1.9;
    sweep(g,s,e,q=>-w(q),0,w,0,'#6f6a63');sweep(g,s,e,q=>-w(q),-.55,w,-.55,'#5d655f');
    for(const d of[-1,1]){
     sweep(g,s,e,q=>d*w(q),-.55,q=>d*w(q),.62,pale);sweep(g,s,e,q=>d*(w(q)-.14),0,q=>d*(w(q)-.14),.62,pale);
     sweep(g,s,e,q=>d*(w(q)-.14),.62,q=>d*w(q),.62,'#c1beb4');
     // Main girders under each track.
     for(const o of[-.9,.9]){const v=q=>d*half(q)+o;sweep(g,s,e,v,-1.45,v,-.55,steel);sweep(g,s,e,q=>v(q)-.2,-1.45,q=>v(q)+.2,-1.45,steel)}
     // Covered third rail.
     sweep(g,s,e,q=>d*(half(q)+1.42),.32,q=>d*(half(q)+1.62),.32,'#c9b98a')
    }
   }else{
    const w=q=>half(q)+2.1;
    sweep(g,s,e,q=>-w(q),0,w,0,'#6b645b');
    for(const d of[-1,1]){
     const top=q=>{const [x,,z]=at(q,d*(w(q)+.25));return Math.max(0,(Rebuild.surface(x,z)??rail(q))-rail(q))+.02};
     skirt(c,g,s,e,d,w);
     const tall=top(s)>.7||top(e)>.7,h=tall?q=>top(q)+.95:top;
     sweep(g,s,e,q=>d*w(q),-.05,q=>d*w(q),h,tall?'#aaa69b':'#756e63');
     if(tall){
      sweep(g,s,e,q=>d*(w(q)+.24),q=>top(q)-.4,q=>d*(w(q)+.24),h,'#aaa69b');
      sweep(g,s,e,q=>d*w(q),h,q=>d*(w(q)+.24),h,'#c1beb4');
      wall(c,s,e,d*(w(s)+.12),.14,rail(s)+top(s)-.4,rail(s)+top(s)+1,'el ramp')
     }
     sweep(g,s,e,q=>d*(half(q)+1.42),.32,q=>d*(half(q)+1.62),.32,'#c9b98a')
    }
   }
  }
  for(const [i,l,r,hl,hr] of bents){
   const s=i*STEP;if(s<a||s>=b||inStair(s,l,r))continue;
   const y=rail(s)-1.45,ry=turn(s);
   const p=at(s,(r-l)/2);g.box(p[0],y-.45,p[2],l+r+.7,.9,.62,steel,{ry});
   for(const [v,h] of[[-l,hl],[r,hr]]){
    const q=at(s,v);g.bx(q[0],h-.3,q[2],.5,y-h+.2,.5,steel,{ry});g.bx(q[0],h-.3,q[2],.86,.95,.86,'#918c80',{ry});
    const o=addCol(q[0],q[2],.36,.36,ry,'el support');o.y0=h-.4;o.y1=y;c.col.push(o)
   }
  }
  // Portal heads.
  for(const [q,d,LID] of[[portal[0],-1,lids[0]],[portal[1]+STEP,1,lids[1]]])if(q>=a&&q<b){
   const w=half(q)+2.1,[x,,z]=at(q-d*2,0),top=Math.max(4.75,(Rebuild.surface(x,z)??0)-rail(q)+.9);
   cross(g,q+d*.05,-w-.3,4.3,w+.3,top,'#b5b1a6');cross(g,q-d*.35,-w-.3,4.3,w+.3,top,'#b5b1a6');
   // The scan smears the bank into the mouth, so a slab roofs the first metres.
   sweep(g,Math.min(q+d*.35,q-d*LID),Math.max(q+d*.35,q-d*LID),-w-.3,top,w+.3,top,'#b9b5aa');
   for(const e of[-1,1])sweep(g,Math.min(q,q-d*LID),Math.max(q,q-d*LID),e*(w+.3),top-2.2,e*(w+.3),top,'#b5b1a6');
   for(let o=0;o<LID+30;o+=STEP)for(const e of[-1,1])skirt(c,g,Math.min(q-d*o,q-d*(o+STEP)),Math.max(q-d*o,q-d*(o+STEP)),e,q=>half(q)+2.12,o<LID);
   for(const e of[-1,1])cross(g,q+d*.05,e*(half(q)+1.85),0,e*(w+.3),4.3,'#a29e93');
   const t=at(q,0),o=addCol(t[0],t[2],w,.2,turn(q),'el portal');o.y0=rail(q)+top-1.4;o.y1=rail(q)+top+.1;c.col.push(o)
  }
  // Crossover where trains change track before Frankford.
  if(cross0<b&&cross1>a)rails(g,Math.max(a,cross0),Math.min(b,cross1),q=>shift(q)*half(q),null,false);
  if(west&&stations[0].s+200>a&&stations[0].s+95<b)rails(g,Math.max(a,stations[0].s+95),Math.min(b,stations[0].s+200),q=>turned(q)*half(q),null,false);
  for(const st of stations)if(!st.under&&st.s>=a&&st.s<b)openStation(c,g,st);
  if(g.p.length)c.grp.add(g.mesh(MAT.vc))
 }
 function inStair(s,l,r){const st=near(s);return!!st&&st.stairs.some(q=>q.street&&s>Math.min(q.a,q.b)-.4&&s<Math.max(q.a,q.b)+.4&&[-l,r].some(v=>v>q.v0-.35&&v<q.v1+.35))}
 function wall(c,a,b,v,t,y0,y1,tag){
  const p=at(a,v),q=at(b,v),o=addCol((p[0]+q[0])/2,(p[2]+q[2])/2,Math.hypot(p[0]-q[0],p[2]-q[2])/2,t,Math.atan2(-(q[2]-p[2]),q[0]-p[0]),tag);
  o.y0=y0;o.y1=y1;c.col.push(o)
 }
 function openStation(c,g,st){
  const {s,edge,outer,island}=st,cream='#cfcabb',roof='#5a6f74';
  for(const r of st.rects)if(!r.stair){
   run(g,r.a,r.b,r.v0,PLAT,r.v1,PLAT,st.terminal?'#a15e45':'#a8a59b');run(g,r.a,r.b,r.v0,PLAT-.32,r.v1,PLAT-.32,'#6d6f6a');
   for(const v of[r.v0,r.v1])run(g,r.a,r.b,v,PLAT-.32,v,PLAT,cream)
  }
  for(const d of[-1,1]){
   const e=d*edge,i=d*(edge+(island?-.6:.6));
   run(g,s-HALF,s+HALF,e,PLAT+.006,i,PLAT+.006,'#e3bd3c');
  }
  if(!island)for(const d of[-1,1]){
   for(let a=s-HALF;a<s+HALF-.1;a+=3){
    const m=a+1.5,q=st.stairs.find(q=>q.g===d&&m>Math.min(q.a,q.b)&&m<Math.max(q.a,q.b)&&Math.abs(d>0?q.v0:q.v1)<outer),v=q?d>0?q.v0:q.v1:d*outer;
    const link=st.rects.some(r=>r.link&&r.g===d&&m>r.a-1.2&&m<r.b+1.2);
    // Outer brackets carry the platform beyond the deck.
    post(g,a,d*(half(a)+3.6),-1.3,3.6,.3,.22,steel);
    if(link&&!q)continue;
    run(g,a,a+3,v,PLAT,v,PLAT+1.15,'#7f9396');run(g,a,a+3,v,PLAT+1.15,v,PLAT+1.22,steel);
    if(Math.abs(m-s)<27)run(g,a,a+3,v,PLAT+1.22,v,PLAT+2.5,'#a9bcc0')
   }
   // Canopy over the middle of the platform.
   run(g,s-27,s+27,d*(edge+.25),PLAT+3.15,d*(outer+.2),PLAT+2.85,roof);run(g,s-27,s+27,d*(edge+.25),PLAT+3.0,d*(edge+.25),PLAT+3.2,cream);
   for(let a=s-27;a<=s+27;a+=9){post(g,a,d*(outer-.12),PLAT,.16,2.95,.16,steel);post(g,a,d*(edge+2.1),PLAT+2.86,3.6,.12,.12,steel)}
   for(const o of[-18,0,18])hang(c.grp,st,s+o,d*(edge+1.5),PLAT+2.62,turn(s+o),2.6)
  }else if(st.terminal){
   Terminal69.platform(g,st,PLAT,at,post,run);
   for(const o of[-38,-17,32,47])hang(c.grp,st,s+o,0,PLAT+2.72,turn(s+o),3.8)
  }else{
   run(g,s-27,s+27,-edge+.3,PLAT+3.1,0,PLAT+3.35,roof);run(g,s-27,s+27,edge-.3,PLAT+3.1,0,PLAT+3.35,roof);
   for(let a=s-9;a<=s+9;a+=9)post(g,a,0,PLAT,.24,3.3,.24,steel);
   for(const o of[-24.5,24.5])for(const v of[-1.2,1.2])post(g,s+o,v,PLAT,.18,3.1,.18,steel);
   for(const o of[-6,6])hang(c.grp,st,s+o,0,PLAT+2.72,turn(s+o),2.8)
  }
  for(const d of[-1,1]){
   const [a,b]=island?[-edge,edge]:[edge,outer];
   for(const g2 of island?[1]:[-1,1])cross(g,s+d*HALF,g2*a,PLAT,g2*b,PLAT+1.15,'#7f9396')
  }
  for(const r of st.rects)if(r.link)for(const [a,b,v] of[[r.a,r.b,r.g>0?r.v1:r.v0]])run(g,a,b,v,PLAT,v,PLAT+1.1,'#7f9396');
  for(const r of st.rects)if(r.link)cross(g,r.d>0?r.a:r.b,r.v0,PLAT,r.v1,PLAT+1.1,'#7f9396');
  for(const q of st.stairs){
   stairs(g,q);
   if(st.terminal)continue; // descending from the bridge, not up through a hole in the island
   // Rail around the well at platform level, leaving the head open.
   if(island){
    for(const v of[q.v0,q.v1])run(g,Math.min(q.a,q.b),Math.max(q.a,q.b),v,PLAT,v,PLAT+1.05,'#7f9396');
    cross(g,q.a,q.v0,PLAT,q.v1,PLAT+1.05,'#7f9396')
   }
   const foot=q.street>0?q.b:q.a,head=q.street>0?q.a:q.b,mid=(q.v0+q.v1)/2,yf=q.street>0?q.yb:q.ya;
   // Keep people on the street from walking through the flight.
   for(let i=0;i<4;i++){
    const a=lerp(foot,head,.09+i*.23),b=lerp(foot,head,Math.min(1,.09+(i+1)*.23)),y=stairY(q,a);
    if(y-yf>3.4)break;
    const [lo,hi]=[Math.min(a,b),Math.max(a,b)];wall(c,lo,hi,mid,STAIR,yf-1,y+.1,'el stairs')
   }
   for(const f of[.45,.92]){const w=lerp(foot,head,f),h=stairY(q,w)-.3;for(const v of[q.v0,q.v1]){const p=at(w,v),y=Rebuild.surface(p[0],p[2])??yf;g.bx(p[0],y-.3,p[2],.16,h-y+.3,.16,steel,{ry:turn(w)})}}
   const d=Math.sign(foot-head);
   const t=at(foot+d*.5,q.v1+.3);g.bx(t[0],yf-.1,t[2],.09,3,.09,'#2b3034');hang(c.grp,st,foot+d*.5,q.v1+.3,yf+2.75-rail(foot),turn(foot),2.2)
  }
 }
 function buildUnder(c,a,b){
  const g=new GB(),dim='#807a70';
  for(let s=a;s<b;s+=STEP){
   if(kind(s))continue;
   const e=Math.min(b,s+STEP),m=(s+e)/2,st=stations.find(q=>q.under&&Math.abs(q.s-m)<HALF),k=st?()=>.86:lamp;
   for(const d of[-1,1])rails(g,s,e,q=>d*half(q),k);
   const w=st?()=>st.box:q=>half(q)+1.9,top=st?st.low-st.y:4.35;
   sweep(g,s,e,q=>-w(q),0,w,0,'#57524b',k(s),k(e));
   if(st)continue;
   sweep(g,s,e,q=>-w(q),top,w,top,'#5e5a53',.6*k(s),.6*k(e));
   for(const d of[-1,1]){
    sweep(g,s,e,q=>d*w(q),0,q=>d*w(q),top,dim,k(s),k(e));
    sweep(g,s,e,q=>d*(w(q)-.55),.95,q=>d*w(q),.95,'#8c867b',k(s),k(e));sweep(g,s,e,q=>d*(w(q)-.55),0,q=>d*(w(q)-.55),.95,'#6c675e',k(s),k(e))
   }
   if(s%6===0)post(g,s,0,0,.22,top,.36,'#6f6d64');
   if(Math.round(s)%15===6)for(const d of[-1,1])post(g,s+1.5,d*(half(s)+1.82),3.1,.12,.14,1.2,'#fff3d2')
  }
  for(const st of stations)if(st.under&&st.s>=a&&st.s<b)underStation(c,g,st);
  if(g.p.length){const m=new T.Mesh(g.geo(),lit);c.grp.add(m)}
 }
 // Pictures of real tile laid on the walls, floors and columns of the stations below the street.
 const tileWall=(skin,L,a,b,v,y,h,hall,k)=>{const P=[];for(let s=a;;s=Math.min(b,(Math.floor(s/STEP+.001)+1)*STEP)){P.push(at(s,v,y(s)-rail(s)));if(s>=b-.01)break}
  const d=Math.sign(v)||1,A=at((a+b)/2,v,0),B=at((a+b)/2,v-d,0),n=[B[0]-A[0],B[2]-A[2]];Tilework.run(skin,L,L.name,P,h,hall,()=>n,k)};
 const tileFloor=(skin,f,a,b,v0,v1,y,ry,k)=>{for(let s=a;s<b-.01;){const e=Math.min(b,(Math.floor(s/STEP+.001)+1)*STEP),p=[at(s,v0,y(s)-rail(s)),at(s,v1,y(s)-rail(s)),at(e,v1,y(e)-rail(e)),at(e,v0,y(e)-rail(e))];Tilework.ground(skin,f,[[p[0],p[1],p[2]],[p[0],p[2],p[3]]],ry,k);s=e}};
 function underStation(c,g,st){
  const {s,y,island,edge,outer,box,low,mezz,far}=st,A=s-HALF,B=s+HALF,kin=st.id-west,tile=Tilework.LOOK['L|'+st.name]?.hall.field||TILE[kin%4],band=BAND[kin%5],ceil=mezz+2.55;
  const k=()=>.86,h=low-y,lowk=()=>.62,L=Tilework.LOOK['L|'+st.name],skin=new Tilework.Skin(),ry0=turn(s),railing=L?.rail||'#22272b';
  const ends=(r,q)=>q>Math.min(r.a,r.b)&&q<Math.max(r.a,r.b);
  const inner=st.stairs.filter(q=>q.inner);
  for(const r of st.rects)if(!r.stair){
   const yy=r.f(r.a)-rail(r.a);
   if(L){tileFloor(skin,L.floor,r.a,r.b,r.v0,r.v1,q=>r.f(r.a)-rail(r.a)+rail(q),ry0,.86),r.mezz&&run(g,r.a,r.b,r.v0,abs(mezz-.05),r.v1,abs(mezz-.05),L.ceiling,lowk)}else run(g,r.a,r.b,r.v0,yy,r.v1,yy,r.mezz||r.pass?'#a59f92':'#b0aa9c',k);
   if(!r.mezz&&!r.pass)for(const v of[r.v0,r.v1])run(g,r.a,r.b,v,0,v,PLAT,'#77716a',lowk);
   if(r.pass)run(g,r.a,r.b,r.v0,abs(ceil),r.v1,abs(ceil),'#cfcabd',lowk);
  }
  for(const d of[-1,1]){
   run(g,A,B,d*edge,PLAT+.006,d*(edge+(island?-.6:.6)),PLAT+.006,'#e3bd3c',k);
   // Platform walls: tile, a colour band, tile.
   if(L){run(g,A,B,d*box,0,d*box,PLAT,'#77716a',lowk);tileWall(skin,L,A,B,d*box,q=>rail(q)+PLAT,h-PLAT,false,.86)}
   else for(const [p,q,col] of[[0,2.55,tile],[2.55,2.95,band],[2.95,h,tile]])run(g,A,B,d*box,p,d*box,q,col,k);
   for(let a=A+6;a<B;a+=6)post(g,a,d*half(s),h-.12,.16,.08,2.4,'#fffbe8');
   // End walls beside the tracks.
   cross(g,s+d*HALF,half(s+d*HALF)+1.9,0,box,h,'#8d877b',.8);cross(g,s+d*HALF,-half(s+d*HALF)-1.9,0,-box,h,'#8d877b',.8);
   if(h>4.36)cross(g,s+d*HALF,-box,4.35,box,h,'#8d877b',.8)
  }
  // Ceiling over the platforms with the stairwells left open.
  const hc=L?Math.min(h,mezz-y-.04):h;
  const wells=[A,B,...inner.flatMap(q=>[q.a,q.b])].sort((p,q)=>p-q);
  for(let i=1;i<wells.length;i++){
   const m=(wells[i]+wells[i-1])/2;let v=-box;
   for(const q of inner.filter(q=>ends(q,m)).sort((p,q)=>p.v0-q.v0)){run(g,wells[i-1],wells[i],v,hc,q.v0,hc,L?.ceiling||'#cdc8bb',lowk);v=q.v1}
   run(g,wells[i-1],wells[i],v,hc,box,hc,L?.ceiling||'#cdc8bb',lowk)
  }
  for(let a=A+4.5;a<B;a+=9){
   if(island){if(!inner.some(q=>ends(q,a))){if(L){const p=at(a,0,PLAT);Tilework.column(skin,L,p[0],p[1],p[2],h-PLAT,L.columns||.45,turn(a),.9)}else post(g,a,0,PLAT,.42,h-PLAT,.42,band)}}
   else{post(g,a,0,0,.24,h,.34,'#34312e');if(L)for(const d of[-1,1])if(!inner.some(q=>ends(q,a)&&d*(edge+1.35)>q.v0-.6&&d*(edge+1.35)<q.v1+.6)){const p=at(a,d*(edge+1.35),PLAT),w=L.columns;Tilework.column(skin,L,p[0],p[1],p[2],h-PLAT,w,turn(a),.9);const o=addCol(p[0],p[2],w/2,w/2,turn(a),'el column');o.y0=p[1]-.2;o.y1=p[1]+3;c.col.push(o)}}
  }
  for(const o of[-36,-15,0,15,36])for(const d of island?[0]:[-1,1])hang(c.grp,st,s+o,d*(edge+1.9),PLAT+2.5,turn(s+o),2.8);
  if(!L)for(const d of[-1,1])for(const o of[-24,24]){
   // Name on the wall facing the platform.
   const m=new T.Mesh(board4??=new T.PlaneGeometry(1,.125),sign(st));m.position.set(...at(s+o,d*(box-.05),2.75));m.scale.set(6,6,1);
   m.rotation.y=turn(s)+(d>0?-Math.PI/2:Math.PI/2);c.grp.add(m)
  }
  for(const q of inner){
   stairs(g,q,.86);
   // The well above the platform ceiling, and a rail around it.
   for(const v of[q.v0,q.v1]){if(mezz-low>.05)run(g,Math.min(q.a,q.b),Math.max(q.a,q.b),v,h,v,abs(mezz),'#b9b3a6',k)}
   for(const v of[q.v0,q.v1])if(Math.abs(v)<box-.1){run(g,Math.min(q.a,q.b),Math.max(q.a,q.b),v,abs(mezz),v,abs(mezz+1.05),'#55706f',k)}
   cross(g,q.a,q.v0,h,q.v1,mezz+1.05-rail(q.a),'#b9b3a6',.8)
  }
  // Mezzanine shell with an opening for every passage.
  const pass=st.rects.filter(r=>r.pass),a=s-far,b=s+far;
  run(g,a,b,-box,abs(ceil),box,abs(ceil),'#d5d0c3',k);
  for(const d of[-1,1]){
   let p=a;for(const r of pass.filter(r=>r.g===d).sort((x,y)=>x.a-y.a)){const e=Math.max(p,r.a);if(e>p){if(L)tileWall(skin,L,p,e,d*box,()=>mezz,ceil-mezz,true,.86);else run(g,p,e,d*box,abs(mezz),d*box,abs(ceil),tile,k)}p=Math.max(p,r.b)}
   if(p<b){if(L)tileWall(skin,L,p,b,d*box,()=>mezz,ceil-mezz,true,.86);else run(g,p,b,d*box,abs(mezz),d*box,abs(ceil),tile,k)}
   cross(g,s+d*far,-box,mezz-rail(s+d*far),box,ceil-rail(s+d*far),tile,.8);
   for(let q=a+3;q<b;q+=6)post(g,q,d*box*.5,ceil-rail(q)-.08,1.6,.06,.16,'#fffbe8')
  }
  if(!island){
   // The cashier's booth, and fare gates across the hall on both sides of it.
   const m=q=>mezz-rail(q);
   for(const [h0,h1,w,col] of[[0,1.05,2.3,'#8e9396'],[1.05,2.05,2.2,'#a9c1c9'],[2.05,2.4,2.4,'#1f4e9c']])post(g,s,0,m(s)+h0,3.4*w/2.3,h1-h0,w*.75,col);
   for(const d of[-1,1])for(let v=-box+.6;v<box-.4;v+=.95){const q=s+d*3.6;if(inner.some(i=>q>Math.min(i.a,i.b)-1&&q<Math.max(i.a,i.b)+1&&v>i.v0-.5&&v<i.v1+.5))continue;post(g,q,v,m(q),1.35,1,.22,'#c3c9cb');post(g,q,v,m(q)+1,1.25,.05,.18,'#2b3034')}
  }
  for(const o of[-1,1])hang(c.grp,st,s+o*(far-3.5),0,mezz-y+2.2,turn(s),3.4);
  for(const r of pass){
   const out=r.g>0?r.v1:r.v0;
   if(L)tileWall(skin,L,r.a,r.b,out,()=>mezz,ceil-mezz,true,.86);else run(g,r.a,r.b,out,abs(mezz),out,abs(ceil),tile,k);
   cross(g,r.d>0?r.a:r.b,r.v0,mezz-rail(r.a),r.v1,ceil-rail(r.a),tile,.8);
   // Beside the foot of the street stair.
   const q=st.stairs.find(q=>q.street&&q.d===r.d&&q.g===r.g),v=r.g>0?q.v0:q.v1;
   if(Math.abs(v)-box>.02)cross(g,q.a,r.g*box,mezz-rail(q.a),v,ceil-rail(q.a),tile,.8)
  }
  const up=new GB();
  for(const q of st.stairs)if(q.street){
   stairs(g,q,.8,false);
   const top=p=>stairGround(q,p),lo=Math.min(q.a,q.b),hi=Math.max(q.a,q.b);
   for(const v of[q.v0,q.v1]){
    sweep(g,q.a,q.b,v,p=>stairY(q,p)-rail(p)-.2,v,p=>top(p)-rail(p)+.02,tile,.6,.95);
    sweep(g,q.a,q.b,v+(v===q.v0?.07:-.07),p=>stairY(q,p)-rail(p)+.92,v+(v===q.v0?.07:-.07),p=>stairY(q,p)-rail(p)+.99,'#d9dcde',.8)
   }
   cross(g,q.a,q.v0,ceil-rail(q.a),q.v1,top(q.a)-rail(q.a),tile,.7);
   // Street furniture: a kerb, green rails on three sides and a lit sign.
   for(const [v,s0] of[[q.v0,-1],[q.v1,1]]){
    const w=v+s0*.12;
    sweep(up,lo,hi,v,p=>top(p)-rail(p)-.3,v,p=>top(p)-rail(p)+.16,'#b9b6ab');sweep(up,lo,hi,w+s0*.06,p=>top(p)-rail(p)-.3,w+s0*.06,p=>top(p)-rail(p)+.16,'#b9b6ab');
    sweep(up,lo,hi,v,p=>top(p)-rail(p)+.16,w+s0*.06,p=>top(p)-rail(p)+.16,'#cbc8bd');
    for(const z of[.6,1.12])sweep(up,lo,hi,w,p=>top(p)-rail(p)+z-.03,w,p=>top(p)-rail(p)+z+.03,railing);
    for(let i=0;i<=6;i++){const p=lerp(lo,hi,i/6);post(up,p,w,top(p)-rail(p)+.1,.05,1.05,.05,railing)}
    wall(c,lo,hi,w,.1,Math.min(q.g0,q.g1)-.2,Math.max(q.g0,q.g1)+1.2,'subway rail')
   }
   const back=q.a-q.d*.12,h0=top(q.a)-rail(q.a);
   cross(up,back,q.v0-.18,h0-.2,q.v1+.18,h0+.16,'#b9b6ab');cross(up,back,q.v0-.12,h0+1.09,q.v1+.12,h0+1.15,railing);cross(up,back,q.v0-.12,h0+.57,q.v1+.12,h0+.63,railing);
   {const p=at(back,(q.v0+q.v1)/2),o=addCol(p[0],p[2],STAIR+.2,.1,turn(back),'subway rail');o.y0=q.g0-.2;o.y1=q.g0+1.2;c.col.push(o)}
   for(const v of[q.v0-.12,q.v1+.12]){const p=q.b-q.d*.1;post(up,p,v,q.yb-rail(p),.1,2.7,.1,railing)}
   hang(c.grp,st,q.b-q.d*.1,(q.v0+q.v1)/2,q.yb-rail(q.b)+2.6,turn(q.b),2.05)
  }
  skin.add(c.grp);
  c.street=up.mesh(MAT.vc);c.grp.add(c.street)
 }
 const stairGround=(q,p)=>q.g0+(q.g1-q.g0)*clamp((p-q.a)/(q.b-q.a));
 /* ---- openings in the drawn ground ---- */
 const holes=()=>holes.list??=(()=>{
  const out=[],quad=(a,b,v0,v1,y0,y1)=>{const p=[at(a,v0),at(b,v0),at(b,v1),at(a,v1)].map(q=>[q[0],q[2]]);out.push({p,y0,y1,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))})};
  for(const st of stations)for(const q of st.stairs)if(st.under&&q.street)quad(q.a,q.b,q.v0,q.v1,Math.min(q.g0,q.g1)-.6,Math.max(q.g0,q.g1)+.6);
  // Only land that stands in the way. Under a deck or a raised bed it stays.
  for(let i=0;i<n-1;i+=2)if([i,i+1].some(k=>K[k]===1||poke.has(k))){const e=Math.min(n-1,i+2);let b=e;while(b>i&&!K[b])b--;const w=(HW[i]+HW[e])/2+2.1;quad(i*STEP,Math.max(b,i+1)*STEP,-w,w,Math.min(Y[i],Y[e])-(K[i]===2&&K[e]===2?1.5:.06),Y[i]+7.5)}
  for(const [q,d,LID] of[[portal[0],-1,lids[0]],[portal[1]+STEP,1,lids[1]]])for(let o=0;o<LID;o+=STEP){const a=q-d*o,b=q-d*Math.min(LID,o+STEP),w=half(q)+2.1;quad(Math.min(a,b),Math.max(a,b),-w,w,Math.min(rail(a),rail(b))-.06,rail(q)+7)}
  return out
 })();
 // The city's footprints include the stations themselves, which are drawn here.
 const footprints=D=>{
  if(!ready||!D.b.some(b=>omit.has(b[3])||trim[b[3]]))return;
  D.b=D.b.filter(b=>!omit.has(b[3])).map(b=>trim[b[3]]?[b[0],trim[b[3]],trim[b[3]].flat().map(()=>0),b[3]]:b)
 };
 function* clip(t){
  if(!ready)return;
  const x=t.i*128,z=t.j*128,H=holes().filter(h=>h.x1>x&&h.x0<x+128&&h.z1>z&&h.z0<z+128);
  if(!H.length)return;
  const list=[];t.group.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m.geometry.attributes.position)list.push(m)});
  for(const m of list){m.updateWorldMatrix(true,false);punch(m,H);yield}
 }
 /** Cut convex prisms out of a mesh, carrying every vertex attribute along. */
 function punch(m,H){
  const geo=m.geometry;if(geo.userData.shared)return;
  const names=Object.keys(geo.attributes),pos=geo.attributes.position,ix=geo.index?geo.index.array:null,count=ix?ix.length:pos.count;
  const e=m.matrixWorld.elements,wx=i=>e[0]*pos.getX(i)+e[4]*pos.getY(i)+e[8]*pos.getZ(i)+e[12],wy=i=>e[1]*pos.getX(i)+e[5]*pos.getY(i)+e[9]*pos.getZ(i)+e[13],wz=i=>e[2]*pos.getX(i)+e[6]*pos.getY(i)+e[10]*pos.getZ(i)+e[14];
  // Most meshes and most triangles are nowhere near a hole. Leave those out first.
  const X0=Math.min(...H.map(h=>h.x0)),X1=Math.max(...H.map(h=>h.x1)),Z0=Math.min(...H.map(h=>h.z0)),Z1=Math.max(...H.map(h=>h.z1));
  {const near=new Uint8Array(pos.count);let any=false;for(let i=0;i<pos.count;i++){const x=wx(i),z=wz(i),k=(x<=X0?1:0)|(x>=X1?2:0)|(z<=Z0?4:0)|(z>=Z1?8:0);near[i]=k}
   for(let t=0;t<count&&!any;t+=3)any=!(near[ix?ix[t]:t]&near[ix?ix[t+1]:t+1]&near[ix?ix[t+2]:t+2]);
   if(!any)return;punch.far=near}
  const far=punch.far,sizes=names.map(k=>geo.attributes[k].itemSize),extra=[],groups=geo.groups.length?geo.groups:[{start:0,count,materialIndex:0}];
  let made=pos.count,touched=false;const index=[],G=[];
  const read=i=>({x:wx(i),z:wz(i),i,a:null});
  const val=q=>q.a||names.flatMap((k,j)=>{const A=geo.attributes[k],r=[];for(let c=0;c<sizes[j];c++)r.push(A.array[q.i*(A.isInterleavedBufferAttribute?0:sizes[j])+c]);return r});
  const mix=(p,q,f)=>{const a=val(p),b=val(q);return {x:lerp(p.x,q.x,f),z:lerp(p.z,q.z,f),i:-1,a:a.map((v,k)=>v+(b[k]-v)*f)}};
  const id=q=>{if(q.i<0){extra.push(q.a);q.i=made++}return q.i};
  for(const gr of groups){
   const from=index.length;
   for(let t=gr.start;t<gr.start+gr.count;t+=3){
    const A=ix?ix[t]:t,B=ix?ix[t+1]:t+1,E=ix?ix[t+2]:t+2;if(far[A]&far[B]&far[E]){index.push(A,B,E);continue}
    const I=[A,B,E],xs=I.map(wx),zs=I.map(wz),ys=I.map(wy);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),y0=Math.min(...ys),y1=Math.max(...ys);
    const hit=H.filter(h=>h.x1>x0&&h.x0<x1&&h.z1>z0&&h.z0<z1&&h.y1>y0&&h.y0<y1);
    if(!hit.length){index.push(...I);continue}
    let polys=[I.map(read)],cutAny=false;
    // An upright face has no size in plan. Judge what is left of it by its length.
    const upright=size(polys[0])<1e-5,long=p=>p.some(q=>Math.abs(q.x-p[0].x)+Math.abs(q.z-p[0].z)>.05);
    for(const h of hit){
     const c=h.p,area=(c[1][0]-c[0][0])*(c[2][1]-c[0][1])-(c[1][1]-c[0][1])*(c[2][0]-c[0][0]),sg=Math.sign(area),next=[];
     for(let poly of polys){
      const keep=[];
      for(let k=0;k<4&&poly.length>2;k++){
       const a=c[k],b=c[(k+1)%4],d=q=>sg*((b[0]-a[0])*(q.z-a[1])-(b[1]-a[1])*(q.x-a[0]));
       const inn=[],out=[];
       for(let j=0;j<poly.length;j++){
        const p=poly[j],q=poly[(j+1)%poly.length],u=d(p),v=d(q);
        (u>=0?inn:out).push(p);
        if(u>=0!==v>=0){const r=mix(p,q,u/(u-v));inn.push(r);out.push(r)}
       }
       if(out.length>2)keep.push(out);poly=inn
      }
      if(poly.length>2&&(size(poly)>1e-5||h.all&&long(poly))){cutAny=true;next.push(...keep)}else next.push(...(keep.length&&poly.length<3?keep:keep.concat(poly.length>2?[poly]:[])))
     }
     polys=next
    }
    if(!cutAny){index.push(...I);continue}
    touched=true;
    for(const p of polys)if(size(p)>1e-4||upright&&long(p))for(let k=2;k<p.length;k++)index.push(id(p[0]),id(p[k-1]),id(p[k]))
   }
   G.push([from,index.length-from,gr.materialIndex])
  }
  if(!touched)return;
  let o=0;names.forEach((k,j)=>{
   const A=geo.attributes[k],S=sizes[j],arr=new A.array.constructor(made*S);arr.set(A.array.subarray(0,pos.count*S));
   extra.forEach((v,r)=>{for(let c=0;c<S;c++)arr[(pos.count+r)*S+c]=v[o+c]});o+=S;
   geo.setAttribute(k,new T.BufferAttribute(arr,S,A.normalized))
  });
  geo.setIndex(index);if(geo.groups.length){geo.clearGroups();G.forEach(q=>geo.addGroup(...q))}
  geo.boundingSphere=geo.boundingBox=null
 }
 const size=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i].x*q.z-q.x*p[i].z}return Math.abs(a)/2};
 /* ---- streaming ---- */
 function stream(view,all){
  if(!ready)return;
  let todo=[];
  for(let k=0;k*CH<n-1;k++){
   const i=Math.min(n-1,k*CH+CH/2),d=Math.hypot(X[i]-view.x,Z[i]-view.z);
   for(const u of[0,1]){
    const id=k*2+u,c=chunks.get(id),reach=u?330:760;
    if(!c&&d<reach&&has(k,u))todo.push([d,id,k,u]);
    else if(c&&d>reach+120){disposeTree(c.grp);c.col.forEach(rmCol);chunks.delete(id)}
   }
  }
  todo.sort((a,b)=>a[0]-b[0]);if(!all)todo=todo.slice(0,1);
  for(const [,id,k,u] of todo){
   const a=k*CH*STEP,b=Math.min((n-1)*STEP,a+CH*STEP),c={grp:new T.Group(),col:[],u};
   (u?buildUnder:buildOpen)(c,a,b);c.grp.traverse(m=>{m.matrixAutoUpdate=false;m.updateMatrix()});root.add(c.grp);chunks.set(id,c)
  }
 }
 const has=(k,u)=>{for(let i=k*CH;i<=Math.min(n-1,k*CH+CH);i++)if(!K[i]===!!u)return true;return false};
 /* ---- trains: position is a pure function of time ---- */
 let line=[],cycle=1,trains=0,cross0=0,cross1=0,protos,cap;
 const shift=s=>1-2*smooth(0,1,(s-cross0)/(cross1-cross0));
 function schedule(){
  const last=stations.length-1,sF=stations[last].s;cross0=sF-200;cross1=sF-95;
  // Speed limit from curvature, then the usual two passes for braking.
  cap=new Float64Array(n);
  for(let i=0;i<n;i++){
   const a=Math.max(0,i-6),b=Math.min(n-1,i+6),dot=clamp(NX[a]*NX[b]+NZ[a]*NZ[b],-1,1),c=Math.acos(dot)/((b-a)*STEP);
   cap[i]=Math.min(23,Math.sqrt(1.05/Math.max(c,.0005)))
  }
  let t=0;
  function leg(from,to,dir,v0,v1){
   const N=Math.max(2,Math.round(Math.abs(to-from)/3)),ds=Math.abs(to-from)/N,v=new Float64Array(N+1);
   for(let i=0;i<=N;i++)v[i]=cap[clamp(Math.round((from+dir*i*ds)/STEP),0,n-1)];
   v[0]=Math.min(v[0],v0);v[N]=Math.min(v[N],v1);
   for(let i=1;i<=N;i++)v[i]=Math.min(v[i],Math.sqrt(v[i-1]**2+2*1.15*ds));
   for(let i=N-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*1.1*ds));
   for(let i=0;i<N;i++){const dt=2*ds/(v[i]+v[i+1]);line.push({t,dt,s:from+dir*i*ds,v:v[i],a:(v[i+1]-v[i])/dt,dir});t+=dt}
  }
  const stop=(i,dir,dt)=>{line.push({t,dt,s:stations[i].s,v:0,a:0,dir,stop:i});t+=dt};
  // ?trains=fast, for testing: a train a minute. Every other one turns back before Frankford, where one takes most of two minutes.
  const fast=new URLSearchParams(location.search).get('trains')==='fast',D=14,END=fast?14:30;
  if(west)stop(0,1,END);else leg(56,stations[0].s,1,20,0);
  let f0=0;for(let i=0;i<last;i++){if(i||!west)stop(i,1,D);if(i===last-1)f0=line.length;leg(stations[i].s,stations[i+1].s,1,0,0)}
  stop(last,1,END);stop(last,-1,END);
  for(let i=last;i>0;i--){leg(stations[i].s,stations[i-1].s,-1,0,0);if(fast&&i===last)for(const q of line.slice(f0))q.odd=true;stop(i-1,-1,west&&i===1?END:D)}
  if(!west)leg(stations[0].s,56,-1,0,20);
  trains=fast?2*Math.ceil((t+5)/120):Math.round((t+40)/330);cycle=fast?trains*60:Math.max(t+40,trains*300);line.end=t;clock=Date.now()/1000%cycle
 }
 /* The train the player drives or has driven, as in js/trains.js: `o` is where it is while
    they do; afterwards it keeps its timetable, shifted by `base`, until nobody is near. */
 let own=null;const cut=new Set(),blown=new Map();
 function state(k){
  if(own?.k!==k)return timed(k,((clock+k*cycle/trains)%cycle+cycle)%cycle);
  if(own.o)return {...own.o,k,q:-1};const p=timed(k,((clock-own.base)%cycle+cycle)%cycle,true);if(p)p.s+=own.ds;return p
 }
 function tend(dt,view){
  if(!own||own.o)return;own.base+=dt*(1-own.f);own.f+=(1-own.f)*-Math.expm1(-dt*.7);own.ds*=Math.exp(-dt*.25);
  if(ride?.k===own.k)return;const near=p=>{if(!p)return false;const a=at(p.s,0);return Math.hypot(a[0]-view.x,a[2]-view.z)<900},k=own.k;
  if(!near(state(k))&&!near(timed(k,((clock+k*cycle/trains)%cycle+cycle)%cycle))){own=null;cut.clear()}
 }
 // Others on the same piece of track make way for it: they are not drawn.
 function meets(p,o){
  if(!o||p.k===o.k)return false;const hit=Math.abs(p.s-o.s)<CARS*CAR+(cut.has(p.k)?30:4)&&Math.abs(side(p,p.s)-side(o,o.s))<.7;
  if(hit)cut.add(p.k);else cut.delete(p.k);return hit
 }
 function sinceStart(o){
  let last=0;
  for(const q of line){
   if(q.dir!==o.dir)continue;if(q.stop!==undefined){if(q.stop===o.stop)return q.t+3;last=q.t+3;continue}
   if(o.stop!==undefined)continue;const d=(o.s-q.s)*q.dir,l=q.v*q.dt+q.a*q.dt*q.dt/2;if(d<-.01||d>l+.01)continue;
   return q.t+clamp(Math.abs(q.a)<1e-4?d/q.v:(-q.v+Math.sqrt(Math.max(0,q.v*q.v+2*q.a*d)))/q.a,0,q.dt)
  }
  return last
 }
 /** Hands the player the controls, from the first car. For js/operator.js. With `guest` somebody else drives and
     the player stays where they are, in any car (js/bosses.js). */
 function wheel(guest){
  const p=ride&&(guest||!ride.i)&&state(ride.k);if(!p)return null;const k=ride.k,o={s:p.s,v:p.v,dir:p.dir,stop:p.stop,open:p.open,left:1e3},me={k,o};own=me;cut.clear();
  const sit=()=>{ride.i=0;ride.dir=o.dir;ride.w=.86;ride.u=-6.88;ride.pose=pose(o,0);settle()};if(!guest)sit();
  return {o,name:'train',eye:1.5,color:'#0a8fd8',acc:1.35,brk:1.35,dwell:10,
   get valid(){return own===me&&ride?.k===k&&(!!guest||ride.i===0)},get yaw(){return ride.pose.yaw},
   label:q=>q.name,at:()=>stations[o.stop]||null,halt:q=>{o.stop=q?q.id:undefined},
   first:()=>(o.dir>0?stations.find(q=>q.s>o.s-.5):[...stations].reverse().find(q=>q.s<o.s+.5))||null,
   after:q=>stations[q.id+o.dir]||null,away:q=>(q.s-o.s)*o.dir,move:m=>{o.s+=m*o.dir},
   limit:m=>cap[clamp(Math.round((o.s+m*o.dir)/STEP),0,n-1)],
   ahead(){if(Operator.swift)return Infinity;let d=Infinity;for(const p of now)if(p.k!==k&&p.dir===o.dir){const g=(p.s-o.s)*o.dir;if(g>0)d=Math.min(d,Math.max(0,g-CARS*CAR-12))}return d},
   turn(){o.dir=-o.dir;o.v=0;cut.clear();sit();P.yaw=ride.pose.yaw},
   release(){
    if(own!==me)return;const t=sinceStart(o),v=timed(k,t,true);own={k,o:null,base:clock-t,ds:v&&v.dir===o.dir&&Math.abs(o.s-v.s)<9?o.s-v.s:0,f:o.stop!==undefined?1:clamp(o.v/Math.max(1,v?.v||1),0,1.6)};
    if(!guest&&ride?.k===k&&!ride.i){ride.w=0;ride.u=-6;settle()}
   }}
 }
 function timed(k,t,every){
  if(t>=line.end)return null;
  let a=0,b=line.length-1;while(a<b){const m=(a+b+1)>>1;if(line[m].t<=t)a=m;else b=m-1}
  const q=line[a],u=t-q.t;if(q.odd&&k%2&&!every)return null;
  const p={k,s:q.s+q.dir*(q.v*u+q.a*u*u/2),v:q.v+q.a*u,dir:q.dir,stop:q.stop,open:0,q:a};
  if(q.stop!==undefined){
   const last=stations.length-1,left=q.stop===last&&q.dir>0||west&&!q.stop&&q.dir<0?1e3:q.dt-u,into=q.stop===last&&q.dir<0||west&&!q.stop&&q.dir>0?1e3:u;
   p.open=clamp((into-1.2)/1.6)*clamp((left-1.2)/1.6);p.left=left
  }
  return p
 }
 const turned=s=>west?2*smooth(0,1,(s-stations[0].s-95)/105)-1:1,side=(p,s)=>p.dir>0?turned(s):shift(s);
 function pose(p,i){
  const c=p.s+p.dir*(2.5-i)*CAR,q=s=>at(s,side(p,s)*half(s)),a=q(c+p.dir*5.5),b=q(c-p.dir*5.5);
  const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2],l=Math.hypot(x,z);
  return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2+FLOOR,z:(a[2]+b[2])/2,yaw:Math.atan2(-x,-z),pitch:Math.atan2(y,l),s:c}
 }
 // Which side of the car, in its own frame, faces the platform.
 function doorSide(p,st){
  const v=Math.sign(side(p,st.s)),toward=st.island?-v:v;return toward*p.dir
 }
 /** A train standing at a station on its way in direction dir: its cars, and the side of the doors. */
 function berth(id,dir){const st=stations[id],p={s:st.s,dir};return {cars:Array.from({length:CARS},(_,i)=>pose(p,i)),sx:doorSide(p,st)}}
 // The car art has working doorways on one side only. Open the other side too.
 function doorways(m,DOORS){
  const g=m.geometry,P=g.attributes.position.array,U=g.attributes.uv.array,p=[],u=[],ix=[];
  const put=(q,w)=>{const k=p.length/3;q.forEach(v=>p.push(...v));w.forEach(v=>u.push(...v));ix.push(k,k+1,k+2,k,k+2,k+3)};
  for(let i=0;i<P.length;i+=12){
   const q=[0,1,2,3].map(k=>[P[i+k*3],P[i+k*3+1],P[i+k*3+2]]),w=[0,1,2,3].map(k=>[U[i/3*2+k*2],U[i/3*2+k*2+1]]);
   const y0=q[0][1],y1=q[2][1],z0=q[0][2],z1=q[1][2];
   if(!(q.every(v=>v[0]>1.4)&&y1-y0>2)){put(q,w);continue}
   const zs=[z0,...DOORS.flatMap(d=>[d-.675,d+.675]),z1].sort((a,b)=>(a-b)*Math.sign(z1-z0)),ys=[y0,-.02,2.13,y1];
   const uv=(z,y)=>{const f=(z-z0)/(z1-z0),h=(y-y0)/(y1-y0);return [w[0][0]+(w[1][0]-w[0][0])*f,w[0][1]+(w[3][1]-w[0][1])*h]};
   for(let a=1;a<zs.length;a++)for(let b=1;b<ys.length;b++){
    if(b===2&&DOORS.some(d=>Math.abs((zs[a]+zs[a-1])/2-d)<.1))continue;
    const c=[[zs[a-1],ys[b-1]],[zs[a],ys[b-1]],[zs[a],ys[b]],[zs[a-1],ys[b]]];
    put(c.map(([z,y])=>[q[0][0],y,z]),c.map(([z,y])=>uv(z,y)))
   }
  }
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.setAttribute('uv',new T.Float32BufferAttribute(u,2));o.setIndex(ix);o.computeVertexNormals();m.geometry=o
 }
 const prototypes=()=>protos??=art('L',DOORS);
 /** Cars cut from the vehicle art, with working doors on both sides: [leading, middle]. */
 function art(id,DOORS){
  ART[id].sides='LR';const l={id,...LMETA[id]};
  return [true,false].map(lead=>{
   const full=buildCarMesh(l,lead),far=new T.Group(),by=new Map();
   full.root.traverse(m=>{if(m.isMesh&&m.material===Fleet.mat(id)&&m.parent===full.root)doorways(m,DOORS)});
   full.root.updateMatrixWorld(true);
   full.root.traverse(m=>{
    if(!m.isMesh)return;m.geometry.userData.shared=true;m.material.userData.own=false;
    if(m.material.transparent&&m.material.opacity<.2)return;
    const u=m.material.uuid;if(!by.has(u))by.set(u,[m.material,[]]);by.get(u)[1].push(m)
   });
   for(const [mat,list] of by.values()){
    const geo=new T.BufferGeometry(),keys=Object.keys(list[0].geometry.attributes),ind=[];let base=0;const data=keys.map(()=>[]);
    for(const m of list){
     const g=m.geometry.clone().applyMatrix4(m.matrixWorld),c=g.attributes.position.count;
     keys.forEach((k,j)=>{for(const v of g.attributes[k].array)data[j].push(v)});
     if(g.index)for(const v of g.index.array)ind.push(v+base);else for(let i=0;i<c;i++)ind.push(i+base);base+=c;g.dispose()
    }
    keys.forEach((k,j)=>geo.setAttribute(k,new T.Float32BufferAttribute(data[j],list[0].geometry.attributes[k].itemSize)));
    geo.setIndex(ind);geo.userData.shared=true;const m=new T.Mesh(geo,mat);m.castShadow=true;far.add(m)
   }
   return {full,far}
  })
 }
 const sets=new Map();
 function consist(k){
  if(sets.has(k))return sets.get(k);
  prototypes();
  const c={grp:new T.Group(),cars:[]};
  for(let i=0;i<CARS;i++){
   const end=i===0||i===CARS-1,car=new T.Group(),turned=i===CARS-1,far=protos[end?0:1].far.clone();
   if(turned)far.rotation.y=Math.PI;
   car.add(far);car.rotation.order='YXZ';c.grp.add(car);c.cars.push({car,far,full:null,end,turned})
  }
  root.add(c.grp);sets.set(k,c);return c
 }
 function detail(q){
  if(q.full)return q.full;
  const p=protos[q.end?0:1].full.root.clone();if(q.turned)p.rotation.y=Math.PI;
  q.doors=[];p.traverse(m=>{if(m.userData.sx)q.doors.push(m)});q.car.add(p);return q.full=p
 }
 let now=[];
 function update(dt,view){
  if(!ready)return;
  clock+=dt;stream(view);tend(dt,view);const lead=own&&state(own.k);
  const old=ride&&{...ride.pose};
  now=[];
  const under=buried(view);
  for(let k=0;k<trains;k++){
   let p=state(k);if(p&&lead&&ride?.k!==k&&meets(p,lead))p=null;if(p&&ride?.k!==k&&blown.get(k)>clock)p=null;const far=p?Math.hypot(...[at(p.s,0)].flatMap(q=>[q[0]-view.x,q[2]-view.z])):Infinity;
   const dark=p&&!kind(p.s),mine=ride&&ride.k===k;
   if(!p||!mine&&(far>720||dark&&!under&&Math.min(Math.abs(p.s-portal[0]),Math.abs(p.s-portal[1]))>110&&!stations.some(q=>q.under&&Math.abs(q.s-p.s)<90&&far<90))){const c=sets.get(k);if(c)c.grp.visible=false;if(!p&&mine)leaveCar();continue}
   const c=consist(k);c.grp.visible=true;p.cars=[];now.push(p);
   const st=p.stop===undefined?null:stations[p.stop],sx=st?doorSide(p,st):0;p.sx=sx;p.st=st;
   c.cars.forEach((q,i)=>{
    const o=pose(p,i);p.cars.push(o);
    q.car.position.set(o.x,o.y,o.z);q.car.rotation.set(o.pitch,o.yaw,0);
    const close=Math.hypot(o.x-view.x,o.z-view.z)<(q.full?.visible?75:60);
    if(close)detail(q);if(q.full)q.full.visible=close;q.far.visible=!close;
    if(close){const e=p.open*p.open*(3-2*p.open);for(const d of q.doors){const u=d.userData,t=u.sx*(q.turned?-1:1)===sx?e:0;d.position.z=u.z0+u.s*t*.62;d.position.x=u.sx*(1.45+t*.07)}}
   })
  }
  if(ride){
   const p=now.find(q=>q.k===ride.k);
   if(!p)leaveCar();
   else{
    // The same train turns round at Frankford: the player keeps their place.
    if(ride.dir!==p.dir){ride.i=CARS-1-ride.i;ride.u=-ride.u;ride.w=-ride.w;ride.dir=p.dir;old.yaw=p.cars[ride.i].yaw;}
    ride.pose=p.cars[ride.i];
    if(p.stop===0&&p.dir<0&&p.open<.98&&p.left<3){leaveCar(p);say('Last stop on this map')}
    else{if(p.open<.6)ride.w=clamp(ride.w,-1.1,1.1);P.yaw+=angle(ride.pose.yaw-old.yaw);settle()}
   }
  }
  inform();
  W.city.visible=!under||!deep(view)
 }
 const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function settle(){
  const o=ride.pose,c=Math.cos(o.yaw),s=Math.sin(o.yaw);
  P.x=o.x+ride.w*c+ride.u*s;P.z=o.z-ride.w*s+ride.u*c;P.y=o.y-Math.sin(o.pitch)*ride.u
 }
 const local=(o,x,z)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw),a=x-o.x,b=z-o.z;return [a*c-b*s,a*s+b*c]};
 const DOORS=[-2,6.2];
 const doorway=(i,u)=>DOORS.some(d=>Math.abs((i===CARS-1?-u:u)-d)<.55);
 function board(x,z){
  // At 69th the westbound arrival unloads and leaves service.
  for(const p of now)if(p.open>.8&&!(p.st?.terminal&&p.dir<0))for(let i=0;i<CARS;i++){
   const o=p.cars[i],[w,u]=local(o,x,z);
   // The track fans out by up to 15 cm alongside the straight island.
   const gap=p.st?.terminal?Math.max(0,half(o.s)-p.st.half):0;
   if(Math.abs(o.y-P.y)<.5&&Math.sign(w)===p.sx&&Math.abs(w)<1.78+gap&&doorway(i,u)){
    ride={k:p.k,i,w,u,dir:p.dir,pose:o};on=true;settle();return true
   }
  }
  return false
 }
 function walkCar(dx,dz){
  const p=now.find(q=>q.k===ride.k),o=ride.pose;if(!p)return false;
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),w=ride.w+dx*c-dz*s,u=ride.u+dx*s+dz*c;
  if(Math.abs(w)>1.12){
   if(!(p.open>.8&&Math.sign(w)===p.sx&&(doorway(ride.i,u)||Math.abs(ride.w)>1.12&&doorway(ride.i,ride.u))))return walkIn(clamp(w,-1.12,1.12),u);
   if(Math.abs(w)>1.75){
    const x=P.x+dx,z=P.z+dz,q=locate(x,z),f=q&&floor(q.s,q.v,P.y);
    if(f&&f.r){ride=null;P.x=x;P.z=z;P.y=f.f;on=true;return true}
    return false
   }
   ride.w=w;settle();return true
  }
  return walkIn(w,u)
 }
 function walkIn(w,u){ride.w=w;ride.u=clamp(u,ride.i===0?-6.9:-7.9,ride.i===CARS-1?6.9:7.9);settle();return true}
 function leaveCar(p){
  // Stand on the platform of the stop, or the nearest one.
  const q=locate(P.x,P.z)||{s:stations[0].s},st=p?.st||stations.reduce((a,b)=>Math.abs(b.s-q.s)<Math.abs(a.s-q.s)?b:a);
  const s=clamp(q.s,st.s-45,st.s+45),g=p&&!st.island?Math.sign(side(p,st.s)):1;ride=null;
  const v=st.island?st.edge-.7:g*(st.edge+.7),r=at(s,v,PLAT);P.x=r[0];P.y=r[1];P.z=r[2];on=true
 }
 /* ---- what the player is told ---- */
 const end=()=>stations[0].name.replace(/ Transit.*/,'');
 let said='',until=0;
 function say(t){said=t;until=clock+6}
 function inform(){
  let t=null;const blue='#0a8fd8';
  if(clock<until)t={title:said};
  else if(ride){
   const p=now.find(q=>q.k===ride.k);
   if(p){
    const to=p.dir>0?'Eastbound to Frankford':'Westbound to '+end(),car=(title,sub)=>t={tag:'L',tone:blue,title,sub:sub?to+', '+sub:to};
    if(p.st){const nx=stations[p.stop+p.dir];car(p.st.name,nx?'next '+nx.name:'last stop')}
    else{const nx=p.dir>0?stations.find(q=>q.s>p.s):[...stations].reverse().find(q=>q.s<p.s);car(nx?'Next stop '+nx.name:'Last stop')}
   }
  }else if(on){
   const q=locate(P.x,P.z),st=q&&near(q.s);
   if(st){t={title:st.name,rows:[1,-1].map(d=>({tag:'L',tone:blue,to:d>0?'Frankford':end(),say:wait(st.id,d)}))}}
  }
  Hud.board('metro-board',t)
 }
 let stops;
 function wait(id,dir){
  if(id===stations.length-1&&dir>0||id===0&&dir<0)return 'ends here';
  const best=left(id,dir);if(best===Infinity)return '';if(best<=0)return 'boarding';
  return best<60?'under 1 min':Math.round(best/60)+' min'
 }
 // Seconds until the next train stands here; 0 or less while one does.
 function left(id,dir){
  stops??=line.filter(q=>q.stop!==undefined);
  const q=stops.find(q=>q.stop===id&&q.dir===dir);let best=Infinity;if(!q)return best;
  for(let k=0;k<trains;k++){
   if(q.odd&&k%2)continue;
   const t=((clock+k*cycle/trains)%cycle+cycle)%cycle;let d=q.t-t;if(d<-q.dt+3)d+=cycle;best=Math.min(best,d)
  }
  return best
 }
 /* ---- for dev mode ---- */
 // Seconds until the next train here, or until the next stop when riding.
 function due(){
  if(ride){for(let t=1;t<600;t++){clock+=t;const p=state(ride.k);clock-=t;if(p?.stop!==undefined&&p.stop!==state(ride.k)?.stop)return t}return null}
  const q=on&&locate(P.x,P.z),st=q&&near(q.s);if(!st)return null;
  const all=[1,-1].filter(d=>!(st.id===stations.length-1&&d>0||st.id===0&&d<0)).map(d=>left(st.id,d));return Math.max(0,Math.min(...all))
 }
 // A train under way, in the open if there is one: where it is, then a place in it.
 function pick(){const a=Array.from({length:trains},(_,k)=>state(k)).filter(p=>p&&p.stop===undefined).sort((a,b)=>b.v-a.v),p=a.find(p=>kind(p.s))||a[0];return p?{k:p.k,...pose(p,2)}:null}
 function aboard(k){const p=state(k);if(!p)return false;ride={k,i:2,w:0,u:0,dir:p.dir,pose:pose(p,2)};on=true;settle();return true}
 /* For js/short-wait.js, as in js/trains.js. */
 function scene(t,r=720){
  const L=[];clock+=t;
  try{for(let k=0;k<trains;k++){const p=ride?.k===k||blown.get(k)>clock?null:state(k);if(!p)continue;const a=at(p.s,side(p,p.s)*half(p.s));if(Math.hypot(a[0]-P.x,a[2]-P.z)>r+CARS*CAR/2)continue;
   L.push({id:k,y:a[1],open:p.open,dark:!kind(p.s),at:[-1,0,1].map(e=>{const b=at(clamp(p.s+e*CARS*CAR/2,0,(n-1)*STEP),0);return [b[0],b[2]]})})}}finally{clock-=t}
  return L
 }
 function rest(){
  const p=ride&&!own?.o?state(ride.k):null;if(!p||p.stop===undefined||!(p.q>=0))return null;const q=line[p.q],t=((own?.k===ride.k?clock-own.base:clock+ride.k*cycle/trains)%cycle+cycle)%cycle;return {since:t-q.t,left:q.t+q.dt-t,stop:true}
 }
 const hurry=t=>{clock+=t};
 /* ---- under the street ---- */
 function buried(v){
  if(ride)return!kind(ride.pose.s);
  const q=locate(v.x,v.z);if(!q||kind(q.s))return false;
  const y=v===P?P.y+1.6:v.y;return y<ground(q.s)-1.2&&Math.abs(q.v)<18
 }
 // Far from any opening to daylight: the streets need not be drawn at all.
 function deep(v){
  const q=locate(v.x,v.z);if(!q)return false;
  if(q.s-portal[0]<260||portal[1]-q.s<260)return false;
  const st=stations.find(t=>t.under&&Math.abs(t.s-q.s)<75);
  return!st||(v===P?P.y+1.6:v.y)<st.low
 }
 function init(){
  root=new T.Group();root.name='El';W.scene.add(root);
  lit=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})
 }
 /* For js/clear-way.js, as in js/trains.js. */
 function remove(p){const i=now.indexOf(p);if(i<0)return;now.splice(i,1);blown.set(p.k,clock+1800);const c=sets.get(p.k);if(c)c.grp.visible=false}
 function way(){
  const p=ride&&state(ride.k);if(!p)return null;
  return {v:p.v||0,at:m=>{const s=p.s+p.dir*(CARS*CAR/2+m);return s<0||s>(n-1)*STEP?null:at(s,side(p,s)*half(s))}}
 }
 function reset(){on=false;ride=null}
 const spot=(i,v,o=0,up=PLAT)=>{const st=stations[i];return at(st.s+o,v??(st.island?0:st.edge+1),up)};
 return {scene,rest,hurry,kind,wheel,berth,way,remove,due,pick,aboard,load,init,footprints,punch,art,states:()=>Array.from({length:trains},(_,k)=>state(k)).filter(Boolean),clip,update,stream,move,owns,reset,spot,at,locate,floor,roomy,rail,half,wait,
  get stations(){return stations},get trains(){return now},get on(){return on},get ride(){return ride},
  get portal(){return portal},get lengths(){return n*STEP},advance:t=>{clock+=t},get root(){return root}}
})();
