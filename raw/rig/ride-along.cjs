/* Partner and kids in the car, with "python3 play.py PORT" running:  node raw/rig/ride-along.cjs PORT [picture folder]
   Gets in and out of several kinds of car, with the gas held down, in a hurry, and with the car taken away. */
const rig=require('./page.cjs'),[,,port=8199,shots]=process.argv;
rig(port,shots,async({step,pic})=>{
 await step('ready',()=>{const D=BJL.data(),id=Object.keys(JAWNS).find(i=>JAWNS[i].fig),w=JAWNS[id].fig.w;D.p[id]={st:'beau',love:70,dates:2,asked:[],day:0,last:0};D.kids=[{n:'Bo',by:id,born:-6000,s:3,skin:w.skin,hair:w.hair}];
  window.st=()=>Mates.a.map(f=>f.ride?.st||'free').join();window.wait=(want,n=400)=>{for(let i=0;i<n;i++){if(st()===want)return i;tick(1)}return -1};
  window.close_=()=>Mates.a.every(f=>f.m.parent===W.scene&&f.m.visible&&Math.hypot(f.x-Game.P.x,f.z-Game.P.z)<9);
  BJL.walk('beau');BJL.walk(0);tick(20);return{bad:!close_(),n:Mates.a.length}});
 for(const k of['commuter','altima18','corvette_c8','ridge','hauler','roadster'])await step(k,k=>{
  const v=Driver.place(k);if(!v)return{bad:'no room'};Driver.enter(v);const x=v.x,z=v.z,two=RideAlong.seats(v).length<2,B=v.m.isMesh?v.m:v.m.children.find(o=>o.isInstancedMesh);
  // The gas is down the whole time: the car waits, and then goes.
  Driver.update=(u=>(dt,K)=>u(dt,new Set([...K,'KeyW'])))(window.up??=Driver.update);let n=0,moved=0,open=0;while(v.hold>0&&n<200){tick(1);n++;open=Math.max(open,v.doors?.size||0);if(v.hold>0)moved=Math.hypot(v.x-x,v.z-z)}
  const sat=st();tick(25);Driver.update=up;const went=Math.hypot(v.x-x,v.z-z),whole=!v.whole&&!v.doors.size;v.rd.vx=v.rd.vz=0;v.v=0;tick(2);const inCar=Mates.a[0].m.parent===v.m;
  const left=Driver.leave(),back=wait('free,free');tick(40);const o={n,moved:+moved.toFixed(2),open,sat,went:+went.toFixed(1),whole,inCar,left,back,near:close_()};Driver.remove(v);
  return{...o,bad:!(n<121&&moved<.3&&open===(two?1:2)&&/^(in|shut)/.test(sat)&&went>.5&&whole&&inCar&&left&&back>=0&&o.near)}},k);
 await step('first person',()=>{const v=window.v1=Driver.place('commuter');Game.save.chase=false;Driver.enter(v);tick(130);Game.P.yaw-=1.1;tick(2);return{bad:Mates.a[0].m.parent!==v.c||st()!=='in,in',s:st()}});await pic('first-person');
 await step('swap and taken away',()=>{Game.save.chase=true;const w=Driver.swap('altima18');tick(3);const a=st();Driver.remove(w);tick(30);return{a,bad:a!=='in,in'||!close_()}});
 await step('sent home on the way in',()=>{const v=Driver.place('commuter');Driver.enter(v);tick(45);for(const f of[...Mates.a])Mates.drop(f.id);tick(60);const o={hold:v.hold,doors:v.doors.size};Driver.remove(v);return{...o,bad:o.hold||o.doors||v.whole}});
});
