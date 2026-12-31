/* Checks the vehicles of js/car-models.js. Serve the repository on 8172, then: node raw/rig/car-models.cjs [models|garage]
   models: the sizes used for stalls and colliders match the shapes, noses point where a yaw says, every model is in the lineup, on the ground and solid.
   garage: cars in a parking deck stand inside their stalls' reach without touching, and what they cost to draw against the old boxes. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const only=process.argv[2],b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errors=[];
 const open=async q=>{const p=await b.newPage({viewport:{width:640,height:400}});p.on('pageerror',e=>errors.push(e.message));await p.route(/fonts\.g/,r=>r.abort());await p.goto(`http://127.0.0.1:${process.env.PORT||8172}/${q}`);
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.getElementById('menu').style.display==='none',null,{timeout:90000});return p};
 const parts={
  async models(){
   const p=await open('?start=cars'),r=await p.evaluate(()=>{
    const wrong=Object.entries(CarModels.STREET).filter(([k,v])=>['L','w','H'].some((q,i)=>Math.abs(Coachwork.shapes.get(k)[q]-v[i+1])>.011)).map(v=>v[0]);
    // headlights are slot 6, tail lights slot 2; the nose looks to -z
    const back=[...new Set(Object.values(MOTORS).filter(m=>!m.animal).map(m=>m.k))].filter(k=>{const m=KIT.m[(MOTORS[Object.keys(MOTORS).find(i=>MOTORS[i].k===k)].ride?'ride_':'car_')+k];const z=s=>{let a=0,n=0;for(let i=0;i<m.nv;i++)if(m.s[i]===s){a+=m.p[i*3+2];n++}return n?a/n:null},f=z(6),t=z(2);return f!==null&&t!==null&&f>t});
    let floating=[],soft=[],n=0;CarModels.show.root.traverse(m=>{if(!m.isInstancedMesh)return;const M=new T3.Matrix4();for(let i=0;i<m.count;i++){n++;m.getMatrixAt(i,M);const [x,y,z]=[12,13,14].map(k=>M.elements[k]);if(Math.abs(y-Rebuild.surface(x,z))>.08)floating.push(m.name);if(!collide({x,y:y+.3,z},.3))soft.push(m.name)}});
    return {wrong,back,floating,soft,shown:n,kinds:new Set(Object.values(MOTORS).filter(m=>!m.animal).map(m=>m.k)).size,fine:!!window.MESHDCARS}});
   console.log(r);assert.deepEqual([r.wrong,r.back,r.floating,r.soft],[[],[],[],[]]);assert.equal(r.shown,r.kinds);assert(r.fine);await p.close()
  },
  async garage(){
   for(const q of ['&nocarmodels','']){const p=await open('?start=parkingdeck'+q);await p.waitForFunction(()=>ParkingDecks.stats.cars>0);
    const r=await p.evaluate(async()=>{const next=()=>new Promise(requestAnimationFrame);for(let i=0;i<6;i++)await next();const cars=[];let hits=0;const o=W.city.getObjectByName('Parking decks');
     o.traverse(m=>{if(!m.isInstancedMesh||!m.visible||!m.name.startsWith('Parked '))return;const k=m.name.slice(7),s=CarModels.STREET[k],M=new T3.Matrix4();if(s)for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const e=M.elements;cars.push([e[12],e[13],e[14],e[0],e[8],s])}});
     // each car's footprint against the others on its level, by separating axes
     for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j],dx=b[0]-a[0],dz=b[2]-a[2];if(Math.abs(a[1]-b[1])>1.5||Math.hypot(dx,dz)>7)continue;
      const R=c=>[[c[3],-c[4],c[5][2]],[c[4],c[3],c[5][1]]],A=R(a),B=R(b);if([...A,...B].every(([x,z])=>Math.abs(dx*x+dz*z)<[...A,...B].reduce((t,[u,v,h])=>t+Math.abs(u*x+v*z)*h,0)))hits++}
     const GL=document.getElementById('gl').getContext('webgl2');let calls=0,tris=0;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=GL[k].bind(GL);GL[k]=(...a)=>{calls++;tris+=(k.startsWith('drawE')?a[1]:a[2])/3*(k==='drawElementsInstanced'?a[4]:k==='drawArraysInstanced'?a[3]:1);return f(...a)}}
     await next();calls=tris=0;const t=performance.now();for(let i=0;i<10;i++)await next();return {cars:ParkingDecks.stats.cars,drawn:cars.length,hits,calls:Math.round(calls/10),triangles:Math.round(tris/10),ms:Math.round((performance.now()-t)/10)}});
    console.log(q?'boxes':'models',r);if(!q){assert(r.drawn>100);assert.equal(r.hits,0)}await p.close()}
  }
 };
 for(const k in parts)if(!only||only===k)await parts[k]();
 assert.deepEqual(errors,[]);console.log('passed');await b.close()
})().catch(e=>{console.error(e.message);process.exit(1)});
