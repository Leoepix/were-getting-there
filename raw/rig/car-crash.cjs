/* Crashes, with "python3 play.py PORT" running:
     node raw/rig/car-crash.cjs [PORT]
   Made-up walls at every speed and angle, a bent barrier of many pieces, a head-on with a standing car,
   then real places: houses, highway barriers, a bridge, a trunk, a garage, and walking round a parked car. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172]=process.argv;
const walls=()=>{
 const X=90000,Z=90000,K=MOTORS.commuter,car=(x,z,h,v,p=1500)=>({K,x,z,h0:0,lift:0,level:0,hp:100,rd:{p:{mass:p},vx:-Math.sin(h)*v,vz:-Math.cos(h)*v,yaw:0,h,grade:0}});
 const put=(x,z,w,d,a)=>{const o=addCol(x,z,w,d,a,'test');o.y0=-1;o.y1=1;return o},O={through:[],deep:[],n:0};
 for(const speed of[3,14,30,55,85,112])for(let a=0;a<12;a++)for(const turn of[0,.5,1.2]){ // a thin wall turned by `turn`, met at angle a
  const w=put(X,Z,60,.065,turn),nx=Math.sin(turn),nz=Math.cos(turn),h=turn+(a-5.5)*.25,v=car(X+nx*9,Z+nz*9,h,speed);
  for(let i=0;i<120;i++){if(i<25&&a%2)v.rd.h+=.02;CarCrash.move(v,v.rd,1/30);const m=CarCrash.meet({...CarCrash.box(v),c:Math.cos(v.rd.h),s:Math.sin(v.rd.h)},w,0,0);if(m&&m.deep>.02)O.deep.push([speed,a,turn,m.deep])}
  O.n++;if((v.x-X)*nx+(v.z-Z)*nz<0&&Math.abs((v.x-X)*nz-(v.z-Z)*nx)<58)O.through.push([speed,a,turn]);rmCol(w)
 }
 // a barrier bent round a 120 m curve, pieces of 6 m with sloppy joints; the car is held against its inside
 const L=[],R=120;for(let i=0;i<30;i++){const a=i*6/R,r=R+(i%2?.06:-.06);L.push(put(X+Math.cos(a)*r,Z-Math.sin(a)*r,.15,3.05,a))}
 const v=car(X+R-2,Z+4,0,30);let slow=30;for(let i=0;i<150;i++){const s=v.rd,f=Math.hypot(s.vx,s.vz);s.vx=-Math.sin(s.h)*f;s.vz=-Math.cos(s.h)*f;s.yaw*=.9;s.h+=s.yaw/75-.004;CarCrash.move(v,s,1/75);if(i<140)slow=Math.min(slow,Math.hypot(s.vx,s.vz))}O.curve=[+slow.toFixed(1),Math.hypot(v.x-X,v.z-Z)<R];L.forEach(rmCol);
 // a pole in the middle of the nose, and one that only clips the corner
 for(const [n,off] of[['pole',0],['clip',1.02]]){const p=put(X+off,Z-20,.14,.14,0),v=car(X,Z,0,25);for(let i=0;i<90;i++)CarCrash.move(v,v.rd,1/75);O[n]=[+(Z-v.z).toFixed(1),+Math.hypot(v.rd.vx,v.rd.vz).toFixed(1)];rmCol(p)}
 return O
};
const go=async(p,start)=>{await p.goto(`http://127.0.0.1:${port}/?nosound&start=${start}`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:150000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0;
 window.drive=(t,...k)=>{const K=new Set(k);for(let i=0;i<t*30;i++){Driver.update(1/30,K);Driver.prompt(1/30,true)}};
 window.at=(id,x,z,yaw,v,y)=>{const c=Driver.spawn(id,{x,z,yaw,y});Driver.enter(c);c.rd.vx=-Math.sin(yaw)*v;c.rd.vz=-Math.cos(yaw)*v;c.rd.forward=v;return c};
 window.inside=(x,z)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const [,rings] of Survey.data.tiles[tkey(Math.floor(x/128)+a,Math.floor(z/128)+b)]?.b||[]){let hit=false;for(const ring of rings)for(let n=0,m=ring.length-1;n<ring.length;m=n++){const [u,v]=ring[n],[c,d]=ring[m];if((v>z)!==(d>z)&&x<u+(c-u)*(z-v)/(d-v))hit=!hit}if(hit)return true}return false}});await p.waitForTimeout(300)};
/* Into whatever is there with the wheel turned, foot down for two seconds, then back out of it. */
const out=()=>{const P=Game.P,{x,y,z}=P,R={bad:[],n:0};for(let a=0;a<24;a++){const v=at('commuter',x,z,a*Math.PI/12,15,y);drive(4,'KeyW',a%2?'KeyA':'KeyD');v.hp=100;const X=v.x,Z=v.z;let far=0;for(const k of['KeyA','KeyD','']){for(let i=0;i<4;i++){drive(.5,'KeyS',k);far=Math.max(far,Math.hypot(v.x-X,v.z-Z))}if(far>1.5)break;drive(.5,'KeyW')}R.n++;if(far<1.5)R.bad.push([a,+X.toFixed(1),+Z.toFixed(1),+far.toFixed(1)]);Driver.remove(v);Hero.heal();Object.assign(P,{x,y,z});Rebuild.level=0}return R};
/* From where the start puts you, 24 ways at 3 speeds: never into a house, never far below or above. */
const spray=high=>{const P=Game.P,{x,y,z}=P,pier=inside(x,z),R={bad:[],hits:0,top:0};for(const speed of[12,30,60])for(let a=0;a<24;a++){const v=at('commuter',x,z,a*Math.PI/12,speed,y);let last=v.h0;for(let i=0;i<90;i++){drive(1/30,'KeyW');if(!pier&&inside(v.x,v.z)){R.bad.push(['inside',speed,a,+v.x.toFixed(1),+v.z.toFixed(1)]);break}if(high&&v.h0<last-1.5||v.rd.vx!==v.rd.vx){R.bad.push(['fell',speed,a,+v.x.toFixed(1),+v.h0.toFixed(1),+v.z.toFixed(1)]);break}last=v.h0}R.hits+=v.hits||0;R.top=Math.max(R.top,v.hardest||0);Driver.remove(v);Hero.heal();Object.assign(P,{x,y,z});Rebuild.level=0}return R};
const cars=()=>{ // on the way the start faces: one car into another, then on foot
 const P=Game.P,O={},{x,z}=P,s=Rebuild.nearestStreet(x,z),h=s[3],f=[-Math.sin(h),-Math.cos(h)],b=Driver.spawn('commuter',{x:s[1]+f[0]*14,z:s[2]+f[1]*14,yaw:h+Math.PI/2}),a=at('charger20',s[1],s[2],h,16);
 const from=[b.x,b.z];drive(2.5);O.after=[+a.v.toFixed(1),+Math.hypot(b.x-from[0],b.z-from[1]).toFixed(1),+Math.hypot(b.rd.vx,b.rd.vz).toFixed(2),+a.hp.toFixed(0),+b.hp.toFixed(0),+(a.hardest||0).toFixed(1)];
 O.apart=!CarCrash.meet(CarCrash.box(a),CarCrash.box(b),0,0);O.solid=b.cols?.length;O.at=Math.hypot(b.cols[0].x-b.x,b.cols[0].z-b.z)<.01;Driver.leave();
 const S=CarCrash.size(b.K);O.walked=[];for(let i=0;i<16;i++){const q=i*Math.PI/8,X=b.x+Math.sin(q)*5,Z=b.z+Math.cos(q)*5;Rebuild.settle({level:0});Object.assign(P,{x:X,z:Z,y:Rebuild.surface(X,Z),yaw:q,kx:0,kz:0});for(let n=0;n<60;n++){Hero.begin();Hero.walk(1/30,1,0,1);Hero.end();const dx=P.x-b.x,dz=P.z-b.z,c=Math.cos(b.h),e=Math.sin(b.h);if(Math.abs(dx*c-dz*e)<S.w&&Math.abs(dx*e+dz*c)<S.L){O.walked.push(i);break}}}
 // hop on the hood from the side, then on the roof
 {const c=Math.cos(b.h),e=Math.sin(b.h),X=b.x+c*2-e*1.6,Z=b.z-e*2-c*1.6;Object.assign(P,{x:X,z:Z,y:Rebuild.surface(X,Z),yaw:b.h+Math.PI/2,kx:0,kz:0});const st=(n,w,t)=>{for(let i=0;i<n;i++){Hero.begin();Hero.walk(1/60,w,0,0);Hero.end()}};st(2,0);Hero.jump();st(24,1);st(40,0);O.hood=+(P.y-b.h0).toFixed(2);P.yaw=b.h+Math.PI;Hero.begin();Hero.end();Hero.jump();st(30,1);st(40,0);O.roof=+(P.y-b.h0).toFixed(2);O.H=S.H}
 return O
};
const trunk=async()=>{const P=Game.P;for(let i=0;i<60;i++){Rebuild.streamTest(P);await new Promise(r=>setTimeout(r,20))}const o=[];for(const w of Parks.woods.values())for(const c of w.cols||[])if(c.tag==='park'&&c.w<.4)o.push(c);const R={trunks:o.length,hit:0,tried:0};
 for(const c of o.sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))){for(let a=0;a<8&&R.tried<6;a++){const h=a*Math.PI/4,x=c.x+Math.sin(h)*9,z=c.z+Math.cos(h)*9;const v=Driver.spawn('commuter',{x,z,yaw:h});if(!v)continue;if([...CarCrash.around({...CarCrash.box(v),x:c.x+Math.sin(h)*5,z:c.z+Math.cos(h)*5},4)].some(q=>q!==c)){Driver.remove(v);continue}
  Driver.enter(v);v.rd.vx=-Math.sin(h)*40;v.rd.vz=-Math.cos(h)*40;R.tried++;drive(1);if((v.x-c.x)*Math.sin(h)+(v.z-c.z)*Math.cos(h)>1.5&&v.hits)R.hit++;Driver.remove(v);Hero.heal();break}if(R.tried>5)break}return R};
const garage=()=>{const P=Game.P,q=CarModels.nearest(P.x,P.y,P.z,40);if(!q)return 'no parked car';const o=q.o,n=Driver.cars.length;let best=null;
 for(let i=0;i<4&&!best;i++){const h=o.a+i*Math.PI/2,x=o.x+Math.sin(h)*6.2,z=o.z+Math.cos(h)*6.2,v=Driver.spawn('commuter',{x,z,y:o.y,yaw:h});if(!v)continue;if(CarCrash.around(CarCrash.box(v),0).some(c=>CarCrash.meet(CarCrash.box(v),c,0,0))){Driver.remove(v);continue}best=[v,h]}
 if(!best)return 'no way to it';const [v,h]=best;Driver.enter(v);v.rd.vx=-Math.sin(h)*10;v.rd.vz=-Math.cos(h)*10;drive(1.5);const w=Driver.cars.filter(c=>c!==v);return {hits:v.hits,loose:w.length-n,moved:w.map(c=>+Math.hypot(c.x-o.x,c.z-o.z).toFixed(2))}};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),err=[],only=process.env.ONLY?.split(',');
 const run=async(n,start,f,arg)=>{if(only&&!only.includes(n))return;const p=await b.newPage({viewport:{width:160,height:100}});p.on('pageerror',e=>err.push(n+' '+e.message));await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));await go(p,start);const o=await p.evaluate(f,arg);console.log(n,JSON.stringify(o));await p.close();return o};
 try{
  const [w,c,h,i95,br,t,g,o,pier]=await Promise.all([run('walls','clarion',walls),run('cars','walnut',cars),run('houses','clarion',spray),run('i95','i95',spray,true),run('bridge','bridge',spray,true),run('trunk','walnut',trunk),run('garage','parkingdeck',garage),run('out','clarion',out),run('pier','racestreet',spray,true)]);
  assert.deepEqual(err,[]);
  if(w){assert.deepEqual(w.through,[]);assert.deepEqual(w.deep,[]);assert.ok(w.curve[0]>15&&w.curve[1],'slides along a bent barrier');assert.ok(w.pole[0]<19&&w.pole[1]<5,'a pole stops it');assert.ok(w.clip[0]>25,'a corner slips past')}
  if(c){assert.ok(c.after[1]>.5&&c.after[4]<100,'the other car is shoved');assert.ok(c.apart&&c.at);assert.deepEqual(c.walked,[]);assert.ok(c.hood>.6&&c.hood<1.2,'stands on the hood')}
  for(const s of[h,i95,br,pier])if(s){assert.deepEqual(s.bad,[]);assert.ok(s.hits>10)}
  if(o)assert.ok(o.bad.length<2,'backs out of what it hit');
  if(t){assert.ok(t.tried>0);assert.equal(t.hit,t.tried)}
  if(g){assert.equal(g.loose,1)}
  console.log('Crashes passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
