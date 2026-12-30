# Small test tools used for the last fixes

Part of the [handover](handover.md). These are not in `raw/rig`. Save each one outside the repository, and run it with Playwright installed while the game is running. `PORT` is 8172 for `play.py`.

| Tool | Use |
| --- | --- |
| `view.cjs PORT out.png x,y,z,yaw,pitch ...` | Screenshots from exact cameras; repeat the pair for more |
| `walk.cjs PORT "name\|y\|x,z x,z ..." ...` | Walks a path with the game's own movement. Start `y` within half a meter of the ground |
| `probe.cjs PORT x,z ...` | Names every mesh under a point, with its height |
| `h.cjs PORT x0 z0 x1 z1` | Ground heights in a box, every 4 m. Use multiples of 4 |
| `segs.cjs PORT x0 z0 x1 z1` | Track pieces in a box: kind, line type, both ends, room to each side |
| `clip2.cjs` | Clearance check that reloads its page every 10 cells. `AT="x,z x,z"` checks only the cells near those points, `PART=0/12` one part |

`clip2.cjs` started as an older copy of `raw/rig/railclip.cjs`. The newer original also handles trains that turn back and trolleys riding on the street. For the citywide scan, copy the reload and `AT` parts into `railclip.cjs` rather than using this file alone.

## view.cjs

```js
// node view.cjs PORT OUT.png x,y,z,yaw,pitch [OUT2.png cam2 ...]
const {chromium}=require('playwright');const [,,port,...a]=process.argv;
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
for(let i=0;i<a.length;i+=2){await p.goto(`http://127.0.0.1:${port}/?cam=${a[i+1]}`);await p.waitForFunction(()=>typeof Rebuild!=='undefined'&&Rebuild.mode()==='freecam',null,{timeout:120000});await p.waitForTimeout(6000);await p.screenshot({path:a[i],timeout:90000})}
await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
```

## walk.cjs

```js
// node walk.cjs PORT "name|y0|x,z x,z ..." ... : walk a path with the game's own movement
const {chromium}=require('playwright');const [,,port,...a]=process.argv;
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:320,height:200}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
await p.goto(`http://127.0.0.1:${port}/`);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:120000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
for(const s of a){const [n,y,w]=s.split('|');console.log(n,JSON.stringify(await p.evaluate(async([y,w])=>{const P=Game.P;await Geography.near(...w[0]);await Rebuild.start(-1,['w',w[0][0],w[0][1],0,0,y]);const Y=[+P.y.toFixed(2)];let jump=0;
for(const [x,z] of w.slice(1)){const dx=x-P.x,dz=z-P.z,k=Math.ceil(Math.hypot(dx,dz)/.2);for(let i=0;i<k;i++){const o=P.y;if(!Rebuild.move(dx/k,dz/k))return ['stuck',+P.x.toFixed(1),+P.y.toFixed(2),+P.z.toFixed(1),...Y];jump=Math.max(jump,Math.abs(P.y-o))}Y.push(+P.y.toFixed(2))}return ['ok','largest step '+jump.toFixed(2),...Y]},[+y,w.split(' ').map(q=>q.split(',').map(Number))])))}
await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
```

## probe.cjs

```js
// node probe.cjs PORT x,z [x,z ...]  : what lies under a point, from above
const {chromium}=require('playwright');const [,,port,...a]=process.argv;
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:320,height:200}});
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
const [x,z]=a[0].split(',').map(Number);await p.goto(`http://127.0.0.1:${port}/?cam=${x},60,${z},0,-1.5`);await p.waitForFunction(()=>typeof Rebuild!=='undefined'&&Rebuild.mode()==='freecam',null,{timeout:120000});await p.waitForTimeout(5000);
for(const q of a)console.log(q,JSON.stringify(await p.evaluate(([x,z])=>{const T=T3,r=new T.Raycaster(),L=[];W.scene.updateMatrixWorld();W.scene.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position){o.geometry.boundingSphere||o.geometry.computeBoundingSphere();L.push(o)}});
r.set(new T.Vector3(x,48,z),new T.Vector3(0,-1,0));r.camera=W.cam;return r.intersectObjects(L,false).filter(h=>h.point.y>-5).slice(0,8).map(h=>[+h.point.y.toFixed(3),h.object.name||h.object.parent?.name])},q.split(',').map(Number))));
await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
```

## h.cjs

```js
const {chromium}=require('playwright');const [,,port,x0,z0,x1,z1]=process.argv;
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:320,height:200}});
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
await p.goto(`http://127.0.0.1:${port}/?cam=${(+x0+ +x1)/2},60,${(+z0+ +z1)/2},0,-1.5`);await p.waitForFunction(()=>typeof Rebuild!=='undefined'&&Rebuild.mode()==='freecam',null,{timeout:120000});await p.waitForTimeout(4000);
console.log((await p.evaluate(([x0,z0,x1,z1])=>{const o=['z\\x '+Array.from({length:(x1-x0)/4+1},(_,i)=>String(x0+i*4).padStart(6)).join('')];for(let z=z0;z<=z1;z+=4)o.push(String(z).padStart(6)+Array.from({length:(x1-x0)/4+1},(_,i)=>(Rebuild.sample(x0+i*4+.001,z+.001)??0).toFixed(1).padStart(6)).join(''));return o},[x0,z0,x1,z1].map(Number))).join('\n'));
await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
```

## segs.cjs

```js
const {chromium}=require('playwright');const [,,port,x0,z0,x1,z1]=process.argv;
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:320,height:200}});
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
await p.goto(`http://127.0.0.1:${port}/?cam=${(+x0+ +x1)/2},60,${(+z0+ +z1)/2},0,-1.5`);await p.waitForFunction(()=>typeof Rebuild!=='undefined'&&Rebuild.mode()==='freecam',null,{timeout:120000});await p.waitForTimeout(4000);
console.log((await p.evaluate(([x0,z0,x1,z1])=>{const o=[];for(const [k,v] of Rails.open)for(const q of v){const x=(q.a[0]+q.b[0])/2,z=(q.a[2]+q.b[2])/2;if(x>x0&&x<x1&&z>z0&&z<z1)o.push(JSON.stringify([q.kind,q.m,q.a.map(v=>+v.toFixed(1)),q.b.map(v=>+v.toFixed(1)),+(q.L||0).toFixed(1),+(q.R||0).toFixed(1),+q.na?.[0]?.toFixed(2),+q.na?.[1]?.toFixed(2)]))}return o},[x0,z0,x1,z1].map(Number))).join('\n'));
await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
```

## clip2.cjs

```js
/* Does anything drawn stand in the way of a train? Looks along every track the
   services use, a stretch at a time, with rays through the space a car fills.
   Serve the repository on 8172 first. PART=0/4 checks a quarter. */
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  let p;const boot=async()=>{if(p)await p.close();p=await b.newPage({viewport:{width:160,height:100}});p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
  await p.goto('http://127.0.0.1:8172/');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});
  };await boot();
  const [part,of]=(process.env.PART||'0/1').split('/').map(Number);
  const cells=()=>p.evaluate(()=>{
   // Unique places along all plans, 8 m apart, in blocks of 256 m.
   const cells=new Map(),seen=new Set();
   for(const q of Trains.plans){const o={r:0,s:0};for(let r=0;r<q.runs.length;r++){const L=q.runs[r].L;for(let s=20;s<L-20;s+=8){const c=Trains.pose(q,{r,s},0),k=[c.x,c.y,c.z].map(v=>Math.round(v/5)).join();if(seen.has(k))continue;seen.add(k);const j=Math.floor(c.x/256)+','+Math.floor(c.z/256);if(!cells.has(j))cells.set(j,[]);cells.get(j).push({x:c.x,y:c.y,z:c.z,yaw:c.yaw,id:q.id,w:q.spec.W/2,h:2.55})}}}
   window.__cells=[...cells.values()];return __cells.length});const n=await cells();
  let hits=0,pts=0;
  const at=(process.env.AT||'').split(' ').filter(Boolean).map(q=>q.split(',').map(Number));let ids=[];for(let i=part;i<n;i+=of)ids.push(i);if(at.length)ids=await p.evaluate(w=>__cells.map((c,i)=>w.some(([x,z])=>c.some(q=>Math.hypot(q.x-x,q.z-z)<6))?i:-1).filter(i=>i>=0),at);console.log('cells',ids.length,'of',n);let done=0;for(const i of ids){if(done&&done%10===0){await boot();await cells()}
   const r=await p.evaluate(async i=>{
    const C=__cells[i],m=C[C.length>>1];await Rebuild.eye([m.x,m.y+30,m.z],[m.x+1,m.y,m.z+1]);Stations.stream(m,true);Rails.stream?.(m,true);
    const T=T3,ray=new T.Raycaster(),list=[],out=[];
    W.scene.updateMatrixWorld();W.scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry.attributes.position||o.material?.depthWrite===false)return;for(let q=o;q;q=q.parent)if(/^(Railway|Trains?|Train car|Sky)/.test(q.name||''))return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();list.push(o)});
    for(const c of C){
     const co=Math.cos(c.yaw),si=Math.sin(c.yaw);let bad=null;
     for(const u of[-c.w+.1,0,c.w-.1]){
      const a=new T.Vector3(c.x+u*co,c.y+.25,c.z-u*si);ray.set(a,new T.Vector3(0,1,0));ray.near=0;ray.far=c.h-.25;ray.camera=W.cam;
      const h=ray.intersectObjects(list,false)[0];if(h){bad=[+(h.distance+.25).toFixed(2),h.object.name||h.object.parent?.name||h.object.material?.name||'#'+(h.object.material?.color?.getHexString?.()??''),u>0?'right':u<0?'left':'middle'];break}
     }
     if(!bad)for(const [u,y] of[[-c.w+.12,.4],[c.w-.12,.4],[0,1.9]]){
      const a=new T.Vector3(c.x+u*co+si*4,c.y+y,c.z-u*si+co*4);ray.set(a,new T.Vector3(-si,0,-co));ray.near=0;ray.far=8;const h=ray.intersectObjects(list,false)[0];
      if(h){bad=['across',h.object.name||h.object.parent?.name||h.object.material?.name||'#'+(h.object.material?.color?.getHexString?.()??''),y];break}
     }
     if(bad)out.push([c.id,Math.round(c.x),+c.y.toFixed(1),Math.round(c.z),...bad])
    }
    return {n:C.length,out}
   },i);
   pts+=r.n;done++;hits+=r.out.length;for(const o of r.out)console.log(o.join(' '))
  }
  console.log('looked at',pts,'places,',hits,'blocked')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
```

