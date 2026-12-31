/* The player on foot, with "python3 play.py PORT" running:
     node raw/rig/player.cjs [PORT] [START ...]
   Runs, jumps and dodges in 48 directions from each start and fails if that
   ever ends inside a building or drops through the map, then checks the
   numbers of the original movement, a jump off I-95 and a hard fall. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,...names]=process.argv,starts=names.length?names:['clarion','hazel','cityhall','69th'];
const open=async(b,start)=>{
 const p=await b.newPage({viewport:{width:160,height:100}});p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.goto(`http://127.0.0.1:${port}/?noparks&start=${start}`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:150000});
 await p.evaluate(()=>{window.requestAnimationFrame=()=>0;
  window.steps=(n,f=1,r=0,run=0,dt=1/30)=>{for(let i=0;i<n;i++){Hero.begin();Hero.walk(dt,f,r,run);Hero.end();Hero.camera(dt)}}});
 await p.waitForTimeout(300);return p
};
const roam=()=>{
 const P=Game.P,{x,y,z}=P,bad=[],inside=(x,z)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const [,rings] of Survey.data.tiles[tkey(Math.floor(x/128)+a,Math.floor(z/128)+b)]?.b||[]){let hit=false;for(const ring of rings)for(let n=0,m=ring.length-1;n<ring.length;m=n++){const [u,v]=ring[n],[c,d]=ring[m];if((v>z)!==(d>z)&&x<u+(c-u)*(z-v)/(d-v))hit=!hit}if(hit)return true}return false};
 // A porch lies inside its building's outline: standing on its floor, or over it in a jump, is fine.
 const porch=()=>(COL.get(ckey(Math.floor(P.x/CC),Math.floor(P.z/CC)))||[]).some(o=>o.walk&&P.y>o.y1-.1&&P.y<o.y1+1.2&&Math.abs((P.x-o.x)*o.c-(P.z-o.z)*o.s)<o.w+.12&&Math.abs((P.x-o.x)*o.s+(P.z-o.z)*o.c)<o.d+.12);
 for(let a=0;a<48;a++){
  Rebuild.settle({level:0});Metro.reset();Stations.reset();Object.assign(P,{x,y,z,yaw:a*Math.PI/24});let last=y;
  for(let i=0;i<14;i++){if(i%3===1)Hero.jump();if(i%3===2)Hero.dodge(1,0);steps(8,1,0,1);if(inside(P.x,P.z)&&!porch()){bad.push(['inside',a,P.x,P.y,P.z]);break}if(P.y<last-3){bad.push(['fell',a,P.x,P.y,P.z]);break}last=P.y}
 }
 return bad
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  await Promise.all([...starts.map(async s=>{const p=await open(b,s);assert.deepEqual(await p.evaluate(roam),[],s);assert.deepEqual(p.errors,[]);await p.close()}),(async()=>{
   const p=await open(b,'i95'),o=await p.evaluate(()=>{
    const P=Game.P,o={},put=(x,y,z,yaw)=>{Rebuild.settle({level:0});Object.assign(P,{x,y,z,yaw});Hero.begin();Hero.end()},{x,y,z}=P;
    put(x,y,z,0);let a=P.z;steps(30);a=P.z;steps(30);o.walk=a-P.z;steps(20,1,0,1);a=P.z;steps(30,1,0,1);o.sprint=a-P.z;
    steps(20,0);Hero.jump();o.jump=0;for(let i=0;i<60;i++){steps(1,0,0,0,1/60);o.jump=Math.max(o.jump,Hero.lift)}
    put(x,y,z,-Math.PI/2);for(let i=0;i<8;i++){Hero.jump();steps(15,1,0,1)}o.barrier=P.y-y;
    put(1964,11.7,-501,-Math.PI/2);steps(40);o.down=11.7-P.y;o.hp=Game.save.hp;o.landed=Hero.lift;
    Hero.hurt(40);o.hurt=Game.save.hp;steps(300,0);o.rested=Game.save.hp;return o});
   const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m}: ${a}, wanted ${b}`);
   near(o.walk,5,.05,'walk');near(o.sprint,8,.05,'sprint');near(o.jump,.82,.04,'jump');near(o.barrier,0,.6,'the highway barrier holds');
   assert.ok(o.down>4,'falls off the highway');assert.equal(o.landed,0);assert.equal(o.hp,100);assert.equal(o.hurt,60);assert.ok(o.rested>75);assert.deepEqual(p.errors,[])
  })()]);
  console.log('Player passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
