/* The people in the parks, with "python3 play.py PORT" running:
     node raw/rig/park-people.cjs [PORT] [PICTURE FOLDER] [NAME ...]
   In each park: people are there, they walk on over the meetings of paths, stay
   on the ground and out of walls, run from a shot, and few are left at night.
   With a folder it also takes a picture, which needs the real renderer. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,out='',...only]=process.argv;
const SPOTS={rittenhouse:[-672,352],independence:[1212,90],clark:[-3960,640],logan:[-560,-650],norris:[2467,-3360],fdr:[-1900,5300],forbidden:null,washington:[963,600]};
const check=async(b,name)=>{
 const at=SPOTS[name],p=await(await b.newContext({viewport:out?{width:1280,height:720}:{width:160,height:100}})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
 await p.goto(`http://127.0.0.1:${port}/?start=${name==='forbidden'?'forbidden':'rittenhousesq'}`);
 await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&window.frame&&document.querySelector('#report'),null,{timeout:150000});
 const o=await p.evaluate(async([at,draw])=>{
  window.held=true;const real=window.renderFrame;window.renderFrame=()=>{};let t=performance.now();const tick=n=>{t=Math.max(t,performance.now());for(let i=0;i<n;i++)frame(t+=1000/30)},wait=ms=>new Promise(r=>setTimeout(r,ms));
  window.tick=tick;window.real=real;Hero.god=1;W.day=.6;W.dayRate=0;W.weather='clear';tick(3);
  if(at){await Geography.near(at[0],at[1]);await Rebuild.go({x:at[0],y:Rebuild.surface(...at),z:at[1],a:0})}
  const parks=()=>Crowd.a.filter(p=>p.way?.r?.park);
  for(let i=0;i<160&&(i<50||parks().length<Crowd.parks*.8);i++){tick(4);await wait(4)}
  const L=parks(),o={want:Crowd.parks,street:Crowd.a.length-L.length,park:L.length,walk:L.filter(p=>p.mode==='walk'||p.mode==='cross').length,jog:L.filter(p=>p.jog).length,dogs:L.filter(p=>p.dog).length,bench:L.filter(p=>p.mode==='sit'&&p.code===undefined).length,grass:L.filter(p=>p.code===-2).length,talk:L.filter(p=>p.mode==='stand').length,bad:[]},go=L.filter(p=>p.mode==='walk'),from=go.map(p=>[p.x,p.z,p.way]),far=go.map(()=>0),way=go.map(()=>0),was=new Map(),turned=go.reduce((n,p)=>n+p.turns,0);
  const ms=performance.now();for(let i=0;i<150;i++){tick(4);go.forEach((p,k)=>{far[k]=Math.max(far[k],Math.hypot(p.x-from[k][0],p.z-from[k][1]));if(p.way!==from[k][2]){way[k]++;from[k][2]=p.way}});
   for(const p of parks()){const w=was.get(p);if(w&&Math.hypot(w[0]-p.x,w[1]-p.z)>1.5)o.bad.push('jump');was.set(p,[p.x,p.z]);if(i%15===0&&p.up&&p.mode==='walk'&&Math.hypot(p.x-Game.P.x,p.z-Game.P.z)<70){const g=Rebuild.ground(p.x,p.z,p.y+.3,0);if(!g||Math.abs(g.h-p.y)>.45)o.bad.push('height '+[p.x,p.y,p.z,g?.h].map(v=>v?.toFixed?.(1)))}}}
  o.ms=+((performance.now()-ms)/600).toFixed(2);o.moved=far.filter(f=>f>8).length+'/'+go.length;o.ways=way.reduce((a,b)=>a+b,0);
  const q=performance.now();for(let i=0;i<300;i++)ParkPeople.update(.033,Crowd.a,Game.P);o.own=+((performance.now()-q)/300).toFixed(3);
  o.badn=o.bad.length;o.bad=[...new Set(o.bad)].slice(0,4);return o
 },[at,!!out]);
 if(out){
  await p.evaluate(()=>{document.querySelectorAll('body *').forEach(e=>{if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.visibility='hidden'});document.querySelectorAll('canvas').forEach(c=>{if(c.width<1000)c.style.visibility='hidden'})});
  for(const kind of['all','dog','bench','grass']){
   const ok=await p.evaluate(kind=>{ // from where most of them are in view, or close to one of a kind
    window.renderFrame=()=>{};tick(6);const L=Crowd.a.filter(p=>p.way?.r?.park&&p.up&&Math.hypot(p.x-Game.P.x,p.z-Game.P.z)<75),P=Game.P;let c,a,d=4.2,h=1.7;
    if(kind==='all'){let m=-1;for(const q of L)for(let k=0;k<12;k++){const u=k*Math.PI/6,n=L.reduce((n,p)=>{const x=p.x-q.x,z=p.z-q.z,f=x*Math.sin(u)+z*Math.cos(u),s=Math.abs(x*Math.cos(u)-z*Math.sin(u));return n+(f>1&&f<30&&s<f*.7?1/(6+f):0)},0);if(n>m){m=n;c=q;a=u}}d=3;h=2.2}
    else{const K=L.filter(p=>kind==='dog'?p.dog:p.mode==='sit'&&(kind==='grass')===(p.code===-2));if(!K.length)return false;const free=q=>[0,.7,-.7,1.4,-1.4].map(o=>q.a+o).find(u=>{for(let e=.8;e<4.6;e+=.4)if(collide({x:q.x+Math.sin(u)*e,y:q.y+1.5,z:q.z+Math.cos(u)*e},.3))return false;return true});c=K.find(q=>free(q)!==undefined)||K[0];a=(free(c)??c.a)+Math.PI}
    const x=c.x-Math.sin(a)*d,z=c.z-Math.cos(a)*d,y=c.y+h;Hero.camera=()=>{const C=W.cam;C.position.set(x,y,z);C.fov=62;C.updateProjectionMatrix();C.lookAt(c.x+Math.sin(a)*(kind==='all'?10:0),c.y+(kind==='all'?1:.6),c.z+Math.cos(a)*(kind==='all'?10:0));C.updateMatrixWorld();Me.G.visible=false};
    P.x=x-Math.sin(a)*3;P.z=z-Math.cos(a)*3;P.y=Rebuild.surface(P.x,P.z);tick(1);window.renderFrame=real;tick(1);return true},kind);
   if(ok)await p.screenshot({path:`${out}/${name}-${kind}.png`,timeout:120000})
  }
 }
 const end=await p.evaluate(async()=>{window.renderFrame=()=>{};const L=()=>Crowd.a.filter(p=>p.way?.r?.park);Crowd.alarm(Game.P.x,Game.P.z,60,1);const scared=L().filter(p=>p.fear).length,sat=L().filter(p=>p.fear&&p.code===-2).length;tick(90);W.day=.1;tick(40);const night=Crowd.parks;Crowd.amount=0;tick(3);return{scared,sat,night,left:Crowd.a.length}});
 console.log(name,JSON.stringify({...o,...end}));await p.close();
 assert.deepEqual(errors,[]);assert.ok(o.park>=Math.min(8,o.want*.5),name+': empty');assert.ok(o.ways>0,name+': nobody changes paths');assert.ok(o.badn<4,name+': '+o.bad);assert.ok(end.scared);assert.equal(end.sat,0);assert.ok(end.night<=o.want*.3);assert.equal(end.left,0)
};
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});let bad=0;try{await Promise.all((only.length?only:Object.keys(SPOTS)).map(n=>check(b,n).catch(e=>{bad++;console.error(n,e.message.slice(0,900))})));console.log(bad?bad+' failed':'Park people passed')}finally{await b.close()}process.exit(bad?1:0)})();
