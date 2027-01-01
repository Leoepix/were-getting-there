/* The original game's vehicles in the 1:1 city: the Blender cars (meshes*.js, close-up versions in meshescars.js),
   the sculpted ones (real-fleet.js, m3.js) and the patrol car, all built by the same code as before (kit.js).
   CarModels.field(list) draws many parked ones, each in as much detail as its distance asks for.
   ?start=cars lines up every model on a stadium lot. ?nocarmodels goes back to the plain boxes. See docs/cars.md. */
'use strict';
const CarModels=(()=>{
 const T=T3,args=new URLSearchParams(typeof location==='undefined'?'':location.search),NEAR=26,MID=45,MOST=14;
 let ready=false;
 /* Everyday cars that fit a 2.7 m parking stall: share of the mix, then half length, half width and height, mirrors and all (raw/rig/car-models.cjs checks them). */
 const STREET={sedan:[20,2.27,.97,1.69],suv:[20,2.37,1.04,1.98],hatch:[14,2.05,.93,1.74],altima18:[8,2.55,.94,1.48],wagon:[7,2.52,1,1.75],minivan:[7,2.57,1.06,2.04],pickup:[6,2.72,1.05,2],trackhawk:[5,2.54,1.01,1.81],coupe:[4,2.39,1.03,1.57],muscle:[3,2.47,1.06,1.61],charger20:[3,2.66,1.02,1.49],bmw_m3_f80:[2,2.42,1.07,1.46],challenger20:[1,2.64,1.01,1.45]};
 const total=Object.values(STREET).reduce((a,v)=>a+v[0],0);
 /* The sculpted cars' own far versions still have 3,600 triangles, so past MID a similar plain car stands in. */
 const FAR={altima18:'sedan',bmw_m3_f80:'sedan',trackhawk:'suv',charger20:'muscle',challenger20:'muscle'};
 /** A kind for a number from 0 to 1, as often as the mix has it. */
 function pickKind(r){let n=r*total;for(const k in STREET)if((n-=STREET[k][0])<0)return k;return 'sedan'}
 async function load(){
  if(args.has('nocarmodels'))return;
  try{await loadKit();ready=true}catch(e){console.warn('Car models unavailable',e)}
 }
 /* 0 close up, 1 the plain car, 2 the far one. The sculpted cars have no plain version: their far one is detailed enough. */
 const plain=new Map();
 function geo(k,lod,lit){ // lit: with its lamps on at night
  const g=CGEO[k],mid=KIT.mid['car_'+k],dark=lit?g=>g:darkCar;
  if(lod===1&&mid){if(!plain.has(k))plain.set(k,fuse([{m:mid,col:carCol}]));return dark(plain.get(k))}
  return dark(g[lod?Math.min(1,g.length-1):0])
 }
 const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),ONE=new T.Vector3(1,1,1),K=new T.Color();
 /** Parked vehicles: [{k,x,y,z,a,c,p}], a the way the nose points as a yaw (0 north), c the paint, p the pitch. Call update(viewer) often, drop() at the end. */
 function field(list){
  const root=new T.Group(),sets=new Map();let seen=null;root.name='Parked cars';
  const count={},room={};for(const {k} of list){count[k]=(count[k]||0)+1;const f=FAR[k]||k;room[f]=(room[f]||0)+1}
  const set=(k,lod)=>{
   const id=k+lod;let m=sets.get(id);
   if(!m){m=new T.InstancedMesh(geo(k,lod),MAT.car,lod===2?room[k]:lod?count[k]:Math.min(MOST,count[k]));m.castShadow=lod<2;m.receiveShadow=true;m.count=0;m.setColorAt(0,K.set('#fff'));m.name='Parked '+k;sets.set(id,m);root.add(m)}
   return m
  };
  fields.add(list);
  function update(p){
   if(list.moved){seen=null;list.moved=false}
   const y=p.y??0;if(seen&&Math.hypot(p.x-seen[0],y-seen[1],p.z-seen[2])<3)return;seen=[p.x,y,p.z];
   for(const m of sets.values())m.count=0;
   // Height counts more: a car a floor up or down is mostly hidden.
   const order=list.map(o=>[Math.hypot(o.x-p.x,(o.y-y)*2.5,o.z-p.z),o]).sort((a,b)=>a[0]-b[0]);
   order.forEach(([d,o],i)=>{
    const lod=d<NEAR&&i<MOST?0:d<(FAR[o.k]?NEAR:MID)?1:2,m=set(lod===2?FAR[o.k]||o.k:o.k,lod),n=m.count++;
    m.setMatrixAt(n,M.compose(V.set(o.x,o.y,o.z),Q.setFromEuler(E.set(o.p||0,o.a,0)),ONE));m.setColorAt(n,K.set(o.c))
   });
   for(const m of sets.values()){m.visible=m.count>0;if(!m.count)continue;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;m.computeBoundingSphere();m.computeBoundingBox()}
  }
  return {root,update,count:list.length,drop(){fields.delete(list);root.removeFromParent();for(const m of sets.values())m.dispose();sets.clear()}}
 }
 /** The parked car closest to a spot, and taking it away so it can be driven. */
 const fields=new Set();
 function nearest(x,y,z,reach){let best=null;for(const list of fields)for(const o of list){const d=Math.hypot(o.x-x,o.z-z);if(d<reach&&Math.abs(o.y-y)<1.6){reach=d;best={o,list,d}}}return best}
 function take({o,list}){list.splice(list.indexOf(o),1);list.moved=true;o.taken?.()}
 /* ---------- every model in two rows, only when asked for ---------- */
 const LOT=[125,5450];let show=null;
 async function showroom(){
  if(!ready)return false;const [X,Z]=LOT;await Geography.near(X,Z);
  const kinds=[...new Set(Object.values(MOTORS).filter(m=>!m.animal).map(m=>m.k))].map(k=>[k,Object.values(MOTORS).find(m=>m.k===k)]);
  kinds.sort((a,b)=>(a[1].ride?1:0)-(b[1].ride?1:0)||a[1].L-b[1].L);
  const root=new T.Group(),list=[],half=Math.ceil((kinds.length+1)/2);root.name='Every vehicle';
  const at=i=>[X+(i%half-(half-1)/2)*3.7,Z+(i<half?-7:7),i<half?Math.PI:0];
  const put=(i,name,w,L,h)=>{const [x,z,a]=at(i),d=a?1:-1,y0=Rebuild.surface(x,z-L*.6),y1=Rebuild.surface(x,z+L*.6),y=(y0+y1)/2;
   const o=addCol(x,z,w,L,0,'car');o.y0=y-.3;o.y1=y+h;
   const s=panel(signTex(name,{center:true,w:512,h:72}),2.6,.37,.5,{double:true});s.position.set(x,y+h+.45,z);if(!a)s.rotation.y=Math.PI;root.add(s);
   return {x,y,z,a,taken(){rmCol(o)},p:Math.atan2(y0-y1,L*1.2)*d}};
  kinds.forEach(([k,m],i)=>{const s=Coachwork.shapes.get(k);list.push({k,c:m.cols[0],...put(i,m.n,s.w,s.L,s.H)})});
  const o=put(kinds.length,'Patrol car',1.05,2.5,1.8);
  show=field(list);root.add(show.root);W.city.add(root);o.taken();Driver.spawn('patrol',{x:o.x,z:o.z,y:o.y,yaw:o.a});
  await Rebuild.start(0,['Every vehicle',X-(half/2)*3.7-3,Z,0,-Math.PI/2,,-.08]);return true
 }
 return {load,field,fields,nearest,take,pickKind,geo,showroom,STREET,LOT,update(p){show?.update(p)},get ready(){return ready},get show(){return show}}
})();
