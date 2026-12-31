/* Drives real cars in the 1:1 city with the game's own steering, pedals and collision.
     node raw/rig/driving.cjs [PORT] [basic|highway|street|route|all] [x,z,KIND ...]
   basic    call a car, get in, drive, brake, get out; put every kind down once
   highway  a robot driver follows the motorway from a spot for a minute, as fast as the bends allow
   street   the same on a city street at 25 mph
   route    from point to point at 30 mph, x:z:y (the height of the first one)  x:z  x:z ... with KIND= for the car
   Prints hits (and where), jumps, waits for the map, and how long a frame's driving and loading took. */
const {chromium}=require('playwright');
const [,,port=8172,what='all',...spots]=process.argv;
const HIGH=['1950.33,-501.3,corvette_c8','1950.33,-501.3,charger20','-1529,-916.8,commuter','4187,-2627,altima18'],STREET=['-178,-215,commuter','487,1506,schoolbus','-4475,-176,pip'];
const basic=async()=>{
 const R={},P=Game.P,run=(t,k)=>{const K=new Set(k);for(let i=0;i<t*30;i++){Driver.update(1/30,K);Rebuild.streamTest(P)}};
 const c=Driver.call('commuter');if(!c)return{fail:'no car came'};
 P.x=c.x+1.6*Math.cos(c.h);P.z=c.z-1.6*Math.sin(c.h);Driver.key('KeyE');R.in=Driver.on===c;
 const x=P.x,z=P.z;run(2,['KeyW']);R.mph=+(c.v*2.237).toFixed(1);R.metres=+Math.hypot(P.x-x,P.z-z).toFixed(1);run(2,['KeyS','Space']);run(1,['Space']);Driver.key('KeyE');R.out=!Driver.on;
 R.bad=[];for(const [id] of Driver.kinds())try{const v=Driver.spawn(id,{x:P.x,z:P.z});if(!v){R.bad.push(id+' would not stand');continue}Driver.enter(v);run(.2,['KeyW']);for(const m of [true,false]){Game.save.chase=m;Driver.camera(W.cam,.03)}if(!Driver.leave())R.bad.push(id+' no way out');Driver.remove(v)}catch(e){R.bad.push(id+' '+e.message)}
 return R
};
const follow=async([x,z,kind,high,route])=>{
 const P=Game.P,R={kind,hits:[],air:0,wait:0,top:0,ms:[],load:[],m:0};
 await Geography.near(x,z);Object.assign(P,{x,z,y:0});for(let i=0;i<140;i++)Rebuild.streamTest(P);
 const ways=()=>{const i=Math.floor(P.x/128),j=Math.floor(P.z/128),l=[];for(let a=i-5;a<=i+5;a++)for(let b=j-5;b<=j+5;b++){const D=Survey.data.tiles[tkey(a,b)];if(!D)continue;
  if(high)for(const w of D.transit?.way||[]){if(/^motorway/.test(w[5]))l.push([w[0],w[1],/_link/.test(w[5])])}
  else for(const [c,p,,k] of D.s||[])if(c<9&&!/^(TRL|EXPY|RAMP|PED|WALK|STEP)/.test(k||''))for(let n=1;n<p.length;n++)l.push([[p[n-1][0],0,p[n-1][1]],[p[n][0],0,p[n][1]]],[[p[n][0],0,p[n][1]],[p[n-1][0],0,p[n-1][1]]])}return l};
 const cell=v=>Math.floor(v/2),key=p=>cell(p[0])+','+cell(p[2]),out=p=>{const l=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const s of map.get((cell(p[0])+a)+','+(cell(p[2])+b))||[])if(Math.hypot(s[0][0]-p[0],s[0][2]-p[2])<1.6)l.push(s);return l};let map=new Map();
 const refresh=()=>{map=new Map();for(const s of ways()){const k=key(s[0]);if(!map.has(k))map.set(k,[]);map.get(k).push(s)}};
 refresh();
 // On from the end of a path, the straightest way each time, but never into a dead end if there is a choice.
 const turn=(a,b,c)=>Math.abs(Math.atan2((b[0]-a[0])*(c[2]-b[2])-(b[2]-a[2])*(c[0]-b[0]),(b[0]-a[0])*(c[0]-b[0])+(b[2]-a[2])*(c[2]-b[2])));
 const lengthen=(path,most)=>{while(path.length<most){const a=path[path.length-2],b=path[path.length-1];let q=null,c=high?.7:1.75;for(const s of out(b)){if(Math.hypot(s[1][0]-b[0],s[1][2]-b[2])<.5)continue;const e=turn(a,b,s[1])+(s[2]?.3:0)+(high||out(s[1]).length>1?0:1);if(e<c){c=e;q=s}}if(!q)break;path.push(q[1])}return path};
 let path=[];for(const s of ways().filter(s=>!s[2]&&Math.hypot(s[1][0]-s[0][0],s[1][2]-s[0][2])>3).sort((a,b)=>Math.hypot(a[0][0]-x,a[0][2]-z)-Math.hypot(b[0][0]-x,b[0][2]-z)).slice(0,300)){const l=lengthen([s[0],s[1]],30);if(l.length>path.length)path=l;if(path.length>29)break}
 if(route){path=[];for(let n=1;n<route.length;n++){const [a,b]=[route[n-1],route[n]],k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6));for(let q=0;q<k;q++)path.push([a[0]+(b[0]-a[0])*q/k,0,a[1]+(b[1]-a[1])*q/k])}for(let q=0;q<4;q++)path.push([route.at(-1)[0]+q*.01,0,route.at(-1)[1]])}
 if(path.length<5)return{fail:'no road'};const grow=()=>route||lengthen(path,90);grow();
 // From a road's middle to its right-hand lane; motorway decks are one-way already.
 const side=high||route?0:1.7,at=(i,f=0)=>{const a=path[i],b=path[Math.min(path.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;return[a[0]+dx*f-dz/l*side,a[2]+dz*f+dx/l*side]};
 const [X,Z]=at(0,.5),yaw=Math.atan2(-(path[1][0]-path[0][0]),-(path[1][2]-path[0][2])),y=high?(HighwayPhase.floor(X,Z,(path[0][1]+path[1][1])/2+.075,1.2)??Rebuild.surface(X,Z)):route?.[0][2];
 const v=Driver.spawn(kind,{x:X,z:Z,yaw,y});if(!v)return{fail:'no ground'};Driver.enter(v);let i=0,hits=0,stuck=0,from=[X,Z];
 const g=v.rd.p.grip*9.81*.55;
 for(let f=0;f<30*60;f++){
  while(i<path.length-2){const a=path[i],b=path[i+1],dx=b[0]-a[0],dz=b[2]-a[2];if(((P.x-a[0])*dx+(P.z-a[2])*dz)/(dx*dx+dz*dz)>1)i++;else break}
  if(i>12){path.splice(0,i-2);i=2}if(f%20===0){refresh();grow()}
  if(i>=path.length-3){R.end=route?'through':'road ends in the data';break}
  const s=v.rd.forward,ahead=Math.max(high?9:5,s*(high?.55:.5));let q=i,left=ahead;const [a0,b0]=at(i);left+=Math.max(0,(P.x-a0)*(path[i+1][0]-path[i][0])+(P.z-b0)*(path[i+1][2]-path[i][2]))/(Math.hypot(path[i+1][0]-path[i][0],path[i+1][2]-path[i][2])||1);
  const len=n=>Math.hypot(path[n+1][0]-path[n][0],path[n+1][2]-path[n][2]);while(q<path.length-2&&left>len(q)){left-=len(q);q++}
  const [tx,tz]=at(q,Math.min(1,left/(len(q)||1))),want=Math.atan2(-(tx-P.x),-(tz-P.z)),e=Math.atan2(Math.sin(want-v.h),Math.cos(want-v.h));
  // The bend that asks for the lowest speed within braking distance.
  let vmax=high?1e3:route?13.4:11.2,run=0;const dir=n=>Math.atan2(path[n+1][0]-path[n][0],path[n+1][2]-path[n][2]);
  for(let n=i;n<path.length-3&&run<s*s/9+40;n++){run+=len(n);let k=0,l=0;for(let m=n;m<path.length-2&&l<(high?60:12);m++){l+=len(m);k+=Math.atan2(Math.sin(dir(m+1)-dir(m)),Math.cos(dir(m+1)-dir(m)))}k=Math.abs(k)/Math.max(l,high?60:12);if(k>1e-4)vmax=Math.min(vmax,Math.sqrt(g/k+2*5.5*Math.max(0,run-len(n)-8)))}
  const K=new Set();if(s<vmax-1)K.add('KeyW');else if(s>vmax+1.5)K.add('KeyS');
  // Steering keys are all or nothing: tapped as often as the bend needs.
  const need=e*(high?9:5)*Math.min(1.6,1+s/60)-v.rd.yaw*.9;v.tap=(v.tap||0)*.5+Math.max(-1,Math.min(1,need));if(v.tap>.5)K.add('KeyA');else if(v.tap<-.5)K.add('KeyD');
  let t=performance.now();Driver.update(1/30,K);R.ms.push(performance.now()-t);
  t=performance.now();await Geography.near(P.x,P.z);R.near=Math.max(R.near||0,performance.now()-t);t=performance.now();Rebuild.streamTest(P);R.load.push(performance.now()-t);
  if(v.wait)R.wait++;if(!v.rd.grounded)R.air++;R.top=Math.max(R.top,s*2.237);
  if((v.hits||0)>hits){hits=v.hits;R.hits.push([+P.x.toFixed(1),+v.h0.toFixed(1),+P.z.toFixed(1),+(v.hardest).toFixed(1),+(s*2.237).toFixed(0),f]);v.hardest=0}
  if(Math.abs(s)<.4&&f>60)stuck++;else stuck=0;if(stuck>60){R.end='stuck';break}R.m+=Math.max(0,s)/30
 }
 R.ms.sort((a,b)=>a-b);R.load.sort((a,b)=>a-b);const q=(l,p)=>+(l[Math.min(l.length-1,Math.floor(l.length*p))]||0).toFixed(1);
 Object.assign(R,{drive:[q(R.ms,.5),q(R.ms,.99)],load:[q(R.load,.5),q(R.load,.95),q(R.load,1)],near:Math.round(R.near||0),m:Math.round(R.m),top:Math.round(R.top),at:[P.x,v.h0,P.z].map(n=>+n.toFixed(1)),n:R.hits.length,hits:R.hits.slice(0,12)});delete R.ms;Driver.leave();return R
};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),jobs=[];
 if(/basic|all/.test(what))jobs.push([basic]);
 const list=(l,high)=>l.forEach(s=>{const [x,z,k='commuter']=s.split(',');jobs.push([follow,[+x,+z,k,high]])});
 if(/route/.test(what)){const r=spots.map(s=>s.split(':').map(Number));jobs.push([follow,[r[0][0],r[0][1],process.env.KIND||'commuter',false,r]])}
 if(/highway|all/.test(what))list(spots.length?spots:HIGH,true);if(/street|all/.test(what))list(spots.length?spots:STREET,false);
 const work=async()=>{let j;while(j=jobs.shift()){
  const p=await b.newPage({viewport:{width:160,height:100}});p.on('pageerror',e=>console.log('ERR',e.message));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>Game.mode==='street'&&document.getElementById('menu').style.display==='none',null,{timeout:150000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
  console.log(j[1]?.join(' ')||'basic',JSON.stringify(await p.evaluate(j[0],j[1])));await p.close()}};
 await Promise.all([work(),work(),work()]);await b.close()
})().catch(e=>{console.error(e.message);process.exit(1)});
