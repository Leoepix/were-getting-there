/* Walks and weighs both parks. Serve the repository on 8172 first (play.py).
   Checks: nothing throws, trails and paths can be walked end to end, trees
   and walls are solid, builds stay in their time slice, leaving frees memory. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const park=JSON.parse(require('zlib').gunzipSync(require('fs').readFileSync(__dirname+'/../parks/parks.json.gz'))).find(p=>p.name==='Rittenhouse Square');
const ways=park.lines.filter(d=>['footway','path'].includes(d.k)).map(d=>d.p);
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:320,height:200}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&!/ERR_/.test(e.text()))errors.push(e.text().slice(0,300))});
  await p.route(/fonts\.g/,r=>r.abort());await p.goto('http://127.0.0.1:8172/?nocitytrees');
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.getElementById('menu').style.display==='none',null,{timeout:50000});
  const r=await p.evaluate(async ways=>{
   window.requestAnimationFrame=()=>0;const out={slow:[]},P=Game.P,wait=()=>new Promise(r=>setTimeout(r));
   const come=async(x,z)=>{await Geography.near(x,z);await Rebuild.start(0,['t',x,z,0,0]);let n=0,quiet=0,worst=0;for(;n<4000&&quiet<30;n++){const t=performance.now();Parks.update(P,false);worst=Math.max(worst,performance.now()-t);quiet=Parks.idle()?quiet+1:0;if(n%8===0)await wait()}return {frames:n,worstMs:+worst.toFixed(1)}};
   const walk=(pts,step=.12)=>{let stuck=0,len=0,far=0;for(const [x,z] of pts){let d=Math.hypot(x-P.x,z-P.z),n=0;while(d>.35&&n++<400){const k=Math.min(step,d)/d;const a=P.x,c=P.z;Rebuild.move((x-P.x)*k,(z-P.z)*k);len+=Math.hypot(P.x-a,P.z-c);const e=Math.hypot(x-P.x,z-P.z);if(e>d-.004){stuck++;P.x=x;P.z=z;P.y=Parks.floor(x,z,P.y)??Rebuild.surface(x,z);break}d=e}far=Math.max(far,d)}return {metres:Math.round(len),stuck}};
   const load=()=>{const q={};let tri=0,draw=0;const fr=new T3.Frustum().setFromProjectionMatrix(new T3.Matrix4().multiplyMatrices(W.cam.projectionMatrix,W.cam.matrixWorldInverse));W.scene.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry.attributes.position)return;for(let a=o.parent;a;a=a.parent)if(!a.visible)return;if(o.isInstancedMesh?!o.count:o.frustumCulled&&!fr.intersectsObject(o))return;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);draw++});return {draws:draw,triangles:Math.round(tri)}};
   const time=()=>{const px=new Uint8Array(4),gl=W.r.getContext(),t=performance.now();for(let k=0;k<3;k++){updateShadow(W.cam.position);renderFrame();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}return Math.round((performance.now()-t)/3)};
   const look=yaw=>{W.cam.position.set(P.x,P.y+1.7,P.z);W.cam.rotation.set(0,yaw,0,'YXZ');W.cam.updateMatrixWorld()};
   const cost=yaw=>{look(yaw);renderFrame();const a={...load(),ms:time()};const hid=[];W.scene.traverse(o=>{if(o.visible&&(o.name==='Plants'||o.name==='Wissahickon'||o.name==='Rittenhouse Square'||o.name==='Woods')){o.visible=false;hid.push(o)}});const c={...load(),ms:time()};hid.forEach(o=>o.visible=true);return {with:a,without:c}};
   out.rittenhouse=await come(-745,365);out.rittenhouse.cost=cost(-.9);out.rittenhouse.trees=Parks.stats.trees+Parks.stats.light;
   out.rittenhouse.walk={metres:0,stuck:0,at:[]};for(const l of ways){await Rebuild.start(0,['t',...l[0],0,0]);for(const q of l){const w=walk([q]);out.rittenhouse.walk.metres+=w.metres;out.rittenhouse.walk.stuck+=w.stuck;if(w.stuck)out.rittenhouse.walk.at.push(q)}}
   { // a wall and a tree must stop you
    const D=Parks.parks.get('rittenhouse').data,t=D.plants.find(t=>t[0]==='oak');await Rebuild.start(0,['t',t[1]-3,t[2],0,0]);for(let i=0;i<60;i++)Rebuild.move(.1,0);out.tree=+(P.x-t[1]).toFixed(2)}
   out.inn=await come(-4633,-11290);out.inn.cost=cost(.4);out.inn.trees=Parks.stats.trees+Parks.stats.light;
   const T=Wild.data.trails,D=T.filter(t=>t[1]===0).map(t=>t[2]);
   out.drive={metres:0,stuck:0};
   for(const l of D){await come(...l[0]);for(let i=0;i<l.length;i++){if(i%12===0){await Geography.near(P.x,P.z);for(let k=0;k<60;k++)Parks.update(P,true);Rebuild.streamTest(P)}const w=walk([l[i]]);out.drive.metres+=w.metres;out.drive.stuck+=w.stuck}}
   // bare ground on the drive: look straight down at three points across it
   out.gaps={looked:0,bare:0,at:[]};
   { const ray=new T3.Raycaster(),down=new T3.Vector3(0,-1,0),step=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.8));return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,-(b[1]-a[1]),b[0]-a[0]])};
    for(const l of D){let here='';for(let i=1;i<l.length;i++)for(const [x,z,u,v] of step(l[i-1],l[i])){
     const edge=Math.min(...[x,z].map(q=>{const m=((q%128)+128)%128;return Math.min(m,128-m)}));if(edge>4||x<-5375||x>-3713||z<-12031||z>-10241)continue; // the seams between tiles
     const k=Math.round(x/128)+'_'+Math.round(z/128);if(k!==here){here=k;await come(x,z)}
     const road=[];W.scene.traverse(o=>{if(o.isMesh&&o.name.startsWith('Forbidden Drive'))road.push(o)});const h=Math.hypot(u,v)||1;
     for(const o of [-1,0,1]){const a=x+u/h*o,b=z+v/h*o;ray.set(new T3.Vector3(a,Rebuild.surface(a,b)+3,b),down);out.gaps.looked++;if(!ray.intersectObjects(road,false).length){out.gaps.bare++;if(out.gaps.at.length<8)out.gaps.at.push([+a.toFixed(1),+b.toFixed(1)])}}
    }}}
   out.trails={metres:0,stuck:0,at:[]};let n=0;
   for(const t of T){if(t[1]!==1||t[2].length<6||n++%5)continue;const l=t[2];await come(...l[0]);for(const q of l){const w=walk([q]);out.trails.metres+=w.metres;out.trails.stuck+=w.stuck;if(w.stuck&&out.trails.at.length<12)out.trails.at.push(q)}if(out.trails.metres>2500)break}
   out.pool=await come(-4316,-10950);out.pool.cost=cost(-.15);
   out.worst=+Parks.stats.worst.toFixed(1);
   const cols=()=>new Set([...COL.values()].flat().filter(o=>o.tag==='park'&&o.x<-1792&&o.z<-6784)) /* the Wissahickon's own */.size;out.colliders=cols();await come(1000,300);for(let k=0;k<50;k++)Parks.update(P,false);out.after={colliders:cols(),woods:Parks.woods.size,chunks:Wild.chunks.size};
   return out},ways);
  console.log(JSON.stringify(r,null,1),errors);
  assert.equal(errors.length,0);assert(r.tree<-.3,'a tree must be solid');assert.equal(r.rittenhouse.walk.stuck,0);assert(r.drive.stuck<=2,'the drive is blocked');assert(r.gaps.looked>50);assert.equal(r.gaps.bare,0,'ground shows through the drive');assert(r.trails.stuck/r.trails.metres<.01,'trails are blocked');assert.equal(r.after.colliders,0);assert(r.worst<40,'a slice took too long')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
