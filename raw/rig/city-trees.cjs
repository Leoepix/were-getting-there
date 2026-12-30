/* What stands under and over every trunk within a tile of some places: only ground is right.
   Serve the repository on 8172 first: node raw/rig/city-trees.cjs [x,z ...] */
const {chromium}=require('playwright');let [,,...a]=process.argv;if(!a.length)a=['-600,300','1950,-300','9297,-10239','765,-4590','-5050,181','-4741,-763','5900,-8000','-1500,3000','-4100,-2300'];let all=0,wrong=0;
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
const run=async L=>{const p=await b.newPage({viewport:{width:160,height:100}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
await p.goto(`http://127.0.0.1:8172/`);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:60000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
for(const s of L){const o=await p.evaluate(async([x,z])=>{const P={x,y:0,z};await Geography.near(x,z);await Rebuild.eye([x,Rebuild.surface(x,z)+30,z],[x+1,0,z]);const l0=CityTrees.stats.listed,d0=CityTrees.stats.dropped;
 for(let n=0;n<200&&!CityTrees.ready(Math.floor(x/128),Math.floor(z/128));n++)await new Promise(r=>setTimeout(r,10));
 await new Promise(r=>setTimeout(r,300));const t=performance.now();SuburbTrees.update(Rebuild.tiles,P,true);const ms=performance.now()-t;
 const T=T3,L=[],C={},bad=[];W.scene.updateMatrixWorld();W.scene.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position&&!/^Tree|pits|crown|Sky|canopy/i.test(o.name)){o.geometry.boundingSphere||o.geometry.computeBoundingSphere();L.push(o)}});
 const r=new T.Raycaster(),i=Math.floor(x/128),j=Math.floor(z/128);r.camera=W.cam;let n=0;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of SuburbTrees.list(i+a,j+b)){const y=Rebuild.surface(q[1],q[2]);n++;r.set(new T.Vector3(q[1],y+50,q[2]),new T.Vector3(0,-1,0));r.far=52;const h=r.intersectObjects(L,false)[0];if(!h){C.none=(C.none||0)+1;continue}
  const up=h.point.y-y>.6,k=(up?'ABOVE ':'')+(h.object.name||h.object.parent?.name||'#'+h.object.material?.color?.getHexString?.());C[k]=(C[k]||0)+1;if((up||/Street surface|bridge|Rail/i.test(k))&&bad.length<9)bad.push([k,Math.round(q[1]),Math.round(q[2]),+(h.point.y-y).toFixed(1)])}
 return {n,dropped:CityTrees.stats.dropped-d0,listed:CityTrees.stats.listed-l0,ms:Math.round(ms),C,bad}},s.split(',').map(Number));all+=o.n;wrong+=o.n-(o.C.Street||0);console.log(s,JSON.stringify(o))}};
const k=Math.ceil(a.length/3);await Promise.all([0,1,2].map(i=>a.slice(i*k,i*k+k)).filter(l=>l.length).map(run));
console.log(wrong,'of',all,'trees do not stand clear on the ground');if(!all||wrong/all>.01)process.exitCode=1;await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
