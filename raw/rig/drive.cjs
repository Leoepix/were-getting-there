/* Every city road as a car meets it: what would stop one, throw it or hide it.
     node raw/rig/drive.cjs OUT.json [PORT] [highways|streets] [PART PARTS]
   Goes along each road on up to three lines (middle and near both edges) with
   the game's own movement and collision, over every joint and fork, and lists
     stuck   a wall, barrier, pole, building or ledge in the lane
     step    the surface jumps by more than 0.25 m within 40 cm
     off     the car is more than 0.6 m from the height the road should have
             (highways only): it fell through or drives on something else
   AT="x,z,r ..." only looks near places. Trees are left out (?noparks). */
const {chromium}=require('playwright'),fs=require('fs');
const [,,out='/tmp/drive.json',port=8172,what='highways',part=0,parts=1]=process.argv;
const AT=(process.env.AT||'').split(' ').filter(Boolean).map(q=>q.split(',').map(Number));
const highways=async id=>{
 const i=Math.floor((id+2048)/4096),j=id-i*4096,near=[];
 await Rebuild.eye([i*128+64,60,j*128+64],[i*128+64,0,j*128+63]);
 for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)near.push(...(Survey.data.tiles[tkey(u,v)]?.transit?.way||[]));
 const P=Game.P,R=[],starts=new Map(),key=p=>p.map(v=>v.toFixed(1)).join();
 for(const s of near){const k=key(s[0]);if(!starts.has(k))starts.set(k,[]);starts.get(k).push(s)}
 const edge=(s,e)=>{if(s[8]){const q=s[8][e];return[[q[0],q[1]],[q[2],q[3]]]}const d=[s[1][0]-s[0][0],s[1][2]-s[0][2]],l=Math.hypot(...d)||1,h=s[2]/2,p=s[e];return[[p[0]+d[1]/l*h,p[2]-d[0]/l*h],[p[0]-d[1]/l*h,p[2]+d[0]/l*h]]};
 const point=(s,e,f)=>{const [a,b]=edge(s,e),l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.min(.5,1.5/l),t=f<0?m:f>0?1-m:.5;return[a[0]+(b[0]-a[0])*t,s[e][1],a[1]+(b[1]-a[1])*t]};
 let n=0;
 for(const s of near){
  const m=[(s[0][0]+s[1][0])/2,(s[0][2]+s[1][2])/2];if(Math.floor(m[0]/128)!==i||Math.floor(m[1]/128)!==j)continue;
  for(const q of starts.get(key(s[1]))||[null])for(const f of s[2]>6?[-1,0,1]:[0]){
   const A=point(s,0,f),B=point(s,1,f),L=[A,B];if(q){const C=point(q,0,f),D=point(q,1,f);if(Math.hypot(C[0]-B[0],C[2]-B[2])>1.6)continue;L.push(D)}
   n++;Metro.reset();Stations.reset();Trains.reset();
   const y0=HighwayPhase.floor(A[0],A[2],A[1]+.075,.8)??Rebuild.sample(A[0],A[2]);Object.assign(P,{x:A[0],z:A[2],y:y0});let bad=null;
   // the first step may be out of a corner: try a little further on
   for(let k=1;k<L.length&&!bad;k++){const a=L[k-1],b=L[k],len=Math.hypot(b[0]-P.x,b[2]-P.z),N=Math.max(1,Math.ceil(len/.4)),dx=(b[0]-P.x)/N,dz=(b[2]-P.z)/N;
    for(let c=0;c<N;c++){const y=P.y,go=Rebuild.move(dx,dz),want=a[1]+(b[1]-a[1])*(c+1)/N+.075;
     if(!go){bad=['stuck',0];break}
     if(Math.abs(P.y-y)>.25&&k+c>1){bad=['step',+(P.y-y).toFixed(2)];break}
     if(Math.abs(P.y-want)>.6&&k+c>2){bad=['off',+(P.y-want).toFixed(2)];break}}}
   if(bad)R.push([...bad,+P.x.toFixed(1),+P.y.toFixed(1),+P.z.toFixed(1),s[5],s[7]||'deck',f])
  }
 }
 return [n,R]
};
const streets=async id=>{
 const i=Math.floor((id+2048)/4096),j=id-i*4096,D=(await Rebuild.eye([i*128+64,60,j*128+64],[i*128+64,0,j*128+63]),Survey.data.tiles[tkey(i,j)]);if(!D)return[0,[]];
 const P=Game.P,R=[],decks=D.transit?.way||[];let n=0;
 for(const [cls,pts,,kind] of D.s){
  if(cls>9||/^(TRL|EXPY|RAMP|PED|WALK|STEP)/.test(kind||''))continue;
  const on=(x,z)=>{for(const q of decks){const [a,b]=q,dx=b[0]-a[0],dz=b[2]-a[2],L=dx*dx+dz*dz||1,f=((x-a[0])*dx+(z-a[2])*dz)/L;if(f>=0&&f<=1&&Math.hypot(a[0]+dx*f-x,a[2]+dz*f-z)<3&&!/motorway|trunk/.test(q[5]))return a[1]+(b[1]-a[1])*f+.075}return null};
  let fresh=true;
  for(let k=1;k<pts.length;k++){const [x,z]=pts[k-1],[X,Z]=pts[k],L=Math.hypot(X-x,Z-z);if(L<1)continue;const N=Math.ceil(L/.4),dx=(X-x)/N,dz=(Z-z)/N;
   for(let c=0;c<N;c++){
    if(fresh){const u=x+dx*c,v=z+dz*c,h=on(u,v);Metro.reset();Stations.reset();Trains.reset();Object.assign(P,{x:u,z:v,y:(h!=null?HighwayPhase.floor(u,v,h,.8):null)??Rebuild.sample(u,v)});fresh=false}
    const y=P.y;n++;if(!Rebuild.move(x+dx*(c+1)-P.x,z+dz*(c+1)-P.z)){R.push(['stuck',0,+P.x.toFixed(1),+P.y.toFixed(1),+P.z.toFixed(1),kind,cls]);c+=10;fresh=true;continue}
    if(Math.abs(P.y-y)>.25)R.push(['step',+(P.y-y).toFixed(2),+P.x.toFixed(1),+P.y.toFixed(1),+P.z.toFixed(1),kind,cls])}}
 }
 return [n,R]
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),t0=Date.now();let p;
 const fresh=async()=>{if(p)await p.close();p=await b.newPage({viewport:{width:160,height:100}});p.on('pageerror',e=>console.log('ERR',e.message));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.goto(`http://127.0.0.1:${port}/?noparks`);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:150000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0})};
 const zlib=require('zlib'),path=require('path'),root=path.join(__dirname,'../../map'),read=f=>JSON.parse(zlib.inflateRawSync(fs.readFileSync(f)));
 let ids=[];const dir=what==='streets'?root:path.join(root,'transit');
 for(const f of fs.readdirSync(dir).filter(f=>/^-?\d+_-?\d+\.bin$/.test(f)))for(const [k,t] of Object.entries(read(path.join(dir,f))))if(what==='streets'?t.s?.length:t.way?.length)ids.push(+k);
 const at=id=>{const i=Math.floor((id+2048)/4096);return[i,id-i*4096]};
 if(AT.length)ids=ids.filter(id=>{const [i,j]=at(id);return AT.some(([x,z,r])=>Math.hypot(i*128+64-x,j*128+64-z)<r+90)});
 // neighbours one after another, so little has to be loaded
 ids.sort((a,b)=>{const p=at(a),q=at(b),u=p[0]>>2,v=q[0]>>2;return u-v||(u&1?q[1]-p[1]:p[1]-q[1])||p[0]-q[0]});
 const size=Math.ceil(ids.length/parts);ids=ids.slice(part*size,part*size+size);
 const all=[];let n=0,k=0;
 for(const id of ids){if(k++%120===0)await fresh();
  try{const [m,R]=await p.evaluate(what==='streets'?streets:highways,id);n+=m;all.push(...R.map(r=>[id,...r]))}catch(e){console.log('failed',at(id).join(),e.message.slice(0,90));await fresh()}
  if(k%20===0)fs.writeFileSync(out,JSON.stringify(all))}
 fs.writeFileSync(out,JSON.stringify(all));
 const c={};for(const r of all)c[r[1]]=(c[r[1]]||0)+1;console.log(ids.length,'tiles',n,'runs',JSON.stringify(c),((Date.now()-t0)/1000).toFixed(0)+' s');await b.close()
})().catch(e=>{console.log(e.message);process.exit(1)});
