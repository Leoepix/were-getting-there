/* Pictures of places past the city line, for looking at.
     node raw/rig/suburb-shots.cjs OUT name=lat,lon,height,heading,pitch ...
   lat,lon can also be x,z in metres. height is above the ground, heading in degrees clockwise from north, pitch in degrees. PORT defaults to 8172. */
const {chromium}=require('playwright');
(async()=>{
 const [out,...views]=process.argv.slice(2),url='http://127.0.0.1:'+(process.env.PORT||8172)+'/';
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:+(process.env.WIDTH||960),height:540}});
  p.on('pageerror',e=>{console.error('PAGE',e.stack);process.exitCode=1});
  p.on('console',e=>{if(e.type()==='error')console.error('LOG',e.text().slice(0,300))});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.goto(url+'?pictures');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});await p.addStyleTag({content:'#navigator,canvas:not(#gl),.minimap,#minimap{display:none!important}'});
  for(const v of views){
   const [name,rest]=v.split('='),[lat,lon,h,head,pitch]=rest.split(',').map(Number);
   const info=await p.evaluate(async([lat,lon,h,head,pitch])=>{
    const [x,z]=Math.abs(lat)>180||Math.abs(lon)>180?[lat,lon]:CityScale.project(lat,lon);await Geography.near(x,z);const g=Rebuild.surface(x,z),y=g+h,a=head*Math.PI/180,q=pitch*Math.PI/180,t0=performance.now();
    await Rebuild.eye([x,y,z],[x+Math.sin(a)*50,y+Math.tan(q)*50,z-Math.cos(a)*50]);
    return {x:x|0,z:z|0,ground:+g.toFixed(1),ms:Math.round(performance.now()-t0),tiles:Rebuild.tiles.size,tris:0}
   },[lat,lon,h,head,pitch]);
   await p.waitForFunction(()=>[...Rebuild.tiles.values()].every(t=>!t.pending),null,{timeout:60000}).catch(()=>{});await p.waitForTimeout(600);
   info.tris=await p.evaluate(()=>{let n=0;W.scene.traverse(o=>{if(o.isMesh&&o.visible)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});return Math.round(n)});
   await p.screenshot({path:out+'/'+name+'.png'});console.log(name,JSON.stringify(info))
  }
 }finally{await b.close()}
})()
