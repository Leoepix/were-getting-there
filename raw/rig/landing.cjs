// Leaving freecam puts the player below the camera: node raw/rig/landing.cjs [PORT]
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172]=process.argv;
// name, camera x y z, farthest the player may end up sideways, height range
const CASES=[
 ['street',-5050,40,181.3,3,[0,60]],
 ['over City Hall',0,160,0,60,[5,25]],
 ['Ben Franklin Bridge',1900,60,-193.5,2,[30,33]],
 ['under that bridge',1900,8,-193.5,60,[-2,8]],
 ['over the Delaware',2300,60,400,900,[-2,20]],
 ['I-95 deck',1950.33,25,-501.335,2,[11,13]],
 ['Vine Street cut',-830,30,-773,3,[-5,12]],
 ['El platform',null,3,null,3,null],
 ['outside the city',20500,60,-5000,1e5,[0,150]]
];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:480,height:300}}),errors=[],bad=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/`);
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:120000});
  // Without moving, F and F again changes nothing, on foot and from the aerial view.
  for(const aerial of [false,true]){
   const r=await p.evaluate(async aerial=>{
    if(aerial)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}));
    const a=[Game.P.x,Game.P.y,Game.P.z];await Rebuild.toggleFlight();await Rebuild.toggleFlight();
    return [a,[Game.P.x,Game.P.y,Game.P.z],Rebuild.mode()]
   },aerial);
   assert.deepEqual(r[1],r[0]);assert.equal(r[2],'on foot')
  }
  for(const [name,x,y,z,far,range] of CASES){
   const r=await p.evaluate(async([x,y,z])=>{
    let want=null;
    if(x===null){const i=Metro.stations.findIndex(s=>s.name.startsWith('15th'));const q=Metro.spot(i,null,20);want=q[1];x=q[0];z=q[2];y=q[1]+2.2}
    await Rebuild.toggleFlight();Object.assign(Rebuild.flight,{x,y,z,yaw:1,pitch:-.2});
    const t=performance.now();await Rebuild.toggleFlight();const ms=performance.now()-t,P=Game.P,at=[P.x,P.y,P.z];
    // Free to walk: some direction works.
    let free=0;for(let i=0;i<8;i++){const q=[P.x,P.y,P.z];for(let n=0;n<8;n++)Rebuild.move(.1*Math.cos(i*Math.PI/4),.1*Math.sin(i*Math.PI/4));if(Math.hypot(P.x-q[0],P.z-q[2])>.5)free++;Object.assign(P,{x:at[0],y:at[1],z:at[2]})}
    return {at:at.map(v=>+v.toFixed(2)),side:Math.hypot(at[0]-x,at[2]-z),free,want,yaw:P.yaw,mode:Rebuild.mode(),ms:Math.round(ms)}
   },[x,y,z]);
   const ok=r.mode==='on foot'&&r.yaw===1&&r.side<=far&&r.free>1&&(range?r.at[1]>=range[0]&&r.at[1]<=range[1]:Math.abs(r.at[1]-r.want)<.1);
   console.log(ok?'ok ':'BAD',name,JSON.stringify(r));if(!ok)bad.push(name)
  }
  // Over the middle of real buildings, checked with a separate outline test.
  const over=await p.evaluate(async()=>{
   const out=[],P=Game.P;
   for(const start of [19,21,2]){
    await Rebuild.start(start);
    const all=Object.values(Survey.data.tiles).flatMap(t=>t.b),area=r=>Math.abs(T3.ShapeUtils.area(r.map(v=>new T3.Vector2(...v))));
    const list=all.map(b=>({b,X:b[1][0].map(v=>v[0]),Z:b[1][0].map(v=>v[1])})).map(o=>({...o,x:(Math.min(...o.X)+Math.max(...o.X))/2,z:(Math.min(...o.Z)+Math.max(...o.Z))/2}))
     .filter(o=>o.b[1].length===1&&Math.hypot(o.x-P.x,o.z-P.z)<200&&area(o.b[1][0])>60);
    const path=o=>{const q=new Path2D;o.b[1][0].forEach((v,i)=>i?q.lineTo(...v):q.moveTo(...v));q.closePath();return q},g=document.createElement('canvas').getContext('2d');
    const paths=all.filter(b=>Math.hypot(b[1][0][0][0]-P.x,b[1][0][0][1]-P.z)<600).map(b=>path({b}));
    for(const o of list.filter((_,i)=>i%Math.ceil(list.length/12)===0)){
     if(!g.isPointInPath(path(o),o.x,o.z))continue;
     const y=Rebuild.surface(o.x,o.z);
     for(const h of [2,150]){const s=Rebuild.land(o.x,y+h,o.z);out.push(!!s&&!paths.some(q=>g.isPointInPath(q,s.x,s.z))&&Math.abs(s.y-y)<12)}
    }
   }
   return out
  });
  console.log('buildings',over.filter(Boolean).length,'of',over.length);assert(over.length>40&&over.every(Boolean));
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);console.log('Landing passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
