const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:900,height:560}});
 p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
 p.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(0,400));process.exitCode=1}});
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
 await p.goto('http://127.0.0.1:8172/');
 console.log(await p.evaluate(()=>[$('lmsg').textContent,Game.mode,ROADS.length]));
 await p.waitForFunction(()=>Game.mode==='street',null,{timeout:20000});
 const fs=require('node:fs'),out=process.env.TMPDIR||'/tmp';
 for(const [name,x,y,z,a,c] of [
  ['ramp',-1006,11,-832,-976,-821],['trench',-1078,6,-802,-1130,-809],
  ['parkway',-693,65,-754,-768,-737],['winter',-927,110,-809,-930,-770],
  ['portal',-1069,28,-832,-1150,-824],['merge',-1533,60,-860,-1390,-820],
  ['station',-1396,31,-385,-1570,-355],['eastportal',767,45,-498,839,-490]
 ]){
  const img=await p.evaluate(async ([x,y,z,a,c])=>{
   await Rebuild.start(-1,['Inspect',x,z,0,0,y]);
   W.cam.position.set(x,y,z);W.cam.lookAt(a,5,c);updateShadow(W.cam.position);renderFrame();
   return W.r.domElement.toDataURL()
  },[x,y,z,a,c]);
  fs.writeFileSync(out+'/corridor-'+name+'.png',Buffer.from(img.split(',')[1],'base64'))
 }
 const result=await p.evaluate(async()=>{
  const axis=Rebuild.vine.axis,fail=[];
  function center(x){
   const i=axis.findIndex(q=>q[0]>=x),[a,b]=axis[i-1],[c,d]=axis[i];
   return b+(d-b)*(x-a)/(c-a)
  }
  let tested=0;
  for(const offset of [-10,-4,4,10]){
   for(let x=-1095.9;x<824;x+=.25){
    const z=center(x)+offset,y=Rebuild.sample(x,z,1);
    if(y===null||Math.abs(y-Rebuild.sample(x+.05,center(x+.05)+offset,1))>.05){fail.push([x,z,y]);break}
    tested++
   }
  }
  for(const [start,dir] of [[-1088,-1],[816,1]]){
   for(const d of [-7,7]){
    await Rebuild.start(-1,['Walk',start,center(start)+d,1,0]);
    for(let i=0;i<160;i++){
     const x=Game.P.x,step=.2*dir*(i<80?1:-1);
     if(!Rebuild.move(step,center(x+step)-center(x))){fail.push([x,Game.P.z,Game.P.y]);break}
    }
   }
  }
  for(const path of [Rebuild.vine.ramp,Rebuild.vine.fork]){
   const ramp=path===Rebuild.vine.ramp;
   const [x,z]=path[0];
   await Rebuild.start(-1,['Link',ramp?x-2:x,ramp?z-.7:z,ramp?0:1,0]);
   for(const [a,b] of path){
    const dx=a-Game.P.x,dz=b-Game.P.z,n=Math.ceil(Math.hypot(dx,dz)/.18);
    for(let i=0;i<n;i++)if(!Rebuild.move(dx/n,dz/n)){fail.push([Game.P.x,Game.P.z,Game.P.y,a,b]);break}
    if(fail.length)break
   }
  }
  return {tested,fail}
 });
 console.log(result);assert.deepEqual(result.fail,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
