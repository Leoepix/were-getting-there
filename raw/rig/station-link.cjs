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
 const fs=require('fs');
 console.log(await p.evaluate(async()=>{
 await Rebuild.start(-1,['link',-1654.78,148.84,0,0,6.38]);
 const P=Game.P,errors=[];
 for(const [x,y,z,slope,grade] of [[-1654.78,6.38,148.84,-5.39/11.77,0],[-1644.12,10.125,148.15,-2.21/5.18,.064],[-1664.33,9.255,146.67,-2.34/5,-.068]]){
 for(const d of [-1,1])for(const lateral of [-1,0,1]){
 Object.assign(P,{x:x-14*d*slope+lateral,y:y-14*d*grade,z:z-14*d});
 for(let i=0;i<140;i++){
 if(!Rebuild.move(.2*d*slope,.2*d)||Math.abs(P.x-x-lateral-(P.z-z)*slope)>.3){errors.push([x,d,lateral,P.x,P.y,P.z]);break}
 }
 }
 }
 if(errors.length)throw Error(JSON.stringify(errors))
 return errors
 }));
 for(const [name,x,y,z,a,c] of [['south',-1633,27,100,-1659,161],['north',-1673,27,189,-1648,126]]){
 const img=await p.evaluate(([x,y,z,a,c])=>{W.cam.position.set(x,y,z);W.cam.lookAt(a,5,c);updateShadow(W.cam.position);renderFrame();return W.r.domElement.toDataURL()},[x,y,z,a,c]);
 fs.writeFileSync('/private/tmp/philly-density/link-'+name+'.png',Buffer.from(img.split(',')[1],'base64'))
 }
 }finally{await b.close()}
})()
