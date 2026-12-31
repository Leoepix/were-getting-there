/* One line down the middle of every city street: how high is what a car drives on?
     node raw/rig/heights.cjs OUT.json [PORT] [PART PARTS]
   Reads the surface every 2 m and lists each place where it changes by more
   than 1 m within 4 m (25%, more than any real hill here). Much faster than
   drive.cjs, which moves a car; use that one on the places this lists.
   AT="x,z,r ..." only looks near places. */
const {chromium}=require('playwright'),fs=require('fs');
const [,,out='/tmp/heights.json',port=8172,part=0,parts=1]=process.argv,what='streets';
const AT=(process.env.AT||'').split(' ').filter(Boolean).map(q=>q.split(',').map(Number));
const look=async ids=>{
 const at=id=>{const i=Math.floor((id+2048)/4096);return[i,id-i*4096]},c=ids.map(at),mid=k=>Math.floor((Math.min(...c.map(v=>v[k]))+Math.max(...c.map(v=>v[k])))/2)*128+64;
 await Rebuild.eye([mid(0),60,mid(1)],[mid(0),0,mid(1)-1]);
 const R=[];let n=0;
 for(const [i,j] of c){
  const D=Survey.data.tiles[tkey(i,j)];if(!D)continue;const decks=D.transit?.way||[];
  for(const [cls,pts,name,kind] of D.s){
   if(cls>9||/^(TRL|EXPY|RAMP|PED|WALK|STEP)/.test(kind||''))continue;
   const on=(x,z)=>{for(const q of decks){const [a,b]=q,dx=b[0]-a[0],dz=b[2]-a[2],L=dx*dx+dz*dz||1,f=((x-a[0])*dx+(z-a[2])*dz)/L;if(f>=0&&f<=1&&Math.hypot(a[0]+dx*f-x,a[2]+dz*f-z)<3&&!/motorway|trunk/.test(q[5]))return a[1]+(b[1]-a[1])*f+.075}return null};
   let y=null,run=[];
   for(let k=1;k<pts.length;k++){const [x,z]=pts[k-1],[X,Z]=pts[k],L=Math.hypot(X-x,Z-z),N=Math.max(1,Math.round(L/2));
    for(let c=0;c<=N;c++){if(!c&&k>1)continue;
     const u=x+(X-x)*c/N,v=z+(Z-z)*c/N;if(Math.floor(u/128)!==i||Math.floor(v/128)!==j){y=null;run=[];continue}
     const g=Rebuild.sample(u,v),d=on(u,v);n++;
     // the deck a car is on already, or the one this street has here
     const deck=y=>{for(const e of [0,.4,-.4,.8,-.8,1.2,-1.2]){const f=East.floor(u,v,y+e)??West.floor(u,v,y+e)??HighwayPhase.floor(u,v,y+e);if(f!=null)return f}return null};
     let f=y!=null?deck(y):null;if(f==null&&d!=null)f=deck(d);
     if(f==null&&y==null&&(g==null||g<1))f=deck(6)??deck(10); // a run that starts out on a river bridge
     // ground that stands a little above a deck is what the car meets
     y=f==null?g:g!=null&&g>f&&g<f+3?g:f;if(y==null){run=[];continue}
     run.push(y);const o=run[run.length-3]??run[0];
     if(Math.abs(y-o)>1)R.push([+(y-o).toFixed(2),+u.toFixed(1),+y.toFixed(1),+v.toFixed(1),name,kind,cls,f==null?'ground':'deck'])}}
  }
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
 const all=[],G=new Map();let n=0,k=0;
 for(const id of ids){const [i,j]=at(id),q=(i>>2)+','+(j>>2);if(!G.has(q))G.set(q,[]);G.get(q).push(id)}
 for(const g of G.values()){if(k++%12===0)await fresh();
  try{const [m,R]=await p.evaluate(look,g);n+=m;all.push(...R)}catch(e){console.log('failed',at(g[0]).join(),e.message.slice(0,90));await fresh()}
  fs.writeFileSync(out,JSON.stringify(all));if(k%10===0)console.log(k+'/'+G.size,n,all.length,((Date.now()-t0)/1000).toFixed(0)+' s')}
 console.log('done',ids.length,'tiles',n,'heights',all.length,'jumps',((Date.now()-t0)/1000).toFixed(0)+' s');await b.close()
})().catch(e=>{console.log(e.message);process.exit(1)});
