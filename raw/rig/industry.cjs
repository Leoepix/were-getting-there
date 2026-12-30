/* Walks every pier deck and weighs the ports. Serve the repository on 8172 first (play.py).
   PART=0/4 checks a quarter of the decks (four can run side by side), PART=solid
   the footprints, containers, landing and teardown, PART=speed prints the cost at five spots.
   Checks: the deck you see is the deck you stand on, each can be boarded from
   the bank and walked to its far end, nobody walks into the river. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const part=process.env.PART||'0/1',only=process.env.ONLY?.split(',').map(Number);
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:320,height:200}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&!/ERR_|Failed to load/.test(e.text()))errors.push(e.text().slice(0,300))});
  await p.route(/fonts\.g/,r=>r.abort());
  const open=async q=>{await p.goto('http://127.0.0.1:'+(process.env.PORT||8172)+'/'+q);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.getElementById('menu').style.display==='none',null,{timeout:60000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0})};
  if(part==='speed'){
   const rows={};
   for(const q of ['?noindustry','?']){
    await open(q);
    rows[q]=await p.evaluate(async()=>{const P=Game.P,out={};
     const cost=()=>{const I=W.r.info;I.autoReset=false;let best=1e9;const px=new Uint8Array(4),gl=W.r.getContext();for(let k=0;k<4;k++){I.reset();const t=performance.now();updateShadow(W.cam.position);renderFrame();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);best=Math.min(best,performance.now()-t)}return {ms:Math.round(best),calls:I.render.calls,tris:I.render.triangles}};
     for(const [n,x,z,yaw] of [['Packer',2380,5500,-1.2],['Southport',1100,6900,1.4],['Tioga',6750,-3000,-1.3],["Penn's Landing",1960,300,.2],['City Hall',-14,-124,3]]){
      await Rebuild.start(0,['t',x,z,0,yaw]);W.cam.position.set(P.x,P.y+1.7,P.z);W.cam.rotation.set(0,yaw,0,'YXZ');W.cam.updateMatrixWorld();updateWorld(.016);renderFrame();out[n]=cost()}
     if(Industry.data){ // walk-in streaming: frames as the game runs them, at flying speed
      Industry.stats.worst=0;for(const [x0,z0] of [[1600,5300],[300,6900],[6000,-2700]]){await Geography.near(x0+500,z0);for(let i=0;i<400;i++){Industry.update({x:x0+i*3,z:z0,y:3});if(i%40===0)await new Promise(r=>setTimeout(r))}}out.worstStep=+Industry.stats.worst.toFixed(1);out.slow=Industry.stats.slow}
     return out});
   }
   console.log(JSON.stringify(rows,null,1),errors);assert.equal(errors.length,0);assert(rows['?'].worstStep<16,'streaming step');return
  }
  await open('?oldmodels');
  if(part==='solid'){
   const r=await p.evaluate(async()=>{
    const P=Game.P,out={},cols=()=>new Set([...COL.values()].flat()).size,come=async(x,z)=>{await Geography.near(x,z);await Rebuild.start(0,['t',x,z,0,0])};
    // footprints that are decks or tanks have no walls left
    out.walls=0;out.seen=0;for(const [x,z] of [[2380,5500],[2040,0],[6750,-3000],[-4640,4700]]){await come(x,z);const f=new Set([...COL.values()].flat().map(o=>o.fid));for(const t of Rebuild.tiles.values())for(const q of Survey.data.tiles[tkey(t.i,t.j)]?.b||[])if(Industry.omit(q[3])){out.seen++;if(f.has(q[3]))out.walls++}}
    // a container and a car stop you
    const bump=async(v,L)=>{await come(v[0],v[1]);const a=v[2]*Math.PI/180,d=[-Math.sin(a),Math.cos(a)];for(const s of [1,-1]){Object.assign(P,{x:v[0]+d[0]*4*s,z:v[1]+d[1]*4*s});P.y=Industry.ground(P.x,P.z);if(collide({x:P.x,y:P.y+.5,z:P.z},.32))continue;for(let i=0;i<60;i++)Rebuild.move(-d[0]*.1*s,-d[1]*.1*s);return +Math.abs((P.x-v[0])*d[0]+(P.z-v[1])*d[1]).toFixed(2)}return null};
    const D=Industry.data;out.box=out.car=null;for(let i=40;i<D.stacks.length&&out.box===null;i+=50)out.box=await bump(D.stacks[i]);for(let i=40;i<D.cars.length&&out.car===null;i+=200)out.car=await bump(D.cars[i]);
    // landing from the free camera
    out.land=[];for(const d of Industry.decks){const a=(d.x0+d.x1)/2,c=(d.z0+d.z1)/2;if(!/Race|53S|Pier 24|Pier 19\b|Pier 82/i.test(d.name)||!d.has(a,c))continue;await come(a,c);const s=Rebuild.land(a,d.Y+30,c);out.land.push([d.name,+d.at(a,c).toFixed(2),s&&+s.y.toFixed(2),s&&+Math.hypot(s.x-a,s.z-c).toFixed(1)])}
    // leaving gives everything back
    const idle=()=>({cells:Industry.stats.cells,cols:cols(),woods:[...Parks.woods.keys()].filter(k=>k[0]==='p').length,geo:W.r.info.memory.geometries,kids:Industry.root.children.length});
    await come(-14,-124);renderFrame();await come(-14,-124);renderFrame();out.before=idle();for(const [x,z] of [[2380,5500],[4900,-2600],[1100,6900]]){await come(x,z);for(let k=0;k<30;k++)Industry.update(P);renderFrame();if(x===4900)out.wild=idle().woods}out.there=idle();await come(-14,-124);renderFrame();out.after=idle();
    return out});
   console.log(JSON.stringify(r),errors);assert.equal(errors.length,0);assert.equal(r.walls,0);assert(r.seen>20);assert(r.box>1.4);assert(r.car>1.1);for(const l of r.land)assert(l[2]!==null&&Math.abs(l[2]-l[1])<.6||l[3]>3,'landed under '+l[0]);
   for(const k of ['cells','woods','kids'])assert.equal(r.after[k],r.before[k],k+' left behind');// the city's trees may still be arriving in the first count
   assert(r.after.cols<=r.before.cols,'cols left behind');assert(r.after.geo<=r.before.geo+12,'geometry left behind');return
  }
  const [k,n]=part.split('/').map(Number);
  const r=await p.evaluate(async([k,n,only])=>{
   const P=Game.P,out={decks:0,far:0,rays:0,off:[],closed:[],stuck:[],wet:[],sheds:[],bare:[]},ray=new T3.Raycaster(),down=new T3.Vector3(0,-1,0);let here=null;
   const area=r=>Math.abs(r.reduce((a,p,i)=>{const q=r[(i+1)%r.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2);
   let L=Industry.decks.map((d,i)=>[d,i]).sort((a,b)=>a[0].x0+a[0].z0*3-b[0].x0-b[0].z0*3);L=only?L.filter(q=>only.includes(q[1])):L.slice(Math.floor(L.length*k/n),Math.floor(L.length*(k+1)/n));
   for(const [d,id] of L){
    const cx=(d.x0+d.x1)/2,cz=(d.z0+d.z1)/2,A=area(d.ring);
    if(!here||Math.hypot(here[0]-cx,here[1]-cz)>200){here=[cx,cz];await Geography.near(cx,cz);Rebuild.streamTest({x:cx,z:cz});await Rebuild.start(0,['t',cx,cz,0,0])}
    out.decks++;const tag=[id,d.kind,d.name,Math.round(cx),Math.round(cz),Math.round(A)].join(' ');
    // what is drawn against what holds you up
    W.scene.updateMatrixWorld(true);const seen=[];W.scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&(o.name==='Industry'||o.name==='Street')){o.geometry.boundingBox||o.geometry.computeBoundingBox();const q=o.geometry.boundingBox;if(q.max.x>d.x0&&q.min.x<d.x1&&q.max.z>d.z0&&q.min.z<d.z1)seen.push(o)}});
    let miss=0,shown=[];for(let i=0,m=0;i<120&&m<14;i++){const x=d.x0+(d.x1-d.x0)*hash2(i,id),z=d.z0+(d.z1-d.z0)*hash2(id,i+9);if(!d.has(x,z)||Math.hypot(x-cx,z-cz)>420)continue;const f=Industry.floor(x,z)??Rebuild.surface(x,z);m++;out.rays++;
     ray.set(new T3.Vector3(x,f+.8,z),down);const h=ray.intersectObjects(seen,false)[0];if(!h||f-h.point.y>.9){miss++;if(shown.length<2)shown.push([+x.toFixed(1),+z.toFixed(1),+f.toFixed(2),h&&+h.point.y.toFixed(2)])}}
    if(miss)out.bare.push(tag+' '+miss+' '+JSON.stringify(shown));
    if(!d.shore.length||A<40)continue;
    // onto the deck from the bank, then everywhere the feet can go
    const s=clamp(Math.sqrt(A/900),1,2.6),grid=new Map(),todo=[],homes=[...new Set([...Rebuild.tiles.values()].flatMap(t=>(Survey.data.tiles[tkey(t.i,t.j)]?.b||[]).filter(q=>!Industry.omit(q[3])).map(q=>q[1][0])))],indoor=(x,z)=>homes.some(r=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}),id2=(i,j)=>i+'_'+j,free=(x,z)=>!collide({x,y:(Industry.ground(x,z))+.5,z},.32);
    let entry=0;const rim=[...d.edge.values()].flat().map(([a,b])=>[(a[0]+b[0])/2,(a[1]+b[1])/2]),tries=[...d.shore.filter((_,i)=>i%Math.max(1,Math.floor(d.shore.length/12))===0),...rim.filter((_,i)=>i%Math.max(1,Math.floor(rim.length/60))===0)];for(const [x,z] of tries){if(entry>3)break;for(let a=0;a<8&&entry<4;a++){const u=x+2.5*Math.cos(a*TAU/8),v=z+2.5*Math.sin(a*TAU/8);if(d.has(u,v)||Industry.ground(u,v)<.6||!free(u,v))continue;Object.assign(P,{x:u,z:v,y:Industry.ground(u,v)});for(let e=0;e<50;e++)Rebuild.move((x-P.x)*.1,(z-P.z)*.1);const on=()=>Industry.deckAt(P.x,P.z)===d;for(const l of [1,2.5,4.5]){for(let e=0;e<8&&!on();e++){const m=e*TAU/8,X=P.x,Z=P.z,Y=P.y;for(let q=0;q<l*10&&!on();q++)Rebuild.move(Math.cos(m)*.1,Math.sin(m)*.1);if(!on())Object.assign(P,{x:X,y:Y,z:Z})}}if(on()){entry++;const i=Math.round(P.x/s),j=Math.round(P.z/s);if(!grid.has(id2(i,j))){grid.set(id2(i,j),[P.x,P.z,P.y]);todo.push([i,j])}break}}}
    if(!entry){let m=0,t=0;for(let i=0;i<200;i++){const x=d.x0+(d.x1-d.x0)*hash2(i,3),z=d.z0+(d.z1-d.z0)*hash2(5,i);if(d.has(x,z)){t++;if(indoor(x,z))m++}}(m>t*.5?out.sheds:out.closed).push(tag);continue}
    let wet=0,wat;while(todo.length){const [i,j]=todo.pop(),at=grid.get(id2(i,j));for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+c;if(grid.has(id2(u,v)))continue;const x=u*s,z=v*s;Object.assign(P,{x:at[0],z:at[1],y:at[2]});const m=Math.max(4,Math.ceil(Math.hypot(x-at[0],z-at[1])/.24));for(let e=0;e<m*1.4;e++){const l=Math.hypot(x-P.x,z-P.z);if(l<.12)break;const f=Math.min(1,.24/l);Rebuild.move((x-P.x)*f,(z-P.z)*f)}
      if(Industry.floor(P.x,P.z)===null&&Rebuild.surface(P.x,P.z)<.2){wet++;wat=[P.x,P.y,P.z,x,z].map(q=>q.toFixed(1))}
      if(Math.hypot(P.x-x,P.z-z)<.3*s+.2&&d.has(P.x,P.z)){grid.set(id2(u,v),[P.x,P.z,P.y]);todo.push([u,v])}}}
    let can=0,got=0,lost=[],shed=0;for(let i=Math.floor(d.x0/s);i<=d.x1/s;i++)for(let j=Math.floor(d.z0/s);j<=d.z1/s;j++){if(!d.has(i*s,j*s)||![[.5,.5],[-.5,.5],[.5,-.5],[-.5,-.5]].every(([a,c])=>d.has(i*s+a,j*s+c))||!free(i*s,j*s))continue;if(indoor(i*s,j*s)){shed++;continue}can++;if(grid.has(id2(i,j)))got++;else if(lost.length<400)lost.push([i*s,j*s])}
    if(wet)out.wet.push(tag+' '+wet+' '+wat);
    if(can>8&&got<can*.85&&shed>can*.6)out.sheds.push(tag+` ${got}/${can}`);else if(can>8&&got<can*.85)out.stuck.push(tag+` ${got}/${can} e.g. `+JSON.stringify([lost[0],lost[lost.length>>1]].map(q=>q&&q.map(Math.round))));else out.far++;
   }
   return out},[k,n,only]);
  console.log(JSON.stringify(r,null,1),errors);
  assert.equal(errors.length,0);assert.equal(r.bare.length,0,'the deck you see is not the deck you stand on');assert.equal(r.wet.length,0,'walked into the river');assert(r.closed.length<=1,'cannot get onto a deck');assert(r.stuck.length<=1,'cannot walk a deck to its end')
 }finally{await b.close()}
})().catch(e=>{console.error('FAILED',e.message.slice(0,400));process.exitCode=1});
