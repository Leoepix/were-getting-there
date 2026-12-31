/* Looks at the buses of js/buscars.js on Walnut Street. Serve the repo, then: node raw/rig/buscars.cjs [port] [folder for pictures] [only these, by name]
   Counts triangles and draw calls, walks the floors, and with a folder takes the pictures. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),port=process.argv[2]||8172,dir=process.argv[3],only=process.argv[4]&&new RegExp(process.argv[4]);
// name, kind, eye and target in the bus's own metres, what to do first
const SHOTS=[
 ['f40-front','F40',[4.5,1.9,-14],[0,1.4,-5],{}],['f40-right','F40',[11,1.7,-3.5],[0,1.5,-3.5],{}],['f40-left','F40',[-11,1.7,-3.5],[0,1.5,-3.5],{}],['f40-rear','F40',[-3.5,1.9,9],[0,1.4,0],{brake:1,left:1}],
 ['f40-open','F40',[4.2,1.6,-11],[1,1.3,-6],{open:1,kneel:1,steer:.4}],['f40-half','F40',[4.4,1.6,-2.2],[1,1.3,-2.2],{open:.4}],['f40-in','F40',[0,1.96,-6.6],[0,1.5,1],{}],['f40-in2','F40',[0,2.37,1.8],[0,1.5,-7],{open:1}],['f40-cab','F40',[.35,1.96,-7],[-.5,1.4,-9.4],{}],
 ['f40-corner','F40',[3,2.4,-11.5],[1.2,2.2,-9],{}],['f40-corner2','F40',[-3,2.4,-11.5],[-1.2,2,-9],{}],['f40-arch','F40',[3,1,.4],[1.2,.7,0],{}],
 ['f40-far','F40',[3.5,2,-66],[0,1.5,-3],{far:1,fov:7}],['f40-night','F40',[6,1.8,-14],[0,1.4,-4],{night:1}],['f40-farnight','F40',[3.5,2,-66],[0,1.5,-3],{far:1,night:1,fov:7}],
 ['f60-bent','F60',[15,5,-1],[0,1.2,1.5],{bend:40}],['f60-bent2','F60',[-10,7,4],[0,1.2,2],{bend:40}],['f60-right','F60',[15,1.7,1],[0,1.5,1],{}],['f60-left','F60',[-15,1.7,1],[0,1.5,1],{}],['f60-in','F60',[0,1.96,-4.5],[0,1.5,6],{}],['f60-inbent','F60',[0,1.96,-1],[0,1.5,3.5],{bend:30}],['f60-far','F60',[8,4,-60],[-1,1.5,1],{far:1,bend:-40,fov:14}],
 ['e40-right','E40',[12,2.4,-1],[0,2.4,-1],{poles:5.5}],['e40-front','E40',[5,2.4,-15],[0,2,-4],{poles:5.5}],['e40-rear','E40',[-6,3,11],[0,2.4,0],{poles:null}],['e40-far','E40',[3.5,2,-66],[0,1.5,-3],{far:1,fov:7,poles:5.5}]
];
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:1000,height:600}});p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(120000);
  await p.goto(`http://127.0.0.1:${port}/?start=18th`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&Game.P.x<-580);
  const facts=await p.evaluate(()=>{
   const out={},tris=(g,cast)=>{let t=0,d=0;(function go(o){if(!o.visible)return;if(o.isMesh){t+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;d++}o.children.forEach(go)})(g);return [t,d]};
   window.BUS={};
   for(const k in BusCars.SPEC){
    const v=BusCars.make(k),s=BusCars.SPEC[k],box=()=>{const q=new THREE.Box3().setFromObject(v.grp);return [...q.min.toArray(),...q.max.toArray()].map(n=>+n.toFixed(2))};v.sign('17',"Front St & Market");
    const o=out[k]={far:tris(v.grp)};v.near(true);o.near=tris(v.grp);v.open(1);o.open=tris(v.grp);v.open(0);o.box=box();
    v.lights({night:1});o.nearNight=tris(v.grp);v.near(false);o.farNight=tris(v.grp);v.lights({night:0});v.near(true);
    const w=BusCars.make(k),ids=g=>{const a=[];g.traverse(m=>m.isMesh&&a.push(m.geometry));return a};w.near(true);const A=new Set(ids(v.grp));o.own=ids(w.grp).filter(g=>!A.has(g)).length;o.ownShared=ids(w.grp).filter(g=>!A.has(g)&&g.userData.shared).length;w.dispose();
    // From the curb through the front door to the very back, and out at the rear door.
    const F=(x,z)=>BusCars.floorAt(k,x,z),walk=[];const [a,c]=s.doors;for(let x=1.3;x>.2;x-=.1)walk.push(F(x,a.z));for(let z=a.z;z<s.aisle.z1;z+=.1)walk.push(F(.2,z));for(let z=s.aisle.z1-.01;z>c.z;z-=.1)walk.push(F(.2,z));for(let x=.2;x<1.3;x+=.1)walk.push(F(x,c.z));
    // The tail starts at the hinge, as high as the floor in front of it.
    if(s.tail)for(let z=c.z;z<s.aisle.z1;z+=.1)walk.push(F(0,z));if(s.tail)for(let z=0;z<s.tail.axle+1.9;z+=.1)walk.push(BusCars.floorTail(k,0,z));o.holes=walk.filter(h=>h===null).length;o.rise=Math.max(...walk.slice(1).map((h,i)=>Math.abs(h-walk[i])));o.outside=[F(1.4,0),F(0,-s.front),F(1,0)];o.seats=BusCars.seats(k).length;
    v.grp.visible=false;W.scene.add(v.grp);BUS[k]=v
   }
   return out
  });
  console.log(JSON.stringify(facts,null,1));
  for(const k in facts){const f=facts[k];assert.equal(f.holes,0,k+' floor');assert(f.rise<.25);assert(f.outside.every(v=>v===null));assert(f.far[0]<=600*(k==='F60'?2:1),k+' far triangles');assert.equal(f.ownShared,0)}
  if(dir){
   fs.mkdirSync(dir,{recursive:true});
   const place=await p.evaluate(async()=>{
    // The middle of the nearest street, along it.
    const P={x:-640,y:Game.P.y,z:240};let best=null;for(const r of Geography.graph.street){const q=r[6];for(let i=1;i<q.length;i++){const [a,b]=[q[i-1],q[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<30)continue;const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,d=Math.hypot(x-P.x,z-P.z);if(!best||d<best[3])best=[x,z,Math.atan2(a[0]-b[0],a[1]-b[1]),d]}}
    await Rebuild.eye([best[0],P.y+9,best[1]+4],[best[0],P.y,best[1]]);return best
   });
   await p.waitForTimeout(6000);console.log('Placed at',place);
   for(const [name,kind,eye,at,o] of SHOTS){
    if(only&&!only.test(name))continue;
    const url=await p.evaluate(async([kind,eye,at,o,place])=>{
     for(const k in BUS)BUS[k].grp.visible=k===kind;const v=BUS[kind],g=v.grp;const [x,z,yaw]=place;g.position.set(x,Rebuild.surface(x,z)??Rebuild.sample(x,z),z);g.rotation.y=yaw;g.updateMatrixWorld(true);
     v.near(!o.far);v.open(o.open||0);v.kneel(o.kneel||0);v.steer(o.steer||0);v.roll(1.3);v.bend((o.bend||0)*Math.PI/180);v.lights({brake:0,left:0,right:0,...o,night:o.night||0});v.poles('poles' in o?o.poles:null);
     v.sign(kind==='E40'?'66':kind==='F60'?'23':'17',kind==='E40'?'Frankford Transportation Center':kind==='F60'?'11th St & Market':"Front St & Market");
     const e=g.localToWorld(new THREE.Vector3(...eye)),a=g.localToWorld(new THREE.Vector3(...at)),c=W.cam.clone();c.position.copy(e);c.fov=o.fov||62;c.near=.05;c.updateProjectionMatrix();c.lookAt(a);c.updateMatrixWorld(true);
     const n=U.night.value,hid=[];if(o.night){U.night.value=1;W.scene.traverse(l=>{if(l.isLight&&l.visible){hid.push([l,l.intensity]);l.intensity*=.06}})}
     const rt=W.r.getRenderTarget();W.r.setRenderTarget(null);const bg=W.scene.background;W.scene.background=new THREE.Color(o.night?'#0a0f1a':'#a9c3d8');W.r.render(W.scene,c);const q=W.r.domElement.toDataURL('image/jpeg',.9);W.scene.background=bg;W.r.setRenderTarget(rt);for(const [l,i] of hid)l.intensity=i;U.night.value=n;return q
    },[kind,eye,at,o,place]);
    fs.writeFileSync(`${dir}/${name}.jpg`,Buffer.from(url.split(',')[1],'base64'))
   }
  }
  assert.deepEqual(errors,[]);console.log('Buses checked')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
