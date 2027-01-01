/* Wheelies and close passes on the 1:1 map, with "python3 play.py PORT" running:
     node raw/rig/stunts.cjs [PORT] [wheelie,passes,crash] [PICTURE FOLDER]
   The parts don't depend on each other, so they can run at once. */
const rig=require('./page.cjs'),[,,port=8172,what='wheelie,passes,crash',shots='']=process.argv,has=w=>what.split(',').includes(w);
rig(port,shots,async({p,step,pic})=>{
 await p.evaluate(()=>{
  Hero.god=1;Game.save.cash=100;W.day=.45;StreetParking.amount=0;Game.save.chase=1;
  window.press=(c,on)=>document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c==='Space'?' ':c.slice(3).toLowerCase(),bubbles:true}));
  // Puts the vehicle somewhere, already moving.
  window.put=(v,x,z,h,sp,y)=>{const g=Rebuild.ground(x,z,y??Rebuild.surface(x,z),0);Object.assign(v,{x,z,h,h0:g.h,lift:0,level:g.level,ball:g.h,v:sp});Object.assign(v.rd,{h,yaw:0,steer:0,vx:-Math.sin(h)*sp,vz:-Math.cos(h)*sp,forward:sp,lateral:0,grounded:true});v.contact=null;v.struck=false;Object.assign(Game.P,{x,z,y:g.h,yaw:h})};
  // Balances with the Space key, as a player would.
  window.balance=(secs,goal=.9)=>{let most=0;for(let i=0;i<secs*30;i++){const r=Stunts.run;press('Space',r.w+r.wv*.35<goal);tick(1);most=Math.max(most,Stunts.run.up)}press('Space',false);return most}
 });
 await step('on the bike',async()=>{await fly({n:'broad',x:-420,z:2600,street:1});await calm(60);const a=Rebuild.nearestStreet(Game.P.x,Game.P.z);const v=Driver.place('bandit');Driver.enter(v);window.B=v;window.A=a;tick(4);return{bad:!v||!Stunts.two(v)||Stunts.two({K:MOTORS.cart})||Stunts.two({K:MOTORS.altima18})||Stunts.two({K:MOTORS.slingshot})||!Stunts.two({K:MOTORS.yz450}),a,said:said.slice(-1)}});
 if(has('wheelie')){
 await step('wheelie',async()=>{const c0=Game.save.cash;put(B,A[1],A[2],A[3]||0,12);press('KeyW',true);const up=balance(3.5);return{bad:!(up>2)||!(Stunts.run.pts>50),up,...Stunts.run,sp:B.v,hits:B.hits,c0}});
 await p.evaluate(()=>{for(let i=0;i<45;i++){const r=Stunts.run;press('Space',r.w+r.wv*.35<.9);tick(1)}});await pic('wheelie');
 await step('banked',()=>{press('Space',false);press('KeyW',false);const c0=Game.save.cash,o=Stunts.run;B.rd.vx=B.rd.vz=0;let k=0;while(Stunts.run.n&&k++<250)tick(1);return{bad:Game.save.cash<=c0||Stunts.up||!(Game.save.stunts.wheel>2),o,got:Game.save.cash-c0,s:Game.save.stunts,said:said.slice(-2)}});
 await step('looped',()=>{put(B,A[1],A[2],A[3]||0,14);press('Space',true);let k=0;const n=said.length;let top=0;while(k++<150){tick(1);top=Math.max(top,Stunts.up);if(top>.5&&!Stunts.up)break}press('Space',false);tick(1);return{bad:k>149||Stunts.run.pts||B.v>5,k,top,v:B.v,riding:Driver.on===B,hp:B.hp,said:said.slice(n)}});
 await step('the rest keep the handbrake',()=>{const v=Driver.place('altima18')||Driver.call('altima18');Driver.enter(v);put(v,A[1],A[2],A[3]||0,12);press('Space',true);tick(25);press('Space',false);const s=v.v,w=Stunts.up;Driver.enter(B);Driver.remove(v);return{bad:w||s>8,s}});
 }
 if(has('passes')){
 const past=(name,gap,want,f='')=>step(name,async([gap,want,f])=>{
  // A real traffic car on a straight piece, held still in time while the bike goes by.
  Traffic.amount=1;let r=null;const tried=[];
  for(let k=0;k<400&&!r;k++){
   tick(1);if(k%8)continue;await rest(5);
   for(const c of Traffic.a){
    if(!(c.v>3)||tried.includes(c.id)||Math.hypot(c.x-B.x,c.z-B.z)>110||Traffic.a.some(o=>o!==c&&Math.hypot(o.x-c.x,o.z-c.z)<12)||Math.abs(c.pitch)>.03)continue;
    tried.push(c.id);Traffic.still=true;const s=Math.sin(c.a),q=Math.cos(c.a),off=c.W+Math.min(.45,CarCrash.size(B.K).w)+gap,X=m=>c.x+s*m+q*off,Z=m=>c.z+q*m-s*off;
    if([-12,-8,-4,0,4,8,12].some(m=>!Rebuild.ground(X(m),Z(m),c.y+.3,0)||collide({x:X(m),z:Z(m),y:c.y+.6},.6)))continue;
    const n0=Stunts.run.n,hits=B.hits||0,sv=c.v;if(f==='stand')c.v=0;
    if(f==='tail'){for(const m of[-9,-5,-4.2,-3.9,-4.2,-5,-7,-10]){put(B,c.x+s*(m-c.L+1),c.z+q*(m-c.L+1),c.a+Math.PI,14,c.y+.3);Stunts.update(B,.05,new Set())}}
    else{put(B,X(-11),Z(-11),c.a+Math.PI,15,c.y+.3);window.seen_=Traffic.still;for(let i=0;i<50;i++){Traffic.still=true;B.rd.vx=s*15;B.rd.vz=q*15;B.rd.h=c.a+Math.PI;Driver.update(.03,new Set());c.v=f==='stand'?0:sv}}
    if((B.hits||0)>hits)continue;r={n:Stunts.run.n-n0,pts:Stunts.run.pts,why:Stunts.run.why,c:c.q.k};window.C_=c;break
   }
  }
  while(Stunts.run.n)Driver.update(.1,new Set());Traffic.still=false;return{bad:!r||(r.n>0)!==want,...r,tried:tried.length,saved:Game.save.stunts.n}
 },[gap,want,f]);
 await past('close',.5,true);await past('wide',1.8,false);await past('behind',0,false,'tail');await past('waiting at a light',.5,true,'stand');
 await step('parked cars',()=>{Traffic.amount=0;const h=A[3]||0,v=Driver.spawn('altima18',{x:A[1],z:A[2],yaw:h});const c=Math.cos(h),s=Math.sin(h),off=1.9;put(B,A[1]+c*off+s*12,A[2]-s*off+c*12,h,15);const g=Stunts.run.n;let d=9;for(let i=0;i<40;i++){B.rd.h=h;B.rd.vx=-s*15;B.rd.vz=-c*15;Driver.update(.03,new Set());d=Math.min(d,Math.hypot(B.x-v.x,B.z-v.z))}const n=Stunts.run.n-g;window.V_=v;return{bad:n||d>2.3,n,d}});
 }
 if(has('crash'))await step('a crash loses the run',()=>{const h=A[3]||0,c=Math.cos(h),s=Math.sin(h);Driver.spawn('altima18',{x:A[1],z:A[2],yaw:h});put(B,A[1]+s*45,A[2]+c*45,h,13);press('KeyW',true);let top=0,k=0;const c0=Game.save.cash,n=said.length;while(k++<150&&!said.slice(n).some(t=>/Clipped/.test(t))){const r=Stunts.run;press('Space',r.w+r.wv*.35<.9);B.rd.h=h;tick(1);top=Math.max(top,Stunts.run.pts)}press('Space',false);press('KeyW',false);return{bad:k>149||Stunts.run.pts||Game.save.cash>c0,top,said:said.slice(n)}});
 await step('kept',()=>{const a=Ride.FIELDS.stunts({n:3.4,wheel:6.2,best:-1,got:[1,1,99,'x']});Driver.leave();tick(2);return{bad:a.n!==3||a.wheel!==6.2||a.best||a.got.join()!=='1'||Driver.on||document.getElementById('stunts').style.display!=='none',a}})
});
